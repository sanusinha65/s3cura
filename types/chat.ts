import { Chain } from "./chain";

export interface Chat {
  chatId: string; // "chat-<uuid>"
  userId: string;
  title: string; // Auto from first prompt; renameable
  chains: Chain[]; // Embedded; order = display order (rows top -> bottom)
  createdAt: string;
  updatedAt: string;
}
