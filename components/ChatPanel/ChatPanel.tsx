"use client";

import { useEffect, useRef, useState, FormEvent, useMemo } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { selectActiveChainNodes, selectNode } from "@/store/canvasSlice";
import { useSubmitPrompt } from "@/hooks/useSubmitPrompt";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import type { QueryNodeData } from "@/types/node";

interface ChatPanelProps {
  /**
   * When true, render as a full-width centered conversation (the dedicated
   * "Chat" view) instead of the narrow 250px side panel.
   */
  expanded?: boolean;
}

/**
 * ChatGPT-style panel for the active conversation. Shows the prompt/response
 * thread and hosts the follow-up prompt input. Renders either as a narrow side
 * panel (default) or a full-width centered view (`expanded`).
 */
export default function ChatPanel({ expanded = false }: ChatPanelProps) {
  const dispatch = useAppDispatch();
  const activeNodes = useAppSelector(selectActiveChainNodes);
  const selectedNodeId = useAppSelector((state) => state.canvas.selectedNodeId);
  const { submitPrompt, isLoading } = useSubmitPrompt();
  const [input, setInput] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);

  // Build the message list (user + assistant per node), in chat order.
  const messages = useMemo(() => activeNodes, [activeNodes]);

  // Auto-scroll to the bottom as new messages arrive.
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages.length, isLoading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const value = input;
    const ok = await submitPrompt(value);
    if (ok) setInput("");
  };

  // Center the content column in expanded ("Chat") mode; fill the narrow panel otherwise.
  const innerWidth = expanded ? "mx-auto w-full max-w-[760px]" : "w-full";
  const bubbleText = expanded ? "text-sm" : "text-xs";

  return (
    <div
      className={`flex h-full min-h-0 flex-col bg-white dark:bg-zinc-950 ${
        expanded
          ? "w-full"
          : "w-[250px] shrink-0 border-l border-zinc-200 dark:border-zinc-800"
      }`}
    >
      {/* Header (side-panel only; expanded mode uses the page top bar) */}
      {!expanded && (
        <div className="border-b border-zinc-200 dark:border-zinc-800 px-3 py-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Chat
          </h2>
        </div>
      )}

      {/* Thread */}
      <div ref={threadRef} className="flex-1 overflow-y-auto px-3 py-3">
        <div className={`${innerWidth} space-y-3`}>
        {messages.length === 0 ? (
          <p className="text-center text-xs text-zinc-500 dark:text-zinc-400 mt-6">
            Send a message to begin.
          </p>
        ) : (
          messages.map((node) => {
            const data = node.data as QueryNodeData;
            const isHighlighted = node.id === selectedNodeId;
            return (
              <div
                key={node.id}
                onClick={() => dispatch(selectNode(node.id))}
                className={`space-y-2 rounded-lg p-1 cursor-pointer ${
                  isHighlighted ? "ring-1 ring-blue-400 dark:ring-blue-500" : ""
                }`}
              >
                {/* User bubble */}
                <div className="flex justify-end">
                  <div className={`max-w-[85%] rounded-2xl rounded-br-sm bg-zinc-900 dark:bg-zinc-100 px-3 py-2 ${bubbleText} text-white dark:text-zinc-900 whitespace-pre-wrap break-words`}>
                    {data.query}
                  </div>
                </div>
                {/* Assistant bubble */}
                <div className="flex justify-start">
                  <div className={`max-w-[90%] rounded-2xl rounded-bl-sm bg-zinc-100 dark:bg-zinc-800 px-3 py-2 ${bubbleText} text-zinc-900 dark:text-zinc-100 break-words`}>
                    <MarkdownRenderer content={data.response} />
                  </div>
                </div>
              </div>
            );
          })
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-zinc-100 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">
              Thinking…
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-2"
      >
        <div className={`${innerWidth} flex items-end gap-2 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5`}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e as unknown as FormEvent);
              }
            }}
            rows={1}
            placeholder={
              selectedNodeId
                ? "Continue this thread…"
                : "Start a new branch…"
            }
            disabled={isLoading}
            className="flex-1 resize-none bg-transparent text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 outline-none max-h-24"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="shrink-0 rounded-full bg-zinc-900 dark:bg-zinc-100 px-3 py-1 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "…" : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}
