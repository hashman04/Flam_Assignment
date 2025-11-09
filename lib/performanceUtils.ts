import { PerformanceMetrics } from './types';

export class PerformanceMonitor {
  private frameCount: number = 0;
  private lastFrameTime: number = performance.now();
  private fps: number = 60;
  private frameTimes: number[] = [];
  private readonly maxFrameTimeHistory = 60;

  private renderStartTime: number = 0;
  private renderTime: number = 0;
  private dataProcessingStartTime: number = 0;
  private dataProcessingTime: number = 0;

  startRender(): void {
    this.renderStartTime = performance.now();
  }

  endRender(): void {
    this.renderTime = performance.now() - this.renderStartTime;
  }

  startDataProcessing(): void {
    this.dataProcessingStartTime = performance.now();
  }

  endDataProcessing(): void {
    this.dataProcessingTime = performance.now() - this.dataProcessingStartTime;
  }

  tick(): void {
    const now = performance.now();
    const deltaTime = now - this.lastFrameTime;
    
    this.frameCount++;
    this.frameTimes.push(deltaTime);
    
    if (this.frameTimes.length > this.maxFrameTimeHistory) {
      this.frameTimes.shift();
    }
    
    // Calculate FPS from average frame time
    if (this.frameTimes.length > 0) {
      const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.fps = 1000 / avgFrameTime;
    }
    
    this.lastFrameTime = now;
  }

  getMetrics(): PerformanceMetrics {
    // Get memory usage if available
    const memoryUsage = (performance as any).memory
      ? (performance as any).memory.usedJSHeapSize / 1048576 // Convert to MB
      : 0;

    return {
      fps: Math.round(this.fps * 10) / 10,
      memoryUsage: Math.round(memoryUsage * 10) / 10,
      renderTime: Math.round(this.renderTime * 10) / 10,
      dataProcessingTime: Math.round(this.dataProcessingTime * 10) / 10,
      frameCount: this.frameCount,
      lastFrameTime: this.lastFrameTime,
    };
  }

  reset(): void {
    this.frameCount = 0;
    this.frameTimes = [];
    this.fps = 60;
    this.renderTime = 0;
    this.dataProcessingTime = 0;
  }
}

export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return function (this: any, ...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return function (this: any, ...args: Parameters<T>) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}
