'use client';

import { usePerformanceMonitor } from '@/hooks/usePerformanceMonitor';
import { useData } from '@/components/providers/DataProvider';

export default function PerformanceMonitor() {
  const { metrics, reset } = usePerformanceMonitor(true);
  const { dataCount, filteredCount } = useData();

  const getFpsColor = (fps: number) => {
    if (fps >= 55) return '#10b981'; // green
    if (fps >= 30) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: '1rem',
        right: '1rem',
        padding: '1rem',
        backgroundColor: '#ffffff',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        zIndex: 1000,
        minWidth: '200px',
      }}
    >
      <div style={{ marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>
        Performance Metrics
      </div>
      
      <div style={{ marginBottom: '0.75rem' }}>
        <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>FPS</div>
        <div
          style={{
            fontSize: '1.5rem',
            fontWeight: '700',
            color: getFpsColor(metrics.fps),
          }}
        >
          {metrics.fps.toFixed(1)}
        </div>
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>
          Render Time
        </div>
        <div style={{ fontSize: '1rem', fontWeight: '600' }}>
          {metrics.renderTime.toFixed(2)} ms
        </div>
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>
          Data Processing
        </div>
        <div style={{ fontSize: '1rem', fontWeight: '600' }}>
          {metrics.dataProcessingTime.toFixed(2)} ms
        </div>
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>
          Memory Usage
        </div>
        <div style={{ fontSize: '1rem', fontWeight: '600' }}>
          {metrics.memoryUsage.toFixed(2)} MB
        </div>
      </div>

      <div style={{ marginBottom: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e5e7eb' }}>
        <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>
          Data Points
        </div>
        <div style={{ fontSize: '0.875rem' }}>
          <div>Total: {dataCount.toLocaleString()}</div>
          <div>Filtered: {filteredCount.toLocaleString()}</div>
        </div>
      </div>

      <button
        onClick={reset}
        style={{
          width: '100%',
          padding: '0.5rem',
          marginTop: '0.5rem',
          borderRadius: '4px',
          border: '1px solid #d1d5db',
          backgroundColor: '#f9fafb',
          cursor: 'pointer',
          fontSize: '0.875rem',
        }}
      >
        Reset Metrics
      </button>
    </div>
  );
}
