import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Node, Edge, Connection, addEdge } from "reactflow";
import { QueryNode, QueryNodeData } from "@/types/node";
import { Chain } from "@/types/chain";
import { Chat } from "@/types/chat";

const FIRST_NODE_X = 250; // First node of each chain (row) starts here
const CANVAS_CENTER_Y = 400; // Y of the first chain row
const CHAIN_SPACING = 300; // Vertical gap between chain rows
const NODE_SPACING = 300; // Horizontal gap between nodes within a chain

interface CanvasState {
  // Flat ReactFlow data for the ACTIVE chat (rebuilt whenever the active chat
  // or its chains change). Source of truth is `chats`.
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  selectedChatId: string | null;
  chats: Chat[];
  nodeIdCounter: number;
  chainIdCounter: number;
  chatIdCounter: number;
}

// Persist the active conversation id so it survives a page refresh.
const SELECTED_CHAT_KEY = "selectedChatId";

function loadSelectedChatId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(SELECTED_CHAT_KEY) || null;
  } catch {
    return null;
  }
}

function persistSelectedChatId(chatId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (chatId) {
      localStorage.setItem(SELECTED_CHAT_KEY, chatId);
    } else {
      localStorage.removeItem(SELECTED_CHAT_KEY);
    }
  } catch {
    // Ignore localStorage errors (quota, privacy mode, etc.)
  }
}

const initialState: CanvasState = {
  nodes: [],
  edges: [],
  selectedNodeId: null,
  selectedChatId: loadSelectedChatId(),
  chats: [],
  nodeIdCounter: 1,
  chainIdCounter: 1,
  chatIdCounter: 1,
};

// ---- Helpers ----

function truncateText(text: string, wordLimit: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= wordLimit) return text.trim();
  return words.slice(0, wordLimit).join(" ") + "…";
}

const EDGE_STYLE = { stroke: "#000000", strokeWidth: 2, opacity: 1 } as const;

function makeNode(
  id: string,
  chainId: string,
  chatId: string,
  query: string,
  response: string,
  x: number,
  y: number
): QueryNode {
  return {
    id,
    type: "queryNode",
    position: { x, y },
    data: {
      query: query.trim(),
      response: response.trim(),
      chainId,
      chatId,
      createdAt: new Date().toISOString(),
    },
    draggable: false,
  };
}

function getActiveChat(state: CanvasState): Chat | undefined {
  return state.chats.find((c) => c.chatId === state.selectedChatId);
}

/**
 * Rebuild the flat nodes/edges arrays from a chat's nested chains so ReactFlow
 * renders the whole conversation (all rows). Edges: consecutive nodes within a
 * chain connect horizontally; a branched chain's first node connects back to
 * the node it branched from.
 */
function rebuildFlat(state: CanvasState): void {
  const chat = getActiveChat(state);
  if (!chat) {
    state.nodes = [];
    state.edges = [];
    return;
  }

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  chat.chains.forEach((chain) => {
    const ordered = [...chain.nodes].sort(
      (a, b) =>
        new Date((a.data as QueryNodeData)?.createdAt || 0).getTime() -
        new Date((b.data as QueryNodeData)?.createdAt || 0).getTime()
    );

    ordered.forEach((node, i) => {
      nodes.push({ ...node, type: node.type || "queryNode", draggable: false });
      // Sequential edge within the row
      if (i > 0) {
        const prev = ordered[i - 1];
        edges.push({
          id: `edge-${prev.id}-${node.id}`,
          source: prev.id,
          sourceHandle: "source-right",
          target: node.id,
          targetHandle: "target-left",
          type: "straight",
          style: { ...EDGE_STYLE },
          animated: false,
        });
      }
    });

    // Branch edge from the originating node into this chain's first node
    if (chain.branchedFromNodeId && ordered.length > 0) {
      const first = ordered[0];
      edges.push({
        id: `edge-branch-${chain.branchedFromNodeId}-${first.id}`,
        source: chain.branchedFromNodeId,
        sourceHandle: "source-right",
        target: first.id,
        targetHandle: "target-left",
        type: "straight",
        style: { ...EDGE_STYLE },
        animated: false,
      });
    }
  });

  state.nodes = nodes;
  state.edges = edges;
}

