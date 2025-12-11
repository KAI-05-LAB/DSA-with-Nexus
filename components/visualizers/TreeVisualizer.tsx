
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { VisualizerProps, TreeNode, TreeStep } from '../../types';
import { bstInsertGenerator } from '../../services/algorithmService';
import { PlusCircle, BookOpen, Clock, Database, GitBranch, ZoomIn, ZoomOut, RotateCcw, Info, X } from 'lucide-react';

const COMPLEXITY = {
    time: { avg: 'Θ(log n)', worst: 'O(n)' },
    space: 'O(n)'
};

const NODE_RADIUS = 14;

// --- Helper Functions for Tree Metrics ---
const getNodeHeight = (node: TreeNode | null): number => {
    if (!node) return -1;
    return 1 + Math.max(getNodeHeight(node.left), getNodeHeight(node.right));
};

const getBalanceFactor = (node: TreeNode): number => {
    return getNodeHeight(node.left) - getNodeHeight(node.right);
};

const TreeVisualizer: React.FC<VisualizerProps> = ({ 
  isPlaying, playbackSpeed, onLog, resetSignal, stepSignal, onComplete 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [viewMode, setViewMode] = useState<'PLAYGROUND' | 'THEORY'>('PLAYGROUND');

  // Playground State
  const [root, setRoot] = useState<TreeNode | null>(null);
  const [inputValue, setInputValue] = useState('');
  
  // Camera State (Pan & Zoom)
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const dragStartPos = useRef({ x: 0, y: 0 }); // To distinguish click vs drag

  // Interaction State
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);
  // Store computed screen positions of nodes for hit testing { id: {x, y, r, node} }
  const nodeHitBoxRef = useRef<Map<string, { x: number, y: number, r: number, node: TreeNode }>>(new Map());
  
  // Animation State
  const [generator, setGenerator] = useState<Generator<TreeStep, TreeNode, unknown> | null>(null);
  const [currentStep, setCurrentStep] = useState<TreeStep | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  
  // Visual Animation Refs
  const growingNodeRef = useRef<{ id: string, startTime: number } | null>(null);

  // Handle Reset
  useEffect(() => {
    if (viewMode === 'PLAYGROUND') {
        setRoot(null);
        setGenerator(null);
        setCurrentStep(null);
        setIsAnimating(false);
        setCamera({ x: 0, y: 0, zoom: 1 });
        setSelectedNode(null);
        growingNodeRef.current = null;
        onLog("Tree cleared.", "info");
    }
  }, [resetSignal, onLog, viewMode]);

  // Insert Action
  const handleInsert = () => {
      const val = parseInt(inputValue);
      if (isNaN(val)) return;
      
      setInputValue('');
      const gen = bstInsertGenerator(root, val);
      setGenerator(gen);
      setIsAnimating(true);
      setSelectedNode(null); // Deselect on action
      onLog(`Initiating Insert: ${val}`, 'info');
  };

  // Step Logic
  const performStep = useCallback(() => {
    if (!generator) return;

    const next = generator.next();
    if (!next.done) {
        const step = next.value as TreeStep;
        setCurrentStep(step);
        if (step.description) onLog(step.description, 'process');

        // Trigger Growth Animation on Insert
        if (step.isFound && step.activeNodeId) {
            growingNodeRef.current = { id: step.activeNodeId, startTime: performance.now() };
        }
    } else {
        const result = next.value as TreeNode;
        setRoot(result); // Final tree state
        setGenerator(null);
        setCurrentStep(null);
        setIsAnimating(false);
        onLog("Node successfully integrated.", 'success');
        onComplete();
    }
  }, [generator, onLog, onComplete]);

  // Auto Play
  useEffect(() => {
    if (isAnimating) {
        const interval = Math.max(100, 1000 - (playbackSpeed * 9));
        const timer = setInterval(performStep, interval);
        return () => clearInterval(timer);
    }
  }, [isAnimating, playbackSpeed, performStep]);

  // --- INTERACTION HANDLERS ---

  const handleMouseDown = (e: React.MouseEvent) => {
      setIsDragging(true);
      lastMousePos.current = { x: e.clientX, y: e.clientY };
      dragStartPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastMousePos.current.x;
      const dy = e.clientY - lastMousePos.current.y;
      setCamera(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
      lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = (e: React.MouseEvent) => {
      setIsDragging(false);
      
      // Calculate total movement distance to distinguish Click from Drag
      const dist = Math.hypot(e.clientX - dragStartPos.current.x, e.clientY - dragStartPos.current.y);
      
      if (dist < 5 && viewMode === 'PLAYGROUND' && !isAnimating) {
          // It's a click! Perform hit test.
          // Mouse coordinates relative to canvas
          const rect = canvasRef.current?.getBoundingClientRect();
          if (!rect) return;
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;

          let clickedNode: TreeNode | null = null;
          
          // Check all stored hitboxes
          nodeHitBoxRef.current.forEach((hitbox) => {
              // Distance check
              const distance = Math.hypot(mx - hitbox.x, my - hitbox.y);
              if (distance <= hitbox.r) {
                  clickedNode = hitbox.node;
              }
          });

          if (clickedNode) {
              setSelectedNode(clickedNode);
          } else {
              setSelectedNode(null); // Click empty space to deselect
          }
      }
  };

  const handleMouseLeave = () => setIsDragging(false);

  const handleWheel = (e: React.WheelEvent) => {
      const scaleAmount = -e.deltaY * 0.001;
      setCamera(prev => ({
          ...prev,
          zoom: Math.min(Math.max(0.2, prev.zoom + scaleAmount), 3)
      }));
  };

  // --- RENDERING LOGIC ---

  // Reusable Node Drawer
  const drawNodeRecursively = (
      ctx: CanvasRenderingContext2D, 
      node: TreeNode, 
      width: number, height: number, 
      offsetX: number, offsetY: number,
      scale: number = 1.0,
      overrideColor?: string,
      isHitTestPass: boolean = false
  ) => {
      const x = (node.x / 100) * width * scale + offsetX;
      const y = (node.y / 100) * height * scale + offsetY;
      
      // Animation: Dynamic Radius for Growing Node
      let animationScale = 1.0;
      if (growingNodeRef.current && growingNodeRef.current.id === node.id) {
          const elapsed = performance.now() - growingNodeRef.current.startTime;
          const duration = 500; // ms
          const progress = Math.min(elapsed / duration, 1);
          // Simple Elastic Ease Out or just simple grow
          // Using a simple Overshoot: Start 0 -> 1.2 -> 1.0
          if (progress < 0.8) {
              animationScale = progress * 1.25; // 0 to 1.0
          } else {
              animationScale = 1.0 + (1 - progress); // 1.2 to 1.0
          }
          if (progress < 0.1) animationScale = 0.1; // Clamp min
      }

      const r = NODE_RADIUS * scale * animationScale;

      // Register Hitbox (Only need to do this once per frame, usually in the playground pass)
      if (isHitTestPass) {
        const screenX = camera.x + x * camera.zoom;
        const screenY = camera.y + y * camera.zoom;
        const screenR = r * camera.zoom;
        
        nodeHitBoxRef.current.set(node.id, { x: screenX, y: screenY, r: screenR, node });
      }

      // Draw Edges
      ctx.strokeStyle = '#444';
      ctx.lineWidth = 2 * scale;
      
      if (node.left) {
          const lx = (node.left.x / 100) * width * scale + offsetX;
          const ly = (node.left.y / 100) * height * scale + offsetY;
          
          if (viewMode === 'PLAYGROUND' && currentStep && currentStep.pathIds.includes(node.left.id)) {
              ctx.strokeStyle = '#ff9900'; 
              ctx.lineWidth = 4 * scale;
          }
          if (overrideColor) ctx.strokeStyle = overrideColor;

          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
          ctx.lineWidth = 2 * scale; ctx.strokeStyle = '#444';
          drawNodeRecursively(ctx, node.left, width, height, offsetX, offsetY, scale, overrideColor, isHitTestPass);
      }
      if (node.right) {
          const rx = (node.right.x / 100) * width * scale + offsetX;
          const ry = (node.right.y / 100) * height * scale + offsetY;
          
           if (viewMode === 'PLAYGROUND' && currentStep && currentStep.pathIds.includes(node.right.id)) {
            ctx.strokeStyle = '#ff9900';
            ctx.lineWidth = 4 * scale;
            }
            if (overrideColor) ctx.strokeStyle = overrideColor;

          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(rx, ry); ctx.stroke();
          ctx.lineWidth = 2 * scale; ctx.strokeStyle = '#444';
          drawNodeRecursively(ctx, node.right, width, height, offsetX, offsetY, scale, overrideColor, isHitTestPass);
      }

      // Draw Node Circle
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      
      let fill = '#1a1a2e';
      let stroke = '#00f0ff';
      let shadow = '#00f0ff';

      if (overrideColor) {
          stroke = overrideColor;
          shadow = overrideColor;
          fill = '#0a0a12';
      } else {
        if (currentStep?.activeNodeId === node.id) {
            fill = '#ffffff';
            stroke = '#ff9900';
            shadow = '#ff9900';
        } else if (currentStep?.pathIds.includes(node.id)) {
            stroke = '#ff9900';
        } else if (selectedNode?.id === node.id) {
            // Selected State
            fill = '#00f0ff';
            stroke = '#ffffff';
            shadow = '#ffffff';
        }
      }

      ctx.fillStyle = fill;
      ctx.shadowColor = shadow;
      ctx.shadowBlur = (currentStep?.activeNodeId === node.id || selectedNode?.id === node.id || overrideColor) ? 10 * scale : 0;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2 * scale;
      ctx.stroke();

      // Text
      ctx.fillStyle = (currentStep?.activeNodeId === node.id || selectedNode?.id === node.id || overrideColor) ? '#000' : '#fff';
      if (overrideColor) ctx.fillStyle = '#fff';
      
      ctx.font = `bold ${10 * scale * animationScale}px Orbitron`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.value.toString(), x, y);
  };

  const renderPlayground = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      // Clear hitboxes at start of frame
      nodeHitBoxRef.current.clear();

      ctx.save();
      ctx.translate(camera.x, camera.y);
      ctx.scale(camera.zoom, camera.zoom);

      // Pass true for isHitTestPass to register coordinates
      if (root) drawNodeRecursively(ctx, root, width, height, 0, 50, 1.0, undefined, true);
      else if (currentStep?.root) drawNodeRecursively(ctx, currentStep.root, width, height, 0, 50, 1.0, undefined, true);
      
      ctx.restore();
  };

  const renderTheory = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const midX = width / 2;
      
      ctx.font = 'bold 20px Orbitron';
      ctx.textAlign = 'center';
      
      ctx.fillStyle = '#ff003c';
      ctx.fillText("NOT A BST", midX * 0.5, 40);
      
      ctx.fillStyle = '#00ff9d';
      ctx.fillText("VALID BST", midX * 1.5, 40);

      ctx.strokeStyle = '#333';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(midX, 20); ctx.lineTo(midX, height - 120); ctx.stroke();
      ctx.setLineDash([]);

      const badTree: TreeNode = {
        id: '1', value: 7, x: 25, y: 20,
        // @ts-ignore
        left: { 
            id: '2', value: 10, x: 15, y: 50, 
            left: { id: '4', value: 2, x: 10, y: 80, left: null, right: null }, 
            right: { id: '5', value: 5, x: 20, y: 80, left: null, right: null } 
        },
        right: { 
            id: '3', value: 3, x: 35, y: 50, 
            left: null,
            right: { id: '6', value: 12, x: 40, y: 80, left: null, right: null } 
        },
      };

      const goodTree: TreeNode = {
        id: '1', value: 7, x: 75, y: 20,
        // @ts-ignore
        left: { 
            id: '2', value: 3, x: 65, y: 50, 
            left: { id: '4', value: 2, x: 60, y: 80, left: null, right: null }, 
            right: { id: '5', value: 5, x: 70, y: 80, left: null, right: null } 
        },
        right: { 
            id: '3', value: 10, x: 85, y: 50, 
            left: null,
            right: { id: '6', value: 12, x: 90, y: 80, left: null, right: null } 
        },
      };

      // Reduce height scale to make trees more compact, avoiding overlap with text
      const treeHeight = height * 0.5; // Changed from 0.6
      const treeOffsetY = 60;

      drawNodeRecursively(ctx, badTree, width, treeHeight, 0, treeOffsetY, 0.9, '#ff003c');
      drawNodeRecursively(ctx, goodTree, width, treeHeight, 0, treeOffsetY, 0.9, '#00ff9d');

      ctx.font = 'bold 40px Arial';
      ctx.fillStyle = '#ff003c';
      ctx.fillText("✕", midX * 0.5, treeHeight + treeOffsetY - 20);

      ctx.fillStyle = '#00ff9d';
      ctx.fillText("✓", midX * 1.5, treeHeight + treeOffsetY - 20);

      // Move text lower down (70% of height) to clear the trees
      const textY = height * 0.70; 
      ctx.font = '12px monospace';
      
      ctx.fillStyle = '#ff6666';
      ctx.textAlign = 'center';
      ctx.fillText("Violation: Left(10) > Root(7)", midX * 0.5, textY);
      ctx.fillText("Violation: Right(3) < Root(7)", midX * 0.5, textY + 20);

      ctx.fillStyle = '#66ffaa';
      ctx.fillText("Rule: Left Nodes < Root", midX * 1.5, textY);
      ctx.fillText("Rule: Right Nodes > Root", midX * 1.5, textY + 20);
  };

  const render = useCallback(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0a0a12';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (viewMode === 'PLAYGROUND') {
          renderPlayground(ctx, canvas.width, canvas.height);
      } else {
          renderTheory(ctx, canvas.width, canvas.height);
      }

  }, [root, currentStep, viewMode, camera, selectedNode]);

  useEffect(() => {
      let animationFrameId: number;
      const loop = () => {
          render();
          animationFrameId = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(animationFrameId);
  }, [render]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
        <canvas 
            ref={canvasRef} 
            className={`block w-full h-full ${viewMode === 'PLAYGROUND' ? 'cursor-move' : ''}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            onWheel={handleWheel}
        />
        
        {/* Toggle Controls */}
        <div className="absolute top-4 right-4 flex bg-nexus-panel/90 border border-gray-700 rounded-lg p-1 z-10 backdrop-blur">
             <button 
                onClick={() => setViewMode('PLAYGROUND')}
                className={`px-3 py-1.5 rounded flex items-center space-x-2 transition-all ${viewMode === 'PLAYGROUND' ? 'bg-nexus-accent text-black font-bold' : 'text-gray-400 hover:text-white'}`}
             >
                 <GitBranch className="w-4 h-4" />
                 <span className="text-xs">PLAYGROUND</span>
             </button>
             <button 
                onClick={() => setViewMode('THEORY')}
                className={`px-3 py-1.5 rounded flex items-center space-x-2 transition-all ${viewMode === 'THEORY' ? 'bg-nexus-secondary text-white font-bold' : 'text-gray-400 hover:text-white'}`}
             >
                 <BookOpen className="w-4 h-4" />
                 <span className="text-xs">CONCEPTS</span>
             </button>
        </div>

        {/* View Controls (Zoom/Reset) */}
        {viewMode === 'PLAYGROUND' && (
             <div className="absolute bottom-6 right-6 flex flex-col space-y-2 z-10">
                <button 
                  onClick={() => setCamera(p => ({...p, zoom: Math.min(p.zoom + 0.2, 3)}))}
                  className="p-2 bg-nexus-panel border border-gray-700 rounded-full text-gray-400 hover:text-white hover:border-nexus-accent"
                >
                    <ZoomIn className="w-4 h-4" />
                </button>
                 <button 
                  onClick={() => setCamera(p => ({...p, zoom: Math.max(p.zoom - 0.2, 0.2)}))}
                  className="p-2 bg-nexus-panel border border-gray-700 rounded-full text-gray-400 hover:text-white hover:border-nexus-accent"
                >
                    <ZoomOut className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setCamera({x:0, y:0, zoom:1})}
                  className="p-2 bg-nexus-panel border border-gray-700 rounded-full text-gray-400 hover:text-white hover:border-nexus-accent"
                >
                    <RotateCcw className="w-4 h-4" />
                </button>
             </div>
        )}

        {/* Node Details Tooltip */}
        {selectedNode && viewMode === 'PLAYGROUND' && (
            <div className="absolute top-20 right-4 w-64 bg-nexus-panel/95 backdrop-blur border border-nexus-accent/30 rounded-lg p-4 shadow-xl z-20 animate-fadeIn">
                <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2 text-nexus-accent">
                        <Info className="w-5 h-5" />
                        <span className="font-display font-bold text-sm">NODE DETAILS</span>
                    </div>
                    <button onClick={() => setSelectedNode(null)} className="text-gray-500 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>
                
                <div className="space-y-3 font-mono text-xs">
                    <div className="flex justify-between border-b border-gray-700 pb-1">
                        <span className="text-gray-400">Value</span>
                        <span className="text-white font-bold text-lg">{selectedNode.value}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-700 pb-1">
                        <span className="text-gray-400">Left Child</span>
                        <span className={selectedNode.left ? "text-nexus-success" : "text-gray-600"}>
                            {selectedNode.left ? selectedNode.left.value : "None"}
                        </span>
                    </div>
                    <div className="flex justify-between border-b border-gray-700 pb-1">
                        <span className="text-gray-400">Right Child</span>
                        <span className={selectedNode.right ? "text-nexus-success" : "text-gray-600"}>
                            {selectedNode.right ? selectedNode.right.value : "None"}
                        </span>
                    </div>

                    {/* NEW: Tree Metrics */}
                    <div className="flex justify-between border-b border-gray-700 pb-1">
                        <span className="text-gray-400">Height</span>
                        <span className="text-white font-bold">{getNodeHeight(selectedNode)}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-700 pb-1">
                        <span className="text-gray-400">Balance Factor</span>
                        <span className={`font-bold ${Math.abs(getBalanceFactor(selectedNode)) > 1 ? 'text-nexus-danger' : 'text-nexus-success'}`}>
                            {getBalanceFactor(selectedNode)}
                        </span>
                    </div>

                    <div className="pt-2">
                        <span className="text-nexus-secondary text-[10px] uppercase font-bold block mb-1">Search Complexity</span>
                        <div className="flex justify-between text-[10px] text-gray-300">
                             <span>Avg: Θ(log n)</span>
                             <span>Worst: O(h)</span>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* Playground Input */}
        {viewMode === 'PLAYGROUND' && (
            <div className="absolute top-4 left-4 flex space-x-2 bg-nexus-panel/80 p-3 rounded-lg border border-gray-700 backdrop-blur animate-fadeIn z-10">
                <input 
                    type="number" 
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Val"
                    className="w-20 bg-black/50 border border-gray-600 rounded px-2 py-1 text-white font-mono text-sm focus:border-nexus-accent outline-none"
                    onKeyDown={(e) => e.key === 'Enter' && handleInsert()}
                />
                <button 
                    onClick={handleInsert}
                    disabled={isAnimating || !inputValue}
                    className="flex items-center space-x-2 px-3 py-1 bg-nexus-accent/20 hover:bg-nexus-accent/30 text-nexus-accent border border-nexus-accent/50 rounded transition-all disabled:opacity-50"
                >
                    <PlusCircle className="w-4 h-4" />
                    <span className="text-xs font-bold">INSERT</span>
                </button>
            </div>
        )}

        {/* Theory Complexity Cards */}
        {viewMode === 'THEORY' && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-4 animate-fadeIn w-full max-w-2xl px-4 pointer-events-none">
                {/* Time */}
                <div className="flex-1 bg-nexus-panel/95 border border-gray-700 p-3 rounded-lg flex items-center justify-between shadow-lg">
                    <div className="flex items-center space-x-3 text-gray-400">
                        <Clock className="w-5 h-5 text-nexus-warning" />
                        <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-bold">Time Complexity</span>
                            <span className="text-xs">Average / Worst</span>
                        </div>
                    </div>
                    <div className="text-right">
                         <div className="text-nexus-success font-mono font-bold">{COMPLEXITY.time.avg}</div>
                         <div className="text-nexus-danger text-[10px] font-mono">{COMPLEXITY.time.worst}</div>
                    </div>
                </div>

                {/* Space */}
                <div className="flex-1 bg-nexus-panel/95 border border-gray-700 p-3 rounded-lg flex items-center justify-between shadow-lg">
                    <div className="flex items-center space-x-3 text-gray-400">
                        <Database className="w-5 h-5 text-nexus-accent" />
                        <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-bold">Space Complexity</span>
                            <span className="text-xs">Linear</span>
                        </div>
                    </div>
                    <div className="text-right">
                         <div className="text-white font-mono font-bold">{COMPLEXITY.space}</div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default TreeVisualizer;
