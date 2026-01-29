"use client";

import { useEffect, useState, useRef } from "react";
import { useAppSelector } from "@/store/hooks";

/**
 * Performance Monitor Component
 * 
 * Displays real-time statistics about lazy loading performance:
 * - Total nodes in store
 * - Visible nodes (rendered)
 * - Performance metrics
 * - Viewport information
 * 
 * Usage: Add <PerformanceMonitor /> to Canvas component
 */
export default function PerformanceMonitor() {
  const allNodes = useAppSelector((state) => state.canvas.nodes);
  const allEdges = useAppSelector((state) => state.canvas.edges);
  const [visibleNodeCount, setVisibleNodeCount] = useState(0);
  const [visibleEdgeCount, setVisibleEdgeCount] = useState(0);
  const [renderTime, setRenderTime] = useState(0);
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 });
  const [isVisible, setIsVisible] = useState(true);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  // Monitor ReactFlow's rendered nodes
  useEffect(() => {
    const checkVisibleNodes = () => {
      const startTime = performance.now();
      
      // Count nodes actually rendered in DOM
      const reactFlowNodes = document.querySelectorAll('.react-flow__node');
      const reactFlowEdges = document.querySelectorAll('.react-flow__edge');
      
      const endTime = performance.now();
      const renderTimeMs = endTime - startTime;
      
      setVisibleNodeCount(reactFlowNodes.length);
      setVisibleEdgeCount(reactFlowEdges.length);
      setRenderTime(renderTimeMs);
    };

    // Check periodically (less frequently to avoid performance impact)
    const interval = setInterval(checkVisibleNodes, 1000);
    checkVisibleNodes(); // Initial check

    return () => clearInterval(interval);
  }, [allNodes.length]);

  // Monitor viewport changes
  useEffect(() => {
    const handleViewportChange = () => {
      // ReactFlow updates viewport, we'll get it from the canvas
      const reactFlowViewport = document.querySelector('.react-flow');
      if (reactFlowViewport) {
        const transform = reactFlowViewport.getAttribute('style');
        // Parse transform if available, or use state
      }
    };

    window.addEventListener('resize', handleViewportChange);
    return () => window.removeEventListener('resize', handleViewportChange);
  }, []);

  // Calculate FPS
  useEffect(() => {
    let animationFrameId: number;
    
    const measureFPS = () => {
      frameCountRef.current++;
      const now = performance.now();
      const elapsed = now - lastTimeRef.current;
      
      if (elapsed >= 1000) {
        const fps = Math.round((frameCountRef.current * 1000) / elapsed);
        // Could store FPS in state if needed
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }
      
      animationFrameId = requestAnimationFrame(measureFPS);
    };
    
    animationFrameId = requestAnimationFrame(measureFPS);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Calculate efficiency metrics
  const efficiency = allNodes.length > 0 
    ? ((visibleNodeCount / allNodes.length) * 100).toFixed(1)
    : '0';
  
  const savings = allNodes.length > 0
    ? allNodes.length - visibleNodeCount
    : 0;

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 right-4 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg z-50"
      >
        Show Debug
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg p-4 z-50 max-w-sm">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Performance Monitor
        </h3>
        <button
          onClick={() => setIsVisible(false)}
          className="text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          ✕
        </button>
      </div>
      
      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-zinc-600 dark:text-zinc-400">Total Nodes:</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {allNodes.length.toLocaleString()}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-zinc-600 dark:text-zinc-400">Visible Nodes:</span>
          <span className="font-mono font-semibold text-green-600 dark:text-green-400">
            {visibleNodeCount.toLocaleString()}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-zinc-600 dark:text-zinc-400">Hidden Nodes:</span>
          <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
            {savings.toLocaleString()}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-zinc-600 dark:text-zinc-400">Efficiency:</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {efficiency}%
          </span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-zinc-600 dark:text-zinc-400">Total Edges:</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {allEdges.length.toLocaleString()}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-zinc-600 dark:text-zinc-400">Visible Edges:</span>
          <span className="font-mono font-semibold text-green-600 dark:text-green-400">
            {visibleEdgeCount.toLocaleString()}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-zinc-600 dark:text-zinc-400">Render Time:</span>
          <span className={`font-mono font-semibold ${
            renderTime > 16 ? 'text-red-600 dark:text-red-400' : 
            renderTime > 8 ? 'text-yellow-600 dark:text-yellow-400' : 
            'text-green-600 dark:text-green-400'
          }`}>
            {renderTime.toFixed(2)}ms
          </span>
        </div>
        
        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            {savings > 0 ? (
              <span className="text-green-600 dark:text-green-400">
                ✓ Lazy loading active: {savings} nodes not rendered
              </span>
            ) : (
              <span className="text-yellow-600 dark:text-yellow-400">
                ⚠ All nodes visible (may be initial load)
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
