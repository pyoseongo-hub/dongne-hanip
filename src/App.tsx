import { useEffect, useState } from 'react';
import { Home } from './screens/Home';
import { Lobby } from './screens/Lobby';
import { Board } from './screens/Board';
import { Result } from './screens/Result';
import { Records } from './screens/Records';
import { Settings } from './screens/Settings';
import { Toaster } from './app/toast';

/** 화면 전환은 해시로 한다 — 안드로이드 WebView에서 뒤로 가기가 그대로 먹는다. */
function useHashRoute(): [string, (next: string) => void] {
  const [hash, setHash] = useState(() => window.location.hash || '#/');

  useEffect(() => {
    const onChange = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const go = (next: string) => {
    if (window.location.hash === next) setHash(next);
    else window.location.hash = next;
  };

  return [hash, go];
}

export function App() {
  const [hash, go] = useHashRoute();
  const route = hash.replace(/^#\/?/, '').split('/')[0];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <>
      {route === 'lobby' ? (
        <Lobby go={go} />
      ) : route === 'board' ? (
        <Board go={go} />
      ) : route === 'result' ? (
        <Result go={go} />
      ) : route === 'records' ? (
        <Records go={go} />
      ) : route === 'settings' ? (
        <Settings go={go} />
      ) : (
        <Home go={go} />
      )}
      <Toaster />
    </>
  );
}
