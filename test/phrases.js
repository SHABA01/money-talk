// Compares the library with the 100 draft phrases (not yet checked by native speakers).
const { parse } = require("../moneytalk.js"), list = require("../phrases.json");
let amount = 0, ask = 0;
list.forEach((p, i) => {
  const r = parse(p.text, { about: p.about });
  const a = r.amount === p.amount && r.found, q = r.ask === p.ask;
  amount += a; ask += q;
  if (!a || !q) console.log(i + 1, a ? "" : "AMOUNT", q ? "" : "ask", "|", p.text, "|", p.about, "| want", p.amount, p.ask, "| got", r.kind, r.amount, r.ask, r.options.join("/"));
});
console.log(`amounts ${amount}/${list.length}, ask-first ${ask}/${list.length}`);
