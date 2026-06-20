import { Node } from "reactflow";

export interface QueryNodeData {
  query: string; // Full query text
  response: string; // Full response text
  chainId: string; // The branch/row this node belongs to
  chatId: string; // The conversation this node belongs to
  createdAt: string;
  // Display versions (truncated for UI)
  displayQuery?: string; // Truncated query for display
  displayResponse?: string; // Truncated response for display
}

export type QueryNode = Node<QueryNodeData, "queryNode">;
