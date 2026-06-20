"use client";

import { useState, useCallback } from "react";
import { useAppDispatch } from "@/store/hooks";
import {
  startNewChat,
  appendToChain,
  branchFromNode,
} from "@/store/canvasSlice";
import { store } from "@/store/store";

/**
 * Shared prompt-submission logic. Decides between three actions:
 *  1. No active chat     -> startNewChat (begin a new conversation)
 *  2. A node is selected -> appendToChain (keep chaining onto that node)
 *  3. Nothing selected   -> branchFromNode (start a new branch/row)
 *
 * After the dispatch it auto-saves the whole chat to the DB and refreshes the
 * chat list.
 */
export function useSubmitPrompt() {
  const dispatch = useAppDispatch();
  const [isLoading, setIsLoading] = useState(false);

  const submitPrompt = useCallback(
    async (rawQuery: string): Promise<boolean> => {
      const query = rawQuery.trim();
      if (!query || isLoading) return false;

      setIsLoading(true);
      try {
        const token = store.getState().auth.token;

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

        const { selectedChatId, selectedNodeId, chats } =
          store.getState().canvas;

        const chat = chats.find((c) => c.chatId === selectedChatId);

        if (!selectedChatId || !chat) {
          // Case 1: brand new conversation
          dispatch(startNewChat({ query, response: aiResponse }));
        } else if (selectedNodeId) {
          // Case 2: keep chaining onto the selected node's chain.
          const owningChain = chat.chains.find((c) =>
            c.nodes.some((n) => n.id === selectedNodeId)
          );
          if (owningChain) {
            dispatch(
              appendToChain({
                chainId: owningChain.chainId,
                parentNodeId: selectedNodeId,
                query,
                response: aiResponse,
              })
            );
          } else {
            // Selected node not found in this chat (stale) -> new branch.
            dispatch(branchFromNode({ query, response: aiResponse }));
          }
        } else {
          // Case 3: nothing selected -> start a fresh branch/row in the chat.
          dispatch(branchFromNode({ query, response: aiResponse }));
        }

        // Auto-save the (now-current) active chat.
        const activeChatId = store.getState().canvas.selectedChatId;
        if (activeChatId) {
          autoSaveChat(dispatch, activeChatId, 600);
        }

        return true;
      } catch (error) {
        console.error("Error submitting query:", error);
        if (typeof window !== "undefined") {
          alert("Failed to get response. Please try again.");
        }
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [dispatch, isLoading]
  );

  return { submitPrompt, isLoading };
}

/** Persist a chat after state settles, then refresh the chat list. */
function autoSaveChat(
  dispatch: ReturnType<typeof useAppDispatch>,
  chatId: string,
  delay: number
) {
  setTimeout(async () => {
    try {
      const token = store.getState().auth.token;
      if (!token) return;
      const { saveChatToDB } = await import("@/store/canvasThunks");
      await dispatch(saveChatToDB(chatId, token) as never);

      if ((window as unknown as { reloadChats?: () => void }).reloadChats) {
        setTimeout(() => {
          (window as unknown as { reloadChats: () => void }).reloadChats();
        }, 500);
      }
    } catch (err) {
      console.error("Error auto-saving chat:", err);
    }
  }, delay);
}
