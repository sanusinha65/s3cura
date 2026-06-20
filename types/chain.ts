import { QueryNode } from "./node";

export interface Chain {
  chainId: string;
  title: string; // Row label, auto-derived from the chain's first prompt
  branchedFromNodeId?: string; // Node this chain branched off (undefined for the root chain)
  nodes: QueryNode[];
  createdAt: string;
  updatedAt: string;
  x: number;
  y: number;
  // Legacy/optional: chats now own userId. Kept optional for back-compat with
  // code paths that still construct a bare chain.
  userId?: string;
}
