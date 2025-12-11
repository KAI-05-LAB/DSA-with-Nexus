
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { VisualizerProps, Node, PathfindingStep, GraphNode, GraphEdge, GraphState, Algorithm } from '../../types';
import { dijkstraGenerator, dijkstraGraphGenerator, bfsGenerator, bfsGraphGenerator } from '../../services/algorithmService';
import { Settings, Map as MapIcon, Layers, Network, BookOpen, GitBranch, Clock, Database, MousePointer2, Plus, Link as LinkIcon, Trash2, X, Move } from 'lucide-react';

const ROWS = 20;
const COLS = 20;

type Theme = 'ADVENTURE' | 'CYBER' | 'NATURE';
type Preset = 'EMPTY' | 'RANDOM' | 'MAZE' | 'SPIRAL';
type ViewMode = 'GRID' | 'GRAPH';
type Tab = 'PLAYGROUND' | 'CONCEPTS';
type GraphTool = 'MOVE' | 'NODE' | 'EDGE' | 'DELETE';

interface PathfindingVisualizerProps extends VisualizerProps {
    algorithm: Algorithm;
}

const COMPLEXITY = {
    [Algorithm.BFS]: { time: 'O(V + E)', space: 'O(V)', desc: 'Linear time relative to graph size.' },
    [Algorithm.DIJKSTRA]: { time: 'O((V+E) log V)', space: 'O(V)', desc: 'Dependent on priority queue ops.' }
};

// --- GRAPH DATA (From User Image) ---
const INITIAL_GRAPH_NODES: GraphNode[] = [
    { id: 'A', x: 10, y: 50, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null },
    { id: 'B', x: 30, y: 20, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null },
    { id: 'C', x: 30, y: 80, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null },
    { id: 'D', x: 60, y: 20, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null },
    { id: 'E', x: 60, y: 80, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null },
    { id: 'F', x: 90, y: 50, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null },
];

const INITIAL_GRAPH_EDGES: GraphEdge[] = [
    { from: 'A', to: 'B', weight: 3, isActive: false, isPath: false },
    { from: 'A', to: 'C', weight: 5, isActive: false, isPath: false },
    { from: 'A', to: 'D', weight: 9, isActive: false, isPath: false }, // Curved top
    { from: 'B', to: 'C', weight: 3, isActive: false, isPath: false },
    { from: 'B', to: 'D', weight: 4, isActive: false, isPath: false },
    { from: 'B', to: 'E', weight: 7, isActive: false, isPath: false }, // Cross
    { from: 'C', to: 'E', weight: 6, isActive: false, isPath: false },
    { from: 'C', to: 'D', weight: 2, isActive: false, isPath: false }, // Cross
    { from: 'D', to: 'E', weight: 2, isActive: false, isPath: false },
    { from: 'D', to: 'F', weight: 2, isActive: false, isPath: false },
    { from: 'E', to: 'F', weight: 5, isActive: false, isPath: false },
    { from: 'C', to: 'F', weight: 8, isActive: false, isPath: false }, // Curved bottom
];

