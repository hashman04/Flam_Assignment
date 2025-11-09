'use client';

import React, { createContext, useContext, ReactNode, useState } from 'react';
import { DataPoint, FilterOptions, AggregationPeriod, Viewport } from '@/lib/types';
import { useDataStream } from '@/hooks/useDataStream';

interface DataContextValue {
  data: DataPoint[];
  rawData: DataPoint[];
  isPaused: boolean;
  pause: () => void;
  resume: () => void;
  toggle: () => void;
  clearData: () => void;
  addBatch: (count: number) => void;
  filterOptions: FilterOptions;
  setFilterOptions: (options: FilterOptions) => void;
  aggregationPeriod: AggregationPeriod | null;
  setAggregationPeriod: (period: AggregationPeriod | null) => void;
  dataCount: number;
  filteredCount: number;
  viewport: Viewport | null;
  setViewport: (viewport: Viewport | null) => void;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const dataStream = useDataStream({
    updateInterval: 100,
    maxPoints: 10000,
    initialPoints: 1000,
  });

  const [viewport, setViewport] = useState<Viewport | null>(null);

  return (
    <DataContext.Provider
      value={{
        ...dataStream,
        viewport,
        setViewport,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
