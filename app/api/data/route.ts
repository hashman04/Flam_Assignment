import { NextResponse } from 'next/server';
import { dataGenerator } from '@/lib/dataGenerator';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const count = parseInt(searchParams.get('count') || '100', 10);
  const interval = parseInt(searchParams.get('interval') || '100', 10);

  const now = Date.now();
  const data = dataGenerator.generateBatch(now - count * interval, count, interval);

  return NextResponse.json({
    data,
    timestamp: now,
    count: data.length,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { count = 1, interval = 100 } = body;

    const now = Date.now();
    const data = dataGenerator.generateBatch(now - count * interval, count, interval);

    return NextResponse.json({
      data,
      timestamp: now,
      count: data.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
