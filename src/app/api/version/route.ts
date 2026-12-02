import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// The deployment currently serving the site. Pages compare it with the version they were built with.
export function GET() {
  const version = process.env.VERCEL_GIT_COMMIT_SHA || 'dev';
  return NextResponse.json({ version }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
}
