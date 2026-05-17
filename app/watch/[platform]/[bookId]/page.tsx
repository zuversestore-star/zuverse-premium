import Link from 'next/link';
import EpisodePlayer from './EpisodePlayer';

type Props = {
  params: Promise<{ platform: string; bookId: string }>;
};

// Base URL: localhost pas development, domain asli pas production
const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000');

export default async function DetailPage({ params }: Props) {
  const { platform, bookId } = await params;

  // Fetch detail drama + list episode
  const [detailRes, episodesRes] = await Promise.all([
    fetch(
      `${BASE_URL}/api/${platform}/detail?bookId=${bookId}`,
      { cache: 'no-store' },
    ),
    fetch(
      `${BASE_URL}/api/${platform}/allepisode?bookId=${bookId}`,
      { cache: 'no-store' },
    ),
  ]);

  const detail = await detailRes.json();
  const episodesData = await episodesRes.json();

  // Flexible response structure
  const drama =
    detail?.data ||
    detail?.bookInfo ||
    detail;

  const episodes = Array.isArray(episodesData)
    ? episodesData
    : episodesData?.data ||
      episodesData?.chapterList ||
      episodesData?.list ||
      [];

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#000',
        color: '#fff',
        padding: '24px',
      }}
    >
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        {/* BACK */}
        <Link
          href={`/watch/${platform}`}
          style={{
            color: '#888',
            textDecoration: 'none',
            fontSize: '14px',
          }}
        >
          ← Kembali
        </Link>

        {/* DETAIL */}
        <div
          style={{
            display: 'flex',
            gap: '24px',
            margin: '24px 0',
            flexWrap: 'wrap',
          }}
        >
          {drama?.coverWap && (
            <img
              src={drama.coverWap}
              alt={drama.bookName}
              style={{
                width: '220px',
                borderRadius: '12px',
                objectFit: 'cover',
              }}
            />
          )}

          <div style={{ flex: 1, minWidth: '250px' }}>
            <h1
              style={{
                fontSize: '30px',
                marginBottom: '12px',
                fontWeight: 700,
              }}
            >
              {drama?.bookName || 'Loading...'}
            </h1>

            <p
              style={{
                color: '#aaa',
                fontSize: '14px',
                lineHeight: 1.7,
              }}
            >
              {drama?.introduction}
            </p>
          </div>
        </div>

        {/* EPISODE TITLE */}
        <h2
          style={{
            fontSize: '22px',
            marginTop: '36px',
            marginBottom: '16px',
            fontWeight: 700,
          }}
        >
          Episode ({episodes.length})
        </h2>

        {/* PLAYER */}
        <EpisodePlayer episodes={episodes} />

        {/* DEBUG */}
        {episodes.length === 0 && (
          <pre
            style={{
              background: '#111',
              padding: '16px',
              fontSize: '11px',
              marginTop: '24px',
              overflow: 'auto',
              borderRadius: '10px',
            }}
          >
            {JSON.stringify(
              episodesData,
              null,
              2
            ).slice(0, 2000)}
          </pre>
        )}
      </div>
    </div>
  );
}