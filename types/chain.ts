import { QueryNode } from "./node";

export interface Chain {
  chainId: string;
  userId: string;
  nodes: QueryNode[];
  createdAt: string;
  updatedAt: string;
  x: number;
  y: number;
}
