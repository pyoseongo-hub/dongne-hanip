// 점수판은 브라우저 안에서만 돈다 — 이 서버가 하는 일은 public/ 을 내보내는 것뿐이다.
// 점수 데이터는 localStorage에 있고 서버로 올라가지 않는다.
import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const PORT = process.env.PORT || 3000;

const app = express();
app.use(compression());

app.use(
  express.static(PUBLIC_DIR, {
    setHeaders(res, filePath) {
      // 서비스워커와 첫 화면은 늘 새로 받아야 배포가 바로 반영된다.
      if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

app.get('/healthz', (_req, res) => res.type('text').send('ok'));

// 화면 전환은 해시(#)로 하므로 나머지는 전부 첫 화면으로 보낸다.
app.use((_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

app.listen(PORT, () => {
  console.log(`보드게임 점수판 → http://localhost:${PORT}`);
});
