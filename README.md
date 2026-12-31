# Money Talk

Money Talk helps apps understand naira amounts the way Nigerians say them. It reads Nigerian English, Pidgin, Yoruba, Hausa and Igbo so far, and we want to add every other Nigerian language people can teach us.

A trader says "two-five" and means ₦2,500. A landlord says "two-five" and means ₦2,500,000. Chat and voice apps often get this wrong. Money Talk works out the amount, and when a phrase is unclear, it gives the app a question to ask instead of guessing.

| Someone says | Money Talk reads |
|---|---|
| "ten two fifty" | ₦10,250 |
| "Abeg send me 5k" | ₦5,000 |
| "Ẹgbẹ̀rún méjì ààbọ̀" (Yoruba) | ₦2,500 |
| "Dubu biyu da rabi" (Hausa) | ₦2,500 |
| "Puku abụọ na narị ise" (Igbo) | ₦2,500 |
| "Rent is two-five" | Asks: "Do you mean ₦2,500,000 or ₦2,500?" |

It could be useful in chat apps, keyboards, chatbots, voice assistants, and any app where people type or say orders, sales or expenses in their own words.

## Where the project is now

**Early version (0.2).** It works and you can try it, but don't rely on it for real payments yet.

- **Done:** a working JavaScript version covering the first five languages.
- **Happening now:** native speakers are being asked to check the first 100 phrases. An AI drafted most of them, so some may be wrong.
- **Also open:** speakers of any other Nigerian language, such as Tiv, Edo, Ibibio, Kanuri, Ijaw, Nupe or Igala, can tell us how amounts are said in it.
- **Next:** correct the phrases where native speakers agree, then publish it on npm, where JavaScript developers get their packages.

## Help us get it right

You don't need to be a developer. If you speak Nigerian English, Pidgin, Yoruba, Hausa, Igbo or any other Nigerian language, [check or add some phrases in this short form](https://docs.google.com/forms/d/e/1FAIpQLSf3L88ABwyI51cvTWtBEf1qBiWZdYiUlOt0ACDX3yKL-aVm5w/viewform). It doesn't ask for your name, phone number or email. One answer never changes a phrase by itself. We look for several people who agree.

If you use GitHub, you can also [report a wrong amount or suggest a phrase](https://github.com/SHABA01/money-talk/issues). Tell us the phrase, the language, and the amount you would expect.

## Use it in your app

Money Talk is one JavaScript file. It needs no other packages, uses no AI and sends nothing over the internet.

Install it from GitHub:

```
npm install github:SHABA01/money-talk
```

Then give it what the person said:

```js
const { parse } = require("money-talk");

const result = parse("twenty two fifty");

if (result.ask) {
  console.log(result.question); // "Do you mean ₦20,250 or ₦22,050 or ₦2,250?"
} else if (result.found) {
  console.log(result.amount);
} else {
  console.log("No amount found");
}
```

For a web page, download `moneytalk.js`, load it with a script tag and call `MoneyTalk.parse(...)`.

**Always show the person the amount and let them confirm it before any money moves.**

### Tell it what the talk is about

The same words can mean different amounts, so a little context helps:

```js
parse("Na two-five", { about: "plate of food" }).amount; // 2500
```

| Option | What it does |
|---|---|
| `about` | A few words on the subject, such as "yearly rent" |
| `typical` | A usual price range in naira, such as `[500, 20000]`, used instead of `about` |

### What you get back

| Field | Meaning |
|---|---|
| `found` | Whether there was an amount in the text |
| `amount` | The amount in naira, or `null` when there isn't a single one |
| `ask` | When `true`, show `question` to the person before doing anything |
| `question` | The question to show |
| `options` | The amounts it could be, most likely first. It can be empty. |
| `kind` | `exact`, `range`, `atLeast`, `atMost`, `increase`, `reduction`, `balance`, `change`, `several` or `none` |

### Run the tests

Download the repo, then run `npm test`.

## Who is behind it

Money Talk was created by Philip Shaba at IdeaCodex Labs, who leads the project. The phrases are being checked by volunteers, who stay anonymous because the form doesn't ask for names.

## Licence

Free to use, change and share, including in paid products, under [Apache 2.0](LICENSE). If you pass on the code, changed or not, keep the licence, the copyright line and the credit in [NOTICE](NOTICE).
