'use client';

import { useMemo } from 'react';
import { useData } from '@/components/providers/DataProvider';
import { FilterOptions } from '@/lib/types';

export default function FilterPanel() {
  const { filterOptions, setFilterOptions, rawData } = useData();

  const availableCategories = useMemo(() => {
    const categories = new Set(rawData.map((point) => point.category));
    return Array.from(categories).sort();
  }, [rawData]);

  const valueRange = useMemo(() => {
    if (rawData.length === 0) return { min: 0, max: 100 };
    const values = rawData.map((point) => point.value);
    return {
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }, [rawData]);

  const handleCategoryToggle = (category: string) => {
    const newCategories = filterOptions.categories.includes(category)
      ? filterOptions.categories.filter((c) => c !== category)
      : [...filterOptions.categories, category];
    
    setFilterOptions({
      ...filterOptions,
      categories: newCategories,
    });
  };

  const handleValueRangeChange = (type: 'min' | 'max', value: number) => {
    setFilterOptions({
      ...filterOptions,
      valueRange: {
        ...filterOptions.valueRange,
        [type]: value,
      },
    });
  };

  return (
    <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '8px', marginBottom: '1rem' }}>
      <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: '600' }}>Filters</h3>
      
      <div style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '500' }}>
          Categories
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {availableCategories.map((category) => (
            <button
              key={category}
              onClick={() => handleCategoryToggle(category)}
              style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '4px',
                border: '1px solid #d1d5db',
                backgroundColor: filterOptions.categories.includes(category) ? '#3b82f6' : '#ffffff',
                color: filterOptions.categories.includes(category) ? '#ffffff' : '#333',
                cursor: 'pointer',
                fontSize: '0.875rem',
              }}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '500' }}>
          Value Range
        </label>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.8rem' }}>Min</label>
            <input
              type="number"
              value={filterOptions.valueRange.min}
              onChange={(e) => handleValueRangeChange('min', parseFloat(e.target.value) || 0)}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: '1px solid #d1d5db',
                fontSize: '0.875rem',
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.8rem' }}>Max</label>
            <input
              type="number"
              value={filterOptions.valueRange.max === Infinity ? '' : filterOptions.valueRange.max}
              onChange={(e) => handleValueRangeChange('max', parseFloat(e.target.value) || Infinity)}
              placeholder="No limit"
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: '1px solid #d1d5db',
                fontSize: '0.875rem',
              }}
            />
          </div>
        </div>
        <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#666' }}>
          Range: {valueRange.min.toFixed(2)} - {valueRange.max.toFixed(2)}
        </div>
      </div>

      <button
        onClick={() => {
          setFilterOptions({
            categories: [],
            timeRange: { start: 0, end: Date.now() },
            valueRange: { min: 0, max: Infinity },
          });
        }}
        style={{
          padding: '0.5rem 1rem',
          borderRadius: '4px',
          border: '1px solid #d1d5db',
          backgroundColor: '#ffffff',
          cursor: 'pointer',
          fontSize: '0.875rem',
        }}
      >
        Clear Filters
      </button>
    </div>
  );
}
