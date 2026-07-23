const { useEffect, useState } = React;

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
  의정부: { lat: 37.7381, lng: 127.0337 },
  수원: { lat: 37.2636, lng: 127.0286 },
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
  거창: { lat: 35.6867, lng: 127.9095 },
  나성동: { lat: 36.4972, lng: 127.2617 },
  용현동: { lat: 37.4522, lng: 126.6508 },
  숭의동: { lat: 37.4646, lng: 126.6505 },
  소래포구: { lat: 37.4004, lng: 126.7387 },
  백령도: { lat: 37.9660, lng: 124.6320 },
  남대문: { lat: 37.5592, lng: 126.9776 },
  한남동: { lat: 37.5360, lng: 127.0010 },
};

function nearestRegion(lat, lng) {
  let best = REGIONS[0];
  let bestDist = Infinity;
  REGIONS.forEach((rg) => {
    const c = REGION_COORDS[rg];
    const d = Math.pow(c.lat - lat, 2) + Math.pow(c.lng - lng, 2);
    if (d < bestDist) { bestDist = d; best = rg; }
  });
  return best;
}

// 지역 이름 다국어 표기 (일본어·중국어는 한자 표기가 더 익숙함)
const REGION_LABELS = {
  en: { 성수동: "Seongsu-dong", 연남동: "Yeonnam-dong", 을지로: "Euljiro", 망원동: "Mangwon-dong",
    명동: "Myeong-dong", 종로: "Jongno", 강남: "Gangnam", 해운대: "Haeundae", 남천동: "Namcheon-dong",
    남산동: "Namsan-dong", 은행동: "Eunhaeng-dong", 송정동: "Songjeong-dong", 신포동: "Sinpo-dong",
    전주: "Jeonju", 속초: "Sokcho", 제주시: "Jeju",
    영등포: "Yeongdeungpo", 여의도: "Yeouido", 양평동: "Yangpyeong-dong", 의정부: "Uijeongbu", 수원: "Suwon",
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
    삼선동: "Samseon-dong", 구의동: "Guui-dong", 필동: "Pil-dong",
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
        보광동: "Bogwang-dong", 신사동: "Sinsa-dong", 원서동: "Wonseo-dong", 장성: "Jangseong",
    삼산동: "Samsan-dong", 장생포: "Jangsaengpo", 일산동: "Ilsan-dong", 의령: "Uiryeong", 함양: "Hamyang", 산청: "Sancheong", 합천: "Hapcheon", "고성(경남)": "Goseong (Gyeongnam)", 거창: "Geochang", 나성동: "Naseong-dong", 용현동: "Yonghyeon-dong", 숭의동: "Sungui-dong", 소래포구: "Soraepogu", 백령도: "Baengnyeongdo",
    개항로: "Gaehang-ro", 영종도: "Yeongjongdo", 부평: "Bupyeong", 주안: "Juan", 옥련동: "Ongnyeon-dong",
    화평동: "Hwapyeong-dong", 강화: "Ganghwa", 교동도: "Gyodongdo", 계양: "Gyeyang", 달동: "Dal-dong",
    전하동: "Jeonha-dong", 주전: "Jujeon", 포천: "Pocheon", 평택: "Pyeongtaek", 곤지암: "Gonjiam",
    동두천: "Dongducheon", 여주: "Yeoju", 이천: "Icheon", 가평: "Gapyeong", 성남: "Seongnam",
    안양: "Anyang", 부천: "Bucheon", 고양: "Goyang", 제천: "Jecheon", 옥천: "Okcheon",
    진천: "Jincheon", 영동: "Yeongdong", 괴산: "Goesan", 보은: "Boeun", 아산: "Asan",
    당진: "Dangjin", 홍성: "Hongseong", 청양: "Cheongyang", 태안: "Taean", 부여: "Buyeo",
    예산: "Yesan", 협재: "Hyeopjae", 함덕: "Hamdeok", 구좌: "Gujwa", 서귀포: "Seogwipo",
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
    영등포: "永登浦", 여의도: "汝矣島", 양평동: "楊坪洞", 의정부: "議政府", 수원: "水原",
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
    삼선동: "三仙洞", 구의동: "九宜洞", 필동: "筆洞",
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
        보광동: "普光洞", 신사동: "新沙洞", 원서동: "苑西洞", 장성: "長城",
    삼산동: "三山洞", 장생포: "長生浦", 일산동: "日山洞", 의령: "宜寧", 함양: "咸陽", 산청: "山清", 합천: "陝川", "고성(경남)": "固城", 거창: "居昌", 나성동: "羅城洞", 용현동: "龍現洞", 숭의동: "崇義洞", 소래포구: "蘇萊浦口", 백령도: "白翎島",
    개항로: "開港路", 영종도: "永宗島", 부평: "富平", 주안: "朱安", 옥련동: "玉蓮洞",
    화평동: "花平洞", 강화: "江華", 교동도: "喬桐島", 계양: "桂陽", 달동: "達洞",
    전하동: "田下洞", 주전: "朱田", 포천: "抱川", 평택: "平沢", 곤지암: "昆池岩",
    동두천: "東豆川", 여주: "驪州", 이천: "利川", 가평: "加平", 성남: "城南",
    안양: "安養", 부천: "富川", 고양: "高陽", 제천: "堤川", 옥천: "沃川",
    진천: "鎮川", 영동: "永同", 괴산: "槐山", 보은: "報恩", 아산: "牙山",
    당진: "唐津", 홍성: "洪城", 청양: "青陽", 태안: "泰安", 부여: "扶余",
    예산: "礼山", 협재: "挟才", 함덕: "咸徳", 구좌: "旧左", 서귀포: "西帰浦",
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
    영등포: "永登浦", 여의도: "汝矣岛", 양평동: "杨坪洞", 의정부: "议政府", 수원: "水原",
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
    삼선동: "三仙洞", 구의동: "九宜洞", 필동: "笔洞",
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
        보광동: "普光洞", 신사동: "新沙洞", 원서동: "苑西洞", 장성: "长城",
    삼산동: "三山洞", 장생포: "长生浦", 일산동: "日山洞", 의령: "宜宁", 함양: "咸阳", 산청: "山清", 합천: "陕川", "고성(경남)": "固城", 거창: "居昌", 나성동: "罗城洞", 용현동: "龙现洞", 숭의동: "崇义洞", 소래포구: "苏莱浦口", 백령도: "白翎岛",
    개항로: "开港路", 영종도: "永宗岛", 부평: "富平", 주안: "朱安", 옥련동: "玉莲洞",
    화평동: "花平洞", 강화: "江华", 교동도: "乔桐岛", 계양: "桂阳", 달동: "达洞",
    전하동: "田下洞", 주전: "朱田", 포천: "抱川", 평택: "平泽", 곤지암: "昆池岩",
    동두천: "东豆川", 여주: "骊州", 이천: "利川", 가평: "加平", 성남: "城南",
    안양: "安养", 부천: "富川", 고양: "高阳", 제천: "堤川", 옥천: "沃川",
    진천: "镇川", 영동: "永同", 괴산: "槐山", 보은: "报恩", 아산: "牙山",
    당진: "唐津", 홍성: "洪城", 청양: "青阳", 태안: "泰安", 부여: "扶余",
    예산: "礼山", 협재: "挟才", 함덕: "咸德", 구좌: "旧左", 서귀포: "西归浦",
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
    영등포: "永登浦", 여의도: "汝矣島", 양평동: "楊坪洞", 의정부: "議政府", 수원: "水原",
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
    삼선동: "三仙洞", 구의동: "九宜洞", 필동: "筆洞",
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
        보광동: "普光洞", 신사동: "新沙洞", 원서동: "苑西洞", 장성: "長城",
    삼산동: "三山洞", 장생포: "長生浦", 일산동: "日山洞", 의령: "宜寧", 함양: "咸陽", 산청: "山清", 합천: "陝川", "고성(경남)": "固城", 거창: "居昌", 나성동: "羅城洞", 용현동: "龍現洞", 숭의동: "崇義洞", 소래포구: "蘇萊浦口", 백령도: "白翎島",
    개항로: "開港路", 영종도: "永宗島", 부평: "富平", 주안: "朱安", 옥련동: "玉蓮洞",
    화평동: "花平洞", 강화: "江華", 교동도: "喬桐島", 계양: "桂陽", 달동: "達洞",
    전하동: "田下洞", 주전: "朱田", 포천: "抱川", 평택: "平澤", 곤지암: "昆池岩",
    동두천: "東豆川", 여주: "驪州", 이천: "利川", 가평: "加平", 성남: "城南",
    안양: "安養", 부천: "富川", 고양: "高陽", 제천: "堤川", 옥천: "沃川",
    진천: "鎮川", 영동: "永同", 괴산: "槐山", 보은: "報恩", 아산: "牙山",
    당진: "唐津", 홍성: "洪城", 청양: "青陽", 태안: "泰安", 부여: "扶餘",
    예산: "禮山", 협재: "挾才", 함덕: "咸德", 구좌: "舊左", 서귀포: "西歸浦",
    중문: "中文", 표선: "表善", 남원읍: "南原邑", 산방산: "山房山", 모슬포: "摹瑟浦", 용강동: "龍江洞", 후포항: "後浦港", 판교: "板橋",
    강진: "康津", 장흥: "長興", 함평: "咸平", 무안: "務安", 법성포: "法聖浦",
    구례: "求礼", 곡성: "谷城", 독천: "犢川", 진도: "珍島", 과역: "過駅", 완도: "莞島",
    음성: "陰城", 증평: "曽坪", 성안길: "城内通り", 수안보: "水安堡", 금산: "錦山",
    서천: "舒川", 장항: "長項", 해미: "海美", 간월도: "看月島", 병영: "兵営",
    무거동: "無去洞", 남창: "南倉", 남목: "南牧", 성안동: "城安洞",
    남영동: "南営洞", 방배동: "方背洞",
    논현동: "論峴洞", 성산동: "城山洞", 서초동: "瑞草洞", 현풍: "玄風" },
};
function regionLabel(rg, lang) {
  if (lang === "ko") return rg;
  return (REGION_LABELS[lang] && REGION_LABELS[lang][rg]) || REGION_LABELS.en[rg] || rg;
}

// "전국 전체" 표기 (기본 지역값 "all") — 12개 언어
const ALL_REGION_LABELS = {
  ko: "전국 전체", en: "All Korea", ja: "全国", zh: "全国", zhTW: "全國",
  es: "Toda Corea", fr: "Toute la Corée", de: "Ganz Korea",
  vi: "Toàn quốc", th: "ทั่วประเทศ", ru: "Вся Корея", id: "Seluruh Korea",
};
function allRegionLabel(lang) { return ALL_REGION_LABELS[lang] || ALL_REGION_LABELS.en; }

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

