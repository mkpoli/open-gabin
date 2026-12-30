import { I18N, SAMPLE_GROUPS } from "/i18n.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ALL_SAMPLES = Object.fromEntries(SAMPLE_GROUPS.flatMap((g) => g.items.map((it) => [it.id, it])));

let lang = detectLang();
let glyphData = null;
let glyphFace = "large";
let glyphLimit = 140;
let currentFace = "large";
let currentDir = "vertical";
let currentSpec = "compare";

function detectLang() {
  try {
    const saved = localStorage.getItem("opengabin-lang");
    if (saved && I18N[saved]) return saved;
  } catch {}
  const nav = (navigator.language || "en").toLowerCase();
  if (nav.startsWith("ko")) return "ko";
  if (nav.startsWith("ja")) return "ja";
  if (nav.startsWith("zh")) {
    return nav.includes("cn") || nav.includes("hans") || nav.includes("sg") ? "zh-Hans" : "zh-Hant";
  }
  return "en";
}

function t(key, vars = {}) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}

function buildSampleSelect() {
  const sel = $("#sample-select");
  const prev = sel.value || "daxue-warichu";
  const frag = document.createDocumentFragment();
  for (const grp of SAMPLE_GROUPS) {
    const og = document.createElement("optgroup");
    og.label = t(grp.groupKey);
    for (const item of grp.items) {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.label;
      og.appendChild(opt);
    }
    frag.appendChild(og);
  }
  sel.replaceChildren(frag);
  sel.value = ALL_SAMPLES[prev] ? prev : "daxue-warichu";
}

