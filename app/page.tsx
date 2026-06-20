"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import Canvas from "@/components/Canvas/Canvas";
import Sidebar from "@/components/Sidebar/Sidebar";
import ChatPanel from "@/components/ChatPanel/ChatPanel";
import EmptyChatScreen from "@/components/EmptyChatScreen/EmptyChatScreen";
import ViewToggle, { ViewMode } from "@/components/ViewToggle/ViewToggle";
import AuthGuard from "@/components/Auth/AuthGuard";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { loadChatsFromDB, selectChat } from "@/store/canvasSlice";

export default function Home() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const token = useAppSelector((state) => state.auth.token);
  const userId = useAppSelector((state) => state.auth.userId);
  const activeChatId = useAppSelector((state) => state.canvas.selectedChatId);
  // Ephemeral UI preference for how the active conversation is shown.
  const [viewMode, setViewMode] = useState<ViewMode>("both");

  // Prevent multiple loads
  const hasLoadedRef = useRef(false);
  const loadingRef = useRef(false);

  // Reusable function to load chats from the API
  const loadChatsFromAPI = useCallback(
    async (forceReload = false) => {
      if (!isAuthenticated || !token || !userId) {
        return;
      }
      if (loadingRef.current) return;
      if (hasLoadedRef.current && !forceReload) return;

      loadingRef.current = true;
      try {
        const response = await fetch("/api/chats", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          const chats = data.chats || [];
          dispatch(loadChatsFromDB(chats));
          hasLoadedRef.current = true;
        } else {
          const errorText = await response.text();
          console.error("❌ Failed to load chats:", response.status, errorText);
        }
      } catch (error) {
        console.error("❌ Error loading chats:", error);
      } finally {
        loadingRef.current = false;
      }
    },
    [isAuthenticated, token, userId, dispatch]
  );

  useEffect(() => {
    // Reset load state when the user changes
    hasLoadedRef.current = false;
  }, [userId]);

  // Initial load on mount
  useEffect(() => {
    loadChatsFromAPI(false);
  }, [loadChatsFromAPI]);

  // The open conversation is parameterised in the URL (?chat=<chatId>) so it
  // survives a page refresh. On mount, restore the active chat from the URL.
  const restoredFromUrlRef = useRef(false);
  useEffect(() => {
    if (restoredFromUrlRef.current) return;
    restoredFromUrlRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const chatId = params.get("chat");
    if (chatId) {
      dispatch(selectChat(chatId));
    }
  }, [dispatch]);

  // Keep the URL in sync with the active chat (without navigation), so
  // refreshing or sharing the link reopens the same conversation.
  useEffect(() => {
    if (!restoredFromUrlRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const current = params.get("chat");
    if (activeChatId === current) return;

    if (activeChatId) {
      params.set("chat", activeChatId);
    } else {
      params.delete("chat");
    }
    const query = params.toString();
    const newUrl = `${window.location.pathname}${query ? `?${query}` : ""}`;
    window.history.replaceState(null, "", newUrl);
  }, [activeChatId]);

  // Reload chats when window regains focus (data may have changed elsewhere)
  useEffect(() => {
    const handleFocus = () => loadChatsFromAPI(true);
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [loadChatsFromAPI]);

  // Expose a reload function globally for use after saves
  useEffect(() => {
    (window as unknown as { reloadChats: () => void }).reloadChats = () => {
      loadChatsFromAPI(true);
    };
    return () => {
      delete (window as unknown as { reloadChats?: () => void }).reloadChats;
    };
  }, [loadChatsFromAPI]);

  const showCanvas = viewMode === "both" || viewMode === "mindmap";
  const showChat = viewMode === "both" || viewMode === "chat";

  return (
    <AuthGuard>
      <div className="flex h-screen w-full overflow-hidden">
        <Sidebar />
        {activeChatId ? (
          <div className="flex flex-1 min-w-0 flex-col">
            {/* View-mode top bar */}
            <div className="flex items-center justify-center border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2">
              <ViewToggle value={viewMode} onChange={setViewMode} />
            </div>
            {/* Content row: mindmap and/or chat depending on the mode */}
            <div className="flex flex-1 min-h-0 w-full">
              {showCanvas && (
                <main className="relative flex-1 min-w-0">
                  <Canvas />
                </main>
              )}
              {showChat &&
                (viewMode === "chat" ? <ChatPanel expanded /> : <ChatPanel />)}
            </div>
          </div>
        ) : (
          <main className="relative flex-1 min-w-0">
            <EmptyChatScreen />
          </main>
        )}
      </div>
    </AuthGuard>
  );
}