// 블로그 글 한 줄 링크 (VideoChip과 같은 행 스타일, 네이버 초록 ✎ 아이콘)
function BlogChip({ source }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer"
      className="flex items-center w-full" style={{ gap: 10, borderRadius: 16, padding: "10px 12px", background: COLORS.paper, border: `1px solid ${COLORS.border}`, textDecoration: "none" }}>
      <span className="shrink-0" style={{ color: "#03C75A", fontSize: 13 }}>✎</span>
      <span style={{ minWidth: 0, flex: 1, fontSize: 12, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{source.title}</span>
      <span className="shrink-0" style={{ fontSize: 10, color: COLORS.gray }}>↗</span>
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
    blog: "네이버·다음 블로그 글 개수예요. 협찬·체험단 글이 섞이므로 '일반'과 '협찬 추정'으로 나눠 보여줘요. 협찬 추정은 글 제목·요약에서 '협찬·제공받아' 같은 표시를 찾아 추정한 값이라 정확하진 않고, 계속 정교해집니다. 순위 정렬은 '일반' 수 기준이라 광고로 순위가 부풀지 않아요.",
    youtube: "유튜브에서 그 가게 이름으로 검색했을 때 나오는 관련 영상의 대략적인 전체 개수예요. (정치인·대통령이 나온 영상은 목록에서 제외돼요.)",
    note: "정확한 개수가 아닌 대략치라 순위 비교용으로만 참고하세요. 광고에 흔들리지 않는 가장 믿을 지표는 우리가 직접 교차검증한 🔴🟢⚫ 등급입니다. 새로 추가된 동네 식당은 아직 집계 전이라 0으로 보일 수 있어요." },
  en: { title: "What are mention counts?", intro: "A rough reference for how much each place is talked about online. Not our own rating — these are approximate counts reported by search services.",
    blog: "The number of Naver/Daum blog posts. Since sponsored posts are mixed in, we split it into 'Organic' and 'Est. sponsored'. The sponsored estimate comes from ad-disclosure keywords in post titles/snippets, so it's approximate and keeps improving. Ranking uses the Organic count so ads don't inflate it.",
    youtube: "The approximate total number of related videos that appear when the place name is searched on YouTube. (Videos featuring politicians are excluded from the list.)",
    note: "These are approximations, not exact counts — use them only for rough ranking. The most ad-proof signal is our own cross-verified 🔴🟢⚫ grade. Newly added local spots may show 0 before they're tallied." },
  ja: { title: "言及数とは?", intro: "各店がオンラインでどれだけ話題になっているかの参考指標です。当アプリの評価ではなく、検索サービスが示すおおよその件数です。",
    blog: "NAVER・Daumのブログで店名を検索したときに出るブログ記事のおおよその総件数です。",
    youtube: "YouTubeで店名を検索したときに出る関連動画のおおよその総数です。(政治家が映る動画はリストから除外されます。)",
    note: "正確な件数ではなく概算なので、順位の目安としてご参照ください。新規追加した店は集計前で0と表示される場合があります。" },
  zh: { title: "提及数是什么?", intro: "反映每家店在网上被讨论程度的参考指标。这不是我们的评分,而是搜索服务提供的大致数量。",
    blog: "在Naver和Daum博客搜索该店名时出现的博客文章的大致总数。",
    youtube: "在YouTube搜索该店名时出现的相关视频的大致总数。(含政治人物的视频会从列表中排除。)",
    note: "这是大致数量而非精确值,仅供排名参考。新增的社区小店在统计前可能显示为0。" },
  zhTW: { title: "提及數是什麼?", intro: "反映每家店在網路上被討論程度的參考指標。這不是我們的評分,而是搜尋服務提供的大致數量。",
    blog: "在Naver和Daum部落格搜尋該店名時出現的部落格文章的大致總數。",
    youtube: "在YouTube搜尋該店名時出現的相關影片的大致總數。(含政治人物的影片會從清單中排除。)",
    note: "這是大致數量而非精確值,僅供排名參考。新增的社區小店在統計前可能顯示為0。" },
  es: { title: "¿Qué son las menciones?", intro: "Una referencia aproximada de cuánto se habla de cada lugar en internet. No es nuestra valoración: son cifras aproximadas de los buscadores.",
    blog: "El número total aproximado de publicaciones de blog que aparecen al buscar el nombre del local en los blogs de Naver y Daum.",
    youtube: "El número total aproximado de vídeos relacionados que aparecen al buscar el nombre en YouTube. (Se excluyen de la lista los vídeos con políticos.)",
    note: "Son aproximaciones, no cifras exactas; úsalas solo como referencia de ranking. Los sitios recién añadidos pueden mostrar 0." },
  fr: { title: "Que sont les mentions ?", intro: "Un repère approximatif de la popularité en ligne de chaque adresse. Ce n'est pas notre note : ce sont des chiffres approximatifs des moteurs de recherche.",
    blog: "Le nombre total approximatif d'articles de blog qui apparaissent en cherchant le nom du lieu sur les blogs Naver et Daum.",
    youtube: "Le nombre total approximatif de vidéos liées qui apparaissent en cherchant le nom sur YouTube. (Les vidéos avec des politiciens sont exclues de la liste.)",
    note: "Ce sont des approximations, pas des chiffres exacts ; à utiliser comme repère de classement. Les nouvelles adresses peuvent afficher 0." },
  de: { title: "Was sind Erwähnungen?", intro: "Ein grober Anhaltspunkt, wie viel online über einen Ort gesprochen wird. Keine eigene Bewertung – es sind ungefähre Zahlen der Suchdienste.",
    blog: "Die ungefähre Gesamtzahl der Blogbeiträge, die bei der Suche nach dem Namen in Naver- und Daum-Blogs erscheinen.",
    youtube: "Die ungefähre Gesamtzahl verwandter Videos, die bei der Suche nach dem Namen auf YouTube erscheinen. (Videos mit Politikern werden aus der Liste ausgeschlossen.)",
    note: "Es sind Näherungswerte, keine exakten Zahlen – nur zur groben Einordnung. Neu hinzugefügte Orte können 0 anzeigen." },
  vi: { title: "Lượt nhắc là gì?", intro: "Chỉ số tham khảo về mức độ được nói đến của mỗi quán trên mạng. Không phải điểm của chúng tôi mà là số lượng ước tính từ dịch vụ tìm kiếm.",
    blog: "Tổng số bài blog ước tính hiện ra khi tìm tên quán trên blog Naver và Daum.",
    youtube: "Tổng số video liên quan ước tính hiện ra khi tìm tên quán trên YouTube. (Video có chính trị gia bị loại khỏi danh sách.)",
    note: "Đây là số ước tính, không chính xác tuyệt đối — chỉ dùng để so sánh thứ hạng. Quán mới thêm có thể hiển thị 0." },
  th: { title: "จำนวนการกล่าวถึงคืออะไร?", intro: "ตัวชี้วัดคร่าว ๆ ว่าร้านนั้นถูกพูดถึงบนออนไลน์มากแค่ไหน ไม่ใช่คะแนนของเรา แต่เป็นจำนวนโดยประมาณจากบริการค้นหา",
    blog: "จำนวนโพสต์บล็อกโดยประมาณที่ปรากฏเมื่อค้นชื่อร้านบนบล็อก Naver และ Daum",
    youtube: "จำนวนวิดีโอที่เกี่ยวข้องโดยประมาณที่ปรากฏเมื่อค้นชื่อร้านบน YouTube (วิดีโอที่มีนักการเมืองจะถูกคัดออกจากรายการ)",
    note: "เป็นค่าประมาณ ไม่ใช่ตัวเลขที่แม่นยำ ใช้เพื่อเทียบอันดับเท่านั้น ร้านที่เพิ่งเพิ่มอาจแสดง 0" },
  ru: { title: "Что такое упоминания?", intro: "Примерный ориентир того, насколько о заведении говорят в сети. Это не наша оценка, а приблизительные числа от поисковых сервисов.",
    blog: "Примерное общее число блог-постов, которые появляются при поиске названия в блогах Naver и Daum.",
    youtube: "Примерное общее число связанных видео при поиске названия на YouTube. (Видео с политиками исключаются из списка.)",
    note: "Это приблизительные, а не точные числа — используйте только для сравнения рейтинга. Новые места могут показывать 0." },
  id: { title: "Apa itu jumlah sebutan?", intro: "Acuan kasar seberapa banyak setiap tempat dibicarakan online. Bukan penilaian kami, melainkan perkiraan jumlah dari layanan pencarian.",
    blog: "Perkiraan total postingan blog yang muncul saat nama tempat dicari di blog Naver dan Daum.",
    youtube: "Perkiraan total video terkait yang muncul saat nama tempat dicari di YouTube. (Video berisi politisi dikecualikan dari daftar.)",
    note: "Ini perkiraan, bukan angka pasti — gunakan hanya untuk perbandingan peringkat. Tempat yang baru ditambahkan mungkin menampilkan 0." },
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
  const organic = r.blogOrganic != null ? r.blogOrganic : r.blogCount;
  const sponsored = r.blogSponsored;
  const L = blogSplitLabel(lang);
  return (
    <span className="inline-flex items-center" style={{ gap: 5, flexWrap: "wrap" }}>
      <span style={{ borderRadius: 999, padding: "2px 8px", fontSize: 10, fontWeight: 700, background: "rgba(3,199,90,0.12)", color: "#03836A", fontFamily: "'Noto Sans KR', sans-serif" }}>
        ✎ {L.organic} {fmtCount(organic)}
      </span>
      {sponsored != null && sponsored > 0 && (
        <span style={{ borderRadius: 999, padding: "2px 8px", fontSize: 10, fontWeight: 700, background: COLORS.soft, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>
          {L.sponsored} ~{fmtCount(sponsored)}
        </span>
      )}
    </span>
  );
}

// 다국어 필드 선택: nameJa/nameZh처럼 언어별 필드가 있으면 쓰고, 없으면 영어→한국어 순으로 대체
function loc(obj, field, lang) {
  if (!obj) return "";
  if (lang === "ko") return obj[field];
  const suffix = lang === "ja" ? "Ja" : lang === "zh" || lang === "zhTW" ? "Zh" : "En";
  return obj[field + suffix] || obj[field + "En"] || obj[field];
}

// 처음 열 때 휴대폰/브라우저의 언어를 자동 감지 (직접 바꾼 언어는 기억)
function detectLang() {
  try {
    const saved = localStorage.getItem("kfood-lang");
    if (saved && STRINGS[saved]) return saved;
  } catch (e) {}
  const nav = (navigator.language || "en").toLowerCase();
  if (nav.startsWith("ko")) return "ko";
  if (nav.startsWith("ja")) return "ja";
  if (nav.startsWith("zh"))
    return nav.includes("tw") || nav.includes("hant") || nav.includes("hk") ? "zhTW" : "zh";
  const two = nav.slice(0, 2);
  if (STRINGS[two]) return two;
  return "en";
}

// 전국 지역 트리: 시·도 → 구 → 동 (언어 시트와 같은 큰 버튼 시트로 고른다).
// districts가 비어 있는 시·도는 아직 맛집 데이터가 없어 "준비 중"으로 표시되고,
// 나중에 해당 지역 식당을 seed에 추가하고 여기 dongs에 동 이름만 넣으면 자동으로 열린다.
const REGION_TREE = [
  { key: "seoul", name: "서울", nameEn: "Seoul", nameJa: "ソウル", nameZh: "首尔", nameZhTW: "首爾",
    districts: [
      { name: "성동구", nameEn: "Seongdong-gu", nameJa: "城東区", nameZh: "城东区", nameZhTW: "城東區", dongs: ["성수동"] },
      { name: "마포구", nameEn: "Mapo-gu", nameJa: "麻浦区", nameZh: "麻浦区", nameZhTW: "麻浦區", dongs: ["연남동", "망원동", "홍대", "공덕", "성산동", "용강동"] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["을지로", "명동", "남대문", "남산", "신당동", "장충동", "오장동", "다동", "필동"] },
      { name: "종로구", nameEn: "Jongno-gu", nameJa: "鍾路区", nameZh: "钟路区", nameZhTW: "鍾路區", dongs: ["종로", "통인동", "삼청동", "원서동", "동대문", "독립문"] },
      { name: "동대문구", nameEn: "Dongdaemun-gu", nameJa: "東大門区", nameZh: "东大门区", nameZhTW: "東大門區", dongs: ["제기동", "용두동"] },
      { name: "강남구", nameEn: "Gangnam-gu", nameJa: "江南区", nameZh: "江南区", nameZhTW: "江南區", dongs: ["강남", "청담", "압구정", "논현동", "신사동"] },
      { name: "용산구", nameEn: "Yongsan-gu", nameJa: "龍山区", nameZh: "龙山区", nameZhTW: "龍山區", dongs: ["이태원", "한남동", "서울역", "삼각지", "남영동", "용문동", "보광동"] },
      { name: "송파구", nameEn: "Songpa-gu", nameJa: "松坡区", nameZh: "松坡区", nameZhTW: "松坡區", dongs: ["잠실"] },
      { name: "영등포구", nameEn: "Yeongdeungpo-gu", nameJa: "永登浦区", nameZh: "永登浦区", nameZhTW: "永登浦區", dongs: ["영등포", "여의도", "양평동"] },
      { name: "서대문구", nameEn: "Seodaemun-gu", nameJa: "西大門区", nameZh: "西大门区", nameZhTW: "西大門區", dongs: ["신촌", "연희동"] },
      { name: "성북구", nameEn: "Seongbuk-gu", nameJa: "城北区", nameZh: "城北区", nameZhTW: "城北區", dongs: ["성북동", "삼선동"] },
      { name: "광진구", nameEn: "Gwangjin-gu", nameJa: "広津区", nameZh: "广津区", nameZhTW: "廣津區", dongs: ["구의동"] },
      { name: "서초구", nameEn: "Seocho-gu", nameJa: "瑞草区", nameZh: "瑞草区", nameZhTW: "瑞草區", dongs: ["서초동", "방배동"] },
      { name: "중랑구", nameEn: "Jungnang-gu", nameJa: "中浪区", nameZh: "中浪区", nameZhTW: "中浪區", dongs: ["면목동"] },
      { name: "강북구", nameEn: "Gangbuk-gu", nameJa: "江北区", nameZh: "江北区", nameZhTW: "江北區", dongs: ["수유동"] },
      { name: "도봉구", nameEn: "Dobong-gu", nameJa: "道峰区", nameZh: "道峰区", nameZhTW: "道峰區", dongs: ["창동"] },
      { name: "노원구", nameEn: "Nowon-gu", nameJa: "蘆原区", nameZh: "芦原区", nameZhTW: "蘆原區", dongs: ["상계동"] },
      { name: "은평구", nameEn: "Eunpyeong-gu", nameJa: "恩平区", nameZh: "恩平区", nameZhTW: "恩平區", dongs: ["연신내"] },
      { name: "양천구", nameEn: "Yangcheon-gu", nameJa: "陽川区", nameZh: "阳川区", nameZhTW: "陽川區", dongs: ["목동"] },
      { name: "강서구", nameEn: "Gangseo-gu", nameJa: "江西区", nameZh: "江西区", nameZhTW: "江西區", dongs: ["화곡동"] },
      { name: "구로구", nameEn: "Guro-gu", nameJa: "九老区", nameZh: "九老区", nameZhTW: "九老區", dongs: ["구로동"] },
      { name: "금천구", nameEn: "Geumcheon-gu", nameJa: "衿川区", nameZh: "衿川区", nameZhTW: "衿川區", dongs: ["가산동"] },
      { name: "동작구", nameEn: "Dongjak-gu", nameJa: "銅雀区", nameZh: "铜雀区", nameZhTW: "銅雀區", dongs: ["노량진"] },
      { name: "관악구", nameEn: "Gwanak-gu", nameJa: "冠岳区", nameZh: "冠岳区", nameZhTW: "冠岳區", dongs: ["신림동"] },
      { name: "강동구", nameEn: "Gangdong-gu", nameJa: "江東区", nameZh: "江东区", nameZhTW: "江東區", dongs: ["천호동"] },
    ] },
  { key: "busan", name: "부산", nameEn: "Busan", nameJa: "釜山", nameZh: "釜山",
    districts: [
      { name: "해운대구", nameEn: "Haeundae-gu", nameJa: "海雲台区", nameZh: "海云台区", nameZhTW: "海雲台區", dongs: ["해운대", "반송동"] },
      { name: "수영구", nameEn: "Suyeong-gu", nameJa: "水営区", nameZh: "水营区", nameZhTW: "水營區", dongs: ["남천동", "광안", "민락동"] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["남포동", "중앙동"] },
      { name: "영도구", nameEn: "Yeongdo-gu", nameJa: "影島区", nameZh: "影岛区", nameZhTW: "影島區", dongs: ["영도"] },
      { name: "부산진구", nameEn: "Busanjin-gu", nameJa: "釜山鎮区", nameZh: "釜山镇区", nameZhTW: "釜山鎮區", dongs: ["개금동", "부전동", "전포동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["범일동", "초량동"] },
      { name: "금정구", nameEn: "Geumjeong-gu", nameJa: "金井区", nameZh: "金井区", nameZhTW: "金井區", dongs: ["서동"] },
      { name: "동래구", nameEn: "Dongnae-gu", nameJa: "東莱区", nameZh: "东莱区", nameZhTW: "東萊區", dongs: ["동래", "온천동"] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["대연동", "우암동"] },
      { name: "사상구", nameEn: "Sasang-gu", nameJa: "沙上区", nameZh: "沙上区", nameZhTW: "沙上區", dongs: ["주례동", "괘법동"] },
      { name: "사하구", nameEn: "Saha-gu", nameJa: "沙下区", nameZh: "沙下区", nameZhTW: "沙下區", dongs: ["괴정동", "장림동", "다대포"] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: ["동대신동"] },
      { name: "연제구", nameEn: "Yeonje-gu", nameJa: "蓮堤区", nameZh: "莲堤区", nameZhTW: "蓮堤區", dongs: ["연산동"] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: ["구포"] },
      { name: "기장군", nameEn: "Gijang-gun", nameJa: "機張郡", nameZh: "机张郡", nameZhTW: "機張郡", dongs: ["기장", "시랑리"] },
      { name: "강서구", nameEn: "Gangseo-gu", nameJa: "江西区", nameZh: "江西区", nameZhTW: "江西區", dongs: ["명지동"] },
    ] },
  { key: "incheon", name: "인천", nameEn: "Incheon", nameJa: "仁川", nameZh: "仁川",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["신포동", "차이나타운", "개항로", "영종도"] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: ["청라동"] },
      { name: "남동구", nameEn: "Namdong-gu", nameJa: "南洞区", nameZh: "南洞区", nameZhTW: "南洞區", dongs: ["구월동", "소래포구"] },
      { name: "부평구", nameEn: "Bupyeong-gu", nameJa: "富平区", nameZh: "富平区", nameZhTW: "富平區", dongs: ["부평"] },
      { name: "미추홀구", nameEn: "Michuhol-gu", nameJa: "彌鄒忽区", nameZh: "弥邹忽区", nameZhTW: "彌鄒忽區", dongs: ["주안", "용현동", "숭의동"] },
      { name: "연수구", nameEn: "Yeonsu-gu", nameJa: "延壽区", nameZh: "延寿区", nameZhTW: "延壽區", dongs: ["옥련동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["화평동"] },
      { name: "강화군", nameEn: "Ganghwa-gun", nameJa: "江華郡", nameZh: "江华郡", nameZhTW: "江華郡", dongs: ["강화", "교동도", "후포항"] },
      { name: "계양구", nameEn: "Gyeyang-gu", nameJa: "桂陽区", nameZh: "桂阳区", nameZhTW: "桂陽區", dongs: ["계양"] },
      { name: "옹진군", nameEn: "Ongjin-gun", nameJa: "甕津郡", nameZh: "瓮津郡", nameZhTW: "甕津郡", dongs: ["백령도"] },
    ] },
  { key: "daegu", name: "대구", nameEn: "Daegu", nameJa: "大邱", nameZh: "大邱",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["남산동", "동성로", "동인동", "반월당", "달성공원"] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["안지랑", "대명동", "이천동"] },
      { name: "수성구", nameEn: "Suseong-gu", nameJa: "壽城区", nameZh: "寿城区", nameZhTW: "壽城區", dongs: ["황금동", "범어동", "신매동", "수성못", "만촌동"] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: ["칠성시장", "침산동", "대현동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["팔공산", "신암동"] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: ["내당동"] },
      { name: "달성군", nameEn: "Dalseong-gun", nameJa: "達城郡", nameZh: "达城郡", nameZhTW: "達城郡", dongs: ["하빈", "다사", "현풍"] },
      { name: "달서구", nameEn: "Dalseo-gu", nameJa: "達西区", nameZh: "达西区", nameZhTW: "達西區", dongs: ["상인동", "용산동"] },
    ] },
  { key: "daejeon", name: "대전", nameEn: "Daejeon", nameJa: "大田", nameZh: "大田",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["은행동", "선화동", "태평동", "대흥동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["삼성동", "정동", "가양동", "판암동", "중동"] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: ["둔산동"] },
      { name: "유성구", nameEn: "Yuseong-gu", nameJa: "儒城区", nameZh: "儒城区", nameZhTW: "儒城區", dongs: ["장대동", "신성동", "봉산동"] },
      { name: "대덕구", nameEn: "Daedeok-gu", nameJa: "大徳区", nameZh: "大德区", nameZhTW: "大德區", dongs: ["신탄진", "중리동"] },
    ] },
  { key: "gwangju", name: "광주", nameEn: "Gwangju", nameJa: "光州", nameZh: "光州",
    districts: [
      { name: "광산구", nameEn: "Gwangsan-gu", nameJa: "光山区", nameZh: "光山区", nameZhTW: "光山區", dongs: ["송정동", "평동", "첨단동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["충장로", "대인시장", "동명동", "운림동", "지산동"] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["양림동", "봉선동"] },
      { name: "서구", nameEn: "Seo-gu", nameJa: "西区", nameZh: "西区", nameZhTW: "西區", dongs: ["상무"] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: ["신안동", "유동", "말바우시장"] },
    ] },
  { key: "ulsan", name: "울산", nameEn: "Ulsan", nameJa: "蔚山", nameZh: "蔚山",
    districts: [
      { name: "울주군", nameEn: "Ulju-gun", nameJa: "蔚州郡", nameZh: "蔚州郡", nameZhTW: "蔚州郡", dongs: ["언양", "봉계", "간절곶", "남창"] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["신정동", "달동", "무거동", "삼산동", "장생포"] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["태화동", "성남동", "병영", "성안동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["전하동", "주전", "남목", "일산동"] },
      { name: "북구", nameEn: "Buk-gu", nameJa: "北区", nameZh: "北区", nameZhTW: "北區", dongs: ["정자동"] },
    ] },
  { key: "sejong", name: "세종", nameEn: "Sejong", nameJa: "世宗", nameZh: "世宗",
    districts: [
      { name: "세종시", nameEn: "Sejong-si", nameJa: "世宗市", nameZh: "世宗市", nameZhTW: "世宗市", dongs: ["세종", "고운동", "나성동", "조치원", "부강", "금남면", "연동면", "연서면", "전의면"] },
    ] },
  { key: "gyeonggi", name: "경기도", nameEn: "Gyeonggi-do", nameJa: "京畿道", nameZh: "京畿道",
    districts: [
      { name: "의정부시", nameEn: "Uijeongbu-si", nameJa: "議政府市", nameZh: "议政府市", nameZhTW: "議政府市", dongs: ["의정부"] },
      { name: "수원시", nameEn: "Suwon-si", nameJa: "水原市", nameZh: "水原市", nameZhTW: "水原市", dongs: ["수원"] },
      { name: "안성시", nameEn: "Anseong-si", nameJa: "安城市", nameZh: "安城市", nameZhTW: "安城市", dongs: ["안성"] },
      { name: "용인시", nameEn: "Yongin-si", nameJa: "龍仁市", nameZh: "龙仁市", nameZhTW: "龍仁市", dongs: ["고기동"] },
      { name: "포천시", nameEn: "Pocheon-si", nameJa: "抱川市", nameZh: "抱川市", nameZhTW: "抱川市", dongs: ["포천"] },
      { name: "평택시", nameEn: "Pyeongtaek-si", nameJa: "平沢市", nameZh: "平泽市", nameZhTW: "平澤市", dongs: ["평택"] },
      { name: "광주시", nameEn: "Gwangju-si", nameJa: "広州市", nameZh: "广州市", nameZhTW: "廣州市", dongs: ["곤지암"] },
      { name: "동두천시", nameEn: "Dongducheon-si", nameJa: "東豆川市", nameZh: "东豆川市", nameZhTW: "東豆川市", dongs: ["동두천"] },
      { name: "여주시", nameEn: "Yeoju-si", nameJa: "驪州市", nameZh: "骊州市", nameZhTW: "驪州市", dongs: ["여주"] },
      { name: "이천시", nameEn: "Icheon-si", nameJa: "利川市", nameZh: "利川市", nameZhTW: "利川市", dongs: ["이천"] },
      { name: "가평군", nameEn: "Gapyeong-gun", nameJa: "加平郡", nameZh: "加平郡", nameZhTW: "加平郡", dongs: ["가평"] },
      { name: "성남시", nameEn: "Seongnam-si", nameJa: "城南市", nameZh: "城南市", nameZhTW: "城南市", dongs: ["성남", "야탑", "판교"] },
      { name: "안양시", nameEn: "Anyang-si", nameJa: "安養市", nameZh: "安养市", nameZhTW: "安養市", dongs: ["안양"] },
      { name: "부천시", nameEn: "Bucheon-si", nameJa: "富川市", nameZh: "富川市", nameZhTW: "富川市", dongs: ["부천"] },
      { name: "고양시", nameEn: "Goyang-si", nameJa: "高陽市", nameZh: "高阳市", nameZhTW: "高陽市", dongs: ["고양"] },
    ] },
  { key: "gangwon", name: "강원도", nameEn: "Gangwon-do", nameJa: "江原道", nameZh: "江原道",
    districts: [
      { name: "춘천시", nameEn: "Chuncheon-si", nameJa: "春川市", nameZh: "春川市", nameZhTW: "春川市", dongs: ["춘천"] },
      { name: "원주시", nameEn: "Wonju-si", nameJa: "原州市", nameZh: "原州市", nameZhTW: "原州市", dongs: ["원주"] },
      { name: "속초시", nameEn: "Sokcho-si", nameJa: "束草市", nameZh: "束草市", nameZhTW: "束草市", dongs: ["속초"] },
      { name: "강릉시", nameEn: "Gangneung-si", nameJa: "江陵市", nameZh: "江陵市", nameZhTW: "江陵市", dongs: ["강릉"] },
      { name: "양양군", nameEn: "Yangyang-gun", nameJa: "襄陽郡", nameZh: "襄阳郡", nameZhTW: "襄陽郡", dongs: ["양양"] },
      { name: "고성군", nameEn: "Goseong-gun", nameJa: "高城郡", nameZh: "高城郡", nameZhTW: "高城郡", dongs: ["고성"] },
      { name: "정선군", nameEn: "Jeongseon-gun", nameJa: "旌善郡", nameZh: "旌善郡", nameZhTW: "旌善郡", dongs: ["정선"] },
    ] },
  { key: "chungbuk", name: "충청북도", nameEn: "Chungcheongbuk-do", nameJa: "忠清北道", nameZh: "忠清北道",
    districts: [
      { name: "청주시", nameEn: "Cheongju-si", nameJa: "清州市", nameZh: "清州市", nameZhTW: "清州市", dongs: ["서문동", "모충동", "성안길"] },
      { name: "단양군", nameEn: "Danyang-gun", nameJa: "丹陽郡", nameZh: "丹阳郡", nameZhTW: "丹陽郡", dongs: ["단양"] },
      { name: "충주시", nameEn: "Chungju-si", nameJa: "忠州市", nameZh: "忠州市", nameZhTW: "忠州市", dongs: ["충주", "수안보"] },
      { name: "제천시", nameEn: "Jecheon-si", nameJa: "堤川市", nameZh: "堤川市", nameZhTW: "堤川市", dongs: ["제천"] },
      { name: "옥천군", nameEn: "Okcheon-gun", nameJa: "沃川郡", nameZh: "沃川郡", nameZhTW: "沃川郡", dongs: ["옥천"] },
      { name: "진천군", nameEn: "Jincheon-gun", nameJa: "鎮川郡", nameZh: "镇川郡", nameZhTW: "鎮川郡", dongs: ["진천"] },
      { name: "영동군", nameEn: "Yeongdong-gun", nameJa: "永同郡", nameZh: "永同郡", nameZhTW: "永同郡", dongs: ["영동"] },
      { name: "괴산군", nameEn: "Goesan-gun", nameJa: "槐山郡", nameZh: "槐山郡", nameZhTW: "槐山郡", dongs: ["괴산"] },
      { name: "보은군", nameEn: "Boeun-gun", nameJa: "報恩郡", nameZh: "报恩郡", nameZhTW: "報恩郡", dongs: ["보은"] },
      { name: "음성군", nameEn: "Eumseong-gun", nameJa: "陰城郡", nameZh: "阴城郡", nameZhTW: "陰城郡", dongs: ["음성"] },
      { name: "증평군", nameEn: "Jeungpyeong-gun", nameJa: "曽坪郡", nameZh: "曾坪郡", nameZhTW: "曾坪郡", dongs: ["증평"] },
    ] },
  { key: "chungnam", name: "충청남도", nameEn: "Chungcheongnam-do", nameJa: "忠清南道", nameZh: "忠清南道",
    districts: [
      { name: "천안시", nameEn: "Cheonan-si", nameJa: "天安市", nameZh: "天安市", nameZhTW: "天安市", dongs: ["병천", "천안"] },
      { name: "공주시", nameEn: "Gongju-si", nameJa: "公州市", nameZh: "公州市", nameZhTW: "公州市", dongs: ["공주"] },
      { name: "서산시", nameEn: "Seosan-si", nameJa: "瑞山市", nameZh: "瑞山市", nameZhTW: "瑞山市", dongs: ["서산", "해미", "간월도"] },
      { name: "논산시", nameEn: "Nonsan-si", nameJa: "論山市", nameZh: "论山市", nameZhTW: "論山市", dongs: ["강경"] },
      { name: "보령시", nameEn: "Boryeong-si", nameJa: "保寧市", nameZh: "保宁市", nameZhTW: "保寧市", dongs: ["대천"] },
      { name: "아산시", nameEn: "Asan-si", nameJa: "牙山市", nameZh: "牙山市", nameZhTW: "牙山市", dongs: ["아산"] },
      { name: "당진시", nameEn: "Dangjin-si", nameJa: "唐津市", nameZh: "唐津市", nameZhTW: "唐津市", dongs: ["당진"] },
      { name: "홍성군", nameEn: "Hongseong-gun", nameJa: "洪城郡", nameZh: "洪城郡", nameZhTW: "洪城郡", dongs: ["홍성"] },
      { name: "청양군", nameEn: "Cheongyang-gun", nameJa: "青陽郡", nameZh: "青阳郡", nameZhTW: "青陽郡", dongs: ["청양"] },
      { name: "태안군", nameEn: "Taean-gun", nameJa: "泰安郡", nameZh: "泰安郡", nameZhTW: "泰安郡", dongs: ["태안"] },
      { name: "부여군", nameEn: "Buyeo-gun", nameJa: "扶餘郡", nameZh: "扶余郡", nameZhTW: "扶餘郡", dongs: ["부여"] },
      { name: "예산군", nameEn: "Yesan-gun", nameJa: "礼山郡", nameZh: "礼山郡", nameZhTW: "禮山郡", dongs: ["예산"] },
      { name: "금산군", nameEn: "Geumsan-gun", nameJa: "錦山郡", nameZh: "锦山郡", nameZhTW: "錦山郡", dongs: ["금산"] },
      { name: "서천군", nameEn: "Seocheon-gun", nameJa: "舒川郡", nameZh: "舒川郡", nameZhTW: "舒川郡", dongs: ["서천", "장항"] },
    ] },
  { key: "jeonbuk", name: "전라북도", nameEn: "Jeollabuk-do", nameJa: "全羅北道", nameZh: "全罗北道",
    districts: [
      { name: "전주시", nameEn: "Jeonju-si", nameJa: "全州市", nameZh: "全州市", nameZhTW: "全州市", dongs: ["전주"] },
      { name: "군산시", nameEn: "Gunsan-si", nameJa: "群山市", nameZh: "群山市", nameZhTW: "群山市", dongs: ["군산"] },
      { name: "익산시", nameEn: "Iksan-si", nameJa: "益山市", nameZh: "益山市", nameZhTW: "益山市", dongs: ["익산"] },
      { name: "남원시", nameEn: "Namwon-si", nameJa: "南原市", nameZh: "南原市", nameZhTW: "南原市", dongs: ["남원"] },
      { name: "정읍시", nameEn: "Jeongeup-si", nameJa: "井邑市", nameZh: "井邑市", nameZhTW: "井邑市", dongs: ["정읍"] },
    ] },
  { key: "jeonnam", name: "전라남도", nameEn: "Jeollanam-do", nameJa: "全羅南道", nameZh: "全罗南道",
    districts: [
      { name: "목포시", nameEn: "Mokpo-si", nameJa: "木浦市", nameZh: "木浦市", nameZhTW: "木浦市", dongs: ["목포"] },
      { name: "담양군", nameEn: "Damyang-gun", nameJa: "潭陽郡", nameZh: "潭阳郡", nameZhTW: "潭陽郡", dongs: ["담양"] },
      { name: "여수시", nameEn: "Yeosu-si", nameJa: "麗水市", nameZh: "丽水市", nameZhTW: "麗水市", dongs: ["여수"] },
      { name: "광양시", nameEn: "Gwangyang-si", nameJa: "光陽市", nameZh: "光阳市", nameZhTW: "光陽市", dongs: ["광양"] },
      { name: "순천시", nameEn: "Suncheon-si", nameJa: "順天市", nameZh: "顺天市", nameZhTW: "順天市", dongs: ["순천"] },
      { name: "나주시", nameEn: "Naju-si", nameJa: "羅州市", nameZh: "罗州市", nameZhTW: "羅州市", dongs: ["나주"] },
      { name: "해남군", nameEn: "Haenam-gun", nameJa: "海南郡", nameZh: "海南郡", nameZhTW: "海南郡", dongs: ["해남"] },
      { name: "보성군", nameEn: "Boseong-gun", nameJa: "寶城郡", nameZh: "宝城郡", nameZhTW: "寶城郡", dongs: ["벌교"] },
      { name: "강진군", nameEn: "Gangjin-gun", nameJa: "康津郡", nameZh: "康津郡", nameZhTW: "康津郡", dongs: ["강진"] },
      { name: "장흥군", nameEn: "Jangheung-gun", nameJa: "長興郡", nameZh: "长兴郡", nameZhTW: "長興郡", dongs: ["장흥"] },
      { name: "함평군", nameEn: "Hampyeong-gun", nameJa: "咸平郡", nameZh: "咸平郡", nameZhTW: "咸平郡", dongs: ["함평"] },
      { name: "무안군", nameEn: "Muan-gun", nameJa: "務安郡", nameZh: "务安郡", nameZhTW: "務安郡", dongs: ["무안"] },
      { name: "영광군", nameEn: "Yeonggwang-gun", nameJa: "霊光郡", nameZh: "灵光郡", nameZhTW: "靈光郡", dongs: ["법성포"] },
      { name: "구례군", nameEn: "Gurye-gun", nameJa: "求礼郡", nameZh: "求礼郡", nameZhTW: "求禮郡", dongs: ["구례"] },
      { name: "곡성군", nameEn: "Gokseong-gun", nameJa: "谷城郡", nameZh: "谷城郡", nameZhTW: "谷城郡", dongs: ["곡성"] },
      { name: "영암군", nameEn: "Yeongam-gun", nameJa: "霊岩郡", nameZh: "灵岩郡", nameZhTW: "靈岩郡", dongs: ["독천"] },
      { name: "진도군", nameEn: "Jindo-gun", nameJa: "珍島郡", nameZh: "珍岛郡", nameZhTW: "珍島郡", dongs: ["진도"] },
      { name: "고흥군", nameEn: "Goheung-gun", nameJa: "高興郡", nameZh: "高兴郡", nameZhTW: "高興郡", dongs: ["과역"] },
      { name: "완도군", nameEn: "Wando-gun", nameJa: "莞島郡", nameZh: "莞岛郡", nameZhTW: "莞島郡", dongs: ["완도"] },
      { name: "장성군", nameEn: "Jangseong-gun", nameJa: "長城郡", nameZh: "长城郡", nameZhTW: "長城郡", dongs: ["장성"] },
    ] },
  { key: "gyeongbuk", name: "경상북도", nameEn: "Gyeongsangbuk-do", nameJa: "慶尚北道", nameZh: "庆尚北道",
    districts: [
      { name: "경주시", nameEn: "Gyeongju-si", nameJa: "慶州市", nameZh: "庆州市", nameZhTW: "慶州市", dongs: ["경주"] },
      { name: "안동시", nameEn: "Andong-si", nameJa: "安東市", nameZh: "安东市", nameZhTW: "安東市", dongs: ["안동"] },
      { name: "포항시", nameEn: "Pohang-si", nameJa: "浦項市", nameZh: "浦项市", nameZhTW: "浦項市", dongs: ["구룡포", "죽도동", "환여동"] },
      { name: "영주시", nameEn: "Yeongju-si", nameJa: "榮州市", nameZh: "荣州市", nameZhTW: "榮州市", dongs: ["영주"] },
      { name: "구미시", nameEn: "Gumi-si", nameJa: "亀尾市", nameZh: "龟尾市", nameZhTW: "龜尾市", dongs: ["선산", "금오산"] },
      { name: "문경시", nameEn: "Mungyeong-si", nameJa: "聞慶市", nameZh: "闻庆市", nameZhTW: "聞慶市", dongs: ["문경"] },
      { name: "영덕군", nameEn: "Yeongdeok-gun", nameJa: "盈徳郡", nameZh: "盈德郡", nameZhTW: "盈德郡", dongs: ["강구항"] },
      { name: "울진군", nameEn: "Uljin-gun", nameJa: "蔚珍郡", nameZh: "蔚珍郡", nameZhTW: "蔚珍郡", dongs: ["죽변"] },
      { name: "청송군", nameEn: "Cheongsong-gun", nameJa: "青松郡", nameZh: "青松郡", nameZhTW: "青松郡", dongs: ["청송"] },
      { name: "예천군", nameEn: "Yecheon-gun", nameJa: "醴泉郡", nameZh: "醴泉郡", nameZhTW: "醴泉郡", dongs: ["용궁"] },
      { name: "의성군", nameEn: "Uiseong-gun", nameJa: "義城郡", nameZh: "义城郡", nameZhTW: "義城郡", dongs: ["의성"] },
      { name: "김천시", nameEn: "Gimcheon-si", nameJa: "金泉市", nameZh: "金泉市", nameZhTW: "金泉市", dongs: ["지례"] },
      { name: "상주시", nameEn: "Sangju-si", nameJa: "尚州市", nameZh: "尚州市", nameZhTW: "尚州市", dongs: ["상주"] },
    ] },
  { key: "gyeongnam", name: "경상남도", nameEn: "Gyeongsangnam-do", nameJa: "慶尚南道", nameZh: "庆尚南道",
    districts: [
      { name: "통영시", nameEn: "Tongyeong-si", nameJa: "統営市", nameZh: "统营市", nameZhTW: "統營市", dongs: ["통영"] },
      { name: "진주시", nameEn: "Jinju-si", nameJa: "晋州市", nameZh: "晋州市", nameZhTW: "晉州市", dongs: ["진주"] },
      { name: "창원시", nameEn: "Changwon-si", nameJa: "昌原市", nameZh: "昌原市", nameZhTW: "昌原市", dongs: ["마산", "진해", "상남동", "가포동"] },
      { name: "김해시", nameEn: "Gimhae-si", nameJa: "金海市", nameZh: "金海市", nameZhTW: "金海市", dongs: ["김해"] },
      { name: "사천시", nameEn: "Sacheon-si", nameJa: "泗川市", nameZh: "泗川市", nameZhTW: "泗川市", dongs: ["사천"] },
      { name: "밀양시", nameEn: "Miryang-si", nameJa: "密陽市", nameZh: "密阳市", nameZhTW: "密陽市", dongs: ["밀양"] },
      { name: "하동군", nameEn: "Hadong-gun", nameJa: "河東郡", nameZh: "河东郡", nameZhTW: "河東郡", dongs: ["하동"] },
      { name: "남해군", nameEn: "Namhae-gun", nameJa: "南海郡", nameZh: "南海郡", nameZhTW: "南海郡", dongs: ["남해"] },
      { name: "함안군", nameEn: "Haman-gun", nameJa: "咸安郡", nameZh: "咸安郡", nameZhTW: "咸安郡", dongs: ["함안"] },
      { name: "거제시", nameEn: "Geoje-si", nameJa: "巨済市", nameZh: "巨济市", nameZhTW: "巨濟市", dongs: ["거제"] },
      { name: "창녕군", nameEn: "Changnyeong-gun", nameJa: "昌寧郡", nameZh: "昌宁郡", nameZhTW: "昌寧郡", dongs: ["창녕"] },
      { name: "양산시", nameEn: "Yangsan-si", nameJa: "梁山市", nameZh: "梁山市", nameZhTW: "梁山市", dongs: ["양산"] },
      { name: "의령군", nameEn: "Uiryeong-gun", nameJa: "宜寧郡", nameZh: "宜宁郡", nameZhTW: "宜寧郡", dongs: ["의령"] },
      { name: "함양군", nameEn: "Hamyang-gun", nameJa: "咸陽郡", nameZh: "咸阳郡", nameZhTW: "咸陽郡", dongs: ["함양"] },
      { name: "산청군", nameEn: "Sancheong-gun", nameJa: "山清郡", nameZh: "山清郡", nameZhTW: "山清郡", dongs: ["산청"] },
      { name: "합천군", nameEn: "Hapcheon-gun", nameJa: "陝川郡", nameZh: "陕川郡", nameZhTW: "陝川郡", dongs: ["합천"] },
      { name: "고성군", nameEn: "Goseong-gun", nameJa: "固城郡", nameZh: "固城郡", nameZhTW: "固城郡", dongs: ["고성(경남)"] },
      { name: "거창군", nameEn: "Geochang-gun", nameJa: "居昌郡", nameZh: "居昌郡", nameZhTW: "居昌郡", dongs: ["거창"] },
    ] },
  { key: "jeju", name: "제주도", nameEn: "Jeju", nameJa: "済州島", nameZh: "济州岛",
    districts: [
      { name: "제주시", nameEn: "Jeju-si", nameJa: "済州市", nameZh: "济州市", nameZhTW: "濟州市", dongs: ["제주시", "애월", "협재", "함덕", "구좌", "우도"] },
      { name: "서귀포시", nameEn: "Seogwipo-si", nameJa: "西帰浦市", nameZh: "西归浦市", nameZhTW: "西歸浦市", dongs: ["성산", "서귀포", "중문", "표선", "남원읍", "산방산", "모슬포"] },
    ] },
];
// 활성화된 모든 동 목록 (내위치 감지 등에 사용) — 트리에서 자동 생성
const REGIONS = REGION_TREE.flatMap((c) => c.districts.flatMap((d) => d.dongs));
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
  { key: "all", emoji: "🍽️" },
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
  // 쿠팡이츠 메뉴 그대로 가져온 음식 장르(사용자 요청 2026-07-22) — 치킨·찜/탕·구이 순
  { key: "chicken", emoji: "🍗" },
  { key: "tang", emoji: "🍲" },
  { key: "gui", emoji: "🥩" },
  { key: "krmeal", emoji: "🍚" },
  { key: "bunsik", emoji: "🍢" },
  { key: "jokbal", emoji: "🍖" },
  { key: "ilsik", emoji: "🍣" },
  { key: "yangsik", emoji: "🍝" },
  { key: "donkatsu", emoji: "🍱" },
  { key: "jungsik", emoji: "🥡" },
  { key: "hoe", emoji: "🦀" },
];
// 장르 판별: 요리 종류(cuisine)와 상호명에서 키워드로 찾는다 (쿠팡이츠식 메뉴 줄)
const GENRE_RE = {
  chicken: /치킨|통닭|닭강정|파닭|닭똥집|닭발/,
  tang: /탕|찌개|전골|국밥|해장국|설렁탕|곰탕|추탕|삼계탕|닭한마리|몸국|육개장|묵사발/,
  gui: /구이|불고기|갈비|삼겹|곱창|막창|장어|떡갈비|바비큐|육전|고기|족발(?!.*보쌈)/,
  krmeal: /백반|정식|한정식|비빔밥|쌈밥|보리밥|가정식|한식|솥밥|국시/,
  bunsik: /떡볶이|김밥|만두|분식|튀김|호떡|핫도그|빈대떡|완당|어묵|도시락/,
  jokbal: /족발|보쌈|수육/,
  ilsik: /일식|초밥|스시|우동|라멘|돈부리|완당/,
  yangsik: /양식|파스타|피자|스테이크|버거|브런치|델리/,
  donkatsu: /돈까스|돈가스|카츠/,
  jungsik: /중식|짜장|짬뽕|중화|탕수육|물짜장|간짜장|반점|통닭.*마늘|딤섬/,
  hoe: /물회|횟집|회국수|회덮밥|가자미|해물|해산물|대게|킹크랩|전복|낙지|곰장어|굴\b|과메기|멍게|해녀|아구|아귀|복국|생선|어묵(?!.*분식)|밀면.*회|참치/,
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
const CATEGORY_ROWS = [
  ["chicken", "tang", "gui", "krmeal", "bunsik", "jokbal", "ilsik", "yangsik", "donkatsu", "jungsik", "hoe"],
  ["all", "big3", "food", "dessert", "market", "vegan", "hansik", "tea", "rooftop", "kpop", "film"],
];
const CATEGORY_LABELS = {
  ko: { chicken: "치킨", tang: "찜·탕", gui: "구이", krmeal: "한식", bunsik: "분식", jokbal: "족발·보쌈", ilsik: "일식", yangsik: "양식", donkatsu: "돈까스", jungsik: "중식", hoe: "회·해물", all: "전체", big3: "3대 맛집", food: "음식", dessert: "디저트·카페", market: "전통시장", vegan: "비건", hansik: "전통한식", tea: "전통차", rooftop: "루프탑 야경", kpop: "아이돌 단골", film: "촬영지" },
  en: { chicken: "Chicken", tang: "Stew & Soup", gui: "BBQ & Grill", krmeal: "Korean Set", bunsik: "Street Food", jokbal: "Jokbal", ilsik: "Japanese", yangsik: "Western", donkatsu: "Pork Cutlet", jungsik: "Chinese", hoe: "Seafood", all: "All", big3: "Big 3 Spots", food: "Food", dessert: "Dessert & Cafe", market: "Markets", vegan: "Vegan", hansik: "Traditional", tea: "Tea House", rooftop: "Rooftop", kpop: "K-pop Spots", film: "Filming Spots" },
  ja: { chicken: "チキン", tang: "鍋・スープ", gui: "焼肉", krmeal: "韓国定食", bunsik: "粉食", jokbal: "豚足・ポッサム", ilsik: "日本食", yangsik: "洋食", donkatsu: "トンカツ", jungsik: "中華", hoe: "刺身・海鮮", all: "すべて", big3: "三大グルメ", food: "食事", dessert: "デザート・カフェ", market: "伝統市場", vegan: "ビーガン", hansik: "伝統韓食", tea: "伝統茶", rooftop: "ルーフトップ", kpop: "アイドル行きつけ", film: "ロケ地" },
  zh: { chicken: "炸鸡", tang: "炖·汤", gui: "烤肉", krmeal: "韩式套餐", bunsik: "小吃", jokbal: "猪蹄·包肉", ilsik: "日料", yangsik: "西餐", donkatsu: "炸猪排", jungsik: "中餐", hoe: "生鱼片·海鲜", all: "全部", big3: "三大名店", food: "美食", dessert: "甜点·咖啡", market: "传统市场", vegan: "纯素", hansik: "传统韩餐", tea: "传统茶", rooftop: "屋顶夜景", kpop: "爱豆常去", film: "影视取景地" },
  zhTW: { chicken: "炸雞", tang: "燉·湯", gui: "燒烤", krmeal: "韓式套餐", bunsik: "小吃", jokbal: "豬腳·包肉", ilsik: "日式", yangsik: "西餐", donkatsu: "炸豬排", jungsik: "中餐", hoe: "生魚片·海鮮", all: "全部", big3: "三大名店", food: "美食", dessert: "甜點·咖啡", market: "傳統市場", vegan: "純素", hansik: "傳統韓餐", tea: "傳統茶", rooftop: "屋頂夜景", kpop: "愛豆常去", film: "影視取景地" },
  es: { chicken: "Pollo", tang: "Guisos", gui: "Parrilla", krmeal: "Coreano", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Japonés", yangsik: "Occidental", donkatsu: "Tonkatsu", jungsik: "Chino", hoe: "Mariscos", all: "Todo", big3: "Top 3 famosos", food: "Comida", dessert: "Postres y café", market: "Mercados", vegan: "Vegano", hansik: "Tradicional", tea: "Té coreano", rooftop: "Azotea", kpop: "Sitios K-pop", film: "Locaciones" },
  fr: { chicken: "Poulet", tang: "Mijotés", gui: "Grillades", krmeal: "Coréen", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Japonais", yangsik: "Occidental", donkatsu: "Tonkatsu", jungsik: "Chinois", hoe: "Fruits de mer", all: "Tout", big3: "Top 3 célèbres", food: "Plats", dessert: "Desserts & café", market: "Marchés", vegan: "Végane", hansik: "Traditionnel", tea: "Thé coréen", rooftop: "Rooftop", kpop: "Adresses K-pop", film: "Lieux de tournage" },
  de: { chicken: "Hähnchen", tang: "Eintopf", gui: "Grill", krmeal: "Koreanisch", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Japanisch", yangsik: "Westlich", donkatsu: "Tonkatsu", jungsik: "Chinesisch", hoe: "Meeresfrüchte", all: "Alle", big3: "Top-3-Klassiker", food: "Essen", dessert: "Dessert & Café", market: "Märkte", vegan: "Vegan", hansik: "Traditionell", tea: "Teehaus", rooftop: "Rooftop", kpop: "K-pop-Spots", film: "Drehorte" },
  vi: { chicken: "Gà", tang: "Món hầm", gui: "Đồ nướng", krmeal: "Cơm Hàn", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Món Nhật", yangsik: "Món Âu", donkatsu: "Tonkatsu", jungsik: "Món Hoa", hoe: "Hải sản", all: "Tất cả", big3: "Top 3 trứ danh", food: "Món ăn", dessert: "Tráng miệng & cà phê", market: "Chợ truyền thống", vegan: "Thuần chay", hansik: "Truyền thống", tea: "Trà truyền thống", rooftop: "Sân thượng", kpop: "Quán idol hay ghé", film: "Bối cảnh phim" },
  th: { chicken: "ไก่", tang: "ตุ๋น/ซุป", gui: "ปิ้งย่าง", krmeal: "อาหารเกาหลี", bunsik: "บุนซิก", jokbal: "ชกบัล", ilsik: "อาหารญี่ปุ่น", yangsik: "ตะวันตก", donkatsu: "ทงคัตสึ", jungsik: "อาหารจีน", hoe: "ซีฟู้ด", all: "ทั้งหมด", big3: "สุดยอด 3 ร้าน", food: "อาหาร", dessert: "ของหวาน & คาเฟ่", market: "ตลาดดั้งเดิม", vegan: "วีแกน", hansik: "อาหารดั้งเดิม", tea: "ชาเกาหลี", rooftop: "รูฟท็อป", kpop: "ร้านโปรดไอดอล", film: "โลเคชั่นถ่ายทำ" },
  ru: { chicken: "Курица", tang: "Супы", gui: "Гриль", krmeal: "Корейское", bunsik: "Пунсик", jokbal: "Чокпаль", ilsik: "Японская", yangsik: "Европейская", donkatsu: "Тонкацу", jungsik: "Китайская", hoe: "Морепродукты", all: "Все", big3: "Топ-3 легенды", food: "Еда", dessert: "Десерты и кофе", market: "Рынки", vegan: "Веган", hansik: "Традиционная", tea: "Чайная", rooftop: "Терраса", kpop: "K-pop места", film: "Места съёмок" },
  id: { chicken: "Ayam", tang: "Sup", gui: "Panggang", krmeal: "Set Korea", bunsik: "Bunsik", jokbal: "Jokbal", ilsik: "Jepang", yangsik: "Barat", donkatsu: "Tonkatsu", jungsik: "Chinese", hoe: "Seafood", all: "Semua", big3: "Top 3 legendaris", food: "Makanan", dessert: "Dessert & kafe", market: "Pasar tradisional", vegan: "Vegan", hansik: "Tradisional", tea: "Teh tradisional", rooftop: "Rooftop", kpop: "Langganan idol", film: "Lokasi syuting" },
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
    openNaverMap(r.name + " " + r.region, "search");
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
  heritage: { emoji: "🏛️", bg: "#6B5B4B", ko: "국가등록문화재", en: "Nat'l Registered Heritage", ja: "国家登録文化財", zh: "国家登录文化遗产", zhTW: "國家登錄文化遺產", es: "Patrimonio nacional", fr: "Patrimoine national", de: "Nationales Kulturerbe", vi: "Di sản quốc gia", th: "มรดกชาติ", ru: "Национальное наследие", id: "Warisan Nasional" },
};
function awardLabel(key, lang) { const d = AWARD_DEFS[key]; return d ? (d[lang] || d.en) : key; }

// ✈️ 공항 도착 가이드 — 헤더의 ✈️ 버튼으로 여는 전체화면 안내.
// 버튼·제목 라벨은 12개 언어, 상세 내용은 한/영/일/중 작성 + 영어 폴백(앱의 긴 내용 처리 방식과 동일).
const ARRIVAL_LABELS = {
  ko: "도착 가이드", en: "Arrival Guide", ja: "到着ガイド", zh: "到达指南", zhTW: "抵達指南",
  es: "Guía de llegada", fr: "Guide d'arrivée", de: "Ankunfts-Guide",
  vi: "Hướng dẫn đến nơi", th: "คู่มือเมื่อมาถึง", ru: "Гид по прилёту", id: "Panduan tiba",
};
function arrivalLabel(lang) { return ARRIVAL_LABELS[lang] || ARRIVAL_LABELS.en; }

// 섹션마다 붙는 유튜브 설명 영상 링크 라벨 (12개 언어). 실제 링크는 각 섹션의 videoQuery로
// 유튜브 검색 결과 페이지를 열어, 특정 영상이 삭제돼도 항상 관련 최신 영상이 나오게 한다.
const VIDEO_LABELS = {
  ko: "관련 설명 영상 보기", en: "Watch a video guide", ja: "解説動画を見る", zh: "观看讲解视频", zhTW: "觀看講解影片",
  es: "Ver un vídeo guía", fr: "Voir une vidéo guide", de: "Video-Anleitung ansehen",
  vi: "Xem video hướng dẫn", th: "ดูวิดีโอแนะนำ", ru: "Смотреть видео-гид", id: "Tonton video panduan",
};
function videoLabel(lang) { return VIDEO_LABELS[lang] || VIDEO_LABELS.en; }
function youtubeSearchUrl(query) { return "https://www.youtube.com/results?search_query=" + encodeURIComponent(query); }

// 일부 섹션은 검색 링크 대신 '공식 유튜브 채널'을 고정한다(사용자 요청). 채널은 삭제될 일이 거의 없어 안전.
// 섹션 순서(0~4)대로: 0 공항→시내(철도)=AREX 공식, 1 교통카드=T-money 공식. 나머지는 null→검색 링크.
const GUIDE_OFFICIAL_VIDEOS = [
  "https://www.youtube.com/channel/UCW_kLWMAuHLLcUOzcPH7EYw", // AREX 공항철도 공식 채널
  "https://www.youtube.com/playtmoney",                       // 티머니(T-money) 공식 채널
  null, // 유심·eSIM (검색 링크)
  null, // 환전 (검색 링크)
  null, // 앱 (검색 링크)
];
// 인천공항 공식 채널(참고용): https://www.youtube.com/c/IncheonAirport
const OFFICIAL_LABELS = {
  ko: "공식 채널 영상 보기", en: "Official channel video", ja: "公式チャンネルの動画", zh: "官方频道视频", zhTW: "官方頻道影片",
  es: "Vídeo del canal oficial", fr: "Vidéo de la chaîne officielle", de: "Video des offiziellen Kanals",
  vi: "Video kênh chính thức", th: "วิดีโอช่องทางการ", ru: "Видео официального канала", id: "Video kanal resmi",
};
function officialLabel(lang) { return OFFICIAL_LABELS[lang] || OFFICIAL_LABELS.en; }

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
      { icon: "💳", title: "교통카드 구입·충전 (T-money)", summary: "카드 한 장으로 지하철·버스·편의점까지", videoQuery: "티머니 카드 사용법 충전 방법", details: [
        "구입 장소: 공항·지하철역 자판기 또는 편의점(GS25·CU·세븐일레븐·이마트24). 카드값 약 2,500~4,000원",
        "충전 장소: 편의점 계산대에서 '충전(charge)'이라고 말하거나, 지하철역의 파란 충전 기계 이용",
        "충전은 현금만 되는 곳이 많아요 — 1만원 단위로 넣으면 편해요",
        "지하철·버스 탈 때 단말기에 카드를 대면(태그) 요금이 자동으로 빠져요",
        "떠날 때 남은 잔액은 편의점에서 환불 가능(수수료 약 500원)",
      ] },
      { icon: "📱", title: "인터넷 (유심·eSIM·와이파이)", summary: "공항에서 유심이나 eSIM을 바로 개통", videoQuery: "한국 여행 유심 eSIM 추천 개통", details: [
        "공항 도착층 통신사 부스(SKT·KT·LG U+)에서 여행용 유심(SIM) 구입·개통 — 여권 필요",
        "최신 폰이면 eSIM을 도착 전 온라인으로 미리 사두면 줄 안 서서 편해요",
        "요금은 기간·데이터량에 따라 달라요(예: 5일 무제한). 부스에서 비교해 고르세요",
        "공항·지하철·카페엔 무료 와이파이가 많지만, 지도·번역·택시 앱을 쓰려면 데이터가 있는 게 좋아요",
      ] },
      { icon: "💵", title: "돈 (환전·카드·ATM)", summary: "카드가 잘 되지만 약간의 현금도 유용", videoQuery: "한국 여행 환전 방법 카드 ATM", details: [
        "대부분의 식당·상점·택시에서 해외 카드(Visa·Mastercard)가 잘 됩니다",
        "환전은 공항보다 시내(명동 등) 사설 환전소가 환율이 더 좋은 편이에요",
        "전통시장·노점·작은 가게에서는 현금이 필요할 수 있어요",
        "'Global ATM' 표시가 있는 기계(편의점·은행)에서 해외 카드로 원화를 뽑을 수 있어요",
      ] },
      { icon: "🗺️", title: "꼭 깔아야 할 앱 (로그인 안내 포함)", summary: "지도·번역·택시 3가지면 충분해요", videoQuery: "카카오택시 외국인 사용법 가입", details: [
        "🗺️ 네이버 지도 / 카카오맵 — 한국은 구글 지도가 부정확해요. 이 앱들이 정확합니다. 네이버 지도는 로그인 없이 검색·길찾기를 바로 쓸 수 있어요",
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
      { icon: "💳", title: "Buy & top up a transit card (T-money)", summary: "One card for subway, bus, even convenience stores", videoQuery: "Korea T-money card how to use and charge", details: [
        "Where to buy: vending machines at the airport/stations, or convenience stores (GS25·CU·7-Eleven·emart24). Card costs about ₩2,500–4,000",
        "Where to top up: say 'charge' at a convenience-store counter, or use the blue top-up machines in subway stations",
        "Top-ups are usually cash only — adding ₩10,000 at a time is convenient",
        "Tap the card on the reader when boarding subway/bus and the fare is deducted automatically",
        "When you leave, refund the remaining balance at a convenience store (about ₩500 fee)",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Activate a SIM or eSIM right at the airport", videoQuery: "Korea travel SIM card eSIM airport guide", details: [
        "Buy and activate a travel SIM at a carrier booth (SKT·KT·LG U+) on the arrivals floor — bring your passport",
        "On a recent phone, buying an eSIM online before you land saves you the queue",
        "Prices depend on days and data (e.g., 5-day unlimited). Compare options at the booth",
        "Airports, subways and cafés have lots of free Wi-Fi, but mobile data helps for map, translation and taxi apps",
      ] },
      { icon: "💵", title: "Money (exchange · cards · ATM)", summary: "Cards work well, but a little cash is handy", videoQuery: "Korea travel money exchange card ATM guide", details: [
        "Most restaurants, shops and taxis accept foreign cards (Visa·Mastercard)",
        "Private exchange shops downtown (e.g., Myeongdong) usually give better rates than the airport",
        "Traditional markets, street stalls and small shops may need cash",
        "Withdraw Korean won with a foreign card at machines marked 'Global ATM' (in stores & banks)",
      ] },
      { icon: "🗺️", title: "Apps to install (with login tips)", summary: "Maps, translation and taxi — three is enough", videoQuery: "Kakao T taxi app for foreigners how to sign up", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps is inaccurate in Korea; these are the accurate ones. Naver Map works for search & directions without any login",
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
      { icon: "💳", title: "交通カードの購入・チャージ(T-money)", summary: "1枚で地下鉄・バス・コンビニまで", videoQuery: "韓国 T-money カード 使い方 チャージ", details: [
        "購入場所:空港・駅の自販機、またはコンビニ(GS25・CU・セブン・emart24)。カード代 約2,500~4,000ウォン",
        "チャージ場所:コンビニのレジで「チャージ(charge)」と伝える、または駅の青いチャージ機を利用",
        "チャージは現金のみの所が多い — 1万ウォン単位が便利",
        "地下鉄・バス乗車時に読み取り機へタッチすると自動で運賃が引かれます",
        "帰国時、残額はコンビニで払い戻し可(手数料 約500ウォン)",
      ] },
      { icon: "📱", title: "ネット(SIM・eSIM・Wi-Fi)", summary: "空港でSIMやeSIMをすぐ開通", videoQuery: "韓国 旅行 SIM eSIM 開通", details: [
        "空港到着階の通信会社ブース(SKT・KT・LG U+)で旅行用SIMを購入・開通 — パスポート必要",
        "最新のスマホならeSIMを到着前にオンライン購入すると行列を回避できます",
        "料金は日数・データ量で変わります(例:5日間無制限)。ブースで比較を",
        "空港・地下鉄・カフェは無料Wi-Fiが多いですが、地図・翻訳・タクシーアプリにはデータがあると安心",
      ] },
      { icon: "💵", title: "お金(両替・カード・ATM)", summary: "カードがよく使えますが現金も少し便利", videoQuery: "韓国 旅行 両替 カード ATM", details: [
        "ほとんどの飲食店・店・タクシーで海外カード(Visa・Mastercard)が使えます",
        "両替は空港より市内(明洞など)の両替所の方がレートが良い傾向",
        "伝統市場・屋台・小さな店では現金が必要な場合があります",
        "「Global ATM」表示の機械(コンビニ・銀行)で海外カードからウォンを引き出せます",
      ] },
      { icon: "🗺️", title: "入れておくアプリ(ログイン案内あり)", summary: "地図・翻訳・タクシーの3つで十分", videoQuery: "カカオタクシー 外国人 使い方 登録", details: [
        "🗺️ NAVERマップ / カカオマップ — 韓国ではGoogleマップは不正確。この2つが正確です。NAVERマップはログインなしで検索・経路検索が可能",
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
      { icon: "💳", title: "购买·充值交通卡(T-money)", summary: "一张卡搞定地铁·公交·便利店", videoQuery: "韩国 T-money 交通卡 充值 使用", details: [
        "购买地点:机场·地铁站自助机,或便利店(GS25·CU·7-Eleven·emart24)。卡费约2,500~4,000韩元",
        "充值地点:在便利店收银台说「充值(charge)」,或使用地铁站蓝色充值机",
        "充值多为只收现金 — 每次充1万韩元较方便",
        "乘地铁·公交时把卡贴近读卡器,车费自动扣除",
        "离开时余额可在便利店退款(手续费约500韩元)",
      ] },
      { icon: "📱", title: "上网(SIM·eSIM·WiFi)", summary: "在机场即可开通SIM或eSIM", videoQuery: "韩国 旅行 SIM eSIM 开通", details: [
        "在机场到达层的运营商柜台(SKT·KT·LG U+)购买并开通旅行SIM卡 — 需要护照",
        "较新的手机可在到达前网上先买好eSIM,免排队",
        "价格按天数·流量不同(如5天无限量)。可在柜台比较后选择",
        "机场·地铁·咖啡店有很多免费WiFi,但用地图·翻译·打车App最好有流量",
      ] },
      { icon: "💵", title: "钱(换汇·刷卡·ATM)", summary: "刷卡很方便,备点现金也有用", videoQuery: "韩国 旅行 换钱 换汇 ATM", details: [
        "大多数餐厅·商店·出租车都能刷境外卡(Visa·Mastercard)",
        "换汇通常市区(如明洞)的私人换钱所比机场汇率更好",
        "传统市场·路边摊·小店可能需要现金",
        "在标有「Global ATM」的机器(便利店·银行)可用境外卡取韩元",
      ] },
      { icon: "🗺️", title: "必装的App(含登录说明)", summary: "地图·翻译·打车三个就够", videoQuery: "Kakao T 打车 外国人 注册 使用", details: [
        "🗺️ Naver地图 / KakaoMap — 韩国的谷歌地图不准,这两个才准确。Naver地图无需登录即可搜索·导航",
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
      { icon: "💳", title: "購買·儲值交通卡(T-money)", summary: "一張卡搞定地鐵·公車·便利商店", videoQuery: "韓國 T-money 交通卡 儲值 使用", details: [
        "購買地點:機場·地鐵站自助機,或便利商店(GS25·CU·7-Eleven·emart24)。卡費約2,500~4,000韓元",
        "儲值地點:在便利商店收銀台說「charge」,或使用地鐵站藍色儲值機",
        "儲值多半只收現金 — 每次儲1萬韓元較方便",
        "搭地鐵·公車時把卡貼近感應機,車資自動扣除",
        "離開時餘額可在便利商店退款(手續費約500韓元)",
      ] },
      { icon: "📱", title: "上網(SIM·eSIM·WiFi)", summary: "在機場即可開通SIM或eSIM", videoQuery: "韓國 旅遊 SIM eSIM 開通", details: [
        "在機場入境層的電信商櫃台(SKT·KT·LG U+)購買並開通旅遊SIM卡 — 需要護照",
        "較新的手機可在抵達前先在網路買好eSIM,免排隊",
        "價格依天數·流量而不同(如5天無限量)。可在櫃台比較後選擇",
        "機場·地鐵·咖啡廳有很多免費WiFi,但用地圖·翻譯·叫車App最好有行動網路",
      ] },
      { icon: "💵", title: "錢(換匯·刷卡·ATM)", summary: "刷卡很方便,備點現金也有用", videoQuery: "韓國 旅遊 換錢 換匯 ATM", details: [
        "大多數餐廳·商店·計程車都能刷海外卡(Visa·Mastercard)",
        "市區(如明洞)的私人換錢所通常比機場匯率更好",
        "傳統市場·路邊攤·小店可能需要現金",
        "在標有「Global ATM」的機器(便利商店·銀行)可用海外卡提領韓元",
      ] },
      { icon: "🗺️", title: "必裝的App(含登入說明)", summary: "地圖·翻譯·叫車三個就夠", videoQuery: "Kakao T 叫車 外國人 註冊 使用", details: [
        "🗺️ Naver地圖 / KakaoMap — 韓國的Google地圖不準,這兩個才準確。Naver地圖免登入即可搜尋·導航",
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
      { icon: "💳", title: "Compra y recarga una tarjeta de transporte (T-money)", summary: "Una tarjeta para metro, bus e incluso tiendas", videoQuery: "Corea tarjeta T-money cómo usar y recargar", details: [
        "Dónde comprar: máquinas en el aeropuerto/estaciones o tiendas 24h (GS25·CU·7-Eleven·emart24). Cuesta unos ₩2.500–4.000",
        "Dónde recargar: di 'charge' en el mostrador de una tienda, o usa las máquinas azules de recarga del metro",
        "Las recargas suelen ser solo en efectivo — va bien añadir ₩10.000 cada vez",
        "Al subir al metro/bus, acerca la tarjeta al lector y se descuenta el importe automáticamente",
        "Al marcharte, puedes reembolsar el saldo restante en una tienda (comisión de unos ₩500)",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Activa una SIM o eSIM en el propio aeropuerto", videoQuery: "Corea viaje SIM eSIM aeropuerto guía", details: [
        "Compra y activa una SIM de viaje en un puesto de operador (SKT·KT·LG U+) en la planta de llegadas — lleva tu pasaporte",
        "En un móvil reciente, comprar una eSIM online antes de aterrizar te ahorra la cola",
        "El precio depende de los días y los datos (p. ej., 5 días ilimitado). Compara opciones en el puesto",
        "Aeropuertos, metro y cafeterías tienen mucho Wi-Fi gratis, pero los datos ayudan con los mapas, la traducción y el taxi",
      ] },
      { icon: "💵", title: "Dinero (cambio · tarjetas · cajeros)", summary: "Las tarjetas funcionan bien, pero algo de efectivo viene bien", videoQuery: "Corea viaje cambio de dinero tarjeta ATM", details: [
        "La mayoría de restaurantes, tiendas y taxis aceptan tarjetas extranjeras (Visa·Mastercard)",
        "Las casas de cambio del centro (p. ej., Myeongdong) suelen dar mejor tasa que el aeropuerto",
        "En mercados tradicionales, puestos callejeros y tiendas pequeñas puede hacer falta efectivo",
        "Saca wones con una tarjeta extranjera en cajeros marcados como 'Global ATM' (en tiendas y bancos)",
      ] },
      { icon: "🗺️", title: "Apps para instalar (con consejos de registro)", summary: "Mapas, traducción y taxi: con tres basta", videoQuery: "Kakao T taxi extranjeros cómo registrarse", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps es impreciso en Corea; estas son las precisas. Naver Map permite buscar y navegar sin iniciar sesión",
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
      { icon: "💳", title: "Acheter et recharger une carte de transport (T-money)", summary: "Une carte pour le métro, le bus et même les supérettes", videoQuery: "Corée carte T-money utilisation recharge", details: [
        "Où l'acheter : distributeurs à l'aéroport/en gare, ou supérettes (GS25·CU·7-Eleven·emart24). Environ ₩2 500–4 000",
        "Où la recharger : dites 'charge' à la caisse d'une supérette, ou utilisez les bornes bleues de recharge dans le métro",
        "Les recharges se font souvent en espèces uniquement — ajouter ₩10 000 à la fois est pratique",
        "En montant dans le métro/bus, posez la carte sur le lecteur : le tarif est débité automatiquement",
        "En partant, vous pouvez vous faire rembourser le solde restant dans une supérette (frais d'environ ₩500)",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Activez une SIM ou une eSIM directement à l'aéroport", videoQuery: "Corée voyage SIM eSIM aéroport guide", details: [
        "Achetez et activez une SIM de voyage à un stand d'opérateur (SKT·KT·LG U+) au niveau des arrivées — munissez-vous de votre passeport",
        "Sur un téléphone récent, acheter une eSIM en ligne avant d'atterrir évite la file d'attente",
        "Le prix dépend de la durée et des données (ex. : 5 jours illimité). Comparez au stand",
        "Aéroports, métro et cafés offrent beaucoup de Wi-Fi gratuit, mais les données aident pour les cartes, la traduction et le taxi",
      ] },
      { icon: "💵", title: "Argent (change · cartes · DAB)", summary: "Les cartes marchent bien, mais un peu d'espèces est utile", videoQuery: "Corée voyage change argent carte ATM", details: [
        "La plupart des restaurants, boutiques et taxis acceptent les cartes étrangères (Visa·Mastercard)",
        "Les bureaux de change du centre-ville (ex. : Myeongdong) offrent souvent un meilleur taux que l'aéroport",
        "Marchés traditionnels, stands de rue et petites boutiques peuvent exiger des espèces",
        "Retirez des wons avec une carte étrangère aux distributeurs marqués 'Global ATM' (en boutique et en banque)",
      ] },
      { icon: "🗺️", title: "Applis à installer (avec conseils de connexion)", summary: "Cartes, traduction et taxi — trois suffisent", videoQuery: "Kakao T taxi étrangers comment s'inscrire", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps est imprécis en Corée ; ce sont ces applis qui sont fiables. Naver Map permet la recherche et l'itinéraire sans connexion",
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
      { icon: "💳", title: "Verkehrskarte kaufen & aufladen (T-money)", summary: "Eine Karte für U-Bahn, Bus und sogar Kioske", videoQuery: "Korea T-money Karte benutzen aufladen", details: [
        "Wo kaufen: Automaten am Flughafen/in Stationen oder Convenience-Stores (GS25·CU·7-Eleven·emart24). Karte ca. ₩2.500–4.000",
        "Wo aufladen: an der Kasse im Store 'charge' sagen oder die blauen Aufladeautomaten in U-Bahn-Stationen nutzen",
        "Aufladen geht meist nur bar — ₩10.000 auf einmal ist praktisch",
        "Beim Einsteigen in U-Bahn/Bus die Karte an den Leser halten, der Fahrpreis wird automatisch abgebucht",
        "Beim Abreisen kannst du das Restguthaben im Store zurückerstatten lassen (ca. ₩500 Gebühr)",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · WLAN)", summary: "SIM oder eSIM direkt am Flughafen aktivieren", videoQuery: "Korea Reise SIM eSIM Flughafen Anleitung", details: [
        "Reise-SIM an einem Anbieterstand (SKT·KT·LG U+) in der Ankunftsebene kaufen und aktivieren — Reisepass mitnehmen",
        "Bei einem neueren Handy spart eine online vorab gekaufte eSIM die Warteschlange",
        "Der Preis hängt von Tagen und Datenvolumen ab (z. B. 5 Tage unbegrenzt). Am Stand vergleichen",
        "Flughäfen, U-Bahnen und Cafés haben viel kostenloses WLAN, aber mobile Daten helfen bei Karten-, Übersetzungs- und Taxi-Apps",
      ] },
      { icon: "💵", title: "Geld (Wechsel · Karten · Geldautomat)", summary: "Karten funktionieren gut, etwas Bargeld ist aber nützlich", videoQuery: "Korea Reise Geld wechseln Karte ATM", details: [
        "Die meisten Restaurants, Geschäfte und Taxis akzeptieren ausländische Karten (Visa·Mastercard)",
        "Wechselstuben in der Innenstadt (z. B. Myeongdong) bieten oft bessere Kurse als der Flughafen",
        "Auf traditionellen Märkten, an Straßenständen und in kleinen Läden kann Bargeld nötig sein",
        "Won mit einer ausländischen Karte an Automaten mit 'Global ATM' (in Läden & Banken) abheben",
      ] },
      { icon: "🗺️", title: "Apps zum Installieren (mit Login-Tipps)", summary: "Karten, Übersetzung und Taxi — drei reichen", videoQuery: "Kakao T Taxi Ausländer Anmeldung", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps ist in Korea ungenau; diese sind die genauen. Naver Map funktioniert für Suche & Route ohne Login",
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
      { icon: "💳", title: "Mua & nạp thẻ giao thông (T-money)", summary: "Một thẻ dùng cho tàu điện, xe buýt, cả cửa hàng tiện lợi", videoQuery: "Hàn Quốc thẻ T-money cách dùng nạp tiền", details: [
        "Mua ở đâu: máy bán tự động tại sân bay/nhà ga, hoặc cửa hàng tiện lợi (GS25·CU·7-Eleven·emart24). Giá thẻ khoảng ₩2.500–4.000",
        "Nạp ở đâu: nói 'charge' tại quầy cửa hàng tiện lợi, hoặc dùng máy nạp màu xanh trong ga tàu điện",
        "Nạp tiền thường chỉ nhận tiền mặt — nạp ₩10.000 mỗi lần cho tiện",
        "Khi lên tàu/xe buýt, chạm thẻ vào máy đọc, tiền vé tự động bị trừ",
        "Khi rời đi, có thể hoàn lại số dư còn lại tại cửa hàng tiện lợi (phí khoảng ₩500)",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Kích hoạt SIM hoặc eSIM ngay tại sân bay", videoQuery: "Hàn Quốc du lịch SIM eSIM sân bay", details: [
        "Mua và kích hoạt SIM du lịch tại quầy nhà mạng (SKT·KT·LG U+) ở tầng đến — mang theo hộ chiếu",
        "Nếu dùng điện thoại đời mới, mua eSIM online trước khi hạ cánh sẽ khỏi xếp hàng",
        "Giá tùy theo số ngày và dung lượng data (ví dụ: 5 ngày không giới hạn). So sánh tại quầy",
        "Sân bay, tàu điện và quán cà phê có nhiều Wi-Fi miễn phí, nhưng có data sẽ tiện cho app bản đồ, dịch và taxi",
      ] },
      { icon: "💵", title: "Tiền (đổi tiền · thẻ · ATM)", summary: "Thẻ dùng tốt, nhưng có ít tiền mặt vẫn tiện", videoQuery: "Hàn Quốc du lịch đổi tiền thẻ ATM", details: [
        "Đa số nhà hàng, cửa hàng và taxi chấp nhận thẻ nước ngoài (Visa·Mastercard)",
        "Tiệm đổi tiền trong trung tâm (ví dụ: Myeongdong) thường có tỷ giá tốt hơn sân bay",
        "Chợ truyền thống, hàng rong và cửa hàng nhỏ có thể cần tiền mặt",
        "Rút tiền won bằng thẻ nước ngoài tại máy có ghi 'Global ATM' (ở cửa hàng & ngân hàng)",
      ] },
      { icon: "🗺️", title: "App nên cài (kèm hướng dẫn đăng nhập)", summary: "Bản đồ, dịch và taxi — ba app là đủ", videoQuery: "Kakao T taxi người nước ngoài cách đăng ký", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps không chính xác ở Hàn Quốc; hai app này mới chuẩn. Naver Map tìm kiếm & chỉ đường được mà không cần đăng nhập",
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
      { icon: "💳", title: "ซื้อและเติมบัตรโดยสาร (T-money)", summary: "บัตรใบเดียวใช้ได้ทั้งรถไฟใต้ดิน รถเมล์ ร้านสะดวกซื้อ", videoQuery: "เกาหลี บัตร T-money วิธีใช้ เติมเงิน", details: [
        "ซื้อที่ไหน: ตู้จำหน่ายที่สนามบิน/สถานี หรือร้านสะดวกซื้อ (GS25·CU·7-Eleven·emart24) ราคาบัตรประมาณ ₩2,500–4,000",
        "เติมที่ไหน: บอกว่า 'charge' ที่เคาน์เตอร์ร้านสะดวกซื้อ หรือใช้ตู้เติมเงินสีน้ำเงินในสถานีรถไฟใต้ดิน",
        "การเติมส่วนใหญ่รับเฉพาะเงินสด — เติมครั้งละ ₩10,000 สะดวกดี",
        "ตอนขึ้นรถไฟ/รถเมล์ แตะบัตรที่เครื่องอ่าน ค่าโดยสารจะถูกหักอัตโนมัติ",
        "ตอนกลับ สามารถขอคืนยอดคงเหลือที่ร้านสะดวกซื้อได้ (ค่าธรรมเนียมประมาณ ₩500)",
      ] },
      { icon: "📱", title: "อินเทอร์เน็ต (ซิม · eSIM · Wi-Fi)", summary: "เปิดใช้ซิมหรือ eSIM ได้ทันทีที่สนามบิน", videoQuery: "เกาหลี เที่ยว ซิม eSIM สนามบิน", details: [
        "ซื้อและเปิดใช้ซิมสำหรับนักท่องเที่ยวที่บูธค่ายมือถือ (SKT·KT·LG U+) ที่ชั้นผู้โดยสารขาเข้า — เตรียมพาสปอร์ต",
        "ถ้าเป็นมือถือรุ่นใหม่ ซื้อ eSIM ออนไลน์ก่อนถึงจะได้ไม่ต้องต่อคิว",
        "ราคาขึ้นกับจำนวนวันและปริมาณเน็ต (เช่น 5 วันไม่จำกัด) เปรียบเทียบที่บูธได้",
        "สนามบิน รถไฟใต้ดิน และคาเฟ่มี Wi-Fi ฟรีเยอะ แต่ถ้ามีเน็ตมือถือจะสะดวกสำหรับแอปแผนที่ แปลภาษา และแท็กซี่",
      ] },
      { icon: "💵", title: "เงิน (แลกเงิน · บัตร · ATM)", summary: "บัตรใช้ได้ดี แต่มีเงินสดติดตัวไว้บ้างก็ดี", videoQuery: "เกาหลี เที่ยว แลกเงิน บัตร ATM", details: [
        "ร้านอาหาร ร้านค้า และแท็กซี่ส่วนใหญ่รับบัตรต่างประเทศ (Visa·Mastercard)",
        "ร้านแลกเงินในเมือง (เช่น เมียงดง) มักให้เรตดีกว่าที่สนามบิน",
        "ตลาดดั้งเดิม แผงลอย และร้านเล็ก ๆ อาจต้องใช้เงินสด",
        "ถอนเงินวอนด้วยบัตรต่างประเทศได้ที่ตู้ที่มีป้าย 'Global ATM' (ในร้านสะดวกซื้อและธนาคาร)",
      ] },
      { icon: "🗺️", title: "แอปที่ควรติดตั้ง (พร้อมวิธีล็อกอิน)", summary: "แผนที่ แปลภาษา แท็กซี่ — สามแอปก็พอ", videoQuery: "Kakao T แท็กซี่ ชาวต่างชาติ วิธีสมัคร", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps ไม่แม่นในเกาหลี สองแอปนี้แม่นกว่า Naver Map ค้นหาและนำทางได้โดยไม่ต้องล็อกอิน",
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
      { icon: "💳", title: "Купить и пополнить транспортную карту (T-money)", summary: "Одна карта для метро, автобуса и даже магазинов", videoQuery: "Корея карта T-money как пользоваться пополнить", details: [
        "Где купить: автоматы в аэропорту/на станциях или магазины у дома (GS25·CU·7-Eleven·emart24). Карта стоит около ₩2 500–4 000",
        "Где пополнить: скажите 'charge' на кассе магазина или используйте синие автоматы пополнения в метро",
        "Пополнение обычно только наличными — удобно класть по ₩10 000",
        "При посадке в метро/автобус приложите карту к считывателю — плата спишется автоматически",
        "При отъезде остаток можно вернуть в магазине (комиссия около ₩500)",
      ] },
      { icon: "📱", title: "Интернет (SIM · eSIM · Wi-Fi)", summary: "Активируйте SIM или eSIM прямо в аэропорту", videoQuery: "Корея путешествие SIM eSIM аэропорт", details: [
        "Купите и активируйте туристическую SIM на стойке оператора (SKT·KT·LG U+) в зоне прилёта — нужен паспорт",
        "На современном телефоне удобнее купить eSIM онлайн до посадки — не придётся стоять в очереди",
        "Цена зависит от числа дней и объёма данных (напр., 5 дней безлимит). Сравните на стойке",
        "В аэропортах, метро и кафе много бесплатного Wi-Fi, но мобильные данные пригодятся для карт, перевода и такси",
      ] },
      { icon: "💵", title: "Деньги (обмен · карты · банкоматы)", summary: "Карты работают хорошо, но немного наличных не помешает", videoQuery: "Корея путешествие обмен валюты карта ATM", details: [
        "Большинство ресторанов, магазинов и такси принимают иностранные карты (Visa·Mastercard)",
        "Обменники в центре (напр., Мёндон) обычно дают курс лучше, чем в аэропорту",
        "На традиционных рынках, у уличных лотков и в маленьких лавках могут понадобиться наличные",
        "Снять воны иностранной картой можно в банкоматах с надписью 'Global ATM' (в магазинах и банках)",
      ] },
      { icon: "🗺️", title: "Приложения для установки (с советами по входу)", summary: "Карты, перевод и такси — трёх достаточно", videoQuery: "Kakao T такси иностранцы как зарегистрироваться", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps в Корее неточен; эти приложения точные. Naver Map ищет и строит маршруты без входа в аккаунт",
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
      { icon: "💳", title: "Beli & isi kartu transportasi (T-money)", summary: "Satu kartu untuk kereta, bus, bahkan minimarket", videoQuery: "Korea kartu T-money cara pakai isi ulang", details: [
        "Beli di mana: mesin otomatis di bandara/stasiun, atau minimarket (GS25·CU·7-Eleven·emart24). Harga kartu sekitar ₩2.500–4.000",
        "Isi ulang di mana: bilang 'charge' di kasir minimarket, atau pakai mesin isi ulang biru di stasiun kereta",
        "Isi ulang umumnya hanya tunai — mengisi ₩10.000 sekali cukup praktis",
        "Saat naik kereta/bus, tempelkan kartu ke pembaca, ongkos terpotong otomatis",
        "Saat pulang, sisa saldo bisa dikembalikan di minimarket (biaya sekitar ₩500)",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Aktifkan SIM atau eSIM langsung di bandara", videoQuery: "Korea wisata SIM eSIM bandara panduan", details: [
        "Beli dan aktifkan SIM wisata di gerai operator (SKT·KT·LG U+) di lantai kedatangan — bawa paspor",
        "Untuk ponsel terbaru, membeli eSIM online sebelum mendarat menghindari antrean",
        "Harga tergantung jumlah hari dan kuota (mis. 5 hari unlimited). Bandingkan di gerai",
        "Bandara, kereta, dan kafe banyak Wi-Fi gratis, tapi data seluler membantu untuk aplikasi peta, terjemahan, dan taksi",
      ] },
      { icon: "💵", title: "Uang (tukar · kartu · ATM)", summary: "Kartu berfungsi baik, tapi sedikit tunai tetap berguna", videoQuery: "Korea wisata tukar uang kartu ATM", details: [
        "Sebagian besar restoran, toko, dan taksi menerima kartu asing (Visa·Mastercard)",
        "Money changer di pusat kota (mis. Myeongdong) biasanya memberi kurs lebih baik daripada bandara",
        "Pasar tradisional, pedagang kaki lima, dan toko kecil mungkin butuh tunai",
        "Tarik won dengan kartu asing di mesin bertanda 'Global ATM' (di toko & bank)",
      ] },
      { icon: "🗺️", title: "Aplikasi yang perlu diinstal (dengan tips login)", summary: "Peta, terjemahan, dan taksi — tiga sudah cukup", videoQuery: "Kakao T taksi orang asing cara daftar", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps tidak akurat di Korea; dua ini yang akurat. Naver Map bisa mencari & menunjukkan rute tanpa login",
        "💬 Papago — terjemahan foto, suara, dan langsung. Foto menu langsung diterjemahkan (tanpa login)",
        "🚕 Kakao T — untuk memesan taksi harus mendaftar; bisa verifikasi dengan nomor asing dengan memilih kode negara dan menerima kode SMS (mendukung bahasa Inggris)",
        "⚠️ Kakao T: dengan nomor asing, persetujuan bisa beberapa hari, jadi daftar sebelum tiba. Aktifkan data/Wi-Fi untuk menerima SMS verifikasi",
      ] },
    ],
  },
};
function arrivalGuide(lang) { return ARRIVAL_GUIDE[lang] || ARRIVAL_GUIDE.en; }

const LANGS = [
  { code: "ko", label: "한국어" },
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
  { code: "zh", label: "简体中文" },
  { code: "zhTW", label: "繁體中文" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "th", label: "ไทย" },
  { code: "ru", label: "Русский" },
  { code: "id", label: "Bahasa Indonesia" },
];

const STRINGS = {
  ko: {
    tagline: "블로그·유튜브 근거", searchPlaceholder: "지역, 음식점, 음식 종류로 검색",
    myLocationSuffix: " ·내위치", locateTitle: "내 위치로 새로고침",
    searchResultPrefix: "'", searchResultSuffix: "' 검색 결과 ", searchResultUnit: "곳",
    noResults: "일치하는 결과가 없어요.", noRegionData: "이 지역은 아직 모은 후기가 없어요.",
    naverMapView: "네이버 지도 보기", directions: "길찾기", googleMapView: "구글 지도로 보기",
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
    naverMapView: "View on Naver Map", directions: "Directions", googleMapView: "View on Google Maps",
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
    naverMapView: "Naverマップで見る", directions: "経路案内", googleMapView: "Googleマップで見る",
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
    naverMapView: "在Naver地图查看", directions: "路线导航", googleMapView: "在谷歌地图查看",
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
    naverMapView: "在Naver地圖查看", directions: "路線導航", googleMapView: "在Google地圖查看",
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
    naverMapView: "Ver en Naver Map", directions: "Cómo llegar", googleMapView: "Ver en Google Maps",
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
    naverMapView: "Voir sur Naver Map", directions: "Itinéraire", googleMapView: "Voir sur Google Maps",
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
    naverMapView: "Auf Naver Map ansehen", directions: "Route", googleMapView: "Auf Google Maps ansehen",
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
    naverMapView: "Xem trên Naver Map", directions: "Chỉ đường", googleMapView: "Xem trên Google Maps",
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
    naverMapView: "ดูใน Naver Map", directions: "นำทาง", googleMapView: "ดูใน Google Maps",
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
    naverMapView: "Открыть в Naver Map", directions: "Маршрут", googleMapView: "Открыть в Google Maps",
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
    naverMapView: "Lihat di Naver Map", directions: "Petunjuk arah", googleMapView: "Lihat di Google Maps",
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

function openNaverMap(query, mode) {
  const enc = encodeURIComponent(query);
  const appScheme =
    mode === "route"
      ? `nmap://route/public?dname=${enc}&appname=com.dongnehanip.app`
      : `nmap://search?query=${enc}&appname=com.dongnehanip.app`;
  const webFallback = `https://map.naver.com/v5/search/${enc}`;
  const start = Date.now();
  window.location.href = appScheme;
  setTimeout(() => {
    if (Date.now() - start < 2200 && !document.hidden) {
      window.open(webFallback, "_blank");
    }
  }, 1200);
}

// 언급 수 배지 — 타베로그의 점수처럼 "이 앱의 핵심 숫자"로 크게 강조한다
function StampBadge({ blogCount, ytCount, lang }) {
  const total = blogCount + ytCount;
  return (
    <div className="absolute flex items-baseline" style={{ top: 10, left: 10, gap: 5, borderRadius: 999, padding: "5px 12px", background: COLORS.pink, color: "#FFFFFF", boxShadow: "0 2px 8px rgba(218,41,28,0.35)" }}>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 15, fontWeight: 700 }}>{fmtCount(total)}</span>
      <span style={{ fontSize: 10, fontWeight: 700 }}>{STRINGS[lang].mentionsLabel}</span>
    </div>
  );
}

// 🏅 인증 배지 줄 (미쉐린·백년가게 등). awards 배열이 있을 때만 렌더. compact=목록 카드용 작게.
function AwardBadges({ awards, lang, compact }) {
  if (!awards || awards.length === 0) return null;
  return (
    <div className="flex items-center" style={{ gap: 5, flexWrap: "wrap", marginTop: compact ? 5 : 0 }}>
      {awards.map((k) => {
        const d = AWARD_DEFS[k];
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
      <span style={{ fontSize: 10, color: COLORS.gray }}>↗</span>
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
              <span className="shrink-0" style={{ fontSize: 10, fontWeight: 700, color: COLORS.pink, background: COLORS.pinkSoft, borderRadius: 999, padding: "1px 7px", fontFamily: "'Noto Sans KR', sans-serif" }}>👤 {subs}</span>
            )}
          </div>
        )}
        <div style={{ fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{video.title}</div>
      </div>
      <span className="shrink-0" style={{ fontSize: 11, color: COLORS.gray }}>↗</span>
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
        <img src={thumb} alt="" loading="lazy"
          style={{ width: "100%", aspectRatio: "16/7", objectFit: "cover", display: "block" }}
          onError={(e) => { e.currentTarget.style.display = "none"; }} />
      )}
      <div className="absolute" style={{ inset: 0, background: "linear-gradient(180deg, transparent 30%, rgba(0,0,0,0.75))" }} />
      <span className="absolute" style={{ top: 10, left: 12, background: "rgba(218,41,28,0.95)", color: "#fff", fontSize: 10, fontWeight: 900, borderRadius: 999, padding: "3px 10px", fontFamily: "'Noto Sans KR', sans-serif" }}>
        ▶ {lang === "ko" ? "방송 클립" : "TV CLIP"}
      </span>
      <div className="absolute" style={{ left: 12, right: 12, bottom: 9, color: "#fff" }}>
        <div style={{ fontSize: 12.5, fontWeight: 900, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{video.show || "어서와 한국은 처음이지?"}</div>
        <div style={{ fontSize: 11, opacity: 0.85, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Noto Sans KR', sans-serif" }}>{video.title}</div>
      </div>
    </a>
  );
}

function FaqItem({ faq }) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => setOpen(!open)} className="w-full text-left" style={{ borderRadius: 16, padding: "12px 16px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
      <div className="flex items-center justify-between" style={{ gap: 8 }}>
        <div className="flex items-start" style={{ gap: 8 }}>
          <span style={{ color: COLORS.pink, fontSize: 14 }}>❓</span>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 13.5, color: COLORS.ink }}>{faq.q}</span>
        </div>
        <span style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.ink, flexShrink: 0 }}>⌄</span>
      </div>
      {open && <p style={{ marginTop: 8, paddingLeft: 24, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13, color: "var(--ink-dim)", lineHeight: 1.6 }}>{faq.a}</p>}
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
          {open ? lessLabel(lang) : moreLabel(lang)} <span style={{ fontSize: 9 }}>{open ? "▲" : "▼"}</span>
        </button>
      )}
    </div>
  );
}

// ✈️ 도착 가이드 한 섹션 — 큰 이모지 + 제목 + 한 줄 요약은 항상 보이고,
// 누르면 자세한 내용이 펼쳐진다 (글을 몰라도 이모지로 무슨 항목인지 짐작 가능).
function GuideSection({ section, lang, defaultOpen, officialVideo, extraDetails }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  // 공식 채널이 지정돼 있으면 그 링크를, 없으면 검색 링크를 쓴다.
  const videoHref = officialVideo || (section.videoQuery ? youtubeSearchUrl(section.videoQuery) : null);
  const videoText = officialVideo ? officialLabel(lang) : videoLabel(lang);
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
                <span className="shrink-0" style={{ color: COLORS.pink, fontSize: 11, marginTop: 4 }}>●</span>
                <p style={{ margin: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-dim)" }}>{d}</p>
              </div>
            ))}
          </div>
          {videoHref && (
            <a
              href={videoHref}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center"
              style={{ marginTop: 12, marginLeft: 40, gap: 7, width: "fit-content", borderRadius: 999, padding: "7px 13px", background: "#FF0000", color: "#fff", textDecoration: "none", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, fontWeight: 700 }}
            >
              {/* ✓ 배지는 의미가 불명확해 제거(2026-07-22 점검) — '공식 채널' 문구가 이미 신뢰를 전달 */}
              <span style={{ fontSize: 12 }}>▶</span>{videoText}
              <span style={{ fontSize: 10, opacity: 0.85 }}>↗</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}

// ✈️ 공항 도착 가이드 전체화면 — 헤더의 ✈️ 버튼으로 열린다.
function ArrivalGuideScreen({ lang, onClose }) {
  const g = arrivalGuide(lang);
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: COLORS.paper, zIndex: 30 }}>
      <div style={{ position: "sticky", top: 0, zIndex: 2, background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}`, padding: "15px 16px" }}>
        <div className="flex items-center" style={{ gap: 10 }}>
          <button onClick={onClose} className="flex items-center justify-center rounded-full shrink-0" style={{ width: 34, height: 34, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink }}>‹</button>
          <span style={{ fontSize: 22 }}>✈️</span>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 17, color: COLORS.ink, letterSpacing: 0.5 }}>{g.title}</span>
        </div>
      </div>
      <div style={{ padding: "16px 16px 40px" }}>
        <p style={{ margin: "0 0 6px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, lineHeight: 1.6, color: COLORS.gray }}>{g.intro}</p>
        {/* 가격 기준 시점 표시(2026-07-22 점검) — 작게 한 줄 */}
        <p style={{ margin: "0 0 14px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 10.5, color: COLORS.gray, opacity: 0.85 }}>{priceNote(lang)}</p>
        {/* 마지막(필수 앱) 섹션에는 배달 앱 안내를 덧붙인다 (사용자 요청) */}
        {g.sections.map((s, i) => <GuideSection key={i} section={s} lang={lang} defaultOpen={i === 0} officialVideo={GUIDE_OFFICIAL_VIDEOS[i]} extraDetails={i === g.sections.length - 1 ? deliveryTips(lang) : null} />)}
      </div>
    </div>
  );
}

function MenuTile({ item, lang, onOpen }) {
  const name = loc(item, "name", lang);
  return (
    <button onClick={() => onOpen(item)} className="shrink-0 text-left" style={{ width: 128 }}>
      {/* 눌러서 리뷰를 보는 타일임을 알리는 시각 요소: 그림자 + 우상단 › 화살표 + 💬 언급 수 배지 */}
      <div className="relative" style={{ width: 128, height: 128, borderRadius: 18, overflow: "hidden", border: `1px solid ${COLORS.border}`, boxShadow: "0 2px 8px rgba(23,23,26,0.12)" }}>
        <img src={item.image} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div className="absolute flex items-center justify-center" style={{ top: 6, right: 6, width: 20, height: 20, borderRadius: 999, background: "var(--overlay)", color: "#fff", fontSize: 12, lineHeight: 1 }}>›</div>
        <div className="absolute flex items-center" style={{ bottom: 6, left: 6, gap: 3, borderRadius: 999, padding: "2px 7px", background: "var(--overlay)" }}>
          <span style={{ fontSize: 9 }}>💬</span>
          <span style={{ color: "#fff", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}>{item.mentionCount}</span>
        </div>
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
const MENU_PRICE_NOTES = { ko: "· 가격은 변동될 수 있어요", en: "· Prices may vary", ja: "· 価格は変動する場合があります", zh: "· 价格可能变动", zhTW: "· 價格可能變動", es: "· Los precios pueden variar", fr: "· Les prix peuvent varier", de: "· Preise können variieren", vi: "· Giá có thể thay đổi", th: "· ราคาอาจเปลี่ยนแปลง", ru: "· Цены могут меняться", id: "· Harga dapat berubah" };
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
        <span style={{ borderRadius: 999, padding: "1.5px 7px", fontSize: 9.5, background: "rgba(224,49,73,0.08)", color: "#E03149", fontFamily: "'Noto Sans KR', sans-serif" }}>{"🌶️".repeat(Math.min(item.spice, 3))}</span>
      )}
      {item.solo && (
        <span style={{ borderRadius: 999, padding: "1.5px 7px", fontSize: 9.5, background: COLORS.soft, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>🍽️ {MENU_SOLO_LABELS[lang] || MENU_SOLO_LABELS.en}</span>
      )}
      {item.serves && (
        <span style={{ borderRadius: 999, padding: "1.5px 7px", fontSize: 9.5, background: COLORS.soft, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{(MENU_SERVES_FMT[lang] || MENU_SERVES_FMT.en)(item.serves)}</span>
      )}
    </span>
  );
}

function MenuRow({ item, lang, onOpen }) {
  const name = loc(item, "name", lang);
  const summary = loc(item, "summary", lang);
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
            <span className="flex items-center" style={{ gap: 3, marginTop: 4, fontSize: 10, color: COLORS.gray, fontFamily: "'IBM Plex Mono', monospace" }}>💬 {item.mentionCount}</span>
          )}
        </div>
      </div>
      {hasPhoto ? (
        <div className="relative shrink-0" style={{ width: 84, height: 84, borderRadius: 14, overflow: "hidden", border: `1px solid ${COLORS.border}` }}>
          <img src={item.image} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <div className="absolute flex items-center justify-center" style={{ bottom: 5, right: 5, width: 18, height: 18, borderRadius: 999, background: "var(--overlay)", color: "#fff", fontSize: 11, lineHeight: 1 }}>›</div>
        </div>
      ) : (
        <span className="shrink-0 flex items-center justify-center" style={{ width: 22, height: 22, borderRadius: 999, background: COLORS.soft, color: COLORS.gray, fontSize: 12, lineHeight: 1 }}>›</span>
      )}
    </button>
  );
}

// 쿠팡이츠식 섹션 구분 띠 — 좌우 여백(20px)을 뚫고 화면 끝까지 이어지는 옅은 띠
function SectionGap() {
  return <div aria-hidden="true" style={{ height: 8, background: COLORS.soft, margin: "22px -20px" }} />;
}

function MenuDetailScreen({ item, restaurant, lang, onClose }) {
  const t = STRINGS[lang];
  const name = loc(item, "name", lang);
  const summary = loc(item, "summary", lang);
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
          <img src={item.image} alt={name} style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 18, marginBottom: 14 }} />
        )}
        <p style={{ fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 2 }}>{restaurantName}</p>
        <div className="flex items-center" style={{ gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 17, color: COLORS.ink }}>{name}</span>
          {menuPriceText(item.price, lang) && (
            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14, color: COLORS.pink }}>{menuPriceText(item.price, lang)}</span>
          )}
          {item.mentionCount > 0 && (
            <span style={{ borderRadius: 999, padding: "2px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, background: COLORS.pinkSoft, color: COLORS.pink }}>{item.mentionCount}{t.mentionUnit}</span>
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
            <p style={{ fontSize: 11, fontWeight: 700, color: COLORS.pink, fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 8 }}>{t.menuReviewTitle}</p>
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
function ThumbBox({ src, alt, radius, attribution, attributionPos }) {
  // attributionPos "top": 상세 화면처럼 사진 아래쪽에 다른 요소(제목 카드)가 겹칠 때
  // 촬영자 표기를 사진 위쪽으로 올려 가려지지 않게 한다.
  // "top"일 때는 상세 화면 우상단 ♥ 버튼과 겹치지 않게 왼쪽으로 비켜 놓는다
  const posStyle = attributionPos === "top" ? { top: 21, right: 58 } : { bottom: 5 };
  return (
    <div className="relative" style={{ width: "100%", aspectRatio: "16 / 9", borderRadius: radius, overflow: "hidden", background: "#17171c" }}>
      <img src={src} alt="" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(14px) brightness(0.9)", transform: "scale(1.2)" }} />
      <img src={src} alt={alt} style={{ position: "relative", width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
      {attribution && (
        <span style={{ position: "absolute", right: 6, ...posStyle, fontSize: 9, color: "rgba(255,255,255,0.75)", background: "rgba(0,0,0,0.35)", borderRadius: 999, padding: "2px 7px" }}>
          📷 {attribution.name || "Google"}
        </span>
      )}
    </div>
  );
}

// ── 매장 등급제 (사용자 결정 2026-07-22, 디자인 A+D 조합) ──
// red   = 찾아가서 먹을 가치가 있는 맛집 (미쉐린 '여행할 가치' 개념) — 지금까지 검증한 전 매장
// green = 근처에 있다면 자주 갈 집, black = 평균 이상 — 예약 수집이 채워 나감
// 등급 없음(수집 중) = 사진 없는 컴팩트 줄 카드로 표시 (동네 밀도용)
const GRADE_COLORS = { red: "#E03131", green: "#2F9E44", black: "#1A1A1A" };
const GRADE_LABELS = {
  red: { ko: "레드 · 찾아갈 맛집", en: "RED · Worth the trip", ja: "レッド · 行く価値あり", zh: "红级 · 值得专程", zhTW: "紅級 · 值得專程", es: "ROJO · Merece el viaje", fr: "ROUGE · Vaut le voyage", de: "ROT · Eine Reise wert", vi: "ĐỎ · Đáng tìm đến", th: "แดง · ควรค่าแก่การไป", ru: "КРАСНЫЙ · Стоит поездки", id: "MERAH · Layak diburu" },
  green: { ko: "그린 · 근처면 단골감", en: "GREEN · Great if nearby", ja: "グリーン · 近くなら通いたい", zh: "绿级 · 在附近就常去", zhTW: "綠級 · 在附近就常去", es: "VERDE · Ideal si estás cerca", fr: "VERT · Idéal à proximité", de: "GRÜN · Top in der Nähe", vi: "XANH · Gần thì nên ghé", th: "เขียว · อยู่ใกล้ต้องแวะ", ru: "ЗЕЛЁНЫЙ · Отлично рядом", id: "HIJAU · Mampir jika dekat" },
  black: { ko: "블랙 · 평균 이상", en: "BLACK · Above average", ja: "ブラック · 平均以上", zh: "黑级 · 高于平均", zhTW: "黑級 · 高於平均", es: "NEGRO · Sobre la media", fr: "NOIR · Au-dessus de la moyenne", de: "SCHWARZ · Überdurchschnittlich", vi: "ĐEN · Trên trung bình", th: "ดำ · เหนือค่าเฉลี่ย", ru: "ЧЁРНЫЙ · Выше среднего", id: "HITAM · Di atas rata-rata" },
  none: { ko: "리뷰 수집 중", en: "Reviews pending", ja: "レビュー収集中", zh: "收集评价中", zhTW: "收集評價中", es: "Reseñas en curso", fr: "Avis en cours", de: "Bewertungen folgen", vi: "Đang thu thập đánh giá", th: "กำลังรวบรวมรีวิว", ru: "Собираем отзывы", id: "Mengumpulkan ulasan" },
};
function gradeLabel(grade, lang) {
  const g = GRADE_LABELS[grade] || GRADE_LABELS.none;
  return g[lang] || g.en;
}
// 등급 정렬 가중치: 레드 > 그린 > 블랙 > 수집 중 (같은 등급 안에서는 언급 수 순)
const GRADE_WEIGHT = { red: 3, green: 2, black: 1 };

// 등급 없는(리뷰 수집 중) 매장용 컴팩트 줄 카드 — 사진 없이 이름·종류만.
// 동네에 매장이 1~2곳뿐이라 허술해 보이는 문제를 밀도로 해결한다 (시안 D).
function CompactCard({ r, onOpen, showRegion, lang }) {
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  return (
    <button onClick={() => onOpen(r)} className="w-full text-left flex items-center" style={{ gap: 10, marginBottom: 8, borderRadius: 13, padding: "11px 13px", background: COLORS.paper, border: `1px solid ${COLORS.border}` }}>
      <span className="flex items-center justify-center shrink-0" style={{ width: 36, height: 36, borderRadius: 10, background: COLORS.soft, fontSize: 17 }}>🍽️</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontWeight: 800, fontSize: 13.5, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{displayName}</span>
        <span style={{ display: "block", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {displayCuisine}{showRegion ? " · " + regionLabel(r.region, lang) : ""} · {gradeLabel(null, lang)}
        </span>
      </span>
      <span className="shrink-0" style={{ color: COLORS.gray, fontSize: 13 }}>›</span>
    </button>
  );
}

function RestaurantCard({ r, onOpen, showRegion, lang, fav, onToggleFav }) {
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  const displaySummary = loc(r, "summary", lang);
  const displayRegion = regionLabel(r.region, lang);
  return (
    <button onClick={() => onOpen(r)} className="app-card w-full text-left" style={{ marginBottom: 16, ...(GRADE_COLORS[r.grade] ? { border: `3.5px solid ${GRADE_COLORS[r.grade]}` } : {}) }}>
      <div className="relative">
        <ThumbBox src={r.image} alt={displayName} radius={14} attribution={r.photoAttribution} />
        <StampBadge blogCount={r.blogOrganic != null ? r.blogOrganic : r.blogCount} ytCount={r.ytCount} lang={lang} />
        {/* 등급 칩 — 사진 좌하단 (좌상단은 언급 수, 우상단은 찜 버튼이 차지) */}
        {GRADE_COLORS[r.grade] && (
          <span className="absolute" style={{ bottom: 10, left: 10, borderRadius: 999, padding: "3px 10px", fontSize: 10, fontWeight: 900, background: GRADE_COLORS[r.grade], color: "#fff", fontFamily: "'Noto Sans KR', sans-serif", boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }}>
            {gradeLabel(r.grade, lang)}
          </span>
        )}
        {/* 찜 버튼 — 카드 열기와 겹치지 않게 클릭 전파를 막는다 (카드가 button이라 span으로 처리) */}
        <span
          role="button"
          aria-label="favorite"
          onClick={(e) => { e.stopPropagation(); onToggleFav(r.id); }}
          className="absolute flex items-center justify-center"
          style={{ top: 10, right: 10, width: 28, height: 28, borderRadius: 999, background: fav ? COLORS.pink : "var(--float)", cursor: "pointer" }}
        >
          <span style={{ fontSize: 13, color: fav ? "#fff" : COLORS.ink }}>{fav ? "♥" : "♡"}</span>
        </span>
      </div>
      <div style={{ padding: "10px 2px 0" }}>
        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 16, color: COLORS.ink }}>{displayName}</span>
        <div className="flex items-center" style={{ gap: 6, marginTop: 4, flexWrap: "wrap" }}>
          {/* 별점은 실제 데이터가 아니라서 표시하지 않는다(예시 수치 노출 방지 — 언급 수만 근거로 보여줌) */}
          <span style={{ fontSize: 12, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{displayCuisine}</span>
          {r.station && (
            <React.Fragment>
              <span style={{ color: COLORS.gray, fontSize: 12 }}>·</span>
              <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>🚇 {loc(r.station, "name", lang)}</span>
            </React.Fragment>
          )}
          {r.solo && (
            <span style={{ fontSize: 10.5, borderRadius: 999, padding: "2px 8px", background: COLORS.pinkSoft, color: COLORS.pink, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>🍽️ {soloLabel(lang)}</span>
          )}
          {r.spice > 0 && (
            <span style={{ fontSize: 10.5, borderRadius: 999, padding: "2px 8px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{"🌶️".repeat(r.spice)} {spiceLabel(r.spice, lang)}</span>
          )}
          {showRegion && (
            <React.Fragment>
              <span style={{ color: COLORS.gray, fontSize: 12 }}>·</span>
              <span style={{ fontSize: 12, color: COLORS.pink, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{displayRegion}</span>
            </React.Fragment>
          )}
        </div>
        <BigThreeBadges bigThree={r.bigThree} lang={lang} compact />
        <AwardBadges awards={r.awards} lang={lang} compact />
        <p style={{ marginTop: 4, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, color: COLORS.gray, lineHeight: 1.5 }}>{displaySummary}</p>
      </div>
    </button>
  );
}

function DetailScreen({ r, onBack, lang, fav, onToggleFav, onShowMentionInfo }) {
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  const displaySummary = loc(r, "summary", lang);
  const t = STRINGS[lang];
  const [menuItem, setMenuItem] = useState(null);
  const [marketOpen, setMarketOpen] = useState(false); // 시장 결제 안내 펼침 여부
  const [galleryView, setGalleryView] = useState(null); // 갤러리 크게 보기(사진 번호, null=닫힘)
  // 외국인은 네이버 지도를 쓰기 어려우므로, 외국어 모드에서는 구글 지도가 기본.
  // 구글 지도의 대중교통(transit) 모드로 "지금 위치에서 지하철·버스로 가는 법"을 바로 보여준다.
  const gQuery = encodeURIComponent(`${r.nameEn || r.name} ${REGION_LABELS.en[r.region] || r.region} Korea`);
  const gmapsTransit = `https://www.google.com/maps/dir/?api=1&destination=${gQuery}&travelmode=transit`;
  const isKo = lang === "ko";
  // 블로그 후기 섹션(유튜브 아래): 모은 출처 중 블로그 글만 골라 목록으로, 더 보기는 네이버 블로그 검색으로
  const blogSources = (r.sources || []).filter((s) => s.type === "blog");
  const naverBlogSearch = `https://search.naver.com/search.naver?ssc=tab.blog.all&query=${encodeURIComponent(r.name + " " + r.region)}`;
  return (
    // 바깥 틀은 고정, 안쪽만 스크롤 — 팝업(메뉴·갤러리)이 스크롤 위치와 무관하게
    // 항상 화면 전체를 덮도록 바깥 틀의 자식으로 둔다 (2026-07-22 구조 수정)
    <div className="absolute inset-0" style={{ background: COLORS.paper }}>
    <div className="absolute inset-0 overflow-y-auto">
      <div className="relative">
        {/* 이미지는 항상 정상 비율(16:9)로 통째로 보여준다. 쇼츠(세로)를 확대/잘라
            깨져 보이던 방식은 없앰(사용자 요청). 남는 공간은 같은 사진을 흐리게 깔아 채운다. */}
        <ThumbBox src={r.image} alt={displayName} radius={0} attribution={r.photoAttribution} attributionPos="top" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 40%)" }} />
        <button onClick={onBack} className="absolute flex items-center justify-center rounded-full" style={{ top: 16, left: 16, width: 34, height: 34, background: "var(--float)", color: COLORS.ink, border: "none" }}>‹</button>
        {/* 찜 버튼 — 쿠팡이츠처럼 사진 우상단 (사용자 요청) */}
        <button onClick={() => onToggleFav(r.id)} className="absolute flex items-center justify-center rounded-full" style={{ top: 16, right: 16, width: 34, height: 34, background: fav ? COLORS.pink : "var(--float)", color: fav ? "#fff" : COLORS.ink, border: "none", fontSize: 15 }}>{fav ? "♥" : "♡"}</button>
        <div className="absolute" style={{ bottom: -20, left: 20, right: 20, borderRadius: 22, padding: "12px 16px", background: COLORS.paper, boxShadow: "0 8px 24px rgba(23,23,26,0.14)" }}>
          <div className="flex items-center justify-between">
            <div>
              <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 18, color: COLORS.ink }}>{displayName}</div>
              <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{displayCuisine}</span>
            </div>
          </div>
        </div>
      </div>
      <div style={{ paddingTop: 40, paddingLeft: 20, paddingRight: 20, paddingBottom: 32 }}>
        {r.bigThree && r.bigThree.length > 0 && (
          <div style={{ marginBottom: 12 }}><BigThreeBadges bigThree={r.bigThree} lang={lang} /></div>
        )}
        {r.awards && r.awards.length > 0 && (
          <div style={{ marginBottom: 12 }}><AwardBadges awards={r.awards} lang={lang} /></div>
        )}
        {/* 쿠팡이츠식 정보 카드(사용자 요청 2026-07-22): 역·혼밥·매운맛 정보와 지도 버튼을
            한 카드에 모으고, 항목 사이는 얇은 구분선으로 정돈 */}
        <div style={{ marginBottom: 12, borderRadius: 16, padding: "2px 14px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
          {r.station && (
            <div className="flex items-center" style={{ gap: 8, padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <span style={{ fontSize: 14 }}>🚇</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>
                {loc(r.station, "name", lang)} <span style={{ color: COLORS.pink }}>({loc(r.station, "line", lang)})</span>
              </span>
              <span style={{ fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", marginLeft: "auto" }}>{t.nearestStation}</span>
            </div>
          )}
          {r.solo && (
            <div className="flex items-center" style={{ gap: 8, padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <span style={{ fontSize: 14 }}>🍽️</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{soloLabel(lang)}</span>
            </div>
          )}
          {r.spice > 0 && (
            <div style={{ padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
              <div className="flex items-center" style={{ gap: 8 }}>
                <span style={{ fontSize: 13 }}>{"🌶️".repeat(r.spice)}</span>
                <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{spiceLabel(r.spice, lang)}</span>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{spiceHint(lang)}</p>
            </div>
          )}
          {/* 한국 내 장소 정확도는 네이버 지도가 가장 좋으므로 모든 언어에서 네이버가 기본.
              구글 지도는 네이버 앱이 없는 사용자를 위한 보조 링크로 제공한다. */}
          <div className="flex" style={{ gap: 8, padding: "11px 0 4px" }}>
            <button
              onClick={() => openNaverMap(r.name + " " + r.region, "search")}
              className="flex items-center justify-center"
              style={{ flex: 1, gap: 6, borderRadius: 14, padding: "10px 0", background: COLORS.paper, border: `1px solid ${COLORS.border}` }}
            >
              <span style={{ fontSize: 13 }}>📍</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{t.naverMapView}</span>
            </button>
            <button
              onClick={() => openNaverMap(r.name + " " + r.region, "route")}
              className="flex items-center justify-center"
              style={{ flex: 1.3, gap: 6, borderRadius: 14, padding: "10px 0", background: COLORS.pink, border: `1px solid ${COLORS.pink}` }}
            >
              <span style={{ fontSize: 13 }}>🚇</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: "#fff" }}>{isKo ? t.directions : t.transitDirections}</span>
            </button>
          </div>
          {!isKo && (
            <p style={{ textAlign: "center", fontSize: 10, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", margin: "2px 0 4px" }}>
              {t.naverTip || STRINGS.en.naverTip}
            </p>
          )}
          <a
            href={gmapsTransit}
            target="_blank" rel="noopener noreferrer"
            style={{ display: "block", textAlign: "center", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", textDecoration: "underline", padding: "2px 0 10px" }}
          >
            🌐 {t.googleMapView}
          </a>
        </div>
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
          <button onClick={() => setMarketOpen(!marketOpen)} className="w-full text-left" style={{ marginBottom: 22, borderRadius: 16, padding: "14px 16px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}` }}>
            <div className="flex items-center" style={{ gap: 7 }}>
              <span style={{ fontSize: 14 }}>🧾</span>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.pink, letterSpacing: 0.5, flex: 1 }}>{marketGuide(lang).title}</span>
              <span className="shrink-0" style={{ transform: marketOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.pink }}>⌄</span>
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
            메뉴별 1:1 매칭은 아니지만 실제 음식·매장 분위기를 보여준다. 데이터 없으면 섹션 숨김. */}
        {r.gallery && r.gallery.length > 0 && (
          <React.Fragment>
            <SectionGap />
            <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>📸 {GALLERY_LABELS[lang] || GALLERY_LABELS.en}</span>
              <span style={{ fontSize: 10, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{GALLERY_HINTS[lang] || GALLERY_HINTS.en}</span>
            </div>
            <div className="flex" style={{ gap: 8, overflowX: "auto", WebkitOverflowScrolling: "touch", marginBottom: 12 }}>
              {r.gallery.map((g, i) => (
                <button key={i} onClick={() => setGalleryView(i)} className="shrink-0" style={{ padding: 0, border: "none", background: "transparent" }}>
                  <img src={g.src} alt="" loading="lazy" style={{ width: 132, height: 96, objectFit: "cover", borderRadius: 12, display: "block", background: COLORS.soft }} />
                </button>
              ))}
            </div>
          </React.Fragment>
        )}

        {r.menu && r.menu.length > 0 && (
          <React.Fragment>
            <SectionGap />
            <div className="flex items-center justify-between" style={{ marginBottom: 2 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{t.menuTitle}</span>
              {/* "사진을 누르면…" 안내는 실제 사진이 있는 메뉴가 있을 때만 표시 */}
              {r.menu.some((m) => !isPictogram(m.image)) && (
                <span style={{ fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.menuHint}</span>
              )}
            </div>
            {/* 쿠팡이츠식 메뉴 목록: 왼쪽 이름·설명, 오른쪽 사진 (사용자 요청) */}
            <div className="flex flex-col" style={{ marginBottom: 4 }}>
              {r.menu.map((item) => <MenuRow key={item.id} item={item} lang={lang} onOpen={setMenuItem} />)}
            </div>
            {/* 가격이 표시된 메뉴가 있으면 변동 가능 안내 (가격은 수집 시점 기준) */}
            {r.menu.some((m) => m.price != null) && (
              <p style={{ margin: "0 0 12px", fontSize: 10, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", textAlign: "right" }}>{MENU_PRICE_NOTES[lang] || MENU_PRICE_NOTES.en}</p>
            )}
            {/* 실제 메뉴 사진·가격은 저작권 문제 없이 네이버 페이지에서 보도록 안내 (사용자 결정) */}
            <button
              onClick={() => openNaverMenuPage(r)}
              className="flex items-center justify-center w-full"
              style={{ gap: 7, borderRadius: 14, padding: "11px 0", background: r.naverPlaceId ? "#03C75A" : COLORS.soft, border: `1px solid ${r.naverPlaceId ? "#03C75A" : COLORS.border}` }}
            >
              <span style={{ fontSize: 13 }}>📷</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: r.naverPlaceId ? "#fff" : COLORS.ink }}>{menuNaverLabel(lang)}</span>
            </button>
          </React.Fragment>
        )}

        <SectionGap />
        <div className="flex items-center" style={{ gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.pink, letterSpacing: 0.5 }}>{t.summaryTitle}</span>
          {/* 블로그는 일반/협찬(추정)으로 나눠 표시, 유튜브는 그대로 (사용자 요청 2026-07-23) */}
          <BlogSplitChips r={r} lang={lang} />
          <span style={{ borderRadius: 999, padding: "2px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, background: "rgba(255,0,0,0.08)", color: "#FF0000" }}>▶ {fmtCount(r.ytCount)}</span>
          <button onClick={onShowMentionInfo} style={{ width: 20, height: 20, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontSize: 11, fontWeight: 700, padding: 0 }}>ⓘ</button>
        </div>
        <div style={{ marginBottom: t.dataNote ? 8 : 0, borderRadius: 16, padding: 16, background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
          <ClampText text={displaySummary} lang={lang} lines={5} style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13.5, lineHeight: 1.7, color: COLORS.ink }} />
        </div>
        {t.dataNote && (
          <p style={{ marginBottom: 0, fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.dataNote}</p>
        )}

        {/* 실제 유튜브 영상 목록 (유튜브 키가 연결돼 데이터가 있을 때만 표시).
            예전의 예시(가짜) 인플루언서 목록을 실제 영상으로 대체. */}
        {(r.featuredVideo || (r.videos && r.videos.length > 0)) && (
          <React.Fragment>
            <SectionGap />
            <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
              <span style={{ color: COLORS.pink, fontSize: 13 }}>▶</span>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.pink, letterSpacing: 0.5 }}>{t.influencerTitle}</span>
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
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.ink, letterSpacing: 0.5 }}>{blogSection(lang).title}</span>
        </div>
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

        <SectionGap />
        <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.ink, letterSpacing: 0.5 }}>{t.faqTitle}</span>
        </div>
        <div className="flex flex-col" style={{ gap: 8 }}>
          {r.faqs.map((f, i) => <FaqItem key={i} faq={f} />)}
        </div>

        {/* '블로그·유튜브 후기' 모음 섹션은 삭제(2026-07-22 사용자 결정) —
            유튜브 영상은 ▶ 섹션, 블로그 글은 ✎ 섹션이 각각 보여주므로 중복이었음 */}
      </div>
      </div>
      {menuItem && <MenuDetailScreen item={menuItem} restaurant={r} lang={lang} onClose={() => setMenuItem(null)} />}
      {/* 갤러리 크게 보기: 탭하면 닫힘, ‹ › 로 이전·다음 사진 */}
      {galleryView !== null && r.gallery && r.gallery[galleryView] && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.88)", zIndex: 50 }} onClick={() => setGalleryView(null)}>
          <img src={r.gallery[galleryView].src} alt="" style={{ maxWidth: "94%", maxHeight: "76%", borderRadius: 14, objectFit: "contain" }} onClick={(e) => e.stopPropagation()} />
          <button onClick={() => setGalleryView(null)} className="absolute flex items-center justify-center rounded-full" style={{ top: 18, right: 18, width: 34, height: 34, background: "rgba(255,255,255,0.16)", color: "#fff", border: "none", fontSize: 15 }}>✕</button>
          {r.gallery.length > 1 && (
            <React.Fragment>
              <button onClick={(e) => { e.stopPropagation(); setGalleryView((galleryView - 1 + r.gallery.length) % r.gallery.length); }} className="absolute flex items-center justify-center rounded-full" style={{ left: 12, top: "50%", transform: "translateY(-50%)", width: 36, height: 36, background: "rgba(255,255,255,0.16)", color: "#fff", border: "none", fontSize: 17 }}>‹</button>
              <button onClick={(e) => { e.stopPropagation(); setGalleryView((galleryView + 1) % r.gallery.length); }} className="absolute flex items-center justify-center rounded-full" style={{ right: 12, top: "50%", transform: "translateY(-50%)", width: 36, height: 36, background: "rgba(255,255,255,0.16)", color: "#fff", border: "none", fontSize: 17 }}>›</button>
            </React.Fragment>
          )}
          <div className="absolute" style={{ bottom: 22, left: 0, right: 0, textAlign: "center" }}>
            <span style={{ fontSize: 10.5, color: "rgba(255,255,255,0.75)", fontFamily: "'Noto Sans KR', sans-serif" }}>
              {galleryView + 1} / {r.gallery.length}
              {r.gallery[galleryView].authorName ? " · © " + r.gallery[galleryView].authorName : ""}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  // 기본은 "전국 전체" — 비건처럼 지역이 몇 곳뿐인 테마도 바로 보이도록 (사용자 결정)
  const [region, setRegion] = useState("all");
  const [locatedRegion, setLocatedRegion] = useState(null); // 내위치 버튼으로 찾은 동네
  const [category, setCategory] = useState("all"); // 전체 / 음식 / 디저트·카페 / 테마
  const [brandSheet, setBrandSheet] = useState(null); // 치킨 브랜드 시트 (CHICKEN_BRANDS 항목)
  const [sortBy, setSortBy] = useState("blog"); // 인기순 정렬 기준: 블로그 / 유튜브
  // 찜(즐겨찾기): 휴대폰(localStorage)에 저장돼 앱을 껐다 켜도 유지 — 쿠팡이츠식 (사용자 요청)
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem("kfood-favorites") || "[]"); } catch (e) { return []; }
  });
  const [favOnly, setFavOnly] = useState(false); // ♥ 버튼: 찜한 곳만 모아보기
  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem("kfood-favorites", JSON.stringify(next)); } catch (e) {}
      return next;
    });
  };
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [langOpen, setLangOpen] = useState(false); // 언어 선택 시트 열림 여부
  const [mentionInfo, setMentionInfo] = useState(false); // 언급 수 설명 시트 (ⓘ)
  const [guideOpen, setGuideOpen] = useState(false); // ✈️ 공항 도착 가이드 열림 여부
  const [catOpen, setCatOpen] = useState(false); // 카테고리 격자 시트 열림 여부('전체'를 누르면 열림)
  const [regionOpen, setRegionOpen] = useState(false); // 지역 선택 시트 열림 여부
  const [regionCity, setRegionCity] = useState(null); // 시트 안에서 고른 시·도 (null이면 시·도 목록 단계)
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
  const t = STRINGS[lang];

  const loadRestaurants = () => {
    setLoadError(false);
    setRestaurants(null);
    fetch("/api/restaurants")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setRestaurants(data.restaurants);
        setLiveInfo(data.live);
      })
      .catch(() => setLoadError(true));
  };

  const locate = () => {
    if (!navigator.geolocation) { setLocating(false); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const near = nearestRegion(pos.coords.latitude, pos.coords.longitude);
        setRegion(near);
        setLocatedRegion(near);
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 5000 }
    );
  };

  // 시작 화면은 전국 전체가 기본 — 내위치는 ⟳ 버튼을 눌렀을 때만 찾는다
  useEffect(() => { loadRestaurants(); }, []);

  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;
  const allRestaurants = restaurants || [];
  const searchResults = isSearching
    ? allRestaurants.filter(
        (r) =>
          r.name.includes(trimmed) ||
          r.cuisine.includes(trimmed) ||
          r.region.includes(trimmed) ||
          (r.nameEn && r.nameEn.toLowerCase().includes(trimmed.toLowerCase())) ||
          (r.cuisineEn && r.cuisineEn.toLowerCase().includes(trimmed.toLowerCase())) ||
          (r.nameJa && r.nameJa.includes(trimmed)) ||
          (r.nameZh && r.nameZh.includes(trimmed)) ||
          (r.cuisineJa && r.cuisineJa.includes(trimmed)) ||
          (r.cuisineZh && r.cuisineZh.includes(trimmed))
      )
    : [];
  // 지역(또는 검색어)으로 거른 다음, 선택된 분류(음식/디저트)로 한 번 더 거른다
  const byCategory = (r) => {
    if (category === "all") return true;
    // 🏆 3대 맛집: bigThree 목록(예: "전국 3대 빵집")에 오른 곳만
    if (category === "big3") return (r.bigThree || []).length > 0;
    // 쿠팡이츠식 음식 장르(치킨·찜/탕·구이…)는 요리 종류·상호명 키워드로 거른다
    if (GENRE_RE[category]) return GENRE_RE[category].test((r.cuisine || "") + " " + (r.name || ""));
    return (r.category || "food") === category || (r.themes || []).includes(category);
  };
  // 카테고리 타일 사진(쿠팡이츠 벤치마킹, 사용자 요청 2026-07-22):
  // 각 분류·테마에서 블로그 언급 1위 가게의 실제 사진을 타일 아이콘으로 쓴다.
  // 픽토그램(/img/…)뿐인 경우는 제외하고, 사진이 없으면 이모지로 폴백.
  const categoryTileImage = (key) => {
    if (!allRestaurants || key === "all") return null;
    const match = allRestaurants
      .filter((r) => key === "big3" ? (r.bigThree || []).length > 0 : ((r.category || "food") === key || (r.themes || []).includes(key)))
      .filter((r) => r.image && !r.image.startsWith("/img/"))
      .sort((a, b) => (b.blogCount || 0) - (a.blogCount || 0))[0];
    return match ? match.image : null;
  };
  // "city:서울키" 형태면 시·도 전체 선택 — 그 시·도의 모든 동네가 결과에 포함된다 (사용자 요청 2026-07-22)
  const isCityRegion = typeof region === "string" && region.startsWith("city:");
  const cityRegionKey = isCityRegion ? region.slice(5) : null;
  // 현재 선택된 동(또는 시·도)이 속한 시·도와, 그 시·도의 동 목록 (칩 줄에 표시)
  const currentCity = isCityRegion
    ? (REGION_TREE.find((c) => c.key === cityRegionKey) || REGION_TREE[0])
    : (REGION_TREE.find((c) => c.districts.some((d) => d.dongs.includes(region))) || REGION_TREE[0]);
  const cityDongs = region === "all" ? [] : currentCity.districts.flatMap((d) => d.dongs);
  const cityDongSet = new Set(cityDongs);
  const base = isSearching
    ? searchResults
    : region === "all"
      ? allRestaurants
      : isCityRegion
        ? allRestaurants.filter((r) => cityDongSet.has(r.region))
        : allRestaurants.filter((r) => r.region === region);
  // 인기순 정렬: 블로그 언급 수 또는 유튜브 언급 수 많은 순 (사용자가 고름)
  // 블로그순 정렬은 협찬을 뺀 '일반 언급 수'(blogOrganic) 기준 — 광고로 순위가 부풀지 않게 (사용자 요청)
  const sortVal = (x) => sortBy === "youtube" ? (x.ytCount || 0) : (x.blogOrganic != null ? x.blogOrganic : (x.blogCount || 0));
  // 등급 우선 정렬(레드>그린>블랙>수집 중), 같은 등급 안에서는 인기순
  const list = base.filter(byCategory).filter((r) => !favOnly || favorites.includes(r.id)).slice().sort((a, b) =>
    ((GRADE_WEIGHT[b.grade] || 0) - (GRADE_WEIGHT[a.grade] || 0)) || (sortVal(b) - sortVal(a)));
  const isMockData = restaurants !== null && !liveInfo.blog && !liveInfo.youtube;

  return (
    <div className="app-frame mx-auto relative overflow-hidden flex flex-col" style={{ width: 390, height: 780, maxWidth: "100%", background: COLORS.paper, borderRadius: 40, boxShadow: "0 20px 60px rgba(23,23,26,0.25)", border: `1px solid ${COLORS.border}`, fontFamily: "'Noto Sans KR', sans-serif" }}>
      <div className="shrink-0" style={{ padding: "20px 18px 14px", background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}` }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
          {/* 로고 위, 설명 문구 아래로 세로 배치 — ✈️ 버튼과 나란히 둬도 3줄로 깨지지 않게.
              긴 언어는 한 줄로 자르고 …로 표시 (minWidth:0 + ellipsis) */}
          <div className="flex flex-col" style={{ minWidth: 0, marginRight: 10 }}>
            <div className="flex items-baseline" style={{ gap: 4 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 21, color: COLORS.ink }}>K</span>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 21, color: COLORS.pink }}>Food</span>
            </div>
            <span style={{ fontSize: 10, color: COLORS.gray, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%", marginTop: 1 }}>{t.tagline}</span>
          </div>
          <div className="flex items-center shrink-0" style={{ gap: 6 }}>
            {/* ✈️ 공항 도착 가이드 — 갓 도착한 관광객이 바로 알아보도록 눈에 띄는 분홍 버튼 */}
            <button
              onClick={() => setGuideOpen(true)}
              title={arrivalLabel(lang)}
              className="flex items-center"
              style={{ gap: 4, height: 28, borderRadius: 999, padding: "0 11px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.pink}`, color: COLORS.pink, fontSize: 11, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}
            >
              ✈️ {arrivalLabel(lang)}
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
              style={{ gap: 5, borderRadius: 999, padding: "5px 11px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontSize: 11, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}
            >
              {/* 어느 언어 사용자든 알아보도록 버튼 표기는 영어 "Language"로 고정 */}
              🌐 Language <span style={{ fontSize: 8, color: COLORS.gray }}>▼</span>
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
        {/* 쿠팡이츠 벤치마킹(사용자 요청): 작은 사진 + 아래 잔잔한 이름. 테두리 상자 없이
            사진만 살짝 둥글게 — 선택된 것만 가는 링과 빨간 글씨로 표시. 1줄=메뉴, 2줄=테마 */}
        <div style={{ marginBottom: 10, display: "flex", flexDirection: "column", gap: 10 }}>
          {CATEGORY_ROWS.map((row, ri) => (
            <div key={ri} className="flex" style={{ gap: 8, overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              {row.map((key) => {
                const c = CATEGORIES.find((x) => x.key === key);
                const sel = category === key;
                // 누끼(투명 배경) 3D 아이콘 사용 — MS 플루언트 이모지(MIT, 상업적 사용 가능).
                // 교체하려면 public/caticons/<key>.png 파일만 바꾸면 됨 (2026-07-22 사용자 선택 1안)
                const img = "/caticons/" + key + ".png";
                return (
                  <button
                    key={key}
                    onClick={() => setCategory(key)}
                    className="shrink-0 flex flex-col items-center"
                    style={{ minWidth: 60, gap: 4, background: "transparent", border: "none", padding: 0 }}
                  >
                    <div className="flex items-center justify-center" style={{ width: 46, height: 46, borderRadius: 12, overflow: "hidden", fontSize: 20, background: "transparent", border: sel ? `1.5px solid ${COLORS.pink}` : "1.5px solid transparent" }}>
                      {img ? <img src={img} alt="" style={{ width: "86%", height: "86%", objectFit: "contain" }} /> : c.emoji}
                    </div>
                    <span style={{ fontSize: 10, fontWeight: sel ? 800 : 500, color: sel ? COLORS.pink : COLORS.ink, whiteSpace: "nowrap", fontFamily: "'Noto Sans KR', sans-serif" }}>
                      {categoryLabel(key, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* 지역 선택(📍+⟳)과 인기순 정렬을 한 줄로 정돈 — 왼쪽·오른쪽으로 나눠 배치해
            줄 수를 줄이고 위아래 리듬을 맞춘다(사용자 요청: 헤더 정돈). 좁은 언어에선 가로 스크롤. */}
        <div className="flex items-center" style={{ gap: 6, overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
          {!isSearching && (
            <React.Fragment>
              {/* 시·도 선택 버튼 — 언어 시트처럼 큰 버튼 시트가 열린다 */}
              <button
                onClick={() => { setRegionOpen(true); setRegionCity(null); }}
                className="shrink-0 flex items-center"
                style={{ gap: 4, borderRadius: 999, padding: "6px 12px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: COLORS.pinkSoft, border: `1px solid ${COLORS.pink}`, color: COLORS.pink, whiteSpace: "nowrap" }}
              >
                📍 {region === "all" ? regionBtnLabel(lang) : areaLabel(currentCity, lang)} <span style={{ fontSize: 8 }}>▼</span>
              </button>
              {/* 내위치 버튼은 지역 기능이라 📍 바로 옆에 둔다 */}
              <button
                onClick={locate}
                title={t.locateTitle}
                className="shrink-0 flex items-center justify-center"
                style={{ width: 30, height: 30, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontSize: 14 }}
              >
                <span style={{ display: "inline-block", animation: locating ? "spin 0.8s linear infinite" : "none" }}>⟳</span>
              </button>
            </React.Fragment>
          )}
          <div style={{ flex: 1, minWidth: 8 }} />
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
              <span style={{ fontSize: 10, color: sortBy === o.key ? "#fff" : o.brand }}>{o.emoji}</span>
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
        </div>

        {/* 지역을 고른 경우에만 동네 칩 줄이 따로 나타난다 — 한 줄 전체를 써서 칩이 넉넉히 보임 */}
        {!isSearching && region !== "all" && (
          <div className="flex" style={{ gap: 8, overflowX: "auto", marginTop: 10, WebkitOverflowScrolling: "touch" }}>
            <button id="region-chip-all" onClick={() => setRegion("all")} className="shrink-0" style={{ borderRadius: 999, padding: "6px 14px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: "transparent", color: COLORS.gray, border: `1px solid ${COLORS.border}` }}>
              🌏 {allRegionLabel(lang)}
            </button>
            {cityDongs.map((rg) => (
              <button key={rg} id={"region-chip-" + rg} onClick={() => setRegion(rg)} className="shrink-0" style={{ borderRadius: 999, padding: "6px 14px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: region === rg ? COLORS.ink : "transparent", color: region === rg ? COLORS.paper : COLORS.gray, border: `1px solid ${region === rg ? COLORS.ink : COLORS.border}` }}>
                {regionLabel(rg, lang)}{locatedRegion === rg ? t.myLocationSuffix : ""}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* 헤더 줄 수가 바뀌어도 목록이 남은 공간을 자동으로 채우도록 flex 사용 */}
      <div className="relative overflow-y-auto" style={{ padding: "16px 16px 0", flex: 1, minHeight: 0, background: COLORS.paper }}>
        {isMockData && (
          <p style={{ fontSize: 10.5, color: COLORS.pink, background: COLORS.pinkSoft, borderRadius: 10, padding: "7px 12px", marginBottom: 12, fontFamily: "'Noto Sans KR', sans-serif" }}>
            {t.mockNotice}
          </p>
        )}
        {loadError ? (
          <div style={{ textAlign: "center", marginTop: 60 }}>
            <p style={{ fontSize: 13, color: COLORS.gray, marginBottom: 14, lineHeight: 1.6 }}>{t.loadError}</p>
            <button onClick={loadRestaurants} style={{ borderRadius: 999, padding: "8px 20px", background: COLORS.pink, color: "#fff", border: "none", fontSize: 13, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.retry}</button>
          </div>
        ) : restaurants === null ? (
          <div style={{ textAlign: "center", marginTop: 60 }}>
            <span style={{ display: "inline-block", fontSize: 22, color: COLORS.pink, animation: "spin 0.8s linear infinite" }}>⟳</span>
            <p style={{ fontSize: 13, color: COLORS.gray, marginTop: 10 }}>{t.loading}</p>
          </div>
        ) : (
          <React.Fragment>
            {isSearching && (
              <p style={{ fontSize: 11.5, color: COLORS.gray, marginBottom: 10, fontFamily: "'Noto Sans KR', sans-serif" }}>
                {t.searchResultPrefix}{trimmed}{t.searchResultSuffix}{list.length}{t.searchResultUnit}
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
                      <span style={{ fontSize: 9.5, fontWeight: 600, color: COLORS.ink, whiteSpace: "nowrap", fontFamily: "'Noto Sans KR', sans-serif" }}>
                        {lang === "ko" ? b.ko : b.en}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* 등급 범례 — 색 테두리가 무슨 뜻인지 한 줄로 (가로 스크롤, 12개 언어) */}
            {!isSearching && list.length > 0 && (
              <div className="flex items-center" style={{ gap: 6, overflowX: "auto", WebkitOverflowScrolling: "touch", marginBottom: 12, paddingBottom: 2 }}>
                {["red", "green", "black"].map((g) => (
                  <span key={g} className="shrink-0 flex items-center" style={{ gap: 5, borderRadius: 999, padding: "4px 10px", fontSize: 9.5, fontWeight: 700, background: COLORS.soft, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap" }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: GRADE_COLORS[g], display: "inline-block" }} />
                    {gradeLabel(g, lang)}
                  </span>
                ))}
              </div>
            )}
            {list.length === 0 ? (
              <p style={{ textAlign: "center", marginTop: 40, fontSize: 13, color: COLORS.gray, padding: "0 20px", lineHeight: 1.6 }}>
                {favOnly ? favEmptyLabel(lang) : isSearching ? t.noResults : t.noRegionData}
              </p>
            ) : (
              list.map((r) => GRADE_COLORS[r.grade]
                ? <RestaurantCard key={r.id} r={r} onOpen={setSelected} showRegion={isSearching || region === "all" || isCityRegion} lang={lang} fav={favorites.includes(r.id)} onToggleFav={toggleFavorite} />
                : <CompactCard key={r.id} r={r} onOpen={setSelected} showRegion={isSearching || region === "all" || isCityRegion} lang={lang} />)
            )}
          </React.Fragment>
        )}
      </div>
      {selected && <DetailScreen r={selected} onBack={() => setSelected(null)} lang={lang} fav={favorites.includes(selected.id)} onToggleFav={toggleFavorite} onShowMentionInfo={() => setMentionInfo(true)} />}
      {guideOpen && <ArrivalGuideScreen lang={lang} onClose={() => setGuideOpen(false)} />}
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
                  onClick={() => { setRegion("all"); setRegionOpen(false); }}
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
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, paddingBottom: 8 }}>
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
                          <span style={{ display: "block", fontSize: 10, fontWeight: 400, color: COLORS.gray, marginTop: 2 }}>{COMING_SOON[lang] || COMING_SOON.en}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </React.Fragment>
            ) : (
              (() => {
                const city = REGION_TREE.find((c) => c.key === regionCity) || REGION_TREE[0];
                return (
                  <React.Fragment>
                    {/* 2단계: 구별로 묶은 동 선택 */}
                    <button onClick={() => setRegionCity(null)} className="flex items-center" style={{ gap: 6, marginBottom: 12, fontWeight: 800, fontSize: 15, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>
                      <span style={{ fontSize: 17 }}>‹</span> 📍 {areaLabel(city, lang)}
                    </button>
                    {/* 시·도 전체 선택 — 동까지 안 들어가고 "서울 전체"처럼 통째로 보기 (사용자 요청) */}
                    <button
                      onClick={() => { setRegion("city:" + city.key); setRegionOpen(false); setRegionCity(null); }}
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
                    {city.districts.map((d) => (
                      <div key={d.name} style={{ marginBottom: 12 }}>
                        <p style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.gray, margin: "0 0 6px", fontFamily: "'Noto Sans KR', sans-serif" }}>{areaLabel(d, lang)}</p>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                          {d.dongs.map((dong) => (
                            <button
                              key={dong}
                              onClick={() => { setRegion(dong); setRegionOpen(false); setRegionCity(null); }}
                              style={{
                                padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                                fontFamily: "'Noto Sans KR', sans-serif",
                                background: region === dong ? COLORS.pink : COLORS.soft,
                                color: region === dong ? "#fff" : COLORS.ink,
                                border: `1px solid ${region === dong ? COLORS.pink : COLORS.border}`,
                              }}
                            >
                              {regionLabel(dong, lang)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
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
                const active = category === c.key;
                return (
                  <button
                    key={c.key}
                    onClick={() => { setCategory(c.key); setCatOpen(false); }}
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
                {lang !== "ko" && <p style={{ fontSize: 11, color: COLORS.gray, margin: "2px 0 0" }}>{brandSheet.ko}</p>}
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
            <div className="flex" style={{ gap: 8, borderRadius: 14, padding: "12px 14px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}` }}>
              <span style={{ fontSize: 13, flexShrink: 0 }}>💡</span>
              <p style={{ fontSize: 11.5, color: COLORS.ink, lineHeight: 1.6, margin: 0, fontFamily: "'Noto Sans KR', sans-serif" }}>{mentionInfoText(lang).note}</p>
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
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, paddingBottom: 8 }}>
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
