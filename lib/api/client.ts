import { PLATFORMS } from './config';

export async function fetchFromPlatform(
  platformKey: string,
  endpoint: string,
  params: Record<string, string> = {}
) {
  const platform = PLATFORMS[platformKey];
  if (!platform) throw new Error(`Platform "${platformKey}" tidak ditemukan`);
  if (!platform.code) throw new Error(`Kode ${platform.name} belum diset`);

  // Translate endpoint
  let translatedEndpoint = endpoint;
  if (platform.endpointMap) {
    if (platform.endpointMap[endpoint]) {
      translatedEndpoint = platform.endpointMap[endpoint];
    } else {
      translatedEndpoint = endpoint.replace(/^\/api\/v1\//, '/api/');
    }
  }

  const url = new URL(translatedEndpoint, platform.baseUrl);

  // DramaWave: SEMUA endpoint pakai code + lang
  if (platformKey === 'dramawave') {
    url.searchParams.set('code', platform.code);
    url.searchParams.set('lang', 'in');
  } else {
    const authKey = platform.authParam ?? 'code';
    url.searchParams.set(authKey, platform.code);
    if (platform.useRegion !== false) {
      url.searchParams.set('region', 'ID');
    }
  }

  Object.entries(params).forEach(([k, v]) => {
    if (v) url.searchParams.set(k, v);
  });

  console.log('🔍 Final URL:', url.toString());

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}