function applyLang(next) {
  lang = I18N[next] ? next : "en";
  document.documentElement.lang = lang;
  $("#lang-select").value = lang;
  try {
    localStorage.setItem("opengabin-lang", lang);
  } catch {}
  for (const el of $$("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of $$("[data-i18n-placeholder]")) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  }
  for (const el of $$("[data-i18n-aria]")) {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  }
  for (const el of $$("[data-i18n-title]")) {
    el.title = t(el.dataset.i18nTitle);
  }
  buildSampleSelect();
  const s = SPECIMENS[currentSpec];
  if (s) $("#specimen-img").alt = t(s.cap);
  if (glyphData) renderGlyphs();
}

/* --- Two-state dark mode toggle (follows modern-web-guidance/dark-mode-toggle) --- */
function systemScheme() {
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function renderedScheme() {
  const meta = $('meta[name="color-scheme"]')?.content;
  if (meta === "dark" || meta === "light") return meta;
  return systemScheme();
}

function syncMeta(value) {
  const meta = $('meta[name="color-scheme"]');
  if (meta) meta.content = value === "dark" || value === "light" ? value : "light dark";
}

$("#theme-toggle").addEventListener("click", () => {
  const target = renderedScheme() === "dark" ? "light" : "dark";
  const sys = systemScheme();
  try {
    if (target === sys) {
      localStorage.removeItem("color-scheme");
      syncMeta("light dark");
    } else {
      localStorage.setItem("color-scheme", target);
      syncMeta(target);
    }
  } catch {
    syncMeta(target === sys ? "light dark" : target);
  }
});

window.addEventListener("storage", (e) => {
  if (e.key === "color-scheme") syncMeta(e.newValue);
});

/* Close SiteSelect on outside click or Escape */
document.addEventListener("click", (e) => {
  const ss = $("#site-select");
  if (ss.open && !ss.contains(e.target)) ss.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("#site-select").open = false;
});

/* --- Live Type Tester with inline double-column warichu (雙行小字) --- */
const stage = $("#tester-stage");
const stageWrap = $("#tester-stage-wrap");
let activeSampleRaw = null;
let userEditedStage = false;
let lastPerCol = 0;
let smallCharSet = null;

function maxWarichuPerSubCol() {
  const size = Number($("#ctrl-size").value) || 44;
  const availH = Math.max(180, (stageWrap.clientHeight || 410) - 52);
  // OpenGabin Small is set at 0.90em with 0.905 vertical advance (~0.84em/char)
  return Math.max(2, Math.floor(availH / (size * 0.86)));
}

function appendWarichuRun(el, chars) {
  if (!smallCharSet) {
    el.textContent = chars.join("");
    return;
  }
  let buf = "";
  for (const ch of chars) {
    if (smallCharSet.has(ch) || /\s/.test(ch)) {
      buf += ch;
    } else {
      if (buf) {
        el.appendChild(document.createTextNode(buf));
        buf = "";
      }
      const fb = document.createElement("span");
      fb.className = "w-fb";
      fb.textContent = ch;
      el.appendChild(fb);
    }
  }
  if (buf) el.appendChild(document.createTextNode(buf));
}

function renderSampleText(raw) {
  activeSampleRaw = raw;
  userEditedStage = false;
  const frag = document.createDocumentFragment();
  const re = /\(([^)]+)\)/g;
  const perCol = maxWarichuPerSubCol();
  lastPerCol = perCol;
  let last = 0;
  for (const m of raw.matchAll(re)) {
    if (m.index > last) frag.appendChild(document.createTextNode(raw.slice(last, m.index)));
    const chars = [...m[1]];
    const maxChunk = perCol * 2;
    const chunks = Math.max(1, Math.ceil(chars.length / maxChunk));
    const chunkLen = Math.ceil(chars.length / chunks);
    for (let i = 0; i < chars.length; i += chunkLen) {
      const part = chars.slice(i, i + chunkLen);
      const half = Math.ceil(part.length / 2);
      const wrap = document.createElement("span");
      wrap.className = "warichu";
      if (i === 0) wrap.dataset.wFirst = "";
      if (i + chunkLen >= chars.length) wrap.dataset.wLast = "";
      const right = document.createElement("span");
      right.className = "w-r";
      appendWarichuRun(right, part.slice(0, half));
      const left = document.createElement("span");
      left.className = "w-l";
      appendWarichuRun(left, part.slice(half));
      wrap.append(right, left);
      frag.appendChild(wrap);
    }
    last = m.index + m[0].length;
  }
  if (last < raw.length) frag.appendChild(document.createTextNode(raw.slice(last)));
  stage.replaceChildren(frag);
}

stage.addEventListener("input", () => {
  userEditedStage = true;
});

window.addEventListener("resize", () => {
  if (!activeSampleRaw || userEditedStage) return;
  if (maxWarichuPerSubCol() !== lastPerCol) renderSampleText(activeSampleRaw);
});

function updateTesterStyle() {
  const fam =
    currentFace === "small"
      ? '"OpenGabin Small", "OpenGabin Hero Small", "Noto Serif CJK TC", serif'
      : currentFace === "composed"
        ? '"OpenGabin Composed", "OpenGabin Large", "OpenGabin Hero Large", "Noto Serif CJK TC", serif'
        : '"OpenGabin Large", "OpenGabin Hero Large", "Noto Serif CJK TC", serif';
  stage.style.fontFamily = fam;
  stageWrap.dataset.dir = currentDir;

  const size = Number($("#ctrl-size").value);
  const track = (Number($("#ctrl-track").value) / 100).toFixed(2);
  const leadingNum = Number($("#ctrl-leading").value) / 100;
  const leading = leadingNum.toFixed(2);
  const colPx = Math.round(size * leadingNum);
  stage.style.fontSize = `${size}px`;
  stage.style.letterSpacing = `${track}em`;
  stage.style.lineHeight = currentDir === "vertical" ? `${colPx}px` : leading;
  stage.style.setProperty("--col-px", `${colPx}px`);
  $("#out-size").textContent = `${size}px`;
  $("#out-track").textContent = `${track}em`;
  $("#out-leading").textContent = leading;

  const alt = $("#alt-mode").value;
  if (alt === "calt") {
    const vert = currentDir === "vertical" ? '"vert" 1' : '"vert" 0';
    stage.style.fontFeatureSettings = `${vert}, "calt" 1`;
  } else if (alt === "off") {
    stage.style.fontFeatureSettings = '"vert" 0, "calt" 0';
  } else {
    stage.style.fontFeatureSettings = `"vert" 0, "calt" 0, "${alt}" 1`;
  }
}

function setFace(face) {
  currentFace = face;
  for (const b of $$("[data-face]")) {
    const on = b.dataset.face === face;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  updateTesterStyle();
}

for (const btn of $$("[data-face]")) {
  btn.addEventListener("click", () => setFace(btn.dataset.face));
}

for (const btn of $$("[data-dir]")) {
  btn.addEventListener("click", () => {
    currentDir = btn.dataset.dir;
    for (const b of $$("[data-dir]")) {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    }
    updateTesterStyle();
  });
}

$("#sample-select").addEventListener("change", (e) => {
  const item = ALL_SAMPLES[e.target.value];
  if (!item) return;
  renderSampleText(item.text);
  if (item.face) setFace(item.face);
  else if (currentFace === "composed") setFace("large");
});

for (const id of ["#ctrl-size", "#ctrl-track", "#ctrl-leading", "#alt-mode"]) {
  $(id).addEventListener("input", () => {
    updateTesterStyle();
    if (id === "#ctrl-size" && activeSampleRaw && !userEditedStage) {
      renderSampleText(activeSampleRaw);
    }
  });
}

/* --- Ink color selector (default ink / 朱批 / indigo / custom) --- */
const customInkInput = $("#ctrl-ink-custom");
const customInkWrap = customInkInput.closest(".ink-custom-wrap");
const inkButtons = $$("button[data-ink]");

function setInk(mode, customHex) {
  if (mode === "default") {
    delete stageWrap.dataset.ink;
    stageWrap.style.removeProperty("--tester-ink");
  } else if (mode === "custom" && customHex) {
    stageWrap.dataset.ink = "custom";
    stageWrap.style.setProperty("--tester-ink", customHex);
  } else {
    stageWrap.dataset.ink = mode;
    stageWrap.style.removeProperty("--tester-ink");
  }
  for (const b of inkButtons) {
    const on = b.dataset.ink === mode;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-pressed", String(on));
  }
  customInkWrap.classList.toggle("is-active", mode === "custom");
}

for (const btn of inkButtons) {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.ink;
    setInk(mode);
    const dark = renderedScheme() === "dark";
    if (mode === "zhupi") customInkInput.value = dark ? "#e5584b" : "#b92b27";
    else if (mode === "indigo") customInkInput.value = dark ? "#7da8d6" : "#244263";
  });
}

for (const ev of ["input", "change"]) {
  customInkInput.addEventListener(ev, (e) => {
    setInk("custom", e.target.value);
  });
}
customInkInput.addEventListener("click", () => {
  if (stageWrap.dataset.ink !== "custom") setInk("custom", customInkInput.value);
});

/* --- Specimen Switcher --- */
const SPECIMENS = {
  compare: { src: "/specimens/page-comparison.jpg", cap: "specCaptionCompare" },
  hunmin: { src: "/specimens/hunmin.jpg", cap: "specCaptionHunmin" },
  daxueLunyu: { src: "/specimens/daxue-lunyu.jpg", cap: "specCaptionDaxueLunyu" },
  shishuo: { src: "/specimens/shishuo.jpg", cap: "specCaptionShishuo" },
  lanting: { src: "/specimens/lanting.jpg", cap: "specCaptionLanting" },
  composed: { src: "/specimens/composed-verses.png", cap: "specCaptionComposed" },
};

for (const btn of $$("[data-spec]")) {
  btn.addEventListener("click", () => {
    const key = btn.dataset.spec;
    const s = SPECIMENS[key];
    if (!s) return;
    currentSpec = key;
    const img = $("#specimen-img");
    img.src = s.src;
    img.alt = t(s.cap);
    const cap = $("#specimen-caption");
    cap.dataset.i18n = s.cap;
    cap.textContent = t(s.cap);
    for (const b of $$("[data-spec]")) {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    }
  });
}

/* --- Searchable Glyph & Provenance Browser --- */
async function loadGlyphs() {
  const res = await fetch("/data/glyphs.json");
  glyphData = await res.json();
  if (glyphData.small) {
    smallCharSet = new Set(glyphData.small.map((r) => r.c));
    if (
      activeSampleRaw &&
      !userEditedStage &&
      document.activeElement !== stage &&
      /\([^)]+\)/.test(activeSampleRaw)
    ) {
      renderSampleText(activeSampleRaw);
    }
  }
  renderGlyphs();
}

