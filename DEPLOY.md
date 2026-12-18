# 정우의 성경 — 올리는 곳 두 군데 (2026-12-18)

같은 코드를 두 곳에 올려요. 코드는 똑같고, **주소**를 보고 앱이 스스로 테스트인지 진짜인지 알아요.

| | 테스트 앱 (제이쌤 폰) | 진짜 앱 (주변 지인) |
| --- | --- | --- |
| 주소 | https://raingruv-bot.github.io/jungwoo-bible-test/ | https://raingruv-bot.github.io/jungwoo-bible/ |
| 깃허브 저장소 | `raingruv-bot/jungwoo-bible-test` 의 `main` | `raingruv-bot/jungwoo-bible` 의 `main` |
| 홈 화면 이름 | 성경 테스트 (아이콘 아래 빨간 TEST 띠) | 정우 성경 |
| 화면 표시 | 맨 위 가운데 작은 빨간 "테스트" | 없음 |
| 메모·형광펜·마이노트 | 테스트 앱 것만 따로 | 진짜 앱 것만 따로 |
| 검색 엔진 | 안 나오게 막음 | 그대로 |

## 순서

1. **개발**: `raingruv-bot/jungwoo-bible`의 `dev` 갈래(또는 그때그때 만든 갈래)에서 고쳐요.
2. **폰 테스트**: 그 내용을 `jungwoo-bible-test` 저장소의 `main`에 올려요 → 1~2분 뒤 테스트 주소에 나와요.
   - 폰에서 테스트 주소를 열고 "홈 화면에 추가"하면 "성경 테스트" 앱이 하나 더 생겨요.
   - CHECKLIST.md 목록으로 확인해요.
3. **주변 배포**: 테스트가 괜찮으면 `jungwoo-bible`의 `main`에 합쳐요(제이쌤 허락이 있을 때만).

## 왜 따로 저장되나요

두 주소는 같은 사이트(`raingruv-bot.github.io`) 안이라, 그냥 두면 폰 저장 공간을 같이 써요. 그래서 테스트 앱은

- 폰 저장(localStorage) 이름 앞에 `test:`를 붙여요 → 메모·형광펜·마이노트·읽던 자리·최근 검색이 따로예요.
- 오프라인 저장 이름이 `jwb-test-v1`이에요(진짜 앱은 `jeongwoo-bible-v1`) → 업데이트할 때 서로의 저장을 지우지 않아요.

이 구분은 `index.html` 위쪽의 `IS_TEST`, `sw.js` 맨 위의 `CACHE_PREFIX`가 해요.
저장소 이름(`jungwoo-bible-test`)을 바꾸면 이 두 곳도 같이 바꿔야 해요.

## 테스트 앱만 쓰는 파일

`manifest-test.webmanifest`, `icon-192-test.png`, `icon-512-test.png`, `apple-touch-icon-test.png`
(진짜 앱 저장소에 같이 있어도 진짜 앱은 쓰지 않아요.)

## 알아 둘 것

- 두 저장소 모두 **공개**예요. 주소를 아는 사람은 테스트 앱도 열 수 있어요(검색에는 안 나와요).
- 테스트 앱의 메모는 진짜 앱으로 옮겨지지 않아요. 테스트용 메모는 버려도 되는 것만 써 주세요.
