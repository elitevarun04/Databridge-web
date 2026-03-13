import React from "react";
import { useNavigate } from "react-router-dom";
import { Send, Download, Share2 } from "lucide-react";
import { motion } from "motion/react";

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F5F5F7] flex flex-col items-center justify-center p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-200">
          <Share2 className="text-white w-10 h-10" />
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-2 tracking-tight">DataBridge</h1>
        <p className="text-gray-500 text-lg max-w-xs mx-auto">
          Secure, P2P file transfer across any device.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/send")}
          className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center group transition-all hover:shadow-md"
        >
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-blue-600 transition-colors">
            <Send className="text-blue-600 w-8 h-8 group-hover:text-white transition-colors" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Send Files</h2>
          <p className="text-gray-500 text-sm">Share files with nearby devices</p>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/receive")}
          className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center group transition-all hover:shadow-md"
        >
          <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-emerald-600 transition-colors">
            <Download className="text-emerald-600 w-8 h-8 group-hover:text-white transition-colors" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Receive Files</h2>
          <p className="text-gray-500 text-sm">Scan QR to start receiving</p>
        </motion.button>
      </div>

      <footer className="mt-20 text-gray-400 text-sm">
        No internet required for transfer • P2P Encrypted
      </footer>
    </div>
  );
};

export default Home;
