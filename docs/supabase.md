# Plan for Supabase

Not built yet. The app saves through the `Store` interface in `lib/store.ts`, so this should be a second
version of that interface rather than a change to the screens.

- **Sign-in:** Google. Emailed links would stall, because Supabase's built-in mailer allows only a couple an hour.
- **Tables:** `buckets`, `items` and `sessions` match `lib/types.ts`, plus a `user_id` on each.
- **Access rules:** each person can only read and write their own rows, enforced in the database.
- **Invites:** an `invites` table of emails that only the owner can edit. The access rules check it too, so
  someone who isn't invited can sign in but can't store anything.
- **Links between rows:** include `user_id` in the foreign keys, so an item can't point at someone else's bucket.
- **Moving over:** on first sign-in, offer to copy the browser's list into the account.
- **Free plan:** projects pause after about a week without use.
