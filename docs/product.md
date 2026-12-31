# How Traction should behave

The goal is momentum: keep track of everything without it feeling overwhelming, in one place, and make
getting started feel simple.

## Decisions (2026-12-30)
- **One suggestion at a time.** Not a plan, and not a list of choices.
- **Two taps to start.** One for the time, one for Start.
- **The board is an overview.** Each bucket is a column with its items underneath. There are no status columns
  like To do, Doing and Done. That was tried and turned down.
- **Never show everything at once.** Each column shows five items until you ask for more. Finished items are
  tucked away at the bottom.
- **No guilt.** No streaks, red overdue counts or big number badges. Late items just get picked sooner.
- **Two dates per item.** The due date is a real deadline and never moves by itself. The planned day is when
  you intend to do it, and the app may move it.
- **Open questions are kept, never suggested.** A title ending in "?" is something to think about.
- **Goals live on buckets.** A bucket with a goal gets a nudge up in the picks.
- **Web first**, for the owner and a few testers. iPhone and Mac apps come after.

## The flow
1. Home asks how long you've got. Bucket and energy are optional.
2. You get one item and the reason. Start it, ask for another, or make it smaller.
3. The session ends in one of three ways:
   - **Done:** it leaves the board. If time is left, you're offered something quick.
   - **More to do:** you name the next small step, which stays linked to the bigger item.
   - **Not today:** it moves to the lightest day in the next week, and the move is counted.

## How the pick works today
Plain rules in `lib/pick.ts`. Deadlines weigh most, then items planned for today, bucket goals, energy match
and how well the item fills the time. An item with open steps is never picked itself, only its steps are.

## Look
Simple and modern, taking its lead from latecheckout.agency: one plain sans (Inter Tight) in regular weight on
a pale neutral, left-aligned, with lots of space. Size sets the hierarchy, not bold or colour. Sections start
with one dark rule and rows are split by thin ones, with no cards. Small facts are in Geist Mono. Dark mode
swaps the two tones. A solid green look and an old newspaper look were tried and turned down.
