"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import Canvas from "@/components/Canvas/Canvas";
import Sidebar from "@/components/Sidebar/Sidebar";
import ChatPanel from "@/components/ChatPanel/ChatPanel";
import ViewToggle, { ViewMode } from "@/components/ViewToggle/ViewToggle";
import AuthGuard from "@/components/Auth/AuthGuard";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { loadChainsFromDB } from "@/store/canvasSlice";
import { setChats } from "@/store/chatSlice";

export default function Home() {
  const dispatch = useAppDispatch();
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const token = useAppSelector((state) => state.auth.token);
  const userId = useAppSelector((state) => state.auth.userId);

  // Prevent multiple loads
  const hasLoadedRef = useRef(false);
  const loadingRef = useRef(false);

  // Reusable function to load chats + chains from the API.
  // Order matters: GET /api/chats runs the legacy-chain migration backfill,
  // so chains come back stamped with a chatId on the subsequent fetch.
  const loadDataFromAPI = useCallback(
    async (forceReload = false) => {
      if (!isAuthenticated || !token || !userId) {
        return;
      }

      // Skip if already loading
      if (loadingRef.current) {
        console.log("⏸️ Already loading, skipping...");
        return;
      }

      // Skip if already loaded and not forcing reload
      if (hasLoadedRef.current && !forceReload) {
        console.log("⏸️ Data already loaded, skipping...");
        return;
      }

      loadingRef.current = true;
      console.log("📡 Starting to load chats + chains...", { forceReload });

      try {
        // 1) Chats first (also migrates orphan chains into the Default chat)
        const chatsResponse = await fetch("/api/chats", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (chatsResponse.ok) {
          const chatsData = await chatsResponse.json();
          const chats = chatsData.chats || [];
          console.log("📦 Received chats from API:", chats.length);
          dispatch(setChats(chats));
        } else {
          console.error("❌ Failed to load chats:", chatsResponse.status);
        }

        // 2) Chains (now carry chatId after migration)
        const response = await fetch("/api/chains", {
          headers: { Authorization: `Bearer ${token}` },
        });

        console.log("📡 Chains API response status:", response.status);

        if (response.ok) {
          const data = await response.json();
          const chains = data.chains || [];
          console.log("📦 Received chains from API:", chains.length);

          // Deduplicate chains by chainId, generate chainId for chains missing it
          const chainMap = new Map();

          chains.forEach((chain: any, index: number) => {
            let chainId = chain.chainId;

            if (!chainId) {
              chainId = chain._id
                ? `chain-${chain._id}`
                : `chain-generated-${Date.now()}-${index}`;
              console.warn(
                `⚠️ Chain missing chainId, generated: ${chainId} from _id: ${chain._id}`
              );
            }

            if (!chainMap.has(chainId)) {
              chainMap.set(chainId, {
                ...chain,
                chainId,
                userId,
              });
            } else {
              console.warn(
                `⚠️ Duplicate chain with chainId ${chainId} found and skipped in API response`
              );
            }
          });

          const uniqueChains = Array.from(chainMap.values());
          console.log(
            "✅ Dispatching",
            uniqueChains.length,
            "unique chains to Redux"
          );
          dispatch(loadChainsFromDB(uniqueChains));
          hasLoadedRef.current = true;
        } else {
          const errorText = await response.text();
          console.error(
            "❌ Failed to load chains:",
            response.status,
            errorText
          );
        }
      } catch (error) {
        console.error("❌ Error loading data:", error);
      } finally {
        loadingRef.current = false;
      }
    },
    [isAuthenticated, token, userId, dispatch]
  );

  useEffect(() => {
    // Reset load state when user changes
    hasLoadedRef.current = false;
  }, [userId]);

  // Initial load on mount
  useEffect(() => {
    loadDataFromAPI(false);
  }, [loadDataFromAPI]);

  // Reload when window regains focus (in case data was updated in another tab)
  useEffect(() => {
    const handleFocus = () => {
      console.log("🔄 Window focused, reloading data...");
      loadDataFromAPI(true);
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [loadDataFromAPI]);

  // Expose reload function globally for use after saves
  useEffect(() => {
    (window as any).reloadChains = () => {
      console.log("🔄 Manual reload triggered");
      loadDataFromAPI(true);
    };
    return () => {
      delete (window as any).reloadChains;
    };
  }, [loadDataFromAPI]);

  const showGraph = viewMode === "split" || viewMode === "graph";
  const showChat = viewMode === "split" || viewMode === "chat";

  return (
    <AuthGuard>
      <div className="flex h-screen w-full overflow-hidden bg-zinc-50 dark:bg-zinc-950">
        <Sidebar />
        {/* min-w-0 is required so ReactFlow's wide content doesn't blow out
            the flex item and squash the side panels. */}
        <main className="flex-1 relative min-w-0 flex flex-col">
          <div className="absolute top-3 right-3 z-50">
            <ViewToggle mode={viewMode} onChange={setViewMode} />
          </div>
          {showGraph ? (
            <div className="flex-1 min-h-0 relative">
              <Canvas />
            </div>
          ) : (
            // Chat-only (ChatGPT style): the thread fills the main screen.
            <ChatPanel variant="full" />
          )}
        </main>
        {/* Split view keeps the chat docked on the right. */}
        {viewMode === "split" && showChat && <ChatPanel />}
      </div>
    </AuthGuard>
  );
}
