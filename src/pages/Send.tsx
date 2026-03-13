import React, { useState, useEffect, useRef } from "react";
import { SignalingService } from "../webrtc/signaling";
import { createPeer } from "../webrtc/peer";
import { FileSender } from "../transfer/sender";
import { QRCodeDisplay } from "../components/QRCodeDisplay";
import { motion } from "motion/react";
import { ArrowLeft, File as FileIcon, CheckCircle2, Loader2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Send: React.FC = () => {
  const navigate = useNavigate();
  const [roomId] = useState(() => crypto.randomUUID());
  const [status, setStatus] = useState<"idle" | "waiting" | "connecting" | "connected" | "sending" | "complete" | "error">("idle");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const signalingRef = useRef<SignalingService | null>(null);
  const peerRef = useRef<any>(null);
  const senderRef = useRef<FileSender | null>(null);

  useEffect(() => {
    signalingRef.current = new SignalingService();
    signalingRef.current.joinRoom(roomId);

    signalingRef.current.onUserJoined((userId) => {
      console.log("Receiver joined:", userId);
      setStatus("connecting");
      initiatePeer(userId);
    });

    signalingRef.current.onSignal(({ signal, from }) => {
      if (peerRef.current) {
        peerRef.current.signal(signal);
      }
    });

    return () => {
      signalingRef.current?.disconnect();
      peerRef.current?.destroy();
    };
  }, [roomId]);

  const initiatePeer = (targetUserId: string) => {
    peerRef.current = createPeer({
      initiator: true,
      onSignal: (signal) => {
        signalingRef.current?.sendSignal(roomId, signal, targetUserId);
      },
      onConnect: () => {
        setStatus("connected");
      },
      onData: (data) => {
        console.log("Received data from peer:", data);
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
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setStatus("waiting");
    }
  };

  const startTransfer = async () => {
    if (!file || !peerRef.current) return;

    setStatus("sending");
    senderRef.current = new FileSender(peerRef.current, file, (p) => {
      setProgress(p);
    });

    try {
      await senderRef.current.send();
      setStatus("complete");
    } catch (err: any) {
      setStatus("error");
      setErrorMessage(err.message);
    }
  };

  const reset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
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
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Send Files</h1>

          {status === "idle" && (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl p-12 transition-colors hover:border-blue-400">
              <input
                type="file"
                id="file-upload"
                className="hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                  <FileIcon className="text-blue-600 w-8 h-8" />
                </div>
                <span className="text-gray-900 font-medium">Choose a file</span>
                <span className="text-gray-400 text-sm mt-1">or drag and drop here</span>
              </label>
            </div>
          )}

          {status === "waiting" && file && (
            <div className="text-center">
              <div className="mb-8">
                <p className="text-gray-500 mb-4">Ask the receiver to scan this QR code</p>
                <QRCodeDisplay value={`${window.location.origin}/receive?room=${roomId}`} />
              </div>
              <div className="bg-gray-50 p-4 rounded-xl flex items-center justify-between mb-6">
                <div className="flex items-center overflow-hidden">
                  <FileIcon className="text-blue-500 w-5 h-5 mr-3 flex-shrink-0" />
                  <span className="text-gray-700 font-medium truncate">{file.name}</span>
                </div>
                <button onClick={reset} className="text-gray-400 hover:text-red-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex items-center justify-center text-blue-600 font-medium">
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Waiting for connection...
              </div>
            </div>
          )}

          {status === "connecting" && (
            <div className="flex flex-col items-center py-12">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
              <p className="text-gray-900 font-medium">Establishing secure connection...</p>
            </div>
          )}

          {status === "connected" && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="text-emerald-600 w-8 h-8" />
              </div>
              <p className="text-gray-900 font-semibold mb-6">Connected to receiver!</p>
              <button
                onClick={startTransfer}
                className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-colors"
              >
                Start Transfer
              </button>
            </div>
          )}

          {status === "sending" && (
            <div className="py-8">
              <div className="flex justify-between mb-2">
                <span className="text-gray-900 font-medium">Transferring...</span>
                <span className="text-blue-600 font-bold">{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
                <motion.div 
                  className="bg-blue-600 h-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-gray-400 text-sm mt-4 text-center">
                Keep the browser open until transfer completes
              </p>
            </div>
          )}

          {status === "complete" && (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="text-emerald-600 w-10 h-10" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Transfer Complete!</h2>
              <p className="text-gray-500 mb-8">Your file has been sent successfully.</p>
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
                onClick={reset}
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

export default Send;
