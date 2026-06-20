"use client";

import { useState, useMemo, useRef, useEffect, FormEvent } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import {
  createChildNode,
  startNewChain,
  selectNode,
} from "@/store/canvasSlice";
import { addChat } from "@/store/chatSlice";
import { store } from "@/store/store";
import { Node, Edge } from "reactflow";
import { QueryNodeData } from "@/types/node";
import MarkdownRenderer from "@/components/MarkdownRenderer";

// Walk from the selected node up to its chain root via incoming edges,
// producing the linear conversation path (root → selected).
function buildThread(
  selectedId: string | null,
  nodes: Node[],
  edges: Edge[]
): Node[] {
  if (!selectedId) return [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const path: Node[] = [];
  const visited = new Set<string>();
  let cur: string | null = selectedId;

  while (cur && !visited.has(cur)) {
    visited.add(cur);
    const node = byId.get(cur);
    if (!node) break;
    path.unshift(node);
    const parentEdge = edges.find((e) => e.target === cur);
    cur = parentEdge ? parentEdge.source : null;
  }

  return path;
}

function truncateWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text;
  return words.slice(0, maxWords).join(" ") + "...";
}

interface ChatPanelProps {
  // "docked" = fixed-width right rail (split view);
  // "full" = centered full-width thread (ChatGPT-style chat-only view).
  variant?: "docked" | "full";
}

