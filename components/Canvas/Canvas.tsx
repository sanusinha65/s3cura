"use client";

import { useCallback, useMemo, useState, useEffect, useRef } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Connection,
  NodeTypes,
  Viewport,
  ReactFlowInstance,
} from "reactflow";
import "reactflow/dist/style.css";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import {
  setNodes,
  setEdges,
  onConnect,
  selectNode,
  deselectNode,
} from "@/store/canvasSlice";
import QueryNode from "../Nodes/QueryNode";
import Timeline from "../Timeline/Timeline";
import PerformanceMonitor from "../Debug/PerformanceMonitor";
import { filterByActiveChat } from "@/store/selectors";

const nodeTypes: NodeTypes = {
  queryNode: QueryNode,
};

// Buffer zone for loading nodes (in pixels)
// Reduced from 500 to 200 for better performance with many nodes
const VIEWPORT_BUFFER = 200;

export default function Canvas() {
  const dispatch = useAppDispatch();
  const rawNodes = useAppSelector((state) => state.canvas.nodes);
  const rawEdges = useAppSelector((state) => state.canvas.edges);
  const selectedNodeId = useAppSelector((state) => state.canvas.selectedNodeId);
  const allChains = useAppSelector((state) => state.canvas.chains);
  const activeChatId = useAppSelector((state) => state.chat.activeChatId);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const [shouldFitView, setShouldFitView] = useState(false);

  // Container-relative size so viewport/lazy-load math is correct inside the
  // middle flex panel (was previously based on window.innerWidth/Height).
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1920, h: 1080 });

  // Restrict what the canvas renders to the active chat's chains.
  const { nodes: allNodes, edges: allEdges } = useMemo(
    () => filterByActiveChat(rawNodes, rawEdges, allChains, activeChatId),
    [rawNodes, rawEdges, allChains, activeChatId]
  );
  // Chains belonging to the active chat (drives empty-state messaging).
  const chains = useMemo(
    () =>
      activeChatId
        ? allChains.filter(
            (c) => (c.chatId ?? "chat-default") === activeChatId
          )
        : [],
    [allChains, activeChatId]
  );

  // Measure the container and keep size in sync via ResizeObserver.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ w: rect.width, h: rect.height });
      }
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Imperative recenter: ReactFlow's `fitView` prop only reliably applies on
  // init, so for post-mount recentering we call the instance's fitView().
  const rfInstanceRef = useRef<ReactFlowInstance | null>(null);
  const recenter = useCallback(() => {
    // Defer so React Flow has the latest nodes measured before fitting.
    requestAnimationFrame(() => {
      rfInstanceRef.current?.fitView({
        padding: 0.1,
        maxZoom: 1.5,
        duration: 300,
      });
    });
  }, []);

  // Recenter the view whenever the active chat changes.
  useEffect(() => {
    if (activeChatId) {
      recenter();
    }
  }, [activeChatId, recenter]);

  // Recenter when the active chat's node count grows (e.g. a new chain was
  // started, or a child branch was added) so freshly created nodes — which are
  // positioned below the existing graph — are brought into view.
  const prevNodeCountRef = useRef(0);
  useEffect(() => {
    if (allNodes.length > prevNodeCountRef.current) {
      recenter();
    }
    prevNodeCountRef.current = allNodes.length;
  }, [allNodes.length, recenter]);

  // Detect dark mode and listen for changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    
    // Set initial value asynchronously to avoid synchronous setState warning
    const timeoutId = setTimeout(() => {
      setIsDarkMode(mediaQuery.matches);
    }, 0);
    
    const handleChange = (e: MediaQueryListEvent) => {
      setIsDarkMode(e.matches);
    };
    
    mediaQuery.addEventListener("change", handleChange);
    return () => {
      clearTimeout(timeoutId);
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  // Track when initial load has completed
  // Only show "No nodes loaded" message after we've given time for initial load
  useEffect(() => {
    // Only start tracking if user is authenticated (meaning we should be loading data)
    if (!isAuthenticated) {
      return;
    }

    // Use setTimeout to make setState asynchronous and avoid cascading renders
    let timer: NodeJS.Timeout;

    // If nodes appear, mark as loaded asynchronously
    if (allNodes.length > 0) {
      timer = setTimeout(() => {
        setHasInitiallyLoaded(true);
        // Trigger fitView on first node load
        setShouldFitView(true);
      }, 0);
      return () => clearTimeout(timer);
    }

    // Otherwise, wait a reasonable time for API call to complete
    // This prevents the message from flashing during initial load
    timer = setTimeout(() => {
      setHasInitiallyLoaded(true);
    }, 2000); // 2 seconds should be enough for API calls to complete

    return () => clearTimeout(timer);
  }, [allNodes.length, isAuthenticated]);

  // Viewport-based lazy loading: only render nodes visible (or nearly visible) in viewport
  const visibleNodes = useMemo(() => {
    if (allNodes.length === 0) {
      return [];
    }

    const zoom = viewport.zoom;
    const x = viewport.x;
    const y = viewport.y;

    // Get viewport dimensions from the measured container (not the window),
    // so lazy loading is correct when the canvas is a middle flex panel.
    const viewportWidth = size.w;
    const viewportHeight = size.h;

    // Calculate visible area in world coordinates (accounting for zoom and pan)
    const visibleLeft = -x / zoom;
    const visibleRight = (-x + viewportWidth) / zoom;
    const visibleTop = -y / zoom;
    const visibleBottom = (-y + viewportHeight) / zoom;

    // On initial load, use a slightly larger buffer to show more nodes initially
    // But still filter - don't show ALL nodes!
    const isInitialViewport = viewport.x === 0 && viewport.y === 0 && viewport.zoom === 1;
    const bufferMultiplier = isInitialViewport ? 1.2 : 1; // 1.2x buffer on initial load (minimal)
    
    // Add buffer zone (larger on initial load)
    const buffer = (VIEWPORT_BUFFER * bufferMultiplier) / zoom;
    const bufferedLeft = visibleLeft - buffer;
    const bufferedRight = visibleRight + buffer;
    const bufferedTop = visibleTop - buffer;
    const bufferedBottom = visibleBottom + buffer;

    // Node dimensions - use larger size for viewport calculation to ensure we don't miss nodes
    // Actual node size is responsive: 240px/180px on mobile, 280px/200px on desktop
    const NODE_WIDTH = 280; // Use desktop size for safety
    const NODE_HEIGHT = 200; // Use desktop size for safety

    // Filter nodes that are within the buffered viewport
    const filtered = allNodes.filter((node) => {
      const nodeX = node.position?.x || 0;
      const nodeY = node.position?.y || 0;
      
      // Check if node overlaps with buffered viewport
      const nodeRight = nodeX + NODE_WIDTH;
      const nodeBottom = nodeY + NODE_HEIGHT;
      
      const isVisible =
        nodeRight >= bufferedLeft &&
        nodeX <= bufferedRight &&
        nodeBottom >= bufferedTop &&
        nodeY <= bufferedBottom;

      // Always include selected node even if outside viewport
      if (node.id === selectedNodeId) {
        return true;
      }

      return isVisible;
    });

    // Enhanced logging for lazy loading verification (throttled to avoid performance issues)
    // Only log if there are many nodes or if efficiency is poor
    if (allNodes.length > 50) {
      const efficiency = allNodes.length > 0 
        ? ((filtered.length / allNodes.length) * 100).toFixed(1)
        : '0';
      const savings = allNodes.length - filtered.length;
      
      // Only log if efficiency is poor (too many nodes visible)
      // This helps identify performance issues without spamming console
      if (parseFloat(efficiency) > 20) {
        console.log(
          `🎨 Lazy Loading: ${allNodes.length} total → ${filtered.length} visible (${efficiency}% efficiency, ${savings} hidden)`
        );
      }
      
      // Log warning if too many nodes are visible (potential issue)
      if (allNodes.length > 100 && filtered.length > 100) {
        console.warn(
          `⚠️ Performance Warning: ${filtered.length} nodes visible. Consider reducing viewport buffer.`
        );
      }
    }

    return filtered;
  }, [allNodes, viewport, selectedNodeId, size]);

  // Filter edges to only show connections between visible nodes
  const visibleEdges = useMemo(() => {
    const visibleNodeIds = new Set(visibleNodes.map((n) => n.id));
    const filtered = allEdges.filter(
      (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)
    );
    // Only log edge count if debugging
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === 'true') {
      console.log("🎨 Canvas: edges count:", allEdges.length, "→ filtered:", filtered.length);
    }
    return filtered;
  }, [allEdges, visibleNodes]);

  const handleNodesChange = useCallback(
    (changes: any[]) => {
      // React Flow handles node changes internally, but we need to sync with Redux
      // Handle selection changes immediately
      changes.forEach((change) => {
        if (change.type === "select") {
          if (change.selected) {
            dispatch(selectNode(change.id));
          } else {
            dispatch(deselectNode());
          }
        }
      });

      // For immovable nodes, we'll prevent position changes
      const updatedNodes = changes.reduce((acc, change) => {
        if (change.type === "position" && change.dragging === false) {
          // Node position finalized - update in store
          const node = allNodes.find((n) => n.id === change.id);
          if (node) {
            acc.push({ ...node, position: change.position });
          }
        }
        return acc;
      }, [] as Node[]);

      if (updatedNodes.length > 0) {
        // Merge into the FULL node array (not the active-chat-filtered subset),
        // otherwise we'd wipe other chats' nodes from the global store.
        const finalNodes = rawNodes.map((node) => {
          const updated = updatedNodes.find((n: Node) => n.id === node.id);
          return updated || node;
        });
        dispatch(setNodes(finalNodes));
      }
    },
    [rawNodes, allNodes, dispatch]
  );

  const handleEdgesChange = useCallback(
    (changes: any[]) => {
      // React Flow handles edge changes internally
      // We can sync if needed, but React Flow manages this well
    },
    []
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      // Only allow connections if they're valid
      if (connection.source && connection.target) {
        dispatch(onConnect(connection));
      }
    },
    [dispatch]
  );

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      // Immediately select the node on click
      dispatch(selectNode(node.id));
    },
    [dispatch]
  );

  const handlePaneClick = useCallback(() => {
    dispatch(deselectNode());
  }, [dispatch]);

  const handleViewportChange = useCallback((_event: any, newViewport: Viewport) => {
    // Viewport is updated directly in onMove for immediate updates
    // This callback can be used for additional logic if needed
  }, []);

  // Ensure all edges are visible with white color (dark mode) or black (light mode)
  const edgeColor = isDarkMode ? "#ffffff" : "#000000";
  
  const styledEdges = visibleEdges.map((edge) => ({
    ...edge,
    type: "straight",
    style: {
      stroke: edgeColor,
      strokeWidth: 2,
      opacity: 1,
    },
  }));

  // Ensure all nodes have required properties for ReactFlow
  const validatedNodes = visibleNodes.map((node) => ({
    ...node,
    type: node.type || "queryNode",
    position: node.position || { x: 0, y: 0 },
    data: node.data || {},
  }));

  // Only log render count if debugging (check URL param)
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === 'true') {
    console.log("🎨 Canvas render: validatedNodes count:", validatedNodes.length);
  }

  return (
    <div ref={containerRef} className="w-full h-full relative bg-zinc-50 dark:bg-zinc-950">
      {/* Recenter button */}
      <button
        onClick={recenter}
        className="absolute top-3 left-3 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
        type="button"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 2v3M12 19v3M2 12h3M19 12h3"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        Recenter
      </button>
      {isAuthenticated && hasInitiallyLoaded && validatedNodes.length === 0 && allNodes.length === 0 && (
        <>
          {chains.length === 0 ? (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 text-center">
              <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 max-w-md">
                <p className="text-lg sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  Welcome!
                </p>
                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                  Type a prompt to get started
                </p>
              </div>
            </div>
          ) : (
            <div className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-blue-100 dark:bg-blue-900 p-2 sm:p-3 rounded-lg shadow-lg z-50 max-w-[calc(100%-1rem)] sm:max-w-none">
              <p className="text-xs sm:text-sm text-blue-900 dark:text-blue-100 font-medium">
                No nodes loaded. Check console for loading status.
              </p>
            </div>
          )}
        </>
      )}
      <ReactFlow
        onInit={(instance) => {
          rfInstanceRef.current = instance;
        }}
        nodes={validatedNodes}
        edges={styledEdges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        nodesFocusable={false}
        elementsSelectable={true}
        selectNodesOnDrag={false}
        panOnDrag={true}
        selectionOnDrag={false}
        onMove={(event, newViewport) => {
          // Update viewport immediately for smooth visual updates
          // ReactFlow handles rendering, we just update state for filtering
          setViewport(newViewport);
          handleViewportChange(event, newViewport);
          // After viewport moves, we've fitted the view, so disable fitView
          if (shouldFitView) {
            setShouldFitView(false);
          }
        }}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{
          type: "straight",
          style: { 
            stroke: edgeColor, 
            strokeWidth: 2,
            opacity: 1,
          },
          animated: false,
        }}
        fitView={shouldFitView && validatedNodes.length > 0 && validatedNodes.length < 100}
        fitViewOptions={{ padding: 0.1, maxZoom: 1.5, duration: 200 }}
        minZoom={0.1}
        maxZoom={2}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        panOnScroll
        zoomOnScroll
        zoomOnPinch
        onlyRenderVisibleElements={false}
      >
        <Background 
          color={isDarkMode ? "#52525b" : "#d4d4d8"} 
          gap={20}
          size={1.5}
        />
        <Controls 
          className="rounded-lg shadow-sm scale-90 sm:scale-100"
          style={{
            backgroundColor: isDarkMode ? "#27272a" : "#ffffff",
            border: `1px solid ${isDarkMode ? "#52525b" : "#e4e4e7"}`,
          }}
        />
        <MiniMap
          nodeColor={(node) => {
            if (node.type === "queryNode") {
              return "#3b82f6";
            }
            return "#94a3b8";
          }}
          maskColor={isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"}
          className="rounded-lg hidden sm:block"
          style={{
            backgroundColor: isDarkMode ? "#27272a" : "#ffffff",
            border: `1px solid ${isDarkMode ? "#52525b" : "#e4e4e7"}`,
          }}
        />
        <Timeline />
      </ReactFlow>
      {/* Performance Monitor - opt-in only via ?debug=true */}
      {typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('debug') === 'true' && (
        <PerformanceMonitor />
      )}
    </div>
  );
}
