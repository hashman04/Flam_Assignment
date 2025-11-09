'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { DataPoint, FilterOptions, AggregationPeriod } from '@/lib/types';
import { dataGenerator } from '@/lib/dataGenerator';

interface UseDataStreamOptions {
  updateInterval?: number; // milliseconds
  maxPoints?: number;
  initialPoints?: number;
}

export function useDataStream(options: UseDataStreamOptions = {}) {
  const { updateInterval = 100, maxPoints = 10000, initialPoints = 1000 } = options;
  
  const [data, setData] = useState<DataPoint[]>(() => {
    const now = Date.now();
    return dataGenerator.generateBatch(now - initialPoints * updateInterval, initialPoints, updateInterval);
  });

  const [isPaused, setIsPaused] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>(() => {
    const now = Date.now();
    return {
      categories: [],
      timeRange: { start: 0, end: now + 86400000 }, // Allow future timestamps too
      valueRange: { min: 0, max: Infinity },
    };
  });
  const [aggregationPeriod, setAggregationPeriod] = useState<AggregationPeriod | null>(null);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const addDataPoint = useCallback(() => {
    if (isPaused) return;

    setData((prevData) => {
      const newPoint = dataGenerator.generateDataPoint(Date.now());
      const updatedData = [...prevData, newPoint];
      
      // Keep only the most recent maxPoints
      if (updatedData.length > maxPoints) {
        return updatedData.slice(-maxPoints);
      }
      
      return updatedData;
    });
  }, [isPaused, maxPoints]);

  useEffect(() => {
    if (isPaused) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(addDataPoint, updateInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPaused, updateInterval, addDataPoint]);

  const filteredData = useMemo(() => {
    let result = data;

    // Filter by categories
    if (filterOptions.categories.length > 0) {
      result = result.filter((point) => filterOptions.categories.includes(point.category));
    }

    // Filter by time range (only if both start and end are set and valid)
    if (filterOptions.timeRange.start > 0 && filterOptions.timeRange.end > 0) {
      result = result.filter(
        (point) =>
          point.timestamp >= filterOptions.timeRange.start &&
          point.timestamp <= filterOptions.timeRange.end
      );
    }

    // Filter by value range
    result = result.filter(
      (point) =>
        point.value >= filterOptions.valueRange.min &&
        point.value <= filterOptions.valueRange.max
    );

    return result;
  }, [data, filterOptions]);

  const aggregatedData = useMemo(() => {
    if (!aggregationPeriod || filteredData.length === 0) {
      return filteredData;
    }

    const buckets = new Map<number, DataPoint[]>();
    const periodMs = aggregationPeriod.value;

    filteredData.forEach((point) => {
      const bucketKey = Math.floor(point.timestamp / periodMs) * periodMs;
      if (!buckets.has(bucketKey)) {
        buckets.set(bucketKey, []);
      }
      buckets.get(bucketKey)!.push(point);
    });

    const aggregated: DataPoint[] = [];
    buckets.forEach((points, bucketKey) => {
      const avgValue = points.reduce((sum, p) => sum + p.value, 0) / points.length;
      aggregated.push({
        timestamp: bucketKey,
        value: avgValue,
        category: points[0].category,
        metadata: {
          count: points.length,
          min: Math.min(...points.map((p) => p.value)),
          max: Math.max(...points.map((p) => p.value)),
        },
      });
    });

    return aggregated.sort((a, b) => a.timestamp - b.timestamp);
  }, [filteredData, aggregationPeriod]);

  const pause = useCallback(() => setIsPaused(true), []);
  const resume = useCallback(() => setIsPaused(false), []);
  const toggle = useCallback(() => setIsPaused((prev) => !prev), []);

  const clearData = useCallback(() => {
    setData([]);
  }, []);

  const addBatch = useCallback((count: number) => {
    const now = Date.now();
    const newPoints = dataGenerator.generateBatch(now - count * updateInterval, count, updateInterval);
    setData((prevData) => [...prevData, ...newPoints].slice(-maxPoints));
  }, [updateInterval, maxPoints]);

  return {
    data: aggregatedData,
    rawData: filteredData,
    isPaused,
    pause,
    resume,
    toggle,
    clearData,
    addBatch,
    filterOptions,
    setFilterOptions,
    aggregationPeriod,
    setAggregationPeriod,
    dataCount: data.length,
    filteredCount: filteredData.length,
  };
}
