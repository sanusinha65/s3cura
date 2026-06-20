import { AppDispatch, RootState } from "./store";
import { updateChain } from "./canvasSlice";
import { Chain } from "@/types/chain";

export const saveChainToDB =
  (chainId: string, token: string) =>
  async (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState().canvas;
    
    // Filter nodes by chainId
    const chainNodes = state.nodes.filter(
      (node: any) => (node.data as any)?.chainId === chainId
    );
    
    if (chainNodes.length === 0) {
      return;
    }

    const userId = getState().auth.userId;
    if (!userId) {
      return;
    }

    // Fall back to the active chat when a chain has no chatId yet.
    const activeChatId = getState().chat.activeChatId || undefined;

    // Try to find existing chain, or construct it from nodes
    let chain = state.chains.find((c: Chain) => c.chainId === chainId);

    if (!chain) {
      const firstNode = chainNodes[0] as any;
      chain = {
        chainId,
        userId: "",
        nodes: chainNodes as any,
        createdAt: firstNode.data?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        x: firstNode.position?.x || 0,
        y: firstNode.position?.y || 0,
        chatId: activeChatId,
      };
    }

    const updatedChain: Chain = {
      ...chain,
      userId,
      nodes: chainNodes as any,
      updatedAt: new Date().toISOString(),
      chatId: chain.chatId || activeChatId,
    };

    try {
      const response = await fetch(`/api/chains/${chainId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedChain),
      });

      if (!response.ok) {
        throw new Error(`Failed to save chain: ${response.status}`);
      }

      const savedChain = await response.json();
      const savedChainData = savedChain.chain || updatedChain;
      dispatch(updateChain(savedChainData));
      
      // Return success indicator
      return { success: true, chain: savedChainData };
    } catch (error) {
      console.error("Error saving chain:", error);
      throw error;
    }
  };
