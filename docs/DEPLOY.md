# Putting DailyUse online

It is a Next.js site. The tools need no server at all. The leaderboard of the daily puzzles and the supporters’ shelf need a small database;
without one the site works, the puzzles can be played, and the two boards say that they are closed.

## Settings (environment variables)

All are optional. Names that begin with `NEXT_PUBLIC_` are public values that end up in the pages: set them before building.

| Name | What it does |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The address of the site, such as `https://example.com`. Used in the sitemap and shared links. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The address shown on the About and feedback pages. |
| `NEXT_PUBLIC_COFFEE_CHAI`, `_FILTER`, `_CAPPUCCINO`, `_POT` | One Stripe Payment Link (`https://buy.stripe.com/…`) for each cup. Without them the coffee page says that the till opens soon. |
| `BOARD_DB` | Server only. The path of a SQLite file for the leaderboard and the shelf; it is made when it is missing. Needs Node 24 and a disk that stays. |
| `STRIPE_WEBHOOK_SECRET` | Server only and **secret** (`whsec_…`). Keep it in the host’s settings, never in the repository. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Shows "Continue with Google" in My space. |
| `NEXT_PUBLIC_MICROSOFT_CLIENT_ID` | Shows "Continue with Microsoft" (Outlook, Hotmail, work and school addresses). |
| `NEXT_PUBLIC_SIGN_IN_DOMAINS` | Only these email domains may use the two buttons, such as `gmail.com, outlook.com`. Empty means everyone. |

## The coffee counter

1. In Stripe make one product and one **Payment Link** for each cup, with the prices in `COFFEES` in `src/lib/site.ts`. The page only shows
   those prices; Stripe’s are the ones that are paid, so change both together.
2. As the page after payment choose `https://YOUR-SITE/coffee#shelf`.
3. Under *Developers*, *Webhooks* add the address `https://YOUR-SITE/api/stripe` with the events `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`, and put its signing secret in `STRIPE_WEBHOOK_SECRET`.

A name and message are saved when somebody goes to pay, and appear only after Stripe has confirmed the payment. To take one down:
`UPDATE supporters SET shown = 0 WHERE name = '…';`

## The boards on another host

`src/server/boards.ts` knows nothing about Next.js or Node: it gets a `Request` and a database with two functions (`src/server/db.ts`).
On Cloudflare the same file can answer in a Worker with D1. The tables are in `SCHEMA`.

## Google

1. Open <https://console.cloud.google.com/auth/clients>, make a project, and fill in the consent screen (External).
2. Create a client of type **Web application**.
3. Under *Authorised redirect URIs* add `https://YOUR-SITE/my-space` (and `http://localhost:3000/my-space` for trying it out).
4. Copy the **client ID**, which ends in `.apps.googleusercontent.com`. The client secret is not needed; don't put it anywhere.

## Microsoft

1. Open <https://entra.microsoft.com>, then *App registrations*, *New registration*.
2. Choose accounts in any organisation **and personal Microsoft accounts**.
3. Under *Authentication* add the platform **Web** with the redirect address `https://YOUR-SITE/my-space`, and tick **ID tokens**.
4. Copy the **Application (client) ID**.

## What sign-in is and is not

The provider's answer goes straight to the visitor's browser, which reads a first name from it. Nothing reaches the server, so there is
no list of users, no email address on file, and nothing follows a visitor to another device. For the same reason sign-in, and the
domain list, must never guard anything secret: they run in the visitor's own browser. A feature that needs real accounts, such as
syncing between devices, needs a server that checks the signature of the answer.
