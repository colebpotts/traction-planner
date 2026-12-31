# Traction

Everything you need to do in one place, and one easy thing to start right now.

You say how long you've got. Traction gives you one thing to do, tells you why, and starts a quiet timer.
Your full board is one tap away.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # rules for reading lines, picking and saving
npm run typecheck
npm run lint
npm run build
```

There are no accounts or keys to set up yet. Your list is saved in the browser you use, so it doesn't sync
between devices. "Save a backup" at the bottom of the board downloads a copy.

## Where things are

| Folder | What's in it |
|---|---|
| `lib/` | The rules, with no screens: reading typed lines, picking one thing, dates, saving |
| `components/` | The screens: Home, Session, Board and the dialogs |
| `app/` | Pages, styles and icons |
| `tests/` | Tests for `lib/` |

What's next is in [BACKLOG.md](BACKLOG.md). How the app should behave, and why, is in [docs/product.md](docs/product.md).
