import { I18N, SAMPLES } from "/i18n.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let lang = detectLang();
let glyphData = null;
let glyphFace = "large";
let glyphLimit = 140;
let currentFace = "large";
let currentDir = "vertical";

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
  if (glyphData) renderGlyphs();
}

/* --- Two-state dark mode toggle (follows modern-web-guidance/dark-mode-toggle) --- */
function systemScheme() {
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function renderedScheme() {
  let stored = null;
  try {
    stored = localStorage.getItem("color-scheme");
  } catch {}
  return stored === "dark" || stored === "light" ? stored : systemScheme();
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

/* --- Live Type Tester --- */
const stage = $("#tester-stage");
const stageWrap = $("#tester-stage-wrap");

function updateTesterStyle() {
  const fam =
    currentFace === "small"
      ? '"OpenGabin Small", "Noto Serif CJK TC", serif'
      : currentFace === "composed"
        ? '"OpenGabin Composed", "OpenGabin Large", "Noto Serif CJK TC", serif'
        : '"OpenGabin Large", "Noto Serif CJK TC", serif';
  stage.style.fontFamily = fam;
  stageWrap.dataset.dir = currentDir;

  const size = $("#ctrl-size").value;
  const track = (Number($("#ctrl-track").value) / 100).toFixed(2);
  const leading = (Number($("#ctrl-leading").value) / 100).toFixed(2);
  stage.style.fontSize = `${size}px`;
  stage.style.letterSpacing = `${track}em`;
  stage.style.lineHeight = leading;
  stage.style.setProperty("--tester-lh", leading);
  $("#out-size").textContent = `${size}px`;
  $("#out-track").textContent = `${track}em`;
  $("#out-leading").textContent = leading;

  const alt = $("#alt-mode").value;
  const vert = currentDir === "vertical" ? '"vert" 1' : '"vert" 0';
  if (alt === "calt") {
    stage.style.fontFeatureSettings = `${vert}, "calt" 1`;
  } else if (alt === "off") {
    stage.style.fontFeatureSettings = `${vert}, "calt" 0`;
  } else {
    stage.style.fontFeatureSettings = `${vert}, "calt" 0, "${alt}" 1`;
  }
}

for (const btn of $$("[data-face]")) {
  btn.addEventListener("click", () => {
    currentFace = btn.dataset.face;
    for (const b of $$("[data-face]")) b.classList.toggle("is-active", b === btn);
    updateTesterStyle();
  });
}

for (const btn of $$("[data-dir]")) {
  btn.addEventListener("click", () => {
    currentDir = btn.dataset.dir;
    for (const b of $$("[data-dir]")) b.classList.toggle("is-active", b === btn);
    updateTesterStyle();
  });
}

for (const btn of $$("[data-sample]")) {
  btn.addEventListener("click", () => {
    const key = btn.dataset.sample;
    stage.textContent = SAMPLES[key] || SAMPLES.daxue;
    for (const b of $$("[data-sample]")) b.classList.toggle("is-active", b === btn);
    if (key === "composed") {
      currentFace = "composed";
      for (const b of $$("[data-face]")) b.classList.toggle("is-active", b.dataset.face === "composed");
      updateTesterStyle();
    }
  });
}

for (const id of ["#ctrl-size", "#ctrl-track", "#ctrl-leading", "#alt-mode"]) {
  $(id).addEventListener("input", updateTesterStyle);
}

/* --- Specimen Tabs --- */
const SPECIMENS = {
  compare: { src: "/specimens/page-comparison.jpg", cap: "specCaptionCompare" },
  shishuo: { src: "/specimens/shishuo.jpg", cap: "specCaptionShishuo" },
  lanting: { src: "/specimens/lanting.jpg", cap: "specCaptionLanting" },
  composed: { src: "/specimens/composed-verses.png", cap: "specCaptionComposed" },
};

for (const btn of $$("[data-spec]")) {
  btn.addEventListener("click", () => {
    const s = SPECIMENS[btn.dataset.spec];
    if (!s) return;
    $("#specimen-img").src = s.src;
    const cap = $("#specimen-caption");
    cap.dataset.i18n = s.cap;
    cap.textContent = t(s.cap);
    for (const b of $$("[data-spec]")) {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    }
  });
}

/* --- Searchable Glyph & Provenance Browser --- */
async function loadGlyphs() {
  const res = await fetch("/data/glyphs.json");
  glyphData = await res.json();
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
    btn.innerHTML = `<span class="glyph-char">${r.c}</span><span class="glyph-cp">${r.u.slice(2)}</span>${
      r.a > 0 ? `<span class="glyph-alt-dot">+${r.a}</span>` : ""
    }`;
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
    for (const b of $$("[data-gface]")) b.classList.toggle("is-active", b === btn);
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
    if (r.a > 0) rows.push([t("dlgAlternates"), `${r.a} (ss01–ss0${Math.min(r.a, 5)})`]);
    if (r.tx) rows.push([t("dlgTextForm"), r.tx]);
    if (r.p) {
      rows.push([
        t("dlgPrimaryPlace"),
        `${t("dlgVolume", { j: r.p[0] ?? "?", l: r.p[1] || "?", h: r.p[3], c: r.p[4], r: r.p[5] })} · ${r.p[2]}`,
      ]);
    }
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
  if (r.a > 0) {
    const chips = [];
    for (let i = 1; i <= Math.min(r.a, 5); i++) {
      const chip = document.createElement("div");
      chip.className = "dlg-alt-chip";
      const g = document.createElement("span");
      g.textContent = r.c;
      g.style.fontFamily = fam;
      g.style.fontFeatureSettings = `"calt" 0, "ss0${i}" 1`;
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
stage.textContent = SAMPLES.daxue;
applyLang(lang);
updateTesterStyle();
loadGlyphs();
