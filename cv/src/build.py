#!/usr/bin/env python3
"""CV'leri üretir: şablondaki {{IMG:isim}} yer tutucularını assets/ klasöründeki
görsellerle (base64 data URI) doldurur.

Kullanım:  cd src && python3 build.py            # ikisini de derler
           cd src && python3 build.py rbkececiCvTr   # yalnız birini derler
Çıktı:     ../rbk-cv.html (İngilizce), ../rbkececiCvTr.html (Türkçe)
"""
import base64, pathlib, re, sys

SRC = pathlib.Path(__file__).parent
# çıktı adı -> şablon
TARGETS = {"rbk-cv": "cv-template.html", "rbkececiCvTr": "rbkececiCvTr-template.html",
           "rbkececiCvEminevim": "rbkececiCvEminevim-template.html"}
MIME = {".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png"}


def find_asset(name: str) -> pathlib.Path:
    for ext in MIME:
        p = SRC / "assets" / f"{name}{ext}"
        if p.exists():
            return p
    sys.exit(f"HATA: assets/{name}.* bulunamadı")


def build(name: str) -> None:
    html = (SRC / TARGETS[name]).read_text(encoding="utf-8")
    out_path = SRC.parent / f"{name}.html"

    # MIME türü şablondan değil dosya uzantısından gelir; böylece bir görseli
    # webp -> jpg çevirmek için şablona dokunmak gerekmez.
    def sub(m: re.Match) -> str:
        p = find_asset(m.group(1))
        b64 = base64.b64encode(p.read_bytes()).decode()
        return f"data:{MIME[p.suffix]};base64,{b64}"

    out = re.sub(r"data:image/[a-z]+;base64,\{\{IMG:([a-z0-9-]+)\}\}", sub, html)
    if "{{IMG" in out:
        sys.exit("HATA: doldurulamayan yer tutucu kaldı")
    out_path.write_text(out, encoding="utf-8")
    print(f"yazıldı: {out_path} ({len(out)//1024} KB)")


def main() -> None:
    # Argümansız: şablonu bu kopyada bulunanların hepsi (Eminevim sürümü depoda tutulmuyor).
    names = sys.argv[1:] or [n for n, tpl in TARGETS.items() if (SRC / tpl).exists()]
    for name in names:
        if name not in TARGETS:
            sys.exit(f"HATA: bilinmeyen hedef '{name}' (seçenekler: {', '.join(TARGETS)})")
        build(name)


if __name__ == "__main__":
    main()
