'use client';

import React, { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { DataPoint, ChartBounds, Viewport } from '@/lib/types';
import {
  clearCanvas,
  drawGrid,
  drawAxes,
  worldToScreen,
  calculateViewport,
  defaultCanvasConfig,
  CanvasConfig,
} from '@/lib/canvasUtils';

interface UseChartRendererOptions {
  data: DataPoint[];
  color?: string;
  viewport?: Viewport;
  onViewportChange?: (viewport: Viewport) => void;
  config?: Partial<CanvasConfig>;
}

export function useChartRenderer(options: UseChartRendererOptions) {
  const {
    data,
    color = '#3b82f6',
    viewport: controlledViewport,
    onViewportChange,
    config = {},
  } = options;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef<{ x: number; y: number } | null>(null);
  const viewportRef = useRef<Viewport | null>(null);

  const chartConfig = useMemo(() => ({ ...defaultCanvasConfig, ...config }), [config]);

  const calculatedViewport = useMemo(() => {
    if (data.length === 0) {
      return {
        xMin: Date.now() - 3600000,
        xMax: Date.now(),
        yMin: 0,
        yMax: 100,
      };
    }
    return calculateViewport(data);
  }, [data]);

  const viewport = controlledViewport || calculatedViewport;
  // Update ref immediately (synchronously in render)
  viewportRef.current = viewport;

  const [bounds, setBounds] = useState<ChartBounds>({ x: 0, y: 0, width: 0, height: 0 });

  const render = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    
    // Get the CSS dimensions (not the scaled canvas dimensions)
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    
    // Ensure canvas is properly sized
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    }
    
    const ctx = canvas.getContext('2d');
    if (!ctx || canvas.width === 0 || canvas.height === 0) return;

    // Reset transformation matrix and apply scaling
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    
    const currentBounds = {
      x: 0,
      y: 0,
      width: rect.width,
      height: rect.height,
    };

    // Update bounds state
    setBounds(currentBounds);

    // Clear canvas - use CSS dimensions since context is scaled
    ctx.fillStyle = chartConfig.backgroundColor;
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Only draw grid and axes if we have a valid viewport
    if (viewportRef.current && 
        isFinite(viewportRef.current.xMin) && isFinite(viewportRef.current.xMax) &&
        isFinite(viewportRef.current.yMin) && isFinite(viewportRef.current.yMax) &&
        viewportRef.current.xMax > viewportRef.current.xMin &&
        viewportRef.current.yMax > viewportRef.current.yMin) {
      // Draw grid and axes using CSS dimensions (context is already scaled)
      drawGrid(ctx, currentBounds, viewportRef.current, chartConfig);
      drawAxes(ctx, currentBounds, viewportRef.current, chartConfig);
    }

    // Render data points will be handled by specific chart components
  }, [chartConfig]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    let rafId: number;
    let resizeObserver: ResizeObserver | null = null;
    
    const updateCanvasSize = () => {
      if (!canvas) return;
      
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        // Canvas not yet sized, try again after a short delay
        rafId = requestAnimationFrame(updateCanvasSize);
        return;
      }
      
      const dpr = window.devicePixelRatio || 1;
      
      // Set actual canvas size in pixels
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      
      // Scale context to match device pixel ratio
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
      
      // Update bounds state
      setBounds({
        x: 0,
        y: 0,
        width: rect.width,
        height: rect.height,
      });
    };

    // Initial size update
    const initSize = () => {
      const currentRafId = requestAnimationFrame(updateCanvasSize);
      // Set up ResizeObserver after initial sizing
      if (canvas && typeof ResizeObserver !== 'undefined' && !resizeObserver) {
        resizeObserver = new ResizeObserver(() => {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(updateCanvasSize);
        });
        resizeObserver.observe(canvas);
      }
    };

    // Start initialization - try multiple times to ensure canvas is ready
    const tryInit = () => {
      rafId = requestAnimationFrame(initSize);
    };
    
    tryInit();
    const timeoutId1 = setTimeout(tryInit, 50);
    const timeoutId2 = setTimeout(tryInit, 200);
    
    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateCanvasSize);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timeoutId1);
      clearTimeout(timeoutId2);
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Don't auto-render here - let chart components control rendering
  // This prevents clearing the canvas after data is drawn

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDraggingRef.current || !lastMousePosRef.current || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const deltaX = e.clientX - lastMousePosRef.current.x;
      const deltaY = e.clientY - lastMousePosRef.current.y;

      // Convert pixel movement to viewport movement
      const xRange = viewportRef.current!.xMax - viewportRef.current!.xMin;
      const yRange = viewportRef.current!.yMax - viewportRef.current!.yMin;

      const deltaXWorld = -(deltaX / rect.width) * xRange;
      const deltaYWorld = (deltaY / rect.height) * yRange;

      const newViewport: Viewport = {
        xMin: viewportRef.current!.xMin + deltaXWorld,
        xMax: viewportRef.current!.xMax + deltaXWorld,
        yMin: viewportRef.current!.yMin + deltaYWorld,
        yMax: viewportRef.current!.yMax + deltaYWorld,
      };

      if (onViewportChange) {
        onViewportChange(newViewport);
      }

      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    },
    [onViewportChange]
  );

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    lastMousePosRef.current = null;
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (!canvasRef.current) return;

      e.preventDefault();
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;
      const xRange = viewportRef.current!.xMax - viewportRef.current!.xMin;
      const yRange = viewportRef.current!.yMax - viewportRef.current!.yMin;

      const mouseXWorld = viewportRef.current!.xMin + (mouseX / rect.width) * xRange;
      const mouseYWorld = viewportRef.current!.yMin + (rect.height - mouseY) / rect.height * yRange;

      const newViewport: Viewport = {
        xMin: mouseXWorld - (mouseXWorld - viewportRef.current!.xMin) * zoomFactor,
        xMax: mouseXWorld + (viewportRef.current!.xMax - mouseXWorld) * zoomFactor,
        yMin: mouseYWorld - (mouseYWorld - viewportRef.current!.yMin) * zoomFactor,
        yMax: mouseYWorld + (viewportRef.current!.yMax - mouseYWorld) * zoomFactor,
      };

      if (onViewportChange) {
        onViewportChange(newViewport);
      }
    },
    [onViewportChange]
  );

  return {
    canvasRef,
    bounds,
    viewport,
    render,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
  };
}
