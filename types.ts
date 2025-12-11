
export enum ModuleCategory {
  SORTING = 'SORTING',
  PATHFINDING = 'PATHFINDING',
  TREES = 'TREES',
  STRUCTURES = 'STRUCTURES'
}

export enum Algorithm {
  BUBBLE_SORT = 'BUBBLE_SORT',
  MERGE_SORT = 'MERGE_SORT',
  QUICK_SORT = 'QUICK_SORT',
  DIJKSTRA = 'DIJKSTRA',
  BFS = 'BFS',
  BST = 'BST',
  LINKED_LIST = 'LINKED_LIST',
  STACK = 'STACK',
  QUEUE = 'QUEUE'
}

// Log Entry for the console
export interface LogEntry {
  id: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'process';
}

// Common props for any visualizer
export interface VisualizerProps {
  isPlaying: boolean;
  playbackSpeed: number;
  onLog: (message: string, type?: 'info' | 'success' | 'process') => void;
  resetSignal: number; // Increment to trigger reset
  stepSignal: number; // Increment to trigger single step
  onComplete: () => void;
}

// Data structures for specific algos
export interface SortingStep {
  array: number[];
  comparingIndices: [number, number]; // Indices currently being compared
  swappingIndices: [number, number]; // Indices currently being swapped
  sortedIndices: number[]; // Indices that are finalized
  codeLine: number; // 0: Outer, 1: Inner, 2: Compare, 3: Swap
  description: string;
}

// --- GRID TYPES ---
export interface Node {
  row: number;
  col: number;
  isStart: boolean;
  isEnd: boolean;
  isWall: boolean;
  distance: number;
  isVisited: boolean;
  isPath: boolean;
  previousNode: Node | null;
}

// --- GRAPH TYPES (For Node-Link Diagrams) ---
export interface GraphNode {
  id: string;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  distance: number;
  isVisited: boolean;
  iscurrent: boolean;
  isPath: boolean; // Part of final path
  previousNodeId: string | null;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight: number;
  isActive: boolean; // Currently being relaxed
  isPath: boolean; // Part of final path
}

export interface GraphState {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface PathfindingStep {
  grid: Node[][]; // For Grid Mode
  graphState?: GraphState; // For Graph Mode
  currentNodes: Node[]; // For Grid Mode (Legacy support)
  description: string;
}

// --- TREE TYPES ---
export interface TreeNode {
  value: number;
  id: string;
  x: number;
  y: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

export interface TreeStep {
  root: TreeNode | null;
  activeNodeId: string | null;
  pathIds: string[]; // IDs of nodes in the traversal path
  description: string;
  isFound?: boolean;
}

// --- LINKED LIST TYPES ---
export interface LinkedListNode {
  id: string;
  value: string;
  nextId: string | null;
  highlight: 'none' | 'active' | 'modified';
}

export interface ListStep {
  nodes: LinkedListNode[];
  description: string;
}

// --- STACK / QUEUE TYPES ---
export interface StructureItem {
  id: string;
  value: string;
  state: 'idle' | 'entering' | 'leaving';
}

export interface StructureStep {
  items: StructureItem[];
  description: string;
}
