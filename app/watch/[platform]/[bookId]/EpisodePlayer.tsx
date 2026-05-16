'use client';

import { useState, useEffect, useRef } from 'react';
import Hls from 'hls.js';

export default function EpisodePlayer({ episodes }: { episodes: any[] }) {
  const [activeEpisode, setActiveEpisode] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const rawUrl = episodes?.[activeEpisode]?.videoUrl || '';
  const videoUrl = rawUrl ? `/api/video-proxy?url=${encodeURIComponent(rawUrl)}` : '';

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;

    console.log('Loading video URL:', videoUrl);

    let hls: Hls | null = null;

    if (Hls.isSupported()) {
      hls = new Hls();
      hls.loadSource(videoUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.ERROR, (event, data) => {
        console.error('HLS Error:', data);
      });

      // Auto-play pas video siap (penting buat autoplay episode selanjutnya)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch((err) => {
          console.log('Autoplay blocked by browser:', err);
        });
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = videoUrl;
      video.addEventListener('loadedmetadata', () => {
        video.play().catch((err) => console.log('Autoplay blocked:', err));
      });
    } else {
      video.src = videoUrl;
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [videoUrl]);

  // Handler: pas video selesai → pindah ke episode berikutnya
  const handleVideoEnded = () => {
    if (activeEpisode < episodes.length - 1) {
      setActiveEpisode(activeEpisode + 1);
      // Scroll ke atas biar user lihat video baru
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      console.log('Sudah episode terakhir');
    }
  };

  const isLastEpisode = activeEpisode >= episodes.length - 1;

  return (
    <>
      {videoUrl && (
        <video
          ref={videoRef}
          controls
          playsInline
          preload="metadata"
          onEnded={handleVideoEnded}
          style={{
            width: '100%',
            borderRadius: '12px',
            marginBottom: '16px',
            background: '#000',
          }}
        />
      )}

      {/* Info episode sekarang + tombol next manual */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          gap: '12px',
        }}
      >
        <span style={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>
          {episodes?.[activeEpisode]?.chapterName || ''}
        </span>
        {!isLastEpisode && (
          <button
            onClick={() => {
              setActiveEpisode(activeEpisode + 1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            style={{
              background: '#dc2626',
              color: '#fff',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '10px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Episode Selanjutnya ▶
          </button>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: '10px',
        }}
      >
        {episodes.map((ep: any, index: number) => (
          <button
            key={ep.chapterId}
            onClick={() => {
              setActiveEpisode(index);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            style={{
              background:
                activeEpisode === index
                  ? '#dc2626'
                  : ep.isCharge
                  ? '#f59e0b'
                  : '#1f2937',
              color: ep.isCharge ? '#000' : '#fff',
              padding: '12px',
              borderRadius: '10px',
              border: 'none',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {ep.chapterName}
          </button>
        ))}
      </div>
    </>
  );
}