"use client";

import { useState, FormEvent } from "react";
import { useSubmitPrompt } from "@/hooks/useSubmitPrompt";

/**
 * Centered ChatGPT-style empty state shown in the main area when no
 * conversation is active. Submitting the first prompt starts a new chain,
 * which becomes active and swaps the main area over to the mindmap.
 */
export default function EmptyChatScreen() {
  const { submitPrompt, isLoading } = useSubmitPrompt();
  const [input, setInput] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await submitPrompt(input);
    if (ok) setInput("");
  };

  return (
    <div className="flex h-full w-full items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <div className="w-full max-w-[640px] text-center">
        <h1 className="mb-2 text-2xl sm:text-3xl font-semibold text-zinc-900 dark:text-zinc-100">
          What&apos;s on your mind?
        </h1>
        <p className="mb-8 text-sm text-zinc-500 dark:text-zinc-400">
          Ask anything to start a new conversation. Your chat becomes a mindmap
          you can explore.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="flex items-end gap-2 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 shadow-sm">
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
              autoFocus
              placeholder="Ask a question to start a new conversation…"
              disabled={isLoading}
              className="flex-1 resize-none bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 outline-none max-h-40 py-1"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="shrink-0 rounded-full bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? "…" : "Send"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