function filteredGlyphs() {
  if (!glyphData) return [];
  const q = $("#glyph-search").value.trim().toUpperCase();
  const altsOnly = $("#glyph-alts-only").checked && glyphFace !== "composed";
  return glyphData[glyphFace].filter((r) => {
    if (altsOnly && !(r.a > 0)) return false;
    if (!q) return true;
    if (r.c === q || r.u.includes(q)) return true;
    if (r.ids && r.ids.includes(q)) return true;
    if (r.tx && r.tx === q) return true;
    return false;
  });
}

function renderGlyphs() {
  const list = filteredGlyphs();
  const grid = $("#glyph-grid");
  grid.dataset.face = glyphFace;
  $("#alt-check-wrap").hidden = glyphFace === "composed";
  $("#glyph-count").textContent = t("resultsCount", { n: list.length.toLocaleString() });

  const slice = list.slice(0, glyphLimit);
  const frag = document.createDocumentFragment();
  for (const r of slice) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "glyph-cell";
    const chEl = document.createElement("span");
    chEl.className = "glyph-char";
    chEl.textContent = r.c;
    const cpEl = document.createElement("span");
    cpEl.className = "glyph-cp";
    cpEl.textContent = r.u.slice(2);
    btn.append(chEl, cpEl);
    if (r.a > 0) {
      const dot = document.createElement("span");
      dot.className = "glyph-alt-dot";
      dot.textContent = `+${r.a}`;
      btn.appendChild(dot);
    }
    btn.addEventListener("click", () => openGlyphDialog(r));
    frag.appendChild(btn);
  }
  grid.replaceChildren(frag);
  $("#glyph-more").hidden = slice.length >= list.length;
}

