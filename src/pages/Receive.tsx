import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { SignalingService } from "../webrtc/signaling";
import { createPeer } from "../webrtc/peer";
import { FileReceiver } from "../transfer/receiver";
import { QRScanner } from "../components/QRScanner";
import { motion } from "motion/react";
import { ArrowLeft, Download, CheckCircle2, Loader2, X, QrCode } from "lucide-react";

const Receive: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [roomId, setRoomId] = useState<string | null>(searchParams.get("room"));
  const [status, setStatus] = useState<"idle" | "scanning" | "connecting" | "connected" | "receiving" | "complete" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [receivedFile, setReceivedFile] = useState<{ blob: Blob; name: string } | null>(null);

  const signalingRef = useRef<SignalingService | null>(null);
  const peerRef = useRef<any>(null);
  const receiverRef = useRef<FileReceiver | null>(null);

  useEffect(() => {
    if (roomId) {
      startSignaling(roomId);
    }
  }, [roomId]);

  const startSignaling = (id: string) => {
    setStatus("connecting");
    signalingRef.current = new SignalingService();
    signalingRef.current.joinRoom(id);

    signalingRef.current.onSignal(({ signal, from }) => {
      if (!peerRef.current) {
        initiatePeer(id, from, signal);
      } else {
        peerRef.current.signal(signal);
      }
    });

    return () => {
      signalingRef.current?.disconnect();
      peerRef.current?.destroy();
    };
  };

  const initiatePeer = (room: string, targetUserId: string, initialSignal: any) => {
    peerRef.current = createPeer({
      initiator: false,
      onSignal: (signal) => {
        signalingRef.current?.sendSignal(room, signal, targetUserId);
      },
      onConnect: () => {
        setStatus("connected");
        setupReceiver();
      },
      onData: (data) => {
        receiverRef.current?.handleData(data);
      },
      onClose: () => {
        setStatus("error");
        setErrorMessage("Connection closed");
      },
      onError: (err) => {
        setStatus("error");
        setErrorMessage(err.message);
      },
    });

    peerRef.current.signal(initialSignal);
  };

  const setupReceiver = () => {
    receiverRef.current = new FileReceiver(
      (p) => {
        setStatus("receiving");
        setProgress(p);
      },
      (blob, metadata) => {
        setReceivedFile({ blob, name: metadata.name });
        setStatus("complete");
        downloadFile(blob, metadata.name);
      }
    );
  };

  const downloadFile = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleScan = (data: string) => {
    try {
      const url = new URL(data);
      const room = url.searchParams.get("room");
      if (room) {
        setRoomId(room);
      } else {
        setErrorMessage("Invalid QR code: No room ID found");
        setStatus("error");
      }
    } catch (e) {
      setErrorMessage("Invalid QR code format");
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] p-6 font-sans">
      <div className="max-w-xl mx-auto">
        <button 
          onClick={() => navigate("/")}
          className="mb-8 flex items-center text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back
        </button>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8"
        >
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Receive Files</h1>

          {status === "idle" && !roomId && (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <QrCode className="text-emerald-600 w-10 h-10" />
              </div>
              <p className="text-gray-600 mb-8">Scan the QR code on the sender's device to start the transfer.</p>
              <button
                onClick={() => setStatus("scanning")}
                className="w-full bg-emerald-600 text-white py-4 rounded-xl font-semibold shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-colors"
              >
                Open Scanner
              </button>
            </div>
          )}

          {status === "scanning" && (
            <div className="text-center">
              <p className="text-gray-500 mb-6">Scan the sender's QR code</p>
              <QRScanner onScan={handleScan} onError={(err) => console.error(err)} />
              <button
                onClick={() => setStatus("idle")}
                className="mt-6 text-gray-400 hover:text-gray-600"
              >
                Cancel
              </button>
            </div>
          )}

          {status === "connecting" && (
            <div className="flex flex-col items-center py-12">
              <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mb-4" />
              <p className="text-gray-900 font-medium">Connecting to sender...</p>
            </div>
          )}

          {status === "connected" && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="text-emerald-600 w-8 h-8" />
              </div>
              <p className="text-gray-900 font-semibold">Connected! Waiting for file...</p>
            </div>
          )}

          {status === "receiving" && (
            <div className="py-8">
              <div className="flex justify-between mb-2">
                <span className="text-gray-900 font-medium">Receiving...</span>
                <span className="text-emerald-600 font-bold">{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
                <motion.div 
                  className="bg-emerald-600 h-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-gray-400 text-sm mt-4 text-center">
                Receiving chunks via P2P connection
              </p>
            </div>
          )}

          {status === "complete" && receivedFile && (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Download className="text-emerald-600 w-10 h-10" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Received!</h2>
              <p className="text-gray-700 font-medium mb-1">{receivedFile.name}</p>
              <p className="text-gray-500 mb-8">The file has been downloaded to your device.</p>
              <button
                onClick={() => navigate("/")}
                className="w-full bg-gray-900 text-white py-4 rounded-xl font-semibold hover:bg-black transition-colors"
              >
                Back to Home
              </button>
            </div>
          )}

          {status === "error" && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <X className="text-red-600 w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Connection Error</h2>
              <p className="text-red-500 mb-8">{errorMessage}</p>
              <button
                onClick={() => {
                  setRoomId(null);
                  setStatus("idle");
                }}
                className="w-full bg-gray-900 text-white py-4 rounded-xl font-semibold hover:bg-black transition-colors"
              >
                Try Again
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Receive;
