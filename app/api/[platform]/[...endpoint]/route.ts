import { NextRequest, NextResponse } from 'next/server';
import { fetchFromPlatform } from '@/lib/api/client';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ platform: string; endpoint: string[] }> }
) {
  const { platform, endpoint } = await context.params;
  const searchParams = Object.fromEntries(request.nextUrl.searchParams);

  try {
    // ============ DRAMAWAVE ADAPTER ============
    if (platform === 'dramawave') {
      const action = endpoint[0];

      if (action === 'homepage') {
        const raw = await fetchFromPlatform('dramawave', '/api/v1/homepage', {});
        const seen = new Set<string>();
        const records = (raw?.data || []).flatMap((mod: any) =>
          (mod.items || []).filter((item: any) => {
            if (!item.playlet_id || seen.has(item.playlet_id)) return false;
            seen.add(item.playlet_id);
            return true;
          }).map((item: any) => ({
            book_id: item.playlet_id,
            bookId: item.playlet_id,
            bookName: item.name,
            coverWap: item.cover,
            cover: item.cover,
            introduction: item.desc,
            chapterCount: item.episode_count,
          }))
        );
        return NextResponse.json({
          banners: [],
          sections: [],
          recommendList: { records },
        });
      }

      if (action === 'detail') {
        const bookId = searchParams.bookId;
        const raw = await fetchFromPlatform(
          'dramawave',
          `/api/v1/drama/${bookId}`,
          {}
        );
        const d = raw?.data || {};
        const firstEp = d.items?.[0] || {};
        return NextResponse.json({
          bookId,
          bookName: firstEp.name || 'Drama',
          coverWap: d.cover,
          cover: d.cover,
          introduction: `${d.episode_count || 0} episode tersedia`,
          chapterCount: d.episode_count,
        });
      }

      if (action === 'allepisode') {
        const bookId = searchParams.bookId;
        const raw = await fetchFromPlatform(
          'dramawave',
          `/api/v1/drama/${bookId}`,
          {}
        );
        const items = raw?.data?.items || [];
        const episodes = items.map((ep: any) => ({
          chapterId: ep.id,
          chapterName: `EP ${ep.serial_number}`,
          chapterIndex: ep.serial_number,
          videoUrl: ep.m3u8_path,
          isCharge: ep.video_type !== 'free',
          subtitles: ep.subtitle_list,
        }));
        return NextResponse.json(episodes);
      }

      if (action === 'recommend') {
        const raw = await fetchFromPlatform('dramawave', '/api/v1/recommend', {});
        const items = raw?.data?.items || raw?.items || [];
        const seen = new Set<string>();
        const records = items
          .filter((item: any) => {
            if (!item.playlet_id || seen.has(item.playlet_id)) return false;
            seen.add(item.playlet_id);
            return true;
          })
          .map((item: any) => ({
            book_id: item.playlet_id,
            bookId: item.playlet_id,
            bookName: item.name,
            coverWap: item.cover,
            cover: item.cover,
            introduction: item.desc,
            chapterCount: item.episode_count,
          }));
        return NextResponse.json({ records });
      }

      if (action === 'anime') {
        const raw = await fetchFromPlatform('dramawave', '/api/v1/anime', {});
        const items = raw?.data?.items || raw?.items || [];
        const seen = new Set<string>();
        const records = items
          .filter((item: any) => {
            if (!item.playlet_id || seen.has(item.playlet_id)) return false;
            seen.add(item.playlet_id);
            return true;
          })
          .map((item: any) => ({
            book_id: item.playlet_id,
            bookId: item.playlet_id,
            bookName: item.name,
            coverWap: item.cover,
            cover: item.cover,
            introduction: item.desc,
            chapterCount: item.episode_count,
          }));
        return NextResponse.json({ records });
      }

      if (action === 'search') {
        const keyword = searchParams.q || searchParams.keyword || '';
        const page = searchParams.page || '1';

        if (!keyword) {
          return NextResponse.json({ results: [], keyword: '', page });
        }

        const raw = await fetchFromPlatform('dramawave', '/api/search', {
          q: keyword,
          lang: 'in',
          page,
        });

        const items =
          raw?.list || raw?.data?.list || raw?.data?.items || raw?.items || [];

        const seen = new Set<string>();
        const results = (Array.isArray(items) ? items : [])
          .filter((item: any) => {
            if (!item?.id || seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          })
          .map((item: any) => ({
            book_id: item.id,
            bookId: item.id,
            bookName: item.name,
            coverWap: item.cover,
            cover: item.cover,
            introduction: item.desc,
            chapterCount: item.episode_count,
          }));

        return NextResponse.json({ results, keyword, page });
      }
    }

    // ============ DEFAULT (DramaBox dll) ============
    const endpointPath = '/api/v1/' + endpoint.join('/');
    const data = await fetchFromPlatform(platform, endpointPath, searchParams);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}