for (const btn of $$("[data-gface]")) {
  btn.addEventListener("click", () => {
    glyphFace = btn.dataset.gface;
    glyphLimit = 140;
    for (const b of $$("[data-gface]")) {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    }
    renderGlyphs();
  });
}

$("#glyph-search").addEventListener("input", () => {
  glyphLimit = 140;
  renderGlyphs();
});
$("#glyph-alts-only").addEventListener("change", () => {
  glyphLimit = 140;
  renderGlyphs();
});
$("#glyph-more").addEventListener("click", () => {
  glyphLimit += 200;
  renderGlyphs();
});

/* --- Native Modal Dialog for Glyph Provenance --- */
const dialog = $("#glyph-dialog");

function openGlyphDialog(r) {
  const fam =
    glyphFace === "small"
      ? '"OpenGabin Small", serif'
      : glyphFace === "composed"
        ? '"OpenGabin Composed", serif'
        : '"OpenGabin Large", serif';
  $("#glyph-dialog-title").textContent = `${r.c}  ${r.u}`;
  const spec = $("#dlg-specimen");
  spec.style.fontFamily = fam;
  spec.textContent = r.c;

  const meta = $("#dlg-meta");
  const rows = [
    [t("dlgCodepoint"), r.u],
    [t("dlgFace"), glyphFace === "large" ? "OpenGabin Large" : glyphFace === "small" ? "OpenGabin Small" : "OpenGabin Composed"],
  ];

  if (glyphFace === "composed") {
    if (r.ids) rows.push([t("dlgIds"), r.ids]);
    if (r.parts && r.parts.length) {
      const desc = r.parts
        .map((p) => `${p[0]} ← ${p[1]} (${t("dlgVolume", { j: p[2] ?? "?", l: p[3] || "?", h: p[5], c: p[6], r: p[7] })})`)
        .join(" / ");
      rows.push([t("dlgDonors"), desc]);
    }
  } else {
    rows.push([t("dlgOccurrences"), String(r.n || 1)]);
    const maxSs = glyphFace === "small" ? 1 : 3;
    const shownAlts = Math.min(r.a || 0, maxSs);
    if (shownAlts > 0) rows.push([t("dlgAlternates"), `${r.a} (ss01${shownAlts > 1 ? `–ss0${shownAlts}` : ""})`]);
    if (r.tx) rows.push([t("dlgTextForm"), r.tx]);
    if (r.src) {
      const place = r.p ? `${r.p[2]} (${r.p[3]} col ${r.p[4]} row ${r.p[5]})` : "";
      rows.push([t("dlgPrimaryPlace"), `${r.src}${place ? " · " + place : ""}`]);
    } else if (r.p) {
      rows.push([
        t("dlgPrimaryPlace"),
        `${t("dlgVolume", { j: r.p[0] ?? "?", l: r.p[1] || "?", h: r.p[3], c: r.p[4], r: r.p[5] })} · ${r.p[2]}`,
      ]);
    }
  }
  const srcLink = $("#dlg-source-link");
  if (r.url) {
    srcLink.href = r.url;
    srcLink.textContent = `${r.src || "Source IIIF"} ↗`;
  } else {
    srcLink.href = "https://rmda.kulib.kyoto-u.ac.jp/item/rb00012997";
    srcLink.textContent = t("dlgSourceLink");
  }

  meta.replaceChildren(
    ...rows.flatMap(([k, v]) => {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      return [dt, dd];
    })
  );

  const altsEl = $("#dlg-alts");
  const maxSs = glyphFace === "small" ? 1 : 3;
  if (r.a > 0) {
    const chips = [];
    for (let i = 1; i <= Math.min(r.a, maxSs); i++) {
      const chip = document.createElement("div");
      chip.className = "dlg-alt-chip";
      const g = document.createElement("span");
      g.textContent = r.c;
      g.style.fontFamily = fam;
      g.style.fontFeatureSettings = `"vert" 0, "calt" 0, "ss0${i}" 1`;
      const lbl = document.createElement("span");
      lbl.textContent = `ss0${i}`;
      chip.append(g, lbl);
      chips.push(chip);
    }
    altsEl.replaceChildren(...chips);
    altsEl.hidden = false;
  } else {
    altsEl.hidden = true;
  }

  dialog.showModal();
}

dialog.addEventListener("close", () => {
  dialog.returnValue = "";
});

/* Safari fallback for closedby="any" (from modern-web-guidance/dialog) */
if (!("closedBy" in HTMLDialogElement.prototype)) {
  const outside = (e, d) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (e) => {
    pressedOutside = outside(e, dialog);
  });
  dialog.addEventListener("pointerup", (e) => {
    if (pressedOutside && outside(e, dialog)) dialog.close();
  });
}

/* Copy Webfont CSS */
$("#copy-css").addEventListener("click", async () => {
  const btn = $("#copy-css");
  try {
    await navigator.clipboard.writeText($("#cdn-snippet").textContent);
    btn.textContent = t("copied");
    setTimeout(() => {
      btn.textContent = t("copyCss");
    }, 1800);
  } catch {}
});

/* Boot */
$("#lang-select").addEventListener("change", (e) => applyLang(e.target.value));
applyLang(lang);
renderSampleText(ALL_SAMPLES["daxue-warichu"].text);
updateTesterStyle();
loadGlyphs();
