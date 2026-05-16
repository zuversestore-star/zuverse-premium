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
  tags?: string[];
};

type Tab = 'foryou' | 'latest' | 'dubbed';

// Keyword umum buat load more tab For You & Latest (pakai trik search)
const POPULAR_KEYWORDS = [
  'cinta', 'suami', 'istri', 'putri', 'bos', 'ceo', 'mantan', 'pernikahan',
  'kontrak', 'rahasia', 'balas', 'dendam', 'takdir', 'kembali', 'janji',
  'pangeran', 'raja', 'mafia', 'dokter', 'pengusaha', 'keluarga', 'anak',
  'identitas', 'kerajaan', 'modern', 'romansa', 'kaya', 'miskin', 'cinderella',
];

export default function PlatformPageClient({
  platform,
  dramas,
}: {
  platform: string;
  dramas: Drama[];
}) {
  const [activeTab, setActiveTab] = useState<Tab>('foryou');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Drama[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchPage, setSearchPage] = useState(1);
  const [hasMoreSearch, setHasMoreSearch] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // State buat extra dramas (hasil load more di tab biasa)
  const [extraDramas, setExtraDramas] = useState<Drama[]>([]);
  const [dubbedPage, setDubbedPage] = useState(1);
  const [keywordIndex, setKeywordIndex] = useState(0);
  const [hasMoreTab, setHasMoreTab] = useState(true);

  const platformName =
    platform === 'dramabox'
      ? 'DramaBox'
      : platform === 'dramawave'
      ? 'DramaWave'
      : platform.charAt(0).toUpperCase() + platform.slice(1);

  // SEARCH page 1 (debounced)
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
          : data?.results || data?.records || data?.recommendList?.records || [];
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

  // Reset extra dramas pas ganti tab
  useEffect(() => {
    setExtraDramas([]);
    setDubbedPage(1);
    setKeywordIndex(0);
    setHasMoreTab(true);
  }, [activeTab]);

  // LOAD MORE handler buat SEARCH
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
        : data?.results || data?.records || data?.recommendList?.records || [];

      if (newResults.length === 0) {
        setHasMoreSearch(false);
      } else {
        setSearchResults((prev) => {
          if (!prev) return newResults;
          const existingIds = new Set(prev.map((d) => d.bookId || d.book_id));
          const unique = newResults.filter(
            (d) => !existingIds.has(d.bookId || d.book_id)
          );
          return [...prev, ...unique];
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

  // LOAD MORE handler buat TAB BIASA
  const handleLoadMoreTab = async () => {
    if (isLoadingMore || !hasMoreTab) return;
    setIsLoadingMore(true);

    try {
      let newResults: Drama[] = [];

      if (activeTab === 'dubbed') {
        // Tab Dubbed pakai pagination beneran
        const nextPage = dubbedPage + 1;
        const res = await fetch(`/api/${platform}/dubbed?page=${nextPage}`);
        if (!res.ok) throw new Error('Load more failed');
        const data = await res.json();
        newResults = Array.isArray(data)
          ? data
          : data?.results || data?.records || data?.recommendList?.records || [];
        // Filter cuma yang ada "sulih suara"
        newResults = newResults.filter((d) =>
          (d.bookName || '').toLowerCase().includes('sulih suara')
        );
        setDubbedPage(nextPage);
      } else {
        // Tab For You / Latest pakai trik search keyword
        if (keywordIndex >= POPULAR_KEYWORDS.length) {
          setHasMoreTab(false);
          setIsLoadingMore(false);
          return;
        }
        const keyword = POPULAR_KEYWORDS[keywordIndex];
        const res = await fetch(
          `/api/${platform}/search?q=${encodeURIComponent(keyword)}&page=1`
        );
        if (!res.ok) throw new Error('Load more failed');
        const data = await res.json();
        newResults = Array.isArray(data)
          ? data
          : data?.results || data?.records || data?.recommendList?.records || [];
        setKeywordIndex(keywordIndex + 1);
      }

      if (newResults.length === 0) {
        // Kalau dubbed habis, atau search keyword kosong, coba lanjut
        if (activeTab !== 'dubbed' && keywordIndex < POPULAR_KEYWORDS.length - 1) {
          setIsLoadingMore(false);
          handleLoadMoreTab(); // recursive: coba keyword berikutnya
          return;
        }
        setHasMoreTab(false);
      } else {
        // Dedupe sama dramas existing + extraDramas
        const existingIds = new Set([
          ...dramas.map((d) => d.bookId || d.book_id),
          ...extraDramas.map((d) => d.bookId || d.book_id),
        ]);
        const unique = newResults.filter(
          (d) => !existingIds.has(d.bookId || d.book_id)
        );
        setExtraDramas((prev) => [...prev, ...unique]);
      }
    } catch (err) {
      console.error('Load more tab error:', err);
      setHasMoreTab(false);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Filter & sort buat tab (gabungin dramas awal + extraDramas)
  const filtered = useMemo(() => {
    let list = [...dramas, ...extraDramas];

    if (activeTab === 'latest') {
      list = [...list].sort(
        (a, b) => (b.chapterCount || 0) - (a.chapterCount || 0)
      );
    } else if (activeTab === 'dubbed') {
      list = list.filter((d) =>
        (d.bookName || '').toLowerCase().includes('sulih suara')
      );
    }

    return list;
  }, [dramas, extraDramas, activeTab]);

  const displayList = searchResults !== null ? searchResults : filtered;
  const isInSearchMode = searchResults !== null;
  const showLoadMore = isInSearchMode
    ? hasMoreSearch && !isSearching
    : hasMoreTab;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0a',
        color: '#fff',
        padding: '16px',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
            flexWrap: 'wrap',
          }}
        >
          <h1
            style={{
              fontSize: '22px',
              fontWeight: 700,
              margin: 0,
              whiteSpace: 'nowrap',
            }}
          >
            🎬 <span style={{ color: '#f97316' }}>{platformName}</span>
          </h1>

          <div
            style={{
              display: 'flex',
              flex: 1,
              minWidth: '220px',
              gap: '8px',
            }}
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari drama..."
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
                  padding: '0 14px',
                  borderRadius: '10px',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            )}
            <button
              style={{
                background: '#f97316',
                color: '#fff',
                border: 'none',
                padding: '0 18px',
                borderRadius: '10px',
                fontSize: '18px',
                cursor: 'pointer',
              }}
            >
              🔍
            </button>
          </div>
        </div>

        <Link
          href="/dashboard"
          style={{
            display: 'inline-block',
            color: '#888',
            textDecoration: 'none',
            fontSize: '13px',
            marginBottom: '14px',
          }}
        >
          ← Kembali ke Dashboard
        </Link>

        <div style={{ marginBottom: '16px' }}>
          <button
            style={{
              background: '#1a1a1a',
              border: '1px solid #2a2a2a',
              color: '#fff',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            🇮🇩 Indonesia ▾
          </button>
        </div>

        {!isInSearchMode && (
          <div
            style={{
              display: 'flex',
              gap: '10px',
              marginBottom: '24px',
              overflowX: 'auto',
              paddingBottom: '4px',
            }}
          >
            <TabButton
              active={activeTab === 'foryou'}
              onClick={() => setActiveTab('foryou')}
              icon="♥"
              label="For You"
            />
            <TabButton
              active={activeTab === 'latest'}
              onClick={() => setActiveTab('latest')}
              label="Latest"
            />
            <TabButton
              active={activeTab === 'dubbed'}
              onClick={() => setActiveTab('dubbed')}
              icon="🎙"
              label="Dubbed"
            />
          </div>
        )}

        <h2
          style={{
            fontSize: '20px',
            fontWeight: 700,
            margin: '0 0 16px 0',
          }}
        >
          {isInSearchMode
            ? `Hasil pencarian "${search}" (${displayList.length})`
            : activeTab === 'foryou'
            ? `For You (${displayList.length})`
            : activeTab === 'latest'
            ? `Latest (${displayList.length})`
            : `Dubbed (${displayList.length})`}
        </h2>

        {isSearching && (
          <div
            style={{
              padding: '40px 20px',
              textAlign: 'center',
              color: '#888',
              fontSize: '14px',
            }}
          >
            🔍 Mencari...
          </div>
        )}

        {!isSearching && displayList.length === 0 ? (
          <div
            style={{
              padding: '60px 20px',
              textAlign: 'center',
              color: '#666',
              fontSize: '14px',
            }}
          >
            {isInSearchMode ? 'Drama tidak ditemukan' : 'Belum ada drama'}
          </div>
        ) : !isSearching ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
              gap: '14px',
            }}
          >
            {displayList.map((d, idx) => {
              const id = d.bookId || d.book_id;
              const cover = d.coverWap || d.cover;
              return (
                <Link
                  key={id || idx}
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
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={d.bookName || ''}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    )}
                  </div>
                  <p
                    style={{
                      margin: '8px 4px 0',
                      fontSize: '13px',
                      fontWeight: 500,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {d.bookName}
                  </p>
                </Link>
              );
            })}
          </div>
        ) : null}

        {/* LOAD MORE BUTTON - muncul di search & tab biasa */}
        {showLoadMore && !isSearching && displayList.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: '24px' }}>
            <button
              onClick={isInSearchMode ? handleLoadMoreSearch : handleLoadMoreTab}
              disabled={isLoadingMore}
              style={{
                background: isLoadingMore ? '#2a2a2a' : '#f97316',
                color: '#fff',
                border: 'none',
                padding: '14px 32px',
                borderRadius: '10px',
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
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon?: string;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? '#f97316' : '#1a1a1a',
        border: active ? 'none' : '1px solid #2a2a2a',
        color: '#fff',
        padding: '10px 18px',
        borderRadius: '10px',
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
      }}
    >
      {icon && <span>{icon}</span>}
      {label}
    </button>
  );
}