/** Lowest (largest Y) row in a chat, used to stack new branch rows below. */
function maxChainY(chat: Chat): number {
  let y = CANVAS_CENTER_Y - CHAIN_SPACING;
  chat.chains.forEach((chain) => {
    chain.nodes.forEach((n) => {
      y = Math.max(y, n.position?.y ?? 0);
    });
  });
  return y;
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

    selectChat: (state, action: PayloadAction<string | null>) => {
      state.selectedChatId = action.payload;
      state.selectedNodeId = null;
      persistSelectedChatId(action.payload);
      rebuildFlat(state);
    },

    renameChat: (
      state,
      action: PayloadAction<{ chatId: string; title: string }>
    ) => {
      const chat = state.chats.find((c) => c.chatId === action.payload.chatId);
      if (chat) {
        chat.title = action.payload.title.trim() || chat.title;
        chat.updatedAt = new Date().toISOString();
      }
    },

    /** First prompt of a brand new conversation. */
    startNewChat: (
      state,
      action: PayloadAction<{ query: string; response: string }>
    ) => {
      const { query, response } = action.payload;
      const chatId = `chat-${state.chatIdCounter}`;
      const chainId = `chain-${state.chainIdCounter}`;
      const nodeId = `node-${state.nodeIdCounter}`;

      const node = makeNode(
        nodeId,
        chainId,
        chatId,
        query,
        response,
        FIRST_NODE_X,
        CANVAS_CENTER_Y
      );

      const now = new Date().toISOString();
      const chain: Chain = {
        chainId,
        title: truncateText(query, 6),
        nodes: [node],
        createdAt: now,
        updatedAt: now,
        x: FIRST_NODE_X,
        y: CANVAS_CENTER_Y,
      };
      const chat: Chat = {
        chatId,
        userId: "",
        title: truncateText(query, 6),
        chains: [chain],
        createdAt: now,
        updatedAt: now,
      };

      state.chats.push(chat);
      state.chatIdCounter += 1;
      state.chainIdCounter += 1;
      state.nodeIdCounter += 1;
      state.selectedChatId = chatId;
      // Keep chaining onto this first node by default until the user
      // deselects (clicks empty canvas) to start a new branch.
      state.selectedNodeId = nodeId;
      persistSelectedChatId(chatId);
      rebuildFlat(state);
    },

    /** Continue the active chain: append a node after its parent (same row). */
    appendToChain: (
      state,
      action: PayloadAction<{
        chainId: string;
        parentNodeId: string;
        query: string;
        response: string;
      }>
    ) => {
      const { chainId, parentNodeId, query, response } = action.payload;
      const chat = getActiveChat(state);
      if (!chat) return;
      const chain = chat.chains.find((c) => c.chainId === chainId);
      if (!chain) return;

      const parent =
        chain.nodes.find((n) => n.id === parentNodeId) ||
        chain.nodes[chain.nodes.length - 1];
      const rightmostX = chain.nodes.reduce(
        (mx, n) => Math.max(mx, n.position?.x ?? 0),
        FIRST_NODE_X
      );
      const nodeId = `node-${state.nodeIdCounter}`;
      const node = makeNode(
        nodeId,
        chainId,
        chat.chatId,
        query,
        response,
        rightmostX + NODE_SPACING,
        parent?.position?.y ?? chain.y
      );

      chain.nodes.push(node);
      chain.updatedAt = new Date().toISOString();
      chat.updatedAt = chain.updatedAt;
      state.nodeIdCounter += 1;
      // Keep chaining: the latest node stays selected so the next prompt
      // continues this same chain.
      state.selectedNodeId = nodeId;
      rebuildFlat(state);
    },

    /**
     * Start a NEW chain (row) in the active chat. If `parentNodeId` is given the
     * row is drawn branching off that node; otherwise it's a free new branch.
     */
    branchFromNode: (
      state,
      action: PayloadAction<{
        parentNodeId?: string;
        query: string;
        response: string;
      }>
    ) => {
      const { parentNodeId, query, response } = action.payload;
      const chat = getActiveChat(state);
      if (!chat) return;

      const newY = maxChainY(chat) + CHAIN_SPACING;
      const chainId = `chain-${state.chainIdCounter}`;
      const nodeId = `node-${state.nodeIdCounter}`;
      const node = makeNode(
        nodeId,
        chainId,
        chat.chatId,
        query,
        response,
        FIRST_NODE_X,
        newY
      );

      const now = new Date().toISOString();
      const chain: Chain = {
        chainId,
        title: truncateText(query, 6),
        ...(parentNodeId ? { branchedFromNodeId: parentNodeId } : {}),
        nodes: [node],
        createdAt: now,
        updatedAt: now,
        x: FIRST_NODE_X,
        y: newY,
      };

      chat.chains.push(chain);
      chat.updatedAt = now;
      state.chainIdCounter += 1;
      state.nodeIdCounter += 1;
      // Focus the new branch's first node so further prompts continue it.
      state.selectedNodeId = nodeId;
      rebuildFlat(state);
    },

    /** Replace the chats list from the DB and rebuild counters + flat data. */
    loadChatsFromDB: (state, action: PayloadAction<Chat[]>) => {
      // Deduplicate by chatId
      const map = new Map<string, Chat>();
      action.payload.forEach((chat) => {
        if (chat.chatId && !map.has(chat.chatId)) map.set(chat.chatId, chat);
      });
      const chats = Array.from(map.values()).sort(
        (a, b) =>
          new Date(a.createdAt || 0).getTime() -
          new Date(b.createdAt || 0).getTime()
      );

      // Rehydrate id counters from the highest numeric ids seen anywhere.
      let maxNode = 0;
      let maxChain = 0;
      let maxChat = 0;
      const num = (s: string | undefined) => {
        const m = s?.match(/(\d+)/);
        return m ? parseInt(m[1], 10) : 0;
      };
      chats.forEach((chat) => {
        maxChat = Math.max(maxChat, num(chat.chatId));
        chat.chains?.forEach((chain) => {
          maxChain = Math.max(maxChain, num(chain.chainId));
          chain.nodes?.forEach((n) => {
            maxNode = Math.max(maxNode, num(n.id));
          });
        });
      });

      state.chats = chats;
      state.nodeIdCounter = maxNode + 1;
      state.chainIdCounter = maxChain + 1;
      state.chatIdCounter = maxChat + 1;

      // Drop a persisted active chat that no longer exists for this user.
      if (
        state.selectedChatId &&
        !chats.some((c) => c.chatId === state.selectedChatId)
      ) {
        state.selectedChatId = null;
        persistSelectedChatId(null);
      }
      rebuildFlat(state);
    },

    /** Merge a single saved chat back into state (after a DB round-trip). */
    updateChat: (state, action: PayloadAction<Chat>) => {
      const idx = state.chats.findIndex(
        (c) => c.chatId === action.payload.chatId
      );
      if (idx !== -1) {
        state.chats[idx] = action.payload;
      } else {
        state.chats.push(action.payload);
      }
      rebuildFlat(state);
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
  selectChat,
  renameChat,
  startNewChat,
  appendToChain,
  branchFromNode,
  loadChatsFromDB,
  updateChat,
} = canvasSlice.actions;

// ---- Selectors ----
type CanvasRootState = { canvas: CanvasState };

export const selectActiveChatId = (state: CanvasRootState) =>
  state.canvas.selectedChatId;

export const selectActiveChat = (state: CanvasRootState): Chat | undefined =>
  state.canvas.chats.find((c) => c.chatId === state.canvas.selectedChatId);

/**
 * The chain whose linear thread is shown on the right. If a node is selected,
 * it's that node's chain; otherwise the most recently updated chain in the chat.
 */
export const selectActiveChain = (
  state: CanvasRootState
): Chain | undefined => {
  const chat = selectActiveChat(state);
  if (!chat || chat.chains.length === 0) return undefined;
  const { selectedNodeId } = state.canvas;
  if (selectedNodeId) {
    const owning = chat.chains.find((c) =>
      c.nodes.some((n) => n.id === selectedNodeId)
    );
    if (owning) return owning;
  }
  return [...chat.chains].sort(
    (a, b) =>
      new Date(b.updatedAt || 0).getTime() -
      new Date(a.updatedAt || 0).getTime()
  )[0];
};

/** Nodes of the active chain, ordered for the chat thread. */
export const selectActiveChainNodes = (state: CanvasRootState): Node[] => {
  const chain = selectActiveChain(state);
  if (!chain) return [];
  return [...chain.nodes].sort(
    (a, b) =>
      new Date((a.data as QueryNodeData)?.createdAt || 0).getTime() -
      new Date((b.data as QueryNodeData)?.createdAt || 0).getTime()
  );
};

export default canvasSlice.reducer;
