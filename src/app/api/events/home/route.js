import { homepageEvents } from '@/lib/events';

export async function GET() {
  return Response.json(await homepageEvents(), { headers: { 'Cache-Control': 'no-store' } });
}
