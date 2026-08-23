#!/usr/bin/env node
/**
 * 사진 → 동네 찾기 데모 (사생활 검토용)
 *
 * 왜 이렇게 만들었나
 * ------------------
 * "사진으로 지역을 찾아준다"는 두 갈래로 완전히 갈린다.
 *
 *   (A) 사진에 이미 박혀 있는 GPS(EXIF)를 읽는다  ← 이 데모가 하는 것
 *       · 새 정보를 만들지 않는다. 사진 주인이 이미 갖고 있던 좌표를 보여줄 뿐이다.
 *       · 외부 호출 0회, 비용 0원, 인터넷 없이 돈다.
 *       · 남의 사진에 쓰면 위험하므로 '내가 찍은 사진'만 받는다.
 *
 *   (B) 풍경·간판·건물을 AI가 보고 좌표를 추정한다  ← 이 데모는 하지 않는다
 *       · 없던 정보를 만들어 낸다. GeoSpy가 2025년에 공개를 접은 이유다.
 *       · 남이 올린 사진에 쓰면 그대로 스토킹 도구가 된다.
 *
 * 이 파일은 (A)만 구현한다. 의존성 0개 — EXIF 파서를 직접 썼다.
 *
 * 쓰는 법
 *   node scripts/demo-photo-location.mjs --make-sample        # 시연용 표본 사진 만들기
 *   node scripts/demo-photo-location.mjs <사진.jpg>            # 사진 한 장 판독
 *   node scripts/demo-photo-location.mjs --scan-app-photos     # 우리 앱 사진이 GPS를 흘리는지 점검
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ────────────────────────────── EXIF 읽기 ────────────────────────────── */

const TIFF_TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

/** JPEG에서 APP1(Exif) 구간만 잘라 낸다. 없으면 null. */
function findExifSegment(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null; // SOI 아님
  let p = 2;
  while (p + 4 <= buf.length) {
    if (buf[p] !== 0xff) { p += 1; continue; }
    const marker = buf[p + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { p += 2; continue; }
    if (marker === 0xda || marker === 0xd9) return null; // 이미지 데이터 시작 — 여기부터는 EXIF 없음
    const len = buf.readUInt16BE(p + 2);
    if (len < 2 || p + 2 + len > buf.length) return null;
    if (marker === 0xe1 && buf.slice(p + 4, p + 10).toString('latin1') === 'Exif\0\0') {
      return buf.slice(p + 10, p + 2 + len); // TIFF 헤더부터
    }
    p += 2 + len;
  }
  return null;
}

function readIfd(tiff, offset, le, out, wantSubIfds) {
  if (offset + 2 > tiff.length) return;
  const count = le ? tiff.readUInt16LE(offset) : tiff.readUInt16BE(offset);
  for (let i = 0; i < count; i++) {
    const e = offset + 2 + i * 12;
    if (e + 12 > tiff.length) return;
    const tag = le ? tiff.readUInt16LE(e) : tiff.readUInt16BE(e);
    const type = le ? tiff.readUInt16LE(e + 2) : tiff.readUInt16BE(e + 2);
    const n = le ? tiff.readUInt32LE(e + 4) : tiff.readUInt32BE(e + 4);
    const size = (TIFF_TYPE_SIZE[type] || 0) * n;
    if (!size) continue;
    const at = size <= 4 ? e + 8 : (le ? tiff.readUInt32LE(e + 8) : tiff.readUInt32BE(e + 8));
    if (at + size > tiff.length) continue;

    let value;
    if (type === 2) {
      value = tiff.slice(at, at + n).toString('latin1').replace(/\0.*$/, '').trim();
    } else if (type === 5 || type === 10) {
      value = [];
      for (let k = 0; k < n; k++) {
        const num = le ? tiff.readUInt32LE(at + k * 8) : tiff.readUInt32BE(at + k * 8);
        const den = le ? tiff.readUInt32LE(at + k * 8 + 4) : tiff.readUInt32BE(at + k * 8 + 4);
        value.push(den ? num / den : 0);
      }
    } else if (type === 3) {
      value = le ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at);
    } else if (type === 4 || type === 9) {
      value = le ? tiff.readUInt32LE(at) : tiff.readUInt32BE(at);
    } else {
      value = Array.from(tiff.slice(at, at + Math.min(size, 8)));
    }
    out[tag] = value;

    if (wantSubIfds && (tag === 0x8769 || tag === 0x8825)) {
      const sub = {};
      readIfd(tiff, value, le, sub, false);
      out[tag === 0x8769 ? '_exif' : '_gps'] = sub;
    }
  }
}

