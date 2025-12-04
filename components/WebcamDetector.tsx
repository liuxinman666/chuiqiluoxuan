import React, { useEffect, useRef, useState } from 'react';
import { DetectionStatus } from '../types';

interface WebcamDetectorProps {
  onPoutChange: (isPouting: boolean, ratio: number, strength: number) => void;
  onStatusChange: (status: DetectionStatus) => void;
}

const WebcamDetector: React.FC<WebcamDetectorProps> = ({ onPoutChange, onStatusChange }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [threshold, setThreshold] = useState(0.45); // Adjust sensitivity
  const [currentRatio, setCurrentRatio] = useState(0);
  const [debug, setDebug] = useState(false);

  useEffect(() => {
    let faceMesh: any;
    let camera: any;

    const initMediaPipe = async () => {
      try {
        onStatusChange(DetectionStatus.LOADING);
        
        // Wait for scripts to load if they haven't yet (simple retry)
        if (!(window as any).FaceMesh) {
            console.log('Waiting for MediaPipe...');
            setTimeout(initMediaPipe, 500);
            return;
        }

        faceMesh = new (window as any).FaceMesh({
          locateFile: (file: string) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
          },
        });

        faceMesh.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        faceMesh.onResults(onResults);

        if (videoRef.current) {
          camera = new (window as any).Camera(videoRef.current, {
            onFrame: async () => {
              if (videoRef.current) {
                await faceMesh.send({ image: videoRef.current });
              }
            },
            width: 640,
            height: 480,
          });
          await camera.start();
          onStatusChange(DetectionStatus.READY);
        }
      } catch (error) {
        console.error("Failed to init MediaPipe", error);
        onStatusChange(DetectionStatus.ERROR);
      }
    };

    initMediaPipe();

    return () => {
      if (camera) camera.stop();
      if (faceMesh) faceMesh.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Use a ref for threshold to access it in the closure without re-binding everything
  const thresholdRef = useRef(threshold);
  useEffect(() => { thresholdRef.current = threshold; }, [threshold]);

  const onResults = (results: any) => {
    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const landmarks = results.multiFaceLandmarks[0];

      // Key Landmarks for Pout Detection
      // 61: Mouth Corner Left
      // 291: Mouth Corner Right
      // 234: Face Left (Cheek)
      // 454: Face Right (Cheek)
      
      const mouthLeft = landmarks[61];
      const mouthRight = landmarks[291];
      const faceLeft = landmarks[234];
      const faceRight = landmarks[454];

      const dist = (p1: any, p2: any) => Math.hypot(p1.x - p2.x, p1.y - p2.y);

      const mouthWidth = dist(mouthLeft, mouthRight);
      const faceWidth = dist(faceLeft, faceRight);

      // Ratio: How wide is the mouth compared to the face?
      // When pouting, mouth width decreases significantly.
      const ratio = mouthWidth / faceWidth;
      
      setCurrentRatio(ratio);

      const currentThreshold = thresholdRef.current;
      const isPouting = ratio < currentThreshold;

      // Calculate strength (0.0 to 1.0)
      // Assuming 0.25 is a "max" pout (very small mouth width)
      const minPoutRatio = 0.25; 
      let strength = 0;
      if (isPouting) {
        // Map ratio from threshold -> minPoutRatio to 0 -> 1
        strength = (currentThreshold - ratio) / (currentThreshold - minPoutRatio);
        strength = Math.max(0, Math.min(1, strength));
      }
      
      onPoutChange(isPouting, ratio, strength);
    } else {
        onPoutChange(false, 0, 0);
    }
  };

  return (
    <div className="absolute top-4 left-4 z-50 flex flex-col gap-2 p-3 bg-black/40 backdrop-blur-md rounded-xl border border-white/10 shadow-xl transition-opacity hover:opacity-100 opacity-80">
      <div className="relative overflow-hidden rounded-lg w-32 h-24 bg-black">
        <video
          ref={videoRef}
          className="absolute w-full h-full object-cover transform scale-x-[-1]" // Mirror
          playsInline
          muted
        />
        <div className={`absolute bottom-0 left-0 right-0 h-1 ${currentRatio < threshold ? 'bg-pink-500' : 'bg-white/20'}`} />
      </div>
      
      <div className="flex flex-col gap-1">
         <div className="flex justify-between items-center text-xs text-gray-300">
            <span>Sensitivity</span>
            <span>{(threshold * 100).toFixed(0)}</span>
         </div>
         <input 
           type="range" 
           min="0.2" 
           max="0.6" 
           step="0.01"
           value={threshold}
           onChange={(e) => setThreshold(parseFloat(e.target.value))}
           className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-pink-500"
         />
      </div>

      <button 
        onClick={() => setDebug(!debug)}
        className="text-[10px] text-gray-500 hover:text-white text-left"
      >
        {debug ? 'Hide Debug' : 'Show Debug'}
      </button>
      
      {debug && (
        <div className="text-[10px] text-green-400 font-mono">
            Ratio: {currentRatio.toFixed(3)} <br/>
            Threshold: {threshold.toFixed(3)}
        </div>
      )}
    </div>
  );
};

export default WebcamDetector;