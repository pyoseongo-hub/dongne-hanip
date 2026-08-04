import { useEffect, useState } from 'react';

let show: ((msg: string) => void) | null = null;

export function toast(message: string): void {
  show?.(message);
}

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    show = (m: string) => {
      setMsg(m);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMsg(null), 1900);
    };
    return () => {
      show = null;
      window.clearTimeout(timer);
    };
  }, []);

  if (!msg) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      {msg}
    </div>
  );
}
