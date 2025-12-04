import React, { useState, useRef } from 'react';
import WebcamDetector from './components/WebcamDetector';
import ArtCanvas, { ArtCanvasRef } from './components/ArtCanvas';
import { DetectionStatus } from './types';
import { analyzeArtVibe } from './services/geminiService';

const App: React.FC = () => {
  const [isPouting, setIsPouting] = useState(false);
  const [poutStrength, setPoutStrength] = useState(0);
  const [status, setStatus] = useState<DetectionStatus>(DetectionStatus.LOADING);
  const canvasRef = useRef<ArtCanvasRef>(null);
  const [geminiResult, setGeminiResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handlePoutChange = (pouting: boolean, ratio: number, strength: number) => {
    setIsPouting(pouting);
    setPoutStrength(strength);
  };

  const handleGeminiAnalysis = async () => {
    if (!canvasRef.current) return;
    
    setIsAnalyzing(true);
    setGeminiResult(null);
    
    const snapshot = canvasRef.current.getSnapshot();
    if (snapshot) {
      const poem = await analyzeArtVibe(snapshot);
      setGeminiResult(poem);
    }
    setIsAnalyzing(false);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* Background Canvas */}
      <div className="absolute inset-0 z-0">
        <ArtCanvas ref={canvasRef} isPouting={isPouting} strength={poutStrength} />
      </div>

      {/* Camera & Controls Overlay */}
      <WebcamDetector 
        onPoutChange={handlePoutChange} 
        onStatusChange={setStatus} 
      />

      {/* Loading Overlay */}
      {status === DetectionStatus.LOADING && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 text-white">
          <div className="text-center animate-pulse">
            <h2 className="text-2xl font-bold mb-2">Initializing Vision...</h2>
            <p className="text-gray-400">Please allow camera access.</p>
          </div>
        </div>
      )}

      {/* Interaction Prompt */}
      {status === DetectionStatus.READY && !isPouting && (
        <div className="absolute top-10 left-1/2 transform -translate-x-1/2 z-10 pointer-events-none">
          <div className="bg-black/30 backdrop-blur-sm px-6 py-2 rounded-full border border-white/10 text-white/80 animate-bounce">
            😗 Pout your lips to extend the spiral!
          </div>
        </div>
      )}
      
      {/* Pout Indicator */}
      {isPouting && (
         <div className="absolute top-24 left-1/2 transform -translate-x-1/2 z-10 pointer-events-none flex flex-col items-center gap-2">
          <div className="text-pink-500 font-bold text-4xl animate-pulse opacity-80" style={{ textShadow: `0 0 ${10 + poutStrength * 20}px #ec4899` }}>
            POUT DETECTED
          </div>
          <div className="w-32 h-2 bg-gray-800 rounded-full overflow-hidden border border-white/10">
            <div 
              className="h-full bg-gradient-to-r from-pink-600 to-yellow-300 transition-all duration-75 ease-out"
              style={{ width: `${Math.max(10, poutStrength * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Gemini AI Integration */}
      <div className="absolute bottom-8 right-8 z-40 flex flex-col items-end gap-4">
        {geminiResult && (
          <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 max-w-sm text-right shadow-2xl animate-fade-in-up">
            <p className="text-pink-200 font-serif italic text-lg leading-relaxed whitespace-pre-line">
              "{geminiResult}"
            </p>
            <div className="mt-2 text-xs text-white/40 uppercase tracking-widest">
              — Analyzed by Gemini 2.5 Flash
            </div>
          </div>
        )}
        
        <button
          onClick={handleGeminiAnalysis}
          disabled={isAnalyzing}
          className={`
            group relative px-6 py-3 rounded-full font-bold text-sm tracking-wider uppercase transition-all
            ${isAnalyzing ? 'bg-gray-800 text-gray-400 cursor-wait' : 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:scale-105 text-white shadow-lg hover:shadow-pink-500/50'}
          `}
        >
          {isAnalyzing ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Dreaming...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              ✨ Gemini Vibe Check
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

export default App;