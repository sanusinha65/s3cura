"use client";

import { memo, useState, useEffect } from "react";
import { Handle, Position, NodeProps } from "reactflow";
import { QueryNodeData } from "@/types/node";
import MarkdownRenderer from "../MarkdownRenderer";

function QueryNode({ data, selected }: NodeProps<QueryNodeData>) {
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Detect dark mode and listen for changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    try {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      
      // Set initial value asynchronously to avoid synchronous setState warning
      const timeoutId = setTimeout(() => {
        setIsDarkMode(mediaQuery.matches);
      }, 0);
      
      const handleChange = (e: MediaQueryListEvent) => {
        setIsDarkMode(e.matches);
      };
      
      // Use addEventListener for better browser support
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener("change", handleChange);
        return () => {
          clearTimeout(timeoutId);
          mediaQuery.removeEventListener("change", handleChange);
        };
      } else {
        // Fallback for older browsers
        mediaQuery.addListener(handleChange);
        return () => {
          clearTimeout(timeoutId);
          mediaQuery.removeListener(handleChange);
        };
      }
    } catch (error) {
      console.error("Error setting up dark mode detection:", error);
    }
  }, []);

  // Ensure data exists
  if (!data) {
    return <div>No data</div>;
  }

  // Selected colors
  const selectedBorderColor = "#3b82f6"; // blue-500
  const selectedBgColor = isDarkMode ? "#1e3a5f" : "#dbeafe"; // blue-900/blue-100
  const selectedHeaderBg = isDarkMode ? "#1e40af" : "#bfdbfe"; // blue-800/blue-200
  
  // Default colors
  const borderColor = selected ? selectedBorderColor : (isDarkMode ? "#ffffff" : "#000000");
  const backgroundColor = selected ? selectedBgColor : (isDarkMode ? "#18181b" : "#ffffff");
  const headerBg = selected ? selectedHeaderBg : (isDarkMode ? "#27272a" : "#fafafa");
  const headerBorder = isDarkMode ? "#52525b" : "#e4e4e7";
  const textColor = isDarkMode ? "#f4f4f5" : "#18181b";
  const responseTextColor = isDarkMode ? "#d4d4d8" : "#3f3f46";
  const timeColor = isDarkMode ? "#a1a1aa" : "#71717a"; // zinc-400 for dark, zinc-500 for light
  const queryText = data.query || "";
  const responseText = data.response || "";
  
  // Truncate text to word limit
  const truncateWords = (text: string, maxWords: number): string => {
    const words = text.trim().split(/\s+/);
    if (words.length <= maxWords) return text;
    return words.slice(0, maxWords).join(" ") + "...";
  };
  
  const truncatedQuery = truncateWords(queryText, 10);
  const truncatedResponse = truncateWords(responseText, 40);
  
  // Format creation time
  const formatTime = (dateString?: string): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return "";
    }
  };
  
  const createdAtTime = formatTime(data.createdAt);

  return (
    <div className="relative">
      <div
        className={`${
          selected
            ? "ring-2 ring-blue-500"
            : ""
        } w-[240px] sm:w-[280px] h-[180px] sm:h-[200px] flex flex-col overflow-hidden hand-drawn-node transition-all duration-200`}
        style={{
          border: `2px solid ${borderColor}`,
          borderRadius: "6px",
          boxShadow: selected 
            ? "0 4px 12px rgba(59, 130, 246, 0.3)" 
            : "0 1px 2px rgba(0,0,0,0.1)",
          backgroundColor: backgroundColor,
        }}
      >
        {/* Query Section - Top 30% with header background */}
        <div 
          className="h-[30%] p-2 border-b flex flex-col justify-center relative"
          style={{
            backgroundColor: headerBg,
            borderBottomColor: headerBorder,
          }}
        >
          <div className="flex items-center gap-2">
            {/* Left triangular icon */}
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              className="shrink-0"
              style={{ color: textColor }}
            >
              <path
                d="M4 3L8 6L4 9V3Z"
                fill="currentColor"
              />
            </svg>
            
            <p 
              className="text-xs sm:text-sm font-medium line-clamp-1 flex-1" 
              title={queryText}
              style={{ color: textColor }}
            >
              {truncatedQuery}
            </p>

            {/* Right triangular icon */}
            <svg
              width="10"
              height="10"
              viewBox="0 0 10 10"
              fill="none"
              className="shrink-0"
              style={{ color: textColor }}
            >
              <path
                d="M3 2L7 5L3 8V2Z"
                fill="currentColor"
              />
            </svg>
          </div>
          
          {/* Creation time */}
          {createdAtTime && (
            <p 
              className="text-[10px] mt-1 ml-5"
              style={{ color: timeColor }}
            >
              {createdAtTime}
            </p>
          )}
        </div>

        {/* Response Section - Bottom 70% */}
        <div 
          className="h-[70%] p-3 overflow-y-auto"
          style={{ backgroundColor: backgroundColor }}
        >
          <div className="text-[10px] sm:text-xs" style={{ color: responseTextColor }}>
            <MarkdownRenderer content={truncatedResponse} />
          </div>
        </div>

        {/* Handles for connections - positioned at center of left/right sides */}
        <Handle
          type="target"
          position={Position.Left}
          id="target-left"
          className="w-3! h-3! bg-white! rounded-full!"
          style={{ left: "-6px", top: "30%", border: `2px solid ${borderColor}` }}
        />
        <Handle
          type="source"
          position={Position.Right}
          id="source-right"
          className="w-3! h-3! bg-white! rounded-full!"
          style={{ right: "-6px", top: "30%", border: `2px solid ${borderColor}` }}
        />
        {/* Handles for vertical connections - positioned at center of top/bottom */}
        <Handle
          type="target"
          position={Position.Top}
          id="target-top"
          className="w-3! h-3! bg-white! rounded-full!"
          style={{ top: "-6px", left: "50%", transform: "translateX(-50%)", border: `2px solid ${borderColor}` }}
        />
        <Handle
          type="source"
          position={Position.Bottom}
          id="source-bottom"
          className="w-3! h-3! bg-white! rounded-full!"
          style={{ bottom: "-6px", left: "50%", transform: "translateX(-50%)", border: `2px solid ${borderColor}` }}
        />
      </div>
    </div>
  );
}

export default memo(QueryNode);