const PathfindingVisualizer: React.FC<PathfindingVisualizerProps> = ({
  isPlaying, playbackSpeed, onLog, resetSignal, stepSignal, onComplete, algorithm
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Tabs
  const [activeTab, setActiveTab] = useState<Tab>('PLAYGROUND');

  // Configuration State
  const [viewMode, setViewMode] = useState<ViewMode>('GRID');
  const [theme, setTheme] = useState<Theme>('ADVENTURE');
  const [preset, setPreset] = useState<Preset>('EMPTY');
  const [showConfig, setShowConfig] = useState(false);

  // Grid State
  const [grid, setGrid] = useState<Node[][]>([]);
  const [startNode, setStartNode] = useState<{r:number, c:number}>({r: 2, c: 2});
  const [endNode, setEndNode] = useState<{r:number, c:number}>({r: 17, c: 17});
  
  // Graph State
  const [graphState, setGraphState] = useState<GraphState>({ nodes: INITIAL_GRAPH_NODES, edges: INITIAL_GRAPH_EDGES });
  const [graphTool, setGraphTool] = useState<GraphTool>('MOVE');
  const [graphStartId, setGraphStartId] = useState<string>('A');
  const [graphEndId, setGraphEndId] = useState<string>('F');
  
  // Graph Interaction State
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [edgeStartId, setEdgeStartId] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState<{x: number, y: number} | null>(null); // Relative to canvas, in pixels

  // Algorithm State
  const [generator, setGenerator] = useState<Generator<PathfindingStep, void, unknown> | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // Animation State
  const [charPos, setCharPos] = useState<{r:number, c:number} | null>(null);

  // Interaction State
  const [isDragging, setIsDragging] = useState(false);
  const [drawMode, setDrawMode] = useState(true);

  // Reset Logic
  const initGrid = useCallback(() => {
    // Stop any concept animations if we had them
    const newGrid: Node[][] = [];
    for (let r = 0; r < ROWS; r++) {
      const row: Node[] = [];
      for (let c = 0; c < COLS; c++) {
        const isStart = r === startNode.r && c === startNode.c;
        const isEnd = r === endNode.r && c === endNode.c;
        row.push({
          row: r, col: c, isStart, isEnd, isWall: false, distance: Infinity, isVisited: false, isPath: false, previousNode: null
        });
      }
      newGrid.push(row);
    }
    
    // Apply Preset
    let finalGrid = newGrid;
    if (viewMode === 'GRID') {
        if (preset === 'RANDOM') {
            for(let r=0; r<ROWS; r++){
                for(let c=0; c<COLS; c++){
                    if (Math.random() < 0.3 && !newGrid[r][c].isStart && !newGrid[r][c].isEnd) newGrid[r][c].isWall = true;
                }
            }
        } else if (preset === 'SPIRAL') {
             let r = 0, c = 0, dr = 0, dc = 1;
             const spiralWalls = new Set<string>();
             let x=1, y=1, w=COLS-2, h=ROWS-2;
             while(w > 0 && h > 0) {
                 for(let i=0; i<w; i++) spiralWalls.add(`${y},${x+i}`);
                 for(let i=0; i<h; i++) spiralWalls.add(`${y+i},${x+w-1}`);
                 for(let i=0; i<w; i++) spiralWalls.add(`${y+h-1},${x+w-1-i}`);
                 for(let i=0; i<h-2; i++) spiralWalls.add(`${y+h-1-i},${x}`);
                 x+=2; y+=2; w-=4; h-=4;
             }
             for(let r=0; r<ROWS; r++){
                 for(let c=0; c<COLS; c++){
                     if (spiralWalls.has(`${r},${c}`) && !newGrid[r][c].isStart && !newGrid[r][c].isEnd) newGrid[r][c].isWall = true;
                 }
             }
        } else if (preset === 'MAZE') {
            for(let c=0; c<COLS; c+=2) {
                for(let r=0; r<ROWS; r++) {
                    if (Math.random() > 0.15 && !newGrid[r][c].isStart && !newGrid[r][c].isEnd) newGrid[r][c].isWall = true;
                }
            }
        }
    }

    setGrid(finalGrid);
    
    // Only reset graph state if not in 'GRAPH' mode to preserve edits, or if explicit reset
    if (viewMode !== 'GRAPH' || resetSignal > 0) {
        setGraphState({ 
            nodes: INITIAL_GRAPH_NODES.map(n => ({...n, distance: Infinity, isVisited: false, iscurrent: false, isPath: false})), 
            edges: INITIAL_GRAPH_EDGES.map(e => ({...e, isActive: false, isPath: false}))
        });
    } else {
        // Soft reset (keep structure, reset visual flags)
         setGraphState(prev => ({ 
            nodes: prev.nodes.map(n => ({...n, distance: Infinity, isVisited: false, iscurrent: false, isPath: false})), 
            edges: prev.edges.map(e => ({...e, isActive: false, isPath: false}))
        }));
    }

    setGenerator(null);
    setIsFinished(false);
    setIsRunning(false);
    setCharPos({ r: startNode.r, c: startNode.c });
    if(activeTab === 'PLAYGROUND') onLog(`Mode: ${viewMode}. Algorithm: ${algorithm}. Ready.`, 'info');
  }, [startNode, endNode, preset, viewMode, onLog, algorithm, activeTab, resetSignal]); 

  useEffect(() => { initGrid(); }, [resetSignal, preset, viewMode, algorithm]);

  // Start Algorithm
  const startAlgorithm = useCallback(() => {
    if (activeTab === 'CONCEPTS') return; // No running in concepts

    let gen;
    if (viewMode === 'GRID') {
        const start = grid[startNode.r][startNode.c];
        const end = grid[endNode.r][endNode.c];
        
        if (algorithm === Algorithm.BFS) {
             gen = bfsGenerator(grid, start, end);
        } else {
             gen = dijkstraGenerator(grid, start, end);
        }
    } else {
         // Validate Start/End nodes exist
         const hasStart = graphState.nodes.find(n => n.id === graphStartId);
         const hasEnd = graphState.nodes.find(n => n.id === graphEndId);
         
         const safeStart = hasStart ? graphStartId : graphState.nodes[0]?.id;
         const safeEnd = hasEnd ? graphEndId : graphState.nodes[graphState.nodes.length-1]?.id;
         
         if (!safeStart || !safeEnd) {
             onLog("Error: Graph needs at least 2 nodes.", 'info');
             return;
         }

         if (algorithm === Algorithm.BFS) {
             gen = bfsGraphGenerator(graphState.nodes, graphState.edges, safeStart, safeEnd);
         } else {
             gen = dijkstraGraphGenerator(graphState.nodes, graphState.edges, safeStart, safeEnd);
         }
    }
    
    setGenerator(gen);
    setIsRunning(true);
    onLog(`${algorithm} sequence initiated...`, 'info');
  }, [grid, startNode, endNode, viewMode, graphState, onLog, algorithm, activeTab, graphStartId, graphEndId]);

  // Step Logic
  const performStep = useCallback(() => {
    if (isFinished || activeTab === 'CONCEPTS') return;
    if (!generator) { startAlgorithm(); return; }

    const next = generator.next();
    if (!next.done) {
      const step = next.value as PathfindingStep;
      
      if (viewMode === 'GRID') {
        setGrid([...step.grid]);
        if (step.description.includes("Walking_Step") && step.currentNodes.length > 0) {
            const pos = step.currentNodes[0];
            setCharPos({ r: pos.row, c: pos.col });
        }
      } else if (viewMode === 'GRAPH' && step.graphState) {
          setGraphState(step.graphState);
      }

      if (Math.random() > 0.7 || viewMode === 'GRAPH') onLog(step.description, 'process');
    } else {
      setIsFinished(true);
      setIsRunning(false);
      onLog("Target Reached. Sequence Complete.", 'success');
      onComplete();
    }
  }, [generator, isFinished, startAlgorithm, onLog, onComplete, viewMode, activeTab]);

  useEffect(() => { if (stepSignal > 0) performStep(); }, [stepSignal, performStep]);

  useEffect(() => {
    if (isPlaying && !isFinished && activeTab === 'PLAYGROUND') {
      const interval = viewMode === 'GRAPH' ? 1000 - (playbackSpeed * 9) : Math.max(20, 150 - playbackSpeed);
      const timer = setInterval(performStep, interval);
      return () => clearInterval(timer);
    }
  }, [isPlaying, isFinished, playbackSpeed, performStep, viewMode, activeTab]);

  // --- GRID INTERACTION ---
  const getGridCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cellWidth = rect.width / COLS;
    const cellHeight = rect.height / ROWS;
    const col = Math.floor(x / cellWidth);
    const row = Math.floor(y / cellHeight);
    if (row >= 0 && row < ROWS && col >= 0 && col < COLS) return { row, col };
    return null;
  };

  const handleGridMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getGridCoords(e);
    if (!coords) return;
    
    // Safety check for grid
    if (!grid[coords.row] || !grid[coords.row][coords.col]) return;

    const node = grid[coords.row][coords.col];
    if (node.isStart || node.isEnd) return;
    const newMode = !node.isWall;
    setDrawMode(newMode);
    setIsDragging(true);
    const newGrid = [...grid];
    newGrid[coords.row][coords.col] = { ...node, isWall: newMode };
    setGrid(newGrid);
  };

  const handleGridMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getGridCoords(e);
    if (!coords) return;
    if (!grid[coords.row] || !grid[coords.row][coords.col]) return;
    const node = grid[coords.row][coords.col];
    if (node.isStart || node.isEnd) return;
    if (node.isWall !== drawMode) {
        const newGrid = [...grid];
        newGrid[coords.row][coords.col] = { ...node, isWall: drawMode };
        setGrid(newGrid);
    }
  };

  // --- GRAPH INTERACTION ---
  const getGraphMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const getHoveredGraphNode = (x: number, y: number, width: number, height: number) => {
      // Find node within 20px radius
      return graphState.nodes.find(n => {
          const nx = (n.x / 100) * width;
          const ny = (n.y / 100) * height;
          return Math.hypot(nx - x, ny - y) < 25;
      });
  };

  const handleGraphMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (isRunning) return;
      const { x, y } = getGraphMousePos(e);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const hovered = getHoveredGraphNode(x, y, canvas.width, canvas.height);

      if (graphTool === 'MOVE') {
          if (hovered) {
              setDraggingNodeId(hovered.id);
          }
      } else if (graphTool === 'NODE') {
          if (!hovered) {
              // Create new node
              const newId = String.fromCharCode(65 + graphState.nodes.length + Math.floor(Math.random() * 20)); // Simple ID gen
              const newNode: GraphNode = {
                  id: newId,
                  x: (x / canvas.width) * 100,
                  y: (y / canvas.height) * 100,
                  distance: Infinity,
                  isVisited: false,
                  iscurrent: false,
                  isPath: false,
                  previousNodeId: null
              };
              setGraphState(prev => ({ ...prev, nodes: [...prev.nodes, newNode] }));
          }
      } else if (graphTool === 'EDGE') {
          if (hovered) {
              setEdgeStartId(hovered.id);
          }
      } else if (graphTool === 'DELETE') {
          if (hovered) {
              // Delete Node and connected edges
              setGraphState(prev => ({
                  nodes: prev.nodes.filter(n => n.id !== hovered.id),
                  edges: prev.edges.filter(edge => edge.from !== hovered.id && edge.to !== hovered.id)
              }));
          } else {
              // Check Edges Collision
               const clickedEdgeIdx = graphState.edges.findIndex(edge => {
                   const n1 = graphState.nodes.find(n => n.id === edge.from);
                   const n2 = graphState.nodes.find(n => n.id === edge.to);
                   if(!n1 || !n2) return false;
                   
                   const x1 = (n1.x / 100) * canvas.width;
                   const y1 = (n1.y / 100) * canvas.height;
                   const x2 = (n2.x / 100) * canvas.width;
                   const y2 = (n2.y / 100) * canvas.height;
                   
                   // Distance from point to line segment
                   const A = x - x1;
                   const B = y - y1;
                   const C = x2 - x1;
                   const D = y2 - y1;
                   const dot = A * C + B * D;
                   const lenSq = C * C + D * D;
                   const param = lenSq !== 0 ? dot / lenSq : -1;
                   let xx, yy;
                   if (param < 0) { xx = x1; yy = y1; }
                   else if (param > 1) { xx = x2; yy = y2; }
                   else { xx = x1 + param * C; yy = y1 + param * D; }
                   const dist = Math.hypot(x - xx, y - yy);
                   return dist < 10;
               });

               if(clickedEdgeIdx !== -1) {
                   const newEdges = [...graphState.edges];
                   newEdges.splice(clickedEdgeIdx, 1);
                   setGraphState(prev => ({...prev, edges: newEdges}));
               }
          }
      }
  };

  const handleGraphMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (isRunning) return;
      const { x, y } = getGraphMousePos(e);
      setMousePos({ x, y });
      
      if (draggingNodeId && graphTool === 'MOVE') {
          const canvas = canvasRef.current;
          if (!canvas) return;
          // Update Node Position
          setGraphState(prev => ({
              ...prev,
              nodes: prev.nodes.map(n => n.id === draggingNodeId ? {
                  ...n, 
                  x: Math.max(2, Math.min(98, (x / canvas.width) * 100)), 
                  y: Math.max(2, Math.min(98, (y / canvas.height) * 100))
              } : n)
          }));
      }
  };

  const handleGraphMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (isRunning) return;
      
      if (graphTool === 'MOVE') {
          setDraggingNodeId(null);
      } else if (graphTool === 'EDGE' && edgeStartId) {
          const { x, y } = getGraphMousePos(e);
          const canvas = canvasRef.current;
          if (canvas) {
              const hovered = getHoveredGraphNode(x, y, canvas.width, canvas.height);
              if (hovered && hovered.id !== edgeStartId) {
                  // Check if edge exists
                  const exists = graphState.edges.some(edge => 
                      (edge.from === edgeStartId && edge.to === hovered.id) ||
                      (edge.from === hovered.id && edge.to === edgeStartId)
                  );
                  
                  if (!exists) {
                      // Add Edge
                      // Calculate approximate distance for weight
                      const n1 = graphState.nodes.find(n => n.id === edgeStartId)!;
                      const n2 = hovered;
                      const dist = Math.hypot(n1.x - n2.x, n1.y - n2.y);
                      const weight = Math.round(dist / 5); // Scale down

                      setGraphState(prev => ({
                          ...prev,
                          edges: [...prev.edges, { 
                              from: edgeStartId, 
                              to: hovered.id, 
                              weight: Math.max(1, weight), 
                              isActive: false, 
                              isPath: false 
                          }]
                      }));
                  }
              }
          }
          setEdgeStartId(null);
      }
  };

  const handleGraphDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
       // Edit Weight Logic
       const { x, y } = getGraphMousePos(e);
       const canvas = canvasRef.current;
       if (!canvas) return;
       
       const clickedEdge = graphState.edges.find(edge => {
           const n1 = graphState.nodes.find(n => n.id === edge.from);
           const n2 = graphState.nodes.find(n => n.id === edge.to);
           if(!n1 || !n2) return false;
           
           const x1 = (n1.x / 100) * canvas.width;
           const y1 = (n1.y / 100) * canvas.height;
           const x2 = (n2.x / 100) * canvas.width;
           const y2 = (n2.y / 100) * canvas.height;
           
           // Midpoint collision
           const midX = (x1 + x2) / 2;
           const midY = (y1 + y2) / 2;
           return Math.hypot(midX - x, midY - y) < 15;
       });

       if (clickedEdge) {
           const newWeight = prompt(`Enter new weight for edge ${clickedEdge.from}-${clickedEdge.to}:`, clickedEdge.weight.toString());
           if (newWeight && !isNaN(Number(newWeight))) {
               setGraphState(prev => ({
                   ...prev,
                   edges: prev.edges.map(e => e === clickedEdge ? { ...e, weight: parseInt(newWeight) } : e)
               }));
           }
       } else {
           // Toggle Start/End if clicking on node
           const hovered = getHoveredGraphNode(x, y, canvas.width, canvas.height);
           if (hovered) {
               if (hovered.id === graphStartId) return; // Can't toggle start off easily, just reassign
               if (hovered.id !== graphStartId) {
                   if (graphEndId === hovered.id) setGraphEndId(graphStartId); // Swap if overwriting end
                   setGraphStartId(hovered.id);
               }
           }
       }
  };

  // Dispatcher
  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (activeTab === 'CONCEPTS') return;
      if (viewMode === 'GRID') handleGridMouseDown(e);
      else handleGraphMouseDown(e);
  };
  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (activeTab === 'CONCEPTS') return;
      if (viewMode === 'GRID') handleGridMouseMove(e);
      else handleGraphMouseMove(e);
  };
  const onMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
      setIsDragging(false);
      if (viewMode === 'GRAPH') handleGraphMouseUp(e);
  };

  // --- RENDERING HELPERS ---
  const drawBevelRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, shadow: string, highlight: string) => {
      ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = highlight;
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 4, y + 4); ctx.lineTo(x + 4, y + 4); ctx.lineTo(x + 4, y + h - 4); ctx.fill();
      ctx.fillStyle = shadow;
      ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x + 4, y + h - 4); ctx.lineTo(x + w - 4, y + h - 4); ctx.lineTo(x + w - 4, y + 4); ctx.fill();
  };

  const drawCharacter = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    const cx = x + w/2, cy = y + h/2, size = Math.min(w, h);
    if (theme === 'ADVENTURE') {
        ctx.fillStyle = '#333'; ctx.beginPath(); ctx.ellipse(cx - 6, cy + 12, 5, 3, 0, 0, Math.PI * 2); ctx.fill(); 
        ctx.beginPath(); ctx.ellipse(cx + 6, cy + 12, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(cx, cy + 5, size * 0.25, Math.PI, 0); ctx.lineTo(cx + size * 0.25, cy + 12); ctx.lineTo(cx - size * 0.25, cy + 12); ctx.fill();
        ctx.fillStyle = '#ffccaa'; ctx.beginPath(); ctx.arc(cx, cy - 8, size * 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0066cc'; ctx.beginPath(); ctx.arc(cx, cy - 10, size * 0.26, Math.PI, 0); ctx.fillRect(cx - size * 0.26, cy - 10, size * 0.52, 4); ctx.fill();
    } else if (theme === 'CYBER') {
        ctx.fillStyle = '#00f0ff'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(cx, cy - size/3); ctx.lineTo(cx - size/3, cy + size/3); ctx.lineTo(cx + size/3, cy + size/3); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
    } else {
        ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy + 5, size/3, size/4, 0, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy - 5, size/5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx - 5, cy - 15, 3, 8, -0.2, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx + 5, cy - 15, 3, 8, 0.2, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
    }
  };

  const drawStartEnd = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, type: 'start'|'end') => {
      const cx = x + w/2, cy = y + h/2;
      const color = type === 'start' ? '#00f0ff' : '#00ff00';
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, w/3, 0, Math.PI*2); ctx.stroke();
      if (theme === 'CYBER') {
          ctx.fillStyle = color; ctx.font = '10px Orbitron'; ctx.textAlign = 'center'; ctx.fillText(type === 'start' ? 'S' : 'E', cx, cy + 4);
      } else {
          ctx.fillStyle = '#fff'; ctx.fillRect(cx - 2, cy - 10, 2, 20); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 10, cy - 5); ctx.lineTo(cx, cy); ctx.fill();
      }
  };

  // --- RENDER CONCEPTS ---
  const renderConcepts = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.clearRect(0,0,width,height);
      ctx.fillStyle = '#0a0a12';
      ctx.fillRect(0,0,width,height);

      const midX = width / 2;
      
      // Title
      ctx.font = 'bold 24px Orbitron';
      ctx.fillStyle = '#00f0ff';
      ctx.textAlign = 'center';
      ctx.fillText(`${algorithm} THEORY`, midX, 40);

      if (algorithm === Algorithm.BFS) {
          // BFS Example Matrix
          const matrix = [
              [1, 1, 1, 0],
              [0, 1, 1, 1],
              [1, 0, 1, 1]
          ];
          const rows = 3;
          const cols = 4;
          const cellSize = 60;
          const startX = midX - (cols * cellSize) / 2;
          const startY = 100;

          // Column Indices
          ctx.font = '14px monospace';
          ctx.fillStyle = '#888';
          for(let c=0; c<cols; c++) ctx.fillText(c.toString(), startX + c*cellSize + cellSize/2, startY - 10);

          // Row Indices
          ctx.textAlign = 'right';
          for(let r=0; r<rows; r++) ctx.fillText(r.toString(), startX - 10, startY + r*cellSize + cellSize/2 + 5);
          
          ctx.textAlign = 'center';

          // Draw Grid
          for(let r=0; r<rows; r++) {
              for(let c=0; c<cols; c++) {
                  const val = matrix[r][c];
                  const x = startX + c*cellSize;
                  const y = startY + r*cellSize;

                  // Fill
                  if (val === 1) ctx.fillStyle = 'rgba(0, 255, 157, 0.15)'; // Greenish
                  else ctx.fillStyle = 'rgba(255, 234, 0, 0.15)'; // Yellowish
                  ctx.fillRect(x, y, cellSize, cellSize);

                  // Border
                  ctx.strokeStyle = '#333';
                  ctx.lineWidth = 1;
                  ctx.strokeRect(x, y, cellSize, cellSize);

                  // Value
                  ctx.font = 'bold 24px monospace';
                  ctx.fillStyle = val === 1 ? '#fff' : '#000'; // Make 0 standout
                  if (val === 0) {
                      ctx.fillStyle = '#ffea00'; // Yellow text for 0
                  } else {
                      ctx.fillStyle = '#00ff9d'; // Green text for 1
                  }
                  ctx.fillText(val.toString(), x + cellSize/2, y + cellSize/2 + 8);
              }
          }
          
          // Draw "Wall" overlay for 0s
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#000'; // Inner border

          // Legend
          const legendY = startY + rows * cellSize + 40;
          ctx.font = '12px monospace';
          
          ctx.fillStyle = '#00ff9d';
          ctx.fillRect(midX - 100, legendY, 15, 15);
          ctx.fillStyle = '#ccc';
          ctx.textAlign = 'left';
          ctx.fillText("1 = Walkable / Land", midX - 75, legendY + 12);

          ctx.fillStyle = '#ffea00';
          ctx.fillRect(midX + 20, legendY, 15, 15);
          ctx.fillStyle = '#ccc';
          ctx.fillText("0 = Obstacle / Water", midX + 45, legendY + 12);

          // Explanation Text
          const textY = legendY + 50;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#a0a0b0';
          ctx.font = '14px sans-serif';
          const lines = [
              "BFS (Breadth-First Search) radiates from a starting node like a ripple in a pond.",
              "It visits all neighbors at distance 1, then distance 2, and so on.",
              "In this binary matrix, BFS can find the shortest path between any two 1s."
          ];
          lines.forEach((line, i) => {
              ctx.fillText(line, midX, textY + i*22);
          });

      } else if (algorithm === Algorithm.DIJKSTRA) {
          // Draw Graph on Left
          const scale = Math.min(width, height) / 500;
          const offsetX = width * 0.3;
          const offsetY = height * 0.5;

          const nodes = [
              { id: 'A', x: -120, y: 0 },
              { id: 'B', x: -20, y: -70 },
              { id: 'C', x: -20, y: 70 },
              { id: 'D', x: 80, y: -70 },
              { id: 'E', x: 80, y: 70 },
          ];

          const edges = [
              { from: 'A', to: 'B', w: 10 },
              { from: 'A', to: 'C', w: 5 },
              { from: 'B', to: 'D', w: 1 },
              { from: 'C', to: 'B', w: 3 },
              { from: 'C', to: 'D', w: 9 },
              { from: 'C', to: 'E', w: 2 },
              { from: 'E', to: 'D', w: 6 }
          ];
          
          // Draw Edges First
          edges.forEach(e => {
              const n1 = nodes.find(n => n.id === e.from)!;
              const n2 = nodes.find(n => n.id === e.to)!;
              
              const x1 = offsetX + n1.x * scale;
              const y1 = offsetY + n1.y * scale;
              const x2 = offsetX + n2.x * scale;
              const y2 = offsetY + n2.y * scale;

              const angle = Math.atan2(y2 - y1, x2 - x1);
              const r = 22 * scale;
              const startX = x1 + Math.cos(angle) * r;
              const startY = y1 + Math.sin(angle) * r;
              const endX = x2 - Math.cos(angle) * r;
              const endY = y2 - Math.sin(angle) * r;

              ctx.beginPath();
              ctx.moveTo(startX, startY);
              ctx.lineTo(endX, endY);
              ctx.strokeStyle = '#6a6a9a';
              ctx.lineWidth = 2;
              ctx.stroke();

              // Arrow
              ctx.beginPath();
              ctx.moveTo(endX, endY);
              ctx.lineTo(endX - 8 * Math.cos(angle - Math.PI / 6), endY - 8 * Math.sin(angle - Math.PI / 6));
              ctx.lineTo(endX - 8 * Math.cos(angle + Math.PI / 6), endY - 8 * Math.sin(angle + Math.PI / 6));
              ctx.fillStyle = '#6a6a9a';
              ctx.fill();

              // Weight
              const mx = (startX + endX) / 2;
              const my = (startY + endY) / 2 - 5;
              ctx.fillStyle = '#fff';
              ctx.font = 'bold 12px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(e.w.toString(), mx, my);
          });

          // Draw Nodes
          nodes.forEach(n => {
              const x = offsetX + n.x * scale;
              const y = offsetY + n.y * scale;
              const r = 22 * scale;
              
              ctx.beginPath();
              ctx.arc(x, y, r, 0, Math.PI * 2);
              ctx.fillStyle = '#76c720'; 
              ctx.fill();
              ctx.strokeStyle = '#fff';
              ctx.lineWidth = 2;
              ctx.stroke();
              
              ctx.fillStyle = '#000';
              ctx.font = 'bold 14px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(n.id, x, y);
          });

          // Info / Code on Right
          const infoX = width * 0.6;
          const infoY = 100;
          
          ctx.textAlign = 'left';
          ctx.fillStyle = '#00f0ff';
          ctx.font = 'bold 16px Orbitron';
          ctx.fillText("ALGORITHM NOTES", infoX, infoY);
          
          ctx.fillStyle = '#ccc';
          ctx.font = '12px sans-serif';
          const notes = [
              "• Greedy approach: Always visit closest unvisited node.",
              "• Uses Priority Queue for efficiency.",
              "• Guaranteed shortest path for non-negative weights.",
              "• Relax edges: If dist[u] + w < dist[v], update dist[v]."
          ];
          notes.forEach((line, i) => ctx.fillText(line, infoX, infoY + 30 + (i*20)));

          // Code
          const codeY = infoY + 140;
          ctx.fillStyle = '#ffea00';
          ctx.font = 'bold 16px Orbitron';
          ctx.fillText("PSEUDOCODE", infoX, codeY);

          ctx.fillStyle = '#888';
          ctx.font = '11px monospace';
          const code = [
              "function Dijkstra(Graph, source):",
              "  dist[] = Infinity, prev[] = undefined",
              "  dist[source] = 0",
              "  Q = PriorityQueue()",
              "  Q.add(source)",
              "",
              "  while Q is not empty:",
              "    u = Q.extractMin()",
              "    for each neighbor v of u:",
              "      alt = dist[u] + length(u, v)",
              "      if alt < dist[v]:",
              "        dist[v] = alt",
              "        prev[v] = u",
              "        Q.add(v, alt)",
              "  return dist[], prev[]"
          ];
          code.forEach((line, i) => ctx.fillText(line, infoX, codeY + 30 + (i*15)));
      }
  };

  const renderGridFrame = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      // Guard: Ensure grid is populated before rendering
      if (!grid || grid.length === 0) return;

      const cellW = width / COLS;
      const cellH = height / ROWS;

      ctx.clearRect(0, 0, width, height);

      // Draw Grid
      for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
              if (!grid[r]) continue;
              const node = grid[r][c];
              const x = c * cellW;
              const y = r * cellH;

              let color = '#2d2d3a'; 
              let shadow = '#000';
              let highlight = '#444';

              if (node.isWall) {
                  color = '#151520';
                  highlight = '#2a2a35';
              } else if (node.isPath) {
                  color = '#ff9900'; 
                  highlight = '#ffcc00';
              } else if (node.isVisited) {
                  if (theme === 'CYBER') {
                      color = 'rgba(0, 240, 255, 0.2)';
                      highlight = 'rgba(0, 240, 255, 0.4)';
                  } else if (theme === 'NATURE') {
                       color = 'rgba(46, 204, 113, 0.3)';
                       highlight = 'rgba(46, 204, 113, 0.5)';
                  } else {
                       color = 'rgba(100, 200, 255, 0.3)';
                       highlight = 'rgba(150, 220, 255, 0.4)';
                  }
              }

              if (node.isWall) {
                  // Walls look like blocks
                  ctx.fillStyle = color;
                  ctx.fillRect(x, y, cellW, cellH);
                  ctx.strokeStyle = highlight;
                  ctx.strokeRect(x, y, cellW, cellH);
              } else {
                  // Floor tiles
                  drawBevelRect(ctx, x, y, cellW, cellH, color, shadow, highlight);
              }

              if (node.isStart) {
                  drawStartEnd(ctx, x, y, cellW, cellH, 'start');
              } else if (node.isEnd) {
                  drawStartEnd(ctx, x, y, cellW, cellH, 'end');
              }
          }
      }

      if (charPos) {
          drawCharacter(ctx, charPos.c * cellW, charPos.r * cellH, cellW, cellH);
      }
  };

  const renderGraphFrame = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#0a0a12';
      ctx.fillRect(0, 0, width, height);
      
      const { nodes, edges } = graphState;

      // Draw Edges
      edges.forEach(edge => {
          const fromNode = nodes.find(n => n.id === edge.from);
          const toNode = nodes.find(n => n.id === edge.to);
          if (!fromNode || !toNode) return;

          const x1 = (fromNode.x / 100) * width;
          const y1 = (fromNode.y / 100) * height;
          const x2 = (toNode.x / 100) * width;
          const y2 = (toNode.y / 100) * height;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          
          if (edge.isPath) {
              ctx.strokeStyle = '#ff9900';
              ctx.lineWidth = 4;
              ctx.shadowColor = '#ff9900';
              ctx.shadowBlur = 10;
          } else if (edge.isActive) {
              ctx.strokeStyle = '#00f0ff';
              ctx.lineWidth = 3;
              ctx.shadowColor = '#00f0ff';
              ctx.shadowBlur = 10;
          } else {
              ctx.strokeStyle = '#333';
              ctx.lineWidth = 2;
              ctx.shadowBlur = 0;
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Weight Label (Background circle)
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;
          ctx.fillStyle = '#111';
          ctx.beginPath();
          ctx.arc(midX, midY, 10, 0, Math.PI * 2);
          ctx.fill();
          
          // Highlight hoverable area for editing
          if (graphTool === 'DELETE') ctx.strokeStyle = '#ff003c';
          else ctx.strokeStyle = '#333';
          
          ctx.stroke();

          ctx.fillStyle = '#888';
          ctx.font = '10px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(edge.weight.toString(), midX, midY);
      });

      // Draw Temp Edge (Dragging)
      if (graphTool === 'EDGE' && edgeStartId && mousePos) {
          const startNode = nodes.find(n => n.id === edgeStartId);
          if (startNode) {
              const x1 = (startNode.x / 100) * width;
              const y1 = (startNode.y / 100) * height;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(mousePos.x, mousePos.y);
              ctx.strokeStyle = '#00f0ff';
              ctx.setLineDash([5, 5]);
              ctx.stroke();
              ctx.setLineDash([]);
          }
      }

      // Draw Nodes
      nodes.forEach(node => {
          const x = (node.x / 100) * width;
          const y = (node.y / 100) * height;
          const r = 18;

          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          
          let fill = '#1a1a2e';
          let stroke = '#00f0ff';

          if (node.iscurrent) {
              fill = '#fff';
              stroke = '#00f0ff';
          } else if (node.isPath) {
              stroke = '#ff9900';
              fill = '#2d1b00';
          } else if (node.isVisited) {
              fill = '#0f3a40';
              stroke = '#0088aa';
          }
          
          // Selection Highlight
          if (node.id === graphStartId) { stroke = '#00f0ff'; fill = '#003344'; }
          if (node.id === graphEndId) { stroke = '#00ff00'; fill = '#003300'; }

          if (graphTool === 'DELETE' && getHoveredGraphNode(mousePos?.x || 0, mousePos?.y || 0, width, height)?.id === node.id) {
               stroke = '#ff003c';
               fill = '#330000';
          }

          ctx.fillStyle = fill;
          ctx.shadowColor = stroke;
          ctx.shadowBlur = node.iscurrent || node.isPath ? 15 : 0;
          ctx.fill();
          ctx.shadowBlur = 0;
          
          ctx.strokeStyle = stroke;
          ctx.lineWidth = node.isPath ? 3 : 2;
          ctx.stroke();

          // Text ID
          ctx.fillStyle = node.iscurrent ? '#000' : '#fff';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(node.id, x, y);

          // Distance Tag
          if (node.distance !== Infinity && node.distance > 0) {
              const distTagY = y + r + 15;
              ctx.fillStyle = '#222';
              ctx.fillRect(x - 10, distTagY - 8, 20, 16);
              ctx.strokeStyle = '#444';
              ctx.strokeRect(x - 10, distTagY - 8, 20, 16);
              
              ctx.fillStyle = '#00ff9d';
              ctx.font = '10px monospace';
              ctx.fillText(node.distance.toString(), x, distTagY);
          }
      });
  };

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    if (canvas.width !== container.clientWidth || canvas.height !== container.clientHeight) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (activeTab === 'CONCEPTS') {
        renderConcepts(ctx, canvas.width, canvas.height);
    } else {
        if (viewMode === 'GRID') {
            renderGridFrame(ctx, canvas.width, canvas.height);
        } else {
            renderGraphFrame(ctx, canvas.width, canvas.height);
        }
    }
  }, [grid, charPos, startNode, theme, viewMode, graphState, algorithm, activeTab, graphTool, mousePos, edgeStartId, graphStartId, graphEndId]);

  useEffect(() => { renderFrame(); }, [renderFrame]);
  useEffect(() => { 
      const h = () => requestAnimationFrame(renderFrame);
      window.addEventListener('resize', h); return () => window.removeEventListener('resize', h);
  }, [renderFrame]);

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center z-20 min-h-0 min-w-0 relative">
      
      {/* Toggle Controls */}
      <div className="absolute top-4 left-4 flex bg-nexus-panel/90 border border-gray-700 rounded-lg p-1 z-30 backdrop-blur">
             <button 
                onClick={() => setActiveTab('PLAYGROUND')}
                className={`px-3 py-1.5 rounded flex items-center space-x-2 transition-all ${activeTab === 'PLAYGROUND' ? 'bg-nexus-accent text-black font-bold' : 'text-gray-400 hover:text-white'}`}
             >
                 <GitBranch className="w-4 h-4" />
                 <span className="text-xs">PLAYGROUND</span>
             </button>
             <button 
                onClick={() => setActiveTab('CONCEPTS')}
                className={`px-3 py-1.5 rounded flex items-center space-x-2 transition-all ${activeTab === 'CONCEPTS' ? 'bg-nexus-secondary text-white font-bold' : 'text-gray-400 hover:text-white'}`}
             >
                 <BookOpen className="w-4 h-4" />
                 <span className="text-xs">CONCEPTS</span>
             </button>
      </div>

      {/* Graph Toolbar (Only for Graph Playground) */}
      {viewMode === 'GRAPH' && activeTab === 'PLAYGROUND' && (
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2 bg-nexus-panel/90 border border-gray-700 rounded-lg p-2 z-30 backdrop-blur shadow-2xl">
              <button
                  onClick={() => setGraphTool('MOVE')}
                  className={`p-2 rounded hover:bg-white/10 transition-all ${graphTool === 'MOVE' ? 'bg-nexus-accent text-black' : 'text-gray-400'}`}
                  title="Move Nodes"
              >
                  <Move className="w-5 h-5" />
              </button>
              <button
                  onClick={() => setGraphTool('NODE')}
                  className={`p-2 rounded hover:bg-white/10 transition-all ${graphTool === 'NODE' ? 'bg-nexus-accent text-black' : 'text-gray-400'}`}
                  title="Add Node (Click empty space)"
              >
                  <Plus className="w-5 h-5" />
              </button>
              <button
                  onClick={() => setGraphTool('EDGE')}
                  className={`p-2 rounded hover:bg-white/10 transition-all ${graphTool === 'EDGE' ? 'bg-nexus-accent text-black' : 'text-gray-400'}`}
                  title="Add Edge (Drag between nodes)"
              >
                  <LinkIcon className="w-5 h-5" />
              </button>
              <button
                  onClick={() => setGraphTool('DELETE')}
                  className={`p-2 rounded hover:bg-white/10 transition-all ${graphTool === 'DELETE' ? 'bg-nexus-danger text-black' : 'text-gray-400 hover:text-nexus-danger'}`}
                  title="Delete (Click node/edge)"
              >
                  <Trash2 className="w-5 h-5" />
              </button>
              <div className="w-px bg-gray-700 mx-2"></div>
              <div className="flex items-center space-x-2 px-2 text-xs font-mono text-gray-500 border-l border-gray-700">
                  <MousePointer2 className="w-3 h-3" />
                  <span>Double Click Edge to Edit Weight / Node to Set Start</span>
              </div>
          </div>
      )}

      {/* Configuration Panel (Only in Playground) */}
      {activeTab === 'PLAYGROUND' && (
      <div className="absolute top-4 right-4 z-30 flex flex-col items-end space-y-2">
        <button 
            onClick={() => setShowConfig(!showConfig)}
            className="p-2 bg-nexus-panel/80 backdrop-blur border border-nexus-accent/30 rounded-full text-nexus-accent hover:bg-nexus-accent/20 transition-all"
        >
            <Settings className="w-5 h-5" />
        </button>

        {showConfig && (
            <div className="bg-nexus-panel/90 backdrop-blur-md border border-gray-700 p-4 rounded-xl shadow-2xl w-52 flex flex-col space-y-4 animate-fadeIn">
                <div className="space-y-2">
                    <div className="flex items-center text-xs text-gray-400 font-mono space-x-2">
                        <Network className="w-3 h-3" /> <span>VIEW MODE</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => setViewMode('GRID')} disabled={isRunning}
                            className={`text-[10px] py-1.5 rounded border ${viewMode === 'GRID' ? 'bg-nexus-accent text-black' : 'border-gray-700 text-gray-400'}`}>
                            GRID (RPG)
                        </button>
                        <button onClick={() => setViewMode('GRAPH')} disabled={isRunning}
                            className={`text-[10px] py-1.5 rounded border ${viewMode === 'GRAPH' ? 'bg-nexus-accent text-black' : 'border-gray-700 text-gray-400'}`}>
                            GRAPH (DIAGRAM)
                        </button>
                    </div>
                </div>

                {viewMode === 'GRID' && (
                <>
                <div className="space-y-2">
                    <div className="flex items-center text-xs text-gray-400 font-mono space-x-2">
                        <Layers className="w-3 h-3" /> <span>VISUAL THEME</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                        {(['ADVENTURE', 'CYBER', 'NATURE'] as Theme[]).map(t => (
                            <button 
                                key={t} onClick={() => setTheme(t)}
                                className={`text-[10px] py-1 rounded border transition-all ${theme === t ? 'bg-nexus-accent text-black border-nexus-accent' : 'bg-black/40 text-gray-400 border-transparent hover:bg-white/10'}`}>
                                {t.substring(0,3)}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center text-xs text-gray-400 font-mono space-x-2">
                        <MapIcon className="w-3 h-3" /> <span>MAP PRESET</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {(['EMPTY', 'RANDOM', 'MAZE', 'SPIRAL'] as Preset[]).map(p => (
                            <button 
                                key={p} onClick={() => setPreset(p)} disabled={isRunning}
                                className={`text-[10px] py-1.5 px-2 rounded border text-center transition-all ${preset === p ? 'bg-nexus-secondary/20 text-nexus-secondary border-nexus-secondary/50' : 'bg-black/40 text-gray-400 border-gray-800 hover:border-gray-600'} ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                {p}
                            </button>
                        ))}
                    </div>
                </div>
                </>
                )}
            </div>
        )}
      </div>
      )}

      <canvas 
        ref={canvasRef} 
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onDoubleClick={viewMode === 'GRAPH' ? handleGraphDoubleClick : undefined}
        style={{ width: '100%', height: '100%', display: 'block' }}
        className={`shadow-2xl border-4 border-gray-800 rounded-lg bg-[#2d2d3a] touch-none ${activeTab === 'PLAYGROUND' ? (viewMode === 'GRID' ? 'cursor-pointer' : 'cursor-default') : ''}`} 
      />

      {/* Concept Complexity Cards */}
      {activeTab === 'CONCEPTS' && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-4 animate-fadeIn w-full max-w-2xl px-4 pointer-events-none">
            {/* Time */}
            <div className="flex-1 bg-nexus-panel/95 border border-gray-700 p-3 rounded-lg flex items-center justify-between shadow-lg">
                <div className="flex items-center space-x-3 text-gray-400">
                    <Clock className="w-5 h-5 text-nexus-warning" />
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-bold">Time Complexity</span>
                        <span className="text-xs">{COMPLEXITY[algorithm]?.desc || 'Analysis'}</span>
                    </div>
                </div>
                <div className="text-right">
                        <div className="text-nexus-success font-mono font-bold">{COMPLEXITY[algorithm]?.time}</div>
                </div>
            </div>

            {/* Space */}
            <div className="flex-1 bg-nexus-panel/95 border border-gray-700 p-3 rounded-lg flex items-center justify-between shadow-lg">
                <div className="flex items-center space-x-3 text-gray-400">
                    <Database className="w-5 h-5 text-nexus-accent" />
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-bold">Space Complexity</span>
                        <span className="text-xs">Auxiliary</span>
                    </div>
                </div>
                <div className="text-right">
                        <div className="text-white font-mono font-bold">{COMPLEXITY[algorithm]?.space}</div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default PathfindingVisualizer;
