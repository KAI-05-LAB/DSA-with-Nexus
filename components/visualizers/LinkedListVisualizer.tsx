
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { VisualizerProps, LinkedListNode, ListStep } from '../../types';
import { linkedListGenerator } from '../../services/algorithmService';
import { ArrowRight, Trash2, Repeat } from 'lucide-react';

const LinkedListVisualizer: React.FC<VisualizerProps> = ({ 
  isPlaying, playbackSpeed, onLog, resetSignal, stepSignal, onComplete 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [nodes, setNodes] = useState<LinkedListNode[]>([]);
  const [inputValue, setInputValue] = useState('');
  
  // Animation
  const [generator, setGenerator] = useState<Generator<ListStep, LinkedListNode[], unknown> | null>(null);
  const [currentStep, setCurrentStep] = useState<ListStep | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // Reset
  useEffect(() => {
      setNodes([]);
      setGenerator(null);
      setCurrentStep(null);
      setIsAnimating(false);
      onLog("List cleared.", "info");
  }, [resetSignal, onLog]);

  // Actions
  const runAction = (action: 'INSERT' | 'DELETE' | 'REVERSE') => {
      if (isAnimating) return;
      
      const gen = linkedListGenerator(action, nodes, inputValue);
      setGenerator(gen);
      setIsAnimating(true);
      setInputValue('');
      onLog(`${action} operation started.`, 'info');
  };

  // Step Logic
  const performStep = useCallback(() => {
    if (!generator) return;
    const next = generator.next();
    if (!next.done) {
        const step = next.value as ListStep;
        setCurrentStep(step);
        if (step.description) onLog(step.description, 'process');
    } else {
        const result = next.value as LinkedListNode[];
        setNodes(result); // Final state
        setGenerator(null);
        setCurrentStep(null);
        setIsAnimating(false);
        onLog("Operation complete.", 'success');
        onComplete();
    }
  }, [generator, onLog, onComplete]);

  useEffect(() => {
    if (isAnimating) {
        const interval = Math.max(100, 800 - (playbackSpeed * 7));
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

      const width = canvas.width;
      const height = canvas.height;
      
      // Clear
      ctx.fillStyle = '#0a0a12';
      ctx.fillRect(0, 0, width, height);

      const displayNodes = currentStep ? currentStep.nodes : nodes;
      
      const startX = 50;
      const startY = height / 2;
      const nodeW = 60;
      const nodeH = 40;
      const gap = 60;

      displayNodes.forEach((node, i) => {
          const x = startX + i * (nodeW + gap);
          const y = startY - nodeH / 2;

          // Draw Box
          ctx.beginPath();
          ctx.rect(x, y, nodeW, nodeH);
          let fill = '#151520';
          let stroke = '#00f0ff';
          
          if (node.highlight === 'active') { fill = '#00f0ff'; stroke = '#fff'; }
          if (node.highlight === 'modified') { stroke = '#ff003c'; }

          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Text
          ctx.fillStyle = node.highlight === 'active' ? '#000' : '#fff';
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(node.value, x + nodeW/2, y + nodeH/2);

          // Pointer Arrow
          if (node.nextId !== null) {
              const nextIdx = displayNodes.findIndex(n => n.id === node.nextId);
              
              if (nextIdx !== -1) {
                // Determine direction based on index difference (handling reverse viz)
                const targetX = startX + nextIdx * (nodeW + gap);
                
                ctx.beginPath();
                ctx.strokeStyle = '#555';
                if (node.highlight === 'modified') ctx.strokeStyle = '#ff003c'; // Animate pointer change
                ctx.lineWidth = 2;

                if (nextIdx > i) {
                     // Forward arrow
                     ctx.moveTo(x + nodeW, y + nodeH/2);
                     ctx.lineTo(targetX, y + nodeH/2);
                     // Arrowhead
                     ctx.lineTo(targetX - 5, y + nodeH/2 - 5);
                     ctx.moveTo(targetX, y + nodeH/2);
                     ctx.lineTo(targetX - 5, y + nodeH/2 + 5);
                } else {
                     // Backward arrow (Reverse)
                     // Curve it under
                     ctx.moveTo(x + nodeW/2, y + nodeH);
                     ctx.quadraticCurveTo((x + targetX + nodeW)/2, y + nodeH + 40, targetX + nodeW/2, y + nodeH);
                     // Arrowhead
                     // Simplified visual for reverse pointer logic
                }
                ctx.stroke();
              }
          } else {
              // Null Pointer
              ctx.fillStyle = '#444';
              ctx.font = '10px monospace';
              ctx.fillText('NULL', x + nodeW + 25, y + nodeH/2);
          }
      });

  }, [nodes, currentStep]);

  useEffect(() => {
    render();
    window.addEventListener('resize', render);
    return () => window.removeEventListener('resize', render);
  }, [render]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
        <canvas ref={canvasRef} className="block w-full h-full" />
        
        {/* Controls */}
        <div className="absolute top-4 left-4 flex space-x-2 bg-nexus-panel/80 p-3 rounded-lg border border-gray-700 backdrop-blur">
            <input 
                type="text" 
                maxLength={3}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Val"
                className="w-16 bg-black/50 border border-gray-600 rounded px-2 py-1 text-white font-mono text-sm focus:border-nexus-accent outline-none"
            />
            <button onClick={() => runAction('INSERT')} disabled={isAnimating || !inputValue} className="p-2 bg-nexus-accent/20 text-nexus-accent rounded hover:bg-nexus-accent/30"><ArrowRight className="w-4 h-4"/></button>
            <div className="w-px h-6 bg-gray-700 mx-2"></div>
            <button onClick={() => runAction('DELETE')} disabled={isAnimating} className="p-2 bg-nexus-danger/20 text-nexus-danger rounded hover:bg-nexus-danger/30"><Trash2 className="w-4 h-4"/></button>
            <button onClick={() => runAction('REVERSE')} disabled={isAnimating} className="p-2 bg-nexus-warning/20 text-nexus-warning rounded hover:bg-nexus-warning/30"><Repeat className="w-4 h-4"/></button>
        </div>
    </div>
  );
};

export default LinkedListVisualizer;
