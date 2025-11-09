'use client';

import { useMemo } from 'react';
import { useData } from '@/components/providers/DataProvider';
import { AggregationPeriod } from '@/lib/types';

const aggregationPeriods: AggregationPeriod[] = [
  { label: 'No Aggregation', value: 0 },
  { label: '1 Minute', value: 60000 },
  { label: '5 Minutes', value: 300000 },
  { label: '1 Hour', value: 3600000 },
];

export default function TimeRangeSelector() {
  const { aggregationPeriod, setAggregationPeriod, rawData } = useData();

  const timeRange = useMemo(() => {
    if (rawData.length === 0) return { start: Date.now() - 3600000, end: Date.now() };
    const timestamps = rawData.map((point) => point.timestamp);
    return {
      start: Math.min(...timestamps),
      end: Math.max(...timestamps),
    };
  }, [rawData]);

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '8px', marginBottom: '1rem' }}>
      <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: '600' }}>Time Range & Aggregation</h3>
      
      <div style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '500' }}>
          Data Range
        </label>
        <div style={{ fontSize: '0.875rem', color: '#666' }}>
          {formatTime(timeRange.start)} - {formatTime(timeRange.end)}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#999', marginTop: '0.25rem' }}>
          {rawData.length} data points
        </div>
      </div>

      <div>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '500' }}>
          Aggregation Period
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {aggregationPeriods.map((period) => (
            <button
              key={period.label}
              onClick={() => setAggregationPeriod(period.value === 0 ? null : period)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '4px',
                border: '1px solid #d1d5db',
                backgroundColor:
                  (aggregationPeriod?.value === period.value) || (period.value === 0 && aggregationPeriod === null)
                    ? '#3b82f6'
                    : '#ffffff',
                color:
                  (aggregationPeriod?.value === period.value) || (period.value === 0 && aggregationPeriod === null)
                    ? '#ffffff'
                    : '#333',
                cursor: 'pointer',
                fontSize: '0.875rem',
              }}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
