# nblocks

블록으로 배우는 숫자·알파벳 학습 페이지 (정적 HTML, GitHub Pages 배포용).

| 페이지 | 내용 |
|---|---|
| `index.html` | 첫 화면 |
| `numbers.html` | 숫자 블록: 만들기(0~100, 자릿값), 더하기·빼기(받아올림/받아내림 단계 표시), 블록 세기 퀴즈 |
| `letters.html` | 알파벳 블록: 글자·예시 단어 듣기, 단어 만들기, 빠진 글자 퀴즈 |

- 외부 라이브러리·서버 없음. 브라우저 내장 `speechSynthesis`(TTS), `WebAudio` 사용
- 최고 기록은 `localStorage`에만 저장

## 로컬 실행

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## 배포

저장소 Settings → Pages → Source: `Deploy from a branch`, 브랜치 선택, 폴더 `/ (root)`.
