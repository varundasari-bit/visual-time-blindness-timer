import { useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

export function useWakeLock(shouldKeepAwake: boolean) {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const [isSupported] = useState<boolean>(
    () => typeof navigator !== 'undefined' && 'wakeLock' in navigator
  );
  const [isActive, setIsActive] = useState<boolean>(false);

  useEffect(() => {
    if (!isSupported) return;
    let cancelled = false;

    const acquire = async () => {
      if (!shouldKeepAwake || document.visibilityState !== 'visible') return;
      if (sentinelRef.current && !sentinelRef.current.released) return;
      try {
        const nav = navigator as unknown as {
          wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        };
        const sentinel = await nav.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);
        sentinel.addEventListener?.('release', () => {
          setIsActive(false);
        });
      } catch {
        setIsActive(false);
      }
    };

    const release = async () => {
      if (sentinelRef.current) {
        try {
          await sentinelRef.current.release();
        } catch {
          // ignore
        }
        sentinelRef.current = null;
      }
      setIsActive(false);
    };

    if (shouldKeepAwake) {
      void acquire();
    } else {
      void release();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && shouldKeepAwake) {
        void acquire();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void release();
    };
  }, [shouldKeepAwake, isSupported]);

  return { isSupported, isActive };
}
