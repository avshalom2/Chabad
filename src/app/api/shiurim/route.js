import { NextResponse } from 'next/server';
import { getRabbiClassVideos } from '@/lib/youtube';
import { recentTanyaLessons } from '@/lib/articles';
import { lessonVideoId } from '@/lib/tanya';

export async function GET() {
  const [{ videos, error }, lessons] = await Promise.all([
    getRabbiClassVideos(),
    recentTanyaLessons().catch(() => []),
  ]);
  const links = new Map(lessons.map(({content, slug}) => [lessonVideoId(content), slug]));
  return NextResponse.json(
    { videos: videos.slice(0, 20).map(video => ({
      ...video, lessonSlug: links.get(video.videoId),
    })), error },
    { status: error ? 503 : 200 }
  );
}
