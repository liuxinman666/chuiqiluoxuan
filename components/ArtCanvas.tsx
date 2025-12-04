import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';

interface ArtCanvasProps {
  isPouting: boolean;
  strength: number;
}

export interface ArtCanvasRef {
  getSnapshot: () => string | null;
}

const ArtCanvas = forwardRef<ArtCanvasRef, ArtCanvasProps>(({ isPouting, strength }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  
  // State refs to persist animation values across renders
  const stateRef = useRef({
    baseRadius: 10,
    maxTheta: Math.PI * 40, // TWO_PI * 20
    currentTheta: 0,
    currentRotation: 0, // Track rotation independently
    pulseTime: 0,       // Track pulse animation time independently
  });

  // Mouse tracking
  const mouseRef = useRef({ x: 0, y: 0 });

  useImperativeHandle(ref, () => ({
    getSnapshot: () => {
      if (canvasRef.current) {
        return canvasRef.current.toDataURL('image/png');
      }
      return null;
    }
  }));

  const isPoutingRef = useRef(isPouting);
  const strengthRef = useRef(strength);

  useEffect(() => {
    isPoutingRef.current = isPouting;
    strengthRef.current = strength;
  }, [isPouting, strength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Resize
    const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // Mouse
    const onMouseMove = (e: MouseEvent) => {
        mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMouseMove);

    // Helper functions
    const map = (value: number, start1: number, stop1: number, start2: number, stop2: number) => {
      return start2 + (stop2 - start2) * ((value - start1) / (stop1 - start1));
    };

    const draw = () => {
        const { width, height } = canvas;
        const state = stateRef.current;
        const pouting = isPoutingRef.current; // Read latest prop from ref
        const currentStrength = strengthRef.current;

        // Clear
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.translate(width / 2, height / 2);

        // Logic Update
        const maxR = Math.min(width, height) / 2 - 20;
        const maxAllowedTheta = maxR / state.baseRadius;

        if (pouting) {
            // Only extend and rotate when pouting
            state.currentTheta += 0.15; 
            if (state.currentTheta > maxAllowedTheta) state.currentTheta = maxAllowedTheta;

            // Rotation and Pulse speed increase with strength
            state.currentRotation += 0.005 + (currentStrength * 0.02); 
            state.pulseTime += 0.05 + (currentStrength * 0.1); 
        } else {
            // If not pouting (or hand covering mouth), retract.
            // Do NOT increment rotation or pulseTime, causing it to "stop rotating".
            state.currentTheta -= 0.15; 
            if (state.currentTheta < 0) state.currentTheta = 0;
        }

        // Apply the calculated rotation
        ctx.rotate(state.currentRotation);

        let theta = 0;
        const mouseInfluence = map(mouseRef.current.x, 0, width, -60, 60);

        while (theta < state.currentTheta) {
            const r = state.baseRadius * theta;
            const x = Math.cos(theta) * r;
            const y = Math.sin(theta) * r;

            let hue = map(theta, 0, state.maxTheta, 200, 360) + mouseInfluence;
            hue = hue % 360;
            if (hue < 0) hue += 360;

            const sinVal = Math.sin(theta * 1.5 + state.pulseTime);
            // Size increases with strength
            const baseSize = 10;
            const maxSize = 20 + (currentStrength * 25); 
            const radiusSize = map(sinVal, -1, 1, baseSize, maxSize);

            ctx.beginPath();
            ctx.arc(x, y, radiusSize / 2, 0, Math.PI * 2);
            
            // Adjust Brightness (Lightness) and Saturation based on strength
            // Normal: 80% Sat, 50% Light
            // Strong Pout: 100% Sat, 80% Light
            const saturation = 80 + (currentStrength * 20);
            const lightness = 50 + (currentStrength * 30);
            
            ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`; 
            ctx.fill();

            const arcStep = 25;
            const angleStep = arcStep / Math.sqrt(r * r + state.baseRadius * state.baseRadius);
            theta += angleStep;
        }

        ctx.restore();

        requestRef.current = requestAnimationFrame(draw);
    };
    
    requestRef.current = requestAnimationFrame(draw);

    return () => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('mousemove', onMouseMove);
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []); // Run once, relies on refs

  return <canvas ref={canvasRef} className="block w-full h-full" />;
});

export default ArtCanvas;