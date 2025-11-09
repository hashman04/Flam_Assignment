'use client';

import { useState, useEffect, useRef } from 'react';
import { PerformanceMetrics } from '@/lib/types';
import { PerformanceMonitor } from '@/lib/performanceUtils';

export function usePerformanceMonitor(enabled: boolean = true) {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 60,
    memoryUsage: 0,
    renderTime: 0,
    dataProcessingTime: 0,
    frameCount: 0,
    lastFrameTime: 0,
  });

  const monitorRef = useRef(new PerformanceMonitor());
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const updateMetrics = () => {
      monitorRef.current.tick();
      setMetrics(monitorRef.current.getMetrics());
      animationFrameRef.current = requestAnimationFrame(updateMetrics);
    };

    animationFrameRef.current = requestAnimationFrame(updateMetrics);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [enabled]);

  const startRender = () => monitorRef.current.startRender();
  const endRender = () => monitorRef.current.endRender();
  const startDataProcessing = () => monitorRef.current.startDataProcessing();
  const endDataProcessing = () => monitorRef.current.endDataProcessing();
  const reset = () => {
    monitorRef.current.reset();
    setMetrics(monitorRef.current.getMetrics());
  };

  return {
    metrics,
    startRender,
    endRender,
    startDataProcessing,
    endDataProcessing,
    reset,
  };
}
