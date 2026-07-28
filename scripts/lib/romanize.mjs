// 🔤 한글 지명 → 로마자(국어의 로마자 표기법, RR) 변환.
//
// 왜 손으로 안 적나 (2026-07-28, 서울 467개 법정동을 등록하며):
//   REGION_LABELS.en에 항목이 없으면 `regionLabel()`이 **한글을 그대로 화면에 흘린다**
//   (`|| rg` 갈래). 의정부 13개·수원 56개는 손으로 적었지만 서울은 467개다.
//   손으로 467개를 적으면 반드시 몇 개는 틀리고, 틀린 걸 아무도 못 찾는다.
//   → 규칙이 명확한 일이므로 기계에 맡긴다.
//
// ⚠️ 이 파일이 하는 것은 **표기 변환뿐이다.** 가게 정보(맛·값·방송)와 달리
//   사실 확인이 필요한 자료가 아니다. 규칙은 국립국어원 '국어의 로마자 표기법'을 따른다.

const ONSETS = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const NUCLEI = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
const CODAS = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];

// 겹받침 → [실제로 발음되는 받침, 뒤로 넘어가는 자음]
const COMPLEX_CODA = {
  "ㄳ": ["ㄱ", "ㅅ"], "ㄵ": ["ㄴ", "ㅈ"], "ㄶ": ["ㄴ", "ㅎ"], "ㄺ": ["ㄱ", "ㄹ"],
  "ㄻ": ["ㅁ", "ㄹ"], "ㄼ": ["ㄹ", "ㅂ"], "ㄽ": ["ㄹ", "ㅅ"], "ㄾ": ["ㄹ", "ㅌ"],
  "ㄿ": ["ㅂ", "ㄹ"], "ㅀ": ["ㄹ", "ㅎ"], "ㅄ": ["ㅂ", "ㅅ"],
};
// 홑받침 중 대표음이 다른 것 (음절 끝소리 규칙)
const CODA_REPRESENTATIVE = {
  "ㄲ": "ㄱ", "ㅋ": "ㄱ", "ㅅ": "ㄷ", "ㅆ": "ㄷ", "ㅈ": "ㄷ",
  "ㅊ": "ㄷ", "ㅌ": "ㄷ", "ㅎ": "ㄷ", "ㅍ": "ㅂ",
};

const VOWEL_ROMAN = {
  "ㅏ":"a","ㅐ":"ae","ㅑ":"ya","ㅒ":"yae","ㅓ":"eo","ㅔ":"e","ㅕ":"yeo","ㅖ":"ye",
  "ㅗ":"o","ㅘ":"wa","ㅙ":"wae","ㅚ":"oe","ㅛ":"yo","ㅜ":"u","ㅝ":"wo","ㅞ":"we",
  "ㅟ":"wi","ㅠ":"yu","ㅡ":"eu","ㅢ":"ui","ㅣ":"i",
};
const ONSET_ROMAN = {
  "ㄱ":"g","ㄲ":"kk","ㄴ":"n","ㄷ":"d","ㄸ":"tt","ㄹ":"r","ㅁ":"m","ㅂ":"b","ㅃ":"pp",
  "ㅅ":"s","ㅆ":"ss","ㅇ":"","ㅈ":"j","ㅉ":"jj","ㅊ":"ch","ㅋ":"k","ㅌ":"t","ㅍ":"p","ㅎ":"h",
};
const CODA_ROMAN = { "ㄱ":"k","ㄴ":"n","ㄷ":"t","ㄹ":"l","ㅁ":"m","ㅂ":"p","ㅇ":"ng" };

const isHangulSyllable = (ch) => ch.charCodeAt(0) >= 0xac00 && ch.charCodeAt(0) <= 0xd7a3;

function decompose(text) {
  const out = [];
  for (const ch of text) {
    if (!isHangulSyllable(ch)) { out.push({ raw: ch }); continue; }
    const i = ch.charCodeAt(0) - 0xac00;
    out.push({
      on: ONSETS[Math.floor(i / (21 * 28))],
      nu: NUCLEI[Math.floor(i / 28) % 21],
      co: CODAS[i % 28],
    });
  }
  return out;
}

/**
 * 자음 동화를 적용한다. 지명 표기에서 실제로 문제가 되는 것만 다룬다.
 *   · 연음    — 받침 + ㅇ  → 받침이 다음 음절 첫소리로     (목운 → 모군)
 *   · ㄹ 비음화 — ㄱㅇㅁㅂ + ㄹ → ㄴ                        (종로 → 종노, 독립 → 동닙)
 *   · 유음화   — ㄴ + ㄹ, ㄹ + ㄴ → ㄹㄹ                    (신림 → 실림)
 *   · 비음화   — ㄱㄷㅂ + ㄴㅁ → ㅇㄴㅁ                      (독립 → 동닙)
 */
