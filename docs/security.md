# Security

No app is impossible to hack. This page says what protects Cape Street, what only you can do, and what isn't covered yet.

## Built in

- **Only our code runs.** `vercel.json` tells browsers which code may run and where data may go. Everything else is refused, and no other site can put Cape Street in a frame.
- **No passwords.** People sign in with a company or a one-time code, so there is no password list to steal.
- **Your own save only.** The rules in `cloud/schema.sql` let each account read and change one row: its own.
- **Prices come from the server.** Nobody can change what a purchase costs. A payment link stops working after two days.
- **Limits.** Each visitor gets a set number of requests every ten minutes, and oversized ones are cut off. This is a speed bump. Vercel handles big floods.
- **Friends can't send code.** Every message is checked, trimmed and shown as plain text.
- **Damaged saves don't stop the app.** Broken parts go back to their starting values.
- **Every push is checked.** `checks.yml` runs the tests and looks for packages with known holes. Dependabot suggests updates each week.

## Only you can do these

1. Turn on two-step sign-in for GitHub, Vercel, Supabase, Stripe and the email address behind them. This matters most: whoever gets into those owns the app.
2. In GitHub, open Settings, then Code security, and turn on secret scanning with push protection.
3. Never put `STRIPE_SECRET_KEY` or Supabase's `service_role` key in a name that starts with `VITE_`. Those names are sent to every visitor.
4. In Supabase, allow only your own web address as a redirect, and keep the limits on codes switched on.
5. Set a spending limit in Vercel and Supabase, so a flood can't run up a bill.

## Not covered yet

- **Progress, cheddar and capes live on the player's device.** Someone technical can give themselves a cape for free. Before you sell many, purchases need to be tied to an online account and checked by the server.
- **Someone can share a payment link within two days of paying.** The same fix closes that.
- **A stolen, unlocked phone** opens the app as its owner.
- **An outside expert hasn't tested it.** Get that done before you take real money at scale.

## When you change something

- After updating `@huggingface/transformers` or `@mediapipe/tasks-vision`, put the new version numbers in `vercel.json`. A test fails until you do.
- Google ads need more addresses than `vercel.json` allows, so they stay blocked until you add Google's. That loosens the first protection above, so prefer sponsors you book yourself.
- Run `npm run preview` after a build to try the app with the live security headers.
