const { useEffect, useState } = React;

// ─────────────────────────────────────────────────────────────────────────────
// 📱 폰의 '뒤로 가기'로 **화면만** 닫는다 (2026-09-12 사용자 지적:
//    "폰에서 모든 화면 뒤로가기 누르면 화면 자체가 꺼진다").
//
//    원인은 간단했다 — 이 앱은 히스토리에 **아무것도 안 쌓고 있었다.**
//    주소 동기화가 replaceState만 써서(뒤로 가기 오염을 피하려던 것), 브라우저가 보기엔
//    페이지가 처음부터 끝까지 하나뿐이었다. 그러니 뒤로 가기 = 앱 나가기였다.
//    엘리베이터에 층 버튼을 안 달아 놓고 "왜 1층으로만 가냐"고 한 셈이다.
//
//    고친 방법: 화면이 열릴 때 히스토리에 칸을 **하나 쌓고**(pushState),
//    뒤로 가기가 오면 **맨 위 화면 하나만** 닫는다. 열린 화면이 하나도 없을 때만
//    브라우저에 맡겨 앱을 벗어난다 — 그게 맞는 동작이다.
const BACK_STACK = {
  items: [],      // 지금 겹쳐 있는 화면들 (뒤에 있을수록 위층)
  pending: 0,     // 우리가 스스로 부른 history.back() 수 — 그게 낸 popstate는 무시한다
  pendingAt: 0,   // 그 back()을 부른 시각. 응답이 영영 안 오면 1초 뒤 스스로 푼다
};
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    // 우리가 부른 back()이면 화면을 또 닫지 않는다.
    // ⚠️ back()이 실제로 못 움직이면 popstate가 영영 안 온다 — 그러면 다음 '진짜'
    //    뒤로 가기를 잡아먹는다. 그래서 1초가 지났으면 그냥 푼다.
    if (BACK_STACK.pending > 0) {
      if (Date.now() - BACK_STACK.pendingAt < 1000) { BACK_STACK.pending--; return; }
      BACK_STACK.pending = 0;
    }
    const top = BACK_STACK.items.pop();
    if (top) top.close();   // 없으면 아무것도 안 한다 = 브라우저가 앱을 벗어난다
  });
}

/**
 * 이 화면이 열려 있는 동안 폰의 '뒤로 가기'가 이 화면을 닫게 한다.
 * @param close 닫는 함수 (‹ 단추가 부르는 것과 같은 것을 넘긴다)
 * @param open  열림 여부. 컴포넌트 자체가 열릴 때만 붙는 화면이면 생략한다.
 */
function useBackClose(close, open = true) {
  const closeRef = React.useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const entry = { close: () => closeRef.current() };
    BACK_STACK.items.push(entry);
    try { history.pushState(null, "", location.href); } catch (e) {}
    return () => {
      const i = BACK_STACK.items.indexOf(entry);
      // 이미 빠져 있으면 **뒤로 가기가 닫은 것**이다 — 히스토리도 이미 되돌아갔으니 둘 것.
      if (i < 0) return;
      BACK_STACK.items.splice(i, 1);
      // 여기까지 왔으면 앱 안의 ‹·✕ 로 닫힌 것이다. 쌓아 둔 칸을 되돌린다 —
      // 안 되돌리면 열고 닫을 때마다 빈 칸이 쌓여 뒤로 가기를 여러 번 눌러야 나가게 된다.
      BACK_STACK.pending++;
      BACK_STACK.pendingAt = Date.now();
      try { history.back(); } catch (e) { BACK_STACK.pending--; }
    };
  }, [open]);
}
// ─────────────────────────────────────────────────────────────────────────────

// Approximate center coordinates, used only to guess the closest region to the user
const REGION_COORDS = {
  성수동: { lat: 37.5445, lng: 127.0559 },
  연남동: { lat: 37.5658, lng: 126.9257 },
  을지로: { lat: 37.5663, lng: 126.9910 },
  망원동: { lat: 37.5563, lng: 126.9016 },
  명동: { lat: 37.5636, lng: 126.9838 },
  종로: { lat: 37.5704, lng: 126.9922 },
  강남: { lat: 37.5045, lng: 127.0490 },
  해운대: { lat: 35.1631, lng: 129.1635 },
  남천동: { lat: 35.1364, lng: 129.1082 },
  남산동: { lat: 35.8646, lng: 128.5902 },
  은행동: { lat: 36.3282, lng: 127.4276 },
  송정동: { lat: 35.1398, lng: 126.7932 },
  신포동: { lat: 37.4713, lng: 126.6259 },
  전주: { lat: 35.8150, lng: 127.1530 },
  속초: { lat: 38.2070, lng: 128.5918 },
  제주시: { lat: 33.4996, lng: 126.5312 },
  영등포: { lat: 37.5185, lng: 126.9070 },
  양평동: { lat: 37.5347, lng: 126.8977 },
  면목동: { lat: 37.5838, lng: 127.0870 },
  수유동: { lat: 37.6371, lng: 127.0257 },
  창동: { lat: 37.6531, lng: 127.0473 },
  상계동: { lat: 37.6600, lng: 127.0700 },
  연신내: { lat: 37.6194, lng: 126.9208 },
  목동: { lat: 37.5266, lng: 126.8642 },
  화곡동: { lat: 37.5407, lng: 126.8402 },
  구로동: { lat: 37.4954, lng: 126.8874 },
  가산동: { lat: 37.4784, lng: 126.8825 },
  노량진: { lat: 37.5130, lng: 126.9420 },
  신림동: { lat: 37.4844, lng: 126.9296 },
  천호동: { lat: 37.5384, lng: 127.1237 },
  명지동: { lat: 35.0967, lng: 128.9134 },
  상인동: { lat: 35.8083, lng: 128.5423 },
  용산동: { lat: 35.8264, lng: 128.5236 },
  여의도: { lat: 37.5219, lng: 126.9245 },
  의정부동: { lat: 37.7381, lng: 127.0337 },
  // 수원시 — 가게가 실제로 들어와 있는 법정동만 좌표를 둔다(2026-07-27).
  //   '내 위치'에서 가장 가까운 동네를 고르는 용도라 동 중심의 대략값이면 된다.
  //   나머지 법정동은 가게가 들어올 때 채운다 — 없으면 후보에서 빠질 뿐 앱은 멀쩡하다.
  남수동: { lat: 37.2825, lng: 127.0185 },   // 통닭거리 (팔달문 북동쪽)
  팔달로1가: { lat: 37.2800, lng: 127.0165 },
  지동: { lat: 37.2760, lng: 127.0210 },      // 못골종합시장
  인계동: { lat: 37.2650, lng: 127.0300 },
  우만동: { lat: 37.2830, lng: 127.0330 },
  신풍동: { lat: 37.2860, lng: 127.0125 },    // 행궁동 일대
  원천동: { lat: 37.2830, lng: 127.0640 },    // 광교호수공원 앨리웨이 쪽
  언양: { lat: 35.5664, lng: 129.1206 },
  세종: { lat: 36.4801, lng: 127.2890 },
  고운동: { lat: 36.5160, lng: 127.2290 },
  금남면: { lat: 36.4650, lng: 127.2820 },
  연동면: { lat: 36.5200, lng: 127.3250 },
  연서면: { lat: 36.6260, lng: 127.2530 },
  전의면: { lat: 36.6800, lng: 127.1920 },
  정자동: { lat: 35.6290, lng: 129.4520 },
  봉계: { lat: 35.6530, lng: 129.2470 },
  간절곶: { lat: 35.3590, lng: 129.3600 },
  공덕: { lat: 37.5445, lng: 126.9440 },
  신당동: { lat: 37.5600, lng: 127.0120 },
  삼각지: { lat: 37.5345, lng: 126.9730 },
  장충동: { lat: 37.5590, lng: 127.0070 },
  오장동: { lat: 37.5660, lng: 127.0010 },
  동대문: { lat: 37.5705, lng: 127.0080 },
  다동: { lat: 37.5675, lng: 126.9815 },
  중동: { lat: 36.3305, lng: 127.4290 },
  대흥동: { lat: 36.3253, lng: 127.4210 },
  중리동: { lat: 36.3618, lng: 127.4212 },
  봉산동: { lat: 36.4330, lng: 127.4000 },
  달성공원: { lat: 35.8712, lng: 128.5822 },
  내당동: { lat: 35.8655, lng: 128.5720 },
  신암동: { lat: 35.8839, lng: 128.6210 },
  하빈: { lat: 35.9000, lng: 128.4550 },
  다사: { lat: 35.8850, lng: 128.4430 },
  우암동: { lat: 35.1229, lng: 129.0663 },
  기장: { lat: 35.2446, lng: 129.2135 },
  민락동: { lat: 35.1566, lng: 129.1229 },
  연산동: { lat: 35.1833, lng: 129.1010 },
  괘법동: { lat: 35.1626, lng: 128.9853 },
  구포: { lat: 35.2005, lng: 129.0008 },
  시랑리: { lat: 35.1901, lng: 129.2245 },
  유동: { lat: 35.1570, lng: 126.9060 },
  지산동: { lat: 35.1440, lng: 126.9460 },
  말바우시장: { lat: 35.1750, lng: 126.9170 },
  독립문: { lat: 37.5735, lng: 126.9605 },
  삼선동: { lat: 37.5886, lng: 127.0069 },
  건대: { lat: 37.5403, lng: 127.0695 }, // 건대입구역 기준
  구의동: { lat: 37.5460, lng: 127.0880 },
  필동: { lat: 37.5597, lng: 126.9963 },
  이천동: { lat: 35.8523, lng: 128.5980 },
  온천동: { lat: 35.2200, lng: 129.0850 },
  야탑: { lat: 37.4113, lng: 127.1283 },
  용두동: { lat: 37.5758, lng: 127.0281 },
  용문동: { lat: 37.5390, lng: 126.9600 },
  개항로: { lat: 37.4730, lng: 126.6210 },
  영종도: { lat: 37.4930, lng: 126.5500 },
  부평: { lat: 37.5070, lng: 126.7210 },
  주안: { lat: 37.4650, lng: 126.6800 },
  옥련동: { lat: 37.4230, lng: 126.6490 },
  화평동: { lat: 37.4800, lng: 126.6280 },
  강화: { lat: 37.7470, lng: 126.4880 },
  교동도: { lat: 37.7840, lng: 126.2900 },
  계양: { lat: 37.5710, lng: 126.7370 },
  달동: { lat: 35.5350, lng: 129.3230 },
  전하동: { lat: 35.5080, lng: 129.4250 },
  주전: { lat: 35.5650, lng: 129.4550 },
  포천: { lat: 37.8950, lng: 127.2000 },
  평택: { lat: 36.9920, lng: 127.1130 },
  곤지암: { lat: 37.3480, lng: 127.3430 },
  동두천: { lat: 37.9040, lng: 127.0610 },
  여주: { lat: 37.2980, lng: 127.6370 },
  이천: { lat: 37.2720, lng: 127.4350 },
  가평: { lat: 37.8310, lng: 127.5100 },
  성남: { lat: 37.4200, lng: 127.1270 },
  안양: { lat: 37.3940, lng: 126.9570 },
  부천: { lat: 37.5030, lng: 126.7660 },
  고양: { lat: 37.6580, lng: 126.8320 },
  제천: { lat: 37.1320, lng: 128.1910 },
  옥천: { lat: 36.3060, lng: 127.5710 },
  진천: { lat: 36.8550, lng: 127.4360 },
  영동: { lat: 36.1750, lng: 127.7830 },
  괴산: { lat: 36.8150, lng: 127.7870 },
  보은: { lat: 36.4890, lng: 127.7290 },
  아산: { lat: 36.7900, lng: 127.0020 },
  당진: { lat: 36.8900, lng: 126.6460 },
  홍성: { lat: 36.6010, lng: 126.6610 },
  청양: { lat: 36.4590, lng: 126.8020 },
  태안: { lat: 36.7460, lng: 126.2980 },
  부여: { lat: 36.2760, lng: 126.9100 },
  예산: { lat: 36.6810, lng: 126.8450 },
  협재: { lat: 33.3940, lng: 126.2400 },
  함덕: { lat: 33.5430, lng: 126.6690 },
  구좌: { lat: 33.5230, lng: 126.8550 },
  서귀포: { lat: 33.2530, lng: 126.5600 },
  중문: { lat: 33.2450, lng: 126.4120 },
  표선: { lat: 33.3260, lng: 126.8310 },
  남원읍: { lat: 33.2800, lng: 126.7170 },
  산방산: { lat: 33.2370, lng: 126.3130 },
  모슬포: { lat: 33.2160, lng: 126.2510 },
  용강동: { lat: 37.5410, lng: 126.9430 },
  후포항: { lat: 37.6010, lng: 126.4210 },
  판교: { lat: 37.3900, lng: 127.0760 },
  강진: { lat: 34.6420, lng: 126.7670 },
  장흥: { lat: 34.6816, lng: 126.9070 },
  함평: { lat: 35.0660, lng: 126.5170 },
  무안: { lat: 34.9900, lng: 126.4810 },
  법성포: { lat: 35.3730, lng: 126.4560 },
  구례: { lat: 35.2020, lng: 127.4630 },
  곡성: { lat: 35.2820, lng: 127.2920 },
  독천: { lat: 34.7440, lng: 126.6290 },
  진도: { lat: 34.4870, lng: 126.2630 },
  과역: { lat: 34.6710, lng: 127.2450 },
  완도: { lat: 34.3110, lng: 126.7550 },
  음성: { lat: 36.9400, lng: 127.6900 },
  증평: { lat: 36.7850, lng: 127.5810 },
  성안길: { lat: 36.6350, lng: 127.4890 },
  수안보: { lat: 36.8460, lng: 127.9950 },
  금산: { lat: 36.1030, lng: 127.4880 },
  서천: { lat: 36.1300, lng: 126.5000 },
  장항: { lat: 36.0090, lng: 126.6890 },
  해미: { lat: 36.7110, lng: 126.5450 },
  간월도: { lat: 36.6010, lng: 126.4180 },
  병영: { lat: 35.5680, lng: 129.3270 },
  무거동: { lat: 35.5480, lng: 129.2560 },
  남창: { lat: 35.4270, lng: 129.2680 },
  남목: { lat: 35.5390, lng: 129.4250 },
  성안동: { lat: 35.5740, lng: 129.3080 },
  남영동: { lat: 37.5415, lng: 126.9715 },
  방배동: { lat: 37.4818, lng: 126.9976 },
  논현동: { lat: 37.5109, lng: 127.0227 },
  성산동: { lat: 37.5666, lng: 126.9082 },
  서초동: { lat: 37.4918, lng: 127.0078 },
  현풍: { lat: 35.6926, lng: 128.4423 },
  단양: { lat: 36.9845, lng: 128.3655 },
  병천: { lat: 36.7570, lng: 127.3160 },
  목포: { lat: 34.8118, lng: 126.3922 },
  담양: { lat: 35.3211, lng: 126.9880 },
  경주: { lat: 35.8562, lng: 129.2247 },
  안동: { lat: 36.5684, lng: 128.7294 },
  통영: { lat: 34.8544, lng: 128.4331 },
  진주: { lat: 35.1800, lng: 128.1076 },
  남포동: { lat: 35.0988, lng: 129.0287 },
  차이나타운: { lat: 37.4756, lng: 126.6178 },
  동인동: { lat: 35.8720, lng: 128.6050 },
  동성로: { lat: 35.8690, lng: 128.5940 },
  안지랑: { lat: 35.8290, lng: 128.5790 },
  선화동: { lat: 36.3295, lng: 127.4215 },
  삼성동: { lat: 36.3400, lng: 127.4400 },
  태평동: { lat: 36.3170, lng: 127.3970 },
  충장로: { lat: 35.1480, lng: 126.9170 },
  신정동: { lat: 35.5380, lng: 129.3110 },
  조치원: { lat: 36.6020, lng: 127.2970 },
  안성: { lat: 37.0080, lng: 127.2797 },
  강릉: { lat: 37.7519, lng: 128.8761 },
  군산: { lat: 35.9878, lng: 126.7106 },
  여수: { lat: 34.7382, lng: 127.7357 },
  영도: { lat: 35.0946, lng: 129.0413 },
  구룡포: { lat: 35.9886, lng: 129.5566 },
  춘천: { lat: 37.8813, lng: 127.7300 },
  죽도동: { lat: 36.0353, lng: 129.3660 },
  광양: { lat: 34.9407, lng: 127.6959 },
  마산: { lat: 35.1998, lng: 128.5756 },
  개금동: { lat: 35.1533, lng: 129.0186 },
  순천: { lat: 34.9506, lng: 127.4872 },
  범일동: { lat: 35.1339, lng: 129.0568 },
  부전동: { lat: 35.1580, lng: 129.0595 },
  서문동: { lat: 36.6360, lng: 127.4870 },
  원주: { lat: 37.3422, lng: 127.9202 },
  이태원: { lat: 37.5347, lng: 126.9948 },
  잠실: { lat: 37.5133, lng: 127.1000 },
  고기동: { lat: 37.3225, lng: 127.0906 },
  천안: { lat: 36.8151, lng: 127.1139 },
  익산: { lat: 35.9483, lng: 126.9578 },
  제기동: { lat: 37.5789, lng: 127.0378 },
  통인동: { lat: 37.5797, lng: 126.9700 },
  // 2026-07-21 대규모 지역 확대 (id 153~197)
  황금동: { lat: 35.8309, lng: 128.6489 },
  서동: { lat: 35.2506, lng: 129.0917 },
  양양: { lat: 38.0783, lng: 128.6189 },
  고성: { lat: 38.3800, lng: 128.4680 },
  남산: { lat: 37.5512, lng: 126.9882 },
  모충동: { lat: 36.6255, lng: 127.4589 },
  충주: { lat: 36.9910, lng: 127.9259 },
  공주: { lat: 36.4465, lng: 127.1189 },
  서산: { lat: 36.7848, lng: 126.4503 },
  강경: { lat: 36.1590, lng: 127.0169 },
  대천: { lat: 36.3505, lng: 126.6132 },
  부강: { lat: 36.5230, lng: 127.3480 },
  남원: { lat: 35.4164, lng: 127.3907 },
  정읍: { lat: 35.5699, lng: 126.8560 },
  나주: { lat: 35.0161, lng: 126.7108 },
  해남: { lat: 34.5734, lng: 126.5992 },
  벌교: { lat: 34.8410, lng: 127.3540 },
  애월: { lat: 33.4620, lng: 126.3110 },
  성산: { lat: 33.4586, lng: 126.9210 },
  상남동: { lat: 35.2280, lng: 128.6811 },
  가포동: { lat: 35.1830, lng: 128.5460 },
  김해: { lat: 35.2285, lng: 128.8894 },
  사천: { lat: 35.0036, lng: 128.0642 },
  전포동: { lat: 35.1590, lng: 129.0645 },
  광안: { lat: 35.1532, lng: 129.1187 },
  태화동: { lat: 35.5478, lng: 129.2985 },
  양림동: { lat: 35.1391, lng: 126.9169 },
  상무: { lat: 35.1508, lng: 126.8496 },
  환여동: { lat: 36.0392, lng: 129.3826 },
  영주: { lat: 36.8056, lng: 128.6239 },
  선산: { lat: 36.2596, lng: 128.3213 },
  문경: { lat: 36.5867, lng: 128.1869 },
  // 2026-07-21 지방 대도시 심화 보강 (id 219~226)
  범어동: { lat: 35.8556, lng: 128.6280 },
  칠성시장: { lat: 35.8811, lng: 128.5975 },
  신매동: { lat: 35.8283, lng: 128.6899 },
  둔산동: { lat: 36.3517, lng: 127.3847 },
  장대동: { lat: 36.3629, lng: 127.3459 },
  정동: { lat: 36.3320, lng: 127.4340 },
  성남동: { lat: 35.5411, lng: 129.3211 },
  동래: { lat: 35.2049, lng: 129.0836 },
  // 2026-07-21 대도시 세밀 보강 (id 227~269)
  청담: { lat: 37.5273, lng: 127.0472 },
  압구정: { lat: 37.5274, lng: 127.0287 },
  신성동: { lat: 36.3765, lng: 127.3651 },
  수성못: { lat: 35.8281, lng: 128.6217 },
  만촌동: { lat: 35.8577, lng: 128.6398 },
  팔공산: { lat: 35.9748, lng: 128.6889 },
  신안동: { lat: 35.1706, lng: 126.8916 },
  대인시장: { lat: 35.1499, lng: 126.9179 },
  평동: { lat: 35.1662, lng: 126.7311 },
  봉선동: { lat: 35.1215, lng: 126.9134 },
  반송동: { lat: 35.2216, lng: 129.1522 },
  대연동: { lat: 35.1332, lng: 129.0902 },
  초량동: { lat: 35.1170, lng: 129.0409 },
  주례동: { lat: 35.1547, lng: 128.9887 },
  // 2026-07-21 대도시 세밀 보강 2차 (id 270~292)
  홍대: { lat: 37.5563, lng: 126.9238 },
  신촌: { lat: 37.5596, lng: 126.9424 },
  서울역: { lat: 37.5547, lng: 126.9707 },
  삼청동: { lat: 37.5824, lng: 126.9814 },
  성북동: { lat: 37.5936, lng: 126.9997 },
  연희동: { lat: 37.5687, lng: 126.9358 },
  신탄진: { lat: 36.4460, lng: 127.4180 },
  가양동: { lat: 36.3399, lng: 127.4531 },
  판암동: { lat: 36.3298, lng: 127.4681 },
  대명동: { lat: 35.8479, lng: 128.5731 },
  반월당: { lat: 35.8659, lng: 128.5936 },
  침산동: { lat: 35.8952, lng: 128.5834 },
  대현동: { lat: 35.8895, lng: 128.6062 },
  동명동: { lat: 35.1523, lng: 126.9218 },
  첨단동: { lat: 35.2296, lng: 126.8494 },
  중앙동: { lat: 35.1046, lng: 129.0329 },
  괴정동: { lat: 35.0999, lng: 128.9917 },
  장림동: { lat: 35.0876, lng: 128.9648 },
  다대포: { lat: 35.0491, lng: 128.9701 },
  // 2026-07-21 전통시장·비건 보강 (id 313~328)
  정선: { lat: 37.3805, lng: 128.6608 },
  동대신동: { lat: 35.1053, lng: 129.0189 },
  운림동: { lat: 35.1290, lng: 126.9564 },
  청라동: { lat: 37.5346, lng: 126.6294 },
  구월동: { lat: 37.4477, lng: 126.7043 },
  // 2026-07-22 지방 소도시·명물 간식 확대 (id 458~489)
  강구항: { lat: 36.3590, lng: 129.3880 },
  죽변: { lat: 37.0560, lng: 129.4220 },
  청송: { lat: 36.5100, lng: 129.0600 },
  용궁: { lat: 36.5880, lng: 128.2990 },
  의성: { lat: 36.3520, lng: 128.6970 },
  지례: { lat: 35.9900, lng: 128.0100 },
  금오산: { lat: 36.1080, lng: 128.3180 },
  상주: { lat: 36.4130, lng: 128.1570 },
  밀양: { lat: 35.3770, lng: 128.6690 },
  하동: { lat: 35.0670, lng: 127.7510 },
  남해: { lat: 34.8280, lng: 127.9900 },
  함안: { lat: 35.2530, lng: 128.4040 },
  거제: { lat: 34.8730, lng: 128.6260 },
  창녕: { lat: 35.5300, lng: 128.4000 },
  양산: { lat: 35.4870, lng: 129.0640 },
  진해: { lat: 35.1470, lng: 128.6580 },
  우도: { lat: 33.4940, lng: 126.9650 },
  부안: { lat: 35.7318, lng: 126.7330 },
  진안: { lat: 35.7917, lng: 127.4248 },
  고창: { lat: 35.4358, lng: 126.7020 },
  인제: { lat: 38.2278, lng: 128.3672 },
  인사동: { lat: 37.5744, lng: 126.9856 },
  이촌동: { lat: 37.5227, lng: 126.9723 },
  반포동: { lat: 37.5080, lng: 126.9954 },
  잠원동: { lat: 37.5140, lng: 127.0110 }, // 한남대교 남단 · 잠원한강공원
  아미동: { lat: 35.0955, lng: 129.0146 },
  보광동: { lat: 37.5265, lng: 126.9997 },
  신사동: { lat: 37.5203, lng: 127.0203 },
  원서동: { lat: 37.5797, lng: 126.9880 },
  장성: { lat: 35.3019, lng: 126.7847 },
  삼산동: { lat: 35.5384, lng: 129.3114 },
  장생포: { lat: 35.5019, lng: 129.3874 },
  일산동: { lat: 35.4966, lng: 129.4310 },
  의령: { lat: 35.3222, lng: 128.2617 },
  함양: { lat: 35.6479, lng: 127.8078 },
  산청: { lat: 35.4156, lng: 127.8734 },
  합천: { lat: 35.5667, lng: 128.1656 },
  "고성(경남)": { lat: 34.9731, lng: 128.3229 },
  "삼성동(서울)": { lat: 37.5140, lng: 127.0565 },
  거창: { lat: 35.6867, lng: 127.9095 },
  나성동: { lat: 36.4972, lng: 127.2617 },
  용현동: { lat: 37.4522, lng: 126.6508 },
  숭의동: { lat: 37.4646, lng: 126.6505 },
  소래포구: { lat: 37.4004, lng: 126.7387 },
  백령도: { lat: 37.9660, lng: 124.6320 },
  남대문: { lat: 37.5592, lng: 126.9776 },
  한남동: { lat: 37.5360, lng: 127.0010 },
  // 의정부시 법정동 전체(2026-07-25). 2026-07-26에 "의정부" → "의정부동"으로 이름을 바로잡았다 —
  // '구·군 전체'가 생기면서 "의정부시 전체"와 동네 칩 "의정부"가 헷갈렸다(사용자 지적).
  // 부산 민락동·인천 용현동과 이름이 겹쳐 "(의정부)"를 붙여 구분했다.
  가능동: { lat: 37.7470, lng: 127.0390 },
  녹양동: { lat: 37.7610, lng: 127.0420 },
  호원동: { lat: 37.7180, lng: 127.0460 },
  장암동: { lat: 37.7040, lng: 127.0540 },
  신곡동: { lat: 37.7420, lng: 127.0620 },
  금오동: { lat: 37.7530, lng: 127.0600 },
  자일동: { lat: 37.7680, lng: 127.0730 },
  "용현동(의정부)": { lat: 37.7460, lng: 127.0730 },
  "민락동(의정부)": { lat: 37.7570, lng: 127.0900 },
  산곡동: { lat: 37.7740, lng: 127.0900 },
  낙양동: { lat: 37.7660, lng: 127.0960 },
  고산동: { lat: 37.7280, lng: 127.0870 },
};

function nearestRegion(lat, lng) {
  let best = REGIONS[0];
  let bestDist = Infinity;
  REGIONS.forEach((rg) => {
    const c = REGION_COORDS[rg];
    // 🛟 좌표를 아직 안 넣은 동네는 건너뛴다 (2026-07-27).
    //   왜 필요한가: 새 도시를 시작할 때 **법정동을 먼저 전부 등록**하는데(수원 56곳),
    //   그 동네들 좌표까지 한꺼번에 확인할 수는 없다. 예전 코드는 c가 없으면 c.lat에서
    //   그대로 터져 '내 위치' 버튼이 앱째로 죽었다. 좌표는 가게가 실제로 들어온 동네부터
    //   채워 나가면 되고, 없는 동네는 '가장 가까운 동네' 후보에서 빠질 뿐이다.
    if (!c) return;
    const d = Math.pow(c.lat - lat, 2) + Math.pow(c.lng - lng, 2);
    if (d < bestDist) { bestDist = d; best = rg; }
  });
  return best;
}

// 지역 이름 다국어 표기 (일본어·중국어는 한자 표기가 더 익숙함)
const REGION_LABELS = {
  en: {
    // ── 경상남도 법정동 (2026-09-09, scripts/add-city-dongs.mjs) ──
    "북동(경상남도)": "Buk-dong (Gyeongsangnamdo)", "중동(경상남도)": "Jung-dong (Gyeongsangnamdo)",
    "서상동(창원)": "Seosang-dong (Changwon)", "소답동": "Sodap-dong", "도계동": "Dogye-dong",
    "동정동": "Dongjeong-dong", "소계동": "Sogye-dong", "용동(경상남도)": "Yong-dong (Gyeongsangnamdo)",
    "덕정동(창원)": "Deokjeong-dong (Changwon)", "지귀동": "Jigwi-dong",
    "서곡동(경상남도)": "Seogok-dong (Gyeongsangnamdo)", "봉림동(경상남도)": "Bongnim-dong (Gyeongsangnamdo)",
    "퇴촌동(창원)": "Toechon-dong (Changwon)", "명곡동(창원)": "Myeonggok-dong (Changwon)", "반계동": "Bangye-dong",
    "사화동": "Sahwa-dong", "차용동": "Chayong-dong", "내리동": "Naeri-dong", "명서동": "Myeongseo-dong",
    "사림동": "Sarim-dong", "봉곡동(창원)": "Bonggok-dong (Changwon)", "팔용동": "Paryong-dong", "동읍": "Dong-eup",
    "북면(경상남도)": "Buk-myeon (Gyeongsangnamdo)", "대산면(창원)": "Daesan-myeon (Changwon)",
    "토월동": "Towol-dong", "사파정동": "Sapajeong-dong", "가음정동": "Gaeumjeong-dong",
    "외동(창원)": "Oe-dong (Changwon)", "대방동(창원)": "Daebang-dong (Changwon)",
    "남산동(경상남도)": "Namsan-dong (Gyeongsangnamdo)", "삼정자동": "Samjeongja-dong", "천선동": "Cheonseon-dong",
    "불모산동": "Bulmosan-dong", "안민동": "Anmin-dong", "내동(창원)": "Nae-dong (Changwon)", "남지동": "Namji-dong",
    "상복동": "Sangbok-dong", "완암동": "Wanam-dong", "창곡동(경상남도)": "Changgok-dong (Gyeongsangnamdo)",
    "월림동": "Wollim-dong", "적현동": "Jeokhyeon-dong", "양곡동": "Yanggok-dong",
    "반송동(경상남도)": "Bansong-dong (Gyeongsangnamdo)", "귀산동": "Gwisan-dong",
    "귀곡동(창원)": "Gwigok-dong (Changwon)", "귀현동": "Gwihyeon-dong",
    "신촌동(경상남도)": "Sinchon-dong (Gyeongsangnamdo)", "반지동": "Banji-dong",
    "중앙동(창원)": "Jungang-dong (Changwon)", "반림동": "Ballim-dong", "성주동": "Seongju-dong",
    "웅남동": "Ungnam-dong", "사파동": "Sapa-dong", "가음동": "Gaeum-dong",
    "성산동(경상남도)": "Seongsan-dong (Gyeongsangnamdo)", "남양동(창원)": "Namyang-dong (Changwon)",
    "용지동": "Yongji-dong", "용호동(경상남도)": "Yongho-dong (Gyeongsangnamdo)",
    "신월동(창원)": "Sinwol-dong (Changwon)", "대원동": "Daewon-dong", "두대동": "Dudae-dong",
    "삼동동": "Samdong-dong", "교방동": "Gyobang-dong", "교원동": "Gyowon-dong",
    "남성동(창원)": "Namseong-dong (Changwon)", "대내동": "Daenae-dong", "대성동1가": "Daeseong-dong 1-ga",
    "대성동2가": "Daeseong-dong 2-ga", "대외동": "Daeoe-dong", "대창동": "Daechang-dong", "덕동동": "Deokdong-dong",
    "동성동(창원)": "Dongseong-dong (Changwon)", "두월동1가": "Duwol-dong 1-ga", "두월동2가": "Duwol-dong 2-ga",
    "두월동3가": "Duwol-dong 3-ga", "문화동(창원)": "Munhwa-dong (Changwon)",
    "반월동(경상남도)": "Banwol-dong (Gyeongsangnamdo)", "부림동(경상남도)": "Burim-dong (Gyeongsangnamdo)",
    "산호동": "Sanho-dong", "서성동(경상남도)": "Seoseong-dong (Gyeongsangnamdo)", "성호동": "Seongho-dong",
    "수성동(경상남도)": "Suseong-dong (Gyeongsangnamdo)", "신창동(경상남도)": "Sinchang-dong (Gyeongsangnamdo)",
    "신포동1가": "Sinpo-dong 1-ga", "신포동2가": "Sinpo-dong 2-ga", "신흥동(창원)": "Sinheung-dong (Changwon)",
    "완월동": "Wanwol-dong", "월남동1가": "Wollam-dong 1-ga", "월남동2가": "Wollam-dong 2-ga",
    "월남동3가": "Wollam-dong 3-ga", "월남동4가": "Wollam-dong 4-ga", "월남동5가": "Wollam-dong 5-ga",
    "월영동": "Woryeong-dong", "월포동": "Wolpo-dong", "예곡동": "Yegok-dong", "오동동": "Odong-dong",
    "우산동(경상남도)": "Usan-dong (Gyeongsangnamdo)", "유록동": "Yurok-dong", "자산동": "Jasan-dong",
    "장군동1가": "Janggun-dong 1-ga", "장군동2가": "Janggun-dong 2-ga", "장군동3가": "Janggun-dong 3-ga",
    "장군동4가": "Janggun-dong 4-ga", "장군동5가": "Janggun-dong 5-ga", "중성동": "Jungseong-dong",
    "중앙동1가(경상남도)": "Jungang-dong 1-ga (Gyeongsangnamdo)",
    "중앙동2가(경상남도)": "Jungang-dong 2-ga (Gyeongsangnamdo)",
    "중앙동3가(경상남도)": "Jungang-dong 3-ga (Gyeongsangnamdo)", "창동(경상남도)": "Chang-dong (Gyeongsangnamdo)",
    "창포동1가": "Changpo-dong 1-ga", "창포동2가": "Changpo-dong 2-ga", "창포동3가": "Changpo-dong 3-ga",
    "청계동": "Cheonggye-dong", "추산동": "Chusan-dong", "평화동": "Pyeonghwa-dong", "화영동": "Hwayeong-dong",
    "해운동": "Haeun-dong", "현동(창원)": "Hyeon-dong (Changwon)",
    "홍문동(경상남도)": "Hongmun-dong (Gyeongsangnamdo)", "구산면": "Gusan-myeon",
    "진동면(경상남도)": "Jindong-myeon (Gyeongsangnamdo)", "진북면": "Jinbuk-myeon", "진전면": "Jinjeon-myeon",
    "구암동(경상남도)": "Guam-dong (Gyeongsangnamdo)", "두척동": "Ducheok-dong", "봉암동": "Bongam-dong",
    "석전동": "Seokjeon-dong", "양덕동(경상남도)": "Yangdeok-dong (Gyeongsangnamdo)", "합성동": "Hapseong-dong",
    "회성동": "Hoeseong-dong", "회원동": "Hoewon-dong", "내서읍": "Naeseo-eup",
    "동상동(창원)": "Dongsang-dong (Changwon)", "도천동(창원)": "Docheon-dong (Changwon)", "도만동": "Doman-dong",
    "비봉동": "Bibong-dong", "태평동(창원)": "Taepyeong-dong (Changwon)",
    "충의동(경상남도)": "Chungui-dong (Gyeongsangnamdo)", "무송동": "Musong-dong",
    "인의동(경상남도)": "Inui-dong (Gyeongsangnamdo)", "숭인동(경상남도)": "Sungin-dong (Gyeongsangnamdo)",
    "대영동": "Daeyeong-dong", "남빈동(경상남도)": "Nambin-dong (Gyeongsangnamdo)", "앵곡동": "Aenggok-dong",
    "제황산동": "Jehwangsan-dong", "속천동": "Sokcheon-dong", "대죽동": "Daejuk-dong", "안곡동": "Angok-dong",
    "수송동(경상남도)": "Susong-dong (Gyeongsangnamdo)", "회현동": "Hoehyeon-dong",
    "익선동(경상남도)": "Ikseon-dong (Gyeongsangnamdo)", "창선동": "Changseon-dong",
    "대천동(경상남도)": "Daecheon-dong (Gyeongsangnamdo)", "광화동": "Gwanghwa-dong", "통신동": "Tongsin-dong",
    "부흥동": "Buheung-dong", "중평동": "Jungpyeong-dong", "근화동(경상남도)": "Geunhwa-dong (Gyeongsangnamdo)",
    "송죽동(경상남도)": "Songjuk-dong (Gyeongsangnamdo)", "화천동": "Hwacheon-dong",
    "송학동(경상남도)": "Songhak-dong (Gyeongsangnamdo)", "대흥동(경상남도)": "Daeheung-dong (Gyeongsangnamdo)",
    "평안동(창원)": "Pyeongan-dong (Changwon)", "충무동(경상남도)": "Chungmu-dong (Gyeongsangnamdo)",
    "인사동(창원)": "Insa-dong (Changwon)", "여좌동": "Yeojwa-dong", "태백동": "Taebaek-dong",
    "경화동": "Gyeonghwa-dong", "석동": "Seok-dong", "이동(창원)": "I-dong (Changwon)", "자은동": "Jaeun-dong",
    "덕산동(경상남도)": "Deoksan-dong (Gyeongsangnamdo)", "풍호동": "Pungho-dong",
    "장천동(경상남도)": "Jangcheon-dong (Gyeongsangnamdo)", "행암동(경상남도)": "Haengam-dong (Gyeongsangnamdo)",
    "북부동(창원)": "Bukbu-dong (Changwon)", "성내동(경상남도)": "Seongnae-dong (Gyeongsangnamdo)",
    "서중동": "Seojung-dong", "남문동(경상남도)": "Nammun-dong (Gyeongsangnamdo)", "제덕동": "Jedeok-dong",
    "수도동": "Sudo-dong", "연도동": "Yeondo-dong", "명동(창원)": "Myeong-dong (Changwon)", "죽곡동": "Jukgok-dong",
    "원포동": "Wonpo-dong", "마천동(경상남도)": "Macheon-dong (Gyeongsangnamdo)", "소사동": "Sosa-dong",
    "대장동": "Daejang-dong", "두동": "Du-dong", "청안동": "Cheongan-dong", "안골동": "Angol-dong",
    "용원동": "Yongwon-dong", "가주동(경상남도)": "Gaju-dong (Gyeongsangnamdo)", "망경동": "Manggyeong-dong",
    "주약동": "Juyak-dong", "강남동": "Gangnam-dong", "칠암동": "Chiram-dong", "본성동": "Bonseong-dong",
    "동성동(진주)": "Dongseong-dong (Jinju)", "남성동(진주)": "Namseong-dong (Jinju)",
    "인사동(진주)": "Insa-dong (Jinju)", "대안동(경상남도)": "Daean-dong (Gyeongsangnamdo)",
    "평안동(진주)": "Pyeongan-dong (Jinju)", "중안동": "Jungan-dong", "계동(경상남도)": "Gye-dong (Gyeongsangnamdo)",
    "봉곡동(진주)": "Bonggok-dong (Jinju)", "상봉동(경상남도)": "Sangbong-dong (Gyeongsangnamdo)",
    "봉래동": "Bongnae-dong", "수정동(경상남도)": "Sujeong-dong (Gyeongsangnamdo)",
    "장대동(경상남도)": "Jangdae-dong (Gyeongsangnamdo)", "옥봉동": "Okbong-dong",
    "상대동(경상남도)": "Sangdae-dong (Gyeongsangnamdo)", "하대동": "Hadae-dong",
    "상평동(경상남도)": "Sangpyeong-dong (Gyeongsangnamdo)", "초전동": "Chojeon-dong",
    "장재동(경상남도)": "Jangjae-dong (Gyeongsangnamdo)", "하촌동": "Hachon-dong",
    "신안동(경상남도)": "Sinan-dong (Gyeongsangnamdo)", "평거동": "Pyeonggeo-dong",
    "이현동(경상남도)": "Ihyeon-dong (Gyeongsangnamdo)", "유곡동(경상남도)": "Yugok-dong (Gyeongsangnamdo)",
    "판문동": "Panmun-dong", "귀곡동(진주)": "Gwigok-dong (Jinju)",
    "가좌동(경상남도)": "Gajwa-dong (Gyeongsangnamdo)", "호탄동": "Hotan-dong", "충무공동": "Chungmugong-dong",
    "문산읍(경상남도)": "Munsan-eup (Gyeongsangnamdo)", "내동면": "Naedong-myeon", "정촌면": "Jeongchon-myeon",
    "금곡면": "Geumgok-myeon", "진성면": "Jinseong-myeon", "일반성면": "Ilbanseong-myeon",
    "이반성면": "Ibanseong-myeon", "사봉면": "Sabong-myeon", "지수면": "Jisu-myeon", "대곡면": "Daegok-myeon",
    "금산면(경상남도)": "Geumsan-myeon (Gyeongsangnamdo)", "집현면": "Jiphyeon-myeon", "미천면": "Micheon-myeon",
    "명석면": "Myeongseok-myeon", "대평면": "Daepyeong-myeon", "수곡면": "Sugok-myeon",
    "도천동(통영)": "Docheon-dong (Tongyeong)", "서호동(경상남도)": "Seoho-dong (Gyeongsangnamdo)",
    "명정동": "Myeongjeong-dong", "항남동": "Hangnam-dong", "중앙동(통영)": "Jungang-dong (Tongyeong)",
    "문화동(통영)": "Munhwa-dong (Tongyeong)", "태평동(통영)": "Taepyeong-dong (Tongyeong)",
    "동호동(경상남도)": "Dongho-dong (Gyeongsangnamdo)", "정량동": "Jeongnyang-dong", "북신동": "Buksin-dong",
    "무전동": "Mujeon-dong", "평림동": "Pyeongnim-dong", "인평동(경상남도)": "Inpyeong-dong (Gyeongsangnamdo)",
    "당동(경상남도)": "Dang-dong (Gyeongsangnamdo)", "미수동": "Misu-dong", "봉평동": "Bongpyeong-dong",
    "도남동(경상남도)": "Donam-dong (Gyeongsangnamdo)", "산양읍": "Sanyang-eup", "용남면": "Yongnam-myeon",
    "도산면(경상남도)": "Dosan-myeon (Gyeongsangnamdo)", "광도면": "Gwangdo-myeon", "욕지면": "Yokji-myeon",
    "한산면(경상남도)": "Hansan-myeon (Gyeongsangnamdo)", "사량면": "Saryang-myeon",
    "동동(경상남도)": "Dong-dong (Gyeongsangnamdo)", "서동(경상남도)": "Seo-dong (Gyeongsangnamdo)",
    "선구동": "Seongu-dong", "동금동": "Donggeum-dong", "서금동": "Seogeum-dong", "동림동": "Dongnim-dong",
    "좌룡동": "Jwaryong-dong", "벌리동": "Beolli-dong", "용강동(경상남도)": "Yonggang-dong (Gyeongsangnamdo)",
    "와룡동(경상남도)": "Waryong-dong (Gyeongsangnamdo)", "봉남동(경상남도)": "Bongnam-dong (Gyeongsangnamdo)",
    "이금동": "Igeum-dong", "이홀동": "Ihol-dong", "궁지동": "Gungji-dong", "사등동": "Sadeung-dong",
    "향촌동(경상남도)": "Hyangchon-dong (Gyeongsangnamdo)", "대방동(사천)": "Daebang-dong (Sacheon)",
    "실안동": "Siran-dong", "마도동": "Mado-dong", "늑도동": "Neukdo-dong",
    "신수동(경상남도)": "Sinsu-dong (Gyeongsangnamdo)", "백천동(경상남도)": "Baekcheon-dong (Gyeongsangnamdo)",
    "신벽동": "Sinbyeok-dong", "노룡동": "Noryong-dong", "대포동(경상남도)": "Daepo-dong (Gyeongsangnamdo)",
    "송포동": "Songpo-dong", "죽림동(경상남도)": "Jungnim-dong (Gyeongsangnamdo)", "사천읍": "Sacheon-eup",
    "정동면": "Jeongdong-myeon", "사남면": "Sanam-myeon", "용현면": "Yonghyeon-myeon", "축동면": "Chukdong-myeon",
    "곤양면": "Gonyang-myeon", "곤명면": "Gonmyeong-myeon", "서포면": "Seopo-myeon",
    "동상동(김해)": "Dongsang-dong (Gimhae)", "서상동(김해)": "Seosang-dong (Gimhae)",
    "부원동(경상남도)": "Buwon-dong (Gyeongsangnamdo)", "봉황동(경상남도)": "Bonghwang-dong (Gyeongsangnamdo)",
    "대성동(경상남도)": "Daeseong-dong (Gyeongsangnamdo)", "구산동(경상남도)": "Gusan-dong (Gyeongsangnamdo)",
    "삼계동": "Samgye-dong", "내동(김해)": "Nae-dong (Gimhae)", "외동(김해)": "Oe-dong (Gimhae)",
    "흥동": "Heung-dong", "풍유동": "Pungyu-dong", "명법동": "Myeongbeop-dong", "이동(김해)": "I-dong (Gimhae)",
    "화목동": "Hwamok-dong", "전하동(경상남도)": "Jeonha-dong (Gyeongsangnamdo)", "강동": "Gang-dong",
    "삼정동(경상남도)": "Samjeong-dong (Gyeongsangnamdo)", "어방동": "Eobang-dong", "삼방동": "Sambang-dong",
    "안동(경상남도)": "An-dong (Gyeongsangnamdo)", "지내동": "Jinae-dong", "불암동": "Buram-dong",
    "유하동": "Yuha-dong", "내덕동": "Naedeok-dong", "부곡동(경상남도)": "Bugok-dong (Gyeongsangnamdo)",
    "무계동": "Mugye-dong", "신문동": "Sinmun-dong", "삼문동(김해)": "Sammun-dong (Gimhae)",
    "대청동": "Daecheong-dong", "관동동": "Gwandong-dong", "율하동(경상남도)": "Yulha-dong (Gyeongsangnamdo)",
    "장유동": "Jangyu-dong", "응달동": "Eungdal-dong", "수가동": "Suga-dong", "진영읍": "Jinyeong-eup",
    "주촌면": "Juchon-myeon", "진례면": "Jillye-myeon", "한림면": "Hallim-myeon", "생림면": "Saengnim-myeon",
    "상동면(김해)": "Sangdong-myeon (Gimhae)", "대동면(경상남도)": "Daedong-myeon (Gyeongsangnamdo)",
    "내일동": "Naeil-dong", "내이동": "Naei-dong", "교동(밀양)": "Gyo-dong (Miryang)",
    "삼문동(밀양)": "Sammun-dong (Miryang)", "남포동(경상남도)": "Nampo-dong (Gyeongsangnamdo)",
    "용평동": "Yongpyeong-dong", "활성동": "Hwalseong-dong", "가곡동(경상남도)": "Gagok-dong (Gyeongsangnamdo)",
    "삼랑진읍": "Samnangjin-eup", "하남읍": "Hanam-eup", "부북면": "Bubuk-myeon",
    "상동면(밀양)": "Sangdong-myeon (Miryang)", "산외면(경상남도)": "Sanoe-myeon (Gyeongsangnamdo)",
    "산내면(경상남도)": "Sannae-myeon (Gyeongsangnamdo)", "단장면": "Danjang-myeon",
    "상남면(경상남도)": "Sangnam-myeon (Gyeongsangnamdo)", "초동면": "Chodong-myeon", "무안면": "Muan-myeon",
    "청도면": "Cheongdo-myeon", "능포동": "Neungpo-dong", "장승포동": "Jangseungpo-dong", "두모동": "Dumo-dong",
    "아양동(경상남도)": "Ayang-dong (Gyeongsangnamdo)", "아주동": "Aju-dong", "옥포동": "Okpo-dong",
    "덕포동(경상남도)": "Deokpo-dong (Gyeongsangnamdo)", "장평동": "Jangpyeong-dong",
    "고현동(경상남도)": "Gohyeon-dong (Gyeongsangnamdo)", "상동동(경상남도)": "Sangdong-dong (Gyeongsangnamdo)",
    "문동동": "Mundong-dong", "삼거동(경상남도)": "Samgeo-dong (Gyeongsangnamdo)",
    "양정동(경상남도)": "Yangjeong-dong (Gyeongsangnamdo)", "수월동": "Suwol-dong", "일운면": "Irun-myeon",
    "동부면": "Dongbu-myeon", "남부면": "Nambu-myeon", "거제면": "Geoje-myeon", "둔덕면": "Dundeok-myeon",
    "사등면": "Sadeung-myeon", "연초면": "Yeoncho-myeon", "하청면": "Hacheong-myeon", "장목면": "Jangmok-myeon",
    "다방동": "Dabang-dong", "남부동(경상남도)": "Nambu-dong (Gyeongsangnamdo)", "중부동": "Jungbu-dong",
    "북부동(양산)": "Bukbu-dong (Yangsan)", "명곡동(양산)": "Myeonggok-dong (Yangsan)",
    "신기동(경상남도)": "Singi-dong (Gyeongsangnamdo)", "북정동(경상남도)": "Bukjeong-dong (Gyeongsangnamdo)",
    "산막동(경상남도)": "Sanmak-dong (Gyeongsangnamdo)", "호계동(경상남도)": "Hogye-dong (Gyeongsangnamdo)",
    "교동(양산)": "Gyo-dong (Yangsan)", "유산동(경상남도)": "Yusan-dong (Gyeongsangnamdo)", "어곡동": "Eogok-dong",
    "용당동(경상남도)": "Yongdang-dong (Gyeongsangnamdo)", "삼호동": "Samho-dong",
    "명동(양산)": "Myeong-dong (Yangsan)", "주남동": "Junam-dong", "소주동": "Soju-dong", "주진동": "Jujin-dong",
    "평산동(경상남도)": "Pyeongsan-dong (Gyeongsangnamdo)", "덕계동(경상남도)": "Deokgye-dong (Gyeongsangnamdo)",
    "매곡동(경상남도)": "Maegok-dong (Gyeongsangnamdo)", "물금읍": "Mulgeum-eup",
    "동면(경상남도)": "Dong-myeon (Gyeongsangnamdo)", "원동면(경상남도)": "Wondong-myeon (Gyeongsangnamdo)",
    "상북면(경상남도)": "Sangbuk-myeon (Gyeongsangnamdo)", "하북면": "Habuk-myeon", "의령읍": "Uiryeong-eup",
    "가례면": "Garye-myeon", "칠곡면": "Chilgok-myeon", "대의면": "Daeui-myeon",
    "화정면(경상남도)": "Hwajeong-myeon (Gyeongsangnamdo)", "용덕면": "Yongdeok-myeon", "정곡면": "Jeonggok-myeon",
    "지정면(경상남도)": "Jijeong-myeon (Gyeongsangnamdo)", "낙서면": "Nakseo-myeon", "부림면": "Burim-myeon",
    "봉수면": "Bongsu-myeon", "궁류면": "Gungnyu-myeon", "유곡면": "Yugok-myeon", "가야읍": "Gaya-eup",
    "칠원읍": "Chirwon-eup", "함안면": "Haman-myeon", "군북면(경상남도)": "Gunbuk-myeon (Gyeongsangnamdo)",
    "법수면": "Beopsu-myeon", "대산면(함안)": "Daesan-myeon (Haman)", "칠서면": "Chilseo-myeon",
    "칠북면": "Chilbuk-myeon", "산인면": "Sanin-myeon", "여항면": "Yeohang-myeon", "창녕읍": "Changnyeong-eup",
    "남지읍": "Namji-eup", "고암면": "Goam-myeon", "성산면(경상남도)": "Seongsan-myeon (Gyeongsangnamdo)",
    "대합면": "Daehap-myeon", "이방면": "Ibang-myeon", "유어면": "Yueo-myeon", "대지면": "Daeji-myeon",
    "계성면": "Gyeseong-myeon", "영산면": "Yeongsan-myeon", "장마면": "Jangma-myeon", "도천면": "Docheon-myeon",
    "길곡면": "Gilgok-myeon", "부곡면": "Bugok-myeon", "고성읍": "Goseong-eup",
    "삼산면(경상남도)": "Samsan-myeon (Gyeongsangnamdo)", "하일면": "Hail-myeon", "하이면": "Hai-myeon",
    "상리면": "Sangni-myeon", "대가면(경상남도)": "Daega-myeon (Gyeongsangnamdo)", "영현면": "Yeonghyeon-myeon",
    "영오면": "Yeongo-myeon", "개천면": "Gaecheon-myeon", "구만면": "Guman-myeon", "회화면": "Hoehwa-myeon",
    "마암면": "Maam-myeon", "동해면(경상남도)": "Donghae-myeon (Gyeongsangnamdo)", "거류면": "Georyu-myeon",
    "남해읍": "Namhae-eup", "이동면(경상남도)": "Idong-myeon (Gyeongsangnamdo)", "상주면": "Sangju-myeon",
    "삼동면(경상남도)": "Samdong-myeon (Gyeongsangnamdo)", "미조면": "Mijo-myeon",
    "남면(경상남도)": "Nam-myeon (Gyeongsangnamdo)", "서면(경상남도)": "Seo-myeon (Gyeongsangnamdo)",
    "고현면": "Gohyeon-myeon", "설천면(경상남도)": "Seolcheon-myeon (Gyeongsangnamdo)", "창선면": "Changseon-myeon",
    "하동읍": "Hadong-eup", "화개면": "Hwagae-myeon", "악양면": "Agyang-myeon", "적량면": "Jeongnyang-myeon",
    "횡천면": "Hoengcheon-myeon", "고전면": "Gojeon-myeon", "금남면(경상남도)": "Geumnam-myeon (Gyeongsangnamdo)",
    "진교면": "Jingyo-myeon", "양보면": "Yangbo-myeon", "북천면": "Bukcheon-myeon", "청암면": "Cheongam-myeon",
    "옥종면": "Okjong-myeon", "금성면(경상남도)": "Geumseong-myeon (Gyeongsangnamdo)", "산청읍": "Sancheong-eup",
    "차황면": "Chahwang-myeon", "오부면": "Obu-myeon", "생초면": "Saengcho-myeon", "금서면": "Geumseo-myeon",
    "삼장면": "Samjang-myeon", "시천면": "Sicheon-myeon", "단성면(경상남도)": "Danseong-myeon (Gyeongsangnamdo)",
    "신안면": "Sinan-myeon", "생비량면": "Saengbiryang-myeon", "신등면": "Sindeung-myeon", "함양읍": "Hamyang-eup",
    "마천면": "Macheon-myeon", "휴천면": "Hyucheon-myeon", "유림면": "Yurim-myeon",
    "수동면(경상남도)": "Sudong-myeon (Gyeongsangnamdo)", "지곡면(경상남도)": "Jigok-myeon (Gyeongsangnamdo)",
    "안의면": "Anui-myeon", "서하면": "Seoha-myeon", "서상면": "Seosang-myeon", "백전면": "Baekjeon-myeon",
    "병곡면(경상남도)": "Byeonggok-myeon (Gyeongsangnamdo)", "거창읍": "Geochang-eup", "주상면": "Jusang-myeon",
    "웅양면": "Ungyang-myeon", "고제면": "Goje-myeon", "북상면": "Buksang-myeon", "위천면": "Wicheon-myeon",
    "마리면": "Mari-myeon", "남상면": "Namsang-myeon", "남하면": "Namha-myeon", "신원면": "Sinwon-myeon",
    "가조면": "Gajo-myeon", "가북면": "Gabuk-myeon", "합천읍": "Hapcheon-eup",
    "봉산면(경상남도)": "Bongsan-myeon (Gyeongsangnamdo)", "묘산면": "Myosan-myeon", "가야면": "Gaya-myeon",
    "야로면": "Yaro-myeon", "율곡면": "Yulgok-myeon", "초계면": "Chogye-myeon", "쌍책면": "Ssangchaek-myeon",
    "덕곡면(경상남도)": "Deokgok-myeon (Gyeongsangnamdo)", "청덕면": "Cheongdeok-myeon", "적중면": "Jeokjung-myeon",
    "대양면": "Daeyang-myeon", "쌍백면": "Ssangbaek-myeon", "삼가면": "Samga-myeon", "가회면": "Gahoe-myeon",
    "대병면": "Daebyeong-myeon", "용주면": "Yongju-myeon",
   
    // ── 경상북도 법정동 (2026-09-08, scripts/add-city-dongs.mjs) ──
    "상도동(경상북도)": "Sangdo-dong (Gyeongsangbukdo)", "대도동": "Daedo-dong", "해도동": "Haedo-dong",
    "송도동(경상북도)": "Songdo-dong (Gyeongsangbukdo)", "청림동": "Cheongnim-dong", "일월동": "Irwol-dong",
    "송정동(포항)": "Songjeong-dong (Pohang)", "송내동": "Songnae-dong", "괴동동": "Goedong-dong",
    "동촌동": "Dongchon-dong", "장흥동": "Jangheung-dong", "인덕동": "Indeok-dong",
    "호동(경상북도)": "Ho-dong (Gyeongsangbukdo)", "효자동(경상북도)": "Hyoja-dong (Gyeongsangbukdo)",
    "지곡동(경상북도)": "Jigok-dong (Gyeongsangbukdo)", "대잠동": "Daejam-dong", "이동": "I-dong",
    "구룡포읍": "Guryongpo-eup", "연일읍": "Yeonil-eup", "오천읍": "Ocheon-eup", "대송면": "Daesong-myeon",
    "동해면": "Donghae-myeon", "장기면": "Janggi-myeon", "호미곶면": "Homigot-myeon",
    "대흥동(경상북도)": "Daeheung-dong (Gyeongsangbukdo)", "신흥동(경상북도)": "Sinheung-dong (Gyeongsangbukdo)",
    "남빈동": "Nambin-dong", "상원동": "Sangwon-dong", "여천동(포항)": "Yeocheon-dong (Pohang)",
    "중앙동(경상북도)": "Jungang-dong (Gyeongsangbukdo)", "덕산동(경상북도)": "Deoksan-dong (Gyeongsangbukdo)",
    "덕수동": "Deoksu-dong", "대신동(경상북도)": "Daesin-dong (Gyeongsangbukdo)", "동빈1가": "Dongbin1-ga",
    "동빈2가": "Dongbin2-ga", "학산동(경상북도)": "Haksan-dong (Gyeongsangbukdo)", "항구동": "Hanggu-dong",
    "득량동": "Deungnyang-dong", "학잠동": "Hakjam-dong", "용흥동": "Yongheung-dong", "우현동": "Uhyeon-dong",
    "창포동": "Changpo-dong", "두호동": "Duho-dong", "장성동(경상북도)": "Jangseong-dong (Gyeongsangbukdo)",
    "양덕동": "Yangdeok-dong", "환호동": "Hwanho-dong", "여남동": "Yeonam-dong", "흥해읍": "Heunghae-eup",
    "신광면(경상북도)": "Singwang-myeon (Gyeongsangbukdo)", "청하면(경상북도)": "Cheongha-myeon (Gyeongsangbukdo)",
    "송라면": "Songna-myeon", "기계면": "Gigye-myeon", "죽장면": "Jukjang-myeon", "기북면": "Gibuk-myeon",
    "동부동(경주)": "Dongbu-dong (Gyeongju)", "서부동(경주)": "Seobu-dong (Gyeongju)", "북부동": "Bukbu-dong",
    "성동동(경주)": "Seongdong-dong (Gyeongju)", "황오동": "Hwango-dong", "노동동": "Nodong-dong",
    "노서동": "Noseo-dong", "성건동": "Seonggeon-dong", "사정동(경주)": "Sajeong-dong (Gyeongju)",
    "황남동": "Hwangnam-dong", "교동(경주)": "Gyo-dong (Gyeongju)", "인왕동": "Inwang-dong",
    "탑동(경상북도)": "Tap-dong (Gyeongsangbukdo)", "충효동(경상북도)": "Chunghyo-dong (Gyeongsangbukdo)",
    "서악동": "Seoak-dong", "효현동": "Hyohyeon-dong", "광명동(경상북도)": "Gwangmyeong-dong (Gyeongsangbukdo)",
    "동방동": "Dongbang-dong", "도지동": "Doji-dong", "남산동(경주)": "Namsan-dong (Gyeongju)",
    "배반동": "Baeban-dong", "구황동": "Guhwang-dong", "보문동": "Bomun-dong",
    "황성동(경상북도)": "Hwangseong-dong (Gyeongsangbukdo)", "용강동(경상북도)": "Yonggang-dong (Gyeongsangbukdo)",
    "동천동(경상북도)": "Dongcheon-dong (Gyeongsangbukdo)", "평동(경상북도)": "Pyeong-dong (Gyeongsangbukdo)",
    "조양동": "Joyang-dong", "시동": "Si-dong", "시래동": "Sirae-dong", "구정동": "Gujeong-dong",
    "마동(경상북도)": "Ma-dong (Gyeongsangbukdo)", "하동(경상북도)": "Ha-dong (Gyeongsangbukdo)",
    "진현동": "Jinhyeon-dong", "천군동": "Cheongun-dong", "신평동(경주)": "Sinpyeong-dong (Gyeongju)",
    "덕동": "Deok-dong", "암곡동": "Amgok-dong", "황용동": "Hwangyong-dong", "북군동": "Bukgun-dong",
    "손곡동": "Songok-dong", "율동(경상북도)": "Yul-dong (Gyeongsangbukdo)", "배동": "Bae-dong",
    "석장동": "Seokjang-dong", "감포읍": "Gampo-eup", "안강읍": "Angang-eup", "건천읍": "Geoncheon-eup",
    "외동읍": "Oedong-eup", "문무대왕면": "Munmudaewang-myeon", "양남면": "Yangnam-myeon", "내남면": "Naenam-myeon",
    "산내면": "Sannae-myeon", "서면(경주)": "Seo-myeon (Gyeongju)", "현곡면": "Hyeongok-myeon",
    "강동면(경상북도)": "Gangdong-myeon (Gyeongsangbukdo)", "천북면(경상북도)": "Cheonbuk-myeon (Gyeongsangbukdo)",
    "감호동": "Gamho-dong", "용두동(경상북도)": "Yongdu-dong (Gyeongsangbukdo)", "모암동": "Moam-dong",
    "성내동(김천)": "Seongnae-dong (Gimcheon)", "평화동(김천)": "Pyeonghwa-dong (Gimcheon)",
    "남산동(김천)": "Namsan-dong (Gimcheon)", "황금동(경상북도)": "Hwanggeum-dong (Gyeongsangbukdo)",
    "신음동": "Sineum-dong", "교동(김천)": "Gyo-dong (Gimcheon)",
    "삼락동(경상북도)": "Samnak-dong (Gyeongsangbukdo)", "문당동": "Mundang-dong", "다수동": "Dasu-dong",
    "백옥동": "Baegok-dong", "부곡동(김천)": "Bugok-dong (Gimcheon)", "지좌동": "Jijwa-dong",
    "덕곡동(경상북도)": "Deokgok-dong (Gyeongsangbukdo)", "대광동": "Daegwang-dong", "응명동": "Eungmyeong-dong",
    "양천동": "Yangcheon-dong", "아포읍": "Apo-eup", "농소면": "Nongso-myeon",
    "남면(경상북도)": "Nam-myeon (Gyeongsangbukdo)", "개령면": "Gaeryeong-myeon", "감문면": "Gammun-myeon",
    "어모면": "Eomo-myeon", "봉산면(경상북도)": "Bongsan-myeon (Gyeongsangbukdo)", "대항면": "Daehang-myeon",
    "감천면(김천)": "Gamcheon-myeon (Gimcheon)", "조마면": "Joma-myeon", "구성면": "Guseong-myeon",
    "지례면": "Jirye-myeon", "부항면": "Buhang-myeon", "대덕면(경상북도)": "Daedeok-myeon (Gyeongsangbukdo)",
    "증산면": "Jeungsan-myeon", "삼산동(경상북도)": "Samsan-dong (Gyeongsangbukdo)",
    "서부동(안동)": "Seobu-dong (Andong)", "북문동": "Bungmun-dong",
    "명륜동(경상북도)": "Myeongnyun-dong (Gyeongsangbukdo)", "신안동(경상북도)": "Sinan-dong (Gyeongsangbukdo)",
    "율세동": "Yulse-dong", "옥정동(경상북도)": "Okjeong-dong (Gyeongsangbukdo)", "신세동": "Sinse-dong",
    "법흥동": "Beopheung-dong", "용상동": "Yongsang-dong", "동문동(경상북도)": "Dongmun-dong (Gyeongsangbukdo)",
    "동부동(안동)": "Dongbu-dong (Andong)", "운흥동": "Unheung-dong", "천리동": "Cheolli-dong",
    "남부동": "Nambu-dong", "남문동(경상북도)": "Nammun-dong (Gyeongsangbukdo)", "안흥동": "Anheung-dong",
    "대석동": "Daeseok-dong", "옥야동": "Ogya-dong", "광석동(경상북도)": "Gwangseok-dong (Gyeongsangbukdo)",
    "당북동": "Dangbuk-dong", "태화동(경상북도)": "Taehwa-dong (Gyeongsangbukdo)", "화성동": "Hwaseong-dong",
    "목성동": "Mokseong-dong", "법상동": "Beopsang-dong", "금곡동(경상북도)": "Geumgok-dong (Gyeongsangbukdo)",
    "평화동(안동)": "Pyeonghwa-dong (Andong)", "안기동": "Angi-dong", "운안동": "Unan-dong",
    "성곡동(경상북도)": "Seonggok-dong (Gyeongsangbukdo)", "상아동": "Sanga-dong", "안막동": "Anmak-dong",
    "옥동(경상북도)": "Ok-dong (Gyeongsangbukdo)", "이천동(경상북도)": "Icheon-dong (Gyeongsangbukdo)",
    "노하동": "Noha-dong", "송현동(경상북도)": "Songhyeon-dong (Gyeongsangbukdo)", "송천동": "Songcheon-dong",
    "석동동": "Seokdong-dong", "정상동(경상북도)": "Jeongsang-dong (Gyeongsangbukdo)",
    "정하동(경상북도)": "Jeongha-dong (Gyeongsangbukdo)", "수상동": "Susang-dong",
    "수하동(경상북도)": "Suha-dong (Gyeongsangbukdo)", "풍산읍": "Pungsan-eup", "와룡면": "Waryong-myeon",
    "북후면": "Bukhu-myeon", "서후면": "Seohu-myeon", "풍천면": "Pungcheon-myeon", "일직면": "Iljik-myeon",
    "남후면": "Namhu-myeon", "남선면": "Namseon-myeon", "임하면": "Imha-myeon", "길안면": "Giran-myeon",
    "임동면": "Imdong-myeon", "예안면": "Yean-myeon", "도산면": "Dosan-myeon", "녹전면": "Nokjeon-myeon",
    "원평동(경상북도)": "Wonpyeong-dong (Gyeongsangbukdo)", "지산동(경상북도)": "Jisan-dong (Gyeongsangbukdo)",
    "도량동": "Doryang-dong", "봉곡동(경상북도)": "Bonggok-dong (Gyeongsangbukdo)",
    "부곡동(구미)": "Bugok-dong (Gumi)", "선기동": "Seongi-dong", "수점동": "Sujeom-dong", "남통동": "Namtong-dong",
    "형곡동": "Hyeonggok-dong", "송정동(구미)": "Songjeong-dong (Gumi)", "신평동(구미)": "Sinpyeong-dong (Gumi)",
    "비산동(경상북도)": "Bisan-dong (Gyeongsangbukdo)", "공단동": "Gongdan-dong", "광평동": "Gwangpyeong-dong",
    "사곡동(경상북도)": "Sagok-dong (Gyeongsangbukdo)", "상모동": "Sangmo-dong", "임은동": "Imeun-dong",
    "오태동": "Otae-dong", "신동(경상북도)": "Sin-dong (Gyeongsangbukdo)",
    "구평동(경상북도)": "Gupyeong-dong (Gyeongsangbukdo)", "황상동": "Hwangsang-dong",
    "인의동(경상북도)": "Inui-dong (Gyeongsangbukdo)", "진평동": "Jinpyeong-dong", "시미동": "Simi-dong",
    "임수동": "Imsu-dong", "양호동": "Yangho-dong", "거의동": "Geoui-dong",
    "옥계동(경상북도)": "Okgye-dong (Gyeongsangbukdo)", "구포동(경상북도)": "Gupo-dong (Gyeongsangbukdo)",
    "금전동": "Geumjeon-dong", "선산읍": "Seonsan-eup", "고아읍": "Goa-eup", "산동읍": "Sandong-eup",
    "무을면": "Mueul-myeon", "옥성면": "Okseong-myeon", "도개면": "Dogae-myeon", "해평면": "Haepyeong-myeon",
    "장천면": "Jangcheon-myeon", "영주동(경상북도)": "Yeongju-dong (Gyeongsangbukdo)", "상망동": "Sangmang-dong",
    "하망동": "Hamang-dong", "휴천동": "Hyucheon-dong", "가흥동": "Gaheung-dong",
    "문정동(경상북도)": "Munjeong-dong (Gyeongsangbukdo)", "고현동(경상북도)": "Gohyeon-dong (Gyeongsangbukdo)",
    "창진동": "Changjin-dong", "상줄동": "Sangjul-dong", "조와동": "Jowa-dong", "조암동": "Joam-dong",
    "적서동": "Jeokseo-dong", "아지동": "Aji-dong", "풍기읍": "Punggi-eup", "이산면": "Isan-myeon",
    "평은면": "Pyeongeun-myeon", "문수면": "Munsu-myeon", "장수면": "Jangsu-myeon", "안정면": "Anjeong-myeon",
    "봉현면": "Bonghyeon-myeon", "순흥면": "Sunheung-myeon", "단산면": "Dansan-myeon",
    "부석면(경상북도)": "Buseok-myeon (Gyeongsangbukdo)", "조교동": "Jogyo-dong", "망정동": "Mangjeong-dong",
    "야사동": "Yasa-dong", "문내동": "Munnae-dong", "문외동": "Munoe-dong", "창구동": "Changgu-dong",
    "교촌동(경상북도)": "Gyochon-dong (Gyeongsangbukdo)", "과전동": "Gwajeon-dong",
    "성내동(영천)": "Seongnae-dong (Yeongcheon)", "화룡동": "Hwaryong-dong",
    "도동(경상북도)": "Do-dong (Gyeongsangbukdo)", "금노동": "Geumno-dong", "완산동": "Wansan-dong",
    "범어동(경상북도)": "Beomeo-dong (Gyeongsangbukdo)", "작산동": "Jaksan-dong", "봉동": "Bong-dong",
    "본촌동(경상북도)": "Bonchon-dong (Gyeongsangbukdo)", "채신동": "Chaesin-dong", "괴연동": "Goeyeon-dong",
    "대전동(경상북도)": "Daejeon-dong (Gyeongsangbukdo)", "녹전동": "Nokjeon-dong",
    "도림동(경상북도)": "Dorim-dong (Gyeongsangbukdo)", "오미동": "Omi-dong", "오수동": "Osu-dong",
    "쌍계동": "Ssanggye-dong", "도남동(영천)": "Donam-dong (Yeongcheon)",
    "매산동(경상북도)": "Maesan-dong (Gyeongsangbukdo)", "언하동": "Eonha-dong",
    "신기동(영천)": "Singi-dong (Yeongcheon)", "서산동(경상북도)": "Seosan-dong (Gyeongsangbukdo)",
    "금호읍": "Geumho-eup", "청통면": "Cheongtong-myeon", "신녕면": "Sinnyeong-myeon",
    "화산면(경상북도)": "Hwasan-myeon (Gyeongsangbukdo)", "화북면(영천)": "Hwabuk-myeon (Yeongcheon)",
    "화남면(영천)": "Hwanam-myeon (Yeongcheon)", "자양면": "Jayang-myeon", "임고면": "Imgo-myeon",
    "고경면": "Gogyeong-myeon", "북안면": "Bugan-myeon", "대창면": "Daechang-myeon", "성하동": "Seongha-dong",
    "성동동(상주)": "Seongdong-dong (Sangju)", "인봉동": "Inbong-dong",
    "복룡동(경상북도)": "Bongnyong-dong (Gyeongsangbukdo)", "냉림동": "Naengnim-dong", "서성동": "Seoseong-dong",
    "남성동": "Namseong-dong", "서문동(경상북도)": "Seomun-dong (Gyeongsangbukdo)", "무양동": "Muyang-dong",
    "낙양동(경상북도)": "Nagyang-dong (Gyeongsangbukdo)", "개운동(경상북도)": "Gaeun-dong (Gyeongsangbukdo)",
    "신봉동(경상북도)": "Sinbong-dong (Gyeongsangbukdo)", "가장동(경상북도)": "Gajang-dong (Gyeongsangbukdo)",
    "양촌동(경상북도)": "Yangchon-dong (Gyeongsangbukdo)", "지천동": "Jicheon-dong", "오대동": "Odae-dong",
    "흥각동": "Heunggak-dong", "거동동": "Geodong-dong", "인평동": "Inpyeong-dong", "서곡동": "Seogok-dong",
    "화개동": "Hwagae-dong", "외답동": "Oedap-dong", "헌신동": "Heonsin-dong", "병성동": "Byeongseong-dong",
    "도남동(상주)": "Donam-dong (Sangju)", "낙상동": "Naksang-dong", "중덕동": "Jungdeok-dong",
    "초산동": "Chosan-dong", "화산동(경상북도)": "Hwasan-dong (Gyeongsangbukdo)",
    "계산동(경상북도)": "Gyesan-dong (Gyeongsangbukdo)", "부원동": "Buwon-dong",
    "죽전동(경상북도)": "Jukjeon-dong (Gyeongsangbukdo)", "만산동": "Mansan-dong", "연원동": "Yeonwon-dong",
    "남장동": "Namjang-dong", "남적동": "Namjeok-dong", "함창읍": "Hamchang-eup", "중동면": "Jungdong-myeon",
    "사벌국면": "Sabeolguk-myeon", "낙동면": "Nakdong-myeon", "청리면": "Cheongni-myeon",
    "공성면": "Gongseong-myeon", "외남면": "Oenam-myeon", "내서면": "Naeseo-myeon", "모동면": "Modong-myeon",
    "모서면": "Moseo-myeon", "화동면": "Hwadong-myeon", "화서면": "Hwaseo-myeon",
    "화북면(상주)": "Hwabuk-myeon (Sangju)", "외서면(경상북도)": "Oeseo-myeon (Gyeongsangbukdo)",
    "은척면": "Euncheok-myeon", "공검면": "Gonggeom-myeon", "이안면": "Ian-myeon",
    "화남면(상주)": "Hwanam-myeon (Sangju)", "점촌동(문경)": "Jeomchon-dong (Mungyeong)", "영신동": "Yeongsin-dong",
    "흥덕동": "Heungdeok-dong", "우지동(경상북도)": "Uji-dong (Gyeongsangbukdo)",
    "창동(경상북도)": "Chang-dong (Gyeongsangbukdo)", "신기동(문경)": "Singi-dong (Mungyeong)",
    "불정동": "Buljeong-dong", "유곡동(문경)": "Yugok-dong (Mungyeong)",
    "공평동(경상북도)": "Gongpyeong-dong (Gyeongsangbukdo)", "모전동": "Mojeon-dong", "윤직동": "Yunjik-dong",
    "문경읍": "Mungyeong-eup", "가은읍": "Gaeun-eup", "영순면": "Yeongsun-myeon", "산양면": "Sanyang-myeon",
    "호계면": "Hogye-myeon", "산북면(경상북도)": "Sanbuk-myeon (Gyeongsangbukdo)", "동로면": "Dongno-myeon",
    "마성면": "Maseong-myeon", "농암면": "Nongam-myeon", "삼남동": "Samnam-dong", "삼북동": "Sambuk-dong",
    "서상동": "Seosang-dong", "신교동(경상북도)": "Singyo-dong (Gyeongsangbukdo)", "상방동": "Sangbang-dong",
    "백천동": "Baekcheon-dong", "옥곡동": "Okgok-dong", "사정동(경산)": "Sajeong-dong (Gyeongsan)",
    "옥산동(경상북도)": "Oksan-dong (Gyeongsangbukdo)", "중산동(경상북도)": "Jungsan-dong (Gyeongsangbukdo)",
    "정평동": "Jeongpyeong-dong", "대평동(경상북도)": "Daepyeong-dong (Gyeongsangbukdo)",
    "대정동(경상북도)": "Daejeong-dong (Gyeongsangbukdo)", "임당동(경상북도)": "Imdang-dong (Gyeongsangbukdo)",
    "대동": "Dae-dong", "계양동": "Gyeyang-dong", "중방동": "Jungbang-dong", "조영동": "Joyeong-dong",
    "남방동(경상북도)": "Nambang-dong (Gyeongsangbukdo)", "내동(경상북도)": "Nae-dong (Gyeongsangbukdo)",
    "여천동(경산)": "Yeocheon-dong (Gyeongsan)", "유곡동(경산)": "Yugok-dong (Gyeongsan)",
    "신천동(경상북도)": "Sincheon-dong (Gyeongsangbukdo)", "점촌동(경산)": "Jeomchon-dong (Gyeongsan)",
    "평산동(경상북도)": "Pyeongsan-dong (Gyeongsangbukdo)", "사동(경상북도)": "Sa-dong (Gyeongsangbukdo)",
    "삼풍동": "Sampung-dong", "갑제동": "Gapje-dong", "하양읍": "Hayang-eup", "진량읍": "Jillyang-eup",
    "압량읍": "Amnyang-eup", "와촌면": "Wachon-myeon", "자인면": "Jain-myeon", "용성면": "Yongseong-myeon",
    "남산면(경상북도)": "Namsan-myeon (Gyeongsangbukdo)", "남천면": "Namcheon-myeon", "의성읍": "Uiseong-eup",
    "단촌면": "Danchon-myeon", "점곡면": "Jeomgok-myeon", "옥산면(경상북도)": "Oksan-myeon (Gyeongsangbukdo)",
    "사곡면(경상북도)": "Sagok-myeon (Gyeongsangbukdo)", "춘산면": "Chunsan-myeon", "가음면": "Gaeum-myeon",
    "금성면(경상북도)": "Geumseong-myeon (Gyeongsangbukdo)", "봉양면": "Bongyang-myeon", "비안면": "Bian-myeon",
    "구천면": "Gucheon-myeon", "단밀면": "Danmil-myeon", "단북면": "Danbuk-myeon", "안계면": "Angye-myeon",
    "다인면": "Dain-myeon", "신평면(경상북도)": "Sinpyeong-myeon (Gyeongsangbukdo)", "안평면": "Anpyeong-myeon",
    "안사면": "Ansa-myeon", "청송읍": "Cheongsong-eup", "주왕산면": "Juwangsan-myeon",
    "부남면(경상북도)": "Bunam-myeon (Gyeongsangbukdo)", "현동면": "Hyeondong-myeon", "현서면": "Hyeonseo-myeon",
    "안덕면(경상북도)": "Andeok-myeon (Gyeongsangbukdo)", "파천면": "Pacheon-myeon", "진보면": "Jinbo-myeon",
    "영양읍": "Yeongyang-eup", "입암면(경상북도)": "Ibam-myeon (Gyeongsangbukdo)", "청기면": "Cheonggi-myeon",
    "일월면": "Irwol-myeon", "수비면": "Subi-myeon", "석보면": "Seokbo-myeon", "영덕읍": "Yeongdeok-eup",
    "강구면": "Ganggu-myeon", "남정면": "Namjeong-myeon", "달산면": "Dalsan-myeon", "지품면": "Jipum-myeon",
    "축산면": "Chuksan-myeon", "영해면": "Yeonghae-myeon", "병곡면": "Byeonggok-myeon",
    "창수면(경상북도)": "Changsu-myeon (Gyeongsangbukdo)", "화양읍": "Hwayang-eup", "청도읍": "Cheongdo-eup",
    "각남면": "Gangnam-myeon", "풍각면": "Punggak-myeon", "각북면": "Gakbuk-myeon",
    "이서면(경상북도)": "Iseo-myeon (Gyeongsangbukdo)", "운문면": "Unmun-myeon",
    "금천면(경상북도)": "Geumcheon-myeon (Gyeongsangbukdo)", "매전면": "Maejeon-myeon", "덕곡면": "Deokgok-myeon",
    "운수면": "Unsu-myeon", "성산면(경상북도)": "Seongsan-myeon (Gyeongsangbukdo)", "다산면": "Dasan-myeon",
    "개진면": "Gaejin-myeon", "우곡면": "Ugok-myeon", "쌍림면": "Ssangnim-myeon", "대가야읍": "Daegaya-eup", "성주읍": "Seongju-eup",
    "선남면": "Seonnam-myeon", "용암면": "Yongam-myeon", "수륜면": "Suryun-myeon", "가천면": "Gacheon-myeon",
    "금수강산면": "Geumsugangsan-myeon", "대가면": "Daega-myeon", "벽진면": "Byeokjin-myeon",
    "초전면": "Chojeon-myeon", "월항면": "Wolhang-myeon", "왜관읍": "Waegwan-eup", "북삼읍": "Buksam-eup",
    "석적읍": "Seokjeok-eup", "지천면": "Jicheon-myeon", "동명면": "Dongmyeong-myeon",
    "가산면(경상북도)": "Gasan-myeon (Gyeongsangbukdo)", "약목면": "Yangmok-myeon",
    "기산면(경상북도)": "Gisan-myeon (Gyeongsangbukdo)", "예천읍": "Yecheon-eup", "호명읍": "Homyeong-eup",
    "용문면(경상북도)": "Yongmun-myeon (Gyeongsangbukdo)", "감천면(예천)": "Gamcheon-myeon (Yecheon)",
    "보문면": "Bomun-myeon", "유천면": "Yucheon-myeon", "용궁면": "Yonggung-myeon", "개포면": "Gaepo-myeon",
    "지보면": "Jibo-myeon", "풍양면(경상북도)": "Pungyang-myeon (Gyeongsangbukdo)", "효자면": "Hyoja-myeon",
    "은풍면": "Eunpung-myeon", "봉화읍": "Bonghwa-eup", "물야면": "Murya-myeon", "봉성면": "Bongseong-myeon",
    "법전면": "Beopjeon-myeon", "춘양면(경상북도)": "Chunyang-myeon (Gyeongsangbukdo)", "소천면": "Socheon-myeon",
    "재산면": "Jaesan-myeon", "명호면": "Myeongho-myeon", "상운면": "Sangun-myeon", "석포면": "Seokpo-myeon",
    "울진읍": "Uljin-eup", "평해읍": "Pyeonghae-eup", "북면(울진)": "Buk-myeon (Uljin)",
    "근남면(경상북도)": "Geunnam-myeon (Gyeongsangbukdo)", "기성면": "Giseong-myeon", "온정면": "Onjeong-myeon",
    "죽변면": "Jukbyeon-myeon", "후포면": "Hupo-myeon", "금강송면": "Geumgangsong-myeon", "매화면": "Maehwa-myeon",
    "울릉읍": "Ulleung-eup", "서면(울릉)": "Seo-myeon (Ulleung)", "북면(울릉)": "Buk-myeon (Ulleung)",
   
    // ── 전라남도 법정동 (2026-09-06, scripts/add-city-dongs.mjs) ──
    "용당동(목포)": "Yongdang-dong (Mokpo)", "산정동(목포)": "Sanjeong-dong (Mokpo)",
    "연산동(전라남도)": "Yeonsan-dong (Jeollanamdo)", "대성동(전라남도)": "Daeseong-dong (Jeollanamdo)",
    "양동": "Yang-dong", "북교동": "Bukgyo-dong", "남교동": "Namgyo-dong",
    "호남동(전라남도)": "Honam-dong (Jeollanamdo)", "대안동(전라남도)": "Daean-dong (Jeollanamdo)",
    "창평동(전라남도)": "Changpyeong-dong (Jeollanamdo)", "명륜동(전라남도)": "Myeongnyun-dong (Jeollanamdo)",
    "죽동(전라남도)": "Juk-dong (Jeollanamdo)", "무안동": "Muan-dong", "측후동": "Cheukhu-dong",
    "상락동1가": "Sangnak-dong 1-ga", "상락동2가": "Sangnak-dong 2-ga", "복만동": "Bongman-dong",
    "동명동(전라남도)": "Dongmyeong-dong (Jeollanamdo)", "광동1가": "Gwang-dong 1-ga", "광동2가": "Gwang-dong 2-ga",
    "광동3가": "Gwang-dong 3-ga", "영해동1가": "Yeonghae-dong 1-ga", "영해동2가": "Yeonghae-dong 2-ga",
    "행복동1가": "Haengbok-dong 1-ga", "행복동2가": "Haengbok-dong 2-ga", "축복동1가": "Chukbok-dong 1-ga",
    "축복동2가": "Chukbok-dong 2-ga", "축복동3가": "Chukbok-dong 3-ga", "보광동1가": "Bogwang-dong 1-ga",
    "보광동2가": "Bogwang-dong 2-ga", "보광동3가": "Bogwang-dong 3-ga", "유달동": "Yudal-dong",
    "대의동1가": "Daeui-dong 1-ga", "대의동2가": "Daeui-dong 2-ga", "대의동3가": "Daeui-dong 3-ga",
    "중앙동1가(전라남도)": "Jungang-dong 1-ga (Jeollanamdo)", "중앙동2가(전라남도)": "Jungang-dong 2-ga (Jeollanamdo)",
    "중앙동3가(전라남도)": "Jungang-dong 3-ga (Jeollanamdo)", "만호동": "Manho-dong", "수강동1가": "Sugang-dong 1-ga",
    "수강동2가": "Sugang-dong 2-ga", "해안동1가(전라남도)": "Haean-dong 1-ga (Jeollanamdo)",
    "해안동2가(전라남도)": "Haean-dong 2-ga (Jeollanamdo)", "해안동3가(전라남도)": "Haean-dong 3-ga (Jeollanamdo)",
    "해안동4가(전라남도)": "Haean-dong 4-ga (Jeollanamdo)", "항동(전라남도)": "Hang-dong (Jeollanamdo)",
    "중동1가": "Jung-dong 1-ga", "중동2가": "Jung-dong 2-ga", "유동(전라남도)": "Yu-dong (Jeollanamdo)",
    "금동1가": "Geum-dong 1-ga", "금동2가": "Geum-dong 2-ga", "경동1가": "Gyeong-dong 1-ga",
    "경동2가": "Gyeong-dong 2-ga", "서산동": "Seosan-dong", "금화동": "Geumhwa-dong", "온금동": "Ongeum-dong",
    "죽교동": "Jukgyo-dong", "상동(전라남도)": "Sang-dong (Jeollanamdo)", "용해동": "Yonghae-dong",
    "석현동(목포)": "Seokhyeon-dong (Mokpo)", "달동(전라남도)": "Dal-dong (Jeollanamdo)", "율도동": "Yuldo-dong",
    "대양동": "Daeyang-dong", "옥암동": "Ogam-dong", "종화동": "Jonghwa-dong",
    "수정동(전라남도)": "Sujeong-dong (Jeollanamdo)", "공화동": "Gonghwa-dong",
    "관문동(전라남도)": "Gwanmun-dong (Jeollanamdo)", "고소동": "Goso-dong",
    "동산동(전라남도)": "Dongsan-dong (Jeollanamdo)", "중앙동(여수)": "Jungang-dong (Yeosu)",
    "교동(여수)": "Gyo-dong (Yeosu)", "군자동(전라남도)": "Gunja-dong (Jeollanamdo)", "충무동": "Chungmu-dong",
    "연등동": "Yeondeung-dong", "광무동": "Gwangmu-dong", "서교동(전라남도)": "Seogyo-dong (Jeollanamdo)",
    "봉강동": "Bonggang-dong", "봉산동(전라남도)": "Bongsan-dong (Jeollanamdo)",
    "남산동(전라남도)": "Namsan-dong (Jeollanamdo)", "국동": "Guk-dong",
    "신월동(전라남도)": "Sinwol-dong (Jeollanamdo)", "여서동": "Yeoseo-dong", "문수동": "Munsu-dong",
    "오림동": "Orim-dong", "미평동": "Mipyeong-dong", "둔덕동": "Dundeok-dong",
    "오천동(여수)": "Ocheon-dong (Yeosu)", "만흥동": "Manheung-dong", "덕충동": "Deokchung-dong",
    "경호동": "Gyeongho-dong", "학동(전라남도)": "Hak-dong (Jeollanamdo)", "학용동": "Hagyong-dong",
    "안산동(전라남도)": "Ansan-dong (Jeollanamdo)", "소호동(전라남도)": "Soho-dong (Jeollanamdo)",
    "시전동": "Sijeon-dong", "신기동(전라남도)": "Singi-dong (Jeollanamdo)", "웅천동": "Ungcheon-dong",
    "선원동": "Seonwon-dong", "여천동(전라남도)": "Yeocheon-dong (Jeollanamdo)",
    "화장동(전라남도)": "Hwajang-dong (Jeollanamdo)", "주삼동": "Jusam-dong", "봉계동": "Bonggye-dong",
    "해산동": "Haesan-dong", "화치동": "Hwachi-dong", "월하동": "Wolha-dong", "평여동": "Pyeongyeo-dong",
    "중흥동(전라남도)": "Jungheung-dong (Jeollanamdo)", "적량동": "Jeongnyang-dong", "월내동": "Wollae-dong",
    "묘도동": "Myodo-dong", "낙포동": "Nakpo-dong", "신덕동(전라남도)": "Sindeok-dong (Jeollanamdo)",
    "상암동(전라남도)": "Sangam-dong (Jeollanamdo)", "호명동": "Homyeong-dong", "돌산읍": "Dolsan-eup",
    "소라면": "Sora-myeon", "율촌면": "Yulchon-myeon", "화양면(전라남도)": "Hwayang-myeon (Jeollanamdo)",
    "남면(여수)": "Nam-myeon (Yeosu)", "화정면": "Hwajeong-myeon", "삼산면(여수)": "Samsan-myeon (Yeosu)",
    "삼거동(전라남도)": "Samgeo-dong (Jeollanamdo)", "와룡동(전라남도)": "Waryong-dong (Jeollanamdo)",
    "영동(전라남도)": "Yeong-dong (Jeollanamdo)", "옥천동(전라남도)": "Okcheon-dong (Jeollanamdo)",
    "행동": "Haeng-dong", "금곡동(전라남도)": "Geumgok-dong (Jeollanamdo)",
    "매곡동(전라남도)": "Maegok-dong (Jeollanamdo)", "석현동(순천)": "Seokhyeon-dong (Suncheon)",
    "가곡동": "Gagok-dong", "용당동(순천)": "Yongdang-dong (Suncheon)", "조곡동": "Jogok-dong",
    "생목동": "Saengmok-dong", "덕암동(전라남도)": "Deogam-dong (Jeollanamdo)", "연향동": "Yeonhyang-dong",
    "풍덕동": "Pungdeok-dong", "남정동(전라남도)": "Namjeong-dong (Jeollanamdo)", "인제동": "Inje-dong",
    "저전동": "Jeojeon-dong", "장천동": "Jangcheon-dong", "남내동(순천)": "Namnae-dong (Suncheon)",
    "중앙동(순천)": "Jungang-dong (Suncheon)", "동외동": "Dongoe-dong", "교량동": "Gyoryang-dong",
    "대룡동": "Daeryong-dong", "홍내동": "Hongnae-dong", "오천동(순천)": "Ocheon-dong (Suncheon)",
    "덕월동": "Deogwol-dong", "야흥동": "Yaheung-dong", "인월동": "Inwol-dong", "안풍동": "Anpung-dong",
    "대대동": "Daedae-dong", "왕지동": "Wangji-dong", "조례동": "Jorye-dong", "승주읍": "Seungju-eup",
    "해룡면": "Haeryong-myeon", "서면(전라남도)": "Seo-myeon (Jeollanamdo)", "황전면": "Hwangjeon-myeon",
    "월등면": "Woldeung-myeon", "주암면": "Juam-myeon", "송광면": "Songgwang-myeon", "외서면": "Oeseo-myeon",
    "낙안면": "Nagan-myeon", "별량면": "Byeollyang-myeon", "상사면": "Sangsa-myeon", "토계동": "Togye-dong",
    "송월동(전라남도)": "Songwol-dong (Jeollanamdo)", "안창동": "Anchang-dong", "삼영동": "Samyeong-dong",
    "교동(나주)": "Gyo-dong (Naju)", "서내동(전라남도)": "Seonae-dong (Jeollanamdo)",
    "산정동(나주)": "Sanjeong-dong (Naju)", "경현동": "Gyeonghyeon-dong",
    "보산동(전라남도)": "Bosan-dong (Jeollanamdo)", "금계동": "Geumgye-dong",
    "금성동(전라남도)": "Geumseong-dong (Jeollanamdo)", "남내동(나주)": "Namnae-dong (Naju)", "과원동": "Gwawon-dong",
    "성북동(전라남도)": "Seongbuk-dong (Jeollanamdo)", "중앙동(나주)": "Jungang-dong (Naju)", "대호동": "Daeho-dong",
    "송촌동(전라남도)": "Songchon-dong (Jeollanamdo)", "석현동(나주)": "Seokhyeon-dong (Naju)",
    "청동": "Cheong-dong", "남외동(전라남도)": "Namoe-dong (Jeollanamdo)",
    "죽림동(전라남도)": "Jungnim-dong (Jeollanamdo)", "삼도동(전라남도)": "Samdo-dong (Jeollanamdo)",
    "영산동": "Yeongsan-dong", "용산동(전라남도)": "Yongsan-dong (Jeollanamdo)", "관정동": "Gwanjeong-dong",
    "평산동": "Pyeongsan-dong", "부덕동": "Budeok-dong", "이창동": "Ichang-dong", "대기동": "Daegi-dong",
    "운곡동": "Ungok-dong", "동수동": "Dongsu-dong", "오량동": "Oryang-dong", "진포동": "Jinpo-dong",
    "빛가람동": "Bitgaram-dong", "남평읍": "Nampyeong-eup", "세지면": "Seji-myeon", "왕곡면": "Wanggok-myeon",
    "반남면": "Bannam-myeon", "공산면": "Gongsan-myeon", "동강면(나주)": "Donggang-myeon (Naju)",
    "다시면": "Dasi-myeon", "문평면": "Munpyeong-myeon", "노안면": "Noan-myeon", "금천면": "Geumcheon-myeon",
    "산포면": "Sanpo-myeon", "다도면": "Dado-myeon", "봉황면": "Bonghwang-myeon",
    "황금동(전라남도)": "Hwanggeum-dong (Jeollanamdo)", "황길동": "Hwanggil-dong", "도이동": "Doi-dong",
    "성황동(전라남도)": "Seonghwang-dong (Jeollanamdo)", "중군동": "Junggun-dong",
    "중동(전라남도)": "Jung-dong (Jeollanamdo)", "마동(전라남도)": "Ma-dong (Jeollanamdo)",
    "광영동": "Gwangyeong-dong", "태인동": "Taein-dong", "금호동(전라남도)": "Geumho-dong (Jeollanamdo)",
    "광양읍": "Gwangyang-eup", "봉강면": "Bonggang-myeon", "옥룡면": "Ongnyong-myeon", "옥곡면": "Okgok-myeon",
    "진상면": "Jinsang-myeon", "진월면": "Jinwol-myeon", "다압면": "Daap-myeon", "담양읍": "Damyang-eup",
    "봉산면(전라남도)": "Bongsan-myeon (Jeollanamdo)", "고서면": "Goseo-myeon", "가사문학면": "Gasamunhak-myeon",
    "창평면": "Changpyeong-myeon", "대덕면(전라남도)": "Daedeok-myeon (Jeollanamdo)", "무정면": "Mujeong-myeon",
    "금성면(전라남도)": "Geumseong-myeon (Jeollanamdo)", "용면": "Yong-myeon", "월산면": "Wolsan-myeon",
    "수북면": "Subuk-myeon", "대전면": "Daejeon-myeon", "곡성읍": "Gokseong-eup", "오곡면": "Ogok-myeon",
    "삼기면(전라남도)": "Samgi-myeon (Jeollanamdo)", "석곡면": "Seokgok-myeon", "목사동면": "Moksadong-myeon",
    "죽곡면": "Jukgok-myeon", "고달면": "Godal-myeon", "옥과면": "Okgwa-myeon", "입면": "Ip-myeon",
    "겸면": "Gyeom-myeon", "오산면(전라남도)": "Osan-myeon (Jeollanamdo)", "구례읍": "Gurye-eup",
    "문척면": "Muncheok-myeon", "간전면": "Ganjeon-myeon", "토지면": "Toji-myeon",
    "마산면(구례)": "Masan-myeon (Gurye)", "광의면": "Gwangui-myeon", "용방면": "Yongbang-myeon",
    "산동면(전라남도)": "Sandong-myeon (Jeollanamdo)", "고흥읍": "Goheung-eup", "도양읍": "Doyang-eup",
    "풍양면": "Pungyang-myeon", "도덕면": "Dodeok-myeon", "금산면(전라남도)": "Geumsan-myeon (Jeollanamdo)",
    "도화면": "Dohwa-myeon", "포두면": "Podu-myeon", "봉래면": "Bongnae-myeon", "점암면": "Jeomam-myeon",
    "과역면": "Gwayeok-myeon", "남양면(전라남도)": "Namyang-myeon (Jeollanamdo)",
    "동강면(고흥)": "Donggang-myeon (Goheung)", "대서면": "Daeseo-myeon", "두원면": "Duwon-myeon",
    "영남면": "Yeongnam-myeon", "동일면": "Dongil-myeon", "보성읍": "Boseong-eup", "벌교읍": "Beolgyo-eup",
    "노동면": "Nodong-myeon", "미력면": "Miryeok-myeon", "겸백면": "Gyeombaek-myeon", "율어면": "Yureo-myeon",
    "복내면": "Bongnae-myeon", "문덕면": "Mundeok-myeon", "조성면": "Joseong-myeon", "득량면": "Deungnyang-myeon",
    "회천면": "Hoecheon-myeon", "웅치면": "Ungchi-myeon", "화순읍": "Hwasun-eup", "한천면": "Hancheon-myeon",
    "춘양면": "Chunyang-myeon", "청풍면(전라남도)": "Cheongpung-myeon (Jeollanamdo)", "이양면": "Iyang-myeon",
    "능주면": "Neungju-myeon", "도곡면": "Dogok-myeon", "도암면(화순)": "Doam-myeon (Hwasun)",
    "이서면(전라남도)": "Iseo-myeon (Jeollanamdo)", "백아면": "Baega-myeon", "동복면": "Dongbok-myeon",
    "사평면": "Sapyeong-myeon", "동면(전라남도)": "Dong-myeon (Jeollanamdo)", "장흥읍": "Jangheung-eup",
    "관산읍": "Gwansan-eup", "대덕읍": "Daedeok-eup", "용산면(전라남도)": "Yongsan-myeon (Jeollanamdo)",
    "안양면": "Anyang-myeon", "장동면": "Jangdong-myeon", "장평면(전라남도)": "Jangpyeong-myeon (Jeollanamdo)",
    "유치면": "Yuchi-myeon", "부산면": "Busan-myeon", "회진면": "Hoejin-myeon", "강진읍": "Gangjin-eup",
    "군동면": "Gundong-myeon", "칠량면": "Chillyang-myeon", "대구면": "Daegu-myeon",
    "도암면(강진)": "Doam-myeon (Gangjin)", "신전면": "Sinjeon-myeon", "성전면": "Seongjeon-myeon",
    "작천면": "Jakcheon-myeon", "병영면": "Byeongyeong-myeon", "옴천면": "Omcheon-myeon",
    "마량면": "Maryang-myeon", "해남읍": "Haenam-eup", "삼산면(해남)": "Samsan-myeon (Haenam)",
    "화산면(전라남도)": "Hwasan-myeon (Jeollanamdo)", "현산면": "Hyeonsan-myeon", "송지면": "Songji-myeon",
    "북평면(전라남도)": "Bukpyeong-myeon (Jeollanamdo)", "북일면(해남)": "Bugil-myeon (Haenam)",
    "옥천면(전라남도)": "Okcheon-myeon (Jeollanamdo)", "계곡면": "Gyegok-myeon",
    "마산면(해남)": "Masan-myeon (Haenam)", "황산면(전라남도)": "Hwangsan-myeon (Jeollanamdo)",
    "산이면": "Sani-myeon", "문내면": "Munnae-myeon", "화원면": "Hwawon-myeon", "영암읍": "Yeongam-eup",
    "삼호읍": "Samho-eup", "덕진면": "Deokjin-myeon", "금정면": "Geumjeong-myeon",
    "신북면(전라남도)": "Sinbuk-myeon (Jeollanamdo)", "시종면": "Sijong-myeon", "도포면": "Dopo-myeon",
    "군서면(영암)": "Gunseo-myeon (Yeongam)", "서호면": "Seoho-myeon",
    "학산면(전라남도)": "Haksan-myeon (Jeollanamdo)", "미암면": "Miam-myeon", "무안읍": "Muan-eup",
    "일로읍": "Illo-eup", "삼향읍": "Samhyang-eup", "몽탄면": "Mongtan-myeon", "청계면": "Cheonggye-myeon",
    "현경면": "Hyeongyeong-myeon", "망운면": "Mangun-myeon", "해제면": "Haeje-myeon", "운남면": "Unnam-myeon",
    "함평읍": "Hampyeong-eup", "손불면": "Sonbul-myeon", "신광면": "Singwang-myeon", "학교면": "Hakgyo-myeon",
    "엄다면": "Eomda-myeon", "대동면": "Daedong-myeon", "나산면": "Nasan-myeon", "해보면": "Haebo-myeon",
    "월야면": "Worya-myeon", "영광읍": "Yeonggwang-eup", "백수읍": "Baeksu-eup", "홍농읍": "Hongnong-eup",
    "대마면": "Daema-myeon", "묘량면": "Myoryang-myeon", "불갑면": "Bulgap-myeon",
    "군서면(영광)": "Gunseo-myeon (Yeonggwang)", "군남면(전라남도)": "Gunnam-myeon (Jeollanamdo)",
    "염산면": "Yeomsan-myeon", "법성면": "Beopseong-myeon", "낙월면": "Nagwol-myeon", "장성읍": "Jangseong-eup",
    "진원면": "Jinwon-myeon", "남면(장성)": "Nam-myeon (Jangseong)", "동화면": "Donghwa-myeon",
    "삼서면": "Samseo-myeon", "삼계면(전라남도)": "Samgye-myeon (Jeollanamdo)", "황룡면": "Hwangnyong-myeon",
    "서삼면": "Seosam-myeon", "북일면(장성)": "Bugil-myeon (Jangseong)", "북이면": "Bugi-myeon",
    "북하면": "Bukha-myeon", "완도읍": "Wando-eup", "금일읍": "Geumil-eup", "노화읍": "Nohwa-eup",
    "군외면": "Gunoe-myeon", "신지면": "Sinji-myeon", "고금면": "Gogeum-myeon", "약산면": "Yaksan-myeon",
    "청산면(전라남도)": "Cheongsan-myeon (Jeollanamdo)", "소안면": "Soan-myeon", "금당면": "Geumdang-myeon",
    "보길면": "Bogil-myeon", "생일면": "Saengil-myeon", "진도읍": "Jindo-eup", "군내면": "Gunnae-myeon",
    "고군면": "Gogun-myeon", "의신면": "Uisin-myeon", "임회면": "Imhoe-myeon", "지산면": "Jisan-myeon",
    "조도면": "Jodo-myeon", "지도읍": "Jido-eup", "압해읍": "Aphae-eup", "증도면": "Jeungdo-myeon",
    "임자면": "Imja-myeon", "자은면": "Jaeun-myeon", "비금면": "Bigeum-myeon", "도초면": "Docho-myeon",
    "흑산면": "Heuksan-myeon", "하의면": "Haui-myeon", "신의면": "Sinui-myeon", "장산면": "Jangsan-myeon",
    "안좌면": "Anjwa-myeon", "팔금면": "Palgeum-myeon", "암태면": "Amtae-myeon",
   
    // ── 전북특별자치도 법정동 (2026-09-05, scripts/add-city-dongs.mjs) ──
    "중앙동1가(전주)": "Jungang-dong 1-ga (Jeonju)", "중앙동2가(전주)": "Jungang-dong 2-ga (Jeonju)",
    "중앙동3가(전주)": "Jungang-dong 3-ga (Jeonju)", "중앙동4가(전라북도)": "Jungang-dong 4-ga (Jeollabukdo)",
    "경원동1가": "Gyeongwon-dong 1-ga", "경원동2가": "Gyeongwon-dong 2-ga", "경원동3가": "Gyeongwon-dong 3-ga",
    "풍남동1가": "Pungnam-dong 1-ga", "풍남동2가": "Pungnam-dong 2-ga", "풍남동3가": "Pungnam-dong 3-ga",
    "전동(전라북도)": "Jeon-dong (Jeollabukdo)", "전동3가": "Jeon-dong 3-ga", "다가동1가": "Daga-dong 1-ga",
    "다가동2가": "Daga-dong 2-ga", "다가동3가": "Daga-dong 3-ga", "다가동4가": "Daga-dong 4-ga",
    "고사동(전라북도)": "Gosa-dong (Jeollabukdo)", "교동(전주)": "Gyo-dong (Jeonju)",
    "태평동(전라북도)": "Taepyeong-dong (Jeollabukdo)", "중노송동": "Jungnosong-dong", "남노송동": "Namnosong-dong",
    "동완산동": "Dongwansan-dong", "서완산동1가": "Seowansan-dong 1-ga", "서완산동2가": "Seowansan-dong 2-ga",
    "동서학동": "Dongseohak-dong", "서서학동": "Seoseohak-dong", "중화산동1가": "Junghwasan-dong 1-ga",
    "중화산동2가": "Junghwasan-dong 2-ga", "서신동": "Seosin-dong", "석구동": "Seokgu-dong",
    "원당동(전라북도)": "Wondang-dong (Jeollabukdo)", "평화동1가": "Pyeonghwa-dong 1-ga",
    "평화동2가": "Pyeonghwa-dong 2-ga", "평화동3가": "Pyeonghwa-dong 3-ga", "중인동": "Jungin-dong",
    "용복동": "Yongbok-dong", "삼천동1가": "Samcheon-dong 1-ga", "삼천동2가": "Samcheon-dong 2-ga",
    "삼천동3가": "Samcheon-dong 3-ga", "효자동1가": "Hyoja-dong 1-ga", "효자동2가": "Hyoja-dong 2-ga",
    "효자동3가": "Hyoja-dong 3-ga", "대성동(전라북도)": "Daeseong-dong (Jeollabukdo)", "색장동": "Saekjang-dong",
    "상림동": "Sangnim-dong", "서노송동": "Seonosong-dong", "진북동": "Jinbuk-dong", "인후동1가": "Inhu-dong 1-ga",
    "인후동2가": "Inhu-dong 2-ga", "덕진동1가": "Deokjin-dong 1-ga", "덕진동2가": "Deokjin-dong 2-ga",
    "금암동(전주)": "Geumam-dong (Jeonju)", "팔복동1가": "Palbok-dong 1-ga", "팔복동2가": "Palbok-dong 2-ga",
    "팔복동3가": "Palbok-dong 3-ga", "산정동(전라북도)": "Sanjeong-dong (Jeollabukdo)", "금상동": "Geumsang-dong",
    "우아동1가": "Ua-dong 1-ga", "우아동2가": "Ua-dong 2-ga", "우아동3가": "Ua-dong 3-ga",
    "호성동1가": "Hoseong-dong 1-ga", "호성동2가": "Hoseong-dong 2-ga", "호성동3가": "Hoseong-dong 3-ga",
    "전미동1가": "Jeonmi-dong 1-ga", "전미동2가": "Jeonmi-dong 2-ga", "송천동1가": "Songcheon-dong 1-ga",
    "송천동2가": "Songcheon-dong 2-ga", "반월동(전라북도)": "Banwol-dong (Jeollabukdo)",
    "화전동(전라북도)": "Hwajeon-dong (Jeollabukdo)", "용정동(전주)": "Yongjeong-dong (Jeonju)",
    "성덕동": "Seongdeok-dong", "원동(전라북도)": "Won-dong (Jeollabukdo)", "고랑동": "Gorang-dong",
    "여의동": "Yeoui-dong", "만성동": "Manseong-dong", "장동(전라북도)": "Jang-dong (Jeollabukdo)",
    "팔복동4가": "Palbok-dong 4-ga", "도도동": "Dodo-dong", "강흥동": "Gangheung-dong",
    "도덕동(전라북도)": "Dodeok-dong (Jeollabukdo)", "남정동": "Namjeong-dong", "중동(전주)": "Jung-dong (Jeonju)",
    "여의동2가": "Yeoui-dong 2-ga", "해망동": "Haemang-dong", "신흥동(군산)": "Sinheung-dong (Gunsan)",
    "금동(군산)": "Geum-dong (Gunsan)", "월명동": "Wolmyeong-dong",
    "신창동(전라북도)": "Sinchang-dong (Jeollabukdo)", "오룡동(전라북도)": "Oryong-dong (Jeollabukdo)",
    "금광동(전라북도)": "Geumgwang-dong (Jeollabukdo)", "신풍동(군산)": "Sinpung-dong (Gunsan)",
    "송풍동": "Songpung-dong", "문화동(전라북도)": "Munhwa-dong (Jeollabukdo)", "삼학동": "Samhak-dong",
    "선양동": "Seonyang-dong", "둔율동": "Dunyul-dong", "창성동(전라북도)": "Changseong-dong (Jeollabukdo)",
    "명산동": "Myeongsan-dong", "송창동": "Songchang-dong", "개복동": "Gaebok-dong",
    "중앙로1가(전라북도)": "Jungangno 1-ga (Jeollabukdo)", "영화동(전라북도)": "Yeonghwa-dong (Jeollabukdo)",
    "장미동": "Jangmi-dong", "중앙로2가(전라북도)": "Jungangno 2-ga (Jeollabukdo)",
    "영동(전라북도)": "Yeong-dong (Jeollabukdo)", "신영동(전라북도)": "Sinyeong-dong (Jeollabukdo)",
    "죽성동(전라북도)": "Jukseong-dong (Jeollabukdo)", "평화동(군산)": "Pyeonghwa-dong (Gunsan)",
    "중앙로3가(전라북도)": "Jungangno 3-ga (Jeollabukdo)", "대명동(전라북도)": "Daemyeong-dong (Jeollabukdo)",
    "장재동": "Jangjae-dong", "미원동": "Miwon-dong", "중동(군산)": "Jung-dong (Gunsan)",
    "금암동(군산)": "Geumam-dong (Gunsan)", "동흥남동": "Dongheungnam-dong", "서흥남동": "Seoheungnam-dong",
    "조촌동": "Jochon-dong", "경장동": "Gyeongjang-dong", "경암동": "Gyeongam-dong",
    "구암동(전라북도)": "Guam-dong (Jeollabukdo)", "내흥동": "Naeheung-dong", "개정동": "Gaejeong-dong",
    "사정동(전라북도)": "Sajeong-dong (Jeollabukdo)", "수송동(전라북도)": "Susong-dong (Jeollabukdo)",
    "미장동": "Mijang-dong", "지곡동(전라북도)": "Jigok-dong (Jeollabukdo)", "나운동": "Naun-dong",
    "미룡동": "Miryong-dong", "소룡동": "Soryong-dong", "오식도동": "Osikdo-dong", "비응도동": "Bieungdo-dong",
    "신관동(전라북도)": "Singwan-dong (Jeollabukdo)", "개사동": "Gaesa-dong",
    "산북동(전라북도)": "Sanbuk-dong (Jeollabukdo)", "내초동": "Naecho-dong", "옥구읍": "Okgu-eup",
    "옥산면(전라북도)": "Oksan-myeon (Jeollabukdo)", "회현면": "Hoehyeon-myeon", "임피면": "Impi-myeon",
    "서수면": "Seosu-myeon", "대야면": "Daeya-myeon", "개정면": "Gaejeong-myeon",
    "성산면(전라북도)": "Seongsan-myeon (Jeollabukdo)", "나포면": "Napo-myeon", "옥도면": "Okdo-myeon",
    "옥서면": "Okseo-myeon", "창인동1가": "Changin-dong 1-ga", "창인동2가": "Changin-dong 2-ga",
    "중앙동1가(익산)": "Jungang-dong 1-ga (Iksan)", "중앙동2가(익산)": "Jungang-dong 2-ga (Iksan)",
    "중앙동3가(익산)": "Jungang-dong 3-ga (Iksan)", "평화동(익산)": "Pyeonghwa-dong (Iksan)",
    "갈산동(전라북도)": "Galsan-dong (Jeollabukdo)", "주현동": "Juhyeon-dong", "인화동1가": "Inhwa-dong 1-ga",
    "인화동2가": "Inhwa-dong 2-ga", "동산동(전라북도)": "Dongsan-dong (Jeollabukdo)", "마동": "Ma-dong",
    "남중동": "Namjung-dong", "모현동1가": "Mohyeon-dong 1-ga", "모현동2가": "Mohyeon-dong 2-ga",
    "송학동(전라북도)": "Songhak-dong (Jeollabukdo)", "목천동": "Mokcheon-dong",
    "만석동(전라북도)": "Manseok-dong (Jeollabukdo)", "현영동": "Hyeonyeong-dong",
    "신용동(전라북도)": "Sinyong-dong (Jeollabukdo)", "신동(전라북도)": "Sin-dong (Jeollabukdo)",
    "영등동": "Yeongdeung-dong", "어양동": "Eoyang-dong", "신흥동(익산)": "Sinheung-dong (Iksan)",
    "금강동(전라북도)": "Geumgang-dong (Jeollabukdo)", "석탄동": "Seoktan-dong", "팔봉동": "Palbong-dong",
    "덕기동": "Deokgi-dong", "석왕동": "Seogwang-dong", "은기동": "Eungi-dong", "정족동": "Jeongjok-dong",
    "임상동": "Imsang-dong", "월성동(익산)": "Wolseong-dong (Iksan)", "부송동": "Busong-dong",
    "용제동": "Yongje-dong", "석암동": "Seogam-dong", "함열읍": "Hamyeol-eup", "오산면": "Osan-myeon",
    "황등면": "Hwangdeung-myeon", "함라면": "Hamna-myeon", "웅포면": "Ungpo-myeon", "성당면": "Seongdang-myeon",
    "용안면": "Yongan-myeon", "낭산면": "Nangsan-myeon", "망성면": "Mangseong-myeon", "여산면": "Yeosan-myeon",
    "금마면(전라북도)": "Geumma-myeon (Jeollabukdo)", "왕궁면": "Wanggung-myeon", "춘포면": "Chunpo-myeon",
    "삼기면": "Samgi-myeon", "용동면": "Yongdong-myeon", "수성동": "Suseong-dong", "장명동": "Jangmyeong-dong",
    "상동(전라북도)": "Sang-dong (Jeollabukdo)", "시기동": "Sigi-dong",
    "연지동(전라북도)": "Yeonji-dong (Jeollabukdo)", "농소동": "Nongso-dong", "하모동": "Hamo-dong",
    "상평동": "Sangpyeong-dong", "과교동": "Gwagyo-dong", "삼산동(전라북도)": "Samsan-dong (Jeollabukdo)",
    "진산동": "Jinsan-dong", "금붕동": "Geumbung-dong", "송산동(전라북도)": "Songsan-dong (Jeollabukdo)",
    "신월동(정읍)": "Sinwol-dong (Jeongeup)", "용산동(전라북도)": "Yongsan-dong (Jeollabukdo)",
    "교암동": "Gyoam-dong", "부전동(전라북도)": "Bujeon-dong (Jeollabukdo)",
    "쌍암동(전라북도)": "Ssangam-dong (Jeollabukdo)", "내장동": "Naejang-dong", "영파동": "Yeongpa-dong",
    "하북동": "Habuk-dong", "구룡동(전라북도)": "Guryong-dong (Jeollabukdo)", "흑암동": "Heugam-dong",
    "용계동(전라북도)": "Yonggye-dong (Jeollabukdo)", "공평동(전라북도)": "Gongpyeong-dong (Jeollabukdo)",
    "망제동": "Mangje-dong", "신정동(정읍)": "Sinjeong-dong (Jeongeup)", "신태인읍": "Sintaein-eup",
    "북면(전라북도)": "Buk-myeon (Jeollabukdo)", "입암면": "Ibam-myeon", "소성면": "Soseong-myeon",
    "고부면": "Gobu-myeon", "영원면": "Yeongwon-myeon", "덕천면": "Deokcheon-myeon", "이평면": "Ipyeong-myeon",
    "정우면": "Jeongu-myeon", "태인면": "Taein-myeon", "감곡면(전라북도)": "Gamgok-myeon (Jeollabukdo)",
    "옹동면": "Ongdong-myeon", "칠보면": "Chilbo-myeon", "산내면(정읍)": "Sannae-myeon (Jeongeup)",
    "산외면(전라북도)": "Sanoe-myeon (Jeollabukdo)", "동충동": "Dongchung-dong", "하정동": "Hajeong-dong",
    "죽항동": "Jukhang-dong", "쌍교동": "Ssanggyo-dong", "천거동": "Cheongeo-dong",
    "금동(남원)": "Geum-dong (Namwon)", "조산동": "Josan-dong", "왕정동": "Wangjeong-dong",
    "신정동(남원)": "Sinjeong-dong (Namwon)", "화정동(전라북도)": "Hwajeong-dong (Jeollabukdo)",
    "향교동": "Hyanggyo-dong", "용정동(남원)": "Yongjeong-dong (Namwon)", "광치동": "Gwangchi-dong",
    "내척동": "Naecheok-dong", "산곡동(전라북도)": "Sangok-dong (Jeollabukdo)", "도통동": "Dotong-dong",
    "월락동": "Wollak-dong", "고죽동": "Gojuk-dong", "식정동": "Sikjeong-dong", "갈치동": "Galchi-dong",
    "노암동(전라북도)": "Noam-dong (Jeollabukdo)", "어현동": "Eohyeon-dong",
    "신촌동(전라북도)": "Sinchon-dong (Jeollabukdo)", "운봉읍": "Unbong-eup",
    "주천면(남원)": "Jucheon-myeon (Namwon)", "수지면": "Suji-myeon", "송동면": "Songdong-myeon",
    "주생면": "Jusaeng-myeon", "금지면": "Geumji-myeon", "대강면(전라북도)": "Daegang-myeon (Jeollabukdo)",
    "대산면(남원)": "Daesan-myeon (Namwon)", "사매면": "Samae-myeon", "덕과면": "Deokgwa-myeon",
    "보절면": "Bojeol-myeon", "산동면": "Sandong-myeon", "이백면": "Ibaek-myeon", "아영면": "Ayeong-myeon",
    "산내면(남원)": "Sannae-myeon (Namwon)", "인월면": "Inwol-myeon", "요촌동": "Yochon-dong",
    "신풍동(김제)": "Sinpung-dong (Gimje)", "용동(전라북도)": "Yong-dong (Jeollabukdo)",
    "검산동(전라북도)": "Geomsan-dong (Jeollabukdo)", "순동": "Sun-dong", "백학동": "Baekhak-dong",
    "서암동": "Seoam-dong", "신곡동(전라북도)": "Singok-dong (Jeollabukdo)", "교동(김제)": "Gyo-dong (Gimje)",
    "옥산동(전라북도)": "Oksan-dong (Jeollabukdo)", "갈공동": "Galgong-dong",
    "하동(전라북도)": "Ha-dong (Jeollabukdo)", "흥사동": "Heungsa-dong", "상동동": "Sangdong-dong",
    "월성동(김제)": "Wolseong-dong (Gimje)", "황산동": "Hwangsan-dong", "난봉동": "Nanbong-dong",
    "오정동(전라북도)": "Ojeong-dong (Jeollabukdo)", "복죽동": "Bokjuk-dong",
    "입석동(전라북도)": "Ipseok-dong (Jeollabukdo)", "장화동": "Janghwa-dong", "신덕동": "Sindeok-dong",
    "월봉동": "Wolbong-dong", "신월동(김제)": "Sinwol-dong (Gimje)", "연정동": "Yeonjeong-dong",
    "명덕동": "Myeongdeok-dong", "제월동": "Jewol-dong", "도장동": "Dojang-dong",
    "서정동(전라북도)": "Seojeong-dong (Jeollabukdo)", "양전동": "Yangjeon-dong", "만경읍": "Mangyeong-eup",
    "죽산면(전라북도)": "Juksan-myeon (Jeollabukdo)", "백산면(김제)": "Baeksan-myeon (Gimje)",
    "용지면": "Yongji-myeon", "백구면": "Baekgu-myeon", "부량면": "Buryang-myeon", "공덕면": "Gongdeok-myeon",
    "청하면": "Cheongha-myeon", "성덕면": "Seongdeok-myeon", "진봉면": "Jinbong-myeon", "금구면": "Geumgu-myeon",
    "봉남면": "Bongnam-myeon", "황산면": "Hwangsan-myeon", "금산면": "Geumsan-myeon", "광활면": "Gwanghwal-myeon",
    "삼례읍": "Samnye-eup", "봉동읍": "Bongdong-eup", "용진읍": "Yongjin-eup", "상관면": "Sanggwan-myeon",
    "이서면": "Iseo-myeon", "소양면": "Soyang-myeon", "구이면": "Gui-myeon", "고산면": "Gosan-myeon",
    "비봉면(전라북도)": "Bibong-myeon (Jeollabukdo)", "운주면": "Unju-myeon", "화산면": "Hwasan-myeon",
    "동상면": "Dongsang-myeon", "경천면": "Gyeongcheon-myeon", "진안읍": "Jinan-eup", "용담면": "Yongdam-myeon",
    "안천면": "Ancheon-myeon", "동향면": "Donghyang-myeon", "상전면": "Sangjeon-myeon",
    "백운면(전라북도)": "Baegun-myeon (Jeollabukdo)", "성수면(진안)": "Seongsu-myeon (Jinan)",
    "마령면": "Maryeong-myeon", "부귀면": "Bugwi-myeon", "정천면": "Jeongcheon-myeon",
    "주천면(진안)": "Jucheon-myeon (Jinan)", "무주읍": "Muju-eup", "무풍면": "Mupung-myeon",
    "설천면": "Seolcheon-myeon", "적상면": "Jeoksang-myeon", "안성면": "Anseong-myeon", "부남면": "Bunam-myeon",
    "장수읍": "Jangsu-eup", "산서면": "Sanseo-myeon", "번암면": "Beonam-myeon", "장계면": "Janggye-myeon",
    "천천면": "Cheoncheon-myeon", "계남면": "Gyenam-myeon", "계북면": "Gyebuk-myeon", "임실읍": "Imsil-eup",
    "청웅면": "Cheongung-myeon", "운암면": "Unam-myeon", "신평면(전라북도)": "Sinpyeong-myeon (Jeollabukdo)",
    "성수면(임실)": "Seongsu-myeon (Imsil)", "오수면": "Osu-myeon", "신덕면": "Sindeok-myeon",
    "삼계면": "Samgye-myeon", "관촌면": "Gwanchon-myeon", "강진면": "Gangjin-myeon", "덕치면": "Deokchi-myeon",
    "지사면": "Jisa-myeon", "순창읍": "Sunchang-eup", "인계면": "Ingye-myeon", "동계면": "Donggye-myeon",
    "풍산면": "Pungsan-myeon", "금과면": "Geumgwa-myeon", "팔덕면": "Paldeok-myeon", "쌍치면": "Ssangchi-myeon",
    "복흥면": "Bokheung-myeon", "적성면(전라북도)": "Jeokseong-myeon (Jeollabukdo)", "유등면": "Yudeung-myeon",
    "구림면": "Gurim-myeon", "고창읍": "Gochang-eup", "고수면": "Gosu-myeon", "아산면": "Asan-myeon",
    "무장면": "Mujang-myeon", "공음면": "Gongeum-myeon", "상하면": "Sangha-myeon", "해리면": "Haeri-myeon",
    "성송면": "Seongsong-myeon", "대산면(고창)": "Daesan-myeon (Gochang)", "심원면": "Simwon-myeon",
    "흥덕면": "Heungdeok-myeon", "성내면": "Seongnae-myeon", "신림면(전라북도)": "Sillim-myeon (Jeollabukdo)",
    "부안면": "Buan-myeon", "부안읍": "Buan-eup", "주산면(전라북도)": "Jusan-myeon (Jeollabukdo)",
    "동진면": "Dongjin-myeon", "행안면": "Haengan-myeon", "계화면": "Gyehwa-myeon", "보안면": "Boan-myeon",
    "변산면": "Byeonsan-myeon", "진서면(전라북도)": "Jinseo-myeon (Jeollabukdo)",
    "백산면(부안)": "Baeksan-myeon (Buan)", "상서면(전라북도)": "Sangseo-myeon (Jeollabukdo)",
    "하서면": "Haseo-myeon", "줄포면": "Julpo-myeon", "위도면": "Wido-myeon",
   
    // ── 충청남도 법정동 (2026-09-05, scripts/add-city-dongs.mjs) ──
    "대흥동(충청남도)": "Daeheung-dong (Chungcheongnamdo)", "성황동": "Seonghwang-dong",
    "문화동(충청남도)": "Munhwa-dong (Chungcheongnamdo)", "사직동(충청남도)": "Sajik-dong (Chungcheongnamdo)",
    "영성동": "Yeongseong-dong", "오룡동(충청남도)": "Oryong-dong (Chungcheongnamdo)", "원성동": "Wonseong-dong",
    "구성동(충청남도)": "Guseong-dong (Chungcheongnamdo)", "청수동": "Cheongsu-dong", "삼룡동": "Samnyong-dong",
    "청당동": "Cheongdang-dong", "유량동": "Yuryang-dong", "봉명동(충청남도)": "Bongmyeong-dong (Chungcheongnamdo)",
    "다가동": "Daga-dong", "용곡동(충청남도)": "Yonggok-dong (Chungcheongnamdo)", "신방동": "Sinbang-dong",
    "쌍용동(천안)": "Ssangyong-dong (Cheonan)", "신부동": "Sinbu-dong", "안서동": "Anseo-dong",
    "구룡동(천안)": "Guryong-dong (Cheonan)", "목천읍": "Mokcheon-eup", "풍세면": "Pungse-myeon",
    "광덕면": "Gwangdeok-myeon", "북면(충청남도)": "Buk-myeon (Chungcheongnamdo)", "성남면": "Seongnam-myeon",
    "수신면": "Susin-myeon", "병천면": "Byeongcheon-myeon", "동면": "Dong-myeon", "와촌동": "Wachon-dong",
    "성정동": "Seongjeong-dong", "백석동(충청남도)": "Baekseok-dong (Chungcheongnamdo)",
    "두정동(충청남도)": "Dujeong-dong (Chungcheongnamdo)", "성성동": "Seongseong-dong", "차암동": "Chaam-dong",
    "불당동": "Buldang-dong", "업성동": "Eopseong-dong", "신당동(충청남도)": "Sindang-dong (Chungcheongnamdo)",
    "부대동": "Budae-dong", "성환읍": "Seonghwan-eup", "성거읍": "Seonggeo-eup", "직산읍": "Jiksan-eup",
    "입장면": "Ipjang-myeon", "반죽동": "Banjuk-dong", "봉황동": "Bonghwang-dong",
    "중학동(충청남도)": "Junghak-dong (Chungcheongnamdo)", "중동(충청남도)": "Jung-dong (Chungcheongnamdo)",
    "산성동(충청남도)": "Sanseong-dong (Chungcheongnamdo)", "교동(충청남도)": "Gyo-dong (Chungcheongnamdo)",
    "웅진동": "Ungjin-dong", "금성동(충청남도)": "Geumseong-dong (Chungcheongnamdo)", "옥룡동": "Ongnyong-dong",
    "금학동(충청남도)": "Geumhak-dong (Chungcheongnamdo)", "봉정동": "Bongjeong-dong", "주미동": "Jumi-dong",
    "태봉동": "Taebong-dong", "오곡동(충청남도)": "Ogok-dong (Chungcheongnamdo)",
    "신기동(충청남도)": "Singi-dong (Chungcheongnamdo)", "소학동": "Sohak-dong", "상왕동": "Sangwang-dong",
    "무릉동": "Mureung-dong", "월송동(충청남도)": "Wolsong-dong (Chungcheongnamdo)", "신관동": "Singwan-dong",
    "금흥동": "Geumheung-dong", "쌍신동": "Ssangsin-dong", "월미동": "Wolmi-dong", "검상동": "Geomsang-dong",
    "석장리동": "Seokjangni-dong", "송선동": "Songseon-dong",
    "동현동(충청남도)": "Donghyeon-dong (Chungcheongnamdo)", "유구읍": "Yugu-eup", "이인면": "Iin-myeon",
    "탄천면": "Tancheon-myeon", "계룡면": "Gyeryong-myeon", "반포면": "Banpo-myeon", "의당면": "Uidang-myeon",
    "정안면": "Jeongan-myeon", "우성면": "Useong-myeon", "사곡면": "Sagok-myeon", "신풍면": "Sinpung-myeon",
    "대천동(충청남도)": "Daecheon-dong (Chungcheongnamdo)", "죽정동": "Jukjeong-dong",
    "화산동(충청남도)": "Hwasan-dong (Chungcheongnamdo)", "동대동": "Dongdae-dong", "명천동": "Myeongcheon-dong",
    "궁촌동": "Gungchon-dong", "내항동": "Naehang-dong", "남곡동": "Namgok-dong", "요암동": "Yoam-dong",
    "신흑동": "Sinheuk-dong", "웅천읍": "Ungcheon-eup", "주포면": "Jupo-myeon", "오천면": "Ocheon-myeon",
    "천북면": "Cheonbuk-myeon", "청소면": "Cheongso-myeon", "청라면": "Cheongna-myeon", "남포면": "Nampo-myeon",
    "주산면": "Jusan-myeon", "미산면(충청남도)": "Misan-myeon (Chungcheongnamdo)", "성주면": "Seongju-myeon",
    "주교면": "Jugyo-myeon", "온천동(충청남도)": "Oncheon-dong (Chungcheongnamdo)", "실옥동": "Sirok-dong",
    "방축동(충청남도)": "Bangchuk-dong (Chungcheongnamdo)", "기산동(충청남도)": "Gisan-dong (Chungcheongnamdo)",
    "초사동": "Chosa-dong", "신인동": "Sinin-dong", "법곡동": "Beopgok-dong", "장존동": "Jangjon-dong",
    "좌부동": "Jwabu-dong", "읍내동(아산)": "Eumnae-dong (Asan)", "풍기동": "Punggi-dong", "용화동": "Yonghwa-dong",
    "모종동": "Mojong-dong", "권곡동": "Gwongok-dong", "배미동": "Baemi-dong", "득산동": "Deuksan-dong",
    "점양동": "Jeomyang-dong", "신동(충청남도)": "Sin-dong (Chungcheongnamdo)",
    "남동(충청남도)": "Nam-dong (Chungcheongnamdo)", "염치읍": "Yeomchi-eup", "배방읍": "Baebang-eup",
    "송악면": "Songak-myeon", "탕정면": "Tangjeong-myeon", "음봉면": "Eumbong-myeon", "둔포면": "Dunpo-myeon",
    "영인면": "Yeongin-myeon", "인주면": "Inju-myeon", "선장면": "Seonjang-myeon", "도고면": "Dogo-myeon",
    "신창면": "Sinchang-myeon", "읍내동(서산)": "Eumnae-dong (Seosan)",
    "동문동(충청남도)": "Dongmun-dong (Chungcheongnamdo)", "갈산동(충청남도)": "Galsan-dong (Chungcheongnamdo)",
    "온석동": "Onseok-dong", "잠홍동": "Jamhong-dong", "수석동(충청남도)": "Suseok-dong (Chungcheongnamdo)",
    "석림동": "Seongnim-dong", "석남동(충청남도)": "Seongnam-dong (Chungcheongnamdo)", "예천동": "Yecheon-dong",
    "죽성동": "Jukseong-dong", "양대동": "Yangdae-dong", "오남동": "Onam-dong",
    "장동(충청남도)": "Jang-dong (Chungcheongnamdo)", "덕지천동": "Deokjicheon-dong", "대산읍": "Daesan-eup",
    "인지면": "Inji-myeon", "부석면": "Buseok-myeon", "팔봉면": "Palbong-myeon", "지곡면": "Jigok-myeon",
    "성연면": "Seongyeon-myeon", "음암면": "Eumam-myeon", "운산면": "Unsan-myeon", "해미면": "Haemi-myeon",
    "고북면": "Gobuk-myeon", "화지동": "Hwaji-dong", "반월동(충청남도)": "Banwol-dong (Chungcheongnamdo)",
    "대교동": "Daegyo-dong", "부창동": "Buchang-dong", "취암동": "Chwiam-dong", "등화동": "Deunghwa-dong",
    "지산동(충청남도)": "Jisan-dong (Chungcheongnamdo)", "덕지동": "Deokji-dong",
    "내동(충청남도)": "Nae-dong (Chungcheongnamdo)", "강산동": "Gangsan-dong", "관촉동": "Gwanchok-dong",
    "강경읍": "Ganggyeong-eup", "연무읍": "Yeonmu-eup", "성동면": "Seongdong-myeon", "광석면": "Gwangseok-myeon",
    "노성면": "Noseong-myeon", "상월면": "Sangwol-myeon", "부적면": "Bujeok-myeon", "연산면": "Yeonsan-myeon",
    "벌곡면": "Beolgok-myeon", "양촌면": "Yangchon-myeon", "가야곡면": "Gayagok-myeon", "은진면": "Eunjin-myeon",
    "채운면": "Chaeun-myeon", "금암동(충청남도)": "Geumam-dong (Chungcheongnamdo)", "두마면": "Duma-myeon",
    "엄사면": "Eomsa-myeon", "신도안면": "Sindoan-myeon", "읍내동(당진)": "Eumnae-dong (Dangjin)",
    "채운동": "Chaeun-dong", "우두동(충청남도)": "Udu-dong (Chungcheongnamdo)",
    "원당동(충청남도)": "Wondang-dong (Chungcheongnamdo)", "시곡동": "Sigok-dong",
    "수청동(충청남도)": "Sucheong-dong (Chungcheongnamdo)", "대덕동": "Daedeok-dong", "행정동": "Haengjeong-dong",
    "용연동(충청남도)": "Yongyeon-dong (Chungcheongnamdo)", "사기소동": "Sagiso-dong",
    "구룡동(당진)": "Guryong-dong (Dangjin)", "합덕읍": "Hapdeok-eup", "송악읍": "Songak-eup",
    "고대면": "Godae-myeon", "석문면": "Seongmun-myeon", "대호지면": "Daehoji-myeon", "정미면": "Jeongmi-myeon",
    "면천면": "Myeoncheon-myeon", "순성면": "Sunseong-myeon", "우강면": "Ugang-myeon", "신평면": "Sinpyeong-myeon",
    "송산면(충청남도)": "Songsan-myeon (Chungcheongnamdo)", "금산읍": "Geumsan-eup",
    "금성면(충청남도)": "Geumseong-myeon (Chungcheongnamdo)", "제원면": "Jewon-myeon", "부리면": "Buri-myeon",
    "군북면(충청남도)": "Gunbuk-myeon (Chungcheongnamdo)", "남일면": "Namil-myeon", "남이면": "Nami-myeon",
    "진산면": "Jinsan-myeon", "복수면": "Boksu-myeon", "추부면": "Chubu-myeon", "부여읍": "Buyeo-eup",
    "규암면": "Gyuam-myeon", "은산면": "Eunsan-myeon", "외산면": "Oesan-myeon", "내산면": "Naesan-myeon",
    "구룡면": "Guryong-myeon", "홍산면": "Hongsan-myeon", "옥산면": "Oksan-myeon",
    "남면(부여)": "Nam-myeon (Buyeo)", "충화면": "Chunghwa-myeon", "양화면": "Yanghwa-myeon",
    "임천면": "Imcheon-myeon", "장암면": "Jangam-myeon", "세도면": "Sedo-myeon", "석성면": "Seokseong-myeon",
    "초촌면": "Chochon-myeon", "장항읍": "Janghang-eup", "서천읍": "Seocheon-eup", "마서면": "Maseo-myeon",
    "화양면": "Hwayang-myeon", "기산면": "Gisan-myeon", "한산면": "Hansan-myeon", "마산면": "Masan-myeon",
    "시초면": "Sicho-myeon", "문산면": "Munsan-myeon", "판교면": "Pangyo-myeon", "종천면": "Jongcheon-myeon",
    "비인면": "Biin-myeon", "서면": "Seo-myeon", "청양읍": "Cheongyang-eup", "운곡면": "Ungok-myeon",
    "대치면": "Daechi-myeon", "정산면": "Jeongsan-myeon", "목면": "Mok-myeon", "청남면": "Cheongnam-myeon",
    "장평면": "Jangpyeong-myeon", "남양면": "Namyang-myeon", "화성면": "Hwaseong-myeon",
    "비봉면(충청남도)": "Bibong-myeon (Chungcheongnamdo)", "홍성읍": "Hongseong-eup", "광천읍": "Gwangcheon-eup",
    "홍북읍": "Hongbuk-eup", "금마면": "Geumma-myeon", "홍동면": "Hongdong-myeon", "장곡면": "Janggok-myeon",
    "은하면": "Eunha-myeon", "결성면": "Gyeolseong-myeon", "서부면": "Seobu-myeon", "갈산면": "Galsan-myeon",
    "구항면": "Guhang-myeon", "예산읍": "Yesan-eup", "삽교읍": "Sapgyo-eup", "대술면": "Daesul-myeon",
    "신양면": "Sinyang-myeon", "광시면": "Gwangsi-myeon", "대흥면": "Daeheung-myeon", "응봉면": "Eungbong-myeon",
    "덕산면(충청남도)": "Deoksan-myeon (Chungcheongnamdo)", "봉산면": "Bongsan-myeon",
    "고덕면(충청남도)": "Godeok-myeon (Chungcheongnamdo)", "신암면": "Sinam-myeon", "오가면": "Oga-myeon",
    "태안읍": "Taean-eup", "안면읍": "Anmyeon-eup", "고남면": "Gonam-myeon", "남면(태안)": "Nam-myeon (Taean)",
    "근흥면": "Geunheung-myeon", "소원면": "Sowon-myeon", "원북면": "Wonbuk-myeon",
    "이원면(충청남도)": "Iwon-myeon (Chungcheongnamdo)",
   
    // ── 충청북도 법정동 (2026-09-03, scripts/add-city-dongs.mjs) ──
    "북문로1가": "Bungmunno 1-ga", "북문로2가": "Bungmunno 2-ga", "북문로3가": "Bungmunno 3-ga",
    "남문로1가": "Nammunno 1-ga", "남문로2가": "Nammunno 2-ga", "문화동(청주)": "Munhwa-dong (Cheongju)",
    "서운동(충청북도)": "Seoun-dong (Chungcheongbukdo)", "남주동": "Namju-dong",
    "석교동(충청북도)": "Seokgyo-dong (Chungcheongbukdo)", "수동(충청북도)": "Su-dong (Chungcheongbukdo)",
    "탑동(충청북도)": "Tap-dong (Chungcheongbukdo)", "대성동(충청북도)": "Daeseong-dong (Chungcheongbukdo)",
    "영운동": "Yeongun-dong", "금천동(충청북도)": "Geumcheon-dong (Chungcheongbukdo)", "용담동": "Yongdam-dong",
    "명암동": "Myeongam-dong", "산성동(충청북도)": "Sanseong-dong (Chungcheongbukdo)", "용암동": "Yongam-dong",
    "용정동(충청북도)": "Yongjeong-dong (Chungcheongbukdo)", "방서동": "Bangseo-dong",
    "평촌동(충청북도)": "Pyeongchon-dong (Chungcheongbukdo)", "지북동": "Jibuk-dong", "운동동": "Undong-dong",
    "월오동": "Woro-dong", "운천동": "Uncheon-dong", "신봉동(충청북도)": "Sinbong-dong (Chungcheongbukdo)",
    "가경동": "Gagyeong-dong", "복대동": "Bokdae-dong", "봉명동(충청북도)": "Bongmyeong-dong (Chungcheongbukdo)",
    "송정동(충청북도)": "Songjeong-dong (Chungcheongbukdo)", "강서동": "Gangseo-dong", "석곡동": "Seokgok-dong",
    "휴암동": "Hyuam-dong", "신전동": "Sinjeon-dong", "현암동(충청북도)": "Hyeonam-dong (Chungcheongbukdo)",
    "동막동": "Dongmak-dong", "수의동": "Suui-dong", "지동동": "Jidong-dong", "서촌동": "Seochon-dong",
    "신성동(충청북도)": "Sinseong-dong (Chungcheongbukdo)", "평동(충청북도)": "Pyeong-dong (Chungcheongbukdo)",
    "신대동(충청북도)": "Sindae-dong (Chungcheongbukdo)", "남촌동(충청북도)": "Namchon-dong (Chungcheongbukdo)",
    "내곡동(충청북도)": "Naegok-dong (Chungcheongbukdo)", "상신동": "Sangsin-dong", "원평동": "Wonpyeong-dong",
    "문암동": "Munam-dong", "송절동": "Songjeol-dong", "화계동": "Hwagye-dong", "외북동": "Oebuk-dong",
    "향정동": "Hyangjeong-dong", "비하동": "Biha-dong", "석소동": "Seokso-dong", "정봉동": "Jeongbong-dong",
    "신촌동(충청북도)": "Sinchon-dong (Chungcheongbukdo)", "성내동(충청북도)": "Seongnae-dong (Chungcheongbukdo)",
    "성남동(충청북도)": "Seongnam-dong (Chungcheongbukdo)", "성서동": "Seongseo-dong", "충인동": "Chungin-dong",
    "교현동": "Gyohyeon-dong", "용산동(충청북도)": "Yongsan-dong (Chungcheongbukdo)", "호암동": "Hoam-dong",
    "직동(충청북도)": "Jik-dong (Chungcheongbukdo)", "단월동(충청북도)": "Danwol-dong (Chungcheongbukdo)",
    "풍동(충청북도)": "Pung-dong (Chungcheongbukdo)", "가주동": "Gaju-dong", "용관동": "Yonggwan-dong",
    "용두동(충청북도)": "Yongdu-dong (Chungcheongbukdo)", "달천동(충청북도)": "Dalcheon-dong (Chungcheongbukdo)",
    "봉방동": "Bongbang-dong", "칠금동": "Chilgeum-dong", "연수동(충청북도)": "Yeonsu-dong (Chungcheongbukdo)",
    "목행동": "Mokhaeng-dong", "용탄동": "Yongtan-dong", "종민동": "Jongmin-dong", "안림동": "Allim-dong",
    "목벌동": "Mokbeol-dong", "충의동": "Chungui-dong", "지현동": "Jihyeon-dong",
    "문화동(충주)": "Munhwa-dong (Chungju)", "금릉동(충청북도)": "Geumneung-dong (Chungcheongbukdo)",
    "주덕읍": "Judeok-eup", "살미면": "Salmi-myeon", "수안보면": "Suanbo-myeon", "대소원면": "Daesowon-myeon",
    "신니면": "Sinni-myeon", "노은면": "Noeun-myeon", "앙성면": "Angseong-myeon", "중앙탑면": "Jungangtap-myeon",
    "금가면": "Geumga-myeon", "동량면": "Dongnyang-myeon", "산척면": "Sancheok-myeon", "엄정면": "Eomjeong-myeon",
    "소태면": "Sotae-myeon", "의림동": "Uirim-dong", "서부동(충청북도)": "Seobu-dong (Chungcheongbukdo)",
    "동현동": "Donghyeon-dong", "남천동(충청북도)": "Namcheon-dong (Chungcheongbukdo)",
    "교동(충청북도)": "Gyo-dong (Chungcheongbukdo)", "중앙로1가(충청북도)": "Jungangno 1-ga (Chungcheongbukdo)",
    "중앙로2가(충청북도)": "Jungangno 2-ga (Chungcheongbukdo)", "명동(충청북도)": "Myeong-dong (Chungcheongbukdo)",
    "화산동": "Hwasan-dong", "영천동(충청북도)": "Yeongcheon-dong (Chungcheongbukdo)",
    "하소동(충청북도)": "Haso-dong (Chungcheongbukdo)", "신월동(충청북도)": "Sinwol-dong (Chungcheongbukdo)",
    "청전동": "Cheongjeon-dong", "모산동": "Mosan-dong", "고암동(충청북도)": "Goam-dong (Chungcheongbukdo)",
    "장락동": "Jangnak-dong", "흑석동(충청북도)": "Heukseok-dong (Chungcheongbukdo)", "두학동": "Duhak-dong",
    "고명동": "Gomyeong-dong", "신백동": "Sinbaek-dong", "강제동": "Gangje-dong",
    "명지동(충청북도)": "Myeongji-dong (Chungcheongbukdo)", "산곡동(충청북도)": "Sangok-dong (Chungcheongbukdo)",
    "왕암동": "Wangam-dong", "천남동": "Cheonnam-dong", "신동(충청북도)": "Sin-dong (Chungcheongbukdo)",
    "자작동(충청북도)": "Jajak-dong (Chungcheongbukdo)", "대랑동": "Daerang-dong", "봉양읍": "Bongyang-eup",
    "금성면": "Geumseong-myeon", "청풍면": "Cheongpung-myeon", "수산면": "Susan-myeon", "덕산면": "Deoksan-myeon",
    "한수면": "Hansu-myeon", "백운면": "Baegun-myeon", "송학면": "Songhak-myeon", "보은읍": "Boeun-eup",
    "속리산면": "Songnisan-myeon", "장안면(충청북도)": "Jangan-myeon (Chungcheongbukdo)", "마로면": "Maro-myeon",
    "탄부면": "Tanbu-myeon", "삼승면": "Samseung-myeon", "수한면": "Suhan-myeon", "회남면": "Hoenam-myeon",
    "회인면": "Hoein-myeon", "내북면": "Naebuk-myeon", "산외면": "Sanoe-myeon", "옥천읍": "Okcheon-eup",
    "동이면": "Dongi-myeon", "안남면": "Annam-myeon", "안내면": "Annae-myeon", "청성면": "Cheongseong-myeon",
    "청산면(충청북도)": "Cheongsan-myeon (Chungcheongbukdo)", "이원면": "Iwon-myeon", "군서면": "Gunseo-myeon",
    "군북면": "Gunbuk-myeon", "영동읍": "Yeongdong-eup", "용산면": "Yongsan-myeon", "황간면": "Hwanggan-myeon",
    "추풍령면": "Chupungnyeong-myeon", "매곡면": "Maegok-myeon", "상촌면": "Sangchon-myeon",
    "양강면": "Yanggang-myeon", "용화면": "Yonghwa-myeon", "학산면": "Haksan-myeon", "양산면": "Yangsan-myeon",
    "심천면": "Simcheon-myeon", "증평읍": "Jeungpyeong-eup", "도안면": "Doan-myeon", "진천읍": "Jincheon-eup",
    "덕산읍": "Deoksan-eup", "초평면": "Chopyeong-myeon", "문백면": "Munbaek-myeon", "백곡면": "Baekgok-myeon",
    "이월면": "Iwol-myeon", "광혜원면": "Gwanghyewon-myeon", "괴산읍": "Goesan-eup", "감물면": "Gammul-myeon",
    "장연면": "Jangyeon-myeon", "연풍면": "Yeonpung-myeon", "칠성면": "Chilseong-myeon",
    "문광면": "Mungwang-myeon", "청천면": "Cheongcheon-myeon", "청안면": "Cheongan-myeon", "사리면": "Sari-myeon",
    "소수면": "Sosu-myeon", "불정면": "Buljeong-myeon", "음성읍": "Eumseong-eup", "금왕읍": "Geumwang-eup",
    "대소읍": "Daeso-eup", "소이면": "Soi-myeon", "원남면(충청북도)": "Wonnam-myeon (Chungcheongbukdo)",
    "맹동면": "Maengdong-myeon", "삼성면": "Samseong-myeon", "생극면": "Saenggeuk-myeon", "감곡면": "Gamgok-myeon",
    "단양읍": "Danyang-eup", "매포읍": "Maepo-eup", "대강면": "Daegang-myeon",
    "가곡면(충청북도)": "Gagok-myeon (Chungcheongbukdo)", "영춘면": "Yeongchun-myeon",
    "어상천면": "Eosangcheon-myeon", "적성면(충청북도)": "Jeokseong-myeon (Chungcheongbukdo)",
    "단성면": "Danseong-myeon",
   
    // ── 강원특별자치도 법정동 (2026-09-03, scripts/add-city-dongs.mjs) ──
    "봉의동": "Bongui-dong", "요선동": "Yoseon-dong", "낙원동(강원도)": "Nagwon-dong (Gangwondo)",
    "중앙로1가": "Jungangno 1-ga", "중앙로2가": "Jungangno 2-ga", "중앙로3가": "Jungangno 3-ga",
    "옥천동(춘천)": "Okcheon-dong (Chuncheon)", "조양동(춘천)": "Joyang-dong (Chuncheon)",
    "죽림동(강원도)": "Jungnim-dong (Gangwondo)", "운교동": "Ungyo-dong", "약사동(강원도)": "Yaksa-dong (Gangwondo)",
    "효자동(강원도)": "Hyoja-dong (Gangwondo)", "소양로1가": "Soyangno 1-ga", "소양로2가": "Soyangno 2-ga",
    "소양로3가": "Soyangno 3-ga", "소양로4가": "Soyangno 4-ga", "근화동": "Geunhwa-dong", "우두동": "Udu-dong",
    "사농동": "Sanong-dong", "후평동": "Hupyeong-dong", "온의동": "Onui-dong", "교동(춘천)": "Gyo-dong (Chuncheon)",
    "퇴계동": "Toegye-dong", "석사동": "Seoksa-dong", "삼천동": "Samcheon-dong", "칠전동": "Chiljeon-dong",
    "송암동": "Songam-dong", "신동(강원도)": "Sin-dong (Gangwondo)", "중도동": "Jungdo-dong", "신북읍": "Sinbuk-eup",
    "동면(춘천)": "Dong-myeon (Chuncheon)", "동산면": "Dongsan-myeon", "신동면": "Sindong-myeon",
    "남면(춘천)": "Nam-myeon (Chuncheon)", "서면(춘천)": "Seo-myeon (Chuncheon)", "사북면": "Sabuk-myeon",
    "북산면": "Buksan-myeon", "동내면": "Dongnae-myeon", "남산면": "Namsan-myeon",
    "중앙동(원주)": "Jungang-dong (Wonju)", "평원동": "Pyeongwon-dong", "원동(원주)": "Won-dong (Wonju)",
    "인동(강원도)": "In-dong (Gangwondo)", "개운동": "Gaeun-dong", "명륜동(강원도)": "Myeongnyun-dong (Gangwondo)",
    "단구동": "Dangu-dong", "일산동(강원도)": "Ilsan-dong (Gangwondo)", "학성동(강원도)": "Hakseong-dong (Gangwondo)",
    "단계동": "Dangye-dong", "우산동": "Usan-dong", "태장동": "Taejang-dong",
    "봉산동(강원도)": "Bongsan-dong (Gangwondo)", "행구동": "Haenggu-dong", "무실동": "Musil-dong",
    "관설동": "Gwanseol-dong", "반곡동(강원도)": "Bangok-dong (Gangwondo)",
    "가현동(강원도)": "Gahyeon-dong (Gangwondo)", "문막읍": "Munmak-eup", "소초면": "Socho-myeon",
    "호저면": "Hojeo-myeon", "지정면": "Jijeong-myeon", "부론면": "Buron-myeon", "귀래면": "Gwirae-myeon",
    "흥업면": "Heungeop-myeon", "판부면": "Panbu-myeon", "신림면": "Sillim-myeon",
    "홍제동(강원도)": "Hongje-dong (Gangwondo)", "남문동": "Nammun-dong", "명주동": "Myeongju-dong",
    "성내동(강릉)": "Seongnae-dong (Gangneung)", "임당동": "Imdang-dong", "금학동": "Geumhak-dong",
    "용강동(강원도)": "Yonggang-dong (Gangwondo)", "성남동(강릉)": "Seongnam-dong (Gangneung)",
    "옥천동(강릉)": "Okcheon-dong (Gangneung)", "교동(강릉)": "Gyo-dong (Gangneung)", "포남동": "Ponam-dong",
    "초당동": "Chodang-dong", "강문동": "Gangmun-dong", "송정동(강릉)": "Songjeong-dong (Gangneung)",
    "견소동": "Gyeonso-dong", "내곡동(강원도)": "Naegok-dong (Gangwondo)", "회산동": "Hoesan-dong",
    "장현동(강원도)": "Janghyeon-dong (Gangwondo)", "박월동": "Bagwol-dong", "담산동": "Damsan-dong",
    "노암동": "Noam-dong", "유산동": "Yusan-dong", "월호평동": "Wolhopyeong-dong", "신석동": "Sinseok-dong",
    "입암동": "Ibam-dong", "청량동": "Cheongnyang-dong", "두산동(강원도)": "Dusan-dong (Gangwondo)",
    "학동(강원도)": "Hak-dong (Gangwondo)", "병산동": "Byeongsan-dong", "남항진동": "Namhangjin-dong",
    "유천동(강원도)": "Yucheon-dong (Gangwondo)", "지변동": "Jibyeon-dong", "죽헌동": "Jukheon-dong",
    "대전동": "Daejeon-dong", "운정동(강원도)": "Unjeong-dong (Gangwondo)", "난곡동": "Nangok-dong",
    "저동": "Jeo-dong", "안현동(강원도)": "Anhyeon-dong (Gangwondo)", "운산동": "Unsan-dong",
    "주문진읍": "Jumunjin-eup", "성산면": "Seongsan-myeon", "왕산면": "Wangsan-myeon", "구정면": "Gujeong-myeon",
    "강동면": "Gangdong-myeon", "옥계면": "Okgye-myeon", "사천면": "Sacheon-myeon", "연곡면": "Yeongok-myeon",
    "천곡동(강원도)": "Cheongok-dong (Gangwondo)", "평릉동": "Pyeongneung-dong",
    "송정동(동해)": "Songjeong-dong (Donghae)", "용정동": "Yongjeong-dong", "지흥동": "Jiheung-dong",
    "효가동": "Hyoga-dong", "동회동": "Donghoe-dong", "나안동": "Naan-dong", "쇄운동": "Swaeun-dong",
    "부곡동(강원도)": "Bugok-dong (Gangwondo)", "발한동": "Balhan-dong", "북평동": "Bukpyeong-dong",
    "구미동(강원도)": "Gumi-dong (Gangwondo)", "추암동": "Chuam-dong", "구호동": "Guho-dong",
    "단봉동": "Danbong-dong", "지가동": "Jiga-dong", "이도동": "Ido-dong", "귀운동": "Gwiun-dong",
    "대구동": "Daegu-dong", "호현동": "Hohyeon-dong", "내동(강원도)": "Nae-dong (Gangwondo)",
    "묵호진동": "Mukhojin-dong", "삼화동": "Samhwa-dong", "이기동": "Igi-dong", "이로동": "Iro-dong",
    "어달동": "Eodal-dong", "대진동": "Daejin-dong", "망상동": "Mangsang-dong",
    "심곡동(강원도)": "Simgok-dong (Gangwondo)", "초구동": "Chogu-dong", "괴란동": "Goeran-dong",
    "만우동": "Manu-dong", "신흥동(강원도)": "Sinheung-dong (Gangwondo)", "비천동": "Bicheon-dong",
    "달방동": "Dalbang-dong", "황지동": "Hwangji-dong", "장성동": "Jangseong-dong", "금천동": "Geumcheon-dong",
    "철암동": "Cheoram-dong", "문곡동": "Mungok-dong", "동점동": "Dongjeom-dong", "소도동": "Sodo-dong",
    "혈동": "Hyeol-dong", "화전동(강원도)": "Hwajeon-dong (Gangwondo)", "적각동": "Jeokgak-dong",
    "창죽동": "Changjuk-dong", "통동": "Tong-dong", "백산동": "Baeksan-dong", "원동(태백)": "Won-dong (Taebaek)",
    "상사미동": "Sangsami-dong", "하사미동": "Hasami-dong", "조탄동": "Jotan-dong", "영랑동": "Yeongnang-dong",
    "동명동(강원도)": "Dongmyeong-dong (Gangwondo)", "중앙동(속초)": "Jungang-dong (Sokcho)",
    "금호동(강원도)": "Geumho-dong (Gangwondo)", "청학동(강원도)": "Cheonghak-dong (Gangwondo)",
    "교동(속초)": "Gyo-dong (Sokcho)", "노학동": "Nohak-dong", "조양동(속초)": "Joyang-dong (Sokcho)",
    "청호동(강원도)": "Cheongho-dong (Gangwondo)", "대포동(강원도)": "Daepo-dong (Gangwondo)", "도문동": "Domun-dong",
    "설악동": "Seorak-dong", "장사동(강원도)": "Jangsa-dong (Gangwondo)", "성내동(삼척)": "Seongnae-dong (Samcheok)",
    "성북동(강원도)": "Seongbuk-dong (Gangwondo)", "읍상동": "Eupsang-dong", "읍중동": "Eupjung-dong",
    "당저동": "Dangjeo-dong", "교동(삼척)": "Gyo-dong (Samcheok)", "갈천동": "Galcheon-dong",
    "증산동(강원도)": "Jeungsan-dong (Gangwondo)", "우지동": "Uji-dong", "마달동": "Madal-dong",
    "자원동": "Jawon-dong", "평전동": "Pyeongjeon-dong", "등봉동": "Deungbong-dong", "도경동": "Dogyeong-dong",
    "마평동(강원도)": "Mapyeong-dong (Gangwondo)", "오사동": "Osa-dong", "건지동": "Geonji-dong",
    "원당동(강원도)": "Wondang-dong (Gangwondo)", "성남동(삼척)": "Seongnam-dong (Samcheok)",
    "남양동": "Namyang-dong", "사직동(강원도)": "Sajik-dong (Gangwondo)", "오분동": "Obun-dong",
    "적노동": "Jeongno-dong", "조비동": "Jobi-dong", "정상동": "Jeongsang-dong", "정하동": "Jeongha-dong",
    "근산동": "Geunsan-dong", "도계읍": "Dogye-eup", "원덕읍": "Wondeok-eup", "근덕면": "Geundeok-myeon",
    "하장면": "Hajang-myeon", "노곡면": "Nogok-myeon", "미로면": "Miro-myeon", "가곡면": "Gagok-myeon",
    "신기면": "Singi-myeon", "홍천읍": "Hongcheon-eup", "화촌면": "Hwachon-myeon", "두촌면": "Duchon-myeon",
    "내촌면(강원도)": "Naechon-myeon (Gangwondo)", "서석면": "Seoseok-myeon", "영귀미면": "Yeonggwimi-myeon",
    "남면(홍천)": "Nam-myeon (Hongcheon)", "서면(홍천)": "Seo-myeon (Hongcheon)", "북방면": "Bukbang-myeon",
    "내면": "Nae-myeon", "횡성읍": "Hoengseong-eup", "우천면": "Ucheon-myeon", "안흥면": "Anheung-myeon",
    "둔내면": "Dunnae-myeon", "갑천면": "Gapcheon-myeon", "청일면": "Cheongil-myeon", "공근면": "Gonggeun-myeon",
    "서원면": "Seowon-myeon", "강림면": "Gangnim-myeon", "영월읍": "Yeongwol-eup", "상동읍": "Sangdong-eup",
    "산솔면": "Sansol-myeon", "김삿갓면": "Gimsatgat-myeon", "북면(영월)": "Buk-myeon (Yeongwol)",
    "남면(영월)": "Nam-myeon (Yeongwol)", "한반도면": "Hanbando-myeon", "주천면": "Jucheon-myeon",
    "무릉도원면": "Mureungdowon-myeon", "평창읍": "Pyeongchang-eup", "미탄면": "Mitan-myeon",
    "방림면": "Bangnim-myeon", "대화면": "Daehwa-myeon", "봉평면": "Bongpyeong-myeon",
    "용평면": "Yongpyeong-myeon", "진부면": "Jinbu-myeon", "대관령면": "Daegwallyeong-myeon",
    "정선읍": "Jeongseon-eup", "고한읍": "Gohan-eup", "사북읍": "Sabuk-eup", "신동읍": "Sindong-eup",
    "남면(정선)": "Nam-myeon (Jeongseon)", "북평면": "Bukpyeong-myeon", "임계면": "Imgye-myeon",
    "화암면": "Hwaam-myeon", "여량면": "Yeoryang-myeon", "철원읍": "Cheorwon-eup", "김화읍": "Gimhwa-eup",
    "갈말읍": "Galmal-eup", "동송읍": "Dongsong-eup", "서면(철원)": "Seo-myeon (Cheorwon)",
    "근남면": "Geunnam-myeon", "근북면": "Geunbuk-myeon", "근동면": "Geundong-myeon", "원동면": "Wondong-myeon",
    "원남면": "Wonnam-myeon", "임남면": "Imnam-myeon", "화천읍": "Hwacheon-eup", "간동면": "Gandong-myeon",
    "하남면": "Hanam-myeon", "상서면": "Sangseo-myeon", "사내면": "Sanae-myeon", "양구읍": "Yanggu-eup",
    "국토정중앙면": "Guktojeongjungang-myeon", "동면(양구)": "Dong-myeon (Yanggu)", "방산면": "Bangsan-myeon",
    "해안면": "Haean-myeon", "인제읍": "Inje-eup", "남면(인제)": "Nam-myeon (Inje)",
    "북면(인제)": "Buk-myeon (Inje)", "기린면": "Girin-myeon", "서화면": "Seohwa-myeon", "상남면": "Sangnam-myeon",
    "간성읍": "Ganseong-eup", "거진읍": "Geojin-eup", "현내면": "Hyeonnae-myeon", "죽왕면": "Jugwang-myeon",
    "토성면": "Toseong-myeon", "수동면(강원도)": "Sudong-myeon (Gangwondo)", "양양읍": "Yangyang-eup",
    "서면(양양)": "Seo-myeon (Yangyang)", "손양면": "Sonyang-myeon", "현북면": "Hyeonbuk-myeon",
    "현남면": "Hyeonnam-myeon", "강현면": "Ganghyeon-myeon",
   
    // ── 경기도 법정동 (2026-08-29, scripts/add-city-dongs.mjs) ──
    "신흥동(성남)": "Sinheung-dong (Seongnam)", "태평동(경기도)": "Taepyeong-dong (Gyeonggido)",
    "수진동": "Sujin-dong", "단대동": "Dandae-dong", "산성동(경기도)": "Sanseong-dong (Gyeonggido)",
    "양지동": "Yangji-dong", "복정동": "Bokjeong-dong", "창곡동": "Changgok-dong",
    "신촌동(성남)": "Sinchon-dong (Seongnam)", "오야동": "Oya-dong", "심곡동(성남)": "Simgok-dong (Seongnam)",
    "고등동(성남)": "Godeung-dong (Seongnam)", "상적동": "Sangjeok-dong", "둔전동": "Dunjeon-dong",
    "시흥동(경기도)": "Siheung-dong (Gyeonggido)", "금토동": "Geumto-dong", "사송동": "Sasong-dong",
    "성남동(성남)": "Seongnam-dong (Seongnam)", "금광동": "Geumgwang-dong",
    "은행동(성남)": "Eunhaeng-dong (Seongnam)", "상대원동": "Sangdaewon-dong", "여수동": "Yeosu-dong",
    "도촌동": "Dochon-dong", "갈현동(성남)": "Galhyeon-dong (Seongnam)", "하대원동": "Hadaewon-dong",
    "중앙동(성남)": "Jungang-dong (Seongnam)", "분당동": "Bundang-dong", "수내동": "Sunae-dong",
    "정자동(성남)": "Jeongja-dong (Seongnam)", "율동": "Yul-dong", "서현동": "Seohyeon-dong", "이매동": "Imae-dong",
    "야탑동": "Yatap-dong", "판교동": "Pangyo-dong", "삼평동": "Sampyeong-dong", "백현동": "Baekhyeon-dong",
    "금곡동(성남)": "Geumgok-dong (Seongnam)", "궁내동": "Gungnae-dong", "동원동": "Dongwon-dong",
    "구미동": "Gumi-dong", "운중동": "Unjung-dong", "대장동(성남)": "Daejang-dong (Seongnam)",
    "석운동": "Seogun-dong", "하산운동": "Hasanun-dong", "안양동": "Anyang-dong", "석수동": "Seoksu-dong",
    "박달동": "Bakdal-dong", "비산동(경기도)": "Bisan-dong (Gyeonggido)", "관양동": "Gwanyang-dong",
    "평촌동": "Pyeongchon-dong", "호계동(경기도)": "Hogye-dong (Gyeonggido)", "원미동": "Wonmi-dong",
    "심곡동(부천)": "Simgok-dong (Bucheon)", "춘의동": "Chunui-dong", "도당동": "Dodang-dong",
    "약대동": "Yakdae-dong", "소사동(부천)": "Sosa-dong (Bucheon)", "역곡동": "Yeokgok-dong",
    "중동(부천)": "Jung-dong (Bucheon)", "상동(부천)": "Sang-dong (Bucheon)", "소사본동": "Sosabon-dong",
    "심곡본동": "Simgokbon-dong", "범박동": "Beombak-dong", "괴안동": "Goean-dong",
    "송내동(부천)": "Songnae-dong (Bucheon)", "옥길동(부천)": "Okgil-dong (Bucheon)",
    "계수동(부천)": "Gyesu-dong (Bucheon)", "오정동(경기도)": "Ojeong-dong (Gyeonggido)", "여월동": "Yeowol-dong",
    "작동": "Jak-dong", "원종동": "Wonjong-dong", "고강동": "Gogang-dong", "대장동(부천)": "Daejang-dong (Bucheon)",
    "삼정동": "Samjeong-dong", "내동(경기도)": "Nae-dong (Gyeonggido)", "광명동": "Gwangmyeong-dong",
    "철산동": "Cheolsan-dong", "하안동": "Haan-dong", "소하동": "Soha-dong", "노온사동": "Noonsa-dong",
    "일직동": "Iljik-dong", "가학동": "Gahak-dong", "옥길동(광명)": "Okgil-dong (Gwangmyeong)",
    "서정동": "Seojeong-dong", "장당동": "Jangdang-dong", "모곡동": "Mogok-dong", "칠괴동": "Chilgoe-dong",
    "칠원동": "Chirwon-dong", "도일동": "Doil-dong", "가재동": "Gajae-dong",
    "장안동(평택)": "Jangan-dong (Pyeongtaek)", "이충동": "Ichung-dong", "지산동(경기도)": "Jisan-dong (Gyeonggido)",
    "독곡동": "Dokgok-dong", "신장동(평택)": "Sinjang-dong (Pyeongtaek)", "평택동": "Pyeongtaek-dong",
    "통복동": "Tongbok-dong", "군문동": "Gunmun-dong", "유천동(경기도)": "Yucheon-dong (Gyeonggido)",
    "합정동(경기도)": "Hapjeong-dong (Gyeonggido)", "비전동": "Bijeon-dong", "동삭동": "Dongsak-dong",
    "세교동(평택)": "Segyo-dong (Pyeongtaek)", "지제동": "Jije-dong", "신대동(경기도)": "Sindae-dong (Gyeonggido)",
    "소사동(평택)": "Sosa-dong (Pyeongtaek)", "용이동": "Yongi-dong", "월곡동(경기도)": "Wolgok-dong (Gyeonggido)",
    "청룡동(경기도)": "Cheongnyong-dong (Gyeonggido)", "죽백동": "Jukbaek-dong",
    "고덕동(경기도)": "Godeok-dong (Gyeonggido)", "팽성읍": "Paengseong-eup", "안중읍": "Anjung-eup",
    "포승읍": "Poseung-eup", "청북읍": "Cheongbuk-eup", "진위면": "Jinwi-myeon", "서탄면": "Seotan-myeon",
    "고덕면": "Godeok-myeon", "오성면": "Oseong-myeon", "현덕면": "Hyeondeok-myeon",
    "송내동(동두천)": "Songnae-dong (Dongducheon)", "지행동": "Jihaeng-dong", "생연동": "Saengyeon-dong",
    "광암동(동두천)": "Gwangam-dong (Dongducheon)", "걸산동": "Geolsan-dong", "보산동": "Bosan-dong",
    "동두천동": "Dongducheon-dong", "안흥동(동두천)": "Anheung-dong (Dongducheon)", "상봉암동": "Sangbongam-dong",
    "하봉암동": "Habongam-dong", "탑동동": "Tapdong-dong", "상패동": "Sangpae-dong", "일동": "Il-dong",
    "이동(안산)": "I-dong (Ansan)", "사동(경기도)": "Sa-dong (Gyeonggido)", "본오동": "Bono-dong",
    "팔곡이동": "Palgogi-dong", "양상동": "Yangsang-dong", "부곡동(안산)": "Bugok-dong (Ansan)",
    "성포동": "Seongpo-dong", "월피동": "Wolpi-dong", "팔곡일동": "Palgogil-dong", "건건동": "Geongeon-dong",
    "사사동": "Sasa-dong", "수암동": "Suam-dong", "장상동": "Jangsang-dong", "장하동": "Jangha-dong",
    "고잔동(경기도)": "Gojan-dong (Gyeonggido)", "와동(경기도)": "Wa-dong (Gyeonggido)",
    "신길동(경기도)": "Singil-dong (Gyeonggido)", "성곡동": "Seonggok-dong", "원시동": "Wonsi-dong",
    "목내동": "Mongnae-dong", "초지동": "Choji-dong", "원곡동": "Wongok-dong", "선부동": "Seonbu-dong",
    "대부동동": "Daebudong-dong", "대부북동": "Daebubuk-dong", "대부남동": "Daebunam-dong", "선감동": "Seongam-dong",
    "풍도동": "Pungdo-dong", "화정동(안산)": "Hwajeong-dong (Ansan)", "주교동(경기도)": "Jugyo-dong (Gyeonggido)",
    "원당동(경기도)": "Wondang-dong (Gyeonggido)", "신원동(경기도)": "Sinwon-dong (Gyeonggido)",
    "원흥동": "Wonheung-dong", "도내동": "Donae-dong", "성사동": "Seongsa-dong", "북한동": "Bukhan-dong",
    "효자동(경기도)": "Hyoja-dong (Gyeonggido)", "지축동": "Jichuk-dong", "오금동(고양)": "Ogeum-dong (Goyang)",
    "삼송동": "Samsong-dong", "동산동(경기도)": "Dongsan-dong (Gyeonggido)",
    "용두동(경기도)": "Yongdu-dong (Gyeonggido)", "벽제동": "Byeokje-dong", "선유동": "Seonyu-dong",
    "고양동": "Goyang-dong", "대자동": "Daeja-dong", "관산동": "Gwansan-dong", "내유동": "Naeyu-dong",
    "토당동": "Todang-dong", "내곡동(경기도)": "Naegok-dong (Gyeonggido)", "대장동(고양)": "Daejang-dong (Goyang)",
    "화정동(고양)": "Hwajeong-dong (Goyang)", "강매동": "Gangmae-dong", "행주내동": "Haengjunae-dong",
    "행주외동": "Haengjuoe-dong", "신평동(경기도)": "Sinpyeong-dong (Gyeonggido)", "행신동": "Haengsin-dong",
    "화전동(경기도)": "Hwajeon-dong (Gyeonggido)", "현천동": "Hyeoncheon-dong", "덕은동": "Deogeun-dong",
    "향동동": "Hyangdong-dong", "식사동": "Siksa-dong", "중산동(경기도)": "Jungsan-dong (Gyeonggido)",
    "정발산동": "Jeongbalsan-dong", "장항동": "Janghang-dong", "마두동": "Madu-dong",
    "백석동(경기도)": "Baekseok-dong (Gyeonggido)", "풍동": "Pung-dong", "산황동": "Sanhwang-dong",
    "사리현동": "Sarihyeon-dong", "지영동": "Jiyeong-dong", "설문동": "Seolmun-dong", "문봉동": "Munbong-dong",
    "성석동": "Seongseok-dong", "일산동(경기도)": "Ilsan-dong (Gyeonggido)", "주엽동": "Juyeop-dong",
    "탄현동": "Tanhyeon-dong", "대화동(경기도)": "Daehwa-dong (Gyeonggido)", "덕이동": "Deogi-dong",
    "가좌동(경기도)": "Gajwa-dong (Gyeonggido)", "구산동(경기도)": "Gusan-dong (Gyeonggido)",
    "법곳동": "Beopgot-dong", "관문동": "Gwanmun-dong", "문원동": "Munwon-dong",
    "갈현동(과천)": "Galhyeon-dong (Gwacheon)", "막계동": "Makgye-dong", "과천동": "Gwacheon-dong",
    "주암동": "Juam-dong", "중앙동(과천)": "Jungang-dong (Gwacheon)", "원문동": "Wonmun-dong",
    "별양동": "Byeoryang-dong", "부림동": "Burim-dong", "갈매동": "Galmae-dong", "사노동": "Sano-dong",
    "인창동": "Inchang-dong", "교문동": "Gyomun-dong", "수택동": "Sutaek-dong", "아천동": "Acheon-dong",
    "토평동(경기도)": "Topyeong-dong (Gyeonggido)", "호평동": "Hopyeong-dong", "평내동": "Pyeongnae-dong",
    "금곡동(남양주)": "Geumgok-dong (Namyangju)", "일패동": "Ilpae-dong", "이패동": "Ipae-dong",
    "삼패동": "Sampae-dong", "수석동": "Suseok-dong", "지금동": "Jigeum-dong", "도농동": "Donong-dong",
    "별내동": "Byeollae-dong", "다산동": "Dasan-dong", "와부읍": "Wabu-eup", "진접읍": "Jinjeop-eup",
    "화도읍": "Hwado-eup", "진건읍": "Jingeon-eup", "오남읍": "Onam-eup", "퇴계원읍": "Toegyewon-eup",
    "별내면": "Byeollae-myeon", "수동면": "Sudong-myeon", "조안면": "Joan-myeon",
    "오산동(경기도)": "Osan-dong (Gyeonggido)", "부산동": "Busan-dong", "원동(경기도)": "Won-dong (Gyeonggido)",
    "궐동": "Gwol-dong", "청학동(경기도)": "Cheonghak-dong (Gyeonggido)",
    "가장동(경기도)": "Gajang-dong (Gyeonggido)", "금암동": "Geumam-dong", "수청동": "Sucheong-dong",
    "은계동": "Eungye-dong", "내삼미동": "Naesammi-dong", "외삼미동": "Oesammi-dong", "양산동": "Yangsan-dong",
    "세교동(오산)": "Segyo-dong (Osan)", "지곶동": "Jigot-dong", "서랑동": "Seorang-dong",
    "서동(경기도)": "Seo-dong (Gyeonggido)", "벌음동": "Beoreum-dong", "두곡동": "Dugok-dong",
    "탑동(오산)": "Tap-dong (Osan)", "누읍동": "Nueup-dong", "가수동": "Gasu-dong", "고현동": "Gohyeon-dong",
    "청호동": "Cheongho-dong", "갈곶동": "Galgot-dong", "대야동": "Daeya-dong",
    "신천동(경기도)": "Sincheon-dong (Gyeonggido)", "방산동(경기도)": "Bangsan-dong (Gyeonggido)", "포동": "Po-dong",
    "미산동": "Misan-dong", "은행동(시흥)": "Eunhaeng-dong (Siheung)", "안현동": "Anhyeon-dong",
    "매화동": "Maehwa-dong", "도창동": "Dochang-dong", "금이동": "Geumi-dong", "과림동": "Gwarim-dong",
    "계수동(시흥)": "Gyesu-dong (Siheung)", "화정동(시흥)": "Hwajeong-dong (Siheung)", "능곡동": "Neunggok-dong",
    "하중동(경기도)": "Hajung-dong (Gyeonggido)", "하상동": "Hasang-dong", "광석동": "Gwangseok-dong",
    "물왕동": "Murwang-dong", "산현동": "Sanhyeon-dong", "조남동": "Jonam-dong", "논곡동": "Nongok-dong",
    "목감동": "Mokgam-dong", "거모동": "Geomo-dong", "군자동(경기도)": "Gunja-dong (Gyeonggido)",
    "장현동(경기도)": "Janghyeon-dong (Gyeonggido)", "장곡동": "Janggok-dong", "월곶동": "Wolgot-dong",
    "정왕동": "Jeongwang-dong", "죽율동": "Jugyul-dong", "무지내동": "Mujinae-dong", "배곧동": "Baegot-dong",
    "당동": "Dang-dong", "당정동(군포)": "Dangjeong-dong (Gunpo)", "부곡동(군포)": "Bugok-dong (Gunpo)",
    "산본동": "Sanbon-dong", "금정동": "Geumjeong-dong", "둔대동": "Dundae-dong", "속달동": "Sokdal-dong",
    "대야미동": "Daeyami-dong", "도마교동": "Domagyo-dong", "고천동": "Gocheon-dong", "이동(의왕)": "I-dong (Uiwang)",
    "삼동(의왕)": "Sam-dong (Uiwang)", "왕곡동": "Wanggok-dong", "오전동": "Ojeon-dong", "학의동": "Hagui-dong",
    "내손동": "Naeson-dong", "청계동(의왕)": "Cheonggye-dong (Uiwang)", "포일동": "Poil-dong",
    "월암동(경기도)": "Woram-dong (Gyeonggido)", "초평동": "Chopyeong-dong", "천현동": "Cheonhyeon-dong",
    "하산곡동": "Hasangok-dong", "창우동": "Changu-dong", "배알미동": "Baealmi-dong", "상산곡동": "Sangsangok-dong",
    "신장동(하남)": "Sinjang-dong (Hanam)", "당정동(하남)": "Dangjeong-dong (Hanam)", "덕풍동": "Deokpung-dong",
    "망월동(경기도)": "Mangwol-dong (Gyeonggido)", "풍산동": "Pungsan-dong", "미사동": "Misa-dong",
    "선동(경기도)": "Seon-dong (Gyeonggido)", "감북동": "Gambuk-dong", "감일동": "Gamil-dong", "감이동": "Gami-dong",
    "학암동": "Hagam-dong", "교산동": "Gyosan-dong", "춘궁동": "Chungung-dong", "하사창동": "Hasachang-dong",
    "상사창동": "Sangsachang-dong", "항동(경기도)": "Hang-dong (Gyeonggido)", "초일동": "Choil-dong",
    "초이동": "Choi-dong", "광암동(하남)": "Gwangam-dong (Hanam)", "김량장동": "Gimnyangjang-dong",
    "역북동": "Yeokbuk-dong", "삼가동": "Samga-dong", "남동(경기도)": "Nam-dong (Gyeonggido)",
    "유방동": "Yubang-dong", "고림동": "Gorim-dong", "마평동": "Mapyeong-dong", "운학동": "Unhak-dong",
    "호동(경기도)": "Ho-dong (Gyeonggido)", "해곡동": "Haegok-dong", "포곡읍": "Pogok-eup", "모현읍": "Mohyeon-eup",
    "이동읍": "Idong-eup", "남사읍": "Namsa-eup", "양지읍": "Yangji-eup", "원삼면": "Wonsam-myeon",
    "백암면": "Baegam-myeon", "신갈동": "Singal-dong", "구갈동": "Gugal-dong", "상갈동": "Sanggal-dong",
    "하갈동": "Hagal-dong", "보라동": "Bora-dong", "지곡동": "Jigok-dong", "공세동": "Gongse-dong",
    "고매동": "Gomae-dong", "농서동": "Nongseo-dong", "서천동": "Seocheon-dong", "영덕동": "Yeongdeok-dong",
    "언남동": "Eonnam-dong", "마북동": "Mabuk-dong", "청덕동": "Cheongdeok-dong", "동백동": "Dongbaek-dong",
    "중동(용인)": "Jung-dong (Yongin)", "상하동": "Sangha-dong", "보정동": "Bojeong-dong",
    "풍덕천동": "Pungdeokcheon-dong", "죽전동(경기도)": "Jukjeon-dong (Gyeonggido)",
    "동천동(경기도)": "Dongcheon-dong (Gyeonggido)", "신봉동(경기도)": "Sinbong-dong (Gyeonggido)",
    "성복동": "Seongbok-dong", "상현동": "Sanghyeon-dong", "금촌동": "Geumchon-dong", "아동동": "Adong-dong",
    "야동동": "Yadong-dong", "검산동": "Geomsan-dong", "맥금동": "Maekgeum-dong", "교하동": "Gyoha-dong",
    "야당동": "Yadang-dong", "다율동": "Dayul-dong", "오도동": "Odo-dong", "상지석동": "Sangjiseok-dong",
    "산남동": "Sannam-dong", "동패동": "Dongpae-dong", "당하동(경기도)": "Dangha-dong (Gyeonggido)",
    "문발동": "Munbal-dong", "송촌동(경기도)": "Songchon-dong (Gyeonggido)", "목동동": "Mokdong-dong",
    "하지석동": "Hajiseok-dong", "서패동": "Seopae-dong", "신촌동(파주)": "Sinchon-dong (Paju)",
    "연다산동": "Yeondasan-dong", "와동동": "Wadong-dong", "금릉동": "Geumneung-dong", "문산읍": "Munsan-eup",
    "파주읍": "Paju-eup", "법원읍": "Beobwon-eup", "조리읍": "Jori-eup", "월롱면": "Wollong-myeon",
    "탄현면": "Tanhyeon-myeon", "광탄면": "Gwangtan-myeon", "파평면": "Papyeong-myeon",
    "적성면": "Jeokseong-myeon", "군내면(파주)": "Gunnae-myeon (Paju)", "장단면": "Jangdan-myeon",
    "진동면": "Jindong-myeon", "진서면": "Jinseo-myeon", "창전동(이천)": "Changjeon-dong (Icheon)",
    "관고동": "Gwango-dong", "중리동(이천)": "Jungni-dong (Icheon)", "증일동": "Jeungil-dong",
    "율현동(경기도)": "Yulhyeon-dong (Gyeonggido)", "진리동": "Jilli-dong", "안흥동(이천)": "Anheung-dong (Icheon)",
    "갈산동(경기도)": "Galsan-dong (Gyeonggido)", "증포동": "Jeungpo-dong",
    "송정동(이천)": "Songjeong-dong (Icheon)", "사음동": "Saeum-dong", "단월동": "Danwol-dong",
    "대포동(경기도)": "Daepo-dong (Gyeonggido)", "고담동": "Godam-dong",
    "장록동(경기도)": "Jangnok-dong (Gyeonggido)", "장호원읍": "Janghowon-eup", "부발읍": "Bubal-eup",
    "신둔면": "Sindun-myeon", "백사면": "Baeksa-myeon", "호법면": "Hobeop-myeon", "마장면": "Majang-myeon",
    "대월면": "Daewol-myeon", "모가면": "Moga-myeon", "설성면": "Seolseong-myeon", "율면": "Yul-myeon",
    "봉산동(경기도)": "Bongsan-dong (Gyeonggido)", "숭인동(경기도)": "Sungin-dong (Gyeonggido)",
    "영동(안성)": "Yeong-dong (Anseong)", "봉남동": "Bongnam-dong", "구포동(경기도)": "Gupo-dong (Gyeonggido)",
    "동본동": "Dongbon-dong", "명륜동(경기도)": "Myeongnyun-dong (Gyeonggido)",
    "옥천동(경기도)": "Okcheon-dong (Gyeonggido)", "낙원동(경기도)": "Nagwon-dong (Gyeonggido)",
    "창전동(안성)": "Changjeon-dong (Anseong)", "성남동(안성)": "Seongnam-dong (Anseong)",
    "신흥동(안성)": "Sinheung-dong (Anseong)", "인지동": "Inji-dong", "금산동": "Geumsan-dong",
    "연지동(경기도)": "Yeonji-dong (Gyeonggido)", "대천동(경기도)": "Daecheon-dong (Gyeonggido)",
    "서인동": "Seoin-dong", "석정동(경기도)": "Seokjeong-dong (Gyeonggido)", "아양동": "Ayang-dong",
    "금석동": "Geumseok-dong", "계동(경기도)": "Gye-dong (Gyeonggido)", "옥산동": "Oksan-dong",
    "사곡동": "Sagok-dong", "도기동": "Dogi-dong", "당왕동": "Dangwang-dong", "가사동": "Gasa-dong",
    "가현동": "Gahyeon-dong", "신건지동": "Singeonji-dong", "신소현동": "Sinsohyeon-dong",
    "신모산동": "Sinmosan-dong", "현수동": "Hyeonsu-dong", "발화동": "Balhwa-dong",
    "중리동(안성)": "Jungni-dong (Anseong)", "공도읍": "Gongdo-eup", "보개면": "Bogae-myeon",
    "금광면": "Geumgwang-myeon", "서운면": "Seoun-myeon", "미양면": "Miyang-myeon", "대덕면": "Daedeok-myeon",
    "양성면": "Yangseong-myeon", "원곡면": "Wongok-myeon", "일죽면": "Iljuk-myeon", "죽산면": "Juksan-myeon",
    "삼죽면": "Samjuk-myeon", "고삼면": "Gosam-myeon", "북변동": "Bukbyeon-dong", "걸포동": "Geolpo-dong",
    "운양동": "Unyang-dong", "장기동(경기도)": "Janggi-dong (Gyeonggido)", "감정동": "Gamjeong-dong",
    "사우동": "Sau-dong", "풍무동": "Pungmu-dong", "마산동(경기도)": "Masan-dong (Gyeonggido)",
    "구래동": "Gurae-dong", "통진읍": "Tongjin-eup", "고촌읍": "Gochon-eup", "양촌읍": "Yangchon-eup",
    "대곶면": "Daegot-myeon", "월곶면": "Wolgot-myeon", "하성면": "Haseong-myeon", "새솔동": "Saesol-dong",
    "우정읍": "Ujeong-eup", "향남읍": "Hyangnam-eup", "남양읍": "Namyang-eup", "마도면": "Mado-myeon",
    "송산면": "Songsan-myeon", "서신면": "Seosin-myeon", "팔탄면": "Paltan-myeon", "장안면": "Jangan-myeon",
    "양감면": "Yanggam-myeon", "배양동": "Baeyang-dong", "기안동": "Gian-dong", "봉담읍": "Bongdam-eup",
    "매송면": "Maesong-myeon", "비봉면": "Bibong-myeon", "정남면": "Jeongnam-myeon", "진안동": "Jinan-dong",
    "병점동": "Byeongjeom-dong", "능동(화성)": "Neung-dong (Hwaseong)", "기산동": "Gisan-dong",
    "반월동": "Banwol-dong", "반정동": "Banjeong-dong", "황계동": "Hwanggye-dong",
    "송산동(경기도)": "Songsan-dong (Gyeonggido)", "안녕동": "Annyeong-dong",
    "반송동(경기도)": "Bansong-dong (Gyeonggido)", "석우동": "Seogu-dong",
    "청계동(화성)": "Cheonggye-dong (Hwaseong)", "영천동(경기도)": "Yeongcheon-dong (Gyeonggido)",
    "중동(화성)": "Jung-dong (Hwaseong)", "신동(화성)": "Sin-dong (Hwaseong)", "목동(화성)": "Mok-dong (Hwaseong)",
    "산척동": "Sancheok-dong", "장지동(화성)": "Jangji-dong (Hwaseong)", "송동": "Song-dong",
    "방교동": "Banggyo-dong", "금곡동(화성)": "Geumgok-dong (Hwaseong)", "여울동": "Yeoul-dong",
    "경안동": "Gyeongan-dong", "쌍령동": "Ssangnyeong-dong", "송정동(광주)": "Songjeong-dong (Gwangju)",
    "회덕동": "Hoedeok-dong", "탄벌동": "Tanbeol-dong", "목현동": "Mokhyeon-dong",
    "삼동(광주)": "Sam-dong (Gwangju)", "중대동(경기도)": "Jungdae-dong (Gyeonggido)",
    "직동(경기도)": "Jik-dong (Gyeonggido)", "태전동(경기도)": "Taejeon-dong (Gyeonggido)",
    "장지동(광주)": "Jangji-dong (Gwangju)", "역동": "Yeok-dong", "목동(광주)": "Mok-dong (Gwangju)",
    "고산동(광주)": "Gosan-dong (Gwangju)", "신현동(경기도)": "Sinhyeon-dong (Gyeonggido)",
    "능평동": "Neungpyeong-dong", "문형동": "Munhyeong-dong", "추자동": "Chuja-dong", "매산동": "Maesan-dong",
    "양벌동": "Yangbeol-dong", "초월읍": "Chowol-eup", "곤지암읍": "Gonjiam-eup", "도척면": "Docheok-myeon",
    "퇴촌면": "Toechon-myeon", "남종면": "Namjong-myeon", "남한산성면": "Namhansanseong-myeon",
    "유양동": "Yuyang-dong", "어둔동": "Eodun-dong", "남방동": "Nambang-dong",
    "마전동(경기도)": "Majeon-dong (Gyeonggido)", "산북동": "Sanbuk-dong", "광사동": "Gwangsa-dong",
    "만송동": "Mansong-dong", "삼숭동": "Samsung-dong", "고읍동": "Goeup-dong", "덕정동": "Deokjeong-dong",
    "봉양동": "Bongyang-dong", "회암동": "Hoeam-dong", "율정동": "Yuljeong-dong", "옥정동": "Okjeong-dong",
    "고암동": "Goam-dong", "덕계동": "Deokgye-dong", "회정동": "Hoejeong-dong", "백석읍": "Baekseok-eup",
    "은현면": "Eunhyeon-myeon", "남면": "Nam-myeon", "광적면": "Gwangjeok-myeon", "장흥면": "Jangheung-myeon",
    "신읍동": "Sineup-dong", "어룡동": "Eoryong-dong", "자작동": "Jajak-dong", "선단동": "Seondan-dong",
    "설운동": "Seorun-dong", "동교동(경기도)": "Donggyo-dong (Gyeonggido)", "소흘읍": "Soheul-eup",
    "군내면(포천)": "Gunnae-myeon (Pocheon)", "내촌면": "Naechon-myeon", "가산면": "Gasan-myeon",
    "신북면": "Sinbuk-myeon", "창수면": "Changsu-myeon", "영중면": "Yeongjung-myeon", "일동면": "Ildong-myeon",
    "이동면": "Idong-myeon", "영북면": "Yeongbuk-myeon", "관인면": "Gwanin-myeon", "화현면": "Hwahyeon-myeon",
    "상동(여주)": "Sang-dong (Yeoju)", "홍문동": "Hongmun-dong", "창동(경기도)": "Chang-dong (Gyeonggido)",
    "우만동(여주)": "Uman-dong (Yeoju)", "단현동": "Danhyeon-dong", "신진동": "Sinjin-dong",
    "하동(여주)": "Ha-dong (Yeoju)", "교동(여주)": "Gyo-dong (Yeoju)", "월송동": "Wolsong-dong",
    "가업동": "Gaeop-dong", "연라동": "Yeolla-dong", "상거동": "Sanggeo-dong", "하거동": "Hageo-dong",
    "삼교동": "Samgyo-dong", "점봉동": "Jeombong-dong", "능현동": "Neunghyeon-dong", "멱곡동": "Myeokgok-dong",
    "연양동": "Yeonyang-dong", "매룡동": "Maeryong-dong", "천송동": "Cheonsong-dong", "오학동": "Ohak-dong",
    "현암동": "Hyeonam-dong", "오금동(여주)": "Ogeum-dong (Yeoju)", "가남읍": "Ganam-eup",
    "점동면": "Jeomdong-myeon", "흥천면": "Heungcheon-myeon", "금사면": "Geumsa-myeon",
    "세종대왕면": "Sejongdaewang-myeon", "북내면": "Bungnae-myeon", "강천면": "Gangcheon-myeon",
    "산북면": "Sanbuk-myeon", "연천읍": "Yeoncheon-eup", "전곡읍": "Jeongok-eup", "군남면": "Gunnam-myeon",
    "청산면": "Cheongsan-myeon", "백학면": "Baekhak-myeon", "미산면": "Misan-myeon", "왕징면": "Wangjing-myeon",
    "신서면": "Sinseo-myeon", "중면": "Jung-myeon", "장남면": "Jangnam-myeon", "가평읍": "Gapyeong-eup",
    "설악면": "Seorak-myeon", "청평면": "Cheongpyeong-myeon", "상면": "Sang-myeon", "조종면": "Jojong-myeon",
    "북면": "Buk-myeon", "양평읍": "Yangpyeong-eup", "강상면": "Gangsang-myeon", "강하면": "Gangha-myeon",
    "양서면": "Yangseo-myeon", "옥천면": "Okcheon-myeon", "서종면": "Seojong-myeon", "단월면": "Danwol-myeon",
    "청운면": "Cheongun-myeon", "양동면": "Yangdong-myeon", "지평면": "Jipyeong-myeon", "용문면": "Yongmun-myeon",
    "개군면": "Gaegun-myeon",
   
    // ── 세종특별자치시 법정동 (2026-08-28, scripts/add-city-dongs.mjs) ──
    "반곡동": "Bangok-dong", "소담동": "Sodam-dong", "보람동": "Boram-dong", "대평동": "Daepyeong-dong",
    "가람동": "Garam-dong", "한솔동": "Hansol-dong", "새롬동": "Saerom-dong", "다정동": "Dajeong-dong",
    "어진동": "Eojin-dong", "종촌동": "Jongchon-dong", "아름동": "Areum-dong", "도담동": "Dodam-dong",
    "산울동": "Sanul-dong", "해밀동": "Haemil-dong", "합강동": "Hapgang-dong", "집현동": "Jiphyeon-dong",
    "세종동": "Sejong-dong", "누리동": "Nuri-dong", "한별동": "Hanbyeol-dong", "다솜동": "Dasom-dong",
    "용호동(세종)": "Yongho-dong (Sejong)", "조치원읍": "Jochiwon-eup", "연기면": "Yeongi-myeon",
    "부강면": "Bugang-myeon", "장군면": "Janggun-myeon", "전동면": "Jeondong-myeon", "소정면": "Sojeong-myeon",
   
    // ── 광주광역시 법정동 (2026-08-24, scripts/add-city-dongs.mjs) ──
    "대인동": "Daein-dong", "금남로5가": "Geumnamno 5-ga", "충장로5가": "Chungjangno 5-ga", "수기동": "Sugi-dong",
    "대의동": "Daeui-dong", "궁동(광주)": "Gung-dong (Gwangju)", "장동(광주)": "Jang-dong (Gwangju)",
    "계림동": "Gyerim-dong", "산수동(동)": "Sansu-dong (Dong)", "남동": "Nam-dong",
    "광산동(동)": "Gwangsan-dong (Dong)", "금동(광주)": "Geum-dong (Gwangju)", "호남동": "Honam-dong",
    "불로동(광주)": "Bullo-dong (Gwangju)", "황금동(광주)": "Hwanggeum-dong (Gwangju)", "서석동": "Seoseok-dong",
    "소태동": "Sotae-dong", "용연동(광주)": "Yongyeon-dong (Gwangju)", "학동": "Hak-dong", "월남동": "Wollam-dong",
    "선교동": "Seongyo-dong", "내남동": "Naenam-dong", "용산동(광주)": "Yongsan-dong (Gwangju)",
    "충장로1가": "Chungjangno 1-ga", "충장로2가": "Chungjangno 2-ga", "충장로3가": "Chungjangno 3-ga",
    "충장로4가": "Chungjangno 4-ga", "금남로1가": "Geumnamno 1-ga", "금남로2가": "Geumnamno 2-ga",
    "금남로3가": "Geumnamno 3-ga", "금남로4가": "Geumnamno 4-ga", "양동(서)": "Yang-dong (Seo)",
    "농성동": "Nongseong-dong", "광천동": "Gwangcheon-dong", "유촌동": "Yuchon-dong", "덕흥동": "Deokheung-dong",
    "쌍촌동": "Ssangchon-dong", "화정동(광주)": "Hwajeong-dong (Gwangju)", "치평동": "Chipyeong-dong",
    "내방동": "Naebang-dong", "서창동(광주)": "Seochang-dong (Gwangju)", "세하동": "Seha-dong",
    "용두동(서)": "Yongdu-dong (Seo)", "풍암동": "Pungam-dong", "벽진동": "Byeokjin-dong",
    "금호동(광주)": "Geumho-dong (Gwangju)", "마륵동": "Mareuk-dong", "매월동": "Maewol-dong",
    "동천동(광주)": "Dongcheon-dong (Gwangju)", "사동(광주)": "Sa-dong (Gwangju)", "구동": "Gu-dong",
    "서동(광주)": "Seo-dong (Gwangju)", "월산동": "Wolsan-dong", "백운동": "Baegun-dong", "주월동": "Juwol-dong",
    "노대동": "Nodae-dong", "진월동": "Jinwol-dong", "덕남동": "Deongnam-dong", "행암동": "Haengam-dong",
    "임암동": "Imam-dong", "송하동": "Songha-dong", "방림동": "Bangnim-dong", "구소동": "Guso-dong",
    "양촌동": "Yangchon-dong", "도금동": "Dogeum-dong", "승촌동": "Seungchon-dong", "지석동": "Jiseok-dong",
    "압촌동": "Apchon-dong", "화장동": "Hwajang-dong", "칠석동": "Chilseok-dong", "석정동": "Seokjeong-dong",
    "신장동": "Sinjang-dong", "양과동": "Yanggwa-dong", "이장동": "Ijang-dong", "대지동": "Daeji-dong",
    "원산동": "Wonsan-dong", "월성동(광주)": "Wolseong-dong (Gwangju)", "중흥동": "Jungheung-dong",
    "누문동": "Numun-dong", "북동": "Buk-dong", "임동": "Im-dong", "용봉동(북)": "Yongbong-dong (Buk)",
    "동림동(북)": "Dongnim-dong (Buk)", "우산동(북)": "Usan-dong (Buk)", "풍향동": "Punghyang-dong",
    "문흥동": "Munheung-dong", "각화동": "Gakhwa-dong", "두암동": "Duam-dong", "오치동": "Ochi-dong",
    "삼각동(광주)": "Samgak-dong (Gwangju)", "매곡동(광주)": "Maegok-dong (Gwangju)", "충효동": "Chunghyo-dong",
    "덕의동": "Deogui-dong", "금곡동(광주)": "Geumgok-dong (Gwangju)", "망월동": "Mangwol-dong",
    "청풍동": "Cheongpung-dong", "화암동(광주)": "Hwaam-dong (Gwangju)", "장등동": "Jangdeung-dong",
    "운정동": "Unjeong-dong", "본촌동": "Bonchon-dong", "일곡동": "Ilgok-dong", "양산동(북)": "Yangsan-dong (Buk)",
    "연제동": "Yeonje-dong", "신용동(광주)": "Sinyong-dong (Gwangju)", "용두동(북)": "Yongdu-dong (Buk)",
    "지야동": "Jiya-dong", "태령동": "Taeryeong-dong", "수곡동": "Sugok-dong", "효령동": "Hyoryeong-dong",
    "용전동(광주)": "Yongjeon-dong (Gwangju)", "용강동(광주)": "Yonggang-dong (Gwangju)",
    "생용동": "Saengyong-dong", "월출동": "Wolchul-dong", "대촌동": "Daechon-dong", "오룡동": "Oryong-dong",
    "도산동": "Dosan-dong", "도호동": "Doho-dong", "신촌동(광주)": "Sinchon-dong (Gwangju)",
    "서봉동": "Seobong-dong", "운수동": "Unsu-dong", "선암동(광주)": "Seonam-dong (Gwangju)",
    "소촌동": "Sochon-dong", "우산동(광산)": "Usan-dong (Gwangsan)", "황룡동": "Hwangnyong-dong",
    "박호동": "Bakho-dong", "비아동": "Bia-dong", "도천동": "Docheon-dong", "수완동": "Suwan-dong",
    "월계동(광주)": "Wolgye-dong (Gwangju)", "쌍암동": "Ssangam-dong", "산월동": "Sanwol-dong",
    "신창동(광주)": "Sinchang-dong (Gwangju)", "신가동": "Singa-dong", "운남동(광주)": "Unnam-dong (Gwangju)",
    "안청동": "Ancheong-dong", "진곡동": "Jingok-dong", "장덕동": "Jangdeok-dong",
    "흑석동(광주)": "Heukseok-dong (Gwangju)", "하남동": "Hanam-dong", "장수동(광주)": "Jangsu-dong (Gwangju)",
    "산정동": "Sanjeong-dong", "월곡동": "Wolgok-dong", "등임동": "Deungim-dong", "산막동": "Sanmak-dong",
    "고룡동": "Goryong-dong", "신룡동": "Sillyong-dong", "두정동": "Dujeong-dong", "임곡동": "Imgok-dong",
    "광산동(광산)": "Gwangsan-dong (Gwangsan)", "오산동": "Osan-dong", "사호동": "Saho-dong", "하산동": "Hasan-dong",
    "유계동": "Yugye-dong", "본덕동": "Bondeok-dong", "용봉동(광산)": "Yongbong-dong (Gwangsan)",
    "요기동": "Yogi-dong", "복룡동": "Bongnyong-dong", "송대동": "Songdae-dong", "옥동(광주)": "Ok-dong (Gwangju)",
    "월전동": "Woljeon-dong", "장록동": "Jangnok-dong", "송촌동(광주)": "Songchon-dong (Gwangju)",
    "지죽동": "Jijuk-dong", "용동(광주)": "Yong-dong (Gwangju)", "용곡동": "Yonggok-dong", "지정동": "Jijeong-dong",
    "명화동": "Myeonghwa-dong", "동산동(광주)": "Dongsan-dong (Gwangju)", "연산동(광주)": "Yeonsan-dong (Gwangju)",
    "도덕동": "Dodeok-dong", "송산동": "Songsan-dong", "지평동": "Jipyeong-dong", "오운동": "Oun-dong",
    "삼거동": "Samgeo-dong", "양동(광산)": "Yang-dong (Gwangsan)", "내산동": "Naesan-dong", "대산동": "Daesan-dong",
    "송학동": "Songhak-dong", "신동(광주)": "Sin-dong (Gwangju)", "삼도동": "Samdo-dong",
    "남산동(광주)": "Namsan-dong (Gwangju)", "송치동": "Songchi-dong", "산수동(광산)": "Sansu-dong (Gwangsan)",
    "선동(광주)": "Seon-dong (Gwangju)", "지산동(광산)": "Jisan-dong (Gwangsan)", "왕동": "Wang-dong",
    "북산동": "Buksan-dong", "명도동": "Myeongdo-dong", "동호동": "Dongho-dong", "덕림동": "Deongnim-dong",
    "양산동(광산)": "Yangsan-dong (Gwangsan)", "동림동(광산)": "Dongnim-dong (Gwangsan)", "오선동": "Oseon-dong",
   
    // ── 대전광역시 법정동 (2026-08-22, scripts/add-city-dongs.mjs) ──
    "원동": "Won-dong", "인동": "In-dong", "효동": "Hyo-dong", "천동": "Cheon-dong", "가오동": "Gao-dong",
    "신흥동": "Sinheung-dong", "삼정동(동)": "Samjeong-dong (Dong)", "용운동": "Yongun-dong",
    "대동(동)": "Dae-dong (Dong)", "자양동(대전)": "Jayang-dong (Daejeon)", "신안동(대전)": "Sinan-dong (Daejeon)",
    "소제동": "Soje-dong", "용전동": "Yongjeon-dong", "성남동(대전)": "Seongnam-dong (Daejeon)",
    "홍도동": "Hongdo-dong", "추동": "Chu-dong", "비룡동": "Biryong-dong", "주산동": "Jusan-dong",
    "용계동(동)": "Yonggye-dong (Dong)", "마산동": "Masan-dong", "효평동": "Hyopyeong-dong", "직동": "Jik-dong",
    "세천동": "Secheon-dong", "신상동": "Sinsang-dong", "신하동": "Sinha-dong", "신촌동": "Sinchon-dong",
    "사성동": "Saseong-dong", "내탑동": "Naetap-dong", "오동(동)": "O-dong (Dong)", "주촌동": "Juchon-dong",
    "낭월동": "Nangwol-dong", "대별동": "Daebyeol-dong", "이사동": "Isa-dong", "대성동": "Daeseong-dong",
    "장척동": "Jangcheok-dong", "소호동": "Soho-dong", "구도동": "Gudo-dong", "삼괴동": "Samgoe-dong",
    "상소동": "Sangso-dong", "하소동": "Haso-dong", "목동(대전)": "Mok-dong (Daejeon)", "중촌동": "Jungchon-dong",
    "문창동": "Munchang-dong", "석교동": "Seokgyo-dong", "호동": "Ho-dong", "옥계동": "Okgye-dong",
    "대사동": "Daesa-dong", "부사동": "Busa-dong", "용두동(대전)": "Yongdu-dong (Daejeon)",
    "오류동(대전)": "Oryu-dong (Daejeon)", "유천동(대전)": "Yucheon-dong (Daejeon)",
    "문화동(대전)": "Munhwa-dong (Daejeon)", "산성동": "Sanseong-dong", "사정동": "Sajeong-dong",
    "안영동": "Anyeong-dong", "무수동": "Musu-dong", "구완동": "Guwan-dong",
    "침산동(대전)": "Chimsan-dong (Daejeon)", "목달동": "Mokdal-dong", "정생동": "Jeongsaeng-dong",
    "어남동": "Eonam-dong", "금동": "Geum-dong", "복수동": "Boksu-dong", "변동": "Byeon-dong",
    "도마동": "Doma-dong", "정림동": "Jeongnim-dong", "용문동(대전)": "Yongmun-dong (Daejeon)",
    "탄방동": "Tanbang-dong", "괴정동(대전)": "Goejeong-dong (Daejeon)", "가장동": "Gajang-dong",
    "내동(대전)": "Nae-dong (Daejeon)", "갈마동": "Galma-dong", "월평동": "Wolpyeong-dong",
    "가수원동": "Gasuwon-dong", "도안동": "Doan-dong", "관저동": "Gwanjeo-dong",
    "흑석동(대전)": "Heukseok-dong (Daejeon)", "매노동": "Maeno-dong", "산직동": "Sanjik-dong",
    "장안동(대전)": "Jangan-dong (Daejeon)", "평촌동(서)": "Pyeongchon-dong (Seo)", "오동(서)": "O-dong (Seo)",
    "우명동": "Umyeong-dong", "원정동": "Wonjeong-dong", "용촌동": "Yongchon-dong", "봉곡동": "Bonggok-dong",
    "괴곡동": "Goegok-dong", "만년동": "Mannyeon-dong", "원내동": "Wonnae-dong", "교촌동": "Gyochon-dong",
    "대정동": "Daejeong-dong", "용계동(유성)": "Yonggye-dong (Yuseong)", "학하동": "Hakha-dong",
    "계산동(대전)": "Gyesan-dong (Daejeon)", "성북동(대전)": "Seongbuk-dong (Daejeon)", "세동": "Se-dong",
    "송정동(대전)": "Songjeong-dong (Daejeon)", "방동": "Bang-dong", "구암동(대전)": "Guam-dong (Daejeon)",
    "덕명동": "Deongmyeong-dong", "원신흥동": "Wonsinheung-dong", "상대동": "Sangdae-dong",
    "복용동": "Bogyong-dong", "갑동": "Gap-dong", "노은동": "Noeun-dong", "지족동": "Jijok-dong",
    "죽동": "Juk-dong", "궁동(대전)": "Gung-dong (Daejeon)", "어은동": "Eoeun-dong", "구성동": "Guseong-dong",
    "가정동(대전)": "Gajeong-dong (Daejeon)", "도룡동": "Doryong-dong", "장동(유성)": "Jang-dong (Yuseong)",
    "방현동": "Banghyeon-dong", "화암동": "Hwaam-dong", "덕진동": "Deokjin-dong", "하기동": "Hagi-dong",
    "추목동": "Chumok-dong", "자운동": "Jaun-dong", "신봉동": "Sinbong-dong", "수남동": "Sunam-dong",
    "안산동": "Ansan-dong", "외삼동": "Oesam-dong", "반석동": "Banseok-dong", "문지동": "Munji-dong",
    "전민동": "Jeonmin-dong", "원촌동": "Wonchon-dong", "탑립동": "Tamnip-dong",
    "용산동(대전)": "Yongsan-dong (Daejeon)", "송강동": "Songgang-dong", "금고동": "Geumgo-dong",
    "대동(유성)": "Dae-dong (Yuseong)", "금탄동": "Geumtan-dong", "신동(대전)": "Sin-dong (Daejeon)",
    "둔곡동": "Dungok-dong", "구룡동": "Guryong-dong", "오정동": "Ojeong-dong", "대화동": "Daehwa-dong",
    "읍내동(대전)": "Eumnae-dong (Daejeon)", "연축동": "Yeonchuk-dong", "신대동": "Sindae-dong", "와동": "Wa-dong",
    "송촌동": "Songchon-dong", "법동": "Beop-dong", "비래동": "Birae-dong", "석봉동": "Seokbong-dong",
    "목상동(대전)": "Moksang-dong (Daejeon)", "문평동": "Munpyeong-dong", "신일동": "Sinil-dong",
    "덕암동": "Deogam-dong", "상서동(대전)": "Sangseo-dong (Daejeon)", "평촌동(대덕)": "Pyeongchon-dong (Daedeok)",
    "장동(대덕)": "Jang-dong (Daedeok)", "용호동(대전)": "Yongho-dong (Daejeon)",
    "이현동(대전)": "Ihyeon-dong (Daejeon)", "갈전동": "Galjeon-dong", "부수동": "Busu-dong",
    "황호동": "Hwangho-dong", "삼정동(대덕)": "Samjeong-dong (Daedeok)", "미호동": "Miho-dong",
    "신탄진동": "Sintanjin-dong",
   
    // ── 대구광역시 법정동 (2026-08-19, scripts/add-city-dongs.mjs) ──
    "군위읍": "Gunwi-eup", "소보면": "Sobo-myeon", "효령면": "Hyoryeong-myeon", "부계면": "Bugye-myeon",
    "우보면": "Ubo-myeon", "의흥면": "Uiheung-myeon", "산성면": "Sanseong-myeon", "삼국유사면": "Samgugyusa-myeon",
   
    // ── 대구광역시 법정동 (2026-08-19, scripts/add-city-dongs.mjs) ──
    "동인동1가": "Dongin-dong 1-ga", "동인동2가": "Dongin-dong 2-ga", "동인동3가": "Dongin-dong 3-ga",
    "동인동4가": "Dongin-dong 4-ga", "삼덕동1가": "Samdeok-dong 1-ga", "삼덕동2가": "Samdeok-dong 2-ga",
    "삼덕동3가": "Samdeok-dong 3-ga", "봉산동(대구)": "Bongsan-dong (Daegu)", "장관동": "Janggwan-dong",
    "상서동": "Sangseo-dong", "수동": "Su-dong", "덕산동": "Deoksan-dong", "종로1가(대구)": "Jongno 1-ga (Daegu)",
    "사일동": "Sail-dong", "동일동": "Dongil-dong", "남일동": "Namil-dong", "전동(대구)": "Jeon-dong (Daegu)",
    "동성로3가": "Dongseongno 3-ga", "동문동": "Dongmun-dong", "문화동": "Munhwa-dong",
    "동성로2가": "Dongseongno 2-ga", "태평로1가(대구)": "Taepyeongno 1-ga (Daegu)", "교동(대구)": "Gyo-dong (Daegu)",
    "용덕동": "Yongdeok-dong", "상덕동": "Sangdeok-dong", "완전동": "Wanjeon-dong",
    "도원동(중)": "Dowon-dong (Jung)", "수창동": "Suchang-dong", "태평로3가": "Taepyeongno 3-ga",
    "인교동": "Ingyo-dong", "서야동": "Seoya-dong", "서성로1가": "Seoseongno 1-ga", "시장북로": "Sijangbungno",
    "하서동": "Haseo-dong", "남성로": "Namseongno", "계산동1가": "Gyesan-dong 1-ga", "계산동2가": "Gyesan-dong 2-ga",
    "동산동": "Dongsan-dong", "서문로2가": "Seomunno 2-ga", "서성로2가": "Seoseongno 2-ga", "포정동": "Pojeong-dong",
    "서문로1가": "Seomunno 1-ga", "서내동": "Seonae-dong", "북성로2가": "Bukseongno 2-ga",
    "대안동(대구)": "Daean-dong (Daegu)", "동성로1가": "Dongseongno 1-ga",
    "태평로2가(대구)": "Taepyeongno 2-ga (Daegu)", "북성로1가": "Bukseongno 1-ga",
    "화전동(대구)": "Hwajeon-dong (Daegu)", "향촌동": "Hyangchon-dong", "북내동": "Bungnae-dong",
    "대신동(대구)": "Daesin-dong (Daegu)", "달성동": "Dalseong-dong", "대봉동": "Daebong-dong",
    "신천동(대구)": "Sincheon-dong (Daegu)", "효목동": "Hyomok-dong", "평광동": "Pyeonggwang-dong",
    "봉무동": "Bongmu-dong", "불로동(대구)": "Bullo-dong (Daegu)", "도동": "Do-dong", "지저동": "Jijeo-dong",
    "입석동": "Ipseok-dong", "검사동": "Geomsa-dong", "방촌동": "Bangchon-dong",
    "둔산동(대구)": "Dunsan-dong (Daegu)", "부동": "Bu-dong", "신평동(대구)": "Sinpyeong-dong (Daegu)",
    "서호동(대구)": "Seoho-dong (Daegu)", "동호동(동)": "Dongho-dong (Dong)", "신기동": "Singi-dong",
    "율하동": "Yulha-dong", "용계동": "Yonggye-dong", "율암동": "Yuram-dong", "상매동": "Sangmae-dong",
    "매여동": "Maeyeo-dong", "각산동": "Gaksan-dong", "신서동": "Sinseo-dong", "동내동": "Dongnae-dong",
    "괴전동": "Goejeon-dong", "금강동": "Geumgang-dong", "대림동(대구)": "Daerim-dong (Daegu)",
    "사복동": "Sabok-dong", "숙천동": "Sukcheon-dong", "내곡동(대구)": "Naegok-dong (Daegu)",
    "능성동": "Neungseong-dong", "진인동": "Jinin-dong", "도학동": "Dohak-dong", "백안동": "Baegan-dong",
    "미곡동": "Migok-dong", "용수동": "Yongsu-dong", "신무동": "Sinmu-dong", "미대동": "Midae-dong",
    "내동(대구)": "Nae-dong (Daegu)", "신용동": "Sinyong-dong", "중대동": "Jungdae-dong",
    "송정동(대구)": "Songjeong-dong (Daegu)", "덕곡동": "Deokgok-dong", "지묘동": "Jimyo-dong",
    "비산동": "Bisan-dong", "평리동(대구)": "Pyeongni-dong (Daegu)", "상리동": "Sangni-dong",
    "중리동(대구)": "Jungni-dong (Daegu)", "이현동": "Ihyeon-dong", "원대동1가": "Wondae-dong 1-ga",
    "원대동2가": "Wondae-dong 2-ga", "원대동3가": "Wondae-dong 3-ga", "봉덕동": "Bongdeok-dong",
    "칠성동1가": "Chilseong-dong 1-ga", "칠성동2가": "Chilseong-dong 2-ga", "고성동1가": "Goseong-dong 1-ga",
    "고성동2가": "Goseong-dong 2-ga", "고성동3가": "Goseong-dong 3-ga", "노원동1가": "Nowon-dong 1-ga",
    "노원동2가": "Nowon-dong 2-ga", "노원동3가": "Nowon-dong 3-ga", "산격동": "Sangyeok-dong",
    "복현동": "Bokhyeon-dong", "검단동": "Geomdan-dong", "동변동": "Dongbyeon-dong", "서변동": "Seobyeon-dong",
    "조야동": "Joya-dong", "노곡동": "Nogok-dong", "읍내동": "Eumnae-dong", "동호동(북)": "Dongho-dong (Buk)",
    "학정동": "Hakjeong-dong", "도남동(대구)": "Donam-dong (Daegu)", "국우동": "Gugu-dong", "구암동": "Guam-dong",
    "동천동": "Dongcheon-dong", "관음동": "Gwaneum-dong", "태전동": "Taejeon-dong", "매천동": "Maecheon-dong",
    "팔달동": "Paldal-dong", "금호동": "Geumho-dong", "사수동": "Sasu-dong", "연경동": "Yeongyeong-dong",
    "수성동1가": "Suseong-dong 1-ga", "수성동2가": "Suseong-dong 2-ga", "수성동3가": "Suseong-dong 3-ga",
    "수성동4가": "Suseong-dong 4-ga", "중동(대구)": "Jung-dong (Daegu)", "상동": "Sang-dong", "파동": "Pa-dong",
    "두산동": "Dusan-dong", "지산동(대구)": "Jisan-dong (Daegu)", "범물동": "Beommul-dong", "시지동": "Siji-dong",
    "매호동": "Maeho-dong", "성동": "Seong-dong", "사월동": "Sawol-dong", "욱수동": "Uksu-dong",
    "노변동": "Nobyeon-dong", "삼덕동": "Samdeok-dong", "연호동": "Yeonho-dong",
    "이천동(수성)": "Icheon-dong (Suseong)", "고모동": "Gomo-dong", "가천동": "Gacheon-dong",
    "대흥동(대구)": "Daeheung-dong (Daegu)", "성당동": "Seongdang-dong", "두류동": "Duryu-dong",
    "파호동": "Paho-dong", "호림동": "Horim-dong", "갈산동(대구)": "Galsan-dong (Daegu)",
    "신당동(대구)": "Sindang-dong (Daegu)", "이곡동": "Igok-dong", "장동": "Jang-dong",
    "장기동(대구)": "Janggi-dong (Daegu)", "죽전동": "Jukjeon-dong", "감삼동": "Gamsam-dong", "본리동": "Bolli-dong",
    "도원동(달서)": "Dowon-dong (Dalseo)", "진천동": "Jincheon-dong", "유천동": "Yucheon-dong",
    "대천동": "Daecheon-dong", "월성동": "Wolseong-dong", "월암동": "Woram-dong",
    "송현동(대구)": "Songhyeon-dong (Daegu)", "대곡동(대구)": "Daegok-dong (Daegu)",
    "본동(대구)": "Bon-dong (Daegu)", "호산동": "Hosan-dong", "화원읍": "Hwawon-eup", "다사읍": "Dasa-eup",
    "유가읍": "Yuga-eup", "옥포읍": "Okpo-eup", "현풍읍": "Hyeonpung-eup", "가창면": "Gachang-myeon",
    "하빈면": "Habin-myeon", "구지면": "Guji-myeon",
   
    // ── 울산광역시 법정동 (2026-08-19, scripts/add-city-dongs.mjs) ──
    "학성동": "Hakseong-dong", "학산동": "Haksan-dong", "복산동": "Boksan-dong", "북정동": "Bukjeong-dong",
    "옥교동": "Okgyo-dong", "교동(울산)": "Gyo-dong (Ulsan)", "우정동": "Ujeong-dong", "유곡동": "Yugok-dong",
    "다운동": "Daun-dong", "동동": "Dong-dong", "서동(울산)": "Seo-dong (Ulsan)", "남외동": "Namoe-dong",
    "장현동": "Janghyeon-dong", "약사동": "Yaksa-dong", "반구동": "Bangu-dong", "옥동": "Ok-dong",
    "두왕동": "Duwang-dong", "여천동": "Yeocheon-dong", "야음동": "Yaeum-dong", "선암동": "Seonam-dong",
    "상개동": "Sanggae-dong", "부곡동(울산)": "Bugok-dong (Ulsan)", "고사동": "Gosa-dong", "성암동": "Seongam-dong",
    "황성동": "Hwangseong-dong", "용연동": "Yongyeon-dong", "남화동": "Namhwa-dong", "용잠동": "Yongjam-dong",
    "장생포동": "Jangsaengpo-dong", "매암동": "Maeam-dong", "방어동": "Bangeo-dong", "화정동": "Hwajeong-dong",
    "미포동": "Mipo-dong", "주전동": "Jujeon-dong", "동부동": "Dongbu-dong", "서부동": "Seobu-dong",
    "창평동": "Changpyeong-dong", "호계동": "Hogye-dong", "매곡동": "Maegok-dong", "가대동": "Gadae-dong",
    "신천동(울산)": "Sincheon-dong (Ulsan)", "중산동(울산)": "Jungsan-dong (Ulsan)", "상안동": "Sangan-dong",
    "천곡동": "Cheongok-dong", "달천동": "Dalcheon-dong", "시례동": "Sirye-dong", "무룡동": "Muryong-dong",
    "구유동": "Guyu-dong", "신명동": "Sinmyeong-dong", "대안동": "Daean-dong", "당사동": "Dangsa-dong",
    "신현동(울산)": "Sinhyeon-dong (Ulsan)", "산하동": "Sanha-dong", "어물동": "Eomul-dong",
    "명촌동": "Myeongchon-dong", "진장동": "Jinjang-dong", "연암동": "Yeonam-dong", "효문동": "Hyomun-dong",
    "양정동(울산)": "Yangjeong-dong (Ulsan)", "화봉동": "Hwabong-dong", "송정동(울산)": "Songjeong-dong (Ulsan)",
    "염포동": "Yeompo-dong", "온산읍": "Onsan-eup", "온양읍": "Onyang-eup", "범서읍": "Beomseo-eup",
    "청량읍": "Cheongnyang-eup", "삼남읍": "Samnam-eup", "서생면": "Seosaeng-myeon", "웅촌면": "Ungchon-myeon",
    "두동면": "Dudong-myeon", "두서면": "Duseo-myeon", "상북면": "Sangbuk-myeon", "삼동면": "Samdong-myeon",
   
    // ── 제주특별자치도 법정동 (2026-08-18, scripts/add-city-dongs.mjs) ──
    "일도일동": "Ildoil-dong", "일도이동": "Ildoi-dong", "이도일동": "Idoil-dong", "이도이동": "Idoi-dong",
    "삼도일동": "Samdoil-dong", "삼도이동": "Samdoi-dong", "건입동": "Geonip-dong", "용담일동": "Yongdamil-dong",
    "용담이동": "Yongdami-dong", "용담삼동": "Yongdamsam-dong", "화북일동": "Hwabugil-dong",
    "화북이동": "Hwabugi-dong", "삼양일동": "Samyangil-dong", "삼양이동": "Samyangi-dong",
    "삼양삼동": "Samyangsam-dong", "봉개동": "Bonggae-dong", "아라일동": "Arail-dong", "아라이동": "Arai-dong",
    "오라일동": "Orail-dong", "오라이동": "Orai-dong", "오라삼동": "Orasam-dong", "노형동": "Nohyeong-dong",
    "외도일동": "Oedoil-dong", "외도이동": "Oedoi-dong", "이호일동": "Ihoil-dong", "이호이동": "Ihoi-dong",
    "도두일동": "Doduil-dong", "도두이동": "Dodui-dong", "도남동": "Donam-dong", "도련일동": "Doryeonil-dong",
    "도련이동": "Doryeoni-dong", "용강동(제주도)": "Yonggang-dong (Jejudo)", "회천동": "Hoecheon-dong",
    "오등동": "Odeung-dong", "월평동(제주)": "Wolpyeong-dong (Jeju)", "영평동": "Yeongpyeong-dong",
    "연동": "Yeon-dong", "도평동": "Dopyeong-dong", "해안동": "Haean-dong", "내도동": "Naedo-dong",
    "한림읍": "Hallim-eup", "애월읍": "Aewol-eup", "구좌읍": "Gujwa-eup", "조천읍": "Jocheon-eup",
    "한경면": "Hangyeong-myeon", "추자면": "Chuja-myeon", "우도면": "Udo-myeon", "서귀동": "Seogwi-dong",
    "법환동": "Beophwan-dong", "서호동": "Seoho-dong", "호근동": "Hogeun-dong", "동홍동": "Donghong-dong",
    "서홍동": "Seohong-dong", "상효동": "Sanghyo-dong", "하효동": "Hahyo-dong", "신효동": "Sinhyo-dong",
    "보목동": "Bomok-dong", "토평동": "Topyeong-dong", "중문동": "Jungmun-dong", "회수동": "Hoesu-dong",
    "대포동": "Daepo-dong", "월평동(서귀포)": "Wolpyeong-dong (Seogwipo)", "강정동": "Gangjeong-dong",
    "도순동": "Dosun-dong", "하원동": "Hawon-dong", "색달동": "Saekdal-dong", "상예동": "Sangye-dong",
    "하예동": "Haye-dong", "영남동": "Yeongnam-dong", "대정읍": "Daejeong-eup", "성산읍": "Seongsan-eup",
    "안덕면": "Andeok-myeon", "표선면": "Pyoseon-myeon",
   
    // ── 인천광역시 법정동 (2026-08-14, scripts/add-city-dongs.mjs) ──
    "중앙동1가(인천)": "Jungang-dong 1-ga (Incheon)", "중앙동2가(인천)": "Jungang-dong 2-ga (Incheon)",
    "중앙동3가(인천)": "Jungang-dong 3-ga (Incheon)", "중앙동4가(인천)": "Jungang-dong 4-ga (Incheon)",
    "해안동1가": "Haean-dong 1-ga", "해안동2가": "Haean-dong 2-ga", "해안동3가": "Haean-dong 3-ga",
    "해안동4가": "Haean-dong 4-ga", "관동1가": "Gwan-dong 1-ga", "관동2가": "Gwan-dong 2-ga",
    "관동3가": "Gwan-dong 3-ga", "항동1가": "Hang-dong 1-ga", "항동2가": "Hang-dong 2-ga",
    "항동3가": "Hang-dong 3-ga", "항동4가": "Hang-dong 4-ga", "항동5가": "Hang-dong 5-ga",
    "항동6가": "Hang-dong 6-ga", "항동7가": "Hang-dong 7-ga", "송학동1가": "Songhak-dong 1-ga",
    "송학동2가": "Songhak-dong 2-ga", "송학동3가": "Songhak-dong 3-ga", "사동": "Sa-dong",
    "신생동": "Sinsaeng-dong", "답동": "Dap-dong", "신흥동1가": "Sinheung-dong 1-ga",
    "신흥동2가": "Sinheung-dong 2-ga", "신흥동3가": "Sinheung-dong 3-ga", "선화동(인천)": "Seonhwa-dong (Incheon)",
    "유동(인천)": "Yu-dong (Incheon)", "율목동": "Yulmok-dong", "도원동(인천)": "Dowon-dong (Incheon)",
    "내동": "Nae-dong", "경동": "Gyeong-dong", "용동": "Yong-dong", "인현동": "Inhyeon-dong", "전동": "Jeon-dong",
    "북성동1가": "Bukseong-dong 1-ga", "북성동2가": "Bukseong-dong 2-ga", "북성동3가": "Bukseong-dong 3-ga",
    "선린동": "Seollin-dong", "송월동1가": "Songwol-dong 1-ga", "송월동2가": "Songwol-dong 2-ga",
    "송월동3가": "Songwol-dong 3-ga", "중산동": "Jungsan-dong", "운남동": "Unnam-dong", "운서동": "Unseo-dong",
    "운북동": "Unbuk-dong", "을왕동": "Eurwang-dong", "남북동": "Nambuk-dong", "덕교동": "Deokgyo-dong",
    "무의동": "Muui-dong", "만석동": "Manseok-dong", "화수동": "Hwasu-dong",
    "송현동(인천)": "Songhyeon-dong (Incheon)", "창영동": "Changyeong-dong", "금곡동(동)": "Geumgok-dong (Dong)",
    "송림동": "Songnim-dong", "학익동": "Hagik-dong", "도화동(인천)": "Dohwa-dong (Incheon)", "주안동": "Juan-dong",
    "관교동": "Gwangyo-dong", "문학동": "Munhak-dong", "선학동": "Seonhak-dong", "연수동": "Yeonsu-dong",
    "청학동(인천)": "Cheonghak-dong (Incheon)", "송도동": "Songdo-dong", "만수동": "Mansu-dong",
    "장수동": "Jangsu-dong", "서창동": "Seochang-dong", "운연동": "Unyeon-dong", "남촌동": "Namchon-dong",
    "수산동": "Susan-dong", "도림동(인천)": "Dorim-dong (Incheon)", "논현동(인천)": "Nonhyeon-dong (Incheon)",
    "고잔동": "Gojan-dong", "부평동": "Bupyeong-dong", "십정동": "Sipjeong-dong",
    "산곡동(인천)": "Sangok-dong (Incheon)", "청천동": "Cheongcheon-dong", "삼산동(인천)": "Samsan-dong (Incheon)",
    "갈산동": "Galsan-dong", "부개동": "Bugae-dong", "일신동": "Ilsin-dong", "구산동(인천)": "Gusan-dong (Incheon)",
    "효성동": "Hyoseong-dong", "계산동": "Gyesan-dong", "작전동": "Jakjeon-dong", "서운동": "Seoun-dong",
    "임학동": "Imhak-dong", "용종동": "Yongjong-dong", "병방동": "Byeongbang-dong", "방축동": "Bangchuk-dong",
    "박촌동": "Bakchon-dong", "동양동": "Dongyang-dong", "귤현동": "Gyulhyeon-dong", "상야동": "Sangya-dong",
    "하야동": "Haya-dong", "평동(인천)": "Pyeong-dong (Incheon)", "노오지동": "Nooji-dong",
    "선주지동": "Seonjuji-dong", "이화동(인천)": "Ihwa-dong (Incheon)", "오류동(계양)": "Oryu-dong (Gyeyang)",
    "갈현동(인천)": "Galhyeon-dong (Incheon)", "둑실동": "Duksil-dong", "목상동": "Moksang-dong",
    "다남동": "Danam-dong", "장기동": "Janggi-dong", "백석동": "Baekseok-dong", "시천동": "Sicheon-dong",
    "검암동": "Geomam-dong", "경서동": "Gyeongseo-dong", "공촌동": "Gongchon-dong",
    "연희동(인천)": "Yeonhui-dong (Incheon)", "심곡동": "Simgok-dong", "가정동": "Gajeong-dong",
    "신현동": "Sinhyeon-dong", "석남동": "Seongnam-dong", "원창동": "Wonchang-dong", "가좌동": "Gajwa-dong",
    "마전동": "Majeon-dong", "당하동": "Dangha-dong", "원당동": "Wondang-dong", "대곡동": "Daegok-dong",
    "금곡동(서)": "Geumgok-dong (Seo)", "오류동(서)": "Oryu-dong (Seo)", "왕길동": "Wanggil-dong",
    "불로동": "Bullo-dong", "강화읍": "Ganghwa-eup", "선원면": "Seonwon-myeon", "불은면": "Bureun-myeon",
    "길상면": "Gilsang-myeon", "화도면": "Hwado-myeon", "양도면": "Yangdo-myeon", "내가면": "Naega-myeon",
    "하점면": "Hajeom-myeon", "양사면": "Yangsa-myeon", "송해면": "Songhae-myeon", "교동면": "Gyodong-myeon",
    "삼산면": "Samsan-myeon", "서도면": "Seodo-myeon", "북도면": "Bukdo-myeon", "백령면": "Baengnyeong-myeon",
    "대청면": "Daecheong-myeon", "덕적면": "Deokjeok-myeon", "영흥면": "Yeongheung-myeon", "자월면": "Jawol-myeon",
    "연평면": "Yeonpyeong-myeon",
   
    // ── 부산광역시 법정동 (2026-08-10, scripts/add-city-dongs.mjs) ──
    "영주동": "Yeongju-dong", "대창동1가": "Daechang-dong 1-ga", "대창동2가": "Daechang-dong 2-ga",
    "중앙동1가": "Jungang-dong 1-ga", "중앙동2가": "Jungang-dong 2-ga", "중앙동3가": "Jungang-dong 3-ga",
    "중앙동4가": "Jungang-dong 4-ga", "중앙동5가": "Jungang-dong 5-ga", "중앙동6가": "Jungang-dong 6-ga",
    "중앙동7가": "Jungang-dong 7-ga", "동광동1가": "Donggwang-dong 1-ga", "동광동2가": "Donggwang-dong 2-ga",
    "동광동3가": "Donggwang-dong 3-ga", "동광동4가": "Donggwang-dong 4-ga", "동광동5가": "Donggwang-dong 5-ga",
    "대청동1가": "Daecheong-dong 1-ga", "대청동2가": "Daecheong-dong 2-ga", "대청동3가": "Daecheong-dong 3-ga",
    "대청동4가": "Daecheong-dong 4-ga", "보수동1가": "Bosu-dong 1-ga", "보수동2가": "Bosu-dong 2-ga",
    "보수동3가": "Bosu-dong 3-ga", "부평동1가": "Bupyeong-dong 1-ga", "부평동2가": "Bupyeong-dong 2-ga",
    "부평동3가": "Bupyeong-dong 3-ga", "부평동4가": "Bupyeong-dong 4-ga", "신창동1가": "Sinchang-dong 1-ga",
    "신창동3가": "Sinchang-dong 3-ga", "신창동4가": "Sinchang-dong 4-ga", "창선동1가": "Changseon-dong 1-ga",
    "창선동2가": "Changseon-dong 2-ga", "광복동1가": "Gwangbok-dong 1-ga", "광복동2가": "Gwangbok-dong 2-ga",
    "광복동3가": "Gwangbok-dong 3-ga", "남포동1가": "Nampo-dong 1-ga", "남포동2가": "Nampo-dong 2-ga",
    "남포동3가": "Nampo-dong 3-ga", "남포동4가": "Nampo-dong 4-ga", "남포동5가": "Nampo-dong 5-ga",
    "남포동6가": "Nampo-dong 6-ga", "동대신동1가": "Dongdaesin-dong 1-ga", "동대신동2가": "Dongdaesin-dong 2-ga",
    "동대신동3가": "Dongdaesin-dong 3-ga", "서대신동1가": "Seodaesin-dong 1-ga", "서대신동2가": "Seodaesin-dong 2-ga",
    "서대신동3가": "Seodaesin-dong 3-ga", "부용동1가": "Buyong-dong 1-ga", "부용동2가": "Buyong-dong 2-ga",
    "부민동1가": "Bumin-dong 1-ga", "부민동2가": "Bumin-dong 2-ga", "부민동3가": "Bumin-dong 3-ga",
    "토성동1가": "Toseong-dong 1-ga", "토성동2가": "Toseong-dong 2-ga", "토성동3가": "Toseong-dong 3-ga",
    "아미동1가": "Ami-dong 1-ga", "아미동2가": "Ami-dong 2-ga", "토성동4가": "Toseong-dong 4-ga",
    "토성동5가": "Toseong-dong 5-ga", "초장동": "Chojang-dong", "충무동1가": "Chungmu-dong 1-ga",
    "충무동2가": "Chungmu-dong 2-ga", "충무동3가": "Chungmu-dong 3-ga", "남부민동": "Nambumin-dong",
    "암남동": "Amnam-dong", "수정동": "Sujeong-dong", "좌천동": "Jwacheon-dong", "대교동1가": "Daegyo-dong 1-ga",
    "대교동2가": "Daegyo-dong 2-ga", "대평동1가": "Daepyeong-dong 1-ga", "대평동2가": "Daepyeong-dong 2-ga",
    "남항동1가": "Namhang-dong 1-ga", "남항동2가": "Namhang-dong 2-ga", "남항동3가": "Namhang-dong 3-ga",
    "영선동1가": "Yeongseon-dong 1-ga", "영선동2가": "Yeongseon-dong 2-ga", "영선동3가": "Yeongseon-dong 3-ga",
    "영선동4가": "Yeongseon-dong 4-ga", "신선동1가": "Sinseon-dong 1-ga", "신선동2가": "Sinseon-dong 2-ga",
    "신선동3가": "Sinseon-dong 3-ga", "봉래동1가(부산)": "Bongnae-dong 1-ga (Busan)",
    "봉래동2가(부산)": "Bongnae-dong 2-ga (Busan)", "봉래동3가": "Bongnae-dong 3-ga",
    "봉래동4가": "Bongnae-dong 4-ga", "봉래동5가": "Bongnae-dong 5-ga", "청학동": "Cheonghak-dong",
    "양정동": "Yangjeong-dong", "범전동": "Beomjeon-dong", "연지동(부산)": "Yeonji-dong (Busan)",
    "초읍동": "Choeup-dong", "부암동(부산)": "Buam-dong (Busan)", "당감동": "Danggam-dong", "가야동": "Gaya-dong",
    "명장동": "Myeongjang-dong", "안락동": "Allak-dong", "칠산동": "Chilsan-dong", "낙민동": "Nangmin-dong",
    "복천동": "Bokcheon-dong", "수안동": "Suan-dong", "사직동(부산)": "Sajik-dong (Busan)", "용호동": "Yongho-dong",
    "용당동": "Yongdang-dong", "문현동": "Munhyeon-dong", "감만동": "Gamman-dong",
    "금곡동(부산)": "Geumgok-dong (Busan)", "화명동": "Hwamyeong-dong", "만덕동": "Mandeok-dong",
    "덕천동": "Deokcheon-dong", "구포동": "Gupo-dong", "석대동": "Seokdae-dong", "반여동": "Banyeo-dong",
    "재송동": "Jaesong-dong", "우동": "U-dong", "중동(부산)": "Jung-dong (Busan)", "좌동": "Jwa-dong",
    "송정동(해운대)": "Songjeong-dong (Haeundae)", "당리동": "Dangni-dong", "하단동": "Hadan-dong",
    "신평동": "Sinpyeong-dong", "다대동": "Dadae-dong", "구평동": "Gupyeong-dong", "감천동": "Gamcheon-dong",
    "두구동": "Dugu-dong", "노포동": "Nopo-dong", "청룡동": "Cheongnyong-dong",
    "남산동(부산)": "Namsan-dong (Busan)", "선동": "Seon-dong", "오륜동": "Oryun-dong", "구서동": "Guseo-dong",
    "장전동": "Jangjeon-dong", "부곡동": "Bugok-dong", "금사동": "Geumsa-dong", "회동동": "Hoedong-dong",
    "금성동": "Geumseong-dong", "대저1동": "Daejeo1-dong", "대저2동": "Daejeo2-dong", "강동동": "Gangdong-dong",
    "죽림동": "Jungnim-dong", "식만동": "Singman-dong", "죽동동": "Jukdong-dong", "봉림동": "Bongnim-dong",
    "송정동(강서)": "Songjeong-dong (Gangseo)", "화전동": "Hwajeon-dong", "녹산동": "Noksan-dong",
    "생곡동": "Saenggok-dong", "구랑동": "Gurang-dong", "지사동": "Jisa-dong", "미음동": "Mieum-dong",
    "범방동": "Beombang-dong", "신호동": "Sinho-dong", "동선동": "Dongseon-dong",
    "성북동(부산)": "Seongbuk-dong (Busan)", "눌차동": "Nulcha-dong", "천성동": "Cheonseong-dong",
    "대항동": "Daehang-dong", "거제동": "Geoje-dong", "망미동": "Mangmi-dong", "수영동": "Suyeong-dong",
    "광안동": "Gwangan-dong", "삼락동": "Samnak-dong", "모라동": "Mora-dong", "덕포동": "Deokpo-dong",
    "감전동": "Gamjeon-dong", "학장동": "Hakjang-dong", "엄궁동": "Eomgung-dong", "기장읍": "Gijang-eup",
    "장안읍": "Jangan-eup", "정관읍": "Jeonggwan-eup", "일광읍": "Ilgwang-eup", "철마면": "Cheolma-myeon",
   
    "동춘동": "Dongchun-dong",
    "간석동": "Ganseok-dong",
    "명륜동": "Myeongnyun-dong",
    "신창동2가": "Sinchang-dong 2-ga",
    "범천동": "Beomcheon-dong",
    "동삼동": "Dongsam-dong",
    "운암동": "Unam-dong",
    "관평동": "Gwanpyeong-dong",
    "봉명동": "Bongmyeong-dong",
    "종로2가(대구)": "Jongno 2-ga (Daegu)",
    "논공읍": "Nongong-eup",
    "공평동(대구)": "Gongpyeong-dong (Daegu)",
    "언양읍": "Eonyang-eup",
    "언양읍": "Eonyang-eup",
    // ── 서울특별시 법정동 (2026-07-28, scripts/add-city-dongs.mjs) ──
    "초동": "Cho-dong", "화동": "Hwa-dong", "계동": "Gye-dong", "대신동": "Daesin-dong", "능동": "Neung-dong",
    "청운동": "Cheongun-dong", "신교동": "Singyo-dong", "궁정동": "Gungjeong-dong", "효자동": "Hyoja-dong",
    "창성동": "Changseong-dong", "통의동": "Tongui-dong", "적선동": "Jeokseon-dong", "누상동": "Nusang-dong",
    "누하동": "Nuha-dong", "옥인동": "Ogin-dong", "체부동": "Chebu-dong", "필운동": "Pirun-dong",
    "내자동": "Naeja-dong", "사직동": "Sajik-dong", "도렴동": "Doryeom-dong", "당주동": "Dangju-dong",
    "내수동": "Naesu-dong", "세종로": "Sejongno", "신문로1가": "Sinmunno 1-ga", "신문로2가": "Sinmunno 2-ga",
    "청진동": "Cheongjin-dong", "서린동": "Seorin-dong", "수송동": "Susong-dong", "중학동": "Junghak-dong",
    "종로1가": "Jongno 1-ga", "공평동": "Gongpyeong-dong", "관훈동": "Gwanhun-dong", "견지동": "Gyeonji-dong",
    "와룡동": "Waryong-dong", "권농동": "Gwonnong-dong", "운니동": "Unni-dong", "익선동": "Ikseon-dong",
    "경운동": "Gyeongun-dong", "관철동": "Gwancheol-dong", "낙원동": "Nagwon-dong", "종로2가": "Jongno 2-ga",
    "팔판동": "Palpan-dong", "안국동": "Anguk-dong", "소격동": "Sogyeok-dong", "사간동": "Sagan-dong",
    "송현동": "Songhyeon-dong", "가회동": "Gahoe-dong", "재동": "Jae-dong", "훈정동": "Hunjeong-dong",
    "묘동": "Myo-dong", "봉익동": "Bongik-dong", "돈의동": "Donui-dong", "장사동": "Jangsa-dong",
    "관수동": "Gwansu-dong", "종로3가": "Jongno 3-ga", "인의동": "Inui-dong", "예지동": "Yeji-dong",
    "원남동": "Wonnam-dong", "연지동": "Yeonji-dong", "종로4가": "Jongno 4-ga", "효제동": "Hyoje-dong",
    "종로5가": "Jongno 5-ga", "종로6가": "Jongno 6-ga", "이화동": "Ihwa-dong", "연건동": "Yeongeon-dong",
    "충신동": "Chungsin-dong", "동숭동": "Dongsung-dong", "혜화동": "Hyehwa-dong", "명륜1가": "Myeongnyun1-ga",
    "명륜2가": "Myeongnyun2-ga", "명륜4가": "Myeongnyun4-ga", "명륜3가": "Myeongnyun3-ga",
    "창신동": "Changsin-dong", "숭인동": "Sungin-dong", "교남동": "Gyonam-dong",
    "평동(서울)": "Pyeong-dong (Seoul)", "송월동": "Songwol-dong", "홍파동": "Hongpa-dong", "교북동": "Gyobuk-dong",
    "행촌동": "Haengchon-dong", "구기동": "Gugi-dong", "평창동": "Pyeongchang-dong", "부암동": "Buam-dong",
    "홍지동": "Hongji-dong", "신영동": "Sinyeong-dong", "무악동": "Muak-dong", "무교동": "Mugyo-dong",
    "태평로1가": "Taepyeongno 1-ga", "을지로1가": "Euljiro 1-ga", "을지로2가": "Euljiro 2-ga",
    "남대문로1가": "Namdaemunno 1-ga", "삼각동": "Samgak-dong", "수하동": "Suha-dong", "장교동": "Janggyo-dong",
    "수표동": "Supyo-dong", "소공동": "Sogong-dong", "남창동(서울)": "Namchang-dong (Seoul)",
    "북창동": "Bukchang-dong", "태평로2가": "Taepyeongno 2-ga", "남대문로2가": "Namdaemunno 2-ga",
    "남대문로3가": "Namdaemunno 3-ga", "남대문로4가": "Namdaemunno 4-ga", "남대문로5가": "Namdaemunno 5-ga",
    "봉래동1가": "Bongnae-dong 1-ga", "봉래동2가": "Bongnae-dong 2-ga", "회현동1가": "Hoehyeon-dong 1-ga",
    "회현동2가": "Hoehyeon-dong 2-ga", "회현동3가": "Hoehyeon-dong 3-ga", "충무로1가": "Chungmuro 1-ga",
    "충무로2가": "Chungmuro 2-ga", "저동1가": "Jeo-dong 1-ga", "충무로4가": "Chungmuro 4-ga", "충무로5가": "Chungmuro 5-ga",
    "인현동2가": "Inhyeon-dong 2-ga", "예관동": "Yegwan-dong", "묵정동": "Mukjeong-dong",
    "남학동": "Namhak-dong",
    "주자동": "Juja-dong", "예장동": "Yejang-dong", "광희동1가": "Gwanghui-dong 1-ga", "광희동2가": "Gwanghui-dong 2-ga",
    "쌍림동": "Ssangnim-dong", "을지로6가": "Euljiro 6-ga", "을지로7가": "Euljiro 7-ga", "을지로4가": "Euljiro 4-ga",
    "을지로5가": "Euljiro 5-ga", "주교동": "Jugyo-dong", "방산동": "Bangsan-dong", "을지로3가": "Euljiro 3-ga",
    "입정동": "Ipjeong-dong", "산림동": "Sallim-dong", "충무로3가": "Chungmuro 3-ga",
    "인현동1가": "Inhyeon-dong 1-ga", "저동2가": "Jeo-dong 2-ga", "흥인동": "Heungin-dong", "무학동": "Muhak-dong",
    "황학동": "Hwanghak-dong", "서소문동": "Seosomun-dong", "정동(서울)": "Jeong-dong (Seoul)",
    "순화동": "Sunhwa-dong", "의주로1가": "Uijuro 1-ga", "충정로1가": "Chungjeongno 1-ga", "중림동": "Jungnim-dong",
    "의주로2가": "Uijuro 2-ga", "만리동1가": "Malli-dong 1-ga", "만리동2가": "Malli-dong 2-ga", "후암동": "Huam-dong",
    "용산동2가": "Yongsan-dong 2-ga", "용산동4가": "Yongsan-dong 4-ga", "갈월동": "Garwol-dong",
    "용산동1가": "Yongsan-dong 1-ga", "동자동": "Dongja-dong", "서계동": "Seogye-dong",
    "청파동1가": "Cheongpa-dong 1-ga", "청파동2가": "Cheongpa-dong 2-ga", "청파동3가": "Cheongpa-dong 3-ga",
    "원효로1가": "Wonhyoro 1-ga", "원효로2가": "Wonhyoro 2-ga", "신창동": "Sinchang-dong", "산천동": "Sancheon-dong",
    "청암동": "Cheongam-dong", "원효로3가": "Wonhyoro 3-ga", "원효로4가": "Wonhyoro 4-ga", "효창동": "Hyochang-dong",
    "도원동": "Dowon-dong", "문배동": "Munbae-dong", "신계동": "Singye-dong", "한강로1가": "Hangangno 1-ga",
    "한강로2가": "Hangangno 2-ga", "용산동3가": "Yongsan-dong 3-ga", "용산동5가": "Yongsan-dong 5-ga",
    "한강로3가": "Hangangno 3-ga", "동빙고동": "Dongbinggo-dong",
    "서빙고동": "Seobinggo-dong", "주성동": "Juseong-dong", "용산동6가": "Yongsan-dong 6-ga",
    "상왕십리동": "Sangwangsimni-dong", "하왕십리동": "Hawangsimni-dong", "홍익동": "Hongik-dong",
    "도선동": "Doseon-dong", "마장동": "Majang-dong", "사근동": "Sageun-dong", "행당동": "Haengdang-dong",
    "응봉동": "Eungbong-dong", "금호동1가": "Geumho-dong 1-ga", "금호동2가": "Geumho-dong 2-ga",
    "금호동3가": "Geumho-dong 3-ga", "금호동4가": "Geumho-dong 4-ga", "옥수동": "Oksu-dong",
    "송정동(서울)": "Songjeong-dong (Seoul)",
    "용답동": "Yongdap-dong", "중곡동": "Junggok-dong", "광장동": "Gwangjang-dong", "자양동": "Jayang-dong",
    "화양동": "Hwayang-dong", "군자동": "Gunja-dong", "신설동": "Sinseol-dong", "전농동": "Jeonnong-dong",
    "답십리동": "Dapsimni-dong", "장안동(서울)": "Jangan-dong (Seoul)", "청량리동": "Cheongnyangni-dong",
    "회기동": "Hoegi-dong", "휘경동": "Hwigyeong-dong", "이문동": "Imun-dong", "상봉동": "Sangbong-dong",
    "중화동": "Junghwa-dong", "묵동": "Muk-dong", "망우동": "Mangu-dong", "신내동": "Sinnae-dong",
    "돈암동": "Donam-dong", "동소문동1가": "Dongsomun-dong 1-ga",
    "동소문동2가": "Dongsomun-dong 2-ga", "동소문동3가": "Dongsomun-dong 3-ga", "동소문동4가": "Dongsomun-dong 4-ga",
    "동소문동5가": "Dongsomun-dong 5-ga", "동소문동6가": "Dongsomun-dong 6-ga", "동소문동7가": "Dongsomun-dong 7-ga",
    "동선동1가": "Dongseon-dong 1-ga",
    "동선동2가": "Dongseon-dong 2-ga", "동선동3가": "Dongseon-dong 3-ga", "동선동4가": "Dongseon-dong 4-ga",
    "동선동5가": "Dongseon-dong 5-ga", "안암동1가": "Anam-dong 1-ga", "안암동2가": "Anam-dong 2-ga",
    "안암동3가": "Anam-dong 3-ga", "안암동4가": "Anam-dong 4-ga", "안암동5가": "Anam-dong 5-ga",
    "보문동4가": "Bomun-dong 4-ga", "보문동5가": "Bomun-dong 5-ga", "보문동6가": "Bomun-dong 6-ga",
    "보문동7가": "Bomun-dong 7-ga", "보문동1가": "Bomun-dong 1-ga", "보문동2가": "Bomun-dong 2-ga",
    "보문동3가": "Bomun-dong 3-ga", "정릉동": "Jeongneung-dong", "길음동": "Gireum-dong", "종암동": "Jongam-dong",
    "하월곡동": "Hawolgok-dong", "상월곡동": "Sangwolgok-dong", "장위동": "Jangwi-dong", "석관동": "Seokgwan-dong",
    "미아동": "Mia-dong", "번동": "Beon-dong", "우이동": "Ui-dong", "쌍문동": "Ssangmun-dong",
    "방학동": "Banghak-dong", "도봉동": "Dobong-dong", "월계동": "Wolgye-dong", "공릉동": "Gongneung-dong",
    "하계동": "Hagye-dong", "중계동": "Junggye-dong", "수색동": "Susaek-dong", "녹번동": "Nokbeon-dong",
    "불광동": "Bulgwang-dong", "갈현동": "Galhyeon-dong", "구산동": "Gusan-dong", "대조동": "Daejo-dong",
    "응암동": "Eungam-dong", "역촌동": "Yeokchon-dong", "신사동(은평)": "Sinsa-dong (Eunpyeong)",
    "증산동": "Jeungsan-dong", "진관동": "Jingwan-dong", "충정로2가": "Chungjeongno 2-ga",
    "충정로3가": "Chungjeongno 3-ga", "합동": "Hap-dong", "미근동": "Migeun-dong", "냉천동": "Naengcheon-dong",
    "천연동": "Cheonyeon-dong", "옥천동": "Okcheon-dong", "영천동": "Yeongcheon-dong", "현저동": "Hyeonjeo-dong",
    "북아현동": "Bugahyeon-dong", "홍제동": "Hongje-dong", "대현동(서울)": "Daehyeon-dong (Seoul)",
    "봉원동": "Bongwon-dong", "창천동": "Changcheon-dong", "홍은동": "Hongeun-dong",
    "북가좌동": "Bukgajwa-dong", "남가좌동": "Namgajwa-dong", "아현동": "Ahyeon-dong", "신공덕동": "Singongdeok-dong", "도화동": "Dohwa-dong", "토정동": "Tojeong-dong", "마포동": "Mapo-dong",
    "대흥동(서울)": "Daeheung-dong (Seoul)", "염리동": "Yeomni-dong", "노고산동": "Nogosan-dong",
    "신수동": "Sinsu-dong", "현석동": "Hyeonseok-dong", "구수동": "Gusu-dong", "창전동": "Changjeon-dong",
    "상수동": "Sangsu-dong", "하중동": "Hajung-dong", "신정동(마포)": "Sinjeong-dong (Mapo)",
    "당인동": "Dangin-dong", "서교동": "Seogyo-dong", "동교동": "Donggyo-dong", "합정동": "Hapjeong-dong",
    "중동(서울)": "Jung-dong (Seoul)", "상암동": "Sangam-dong", "신정동(양천)": "Sinjeong-dong (Yangcheon)",
    "신월동": "Sinwol-dong", "염창동": "Yeomchang-dong", "등촌동": "Deungchon-dong",
    "가양동(서울)": "Gayang-dong (Seoul)", "마곡동": "Magok-dong", "내발산동": "Naebalsan-dong",
    "외발산동": "Oebalsan-dong", "공항동": "Gonghang-dong", "방화동": "Banghwa-dong", "개화동": "Gaehwa-dong",
    "과해동": "Gwahae-dong", "오곡동": "Ogok-dong", "오쇠동": "Osoe-dong", "신도림동": "Sindorim-dong",
    "가리봉동": "Garibong-dong", "고척동": "Gocheok-dong", "개봉동": "Gaebong-dong", "오류동": "Oryu-dong",
    "궁동": "Gung-dong", "온수동": "Onsu-dong", "천왕동": "Cheonwang-dong", "항동": "Hang-dong",
    "독산동": "Doksan-dong", "시흥동": "Siheung-dong", "당산동1가": "Dangsan-dong 1-ga", "당산동2가": "Dangsan-dong 2-ga", "당산동3가": "Dangsan-dong 3-ga",
    "당산동4가": "Dangsan-dong 4-ga", "당산동5가": "Dangsan-dong 5-ga", "당산동6가": "Dangsan-dong 6-ga",
    "당산동": "Dangsan-dong", "도림동": "Dorim-dong", "문래동1가": "Mullae-dong 1-ga",
    "문래동2가": "Mullae-dong 2-ga", "문래동3가": "Mullae-dong 3-ga", "문래동4가": "Mullae-dong 4-ga",
    "문래동5가": "Mullae-dong 5-ga", "문래동6가": "Mullae-dong 6-ga", "양화동": "Yanghwa-dong",
    "신길동": "Singil-dong", "대림동": "Daerim-dong", "상도동": "Sangdo-dong",
    "상도1동": "Sangdo1-dong", "본동": "Bon-dong", "흑석동": "Heukseok-dong", "동작동": "Dongjak-dong",
    "사당동": "Sadang-dong", "대방동": "Daebang-dong", "신대방동": "Sindaebang-dong", "봉천동": "Bongcheon-dong",
    "남현동": "Namhyeon-dong", "양재동": "Yangjae-dong", "우면동": "Umyeon-dong", "원지동": "Wonji-dong",
    "내곡동": "Naegok-dong", "염곡동": "Yeomgok-dong", "신원동": "Sinwon-dong", "역삼동": "Yeoksam-dong",
    "개포동": "Gaepo-dong", "대치동": "Daechi-dong", "세곡동": "Segok-dong", "자곡동": "Jagok-dong", "율현동": "Yulhyeon-dong", "일원동": "Irwon-dong",
    "수서동": "Suseo-dong", "도곡동": "Dogok-dong", "신천동": "Sincheon-dong",
    "풍납동": "Pungnap-dong", "송파동": "Songpa-dong", "석촌동": "Seokchon-dong", "삼전동": "Samjeon-dong",
    "가락동": "Garak-dong", "문정동": "Munjeong-dong", "장지동(서울)": "Jangji-dong (Seoul)", "방이동": "Bangi-dong",
    "오금동": "Ogeum-dong", "거여동": "Geoyeo-dong", "마천동": "Macheon-dong", "명일동": "Myeongil-dong",
    "고덕동": "Godeok-dong", "상일동": "Sangil-dong", "길동": "Gil-dong", "둔촌동": "Dunchon-dong",
    "암사동": "Amsa-dong", "성내동": "Seongnae-dong", "강일동": "Gangil-dong",
    성수동: "Seongsu-dong", 연남동: "Yeonnam-dong", 을지로: "Euljiro", 망원동: "Mangwon-dong",
    명동: "Myeong-dong", 종로: "Jongno", 강남: "Gangnam", 해운대: "Haeundae", 남천동: "Namcheon-dong",
    남산동: "Namsan-dong", 은행동: "Eunhaeng-dong", 송정동: "Songjeong-dong", 신포동: "Sinpo-dong",
    전주: "Jeonju", 속초: "Sokcho", 제주시: "Jeju",
    영등포: "Yeongdeungpo", 여의도: "Yeouido", 양평동: "Yangpyeong-dong", 의정부동: "Uijeongbu-dong", 수원: "Suwon",
    면목동: "Myeonmok-dong", 수유동: "Suyu-dong", 창동: "Changdong", 상계동: "Sanggye-dong",
    연신내: "Yeonsinnae", 목동: "Mokdong", 화곡동: "Hwagok-dong", 구로동: "Guro-dong",
    가산동: "Gasan-dong", 노량진: "Noryangjin", 신림동: "Sillim-dong", 천호동: "Cheonho-dong",
    명지동: "Myeongji-dong", 상인동: "Sangin-dong", 용산동: "Yongsan-dong (Daegu)",
    언양: "Eonyang", 세종: "Sejong", 단양: "Danyang", 병천: "Byeongcheon",
    고운동: "Goun-dong", 금남면: "Geumnam-myeon", 연동면: "Yeondong-myeon", 연서면: "Yeonseo-myeon",
    전의면: "Jeonui-myeon", 정자동: "Jeongja (Ulsan)", 봉계: "Bonggye", 간절곶: "Ganjeolgot",
    공덕: "Gongdeok", 신당동: "Sindang-dong", 삼각지: "Samgakji", 장충동: "Jangchung-dong",
    오장동: "Ojang-dong", 동대문: "Dongdaemun", 다동: "Da-dong", 중동: "Jung-dong (Daejeon)",
    대흥동: "Daeheung-dong", 중리동: "Jungni-dong", 봉산동: "Bongsan-dong", 달성공원: "Dalseong Park",
    내당동: "Naedang-dong", 신암동: "Sinam-dong", 하빈: "Habin", 다사: "Dasa",
    우암동: "Uam-dong", 기장: "Gijang", 민락동: "Millak-dong", 연산동: "Yeonsan-dong",
    괘법동: "Gwaebeop-dong", 구포: "Gupo", 시랑리: "Sirang-ri", 유동: "Yu-dong",
    지산동: "Jisan-dong", 말바우시장: "Malbau Market",
    독립문: "Dongnimmun", 용두동: "Yongdu-dong", 용문동: "Yongmun-dong",
    삼선동: "Samseon-dong", 건대: "Konkuk Univ. (Kondae)", 구의동: "Guui-dong", 필동: "Pil-dong",
    이천동: "Icheon-dong (Daegu)", 온천동: "Oncheon-dong", 야탑: "Yatap",
    목포: "Mokpo", 담양: "Damyang", 경주: "Gyeongju", 안동: "Andong", 통영: "Tongyeong", 진주: "Jinju",
    남포동: "Nampo-dong", 차이나타운: "Chinatown", 동인동: "Dongin-dong", 동성로: "Dongseongno",
    안지랑: "Anjirang", 선화동: "Seonhwa-dong", 삼성동: "Samseong-dong", 태평동: "Taepyeong-dong",
    충장로: "Chungjang-ro", 신정동: "Sinjeong-dong", 조치원: "Jochiwon", 안성: "Anseong",
    강릉: "Gangneung", 군산: "Gunsan", 여수: "Yeosu", 영도: "Yeongdo", 구룡포: "Guryongpo", 제기동: "Jegi-dong", 통인동: "Tongin-dong",
    춘천: "Chuncheon", 죽도동: "Jukdo-dong", 광양: "Gwangyang", 마산: "Masan", 개금동: "Gaegeum-dong",
    순천: "Suncheon", 범일동: "Beomil-dong", 부전동: "Bujeon-dong (Seomyeon)",
    서문동: "Seomun-dong (Cheongju)", 원주: "Wonju", 이태원: "Itaewon", 잠실: "Jamsil",
    고기동: "Gogi-dong (Yongin)", 천안: "Cheonan", 익산: "Iksan",
    황금동: "Hwanggeum-dong", 서동: "Seo-dong", 양양: "Yangyang", 고성: "Goseong", 남산: "Namsan",
    모충동: "Mochung-dong", 충주: "Chungju", 공주: "Gongju", 서산: "Seosan", 강경: "Ganggyeong", 대천: "Daecheon", 부강: "Bugang",
    남원: "Namwon", 정읍: "Jeongeup", 나주: "Naju", 해남: "Haenam", 벌교: "Beolgyo",
    애월: "Aewol", 성산: "Seongsan",
    상남동: "Sangnam-dong", 가포동: "Gapo-dong", 김해: "Gimhae", 사천: "Sacheon",
    전포동: "Jeonpo-dong", 광안: "Gwangan", 태화동: "Taehwa-dong",
    양림동: "Yangnim-dong", 상무: "Sangmu", 환여동: "Hwanyeo-dong", 영주: "Yeongju", 선산: "Seonsan", 문경: "Mungyeong",
    범어동: "Beomeo-dong", 칠성시장: "Chilseong Market", 신매동: "Sinmae-dong", 둔산동: "Dunsan-dong",
    장대동: "Jangdae-dong", 정동: "Jeong-dong", 성남동: "Seongnam-dong", 동래: "Dongnae",
    청담: "Cheongdam", 압구정: "Apgujeong", 신성동: "Sinseong-dong", 수성못: "Suseong Lake",
    만촌동: "Manchon-dong", 팔공산: "Palgongsan", 신안동: "Sinan-dong", 대인시장: "Daein Market",
    평동: "Pyeong-dong", 봉선동: "Bongseon-dong", 반송동: "Bansong-dong", 대연동: "Daeyeon-dong",
    초량동: "Choryang-dong", 주례동: "Jurye-dong",
    홍대: "Hongdae", 신촌: "Sinchon", 서울역: "Seoul Station", 삼청동: "Samcheong-dong",
    성북동: "Seongbuk-dong", 연희동: "Yeonhui-dong", 신탄진: "Sintanjin", 가양동: "Gayang-dong",
    판암동: "Panam-dong", 대명동: "Daemyeong-dong", 반월당: "Banwoldang", 침산동: "Chimsan-dong",
    대현동: "Daehyeon-dong", 동명동: "Dongmyeong-dong", 첨단동: "Cheomdan-dong", 중앙동: "Jungang-dong",
    괴정동: "Goejeong-dong", 장림동: "Jangnim-dong", 다대포: "Dadaepo",
    정선: "Jeongseon", 동대신동: "Dongdaesin-dong", 운림동: "Ullim-dong",
    청라동: "Cheongna-dong", 구월동: "Guwol-dong",
    강구항: "Ganggu Port", 죽변: "Jukbyeon", 청송: "Cheongsong", 용궁: "Yonggung", 의성: "Uiseong",
    지례: "Jirye", 금오산: "Geumosan", 상주: "Sangju", 밀양: "Miryang", 하동: "Hadong",
    남해: "Namhae", 함안: "Haman", 거제: "Geoje", 창녕: "Changnyeong", 양산: "Yangsan",
    진해: "Jinhae", 우도: "Udo Island", 남대문: "Namdaemun", 한남동: "Hannam-dong",
                부안: "Buan", 진안: "Jinan", 고창: "Gochang", 인제: "Inje",
    인사동: "Insa-dong", 이촌동: "Ichon-dong", 반포동: "Banpo-dong", 잠원동: "Jamwon-dong", 아미동: "Ami-dong",
    보광동: "Bogwang-dong", 신사동: "Sinsa-dong", 원서동: "Wonseo-dong", 장성: "Jangseong",
    삼산동: "Samsan-dong", 장생포: "Jangsaengpo", 일산동: "Ilsan-dong", 의령: "Uiryeong", 함양: "Hamyang", 산청: "Sancheong", 합천: "Hapcheon", "고성(경남)": "Goseong (Gyeongnam)", "삼성동(서울)": "Samseong-dong (Seoul)", 거창: "Geochang", 나성동: "Naseong-dong", 용현동: "Yonghyeon-dong", 숭의동: "Sungui-dong", 소래포구: "Soraepogu", 백령도: "Baengnyeongdo",
    개항로: "Gaehang-ro", 영종도: "Yeongjongdo", 부평: "Bupyeong", 주안: "Juan", 옥련동: "Ongnyeon-dong",
    화평동: "Hwapyeong-dong", 강화: "Ganghwa", 교동도: "Gyodongdo", 계양: "Gyeyang", 달동: "Dal-dong",
    전하동: "Jeonha-dong", 주전: "Jujeon", 포천: "Pocheon", 평택: "Pyeongtaek", 곤지암: "Gonjiam",
    동두천: "Dongducheon", 여주: "Yeoju", 이천: "Icheon", 가평: "Gapyeong", 성남: "Seongnam",
    안양: "Anyang", 부천: "Bucheon", 고양: "Goyang", 제천: "Jecheon", 옥천: "Okcheon",
    진천: "Jincheon", 영동: "Yeongdong", 괴산: "Goesan", 보은: "Boeun", 아산: "Asan",
    당진: "Dangjin", 홍성: "Hongseong", 청양: "Cheongyang", 태안: "Taean", 부여: "Buyeo",
    예산: "Yesan", 협재: "Hyeopjae", 함덕: "Hamdeok", 구좌: "Gujwa", 서귀포: "Seogwipo",
    가능동: "Ganeung-dong", 녹양동: "Nokyang-dong", 호원동: "Howon-dong", 장암동: "Jangam-dong",
    신곡동: "Singok-dong", 금오동: "Geumo-dong", 자일동: "Jail-dong", 산곡동: "Sangok-dong",
    낙양동: "Nagyang-dong", 고산동: "Gosan-dong",
    "용현동(의정부)": "Yonghyeon-dong (Uijeongbu)", "민락동(의정부)": "Millak-dong (Uijeongbu)",
    // 수원시 법정동 56곳(2026-07-27). 로마자는 국어의 로마자 표기법 그대로다.
    //   ⚠️ 한자(ja/zh/zhTW)는 **일부러 넣지 않았다.** 동마다 한자를 확인할 공개 자료를
    //      이 환경에서 열 수 없었고(위키·나무위키 403), 짐작해서 넣으면 틀린 한자가 12개
    //      언어 화면에 그대로 박힌다. 라벨은 영어 표기로 자동으로 넘어가므로
    //      **한글이 새지는 않는다.** 한자는 확인되는 대로 채운다.
    파장동: "Pajang-dong", "정자동(수원)": "Jeongja-dong (Suwon)", 이목동: "Imok-dong",
    율전동: "Yuljeon-dong", 천천동: "Cheoncheon-dong", 영화동: "Yeonghwa-dong",
    송죽동: "Songjuk-dong", 조원동: "Jowon-dong", 연무동: "Yeonmu-dong",
    상광교동: "Sanggwanggyo-dong", 하광교동: "Hagwanggyo-dong",
    세류동: "Seryu-dong", "평동(수원)": "Pyeong-dong (Suwon)", 고색동: "Gosaek-dong",
    오목천동: "Omokcheon-dong", 평리동: "Pyeongni-dong", 서둔동: "Seodun-dong",
    구운동: "Guun-dong", 탑동: "Tap-dong", 금곡동: "Geumgok-dong", 호매실동: "Homaesil-dong",
    곡반정동: "Gokbanjeong-dong", 권선동: "Gwonseon-dong", 장지동: "Jangji-dong",
    대황교동: "Daehwanggyo-dong", 입북동: "Ipbuk-dong", 당수동: "Dangsu-dong",
    팔달로1가: "Paldal-ro 1-ga", 팔달로2가: "Paldal-ro 2-ga", 팔달로3가: "Paldal-ro 3-ga",
    남창동: "Namchang-dong", "영동(수원)": "Yeong-dong (Suwon)", "중동(수원)": "Jung-dong (Suwon)",
    구천동: "Gucheon-dong", 남수동: "Namsu-dong", 매향동: "Maehyang-dong", 북수동: "Buksu-dong",
    신풍동: "Sinpung-dong", 장안동: "Jangan-dong", 교동: "Gyo-dong", 매교동: "Maegyo-dong",
    매산로1가: "Maesan-ro 1-ga", 매산로2가: "Maesan-ro 2-ga", 매산로3가: "Maesan-ro 3-ga",
    고등동: "Godeung-dong", 화서동: "Hwaseo-dong", 지동: "Ji-dong", 우만동: "Uman-dong",
    인계동: "Ingye-dong",
    매탄동: "Maetan-dong", 영통동: "Yeongtong-dong", 원천동: "Woncheon-dong",
    이의동: "Iui-dong", "하동(수원)": "Ha-dong (Suwon)", 신동: "Sin-dong", 망포동: "Mangpo-dong",
    중문: "Jungmun", 표선: "Pyoseon", 남원읍: "Namwon-eup (Jeju)", 산방산: "Sanbangsan", 모슬포: "Moseulpo", 용강동: "Yonggang-dong", 후포항: "Hupo Port (Ganghwa)", 판교: "Pangyo",
    강진: "Gangjin", 장흥: "Jangheung", 함평: "Hampyeong", 무안: "Muan", 법성포: "Beopseongpo",
    구례: "Gurye", 곡성: "Gokseong", 독천: "Dokcheon", 진도: "Jindo", 과역: "Gwayeok", 완도: "Wando",
    음성: "Eumseong", 증평: "Jeungpyeong", 성안길: "Seongan-gil", 수안보: "Suanbo", 금산: "Geumsan",
    서천: "Seocheon", 장항: "Janghang", 해미: "Haemi", 간월도: "Ganwoldo", 병영: "Byeongyeong",
    무거동: "Mugeo-dong", 남창: "Namchang", 남목: "Nammok", 성안동: "Seongan-dong",
    남영동: "Namyeong-dong", 방배동: "Bangbae-dong",
    논현동: "Nonhyeon-dong", 성산동: "Seongsan-dong", 서초동: "Seocho-dong", 현풍: "Hyeonpung" },
  ja: { 성수동: "聖水洞", 연남동: "延南洞", 을지로: "乙支路", 망원동: "望遠洞",
    명동: "明洞", 종로: "鍾路", 강남: "江南", 해운대: "海雲台", 남천동: "南川洞",
    남산동: "南山洞", 은행동: "銀行洞", 송정동: "松汀洞", 신포동: "新浦洞",
    전주: "全州", 속초: "束草", 제주시: "済州市",
    영등포: "永登浦", 여의도: "汝矣島", 양평동: "楊坪洞", 의정부동: "議政府洞", 수원: "水原",
    면목동: "面牧洞", 수유동: "水踰洞", 창동: "倉洞", 상계동: "上溪洞",
    연신내: "延新内", 목동: "木洞", 화곡동: "禾谷洞", 구로동: "九老洞",
    가산동: "加山洞", 노량진: "鷺梁津", 신림동: "新林洞", 천호동: "千戸洞",
    명지동: "鳴旨洞", 상인동: "上仁洞", 용산동: "龍山洞",
    언양: "彦陽", 세종: "世宗", 단양: "丹陽", 병천: "並川",
    고운동: "高雲洞", 금남면: "錦南面", 연동면: "燕東面", 연서면: "燕西面",
    전의면: "全義面", 정자동: "亭子洞", 봉계: "鳳渓", 간절곶: "カンジョルゴッ(艮絶串)",
    공덕: "孔徳", 신당동: "新堂洞", 삼각지: "三角地", 장충동: "奨忠洞",
    오장동: "五壮洞", 동대문: "東大門", 다동: "茶洞", 중동: "中洞(大田)",
    대흥동: "大興洞", 중리동: "中里洞", 봉산동: "鳳山洞", 달성공원: "達城公園",
    내당동: "内唐洞", 신암동: "新岩洞", 하빈: "河濱", 다사: "多斯",
    우암동: "牛岩洞", 기장: "機張", 민락동: "民楽洞", 연산동: "蓮山洞",
    괘법동: "掛法洞", 구포: "亀浦", 시랑리: "侍郎里", 유동: "柳洞",
    지산동: "芝山洞", 말바우시장: "マルバウ市場",
    독립문: "独立門", 용두동: "龍頭洞", 용문동: "龍門洞",
    삼선동: "三仙洞", 건대: "建大", 구의동: "九宜洞", 필동: "筆洞",
    이천동: "梨泉洞(大邱)", 온천동: "温泉洞", 야탑: "野塔",
    목포: "木浦", 담양: "潭陽", 경주: "慶州", 안동: "安東", 통영: "統営", 진주: "晋州",
    남포동: "南浦洞", 차이나타운: "中華街", 동인동: "東仁洞", 동성로: "東城路",
    안지랑: "安吉郎", 선화동: "宣化洞", 삼성동: "三省洞", 태평동: "太平洞",
    충장로: "忠壮路", 신정동: "新亭洞", 조치원: "鳥致院", 안성: "安城",
    강릉: "江陵", 군산: "群山", 여수: "麗水", 영도: "影島", 구룡포: "九龍浦", 제기동: "祭基洞", 통인동: "通仁洞",
    춘천: "春川", 죽도동: "竹島洞", 광양: "光陽", 마산: "馬山", 개금동: "開琴洞",
    순천: "順天", 범일동: "凡一洞", 부전동: "釜田洞", 서문동: "西門洞", 원주: "原州", 이태원: "梨泰院", 잠실: "蚕室", 고기동: "古基洞", 천안: "天安", 익산: "益山",
    황금동: "黄金洞", 서동: "西洞", 양양: "襄陽", 고성: "高城", 남산: "南山",
    모충동: "母忠洞", 충주: "忠州", 공주: "公州", 서산: "瑞山", 강경: "江景", 대천: "大川", 부강: "芙江",
    남원: "南原", 정읍: "井邑", 나주: "羅州", 해남: "海南", 벌교: "筏橋",
    애월: "涯月", 성산: "城山",
    상남동: "上南洞", 가포동: "加浦洞", 김해: "金海", 사천: "泗川",
    전포동: "田浦洞", 광안: "広安", 태화동: "太和洞",
    양림동: "楊林洞", 상무: "尚武", 환여동: "環汝洞", 영주: "栄州", 선산: "善山", 문경: "聞慶",
    범어동: "凡魚洞", 칠성시장: "七星市場", 신매동: "新梅洞", 둔산동: "屯山洞",
    장대동: "長垈洞", 정동: "貞洞", 성남동: "城南洞", 동래: "東莱",
    청담: "清潭", 압구정: "狎鴎亭", 신성동: "新城洞", 수성못: "壽城池",
    만촌동: "晩村洞", 팔공산: "八公山", 신안동: "新安洞", 대인시장: "大仁市場",
    평동: "平洞", 봉선동: "鳳仙洞", 반송동: "盤松洞", 대연동: "大淵洞",
    초량동: "草梁洞", 주례동: "周礼洞",
    홍대: "弘大", 신촌: "新村", 서울역: "ソウル駅", 삼청동: "三清洞",
    성북동: "城北洞", 연희동: "延禧洞", 신탄진: "新灘津", 가양동: "佳陽洞",
    판암동: "板岩洞", 대명동: "大明洞", 반월당: "半月堂", 침산동: "砧山洞",
    대현동: "大賢洞", 동명동: "東明洞", 첨단동: "尖端洞", 중앙동: "中央洞",
    괴정동: "槐亭洞", 장림동: "長林洞", 다대포: "多大浦",
    정선: "旌善", 동대신동: "東大新洞", 운림동: "雲林洞",
    청라동: "青蘿洞", 구월동: "九月洞",
    강구항: "江口港", 죽변: "竹辺", 청송: "青松", 용궁: "龍宮", 의성: "義城",
    지례: "知礼", 금오산: "金烏山", 상주: "尚州", 밀양: "密陽", 하동: "河東",
    남해: "南海", 함안: "咸安", 거제: "巨済", 창녕: "昌寧", 양산: "梁山",
    진해: "鎮海", 우도: "牛島", 남대문: "南大門", 한남동: "漢南洞",
                부안: "扶安", 진안: "鎮安", 고창: "高敞", 인제: "麟蹄",
    인사동: "仁寺洞", 이촌동: "二村洞", 반포동: "盤浦洞", 잠원동: "蠶院洞", 아미동: "峨嵋洞",
    보광동: "普光洞", 신사동: "新沙洞", 원서동: "苑西洞", 장성: "長城",
    삼산동: "三山洞", 장생포: "長生浦", 일산동: "日山洞", 의령: "宜寧", 함양: "咸陽", 산청: "山清", 합천: "陝川", "고성(경남)": "固城", "삼성동(서울)": "三成洞(ソウル)", 거창: "居昌", 나성동: "羅城洞", 용현동: "龍現洞", 숭의동: "崇義洞", 소래포구: "蘇萊浦口", 백령도: "白翎島",
    개항로: "開港路", 영종도: "永宗島", 부평: "富平", 주안: "朱安", 옥련동: "玉蓮洞",
    화평동: "花平洞", 강화: "江華", 교동도: "喬桐島", 계양: "桂陽", 달동: "達洞",
    전하동: "田下洞", 주전: "朱田", 포천: "抱川", 평택: "平沢", 곤지암: "昆池岩",
    동두천: "東豆川", 여주: "驪州", 이천: "利川", 가평: "加平", 성남: "城南",
    안양: "安養", 부천: "富川", 고양: "高陽", 제천: "堤川", 옥천: "沃川",
    진천: "鎮川", 영동: "永同", 괴산: "槐山", 보은: "報恩", 아산: "牙山",
    당진: "唐津", 홍성: "洪城", 청양: "青陽", 태안: "泰安", 부여: "扶余",
    예산: "礼山", 협재: "挟才", 함덕: "咸徳", 구좌: "旧左", 서귀포: "西帰浦",
    가능동: "佳陵洞", 녹양동: "緑楊洞", 호원동: "虎院洞", 장암동: "長岩洞",
    신곡동: "新谷洞", 금오동: "金梧洞", 자일동: "自逸洞", 산곡동: "山谷洞",
    낙양동: "洛陽洞", 고산동: "高山洞",
    "용현동(의정부)": "龍峴洞(議政府)", "민락동(의정부)": "民楽洞(議政府)",
    중문: "中文", 표선: "表善", 남원읍: "南原邑", 산방산: "山房山", 모슬포: "摹瑟浦", 용강동: "龍江洞", 후포항: "後浦港", 판교: "板橋",
    강진: "康津", 장흥: "長興", 함평: "咸平", 무안: "務安", 법성포: "法聖浦",
    구례: "求礼", 곡성: "谷城", 독천: "犢川", 진도: "珍島", 과역: "過駅", 완도: "莞島",
    음성: "陰城", 증평: "曽坪", 성안길: "城内通り", 수안보: "水安堡", 금산: "錦山",
    서천: "舒川", 장항: "長項", 해미: "海美", 간월도: "看月島", 병영: "兵営",
    무거동: "無去洞", 남창: "南倉", 남목: "南牧", 성안동: "城安洞",
    남영동: "南営洞", 방배동: "方背洞",
    논현동: "論峴洞", 성산동: "城山洞", 서초동: "瑞草洞", 현풍: "玄風" },
  zh: { 성수동: "圣水洞", 연남동: "延南洞", 을지로: "乙支路", 망원동: "望远洞",
    명동: "明洞", 종로: "钟路", 강남: "江南", 해운대: "海云台", 남천동: "南川洞",
    남산동: "南山洞", 은행동: "银行洞", 송정동: "松汀洞", 신포동: "新浦洞",
    전주: "全州", 속초: "束草", 제주시: "济州市",
    영등포: "永登浦", 여의도: "汝矣岛", 양평동: "杨坪洞", 의정부동: "议政府洞", 수원: "水原",
    면목동: "面牧洞", 수유동: "水踰洞", 창동: "仓洞", 상계동: "上溪洞",
    연신내: "延新内", 목동: "木洞", 화곡동: "禾谷洞", 구로동: "九老洞",
    가산동: "加山洞", 노량진: "鹭梁津", 신림동: "新林洞", 천호동: "千户洞",
    명지동: "鸣旨洞", 상인동: "上仁洞", 용산동: "龙山洞",
    언양: "彦阳", 세종: "世宗", 단양: "丹阳", 병천: "并川",
    고운동: "高云洞", 금남면: "锦南面", 연동면: "燕东面", 연서면: "燕西面",
    전의면: "全义面", 정자동: "亭子洞", 봉계: "凤溪", 간절곶: "艮绝串",
    공덕: "孔德", 신당동: "新堂洞", 삼각지: "三角地", 장충동: "奖忠洞",
    오장동: "五壮洞", 동대문: "东大门", 다동: "茶洞", 중동: "中洞(大田)",
    대흥동: "大兴洞", 중리동: "中里洞", 봉산동: "凤山洞", 달성공원: "达城公园",
    내당동: "内唐洞", 신암동: "新岩洞", 하빈: "河滨", 다사: "多斯",
    우암동: "牛岩洞", 기장: "机张", 민락동: "民乐洞", 연산동: "莲山洞",
    괘법동: "挂法洞", 구포: "龟浦", 시랑리: "侍郎里", 유동: "柳洞",
    지산동: "芝山洞", 말바우시장: "马岩市场",
    독립문: "独立门", 용두동: "龙头洞", 용문동: "龙门洞",
    삼선동: "三仙洞", 건대: "建大", 구의동: "九宜洞", 필동: "笔洞",
    이천동: "梨泉洞(大邱)", 온천동: "温泉洞", 야탑: "野塔",
    목포: "木浦", 담양: "潭阳", 경주: "庆州", 안동: "安东", 통영: "统营", 진주: "晋州",
    남포동: "南浦洞", 차이나타운: "中华街", 동인동: "东仁洞", 동성로: "东城路",
    안지랑: "安吉郎", 선화동: "宣化洞", 삼성동: "三省洞", 태평동: "太平洞",
    충장로: "忠壮路", 신정동: "新亭洞", 조치원: "鸟致院", 안성: "安城",
    강릉: "江陵", 군산: "群山", 여수: "丽水", 영도: "影岛", 구룡포: "九龙浦", 제기동: "祭基洞", 통인동: "通仁洞",
    춘천: "春川", 죽도동: "竹岛洞", 광양: "光阳", 마산: "马山", 개금동: "开琴洞",
    순천: "顺天", 범일동: "凡一洞", 부전동: "釜田洞", 서문동: "西门洞", 원주: "原州", 이태원: "梨泰院", 잠실: "蚕室", 고기동: "古基洞", 천안: "天安", 익산: "益山",
    황금동: "黄金洞", 서동: "西洞", 양양: "襄阳", 고성: "高城", 남산: "南山",
    모충동: "母忠洞", 충주: "忠州", 공주: "公州", 서산: "瑞山", 강경: "江景", 대천: "大川", 부강: "芙江",
    남원: "南原", 정읍: "井邑", 나주: "罗州", 해남: "海南", 벌교: "筏桥",
    애월: "涯月", 성산: "城山",
    상남동: "上南洞", 가포동: "加浦洞", 김해: "金海", 사천: "泗川",
    전포동: "田浦洞", 광안: "广安", 태화동: "太和洞",
    양림동: "杨林洞", 상무: "尚武", 환여동: "环汝洞", 영주: "荣州", 선산: "善山", 문경: "闻庆",
    범어동: "凡鱼洞", 칠성시장: "七星市场", 신매동: "新梅洞", 둔산동: "屯山洞",
    장대동: "长垈洞", 정동: "贞洞", 성남동: "城南洞", 동래: "东莱",
    청담: "清潭", 압구정: "狎鸥亭", 신성동: "新城洞", 수성못: "寿城池",
    만촌동: "晚村洞", 팔공산: "八公山", 신안동: "新安洞", 대인시장: "大仁市场",
    평동: "平洞", 봉선동: "凤仙洞", 반송동: "盘松洞", 대연동: "大渊洞",
    초량동: "草梁洞", 주례동: "周礼洞",
    홍대: "弘大", 신촌: "新村", 서울역: "首尔站", 삼청동: "三清洞",
    성북동: "城北洞", 연희동: "延禧洞", 신탄진: "新滩津", 가양동: "佳阳洞",
    판암동: "板岩洞", 대명동: "大明洞", 반월당: "半月堂", 침산동: "砧山洞",
    대현동: "大贤洞", 동명동: "东明洞", 첨단동: "尖端洞", 중앙동: "中央洞",
    괴정동: "槐亭洞", 장림동: "长林洞", 다대포: "多大浦",
    정선: "旌善", 동대신동: "东大新洞", 운림동: "云林洞",
    청라동: "青萝洞", 구월동: "九月洞",
    강구항: "江口港", 죽변: "竹边", 청송: "青松", 용궁: "龙宫", 의성: "义城",
    지례: "知礼", 금오산: "金乌山", 상주: "尚州", 밀양: "密阳", 하동: "河东",
    남해: "南海", 함안: "咸安", 거제: "巨济", 창녕: "昌宁", 양산: "梁山",
    진해: "镇海", 우도: "牛岛", 남대문: "南大门", 한남동: "汉南洞",
                부안: "扶安", 진안: "镇安", 고창: "高敞", 인제: "麟蹄",
    인사동: "仁寺洞", 이촌동: "二村洞", 반포동: "盘浦洞", 잠원동: "蚕院洞", 아미동: "峨嵋洞",
    보광동: "普光洞", 신사동: "新沙洞", 원서동: "苑西洞", 장성: "长城",
    삼산동: "三山洞", 장생포: "长生浦", 일산동: "日山洞", 의령: "宜宁", 함양: "咸阳", 산청: "山清", 합천: "陕川", "고성(경남)": "固城", "삼성동(서울)": "三成洞(首尔)", 거창: "居昌", 나성동: "罗城洞", 용현동: "龙现洞", 숭의동: "崇义洞", 소래포구: "苏莱浦口", 백령도: "白翎岛",
    개항로: "开港路", 영종도: "永宗岛", 부평: "富平", 주안: "朱安", 옥련동: "玉莲洞",
    화평동: "花平洞", 강화: "江华", 교동도: "乔桐岛", 계양: "桂阳", 달동: "达洞",
    전하동: "田下洞", 주전: "朱田", 포천: "抱川", 평택: "平泽", 곤지암: "昆池岩",
    동두천: "东豆川", 여주: "骊州", 이천: "利川", 가평: "加平", 성남: "城南",
    안양: "安养", 부천: "富川", 고양: "高阳", 제천: "堤川", 옥천: "沃川",
    진천: "镇川", 영동: "永同", 괴산: "槐山", 보은: "报恩", 아산: "牙山",
    당진: "唐津", 홍성: "洪城", 청양: "青阳", 태안: "泰安", 부여: "扶余",
    예산: "礼山", 협재: "挟才", 함덕: "咸德", 구좌: "旧左", 서귀포: "西归浦",
    가능동: "佳陵洞", 녹양동: "绿杨洞", 호원동: "虎院洞", 장암동: "长岩洞",
    신곡동: "新谷洞", 금오동: "金梧洞", 자일동: "自逸洞", 산곡동: "山谷洞",
    낙양동: "洛阳洞", 고산동: "高山洞",
    "용현동(의정부)": "龙岘洞(议政府)", "민락동(의정부)": "民乐洞(议政府)",
    중문: "中文", 표선: "表善", 남원읍: "南原邑", 산방산: "山房山", 모슬포: "摹瑟浦", 용강동: "龙江洞", 후포항: "后浦港", 판교: "板桥",
    강진: "康津", 장흥: "長興", 함평: "咸平", 무안: "務安", 법성포: "法聖浦",
    구례: "求礼", 곡성: "谷城", 독천: "犢川", 진도: "珍島", 과역: "過駅", 완도: "莞島",
    음성: "陰城", 증평: "曽坪", 성안길: "城内通り", 수안보: "水安堡", 금산: "錦山",
    서천: "舒川", 장항: "長項", 해미: "海美", 간월도: "看月島", 병영: "兵営",
    무거동: "無去洞", 남창: "南倉", 남목: "南牧", 성안동: "城安洞",
    남영동: "南営洞", 방배동: "方背洞",
    논현동: "論峴洞", 성산동: "城山洞", 서초동: "瑞草洞", 현풍: "玄風" },
  zhTW: { 성수동: "聖水洞", 연남동: "延南洞", 을지로: "乙支路", 망원동: "望遠洞",
    명동: "明洞", 종로: "鍾路", 강남: "江南", 해운대: "海雲台", 남천동: "南川洞",
    남산동: "南山洞", 은행동: "銀行洞", 송정동: "松汀洞", 신포동: "新浦洞",
    전주: "全州", 속초: "束草", 제주시: "濟州市",
    영등포: "永登浦", 여의도: "汝矣島", 양평동: "楊坪洞", 의정부동: "議政府洞", 수원: "水原",
    면목동: "面牧洞", 수유동: "水踰洞", 창동: "倉洞", 상계동: "上溪洞",
    연신내: "延新內", 목동: "木洞", 화곡동: "禾谷洞", 구로동: "九老洞",
    가산동: "加山洞", 노량진: "鷺梁津", 신림동: "新林洞", 천호동: "千戶洞",
    명지동: "鳴旨洞", 상인동: "上仁洞", 용산동: "龍山洞",
    언양: "彥陽", 세종: "世宗", 단양: "丹陽", 병천: "並川",
    고운동: "高雲洞", 금남면: "錦南面", 연동면: "燕東面", 연서면: "燕西面",
    전의면: "全義面", 정자동: "亭子洞", 봉계: "鳳溪", 간절곶: "艮絕串",
    공덕: "孔德", 신당동: "新堂洞", 삼각지: "三角地", 장충동: "獎忠洞",
    오장동: "五壯洞", 동대문: "東大門", 다동: "茶洞", 중동: "中洞(大田)",
    대흥동: "大興洞", 중리동: "中里洞", 봉산동: "鳳山洞", 달성공원: "達城公園",
    내당동: "內唐洞", 신암동: "新岩洞", 하빈: "河濱", 다사: "多斯",
    우암동: "牛岩洞", 기장: "機張", 민락동: "民樂洞", 연산동: "蓮山洞",
    괘법동: "掛法洞", 구포: "龜浦", 시랑리: "侍郎里", 유동: "柳洞",
    지산동: "芝山洞", 말바우시장: "馬岩市場",
    독립문: "獨立門", 용두동: "龍頭洞", 용문동: "龍門洞",
    삼선동: "三仙洞", 건대: "建大", 구의동: "九宜洞", 필동: "筆洞",
    이천동: "梨泉洞(大邱)", 온천동: "溫泉洞", 야탑: "野塔",
    목포: "木浦", 담양: "潭陽", 경주: "慶州", 안동: "安東", 통영: "統營", 진주: "晉州",
    남포동: "南浦洞", 차이나타운: "中華街", 동인동: "東仁洞", 동성로: "東城路",
    안지랑: "安吉郎", 선화동: "宣化洞", 삼성동: "三省洞", 태평동: "太平洞",
    충장로: "忠壯路", 신정동: "新亭洞", 조치원: "鳥致院", 안성: "安城",
    강릉: "江陵", 군산: "群山", 여수: "麗水", 영도: "影島", 구룡포: "九龍浦", 제기동: "祭基洞", 통인동: "通仁洞",
    춘천: "春川", 죽도동: "竹島洞", 광양: "光陽", 마산: "馬山", 개금동: "開琴洞",
    순천: "順天", 범일동: "凡一洞", 부전동: "釜田洞", 서문동: "西門洞", 원주: "原州", 이태원: "梨泰院", 잠실: "蠶室", 고기동: "古基洞", 천안: "天安", 익산: "益山",
    황금동: "黃金洞", 서동: "西洞", 양양: "襄陽", 고성: "高城", 남산: "南山",
    모충동: "母忠洞", 충주: "忠州", 공주: "公州", 서산: "瑞山", 강경: "江景", 대천: "大川", 부강: "芙江",
    남원: "南原", 정읍: "井邑", 나주: "羅州", 해남: "海南", 벌교: "筏橋",
    애월: "涯月", 성산: "城山",
    상남동: "上南洞", 가포동: "加浦洞", 김해: "金海", 사천: "泗川",
    전포동: "田浦洞", 광안: "廣安", 태화동: "太和洞",
    양림동: "楊林洞", 상무: "尚武", 환여동: "環汝洞", 영주: "榮州", 선산: "善山", 문경: "聞慶",
    범어동: "凡魚洞", 칠성시장: "七星市場", 신매동: "新梅洞", 둔산동: "屯山洞",
    장대동: "長垈洞", 정동: "貞洞", 성남동: "城南洞", 동래: "東萊",
    청담: "清潭", 압구정: "狎鴎亭", 신성동: "新城洞", 수성못: "壽城池",
    만촌동: "晚村洞", 팔공산: "八公山", 신안동: "新安洞", 대인시장: "大仁市場",
    평동: "平洞", 봉선동: "鳳仙洞", 반송동: "盤松洞", 대연동: "大淵洞",
    초량동: "草梁洞", 주례동: "周禮洞",
    홍대: "弘大", 신촌: "新村", 서울역: "首爾站", 삼청동: "三清洞",
    성북동: "城北洞", 연희동: "延禧洞", 신탄진: "新灘津", 가양동: "佳陽洞",
    판암동: "板岩洞", 대명동: "大明洞", 반월당: "半月堂", 침산동: "砧山洞",
    대현동: "大賢洞", 동명동: "東明洞", 첨단동: "尖端洞", 중앙동: "中央洞",
    괴정동: "槐亭洞", 장림동: "長林洞", 다대포: "多大浦",
    정선: "旌善", 동대신동: "東大新洞", 운림동: "雲林洞",
    청라동: "青蘿洞", 구월동: "九月洞",
    강구항: "江口港", 죽변: "竹邊", 청송: "青松", 용궁: "龍宮", 의성: "義城",
    지례: "知禮", 금오산: "金烏山", 상주: "尚州", 밀양: "密陽", 하동: "河東",
    남해: "南海", 함안: "咸安", 거제: "巨濟", 창녕: "昌寧", 양산: "梁山",
    진해: "鎮海", 우도: "牛島", 남대문: "南大門", 한남동: "漢南洞",
                부안: "扶安", 진안: "鎮安", 고창: "高敞", 인제: "麟蹄",
    인사동: "仁寺洞", 이촌동: "二村洞", 반포동: "盤浦洞", 잠원동: "蠶院洞", 아미동: "峨嵋洞",
    보광동: "普光洞", 신사동: "新沙洞", 원서동: "苑西洞", 장성: "長城",
    삼산동: "三山洞", 장생포: "長生浦", 일산동: "日山洞", 의령: "宜寧", 함양: "咸陽", 산청: "山清", 합천: "陝川", "고성(경남)": "固城", "삼성동(서울)": "三成洞(首爾)", 거창: "居昌", 나성동: "羅城洞", 용현동: "龍現洞", 숭의동: "崇義洞", 소래포구: "蘇萊浦口", 백령도: "白翎島",
    개항로: "開港路", 영종도: "永宗島", 부평: "富平", 주안: "朱安", 옥련동: "玉蓮洞",
    화평동: "花平洞", 강화: "江華", 교동도: "喬桐島", 계양: "桂陽", 달동: "達洞",
    전하동: "田下洞", 주전: "朱田", 포천: "抱川", 평택: "平澤", 곤지암: "昆池岩",
    동두천: "東豆川", 여주: "驪州", 이천: "利川", 가평: "加平", 성남: "城南",
    안양: "安養", 부천: "富川", 고양: "高陽", 제천: "堤川", 옥천: "沃川",
    진천: "鎮川", 영동: "永同", 괴산: "槐山", 보은: "報恩", 아산: "牙山",
    당진: "唐津", 홍성: "洪城", 청양: "青陽", 태안: "泰安", 부여: "扶餘",
    예산: "禮山", 협재: "挾才", 함덕: "咸德", 구좌: "舊左", 서귀포: "西歸浦",
    가능동: "佳陵洞", 녹양동: "綠楊洞", 호원동: "虎院洞", 장암동: "長岩洞",
    신곡동: "新谷洞", 금오동: "金梧洞", 자일동: "自逸洞", 산곡동: "山谷洞",
    낙양동: "洛陽洞", 고산동: "高山洞",
    "용현동(의정부)": "龍峴洞(議政府)", "민락동(의정부)": "民樂洞(議政府)",
    중문: "中文", 표선: "表善", 남원읍: "南原邑", 산방산: "山房山", 모슬포: "摹瑟浦", 용강동: "龍江洞", 후포항: "後浦港", 판교: "板橋",
    강진: "康津", 장흥: "長興", 함평: "咸平", 무안: "務安", 법성포: "法聖浦",
    구례: "求礼", 곡성: "谷城", 독천: "犢川", 진도: "珍島", 과역: "過駅", 완도: "莞島",
    음성: "陰城", 증평: "曽坪", 성안길: "城内通り", 수안보: "水安堡", 금산: "錦山",
    서천: "舒川", 장항: "長項", 해미: "海美", 간월도: "看月島", 병영: "兵営",
    무거동: "無去洞", 남창: "南倉", 남목: "南牧", 성안동: "城安洞",
    남영동: "南営洞", 방배동: "方背洞",
    논현동: "論峴洞", 성산동: "城山洞", 서초동: "瑞草洞", 현풍: "玄風" },
};
// 🔗 SEO 랜딩페이지(nb: 접두사, server/seo-districts.js·server/catalog.js NEIGHBORHOODS와
//    짝) 전용 표시 이름 — REGION_TREE에 없는 값이라 아래 REGION_LABELS 사전에 없으면
//    그대로 "nb:hongdae"가 화면에 떴다(2026-09-08, 플레이라이트로 모바일 화면 찍어 보다
//    발견). 사람이 고르는 화면(지역 시트)에는 나오지 않고 외국인 대상 SEO 링크로 들어올
//    때만 쓰이는 값이라 12개 언어 전부 번역해 둘 만큼 크지 않다 — 영어 하나로 통일한다.
const NB_LABELS = {
  "nb:hongdae": "Hongdae", "nb:itaewon": "Itaewon", "nb:gangnam": "Gangnam",
  "nb:bukchon": "Bukchon", "nb:euljiro": "Euljiro", "nb:gwangjang-market": "Gwangjang Market",
  "nb:seomyeon": "Seomyeon", "nb:haeundae": "Haeundae", "nb:jeonju-hanok": "Jeonju Hanok Village",
};
function regionLabel(rg, lang) {
  if (NB_LABELS[rg]) return NB_LABELS[rg];
  // 🏮 **남대문로1~5가 한국어 표시만 줄인다** (2026-08-26 사용자 지적: "남대문 통합하고
  //    표시해 1~5" — 화면엔 "남대문" 칩과 "남대문로1가"~"남대문로5가" 칩이 따로 흩어져
  //    있어서, 그중 "남대문"만 눌러 보면 4곳만 나와 발굴이 덜 된 줄 알았다. 실제로는
  //    다섯 동에 66곳이 있는데 표시가 갈라져 있었을 뿐이다.
  //    ⚠️ 열쇠(region 값)는 절대 안 바꾼다 — 데이터 조인 키라 바꾸면 곳들이 다 떨어져
  //    나간다. **보여주는 글자만** "남대문1가"~"남대문5가"로 줄여 한눈에 한 가족으로
  //    보이게 한다. REGION_TREE 순서도 다섯 동을 붙여 뒀다(아래).
  if (lang === "ko") return REGION_LABELS_KO_SHORT[rg] || rg;
  return (REGION_LABELS[lang] && REGION_LABELS[lang][rg]) || REGION_LABELS.en[rg] || rg;
}
const REGION_LABELS_KO_SHORT = {
  "남대문로1가": "남대문1가", "남대문로2가": "남대문2가", "남대문로3가": "남대문3가",
  "남대문로4가": "남대문4가", "남대문로5가": "남대문5가",
};
// 📍 **괄호를 뗀 짧은 표시** — "민락동(의정부)" → "민락동" (사용자 요청 2026-07-26)
//
//   왜 괄호가 붙어 있나: region 값은 앱 전체에서 쓰는 **열쇠(key)** 라 이름이 겹치면 안 된다.
//   부산에도 민락동, 인천에도 용현동이 있어서 의정부 것에 "(의정부)"를 붙여 구분했다.
//   👉 **열쇠는 그대로 두고 보여주는 글자만 뗀다.** 이름을 진짜로 바꾸면 부산·인천 것과 섞인다.
//
//   어디에 쓰나 — **이미 어느 시·군인지 아는 자리**에서만 쓴다:
//     · 위치 고르기의 동네 격자 (방금 '의정부시'를 눌러서 들어온 화면)
//     · 동네 칩 줄 (한 시·도 안의 동네만 늘어놓는 줄)
//     · 위치 버튼 (그 고르기로 정한 값을 그대로 보여주는 자리)
//   ⚠️ **가게 카드에는 쓰지 않는다.** 전국 목록·검색 결과에서는 부산 민락동과
//      의정부 민락동이 한 화면에 같이 나올 수 있어 괄호가 있어야 구별된다.
function regionShortLabel(rg, lang) {
  return String(regionLabel(rg, lang)).replace(/\s*[(（][^)）]*[)）]\s*$/, "");
}

// "전국 전체" 표기 (기본 지역값 "all") — 12개 언어
const ALL_REGION_LABELS = {
  ko: "전국 전체", en: "All Korea", ja: "全国", zh: "全国", zhTW: "全國",
  es: "Toda Corea", fr: "Toute la Corée", de: "Ganz Korea",
  vi: "Toàn quốc", th: "ทั่วประเทศ", ru: "Вся Корея", id: "Seluruh Korea",
};
function allRegionLabel(lang) { return ALL_REGION_LABELS[lang] || ALL_REGION_LABELS.en; }

// 🚶 K-Street(동네 산책로·시장·축제 안내 앱) 연결 배너 문구 — 12개 언어 (2026-09-09).
//   Kfood는 25,369곳으로 밥집은 많지만 "먹고 나서 뭘 볼까"는 안 알려 준다. K-Street는
//   반대로 그 동네 산책로·시장은 많이 아는데 밥집이 적다(307곳) — 서로의 빈 자리를 채운다.
//   ⚠️ 서울 25개 구만 연결한다. K-Street가 확인해 준 건 서울 구별 페이지 25장뿐이라
//      (2026-09-09 저쪽이 실제로 GitHub 러너에서 열어 200 확인), 없는 도시로 링크를
//      걸면 K-Street가 404를 준다 — "빈 동네로는 링크를 아예 안 그린다"는 이 앱의
//      원칙(공유 버튼과 같은 규칙)과 같다.
const STREET_BANNER_LABELS = {
  ko: "이 근처 산책로·시장 둘러보기", en: "Explore nearby walking trails & markets",
  ja: "近くの散歩道・市場を見る", zh: "附近的散步道和市场", zhTW: "附近的散步道和市場",
  es: "Explora rutas y mercados cercanos", fr: "Découvrir les sentiers et marchés à proximité",
  de: "Nahegelegene Spazierwege & Märkte entdecken", vi: "Khám phá đường dạo bộ & chợ gần đây",
  th: "สำรวจเส้นทางเดินและตลาดใกล้เคียง", ru: "Изучите ближайшие тропы и рынки",
  id: "Jelajahi jalur jalan kaki & pasar terdekat",
};
function streetBannerLabel(lang) { return STREET_BANNER_LABELS[lang] || STREET_BANNER_LABELS.en; }

// 📍 지역 선택 버튼의 기본 표시(아직 지역을 안 골랐을 때) — "전국 전체" 대신 "위치"로 표기
// (사용자 결정 2026-07-22: 버튼이 '위치를 고르는 버튼'임을 직관적으로 알리기 위함)
const REGION_BTN_LABELS = {
  ko: "위치", en: "Location", ja: "場所", zh: "位置", zhTW: "位置",
  es: "Ubicación", fr: "Lieu", de: "Ort",
  vi: "Vị trí", th: "ตำแหน่ง", ru: "Место", id: "Lokasi",
};
function regionBtnLabel(lang) { return REGION_BTN_LABELS[lang] || REGION_BTN_LABELS.en; }

// "서울 전체", "경기도 전체"처럼 시·도 단위 전체 선택 라벨 — 12개 언어 (사용자 요청 2026-07-22)
const CITY_ALL_FMT = {
  ko: (n) => n + " 전체", en: (n) => "All " + n, ja: (n) => n + "全体", zh: (n) => n + "全部", zhTW: (n) => n + "全部",
  es: (n) => "Todo " + n, fr: (n) => "Tout " + n, de: (n) => "Ganz " + n,
  vi: (n) => "Toàn " + n, th: (n) => n + "ทั้งหมด", ru: (n) => "Весь " + n, id: (n) => "Seluruh " + n,
};
function cityAllLabel(city, lang) { return (CITY_ALL_FMT[lang] || CITY_ALL_FMT.en)(areaLabel(city, lang)); }
// "중구 전체", "강동구 전체"처럼 **구·군 단위** 전체 선택 라벨 (사용자 요청 2026-07-26).
//   그전에는 시·도 단계에만 '전체'가 있어서, 대전을 통째로 보거나 은행동 하나만 보는 것 사이에
//   중간이 없었다. 큰 도시(서울 강동구, 대전 중구)에서는 이 중간이 실제로 가장 자주 필요하다.
//   라벨 형식은 시·도 것과 같은 걸 쓴다 — 사용자에게는 같은 뜻이라 표현이 갈리면 안 된다.
function districtAllLabel(district, lang) { return (CITY_ALL_FMT[lang] || CITY_ALL_FMT.en)(areaLabel(district, lang)); }

// 찜 목록이 비었을 때 안내 문구 — 12개 언어 (쿠팡이츠식 찜 기능, 사용자 요청 2026-07-22)
const FAV_EMPTY_LABELS = {
  ko: "아직 찜한 맛집이 없어요. 카드의 ♥를 눌러 저장하세요.",
  en: "No favorites yet — tap ♥ on a card to save it.",
  ja: "まだお気に入りがありません。カードの♥をタップして保存。",
  zh: "还没有收藏。点击卡片上的♥即可保存。",
  zhTW: "還沒有收藏。點擊卡片上的♥即可儲存。",
  es: "Aún no hay favoritos. Toca ♥ en una tarjeta para guardar.",
  fr: "Aucun favori. Touchez ♥ sur une carte pour l'enregistrer.",
  de: "Noch keine Favoriten. Tippe auf ♥, um zu speichern.",
  vi: "Chưa có mục yêu thích. Nhấn ♥ trên thẻ để lưu.",
  th: "ยังไม่มีรายการโปรด แตะ ♥ บนการ์ดเพื่อบันทึก",
  ru: "Пока нет избранного. Нажмите ♥ на карточке.",
  id: "Belum ada favorit. Ketuk ♥ pada kartu untuk menyimpan.",
};
function favEmptyLabel(lang) { return FAV_EMPTY_LABELS[lang] || FAV_EMPTY_LABELS.en; }

// 상세 화면 '블로그 후기' 섹션 라벨 — 12개 언어 (사용자 요청 2026-07-22)
const BLOG_SECTION_LABELS = {
  ko: { title: "블로그 후기", more: "네이버 블로그에서 더 보기" },
  en: { title: "Blog Reviews", more: "See more on Naver Blog" },
  ja: { title: "ブログレビュー", more: "NAVERブログでもっと見る" },
  zh: { title: "博客评价", more: "在NAVER博客查看更多" },
  zhTW: { title: "部落格評價", more: "在NAVER部落格查看更多" },
  es: { title: "Reseñas de blogs", more: "Ver más en Naver Blog" },
  fr: { title: "Avis de blogs", more: "Voir plus sur Naver Blog" },
  de: { title: "Blog-Bewertungen", more: "Mehr auf Naver Blog" },
  vi: { title: "Đánh giá blog", more: "Xem thêm trên Naver Blog" },
  th: { title: "รีวิวบล็อก", more: "ดูเพิ่มเติมใน Naver Blog" },
  ru: { title: "Обзоры блогов", more: "Ещё в Naver Blog" },
  id: { title: "Ulasan blog", more: "Lihat lainnya di Naver Blog" },
};
function blogSection(lang) { return BLOG_SECTION_LABELS[lang] || BLOG_SECTION_LABELS.en; }

// 🌐 **블로그 글은 한국어다 — 번역해 읽는 법을 알려 준다** (2026-08-06 사용자 요청,
//    화면 캡처 3장으로 흐름 확인: 링크 열기 → ⋮ → 번역… → 「페이지 번역됨」).
//
//   왜 필요한가: 이 앱의 근거는 **한국인이 쓴 네이버 블로그 글**이다. 손님이 링크를 누르면
//   한국어 화면이 그대로 뜨는데, 브라우저에 번역 기능이 있다는 걸 모르면 **거기서 끝난다.**
//   근거를 보여 주는 것이 이 앱의 존재 이유인데 그 근거가 안 읽히면 아무 소용이 없다.
//
//   ⚠️ 여기 적는 것은 **브라우저 기능**이라 우리가 번역하지 않는다 — 손님이 직접 누른다.
//      기기마다 자리가 달라 안드로이드·아이폰을 나눠 적는다(캡처는 안드로이드 크롬).
//   ⚠️ 접어 둔다. 늘 펼쳐 두면 블로그 목록보다 안내가 더 커진다.
//   📱 **도착 안내 팝업과 같은 전체화면 안내로 만든다** (2026-08-06 사용자 지시:
//      "번역 설정 들어가서 나라별 언어 바꿀 수 있다는 안내를 **도착안내팝업처럼** 만들어").
//      처음엔 한 줄 접힘으로 만들었는데, 그러면 **가장 중요한 3단계(⋮ → 번역… → ⚙ 다른 언어)가
//      작은 글씨로 묻힌다.** 도착 안내(ArrivalGuideScreen)와 같은 급의 화면이 맞다 —
//      손님이 처음 부딪히는 벽이고, 이 벽을 못 넘으면 이 앱의 근거가 통째로 안 읽힌다.
const BLOG_TRANSLATE_GUIDE = {
  ko: { hint: "블로그가 한국어로 열려요 — 번역해서 읽는 법", title: "블로그 번역해서 읽기",
    intro: "후기는 한국인이 쓴 글이라 한국어로 열려요. 브라우저 번역으로 내 언어로 바꿔 읽을 수 있어요.",
    steps: [["⋮", "블로그 창에서 점 세 개를 누르세요", "오른쪽 위 모서리에 있어요"],
            ["🌐", "‘번역…’을 고르세요", "페이지가 통째로 번역돼요"],
            ["⚙️", "언어는 설정에서 바꿔요", "번역 막대의 ⚙ → ‘다른 언어’에서 나라별 언어를 고르세요"]],
    barWord: "한국어",
    menu: "번역…",
    ios: "아이폰 사파리라면: 주소창의 AA → ‘웹사이트 번역’", note: "번역은 브라우저 기능이라 무료예요." },
  en: { hint: "Blogs open in Korean — how to translate them", title: "Read blogs in your language",
    intro: "Reviews are written by Koreans, so they open in Korean. Your browser can translate the whole page.",
    steps: [["⋮", "Tap the three dots in the blog window", "Top-right corner"],
            ["🌐", "Choose ‘Translate…’", "The whole page gets translated"],
            ["⚙️", "Change the language in settings", "⚙ on the translate bar → ‘Choose another language’"]],
    barWord: "Korean",
    menu: "Translate…",
    ios: "On iPhone Safari: tap AA in the address bar → ‘Translate Website’", note: "Translation is a free browser feature." },
  ja: { hint: "ブログは韓国語で開きます — 翻訳して読む方法", title: "ブログを自分の言語で読む",
    intro: "レビューは韓国人が書いた記事なので韓国語で開きます。ブラウザでページ全体を翻訳できます。",
    steps: [["⋮", "ブログ画面の点三つをタップ", "右上にあります"],
            ["🌐", "「翻訳…」を選ぶ", "ページ全体が翻訳されます"],
            ["⚙️", "言語は設定で変えられます", "翻訳バーの ⚙ →「別の言語」で国ごとの言語を選べます"]],
    barWord: "韓国語",
    menu: "翻訳…",
    ios: "iPhone Safari の場合: アドレスバーの AA →「Web サイトを翻訳」", note: "翻訳はブラウザの無料機能です。" },
  zh: { hint: "博客以韩语打开 — 翻译阅读方法", title: "用你的语言阅读博客",
    intro: "点评由韩国人撰写，因此以韩语打开。浏览器可翻译整个页面。",
    steps: [["⋮", "点击博客窗口右上角的三个点", "在右上角"],
            ["🌐", "选择“翻译…”", "整页都会被翻译"],
            ["⚙️", "在设置中更改语言", "翻译栏的 ⚙ →“选择其他语言”"]],
    barWord: "韩语",
    menu: "翻译…",
    ios: "iPhone Safari：点地址栏的 AA →“翻译网站”", note: "翻译是浏览器的免费功能。" },
  zhTW: { hint: "部落格以韓文開啟 — 翻譯閱讀方法", title: "用你的語言閱讀部落格",
    intro: "評論由韓國人撰寫，因此以韓文開啟。瀏覽器可翻譯整個頁面。",
    steps: [["⋮", "點部落格視窗右上角的三個點", "在右上角"],
            ["🌐", "選擇「翻譯…」", "整頁都會被翻譯"],
            ["⚙️", "在設定中更改語言", "翻譯列的 ⚙ →「選擇其他語言」"]],
    barWord: "韓文",
    menu: "翻譯…",
    ios: "iPhone Safari：點網址列的 AA →「翻譯網站」", note: "翻譯是瀏覽器的免費功能。" },
  es: { hint: "Los blogs se abren en coreano — cómo traducirlos", title: "Lee los blogs en tu idioma",
    intro: "Las reseñas las escriben coreanos, así que se abren en coreano. Tu navegador puede traducir toda la página.",
    steps: [["⋮", "Toca los tres puntos en la ventana del blog", "Arriba a la derecha"],
            ["🌐", "Elige ‘Traducir…’", "Se traduce toda la página"],
            ["⚙️", "Cambia el idioma en ajustes", "⚙ en la barra de traducción → ‘Elegir otro idioma’"]],
    barWord: "Coreano",
    menu: "Traducir…",
    ios: "En Safari (iPhone): AA en la barra de direcciones → ‘Traducir sitio web’", note: "La traducción es una función gratuita del navegador." },
  fr: { hint: "Les blogs s'ouvrent en coréen — comment les traduire", title: "Lire les blogs dans votre langue",
    intro: "Les avis sont écrits par des Coréens, donc en coréen. Votre navigateur peut traduire toute la page.",
    steps: [["⋮", "Appuyez sur les trois points dans la fenêtre du blog", "En haut à droite"],
            ["🌐", "Choisissez « Traduire… »", "Toute la page est traduite"],
            ["⚙️", "Changez la langue dans les réglages", "⚙ sur la barre de traduction → « Choisir une autre langue »"]],
    barWord: "Coréen",
    menu: "Traduire…",
    ios: "Sur Safari (iPhone) : AA dans la barre d'adresse → « Traduire le site »", note: "La traduction est une fonction gratuite du navigateur." },
  de: { hint: "Blogs öffnen auf Koreanisch — so übersetzen Sie sie", title: "Blogs in Ihrer Sprache lesen",
    intro: "Die Bewertungen stammen von Koreanern und öffnen auf Koreanisch. Ihr Browser kann die ganze Seite übersetzen.",
    steps: [["⋮", "Tippen Sie im Blog-Fenster auf die drei Punkte", "Oben rechts"],
            ["🌐", "Wählen Sie „Übersetzen…“", "Die ganze Seite wird übersetzt"],
            ["⚙️", "Sprache in den Einstellungen ändern", "⚙ in der Übersetzungsleiste → „Andere Sprache“"]],
    barWord: "Koreanisch",
    menu: "Übersetzen…",
    ios: "iPhone Safari: AA in der Adressleiste → „Website übersetzen“", note: "Übersetzen ist eine kostenlose Browser-Funktion." },
  vi: { hint: "Blog mở bằng tiếng Hàn — cách dịch để đọc", title: "Đọc blog bằng ngôn ngữ của bạn",
    intro: "Bài đánh giá do người Hàn viết nên mở bằng tiếng Hàn. Trình duyệt có thể dịch cả trang.",
    steps: [["⋮", "Chạm ba chấm trong cửa sổ blog", "Ở góc trên bên phải"],
            ["🌐", "Chọn ‘Dịch…’", "Cả trang sẽ được dịch"],
            ["⚙️", "Đổi ngôn ngữ trong cài đặt", "⚙ trên thanh dịch → ‘Chọn ngôn ngữ khác’"]],
    barWord: "Tiếng Hàn",
    menu: "Dịch…",
    ios: "Safari trên iPhone: chạm AA ở thanh địa chỉ → ‘Dịch trang web’", note: "Dịch là tính năng miễn phí của trình duyệt." },
  th: { hint: "บล็อกเปิดเป็นภาษาเกาหลี — วิธีแปลอ่าน", title: "อ่านบล็อกเป็นภาษาของคุณ",
    intro: "รีวิวเขียนโดยคนเกาหลี จึงเปิดเป็นภาษาเกาหลี เบราว์เซอร์แปลทั้งหน้าให้ได้",
    steps: [["⋮", "แตะจุดสามจุดในหน้าต่างบล็อก", "มุมขวาบน"],
            ["🌐", "เลือก ‘แปล…’", "ทั้งหน้าจะถูกแปล"],
            ["⚙️", "เปลี่ยนภาษาในการตั้งค่า", "⚙ บนแถบแปล → ‘เลือกภาษาอื่น’"]],
    barWord: "เกาหลี",
    menu: "แปล…",
    ios: "Safari บน iPhone: แตะ AA ในแถบที่อยู่ → ‘แปลเว็บไซต์’", note: "การแปลเป็นฟีเจอร์ฟรีของเบราว์เซอร์" },
  ru: { hint: "Блоги открываются на корейском — как перевести", title: "Читайте блоги на своём языке",
    intro: "Отзывы написаны корейцами, поэтому открываются на корейском. Браузер может перевести всю страницу.",
    steps: [["⋮", "Нажмите три точки в окне блога", "Вверху справа"],
            ["🌐", "Выберите «Перевести…»", "Переведётся вся страница"],
            ["⚙️", "Смените язык в настройках", "⚙ на панели перевода → «Другой язык»"]],
    barWord: "Корейский",
    menu: "Перевести…",
    ios: "Safari на iPhone: AA в адресной строке → «Перевести сайт»", note: "Перевод — бесплатная функция браузера." },
  id: { hint: "Blog terbuka dalam bahasa Korea — cara menerjemahkan", title: "Baca blog dalam bahasamu",
    intro: "Ulasan ditulis orang Korea, jadi terbuka dalam bahasa Korea. Peramban bisa menerjemahkan seluruh halaman.",
    steps: [["⋮", "Ketuk tiga titik di jendela blog", "Pojok kanan atas"],
            ["🌐", "Pilih ‘Terjemahkan…’", "Seluruh halaman diterjemahkan"],
            ["⚙️", "Ganti bahasa di pengaturan", "⚙ di bilah terjemahan → ‘Pilih bahasa lain’"]],
    barWord: "Korea",
    menu: "Terjemahkan…",
    ios: "Safari iPhone: ketuk AA di bilah alamat → ‘Terjemahkan Situs’", note: "Terjemahan adalah fitur gratis peramban." },
};
function blogTranslateGuide(lang) { return BLOG_TRANSLATE_GUIDE[lang] || BLOG_TRANSLATE_GUIDE.en; }

// 🖼️ **어디를 누르는지 그림으로 보여 준다** (2026-08-06 사용자 지시: "이미지를 비슷하게
//    구현해 위치를 친절히 설명했으면 좋겠어"). 사용자가 준 캡처는 브라우저 화면에 빨간 동그라미로
//    자리를 표시한 것이었다 — 글로만 "오른쪽 위"라고 적으면 **손님은 여전히 못 찾는다.**
//
//   ⚠️ **남의 블로그 화면을 캡처해 쓰지 않는다** — 저작권 문제이고(CLAUDE.md '타사 사진 금지'),
//      브라우저가 바뀌면 그림이 거짓말이 된다. 그래서 **직접 그린 SVG**로 모양만 흉내 낸다.
//   ⚠️ 색은 전부 CSS 변수(COLORS)를 쓴다 — 다크 모드에서 그림만 하얗게 뜨면 안 된다.
// 🚨 **함수여야 한다. 상수로 두면 앱 전체가 안 뜬다** (2026-08-06에 실제로 죽였다).
//
//    처음엔 `const RING = { stroke: COLORS.pink, … }`로 적었다. 문법도 멀쩡하고
//    `node --check`도 통과하고 빌드도 성공한다. 그런데 **COLORS는 이 파일 3,441번째 줄**에
//    있고 이 줄은 1,049번째다. const는 정의 전에 읽으면 그 자리에서 터진다(TDZ).
//    이 줄은 **파일을 불러오는 순간** 실행되므로 → `Cannot access 'COLORS' before
//    initialization` → 리액트가 시작도 못 하고 **화면이 하얗게 빈다.**
//
//    ⚠️ 어떤 검사로도 안 잡혔다: 문법 검사·빌드·감사 전부 통과했고, 앱을 열어야만 보인다.
//       그래서 화면을 고친 뒤에는 **브라우저로 실제로 띄워 보는 것**이 유일한 확인이다.
//    → 함수로 두면 COLORS를 **그림을 그릴 때**(= 모듈 평가가 끝난 뒤) 읽으므로 안전하다.
const ring = () => ({ fill: "none", stroke: COLORS.pink, strokeWidth: 2 });

/** ① 브라우저 위쪽 띠 — 오른쪽 끝 점 세 개에 빨간 동그라미 */
function ArtThreeDots() {
  return (
    <svg viewBox="0 0 240 44" style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-hidden="true">
      <rect x="1" y="1" width="238" height="42" rx="9" fill={COLORS.soft} stroke={COLORS.border} />
      <rect x="12" y="13" width="150" height="18" rx="9" fill={COLORS.paper} stroke={COLORS.border} />
      <text x="22" y="26" fontSize="9" fill={COLORS.gray} fontFamily="sans-serif">m.blog.naver.com</text>
      <circle cx="182" cy="22" r="6" fill="none" stroke={COLORS.border} />
      <text x="178" y="26" fontSize="9" fill={COLORS.gray} fontFamily="sans-serif">＋</text>
      {/* 점 세 개 = 크롬 메뉴 */}
      <circle cx="213" cy="15" r="1.9" fill={COLORS.ink} />
      <circle cx="213" cy="22" r="1.9" fill={COLORS.ink} />
      <circle cx="213" cy="29" r="1.9" fill={COLORS.ink} />
      <ellipse cx="213" cy="22" rx="11" ry="15" {...ring()} />
    </svg>
  );
}

/** ② 열린 메뉴 — '번역…' 줄에 빨간 동그라미 */
function ArtMenuTranslate({ label }) {
  return (
    <svg viewBox="0 0 240 108" style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-hidden="true">
      <rect x="60" y="1" width="179" height="106" rx="10" fill={COLORS.soft} stroke={COLORS.border} />
      {[18, 40, 62].map((y, i) => (
        <React.Fragment key={i}>
          <rect x="74" y={y - 5} width="11" height="11" rx="2.5" fill="none" stroke={COLORS.gray} />
          <rect x="94" y={y - 3} width={[70, 58, 82][i]} height="7" rx="3.5" fill={COLORS.border} />
        </React.Fragment>
      ))}
      {/* 번역 줄 — 여기가 핵심이라 글자를 그대로 적는다 */}
      <rect x="74" y="79" width="11" height="11" rx="2.5" fill="none" stroke={COLORS.pink} />
      <text x="94" y="89" fontSize="10" fill={COLORS.ink} fontFamily="sans-serif" fontWeight="700">{label}</text>
      <rect x="66" y="76" width="167" height="18" rx="9" {...ring()} />
    </svg>
  );
}

/** ③ 번역 막대 — 톱니바퀴(설정)에 빨간 동그라미.
 *  🌐 **도착 언어는 앱에 설정된 언어를 그대로 적는다** (2026-08-06 사용자 지시:
 *     "언어는 설정한 언어로 하게끔"). "당신의 언어" 같은 두루뭉술한 말 대신
 *     `한국어 → English`처럼 **손님이 지금 보고 있는 언어 이름**을 붙인다 —
 *     번역 막대에서 실제로 골라야 할 값이 바로 그것이기 때문이다.
 *     이름은 언어 고르기 시트와 같은 값(LANGS.label)을 쓴다. 두 곳이 다르면 헷갈린다. */
// ⚠️ LANGS는 이 파일 아래쪽(언어 시트 옆)에 있다. **함수 선언**으로 둔 이유가 그것이다 —
//    호이스팅되므로 위에서 불러도 되고, 실제로 읽는 시점은 그림을 그릴 때(=모듈 평가 이후)다.
function langLabel(code) {
  const hit = LANGS.find((l) => l.code === code);
  return hit ? hit.label : code;
}

function ArtTranslateBar({ langWord, target }) {
  return (
    <svg viewBox="0 0 240 46" style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-hidden="true">
      <rect x="1" y="1" width="238" height="44" rx="10" fill={COLORS.soft} stroke={COLORS.border} />
      <rect x="12" y="14" width="18" height="18" rx="4" fill="none" stroke={COLORS.gray} />
      <text x="16" y="27" fontSize="9" fill={COLORS.gray} fontFamily="sans-serif">文</text>
      <rect x="38" y="15" width="120" height="6" rx="3" fill={COLORS.border} />
      <text x="38" y="34" fontSize="8.5" fill={COLORS.gray} fontFamily="sans-serif">{langWord} → {target}</text>
      <circle cx="196" cy="23" r="8" fill="none" stroke={COLORS.gray} />
      <text x="191" y="27" fontSize="9" fill={COLORS.gray} fontFamily="sans-serif">⚙</text>
      <circle cx="196" cy="23" r="13" {...ring()} />
    </svg>
  );
}

// ◀ 전체화면(도착 안내 · 앱 소개 · 번역 도움말)의 뒤로가기 단추.
//
//    2026-09-12 사용자가 화면 캡처에 동그라미를 쳐서 짚어 줬다 — **다크 모드에서 안 보였다.**
//    soft(#26262B) 바탕에 border(#34343A) 테두리였는데, 바닥이 paper(#1A1A1E)라
//    세 색이 거의 같았다. 회색 종이에 회색 연필로 그린 꼴이다.
//    → **강조색(분홍)으로 칠하고 화살표를 키우고 단추도 키워** 놓았다.
//    → 세 화면이 **같은 것 하나를 쓰도록** 묶었다. 따로 적어 두면 한 곳만 고쳐지고
//      나머지는 예전 색으로 남는다 — 오늘까지 실제로 그랬었다.
function ScreenBackButton({ onClose }) {
  return (
    <button
      onClick={onClose}
      aria-label="Back"
      className="flex items-center justify-center rounded-full shrink-0"
      style={{
        width: 40, height: 40,
        // 바탕은 종이색, 테두리·화살표는 강조색. 라이트 4.87:1 · 다크 5.62:1 로
        // **두 테마 모두** 기준(4.5:1)을 넘는다 — pinkSoft 바탕은 라이트에서 4.19:1 이라 못 넘겼다.
        background: COLORS.paper, border: `2px solid ${COLORS.pink}`, color: COLORS.pink,
        fontSize: 27, fontWeight: 900, lineHeight: 1, paddingBottom: 4,
        boxShadow: "0 1px 6px rgba(0,0,0,0.18)", cursor: "pointer",
      }}
    >‹</button>
  );
}

/** 🌐 블로그 번역 안내 — 도착 안내(ArrivalGuideScreen)와 같은 전체화면 구조. */
function BlogTranslateGuideScreen({ lang, onClose }) {
  useBackClose(onClose);   // 폰 뒤로 가기 → 이 화면만 닫는다
  const g = blogTranslateGuide(lang);
  return (
    // ⚠️ zIndex 30 — 상세 화면(20) 위에 덮여야 한다(도착 안내와 같은 층).
    <div className="absolute inset-0 overflow-y-auto" style={{ background: COLORS.paper, zIndex: 30 }}>
      <div style={{ position: "sticky", top: 0, zIndex: 2, background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}`, padding: "15px 16px" }}>
        <div className="flex items-center" style={{ gap: 10 }}>
          <ScreenBackButton onClose={onClose} />
          <span style={{ fontSize: 22 }}>🌐</span>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 17, color: COLORS.ink, letterSpacing: 0.5 }}>{g.title}</span>
        </div>
      </div>
      <div style={{ padding: "16px 16px 40px" }}>
        <p style={{ margin: "0 0 16px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, lineHeight: 1.6, color: COLORS.gray }}>{g.intro}</p>
        <div className="flex flex-col" style={{ gap: 10 }}>
          {g.steps.map(([icon, title, detail], i) => (
            <div key={i} className="flex" style={{ gap: 12, borderRadius: 16, padding: "14px 14px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
              {/* 번호 + 아이콘을 함께 둔다 — 순서가 중요한 안내라 번호가 눈에 먼저 들어와야 한다 */}
              <div className="flex flex-col items-center shrink-0" style={{ gap: 3, width: 34 }}>
                <span className="flex items-center justify-center rounded-full" style={{ width: 22, height: 22, background: COLORS.pink, color: "#fff", fontSize: 12, fontWeight: 800, fontFamily: "'Noto Sans KR', sans-serif" }}>{i + 1}</span>
                <span style={{ fontSize: 17, lineHeight: 1 }}>{icon}</span>
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 13, lineHeight: 1.45, color: COLORS.ink }}>{title}</div>
                <div style={{ marginTop: 4, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, lineHeight: 1.55, color: COLORS.gray }}>{detail}</div>
                {/* 🖼️ 자리를 그림으로 — 빨간 동그라미가 누를 곳이다 (사용자가 준 캡처와 같은 방식) */}
                <div style={{ marginTop: 9 }}>
                  {i === 0 && <ArtThreeDots />}
                  {i === 1 && <ArtMenuTranslate label={g.menu} />}
                  {i === 2 && <ArtTranslateBar langWord={g.barWord} target={langLabel(lang)} />}
                </div>
              </div>
            </div>
          ))}
        </div>
        {/* 아이폰은 자리가 달라 따로 적는다 — 안드로이드 크롬 기준으로 3단계를 적었기 때문 */}
        <div style={{ marginTop: 12, borderRadius: 16, padding: "12px 14px", background: COLORS.paper, border: `1px dashed ${COLORS.border}` }}>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, lineHeight: 1.55, color: COLORS.ink }}>{g.ios}</span>
        </div>
        <p style={{ margin: "10px 0 0", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, color: COLORS.gray }}>{g.note}</p>
      </div>
    </div>
  );
}

/** 블로그 목록 위의 한 줄 — 누르면 위 전체화면 안내가 열린다. */
function TranslateTip({ lang, onOpen }) {
  const g = blogTranslateGuide(lang);
  return (
    <button
      onClick={onOpen}
      className="flex items-center w-full"
      style={{ gap: 7, borderRadius: 14, padding: "9px 12px", marginBottom: 8, background: COLORS.soft, border: `1px solid ${COLORS.border}`, textAlign: "left" }}
    >
      <span className="shrink-0" style={{ fontSize: 13 }}>🌐</span>
      <span style={{ minWidth: 0, flex: 1, fontSize: 11.5, lineHeight: 1.45, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>{g.hint}</span>
      <span className="shrink-0" style={{ fontSize: 11.5, color: COLORS.gray }}>›</span>
    </button>
  );
}

// 블로그 글 한 줄 링크 (VideoChip과 같은 행 스타일, 네이버 초록 ✎ 아이콘)
function BlogChip({ source }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer"
      className="flex items-center w-full" style={{ gap: 10, borderRadius: 16, padding: "10px 12px", background: COLORS.paper, border: `1px solid ${COLORS.border}`, textDecoration: "none" }}>
      <span className="shrink-0" style={{ color: "#03C75A", fontSize: 13 }}>✎</span>
      <span style={{ minWidth: 0, flex: 1, fontSize: 12, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{source.title}</span>
      <span className="shrink-0" style={{ fontSize: 11.5, color: COLORS.gray }}>↗</span>
    </a>
  );
}

// 인기순 정렬 라벨 (블로그 언급 순 / 유튜브 언급 순) — 12개 언어
// 각 정렬 버튼은 해당 서비스의 상징색을 써서 직관적으로 알아보게 한다(사용자 요청):
// 블로그 = 네이버 초록(#03C75A), 유튜브 = 유튜브 빨강(#FF0000)
const SORT_OPTIONS = [
  { key: "blog", emoji: "✎", brand: "#03C75A" },
  { key: "youtube", emoji: "▶", brand: "#FF0000" },
];
const SORT_LABELS = {
  ko: { title: "인기순", blog: "블로그순", youtube: "유튜브순" },
  en: { title: "Sort", blog: "Blogs", youtube: "YouTube" },
  ja: { title: "並び順", blog: "ブログ順", youtube: "YouTube順" },
  zh: { title: "排序", blog: "博客热度", youtube: "YouTube热度" },
  zhTW: { title: "排序", blog: "部落格熱度", youtube: "YouTube熱度" },
  es: { title: "Orden", blog: "Blogs", youtube: "YouTube" },
  fr: { title: "Tri", blog: "Blogs", youtube: "YouTube" },
  de: { title: "Sortierung", blog: "Blogs", youtube: "YouTube" },
  vi: { title: "Sắp xếp", blog: "Blog", youtube: "YouTube" },
  th: { title: "จัดเรียง", blog: "บล็อก", youtube: "YouTube" },
  ru: { title: "Сортировка", blog: "Блоги", youtube: "YouTube" },
  id: { title: "Urutkan", blog: "Blog", youtube: "YouTube" },
};
function sortText(key, lang) {
  const tbl = SORT_LABELS[lang] || SORT_LABELS.en;
  return tbl[key] || SORT_LABELS.en[key];
}

// 언급 수(✎블로그·▶유튜브)가 무슨 뜻인지 설명하는 ⓘ 시트 내용 — 12개 언어.
// 실제 코드 기준: blogCount=네이버+다음 블로그 검색 결과 개수, ytCount=유튜브 검색 결과 개수.
const MENTION_INFO = {
  ko: { title: "언급 수란?", intro: "각 가게가 온라인에서 얼마나 많이 다뤄졌는지 보여주는 참고 지표예요. 우리가 매긴 점수가 아니라, 검색 서비스가 알려주는 대략적인 개수입니다.",
    blog: "네이버 블로그 글 개수예요. 협찬·광고성 글은 걸러내어 세지 않습니다 — '일반'과 '협찬 추정'으로 나눠 보여주고, 순위와 등급에는 일반 글만 씁니다. 그래서 광고로는 순위가 부풀지 않아요.",
    youtube: "제목에 그 가게 이름과 동네가 함께 나오는 영상만 우리가 하나씩 확인해 센 개수예요. 유튜브가 알려주는 '검색 결과 총계'는 이름이 흔하면 100만 건처럼 부풀려져서 쓰지 않습니다. 그래서 수는 작지만 전부 그 가게 영상이에요.",
    note: "정확한 개수가 아닌 대략치라 순위 비교용으로만 참고하세요. 객관적인 자료만 모아 교차 검증하며, 그렇게 매긴 🥇🔴🟢⚫ 등급이 가장 믿을 지표입니다. 새로 추가된 동네 식당은 아직 집계 전이라 0으로 보일 수 있어요." },
  en: { title: "What are mention counts?", intro: "A rough reference for how much each place is talked about online. Not our own rating — these are approximate counts reported by search services.",
    blog: "The number of Naver blog posts. Sponsored and ad-style posts are filtered out and not counted — we show 'Organic' and 'Est. sponsored' separately, and only organic posts count toward ranking and grades. Ads can't inflate a place's position.",
    youtube: "Only videos whose title contains both the place name and its neighborhood, counted one by one by us. YouTube's own \"total results\" is an estimate that balloons to 1,000,000 for common names, so we don't use it. The number is small, but every video is really about this place.",
    note: "These are approximations, not exact counts — use them only for rough ranking. We collect only objective data and cross-verify it; the 🥇🔴🟢⚫ grades built that way are the most reliable signal. Newly added local spots may show 0 before they're tallied." },
  ja: { title: "言及数とは?", intro: "各店がオンラインでどれだけ話題になっているかの参考指標です。当アプリの評価ではなく、検索サービスが示すおおよその件数です。",
    blog: "NAVERブログの記事数です。スポンサー・広告記事は除外してカウントしません — 順位と等級には一般記事だけを使います。",
    youtube: "タイトルに店名と地域名の両方が入る動画だけを、私たちが一つずつ確認して数えた件数です。YouTubeの「検索結果の総数」は推定値で、よくある名前だと100万件まで膨らむため使いません。数は少なくても、すべてその店の動画です。",
    note: "正確な件数ではなく概算なので、順位の目安としてご参照ください。客観的な資料だけを集めてクロス検証し、その結果が🥇🔴🟢⚫等級です。新規追加した店は集計前で0と表示される場合があります。" },
  zh: { title: "提及数是什么?", intro: "反映每家店在网上被讨论程度的参考指标。这不是我们的评分,而是搜索服务提供的大致数量。",
    blog: "Naver博客的文章数。赞助·广告性文章会被过滤,不计入统计 — 排名和等级只采用普通文章。",
    youtube: "只统计标题中同时出现店名和所在地区的视频,由我们逐一确认后计数。YouTube 提供的「搜索结果总数」是估算值,遇到常见店名会虚高到100万,所以我们不采用。数字虽小,但每一条都确实是这家店的视频。",
    note: "这是大致数量而非精确值,仅供排名参考。我们只收集客观资料并交叉验证,由此得出🥇🔴🟢⚫等级。新增的社区小店在统计前可能显示为0。" },
  zhTW: { title: "提及數是什麼?", intro: "反映每家店在網路上被討論程度的參考指標。這不是我們的評分,而是搜尋服務提供的大致數量。",
    blog: "Naver部落格的文章數。贊助·廣告性文章會被過濾,不計入統計 — 排名和等級只採用一般文章。",
    youtube: "只統計標題中同時出現店名和所在地區的影片,由我們逐一確認後計數。YouTube 提供的「搜尋結果總數」是估算值,遇到常見店名會虛高到100萬,所以我們不採用。數字雖小,但每一則都確實是這家店的影片。",
    note: "這是大致數量而非精確值,僅供排名參考。我們只收集客觀資料並交叉驗證,由此得出🥇🔴🟢⚫等級。新增的社區小店在統計前可能顯示為0。" },
  es: { title: "¿Qué son las menciones?", intro: "Una referencia aproximada de cuánto se habla de cada lugar en internet. No es nuestra valoración: son cifras aproximadas de los buscadores.",
    blog: "El número de publicaciones en blogs de Naver. Los posts patrocinados y publicitarios se filtran y no se cuentan: el ranking y los grados solo usan posts orgánicos.",
    youtube: "Solo los vídeos cuyo título incluye tanto el nombre del local como su barrio, contados uno a uno por nosotros. El «total de resultados» de YouTube es una estimación que se dispara hasta 1.000.000 con nombres comunes, así que no lo usamos. La cifra es baja, pero todos los vídeos son de este local.",
    note: "Son aproximaciones, no cifras exactas; úsalas solo como referencia de ranking. Solo reunimos datos objetivos y los verificamos de forma cruzada: así nacen los grados 🥇🔴🟢⚫. Los sitios recién añadidos pueden mostrar 0." },
  fr: { title: "Que sont les mentions ?", intro: "Un repère approximatif de la popularité en ligne de chaque adresse. Ce n'est pas notre note : ce sont des chiffres approximatifs des moteurs de recherche.",
    blog: "Le nombre d'articles de blog Naver. Les articles sponsorisés et publicitaires sont filtrés et non comptés : le classement et les grades n'utilisent que les articles organiques.",
    youtube: "Uniquement les vidéos dont le titre contient à la fois le nom du lieu et son quartier, comptées une à une par nos soins. Le « nombre total de résultats » de YouTube est une estimation qui grimpe à 1 000 000 pour les noms courants : nous ne l'utilisons pas. Le chiffre est faible, mais chaque vidéo concerne bien ce lieu.",
    note: "Ce sont des approximations, pas des chiffres exacts ; à utiliser comme repère de classement. Nous ne réunissons que des données objectives, recoupées entre elles : c'est ainsi que naissent les grades 🥇🔴🟢⚫. Les nouvelles adresses peuvent afficher 0." },
  de: { title: "Was sind Erwähnungen?", intro: "Ein grober Anhaltspunkt, wie viel online über einen Ort gesprochen wird. Keine eigene Bewertung – es sind ungefähre Zahlen der Suchdienste.",
    blog: "Die Zahl der Naver-Blogbeiträge. Gesponserte und werbliche Beiträge werden herausgefiltert und nicht gezählt – Ranking und Stufen nutzen nur organische Beiträge.",
    youtube: "Nur Videos, deren Titel sowohl den Namen des Lokals als auch sein Viertel enthält – von uns einzeln geprüft und gezählt. Die „Gesamttrefferzahl“ von YouTube ist eine Schätzung, die bei häufigen Namen auf 1.000.000 hochschnellt; wir verwenden sie nicht. Die Zahl ist klein, aber jedes Video gehört wirklich zu diesem Ort.",
    note: "Es sind Näherungswerte, keine exakten Zahlen – nur zur groben Einordnung. Wir sammeln nur objektive Daten und prüfen sie gegeneinander – daraus entstehen die Stufen 🥇🔴🟢⚫. Neu hinzugefügte Orte können 0 anzeigen." },
  vi: { title: "Lượt nhắc là gì?", intro: "Chỉ số tham khảo về mức độ được nói đến của mỗi quán trên mạng. Không phải điểm của chúng tôi mà là số lượng ước tính từ dịch vụ tìm kiếm.",
    blog: "Số bài viết trên blog Naver. Bài tài trợ, quảng cáo bị lọc ra và không được tính — thứ hạng và xếp hạng chỉ dùng bài tự nhiên.",
    youtube: "Chỉ những video có tiêu đề chứa cả tên quán lẫn tên khu phố, do chúng tôi kiểm tra và đếm từng cái một. Con số «tổng kết quả» của YouTube là ước tính, có thể vọt lên 1.000.000 với tên phổ biến nên chúng tôi không dùng. Số nhỏ nhưng mọi video đều đúng quán này.",
    note: "Đây là số ước tính, không chính xác tuyệt đối — chỉ dùng để so sánh thứ hạng. Chúng tôi chỉ thu thập dữ liệu khách quan và kiểm chứng chéo — từ đó có xếp hạng 🥇🔴🟢⚫. Quán mới thêm có thể hiển thị 0." },
  th: { title: "จำนวนการกล่าวถึงคืออะไร?", intro: "ตัวชี้วัดคร่าว ๆ ว่าร้านนั้นถูกพูดถึงบนออนไลน์มากแค่ไหน ไม่ใช่คะแนนของเรา แต่เป็นจำนวนโดยประมาณจากบริการค้นหา",
    blog: "จำนวนโพสต์บล็อก Naver โพสต์สปอนเซอร์และโฆษณาจะถูกกรองออกและไม่ถูกนับ — อันดับและเกรดใช้เฉพาะโพสต์ทั่วไป",
    youtube: "นับเฉพาะวิดีโอที่ชื่อเรื่องมีทั้งชื่อร้านและชื่อย่าน โดยเราตรวจและนับทีละรายการ ตัวเลข «ผลการค้นหาทั้งหมด» ของ YouTube เป็นค่าประมาณที่พองได้ถึง 1,000,000 เมื่อชื่อร้านซ้ำกับคำทั่วไป เราจึงไม่ใช้ ตัวเลขจึงน้อยแต่ทุกวิดีโอเป็นของร้านนี้จริง",
    note: "เป็นค่าประมาณ ไม่ใช่ตัวเลขที่แม่นยำ ใช้เพื่อเทียบอันดับเท่านั้น เรารวบรวมเฉพาะข้อมูลที่เป็นกลางและตรวจสอบไขว้ จึงได้เกรด 🥇🔴🟢⚫ ร้านที่เพิ่งเพิ่มอาจแสดง 0" },
  ru: { title: "Что такое упоминания?", intro: "Примерный ориентир того, насколько о заведении говорят в сети. Это не наша оценка, а приблизительные числа от поисковых сервисов.",
    blog: "Число постов в блогах Naver. Спонсорские и рекламные посты отфильтровываются и не учитываются — рейтинг и уровни строятся только на органических постах.",
    youtube: "Только видео, в заголовке которых есть и название заведения, и его район, — мы проверяем и считаем их по одному. «Общее число результатов» YouTube — это оценка, которая раздувается до 1 000 000 для распространённых названий, поэтому мы её не используем. Число небольшое, но каждое видео действительно об этом месте.",
    note: "Это приблизительные, а не точные числа — используйте только для сравнения рейтинга. Мы собираем только объективные данные и перепроверяем их перекрёстно — так рождаются уровни 🥇🔴🟢⚫. Новые места могут показывать 0." },
  id: { title: "Apa itu jumlah sebutan?", intro: "Acuan kasar seberapa banyak setiap tempat dibicarakan online. Bukan penilaian kami, melainkan perkiraan jumlah dari layanan pencarian.",
    blog: "Jumlah postingan blog Naver. Post sponsor dan iklan disaring dan tidak dihitung — peringkat dan grade hanya memakai post organik.",
    youtube: "Hanya video yang judulnya memuat nama tempat sekaligus nama kawasannya, kami periksa dan hitung satu per satu. Angka \"total hasil\" dari YouTube adalah perkiraan yang bisa melambung sampai 1.000.000 untuk nama yang umum, jadi tidak kami pakai. Angkanya kecil, tetapi semua videonya memang tentang tempat ini.",
    note: "Ini perkiraan, bukan angka pasti — gunakan hanya untuk perbandingan peringkat. Kami hanya mengumpulkan data objektif dan memverifikasinya silang — dari situlah grade 🥇🔴🟢⚫ berasal. Tempat yang baru ditambahkan mungkin menampilkan 0." },
};
function mentionInfoText(lang) { return MENTION_INFO[lang] || MENTION_INFO.en; }

// 블로그 언급을 "일반 / 협찬(추정)"으로 나눠 보여주는 라벨 — 12개 언어.
const BLOG_SPLIT_LABELS = {
  ko: { organic: "일반", sponsored: "협찬 추정" }, en: { organic: "Organic", sponsored: "Est. sponsored" },
  ja: { organic: "一般", sponsored: "PR推定" }, zh: { organic: "普通", sponsored: "疑似广告" },
  zhTW: { organic: "一般", sponsored: "疑似廣告" }, es: { organic: "Orgánico", sponsored: "Patroc. est." },
  fr: { organic: "Naturel", sponsored: "Sponso. est." }, de: { organic: "Organisch", sponsored: "Gesponsert (gesch.)" },
  vi: { organic: "Tự nhiên", sponsored: "PR ước tính" }, th: { organic: "ทั่วไป", sponsored: "คาดว่าสปอนเซอร์" },
  ru: { organic: "Обычные", sponsored: "Реклама (оц.)" }, id: { organic: "Organik", sponsored: "Perkiraan bersponsor" },
};
function blogSplitLabel(lang) { return BLOG_SPLIT_LABELS[lang] || BLOG_SPLIT_LABELS.en; }
// 블로그 언급을 일반/협찬으로 쪼갠 칩 묶음. blogSponsored가 null이면(추정 불가) 일반만 표시.
function BlogSplitChips({ r, lang }) {
  // 🔢 **수치를 못 믿는 곳은 칩을 아예 안 띄운다** (2026-07-27).
  //   상호가 흔한 낱말이면 검색이 엉뚱한 글까지 세어 버려서(수원식당 917,328건)
  //   서버가 언급 수를 0으로 내려 감춘다. 그런데 그대로 두면 화면에 "✎ 일반 0"이 떠서
  //   **"아무도 언급 안 한 집"처럼 보인다.** 그건 '모른다'와 전혀 다른 말이다.
  //   빈 칸이 틀린 정보보다 낫다 — 칩을 통째로 뺀다.
  if (r.blogUnreliable) return null;
  const organic = r.blogOrganic != null ? r.blogOrganic : r.blogCount;
  const sponsored = r.blogSponsored;
  const L = blogSplitLabel(lang);
  return (
    <span className="inline-flex items-center" style={{ gap: 5, flexWrap: "wrap" }}>
      <span style={{ borderRadius: 999, padding: "2px 8px", fontSize: 11.5, fontWeight: 700, background: "rgba(3,199,90,0.12)", color: "#03836A", fontFamily: "'Noto Sans KR', sans-serif" }}>
        ✎ {L.organic} {fmtCount(organic)}
      </span>
      {sponsored != null && sponsored > 0 && (
        <span style={{ borderRadius: 999, padding: "2px 8px", fontSize: 11.5, fontWeight: 700, background: COLORS.soft, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>
          {L.sponsored} ~{fmtCount(sponsored)}
        </span>
      )}
    </span>
  );
}

// 다국어 필드 선택: nameJa/nameZh처럼 언어별 필드가 있으면 쓰고, 없으면 영어→한국어 순으로 대체
// 언어별로 어떤 칸을 읽을지. 예: lang="ja" → summaryJa
// ⚠️ 2026-07-26 이전에는 **일본어·중국어·영어 세 칸만** 있었다. 그래서 앱은 12개 언어인데
//    스페인어·태국어 등 7개는 번역을 넣을 자리조차 없어 무조건 영어로 떨어졌다.
//    (사용자 지적으로 발견 — "언어 서비스 숫자만큼 할 수 있나")
//    이제 12개 언어 모두 자기 칸을 가진다. 번역이 없으면 예전처럼 영어로 내려간다.
const LANG_SUFFIX = {
  ko: "", en: "En", ja: "Ja", zh: "Zh", zhTW: "ZhTW",
  es: "Es", fr: "Fr", de: "De", vi: "Vi", th: "Th", ru: "Ru", id: "Id",
};
function loc(obj, field, lang) {
  if (!obj) return "";
  if (lang === "ko") return obj[field];
  const suffix = LANG_SUFFIX[lang] || "En";
  return (
    obj[field + suffix] ||
    // 번체(zhTW) 번역이 없으면 간체(Zh)가 그나마 가장 가깝다 — 영어보다 낫다
    (lang === "zhTW" ? obj[field + "Zh"] : null) ||
    obj[field + "En"] ||
    obj[field]
  );
}

/**
 * 🧩 **틀에서 나온 소개글은 번역하지 않고 그 자리에서 만든다** (2026-09-18).
 *
 * 소개글 207,312개 중 **204,163개(98.5%)가 한 가지 틀**이다:
 *     `{동네}에 있는 {음식} 집.`  →  `A {cuisine} spot in {dong}.`
 *   「남수동에 있는 카페 집」 · 「A cafe spot in Namsu-dong」 처럼,
 *   **카드에 이미 따로 보이는 동네와 음식 종류를 문장으로 바꿔 놓은 것**뿐이다.
 *
 * 그래서 이건 번역할 게 아니라 **찍어내면 되는 것**이다.
 *   · 번역 글자 **0자** (구글 무료 한도를 한 자도 안 쓴다)
 *   · seed.js **0바이트** — 언어마다 저장하면 한 언어당 약 6MB 다.
 *     지금 94.6MB 인데 GitHub 한 파일 벽이 100MB 다. 7개 언어면 벽을 넘는다.
 *   · 동네 이름과 음식 종류는 **이미 그 언어로 갖고 있다**(regionLabel · cuisine 칸).
 *
 * ⚠️ 틀인지 아닌지는 **영어 소개글**로 가른다. 한국어 원문은 다른 언어 화면에 안 실려 온다
 *    (server/index.js 의 slimForList 가 보는 언어 것만 보낸다).
 * ⚠️ 손으로 쓴 소개글 3,149개(평균 94자)는 이 틀에 안 걸리므로 그대로 쓰인다.
 *    그쪽은 진짜 내용이 있어서 번역이 필요하다.
 */
const TEMPLATE_SUMMARY_EN = /^A\s+(.+?)\s+spot in\s+(.+?)\.?$/;
const SUMMARY_TEMPLATE = {
  ko: (c, d) => `${d}에 있는 ${c} 집.`,
  en: (c, d) => `A ${c} spot in ${d}.`,
  ja: (c, d) => `${d}にある${c}のお店。`,
  zh: (c, d) => `位于${d}的${c}店。`,
  zhTW: (c, d) => `位於${d}的${c}店。`,
  vi: (c, d) => `Quán ${c} ở ${d}.`,
  th: (c, d) => `ร้าน${c}ใน${d}`,
  id: (c, d) => `Tempat ${c} di ${d}.`,
  ru: (c, d) => `Заведение (${c}) в районе ${d}.`,
  es: (c, d) => `Un local de ${c} en ${d}.`,
  fr: (c, d) => `Un établissement de ${c} à ${d}.`,
  de: (c, d) => `Ein ${c}-Lokal in ${d}.`,
};
/** 그 언어의 소개글. 틀에서 나온 것이면 그 언어로 새로 만든다. */
function localSummary(r, lang) {
  const en = r && r.summaryEn;
  const make = SUMMARY_TEMPLATE[lang];
  if (en && make && TEMPLATE_SUMMARY_EN.test(String(en))) {
    const cuisine = loc(r, "cuisine", lang);
    // 괄호까지 붙은 쪽(regionLabel)을 쓴다. regionShortLabel 은 괄호를 떼는데,
    // 전국 목록에서는 부산 민락동과 의정부 민락동이 한 화면에 나온다 — 구별이 필요하다.
    const dong = regionLabel(r.region, lang);
    // 둘 다 있어야 문장이 된다. 하나라도 비면 원래 것을 쓴다.
    if (cuisine && dong) return make(cuisine, dong);
  }
  // ⚠️ 여기서 localSummary 를 부르면 자기 자신을 끝없이 부른다.
  //    2026-09-18에 실제로 그랬다 — 일괄 치환이 이 줄까지 바꿔서 화면이 통째로 죽었다.
  return loc(r, "summary", lang);
}

// 처음 열 때 휴대폰/브라우저의 언어를 자동 감지 (직접 바꾼 언어는 기억)
// 🌐 처음 열 때 보여줄 언어를 고른다 — **쓰는 언어 그대로 시작, 지원 밖이면 영어**.
//
// 한국어도 자동 감지에 포함한다 (2026-08-20 사용자 결정: "한국어도 자동감지에 넣어줘").
//   예전에는 "기본 언어 영어"(2026-07-26) 결정에 따라 한국어만 자동 선택에서 뺐는데,
//   한국어 브라우저로 열면 영어가 떠서 오히려 어색했다. 지금 규칙은 단순하다:
//   **폰이 쓰는 언어를 그대로 따라가고, 지원 12개 언어 밖이면 영어.**
// 직접 고른 언어(🌐 버튼)는 언제나 그보다 우선이고 계속 기억된다.
function detectLang() {
  try {
    const saved = localStorage.getItem("kfood-lang");
    if (saved && STRINGS[saved]) return saved; // 직접 고른 언어가 언제나 최우선
  } catch (e) {}
  // 🔗 공유 링크의 ?hl=ja 는 받은 사람의 첫 화면 언어가 된다 (직접 고른 적이 없을 때만).
  //    일본인 친구에게 보낸 링크가 한국어로 열리면 공유가 거기서 끊긴다.
  try {
    const hl = new URLSearchParams(location.search).get("hl");
    if (hl && STRINGS[hl]) return hl;
  } catch (e) {}
  // 🌐 **언어 주소로 들어온 경우** (2026-09-11) — `/ja/seoul/myeongdong`.
  //    서버가 window.__SEO_HL__에 언어를 심어 준다. 이게 없으면 일본어 검색으로 들어온
  //    사람이 `/ja/...`를 열었는데 영어가 떠서, 언어 주소를 만든 뜻이 사라진다.
  try {
    const seoHl = typeof window !== "undefined" ? window.__SEO_HL__ : null;
    if (seoHl && STRINGS[seoHl]) return seoHl;
  } catch (e) {}
  const nav = (navigator.language || "en").toLowerCase();
  if (nav.startsWith("ja")) return "ja";
  if (nav.startsWith("zh"))
    return nav.includes("tw") || nav.includes("hant") || nav.includes("hk") ? "zhTW" : "zh";
  const two = nav.slice(0, 2);
  if (STRINGS[two]) return two;
  return "en"; // 지원 언어가 아니면 영어
}

// 🔗 딥링크 (2026-08-21, 홍보 조언 반영 — "콘텐츠에서 앱 첫 화면이 아니라 그 화면으로 바로").
//    주소의 물음표 뒤를 한 번만 읽어 둔다: ?region=명동&cat=food&q=냉면&sort=youtube&place=123&hl=ja
//    화면 상태가 바뀌면 아래 App의 동기화 효과가 주소를 같은 모양으로 고쳐 적는다(replaceState) —
//    지금 보는 화면이 곧 공유 가능한 주소가 된다.
const DEEP_LINK = (() => {
  try {
    const p = new URLSearchParams(location.search);
    // 🔎 SEO 랜딩페이지(/seoul/hongdae 등, server/seo-districts.js)는 쿼리스트링 대신
    //    서버가 심어 준 window.__SEO_REGION__으로 동네를 알려 준다 (2026-09-08).
    const region = p.get("region") || (typeof window !== "undefined" ? window.__SEO_REGION__ : null) || null;
    //    가게 페이지(/place/123-somunnan-…)도 같은 방식이다 (2026-09-09) — 서버가
    //    window.__SEO_PLACE__에 id를 심어 주면 그 가게 화면이 바로 열린다.
    const place = p.get("place") || (typeof window !== "undefined" ? window.__SEO_PLACE__ : null) || null;
    //    🍳 음식 × 도시 페이지(/korean-bbq/seoul)도 같은 방식이다 (2026-09-11) — 서버가
    //       window.__SEO_CAT__에 갈래 열쇠를 심어 주면 그 갈래가 켜진 채로 열린다.
    //       **검색으로 들어온 사람이 본 제목과 화면이 같아야 한다** — "Korean BBQ in Seoul"을
    //       눌렀는데 전체 목록이 뜨면 바로 나간다.
    const cat = p.get("cat") || (typeof window !== "undefined" ? window.__SEO_CAT__ : null) || null;
    return { region, cat, q: p.get("q"), sort: p.get("sort"), place, guide: p.get("guide") };
  } catch (e) { return {}; }
})();

// 전국 지역 트리: 시·도 → 구 → 동 (언어 시트와 같은 큰 버튼 시트로 고른다).
// districts가 비어 있는 시·도는 아직 맛집 데이터가 없어 "준비 중"으로 표시되고,
// 나중에 해당 지역 식당을 seed에 추가하고 여기 dongs에 동 이름만 넣으면 자동으로 열린다.
const REGION_TREE = [
  { key: "seoul", name: "서울", nameEn: "Seoul", nameJa: "ソウル", nameZh: "首尔", nameZhTW: "首爾",
    districts: [
      { name: "성동구", nameEn: "Seongdong-gu", nameJa: "城東区", nameZh: "城东区", nameZhTW: "城東區", dongs: [
        "성수동", "상왕십리동", "하왕십리동", "홍익동", "도선동", "마장동", "사근동", "행당동", "응봉동", "금호동1가", "금호동2가", "금호동3가", "금호동4가",
        "옥수동", "송정동(서울)", "용답동"
      ] },
      { name: "마포구", nameEn: "Mapo-gu", nameJa: "麻浦区", nameZh: "麻浦区", nameZhTW: "麻浦區", dongs: [
        "연남동", "망원동", "홍대", "공덕", "성산동", "용강동", "아현동", "신공덕동", "도화동", "토정동", "마포동", "대흥동(서울)", "염리동",
        "노고산동", "신수동", "현석동", "구수동", "창전동", "상수동", "하중동", "신정동(마포)", "당인동", "서교동", "동교동", "합정동", "중동(서울)",
        "상암동"
      ] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: [
        // 🏮 남대문·남대문로1~5가를 붙여 뒀다 (2026-08-26) — 흩어져 있으면 "남대문" 칩만
        //    눌러 보고 4곳뿐인 줄 오해한다. 다섯 동이 이웃해 보여야 "1~5가로 나뉜 한
        //    동네"라는 게 스크롤만으로 보인다. regionLabel의 한국어 축약 표시와 짝이다.
        "을지로", "명동", "남대문", "남대문로1가", "남대문로2가", "남대문로3가", "남대문로4가", "남대문로5가",
        "남산", "신당동", "장충동", "오장동", "다동", "필동", "무교동", "태평로1가", "을지로1가", "을지로2가",
        "삼각동", "수하동", "장교동", "수표동", "소공동", "남창동(서울)", "북창동", "태평로2가",
        "봉래동1가", "봉래동2가", "회현동1가", "회현동2가", "회현동3가", "충무로1가", "충무로2가", "저동1가", "충무로4가", "충무로5가", "인현동2가", "예관동", "묵정동", "남학동", "주자동", "예장동",
        "광희동1가", "광희동2가", "쌍림동", "을지로6가", "을지로7가", "을지로4가", "을지로5가", "주교동", "방산동", "을지로3가",
        "입정동", "산림동", "충무로3가", "초동", "인현동1가", "저동2가", "흥인동", "무학동", "황학동", "서소문동", "정동(서울)", "순화동", "의주로1가",
        "충정로1가", "중림동", "의주로2가", "만리동1가", "만리동2가"
      ] },
      { name: "종로구", nameEn: "Jongno-gu", nameJa: "鍾路区", nameZh: "钟路区", nameZhTW: "鍾路區", dongs: [
        "종로", "통인동", "삼청동", "원서동", "인사동", "동대문", "독립문", "청운동", "신교동", "궁정동", "효자동", "창성동", "통의동", "적선동", "누상동",
        "누하동", "옥인동", "체부동", "필운동", "내자동", "사직동", "도렴동", "당주동", "내수동", "세종로", "신문로1가", "신문로2가", "청진동", "서린동",
        "수송동", "중학동", "종로1가", "공평동", "관훈동", "견지동", "와룡동", "권농동", "운니동", "익선동", "경운동", "관철동", "낙원동", "종로2가",
        "팔판동", "안국동", "소격동", "화동", "사간동", "송현동", "가회동", "재동", "계동", "훈정동", "묘동", "봉익동", "돈의동", "장사동", "관수동",
        "종로3가", "인의동", "예지동", "원남동", "연지동", "종로4가", "효제동", "종로5가", "종로6가", "이화동", "연건동", "충신동", "동숭동", "혜화동",
        "명륜1가", "명륜2가", "명륜4가", "명륜3가", "창신동", "숭인동", "교남동", "평동(서울)", "송월동", "홍파동", "교북동", "행촌동", "구기동",
        "평창동", "부암동", "홍지동", "신영동", "무악동"
      ] },
      { name: "동대문구", nameEn: "Dongdaemun-gu", nameJa: "東大門区", nameZh: "东大门区", nameZhTW: "東大門區", dongs: ["제기동", "용두동", "신설동", "전농동", "답십리동", "장안동(서울)", "청량리동", "회기동", "휘경동", "이문동"] },
      { name: "강남구", nameEn: "Gangnam-gu", nameJa: "江南区", nameZh: "江南区", nameZhTW: "江南區", dongs: [
        "강남", "청담", "압구정", "논현동", "신사동", "삼성동(서울)", "역삼동", "개포동", "대치동", "세곡동", "자곡동", "율현동",
        "일원동", "수서동", "도곡동"
      ] },
      { name: "용산구", nameEn: "Yongsan-gu", nameJa: "龍山区", nameZh: "龙山区", nameZhTW: "龍山區", dongs: [
        "이태원", "한남동", "서울역", "삼각지", "남영동", "용문동", "보광동", "이촌동", "후암동", "용산동2가", "용산동4가", "갈월동", "용산동1가", "동자동",
        "서계동", "청파동1가", "청파동2가", "청파동3가", "원효로1가", "원효로2가", "신창동", "산천동", "청암동", "원효로3가", "원효로4가", "효창동",
        "도원동", "문배동", "신계동", "한강로1가", "한강로2가", "용산동3가", "용산동5가", "한강로3가", "동빙고동", "서빙고동", "주성동",
        "용산동6가"
      ] },
      { name: "송파구", nameEn: "Songpa-gu", nameJa: "松坡区", nameZh: "松坡区", nameZhTW: "松坡區", dongs: ["잠실", "신천동", "풍납동", "송파동", "석촌동", "삼전동", "가락동", "문정동", "장지동(서울)", "방이동", "오금동", "거여동", "마천동"] },
      { name: "영등포구", nameEn: "Yeongdeungpo-gu", nameJa: "永登浦区", nameZh: "永登浦区", nameZhTW: "永登浦區", dongs: [
        "영등포", "여의도", "양평동", "당산동1가", "당산동2가", "당산동3가", "당산동4가", "당산동5가", "당산동6가", "당산동", "도림동", "문래동1가", "문래동2가",
        "문래동3가", "문래동4가", "문래동5가", "문래동6가", "양화동", "신길동",
        "대림동"
      ] },
      { name: "서대문구", nameEn: "Seodaemun-gu", nameJa: "西大門区", nameZh: "西大门区", nameZhTW: "西大門區", dongs: [
        "신촌", "연희동", "충정로2가", "충정로3가", "합동", "미근동", "냉천동", "천연동", "옥천동", "영천동", "현저동", "북아현동", "홍제동",
        "대현동(서울)", "대신동", "봉원동", "창천동", "홍은동", "북가좌동", "남가좌동"
      ] },
      { name: "성북구", nameEn: "Seongbuk-gu", nameJa: "城北区", nameZh: "城北区", nameZhTW: "城北區", dongs: [
        "성북동", "삼선동", "돈암동", "동소문동1가", "동소문동2가", "동소문동3가", "동소문동4가", "동소문동5가", "동소문동6가", "동소문동7가",
        "동선동1가", "동선동2가", "동선동3가", "동선동4가", "동선동5가", "안암동1가",
        "안암동2가", "안암동3가", "안암동4가", "안암동5가", "보문동4가", "보문동5가", "보문동6가", "보문동7가", "보문동1가", "보문동2가", "보문동3가",
        "정릉동", "길음동", "종암동", "하월곡동", "상월곡동", "장위동", "석관동"
      ] },
      { name: "광진구", nameEn: "Gwangjin-gu", nameJa: "広津区", nameZh: "广津区", nameZhTW: "廣津區", dongs: ["건대", "구의동", "중곡동", "능동", "광장동", "자양동", "화양동", "군자동"] },
      { name: "서초구", nameEn: "Seocho-gu", nameJa: "瑞草区", nameZh: "瑞草区", nameZhTW: "瑞草區", dongs: ["서초동", "방배동", "반포동", "잠원동", "양재동", "우면동", "원지동", "내곡동", "염곡동", "신원동"] },
      { name: "중랑구", nameEn: "Jungnang-gu", nameJa: "中浪区", nameZh: "中浪区", nameZhTW: "中浪區", dongs: ["면목동", "상봉동", "중화동", "묵동", "망우동", "신내동"] },
      { name: "강북구", nameEn: "Gangbuk-gu", nameJa: "江北区", nameZh: "江北区", nameZhTW: "江北區", dongs: ["수유동", "미아동", "번동", "우이동"] },
      { name: "도봉구", nameEn: "Dobong-gu", nameJa: "道峰区", nameZh: "道峰区", nameZhTW: "道峰區", dongs: ["창동", "쌍문동", "방학동", "도봉동"] },
      { name: "노원구", nameEn: "Nowon-gu", nameJa: "蘆原区", nameZh: "芦原区", nameZhTW: "蘆原區", dongs: ["상계동", "월계동", "공릉동", "하계동", "중계동"] },
      { name: "은평구", nameEn: "Eunpyeong-gu", nameJa: "恩平区", nameZh: "恩平区", nameZhTW: "恩平區", dongs: ["연신내", "수색동", "녹번동", "불광동", "갈현동", "구산동", "대조동", "응암동", "역촌동", "신사동(은평)", "증산동", "진관동"] },
      { name: "양천구", nameEn: "Yangcheon-gu", nameJa: "陽川区", nameZh: "阳川区", nameZhTW: "陽川區", dongs: ["목동", "신정동(양천)", "신월동"] },
      { name: "강서구", nameEn: "Gangseo-gu", nameJa: "江西区", nameZh: "江西区", nameZhTW: "江西區", dongs: ["화곡동", "염창동", "등촌동", "가양동(서울)", "마곡동", "내발산동", "외발산동", "공항동", "방화동", "개화동", "과해동", "오곡동", "오쇠동"] },
      { name: "구로구", nameEn: "Guro-gu", nameJa: "九老区", nameZh: "九老区", nameZhTW: "九老區", dongs: ["구로동", "신도림동", "가리봉동", "고척동", "개봉동", "오류동", "궁동", "온수동", "천왕동", "항동"] },
      { name: "금천구", nameEn: "Geumcheon-gu", nameJa: "衿川区", nameZh: "衿川区", nameZhTW: "衿川區", dongs: ["가산동", "독산동", "시흥동"] },
      { name: "동작구", nameEn: "Dongjak-gu", nameJa: "銅雀区", nameZh: "铜雀区", nameZhTW: "銅雀區", dongs: ["노량진", "상도동", "상도1동", "본동", "흑석동", "동작동", "사당동", "대방동", "신대방동"] },
      { name: "관악구", nameEn: "Gwanak-gu", nameJa: "冠岳区", nameZh: "冠岳区", nameZhTW: "冠岳區", dongs: ["신림동", "봉천동", "남현동"] },
      { name: "강동구", nameEn: "Gangdong-gu", nameJa: "江東区", nameZh: "江东区", nameZhTW: "江東區", dongs: ["천호동", "명일동", "고덕동", "상일동", "길동", "둔촌동", "암사동", "성내동", "강일동"] },
    ] },
  { key: "busan", name: "부산", nameEn: "Busan", nameJa: "釜山", nameZh: "釜山",
    districts: [
      { name: "해운대구", nameEn: "Haeundae-gu", nameJa: "海雲台区", nameZh: "海云台区", nameZhTW: "海雲台區", dongs: ["해운대", "반송동", "석대동", "반여동", "재송동", "우동", "중동(부산)", "좌동", "송정동(해운대)"] },
      { name: "수영구", nameEn: "Suyeong-gu", nameJa: "水営区", nameZh: "水营区", nameZhTW: "水營區", dongs: ["남천동", "광안", "민락동", "망미동", "수영동", "광안동"] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: [
        "남포동", "중앙동", "신창동2가", "영주동", "대창동1가", "대창동2가", "중앙동1가", "중앙동2가", "중앙동3가", "중앙동4가", "중앙동5가", "중앙동6가",
        "중앙동7가", "동광동1가", "동광동2가", "동광동3가", "동광동4가", "동광동5가", "대청동1가", "대청동2가", "대청동3가", "대청동4가", "보수동1가",
        "보수동2가", "보수동3가", "부평동1가", "부평동2가", "부평동3가", "부평동4가", "신창동1가", "신창동3가", "신창동4가", "창선동1가", "창선동2가",
        "광복동1가", "광복동2가", "광복동3가", "남포동1가", "남포동2가", "남포동3가", "남포동4가", "남포동5가", "남포동6가"
      ] },
      { name: "영도구", nameEn: "Yeongdo-gu", nameJa: "影島区", nameZh: "影岛区", nameZhTW: "影島區", dongs: [
        "영도", "동삼동", "대교동1가", "대교동2가", "대평동1가", "대평동2가", "남항동1가", "남항동2가", "남항동3가", "영선동1가", "영선동2가", "영선동3가",
        "영선동4가", "신선동1가", "신선동2가", "신선동3가", "봉래동1가(부산)", "봉래동2가(부산)", "봉래동3가", "봉래동4가", "봉래동5가", "청학동"
      ] },
      { name: "부산진구", nameEn: "Busanjin-gu", nameJa: "釜山鎮区", nameZh: "釜山镇区", nameZhTW: "釜山鎮區", dongs: ["개금동", "부전동", "전포동", "범천동", "양정동", "범전동", "연지동(부산)", "초읍동", "부암동(부산)", "당감동", "가야동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["범일동", "초량동", "수정동", "좌천동"] },
      { name: "금정구", nameEn: "Geumjeong-gu", nameJa: "金井区", nameZh: "金井区", nameZhTW: "金井區", dongs: ["서동", "두구동", "노포동", "청룡동", "남산동(부산)", "선동", "오륜동", "구서동", "장전동", "부곡동", "금사동", "회동동", "금성동"] },
      { name: "동래구", nameEn: "Dongnae-gu", nameJa: "東莱区", nameZh: "东莱区", nameZhTW: "東萊區", dongs: ["동래", "온천동", "명륜동", "명장동", "안락동", "칠산동", "낙민동", "복천동", "수안동", "사직동(부산)"] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["대연동", "우암동", "용호동", "용당동", "문현동", "감만동"] },
      { name: "사상구", nameEn: "Sasang-gu", nameJa: "沙上区", nameZh: "沙上区", nameZhTW: "沙上區", dongs: ["주례동", "괘법동", "삼락동", "모라동", "덕포동", "감전동", "학장동", "엄궁동"] },
      { name: "사하구", nameEn: "Saha-gu", nameJa: "沙下区", nameZh: "沙下区", nameZhTW: "沙下區", dongs: ["괴정동", "장림동", "다대포", "당리동", "하단동", "신평동", "다대동", "구평동", "감천동"] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: [
        "동대신동", "아미동", "동대신동1가", "동대신동2가", "동대신동3가", "서대신동1가", "서대신동2가", "서대신동3가", "부용동1가", "부용동2가", "부민동1가",
        "부민동2가", "부민동3가", "토성동1가", "토성동2가", "토성동3가", "아미동1가", "아미동2가", "토성동4가", "토성동5가", "초장동", "충무동1가",
        "충무동2가", "충무동3가", "남부민동", "암남동"
      ] },
      { name: "연제구", nameEn: "Yeonje-gu", nameJa: "蓮堤区", nameZh: "莲堤区", nameZhTW: "蓮堤區", dongs: ["연산동", "거제동"] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: ["구포", "금곡동(부산)", "화명동", "만덕동", "덕천동", "구포동"] },
      { name: "기장군", nameEn: "Gijang-gun", nameJa: "機張郡", nameZh: "机张郡", nameZhTW: "機張郡", dongs: ["기장", "시랑리", "기장읍", "장안읍", "정관읍", "일광읍", "철마면"] },
      { name: "강서구", nameEn: "Gangseo-gu", nameJa: "江西区", nameZh: "江西区", nameZhTW: "江西區", dongs: [
        "명지동", "대저1동", "대저2동", "강동동", "죽림동", "식만동", "죽동동", "봉림동", "송정동(강서)", "화전동", "녹산동", "생곡동", "구랑동", "지사동",
        "미음동", "범방동", "신호동", "동선동", "성북동(부산)", "눌차동", "천성동", "대항동"
      ] },
    ] },
  { key: "incheon", name: "인천", nameEn: "Incheon", nameJa: "仁川", nameZh: "仁川",
    districts: [
      // 🏛️ 2026-07-01 인천 행정체제 개편 — 중구·동구 → 제물포구(내륙)·영종구(영종도),
      //    서구 아라뱃길 이북(검단) → 검단구. 네이버 주소도 새 구로 나온다 (2026-08-15 반영).
      // ⚠️ 서구 이남은 이름이 **서해구**로 바뀌었다 (「인천광역시 서구 명칭 변경에 관한 법률」).
      //    2026-08-15 반영 때 이걸 놓쳐 '서구'로 두는 바람에 발굴 주소 필터("서구" 포함 검사)가
      //    카카오·네이버가 주는 "인천 서해구 …" 주소를 전량 버렸다 — 12동 3,581검색에 후보 0.
      //    8/16 "한도 소진으로 헛돎(5곳)"이라고 적었던 것도 실은 이 원인이었다 (2026-08-19 정정).
      { name: "제물포구", nameEn: "Jemulpo-gu", nameJa: "済物浦区", nameZh: "济物浦区", nameZhTW: "濟物浦區", dongs: [
        "신포동", "차이나타운", "개항로", "중앙동1가(인천)", "중앙동2가(인천)", "중앙동3가(인천)", "중앙동4가(인천)", "해안동1가", "해안동2가",
        "해안동3가", "해안동4가", "관동1가", "관동2가", "관동3가", "항동1가", "항동2가", "항동3가", "항동4가", "항동5가", "항동6가", "항동7가",
        "송학동1가", "송학동2가", "송학동3가", "사동", "신생동", "답동", "신흥동1가", "신흥동2가", "신흥동3가", "선화동(인천)", "유동(인천)", "율목동",
        "도원동(인천)", "내동", "경동", "용동", "인현동", "전동", "북성동1가", "북성동2가", "북성동3가", "선린동", "송월동1가", "송월동2가", "송월동3가",
        "화평동", "만석동", "화수동", "송현동(인천)", "창영동", "금곡동(동)", "송림동"
      ] },
      { name: "영종구", nameEn: "Yeongjong-gu", nameJa: "永宗区", nameZh: "永宗区", nameZhTW: "永宗區", dongs: [
        "영종도", "중산동", "운남동", "운서동", "운북동", "을왕동", "남북동", "덕교동", "무의동"
      ] },
      { name: "서해구", nameEn: "Seohae-gu", nameJa: "西海区", nameZh: "西海区", nameZhTW: "西海區", dongs: [
        "청라동", "시천동", "검암동", "경서동", "공촌동", "연희동(인천)", "심곡동", "가정동", "신현동", "석남동", "원창동", "가좌동"
      ] },
      { name: "검단구", nameEn: "Geomdan-gu", nameJa: "黔丹区", nameZh: "黔丹区", nameZhTW: "黔丹區", dongs: [
        "백석동", "마전동", "당하동", "원당동", "대곡동", "금곡동(서)", "오류동(서)", "왕길동", "불로동"
      ] },
      { name: "남동구", nameEn: "Namdong-gu", nameJa: "南洞区", nameZh: "南洞区", nameZhTW: "南洞區", dongs: ["구월동", "소래포구", "간석동", "만수동", "장수동", "서창동", "운연동", "남촌동", "수산동", "도림동(인천)", "논현동(인천)", "고잔동"] },
      { name: "부평구", nameEn: "Bupyeong-gu", nameJa: "富平区", nameZh: "富平区", nameZhTW: "富平區", dongs: ["부평", "부평동", "십정동", "산곡동(인천)", "청천동", "삼산동(인천)", "갈산동", "부개동", "일신동", "구산동(인천)"] },
      { name: "미추홀구", nameEn: "Michuhol-gu", nameJa: "彌鄒忽区", nameZh: "弥邹忽区", nameZhTW: "彌鄒忽區", dongs: ["주안", "용현동", "숭의동", "학익동", "도화동(인천)", "주안동", "관교동", "문학동"] },
      { name: "연수구", nameEn: "Yeonsu-gu", nameJa: "延壽区", nameZh: "延寿区", nameZhTW: "延壽區", dongs: ["옥련동", "동춘동", "선학동", "연수동", "청학동(인천)", "송도동"] },
      { name: "강화군", nameEn: "Ganghwa-gun", nameJa: "江華郡", nameZh: "江华郡", nameZhTW: "江華郡", dongs: [
        "강화", "교동도", "후포항", "강화읍", "선원면", "불은면", "길상면", "화도면", "양도면", "내가면", "하점면", "양사면", "송해면", "교동면", "삼산면",
        "서도면"
      ] },
      { name: "계양구", nameEn: "Gyeyang-gu", nameJa: "桂陽区", nameZh: "桂阳区", nameZhTW: "桂陽區", dongs: [
        "계양", "효성동", "계산동", "작전동", "서운동", "임학동", "용종동", "병방동", "방축동", "박촌동", "동양동", "귤현동", "상야동", "하야동",
        "평동(인천)", "노오지동", "선주지동", "이화동(인천)", "오류동(계양)", "갈현동(인천)", "둑실동", "목상동", "다남동", "장기동"
      ] },
      { name: "옹진군", nameEn: "Ongjin-gun", nameJa: "甕津郡", nameZh: "瓮津郡", nameZhTW: "甕津郡", dongs: ["백령도", "북도면", "백령면", "대청면", "덕적면", "영흥면", "자월면", "연평면"] },
    ] },
  { key: "daegu", name: "대구", nameEn: "Daegu", nameJa: "大邱", nameZh: "大邱",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: [
        "남산동", "동성로", "동인동", "반월당", "달성공원", "종로2가(대구)", "공평동(대구)", "동인동1가", "동인동2가", "동인동3가", "동인동4가", "삼덕동1가",
        "삼덕동2가", "삼덕동3가", "봉산동(대구)", "장관동", "상서동", "수동", "덕산동", "종로1가(대구)", "사일동", "동일동", "남일동", "전동(대구)",
        "동성로3가", "동문동", "문화동", "동성로2가", "태평로1가(대구)", "교동(대구)", "용덕동", "상덕동", "완전동", "도원동(중)", "수창동", "태평로3가",
        "인교동", "서야동", "서성로1가", "시장북로", "하서동", "남성로", "계산동1가", "계산동2가", "동산동", "서문로2가", "서성로2가", "포정동", "서문로1가",
        "서내동", "북성로2가", "대안동(대구)", "동성로1가", "태평로2가(대구)", "북성로1가", "화전동(대구)", "향촌동", "북내동", "대신동(대구)", "달성동",
        "대봉동"
      ] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["안지랑", "대명동", "이천동", "봉덕동"] },
      { name: "수성구", nameEn: "Suseong-gu", nameJa: "壽城区", nameZh: "寿城区", nameZhTW: "壽城區", dongs: [
        "황금동", "범어동", "신매동", "수성못", "만촌동", "수성동1가", "수성동2가", "수성동3가", "수성동4가", "중동(대구)", "상동", "파동", "두산동",
        "지산동(대구)", "범물동", "시지동", "매호동", "성동", "사월동", "욱수동", "노변동", "삼덕동", "연호동", "이천동(수성)", "고모동", "가천동",
        "대흥동(대구)"
      ] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: [
        "칠성시장", "침산동", "대현동", "칠성동1가", "칠성동2가", "고성동1가", "고성동2가", "고성동3가", "노원동1가", "노원동2가", "노원동3가", "산격동",
        "복현동", "검단동", "동변동", "서변동", "조야동", "노곡동", "읍내동", "동호동(북)", "학정동", "도남동(대구)", "국우동", "구암동", "동천동",
        "관음동", "태전동", "매천동", "팔달동", "금호동", "사수동", "연경동"
      ] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: [
        "팔공산", "신암동", "신천동(대구)", "효목동", "평광동", "봉무동", "불로동(대구)", "도동", "지저동", "입석동", "검사동", "방촌동", "둔산동(대구)",
        "부동", "신평동(대구)", "서호동(대구)", "동호동(동)", "신기동", "율하동", "용계동", "율암동", "상매동", "매여동", "각산동", "신서동", "동내동",
        "괴전동", "금강동", "대림동(대구)", "사복동", "숙천동", "내곡동(대구)", "능성동", "진인동", "도학동", "백안동", "미곡동", "용수동", "신무동",
        "미대동", "내동(대구)", "신용동", "중대동", "송정동(대구)", "덕곡동", "지묘동"
      ] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: ["내당동", "비산동", "평리동(대구)", "상리동", "중리동(대구)", "이현동", "원대동1가", "원대동2가", "원대동3가"] },
      { name: "달성군", nameEn: "Dalseong-gun", nameJa: "達城郡", nameZh: "达城郡", nameZhTW: "達城郡", dongs: ["하빈", "다사", "현풍", "논공읍", "화원읍", "다사읍", "유가읍", "옥포읍", "현풍읍", "가창면", "하빈면", "구지면"] },
      // 🏛️ 군위군 — 2023-07-01 경북에서 대구로 편입. add-city-dongs가 채우도록 빈 구를 먼저 만든다.
      { name: "군위군", nameEn: "Gunwi-gun", nameJa: "軍威郡", nameZh: "军威郡", nameZhTW: "軍威郡", dongs: ["군위읍", "소보면", "효령면", "부계면", "우보면", "의흥면", "산성면", "삼국유사면"] },
      { name: "달서구", nameEn: "Dalseo-gu", nameJa: "達西区", nameZh: "达西区", nameZhTW: "達西區", dongs: [
        "상인동", "용산동", "성당동", "두류동", "파호동", "호림동", "갈산동(대구)", "신당동(대구)", "이곡동", "장동", "장기동(대구)", "죽전동", "감삼동",
        "본리동", "도원동(달서)", "진천동", "유천동", "대천동", "월성동", "월암동", "송현동(대구)", "대곡동(대구)", "본동(대구)", "호산동"
      ] },
    ] },
  { key: "daejeon", name: "대전", nameEn: "Daejeon", nameJa: "大田", nameZh: "大田",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: [
        "은행동", "선화동", "태평동", "대흥동", "목동(대전)", "중촌동", "문창동", "석교동", "호동", "옥계동", "대사동", "부사동", "용두동(대전)",
        "오류동(대전)", "유천동(대전)", "문화동(대전)", "산성동", "사정동", "안영동", "무수동", "구완동", "침산동(대전)", "목달동", "정생동", "어남동",
        "금동"
      ] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: [
        "삼성동", "정동", "가양동", "판암동", "중동", "원동", "인동", "효동", "천동", "가오동", "신흥동", "삼정동(동)", "용운동", "대동(동)",
        "자양동(대전)", "신안동(대전)", "소제동", "용전동", "성남동(대전)", "홍도동", "추동", "비룡동", "주산동", "용계동(동)", "마산동", "효평동", "직동",
        "세천동", "신상동", "신하동", "신촌동", "사성동", "내탑동", "오동(동)", "주촌동", "낭월동", "대별동", "이사동", "대성동", "장척동", "소호동",
        "구도동", "삼괴동", "상소동", "하소동"
      ] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: [
        "둔산동", "복수동", "변동", "도마동", "정림동", "용문동(대전)", "탄방동", "괴정동(대전)", "가장동", "내동(대전)", "갈마동", "월평동", "가수원동",
        "도안동", "관저동", "흑석동(대전)", "매노동", "산직동", "장안동(대전)", "평촌동(서)", "오동(서)", "우명동", "원정동", "용촌동", "봉곡동", "괴곡동",
        "만년동"
      ] },
      { name: "유성구", nameEn: "Yuseong-gu", nameJa: "儒城区", nameZh: "儒城区", nameZhTW: "儒城區", dongs: [
        "장대동", "신성동", "봉산동", "관평동", "봉명동", "원내동", "교촌동", "대정동", "용계동(유성)", "학하동", "계산동(대전)", "성북동(대전)", "세동",
        "송정동(대전)", "방동", "구암동(대전)", "덕명동", "원신흥동", "상대동", "복용동", "갑동", "노은동", "지족동", "죽동", "궁동(대전)", "어은동",
        "구성동", "가정동(대전)", "도룡동", "장동(유성)", "방현동", "화암동", "덕진동", "하기동", "추목동", "자운동", "신봉동", "수남동", "안산동",
        "외삼동", "반석동", "문지동", "전민동", "원촌동", "탑립동", "용산동(대전)", "송강동", "금고동", "대동(유성)", "금탄동", "신동(대전)", "둔곡동",
        "구룡동"
      ] },
      { name: "대덕구", nameEn: "Daedeok-gu", nameJa: "大徳区", nameZh: "大德区", nameZhTW: "大德區", dongs: [
        "신탄진", "중리동", "오정동", "대화동", "읍내동(대전)", "연축동", "신대동", "와동", "송촌동", "법동", "비래동", "석봉동", "목상동(대전)", "문평동",
        "신일동", "덕암동", "상서동(대전)", "평촌동(대덕)", "장동(대덕)", "용호동(대전)", "이현동(대전)", "갈전동", "부수동", "황호동", "삼정동(대덕)",
        "미호동", "신탄진동"
      ] },
    ] },
  { key: "gwangju", name: "광주", nameEn: "Gwangju", nameJa: "光州", nameZh: "光州",
    districts: [
      { name: "광산구", nameEn: "Gwangsan-gu", nameJa: "光山区", nameZh: "光山区", nameZhTW: "光山區", dongs: [
        "송정동", "평동", "첨단동", "도산동", "도호동", "신촌동(광주)", "서봉동", "운수동", "선암동(광주)", "소촌동", "우산동(광산)", "황룡동", "박호동",
        "비아동", "도천동", "수완동", "월계동(광주)", "쌍암동", "산월동", "신창동(광주)", "신가동", "운남동(광주)", "안청동", "진곡동", "장덕동",
        "흑석동(광주)", "하남동", "장수동(광주)", "산정동", "월곡동", "등임동", "산막동", "고룡동", "신룡동", "두정동", "임곡동", "광산동(광산)", "오산동",
        "사호동", "하산동", "유계동", "본덕동", "용봉동(광산)", "요기동", "복룡동", "송대동", "옥동(광주)", "월전동", "장록동", "송촌동(광주)", "지죽동",
        "용동(광주)", "용곡동", "지정동", "명화동", "동산동(광주)", "연산동(광주)", "도덕동", "송산동", "지평동", "오운동", "삼거동", "양동(광산)",
        "내산동", "대산동", "송학동", "신동(광주)", "삼도동", "남산동(광주)", "송치동", "산수동(광산)", "선동(광주)", "지산동(광산)", "왕동", "북산동",
        "명도동", "동호동", "덕림동", "양산동(광산)", "동림동(광산)", "오선동"
      ] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: [
        "충장로", "대인시장", "동명동", "운림동", "지산동", "대인동", "금남로5가", "충장로5가", "수기동", "대의동", "궁동(광주)", "장동(광주)", "계림동",
        "산수동(동)", "남동", "광산동(동)", "금동(광주)", "호남동", "불로동(광주)", "황금동(광주)", "서석동", "소태동", "용연동(광주)", "학동", "월남동",
        "선교동", "내남동", "용산동(광주)", "충장로1가", "충장로2가", "충장로3가", "충장로4가", "금남로1가", "금남로2가", "금남로3가", "금남로4가"
      ] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: [
        "양림동", "봉선동", "사동(광주)", "구동", "서동(광주)", "월산동", "백운동", "주월동", "노대동", "진월동", "덕남동", "행암동", "임암동", "송하동",
        "방림동", "구소동", "양촌동", "도금동", "승촌동", "지석동", "압촌동", "화장동", "칠석동", "석정동", "신장동", "양과동", "이장동", "대지동",
        "원산동", "월성동(광주)"
      ] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: [
        "상무", "양동(서)", "농성동", "광천동", "유촌동", "덕흥동", "쌍촌동", "화정동(광주)", "치평동", "내방동", "서창동(광주)", "세하동", "용두동(서)",
        "풍암동", "벽진동", "금호동(광주)", "마륵동", "매월동", "동천동(광주)"
      ] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: [
        "신안동", "유동", "말바우시장", "운암동", "중흥동", "누문동", "북동", "임동", "용봉동(북)", "동림동(북)", "우산동(북)", "풍향동", "문흥동",
        "각화동", "두암동", "오치동", "삼각동(광주)", "매곡동(광주)", "충효동", "덕의동", "금곡동(광주)", "망월동", "청풍동", "화암동(광주)", "장등동",
        "운정동", "본촌동", "일곡동", "양산동(북)", "연제동", "신용동(광주)", "용두동(북)", "지야동", "태령동", "수곡동", "효령동", "용전동(광주)",
        "용강동(광주)", "생용동", "월출동", "대촌동", "오룡동"
      ] },
    ] },
  { key: "ulsan", name: "울산", nameEn: "Ulsan", nameJa: "蔚山", nameZh: "蔚山",
    districts: [
      { name: "울주군", nameEn: "Ulju-gun", nameJa: "蔚州郡", nameZh: "蔚州郡", nameZhTW: "蔚州郡", dongs: [
        "언양", "봉계", "간절곶", "남창", "언양읍", "온산읍", "온양읍", "범서읍", "청량읍", "삼남읍", "서생면", "웅촌면", "두동면", "두서면", "상북면",
        "삼동면"
      ] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: [
        "신정동", "달동", "무거동", "삼산동", "장생포", "옥동", "두왕동", "여천동", "야음동", "선암동", "상개동", "부곡동(울산)", "고사동", "성암동",
        "황성동", "용연동", "남화동", "용잠동", "장생포동", "매암동"
      ] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: [
        "태화동", "성남동", "병영", "성안동", "학성동", "학산동", "복산동", "북정동", "옥교동", "교동(울산)", "우정동", "유곡동", "다운동", "동동",
        "서동(울산)", "남외동", "장현동", "약사동", "반구동"
      ] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["전하동", "주전", "남목", "일산동", "방어동", "화정동", "미포동", "주전동", "동부동", "서부동"] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: [
        "정자동", "창평동", "호계동", "매곡동", "가대동", "신천동(울산)", "중산동(울산)", "상안동", "천곡동", "달천동", "시례동", "무룡동", "구유동",
        "신명동", "대안동", "당사동", "신현동(울산)", "산하동", "어물동", "명촌동", "진장동", "연암동", "효문동", "양정동(울산)", "화봉동", "송정동(울산)",
        "염포동"
      ] },
    ] },
  { key: "sejong", name: "세종", nameEn: "Sejong", nameJa: "世宗", nameZh: "世宗",
    districts: [
      { name: "세종시", nameEn: "Sejong-si", nameJa: "世宗市", nameZh: "世宗市", nameZhTW: "世宗市", dongs: [
        "세종", "고운동", "나성동", "조치원", "부강", "금남면", "연동면", "연서면", "전의면", "반곡동", "소담동", "보람동", "대평동", "가람동", "한솔동",
        "새롬동", "다정동", "어진동", "종촌동", "아름동", "도담동", "산울동", "해밀동", "합강동", "집현동", "세종동", "누리동", "한별동", "다솜동",
        "용호동(세종)", "조치원읍", "연기면", "부강면", "장군면", "전동면", "소정면"
      ] },
    ] },
  { key: "gyeonggi", name: "경기도", nameEn: "Gyeonggi-do", nameJa: "京畿道", nameZh: "京畿道",
    districts: [
      // 의정부시는 법정동 13곳 전체를 등록해 뒀다(2026-07-25).
      // ⚠️ 2026-07-26 이름 바로잡음: 첫 칩이 "의정부"였는데 **"의정부시 전체"와 헷갈렸다**
      //    (사용자 지적: "의정부 전체 / 의정부동 따로"). 이 칩은 처음부터 **법정동 의정부동**을
      //    가리키는 것이었으므로 이름을 "의정부동"으로 바꿨다. seed.js 53곳도 같이 옮겼다.
      //    이제 위치 고르기에서 "의정부시 전체"(구·군 전체)와 "의정부동"(동네 하나)이 따로 있다.
      { name: "의정부시", nameEn: "Uijeongbu-si", nameJa: "議政府市", nameZh: "议政府市", nameZhTW: "議政府市",
        dongs: ["의정부동", "가능동", "녹양동", "호원동", "장암동", "신곡동", "금오동", "자일동",
          "용현동(의정부)", "민락동(의정부)", "산곡동", "낙양동", "고산동"] },
      // 수원시는 법정동 56곳 전체를 등록해 뒀다(2026-07-27). `docs/새-도시-시작하기.md` 1단계.
      //   출처는 행정표준코드 법정동 목록(폐지되지 않은 것만) — 4개 구를 합쳐 56개다.
      //   ⚠️ 예전엔 칩이 "수원" 하나뿐이었다. 그 칩에 매달려 있던 8곳은 **지번을 확인해**
      //      실제 법정동으로 옮겼다(진미통닭 남수동 117-1, 가보정 인계동 958-1 …).
      //      의정부에서 배운 그대로다 — 도로명이 아니라 지번을 봐야 동이 맞다.
      //   ⚠️ 다른 시에도 있는 이름 5개(하동·영동·중동·정자동·평동)에는 "(수원)"을 붙였다.
      //      울산 정자동·대전 중동·부산 영도처럼 이미 들어 있는 것과 열쇠가 겹치기 때문이다.
      { name: "수원시", nameEn: "Suwon-si", nameJa: "水原市", nameZh: "水原市", nameZhTW: "水原市",
        dongs: [
          // 장안구 11
          "파장동", "정자동(수원)", "이목동", "율전동", "천천동", "영화동", "송죽동", "조원동",
          "연무동", "상광교동", "하광교동",
          // 권선구 16
          "세류동", "평동(수원)", "고색동", "오목천동", "평리동", "서둔동", "구운동", "탑동",
          "금곡동", "호매실동", "곡반정동", "권선동", "장지동", "대황교동", "입북동", "당수동",
          // 팔달구 22
          "팔달로1가", "팔달로2가", "팔달로3가", "남창동", "영동(수원)", "중동(수원)", "구천동",
          "남수동", "매향동", "북수동", "신풍동", "장안동", "교동", "매교동", "매산로1가",
          "매산로2가", "매산로3가", "고등동", "화서동", "지동", "우만동", "인계동",
          // 영통구 7
          "매탄동", "영통동", "원천동", "이의동", "하동(수원)", "신동", "망포동",
        ] },
      { name: "안성시", nameEn: "Anseong-si", nameJa: "安城市", nameZh: "安城市", nameZhTW: "安城市", dongs: [
        "안성", "봉산동(경기도)", "숭인동(경기도)", "영동(안성)", "봉남동", "구포동(경기도)", "동본동", "명륜동(경기도)", "옥천동(경기도)", "낙원동(경기도)",
        "창전동(안성)", "성남동(안성)", "신흥동(안성)", "인지동", "금산동", "연지동(경기도)", "대천동(경기도)", "서인동", "석정동(경기도)", "아양동", "금석동",
        "계동(경기도)", "옥산동", "사곡동", "도기동", "당왕동", "가사동", "가현동", "신건지동", "신소현동", "신모산동", "현수동", "발화동", "중리동(안성)",
        "공도읍", "보개면", "금광면", "서운면", "미양면", "대덕면", "양성면", "원곡면", "일죽면", "죽산면", "삼죽면", "고삼면"
      ] },
      { name: "용인시", nameEn: "Yongin-si", nameJa: "龍仁市", nameZh: "龙仁市", nameZhTW: "龍仁市", dongs: [
        "고기동", "김량장동", "역북동", "삼가동", "남동(경기도)", "유방동", "고림동", "마평동", "운학동", "호동(경기도)", "해곡동", "포곡읍", "모현읍",
        "이동읍", "남사읍", "양지읍", "원삼면", "백암면", "신갈동", "구갈동", "상갈동", "하갈동", "보라동", "지곡동", "공세동", "고매동", "농서동",
        "서천동", "영덕동", "언남동", "마북동", "청덕동", "동백동", "중동(용인)", "상하동", "보정동", "풍덕천동", "죽전동(경기도)", "동천동(경기도)",
        "신봉동(경기도)", "성복동", "상현동"
      ] },
      { name: "포천시", nameEn: "Pocheon-si", nameJa: "抱川市", nameZh: "抱川市", nameZhTW: "抱川市", dongs: [
        "포천", "신읍동", "어룡동", "자작동", "선단동", "설운동", "동교동(경기도)", "소흘읍", "군내면(포천)", "내촌면", "가산면", "신북면", "창수면",
        "영중면", "일동면", "이동면", "영북면", "관인면", "화현면"
      ] },
      { name: "평택시", nameEn: "Pyeongtaek-si", nameJa: "平沢市", nameZh: "平泽市", nameZhTW: "平澤市", dongs: [
        "평택", "서정동", "장당동", "모곡동", "칠괴동", "칠원동", "도일동", "가재동", "장안동(평택)", "이충동", "지산동(경기도)", "독곡동", "신장동(평택)",
        "평택동", "통복동", "군문동", "유천동(경기도)", "합정동(경기도)", "비전동", "동삭동", "세교동(평택)", "지제동", "신대동(경기도)", "소사동(평택)",
        "용이동", "월곡동(경기도)", "청룡동(경기도)", "죽백동", "고덕동(경기도)", "팽성읍", "안중읍", "포승읍", "청북읍", "진위면", "서탄면", "고덕면",
        "오성면", "현덕면"
      ] },
      { name: "광주시", nameEn: "Gwangju-si", nameJa: "広州市", nameZh: "广州市", nameZhTW: "廣州市", dongs: [
        "곤지암", "경안동", "쌍령동", "송정동(광주)", "회덕동", "탄벌동", "목현동", "삼동(광주)", "중대동(경기도)", "직동(경기도)", "태전동(경기도)",
        "장지동(광주)", "역동", "목동(광주)", "고산동(광주)", "신현동(경기도)", "능평동", "문형동", "추자동", "매산동", "양벌동", "초월읍", "곤지암읍",
        "도척면", "퇴촌면", "남종면", "남한산성면"
      ] },
      { name: "동두천시", nameEn: "Dongducheon-si", nameJa: "東豆川市", nameZh: "东豆川市", nameZhTW: "東豆川市", dongs: [
        "동두천", "송내동(동두천)", "지행동", "생연동", "광암동(동두천)", "걸산동", "보산동", "동두천동", "안흥동(동두천)", "상봉암동", "하봉암동", "탑동동",
        "상패동"
      ] },
      { name: "여주시", nameEn: "Yeoju-si", nameJa: "驪州市", nameZh: "骊州市", nameZhTW: "驪州市", dongs: [
        "여주", "상동(여주)", "홍문동", "창동(경기도)", "우만동(여주)", "단현동", "신진동", "하동(여주)", "교동(여주)", "월송동", "가업동", "연라동",
        "상거동", "하거동", "삼교동", "점봉동", "능현동", "멱곡동", "연양동", "매룡동", "천송동", "오학동", "현암동", "오금동(여주)", "가남읍", "점동면",
        "흥천면", "금사면", "세종대왕면", "", "북내면", "강천면", "산북면"
      ] },
      { name: "이천시", nameEn: "Icheon-si", nameJa: "利川市", nameZh: "利川市", nameZhTW: "利川市", dongs: [
        "이천", "창전동(이천)", "관고동", "중리동(이천)", "증일동", "율현동(경기도)", "진리동", "안흥동(이천)", "갈산동(경기도)", "증포동", "송정동(이천)",
        "사음동", "단월동", "대포동(경기도)", "고담동", "장록동(경기도)", "장호원읍", "부발읍", "신둔면", "백사면", "호법면", "마장면", "대월면", "모가면",
        "설성면", "율면"
      ] },
      { name: "가평군", nameEn: "Gapyeong-gun", nameJa: "加平郡", nameZh: "加平郡", nameZhTW: "加平郡", dongs: ["가평", "가평읍", "설악면", "청평면", "상면", "조종면", "북면"] },
      { name: "성남시", nameEn: "Seongnam-si", nameJa: "城南市", nameZh: "城南市", nameZhTW: "城南市", dongs: [
        "성남", "야탑", "판교", "신흥동(성남)", "태평동(경기도)", "수진동", "단대동", "산성동(경기도)", "양지동", "복정동", "창곡동", "신촌동(성남)",
        "오야동", "심곡동(성남)", "고등동(성남)", "상적동", "둔전동", "시흥동(경기도)", "금토동", "사송동", "성남동(성남)", "금광동", "은행동(성남)",
        "상대원동", "여수동", "도촌동", "갈현동(성남)", "하대원동", "중앙동(성남)", "분당동", "수내동", "정자동(성남)", "율동", "서현동", "이매동", "야탑동",
        "판교동", "삼평동", "백현동", "금곡동(성남)", "궁내동", "동원동", "구미동", "운중동", "대장동(성남)", "석운동", "하산운동"
      ] },
      { name: "안양시", nameEn: "Anyang-si", nameJa: "安養市", nameZh: "安养市", nameZhTW: "安養市", dongs: ["안양", "안양동", "석수동", "박달동", "비산동(경기도)", "관양동", "평촌동", "호계동(경기도)"] },
      { name: "부천시", nameEn: "Bucheon-si", nameJa: "富川市", nameZh: "富川市", nameZhTW: "富川市", dongs: [
        "부천", "원미동", "심곡동(부천)", "춘의동", "도당동", "약대동", "소사동(부천)", "역곡동", "중동(부천)", "상동(부천)", "소사본동", "심곡본동",
        "범박동", "괴안동", "송내동(부천)", "옥길동(부천)", "계수동(부천)", "오정동(경기도)", "여월동", "작동", "원종동", "고강동", "대장동(부천)", "삼정동",
        "내동(경기도)"
      ] },
      { name: "고양시", nameEn: "Goyang-si", nameJa: "高陽市", nameZh: "高阳市", nameZhTW: "高陽市", dongs: [
        "고양", "주교동(경기도)", "원당동(경기도)", "신원동(경기도)", "원흥동", "도내동", "성사동", "북한동", "효자동(경기도)", "지축동", "오금동(고양)",
        "삼송동", "동산동(경기도)", "용두동(경기도)", "벽제동", "선유동", "고양동", "대자동", "관산동", "내유동", "토당동", "내곡동(경기도)", "대장동(고양)",
        "화정동(고양)", "강매동", "행주내동", "행주외동", "신평동(경기도)", "행신동", "화전동(경기도)", "현천동", "덕은동", "향동동", "식사동",
        "중산동(경기도)", "정발산동", "장항동", "마두동", "백석동(경기도)", "풍동", "산황동", "사리현동", "지영동", "설문동", "문봉동", "성석동",
        "일산동(경기도)", "주엽동", "탄현동", "대화동(경기도)", "덕이동", "가좌동(경기도)", "구산동(경기도)", "법곳동"
      ] },
      // 2026-08-29 아래 16곳은 지금까지 REGION_TREE에 칸 자체가 없었다(add-city-dongs.mjs가
      // "REGION_TREE에 이 구가 없습니다"로 잡아 줬다). 빈 칸으로 먼저 열어 두고
      // add-city-dongs.mjs --apply로 법정동을 채운다.
      { name: "안산시", nameEn: "Ansan-si", nameJa: "安山市", nameZh: "安山市", nameZhTW: "安山市", dongs: [
        "일동", "이동(안산)", "사동(경기도)", "본오동", "팔곡이동", "양상동", "부곡동(안산)", "성포동", "월피동", "팔곡일동", "건건동", "사사동", "수암동",
        "장상동", "장하동", "고잔동(경기도)", "와동(경기도)", "신길동(경기도)", "성곡동", "원시동", "목내동", "초지동", "원곡동", "선부동", "대부동동",
        "대부북동", "대부남동", "선감동", "풍도동", "화정동(안산)"
      ] },
      { name: "화성시", nameEn: "Hwaseong-si", nameJa: "華城市", nameZh: "华城市", nameZhTW: "華城市", dongs: [
        "새솔동", "우정읍", "향남읍", "남양읍", "마도면", "송산면", "서신면", "팔탄면", "장안면", "양감면", "배양동", "기안동", "봉담읍", "매송면",
        "비봉면", "정남면", "진안동", "병점동", "능동(화성)", "기산동", "반월동", "반정동", "황계동", "송산동(경기도)", "안녕동", "반송동(경기도)", "석우동",
        "청계동(화성)", "영천동(경기도)", "중동(화성)", "신동(화성)", "목동(화성)", "산척동", "장지동(화성)", "송동", "방교동", "금곡동(화성)", "여울동"
      ] },
      { name: "광명시", nameEn: "Gwangmyeong-si", nameJa: "光明市", nameZh: "光明市", nameZhTW: "光明市", dongs: ["광명동", "철산동", "하안동", "소하동", "노온사동", "일직동", "가학동", "옥길동(광명)"] },
      { name: "과천시", nameEn: "Gwacheon-si", nameJa: "果川市", nameZh: "果川市", nameZhTW: "果川市", dongs: ["관문동", "문원동", "갈현동(과천)", "막계동", "과천동", "주암동", "중앙동(과천)", "원문동", "별양동", "부림동"] },
      { name: "구리시", nameEn: "Guri-si", nameJa: "九里市", nameZh: "九里市", nameZhTW: "九里市", dongs: ["갈매동", "사노동", "인창동", "교문동", "수택동", "아천동", "토평동(경기도)"] },
      { name: "남양주시", nameEn: "Namyangju-si", nameJa: "南陽州市", nameZh: "南阳州市", nameZhTW: "南陽州市", dongs: [
        "호평동", "평내동", "금곡동(남양주)", "일패동", "이패동", "삼패동", "수석동", "지금동", "도농동", "별내동", "다산동", "와부읍", "진접읍", "화도읍",
        "진건읍", "오남읍", "퇴계원읍", "별내면", "수동면", "조안면"
      ] },
      { name: "오산시", nameEn: "Osan-si", nameJa: "烏山市", nameZh: "乌山市", nameZhTW: "烏山市", dongs: [
        "오산동(경기도)", "부산동", "원동(경기도)", "궐동", "청학동(경기도)", "가장동(경기도)", "금암동", "수청동", "은계동", "내삼미동", "외삼미동", "양산동",
        "세교동(오산)", "지곶동", "서랑동", "서동(경기도)", "벌음동", "두곡동", "탑동(오산)", "누읍동", "가수동", "고현동", "청호동", "갈곶동"
      ] },
      { name: "시흥시", nameEn: "Siheung-si", nameJa: "始興市", nameZh: "始兴市", nameZhTW: "始興市", dongs: [
        "대야동", "신천동(경기도)", "방산동(경기도)", "포동", "미산동", "은행동(시흥)", "안현동", "매화동", "도창동", "금이동", "과림동", "계수동(시흥)",
        "화정동(시흥)", "능곡동", "하중동(경기도)", "하상동", "광석동", "물왕동", "산현동", "조남동", "논곡동", "목감동", "거모동", "군자동(경기도)",
        "장현동(경기도)", "장곡동", "월곶동", "정왕동", "죽율동", "무지내동", "배곧동"
      ] },
      { name: "군포시", nameEn: "Gunpo-si", nameJa: "軍浦市", nameZh: "军浦市", nameZhTW: "軍浦市", dongs: ["당동", "당정동(군포)", "부곡동(군포)", "산본동", "금정동", "둔대동", "속달동", "대야미동", "도마교동"] },
      { name: "의왕시", nameEn: "Uiwang-si", nameJa: "義王市", nameZh: "义王市", nameZhTW: "義王市", dongs: ["고천동", "이동(의왕)", "삼동(의왕)", "왕곡동", "오전동", "학의동", "내손동", "청계동(의왕)", "포일동", "월암동(경기도)", "초평동"] },
      { name: "하남시", nameEn: "Hanam-si", nameJa: "河南市", nameZh: "河南市", nameZhTW: "河南市", dongs: [
        "천현동", "하산곡동", "창우동", "배알미동", "상산곡동", "신장동(하남)", "당정동(하남)", "덕풍동", "망월동(경기도)", "풍산동", "미사동", "선동(경기도)",
        "감북동", "감일동", "감이동", "학암동", "교산동", "춘궁동", "하사창동", "상사창동", "항동(경기도)", "초일동", "초이동", "광암동(하남)"
      ] },
      { name: "파주시", nameEn: "Paju-si", nameJa: "坡州市", nameZh: "坡州市", nameZhTW: "坡州市", dongs: [
        "금촌동", "아동동", "야동동", "검산동", "맥금동", "교하동", "야당동", "다율동", "오도동", "상지석동", "산남동", "동패동", "당하동(경기도)", "문발동",
        "송촌동(경기도)", "목동동", "하지석동", "서패동", "신촌동(파주)", "연다산동", "와동동", "금릉동", "문산읍", "파주읍", "법원읍", "조리읍", "월롱면",
        "탄현면", "광탄면", "파평면", "적성면", "군내면(파주)", "장단면", "진동면", "진서면"
      ] },
      { name: "김포시", nameEn: "Gimpo-si", nameJa: "金浦市", nameZh: "金浦市", nameZhTW: "金浦市", dongs: [
        "북변동", "걸포동", "운양동", "장기동(경기도)", "감정동", "사우동", "풍무동", "마산동(경기도)", "구래동", "통진읍", "고촌읍", "양촌읍", "대곶면",
        "월곶면", "하성면"
      ] },
      { name: "양주시", nameEn: "Yangju-si", nameJa: "楊州市", nameZh: "杨州市", nameZhTW: "楊州市", dongs: [
        "유양동", "어둔동", "남방동", "마전동(경기도)", "산북동", "광사동", "만송동", "삼숭동", "고읍동", "덕정동", "봉양동", "회암동", "율정동", "옥정동",
        "고암동", "덕계동", "회정동", "백석읍", "은현면", "남면", "광적면", "장흥면"
      ] },
      { name: "연천군", nameEn: "Yeoncheon-gun", nameJa: "漣川郡", nameZh: "涟川郡", nameZhTW: "漣川郡", dongs: ["연천읍", "전곡읍", "군남면", "청산면", "백학면", "미산면", "왕징면", "신서면", "중면", "장남면"] },
      { name: "양평군", nameEn: "Yangpyeong-gun", nameJa: "楊平郡", nameZh: "杨平郡", nameZhTW: "楊平郡", dongs: ["양평읍", "강상면", "강하면", "양서면", "옥천면", "서종면", "단월면", "청운면", "양동면", "지평면", "용문면", "개군면"] },
    ] },
  { key: "gangwon", name: "강원도", nameEn: "Gangwon-do", nameJa: "江原道", nameZh: "江原道",
    districts: [
      { name: "춘천시", nameEn: "Chuncheon-si", nameJa: "春川市", nameZh: "春川市", nameZhTW: "春川市", dongs: [
        "춘천", "봉의동", "요선동", "낙원동(강원도)", "중앙로1가", "중앙로2가", "중앙로3가", "옥천동(춘천)", "조양동(춘천)", "죽림동(강원도)", "운교동",
        "약사동(강원도)", "효자동(강원도)", "소양로1가", "소양로2가", "소양로3가", "소양로4가", "근화동", "우두동", "사농동", "후평동", "온의동",
        "교동(춘천)", "퇴계동", "석사동", "삼천동", "칠전동", "송암동", "신동(강원도)", "중도동", "신북읍", "동면(춘천)", "동산면", "신동면", "남면(춘천)",
        "서면(춘천)", "사북면", "북산면", "동내면", "남산면"
      ] },
      { name: "원주시", nameEn: "Wonju-si", nameJa: "原州市", nameZh: "原州市", nameZhTW: "原州市", dongs: [
        "원주", "중앙동(원주)", "평원동", "원동(원주)", "인동(강원도)", "개운동", "명륜동(강원도)", "단구동", "일산동(강원도)", "학성동(강원도)", "단계동",
        "우산동", "태장동", "봉산동(강원도)", "행구동", "무실동", "관설동", "반곡동(강원도)", "가현동(강원도)", "문막읍", "소초면", "호저면", "지정면",
        "부론면", "귀래면", "흥업면", "판부면", "신림면"
      ] },
      { name: "속초시", nameEn: "Sokcho-si", nameJa: "束草市", nameZh: "束草市", nameZhTW: "束草市", dongs: [
        "속초", "영랑동", "동명동(강원도)", "중앙동(속초)", "금호동(강원도)", "청학동(강원도)", "교동(속초)", "노학동", "조양동(속초)", "청호동(강원도)",
        "대포동(강원도)", "도문동", "설악동", "장사동(강원도)"
      ] },
      { name: "강릉시", nameEn: "Gangneung-si", nameJa: "江陵市", nameZh: "江陵市", nameZhTW: "江陵市", dongs: [
        "강릉", "홍제동(강원도)", "남문동", "명주동", "성내동(강릉)", "임당동", "금학동", "용강동(강원도)", "성남동(강릉)", "옥천동(강릉)", "교동(강릉)",
        "포남동", "초당동", "강문동", "송정동(강릉)", "견소동", "내곡동(강원도)", "회산동", "장현동(강원도)", "박월동", "담산동", "노암동", "유산동",
        "월호평동", "신석동", "입암동", "청량동", "두산동(강원도)", "학동(강원도)", "병산동", "남항진동", "유천동(강원도)", "지변동", "죽헌동", "대전동",
        "운정동(강원도)", "난곡동", "저동", "안현동(강원도)", "운산동", "주문진읍", "성산면", "왕산면", "구정면", "강동면", "옥계면", "사천면", "연곡면"
      ] },
      { name: "양양군", nameEn: "Yangyang-gun", nameJa: "襄陽郡", nameZh: "襄阳郡", nameZhTW: "襄陽郡", dongs: ["양양", "양양읍", "서면(양양)", "손양면", "현북면", "현남면", "강현면"] },
      { name: "고성군", nameEn: "Goseong-gun", nameJa: "高城郡", nameZh: "高城郡", nameZhTW: "高城郡", dongs: ["고성", "간성읍", "거진읍", "현내면", "죽왕면", "토성면", "수동면(강원도)"] },
      { name: "정선군", nameEn: "Jeongseon-gun", nameJa: "旌善郡", nameZh: "旌善郡", nameZhTW: "旌善郡", dongs: ["정선", "정선읍", "고한읍", "사북읍", "신동읍", "남면(정선)", "북평면", "임계면", "화암면", "여량면"] },
      { name: "인제군", nameEn: "Inje-gun", nameJa: "麟蹄郡", nameZh: "麟蹄郡", nameZhTW: "麟蹄郡", dongs: ["인제", "인제읍", "남면(인제)", "북면(인제)", "기린면", "서화면", "상남면"] },
      { name: "동해시", nameEn: "Donghae-si", nameJa: "東海市", nameZh: "东海市", nameZhTW: "東海市", dongs: [
        "천곡동(강원도)", "평릉동", "송정동(동해)", "용정동", "지흥동", "효가동", "동회동", "나안동", "쇄운동", "부곡동(강원도)", "발한동", "북평동",
        "구미동(강원도)", "추암동", "구호동", "단봉동", "지가동", "이도동", "귀운동", "대구동", "호현동", "내동(강원도)", "묵호진동", "삼화동", "이기동",
        "이로동", "어달동", "대진동", "망상동", "심곡동(강원도)", "초구동", "괴란동", "만우동", "신흥동(강원도)", "비천동", "달방동"
      ] },
      { name: "태백시", nameEn: "Taebaek-si", nameJa: "太白市", nameZh: "太白市", nameZhTW: "太白市", dongs: [
        "황지동", "장성동", "금천동", "철암동", "문곡동", "동점동", "소도동", "혈동", "화전동(강원도)", "적각동", "창죽동", "통동", "백산동", "원동(태백)",
        "상사미동", "하사미동", "조탄동"
      ] },
      { name: "삼척시", nameEn: "Samcheok-si", nameJa: "三陟市", nameZh: "三陟市", nameZhTW: "三陟市", dongs: [
        "성내동(삼척)", "성북동(강원도)", "읍상동", "읍중동", "당저동", "교동(삼척)", "갈천동", "증산동(강원도)", "우지동", "마달동", "자원동", "평전동",
        "등봉동", "도경동", "마평동(강원도)", "오사동", "건지동", "원당동(강원도)", "성남동(삼척)", "남양동", "사직동(강원도)", "오분동", "적노동", "조비동",
        "정상동", "정하동", "근산동", "도계읍", "원덕읍", "근덕면", "하장면", "노곡면", "미로면", "가곡면", "신기면"
      ] },
      { name: "홍천군", nameEn: "Hongcheon-gun", nameJa: "洪川郡", nameZh: "洪川郡", nameZhTW: "洪川郡", dongs: ["홍천읍", "화촌면", "두촌면", "내촌면(강원도)", "서석면", "영귀미면", "남면(홍천)", "서면(홍천)", "북방면", "내면"] },
      { name: "횡성군", nameEn: "Hoengseong-gun", nameJa: "橫城郡", nameZh: "横城郡", nameZhTW: "橫城郡", dongs: ["횡성읍", "우천면", "안흥면", "둔내면", "갑천면", "청일면", "공근면", "서원면", "강림면"] },
      { name: "영월군", nameEn: "Yeongwol-gun", nameJa: "寧越郡", nameZh: "宁越郡", nameZhTW: "寧越郡", dongs: ["영월읍", "상동읍", "산솔면", "김삿갓면", "북면(영월)", "남면(영월)", "한반도면", "주천면", "무릉도원면"] },
      { name: "평창군", nameEn: "Pyeongchang-gun", nameJa: "平昌郡", nameZh: "平昌郡", nameZhTW: "平昌郡", dongs: ["평창읍", "미탄면", "방림면", "대화면", "봉평면", "용평면", "진부면", "대관령면"] },
      { name: "철원군", nameEn: "Cheorwon-gun", nameJa: "鐵原郡", nameZh: "铁原郡", nameZhTW: "鐵原郡", dongs: ["철원읍", "김화읍", "갈말읍", "동송읍", "서면(철원)", "근남면", "근북면", "근동면", "원동면", "원남면", "임남면"] },
      { name: "화천군", nameEn: "Hwacheon-gun", nameJa: "華川郡", nameZh: "华川郡", nameZhTW: "華川郡", dongs: ["화천읍", "간동면", "하남면", "상서면", "사내면"] },
      { name: "양구군", nameEn: "Yanggu-gun", nameJa: "楊口郡", nameZh: "杨口郡", nameZhTW: "楊口郡", dongs: ["양구읍", "국토정중앙면", "동면(양구)", "방산면", "해안면"] },
    ] },
  { key: "chungbuk", name: "충청북도", nameEn: "Chungcheongbuk-do", nameJa: "忠清北道", nameZh: "忠清北道",
    districts: [
      { name: "청주시", nameEn: "Cheongju-si", nameJa: "清州市", nameZh: "清州市", nameZhTW: "清州市", dongs: [
        "서문동", "모충동", "성안길", "북문로1가", "북문로2가", "북문로3가", "남문로1가", "남문로2가", "문화동(청주)", "서운동(충청북도)", "남주동",
        "석교동(충청북도)", "수동(충청북도)", "탑동(충청북도)", "대성동(충청북도)", "영운동", "금천동(충청북도)", "용담동", "명암동", "산성동(충청북도)", "용암동",
        "용정동(충청북도)", "방서동", "평촌동(충청북도)", "지북동", "운동동", "월오동", "운천동", "신봉동(충청북도)", "가경동", "복대동", "봉명동(충청북도)",
        "송정동(충청북도)", "강서동", "석곡동", "휴암동", "신전동", "현암동(충청북도)", "동막동", "수의동", "지동동", "서촌동", "신성동(충청북도)",
        "평동(충청북도)", "신대동(충청북도)", "남촌동(충청북도)", "내곡동(충청북도)", "상신동", "원평동", "문암동", "송절동", "화계동", "외북동", "향정동",
        "비하동", "석소동", "정봉동", "신촌동(충청북도)"
      ] },
      { name: "단양군", nameEn: "Danyang-gun", nameJa: "丹陽郡", nameZh: "丹阳郡", nameZhTW: "丹陽郡", dongs: ["단양", "단양읍", "매포읍", "대강면", "가곡면(충청북도)", "영춘면", "어상천면", "적성면(충청북도)", "단성면"] },
      { name: "충주시", nameEn: "Chungju-si", nameJa: "忠州市", nameZh: "忠州市", nameZhTW: "忠州市", dongs: [
        "충주", "수안보", "성내동(충청북도)", "성남동(충청북도)", "성서동", "충인동", "교현동", "용산동(충청북도)", "호암동", "직동(충청북도)",
        "단월동(충청북도)", "풍동(충청북도)", "가주동", "용관동", "용두동(충청북도)", "달천동(충청북도)", "봉방동", "칠금동", "연수동(충청북도)", "목행동",
        "용탄동", "종민동", "안림동", "목벌동", "충의동", "지현동", "문화동(충주)", "금릉동(충청북도)", "주덕읍", "살미면", "수안보면", "대소원면", "신니면",
        "노은면", "앙성면", "중앙탑면", "금가면", "동량면", "산척면", "엄정면", "소태면"
      ] },
      { name: "제천시", nameEn: "Jecheon-si", nameJa: "堤川市", nameZh: "堤川市", nameZhTW: "堤川市", dongs: [
        "제천", "의림동", "서부동(충청북도)", "동현동", "남천동(충청북도)", "교동(충청북도)", "중앙로1가(충청북도)", "중앙로2가(충청북도)", "명동(충청북도)",
        "화산동", "영천동(충청북도)", "하소동(충청북도)", "신월동(충청북도)", "청전동", "모산동", "고암동(충청북도)", "장락동", "흑석동(충청북도)", "두학동",
        "고명동", "신백동", "강제동", "명지동(충청북도)", "산곡동(충청북도)", "왕암동", "천남동", "신동(충청북도)", "자작동(충청북도)", "대랑동", "봉양읍",
        "금성면", "청풍면", "수산면", "덕산면", "한수면", "백운면", "송학면"
      ] },
      { name: "옥천군", nameEn: "Okcheon-gun", nameJa: "沃川郡", nameZh: "沃川郡", nameZhTW: "沃川郡", dongs: ["옥천", "옥천읍", "동이면", "안남면", "안내면", "청성면", "청산면(충청북도)", "이원면", "군서면", "군북면"] },
      { name: "진천군", nameEn: "Jincheon-gun", nameJa: "鎮川郡", nameZh: "镇川郡", nameZhTW: "鎮川郡", dongs: ["진천", "진천읍", "덕산읍", "초평면", "문백면", "백곡면", "이월면", "광혜원면"] },
      { name: "영동군", nameEn: "Yeongdong-gun", nameJa: "永同郡", nameZh: "永同郡", nameZhTW: "永同郡", dongs: ["영동", "영동읍", "용산면", "황간면", "추풍령면", "매곡면", "상촌면", "양강면", "용화면", "학산면", "양산면", "심천면"] },
      { name: "괴산군", nameEn: "Goesan-gun", nameJa: "槐山郡", nameZh: "槐山郡", nameZhTW: "槐山郡", dongs: ["괴산", "괴산읍", "감물면", "장연면", "연풍면", "칠성면", "문광면", "청천면", "청안면", "사리면", "소수면", "불정면"] },
      { name: "보은군", nameEn: "Boeun-gun", nameJa: "報恩郡", nameZh: "报恩郡", nameZhTW: "報恩郡", dongs: ["보은", "보은읍", "속리산면", "장안면(충청북도)", "마로면", "탄부면", "삼승면", "수한면", "회남면", "회인면", "내북면", "산외면"] },
      { name: "음성군", nameEn: "Eumseong-gun", nameJa: "陰城郡", nameZh: "阴城郡", nameZhTW: "陰城郡", dongs: ["음성", "음성읍", "금왕읍", "대소읍", "소이면", "원남면(충청북도)", "맹동면", "삼성면", "생극면", "감곡면"] },
      { name: "증평군", nameEn: "Jeungpyeong-gun", nameJa: "曽坪郡", nameZh: "曾坪郡", nameZhTW: "曾坪郡", dongs: ["증평", "증평읍", "도안면"] },
    ] },
  { key: "chungnam", name: "충청남도", nameEn: "Chungcheongnam-do", nameJa: "忠清南道", nameZh: "忠清南道",
    districts: [
      { name: "천안시", nameEn: "Cheonan-si", nameJa: "天安市", nameZh: "天安市", nameZhTW: "天安市", dongs: [
        "병천", "천안", "대흥동(충청남도)", "성황동", "문화동(충청남도)", "사직동(충청남도)", "영성동", "오룡동(충청남도)", "원성동", "구성동(충청남도)",
        "청수동", "삼룡동", "청당동", "유량동", "봉명동(충청남도)", "다가동", "용곡동(충청남도)", "신방동", "쌍용동(천안)", "신부동", "안서동", "구룡동(천안)",
        "목천읍", "풍세면", "광덕면", "북면(충청남도)", "성남면", "수신면", "병천면", "동면", "와촌동", "성정동", "백석동(충청남도)", "두정동(충청남도)",
        "성성동", "차암동", "불당동", "업성동", "신당동(충청남도)", "부대동", "성환읍", "성거읍", "직산읍", "입장면"
      ] },
      { name: "공주시", nameEn: "Gongju-si", nameJa: "公州市", nameZh: "公州市", nameZhTW: "公州市", dongs: [
        "공주", "반죽동", "봉황동", "중학동(충청남도)", "중동(충청남도)", "산성동(충청남도)", "교동(충청남도)", "웅진동", "금성동(충청남도)", "옥룡동",
        "금학동(충청남도)", "봉정동", "주미동", "태봉동", "오곡동(충청남도)", "신기동(충청남도)", "소학동", "상왕동", "무릉동", "월송동(충청남도)", "신관동",
        "금흥동", "쌍신동", "월미동", "검상동", "석장리동", "송선동", "동현동(충청남도)", "유구읍", "이인면", "탄천면", "계룡면", "반포면", "의당면",
        "정안면", "우성면", "사곡면", "신풍면"
      ] },
      { name: "서산시", nameEn: "Seosan-si", nameJa: "瑞山市", nameZh: "瑞山市", nameZhTW: "瑞山市", dongs: [
        "서산", "해미", "간월도", "읍내동(서산)", "동문동(충청남도)", "갈산동(충청남도)", "온석동", "잠홍동", "수석동(충청남도)", "석림동", "석남동(충청남도)",
        "예천동", "죽성동", "양대동", "오남동", "장동(충청남도)", "덕지천동", "대산읍", "인지면", "부석면", "팔봉면", "지곡면", "성연면", "음암면", "운산면",
        "해미면", "고북면"
      ] },
      { name: "논산시", nameEn: "Nonsan-si", nameJa: "論山市", nameZh: "论山市", nameZhTW: "論山市", dongs: [
        "강경", "화지동", "반월동(충청남도)", "대교동", "부창동", "취암동", "등화동", "지산동(충청남도)", "덕지동", "내동(충청남도)", "강산동", "관촉동",
        "강경읍", "연무읍", "성동면", "광석면", "노성면", "상월면", "부적면", "연산면", "벌곡면", "양촌면", "가야곡면", "은진면", "채운면"
      ] },
      { name: "보령시", nameEn: "Boryeong-si", nameJa: "保寧市", nameZh: "保宁市", nameZhTW: "保寧市", dongs: [
        "대천", "대천동(충청남도)", "죽정동", "화산동(충청남도)", "동대동", "명천동", "궁촌동", "내항동", "남곡동", "요암동", "신흑동", "웅천읍", "주포면",
        "오천면", "천북면", "청소면", "청라면", "남포면", "주산면", "미산면(충청남도)", "성주면", "주교면"
      ] },
      { name: "아산시", nameEn: "Asan-si", nameJa: "牙山市", nameZh: "牙山市", nameZhTW: "牙山市", dongs: [
        "아산", "온천동(충청남도)", "실옥동", "방축동(충청남도)", "기산동(충청남도)", "초사동", "신인동", "법곡동", "장존동", "좌부동", "읍내동(아산)",
        "풍기동", "용화동", "모종동", "권곡동", "배미동", "득산동", "점양동", "신동(충청남도)", "남동(충청남도)", "염치읍", "배방읍", "송악면", "탕정면",
        "음봉면", "둔포면", "영인면", "인주면", "선장면", "도고면", "신창면"
      ] },
      { name: "당진시", nameEn: "Dangjin-si", nameJa: "唐津市", nameZh: "唐津市", nameZhTW: "唐津市", dongs: [
        "당진", "읍내동(당진)", "채운동", "우두동(충청남도)", "원당동(충청남도)", "시곡동", "수청동(충청남도)", "대덕동", "행정동", "용연동(충청남도)",
        "사기소동", "구룡동(당진)", "합덕읍", "송악읍", "고대면", "석문면", "대호지면", "정미면", "면천면", "순성면", "우강면", "신평면", "송산면(충청남도)"
      ] },
      { name: "계룡시", nameEn: "Gyeryong-si", nameJa: "鶏龍市", nameZh: "鸡龙市", nameZhTW: "雞龍市", dongs: ["금암동(충청남도)", "두마면", "엄사면", "신도안면"] },
      { name: "홍성군", nameEn: "Hongseong-gun", nameJa: "洪城郡", nameZh: "洪城郡", nameZhTW: "洪城郡", dongs: ["홍성", "홍성읍", "광천읍", "홍북읍", "금마면", "홍동면", "장곡면", "은하면", "결성면", "서부면", "갈산면", "구항면"] },
      { name: "청양군", nameEn: "Cheongyang-gun", nameJa: "青陽郡", nameZh: "青阳郡", nameZhTW: "青陽郡", dongs: ["청양", "청양읍", "운곡면", "대치면", "정산면", "목면", "청남면", "장평면", "남양면", "화성면", "비봉면(충청남도)"] },
      { name: "태안군", nameEn: "Taean-gun", nameJa: "泰安郡", nameZh: "泰安郡", nameZhTW: "泰安郡", dongs: ["태안", "태안읍", "안면읍", "고남면", "남면(태안)", "근흥면", "소원면", "원북면", "이원면(충청남도)"] },
      { name: "부여군", nameEn: "Buyeo-gun", nameJa: "扶餘郡", nameZh: "扶余郡", nameZhTW: "扶餘郡", dongs: [
        "부여", "부여읍", "규암면", "은산면", "외산면", "내산면", "구룡면", "홍산면", "옥산면", "남면(부여)", "충화면", "양화면", "임천면", "장암면",
        "세도면", "석성면", "초촌면"
      ] },
      { name: "예산군", nameEn: "Yesan-gun", nameJa: "礼山郡", nameZh: "礼山郡", nameZhTW: "禮山郡", dongs: ["예산", "예산읍", "삽교읍", "대술면", "신양면", "광시면", "대흥면", "응봉면", "덕산면(충청남도)", "봉산면", "고덕면(충청남도)", "신암면", "오가면"] },
      { name: "금산군", nameEn: "Geumsan-gun", nameJa: "錦山郡", nameZh: "锦山郡", nameZhTW: "錦山郡", dongs: ["금산", "금산읍", "금성면(충청남도)", "제원면", "부리면", "군북면(충청남도)", "남일면", "남이면", "진산면", "복수면", "추부면"] },
      { name: "서천군", nameEn: "Seocheon-gun", nameJa: "舒川郡", nameZh: "舒川郡", nameZhTW: "舒川郡", dongs: ["서천", "장항", "장항읍", "서천읍", "마서면", "화양면", "기산면", "한산면", "마산면", "시초면", "문산면", "판교면", "종천면", "비인면", "서면"] },
    ] },
  { key: "jeonbuk", name: "전라북도", nameEn: "Jeollabuk-do", nameJa: "全羅北道", nameZh: "全罗北道",
    districts: [
      { name: "전주시", nameEn: "Jeonju-si", nameJa: "全州市", nameZh: "全州市", nameZhTW: "全州市", dongs: [
        "전주", "중앙동1가(전주)", "중앙동2가(전주)", "중앙동3가(전주)", "중앙동4가(전라북도)", "경원동1가", "경원동2가", "경원동3가", "풍남동1가",
        "풍남동2가", "풍남동3가", "전동(전라북도)", "전동3가", "다가동1가", "다가동2가", "다가동3가", "다가동4가", "고사동(전라북도)", "교동(전주)",
        "태평동(전라북도)", "중노송동", "남노송동", "동완산동", "서완산동1가", "서완산동2가", "동서학동", "서서학동", "중화산동1가", "중화산동2가", "서신동",
        "석구동", "원당동(전라북도)", "평화동1가", "평화동2가", "평화동3가", "중인동", "용복동", "삼천동1가", "삼천동2가", "삼천동3가", "효자동1가",
        "효자동2가", "효자동3가", "대성동(전라북도)", "색장동", "상림동", "서노송동", "진북동", "인후동1가", "인후동2가", "덕진동1가", "덕진동2가",
        "금암동(전주)", "팔복동1가", "팔복동2가", "팔복동3가", "산정동(전라북도)", "금상동", "우아동1가", "우아동2가", "우아동3가", "호성동1가", "호성동2가",
        "호성동3가", "전미동1가", "전미동2가", "송천동1가", "송천동2가", "반월동(전라북도)", "화전동(전라북도)", "용정동(전주)", "성덕동", "원동(전라북도)",
        "고랑동", "여의동", "만성동", "장동(전라북도)", "팔복동4가", "도도동", "강흥동", "도덕동(전라북도)", "남정동", "중동(전주)", "여의동2가"
      ] },
      { name: "군산시", nameEn: "Gunsan-si", nameJa: "群山市", nameZh: "群山市", nameZhTW: "群山市", dongs: [
        "군산", "해망동", "신흥동(군산)", "금동(군산)", "월명동", "신창동(전라북도)", "오룡동(전라북도)", "금광동(전라북도)", "신풍동(군산)", "송풍동",
        "문화동(전라북도)", "삼학동", "선양동", "둔율동", "창성동(전라북도)", "명산동", "송창동", "개복동", "중앙로1가(전라북도)", "영화동(전라북도)", "장미동",
        "중앙로2가(전라북도)", "영동(전라북도)", "신영동(전라북도)", "죽성동(전라북도)", "평화동(군산)", "중앙로3가(전라북도)", "대명동(전라북도)", "장재동",
        "미원동", "중동(군산)", "금암동(군산)", "동흥남동", "서흥남동", "조촌동", "경장동", "경암동", "구암동(전라북도)", "내흥동", "개정동",
        "사정동(전라북도)", "수송동(전라북도)", "미장동", "지곡동(전라북도)", "나운동", "미룡동", "소룡동", "오식도동", "비응도동", "신관동(전라북도)", "개사동",
        "산북동(전라북도)", "내초동", "옥구읍", "옥산면(전라북도)", "회현면", "임피면", "서수면", "대야면", "개정면", "성산면(전라북도)", "나포면", "옥도면",
        "옥서면"
      ] },
      { name: "익산시", nameEn: "Iksan-si", nameJa: "益山市", nameZh: "益山市", nameZhTW: "益山市", dongs: [
        "익산", "창인동1가", "창인동2가", "중앙동1가(익산)", "중앙동2가(익산)", "중앙동3가(익산)", "평화동(익산)", "갈산동(전라북도)", "주현동", "인화동1가",
        "인화동2가", "동산동(전라북도)", "마동", "남중동", "모현동1가", "모현동2가", "송학동(전라북도)", "목천동", "만석동(전라북도)", "현영동",
        "신용동(전라북도)", "신동(전라북도)", "영등동", "어양동", "신흥동(익산)", "금강동(전라북도)", "석탄동", "팔봉동", "덕기동", "석왕동", "은기동",
        "정족동", "임상동", "월성동(익산)", "부송동", "용제동", "석암동", "함열읍", "오산면", "황등면", "함라면", "웅포면", "성당면", "용안면", "낭산면",
        "망성면", "여산면", "금마면(전라북도)", "왕궁면", "춘포면", "삼기면", "용동면"
      ] },
      { name: "남원시", nameEn: "Namwon-si", nameJa: "南原市", nameZh: "南原市", nameZhTW: "南原市", dongs: [
        "남원", "동충동", "하정동", "죽항동", "쌍교동", "천거동", "금동(남원)", "조산동", "왕정동", "신정동(남원)", "화정동(전라북도)", "향교동",
        "용정동(남원)", "광치동", "내척동", "산곡동(전라북도)", "도통동", "월락동", "고죽동", "식정동", "갈치동", "노암동(전라북도)", "어현동",
        "신촌동(전라북도)", "운봉읍", "주천면(남원)", "수지면", "송동면", "주생면", "금지면", "대강면(전라북도)", "대산면(남원)", "사매면", "덕과면", "보절면",
        "산동면", "이백면", "아영면", "산내면(남원)", "인월면"
      ] },
      { name: "정읍시", nameEn: "Jeongeup-si", nameJa: "井邑市", nameZh: "井邑市", nameZhTW: "井邑市", dongs: [
        "정읍", "수성동", "장명동", "상동(전라북도)", "시기동", "연지동(전라북도)", "농소동", "하모동", "상평동", "과교동", "삼산동(전라북도)", "진산동",
        "금붕동", "송산동(전라북도)", "신월동(정읍)", "용산동(전라북도)", "교암동", "부전동(전라북도)", "쌍암동(전라북도)", "내장동", "영파동", "하북동",
        "구룡동(전라북도)", "흑암동", "용계동(전라북도)", "공평동(전라북도)", "망제동", "신정동(정읍)", "신태인읍", "북면(전라북도)", "입암면", "소성면",
        "고부면", "영원면", "덕천면", "이평면", "정우면", "태인면", "감곡면(전라북도)", "옹동면", "칠보면", "산내면(정읍)", "산외면(전라북도)"
      ] },
      { name: "김제시", nameEn: "Gimje-si", nameJa: "金堤市", nameZh: "金堤市", nameZhTW: "金堤市", dongs: [
        "요촌동", "신풍동(김제)", "용동(전라북도)", "검산동(전라북도)", "순동", "백학동", "서암동", "신곡동(전라북도)", "교동(김제)", "옥산동(전라북도)",
        "갈공동", "하동(전라북도)", "흥사동", "상동동", "월성동(김제)", "황산동", "난봉동", "오정동(전라북도)", "복죽동", "입석동(전라북도)", "장화동",
        "신덕동", "월봉동", "신월동(김제)", "연정동", "명덕동", "제월동", "도장동", "서정동(전라북도)", "양전동", "만경읍", "죽산면(전라북도)", "백산면(김제)",
        "용지면", "백구면", "부량면", "공덕면", "청하면", "성덕면", "진봉면", "금구면", "봉남면", "황산면", "금산면", "광활면"
      ] },
      { name: "완주군", nameEn: "Wanju-gun", nameJa: "完州郡", nameZh: "完州郡", nameZhTW: "完州郡", dongs: ["삼례읍", "봉동읍", "용진읍", "상관면", "이서면", "소양면", "구이면", "고산면", "비봉면(전라북도)", "운주면", "화산면", "동상면", "경천면"] },
      { name: "부안군", nameEn: "Buan-gun", nameJa: "扶安郡", nameZh: "扶安郡", nameZhTW: "扶安郡", dongs: [
        "부안", "부안읍", "주산면(전라북도)", "동진면", "행안면", "계화면", "보안면", "변산면", "진서면(전라북도)", "백산면(부안)", "상서면(전라북도)",
        "하서면", "줄포면", "위도면"
      ] },
      { name: "진안군", nameEn: "Jinan-gun", nameJa: "鎮安郡", nameZh: "镇安郡", nameZhTW: "鎮安郡", dongs: ["진안", "진안읍", "용담면", "안천면", "동향면", "상전면", "백운면(전라북도)", "성수면(진안)", "마령면", "부귀면", "정천면", "주천면(진안)"] },
      { name: "무주군", nameEn: "Muju-gun", nameJa: "茂朱郡", nameZh: "茂朱郡", nameZhTW: "茂朱郡", dongs: ["무주읍", "무풍면", "설천면", "적상면", "안성면", "부남면"] },
      { name: "장수군", nameEn: "Jangsu-gun", nameJa: "長水郡", nameZh: "长水郡", nameZhTW: "長水郡", dongs: ["장수읍", "산서면", "번암면", "장계면", "천천면", "계남면", "계북면"] },
      { name: "임실군", nameEn: "Imsil-gun", nameJa: "任実郡", nameZh: "任实郡", nameZhTW: "任實郡", dongs: ["임실읍", "청웅면", "운암면", "신평면(전라북도)", "성수면(임실)", "오수면", "신덕면", "삼계면", "관촌면", "강진면", "덕치면", "지사면"] },
      { name: "순창군", nameEn: "Sunchang-gun", nameJa: "淳昌郡", nameZh: "淳昌郡", nameZhTW: "淳昌郡", dongs: ["순창읍", "인계면", "동계면", "풍산면", "금과면", "팔덕면", "쌍치면", "복흥면", "적성면(전라북도)", "유등면", "구림면"] },
      { name: "고창군", nameEn: "Gochang-gun", nameJa: "高敞郡", nameZh: "高敞郡", nameZhTW: "高敞郡", dongs: [
        "고창", "고창읍", "고수면", "아산면", "무장면", "공음면", "상하면", "해리면", "성송면", "대산면(고창)", "심원면", "흥덕면", "성내면",
        "신림면(전라북도)", "부안면"
      ] },
    ] },
  { key: "jeonnam", name: "전라남도", nameEn: "Jeollanam-do", nameJa: "全羅南道", nameZh: "全罗南道",
    districts: [
      { name: "목포시", nameEn: "Mokpo-si", nameJa: "木浦市", nameZh: "木浦市", nameZhTW: "木浦市", dongs: [
        "목포", "용당동(목포)", "산정동(목포)", "연산동(전라남도)", "대성동(전라남도)", "양동", "북교동", "남교동", "호남동(전라남도)", "대안동(전라남도)",
        "창평동(전라남도)", "명륜동(전라남도)", "죽동(전라남도)", "무안동", "측후동", "상락동1가", "상락동2가", "복만동", "동명동(전라남도)", "광동1가",
        "광동2가", "광동3가", "영해동1가", "영해동2가", "행복동1가", "행복동2가", "축복동1가", "축복동2가", "축복동3가", "보광동1가", "보광동2가",
        "보광동3가", "유달동", "대의동1가", "대의동2가", "대의동3가", "중앙동1가(전라남도)", "중앙동2가(전라남도)", "중앙동3가(전라남도)", "만호동", "수강동1가",
        "수강동2가", "해안동1가(전라남도)", "해안동2가(전라남도)", "해안동3가(전라남도)", "해안동4가(전라남도)", "항동(전라남도)", "중동1가", "중동2가",
        "유동(전라남도)", "금동1가", "금동2가", "경동1가", "경동2가", "서산동", "금화동", "온금동", "죽교동", "상동(전라남도)", "용해동", "석현동(목포)",
        "달동(전라남도)", "율도동", "대양동", "옥암동"
      ] },
      { name: "담양군", nameEn: "Damyang-gun", nameJa: "潭陽郡", nameZh: "潭阳郡", nameZhTW: "潭陽郡", dongs: [
        "담양", "담양읍", "봉산면(전라남도)", "고서면", "가사문학면", "창평면", "대덕면(전라남도)", "무정면", "금성면(전라남도)", "용면", "월산면", "수북면",
        "대전면"
      ] },
      { name: "여수시", nameEn: "Yeosu-si", nameJa: "麗水市", nameZh: "丽水市", nameZhTW: "麗水市", dongs: [
        "여수", "종화동", "수정동(전라남도)", "공화동", "관문동(전라남도)", "고소동", "동산동(전라남도)", "중앙동(여수)", "교동(여수)", "군자동(전라남도)",
        "충무동", "연등동", "광무동", "서교동(전라남도)", "봉강동", "봉산동(전라남도)", "남산동(전라남도)", "국동", "신월동(전라남도)", "여서동", "문수동",
        "오림동", "미평동", "둔덕동", "오천동(여수)", "만흥동", "덕충동", "경호동", "학동(전라남도)", "학용동", "안산동(전라남도)", "소호동(전라남도)",
        "시전동", "신기동(전라남도)", "웅천동", "선원동", "여천동(전라남도)", "화장동(전라남도)", "주삼동", "봉계동", "해산동", "화치동", "월하동", "평여동",
        "중흥동(전라남도)", "적량동", "월내동", "묘도동", "낙포동", "신덕동(전라남도)", "상암동(전라남도)", "호명동", "돌산읍", "소라면", "율촌면",
        "화양면(전라남도)", "남면(여수)", "화정면", "삼산면(여수)"
      ] },
      { name: "광양시", nameEn: "Gwangyang-si", nameJa: "光陽市", nameZh: "光阳市", nameZhTW: "光陽市", dongs: [
        "광양", "황금동(전라남도)", "황길동", "도이동", "성황동(전라남도)", "중군동", "중동(전라남도)", "마동(전라남도)", "광영동", "태인동", "금호동(전라남도)",
        "광양읍", "봉강면", "옥룡면", "옥곡면", "진상면", "진월면", "다압면"
      ] },
      { name: "순천시", nameEn: "Suncheon-si", nameJa: "順天市", nameZh: "顺天市", nameZhTW: "順天市", dongs: [
        "순천", "삼거동(전라남도)", "와룡동(전라남도)", "영동(전라남도)", "옥천동(전라남도)", "행동", "금곡동(전라남도)", "매곡동(전라남도)", "석현동(순천)",
        "가곡동", "용당동(순천)", "조곡동", "생목동", "덕암동(전라남도)", "연향동", "풍덕동", "남정동(전라남도)", "인제동", "저전동", "장천동", "남내동(순천)",
        "중앙동(순천)", "동외동", "교량동", "대룡동", "홍내동", "오천동(순천)", "덕월동", "야흥동", "인월동", "안풍동", "대대동", "왕지동", "조례동",
        "승주읍", "해룡면", "서면(전라남도)", "황전면", "월등면", "주암면", "송광면", "외서면", "낙안면", "별량면", "상사면"
      ] },
      { name: "나주시", nameEn: "Naju-si", nameJa: "羅州市", nameZh: "罗州市", nameZhTW: "羅州市", dongs: [
        "나주", "토계동", "송월동(전라남도)", "안창동", "삼영동", "교동(나주)", "서내동(전라남도)", "산정동(나주)", "경현동", "보산동(전라남도)", "금계동",
        "금성동(전라남도)", "남내동(나주)", "과원동", "성북동(전라남도)", "중앙동(나주)", "대호동", "송촌동(전라남도)", "석현동(나주)", "청동",
        "남외동(전라남도)", "죽림동(전라남도)", "삼도동(전라남도)", "영산동", "용산동(전라남도)", "관정동", "평산동", "부덕동", "이창동", "대기동", "운곡동",
        "동수동", "오량동", "진포동", "빛가람동", "남평읍", "세지면", "왕곡면", "반남면", "공산면", "동강면(나주)", "다시면", "문평면", "노안면", "금천면",
        "산포면", "다도면", "봉황면"
      ] },
      { name: "해남군", nameEn: "Haenam-gun", nameJa: "海南郡", nameZh: "海南郡", nameZhTW: "海南郡", dongs: [
        "해남", "해남읍", "삼산면(해남)", "화산면(전라남도)", "현산면", "송지면", "북평면(전라남도)", "북일면(해남)", "옥천면(전라남도)", "계곡면",
        "마산면(해남)", "황산면(전라남도)", "산이면", "문내면", "화원면"
      ] },
      { name: "보성군", nameEn: "Boseong-gun", nameJa: "寶城郡", nameZh: "宝城郡", nameZhTW: "寶城郡", dongs: ["벌교", "보성읍", "벌교읍", "노동면", "미력면", "겸백면", "율어면", "복내면", "문덕면", "조성면", "득량면", "회천면", "웅치면"] },
      { name: "강진군", nameEn: "Gangjin-gun", nameJa: "康津郡", nameZh: "康津郡", nameZhTW: "康津郡", dongs: ["강진", "강진읍", "군동면", "칠량면", "대구면", "도암면(강진)", "신전면", "성전면", "작천면", "병영면", "옴천면", "마량면"] },
      { name: "장흥군", nameEn: "Jangheung-gun", nameJa: "長興郡", nameZh: "长兴郡", nameZhTW: "長興郡", dongs: ["장흥", "장흥읍", "관산읍", "대덕읍", "용산면(전라남도)", "안양면", "장동면", "장평면(전라남도)", "유치면", "부산면", "회진면"] },
      { name: "함평군", nameEn: "Hampyeong-gun", nameJa: "咸平郡", nameZh: "咸平郡", nameZhTW: "咸平郡", dongs: ["함평", "함평읍", "손불면", "신광면", "학교면", "엄다면", "대동면", "나산면", "해보면", "월야면"] },
      { name: "무안군", nameEn: "Muan-gun", nameJa: "務安郡", nameZh: "务安郡", nameZhTW: "務安郡", dongs: ["무안", "무안읍", "일로읍", "삼향읍", "몽탄면", "청계면", "현경면", "망운면", "해제면", "운남면"] },
      { name: "영광군", nameEn: "Yeonggwang-gun", nameJa: "霊光郡", nameZh: "灵光郡", nameZhTW: "靈光郡", dongs: ["법성포", "영광읍", "백수읍", "홍농읍", "대마면", "묘량면", "불갑면", "군서면(영광)", "군남면(전라남도)", "염산면", "법성면", "낙월면"] },
      { name: "구례군", nameEn: "Gurye-gun", nameJa: "求礼郡", nameZh: "求礼郡", nameZhTW: "求禮郡", dongs: ["구례", "구례읍", "문척면", "간전면", "토지면", "마산면(구례)", "광의면", "용방면", "산동면(전라남도)"] },
      { name: "곡성군", nameEn: "Gokseong-gun", nameJa: "谷城郡", nameZh: "谷城郡", nameZhTW: "谷城郡", dongs: ["곡성", "곡성읍", "오곡면", "삼기면(전라남도)", "석곡면", "목사동면", "죽곡면", "고달면", "옥과면", "입면", "겸면", "오산면(전라남도)"] },
      { name: "영암군", nameEn: "Yeongam-gun", nameJa: "霊岩郡", nameZh: "灵岩郡", nameZhTW: "靈岩郡", dongs: ["독천", "영암읍", "삼호읍", "덕진면", "금정면", "신북면(전라남도)", "시종면", "도포면", "군서면(영암)", "서호면", "학산면(전라남도)", "미암면"] },
      { name: "진도군", nameEn: "Jindo-gun", nameJa: "珍島郡", nameZh: "珍岛郡", nameZhTW: "珍島郡", dongs: ["진도", "진도읍", "군내면", "고군면", "의신면", "임회면", "지산면", "조도면"] },
      { name: "고흥군", nameEn: "Goheung-gun", nameJa: "高興郡", nameZh: "高兴郡", nameZhTW: "高興郡", dongs: [
        "과역", "고흥읍", "도양읍", "풍양면", "도덕면", "금산면(전라남도)", "도화면", "포두면", "봉래면", "점암면", "과역면", "남양면(전라남도)",
        "동강면(고흥)", "대서면", "두원면", "영남면", "동일면"
      ] },
      { name: "완도군", nameEn: "Wando-gun", nameJa: "莞島郡", nameZh: "莞岛郡", nameZhTW: "莞島郡", dongs: ["완도", "완도읍", "금일읍", "노화읍", "군외면", "신지면", "고금면", "약산면", "청산면(전라남도)", "소안면", "금당면", "보길면", "생일면"] },
      { name: "장성군", nameEn: "Jangseong-gun", nameJa: "長城郡", nameZh: "长城郡", nameZhTW: "長城郡", dongs: ["장성", "장성읍", "진원면", "남면(장성)", "동화면", "삼서면", "삼계면(전라남도)", "황룡면", "서삼면", "북일면(장성)", "북이면", "북하면"] },
      { name: "화순군", nameEn: "Hwasun-gun", nameJa: "和順郡", nameZh: "和顺郡", nameZhTW: "和順郡", dongs: [
        "화순읍", "한천면", "춘양면", "청풍면(전라남도)", "이양면", "능주면", "도곡면", "도암면(화순)", "이서면(전라남도)", "백아면", "동복면", "사평면",
        "동면(전라남도)"
      ] },
      { name: "신안군", nameEn: "Sinan-gun", nameJa: "新安郡", nameZh: "新安郡", nameZhTW: "新安郡", dongs: ["지도읍", "압해읍", "증도면", "임자면", "자은면", "비금면", "도초면", "흑산면", "하의면", "신의면", "장산면", "안좌면", "팔금면", "암태면"] },
    ] },
  { key: "gyeongbuk", name: "경상북도", nameEn: "Gyeongsangbuk-do", nameJa: "慶尚北道", nameZh: "庆尚北道",
    districts: [
      { name: "경주시", nameEn: "Gyeongju-si", nameJa: "慶州市", nameZh: "庆州市", nameZhTW: "慶州市", dongs: [
        "경주", "동부동(경주)", "서부동(경주)", "북부동", "성동동(경주)", "황오동", "노동동", "노서동", "성건동", "사정동(경주)", "황남동", "교동(경주)",
        "인왕동", "탑동(경상북도)", "충효동(경상북도)", "서악동", "효현동", "광명동(경상북도)", "동방동", "도지동", "남산동(경주)", "배반동", "구황동",
        "보문동", "황성동(경상북도)", "용강동(경상북도)", "동천동(경상북도)", "평동(경상북도)", "조양동", "시동", "시래동", "구정동", "마동(경상북도)",
        "하동(경상북도)", "진현동", "천군동", "신평동(경주)", "덕동", "암곡동", "황용동", "북군동", "손곡동", "율동(경상북도)", "배동", "석장동", "감포읍",
        "안강읍", "건천읍", "외동읍", "문무대왕면", "양남면", "내남면", "산내면", "서면(경주)", "현곡면", "강동면(경상북도)", "천북면(경상북도)"
      ] },
      { name: "안동시", nameEn: "Andong-si", nameJa: "安東市", nameZh: "安东市", nameZhTW: "安東市", dongs: [
        "안동", "삼산동(경상북도)", "서부동(안동)", "북문동", "명륜동(경상북도)", "신안동(경상북도)", "율세동", "옥정동(경상북도)", "신세동", "법흥동", "용상동",
        "동문동(경상북도)", "동부동(안동)", "운흥동", "천리동", "남부동", "남문동(경상북도)", "안흥동", "대석동", "옥야동", "광석동(경상북도)", "당북동",
        "태화동(경상북도)", "화성동", "목성동", "법상동", "금곡동(경상북도)", "평화동(안동)", "안기동", "운안동", "성곡동(경상북도)", "상아동", "안막동",
        "옥동(경상북도)", "이천동(경상북도)", "노하동", "송현동(경상북도)", "송천동", "석동동", "정상동(경상북도)", "정하동(경상북도)", "수상동",
        "수하동(경상북도)", "풍산읍", "와룡면", "북후면", "서후면", "풍천면", "일직면", "남후면", "남선면", "임하면", "길안면", "임동면", "예안면", "도산면",
        "녹전면"
      ] },
      { name: "포항시", nameEn: "Pohang-si", nameJa: "浦項市", nameZh: "浦项市", nameZhTW: "浦項市", dongs: [
        "구룡포", "죽도동", "환여동", "상도동(경상북도)", "대도동", "해도동", "송도동(경상북도)", "청림동", "일월동", "송정동(포항)", "송내동", "괴동동",
        "동촌동", "장흥동", "인덕동", "호동(경상북도)", "효자동(경상북도)", "지곡동(경상북도)", "대잠동", "이동", "구룡포읍", "연일읍", "오천읍", "대송면",
        "동해면", "장기면", "호미곶면", "대흥동(경상북도)", "신흥동(경상북도)", "남빈동", "상원동", "여천동(포항)", "중앙동(경상북도)", "덕산동(경상북도)",
        "덕수동", "대신동(경상북도)", "동빈1가", "동빈2가", "학산동(경상북도)", "항구동", "득량동", "학잠동", "용흥동", "우현동", "창포동", "두호동",
        "장성동(경상북도)", "양덕동", "환호동", "여남동", "흥해읍", "신광면(경상북도)", "청하면(경상북도)", "송라면", "기계면", "죽장면", "기북면"
      ] },
      { name: "영주시", nameEn: "Yeongju-si", nameJa: "榮州市", nameZh: "荣州市", nameZhTW: "榮州市", dongs: [
        "영주", "영주동(경상북도)", "상망동", "하망동", "휴천동", "가흥동", "문정동(경상북도)", "고현동(경상북도)", "창진동", "상줄동", "조와동", "조암동",
        "적서동", "아지동", "풍기읍", "이산면", "평은면", "문수면", "장수면", "안정면", "봉현면", "순흥면", "단산면", "부석면(경상북도)"
      ] },
      { name: "구미시", nameEn: "Gumi-si", nameJa: "亀尾市", nameZh: "龟尾市", nameZhTW: "龜尾市", dongs: [
        "선산", "금오산", "원평동(경상북도)", "지산동(경상북도)", "도량동", "봉곡동(경상북도)", "부곡동(구미)", "선기동", "수점동", "남통동", "형곡동",
        "송정동(구미)", "신평동(구미)", "비산동(경상북도)", "공단동", "광평동", "사곡동(경상북도)", "상모동", "임은동", "오태동", "신동(경상북도)",
        "구평동(경상북도)", "황상동", "인의동(경상북도)", "진평동", "시미동", "임수동", "양호동", "거의동", "옥계동(경상북도)", "구포동(경상북도)", "금전동",
        "선산읍", "고아읍", "산동읍", "무을면", "옥성면", "도개면", "해평면", "장천면"
      ] },
      { name: "문경시", nameEn: "Mungyeong-si", nameJa: "聞慶市", nameZh: "闻庆市", nameZhTW: "聞慶市", dongs: [
        "문경", "점촌동(문경)", "영신동", "흥덕동", "우지동(경상북도)", "창동(경상북도)", "신기동(문경)", "불정동", "유곡동(문경)", "공평동(경상북도)",
        "모전동", "윤직동", "문경읍", "가은읍", "영순면", "산양면", "호계면", "산북면(경상북도)", "동로면", "마성면", "농암면"
      ] },
      { name: "영덕군", nameEn: "Yeongdeok-gun", nameJa: "盈徳郡", nameZh: "盈德郡", nameZhTW: "盈德郡", dongs: ["강구항", "영덕읍", "강구면", "남정면", "달산면", "지품면", "축산면", "영해면", "병곡면", "창수면(경상북도)"] },
      { name: "울진군", nameEn: "Uljin-gun", nameJa: "蔚珍郡", nameZh: "蔚珍郡", nameZhTW: "蔚珍郡", dongs: ["죽변", "울진읍", "평해읍", "북면(울진)", "근남면(경상북도)", "기성면", "온정면", "죽변면", "후포면", "금강송면", "매화면"] },
      { name: "청송군", nameEn: "Cheongsong-gun", nameJa: "青松郡", nameZh: "青松郡", nameZhTW: "青松郡", dongs: ["청송", "청송읍", "주왕산면", "부남면(경상북도)", "현동면", "현서면", "안덕면(경상북도)", "파천면", "진보면"] },
      { name: "예천군", nameEn: "Yecheon-gun", nameJa: "醴泉郡", nameZh: "醴泉郡", nameZhTW: "醴泉郡", dongs: [
        "용궁", "예천읍", "호명읍", "용문면(경상북도)", "감천면(예천)", "보문면", "유천면", "용궁면", "개포면", "지보면", "풍양면(경상북도)", "효자면",
        "은풍면"
      ] },
      { name: "의성군", nameEn: "Uiseong-gun", nameJa: "義城郡", nameZh: "义城郡", nameZhTW: "義城郡", dongs: [
        "의성", "의성읍", "단촌면", "점곡면", "옥산면(경상북도)", "사곡면(경상북도)", "춘산면", "가음면", "금성면(경상북도)", "봉양면", "비안면", "구천면",
        "단밀면", "단북면", "안계면", "다인면", "신평면(경상북도)", "안평면", "안사면"
      ] },
      { name: "김천시", nameEn: "Gimcheon-si", nameJa: "金泉市", nameZh: "金泉市", nameZhTW: "金泉市", dongs: [
        "지례", "감호동", "용두동(경상북도)", "모암동", "성내동(김천)", "평화동(김천)", "남산동(김천)", "황금동(경상북도)", "신음동", "교동(김천)",
        "삼락동(경상북도)", "문당동", "다수동", "백옥동", "부곡동(김천)", "지좌동", "덕곡동(경상북도)", "대광동", "응명동", "양천동", "아포읍", "농소면",
        "남면(경상북도)", "개령면", "감문면", "어모면", "봉산면(경상북도)", "대항면", "감천면(김천)", "조마면", "구성면", "지례면", "부항면",
        "대덕면(경상북도)", "증산면"
      ] },
      { name: "상주시", nameEn: "Sangju-si", nameJa: "尚州市", nameZh: "尚州市", nameZhTW: "尚州市", dongs: [
        "상주", "성하동", "성동동(상주)", "인봉동", "복룡동(경상북도)", "냉림동", "서성동", "남성동", "서문동(경상북도)", "무양동", "낙양동(경상북도)",
        "개운동(경상북도)", "신봉동(경상북도)", "가장동(경상북도)", "양촌동(경상북도)", "지천동", "오대동", "흥각동", "거동동", "인평동", "서곡동", "화개동",
        "외답동", "헌신동", "병성동", "도남동(상주)", "낙상동", "중덕동", "초산동", "화산동(경상북도)", "계산동(경상북도)", "부원동", "죽전동(경상북도)",
        "만산동", "연원동", "남장동", "남적동", "함창읍", "중동면", "사벌국면", "낙동면", "청리면", "공성면", "외남면", "내서면", "모동면", "모서면",
        "화동면", "화서면", "화북면(상주)", "외서면(경상북도)", "은척면", "공검면", "이안면", "화남면(상주)"
      ] },
      { name: "영천시", nameEn: "Yeongcheon-si", nameJa: "永川市", nameZh: "永川市", nameZhTW: "永川市", dongs: [
        "조교동", "망정동", "야사동", "문내동", "문외동", "창구동", "교촌동(경상북도)", "과전동", "성내동(영천)", "화룡동", "도동(경상북도)", "금노동",
        "완산동", "범어동(경상북도)", "작산동", "봉동", "본촌동(경상북도)", "채신동", "괴연동", "대전동(경상북도)", "녹전동", "도림동(경상북도)", "오미동",
        "오수동", "쌍계동", "도남동(영천)", "매산동(경상북도)", "언하동", "신기동(영천)", "서산동(경상북도)", "금호읍", "청통면", "신녕면", "화산면(경상북도)",
        "화북면(영천)", "화남면(영천)", "자양면", "임고면", "고경면", "북안면", "대창면"
      ] },
      { name: "경산시", nameEn: "Gyeongsan-si", nameJa: "慶山市", nameZh: "庆山市", nameZhTW: "慶山市", dongs: [
        "삼남동", "삼북동", "서상동", "신교동(경상북도)", "상방동", "백천동", "옥곡동", "사정동(경산)", "옥산동(경상북도)", "중산동(경상북도)", "정평동",
        "대평동(경상북도)", "대정동(경상북도)", "임당동(경상북도)", "대동", "계양동", "중방동", "조영동", "남방동(경상북도)", "내동(경상북도)", "여천동(경산)",
        "유곡동(경산)", "신천동(경상북도)", "점촌동(경산)", "평산동(경상북도)", "사동(경상북도)", "삼풍동", "갑제동", "하양읍", "진량읍", "압량읍", "와촌면",
        "자인면", "용성면", "남산면(경상북도)", "남천면"
      ] },
      { name: "영양군", nameEn: "Yeongyang-gun", nameJa: "英陽郡", nameZh: "英阳郡", nameZhTW: "英陽郡", dongs: ["영양읍", "입암면(경상북도)", "청기면", "일월면", "수비면", "석보면"] },
      { name: "청도군", nameEn: "Cheongdo-gun", nameJa: "清道郡", nameZh: "清道郡", nameZhTW: "清道郡", dongs: ["화양읍", "청도읍", "각남면", "풍각면", "각북면", "이서면(경상북도)", "운문면", "금천면(경상북도)", "매전면"] },
      { name: "고령군", nameEn: "Goryeong-gun", nameJa: "高霊郡", nameZh: "高灵郡", nameZhTW: "高靈郡", dongs: ["대가야읍", "덕곡면", "운수면", "성산면(경상북도)", "다산면", "개진면", "우곡면", "쌍림면"] },
      { name: "성주군", nameEn: "Seongju-gun", nameJa: "星州郡", nameZh: "星州郡", nameZhTW: "星州郡", dongs: ["성주읍", "선남면", "용암면", "수륜면", "가천면", "금수강산면", "대가면", "벽진면", "초전면", "월항면"] },
      { name: "칠곡군", nameEn: "Chilgok-gun", nameJa: "漆谷郡", nameZh: "漆谷郡", nameZhTW: "漆谷郡", dongs: ["왜관읍", "북삼읍", "석적읍", "지천면", "동명면", "가산면(경상북도)", "약목면", "기산면(경상북도)"] },
      { name: "봉화군", nameEn: "Bonghwa-gun", nameJa: "奉化郡", nameZh: "奉化郡", nameZhTW: "奉化郡", dongs: ["봉화읍", "물야면", "봉성면", "법전면", "춘양면(경상북도)", "소천면", "재산면", "명호면", "상운면", "석포면"] },
      { name: "울릉군", nameEn: "Ulleung-gun", nameJa: "鬱陵郡", nameZh: "郁陵郡", nameZhTW: "鬱陵郡", dongs: ["울릉읍", "서면(울릉)", "북면(울릉)"] },
    ] },
  { key: "gyeongnam", name: "경상남도", nameEn: "Gyeongsangnam-do", nameJa: "慶尚南道", nameZh: "庆尚南道",
    districts: [
      { name: "통영시", nameEn: "Tongyeong-si", nameJa: "統営市", nameZh: "统营市", nameZhTW: "統營市", dongs: [
        "통영", "도천동(통영)", "서호동(경상남도)", "명정동", "항남동", "중앙동(통영)", "문화동(통영)", "태평동(통영)", "동호동(경상남도)", "정량동", "북신동",
        "무전동", "평림동", "인평동(경상남도)", "당동(경상남도)", "미수동", "봉평동", "도남동(경상남도)", "산양읍", "용남면", "도산면(경상남도)", "광도면",
        "욕지면", "한산면(경상남도)", "사량면"
      ] },
      { name: "진주시", nameEn: "Jinju-si", nameJa: "晋州市", nameZh: "晋州市", nameZhTW: "晉州市", dongs: [
        "진주", "망경동", "주약동", "강남동", "칠암동", "본성동", "동성동(진주)", "남성동(진주)", "인사동(진주)", "대안동(경상남도)", "평안동(진주)",
        "중안동", "계동(경상남도)", "봉곡동(진주)", "상봉동(경상남도)", "봉래동", "수정동(경상남도)", "장대동(경상남도)", "옥봉동", "상대동(경상남도)", "하대동",
        "상평동(경상남도)", "초전동", "장재동(경상남도)", "하촌동", "신안동(경상남도)", "평거동", "이현동(경상남도)", "유곡동(경상남도)", "판문동", "귀곡동(진주)",
        "가좌동(경상남도)", "호탄동", "충무공동", "문산읍(경상남도)", "내동면", "정촌면", "금곡면", "진성면", "일반성면", "이반성면", "사봉면", "지수면", "대곡면",
        "금산면(경상남도)", "집현면", "미천면", "명석면", "대평면", "수곡면"
      ] },
      { name: "창원시", nameEn: "Changwon-si", nameJa: "昌原市", nameZh: "昌原市", nameZhTW: "昌原市", dongs: [
        "마산", "진해", "상남동", "가포동", "북동(경상남도)", "중동(경상남도)", "서상동(창원)", "소답동", "도계동", "동정동", "소계동", "용동(경상남도)",
        "덕정동(창원)", "지귀동", "서곡동(경상남도)", "봉림동(경상남도)", "퇴촌동(창원)", "명곡동(창원)", "반계동", "사화동", "차용동", "내리동", "명서동",
        "사림동", "봉곡동(창원)", "팔용동", "동읍", "북면(경상남도)", "대산면(창원)", "토월동", "사파정동", "가음정동", "외동(창원)", "대방동(창원)",
        "남산동(경상남도)", "삼정자동", "천선동", "불모산동", "안민동", "내동(창원)", "남지동", "상복동", "완암동", "창곡동(경상남도)", "월림동", "적현동",
        "양곡동", "반송동(경상남도)", "귀산동", "귀곡동(창원)", "귀현동", "신촌동(경상남도)", "반지동", "중앙동(창원)", "반림동", "성주동", "웅남동", "사파동",
        "가음동", "성산동(경상남도)", "남양동(창원)", "용지동", "용호동(경상남도)", "신월동(창원)", "대원동", "두대동", "삼동동", "교방동", "교원동",
        "남성동(창원)", "대내동", "대성동1가", "대성동2가", "대외동", "대창동", "덕동동", "동성동(창원)", "두월동1가", "두월동2가", "두월동3가",
        "문화동(창원)", "반월동(경상남도)", "부림동(경상남도)", "산호동", "서성동(경상남도)", "성호동", "수성동(경상남도)", "신창동(경상남도)", "신포동1가",
        "신포동2가", "신흥동(창원)", "완월동", "월남동1가", "월남동2가", "월남동3가", "월남동4가", "월남동5가", "월영동", "월포동", "예곡동", "오동동",
        "우산동(경상남도)", "유록동", "자산동", "장군동1가", "장군동2가", "장군동3가", "장군동4가", "장군동5가", "중성동", "중앙동1가(경상남도)",
        "중앙동2가(경상남도)", "중앙동3가(경상남도)", "창동(경상남도)", "창포동1가", "창포동2가", "창포동3가", "청계동", "추산동", "평화동", "화영동", "해운동",
        "현동(창원)", "홍문동(경상남도)", "구산면", "진동면(경상남도)", "진북면", "진전면", "구암동(경상남도)", "두척동", "봉암동", "석전동", "양덕동(경상남도)",
        "합성동", "회성동", "회원동", "내서읍", "동상동(창원)", "도천동(창원)", "도만동", "비봉동", "태평동(창원)", "충의동(경상남도)", "무송동",
        "인의동(경상남도)", "숭인동(경상남도)", "대영동", "남빈동(경상남도)", "앵곡동", "제황산동", "속천동", "대죽동", "안곡동", "수송동(경상남도)", "회현동",
        "익선동(경상남도)", "창선동", "대천동(경상남도)", "광화동", "통신동", "부흥동", "중평동", "근화동(경상남도)", "송죽동(경상남도)", "화천동",
        "송학동(경상남도)", "대흥동(경상남도)", "평안동(창원)", "충무동(경상남도)", "인사동(창원)", "여좌동", "태백동", "경화동", "석동", "이동(창원)",
        "자은동", "덕산동(경상남도)", "풍호동", "장천동(경상남도)", "행암동(경상남도)", "북부동(창원)", "성내동(경상남도)", "서중동", "남문동(경상남도)", "제덕동",
        "수도동", "연도동", "명동(창원)", "죽곡동", "원포동", "마천동(경상남도)", "소사동", "대장동", "두동", "청안동", "안골동", "용원동",
        "가주동(경상남도)"
      ] },
      { name: "김해시", nameEn: "Gimhae-si", nameJa: "金海市", nameZh: "金海市", nameZhTW: "金海市", dongs: [
        "김해", "동상동(김해)", "서상동(김해)", "부원동(경상남도)", "봉황동(경상남도)", "대성동(경상남도)", "구산동(경상남도)", "삼계동", "내동(김해)",
        "외동(김해)", "흥동", "풍유동", "명법동", "이동(김해)", "화목동", "전하동(경상남도)", "강동", "삼정동(경상남도)", "어방동", "삼방동",
        "안동(경상남도)", "지내동", "불암동", "유하동", "내덕동", "부곡동(경상남도)", "무계동", "신문동", "삼문동(김해)", "대청동", "관동동",
        "율하동(경상남도)", "장유동", "응달동", "수가동", "진영읍", "주촌면", "진례면", "한림면", "생림면", "상동면(김해)", "대동면(경상남도)"
      ] },
      { name: "사천시", nameEn: "Sacheon-si", nameJa: "泗川市", nameZh: "泗川市", nameZhTW: "泗川市", dongs: [
        "사천", "동동(경상남도)", "서동(경상남도)", "선구동", "동금동", "서금동", "동림동", "좌룡동", "벌리동", "용강동(경상남도)", "와룡동(경상남도)",
        "봉남동(경상남도)", "이금동", "이홀동", "궁지동", "사등동", "향촌동(경상남도)", "대방동(사천)", "실안동", "마도동", "늑도동", "신수동(경상남도)",
        "백천동(경상남도)", "신벽동", "노룡동", "대포동(경상남도)", "송포동", "죽림동(경상남도)", "사천읍", "정동면", "사남면", "용현면", "축동면", "곤양면",
        "곤명면", "서포면"
      ] },
      { name: "밀양시", nameEn: "Miryang-si", nameJa: "密陽市", nameZh: "密阳市", nameZhTW: "密陽市", dongs: [
        "밀양", "내일동", "내이동", "교동(밀양)", "삼문동(밀양)", "남포동(경상남도)", "용평동", "활성동", "가곡동(경상남도)", "삼랑진읍", "하남읍", "부북면",
        "상동면(밀양)", "산외면(경상남도)", "산내면(경상남도)", "단장면", "상남면(경상남도)", "초동면", "무안면", "청도면"
      ] },
      { name: "하동군", nameEn: "Hadong-gun", nameJa: "河東郡", nameZh: "河东郡", nameZhTW: "河東郡", dongs: [
        "하동", "하동읍", "화개면", "악양면", "적량면", "횡천면", "고전면", "금남면(경상남도)", "진교면", "양보면", "북천면", "청암면", "옥종면",
        "금성면(경상남도)"
      ] },
      { name: "남해군", nameEn: "Namhae-gun", nameJa: "南海郡", nameZh: "南海郡", nameZhTW: "南海郡", dongs: ["남해", "남해읍", "이동면(경상남도)", "상주면", "삼동면(경상남도)", "미조면", "남면(경상남도)", "서면(경상남도)", "고현면", "설천면(경상남도)", "창선면"] },
      { name: "함안군", nameEn: "Haman-gun", nameJa: "咸安郡", nameZh: "咸安郡", nameZhTW: "咸安郡", dongs: ["함안", "가야읍", "칠원읍", "함안면", "군북면(경상남도)", "법수면", "대산면(함안)", "칠서면", "칠북면", "산인면", "여항면"] },
      { name: "거제시", nameEn: "Geoje-si", nameJa: "巨済市", nameZh: "巨济市", nameZhTW: "巨濟市", dongs: [
        "거제", "능포동", "장승포동", "두모동", "아양동(경상남도)", "아주동", "옥포동", "덕포동(경상남도)", "장평동", "고현동(경상남도)", "상동동(경상남도)",
        "문동동", "삼거동(경상남도)", "양정동(경상남도)", "수월동", "일운면", "동부면", "남부면", "거제면", "둔덕면", "사등면", "연초면", "하청면", "장목면"
      ] },
      { name: "창녕군", nameEn: "Changnyeong-gun", nameJa: "昌寧郡", nameZh: "昌宁郡", nameZhTW: "昌寧郡", dongs: [
        "창녕", "창녕읍", "남지읍", "고암면", "성산면(경상남도)", "대합면", "이방면", "유어면", "대지면", "계성면", "영산면", "장마면", "도천면", "길곡면",
        "부곡면"
      ] },
      { name: "양산시", nameEn: "Yangsan-si", nameJa: "梁山市", nameZh: "梁山市", nameZhTW: "梁山市", dongs: [
        "양산", "다방동", "남부동(경상남도)", "중부동", "북부동(양산)", "명곡동(양산)", "신기동(경상남도)", "북정동(경상남도)", "산막동(경상남도)",
        "호계동(경상남도)", "교동(양산)", "유산동(경상남도)", "어곡동", "용당동(경상남도)", "삼호동", "명동(양산)", "주남동", "소주동", "주진동",
        "평산동(경상남도)", "덕계동(경상남도)", "매곡동(경상남도)", "물금읍", "동면(경상남도)", "원동면(경상남도)", "상북면(경상남도)", "하북면"
      ] },
      { name: "의령군", nameEn: "Uiryeong-gun", nameJa: "宜寧郡", nameZh: "宜宁郡", nameZhTW: "宜寧郡", dongs: [
        "의령", "의령읍", "가례면", "칠곡면", "대의면", "화정면(경상남도)", "용덕면", "정곡면", "지정면(경상남도)", "낙서면", "부림면", "봉수면", "궁류면",
        "유곡면"
      ] },
      { name: "함양군", nameEn: "Hamyang-gun", nameJa: "咸陽郡", nameZh: "咸阳郡", nameZhTW: "咸陽郡", dongs: ["함양", "함양읍", "마천면", "휴천면", "유림면", "수동면(경상남도)", "지곡면(경상남도)", "안의면", "서하면", "서상면", "백전면", "병곡면(경상남도)"] },
      { name: "산청군", nameEn: "Sancheong-gun", nameJa: "山清郡", nameZh: "山清郡", nameZhTW: "山清郡", dongs: ["산청", "산청읍", "차황면", "오부면", "생초면", "금서면", "삼장면", "시천면", "단성면(경상남도)", "신안면", "생비량면", "신등면"] },
      { name: "합천군", nameEn: "Hapcheon-gun", nameJa: "陝川郡", nameZh: "陕川郡", nameZhTW: "陝川郡", dongs: [
        "합천", "합천읍", "봉산면(경상남도)", "묘산면", "가야면", "야로면", "율곡면", "초계면", "쌍책면", "덕곡면(경상남도)", "청덕면", "적중면", "대양면",
        "쌍백면", "삼가면", "가회면", "대병면", "용주면"
      ] },
      { name: "고성군", nameEn: "Goseong-gun", nameJa: "固城郡", nameZh: "固城郡", nameZhTW: "固城郡", dongs: [
        "고성(경남)", "고성읍", "삼산면(경상남도)", "하일면", "하이면", "상리면", "대가면(경상남도)", "영현면", "영오면", "개천면", "구만면", "회화면",
        "마암면", "동해면(경상남도)", "거류면"
      ] },
      { name: "거창군", nameEn: "Geochang-gun", nameJa: "居昌郡", nameZh: "居昌郡", nameZhTW: "居昌郡", dongs: ["거창", "거창읍", "주상면", "웅양면", "고제면", "북상면", "위천면", "마리면", "남상면", "남하면", "신원면", "가조면", "가북면"] },
    ] },
  { key: "jeju", name: "제주도", nameEn: "Jeju", nameJa: "済州島", nameZh: "济州岛",
    districts: [
      { name: "제주시", nameEn: "Jeju-si", nameJa: "済州市", nameZh: "济州市", nameZhTW: "濟州市", dongs: [
        "제주시", "애월", "협재", "함덕", "구좌", "우도", "일도일동", "일도이동", "이도일동", "이도이동", "삼도일동", "삼도이동", "건입동", "용담일동",
        "용담이동", "용담삼동", "화북일동", "화북이동", "삼양일동", "삼양이동", "삼양삼동", "봉개동", "아라일동", "아라이동", "오라일동", "오라이동", "오라삼동",
        "노형동", "외도일동", "외도이동", "이호일동", "이호이동", "도두일동", "도두이동", "도남동", "도련일동", "도련이동", "용강동(제주도)", "회천동", "오등동",
        "월평동(제주)", "영평동", "연동", "도평동", "해안동", "내도동", "한림읍", "애월읍", "구좌읍", "조천읍", "한경면", "추자면", "우도면"
      ] },
      { name: "서귀포시", nameEn: "Seogwipo-si", nameJa: "西帰浦市", nameZh: "西归浦市", nameZhTW: "西歸浦市", dongs: [
        "성산", "서귀포", "중문", "표선", "남원읍", "산방산", "모슬포", "서귀동", "법환동", "서호동", "호근동", "동홍동", "서홍동", "상효동", "하효동",
        "신효동", "보목동", "토평동", "중문동", "회수동", "대포동", "월평동(서귀포)", "강정동", "도순동", "하원동", "색달동", "상예동", "하예동", "영남동",
        "대정읍", "성산읍", "안덕면", "표선면"
      ] },
    ] },
];
// 활성화된 모든 동 목록 (내위치 감지 등에 사용) — 트리에서 자동 생성
const REGIONS = REGION_TREE.flatMap((c) => c.districts.flatMap((d) => d.dongs));
// 🚶 법정동 이름 → 그 동이 속한 서울 구 (K-Street 연결용, 2026-09-09).
//    가게 상세 화면에서 "이 가게가 몇 구인지"를 알아야 그 구의 K-Street 페이지로 보낸다.
//    서울만 채운다 — K-Street가 실제로 열어 확인해 준 건 서울 25개 구 페이지뿐이다.
const SEOUL_DONG_TO_GU = (() => {
  const seoul = REGION_TREE.find((c) => c.key === "seoul");
  const map = new Map();
  if (seoul) for (const d of seoul.districts) for (const dong of (d.dongs || [])) map.set(dong, d);
  return map;
})();
function seoulGuForRegion(region) { return SEOUL_DONG_TO_GU.get(region) || null; }

// 🚕 **택시 카드** — 기사님께 보여 줄 화면 (2026-09-18 사용자 요청).
//
// 왜 필요한가: 앱의 가게 이름은 손님 언어(로마자·가나·한자)로 나온다. 그걸 기사님께
//   보여 드려도 못 읽으신다. 손님도 한글 주소를 소리 내 말할 수 없다.
//   **자료에는 한국어 지번 주소가 이미 있다**(coords-data.json, 158,199곳).
//   그러니 번역할 것도, 받아 올 것도 없다 — **화면에 크게 띄우기만 하면 된다.**
//
// ⚠️ 카드 안은 **전부 한국어**다. 읽는 사람이 기사님이기 때문이다.
//    손님 언어로는 "이 화면을 보여 주세요" 한 줄만 위에 둔다.
// ⚠️ 어두운 모드에서도 **흰 바탕·검은 글자**로 고정한다. 남에게 내미는 화면이라
//    읽히는 것이 테마보다 중요하다.
const TAXI_TEXT = {
  ko: { title: "택시 카드", show: "이 화면을 기사님께 보여 주세요" },
  en: { title: "Taxi card", show: "Show this screen to your driver" },
  ja: { title: "タクシーカード", show: "この画面を運転手さんに見せてください" },
  zh: { title: "出租车卡片", show: "请把这个画面给司机看" },
  zhTW: { title: "計程車卡片", show: "請把這個畫面給司機看" },
  vi: { title: "Thẻ taxi", show: "Hãy cho tài xế xem màn hình này" },
  th: { title: "การ์ดแท็กซี่", show: "กรุณาแสดงหน้าจอนี้ให้คนขับดู" },
  id: { title: "Kartu taksi", show: "Tunjukkan layar ini kepada sopir" },
  ru: { title: "Карточка для такси", show: "Покажите этот экран водителю" },
  es: { title: "Tarjeta para el taxi", show: "Muestre esta pantalla al conductor" },
  fr: { title: "Carte pour le taxi", show: "Montrez cet écran au chauffeur" },
  de: { title: "Taxi-Karte", show: "Zeigen Sie dem Fahrer diesen Bildschirm" },
};

// 🧳 짐 보관 — 주소와 문구를 **여기 한 곳에만** 적는다.
//   두 군데에 적으면 언젠가 어긋난다(K-Street가 같은 표를 앱과 검색용 낱장에 따로
//   적었다가 겪은 일). 화면 코드는 이 상수만 가져다 쓴다.
//
//   ⚠️ **요금·운영 역 목록은 여기에 적지 않는다** (사용자 결정 2026-09-10:
//      "링크만 주고 카카오맵 있으면 길찾기까지만"). 한강 수영장 요금·개장일을
//      적지 않고 공식 사이트로 보낸 것과 같은 규칙이다 — 값은 바뀌는 순간
//      우리가 틀린 정보를 파는 앱이 된다. **변하지 않는 것만 적고, 변하는 것은
//      링크 너머에 둔다.**
//
//   ⚠️ 서울교통공사 주소는 https가 아니라 **http**다(인증서가 깨져 있음). 바꾸면 안 열린다.
const LUGGAGE = {
  desk:   "http://www.seoulmetro.co.kr/kr/page.do?menuIdx=895",  // 또타러기지 — 직원이 받아 주는 보관소
  locker: "http://www.seoulmetro.co.kr/kr/page.do?menuIdx=897",  // 또타라커 — 무인 보관함
  // 예약·요금은 운영사 페이지에 있다. 언어별 하위 주소(/eng·/chi·/jap)가 있다고
  // 들었지만 **이 환경에서 직접 열어 확인하지 못했다**(WebFetch 403). 확인 못 한 주소를
  // 걸면 손님에게 404를 보여 주게 되므로, 어느 언어에서나 확실히 열리는 대문만 건다.
  booking: "https://www.tluggage.co.kr/",

  // 📍 직원이 받아 주는 6개 지점 (서울교통공사 공식 페이지 menuIdx=895, 2026-09-11 확인).
  //    ⚠️ **김포공항역은 출구가 숫자가 아니다.** 무조건 "번 출구"를 붙이면
  //       「I-센터번 출구 방면」이 된다(K-Street가 실제로 겪음).
  //    ⚠️ 지도에 물을 때는 **호선까지 넣는다.** "서울역"으로만 물으면 공항철도·GTX·
  //       경의중앙선이 줄줄이 잡힌다(K-Street가 「서울역 GTX-A」를 받았다).
  branches: [
    { name: "서울역",     line: "1호선", where: "B1층 · 1번 출구 방면",   nameEn: "Seoul Station",      lineEn: "Line 1", whereEn: "B1F · toward Exit 1" },
    { name: "홍대입구역", line: "2호선", where: "B1층 · 3,4번 출구 방면", nameEn: "Hongik Univ. Station", lineEn: "Line 2", whereEn: "B1F · toward Exits 3,4" },
    { name: "잠실역",     line: "2호선", where: "B1층 · 3,4번 출구 방면", nameEn: "Jamsil Station",     lineEn: "Line 2", whereEn: "B1F · toward Exits 3,4" },
    { name: "명동역",     line: "4호선", where: "B1층 · 9,10번 출구 방면", nameEn: "Myeongdong Station", lineEn: "Line 4", whereEn: "B1F · toward Exits 9,10" },
    { name: "김포공항역", line: "5호선", where: "B1층 · I-센터 방면",     nameEn: "Gimpo Airport Station", lineEn: "Line 5", whereEn: "B1F · toward I-Center" },
    { name: "종로3가역",  line: "5호선", where: "B1층 · 6번 출구 방면",   nameEn: "Jongno 3-ga Station", lineEn: "Line 5", whereEn: "B1F · toward Exit 6" },
  ],
  // 💴 기본 4시간 · 가방 크기는 **인치**(무인함 또타라커는 칸 크기 cm라 단위가 다르다).
  //    ⚠️ 값을 실은 이상 "바뀔 수 있다 + 확인한 날"은 짝이다. 메뉴 값에 쓰는 잣대와 같다.
  fees: [
    { size: 'S (~20")',     weekday: 3000, weekend: 4000 },
    { size: 'M (20~23")',   weekday: 4000, weekend: 6000 },
    { size: 'L (23~27")',   weekday: 6000, weekend: 9000 },
    { size: 'XL (27"~)',    weekday: 9000, weekend: 13000 },
  ],
  hours: "09:00–22:00",
  checkedOn: "2026-09-11",
};

// 🚨 **두 서비스를 한 문장에 섞지 않는다.** 이름만 비슷하고 다른 것이다 —
//    또타러기지는 사람이 받아 주고 6개 역·09~22시, 또타라커는 무인함이고 273개 역·05~24시.
//    섞어 적으면 손님이 밤 11시에 닫힌 창구 앞에 선다.
// 🚨 "보관함이 있습니다"라고 단정하지 않는다(273역 / 서울 지하철 약 340역).
//    반드시 **"대부분의 역에"**로 적는다.
const LUGGAGE_TEXT = {
  ko: { title: "짐 보관",
        nearTitle: "가까운 역",
        lockerBody: "대부분의 역에 물품보관함(또타라커)이 있습니다.",
        deskCardTitle: "또타러기지 (서울교통공사)",
        deskCount: "직원이 받아 주는 보관소가 6개 역에 있습니다.",
        feeTitle: "기본 4시간", weekday: "주중", weekend: "주말",
        extra: "이후 1시간마다 1,000원", hoursLine: "매일 ",
        checkedLine: "요금은 바뀔 수 있습니다. 확인한 날 ",
        findOnMap: "카카오맵에서 찾기", deskLink: "서울교통공사 안내",
        lockerLink: "또타라커 안내 (서울교통공사)", bookingLink: "예약·안내",
        outside: "또타러기지·또타라커는 서울 지하철에만 있어요. 이 동네는 카카오맵에서 가까운 물품보관함을 찾아보세요.",
        noStation: "가까운 역 정보가 아직 없어요.",
        noStationNearby: "이 근처 20km 안에 지하철역이 없어요. 버스나 택시를 쓰세요." },
  en: { title: "Luggage storage",
        nearTitle: "Nearest station",
        lockerBody: "Most stations have lockers (Ttota Locker).",
        deskCardTitle: "Ttota Luggage (Seoul Metro)",
        deskCount: "Staffed storage desks at 6 stations.",
        feeTitle: "First 4 hours", weekday: "Weekday", weekend: "Weekend",
        extra: "₩1,000 per additional hour", hoursLine: "Daily ",
        checkedLine: "Fees may change. Checked on ",
        findOnMap: "Find on KakaoMap", deskLink: "Seoul Metro guide",
        lockerLink: "Ttota Locker guide (Seoul Metro)", bookingLink: "Booking & info",
        outside: "Ttota Luggage and Ttota Locker are Seoul subway only. Around here, search KakaoMap for a nearby coin locker.",
        noStation: "No nearest-station info yet.",
        noStationNearby: "No subway station within 20 km. Take a bus or taxi." },
  ja: { title: "荷物預かり",
        nearTitle: "最寄り駅",
        lockerBody: "ほとんどの駅にコインロッカー(ットタロッカー)があります。",
        deskCardTitle: "ットタ・ラゲージ(ソウル交通公社)",
        deskCount: "係員が預かる窓口が6駅にあります。",
        feeTitle: "基本4時間", weekday: "平日", weekend: "週末",
        extra: "以降1時間ごとに1,000ウォン", hoursLine: "毎日 ",
        checkedLine: "料金は変わることがあります。確認日 ",
        findOnMap: "カカオマップで探す", deskLink: "ソウル交通公社の案内",
        lockerLink: "コインロッカーの案内(ソウル交通公社)", bookingLink: "予約・案内",
        outside: "この2つのサービスはソウル地下鉄のみです。この辺りはカカオマップで近くのコインロッカーを探してください。",
        noStation: "最寄り駅の情報はまだありません。",
        noStationNearby: "20km以内に地下鉄駅がありません。バスかタクシーをご利用ください。" },
  zh: { title: "行李寄存",
        nearTitle: "最近地铁站",
        lockerBody: "大部分车站设有自助储物柜(Ttota Locker)。",
        deskCardTitle: "Ttota 行李寄存(首尔交通公社)",
        deskCount: "有工作人员的寄存处设于6个车站。",
        feeTitle: "基本4小时", weekday: "平日", weekend: "周末",
        extra: "此后每小时加收1,000韩元", hoursLine: "每日 ",
        checkedLine: "费用可能变动。确认日 ",
        findOnMap: "在 KakaoMap 查找", deskLink: "首尔交通公社说明",
        lockerLink: "自助储物柜说明(首尔交通公社)", bookingLink: "预约·说明",
        outside: "这两项服务仅限首尔地铁。此地请在 KakaoMap 搜索附近的储物柜。",
        noStation: "暂无最近车站信息。",
        noStationNearby: "20公里内没有地铁站，请乘坐公交或出租车。" },
  zhTW: { title: "行李寄放",
        nearTitle: "最近地鐵站",
        lockerBody: "大部分車站設有自助置物櫃(Ttota Locker)。",
        deskCardTitle: "Ttota 行李寄放(首爾交通公社)",
        deskCount: "有服務人員的寄放處設於6個車站。",
        feeTitle: "基本4小時", weekday: "平日", weekend: "週末",
        extra: "之後每小時加收1,000韓元", hoursLine: "每日 ",
        checkedLine: "費用可能變動。確認日 ",
        findOnMap: "在 KakaoMap 尋找", deskLink: "首爾交通公社說明",
        lockerLink: "自助置物櫃說明(首爾交通公社)", bookingLink: "預約·說明",
        outside: "這兩項服務僅限首爾地鐵。此地請在 KakaoMap 搜尋附近的置物櫃。",
        noStation: "暫無最近車站資訊。",
        noStationNearby: "20公里內沒有地鐵站，請搭公車或計程車。" },
  vi: { title: "Gửi hành lý",
        nearTitle: "Ga gần nhất",
        lockerBody: "Phần lớn các ga có tủ khóa (Ttota Locker).",
        deskCardTitle: "Ttota Luggage (Seoul Metro)",
        deskCount: "Quầy gửi có nhân viên tại 6 ga.",
        feeTitle: "4 giờ đầu", weekday: "Ngày thường", weekend: "Cuối tuần",
        extra: "Thêm 1.000 ₩ mỗi giờ", hoursLine: "Hằng ngày ",
        checkedLine: "Giá có thể thay đổi. Kiểm tra ngày ",
        findOnMap: "Tìm trên KakaoMap", deskLink: "Hướng dẫn Seoul Metro",
        lockerLink: "Hướng dẫn tủ khóa (Seoul Metro)", bookingLink: "Đặt chỗ & thông tin",
        outside: "Hai dịch vụ này chỉ có ở tàu điện ngầm Seoul. Ở khu này, hãy tìm tủ khóa gần nhất trên KakaoMap.",
        noStation: "Chưa có thông tin ga gần nhất.",
        noStationNearby: "Không có ga tàu điện ngầm trong 20 km. Hãy đi xe buýt hoặc taxi." },
};
// 시·도/구 이름을 현재 언어로 (일·중은 한자, 그 외는 영문 로마자)
function areaLabel(area, lang) {
  if (lang === "ko") return area.name;
  if (lang === "ja") return area.nameJa || area.nameEn;
  if (lang === "zh") return area.nameZh || area.nameEn;
  if (lang === "zhTW") return area.nameZhTW || area.nameZh || area.nameEn;
  return area.nameEn;
}
// 데이터가 아직 없는 지역의 안내 문구
const COMING_SOON = {
  ko: "준비 중", en: "Coming soon", ja: "準備中", zh: "筹备中", zhTW: "籌備中",
  es: "Próximamente", fr: "Bientôt", de: "Bald verfügbar",
  vi: "Sắp ra mắt", th: "เร็ว ๆ นี้", ru: "Скоро", id: "Segera hadir",
};

// 음식/디저트 분류 탭. 이모지가 언어와 무관하게 뜻을 전달해 외국인도 바로 알아본다.
// 카테고리(음식/디저트/비건)는 식당마다 하나씩, 테마(전통한식·찻집 등)는
// themes: ["hansik", ...] 배열로 여러 개 붙일 수 있다. 탭에서는 둘 다 걸러진다.
const CATEGORIES = [
  // 🎨 '테마' 줄의 첫 칸. 예전엔 접시·포크(🍽️)였는데 라벨이 '전체'에서 '테마'로 바뀌면서
  //    음식 그림이 뜻과 안 맞게 됐다 (2026-07-26 사용자 지적). 팔레트가 '테마·스타일'을
  //    그대로 뜻하고 분홍·산호색이 앱 강조색과도 맞는다. 누르면 전체가 보이는 동작은 그대로.
  // 🏯 **'전체' 칸** (2026-09-13 사용자 요청 "한식을 전체로 바꿔").
  //    ⚠️ 이건 **장르가 아니라 필터 해제 단추**다. 눌리면 category 를 "all" 로 돌린다
  //    (catButton 의 targetKey 참고). 그래서 GENRE_RE 에도, 서버에도 이 열쇠는 없다.
  //    왜 필요했나 — 메뉴 줄에 **전체로 돌아올 길이 없었다.** 한식을 한 번 누르면
  //    '테마 ›' 칩을 펼쳐 그 안 첫 칸을 눌러야 풀렸다. 이름만 봐선 아무도 모른다.
  //    · 한식은 지우지 않고 **한 칸 오른쪽으로** 밀었다 — 32,216곳이 걸린 칸이다.
  //    · 그림은 **기와지붕(all.png 복사본)** — 사용자 지정. 이미 저장소에 있던 것이다.
  { key: "everything", emoji: "🏯" },
  { key: "all", emoji: "🎨" },
  { key: "big3", emoji: "🏆" },
  { key: "food", emoji: "🍜" },
  { key: "dessert", emoji: "🍰" },
  { key: "market", emoji: "🏮" },
  { key: "vegan", emoji: "🌿" },
  { key: "hansik", emoji: "🏺" },
  { key: "tea", emoji: "🍵" },
  { key: "rooftop", emoji: "🌃" },
  { key: "kpop", emoji: "🎤" },
  { key: "film", emoji: "🎬" },
  // 2026-07-26 사용자 지정 테마. 올리브영·다이소는 식당이 아니라 **관광객이 꼭 들르는 가게**다.
  // ⚠️ 브랜드 로고는 상표권 문제로 쓰지 않고 일반 이모지로 표현한다.
  //    → 2026-08-03 사용자 결정: 아이콘(caticons)은 봉투 사진을 쓰되 **글씨는 전부 지운다**
  //      ("글씨 빼 봉투만"). 로고·워드마크 없이 빨강/올리브색 봉투 모양만으로 알아보게 한다.
  //      갈매기 무늬 같은 디자인 요소는 남겼다. 글자 지운 방식: 같은 줄 좌우 픽셀로 메움.
  { key: "prettycafe", emoji: "🌸" },
  { key: "oliveyoung", emoji: "💄" },
  { key: "daiso", emoji: "🛍️" },
  // 🍞 K토스트 (2026-08-05 사용자 요청). **추천 메뉴 줄**의 칸이다 — 체인점도 넣는다
  //    (register-candidates의 CHAIN_OK_CATEGORIES 참고). 처음엔 테마 줄에 뒀다가 옮겼다.
  { key: "ktoast", emoji: "🍞" },
  // 🧺 한강 피크닉 (2026-07-26 사용자 요청) — 라면 끓이는 법·배달 받는 법을 FAQ로 담는다.
  { key: "hangang", emoji: "🧺" },
  // 🧑‍🍳 외국인 체험·교육 (2026-07-26 사용자 요청) — 김치 만들기, 전통문화 체험 등.
  { key: "experience", emoji: "\ud83e\uddd1\u200d\ud83c\udf73" },
  // 쿠팡이츠 메뉴 그대로 가져온 음식 장르(사용자 요청 2026-07-22) — 치킨·찜/탕·구이 순
  { key: "chicken", emoji: "🍗" },
  { key: "tang", emoji: "🍲" },
  { key: "gui", emoji: "🥩" },
  { key: "yukhoe", emoji: "🥩" },
  // 🍜 냉면 (2026-08-01 사용자 요청). 그전에는 '한식(krmeal)'에 묻혀 있었다 —
  //    krmeal 정규식에 '냉면'이 들어 있어 분류는 됐지만, 손님이 냉면으로 찾을 칸이 없었다.
  { key: "naengmyeon", emoji: "🍜" },
  // 🍲 **탕·찌개 하위 다섯** (2026-08-01 사용자 요청: "탕 찌개는 카테고리 … 생성").
  //    앱에는 상위/하위 칸이 따로 없으므로 **같은 줄의 형제 칸**으로 만들고 순서로 묶었다.
  //    다섯 낱말은 전부 tang 정규식에도 걸리므로 한 가게가 '탕·찌개'와 제 칸에 함께 나온다 —
  //    이 앱은 원래 그렇게 동작한다(피자집이 '양식'과 '피자' 둘 다 나오는 것과 같다).
  { key: "haejang", emoji: "🥣" },
  { key: "sundaeguk", emoji: "🍲" },
  { key: "sundubu", emoji: "🥘" },
  { key: "budae", emoji: "🍜" },
  { key: "seolleongtang", emoji: "🍚" },
  { key: "krmeal", emoji: "🍚" },
  { key: "bunsik", emoji: "🍢" },
  { key: "jokbal", emoji: "🍖" },
  { key: "ilsik", emoji: "🍣" },
  { key: "yangsik", emoji: "🍝" },
  { key: "donkatsu", emoji: "🍱" },
  { key: "jungsik", emoji: "🥡" },
  { key: "hoe", emoji: "🦀" },
  // 2026-07-26 사용자 요청 — 쿠팡이츠 화면에서 빨간줄·노란줄 친 메뉴를 마저 채웠다.
  // ⚠️ 쿠팡의 **사진은 쓰지 않는다**(저작권). 카테고리 이름은 일반 음식 낱말이라 문제없다.
  { key: "pizza", emoji: "🍕" },
  { key: "burger", emoji: "🍔" },
  { key: "sandwich", emoji: "🥪" },
  { key: "coffee", emoji: "☕" },
  // 🥐 빵집 (2026-07-26 신설). 그전까지 빵집만 하는 곳은 어느 탭에도 안 걸렸다.
  { key: "bakery", emoji: "🥐" },
  { key: "snack", emoji: "🌭" },
  { key: "dosirak", emoji: "🍙" },
  { key: "asian", emoji: "🍛" },
  { key: "salad", emoji: "🥗" },
  { key: "mexican", emoji: "🌮" },
  { key: "juk", emoji: "🥣" },
  // 🍻 술집 (2026-07-28 사용자 결정). **포장마차까지 이 한 칸에 모은다** —
  //    처음엔 "포장마차는 한국 문화라 따로 두자"였는데, 사용자가 바로 고쳐 주었다:
  //    갈래를 잘게 쪼개면 칸마다 곳 수가 얇아진다. 한 칸에 모아 **두툼하게** 가는 쪽.
  { key: "sul", emoji: "🍻" },
  // 🍱 **추천 메뉴 11종** (2026-08-02 사용자 지시, 2026-08-03 신설) — 유튜브에서
  //    관광객 언급이 많은 메뉴들. 사용자가 직접 고른 목록이고 순서도 그 표 그대로다.
  //    전부 기존 장르(gui·krmeal·hoe·bunsik·tang)에 이미 걸려 있다 — 겹치는 게 맞다.
  //    카테고리 줄은 2줄 → 3줄이 됐다(CATEGORY_ROWS 참고). '테마' 칸은 건드리지 않았다.
  //    ⚠️ 아이콘은 **Fluent Emoji 3D(MIT) 임시본**이다. 다른 메뉴 칸들은 실사풍 음식
  //       사진(사용자 제공)이라 결이 다르다 — 사용자가 그림을 주면
  //       public/caticons/<key>.png만 갈아 끼우면 된다(코드 수정 불필요).
  // ⭐ '추천' 타일 — 추천 줄 맨 앞 (사용자 제공 금색 별, 2026-08-03).
  //    테마 줄의 '테마' 타일처럼 줄의 이름표이자, 누르면 11종 전체가 한꺼번에 보인다.
  { key: "recommend", emoji: "⭐" },
  { key: "nakgopsae", emoji: "🐙" },
  { key: "dakgalbi", emoji: "🍗" },
  { key: "bibimbap", emoji: "🥘" },
  { key: "gejang", emoji: "🦀" },
  { key: "gimbap", emoji: "🍙" },
  { key: "dakhanmari", emoji: "🍲" },
  { key: "bulgogi", emoji: "🥩" },
  { key: "jeon", emoji: "🥞" },
  { key: "tteokbokki", emoji: "🍡" },
  { key: "gamjatang", emoji: "🦴" },
  { key: "samgyeopsal", emoji: "🥓" },
];
// 장르 판별: 요리 종류(cuisine)와 상호명에서 키워드로 찾는다 (쿠팡이츠식 메뉴 줄)
const GENRE_RE = {
  chicken: /치킨|통닭|닭강정|파닭|닭똥집|닭발/,
  // '순대국·순댓국'과 '백숙'을 2026-07-25에 추가 — 이 낱말만 쓴 곳이 어느 탭에도 안 걸리고 있었다.
  // '국밥'은 이미 있어 "순대국밥"은 걸렸지만 "순대국"은 빠졌고, "닭백숙"·"능이오리백숙"도
  // '삼계탕' 같은 다른 낱말이 같이 없으면 분류가 안 됐다.
  // ⚠️ 새 메뉴를 채울 때는 그 낱말이 여기 있는지 먼저 확인할 것 (HANDOFF §6-3).
  //
  // 🚨 **2026-07-26 대수술 — 무소속 219곳 → 21곳.**
  //   의정부 메뉴 12회차를 끝내고 검사 스크립트를 돌려 보니 **전국 food 1,096곳 가운데
  //   219곳(20%)이 어느 장르 탭에도 안 걸리고 있었다.** 자료는 다 들어 있는데 손님이
  //   장르 탭으로는 못 찾는 상태였다. 가장 컸던 구멍이 **면 요리**다 —
  //   평양냉면 11 · 칼국수 9 · 밀면 5 · 막국수 5 · 함흥냉면 4 · 손칼국수 4 …
  //   (평양면옥·이유간백년칼국수처럼 오래전에 넣은 곳도 계속 빠져 있었다.)
  //   ※ '테마' 탭은 장르를 안 보므로 그동안도 거기서는 보였다. 장르 탭에서만 빠졌다.
  //
  //   면 요리 전용 탭은 **만들지 않았다** — 이 줄들은 쿠팡이츠 메뉴를 그대로 옮긴 것이고
  //   쿠팡에도 면 탭이 없다(사용자 결정). 대신 국물 있는 건 '찜·탕', 나머지 면은 '한식'에 넣는다.
  //
  //   `(^|[^쌀])국수` — 칼국수·막국수·콩국수·그냥 '국수'는 잡고 **쌀국수(아시안)는 뺀다.**
  //   뒤돌아보기(lookbehind)를 안 쓴 이유: 사파리 16.4 미만에서 안 돌아간다.
  // 🍲 2026-09-14 전수 검수: 맨 `탕` 이 **탕수육 86곳**을 탕·찌개 탭으로 끌어왔다.
  //    탕수육은 중식 튀김이지 국물이 아니다. 빼도 중식 탭에 그대로 있다(무소속 0곳 확인).
  tang: /탕(?!수육)|찌개|전골|국밥|순대국|순댓국|백숙|해장국|설렁탕|곰탕|추탕|삼계탕|닭한마리|몸국|육개장|묵사발|찜|수제비|재첩국|어복쟁반|닭개장|샤브샤브|청국장|옹심이|올갱이|만둣국|추어|각재기/,
  // ── 2026-08-01 신설: 냉면 + 탕·찌개 하위 다섯 ─────────────────────────
  //   ⚠️ 여기 있는 낱말은 **대부분 tang·krmeal에도 이미 걸린다.** 겹치는 게 맞다 —
  //      손님은 '탕·찌개'로도 찾고 '순대국'으로도 찾는다. 겹침을 없애려고 위 정규식에서
  //      낱말을 빼면 **예전에 걸리던 가게가 탕 탭에서 사라진다.** 그 사고가 2026-07-26에 있었다.
  naengmyeon: /냉면|밀면|막국수/,
  haejang: /해장/,
  // ⚠️ `순댓?국`으로 썼다가 **1곳밖에 안 걸렸다.** 한글은 낱자가 아니라 글자 단위라
  //    `댓?`는 '댓' 글자를 통째로 선택으로 만든다 → 찾는 건 '순국'과 '순댓국'뿐,
  //    정작 제일 흔한 **'순대국'이 빠진다.** 글자 묶음으로 적어야 한다.
  sundaeguk: /순[대댓]국/,
  sundubu: /순두부/,
  budae: /부대찌개|부대전골|존슨탕/,
  // 곰탕은 넣지 않았다 — 설렁탕과 국물이 비슷해도 다른 음식이고,
  // 사용자가 지정한 낱말은 '설렁탕' 하나다. 확인 못 한 건 넣지 않는다.
  seolleongtang: /설렁탕/,
  // 🥩 '육회'를 2026-07-31에 추가 — 용산구 발굴에서 "연어공주 육회왕자"가 어느 탭에도
  //    안 걸렸다. '회'는 hoe에 있지만 그 줄은 낱말 경계를 요구해(`(^|[\s·,])회`) 육회가
  //    빠진다. 생고기라 구이 탭이 아니라고 볼 수도 있으나, 고기집 말고 갈 칸이 없다.
  //    '대창'은 2026-08-01에 넣었다 — 곱창·막창은 있는데 **대창만 빠져 있었다**(영등포 가화 양대창).
  //    낱개로 적으면 반드시 샌다는 그 모양이다(면 요리 219곳 · 빵 42곳).
  // 🔥 2026-09-14 사용자 지적 "구이 섹션이 이상한데 구이 아닌 메뉴 가게가".
  //    낱말을 통째로 넣어 둔 것이 화근이었다. 셋을 좁혔다 (실측 뒤 고침):
  //    · `족발` 삭제 — **1,866곳**을 끌어오고 있었다. 족발은 삶는 음식이고
  //      **족발·보쌈 탭이 따로 있다.** 1,866곳 전부 그 탭에 이미 들어 있어
  //      빼도 잃는 곳이 없다(무소속 0곳 확인).
  //    · `고기` → `고기(?!국수|국밥|짬뽕)` — 고기**국수**(제주 고기국수)·소**고기국밥**·
  //      고기**짬뽕**이 구이 탭에 떠 있었다. 각각 한식·탕·중식으로 간다.
  //    · `장어` → `장어(?!덮밥)` — 장어는 보통 구워 먹으니 남긴다. 덮밥만 뺀다(한식으로 간다).
  //    ⚠️ **뒤보기(lookbehind)는 쓰지 않았다** — Safari 16.4 미만에서 정규식이 통째로 깨진다.
  //    ⚠️ `육회`는 **일부러 그대로 뒀다.** 생고기라 구이는 아니지만, 빼면 521곳이
  //       **어느 탭에도 안 걸린다**(화면에서 통째로 사라진다). 갈 곳을 정한 뒤에 옮길 일이다.
  //    · 2026-09-14 전수 검수에서 하나 더: `갈비` 가 **갈비탕 354곳**을 구이로 끌어왔다.
  //      갈비탕은 국물이다. `갈비(?!탕)` 로 좁혔다 — 전부 탕·찌개 탭에 이미 있다.
  gui: /구이|불고기|갈비(?!탕)|삼겹|곱창|막창|대창|장어(?!덮밥)|떡갈비|바비큐|바베큐|육전|고기(?!국수|국밥|짬뽕)|한우|한돈|정육|불백|차돌|흑돼지|훈제오리|낙곱새|주꾸미볶음|쭈꾸미|문어꼬치|제육|목살|갈빗살|뽈살|특수부위|삼합|오리(?!백숙)|꿩/,
  // 🥩 **육회는 구이가 아니다** (2026-09-16 사용자 지적). 생고기라 굽지 않는다.
  //   그런데 구이에서 그냥 빼면 **532곳이 어느 탭에도 안 걸려 화면에서 사라진다** —
  //   '무소속'이 되는 것이다(CLAUDE.md: 전국 219곳이 그렇게 사라져 있던 적이 있다).
  //   회(膾)로 보내는 것도 맞지 않는다: 우리 '회·해물' 탭은 생선·해산물이라
  //   관광객이 해산물을 찾다가 소고기를 보게 된다.
  //   → **제 칸을 준다.** 621곳이라 낙곱새(31)·닭한마리(148)·게장(232)·비빔밥(281)·
  //     불고기(506)보다 많아 탭 하나를 가질 만하다.
  //   ⚠️ `육회비빔밥`은 비빔밥에도 같이 걸린다 — 한 가게가 여러 탭에 있는 건 정상이다.
  yukhoe: /육회|육사시미|뭉티기/,
  krmeal: /백반|정식|한정식|비빔밥|쌈밥|보리밥|가정식|한식|솥밥|국시|냉면|(^|[^쌀])국수|밀면|메밀|두부|게국지|곤드레|한상차림|영양굴밥|어죽|컵밥|덮밥/,
  bunsik: /떡볶이|김밥|만두|분식|튀김|호떡|핫도그|빈대떡|완당|어묵|도시락|쫄면|라면|순대(?!국|국밥)|토스트|파전|길거리/,
  // 🍖 2026-09-14 전수 검수: 맨 `수육` 이 **탕`수육` 90곳**을 족발·보쌈 탭으로 끌어왔다.
  //    ⚠️ 뒤보기(lookbehind)는 Safari 16.4 미만에서 깨지므로 쓰지 않는다 —
  //       krmeal 의 `(^|[^쌀])국수` 와 **같은 수법**으로 앞 글자를 직접 본다.
  jokbal: /족발|보쌈|(^|[^탕])수육/,
  ilsik: /일식|초밥|스시|우동|라멘|돈부리|완당|텐동/,
  yangsik: /양식|파스타|피자|스테이크|버거|브런치|델리|이탈리안|뷔페/,
  donkatsu: /돈까스|돈가스|카츠/,
  jungsik: /중식|짜장|짬뽕|중화|탕수육|물짜장|간짜장|반점|통닭.*마늘|딤섬|교자/,
  hoe: /물회|횟집|회국수|회덮밥|가자미|해물|해산물|대게|킹크랩|전복|낙지|곰장어|굴\b|과메기|멍게|해녀|아구|아귀|복국|생선|어묵(?!.*분식)|밀면.*회|참치|게장|조림|무침회|다슬기|보말|멸치|홍어|서대회|갑오징어|도리뱅뱅|모둠회|숙성회|실치|골뱅이|오징어|고등어|초장|새우|다찌|활어|방어|사시미|스끼다시|(^|[\s·,])회([\s·,]|$)/,
  // ── 2026-07-26 추가분 (쿠팡이츠 메뉴 마저 채우기) ──────────────────────────
  // 한 가게가 여러 탭에 걸려도 된다(피자집이 '양식'과 '피자' 둘 다 나오는 식). 쿠팡도 그렇다.
  pizza: /피자|핏자|pizza/i,
  burger: /버거|햄버거|수제버거/,
  // '차'는 단독으로 쓰면 '차이나퀴진'까지 걸리므로 절대 넣지 않는다.
  coffee: /카페|커피|coffee|로스터|에스프레소|라떼|드립|밀크티|버블티|녹차|홍차|전통차|찻집|쌍화차|다방/i,
  sandwich: /샌드위치|토스트|파니니|베이글|서브웨이/,
  // 🍞 **K토스트** (2026-08-05 사용자 요청. 자리는 **추천 메뉴 줄** — 사용자가 바로잡았다).
  //
  //   왜 넣었나: 길거리 토스트는 **외국인에게 생소한 '먹거리 상품'**이다(사용자 설명).
  //   설탕+마가린에 계란·양배추를 얹어 굽는 한국식 토스트는 서양 토스트와 아예 다른 음식인데,
  //   그동안 `sandwich`·`bunsik`에 묻혀 손님이 그 이름으로 찾을 칸이 없었다.
  //
  //   ⚠️ **프렌치토스트는 뺀다** — 카페 디저트라 이 테마의 뜻과 다르다.
  //      `(^|[^치])토스트` 꼴은 위의 `(^|[^쌀])국수`와 같은 수법이다
  //      (뒤돌아보기 lookbehind는 사파리 16.4 미만에서 안 돌아간다 — 이 파일 위 주석 참고).
  //   ⚠️ **에그드랍**은 이름에 '토스트'가 없지만 같은 갈래(계란 토스트)라 낱말로 따로 넣었다.
  ktoast: /(^|[^치])토스트|에그드랍/,
  // 🍨 아이스크림·빙수를 여기에 넣는다 (2026-07-28). 이 탭의 한국어 이름이 '간식'이라 맞다.
  //   탭을 새로 만들지 않은 이유: 전국을 세어 보니 27곳뿐이고 그중 14곳은 이미 '커피·차'에
  //   걸려 있었다(카페가 같이 파니까). 술집(118 → 469곳)과 달리 **새 칸을 만들 규모가 아니다.**
  //   '꽈배기'는 2026-07-31에 넣었다 — 용산구에 전문점이 3곳 있는데 걸릴 칸이 없었다.
  //   호떡·붕어빵과 같은 길거리 간식이라 여기, 튀긴 밀가루 반죽이라 bakery에도 넣는다
  //   (이 파일 위에 적힌 대로 한 가게가 여러 탭에 걸려도 된다).
  snack: /간식|핫도그|콘도그|호떡|붕어빵|꽈배기|타코야키|와플|츄러스|크로플|군고구마|아이스크림|젤라또|젤라토|빙수|소프트콘|솜사탕/,
  dosirak: /도시락/,
  // ⚠️ `커리`는 앞 글자가 '이'가 아닐 때만 센다 — **베이커리**가 '커리'를 품고 있어서다.
  //    이걸 놓쳐서 전국 빵집 66곳이 '아시안' 탭에 들어가 있었다(2026-07-26 발견).
  //    성심당·이성당·코롬방제과점·맘모스제과가 전부 카레집 취급을 받고 있었다.
  //    뒤보기(lookbehind)는 Safari 16.4 미만에서 통째로 깨지므로 krmeal의 `(^|[^쌀])국수`와
  //    같은 방식을 쓴다. '타이커리'가 함께 빠지지만 `태국|타이음식`이 이미 잡아 준다.
  asian: /아시안|쌀국수|팟타이|분짜|카레|(^|[^이])커리|인도음식|태국|베트남|타이음식|반미|나시고랭|사테|똠얌|케밥|동남아/,
  // 🥐 빵집 — 2026-07-26 신설. 그전까지 빵집은 **갈 곳이 없었다**: 카페라고 적힌 곳만
  //    coffee에 걸리고, 나머지는 위 '커리' 오작동으로 아시안에 잘못 들어가 있었다.
  //    성심당·이성당은 그 도시에 가는 이유가 되는 곳인데 탭에서 찾을 수가 없었다.
  // 🚨 **2026-07-28 두 번째 대수술 — 빵을 낱개로 적고 있었다.**
  //   종로구를 채우다 '디저트가 갈 곳이 없다'고 생각했는데, 세어 보니 그게 아니었다.
  //   이 줄이 **식빵·소금빵·단팥빵처럼 특정 낱말만** 나열하고 **그냥 '빵'이 없었다.**
  //   그래서 목록에 없는 빵은 통째로 빠졌다 — 전국 무소속 42곳의 절반이 이것이었다:
  //     꿀빵 · 옥수수빵 · 십원빵 · 찰보리빵 · 국화빵 · 홍국쌀빵 · 고래빵 · 옛날빵 · 호두과자
  //   2026-07-26 면 요리 사고(219곳)와 **똑같은 모양**이다. 낱개로 적으면 반드시 샌다.
  //   → 이제 '빵'·'과자'를 통째로 잡는다. 떡은 **떡볶이·떡갈비를 피해** 낱말을 골라 적는다.
  bakery: /베이커리|제과|제빵|빵|과자|양과점|베이글|도넛|도너츠|크루아상|카스테라|케이크|타르트|마카롱|크로플|디저트|스콘|휘낭시에|마들렌|까눌레|슈크림|애플파이|파이(?!브)|쿠키|꽈배기|떡집|인절미|두텁떡|망개떡|절편|가래떡|약과|한과|초콜릿|초콜렛|쇼콜라/,
  salad: /샐러드|포케|샐러디/,
  // '타코야키'는 일식이라 뺀다.
  mexican: /멕시칸|타코(?!야키)|부리토|퀘사디아|나초|치미창가/,
  // '죽'은 한 글자라 '죽전·죽림' 같은 지명에 걸린다. 앞뒤가 낱말 경계이거나 아는 죽 이름일 때만.
  juk: /(^|[\s,·(])죽([\s,·)]|$)|본죽|전복죽|호박죽|팥죽|녹두죽|타락죽|야채죽|닭죽|삼계죽|죽전문/,
  // 🍻 **술집** (2026-07-28 신설. 사용자 결정).
  //   종로구를 등록하며 드러났다 — 맥주·호프 32 · 와인 21 · 이자카야 20 · 요리주점 19 ·
  //   바 14 · 포장마차 7, **한 구에만 118곳인데 걸릴 탭이 없었다.** cuisine을 억지로
  //   '일식'·'양식'으로 적으면 탭에는 뜨지만 표기가 틀린다(CLAUDE.md: 한국어 칸을 볼 것).
  //   서울 25개 구면 수천 곳 규모라 탭을 만드는 쪽이 맞다.
  //
  //   **포장마차도 여기 넣는다.** 처음엔 "한국 문화라 따로"였는데 사용자가 고쳐 주었다 —
  //   갈래를 쪼개면 칸마다 얇아진다. 한 칸에 모아 두툼하게 간다.
  //
  //   ⚠️ '바'는 한 글자라 넣지 않았다 — "바지락"·"바베큐"까지 걸린다. 대신 '바(BAR)'·
  //      '칵테일바'·'와인바'처럼 붙어 다니는 꼴로만 잡는다.
  sul: /포장마차|포차|이자카야|주점|술집|호프|생맥주|수제맥주|맥주|와인바|와인|칵테일|위스키|하이볼|막걸리|전통주|사케|바\(BAR\)|펍|비어|브루어리|야식|안주/,
  // ── 2026-08-03 신설: 추천 메뉴 11종 (2026-08-02 사용자 지시) ─────────────────
  //   유튜브에서 관광객 언급이 많은 메뉴들. 여기 있는 낱말은 **전부 기존 장르에도
  //   이미 걸린다**(낙곱새·불고기·삼겹살·닭갈비→gui, 비빔밥→krmeal, 게장→hoe,
  //   김밥·떡볶이→bunsik, 닭한마리·감자탕→tang). 겹치는 게 맞다 — 위 정규식에서
  //   낱말을 빼면 예전에 걸리던 가게가 그 탭에서 사라진다(2026-07-26 사고).
  //   ⚠️ 낱말은 **사용자가 지정한 것만** 넣는다(설렁탕 때와 같은 원칙). 불백·오겹살
  //      같은 이웃 낱말은 안 넣었다 — 확인 못 한 건 넣지 않는다.
  // ⭐ '추천' 타일 — 아래 11종의 합집합. 낱말을 여기 따로 적지 않고 11종을 고치면
  //    여기도 같이 고쳐야 한다(잣대가 둘이면 반쪽 적용이 생긴다 — CLAUDE.md).
  // ⚠️ 이 줄은 **추천 줄 전체를 한꺼번에 보여 주는 묶음 탭**이다 — 추천 줄에 칸을 보태면
  //    여기에도 그 낱말을 넣어야 한다. 안 넣으면 '⭐추천'을 눌렀을 때 그 칸만 빠져 보인다.
  //    (2026-08-05 K토스트를 보태면서 함께 넣었다. 프렌치토스트 제외 규칙도 ktoast와 같다.)
  recommend: /낙곱새|닭갈비|비빔밥|게장|김밥|닭한마리|불고기|떡볶|감자탕|삼겹|파전|빈대떡|녹두전(?!골)|감자전(?!골)|김치전(?!골)|해물전(?!골)|모둠전(?!골)|모듬전(?!골)|(^|[^정])육전|동그랑땡|부침개|전집|(^|[^치])토스트|에그드랍/,
  nakgopsae: /낙곱새/,
  dakgalbi: /닭갈비/,
  bibimbap: /비빔밥/,
  // 사용자 표의 "간장게장 13곳"은 /게장/으로 잰 수다(간장게장만 세면 11곳).
  // 게장집은 간장·양념을 함께 내는 게 보통이라 '게장' 통째로 잡는다.
  gejang: /게장/,
  gimbap: /김밥/,
  dakhanmari: /닭한마리/,
  bulgogi: /불고기/,
  // '전'은 한 글자라 통째로 못 넣는다 — '전골'·'전복'·'정식'·'전주'까지 걸린다.
  // 사용자 표의 "전 16곳"은 /파전|빈대떡/과 일치했다. 여기에 진짜 전집만 몇 가지 보탠다:
  //   · 'OO전(?!골)' — 녹두전·감자전·김치전이 '전골'로 이어지면 안 센다
  //     (돼지김치전골·해물모듬전골이 실제로 있었다)
  //   · '(^|[^정])육전' — '정육전문'의 '육전'을 피한다 (베이커리↔커리와 같은 수법)
  jeon: /파전|빈대떡|녹두전(?!골)|감자전(?!골)|김치전(?!골)|해물전(?!골)|모둠전(?!골)|모듬전(?!골)|(^|[^정])육전|동그랑땡|부침개|전집/,
  // '떡볶이'만 쓰면 '떡볶기' 표기가 빠진다 — '떡볶'으로 잡는다(둘 다 같은 음식 표기다).
  tteokbokki: /떡볶/,
  gamjatang: /감자탕/,
  // 사용자 표의 "삼겹살 83곳"은 /삼겹/으로 잰 수다(삼겹살만 세면 더 적다).
  // '통삼겹'·'삼겹구이'처럼 '살' 없이 쓰는 상호가 많다.
  samgyeopsal: /삼겹/,
};
// K-치킨 유명 체인 브랜드(사용자 요청 2026-07-22): 치킨 탭 상단에 브랜드 줄을 띄우고,
// 누르면 간단한 특징 + 가까운 매장 찾기(네이버/구글 지도 검색)를 보여준다.
// ⚠️ 로고 이미지는 상표권 문제가 있어 쓰지 않고, 브랜드 고유 색 + 워드마크 글자로 표현.
const CHICKEN_BRANDS = [
  { key: "kyochon", ko: "교촌치킨", en: "Kyochon", mark: "교촌", bg: "#3D2314", fg: "#F0E1C2", q: "교촌치킨", qEn: "Kyochon chicken" },
  { key: "bbq", ko: "BBQ치킨", en: "BBQ Chicken", mark: "BBQ", bg: "#E30613", fg: "#FFD200", q: "BBQ치킨", qEn: "BBQ olive chicken" },
  { key: "bhc", ko: "bhc치킨", en: "bhc", mark: "bhc", bg: "#141414", fg: "#FF3B30", q: "bhc치킨", qEn: "bhc chicken" },
  { key: "goobne", ko: "굽네치킨", en: "Goobne", mark: "굽네", bg: "#B01116", fg: "#FFFFFF", q: "굽네치킨", qEn: "Goobne chicken" },
  { key: "nene", ko: "네네치킨", en: "NeNe", mark: "NeNe", bg: "#FFD400", fg: "#D7261E", q: "네네치킨", qEn: "NeNe chicken" },
  { key: "pelicana", ko: "페리카나", en: "Pelicana", mark: "Peli", bg: "#F26522", fg: "#FFFFFF", q: "페리카나치킨", qEn: "Pelicana chicken" },
  { key: "cheogajip", ko: "처갓집양념치킨", en: "Cheogajip", mark: "처갓집", bg: "#00843D", fg: "#FFD100", q: "처갓집양념치킨", qEn: "Cheogajip chicken" },
  { key: "puradak", ko: "푸라닭", en: "Puradak", mark: "PURA", bg: "#000000", fg: "#C9A227", q: "푸라닭", qEn: "Puradak chicken" },
];
const CHICKEN_BRAND_SECTION = { ko: "🍗 K-치킨 대표 브랜드", en: "🍗 Famous K-Chicken Brands", ja: "🍗 K-チキン人気ブランド", zh: "🍗 人气韩式炸鸡品牌", zhTW: "🍗 人氣韓式炸雞品牌", es: "🍗 Marcas famosas de K-Chicken", fr: "🍗 Grandes enseignes K-Chicken", de: "🍗 Bekannte K-Chicken-Marken", vi: "🍗 Thương hiệu gà rán Hàn nổi tiếng", th: "🍗 แบรนด์ไก่ทอดเกาหลีชื่อดัง", ru: "🍗 Известные бренды K-Chicken", id: "🍗 Merek K-Chicken terkenal" };
const CHICKEN_NEARBY = { ko: "가까운 매장 찾기", en: "Find stores near you", ja: "近くの店舗を探す", zh: "查找附近门店", zhTW: "尋找附近門市", es: "Buscar tiendas cercanas", fr: "Trouver un restaurant proche", de: "Filialen in der Nähe finden", vi: "Tìm cửa hàng gần bạn", th: "ค้นหาสาขาใกล้คุณ", ru: "Найти магазины рядом", id: "Cari gerai terdekat" };
// 상세 페이지 사진 갤러리 제목(사용자 요청 2026-07-22) — Google 지도 이용자 사진 3장
const GALLERY_LABELS = { ko: "사진", en: "Photos", ja: "写真", zh: "照片", zhTW: "照片", es: "Fotos", fr: "Photos", de: "Fotos", vi: "Ảnh", th: "รูปภาพ", ru: "Фото", id: "Foto" };
const GALLERY_HINTS = { ko: "Google 지도 이용자 사진", en: "Photos by Google Maps users", ja: "Googleマップ利用者の写真", zh: "谷歌地图用户照片", zhTW: "Google地圖用戶照片", es: "Fotos de usuarios de Google Maps", fr: "Photos d'utilisateurs Google Maps", de: "Fotos von Google-Maps-Nutzern", vi: "Ảnh từ người dùng Google Maps", th: "รูปจากผู้ใช้ Google Maps", ru: "Фото пользователей Google Карт", id: "Foto pengguna Google Maps" };

// 🗺️ 갤러리(r.gallery)가 없는 곳(대부분)을 위한 대안 (2026-08-27 사용자 요청: "사진이 비는데
//    다른 해결책 없나 카카오나 네이버"). 구글은 호출마다 과금이라 정지했고(HANDOFF §), 카카오·
//    네이버 둘 다 사진을 API로 안 준다 — 그래서 사진을 "저장"하는 대신 이미 메뉴 사진에 쓰는
//    방식(네이버 이미지 검색 링크, 2026-07-22)과 같은 원리로 **카카오맵 그 가게 페이지로
//    링크만** 건다. 퍼오지 않으니 저작권·비용 문제가 없다.
const KAKAO_PHOTO_LABELS = {
  ko: "카카오맵에서 사진 보기", en: "See photos on Kakao Map", ja: "カカオマップで写真を見る",
  zh: "在Kakao地图查看照片", zhTW: "在Kakao地圖查看照片", es: "Ver fotos en Kakao Map",
  fr: "Voir des photos sur Kakao Map", de: "Fotos auf Kakao Map ansehen",
  vi: "Xem ảnh trên Kakao Map", th: "ดูรูปภาพบน Kakao Map", ru: "Фото на Kakao Map", id: "Lihat foto di Kakao Map",
};
function kakaoPhotoLabel(lang) { return KAKAO_PHOTO_LABELS[lang] || KAKAO_PHOTO_LABELS.en; }
function kakaoMapSearchUrl(restaurantName, region) {
  return "https://map.kakao.com/?q=" + encodeURIComponent(restaurantName + " " + region);
}
// 🏞️ 뚝섬한강공원처럼 region이 실제 주소가 아니라 앱 안에서만 쓰는 동네 분류(예: "건대")인
// 랜드마크는, 지도 검색어에 region을 그대로 붙이면 엉뚱한 곳(건국대학교)이 걸린다
// (2026-08-30 사용자가 직접 검색해 보고 지적). mapQuery 필드가 있으면 그걸 통째로
// 검색어로 쓰고 region은 비워 둔다. 대부분의 가게는 mapQuery가 없으니 그대로 이름+동네다.
function mapSearchQuery(r) { return r.mapQuery || (r.name + " " + r.region); }
function mapSearchName(r) { return r.mapQuery || r.name; }
function mapSearchRegion(r) { return r.mapQuery ? "" : r.region; }
const CHICKEN_BRAND_DESCS = {
  ko: {
    kyochon: "1991년 시작한 간장치킨의 원조. 달콤짭짤한 허니콤보가 대표 메뉴로, 미국·일본 등 해외 지점도 많다.",
    bbq: "올리브유로 튀기는 '황금올리브치킨'으로 유명한 한국 최대 치킨 브랜드. 세계 57개국에 진출했다.",
    bhc: "치즈 가루를 뿌린 '뿌링클'로 신드롬을 일으킨 브랜드. 유난히 바삭한 튀김옷이 특징.",
    goobne: "기름에 튀기지 않고 오븐에 굽는 담백한 치킨. 매콤바삭한 고추바사삭이 대표 메뉴.",
    nene: "눈처럼 치즈를 뿌린 '스노윙치킨'으로 유명한 배달 치킨 강자.",
    pelicana: "1982년 시작한 양념치킨의 원조 격 브랜드. 달콤매콤한 빨간 양념이 시그니처.",
    cheogajip: "30년 넘게 사랑받아 온 '슈프림양념치킨'의 브랜드. 진한 양념 맛이 특징.",
    puradak: "블랙 콘셉트의 프리미엄 치킨 브랜드. 마늘 소스의 블랙알리오가 대표 메뉴.",
  },
  en: {
    kyochon: "The original soy-garlic chicken since 1991. Honey Combo is the must-try; stores in the US, Japan and beyond.",
    bbq: "Korea's biggest chicken brand, famous for Golden Olive chicken fried in olive oil. In 57 countries worldwide.",
    bhc: "The brand behind the 'Bburinkle' craze — chicken dusted with sweet cheese powder. Extra-crispy coating.",
    goobne: "Oven-roasted, not fried — lighter chicken. Spicy-crispy Gochu Basasak is the signature.",
    nene: "Delivery favorite famous for Snowing Cheese chicken topped with snowy cheese powder.",
    pelicana: "A pioneer of yangnyeom (sweet-spicy glazed) chicken since 1982.",
    cheogajip: "Beloved for 30+ years for its Supreme Yangnyeom sauce-coated chicken.",
    puradak: "Premium black-concept chicken brand; garlicky Black Alio is the signature.",
  },
  ja: {
    kyochon: "1991年創業、醤油チキンの元祖。甘じょっぱいハニーコンボが代表メニューで海外店舗も多い。",
    bbq: "オリーブオイルで揚げる「黄金オリーブチキン」で有名な韓国最大手。世界57カ国に進出。",
    bhc: "チーズパウダーの「プリンクル」で大ブームを起こしたブランド。衣のサクサク感が特徴。",
    goobne: "油で揚げずオーブンで焼くヘルシーチキン。コチュバササクが代表メニュー。",
    nene: "雪のようにチーズを振った「スノーウィングチキン」で有名なデリバリー強者。",
    pelicana: "1982年創業、ヤンニョムチキンの元祖格。甘辛い赤いソースがシグネチャー。",
    cheogajip: "30年以上愛される「シュプリームヤンニョム」のブランド。",
    puradak: "ブラックコンセプトのプレミアムチキン。ガーリックのブラックアリオが代表。",
  },
  zh: {
    kyochon: "1991年创立的酱油炸鸡鼻祖。招牌是甜咸口味的蜂蜜脆鸡,在美日等海外也有门店。",
    bbq: "以橄榄油炸制的“黄金橄榄炸鸡”闻名,韩国最大炸鸡品牌,已进驻全球57国。",
    bhc: "凭撒芝士粉的“扑玲克”掀起热潮的品牌,外皮格外酥脆。",
    goobne: "不油炸、用烤箱烤制的清爽炸鸡,招牌是香辣酥脆的辣椒烤鸡。",
    nene: "以撒满雪花芝士粉的“雪花鸡”闻名的外卖强者。",
    pelicana: "1982年创立,调味炸鸡(甜辣酱)的鼻祖级品牌。",
    cheogajip: "30多年人气不减的“至尊调味炸鸡”品牌。",
    puradak: "黑色概念的高端炸鸡品牌,招牌是蒜香黑阿里奥。",
  },
  zhTW: {
    kyochon: "1991年創立的醬油炸雞始祖。招牌是甜鹹口味的蜂蜜脆雞,美日等海外也有門市。",
    bbq: "以橄欖油炸製的「黃金橄欖炸雞」聞名,韓國最大炸雞品牌,進駐全球57國。",
    bhc: "憑撒起司粉的「扑玲克」掀起熱潮的品牌,外皮格外酥脆。",
    goobne: "不油炸、用烤箱烤製的清爽炸雞,招牌是香辣酥脆的辣椒烤雞。",
    nene: "以撒滿雪花起司粉的「雪花雞」聞名的外送強者。",
    pelicana: "1982年創立,調味炸雞(甜辣醬)的始祖級品牌。",
    cheogajip: "30多年人氣不減的「至尊調味炸雞」品牌。",
    puradak: "黑色概念的高端炸雞品牌,招牌是蒜香黑阿里奧。",
  },
  es: {
    kyochon: "El original del pollo soja-ajo desde 1991. Prueba el Honey Combo; tiene locales en EE. UU. y Japón.",
    bbq: "La mayor marca de pollo de Corea, famosa por su pollo Golden Olive frito en aceite de oliva.",
    bhc: "La marca del fenómeno 'Bburinkle', pollo espolvoreado con queso dulce. Rebozado extra crujiente.",
    goobne: "Pollo al horno, no frito — más ligero. El picante Gochu Basasak es su estrella.",
    nene: "Favorito a domicilio, famoso por su pollo Snowing con queso en polvo.",
    pelicana: "Pionero del pollo yangnyeom (glaseado dulce-picante) desde 1982.",
    cheogajip: "Más de 30 años querido por su salsa Supreme Yangnyeom.",
    puradak: "Marca premium de concepto negro; su Black Alio al ajo es la especialidad.",
  },
  fr: {
    kyochon: "L'original du poulet soja-ail depuis 1991. Le Honey Combo est incontournable ; présent aux É.-U. et au Japon.",
    bbq: "La plus grande enseigne de poulet de Corée, célèbre pour son Golden Olive frit à l'huile d'olive.",
    bhc: "La marque du phénomène « Bburinkle », poulet saupoudré de fromage sucré. Panure ultra croustillante.",
    goobne: "Poulet rôti au four, non frit — plus léger. Le Gochu Basasak épicé est sa signature.",
    nene: "Favori de la livraison, célèbre pour son poulet Snowing au fromage en poudre.",
    pelicana: "Pionnier du poulet yangnyeom (glacé sucré-épicé) depuis 1982.",
    cheogajip: "Aimé depuis 30 ans pour sa sauce Supreme Yangnyeom.",
    puradak: "Enseigne premium au concept noir ; le Black Alio à l'ail est sa spécialité.",
  },
  de: {
    kyochon: "Das Original des Soja-Knoblauch-Hähnchens seit 1991. Honey Combo probieren; Filialen in USA und Japan.",
    bbq: "Koreas größte Hähnchen-Marke, berühmt für Golden Olive Chicken in Olivenöl. In 57 Ländern.",
    bhc: "Die Marke hinter dem 'Bburinkle'-Hype — Hähnchen mit süßem Käsepulver. Extra knusprig.",
    goobne: "Aus dem Ofen statt frittiert — leichter. Das scharfe Gochu Basasak ist das Aushängeschild.",
    nene: "Liefer-Favorit, bekannt für Snowing Cheese Chicken mit Käsepulver.",
    pelicana: "Pionier des Yangnyeom-Hähnchens (süß-scharf glasiert) seit 1982.",
    cheogajip: "Seit über 30 Jahren beliebt für die Supreme-Yangnyeom-Sauce.",
    puradak: "Premium-Marke im Black-Konzept; Knoblauch-Black-Alio ist die Spezialität.",
  },
  vi: {
    kyochon: "Bản gốc gà xì dầu tỏi từ 1991. Honey Combo là món phải thử; có chi nhánh ở Mỹ, Nhật.",
    bbq: "Thương hiệu gà lớn nhất Hàn Quốc, nổi tiếng với gà Golden Olive chiên dầu ô liu.",
    bhc: "Thương hiệu tạo cơn sốt 'Bburinkle' — gà rắc phô mai ngọt, lớp vỏ siêu giòn.",
    goobne: "Gà nướng lò thay vì chiên — thanh nhẹ hơn. Gochu Basasak cay giòn là món đặc trưng.",
    nene: "Vua giao hàng, nổi tiếng với gà Snowing phủ phô mai như tuyết.",
    pelicana: "Tiên phong gà yangnyeom (sốt ngọt cay) từ năm 1982.",
    cheogajip: "Hơn 30 năm được yêu thích với sốt Supreme Yangnyeom.",
    puradak: "Thương hiệu cao cấp phong cách đen; Black Alio vị tỏi là món đặc trưng.",
  },
  th: {
    kyochon: "ต้นตำรับไก่ซอสถั่วเหลืองตั้งแต่ปี 1991 เมนูเด็ดคือ Honey Combo มีสาขาในสหรัฐฯ และญี่ปุ่น",
    bbq: "แบรนด์ไก่ทอดใหญ่ที่สุดของเกาหลี ดังจากไก่ Golden Olive ทอดด้วยน้ำมันมะกอก",
    bhc: "เจ้าของกระแส 'Bburinkle' ไก่โรยผงชีสหวาน แป้งกรอบเป็นพิเศษ",
    goobne: "ไก่อบเตาแทนการทอด เบากว่า เมนูเด็ดคือ Gochu Basasak เผ็ดกรอบ",
    nene: "เจ้าดังสายเดลิเวอรี่ กับไก่ Snowing โรยผงชีสเหมือนหิมะ",
    pelicana: "ผู้บุกเบิกไก่ยังนยอม (เคลือบซอสหวานเผ็ด) ตั้งแต่ปี 1982",
    cheogajip: "ครองใจมากว่า 30 ปีด้วยซอส Supreme Yangnyeom",
    puradak: "แบรนด์พรีเมียมคอนเซ็ปต์สีดำ เมนูเด็ดคือ Black Alio กลิ่นกระเทียม",
  },
  ru: {
    kyochon: "Оригинал курицы в соево-чесночном соусе с 1991 года. Honey Combo — визитная карточка; есть филиалы в США и Японии.",
    bbq: "Крупнейший куриный бренд Кореи, знаменит курицей Golden Olive на оливковом масле. В 57 странах.",
    bhc: "Бренд, устроивший бум 'Bburinkle' — курица с сладкой сырной пудрой. Особо хрустящая корочка.",
    goobne: "Запекается в печи, а не жарится — легче. Фирменное блюдо — острый Gochu Basasak.",
    nene: "Фаворит доставки, знаменит курицей Snowing с сырной пудрой.",
    pelicana: "Пионер янъём-курицы (сладко-острая глазурь) с 1982 года.",
    cheogajip: "Более 30 лет любим за соус Supreme Yangnyeom.",
    puradak: "Премиальный бренд в чёрном стиле; фирменный Black Alio с чесноком.",
  },
  id: {
    kyochon: "Pelopor ayam soy-garlic sejak 1991. Honey Combo wajib dicoba; ada gerai di AS dan Jepang.",
    bbq: "Merek ayam terbesar Korea, terkenal dengan Golden Olive Chicken yang digoreng minyak zaitun.",
    bhc: "Merek di balik demam 'Bburinkle' — ayam bertabur bubuk keju manis. Kulitnya ekstra renyah.",
    goobne: "Dipanggang di oven, bukan digoreng — lebih ringan. Gochu Basasak pedas renyah jadi andalan.",
    nene: "Favorit pesan-antar, terkenal dengan Snowing Cheese Chicken.",
    pelicana: "Pelopor ayam yangnyeom (saus manis pedas) sejak 1982.",
    cheogajip: "Lebih dari 30 tahun dicintai berkat saus Supreme Yangnyeom.",
    puradak: "Merek premium konsep hitam; Black Alio rasa bawang putih jadi andalan.",
  },
};
// 쿠팡이츠식 2줄 배치(사용자 요청 2026-07-22):
// 윗줄 = 쿠팡이츠 메뉴 그대로(치킨·찜/탕·구이·한식·분식·족발/보쌈·일식·양식·돈까스·중식·회/해물 —
//        피자·샐러드 등 우리 데이터에 없는 항목만 제외), 아랫줄 = 테마(기존 아이콘들, '전체'가 첫 자리)
// 1줄 = 음식 메뉴(쿠팡이츠 순서), 2줄 = 분류·테마.
// 2026-07-26: 사용자가 쿠팡이츠 화면에 표시한 메뉴를 마저 채워 1줄이 21개가 됐다.
// 가로 스크롤이라 개수가 늘어도 화면은 안 깨진다.
// ⚠️ 실제로 보이는 건 **가게가 1곳이라도 있는 탭뿐**이다 (visibleCategoryRows 참고).
//    빈 탭을 눌렀을 때 아무것도 안 나오면 고장난 것처럼 보이기 때문.
const CATEGORY_ROWS = [
  // 🍽️ **1줄 = 메뉴.** 순서는 2026-08-01에 사용자가 직접 지정했다:
  //   구이 · 탕찌개 · 중식 · 냉면 · 족발 · 분식 · 치킨 · 피자 · 돈가스 · 간식 ·
  //   죽 · 도시락 · 일식 · 디저트 · 양식 · 샐러드 · 아시안
  //   그 뒤에 **탕·찌개 하위 다섯**(해장국·순대국·순두부·부대찌개·설렁탕)을 붙였다.
  //   ⚠️ 지정에 없던 기존 칸(한식·회·커피…)은 **지우지 않고 뒤에 남겼다.**
  //      줄에서 빼면 그 가게들이 장르 탭에서 통째로 사라진다 — 2026-07-26에 219곳이
  //      그렇게 사라져 있던 걸 뒤늦게 찾았다. 빼는 건 사용자 확인을 받고 할 일이다.
  //   2026-08-02 사용자 지시로 다시 손봤다: 한식을 맨 앞으로, 찜·탕과 분식은 뒤로,
  //   그리고 **탕 바로 뒤에** 해장국·순대국·순두부·부대찌개·설렁탕이 붙게 했다.
  //   (그 다섯은 탕의 갈래라 떨어져 있으면 뜻이 안 통한다.)
  ["everything", "krmeal", "gui", "yukhoe", "jungsik", "naengmyeon", "jokbal", "chicken", "pizza", "donkatsu", "snack",
   "juk", "dosirak", "ilsik", "dessert", "yangsik", "salad", "asian",
   "bunsik", "tang", "haejang", "sundaeguk", "sundubu", "budae", "seolleongtang",
   "hoe", "coffee", "bakery", "sandwich", "burger", "mexican", "sul"],
  // 2줄 = 테마. 2026-07-26 사용자가 순서를 직접 지정했다:
  //   테마 · 비건 · 예쁜카페 · 전통시장 · 전통차 · 올리브영 · 다이소 · 아이돌단골 · 촬영장소
  //   맨 앞 'all'은 라벨만 '테마'로 바꿨다 — 누르면 전체가 보이는 건 그대로다(필터 해제 역할).
  //   빠진 것(3대 맛집·음식·디저트·전통한식·루프탑)은 지우지 않고 아래 CATEGORIES에 그대로 둔다.
  //   '전체▼' 격자 시트에서는 여전히 고를 수 있다.
  // 🎭 **2줄 = 테마.** 순서는 2026-08-01에 사용자가 직접 지정했다:
  //   테마 · 비건 · 전통시장 · 한강피크닉 · 체험클래스 · 예쁜카페 · 전통차 ·
  //   올리브영 · 다이소 · 드라마속 음식점
  //   ⚠️ 지정에 없던 '아이돌 단골(kpop)'은 지우지 않고 뒤에 남겼다 — 줄에서 빼면
  //      그 테마를 단 가게들이 화면에서 통째로 사라진다. 빼는 건 확인받고 할 일이다.
  ["all", "vegan", "market", "hangang", "experience", "prettycafe", "tea", "oliveyoung", "daiso", "film", "kpop"],
  // 🍱 **3줄 = 추천 메뉴 11종** (2026-08-02 사용자 지시 "유튜브에서 관광객 언급이 많은
  //    메뉴들", 2026-08-03 신설). 순서는 사용자가 그림을 보내온 순서 그대로다(사용자 확인).
  //    자리도 사용자 지시 — **테마 줄 아래**가 이 줄의 자리다 (2026-08-03 "테마 아래로").
  //    처음엔 맨 윗줄에 뒀다가 이 지시로 내렸다. 2줄 → 3줄.
  //    낙곱새는 전국 3곳뿐이지만 **사용자 결정으로 유지** — 서울·부산이 차면 늘어난다.
  //    맨 앞 '추천'(금색 별)은 이 줄의 이름표다 — 누르면 11종 전체가 한꺼번에 보인다.
  //    🍞 **K토스트를 2026-08-05에 이 줄에 보탰다 — 11종 → 12종.**
  //       처음에 테마 줄에 넣었다가 사용자가 바로잡았다("테마가 아닌 추천에 넣어야 해").
  //       맞는 자리다: 이 줄은 **'외국인이 즐기는 먹거리'**를 메뉴 이름으로 보여 주는 칸이고,
  //       테마 줄은 전통시장·올리브영처럼 **'가 볼 곳'** 성격이다. 길거리 토스트는 앞쪽이다.
  //       ⚠️ 자리는 **맨 뒤**로 잡았다 — 앞 11개 순서는 사용자가 그림으로 지정한 것이라
  //          중간에 끼우면 그 지정이 흐트러진다.
  //       ✅ `caticons/ktoast.png`는 2026-08-07에 넣었다 (사용자가 준 그림).
  //          초록 배경(크로마키)을 지우고 192×192 투명 PNG로 맞췄다 — 다른 아이콘과 같은 규격이다.
  //          ⚠️ 초록을 '색깔 하나'로 지우면 가장자리에 초록 테두리가 남는다. 초록이 빨강·파랑보다
  //             얼마나 튀는지로 재고(chroma key), 남은 초록기는 깎아 냈다(despill).
  //          교체하려면 이 파일만 갈아 끼우면 된다. 없으면 이모지(🍞)로 대신 뜬다(아래 onError).
  ["recommend", "nakgopsae", "dakgalbi", "bibimbap", "gejang", "gimbap", "dakhanmari",
   "bulgogi", "jeon", "tteokbokki", "gamjatang", "samgyeopsal", "ktoast"],
];
const CATEGORY_LABELS = {
  // 추천 메뉴 11종(2026-08-03)은 냉면 다섯 때처럼 ko·en·ja·zh·zhTW만 적는다 —
  // 나머지 언어는 categoryLabel이 영어(로마자 표기)로 대신한다. 한국 음식 이름은
  // 그대로 쓰는 방침(CLAUDE.md)이라 로마자 폴백이 오히려 맞다.
  ko: { recommend: "추천", nakgopsae: "낙곱새", dakgalbi: "닭갈비", bibimbap: "비빔밥", gejang: "간장게장", gimbap: "김밥", dakhanmari: "닭한마리", bulgogi: "불고기", jeon: "전", tteokbokki: "떡볶이", gamjatang: "감자탕", samgyeopsal: "삼겹살", naengmyeon: "냉면", haejang: "해장국", sundaeguk: "순대국", sundubu: "순두부", budae: "부대찌개", seolleongtang: "설렁탕", experience: "체험", hangang: "한강 피크닉", prettycafe: "예쁜카페", oliveyoung: "올리브영", daiso: "다이소", ktoast: "K토스트", pizza: "피자", burger: "버거", sandwich: "샌드위치", coffee: "커피·차", bakery: "빵집", snack: "간식", dosirak: "도시락", asian: "아시안", salad: "샐러드", mexican: "멕시칸", juk: "죽", sul: "술집", chicken: "치킨", tang: "찜·탕", gui: "구이", yukhoe: "육회", krmeal: "한식", bunsik: "분식", jokbal: "족발·보쌈", ilsik: "일식", yangsik: "양식", donkatsu: "돈까스", jungsik: "중식", hoe: "회·해물", everything: "전체", all: "테마", big3: "3대 맛집", food: "음식", dessert: "디저트·카페", market: "전통시장", vegan: "비건", hansik: "전통한식", tea: "전통차", rooftop: "루프탑 야경", kpop: "아이돌 단골", film: "드라마속 음식점" },
  en: { recommend: "Recommended", nakgopsae: "Nakgopsae", dakgalbi: "Dak-galbi", bibimbap: "Bibimbap", gejang: "Ganjang-gejang", gimbap: "Gimbap", dakhanmari: "Dak-hanmari", bulgogi: "Bulgogi", jeon: "Jeon", tteokbokki: "Tteokbokki", gamjatang: "Gamja-tang", samgyeopsal: "Samgyeopsal", naengmyeon: "Naengmyeon", haejang: "Haejang-guk", sundaeguk: "Sundae-guk", sundubu: "Sundubu", budae: "Budae-jjigae", seolleongtang: "Seolleongtang", experience: "Classes", hangang: "Hangang Picnic", prettycafe: "Photogenic Cafes", oliveyoung: "Olive Young", daiso: "Daiso", ktoast: "K-Toast (street toast)", pizza: "Pizza", burger: "Burger", sandwich: "Sandwich", coffee: "Coffee & Tea", bakery: "Bakery", snack: "Snacks", dosirak: "Lunch Box", asian: "Asian", salad: "Salad", mexican: "Mexican", juk: "Rice Porridge", sul: "Bars & Pubs", chicken: "Chicken", tang: "Stew & Soup", gui: "BBQ & Grill", yukhoe: "Yukhoe", krmeal: "Korean Set", bunsik: "Street Food", jokbal: "Jokbal", ilsik: "Japanese", yangsik: "Western", donkatsu: "Pork Cutlet", jungsik: "Chinese", hoe: "Seafood", everything: "All", all: "Themes", big3: "Big 3 Spots", food: "Food", dessert: "Dessert & Cafe", market: "Markets", vegan: "Vegan", hansik: "Traditional", tea: "Tea House", rooftop: "Rooftop", kpop: "K-pop Spots", film: "Filming Spots" },
  ja: { recommend: "おすすめ", nakgopsae: "ナッコプセ", dakgalbi: "タッカルビ", bibimbap: "ビビンバ", gejang: "カンジャンケジャン", gimbap: "キンパ", dakhanmari: "タッカンマリ", bulgogi: "プルコギ", jeon: "チヂミ・ジョン", tteokbokki: "トッポッキ", gamjatang: "カムジャタン", samgyeopsal: "サムギョプサル", naengmyeon: "冷麺", haejang: "ヘジャンクク", sundaeguk: "スンデグク", sundubu: "スンドゥブ", budae: "プデチゲ", seolleongtang: "ソルロンタン", experience: "体験クラス", hangang: "ハンガンピクニック", prettycafe: "映えるカフェ", oliveyoung: "オリーブヤング", daiso: "ダイソー", ktoast: "Kトースト(屋台トースト)", pizza: "ピザ", burger: "バーガー", sandwich: "サンドイッチ", coffee: "コーヒー・茶", bakery: "ベーカリー", snack: "軽食", dosirak: "弁当", asian: "アジアン", salad: "サラダ", mexican: "メキシカン", juk: "お粥", sul: "居酒屋・バー", chicken: "チキン", tang: "鍋・スープ", gui: "焼肉", yukhoe: "ユッケ", krmeal: "韓国定食", bunsik: "粉食", jokbal: "豚足・ポッサム", ilsik: "日本食", yangsik: "洋食", donkatsu: "トンカツ", jungsik: "中華", hoe: "刺身・海鮮", everything: "すべて", all: "テーマ", big3: "三大グルメ", food: "食事", dessert: "デザート・カフェ", market: "伝統市場", vegan: "ビーガン", hansik: "伝統韓食", tea: "伝統茶", rooftop: "ルーフトップ", kpop: "アイドル行きつけ", film: "ロケ地" },
  zh: { recommend: "推荐", nakgopsae: "章鱼肥肠虾锅", dakgalbi: "辣炒鸡排", bibimbap: "拌饭", gejang: "酱油蟹", gimbap: "紫菜包饭", dakhanmari: "一只鸡", bulgogi: "韩式烤牛肉", jeon: "煎饼", tteokbokki: "辣炒年糕", gamjatang: "脊骨土豆汤", samgyeopsal: "烤五花肉", naengmyeon: "冷面", haejang: "解酒汤", sundaeguk: "血肠汤", sundubu: "嫩豆腐汤", budae: "部队火锅", seolleongtang: "雪浓汤", experience: "体验课", hangang: "汉江野餐", prettycafe: "网红咖啡厅", oliveyoung: "Olive Young", daiso: "大创", ktoast: "K吐司(街头吐司)", pizza: "披萨", burger: "汉堡", sandwich: "三明治", coffee: "咖啡·茶", bakery: "面包店", snack: "小食", dosirak: "便当", asian: "亚洲料理", salad: "沙拉", mexican: "墨西哥菜", juk: "粥", sul: "酒馆", chicken: "炸鸡", tang: "炖·汤", gui: "烤肉", yukhoe: "生拌牛肉", krmeal: "韩式套餐", bunsik: "小吃", jokbal: "猪蹄·包肉", ilsik: "日料", yangsik: "西餐", donkatsu: "炸猪排", jungsik: "中餐", hoe: "生鱼片·海鲜", everything: "全部", all: "主题", big3: "三大名店", food: "美食", dessert: "甜点·咖啡", market: "传统市场", vegan: "纯素", hansik: "传统韩餐", tea: "传统茶", rooftop: "屋顶夜景", kpop: "爱豆常去", film: "影视取景地" },
  zhTW: { recommend: "推薦", nakgopsae: "章魚肥腸蝦鍋", dakgalbi: "辣炒雞排", bibimbap: "拌飯", gejang: "醬油蟹", gimbap: "紫菜飯捲", dakhanmari: "一隻雞", bulgogi: "韓式烤牛肉", jeon: "煎餅", tteokbokki: "辣炒年糕", gamjatang: "馬鈴薯豬骨湯", samgyeopsal: "烤五花肉", naengmyeon: "冷麵", haejang: "解酒湯", sundaeguk: "血腸湯", sundubu: "嫩豆腐湯", budae: "部隊鍋", seolleongtang: "雪濃湯", experience: "體驗課", hangang: "漢江野餐", prettycafe: "網美咖啡廳", oliveyoung: "Olive Young", daiso: "大創", ktoast: "K吐司(街頭吐司)", pizza: "披薩", burger: "漢堡", sandwich: "三明治", coffee: "咖啡·茶", bakery: "麵包店", snack: "小食", dosirak: "便當", asian: "亞洲料理", salad: "沙拉", mexican: "墨西哥菜", juk: "粥", sul: "酒館", chicken: "炸雞", tang: "燉·湯", gui: "燒烤", yukhoe: "生拌牛肉", krmeal: "韓式套餐", bunsik: "小吃", jokbal: "豬腳·包肉", ilsik: "日式", yangsik: "西餐", donkatsu: "炸豬排", jungsik: "中餐", hoe: "生魚片·海鮮", everything: "全部", all: "主題", big3: "三大名店", food: "美食", dessert: "甜點·咖啡", market: "傳統市場", vegan: "純素", hansik: "傳統韓餐", tea: "傳統茶", rooftop: "屋頂夜景", kpop: "愛豆常去", film: "影視取景地" },
  es: { recommend: "Recomendados", experience: "Clases", hangang: "Picnic en Hangang", prettycafe: "Cafés bonitos", oliveyoung: "Olive Young", daiso: "Daiso", ktoast: "K-Toast (tostada callejera)", pizza: "Pizza", burger: "Hamburguesa", sandwich: "Sándwich", coffee: "Café y té", bakery: "Panadería", snack: "Snacks", dosirak: "Fiambrera", asian: "Asiática", salad: "Ensalada", mexican: "Mexicana", juk: "Gachas de arroz", sul: "Bares", chicken: "Pollo", tang: "Guisos", gui: "Parrilla", yukhoe: "Yukhoe", krmeal: "Coreano", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Japonés", yangsik: "Occidental", donkatsu: "Tonkatsu", jungsik: "Chino", hoe: "Mariscos", everything: "Todo", all: "Temas", big3: "Top 3 famosos", food: "Comida", dessert: "Postres y café", market: "Mercados", vegan: "Vegano", hansik: "Tradicional", tea: "Té coreano", rooftop: "Azotea", kpop: "Sitios K-pop", film: "Locaciones" },
  fr: { recommend: "Recommandés", experience: "Cours", hangang: "Pique-nique à Hangang", prettycafe: "Cafés photogéniques", oliveyoung: "Olive Young", daiso: "Daiso", ktoast: "K-Toast (toast de rue)", pizza: "Pizza", burger: "Burger", sandwich: "Sandwich", coffee: "Café & thé", bakery: "Boulangerie", snack: "En-cas", dosirak: "Bento coréen", asian: "Asiatique", salad: "Salade", mexican: "Mexicain", juk: "Porridge de riz", sul: "Bars", chicken: "Poulet", tang: "Mijotés", gui: "Grillades", yukhoe: "Yukhoe", krmeal: "Coréen", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Japonais", yangsik: "Occidental", donkatsu: "Tonkatsu", jungsik: "Chinois", hoe: "Fruits de mer", everything: "Tout", all: "Thèmes", big3: "Top 3 célèbres", food: "Plats", dessert: "Desserts & café", market: "Marchés", vegan: "Végane", hansik: "Traditionnel", tea: "Thé coréen", rooftop: "Rooftop", kpop: "Adresses K-pop", film: "Lieux de tournage" },
  de: { recommend: "Empfohlen", experience: "Kurse", hangang: "Hangang-Picknick", prettycafe: "Schöne Cafés", oliveyoung: "Olive Young", daiso: "Daiso", ktoast: "K-Toast (Street Toast)", pizza: "Pizza", burger: "Burger", sandwich: "Sandwich", coffee: "Kaffee & Tee", bakery: "Bäckerei", snack: "Snacks", dosirak: "Lunchbox", asian: "Asiatisch", salad: "Salat", mexican: "Mexikanisch", juk: "Reisbrei", sul: "Bars & Kneipen", chicken: "Hähnchen", tang: "Eintopf", gui: "Grill", yukhoe: "Yukhoe", krmeal: "Koreanisch", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Japanisch", yangsik: "Westlich", donkatsu: "Tonkatsu", jungsik: "Chinesisch", hoe: "Meeresfrüchte", everything: "Alle", all: "Themen", big3: "Top-3-Klassiker", food: "Essen", dessert: "Dessert & Café", market: "Märkte", vegan: "Vegan", hansik: "Traditionell", tea: "Teehaus", rooftop: "Rooftop", kpop: "K-pop-Spots", film: "Drehorte" },
  vi: { recommend: "Gợi ý", experience: "Lớp học", hangang: "Dã ngoại Hangang", prettycafe: "Quán cà phê đẹp", oliveyoung: "Olive Young", daiso: "Daiso", ktoast: "K-Toast (bánh mì nướng)", pizza: "Pizza", burger: "Burger", sandwich: "Bánh mì kẹp", coffee: "Cà phê & trà", bakery: "Tiệm bánh", snack: "Ăn vặt", dosirak: "Cơm hộp", asian: "Món châu Á", salad: "Salad", mexican: "Món Mexico", juk: "Cháo", sul: "Quán nhậu", chicken: "Gà", tang: "Món hầm", gui: "Đồ nướng", yukhoe: "Yukhoe", krmeal: "Cơm Hàn", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Món Nhật", yangsik: "Món Âu", donkatsu: "Tonkatsu", jungsik: "Món Hoa", hoe: "Hải sản", everything: "Tất cả", all: "Chủ đề", big3: "Top 3 trứ danh", food: "Món ăn", dessert: "Tráng miệng & cà phê", market: "Chợ truyền thống", vegan: "Thuần chay", hansik: "Truyền thống", tea: "Trà truyền thống", rooftop: "Sân thượng", kpop: "Quán idol hay ghé", film: "Bối cảnh phim" },
  th: { recommend: "แนะนำ", experience: "คลาส", hangang: "ปิกนิกฮันกัง", prettycafe: "คาเฟ่ถ่ายรูปสวย", oliveyoung: "Olive Young", daiso: "ไดโซ", ktoast: "K-Toast (ขนมปังปิ้งเกาหลี)", pizza: "พิซซ่า", burger: "เบอร์เกอร์", sandwich: "แซนด์วิช", coffee: "กาแฟ & ชา", bakery: "เบเกอรี่", snack: "ของว่าง", dosirak: "ข้าวกล่อง", asian: "อาหารเอเชีย", salad: "สลัด", mexican: "เม็กซิกัน", juk: "โจ๊ก", sul: "บาร์", chicken: "ไก่", tang: "ตุ๋น/ซุป", gui: "ปิ้งย่าง", yukhoe: "ยุคเฮ", krmeal: "อาหารเกาหลี", bunsik: "บุนซิก", jokbal: "ชกบัล", ilsik: "อาหารญี่ปุ่น", yangsik: "ตะวันตก", donkatsu: "ทงคัตสึ", jungsik: "อาหารจีน", hoe: "ซีฟู้ด", everything: "ทั้งหมด", all: "ธีม", big3: "สุดยอด 3 ร้าน", food: "อาหาร", dessert: "ของหวาน & คาเฟ่", market: "ตลาดดั้งเดิม", vegan: "วีแกน", hansik: "อาหารดั้งเดิม", tea: "ชาเกาหลี", rooftop: "รูฟท็อป", kpop: "ร้านโปรดไอดอล", film: "โลเคชั่นถ่ายทำ" },
  ru: { recommend: "Рекомендуем", experience: "Классы", hangang: "Пикник на Хангане", prettycafe: "Фотогеничные кафе", oliveyoung: "Olive Young", daiso: "Daiso", ktoast: "K-Toast (уличный тост)", pizza: "Пицца", burger: "Бургеры", sandwich: "Сэндвичи", coffee: "Кофе и чай", bakery: "Пекарня", snack: "Снеки", dosirak: "Ланчбокс", asian: "Азиатская", salad: "Салаты", mexican: "Мексиканская", juk: "Рисовая каша", sul: "Бары", chicken: "Курица", tang: "Супы", gui: "Гриль", yukhoe: "Юкхве", krmeal: "Корейское", bunsik: "Пунсик", jokbal: "Чокпаль", ilsik: "Японская", yangsik: "Европейская", donkatsu: "Тонкацу", jungsik: "Китайская", hoe: "Морепродукты", everything: "Все", all: "Темы", big3: "Топ-3 легенды", food: "Еда", dessert: "Десерты и кофе", market: "Рынки", vegan: "Веган", hansik: "Традиционная", tea: "Чайная", rooftop: "Терраса", kpop: "K-pop места", film: "Места съёмок" },
  id: { recommend: "Rekomendasi", experience: "Kelas", hangang: "Piknik Hangang", prettycafe: "Kafe estetik", oliveyoung: "Olive Young", daiso: "Daiso", ktoast: "K-Toast (roti panggang)", pizza: "Pizza", burger: "Burger", sandwich: "Sandwich", coffee: "Kopi & teh", bakery: "Toko roti", snack: "Camilan", dosirak: "Kotak makan", asian: "Asia", salad: "Salad", mexican: "Meksiko", juk: "Bubur", sul: "Bar & Pub", chicken: "Ayam", tang: "Sup", gui: "Panggang", yukhoe: "Yukhoe", krmeal: "Set Korea", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Jepang", yangsik: "Barat", donkatsu: "Tonkatsu", jungsik: "Chinese", hoe: "Seafood", everything: "Semua", all: "Tema", big3: "Top 3 legendaris", food: "Makanan", dessert: "Dessert & kafe", market: "Pasar tradisional", vegan: "Vegan", hansik: "Tradisional", tea: "Teh tradisional", rooftop: "Rooftop", kpop: "Langganan idol", film: "Lokasi syuting" },
};
function categoryLabel(key, lang) {
  const tbl = CATEGORY_LABELS[lang] || CATEGORY_LABELS.en;
  return tbl[key] || CATEGORY_LABELS.en[key];
}

// 혼밥 여행객용 "1인분 가능" 배지와 예약 안내 제목 — 12개 언어
const SOLO_LABELS = {
  ko: "1인분 가능", en: "Solo dining OK", ja: "1人前OK", zh: "可点单人份", zhTW: "可點單人份",
  es: "Ración individual", fr: "Portion solo OK", de: "Einzelportion OK",
  vi: "Có phần 1 người", th: "สั่ง 1 ที่ได้", ru: "Порция на одного", id: "Porsi 1 orang",
};
const BOOKING_LABELS = {
  ko: "예약 안내", en: "Reservation", ja: "予約案内", zh: "预约信息", zhTW: "預約資訊",
  es: "Reservas", fr: "Réservation", de: "Reservierung",
  vi: "Đặt chỗ", th: "การจอง", ru: "Бронирование", id: "Reservasi",
};
function soloLabel(lang) { return SOLO_LABELS[lang] || SOLO_LABELS.en; }
function bookingLabel(lang) { return BOOKING_LABELS[lang] || BOOKING_LABELS.en; }

// 🔥 "고기 구워주는 집" 표시 (2026-07-26 사용자 요청).
//    외국인 관광객이 한국 고깃집에서 가장 크게 겁내는 게 "내가 직접 구워야 하나 / 태우면 어쩌지"다.
//    직원이 구워 주면 언어가 안 통해도 그냥 앉아서 먹으면 되므로 진입 장벽이 확 낮아진다.
//    seed에 `grill: "full"` 또는 `grill: "assist"` 로 지정한다.
//      · full   = 직원이 처음부터 끝까지 구워 준다 (한우 전문점, 하남돼지집 같은 프랜차이즈 다수)
//      · assist = 초벌만 해 주거나 가위질·뒤집기만 도와주고 마무리는 손님이 한다
//
// 🚨 **정보가 확실한 곳에만 넣는다** (2026-07-26 사용자 지시). 틀리면 손님이 실제로 헛걸음한다.
//    "1인분 가능"이나 등급과 달리 이건 **가게에 도착한 뒤에 드러나는 약속**이라 되돌릴 수가 없다.
//
//    ✅ 넣어도 되는 근거
//       · 브랜드(프랜차이즈) 공식 설명 — 지점이 아니라 본사 시스템이면 지점이 바뀌어도 유지된다
//       · 여러 매체가 그 브랜드의 대표 특징으로 서술
//       · 사장님(사용자)이 직접 확인해 준 곳
//    ❌ 넣으면 안 되는 근거
//       · 후기 한두 건 ("직원이 구워줬어요") — 그날 그 지점이 한가했을 뿐일 수 있다
//       · "한우니까 / 비싼 집이니까" 같은 추정 — 정육식당형 한우는 대부분 셀프다
//       · "초벌 나옴"만 확인된 경우 → 그건 assist지 full이 아니다
//    ➜ 애매하면 한 단계 낮추고, 그래도 애매하면 **비워 둔다.** 비어 있는 건 손해가 아니다.
const GRILL_LABELS = {
  full: {
    ko: "직원이 구워줌", en: "Staff grills for you", ja: "スタッフが焼いてくれる", zh: "店员帮您烤", zhTW: "店員幫您烤",
    es: "El personal lo asa", fr: "Le personnel grille pour vous", de: "Personal grillt für Sie",
    vi: "Nhân viên nướng giúp", th: "พนักงานย่างให้", ru: "Персонал жарит за вас", id: "Staf memanggang untuk Anda",
  },
  assist: {
    ko: "초벌·가위질 도와줌", en: "Staff helps grill & cut", ja: "下焼き・カットを手伝う", zh: "店员帮忙初烤和剪肉", zhTW: "店員幫忙初烤與剪肉",
    es: "El personal ayuda a asar y cortar", fr: "Le personnel aide à griller et couper", de: "Personal hilft beim Grillen & Schneiden",
    vi: "Nhân viên nướng sơ và cắt giúp", th: "พนักงานช่วยย่างและตัด", ru: "Персонал помогает жарить и резать", id: "Staf bantu panggang & potong",
  },
};
// 상세 화면에만 붙는 한 줄 설명 — "그래서 나한테 뭐가 좋은데?"를 답해 준다.
const GRILL_HINTS = {
  full: {
    ko: "말이 안 통해도 그냥 앉아 있으면 됩니다. 태울 걱정이 없어요.",
    en: "Just sit and eat — no language needed, and nothing gets burnt.",
    ja: "言葉が通じなくても座っているだけでOK。焦がす心配がありません。",
    zh: "语言不通也没关系，坐着等就好，不用担心烤焦。",
    zhTW: "語言不通也沒關係，坐著等就好，不用擔心烤焦。",
    es: "Solo siéntate y come: no hace falta hablar coreano y nada se quema.",
    fr: "Asseyez-vous et mangez : pas besoin de parler coréen, rien ne brûle.",
    de: "Einfach hinsetzen und essen — keine Sprachkenntnisse nötig, nichts brennt an.",
    vi: "Chỉ cần ngồi và ăn — không cần nói tiếng Hàn, thịt không bị cháy.",
    th: "แค่นั่งรอแล้วกินได้เลย ไม่ต้องพูดเกาหลี และไม่ต้องกลัวไหม้",
    ru: "Просто сидите и ешьте — язык не нужен, и ничего не подгорит.",
    id: "Cukup duduk dan makan — tidak perlu bahasa Korea, dan tidak ada yang gosong.",
  },
  assist: {
    ko: "직원이 초벌이나 가위질을 도와줍니다. 마무리만 직접 하면 돼요.",
    en: "Staff pre-grills or cuts the meat for you; you just finish it off.",
    ja: "スタッフが下焼きやカットを手伝ってくれます。仕上げだけ自分で。",
    zh: "店员会帮忙初烤或剪肉，您只需最后烤一下。",
    zhTW: "店員會幫忙初烤或剪肉，您只需最後烤一下。",
    es: "El personal asa un poco o corta la carne; tú solo terminas de asarla.",
    fr: "Le personnel pré-grille ou coupe la viande ; vous n'avez qu'à finir.",
    de: "Das Personal grillt vor oder schneidet das Fleisch; Sie grillen nur fertig.",
    vi: "Nhân viên nướng sơ hoặc cắt thịt giúp; bạn chỉ cần nướng nốt.",
    th: "พนักงานช่วยย่างตอนแรกหรือตัดเนื้อให้ คุณแค่ย่างต่อให้สุก",
    ru: "Персонал предварительно обжарит или нарежет мясо — вам останется дожарить.",
    id: "Staf memanggang awal atau memotong daging; Anda tinggal menyelesaikannya.",
  },
};
function grillLabel(kind, lang) { const d = GRILL_LABELS[kind]; return d ? (d[lang] || d.en) : null; }
function grillHint(kind, lang) { const d = GRILL_HINTS[kind]; return d ? (d[lang] || d.en) : null; }

// 메뉴 사진·가격은 저작권 때문에 직접 싣지 않고, 그 가게의 네이버 페이지로 안내한다
const MENU_NAVER_LABELS = {
  ko: "메뉴 사진·가격 네이버에서 보기",
  en: "See menu photos & prices on Naver",
  ja: "メニュー写真・価格をNAVERで見る",
  zh: "在Naver查看菜单照片和价格",
  zhTW: "在Naver查看菜單照片和價格",
  es: "Ver fotos y precios del menú en Naver",
  fr: "Voir photos et prix du menu sur Naver",
  de: "Menüfotos & Preise auf Naver ansehen",
  vi: "Xem ảnh & giá menu trên Naver",
  th: "ดูรูปเมนูและราคาบน Naver",
  ru: "Фото меню и цены на Naver",
  id: "Lihat foto & harga menu di Naver",
};
function menuNaverLabel(lang) { return MENU_NAVER_LABELS[lang] || MENU_NAVER_LABELS.en; }

// 네이버 플레이스 ID(naverPlaceId)가 있으면 검색 목록을 거치지 않고
// 그 가게의 메뉴 페이지로 "바로" 간다 (사용자 요청 2026-07-22).
// 없으면 기존처럼 네이버 지도 검색으로 폴백 — id는 예약 수집이 점진적으로 채운다.
function openNaverMenuPage(r) {
  if (r.naverPlaceId) {
    window.open(`https://m.place.naver.com/restaurant/${r.naverPlaceId}/menu`, "_blank");
  } else {
    openNaverMap(mapSearchQuery(r), "search");
  }
}

// 메뉴 하나하나의 실제 사진: 네이버 이미지 검색(가게명+메뉴명)으로 연결한다 (사용자 제안 2026-07-22).
// 사진을 퍼오는 게 아니라 링크만 하므로 저작권 문제가 없다.
const MENU_PHOTO_LABELS = {
  ko: "이 메뉴 사진 네이버에서 보기",
  en: "See photos of this dish on Naver",
  ja: "この料理の写真をNAVERで見る",
  zh: "在Naver查看这道菜的照片",
  zhTW: "在Naver查看這道菜的照片",
  es: "Ver fotos de este plato en Naver",
  fr: "Voir des photos de ce plat sur Naver",
  de: "Fotos dieses Gerichts auf Naver ansehen",
  vi: "Xem ảnh món này trên Naver",
  th: "ดูรูปเมนูนี้บน Naver",
  ru: "Фото этого блюда на Naver",
  id: "Lihat foto hidangan ini di Naver",
};
function menuPhotoLabel(lang) { return MENU_PHOTO_LABELS[lang] || MENU_PHOTO_LABELS.en; }
function naverImageSearchUrl(restaurantName, menuName) {
  return "https://search.naver.com/search.naver?where=image&query=" + encodeURIComponent(restaurantName + " " + menuName);
}

// 전통시장 결제·이용 안내 (한국인·외국인 모두에게 유용). 시장(category:"market")에만 표시.
const MARKET_GUIDE = {
  ko: { title: "시장 결제·이용 안내", tips: [
    "💵 소액·노점은 현금이 편해요 — 카드가 안 되는 가게도 있어요",
    "💳 카드·카카오페이 등 QR 결제가 되는 가게도 점점 늘고 있어요",
    "🎟️ 온누리상품권(모바일·카드형)으로 전통시장에서 할인 구매·결제 가능",
    "🏧 현금이 없으면 시장 입구나 주변 편의점 ATM을 이용하세요",
    "🪙 일부 시장은 현금을 엽전·토큰으로 바꿔 쓰기도 해요 (예: 통인시장 엽전도시락)",
    "🏦 지역화폐(부산 동백전·대전 온통대전 등)를 충전해 쓰면 시장에서 캐시백·할인을 받아요",
  ] },
  en: { title: "Paying at the market", tips: [
    "💵 Bring cash for small stalls — some vendors don't take cards",
    "💳 More shops now accept cards and QR pay (KakaoPay, etc.)",
    "🎟️ Onnuri gift certificates (app/card) give discounts at traditional markets",
    "🏧 No cash? Use ATMs at the market entrance or nearby convenience stores",
    "🪙 Some markets swap cash for tokens ('yeopjeon' coins) — e.g., Tongin Market's token lunchbox",
    "🏦 Regional currency cards/apps (e.g., Busan Dongbaekjeon) give cashback at local markets",
  ] },
  ja: { title: "市場での支払い案内", tips: [
    "💵 屋台や少額は現金が便利 — カード不可の店もあります",
    "💳 カードやQR決済(カカオペイ等)対応の店も増えています",
    "🎟️ オンヌリ商品券(アプリ・カード式)で伝統市場をお得に利用",
    "🏧 現金がなければ市場入口や近くのコンビニATMを利用",
    "🪙 現金を「葉銭」トークンに替えて使う市場もあります(例:通仁市場の葉銭弁当)",
    "🏦 地域通貨(釜山トンベクチョン等)をチャージすると市場でキャッシュバック・割引",
  ] },
  zh: { title: "市场支付·使用指南", tips: [
    "💵 小摊和小额建议用现金 — 有些摊位不收卡",
    "💳 越来越多店铺支持刷卡和二维码支付(KakaoPay等)",
    "🎟️ Onnuri商品券(App/卡)可在传统市场折扣消费",
    "🏧 没现金时可用市场入口或附近便利店的ATM",
    "🪙 有些市场把现金换成代币'叶钱'使用(如通仁市场的代币便当)",
    "🏦 地方货币(如釜山冬柏电子钱包)充值后在市场可享返现·折扣",
  ] },
  zhTW: { title: "市場支付·使用指南", tips: [
    "💵 小攤與小額建議用現金 — 有些攤位不收卡",
    "💳 越來越多店家支援刷卡與QR支付(KakaoPay等)",
    "🎟️ Onnuri商品券(App/卡)可在傳統市場折扣消費",
    "🏧 沒現金時可用市場入口或附近便利商店的ATM",
    "🪙 有些市場把現金換成代幣「葉錢」使用(如通仁市場的代幣便當)",
    "🏦 地方貨幣(如釜山冬柏電子錢包)儲值後在市場可享回饋·折扣",
  ] },
  es: { title: "Pagar en el mercado", tips: [
    "💵 Lleva efectivo para los puestos pequeños; algunos no aceptan tarjeta",
    "💳 Cada vez más tiendas aceptan tarjeta y pago QR (KakaoPay, etc.)",
    "🎟️ Los vales Onnuri (app/tarjeta) dan descuentos en mercados tradicionales",
    "🏧 ¿Sin efectivo? Usa cajeros en la entrada o tiendas cercanas",
    "🪙 Algunos mercados cambian efectivo por fichas ('yeopjeon') — p. ej., el mercado Tongin",
    "🏦 Monedas locales (p. ej., Dongbaekjeon de Busan) dan reembolso en los mercados",
  ] },
  fr: { title: "Payer au marché", tips: [
    "💵 Prévoyez du liquide pour les petits stands ; certains refusent la carte",
    "💳 De plus en plus de boutiques acceptent carte et paiement QR (KakaoPay…)",
    "🎟️ Les bons Onnuri (appli/carte) offrent des réductions dans les marchés",
    "🏧 Pas de liquide ? Distributeurs à l'entrée ou en supérette proche",
    "🪙 Certains marchés échangent l'argent contre des jetons ('yeopjeon') — ex. marché Tongin",
    "🏦 Les monnaies locales (ex. Dongbaekjeon de Busan) offrent du cashback sur les marchés",
  ] },
  de: { title: "Bezahlen auf dem Markt", tips: [
    "💵 Bargeld für kleine Stände mitnehmen – manche nehmen keine Karte",
    "💳 Immer mehr Läden akzeptieren Karte und QR-Zahlung (KakaoPay usw.)",
    "🎟️ Onnuri-Gutscheine (App/Karte) bieten Rabatte auf traditionellen Märkten",
    "🏧 Kein Bargeld? Geldautomaten am Eingang oder im nahen Kiosk",
    "🪙 Manche Märkte tauschen Bargeld gegen 'Yeopjeon'-Münzen (z. B. Tongin-Markt)",
    "🏦 Regionalwährungen (z. B. Busan Dongbaekjeon) geben Cashback auf Märkten",
  ] },
  vi: { title: "Thanh toán ở chợ", tips: [
    "💵 Mang tiền mặt cho quầy nhỏ — vài nơi không nhận thẻ",
    "💳 Ngày càng nhiều cửa hàng nhận thẻ và QR (KakaoPay…)",
    "🎟️ Phiếu Onnuri (app/thẻ) được giảm giá ở chợ truyền thống",
    "🏧 Hết tiền mặt? Dùng ATM ở cổng chợ hoặc cửa hàng tiện lợi gần đó",
    "🪙 Vài chợ đổi tiền mặt lấy xu token ('yeopjeon') — vd: chợ Tongin",
    "🏦 Tiền địa phương (vd: Dongbaekjeon Busan) nạp vào được hoàn tiền tại chợ",
  ] },
  th: { title: "การชำระเงินในตลาด", tips: [
    "💵 พกเงินสดสำหรับแผงเล็ก — บางร้านไม่รับบัตร",
    "💳 ร้านค้ารับบัตรและ QR (KakaoPay ฯลฯ) มากขึ้น",
    "🎟️ คูปอง Onnuri (แอป/บัตร) ลดราคาในตลาดดั้งเดิม",
    "🏧 ไม่มีเงินสด? ใช้ ATM ที่ทางเข้าตลาดหรือร้านสะดวกซื้อใกล้ๆ",
    "🪙 บางตลาดแลกเงินสดเป็นเหรียญโทเคน ('ยอบจอน') — เช่น ตลาดทงอิน",
    "🏦 เงินท้องถิ่น (เช่น Dongbaekjeon ปูซาน) เติมแล้วได้เงินคืนที่ตลาด",
  ] },
  ru: { title: "Оплата на рынке", tips: [
    "💵 Берите наличные для мелких лавок — карту принимают не везде",
    "💳 Всё больше лавок принимают карты и QR-оплату (KakaoPay и др.)",
    "🎟️ Сертификаты Onnuri (прил./карта) дают скидки на традиционных рынках",
    "🏧 Нет наличных? Банкоматы у входа или в ближайшем магазине",
    "🪙 На некоторых рынках наличные меняют на жетоны ('ёпчон') — напр., рынок Тонин",
    "🏦 Местные валюты (напр., Dongbaekjeon в Пусане) дают кэшбэк на рынках",
  ] },
  id: { title: "Pembayaran di pasar", tips: [
    "💵 Bawa uang tunai untuk kios kecil — sebagian tak menerima kartu",
    "💳 Makin banyak toko menerima kartu dan QR (KakaoPay, dll.)",
    "🎟️ Kupon Onnuri (app/kartu) memberi diskon di pasar tradisional",
    "🏧 Tak ada tunai? Pakai ATM di pintu masuk atau minimarket terdekat",
    "🪙 Beberapa pasar menukar tunai dengan token ('yeopjeon') — mis. Pasar Tongin",
    "🏦 Mata uang lokal (mis. Dongbaekjeon Busan) beri cashback di pasar",
  ] },
};
function marketGuide(lang) { return MARKET_GUIDE[lang] || MARKET_GUIDE.en; }

// 매운맛 강도 (spice: 1~3) — 외국인에게 생소하니 단계와 기준점을 함께 보여준다
const SPICE_LABELS = {
  ko: ["", "약간 매움", "매움", "아주 매움"],
  en: ["", "Mildly spicy", "Spicy", "Very spicy"],
  ja: ["", "ピリ辛", "辛い", "激辛"],
  zh: ["", "微辣", "中辣", "特辣"],
  zhTW: ["", "微辣", "中辣", "特辣"],
  es: ["", "Poco picante", "Picante", "Muy picante"],
  fr: ["", "Peu épicé", "Épicé", "Très épicé"],
  de: ["", "Leicht scharf", "Scharf", "Sehr scharf"],
  vi: ["", "Hơi cay", "Cay", "Rất cay"],
  th: ["", "เผ็ดน้อย", "เผ็ด", "เผ็ดมาก"],
  ru: ["", "Слегка остро", "Остро", "Очень остро"],
  id: ["", "Sedikit pedas", "Pedas", "Sangat pedas"],
};
const SPICE_HINTS = {
  ko: "기준: 🌶️ 순한 편 · 🌶️🌶️ 신라면 정도 · 🌶️🌶️🌶️ 불닭 수준",
  en: "Scale: 🌶️ mild kick · 🌶️🌶️ like Shin Ramyun · 🌶️🌶️🌶️ fire-noodle level",
  ja: "目安: 🌶️ 控えめ · 🌶️🌶️ 辛ラーメン程度 · 🌶️🌶️🌶️ プルダック級",
  zh: "参考: 🌶️ 微辣 · 🌶️🌶️ 辛拉面程度 · 🌶️🌶️🌶️ 火鸡面级别",
  zhTW: "參考: 🌶️ 微辣 · 🌶️🌶️ 辛拉麵程度 · 🌶️🌶️🌶️ 火雞麵級別",
  es: "Guía: 🌶️ suave · 🌶️🌶️ como Shin Ramyun · 🌶️🌶️🌶️ nivel fideos de fuego",
  fr: "Repère : 🌶️ léger · 🌶️🌶️ niveau Shin Ramyun · 🌶️🌶️🌶️ niveau nouilles de feu",
  de: "Skala: 🌶️ mild · 🌶️🌶️ wie Shin Ramyun · 🌶️🌶️🌶️ Feuernudel-Level",
  vi: "Thang: 🌶️ cay nhẹ · 🌶️🌶️ cỡ mì Shin · 🌶️🌶️🌶️ cỡ mì Buldak",
  th: "ระดับ: 🌶️ เผ็ดน้อย · 🌶️🌶️ ประมาณชินราเมียน · 🌶️🌶️🌶️ ระดับมาม่าเผ็ดไฟ",
  ru: "Шкала: 🌶️ слегка · 🌶️🌶️ как Shin Ramyun · 🌶️🌶️🌶️ уровень огненной лапши",
  id: "Skala: 🌶️ ringan · 🌶️🌶️ setara Shin Ramyun · 🌶️🌶️🌶️ level mi Buldak",
};
function spiceLabel(level, lang) {
  const tbl = SPICE_LABELS[lang] || SPICE_LABELS.en;
  return tbl[level] || SPICE_LABELS.en[level] || "";
}
function spiceHint(lang) { return SPICE_HINTS[lang] || SPICE_HINTS.en; }

// "더 보기 / 접기" — 긴 글은 기본으로 접어두고 필요한 사람만 펼쳐 보게 (12개 언어)
const MORE_LABELS = {
  ko: "더 보기", en: "Read more", ja: "もっと見る", zh: "查看更多", zhTW: "查看更多",
  es: "Ver más", fr: "Voir plus", de: "Mehr anzeigen",
  vi: "Xem thêm", th: "ดูเพิ่มเติม", ru: "Показать ещё", id: "Selengkapnya",
};
const LESS_LABELS = {
  ko: "접기", en: "Show less", ja: "閉じる", zh: "收起", zhTW: "收起",
  es: "Ver menos", fr: "Voir moins", de: "Weniger",
  vi: "Thu gọn", th: "ย่อ", ru: "Свернуть", id: "Ciutkan",
};
function moreLabel(lang) { return MORE_LABELS[lang] || MORE_LABELS.en; }
function lessLabel(lang) { return LESS_LABELS[lang] || LESS_LABELS.en; }

// 🏅 식당 인증 배지 (미쉐린·블루리본·백년가게·국가등록문화재). seed의 awards: ["michelin_bib", ...] 배열로 지정.
// 인증은 해마다 바뀔 수 있어 '확실히 검증된 곳만' 표기 (정확도 우선).
const AWARD_DEFS = {
  michelin_star: { emoji: "⭐", bg: "#C0392B", ko: "미쉐린 스타", en: "Michelin Star", ja: "ミシュラン星", zh: "米其林星级", zhTW: "米其林星級", es: "Estrella Michelin", fr: "Étoile Michelin", de: "Michelin-Stern", vi: "Sao Michelin", th: "ดาวมิชลิน", ru: "Звезда Michelin", id: "Bintang Michelin" },
  michelin_bib: { emoji: "🍽️", bg: "#C0392B", ko: "미쉐린 빕구르망", en: "Michelin Bib Gourmand", ja: "ミシュラン ビブグルマン", zh: "米其林必比登", zhTW: "米其林必比登", es: "Bib Gourmand Michelin", fr: "Bib Gourmand Michelin", de: "Michelin Bib Gourmand", vi: "Bib Gourmand Michelin", th: "บิบ กูร์มองด์", ru: "Bib Gourmand", id: "Bib Gourmand" },
  bluribbon: { emoji: "🎗️", bg: "#2E5FBF", ko: "블루리본", en: "Blue Ribbon", ja: "ブルーリボン", zh: "蓝丝带", zhTW: "藍絲帶", es: "Blue Ribbon", fr: "Blue Ribbon", de: "Blue Ribbon", vi: "Blue Ribbon", th: "บลูริบบอน", ru: "Blue Ribbon", id: "Blue Ribbon" },
  baengnyeon: { emoji: "🏅", bg: "#B8860B", ko: "백년가게", en: "Centennial Store (gov't-certified)", ja: "百年の店(政府認定)", zh: "百年老店(政府认证)", zhTW: "百年老店(政府認證)", es: "Tienda centenaria (oficial)", fr: "Boutique centenaire (officiel)", de: "Hundertjähriger Laden", vi: "Cửa hàng trăm năm (chứng nhận)", th: "ร้านร้อยปี (รับรองรัฐ)", ru: "Столетний магазин (гос.)", id: "Toko Seabad (resmi)" },
  // 💰 착한가격업소(행정안전부) — 지자체가 **가격을 검증**한 유일한 공공 인증. 값 정확도에
  //    여러 번 데인 이 앱에는 급이 다른 신호다. fetch-public-badges.mjs가 명단과 대조해 붙인다.
  goodprice: { emoji: "💰", bg: "#1E7A46", ko: "착한가격업소 (정부 인증)", en: "Fair Price Shop (gov't-certified)", ja: "良心価格店(政府認定)", zh: "良心价格店(政府认证)", zhTW: "良心價格店(政府認證)", es: "Precio justo (oficial)", fr: "Prix honnête (officiel)", de: "Fairer-Preis-Laden (amtlich)", vi: "Quán giá tốt (chứng nhận)", th: "ร้านราคาย่อมเยา (รับรองรัฐ)", ru: "Честные цены (гос.)", id: "Harga Wajar (resmi)" },
  // 🎬 넷플릭스 음식 다큐 출연 (삼겹살 랩소디 / 맛의 나라 시리즈 / 미친맛집 등).
  //    ⚠️ 등급(레드·그린·블랙)과는 별개인 '표시용' 배지다. 외국인 관광객이 이미 본 프로그램일 확률이
  //    높아 설득력이 크지만, 넷플릭스는 공개 검색 API가 없어 **손으로 확인한 곳만** 붙인다.
  //    확인 방법과 지금까지 훑은 결과는 docs/HANDOFF.md §6-5 참고.
  netflix: { emoji: "🎬", bg: "#8B1A1A", ko: "넷플릭스 음식 다큐 출연", en: "Featured on a Netflix food doc", ja: "Netflix グルメドキュメンタリー出演", zh: "Netflix 美食纪录片登场", zhTW: "Netflix 美食紀錄片登場", es: "En un documental gastronómico de Netflix", fr: "Vu dans un documentaire culinaire Netflix", de: "In einer Netflix-Food-Doku", vi: "Xuất hiện trên phim tài liệu ẩm thực Netflix", th: "ออกสารคดีอาหารทาง Netflix", ru: "В кулинарном документальном фильме Netflix", id: "Tampil di dokumenter kuliner Netflix" },
  heritage: { emoji: "🏛️", bg: "#6B5B4B", ko: "국가등록문화재", en: "Nat'l Registered Heritage", ja: "国家登録文化財", zh: "国家登录文化遗产", zhTW: "國家登錄文化遺產", es: "Patrimonio nacional", fr: "Patrimoine national", de: "Nationales Kulturerbe", vi: "Di sản quốc gia", th: "มรดกชาติ", ru: "Национальное наследие", id: "Warisan Nasional" },
};
// 🎖️ 지자체 선정 맛집 (2026-08-04) — 시·도가 직접 선정·발표하는 명단(광주맛집·경기 으뜸맛집…).
//    fetch-public-badges.mjs가 muni_<지역> 키로 붙인다. 소스(지역)마다 키는 다르지만
//    화면 표기는 **"지자체 선정" 하나로 묶는다**(사용자 지시) — 접두어로 알아보므로
//    새 지자체 소스를 보태도 여기는 손댈 것이 없다. TOP_AWARDS가 아니라서
//    카드에는 안 뜨고 상세의 언급 수 구역에만 붙는다(배지 두 급 결정과 같은 자리).
const MUNI_AWARD_DEF = { emoji: "🎖️", bg: "#4A5FA5", ko: "지자체 선정 맛집", en: "City-Selected (official)", ja: "自治体選定の店(公式)", zh: "地方政府评选(官方)", zhTW: "地方政府評選(官方)", es: "Selección municipal (oficial)", fr: "Sélection municipale (officiel)", de: "Städtische Auswahl (amtlich)", vi: "Do chính quyền bình chọn", th: "คัดเลือกโดยเทศบาล (ทางการ)", ru: "Выбор администрации (офиц.)", id: "Pilihan Pemkot (resmi)" };
const awardDef = (key) => AWARD_DEFS[key] || (String(key).startsWith("muni_") ? MUNI_AWARD_DEF : null);
function awardLabel(key, lang) { const d = awardDef(key); return d ? (d[lang] || d.en) : key; }

// 🏅 배지 두 급 (2026-08-03 사용자 결정: "썸네일엔 대표 배지만 — 미쉐린·블루리본·백년 세 가지 정도.
//    나머지는 상세 페이지 자리 많으니 거기에, 설명은 언급 수 쪽에").
//    카드와 상세 상단(사진 아래)에는 TOP만, 나머지(착한가격·넷플릭스·문화재·지자체 선정…)는
//    상세의 언급 수 구역에 붙는다 — 배지 종류가 늘어도 카드는 안 붐빈다.
// ⚠️ **순서가 뜻을 가진다** (2026-08-04). 좁은 카드의 등급 옆 자리는 한 개만 들어가므로
//    여기 적힌 차례대로 앞선 것이 그 자리를 쓴다. seed의 awards 적힌 순서는 제각각이라
//    그대로 쓰면 어떤 배지가 뜰지 들쭉날쭉해진다 — 이 목록 순서로 다시 세운다.
const TOP_AWARDS_ORDER = ["michelin_star", "michelin_bib", "bluribbon", "baengnyeon"];
// 🏷️ **좁은 카드용 짧은 이름** (2026-08-04). 등급 옆 자리는 한 줄뿐이라 정식 이름은 잘린다 —
//    "Centennial Store (gov't-certified)"가 "Centennial Sto…"가 되면 무슨 배지인지 못 읽는다
//    (백년가게가 94곳 중 73곳이라 이게 가장 흔한 꼴이다). 상세 화면은 자리가 넉넉해 정식 이름 그대로.
//    ⚠️ 인증 이름은 발행처가 정한 고유명이라 **줄이되 바꾸지는 않는다**(빕구르망 → Bib Gourmand ○,
//       "미쉐린 추천" 같은 임의 표현 ✗). 안 적힌 언어는 영어로 대신한다.
//    ℹ️ 라틴 문자 언어(es·fr·de·id)에서 미쉐린·블루리본은 **영어와 같은 글자**가 맞다 —
//       고유명을 옮기지 않는 것이 위 규칙이다. 그래도 **비워 두지 않고 그대로 적어 둔다**:
//       비워 두면 "빠뜨린 것"과 "일부러 같게 둔 것"을 나중에 구분할 수 없다.
//       백년가게만 고유명이 아니라 설명이라 언어마다 옮긴다(AWARD_DEFS와 같은 말을 줄여 쓴다).
const AWARD_SHORT = {
  michelin_star: { ko: "미쉐린 스타", en: "Michelin Star", ja: "ミシュラン星", zh: "米其林星级", zhTW: "米其林星級",
    es: "Estrella Michelin", fr: "Étoile Michelin", de: "Michelin-Stern", vi: "Sao Michelin", th: "ดาวมิชลิน", ru: "Звезда Michelin", id: "Bintang Michelin" },
  michelin_bib: { ko: "빕구르망", en: "Bib Gourmand", ja: "ビブグルマン", zh: "必比登", zhTW: "必比登",
    es: "Bib Gourmand", fr: "Bib Gourmand", de: "Bib Gourmand", vi: "Bib Gourmand", th: "บิบ กูร์มองด์", ru: "Bib Gourmand", id: "Bib Gourmand" },
  bluribbon: { ko: "블루리본", en: "Blue Ribbon", ja: "ブルーリボン", zh: "蓝丝带", zhTW: "藍絲帶",
    es: "Blue Ribbon", fr: "Blue Ribbon", de: "Blue Ribbon", vi: "Blue Ribbon", th: "บลูริบบอน", ru: "Blue Ribbon", id: "Blue Ribbon" },
  baengnyeon: { ko: "백년가게", en: "100-Year Shop", ja: "百年の店", zh: "百年老店", zhTW: "百年老店",
    es: "Tienda centenaria", fr: "Boutique centenaire", de: "Hundertjähriger Laden", vi: "Cửa hàng trăm năm", th: "ร้านร้อยปี", ru: "Столетний магазин", id: "Toko Seabad" },
};
function awardShortLabel(key, lang) {
  const s = AWARD_SHORT[key];
  return s ? (s[lang] || s.en) : awardLabel(key, lang);
}
const TOP_AWARDS = new Set(TOP_AWARDS_ORDER);
const topAwards = (awards) =>
  (awards || []).filter((k) => TOP_AWARDS.has(k))
    .sort((a, b) => TOP_AWARDS_ORDER.indexOf(a) - TOP_AWARDS_ORDER.indexOf(b));
const subAwards = (awards) => (awards || []).filter((k) => !TOP_AWARDS.has(k));

// ✈️ 공항 도착 가이드 — 헤더의 ✈️ 버튼으로 여는 전체화면 안내.
// 버튼·제목 라벨은 12개 언어, 상세 내용은 한/영/일/중 작성 + 영어 폴백(앱의 긴 내용 처리 방식과 동일).
// ✈️ 버튼에 붙는 짧은 라벨.
// ⚠️ **한 단어로 짧게 유지할 것** (2026-07-26). 헤더 한 줄에 로고·이 버튼·ℹ️·🌙·🌐가 같이 들어가는데,
//    라벨이 길어지면 줄이 갈라져 로고만 위에 남고 버튼이 아래로 내려간다(사용자가 지적한 화면).
//    "가이드"라는 뜻은 ✈️ 아이콘이 이미 전하므로 '도착'만 적으면 충분하다.
//    화면 안 제목(ARRIVAL_GUIDE의 title)은 길게 써도 된다 — 거기는 자리가 넉넉하다.
const ARRIVAL_LABELS = {
  ko: "도착 안내", en: "Arrival", ja: "到着ガイド", zh: "到达指南", zhTW: "抵達指南",
  es: "Llegada", fr: "Arrivée", de: "Ankunft",
  vi: "Vừa đến?", th: "มาถึง", ru: "Прилёт", id: "Tiba",
};
function arrivalLabel(lang) { return ARRIVAL_LABELS[lang] || ARRIVAL_LABELS.en; }

// 섹션마다 붙는 유튜브 설명 영상 링크 라벨 (12개 언어). 실제 링크는 각 섹션의 videoQuery로
// 유튜브 검색 결과 페이지를 열어, 특정 영상이 삭제돼도 항상 관련 최신 영상이 나오게 한다.
const VIDEO_LABELS = {
  ko: "공식 안내 (영어 지원)", en: "Official guides", ja: "公式ガイド", zh: "官方指南", zhTW: "官方指南",
  es: "Guías oficiales", fr: "Guides officiels", de: "Offizielle Infos",
  vi: "Hướng dẫn chính thức", th: "คู่มือทางการ", ru: "Официальные гиды", id: "Panduan resmi",
};
function videoLabel(lang) { return VIDEO_LABELS[lang] || VIDEO_LABELS.en; }
function youtubeSearchUrl(query) { return "https://www.youtube.com/results?search_query=" + encodeURIComponent(query); }

// 🏛️ **공식 안내 카드** (2026-08-03 사용자 지시 4차 — "공식 페이지/공식 채널의 영어 콘텐츠를 1:1로").
//   1차: 채널 통째 링크(한국어 뭉텅이) → 2차: 좁힌 검색(잡동사니) → 3차: 크리에이터 영상
//   직접 링크 → 전부 퇴짜. **공식 기관이 외국인용으로 운영하는 영어 콘텐츠만** 건다:
//   · 한국관광공사 VisitKorea 영문 안내(교통카드·환전·앱) — 영어 외 8개 언어도 지원
//   · 인천공항 공식 영문 페이지(공항버스·택시) · AREX 운영사 공식 영문 사이트(예매·안내)
//   · KT 로밍 공식 영문(유심) · 네이버 파파고 공식(영어 화면)
//   ⚠️ 공식 링크가 바뀌면 **우리가 갱신한다**(사용자 지시 — 검색으로 때우지 않는다).
//      scripts/check-guide-links.mjs 가 링크 생존을 점검하고, 매달 Actions가 돌린다.
//      링크 확인일: 2026-08-03 (검색 결과 목록으로 존재 확인).
const GUIDE_OFFICIAL_LINKS = [
  // 0 공항 → 시내
  [
    // ⚠️ AREX 운영사 예매 사이트(airportrailroad.com)는 Actions 실측에서 접속이 안 됐다
    //    (2026-08-03 fetch failed) → 같은 실측에서 200이 확인된 인천공항 공식 페이지로 교체.
    { icon: "🚆", url: "https://www.airport.kr/ap_en/1499/subview.do", // 인천공항 공식 영문 — 대중교통(공항철도)
      label: { ko: "공항철도 안내 (공항 공식)", en: "Airport railroad (official)", ja: "空港鉄道案内(公式)", zh: "机场铁路指南(官方)", zhTW: "機場鐵路指南(官方)" } },
    { icon: "🚌", url: "https://www.airport.kr/ap_en/1504/subview.do", // 인천공항 공식 영문 — 버스 노선 찾기
      label: { ko: "공항버스 찾기 (공항 공식)", en: "Airport bus search (official)", ja: "空港バス検索(公式)", zh: "机场大巴查询(官方)", zhTW: "機場巴士查詢(官方)" } },
    { icon: "🚕", url: "https://www.airport.kr/ap_en/1515/subview.do", // 인천공항 공식 영문 — 택시 안내
      label: { ko: "택시 안내 (공항 공식)", en: "Taxi guide (official)", ja: "タクシー案内(公式)", zh: "出租车指南(官方)", zhTW: "計程車指南(官方)" } },
    // 🚉 서울역 환승 안내 — **AREX 공식 채널 영상** (2026-08-03 사용자 제공 캡처·링크).
    //    같은 영상이 언어판 3개로 올라와 있어 **보는 언어에 맞는 판**을 연다:
    //    ja=乗り換えガイド(UX9bpU0m2cU) · zh/zhTW=换乘指南(wDA2IHyc3iQ, 사용자 제공) ·
    //    그 외=Transfer Guide 영어판(6LaMrRYxmfA). 셋 다 공항철도[AREX] 공식 채널이다.
    { icon: "🚉", urls: { en: "https://www.youtube.com/watch?v=6LaMrRYxmfA", ja: "https://www.youtube.com/watch?v=UX9bpU0m2cU", zh: "https://www.youtube.com/watch?v=wDA2IHyc3iQ", zhTW: "https://www.youtube.com/watch?v=wDA2IHyc3iQ" },
      label: { ko: "서울역 환승 영상 (AREX 공식)", en: "Seoul Stn. transfer (AREX video)", ja: "ソウル駅乗り換え(AREX公式動画)", zh: "首尔站换乘(AREX官方视频)", zhTW: "首爾站轉乘(AREX官方影片)" } },
  ],
  // 1 인터넷 (유심·eSIM·와이파이)
  [
    { icon: "📱", url: "https://roaming.kt.com/m/rental/eng/product/presim.asp", // KT 로밍 공식 영문 — 선불 유심
      label: { ko: "유심 안내 (KT 공식)", en: "Prepaid SIM (KT official)", ja: "プリペイドSIM(KT公式)", zh: "预付SIM卡(KT官方)", zhTW: "預付SIM卡(KT官方)" } },
  ],
  // 2 교통카드 (T-money)
  [
    { icon: "💳", url: "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=140663", // 한국관광공사 영문 — 교통카드 총정리
      label: { ko: "교통카드 안내 (관광공사)", en: "Transportation cards (KTO official)", ja: "交通カード案内(観光公社)", zh: "交通卡指南(官方)", zhTW: "交通卡指南(官方)" } },
    // 💰 충전법 영상 — **사용자가 직접 보고 고른 영상** (2026-08-03 링크 제공).
    //    이 작업 환경은 유튜브 접근이 막혀 제목·채널을 기계로 확인하지 못했다 —
    //    사용자 확인이 근거다. 링크 생존은 매달 Actions가 점검한다.
    { icon: "💰", url: "https://www.youtube.com/watch?v=UV2KBdk9PpI",
      label: { ko: "충전하는 법 (영상)", en: "How to top up (video)", ja: "チャージ方法(動画)", zh: "怎么充值(视频)", zhTW: "怎麼儲值(影片)" } },
    { icon: "💳", url: "https://english.seoul.go.kr/seoul-implements-open-loop-payments-for-international-tourists/", // 서울시 영문 공식 — 해외카드 발권기
      label: { ko: "해외카드 승차권 안내 (서울시 공식)", en: "Foreign-card tickets (Seoul official)", ja: "海外カード乗車券案内(ソウル市公式)", zh: "海外卡车票指南(首尔市官方)", zhTW: "海外卡車票指南(首爾市官方)" } },
  ],
  // 3 지하철·버스
  [
    { icon: "🚇", url: "https://english.visitseoul.net/transportation", // 서울관광재단 공식 영문 — 교통 총정리
      label: { ko: "서울 교통 안내 (공식)", en: "Seoul transport (official)", ja: "ソウル交通案内(公式)", zh: "首尔交通指南(官方)", zhTW: "首爾交通指南(官方)" } },
    // 🧳 지하철역 짐 보관·배송 '또타러기지' (2026-09-10 사용자 제안).
    //   캐리어를 끌고 다니는 게 방한객의 가장 큰 불편이고, **역↔인천공항 당일배송**은
    //   떠나는 날 일정에 특히 크다. 서울교통공사가 하는 것이라 공식 페이지가 근거다.
    //   ⚠️ **요금·보관 시간·운영 역은 여기에 적지 않는다.** 한강 수영장 요금·개장일을
    //      적지 않고 공식 사이트로 보낸 것과 같은 이유다(CLAUDE.md, 사용자 지시
    //      2026-07-26) — 바뀌는 순간 우리가 틀린 정보를 파는 앱이 된다. 손님이 그 값을
    //      믿고 갔다가 헛걸음하면 잃는 신뢰가 훨씬 크다. **변하지 않는 것만 적고,
    //      변하는 것은 링크 너머에 둔다.**
    { icon: "🧳", url: "http://www.seoulmetro.co.kr/kr/page.do?menuIdx=895", // 서울교통공사 공식 — 또타러기지
      label: { ko: "지하철역 짐 보관·배송 (공식)", en: "Subway luggage storage & delivery (official)", ja: "地下鉄駅の荷物預かり・配送(公式)", zh: "地铁站行李寄存·配送(官方)", zhTW: "地鐵站行李寄放·配送(官方)" } },
    // 🗺️ **어느 역에 있는지는 지도에게 물어본다** (2026-09-10 사용자 판단: "카카오맵 있으면
    //    길찾기까지만"). 운영 역 목록을 우리가 들고 있으면 역이 늘거나 빠질 때마다 낡는다 —
    //    곳수를 손으로 적었다가 137배 틀렸던 것과 같은 함정이다. 카카오맵 검색을 열어 주면
    //    **지금 있는 지점이 지도에 그대로 뜨고 길찾기까지 이어진다.** 우리가 셀 일이 없다.
    { icon: "🗺️", url: "https://map.kakao.com/?q=" + encodeURIComponent("또타러기지"), // 지점 위치 + 길찾기
      label: { ko: "가까운 보관소 찾기·길찾기 (카카오맵)", en: "Find nearest locker & directions (KakaoMap)", ja: "近くの預かり所・道案内(カカオマップ)", zh: "查找最近寄存点·路线(KakaoMap)", zhTW: "尋找最近寄放處·路線(KakaoMap)" } },
  ],
  // 4 택시 (2026-08-21 신설)
  [
    { icon: "🚕", url: "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=197907", // 한국관광공사 영문 — 호출 앱 총정리(카카오T·k.ride 등)
      label: { ko: "택시 앱 안내 (관광공사)", en: "Ride-hailing apps (KTO official)", ja: "タクシーアプリ案内(観光公社)", zh: "打车App指南(官方)", zhTW: "叫車App指南(官方)" } },
    { icon: "🚕", url: "https://www.kakaomobility.com", // 카카오T 운영사(카카오모빌리티) 공식 — 필수 앱 묶음에서 이동
      label: { ko: "카카오T (공식)", en: "Kakao T (official)", ja: "Kakao T(公式)", zh: "Kakao T(官方)", zhTW: "Kakao T(官方)" } },
    { icon: "🚘", url: "https://www.uber.com/kr/en/", // 우버 코리아 공식 영문
      label: { ko: "우버 코리아 (공식)", en: "Uber Korea (official)", ja: "Uber Korea(公式)", zh: "Uber韩国(官方)", zhTW: "Uber韓國(官方)" } },
  ],
  // 5 돈 (환전·카드·ATM)
  [
    { icon: "💱", url: "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=195350", // 한국관광공사 영문 — 환전·공항 은행
      label: { ko: "환전·은행 안내 (관광공사)", en: "Currency exchange (KTO official)", ja: "両替・銀行案内(観光公社)", zh: "换钱·银行指南(官方)", zhTW: "換錢·銀行指南(官方)" } },
  ],
  // 6 식당 예약·웨이팅 (2026-08-21 신설)
  [
    { icon: "📞", url: "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=205615", // 한국관광공사 영문 — 캐치테이블 글로벌 소개
      label: { ko: "예약 앱 안내 (관광공사)", en: "CatchTable Global (KTO official)", ja: "予約アプリ案内(観光公社)", zh: "预订App指南(官方)", zhTW: "預訂App指南(官方)" } },
  ],
  // 7 배달 음식 (2026-08-21 신설) — ⚠️ 이 배열은 **섹션 순서와 번호로 짝지어진다.**
  //    섹션을 끼우면 여기도 같은 자리에 끼워야 한다. 오늘 그걸 안 해서
  //    필수 앱 카드가 지하철 섹션에 붙어 보였다 (사용자가 화면으로 짚음).
  [
    { icon: "🛺", url: "https://www.shuttledelivery.co.kr", // Shuttle(외국인용 배달) 공식 — 영어 화면
      label: { ko: "Shuttle 배달 (공식)", en: "Shuttle delivery (official)", ja: "Shuttle配達(公式)", zh: "Shuttle外卖(官方)", zhTW: "Shuttle外送(官方)" } },
    { icon: "📖", url: "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=226767", // 한국관광공사 영문 — Shuttle 소개
      label: { ko: "외국인 배달 안내 (관광공사)", en: "Delivery for foreigners (KTO)", ja: "外国人向け出前案内(観光公社)", zh: "外国人外卖指南(官方)", zhTW: "外國人外送指南(官方)" } },
    { icon: "🛵", url: "https://www.coupangeats.com", // 쿠팡이츠 공식
      label: { ko: "쿠팡이츠 (공식)", en: "Coupang Eats (official)", ja: "Coupang Eats(公式)", zh: "Coupang Eats(官方)", zhTW: "Coupang Eats(官方)" } },
  ],
  // 8 필수 앱 — **앱마다 공식 페이지 카드** (2026-08-03 사용자 요청 "필수 어플도 전부 링크").
  //    앱스토어/플레이스토어 링크는 기기마다 갈라져서, 둘 다로 이어지는 공식 페이지를 건다.
  [
    { icon: "🗺️", url: "https://map.naver.com", // 네이버 지도 공식 (영어 화면 지원)
      label: { ko: "네이버 지도 (공식)", en: "Naver Map (official)", ja: "NAVERマップ(公式)", zh: "Naver地图(官方)", zhTW: "Naver地圖(官方)" } },
    { icon: "🈯", url: "https://papago.naver.com", // 네이버 파파고 공식 — 영어 화면 지원
      label: { ko: "파파고 (네이버 공식)", en: "Papago (Naver official)", ja: "Papago(NAVER公式)", zh: "Papago(Naver官方)", zhTW: "Papago(Naver官方)" } },
    { icon: "📖", url: "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=198570", // 한국관광공사 영문 — 여행 필수 앱 총정리
      label: { ko: "필수 앱 안내 (관광공사)", en: "Helpful apps (KTO official)", ja: "便利アプリ案内(観光公社)", zh: "实用App指南(官方)", zhTW: "實用App指南(官方)" } },
  ],
];
// 카드 라벨·링크를 보는 언어로 고른다. 없으면 영어.
// urls(언어판이 여럿인 영상)가 있으면 그 언어판을, 아니면 url 하나를 그대로 쓴다.
function guideTopicText(t, lang) {
  return {
    label: t.label[lang] || t.label.en,
    url: t.urls ? (t.urls[lang] || t.urls.en) : t.url,
  };
}

// 가격 기준 시점 안내 — 요금·가격이 바뀌어도 오해가 없도록 (2026-07-22 점검 반영)
const PRICE_NOTE_LABELS = {
  ko: "※ 요금·가격은 2026년 기준이며 달라질 수 있어요",
  en: "※ Fares and prices are as of 2026 and may change",
  ja: "※ 料金・価格は2026年基準で、変わることがあります",
  zh: "※ 费用与价格以2026年为准，可能有变动",
  zhTW: "※ 費用與價格以2026年為準，可能有變動",
  es: "※ Tarifas y precios a 2026; pueden cambiar",
  fr: "※ Tarifs et prix de 2026, susceptibles de changer",
  de: "※ Preise Stand 2026, Änderungen möglich",
  vi: "※ Giá cả tính đến năm 2026, có thể thay đổi",
  th: "※ ราคา ณ ปี 2026 อาจเปลี่ยนแปลงได้",
  ru: "※ Цены на 2026 год, могут меняться",
  id: "※ Harga per 2026, dapat berubah",
};
function priceNote(lang) { return PRICE_NOTE_LABELS[lang] || PRICE_NOTE_LABELS.en; }

// 🛵 배달 앱 안내(사용자 요청 2026-07-22): 한국은 배달 문화가 유명하므로,
// 외국인이 가입하기 쉬운 배달 앱을 '필수 앱' 섹션 끝에 덧붙인다 (12개 언어).
const DELIVERY_TIPS = {
  ko: [
    "🛵 쿠팡이츠(Coupang Eats) — 한국은 배달 천국! 영어 화면을 지원하고 전화번호 인증만으로 가입이 쉬워 외국인에게 가장 무난한 배달 앱이에요",
    "🛵 Shuttle — 외국인을 위해 만든 배달 앱. 영어 화면과 해외 카드 결제를 지원해요(서울 등 일부 지역)",
  ],
  en: [
    "🛵 Coupang Eats — Korea is delivery heaven! An English interface and simple phone-number sign-up make it the easiest delivery app for visitors",
    "🛵 Shuttle — a delivery app built for foreigners: English interface and foreign cards accepted (Seoul and some areas)",
  ],
  ja: [
    "🛵 クーパンイーツ(Coupang Eats) — 韓国はデリバリー天国!英語表示対応で、電話番号認証だけで登録できる外国人向けに一番使いやすい配達アプリ",
    "🛵 Shuttle — 外国人向けの配達アプリ。英語表示と海外カード決済に対応(ソウルなど一部地域)",
  ],
  zh: [
    "🛵 Coupang Eats — 韩国是外卖天堂!支持英文界面，只需手机号验证即可注册，对外国人最友好",
    "🛵 Shuttle — 专为外国人打造的外卖App：英文界面，支持境外银行卡(首尔等部分地区)",
  ],
  zhTW: [
    "🛵 Coupang Eats — 韓國是外送天堂!支援英文介面，只需手機號驗證即可註冊，對外國人最友好",
    "🛵 Shuttle — 專為外國人打造的外送App：英文介面，支援境外信用卡(首爾等部分地區)",
  ],
  es: [
    "🛵 Coupang Eats — ¡Corea es el paraíso del delivery! Interfaz en inglés y registro sencillo con número de teléfono",
    "🛵 Shuttle — app de delivery para extranjeros: interfaz en inglés y tarjetas extranjeras (Seúl y algunas zonas)",
  ],
  fr: [
    "🛵 Coupang Eats — la Corée est le paradis de la livraison ! Interface en anglais et inscription simple par numéro de téléphone",
    "🛵 Shuttle — appli de livraison pensée pour les étrangers : interface en anglais, cartes étrangères acceptées (Séoul et certaines zones)",
  ],
  de: [
    "🛵 Coupang Eats — Korea ist ein Liefer-Paradies! Englische Oberfläche und einfache Anmeldung per Telefonnummer",
    "🛵 Shuttle — Liefer-App für Ausländer: englische Oberfläche, ausländische Karten akzeptiert (Seoul und einige Gebiete)",
  ],
  vi: [
    "🛵 Coupang Eats — Hàn Quốc là thiên đường giao đồ ăn! Giao diện tiếng Anh, đăng ký dễ bằng số điện thoại",
    "🛵 Shuttle — app giao đồ ăn cho người nước ngoài: tiếng Anh, nhận thẻ quốc tế (Seoul và một số khu vực)",
  ],
  th: [
    "🛵 Coupang Eats — เกาหลีคือสวรรค์แห่งเดลิเวอรี! มีภาษาอังกฤษ สมัครง่ายด้วยเบอร์โทร",
    "🛵 Shuttle — แอปส่งอาหารสำหรับชาวต่างชาติ: ภาษาอังกฤษ รับบัตรต่างประเทศ (โซลและบางพื้นที่)",
  ],
  ru: [
    "🛵 Coupang Eats — Корея — рай доставки! Английский интерфейс и простая регистрация по номеру телефона",
    "🛵 Shuttle — приложение доставки для иностранцев: английский интерфейс, зарубежные карты (Сеул и некоторые районы)",
  ],
  id: [
    "🛵 Coupang Eats — Korea surganya delivery! Antarmuka Inggris, daftar mudah dengan nomor HP",
    "🛵 Shuttle — aplikasi antar makanan untuk orang asing: bahasa Inggris, kartu luar negeri diterima (Seoul dan beberapa area)",
  ],
};
function deliveryTips(lang) { return DELIVERY_TIPS[lang] || DELIVERY_TIPS.en; }

// 각 섹션: 큰 이모지(icon) + 제목(title) + 한 줄 요약(summary)은 항상 보이고,
// 자세한 내용(details)·설명 영상(videoQuery)은 눌렀을 때만 펼쳐진다 — 글이 길어 생기는 피로감을 줄임.
const ARRIVAL_GUIDE = {
  ko: {
    title: "공항 도착 가이드",
    intro: "한국에 막 도착했나요? 공항에서 바로 필요한 것만 모았어요. 각 항목을 누르면 자세한 내용과 설명 영상이 열려요.",
    sections: [
      { icon: "🚆", title: "공항에서 시내로", summary: "공항철도(AREX)가 가장 쉽고 저렴해요", videoQuery: "인천공항 공항철도 서울역 가는법", details: [
        "인천공항 → 서울역: 공항철도(AREX) 일반열차 약 60분(₩4,150), 직통열차 약 45분(₩11,000)",
        "표지판의 기차 그림과 파란 화살표를 따라 지하 1층 교통센터로 내려가면 돼요",
        "일반열차는 지하철처럼 중간역에 서고 환승 가능, 직통열차는 서울역까지 논스톱",
        "짐이 많거나 밤늦게 도착하면 공항 리무진 버스나 택시(카카오 T)도 편해요",
      ] },
      { icon: "📱", title: "인터넷 (유심·eSIM·와이파이)", summary: "공항에서 유심이나 eSIM을 바로 개통", videoQuery: "한국 여행 유심 eSIM 추천 개통", details: [
        "공항 도착층 통신사 부스(SKT·KT·LG U+)에서 여행용 유심(SIM) 구입·개통 — 여권 필요",
        "최신 폰이면 eSIM을 도착 전 온라인으로 미리 사두면 줄 안 서서 편해요",
        "요금은 기간·데이터량에 따라 달라요(예: 5일 무제한). 부스에서 비교해 고르세요",
        "공항·지하철·카페엔 무료 와이파이가 많지만, 지도·번역·택시 앱을 쓰려면 데이터가 있는 게 좋아요",
      ] },
      { icon: "💳", title: "교통카드 구입·충전 (T-money)", summary: "카드 한 장으로 지하철·버스·편의점까지", videoQuery: "티머니 카드 사용법 충전 방법", details: [
        "구입 장소: 공항·지하철역 자판기 또는 편의점(GS25·CU·세븐일레븐·이마트24). 카드값 약 2,500~4,000원",
        "충전 장소: 편의점 계산대에서 '충전(charge)'이라고 말하거나, 지하철역의 파란 충전 기계 이용",
        "⚠️ 구입·충전은 현금만 돼요 — 원화 현금을 조금 준비하세요. 1만원 단위로 넣으면 편해요",
        "지하철·버스 탈 때 단말기에 카드를 대면(태그) 요금이 자동으로 빠져요",
        "떠날 때 남은 잔액은 편의점에서 환불 가능(수수료 약 500원)",
        "2026년 3월부터 서울 지하철 1~8호선의 새 발권기에서 해외 카드(Visa·MC)로 1회권과 단기 패스(1~7일)를 살 수 있어요. 개찰구에 해외 카드를 바로 대는 건 아직 안 됩니다",
      ] },
      { icon: "🚇", title: "지하철·버스 타기", summary: "지도 앱 하나면 환승·도착 시각까지 다 나와요", videoQuery: "서울 지하철 버스 타는 법 외국인", details: [
        "교통 앱을 따로 더 깔 필요는 없어요 — 아래 지도 앱(네이버 지도·카카오맵)의 '길찾기'가 지하철·버스 환승과 실시간 도착 시각까지 알려 줍니다",
        "지하철: 몇 번 출구로 나가야 하는지, 어느 칸이 환승에 가까운지까지 나와요. 역 이름·노선 번호는 역 안에도 영어로 적혀 있습니다",
        "버스: 정류장 안내가 한국어로만 나올 수 있어요. 앱 지도에서 내 위치를 보며 내리는 게 확실합니다",
        "⚠️ 버스는 내릴 때도 카드를 대세요 — 안 대면 환승 할인이 안 되고 다음 요금이 더 나옵니다",
        "지하철 막차는 자정 무렵입니다. 늦게 다닐 계획이면 앱에서 막차 시각을 미리 확인하세요",
      ] },
      { icon: "🚕", title: "택시 타기 (앱·카드)", summary: "팁 없음 · 외국인은 k.ride나 우버가 제일 쉬워요", videoQuery: "korea taxi app kride uber kakao tourist", details: [
        "한국 택시는 안전하고 비교적 저렴해요. 팁은 없습니다 — 미터기 요금만 내면 돼요",
        "k.ride — 카카오가 만든 외국인 전용 호출 앱. 구글·애플 계정과 본국 전화번호로 가입하고 해외 카드로 자동 결제돼요 (영어·일본어·중국어, 기사와의 채팅 자동 번역). 단 프리미엄 차량 위주라 요금이 더 나올 수 있어요",
        "카카오T — 한국인이 쓰는 그 앱. 해외 번호(+국가코드)로 가입은 되지만 해외 카드 자동 결제는 안 돼요. 결제 방법에서 '직접 결제'를 고르면 내릴 때 현금·실물 카드·티머니로 내면 됩니다",
        "우버 — 서울·부산·인천 등에서 면허 택시를 연결해요. 해외 카드 등록 그대로, 익숙한 그 화면",
        "밤 10시~새벽 4시엔 심야 할증이 붙어요. 길에서 안 잡히면 앱 호출이 답입니다",
        "행선지는 한글 이름·주소가 정확해요 — 이 앱 가게 화면의 길찾기 버튼을 쓰면 옮겨 적을 필요가 없어요",
      ] },
      { icon: "💵", title: "돈 (환전·카드·ATM)", summary: "카드가 잘 되지만 약간의 현금도 유용", videoQuery: "한국 여행 환전 방법 카드 ATM", details: [
        "대부분의 식당·상점·택시에서 해외 카드(Visa·Mastercard)가 잘 됩니다",
        "환전은 공항보다 시내(명동 등) 사설 환전소가 환율이 더 좋은 편이에요",
        "전통시장·노점·작은 가게에서는 현금이 필요할 수 있어요",
        "'Global ATM' 표시가 있는 기계(편의점·은행)에서 해외 카드로 원화를 뽑을 수 있어요",
      ] },
      { icon: "📞", title: "식당 예약·웨이팅 (전화번호 문제)", summary: "한국 번호가 없어도 캐치테이블 글로벌이면 돼요", videoQuery: "catchtable global korea restaurant reservation", details: [
        "유명 맛집이 아니면 예약 없이 그냥 가는 게 한국 기본이에요. 줄 서는 집은 오픈 30분 전에 가는 '오픈런'이 요령",
        "캐치테이블 글로벌 — 외국인용 예약 앱. 구글·애플 계정으로 가입(한국 번호 불필요), 보증금은 해외 카드로. 영어·일본어·중국어(간·번) 지원, 예약과 원격 줄서기 둘 다 돼요 (줄서기는 보증금 없음)",
        "테이블링 등 한국인용 앱은 010 본인인증이 필요해 관광객은 어렵습니다",
        "입구의 대기 태블릿은 한국 전화번호를 요구하는 곳이 많아요 — 없으면 직원에게 직접 말하는 게 확실합니다",
        "많은 식당이 오후 3~5시 '브레이크 타임'에 문을 닫아요. 가기 전에 영업시간을 확인하세요",
      ] },
      { icon: "🍜", title: "배달 음식 시키기", summary: "배민이 영어·해외카드를 지원해요 — 한국 번호가 없어도 방법이 있어요", videoQuery: "korea food delivery app baemin english tourist", details: [
        "배달의민족(배민) — 한국 1등 배달 앱. 2026년부터 영어·일본어·중국어를 지원하고 해외 카드와 애플페이(해외 발급 Visa·MC·JCB·Amex)로 결제할 수 있어요",
        "가입은 구글·애플 계정(소셜 로그인)으로 되는 경우가 많아요. 안 되면 문자(SMS)를 받을 수 있는 010 선불 유심·eSIM이 필요합니다",
        "Shuttle — 처음부터 영어로 만든 외국인 전용 배달 앱. 해외 카드·PayPal, 영어 상담. 서울 주요 지역과 부산·대구 일부에서 돼요",
        "쿠팡이츠·요기요는 한국 본인인증(한국 번호 명의)이 필요해 관광객은 쓰기 어렵습니다",
        "숙소 주소로 시키고 '문 앞에 놓아주세요'가 기본이에요. ⚠️ 가입 요건은 자주 바뀌니 최신 상태는 앱에서 확인하세요",
      ] },
      { icon: "🗺️", title: "꼭 깔아야 할 앱 (로그인 안내 포함)", summary: "지도·번역·택시 3가지면 충분해요", videoQuery: "카카오택시 외국인 사용법 가입", details: [
        "🗺️ 네이버 지도 / 카카오맵 — 한국은 구글 지도가 부정확해요. 이 앱들이 정확합니다. 네이버 지도는 로그인 없이 검색·길찾기를 바로 쓸 수 있어요",
        "🌐 앱이 한국어로 열리면: 두 앱 다 영어·일본어·중국어를 지원합니다. 톱니바퀴(⚙)나 '설정'을 누르고 '언어'를 찾아 English로 바꾸세요",
        "찾을 한국어 두 낱말 — 「설정」(Settings) · 「언어」(Language). 이 두 글자만 알면 화면이 바뀌어도 찾을 수 있어요",
        "휴대폰 언어가 영어면 앱이 처음부터 영어로 열리는 경우가 많습니다",
        "⚠️ 영어로 바꿔도 가게 이름은 한국어로 뜰 수 있어요. 검색은 한국어 이름으로 하는 게 더 잘 찾아집니다",
        "💬 파파고(Papago) — 사진·음성·실시간 번역. 메뉴판을 찍으면 바로 번역돼요(로그인 불필요)",
        "🚕 카카오 T — 택시 부르기. 회원가입이 필요하고, 앱에서 국가번호를 골라 '해외 전화번호'로 문자(SMS) 인증할 수 있어요(영어 지원)",
        "⚠️ 카카오 T: 해외번호는 승인에 며칠 걸릴 수 있어 한국 도착 전에 미리 가입해 두는 걸 추천. 인증 문자를 받으려면 데이터·와이파이가 켜져 있어야 해요",
      ] },
    ],
  },
  en: {
    title: "Airport Arrival Guide",
    intro: "Just landed in Korea? Here's only what you need right at the airport. Tap any item for the details and a video guide.",
    sections: [
      { icon: "🚆", title: "From the airport to the city", summary: "The Airport Railroad (AREX) is easiest & cheapest", videoQuery: "Incheon airport to Seoul AREX train guide", details: [
        "Incheon Airport → Seoul Station: AREX all-stop train ~60 min (₩4,150), express ~45 min (₩11,000)",
        "Follow the train icon and blue arrows down to the Transportation Center (B1)",
        "The all-stop train works like a subway (stops en route, transfers OK); the express runs non-stop to Seoul Station",
        "With lots of luggage or a late arrival, an airport limousine bus or taxi (Kakao T) is also easy",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Activate a SIM or eSIM right at the airport", videoQuery: "Korea travel SIM card eSIM airport guide", details: [
        "Buy and activate a travel SIM at a carrier booth (SKT·KT·LG U+) on the arrivals floor — bring your passport",
        "On a recent phone, buying an eSIM online before you land saves you the queue",
        "Prices depend on days and data (e.g., 5-day unlimited). Compare options at the booth",
        "Airports, subways and cafés have lots of free Wi-Fi, but mobile data helps for map, translation and taxi apps",
      ] },
      { icon: "💳", title: "Buy & top up a transit card (T-money)", summary: "One card for subway, bus, even convenience stores", videoQuery: "Korea T-money card how to use and charge", details: [
        "Where to buy: vending machines at the airport/stations, or convenience stores (GS25·CU·7-Eleven·emart24). Card costs about ₩2,500–4,000",
        "Where to top up: say 'charge' at a convenience-store counter, or use the blue top-up machines in subway stations",
        "⚠️ Buying & topping up is CASH ONLY — keep some Korean won ready; ₩10,000 at a time is convenient",
        "Tap the card on the reader when boarding subway/bus and the fare is deducted automatically",
        "When you leave, refund the remaining balance at a convenience store (about ₩500 fee)",
        "Since March 2026, new ticket machines on Seoul subway lines 1–8 accept foreign cards (Visa/MC) for single-ride tickets and short-term passes (1–7 days). Tapping a foreign card directly at the gate doesn't work yet",
      ] },
      { icon: "🚇", title: "Riding the subway & bus", summary: "One map app shows transfers and live arrival times", videoQuery: "Seoul subway and bus guide for foreigners", details: [
        "You don't need an extra transit app — the 'directions' feature in the map apps below (Naver Map, KakaoMap) covers subway/bus transfers and live arrival times",
        "Subway: it even tells you which exit to take and which car is closest to your transfer. Station names and line numbers are written in English inside stations too",
        "Bus: stop announcements may be in Korean only. Watching your position on the app map is the sure way to know when to get off",
        "⚠️ On buses, tap your card again when getting OFF — if you don't, you lose the transfer discount and pay more next ride",
        "The last subway runs around midnight. If you'll be out late, check the last-train time in the app first",
      ] },
      { icon: "🚕", title: "Taking taxis (apps & cards)", summary: "No tipping · k.ride or Uber is easiest for visitors", videoQuery: "korea taxi app kride uber kakao tourist", details: [
        "Korean taxis are safe and relatively cheap. No tipping — just pay the meter",
        "k.ride — Kakao's app built for foreigners. Sign up with Google/Apple + your home number, pay automatically with a foreign card (EN/JA/ZH, auto-translated chat with drivers). Note it leans premium, so fares can run higher",
        "Kakao T — the app locals use. You can sign up with a foreign number (+country code), but foreign cards can't be linked for in-app payment. Choose 'Pay driver directly' and pay with cash, a physical card, or T-money at drop-off",
        "Uber — connects licensed taxis in Seoul, Busan, Incheon and more. Your existing foreign card and the familiar interface just work",
        "Late-night surcharge applies roughly 10pm–4am. If street-hailing fails, app-hailing is the answer",
        "Destinations work best as Korean names/addresses — the directions button on this app's restaurant pages saves you retyping them",
      ] },
      { icon: "💵", title: "Money (exchange · cards · ATM)", summary: "Cards work well, but a little cash is handy", videoQuery: "Korea travel money exchange card ATM guide", details: [
        "Most restaurants, shops and taxis accept foreign cards (Visa·Mastercard)",
        "Private exchange shops downtown (e.g., Myeongdong) usually give better rates than the airport",
        "Traditional markets, street stalls and small shops may need cash",
        "Withdraw Korean won with a foreign card at machines marked 'Global ATM' (in stores & banks)",
      ] },
      { icon: "📞", title: "Reservations & waitlists (the phone-number problem)", summary: "No Korean number? CatchTable Global has you covered", videoQuery: "catchtable global korea restaurant reservation", details: [
        "Unless it's a famous spot, Koreans mostly just walk in. For places with lines, arriving 30 min before opening ('open run') is the trick",
        "CatchTable Global — the reservation app for foreigners. Sign up with Google/Apple (no Korean number), deposits by foreign card. EN/JA/ZH support, and it does both reservations and remote waitlisting (waitlists need no deposit)",
        "Korean-market apps like Tabling require 010 identity verification — hard for tourists",
        "The waitlist tablets at entrances often demand a Korean phone number — if you don't have one, just tell the staff directly",
        "Many restaurants close for a 3–5pm 'break time'. Check hours before you go",
      ] },
      { icon: "🍜", title: "Ordering food delivery", summary: "Baemin now works in English with foreign cards — no Korean number needed in most cases", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — Korea's #1 delivery app. Since 2026 it supports English, Japanese and Chinese, and takes foreign cards plus Apple Pay with overseas-issued Visa/MC/JCB/Amex",
        "Signup often works with a Google/Apple (social) login. If not, you'll need a prepaid SIM/eSIM with an 010 number that can receive SMS",
        "Shuttle — a delivery app built for foreigners, fully in English. Foreign cards & PayPal, English support. Covers central Seoul plus parts of Busan and Daegu",
        "Coupang Eats and Yogiyo require Korean identity verification (a Korean number in your name) — hard for tourists",
        "Order to your accommodation and choose 'leave at the door'. ⚠️ Requirements change often — check the app for the latest",
      ] },
      { icon: "🗺️", title: "Apps to install (with login tips)", summary: "Maps, translation and taxi — three is enough", videoQuery: "Kakao T taxi app for foreigners how to sign up", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps is inaccurate in Korea; these are the accurate ones. Naver Map works for search & directions without any login",
        "🌐 If the app opens in Korean: both apps support English, Japanese and Chinese. Tap the gear (⚙) or '설정' and look for '언어' to switch to English",
        "Two Korean words to look for — 「설정」 (Settings) · 「언어」 (Language). Knowing just these two lets you find it even if the screen changes",
        "If your phone's language is English, the apps often open in English from the start",
        "⚠️ Even in English, shop names may still show in Korean. Searching with the Korean name finds places more reliably",
        "💬 Papago — photo, voice and live translation. Snap a menu and it translates instantly (no login needed)",
        "🚕 Kakao T — to call a taxi you must sign up; you can verify with a foreign phone number by choosing your country code and getting an SMS code (English supported)",
        "⚠️ Kakao T: with a foreign number, approval can take a few days, so sign up before you arrive. Keep data/Wi-Fi on to receive the verification SMS",
      ] },
    ],
  },
  ja: {
    title: "空港到着ガイド",
    intro: "韓国に着いたばかりですか?空港ですぐ必要なものだけまとめました。各項目をタップすると詳細と解説動画が開きます。",
    sections: [
      { icon: "🚆", title: "空港から市内へ", summary: "空港鉄道(AREX)が一番簡単で安いです", videoQuery: "仁川空港 ソウル 空港鉄道 行き方", details: [
        "仁川空港 → ソウル駅:空港鉄道(AREX)一般列車 約60分(₩4,150)、直通列車 約45分(₩11,000)",
        "案内板の列車マークと青い矢印に従って地下1階の交通センターへ",
        "一般列車は地下鉄のように途中駅に停まり乗換可、直通列車はソウル駅までノンストップ",
        "荷物が多い・深夜到着なら空港リムジンバスやタクシー(Kakao T)も便利",
      ] },
      { icon: "📱", title: "ネット(SIM・eSIM・Wi-Fi)", summary: "空港でSIMやeSIMをすぐ開通", videoQuery: "韓国 旅行 SIM eSIM 開通", details: [
        "空港到着階の通信会社ブース(SKT・KT・LG U+)で旅行用SIMを購入・開通 — パスポート必要",
        "最新のスマホならeSIMを到着前にオンライン購入すると行列を回避できます",
        "料金は日数・データ量で変わります(例:5日間無制限)。ブースで比較を",
        "空港・地下鉄・カフェは無料Wi-Fiが多いですが、地図・翻訳・タクシーアプリにはデータがあると安心",
      ] },
      { icon: "💳", title: "交通カードの購入・チャージ(T-money)", summary: "1枚で地下鉄・バス・コンビニまで", videoQuery: "韓国 T-money カード 使い方 チャージ", details: [
        "購入場所:空港・駅の自販機、またはコンビニ(GS25・CU・セブン・emart24)。カード代 約2,500~4,000ウォン",
        "チャージ場所:コンビニのレジで「チャージ(charge)」と伝える、または駅の青いチャージ機を利用",
        "⚠️ 購入・チャージは現金のみ — ウォンの現金を少し用意。1万ウォン単位が便利",
        "地下鉄・バス乗車時に読み取り機へタッチすると自動で運賃が引かれます",
        "帰国時、残額はコンビニで払い戻し可(手数料 約500ウォン)",
        "2026年3月から、ソウル地下鉄1~8号線の新しい券売機で海外カード(Visa/MC)で1回券や短期パス(1~7日)が買えます。改札に海外カードを直接タッチするのはまだできません",
      ] },
      { icon: "🚇", title: "地下鉄・バスの乗り方", summary: "地図アプリ一つで乗り換えも到着時刻も分かります", videoQuery: "ソウル 地下鉄 バス 乗り方 外国人", details: [
        "交通アプリを別に入れる必要はありません — 下の地図アプリ(NAVER地図・カカオマップ)の「経路検索」で地下鉄・バスの乗り換えとリアルタイム到着時刻まで分かります",
        "地下鉄: 何番出口か、どの車両が乗り換えに近いかまで出ます。駅名と路線番号は駅構内にも英語で書かれています",
        "バス: 停留所の案内が韓国語だけの場合があります。アプリの地図で自分の位置を見ながら降りるのが確実です",
        "⚠️ バスは降りるときもカードをタッチしてください — しないと乗り換え割引が効かず、次の運賃が高くなります",
        "地下鉄の終電は0時前後です。遅くなる予定なら、アプリで終電時刻を先に確認しておきましょう",
      ] },
      { icon: "🚕", title: "タクシーの乗り方(アプリ・カード)", summary: "チップ不要 · 外国人はk.rideかUberが一番簡単", videoQuery: "韓国 タクシー アプリ kride uber", details: [
        "韓国のタクシーは安全で比較的安いです。チップは不要 — メーター料金だけ払えばOK",
        "k.ride — カカオが作った外国人専用アプリ。Google/Appleアカウント+母国の番号で登録し、海外カードで自動決済(英・日・中、運転手とのチャット自動翻訳)。プレミアム中心なので料金は高めになることも",
        "カカオT — 韓国人が使う定番アプリ。海外番号(+国番号)で登録はできますが、海外カードのアプリ内決済は不可。支払い方法で「直接決済」を選び、降車時に現金・カード・T-moneyで払います",
        "Uber — ソウル・釜山・仁川などで正規タクシーを呼べます。海外カードそのまま、慣れた画面で",
        "夜10時~朝4時ごろは深夜割増。道で拾えなければアプリ呼び出しが確実です",
        "行き先は韓国語の店名・住所が正確 — このアプリの店ページの経路ボタンを使えば書き写す必要がありません",
      ] },
      { icon: "💵", title: "お金(両替・カード・ATM)", summary: "カードがよく使えますが現金も少し便利", videoQuery: "韓国 旅行 両替 カード ATM", details: [
        "ほとんどの飲食店・店・タクシーで海外カード(Visa・Mastercard)が使えます",
        "両替は空港より市内(明洞など)の両替所の方がレートが良い傾向",
        "伝統市場・屋台・小さな店では現金が必要な場合があります",
        "「Global ATM」表示の機械(コンビニ・銀行)で海外カードからウォンを引き出せます",
      ] },
      { icon: "📞", title: "予約・順番待ち(電話番号問題)", summary: "韓国番号がなくてもCatchTable Globalで解決", videoQuery: "catchtable global korea restaurant reservation", details: [
        "有名店でなければ予約なしで行くのが韓国流。行列店は開店30分前に行く「オープンラン」がコツ",
        "CatchTable Global — 外国人向け予約アプリ。Google/Appleアカウントで登録(韓国番号不要)、デポジットは海外カードで。英・日・中対応、予約もリモート順番待ちも可能(順番待ちはデポジット不要)",
        "Tablingなど韓国人向けアプリは010本人認証が必要で、観光客には難しいです",
        "入口の順番待ちタブレットは韓国の電話番号を求める店が多い — なければ店員に直接伝えるのが確実",
        "多くの食堂は15~17時ごろ「ブレイクタイム」で閉まります。行く前に営業時間を確認しましょう",
      ] },
      { icon: "🍜", title: "出前(デリバリー)を頼む", summary: "配達民族(ペミン)が英語・海外カード対応に — 韓国番号がなくても方法があります", videoQuery: "韓国 デリバリー アプリ ペミン 使い方", details: [
        "配達の民族(ペミン) — 韓国最大手。2026年から英語・日本語・中国語に対応し、海外カードとApple Pay(海外発行のVisa/MC/JCB/Amex)で決済できます",
        "登録はGoogle・Appleアカウント(ソーシャルログイン)でできる場合が多いです。だめならSMSを受信できる010プリペイドSIM・eSIMが必要です",
        "Shuttle — 外国人向けに作られた英語のデリバリーアプリ。海外カード・PayPal、英語サポート。ソウル中心部と釜山・大邱の一部で使えます",
        "クーパンイーツ・ヨギヨは韓国の本人認証(本人名義の韓国番号)が必要で、観光客には難しいです",
        "宿の住所に頼んで「ドアの前に置いてください」が基本。⚠️ 条件はよく変わるので最新はアプリで確認を",
      ] },
      { icon: "🗺️", title: "入れておくアプリ(ログイン案内あり)", summary: "地図・翻訳・タクシーの3つで十分", videoQuery: "カカオタクシー 外国人 使い方 登録", details: [
        "🗺️ NAVERマップ / カカオマップ — 韓国ではGoogleマップは不正確。この2つが正確です。NAVERマップはログインなしで検索・経路検索が可能",
        "🌐 アプリが韓国語で開いたら: 両方とも英語・日本語・中国語に対応しています。歯車(⚙)か「설정」を押して「언어」を探し、日本語/Englishに変更してください",
        "探す韓国語は2つ — 「설정」(設定)・「언어」(言語)。この2語だけ覚えれば画面が変わっても見つけられます",
        "スマホの言語が日本語なら、最初から日本語で開くことが多いです",
        "⚠️ 言語を変えても店名は韓国語のまま表示されることがあります。検索は韓国語の店名のほうがよく見つかります",
        "💬 パパゴ(Papago) — 写真・音声・リアルタイム翻訳。メニューを撮ればすぐ翻訳(ログイン不要)",
        "🚕 カカオ T — タクシー配車には会員登録が必要。アプリで国番号を選び「海外の電話番号」でSMS認証できます(英語対応)",
        "⚠️ カカオ T:海外番号は承認に数日かかることがあるため、韓国到着前の登録がおすすめ。認証SMS受信にはデータ・Wi-Fiが必要です",
      ] },
    ],
  },
  zh: {
    title: "机场到达指南",
    intro: "刚到韩国吗?这里只汇总了在机场马上会用到的信息。点击每一项可展开详细内容和讲解视频。",
    sections: [
      { icon: "🚆", title: "从机场到市区", summary: "机场铁路(AREX)最简单也最便宜", videoQuery: "仁川机场 到 首尔 机场铁路 乘坐", details: [
        "仁川机场 → 首尔站:机场铁路(AREX)普通列车约60分钟(₩4,150),直通列车约45分钟(₩11,000)",
        "跟着指示牌上的列车图标和蓝色箭头下到地下1层交通中心",
        "普通列车像地铁一样中途停靠、可换乘;直通列车直达首尔站不停站",
        "行李多或深夜到达,机场大巴或出租车(Kakao T)也很方便",
      ] },
      { icon: "📱", title: "上网(SIM·eSIM·WiFi)", summary: "在机场即可开通SIM或eSIM", videoQuery: "韩国 旅行 SIM eSIM 开通", details: [
        "在机场到达层的运营商柜台(SKT·KT·LG U+)购买并开通旅行SIM卡 — 需要护照",
        "较新的手机可在到达前网上先买好eSIM,免排队",
        "价格按天数·流量不同(如5天无限量)。可在柜台比较后选择",
        "机场·地铁·咖啡店有很多免费WiFi,但用地图·翻译·打车App最好有流量",
      ] },
      { icon: "💳", title: "购买·充值交通卡(T-money)", summary: "一张卡搞定地铁·公交·便利店", videoQuery: "韩国 T-money 交通卡 充值 使用", details: [
        "购买地点:机场·地铁站自助机,或便利店(GS25·CU·7-Eleven·emart24)。卡费约2,500~4,000韩元",
        "充值地点:在便利店收银台说「充值(charge)」,或使用地铁站蓝色充值机",
        "⚠️ 购买·充值只收现金 — 请备好一些韩元现金,每次充1万韩元较方便",
        "乘地铁·公交时把卡贴近读卡器,车费自动扣除",
        "离开时余额可在便利店退款(手续费约500韩元)",
        "2026年3月起,首尔地铁1~8号线的新售票机可用海外卡(Visa/MC)购买单程票和短期通票(1~7日)。海外卡直接刷闸机还不行",
      ] },
      { icon: "🚇", title: "地铁·公交乘坐方法", summary: "一个地图App就能查换乘和实时到站", videoQuery: "首尔 地铁 公交 乘坐方法 外国人", details: [
        "不用另外装交通App — 下面地图App(NAVER地图·KakaoMap)的「路线」功能就能查地铁·公交换乘和实时到站时间",
        "地铁: 连从几号出口出、哪节车厢离换乘最近都会显示。站名和线路号在站内也有英文标识",
        "公交: 报站可能只有韩语。在App地图上看着自己的位置下车最稳妥",
        "⚠️ 坐公交下车时也要刷卡 — 不刷就享受不到换乘优惠，下一程会多付钱",
        "地铁末班车在午夜前后。如果要玩到很晚，先在App里确认末班车时间",
      ] },
      { icon: "🚕", title: "打车(App·银行卡)", summary: "无需小费 · 外国人用k.ride或Uber最简单", videoQuery: "韩国 打车 app kride uber", details: [
        "韩国出租车安全且相对便宜。不用给小费 — 按计价器付款即可",
        "k.ride — Kakao为外国人打造的叫车App。用Google/Apple账号+本国号码注册,海外卡自动扣款(英·日·中,与司机聊天自动翻译)。以高级车为主,车费可能略高",
        "Kakao T — 韩国人常用的App。可用海外号码(+国家代码)注册,但海外卡无法绑定App内支付。选择'直接付款',下车时用现金·实体卡·T-money支付",
        "Uber — 在首尔·釜山·仁川等地连接正规出租车。海外卡直接用,界面也熟悉",
        "晚10点~凌晨4点有深夜加价。路边拦不到车时,用App叫车最可靠",
        "目的地用韩文店名·地址最准确 — 用本App店铺页的导航按钮就不用抄写了",
      ] },
      { icon: "💵", title: "钱(换汇·刷卡·ATM)", summary: "刷卡很方便,备点现金也有用", videoQuery: "韩国 旅行 换钱 换汇 ATM", details: [
        "大多数餐厅·商店·出租车都能刷境外卡(Visa·Mastercard)",
        "换汇通常市区(如明洞)的私人换钱所比机场汇率更好",
        "传统市场·路边摊·小店可能需要现金",
        "在标有「Global ATM」的机器(便利店·银行)可用境外卡取韩元",
      ] },
      { icon: "📞", title: "餐厅预订·排队(电话号码问题)", summary: "没有韩国号码也能用CatchTable Global解决", videoQuery: "catchtable global korea restaurant reservation", details: [
        "不是名店的话,韩国人一般直接走进去。排队名店的诀窍是开门前30分钟到场('open run')",
        "CatchTable Global — 面向外国人的预订App。用Google/Apple账号注册(不需要韩国号码),订金用海外卡支付。支持英·日·中(简繁),预订和远程排队都可以(排队无需订金)",
        "Tabling等韩国本地App需要010实名认证,游客很难使用",
        "门口的排队平板很多要求输入韩国电话号码 — 没有的话直接跟店员说最稳妥",
        "很多餐厅下午3~5点有'休息时间'不营业。去之前先确认营业时间",
      ] },
      { icon: "🍜", title: "点外卖", summary: "配达民族(Baemin)已支持英文和海外卡 — 没有韩国号码也有办法", videoQuery: "韩国 外卖 app baemin 教程", details: [
        "配达民族(Baemin) — 韩国第一外卖平台。2026年起支持英文·日文·中文,可用海外卡及Apple Pay(海外发行的Visa/MC/JCB/Amex)付款",
        "注册多数情况可用Google·Apple账号(社交登录)。不行的话需要一张能收短信的010预付SIM/eSIM",
        "Shuttle — 专为外国人打造的全英文外卖App。支持海外卡·PayPal,英文客服。覆盖首尔市中心及釜山·大邱部分地区",
        "Coupang Eats和Yogiyo需要韩国实名认证(本人名下的韩国号码),游客较难使用",
        "送到住处并选'放在门口'即可。⚠️ 注册条件常变,以App内最新说明为准",
      ] },
      { icon: "🗺️", title: "必装的App(含登录说明)", summary: "地图·翻译·打车三个就够", videoQuery: "Kakao T 打车 外国人 注册 使用", details: [
        "🗺️ Naver地图 / KakaoMap — 韩国的谷歌地图不准,这两个才准确。Naver地图无需登录即可搜索·导航",
        "🌐 如果App显示韩语: 两个App都支持英语·日语·中文。点齿轮(⚙)或「설정」,找到「언어」改成中文/English",
        "要找的两个韩语词 — 「설정」(设置)·「언어」(语言)。记住这两个词,界面改版了也能找到",
        "手机系统语言是中文的话,App往往一开始就是中文",
        "⚠️ 就算改了语言,店名仍可能显示韩语。用韩语店名搜索更容易找到",
        "💬 Papago — 照片·语音·实时翻译,拍下菜单即可翻译(无需登录)",
        "🚕 Kakao T — 叫车需要注册;可在App里选择国家区号,用「境外手机号」接收短信验证(支持英文)",
        "⚠️ Kakao T:境外号码审核可能需要几天,建议抵达韩国前先注册。接收验证短信需开启数据·WiFi",
      ] },
    ],
  },
  zhTW: {
    title: "機場抵達指南",
    intro: "剛到韓國嗎?這裡只彙整了在機場馬上會用到的資訊。點擊每一項可展開詳細內容和講解影片。",
    sections: [
      { icon: "🚆", title: "從機場到市區", summary: "機場鐵路(AREX)最簡單也最便宜", videoQuery: "仁川機場 到 首爾 機場鐵路 搭乘", details: [
        "仁川機場 → 首爾站:機場鐵路(AREX)普通列車約60分鐘(₩4,150),直達列車約45分鐘(₩11,000)",
        "跟著指示牌上的列車圖示和藍色箭頭下到地下交通中心(B1)",
        "普通列車像地鐵一樣中途停靠、可轉乘;直達列車直達首爾站不停站",
        "行李多或深夜抵達,機場巴士或計程車(Kakao T)也很方便",
      ] },
      { icon: "📱", title: "上網(SIM·eSIM·WiFi)", summary: "在機場即可開通SIM或eSIM", videoQuery: "韓國 旅遊 SIM eSIM 開通", details: [
        "在機場入境層的電信商櫃台(SKT·KT·LG U+)購買並開通旅遊SIM卡 — 需要護照",
        "較新的手機可在抵達前先在網路買好eSIM,免排隊",
        "價格依天數·流量而不同(如5天無限量)。可在櫃台比較後選擇",
        "機場·地鐵·咖啡廳有很多免費WiFi,但用地圖·翻譯·叫車App最好有行動網路",
      ] },
      { icon: "💳", title: "購買·儲值交通卡(T-money)", summary: "一張卡搞定地鐵·公車·便利商店", videoQuery: "韓國 T-money 交通卡 儲值 使用", details: [
        "購買地點:機場·地鐵站自助機,或便利商店(GS25·CU·7-Eleven·emart24)。卡費約2,500~4,000韓元",
        "儲值地點:在便利商店收銀台說「charge」,或使用地鐵站藍色儲值機",
        "⚠️ 購買·儲值只收現金 — 請備好一些韓元現金,每次儲1萬韓元較方便",
        "搭地鐵·公車時把卡貼近感應機,車資自動扣除",
        "離開時餘額可在便利商店退款(手續費約500韓元)",
        "2026年3月起,首爾地鐵1~8號線的新售票機可用海外卡(Visa/MC)購買單程票和短期通票(1~7日)。海外卡直接刷閘門還不行",
      ] },
      { icon: "🚇", title: "地鐵·公車搭乘方法", summary: "一個地圖App就能查轉乘和即時到站", videoQuery: "首爾 地鐵 公車 搭乘方法 外國人", details: [
        "不用另外裝交通App — 下面地圖App(NAVER地圖·KakaoMap)的「路線」功能就能查地鐵·公車轉乘和即時到站時間",
        "地鐵: 連從幾號出口出、哪節車廂離轉乘最近都會顯示。站名和路線號在站內也有英文標示",
        "公車: 報站可能只有韓語。在App地圖上看著自己的位置下車最穩妥",
        "⚠️ 搭公車下車時也要刷卡 — 不刷就享受不到轉乘優惠，下一程會多付錢",
        "地鐵末班車在午夜前後。如果要玩到很晚，先在App裡確認末班車時間",
      ] },
      { icon: "🚕", title: "搭計程車(App·信用卡)", summary: "無需小費 · 外國人用k.ride或Uber最簡單", videoQuery: "韓國 計程車 app kride uber", details: [
        "韓國計程車安全且相對便宜。不用給小費 — 按跳表付款即可",
        "k.ride — Kakao為外國人打造的叫車App。用Google/Apple帳號+本國號碼註冊,海外卡自動扣款(英·日·中,與司機聊天自動翻譯)。以高級車為主,車資可能略高",
        "Kakao T — 韓國人常用的App。可用海外號碼(+國碼)註冊,但海外卡無法綁定App內支付。選擇'直接付款',下車時用現金·實體卡·T-money支付",
        "Uber — 在首爾·釜山·仁川等地連接正規計程車。海外卡直接用,介面也熟悉",
        "晚10點~凌晨4點有深夜加成。路邊攔不到車時,用App叫車最可靠",
        "目的地用韓文店名·地址最準確 — 用本App店家頁的導航按鈕就不用抄寫了",
      ] },
      { icon: "💵", title: "錢(換匯·刷卡·ATM)", summary: "刷卡很方便,備點現金也有用", videoQuery: "韓國 旅遊 換錢 換匯 ATM", details: [
        "大多數餐廳·商店·計程車都能刷海外卡(Visa·Mastercard)",
        "市區(如明洞)的私人換錢所通常比機場匯率更好",
        "傳統市場·路邊攤·小店可能需要現金",
        "在標有「Global ATM」的機器(便利商店·銀行)可用海外卡提領韓元",
      ] },
      { icon: "📞", title: "餐廳預訂·排隊(電話號碼問題)", summary: "沒有韓國號碼也能用CatchTable Global解決", videoQuery: "catchtable global korea restaurant reservation", details: [
        "不是名店的話,韓國人一般直接走進去。排隊名店的訣竅是開門前30分鐘到場('open run')",
        "CatchTable Global — 面向外國人的預訂App。用Google/Apple帳號註冊(不需要韓國號碼),訂金用海外卡支付。支援英·日·中(簡繁),預訂和遠端排隊都可以(排隊無需訂金)",
        "Tabling等韓國本地App需要010實名認證,遊客很難使用",
        "門口的排隊平板很多要求輸入韓國電話號碼 — 沒有的話直接跟店員說最穩妥",
        "很多餐廳下午3~5點有'休息時間'不營業。去之前先確認營業時間",
      ] },
      { icon: "🍜", title: "點外送", summary: "配達民族(Baemin)已支援英文和海外卡 — 沒有韓國號碼也有辦法", videoQuery: "韓國 外送 app baemin 教學", details: [
        "配達民族(Baemin) — 韓國第一外送平台。2026年起支援英文·日文·中文,可用海外卡及Apple Pay(海外發行的Visa/MC/JCB/Amex)付款",
        "註冊多數情況可用Google·Apple帳號(社群登入)。不行的話需要一張能收簡訊的010預付SIM/eSIM",
        "Shuttle — 專為外國人打造的全英文外送App。支援海外卡·PayPal,英文客服。涵蓋首爾市中心及釜山·大邱部分地區",
        "Coupang Eats和Yogiyo需要韓國實名認證(本人名下的韓國號碼),遊客較難使用",
        "送到住處並選'放在門口'即可。⚠️ 註冊條件常變,以App內最新說明為準",
      ] },
      { icon: "🗺️", title: "必裝的App(含登入說明)", summary: "地圖·翻譯·叫車三個就夠", videoQuery: "Kakao T 叫車 外國人 註冊 使用", details: [
        "🗺️ Naver地圖 / KakaoMap — 韓國的Google地圖不準,這兩個才準確。Naver地圖免登入即可搜尋·導航",
        "🌐 如果App顯示韓語: 兩個App都支援英語·日語·中文。點齒輪(⚙)或「설정」,找到「언어」改成中文/English",
        "要找的兩個韓語詞 — 「설정」(設定)·「언어」(語言)。記住這兩個詞,介面改版了也能找到",
        "手機系統語言是中文的話,App往往一開始就是中文",
        "⚠️ 就算改了語言,店名仍可能顯示韓語。用韓語店名搜尋更容易找到",
        "💬 Papago — 照片·語音·即時翻譯,拍下菜單即可翻譯(免登入)",
        "🚕 Kakao T — 叫車需要註冊;可在App中選擇國碼,用「海外手機號碼」接收簡訊驗證(支援英文)",
        "⚠️ Kakao T:海外號碼審核可能需要幾天,建議抵達韓國前先註冊。接收驗證簡訊需開啟行動網路·WiFi",
      ] },
    ],
  },
  es: {
    title: "Guía de llegada al aeropuerto",
    intro: "¿Acabas de aterrizar en Corea? Aquí tienes solo lo que necesitas nada más llegar al aeropuerto. Toca cada elemento para ver los detalles y un vídeo.",
    sections: [
      { icon: "🚆", title: "Del aeropuerto a la ciudad", summary: "El tren del aeropuerto (AREX) es lo más fácil y barato", videoQuery: "Aeropuerto Incheon a Seúl AREX tren guía", details: [
        "Aeropuerto de Incheon → Estación de Seúl: tren AREX con paradas ~60 min (₩4.150), exprés ~45 min (₩11.000)",
        "Sigue el icono del tren y las flechas azules hasta el Centro de Transporte (planta B1)",
        "El tren con paradas funciona como el metro (para en el trayecto, permite transbordos); el exprés va directo a la Estación de Seúl",
        "Con mucho equipaje o si llegas de noche, el autobús limusina del aeropuerto o un taxi (Kakao T) también son cómodos",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Activa una SIM o eSIM en el propio aeropuerto", videoQuery: "Corea viaje SIM eSIM aeropuerto guía", details: [
        "Compra y activa una SIM de viaje en un puesto de operador (SKT·KT·LG U+) en la planta de llegadas — lleva tu pasaporte",
        "En un móvil reciente, comprar una eSIM online antes de aterrizar te ahorra la cola",
        "El precio depende de los días y los datos (p. ej., 5 días ilimitado). Compara opciones en el puesto",
        "Aeropuertos, metro y cafeterías tienen mucho Wi-Fi gratis, pero los datos ayudan con los mapas, la traducción y el taxi",
      ] },
      { icon: "💳", title: "Compra y recarga una tarjeta de transporte (T-money)", summary: "Una tarjeta para metro, bus e incluso tiendas", videoQuery: "Corea tarjeta T-money cómo usar y recargar", details: [
        "Dónde comprar: máquinas en el aeropuerto/estaciones o tiendas 24h (GS25·CU·7-Eleven·emart24). Cuesta unos ₩2.500–4.000",
        "Dónde recargar: di 'charge' en el mostrador de una tienda, o usa las máquinas azules de recarga del metro",
        "Las recargas suelen ser solo en efectivo — va bien añadir ₩10.000 cada vez",
        "Al subir al metro/bus, acerca la tarjeta al lector y se descuenta el importe automáticamente",
        "Al marcharte, puedes reembolsar el saldo restante en una tienda (comisión de unos ₩500)",
        "Desde marzo de 2026, las nuevas máquinas del metro de Seúl (líneas 1–8) aceptan tarjetas extranjeras (Visa/MC) para billetes sencillos y pases cortos (1–7 días). Pasar la tarjeta extranjera directamente por el torno aún no funciona",
      ] },
      { icon: "🚇", title: "Cómo usar metro y autobús", summary: "Una app de mapas ya muestra transbordos y llegadas en vivo", videoQuery: "Seúl metro autobús guía extranjeros", details: [
        "No necesitas otra app de transporte: la función de rutas de las apps de mapas de abajo (Naver Map, KakaoMap) incluye transbordos de metro/bus y horarios de llegada en tiempo real",
        "Metro: te indica incluso por qué salida salir y qué vagón queda más cerca del transbordo. Los nombres de estación y números de línea también están en inglés dentro de las estaciones",
        "Autobús: los avisos de parada pueden ser solo en coreano. Mirar tu posición en el mapa de la app es la forma segura de saber cuándo bajar",
        "⚠️ En el autobús, pasa la tarjeta también AL BAJAR: si no, pierdes el descuento por transbordo y pagas más en el siguiente viaje",
        "El último metro pasa alrededor de medianoche. Si vas a salir tarde, consulta antes la hora del último tren en la app",
      ] },
      { icon: "🚕", title: "Tomar taxi (apps y tarjetas)", summary: "Sin propinas · k.ride o Uber es lo más fácil", videoQuery: "korea taxi app kride uber tourist", details: [
        "Los taxis coreanos son seguros y relativamente baratos. Sin propinas — solo paga el taxímetro",
        "k.ride — la app de Kakao para extranjeros. Regístrate con Google/Apple + tu número de tu país y paga automáticamente con tarjeta extranjera (EN/JA/ZH, chat con el conductor autotraducido). Tiende a lo premium, la tarifa puede ser mayor",
        "Kakao T — la app de los locales. Puedes registrarte con número extranjero (+código de país), pero no vincula tarjetas extranjeras. Elige 'pagar al conductor' y paga en efectivo, tarjeta física o T-money al bajar",
        "Uber — conecta taxis con licencia en Seúl, Busan, Incheon y más. Tu tarjeta extranjera y la interfaz de siempre",
        "Recargo nocturno aprox. de 22:00 a 4:00. Si nadie para en la calle, pide por app",
        "El destino funciona mejor con nombre/dirección en coreano — el botón de ruta en las páginas de esta app te ahorra copiarlo",
      ] },
      { icon: "💵", title: "Dinero (cambio · tarjetas · cajeros)", summary: "Las tarjetas funcionan bien, pero algo de efectivo viene bien", videoQuery: "Corea viaje cambio de dinero tarjeta ATM", details: [
        "La mayoría de restaurantes, tiendas y taxis aceptan tarjetas extranjeras (Visa·Mastercard)",
        "Las casas de cambio del centro (p. ej., Myeongdong) suelen dar mejor tasa que el aeropuerto",
        "En mercados tradicionales, puestos callejeros y tiendas pequeñas puede hacer falta efectivo",
        "Saca wones con una tarjeta extranjera en cajeros marcados como 'Global ATM' (en tiendas y bancos)",
      ] },
      { icon: "📞", title: "Reservas y listas de espera (el problema del número)", summary: "¿Sin número coreano? CatchTable Global lo resuelve", videoQuery: "catchtable global korea restaurant reservation", details: [
        "Salvo en sitios famosos, en Corea se entra sin reserva. En los de cola, llegar 30 min antes de abrir es el truco",
        "CatchTable Global — la app de reservas para extranjeros. Registro con Google/Apple (sin número coreano), depósitos con tarjeta extranjera. EN/JA/ZH; sirve para reservar y para la cola remota (la cola no pide depósito)",
        "Apps locales como Tabling exigen verificación 010 — difícil para turistas",
        "Las tablets de espera en la entrada suelen pedir número coreano — si no tienes, díselo al personal directamente",
        "Muchos restaurantes cierran de 15 a 17 h ('break time'). Comprueba el horario antes de ir",
      ] },
      { icon: "🍜", title: "Pedir comida a domicilio", summary: "Baemin ya funciona en inglés con tarjetas extranjeras", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — la app de reparto n.º 1 de Corea. Desde 2026 tiene inglés, japonés y chino, y acepta tarjetas extranjeras y Apple Pay (Visa/MC/JCB/Amex emitidas fuera)",
        "El registro suele funcionar con cuenta de Google/Apple. Si no, necesitarás una SIM/eSIM prepago con número 010 que reciba SMS",
        "Shuttle — app de reparto hecha para extranjeros, todo en inglés. Tarjetas extranjeras y PayPal. Cubre el centro de Seúl y partes de Busan y Daegu",
        "Coupang Eats y Yogiyo exigen verificación de identidad coreana — difícil para turistas",
        "Pide a tu alojamiento y elige 'dejar en la puerta'. ⚠️ Los requisitos cambian a menudo — confirma en la app",
      ] },
      { icon: "🗺️", title: "Apps para instalar (con consejos de registro)", summary: "Mapas, traducción y taxi: con tres basta", videoQuery: "Kakao T taxi extranjeros cómo registrarse", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps es impreciso en Corea; estas son las precisas. Naver Map permite buscar y navegar sin iniciar sesión",
        "🌐 Si la app se abre en coreano: ambas admiten inglés, japonés y chino. Toca el engranaje (⚙) o '설정' y busca '언어' para cambiar a English",
        "Dos palabras coreanas que buscar — 「설정」 (Ajustes) · 「언어」 (Idioma). Con solo estas dos lo encuentras aunque cambie la pantalla",
        "Si el idioma del móvil es inglés, las apps suelen abrirse ya en inglés",
        "⚠️ Aun en inglés, los nombres de locales pueden salir en coreano. Buscar con el nombre coreano funciona mejor",
        "💬 Papago — traducción por foto, voz y en directo. Fotografía un menú y lo traduce al instante (sin registro)",
        "🚕 Kakao T — para pedir taxi hay que registrarse; puedes verificar con un número extranjero eligiendo tu prefijo de país y recibiendo un SMS (con inglés)",
        "⚠️ Kakao T: con un número extranjero la aprobación puede tardar días, así que regístrate antes de llegar. Mantén datos/Wi-Fi para recibir el SMS de verificación",
      ] },
    ],
  },
  fr: {
    title: "Guide d'arrivée à l'aéroport",
    intro: "Vous venez d'atterrir en Corée ? Voici l'essentiel, directement à l'aéroport. Touchez chaque élément pour voir les détails et une vidéo.",
    sections: [
      { icon: "🚆", title: "De l'aéroport au centre-ville", summary: "Le train de l'aéroport (AREX) est le plus simple et le moins cher", videoQuery: "Aéroport Incheon à Séoul AREX train guide", details: [
        "Aéroport d'Incheon → Gare de Séoul : train AREX omnibus ~60 min (₩4 150), express ~45 min (₩11 000)",
        "Suivez l'icône du train et les flèches bleues jusqu'au Centre de transport (niveau B1)",
        "L'omnibus fonctionne comme le métro (arrêts en route, correspondances possibles) ; l'express va sans arrêt jusqu'à la gare de Séoul",
        "Avec beaucoup de bagages ou une arrivée tardive, le bus limousine de l'aéroport ou un taxi (Kakao T) sont aussi pratiques",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Activez une SIM ou une eSIM directement à l'aéroport", videoQuery: "Corée voyage SIM eSIM aéroport guide", details: [
        "Achetez et activez une SIM de voyage à un stand d'opérateur (SKT·KT·LG U+) au niveau des arrivées — munissez-vous de votre passeport",
        "Sur un téléphone récent, acheter une eSIM en ligne avant d'atterrir évite la file d'attente",
        "Le prix dépend de la durée et des données (ex. : 5 jours illimité). Comparez au stand",
        "Aéroports, métro et cafés offrent beaucoup de Wi-Fi gratuit, mais les données aident pour les cartes, la traduction et le taxi",
      ] },
      { icon: "💳", title: "Acheter et recharger une carte de transport (T-money)", summary: "Une carte pour le métro, le bus et même les supérettes", videoQuery: "Corée carte T-money utilisation recharge", details: [
        "Où l'acheter : distributeurs à l'aéroport/en gare, ou supérettes (GS25·CU·7-Eleven·emart24). Environ ₩2 500–4 000",
        "Où la recharger : dites 'charge' à la caisse d'une supérette, ou utilisez les bornes bleues de recharge dans le métro",
        "Les recharges se font souvent en espèces uniquement — ajouter ₩10 000 à la fois est pratique",
        "En montant dans le métro/bus, posez la carte sur le lecteur : le tarif est débité automatiquement",
        "En partant, vous pouvez vous faire rembourser le solde restant dans une supérette (frais d'environ ₩500)",
        "Depuis mars 2026, les nouvelles bornes du métro de Séoul (lignes 1–8) acceptent les cartes étrangères (Visa/MC) pour les tickets à l'unité et les pass courts (1–7 jours). Passer sa carte étrangère directement au portique ne marche pas encore",
      ] },
      { icon: "🚇", title: "Prendre le métro et le bus", summary: "Une appli de cartes suffit : correspondances et arrivées en direct", videoQuery: "Séoul métro bus guide étrangers", details: [
        "Pas besoin d'une appli de transport en plus : l'itinéraire des applis de cartes ci-dessous (Naver Map, KakaoMap) couvre les correspondances métro/bus et les horaires en temps réel",
        "Métro : elle indique même quelle sortie prendre et quelle voiture est la plus proche de la correspondance. Les noms de station et numéros de ligne sont aussi en anglais dans les stations",
        "Bus : les annonces d'arrêt peuvent être uniquement en coréen. Suivre sa position sur la carte de l'appli est le moyen sûr de savoir quand descendre",
        "⚠️ Dans le bus, repassez votre carte EN DESCENDANT : sinon vous perdez la réduction de correspondance et payez plus au trajet suivant",
        "Le dernier métro passe vers minuit. Si vous sortez tard, vérifiez d'abord l'heure du dernier train dans l'appli",
      ] },
      { icon: "🚕", title: "Prendre le taxi (applis et cartes)", summary: "Pas de pourboire · k.ride ou Uber, le plus simple", videoQuery: "korea taxi app kride uber tourist", details: [
        "Les taxis coréens sont sûrs et plutôt bon marché. Pas de pourboire — payez le compteur",
        "k.ride — l'appli de Kakao pour les étrangers. Inscription avec Google/Apple + votre numéro, paiement automatique par carte étrangère (EN/JA/ZH, chat traduit avec le chauffeur). Plutôt premium : la course peut coûter plus cher",
        "Kakao T — l'appli des locaux. Inscription possible avec un numéro étranger (+indicatif), mais pas de carte étrangère en paiement intégré. Choisissez « payer le chauffeur » : espèces, carte physique ou T-money à l'arrivée",
        "Uber — met en relation avec des taxis licenciés à Séoul, Busan, Incheon… Votre carte étrangère et l'interface habituelle",
        "Majoration de nuit d'environ 22 h à 4 h. Si héler ne marche pas, commandez par appli",
        "Indiquez la destination en coréen — le bouton itinéraire des fiches de cette appli vous évite de recopier l'adresse",
      ] },
      { icon: "💵", title: "Argent (change · cartes · DAB)", summary: "Les cartes marchent bien, mais un peu d'espèces est utile", videoQuery: "Corée voyage change argent carte ATM", details: [
        "La plupart des restaurants, boutiques et taxis acceptent les cartes étrangères (Visa·Mastercard)",
        "Les bureaux de change du centre-ville (ex. : Myeongdong) offrent souvent un meilleur taux que l'aéroport",
        "Marchés traditionnels, stands de rue et petites boutiques peuvent exiger des espèces",
        "Retirez des wons avec une carte étrangère aux distributeurs marqués 'Global ATM' (en boutique et en banque)",
      ] },
      { icon: "📞", title: "Réservations et files d'attente (le problème du numéro)", summary: "Pas de numéro coréen ? CatchTable Global s'en charge", videoQuery: "catchtable global korea restaurant reservation", details: [
        "Hors adresses célèbres, en Corée on entre sans réserver. Pour les files, arriver 30 min avant l'ouverture est l'astuce",
        "CatchTable Global — l'appli de réservation pour étrangers. Inscription Google/Apple (pas de numéro coréen), acompte par carte étrangère. EN/JA/ZH ; réservations et file d'attente à distance (sans acompte)",
        "Les applis locales comme Tabling exigent la vérification 010 — difficile pour les touristes",
        "Les tablettes d'attente à l'entrée demandent souvent un numéro coréen — sinon, adressez-vous directement au personnel",
        "Beaucoup de restaurants ferment de 15 h à 17 h (« break time »). Vérifiez les horaires avant d'y aller",
      ] },
      { icon: "🍜", title: "Commander en livraison", summary: "Baemin fonctionne désormais en anglais avec les cartes étrangères", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — l'app de livraison n°1 en Corée. Depuis 2026 : anglais, japonais, chinois, cartes étrangères et Apple Pay (Visa/MC/JCB/Amex émises à l'étranger)",
        "L'inscription passe souvent par un compte Google/Apple. Sinon, il faut une SIM/eSIM prépayée avec un numéro 010 recevant les SMS",
        "Shuttle — app de livraison conçue pour les étrangers, entièrement en anglais. Cartes étrangères et PayPal. Centre de Séoul + parties de Busan et Daegu",
        "Coupang Eats et Yogiyo exigent une vérification d'identité coréenne — difficile pour les touristes",
        "Faites livrer à votre logement et choisissez « laisser devant la porte ». ⚠️ Les conditions changent souvent — vérifiez dans l'app",
      ] },
      { icon: "🗺️", title: "Applis à installer (avec conseils de connexion)", summary: "Cartes, traduction et taxi — trois suffisent", videoQuery: "Kakao T taxi étrangers comment s'inscrire", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps est imprécis en Corée ; ce sont ces applis qui sont fiables. Naver Map permet la recherche et l'itinéraire sans connexion",
        "🌐 Si l'appli s'ouvre en coréen : les deux prennent en charge l'anglais, le japonais et le chinois. Touchez l'engrenage (⚙) ou « 설정 » puis cherchez « 언어 » pour passer en English",
        "Deux mots coréens à repérer — 「설정」 (Réglages) · 「언어」 (Langue). Ces deux mots suffisent, même si l'écran change",
        "Si la langue du téléphone est l'anglais, les applis s'ouvrent souvent déjà en anglais",
        "⚠️ Même en anglais, les noms des établissements peuvent rester en coréen. La recherche avec le nom coréen donne de meilleurs résultats",
        "💬 Papago — traduction par photo, voix et en direct. Photographiez un menu, il le traduit aussitôt (sans compte)",
        "🚕 Kakao T — pour appeler un taxi, il faut s'inscrire ; vous pouvez vérifier avec un numéro étranger en choisissant votre indicatif pays et en recevant un SMS (anglais pris en charge)",
        "⚠️ Kakao T : avec un numéro étranger, la validation peut prendre quelques jours ; inscrivez-vous avant d'arriver. Gardez data/Wi-Fi pour recevoir le SMS de vérification",
      ] },
    ],
  },
  de: {
    title: "Ankunfts-Guide für den Flughafen",
    intro: "Gerade in Korea gelandet? Hier steht nur das, was du direkt am Flughafen brauchst. Tippe auf einen Punkt für Details und ein Video.",
    sections: [
      { icon: "🚆", title: "Vom Flughafen in die Stadt", summary: "Der Flughafen-Express (AREX) ist am einfachsten und günstigsten", videoQuery: "Incheon Flughafen nach Seoul AREX Zug Anleitung", details: [
        "Flughafen Incheon → Bahnhof Seoul: AREX-Bummelzug ~60 Min (₩4.150), Express ~45 Min (₩11.000)",
        "Folge dem Zug-Symbol und den blauen Pfeilen hinunter zum Transport-Center (B1)",
        "Der Bummelzug fährt wie die U-Bahn (Zwischenhalte, Umstieg möglich); der Express fährt ohne Halt bis zum Bahnhof Seoul",
        "Bei viel Gepäck oder später Ankunft sind auch der Flughafen-Limousinenbus oder ein Taxi (Kakao T) praktisch",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · WLAN)", summary: "SIM oder eSIM direkt am Flughafen aktivieren", videoQuery: "Korea Reise SIM eSIM Flughafen Anleitung", details: [
        "Reise-SIM an einem Anbieterstand (SKT·KT·LG U+) in der Ankunftsebene kaufen und aktivieren — Reisepass mitnehmen",
        "Bei einem neueren Handy spart eine online vorab gekaufte eSIM die Warteschlange",
        "Der Preis hängt von Tagen und Datenvolumen ab (z. B. 5 Tage unbegrenzt). Am Stand vergleichen",
        "Flughäfen, U-Bahnen und Cafés haben viel kostenloses WLAN, aber mobile Daten helfen bei Karten-, Übersetzungs- und Taxi-Apps",
      ] },
      { icon: "💳", title: "Verkehrskarte kaufen & aufladen (T-money)", summary: "Eine Karte für U-Bahn, Bus und sogar Kioske", videoQuery: "Korea T-money Karte benutzen aufladen", details: [
        "Wo kaufen: Automaten am Flughafen/in Stationen oder Convenience-Stores (GS25·CU·7-Eleven·emart24). Karte ca. ₩2.500–4.000",
        "Wo aufladen: an der Kasse im Store 'charge' sagen oder die blauen Aufladeautomaten in U-Bahn-Stationen nutzen",
        "Aufladen geht meist nur bar — ₩10.000 auf einmal ist praktisch",
        "Beim Einsteigen in U-Bahn/Bus die Karte an den Leser halten, der Fahrpreis wird automatisch abgebucht",
        "Beim Abreisen kannst du das Restguthaben im Store zurückerstatten lassen (ca. ₩500 Gebühr)",
        "Seit März 2026 nehmen die neuen Automaten der Seouler U-Bahn (Linien 1–8) ausländische Karten (Visa/MC) für Einzeltickets und Kurzpässe (1–7 Tage). Die ausländische Karte direkt ans Drehkreuz halten geht noch nicht",
      ] },
      { icon: "🚇", title: "U-Bahn & Bus fahren", summary: "Eine Karten-App zeigt Umstiege und Live-Ankunftszeiten", videoQuery: "Seoul U-Bahn Bus Anleitung Ausländer", details: [
        "Sie brauchen keine zusätzliche Verkehrs-App — die Routenfunktion der Karten-Apps unten (Naver Map, KakaoMap) deckt U-Bahn-/Bus-Umstiege und Live-Ankunftszeiten ab",
        "U-Bahn: Sie sehen sogar, welchen Ausgang Sie nehmen und welcher Wagen dem Umstieg am nächsten ist. Stationsnamen und Liniennummern stehen auch auf Englisch in den Stationen",
        "Bus: Haltestellenansagen kommen eventuell nur auf Koreanisch. Am sichersten verfolgen Sie Ihre Position auf der Karte in der App",
        "⚠️ Im Bus die Karte auch BEIM AUSSTEIGEN auflegen — sonst verfällt der Umstiegsrabatt und die nächste Fahrt kostet mehr",
        "Die letzte U-Bahn fährt gegen Mitternacht. Wenn Sie spät unterwegs sind, prüfen Sie die Zeit vorher in der App",
      ] },
      { icon: "🚕", title: "Taxi fahren (Apps & Karten)", summary: "Kein Trinkgeld · k.ride oder Uber ist am einfachsten", videoQuery: "korea taxi app kride uber tourist", details: [
        "Koreanische Taxis sind sicher und relativ günstig. Kein Trinkgeld — einfach den Taxameter zahlen",
        "k.ride — Kakaos App für Ausländer. Anmeldung mit Google/Apple + Heimatnummer, automatische Zahlung mit ausländischer Karte (EN/JA/ZH, Chat mit Fahrer wird übersetzt). Eher Premium — Fahrten können teurer sein",
        "Kakao T — die App der Einheimischen. Anmeldung mit ausländischer Nummer (+Ländercode) möglich, aber keine ausländische Karte in der App. 'Direkt beim Fahrer zahlen' wählen: bar, physische Karte oder T-money beim Aussteigen",
        "Uber — vermittelt lizenzierte Taxis in Seoul, Busan, Incheon u. a. Ausländische Karte und gewohnte Oberfläche funktionieren einfach",
        "Nachtzuschlag etwa 22–4 Uhr. Wenn Winken nicht klappt: per App rufen",
        "Ziele am besten mit koreanischem Namen/Adresse — der Routen-Button auf den Restaurantseiten dieser App erspart das Abtippen",
      ] },
      { icon: "💵", title: "Geld (Wechsel · Karten · Geldautomat)", summary: "Karten funktionieren gut, etwas Bargeld ist aber nützlich", videoQuery: "Korea Reise Geld wechseln Karte ATM", details: [
        "Die meisten Restaurants, Geschäfte und Taxis akzeptieren ausländische Karten (Visa·Mastercard)",
        "Wechselstuben in der Innenstadt (z. B. Myeongdong) bieten oft bessere Kurse als der Flughafen",
        "Auf traditionellen Märkten, an Straßenständen und in kleinen Läden kann Bargeld nötig sein",
        "Won mit einer ausländischen Karte an Automaten mit 'Global ATM' (in Läden & Banken) abheben",
      ] },
      { icon: "📞", title: "Reservieren & Warteliste (das Nummern-Problem)", summary: "Keine koreanische Nummer? CatchTable Global hilft", videoQuery: "catchtable global korea restaurant reservation", details: [
        "Außer bei berühmten Läden geht man in Korea einfach rein. Bei Schlangen: 30 Min. vor Öffnung da sein ('open run')",
        "CatchTable Global — die Reservierungs-App für Ausländer. Anmeldung mit Google/Apple (keine koreanische Nummer), Anzahlung per ausländischer Karte. EN/JA/ZH; Reservierung und Fern-Warteliste (Warteliste ohne Anzahlung)",
        "Lokale Apps wie Tabling verlangen 010-Verifizierung — für Touristen schwierig",
        "Die Warte-Tablets am Eingang wollen oft eine koreanische Nummer — sonst einfach direkt beim Personal melden",
        "Viele Restaurants machen 15–17 Uhr 'Break Time'. Öffnungszeiten vorher prüfen",
      ] },
      { icon: "🍜", title: "Essen liefern lassen", summary: "Baemin funktioniert jetzt auf Englisch mit ausländischen Karten", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — Koreas Liefer-App Nr. 1. Seit 2026 mit Englisch, Japanisch, Chinesisch, ausländischen Karten und Apple Pay (im Ausland ausgestellte Visa/MC/JCB/Amex)",
        "Die Anmeldung klappt oft per Google-/Apple-Konto. Sonst braucht es eine Prepaid-SIM/eSIM mit 010-Nummer, die SMS empfängt",
        "Shuttle — eine Liefer-App für Ausländer, komplett auf Englisch. Ausländische Karten & PayPal. Zentrales Seoul plus Teile von Busan und Daegu",
        "Coupang Eats und Yogiyo verlangen koreanische Identitätsprüfung — für Touristen schwierig",
        "An die Unterkunft liefern lassen und 'vor der Tür abstellen' wählen. ⚠️ Bedingungen ändern sich oft — in der App prüfen",
      ] },
      { icon: "🗺️", title: "Apps zum Installieren (mit Login-Tipps)", summary: "Karten, Übersetzung und Taxi — drei reichen", videoQuery: "Kakao T Taxi Ausländer Anmeldung", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps ist in Korea ungenau; diese sind die genauen. Naver Map funktioniert für Suche & Route ohne Login",
        "🌐 Öffnet sich die App auf Koreanisch: Beide unterstützen Englisch, Japanisch und Chinesisch. Tippen Sie auf das Zahnrad (⚙) oder „설정\" und suchen Sie „언어\", um auf English zu wechseln",
        "Zwei koreanische Wörter zum Merken — 「설정」 (Einstellungen) · 「언어」 (Sprache). Damit finden Sie es auch nach einem Update",
        "Ist die Handysprache Englisch, starten die Apps oft gleich auf Englisch",
        "⚠️ Auch auf Englisch erscheinen Lokalnamen teils weiter auf Koreanisch. Die Suche mit dem koreanischen Namen findet mehr",
        "💬 Papago — Foto-, Sprach- und Live-Übersetzung. Menü abfotografieren, sofort übersetzt (kein Login nötig)",
        "🚕 Kakao T — zum Taxirufen musst du dich registrieren; du kannst mit einer ausländischen Nummer verifizieren, indem du deine Ländervorwahl wählst und einen SMS-Code erhältst (Englisch verfügbar)",
        "⚠️ Kakao T: mit ausländischer Nummer kann die Freigabe einige Tage dauern, also vor der Ankunft registrieren. Daten/WLAN anlassen, um die Bestätigungs-SMS zu erhalten",
      ] },
    ],
  },
  vi: {
    title: "Cẩm nang khi đến sân bay",
    intro: "Vừa hạ cánh ở Hàn Quốc? Đây là những thứ bạn cần ngay tại sân bay. Chạm vào từng mục để xem chi tiết và video.",
    sections: [
      { icon: "🚆", title: "Từ sân bay vào thành phố", summary: "Tàu sân bay (AREX) là cách dễ và rẻ nhất", videoQuery: "Sân bay Incheon đi Seoul tàu AREX hướng dẫn", details: [
        "Sân bay Incheon → Ga Seoul: tàu AREX thường ~60 phút (₩4.150), tàu tốc hành ~45 phút (₩11.000)",
        "Đi theo biểu tượng tàu và mũi tên xanh xuống Trung tâm Giao thông (tầng B1)",
        "Tàu thường chạy như tàu điện ngầm (dừng dọc đường, đổi tuyến được); tàu tốc hành chạy thẳng tới Ga Seoul",
        "Nếu nhiều hành lý hoặc đến muộn, xe buýt limousine sân bay hay taxi (Kakao T) cũng tiện",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Kích hoạt SIM hoặc eSIM ngay tại sân bay", videoQuery: "Hàn Quốc du lịch SIM eSIM sân bay", details: [
        "Mua và kích hoạt SIM du lịch tại quầy nhà mạng (SKT·KT·LG U+) ở tầng đến — mang theo hộ chiếu",
        "Nếu dùng điện thoại đời mới, mua eSIM online trước khi hạ cánh sẽ khỏi xếp hàng",
        "Giá tùy theo số ngày và dung lượng data (ví dụ: 5 ngày không giới hạn). So sánh tại quầy",
        "Sân bay, tàu điện và quán cà phê có nhiều Wi-Fi miễn phí, nhưng có data sẽ tiện cho app bản đồ, dịch và taxi",
      ] },
      { icon: "💳", title: "Mua & nạp thẻ giao thông (T-money)", summary: "Một thẻ dùng cho tàu điện, xe buýt, cả cửa hàng tiện lợi", videoQuery: "Hàn Quốc thẻ T-money cách dùng nạp tiền", details: [
        "Mua ở đâu: máy bán tự động tại sân bay/nhà ga, hoặc cửa hàng tiện lợi (GS25·CU·7-Eleven·emart24). Giá thẻ khoảng ₩2.500–4.000",
        "Nạp ở đâu: nói 'charge' tại quầy cửa hàng tiện lợi, hoặc dùng máy nạp màu xanh trong ga tàu điện",
        "Nạp tiền thường chỉ nhận tiền mặt — nạp ₩10.000 mỗi lần cho tiện",
        "Khi lên tàu/xe buýt, chạm thẻ vào máy đọc, tiền vé tự động bị trừ",
        "Khi rời đi, có thể hoàn lại số dư còn lại tại cửa hàng tiện lợi (phí khoảng ₩500)",
        "Từ tháng 3/2026, máy bán vé mới ở tàu điện Seoul (tuyến 1–8) nhận thẻ nước ngoài (Visa/MC) để mua vé lượt và vé ngắn hạn (1–7 ngày). Chạm thẻ nước ngoài trực tiếp vào cổng soát vé thì chưa được",
      ] },
      { icon: "🚇", title: "Đi tàu điện ngầm & xe buýt", summary: "Chỉ một app bản đồ là có cả chuyển tuyến và giờ đến", videoQuery: "Seoul tàu điện ngầm xe buýt hướng dẫn người nước ngoài", details: [
        "Bạn không cần cài thêm app giao thông — tính năng chỉ đường của các app bản đồ bên dưới (Naver Map, KakaoMap) đã có chuyển tuyến tàu/buýt và giờ đến theo thời gian thực",
        "Tàu điện ngầm: app còn cho biết ra cửa số mấy và toa nào gần chỗ chuyển tuyến nhất. Tên ga và số tuyến trong ga cũng có tiếng Anh",
        "Xe buýt: thông báo điểm dừng có thể chỉ bằng tiếng Hàn. Nhìn vị trí của mình trên bản đồ app là cách chắc chắn nhất để biết khi nào xuống",
        "⚠️ Với xe buýt, hãy quẹt thẻ cả KHI XUỐNG — không quẹt thì mất ưu đãi chuyển tuyến và chuyến sau sẽ đắt hơn",
        "Chuyến tàu điện ngầm cuối khoảng nửa đêm. Nếu định đi chơi khuya, hãy xem giờ tàu cuối trong app trước",
      ] },
      { icon: "🚕", title: "Đi taxi (app & thẻ)", summary: "Không tiền tip · k.ride hoặc Uber dễ nhất cho khách nước ngoài", videoQuery: "korea taxi app kride uber tourist", details: [
        "Taxi Hàn Quốc an toàn và khá rẻ. Không có văn hóa tip — trả đúng đồng hồ là xong",
        "k.ride — app gọi xe của Kakao dành riêng cho người nước ngoài. Đăng ký bằng Google/Apple + số điện thoại nước bạn, thanh toán tự động bằng thẻ nước ngoài (EN/JA/ZH, chat với tài xế tự dịch). Thiên về xe cao cấp nên giá có thể cao hơn",
        "Kakao T — app người Hàn hay dùng. Đăng ký được bằng số nước ngoài (+mã quốc gia) nhưng không gắn được thẻ nước ngoài. Chọn 'trả trực tiếp cho tài xế' rồi trả bằng tiền mặt, thẻ vật lý hoặc T-money khi xuống xe",
        "Uber — kết nối taxi có phép ở Seoul, Busan, Incheon... Thẻ nước ngoài và giao diện quen thuộc dùng được ngay",
        "Phụ phí đêm khoảng 22h–4h. Vẫy không được thì gọi qua app là chắc nhất",
        "Điểm đến nên nhập tên/địa chỉ tiếng Hàn — nút chỉ đường trong trang quán của app này giúp khỏi chép lại",
      ] },
      { icon: "💵", title: "Tiền (đổi tiền · thẻ · ATM)", summary: "Thẻ dùng tốt, nhưng có ít tiền mặt vẫn tiện", videoQuery: "Hàn Quốc du lịch đổi tiền thẻ ATM", details: [
        "Đa số nhà hàng, cửa hàng và taxi chấp nhận thẻ nước ngoài (Visa·Mastercard)",
        "Tiệm đổi tiền trong trung tâm (ví dụ: Myeongdong) thường có tỷ giá tốt hơn sân bay",
        "Chợ truyền thống, hàng rong và cửa hàng nhỏ có thể cần tiền mặt",
        "Rút tiền won bằng thẻ nước ngoài tại máy có ghi 'Global ATM' (ở cửa hàng & ngân hàng)",
      ] },
      { icon: "📞", title: "Đặt bàn & xếp hàng (vấn đề số điện thoại)", summary: "Không có số Hàn? CatchTable Global lo được", videoQuery: "catchtable global korea restaurant reservation", details: [
        "Trừ quán nổi tiếng, ở Hàn thường cứ đến thẳng. Quán xếp hàng thì mẹo là đến trước giờ mở cửa 30 phút ('open run')",
        "CatchTable Global — app đặt bàn cho người nước ngoài. Đăng ký bằng Google/Apple (không cần số Hàn), đặt cọc bằng thẻ nước ngoài. Hỗ trợ EN/JA/ZH; vừa đặt bàn vừa xếp hàng từ xa (xếp hàng không cần cọc)",
        "App nội địa như Tabling cần xác thực 010 — khó cho khách du lịch",
        "Máy tính bảng xếp hàng ở cửa thường đòi số Hàn — không có thì nói trực tiếp với nhân viên là chắc nhất",
        "Nhiều quán nghỉ 'break time' 15–17h. Kiểm tra giờ mở cửa trước khi đi",
      ] },
      { icon: "🍜", title: "Đặt đồ ăn giao tận nơi", summary: "Baemin đã hỗ trợ tiếng Anh và thẻ nước ngoài", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — app giao đồ ăn số 1 Hàn Quốc. Từ 2026 hỗ trợ tiếng Anh·Nhật·Trung, nhận thẻ nước ngoài và Apple Pay (Visa/MC/JCB/Amex phát hành ở nước ngoài)",
        "Đăng ký thường được bằng tài khoản Google/Apple. Nếu không, cần SIM/eSIM trả trước có số 010 nhận được SMS",
        "Shuttle — app giao đồ ăn dành riêng cho người nước ngoài, toàn tiếng Anh. Thẻ nước ngoài & PayPal. Phủ trung tâm Seoul và một phần Busan, Daegu",
        "Coupang Eats và Yogiyo yêu cầu xác thực danh tính Hàn Quốc — khó cho khách du lịch",
        "Đặt về chỗ ở và chọn 'để trước cửa'. ⚠️ Điều kiện hay thay đổi — kiểm tra trong app",
      ] },
      { icon: "🗺️", title: "App nên cài (kèm hướng dẫn đăng nhập)", summary: "Bản đồ, dịch và taxi — ba app là đủ", videoQuery: "Kakao T taxi người nước ngoài cách đăng ký", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps không chính xác ở Hàn Quốc; hai app này mới chuẩn. Naver Map tìm kiếm & chỉ đường được mà không cần đăng nhập",
        "🌐 Nếu app mở bằng tiếng Hàn: cả hai đều hỗ trợ tiếng Anh, Nhật, Trung. Chạm bánh răng (⚙) hoặc '설정' rồi tìm '언어' để đổi sang English",
        "Hai từ tiếng Hàn cần nhớ — 「설정」 (Cài đặt) · 「언어」 (Ngôn ngữ). Chỉ cần hai từ này là tìm được dù giao diện có đổi",
        "Nếu ngôn ngữ điện thoại là tiếng Anh, app thường mở sẵn bằng tiếng Anh",
        "⚠️ Dù đã đổi sang tiếng Anh, tên quán vẫn có thể hiện bằng tiếng Hàn. Tìm bằng tên tiếng Hàn sẽ ra chuẩn hơn",
        "💬 Papago — dịch bằng ảnh, giọng nói và trực tiếp. Chụp thực đơn là dịch ngay (không cần đăng nhập)",
        "🚕 Kakao T — muốn gọi taxi phải đăng ký; có thể xác minh bằng số điện thoại nước ngoài, chọn mã quốc gia và nhận mã SMS (hỗ trợ tiếng Anh)",
        "⚠️ Kakao T: với số nước ngoài, việc duyệt có thể mất vài ngày, nên đăng ký trước khi đến. Bật data/Wi-Fi để nhận SMS xác minh",
      ] },
    ],
  },
  th: {
    title: "คู่มือเมื่อมาถึงสนามบิน",
    intro: "เพิ่งมาถึงเกาหลีใช่ไหม? นี่คือสิ่งที่ต้องใช้ทันทีที่สนามบิน แตะแต่ละหัวข้อเพื่อดูรายละเอียดและวิดีโอ",
    sections: [
      { icon: "🚆", title: "จากสนามบินเข้าเมือง", summary: "รถไฟสนามบิน (AREX) ง่ายและถูกที่สุด", videoQuery: "สนามบินอินชอน ไป โซล รถไฟ AREX วิธี", details: [
        "สนามบินอินชอน → สถานีโซล: รถไฟ AREX แบบจอดทุกสถานี ~60 นาที (₩4,150), แบบด่วน ~45 นาที (₩11,000)",
        "เดินตามสัญลักษณ์รถไฟและลูกศรสีน้ำเงินลงไปที่ศูนย์คมนาคม (ชั้น B1)",
        "รถไฟแบบจอดทุกสถานีเหมือนรถไฟใต้ดิน (จอดระหว่างทาง เปลี่ยนสายได้) ส่วนแบบด่วนวิ่งตรงถึงสถานีโซล",
        "ถ้าสัมภาระเยอะหรือมาถึงดึก รถบัสลีมูซีนสนามบินหรือแท็กซี่ (แอป Kakao T) ก็สะดวก",
      ] },
      { icon: "📱", title: "อินเทอร์เน็ต (ซิม · eSIM · Wi-Fi)", summary: "เปิดใช้ซิมหรือ eSIM ได้ทันทีที่สนามบิน", videoQuery: "เกาหลี เที่ยว ซิม eSIM สนามบิน", details: [
        "ซื้อและเปิดใช้ซิมสำหรับนักท่องเที่ยวที่บูธค่ายมือถือ (SKT·KT·LG U+) ที่ชั้นผู้โดยสารขาเข้า — เตรียมพาสปอร์ต",
        "ถ้าเป็นมือถือรุ่นใหม่ ซื้อ eSIM ออนไลน์ก่อนถึงจะได้ไม่ต้องต่อคิว",
        "ราคาขึ้นกับจำนวนวันและปริมาณเน็ต (เช่น 5 วันไม่จำกัด) เปรียบเทียบที่บูธได้",
        "สนามบิน รถไฟใต้ดิน และคาเฟ่มี Wi-Fi ฟรีเยอะ แต่ถ้ามีเน็ตมือถือจะสะดวกสำหรับแอปแผนที่ แปลภาษา และแท็กซี่",
      ] },
      { icon: "💳", title: "ซื้อและเติมบัตรโดยสาร (T-money)", summary: "บัตรใบเดียวใช้ได้ทั้งรถไฟใต้ดิน รถเมล์ ร้านสะดวกซื้อ", videoQuery: "เกาหลี บัตร T-money วิธีใช้ เติมเงิน", details: [
        "ซื้อที่ไหน: ตู้จำหน่ายที่สนามบิน/สถานี หรือร้านสะดวกซื้อ (GS25·CU·7-Eleven·emart24) ราคาบัตรประมาณ ₩2,500–4,000",
        "เติมที่ไหน: บอกว่า 'charge' ที่เคาน์เตอร์ร้านสะดวกซื้อ หรือใช้ตู้เติมเงินสีน้ำเงินในสถานีรถไฟใต้ดิน",
        "การเติมส่วนใหญ่รับเฉพาะเงินสด — เติมครั้งละ ₩10,000 สะดวกดี",
        "ตอนขึ้นรถไฟ/รถเมล์ แตะบัตรที่เครื่องอ่าน ค่าโดยสารจะถูกหักอัตโนมัติ",
        "ตอนกลับ สามารถขอคืนยอดคงเหลือที่ร้านสะดวกซื้อได้ (ค่าธรรมเนียมประมาณ ₩500)",
        "ตั้งแต่มีนาคม 2026 เครื่องขายตั๋วรุ่นใหม่ของรถไฟใต้ดินโซล (สาย 1–8) รับบัตรต่างชาติ (Visa/MC) สำหรับตั๋วเที่ยวเดียวและบัตรระยะสั้น (1–7 วัน) แต่แตะบัตรต่างชาติที่ประตูโดยตรงยังไม่ได้",
      ] },
      { icon: "🚇", title: "วิธีขึ้นรถไฟใต้ดินและรถเมล์", summary: "แอปแผนที่ตัวเดียวก็ดูการต่อรถและเวลามาถึงได้", videoQuery: "โซล รถไฟใต้ดิน รถเมล์ วิธีขึ้น ชาวต่างชาติ", details: [
        "ไม่ต้องลงแอปขนส่งเพิ่ม — ฟังก์ชันนำทางของแอปแผนที่ด้านล่าง (Naver Map, KakaoMap) มีทั้งการต่อรถไฟใต้ดิน/รถเมล์และเวลามาถึงแบบเรียลไทม์",
        "รถไฟใต้ดิน: บอกได้ถึงว่าต้องออกทางออกหมายเลขอะไร และตู้ไหนใกล้จุดต่อรถที่สุด ชื่อสถานีและหมายเลขสายในสถานีก็มีภาษาอังกฤษ",
        "รถเมล์: ประกาศป้ายอาจมีแค่ภาษาเกาหลี ดูตำแหน่งตัวเองบนแผนที่ในแอปคือวิธีที่ชัวร์ที่สุด",
        "⚠️ ขึ้นรถเมล์ต้องแตะบัตรตอนลงด้วย — ถ้าไม่แตะจะไม่ได้ส่วนลดต่อรถ และเที่ยวถัดไปจะแพงขึ้น",
        "รถไฟใต้ดินเที่ยวสุดท้ายประมาณเที่ยงคืน ถ้าจะเที่ยวดึก ให้เช็กเวลารถเที่ยวสุดท้ายในแอปก่อน",
      ] },
      { icon: "🚕", title: "นั่งแท็กซี่ (แอป·บัตร)", summary: "ไม่ต้องทิป · ชาวต่างชาติใช้ k.ride หรือ Uber ง่ายสุด", videoQuery: "korea taxi app kride uber tourist", details: [
        "แท็กซี่เกาหลีปลอดภัยและราคาไม่แพง ไม่มีวัฒนธรรมทิป — จ่ายตามมิเตอร์",
        "k.ride — แอปเรียกรถของ Kakao สำหรับชาวต่างชาติ สมัครด้วยบัญชี Google/Apple + เบอร์ประเทศตัวเอง จ่ายอัตโนมัติด้วยบัตรต่างชาติ (EN/JA/ZH แชทกับคนขับแปลอัตโนมัติ) เน้นรถพรีเมียม ราคาอาจสูงกว่า",
        "Kakao T — แอปที่คนเกาหลีใช้ สมัครด้วยเบอร์ต่างชาติ (+รหัสประเทศ) ได้ แต่ผูกบัตรต่างชาติในแอปไม่ได้ เลือก 'จ่ายคนขับโดยตรง' แล้วจ่ายเงินสด·บัตรจริง·T-money ตอนลง",
        "Uber — เรียกแท็กซี่ถูกกฎหมายในโซล·ปูซาน·อินชอน ฯลฯ ใช้บัตรต่างชาติและหน้าจอที่คุ้นเคยได้เลย",
        "ช่วงประมาณ 4 ทุ่ม–ตี 4 มีค่าบริการกลางคืน โบกไม่ได้ให้เรียกผ่านแอป",
        "จุดหมายใส่ชื่อ/ที่อยู่ภาษาเกาหลีแม่นสุด — ปุ่มนำทางในหน้าร้านของแอปนี้ช่วยไม่ต้องคัดลอกเอง",
      ] },
      { icon: "💵", title: "เงิน (แลกเงิน · บัตร · ATM)", summary: "บัตรใช้ได้ดี แต่มีเงินสดติดตัวไว้บ้างก็ดี", videoQuery: "เกาหลี เที่ยว แลกเงิน บัตร ATM", details: [
        "ร้านอาหาร ร้านค้า และแท็กซี่ส่วนใหญ่รับบัตรต่างประเทศ (Visa·Mastercard)",
        "ร้านแลกเงินในเมือง (เช่น เมียงดง) มักให้เรตดีกว่าที่สนามบิน",
        "ตลาดดั้งเดิม แผงลอย และร้านเล็ก ๆ อาจต้องใช้เงินสด",
        "ถอนเงินวอนด้วยบัตรต่างประเทศได้ที่ตู้ที่มีป้าย 'Global ATM' (ในร้านสะดวกซื้อและธนาคาร)",
      ] },
      { icon: "📞", title: "จองร้าน·ต่อคิว (ปัญหาเบอร์โทร)", summary: "ไม่มีเบอร์เกาหลีก็ใช้ CatchTable Global ได้", videoQuery: "catchtable global korea restaurant reservation", details: [
        "ถ้าไม่ใช่ร้านดัง คนเกาหลีมักเดินเข้าไปเลย ร้านคิวยาวให้ไปก่อนเปิด 30 นาที ('open run')",
        "CatchTable Global — แอปจองร้านสำหรับชาวต่างชาติ สมัครด้วย Google/Apple (ไม่ต้องมีเบอร์เกาหลี) มัดจำจ่ายด้วยบัตรต่างชาติ รองรับ EN/JA/ZH ทั้งจองและต่อคิวทางไกล (ต่อคิวไม่ต้องมัดจำ)",
        "แอปท้องถิ่นอย่าง Tabling ต้องยืนยันตัวตนด้วยเบอร์ 010 — ยากสำหรับนักท่องเที่ยว",
        "แท็บเล็ตต่อคิวหน้าร้านมักขอเบอร์เกาหลี — ถ้าไม่มีให้บอกพนักงานโดยตรง",
        "หลายร้านปิดพัก 15.00–17.00 น. ('break time') เช็กเวลาเปิดก่อนไป",
      ] },
      { icon: "🍜", title: "สั่งเดลิเวอรี", summary: "Baemin ใช้ภาษาอังกฤษและบัตรต่างชาติได้แล้ว", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — แอปเดลิเวอรีอันดับ 1 ของเกาหลี ตั้งแต่ปี 2026 รองรับอังกฤษ·ญี่ปุ่น·จีน รับบัตรต่างชาติและ Apple Pay (Visa/MC/JCB/Amex ที่ออกในต่างประเทศ)",
        "สมัครด้วยบัญชี Google/Apple ได้ในหลายกรณี ถ้าไม่ได้ต้องมีซิม/eSIM เติมเงินเบอร์ 010 ที่รับ SMS ได้",
        "Shuttle — แอปเดลิเวอรีสำหรับชาวต่างชาติ เป็นภาษาอังกฤษทั้งหมด รับบัตรต่างชาติ·PayPal ครอบคลุมใจกลางโซลและบางส่วนของปูซาน·แทกู",
        "Coupang Eats และ Yogiyo ต้องยืนยันตัวตนแบบเกาหลี — ยากสำหรับนักท่องเที่ยว",
        "สั่งไปที่ที่พักแล้วเลือก 'วางไว้หน้าประตู' ⚠️ เงื่อนไขเปลี่ยนบ่อย ตรวจสอบในแอปอีกครั้ง",
      ] },
      { icon: "🗺️", title: "แอปที่ควรติดตั้ง (พร้อมวิธีล็อกอิน)", summary: "แผนที่ แปลภาษา แท็กซี่ — สามแอปก็พอ", videoQuery: "Kakao T แท็กซี่ ชาวต่างชาติ วิธีสมัคร", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps ไม่แม่นในเกาหลี สองแอปนี้แม่นกว่า Naver Map ค้นหาและนำทางได้โดยไม่ต้องล็อกอิน",
        "🌐 ถ้าแอปเปิดเป็นภาษาเกาหลี: ทั้งสองแอปรองรับอังกฤษ ญี่ปุ่น จีน แตะรูปเฟือง (⚙) หรือ '설정' แล้วหา '언어' เพื่อเปลี่ยนเป็น English",
        "คำเกาหลีสองคำที่ต้องมองหา — 「설정」 (ตั้งค่า) · 「언어」 (ภาษา) จำแค่สองคำนี้ก็หาเจอแม้หน้าจอจะเปลี่ยน",
        "ถ้าภาษาของมือถือเป็นอังกฤษ แอปมักเปิดเป็นภาษาอังกฤษตั้งแต่แรก",
        "⚠️ ถึงเปลี่ยนเป็นอังกฤษแล้ว ชื่อร้านก็ยังอาจเป็นภาษาเกาหลี ค้นด้วยชื่อเกาหลีจะเจอง่ายกว่า",
        "💬 Papago — แปลด้วยรูป เสียง และแบบเรียลไทม์ ถ่ายเมนูแล้วแปลได้ทันที (ไม่ต้องล็อกอิน)",
        "🚕 Kakao T — เรียกแท็กซี่ต้องสมัครสมาชิก ยืนยันด้วยเบอร์ต่างประเทศได้โดยเลือกรหัสประเทศแล้วรับรหัส SMS (รองรับภาษาอังกฤษ)",
        "⚠️ Kakao T: เบอร์ต่างประเทศอาจใช้เวลาอนุมัติหลายวัน ควรสมัครก่อนมาถึง เปิดเน็ต/Wi-Fi ไว้เพื่อรับ SMS ยืนยัน",
      ] },
    ],
  },
  ru: {
    title: "Гид по прилёту в аэропорт",
    intro: "Только что прилетели в Корею? Здесь только то, что нужно прямо в аэропорту. Нажмите на пункт, чтобы открыть детали и видео.",
    sections: [
      { icon: "🚆", title: "Из аэропорта в город", summary: "Аэроэкспресс (AREX) — самый простой и дешёвый способ", videoQuery: "Аэропорт Инчхон до Сеула поезд AREX инструкция", details: [
        "Аэропорт Инчхон → станция Сеул: поезд AREX со всеми остановками ~60 мин (₩4 150), экспресс ~45 мин (₩11 000)",
        "Идите по значку поезда и синим стрелкам вниз, к Транспортному центру (этаж B1)",
        "Поезд со всеми остановками ходит как метро (остановки в пути, пересадки возможны); экспресс идёт без остановок до станции Сеул",
        "С большим багажом или при позднем прилёте удобны также автобус-лимузин или такси (Kakao T)",
      ] },
      { icon: "📱", title: "Интернет (SIM · eSIM · Wi-Fi)", summary: "Активируйте SIM или eSIM прямо в аэропорту", videoQuery: "Корея путешествие SIM eSIM аэропорт", details: [
        "Купите и активируйте туристическую SIM на стойке оператора (SKT·KT·LG U+) в зоне прилёта — нужен паспорт",
        "На современном телефоне удобнее купить eSIM онлайн до посадки — не придётся стоять в очереди",
        "Цена зависит от числа дней и объёма данных (напр., 5 дней безлимит). Сравните на стойке",
        "В аэропортах, метро и кафе много бесплатного Wi-Fi, но мобильные данные пригодятся для карт, перевода и такси",
      ] },
      { icon: "💳", title: "Купить и пополнить транспортную карту (T-money)", summary: "Одна карта для метро, автобуса и даже магазинов", videoQuery: "Корея карта T-money как пользоваться пополнить", details: [
        "Где купить: автоматы в аэропорту/на станциях или магазины у дома (GS25·CU·7-Eleven·emart24). Карта стоит около ₩2 500–4 000",
        "Где пополнить: скажите 'charge' на кассе магазина или используйте синие автоматы пополнения в метро",
        "Пополнение обычно только наличными — удобно класть по ₩10 000",
        "При посадке в метро/автобус приложите карту к считывателю — плата спишется автоматически",
        "При отъезде остаток можно вернуть в магазине (комиссия около ₩500)",
        "С марта 2026 новые автоматы в метро Сеула (линии 1–8) принимают зарубежные карты (Visa/MC) для разовых билетов и краткосрочных проездных (1–7 дней). Прикладывать зарубежную карту прямо к турникету пока нельзя",
      ] },
      { icon: "🚇", title: "Метро и автобусы", summary: "Одного картографического приложения хватает: пересадки и прибытие", videoQuery: "Сеул метро автобус инструкция для иностранцев", details: [
        "Отдельное транспортное приложение не нужно — построение маршрута в картах ниже (Naver Map, KakaoMap) уже включает пересадки в метро и на автобусах и время прибытия в реальном времени",
        "Метро: приложение подскажет даже нужный выход и вагон, ближайший к пересадке. Названия станций и номера линий внутри станций продублированы на английском",
        "Автобус: объявления остановок могут быть только на корейском. Надёжнее следить за своим положением на карте в приложении",
        "⚠️ В автобусе прикладывайте карту и ПРИ ВЫХОДЕ — иначе пропадёт скидка на пересадку и следующая поездка обойдётся дороже",
        "Последний поезд метро — около полуночи. Если задержитесь допоздна, заранее проверьте время в приложении",
      ] },
      { icon: "🚕", title: "Такси (приложения и карты)", summary: "Без чаевых · иностранцам проще всего k.ride или Uber", videoQuery: "korea taxi app kride uber tourist", details: [
        "Корейские такси безопасны и относительно недороги. Чаевых нет — платите по счётчику",
        "k.ride — приложение Kakao для иностранцев. Регистрация через Google/Apple + номер вашей страны, автоматическая оплата зарубежной картой (EN/JA/ZH, чат с водителем переводится). Уклон в премиум — поездка может стоить дороже",
        "Kakao T — приложение местных. Зарегистрироваться можно с иностранным номером (+код страны), но зарубежную карту привязать нельзя. Выберите «оплатить водителю напрямую»: наличные, физическая карта или T-money при выходе",
        "Uber — вызывает лицензированные такси в Сеуле, Пусане, Инчхоне и др. Ваша зарубежная карта и привычный интерфейс просто работают",
        "Ночная надбавка примерно с 22:00 до 4:00. Если поймать с улицы не выходит — вызывайте через приложение",
        "Пункт назначения лучше вводить корейским названием/адресом — кнопка маршрута на страницах этого приложения избавит от переписывания",
      ] },
      { icon: "💵", title: "Деньги (обмен · карты · банкоматы)", summary: "Карты работают хорошо, но немного наличных не помешает", videoQuery: "Корея путешествие обмен валюты карта ATM", details: [
        "Большинство ресторанов, магазинов и такси принимают иностранные карты (Visa·Mastercard)",
        "Обменники в центре (напр., Мёндон) обычно дают курс лучше, чем в аэропорту",
        "На традиционных рынках, у уличных лотков и в маленьких лавках могут понадобиться наличные",
        "Снять воны иностранной картой можно в банкоматах с надписью 'Global ATM' (в магазинах и банках)",
      ] },
      { icon: "📞", title: "Брони и очереди (проблема номера телефона)", summary: "Нет корейского номера? Выручит CatchTable Global", videoQuery: "catchtable global korea restaurant reservation", details: [
        "Кроме знаменитых мест, в Корее обычно просто заходят. Для очередей приём такой: прийти за 30 минут до открытия ('open run')",
        "CatchTable Global — приложение бронирования для иностранцев. Регистрация через Google/Apple (без корейского номера), депозит зарубежной картой. EN/JA/ZH; и брони, и удалённая очередь (очередь без депозита)",
        "Местные приложения вроде Tabling требуют верификацию 010 — туристам сложно",
        "Планшеты очереди у входа часто просят корейский номер — если его нет, просто обратитесь к персоналу",
        "Многие рестораны закрываются на 'break time' с 15 до 17. Проверяйте часы работы заранее",
      ] },
      { icon: "🍜", title: "Заказ еды с доставкой", summary: "Baemin теперь работает на английском и принимает зарубежные карты", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — приложение доставки №1 в Корее. С 2026 года: английский, японский, китайский, зарубежные карты и Apple Pay (Visa/MC/JCB/Amex, выпущенные за рубежом)",
        "Регистрация часто проходит через аккаунт Google/Apple. Иначе нужна предоплаченная SIM/eSIM с номером 010, принимающим SMS",
        "Shuttle — приложение доставки для иностранцев, полностью на английском. Зарубежные карты и PayPal. Центр Сеула и части Пусана и Тэгу",
        "Coupang Eats и Yogiyo требуют корейскую верификацию личности — туристам сложно",
        "Заказывайте на адрес жилья и выбирайте «оставить у двери». ⚠️ Условия часто меняются — проверяйте в приложении",
      ] },
      { icon: "🗺️", title: "Приложения для установки (с советами по входу)", summary: "Карты, перевод и такси — трёх достаточно", videoQuery: "Kakao T такси иностранцы как зарегистрироваться", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps в Корее неточен; эти приложения точные. Naver Map ищет и строит маршруты без входа в аккаунт",
        "🌐 Если приложение открылось на корейском: оба поддерживают английский, японский и китайский. Нажмите шестерёнку (⚙) или «설정», найдите «언어» и выберите English",
        "Два корейских слова, которые нужно найти — 「설정」 (Настройки) · 「언어」 (Язык). Их достаточно, даже если интерфейс изменится",
        "Если язык телефона английский, приложения часто сразу открываются на английском",
        "⚠️ Даже на английском названия заведений могут оставаться корейскими. Поиск по корейскому названию работает точнее",
        "💬 Papago — перевод по фото, голосу и в реальном времени. Сфотографируйте меню — переведёт сразу (без регистрации)",
        "🚕 Kakao T — чтобы вызвать такси, нужна регистрация; подтвердить можно иностранным номером, выбрав код страны и получив SMS-код (есть английский)",
        "⚠️ Kakao T: с иностранным номером одобрение может занять несколько дней, поэтому зарегистрируйтесь до приезда. Держите данные/Wi-Fi включёнными, чтобы получить SMS",
      ] },
    ],
  },
  id: {
    title: "Panduan Tiba di Bandara",
    intro: "Baru mendarat di Korea? Ini hanya hal yang langsung Anda butuhkan di bandara. Ketuk tiap item untuk melihat detail dan video.",
    sections: [
      { icon: "🚆", title: "Dari bandara ke kota", summary: "Kereta bandara (AREX) paling mudah & murah", videoQuery: "Bandara Incheon ke Seoul kereta AREX panduan", details: [
        "Bandara Incheon → Stasiun Seoul: kereta AREX biasa ~60 menit (₩4.150), ekspres ~45 menit (₩11.000)",
        "Ikuti ikon kereta dan panah biru turun ke Pusat Transportasi (lantai B1)",
        "Kereta biasa seperti kereta bawah tanah (berhenti di tiap stasiun, bisa transit); ekspres langsung tanpa henti ke Stasiun Seoul",
        "Jika bagasi banyak atau tiba larut malam, bus limosin bandara atau taksi (aplikasi Kakao T) juga praktis",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Aktifkan SIM atau eSIM langsung di bandara", videoQuery: "Korea wisata SIM eSIM bandara panduan", details: [
        "Beli dan aktifkan SIM wisata di gerai operator (SKT·KT·LG U+) di lantai kedatangan — bawa paspor",
        "Untuk ponsel terbaru, membeli eSIM online sebelum mendarat menghindari antrean",
        "Harga tergantung jumlah hari dan kuota (mis. 5 hari unlimited). Bandingkan di gerai",
        "Bandara, kereta, dan kafe banyak Wi-Fi gratis, tapi data seluler membantu untuk aplikasi peta, terjemahan, dan taksi",
      ] },
      { icon: "💳", title: "Beli & isi kartu transportasi (T-money)", summary: "Satu kartu untuk kereta, bus, bahkan minimarket", videoQuery: "Korea kartu T-money cara pakai isi ulang", details: [
        "Beli di mana: mesin otomatis di bandara/stasiun, atau minimarket (GS25·CU·7-Eleven·emart24). Harga kartu sekitar ₩2.500–4.000",
        "Isi ulang di mana: bilang 'charge' di kasir minimarket, atau pakai mesin isi ulang biru di stasiun kereta",
        "Isi ulang umumnya hanya tunai — mengisi ₩10.000 sekali cukup praktis",
        "Saat naik kereta/bus, tempelkan kartu ke pembaca, ongkos terpotong otomatis",
        "Saat pulang, sisa saldo bisa dikembalikan di minimarket (biaya sekitar ₩500)",
        "Sejak Maret 2026, mesin tiket baru di subway Seoul (jalur 1–8) menerima kartu asing (Visa/MC) untuk tiket sekali jalan dan pass singkat (1–7 hari). Menempelkan kartu asing langsung di gerbang belum bisa",
      ] },
      { icon: "🚇", title: "Naik subway & bus", summary: "Satu aplikasi peta sudah menampilkan transit dan waktu kedatangan", videoQuery: "Seoul subway bus panduan orang asing", details: [
        "Anda tidak perlu aplikasi transportasi tambahan — fitur rute pada aplikasi peta di bawah (Naver Map, KakaoMap) sudah mencakup transit subway/bus dan waktu kedatangan real-time",
        "Subway: aplikasi bahkan memberi tahu pintu keluar nomor berapa dan gerbong mana yang paling dekat ke titik transit. Nama stasiun dan nomor jalur juga tertulis dalam bahasa Inggris di dalam stasiun",
        "Bus: pengumuman halte bisa jadi hanya bahasa Korea. Memantau posisi Anda di peta aplikasi adalah cara paling pasti untuk tahu kapan turun",
        "⚠️ Di bus, tempelkan kartu lagi SAAT TURUN — kalau tidak, diskon transit hangus dan perjalanan berikutnya jadi lebih mahal",
        "Subway terakhir sekitar tengah malam. Kalau berencana pulang larut, cek dulu jam kereta terakhir di aplikasi",
      ] },
      { icon: "🚕", title: "Naik taksi (app & kartu)", summary: "Tanpa tip · k.ride atau Uber paling mudah untuk turis", videoQuery: "korea taxi app kride uber tourist", details: [
        "Taksi Korea aman dan relatif murah. Tidak ada budaya tip — bayar sesuai argo saja",
        "k.ride — app panggil taksi buatan Kakao khusus orang asing. Daftar dengan akun Google/Apple + nomor negara asal, bayar otomatis dengan kartu asing (EN/JA/ZH, chat dengan sopir diterjemahkan otomatis). Cenderung premium, tarif bisa lebih tinggi",
        "Kakao T — app yang dipakai orang lokal. Bisa daftar dengan nomor asing (+kode negara), tapi kartu asing tidak bisa ditautkan. Pilih 'bayar langsung ke sopir' lalu bayar tunai, kartu fisik, atau T-money saat turun",
        "Uber — menghubungkan taksi berizin di Seoul, Busan, Incheon, dll. Kartu asing dan tampilan yang sudah akrab langsung jalan",
        "Ada biaya tambahan malam sekitar pukul 22–04. Kalau susah dapat di jalan, panggil lewat app",
        "Tujuan paling akurat pakai nama/alamat Korea — tombol rute di halaman restoran app ini membuat tak perlu menyalin",
      ] },
      { icon: "💵", title: "Uang (tukar · kartu · ATM)", summary: "Kartu berfungsi baik, tapi sedikit tunai tetap berguna", videoQuery: "Korea wisata tukar uang kartu ATM", details: [
        "Sebagian besar restoran, toko, dan taksi menerima kartu asing (Visa·Mastercard)",
        "Money changer di pusat kota (mis. Myeongdong) biasanya memberi kurs lebih baik daripada bandara",
        "Pasar tradisional, pedagang kaki lima, dan toko kecil mungkin butuh tunai",
        "Tarik won dengan kartu asing di mesin bertanda 'Global ATM' (di toko & bank)",
      ] },
      { icon: "📞", title: "Reservasi & antre (masalah nomor telepon)", summary: "Tak punya nomor Korea? CatchTable Global solusinya", videoQuery: "catchtable global korea restaurant reservation", details: [
        "Kecuali tempat terkenal, di Korea biasanya langsung masuk saja. Untuk yang antre, triknya datang 30 menit sebelum buka ('open run')",
        "CatchTable Global — app reservasi untuk orang asing. Daftar dengan Google/Apple (tanpa nomor Korea), deposit pakai kartu asing. Mendukung EN/JA/ZH; bisa reservasi dan antre jarak jauh (antre tanpa deposit)",
        "App lokal seperti Tabling butuh verifikasi 010 — sulit untuk turis",
        "Tablet antrean di pintu masuk sering minta nomor Korea — kalau tidak punya, bilang langsung ke staf",
        "Banyak restoran tutup 'break time' pukul 15–17. Cek jam buka sebelum pergi",
      ] },
      { icon: "🍜", title: "Pesan antar makanan", summary: "Baemin kini mendukung bahasa Inggris dan kartu asing", videoQuery: "korea food delivery app baemin english tourist", details: [
        "Baemin — app antar makanan No. 1 Korea. Sejak 2026 mendukung Inggris·Jepang·Mandarin, menerima kartu asing dan Apple Pay (Visa/MC/JCB/Amex terbitan luar negeri)",
        "Pendaftaran sering bisa lewat akun Google/Apple. Jika tidak, perlu SIM/eSIM prabayar bernomor 010 yang bisa menerima SMS",
        "Shuttle — app antar makanan khusus orang asing, sepenuhnya bahasa Inggris. Kartu asing & PayPal. Meliputi pusat Seoul serta sebagian Busan dan Daegu",
        "Coupang Eats dan Yogiyo memerlukan verifikasi identitas Korea — sulit untuk turis",
        "Pesan ke penginapan dan pilih 'taruh di depan pintu'. ⚠️ Syarat sering berubah — cek di aplikasinya",
      ] },
      { icon: "🗺️", title: "Aplikasi yang perlu diinstal (dengan tips login)", summary: "Peta, terjemahan, dan taksi — tiga sudah cukup", videoQuery: "Kakao T taksi orang asing cara daftar", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps tidak akurat di Korea; dua ini yang akurat. Naver Map bisa mencari & menunjukkan rute tanpa login",
        "🌐 Kalau aplikasi terbuka dalam bahasa Korea: keduanya mendukung Inggris, Jepang, dan Mandarin. Ketuk ikon roda gigi (⚙) atau '설정', lalu cari '언어' untuk mengubah ke English",
        "Dua kata Korea yang perlu dicari — 「설정」 (Pengaturan) · 「언어」 (Bahasa). Dua kata ini cukup meski tampilan berubah",
        "Kalau bahasa ponsel Anda Inggris, aplikasi sering langsung terbuka dalam bahasa Inggris",
        "⚠️ Meski sudah Inggris, nama tempat bisa tetap tampil dalam bahasa Korea. Mencari dengan nama Korea lebih akurat",
        "💬 Papago — terjemahan foto, suara, dan langsung. Foto menu langsung diterjemahkan (tanpa login)",
        "🚕 Kakao T — untuk memesan taksi harus mendaftar; bisa verifikasi dengan nomor asing dengan memilih kode negara dan menerima kode SMS (mendukung bahasa Inggris)",
        "⚠️ Kakao T: dengan nomor asing, persetujuan bisa beberapa hari, jadi daftar sebelum tiba. Aktifkan data/Wi-Fi untuk menerima SMS verifikasi",
      ] },
    ],
  },
};
function arrivalGuide(lang) { return ARRIVAL_GUIDE[lang] || ARRIVAL_GUIDE.en; }
// 🔗 가이드 딥링크 열쇠 — 섹션 순서와 짝이다(레딧 글에서 ?guide=taxi 처럼 쓴다).
//    ⚠️ 섹션을 끼우면 여기와 GUIDE_OFFICIAL_LINKS 둘 다 같은 자리에 끼울 것.
const GUIDE_KEYS = ["airport", "sim", "tmoney", "transit", "taxi", "money", "reserve", "delivery", "apps"];

// ═════ ℹ️ 이 앱 소개 (2026-07-26 사용자 요청) ═════
// "머릿말·인사말, 이 앱의 용도, 투명화 정보를 줄 페이지"
//
// ⚠️ 이 화면은 장식이 아니라 **이 앱의 유일한 무기를 설명하는 곳**이다.
//    경쟁 앱(크리에이트립 등)은 투자금이 훨씬 많다. 우리가 다른 점은
//    "식당에게 돈을 안 받는다"뿐이고, 그건 **말해야 전달된다.**
//    자세한 배경은 /CLAUDE.md의 '초심' 참고.
// ⚠️ 한계(§못 하는 것)를 빼지 말 것. 약속만 있고 한계가 없으면 그 자체가 광고처럼 읽힌다.
const ABOUT = {
  ko: {
    title: "이 앱에 대하여",
    hello: "안녕하세요, Kfood입니다.",
    lede: "한국에 오신 걸 환영합니다. 이 앱은 '광고가 아니라 사람들이 실제로 이야기한 식당'만 모아서 보여드립니다.",
    sections: [
      { icon: "🤔", title: "왜 만들었나요", body: [
        "한국 맛집을 검색하면 광고 글이 먼저 나옵니다. 돈을 낸 가게가 위로 올라오는 구조라, 여행자는 무엇이 진짜인지 알기 어렵습니다.",
        "그래서 반대로 만들었습니다. 블로그와 유튜브에서 사람들이 **얼마나 이야기했는지**만 세고, 그 숫자로 줄을 세웠습니다.",
        "관광지 근처 큰 식당만이 아니라, 동네 사람들이 가는 골목 가게까지 담으려 합니다.",
      ] },
      { icon: "🔴", title: "등급은 이렇게 정합니다", body: [
        "🥇 **골드 · 전국 유명** — 다시 세어 확인한 언급이 1만 건을 넘고, 유튜브·공인 배지(미쉐린·백년가게 등) 근거까지 갖춘 전국적으로 유명한 맛집",
        "🔴 **레드 · 강력추천** — 구독자 10만 이상 음식 유튜버나 연예인이 소개했고, 블로그에도 광고를 뺀 언급이 많은 곳",
        "🟢 **그린 · 추천** — 블로그 언급이 충분히 많은 곳",
        "⚫ **블랙** — 언급은 있지만 그린에 못 미치는 곳. 나쁘다는 뜻이 아니라 '아직 덜 알려졌다'는 뜻입니다",
        "판단은 사람이 아니라 **정해진 숫자 기준**이 합니다. 누가 돌려도 같은 답이 나오게 하려는 것입니다.",
      ] },
      { icon: "🤝", title: "약속드리는 것", body: [
        "**식당에게 돈을 받지 않습니다.** 광고비를 내면 위로 올려주는 자리를 팔지 않습니다.",
        "**협찬 글은 셈에서 뺍니다.** 블로그 글에 협찬·광고 표시가 있으면 걸러내고 셉니다.",
        "**우리가 못 하는 것도 적습니다.** 아래를 읽어 주세요.",
      ] },
      { icon: "⚠️", title: "못 하는 것 · 한계", body: [
        "**언급 수는 맛의 순위가 아닙니다.** '얼마나 알려졌나'를 보여줄 뿐입니다. 조용하지만 훌륭한 가게는 낮게 나올 수 있습니다.",
        "**이름이 흔하면 숫자가 부풀려집니다.** 예를 들어 '골목식당' 같은 이름은 방송 프로그램 때문에 실제보다 크게 잡힙니다.",
        "**정보는 바뀝니다.** 휴무일·가격·영업시간은 확인하지 못한 것이 많아 적지 않았습니다. 가시기 전에 지도에서 한 번 더 확인해 주세요.",
        "**아직 빈 동네가 많습니다.** 한 도시씩 채우고 있습니다.",
      ] },
      { icon: "💬", title: "틀린 곳이 있다면", body: [
        "문 닫은 가게, 잘못된 정보, 빠진 맛집이 있으면 알려 주세요. 확인해서 고치겠습니다.",
        "특히 **직접 가 보신 분의 제보**가 검색보다 정확합니다.",
      ] },
    ],
    footer: "식당은 돈으로 순위를 살 수 없습니다 — 사람들이 실제로 한 이야기만.",
  },
  en: {
    title: "About this app",
    hello: "Hello — this is Kfood.",
    lede: "Welcome to Korea. This app collects only the restaurants people actually talk about — not the ones that paid to be listed.",
    sections: [
      { icon: "🤔", title: "Why we built it", body: [
        "Search for Korean restaurants and sponsored posts come first. Places that paid rise to the top, so a traveler can't tell what's real.",
        "So we built the opposite. We count only **how much people actually talked about a place** on blogs and YouTube, and rank by that number.",
        "Not just the big restaurants near tourist sites — we're working down to the back-alley places locals go.",
      ] },
      { icon: "🔴", title: "How the grades work", body: [
        "🥇 **GOLD · Nationally famous** — over 10,000 re-verified mentions plus YouTube or official-award evidence (Michelin, century-old shop, etc.)",
        "🔴 **RED · Highly recommended** — featured by a food YouTuber with 100k+ subscribers or by a celebrity, *and* widely mentioned on blogs once ads are removed",
        "🟢 **GREEN · Recommended** — enough genuine blog mentions",
        "⚫ **BLACK** — mentioned, but below the green line. It doesn't mean bad; it means not widely known yet",
        "The call is made by **fixed numeric rules**, not by a person. Anyone running the same check gets the same answer.",
      ] },
      { icon: "🤝", title: "What we promise", body: [
        "**We take no money from restaurants.** There is no paid placement to buy.",
        "**Sponsored posts are excluded.** Blog posts marked as ads or sponsorships are filtered out before counting.",
        "**We tell you what we can't do.** Please read the next section.",
      ] },
      { icon: "⚠️", title: "Limits — honestly", body: [
        "**Mention count is not a ranking of taste.** It shows how widely known a place is. A quiet, excellent restaurant can score low.",
        "**Common names get inflated.** A place named like a popular TV show, for instance, picks up counts that aren't really about it.",
        "**Information changes.** We left out closing days, prices and hours we couldn't verify. Please check on the map before you go.",
        "**Many neighborhoods are still empty.** We're filling them one city at a time.",
      ] },
      { icon: "💬", title: "If something is wrong", body: [
        "Tell us about closed restaurants, wrong details, or places we missed, and we'll check and fix it.",
        "A report from **someone who actually went** beats any search we can run.",
      ] },
    ],
    footer: "Restaurants can never pay to rank here — only what people actually said.",
  },
  ja: {
    title: "このアプリについて",
    hello: "こんにちは、Kfoodです。",
    lede: "韓国へようこそ。このアプリは「広告ではなく、人が実際に話題にした店」だけを集めています。",
    sections: [
      { icon: "🤔", title: "作った理由", body: [
        "韓国のグルメを検索すると広告記事が先に出てきます。お金を払った店が上に来る仕組みなので、旅行者には何が本物か分かりません。",
        "そこで逆に作りました。ブログとYouTubeで**どれだけ語られたか**だけを数え、その数字で並べています。",
        "観光地の大きな店だけでなく、地元の人が通う路地裏の店まで載せようとしています。",
      ] },
      { icon: "🔴", title: "評価の決め方", body: [
        "🥇 **ゴールド・全国的に有名** — 再検証した言及が1万件を超え、YouTube・公認バッジ(ミシュラン等)の根拠もある全国的に有名な店",
        "🔴 **レッド・強くおすすめ** — 登録者10万人以上のグルメYouTuberや芸能人が紹介し、広告を除いたブログ言及も多い店",
        "🟢 **グリーン・おすすめ** — ブログ言及が十分に多い店",
        "⚫ **ブラック** — 言及はあるがグリーンに届かない店。悪いという意味ではなく「まだあまり知られていない」という意味です",
        "判断は人ではなく**決められた数値基準**が行います。誰が回しても同じ答えになるようにするためです。",
      ] },
      { icon: "🤝", title: "お約束すること", body: [
        "**店からお金を受け取りません。** 広告費で上位に上げる枠を売りません。",
        "**タイアップ記事は集計から外します。** 広告表示のあるブログは除いて数えます。",
        "**できないことも書きます。** 次の項目をお読みください。",
      ] },
      { icon: "⚠️", title: "できないこと・限界", body: [
        "**言及数は味の順位ではありません。** どれだけ知られているかを示すだけです。静かでも素晴らしい店は低く出ることがあります。",
        "**名前がありふれていると数字が膨らみます。** 番組名と同じような店名は、実際より大きく計上されます。",
        "**情報は変わります。** 確認できなかった定休日・価格・営業時間は載せていません。行く前に地図でもう一度ご確認ください。",
        "**まだ空いている地域が多くあります。** 一都市ずつ埋めています。",
      ] },
      { icon: "💬", title: "間違いがあれば", body: [
        "閉店した店、誤った情報、抜けている名店があればお知らせください。確認して直します。",
        "特に**実際に行かれた方からの情報**は、検索よりも正確です。",
      ] },
    ],
    footer: "店はお金で順位を買えません — 人が実際に語ったことだけ。",
  },
  zh: {
    title: "关于本应用",
    hello: "您好，这里是 Kfood。",
    lede: "欢迎来到韩国。本应用只收录人们真正谈论过的餐厅，而不是花钱买位置的店。",
    sections: [
      { icon: "🤔", title: "为什么做这个", body: [
        "搜索韩国美食时，广告帖会排在前面。付了钱的店会被顶上去，旅行者很难分辨哪些是真的。",
        "所以我们反着做。只统计人们在博客和YouTube上**实际谈论了多少**，并据此排序。",
        "不只是景点旁的大餐厅，我们也在收录当地人常去的小巷子店。",
      ] },
      { icon: "🔴", title: "等级是怎么定的", body: [
        "🥇 **金级·全国闻名** — 复核提及超1万条，且有YouTube或官方奖项(米其林等)佐证的全国名店",
        "🔴 **红色·强烈推荐** — 有10万以上订阅的美食博主或艺人介绍过，且去掉广告后博客提及仍然很多",
        "🟢 **绿色·推荐** — 博客提及足够多",
        "⚫ **黑色** — 有提及但未达到绿色标准。不代表不好，只是**还不够有名**",
        "判定由**固定的数字标准**完成，不是由人决定。这样谁来跑都会得到同样的结果。",
      ] },
      { icon: "🤝", title: "我们的承诺", body: [
        "**不向餐厅收钱。** 我们不出售可以花钱买的推荐位。",
        "**赞助文章不计入。** 标注广告或赞助的博客会被过滤后再统计。",
        "**我们也会写明做不到的事。** 请看下一节。",
      ] },
      { icon: "⚠️", title: "局限 — 诚实说明", body: [
        "**提及数不是味道的排名。** 它只反映知名度。安静但出色的店可能分数很低。",
        "**名字太常见会被高估。** 例如与热门节目同名的店，会被算进本不属于它的数量。",
        "**信息会变。** 无法核实的休息日、价格、营业时间我们没有写。出发前请在地图上再确认一次。",
        "**还有很多地区是空的。** 我们正在一座城市一座城市地填。",
      ] },
      { icon: "💬", title: "如果有错误", body: [
        "如果发现已歇业的店、错误的信息或遗漏的好店，请告诉我们，我们会核实并更正。",
        "尤其是**去过的人提供的信息**，比我们任何搜索都准确。",
      ] },
    ],
    footer: "餐厅无法花钱买排名 — 只有人们真实说过的话。",
  },
};
/**
 * 🔗 **공유 한 곳으로 모으기** (2026-09-20).
 * 가게 공유(sharePlace)와 앱 공유(shareApp)가 하는 일이 같다 —
 * 네이티브 공유창 → 안 되면 클립보드 → 그것도 안 되면 textarea.
 * 두 벌로 두면 한쪽만 고치는 일이 생긴다(저장소에서 여러 번 겪은 "잣대가 둘" 문제).
 */
function shareOrCopy({ title, url }, flash) {
  if (typeof navigator !== "undefined" && navigator.share) {
    navigator.share({ title, url }).catch(() => {});
    return;
  }
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(flash).catch(() => {});
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = url;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); flash(); } catch (e) {}
  document.body.removeChild(ta);
}

/**
 * 🔗 **앱 자체를 공유할 때 쓰는 문구** (2026-09-20 사용자 요청: "왜 어플 공유링크가 없어").
 *
 * 그동안 공유 버튼은 **가게 상세 화면에만** 있었다(사진 위 🔗). 앱을 통째로 알리려면
 * 주소창에서 주소를 손으로 복사해야 했다 — 홍보를 하는 앱인데 그 길이 없었다.
 *
 * · 문구는 **보는 사람 언어**로 — 공유창에 뜨는 글이라 보내는 사람이 읽는다.
 * · 링크는 **언제나 영어**(hl=en) — 2026-09-14 사용자 지시("링크로 연결함 언어 영어로").
 *   한국어 화면에서 공유했다고 받는 외국인에게 한국어로 열리면 첫 화면에서 끊긴다.
 * · UTM 꼬리표를 단다 — 공유로 들어온 사람을 셀 수 있어야 한다(가게 공유와 같은 방식,
 *   campaign 만 place → app 으로 바꿨다).
 */
const SHARE_APP = {
  ko: { title: "Kfood — 광고 없는 한국 맛집", label: "앱 공유" },
  en: { title: "Kfood — real Korean restaurants, no ads", label: "Share app" },
  ja: { title: "Kfood — 広告なしの韓国グルメ", label: "アプリを共有" },
  zh: { title: "Kfood — 没有广告的韩国美食", label: "分享应用" },
  zhTW: { title: "Kfood — 沒有廣告的韓國美食", label: "分享應用程式" },
  es: { title: "Kfood — restaurantes coreanos de verdad, sin anuncios", label: "Compartir app" },
  fr: { title: "Kfood — de vrais restaurants coréens, sans pub", label: "Partager l’appli" },
  de: { title: "Kfood — echte koreanische Restaurants, ohne Werbung", label: "App teilen" },
  vi: { title: "Kfood — quán ăn Hàn Quốc thật, không quảng cáo", label: "Chia sẻ ứng dụng" },
  th: { title: "Kfood — ร้านอาหารเกาหลีของจริง ไม่มีโฆษณา", label: "แชร์แอป" },
  ru: { title: "Kfood — настоящие корейские рестораны, без рекламы", label: "Поделиться" },
  id: { title: "Kfood — restoran Korea asli, tanpa iklan", label: "Bagikan aplikasi" },
};
function shareAppText(lang) { return SHARE_APP[lang] || SHARE_APP.en; }

function aboutText(lang) { return ABOUT[lang] || ABOUT.en; }


// short는 헤더 버튼에 쓰는 짧은 표기. 'Language'라는 단어보다 짧으면서
// **지금 어느 언어인지**를 알려 준다 (2026-07-26 — 헤더가 두 줄로 갈라져 줄인 것).
// 한글·한자는 한 글자로 둔다 — 폭이 라틴 두 글자보다 오히려 좁고 뜻이 더 분명하다.
const LANGS = [
  { code: "ko", label: "한국어", short: "한" },
  { code: "en", label: "English", short: "EN" },
  { code: "ja", label: "日本語", short: "日" },
  { code: "zh", label: "简体中文", short: "简" },
  { code: "zhTW", label: "繁體中文", short: "繁" },
  { code: "es", label: "Español", short: "ES" },
  { code: "fr", label: "Français", short: "FR" },
  { code: "de", label: "Deutsch", short: "DE" },
  { code: "vi", label: "Tiếng Việt", short: "VI" },
  { code: "th", label: "ไทย", short: "TH" },
  { code: "ru", label: "Русский", short: "RU" },
  { code: "id", label: "Bahasa Indonesia", short: "ID" },
];

// ℹ️ tagline(로고 아래 한 줄 설명)은 2026-07-25 사용자 요청으로 화면에서 뺐다.
//    12개 언어 번역은 지우지 않고 남겨 둔다 — 다시 넣고 싶을 때 바로 쓰라고.
//    지금은 어디서도 참조하지 않으니, 없애려면 각 언어의 tagline 줄만 지우면 된다.
const STRINGS = {
  ko: {
    tagline: "블로그·유튜브 근거", searchPlaceholder: "지역, 음식점, 음식 종류로 검색",
    myLocationSuffix: " ·내위치", locateTitle: "내 위치로 새로고침",
    searchResultPrefix: "'", searchResultSuffix: "' 검색 결과 ", searchResultUnit: "곳",
    noResults: "일치하는 결과가 없어요.", noRegionData: "이 지역은 아직 모은 후기가 없어요.",
    naverMapView: "네이버 지도 보기", directions: "길찾기", googleMapView: "구글 지도로 보기", kakaoMapView: "카카오맵으로 보기",
    routeSubtitle: "출발 전 경로를 확인하세요", otherMapApps: "다른 지도 앱으로 열기",
    summaryTitle: "한눈에 요약", mentionedCount: (b, y) => `블로그 ${b} · 유튜브 ${y}`,
    influencerTitle: "관련 유튜브 영상", faqTitle: "궁금한 점", sourcesTitle: "블로그·유튜브 후기",
    mentionUnit: "회", dataNote: null, menuTitle: "메뉴", menuHint: "사진을 누르면 이 메뉴의 리뷰를 볼 수 있어요",
    menuReviewTitle: "이 메뉴 관련 리뷰",
    loading: "불러오는 중…", loadError: "데이터를 불러오지 못했어요. 서버가 실행 중인지 확인해주세요.",
    retry: "다시 시도", mockNotice: "예시 데이터 표시 중 — API 키를 설정하면 실제 검색 결과가 나와요",
    mentionsLabel: "언급", nearestStation: "가까운 역", transitDirections: "대중교통 길찾기",
  },
  en: {
    tagline: "Blog·YouTube picks", searchPlaceholder: "Search region, restaurant, or cuisine",
    myLocationSuffix: " ·Near me", locateTitle: "Refresh my location",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " results",
    noResults: "No matching results.", noRegionData: "No reviews collected for this area yet.",
    naverMapView: "View on Naver Map", directions: "Directions", googleMapView: "View on Google Maps", kakaoMapView: "View on Kakao Map",
    routeSubtitle: "Check your route before you go", otherMapApps: "Open with another map app",
    summaryTitle: "Quick summary", mentionedCount: (b, y) => `${b} blogs · ${y} videos`,
    influencerTitle: "Related YouTube videos", faqTitle: "FAQ", sourcesTitle: "Blog & YouTube reviews",
    mentionUnit: "x", dataNote: null, menuTitle: "Menu", menuHint: "Tap a photo to see reviews of that dish",
    menuReviewTitle: "Reviews for this dish",
    loading: "Loading…", loadError: "Couldn't load data. Make sure the server is running.",
    retry: "Retry", mockNotice: "Showing sample data — add API keys to see real results",
    mentionsLabel: "mentions", nearestStation: "Nearest station", transitDirections: "Get there by transit",
    naverTip: "Naver Map is the most accurate map in Korea — the app supports English · 日本語 · 中文",
  },
  ja: {
    tagline: "ブログ·YouTube厳選", searchPlaceholder: "地域・店名・料理の種類で検索",
    myLocationSuffix: " ・現在地", locateTitle: "現在地を更新",
    searchResultPrefix: "「", searchResultSuffix: "」の検索結果 ", searchResultUnit: "件",
    noResults: "一致する結果がありません。", noRegionData: "この地域の情報はまだありません。",
    naverMapView: "Naverマップで見る", directions: "経路案内", googleMapView: "Googleマップで見る", kakaoMapView: "Kakaoマップで見る",
    routeSubtitle: "出発前にルートを確認してください", otherMapApps: "他の地図アプリで開く",
    summaryTitle: "要約", mentionedCount: (b, y) => `ブログ${b}件 · YouTube${y}件`,
    influencerTitle: "関連YouTube動画", faqTitle: "よくある質問", sourcesTitle: "ブログ・YouTubeレビュー",
    mentionUnit: "回", dataNote: "店舗の説明は英語表示です。", menuTitle: "メニュー", menuHint: "写真をタップするとこのメニューのレビューが見られます",
    menuReviewTitle: "このメニューのレビュー",
    loading: "読み込み中…", loadError: "データを読み込めませんでした。サーバーが起動しているか確認してください。",
    retry: "再試行", mockNotice: "サンプルデータ表示中 — APIキーを設定すると実際の結果が表示されます",
    mentionsLabel: "言及", nearestStation: "最寄り駅", transitDirections: "電車・バスで行く",
    naverTip: "韓国ではNaverマップが最も正確です — アプリは日本語に対応しています",
  },
  zh: {
    tagline: "博客·YouTube精选", searchPlaceholder: "按地区、店名或菜系搜索",
    myLocationSuffix: " ·我的位置", locateTitle: "刷新我的位置",
    searchResultPrefix: "“", searchResultSuffix: "” 的搜索结果 ", searchResultUnit: "家",
    noResults: "没有匹配的结果。", noRegionData: "该地区暂无收集到的评价。",
    naverMapView: "在Naver地图查看", directions: "路线导航", googleMapView: "在谷歌地图查看", kakaoMapView: "在Kakao地图查看",
    routeSubtitle: "出发前请确认路线", otherMapApps: "用其他地图应用打开",
    summaryTitle: "一览摘要", mentionedCount: (b, y) => `博客${b}篇 · YouTube${y}个`,
    influencerTitle: "相关YouTube视频", faqTitle: "常见问题", sourcesTitle: "博客·YouTube点评",
    mentionUnit: "次", dataNote: "店铺描述目前以英文显示。", menuTitle: "菜单", menuHint: "点击照片查看该菜品的评价",
    menuReviewTitle: "该菜品的评价",
    loading: "加载中…", loadError: "无法加载数据。请确认服务器正在运行。",
    retry: "重试", mockNotice: "正在显示示例数据 — 设置API密钥后可查看真实结果",
    mentionsLabel: "次提及", nearestStation: "最近地铁站", transitDirections: "乘公共交通前往",
    naverTip: "在韩国，Naver地图最为精准 — 应用支持中文界面",
  },
  zhTW: {
    tagline: "部落格·YouTube精選", searchPlaceholder: "依地區、店名或料理種類搜尋",
    myLocationSuffix: " ·我的位置", locateTitle: "重新整理我的位置",
    searchResultPrefix: "“", searchResultSuffix: "” 的搜尋結果 ", searchResultUnit: "間",
    noResults: "沒有符合的結果。", noRegionData: "此地區尚無收集到的評價。",
    naverMapView: "在Naver地圖查看", directions: "路線導航", googleMapView: "在Google地圖查看", kakaoMapView: "在Kakao地圖查看",
    routeSubtitle: "出發前請確認路線", otherMapApps: "用其他地圖應用開啟",
    summaryTitle: "一覽摘要", mentionedCount: (b, y) => `部落格${b}篇 · YouTube${y}個`,
    influencerTitle: "相關YouTube影片", faqTitle: "常見問題", sourcesTitle: "部落格·YouTube評論",
    mentionUnit: "次", dataNote: "店家說明目前以英文顯示。", menuTitle: "菜單", menuHint: "點擊照片查看該菜品的評價",
    menuReviewTitle: "該菜品的評價",
    loading: "載入中…", loadError: "無法載入資料。請確認伺服器正在執行。",
    retry: "重試", mockNotice: "正在顯示範例資料 — 設定API金鑰後可查看真實結果",
    mentionsLabel: "次提及", nearestStation: "最近地鐵站", transitDirections: "搭大眾運輸前往",
    naverTip: "在韓國，Naver地圖最為精準 — 應用程式支援中文介面",
  },
  es: {
    tagline: "Blogs y YouTube", searchPlaceholder: "Buscar por zona, restaurante o cocina",
    myLocationSuffix: " ·Cerca de mí", locateTitle: "Actualizar mi ubicación",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " resultados",
    noResults: "No hay resultados coincidentes.", noRegionData: "Aún no hay reseñas para esta zona.",
    naverMapView: "Ver en Naver Map", directions: "Cómo llegar", googleMapView: "Ver en Google Maps", kakaoMapView: "Ver en Kakao Map",
    naverTip: "Naver Map es el mapa más preciso de Corea — la app está en inglés · 日本語 · 中文",
    routeSubtitle: "Consulta tu ruta antes de salir", otherMapApps: "Abrir con otra app de mapas",
    summaryTitle: "Resumen rápido", mentionedCount: (b, y) => `${b} blogs · ${y} videos`,
    influencerTitle: "Vídeos de YouTube relacionados", faqTitle: "Preguntas frecuentes", sourcesTitle: "Reseñas de blogs y YouTube",
    mentionUnit: "x", dataNote: "Las descripciones se muestran en inglés por ahora.", menuTitle: "Menú", menuHint: "Toca una foto para ver reseñas de ese plato",
    menuReviewTitle: "Reseñas de este plato",
    loading: "Cargando…", loadError: "No se pudieron cargar los datos. Verifica que el servidor esté en ejecución.",
    retry: "Reintentar", mockNotice: "Mostrando datos de ejemplo — añade claves API para ver resultados reales",
    mentionsLabel: "menciones", nearestStation: "Estación más cercana", transitDirections: "Llegar en transporte público",
  },
  fr: {
    tagline: "Blogs & YouTube", searchPlaceholder: "Rechercher par quartier, resto ou cuisine",
    myLocationSuffix: " ·Près de moi", locateTitle: "Actualiser ma position",
    searchResultPrefix: "« ", searchResultSuffix: " » — ", searchResultUnit: " résultats",
    noResults: "Aucun résultat correspondant.", noRegionData: "Aucun avis collecté pour ce quartier.",
    naverMapView: "Voir sur Naver Map", directions: "Itinéraire", googleMapView: "Voir sur Google Maps", kakaoMapView: "Voir sur Kakao Map",
    naverTip: "Naver Map est la carte la plus précise en Corée — l'appli est en anglais · 日本語 · 中文",
    routeSubtitle: "Vérifiez votre itinéraire avant de partir", otherMapApps: "Ouvrir avec une autre appli de cartes",
    summaryTitle: "Résumé", mentionedCount: (b, y) => `${b} blogs · ${y} vidéos`,
    influencerTitle: "Vidéos YouTube liées", faqTitle: "Questions fréquentes", sourcesTitle: "Avis blogs & YouTube",
    mentionUnit: "x", dataNote: "Les descriptions sont affichées en anglais pour l'instant.", menuTitle: "Menu", menuHint: "Touchez une photo pour voir les avis sur ce plat",
    menuReviewTitle: "Avis sur ce plat",
    loading: "Chargement…", loadError: "Impossible de charger les données. Vérifiez que le serveur est lancé.",
    retry: "Réessayer", mockNotice: "Données d'exemple — ajoutez des clés API pour voir les vrais résultats",
    mentionsLabel: "mentions", nearestStation: "Station la plus proche", transitDirections: "Y aller en transports",
  },
  de: {
    tagline: "Blog & YouTube", searchPlaceholder: "Suche nach Gegend, Restaurant oder Küche",
    myLocationSuffix: " ·In meiner Nähe", locateTitle: "Standort aktualisieren",
    searchResultPrefix: "„", searchResultSuffix: "“ — ", searchResultUnit: " Ergebnisse",
    noResults: "Keine passenden Ergebnisse.", noRegionData: "Für diese Gegend liegen noch keine Bewertungen vor.",
    naverMapView: "Auf Naver Map ansehen", directions: "Route", googleMapView: "Auf Google Maps ansehen", kakaoMapView: "Auf Kakao Map ansehen",
    naverTip: "Naver Map ist die genaueste Karte in Korea — die App unterstützt Englisch · 日本語 · 中文",
    routeSubtitle: "Prüfe deine Route vor der Abfahrt", otherMapApps: "Mit einer anderen Karten-App öffnen",
    summaryTitle: "Kurzzusammenfassung", mentionedCount: (b, y) => `${b} Blogs · ${y} Videos`,
    influencerTitle: "Ähnliche YouTube-Videos", faqTitle: "Häufige Fragen", sourcesTitle: "Blog- & YouTube-Bewertungen",
    mentionUnit: "x", dataNote: "Beschreibungen werden derzeit auf Englisch angezeigt.", menuTitle: "Menü", menuHint: "Tippe auf ein Foto, um Bewertungen zu diesem Gericht zu sehen",
    menuReviewTitle: "Bewertungen zu diesem Gericht",
    loading: "Wird geladen…", loadError: "Daten konnten nicht geladen werden. Prüfe, ob der Server läuft.",
    retry: "Erneut versuchen", mockNotice: "Beispieldaten — API-Schlüssel hinzufügen für echte Ergebnisse",
    mentionsLabel: "Erwähnungen", nearestStation: "Nächste Station", transitDirections: "Mit Bahn & Bus hinkommen",
  },
  vi: {
    tagline: "Blog & YouTube", searchPlaceholder: "Tìm theo khu vực, quán ăn hoặc món",
    myLocationSuffix: " ·Gần tôi", locateTitle: "Làm mới vị trí của tôi",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " kết quả",
    noResults: "Không có kết quả phù hợp.", noRegionData: "Khu vực này chưa có đánh giá nào.",
    naverMapView: "Xem trên Naver Map", directions: "Chỉ đường", googleMapView: "Xem trên Google Maps", kakaoMapView: "Xem trên Kakao Map",
    naverTip: "Naver Map là bản đồ chính xác nhất ở Hàn Quốc — ứng dụng hỗ trợ tiếng Anh · 日本語 · 中文",
    routeSubtitle: "Kiểm tra lộ trình trước khi đi", otherMapApps: "Mở bằng ứng dụng bản đồ khác",
    summaryTitle: "Tóm tắt nhanh", mentionedCount: (b, y) => `${b} blog · ${y} video`,
    influencerTitle: "Video YouTube liên quan", faqTitle: "Câu hỏi thường gặp", sourcesTitle: "Đánh giá blog & YouTube",
    mentionUnit: " lần", dataNote: "Mô tả quán hiện đang hiển thị bằng tiếng Anh.", menuTitle: "Thực đơn", menuHint: "Nhấn vào ảnh để xem đánh giá về món này",
    menuReviewTitle: "Đánh giá về món này",
    loading: "Đang tải…", loadError: "Không tải được dữ liệu. Hãy kiểm tra máy chủ.",
    retry: "Thử lại", mockNotice: "Đang hiển thị dữ liệu mẫu — thêm khóa API để xem kết quả thật",
    mentionsLabel: "lượt nhắc", nearestStation: "Ga gần nhất", transitDirections: "Đi bằng phương tiện công cộng",
  },
  th: {
    tagline: "บล็อกและ YouTube", searchPlaceholder: "ค้นหาตามพื้นที่ ร้านอาหาร หรือประเภทอาหาร",
    myLocationSuffix: " ·ใกล้ฉัน", locateTitle: "รีเฟรชตำแหน่งของฉัน",
    searchResultPrefix: "“", searchResultSuffix: "” — ผลลัพธ์ ", searchResultUnit: " แห่ง",
    noResults: "ไม่พบผลลัพธ์ที่ตรงกัน", noRegionData: "ยังไม่มีรีวิวที่รวบรวมสำหรับพื้นที่นี้",
    naverMapView: "ดูใน Naver Map", directions: "นำทาง", googleMapView: "ดูใน Google Maps", kakaoMapView: "ดูใน Kakao Map",
    naverTip: "Naver Map แม่นยำที่สุดในเกาหลี — แอปรองรับภาษาอังกฤษ · 日本語 · 中文",
    routeSubtitle: "ตรวจสอบเส้นทางก่อนออกเดินทาง", otherMapApps: "เปิดด้วยแอปแผนที่อื่น",
    summaryTitle: "สรุปโดยย่อ", mentionedCount: (b, y) => `บล็อก ${b} · YouTube ${y}`,
    influencerTitle: "วิดีโอ YouTube ที่เกี่ยวข้อง", faqTitle: "คำถามที่พบบ่อย", sourcesTitle: "รีวิวบล็อก & YouTube",
    mentionUnit: " ครั้ง", dataNote: "คำอธิบายร้านค้าตอนนี้แสดงเป็นภาษาอังกฤษ", menuTitle: "เมนู", menuHint: "แตะรูปเพื่อดูรีวิวเมนูนี้",
    menuReviewTitle: "รีวิวเมนูนี้",
    loading: "กำลังโหลด…", loadError: "โหลดข้อมูลไม่สำเร็จ โปรดตรวจสอบว่าเซิร์ฟเวอร์ทำงานอยู่",
    retry: "ลองอีกครั้ง", mockNotice: "กำลังแสดงข้อมูลตัวอย่าง — ตั้งค่าคีย์ API เพื่อดูผลลัพธ์จริง",
    mentionsLabel: "ครั้ง", nearestStation: "สถานีที่ใกล้ที่สุด", transitDirections: "เดินทางด้วยขนส่งสาธารณะ",
  },
  ru: {
    tagline: "Блоги и YouTube", searchPlaceholder: "Поиск по району, ресторану или кухне",
    myLocationSuffix: " ·Рядом со мной", locateTitle: "Обновить моё местоположение",
    searchResultPrefix: "«", searchResultSuffix: "» — результатов: ", searchResultUnit: "",
    noResults: "Совпадений не найдено.", noRegionData: "Для этого района пока нет отзывов.",
    naverMapView: "Открыть в Naver Map", directions: "Маршрут", googleMapView: "Открыть в Google Maps", kakaoMapView: "Открыть в Kakao Map",
    naverTip: "Naver Map — самая точная карта в Корее; приложение на английском · 日本語 · 中文",
    routeSubtitle: "Проверьте маршрут перед выездом", otherMapApps: "Открыть в другом картографическом приложении",
    summaryTitle: "Краткое описание", mentionedCount: (b, y) => `Блогов: ${b} · Видео: ${y}`,
    influencerTitle: "Похожие видео на YouTube", faqTitle: "Частые вопросы", sourcesTitle: "Обзоры блогов и YouTube",
    mentionUnit: " раз", dataNote: "Описания заведений пока отображаются на английском.", menuTitle: "Меню", menuHint: "Нажмите на фото, чтобы увидеть отзывы об этом блюде",
    menuReviewTitle: "Отзывы об этом блюде",
    loading: "Загрузка…", loadError: "Не удалось загрузить данные. Убедитесь, что сервер запущен.",
    retry: "Повторить", mockNotice: "Показаны примеры данных — добавьте API-ключи для реальных результатов",
    mentionsLabel: "упоминаний", nearestStation: "Ближайшая станция", transitDirections: "Маршрут на транспорте",
  },
  id: {
    tagline: "Blog & YouTube", searchPlaceholder: "Cari berdasarkan area, restoran, atau jenis masakan",
    myLocationSuffix: " ·Dekat saya", locateTitle: "Perbarui lokasi saya",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " hasil",
    noResults: "Tidak ada hasil yang cocok.", noRegionData: "Belum ada ulasan yang terkumpul untuk area ini.",
    naverMapView: "Lihat di Naver Map", directions: "Petunjuk arah", googleMapView: "Lihat di Google Maps", kakaoMapView: "Lihat di Kakao Map",
    naverTip: "Naver Map adalah peta paling akurat di Korea — aplikasinya mendukung bahasa Inggris · 日本語 · 中文",
    routeSubtitle: "Periksa rute Anda sebelum berangkat", otherMapApps: "Buka dengan aplikasi peta lain",
    summaryTitle: "Ringkasan singkat", mentionedCount: (b, y) => `${b} blog · ${y} video`,
    influencerTitle: "Video YouTube terkait", faqTitle: "Pertanyaan umum", sourcesTitle: "Ulasan blog & YouTube",
    mentionUnit: "x", dataNote: "Deskripsi tempat saat ini ditampilkan dalam bahasa Inggris.", menuTitle: "Menu", menuHint: "Ketuk foto untuk melihat ulasan menu ini",
    menuReviewTitle: "Ulasan untuk menu ini",
    loading: "Memuat…", loadError: "Gagal memuat data. Pastikan server berjalan.",
    retry: "Coba lagi", mockNotice: "Menampilkan data contoh — tambahkan kunci API untuk hasil nyata",
    mentionsLabel: "sebutan", nearestStation: "Stasiun terdekat", transitDirections: "Naik transportasi umum",
  },
};

// 색상은 CSS 변수를 통해 지정 — 라이트/다크 테마 전환 시 자동으로 바뀐다 (<style> 참고)
const COLORS = {
  ink: "var(--ink)", paper: "var(--paper)", soft: "var(--soft)",
  pink: "var(--pink)", pinkSoft: "var(--pink-soft)", gray: "var(--gray)", border: "var(--border)",
};

// 🚌 ── 서울 버스 실시간 도착: 말 사전과 도우미 ───────────────────────────
//
// 왜 STRINGS 안이 아니라 따로 두나 — STRINGS 는 언어 하나가 **한 줄**이라
// 12곳에 프로그램으로 칸을 끼워 넣다가 엉뚱한 자리에 박히는 사고가 이 저장소에
// 이미 있었다(seed.js 메뉴 칸 2,148개). 버스 말만 한 곳에 모아 두면 눈으로 검산된다.
// 규칙은 STRINGS 와 같다 — **번역이 없는 언어는 영어로** 대신 보여 준다.
const BUS_TEXT = {
  ko: { open: "지금 버스 보기", close: "버스 정보 닫기", loading: "불러오는 중…",
        noStop: "근처에 버스 정류소가 없어요", error: "지금은 버스 정보를 못 불러와요",
        soon: "곧 도착", waiting: "출발대기", ended: "운행종료",
        min: (n) => `${n}분 후`, away: (n) => `${n}정거장 전`,
        updated: "업데이트", last: "막차", meters: (m) => `${m}m`,
        next: "다음", opposite: "길 건너편", legend: "파랑 간선 · 초록 지선·마을 · 빨강 광역 · 노랑 공항·순환" },
  en: { open: "See buses now", close: "Hide buses", loading: "Loading…",
        noStop: "No bus stop nearby", error: "Bus info is unavailable right now",
        soon: "Arriving", waiting: "Waiting to depart", ended: "Service ended",
        min: (n) => `${n} min`, away: (n) => `${n} stops away`,
        updated: "Updated", last: "Last bus", meters: (m) => `${m}m`,
        next: "next", opposite: "Opposite side of the street",
        legend: "Blue main · Green local · Red express · Yellow airport/circular" },
  ja: { open: "今のバスを見る", close: "バス情報を閉じる", loading: "読み込み中…",
        noStop: "近くにバス停がありません", error: "今はバス情報を取得できません",
        soon: "まもなく到着", waiting: "出発待ち", ended: "運行終了",
        min: (n) => `${n}分後`, away: (n) => `${n}つ前`,
        updated: "更新", last: "最終バス", meters: (m) => `${m}m`,
        next: "次", opposite: "道路の反対側", legend: "青 幹線 · 緑 支線・村 · 赤 広域 · 黄 空港・循環" },
  zh: { open: "查看实时公交", close: "收起公交信息", loading: "加载中…",
        noStop: "附近没有公交站", error: "暂时无法获取公交信息",
        soon: "即将到站", waiting: "等待发车", ended: "已收班",
        min: (n) => `${n}分钟后`, away: (n) => `还有${n}站`,
        updated: "更新", last: "末班车", meters: (m) => `${m}米`,
        next: "下一班", opposite: "马路对面", legend: "蓝 干线 · 绿 支线·村庄 · 红 广域 · 黄 机场·循环" },
  zhTW: { open: "查看即時公車", close: "收起公車資訊", loading: "載入中…",
        noStop: "附近沒有公車站", error: "目前無法取得公車資訊",
        soon: "即將到站", waiting: "等待發車", ended: "已收班",
        min: (n) => `${n}分鐘後`, away: (n) => `還有${n}站`,
        updated: "更新", last: "末班車", meters: (m) => `${m}公尺`,
        next: "下一班", opposite: "馬路對面", legend: "藍 幹線 · 綠 支線·村莊 · 紅 廣域 · 黃 機場·循環" },
  es: { open: "Ver autobuses ahora", close: "Ocultar autobuses", loading: "Cargando…",
        noStop: "No hay parada de autobús cerca", error: "Ahora no se puede cargar la info de autobuses",
        soon: "Llegando", waiting: "Esperando salida", ended: "Servicio terminado",
        min: (n) => `${n} min`, away: (n) => `a ${n} paradas`,
        updated: "Actualizado", last: "Último autobús", meters: (m) => `${m} m`,
        next: "sig.", opposite: "Al otro lado de la calle",
        legend: "Azul troncal · Verde local · Rojo exprés · Amarillo aeropuerto/circular" },
  fr: { open: "Voir les bus maintenant", close: "Masquer les bus", loading: "Chargement…",
        noStop: "Aucun arrêt de bus à proximité", error: "Info bus indisponible pour le moment",
        soon: "Arrive", waiting: "En attente de départ", ended: "Service terminé",
        min: (n) => `${n} min`, away: (n) => `à ${n} arrêts`,
        updated: "Mis à jour", last: "Dernier bus", meters: (m) => `${m} m`,
        next: "suiv.", opposite: "De l'autre côté de la rue",
        legend: "Bleu principal · Vert local · Rouge express · Jaune aéroport/circulaire" },
  de: { open: "Busse jetzt ansehen", close: "Busse ausblenden", loading: "Wird geladen…",
        noStop: "Keine Bushaltestelle in der Nähe", error: "Bus-Infos sind gerade nicht verfügbar",
        soon: "Kommt gleich", waiting: "Wartet auf Abfahrt", ended: "Betrieb beendet",
        min: (n) => `${n} Min`, away: (n) => `${n} Haltestellen entfernt`,
        updated: "Aktualisiert", last: "Letzter Bus", meters: (m) => `${m} m`,
        next: "nächster", opposite: "Auf der anderen Straßenseite",
        legend: "Blau Haupt · Grün lokal · Rot Express · Gelb Flughafen/Ring" },
  vi: { open: "Xem xe buýt ngay", close: "Ẩn xe buýt", loading: "Đang tải…",
        noStop: "Không có trạm xe buýt gần đây", error: "Hiện chưa tải được thông tin xe buýt",
        soon: "Sắp đến", waiting: "Chờ khởi hành", ended: "Đã ngừng chạy",
        min: (n) => `${n} phút`, away: (n) => `còn ${n} trạm`,
        updated: "Cập nhật", last: "Chuyến cuối", meters: (m) => `${m}m`,
        next: "chuyến sau", opposite: "Bên kia đường",
        legend: "Xanh dương tuyến chính · Xanh lá nội khu · Đỏ tốc hành · Vàng sân bay/vòng" },
  th: { open: "ดูรถเมล์ตอนนี้", close: "ปิดข้อมูลรถเมล์", loading: "กำลังโหลด…",
        noStop: "ไม่มีป้ายรถเมล์ใกล้เคียง", error: "ตอนนี้ยังดึงข้อมูลรถเมล์ไม่ได้",
        soon: "กำลังมาถึง", waiting: "รอออกรถ", ended: "หมดรอบแล้ว",
        min: (n) => `${n} นาที`, away: (n) => `อีก ${n} ป้าย`,
        updated: "อัปเดต", last: "รถเที่ยวสุดท้าย", meters: (m) => `${m} ม.`,
        next: "คันถัดไป", opposite: "ฝั่งตรงข้ามถนน",
        legend: "น้ำเงิน สายหลัก · เขียว สายรอง · แดง ด่วน · เหลือง สนามบิน/วงกลม" },
  ru: { open: "Автобусы сейчас", close: "Скрыть автобусы", loading: "Загрузка…",
        noStop: "Рядом нет остановки", error: "Сейчас не удаётся загрузить данные об автобусах",
        soon: "Подъезжает", waiting: "Ожидает отправления", ended: "Движение закончено",
        min: (n) => `${n} мин`, away: (n) => `через ${n} ост.`,
        updated: "Обновлено", last: "Последний автобус", meters: (m) => `${m} м`,
        next: "след.", opposite: "На другой стороне улицы",
        legend: "Синий основной · Зелёный местный · Красный экспресс · Жёлтый аэропорт/кольцо" },
  id: { open: "Lihat bus sekarang", close: "Sembunyikan bus", loading: "Memuat…",
        noStop: "Tidak ada halte bus di dekat sini", error: "Info bus belum bisa dimuat sekarang",
        soon: "Segera tiba", waiting: "Menunggu berangkat", ended: "Layanan berakhir",
        min: (n) => `${n} mnt`, away: (n) => `${n} halte lagi`,
        updated: "Diperbarui", last: "Bus terakhir", meters: (m) => `${m} m`,
        next: "berikutnya", opposite: "Di seberang jalan",
        legend: "Biru utama · Hijau lokal · Merah ekspres · Kuning bandara/lingkar" },
};
const busT = (lang) => BUS_TEXT[lang] || BUS_TEXT.en;

// 🎨 노선 종류별 배지 색 — 서울 버스 표지판과 같은 색이라야 손님이 알아본다.
//    1 공항(노랑) · 2 마을(초록) · 3 간선(파랑) · 4 지선(초록) · 5 순환(노랑) · 6 광역(빨강)
const BUS_BADGE = {
  1: { bg: "#F5A623", fg: "#1A1000" }, 2: { bg: "#33A23D", fg: "#fff" },
  3: { bg: "#155DFC", fg: "#fff" },    4: { bg: "#33A23D", fg: "#fff" },
  5: { bg: "#F5A623", fg: "#1A1000" }, 6: { bg: "#D93025", fg: "#fff" },
};
const busBadge = (routeType) => BUS_BADGE[Number(routeType)] || { bg: "#8A8A8A", fg: "#fff" };

/**
 * 🔤 **한글을 로마자로.** 국어의 로마자 표기법(문화체육관광부 고시)을 따른다.
 *
 * 왜 필요한가 (2026-09-28 사장님 지적: "이정도 번역으로 관광객이 알아볼수 있을까") —
 * 버스에서 **가장 중요한 건 방향**이다. 번호가 맞아도 반대로 가면 엉뚱한 데로 간다.
 * 그런데 방향(「→ 청량리」)과 정류소 이름이 한글뿐이라 손님이 못 읽었다.
 *
 * ⚠️ **정확한 공식 표기가 아니라 「읽을 수 있게」 돕는 것이다.** 그래서 한글을
 *    지우지 않고 **옆에 괄호로 곁들인다** — 표지판과 맞춰 보는 건 한글이 낫고,
 *    입으로 말하는 건 로마자가 낫다.
 *
 * 소리 바뀜은 실제로 자주 걸리는 네 가지만 넣었다. 이것만으로 서울 지명 대부분이
 * 공식 표기와 같아진다 — 청량리 Cheongnyangni · 왕십리 Wangsimni · 종로 Jongno · 신림 Sillim.
 *   ① 받침 + 초성 ㅇ → 받침이 넘어간다(연음)
 *   ② ㄴ/ㄹ + ㄹ → ll
 *   ③ ㅇ·ㅁ·ㄱ·ㅂ 받침 + ㄹ → ㄹ이 n 으로
 *   ④ ㄱ·ㄷ·ㅂ 받침 + ㄴ·ㅁ → 받침이 ng·n·m 으로(비음화)
 */
const RR_CHO  = ["g","kk","n","d","tt","r","m","b","pp","s","ss","","j","jj","ch","k","t","p","h"];
const RR_JUNG = ["a","ae","ya","yae","eo","e","yeo","ye","o","wa","wae","oe","yo","u","wo","we","wi","yu","eu","ui","i"];
const RR_JONG = ["","k","k","k","n","n","n","t","l","k","m","l","l","l","p","l","m","p","p","t","t","ng","t","t","k","t","p","t"];
const RR_LIAI = ["","g","kk","ks","n","nj","n","d","r","lg","lm","lb","ls","lt","lp","r","m","b","ps","s","ss","ng","j","ch","k","t","p",""];
const RR_K = new Set([1, 2, 3, 9, 24]);          // ㄱ 소리로 끝나는 받침
const RR_T = new Set([7, 19, 20, 22, 23, 25, 27]); // ㄷ 소리
const RR_P = new Set([17, 18, 26]);              // ㅂ 소리
const RR_NASAL_R = new Set([21, 16, 1, 2, 3, 9, 24, 17, 18, 26]);

function romanizeKo(text) {
  const src = String(text || "");
  if (!/[가-힣]/.test(src)) return "";            // 한글이 없으면 옮길 것도 없다
  const syl = [];
  for (const ch of src) {
    const c = ch.codePointAt(0);
    if (c >= 0xac00 && c <= 0xd7a3) {
      const i = c - 0xac00;
      syl.push({ cho: Math.floor(i / 588), jung: Math.floor((i % 588) / 28), jong: i % 28 });
    } else syl.push({ raw: ch });
  }
  const coda = syl.map((s) => (s.raw !== undefined ? null : s.jong));
  const onset = syl.map((s) => (s.raw !== undefined ? null : s.cho));
  for (let i = 1; i < syl.length; i++) {
    const prev = syl[i - 1], cur = syl[i];
    if (prev.raw !== undefined || cur.raw !== undefined) continue;
    const pf = coda[i - 1];
    if (pf !== 0 && cur.cho === 11) { onset[i] = "@" + RR_LIAI[pf]; coda[i - 1] = 0; continue; }
    if (cur.cho === 5) {                                   // 초성 ㄹ
      if (pf === 4 || pf === 8) { coda[i - 1] = 8; onset[i] = "@l"; }
      else if (RR_NASAL_R.has(pf)) {
        onset[i] = "@n";
        if (RR_K.has(pf)) coda[i - 1] = 21;
        else if (RR_P.has(pf)) coda[i - 1] = 16;
      }
    } else if (cur.cho === 2 || cur.cho === 6) {           // 초성 ㄴ·ㅁ
      if (pf === 8) onset[i] = "@l";
      else if (RR_K.has(pf)) coda[i - 1] = 21;
      else if (RR_T.has(pf)) coda[i - 1] = 4;
      else if (RR_P.has(pf)) coda[i - 1] = 16;
    }
  }
  let out = "";
  for (let i = 0; i < syl.length; i++) {
    const s = syl[i];
    if (s.raw !== undefined) { out += s.raw; continue; }
    const on = typeof onset[i] === "string" ? onset[i].slice(1) : RR_CHO[onset[i]];
    out += on + RR_JUNG[s.jung] + RR_JONG[coda[i]];
  }
  return out.replace(/(^|[\s·-])([a-z])/g, (m, a, c) => a + c.toUpperCase());
}

/** 한글 옆에 로마자를 괄호로. 한국어 화면에서는 한글만 둔다. */
function withRoman(ko, lang) {
  const s = String(ko || "").trim();
  if (!s || lang === "ko") return s;
  const r = romanizeKo(s);
  return r && r !== s ? `${s} (${r})` : s;
}

/**
 * 🚌 **도착 문구를 손님 말로 바꾼다.**
 *
 * 서울시는 한글로만 준다 — "곧 도착" · "3분22초후[2번째 전]" · "출발대기" · "운행종료".
 * 🚨 **모르는 모양은 한글 그대로 둔다.** 억지로 옮기면 없는 뜻을 지어내게 된다
 *    (이 저장소 제1원칙: 빈 칸이 틀린 정보보다 낫다).
 */
function busArrivalText(msg, lang) {
  const b = busT(lang);
  const s = String(msg || "").trim();
  if (!s) return "";
  if (lang === "ko") return s;               // 한국어면 원문이 제일 정확하다
  if (s.includes("곧 도착")) return b.soon;
  if (s.includes("출발대기")) return b.waiting;
  if (s.includes("운행종료")) return b.ended;
  const m = s.match(/(\d+)\s*분/);
  if (m) {
    // ⏱️ 초까지 세어 반올림한다. 「12분43초」를 12분이라고 하면 손님이 한 대를 놓친다.
    const sec = s.match(/분\s*(\d+)\s*초/);
    const mins = Number(m[1]) + (sec && Number(sec[1]) >= 30 ? 1 : 0);
    const away = s.match(/\[(\d+)번째\s*전\]/);
    return away ? `${b.min(mins)} · ${b.away(away[1])}` : b.min(mins);
  }
  return s;                                   // 모르는 모양 → 한글 그대로
}

/**
 * 🚌➡️ **다음 차**(서울시 arrmsg2). 「지금 뛰어야 하나, 다음 걸 타도 되나」를 가른다.
 *
 * 첫 차와 달리 **시간만 짧게** 뽑는다 — 「몇 정거장 전」까지 넣으면 윗줄이 넘친다.
 * 🚨 시간이 아닌 것(출발대기·운행종료·모르는 모양)은 **아무것도 안 보여 준다.**
 *    첫 차(msg1)는 한글 원문을 그대로 두는 게 낫지만, 이건 곁다리라 긴 말이 들어오면
 *    윗줄이 두 줄로 갈라진다(2026-09-28에 「next Waiting to depart」로 실제 그랬다).
 *    없는 것을 지어내지 않는 것과, 애매한 것을 비워 두는 것은 같은 규칙이다.
 */
function busNextBrief(msg, lang) {
  const b = busT(lang);
  const s = String(msg || "").trim();
  if (!s || /운행종료|출발대기/.test(s)) return "";
  if (s.includes("곧 도착")) return b.soon;    // 이건 짧고, 두 대가 붙어 오는 뜻이다
  const m = s.match(/(\d+)\s*분/);
  if (!m) return "";
  const sec = s.match(/분\s*(\d+)\s*초/);
  return b.min(Number(m[1]) + (sec && Number(sec[1]) >= 30 ? 1 : 0));
}

/**
 * 🕛 **막차 시각을 사람이 읽는 꼴로.** 서울시는 「2320」처럼 네 자리로 준다 —
 *    그대로 두면 시각인지 버스 번호인지 헷갈린다(2026-09-28 사장님 지적).
 *    🚨 네 자리 시각꼴이 아닌 값은 **손대지 않는다.** 모르는 값을 바꾸면 없는 뜻이 생긴다.
 */
function busLastTime(v) {
  const s = String(v ?? "").trim();
  const m = s.match(/^(\d{2})(\d{2})$/);
  if (!m) return s;                                   // 이미 23:20 이거나, 모르는 꼴
  const [, hh, mm] = m;
  if (Number(hh) > 29 || Number(mm) > 59) return s;    // 25시·26시 표기는 실제로 쓰인다
  return `${hh}:${mm}`;
}

// 🕒 **같은 가게를 30초 안에 다시 누르면 서버를 또 부르지 않는다.**
//    서울시 API 는 하루 약 1,000회 한도다. 손님이 접었다 폈다 하는 것만으로
//    한도를 태우면 안 된다.
const BUS_CACHE = new Map(); // 가게 id → { at: 잰 시각, data }
const BUS_CACHE_MS = 30000;

// 테마 자동 감지: 저장된 선택 → 기기의 다크모드 설정 순서
function detectTheme() {
  try {
    const saved = localStorage.getItem("kfood-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch (e) {}
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// Real search totals can be large (e.g. 34,512), so add thousands separators
function fmtCount(n) {
  return typeof n === "number" ? n.toLocaleString() : n;
}

function openNaverMap(query, mode, coords, displayName, origin) {
  // 🔤 목적지 **표시 이름** (2026-08-03 사용자 지시 "한글을 모르니 최소한 영어 표기로").
  //    좌표가 있으면 dname은 표시용일 뿐이라 보는 언어의 표기(영어 등)를 쓴다.
  //    좌표가 없으면 이름으로 '검색'해야 하므로 한글 상호를 그대로 쓴다 — 영어 표기로는
  //    네이버가 그 가게를 못 찾는다(정확도가 읽기 편함보다 먼저다).
  const enc = encodeURIComponent(query);
  const encDisplay = encodeURIComponent(displayName || query);
  // 📍 좌표가 있으면 목적지를 **확정해서** 연다 (2026-08-03 사용자 지시 "목적지가 정해지게").
  //    dname만 주면 네이버 앱이 도착지 입력 화면을 띄워 손님이 직접 골라야 했다.
  //    dlat/dlng가 붙으면 도착지가 바로 찍힌다. 좌표는 fetch-coords가 상호+동네 대조를
  //    통과시킨 것만 저장한다 — 틀린 좌표는 손님을 엉뚱한 곳으로 데려간다.
  const hasCoords = coords && coords.lat && coords.lng;
  // 🅾️ **출발지도 확정해서 연다** (2026-08-27 사용자 요청 — 참고 화면처럼 "출발·도착이
  //    이미 찍힌" 길찾기 결과를 바로 보여준다. 코스(일정) 화면에서 이전 정거장을 출발지로
  //    넘긴다. 없으면(코스 첫 곳) 예전처럼 네이버 앱이 현재 위치를 출발지로 자동 채운다.
  const hasOriginCoords = origin && origin.lat && origin.lng;
  const sParam = hasOriginCoords ? `slat=${origin.lat}&slng=${origin.lng}&sname=${encodeURIComponent(origin.name || "")}&` : "";
  const sSeg = hasOriginCoords ? `${origin.lng},${origin.lat},${encodeURIComponent(origin.name || "")}` : "-";
  const appScheme =
    mode === "route"
      ? hasCoords
        ? `nmap://route/public?${sParam}dlat=${coords.lat}&dlng=${coords.lng}&dname=${encDisplay}&appname=com.dongnehanip.app`
        : `nmap://route/public?dname=${enc}&appname=com.dongnehanip.app`
      : `nmap://search?query=${enc}&appname=com.dongnehanip.app`;
  // 웹 예비도 좌표가 있으면 길찾기 화면으로 바로 (없으면 검색 화면)
  const webFallback =
    mode === "route" && hasCoords
      ? `https://map.naver.com/p/directions/${sSeg}/${coords.lng},${coords.lat},${encDisplay}/-/transit`
      : `https://map.naver.com/v5/search/${enc}`;
  const start = Date.now();
  window.location.href = appScheme;
  // 🚨 **예비 화면은 '새 창'이 아니라 '이동'으로 연다** (2026-08-06 — 링크가 안 열린다는 제보).
  //
  //    예전에는 `window.open(webFallback, "_blank")`였다. 그런데 이 줄은 **누른 순간이 아니라
  //    1.2초 뒤 타이머 안에서** 돈다 — 그 시점엔 브라우저가 보기에 손가락이 시킨 일이 아니라서
  //    **팝업으로 판단해 막는다.** 크롬은 주소창에 작은 표시만 띄우고, 사파리는 조용히 삼킨다.
  //    → 네이버 지도 앱이 없는 손님에게는 **단추를 눌러도 아무 일도 안 일어났다.**
  //
  //    ⚠️ 이게 몇 명에게나 해당되나: 이 앱은 **외국인 손님**이 쓴다. 네이버 지도 앱을 미리
  //       깔고 오는 사람은 드물다. 즉 소수의 예외가 아니라 **기본 경로가 막혀 있었다.**
  //       게다가 naverPlaceId가 있는 곳이 16,309곳 중 33곳뿐이라, '메뉴 보기'도 결국
  //       이 함수로 떨어진다 — 지도·길찾기·메뉴 세 단추가 한꺼번에 먹통이었다.
  //
  //    같은 탭 '이동'은 팝업이 아니라서 막히지 않는다. 앱이 열렸으면 화면이 가려지므로
  //    (document.hidden) 이동하지 않는다 — 앱으로 가는 길은 그대로다.
  //    🙅 여기서 새 탭을 미리 열어 두는 수법(window.open("") 먼저)은 쓰지 않는다:
  //       빈 탭이 앞으로 나오면서 **원래 탭이 뒤로 밀려 앱 열기 자체가 안 먹는다.**
  setTimeout(() => {
    if (Date.now() - start < 2200 && !document.hidden) {
      window.location.href = webFallback;
    }
  }, 1200);
}

// 🗺️ 코스(일정)마다 네이버 하나만 있던 길찾기 버튼에 카카오·구글을 나란히 추가한다
// (2026-08-27 사용자 요청 — koreatravel.guru 같은 여행 일정 사이트들이 정거장마다
// "NAVER · KAKAO · GOOGLE" 링크를 나란히 주는 방식 참고). 자체 길찾기(도보·대중교통
// 경로 계산)는 만들지 않는다 — 지도 3사에 넘기는 게 우리가 할 수 있는 최선이다.
// 카카오맵은 한국 서비스라 검색어도 한글 상호를 그대로 쓴다(좌표 없을 때).
// origin이 있으면(좌표 필요) link/from/…/to/…로 출발·도착을 둘 다 확정해서 연다
// (2026-08-27 — 코스 화면에서 이전 정거장을 출발지로 넘긴다).
function kakaoMapRouteUrl(name, region, coords, origin) {
  const hasOriginCoords = origin && origin.lat && origin.lng;
  if (hasOriginCoords && coords && coords.lat && coords.lng) {
    return `https://map.kakao.com/link/from/${encodeURIComponent(origin.name || "")},${origin.lat},${origin.lng}/to/${encodeURIComponent(name)},${coords.lat},${coords.lng}`;
  }
  if (coords && coords.lat && coords.lng) {
    return `https://map.kakao.com/link/to/${encodeURIComponent(name)},${coords.lat},${coords.lng}`;
  }
  return kakaoMapSearchUrl(name, region);
}
// 구글맵은 외국인 관광객 대상이라 영어 표기를 쓴다(좌표 없을 때) — gmapsTransit과 같은 규칙.
function googleMapRouteUrl(name, region, coords, origin) {
  const dest = coords && coords.lat && coords.lng
    ? `${coords.lat},${coords.lng}`
    : encodeURIComponent(`${name} ${region} Korea`);
  const hasOriginCoords = origin && origin.lat && origin.lng;
  const originParam = hasOriginCoords ? `&origin=${origin.lat},${origin.lng}` : "";
  return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${dest}&travelmode=transit`;
}

// 언급 수 배지 — 타베로그의 점수처럼 "이 앱의 핵심 숫자"로 크게 강조한다
//
// 🚨 **이 숫자는 눌러서 설명이 열려야 한다** (2026-09-10, 외부 경쟁력 평가에서 지적).
//    평가자가 "'61,096 언급'의 출처와 계산 방법이 명확하지 않다"고 적었는데,
//    설명은 12개 언어로 **이미 있었다**(MENTION_INFO). 정렬 줄 옆 ⓘ 단추에만 달려
//    있어서 못 찾은 것이다 — 없는 게 아니라 **안 보이는** 문제였다.
//    이 앱이 별점 대신 내놓는 유일한 근거인데 근거의 근거를 못 찾으면 숫자를 못 믿는다.
//    그래서 숫자 자체에 ⓘ를 붙이고, 그 자리를 누르면 바로 설명이 열리게 한다.
//    ⚠️ 카드를 누르면 가게 화면이 열리므로 **stopPropagation이 반드시 필요하다** —
//       안 그러면 설명 대신 가게 화면이 열려 더 헷갈린다.
function StampBadge({ blogCount, ytCount, lang, narrow, onExplain }) {
  const total = blogCount + ytCount;
  // "0 언급"은 자랑이 아니라 흠으로 보인다 — 아직 안 센 곳이나 한강공원처럼
  // 애초에 언급 수로 줄 세울 대상이 아닌 곳이 그렇다. 0이면 배지를 아예 안 그린다 (2026-07-26).
  if (!total) return null;
  // 🔢 **언급 수는 2열에서도 그대로 둔다** (2026-08-01 사용자 지시: "언급수 유지").
  //    이 앱이 별점 대신 내놓는 유일한 근거라 카드가 좁아졌다고 뺄 수 없다. 크기만 줄인다.
  const box = { top: narrow ? 7 : 10, left: narrow ? 7 : 10, gap: narrow ? 3 : 5, borderRadius: 999, padding: narrow ? "3px 8px" : "5px 12px", background: COLORS.pink, color: "#FFFFFF", boxShadow: "0 2px 8px rgba(218,41,28,0.35)" };
  const inner = (
    <>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: narrow ? 12 : 15, fontWeight: 700 }}>{fmtCount(total)}</span>
      <span style={{ fontSize: narrow ? 8.5 : 10, fontWeight: 700 }}>{STRINGS[lang].mentionsLabel}</span>
      {onExplain && <span aria-hidden="true" style={{ fontSize: narrow ? 8.5 : 10, opacity: 0.75, marginLeft: 1 }}>ⓘ</span>}
    </>
  );
  if (!onExplain) return <div className="absolute flex items-baseline" style={box}>{inner}</div>;
  return (
    <button
      type="button"
      className="absolute flex items-baseline"
      aria-label={mentionInfoText(lang).title}
      title={mentionInfoText(lang).title}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); onExplain(); }}
      style={{ ...box, border: "none", cursor: "pointer", font: "inherit" }}
    >
      {inner}
    </button>
  );
}

// 🏅 인증 배지 줄 (미쉐린·백년가게 등). awards 배열이 있을 때만 렌더. compact=목록 카드용 작게.
function AwardBadges({ awards, lang, compact }) {
  if (!awards || awards.length === 0) return null;
  return (
    <div className="flex items-center" style={{ gap: 5, flexWrap: "wrap", marginTop: compact ? 5 : 0 }}>
      {awards.map((k) => {
        const d = awardDef(k);
        if (!d) return null;
        return (
          <span key={k} className="flex items-center" style={{ gap: 3, borderRadius: 999, padding: compact ? "2px 8px" : "4px 10px", background: d.bg, color: "#fff", fontSize: compact ? 9.5 : 11, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap" }}>
            <span style={{ fontSize: compact ? 9.5 : 11 }}>{d.emoji}</span>{awardLabel(k, lang)}
          </span>
        );
      })}
    </div>
  );
}

// 🏆 "3대 맛집" 배지 — 널리 통용되는 목록(예: "전국 3대 빵집", "서울 3대 평양냉면")에 오른 곳.
// seed의 bigThree: [{ title, titleEn }] 배열 사용. 한국어는 title, 그 외 언어는 titleEn 표기.
function BigThreeBadges({ bigThree, lang, compact }) {
  if (!bigThree || bigThree.length === 0) return null;
  return (
    <div className="flex items-center" style={{ gap: 5, flexWrap: "wrap", marginTop: compact ? 5 : 0 }}>
      {bigThree.map((b, i) => (
        <span key={i} className="flex items-center" style={{ gap: 3, borderRadius: 999, padding: compact ? "2px 8px" : "4px 10px", background: "#8E6A00", color: "#fff", fontSize: compact ? 9.5 : 11, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap" }}>
          <span style={{ fontSize: compact ? 9.5 : 11 }}>🏆</span>{lang === "ko" ? b.title : (b.titleEn || b.title)}
        </span>
      ))}
    </div>
  );
}

function RatingStars({ rating }) {
  return (
    <div className="flex items-center" style={{ gap: 3 }}>
      <span style={{ color: COLORS.ink, fontSize: 12 }}>★</span>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, fontWeight: 700, color: COLORS.ink }}>{rating.toFixed(1)}</span>
    </div>
  );
}

function SourceChip({ source }) {
  const isYt = source.type === "youtube";
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer"
      className="flex items-center shrink-0" style={{ gap: 6, borderRadius: 999, padding: "6px 12px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, textDecoration: "none", maxWidth: 260 }}>
      <span style={{ fontSize: 12, color: isYt ? COLORS.pink : COLORS.gray }}>{isYt ? "▶" : "✎"}</span>
      <span style={{ fontSize: 11.5, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{source.title}</span>
      <span style={{ fontSize: 11.5, color: COLORS.gray }}>↗</span>
    </a>
  );
}

// 구독자 수를 짧게 표기 (1,200,000 → 1.2M, 12,000 → 12K). 국제적으로 통용되는 M/K 사용.
function compactSubs(n) {
  if (!n || n < 1000) return n ? String(n) : "";
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
  return Math.round(n / 1e3) + "K";
}

// 실제 유튜브 영상 한 개를 보여주는 칩 (예전 '인플루언서' 칩 대체).
// 유튜버 채널 이름을 크게, 영상 제목을 작게, 구독자 수 배지, 누르면 실제 유튜브로 이동.
function VideoChip({ video, featured }) {
  const subs = compactSubs(video.subscriberCount);
  return (
    <a href={video.url} target="_blank" rel="noopener noreferrer"
      className="flex items-center w-full" style={{ gap: 10, borderRadius: 16, padding: "10px 12px", background: featured ? COLORS.pinkSoft : COLORS.paper, border: featured ? `2px solid ${COLORS.pink}` : `1px solid ${COLORS.border}`, textDecoration: "none" }}>
      <span className="shrink-0" style={{ color: COLORS.pink, fontSize: 13 }}>{featured ? "📺" : "▶"}</span>
      <div style={{ minWidth: 0, flex: 1 }}>
        {video.channel && (
          <div className="flex items-center" style={{ gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{video.channel}</span>
            {subs && (
              <span className="shrink-0" style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.pink, background: COLORS.pinkSoft, borderRadius: 999, padding: "1px 7px", fontFamily: "'Noto Sans KR', sans-serif" }}>👤 {subs}</span>
            )}
            {/* 쇼츠 표시 (2026-07-26) — 저장된 영상의 65%가 쇼츠라, 눌렀을 때 30초 세로 영상인 걸
                미리 알 수 있게 한다. 'Shorts'는 유튜브의 정식 제품명이라 12개 언어 모두 그대로 쓴다. */}
            {video.isShorts && (
              <span className="shrink-0" style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.gray, background: COLORS.soft, borderRadius: 999, padding: "1px 6px", fontFamily: "'Noto Sans KR', sans-serif" }}>Shorts</span>
            )}
          </div>
        )}
        <div style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{video.title}</div>
      </div>
      <span className="shrink-0" style={{ fontSize: 11.5, color: COLORS.gray }}>↗</span>
    </a>
  );
}

// 유튜브 URL에서 영상 ID를 뽑는다 (watch?v=, youtu.be, shorts 형태 지원)
function ytVideoId(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : null;
}

// 방송('어서와 한국은 처음이지' 등) 공식 클립 배너 — 유튜브 목록 맨 위 고정 (시안 B, 2026-07-23 사용자 결정)
// 썸네일은 영상 ID로 유튜브 공식 썸네일 주소를 만들어 쓰므로 별도 저장이 필요 없다.
function FeaturedVideoBanner({ video, lang }) {
  const vid = ytVideoId(video.url);
  const thumb = vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : null;
  return (
    <a href={video.url} target="_blank" rel="noopener noreferrer" className="relative w-full"
      style={{ display: "block", borderRadius: 16, overflow: "hidden", border: `2px solid ${COLORS.pink}`, textDecoration: "none", background: "#2A2726", minHeight: 64 }}>
      {thumb && (
        <img src={thumb} alt={video.title || ""} loading="lazy"
          style={{ width: "100%", aspectRatio: "16/7", objectFit: "cover", display: "block" }}
          onError={(e) => { e.currentTarget.style.display = "none"; }} />
      )}
      <div className="absolute" style={{ inset: 0, background: "linear-gradient(180deg, transparent 30%, rgba(0,0,0,0.75))" }} />
      <span className="absolute" style={{ top: 10, left: 12, background: "rgba(218,41,28,0.95)", color: "#fff", fontSize: 11.5, fontWeight: 900, borderRadius: 999, padding: "3px 10px", fontFamily: "'Noto Sans KR', sans-serif" }}>
        ▶ {lang === "ko" ? "방송 클립" : "TV CLIP"}
      </span>
      <div className="absolute" style={{ left: 12, right: 12, bottom: 9, color: "#fff" }}>
        <div style={{ fontSize: 12.5, fontWeight: 900, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{video.show || "어서와 한국은 처음이지?"}</div>
        <div style={{ fontSize: 11.5, opacity: 0.85, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Noto Sans KR', sans-serif" }}>{video.title}</div>
      </div>
    </a>
  );
}

// 2026-07-26: 질문·답을 언어에 맞춰 보여준다(qEn/aEn/qJa/aJa/qZh/aZh).
// 한강 피크닉처럼 **외국인이 실제로 읽어야 하는 안내**가 들어오면서 필요해졌다.
// 번역이 없는 기존 FAQ는 예전처럼 한국어가 그대로 나온다(loc의 폴백).
function FaqItem({ faq, lang }) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => setOpen(!open)} className="w-full text-left" style={{ borderRadius: 16, padding: "12px 16px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
      <div className="flex items-center justify-between" style={{ gap: 8 }}>
        <div className="flex items-start" style={{ gap: 8 }}>
          <span style={{ color: COLORS.pink, fontSize: 14 }}>❓</span>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 13.5, color: COLORS.ink }}>{loc(faq, "q", lang)}</span>
        </div>
        <span style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.ink, flexShrink: 0 }}>⌄</span>
      </div>
      {open && <p style={{ marginTop: 8, paddingLeft: 24, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13, color: "var(--ink-dim)", lineHeight: 1.6 }}>{loc(faq, "a", lang)}</p>}
    </button>
  );
}

// 긴 문단은 기본으로 몇 줄만 보여주고, 길면 "더 보기"로 펼친다 (요청: 텍스트 피로감 줄이기).
// CSS line-clamp로 자르고, 실제로 잘렸을 때만 버튼을 보여준다.
function ClampText({ text, lang, lines, style }) {
  const [open, setOpen] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const ref = React.useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el) setTruncated(el.scrollHeight > el.clientHeight + 2);
  }, [text, lines]);
  const clampStyle = open
    ? {}
    : { display: "-webkit-box", WebkitLineClamp: lines || 4, WebkitBoxOrient: "vertical", overflow: "hidden" };
  return (
    <div>
      <p ref={ref} style={{ margin: 0, ...style, ...clampStyle }}>{text}</p>
      {(truncated || open) && (
        <button
          onClick={() => setOpen(!open)}
          style={{ marginTop: 6, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, fontWeight: 700, color: COLORS.pink, background: "none", border: "none", padding: 0 }}
        >
          {open ? lessLabel(lang) : moreLabel(lang)} <span style={{ fontSize: 11.5 }}>{open ? "▲" : "▼"}</span>
        </button>
      )}
    </div>
  );
}

// ✈️ 도착 가이드 한 섹션 — 큰 이모지 + 제목 + 한 줄 요약은 항상 보이고,
// 누르면 자세한 내용이 펼쳐진다 (글을 몰라도 이모지로 무슨 항목인지 짐작 가능).
function GuideSection({ section, lang, defaultOpen, videoTopics, extraDetails }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  // 섹션 본문 뒤에 덧붙일 추가 항목(예: 필수 앱 섹션의 배달 앱 안내)
  const allDetails = extraDetails ? section.details.concat(extraDetails) : section.details;
  // 헤더(제목 줄)만 여닫는 버튼으로 두고, 펼친 내용(상세·영상 링크)은 그 아래 별도 영역에 둔다.
  // (버튼 안에 링크 <a>를 넣으면 안 되므로 분리)
  return (
    <div style={{ borderRadius: 18, background: COLORS.soft, border: `1px solid ${COLORS.border}`, marginBottom: 10, overflow: "hidden" }}>
      <button onClick={() => setOpen(!open)} className="w-full text-left" style={{ padding: "14px 16px", background: "none", border: "none" }}>
        <div className="flex items-center" style={{ gap: 13 }}>
          <span className="shrink-0" style={{ fontSize: 27, lineHeight: 1 }}>{section.icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14.5, color: COLORS.ink, lineHeight: 1.3 }}>{section.title}</div>
            <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, color: COLORS.gray, marginTop: 3, lineHeight: 1.45 }}>{section.summary}</div>
          </div>
          <span className="shrink-0" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.gray }}>⌄</span>
        </div>
      </button>
      {open && (
        <div style={{ padding: "0 16px 14px" }}>
          <div className="flex flex-col" style={{ gap: 9, paddingLeft: 40 }}>
            {allDetails.map((d, i) => (
              <div key={i} className="flex items-start" style={{ gap: 8 }}>
                <span className="shrink-0" style={{ color: COLORS.pink, fontSize: 11.5, marginTop: 4 }}>●</span>
                <p style={{ margin: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-dim)" }}>{d}</p>
              </div>
            ))}
          </div>
          {/* 🏛️ 공식 안내 카드 (2026-08-03 사용자 지시 4차) — 공식 기관의 영어 콘텐츠만
              1:1로 건다(관광공사·인천공항·AREX·KT·네이버). 링크가 바뀌면 검색으로 때우지
              않고 우리가 갱신한다 — scripts/check-guide-links.mjs 가 매달 생존을 점검한다. */}
          {videoTopics && videoTopics.length > 0 && (
            <div style={{ marginTop: 12, marginLeft: 40 }}>
              <p style={{ margin: "0 0 7px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, fontWeight: 700, color: COLORS.gray }}>▶ {videoLabel(lang)}</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {videoTopics.map((t, i) => {
                  const { label, url } = guideTopicText(t, lang);
                  return (
                    <a
                      key={i}
                      href={url}
                      target="_blank" rel="noopener noreferrer"
                      className="flex items-center"
                      style={{ gap: 8, borderRadius: 13, padding: "9px 11px", background: COLORS.paper, border: `1px solid ${COLORS.border}`, textDecoration: "none" }}
                    >
                      <span className="shrink-0" style={{ fontSize: 17, lineHeight: 1 }}>{t.icon}</span>
                      <span style={{ flex: 1, minWidth: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, fontWeight: 700, color: COLORS.ink, lineHeight: 1.35 }}>{label}</span>
                      <span className="shrink-0 flex items-center justify-center" style={{ width: 20, height: 20, borderRadius: 999, background: COLORS.pinkSoft, color: COLORS.pink, fontSize: 11 }}>↗</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ✈️ 공항 도착 가이드 전체화면 — 헤더의 ✈️ 버튼으로 열린다.
function ArrivalGuideScreen({ lang, onClose }) {
  useBackClose(onClose);   // 폰 뒤로 가기 → 이 화면만 닫는다
  const g = arrivalGuide(lang);
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: COLORS.paper, zIndex: 30 }}>
      <div style={{ position: "sticky", top: 0, zIndex: 2, background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}`, padding: "15px 16px" }}>
        <div className="flex items-center" style={{ gap: 10 }}>
          <ScreenBackButton onClose={onClose} />
          <span style={{ fontSize: 22 }}>✈️</span>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 17, color: COLORS.ink, letterSpacing: 0.5 }}>{g.title}</span>
        </div>
      </div>
      <div style={{ padding: "16px 16px 40px" }}>
        <p style={{ margin: "0 0 6px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, lineHeight: 1.6, color: COLORS.gray }}>{g.intro}</p>
        {/* 가격 기준 시점 표시(2026-07-22 점검) — 작게 한 줄 */}
        <p style={{ margin: "0 0 14px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, color: COLORS.gray, opacity: 0.85 }}>{priceNote(lang)}</p>
        {/* 마지막(필수 앱) 섹션에는 배달 앱 안내를 덧붙인다 (사용자 요청) */}
        {g.sections.map((s, i) => <GuideSection key={i} section={s} lang={lang} defaultOpen={i === Math.max(0, GUIDE_KEYS.indexOf(DEEP_LINK.guide))} videoTopics={GUIDE_OFFICIAL_LINKS[i]} extraDetails={i === g.sections.length - 1 ? deliveryTips(lang) : null} />)}
      </div>
    </div>
  );
}


// ℹ️ 이 앱 소개 화면. 도착 가이드(ArrivalGuideScreen)와 같은 전체화면 구조를 따른다.
// 접었다 펴는 대신 **처음부터 다 펼쳐 둔다** — 투명성을 말하는 화면인데 내용을 숨기면 앞뒤가 안 맞는다.
// 🎫 **트래블 패스 — 내 일정(My Trip) 플래너** (2026-08-20 사용자 결정 "프리미엄 기능 만들기").
//
//   수익화 계획(docs/수익화-옵션.md)의 2순위 "단발성 트래블 패스"의 알맹이다:
//     · 찜(♥)한 곳을 Day 1·2·3…에 배정해 일정을 짠다
//     · 날짜별로 순서를 바꾸고, 각 곳에서 바로 네이버 길찾기를 연다
//     · 하루치/전체를 글로 복사해 동행에게 공유한다
//     · 오프라인 저장은 sw.js(서비스 워커)가 맡는다 — 한 번 본 목록은 인터넷 없이도 열린다
//   💰 잠금은 아직 안 건다 — **런칭 기간 무료**(PASS_MODE). 결제가 붙으면 이 상수만 바꾼다.
//     기본 기능(목록·등급·검색)은 어떤 경우에도 잠그지 않는다 (초심 1·수익화 문서의 절대선).
const PASS_MODE = "launchFree"; // launchFree → 전부 공개 | paid → 패스 확인 (결제 붙일 때)
const hasPass = () => PASS_MODE === "launchFree" || (() => {
  try { return Number(localStorage.getItem("kfood-pass-until") || 0) > Date.now(); } catch (e) { return false; }
})();

// 짧은 라벨이라 12개 언어를 직접 적는다 (STRINGS와 같은 방식 — 기계 번역이 아니라 상용구)
const TRIP_STRINGS = {
  ko: { title: "내 일정", day: "Day", addDay: "+ 날", empty: "아래 찜 목록에서 이 날에 넣을 곳을 고르세요", addFrom: "찜한 곳에서 추가", noFav: "찜한 곳이 없어요 — 카드의 ♥를 먼저 눌러 주세요", copyDay: "이 날 복사", copyAll: "전체 복사", copied: "복사됐어요!", passFree: "트래블 패스 · 런칭 기간 무료", offline: "한 번 연 목록은 인터넷 없이도 열려요", delDay: "이 날 삭제" },
  en: { title: "My Trip", day: "Day", addDay: "+ Day", empty: "Pick places from your favorites below", addFrom: "Add from favorites", noFav: "No favorites yet — tap ♥ on places first", copyDay: "Copy this day", copyAll: "Copy all", copied: "Copied!", passFree: "Travel Pass · free during launch", offline: "Lists you've opened work offline too", delDay: "Delete this day" },
  ja: { title: "マイ日程", day: "Day", addDay: "+ 日", empty: "下のお気に入りからこの日に入れる店を選んでください", addFrom: "お気に入りから追加", noFav: "お気に入りがありません — まずカードの♥を押してください", copyDay: "この日をコピー", copyAll: "全部コピー", copied: "コピーしました!", passFree: "トラベルパス · 公開記念で無料", offline: "一度開いたリストはオフラインでも見られます", delDay: "この日を削除" },
  zh: { title: "我的行程", day: "Day", addDay: "+ 天", empty: "从下方收藏中选择要加入这一天的店铺", addFrom: "从收藏添加", noFav: "还没有收藏 — 请先点击卡片上的♥", copyDay: "复制这一天", copyAll: "复制全部", copied: "已复制!", passFree: "旅行通票 · 上线期间免费", offline: "打开过的列表离线也能查看", delDay: "删除这一天" },
  zhTW: { title: "我的行程", day: "Day", addDay: "+ 天", empty: "從下方收藏中選擇要加入這一天的店家", addFrom: "從收藏加入", noFav: "還沒有收藏 — 請先點擊卡片上的♥", copyDay: "複製這一天", copyAll: "複製全部", copied: "已複製!", passFree: "旅行通票 · 上線期間免費", offline: "打開過的清單離線也能查看", delDay: "刪除這一天" },
  es: { title: "Mi itinerario", day: "Día", addDay: "+ Día", empty: "Elige lugares de tus favoritos abajo", addFrom: "Añadir de favoritos", noFav: "Sin favoritos — toca ♥ en los lugares primero", copyDay: "Copiar este día", copyAll: "Copiar todo", copied: "¡Copiado!", passFree: "Travel Pass · gratis en el lanzamiento", offline: "Las listas abiertas funcionan sin internet", delDay: "Eliminar este día" },
  fr: { title: "Mon itinéraire", day: "Jour", addDay: "+ Jour", empty: "Choisissez des lieux dans vos favoris ci-dessous", addFrom: "Ajouter des favoris", noFav: "Aucun favori — appuyez d'abord sur ♥", copyDay: "Copier ce jour", copyAll: "Tout copier", copied: "Copié !", passFree: "Travel Pass · gratuit au lancement", offline: "Les listes ouvertes marchent hors ligne", delDay: "Supprimer ce jour" },
  de: { title: "Meine Reise", day: "Tag", addDay: "+ Tag", empty: "Wähle unten Orte aus deinen Favoriten", addFrom: "Aus Favoriten hinzufügen", noFav: "Noch keine Favoriten — tippe zuerst auf ♥", copyDay: "Diesen Tag kopieren", copyAll: "Alles kopieren", copied: "Kopiert!", passFree: "Travel Pass · zum Start gratis", offline: "Geöffnete Listen funktionieren auch offline", delDay: "Diesen Tag löschen" },
  vi: { title: "Lịch trình của tôi", day: "Ngày", addDay: "+ Ngày", empty: "Chọn địa điểm từ mục yêu thích bên dưới", addFrom: "Thêm từ yêu thích", noFav: "Chưa có yêu thích — hãy bấm ♥ trước", copyDay: "Sao chép ngày này", copyAll: "Sao chép tất cả", copied: "Đã sao chép!", passFree: "Travel Pass · miễn phí dịp ra mắt", offline: "Danh sách đã mở xem được cả khi offline", delDay: "Xoá ngày này" },
  th: { title: "ทริปของฉัน", day: "วันที่", addDay: "+ วัน", empty: "เลือกร้านจากรายการโปรดด้านล่าง", addFrom: "เพิ่มจากรายการโปรด", noFav: "ยังไม่มีรายการโปรด — กด ♥ ที่ร้านก่อน", copyDay: "คัดลอกวันนี้", copyAll: "คัดลอกทั้งหมด", copied: "คัดลอกแล้ว!", passFree: "Travel Pass · ฟรีช่วงเปิดตัว", offline: "รายการที่เคยเปิดดูออฟไลน์ได้", delDay: "ลบวันนี้" },
  ru: { title: "Мой маршрут", day: "День", addDay: "+ День", empty: "Выберите места из избранного ниже", addFrom: "Добавить из избранного", noFav: "Нет избранного — сначала нажмите ♥", copyDay: "Копировать этот день", copyAll: "Копировать всё", copied: "Скопировано!", passFree: "Travel Pass · бесплатно на старте", offline: "Открытые списки работают офлайн", delDay: "Удалить этот день" },
  id: { title: "Rencana Saya", day: "Hari", addDay: "+ Hari", empty: "Pilih tempat dari favorit di bawah", addFrom: "Tambah dari favorit", noFav: "Belum ada favorit — tekan ♥ dulu", copyDay: "Salin hari ini", copyAll: "Salin semua", copied: "Tersalin!", passFree: "Travel Pass · gratis saat peluncuran", offline: "Daftar yang pernah dibuka bisa diakses offline", delDay: "Hapus hari ini" },
};
const tripT = (lang) => TRIP_STRINGS[lang] || TRIP_STRINGS.en;

function TripScreen({ lang, onClose, favorites }) {
  useBackClose(onClose);   // 폰 뒤로 가기 → 이 화면만 닫는다
  const t = tripT(lang);
  const [days, setDays] = useState(() => {
    try {
      const d = JSON.parse(localStorage.getItem("kfood-trip") || "[[]]");
      return Array.isArray(d) && d.length ? d.map((x) => (Array.isArray(x) ? x : [])) : [[]];
    } catch (e) { return [[]]; }
  });
  const [cur, setCur] = useState(0);
  const [places, setPlaces] = useState({}); // id → 가게
  const [toast, setToast] = useState("");
  const save = (next) => { setDays(next); try { localStorage.setItem("kfood-trip", JSON.stringify(next)); } catch (e) {} };

  // 찜 + 일정에 든 곳의 정보를 한 번에 받는다 (오프라인이면 sw.js 저장본이 응답한다)
  useEffect(() => {
    const ids = [...new Set([...favorites, ...days.flat()])];
    if (!ids.length) return;
    fetch(`/api/restaurants?ids=${ids.join(",")}&limit=${ids.length}&lang=${lang}&sort=blog`)
      .then((r) => r.json())
      .then((d) => { const m = {}; for (const r of d.restaurants || []) m[r.id] = r; setPlaces(m); })
      .catch(() => {});
  }, [favorites.join(","), days.flat().join(","), lang]);

  const assigned = new Set(days.flat());
  const unassigned = favorites.filter((id) => !assigned.has(id));
  const move = (i, dir) => {
    const list = [...days[cur]];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    save(days.map((d, k) => (k === cur ? list : d)));
  };
  const dayText = (k) => {
    const lines = days[k].map((id, i) => {
      const r = places[id];
      if (!r) return null;
      const name = loc(r, "name", lang);
      const link = r.lat && r.lng
        ? `https://map.naver.com/p/directions/-/${r.lng},${r.lat},${encodeURIComponent(name)}/-/transit`
        : `https://map.naver.com/v5/search/${encodeURIComponent(mapSearchQuery(r))}`;
      return `${i + 1}. ${name} (${regionLabel(r.region, lang)}) ${link}`;
    }).filter(Boolean);
    return `${t.day} ${k + 1}\n${lines.join("\n")}`;
  };
  const copy = (text) => {
    const done = () => { setToast(t.copied); setTimeout(() => setToast(""), 1600); };
    try { navigator.clipboard.writeText(text).then(done); } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e2) {}
      document.body.removeChild(ta);
    }
  };

  const rowBtn = { width: 26, height: 26, borderRadius: 8, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontSize: 12, padding: 0 };
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: COLORS.paper, zIndex: 50 }}>
      <div className="flex items-center" style={{ gap: 10, padding: "14px 16px 8px", position: "sticky", top: 0, background: COLORS.paper, zIndex: 2 }}>
        <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontSize: 16 }}>←</button>
        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 18, color: COLORS.ink }}>🧳 {t.title}</span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 10.5, borderRadius: 999, padding: "3px 9px", background: COLORS.pinkSoft, color: COLORS.pink, fontWeight: 800, fontFamily: "'Noto Sans KR', sans-serif" }}>🎫 {t.passFree}</span>
      </div>
      {/* Day 탭 */}
      <ScrollRow gap={6} style={{ padding: "4px 16px 10px" }}>
        {days.map((_, k) => (
          <button key={k} onClick={() => setCur(k)} className="shrink-0" style={{ borderRadius: 999, padding: "7px 14px", fontSize: 12.5, fontWeight: 800, fontFamily: "'Noto Sans KR', sans-serif", background: cur === k ? COLORS.pink : COLORS.soft, color: cur === k ? "#fff" : COLORS.ink, border: `1px solid ${cur === k ? COLORS.pink : COLORS.border}` }}>
            {t.day} {k + 1}{days[k].length ? ` · ${days[k].length}` : ""}
          </button>
        ))}
        {days.length < 14 && (
          <button onClick={() => { save([...days, []]); setCur(days.length); }} className="shrink-0" style={{ borderRadius: 999, padding: "7px 14px", fontSize: 12.5, fontWeight: 800, background: COLORS.soft, color: COLORS.gray, border: `1px dashed ${COLORS.border}` }}>{t.addDay}</button>
        )}
      </ScrollRow>
      {/* 이 날의 일정 */}
      <div style={{ padding: "0 16px" }}>
        {days[cur].length === 0 ? (
          <p style={{ fontSize: 12.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", padding: "18px 4px", lineHeight: 1.6 }}>{t.empty}</p>
        ) : (
          days[cur].map((id, i) => {
            const r = places[id];
            const coords = r && r.lat && r.lng ? { lat: r.lat, lng: r.lng } : null;
            // 🅾️ **이전 정거장을 출발지로** (2026-08-27 사용자 요청 — 참고 화면처럼
            //    "출발·도착이 이미 찍힌" 길찾기를 코스 화면에서 바로 보여준다). 코스의
            //    첫 곳(i===0)은 출발지가 없으니 그대로 현재 위치 기본값을 쓴다.
            const prevR = i > 0 ? places[days[cur][i - 1]] : null;
            const origin = prevR && prevR.lat && prevR.lng ? { lat: prevR.lat, lng: prevR.lng, name: loc(prevR, "name", lang) } : null;
            return (
              <div key={id} className="flex items-center" style={{ gap: 6, borderRadius: 13, padding: "10px 11px", marginBottom: 8, background: COLORS.paper, border: `1px solid ${COLORS.border}` }}>
                <span style={{ width: 20, textAlign: "center", fontWeight: 900, fontSize: 13, color: COLORS.pink, flexShrink: 0 }}>{i + 1}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontWeight: 800, fontSize: 13.5, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r ? loc(r, "name", lang) : "…"}</span>
                  <span style={{ display: "block", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r ? `${loc(r, "cuisine", lang)} · ${regionLabel(r.region, lang)}` : ""}</span>
                </span>
                {r && (
                  <span className="flex items-center shrink-0" style={{ gap: 4 }}>
                    <button onClick={() => openNaverMap(mapSearchQuery(r), "route", coords, loc(r, "name", lang), origin)} style={{ ...rowBtn, width: 24, height: 24, color: "#03C75A", fontWeight: 900 }} title="Naver">🧭</button>
                    <button onClick={() => window.open(kakaoMapRouteUrl(mapSearchName(r), mapSearchRegion(r), coords, origin), "_blank", "noopener,noreferrer")} style={{ ...rowBtn, width: 24, height: 24 }} title="Kakao">🗺️</button>
                    <button onClick={() => window.open(googleMapRouteUrl(r.mapQuery || r.nameEn || r.name, mapSearchRegion(r) && (REGION_LABELS.en[r.region] || r.region), coords, origin && { ...origin, name: prevR.nameEn || origin.name }), "_blank", "noopener,noreferrer")} style={{ ...rowBtn, width: 24, height: 24 }} title="Google">🌐</button>
                  </span>
                )}
                <button onClick={() => move(i, -1)} style={rowBtn}>▲</button>
                <button onClick={() => move(i, 1)} style={rowBtn}>▼</button>
                <button onClick={() => save(days.map((d, k) => (k === cur ? d.filter((x) => x !== id) : d)))} style={{ ...rowBtn, color: COLORS.pink }}>✕</button>
              </div>
            );
          })
        )}
        {/* 복사·삭제 */}
        <div className="flex" style={{ gap: 8, margin: "4px 0 18px", flexWrap: "wrap" }}>
          {days[cur].length > 0 && (
            <button onClick={() => copy(dayText(cur))} style={{ borderRadius: 999, padding: "8px 14px", fontSize: 12, fontWeight: 800, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>📋 {t.copyDay}</button>
          )}
          {days.flat().length > 0 && (
            <button onClick={() => copy(days.map((_, k) => dayText(k)).join("\n\n"))} style={{ borderRadius: 999, padding: "8px 14px", fontSize: 12, fontWeight: 800, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>📋 {t.copyAll}</button>
          )}
          {days.length > 1 && (
            <button onClick={() => { const next = days.filter((_, k) => k !== cur); save(next); setCur(Math.max(0, cur - 1)); }} style={{ borderRadius: 999, padding: "8px 14px", fontSize: 12, fontWeight: 700, background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.delDay}</button>
          )}
        </div>
        {/* 찜에서 추가 */}
        <p style={{ fontWeight: 800, fontSize: 13, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", margin: "0 0 8px" }}>♥ {t.addFrom}</p>
        {unassigned.length === 0 ? (
          <p style={{ fontSize: 12, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", lineHeight: 1.6, paddingBottom: 24 }}>{favorites.length === 0 ? t.noFav : "—"}</p>
        ) : (
          <div style={{ paddingBottom: 24 }}>
            {unassigned.map((id) => {
              const r = places[id];
              return (
                <button key={id} onClick={() => save(days.map((d, k) => (k === cur ? [...d, id] : d)))} className="w-full text-left flex items-center" style={{ gap: 8, borderRadius: 13, padding: "10px 11px", marginBottom: 6, background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: 800, fontSize: 13, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r ? loc(r, "name", lang) : "…"}</span>
                    <span style={{ display: "block", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{r ? `${loc(r, "cuisine", lang)} · ${regionLabel(r.region, lang)}` : ""}</span>
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 900, color: COLORS.pink, flexShrink: 0 }}>＋ {t.day} {cur + 1}</span>
                </button>
              );
            })}
          </div>
        )}
        <p style={{ fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", paddingBottom: 28 }}>📶 {t.offline}</p>
      </div>
      {toast && (
        <div className="absolute" style={{ left: "50%", bottom: 30, transform: "translateX(-50%)", borderRadius: 999, padding: "9px 18px", background: "var(--overlay)", color: "#fff", fontSize: 12.5, fontWeight: 800, fontFamily: "'Noto Sans KR', sans-serif", zIndex: 60 }}>{toast}</div>
      )}
    </div>
  );
}

function AboutScreen({ lang, onClose }) {
  useBackClose(onClose);   // 폰 뒤로 가기 → 이 화면만 닫는다
  const a = aboutText(lang);
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: COLORS.paper, zIndex: 30 }}>
      <div style={{ position: "sticky", top: 0, zIndex: 2, background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}`, padding: "15px 16px" }}>
        <div className="flex items-center" style={{ gap: 10 }}>
          <ScreenBackButton onClose={onClose} />
          <span style={{ fontSize: 20 }}>ℹ️</span>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 17, color: COLORS.ink, letterSpacing: 0.5 }}>{a.title}</span>
        </div>
      </div>
      <div style={{ padding: "22px 16px 44px" }}>
        <p style={{ margin: "0 0 8px", fontFamily: "'Black Han Sans', sans-serif", fontSize: 19, color: COLORS.pink, letterSpacing: 0.3 }}>{a.hello}</p>
        <p style={{ margin: "0 0 26px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 14, lineHeight: 1.75, color: COLORS.ink }}>{a.lede}</p>
        {a.sections.map((sec, i) => (
          <div key={i} style={{ marginBottom: 24, padding: "16px 17px", borderRadius: 16, background: COLORS.paper, border: `1px solid ${COLORS.border}` }}>
            <div className="flex items-center" style={{ gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 17 }}>{sec.icon}</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14.5, color: COLORS.ink }}>{sec.title}</span>
            </div>
            {sec.body.map((line, j) => (
              <p key={j} style={{ margin: j === 0 ? 0 : "9px 0 0", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13, lineHeight: 1.7, color: "var(--ink-dim)" }}
                 dangerouslySetInnerHTML={{ __html: mdBold(line) }} />
            ))}
          </div>
        ))}
        <p style={{ margin: "30px 0 0", textAlign: "center", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, color: COLORS.pink, fontWeight: 700 }}>{a.footer}</p>
      </div>
    </div>
  );
}

// 소개 글의 **굵게** 표시만 <b>로 바꾼다. 사용자 입력이 아니라 우리가 쓴 고정 문구라 안전하다.
// (그래도 <, > 는 먼저 막아 둔다 — 나중에 문구를 옮겨 적다가 태그가 섞여 들어오는 사고를 방지)
function mdBold(t) {
  return String(t).replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<b style=\"color:var(--ink)\">$1</b>");
}

// 💀 목록 로딩 중 카드 뼈대 (2026-08-03, 사용자 승인 4순위).
//    스피너 하나보다 "곧 카드가 온다"는 모양을 미리 보여주는 쪽이 훨씬 빠르게 느껴진다.
//    모양은 RestaurantCard(narrow)와 같은 비례 — 사진 자리 + 이름 + 지역 줄.
function SkeletonCard() {
  return (
    <div style={{ borderRadius: 18, border: `1px solid ${COLORS.border}`, overflow: "hidden", background: COLORS.paper }}>
      <div className="skel" style={{ width: "100%", height: 108 }} />
      <div style={{ padding: "10px 11px 13px" }}>
        <div className="skel" style={{ width: "42%", height: 10, borderRadius: 6 }} />
        <div className="skel" style={{ width: "88%", height: 13, borderRadius: 6, marginTop: 8 }} />
        <div className="skel" style={{ width: "60%", height: 10, borderRadius: 6, marginTop: 8 }} />
      </div>
    </div>
  );
}
function SkeletonList() {
  return (
    <React.Fragment>
      {/* 등급 범례 자리 */}
      <div className="flex" style={{ gap: 6, marginBottom: 12 }}>
        {[76, 88, 64].map((w, i) => <div key={i} className="skel" style={{ width: w, height: 24, borderRadius: 999 }} />)}
      </div>
      <div className="card-grid">
        {Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} />)}
      </div>
    </React.Fragment>
  );
}

function MenuTile({ item, lang, onOpen }) {
  const name = loc(item, "name", lang);
  return (
    <button onClick={() => onOpen(item)} className="shrink-0 text-left" style={{ width: 128 }}>
      {/* 눌러서 리뷰를 보는 타일임을 알리는 시각 요소: 그림자 + 우상단 › 화살표 + 💬 언급 수 배지 */}
      <div className="relative" style={{ width: 128, height: 128, borderRadius: 18, overflow: "hidden", border: `1px solid ${COLORS.border}`, boxShadow: "0 2px 8px rgba(23,23,26,0.12)" }}>
        <img src={item.image} alt={name} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div className="absolute flex items-center justify-center" style={{ top: 6, right: 6, width: 20, height: 20, borderRadius: 999, background: "var(--overlay)", color: "#fff", fontSize: 12, lineHeight: 1 }}>›</div>
        {/* 💬 언급 수 배지 — **아직 안 잰 메뉴에는 안 띄운다** (2026-09-14).
            그전에는 조건 없이 그려서 `💬 0` 이 떴다. 아래 상세 화면(mentionCount > 0)과
            잣대가 달라 한쪽만 0을 보여 주고 있었다 — 같은 잣대로 맞춘다. */}
        {item.mentionCount > 0 && (
          <div className="absolute flex items-center" style={{ bottom: 6, left: 6, gap: 3, borderRadius: 999, padding: "2px 7px", background: "var(--overlay)" }}>
            <span style={{ fontSize: 11.5 }}>💬</span>
            <span style={{ color: "#fff", fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace" }}>{item.mentionCount}</span>
          </div>
        )}
      </div>
      <p style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", lineHeight: 1.3 }}>{name}</p>
    </button>
  );
}

// 쿠팡이츠식 메뉴 행: 왼쪽 이름·설명·💬언급 수, 오른쪽 정사각 사진 (상세 화면용, 사용자 요청 2026-07-22)
// 이모지 픽토그램(/img/…)은 "미완성 앱" 느낌을 줘서 표시하지 않는다(사용자 결정 2026-07-22).
// 실제 사진 URL일 때만 메뉴 옆 썸네일을 보여준다.
function isPictogram(src) {
  return !src || src.startsWith("/img/");
}

// 메뉴 항목의 가격·매움·1인분 표시 (사용자 요청 2026-07-22)
function menuPriceText(price, lang) {
  if (price == null) return null;
  if (typeof price !== "number") return price; // "시가" 같은 문자열 그대로
  return lang === "ko" ? price.toLocaleString() + "원" : "₩" + price.toLocaleString();
}
const MENU_SOLO_LABELS = { ko: "1인분 가능", en: "Solo OK", ja: "一人前OK", zh: "可点一人份", zhTW: "可點一人份", es: "1 ración OK", fr: "Portion solo OK", de: "Einzelportion OK", vi: "Gọi 1 phần OK", th: "สั่ง 1 ที่ได้", ru: "Порция на 1", id: "Porsi 1 OK" };
// 💰 값 안내 문구 (2026-07-26 사용자 지시로 강화: "그래도 가격은 다를 수 있다고 명시해").
//
//   왜 세게 적나: 같은 날 메뉴판 4장을 받아 대조해 보니 **웹으로 넣은 값이 3곳에서 틀렸다.**
//   거진동태탕은 여섯 값이 **전부** 1,000~4,000원씩 낮았다 — 웹에 도는 값이 통째로 예전 것이었다.
//   메뉴판으로 고쳤어도 그 메뉴판 역시 언젠가 바뀐다. 그래서 "변동될 수 있어요"처럼
//   흘려 읽히는 말 대신 **"가게에서 다시 확인하세요"까지** 적는다.
//   ⚠️ 값이 틀려서 손님이 곤란해지는 건 이 앱이 만들 수 있는 가장 실제적인 피해다.
const MENU_PRICE_NOTES = {
  ko: "가격은 바뀔 수 있어요 — 가게에서 다시 확인하세요",
  en: "Prices change — please confirm at the restaurant",
  ja: "価格は変わることがあります — お店でご確認ください",
  zh: "价格可能变动 — 请在店内确认",
  zhTW: "價格可能變動 — 請在店內確認",
  es: "Los precios cambian — confírmalos en el restaurante",
  fr: "Les prix changent — à confirmer sur place",
  de: "Preise ändern sich — bitte im Lokal prüfen",
  vi: "Giá có thể thay đổi — vui lòng xác nhận tại quán",
  th: "ราคาอาจเปลี่ยน — โปรดตรวจสอบที่ร้าน",
  ru: "Цены меняются — уточняйте в заведении",
  id: "Harga bisa berubah — mohon konfirmasi di tempat",
};
// 음식 이해 가이드(사용자 요청 2026-07-22): 외국인은 한국의 주문 단위(대·중·소,
// 인분, 한 마리)를 모르므로, 메뉴 이름에서 음식 종류를 알아내 몇 명이 먹는 양인지 알려준다.
// 식당별 데이터가 아니라 한국 공통 상식이라 전 메뉴에 자동 적용된다. 순서 = 우선순위.
const SERVING_GUIDES = [
  { key: "gamjatang", re: /감자탕/ },
  { key: "dakgalbi", re: /닭갈비/ },
  { key: "dakhanmari", re: /닭한마리|백숙|닭볶음탕|토종닭/ },
  { key: "chicken", re: /치킨|통닭|후라이드/ },
  { key: "jokbal", re: /족발|보쌈/ },
  { key: "hoe", re: /모둠회|모듬회/ },
  { key: "jeongol", re: /전골|해물탕|매운탕|아구찜|아귀찜|조개찜|갈비찜|묵은지찜|김치찜|찜닭/ },
  { key: "gogi", re: /갈비(?!탕)|삼겹|목살|불고기(?!.*버거)|곱창|막창|양념구이|소금구이|석쇠|생고기|모둠 ?고기/ },
  { key: "bingsu", re: /빙수|설빙/ },
];
const SERVING_TEXTS = {
  ko: {
    gamjatang: "감자탕은 대·중·소 냄비 단위로 주문해요 — 소(小)가 성인 2명 기준이에요. 1인분이 필요하면 '뼈해장국'(뚝배기)을 찾으세요.",
    dakgalbi: "닭갈비는 1인분 단위로 계산하지만 보통 2인분부터 주문을 받아요. 성인 2명이면 2~3인분이 적당해요.",
    dakhanmari: "닭 한 마리를 통째로 끓이는 냄비 요리라 성인 2~3명이 나눠 먹는 메뉴예요.",
    chicken: "치킨 한 마리는 성인 1~2명이 먹는 양이에요. 반반(두 가지 맛 반씩)도 주문할 수 있어요.",
    jokbal: "족발·보쌈은 대·중·소로 주문해요 — 중(中)이 성인 2~3명 기준이에요.",
    hoe: "모둠회는 접시 크기(대·중·소)로 주문하고 중(中)이 성인 2~3명 기준이에요.",
    jeongol: "탕·전골·찜 종류는 대·중·소 냄비 단위가 많아요 — 소(小)가 성인 2명 기준인 곳이 많아요.",
    gogi: "고기는 1인분(150~200g) 단위로 주문하고 보통 2인분부터 받아요. 배부르려면 1명당 1.5인분 정도가 적당해요.",
    bingsu: "빙수 한 그릇은 크고 달아서 1~2명이 나눠 먹기 좋아요.",
  },
  en: {
    gamjatang: "Gamjatang comes in one shared pot: L / M / S — Small feeds 2 adults. For a single serving, order 'ppyeo-haejangguk' (individual hot pot) instead.",
    dakgalbi: "Dak-galbi is priced per portion but most places require a 2-portion minimum. For 2 adults, 2–3 portions is right.",
    dakhanmari: "A whole chicken simmered in one pot — meant for 2–3 adults to share.",
    chicken: "One whole Korean fried chicken feeds 1–2 adults. You can order 'half & half' (two flavors).",
    jokbal: "Jokbal/bossam comes in L / M / S — Medium feeds 2–3 adults.",
    hoe: "Sashimi platters come in L / M / S — Medium serves 2–3 adults.",
    jeongol: "Stews and braised dishes often come in shared L / M / S pots — Small usually feeds 2 adults.",
    gogi: "Korean BBQ is ordered per portion (150–200g), usually with a 2-portion minimum. Plan ~1.5 portions per person.",
    bingsu: "One bingsu is big and sweet — best shared by 1–2 people.",
  },
  ja: {
    gamjatang: "カムジャタンは大・中・小の鍋単位で注文します — 小が大人2人分です。1人前なら「ピョヘジャングク」(土鍋)を選んでください。",
    dakgalbi: "タッカルビは1人前単位ですが、多くの店で2人前からの注文です。大人2人なら2〜3人前が適量。",
    dakhanmari: "鶏を丸ごと煮る鍋料理で、大人2〜3人でシェアするメニューです。",
    chicken: "チキン1羽は大人1〜2人分です。半々(2つの味)も注文できます。",
    jokbal: "チョッパル・ポッサムは大・中・小 — 中が大人2〜3人分です。",
    hoe: "刺身盛り合わせは大・中・小 — 中が2〜3人分です。",
    jeongol: "鍋・チゲ・チムは大・中・小の鍋単位が多く、小が大人2人分の店が多いです。",
    gogi: "肉は1人前(150〜200g)単位で、通常2人前から。1人あたり1.5人前が目安です。",
    bingsu: "ピンス1杯は大きくて甘いので、1〜2人でシェアがおすすめ。",
  },
  zh: {
    gamjatang: "脊骨土豆汤按大/中/小锅点 — 小锅够2名成人。想吃单人份请点“脊骨解酒汤”(砂锅)。",
    dakgalbi: "铁板鸡排按份计价,但多数店2份起点。2名成人点2~3份合适。",
    dakhanmari: "整只鸡炖一锅,适合2~3名成人分享。",
    chicken: "一只韩式炸鸡够1~2名成人。可以点“半半”(两种口味各一半)。",
    jokbal: "猪蹄/包肉按大/中/小点 — 中份够2~3名成人。",
    hoe: "生鱼片拼盘按大/中/小点 — 中份适合2~3人。",
    jeongol: "汤锅/炖菜多按大/中/小锅点 — 小锅通常够2名成人。",
    gogi: "烤肉按份(150~200g)点,通常2份起。每人约1.5份为宜。",
    bingsu: "一碗刨冰量大且甜,适合1~2人分享。",
  },
  zhTW: {
    gamjatang: "馬鈴薯排骨湯按大/中/小鍋點 — 小鍋夠2名成人。想吃單人份請點「排骨解酒湯」(砂鍋)。",
    dakgalbi: "鐵板雞排按份計價,但多數店2份起點。2名成人點2~3份合適。",
    dakhanmari: "整隻雞燉一鍋,適合2~3名成人分享。",
    chicken: "一隻韓式炸雞夠1~2名成人。可以點「半半」(兩種口味各一半)。",
    jokbal: "豬腳/菜包肉按大/中/小點 — 中份夠2~3名成人。",
    hoe: "生魚片拼盤按大/中/小點 — 中份適合2~3人。",
    jeongol: "湯鍋/燉菜多按大/中/小鍋點 — 小鍋通常夠2名成人。",
    gogi: "烤肉按份(150~200g)點,通常2份起。每人約1.5份為宜。",
    bingsu: "一碗刨冰量大且甜,適合1~2人分享。",
  },
  es: {
    gamjatang: "El gamjatang se pide por olla: G / M / P — la pequeña alcanza para 2 adultos. Para una ración individual pide 'ppyeo-haejangguk'.",
    dakgalbi: "El dak-galbi se cobra por ración, con mínimo de 2. Para 2 adultos, 2–3 raciones.",
    dakhanmari: "Un pollo entero cocido en olla — para compartir entre 2–3 adultos.",
    chicken: "Un pollo frito coreano alcanza para 1–2 adultos. Puedes pedir 'mitad y mitad'.",
    jokbal: "El jokbal/bossam viene en G / M / P — la mediana sirve para 2–3 adultos.",
    hoe: "Las tablas de sashimi vienen en G / M / P — la mediana para 2–3 personas.",
    jeongol: "Guisos y estofados suelen venir en olla G / M / P — la pequeña para 2 adultos.",
    gogi: "La parrilla se pide por ración (150–200 g), mínimo 2. Calcula 1,5 raciones por persona.",
    bingsu: "Un bingsu es grande y dulce — ideal para compartir entre 1–2.",
  },
  fr: {
    gamjatang: "Le gamjatang se commande à la marmite : G / M / P — la petite nourrit 2 adultes. Pour une portion individuelle, prenez le 'ppyeo-haejangguk'.",
    dakgalbi: "Le dak-galbi se facture à la portion, minimum 2. Pour 2 adultes : 2–3 portions.",
    dakhanmari: "Un poulet entier mijoté en marmite — à partager entre 2–3 adultes.",
    chicken: "Un poulet frit coréen nourrit 1–2 adultes. Le 'moitié-moitié' (deux saveurs) est possible.",
    jokbal: "Jokbal/bossam en G / M / P — la moyenne pour 2–3 adultes.",
    hoe: "Les plateaux de sashimi en G / M / P — le moyen pour 2–3 personnes.",
    jeongol: "Ragoûts et marmites souvent en G / M / P — la petite pour 2 adultes.",
    gogi: "La viande se commande à la portion (150–200 g), minimum 2. Comptez 1,5 portion par personne.",
    bingsu: "Un bingsu est grand et sucré — à partager à 1–2.",
  },
  de: {
    gamjatang: "Gamjatang wird als Topf bestellt: L / M / S — S reicht für 2 Erwachsene. Für eine Einzelportion 'Ppyeo-Haejangguk' bestellen.",
    dakgalbi: "Dak-Galbi wird pro Portion berechnet, meist ab 2 Portionen. Für 2 Erwachsene: 2–3 Portionen.",
    dakhanmari: "Ein ganzes Huhn im Topf — zum Teilen für 2–3 Erwachsene.",
    chicken: "Ein ganzes Brathähnchen reicht für 1–2 Erwachsene. 'Half & Half' (zwei Sorten) ist möglich.",
    jokbal: "Jokbal/Bossam gibt es in L / M / S — M reicht für 2–3 Erwachsene.",
    hoe: "Sashimi-Platten in L / M / S — M für 2–3 Personen.",
    jeongol: "Eintöpfe kommen oft im L / M / S-Topf — S meist für 2 Erwachsene.",
    gogi: "Fleisch wird pro Portion (150–200 g) bestellt, meist ab 2. Rechne 1,5 Portionen pro Person.",
    bingsu: "Ein Bingsu ist groß und süß — ideal für 1–2 zum Teilen.",
  },
  vi: {
    gamjatang: "Gamjatang gọi theo nồi: To / Vừa / Nhỏ — nồi nhỏ đủ 2 người lớn. Muốn suất riêng hãy gọi 'ppyeo-haejangguk'.",
    dakgalbi: "Dak-galbi tính theo suất, thường tối thiểu 2 suất. 2 người lớn nên gọi 2–3 suất.",
    dakhanmari: "Cả con gà ninh trong nồi — dành cho 2–3 người ăn chung.",
    chicken: "Một con gà rán Hàn đủ cho 1–2 người lớn. Có thể gọi 'nửa nửa' (2 vị).",
    jokbal: "Jokbal/bossam có cỡ To / Vừa / Nhỏ — cỡ vừa đủ 2–3 người.",
    hoe: "Sashimi thập cẩm theo đĩa To / Vừa / Nhỏ — đĩa vừa cho 2–3 người.",
    jeongol: "Lẩu/món om thường theo nồi To / Vừa / Nhỏ — nồi nhỏ đủ 2 người lớn.",
    gogi: "Thịt nướng gọi theo suất (150–200g), thường từ 2 suất. Tính ~1,5 suất mỗi người.",
    bingsu: "Một bát bingsu to và ngọt — nên chia cho 1–2 người.",
  },
  th: {
    gamjatang: "คัมจาทังสั่งเป็นหม้อ ใหญ่/กลาง/เล็ก — หม้อเล็กพอสำหรับผู้ใหญ่ 2 คน ถ้าอยากกินคนเดียวให้สั่ง 'พโยแฮจังกุก' (หม้อเดี่ยว)",
    dakgalbi: "ทัคคาลบีคิดราคาต่อที่ แต่ส่วนใหญ่ต้องสั่งขั้นต่ำ 2 ที่ ผู้ใหญ่ 2 คนสั่ง 2–3 ที่กำลังดี",
    dakhanmari: "ไก่ทั้งตัวต้มในหม้อเดียว — เหมาะแบ่งกัน 2–3 คน",
    chicken: "ไก่ทอดเกาหลี 1 ตัวพอสำหรับ 1–2 คน สั่ง 'ครึ่งๆ' (2 รสชาติ) ได้",
    jokbal: "ชกบัล/พอสซัมมีไซซ์ ใหญ่/กลาง/เล็ก — ไซซ์กลางพอ 2–3 คน",
    hoe: "ปลาดิบรวมสั่งตามจาน ใหญ่/กลาง/เล็ก — จานกลางสำหรับ 2–3 คน",
    jeongol: "หม้อไฟ/ตุ๋นมักสั่งเป็นหม้อ ใหญ่/กลาง/เล็ก — หม้อเล็กมักพอ 2 คน",
    gogi: "หมู/เนื้อย่างสั่งต่อที่ (150–200 กรัม) ขั้นต่ำมัก 2 ที่ เผื่อคนละ 1.5 ที่",
    bingsu: "บิงซู 1 ถ้วยใหญ่และหวาน — แบ่งกิน 1–2 คนกำลังดี",
  },
  ru: {
    gamjatang: "Камджатхан заказывают котлом: L / M / S — маленький на 2 взрослых. Для одной порции берите 'пё-хэджангук' (индивидуальный горшочек).",
    dakgalbi: "Так-кальби считают по порциям, обычно минимум 2. На двоих взрослых — 2–3 порции.",
    dakhanmari: "Целая курица, тушённая в одном котле — на 2–3 человек.",
    chicken: "Одной жареной курицы хватает на 1–2 взрослых. Можно заказать 'половина-половина' (два вкуса).",
    jokbal: "Чокпаль/поссам бывают L / M / S — средний на 2–3 взрослых.",
    hoe: "Сашими-ассорти подают тарелками L / M / S — средняя на 2–3 человек.",
    jeongol: "Супы и тушёные блюда часто идут котлом L / M / S — маленький обычно на двоих.",
    gogi: "Мясо заказывают порциями (150–200 г), обычно от 2 порций. Считайте ~1,5 порции на человека.",
    bingsu: "Одна порция бинсу большая и сладкая — лучше делить на 1–2 человек.",
  },
  id: {
    gamjatang: "Gamjatang dipesan per panci: B / S / K — panci kecil cukup untuk 2 dewasa. Untuk porsi sendiri, pesan 'ppyeo-haejangguk'.",
    dakgalbi: "Dak-galbi dihitung per porsi, biasanya minimal 2 porsi. Untuk 2 dewasa: 2–3 porsi.",
    dakhanmari: "Seekor ayam utuh direbus dalam satu panci — untuk 2–3 orang berbagi.",
    chicken: "Satu ekor ayam goreng Korea cukup untuk 1–2 dewasa. Bisa pesan 'setengah-setengah' (2 rasa).",
    jokbal: "Jokbal/bossam ada ukuran B / S / K — ukuran sedang untuk 2–3 dewasa.",
    hoe: "Sashimi campur dipesan per piring B / S / K — sedang untuk 2–3 orang.",
    jeongol: "Sup/rebusan sering per panci B / S / K — kecil biasanya untuk 2 dewasa.",
    gogi: "Daging dipesan per porsi (150–200g), biasanya minimal 2. Hitung ~1,5 porsi per orang.",
    bingsu: "Satu mangkuk bingsu besar dan manis — enak dibagi 1–2 orang.",
  },
};
function servingGuide(item, lang) {
  const nm = (item.name || "") + " " + (item.nameEn || "");
  for (const g of SERVING_GUIDES) {
    if (g.re.test(nm)) return (SERVING_TEXTS[lang] || SERVING_TEXTS.en)[g.key];
  }
  return null;
}

// 매움·1인분·몇 명이 먹는 양인지 작은 칩 묶음 — 목록 줄과 팝업에서 함께 쓴다
const MENU_SERVES_FMT = { ko: (s) => "👥 " + s + "인 기준", en: (s) => "👥 Serves " + s, ja: (s) => "👥 " + s + "人前", zh: (s) => "👥 " + s + "人份", zhTW: (s) => "👥 " + s + "人份", es: (s) => "👥 Para " + s, fr: (s) => "👥 Pour " + s, de: (s) => "👥 Für " + s, vi: (s) => "👥 Cho " + s + " người", th: (s) => "👥 สำหรับ " + s + " คน", ru: (s) => "👥 На " + s, id: (s) => "👥 Untuk " + s + " orang" };
function MenuChips({ item, lang }) {
  if (!item.spice && !item.solo && !item.serves) return null;
  return (
    <span className="inline-flex items-center" style={{ gap: 5, marginTop: 4, flexWrap: "wrap" }}>
      {item.spice > 0 && (
        <span style={{ borderRadius: 999, padding: "1.5px 7px", fontSize: 11.5, background: "rgba(224,49,73,0.08)", color: "#E03149", fontFamily: "'Noto Sans KR', sans-serif" }}>{"🌶️".repeat(Math.min(item.spice, 3))}</span>
      )}
      {item.solo && (
        <span style={{ borderRadius: 999, padding: "1.5px 7px", fontSize: 11.5, background: COLORS.soft, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>🍽️ {MENU_SOLO_LABELS[lang] || MENU_SOLO_LABELS.en}</span>
      )}
      {item.serves && (
        <span style={{ borderRadius: 999, padding: "1.5px 7px", fontSize: 11.5, background: COLORS.soft, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{(MENU_SERVES_FMT[lang] || MENU_SERVES_FMT.en)(item.serves)}</span>
      )}
    </span>
  );
}

function MenuRow({ item, lang, onOpen }) {
  const name = loc(item, "name", lang);
  const summary = localSummary(item, lang);
  const hasPhoto = !isPictogram(item.image);
  const priceText = menuPriceText(item.price, lang);
  return (
    <button onClick={() => onOpen(item)} className="w-full text-left flex items-center" style={{ gap: 12, padding: "12px 0", background: "transparent", border: "none", borderBottom: `1px solid ${COLORS.border}` }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="flex items-baseline justify-between" style={{ gap: 8 }}>
          <span style={{ fontSize: 13.5, fontWeight: 800, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", minWidth: 0 }}>{name}</span>
          {priceText && <span className="shrink-0" style={{ fontSize: 12.5, fontWeight: 800, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>{priceText}</span>}
        </div>
        {summary && (
          <p style={{ margin: "3px 0 0", fontSize: 11.5, color: COLORS.gray, lineHeight: 1.5, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", fontFamily: "'Noto Sans KR', sans-serif" }}>{summary}</p>
        )}
        <div className="flex items-center" style={{ gap: 7 }}>
          <MenuChips item={item} lang={lang} />
          {item.mentionCount > 0 && (
            <span className="flex items-center" style={{ gap: 3, marginTop: 4, fontSize: 11.5, color: COLORS.gray, fontFamily: "'IBM Plex Mono', monospace" }}>💬 {item.mentionCount}</span>
          )}
        </div>
      </div>
      {hasPhoto ? (
        <div className="relative shrink-0" style={{ width: 84, height: 84, borderRadius: 14, overflow: "hidden", border: `1px solid ${COLORS.border}` }}>
          <img src={item.image} alt={name} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <div className="absolute flex items-center justify-center" style={{ bottom: 5, right: 5, width: 18, height: 18, borderRadius: 999, background: "var(--overlay)", color: "#fff", fontSize: 11.5, lineHeight: 1 }}>›</div>
        </div>
      ) : (
        <span className="shrink-0 flex items-center justify-center" style={{ width: 22, height: 22, borderRadius: 999, background: COLORS.soft, color: COLORS.gray, fontSize: 12, lineHeight: 1 }}>›</span>
      )}
    </button>
  );
}

// 쿠팡이츠식 섹션 구분 띠 — 좌우 여백(20px)을 뚫고 화면 끝까지 이어지는 옅은 띠
function SectionGap() {
  // 절과 절 사이. 그전에는 **8px짜리 분홍 띠**가 화면을 가로질렀다 —
  // 카드가 머리카락 같은 1px 테두리로 정리된 것과 견주면 혼자 너무 무거웠다
  // (2026-08-01 사용자 지시: "상세 화면도 카드에 맞춰 정리").
  // 1px 선으로 낮추고 여백은 그대로 둔다 — 절을 가르는 건 선이 아니라 여백이다.
  return <div aria-hidden="true" style={{ height: 1, background: COLORS.border, margin: "22px -20px" }} />;
}

function MenuDetailScreen({ item, restaurant, lang, onClose }) {
  const t = STRINGS[lang];
  const name = loc(item, "name", lang);
  const summary = localSummary(item, lang);
  const restaurantName = loc(restaurant, "name", lang);
  return (
    <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 20 }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute overflow-y-auto"
        style={{ left: 0, right: 0, bottom: 0, maxHeight: "82%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
      >
        <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 16 }} />
        {/* 이모지 픽토그램이면 큰 이미지 칸을 통째로 숨긴다 — 글 중심의 깔끔한 팝업 */}
        {!isPictogram(item.image) && (
          <img src={item.image} alt={name} loading="lazy" decoding="async" style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 18, marginBottom: 14 }} />
        )}
        <p style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 2 }}>{restaurantName}</p>
        <div className="flex items-center" style={{ gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 17, color: COLORS.ink }}>{name}</span>
          {menuPriceText(item.price, lang) && (
            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14, color: COLORS.pink }}>{menuPriceText(item.price, lang)}</span>
          )}
          {item.mentionCount > 0 && (
            <span style={{ borderRadius: 999, padding: "2px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, background: COLORS.pinkSoft, color: COLORS.pink }}>{item.mentionCount}{t.mentionUnit}</span>
          )}
        </div>
        <div style={{ marginBottom: 12 }}><MenuChips item={item} lang={lang} /></div>
        {/* 음식 이해 가이드: 대·중·소, 인분, 한 마리 같은 한국식 주문 단위를 설명 */}
        {servingGuide(item, lang) && (
          <div className="flex" style={{ gap: 8, marginBottom: 14, borderRadius: 14, padding: "11px 13px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}` }}>
            <span style={{ fontSize: 13, flexShrink: 0 }}>💡</span>
            <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>{servingGuide(item, lang)}</p>
          </div>
        )}
        {summary && (
          <React.Fragment>
            <p style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.pink, fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 8 }}>{t.menuReviewTitle}</p>
            <p style={{ marginBottom: 16, borderRadius: 16, padding: 14, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13, lineHeight: 1.7, color: COLORS.ink, background: COLORS.soft }}>{summary}</p>
          </React.Fragment>
        )}
        {/* 이 메뉴의 실제 사진: 네이버 이미지 검색으로 연결 (검색은 한국어 이름이 정확해서
            화면 언어와 무관하게 한국어 가게명+메뉴명으로 검색한다) */}
        <a
          href={naverImageSearchUrl(restaurant.name, item.name)}
          target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center"
          style={{ gap: 7, marginBottom: 16, borderRadius: 14, padding: "12px 8px", background: "#03C75A", textDecoration: "none" }}
        >
          <span style={{ fontSize: 13 }}>📷</span>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 12.5, color: "#fff" }}>{menuPhotoLabel(lang)}</span>
        </a>
        {item.sources && item.sources.length > 0 && (
          <div className="flex" style={{ gap: 8, overflowX: "auto", paddingBottom: 4 }}>
            {item.sources.map((s, i) => <SourceChip key={i} source={s} />)}
          </div>
        )}
      </div>
    </div>
  );
}

// 사진을 자르지 않고 16:9 틀에 통째로 담는다. 남는 공간은 같은 사진을
// 흐리게 깔아 자연스럽게 채운다 (썸네일 시안 3번 — 사용자 결정).
// attribution: Google 지도 실제 사진일 때 촬영자 표기 (Google Places 이용 약관 요구사항).
// 🖼️ 카드·상세 화면의 사진 틀.
//
// 🚨 **여기에 지연 로딩이 없어서 앱이 멈췄다** (2026-07-31, 사용자가 화면을 보내 주셨다).
//    이 컴포넌트는 목록 카드마다 하나씩 쓰인다. 그런데 '전국'을 고르면 앱이 걸러진 목록을
//    통째로 그리므로(`list.map`) **카드 6,405장**이 한 번에 만들어진다.
//    지연 로딩이 없으면 그 순간 사진 요청 **6,405개**가 한꺼번에 나간다 —
//    저장된 사진이 5,800곳 · 평균 339KB이니 **1.9GB 어치**를 동시에 부르는 셈이다.
//    API 응답(압축 687KB)은 이것에 비하면 아무것도 아니다.
//
//    ⚠️ 아래 `<img>`가 두 개라서 요청도 두 배일 것 같지만 **아니다.** 둘의 src가 같아서
//       브라우저가 한 번만 받아 재사용한다. 대신 **그리는 비용은 두 배**다 —
//       흐린 배경 쪽은 blur(14px) 필터가 걸려 있어 장당 합성 비용이 크다.
//       지연 로딩을 걸면 화면 밖 카드는 받지도 그리지도 않으므로 둘 다 해결된다.
// 🖼️ **사진을 설명하는 alt** (2026-09-11, 사용자 지시 4순위 + 예시).
//   "키워드만 나열하지 말고 사진 내용을 자연스럽게 설명한다" —
//   예) `Korean BBQ restaurant in Gangnam, Seoul` · `광장시장 — 종로 전통시장`
//   왜 필요한가 — 눈이 안 보이는 사람이 듣는 문장이고, 구글이 사진을 이해하는 유일한 단서다.
//   지금까지 카드·상세의 큰 사진은 **상호만** 적혀 있었고 갤러리는 아예 비어 있었다.
//   ⚠️ 없는 걸 지어내지 않는다 — 음식 갈래나 동네가 비면 그 칸은 빼고 이어 붙인다.
function photoAlt(r, lang) {
  const name = loc(r, "name", lang);
  const cuisine = loc(r, "cuisine", lang);
  const area = regionLabel(r.region, lang);
  const ko = lang === "ko";
  const tail = [cuisine, area].filter(Boolean).join(ko ? " · " : ", ");
  if (!tail) return name;
  return ko ? `${name} — ${tail}` : `${name} — ${cuisine || "Korean"} restaurant in ${area}`;
}

function ThumbBox({ src, alt, radius, attribution, attributionPos, ratio }) {
  // attributionPos "top": 상세 화면처럼 사진 아래쪽에 다른 요소(제목 카드)가 겹칠 때
  // 촬영자 표기를 사진 위쪽으로 올려 가려지지 않게 한다.
  //
  // 🚨 **오른쪽에 두면 안 된다** (2026-09-16에 화면을 찍어 보고 찾았다).
  //   예전에는 `right: 58` 로 ♥ 단추 하나만 피해 뒀는데, 그 뒤 🔗 단추가 하나 더
  //   생기면서 **34px 겹쳤다** — 측정값: 표기 231~332, 🔗 단추 298~332.
  //   화면에서는 "한국관광공사"가 단추에 가려 반쯤만 읽혔다. 사진 출처는 저작권
  //   표기라 가려지면 안 된다(CLAUDE.md 저작권 항목).
  //   → **왼쪽(뒤로가기 단추 옆)으로 옮긴다.** 오른쪽 단추는 앞으로도 늘 수 있지만
  //     왼쪽에는 뒤로가기 하나뿐이라 자리를 다투지 않는다. 숫자를 다시 맞출 일이 없다.
  //     (뒤로가기는 16~58 이므로 66 이면 8px 뜬다.)
  const posStyle = attributionPos === "top"
    ? { top: 21, left: 66, right: "auto" }
    : { bottom: 5 };
  return (
    <div className="relative" style={{ width: "100%", aspectRatio: ratio || "16 / 9", borderRadius: radius, overflow: "hidden", background: "#17171c" }}>
      {/* loading="lazy" — 화면에 가까워질 때만 받는다. decoding="async" — 해독이 스크롤을 막지 않게. */}
      {/* ⬇️ 뒤에 깔리는 **같은 사진의 흐린 복사본**이다. alt를 비우고 aria-hidden을 다는 것이
          맞다 — 채우면 스크린리더가 같은 설명을 두 번 읽는다. (2026-09-11 확인) */}
      <img src={src} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(14px) brightness(0.9)", transform: "scale(1.2)" }} />
      {/* 🩹 **사진이 죽으면 조용히 감춘다** (2026-09-16에 화면을 찍어 보고 찾았다).
          기본 동작은 대체 글자(alt)를 그 자리에 뿌리는 것인데, 카드에서는 그 글자가
          '언급 수' 배지 위로 겹쳐 두 줄이 포개져 읽히지 않았다. 감추면 어두운 바탕만
          남아 깔끔하다 — **가게 이름은 카드 바로 아래에 글자로 또 있으므로** 화면
          읽기 프로그램에도 잃는 정보가 없다.
          ⚠️ 실제로 생긴다: 카드 사진이 유튜브 썸네일일 때가 있는데 영상이 지워지면
             그 주소가 죽는다. 구글 사진 주소도 만료될 수 있다. */}
      <img src={src} alt={alt} loading="lazy" decoding="async"
        onError={(e) => { e.currentTarget.style.display = "none"; }}
        style={{ position: "relative", width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
      {attribution && (
        <span style={{ position: "absolute", right: 6, ...posStyle, fontSize: 11.5, color: "rgba(255,255,255,0.75)", background: "rgba(0,0,0,0.35)", borderRadius: 999, padding: "2px 7px" }}>
          📷 {attribution.name || "Google"}
        </span>
      )}
    </div>
  );
}

// ── 매장 등급제 (사용자 결정 2026-07-22, 디자인 A+D 조합) ──
// 등급 문구를 2026-07-25에 사용자 지시로 단순화했다 — 손님이 한눈에 알아보게 '추천 강도'로만 말한다.
//   red = 강력추천 / green = 추천 / black = 설명 없이 색 이름만 (멘트 없음)
// 이 문구는 상세·카드 소개글 규칙과도 짝을 이룬다(레드 "강추" 문구, 그린 "추천" 문구, 블랙 문구 없음).
// 등급 없음(수집 중) = 사진 없는 컴팩트 줄 카드로 표시 (동네 밀도용)
// ⚠️ 판정 기준 자체는 server/grade-rules.js에 있다 — 여기는 표기만 담당한다.
// 🥇 **골드 신설** (2026-08-04 사용자 결정: "상위 골드 하나 추가해서 골드 레드 그린으로.
//    블랙은 동네 어디에도 있는 그런 분류니"). 네 칸의 뜻이 이렇게 갈린다:
//      골드 — 전국에서 손꼽히는 곳    레드 — 그 도시에서 손꼽히는 곳
//      그린 — 추천할 만한 곳          블랙 — 동네마다 있는 보통 가게
//    ⚠️ 색은 **다크 모드에서도 읽혀야** 한다. 금색을 밝게 쓰면 흰 배지 글씨가 날아가므로
//       배지 바탕으로 쓸 수 있는 짙은 금(#B8860B 계열)을 골랐다 — 백년가게 배지와 같은 계열.
const GRADE_COLORS = { gold: "#B8860B", red: "#E03131", green: "#2F9E44", black: "#1A1A1A" };
const GRADE_LABELS = {
  // 🌐 "전국구"·"全国区"는 정치판 용어(전국구 국회의원)에서 온 속어라 외국인은 물론
  //    한국어 학습자도 뜻을 짐작하기 어렵다 (2026-08-26 사용자 지적: "외국인이 전국구
  //    뜻 알까"). "전국 유명"으로 바꿔 뜻이 글자 그대로 읽히게 한다. 일본어도 같은
  //    속어(全国区)를 빌려 쓰고 있어 "全国的に有名"로 함께 고친다.
  gold: { ko: "골드 · 전국 유명", en: "GOLD · Nationally famous", ja: "ゴールド · 全国的に有名", zh: "金级 · 全国闻名", zhTW: "金級 · 全國聞名", es: "ORO · Fama nacional", fr: "OR · Renommée nationale", de: "GOLD · Landesweit bekannt", vi: "VÀNG · Nổi tiếng toàn quốc", th: "ทอง · ดังทั่วประเทศ", ru: "ЗОЛОТО · Известно по всей стране", id: "EMAS · Terkenal se-Korea" },
  red: { ko: "레드 · 강력추천", en: "RED · Highly recommended", ja: "レッド · 強くおすすめ", zh: "红级 · 强烈推荐", zhTW: "紅級 · 強烈推薦", es: "ROJO · Muy recomendado", fr: "ROUGE · Vivement recommandé", de: "ROT · Sehr empfohlen", vi: "ĐỎ · Rất nên thử", th: "แดง · แนะนำอย่างยิ่ง", ru: "КРАСНЫЙ · Очень рекомендуем", id: "MERAH · Sangat direkomendasikan" },
  green: { ko: "그린 · 추천", en: "GREEN · Recommended", ja: "グリーン · おすすめ", zh: "绿级 · 推荐", zhTW: "綠級 · 推薦", es: "VERDE · Recomendado", fr: "VERT · Recommandé", de: "GRÜN · Empfohlen", vi: "XANH · Nên thử", th: "เขียว · แนะนำ", ru: "ЗЕЛЁНЫЙ · Рекомендуем", id: "HIJAU · Direkomendasikan" },
  // 블랙은 설명을 붙이지 않는다 (사용자 지시 2026-07-25) — 색 이름만 남긴다.
  black: { ko: "블랙", en: "BLACK", ja: "ブラック", zh: "黑级", zhTW: "黑級", es: "NEGRO", fr: "NOIR", de: "SCHWARZ", vi: "ĐEN", th: "ดำ", ru: "ЧЁРНЫЙ", id: "HITAM" },
  none: { ko: "리뷰 수집 중", en: "Reviews pending", ja: "レビュー収集中", zh: "收集评价中", zhTW: "收集評價中", es: "Reseñas en curso", fr: "Avis en cours", de: "Bewertungen folgen", vi: "Đang thu thập đánh giá", th: "กำลังรวบรวมรีวิว", ru: "Собираем отзывы", id: "Mengumpulkan ulasan" },
};
function gradeLabel(grade, lang) {
  const g = GRADE_LABELS[grade] || GRADE_LABELS.none;
  return g[lang] || g.en;
}

// 🏅 등급이 어떻게 정해지는지 — ⓘ 시트에서 공개한다 (2026-08-21 홍보 조언 반영:
//    "등급 산정 기준을 공개하고 과장 표현 금지". 기준을 숨기면 등급은 그냥 색깔이다).
//    ⚠️ 문구 원칙: 식당 무과금(초심 1)을 반드시 담고, "광고가 전혀 없다"는 쓰지 않는다.
const GRADE_INFO = {
  ko: { title: "등급은 어떻게 정해지나요?",
    gold: "재검증한 언급 1만 건 이상에 유튜브·공인 배지 근거까지 갖춘, 전국에서 찾아오는 곳",
    red: "상호·동네가 확인된 유튜브 영상과 블로그 언급이 많은 곳, 또는 미쉐린·블루리본·백년가게",
    green: "동네에서 꾸준히 언급되는 곳 (협찬 제외 블로그 기준)",
    black: "실존 확인만 된 곳 — 데이터가 쌓이면 등급이 올라가요",
    promise: "식당은 돈으로 등급·순위를 살 수 없습니다. 협찬 글은 세지 않아요." },
  en: { title: "How are grades decided?",
    gold: "Nationally famous: 10,000+ re-verified mentions plus YouTube or official-award evidence",
    red: "Many name-and-neighborhood-verified YouTube videos & blog mentions, or Michelin / Blue Ribbon / century-old-shop awards",
    green: "Consistently mentioned locally (sponsored posts excluded)",
    black: "Verified to exist — grades rise as data accumulates",
    promise: "Restaurants can never pay for a grade or ranking. Sponsored posts are not counted." },
  ja: { title: "等級はどう決まる?",
    gold: "再検証した言及1万件以上に加え、YouTube・公認バッジの根拠もある全国的に有名な店",
    red: "店名と地名が確認できたYouTube動画とブログ言及が多い店、またはミシュラン等の公認バッジ",
    green: "地元で継続的に言及されている店 (スポンサー記事は除外)",
    black: "実在確認のみ — データが集まると等級が上がります",
    promise: "店がお金で等級や順位を買うことはできません。広告記事はカウントしません。" },
  zh: { title: "等级如何评定?",
    gold: "复核提及超1万条, 且有YouTube或官方奖项佐证的全国闻名店",
    red: "经核实店名与位置的YouTube视频和博客提及多, 或获米其林等官方认证",
    green: "在当地被持续提及 (不含赞助文)",
    black: "仅确认真实存在 — 数据积累后等级会上升",
    promise: "餐厅无法花钱购买等级或排名。赞助文章不计入。" },
  zhTW: { title: "等級如何評定?",
    gold: "複核提及超1萬條, 且有YouTube或官方獎項佐證的全國聞名店",
    red: "經核實店名與位置的YouTube影片和部落格提及多, 或獲米其林等官方認證",
    green: "在當地被持續提及 (不含贊助文)",
    black: "僅確認真實存在 — 資料累積後等級會上升",
    promise: "餐廳無法花錢購買等級或排名。贊助文章不計入。" },
  es: { title: "¿Cómo se deciden los grados?",
    gold: "Fama nacional: más de 10.000 menciones verificadas más evidencia de YouTube o premios oficiales",
    red: "Muchos vídeos de YouTube y menciones de blog verificados, o premios como Michelin",
    green: "Mencionado constantemente en su zona (sin posts patrocinados)",
    black: "Existencia verificada — el grado sube al acumular datos",
    promise: "Ningún restaurante puede pagar por su grado o posición. No contamos posts patrocinados." },
  fr: { title: "Comment les grades sont-ils décidés ?",
    gold: "Renommée nationale : plus de 10 000 mentions re-vérifiées plus des preuves YouTube ou prix officiels",
    red: "Nombreuses vidéos YouTube et mentions de blog vérifiées, ou prix comme Michelin",
    green: "Mentionné régulièrement dans son quartier (posts sponsorisés exclus)",
    black: "Existence vérifiée — le grade monte avec les données",
    promise: "Aucun restaurant ne peut acheter son grade ou son rang. Les posts sponsorisés ne comptent pas." },
  de: { title: "Wie werden die Stufen vergeben?",
    gold: "Landesweit bekannt: über 10.000 nachgeprüfte Erwähnungen plus YouTube- oder offizielle Auszeichnungs-Belege",
    red: "Viele verifizierte YouTube-Videos und Blog-Erwähnungen, oder Auszeichnungen wie Michelin",
    green: "Vor Ort beständig erwähnt (ohne gesponserte Beiträge)",
    black: "Existenz bestätigt — die Stufe steigt mit den Daten",
    promise: "Kein Restaurant kann sich Stufe oder Platzierung erkaufen. Gesponserte Beiträge zählen nicht." },
  vi: { title: "Xếp hạng được quyết định thế nào?",
    gold: "Nổi tiếng toàn quốc: hơn 10.000 lượt nhắc đã kiểm chứng lại, kèm bằng chứng YouTube hoặc giải thưởng chính thức",
    red: "Nhiều video YouTube và bài blog đã xác minh tên quán & khu vực, hoặc giải thưởng như Michelin",
    green: "Được nhắc đến đều đặn tại địa phương (loại bài tài trợ)",
    black: "Chỉ mới xác nhận tồn tại — hạng sẽ tăng khi có thêm dữ liệu",
    promise: "Nhà hàng không thể trả tiền để mua hạng hay thứ tự. Bài tài trợ không được tính." },
  th: { title: "จัดอันดับอย่างไร?",
    gold: "ดังทั่วประเทศ: ถูกกล่าวถึงที่ยืนยันซ้ำแล้วกว่า 10,000 ครั้ง พร้อมหลักฐาน YouTube หรือรางวัลทางการ",
    red: "มีวิดีโอ YouTube และบล็อกที่ยืนยันชื่อร้านกับย่านจำนวนมาก หรือได้รางวัลอย่างมิชลิน",
    green: "ถูกกล่าวถึงสม่ำเสมอในท้องถิ่น (ไม่นับโพสต์สปอนเซอร์)",
    black: "ยืนยันว่ามีอยู่จริงเท่านั้น — อันดับจะสูงขึ้นเมื่อมีข้อมูลมากขึ้น",
    promise: "ร้านอาหารไม่สามารถจ่ายเงินซื้ออันดับได้ โพสต์สปอนเซอร์ไม่ถูกนับ" },
  ru: { title: "Как определяются уровни?",
    gold: "Известно по всей стране: более 10 000 перепроверенных упоминаний плюс подтверждение YouTube или официальных наград",
    red: "Много проверенных видео YouTube и упоминаний в блогах, либо награды вроде Michelin",
    green: "Постоянно упоминается в своём районе (без спонсорских постов)",
    black: "Подтверждено только существование — уровень растёт с данными",
    promise: "Ресторан не может купить уровень или место в списке. Спонсорские посты не учитываются." },
  id: { title: "Bagaimana peringkat ditentukan?",
    gold: "Terkenal se-Korea: 10.000+ sebutan terverifikasi ulang plus bukti YouTube atau penghargaan resmi",
    red: "Banyak video YouTube dan sebutan blog terverifikasi, atau penghargaan seperti Michelin",
    green: "Terus disebut di daerahnya (tanpa post sponsor)",
    black: "Baru terverifikasi ada — peringkat naik seiring data bertambah",
    promise: "Restoran tidak bisa membayar untuk peringkat. Post sponsor tidak dihitung." },
};
function gradeInfoText(lang) { return GRADE_INFO[lang] || GRADE_INFO.en; }
// 등급 정렬 가중치: 골드 > 레드 > 그린 > 블랙 > 수집 중 (같은 등급 안에서는 언급 수 순)
// ⚠️ server/catalog.js에도 같은 값이 있다 — 한쪽만 고치면 목록 차례가 화면과 어긋난다.
const GRADE_WEIGHT = { gold: 4, red: 3, green: 2, black: 1 };

// 📖 목록 아래 "더 보기" 단추 문구 (12개 언어).
const MORE_LABEL = {
  ko: "더 보기", en: "Show more", ja: "もっと見る", zh: "查看更多", zhTW: "查看更多",
  es: "Ver más", fr: "Voir plus", de: "Mehr anzeigen", vi: "Xem thêm",
  th: "ดูเพิ่มเติม", ru: "Показать ещё", id: "Lihat lainnya",
};

// 첫 화면에 먼저 받아 그릴 곳 수. 390px 화면에 카드가 대여섯 장 보이므로 60이면 넉넉하다.
const FIRST_PAGE = 60;

// 식당이 아닌 '가게' 카테고리 — 여기 있는 key는 등급 문구를 안 붙이고 아이콘도 따로 쓴다.
const SHOP_ICONS = { oliveyoung: "💄", daiso: "🛍️" };
// 🧱 사진 없는 매장용 컴팩트 카드 — **반 칸짜리 세로형** (2026-08-18 사용자 지시:
//   "사진 없는 매장은 카드를 조금 작게 사용해서 촘촘히 배치 — 가게명 기본정보만").
//   전국 발굴이 카카오로 넓어지며 사진 없는 새 매장이 대량으로 들어왔는데, 이들을
//   사진 카드로 그리면 시커먼 빈 사진 자리가 화면을 다 먹는다. 그래서:
//   · 사진 자리 없음 — 이름 줄 + 종류·동네 줄, 두 줄이면 끝 (키가 사진 카드의 ¼)
//   · 2열 격자의 **반 칸**에 들어간다 (예전에는 가로로 긴 한 줄이라 두 칸을 다 썼다)
//   · 등급 색은 남긴다 — 테두리와 점. 언급 수도 한 줄에 얹는다(둘 다 사용자 유지 지시가
//     있던 것들이고, 키를 키우지 않는다)
function CompactCard({ r, onOpen, showRegion, lang }) {
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  const gc = GRADE_COLORS[r.grade];
  const mentions = r.blogOrganic != null ? r.blogOrganic : r.blogCount;
  return (
    <button onClick={() => onOpen(r)} className="w-full text-left" style={{ borderRadius: 13, padding: "9px 10px 10px", background: COLORS.paper, border: `1.5px solid ${gc || COLORS.border}`, minWidth: 0 }}>
      <span className="flex items-center" style={{ gap: 5, minWidth: 0 }}>
        {/* 등급 점 — 사진 카드의 등급 줄과 같은 문법. 식당이 아닌 가게(다이소 등)는 아이콘으로 대신한다 */}
        {gc ? <span style={{ width: 6, height: 6, borderRadius: 999, background: gc === GRADE_COLORS.black ? "var(--ink)" : gc, display: "inline-block", flexShrink: 0 }} />
            : SHOP_ICONS[r.category] ? <span style={{ fontSize: 11, flexShrink: 0 }}>{SHOP_ICONS[r.category]}</span> : null}
        <span style={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: 12.5, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{displayName}</span>
        {mentions > 0 && (
          <span className="shrink-0 flex items-center" style={{ gap: 2 }}>
            <span style={{ fontSize: 9.5 }}>💬</span>
            <span style={{ fontSize: 10, color: COLORS.gray, fontFamily: "'IBM Plex Mono', monospace" }}>{mentions >= 1000 ? (mentions / 1000).toFixed(mentions >= 10000 ? 0 : 1) + "k" : mentions}</span>
          </span>
        )}
      </span>
      <span style={{ display: "block", marginTop: 3, fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {displayCuisine}{showRegion && r.region ? " · " + regionLabel(r.region, lang) : ""}
      </span>
    </button>
  );
}

// ↔️ 가로로 넘치는 줄을 감싸는 껍데기 — "옆에 더 있다"를 눈으로 알려 준다 (2026-07-31).
//    그전에는 그냥 overflowX:auto였다. 스크롤바는 앱 전체에서 숨겨 놨으므로(index.html)
//    **오른쪽 항목이 뚝 잘린 것**말고는 신호가 없었다 — 잘린 글자("St…")는 신호가 아니라
//    글자가 깨진 것처럼 보인다. 실제로 장르 아이콘 줄이 그렇게 보였다.
//    · 넘치는 쪽 끝에만 배경색 페이드를 깔아 내용이 스르르 사라지게 한다
//    · 그 방향으로 끝까지 밀면 그 쪽 페이드가 사라진다 → 아직 남은 방향만 알려 준다
//    · 페이드는 pointerEvents:none — 덮고 있는 버튼을 못 누르게 되면 안 된다
//    · 페이드 색은 --paper → --paper-0(같은 색 알파 0). `transparent`로 끝내면 허연 띠가 생긴다.
function ScrollRow({ children, gap = 8, rowClassName = "flex", className = "", style = {}, rowStyle = {} }) {
  const ref = React.useRef(null);
  const [edge, setEdge] = useState({ left: false, right: false });
  const update = () => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const left = el.scrollLeft > 4;
    const right = max > 4 && el.scrollLeft < max - 4;
    // 값이 그대로면 **같은 객체**를 돌려줘 다시 그리지 않게 한다.
    // 아래에서 매 렌더 뒤에 부르므로, 새 객체를 만들면 무한히 다시 그린다.
    setEdge((p) => (p.left === left && p.right === right ? p : { left, right }));
  };
  // 목록·언어·창 크기가 바뀌면 넘침 여부도 바뀐다 — 매 렌더 뒤에 다시 잰다
  useEffect(update);
  useEffect(() => {
    window.addEventListener("resize", update);
    // 폰트는 화면을 막지 않고 늦게 온다(index.html 참고). 글꼴이 바뀌면 글자 폭도 바뀌므로
    // 그때 한 번 더 재야 페이드가 맞는다.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update).catch(() => {});
    return () => window.removeEventListener("resize", update);
  }, []);
  const fade = { top: 0, bottom: 0, width: 26, pointerEvents: "none", transition: "opacity .18s" };
  return (
    <div className={"relative " + className} style={style}>
      <div ref={ref} onScroll={update} className={rowClassName} style={{ gap, overflowX: "auto", WebkitOverflowScrolling: "touch", ...rowStyle }}>
        {children}
      </div>
      <div aria-hidden="true" className="absolute" style={{ ...fade, left: 0, opacity: edge.left ? 1 : 0, background: "linear-gradient(90deg, var(--paper) 20%, var(--paper-0))" }} />
      <div aria-hidden="true" className="absolute" style={{ ...fade, right: 0, opacity: edge.right ? 1 : 0, background: "linear-gradient(270deg, var(--paper) 20%, var(--paper-0))" }} />
    </div>
  );
}

// 🧱 **narrow = 2열 격자에 들어간 카드** (2026-08-01 사용자 결정: "2번적용").
//    한 화면에 2곳만 보이던 것이 4곳 보인다. 폭이 절반(약 170px)이 되므로 글자·배지를 줄인다.
//    ⚠️ **줄이되 빼지 않는 것 두 가지** (사용자 지시: "색테두리 유지 언급수 유지"):
//       · 등급 색 테두리 — 이 앱이 가게를 가르는 방식 그 자체다
//       · 언급 수 배지 — 별점을 안 쓰는 대신 내놓는 유일한 근거다
//    ✂️ 대신 **좁은 칸에서 빼는 것**: 역·혼밥·구이·매운맛 칩. 넷 다 줄바꿈으로 카드 키를
//       들쭉날쭉하게 만드는데, 상세 화면을 열면 정보 카드에 그대로 다 있다.
//       3대 맛집·수상 배지는 드물고 결정적이라 남긴다.
function RestaurantCard({ r, onOpen, showRegion, lang, fav, onToggleFav, narrow, onExplain }) {
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  const displaySummary = localSummary(r, lang);
  const displayRegion = regionLabel(r.region, lang);
  // 🎨 등급 테두리 두께 (2026-08-26 재조정).
  //    2026-07-31엔 "빨간 테두리가 화면 대부분을 차지"라 3.5px→1.5px로 줄였는데,
  //    이번엔 반대로 "골드·레드인지 안 보인다, 그냥 디자인 같다"는 지적이 나왔다 —
  //    1.5px가 너무 얇아 등급 표시가 아니라 카드 색조로 읽힌 것.
  //    **골드·레드만**(신뢰성이 앱의 존재 이유인 두 등급, CLAUDE.md 초심) 이중 테두리로
  //    한 번 더 강조한다 — 안쪽 2px 선 + 배경색 틈 + 바깥쪽 2px 선. 네 변 전체를 두껍게
  //    칠하는 게 아니라 '두 겹 테'로 보이게 해서, 두께는 전보다 늘지만 화면을 덮진 않는다.
  //    그린·블랙은 그대로 1.5px 홑줄 — 다 두꺼우면 처음 지적(화면 대부분 차지)이 되돌아온다.
  //    그림자는 건드리지 않는다 — --card-shadow가 라이트에서만 카드를 띄우고 다크에서는
  //    none이라, 인라인으로 그림자를 주면 그 테마 규칙을 깨뜨린다.
  const isTrustGrade = r.grade === "gold" || r.grade === "red";
  const gradeBorderStyle = GRADE_COLORS[r.grade]
    ? isTrustGrade
      ? { border: `2px solid ${GRADE_COLORS[r.grade]}`, boxShadow: `0 0 0 1.5px var(--page-bg), 0 0 0 3.5px ${GRADE_COLORS[r.grade]}` }
      : { border: `1.5px solid ${GRADE_COLORS[r.grade]}` }
    : {};
  return (
    <button onClick={() => onOpen(r)} className="app-card w-full text-left" style={{ marginBottom: narrow ? 0 : 16, ...(narrow ? { padding: "6px 6px 8px", borderRadius: 16 } : {}), ...gradeBorderStyle }}>
      <div className="relative">
        {/* 📷 좁은 칸에서는 사진을 **4:3으로 키운다** (2026-08-01 사용자 지시: "사진을 키우고").
            폭이 절반이라 16:9 그대로면 사진이 띠처럼 얇아져 무슨 음식인지 안 보인다.
            같은 폭에서 세로가 33% 길어진다. */}
        <ThumbBox src={r.image} alt={photoAlt(r, lang)} radius={narrow ? 11 : 14} attribution={r.photoAttribution} ratio={narrow ? "4 / 3" : null} />
        <StampBadge blogCount={r.blogOrganic != null ? r.blogOrganic : r.blogCount} ytCount={r.ytCount} lang={lang} narrow={narrow} onExplain={onExplain} />
        {/* 등급 칩 — 사진 좌하단 (좌상단은 언급 수, 우상단은 찜 버튼이 차지) */}
        {!narrow && GRADE_COLORS[r.grade] && (
          <span className="absolute" style={{ bottom: narrow ? 7 : 10, left: narrow ? 7 : 10, borderRadius: 999, padding: narrow ? "2px 7px" : "3px 10px", fontSize: narrow ? 8.5 : 10, fontWeight: 900, background: GRADE_COLORS[r.grade], color: "#fff", fontFamily: "'Noto Sans KR', sans-serif", boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }}>
            {/* 좁은 칸에서는 **색 이름만** 남긴다. "레드 · 강력추천"이 통째로 들어가면
                칩이 사진 폭의 절반을 먹고 오른쪽 사진 출처 글자와 겹친다(실제로 겹쳤다).
                뜻은 목록 바로 위 등급 범례가 그대로 말해 주고 있어 잃는 게 없다. */}
            {narrow ? gradeLabel(r.grade, lang).split(" · ")[0] : gradeLabel(r.grade, lang)}
          </span>
        )}
        {/* 찜 버튼 — 카드 열기와 겹치지 않게 클릭 전파를 막는다 (카드가 button이라 span으로 처리) */}
        <span
          role="button"
          aria-label="favorite"
          onClick={(e) => { e.stopPropagation(); onToggleFav(r.id); }}
          className="absolute flex items-center justify-center"
          style={{ top: narrow ? 7 : 10, right: narrow ? 7 : 10, width: narrow ? 24 : 28, height: narrow ? 24 : 28, borderRadius: 999, background: fav ? COLORS.pink : "var(--float)", cursor: "pointer" }}
        >
          <span style={{ fontSize: narrow ? 11 : 13, color: fav ? "#fff" : COLORS.ink }}>{fav ? "♥" : "♡"}</span>
        </span>
      </div>
      <div style={{ padding: narrow ? "8px 2px 0" : "10px 2px 0", ...(narrow ? { minWidth: 0, overflow: "hidden" } : {}) }}>
        {/* 🔴 **등급을 사진 밖 텍스트로** (2026-08-01 사용자 지시: "레드를 사진 밖 텍스트로").
            사진 위에 얹으면 음식을 가리고 사진 출처 글자와도 자리를 다툰다.
            이 목록에는 등급이 있는 곳만 들어오므로 이 줄은 **모든 카드에 반드시 있다** —
            줄 수가 같아야 칸이 어긋나지 않는다.
            ⚠️ 블랙만 --ink로 쓴다. 등급색(#1A1A1A)을 글자색으로 쓰면 다크 모드에서
               배경(#26262B)에 묻혀 안 보인다. --ink는 테마에 따라 알아서 뒤집힌다. */}
        {narrow && GRADE_COLORS[r.grade] && (
          <span className="flex items-center" style={{ gap: 5, marginBottom: 3, minWidth: 0, overflow: "hidden" }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: GRADE_COLORS[r.grade], display: "inline-block", flexShrink: 0 }} />
            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 11.5, letterSpacing: 0.2, whiteSpace: "nowrap", flexShrink: 0, color: r.grade === "black" ? COLORS.ink : GRADE_COLORS[r.grade] }}>
              {gradeLabel(r.grade, lang).split(" · ")[0]}
            </span>
            {/* 🎗️ **등급 옆 자리는 대표 인증 배지가 쓴다** (2026-08-04 사용자 지시:
                "3대 맛집은 상세 페이지로 옮기고 블루리본을 그 자리로").
                이 자리에 3대 맛집을 뒀던 이유는 그대로다(2026-08-01) — 아래로 한 줄을 더
                두면 있는 카드만 키가 커져 칸이 어긋나는데, 등급 줄은 모든 카드에 있으니
                거기 얹으면 줄 수가 그대로다. **무엇을 얹느냐만 바뀌었다.**
                · 3대 맛집은 널리 쓰이되 출처가 제각각인 통칭이고,
                  블루리본·미쉐린은 발행처가 분명한 인증이라 외국인에게 더 잘 읽힌다.
                ⚠️ 좁은 칸에서는 **첫 개만** 쓴다 — 두 개 이상 달린 곳을 다 넣으면 그 카드만
                   줄이 넘어간다. 전부(3대 맛집 포함)는 상세 화면에 있다. */}
            {topAwards(r.awards).length > 0 && (() => {
              const k = topAwards(r.awards)[0];
              const d = AWARD_DEFS[k];
              return d ? (
                <span className="flex items-center" style={{ gap: 3, borderRadius: 999, padding: "1px 7px", background: d.bg, color: "#fff", fontSize: 11.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {d.emoji} {awardShortLabel(k, lang)}
                </span>
              ) : null;
            })()}
          </span>
        )}
        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: narrow ? 13 : 16, color: COLORS.ink, display: "block", lineHeight: 1.3, ...(narrow ? { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } : {}) }}>{displayName}</span>
        <div className="flex items-center" style={{ gap: 6, marginTop: 4, flexWrap: narrow ? "nowrap" : "wrap", ...(narrow ? { whiteSpace: "nowrap", overflow: "hidden" } : {}) }}>
          {/* 별점은 실제 데이터가 아니라서 표시하지 않는다(예시 수치 노출 방지 — 언급 수만 근거로 보여줌) */}
          <span style={{ fontSize: narrow ? 10.5 : 12, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", ...(narrow ? { minWidth: 0, flex: "0 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } : {}) }}>{displayCuisine}</span>
          {!narrow && r.station && (
            <React.Fragment>
              <span style={{ color: COLORS.gray, fontSize: 12 }}>·</span>
              <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>🚇 {loc(r.station, "name", lang)}</span>
            </React.Fragment>
          )}
          {!narrow && r.solo && (
            <span style={{ fontSize: 11.5, borderRadius: 999, padding: "2px 8px", background: COLORS.pinkSoft, color: COLORS.pink, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>🍽️ {soloLabel(lang)}</span>
          )}
          {/* 🔥 구워주는 집 — 외국인에게는 1인분 가능 배지만큼 중요한 정보라 카드에서 바로 보이게 한다 */}
          {!narrow && r.grill && grillLabel(r.grill, lang) && (
            <span style={{ fontSize: 11.5, borderRadius: 999, padding: "2px 8px", background: "#FFF1E0", color: "#B4560A", fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>🔥 {grillLabel(r.grill, lang)}</span>
          )}
          {!narrow && r.spice > 0 && (
            <span style={{ fontSize: 11.5, borderRadius: 999, padding: "2px 8px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{"🌶️".repeat(r.spice)} {spiceLabel(r.spice, lang)}</span>
          )}
          {showRegion && (
            <React.Fragment>
              <span style={{ color: COLORS.gray, fontSize: 12, flexShrink: 0 }}>·</span>
              {/* 도시는 짧고 중요하다 — 메뉴가 길면 메뉴를 …로 줄이고 도시는 끝까지 남긴다 */}
              <span style={{ fontSize: narrow ? 10.5 : 12, color: COLORS.pink, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", flexShrink: 0 }}>{displayRegion}</span>
            </React.Fragment>
          )}
        </div>
        {/* 🧱 좁은 칸(2열)에서는 **상호·메뉴·도시 세 가지만** 남긴다
            (2026-08-01 사용자 지시: "칸 맞추게 텍스트 가게 이름 메뉴 도시 만").
            3대 맛집·수상 배지와 한 줄 설명은 있는 곳과 없는 곳이 섞여 있어
            카드 키가 제각각이 되고, 그러면 옆 칸과 아래 줄이 어긋난다.
            뺀 것들은 카드를 누르면 상세 화면에 그대로 다 있다. */}
        {/* 🏆 3대 맛집은 **상세 화면에만** 둔다 (2026-08-04 사용자 지시). 카드에는 인증 배지만. */}
        {!narrow && <AwardBadges awards={topAwards(r.awards)} lang={lang} compact />}
        {/* 멘트 없는 곳(블랙 등급)은 빈 줄이 생기지 않도록 아예 안 그린다 */}
        {!narrow && displaySummary && (
          <p style={{ marginTop: 4, fontFamily: "'Noto Sans KR', sans-serif", fontSize: narrow ? 10.5 : 12, color: COLORS.gray, lineHeight: 1.5, ...(narrow ? { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" } : {}) }}>{displaySummary}</p>
        )}
      </div>
    </button>
  );
}

// 🗺️ 카카오·네이버 두 알약 단추 한 쌍. 길찾기 카드와 **같은 색·같은 모양**을 쓴다 —
//    짐 보관 카드에서 생김새가 달라지면 손님은 다른 기능으로 읽는다.
//    짧은 이름을 쓰는 이유: 이 쌍은 카드 안에 들어가 폭이 좁다("View on Kakao Map"은 넘친다).
function MapPair({ lang, onKakao, onNaver }) {
  const ko = lang === "ko";
  return (
    <div className="flex" style={{ gap: 8 }}>
      <button onClick={onKakao} className="flex items-center justify-center"
        style={{ flex: 1, gap: 6, borderRadius: 999, padding: "10px 0", background: "#FEE500", border: "1px solid #FEE500", cursor: "pointer" }}>
        <span style={{ fontSize: 12.5 }}>📍</span>
        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12, color: "#191919" }}>{ko ? "카카오맵" : "KakaoMap"}</span>
      </button>
      <button onClick={onNaver} className="flex items-center justify-center"
        style={{ flex: 1, gap: 6, borderRadius: 999, padding: "10px 0", background: "#03C75A", border: "1px solid #03C75A", cursor: "pointer" }}>
        <span className="flex items-center justify-center" style={{ width: 14, height: 14, borderRadius: 4, background: "#fff", color: "#03C75A", fontSize: 10, fontWeight: 900, lineHeight: 1 }}>N</span>
        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12, color: "#fff" }}>{ko ? "네이버지도" : "Naver Map"}</span>
      </button>
    </div>
  );
}

/**
 * 🚌 **가게 앞 버스, 지금 몇 분 뒤에 오나** (2026-09-28).
 *
 * ── 🚨 반드시 지킬 것: 누를 때만 부른다 ─────────────────────────────────
 *   서울시 버스 API 는 **하루 약 1,000회**가 한도다. 상세 화면이 열릴 때
 *   자동으로 부르면 손님 몇십 명이 둘러보는 것만으로 하루치가 날아간다.
 *   그래서 **단추를 누른 그 순간에만** 부른다 — useEffect 로 부르지 않는다.
 *   같은 가게를 30초 안에 다시 누르면 받아 둔 것을 쓴다(BUS_CACHE).
 *
 * ── 왜 정류소 '번호'를 크게 쓰나 ───────────────────────────────────────
 *   손님은 한글 정류소 이름을 못 읽는다. 그런데 서울 정류소 표지판에는
 *   **다섯 자리 번호(arsId)가 크게 적혀 있다.** 번호끼리 맞추면 글자를
 *   몰라도 "여기가 그 정류장"인 것을 알 수 있다. 이름은 작게 곁들인다.
 *
 * ⚠️ 서울 밖 가게에는 **단추 자체를 안 그린다.** 서울시 자료는 서울에만 있다.
 *    부르고 나서 "없다"고 하는 것은 한도만 태운다 — 부르기 전에 자른다.
 */
function BusArrivals({ r, lang }) {
  const b = busT(lang);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const onClick = async () => {
    if (open) { setOpen(false); return; }      // 펼쳐져 있으면 접기만 한다
    const hit = BUS_CACHE.get(r.id);
    if (hit && Date.now() - hit.at < BUS_CACHE_MS) {
      setData(hit.data); setOpen(true); return; // 30초 안이면 서버를 안 부른다
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/transit/nearby?id=${encodeURIComponent(r.id)}`);
      const json = await res.json();
      BUS_CACHE.set(r.id, { at: Date.now(), data: json });
      setData(json);
    } catch {
      setData({ available: false, reason: "error" });
    } finally {
      setLoading(false); setOpen(true);
    }
  };

  const stops = data && data.available ? (data.stops || []) : [];
  const failNote = data && !data.available
    ? (data.reason === "no-stop" ? b.noStop : b.error)
    : null;

  return (
    <div style={{ margin: "0 0 8px" }}>
      <button
        onClick={onClick}
        disabled={loading}
        aria-expanded={open}
        className="flex items-center justify-center w-full"
        style={{ gap: 7, padding: "11px 0", borderRadius: 999,
                 background: COLORS.soft, border: `1px solid ${COLORS.border}`,
                 cursor: loading ? "default" : "pointer", opacity: loading ? 0.7 : 1 }}
      >
        <span style={{ fontSize: 14 }}>🚌</span>
        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>
          {loading ? b.loading : (open ? b.close : b.open)}
        </span>
        {!loading && <span style={{ fontSize: 11, color: COLORS.gray }}>{open ? "▲" : "▼"}</span>}
      </button>

      {open && data && (
        <div style={{ marginTop: 8, borderRadius: 12, border: `1px solid ${COLORS.border}`, padding: 12 }}>
          {failNote && (
            <p style={{ margin: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, color: COLORS.gray, textAlign: "center" }}>
              {failNote}
            </p>
          )}
          {stops.map((s, si) => (
            <div key={s.arsId} style={{ marginTop: si ? 14 : 0 }}>
              {/* 정류소 머리줄 — 번호를 크고 굵게(표지판과 맞춰 보는 자리),
                  이름은 작게 한글 + 로마자. 한글은 표지판 대조용, 로마자는 읽기용이다. */}
              <div className="flex items-center" style={{ gap: 7, flexWrap: "wrap" }}>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 17, color: COLORS.ink, letterSpacing: 0.3 }}>
                  {s.arsId}
                </span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, color: COLORS.gray }}>
                  {b.meters(Math.round(s.dist))}
                </span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, color: COLORS.gray, wordBreak: "keep-all" }}>
                  {s.name}
                </span>
              </div>
              {/* 정류소 이름의 로마자는 **아랫줄에 작게.** 건물 이름이 섞이면 아주 길어져
                  (「서울숲코오롱디지털타워2차」) 윗줄에 붙이면 번호가 밀려난다. */}
              {lang !== "ko" && romanizeKo(s.name) && (
                <p style={{ margin: "1px 0 0", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 10.5, color: COLORS.gray, lineHeight: 1.4 }}>
                  {romanizeKo(s.name)}
                </p>
              )}
              {/* 🔁 **이름이 같은 정류소가 둘이면 길 양쪽이다** (2026-09-28).
                  실제로 04859·04855 가 둘 다 「서울숲코오롱디지털타워2차」로 떴다.
                  손님은 「왜 같은 게 두 개지?」 한다 — 한 줄로 말해 준다. */}
              {si > 0 && stops.some((o, oi) => oi < si && o.name === s.name) && (
                <p style={{ margin: "2px 0 0", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11, color: COLORS.gray }}>
                  ↔ {b.opposite}
                </p>
              )}
              {/* 버스 한 대에 한 줄 */}
              {(s.buses || []).length === 0 ? (
                <p style={{ margin: "6px 0 0", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, color: COLORS.gray }}>—</p>
              ) : (
                (s.buses || []).map((bus, bi) => {
                  const c = busBadge(bus.routeType);
                  // 🌙 오늘 끝난 버스는 흐리게. 지우지는 않는다 — 「이 정류장에 이 버스가
                  //    선다」는 것 자체가 내일 쓸 정보다.
                  const done = /운행종료/.test(String(bus.msg1 || ""));
                  const lastAt = busLastTime(bus.lastTm);
                  const nextAt = busNextBrief(bus.msg2, lang);
                  // 📐 **버스 하나에 두 줄로 못박는다.** 한 줄에 다 넣으면 폰 너비를 넘어
                  //    제멋대로 줄이 갈라져 세 줄·네 줄이 된다(2026-09-28에 실제로 그랬다).
                  //      윗줄 = 번호 + 언제 오나   ← 훑을 때 읽는 줄
                  //      아랫줄 = 어디로 가나 + 막차 ← 탈지 정할 때 읽는 줄
                  return (
                    <div key={`${bus.no}-${bi}`} style={{ marginTop: 8, opacity: done ? 0.45 : 1 }}>
                      <div className="flex items-center" style={{ gap: 7 }}>
                        <span style={{ background: c.bg, color: c.fg, borderRadius: 6, padding: "2px 7px",
                                       fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 12, lineHeight: 1.5, whiteSpace: "nowrap" }}>
                          {bus.no}
                        </span>
                        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink, wordBreak: "keep-all" }}>
                          {busArrivalText(bus.msg1, lang)}
                        </span>
                        {/* 🚌➡️ **다음 차.** 「지금 뛰어야 하나」를 가르는 값이라 윗줄에 둔다.
                            첫 차보다 흐리게 — 먼저 읽을 것은 첫 차다. */}
                        {nextAt && (
                          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11, color: COLORS.gray, whiteSpace: "nowrap" }}>
                            · {b.next} {nextAt}
                          </span>
                        )}
                      </div>
                      {/* 🚨 막차는 **버스마다 다르다.** 예전에는 맨 아래에 한 줄만 두어
                          「이 정류장 전체의 막차」처럼 보였다 — 그건 틀린 말이었다.
                          22:50에 끊기는 버스를 두고 23:20이라 읽으면 손님이 발이 묶인다. */}
                      {(bus.direction || lastAt) && (
                        <p style={{ margin: "1px 0 0 4px", fontFamily: "'Noto Sans KR', sans-serif",
                                    fontSize: 11, color: COLORS.gray, lineHeight: 1.45, wordBreak: "keep-all" }}>
                          {bus.direction ? `→ ${withRoman(bus.direction, lang)}` : ""}
                          {bus.direction && lastAt ? " · " : ""}
                          {lastAt ? `${b.last} ${lastAt}` : ""}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ))}
          {data.available && (
            <div style={{ margin: "12px 0 0" }}>
              {/* 🎨 배지 색이 무슨 뜻인지 한국 사람은 알지만 손님은 모른다. */}
              <p style={{ margin: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 10, color: COLORS.gray, lineHeight: 1.5 }}>
                {b.legend}
              </p>
              {/* ⏱️ 초까지는 필요 없다. 시·분만 보여 준다. */}
              <p style={{ margin: "3px 0 0", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 10.5, color: COLORS.gray }}>
                {b.updated} {data.at
                  ? new Date(data.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : "—"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DetailScreen({ r, onBack, lang, fav, onToggleFav, onShowMentionInfo }) {
  useBackClose(onBack);   // 폰 뒤로 가기 → 목록으로 돌아간다 (앱이 꺼지지 않는다)
  // 🌐 블로그 번역 안내(전체화면) 열림 상태 — 도착 안내와 같은 급의 화면이라 상세 위에 덮는다.
  const [translateGuideOpen, setTranslateGuideOpen] = React.useState(false);
  // 🔗 공유 — 이 가게로 바로 열리는 딥링크(?place=id&hl=언어)를 네이티브 공유창으로,
  //    안 되는 브라우저(PC 등)에서는 클립보드로. 성공하면 아이콘이 잠깐 ✓로 바뀐다.
  const [shareDone, setShareDone] = React.useState(false);
  const sharePlace = () => {
    // 🔗 **가게 고유 주소로 공유한다** (2026-09-11). 그전에는 `/?place=123` 쿼리 주소였다 —
    //    구글은 그걸 페이지 하나로 보고, 받는 사람에게도 무슨 가게인지 안 보인다.
    //    사진이 있는 곳(5,670)은 고유 주소가 있고, 없으면 예전 방식으로 되돌린다.
    const seoPath = typeof window !== "undefined" && window.__SEO_PLACE_PATHS__
      ? window.__SEO_PLACE_PATHS__[String(r.id)] : null;
    // 🌐 **공유 링크는 언제나 영어로 연다** (2026-09-14 사용자 지시 "링크로 연결함 언어 영어로").
    //    그전에는 `hl=${lang}` — **보내는 사람이 보던 언어**가 링크에 박혔다.
    //    한국어 화면에서 공유하면 받는 외국인에게 **한국어로 열렸다.** 인스타·레딧에
    //    걸어 둔 링크가 그러면 첫 화면에서 끊긴다 — 이 앱은 외국인이 손님이다.
    //    · 앱의 기본값도 이미 영어다(서버가 __SEO_HL__="en" 을 심는다). 여기만 어긋나 있었다.
    //    · 받는 사람이 **직접 언어를 고른 적이 있으면** 그 선택이 이긴다(detectLang 참고).
    //      링크가 남의 선택을 덮어쓰지는 않는다.
    const base = seoPath ? `${location.origin}${seoPath}?hl=en` : `${location.origin}/?place=${r.id}&hl=en`;
    // 📊 UTM — **어디서 들어왔는지 세기 위한 꼬리표**다(사용자 계획서 8번).
    //    이게 없으면 "공유로 들어온 사람이 몇 명인지"를 영영 알 수 없다.
    //    ⚠️ canonical은 꼬리표 없는 주소를 가리키므로, 구글이 이걸 딴 페이지로 세지 않는다.
    const sep = base.includes("?") ? "&" : "?";
    const url = `${base}${sep}utm_source=share&utm_medium=app&utm_campaign=place`;
    const flash = () => { setShareDone(true); setTimeout(() => setShareDone(false), 1600); };
    shareOrCopy({ title: loc(r, "name", lang), url }, flash);
  };
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  const displaySummary = localSummary(r, lang);
  // 목록 카드와 같은 줄(메뉴 · 도시)을 쓰려고 가져온다 — 상세에는 그동안 동네가 없었다.
  const displayRegion = regionLabel(r.region, lang);
  const t = STRINGS[lang];
  // 이 가게의 소개글이 **실제로 영어로 떨어졌는지** 본다.
  // loc()는 요청한 언어가 없으면 영어로 대신 내려주는데, 그때만 안내 문구를 띄운다.
  // (예: 일본어 화면인데 summaryJa가 없어 summaryEn이 나온 경우)
  const showEnNote = Boolean(t.dataNote && displaySummary && displaySummary === r.summaryEn);
  const [menuItem, setMenuItem] = useState(null);
  const [marketOpen, setMarketOpen] = useState(false); // 시장 결제 안내 펼침 여부
  const [taxiOpen, setTaxiOpen] = useState(false);       // 🚕 택시 카드 펼침 여부
  const [luggageOpen, setLuggageOpen] = useState(false); // 🧳 짐 보관 펼침 여부
  const [luggageBranch, setLuggageBranch] = useState(0); // 또타러기지 고른 지점
  const [galleryView, setGalleryView] = useState(null); // 갤러리 크게 보기(사진 번호, null=닫힘)
  // 사진을 크게 본 상태에서 뒤로 가기를 누르면 **사진만** 닫힌다 — 가게 화면은 그대로 남는다.
  useBackClose(() => setGalleryView(null), galleryView !== null);
  // 외국인은 네이버 지도를 쓰기 어려우므로, 외국어 모드에서는 구글 지도가 기본.
  // 구글 지도의 대중교통(transit) 모드로 "지금 위치에서 지하철·버스로 가는 법"을 바로 보여준다.
  const isKo = lang === "ko";
  // 블로그 후기 섹션(유튜브 아래): 모은 출처 중 블로그 글만 골라 목록으로, 더 보기는 네이버 블로그 검색으로.
  // 🎯 상호를 **큰따옴표로 묶어 정확 검색**한다 (2026-08-02, 사용자가 화면 캡처로 짚음).
  //   따옴표 없이 "화로구이 고기명가 가능동"을 던지면 네이버가 낱말을 쪼개(OR)
  //   광주 남도화로명가·수원 명가일품화로구이 같은 남의 가게 글을 보여준다.
  //   지역은 괄호 표기("하동(수원)")를 떼고 덧붙인다.
  const bareRegion = String(r.region || "").replace(/\(.*?\)/g, "").trim();
  // 🧳 짐 보관 — 또타러기지·또타라커는 **서울 지하철에만** 있다. 서울 밖 가게에
  //    "6개 역에서 받아 줍니다"를 띄우면 대구 손님이 있지도 않은 창구를 찾는다.
  //    그래서 서울인지 먼저 가르고, 서울 밖에서는 카카오맵에서 근처 물품보관함을
  //    찾도록만 보낸다(우리가 목록을 들고 있지 않으니 낡을 일이 없다).
  const inSeoul = Boolean(seoulGuForRegion(r.region));
  // 🚇 station 칸에 **지하철역이 아닌 값**이 섞여 있다 — 293곳은 문자열이다
  //    ("속리산 법주사" · "청주 중앙공원"). 그대로 역으로 다루면 이름·호선이 빈 줄로
  //    나가고, 짐 보관 카드에서는 **엉뚱한 곳으로 길찾기**가 열린다.
  //    객체이고 이름이 있는 것만 역으로 본다.
  const station = r.station && typeof r.station === "object" && r.station.name ? r.station : null;
  // 🚇 "1.5km 안에 역이 없다"는 **답**이다 — 아직 안 물어본 것과 다르다.
  //    안 물어본 곳은 아무 말도 하지 않고, 없는 곳은 없다고 적는다(사용자: "없으면
  //    소비자가 알아야지 거긴 없구나"). 이 둘을 섞으면 화면에 거짓말이 나간다.
  const stationNone = Boolean(r.station && typeof r.station === "object" && r.station.none);
  // 거리는 미터로 온다. 1km가 넘으면 km로 읽기 쉽게.
  const stationDist = station && station.distance != null
    ? (station.distance >= 1000 ? `${(station.distance / 1000).toFixed(1)}km` : `${station.distance}m`)
    : null;
  const lug = LUGGAGE_TEXT[lang] || LUGGAGE_TEXT.en;
  const taxi = TAXI_TEXT[lang] || TAXI_TEXT.en;
  // 주소는 상세 화면에서만 실려 온다(DETAIL_ONLY). 없는 곳(24%)은 동네까지만 적는다.
  const taxiAddress = (r.address || "").trim();
  const luggageMapUrl = "https://map.kakao.com/?q=" + encodeURIComponent(
    inSeoul ? "또타러기지" : `${bareRegion} 물품보관함`
  );
  const blogSources = (r.sources || []).filter((s) => s.type === "blog");
  const naverBlogSearch = `https://search.naver.com/search.naver?ssc=tab.blog.all&query=${encodeURIComponent(`"${r.name}" ${bareRegion}`)}`;
  return (
    // 바깥 틀은 고정, 안쪽만 스크롤 — 팝업(메뉴·갤러리)이 스크롤 위치와 무관하게
    // 항상 화면 전체를 덮도록 바깥 틀의 자식으로 둔다 (2026-07-22 구조 수정)
    // ⚠️ zIndex 20이 꼭 있어야 한다 (2026-08-03 사용자가 화면 캡처로 짚음).
    //    목록의 카테고리·필터 블록이 sticky(zIndex 10)가 되면서, zIndex 없는 이 화면은
    //    DOM 순서와 무관하게 그 아래로 깔렸다 — 상세를 열어도 카테고리 박스가 위에 남았다.
    //    시트(30)·지역 시트(40)보다는 아래여야 한다.
    <div className="absolute inset-0" style={{ background: COLORS.paper, zIndex: 20 }}>
    <div className="absolute inset-0 overflow-y-auto detail-scroll">
      <div className="relative">
        {/* 이미지는 항상 정상 비율(16:9)로 통째로 보여준다. 쇼츠(세로)를 확대/잘라
            깨져 보이던 방식은 없앰(사용자 요청). 남는 공간은 같은 사진을 흐리게 깔아 채운다. */}
        <ThumbBox src={r.image} alt={photoAlt(r, lang)} radius={0} attribution={r.photoAttribution} attributionPos="top" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 40%)" }} />
        <button onClick={onBack} aria-label={t.back || "Back"} className="absolute flex items-center justify-center rounded-full" style={{ top: 16, left: 16, width: 42, height: 42, background: "rgba(0,0,0,0.62)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.85)", boxShadow: "0 2px 10px rgba(0,0,0,0.45)", fontSize: 24, fontWeight: 900, lineHeight: 1, paddingBottom: 3 }}>‹</button>
        {/* 찜 버튼 — 쿠팡이츠처럼 사진 우상단 (사용자 요청) */}
        <button onClick={() => onToggleFav(r.id)} className="absolute flex items-center justify-center rounded-full" style={{ top: 16, right: 16, width: 34, height: 34, background: fav ? COLORS.pink : "rgba(0,0,0,0.62)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.85)", boxShadow: "0 2px 10px rgba(0,0,0,0.45)", fontSize: 15 }}>{fav ? "♥" : "♡"}</button>
        {/* 🔗 공유 버튼 — 찜 왼쪽. 이 가게로 바로 열리는 링크를 준다 (2026-08-21 딥링크) */}
        <button onClick={sharePlace} className="absolute flex items-center justify-center rounded-full" style={{ top: 16, right: 58, width: 34, height: 34, background: "rgba(0,0,0,0.62)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.85)", boxShadow: "0 2px 10px rgba(0,0,0,0.45)", fontSize: 14 }}>{shareDone ? "✓" : "🔗"}</button>
        <div className="absolute" style={{ bottom: -20, left: 20, right: 20, borderRadius: 22, padding: "12px 16px", background: COLORS.paper, boxShadow: "0 8px 24px rgba(23,23,26,0.14)" }}>
          {/* 🪪 **목록 카드와 같은 순서로 적는다** (2026-08-01 사용자 지시: "상세 화면도 카드에 맞춰 정리").
              카드는 등급 → 상호 → 메뉴 · 도시 순인데, 상세는 **등급도 도시도 없었다.**
              같은 가게를 눌러 들어왔는데 첫 화면이 서로 다른 말을 하고 있던 셈이다.
              등급은 이 앱이 가게를 가르는 방식 그 자체라 맨 위에 있어야 한다.
              ⚠️ 블랙만 --ink로 쓴다 — 등급색(#1A1A1A)을 글자색으로 쓰면 다크 모드에서 묻힌다. */}
          <div className="flex flex-col" style={{ gap: 3 }}>
            {GRADE_COLORS[r.grade] && (
              <span className="flex items-center" style={{ gap: 5 }}>
                <span style={{ width: 7, height: 7, borderRadius: 999, background: GRADE_COLORS[r.grade], display: "inline-block", flexShrink: 0 }} />
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 11.5, letterSpacing: 0.2, color: r.grade === "black" ? COLORS.ink : GRADE_COLORS[r.grade] }}>
                  {gradeLabel(r.grade, lang)}
                </span>
              </span>
            )}
            <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 18, color: COLORS.ink, lineHeight: 1.25 }}>{displayName}</div>
            {/* 🇰🇷 **한글 상호를 같이 띄운다** (2026-09-18 사용자 결정).
                가게 이름은 번역하지 않기로 했다 — 뜻이 없는 고유명사라 옮겨 봐야 얻는 게 없고,
                207,312곳 × 언어당 316만 자가 든다. 대신 **로마자만 남는 문제**가 생긴다:
                「Byeolchaeban Gyodong Ssambap」으로는 **간판(별채반 교동쌈밥)과 못 맞춰 보고,
                택시 기사님께 보여 줄 수도, 사장님께 물어볼 수도 없다.**
                한글 원문은 자료에 이미 있으니 **번역 0자·요금 0원**으로 그 구멍을 메운다.
                CLAUDE.md 🍚 "손님이 가게에서 그 이름 그대로 말할 수 있어야 한다"와 같은 줄이다.
                ⚠️ 한국어 화면과, 표기가 어차피 같은 경우엔 띄우지 않는다 — 같은 줄이 두 번 나온다. */}
            {lang !== "ko" && r.name && r.name !== displayName && (
              <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 13.5, color: COLORS.gray, lineHeight: 1.3, marginTop: 1 }}>{r.name}</div>
            )}
            <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>
              {displayCuisine}
              {displayRegion ? <React.Fragment> · <span style={{ color: COLORS.pink, fontWeight: 700 }}>{displayRegion}</span></React.Fragment> : null}
            </span>
          </div>
        </div>
      </div>
      <div style={{ paddingTop: 40, paddingLeft: 20, paddingRight: 20, paddingBottom: 32 }}>
        {/* 🏅 인증 배지(미쉐린·블루리본·백년)를 먼저, 🏆 3대 맛집을 그 아래.
            카드에서는 인증 배지만 보이므로 상세에서도 같은 차례로 둬야 눈이 헷갈리지 않는다.
            3대 맛집은 **여기가 유일한 자리**다 (2026-08-04 사용자 지시로 카드에서 옮겨 왔다). */}
        {topAwards(r.awards).length > 0 && (
          <div style={{ marginBottom: 12 }}><AwardBadges awards={topAwards(r.awards)} lang={lang} /></div>
        )}
        {r.bigThree && r.bigThree.length > 0 && (
          <div style={{ marginBottom: 12 }}><BigThreeBadges bigThree={r.bigThree} lang={lang} /></div>
        )}
        {/* 쿠팡이츠식 정보 카드(사용자 요청 2026-07-22): 역·혼밥·매운맛 정보와 지도 버튼을
            한 카드에 모으고, 항목 사이는 얇은 구분선으로 정돈 */}
        <div style={{ marginBottom: 12, borderRadius: 16, padding: "2px 14px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
          {station && (
            <div className="flex items-center" style={{ gap: 8, padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <span style={{ fontSize: 14 }}>🚇</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>
                {loc(station, "name", lang)}
                {loc(station, "line", lang) ? <span style={{ color: COLORS.pink }}> {loc(station, "line", lang)}</span> : null}
                {stationDist ? <span style={{ color: COLORS.gray, fontWeight: 500 }}> · {stationDist}</span> : null}
              </span>
              <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", marginLeft: "auto" }}>{t.nearestStation}</span>
            </div>
          )}
          {r.solo && (
            <div className="flex items-center" style={{ gap: 8, padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <span style={{ fontSize: 14 }}>🍽️</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{soloLabel(lang)}</span>
            </div>
          )}
          {r.grill && grillLabel(r.grill, lang) && (
            <div style={{ padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <div className="flex items-center" style={{ gap: 8 }}>
                <span style={{ fontSize: 14 }}>🔥</span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{grillLabel(r.grill, lang)}</span>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{grillHint(r.grill, lang)}</p>
            </div>
          )}
          {r.spice > 0 && (
            <div style={{ padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <div className="flex items-center" style={{ gap: 8 }}>
                <span style={{ fontSize: 13 }}>{"🌶️".repeat(r.spice)}</span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{spiceLabel(r.spice, lang)}</span>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{spiceHint(lang)}</p>
            </div>
          )}
          {/* 🗺️ 길찾기 카드 (2026-08-27 사용자가 그려 준 참고 이미지대로 — "원래 화면에
              올리기로 그린" 목업). 카카오·네이버를 같은 크기 알약 버튼으로 카카오 먼저,
              구글은 "다른 지도 앱으로 열기"를 눌러야 나오는 3순위로 감춘다(한국에서는
              부정확해 거의 안 쓴다는 게 사용자 판단). */}
          <div style={{ borderRadius: 16, border: `1px solid ${COLORS.border}`, padding: 14, margin: "11px 0 4px" }}>
            <div className="flex items-center" style={{ gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 15 }}>📍</span>
              <div>
                <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14, color: COLORS.ink }}>{isKo ? t.directions : t.transitDirections}</div>
                <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11, color: COLORS.gray, marginTop: 1 }}>{t.routeSubtitle}</div>
              </div>
            </div>
            {/* 🚌 **서울 가게에만** 버스 단추를 그린다 (2026-09-28).
                조건은 서버(/api/transit/nearby)와 **같은 잣대**다 — 지번 주소가
                「서울특별시」로 시작하고 좌표가 있을 것. 잣대가 둘이면 단추는 보이는데
                눌러 보면 안 되는 자리가 생긴다. 서울 밖에서는 아무것도 안 그린다. */}
            {String(r.address || "").startsWith("서울특별시") && r.lat && r.lng && (
              <BusArrivals r={r} lang={lang} />
            )}
            <div className="flex" style={{ gap: 8 }}>
              <button
                onClick={() => window.open(kakaoMapRouteUrl(mapSearchName(r), mapSearchRegion(r), r.lat && r.lng ? { lat: r.lat, lng: r.lng } : null), "_blank", "noopener,noreferrer")}
                className="flex items-center justify-center"
                style={{ flex: 1, gap: 6, borderRadius: 999, padding: "11px 0", background: "#FEE500", border: "1px solid #FEE500" }}
              >
                <span style={{ fontSize: 13 }}>📍</span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: "#191919" }}>{isKo ? "카카오맵" : t.kakaoMapView}</span>
              </button>
              <button
                onClick={() => openNaverMap(mapSearchQuery(r), "route", r.lat && r.lng ? { lat: r.lat, lng: r.lng } : null, loc(r, "name", lang))}
                className="flex items-center justify-center"
                style={{ flex: 1, gap: 6, borderRadius: 999, padding: "11px 0", background: "#03C75A", border: "1px solid #03C75A" }}
              >
                <span className="flex items-center justify-center" style={{ width: 15, height: 15, borderRadius: 4, background: "#fff", color: "#03C75A", fontSize: 10.5, fontWeight: 900, lineHeight: 1 }}>N</span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: "#fff" }}>{isKo ? "네이버지도" : t.naverMapView}</span>
              </button>
            </div>
            {!isKo && (
              <p style={{ textAlign: "center", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", margin: "8px 0 0" }}>
                {t.naverTip || STRINGS.en.naverTip}
              </p>
            )}
            {/* 🚕 **택시 카드 스위치** (2026-09-18 사용자 요청: "택시기사에게 보여줄 카드").
                길찾기 바로 밑, 짐 보관 위가 제자리다 — "어디로 갈지" 정한 **다음**,
                "짐은 어디 두지"보다는 **먼저** 드는 생각이기 때문이다.
                ⚠️ 짐 보관과 **같은 생김새**로 맞춘다. 저장소에 적힌 대로, 회색 글자 한 줄로
                   넣으면 단추 밑에 묻혀 안 읽힌다(K-Street가 먼저 그렇게 실패했다). */}
            <button
              onClick={() => setTaxiOpen(true)}
              className="flex items-center justify-center w-full"
              style={{ gap: 7, margin: "10px 0 0", padding: "12px", borderRadius: 12, background: COLORS.soft, border: `1px solid ${COLORS.border}`, cursor: "pointer" }}
            >
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14.5, color: COLORS.ink }}>{taxi.title}</span>
              <span style={{ fontSize: 14, color: COLORS.gray }}>›</span>
            </button>
            {taxiOpen && (
              /* 🚕 기사님께 내미는 화면. 아무 데나 누르면 닫힌다.
                 바탕은 **흰색 고정** — 어두운 모드라도 남이 읽어야 하는 화면이다. */
              <div
                onClick={() => setTaxiOpen(false)}
                role="dialog"
                aria-label={taxi.title}
                style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#fff",
                         display: "flex", flexDirection: "column", alignItems: "center",
                         justifyContent: "center", padding: "24px", cursor: "pointer" }}
              >
                <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13, color: "#8A7A74", margin: "0 0 22px", textAlign: "center" }}>
                  {taxi.show}
                </p>
                {/* 아래는 **전부 한국어**다 — 읽는 사람이 기사님이다. */}
                <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 21, color: "#C42418", margin: "0 0 20px", textAlign: "center" }}>
                  기사님, 여기로 가 주세요
                </p>
                <div style={{ border: "2px solid #221A18", borderRadius: 14, padding: "20px 18px", maxWidth: 520, width: "100%" }}>
                  <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 30, color: "#111", margin: 0, lineHeight: 1.25, textAlign: "center", wordBreak: "keep-all" }}>
                    {r.name}
                  </p>
                  <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 21, color: "#221A18", margin: "16px 0 0", lineHeight: 1.45, textAlign: "center", wordBreak: "keep-all" }}>
                    {taxiAddress || regionLabel(r.region, "ko")}
                  </p>
                </div>
                {!taxiAddress && (
                  /* 주소가 없는 곳(24%)에서 **없는 주소를 지어내지 않는다.**
                     동네까지만 적고, 기사님이 상호로 찾으실 수 있게 둔다. */
                  <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13.5, color: "#6E615C", margin: "14px 0 0", textAlign: "center" }}>
                    자세한 주소가 없어요 — 상호로 찾아 주세요
                  </p>
                )}
                <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, color: "#94847E", margin: "26px 0 0" }}>
                  {isKo ? "아무 곳이나 누르면 닫혀요" : "✕"}
                </p>
              </div>
            )}
            {/* 🧳 짐 보관 스위치 (2026-09-11 사용자 지시: "다른 지도 보기 지우고 보관
                스위치 거기에넣어"). 캐리어를 끌고 다니는 게 방한객의 가장 큰 불편이라,
                길찾기 바로 밑이 제자리다 — 어디로 갈지 정한 다음에 드는 생각이기 때문이다.
                ⚠️ **회색 글자 한 줄로 넣지 않는다.** K-Street가 먼저 그렇게 했다가 단추 둘
                   밑에 묻혀 안 읽혔고, 사장님이 화면에 동그라미를 쳐서 짚어 주셨다.
                   그래서 테두리 있는 칸으로 만들어 누를 것처럼 보이게 한다. */}
            <button
              onClick={() => setLuggageOpen((v) => !v)}
              aria-expanded={luggageOpen}
              className="flex items-center justify-center w-full"
              style={{ gap: 7, margin: "10px 0 0", padding: "12px", borderRadius: 12, background: COLORS.soft, border: `1px solid ${COLORS.border}`, cursor: "pointer" }}
            >
              {/* 🧳 **이모지를 뺐다** (2026-09-11 사용자 지적: "아이콘도 안 보이니 지워").
                  다크 모드에서 여행가방 이모지가 짙은 남색이라 어두운 배경에 그대로 묻혔다.
                  안 보이는 그림은 자리만 차지하고 글자를 옆으로 민다 — 없는 편이 낫다.
                  대신 글자를 키우고(12.5 → 14.5) **가운데 세웠다.** */}
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14.5, color: COLORS.ink }}>{lug.title}</span>
              <span style={{ fontSize: 14, color: COLORS.gray, transform: luggageOpen ? "rotate(90deg)" : "none", transition: "transform .15s" }}>›</span>
            </button>
            {luggageOpen && (
              <div className="flex flex-col" style={{ gap: 10, marginTop: 10 }}>
                {/* 🚇 카드 ① — 가까운 역. **서울 밖에서도 보여 준다** (2026-09-11 사용자
                    지적: "서울 한정이잖아"). 역 안내는 전국이고, 서울 전용은 아래 또타러기지뿐이다.
                    목적지는 **식당이 아니라 역**이다 — 짐을 맡기러 가는 길이라 도착점이 다르다. */}
                    <div style={{ borderRadius: 14, border: `1px solid ${COLORS.border}`, padding: 13, background: COLORS.paper }}>
                      <div className="flex items-center" style={{ gap: 7, marginBottom: 8 }}>
                        <span style={{ fontSize: 14 }}>🚇</span>
                        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 13, color: COLORS.ink }}>{lug.nearTitle}</span>
                      </div>
                      {station ? (
                        <React.Fragment>
                          <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink, marginBottom: 9 }}>
                            {loc(station, "name", lang)}
                            {loc(station, "line", lang) ? <span style={{ color: COLORS.pink }}> {loc(station, "line", lang)}</span> : null}
                            {stationDist ? <span style={{ color: COLORS.gray, fontWeight: 500 }}> · {stationDist}</span> : null}
                          </div>
                          <MapPair
                            lang={lang}
                            onKakao={() => window.open(kakaoMapSearchUrl(`${station.name} ${station.line || ""}`.trim(), bareRegion), "_blank", "noopener,noreferrer")}
                            onNaver={() => openNaverMap(`${station.name} ${station.line || ""}`.trim(), "route", null, loc(station, "name", lang))}
                          />
                        </React.Fragment>
                      ) : (
                        // ⛔ 두 경우를 가른다. 물어봤는데 없으면 **없다고 적는 게 답이다**
                        //    (사용자: "없으면 소비자가 알아야지 거긴 없구나").
                        //    아직 안 물어본 곳만 "모른다"고 적는다.
                        <p style={{ margin: "0 0 9px", fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>
                          {stationNone ? lug.noStationNearby : lug.noStation}
                        </p>
                      )}
                      {/* 🚨 또타라커(무인함)는 여기, 또타러기지(창구)는 아래 카드. 섞지 않는다 —
                          무인함은 05~24시, 창구는 09~22시다.
                          ⚠️ 둘 다 **서울 지하철 전용**이라 서울 밖에서는 적지 않는다 —
                             대신 그 동네에서 보관함을 찾도록 보낸다. */}
                      {inSeoul ? (
                        <React.Fragment>
                          <p style={{ margin: "10px 0 0", fontSize: 11.5, lineHeight: 1.6, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{lug.lockerBody}</p>
                          <a href={LUGGAGE.locker} target="_blank" rel="noopener noreferrer"
                             className="flex items-center" style={{ gap: 6, marginTop: 7, fontSize: 11.5, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", textDecoration: "underline" }}>
                            {lug.lockerLink}<span style={{ color: COLORS.gray }}>↗</span>
                          </a>
                        </React.Fragment>
                      ) : (
                        <React.Fragment>
                          <p style={{ margin: "10px 0 0", fontSize: 11.5, lineHeight: 1.6, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{lug.outside}</p>
                          <button
                            onClick={() => window.open(luggageMapUrl, "_blank", "noopener,noreferrer")}
                            className="flex items-center justify-center w-full"
                            style={{ gap: 6, marginTop: 10, borderRadius: 999, padding: "10px 0", background: "#FEE500", border: "1px solid #FEE500", cursor: "pointer" }}
                          >
                            <span style={{ fontSize: 13 }}>📍</span>
                            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: "#191919" }}>{lug.findOnMap}</span>
                          </button>
                        </React.Fragment>
                      )}
                    </div>

                {/* 🧳 카드 ② — 또타러기지. **여기만 서울 전용이다** (6개 역 창구는 서울교통공사가
                    서울 지하철에서만 운영한다). 지점을 고르면 그 역으로 길찾기가 열린다. */}
                {inSeoul && (
                    <div style={{ borderRadius: 14, border: `1px solid ${COLORS.border}`, padding: 13, background: COLORS.paper }}>
                      <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 13, color: COLORS.ink }}>{lug.deskCardTitle}</div>
                      <p style={{ margin: "5px 0 10px", fontSize: 11.5, lineHeight: 1.6, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{lug.deskCount}</p>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                        {LUGGAGE.branches.map((b, i) => (
                          <button
                            key={b.name}
                            onClick={() => setLuggageBranch(i)}
                            aria-pressed={luggageBranch === i}
                            style={{ textAlign: "left", padding: "9px 10px", borderRadius: 10, cursor: "pointer",
                                     background: luggageBranch === i ? COLORS.soft : "transparent",
                                     border: `1.5px solid ${luggageBranch === i ? COLORS.pink : COLORS.border}` }}
                          >
                            <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12, color: COLORS.ink, lineHeight: 1.35 }}>
                              {isKo ? `${b.name} ${b.line}` : `${b.nameEn} (${b.lineEn})`}
                            </div>
                            <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 10.5, color: COLORS.gray, marginTop: 2, lineHeight: 1.35 }}>
                              {isKo ? b.where : `${b.name} · ${b.whereEn}`}
                            </div>
                          </button>
                        ))}
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <MapPair
                          lang={lang}
                          onKakao={() => {
                            const b = LUGGAGE.branches[luggageBranch];
                            window.open(kakaoMapSearchUrl(`${b.name} ${b.line}`, "서울"), "_blank", "noopener,noreferrer");
                          }}
                          onNaver={() => {
                            const b = LUGGAGE.branches[luggageBranch];
                            openNaverMap(`${b.name} ${b.line}`, "route", null, isKo ? b.name : b.nameEn);
                          }}
                        />
                      </div>
                      {/* 💴 요금표 — 값을 실은 이상 "바뀔 수 있다 + 확인한 날"은 짝이다. */}
                      <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 12.5, color: COLORS.ink, margin: "14px 0 6px" }}>{lug.feeTitle}</div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "'Noto Sans KR', sans-serif" }}>
                        <thead>
                          <tr>
                            <th style={{ textAlign: "left", fontSize: 10.5, fontWeight: 600, color: COLORS.gray, padding: "0 0 5px" }} />
                            <th style={{ textAlign: "right", fontSize: 10.5, fontWeight: 600, color: COLORS.gray, padding: "0 0 5px" }}>{lug.weekday}</th>
                            <th style={{ textAlign: "right", fontSize: 10.5, fontWeight: 600, color: COLORS.gray, padding: "0 0 5px" }}>{lug.weekend}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {LUGGAGE.fees.map((f) => (
                            <tr key={f.size}>
                              <td style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.ink, padding: "7px 0", borderTop: `1px solid ${COLORS.border}` }}>{f.size}</td>
                              <td style={{ fontSize: 11.5, color: COLORS.ink, textAlign: "right", padding: "7px 0", borderTop: `1px solid ${COLORS.border}` }}>₩{f.weekday.toLocaleString()}</td>
                              <td style={{ fontSize: 11.5, color: COLORS.ink, textAlign: "right", padding: "7px 0", borderTop: `1px solid ${COLORS.border}` }}>₩{f.weekend.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p style={{ margin: "9px 0 0", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{lug.extra}</p>
                      <p style={{ margin: "4px 0 0", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{lug.hoursLine}{LUGGAGE.hours}</p>
                      <p style={{ margin: "4px 0 0", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>⚠️ {lug.checkedLine}{LUGGAGE.checkedOn}</p>
                      <div className="flex flex-col" style={{ gap: 6, marginTop: 9 }}>
                        {[[LUGGAGE.booking, lug.bookingLink], [LUGGAGE.desk, lug.deskLink]].map(([href, label]) => (
                          <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                             className="flex items-center" style={{ gap: 6, fontSize: 11.5, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", textDecoration: "underline" }}>
                            {label}<span style={{ color: COLORS.gray }}>↗</span>
                          </a>
                        ))}
                      </div>
                    </div>
                )}
              </div>
            )}
          </div>
        </div>
        {/* 🚶 K-Street 연결 배너 — 상세 화면 (2026-09-09, 사용자 지시: "여기도 스트릿 렌딩
            하게 해야지 먹었으면 주변 볼거리 축제 산책로"). 목록 화면(서울 구 단위)에 이미
            있는 것과 같은 배너를 여기서는 **가게 하나 기준**으로 보여준다 — 이 가게가 속한
            구를 동 이름으로 거꾸로 찾는다(seoulGuForRegion). 서울 밖 가게는 안 뜬다(위와 같은
            이유 — K-Street가 확인해 준 건 서울 25개 구뿐이다). */}
        {seoulGuForRegion(r.region) && (
          <a
            href={`https://korea-street.com/seoul/${seoulGuForRegion(r.region).nameEn.toLowerCase()}/`}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-between"
            style={{ marginBottom: 10, padding: "11px 14px", borderRadius: 14, background: COLORS.soft, border: `1px solid ${COLORS.border}`, textDecoration: "none" }}
          >
            <span className="flex items-center" style={{ gap: 7, fontSize: 12.5, fontWeight: 600, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>
              <span aria-hidden="true">🚶</span>{streetBannerLabel(lang)}
            </span>
            <span style={{ color: COLORS.gray, fontSize: 13 }}>›</span>
          </a>
        )}
        {r.booking && (
          <div style={{ marginBottom: 10, borderRadius: 12, padding: "10px 13px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}` }}>
            <div className="flex items-center" style={{ gap: 6, marginBottom: 3 }}>
              <span style={{ fontSize: 13 }}>📞</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 12, color: COLORS.pink }}>{bookingLabel(lang)}</span>
            </div>
            <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, lineHeight: 1.6, color: COLORS.ink }}>{loc(r.booking, "note", lang)}</p>
          </div>
        )}

        {/* 전통시장에만: 결제·이용 안내 (현금·카드·모바일페이·온누리상품권).
            내용이 6줄로 길어 기본은 접어두고, 필요한 사람이 눌러서 펼쳐 본다. */}
        {r.category === "market" && (
          /* 🎚️ 위 지도·정보 카드와 **위계를 벌린다** (2026-07-31 사용자 지적:
              "지도 카드와 이 배너가 둘 다 분홍이라 위계가 비슷해 보인다").
              둘 다 분홍 계열 채운 상자 + 같은 모서리라 무엇이 먼저인지 안 보였다.
              지도 카드는 **지금 할 일**(길찾기)이고 이건 **접어 둔 참고 글**이다.
              → 채움을 걷어 내고 테두리만 남긴다. 제목도 Black Han Sans 분홍(제일 튀는 조합)
                 대신 보통 굵은 잉크색으로 낮춘다. 펼치면 그때 내용이 보이면 된다. */
          <button onClick={() => setMarketOpen(!marketOpen)} className="w-full text-left" style={{ marginBottom: 22, borderRadius: 16, padding: "14px 16px", background: "transparent", border: `1px solid ${COLORS.border}` }}>
            <div className="flex items-center" style={{ gap: 7 }}>
              <span style={{ fontSize: 14 }}>🧾</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 12.5, color: COLORS.ink, flex: 1 }}>{marketGuide(lang).title}</span>
              <span className="shrink-0" style={{ transform: marketOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.gray }}>⌄</span>
            </div>
            {marketOpen && (
              <div className="flex flex-col" style={{ gap: 7, marginTop: 10 }}>
                {marketGuide(lang).tips.map((tip, i) => (
                  <p key={i} style={{ margin: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, lineHeight: 1.55, color: COLORS.ink }}>{tip}</p>
                ))}
              </div>
            )}
          </button>
        )}

        {/* 사진 갤러리(사용자 요청 2026-07-22): Google 지도 이용자 사진 3장을 옆으로 넘겨 본다.
            메뉴별 1:1 매칭은 아니지만 실제 음식·매장 분위기를 보여준다. */}
        {r.gallery && r.gallery.length > 0 ? (
          <React.Fragment>
            <SectionGap />
            <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>📸 {GALLERY_LABELS[lang] || GALLERY_LABELS.en}</span>
              <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{GALLERY_HINTS[lang] || GALLERY_HINTS.en}</span>
            </div>
            <div className="flex" style={{ gap: 8, overflowX: "auto", WebkitOverflowScrolling: "touch", marginBottom: 12 }}>
              {r.gallery.map((g, i) => (
                <button key={i} onClick={() => setGalleryView(i)} className="shrink-0" style={{ padding: 0, border: "none", background: "transparent" }}>
                  <img src={g.src} alt={`${photoAlt(r, lang)} (${i + 1})`} loading="lazy" style={{ width: 132, height: 96, objectFit: "cover", borderRadius: 12, display: "block", background: COLORS.soft }} />
                </button>
              ))}
            </div>
          </React.Fragment>
        ) : null}

        {r.menu && r.menu.length > 0 && (
          <React.Fragment>
            <SectionGap />
            <div className="flex items-center justify-between" style={{ marginBottom: 2 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{t.menuTitle}</span>
              {/* "사진을 누르면…" 안내는 실제 사진이 있는 메뉴가 있을 때만 표시 */}
              {r.menu.some((m) => !isPictogram(m.image)) && (
                <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.menuHint}</span>
              )}
            </div>
            {/* 쿠팡이츠식 메뉴 목록: 왼쪽 이름·설명, 오른쪽 사진 (사용자 요청) */}
            <div className="flex flex-col" style={{ marginBottom: 4 }}>
              {r.menu.map((item) => <MenuRow key={item.id} item={item} lang={lang} onOpen={setMenuItem} />)}
            </div>
            {/* 💰 값 안내 — 값이 있는 메뉴가 하나라도 있으면 띄운다.
                예전에는 10px 회색 글씨가 오른쪽 끝에 붙어 있어 사실상 안 보였다.
                2026-07-26 사용자 지시("그래도 가격은 다를 수 있다고 명시해")로 바꿨다:
                왼쪽 정렬 · 글씨 키움 · 옅은 바탕을 깔아 '주석'이 아니라 '안내'로 읽히게 한다.
                ⚠️ 이 자리는 `&& ( ... )` 안이라 **JSX 주석을 못 넣는다** — 식 하나만 올 수 있다.
                   (2026-07-26에 여기에 주석을 넣었다가 빌드가 깨졌다. 설명은 이렇게 밖에 쓴다.) */}
            {r.menu.some((m) => m.price != null) && (
              <p style={{
                margin: "0 0 12px", fontSize: 11.5, lineHeight: 1.45, color: COLORS.gray,
                fontFamily: "'Noto Sans KR', sans-serif",
                background: COLORS.soft, border: `1px solid ${COLORS.border}`,
                borderRadius: 10, padding: "7px 10px",
              }}>💰 {MENU_PRICE_NOTES[lang] || MENU_PRICE_NOTES.en}</p>
            )}
          </React.Fragment>
        )}

        {/* 📷 메뉴 사진·가격은 **가게의 네이버 페이지**로 안내한다.
            ⚠️ 2026-07-26에 고친 자리다. 예전에는 이 버튼이 위의 `r.menu && (...)` **안에** 있었다.
               그래서 우리가 메뉴를 못 채운 곳에서는 버튼조차 안 떴다 — 의정부 고깃집만 54곳이
               '메뉴 칸이 통째로 없는' 상태였다. 정작 메뉴를 모르는 곳일수록 이 버튼이 필요하다.
            값을 우리가 베껴 적는 것보다 가게 페이지로 보내는 쪽이 언제나 정확하다
            (같은 날 메뉴판 6장을 대조해 보니 웹에서 주운 값은 6곳 중 5곳이 틀렸다).
            음식점·디저트에만 띄운다 — 한강공원·박물관에 '메뉴 보기'는 어색하다. */}
        {["food", "dessert"].includes(r.category || "food") && (
          <React.Fragment>
            {!(r.menu && r.menu.length > 0) && <SectionGap />}
            {/* 🎨 **색을 뺐다** (2026-09-11 사용자 지시: "둘 다 색 빼고").
                그전에는 네이버 초록·카카오 노랑을 그대로 썼다. 화면에서 **가장 먼저 눈에
                들어오는 것**이 이 두 단추가 되는데, 여긴 '더 보고 싶으면 여기서'라는
                보조 안내지 주인공이 아니다. 길찾기(카카오·네이버)는 색을 그대로 뒀다 —
                거긴 실제로 먼저 누르는 자리다. */}
            <button
              onClick={() => openNaverMenuPage(r)}
              className="flex items-center justify-center w-full"
              style={{ gap: 7, borderRadius: 14, padding: "11px 0", marginBottom: 2, background: COLORS.soft, border: `1px solid ${COLORS.border}` }}
            >
              <span style={{ fontSize: 13 }}>📷</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{menuNaverLabel(lang)}</span>
            </button>
            {/* 🗺️ 갤러리 사진이 없는 곳(전체의 99.5%)에만 카카오맵 사진으로 보낸다.
                퍼오지 않고 링크만 걸어 비용·저작권 문제가 없다(2026-08-27).
                ⚠️ 자리는 **네이버 단추 아래**다 (2026-09-11 사용자 지시 "메뉴사진 가격
                   네이버보기 아래로"). 그전에는 사진 섹션 자리에 혼자 떠 있어, 사진이 없는
                   가게에서는 노란 단추가 화면 한복판에 먼저 보였다. */}
            {!(r.gallery && r.gallery.length > 0) && (
              <button
                onClick={() => window.open(kakaoMapSearchUrl(r.name, bareRegion), "_blank")}
                className="flex items-center justify-center w-full"
                style={{ gap: 7, borderRadius: 14, padding: "11px 0", marginTop: 8, marginBottom: 2, background: COLORS.soft, border: `1px solid ${COLORS.border}` }}
              >
                <span style={{ fontSize: 13 }}>📸</span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{kakaoPhotoLabel(lang)}</span>
              </button>
            )}
          </React.Fragment>
        )}

        <SectionGap />
        <div className="flex items-center" style={{ gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{t.summaryTitle}</span>
          {/* 블로그는 일반/협찬(추정)으로 나눠 표시, 유튜브는 그대로 (사용자 요청 2026-07-23) */}
          <BlogSplitChips r={r} lang={lang} />
          <span style={{ borderRadius: 999, padding: "2px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, background: "rgba(255,0,0,0.08)", color: "#FF0000" }}>▶ {fmtCount(r.ytCount)}</span>
          <button onClick={onShowMentionInfo} style={{ width: 20, height: 20, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontSize: 11.5, fontWeight: 700, padding: 0 }}>ⓘ</button>
        </div>
        {/* 대표 아닌 배지(착한가격·넷플릭스·문화재·지자체 선정…)는 여기 언급 수 구역에 —
            카드·사진 아래를 안 붐비게 하려는 사용자 결정(2026-08-03) */}
        {subAwards(r.awards).length > 0 && (
          <div style={{ marginBottom: 8 }}><AwardBadges awards={subAwards(r.awards)} lang={lang} /></div>
        )}
        {/* 멘트 없는 곳(블랙 등급)은 빈 상자가 뜨지 않도록 소개 칸 자체를 접는다 */}
        {displaySummary && (
          <div style={{ marginBottom: showEnNote ? 8 : 0, borderRadius: 16, padding: 16, background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
            <ClampText text={displaySummary} lang={lang} lines={5} style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13.5, lineHeight: 1.7, color: COLORS.ink }} />
          </div>
        )}
        {/* "설명은 영어로 표시됩니다" 안내는 **정말 영어일 때만** 띄운다 (2026-07-26 수정).
            예전엔 한국어·영어가 아닌 모든 언어에서 무조건 떴다. 번역이 들어간 가게에서도
            사과 문구가 남으면 번역이 안 된 것처럼 보인다. */}
        {showEnNote && (
          <p style={{ marginBottom: 0, fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.dataNote}</p>
        )}

        {/* 실제 유튜브 영상 목록 (유튜브 키가 연결돼 데이터가 있을 때만 표시).
            예전의 예시(가짜) 인플루언서 목록을 실제 영상으로 대체. */}
        {(r.featuredVideo || (r.videos && r.videos.length > 0)) && (
          <React.Fragment>
            <SectionGap />
            <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
              <span style={{ color: COLORS.pink, fontSize: 13 }}>▶</span>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{t.influencerTitle}</span>
            </div>
            <div className="flex flex-col" style={{ gap: 8 }}>
              {/* 방송(어서와 한국은 처음이지 등) 공식 클립은 항상 맨 위에 고정 (사용자 요청 2026-07-23) */}
              {r.featuredVideo && <FeaturedVideoBanner video={r.featuredVideo} lang={lang} />}
              {/* 구독자(팔로워) 많은 채널 순으로 정렬해서 보여준다 (사용자 결정) */}
              {r.videos && [...r.videos].sort((a, b) => (b.subscriberCount || 0) - (a.subscriberCount || 0)).filter((v) => !r.featuredVideo || v.url !== r.featuredVideo.url).map((v, i) => <VideoChip key={i} video={v} />)}
            </div>
          </React.Fragment>
        )}

        {/* 블로그 후기 — 유튜브 영상 바로 아래 (사용자 요청 2026-07-22) */}
        <SectionGap />
        <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
          <span style={{ color: "#03C75A", fontSize: 13 }}>✎</span>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{blogSection(lang).title}</span>
        </div>
        {/* 🌐 번역 안내는 **한국어 화면에서는 뜻이 없다** — 한국어로 보는 손님에게는
            "글이 한국어예요"가 당연한 말이라 자리만 차지한다. 그 외 언어에서만 띄운다.
            저장된 글이 없어도 바로 아래 '네이버에서 더 보기'가 한국어 검색 화면으로 가므로 늘 띄운다. */}
        {lang !== "ko" && <TranslateTip lang={lang} onOpen={() => setTranslateGuideOpen(true)} />}
        {blogSources.length > 0 && (
          <div className="flex flex-col" style={{ gap: 8, marginBottom: 10 }}>
            {blogSources.slice(0, 5).map((s, i) => <BlogChip key={i} source={s} />)}
          </div>
        )}
        <a
          href={naverBlogSearch}
          target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center w-full"
          style={{ gap: 7, borderRadius: 14, padding: "11px 0", background: COLORS.soft, border: `1px solid ${COLORS.border}`, textDecoration: "none" }}
        >
          <span style={{ color: "#03C75A", fontWeight: 900, fontSize: 13, fontFamily: "sans-serif" }}>N</span>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{blogSection(lang).more}</span>
        </a>

        {/* ⚠️ faqs가 없는 곳(간단 등록분)에서 r.faqs.map이 터져 상세 화면이 통째로 하얘지던 문제 —
            메뉴 섹션처럼 있을 때만 그린다 (2026-07-25 수정) */}
        {r.faqs && r.faqs.length > 0 && (
          <React.Fragment>
            <SectionGap />
            <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{t.faqTitle}</span>
            </div>
            <div className="flex flex-col" style={{ gap: 8 }}>
              {r.faqs.map((f, i) => <FaqItem key={i} faq={f} lang={lang} />)}
            </div>
          </React.Fragment>
        )}

        <ReviewSection r={r} lang={lang} />

        {/* '블로그·유튜브 후기' 모음 섹션은 삭제(2026-07-22 사용자 결정) —
            유튜브 영상은 ▶ 섹션, 블로그 글은 ✎ 섹션이 각각 보여주므로 중복이었음 */}
      </div>
      </div>
      {menuItem && <MenuDetailScreen item={menuItem} restaurant={r} lang={lang} onClose={() => setMenuItem(null)} />}
      {/* 갤러리 크게 보기: 탭하면 닫힘, ‹ › 로 이전·다음 사진 */}
      {galleryView !== null && r.gallery && r.gallery[galleryView] && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.88)", zIndex: 50 }} onClick={() => setGalleryView(null)}>
          <img src={r.gallery[galleryView].src} alt={`${photoAlt(r, lang)} (${galleryView + 1})`} style={{ maxWidth: "94%", maxHeight: "76%", borderRadius: 14, objectFit: "contain" }} onClick={(e) => e.stopPropagation()} />
          <button onClick={() => setGalleryView(null)} className="absolute flex items-center justify-center rounded-full" style={{ top: 18, right: 18, width: 34, height: 34, background: "rgba(255,255,255,0.16)", color: "#fff", border: "none", fontSize: 15 }}>✕</button>
          {r.gallery.length > 1 && (
            <React.Fragment>
              <button onClick={(e) => { e.stopPropagation(); setGalleryView((galleryView - 1 + r.gallery.length) % r.gallery.length); }} className="absolute flex items-center justify-center rounded-full" style={{ left: 12, top: "50%", transform: "translateY(-50%)", width: 36, height: 36, background: "rgba(255,255,255,0.16)", color: "#fff", border: "none", fontSize: 17 }}>‹</button>
              <button onClick={(e) => { e.stopPropagation(); setGalleryView((galleryView + 1) % r.gallery.length); }} className="absolute flex items-center justify-center rounded-full" style={{ right: 12, top: "50%", transform: "translateY(-50%)", width: 36, height: 36, background: "rgba(255,255,255,0.16)", color: "#fff", border: "none", fontSize: 17 }}>›</button>
            </React.Fragment>
          )}
          <div className="absolute" style={{ bottom: 22, left: 0, right: 0, textAlign: "center" }}>
            <span style={{ fontSize: 11.5, color: "rgba(255,255,255,0.75)", fontFamily: "'Noto Sans KR', sans-serif" }}>
              {galleryView + 1} / {r.gallery.length}
              {r.gallery[galleryView].authorName ? " · © " + r.gallery[galleryView].authorName : ""}
            </span>
          </div>
        </div>
      )}
      {/* 🌐 블로그 번역 안내 — 갤러리·메뉴 팝업과 같은 자리(바깥 틀의 자식)에 둔다.
          그래야 스크롤 위치와 무관하게 화면 전체를 덮는다. */}
      {translateGuideOpen && <BlogTranslateGuideScreen lang={lang} onClose={() => setTranslateGuideOpen(false)} />}
    </div>
  );
}


// ✍️ **손님 후기** (2026-08-11 신설. 사용자 요청 "리뷰 쓸수있게 리뷰창 만들기")
//
//   🧭 블로그 언급(✎ 섹션)과 **뚜렷이 갈라 놓는다.** 둘은 성격이 다르다:
//     · 블로그 언급 — 우리가 모아 광고를 걸러낸 '남의 글'. 등급의 근거다.
//     · 손님 후기   — 이 앱에서 직접 쓴 글. **등급에는 안 쓴다.**
//   그래서 화면에도 "순위에 영향을 주지 않습니다"를 적어 둔다. 이 앱이 광고로 순위를
//   팔지 않는다는 약속(초심 1)을 손님이 눈으로 확인할 수 있어야 한다.
const REVIEW_UI = {
  ko: { title: "손님 후기", none: "아직 후기가 없어요 — 첫 번째로 남겨 주세요",
        write: "후기 쓰기", cancel: "취소", send: "올리기", sending: "올리는 중…",
        rate: "별점", body: "무엇을 드셨고 어땠나요?", nick: "이름 (안 적어도 돼요)",
        menu: "드신 메뉴 (안 적어도 돼요)", thanks: "고맙습니다! 올라갔어요",
        notRanking: "후기는 순위·등급에 영향을 주지 않습니다", test: "시험용" },
  en: { title: "Visitor reviews", none: "No reviews yet — be the first",
        write: "Write a review", cancel: "Cancel", send: "Post", sending: "Posting…",
        rate: "Rating", body: "What did you eat, and how was it?", nick: "Name (optional)",
        menu: "Dish you had (optional)", thanks: "Thank you! Your review is up",
        notRanking: "Reviews do not affect ranking or grade", test: "test" },
  ja: { title: "お客さまの口コミ", none: "まだ口コミがありません — 最初の一人になってください",
        write: "口コミを書く", cancel: "キャンセル", send: "投稿", sending: "投稿中…",
        rate: "評価", body: "何を食べて、どうでしたか？", nick: "名前（任意）",
        menu: "食べた料理（任意）", thanks: "ありがとうございます！投稿しました",
        notRanking: "口コミは順位・等級に影響しません", test: "テスト" },
  zh: { title: "食客点评", none: "还没有点评 — 来写第一条吧",
        write: "写点评", cancel: "取消", send: "发布", sending: "发布中…",
        rate: "评分", body: "你吃了什么？味道如何？", nick: "昵称（可不填）",
        menu: "吃过的菜（可不填）", thanks: "谢谢！已发布",
        notRanking: "点评不影响排名和等级", test: "测试" },
  zhTW: { title: "食客評論", none: "還沒有評論 — 來寫第一則吧",
        write: "寫評論", cancel: "取消", send: "發布", sending: "發布中…",
        rate: "評分", body: "你吃了什麼？味道如何？", nick: "暱稱（可不填）",
        menu: "吃過的菜（可不填）", thanks: "謝謝！已發布",
        notRanking: "評論不影響排名和等級", test: "測試" },
  vi: { title: "Đánh giá của khách", none: "Chưa có đánh giá — hãy là người đầu tiên",
        write: "Viết đánh giá", cancel: "Huỷ", send: "Đăng", sending: "Đang đăng…",
        rate: "Chấm điểm", body: "Bạn đã ăn gì, thấy thế nào?", nick: "Tên (không bắt buộc)",
        menu: "Món đã ăn (không bắt buộc)", thanks: "Cảm ơn bạn! Đã đăng",
        notRanking: "Đánh giá không ảnh hưởng đến xếp hạng", test: "thử" },
};
// 없는 언어는 영어로 — 앱의 다른 표와 같은 방식이다(화면이 깨지지 않는다).
const reviewUi = (lang) => REVIEW_UI[lang] || REVIEW_UI.en;

function Stars({ value, size = 14, onPick }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          onClick={onPick ? () => onPick(n) : undefined}
          role={onPick ? "button" : undefined}
          aria-label={onPick ? `${n}` : undefined}
          style={{
            fontSize: size, lineHeight: 1, cursor: onPick ? "pointer" : "default",
            color: n <= value ? "#FFB300" : "rgba(255,255,255,0.22)",
            // 손가락으로 누르는 별은 넉넉한 여백이 있어야 잘못 눌리지 않는다
            padding: onPick ? "4px 3px" : 0,
          }}
        >★</span>
      ))}
    </span>
  );
}

function ReviewSection({ r, lang }) {
  const u = reviewUi(lang);
  const [list, setList] = useState(r.reviews || []);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [nick, setNick] = useState("");
  const [menu, setMenu] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [done, setDone] = useState(false);

  const avg = list.length
    ? Math.round((list.reduce((a, x) => a + (x.rating || 0), 0) / list.length) * 10) / 10
    : null;

  async function submit() {
    setErr(null);
    if (rating < 1) { setErr(u.rate); return; }
    setBusy(true);
    try {
      const res = await fetch(`/api/restaurants/${r.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, body, nickname: nick, menu, lang }),
      });
      const data = await res.json();
      if (!res.ok) { setErr(data.error || "…"); setBusy(false); return; }
      setList([data.review, ...list]);
      setOpen(false); setDone(true);
      setRating(0); setBody(""); setMenu("");
    } catch (e) {
      setErr(String(e.message || e));
    }
    setBusy(false);
  }

  const box = { borderRadius: 14, border: `1px solid ${COLORS.border}`, background: COLORS.soft };
  const input = {
    width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 12,
    border: `1px solid ${COLORS.border}`, background: "rgba(255,255,255,0.04)",
    color: COLORS.ink, fontSize: 13, fontFamily: "'Noto Sans KR', sans-serif", outline: "none",
  };

  return (
    <React.Fragment>
      <SectionGap />
      <div className="flex items-center" style={{ gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 13 }}>✍️</span>
        <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{u.title}</span>
        {avg != null && (
          <span className="flex items-center" style={{ gap: 5, marginLeft: 2 }}>
            <Stars value={Math.round(avg)} size={12} />
            <span style={{ fontSize: 11.5, color: COLORS.dim, fontFamily: "'Noto Sans KR', sans-serif" }}>{avg} · {list.length}</span>
          </span>
        )}
      </div>
      {/* 🧭 이 한 줄이 이 섹션의 핵심 약속이다 — 후기로 순위를 사지 못한다 */}
      <div style={{ fontSize: 10.5, color: COLORS.dim, marginBottom: 10, fontFamily: "'Noto Sans KR', sans-serif" }}>{u.notRanking}</div>

      {done && (
        <div style={{ ...box, padding: "9px 12px", marginBottom: 9, fontSize: 12, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>
          ✅ {u.thanks}
        </div>
      )}

      {!open && (
        <button
          onClick={() => { setOpen(true); setDone(false); }}
          className="flex items-center justify-center w-full"
          style={{ ...box, gap: 6, padding: "11px 0", marginBottom: list.length ? 10 : 0, cursor: "pointer" }}
        >
          <span style={{ fontSize: 12.5 }}>✍️</span>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{u.write}</span>
        </button>
      )}

      {open && (
        <div style={{ ...box, padding: 12, marginBottom: 10 }}>
          <div className="flex items-center" style={{ gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 11.5, color: COLORS.dim, fontFamily: "'Noto Sans KR', sans-serif" }}>{u.rate}</span>
            <Stars value={rating} size={20} onPick={setRating} />
          </div>
          <textarea
            value={body} onChange={(e) => setBody(e.target.value)}
            placeholder={u.body} rows={3} maxLength={600}
            style={{ ...input, resize: "vertical", marginBottom: 8 }}
          />
          <input value={menu} onChange={(e) => setMenu(e.target.value)} placeholder={u.menu} maxLength={40} style={{ ...input, marginBottom: 8 }} />
          <input value={nick} onChange={(e) => setNick(e.target.value)} placeholder={u.nick} maxLength={24} style={{ ...input, marginBottom: 10 }} />
          {err && <div style={{ fontSize: 11.5, color: COLORS.pink, marginBottom: 8, fontFamily: "'Noto Sans KR', sans-serif" }}>⚠️ {err}</div>}
          <div className="flex" style={{ gap: 8 }}>
            <button onClick={() => { setOpen(false); setErr(null); }} style={{ ...input, width: "auto", flex: 1, cursor: "pointer", fontWeight: 700, color: COLORS.dim }}>{u.cancel}</button>
            <button onClick={submit} disabled={busy} style={{ ...input, width: "auto", flex: 2, cursor: "pointer", fontWeight: 800, background: COLORS.pink, borderColor: COLORS.pink, color: "#fff" }}>
              {busy ? u.sending : u.send}
            </button>
          </div>
        </div>
      )}

      {list.length === 0 && !open && (
        <div style={{ fontSize: 11.5, color: COLORS.dim, marginTop: 10, fontFamily: "'Noto Sans KR', sans-serif" }}>{u.none}</div>
      )}

      <div className="flex flex-col" style={{ gap: 8 }}>
        {list.map((v) => (
          <div key={v.rid} style={{ ...box, padding: "10px 12px" }}>
            <div className="flex items-center" style={{ gap: 7, marginBottom: 5 }}>
              <Stars value={v.rating} size={11} />
              <span style={{ fontSize: 11.5, color: COLORS.ink, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{v.nickname || "—"}</span>
              <span style={{ fontSize: 10.5, color: COLORS.dim, fontFamily: "'Noto Sans KR', sans-serif" }}>{String(v.at).slice(0, 10)}</span>
              {v.test && <span style={{ fontSize: 9.5, color: COLORS.dim, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "1px 5px" }}>{u.test}</span>}
            </div>
            {v.menu && <div style={{ fontSize: 11, color: COLORS.pink, marginBottom: 3, fontFamily: "'Noto Sans KR', sans-serif" }}>🍽 {v.menu}</div>}
            <div style={{ fontSize: 12.5, color: COLORS.ink, lineHeight: 1.55, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "pre-wrap" }}>{v.body}</div>
          </div>
        ))}
      </div>
    </React.Fragment>
  );
}

function App() {
  // 기본은 "전국 전체" — 비건처럼 지역이 몇 곳뿐인 테마도 바로 보이도록 (사용자 결정)
  const [region, setRegion] = useState(DEEP_LINK.region || "all");
  const [locatedRegion, setLocatedRegion] = useState(null); // 내위치 버튼으로 찾은 동네
  // 📍 **사람이 직접 고른 지역인지**를 기억한다 (2026-08-06).
  //   앱을 열면 현위치를 스스로 잡는데(아래 useEffect), 손님이 전에 다른 동네를 골라 뒀다면
  //   그걸 위치로 덮어쓰면 안 된다 — 고른 사람에게는 앱이 제멋대로 움직이는 것으로 보인다.
  //   그래서 **지역을 손으로 고르는 자리는 전부 이 함수를 쓴다.** setRegion을 직접 부르는 곳은
  //   자동 감지 하나뿐이어야 한다.
  const pickRegion = (rg) => {
    try { localStorage.setItem("kfood-region-picked", "1"); } catch (e) { /* 사파리 비공개 모드 */ }
    setRegion(rg);
  };
  const [category, setCategory] = useState(DEEP_LINK.cat || "all"); // 전체 / 음식 / 디저트·카페 / 테마
  const [brandSheet, setBrandSheet] = useState(null); // 치킨 브랜드 시트 (CHICKEN_BRANDS 항목)
  const [sortBy, setSortBy] = useState(DEEP_LINK.sort === "youtube" ? "youtube" : "blog"); // 인기순 정렬 기준: 블로그 / 유튜브
  // 찜(즐겨찾기): 휴대폰(localStorage)에 저장돼 앱을 껐다 켜도 유지 — 쿠팡이츠식 (사용자 요청)
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem("kfood-favorites") || "[]"); } catch (e) { return []; }
  });
  const [favOnly, setFavOnly] = useState(false); // ♥ 버튼: 찜한 곳만 모아보기
  const [tripOpen, setTripOpen] = useState(false); // 🧳 내 일정(트래블 패스) 화면
  // 📶 오프라인 저장 — 서비스 워커 등록 (한 번 본 목록은 인터넷 없이도 열린다)
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      try { navigator.serviceWorker.register("/sw.js"); } catch (e) {}
    }
  }, []);
  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem("kfood-favorites", JSON.stringify(next)); } catch (e) {}
      return next;
    });
  };
  const [selected, setSelected] = useState(null);

  // 📦 **카드를 열 때 상세를 따로 받아 온다** (2026-07-28 신설).
  //
  //   목록 응답에서 무거운 칸(메뉴·영상·갤러리·출처·FAQ)을 뺐다 — 3,253곳에 3.8MB이던 것이
  //   1.7MB가 됐다. 서울까지 넣으면 10MB가 넘어 휴대폰에서 첫 화면이 안 뜬다.
  //   대신 카드를 열면 그 한 곳만 `/api/restaurants/:id`로 받는다.
  //
  //   ⚠️ **먼저 목록에 있던 것으로 화면을 띄우고** 받아 온 것을 덧붙인다.
  //      상세를 기다렸다 띄우면 누를 때마다 흰 화면이 잠깐 뜬다 — 그건 후퇴다.
  //      상호·사진·등급·언급 수는 목록에 이미 있으므로 곧바로 보이고,
  //      메뉴·영상은 잠시 뒤 채워진다.
  const openDetail = (r) => {
    setSelected(r);
    if (r.__full) return; // 한 번 받아 온 곳은 다시 안 받는다
    fetch(`/api/restaurants/${r.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!d) return;
        // 그새 다른 곳을 눌렀거나 닫았으면 덮어쓰지 않는다
        setSelected((cur) => (cur && cur.id === d.id ? { ...cur, ...d, __full: true } : cur));
      })
      .catch(() => { /* 상세를 못 받아도 목록에 있던 내용은 그대로 보인다 */ });
  };
  const [query, setQuery] = useState(DEEP_LINK.q || "");
  const [langOpen, setLangOpen] = useState(false); // 언어 선택 시트 열림 여부
  const [mentionInfo, setMentionInfo] = useState(false); // 언급 수 설명 시트 (ⓘ)
  const [guideOpen, setGuideOpen] = useState(false); // ✈️ 공항 도착 가이드 열림 여부
  // ✈️ 도착 안내를 **한 번도 안 눌러 본 사람**에게만 맥박 효과 + 말풍선을 보여준다
  //    (2026-08-03 사용자 요청 "눈에 띄게, 처음에 꼭 누를 수 있게").
  //    한 번 열어 보면 localStorage에 적어 두고 다시는 안 보챈다 — 계속 깜빡이면 소음이다.
  const [arrivalSeen, setArrivalSeen] = useState(() => {
    try { return localStorage.getItem("kfood-arrival-seen") === "1"; } catch (e) { return true; }
  });
  const openGuide = () => {
    setGuideOpen(true);
    if (!arrivalSeen) {
      setArrivalSeen(true);
      try { localStorage.setItem("kfood-arrival-seen", "1"); } catch (e) {}
    }
  };
  const [catOpen, setCatOpen] = useState(false); // 카테고리 격자 시트 열림 여부('전체'를 누르면 열림)
  const [regionOpen, setRegionOpen] = useState(false); // 지역 선택 시트 열림 여부
  const [regionCity, setRegionCity] = useState(null); // 시트 안에서 고른 시·도 (null이면 시·도 목록 단계)
  // 시트 안에서 고른 시·군·구 (null이면 시·군·구 목록 단계). 지역 고르기는 4단계다 —
  // 📍 위치 → 시·도 → 시·군·구 → 동네 (사용자 요청 2026-07-25).
  const [regionDistrict, setRegionDistrict] = useState(null);
  const [aboutOpen, setAboutOpen] = useState(false); // ℹ️ 이 앱 소개 화면
  const [appShareDone, setAppShareDone] = useState(false); // 🔗 앱 공유 — 복사됨 표시
  /** 🔗 앱 첫 화면 주소를 공유한다. 문구는 보는 언어, 링크는 언제나 영어. */
  const shareApp = () => {
    const url = `${location.origin}/?hl=en&utm_source=share&utm_medium=app&utm_campaign=app`;
    const flash = () => { setAppShareDone(true); setTimeout(() => setAppShareDone(false), 1600); };
    shareOrCopy({ title: shareAppText(lang).title, url }, flash);
  };
  // 📱 아래에서 올라오는 시트들도 폰 뒤로 가기로 닫는다.
  //    전체화면(도착 안내·소개·일정·상세)은 각 컴포넌트가 스스로 등록한다 —
  //    열려 있을 때만 마운트되기 때문이다. 시트는 App이 열림 여부를 들고 있어 여기서 건다.
  //    ⚠️ 순서 = 겹치는 순서. 아래에 적은 것일수록 위층이고, 뒤로 가기가 먼저 닫는다.
  useBackClose(() => setRegionOpen(false), regionOpen);
  useBackClose(() => setCatOpen(false), catOpen);
  useBackClose(() => setLangOpen(false), langOpen);
  useBackClose(() => setMentionInfo(false), mentionInfo);
  const [locating, setLocating] = useState(false);
  // 처음엔 휴대폰 언어를 자동 감지하고, 사용자가 직접 고르면 그 선택을 기억한다
  const [lang, setLangState] = useState(detectLang);
  const setLang = (code) => {
    setLangState(code);
    // 직접 고른 언어는 저장하고, "직접 골랐다"는 표시도 남긴다
    // (데모 등에서 기본 언어를 바꿔도 사용자의 선택은 덮어쓰지 않기 위함)
    try {
      localStorage.setItem("kfood-lang", code);
      localStorage.setItem("kfood-lang-user-set", "1");
    } catch (e) {}
  };
  // <html lang>을 지금 보는 언어로 맞춘다. 화면 낭독기와 브라우저 번역이 이 값을 보고
  // 어느 언어인지 판단하므로, 영어 화면에 lang="ko"가 박혀 있으면 잘못 읽힌다 (2026-07-26).
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("lang", lang === "zhTW" ? "zh-Hant" : lang === "zh" ? "zh-Hans" : lang);
  }, [lang]);
  // 선택된 동네 칩이 스크롤 밖에 있으면 자동으로 보이는 위치로 이동
  useEffect(() => {
    const el = document.getElementById("region-chip-" + region);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [region]);
  // 다크모드: 기기 설정을 따르되, 버튼으로 바꾸면 그 선택을 기억한다
  const [theme, setThemeState] = useState(detectTheme);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    try { localStorage.setItem("kfood-theme", next); } catch (e) {}
  };
  // Restaurant data now comes from the backend (/api/restaurants).
  // null = still loading; the backend attaches live blog/YouTube counts when API keys are set.
  const [restaurants, setRestaurants] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [liveInfo, setLiveInfo] = useState({ blog: false, youtube: false });
  // 전체 목록이 다 도착했는지. 앞쪽 60곳만 있는 동안에는 "빈 탭 숨기기"를 하지 않는다
  // (60곳 기준으로 숨기면 탭이 사라졌다 나타나 깜빡인다).
  const [fullLoaded, setFullLoaded] = useState(false);
  // 📖 **타베로그 방식** (2026-07-31): 서버가 거르고 정렬해서 한 페이지씩 준다.
  //   total   — 조건에 맞는 전체 곳 수(서버가 세어 준다). "더 보기"를 띄울지 판단한다.
  //   meta    — 가게가 있는 탭 목록·타일 사진. 예전에는 전체 목록을 받아 브라우저가 계산했다.
  //   loadingMore — 다음 장을 받는 중
  const [total, setTotal] = useState(0);
  const [meta, setMeta] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const t = STRINGS[lang];

  // 📖 **목록은 서버가 거르고 정렬해서 한 페이지씩 준다** (2026-07-31, 타베로그 방식).
  //
  //   사용자 지적: "타베로그는 로딩 없이 빠른데 차이가 뭐냐."
  //   차이는 최적화가 아니라 구조였다 — 타베로그는 한 페이지에 20곳만 보낸다.
  //   우리는 삼청동 39곳을 보려고 **전국 7,722곳(압축 864KB)**을 받아 브라우저가 걸렀다.
  //   실제로 쓰는 건 0.6%이고, 곳 수가 늘수록 그대로 느려진다.
  //
  //   이제 지역·분류·검색어·정렬을 서버에 넘기고 **한 장(20곳, 4~9KB)**만 받는다.
  //   응답 크기가 **곳 수와 무관**해진다 — 서울을 다 채워도 첫 화면 속도가 안 변한다.
  //
  //   ⚠️ 거르는 규칙이 서버(server/catalog.js)와 **같아야** 한다. 다르면 화면 목록이
  //      달라지는데 오류도 안 나고 문법도 안 깨져서 아무도 모른다.
  const PAGE = 20;
  const reqSeq = React.useRef(0); // 늦게 도착한 옛 응답이 새 결과를 덮어쓰지 않게

  const fetchPage = (offset, opts = {}) => {
    const region0 = opts.region !== undefined ? opts.region : region;
    const cat0 = opts.category !== undefined ? opts.category : category;
    const q0 = opts.query !== undefined ? opts.query : query;
    const sort0 = opts.sortBy !== undefined ? opts.sortBy : sortBy;
    const fav0 = opts.favOnly !== undefined ? opts.favOnly : favOnly;
    const p = new URLSearchParams({ lang, limit: String(PAGE), offset: String(offset), sort: sort0 });
    if (region0 && region0 !== "all") p.set("region", region0);
    if (cat0 && cat0 !== "all") p.set("cat", cat0);
    const qt = String(q0 || "").trim();
    if (qt) p.set("q", qt);
    // ♡만 보기: 즐겨찾기 id를 넘겨 서버가 그 안에서만 고르게 한다.
    if (fav0) p.set("ids", (favorites.length ? favorites : [-1]).join(","));
    return fetch(`/api/restaurants?${p}`).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
  };

  /** 조건이 바뀌었을 때 첫 장부터 다시 받는다. */
  const loadRestaurants = (opts = {}) => {
    const seq = ++reqSeq.current;
    setLoadError(false);
    if (!opts.keepList) setRestaurants(null);
    fetchPage(0, opts)
      .then((d) => {
        if (seq !== reqSeq.current) return; // 더 새 요청이 이미 나갔다
        setRestaurants(d.restaurants);
        setTotal(d.total || d.restaurants.length);
        setLiveInfo(d.live);
        if (d.meta) setMeta(d.meta);
        setFullLoaded(true);
      })
      .catch(() => { if (seq === reqSeq.current) setLoadError(true); });
  };

  /** "더 보기" — 다음 장을 뒤에 붙인다. */
  const loadMore = () => {
    if (loadingMore) return;
    const seq = reqSeq.current;
    setLoadingMore(true);
    fetchPage((restaurants || []).length)
      .then((d) => {
        if (seq !== reqSeq.current) return;
        setRestaurants((cur) => [...(cur || []), ...d.restaurants]);
        setTotal(d.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  // 📍 현위치로 동네를 잡는다. `auto`면 앱을 열 때 스스로 부른 것이다.
  const locate = (opts = {}) => {
    if (!navigator.geolocation) { setLocating(false); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude, lng = pos.coords.longitude;
        const near = nearestRegion(lat, lng);
        // 🌏 **너무 멀면 자동으로는 안 옮긴다** (손으로 누른 것은 그대로 옮긴다).
        //   nearestRegion은 '가장 가까운 동네'를 **늘 하나** 돌려준다 — 도쿄에서 열어도
        //   한국 어딘가가 나온다. 이 앱은 방한 전에 열어 보는 외국인이 주 손님이라
        //   그런 일이 실제로 생긴다. 앱이 알아서 옮기는 자리라면 엉뚱한 동네로 데려가느니
        //   '전국'에 그대로 두는 편이 낫다 (CLAUDE.md: 빈 칸이 틀린 정보보다 낫다).
        //   위도 1° ≈ 111km, 경도 1° ≈ 88km(북위 37.5° 기준).
        const c = REGION_COORDS[near];
        const km = c ? Math.hypot((c.lat - lat) * 111, (c.lng - lng) * 88) : Infinity;
        if (opts.auto && km > 40) { setLocating(false); return; }
        setRegion(near);
        setLocatedRegion(near);
        setLocating(false);
      },
      () => setLocating(false),
      // maximumAge: 5분 안에 받아 둔 위치가 있으면 그대로 쓴다 — 다시 열 때 즉시 잡힌다.
      { timeout: opts.auto ? 8000 : 5000, maximumAge: 5 * 60 * 1000 }
    );
  };

  // 📍 **앱을 열면 현위치를 스스로 잡는다** (2026-08-06 사용자 지시:
  //    "어플을 키면 자동으로 현위치를 잡아주게 해줘").
  //
  //    지키는 것 세 가지 —
  //    ① **직접 고른 지역은 안 건드린다.** 전에 동네를 골라 본 사람(kfood-region-picked)은
  //       그 선택이 우선이다. 자동이 사람의 선택을 덮으면 앱이 제멋대로 구는 것이 된다.
  //    ② **거절한 사람에게 다시 묻지 않는다.** 권한 상태를 먼저 보고 'denied'면 아예 안 부른다.
  //       그냥 부르면 브라우저에 따라 열 때마다 창이 떠서 성가시다.
  //    ③ **한 번만 시도한다.** 나중에 결과가 와서 보고 있던 목록이 갑자기 바뀌면 안 되므로
  //       열자마자(마운트 직후) 부른다.
  const autoLocated = React.useRef(false);
  useEffect(() => {
    if (autoLocated.current) return;
    autoLocated.current = true;
    if (DEEP_LINK.region) return; // 🔗 링크가 지역을 정해 왔으면 현위치로 덮어쓰지 않는다
    if (!navigator.geolocation) return;
    try { if (localStorage.getItem("kfood-region-picked")) return; } catch (e) { /* 비공개 모드 */ }
    const run = () => locate({ auto: true });
    // Permissions API가 없는 브라우저(사파리 일부)에서는 그냥 물어본다.
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: "geolocation" })
        .then((p) => { if (p.state !== "denied") run(); })
        .catch(run);
    } else run();
  }, []);

  // 📖 지역·분류·정렬·언어·♡만보기가 바뀌면 **서버에서 첫 장부터 다시** 받는다.
  //    예전에는 전국을 통째로 들고 브라우저가 걸렀다. 이제 조건이 곧 요청이다.
  useEffect(() => { loadRestaurants(); }, [region, category, sortBy, lang, favOnly]);

  // 🔗 ?place=123 으로 들어오면 그 가게 상세를 곧장 연다 (딥링크 — 콘텐츠·공유에서 바로 도착).
  useEffect(() => {
    if (DEEP_LINK.guide) openGuide(); // 🔗 ?guide=taxi → 도착 가이드의 그 섹션이 펼쳐진 채 열린다
    if (!DEEP_LINK.place) return;
    fetch(`/api/restaurants/${DEEP_LINK.place}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => { if (d && d.id) setSelected({ ...d, __full: true }); })
      .catch(() => { /* 없는 id면 목록만 보인다 — 그걸로 충분하다 */ });
  }, []);

  // 🔗 화면 상태 → 주소 동기화. 지금 보는 화면이 곧 공유 가능한 주소가 된다.
  //    replaceState라 히스토리가 쌓이지 않고(뒤로 가기 오염 없음), 기본값은 주소에서 뺀다.
  //    ⚠️ **경로(pathname)는 항상 그대로 둔다** (2026-09-08). /seoul/hongdae 같은
  //       SEO 랜딩페이지에서 지역·분류를 바꾸면 이 효과가 돌면서 예전엔 무조건
  //       "?"+qs로 바꿔 적어 pathname이 통째로 "/"로 사라졌다 — 사람이 주소를
  //       복사해도 예쁜 SEO 주소가 아니라 쿼리스트링만 남았다.
  useEffect(() => {
    try {
      const p = new URLSearchParams();
      if (region && region !== "all") p.set("region", region);
      if (category && category !== "all") p.set("cat", category);
      if (query.trim()) p.set("q", query.trim());
      if (sortBy !== "blog") p.set("sort", sortBy);
      if (selected) p.set("place", String(selected.id));
      if (guideOpen) p.set("guide", GUIDE_KEYS.includes(DEEP_LINK.guide) ? DEEP_LINK.guide : "airport");
      const qs = p.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
    } catch (e) { /* 주소를 못 고쳐도 앱은 그대로 돈다 */ }
  }, [region, category, query, sortBy, selected, guideOpen]);

  // 🔎 검색어는 **타이핑이 멎은 뒤** 보낸다(300ms). 한 글자마다 보내면 요청이 쏟아진다.
  const firstQuery = React.useRef(true);
  useEffect(() => {
    if (firstQuery.current) { firstQuery.current = false; return; }
    const id = setTimeout(() => loadRestaurants({ keepList: true }), 300);
    return () => clearTimeout(id);
  }, [query]);

  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;
  const allRestaurants = restaurants || [];
  // ⚠️ **거르기·정렬은 이제 서버가 한다**(server/catalog.js). 여기서 또 거르면 안 된다 —
  //    서버가 이미 20곳만 보냈는데 그걸 다시 거르면 "더 보기"로 받은 것이 사라진다.
  //    규칙 자체는 server/catalog.js의 matchCategory·matchQuery·compareForList에 옮겨 뒀다.
  // 🗂️ 가게가 한 곳도 없는 탭은 아예 안 보여준다 (2026-07-26).
  //    쿠팡이츠 메뉴를 그대로 옮겼더니 우리 데이터로는 아직 텅 빈 탭이 생겼다
  //    (도시락 0곳, 샐러드·멕시칸 각 1곳 등). 눌렀는데 아무것도 안 나오면 고장난 걸로 보인다.
  //    → 데이터가 쌓이면 그 탭이 **저절로 나타난다.** 코드는 손댈 필요 없다.
  //    'all'은 언제나 보인다(비어 있어도 시작 지점이라).
  // 🍽️ 아이콘 칸 하나. **메뉴 줄과 펼친 테마·추천 줄이 같은 함수를 쓴다** —
  //    둘이 갈라지면 한쪽만 고쳐지는 사고가 난다(잣대가 둘이면 반쪽 적용이 생긴다).
  const catButton = (key) => {
                const c = CATEGORIES.find((x) => x.key === key);
                // 🏯 '전체'는 장르가 아니라 **필터 해제**다 — 누르면 category 가 "all" 로 간다.
                //    그래서 켜짐 판정도 "all" 로 본다. 이 두 줄을 안 맞추면 눌러도 안 켜진다.
                const targetKey = key === "everything" ? "all" : key;
                const sel = category === targetKey;
                // 누끼(투명 배경) 3D 아이콘 사용 — MS 플루언트 이모지(MIT, 상업적 사용 가능).
                // 교체하려면 public/caticons/<key>.png 파일만 바꾸면 됨 (2026-07-22 사용자 선택 1안)
                const img = "/caticons/" + key + ".png";
                return (
                  <button
                    key={key}
                    onClick={() => setCategory(targetKey)}
                    className="shrink-0 flex flex-col items-center"
                    style={{ minWidth: 82, gap: 5, background: "transparent", border: "none", padding: 0 }}
                  >
                    {/* cat-icon-box: 다크 모드에서만 옅은 받침이 깔린다(index.html) —
                        검은 배지형 아이콘이 차콜 배경에 묻히는 것을 막는다 */}
                    <div className="flex items-center justify-center cat-icon-box" style={{ width: 64, height: 64, borderRadius: 16, overflow: "hidden", fontSize: 26, border: sel ? `1.5px solid ${COLORS.pink}` : "1.5px solid transparent" }}>
                      {/* 🏮 '테마' 칸은 **예전 기와지붕 로고**를 쓴다 (2026-07-30 사용자 요청:
                          "로고 전환하고 원래 로고는 테마 자리에").
                          헤더 로고를 가로로 긴 세리프 워드마크로 바꾸면서, 정사각형이던
                          **예전 로고가 갈 자리**로 이 칸을 골랐다 — 아이콘 칸이 46×46 정사각형이라
                          3.66:1 워드마크는 눌려 보이고, 1.41:1 기와지붕 로고는 딱 맞는다.
                          (`logo-emblem.png` = 예전 `logo.png`. git에서 그대로 꺼내 이름만 바꿨다.)

                          ⚠️ **새 PNG를 만들지 않았다.** caticons는 키마다 파일 한 장이라
                          그대로 쓰면 다크 모드에서 글씨가 안 보인다(로고는 검은 글씨).
                          헤더가 이미 라이트/다크 두 장을 겹쳐 두고 index.html의
                          `.logo-light/.logo-dark` CSS로 하나만 보여 준다 — **그 방식을 그대로 쓴다.**
                          ⚠️ 인라인 display를 주면 안 된다. 그 CSS보다 우선순위가 높아져
                             다크 모드에서 두 장이 겹쳐 보인다(헤더 주석과 같은 이유). */}
                      {/* 🏮 '테마' 칸도 이제 **다른 칸과 똑같이** caticons/all.png를 쓴다 (2026-08-01).
                          그전에는 이 칸만 기와지붕 엠블럼을 라이트·다크 두 장 겹쳐 두고 CSS로
                          갈아 끼웠다. 사용자가 테마용 그림(검은 판 위 금색 기와지붕)을 새로 주면서
                          그 특별 처리가 필요 없어졌다 — 한 장으로 두 테마 다 읽힌다. */}
                      {/* 아이콘 파일이 없으면 깨진 그림이 뜬다(2026-07-26 '3대 맛집'이 그랬다).
                          그럴 땐 이모지 글자로 갈아 끼워 최소한 뭔지는 알아보게 한다. */}
                      <img
                        src={img}
                        alt=""
                        style={{ width: "86%", height: "86%", objectFit: "contain" }}
                        onError={(e) => {
                          const box = e.target.parentNode;
                          e.target.style.display = "none";
                          if (box && !box.dataset.fallback) { box.dataset.fallback = "1"; box.append(c.emoji || "🗂️"); }
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 11.5, fontWeight: sel ? 800 : 500, color: sel ? COLORS.pink : COLORS.ink, whiteSpace: "nowrap", fontFamily: "'Noto Sans KR', sans-serif" }}>
                      {categoryLabel(key, lang)}
                    </span>
                  </button>
                );
  };
  const visibleCategoryRows = React.useMemo(() => {
    // 서버가 첫 장과 함께 "가게가 한 곳이라도 있는 탭" 목록을 준다(meta.categories).
    // 예전에는 전국 목록을 다 받아 브라우저가 계산했다 — 그 목록이 이제 없다.
    if (!meta || !meta.categories) return CATEGORY_ROWS; // 아직 안 왔으면 그대로 둔다
    const ok = new Set(meta.categories);
    // ⚠️ "all"·"everything"은 장르가 아니라 meta.categories 에 없다 — 빼 주지 않으면
    //    이 걸러내기에서 통째로 사라진다. 둘 다 **언제나 남긴다**(시작 지점이라서).
    return CATEGORY_ROWS.map((row) => row.filter((k) => k === "all" || k === "everything" || ok.has(k))).filter((row) => row.length > 0);
  }, [meta]);
  // 🪗 줄을 **성격으로 가른다** — 순서(index)가 아니라 첫 칸의 열쇠로 찾는다.
  //    빈 줄은 위에서 걸러 없어질 수 있어(가게가 한 곳도 없는 탭) 순서로 잡으면 어긋난다.
  const menuRow = React.useMemo(
    // ⚠️ **첫 칸이 아니라 '들어 있나'로 찾는다** (2026-09-13). 맨 앞에 '전체'가 생기면서
    //    r[0] === "krmeal" 이 더는 안 맞는다 — 그대로 뒀으면 메뉴 줄이 통째로 접힌 줄로
    //    넘어가 화면에서 사라졌을 자리다.
    () => visibleCategoryRows.find((r) => r.includes("krmeal")) || visibleCategoryRows[0] || [],
    [visibleCategoryRows]
  );
  const foldRows = React.useMemo(
    () => visibleCategoryRows.filter((r) => r !== menuRow),
    [visibleCategoryRows, menuRow]
  );
  // 접힌 줄 중 지금 펼친 것(없으면 null). 이름표 열쇠("all" · "recommend")를 담는다.
  const [openFold, setOpenFold] = useState(null);
  // 🔎 **접혀 있는데 그 안의 것이 골라져 있으면 펼쳐 준다.** 검색 주소로 바로 들어오거나
  //    위쪽 칩 줄에서 고른 경우다 — 안 펼치면 "뭘 보고 있는지"가 화면에서 사라진다.
  //    ⚠️ **'all'(전체)은 빼고 본다.** 'all'은 테마 줄의 첫 칸이면서 동시에 "필터 없음"이라,
  //       그냥 넣으면 첫 화면부터 테마가 늘 펼쳐져 있다(접은 뜻이 사라진다).
  useEffect(() => {
    if (category === "all") return;
    const row = foldRows.find((r) => r.includes(category));
    if (row) setOpenFold(row[0]);
  }, [category, foldRows]);
  // 🪗 **sticky 다이어트** (2026-08-03 사용자 승인, 쿠팡이츠 방식).
  //    아이콘 3줄은 sticky가 아니라 **로고·검색과 함께 자연스럽게 밀려 올라간다.**
  //    sticky에는 필터 줄만 남고, 실제로 위에 붙는 순간 글자 칩 한 줄이 나타난다.
  //    ⚠️ 처음엔 아이콘 줄 자체를 sticky 안에서 칩과 갈아 끼웠는데, 붙은 블록의 키가
  //       250px씩 출렁여 브라우저 **스크롤 앵커링과 되먹임**을 일으켜 위로 굴릴 때
  //       덜덜 떨렸다(사용자 제보). 키가 출렁이는 구조 자체를 없앤 것이 이 판이다.
  const scrollTubeRef = React.useRef(null);
  const stickyRef = React.useRef(null);
  const [catCollapsed, setCatCollapsed] = useState(false);
  const onTubeScroll = () => {
    const el = scrollTubeRef.current, st = stickyRef.current;
    if (!el || !st) return;
    const pin = st.offsetTop; // sticky가 붙기 시작하는 지점(아이콘 줄이 다 밀려난 곳)
    const y = el.scrollTop;
    // 나타날 때와 사라질 때 문턱을 벌려(42px) 경계에서 껌뻑이지 않게 한다
    setCatCollapsed((p) => (p ? y > pin - 44 : y >= pin - 2));
    // 📖 다음 장 자동 받기 (2026-08-03 사용자 지시 "더보기 없애고 자동으로") —
    //    바닥까지 600px 안으로 오면 미리 받아 둔다. 중복 호출은 loadMore가 막는다.
    if (restaurants !== null && !loadError && restaurants.length < total &&
        el.scrollHeight - y - el.clientHeight < 600) loadMore();
  };
  // 접힌 칩 줄에서 지금 고른 갈래가 보이게 가운데로 굴려 준다 (동네 칩과 같은 방식)
  useEffect(() => {
    if (!catCollapsed) return;
    const el = document.getElementById("cat-chip-" + category);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "center" });
  }, [catCollapsed, category]);
  // 갈래를 바꾸면 목록을 처음부터 — 단, sticky 지점까지만 올려 접힌 상태는 유지한다
  // (쿠팡이츠도 탭을 바꾸면 목록만 맨 위로 가고 접힌 줄은 그대로다)
  useEffect(() => {
    const el = scrollTubeRef.current, st = stickyRef.current;
    if (el && st && el.scrollTop > st.offsetTop) el.scrollTop = st.offsetTop;
  }, [category]);
  // 카테고리 타일 사진(쿠팡이츠 벤치마킹, 사용자 요청 2026-07-22):
  // 각 분류·테마에서 블로그 언급 1위 가게의 실제 사진을 타일 아이콘으로 쓴다.
  // 픽토그램(/img/…)뿐인 경우는 제외하고, 사진이 없으면 이모지로 폴백.
  // 서버가 첫 장과 함께 분류별 대표 사진을 준다(meta.tiles). 예전에는 전국 목록을 받아
  // 브라우저가 언급 1위를 골랐다 — 그 목록이 이제 없다.
  const categoryTileImage = (key) => (meta && meta.tiles ? meta.tiles[key] || null : null);
  // 📍 region 값은 세 가지 꼴을 가진다:
  //   · "all"                 — 전국 전체
  //   · "city:seoul"          — 시·도 전체        (사용자 요청 2026-07-22)
  //   · "dist:seoul|강동구"    — **구·군 전체**    (사용자 요청 2026-07-26)
  //   · 그 외 문자열           — 동네 하나 ("은행동")
  //
  // ⚠️ 구 이름만으로는 구분이 안 된다 — **'중구'는 서울·대전·인천·부산에 다 있다.**
  //    그래서 구 전체는 시·도 키를 반드시 앞에 붙여 "dist:daejeon|중구"로 적는다.
  //    구분자로 '|'를 쓴 이유: 동 이름에 안 쓰이는 글자라 이름과 충돌하지 않는다.
  const isCityRegion = typeof region === "string" && region.startsWith("city:");
  const cityRegionKey = isCityRegion ? region.slice(5) : null;
  const isDistrictRegion = typeof region === "string" && region.startsWith("dist:");
  const distCityKey = isDistrictRegion ? region.slice(5).split("|")[0] : null;
  const distName = isDistrictRegion ? region.slice(5).split("|")[1] : null;
  // 현재 선택된 동(또는 시·도·구)이 속한 시·도와, 그 시·도의 동 목록 (칩 줄에 표시)
  const currentCity = isCityRegion
    ? (REGION_TREE.find((c) => c.key === cityRegionKey) || REGION_TREE[0])
    : isDistrictRegion
      ? (REGION_TREE.find((c) => c.key === distCityKey) || REGION_TREE[0])
      : (REGION_TREE.find((c) => c.districts.some((d) => d.dongs.includes(region))) || REGION_TREE[0]);
  // 지금 고른 구·군 (구 전체 선택일 때만 값이 있다)
  const currentDistrict = isDistrictRegion
    ? (currentCity.districts.find((d) => d.name === distName) || null)
    : null;
  // 📍 **지금 보고 있는 구의 동네를 칩 줄 맨 앞으로** (2026-07-28, 서울 법정동 467개를 등록하며).
  //   왜 필요했나: 칩 줄은 그 시·도의 동네를 **통째로** 늘어놓는다. 의정부 13개·수원 56개일
  //   때는 괜찮았지만 서울은 **493개**라, 강동구 동네를 보려면 칩을 480칸 넘게 밀어야 한다.
  //   → 목록에서 빼지는 않는다(빼면 옆 구로 건너뛰는 길이 막힌다). **순서만** 바꾼다.
  //   ⚠️ 이건 감사가 못 잡는 종류다 — 문법도 규칙도 안 어기고 화면을 열어야만 보인다(8단계).
  const chipDistrict = currentDistrict
    || currentCity.districts.find((d) => d.dongs.includes(region))
    || null;
  const cityDongs = region === "all"
    ? []
    : chipDistrict
      ? [...chipDistrict.dongs,
         ...currentCity.districts.filter((d) => d !== chipDistrict).flatMap((d) => d.dongs)]
      : currentCity.districts.flatMap((d) => d.dongs);
  const cityDongSet = new Set(cityDongs);
  const distDongSet = new Set(currentDistrict ? currentDistrict.dongs : []);
  // 📖 **서버가 이미 걸러 정렬해 보낸 것**이다. 여기서 다시 손대지 않는다.
  //    (지역·분류·검색어·정렬·♡ 모두 요청에 실려 나갔다 — 위 fetchPage 참고)
  const list = allRestaurants;
  const isMockData = restaurants !== null && !liveInfo.blog && !liveInfo.youtube;

  return (
    <div className="app-frame mx-auto relative overflow-hidden flex flex-col" style={{ width: 390, height: 780, maxWidth: "100%", background: COLORS.paper, borderRadius: 40, boxShadow: "0 20px 60px rgba(23,23,26,0.25)", border: `1px solid ${COLORS.border}`, fontFamily: "'Noto Sans KR', sans-serif" }}>
      {/* 🪗 **접히는 헤더** (2026-08-02 사용자 지시 "쿠팡이츠처럼", 2026-08-03 구현).
          예전에는 헤더 전체가 shrink-0이라 절대 안 밀렸다. 이제 화면 전체가 스크롤 통
          하나이고, 그 안에서
            · 로고+검색      → 보통 흐름이라 **밀려 올라가 사라진다** (공간 확보)
            · 카테고리+필터+동네칩 → position:sticky top:0 이라 **위에 붙어 남는다**
              (카테고리 줄은 이 앱의 주 이동 수단이라 남긴다 — HANDOFF §다음 회차 몫)
          CSS만으로 된다(JS 스크롤 감시 없음). 상세·시트는 프레임에 absolute로 뜨는
          형제라 이 구조와 무관하다. */}
      {/* overflowAnchor none: sticky 안 내용이 나타나고 사라질 때 브라우저가 스크롤을
          멋대로 보정(앵커링)하지 않게 한다 — 이 보정이 되먹임 떨림의 공범이었다 */}
      <div ref={scrollTubeRef} onScroll={onTubeScroll} className="relative overflow-y-auto" style={{ flex: 1, minHeight: 0, background: COLORS.paper, overflowAnchor: "none" }}>
      <div style={{ padding: "20px 18px 0" }}>
        {/* ⚠️ 좁은 화면(320px)에서 버튼이 늘어나면 로고가 0px까지 눌려 사라진다.
            2026-07-26 ℹ️ 버튼을 넣다가 실제로 그렇게 됐다. 두 가지로 막는다:
              ① 로고는 절대 안 줄어들게 shrink-0
              ② 자리가 모자라면 버튼 줄이 아래로 내려가게 flexWrap */}
        <div className="flex items-center justify-between" style={{ marginBottom: 12, flexWrap: "wrap", rowGap: 8 }}>
          {/* 로고만 둔다 — 아래 설명 문구(t.tagline)는 사용자 요청으로 뺐고(2026-07-25),
              그 자리를 로고에 줘서 Kfood 글씨가 더 크게 보이도록 높이를 44 → 64로 키웠다. */}
          {/* marginRight를 10 → 6으로 줄였다: 360px 스페인어에서 딱 1px이 부족해
              헤더가 두 줄로 갈라졌다(가용 324px / 필요 325px). 2026-07-26 실측. */}
          <div className="flex items-center shrink-0" style={{ marginRight: 6 }}>
            {/* 🔤 로고 이미지 (사용자 제공 2026-07-31) — Poppins Bold 워드마크 + 단청 꽃무늬.
                o·o·d 세 글자의 속을 단청 꽃(주황·청록·파랑)으로 채운 것이라,
                가로로 긴 워드마크(3.45:1)를 **버튼 줄과 같은 높이(28px)로 눕혀 한 줄에 맞춘다**.
                (그 전 세리프 워드마크를 이 자리에서 갈아 끼웠다. 헤더 구조는 그대로다.)

                준비 과정 (scratch에서 sharp로 한 번만. scripts에는 안 넣었다):
                  · 위쪽 라벨("Poppins Bold · 200px…")을 잘라 내고 여백을 털어 853×247로
                  · 배경(#FEF9F8)과의 **색 거리를 알파로** 바꿔 누끼 — 계단이 안 생긴다.
                    가장자리 픽셀은 배경을 걷어 낸 본래 색으로 되돌렸다(언프리멀티플라이).
                  · 다크는 **글자만** --ink(#EDEDF0)로 뒤집고 **단청 원반은 원본 그대로** 둔다.
                    ⚠️ 원반까지 뒤집었더니 꽃잎 윤곽선이 크림이 되고 사이 틈이 검어져 무늬가
                       탁해졌다. 단청은 크림 바탕 위에 있을 때 제 모습이다 —
                       기존 기와지붕 엠블럼의 다크 버전도 같은 방식이다.

                ⚠️ 인라인 display를 주면 안 된다 — index.html의 테마 전환 CSS보다 우선순위가 높아
                   다크 모드에서 두 장이 겹쳐 보인다. 표시 여부는 CSS(.logo-light/.logo-dark)에 맡긴다. */}
            {/* 🔍 원본(853×247)을 브라우저가 28px로 9배 축소하면 단청 꽃잎이 뭉개진다.
                표시 크기에 맞춰 미리 축소·샤픈해 둔 1x/2x/3x를 srcset으로 준다 (2026-07-31).
                만드는 스크립트: 원본 logo*.png에서 sharp(lanczos3)로 생성 — 원본은 그대로 둔다. */}
            <img src="/logo-h28@1x.png" srcSet="/logo-h28@1x.png 1x, /logo-h28@2x.png 2x, /logo-h28@3x.png 3x" alt="Kfood" className="logo-light" style={{ height: 28, width: "auto" }} />
            <img src="/logo-dark-h28@1x.png" srcSet="/logo-dark-h28@1x.png 1x, /logo-dark-h28@2x.png 2x, /logo-dark-h28@3x.png 3x" alt="Kfood" className="logo-dark" style={{ height: 28, width: "auto" }} />
          </div>
          <div className="flex items-center" style={{ gap: 5, flexWrap: "wrap", justifyContent: "flex-end", marginLeft: "auto" }}>
            {/* ✈️ 공항 도착 가이드 — 갓 도착한 관광객이 바로 알아보도록 눈에 띄는 분홍 버튼.
                한 번도 안 눌러 봤으면 **맥박 파동만** 은은하게 준다(사용자 결정 — 말풍선은 뺐다).
                한 번 누르면 localStorage에 적혀 다시는 안 깜빡인다. */}
            <button
              onClick={openGuide}
              title={arrivalLabel(lang)}
              className={"flex items-center" + (arrivalSeen ? "" : " arrival-attn")}
              style={{ gap: 4, height: 28, borderRadius: 999, padding: "0 11px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.pink}`, color: COLORS.pink, fontSize: 11.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}
            >
              ✈️ {arrivalLabel(lang)}
            </button>
            {/* ℹ️ 이 앱 소개 — 등급을 어떻게 매기는지, 식당에게 돈을 안 받는다는 걸 알리는 곳.
                이 앱의 유일한 차별점이라 눈에 띄는 자리에 둔다 (2026-07-26). */}
            <button
              onClick={() => setAboutOpen(true)}
              title={aboutText(lang).title}
              className="flex items-center justify-center"
              style={{ width: 28, height: 28, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, fontSize: 13, padding: 0 }}
            >
              ℹ️
            </button>
            {/* 🔗 **앱 공유** (2026-09-20 사용자 요청: "왜 어플 공유링크가 없어").
                그동안 공유는 가게 상세 화면에만 있었다 — 앱을 통째로 알릴 길이 없었다.
                ⚠️ 이 줄은 320px 에서 로고를 0px 까지 눌러 없앤 전력이 있다(2026-07-26 ℹ️).
                   그래서 ℹ️·🌙 와 **똑같은 28×28** 로 맞추고, 넣은 뒤 320px 에서 실측했다.
                누르면 잠깐 ✓ 로 바뀐다 — 클립보드로 복사됐는지 눈으로 알 수 있어야 한다. */}
            <button
              onClick={shareApp}
              title={shareAppText(lang).label}
              aria-label={shareAppText(lang).label}
              className="flex items-center justify-center"
              style={{ width: 28, height: 28, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, fontSize: 13, padding: 0 }}
            >
              {appShareDone ? "✓" : "🔗"}
            </button>
            <button
              onClick={toggleTheme}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              className="flex items-center justify-center"
              style={{ width: 28, height: 28, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, fontSize: 13, padding: 0 }}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
            {/* 언어 선택: 작은 드롭다운은 휴대폰에서 조작이 어려워 큰 버튼 시트로 연다 */}
            <button
              onClick={() => setLangOpen(true)}
              title="Language / 언어"
              className="flex items-center"
              style={{ gap: 5, borderRadius: 999, padding: "5px 11px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontSize: 11.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}
            >
              {/* 'Language'라는 단어 대신 **지금 보고 있는 언어**를 보여준다 (2026-07-26).
                  ① 'Language'보다 짧아 헤더가 한 줄에 들어간다
                  ② 지금 어느 언어인지 알 수 있어 정보가 더 많다 (🌐 아이콘이 뜻은 전달한다) */}
              🌐 {(LANGS.find((l) => l.code === lang) || LANGS[1]).short} <span style={{ fontSize: 11.5, color: COLORS.gray }}>▼</span>
            </button>
          </div>
        </div>

        <div className="flex items-center" style={{ gap: 8, marginBottom: 12, background: COLORS.soft, borderRadius: 999, padding: "9px 14px", border: `1px solid ${COLORS.border}` }}>
          <span style={{ fontSize: 13, color: COLORS.gray }}>⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: COLORS.ink, fontSize: 12.5, fontFamily: "'Noto Sans KR', sans-serif" }}
          />
          {query && (
            <button onClick={() => setQuery("")} style={{ background: "transparent", border: "none", color: COLORS.gray, fontSize: 13 }}>✕</button>
          )}
        </div>

        {/* 음식/디저트/테마 분류 탭 — 검색 중에도 유지되어 결과를 함께 거른다.
            탭이 많아 가로로 스크롤된다. */}
        {/* 쿠팡이츠식 2줄 카테고리(사용자 요청 2026-07-22): 아이콘 위·이름 아래 타일.
            윗줄 = 분류(전체·음식·디저트·시장·비건), 아랫줄 = 테마(전통한식·전통차·루프탑·아이돌·촬영지).
            모든 카테고리가 스크롤 없이 한눈에 보여 이전 '전체▼ 격자 시트'는 더 이상 열지 않는다. */}
        {/* 📏 **한 화면에 4칸** (2026-08-01 사용자 지시: "아이콘 5에서 4로 줄이고 아이콘 키워줘").
            화면 390 - 좌우 여백 36 = 354px. 4칸이면 (354 - 사이 8×3) ÷ 4 ≈ 82px.
            아이콘 상자는 46 → 64로 키웠다 — 그림 원본이 192px이라 레티나 3배에 딱 맞는다.
            줄은 그대로 옆으로 스크롤한다(사용자 결정). 칸이 커진 만큼 덜 보일 뿐이다. */}
        {/* 쿠팡이츠 벤치마킹(사용자 요청): 작은 사진 + 아래 잔잔한 이름. 테두리 상자 없이
            사진만 살짝 둥글게 — 선택된 것만 가는 링과 빨간 글씨로 표시. 1줄=메뉴, 2줄=테마 */}
        {/* 🪗 **메뉴는 두 줄, 테마·추천은 한 줄로 접는다** (2026-09-11 사용자 제안:
            "이 부분이 너무 복잡해 보인다는데 / 메뉴를 두 줄로 보이게 하고 테마하고 추천을
            한 줄에 두고 누르면 펼쳐지게").
            그동안 아이콘 줄이 **세 줄**이라 화면을 열자마자 30개가 넘는 칸이 쏟아졌다.
            · 메뉴(30칸)는 옆으로 긴 한 줄이었다 → **두 줄로 접어** 같은 폭에 두 배를 담는다.
              줄 수는 늘지 않는다(한 줄이 두 줄이 되지만, 아래 두 줄이 한 줄로 줄어든다).
            · 테마·추천은 **이름표 두 개만** 남기고 접는다. 누른 것만 펼쳐진다.
            ⚠️ **줄에서 빼는 게 아니라 접는 것이다.** 빼면 그 장르 가게들이 화면에서 통째로
               사라진다 — 2026-07-26에 219곳이 그렇게 사라져 있던 걸 뒤늦게 찾았다. */}
        <div style={{ marginBottom: 4, display: "flex", flexDirection: "column", gap: 10 }}>
          {menuRow.length > 0 && (
            <ScrollRow
              rowClassName=""
              rowStyle={{ display: "grid", gridAutoFlow: "column", gridTemplateRows: "repeat(2, auto)", columnGap: 8, rowGap: 12 }}
            >
              {menuRow.map(catButton)}
            </ScrollRow>
          )}
          {foldRows.length > 0 && (
            <React.Fragment>
              <div className="flex" style={{ gap: 8 }}>
                {foldRows.map((row) => {
                  const key = row[0];
                  const open = openFold === key;
                  // 이 줄 안의 것을 고른 상태면 이름표도 켜진 색으로 — 접혀 있어도 지금 뭘 보고 있는지 보인다.
                  // ⚠️ 'all'은 "필터 없음"이라 켜진 것으로 치지 않는다 — 아무것도 안 골랐는데
                  //    테마만 빨갛게 켜져 보인다.
                  const on = category !== "all" && row.includes(category);
                  return (
                    <button
                      key={key}
                      onClick={() => setOpenFold(open ? null : key)}
                      aria-expanded={open}
                      className="flex items-center"
                      style={{ gap: 7, padding: "8px 13px", borderRadius: 999, cursor: "pointer",
                               background: on ? COLORS.soft : "transparent",
                               border: `1.5px solid ${on ? COLORS.pink : COLORS.border}` }}
                    >
                      {/* 바로 옆에 글자 이름표가 있다 — alt를 채우면 두 번 읽힌다. 비우는 게 맞다. */}
                      <img src={"/caticons/" + key + ".png"} alt="" style={{ width: 22, height: 22, objectFit: "contain" }} />
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: on ? COLORS.pink : COLORS.ink, whiteSpace: "nowrap", fontFamily: "'Noto Sans KR', sans-serif" }}>
                        {categoryLabel(key, lang)}
                      </span>
                      <span style={{ fontSize: 11, color: COLORS.gray, transform: open ? "rotate(90deg)" : "none", transition: "transform .15s" }}>›</span>
                    </button>
                  );
                })}
              </div>
              {foldRows.filter((row) => row[0] === openFold).map((row) => (
                <ScrollRow key={row[0]}>{row.map(catButton)}</ScrollRow>
              ))}
            </React.Fragment>
          )}
        </div>
      </div>

      {/* ⬇️ 여기부터가 sticky — 로고·검색·아이콘 3줄이 다 밀려 올라간 뒤에도 위에 붙는 부분.
          🪗 실제로 붙는 순간(스크롤이 offsetTop을 지남)에만 칩 줄이 나타난다.
          배경을 꼭 칠해야 한다(투명이면 목록이 뒤로 비쳐 보인다). zIndex는 카드보다
          위, 시트(30)·지역 시트(40)보다는 아래. */}
      <div ref={stickyRef} style={{ position: "sticky", top: 0, zIndex: 10, background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}`, padding: "10px 18px 14px" }}>
        {/* 🪗 접힌 칩 줄 — 아이콘 3줄이 화면 밖으로 나간 뒤의 빠른 갈래 전환용.
            ⚠️ 조건부 렌더로 툭 나타나게 했더니 헤더 키가 급변해 떨리는 느낌이 남았다
            (2026-08-03 사용자 제보 2차). 항상 렌더해 두고 max-height·투명도를
            0.25초로 굴려 스르륵 나타나게 한다. 숨었을 때는 visibility hidden이라
            탭 초점도 안 잡힌다. */}
        <div style={{ overflow: "hidden", maxHeight: catCollapsed ? 46 : 0, opacity: catCollapsed ? 1 : 0, visibility: catCollapsed ? "visible" : "hidden", transition: "max-height 0.25s ease, opacity 0.25s ease, visibility 0.25s" }}>
          <ScrollRow style={{ marginBottom: 10 }}>
            {[...new Set(visibleCategoryRows.flat())].map((key) => (
              <button
                key={key}
                id={"cat-chip-" + key}
                onClick={() => setCategory(key)}
                className="shrink-0"
                style={{ borderRadius: 999, padding: "6px 13px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", background: category === key ? COLORS.ink : "transparent", color: category === key ? COLORS.paper : COLORS.gray, border: `1px solid ${category === key ? COLORS.ink : COLORS.border}` }}
              >
                {key === "recommend" ? "⭐ " : ""}{categoryLabel(key, lang)}
              </button>
            ))}
          </ScrollRow>
        </div>

        {/* 지역 선택(📍+⟳)과 인기순 정렬을 한 줄로 정돈 — 왼쪽·오른쪽으로 나눠 배치해
            줄 수를 줄이고 위아래 리듬을 맞춘다(사용자 요청: 헤더 정돈). 좁은 언어에선 가로 스크롤. */}
        <ScrollRow gap={6} rowClassName="flex items-center">
          {!isSearching && (
            <React.Fragment>
              {/* 시·도 선택 버튼 — 언어 시트처럼 큰 버튼 시트가 열린다 */}
              <button
                onClick={() => { setRegionOpen(true); setRegionCity(null); setRegionDistrict(null); }}
                className="shrink-0 flex items-center"
                style={{ gap: 4, borderRadius: 999, padding: "6px 12px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: COLORS.pinkSoft, border: `1px solid ${COLORS.pink}`, color: COLORS.pink, whiteSpace: "nowrap" }}
              >
                {/* 📍 버튼은 **지금 실제로 보고 있는 범위**를 그대로 보여 준다.
                    · 전국       → "위치"
                    · 시·도 전체 → "대전"
                    · 구·군 전체 → "중구" (시·도 이름을 쓰면 '대전 전체'와 구별이 안 된다)
                    · 동네 하나  → "의정부동"
                    ⚠️ 예전에는 동네를 골라도 시·도 이름만 나왔다. 서울은 "서울"이라 그럭저럭
                       읽혔지만 **경기도는 "경기도"라고만 떠서 의정부인지 수원인지 알 수 없었다.**
                       2026-07-26 사용자가 "의정부 전체 / 의정부동 따로"를 짚으면서 같이 고쳤다. */}
                📍 {region === "all"
                      ? regionBtnLabel(lang)
                      : currentDistrict ? areaLabel(currentDistrict, lang)
                      : isCityRegion ? areaLabel(currentCity, lang)
                      : regionShortLabel(region, lang)} <span style={{ fontSize: 11.5 }}>▼</span>
              </button>
              {/* 내위치 버튼은 지역 기능이라 📍 바로 옆에 둔다 */}
              <button
                onClick={() => locate()}
                title={t.locateTitle}
                className="shrink-0 flex items-center justify-center"
                style={{ width: 30, height: 30, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontSize: 14 }}
              >
                <span style={{ display: "inline-block", animation: locating ? "spin 0.8s linear infinite" : "none" }}>⟳</span>
              </button>
            </React.Fragment>
          )}
          <div style={{ flex: 1, minWidth: 8 }} />
          {/* 🧳 내 일정(트래블 패스) — 찜한 곳으로 Day별 일정을 짠다 (2026-08-20) */}
          <button
            onClick={() => setTripOpen(true)}
            title="My Trip"
            className="shrink-0 flex items-center justify-center"
            style={{ width: 30, height: 30, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, fontSize: 14, padding: 0 }}
          >
            🧳
          </button>
          {/* ♥ 찜 모아보기 — 누르면 찜한 곳만 목록에 표시 (쿠팡이츠식) */}
          <button
            onClick={() => setFavOnly(!favOnly)}
            title="♥"
            className="shrink-0 flex items-center justify-center"
            style={{ width: 30, height: 30, borderRadius: 999, background: favOnly ? COLORS.pink : COLORS.soft, border: `1px solid ${favOnly ? COLORS.pink : COLORS.border}`, color: favOnly ? "#fff" : COLORS.pink, fontSize: 14, padding: 0 }}
          >
            {favOnly ? "♥" : "♡"}
          </button>
          {/* '인기순' 라벨은 한 줄 폭을 아끼려고 생략 — 알약 이름(블로그순·유튜브순)만으로 의미 전달 */}
          {SORT_OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => setSortBy(o.key)}
              className="shrink-0 flex items-center"
              style={{
                gap: 4, borderRadius: 999, padding: "6px 11px", fontSize: 11.5, fontWeight: 700,
                fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap",
                background: sortBy === o.key ? o.brand : COLORS.soft,
                color: sortBy === o.key ? "#fff" : COLORS.gray,
                border: `1px solid ${sortBy === o.key ? o.brand : COLORS.border}`,
              }}
            >
              {/* 미선택 상태에서도 아이콘은 상징색을 유지해 어느 서비스인지 바로 보이게 */}
              <span style={{ fontSize: 11.5, color: sortBy === o.key ? "#fff" : o.brand }}>{o.emoji}</span>
              {sortText(o.key, lang)}
            </button>
          ))}
          {/* ⓘ 언급 수(블로그·유튜브) 설명 — 정렬 기준 옆에 두어 맥락이 맞음 */}
          <button
            onClick={() => setMentionInfo(true)}
            title="?"
            className="shrink-0 flex items-center justify-center"
            style={{ width: 30, height: 30, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontSize: 13, fontWeight: 700, padding: 0 }}
          >
            ⓘ
          </button>
        </ScrollRow>

        {/* 지역을 고른 경우에만 동네 칩 줄이 따로 나타난다 — 한 줄 전체를 써서 칩이 넉넉히 보임 */}
        {!isSearching && region !== "all" && (
          <ScrollRow style={{ marginTop: 10 }}>
            <button id="region-chip-all" onClick={() => pickRegion("all")} className="shrink-0" style={{ borderRadius: 999, padding: "6px 14px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: "transparent", color: COLORS.gray, border: `1px solid ${COLORS.border}` }}>
              🌏 {allRegionLabel(lang)}
            </button>
            {cityDongs.map((rg) => (
              <button key={rg} id={"region-chip-" + rg} onClick={() => pickRegion(rg)} className="shrink-0" style={{ borderRadius: 999, padding: "6px 14px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: region === rg ? COLORS.ink : "transparent", color: region === rg ? COLORS.paper : COLORS.gray, border: `1px solid ${region === rg ? COLORS.ink : COLORS.border}` }}>
                {regionShortLabel(rg, lang)}{locatedRegion === rg ? t.myLocationSuffix : ""}
              </button>
            ))}
          </ScrollRow>
        )}
      </div>
      {/* 목록 — 이제 자체 스크롤이 아니라 위 스크롤 통에 담긴 보통 흐름이다 */}
      <div className="relative" style={{ padding: "16px 16px 0", background: COLORS.paper }}>
        {isMockData && (
          <p style={{ fontSize: 11.5, color: COLORS.pink, background: COLORS.pinkSoft, borderRadius: 10, padding: "7px 12px", marginBottom: 12, fontFamily: "'Noto Sans KR', sans-serif" }}>
            {t.mockNotice}
          </p>
        )}
        {loadError ? (
          <div style={{ textAlign: "center", marginTop: 60 }}>
            <p style={{ fontSize: 13, color: COLORS.gray, marginBottom: 14, lineHeight: 1.6 }}>{t.loadError}</p>
            <button onClick={loadRestaurants} style={{ borderRadius: 999, padding: "8px 20px", background: COLORS.pink, color: "#fff", border: "none", fontSize: 13, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.retry}</button>
          </div>
        ) : restaurants === null ? (
          // 💀 스피너 대신 카드 뼈대 — 레이아웃이 미리 잡혀 로딩이 짧게 느껴진다 (2026-08-03)
          <SkeletonList />
        ) : (
          <React.Fragment>
            {isSearching && (
              <p style={{ fontSize: 11.5, color: COLORS.gray, marginBottom: 10, fontFamily: "'Noto Sans KR', sans-serif" }}>
                {t.searchResultPrefix}{trimmed}{t.searchResultSuffix}{(total || list.length).toLocaleString()}{t.searchResultUnit}
              </p>
            )}
            {/* 치킨 탭 상단 브랜드 줄(사용자 요청 2026-07-22): K-치킨은 세계적 브랜드라
                유명 체인을 먼저 보여주고, 누르면 특징+가까운 매장 안내 시트가 열린다 */}
            {category === "chicken" && !isSearching && (
              <div style={{ marginBottom: 14 }}>
                <p style={{ fontSize: 12.5, fontWeight: 800, color: COLORS.ink, margin: "2px 0 8px", fontFamily: "'Noto Sans KR', sans-serif" }}>
                  {CHICKEN_BRAND_SECTION[lang] || CHICKEN_BRAND_SECTION.en}
                </p>
                <div className="flex" style={{ gap: 10, overflowX: "auto", WebkitOverflowScrolling: "touch", paddingBottom: 2 }}>
                  {CHICKEN_BRANDS.map((b) => (
                    <button
                      key={b.key}
                      onClick={() => setBrandSheet(b)}
                      className="shrink-0 flex flex-col items-center"
                      style={{ minWidth: 56, gap: 4, background: "transparent", border: "none", padding: 0 }}
                    >
                      <div className="flex items-center justify-center" style={{ width: 50, height: 50, borderRadius: 14, background: b.bg, boxShadow: "0 2px 6px rgba(0,0,0,0.18)" }}>
                        <span style={{ color: b.fg, fontWeight: 900, fontSize: b.mark.length > 3 ? 11 : 13, letterSpacing: 0.2, fontFamily: "'Noto Sans KR', sans-serif" }}>{b.mark}</span>
                      </div>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: COLORS.ink, whiteSpace: "nowrap", fontFamily: "'Noto Sans KR', sans-serif" }}>
                        {lang === "ko" ? b.ko : b.en}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* 등급 범례 — 색 테두리가 무슨 뜻인지 한 줄로 (가로 스크롤, 12개 언어) */}
            {!isSearching && list.length > 0 && (
              <ScrollRow gap={6} rowClassName="flex items-center" style={{ marginBottom: 12 }} rowStyle={{ paddingBottom: 2 }}>
                {/* 칩을 누르면 ⓘ 시트가 열려 등급 산정 기준을 보여준다 (2026-08-21) */}
                {["gold", "red", "green", "black"].map((g) => (
                  <button key={g} onClick={() => setMentionInfo(true)} className="shrink-0 flex items-center" style={{ gap: 5, borderRadius: 999, padding: "4px 10px", fontSize: 11.5, fontWeight: 700, background: COLORS.soft, color: COLORS.ink, border: "none", fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap" }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: GRADE_COLORS[g], display: "inline-block" }} />
                    {gradeLabel(g, lang)}
                  </button>
                ))}
              </ScrollRow>
            )}
            {/* 🚶 K-Street 연결 배너 — 서울 구를 보고 있을 때만 (2026-09-09, 사용자 지시:
                "우린 많고 저긴 적으니 주변 플레이스연결... 내위치 구로 연결"). 검색 중이거나
                구 단위가 아니면 안 보인다 — 어느 구인지 모르면 어디로 보낼지도 모른다. */}
            {!isSearching && isDistrictRegion && distCityKey === "seoul" && currentDistrict && (
              <a
                href={`https://korea-street.com/seoul/${currentDistrict.nameEn.toLowerCase()}/`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between"
                style={{ marginBottom: 12, padding: "11px 14px", borderRadius: 14, background: COLORS.soft, border: `1px solid ${COLORS.border}`, textDecoration: "none" }}
              >
                <span className="flex items-center" style={{ gap: 7, fontSize: 12.5, fontWeight: 600, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>
                  <span aria-hidden="true">🚶</span>{streetBannerLabel(lang)}
                </span>
                <span style={{ color: COLORS.gray, fontSize: 13 }}>›</span>
              </a>
            )}
            {list.length === 0 ? (
              <p style={{ textAlign: "center", marginTop: 40, fontSize: 13, color: COLORS.gray, padding: "0 20px", lineHeight: 1.6 }}>
                {favOnly ? favEmptyLabel(lang) : isSearching ? t.noResults : t.noRegionData}
              </p>
            ) : (
              <React.Fragment>
                {/* 🧱 **가게 카드 2열** (2026-08-01 사용자 결정 "2번적용". 배달앱 화면을 참고했지만
                    똑같이 베끼지는 않았다 — 별점·배달비·쿠폰·순위 배지는 안 가져왔다).
                    한 화면에 2곳 보이던 것이 4곳 보인다.
                    · 🧱 **사진이 있느냐로 가른다** (2026-08-18 사용자 지시. 전에는 등급으로 갈랐다):
                      사진 있음 → 사진 카드(반 칸) · 사진 없음 → 컴팩트 카드(반 칸, 두 줄).
                      사진 없는 새 매장이 카카오 발굴로 대량 유입되면서, 빈 사진 자리가
                      화면을 차지하는 것보다 작게 촘촘히 놓는 쪽을 사용자가 골랐다.
                    · alignItems를 start로 둔다. stretch면 짧은 카드가 옆 카드 키에 맞춰 늘어나
                      아래가 텅 빈다. */}
                <div className="card-grid" style={{ marginBottom: 12 }}>
                  {list.map((r) => r.image
                    ? <RestaurantCard key={r.id} r={r} onOpen={openDetail} showRegion={isSearching || region === "all" || isCityRegion || isDistrictRegion} lang={lang} fav={favorites.includes(r.id)} onToggleFav={toggleFavorite} narrow onExplain={() => setMentionInfo(true)} />
                    : <CompactCard key={r.id} r={r} onOpen={openDetail} showRegion={isSearching || region === "all" || isCityRegion || isDistrictRegion} lang={lang} />)}
                </div>
                {/* 📖 다음 장은 스크롤이 바닥 근처에 오면 **자동으로** 받는다 (2026-08-03
                    사용자 지시 — "더 보기" 단추 없앰). 남은 게 있으면 받는 동안 작은 ⟳만.
                    누르면 즉시 받아지는 예비 단추 역할도 겸한다(스크롤 이벤트가 씹힐 때 대비). */}
                {list.length < total && (
                  <button onClick={loadMore} style={{ width: "100%", padding: "12px 0 18px", background: "transparent", border: "none", textAlign: "center" }}>
                    <span style={{ display: "inline-block", fontSize: 17, color: COLORS.gray, animation: loadingMore ? "spin 0.8s linear infinite" : "none", opacity: loadingMore ? 1 : 0.45 }}>⟳</span>
                  </button>
                )}
              </React.Fragment>
            )}
          </React.Fragment>
        )}
      </div>
      </div>
      {selected && <DetailScreen r={selected} onBack={() => setSelected(null)} lang={lang} fav={favorites.includes(selected.id)} onToggleFav={toggleFavorite} onShowMentionInfo={() => setMentionInfo(true)} />}
      {tripOpen && <TripScreen lang={lang} onClose={() => setTripOpen(false)} favorites={favorites} />}
      {guideOpen && <ArrivalGuideScreen lang={lang} onClose={() => setGuideOpen(false)} />}
      {aboutOpen && <AboutScreen lang={lang} onClose={() => setAboutOpen(false)} />}
      {regionOpen && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setRegionOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute overflow-y-auto"
            style={{ left: 0, right: 0, bottom: 0, maxHeight: "72%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 14 }} />
            {!regionCity ? (
              <React.Fragment>
                {/* 1단계: 시·도 선택. 데이터 없는 곳은 흐리게 + "준비 중" */}
                <p style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink, margin: "0 0 12px", fontFamily: "'Noto Sans KR', sans-serif" }}>📍 Region · 지역</p>
                {/* 전국 전체 — 기본값이자 지역 필터 해제 버튼 */}
                <button
                  onClick={() => { pickRegion("all"); setRegionOpen(false); }}
                  style={{
                    width: "100%", marginBottom: 8, padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 800,
                    textAlign: "center", fontFamily: "'Noto Sans KR', sans-serif",
                    background: region === "all" ? COLORS.pink : COLORS.soft,
                    color: region === "all" ? "#fff" : COLORS.ink,
                    border: `1px solid ${region === "all" ? COLORS.pink : COLORS.border}`,
                  }}
                >
                  🌏 {allRegionLabel(lang)}
                </button>
                <div className="sheet-grid" style={{ paddingBottom: 8 }}>
                  {REGION_TREE.map((c) => {
                    const ready = c.districts.length > 0;
                    return (
                      <button
                        key={c.key}
                        onClick={ready ? () => setRegionCity(c.key) : undefined}
                        style={{
                          padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                          fontFamily: "'Noto Sans KR', sans-serif",
                          background: COLORS.soft, color: ready ? COLORS.ink : COLORS.gray,
                          border: `1px solid ${COLORS.border}`,
                          opacity: ready ? 1 : 0.55, cursor: ready ? "pointer" : "default",
                        }}
                      >
                        {areaLabel(c, lang)}
                        {!ready && (
                          <span style={{ display: "block", fontSize: 11.5, fontWeight: 400, color: COLORS.gray, marginTop: 2 }}>{COMING_SOON[lang] || COMING_SOON.en}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </React.Fragment>
            ) : (
              (() => {
                const city = REGION_TREE.find((c) => c.key === regionCity) || REGION_TREE[0];
                const district = regionDistrict ? city.districts.find((d) => d.name === regionDistrict) : null;
                const closeWith = (rg) => { pickRegion(rg); setRegionOpen(false); setRegionCity(null); setRegionDistrict(null); };
                // 3단계: 고른 시·군·구의 동네만 보여준다
                if (district) {
                  return (
                    <React.Fragment>
                      <button onClick={() => setRegionDistrict(null)} className="flex items-center" style={{ gap: 6, marginBottom: 12, fontWeight: 800, fontSize: 15, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>
                        <span style={{ fontSize: 17 }}>‹</span> 📍 {areaLabel(district, lang)}
                      </button>
                      {/* 구·군 전체 선택 — "중구 전체"처럼 동까지 안 들어가고 통째로 보기 (사용자 요청 2026-07-26).
                          시·도 단계의 "대전 전체"와 똑같은 자리·똑같은 모양으로 둔다 —
                          단계마다 생김새가 다르면 같은 기능인 줄 모른다. */}
                      <button
                        onClick={() => closeWith("dist:" + city.key + "|" + district.name)}
                        style={{
                          width: "100%", marginBottom: 12, padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 800,
                          textAlign: "center", fontFamily: "'Noto Sans KR', sans-serif",
                          background: region === "dist:" + city.key + "|" + district.name ? COLORS.pink : COLORS.soft,
                          color: region === "dist:" + city.key + "|" + district.name ? "#fff" : COLORS.ink,
                          border: `1px solid ${region === "dist:" + city.key + "|" + district.name ? COLORS.pink : COLORS.border}`,
                        }}
                      >
                        🌏 {districtAllLabel(district, lang)}
                      </button>
                      <div className="sheet-grid" style={{ paddingBottom: 8 }}>
                        {district.dongs.map((dong) => (
                          <button
                            key={dong}
                            onClick={() => closeWith(dong)}
                            style={{
                              padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                              fontFamily: "'Noto Sans KR', sans-serif",
                              background: region === dong ? COLORS.pink : COLORS.soft,
                              color: region === dong ? "#fff" : COLORS.ink,
                              border: `1px solid ${region === dong ? COLORS.pink : COLORS.border}`,
                            }}
                          >
                            {regionShortLabel(dong, lang)}
                          </button>
                        ))}
                      </div>
                    </React.Fragment>
                  );
                }
                // 2단계: 시·군·구 선택. 지금 고른 동네가 속한 시·군·구는 색으로 표시한다.
                return (
                  <React.Fragment>
                    <button onClick={() => setRegionCity(null)} className="flex items-center" style={{ gap: 6, marginBottom: 12, fontWeight: 800, fontSize: 15, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>
                      <span style={{ fontSize: 17 }}>‹</span> 📍 {areaLabel(city, lang)}
                    </button>
                    {/* 시·도 전체 선택 — 동까지 안 들어가고 "서울 전체"처럼 통째로 보기 (사용자 요청) */}
                    <button
                      onClick={() => closeWith("city:" + city.key)}
                      style={{
                        width: "100%", marginBottom: 12, padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 800,
                        textAlign: "center", fontFamily: "'Noto Sans KR', sans-serif",
                        background: region === "city:" + city.key ? COLORS.pink : COLORS.soft,
                        color: region === "city:" + city.key ? "#fff" : COLORS.ink,
                        border: `1px solid ${region === "city:" + city.key ? COLORS.pink : COLORS.border}`,
                      }}
                    >
                      🌏 {cityAllLabel(city, lang)}
                    </button>
                    <div className="sheet-grid" style={{ paddingBottom: 8 }}>
                      {city.districts.map((d) => {
                        const here = d.dongs.includes(region);
                        return (
                          <button
                            key={d.name}
                            onClick={() => setRegionDistrict(d.name)}
                            style={{
                              padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                              fontFamily: "'Noto Sans KR', sans-serif",
                              background: here ? COLORS.pink : COLORS.soft,
                              color: here ? "#fff" : COLORS.ink,
                              border: `1px solid ${here ? COLORS.pink : COLORS.border}`,
                            }}
                          >
                            {areaLabel(d, lang)}
                          </button>
                        );
                      })}
                    </div>
                  </React.Fragment>
                );
              })()
            )}
          </div>
        </div>
      )}
      {catOpen && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setCatOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute overflow-y-auto"
            style={{ left: 0, right: 0, bottom: 0, maxHeight: "72%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 14 }} />
            <p style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink, margin: "0 0 12px", fontFamily: "'Noto Sans KR', sans-serif" }}>🗂️ Category · 카테고리</p>
            {/* 큰 이모지 타일 격자 — 글을 몰라도 그림으로 무슨 카테고리인지 알 수 있다 */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, paddingBottom: 8 }}>
              {CATEGORIES.map((c) => {
                // 🏯 '전체'는 장르가 아니라 **필터 해제**다 — 아이콘 줄(catButton)과 **같은 잣대**를 쓴다.
                //    여기만 c.key 를 그대로 넘기면 category 가 "everything" 이 돼 목록이 텅 빈다.
                //    (잣대가 둘이면 반쪽 적용이 생긴다 — 이 저장소가 여러 번 데인 자리다.)
                const target = c.key === "everything" ? "all" : c.key;
                const active = category === target;
                return (
                  <button
                    key={c.key}
                    onClick={() => { setCategory(target); setCatOpen(false); }}
                    className="flex flex-col items-center justify-center"
                    style={{
                      padding: "16px 6px", borderRadius: 16, gap: 7, fontFamily: "'Noto Sans KR', sans-serif",
                      background: active ? COLORS.pink : COLORS.soft,
                      color: active ? "#fff" : COLORS.ink,
                      border: `1px solid ${active ? COLORS.pink : COLORS.border}`,
                    }}
                  >
                    <span style={{ fontSize: 27, lineHeight: 1 }}>{c.emoji || "🗂️"}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 700, textAlign: "center", lineHeight: 1.25 }}>{categoryLabel(c.key, lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* 치킨 브랜드 시트: 특징 한 줄 + 가까운 매장 찾기(네이버 우선, 구글 보조) */}
      {brandSheet && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setBrandSheet(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute"
            style={{ left: 0, right: 0, bottom: 0, background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: "20px 20px 26px" }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 14 }} />
            <div className="flex items-center" style={{ gap: 12, marginBottom: 10 }}>
              <div className="flex items-center justify-center shrink-0" style={{ width: 54, height: 54, borderRadius: 15, background: brandSheet.bg }}>
                <span style={{ color: brandSheet.fg, fontWeight: 900, fontSize: brandSheet.mark.length > 3 ? 12 : 14, fontFamily: "'Noto Sans KR', sans-serif" }}>{brandSheet.mark}</span>
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 800, fontSize: 16, color: COLORS.ink, margin: 0, fontFamily: "'Noto Sans KR', sans-serif" }}>
                  {lang === "ko" ? brandSheet.ko : brandSheet.en}
                </p>
                {lang !== "ko" && <p style={{ fontSize: 11.5, color: COLORS.gray, margin: "2px 0 0" }}>{brandSheet.ko}</p>}
              </div>
            </div>
            <p style={{ fontSize: 12.5, color: COLORS.ink, lineHeight: 1.65, margin: "0 0 14px", fontFamily: "'Noto Sans KR', sans-serif" }}>
              {(CHICKEN_BRAND_DESCS[lang] || CHICKEN_BRAND_DESCS.en)[brandSheet.key]}
            </p>
            <p style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.gray, margin: "0 0 8px", fontFamily: "'Noto Sans KR', sans-serif" }}>
              📍 {CHICKEN_NEARBY[lang] || CHICKEN_NEARBY.en}
            </p>
            <div className="flex" style={{ gap: 8 }}>
              <a
                href={"https://map.naver.com/p/search/" + encodeURIComponent(brandSheet.q)}
                target="_blank" rel="noreferrer"
                className="flex-1 flex items-center justify-center"
                style={{ gap: 6, borderRadius: 12, padding: "12px 8px", background: "#03C75A", color: "#fff", fontSize: 12.5, fontWeight: 800, textDecoration: "none", fontFamily: "'Noto Sans KR', sans-serif" }}
              >
                N Naver Map
              </a>
              <a
                href={"https://www.google.com/maps/search/" + encodeURIComponent(brandSheet.qEn)}
                target="_blank" rel="noreferrer"
                className="flex-1 flex items-center justify-center"
                style={{ gap: 6, borderRadius: 12, padding: "12px 8px", background: "#4285F4", color: "#fff", fontSize: 12.5, fontWeight: 800, textDecoration: "none", fontFamily: "'Noto Sans KR', sans-serif" }}
              >
                G Google Maps
              </a>
            </div>
          </div>
        </div>
      )}
      {/* 언급 수 설명 시트 (ⓘ) — 블로그·유튜브 기준을 12개 언어로 안내 */}
      {mentionInfo && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setMentionInfo(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute overflow-y-auto"
            style={{ left: 0, right: 0, bottom: 0, maxHeight: "82%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: "20px 20px 28px" }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 16 }} />
            <p style={{ fontWeight: 800, fontSize: 16, color: COLORS.ink, margin: "0 0 8px", fontFamily: "'Noto Sans KR', sans-serif" }}>ⓘ {mentionInfoText(lang).title}</p>
            <p style={{ fontSize: 12.5, color: COLORS.gray, lineHeight: 1.65, margin: "0 0 16px", fontFamily: "'Noto Sans KR', sans-serif" }}>{mentionInfoText(lang).intro}</p>
            <div style={{ borderRadius: 14, padding: "13px 15px", background: COLORS.soft, marginBottom: 10 }}>
              <p style={{ fontWeight: 800, fontSize: 13, color: "#03C75A", margin: "0 0 5px", fontFamily: "'Noto Sans KR', sans-serif" }}>✎ {sortText("blog", lang)}</p>
              <p style={{ fontSize: 12.5, color: COLORS.ink, lineHeight: 1.6, margin: 0, fontFamily: "'Noto Sans KR', sans-serif" }}>{mentionInfoText(lang).blog}</p>
            </div>
            <div style={{ borderRadius: 14, padding: "13px 15px", background: COLORS.soft, marginBottom: 14 }}>
              <p style={{ fontWeight: 800, fontSize: 13, color: "#FF0000", margin: "0 0 5px", fontFamily: "'Noto Sans KR', sans-serif" }}>▶ {sortText("youtube", lang)}</p>
              <p style={{ fontSize: 12.5, color: COLORS.ink, lineHeight: 1.6, margin: 0, fontFamily: "'Noto Sans KR', sans-serif" }}>{mentionInfoText(lang).youtube}</p>
            </div>
            <div className="flex" style={{ gap: 8, borderRadius: 14, padding: "12px 14px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
              <span style={{ fontSize: 13, flexShrink: 0 }}>💡</span>
              <p style={{ fontSize: 11.5, color: COLORS.ink, lineHeight: 1.6, margin: 0, fontFamily: "'Noto Sans KR', sans-serif" }}>{mentionInfoText(lang).note}</p>
            </div>
            {/* 🏅 등급 산정 기준 공개 (2026-08-21 홍보 조언 반영 — 기준을 밝혀야 등급이 신뢰가 된다) */}
            <p style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink, margin: "0 0 10px", fontFamily: "'Noto Sans KR', sans-serif" }}>🏅 {gradeInfoText(lang).title}</p>
            {["gold", "red", "green", "black"].map((g) => (
              <div key={g} style={{ borderRadius: 14, padding: "11px 14px", background: COLORS.soft, marginBottom: 8 }}>
                <p className="flex items-center" style={{ gap: 6, fontWeight: 800, fontSize: 12.5, margin: "0 0 4px", fontFamily: "'Noto Sans KR', sans-serif", color: g === "black" ? COLORS.ink : GRADE_COLORS[g] }}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, background: GRADE_COLORS[g], display: "inline-block", flexShrink: 0 }} />
                  {gradeLabel(g, lang)}
                </p>
                <p style={{ fontSize: 12, color: COLORS.ink, lineHeight: 1.55, margin: 0, fontFamily: "'Noto Sans KR', sans-serif" }}>{gradeInfoText(lang)[g]}</p>
              </div>
            ))}
            <div className="flex" style={{ gap: 8, borderRadius: 14, padding: "12px 14px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}`, marginTop: 12 }}>
              <span style={{ fontSize: 13, flexShrink: 0 }}>🚫</span>
              <p style={{ fontSize: 11.5, color: COLORS.ink, lineHeight: 1.6, margin: 0, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{gradeInfoText(lang).promise}</p>
            </div>
          </div>
        </div>
      )}
      {langOpen && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setLangOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute overflow-y-auto"
            style={{ left: 0, right: 0, bottom: 0, maxHeight: "72%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 14 }} />
            <p style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink, margin: "0 0 12px", fontFamily: "'Noto Sans KR', sans-serif" }}>🌐 Language · 언어</p>
            <div className="sheet-grid" style={{ paddingBottom: 8 }}>
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => { setLang(l.code); setLangOpen(false); }}
                  style={{
                    padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                    fontFamily: "'Noto Sans KR', sans-serif",
                    background: lang === l.code ? COLORS.pink : COLORS.soft,
                    color: lang === l.code ? "#fff" : COLORS.ink,
                    border: `1px solid ${lang === l.code ? COLORS.pink : COLORS.border}`,
                  }}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
