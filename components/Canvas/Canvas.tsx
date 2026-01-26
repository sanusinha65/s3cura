"use client";

import { useCallback, useMemo, useState, useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Connection,
  NodeTypes,
  Viewport,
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
import UserMenu from "../UserMenu/UserMenu";

const nodeTypes: NodeTypes = {
  queryNode: QueryNode,
};

// Buffer zone for loading nodes (in pixels)
const VIEWPORT_BUFFER = 500;

export default function Canvas() {
  const dispatch = useAppDispatch();
  const allNodes = useAppSelector((state) => state.canvas.nodes);
  const allEdges = useAppSelector((state) => state.canvas.edges);
  const selectedNodeId = useAppSelector((state) => state.canvas.selectedNodeId);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });
  const [isDarkMode, setIsDarkMode] = useState(false);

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

  // Viewport-based lazy loading: only render nodes visible (or nearly visible) in viewport
  const visibleNodes = useMemo(() => {
    if (allNodes.length === 0) {
      return [];
    }

    const zoom = viewport.zoom;
    const x = viewport.x;
    const y = viewport.y;

    // Get viewport dimensions (assuming full screen, adjust if needed)
    const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1920;
    const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 1080;

    // Calculate visible area in world coordinates (accounting for zoom and pan)
    const visibleLeft = -x / zoom;
    const visibleRight = (-x + viewportWidth) / zoom;
    const visibleTop = -y / zoom;
    const visibleBottom = (-y + viewportHeight) / zoom;

    // Add buffer zone
    const buffer = VIEWPORT_BUFFER / zoom;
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

    console.log(
      `🎨 Viewport filtering: ${allNodes.length} total → ${filtered.length} visible (viewport: ${Math.round(visibleLeft)},${Math.round(visibleTop)} to ${Math.round(visibleRight)},${Math.round(visibleBottom)})`
    );

    return filtered;
  }, [allNodes, viewport, selectedNodeId]);

  // Filter edges to only show connections between visible nodes
  const visibleEdges = useMemo(() => {
    const visibleNodeIds = new Set(visibleNodes.map((n) => n.id));
    const filtered = allEdges.filter(
      (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)
    );
    console.log("🎨 Canvas: edges count:", allEdges.length, "→ filtered:", filtered.length);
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
        const finalNodes = allNodes.map((node) => {
          const updated = updatedNodes.find((n: Node) => n.id === node.id);
          return updated || node;
        });
        dispatch(setNodes(finalNodes));
      }
    },
    [allNodes, dispatch]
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
    setViewport(newViewport);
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

  console.log("🎨 Canvas render: validatedNodes count:", validatedNodes.length);

  return (
    <div className="w-full h-screen relative bg-zinc-50 dark:bg-zinc-950">
      <UserMenu />
      {validatedNodes.length === 0 && allNodes.length === 0 && (
        <div className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-blue-100 dark:bg-blue-900 p-2 sm:p-3 rounded-lg shadow-lg z-50 max-w-[calc(100%-1rem)] sm:max-w-none">
          <p className="text-xs sm:text-sm text-blue-900 dark:text-blue-100 font-medium">
            No nodes loaded. Check console for loading status.
          </p>
        </div>
      )}
      <ReactFlow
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
        panOnDrag={[1, 2]}
        selectionOnDrag={false}
        onMove={handleViewportChange}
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
        fitView={validatedNodes.length > 0}
        minZoom={0.1}
        maxZoom={2}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        panOnScroll
        zoomOnScroll
        zoomOnPinch
        onlyRenderVisibleElements={true}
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
    </div>
  );
}
