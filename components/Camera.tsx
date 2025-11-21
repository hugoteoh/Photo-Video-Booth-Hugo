import React, { useRef, useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface CameraProps {
  onCapture: (imageData: string) => void;
  onCancel: () => void;
}

const Camera: React.FC<CameraProps> = ({ onCapture, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 960, facingMode: "user" }, // 4:3 aspect ratio
          audio: false 
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCaptureClick = () => {
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      // Countdown finished, capture
      takePhoto();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Mirror the image if it's a selfie camera for natural feel
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onCapture(dataUrl);
      }
    }
    setCountdown(null);
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-black text-white z-50">
      {/* Top Bar */}
      <div className="h-16 flex items-center justify-between px-6 bg-black/50 backdrop-blur-md z-10">
        <button 
          onClick={onCancel} 
          className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-sm font-semibold text-white"
        >
          Cancel
        </button>
        <span className="text-sm font-medium tracking-widest uppercase text-white/70">Photo Mode</span>
        <div className="w-16"></div> {/* Spacer for balance */}
      </div>

      {/* Viewfinder */}
      <div className="flex-grow relative flex items-center justify-center overflow-hidden bg-black">
        <div className="relative w-full max-w-2xl aspect-[3/4] md:aspect-[4/3] md:rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/10">
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className="w-full h-full object-cover transform -scale-x-100" 
          />
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Countdown Overlay */}
          {countdown !== null && countdown > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm z-20">
              <span className="text-[120px] font-thin text-white drop-shadow-lg tabular-nums animate-pulse">
                {countdown}
              </span>
            </div>
          )}

          {/* Subtle Grid Lines (Rule of Thirds) */}
          <div className="absolute inset-0 pointer-events-none opacity-10">
              <div className="w-full h-1/3 border-b border-white absolute top-0"></div>
              <div className="w-full h-1/3 border-b border-white absolute top-1/3"></div>
              <div className="h-full w-1/3 border-r border-white absolute left-0"></div>
              <div className="h-full w-1/3 border-r border-white absolute left-1/3"></div>
          </div>
        </div>
      </div>

      {/* Bottom Control Bar */}
      <div className="h-32 md:h-40 flex items-center justify-center bg-black px-8 pb-8">
        <button 
          onClick={handleCaptureClick}
          disabled={countdown !== null}
          className="group relative"
        >
          {/* Shutter Button Design */}
          <div className="w-20 h-20 rounded-full border-4 border-white bg-transparent flex items-center justify-center transition-transform group-active:scale-95">
            <div className="w-[68px] h-[68px] rounded-full bg-white group-hover:bg-gray-200 transition-colors"></div>
          </div>
        </button>
      </div>
    </div>
  );
};

export default Camera;