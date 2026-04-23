import { useState } from "react";
import { useCall } from "./hooks/useCall";
import { StatusBadge } from "./components/StatusBadge";
import "./App.css";

export default function App() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [callerId, setCallerId] = useState("");
  const { callState, dialStatus, sessionId, cdr, error, initiateCall, hangup } =
    useCall();

  const isIdle =
    callState === "idle" ||
    callState === "disconnected" ||
    callState === "error";
  const isActive = [
    "initiating",
    "connecting",
    "dialing",
    "ringing",
    "connected",
  ].includes(callState);

  const handleCall = () => {
    if (!phoneNumber.trim()) return;
    initiateCall({
      phoneNumber: phoneNumber.trim(),
      callerId: callerId.trim() || undefined,
      timeout: 60,
    });
  };

  return (
    <div className="app">
      <audio id="remote-audio" autoPlay playsInline />

      <div className="card">
        <h1 className="title">WebRTC Voice Call</h1>
        <p className="subtitle">
          Powered by Socket.IO signaling + WebRTC audio
        </p>

        <div className="status-row">
          <StatusBadge state={callState} />
          {dialStatus && <span className="dial-status">{dialStatus}</span>}
        </div>

        {sessionId && (
          <div className="session-info">
            <span className="label">Session ID</span>
            <code>{sessionId}</code>
          </div>
        )}

        <div className="form">
          <div className="field">
            <label>Phone Number</label>
            <input
              type="tel"
              placeholder="08xxxxxxxxxx"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              disabled={isActive}
            />
          </div>

          <div className="field">
            <label>
              Caller ID <span className="optional">(optional)</span>
            </label>
            <input
              type="text"
              placeholder="+62021928839"
              value={callerId}
              onChange={(e) => setCallerId(e.target.value)}
              disabled={isActive}
            />
          </div>

          {isIdle && (
            <button
              className="btn btn-call"
              onClick={handleCall}
              disabled={!phoneNumber.trim()}
            >
              Start Call
            </button>
          )}

          {isActive && (
            <button className="btn btn-hangup" onClick={hangup}>
              Hang Up
            </button>
          )}
        </div>

        {error && (
          <div className="error-box">
            <strong>Error:</strong> {error}
          </div>
        )}

        {cdr && (
          <div className="cdr-box">
            <h3>Call Summary</h3>
            <div className="cdr-row">
              <span>Disposition</span>
              <strong>{cdr.disposition}</strong>
            </div>
            <div className="cdr-row">
              <span>Duration</span>
              <strong>{cdr.duration}s</strong>
            </div>
            <div className="cdr-row">
              <span>Phone</span>
              <strong>{cdr.phoneNumber}</strong>
            </div>
          </div>
        )}

        <div className="info-box">
          <h4>Flow</h4>
          <ol>
            <li>POST /pbx/call → dapat sessionId + endpointUrl</li>
            <li>Connect Socket.IO → joinRoom</li>
            <li>roomJoined → start WebRTC (getUserMedia + createOffer)</li>
            <li>Kirim offer via socket, terima answer dari Rust</li>
            <li>ICE trickle → SRTP audio stream terbentuk</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
