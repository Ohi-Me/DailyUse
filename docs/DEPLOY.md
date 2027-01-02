# Putting DailyUse online

It is a Next.js site. The tools need no server at all. The leaderboard of the daily puzzles, the coffee page and the number of visits
need a small database; without one the site works, the puzzles can be played, the boards say that they are closed, and no visits are shown.

## Settings (environment variables)

All are optional. Names that begin with `NEXT_PUBLIC_` are public values that end up in the pages: set them before building.

| Name | What it does |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The address of the site, such as `https://example.com`. Used in the sitemap and shared links. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The address shown on the About and feedback pages. |
| `STRIPE_SECRET_KEY` | Server only and **secret**. Opens the payments on the coffee page. Use a *restricted key* (`rk_…`), see below. |
| `STRIPE_CURRENCIES` | Server only. The currencies your Stripe account may take, such as `INR` or `INR, USD, EUR`. Empty means all of them. |
| `BOARD_DB` | Server only. The path of a SQLite file for the leaderboard, the shelf and the visits; it is made when it is missing. Needs Node 24 and a disk that stays. |
| `STRIPE_WEBHOOK_SECRET` | Server only and **secret** (`whsec_…`). Keep it in the host’s settings, never in the repository. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Server only and **secret**. Open payments through Razorpay, see below. |
| `RAZORPAY_WEBHOOK_SECRET` | Server only and **secret**. The secret you typed when making the webhook. |
| `RAZORPAY_CURRENCIES` | Server only. What Razorpay takes. Empty means `INR`; Stripe, if connected, takes the rest. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Shows "Continue with Google" in My space. |
| `NEXT_PUBLIC_MICROSOFT_CLIENT_ID` | Shows "Continue with Microsoft" (Outlook, Hotmail, work and school addresses). |
| `NEXT_PUBLIC_SIGN_IN_DOMAINS` | Only these email domains may use the two buttons, such as `gmail.com, outlook.com`. Empty means everyone. |

## Where to run it

| Need | Choice | Cost | Why |
| --- | --- | --- | --- |
| Pages and server | Cloudflare Workers | Free: files without limit, 100,000 server requests a day | The tools are plain files, and only the boards and payments use the server. [Limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Database | Cloudflare D1 | Free: 5 GB, 100,000 rows written a day | It is SQLite, which the boards already use. [Prices](https://developers.cloudflare.com/d1/platform/pricing/) |
| Email | Cloudflare Email Routing | Free | Sends `hello@YOUR-SITE` on to an inbox you already have. |
| Payments | Razorpay for rupees, Stripe for the rest | A share of each payment | No monthly fee. |
| Address | A domain at cost price from Cloudflare | Yearly | The only thing that must be bought. |

The Cloudflare version is not in this repository yet. Until then the site runs on any computer with Node 24 and a disk that stays. Vercel has no such
disk, and its free plan is for [non-commercial use only](https://vercel.com/docs/limits/fair-use-guidelines).

## Payments on the coffee page

The page asks Razorpay or Stripe for a payment page each time, so there are no products to make there. Connect one of them or both: Razorpay takes
rupees and Stripe the other currencies. The prices are in `src/lib/money.ts`. Without keys the button is there but can't be pressed.

### Razorpay

1. Sign up at <https://razorpay.com> as an individual or a business, and finish the identity check. It asks for a website with terms, a privacy policy,
   and a refund, cancellation and delivery policy: `/terms`, `/privacy` and `/refunds`.
2. Under *Account & Settings*, *API keys* make a key. Start in **test mode** (`rzp_test_…`), and put both parts in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. Under *Webhooks* add `https://YOUR-SITE/api/razorpay` with the event `payment_link.paid`, type a long random secret, and put the same one in
   `RAZORPAY_WEBHOOK_SECRET`.
4. Other currencies need *International payments* to be allowed first. Then set `RAZORPAY_CURRENCIES`, such as `INR, USD, EUR`.

### Stripe

Which ways to pay are shown is chosen in Stripe under *Settings*, *Payment methods*.

1. In Stripe under *Developers*, *API keys* create a **restricted key** with only *Checkout Sessions: Write*, and put it in `STRIPE_SECRET_KEY`.
   Try it with a test key first (`rk_test_…`) and the card `4242 4242 4242 4242`.
2. Under *Developers*, *Webhooks* add the address `https://YOUR-SITE/api/stripe` with the events `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`, and put its signing secret in `STRIPE_WEBHOOK_SECRET`.
3. **India:** Stripe opens accounts there by invitation only, and individuals can't take payments from other countries
   (<https://docs.stripe.com/india-accept-international-payments>). With such an account set `STRIPE_CURRENCIES=INR`; the page then offers only rupees.

A name and message are saved when somebody goes to pay, and appear only after Razorpay or Stripe has confirmed the payment. To take one down:
`UPDATE supporters SET shown = 0 WHERE name = '…';`

## The number of visits

The card on the front page shows a real count: one number for each day in the table `visits`, never deleted. A browser is counted once a day, after
four seconds on a page. Robots, other websites and more than 600 a minute are not counted. It holds nothing about visitors, so it can't tell
how many different people came. For your own records: `SELECT day, n FROM visits ORDER BY day;`, or open `/api/visits`.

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
