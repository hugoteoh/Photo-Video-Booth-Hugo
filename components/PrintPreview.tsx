import React, { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { Printer, ArrowLeft, Download } from 'lucide-react';
import { StyleConfig } from '../types';

interface PrintPreviewProps {
  imageUrl: string;
  styleConfig: StyleConfig;
  sessionId: string;
  onBack: () => void;
}

const PrintPreview: React.FC<PrintPreviewProps> = ({ imageUrl, styleConfig, sessionId, onBack }) => {
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    const baseUrl = window.location.origin;
    setQrUrl(`${baseUrl}?session=${sessionId}`);
  }, [sessionId]);
  
  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `${styleConfig.name.replace(/\s+/g, '_')}_${sessionId.substring(0, 8)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-white text-black overflow-y-auto">
      <div className="container mx-auto px-4 py-6 flex flex-col items-center min-h-screen">
        {/* Navigation Bar - Hidden when printing */}
        <div className="w-full flex justify-between items-center mb-8 print:hidden">
            <button 
                onClick={onBack}
                className="flex items-center gap-2 text-gray-600 hover:text-black transition-colors"
            >
                <ArrowLeft size={24} />
                <span className="font-medium">Back to Gallery</span>
            </button>
            <div className="flex gap-3">
                <button 
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                    <Download size={20} />
                    <span>Save</span>
                </button>
                <button 
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors shadow-lg"
                >
                    <Printer size={20} />
                    <span>Print</span>
                </button>
            </div>
        </div>

        {/* Print Area */}
        <div className="bg-white p-8 rounded-2xl shadow-xl print:shadow-none print:p-0 max-w-2xl w-full flex flex-col items-center">
            
            {/* Header */}
            <div className="text-center mb-6">
                <h1 className="text-4xl font-black uppercase tracking-wider mb-2">{styleConfig.name}</h1>
                <div className="h-1 w-20 bg-black mx-auto"></div>
            </div>

            {/* Image Frame */}
            <div className="relative p-4 bg-white border-4 border-black shadow-sm mb-8 rotate-1 print:rotate-0 print:border-2 print:mb-4">
                 <div className="aspect-[3/4] w-full max-w-md overflow-hidden bg-gray-100">
                     <img src={imageUrl} alt={styleConfig.name} className="w-full h-full object-cover" />
                 </div>
            </div>

            {/* Footer / QR Code */}
            <div className="flex items-center justify-between w-full max-w-md border-t border-gray-200 pt-6 print:border-black">
                 <div className="flex flex-col">
                     <p className="font-bold text-lg">AI Photo Booth</p>
                     <p className="text-sm text-gray-600 print:text-black">Scan to download your photo</p>
                     <p className="text-xs text-gray-400 mt-1 print:hidden">{new Date().toLocaleDateString()}</p>
                 </div>
                 <div className="bg-white p-2">
                     <QRCode value={qrUrl} size={80} />
                 </div>
            </div>
        </div>
      </div>
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .fixed.inset-0 {
            position: static;
            overflow: visible;
            background: white;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:p-0 {
            padding: 0 !important;
          }
          /* Show only the print area content */
          .container, .container * {
            visibility: visible;
          }
          .container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default PrintPreview;