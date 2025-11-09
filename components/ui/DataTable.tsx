'use client';

import React, { useMemo, useRef, useEffect, useState } from 'react';
import { useData } from '@/components/providers/DataProvider';
import { useVirtualization } from '@/hooks/useVirtualization';
import { DataPoint } from '@/lib/types';

const ITEM_HEIGHT = 40;

export default function DataTable() {
  const { data } = useData();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(400);
  const [scrollTop, setScrollTop] = useState(0);

  useEffect(() => {
    if (containerRef.current) {
      setContainerHeight(containerRef.current.clientHeight);
    }
  }, []);

  const { visibleItems, startIndex, totalHeight, offsetY } = useVirtualization(data, {
    itemHeight: ITEM_HEIGHT,
    containerHeight,
    overscan: 5,
    scrollTop,
    setScrollTop,
  });

  const handleScroll = (e: { currentTarget: HTMLDivElement }) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div style={{ padding: '1rem', backgroundColor: '#ffffff', borderRadius: '8px' }}>
      <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: '600' }}>
        Data Table ({data.length} points)
      </h3>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          height: '400px',
          overflow: 'auto',
          border: '1px solid #e5e7eb',
          borderRadius: '4px',
        }}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          <div style={{ transform: `translateY(${offsetY}px)` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead
                style={{
                  position: 'sticky',
                  top: 0,
                  backgroundColor: '#f9fafb',
                  zIndex: 1,
                }}
              >
                <tr>
                  <th
                    style={{
                      padding: '0.75rem',
                      textAlign: 'left',
                      borderBottom: '2px solid #e5e7eb',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                    }}
                  >
                    Timestamp
                  </th>
                  <th
                    style={{
                      padding: '0.75rem',
                      textAlign: 'left',
                      borderBottom: '2px solid #e5e7eb',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                    }}
                  >
                    Value
                  </th>
                  <th
                    style={{
                      padding: '0.75rem',
                      textAlign: 'left',
                      borderBottom: '2px solid #e5e7eb',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                    }}
                  >
                    Category
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((point: DataPoint, index: number) => (
                  <tr
                    key={`${point.timestamp}-${index}`}
                    style={{
                      borderBottom: '1px solid #e5e7eb',
                      backgroundColor: index % 2 === 0 ? '#ffffff' : '#f9fafb',
                    }}
                  >
                    <td style={{ padding: '0.75rem', fontSize: '0.875rem' }}>
                      {formatTimestamp(point.timestamp)}
                    </td>
                    <td style={{ padding: '0.75rem', fontSize: '0.875rem' }}>
                      {point.value.toFixed(2)}
                    </td>
                    <td style={{ padding: '0.75rem', fontSize: '0.875rem' }}>{point.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
