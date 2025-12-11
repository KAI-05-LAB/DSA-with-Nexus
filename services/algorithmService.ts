
import { SortingStep, PathfindingStep, Node, GraphState, GraphNode, GraphEdge, TreeNode, TreeStep, LinkedListNode, ListStep, StructureItem, StructureStep } from '../types';

// --- CONSTANTS & SNIPPETS ---

export const CODE_SNIPPETS = {
  JAVA: `void bubbleSort(int arr[]) {
    int n = arr.length;
    for (int i = 0; i < n-1; i++)
        for (int j = 0; j < n-i-1; j++)
            if (arr[j] > arr[j+1]) {
                // swap temp and arr[i]
                int temp = arr[j];
                arr[j] = arr[j+1];
                arr[j+1] = temp;
            }
}`,
  PYTHON: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n-i-1):
            if arr[j] > arr[j+1]:
                arr[j], arr[j+1] = \\
                    arr[j+1], arr[j]`,
  CPP: `void bubbleSort(int arr[], int n) {
    for (int i = 0; i < n-1; i++) {
        for (int j = 0; j < n-i-1; j++) {
            if (arr[j] > arr[j+1]) {
                swap(arr[j], arr[j+1]);
            }
        }
    }
}`
};

export const COMPLEXITY_INFO = {
    time: {
        best: "Ω(n)",
        average: "θ(n²)",
        worst: "O(n²)"
    },
    space: "O(1)"
};

// --- Helper Functions ---

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function getUnvisitedNeighbors(node: Node, grid: Node[][]): Node[] {
    const neighbors: Node[] = [];
    const {col, row} = node;
    if (row > 0) neighbors.push(grid[row - 1][col]);
    if (row < grid.length - 1) neighbors.push(grid[row + 1][col]);
    if (col > 0) neighbors.push(grid[row][col - 1]);
    if (col < grid[0].length - 1) neighbors.push(grid[row][col + 1]);
    return neighbors.filter(neighbor => !neighbor.isVisited);
}

// --- BUBBLE SORT GENERATOR ---

export function* bubbleSortGenerator(initialArray: number[]): Generator<SortingStep, void, unknown> {
  let array = [...initialArray];
  let n = array.length;
  let sortedIndices: number[] = [];

  yield {
    array: [...array],
    comparingIndices: [-1, -1],
    swappingIndices: [-1, -1],
    sortedIndices: [...sortedIndices],
    codeLine: 0, 
    description: "Ready to start sorting!"
  };

  for (let i = 0; i < n; i++) {
    yield {
        array: [...array],
        comparingIndices: [-1, -1],
        swappingIndices: [-1, -1],
        sortedIndices: [...sortedIndices],
        codeLine: 0,
        description: `Pass ${i+1} starting.`
    };

    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      yield {
        array: [...array],
        comparingIndices: [j, j + 1],
        swappingIndices: [-1, -1],
        sortedIndices: [...sortedIndices],
        codeLine: 2,
        description: `Checking: Is ${array[j]} bigger than ${array[j+1]}?`
      };

      if (array[j] > array[j + 1]) {
        let temp = array[j];
        array[j] = array[j + 1];
        array[j + 1] = temp;
        swapped = true;

        yield {
          array: [...array],
          comparingIndices: [-1, -1],
          swappingIndices: [j, j + 1],
          sortedIndices: [...sortedIndices],
          codeLine: 3, 
          description: `Yes! Swapping ${array[j+1]} and ${array[j]}.`
        };
      } else {
          yield {
            array: [...array],
            comparingIndices: [-1, -1],
            swappingIndices: [-1, -1],
            sortedIndices: [...sortedIndices],
            codeLine: 1, 
            description: `No swap needed.`
          };
      }
    }
    sortedIndices.push(n - i - 1);
    
    if (!swapped) {
        for(let k = 0; k < n - i - 1; k++) {
            sortedIndices.push(k);
        }
        break;
    }
  }
  sortedIndices = Array.from({length: n}, (_, i) => i);

  yield {
    array: [...array],
    comparingIndices: [-1, -1],
    swappingIndices: [-1, -1],
    sortedIndices: sortedIndices,
    codeLine: 0,
    description: "All sorted! Looks good."
  };
}

// --- DIJKSTRA GRID GENERATOR ---

export function* dijkstraGenerator(grid: Node[][], startNode: Node, endNode: Node): Generator<PathfindingStep, void, unknown> {
    const visitedNodesInOrder: Node[] = [];
    const unvisitedNodes: Node[] = [];
    for (const row of grid) {
        for (const node of row) {
            node.distance = Infinity;
            node.isVisited = false;
            node.previousNode = null;
            unvisitedNodes.push(node);
        }
    }
    
    startNode.distance = 0;

    while (unvisitedNodes.length > 0) {
        unvisitedNodes.sort((a, b) => a.distance - b.distance);
        const closestNode = unvisitedNodes.shift();
        
        if (!closestNode || closestNode.distance === Infinity) {
             yield {
                grid: grid,
                currentNodes: [],
                description: "I can't reach the target from here."
            };
            return;
        }
        
        closestNode.isVisited = true;
        visitedNodesInOrder.push(closestNode);

        if (closestNode.isWall) continue;

        yield {
            grid: grid,
            currentNodes: [closestNode],
            description: `Visiting step.`
        };

        if (closestNode === endNode) {
            let currentNode: Node | null = endNode;
            const path: Node[] = [];
            while (currentNode !== null) {
                currentNode.isPath = true;
                path.unshift(currentNode);
                yield {
                    grid: grid,
                    currentNodes: [currentNode],
                    description: "Found it! Drawing the best path..."
                };
                currentNode = currentNode.previousNode;
            }
            yield {
                grid: grid,
                currentNodes: path,
                description: `Path found! It takes ${endNode.distance} steps.`
            };

            for (let i = 0; i < path.length; i++) {
                yield {
                    grid: grid,
                    currentNodes: [path[i]],
                    description: `Walking...`
                };
            }

            yield {
                grid: grid,
                currentNodes: [path[path.length - 1]],
                description: "I made it!"
            };

            return;
        }

        const neighbors = getUnvisitedNeighbors(closestNode, grid);
        for (const neighbor of neighbors) {
            const distance = closestNode.distance + 1;
            if (distance < neighbor.distance) {
                neighbor.distance = distance;
                neighbor.previousNode = closestNode;
            }
        }
    }
}

// --- BFS GRID GENERATOR ---

export function* bfsGenerator(grid: Node[][], startNode: Node, endNode: Node): Generator<PathfindingStep, void, unknown> {
    const queue: Node[] = [startNode];
    startNode.distance = 0;
    startNode.isVisited = true;
    startNode.previousNode = null;

    // Reset grid effectively handled by visualizer but explicit reset helps logic
    // We assume grid is clean coming in except startNode

    while (queue.length > 0) {
        const currentNode = queue.shift()!;
        
        // Visualize current step
        yield {
            grid: grid,
            currentNodes: [currentNode],
            description: `Flooding... Visiting [${currentNode.row}, ${currentNode.col}]`
        };

        if (currentNode === endNode) {
            // Reconstruct path
            let temp: Node | null = endNode;
            const path: Node[] = [];
            while(temp !== null) {
                temp.isPath = true;
                path.unshift(temp);
                temp = temp.previousNode;
            }
             yield {
                grid: grid,
                currentNodes: path,
                description: `Target acquired! Path length: ${path.length}`
            };
            
             // Animate Walk
             for (let i = 0; i < path.length; i++) {
                yield {
                    grid: grid,
                    currentNodes: [path[i]],
                    description: `Walking...`
                };
            }
            return;
        }

        if (currentNode.isWall) continue;

        const neighbors = getUnvisitedNeighbors(currentNode, grid);
        for (const neighbor of neighbors) {
            if (!neighbor.isVisited && !neighbor.isWall) {
                neighbor.isVisited = true;
                neighbor.distance = currentNode.distance + 1;
                neighbor.previousNode = currentNode;
                queue.push(neighbor);
            }
        }
    }
     yield {
        grid: grid,
        currentNodes: [],
        description: "Target not reachable."
    };
}


// --- DIJKSTRA GRAPH GENERATOR ---
export function* dijkstraGraphGenerator(initialNodes: GraphNode[], initialEdges: GraphEdge[], startId: string, endId: string): Generator<PathfindingStep, void, unknown> {
    let nodes = initialNodes.map(n => ({...n, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null}));
    let edges = initialEdges.map(e => ({...e, isActive: false, isPath: false}));
    
    const getNode = (id: string) => nodes.find(n => n.id === id);
    const startNode = getNode(startId);
    
    if(!startNode) return;
    startNode.distance = 0;

    const unvisited = new Set(nodes.map(n => n.id));

    while(unvisited.size > 0) {
        let closestId: string | null = null;
        let minDist = Infinity;
        
        nodes.forEach(n => {
            if(unvisited.has(n.id) && n.distance < minDist) {
                minDist = n.distance;
                closestId = n.id;
            }
        });

        if (closestId === null) break; 
        
        const currentNode = getNode(closestId)!;
        currentNode.iscurrent = true;
        unvisited.delete(closestId);

        yield {
            grid: [],
            graphState: { nodes: [...nodes], edges: [...edges] },
            currentNodes: [],
            description: `At Node ${closestId}. Cost so far: ${currentNode.distance}`
        };

        if (closestId === endId) {
            currentNode.isVisited = true;
            break; 
        }

        const relevantEdges = edges.filter(e => e.from === closestId || e.to === closestId);
        
        for (let edge of relevantEdges) {
            const neighborId = edge.from === closestId ? edge.to : edge.from;
            if (!unvisited.has(neighborId)) continue;

            const neighbor = getNode(neighborId)!;
            const alt = currentNode.distance + edge.weight;

            edge.isActive = true;
            yield {
                grid: [],
                graphState: { nodes: [...nodes], edges: [...edges] },
                currentNodes: [],
                description: `Checking path to ${neighborId} (adds ${edge.weight})`
            };

            if (alt < neighbor.distance) {
                neighbor.distance = alt;
                neighbor.previousNodeId = closestId;
                yield {
                    grid: [],
                    graphState: { nodes: [...nodes], edges: [...edges] },
                    currentNodes: [],
                    description: `Found a shorter way to ${neighborId}!`
                };
            }
            
            edge.isActive = false;
        }

        currentNode.isVisited = true;
        currentNode.iscurrent = false;
    }

    let curr = getNode(endId);
    if (curr && curr.distance !== Infinity) {
        while (curr) {
            curr.isPath = true;
            if (curr.previousNodeId) {
                const prevId = curr.previousNodeId;
                const edge = edges.find(e => 
                    (e.from === curr!.id && e.to === prevId) || 
                    (e.from === prevId && e.to === curr!.id)
                );
                if (edge) edge.isPath = true;
                curr = getNode(prevId);
            } else {
                curr = undefined;
            }
            
            yield {
                grid: [],
                graphState: { nodes: [...nodes], edges: [...edges] },
                currentNodes: [],
                description: "Highlighting the best path."
            };
        }
    }

    yield {
        grid: [],
        graphState: { nodes: [...nodes], edges: [...edges] },
        currentNodes: [],
        description: `Done! Total cost: ${getNode(endId)?.distance}`
    };
}

// --- BFS GRAPH GENERATOR ---
export function* bfsGraphGenerator(initialNodes: GraphNode[], initialEdges: GraphEdge[], startId: string, endId: string): Generator<PathfindingStep, void, unknown> {
     let nodes = initialNodes.map(n => ({...n, distance: Infinity, isVisited: false, iscurrent: false, isPath: false, previousNodeId: null}));
    let edges = initialEdges.map(e => ({...e, isActive: false, isPath: false}));
    
    const getNode = (id: string) => nodes.find(n => n.id === id);
    const startNode = getNode(startId);
    
    if(!startNode) return;
    startNode.distance = 0;
    startNode.isVisited = true;
    
    const queue: string[] = [startId];

    while(queue.length > 0) {
        const currId = queue.shift()!;
        const currentNode = getNode(currId)!;
        
        currentNode.iscurrent = true;
        yield {
             grid: [],
             graphState: { nodes: [...nodes], edges: [...edges] },
             currentNodes: [],
             description: `Visiting Node ${currId} (Level ${currentNode.distance})`
        };

        if (currId === endId) {
             // Reconstruct Path
             let curr = getNode(endId);
             while (curr) {
                 curr.isPath = true;
                 if (curr.previousNodeId) {
                     const prevId = curr.previousNodeId;
                      const edge = edges.find(e => 
                        (e.from === curr!.id && e.to === prevId) || 
                        (e.from === prevId && e.to === curr!.id)
                    );
                    if (edge) edge.isPath = true;
                    curr = getNode(prevId);
                 } else {
                     curr = undefined;
                 }
             }
             yield {
                 grid: [],
                 graphState: { nodes: [...nodes], edges: [...edges] },
                 currentNodes: [],
                 description: "Shortest path (unweighted) found."
             };
             return;
        }

        const relevantEdges = edges.filter(e => e.from === currId || e.to === currId);
        
        for (let edge of relevantEdges) {
            const neighborId = edge.from === currId ? edge.to : edge.from;
            const neighbor = getNode(neighborId)!;
            
            if (!neighbor.isVisited) {
                neighbor.isVisited = true;
                neighbor.distance = currentNode.distance + 1;
                neighbor.previousNodeId = currId;
                edge.isActive = true;
                queue.push(neighborId);
                
                yield {
                     grid: [],
                     graphState: { nodes: [...nodes], edges: [...edges] },
                     currentNodes: [],
                     description: `Queueing ${neighborId}`
                };
                 edge.isActive = false;
            }
        }
        currentNode.iscurrent = false;
    }
}

// --- BST GENERATOR ---

function recalculateTreePositions(node: TreeNode | null, x: number, y: number, offset: number, depth: number) {
    if (!node) return;
    node.x = x;
    node.y = y;
    // Reduce offset as we go deeper
    recalculateTreePositions(node.left, x - offset, y + 60, offset / 2, depth + 1);
    recalculateTreePositions(node.right, x + offset, y + 60, offset / 2, depth + 1);
}

export function* bstInsertGenerator(root: TreeNode | null, value: number): Generator<TreeStep, TreeNode, unknown> {
  const newNode: TreeNode = { 
      value, 
      id: Math.random().toString(36).substr(2, 9), 
      x: 50, y: 10, // Defaults, recalculated later
      left: null, right: null 
  };

  if (!root) {
      newNode.x = 50; // Percent
      newNode.y = 10;
      yield {
          root: newNode,
          activeNodeId: newNode.id,
          pathIds: [],
          description: `Tree is empty. ${value} becomes the Root.`
      };
      return newNode;
  }

  let current = root;
  const path: string[] = [];

  while (true) {
      path.push(current.id);
      
      yield {
          root: root,
          activeNodeId: current.id,
          pathIds: [...path],
          description: `Comparing ${value} with ${current.value}...`
      };

      if (value < current.value) {
          if (current.left === null) {
              current.left = newNode;
              yield {
                root: root,
                activeNodeId: null,
                pathIds: [...path, newNode.id],
                description: `${value} < ${current.value}. Inserting to the Left.`,
                isFound: true
              };
              break;
          }
          current = current.left;
          yield {
            root: root,
            activeNodeId: current.id,
            pathIds: [...path],
            description: `${value} < ${current.value}. Going Left.`
          };
      } else {
          if (current.right === null) {
              current.right = newNode;
              yield {
                root: root,
                activeNodeId: null,
                pathIds: [...path, newNode.id],
                description: `${value} >= ${current.value}. Inserting to the Right.`,
                isFound: true
              };
              break;
          }
          current = current.right;
          yield {
            root: root,
            activeNodeId: current.id,
            pathIds: [...path],
            description: `${value} >= ${current.value}. Going Right.`
          };
      }
  }

  // Recalculate layout
  recalculateTreePositions(root, 50, 10, 20, 0);

  yield {
      root: root,
      activeNodeId: newNode.id,
      pathIds: [],
      description: "Node inserted successfully.",
  };
  
  return root;
}

// --- LINKED LIST GENERATOR ---

export function* linkedListGenerator(
    action: 'INSERT' | 'DELETE' | 'REVERSE', 
    currentNodes: LinkedListNode[],
    payload?: string
): Generator<ListStep, LinkedListNode[], unknown> {
    
    let nodes = JSON.parse(JSON.stringify(currentNodes)); // Deep copy for animation safety

    if (action === 'INSERT') {
        const newVal = payload || '?';
        const newId = Math.random().toString(36).substr(2,5);
        const newNode: LinkedListNode = { id: newId, value: newVal, nextId: nodes.length > 0 ? nodes[0].id : null, highlight: 'active' };
        
        yield { nodes: [newNode, ...nodes], description: "Creating new node..." };
        
        const finalNodes = [newNode, ...nodes.map((n: LinkedListNode) => ({...n, highlight: 'none'}))];
        yield { nodes: finalNodes, description: `Inserted ${newVal} at Head.` };
        return finalNodes;
    }

    if (action === 'DELETE') {
        if (nodes.length === 0) return [];
        if (nodes.length === 1) {
             yield { nodes: [{...nodes[0], highlight: 'modified'}], description: "Deleting last node..." };
             return [];
        }

        // Traverse to second to last
        for(let i=0; i<nodes.length-1; i++) {
            nodes[i].highlight = 'active';
            yield { nodes: [...nodes], description: `Traversing... at ${nodes[i].value}` };
            nodes[i].highlight = 'none';
        }
        
        // Remove tail
        nodes[nodes.length-2].nextId = null;
        nodes.pop();
        yield { nodes: [...nodes], description: "Tail deleted." };
        return nodes;
    }

    if (action === 'REVERSE') {
        if (nodes.length <= 1) return nodes;

        let prevId: string | null = null;
        let currId: string | null = nodes[0].id;
        
        // Helper to find index by ID
        const getIdx = (id: string | null) => nodes.findIndex((n: LinkedListNode) => n.id === id);

        while (currId) {
            const currIdx = getIdx(currId);
            const currNode = nodes[currIdx];
            const nextId: string | null = currNode.nextId;

            // Highlight current processing
            nodes[currIdx].highlight = 'active';
            if (prevId) nodes[getIdx(prevId)].highlight = 'modified';
            
            yield { nodes: [...nodes], description: `Reversing node ${currNode.value}...` };

            // Flip pointer
            nodes[currIdx].nextId = prevId;
            
            yield { nodes: [...nodes], description: `Pointer flipped.` };

            nodes[currIdx].highlight = 'none';
            if (prevId) nodes[getIdx(prevId)].highlight = 'none';

            prevId = currId;
            currId = nextId;
        }

        // Reorder array to match new visual order (reverse)
        nodes.reverse();
        yield { nodes: [...nodes], description: "List reversal complete." };
        return nodes;
    }

    return nodes;
}

// --- STACK & QUEUE GENERATOR ---

export function* structureGenerator(
    type: 'STACK' | 'QUEUE',
    action: 'ADD' | 'REMOVE',
    currentItems: StructureItem[],
    value?: string
): Generator<StructureStep, StructureItem[], unknown> {
    
    let items = [...currentItems];

    if (action === 'ADD') {
        const newItem: StructureItem = { 
            id: Math.random().toString(36), 
            value: value || '?', 
            state: 'entering' 
        };

        if (type === 'STACK') {
            // Add to end (top)
            items.push(newItem);
            yield { items: [...items], description: `Pushing ${value} onto Stack...` };
        } else {
            // Add to end (right)
            items.push(newItem);
            yield { items: [...items], description: `Enqueuing ${value}...` };
        }

        // Settle
        items[items.length-1].state = 'idle';
        yield { items: [...items], description: "Added." };
        return items;
    }

    if (action === 'REMOVE') {
        if (items.length === 0) return items;

        if (type === 'STACK') {
            // Pop from end (top)
            items[items.length-1].state = 'leaving';
            yield { items: [...items], description: "Popping top element..." };
            items.pop();
        } else {
            // Dequeue from start (left)
            items[0].state = 'leaving';
            yield { items: [...items], description: "Dequeuing front element..." };
            items.shift();
        }
        
        yield { items: [...items], description: "Removed." };
        return items;
    }

    return items;
}
