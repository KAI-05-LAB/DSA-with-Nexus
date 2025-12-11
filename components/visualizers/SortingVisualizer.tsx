
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { VisualizerProps, SortingStep } from '../../types';
import { bubbleSortGenerator, CODE_SNIPPETS, COMPLEXITY_INFO } from '../../services/algorithmService';
import { Code, Clock, Database, Terminal } from 'lucide-react';

type Language = 'JAVA' | 'PYTHON' | 'CPP';

const SortingVisualizer: React.FC<VisualizerProps> = ({ 
  isPlaying, playbackSpeed, onLog, resetSignal, stepSignal, onComplete 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const [array, setArray] = useState<number[]>([]);
  const [generator, setGenerator] = useState<Generator<SortingStep, void, unknown> | null>(null);
  const [currentStep, setCurrentStep] = useState<SortingStep | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  // UI State
  const [language, setLanguage] = useState<Language>('JAVA');

  // Initialize Random Array
  const initArray = useCallback(() => {
    const count = 30; // Slightly fewer for thicker bars
    const newArr = Array.from({ length: count }, () => Math.floor(Math.random() * 85) + 15);
    setArray(newArr);
    
    // Create new Generator
    const gen = bubbleSortGenerator(newArr);
    setGenerator(gen);
    setCurrentStep(null);
    setIsFinished(false);
    onLog("Array initialized. Sequence ready.", 'info');
  }, [onLog]);

  // Handle Reset
  useEffect(() => {
    initArray();
  }, [resetSignal, initArray]);

  // Handle Step Logic
  const performStep = useCallback(() => {
    if (!generator || isFinished) return;

    const next = generator.next();
    if (!next.done) {
      const step = next.value as SortingStep;
      setCurrentStep(step);
      setArray(step.array);
      onLog(step.description, step.swappingIndices[0] !== -1 ? 'process' : 'info');
    } else {
      setIsFinished(true);
      onLog("Sorting sequence completed successfully.", 'success');
      onComplete();
    }
  }, [generator, isFinished, onLog, onComplete]);

  // Handle Manual Step
  useEffect(() => {
    if (stepSignal > 0) performStep();
  }, [stepSignal, performStep]);

  // Handle Auto Play
  useEffect(() => {
    if (isPlaying && !isFinished) {
      const interval = Math.max(10, 500 - (playbackSpeed * 4.9));
      const timer = setInterval(performStep, interval);
      return () => clearInterval(timer);
    }
  }, [isPlaying, isFinished, playbackSpeed, performStep]);

  // Drawing Logic
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Resize canvas to fit container
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = 40; // Reduced padding
    const effectiveWidth = width - (padding * 2);
    const barWidth = (effectiveWidth / array.length) * 0.7;
    const spacing = (effectiveWidth / array.length) * 0.3;
    const maxVal = 100;

    // Clear with a faint clear to leave trails? No, strict clear for this style.
    ctx.clearRect(0, 0, width, height);

    // Draw Floor Grid (Perspective Illusion)
    ctx.beginPath();
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for(let i=0; i<width; i+=40) {
        ctx.moveTo(i, height - 20);
        ctx.lineTo(i - (width/2 - i)*0.5, height);
    }
    ctx.stroke();

    // Draw Floor Line
    ctx.beginPath();
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.moveTo(padding - 20, height - 40);
    ctx.lineTo(width - padding + 20, height - 40);
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    array.forEach((val, i) => {
      const barHeight = (val / maxVal) * (height * 0.65);
      const x = padding + i * (barWidth + spacing) + spacing / 2;
      const y = height - 40 - barHeight;

      // Determine Color Base
      let baseColor = '#00f0ff'; // Default Cyan
      let isHighlight = false;
      
      if (currentStep) {
        if (currentStep.sortedIndices.includes(i)) {
            baseColor = '#00ff9d'; // Success Green
        } else if (currentStep.swappingIndices.includes(i)) {
            baseColor = '#ff003c'; // Danger Red
            isHighlight = true;
        } else if (currentStep.comparingIndices.includes(i)) {
            baseColor = '#ffea00'; // Warning Yellow
            isHighlight = true;
        }
      }

      // 1. Draw Bar Shadow/Glow (Reflection on floor)
      // Simple reflection rect
      ctx.fillStyle = baseColor;
      ctx.globalAlpha = 0.1;
      ctx.fillRect(x, height - 38, barWidth, barHeight * 0.3);
      ctx.globalAlpha = 1.0;

      // 2. Create Gradient for Bar (Hologram effect)
      const grad = ctx.createLinearGradient(0, height - 40, 0, y);
      grad.addColorStop(0, 'rgba(0,0,0,0)'); // Fade at bottom
      grad.addColorStop(0.2, `${baseColor}22`); 
      grad.addColorStop(1, `${baseColor}AA`); 

      ctx.fillStyle = grad;
      ctx.fillRect(x, y, barWidth, barHeight);

      // 3. Draw Bright Cap
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = baseColor;
      ctx.shadowBlur = isHighlight ? 20 : 5;
      ctx.fillRect(x, y, barWidth, 3);
      ctx.shadowBlur = 0;

      // 4. Value Text
      if (barWidth > 20 || isHighlight) {
          ctx.fillStyle = isHighlight ? '#fff' : '#5a5a6a';
          ctx.font = '10px "Orbitron"';
          ctx.textAlign = 'center';
          ctx.fillText(val.toString(), x + barWidth/2, y - 8);
      }
    });

    // Draw Connection Line for Comparing/Swapping (The "Bracket")
    if (currentStep) {
        const drawBracket = (indices: [number, number], color: string) => {
            if (indices[0] === -1) return;
            const idx1 = indices[0];
            const idx2 = indices[1];
            
            const x1 = padding + idx1 * (barWidth + spacing) + spacing / 2 + barWidth/2;
            const x2 = padding + idx2 * (barWidth + spacing) + spacing / 2 + barWidth/2;
            
            // Height of the taller bar
            const h1 = (array[idx1] / maxVal) * (height * 0.65);
            const h2 = (array[idx2] / maxVal) * (height * 0.65);
            const minY = height - 40 - Math.max(h1, h2) - 30;

            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.setLineDash([2, 2]); // Dashed "laser" look
            
            // Draw bracket shape
            ctx.moveTo(x1, height - 40 - h1 - 10);
            ctx.lineTo(x1, minY);
            ctx.lineTo(x2, minY);
            ctx.lineTo(x2, height - 40 - h2 - 10);
            
            ctx.shadowColor = color;
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur = 0;

            // Draw "Target" circle at midpoint
            const midX = (x1 + x2) / 2;
            ctx.beginPath();
            ctx.arc(midX, minY, 4, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        };

        if (currentStep.swappingIndices[0] !== -1) {
            drawBracket(currentStep.swappingIndices, '#ff003c');
        } else if (currentStep.comparingIndices[0] !== -1) {
            drawBracket(currentStep.comparingIndices, '#ffea00');
        }
    }

  }, [array, currentStep]);

  // Code Highlight Helper
  const getLineClass = (lineIdx: number) => {
      if (!currentStep) return 'text-gray-500';

      // Logic Step to Code Lines Mapping
      // 0: Outer, 1: Inner, 2: Compare, 3: Swap
      const step = currentStep.codeLine;
      
      let activeLines: number[] = [];

      if (language === 'JAVA') {
        if (step === 0) activeLines = [2];
        if (step === 1) activeLines = [3];
        if (step === 2) activeLines = [4];
        if (step === 3) activeLines = [5,6,7,8];
      } else if (language === 'PYTHON') {
        if (step === 0) activeLines = [2];
        if (step === 1) activeLines = [3];
        if (step === 2) activeLines = [4];
        if (step === 3) activeLines = [5,6];
      } else { // CPP
        if (step === 0) activeLines = [1];
        if (step === 1) activeLines = [2];
        if (step === 2) activeLines = [3];
        if (step === 3) activeLines = [4];
      }

      if (activeLines.includes(lineIdx)) {
          return 'bg-nexus-accent/20 text-white shadow-[0_0_10px_rgba(0,240,255,0.1)] border-l-2 border-nexus-accent pl-2';
      }
      return 'text-gray-400 pl-2.5 border-l-2 border-transparent';
  };

  return (
    <div className="w-full h-full flex flex-row items-stretch">
        
        {/* LEFT: VISUALIZATION CANVAS */}
        <div ref={containerRef} className="flex-1 relative border-r border-gray-800 bg-[#030305]">
             <canvas ref={canvasRef} className="block" />
        </div>

        {/* RIGHT: CODE & COMPLEXITY DASHBOARD */}
        <div className="w-[400px] flex flex-col bg-nexus-panel/90 backdrop-blur border-l border-gray-800">
            
            {/* Header / Tabs */}
            <div className="flex border-b border-gray-700">
                {(['JAVA', 'PYTHON', 'CPP'] as Language[]).map(lang => (
                    <button
                        key={lang}
                        onClick={() => setLanguage(lang)}
                        className={`flex-1 py-3 text-xs font-display tracking-wider transition-colors 
                        ${language === lang ? 'bg-nexus-accent/10 text-nexus-accent border-b-2 border-nexus-accent' : 'text-gray-500 hover:text-white'}`}
                    >
                        {lang === 'CPP' ? 'C++' : lang}
                    </button>
                ))}
            </div>

            {/* Code Block */}
            <div className="flex-1 overflow-auto p-4 bg-[#050508] font-mono text-[11px] leading-relaxed relative">
                <div className="absolute top-2 right-2 text-nexus-muted opacity-20 pointer-events-none">
                    <Code className="w-12 h-12" />
                </div>
                {CODE_SNIPPETS[language].split('\n').map((line, idx) => (
                    <div key={idx} className={`py-0.5 transition-colors duration-200 ${getLineClass(idx)}`}>
                        <span className="inline-block w-6 text-gray-700 select-none text-right mr-3">{idx + 1}</span>
                        {line}
                    </div>
                ))}
            </div>

            {/* Complexity Dashboard */}
            <div className="p-5 border-t border-gray-700 bg-nexus-bg space-y-4">
                <div className="flex items-center space-x-2 text-nexus-accent mb-2">
                    <Terminal className="w-4 h-4" />
                    <span className="text-xs font-display font-bold">ALGORITHM METRICS</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                    {/* Time Complexity */}
                    <div className="bg-[#0f0f16] border border-gray-800 p-3 rounded relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-8 h-8 bg-nexus-secondary/10 rounded-bl-xl group-hover:bg-nexus-secondary/20 transition-colors"></div>
                        <div className="flex items-center space-x-2 text-gray-400 mb-2">
                            <Clock className="w-3 h-3" />
                            <span className="text-[10px] font-mono uppercase">Time Comp.</span>
                        </div>
                        <div className="space-y-1">
                             <div className="flex justify-between text-[10px]">
                                <span className="text-gray-500">Best</span>
                                <span className="text-nexus-success font-mono">{COMPLEXITY_INFO.time.best}</span>
                             </div>
                             <div className="flex justify-between text-[10px]">
                                <span className="text-gray-500">Avg</span>
                                <span className="text-nexus-warning font-mono">{COMPLEXITY_INFO.time.average}</span>
                             </div>
                             <div className="flex justify-between text-[10px]">
                                <span className="text-gray-500">Worst</span>
                                <span className="text-nexus-danger font-mono">{COMPLEXITY_INFO.time.worst}</span>
                             </div>
                        </div>
                    </div>

                    {/* Space Complexity */}
                     <div className="bg-[#0f0f16] border border-gray-800 p-3 rounded relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-8 h-8 bg-nexus-accent/10 rounded-bl-xl group-hover:bg-nexus-accent/20 transition-colors"></div>
                        <div className="flex items-center space-x-2 text-gray-400 mb-2">
                            <Database className="w-3 h-3" />
                            <span className="text-[10px] font-mono uppercase">Space Comp.</span>
                        </div>
                        <div className="flex items-end h-12">
                             <span className="text-xl font-mono text-white">{COMPLEXITY_INFO.space}</span>
                             <span className="text-[10px] text-gray-500 ml-2 mb-1">(In-Place)</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default SortingVisualizer;
