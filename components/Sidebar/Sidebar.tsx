"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import {
  addChat,
  setActiveChat,
  renameChat,
  removeChat,
} from "@/store/chatSlice";
import { deselectNode, selectNode } from "@/store/canvasSlice";
import { clearAuth } from "@/store/authSlice";
import { filterByActiveChat } from "@/store/selectors";
import { Chat } from "@/types/chat";

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

function getInitials(email: string | null): string {
  if (!email) return "U";
  const parts = email.split("@")[0];
  if (parts.length >= 2) return parts.substring(0, 2).toUpperCase();
  return parts.charAt(0).toUpperCase();
}

export default function Sidebar() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const chats = useAppSelector((state) => state.chat.chats);
  const activeChatId = useAppSelector((state) => state.chat.activeChatId);
  const allChains = useAppSelector((state) => state.canvas.chains);
  const allNodes = useAppSelector((state) => state.canvas.nodes);
  const allEdges = useAppSelector((state) => state.canvas.edges);
  const email = useAppSelector((state) => state.auth.email);
  const token = useAppSelector((state) => state.auth.token);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // Group chats into recent ("Chats") vs "Older", each newest-first.
  const { recent, older } = useMemo(() => {
    const now = Date.now();
    const sorted = [...chats].sort(
      (a, b) =>
        new Date(b.updatedAt || 0).getTime() -
        new Date(a.updatedAt || 0).getTime()
    );
    return {
      recent: sorted.filter(
        (c) => now - new Date(c.updatedAt || 0).getTime() < SEVEN_DAYS
      ),
      older: sorted.filter(
        (c) => now - new Date(c.updatedAt || 0).getTime() >= SEVEN_DAYS
      ),
    };
  }, [chats]);

  const handleNewChat = () => {
    const now = new Date().toISOString();
    const chatId = `chat-${Date.now()}`;
    dispatch(
      addChat({ chatId, userId: "", title: "New Chat", createdAt: now, updatedAt: now })
    );
    dispatch(deselectNode());
    fetch("/api/chats", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ chatId, title: "New Chat" }),
    }).catch((err) => console.error("Error creating chat:", err));
  };

  const handleSelectChat = (chatId: string) => {
    if (editingId) return;
    dispatch(setActiveChat(chatId));

    // Show that chat's conversation in the chat panel by selecting one of its
    // nodes. Pick a leaf (a node with no outgoing edge) belonging to the most
    // recently updated chain, falling back to the most recently created node —
    // so the thread renders the chat's latest conversation, not an empty panel.
    const { nodes: chatNodes, edges: chatEdges } = filterByActiveChat(
      allNodes,
      allEdges,
      allChains,
      chatId
    );

    if (chatNodes.length === 0) {
      // Empty chat → nothing to show; ready to start a new chain.
      dispatch(deselectNode());
      return;
    }

    const hasOutgoing = new Set(chatEdges.map((e) => e.source));
    const leaves = chatNodes.filter((n) => !hasOutgoing.has(n.id));
    const candidates = leaves.length > 0 ? leaves : chatNodes;

    const latest = candidates.reduce((best: typeof candidates[number] | null, n) => {
      const t = new Date((n.data as any)?.createdAt || 0).getTime();
      const bestT = best
        ? new Date((best.data as any)?.createdAt || 0).getTime()
        : -1;
      return t > bestT ? n : best;
    }, null);

    if (latest?.id) {
      dispatch(selectNode(latest.id));
    } else {
      dispatch(deselectNode());
    }
  };

  const startRename = (chat: Chat) => {
    setEditingId(chat.chatId);
    setEditValue(chat.title);
  };

  const commitRename = (chatId: string) => {
    const title = editValue.trim();
    setEditingId(null);
    if (!title) return;
    dispatch(renameChat({ chatId, title }));
    fetch(`/api/chats/${chatId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title }),
    }).catch((err) => console.error("Error renaming chat:", err));
  };

  const handleDelete = (chatId: string) => {
    dispatch(removeChat(chatId));
    fetch(`/api/chats/${chatId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }).catch((err) => console.error("Error deleting chat:", err));
  };

  const handleLogout = () => {
    dispatch(clearAuth());
    router.push("/login");
  };

  const renderChatRow = (chat: Chat) => {
    const isActive = chat.chatId === activeChatId;
    const isEditing = editingId === chat.chatId;
    return (
      <div
        key={chat.chatId}
        onClick={() => handleSelectChat(chat.chatId)}
        className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm ${
          isActive
            ? "bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          className="shrink-0 opacity-70"
        >
          <path
            d="M4 5a1 1 0 011-1h14a1 1 0 011 1v9a1 1 0 01-1 1H8l-4 4V5z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
        {isEditing ? (
          <input
            autoFocus
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onBlur={() => commitRename(chat.chatId)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename(chat.chatId);
              if (e.key === "Escape") setEditingId(null);
            }}
            className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-600 rounded px-1 py-0.5 text-sm outline-none text-zinc-900 dark:text-zinc-100"
          />
        ) : (
          <span className="flex-1 truncate">{chat.title}</span>
        )}
        {!isEditing && (
          <span className="hidden group-hover:flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                startRename(chat);
              }}
              className="p-1 hover:text-zinc-900 dark:hover:text-zinc-100"
              aria-label="Rename chat"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 20h4l10-10-4-4L4 16v4zM14 6l4 4"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(chat.chatId);
              }}
              className="p-1 hover:text-red-500"
              aria-label="Delete chat"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 7h12M9 7V5h6v2m-7 0l1 12h6l1-12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </span>
        )}
      </div>
    );
  };

  return (
    <aside className="w-[260px] shrink-0 h-full flex flex-col border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
      {/* Logo */}
      <div className="px-4 py-4 shrink-0">
        <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          mind<span className="text-zinc-500">Hub</span>
        </span>
      </div>

      {/* New Chat */}
      <div className="px-3 shrink-0">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 5v14M5 12h14"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          New Chat
        </button>
      </div>

      {/* Search (placeholder) */}
      <div className="px-3 mt-1 shrink-0">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 cursor-default">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
            <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span className="flex-1">Search</span>
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800">
            Ctrl K
          </kbd>
        </div>
      </div>

      {/* Nav placeholders */}
      <nav className="px-3 mt-1 shrink-0 space-y-0.5">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-400 dark:text-zinc-500 cursor-default">
          <span className="flex-1">Articles</span>
          <span className="text-[10px] font-medium tracking-wide">SOON</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-400 dark:text-zinc-500 cursor-default">
          <span className="flex-1">Agents</span>
          <span className="text-[10px] font-medium tracking-wide">SOON</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 cursor-default">
          <span className="flex-1">Prompts</span>
        </div>
      </nav>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto px-3 mt-3 min-h-0">
        {recent.length > 0 && (
          <>
            <p className="px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Chats
            </p>
            <div className="space-y-0.5">{recent.map(renderChatRow)}</div>
          </>
        )}
        {older.length > 0 && (
          <>
            <p className="px-3 py-1 mt-3 text-[11px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Older
            </p>
            <div className="space-y-0.5">{older.map(renderChatRow)}</div>
          </>
        )}
        {chats.length === 0 && (
          <p className="px-3 py-2 text-xs text-zinc-400 dark:text-zinc-500">
            No chats yet. Click “New Chat” to begin.
          </p>
        )}
      </div>

      {/* Footer: user + upgrade */}
      <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 shrink-0">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
              {getInitials(email)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {email || "User"}
            </p>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">Free</p>
          </div>
          <button
            className="text-xs px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-default"
            type="button"
          >
            Upgrade
          </button>
        </div>
        <button
          onClick={handleLogout}
          className="mt-2 w-full text-left px-2 py-1.5 text-xs text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
