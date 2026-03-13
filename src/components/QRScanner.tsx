import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, AlertCircle } from "lucide-react";

interface QRScannerProps {
  onScan: (data: string) => void;
  onError?: (error: string) => void;
}

export const QRScanner: React.FC<QRScannerProps> = ({ onScan, onError }) => {
  const [error, setError] = useState<string | null>(null);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    const scannerId = "qr-reader";
    const html5QrCode = new Html5Qrcode(scannerId);
    html5QrCodeRef.current = html5QrCode;

    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    // Start scanning with back camera by default
    html5QrCode.start(
      { facingMode: "environment" },
      config,
      (decodedText) => {
        onScan(decodedText);
        // Stop after successful scan
        html5QrCode.stop().catch(err => console.error("Error stopping scanner", err));
      },
      (errorMessage) => {
        // This is called for every frame where no QR code is found, so we don't set error state here
      }
    ).catch((err) => {
      console.error("Unable to start scanning", err);
      setError("Camera access denied or not found. Please ensure you have granted camera permissions and are using HTTPS.");
      if (onError) onError(err);
    });

    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch((err) => console.error("Error stopping scanner on cleanup", err));
      }
    };
  }, [onScan, onError]);

  return (
    <div className="w-full max-w-md mx-auto overflow-hidden rounded-2xl shadow-lg bg-zinc-900 border border-white/10">
      <div className="relative aspect-square bg-black flex items-center justify-center">
        <div id="qr-reader" className="w-full h-full" />
        
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-zinc-900/90">
            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
            <p className="text-sm text-zinc-300 mb-4">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-white text-black rounded-lg text-sm font-medium"
            >
              Retry
            </button>
          </div>
        )}

        {!error && (
          <div className="absolute inset-0 pointer-events-none border-2 border-white/20 m-12 rounded-xl">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg" />
          </div>
        )}
      </div>
      
      <div className="p-4 bg-zinc-800 flex items-center justify-center gap-2 text-zinc-400">
        <Camera className="w-4 h-4" />
        <span className="text-xs font-medium uppercase tracking-wider">Scanning for QR Code</span>
      </div>
    </div>
  );
};
