Ask a pupil for 3/4 + 1/6 and they write **4/10**. Mark it wrong and they learn one thing: it was wrong. They don't learn that they added the tops and added the bottoms, that this is a rule they will use again, or why it can't work.

**Misrule works out which wrong rule is behind the answer. Then it writes down the pupil's next wrong answer, seals it in an envelope, and opens it once they have answered.**

[Try it](https://harithnabilf.github.io/misrule/) (no login). If you can already add fractions, choose "Play a wrong rule": you get a secret card with a wrong rule on it, and the engine only ever sees your answers.

## The problem

What pupils know about fractions is linked to how they do in maths years later. In long-term data from the US and UK, what primary pupils knew about fractions and division predicted their algebra and overall maths results in high school five or six years later, even after allowing for ability, family income and other maths knowledge (Siegler et al., 2012). That is a link, not proof of cause, but it makes fractions a bad place to stay confused.

And many pupils do stay confused:

- In 1978, over 20,000 US 8th graders were asked whether 12/13 + 7/8 is closest to 1, 2, 19 or 21. 24% chose 2. A small repeat in 2014, with 48 pupils at one school, got 27%. Guessing gets 25% (both reported in Siegler & Lortie-Forgues, 2017).
- Of 143 US algebra students given 5/12 + 3/8, nearly 48% got it wrong, and 19 of them had added the tops and added the bottoms (Brown & Quinn, 2006).
- In Malaysia, where I study, a small study gave a ten-sum worksheet to five Year 4 pupils at one school who already had trouble adding fractions. Adding across was the most widespread mistake, made by 3 of the 5 (Abdul Ghani & Maat, 2018). Five pupils can't show how common it is, but they show what it looks like.

Fraction mistakes are mostly not careless slips. In one study of 6th and 8th graders, 91% of errors across adding, subtracting, multiplying and dividing fractions came from using a wrong strategy (Siegler & Pyke, 2013, as reported in a later review). A wrong strategy is something you can find, name and test. A red cross does none of that.

## What it does

1. **Asks.** The pupil types an answer to a fraction sum. Misrule compares it with what the right method and ten named wrong rules would each give, and updates its suspicion of every one.
2. **Predicts.** Once it has at least two answers and is at least 90% sure of a wrong rule, it works out the pupil's next answer before showing them the question, and seals it in an envelope.
3. **Opens the envelope.** If the prediction matches, the pupil can see that their mistake is a rule, not bad luck. If it misses, that counts as evidence against the rule: if Misrule is still 90% sure it seals another envelope, and if not it goes back to asking.
4. **Breaks the rule.** It looks for a small sum where the pupil's own rule gives something impossible. Add tops and bottoms on 1/2 + 1/2 and you get 2/4, which is the half you started with. Both amounts are drawn to scale.
5. **Repairs and retests.** The same sum is cut into equal pieces that can be counted, then there is one new question.
6. **Writes a note for the teacher** with the suspected rule, every answer, what the rule predicts, and a warning about how little evidence it rests on.

When it is confident that no rule fits, it says "I can't name this one". When nothing reaches 90%, it says it isn't sure and lists the three closest. It doesn't always notice that nothing fits, as the measurements below show.

## How it was made

It is plain HTML, CSS and JavaScript on GitHub Pages. There is no AI model in the app, no account and no server, and answers never leave the browser. The engine is about 170 lines: the rules, Bayesian updating, and the search for questions and breaking cases. Each rule is a small function that produces a wrong answer, and there is an allowance for slips and an explicit "no rule I know". Every diagnosis can be checked by hand.

I built it with Claude Code, whose AI agents did the research, code, interface, tests, evaluation and video. The narrator's voice is synthetic (edge-tts), and the fonts are Andika and Gochi Hand.

## Does it work? What was measured

**No real pupil has used it yet.** So here is what these numbers can and can't show.

- **30 pupils invented by an AI agent that hadn't seen the rules.** The rules and the pupils were written separately, neither from the other, and another agent labelled the pupils from their descriptions alone. Of the 19 whose method was in the library (4 of them correct), it named all 19. Two of those labels were judgement calls, because the pupil breaks the rule once. Of the 11 it had no rule for, it correctly held back on 8 and **wrongly named a rule for 3**. Two of those three were switching between the right method and adding across. The third always kept the first bottom number, which looks the same as keeping the smaller one on most of that worksheet. Those counts use all six answers from each pupil. The app stops asking once it is 90% sure and has at least two answers. On the same worksheet, stopping that early **raises the false diagnoses from 3 to 7 of 11**. Three of those seven were told they were using the correct method, and the app seals no envelope for them. The envelope can only check the other four, so asking more questions first is probably the better fix.
- **Real handwriting is harder.** 11 wrong answers were read from the photographs of pupils' work printed in the Malaysian study. The library explains **4 of the 11**. The other seven include a pupil who subtracted an unrelated fraction to "simplify".
- **4,500 simulated sessions per setting, with a slip on 1 question in 10.** It named the right rule 98.6% of the time after 2.2 questions on average, and the envelope was right 90% of the time. These simulated pupils follow my own ten rules, so this tests the arithmetic and the searching, not real children.
- **Choosing questions adaptively barely helped.** A fixed worksheet took 2.3 questions and scored 99.0%. One likely reason is that the engine always waits for two answers, so there is little left to save. Looking into it turned up something more useful than the feature: **3/4 + 1/6 gives a different answer for all ten wrong rules and for the right method**, while the more obvious 1/2 + 1/3 gives only 8 different values across those eleven methods (2/3 and 4/6 are the same amount, for example, and two rules both give 2/6). A teacher can use that tomorrow without the app.

## Challenges

The hardest limit comes from the research. Most pupils in Siegler and Pyke's study used different strategies on at least one pair of nearly identical problems, according to the same review. One of the five Malaysian pupils chose the bottom number in three different ways across ten sums: a common denominator once, the larger one three times, and just any number six times. A tool that names one rule per child will sometimes be confidently wrong, and the false diagnoses above show it happening. That is why the envelope exists: it is a test Misrule can fail in front of the pupil.

## What's next

1. **Ask for more evidence before naming a rule**, and measure what that costs in extra questions.
2. **Put it in front of real pupils.** Give a class a ten-sum worksheet, have a teacher label each script blind, and compare. The number I care about is how often the envelope is right for a real child. If it is under half, the one-rule idea is wrong and needs replacing.
3. **Model switching.** Add "sometimes uses the right method, sometimes adds across" as its own suspect, since that caused two of the three false diagnoses even with all six answers.
4. **Grow the library from the seven handwritten answers it couldn't explain.**
5. **Then subtraction and a Malay version**, only if step 2 holds up.

## Sources

The AI agents opened and read these for the project, and a second agent checked the numbers above against them.

- Abdul Ghani & Maat (2018), *Research on Education and Psychology* 2(1): [full text](https://dergipark.org.tr/en/download/article-file/555551)
- Brown & Quinn (2006), *Australian Mathematics Teacher* 62(4): [full text](https://files.eric.ed.gov/fulltext/EJ765838.pdf)
- Siegler & Lortie-Forgues (2017), Hard Lessons: [author manuscript](https://eprints.whiterose.ac.uk/id/document/853195)
- Siegler et al. (2012), *Psychological Science* 23: [abstract only](https://doi.org/10.1177/0956797612440101)
- Siegler, Im, Schiller, Tian & Braithwaite (2020), The Sleep of Reason Produces Monsters, *Annual Review of Developmental Psychology* 2, which reports Siegler & Pyke (2013): [author manuscript](https://par.nsf.gov/servlets/purl/10173002)

Notes on each source, the evaluation code and every failed case are in the [repo](https://github.com/harithnabilf/misrule).
