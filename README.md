# nblocks

큐비(숫자 블록)와 글자콩(알파벳 친구)이랑 놀면서 배우는 4~8세용 숫자·알파벳 놀이 사이트.
정적 HTML/CSS/JS만 사용하며 GitHub Pages에 그대로 올릴 수 있습니다. 서버, 회원가입, 광고는 없습니다.

![구조](docs/structure.png)

## 페이지

| 구분 | 파일 | 내용 |
|---|---|---|
| 아이 | `index.html` | 홈, 놀이 5개 타일 |
| 아이 | `numbers.html` | 만들기(큐비 10 = 기차 1), 더하기·빼기 단계 표시, 세기 놀이 |
| 아이 | `letters.html` | 글자 듣기, 단어 만들기, 따라 쓰기(획 순서대로 채워짐)·혼자 써 보기(채점), 찾기 놀이 |
| 아이 | `play.html` | 풍선 터뜨리기 (기본 '느긋하게', 속도 자동 조절) |
| 아이 | `subway.html` | (상단 '탈것' 메뉴) 수도권 지하철 노선도: 출발·도착역 고르기(이름·초성 검색, 지도 누르기, 가고 싶은 곳), 갈아타는 길 여러 개 중 고르기, 들렀다 갈 역, 꼬마 열차 운행·역 안내 음성, 갈아타는 역에서 노선 직접 고르기, 노선 도장 |
| 아이 | `elevator.html` | 아파트 엘리베이터(B2~15층): 층 버튼·열림/닫힘, 층 세는 소리, 밖에서 보기(아파트 단면)·안에서 보기(유리창으로 층이 지나감, 문 열리면 그 층 복도), 손님 태우기·계산 손님 |
| 아이 | `stickers.html` | 스티커 도감 46종 |
| 보호자 | `parents.html` | 기록, 나이 설정, 함께하기 카드, 프리미엄, 설정 |
| 보호자 | `worksheet.html` | A4 인쇄 학습지 |
| 공통 | `policy.html` | 사업자 정보, 이용약관, 개인정보처리방침, 환불 안내 (초안) |

- 아이 화면에는 가격이나 구매 버튼이 없고, 잠긴 기능에는 자물쇠만 표시합니다.
- 보호자 화면은 곱셈 문제로 확인한 뒤 열립니다. 확인 상태는 브라우저 탭을 닫으면 사라집니다.
- 기록은 `localStorage` 키 `nblocks.v1`에만 저장하며, 외부로 보내지 않습니다.
- 음성은 브라우저 내장 `speechSynthesis`, 효과음은 `WebAudio`를 씁니다.

## 로컬 실행

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## 배포 (GitHub Pages)

저장소 Settings → Pages → Source를 `Deploy from a branch`로 두고, 브랜치와 `/ (root)` 폴더를 고릅니다.
PWA(`manifest.webmanifest`, `sw.js`)는 https에서만 동작합니다. 파일을 바꾸면 `sw.js`의 `VERSION`을 올려 주세요.

## 수익화 설정

> 지금은 `config.js`의 `OPEN_ALL: true`로 모든 프리미엄 기능을 무료로 열어 두었습니다. 판매를 시작할 때 `false`로 바꾸세요.

1. `config.js`의 `PRICE_TEXT`(가격 문구)와 `PAYMENT_URL`(결제 페이지 링크)을 채웁니다. `PAYMENT_URL`이 비어 있으면 보호자 화면에 "판매 준비 중"으로 표시됩니다.
2. 구매 코드를 만듭니다.
   ```bash
   python3 tools/make_codes.py 50
   ```
   - 코드 원본은 `codes.csv`에 쌓입니다. 이 파일은 `.gitignore`에 들어 있으므로 커밋하지 마세요.
   - 출력된 해시 목록을 `config.js`의 `CODE_HASHES`에 붙여 넣습니다.
