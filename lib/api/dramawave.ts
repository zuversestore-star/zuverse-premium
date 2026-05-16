const BASE_URL = 'https://api.dramabuzz.sbs';

export async function fetchDramaWave(
  endpoint: string,
  params: Record<string, string> = {}
) {
  const code = process.env.DRAMAWAVE_CODE;
  if (!code) throw new Error('DRAMAWAVE_CODE belum diset di .env.local');

  const url = new URL(endpoint, BASE_URL);
  url.searchParams.set('key', code);
  Object.entries(params).forEach(([k, v]) => {
    if (v) url.searchParams.set(k, v);
  });

  const res = await fetch(url.toString(), { cache: 'no-store' });
  if (!res.ok) throw new Error(`DramaWave API error: ${res.status}`);
  return res.json();
}

// Types
export interface DramaWaveSeries {
  cover: string;
  desc: string;
  episode_count: number;
  free: boolean;
  name: string;
  playlet_id: string;
  series_tag: string[];
}

export interface DramaWaveModule {
  items: DramaWaveSeries[];
  module_key: string;
  module_name: string;
  type: string;
}

export interface DramaWaveSubtitle {
  display_name: string;
  language: string;
  subtitle: string;
  type: 'normal' | 'original';
}

export interface DramaWaveEpisode {
  id: string;
  serial_number: number;
  name: string;
  cover: string;
  '1080p_mp4': string;
  '720p_mp4': string;
  '540p_mp4': string;
  m3u8_path: string;
  subtitle_list: DramaWaveSubtitle[];
  video_type: 'free' | 'vip';
  is_blooper: boolean;
}

export interface DramaWaveDetail {
  cover: string;
  episode_count: number;
  items: DramaWaveEpisode[];
}