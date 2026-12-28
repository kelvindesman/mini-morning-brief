'use server';

import { revalidatePath } from 'next/cache';
import { addToWatchlist, ApiError, removeFromWatchlist } from '@/lib/api';

/** Adds or removes one stock. Returns an error message to show, or null when it worked. */
export async function setWatched(symbol: string, shouldWatch: boolean): Promise<string | null> {
  try {
    await (shouldWatch ? addToWatchlist(symbol) : removeFromWatchlist(symbol));
    return null;
  } catch (error) {
    return error instanceof ApiError ? error.message : 'Could not save the change. Try again.';
  } finally {
    // Also after an error: the list may have changed in another tab.
    revalidatePath('/watchlist');
  }
}
