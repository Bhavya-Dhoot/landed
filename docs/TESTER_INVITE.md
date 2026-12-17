# Getting two real replies before the deadline

Deadline: **Fri 18 Dec, 17:00 Paris = 20:00 Dubai.** Ask for replies by **18:00 Dubai** so there are two hours to enter them.

Two people are enough. One is a data point; two is a comparison.

## Who to ask

Anyone who has not seen LANDED's output on either brand. If they have watched a demo, read the reveal, or been through this repo, their "blind guess" is not blind any more and their LANDED time is a second attempt, not a first.

Do not reuse the four testers in `AGENT_TEST_RUNS.md`: their runs have already seen the answers.

## Assignment

| Tester | Manual task | LANDED task |
|---|---|---|
| 1 | **Kombu** | **Glow Serum** |
| 2 | **Glow Serum** | **Kombu** |

Swapping brand and order between the two keeps the learning effect from landing on one brand.

## Message to send

Copy this, fill the two blanks, send it as one message:

> Hey — I need a favour before I submit LANDED tomorrow, and it's about 90 minutes of your evening.
>
> LANDED turns a product brief into per-channel margins and a cash plan for a first production order. I need someone to make the same decision twice: once by hand in a spreadsheet, once in the tool, so I can compare the time it takes and where the numbers differ. Everything is fictional, there's no sign-up, nothing you write leaves our chat, and you can stay anonymous.
>
> **By hand:** ______
> **In the tool:** ______
>
> Both halves are about 30–40 minutes, 90 in total. You need a laptop, a private/incognito window, and a blank spreadsheet.
>
> Can you get it back to me by 6pm tomorrow (Dubai time)? I'll send the brief and the link now.

Then send the two briefs and the steps. Paste `docs/USER_TEST_KIT.md` from **"You need:"** onward, fill the assignment line, and leave out the tester table at the top.

## What to ask them to send back

```
Name (or "please list me anonymously"):
OK to be named on a public project page? yes / no
OK to quote my one sentence? yes / no
Order: Manual first / LANDED first
Manual · brand: ____  minutes: ____  (hit the 30-min cap? yes/no, % done: ___)
Manual · your numbers: CM2 % per channel ____ ; cash needed ____ ; decision ____
Manual · the fee assumptions you used: ____
LANDED · brand: ____  timer at export: ____
Did the reveal change a decision you would have made? yes / no - what changed it:
1-5: LANDED made me think harder __ · I changed a decision __ · I trust where the numbers come from __ · I could use this alone __
One sentence about the experience:
```

The timer line is the one that matters most. Ask them to read it off the app at the **first** Memo export, before they read the memo.

## When a reply lands

1. **Manual minutes:** theirs, as they typed it. No rounding, no adjusting, no "it would have been X if they hadn't hit the cap".
2. **LANDED minutes:** the app timer they noted. If they forgot to note it, leave the cell blank and say so in the write-up. Do not reconstruct it from the clock.
3. **Manual errors:** run LANDED yourself on the brand they did by hand, then check their sheet against the four that matter:
   - modelled on the shelf price instead of the price excluding tax
   - missed VAT/GST
   - ignored payment days in the cash figure
   - ignored shelf life against the MOQ
4. **One row** in section 3 of `TIME_SAVED_REPORT.md`:

| # | Founder (anonymous) | Order | Manual (min) | LANDED (min) | Manual errors found | Changed a decision? |
|---|---|---|---|---|---|---|
| 1 | Tester 1 (anonymous) | Manual first | | | | |
| 2 | Tester 2 (anonymous) | LANDED first | | | | |

5. Replace the `n = 0 so far` line with the median and the saving, and only then. With two sessions the honest sentence is "n = 2, two founders from our own network", not a percentage claim.

## If only one replies

Enter that one row, change `n = 0` to `n = 1`, and leave the saving as "not measured". One founder is not a median.
