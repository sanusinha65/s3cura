import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Node, Edge, Connection, addEdge } from "reactflow";
import { QueryNode, QueryNodeData } from "@/types/node";
import { Chain } from "@/types/chain";

const TIMELINE_X = 150;
const FIRST_NODE_X = 250; // First node starts after timeline + horizontal line
const CANVAS_CENTER_Y = 400;
const NODE_WIDTH = 280;
const NODE_HEIGHT = 200;
const CHAIN_SPACING = 300;
const NODE_SPACING = 300; // Increased spacing between nodes in a chain
const BRANCH_V_SPACING = 220; // Vertical offset between sibling branches of one parent

interface CanvasState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  chains: Chain[];
  latestChainY: number;
  chainStartX: number;
  nodeIdCounter: number;
  chainIdCounter: number;
}

const initialState: CanvasState = {
  nodes: [],
  edges: [],
  selectedNodeId: null,
  chains: [],
  latestChainY: CANVAS_CENTER_Y,
  chainStartX: FIRST_NODE_X,
  nodeIdCounter: 1,
  chainIdCounter: 1,
};

// Helper function to truncate text
function truncateText(text: string, wordLimit: number): string {
  const words = text.split(" ");
  if (words.length <= wordLimit) {
    return text;
  }
  return words.slice(0, wordLimit).join(" ") + "...";
}