function parseExif(buf) {
  const tiff = findExifSegment(buf);
  if (!tiff || tiff.length < 8) return null;
  const order = tiff.slice(0, 2).toString('latin1');
  if (order !== 'II' && order !== 'MM') return null;
  const le = order === 'II';
  const ifd0Off = le ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  const ifd0 = {};
  readIfd(tiff, ifd0Off, le, ifd0, true);
  return ifd0;
}

/** GPS IFD의 도-분-초 유리수를 십진 좌표로 */
function gpsToDecimal(dms, ref) {
  if (!Array.isArray(dms) || dms.length < 3) return null;
  const v = dms[0] + dms[1] / 60 + dms[2] / 3600;
  return (ref === 'S' || ref === 'W') ? -v : v;
}

/* ────────────────────────────── 좌표 → 가게 ────────────────────────────── */

function haversineM(a, b, c, d) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (c - a) * r, dLng = (d - b) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** 지번 주소에서 법정동만 뽑는다 (도로명으로 추측하지 않는다 — CLAUDE.md 규칙) */
function dongOf(address = '') {
  const m = address.match(/([가-힣]+(?:\d+)?(?:동|가|읍|면|리))\s+\d/);
  return m ? m[1] : null;
}

let coordsCache = null;
function loadCoords() {
  if (coordsCache) return coordsCache;
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/coords-data.json'), 'utf8'));
  coordsCache = Object.entries(raw)
    .filter(([, v]) => v && typeof v.lat === 'number' && typeof v.lng === 'number')
    .map(([id, v]) => ({ id, ...v }));
  return coordsCache;
}

function nearby(lat, lng, radiusM = 400, limit = 8) {
  return loadCoords()
    .map((p) => ({ ...p, dist: haversineM(lat, lng, p.lat, p.lng) }))
    .filter((p) => p.dist <= radiusM)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, limit);
}

/* ────────────────────────────── 표본 사진 만들기 ────────────────────────────── */

function rational(nums) {
  const b = Buffer.alloc(nums.length * 8);
  nums.forEach(([n, d], i) => { b.writeUInt32LE(n, i * 8); b.writeUInt32LE(d, i * 8 + 4); });
  return b;
}

function toDmsRational(deg) {
  const a = Math.abs(deg);
  const d = Math.floor(a);
  const m = Math.floor((a - d) * 60);
  const s = Math.round((a - d - m / 60) * 3600 * 10000);
  return rational([[d, 1], [m, 1], [s, 10000]]);
}

function ascii(s) { return Buffer.from(s + '\0', 'latin1'); }

/** GPS가 박힌 EXIF APP1 세그먼트를 통째로 만든다 */
function makeExifApp1({ lat, lng, make, model, software, dateTime }) {
  // 1차: 크기 계산용으로 자리만 잡는다
  const gpsEntries = [
    { tag: 0x0000, type: 1, count: 4, data: Buffer.from([2, 3, 0, 0]) },
    { tag: 0x0001, type: 2, count: 2, data: ascii(lat >= 0 ? 'N' : 'S') },
    { tag: 0x0002, type: 5, count: 3, data: toDmsRational(lat) },
    { tag: 0x0003, type: 2, count: 2, data: ascii(lng >= 0 ? 'E' : 'W') },
    { tag: 0x0004, type: 5, count: 3, data: toDmsRational(lng) },
  ];
  const ifd0Entries = [
    { tag: 0x010f, type: 2, count: make.length + 1, data: ascii(make) },
    { tag: 0x0110, type: 2, count: model.length + 1, data: ascii(model) },
    { tag: 0x0131, type: 2, count: software.length + 1, data: ascii(software) },
    { tag: 0x0132, type: 2, count: 20, data: ascii(dateTime) },
    { tag: 0x8825, type: 4, count: 1, data: Buffer.alloc(4) }, // GPS IFD 포인터 — 아래에서 채운다
  ];

  const ifd0Start = 8;
  const ifd0Len = 2 + ifd0Entries.length * 12 + 4;
  const gpsStart = ifd0Start + ifd0Len;
  const gpsLen = 2 + gpsEntries.length * 12 + 4;
  let poolAt = gpsStart + gpsLen;

  // GPS IFD 포인터 확정
  ifd0Entries.find((e) => e.tag === 0x8825).data = (() => {
    const b = Buffer.alloc(4); b.writeUInt32LE(gpsStart, 0); return b;
  })();

  // 데이터 풀 오프셋을 직접 배정한다 (buildIfd 대신 손으로 — 오프셋 실수가 제일 흔한 사고라서)
  const chunks = [];
  const place = (entries) => {
    const body = Buffer.alloc(2 + entries.length * 12 + 4);
    body.writeUInt16LE(entries.length, 0);
    entries.slice().sort((a, b) => a.tag - b.tag).forEach((e, i) => {
      const at = 2 + i * 12;
      body.writeUInt16LE(e.tag, at);
      body.writeUInt16LE(e.type, at + 2);
      body.writeUInt32LE(e.count, at + 4);
      if (e.data.length <= 4) e.data.copy(body, at + 8);
      else {
        body.writeUInt32LE(poolAt, at + 8);
        chunks.push(e.data);
        poolAt += e.data.length + (e.data.length % 2); // 짝수 정렬
      }
    });
    body.writeUInt32LE(0, 2 + entries.length * 12);
    return body;
  };

  const ifd0Body = place(ifd0Entries);
  const gpsBody = place(gpsEntries);

  const header = Buffer.alloc(8);
  header.write('II', 0, 'latin1');
  header.writeUInt16LE(0x2a, 2);
  header.writeUInt32LE(ifd0Start, 4);

  const padded = chunks.map((c) => (c.length % 2 ? Buffer.concat([c, Buffer.alloc(1)]) : c));
  const tiff = Buffer.concat([header, ifd0Body, gpsBody, ...padded]);

  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const app1 = Buffer.alloc(4);
  app1[0] = 0xff; app1[1] = 0xe1;
  app1.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([app1, payload]);
}

