# OpenGabin (開放甲寅 / 오픈갑인)

Open-source revival of the 1434 Joseon bronze movable type **初鑄甲寅字** (Chojugabin-ja), digitized from the Kyoto University Library copy of *Daxue Yanyi* (『大學衍義』卷二十三至四十三,宣德九年 1434).

## Specimen

![Side-by-side comparison of the 1434 print and typeset revival](specimens/page-comparison.jpg)

![Shishuo Xinyu set in Large and Small type with alternate cycling](specimens/shishuo.jpg)

## Font files (`v1.100`)

| Face | Family name (EN / KO / ZH-TW / JA) | Characters | Glyphs | Alternates | OTF | WOFF2 |
|---|---|---:|---:|---:|---:|---:|
| **Large** (printed only) | `OpenGabin Large` / `오픈갑인 대자` / `開放甲寅 大字` / `オープン甲寅 大字` | 3,987 | 4,095 | 86 | 8.95 MB | 5.15 MB |
| **Small** (printed only) | `OpenGabin Small` / `오픈갑인 소자` / `開放甲寅 小字` / `オープン甲寅 小字` | 1,618 | 1,623 | 3 | 2.05 MB | 1.23 MB |
| **Composed** (assembled parts) | `OpenGabin Composed` / `오픈갑인 조합자` / `開放甲寅 拼合字` / `オープン甲寅 合成字` | 107 | 109 | 0 | 235 KB | 112 KB |

- **Large** and **Small** contain only characters attested in the 1434 print. Each glyph is encoded under its printed form (e.g. `脩`, `隂`, `徃`, `决`, `争`).
- **Composed** is kept strictly separate from the printed-only fonts. Every composed glyph joins unredrawn, unscaled component parts cut from printed Large glyphs.
- Provenance files in `sources/` record the exact page, half-leaf, column, and row in the 1434 print for every glyph and alternate (and both donor glyphs for every composed character).

![Verses combining printed and composed glyphs](specimens/composed-verses.png)

## OpenType features

- `calt` / `vert`: contextual alternate cycling so repeated characters automatically rotate through distinct bronze type sorts cast for the same character.
- `salt`, `ss01`–`ss05`: direct access to individual alternate sorts.
- Vertical metrics (`vhea`, `vmtx`, `VORG`) match the 1434 print body ratio (`172 / 190` em).

## Sources and attribution

- **Primary print images**:
  - Kyoto University Rare Materials Digital Archive, 『大学衍義』巻23–43 (宣徳九年 1434 初鑄甲寅字本), call number `1-66/タ/4貴`, item [`RB00012997`](https://rmda.kulib.kyoto-u.ac.jp/item/rb00012997) (Public Domain).
  - National Diet Library Digital Collections, 『御製文集』巻1–6 (嘉靖二十五年 1546 內賜 初鑄甲寅字本, Public Domain).
  - Keio University Library, 『近思錄』巻1–4 (正統元年 1436 初鑄甲寅字本, `132X-21-4`, Open IIIF).
- **Reference text for alignment**: Kanseki Repository (Kanripo) [`KR3a0058`](https://github.com/kanripo/KR3a0058) (CC BY-SA 4.0).

## License

Copyright © 2026 mkpoli. Released under the [SIL Open Font License 1.1](LICENSE) (`OFL-1.1`).
