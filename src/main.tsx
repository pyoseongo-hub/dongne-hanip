import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// 폰트를 앱에 담아 둔다 — 인터넷이 없어도 글씨가 제대로 나온다.
// 한글·라틴 조각만 가져온다. 전체를 넣으면 파일 600개에 12MB가 된다.
import '@fontsource/jua/korean-400.css';
import '@fontsource/jua/latin-400.css';
import '@fontsource/noto-sans-kr/korean-400.css';
import '@fontsource/noto-sans-kr/korean-700.css';
import '@fontsource/noto-sans-kr/latin-400.css';
import '@fontsource/noto-sans-kr/latin-700.css';

import './styles/global.css';
import './styles/components.css';
import { App } from './App';
import { load } from './game/store';

// 화면을 그리기 전에 저장된 판을 읽어 둔다. 앱을 껐다 켜도 점수가 그대로 있어야 한다.
load();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
