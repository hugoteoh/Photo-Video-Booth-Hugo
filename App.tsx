import React, { useState, useEffect, useRef } from 'react';
import { STYLES } from './constants';
import { GeneratedImage, AppState, Session } from './types';
import { generateStylizedImage } from './services/geminiService';
// Switched to generic API Service (Cloudflare Workers)
import { saveSessionToCloud, getSessionFromCloud, getRecentSessionsFromCloud } from './services/api';
import Camera from './components/Camera';
import PrintPreview from './components/PrintPreview';
import { Loader2, AlertCircle, Upload, Camera as CameraIcon, History, ChevronRight, Cloud, CheckCircle } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  const [history, setHistory] = useState<Session[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // --- Initialization & Routing ---
  useEffect(() => {
    // 1. Load History from Cloud
    const loadHistory = async () => {
      try {
        const storedHistory = await getRecentSessionsFromCloud();
        setHistory(storedHistory);
      } catch (e) {
        console.warn("Failed to load history from Cloud", e);
      }
    };
    loadHistory();

    // 2. Check URL for Session ID (QR Code Handling)
    const params = new URLSearchParams(window.location.search);
    const urlSessionId = params.get('session');

    if (urlSessionId) {
      loadSession(urlSessionId);
    }
  }, []);

  // --- Session Persistence ---
  const loadSession = async (id: string) => {
    try {
      const session = await getSessionFromCloud(id);

      if (session) {
        setSessionId(session.id);
        setOriginalImage(session.originalImage);
        setGeneratedImages(session.generatedImages);
        setAppState(AppState.GALLERY);
      } else {
        // Session not found
        setAppState(AppState.SESSION_ERROR);
      }
    } catch (e) {
      setAppState(AppState.SESSION_ERROR);
    }
  };

  const saveSession = async (currentImages: GeneratedImage[], force = false) => {
    if (!sessionId) return;

    // Prevent autosaving on every tiny change, wait until at least one image is done or it's a forced save
    const hasGenerated = currentImages.some(img => img.imageUrl !== null);
    if (!hasGenerated && !force) return;

    setIsSaving(true);

    const sessionToSave: Session = {
      id: sessionId,
      timestamp: Date.now(),
      originalImage: originalImage, 
      generatedImages: currentImages
    };

    // Save to Cloud (Async)
    try {
      // This returns the session with updated Cloud URLs
      const cloudSession = await saveSessionToCloud(sessionToSave);
      
      // Update local state with Cloud URLs to prevent re-uploading
      setGeneratedImages(cloudSession.generatedImages);
      if (cloudSession.originalImage) {
        setOriginalImage(cloudSession.originalImage);
      }

      // Update History List
      setHistory(prev => {
        const filtered = prev.filter(s => s.id !== sessionId);
        return [cloudSession, ...filtered].slice(0, 10);
      });
    } catch (e) {
      console.error("Failed to save session to Cloud", e);
    } finally {
      setIsSaving(false);
    }
  };

  // Update storage when all images are generated or roughly every time a new one finishes
  useEffect(() => {
    if (appState === AppState.GALLERY && sessionId) {
       // Simple debounce mechanism or check
       const completedCount = generatedImages.filter(img => img.imageUrl && !img.loading).length;
       if (completedCount > 0) {
         saveSession(generatedImages);
       }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generatedImages, sessionId, appState]);


  // --- Core Logic ---

  const handleCapture = (imageData: string) => {
    setOriginalImage(imageData);
    // Generate a unique session ID for this batch of photos
    const newSessionId = Date.now().toString(36) + Math.random().toString(36).substr(2);
    setSessionId(newSessionId);
    setAppState(AppState.PROCESSING);
    startGeneration(imageData, newSessionId);
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          handleCapture(result);
        }
      };
      reader.readAsDataURL(file);
    }
    // Reset input value to allow selecting the same file again
    if (event.target) {
        event.target.value = '';
    }
  };

  const startGeneration = async (baseImage: string, currentSessionId: string) => {
    // Reset state
    const initialImages = STYLES.map(style => ({
      styleId: style.id,
      imageUrl: null,
      loading: true
    }));
    setGeneratedImages(initialImages);
    setAppState(AppState.GALLERY);

    // Create an array of promises, one for each style
    const promises = STYLES.map(async (style, index) => {
      try {
        const resultUrl = await generateStylizedImage(baseImage, style.prompt);
        
        // Update state immediately upon success for this specific image
        setGeneratedImages(prev => {
          const newImages = [...prev];
          newImages[index] = { ...newImages[index], imageUrl: resultUrl, loading: false };
          return newImages;
        });
        return resultUrl;
      } catch (error) {
        console.error(`Failed to generate ${style.name}`, error);
        
        // Update state on failure
        setGeneratedImages(prev => {
          const newImages = [...prev];
          newImages[index] = { ...newImages[index], loading: false, error: "Generation Failed" };
          return newImages;
        });
        throw error;
      }
    });

    // Use allSettled to ensure we wait for all attempts to finish (success or fail)
    // This doesn't block the UI updates above, but marks the end of the batch process
    await Promise.allSettled(promises);
  };

  const handleImageSelect = (index: number) => {
    if (generatedImages[index].imageUrl) {
      setSelectedImageIndex(index);
      setAppState(AppState.PREVIEW);
    }
  };

  const resetApp = () => {
    // Hard reload to origin to ensure query params are cleared and 404s avoided
    window.location.href = window.location.origin;
  };

  // --- RENDER HELPERS ---

  const renderIdle = () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 to-black text-white p-8 relative">
      <div className="flex flex-col items-center z-10 w-full max-w-4xl">
        <h1 className="text-5xl md:text-6xl font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 text-center">
          AI PHOTO BOOTH
        </h1>
        <p className="text-lg md:text-xl mb-12 tracking-widest uppercase text-gray-400 text-center">AI Career Booth</p>
        
        <div className="flex flex-col md:flex-row gap-6 w-full justify-center items-stretch mb-16">
          <button 
            onClick={() => setAppState(AppState.CAMERA)}
            className="flex-1 flex flex-col items-center justify-center gap-4 px-8 py-12 bg-white text-black rounded-3xl hover:scale-105 transition-transform shadow-[0_0_40px_rgba(255,255,255,0.2)] group min-w-[240px]"
          >
            <div className="p-5 bg-black rounded-full text-white group-hover:bg-yellow-400 group-hover:text-black transition-colors duration-300">
              <CameraIcon size={48} />
            </div>
            <span className="text-2xl font-black tracking-wider">TAKE PHOTO</span>
            <span className="text-gray-500 text-sm font-semibold">Use Camera</span>
          </button>

          <button 
            onClick={triggerFileUpload}
            className="flex-1 flex flex-col items-center justify-center gap-4 px-8 py-12 bg-gray-800 text-white border-2 border-gray-700 rounded-3xl hover:scale-105 hover:bg-gray-700 transition-transform shadow-xl group min-w-[240px]"
          >
            <div className="p-5 bg-gray-700 rounded-full text-gray-300 group-hover:bg-white group-hover:text-black transition-colors duration-300">
              <Upload size={48} />
            </div>
            <span className="text-2xl font-black tracking-wider">UPLOAD PHOTO</span>
            <span className="text-gray-400 text-sm font-semibold">From Device</span>
          </button>
        </div>

        {/* History Section */}
        {history.length > 0 && (
          <div className="w-full max-w-2xl">
            <h3 className="text-gray-500 font-bold mb-4 uppercase tracking-wider flex items-center gap-2">
              <History size={20} /> Recent Cloud Sessions
            </h3>
            <div className="bg-gray-900/50 rounded-2xl border border-white/10 divide-y divide-white/10 max-h-60 overflow-y-auto">
              {history.map((session) => (
                <button 
                  key={session.id}
                  onClick={() => loadSession(session.id)}
                  className="w-full flex items-center p-4 hover:bg-white/5 transition-colors text-left gap-4"
                >
                  <div className="w-12 h-12 bg-gray-800 rounded-lg overflow-hidden">
                     {session.generatedImages.find(i => i.imageUrl)?.imageUrl && (
                       <img src={session.generatedImages.find(i => i.imageUrl)?.imageUrl!} alt="Preview" className="w-full h-full object-cover" />
                     )}
                  </div>
                  <div className="flex-grow">
                    <p className="font-bold text-white">Session {session.id.slice(0,6)}</p>
                    <p className="text-xs text-gray-400">{new Date(session.timestamp).toLocaleString()}</p>
                  </div>
                  <ChevronRight className="text-gray-600" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      
      <input 
        type="file" 
        ref={fileInputRef}
        className="hidden" 
        accept="image/*"
        onChange={handleFileChange}
      />
    </div>
  );

  const renderGallery = () => (
    <div className="min-h-screen bg-gray-900 p-4 sm:p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white">Your Career Portraits</h2>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-gray-400 text-sm">Tap an image to print or save</p>
            {isSaving && <span className="text-xs text-yellow-500 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Syncing to Cloud...</span>}
            {!isSaving && <span className="text-xs text-green-500 flex items-center gap-1"><CheckCircle className="w-3 h-3"/> Saved to Cloud</span>}
          </div>
        </div>
        <button onClick={resetApp} className="px-6 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 font-bold shadow-lg transition-colors">
          Start Over
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 pb-20">
        {STYLES.map((style, index) => {
          const imgData = generatedImages[index] || { styleId: style.id, imageUrl: null, loading: true };
          return (
            <div 
              key={style.id}
              onClick={() => handleImageSelect(index)}
              className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all hover:scale-105 hover:shadow-2xl hover:z-10 bg-gray-800 group ${style.color} ${imgData.loading ? 'border-gray-700' : ''}`}
            >
              {imgData.loading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800 text-white">
                  <Loader2 className="w-10 h-10 animate-spin mb-2 text-yellow-400" />
                  <span className="text-xs font-mono animate-pulse">Developing...</span>
                </div>
              ) : imgData.error ? (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-red-400 p-4 text-center">
                  <AlertCircle className="w-8 h-8 mb-2" />
                  <span className="text-xs font-bold">Failed</span>
                </div>
              ) : (
                <>
                  <img 
                    src={imgData.imageUrl || ''} 
                    alt={style.name} 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-3 translate-y-full group-hover:translate-y-0 transition-transform">
                    <p className="text-white font-bold text-sm">{style.name}</p>
                    <p className="text-gray-300 text-xs">Tap to Print</p>
                  </div>
                </>
              )}
              
              {/* Style Badge */}
              <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md px-2 py-1 rounded text-[10px] font-bold text-white border border-white/10">
                {style.name}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderSessionError = () => (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-8 text-center text-white">
      <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-6">
        <Cloud className="w-10 h-10 text-red-500" />
      </div>
      <h2 className="text-3xl font-bold mb-4">Session Not Found</h2>
      <p className="max-w-md text-gray-400 mb-8">
        We couldn't find the photos for this session in the cloud.
      </p>
      <div className="bg-gray-900 p-4 rounded-lg max-w-md text-left mb-8 text-sm text-gray-400">
          Possible reasons:
          <ul className="list-disc pl-4 mt-2 space-y-1">
              <li>The session ID is incorrect.</li>
              <li>The Cloudflare Worker URL in <code>services/api.ts</code> is not configured.</li>
              <li>The Worker is not correctly connected to R2 or KV/D1.</li>
          </ul>
      </div>
      <button 
        onClick={resetApp}
        className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors"
      >
        Go to Home
      </button>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-black text-white">
      {appState === AppState.IDLE && renderIdle()}
      {appState === AppState.CAMERA && (
        <Camera 
          onCapture={handleCapture} 
          onCancel={() => setAppState(AppState.IDLE)}
        />
      )}
      {appState === AppState.PROCESSING && (
        <div className="flex flex-col items-center justify-center h-screen bg-black">
          <Loader2 className="w-16 h-16 text-yellow-400 animate-spin" />
          <h2 className="text-2xl mt-4 font-bold animate-pulse">Initializing AI Engine...</h2>
        </div>
      )}
      {appState === AppState.GALLERY && renderGallery()}
      {appState === AppState.SESSION_ERROR && renderSessionError()}
      {appState === AppState.PREVIEW && selectedImageIndex !== null && generatedImages[selectedImageIndex].imageUrl && (
        <PrintPreview 
          imageUrl={generatedImages[selectedImageIndex].imageUrl!} 
          styleConfig={STYLES[selectedImageIndex]}
          sessionId={sessionId}
          onBack={() => setAppState(AppState.GALLERY)}
        />
      )}
    </div>
  );
};

export default App;