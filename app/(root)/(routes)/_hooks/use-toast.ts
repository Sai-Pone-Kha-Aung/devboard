'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface UseToastResult {
  readonly message: string | null;
  readonly showToast: (msg: string) => void;
}

export function useToast(durationMs = 2400): UseToastResult {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (msg: string): void => {
      setMessage(msg);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setMessage(null);
      }, durationMs);
    },
    [durationMs],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { message, showToast };
}