export default function ChatPanel({ variant = "docked" }: ChatPanelProps) {
  const isFull = variant === "full";
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dispatch = useAppDispatch();

  const selectedNodeId = useAppSelector((state) => state.canvas.selectedNodeId);
  const nodes = useAppSelector((state) => state.canvas.nodes);
  const edges = useAppSelector((state) => state.canvas.edges);
  const chains = useAppSelector((state) => state.canvas.chains);
  const chats = useAppSelector((state) => state.chat.chats);
  const activeChatId = useAppSelector((state) => state.chat.activeChatId);
  const token = useAppSelector((state) => state.auth.token);

  const scrollRef = useRef<HTMLDivElement>(null);

  const thread = useMemo(
    () => buildThread(selectedNodeId, nodes, edges),
    [selectedNodeId, nodes, edges]
  );

  // Header title: prefer the active chat's title, otherwise the selected
  // node's chain title, otherwise a sensible default.
  const headerTitle = useMemo(() => {
    const activeChat = chats.find((c) => c.chatId === activeChatId);
    if (activeChat) return activeChat.title;
    if (selectedNodeId) {
      const node = nodes.find((n) => n.id === selectedNodeId);
      const chainId = (node?.data as QueryNodeData)?.chainId;
      const chain = chains.find((c) => c.chainId === chainId);
      if (chain?.title) return chain.title;
    }
    return "New Chat";
  }, [chats, activeChatId, selectedNodeId, nodes, chains]);

  // Auto-scroll to the latest message when the thread changes.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [thread.length, isLoading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    setError(null);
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
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.error || "Failed to get a response. Please try again."
        );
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

        // Create child node (branches off the selected parent)
        dispatch(
          createChildNode({
            parentNodeId: selectedNodeId,
            query: query.trim(),
            response: aiResponse,
          })
        );

        // Select the freshly created node so the thread follows the new branch
        // and the canvas keeps it on-screen (selected nodes are always rendered).
        const afterCreate = store.getState();
        const newChildNode = afterCreate.canvas.nodes
          .filter((n: any) => (n.data as any)?.chainId === chainId)
          .reduce(
            (latest: any, n: any) =>
              !latest ||
              new Date((n.data as any)?.createdAt || 0).getTime() >
                new Date((latest.data as any)?.createdAt || 0).getTime()
                ? n
                : latest,
            null
          );
        if (newChildNode?.id) {
          dispatch(selectNode(newChildNode.id));
        }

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
                    const { saveChainToDB } = await import(
                      "@/store/canvasThunks"
                    );
                    await dispatch(saveChainToDB(chainId, retryToken) as any);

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
        // Start new chain. Ensure there's an active chat to attach it to.
        let chatId = activeChatId;
        if (!chatId) {
          const now = new Date().toISOString();
          chatId = `chat-${Date.now()}`;
          const title = truncateWords(query.trim(), 6);
          dispatch(
            addChat({
              chatId,
              userId: "",
              title,
              createdAt: now,
              updatedAt: now,
            })
          );
          // Persist the new chat (fire-and-forget; failure is non-fatal here).
          fetch("/api/chats", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ chatId, title }),
          }).catch((err) => console.error("Error creating chat:", err));
        }

        dispatch(
          startNewChain({
            query: query.trim(),
            response: aiResponse,
            chatId,
            title: truncateWords(query.trim(), 6),
          })
        );

        // Immediately select the new chain's first node so it shows in the
        // thread, stays rendered on the canvas, and the view recenters onto it
        // (selected nodes are always included even when off the initial
        // viewport). The next prompt then branches from it.
        const afterStart = store.getState();
        const justAdded =
          afterStart.canvas.chains[afterStart.canvas.chains.length - 1];
        const firstNodeId = justAdded?.nodes?.[0]?.id;
        if (firstNodeId) {
          dispatch(selectNode(firstNodeId));
        }

        // Auto-save new chain after a short delay
        setTimeout(async () => {
          try {
            const state = store.getState();
            const currentToken = state.auth.token;
            const stateChains = state.canvas.chains;
            const newChain = stateChains[stateChains.length - 1];
            const newChainId = newChain?.chainId;

            if (newChainId && currentToken) {
              const { saveChainToDB } = await import("@/store/canvasThunks");
              await dispatch(saveChainToDB(newChainId, currentToken) as any);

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
    } catch (err) {
      console.error("Error submitting query:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to get response. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Width container for the "full" (ChatGPT-style) variant: center content and
  // cap the line length; in docked mode it spans the fixed-width rail.
  const innerWidth = isFull ? "max-w-3xl mx-auto w-full" : "w-full";

  return (
    <aside
      className={
        isFull
          ? "flex-1 min-w-0 h-full flex flex-col bg-white dark:bg-zinc-900"
          : "w-[380px] shrink-0 h-full flex flex-col border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
      }
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <div className={innerWidth}>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {headerTitle}
          </h2>
        </div>
      </div>

      {/* Thread */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
        <div className={`${innerWidth} space-y-4`}>
        {thread.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <p className="text-base font-medium text-zinc-900 dark:text-zinc-100 mb-1">
              Start a conversation
            </p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Type a prompt below to begin a new chain, or select a node to
              continue one.
            </p>
          </div>
        ) : (
          thread.map((node) => {
            const d = node.data as QueryNodeData;
            return (
              <div key={node.id} className="space-y-3">
                {/* User bubble */}
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 text-sm">
                    {d.query}
                  </div>
                </div>
                {/* Assistant bubble */}
                <div className="flex justify-start">
                  <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 px-4 py-2 text-sm overflow-x-auto">
                    <MarkdownRenderer content={d.response} />
                  </div>
                </div>
              </div>
            );
          })
        )}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="shrink-0 px-3 pt-2">
          <div className={innerWidth}>
            <div className="flex items-start gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
              <span className="flex-1">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="shrink-0 hover:opacity-70"
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-3"
      >
        <div className={`${innerWidth} flex items-end gap-2 bg-zinc-100 dark:bg-zinc-800 rounded-2xl px-3 py-2`}>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e as unknown as FormEvent);
              }
            }}
            rows={1}
            placeholder={
              selectedNodeId
                ? "Ask a follow-up..."
                : "Ask anything to start a new chain..."
            }
            className="flex-1 bg-transparent border-none outline-none resize-none text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 max-h-32"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!query.trim() || isLoading}
            className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
            aria-label="Send"
          >
            {isLoading ? (
              <span className="text-xs">...</span>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 19V5M12 5L6 11M12 5L18 11"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
        {selectedNodeId && (
          <div className={innerWidth}>
            <button
              type="button"
              onClick={() => dispatch(selectNode(null))}
              className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 mx-auto block"
            >
              Deselect to start a new chain
            </button>
          </div>
        )}
      </form>
    </aside>
  );
}
