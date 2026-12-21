import { GroundedSource, LivePlacesCache, Store } from '../types/app';

interface FetchLivePlacesParams {
  latitude: number;
  longitude: number;
  wardName: string;
  query?: string;
  signal?: AbortSignal;
}

interface RawNearbyResponse {
  stores?: Store[];
  mapSources?: GroundedSource[];
  webSources?: GroundedSource[];
  updatedAt?: string;
  querySummary?: string;
  error?: string;
}

export async function fetchLiveNearbyPlaces({
  latitude,
  longitude,
  wardName,
  query = '',
  signal,
}: FetchLivePlacesParams): Promise<LivePlacesCache> {
  const response = await fetch('/api/places/nearby', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      latitude,
      longitude,
      wardName,
      query: query.trim(),
    }),
    signal,
  });

  const data = (await response.json().catch(() => ({}))) as RawNearbyResponse;

  if (!response.ok) {
    throw new Error(
      data.error || 'Chưa thể tải danh sách quán trực tiếp từ bản đồ. Vui lòng thử lại.',
    );
  }

  return {
    stores: Array.isArray(data.stores) ? data.stores : [],
    mapSources: Array.isArray(data.mapSources) ? data.mapSources : [],
    webSources: Array.isArray(data.webSources) ? data.webSources : [],
    updatedAt: data.updatedAt || '',
    query: query.trim(),
    wardName,
    querySummary: data.querySummary || '',
  };
}
