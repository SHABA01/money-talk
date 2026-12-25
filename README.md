# Money talk

Reads naira amounts the way Nigerians say them, in English, Pidgin, Yoruba, Hausa and Igbo. When a phrase is unclear, it gives you the question to ask instead of guessing.

It's one JavaScript file with no dependencies. It uses no AI and sends nothing over the internet.

> **Early version.** Most test phrases were drafted by an AI and haven't been checked by native speakers. Always confirm an amount before you move money.

## Use it

```js
const { parse } = require("./moneytalk.js");

parse("ten two fifty").amount;                          // 10250
parse("Na two-five", { about: "plate of food" }).amount; // 2500
parse("puku abụọ na narị ise").amount;                  // 2500

const r = parse("twenty two fifty");
r.amount;   // 20250
r.ask;      // true
r.question; // "Do you mean ₦20,250 or ₦22,050 or ₦2,250?"
```

In a browser, load `moneytalk.js` with a script tag and call `MoneyTalk.parse(...)`.

### Options

| Option | What it does |
|---|---|
| `about` | A few words on what the talk is about, such as "yearly rent". Helps choose between ₦2,500 and ₦2,500,000. |
| `typical` | A usual price range, such as `[500, 20000]`, used instead of `about`. |

### Result

| Field | Meaning |
|---|---|
| `amount` | The amount in naira, or `null` when there isn't a single one |
| `ask` | When `true`, show `question` to the person before acting |
| `options` | The amounts it could be, most likely first |
| `kind` | `exact`, `range`, `atLeast`, `atMost`, `increase`, `reduction`, `balance`, `change`, `several` or `none` |

## Test it

```
npm test
```

`index.html` is a page for trying phrases. Serve the folder with any local web server and open it.

## Credit

Created by Philip Shaba at IdeaCodex Labs.

## Licence

[Apache 2.0](LICENSE). You can use, change and share Money talk for free, including in paid products. If you pass on the code, changed or not, keep the licence, the copyright line and the credit in [NOTICE](NOTICE).
