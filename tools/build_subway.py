#!/usr/bin/env python3
"""nblocks 지하철 데이터 빌드 → assets/subway.json

원본: npm 패키지 korea-mcp 의 data/subway.json
      (OpenStreetMap 기반, © OpenStreetMap contributors, ODbL 1.0)
    npm pack korea-mcp && tar xzf korea-mcp-*.tgz
    python3 tools/build_subway.py --src package/data/subway.json

하는 일
  - 급행 간선은 빼고 각 역 정차 간선만 남김(양방향 한 번씩)
  - 이름이 같아 한 역으로 합쳐진 서로 다른 역을 나눔
      양평: 5호선(영등포구) / 경의·중앙선(양평군)
      신촌: 2호선 / 경의·중앙선(환승역 아님)
    나눈 역의 위치는 같은 노선 앞뒤 역의 중간값으로 잡음(어린이용 노선도라 근사치)
  - 앱에서 쓰는 짧은 이름·색을 붙여 용량을 줄인 형식으로 저장

결과 형식
  lines: [{id, ko, s(짧은 이름), c(색)}]
  st:    [[이름, 위도, 경도, [노선 번호...]]]
  ed:    [[역 번호, 역 번호, 노선 번호]]
"""
import argparse
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "subway.json"

SHORT = {
    "arex": "공항", "gyeongui": "경의중앙", "gyeongchun": "경춘", "suin": "수인분당",
    "shinbundang": "신분당", "gyeonggang": "경강", "seohae": "서해", "gtx-a": "GTX-A",
    "incheon1": "인천1", "incheon2": "인천2", "ui-sinseol": "우이신설", "sillim": "신림",
    "gimpo": "김포골드", "yongin": "에버라인", "uijeongbu": "의정부", "maglev": "자기부상",
}
COLOR_FALLBACK = {"maglev": "#E8B32B"}
# (이름, 떼어 낼 노선, 새 내부 이름)
SPLIT = [("양평", "gyeongui", "양평#경의"), ("신촌", "gyeongui", "신촌#경의")]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    a = ap.parse_args()
    d = json.loads(Path(a.src).read_text(encoding="utf-8"))

    st = {s["ko"]: {"lat": s["lat"], "lon": s["lon"], "lines": list(s["lines"])} for s in d["stations"]}
    edges = {(e["from"], e["to"], e["line"]) for e in d["edges"] if not e["express"]}

    for name, line, new in SPLIT:
        st[name]["lines"].remove(line)
        st[new] = {"lat": 0, "lon": 0, "lines": [line]}
        moved = set()
        for (f, t, l) in list(edges):
            if l == line and name in (f, t):
                edges.discard((f, t, l))
                moved.add((new if f == name else f, new if t == name else t, l))
        edges |= moved
        nbs = {t for (f, t, l) in moved if f == new} | {f for (f, t, l) in moved if t == new}
        st[new]["lat"] = sum(st[n]["lat"] for n in nbs) / len(nbs)
        st[new]["lon"] = sum(st[n]["lon"] for n in nbs) / len(nbs)
        if len(st[name]["lines"]) == 1:  # 남은 쪽 위치도 그 노선 앞뒤 역 기준으로 다시 잡음
            l0 = st[name]["lines"][0]
            nb0 = {t for (f, t, l) in edges if f == name and l == l0}
            st[name]["lat"] = sum(st[n]["lat"] for n in nb0) / len(nb0)
            st[name]["lon"] = sum(st[n]["lon"] for n in nb0) / len(nb0)

    lines = d["lines"]
    lidx = {l["id"]: i for i, l in enumerate(lines)}
    names = sorted(st)
    sidx = {n: i for i, n in enumerate(names)}

    und = set()
    for (f, t, l) in edges:
        x, y = sorted((sidx[f], sidx[t]))
        und.add((x, y, lidx[l]))

    # 노선마다 끊긴 곳이 없는지 확인(GTX-A 는 실제로 두 구간)
    for l in lines:
        adj = defaultdict(set)
        for (x, y, li) in und:
            if li == lidx[l["id"]]:
                adj[x].add(y); adj[y].add(x)
        seen, comps = set(), 0
        for n in adj:
            if n in seen:
                continue
            comps += 1
            stack = [n]
            while stack:
                v = stack.pop()
                if v not in seen:
                    seen.add(v); stack += adj[v]
        if comps != 1:
            print(f"  참고: {l['ko']} 구간 {comps}개")

    out = {
        "source": d.get("source", "© OpenStreetMap contributors, ODbL 1.0"),
        "license": "ODbL 1.0 (Open Database License) — https://opendatacommons.org/licenses/odbl/1-0/",
        "note": "korea-mcp 의 OSM 기반 데이터를 nblocks 가 가공(급행 간선 제외, 동명 이역 분리)",
        "generatedAt": d.get("generatedAt", ""),
        "lines": [{"id": l["id"], "ko": l["ko"], "s": SHORT.get(l["id"], l["id"]),
                   "c": l.get("colour") or COLOR_FALLBACK.get(l["id"], "#888888")} for l in lines],
        "st": [[n, round(st[n]["lat"], 5), round(st[n]["lon"], 5), sorted(lidx[x] for x in st[n]["lines"])] for n in names],
        "ed": sorted(und),
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: 노선 {len(lines)} · 역 {len(names)} · 구간 {len(und)} · {OUT.stat().st_size // 1024}KB")


if __name__ == "__main__":
    main()
