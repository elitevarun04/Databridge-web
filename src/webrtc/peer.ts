import Peer from "simple-peer";

export interface PeerOptions {
  initiator: boolean;
  stream?: MediaStream;
  onSignal: (signal: any) => void;
  onConnect: () => void;
  onData: (data: any) => void;
  onClose: () => void;
  onError: (err: Error) => void;
}

export function createPeer(options: PeerOptions): Peer.Instance {
  const peer = new Peer({
    initiator: options.initiator,
    trickle: false,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:global.stun.twilio.com:3478" },
      ],
    },
  });

  peer.on("signal", (data) => {
    options.onSignal(data);
  });

  peer.on("connect", () => {
    console.log("Peer connected");
    options.onConnect();
  });

  peer.on("data", (data) => {
    options.onData(data);
  });

  peer.on("close", () => {
    console.log("Peer closed");
    options.onClose();
  });

  peer.on("error", (err) => {
    console.error("Peer error:", err);
    options.onError(err);
  });

  return peer;
}
