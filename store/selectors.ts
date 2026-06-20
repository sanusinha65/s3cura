import { Node, Edge } from "reactflow";
import { Chain } from "@/types/chain";
import { QueryNodeData } from "@/types/node";

const DEFAULT_CHAT_ID = "chat-default";

// Resolve a chain's parent chat, defaulting legacy/unstamped chains to the
// auto-migrated "Default" chat so nothing silently disappears from the canvas.
export function chainChatId(chain: Chain): string {
  return chain.chatId ?? DEFAULT_CHAT_ID;
}

// Filter the global node/edge arrays down to just the chains belonging to the
// active chat. Kept as a pure helper so callers can memoize it in a component.
export function filterByActiveChat(
  nodes: Node[],
  edges: Edge[],
  chains: Chain[],
  activeChatId: string | null
): { nodes: Node[]; edges: Edge[] } {
  if (!activeChatId) {
    return { nodes: [], edges: [] };
  }

  const chainIds = new Set(
    chains
      .filter((c) => chainChatId(c) === activeChatId)
      .map((c) => c.chainId)
  );

  const chatNodes = nodes.filter((n) =>
    chainIds.has((n.data as QueryNodeData)?.chainId)
  );
  const nodeIds = new Set(chatNodes.map((n) => n.id));
  const chatEdges = edges.filter(
    (e) => nodeIds.has(e.source) && nodeIds.has(e.target)
  );

  return { nodes: chatNodes, edges: chatEdges };
}
