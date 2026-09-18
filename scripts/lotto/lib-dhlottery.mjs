/**
 * 동행복권 공식 당첨번호 받아오기 — lotto-check 와 lotto-history 가 같이 쓴다.
 *
 * ⚠️ 2026-09-18에 사용자 PC에서 이런 일이 있었다:
 *    동행복권이 JSON 대신 <!DOCTYPE html ...> 을 돌려줘서
 *    "Unexpected token '<'" 이라는 알아볼 수 없는 오류가 났다.
 *    그래서 (1) 받은 것이 JSON 인지 먼저 보고, (2) 아니면 사람이 읽을 수 있는 말로 알려주고,
 *    (3) 주소를 두 가지로 시도한다.
 */

const 주소들 = (round) => [
  `https://www.dhlottery.co.kr/common.do?method=getLottoNumber&drwNo=${round}`,
  `https://dhlottery.co.kr/common.do?method=getLottoNumber&drwNo=${round}`,
];

const 머리 = {
  // 브라우저인 척해야 막지 않는 경우가 있다.
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  Referer: 'https://www.dhlottery.co.kr/gameResult.do?method=byWin',
};

export class 못받음 extends Error {
  constructor(말, 힌트) { super(말); this.힌트 = 힌트; }
}

/** 한 회차의 당첨번호를 받아온다. 아직 추첨 전이면 null. */
export async function fetchWinning(round) {
  let 마지막 = null;
  for (const url of 주소들(round)) {
    let res;
    try {
      res = await fetch(url, { headers: 머리, redirect: 'follow' });
    } catch (err) {
      마지막 = new 못받음(
        `인터넷에 닿지 못했습니다 (${err.message})`,
        '인터넷 연결을 확인하세요. 회사·학교 망이면 막혀 있을 수 있습니다.',
      );
      continue;
    }

    if (!res.ok) {
      마지막 = new 못받음(
        `동행복권이 HTTP ${res.status} 를 돌려줬습니다`,
        res.status >= 500 ? '동행복권 쪽 문제입니다. 잠시 뒤 다시 해 보세요.' : '접속이 막혔을 수 있습니다.',
      );
      continue;
    }

    const 본문 = (await res.text()).trim();

    // 🚨 여기가 핵심 — JSON 이 아니면 알아볼 수 있는 말로 알린다.
    if (!본문.startsWith('{')) {
      const 웹페이지인가 = /^<!?\s*(doctype|html)/i.test(본문);
      마지막 = new 못받음(
        웹페이지인가
          ? '동행복권이 자료 대신 웹페이지를 돌려줬습니다'
          : '동행복권이 알아볼 수 없는 답을 돌려줬습니다',
        [
          '🚨 2026-09-18에 사용자 PC에서 확인한 사실입니다 — 잠깐 그런 게 아닙니다.',
          '   동행복권이 프로그램의 직접 요청을 막고 홈페이지로 돌려보냅니다.',
          '   브라우저로 같은 주소를 열어도 홈페이지로 튕깁니다(쿠키가 있어도 마찬가지).',
          '   즉 이건 인터넷이나 이 프로그램의 문제가 아닙니다.',
          '',
          '👉 되는 길은 두 가지입니다. 아래를 보세요.',
        ].join('\n'),
      );
      continue;
    }

    let data;
    try {
      data = JSON.parse(본문);
    } catch {
      마지막 = new 못받음('받은 자료를 읽지 못했습니다', '잠시 뒤 다시 해 보세요.');
      continue;
    }

    if (data.returnValue !== 'success') return null;   // 아직 추첨 전이거나 없는 회차

    return {
      번호: [data.drwtNo1, data.drwtNo2, data.drwtNo3, data.drwtNo4, data.drwtNo5, data.drwtNo6].sort((a, b) => a - b),
      보너스: data.bnusNo,
      추첨일: data.drwNoDate,
      '1등당첨수': data.firstPrzwnerCo,
      '1등당첨금': data.firstWinamnt,
      총판매액: data.totSellamnt,
    };
  }
  throw 마지막 ?? new 못받음('알 수 없는 이유로 못 받았습니다');
}
