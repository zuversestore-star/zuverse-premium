export const PLATFORMS: Record<
  string,
  {
    name: string;
    baseUrl: string;
    code: string | undefined;
    authParam?: string;
    useRegion?: boolean;
    endpointMap?: Record<string, string>;
  }
> = {
  dramabox: {
    name: 'DramaBox',
    baseUrl: 'https://dramabox.dramabos.my.id',
    code: process.env.DRAMABOX_CODE,
  },
  dramawave: {
    name: 'DramaWave',
    baseUrl: 'https://dramawave.dramabos.my.id',
    code: process.env.DRAMAWAVE_CODE,
    authParam: 'code',
    useRegion: false,
    endpointMap: {
      '/api/v1/homepage': '/api/home',
      '/api/v1/recommend': '/api/recommend',
      '/api/v1/search': '/api/search',
      '/api/v1/anime': '/api/anime',
    },
  },
};