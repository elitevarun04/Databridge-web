import { io, Socket } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export class SignalingService {
  private socket: Socket;

  constructor() {
    this.socket = io(SOCKET_URL);
  }

  joinRoom(roomId: string) {
    this.socket.emit("join-room", roomId);
  }

  sendSignal(roomId: string, signal: any, to?: string) {
    this.socket.emit("signal", { roomId, signal, to });
  }

  onUserJoined(callback: (userId: string) => void) {
    this.socket.on("user-joined", callback);
  }

  onSignal(callback: (data: { signal: any; from: string }) => void) {
    this.socket.on("signal", callback);
  }

  disconnect() {
    this.socket.disconnect();
  }

  getSocketId() {
    return this.socket.id;
  }
}
