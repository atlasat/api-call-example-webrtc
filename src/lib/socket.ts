import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function createSignalingSocket(
  endpointUrl: string,
  apiKey: string,
): Socket {
  if (socket) {
    socket.disconnect();
  }

  socket = io(endpointUrl, {
    transports: ["websocket"],
    auth: { token: apiKey },
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function hangup(sessionId: string): void {
  if (socket) {
    socket.emit("hangup", { sessionId });
  }
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
