'use client';

import { useEffect, useMemo, useCallback } from 'react';
import { DataPoint, Viewport } from '@/lib/types';
import { useChartRenderer } from '@/hooks/useChartRenderer';
import { defaultCanvasConfig, drawGrid, drawAxes } from '@/lib/canvasUtils';

interface HeatmapProps {
  data: DataPoint[];
  viewport?: Viewport;
  onViewportChange?: (viewport: Viewport) => void;
  width?: number;
  height?: number;
  bins?: number;
}

export default function Heatmap({
  data,
  viewport,
  onViewportChange,
  width,
  height = 300,
  bins = 50,
}: HeatmapProps) {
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
    viewport,
    onViewportChange,
  });

  const getColor = useCallback((value: number, max: number) => {
    const intensity = value / max;
    const r = Math.floor(255 * intensity);
    const g = Math.floor(255 * (1 - intensity * 0.5));
    const b = Math.floor(255 * (1 - intensity));
    return `rgb(${r}, ${g}, ${b})`;
  }, []);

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

    // Calculate heatmap data
    const { padding } = defaultCanvasConfig;
    const chartWidth = currentBounds.width - padding.left - padding.right;
    const chartHeight = currentBounds.height - padding.top - padding.bottom;

    const xBinSize = (currentViewport.xMax - currentViewport.xMin) / bins;
    const yBinSize = (currentViewport.yMax - currentViewport.yMin) / bins;

    if (!isFinite(xBinSize) || !isFinite(yBinSize) || xBinSize <= 0 || yBinSize <= 0) {
      return;
    }

    const grid: number[][] = Array(bins)
      .fill(0)
      .map(() => Array(bins).fill(0));

    data.forEach((point) => {
      const xBin = Math.floor((point.timestamp - currentViewport.xMin) / xBinSize);
      const yBin = Math.floor((point.value - currentViewport.yMin) / yBinSize);

      if (xBin >= 0 && xBin < bins && yBin >= 0 && yBin < bins) {
        grid[yBin][xBin]++;
      }
    });

    const maxCount = Math.max(...grid.flat(), 1);
    const xBinSizePx = chartWidth / bins;
    const yBinSizePx = chartHeight / bins;

    const chartX = currentBounds.x + padding.left;
    const chartY = currentBounds.y + padding.top;

    // Draw heatmap cells
    grid.forEach((row, yIndex) => {
      row.forEach((count, xIndex) => {
        if (count > 0) {
          const x = chartX + xIndex * xBinSizePx;
          const y = chartY + yIndex * yBinSizePx;

          ctx.fillStyle = getColor(count, maxCount);
          ctx.fillRect(x, y, xBinSizePx, yBinSizePx);
        }
      });
    });
  }, [data, currentViewport, bins, getColor, canvasRef]);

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
