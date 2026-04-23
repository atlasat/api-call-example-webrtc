# WebRTC Voice Call Client

React + Vite + TypeScript client untuk WebRTC audio call dengan Socket.IO sebagai signaling.

## Stack

- **React 18** + **TypeScript**
- **Vite** (bundler)
- **Socket.IO Client** (signaling)
- **WebRTC** (browser native API untuk audio)

## Flow

```
1. POST /pbx/call          → dapat sessionId + endpointUrl
2. Connect Socket.IO        → joinRoom({ sessionId })
3. roomJoined (success)     → getUserMedia + createOffer
4. emit webrtc:offer        → Rust server
5. on webrtc:answer         → setRemoteDescription
6. on/emit webrtc:ice       → trickle ICE candidates
7. ICE connected            → SRTP audio stream aktif
8. on dialStatus            → Dialing → Ringing → Connected
9. on hangup / cdr          → call selesai
```

## Setup

```bash
cp .env.example .env
# Edit .env dengan API key kamu

npm install
npm run dev
```

## Struktur Project

```
src/
├── components/
│   └── StatusBadge.tsx     # Status indicator
├── hooks/
│   └── useCall.ts          # Main hook: orchestrate call flow
├── lib/
│   ├── socket.ts           # Socket.IO connection manager
│   └── webrtc.ts           # WebRTC peer connection manager
├── types/
│   └── index.ts            # TypeScript types
├── App.tsx
└── App.css
```

## Socket.IO Events

| Event | Direction | Payload |
|---|---|---|
| joinRoom | Client → Server | { sessionId } |
| roomJoined | Server → Client | { status } |
| webrtc:offer | Client → Server | { sessionId, sdp } |
| webrtc:answer | Server → Client | { sdp } |
| webrtc:ice | Bidirectional | { candidate } |
| dialStatus | Server → Client | { status } |
| hangup | Server → Client | - |
| cdr | Server → Client | { disposition, duration } |
