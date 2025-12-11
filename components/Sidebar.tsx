
import React from 'react';
import { ModuleCategory, Algorithm } from '../types';
import { BarChart3, Network, GitBranch, Database } from 'lucide-react';

interface SidebarProps {
  activeCategory: ModuleCategory;
  activeAlgo: Algorithm;
  onSelectCategory: (cat: ModuleCategory) => void;
  onSelectAlgo: (algo: Algorithm) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeCategory, activeAlgo, onSelectCategory, onSelectAlgo }) => {
  
  const menu = [
    {
      id: ModuleCategory.SORTING,
      label: 'Sorting Protocols',
      icon: <BarChart3 className="w-5 h-5" />,
      algos: [
        { id: Algorithm.BUBBLE_SORT, label: 'Bubble Sort' },
        { id: Algorithm.MERGE_SORT, label: 'Merge Sort (Offline)' },
        { id: Algorithm.QUICK_SORT, label: 'Quick Sort (Offline)' },
      ]
    },
    {
      id: ModuleCategory.PATHFINDING,
      label: 'Pathfinding Nav',
      icon: <Network className="w-5 h-5" />,
      algos: [
        { id: Algorithm.DIJKSTRA, label: 'Dijkstra Scan' },
        { id: Algorithm.BFS, label: 'BFS Flood' },
      ]
    },
    {
      id: ModuleCategory.TREES,
      label: 'Tree Structures',
      icon: <GitBranch className="w-5 h-5" />,
      algos: [
        { id: Algorithm.BST, label: 'Binary Search Tree' },
      ]
    },
    {
      id: ModuleCategory.STRUCTURES,
      label: 'Data Structures',
      icon: <Database className="w-5 h-5" />,
      algos: [
        { id: Algorithm.LINKED_LIST, label: 'Linked List' },
        { id: Algorithm.STACK, label: 'Stack (LIFO)' },
        { id: Algorithm.QUEUE, label: 'Queue (FIFO)' },
      ]
    }
  ];

  return (
    <div className="w-64 h-full bg-nexus-panel border-r border-gray-800 flex flex-col">
      <div className="p-6 border-b border-gray-800 flex items-center space-x-3">
        {/* Custom Logo */}
        <div className="relative w-8 h-8 flex-shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full text-nexus-accent filter drop-shadow-[0_0_8px_rgba(0,240,255,0.6)]">
                {/* Abstract Tech Tree */}
                <circle cx="50" cy="20" r="10" fill="none" stroke="currentColor" strokeWidth="6" />
                <path d="M50 30 L50 45" stroke="currentColor" strokeWidth="4" />
                
                <path d="M50 45 L25 60" stroke="currentColor" strokeWidth="4" />
                <path d="M50 45 L75 60" stroke="currentColor" strokeWidth="4" />
                
                <circle cx="25" cy="60" r="6" fill="currentColor" />
                <circle cx="75" cy="60" r="6" fill="currentColor" />
                
                <path d="M25 60 L15 80" stroke="currentColor" strokeWidth="2" />
                <path d="M25 60 L35 80" stroke="currentColor" strokeWidth="2" />
                <path d="M75 60 L65 80" stroke="currentColor" strokeWidth="2" />
                <path d="M75 60 L85 80" stroke="currentColor" strokeWidth="2" />

                <circle cx="15" cy="80" r="3" fill="currentColor" className="animate-pulse" />
                <circle cx="35" cy="80" r="3" fill="currentColor" />
                <circle cx="65" cy="80" r="3" fill="currentColor" />
                <circle cx="85" cy="80" r="3" fill="currentColor" className="animate-pulse" />
            </svg>
        </div>
        <div className="flex flex-col">
            <h1 className="text-sm font-display font-bold text-white tracking-widest leading-none">DSA WITH</h1>
            <h1 className="text-xl font-display font-bold text-nexus-accent tracking-widest leading-none">NEXUS</h1>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        {menu.map((category) => (
          <div key={category.id} className="mb-6">
            <button
              onClick={() => onSelectCategory(category.id)}
              className={`w-full px-6 py-2 flex items-center space-x-3 text-left transition-colors duration-200
                ${activeCategory === category.id ? 'text-nexus-accent' : 'text-gray-400 hover:text-white'}
              `}
            >
              {category.icon}
              <span className="font-display text-sm uppercase tracking-wide">{category.label}</span>
            </button>
            
            {activeCategory === category.id && (
              <div className="mt-2 pl-14 pr-4 space-y-1 animate-fadeIn">
                {category.algos.map((algo) => (
                  <button
                    key={algo.id}
                    onClick={() => !algo.label.includes('Offline') && onSelectAlgo(algo.id)}
                    disabled={algo.label.includes('Offline')}
                    className={`w-full py-1.5 text-xs text-left font-mono transition-all
                      ${activeAlgo === algo.id 
                        ? 'text-white border-l-2 border-nexus-accent pl-3 shadow-[0_0_10px_rgba(0,240,255,0.2)]' 
                        : 'text-gray-500 border-l-2 border-transparent pl-3 hover:text-gray-300'}
                      ${algo.label.includes('Offline') ? 'opacity-30 cursor-not-allowed' : ''}
                    `}
                  >
                    {algo.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      
      <div className="p-4 border-t border-gray-800 text-[10px] text-gray-600 font-mono text-center">
        SYSTEM VER 2.5.1 <br/>
        READY
      </div>
    </div>
  );
};

export default Sidebar;
