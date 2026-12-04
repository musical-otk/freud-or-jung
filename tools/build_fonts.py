"""페이지에 실제로 쓰는 글자만 남겨 woff2 글꼴을 만든다. 문구(content.js, app.js, index.html)를 고치면 다시 실행.

usage: python -I tools/build_fonts.py
원본 글꼴은 D:/workspace/making-shorts/public/fonts 에 있다 (모두 무료 글꼴: 고운바탕·나눔고딕코딩 OFL, Special Elite Apache, 신동엽 손글씨·조선궁서 무료 배포).
"""
import os, sys
from fontTools import subset

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = "D:/workspace/making-shorts/public/fonts"
FONTS = {
    "gowun-regular": f"{SRC}/latin/GowunBatang-Regular.ttf",
    "gowun-bold": f"{SRC}/GowunBatang-Bold.ttf",
    "special-elite": f"{SRC}/latin/SpecialElite-Regular.ttf",
    "nanum-gothic-coding": f"{SRC}/latin/NanumGothicCoding-Regular.ttf",
    "shindongyup": f"{SRC}/trend/ShinDongYupHandwriting-Regular.ttf",
    "chosun-gs": f"{SRC}/trend/ChosunGs.TTF",
}
text = ""
for name in ("content.js", "app.js", "index.html"):
    text += open(os.path.join(ROOT, name), encoding="utf-8").read()
chars = set(text)
chars |= set("".join(chr(c) for c in range(0x20, 0x7F)))  # ASCII 전체
chars |= set("…·—–‘’“”〈〉×▮↺←›※ÜÄÖüäö")
out = os.path.join(ROOT, "fonts")
os.makedirs(out, exist_ok=True)
for name, path in FONTS.items():
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    font = subset.load_font(path, opts)
    s = subset.Subsetter(opts)
    s.populate(text="".join(sorted(chars)))
    s.subset(font)
    dst = os.path.join(out, name + ".woff2")
    subset.save_font(font, dst, opts)
    print(f"{name:22s} {os.path.getsize(path)/1024:8.0f} KB -> {os.path.getsize(dst)/1024:6.0f} KB")
