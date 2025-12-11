
import React, { useState, useCallback, useRef, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ControlBar from './components/ControlBar';
import LogPanel from './components/LogPanel';
import SortingVisualizer from './components/visualizers/SortingVisualizer';
import PathfindingVisualizer from './components/visualizers/PathfindingVisualizer';
import TreeVisualizer from './components/visualizers/TreeVisualizer';
import LinkedListVisualizer from './components/visualizers/LinkedListVisualizer';
import StructureVisualizer from './components/visualizers/StructureVisualizer';
import PlaceholderVisualizer from './components/visualizers/PlaceholderVisualizer';
import TheoryModal from './components/TheoryModal';
import { ModuleCategory, Algorithm, LogEntry } from './types';
import { getAlgorithmInsight, getAlgorithmExplanation } from './services/geminiService';

const App: React.FC = () => {
  // Navigation State
  const [activeCategory, setActiveCategory] = useState<ModuleCategory>(ModuleCategory.SORTING);
  const [activeAlgo, setActiveAlgo] = useState<Algorithm>(Algorithm.BUBBLE_SORT);

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(50);
  const [resetSignal, setResetSignal] = useState(0);
  const [stepSignal, setStepSignal] = useState(0);

  // Data State
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // Theory Modal State
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [theoryContent, setTheoryContent] = useState("");

  // Log Handler
  const addLog = useCallback((message: string, type: 'info' | 'success' | 'process' = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [...prev, { id: Math.random().toString(36), message, timestamp, type }]);
  }, []);

  // Controls
  const handlePlayPause = () => setIsPlaying(!isPlaying);
  const handleStep = () => {
    setIsPlaying(false);
    setStepSignal(s => s + 1);
  };
  const handleReset = () => {
    setIsPlaying(false);
    setResetSignal(s => s + 1);
    setLogs([]);
    addLog("Ready to start.");
  };
  const handleComplete = () => setIsPlaying(false);

  // Navigation Handlers
  const handleCategorySelect = (cat: ModuleCategory) => {
    setActiveCategory(cat);
    handleReset();
  };
  const handleAlgoSelect = (algo: Algorithm) => {
    setActiveAlgo(algo);
    handleReset();
    addLog(`Switched to ${algo}.`);
  };

  // AI Integration
  const handleAiExplain = async () => {
    setAiLoading(true);
    addLog("Asking AI tutor...", 'process');
    const context = `User is visualizing ${activeAlgo} with speed set to ${playbackSpeed}%.`;
    const explanation = await getAlgorithmInsight(activeAlgo, context);
    addLog(`AI: ${explanation}`, 'success');
    setAiLoading(false);
  };

  const handleExplainTheory = async () => {
    setIsTheoryOpen(true);
    setTheoryContent(""); 
    setAiLoading(true);
    const explanation = await getAlgorithmExplanation(activeAlgo);
    setTheoryContent(explanation);
    setAiLoading(false);
  };

  // Render Visualizer based on Active Algo
  const renderVisualizer = () => {
    const commonProps = {
      isPlaying,
      playbackSpeed,
      onLog: addLog,
      resetSignal,
      stepSignal,
      onComplete: handleComplete
    };

    switch (activeAlgo) {
      case Algorithm.BUBBLE_SORT:
        return <SortingVisualizer {...commonProps} />;
      case Algorithm.DIJKSTRA:
      case Algorithm.BFS:
        return <PathfindingVisualizer {...commonProps} algorithm={activeAlgo} />;
      case Algorithm.BST:
        return <TreeVisualizer {...commonProps} />;
      case Algorithm.LINKED_LIST:
        return <LinkedListVisualizer {...commonProps} />;
      case Algorithm.STACK:
        return <StructureVisualizer {...commonProps} type={Algorithm.STACK} />;
      case Algorithm.QUEUE:
        return <StructureVisualizer {...commonProps} type={Algorithm.QUEUE} />;
      default:
        return <PlaceholderVisualizer name={activeAlgo} />;
    }
  };

  return (
    <div className="flex w-screen h-screen bg-nexus-bg text-nexus-text overflow-hidden font-sans selection:bg-nexus-accent selection:text-black">
      
      {/* Theory Modal Overlay */}
      <TheoryModal 
        isOpen={isTheoryOpen} 
        onClose={() => setIsTheoryOpen(false)} 
        title={activeAlgo} 
        content={theoryContent}
        isLoading={aiLoading && isTheoryOpen}
      />

      {/* Left Sidebar */}
      <Sidebar 
        activeCategory={activeCategory} 
        activeAlgo={activeAlgo}
        onSelectCategory={handleCategorySelect}
        onSelectAlgo={handleAlgoSelect}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative z-0 min-w-0">
        
        {/* Header / Top Bar Effect */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-nexus-secondary to-nexus-accent z-20 opacity-50"></div>
        
        {/* Visualization Stage */}
        <div className="flex-1 relative overflow-hidden flex bg-[#030305] min-h-0 min-w-0">
          
          {/* Main Canvas Area */}
          <div className="flex-1 relative p-4 flex flex-col items-center justify-center min-h-0 min-w-0">
             
             {/* Visual Effects Overlays */}
             <div className="absolute inset-0 scanline-overlay z-10 opacity-30 pointer-events-none"></div>
             <div className="scan-beam"></div>
             
             {/* Background Grid */}
             <div className="absolute inset-0 opacity-10 pointer-events-none" 
                  style={{backgroundImage: 'linear-gradient(#333 1px, transparent 1px), linear-gradient(90deg, #333 1px, transparent 1px)', backgroundSize: '40px 40px'}}>
             </div>
             
             <div className="relative w-full h-full min-h-0 min-w-0 flex items-center justify-center">
                 {renderVisualizer()}
             </div>
          </div>

          {/* Right Log Panel */}
          <LogPanel logs={logs} />
        </div>

        {/* Bottom Control Bar */}
        <ControlBar 
          isPlaying={isPlaying}
          onPlayPause={handlePlayPause}
          onStep={handleStep}
          onReset={handleReset}
          speed={playbackSpeed}
          onSpeedChange={setPlaybackSpeed}
          currentAlgo={activeAlgo}
          onAiExplain={handleAiExplain}
          onExplainTheory={handleExplainTheory}
          isAiLoading={aiLoading}
        />
      </div>

    </div>
  );
};

export default App;
