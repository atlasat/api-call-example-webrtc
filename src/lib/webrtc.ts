import { Socket } from "socket.io-client";

const ICE_SERVERS: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];

export class WebRTCManager {
  private pc: RTCPeerConnection | null = null;
  private socket: Socket;
  private sessionId: string;
  private localStream: MediaStream | null = null;

  constructor(socket: Socket, sessionId: string) {
    this.socket = socket;
    this.sessionId = sessionId;
  }

  private createPeerConnection(): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    // Send ICE candidates to Rust server via socket.io
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        this.socket.emit("webrtc:ice", {
          sessionId: this.sessionId,
          candidate: candidate.toJSON(),
        });
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log("[WebRTC] ICE state:", pc.iceConnectionState);
    };

    pc.onconnectionstatechange = () => {
      console.log("[WebRTC] Connection state:", pc.connectionState);
    };

    // Receive remote audio from Rust (PBX audio)
    pc.ontrack = (event) => {
      console.log("[WebRTC] Remote track received", event);

      const remoteAudio = document.getElementById(
        "remote-audio",
      ) as HTMLAudioElement;
      if (remoteAudio && event.streams[0]) {
        remoteAudio.srcObject = event.streams[0];
        remoteAudio.play().catch(console.error);
      }
    };

    console.log("pc created with ICE servers:", pc);

    return pc;
  }

  async start(): Promise<void> {
    // Get mic audio
    this.localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });

    this.pc = this.createPeerConnection();

    // Add local audio track → will be sent to Rust
    this.localStream.getTracks().forEach((track) => {
      console.log("[WebRTC] Adding local track:", track);
      this.pc!.addTrack(track, this.localStream!);
    });

    // Register socket listeners for signaling
    this.socket.on("webrtc:answer", async ({ sdp }: { sdp: string }) => {
      console.log("[Signaling] Received answer from server", sdp);
      if (!this.pc) return;
      await this.pc.setRemoteDescription(
        new RTCSessionDescription({ type: "answer", sdp }),
      );
    });

    this.socket.on(
      "webrtc:ice",
      async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
        console.log(
          "[Signaling] Received ICE candidate from server",
          candidate,
        );
        if (!this.pc) return;
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error("[WebRTC] Failed to add ICE candidate", e);
        }
      },
    );

    this.socket.on(
      "webrtc:error",
      ({ code, message }: { code: string; message: string }) => {
        console.error("[WebRTC] Server error:", code, message);
      },
    );

    // Create and send offer to Rust server
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);

    console.log("[Signaling] Sending offer to server");
    this.socket.emit("webrtc:offer", {
      sessionId: this.sessionId,
      sdp: offer.sdp,
    });
  }

  stop(): void {
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.pc?.close();
    this.pc = null;
    this.localStream = null;
    this.socket.off("webrtc:answer");
    this.socket.off("webrtc:ice");
    this.socket.off("webrtc:error");
  }

  getConnectionState(): RTCPeerConnectionState | null {
    return this.pc?.connectionState ?? null;
  }
}
