# Putting DailyUse online

It is a Next.js site with no database and no secrets. Any host that runs Next.js works; on Vercel, import the repository and press Deploy.

## Settings (environment variables)

All are optional, and all are public values that end up in the pages. Set them before building.

| Name | What it does |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The address of the site, such as `https://example.com`. Used in the sitemap and shared links. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The address shown on the About and feedback pages. |
| `NEXT_PUBLIC_COFFEE_URL` | A Stripe Payment Link (`https://buy.stripe.com/…`). Without it there is no coffee page link. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Shows "Continue with Google" in My space. |
| `NEXT_PUBLIC_MICROSOFT_CLIENT_ID` | Shows "Continue with Microsoft" (Outlook, Hotmail, work and school addresses). |
| `NEXT_PUBLIC_SIGN_IN_DOMAINS` | Only these email domains may use the two buttons, such as `gmail.com, outlook.com`. Empty means everyone. |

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
