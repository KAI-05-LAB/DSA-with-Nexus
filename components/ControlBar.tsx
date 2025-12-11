import React from 'react';
import { Play, Pause, SkipForward, RotateCcw, Activity, BookOpen } from 'lucide-react';
import { Algorithm } from '../types';

interface ControlBarProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  onStep: () => void;
  onReset: () => void;
  speed: number;
  onSpeedChange: (val: number) => void;
  currentAlgo: Algorithm;
  onAiExplain: () => void;
  onExplainTheory: () => void;
  isAiLoading: boolean;
}

const ControlBar: React.FC<ControlBarProps> = ({ 
  isPlaying, onPlayPause, onStep, onReset, speed, onSpeedChange, currentAlgo, onAiExplain, onExplainTheory, isAiLoading
}) => {
  return (
    <div className="h-20 bg-nexus-panel border-t border-gray-800 flex items-center px-8 justify-between shrink-0 z-20">
      
      {/* Left Group: Reset & Playback */}
      <div className="flex items-center space-x-6">
        
        {/* Reset Button - Explicit Label */}
        <button 
          onClick={onReset}
          className="flex items-center space-x-2 px-4 py-2 bg-nexus-danger/10 hover:bg-nexus-danger/20 border border-nexus-danger/30 text-nexus-danger rounded transition-all group"
          title="Reset Visualization & Clear Logs"
        >
          <RotateCcw className="w-4 h-4 group-hover:-rotate-180 transition-transform duration-500" />
          <span className="text-xs font-display font-bold tracking-wider">RESET</span>
        </button>

        {/* Separator */}
        <div className="h-8 w-px bg-gray-800"></div>

        {/* Transport Controls */}
        <div className="flex items-center space-x-3">
            <button 
            onClick={onPlayPause}
            className={`p-3 rounded-full transition-all border border-nexus-accent shadow-[0_0_15px_rgba(0,240,255,0.3)]
                ${isPlaying ? 'bg-nexus-accent text-black' : 'bg-transparent text-nexus-accent hover:bg-nexus-accentDim'}
            `}
            title={isPlaying ? "Pause" : "Play"}
            >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            </button>

            <button 
            onClick={onStep}
            disabled={isPlaying}
            className="p-2.5 rounded-full hover:bg-white/5 text-nexus-success transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
            title="Step Forward"
            >
            <SkipForward className="w-5 h-5" />
            </button>
        </div>
      </div>

      {/* Speed Control */}
      <div className="flex items-center space-x-4 bg-black/30 px-4 py-2 rounded-lg border border-gray-800">
        <span className="text-xs font-mono text-gray-400">PROC_SPEED</span>
        <input 
          type="range" 
          min="1" 
          max="100" 
          value={speed} 
          onChange={(e) => onSpeedChange(Number(e.target.value))}
          className="w-32 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-nexus-accent"
        />
        <span className="text-xs font-mono text-nexus-accent w-8 text-right">{speed}%</span>
      </div>

      {/* AI Assistant Controls */}
      <div className="flex items-center space-x-3">
        {/* Theory Button */}
         <button
            onClick={onExplainTheory}
            disabled={isAiLoading}
            className="flex items-center space-x-2 px-3 py-2 bg-black/40 border border-gray-700 rounded hover:bg-gray-800 transition-all group"
            title="Algorithm Theory"
        >
            <BookOpen className="w-4 h-4 text-nexus-accent" />
            <span className="text-xs font-display text-gray-300 group-hover:text-white">THEORY</span>
        </button>

        {/* Insight Button */}
        <button
            onClick={onAiExplain}
            disabled={isAiLoading}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-nexus-secondary/20 to-nexus-accent/20 border border-nexus-secondary/50 rounded hover:from-nexus-secondary/30 hover:to-nexus-accent/30 transition-all group"
        >
            <Activity className={`w-4 h-4 text-nexus-secondary ${isAiLoading ? 'animate-pulse' : ''}`} />
            <span className="text-xs font-display text-nexus-text group-hover:text-white">
                {isAiLoading ? 'ANALYZING...' : 'AI INSIGHT'}
            </span>
        </button>
      </div>

    </div>
  );
};

export default ControlBar;