"use client";

import { useEffect, useRef, useCallback } from "react";
import Canvas from "@/components/Canvas/Canvas";
import QueryBar from "@/components/QueryBar/QueryBar";
import AuthGuard from "@/components/Auth/AuthGuard";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { loadChainsFromDB } from "@/store/canvasSlice";

export default function Home() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const token = useAppSelector((state) => state.auth.token);
  const userId = useAppSelector((state) => state.auth.userId);
  
  // Prevent multiple loads
  const hasLoadedRef = useRef(false);
  const loadingRef = useRef(false);

  // Reusable function to load chains from API
  const loadChainsFromAPI = useCallback(async (forceReload = false) => {
    if (!isAuthenticated || !token || !userId) {
      return;
    }

    // Skip if already loading
    if (loadingRef.current) {
      console.log("⏸️ Already loading chains, skipping...");
      return;
    }

    // Skip if already loaded and not forcing reload
    if (hasLoadedRef.current && !forceReload) {
      console.log("⏸️ Chains already loaded, skipping...");
      return;
    }

    loadingRef.current = true;
    console.log("📡 Starting to load chains...", { forceReload });
    
    try {
      const response = await fetch("/api/chains", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log("📡 API response status:", response.status);

      if (response.ok) {
        const data = await response.json();
        const chains = data.chains || [];
        console.log("📦 Received chains from API:", chains.length);
        
        // Deduplicate chains by chainId, generate chainId for chains missing it
        const chainMap = new Map();
        
        chains.forEach((chain: any, index: number) => {
          // Generate chainId if missing
          let chainId = chain.chainId;
          
          if (!chainId) {
            // Use _id if available (MongoDB _id), otherwise generate one
            chainId = chain._id ? `chain-${chain._id}` : `chain-generated-${Date.now()}-${index}`;
            console.warn(`⚠️ Chain missing chainId, generated: ${chainId} from _id: ${chain._id}`);
          }
          
          // Use chainId as key for deduplication
          if (!chainMap.has(chainId)) {
            chainMap.set(chainId, {
              ...chain,
              chainId, // Ensure chainId is set
              userId,
            });
          } else {
            console.warn(`⚠️ Duplicate chain with chainId ${chainId} found and skipped in API response`);
          }
        });
        
        const uniqueChains = Array.from(chainMap.values());
        console.log("✅ Dispatching", uniqueChains.length, "unique chains to Redux");
        dispatch(loadChainsFromDB(uniqueChains));
        hasLoadedRef.current = true;
      } else {
        const errorText = await response.text();
        console.error("❌ Failed to load chains:", response.status, errorText);
      }
    } catch (error) {
      console.error("❌ Error loading chains:", error);
    } finally {
      loadingRef.current = false;
    }
  }, [isAuthenticated, token, userId, dispatch]);

  useEffect(() => {
    // Reset load state when user changes
    hasLoadedRef.current = false;
  }, [userId]);

  // Initial load on mount
  useEffect(() => {
    loadChainsFromAPI(false);
  }, [loadChainsFromAPI]);

  // Reload chains when window regains focus (in case data was updated in another tab)
  useEffect(() => {
    const handleFocus = () => {
      console.log("🔄 Window focused, reloading chains...");
      loadChainsFromAPI(true);
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [loadChainsFromAPI]);

  // Expose reload function globally for use after saves
  useEffect(() => {
    (window as any).reloadChains = () => {
      console.log("🔄 Manual reload triggered");
      loadChainsFromAPI(true);
    };
    return () => {
      delete (window as any).reloadChains;
    };
  }, [loadChainsFromAPI]);

  return (
    <AuthGuard>
      <div className="w-full h-screen relative">
        <Canvas />
        <QueryBar />
      </div>
    </AuthGuard>
  );
}
