import 'server-only';
import type { Brief, Instrument } from './types';

/** An error response from the API, with a message that is safe to show. */
export class ApiError extends Error {}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) throw new Error('API_URL is not set');

  const response = await fetch(`${baseUrl}${path}`, { ...init, cache: 'no-store' });
  if (response.ok) return response;
  if (response.status >= 500) throw new Error(`API responded ${response.status} for ${path}`);

  const body: { message: string | string[] } = await response.json();
  throw new ApiError([body.message].flat().join('. '));
}

export async function getInstruments(): Promise<Instrument[]> {
  return (await request('/instruments')).json();
}

export async function getWatchlist(): Promise<Instrument[]> {
  return (await request('/watchlist')).json();
}

export async function getBrief(date?: string): Promise<Brief> {
  const query = date ? `?${new URLSearchParams({ date })}` : '';
  return (await request(`/brief${query}`)).json();
}

export async function addToWatchlist(symbol: string): Promise<void> {
  await request('/watchlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol }),
  });
}

export async function removeFromWatchlist(symbol: string): Promise<void> {
  await request(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' });
}
