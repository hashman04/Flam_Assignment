'use client';

import { Suspense, useMemo, useState } from 'react';
import { DataProvider } from '@/components/providers/DataProvider';
import LineChart from '@/components/charts/LineChart';
import BarChart from '@/components/charts/BarChart';
import ScatterPlot from '@/components/charts/ScatterPlot';
import Heatmap from '@/components/charts/Heatmap';
import FilterPanel from '@/components/controls/FilterPanel';
import TimeRangeSelector from '@/components/controls/TimeRangeSelector';
import DataTable from '@/components/ui/DataTable';
import PerformanceMonitor from '@/components/ui/PerformanceMonitor';
import { useData } from '@/components/providers/DataProvider';
import { Viewport } from '@/lib/types';

function DashboardContent() {
  const { data, isPaused, toggle, clearData, addBatch, viewport, setViewport } = useData();
  const [selectedChart, setSelectedChart] = useState<'line' | 'bar' | 'scatter' | 'heatmap'>('line');

  const chartViewport = useMemo(() => {
    if (viewport) return viewport;
    if (data.length === 0) {
      return {
        xMin: Date.now() - 3600000,
        xMax: Date.now(),
        yMin: 0,
        yMax: 100,
      };
    }
    const timestamps = data.map((d) => d.timestamp);
    const values = data.map((d) => d.value);
    const xMin = Math.min(...timestamps);
    const xMax = Math.max(...timestamps);
    const yMin = Math.min(...values);
    const yMax = Math.max(...values);
    
    // Add padding similar to calculateViewport
    const xRange = xMax - xMin || 3600000; // Default to 1 hour if all same
    const yRange = yMax - yMin || 100; // Default to 100 if all same
    
    return {
      xMin: xMin - xRange * 0.05,
      xMax: xMax + xRange * 0.05,
      yMin: Math.max(0, yMin - yRange * 0.1),
      yMax: yMax + yRange * 0.1,
    };
  }, [data, viewport]);

  const handleViewportChange = (newViewport: Viewport) => {
    setViewport(newViewport);
  };

  const renderChart = () => {
    const chartProps = {
      data,
      viewport: chartViewport,
      onViewportChange: handleViewportChange,
      height: 400,
    };

    switch (selectedChart) {
      case 'line':
        return <LineChart {...chartProps} color="#3b82f6" />;
      case 'bar':
        return <BarChart {...chartProps} color="#10b981" />;
      case 'scatter':
        return <ScatterPlot {...chartProps} color="#f59e0b" />;
      case 'heatmap':
        return <Heatmap {...chartProps} />;
      default:
        return <LineChart {...chartProps} color="#3b82f6" />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', padding: '1rem' }}>
      <PerformanceMonitor />
      
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <header style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '0.5rem' }}>
            Performance Dashboard
          </h1>
          <p style={{ color: '#666', marginBottom: '1rem' }}>
            Real-time data visualization with 10,000+ data points at 60fps
          </p>
          
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              onClick={toggle}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                backgroundColor: isPaused ? '#10b981' : '#ef4444',
                color: '#ffffff',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              {isPaused ? 'Resume' : 'Pause'}
            </button>
            
            <button
              onClick={clearData}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Clear Data
            </button>
            
            <button
              onClick={() => addBatch(1000)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Add 1000 Points
            </button>

            <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
              {(['line', 'bar', 'scatter', 'heatmap'] as const).map((chartType) => (
                <button
                  key={chartType}
                  onClick={() => setSelectedChart(chartType)}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '6px',
                    border: '1px solid #d1d5db',
                    backgroundColor: selectedChart === chartType ? '#3b82f6' : '#ffffff',
                    color: selectedChart === chartType ? '#ffffff' : '#333',
                    cursor: 'pointer',
                    fontWeight: '500',
                    textTransform: 'capitalize',
                  }}
                >
                  {chartType}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <FilterPanel />
            <TimeRangeSelector />
          </div>
          
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '1rem' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>
              {selectedChart.charAt(0).toUpperCase() + selectedChart.slice(1)} Chart
            </h2>
            {renderChart()}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '1rem' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>
              Line Chart
            </h2>
            <LineChart data={data} viewport={chartViewport} onViewportChange={handleViewportChange} height={300} />
          </div>
          
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '1rem' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>
              Bar Chart
            </h2>
            <BarChart data={data} viewport={chartViewport} onViewportChange={handleViewportChange} height={300} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '1rem' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>
              Scatter Plot
            </h2>
            <ScatterPlot data={data} viewport={chartViewport} onViewportChange={handleViewportChange} height={300} />
          </div>
          
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '1rem' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>
              Heatmap
            </h2>
            <Heatmap data={data} viewport={chartViewport} onViewportChange={handleViewportChange} height={300} />
          </div>
        </div>

        <DataTable />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DataProvider>
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>}>
        <DashboardContent />
      </Suspense>
    </DataProvider>
  );
}
