"use client";

import { useState, FormEvent } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import {
  createChildNode,
  startNewChain,
  selectNode,
} from "@/store/canvasSlice";
import { store } from "@/store/store";

export default function QueryBar() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useAppDispatch();
  const selectedNodeId = useAppSelector((state) => state.canvas.selectedNodeId);
  const token = useAppSelector((state) => state.auth.token);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from Gemini");
      }

      const data = await response.json();
      const aiResponse = data.response || "No response received";

      if (selectedNodeId) {
        // Get chainId before creating node to ensure we have it
        const currentState = store.getState();
        const parentNode = currentState.canvas.nodes.find(
          (n) => n.id === selectedNodeId
        );
        const chainId = (parentNode?.data as any)?.chainId;
        
        if (!chainId) {
          console.error("Parent node not found or missing chainId");
          return;
        }

        // Create child node
        dispatch(
          createChildNode({
            parentNodeId: selectedNodeId,
            query: query.trim(),
            response: aiResponse,
          })
        );
        
        // Auto-save chain after state is updated
        setTimeout(async () => {
          try {
            const state = store.getState();
            const currentToken = state.auth.token;
            
            if (!currentToken) return;
            
            const chainNodes = state.canvas.nodes.filter(
              (node: any) => (node.data as any)?.chainId === chainId
            );
            
            if (chainNodes.length === 0) {
              // Retry after another delay if no nodes found
              setTimeout(async () => {
                try {
                  const retryState = store.getState();
                  const retryToken = retryState.auth.token;
                  const retryNodes = retryState.canvas.nodes.filter(
                    (node: any) => (node.data as any)?.chainId === chainId
                  );
                  
                  if (retryNodes.length > 0 && retryToken) {
                    const { saveChainToDB } = await import("@/store/canvasThunks");
                    await dispatch(saveChainToDB(chainId, retryToken) as any);
                    
                    // Reload chains after successful save
                    if ((window as any).reloadChains) {
                      setTimeout(() => {
                        (window as any).reloadChains();
                      }, 500);
                    }
                  }
                } catch (err) {
                  console.error("Error auto-saving chain:", err);
                }
              }, 500);
              return;
            }
            
            const { saveChainToDB } = await import("@/store/canvasThunks");
            await dispatch(saveChainToDB(chainId, currentToken) as any);
            
            // Reload chains after successful save to ensure UI is up to date
            if ((window as any).reloadChains) {
              setTimeout(() => {
                (window as any).reloadChains();
              }, 500);
            }
          } catch (err) {
            console.error("Error auto-saving chain:", err);
          }
        }, 1500);
      } else {
        // Start new chain
        dispatch(
          startNewChain({
            query: query.trim(),
            response: aiResponse,
          })
        );
        // Auto-save new chain after a short delay
        setTimeout(async () => {
          try {
            const state = store.getState();
            const currentToken = state.auth.token;
            const chains = state.canvas.chains;
            const newChainId = chains[chains.length - 1]?.chainId;
            
            if (newChainId && currentToken) {
              const { saveChainToDB } = await import("@/store/canvasThunks");
              await dispatch(saveChainToDB(newChainId, currentToken) as any);
              
              // Reload chains after successful save to ensure UI is up to date
              if ((window as any).reloadChains) {
                setTimeout(() => {
                  (window as any).reloadChains();
                }, 500);
              }
            }
          } catch (err) {
            console.error("Error auto-saving new chain:", err);
          }
        }, 1000);
      }

      setQuery("");
    } catch (error) {
      console.error("Error submitting query:", error);
      alert("Failed to get response. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 sm:bottom-8 left-1/2 transform -translate-x-1/2 z-50 w-full px-4 sm:px-0 max-w-[700px]">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 sm:gap-3 bg-white dark:bg-zinc-900 rounded-full shadow-lg border border-zinc-200 dark:border-zinc-700 px-3 sm:px-4 py-2 sm:py-3 w-full"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            selectedNodeId
              ? "Ask a follow-up question..."
              : "Ask a question to start a new conversation..."
          }
          className="flex-1 bg-transparent border-none outline-none text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 text-xs sm:text-sm"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!query.trim() || isLoading}
          className="px-3 sm:px-4 py-1.5 sm:py-2 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-full text-xs sm:text-sm font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          {isLoading ? "..." : "Send"}
        </button>
      </form>
      {selectedNodeId && (
        <button
          onClick={() => dispatch(selectNode(null))}
          className="mt-2 text-[10px] sm:text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 mx-auto block"
        >
          Click canvas to start new chain
        </button>
      )}
    </div>
  );
}
