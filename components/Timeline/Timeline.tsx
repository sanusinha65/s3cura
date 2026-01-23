"use client";

import { useState, useEffect } from "react";
import { useAppSelector } from "@/store/hooks";

export default function Timeline() {
  const chains = useAppSelector((state) => state.canvas.chains);
  const nodes = useAppSelector((state) => state.canvas.nodes);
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

  const formatTimestamp = (dateString: string): string => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    };
    return date.toLocaleDateString("en-US", options);
  };

  // Get chains with their first node positions
  const chainData = chains
    .map((chain) => {
      const chainNodes = nodes.filter(
        (node) => (node.data as any).chainId === chain.chainId
      );
      const firstNode = chainNodes[0];
      return {
        chainId: chain.chainId,
        createdAt: chain.createdAt,
        y: firstNode?.position.y || chain.y,
        x: firstNode?.position.x || 200,
      };
    })
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  if (chainData.length === 0) {
    return null;
  }

  const TIMELINE_X = 150;
  const NODE_CENTER_Y_OFFSET = 100; // Half of node height (200/2)
  
  const strokeColor = isDarkMode ? "#ffffff" : "#000000";
  const fillColor = isDarkMode ? "#ffffff" : "#000000";
  const circleStroke = isDarkMode ? "#000000" : "#ffffff";

  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
      <svg
        className="absolute top-0 left-0 w-full h-full"
        style={{ overflow: "visible" }}
      >
        {/* Vertical timeline line - spans full height */}
        <line
          x1={TIMELINE_X}
          y1={0}
          x2={TIMELINE_X}
          y2={10000}
          stroke={strokeColor}
          strokeWidth="2"
        />

        {/* Timeline markers with horizontal lines */}
        {chainData.map((item) => {
          const nodeCenterY = item.y + NODE_CENTER_Y_OFFSET;
          return (
            <g key={item.chainId}>
              {/* Horizontal line from timeline marker to node */}
              <line
                x1={TIMELINE_X}
                y1={nodeCenterY}
                x2={item.x}
                y2={nodeCenterY}
                stroke={strokeColor}
                strokeWidth="2"
              />

              {/* Circular node on timeline */}
              <circle
                cx={TIMELINE_X}
                cy={nodeCenterY}
                r="6"
                fill={fillColor}
                stroke={circleStroke}
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>

      {/* Timestamp labels - positioned on LEFT side of timeline */}
      {chainData.map((item) => {
        const nodeCenterY = item.y + NODE_CENTER_Y_OFFSET;
        return (
          <div
            key={`label-${item.chainId}`}
            className="absolute text-xs font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap"
            style={{
              left: `${TIMELINE_X - 100}px`,
              top: `${nodeCenterY - 8}px`,
              textAlign: "right",
            }}
          >
            {formatTimestamp(item.createdAt)}
          </div>
        );
      })}
    </div>
  );
}