function assimilate(syls, { streetRo = false } = {}) {
  const s = syls.map((x) => ({ ...x }));
  // ① 겹받침 정리 + 연음
  for (let i = 0; i < s.length; i++) {
    const cur = s[i], next = s[i + 1];
    if (!cur.co) continue;
    const pair = COMPLEX_CODA[cur.co];
    // 받침 ㅇ은 넘어가지 않는다 — 청운 [청운] Cheongun ('ㅊ+ㅜ' Cheoun이 아니다).
    if (cur.co === "ㅇ") continue;
    if (next && next.on === "ㅇ") {
      if (pair) { cur.co = pair[0]; next.on = pair[1]; }
      else { next.on = cur.co; cur.co = ""; }
    } else if (pair) {
      cur.co = pair[0];
    }
  }
  // ② 대표음
  for (const x of s) if (x.co && CODA_REPRESENTATIVE[x.co]) x.co = CODA_REPRESENTATIVE[x.co];
  // ③ 경계 규칙
  for (let i = 0; i < s.length - 1; i++) {
    const cur = s[i], next = s[i + 1];
    if (!cur.co || !next.on) continue;
    if (next.on === "ㄹ") {
      // 🛣️ '-로(路)'는 ㄴ 뒤에서도 ㄴ으로 읽는다 — 남대문로 Namdaemunno, 종로 Jongno.
      //    일반 낱말의 유음화(신림 → 실림 Sillim)와 갈라야 해서 따로 표시해 둔다.
      const nasalizers = streetRo ? ["ㄱ","ㅇ","ㅁ","ㅂ","ㄴ"] : ["ㄱ","ㅇ","ㅁ","ㅂ"];
      if (nasalizers.includes(cur.co)) next.on = "ㄴ";
      else if (cur.co === "ㄴ") cur.co = "ㄹ"; // 유음화
    } else if (next.on === "ㄴ" && cur.co === "ㄹ") {
      next.on = "ㄹ"; // 유음화
    }
    // 비음화 (ㄹ이 ㄴ으로 바뀐 뒤에도 한 번 더 본다: 독립 → 독닙 → 동닙)
    if (next.on === "ㄴ" || next.on === "ㅁ") {
      if (cur.co === "ㄱ") cur.co = "ㅇ";
      else if (cur.co === "ㄷ") cur.co = "ㄴ";
      else if (cur.co === "ㅂ") cur.co = "ㅁ";
    }
  }
  return s;
}

function render(syls) {
  let out = "";
  for (let i = 0; i < syls.length; i++) {
    const x = syls[i];
    if (x.raw !== undefined) { out += x.raw; continue; }
    const prev = syls[i - 1];
    // ㄹㄹ은 'll'로 적는다 (신림 실림 → Sillim). 그 밖의 첫소리 ㄹ은 'r'.
    out += (x.on === "ㄹ" && prev && prev.co === "ㄹ") ? "l" : ONSET_ROMAN[x.on];
    out += VOWEL_ROMAN[x.nu] || "";
    out += x.co ? (CODA_ROMAN[x.co] || "") : "";
  }
  return out;
}

/** 한글 낱말 하나를 로마자로. 첫 글자는 대문자. */
export function romanize(word, opts = {}) {
  const r = render(assimilate(decompose(word), opts));
  return r.charAt(0).toUpperCase() + r.slice(1);
}

/**
 * 법정동 이름을 앱의 REGION_LABELS.en 표기로 바꾼다.
 *   성수동1가 → "Seongsu-dong 1-ga"   ·  을지로1가 → "Euljiro 1-ga"
 *   화곡동    → "Hwagok-dong"          ·  청운동   → "Cheongun-dong"
 *   신사동(서울) → "Sinsa-dong (Seoul)"  ← 괄호는 그대로 옮긴다
 */
export function romanizeDong(name) {
  const paren = name.match(/^(.*?)[(（]([^)）]+)[)）]$/);
  if (paren) {
    const inner = romanizeDong(paren[1]);
    const city = CITY_EN[paren[2]] || romanize(paren[2]);
    return `${inner} (${city})`;
  }
  let m;
  if ((m = name.match(/^(.+?)로(\d+)가$/))) return `${romanize(m[1] + "로", { streetRo: true })} ${m[2]}-ga`;
  if ((m = name.match(/^(.+?)동(\d+)가$/))) return `${romanize(m[1])}-dong ${m[2]}-ga`;
  if ((m = name.match(/^(.+?)가(\d+)동$/))) return `${romanize(m[1])}ga ${m[2]}-dong`;
  if ((m = name.match(/^(.+?)동$/))) return `${romanize(m[1])}-dong`;
  if ((m = name.match(/^(.+?)로$/))) return romanize(name, { streetRo: true });
  if ((m = name.match(/^(.+?)읍$/))) return `${romanize(m[1])}-eup`;
  if ((m = name.match(/^(.+?)면$/))) return `${romanize(m[1])}-myeon`;
  if ((m = name.match(/^(.+?)리$/))) return `${romanize(m[1])}-ri`;
  if ((m = name.match(/^(.+?)가$/))) return `${romanize(m[1])}-ga`;
  return romanize(name);
}

const CITY_EN = {
  서울: "Seoul", 부산: "Busan", 대구: "Daegu", 인천: "Incheon", 광주: "Gwangju",
  대전: "Daejeon", 울산: "Ulsan", 세종: "Sejong", 수원: "Suwon", 의정부: "Uijeongbu",
  제주: "Jeju", 성남: "Seongnam", 용인: "Yongin", 고양: "Goyang", 창원: "Changwon",
};
export { CITY_EN };
