'use client';

import Link from 'next/link';
import { useState, useMemo, useEffect } from 'react';

type Drama = {
  bookId?: string;
  book_id?: string;
  bookName?: string;
  coverWap?: string;
  cover?: string;
  introduction?: string;
  chapterCount?: number;
};

const DRAMA_KEYWORDS = [
  'cinta', 'suami', 'istri', 'putri', 'bos', 'ceo', 'mantan', 'pernikahan',
  'kontrak', 'rahasia', 'balas', 'dendam', 'takdir', 'kembali', 'janji',
  'pangeran', 'raja', 'dokter', 'pengusaha', 'keluarga', 'identitas',
  'kerajaan', 'cerai', 'miliarder', 'kaya', 'cinderella', 'terlarang',
];

const ANIME_KEYWORDS = [
  'anime', 'fantasi', 'petualangan', 'pahlawan', 'iblis', 'dewa',
  'kultivasi', 'naga', 'pedang', 'sihir', 'roh', 'abadi', 'legenda',
  'perang', 'prajurit', 'monster', 'kekuatan', 'reinkarnasi',
];

export default function DramaWavePageClient({
  platform,
  featured,
  comingSoon,
  recommendations,
}: {
  platform: string;
  featured: Drama | null;
  comingSoon: Drama[];
  recommendations: Drama[];
}) {
  const [tab, setTab] = useState<'drama' | 'anime'>('drama');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [animeList, setAnimeList] = useState<Drama[]>([]);
  const [animeLoading, setAnimeLoading] = useState(false);
  const [animeFetched, setAnimeFetched] = useState(false);

  // Search via API
  const [searchResults, setSearchResults] = useState<Drama[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchPage, setSearchPage] = useState(1);
  const [hasMoreSearch, setHasMoreSearch] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Extra dramas (load more tab biasa)
  const [extraDrama, setExtraDrama] = useState<Drama[]>([]);
  const [extraAnime, setExtraAnime] = useState<Drama[]>([]);
  const [dramaKwIdx, setDramaKwIdx] = useState(0);
  const [animeKwIdx, setAnimeKwIdx] = useState(0);
  const [hasMoreTab, setHasMoreTab] = useState(true);

  // Lazy fetch anime
  useEffect(() => {
    if (tab === 'anime' && !animeFetched) {
      setAnimeLoading(true);
      fetch(`/api/${platform}/anime`)
        .then((r) => r.json())
        .then((data) => {
          setAnimeList(data?.records || []);
          setAnimeFetched(true);
        })
        .catch(() => setAnimeList([]))
        .finally(() => setAnimeLoading(false));
    }
  }, [tab, animeFetched, platform]);

  // Reset hasMoreTab pas ganti tab
  useEffect(() => {
    setHasMoreTab(true);
  }, [tab]);

  // SEARCH via API debounce
  useEffect(() => {
    if (!search.trim()) {
      setSearchResults(null);
      setIsSearching(false);
      setSearchPage(1);
      setHasMoreSearch(false);
      return;
    }
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/${platform}/search?q=${encodeURIComponent(search.trim())}&page=1`
        );
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        const results: Drama[] = Array.isArray(data)
          ? data
          : data?.results || data?.records || data?.list || [];
        setSearchResults(results);
        setSearchPage(1);
        setHasMoreSearch(results.length >= 10);
      } catch (err) {
        console.error('Search error:', err);
        setSearchResults([]);
        setHasMoreSearch(false);
      } finally {
        setIsSearching(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [search, platform]);

  // LOAD MORE search
  const handleLoadMoreSearch = async () => {
    if (isLoadingMore || !hasMoreSearch) return;
    setIsLoadingMore(true);
    const nextPage = searchPage + 1;
    try {
      const res = await fetch(
        `/api/${platform}/search?q=${encodeURIComponent(
          search.trim()
        )}&page=${nextPage}`
      );
      if (!res.ok) throw new Error('Load more failed');
      const data = await res.json();
      const newResults: Drama[] = Array.isArray(data)
        ? data
        : data?.results || data?.records || data?.list || [];
      if (newResults.length === 0) {
        setHasMoreSearch(false);
      } else {
        setSearchResults((prev) => {
          if (!prev) return newResults;
          const ids = new Set(prev.map((d) => d.bookId || d.book_id));
          return [...prev, ...newResults.filter((d) => !ids.has(d.bookId || d.book_id))];
        });
        setSearchPage(nextPage);
        setHasMoreSearch(newResults.length >= 10);
      }
    } catch (err) {
      console.error('Load more search error:', err);
      setHasMoreSearch(false);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // LOAD MORE tab Drama / Anime (pakai trik keyword search)
  const handleLoadMoreTab = async () => {
    if (isLoadingMore || !hasMoreTab) return;
    setIsLoadingMore(true);

    const keywords = tab === 'drama' ? DRAMA_KEYWORDS : ANIME_KEYWORDS;
    const idx = tab === 'drama' ? dramaKwIdx : animeKwIdx;

    if (idx >= keywords.length) {
      setHasMoreTab(false);
      setIsLoadingMore(false);
      return;
    }

    try {
      const keyword = keywords[idx];
      const res = await fetch(
        `/api/${platform}/search?q=${encodeURIComponent(keyword)}&page=1`
      );
      if (!res.ok) throw new Error('Load more failed');
      const data = await res.json();
      const newResults: Drama[] = Array.isArray(data)
        ? data
        : data?.results || data?.records || data?.list || [];

      if (tab === 'drama') {
        setDramaKwIdx(idx + 1);
        const existing = new Set([
          ...recommendations.map((d) => d.bookId || d.book_id),
          ...extraDrama.map((d) => d.bookId || d.book_id),
        ]);
        setExtraDrama((prev) => [
          ...prev,
          ...newResults.filter((d) => !existing.has(d.bookId || d.book_id)),
        ]);
      } else {
        setAnimeKwIdx(idx + 1);
        const existing = new Set([
          ...animeList.map((d) => d.bookId || d.book_id),
          ...extraAnime.map((d) => d.bookId || d.book_id),
        ]);
        setExtraAnime((prev) => [
          ...prev,
          ...newResults.filter((d) => !existing.has(d.bookId || d.book_id)),
        ]);
      }

      if (idx + 1 >= keywords.length) setHasMoreTab(false);
    } catch (err) {
      console.error('Load more tab error:', err);
      setHasMoreTab(false);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const sourceList =
    tab === 'drama'
      ? [...recommendations, ...extraDrama]
      : [...animeList, ...extraAnime];
  const isInSearchMode = searchResults !== null;

  const filtered = useMemo(() => {
    if (isInSearchMode) return searchResults as Drama[];
    return sourceList;
  }, [sourceList, searchResults, isInSearchMode]);

  const featuredId = featured?.bookId || featured?.book_id;
  const accentBg = tab === 'drama' ? 'rgba(249,115,22,0.15)' : 'rgba(168,85,247,0.15)';
  const accentBorder = tab === 'drama' ? 'rgba(249,115,22,0.4)' : 'rgba(168,85,247,0.4)';
  const accentText = tab === 'drama' ? '#fb923c' : '#a855f7';
  const sectionLabel = tab === 'drama' ? '🔥 REKOMENDASI' : '🌸 ANIME';

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: '#fff' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(10,10,10,0.85)',
          backdropFilter: 'blur(12px)',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <Link
          href="/dashboard"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            textDecoration: 'none',
            color: '#fff',
            fontSize: '20px',
            fontWeight: 700,
          }}
        >
          🎬 <span style={{ color: '#ec4899' }}>DramaWave</span>
        </Link>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            style={{
              background: searchOpen ? '#ec4899' : '#1a1a1a',
              border: '1px solid #2a2a2a',
              color: '#fff',
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              fontSize: '18px',
              cursor: 'pointer',
            }}
          >
            🔍
          </button>
          <button
            style={{
              background: '#1a1a1a',
              border: '1px solid #2a2a2a',
              color: '#fff',
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            🇮🇩 ID ▾
          </button>
        </div>
      </header>

      {searchOpen && (
        <div style={{ padding: '0 16px 12px', display: 'flex', gap: '8px' }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari drama di DramaWave..."
            autoFocus
            style={{
              flex: 1,
              background: '#1a1a1a',
              border: '1px solid #2a2a2a',
              color: '#fff',
              padding: '12px 16px',
              borderRadius: '10px',
              fontSize: '14px',
              outline: 'none',
            }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                background: '#2a2a2a',
                color: '#fff',
                border: 'none',
                padding: '0 16px',
                borderRadius: '10px',
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>
      )}

      {!isInSearchMode && featured && (
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '3 / 4',
            maxHeight: '600px',
            overflow: 'hidden',
          }}
        >
          {featured.coverWap && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={featured.coverWap}
              alt={featured.bookName || ''}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                position: 'absolute',
                inset: 0,
              }}
            />
          )}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(10,10,10,0) 30%, rgba(10,10,10,0.85) 75%, #0a0a0a 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '20px 16px',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(236,72,153,0.15)',
                border: '1px solid rgba(236,72,153,0.4)',
                color: '#ec4899',
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                marginBottom: '12px',
              }}
            >
              🎬 FEATURED
            </span>
            <h1
              style={{
                fontSize: '28px',
                fontWeight: 800,
                margin: '0 0 12px',
                lineHeight: 1.2,
              }}
            >
              {featured.bookName}
            </h1>
            <p
              style={{
                color: '#aaa',
                fontSize: '13px',
                margin: '0 0 18px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              🎞 {featured.chapterCount} Episode
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <Link
                href={`/watch/${platform}/${featuredId}`}
                style={{
                  flex: 1,
                  background: '#ec4899',
                  color: '#fff',
                  padding: '14px 20px',
                  borderRadius: '999px',
                  textAlign: 'center',
                  textDecoration: 'none',
                  fontWeight: 700,
                  boxShadow: '0 10px 30px rgba(236,72,153,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                ▶ Tonton Sekarang
              </Link>
              <Link
                href={`/watch/${platform}/${featuredId}`}
                style={{
                  flex: 1,
                  background: 'transparent',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.3)',
                  padding: '14px 20px',
                  borderRadius: '999px',
                  textAlign: 'center',
                  textDecoration: 'none',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                ⓘ Detail
              </Link>
            </div>
          </div>
        </div>
      )}

      {!isInSearchMode && comingSoon.length > 0 && (
        <section style={{ padding: '24px 0 8px' }}>
          <div style={{ padding: '0 16px 12px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(59,130,246,0.15)',
                border: '1px solid rgba(59,130,246,0.4)',
                color: '#60a5fa',
                padding: '6px 14px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 700,
                marginRight: '10px',
              }}
            >
              📅 SEGERA HADIR
            </span>
            <span style={{ color: '#888', fontSize: '14px' }}>
              Segera Hadir 🎉
            </span>
          </div>
          <HorizontalCarousel items={comingSoon} platform={platform} />
        </section>
      )}

      {!isInSearchMode && (
        <div
          style={{
            display: 'flex',
            gap: '24px',
            padding: '16px 16px 4px',
            borderBottom: '1px solid #1a1a1a',
          }}
        >
          <TabItem
            active={tab === 'drama'}
            onClick={() => setTab('drama')}
            icon="🎬"
            label="Drama"
            color="#ec4899"
          />
          <TabItem
            active={tab === 'anime'}
            onClick={() => setTab('anime')}
            icon="▶"
            label="Anime"
            color="#a855f7"
          />
        </div>
      )}

      <section style={{ padding: '20px 16px 40px' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: accentBg,
            border: `1px solid ${accentBorder}`,
            color: accentText,
            padding: '8px 16px',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: 700,
            marginBottom: '16px',
          }}
        >
          {isInSearchMode
            ? `🔍 HASIL "${search}" (${filtered.length})`
            : `${sectionLabel} (${filtered.length})`}
        </span>

        {isSearching ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
            🔍 Mencari...
          </div>
        ) : animeLoading && tab === 'anime' && !isInSearchMode ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
            Memuat anime...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
            {isInSearchMode
              ? 'Drama tidak ditemukan'
              : tab === 'drama'
              ? 'Belum ada drama'
              : 'Belum ada anime'}
          </div>
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                gap: '14px',
              }}
            >
              {filtered.map((d, i) => {
                const id = d.bookId || d.book_id;
                return (
                  <Link
                    key={id || i}
                    href={`/watch/${platform}/${id}`}
                    style={{ textDecoration: 'none', color: '#fff' }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '3 / 4',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        background: '#1a1a1a',
                      }}
                    >
                      {d.coverWap && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={d.coverWap}
                          alt={d.bookName || ''}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      )}
                      {d.chapterCount && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            background: 'rgba(0,0,0,0.7)',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 600,
                          }}
                        >
                          {d.chapterCount} Ep
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        margin: '8px 4px 0',
                        fontSize: '13px',
                        fontWeight: 500,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {d.bookName}
                    </p>
                  </Link>
                );
              })}
            </div>

            {/* LOAD MORE - search & tab biasa */}
            {((isInSearchMode && hasMoreSearch) ||
              (!isInSearchMode && hasMoreTab)) && (
              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <button
                  onClick={
                    isInSearchMode ? handleLoadMoreSearch : handleLoadMoreTab
                  }
                  disabled={isLoadingMore}
                  style={{
                    background: isLoadingMore ? '#2a2a2a' : '#ec4899',
                    color: '#fff',
                    border: 'none',
                    padding: '14px 32px',
                    borderRadius: '999px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: isLoadingMore ? 'not-allowed' : 'pointer',
                    opacity: isLoadingMore ? 0.6 : 1,
                  }}
                >
                  {isLoadingMore ? '⏳ Memuat...' : '⬇ Muat lebih banyak'}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function HorizontalCarousel({
  items,
  platform,
}: {
  items: Drama[];
  platform: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        gap: '12px',
        overflowX: 'auto',
        padding: '0 16px 8px',
        scrollSnapType: 'x mandatory',
      }}
    >
      {items.map((d) => {
        const id = d.bookId || d.book_id;
        return (
          <Link
            key={id}
            href={`/watch/${platform}/${id}`}
            style={{
              flex: '0 0 160px',
              textDecoration: 'none',
              color: '#fff',
              scrollSnapAlign: 'start',
            }}
          >
            <div
              style={{
                position: 'relative',
                aspectRatio: '3 / 4',
                borderRadius: '12px',
                overflow: 'hidden',
                background: '#1a1a1a',
              }}
            >
              {d.coverWap && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={d.coverWap}
                  alt={d.bookName || ''}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
              )}
              {d.chapterCount && (
                <span
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    background: 'rgba(0,0,0,0.7)',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 600,
                  }}
                >
                  {d.chapterCount} Ep
                </span>
              )}
            </div>
            <p
              style={{
                margin: '8px 4px 0',
                fontSize: '13px',
                fontWeight: 500,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {d.bookName}
            </p>
          </Link>
        );
      })}
    </div>
  );
}

function TabItem({
  active,
  onClick,
  icon,
  label,
  color,
}: {
  active: boolean;
  onClick: () => void;
  icon: string;
  label: string;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: 'none',
        border: 'none',
        color: active ? '#fff' : '#888',
        padding: '8px 0',
        fontSize: '16px',
        fontWeight: 700,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        borderBottom: active ? `3px solid ${color}` : '3px solid transparent',
        position: 'relative',
        bottom: '-1px',
      }}
    >
      <span style={{ color: active ? color : '#888' }}>{icon}</span>
      {label}
    </button>
  );
}