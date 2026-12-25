# Misrule

A pupil writes 3/4 + 1/6 = 4/10. Misrule works out **which wrong rule** produced it, then seals a prediction of their **next** wrong answer in an envelope before they give it.

**Live:** https://harithnabilf.github.io/misrule/ (no login, no AI model, nothing leaves the browser)

Entry for [ConstructEd 2026](https://constructed-2026.devpost.com/), "Understand and Diagnose". Built on 25 December 2026.

## Try it in 30 seconds

Choose **Play a wrong rule**. You get a secret card with a wrong way of adding fractions. Follow it. The engine is only given the question and your answer, never the card. After about two answers it seals its prediction.

## How it works

`engine.js` is the whole engine: about 160 lines, no dependencies.

- **Ten wrong rules**, each a small function from a sum to the wrong answer it produces. Four of them come in two forms: always wrong, or wrong only when the bottom numbers differ.
- **Belief updating.** Every answer updates the probability of each rule, the correct method, and "no rule I know". An 8% slip allowance stops one careless answer from ruling anything out.
- **Choosing the question.** It asks the sum whose predicted answers are most spread out across the rules it still suspects.
- **The envelope.** At 90% belief and at least two answers, it computes the pupil's next answer before showing the question. A miss counts as evidence against the rule.
- **Breaking the rule.** It searches small sums for one where the pupil's rule gives an answer that can't be right: no bigger than a part you started with, or a whole made from two pieces that are too small.

## Evaluation

No real pupil has used Misrule. `npm run eval` reproduces everything below; the method and every failed case are in [eval/README.md](eval/README.md).

| Test | Result | What it can't show |
| --- | --- | --- |
| 30 pupils invented by an AI agent that hadn't seen the rules | 19 of 19 named when the method was in the library; 8 of 11 correctly not named when it wasn't; **3 wrongly named** (all six answers used) | They are invented |
| The same pupils, stopping at the first verdict as the app does | 19 of 19 named; **7 of 11 wrongly named** | The app's envelope step is a further check that this row leaves out |
| 11 real handwritten answers printed in Abdul Ghani & Maat (2018) | **4 of 11** explained by a rule in the library | Five pupils in one study |
| Simulated pupils, 10% slips, 4,500 sessions | Right rule named 98.6%, after 2.2 questions; envelope right 90.0% | They follow our own rules, so this flatters it |
| Same, with a fixed worksheet instead of chosen questions | 99.0%, after 2.3 questions | Choosing questions adaptively barely helps |

The rule library (commit `8a086d4`) was committed before the blind set was opened, and the engine wasn't changed after the results came in.

## Known limits

- Most pupils switch strategies between similar problems (Siegler & Pyke, 2013, as reported in a later review). Misrule assumes one rule at a time, and two of its three false diagnoses were pupils who switch.
- Two proper fractions, addition only.
- The research notes, including what couldn't be verified, are in [docs/research.md](docs/research.md).

## Run it

```
npm test        # engine tests
npm run eval    # rewrites eval/results.json
npx serve .     # or any static server
```

## Credits

By Harith Nabil, built with Claude Code and its AI agents (research, code, tests, evaluation, video). Fonts: Andika (SIL) and Gochi Hand, from Google Fonts. The demo video uses a synthetic voice (edge-tts). MIT licence.
