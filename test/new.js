// Phrases that were not used to write the library. want: amount, or [min,max], or null for "no money here".
const { parse, naira } = require("../moneytalk.js");
const list = [
 ["How much be the yam? Na three-five", "market", 3500], ["I go pay four k", "", 4000], ["my rent na 650k per year", "", 650000],
 ["Send 12,500 to Musa", "", 12500], ["₦3,750.50", "", 3750.5], ["N5000", "", 5000], ["NGN 2.5m", "", 2500000], ["#1500", "", 1500],
 ["The generator na one eighty", "generator", 180000], ["the land is twelve million five hundred thousand", "", 12500000],
 ["six thousand seven hundred and fifty naira", "", 6750], ["fifteen-five", "food", 15500], ["twenty-five k", "", 25000], ["twenty five thousand", "", 25000],
 ["Call me on 08031234567", "", null], ["We dey come tomorrow", "", null], ["I will be there by 5", "", null], ["one two three", "", null],
 ["Buy 3 shirts for 7k", "", 7000], ["4 bags of rice", "", null], ["10k to 15k", "", [10000, 15000]], ["50-60k", "", [50000, 60000]], ["100k plus", "", [100000, undefined]],
 ["one point two million", "", 1200000], ["quarter million", "", 250000], ["the wedding go cost three-five", "wedding", 3500000],
 ["two and a half k", "", 2500], ["dash am two hundred", "", 200], ["fifty naira", "", 50], ["I owe am 45k", "", 45000],
 ["Ẹgbẹ̀rún mẹ́ta àti igba", "", 3200], ["egberun lona aadota", "", 50000], ["Mílíọ̀nù méjì", "", 2000000], ["egberun merin aabo ni mo ni", "", 4500], ["owó mi ti tán", "", null],
 ["naira dubu goma sha biyu da ɗari huɗu da hamsin", "", 12450], ["Naira dubu saba'in da biyu", "", 72000], ["dubu biyar da hamsin", "", 5050], ["ina kwana", "", null], ["miliyan biyu da dubu dari uku", "", 2300000],
 ["puku iri abụọ na ise", "", 25000], ["narị asaa", "", 700], ["puku narị abụọ", "", 200000], ["puku atọ na narị anọ na iri ise", "", 3450], ["kedu ka ị mere", "", null], ["nde abụọ", "", 2000000],
 ["make e be 8k last", "", 8000], ["na 5k I carry come but e be 7k", "", null, "several"], ["remove 200 from the 3k", "", 2800], ["I bought it 2,000 each, 4 of them", "", 8000],
 ["thirteen k no be thirty", "", 13000], ["one hundred and twenty k", "", 120000], ["1.5k", "", 1500], ["₦1.5", "", 1.5], ["half k", "", 500], ["2 million naira", "", 2000000], ["I have three children", "", null], ["sell am for 5", "", 5], ["e get 20 pieces", "", null],
 // real phrases from a Nigerian speaker, and the ways speech to text may write them
 ["ten two fifty", "", 10250], ["10 to 50", "", 10250], ["10 250", "", 10250], ["10 2 50", "", 10250], ["10-250", "", null, "any"], ["ten two", "", 10200], ["10 to", "", 10200], ["10 2", "", 10200], ["8k", "", 8000], ["8 K.", "", 8000], ["eight k", "", 8000], ["5.2", "", 5200], ["five point two", "", 5200], ["five two", "", 5200],
 ["one two fifty", "", 1250], ["from 10 to 15k", "", [10000, 15000]], ["I want to buy two", "", null, "any"], ["between 10 and 50k", "", [10000, 50000]], ["send 5k to Musa", "", 5000], ["15 to 10", "", 15210], ["10 to 12", "", [10000, 12000]],
 ["add five hundred to am", "", 500],
 ["twenty seven five", "", 27500], ["twenty-seven-five", "", 27500], ["Market money na thirty two five", "", 32500], ["forty five two", "", 45200], ["ninety nine nine", "", 99900],
 ["twenty seven five hundred", "", 27500], ["twenty seven five k", "", 27500], ["twenty seven k five hundred", "", 27500], ["twenty seven thousand five hundred", "", 27500],
 ["twenty seven two fifty", "", 27250], ["twenty seven point five k", "", 27500], ["twenty seven point five million", "", 27500000],
];
let ok = 0;
for (const [t, about, want, kind] of list) {
  const r = parse(t, { about });
  const good = kind === "any" ? true : kind ? r.kind === kind : want === null ? !r.found : Array.isArray(want) ? r.min === want[0] && r.max === want[1] : r.amount === want;
  ok += good; if (!good) console.log("MISS", t, "| want", want, "| got", r.kind, r.amount, r.min, r.max, r.options.join("/"));
}
console.log(`new phrases ${ok}/${list.length}`);

// Every generated amount is written out in words, then read back.
const E1 = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), E10 = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const e99 = n => n < 20 ? E1[n - 1] : E10[(n / 10 | 0) - 2] + (n % 10 ? "-" + E1[n % 10 - 1] : "");
const e999 = n => [n >= 100 && E1[(n / 100 | 0) - 1] + " hundred", n % 100 && e99(n % 100)].filter(Boolean).join(" and ");
const H1 = "ɗaya biyu uku huɗu biyar shida bakwai takwas tara goma".split(" "), H10 = "ashirin talatin arba'in hamsin sittin saba'in tamanin casa'in".split(" ");
const h99 = n => n <= 10 ? H1[n - 1] : n < 20 ? "goma sha " + H1[n - 11] : H10[(n / 10 | 0) - 2] + (n % 10 ? " da " + H1[n % 10 - 1] : "");
const h999 = n => [n >= 100 && "ɗari" + (n >= 200 ? " " + H1[(n / 100 | 0) - 1] : ""), n % 100 && h99(n % 100)].filter(Boolean).join(" da ");
const I1 = "otu abụọ atọ anọ ise isii asaa asatọ itoolu".split(" ");
const i99 = n => n < 10 ? I1[n - 1] : "iri" + (n >= 20 ? " " + I1[(n / 10 | 0) - 1] : "") + (n % 10 ? " na " + I1[n % 10 - 1] : "");
const i999 = n => [n >= 100 && "narị" + (n >= 200 ? " " + I1[(n / 100 | 0) - 1] : ""), n % 100 && i99(n % 100)].filter(Boolean).join(" na ");
const big = (f, sc, and, first) => n => [n >= 1000 && (first ? sc + " " + f(n / 1000 | 0) : f(n / 1000 | 0) + " " + sc), n % 1000 && f(n % 1000)].filter(Boolean).join(and);
const gens = { English: big(e999, "thousand", " "), Hausa: n => "naira " + big(h999, "dubu", " da ", true)(n), Igbo: n => "naịra " + big(i999, "puku", " na ", true)(n) };
for (const [lang, say] of Object.entries(gens)) {
  let good = 0, asked = 0, n = 0, miss = [];
  for (let v = 50; v < 1e6; v += v < 20000 ? 50 : 1250) {
    n++; const r = parse(say(v), {});
    if (r.amount === v) good++; else if (r.ask && r.options.includes(v)) asked++; else miss.push(v + " " + say(v) + " -> " + r.amount);
  }
  console.log(`${lang}: ${good} right, ${asked} asked with the right choice offered, ${miss.length} wrong of ${n}`, miss.slice(0, 4));
}
