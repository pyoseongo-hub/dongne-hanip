import { useEffect } from 'react';

type Sentinel = { release: () => Promise<void>; addEventListener?: (t: string, fn: () => void) => void };

/** 점수판을 보는 동안 화면이 꺼지지 않게 잡아 둔다.
 *  탭을 가렸다 돌아오면 안드로이드가 잠금을 풀어 버려서 다시 잡아야 한다. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } };
    if (!nav.wakeLock) return;

    let sentinel: Sentinel | null = null;
    let dropped = false;

    const grab = async () => {
      try {
        sentinel = await nav.wakeLock!.request('screen');
      } catch {
        /* 배터리 절약 중이면 거절당한다 — 그냥 넘어간다 */
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible' && !dropped) void grab();
    };

    void grab();
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      dropped = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => undefined);
    };
  }, [active]);
}
