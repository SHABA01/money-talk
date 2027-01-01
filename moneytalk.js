/* Money talk: reads naira amounts the way Nigerians say them.
 * Created by Philip Shaba at IdeaCodex Labs
 * https://github.com/SHABA01/money-talk
 * Copyright 2026 Philip Shaba, trading as IdeaCodex Labs. Licensed under Apache 2.0: keep this notice.
 * SPDX-License-Identifier: Apache-2.0
 * English, Pidgin, Yoruba, Hausa and Igbo. No dependencies, no AI, no network.
 *
 *   MoneyTalk.parse("Rent is two-five", { about: "yearly rent" })
 *   -> { kind: "exact", amount: 2500000, ask: true, options: [2500, 2500000], ... }
 *
 * Prototype. The word lists have not yet been checked by native speakers.
 */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.MoneyTalk = make();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const K = 1e3, M = 1e6, B = 1e9;

  // ---------- text ----------
  const HOOKS = { "ɗ": "d", "ɓ": "b", "ƙ": "k", "ƴ": "y", "’": "'", "‘": "'", "ʼ": "'", "–": "-", "—": "-" };

  /** Lower-cases and drops accents, keeping a map back to the original positions. */
  function plain(text) {
    let out = "";
    const at = [];
    for (let i = 0; i < text.length; i++) {
      const c = (HOOKS[text[i].toLowerCase()] || text[i].toLowerCase()).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      for (const x of c) { out += x; at.push(i); }
    }
    return { out, at };
  }

  function tokens(text) {
    const { out, at } = plain(text);
    // Yoruba long endings (marun-un, mesan-an) are part of the word.
    const s = out.replace(/([a-z]+(?:un|an))-(un|an)\b/g, (m, a) => a + " ".repeat(m.length - a.length));
    const re = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|[a-z]+(?:'[a-z]+)*|₦|#/g;
    const list = [];
    let m, end = 0;
    while ((m = re.exec(s))) {
      const w = m[0];
      list.push({ w: w.replace(/'/g, ""), num: /^\d/.test(w) ? +w.replace(/,/g, "") : null, raw: w,
        gap: s.slice(end, m.index), from: at[m.index], to: at[m.index + w.length - 1] + 1, s: m.index, e: m.index + w.length });
      end = m.index + w.length;
    }
    return { list, s };
  }

  const joined = t => t && /^[\s-]*$/.test(t.gap);
  const dict = (words, start = 1, step = 1) => Object.fromEntries(words.split(" ").map((w, i) => [w, start + i * step]));

  // ---------- English and Pidgin ----------
  const UNIT = dict("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen");
  const TENS = { ...dict("twenty thirty forty fifty sixty seventy eighty ninety", 20, 10), fourty: 40 };
  const SCALE = { k: K, thousand: K, tausand: K, tauzin: K, grand: K, m: M, mil: M, mill: M, milla: M, million: M, b: B, bn: B, billion: B };
  const SLANG = { wazo: 50, muri: 20 };
  const isUnit = t => t && Object.hasOwn(UNIT, t.w), isTens = t => t && Object.hasOwn(TENS, t.w);
  const scaleAt = t => (t && joined(t) && Object.hasOwn(SCALE, t.w) ? SCALE[t.w] : 0);

  // Speech to text writes "ten two fifty" as 10 250, 10 2 50 or 10 to 50.
  const whole = t => (!t ? 0 : t.num !== null ? (/^[1-9]\d*$/.test(t.raw) ? t.num : 0) : UNIT[t.w] || TENS[t.w] || 0);
  const spaced = t => t && /^\s+$/.test(t.gap);
  const under20 = t => { const v = whole(t); return v < 20 ? v : 0; };

  /** Spoken short forms with three parts, or with "two" heard as "to". */
  function spoken(T, i) {
    const t = T[i], n = T[i + 1], x = T[i + 2], y = T[i + 3], a = whole(t);
    if (!a || a > 99 || !joined(n)) return null;
    const digits = t.num !== null;
    const tens = v => v >= 10 && v < 100;
    const end = j => !scaleAt(T[j]) && !(joined(T[j]) && whole(T[j])); // no size word or further number
    if (/^(to|too)$/.test(n.w)) {
      if (T[i - 1] && T[i - 1].w === "between") return null;
      const b = joined(x) && !scaleAt(y) && !/^(k|m)$/.test(x.w) ? whole(x) : 0;
      if (tens(b) && end(i + 3)) {
        const v = a * K + 200 + b, thousands = b > a ? [a * K, b * K] : null;
        return { value: v, options: [v], range: thousands, likelyRange: !!thousands && b % 10 !== 0 && b % 25 !== 0, i: i + 3, strong: true, guess: true, why: "“to” may be “two”" };
      }
      // "10 to" and nothing more
      if (!x && a < 20) return { value: a * K + 200, options: [a * K + 200], pairOf: [a, 2], i: i + 2, strong: true, guess: true, why: "“to” may be “two”" };
      return null;
    }
    const b = whole(n);
    if (!b) return null;
    if (b < 10 && joined(x) && tens(whole(x)) && end(i + 3) && (a < 20 || a % 10 === 0)) { // ten two fifty
      const c = whole(x), v = a * K + b * 100 + c;
      const other = a >= 20 ? [(a + b) * K + c, (a + b) * 100 + c] : []; // 22,050 and 2,250
      return { value: v, options: [v, ...other], i: i + 3, strong: true, guess: other.length > 0 || digits, why: "short form" };
    }
    if (digits && n.num !== null && spaced(n) && end(i + 2)) {
      if (b >= 100 && b < 1000) return { value: a * K + b, options: [a * K + b], i: i + 2, strong: true, guess: true, why: "short form" }; // 10 250
      if (b < 10 && a < 20) return { value: a * K + b * 100, options: [a * K + b * 100], pairOf: [a, b], i: i + 2, strong: true, guess: true, why: "short form" }; // 10 2
    }
    return null;
  }

  /** A number under 1,000 in words or digits. form: plain, pair (two-five), hundreds (two fifty), decimal, teens. */
  function small(T, i) {
    const t = T[i], n = T[i + 1];
    if (!t) return null;
    if (t.num !== null) return { v: t.num, i: i + 1, form: /\./.test(t.raw) ? "decimal" : "plain" };
    if (t.w === "a" && n && n.w === "hundred") return { v: 100, i: i + 2, form: "plain", hundred: true };
    if (isTens(t)) {
      if (joined(n) && isUnit(n) && UNIT[n.w] < 10) {
        const a = TENS[t.w] + UNIT[n.w], x = T[i + 2], y = T[i + 3];
        if (joined(x) && isUnit(x) && UNIT[x.w] < 10 && !(joined(y) && (isUnit(y) || isTens(y) || y.num !== null || y.w === "point")))
          return { v: a + UNIT[x.w] / 10, i: i + 3, form: "pair", a, b: UNIT[x.w] }; // twenty seven five
        if (joined(x) && x.w === "point" && joined(y) && isUnit(y)) { // twenty seven point five
          let j = i + 3, d = "";
          while (joined(T[j]) && isUnit(T[j]) && UNIT[T[j].w] < 10) d += UNIT[T[j++].w];
          if (d) return { v: +(a + "." + d), i: j, form: "decimal" };
        }
        return { v: a, i: i + 2, form: "plain" };
      }
      return { v: TENS[t.w], i: i + 1, form: "plain", tens: true };
    }
    if (!isUnit(t)) return null;
    const a = UNIT[t.w];
    if (!joined(n)) return { v: a, i: i + 1, form: "plain" };
    if (n.w === "point" && isUnit(T[i + 2])) {
      let j = i + 2, d = "";
      while (T[j] && isUnit(T[j]) && UNIT[T[j].w] < 10) d += UNIT[T[j++].w];
      if (d) return { v: +(a + "." + d), i: j, form: "decimal" };
    }
    if (isUnit(n) && UNIT[n.w] < 10) {
      const x = T[i + 2];
      if (joined(x) && (isUnit(x) || isTens(x))) return null; // one two three: counting, not a price
      return { v: a + UNIT[n.w] / 10, i: i + 2, form: "pair", a, b: UNIT[n.w] };
    }
    if (isTens(n)) {
      const x = small(T, i + 1);
      return { v: a * 100 + x.v, i: x.i, form: "hundreds" };
    }
    return { v: a, i: i + 1, form: "plain" };
  }

  function english(T, i) {
    const t = T[i];
    if (Object.hasOwn(SLANG, t.w)) return { value: SLANG[t.w], i: i + 1, guess: true, strong: true, why: "slang for a note" };
    if ((t.w === "half" || t.w === "quarter")) {
      let j = i + 1;
      if (T[j] && (T[j].w === "a" || T[j].w === "of")) j++;
      const s = scaleAt(T[j]);
      return s >= K ? { value: s * (t.w === "half" ? 0.5 : 0.25), i: j + 1, strong: true } : null;
    }
    if (t.w === "a" && T[i + 1] && scaleAt(T[i + 1]) && T[i + 1].w.length > 2) return { value: scaleAt(T[i + 1]), i: i + 2, strong: true };
    if (t.num !== null && /^0\d{6,}|^\d{12,}/.test(t.raw)) return null; // phone and account numbers
    const [u, h, c] = [T[i + 1], T[i + 2], T[i + 3]];
    if (isTens(t) && joined(u) && isUnit(u) && UNIT[u.w] < 10 && joined(h) && isUnit(h) && UNIT[h.w] < 10 && joined(c) && isTens(c)) { // twenty seven two fifty
      const x = small(T, i + 3);
      if (x.form === "plain" && !scaleAt(T[x.i])) {
        const value = (TENS[t.w] + UNIT[u.w]) * K + UNIT[h.w] * 100 + x.v;
        return { value, options: [value], i: x.i, strong: true, guess: true, why: "short form" };
      }
    }
    const sp = spoken(T, i);
    if (sp) return sp;
    let r = small(T, i);
    if (!r) return null;
    let j = r.i, v = r.v;

    // twenty-something thousand
    if (r.tens && T[j] && T[j].w === "something" && scaleAt(T[j + 1])) {
      const s = scaleAt(T[j + 1]);
      return { value: null, min: (v + 1) * s, max: (v + 9) * s, i: j + 2, strong: true };
    }
    // same digit twice: "two-two thousand" is usually a price for each item
    if (r.form === "pair" && T[j] && joined(T[j]) && T[j].w === "hundred") {
      const whole = r.a * K + r.b * 100;
      return r.a === r.b ? { value: r.a * 100, each: true, options: [r.a * 100, whole], i: j + 1, strong: true, why: "said twice" } : { value: whole, i: j + 1, strong: true };
    }
    if (r.form === "pair" && r.a === r.b) {
      const s = scaleAt(T[j]);
      return { value: r.a * (s || K), each: true, options: [r.a * (s || K), Math.round(r.v * (s || K))], i: j + (s ? 1 : 0), strong: true, why: "said twice" };
    }
    if (T[j] && joined(T[j]) && T[j].w === "hundred" && r.form === "plain") { v *= 100; j++; r = { ...r, form: "plain", hundred: true }; }
    if (r.hundred) {
      let q = j;
      if (T[q] && T[q].w === "and") q++;
      const x = T[q] && (isUnit(T[q]) || isTens(T[q])) && small(T, q);
      if (x && x.form === "plain" && x.v < 100) { v += x.v; j = x.i; }
    }
    if (T[j] && T[j].w === "and" && T[j + 1] && T[j + 1].w === "a" && T[j + 2] && T[j + 2].w === "half") { v += 0.5; j += 3; }
    const s = scaleAt(T[j]);
    if (s) {
      j++;
      let total = Math.round(v * s * 100) / 100, last = s;
      for (;;) { // three k five hundred; one million two hundred thousand
        let q = j;
        if (T[q] && T[q].w === "and") q++;
        if (!T[q] || !joined(T[q]) || !(T[q].num !== null || isUnit(T[q]) || isTens(T[q]) || T[q].w === "a")) break;
        const x = english(T, q);
        if (!x || !(x.value < last) || x.options || x.guess || x.form === "pair") break;
        if (x.weak && q === j && !(x.value >= 100) && !isTens(T[q])) break; // "5k three pieces"
        total += x.value; j = x.i; last = x.value;
      }
      return { value: total, i: j, strong: true };
    }
    if (T[j] && /^bags?$/.test(T[j].w) && r.form === "plain" && !(T[j + 1] && T[j + 1].w === "of"))
      return { value: v * K, options: [v * K], i: j + 1, strong: true, guess: true, why: "a bag is slang for ₦1,000" };
    if (r.form === "pair") return { value: Math.round(v * K), options: [Math.round(v * K), Math.round(v * M)], i: j, strong: true, form: "pair", why: "short form" };
    if (r.form === "hundreds") return { value: v, options: [v, v * K], i: j, strong: true, why: "short form" };
    if (r.form === "decimal") return { value: Math.round(v * K), options: [Math.round(v * K), Math.round(v * M)], i: j, strong: true, bare: v, why: "no size word" };
    return { value: v, i: j, weak: v < K && !r.hundred, strong: v >= K || !!r.hundred, bare: v };
  }

  // ---------- Yoruba (words without accents) ----------
  const YU = { ...dict("kan meji meta merin marun mefa meje mejo mesan mewa mokanla mejila metala merinla"), mewaa: 10, medogun: 15, meedogun: 15 };
  const YT = { ogun: 20, ogbon: 30, ogoji: 40, aadota: 50, adota: 50, ogota: 60, aadorin: 70, adorin: 70, ogorin: 80, aadorun: 90, adorun: 90, ogorun: 100 };
  const YH = { igba: 200, igbeo: 200, oodunrun: 300, odunrun: 300, irinwo: 400, eedegbeta: 500, edegbeta: 500, egbeta: 600, eedegberin: 700, edegberin: 700, egberin: 800, eedegberun: 900, edegberun: 900 };
  const YOLD = { egbefa: 1200, egbeje: 1400, egbejo: 1600, egbesan: 1800, egbaa: 2000, egbewa: 2000, egbeedogun: 3000, egbaaji: 4000, egbeedogbon: 5000, egbaata: 6000, egbaarin: 8000, egbaarun: 10000, egbaawaa: 20000 };
  const has = (d, t) => t && Object.hasOwn(d, t.w);

  function yoruba(T, i) {
    const t = T[i];
    if (has(YOLD, t)) return { value: YOLD[t.w], i: i + 1, strong: true, guess: true, why: "older counting style" };
    const scale = t.w === "egberun" ? K : /^mili?o?o?nu$/.test(t.w) ? M : 0;
    if (scale) {
      let j = i + 1, n = 1, each = false;
      if (has(YU, T[j])) {
        n = YU[T[j].w]; j++;
        if (T[j] && T[j].w === T[j - 1].w) { each = true; j++; }
      } else if (T[j] && T[j].w === "lona") {
        const x = T[j + 1] && under1000(T, j + 1);
        if (!x) return null;
        n = x.v; j = x.i;
      }
      let v = n * scale;
      if (T[j] && /^aa?bo$/.test(T[j].w)) { v += scale / 2; j++; }
      if (T[j] && T[j].w === "ati" && T[j + 1]) {
        const x = yoruba(T, j + 1);
        if (x && x.value < scale) { v += x.value; j = x.i; }
      }
      return { value: v, each, i: j, strong: true };
    }
    const x = under1000(T, i);
    return x && { value: x.v, i: x.i, strong: true };

    function under1000(T, i) {
      const t = T[i];
      if (has(YH, t)) {
        let v = YH[t.w], j = i + 1;
        if (T[j] && T[j].w === "ati" && has(YT, T[j + 1])) { v += YT[T[j + 1].w]; j += 2; }
        return { v, i: j };
      }
      if (t.w === "ogorun" && has(YU, T[i + 1]) && YU[T[i + 1].w] < 10) return { v: 100 * YU[T[i + 1].w], i: i + 2 };
      if (has(YT, t)) return { v: YT[t.w], i: i + 1 };
      return null;
    }
  }

  // ---------- Hausa ----------
  const HU = { ...dict("daya biyu uku hudu biyar shida bakwai takwas tara goma"), guda: 1 };
  const HT = { ashirin: 20, talatin: 30, arbain: 40, hamsin: 50, sittin: 60, sabain: 70, tamanin: 80, casain: 90 };

  function hausa(T, i, inner) {
    const w = j => (T[j] ? T[j].w : "");
    const unit = j => (has(HU, T[j]) && T[j].w !== "guda" ? HU[T[j].w] : 0);
    function tens(j) { // 1 to 99
      if (w(j) === "goma") return w(j + 1) === "sha" && unit(j + 2) ? { v: 10 + unit(j + 2), i: j + 3 } : { v: 10, i: j + 1 };
      if (has(HT, T[j])) return w(j + 1) === "da" && unit(j + 2) && unit(j + 2) < 10 ? { v: HT[w(j)] + unit(j + 2), i: j + 3, short: HT[w(j)], tail: unit(j + 2) } : { v: HT[w(j)], i: j + 1 };
      return unit(j) ? { v: unit(j), i: j + 1, unit: true } : null;
    }
    function hundreds(j) { // 1 to 999
      if (w(j) !== "dari") return tens(j);
      let v = 100, k = j + 1;
      if (unit(k) && unit(k) < 10) v = 100 * unit(k++);
      const x = w(k) === "da" && tens(k + 1);
      return x ? { v: v + x.v, i: x.i, short: v, tail: x.v } : { v, i: k };
    }
    let j = i;
    if (w(j) === "naira") { if (inner) return null; j++; }
    if (w(j) === "jaka") {
      const n = unit(j + 1);
      return { value: 200 * (n || 1), i: j + (n ? 2 : 1), strong: true, guess: true, why: "jaka means different amounts in different places" };
    }
    const scale = w(j) === "dubu" ? K : /^mili?yan$/.test(w(j)) ? M : 0;
    if (!scale) {
      if (w(j) !== "dari" && j === i && !(has(HT, T[j]) && !inner)) { if (!inner) return null; }
      const x = hundreds(j);
      return x && { value: x.v, i: x.i, strong: true };
    }
    j++;
    const n = hundreds(j) || { v: 1, i: j };
    j = n.i;
    let v = n.v * scale, options, each = false;
    if (n.short) options = [v, n.short * scale + n.tail];
    if (n.unit && w(j) === w(j - 1)) { each = true; j++; }
    if (w(j) === "da" && w(j + 1) === "rabi") { v += scale / 2; j += 2; options = undefined; }
    else if (w(j) === "da" && T[j + 1]) {
      const x = hausa(T, j + 1, true);
      if (x && x.value < scale) { v += x.value; j = x.i; options = undefined; }
    }
    return { value: v, options, each, i: j, strong: true, why: options && "two ways to group the words", say: true };
  }

  // ---------- Igbo ----------
  const IU = { ...dict("otu abuo ato ano ise isii asaa asato itoolu"), abua: 2, isi: 6, iteghete: 9, itolu: 9 };

  function igbo(T, i, inner) {
    const w = j => (T[j] ? T[j].w : "");
    const unit = j => (has(IU, T[j]) ? IU[T[j].w] : 0);
    function tens(j) { // iri na ise 15, iri abuo 20, iri abuo na ise 25
      if (w(j) !== "iri") return unit(j) ? { v: unit(j), i: j + 1, unit: true } : null;
      let v = 10, k = j + 1;
      if (unit(k) > 1) v = 10 * unit(k++);
      return w(k) === "na" && unit(k + 1) ? { v: v + unit(k + 1), i: k + 2, short: v, tail: unit(k + 1) } : { v, i: k };
    }
    function hundreds(j) {
      let k = j;
      if (w(k) === "otu" && w(k + 1) === "nari") k++;
      if (w(k) !== "nari") return tens(j);
      let v = 100; k++;
      if (unit(k)) v = 100 * unit(k++);
      const x = w(k) === "na" && tens(k + 1);
      return x ? { v: v + x.v, i: x.i, short: v, tail: x.v } : { v, i: k };
    }
    const size = j => (w(j) === "puku" ? K : w(j) === "nde" ? M : 0);
    let j = i;
    if (w(j) === "naira") { if (inner) return null; j++; }
    let n = null, scale = size(j);
    if (scale) { j++; n = hundreds(j); }
    else { // otu puku, otu nari puku
      const x = hundreds(j);
      if (!x) return null;
      if (size(x.i)) { scale = size(x.i); n = { ...x, i: x.i + 1, short: 0, unit: false }; }
      else return x.unit && !inner && j === i ? null : { value: x.v, i: x.i, strong: true };
    }
    n = n || { v: 1, i: j };
    j = n.i;
    let v = n.v * scale, options, each = false;
    if (n.short) options = [v, n.short * scale + n.tail];
    if (n.unit && w(j) === w(j - 1)) { each = true; j++; }
    if (w(j) === "na" && w(j + 1) === "okara") { v += scale / 2; j += 2; options = undefined; }
    else if (w(j) === "na" && T[j + 1]) {
      const x = igbo(T, j + 1, true);
      if (x && x.value < scale) { v += x.value; j = x.i; options = undefined; }
    }
    return { value: v, options, each, i: j, strong: true, why: options && "two ways to group the words" };
  }

  // ---------- what the talk is about ----------
  const TOPICS = [
    [/\b(rent|car|land|plot|house|flat|contract|wedding|event)\b/, 1e5, 5e8],
    [/\b(phone|laptop|generator|tv|television|fridge|school fees|loan|salary)\b/, 2e4, 5e6],
    [/\b(food|rice|stew|plate|lunch|snack|drink|fare|bus|taxi|bike|t-?shirt|shirts?|handbag|market|fruit|tip|sachets?|books?)\b/, 20, 6e4],
  ];
  const BIG = 1e5;

  // ---------- main ----------
  function find(T) {
    const out = [];
    for (let i = 0; i < T.length;) {
      let run = i; // one two three: counting, not a price
      while (isUnit(T[run]) && (run === i || joined(T[run]))) run++;
      if (run - i > 2) { i = run; continue; }
      let best = null;
      for (const [lang, fn] of [["Yoruba", yoruba], ["Hausa", hausa], ["Igbo", igbo], ["English or Pidgin", english]]) {
        const r = fn(T, i);
        if (r && r.i > i && (!best || r.i > best.i)) best = { ...r, lang };
      }
      if (!best) { i++; continue; }
      const m = { ...best, a: i, z: best.i, s: T[i].s, e: T[best.i - 1].e, from: T[i].from, to: T[best.i - 1].to };
      const before = T[i - 1], after = T[best.i];
      const sign = before && /^(₦|#|n|ngn|naira)$/.test(before.w);
      const named = after && /^(naira|ngn)$/.test(after.w);
      if (m.weak && (sign || named)) {
        m.weak = false; m.strong = true;
        if (named && m.value <= 12) { m.options = [m.value * K, m.value]; m.value *= K; m.guess = true; m.why = "in slang, one naira can mean ₦1,000"; }
      }
      if (sign && m.bare && /\./.test(T[i].raw) && !m.weak) { m.value = m.bare; m.options = undefined; }
      if (m.weak && before && /^(at|by|on|page|room|number|no)$/.test(before.w)) m.skip = true;
      // "3 shirts", "4 bags of rice": a count of things, not money
      if (m.weak && m.value < 50 && after && joined(after) && !/^(o|oo|ni|ne|abeg|last|only|each|per|for|not|no|to|and)$/.test(after.w)) m.count = true;
      if (!m.skip) out.push(m);
      i = best.i;
    }
    return out;
  }

  function parse(text, opts = {}) {
    text = String(text);
    const { list: T, s } = tokens(text);
    let all = find(T);
    const none = { found: false, kind: "none", amount: null, ask: false, options: [], question: "", matches: [], notes: [] };
    if (!all.length) return none;
    const between = (a, b) => s.slice(a.e, b.s);
    const near = m => s.slice(0, m.s);
    const notes = [];
    const R = { found: true, kind: "exact", amount: null, ask: false, options: [], question: "", lang: null, matches: [], notes };

    // about: typical price range, given directly or worked out from the words
    let rest = s;
    for (const m of all) rest = rest.slice(0, m.s) + " ".repeat(m.e - m.s) + rest.slice(m.e);
    let range = opts.typical || null;
    if (!range) for (const words of [plain(String(opts.about || "")).out, rest]) {
      const hit = TOPICS.find(t => t[0].test(words));
      if (hit) { range = [hit[1], hit[2]]; break; }
    }
    const fits = v => !range || (v >= range[0] && v <= range[1]);

    // "X, not Y": keep X, and let it borrow Y's size word
    for (let k = 0; k + 1 < all.length; k++) {
      if (/\b(not|no be)\b/.test(between(all[k], all[k + 1]))) {
        const [x, y] = [all[k], all[k + 1]];
        if (x.weak && y.value >= K && y.value % K === 0 && x.value < K) { x.value *= K; x.weak = false; x.strong = true; }
        notes.push("Ignored the amount being corrected.");
        x.options = x.options && x.options.filter(o => o === x.value); x.settled = true;
        all = all.filter(m => m !== y);
      }
    }
    // ranges
    for (let k = 0; k + 1 < all.length; k++) {
      const [x, y] = [all[k], all[k + 1]], mid = between(x, y);
      if (/^\s*(to|-)\s*(₦|#)?\s*$/.test(mid) || (/^\s*(and|to)\s*(₦|#)?\s*$/.test(mid) && /\bbetween\s*(₦|#)?\s*$/.test(near(x)))) {
        let lo = x.value; const hi = y.value;
        if (x.weak && !y.weak) { const f = hi >= M ? M : hi >= K ? K : 1; if (lo * f <= hi) lo *= f; }
        if (lo < hi && hi >= 100) return done({ kind: "range", min: lo, max: hi, ask: true, used: [x, y], question: `Which amount between ${naira(lo)} and ${naira(hi)}?` });
      }
    }

    const strong = all.filter(m => !m.weak), weak = all.filter(m => m.weak);
    const main = strong.length ? strong : weak.filter(m => !m.count).slice(-1);
    if (!main.length) return none;
    const one = main[0];
    if (one.min) return done({ kind: "range", min: one.min, max: one.max, ask: true, used: [one], question: `About how much exactly, between ${naira(one.min)} and ${naira(one.max)}?` });

    // an addition or discount against another amount: "add 500 to the 4k"
    if (all.length === 2 && all.some(m => m.weak) && all.some(m => m.strong)) {
      const [x, y] = all, mid = between(x, y);
      if (x.value < y.value && /\badd\b/.test(near(x)) && /\b(to|on)\b/.test(mid)) return done({ amount: x.value + y.value, used: all, note: `${naira(x.value)} added to ${naira(y.value)}.` });
      if (x.value < y.value && x.value >= 50 && /\b(remove|comot|minus|subtract)\b/.test(near(x))) return done({ amount: y.value - x.value, used: all, note: `${naira(x.value)} taken off ${naira(y.value)}.` });
    }

    // "10 to 12" is more likely a range than ₦10,212
    if (main.length === 1 && one.likelyRange) return done({ kind: "range", min: one.range[0], max: one.range[1], ask: true, used: [one], question: `Do you mean from ${naira(one.range[0])} to ${naira(one.range[1])}, or ${naira(one.value)}?` });

    // choose a reading for each amount
    for (const m of main) {
      if (m.weak) { m.options = [m.value, m.value * K, ...(m.value > 10 && m.value < 100 && m.value % 10 ? [(m.value / 10 | 0) * K + m.value % 10 * 100] : [])]; m.why = "no size word"; }
      if (m.options && m.options.length > 1 && !m.each && !m.settled) {
        const ok = m.options.filter(fits);
        if (range && ok.length) m.value = ok.includes(m.value) ? m.value : ok[0];
        m.unsure = !range || ok.length !== 1 || m.value >= BIG;
      } else m.unsure = !!m.guess || !!(m.options && m.options.length > 1);
      if (m.unsure && m.why) notes.push(m.why[0].toUpperCase() + m.why.slice(1) + ".");
    }

    // sums and roles
    if (main.length === 2) {
      const [x, y] = main, mid = between(x, y);
      if (/\b(add|plus)\b/.test(near(x)) && /\b(to|on)\b/.test(mid) || /^\s*plus\s*$/.test(mid)) return done({ amount: x.value + y.value, used: main, note: `${naira(x.value)} added to ${naira(y.value)}.` });
      if (/\b(remove|comot|minus|subtract|take)\b/.test(near(x)) && y.value > x.value) return done({ amount: y.value - x.value, used: main, note: `${naira(x.value)} taken off ${naira(y.value)}.` });
      if (/\bchange\b/.test(mid)) return done({ kind: "change", amount: x.value, paid: y.value, used: main, ask: true, question: `Do you want ${naira(x.value)} change from ${naira(y.value)}?` });
    }
    if (main.length > 1) {
      const owed = main.find(m => /\b(remain|remaining|balance|owe)\b/.test(near(m).slice(-24)));
      if (!owed) return done({ kind: "several", amount: null, amounts: main.map(m => m.value), ask: true, used: main, question: "Which amount do you mean: " + main.map(m => naira(m.value)).join(", ") + "?" });
      return done({ kind: "balance", amount: owed.value, used: [owed], ask: owed.unsure });
    }
    const pre = near(one), post = s.slice(one.e), m = one;
    if (/\bhalf\b/.test(rest) && /\b(total|altogether|complete)\b/.test(rest)) return done({ amount: m.value / 2, total: m.value, used: main, ask: m.unsure, note: `Half of ${naira(m.value)}.` });
    if (/\b(remain|remaining|balance|owe)\b/.test(pre)) return done({ kind: "balance", amount: m.value, used: main, ask: m.unsure });
    if (/\b(add)\b/.test(pre)) return done({ kind: "increase", amount: m.value, used: main, ask: m.unsure, note: "An increase, not the full price." });
    if (/\b(remove|comot|minus|subtract)\b/.test(pre)) return done({ kind: "reduction", amount: m.value, used: main, ask: m.unsure, note: "A reduction, not the full price." });
    if (/\b(no reach|not up to|less than|under|below|at most|no pass|maximum)\s*$/.test(pre)) return done({ kind: "atMost", max: m.value, used: main, ask: true, question: `Less than ${naira(m.value)}. How much exactly?` });
    if (/\b(pass|more than|over|above|at least)\s*$/.test(pre) || /^\s*(plus|\+)/.test(post)) return done({ kind: "atLeast", min: m.value, used: main, ask: true, question: `More than ${naira(m.value)}. How much exactly?` });

    // three for one thousand; 5k each, three of them
    const count = weak.find(c => c !== m && Number.isInteger(c.value) && c.value > 1);
    const each = m.each || /\b(each|apiece|per)\b/.test(rest);
    if (count && count.e < m.s && /^\s*for\s*(₦|#)?\s*$/.test(between(count, m))) return done({ amount: m.value, quantity: count.value, used: main, ask: m.unsure, note: `${naira(m.value)} for all ${count.value}.` });
    if (count && each) return done({ amount: m.value * count.value, each: m.value, quantity: count.value, used: main, ask: m.unsure, note: `${count.value} at ${naira(m.value)} each.` });
    const rough = /\b(about|around|roughly|like|almost|reach like|nearly)\s*$/.test(pre);
    return done({ amount: m.value, each: each ? m.value : undefined, approximate: rough || undefined, used: main, ask: m.unsure || rough, note: each ? "A price for each item, not a total." : "" });

    function done(r) {
      const used = r.used, first = used[0];
      const out = { ...R, ...r, lang: first.lang, matches: used.map(u => ({ text: text.slice(u.from, u.to), from: u.from, to: u.to, value: u.value })) };
      delete out.used;
      if (out.each === undefined) delete out.each;
      if (out.approximate === undefined) delete out.approximate;
      if (r.note) notes.push(r.note);
      delete out.note;
      if (out.ask && used.length === 1 && first.options && out.amount !== null) out.options = [...new Set([first.value, ...first.options])];
      if (out.ask && !out.question) {
        if (first.range) out.question = `Do you mean ${naira(first.value)}, or from ${naira(first.range[0])} to ${naira(first.range[1])}?`;
        else if (first.pairOf) out.question = `Do you mean ${naira(first.value)}, or the numbers ${first.pairOf[0]} and ${first.pairOf[1]}?`;
        else if (first.each && out.options.length > 1) out.question = `Do you mean ${naira(out.options[0])} each, or ${naira(out.options[1])}?`;
        else if (out.options.length > 1) out.question = "Do you mean " + out.options.slice(0, 3).map(naira).join(" or ") + "?";
        else out.question = `Do you mean ${out.approximate ? "about " : ""}${naira(out.amount)}?`;
      }
      out.notes = [...new Set(notes)];
      return out;
    }
  }

  function naira(n) {
    const d = Number.isInteger(n) ? 0 : 2;
    return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  return { parse, naira, version: "0.2.0" };
});
