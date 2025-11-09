import { ChartBounds, Viewport, DataPoint } from './types';

export interface CanvasConfig {
  padding: { top: number; right: number; bottom: number; left: number };
  gridColor: string;
  axisColor: string;
  textColor: string;
  backgroundColor: string;
}

export const defaultCanvasConfig: CanvasConfig = {
  padding: { top: 20, right: 20, bottom: 40, left: 60 },
  gridColor: '#e0e0e0',
  axisColor: '#333',
  textColor: '#666',
  backgroundColor: '#ffffff',
};

export function clearCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  backgroundColor: string = defaultCanvasConfig.backgroundColor
): void {
  // Save current state
  ctx.save();
  // Reset transformation
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Clear the entire canvas (use actual canvas dimensions, not CSS dimensions)
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);
  // Restore state
  ctx.restore();
}

export function drawGrid(
  ctx: CanvasRenderingContext2D,
  bounds: ChartBounds,
  viewport: Viewport,
  config: CanvasConfig = defaultCanvasConfig
): void {
  const { padding } = config;
  const chartWidth = bounds.width - padding.left - padding.right;
  const chartHeight = bounds.height - padding.top - padding.bottom;
  const chartX = bounds.x + padding.left;
  const chartY = bounds.y + padding.top;

  ctx.strokeStyle = config.gridColor;
  ctx.lineWidth = 1;

  // Horizontal grid lines
  const ySteps = 10;
  for (let i = 0; i <= ySteps; i++) {
    const y = chartY + (chartHeight / ySteps) * i;
    ctx.beginPath();
    ctx.moveTo(chartX, y);
    ctx.lineTo(chartX + chartWidth, y);
    ctx.stroke();
  }

  // Vertical grid lines
  const xSteps = 10;
  for (let i = 0; i <= xSteps; i++) {
    const x = chartX + (chartWidth / xSteps) * i;
    ctx.beginPath();
    ctx.moveTo(x, chartY);
    ctx.lineTo(x, chartY + chartHeight);
    ctx.stroke();
  }
}

export function drawAxes(
  ctx: CanvasRenderingContext2D,
  bounds: ChartBounds,
  viewport: Viewport,
  config: CanvasConfig = defaultCanvasConfig
): void {
  const { padding } = config;
  const chartWidth = bounds.width - padding.left - padding.right;
  const chartHeight = bounds.height - padding.top - padding.bottom;
  const chartX = bounds.x + padding.left;
  const chartY = bounds.y + padding.top;

  ctx.strokeStyle = config.axisColor;
  ctx.lineWidth = 2;
  ctx.fillStyle = config.textColor;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // X-axis
  ctx.beginPath();
  ctx.moveTo(chartX, chartY + chartHeight);
  ctx.lineTo(chartX + chartWidth, chartY + chartHeight);
  ctx.stroke();

  // Y-axis
  ctx.beginPath();
  ctx.moveTo(chartX, chartY);
  ctx.lineTo(chartX, chartY + chartHeight);
  ctx.stroke();

  // X-axis labels
  const xSteps = 10;
  const xRange = viewport.xMax - viewport.xMin;
  for (let i = 0; i <= xSteps; i++) {
    const x = chartX + (chartWidth / xSteps) * i;
    const value = viewport.xMin + (xRange / xSteps) * i;
    const date = new Date(value);
    const label = `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    
    ctx.save();
    ctx.translate(x, chartY + chartHeight + 20);
    ctx.rotate(-Math.PI / 4);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  // Y-axis labels
  const ySteps = 10;
  const yRange = viewport.yMax - viewport.yMin;
  ctx.textAlign = 'right';
  for (let i = 0; i <= ySteps; i++) {
    const y = chartY + (chartHeight / ySteps) * i;
    const value = viewport.yMax - (yRange / ySteps) * i;
    ctx.fillText(value.toFixed(0), chartX - 10, y);
  }
}

export function worldToScreen(
  worldX: number,
  worldY: number,
  bounds: ChartBounds,
  viewport: Viewport,
  config: CanvasConfig = defaultCanvasConfig
): { x: number; y: number } {
  const { padding } = config;
  const chartWidth = bounds.width - padding.left - padding.right;
  const chartHeight = bounds.height - padding.top - padding.bottom;
  const chartX = bounds.x + padding.left;
  const chartY = bounds.y + padding.top;

  const xRange = viewport.xMax - viewport.xMin;
  const yRange = viewport.yMax - viewport.yMin;

  const screenX = chartX + ((worldX - viewport.xMin) / xRange) * chartWidth;
  const screenY = chartY + chartHeight - ((worldY - viewport.yMin) / yRange) * chartHeight;

  return { x: screenX, y: screenY };
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  bounds: ChartBounds,
  viewport: Viewport,
  config: CanvasConfig = defaultCanvasConfig
): { x: number; y: number } {
  const { padding } = config;
  const chartWidth = bounds.width - padding.left - padding.right;
  const chartHeight = bounds.height - padding.top - padding.bottom;
  const chartX = bounds.x + padding.left;
  const chartY = bounds.y + padding.top;

  const xRange = viewport.xMax - viewport.xMin;
  const yRange = viewport.yMax - viewport.yMin;

  const worldX = viewport.xMin + ((screenX - chartX) / chartWidth) * xRange;
  const worldY = viewport.yMin + ((chartY + chartHeight - screenY) / chartHeight) * yRange;

  return { x: worldX, y: worldY };
}

export function calculateViewport(data: DataPoint[]): Viewport {
  if (data.length === 0) {
    const now = Date.now();
    return {
      xMin: now - 3600000,
      xMax: now,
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

  // Add padding
  const xRange = xMax - xMin || 3600000; // Default to 1 hour if all same
  const yRange = yMax - yMin || 100; // Default to 100 if all same

  return {
    xMin: xMin - xRange * 0.05,
    xMax: xMax + xRange * 0.05,
    yMin: Math.max(0, yMin - yRange * 0.1),
    yMax: yMax + yRange * 0.1,
  };
}
