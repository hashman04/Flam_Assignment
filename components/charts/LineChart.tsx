'use client';

import { useEffect, useMemo, useCallback } from 'react';
import { DataPoint, Viewport } from '@/lib/types';
import { useChartRenderer } from '@/hooks/useChartRenderer';
import { worldToScreen, defaultCanvasConfig, drawGrid, drawAxes } from '@/lib/canvasUtils';

interface LineChartProps {
  data: DataPoint[];
  color?: string;
  viewport?: Viewport;
  onViewportChange?: (viewport: Viewport) => void;
  width?: number;
  height?: number;
}

export default function LineChart({
  data,
  color = '#3b82f6',
  viewport,
  onViewportChange,
  width,
  height = 300,
}: LineChartProps) {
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

    // Calculate bounds
    const currentBounds = {
      x: 0,
      y: 0,
      width: rect.width,
      height: rect.height,
    };

    // Draw grid and axes if viewport is valid
    if (currentViewport && 
        isFinite(currentViewport.xMin) && isFinite(currentViewport.xMax) &&
        isFinite(currentViewport.yMin) && isFinite(currentViewport.yMax) &&
        currentViewport.xMax > currentViewport.xMin &&
        currentViewport.yMax > currentViewport.yMin) {
      drawGrid(ctx, currentBounds, currentViewport, defaultCanvasConfig);
      drawAxes(ctx, currentBounds, currentViewport, defaultCanvasConfig);
    }

    // If no data, we're done
    if (data.length === 0) return;

    // Verify viewport is valid for data rendering
    if (!currentViewport || 
        !isFinite(currentViewport.xMin) || !isFinite(currentViewport.xMax) ||
        !isFinite(currentViewport.yMin) || !isFinite(currentViewport.yMax) ||
        currentViewport.xMax <= currentViewport.xMin ||
        currentViewport.yMax <= currentViewport.yMin) {
      return;
    }

    // Calculate and draw data points
    const renderPoints = data.map((point) => {
      const screen = worldToScreen(
        point.timestamp,
        point.value,
        currentBounds,
        currentViewport,
        defaultCanvasConfig
      );
      return {
        x: screen.x,
        y: screen.y,
        value: point.value,
        timestamp: point.timestamp,
      };
    }).filter(p => isFinite(p.x) && isFinite(p.y));

    if (renderPoints.length === 0) return;

    // Draw line
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    renderPoints.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    });

    ctx.stroke();

    // Draw points (only for smaller datasets to maintain performance)
    if (renderPoints.length < 1000) {
      ctx.fillStyle = color;
      renderPoints.forEach((point) => {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, [data, currentViewport, color, canvasRef]);

  // Render whenever data, viewport, or bounds change
  useEffect(() => {
    if (!canvasRef.current || data.length === 0) return;
    
    const renderWhenReady = () => {
      if (!canvasRef.current) return;
      
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      
      if (rect.width > 0 && rect.height > 0 && canvas.width > 0 && canvas.height > 0) {
        render();
      } else {
        // Canvas not ready, try again
        requestAnimationFrame(renderWhenReady);
      }
    };
    
    const rafId = requestAnimationFrame(renderWhenReady);
    return () => cancelAnimationFrame(rafId);
  }, [render, data.length, currentViewport.xMin, currentViewport.xMax, currentViewport.yMin, currentViewport.yMax]);
  
  // Also trigger render when bounds change (canvas is sized)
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
