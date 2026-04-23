import { useCallback, useRef, useState } from "react";
import type { CallState, CDR, DialStatus, InitCallPayload } from "../types";
import {
  createSignalingSocket,
  disconnectSocket,
  hangup as requestHangup,
} from "../lib/socket";
import { WebRTCManager } from "../lib/webrtc";

const API_BASE = import.meta.env.VITE_API_BASE_URL as string;
const API_KEY = import.meta.env.VITE_API_KEY as string;

export function useCall() {
  const [callState, setCallState] = useState<CallState>("idle");
  const [dialStatus, setDialStatus] = useState<DialStatus | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [cdr, setCdr] = useState<CDR | null>(null);
  const [error, setError] = useState<string | null>(null);

  const webrtcRef = useRef<WebRTCManager | null>(null);

  const initiateCall = useCallback(async (payload: InitCallPayload) => {
    setCallState("initiating");
    setError(null);
    setCdr(null);

    try {
      // Step 1: POST /pbx/call → get sessionId + endpointUrl
      const res = await fetch(`${API_BASE}/pbx/call`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          ...payload,
          transport: "webrtc",
          audio: { input: "pcm16", output: "pcm16" },
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      const { sessionId: sid, endpointUrl } = json.data;

      setSessionId(sid);
      setCallState("connecting");

      // Step 2: Connect socket.io for signaling
      const socket = createSignalingSocket(endpointUrl, API_KEY);

      socket.on("connect", () => {
        console.log("[Socket] Connected, joining room:", sid);
        socket.emit("joinRoom", { sessionId: sid });
      });

      socket.on("connect_error", (err) => {
        setError(`Socket connection error: ${err.message}`);
        setCallState("error");
      });

      socket.on("roomJoined", async ({ status }: { status: string }) => {
        console.log("[Socket] Room joined:", status);
        if (status !== "success") {
          setError("Failed to join room");
          setCallState("error");
          return;
        }

        // Step 3: Start WebRTC after room joined
        try {
          const manager = new WebRTCManager(socket, sid);
          webrtcRef.current = manager;
          await manager.start();
          setCallState("dialing");
        } catch (e) {
          setError(`WebRTC failed: ${(e as Error).message}`);
          setCallState("error");
        }
      });

      socket.on("dialStatus", ({ status }: { status: DialStatus }) => {
        console.log("[Socket] Dial status:", status);
        setDialStatus(status);
        if (status === "Connected") setCallState("connected");
        else if (status === "Ringing") setCallState("ringing");
        else if (status === "Dialing") setCallState("dialing");
      });

      socket.on("hangup", () => {
        console.log("[Socket] Hangup received");
        webrtcRef.current?.stop();
        webrtcRef.current = null;
        setCallState("disconnected");
        setDialStatus(null);
        disconnectSocket();
      });

      socket.on("cdr", (data: CDR) => {
        console.log("[Socket] CDR received:", data);
        setCdr(data);
      });
    } catch (e) {
      setError((e as Error).message);
      setCallState("error");
    }
  }, []);

  const hangup = useCallback(() => {
    webrtcRef.current?.stop();
    webrtcRef.current = null;
    requestHangup(sessionId ?? "");
    disconnectSocket();
    setCallState("idle");
    setDialStatus(null);
    setSessionId(null);
  }, [sessionId]);

  return {
    callState,
    dialStatus,
    sessionId,
    cdr,
    error,
    initiateCall,
    hangup,
  };
}
