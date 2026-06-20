import { QueryNode } from "./node";

export interface Chain {
  chainId: string;
  userId: string;
  nodes: QueryNode[];
  createdAt: string;
  updatedAt: string;
  x: number;
  y: number;
  // Parent chat this chain belongs to. Optional for backward-compat with
  // legacy chains saved before the Chat entity existed (auto-migrated on load).
  chatId?: string;
  // Optional per-chain label; the parent Chat's title is the UI source of truth.
  title?: string;
}