const canvasSlice = createSlice({
  name: "canvas",
  initialState,
  reducers: {
    setNodes: (state, action: PayloadAction<Node[]>) => {
      state.nodes = action.payload;
    },
    setEdges: (state, action: PayloadAction<Edge[]>) => {
      state.edges = action.payload;
    },
    addNode: (state, action: PayloadAction<Node>) => {
      state.nodes.push(action.payload);
    },
    selectNode: (state, action: PayloadAction<string | null>) => {
      state.selectedNodeId = action.payload;
    },
    deselectNode: (state) => {
      state.selectedNodeId = null;
    },
    onConnect: (state, action: PayloadAction<Connection>) => {
      state.edges = addEdge(action.payload, state.edges);
    },
    updateNodeResponse: (
      state,
      action: PayloadAction<{ nodeId: string; response: string }>
    ) => {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      if (node) {
        node.data = { ...node.data, response: action.payload.response };
      }
    },
    createChildNode: (
      state,
      action: PayloadAction<{
        parentNodeId: string;
        query: string;
        response: string;
      }>
    ) => {
      const { parentNodeId, query, response } = action.payload;
      const parentNode = state.nodes.find(
        (n) => n.id === parentNodeId
      ) as QueryNode;

      if (!parentNode) return;

      const chainId = parentNode.data.chainId;
      
      // Get all existing nodes in this chain to calculate proper position
      const chainNodes = state.nodes.filter(
        (n) => (n.data as QueryNodeData).chainId === chainId
      );
      
      const newNodeId = `node-${state.nodeIdCounter}`;

      // Branch off the actual selected parent rather than appending to the
      // chain's end. The first child continues horizontally; additional
      // children of the same parent fan out vertically so siblings never
      // share a Y line (which loadChainsFromDB's same-Y heuristic would
      // otherwise wrongly chain together).
      const existingChildCount = state.edges.filter(
        (e) => e.source === parentNodeId
      ).length;
      const isFirstChild = existingChildCount === 0;

      const newX = (parentNode.position.x || 0) + NODE_SPACING;
      const newY = isFirstChild
        ? parentNode.position.y || 0
        : (parentNode.position.y || 0) + existingChildCount * BRANCH_V_SPACING;

      const sourceHandle = isFirstChild ? "source-right" : "source-bottom";
      const targetHandle = isFirstChild ? "target-left" : "target-top";

      // Check if a node with this exact query already exists in the chain
      const existingNode = chainNodes.find(
        (n) => (n.data as QueryNodeData).query === query.trim()
      );
      if (existingNode) {
        // Update existing node's response instead of creating duplicate
        existingNode.data = { ...existingNode.data, response: response.trim() };
        return;
      }

      const newNode: QueryNode = {
        id: newNodeId,
        type: "queryNode",
        position: { x: newX, y: newY },
        data: {
          query: query.trim(),
          response: response.trim(),
          chainId,
          createdAt: new Date().toISOString(),
        },
        draggable: false,
      };

      // Create edge from parent to new node (horizontal connection)
      const edgeId = `edge-${parentNodeId}-${newNodeId}`;
      
      // Check if edge already exists
      if (!state.edges.find(e => e.id === edgeId)) {
        const newEdge: Edge = {
          id: edgeId,
          source: parentNodeId,
          sourceHandle: sourceHandle,
          target: newNodeId,
          targetHandle: targetHandle,
          type: "straight",
          style: { 
            stroke: "#000000", 
            strokeWidth: 2,
            opacity: 1,
          },
          animated: false,
        };
        state.edges.push(newEdge);
      }

      state.nodes.push(newNode);
      state.nodeIdCounter += 1;
      
      // Update the chain in state.chains to include the new node
      const chainIndex = state.chains.findIndex((c) => c.chainId === chainId);
      if (chainIndex !== -1) {
        // Check if node already exists in chain
        const nodeExistsInChain = state.chains[chainIndex].nodes.find(
          (n) => n.id === newNodeId
        );
        if (!nodeExistsInChain) {
          state.chains[chainIndex].nodes.push(newNode);
        }
        state.chains[chainIndex].updatedAt = new Date().toISOString();
      } else {
        // Chain doesn't exist in state.chains, create it
        const allChainNodes = state.nodes.filter(
          (n) => (n.data as QueryNodeData).chainId === chainId
        ) as QueryNode[];
        
        if (allChainNodes.length > 0) {
          const firstNode = allChainNodes[0];
          const newChain: Chain = {
            chainId,
            userId: "",
            nodes: allChainNodes,
            createdAt: firstNode.data.createdAt,
            updatedAt: new Date().toISOString(),
            x: firstNode.position.x || 0,
            y: firstNode.position.y || 0,
          };
          state.chains.push(newChain);
        }
      }
    },
    startNewChain: (
      state,
      action: PayloadAction<{
        query: string;
        response: string;
        chatId?: string;
        title?: string;
      }>
    ) => {
      const { query, response, chatId, title } = action.payload;
      const chainId = `chain-${state.chainIdCounter}`;
      const newNodeId = `node-${state.nodeIdCounter}`;

      // New chain starts at first node X position, Y below latest chain
      const newY = state.latestChainY + CHAIN_SPACING;
      const newX = FIRST_NODE_X;

      // Auto-derive a short title from the first prompt when none is provided.
      const chainTitle = title || truncateText(query.trim(), 6);

      const newNode: QueryNode = {
        id: newNodeId,
        type: "queryNode",
        position: { x: newX, y: newY },
        data: {
          query: query.trim(), // Save full query text
          response: response.trim(), // Save full response text
          chainId,
          createdAt: new Date().toISOString(),
        },
        draggable: false,
      };

      const newChain: Chain = {
        chainId,
        chatId,
        title: chainTitle,
        userId: "", // Will be set when saving to DB
        nodes: [newNode],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        x: newX,
        y: newY,
      };

      state.nodes.push(newNode);
      state.chains.push(newChain);
      state.latestChainY = newY;
      state.nodeIdCounter += 1;
      state.chainIdCounter += 1;
    },
    loadChainsFromDB: (state, action: PayloadAction<Chain[]>) => {
      const chains = action.payload;
      console.log("🔄 loadChainsFromDB: Received", chains.length, "chains");
      
      // Deduplicate chains by chainId, ensure all chains have a chainId
      const chainMap = new Map<string, Chain>();
      chains.forEach((chain, index) => {
        // Generate chainId if missing
        let chainId = chain.chainId;
        if (!chainId) {
          // Use _id if available (from MongoDB), otherwise generate one
          const mongoId = (chain as any)._id;
          chainId = mongoId ? `chain-${mongoId}` : `chain-generated-${Date.now()}-${index}`;
          console.warn(`⚠️ Chain missing chainId in reducer, generated: ${chainId}`);
        }
        
        // Use chainId as key for deduplication
        if (!chainMap.has(chainId)) {
          chainMap.set(chainId, {
            ...chain,
            chainId, // Ensure chainId is set
          });
        } else {
          console.warn(`⚠️ Duplicate chainId detected and skipped in reducer: ${chainId}`);
        }
      });
      const uniqueChains = Array.from(chainMap.values());
      console.log("✅ After deduplication:", uniqueChains.length, "unique chains");
      
      // Sort chains by creation time (oldest first - appears at top)
      const sortedChains = uniqueChains.sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeA - timeB;
      });

      const allNodes: Node[] = [];
      const allEdges: Edge[] = [];
      const processedNodeIds = new Set<string>(); // Track processed nodes to prevent duplicates
      let currentChainY = CANVAS_CENTER_Y;
      let maxNodeId = 0;
      let maxChainId = 0;

      sortedChains.forEach((chain, chainIndex) => {
        if (!chain.nodes || chain.nodes.length === 0) {
          console.warn(`⚠️ Chain ${chain.chainId} has no nodes`);
          return;
        }
        
        console.log(`📦 Processing chain ${chainIndex + 1}/${sortedChains.length}: ${chain.chainId} with ${chain.nodes.length} nodes`);
        
        // Deduplicate nodes within chain by nodeId
        const nodeMap = new Map<string, any>();
        chain.nodes.forEach((node, nodeIndex) => {
          if (node.id) {
            if (!nodeMap.has(node.id)) {
              nodeMap.set(node.id, node);
            }
          } else {
            // Generate ID if missing
            const generatedId = `node-${chain.chainId}-${nodeIndex}`;
            console.warn(`⚠️ Node missing ID, generating: ${generatedId}`, node);
            nodeMap.set(generatedId, { ...node, id: generatedId });
          }
        });
        const uniqueNodes = Array.from(nodeMap.values());
        console.log(`  → After node dedup: ${uniqueNodes.length} unique nodes`);
        
        // Sort nodes within chain by creation time (sequential order)
        const sortedNodes = uniqueNodes.sort((a, b) => {
          const timeA = new Date((a.data as any)?.createdAt || 0).getTime();
          const timeB = new Date((b.data as any)?.createdAt || 0).getTime();
          return timeA - timeB;
        });
        
        console.log(`  → Sorted nodes by creation time:`, sortedNodes.map((n: any) => ({
          id: n.id,
          createdAt: (n.data as any)?.createdAt,
          position: n.position,
        })));
        
        // Simply use saved positions from database - no complex grouping
        sortedNodes.forEach((node, index) => {
          // Skip if already processed (global dedup)
          if (processedNodeIds.has(node.id)) {
            console.warn(`⚠️ Skipping duplicate node: ${node.id}`);
            return;
          }
          processedNodeIds.add(node.id);
          
          // Use saved position from database, or fallback to calculated position
          const savedX = node.position?.x;
          const savedY = node.position?.y;
          
          const finalX = savedX && savedX > 0 ? savedX : (FIRST_NODE_X + index * NODE_SPACING);
          const finalY = savedY && savedY > 0 ? savedY : chainY;
          
          const normalizedNode = {
            ...node,
            type: node.type || "queryNode",
            position: {
              x: finalX,
              y: finalY,
            },
            data: node.data || {},
            draggable: false,
          };
          
          console.log(`  ✓ Adding node ${node.id} at (${finalX}, ${finalY}), query: ${(node.data as any)?.query?.substring(0, 20)}`);
          allNodes.push(normalizedNode);

          // Extract numeric IDs for counter updates
          const nodeIdMatch = node.id.match(/\d+/);
          if (nodeIdMatch) {
            maxNodeId = Math.max(maxNodeId, parseInt(nodeIdMatch[0]));
          }

          // Create edges between consecutive nodes in the chain
          // Connect to the rightmost node on the same Y line that comes before this node
          if (index > 0) {
            // Find all nodes on the same Y line that come before this node
            const nodesOnSameLine = sortedNodes
              .slice(0, index)
              .filter(n => {
                const nY = n.position?.y || 0;
                const yDiff = Math.abs(finalY - nY);
                return yDiff <= 50; // Same line threshold
              });
            
            if (nodesOnSameLine.length > 0) {
              // Find the rightmost node (highest X) on the same line
              const rightmostNode = nodesOnSameLine.reduce((rightmost, n) => {
                const nX = n.position?.x || 0;
                const rightmostX = rightmost?.position?.x || 0;
                return nX > rightmostX ? n : rightmost;
              });
              
              if (rightmostNode) {
                const rightmostNodeFinal = allNodes.find(n => n.id === rightmostNode.id);
                
                if (rightmostNodeFinal) {
                  const edgeId = `edge-${rightmostNode.id}-${node.id}`;
                  
                  // Only add edge if it doesn't exist
                  if (!allEdges.find(e => e.id === edgeId)) {
                    allEdges.push({
                      id: edgeId,
                      source: rightmostNode.id,
                      sourceHandle: "source-right",
                      target: node.id,
                      targetHandle: "target-left",
                      type: "straight",
                      style: { 
                        stroke: "#000000", 
                        strokeWidth: 2,
                        opacity: 1,
                      },
                      animated: false,
                    });
                    console.log(`    → Created HORIZONTAL edge: ${rightmostNode.id} -> ${node.id} (same Y, rightmost)`);
                  }
                }
              }
            } else {
              console.log(`    ✗ No nodes on same Y line before ${node.id} (independent node)`);
            }
          }
        });
        
        // Update currentChainY for next chain
        const maxYInChain = Math.max(...sortedNodes.map(n => n.position?.y || 0));
        currentChainY = Math.max(currentChainY, maxYInChain + CHAIN_SPACING);

        // Update maxChainId counter
        if (chain.chainId) {
          // Try to extract numeric ID from chainId (e.g., "chain-1" -> 1)
          const chainIdMatch = chain.chainId.match(/\d+/);
          if (chainIdMatch) {
            maxChainId = Math.max(maxChainId, parseInt(chainIdMatch[0]));
          }
        }
      });

      console.log(`✅ loadChainsFromDB complete: ${allNodes.length} nodes, ${allEdges.length} edges`);

      // Update state with deduplicated data
      state.nodes = allNodes;
      state.edges = allEdges;
      state.chains = sortedChains;
      state.latestChainY = currentChainY;
      state.nodeIdCounter = maxNodeId + 1;
      state.chainIdCounter = maxChainId + 1;
    },
    updateChain: (state, action: PayloadAction<Chain>) => {
      const updatedChain = action.payload;
      const index = state.chains.findIndex(
        (c) => c.chainId === updatedChain.chainId
      );
      if (index !== -1) {
        state.chains[index] = updatedChain;
      }
    },
  },
});

export const {
  setNodes,
  setEdges,
  addNode,
  selectNode,
  deselectNode,
  onConnect,
  updateNodeResponse,
  createChildNode,
  startNewChain,
  loadChainsFromDB,
  updateChain,
} = canvasSlice.actions;

export default canvasSlice.reducer;
