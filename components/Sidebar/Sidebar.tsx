"use client";

import { useMemo, useState } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { selectChat, renameChat } from "@/store/canvasSlice";
import { store } from "@/store/store";
import UserMenu from "@/components/UserMenu/UserMenu";

/** Compact relative-time label (e.g. "5m ago"). */
function relativeTime(dateString: string): string {
  const date = new Date(dateString);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  const m = Math.floor(diff / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return date.toLocaleDateString();
}

export default function Sidebar() {
  const dispatch = useAppDispatch();
  const chats = useAppSelector((state) => state.canvas.chats);
  const activeChatId = useAppSelector((state) => state.canvas.selectedChatId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  // Most recently updated conversations first.
  const sortedChats = useMemo(() => {
    return [...chats].sort((a, b) => {
      const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });
  }, [chats]);

  const handleNewChat = () => {
    dispatch(selectChat(null));
  };

  const startEdit = (chatId: string, currentTitle: string) => {
    setEditingId(chatId);
    setDraftTitle(currentTitle);
  };

  const commitEdit = (chatId: string) => {
    const title = draftTitle.trim();
    if (title) {
      dispatch(renameChat({ chatId, title }));
      // Persist the rename.
      const token = store.getState().auth.token;
      if (token) {
        import("@/store/canvasThunks").then(({ saveChatToDB }) => {
          dispatch(saveChatToDB(chatId, token) as never);
        });
      }
    }
    setEditingId(null);
  };

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
      {/* Header / New Chat */}
      <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
        <button
          onClick={handleNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
        >
          <span className="text-base leading-none">+</span>
          New Chat
        </button>
      </div>

      {/* Chat list */}
      <nav className="flex-1 overflow-y-auto p-2">
        {sortedChats.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No conversations yet.
          </p>
        ) : (
          <ul className="space-y-1">
            {sortedChats.map((chat) => {
              const isActive = chat.chatId === activeChatId;
              const isEditing = chat.chatId === editingId;
              return (
                <li key={chat.chatId} className="group relative">
                  {isEditing ? (
                    <input
                      autoFocus
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={() => commitEdit(chat.chatId)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitEdit(chat.chatId);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
                    />
                  ) : (
                    <button
                      onClick={() => dispatch(selectChat(chat.chatId))}
                      onDoubleClick={() => startEdit(chat.chatId, chat.title)}
                      className={`w-full rounded-lg px-3 py-2 pr-8 text-left transition-colors ${
                        isActive
                          ? "bg-zinc-200 dark:bg-zinc-800"
                          : "hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <span className="block truncate text-sm text-zinc-900 dark:text-zinc-100">
                        {chat.title || "New conversation"}
                      </span>
                      <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                        {relativeTime(chat.updatedAt || chat.createdAt)}
                      </span>
                    </button>
                  )}
                  {!isEditing && (
                    <button
                      onClick={() => startEdit(chat.chatId, chat.title)}
                      aria-label="Rename chat"
                      title="Rename"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 opacity-0 group-hover:opacity-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-700 dark:hover:text-zinc-200 transition-opacity"
                    >
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {/* Footer / user menu */}
      <div className="flex items-center gap-2 border-t border-zinc-200 dark:border-zinc-800 p-3">
        <UserMenu className="relative" menuPosition="top" />
        <span className="text-xs text-zinc-500 dark:text-zinc-400">Account</span>
      </div>
    </aside>
  );
}
