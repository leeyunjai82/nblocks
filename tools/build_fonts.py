#!/usr/bin/env python3
"""nblocks 웹폰트 빌드 (사이트에 실제로 쓰인 글자만 남겨 용량을 줄입니다)

필요: pip install fonttools brotli

원본 폰트 받기 (npm 레지스트리, 모두 SIL OFL 1.1):
    npm pack pretendard @fontsource/jua @fontsource/fredoka @fontsource/andika
    각 tgz 를 풀어 아래 인자로 경로를 넘깁니다.

사용법:
    python3 tools/build_fonts.py \
        --pretendard <pretendard>/package/dist/public/variable/PretendardVariable.ttf \
        --jua-dir    <fontsource-jua>/package/files \
        --fredoka-dir <fontsource-fredoka>/package/files \
        --andika-dir  <fontsource-andika>/package/files

사이트 문구를 바꾸면 다시 실행하세요. 빠진 글자는 시스템 폰트로 대신 표시됩니다.
"""
import argparse
import io
import shutil
from pathlib import Path

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "fonts"
SOURCES = ["*.html", "assets/*.js", "assets/*.json", "config.js"]


def site_chars() -> str:
    chars = set()
    for pat in SOURCES:
        for p in ROOT.glob(pat):
            chars |= set(p.read_text(encoding="utf-8"))
    chars |= set(chr(c) for c in range(0x20, 0x7F))          # 기본 라틴(입력값 대비)
    chars |= set("0123456789.,:;!?·…—–‘’“”%+-×÷=()[]")
    return "".join(sorted(c for c in chars if c.isprintable()))


def subset_font(src, text: str, dst: Path, keep_vf=True) -> int:
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.drop_tables += ["DSIG"]
    font = subset.load_font(src, opts)
    s = subset.Subsetter(opts)
    s.populate(text=text)
    s.subset(font)
    subset.save_font(font, str(dst), opts)
    return dst.stat().st_size


def merge_slices(files, text: str) -> TTFont:
    """fontsource 의 unicode-range 조각들 중 필요한 글자가 든 것만 골라 하나로 합칩니다."""
    need = set(ord(c) for c in text)
    picked = []
    for f in sorted(files):
        t = TTFont(f)
        cmap = set(t.getBestCmap().keys())
        if cmap & need:
            buf = io.BytesIO()
            t.flavor = None
            t.save(buf)
            buf.seek(0)
            picked.append(buf)
    if not picked:
        raise SystemExit("필요한 글자가 들어 있는 조각이 없습니다.")
    return Merger().merge(picked)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pretendard", required=True)
    ap.add_argument("--jua-dir", required=True)
    ap.add_argument("--fredoka-dir", required=True)
    ap.add_argument("--andika-dir", required=True)
    a = ap.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    text = site_chars()
    print(f"사이트 글자 수: {len(text)}")

    n = subset_font(a.pretendard, text, OUT / "pretendard-subset.woff2")
    print(f"pretendard-subset.woff2  {n/1024:.1f} KB")

    jua = merge_slices(Path(a.jua_dir).glob("jua-*-400-normal.woff2"), text)
    buf = io.BytesIO(); jua.save(buf); buf.seek(0)
    n = subset_font(buf, text, OUT / "jua-subset.woff2")
    print(f"jua-subset.woff2         {n/1024:.1f} KB")

    for w in (500, 600, 700):
        src = Path(a.fredoka_dir) / f"fredoka-latin-{w}-normal.woff2"
        shutil.copy(src, OUT / f"fredoka-{w}.woff2")
        print(f"fredoka-{w}.woff2        {(OUT / f'fredoka-{w}.woff2').stat().st_size/1024:.1f} KB")
    src = Path(a.andika_dir) / "andika-latin-700-normal.woff2"
    shutil.copy(src, OUT / "andika-700.woff2")
    print(f"andika-700.woff2         {(OUT / 'andika-700.woff2').stat().st_size/1024:.1f} KB")


if __name__ == "__main__":
    main()
