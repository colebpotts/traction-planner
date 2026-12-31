# Backlog

This is the working copy. Tick items off here in the same change that builds them.

**Test for every feature:** does it help someone start more often? If not, it waits.
The number to watch is sessions started per week.

## First version (web, saved in one browser)
- [x] Home: "How long have you got?", with optional bucket and energy
- [x] One suggestion at a time, with a reason, then Start or Another
- [x] When nothing fits, name a small first step, or look in every bucket
- [x] Full-screen timer: only the time, the task, Done and an X
- [x] Get started on the board: pick a task, then set a timer
- [x] "Use the 8 min left" when you finish early
- [x] Buckets: add, rename, reorder, delete, optional goal
- [x] Board: one column per bucket with its items underneath
- [x] Simple modern look, in light and dark
- [x] Add item under each column on the board
- [x] Add box on every screen, and paste a whole list at once
- [x] Weekly win line: "6 done, 3 h on Career"
- [x] Backup and restore to a file
- [x] Installable from the browser, with its own icon

## Next
- [ ] Put it on Vercel
- [ ] Supabase: Google sign-in, sync between devices, invite list (see [docs/supabase.md](docs/supabase.md))

## Old items (no accounts needed)
- [ ] Untouched for two weeks: move to a day by itself and get priority then
- [ ] Third time it would move: ask to shrink, keep or drop it

## AI (needs a Claude API key, kept on the server)
- [ ] Brain dump: sort a messy list into buckets with time estimates
- [ ] AI picks the one thing, weighing due dates, energy and bucket goals
- [ ] AI suggests the small first step instead of asking for one
- [ ] Estimates that learn from recorded sessions
- [ ] Daily limit per person. The rules in `lib/pick.ts` still pick if the AI fails

## Later, in this order
- [ ] Notifications: due dates first, then a daily nudge you can turn off
- [ ] Calendar, read-only: "You have 40 minutes before your 2:00"
- [ ] Calendar, write: block time for an item
- [ ] iPhone and Mac apps: widget, Siri, Mac shortcut

## Open questions
- Should work items stay hidden on weekends?
