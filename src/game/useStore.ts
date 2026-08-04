import { useSyncExternalStore } from 'react';
import { getSnapshot, subscribe } from './store';
import type { Persisted } from './types';

export function useStore(): Persisted {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
