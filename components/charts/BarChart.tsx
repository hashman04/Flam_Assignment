'use client';

import { useEffect, useMemo, useCallback } from 'react';
import { DataPoint, Viewport } from '@/lib/types';
import { useChartRenderer } from '@/hooks/useChartRenderer';
import { worldToScreen, defaultCanvasConfig, drawGrid, drawAxes } from '@/lib/canvasUtils';

interface BarChartProps {
  data: DataPoint[];
  color?: string;
  viewport?: Viewport;
  onViewportChange?: (viewport: Viewport) => void;
  width?: number;
  height?: number;
}

export default function BarChart({
  data,
  color = '#10b981',
  viewport,
  onViewportChange,
  width,
  height = 300,
}: BarChartProps) {
  const {
    canvasRef,
    bounds,
    viewport: currentViewport,
    render: baseRender,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
  } = useChartRenderer({
    data,
    color,
    viewport,
    onViewportChange,
  });

  const render = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Ensure canvas is properly sized and scaled
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set up scaling
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);

    // Clear canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);

    const currentBounds = {
      x: 0,
      y: 0,
      width: rect.width,
      height: rect.height,
    };

    // Draw grid and axes
    if (currentViewport && 
        isFinite(currentViewport.xMin) && isFinite(currentViewport.xMax) &&
        isFinite(currentViewport.yMin) && isFinite(currentViewport.yMax) &&
        currentViewport.xMax > currentViewport.xMin &&
        currentViewport.yMax > currentViewport.yMin) {
      drawGrid(ctx, currentBounds, currentViewport, defaultCanvasConfig);
      drawAxes(ctx, currentBounds, currentViewport, defaultCanvasConfig);
    }

    if (data.length === 0) return;

    if (!currentViewport || 
        !isFinite(currentViewport.xMin) || !isFinite(currentViewport.xMax) ||
        !isFinite(currentViewport.yMin) || !isFinite(currentViewport.yMax) ||
        currentViewport.xMax <= currentViewport.xMin ||
        currentViewport.yMax <= currentViewport.yMin) {
      return;
    }

    // Calculate bars
    const { padding } = defaultCanvasConfig;
    const chartWidth = currentBounds.width - padding.left - padding.right;
    const barWidth = Math.max(2, chartWidth / data.length - 1);

    const renderBars = data.map((point) => {
      const screen = worldToScreen(
        point.timestamp,
        point.value,
        currentBounds,
        currentViewport,
        defaultCanvasConfig
      );
      const zeroScreen = worldToScreen(
        point.timestamp,
        0,
        currentBounds,
        currentViewport,
        defaultCanvasConfig
      );

      return {
        x: screen.x - barWidth / 2,
        y: screen.y,
        width: barWidth,
        height: zeroScreen.y - screen.y,
        value: point.value,
        timestamp: point.timestamp,
      };
    }).filter(bar => 
      isFinite(bar.x) && isFinite(bar.y) && 
      isFinite(bar.width) && isFinite(bar.height) && 
      bar.height !== 0
    );

    // Draw bars
    ctx.fillStyle = color;
    renderBars.forEach((bar) => {
      ctx.fillRect(bar.x, bar.y, bar.width, bar.height);
    });

    // Draw bar outlines
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    renderBars.forEach((bar) => {
      ctx.strokeRect(bar.x, bar.y, bar.width, bar.height);
    });
  }, [data, currentViewport, color, canvasRef]);

  useEffect(() => {
    if (!canvasRef.current || data.length === 0) return;
    
    const renderWhenReady = () => {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      
      if (rect.width > 0 && rect.height > 0 && canvas.width > 0 && canvas.height > 0) {
        render();
      } else {
        requestAnimationFrame(renderWhenReady);
      }
    };
    
    const rafId = requestAnimationFrame(renderWhenReady);
    return () => cancelAnimationFrame(rafId);
  }, [render, data.length, currentViewport.xMin, currentViewport.xMax, currentViewport.yMin, currentViewport.yMax]);
  
  useEffect(() => {
    if (bounds.width > 0 && bounds.height > 0 && data.length > 0) {
      const rafId = requestAnimationFrame(() => render());
      return () => cancelAnimationFrame(rafId);
    }
  }, [bounds.width, bounds.height, render, data.length]);

  const style = useMemo(
    () => ({
      width: width || '100%',
      height: `${height}px`,
      cursor: 'grab',
    }),
    [width, height]
  );

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <canvas
        ref={canvasRef}
        style={style}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />
    </div>
  );
}
