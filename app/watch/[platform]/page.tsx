import PlatformPageClient from './PlatformPageClient';
import DramaWavePageClient from './DramaWavePageClient';

type Props = {
  params: Promise<{ platform: string }>;
};

// Base URL: localhost pas development, domain asli pas production
const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000');

async function safeFetch(url: string): Promise<any[]> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.recommendList?.records)) return data.recommendList.records;
    if (Array.isArray(data?.records)) return data.records;
    if (Array.isArray(data?.banners)) return data.banners;
    return [];
  } catch (err) {
    console.error(`Failed to fetch ${url}:`, err);
    return [];
  }
}

function dedupe(dramas: any[]): any[] {
  const seen = new Set<string>();
  const unique: any[] = [];
  for (const d of dramas) {
    const id = d?.bookId || d?.book_id;
    if (id && !seen.has(id)) {
      seen.add(id);
      unique.push(d);
    }
  }
  return unique;
}

export default async function PlatformPage({ params }: Props) {
  const { platform } = await params;

  if (platform === 'dramawave') {
    const [homeRes, recommendRes] = await Promise.all([
      fetch(`${BASE_URL}/api/${platform}/homepage`, { cache: 'no-store' }),
      fetch(`${BASE_URL}/api/${platform}/recommend`, { cache: 'no-store' }),
    ]);
    const homeData = await homeRes.json();
    const recommendData = await recommendRes.json();

    const allHome = homeData?.recommendList?.records || [];
    const recommendations = recommendData?.records || [];
    const featured = recommendations[0] || allHome[0] || null;
    const comingSoon = allHome.slice(0, 10);

    return (
      <DramaWavePageClient
        platform={platform}
        featured={featured}
        comingSoon={comingSoon}
        recommendations={recommendations}
      />
    );
  }

  // DramaBox dkk — fetch dari banyak endpoint biar drama banyak
  const [homepage, latest, foryou, dubbed] = await Promise.all([
    safeFetch(`${BASE_URL}/api/${platform}/homepage`),
    safeFetch(`${BASE_URL}/api/${platform}/latest`),
    safeFetch(`${BASE_URL}/api/${platform}/foryou`),
    safeFetch(`${BASE_URL}/api/${platform}/dubbed`),
  ]);

  const dramas = dedupe([...homepage, ...latest, ...foryou, ...dubbed]);

  console.log(`[${platform}] homepage:${homepage.length} latest:${latest.length} foryou:${foryou.length} dubbed:${dubbed.length} → unique:${dramas.length}`);

  return <PlatformPageClient platform={platform} dramas={dramas} />;
}