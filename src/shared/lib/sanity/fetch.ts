import type { QueryParams } from 'next-sanity';
import { client } from './client';

export function fetch<T = unknown>(query: string, params?: QueryParams): Promise<T> {
  return client.fetch<T>(query, params ?? {}, { cache: 'force-cache' });
}
