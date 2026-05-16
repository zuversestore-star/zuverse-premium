import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url');
  if (!url) {
    return new Response('Missing url parameter', { status: 400 });
  }

  const range = request.headers.get('range');
  const upstreamHeaders: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Referer': 'https://dramawave.dramabos.my.id/',
  };
  if (range) upstreamHeaders['Range'] = range;

  // Detect tipe file dari URL (sebelum query string)
  const cleanUrl = url.split('?')[0].toLowerCase();
  const isM3u8 = cleanUrl.endsWith('.m3u8');
  const isTs = cleanUrl.endsWith('.ts');
  const isMp4 = cleanUrl.endsWith('.mp4');
  const isSrt = cleanUrl.endsWith('.srt');

  console.log('🎬 PROXY:', { url: url.substring(0, 100), isM3u8, isTs, isMp4 });

  try {
    const upstream = await fetch(url, { headers: upstreamHeaders });

    if (!upstream.ok && upstream.status !== 206) {
      console.error('❌ Upstream error:', upstream.status, url.substring(0, 100));
      return new Response(`Upstream error: ${upstream.status}`, {
        status: upstream.status,
      });
    }

    const responseHeaders = new Headers();
    ['content-length', 'content-range', 'accept-ranges', 'cache-control'].forEach((h) => {
      const v = upstream.headers.get(h);
      if (v) responseHeaders.set(h, v);
    });

    if (!responseHeaders.has('accept-ranges')) {
      responseHeaders.set('accept-ranges', 'bytes');
    }

    // Set content-type berdasarkan ekstensi
    if (isM3u8) {
      responseHeaders.set('content-type', 'application/vnd.apple.mpegurl');
    } else if (isTs) {
      responseHeaders.set('content-type', 'video/mp2t');
    } else if (isSrt) {
      responseHeaders.set('content-type', 'application/x-subrip');
    } else if (isMp4) {
      responseHeaders.set('content-type', 'video/mp4');
    } else {
      const upstreamCT = upstream.headers.get('content-type');
      if (upstreamCT) responseHeaders.set('content-type', upstreamCT);
    }

    responseHeaders.set('access-control-allow-origin', '*');

    // Rewrite playlist m3u8
    if (isM3u8) {
      const text = await upstream.text();
      console.log('📺 M3U8 SAMPLE (first 400 chars):', text.substring(0, 400));

      // Base URL = path direktori upstream
      const upstreamBase = url.substring(0, url.lastIndexOf('/') + 1);

      const rewritten = text
        .split('\n')
        .map((line) => {
          const trimmed = line.trim();
          if (!trimmed) return line;
          // Skip semua tag yang dimulai dengan #, KECUALI yang ada URI di dalamnya
          if (trimmed.startsWith('#')) {
            // Handle URI="..." di tag #EXT-X-KEY, #EXT-X-MAP, dll
            return line.replace(/URI="([^"]+)"/g, (_match, uri) => {
              let absoluteUrl: string;
              if (uri.startsWith('http://') || uri.startsWith('https://')) {
                absoluteUrl = uri;
              } else {
                absoluteUrl = upstreamBase + uri;
              }
              return `URI="/api/video-proxy?url=${encodeURIComponent(absoluteUrl)}"`;
            });
          }
          // Baris URL (segment atau child playlist)
          let absoluteUrl: string;
          if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
            absoluteUrl = trimmed;
          } else {
            absoluteUrl = upstreamBase + trimmed;
          }
          return `/api/video-proxy?url=${encodeURIComponent(absoluteUrl)}`;
        })
        .join('\n');

      console.log('📺 M3U8 REWRITTEN (first 400 chars):', rewritten.substring(0, 400));

      return new Response(rewritten, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err: any) {
    console.error('❌ Proxy exception:', err.message);
    return new Response(`Proxy error: ${err.message}`, { status: 500 });
  }
}