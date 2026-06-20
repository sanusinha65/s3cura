"use client";

import { useState, useEffect, useMemo } from "react";
import { useAppSelector } from "@/store/hooks";
import { useViewport } from "reactflow";
import { filterByActiveChat } from "@/store/selectors";

export default function Timeline() {
  const chains = useAppSelector((state) => state.canvas.chains);
  const rawNodes = useAppSelector((state) => state.canvas.nodes);
  const rawEdges = useAppSelector((state) => state.canvas.edges);
  const activeChatId = useAppSelector((state) => state.chat.activeChatId);
  const viewport = useViewport();

  // Only consider the active chat's nodes so timeline markers don't leak in
  // from other chats' chains.
  const allNodes = useMemo(
    () => filterByActiveChat(rawNodes, rawEdges, chains, activeChatId).nodes,
    [rawNodes, rawEdges, chains, activeChatId]
  );
  
  // Filter nodes by viewport to only process visible ones
  const nodes = useMemo(() => {
    if (allNodes.length === 0) return [];
    
    const zoom = viewport.zoom;
    const x = viewport.x;
    const y = viewport.y;
    const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1920;
    const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 1080;
    
    const visibleLeft = -x / zoom - 300; // Reduced buffer for timeline (was 1000)
    const visibleRight = (-x + viewportWidth) / zoom + 300;
    const visibleTop = -y / zoom - 300;
    const visibleBottom = (-y + viewportHeight) / zoom + 300;
    
    return allNodes.filter((node) => {
      const nodeX = node.position?.x || 0;
      const nodeY = node.position?.y || 0;
      return (
        nodeX >= visibleLeft &&
        nodeX <= visibleRight &&
        nodeY >= visibleTop &&
        nodeY <= visibleBottom
      );
    });
  }, [allNodes, viewport]);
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

  const formatTimestamp = (dateString: string): { date: string; time: string } => {
    const date = new Date(dateString);
    const dateOptions: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
    };
    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    };
    return {
      date: date.toLocaleDateString("en-US", dateOptions),
      time: date.toLocaleTimeString("en-US", timeOptions),
    };
  };

  // Removed excessive console logging for performance
  // Only log in debug mode
  const isDebug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === 'true';
  if (isDebug && nodes.length > 0) {
    console.log("🔍 Timeline render:", {
      chainsCount: chains.length,
      nodesCount: nodes.length,
    });
  }

  // Build timeline entries by row (same Y = same horizontal line)
  // Each distinct Y position gets its own timeline marker
  const Y_THRESHOLD = 50; // Nodes within 50px are on the same line
  const rowMap = new Map<number, {
    y: number;
    createdAt: string;
    x: number;
    nodeId: string;
    nodes: any[];
  }>();

  nodes.forEach((node) => {
    const y = node.position?.y ?? 0;
    if (y === 0) {
      return; // Skip nodes with Y=0
    }
    
    // Find existing row within threshold, or create new
    let foundRow: number | null = null;
    for (const [rowY, rowData] of rowMap.entries()) {
      if (Math.abs(y - rowY) <= Y_THRESHOLD) {
        foundRow = rowY;
        break;
      }
    }
    
    const nodeCreatedAt = (node.data as any)?.createdAt || "";
    const nodeX = node.position?.x ?? 200;
    
    if (foundRow === null) {
      // Create new row
      rowMap.set(y, {
        y,
        createdAt: nodeCreatedAt,
        x: nodeX,
        nodeId: node.id,
        nodes: [node],
      });
      // Removed console.log for performance
    } else {
      // Add to existing row
      const existing = rowMap.get(foundRow)!;
      existing.nodes.push(node);
      
      // Use earliest createdAt and leftmost X for the row anchor
      const existingTime = new Date(existing.createdAt || 0).getTime();
      const nodeTime = new Date(nodeCreatedAt || 0).getTime();
      if (!existing.createdAt || (nodeCreatedAt && nodeTime < existingTime)) {
        existing.createdAt = nodeCreatedAt;
        existing.nodeId = node.id;
      }
      if (nodeX < existing.x) {
        existing.x = nodeX;
      }
      // Removed console.log for performance
    }
  });

  const chainData = Array.from(rowMap.values())
    .map(row => ({
      y: row.y,
      createdAt: row.createdAt,
      x: row.x,
      nodeId: row.nodeId,
      nodeCount: row.nodes.length,
    }))
    .sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());

  // Removed excessive console logging for performance

  if (chainData.length === 0) {
    return null;
  }

  const TIMELINE_X = 150;
  const NODE_CENTER_Y_OFFSET = 100; // Half of node height (200/2)

  const strokeColor = isDarkMode ? "#ffffff" : "#000000";
  const fillColor = isDarkMode ? "#ffffff" : "#000000";
  const circleStroke = isDarkMode ? "#000000" : "#ffffff";
  
  // Transform coordinates to viewport space
  const transformX = (x: number) => x * viewport.zoom + viewport.x;
  const transformY = (y: number) => y * viewport.zoom + viewport.y;
  const timelineX = transformX(TIMELINE_X);
  
  // Find the first node's Y position to start the timeline from there
  const firstNodeY = chainData.length > 0 ? chainData[0].y : 0;
  const timelineStartY = firstNodeY + NODE_CENTER_Y_OFFSET;

  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
      <svg
        className="absolute top-0 left-0 w-full h-full"
        style={{ overflow: "visible" }}
      >
        {/* Vertical timeline line - starts from first node and extends downward - fixed width, not affected by zoom */}
        <line
          x1={timelineX}
          y1={transformY(timelineStartY)}
          x2={timelineX}
          y2={transformY(10000)}
          stroke={strokeColor}
          strokeWidth={2}
        />

        {/* Timeline markers with horizontal lines */}
        {chainData.map((item) => {
          const nodeCenterY = item.y + NODE_CENTER_Y_OFFSET;
          const transformedY = transformY(nodeCenterY);
          const transformedNodeX = transformX(item.x);
          
          return (
            <g key={item.nodeId}>
              {/* Horizontal line from timeline marker to node - fixed width, not affected by zoom */}
              <line
                x1={timelineX}
                y1={transformedY}
                x2={transformedNodeX}
                y2={transformedY}
                stroke={strokeColor}
                strokeWidth={2}
              />

              {/* Circular node on timeline - fixed size, not affected by zoom */}
              <circle
                cx={timelineX}
                cy={transformedY}
                r={6}
                fill={fillColor}
                stroke={circleStroke}
                strokeWidth={2}
              />
            </g>
          );
        })}
      </svg>

      {/* Timestamp labels - positioned to the RIGHT of timeline marker, ABOVE the horizontal line */}
      {chainData.map((item) => {
        const nodeCenterY = item.y + NODE_CENTER_Y_OFFSET;
        const transformedY = transformY(nodeCenterY);
        const transformedNodeX = transformX(item.x);
        const timestamp = formatTimestamp(item.createdAt);
        // Position labels to the right of the timeline marker (not the node)
        // This prevents overlap with nodes while keeping timestamps visible
        const labelX = timelineX + 20; // 20px to the right of timeline
        const labelY = transformedY - 35; // Fixed 35px above the line
        
        // Check if label would overlap with the node
        // Node starts at transformedNodeX, so if label extends significantly into node, hide it
        const NODE_WIDTH = 280;
        const labelWidth = 80; // Approximate width of timestamp text
        const labelRightEdge = labelX + labelWidth;
        
        // Only show label if it doesn't significantly overlap with the node
        // Allow some overlap (20px buffer) to show timestamps when nodes are close to timeline
        if (labelRightEdge > transformedNodeX + 20) {
          return null; // Label would significantly overlap node, hide it
        }
        
        // Only show label if it's within reasonable bounds (not off-screen to the left)
        if (labelX < -100) {
          return null;
        }
        
        return (
          <div
            key={`label-right-${item.nodeId}`}
            className="absolute pointer-events-auto"
            style={{
              left: `${labelX}px`,
              top: `${labelY}px`,
              color: isDarkMode ? "#ffffff" : "#000000",
              fontSize: "12px",
              lineHeight: "1.2",
              whiteSpace: "nowrap",
              margin: 0,
              padding: 0,
            }}
          >
            <div 
              style={{ 
                fontWeight: 500, 
                fontSize: "inherit", 
                margin: 0, 
                padding: 0, 
                lineHeight: "1.2",
              }}
            >
              {timestamp.date}
            </div>
            <div 
              style={{ 
                fontWeight: 400, 
                fontSize: "inherit", 
                margin: 0, 
                padding: 0, 
                lineHeight: "1.2",
              }}
            >
              {timestamp.time}
            </div>
          </div>
        );
      })}
    </div>
  );
}
