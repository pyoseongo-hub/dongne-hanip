// 국어의 로마자 표기법(RR) — 발음 보조용. 완벽한 표준이 아니라 '읽어 주기' 도우미다.
const CHO = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
const JUNG = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
// 받침 27개(+없음). 표기는 종성 대표음.
const JONG = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','h'];
// 받침 자모 이름(자음동화 표를 위해)
const JONG_J = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const CHO_J = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
// 홑받침이 뒤 초성으로 넘어갈 때(연음) 쓸 소리
const LIAISON = {'ㄱ':'g','ㄲ':'kk','ㄴ':'n','ㄷ':'d','ㄹ':'r','ㅁ':'m','ㅂ':'b','ㅅ':'s','ㅆ':'ss','ㅇ':'ng','ㅈ':'j','ㅊ':'ch','ㅋ':'k','ㅌ':'t','ㅍ':'p','ㅎ':''};
// 겹받침은 앞소리를 받침으로 남기고 뒷소리를 넘긴다
// [자음 앞에서 남는 받침, 연음될 때 남는 받침, 연음될 때 넘어가는 소리]
const DOUBLE = {'ㄳ':['k','l','s'],'ㄵ':['n','n','j'],'ㄶ':['n','n',''],'ㄺ':['k','l','g'],'ㄻ':['m','l','m'],'ㄼ':['l','l','b'],'ㄽ':['l','l','s'],'ㄾ':['l','l','t'],'ㄿ':['p','l','p'],'ㅀ':['l','l','']};
// 자음동화: [받침자모][뒤 초성자모] = [바뀐 받침소리, 바뀐 초성소리]
const ASSIM = {
  'ㄱ:ㄴ':['ng','n'],'ㄱ:ㅁ':['ng','m'],'ㄱ:ㄹ':['ng','n'],'ㄱ:ㅎ':['','k'],
  'ㅋ:ㄴ':['ng','n'],'ㅋ:ㅁ':['ng','m'],
  'ㄷ:ㄴ':['n','n'],'ㄷ:ㅁ':['n','m'],'ㄷ:ㄹ':['n','n'],'ㄷ:ㅎ':['','t'],
  'ㅅ:ㄴ':['n','n'],'ㅅ:ㅁ':['n','m'],'ㅅ:ㄹ':['n','n'],
  'ㅆ:ㄴ':['n','n'],'ㅆ:ㅁ':['n','m'],
  'ㅈ:ㄴ':['n','n'],'ㅈ:ㅁ':['n','m'],'ㅊ:ㄴ':['n','n'],'ㅌ:ㄴ':['n','n'],
  'ㅂ:ㄴ':['m','n'],'ㅂ:ㅁ':['m','m'],'ㅂ:ㄹ':['m','n'],'ㅂ:ㅎ':['','p'],
  'ㅍ:ㄴ':['m','n'],'ㅍ:ㅁ':['m','m'],
  'ㅁ:ㄹ':['m','n'],'ㅇ:ㄹ':['ng','n'],
  'ㄴ:ㄹ':['l','l'],'ㄹ:ㄴ':['l','l'],'ㄹ:ㄹ':['l','l'],
  'ㅎ:ㄱ':['','k'],'ㅎ:ㄷ':['','t'],'ㅎ:ㅈ':['','ch'],'ㅎ:ㅂ':['','p'],'ㅎ:ㄴ':['n','n'],
};
const isSyl = (c) => c >= 0xac00 && c <= 0xd7a3;

// 손님이 메뉴판에서 실제로 보는 관용 표기 — RR 보다 이쪽이 알아보기 쉽다
const CONVENTION = [[/gimchi/g,'kimchi'],[/tteokppokki/g,'tteokbokki']];

export function romanize(text) {
  const s = (text || '').normalize('NFC');
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const code = s.codePointAt(i);
    if (!isSyl(code)) { out.push(s[i]); continue; }
    const v = code - 0xac00;
    const jong = v % 28, jung = ((v - jong) / 28) % 21, cho = Math.floor(((v - jong) / 28 - jung) / 21);
    let head = CHO[cho];
    let tail = JONG[jong];
    // 앞 음절의 받침과 이 음절의 초성이 만나는 자리를 앞에서 이미 처리했으므로 여기선 초성만 손본다
    if (out.length && out[out.length - 1] && typeof out[out.length - 1] === 'object') { /* noop */ }
    out.push({ head, jung: JUNG[jung], tail, tailJamo: JONG_J[jong], choJamo: CHO_J[cho] });
  }
  // 이어 붙이면서 받침 → 다음 초성 규칙을 건다
  let res = '';
  for (let i = 0; i < out.length; i++) {
    const cur = out[i];
    if (typeof cur === 'string') { res += cur; continue; }
    let head = cur.head;
    const prev = out[i - 1];
    if (prev && typeof prev === 'object') {
      // prev.tail 은 이미 res 에 안 붙었다 — 아래에서 붙인다
    }
    res += head + cur.jung;
    const next = out[i + 1];
    if (!cur.tailJamo) continue;
    if (next && typeof next === 'object') {
      if (next.choJamo === 'ㅇ') {           // 연음
        const d = DOUBLE[cur.tailJamo];
        if (d) { res += d[1]; next.head = d[2]; }
        else { next.head = LIAISON[cur.tailJamo] ?? cur.tail; }
        continue;
      }
      const key = cur.tailJamo + ':' + next.choJamo;
      if (ASSIM[key]) { res += ASSIM[key][0]; next.head = ASSIM[key][1]; continue; }
      const d = DOUBLE[cur.tailJamo];
      if (d) { res += d[0]; continue; }
      res += cur.tail;
    } else {
      const d = DOUBLE[cur.tailJamo];
      res += d ? d[0] : cur.tail;
    }
  }
  for (const [re, to] of CONVENTION) res = res.replace(re, to);
  return res;
}
