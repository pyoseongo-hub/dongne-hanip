// 📦 blog-data.json을 **한 가지 모양으로만** 저장한다.
//
// 왜 이 파일이 생겼나 (2026-08-07에 찾았다):
//   같은 파일을 두 스크립트가 서로 다른 들여쓰기로 쓰고 있었다 —
//   regrade는 `JSON.stringify(…, null, 2)`, verify-blog-counts는 `null, 1`.
//   그래서 **둘이 번갈아 돌 때마다 353,058줄이 통째로 다시 쓰였다.** 내용은 한 글자도
//   안 바뀌었는데도 그렇다(실측: 바뀐 항목 0건, 파일 크기만 11.2MB ↔ 10.3MB로 오갔다).
//
//   이게 만든 실제 피해:
//   · **푸시가 계속 거절된다.** 두 워크플로가 같은 브랜치에 밀면 파일 전체가 충돌한다.
//     2026-08-05에 verify가 33분 계산해 놓고 이 자리에서 통째로 버린 적이 있다.
//   · **아무 일도 안 한 회차가 커밋으로 남는다.** 한도를 다 써서 0건을 처리한 회차도
//     "1 file changed, 353058 insertions" 커밋을 남겨 **겉보기엔 일한 것처럼 보인다.**
//   · 커밋마다 저장소에 900KB씩 쌓인다.
//
//   → 저장은 여기 한 곳으로 모은다. 들여쓰기 2칸 + 끝에 줄바꿈으로 통일한다.
//     내용이 안 바뀐 회차는 파일도 안 바뀌므로 워크플로의
//     `git diff --cached --quiet`가 "바뀐 게 없음 — 커밋 생략"으로 알아서 걸러 준다.
//
// ⚠️ 새로 blog-data.json을 쓰는 스크립트를 만들면 **반드시 이걸 쓸 것.**
//    직접 writeFileSync를 부르면 같은 사고가 그대로 되살아난다.
import fs from "node:fs";

/** blog-data.json 저장 — 모양을 고정한다. 다른 데서 JSON.stringify를 직접 쓰지 말 것. */
export function saveBlogData(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
