
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { VisualizerProps, StructureItem, StructureStep, Algorithm } from '../../types';
import { structureGenerator } from '../../services/algorithmService';
import { Plus, Minus } from 'lucide-react';

interface Props extends VisualizerProps {
    type: Algorithm.STACK | Algorithm.QUEUE;
}

const StructureVisualizer: React.FC<Props> = ({ 
  isPlaying, playbackSpeed, onLog, resetSignal, onComplete, type
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [items, setItems] = useState<StructureItem[]>([]);
  const [inputValue, setInputValue] = useState('');
  
  // Animation
  const [generator, setGenerator] = useState<Generator<StructureStep, StructureItem[], unknown> | null>(null);
  const [currentStep, setCurrentStep] = useState<StructureStep | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // Reset
  useEffect(() => {
      setItems([]);
      setGenerator(null);
      setCurrentStep(null);
      setIsAnimating(false);
      onLog(`${type} reset.`, "info");
  }, [resetSignal, type, onLog]);

  const runAction = (action: 'ADD' | 'REMOVE') => {
      if (isAnimating) return;
      const mode = type === Algorithm.STACK ? 'STACK' : 'QUEUE';
      const gen = structureGenerator(mode, action, items, inputValue);
      setGenerator(gen);
      setIsAnimating(true);
      if (action === 'ADD') setInputValue('');
  };

  const performStep = useCallback(() => {
    if (!generator) return;
    const next = generator.next();
    if (!next.done) {
        const step = next.value as StructureStep;
        setCurrentStep(step);
        if (step.description) onLog(step.description, 'process');
    } else {
        const result = next.value as StructureItem[];
        setItems(result);
        setGenerator(null);
        setCurrentStep(null);
        setIsAnimating(false);
        onComplete();
    }
  }, [generator, onLog, onComplete]);

  useEffect(() => {
    if (isAnimating) {
        const interval = Math.max(100, 600 - (playbackSpeed * 5));
        const timer = setInterval(performStep, interval);
        return () => clearInterval(timer);
    }
  }, [isAnimating, playbackSpeed, performStep]);

  // Render
  const render = useCallback(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;

      // Background
      ctx.fillStyle = '#0a0a12'; ctx.fillRect(0, 0, w, h);

      const displayItems = currentStep ? currentStep.items : items;
      const itemSize = 60;
      const gap = 10;

      if (type === Algorithm.STACK) {
          // Draw Container (Bottom Center)
          const cx = w / 2;
          const containerW = itemSize + 20;
          const containerH = h * 0.7;
          const bottomY = h - 50;
          
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx - containerW/2, bottomY - containerH); // Top Left
          ctx.lineTo(cx - containerW/2, bottomY); // Bottom Left
          ctx.lineTo(cx + containerW/2, bottomY); // Bottom Right
          ctx.lineTo(cx + containerW/2, bottomY - containerH); // Top Right
          ctx.stroke();

          // Draw Items (Stack from bottom)
          displayItems.forEach((item, i) => {
              const x = cx - itemSize/2;
              let y = bottomY - 10 - (i + 1) * (itemSize + gap);
              
              if (item.state === 'entering') y -= 50; // Animate drop
              if (item.state === 'leaving') y -= 100; // Animate fly out

              ctx.fillStyle = item.state === 'idle' ? '#00f0ff' : '#ff003c';
              ctx.fillRect(x, y, itemSize, itemSize);
              
              ctx.fillStyle = '#000';
              ctx.font = 'bold 16px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(item.value, x + itemSize/2, y + itemSize/2);
          });
      } else {
          // QUEUE (Horizontal Pipe)
          const cy = h / 2;
          const pipeH = itemSize + 20;
          
          // Draw Pipe Lines
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(50, cy - pipeH/2); ctx.lineTo(w - 50, cy - pipeH/2);
          ctx.moveTo(50, cy + pipeH/2); ctx.lineTo(w - 50, cy + pipeH/2);
          ctx.stroke();

          // Draw Items (Left to Right)
          displayItems.forEach((item, i) => {
              let x = 100 + i * (itemSize + gap);
              const y = cy - itemSize/2;

              if (item.state === 'entering') x += 50; 
              if (item.state === 'leaving') x -= 50; 

              ctx.fillStyle = item.state === 'idle' ? '#00f0ff' : '#ff003c';
              ctx.fillRect(x, y, itemSize, itemSize);
              
              ctx.fillStyle = '#000';
              ctx.font = 'bold 16px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(item.value, x + itemSize/2, y + itemSize/2);
          });
      }

  }, [items, currentStep, type]);

  useEffect(() => { render(); window.addEventListener('resize', render); return () => window.removeEventListener('resize', render); }, [render]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
        <canvas ref={canvasRef} className="block w-full h-full" />
        {/* Controls */}
        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 flex space-x-4 bg-nexus-panel/80 p-4 rounded-xl border border-gray-700 backdrop-blur">
             <input type="text" maxLength={3} value={inputValue} onChange={e => setInputValue(e.target.value)} placeholder="Val" className="w-20 bg-black/50 border border-gray-600 rounded px-2 text-white text-center" />
             <button onClick={() => runAction('ADD')} className="flex items-center space-x-2 text-nexus-accent hover:text-white"><Plus className="w-5 h-5"/> <span>{type === Algorithm.STACK ? 'PUSH' : 'ENQUEUE'}</span></button>
             <div className="w-px bg-gray-600"></div>
             <button onClick={() => runAction('REMOVE')} className="flex items-center space-x-2 text-nexus-danger hover:text-white"><Minus className="w-5 h-5"/> <span>{type === Algorithm.STACK ? 'POP' : 'DEQUEUE'}</span></button>
        </div>
    </div>
  );
};

export default StructureVisualizer;
