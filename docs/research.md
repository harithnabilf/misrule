# Research notes: wrong rules in fraction addition

Collected 25 Dec 2026. Only sources opened during the session are cited as evidence. Items marked NOT VERIFIED must not be used as claims.

## 1. Brown & Quinn (2006)
Brown, G., & Quinn, R. J. (2006). Algebra students' difficulty with fractions: An error analysis. *Australian Mathematics Teacher*, 62(4), starting p. 28.
Opened (full text): https://files.eric.ed.gov/fulltext/EJ765838.pdf
- Sample: 143 students in five elementary algebra classes at one US high school, mostly 9th grade with a few 10th; 25-item paper test, no calculators (p. 29).
- Item A, 5/12 + 3/8 (p. 30): nearly 48% did not get the right sum. 27 students could not find a common denominator; 19 of those 27 added the numerators and added the denominators. 6 students had an equivalence misconception, e.g. turning 3/8 into 7/12 by adding 4 to top and bottom.
- Our arithmetic, not printed in the paper: 19/143 = 13.3% of the sample, and that rule gives 8/20. Because 8/20 is not printed, this item is NOT in published_errors.json.
- Election word problem, 1/3 + 9/20 + 2/15, then subtract from 1 (p. 38): 92% wrong. 21 students found the correct sum of three fractions; 10 of them stopped at 11/12.
- The paper gives counts of error types; it does not print a table of wrong answers for additions.
- Limit: one school, described as mainly white, upper middle class.

## 2. Siegler et al. (2012)
Siegler, R. S., Duncan, G. J., Davis-Kean, P. E., Duckworth, K., Claessens, A., Engel, M., Susperreguy, M. I., & Chen, M. (2012). Early predictors of high school mathematics achievement. *Psychological Science*, 23, 691-697. doi:10.1177/0956797612440101
Opened (ABSTRACT ONLY): https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=ext_id:22700332%20src:med&resultType=core&format=json
- Large nationally representative longitudinal data from the US and UK. Elementary pupils' knowledge of fractions and of division uniquely predicted algebra and overall maths achievement in high school, "5 or 6 years later", after controlling for other maths knowledge, general intellectual ability, working memory, family income and education.
- It is a correlational prediction, not proof that fixing fractions raises algebra scores. Always mention division too.
- NOT VERIFIED: the exact ages 10 and 16 (the abstract does not state them), and any effect size.

## 3. The 12/13 + 7/8 item
Siegler, R. S., & Lortie-Forgues, H. (2017). Hard lessons: Why rational number arithmetic is so difficult for so many people. *Current Directions in Psychological Science*, pp. 346-351. Author manuscript read; findings on manuscript p. 3.
Opened (full text): https://eprints.whiterose.ac.uk/id/document/853195
- 1978 NAEP: more than 20,000 US 8th graders (13-14 years) chose whether 1, 2, 19 or 21 was closest to the sum; 24% were right (the manuscript cites Carpenter et al. 1980).
- 2014 repeat by Lortie-Forgues, Tian & Siegler (2015): 48 8th graders in an Algebra 1 course at one suburban middle-class school; 27% right. Chance is 25%. This is a small sample, not a national one.
- The same figures, plus the fact that 19 and 21 were the most common answers, appear in source 4 (manuscript p. 4).
- NOT VERIFIED at first hand: Lortie-Forgues et al. (2015) and Carpenter et al. (1980) themselves were not opened. Cite them "as reported in" the manuscript above.

## 4. Systematic strategies, and the same pupil varying
Siegler, R. S., Im, S., Schiller, L., Tian, J., & Braithwaite, D. The sleep of reason produces monsters: How and when biased input shapes mathematics learning. Author manuscript, *Annual Review of Developmental Psychology* (marked "in prep.").
Opened (full text): https://par.nsf.gov/servlets/purl/10173002
Reporting Siegler & Pyke (2013), 6th and 8th graders:
- 91% of fraction arithmetic errors, across all four operations, were strategy errors rather than execution slips.
- Adding across (independent whole numbers) is the most common error on addition and subtraction, and is more frequent with unequal denominators. Children used a multiplication-type strategy on 26% of unequal-denominator and 14% of equal-denominator addition/subtraction trials.
- Addition and subtraction accuracy: 80% with equal denominators, 55% with unequal.
- **LIMITATION FOR OUR TOOL:** most pupils used different strategies on at least one pair of nearly identical problems. One answer therefore cannot establish a stable rule.
- **CAUTION ABOUT "65%":** the manuscript is inconsistent. One passage (p. 5) says 65% of the *differing strategy pairs* contained one correct and one incorrect strategy; another (p. 9) says 65% of *children* varied. Use "most pupils", not 65%, until Siegler & Pyke (2013) is read directly.