3. `config.js`의 `BUSINESS`(상호·대표자·사업자등록번호·통신판매업 신고번호·주소·연락처)를 채웁니다. 모든 페이지 아래쪽과 `policy.html`에 표시되며, 결제사 심사 항목입니다.
4. `policy.html`을 전문가에게 검토받은 뒤 맨 위 '초안' 안내를 지웁니다.
5. 결제한 사람에게 코드를 하나씩 보냅니다. 보호자 화면에서 코드를 입력하면 프리미엄이 열립니다.

> 코드 검사는 브라우저 안에서만 이루어지므로, 개발자 도구를 쓰면 우회할 수 있습니다. 확실히 막으려면 서버 검증(예: 결제사 웹훅과 서버리스 함수)이 필요합니다.

## 따라 쓰기 획 데이터

`assets/glyphs.js`의 영어 대·소문자와 숫자 획 데이터(100×100 상자, 쓰는 순서대로)와 따라 쓰기 방식(빨간 시작점 → 정해진 방향으로 손가락이 닿은 만큼 채워짐)은 kids-lab의 `shared/glyphs.js`, `shared/trace.js`를 옮겨 온 것입니다.

## 지하철 노선 데이터

`assets/subway.json`(노선 25개, 역 662개)은 OpenStreetMap 기반 데이터로, **© OpenStreetMap contributors, ODbL 1.0** 입니다. npm 패키지 `korea-mcp`(MIT)의 `data/subway.json`을 받아 `tools/build_subway.py`로 가공했습니다(급행 간선 제외, 이름이 같은 서로 다른 역 분리: 5호선/경의·중앙선 `양평`, 2호선/경의·중앙선 `신촌`).

- ODbL에 따라 출처 표시를 지도 아래와 이 문서에 두었고, 가공한 `assets/subway.json`도 같은 ODbL로 배포됩니다.
- 지도는 위경도를 도심이 넓어지게 변환해 직접 그린 그림이며, 공식 노선도 디자인을 옮기지 않았습니다. 실제 위치·운행(급행, 시간, 운행 구간)과 다를 수 있습니다.
- 노선 색은 데이터에 들어 있는 값을 씁니다(자기부상철도만 데이터에 색이 없어 임의 지정).
- 탄 노선·가 본 역 기록은 `localStorage` 키 `nblocks.subway`에만 저장합니다.

```bash
npm pack korea-mcp && tar xzf korea-mcp-*.tgz
python3 tools/build_subway.py --src package/data/subway.json
```

## 글꼴

| 글꼴 | 용도 | 라이선스 |
|---|---|---|
| Pretendard | 본문 | OFL |
| Jua | 한글 제목 | OFL |
| Fredoka | 숫자, 영문, 버튼 | OFL |
| Andika | 알파벳 | OFL |

라이선스 전문은 `assets/fonts/licenses/`에 있습니다. 용량을 줄이려고 사이트에 쓰는 글자(역 이름 포함)만 서브셋했습니다. 문구를 바꾼 뒤에는 다시 만들어야 합니다.

```bash
pip install fonttools brotli
python3 tools/build_fonts.py \
  --pretendard PretendardVariable.ttf \
  --jua-dir     <@fontsource/jua>/files \
  --fredoka-dir <@fontsource/fredoka>/files \
  --andika-dir  <@fontsource/andika>/files
```

원본 글꼴은 `npm pack pretendard @fontsource/jua @fontsource/fredoka @fontsource/andika`로 받을 수 있습니다.

## 판매 전 확인할 것

- **호스팅 약관**: GitHub Pages 약관은 상업용 사이트 운영을 제한합니다. 유료 판매를 시작하면 Cloudflare Pages 같은 다른 호스팅으로 옮기는 것을 검토하세요. (확인 필요)
- **사업자 등록**: 국내에서 판매하려면 사업자등록과 통신판매업 신고가 필요할 수 있습니다. (확인 필요)
- **상표**: "큐비"와 "글자콩"이 이미 등록된 상표인지 KIPRIS에서 검색해 보세요. (확인 필요)
- **파닉스 음소**: 낱소리(/b/ 같은)는 TTS로 정확히 낼 수 없습니다. 이 기능을 넣으려면 녹음 파일이 필요합니다.
