# Evaluation

Run `node eval/run.mjs` from the project folder. It takes about 15 seconds, needs no packages, writes `eval/results.json` and prints a summary. All random numbers are seeded, so a rerun gives the same file.

No real pupil has been tested. Read every number below with that in mind.

## A. Simulated pupils

Each simulated pupil follows one rule. There are 15 variants: the 10 wrong rules, four of which come in two forms (always, or only when the bottoms differ), plus the correct method. Each variant gets 300 sessions, so each row is 4,500 sessions.

With probability "slip" an answer is replaced by a near miss: the top or the bottom is off by 1 to 3. Questions stop when the engine reaches a verdict, or after 7.

- adaptive: the engine picks each question.
- worksheet: a fixed order, starting with the six sums used in part B.
- random: a random order from the same pool.

| Slip | Questions | Right rule named | Wrong rule named | Unsure | Mean questions | Next answer predicted |
|---|---|---|---|---|---|---|
| 0% | adaptive | 100.0% | 0.0% | 0.0% | 2.00 | 100.0% |
| 0% | worksheet | 100.0% | 0.0% | 0.0% | 2.00 | 100.0% |
| 0% | random | 100.0% | 0.0% | 0.0% | 2.08 | 100.0% |
| 10% | adaptive | 98.6% | 0.1% | 1.3% | 2.22 | 90.0% |
| 10% | worksheet | 99.0% | 0.0% | 0.9% | 2.28 | 89.9% |
| 10% | random | 98.4% | 0.2% | 1.4% | 2.27 | 89.9% |
| 20% | adaptive | 93.8% | 0.3% | 5.9% | 2.45 | 80.2% |
| 20% | worksheet | 95.2% | 0.8% | 4.0% | 2.62 | 79.8% |
| 20% | random | 94.2% | 0.5% | 5.3% | 2.50 | 80.2% |

What this does and does not show:

- Choosing questions adaptively is not a clear win. It saves at most 0.17 questions per session against the fixed worksheet, and with slips it names the right rule slightly less often. At 20% slips it names a wrong rule less often (0.3% against 0.8%).
- "Unsure" includes the verdict "unknown".
- "Next answer predicted" counts only sessions where a wrong rule was named. The pupil can slip on that question too, so a perfect engine would score about 100%, 90% and 80%. The figures sit at that ceiling because the pupils follow our own rules.

## B. Blind pupils

An AI agent invented 30 pupils and wrote their answers to six sums. A second AI agent labelled each one from its description, either with a rule from the library or as "outside". The engine sees only the six answers.

| | Count |
|---|---|
| Pupils whose rule is in the library | 19 |
| Right rule named | 19 |
| Wrong rule named | 0 |
| Pupils outside the library | 11 |
| Correctly not named | 8 |
| Falsely named | 3 |

Two labels are judgement calls: P05 and P23 each break their rule once on purpose, and the labeller still gave them the rule.

### If the engine stops at its first verdict

The table above uses all six answers. Part A stops as soon as there is a verdict, often after two. With that stopping rule, the same 30 pupils give 19 of 19 rules named, but 7 of the 11 outside pupils are falsely named (P03, P04, P13, P15, P16, P19, P20) and only 4 are not.

## C. Published wrong answers

`published_errors.json` holds 16 wrong answers printed in three research papers, with sources. For each we list the rules that give the same value. The list was picked by our researcher agent, so it is not a representative sample.

- 9 of 16 are explained by at least one rule, and all 9 by exactly one.
- 7 of those 9 are "add the tops, add the bottoms". The others are "change the bottoms, forget the tops" (1/6 + 5/8 = 6/24) and "keep the bigger bottom" (1/4 + 5/7 = 6/7).
- 7 of 16 match no rule.

One answer often can't separate rules. "One rule" here means one rule in our library of ten. For example, 1/4 + 5/7 = 6/7 also fits "keep the second bottom", which we do not have. The engine never gives a verdict on fewer than two answers.

## Failures

Blind pupils, using all six answers:

- **P16**, named "add the tops, add the bottoms" (belief 0.99). The pupil uses the right method on the first three sums, then switches. The engine assumes one rule for the whole session. The correct method fits the first three answers, but adding across only when the bottoms differ fits the last four, so it won. "Correct" was still the leading belief after question 5.
- **P19**, named "keep the smaller bottom" (belief above 0.99). The pupil keeps the first bottom. That rule is not in the library, and on this worksheet the first bottom is also the smaller one, or the same, in five of the six sums. Only 3/10 + 1/4 separates them, and the engine treated it as a slip.
- **P20**, named "add the tops, add the bottoms" (belief above 0.99). The pupil adds correctly when one bottom goes into the other and adds across otherwise. The engine has a variant for matching bottoms, which covers 2/5 + 1/5, and it treated the correct 2/3 + 4/9 as a slip. The rule named is right for four of the six answers.

Published answers no rule explains:

| Sum | Answer | What the paper reports |
|---|---|---|
| 8/9 + 1/10 | 7/6 | rewrote the second fraction as something else |
| 5/7 + 2/8 | 2/5 | added across, then subtracted an unrelated fraction |
| 1/6 + 5/8 | 1/6 | added across, then subtracted the second fraction |
| 1/4 + 5/7 | 1/2 | added across, then subtracted another fraction |
| 1/9 + 3/4 | 4/6 | added the tops, wrote any number as the bottom |
| 3/6 + 4/9 | 6/6 | started multiplying, then added the first fraction to itself |
| 1/9 + 3/4 | 4/19 | changed one bottom, added across, with a slip |

Several of these add an extra step after adding across. The library has no rule like that.

## Limits

- Simulated pupils follow our own rules, so part A checks that the engine can undo its own assumptions. It does not show how real pupils behave.
- The blind pupils and their labels came from AI agents, not from classrooms. Thirty is a small number.
- Slips, a pupil who switches rule, or a rule outside the library can produce a confident wrong name.
- No real pupil has been tested.
- The engine was frozen before this evaluation and was not changed in response to it.