Braithwaite, D. W., & Siegler, R. S. A unified model of arithmetic with whole numbers, fractions, and decimals. Author manuscript.
Opened (full text): https://par.nsf.gov/servlets/purl/10447645
- Four pupil profiles (correct; addition/subtraction rule everywhere; multiplication rule everywhere; variable) together covered 90% of children in the Siegler & Pyke data (p. 31, citing Braithwaite et al. 2019). "Variable" is one of the four, so 90% is not the share with a consistent wrong rule.
- 3/5 + 1/4 = 4/9 may come from over-using the multiplication procedure or from seeing a fraction as two whole numbers; pupils often do it before being taught multiplication. The answer alone cannot separate these causes (p. 32).

Braithwaite, D. W., Pyke, A. A., & Siegler, R. S. (2017). A computational model of fraction arithmetic. *Psychological Review*, 124, 603-625. doi:10.1037/rev0000072
Opened (ABSTRACT ONLY) through the Europe PMC API. The abstract confirms variable strategy use by individual children and that error types differ by problem type.

Siegler, R. S., & Pyke, A. A. (2013). *Developmental Psychology*, 49, 1994-2004. doi:10.1037/a0031200
Opened (ABSTRACT ONLY); the PMC full text showed a bot check, so its numbers above are second hand.

## 5. Real pupils' scripts
Abdul Ghani, S. N., & Maat, S. M. (2018). Misconception of fraction among middle grade year four pupils at primary school. *Research on Education and Psychology*, 2(1), 111-125.
Opened (full text): https://dergipark.org.tr/en/download/article-file/555551
- Five Year 4 pupils in Malaysia, 10 unlike-denominator additions, plus interviews. Ten types of mistake. Photographs of the pupils' own work are printed; 11 answers were read from those photographs into published_errors.json.
- Adding across was the most widespread mistake: 3 of 5 pupils (one on 10 of 10 items, one on 7, one on 2) (pp. 115-116).
- Other rules: common denominator without scaling numerators (6/24), keeping the larger denominator (6/7), arbitrary denominator (4/6).
- One pupil (Muiz) used three different denominator rules across the 10 items, which again shows variation within a pupil (pp. 118-119).
- Limit: five pupils. Use it for examples, never for prevalence.

## 6. Feedback that targets the misconception
Schroeder, N. L., & Kucera, A. C. (2022). Refutation text facilitates learning: A meta-analysis of between-subjects experiments. *Educational Psychology Review*, 34, 957-987. doi:10.1007/s10648-021-09656-z
Opened (ABSTRACT ONLY) through the Europe PMC API.
- 44 comparisons, n = 3,869: moderate positive effect of refutation text, g = 0.41, p < .001. The abstract is about scientific misconceptions; it is not evidence about fraction feedback specifically.

## NOT VERIFIED: do not cite as read
- Brown & Burton (1978), "Diagnostic models for procedural bugs in basic mathematical skills": only seen in search results. No finding confirmed.
- NFER page on common mistakes when adding fractions (search snippets mention 3/9 and 6/14, 10% of lower achievers): site refused access (403).
- 4/15 + 2/3 = 6/18 (NCTM 2012 session) and 2/3 + 1/7 = 3/10 (Hart, British pupils, about 30%): search snippets only.
- No open source was found that lists wrong answers to two-fraction additions with a percentage for each, so every "pct" in published_errors.json is null.

## About published_errors.json
"kind": "pupil_script" = a real pupil's written answer printed in the paper. "illustrative_example_in_paper" = the authors use the sum to illustrate a documented error type; no individual pupil or count is attached.