function makeSample(outPath, { lat, lng, label }) {
  // 우리 앱이 이미 갖고 있는 사진 한 장을 빌려 EXIF만 얹는다 (새 이미지를 그릴 필요가 없다)
  const base = path.join(ROOT, 'public/photos/1.jpg');
  const src = fs.existsSync(base) ? fs.readFileSync(base) : null;
  if (!src || src[0] !== 0xff || src[1] !== 0xd8) throw new Error('바탕 JPEG를 찾지 못했다: ' + base);

  // 기존 APP0/APP1 뒤가 아니라 SOI 바로 뒤에 넣는다
  const app1 = makeExifApp1({
    lat, lng,
    make: 'DemoCam',
    model: 'Kfood-Demo',
    software: 'demo-photo-location.mjs',
    dateTime: '2026:08:23 12:34:56',
  });
  const out = Buffer.concat([src.slice(0, 2), app1, src.slice(2)]);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, out);
  return { outPath, lat, lng, label, bytes: out.length };
}

/* ────────────────────────────── 출력 ────────────────────────────── */

function report(file) {
  const buf = fs.readFileSync(file);
  const ifd0 = parseExif(buf);

  console.log('');
  console.log('━'.repeat(64));
  console.log('  사진:', path.relative(ROOT, file) || file, `(${(buf.length / 1024).toFixed(0)} KB)`);
  console.log('━'.repeat(64));

  if (!ifd0) {
    console.log('');
    console.log('  EXIF 없음 — 좌표를 알 수 없다.');
    console.log('');
    console.log('  ℹ️  이게 예외가 아니라 보통이다. 카카오톡·인스타그램·트위터는');
    console.log('     업로드할 때 EXIF를 지운다. 그래서 (A) 방식만으로 만든 앱은');
    console.log('     "SNS에서 저장한 사진"에는 거의 통하지 않는다.');
    console.log('     여기서 좌표를 알아내려면 (B) AI 추정으로 넘어가야 하는데,');
    console.log('     그 선을 넘는 순간 사생활 문제가 생긴다.');
    console.log('');
    return;
  }

  const gps = ifd0._gps || {};
  const lat = gpsToDecimal(gps[2], gps[1]);
  const lng = gpsToDecimal(gps[4], gps[3]);

  // ── 사생활 감사: 이 사진 한 장이 실제로 무엇을 흘리는가
  console.log('');
  console.log('  🔍 이 사진이 담고 있는 개인정보');
  const leaks = [];
  if (lat != null && lng != null) leaks.push(['촬영 위치', `${lat.toFixed(6)}, ${lng.toFixed(6)}`]);
  if (ifd0[0x0132]) leaks.push(['촬영 일시', ifd0[0x0132]]);
  if (ifd0[0x010f] || ifd0[0x0110]) leaks.push(['촬영 기기', [ifd0[0x010f], ifd0[0x0110]].filter(Boolean).join(' ')]);
  if (ifd0[0x0131]) leaks.push(['소프트웨어', ifd0[0x0131]]);
  if (!leaks.length) console.log('     (읽어 낼 만한 것이 없다)');
  leaks.forEach(([k, v]) => console.log(`     · ${k.padEnd(10)} ${v}`));
  console.log('');
  console.log('     ⚠️  위치 + 시각 + 기기가 한 장에 같이 있다. 이게 여러 장 쌓이면');
  console.log('        집·직장·이동 시간대가 드러난다 — 사진 한 장보다 훨씬 위험하다.');
  console.log('        그래서 실제 서비스라면 읽자마자 버리고 저장하지 않아야 한다.');

  if (lat == null || lng == null) {
    console.log('');
    console.log('  GPS 태그 없음 — 동네를 특정할 수 없다.');
    console.log('');
    return;
  }

  // ── 동네 찾기
  const hits = nearby(lat, lng, 400, 8);
  console.log('');
  console.log('  📍 이 좌표 반경 400m 안의 우리 DB 맛집');
  if (!hits.length) {
    console.log('     없음 — 아직 커버리지가 닿지 않은 곳이다.');
  } else {
    const dong = dongOf(hits[0].address);
    console.log(`     동네 판정: ${dong || '(지번에서 못 뽑음)'}   |   ${hits[0].address || ''}`);
    console.log('');
    hits.forEach((h) => {
      console.log(`     ${String(Math.round(h.dist)).padStart(4)}m  ${(h.matchedName || '(이름없음)').padEnd(20)} id=${h.id}`);
    });
  }
  console.log('');
  console.log('  ↑ 여기까지 외부 호출 0회. 인터넷을 끊어도 똑같이 나온다.');
  console.log('');
}

