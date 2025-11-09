import { DataPoint } from './types';

export class DataGenerator {
  private baseValue: number;
  private trend: number;
  private noiseLevel: number;
  private categories: string[];

  constructor() {
    this.baseValue = 100;
    this.trend = 0;
    this.noiseLevel = 10;
    this.categories = ['A', 'B', 'C', 'D', 'E'];
  }

  generateDataPoint(timestamp: number, category?: string): DataPoint {
    // Generate realistic time-series data with trends and noise
    const timeOffset = (timestamp % 3600000) / 3600000; // Hourly cycle
    const sineWave = Math.sin(timeOffset * Math.PI * 2);
    const cosineWave = Math.cos(timeOffset * Math.PI * 2);
    
    // Add trend that slowly changes
    this.trend += (Math.random() - 0.5) * 0.1;
    this.trend = Math.max(-5, Math.min(5, this.trend));
    
    // Combine components
    const value = this.baseValue + 
                  sineWave * 30 + 
                  cosineWave * 15 + 
                  this.trend * 10 + 
                  (Math.random() - 0.5) * this.noiseLevel;
    
    const selectedCategory = category || this.categories[Math.floor(Math.random() * this.categories.length)];
    
    return {
      timestamp,
      value: Math.max(0, value),
      category: selectedCategory,
      metadata: {
        noise: Math.random() * this.noiseLevel,
      },
    };
  }

  generateBatch(startTime: number, count: number, interval: number = 100): DataPoint[] {
    const points: DataPoint[] = [];
    for (let i = 0; i < count; i++) {
      points.push(this.generateDataPoint(startTime + i * interval));
    }
    return points;
  }

  setBaseValue(value: number): void {
    this.baseValue = value;
  }

  setNoiseLevel(level: number): void {
    this.noiseLevel = level;
  }

  setCategories(categories: string[]): void {
    this.categories = categories;
  }
}

export const dataGenerator = new DataGenerator();
