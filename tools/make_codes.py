#!/usr/bin/env python3
"""nblocks 프리미엄 구매 코드 생성기

사용법:
    python3 tools/make_codes.py 50            # 코드 50개 생성
    python3 tools/make_codes.py 50 -o codes.csv

- 코드 원문은 CSV(기본 codes.csv)로만 저장합니다. 이 파일은 .gitignore 대상이며 저장소에 올리면 안 됩니다.
- 화면에 출력되는 SHA-256 해시 목록을 config.js 의 CODE_HASHES 배열에 붙여 넣으세요.
- 솔트는 config.js 의 CODE_SALT 값을 그대로 읽어 씁니다.

한계: 확인이 브라우저 안에서 이뤄지므로 기술적으로 우회 가능합니다.
      매출이 생기면 서버 검증(결제 웹훅 + 코드 확인 API)으로 바꾸는 것을 권장합니다.
"""
import argparse
import csv
import hashlib
import json
import re
import secrets
from datetime import date
from pathlib import Path

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # 헷갈리는 I, O, 0, 1 제외
ROOT = Path(__file__).resolve().parent.parent


def read_salt() -> str:
    text = (ROOT / "config.js").read_text(encoding="utf-8")
    m = re.search(r"CODE_SALT\s*:\s*'([^']*)'", text)
    if not m:
        raise SystemExit("config.js 에서 CODE_SALT 를 찾지 못했습니다.")
    return m.group(1)


def new_code() -> str:
    part = lambda: "".join(secrets.choice(ALPHABET) for _ in range(4))
    return f"NB-{part()}-{part()}"


def main() -> None:
    ap = argparse.ArgumentParser(description="nblocks 구매 코드 생성")
    ap.add_argument("count", type=int, help="만들 코드 수")
    ap.add_argument("-o", "--out", default=str(ROOT / "codes.csv"), help="코드 원문 CSV 경로")
    args = ap.parse_args()

    salt = read_salt()
    codes = set()
    while len(codes) < args.count:
        codes.add(new_code())

    rows = []
    for c in sorted(codes):
        h = hashlib.sha256((salt + c).encode("utf-8")).hexdigest()
        rows.append((c, h))

    out = Path(args.out)
    new_file = not out.exists()
    with out.open("a", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        if new_file:
            w.writerow(["code", "sha256", "created", "sold_to_memo"])
        for c, h in rows:
            w.writerow([c, h, date.today().isoformat(), ""])

    print(f"# {len(rows)}개 생성 → {out} (저장소에 올리지 마세요)")
    print("# config.js 의 CODE_HASHES 에 아래 항목을 추가하세요:")
    print(json.dumps([h for _, h in rows], indent=2))


if __name__ == "__main__":
    main()