function scanAppPhotos() {
  const dir = path.join(ROOT, 'public/photos');
  if (!fs.existsSync(dir)) { console.log('public/photos 없음'); return; }
  const files = fs.readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f));
  let withExif = 0, withGps = 0;
  const offenders = [];
  for (const f of files) {
    const ifd0 = parseExif(fs.readFileSync(path.join(dir, f)));
    if (!ifd0) continue;
    withExif++;
    const g = ifd0._gps || {};
    if (gpsToDecimal(g[2], g[1]) != null) { withGps++; offenders.push(f); }
  }
  console.log('');
  console.log(`  우리가 서비스하는 사진 ${files.length}장 점검`);
  console.log(`   · EXIF 남아 있는 것: ${withExif}장`);
  console.log(`   · GPS까지 남아 있는 것: ${withGps}장`);
  if (offenders.length) {
    console.log('   ⚠️ GPS가 남은 파일:', offenders.slice(0, 20).join(', '));
    console.log('      → shrink-photos.mjs 계열에서 메타데이터를 털어내야 한다.');
  } else {
    console.log('   ✅ 우리 사진에서 위치가 새는 곳은 없다.');
  }
  console.log('');
}

/* ────────────────────────────── 진입점 ────────────────────────────── */

const args = process.argv.slice(2);

if (args.includes('--scan-app-photos')) {
  scanAppPhotos();
} else if (args.includes('--make-sample')) {
  const out = path.join(ROOT, 'tmp-demo/sample-with-gps.jpg');
  // 성수동 소문난성수감자탕 좌표 — 우리 DB에 있는 실제 지점
  const s = makeSample(out, { lat: 37.542837, lng: 127.054387, label: '성수동2가' });
  console.log('');
  console.log('  표본 사진을 만들었다:', path.relative(ROOT, s.outPath));
  console.log(`  심어 넣은 좌표: ${s.lat}, ${s.lng}  (${s.label})`);
  console.log('');
  console.log('  이어서 판독:');
  report(out);
} else if (args[0] && !args[0].startsWith('--')) {
  report(path.resolve(args[0]));
} else {
  console.log(`
사진 → 동네 찾기 데모

  node scripts/demo-photo-location.mjs --make-sample      표본 사진 만들고 바로 판독
  node scripts/demo-photo-location.mjs <사진.jpg>          사진 한 장 판독
  node scripts/demo-photo-location.mjs --scan-app-photos   우리 앱 사진이 GPS를 흘리는지 점검

이 데모는 사진에 이미 있는 GPS만 읽는다. 풍경을 보고 위치를 추정하지 않는다.
`);
}
