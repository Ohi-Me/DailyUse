"use client";

import { useState } from "react";
import { PROVIDER_NAMES, PROVIDERS, startSignIn, type Provider } from "@/lib/identity";

/** Optional: lets Google or Microsoft fill in the name. Shown only when the site owner has set one up. */
export function ProviderButtons({ onProblem }: { onProblem: (text: string) => void }) {
  const [busy, setBusy] = useState<Provider>();
  if (!PROVIDERS.length) return null;
  return (
    <div className="mt-4 pb-6">
      <p className="provider-or">or</p>
      <div className="mt-4 grid gap-2.5">
        {PROVIDERS.map((p) => (
          <button
            key={p}
            type="button"
            className="provider"
            disabled={!!busy}
            onClick={() => {
              if (startSignIn(p)) {
                setBusy(p);
                // Coming back with the Back button shows this page as it was left.
                window.addEventListener("pageshow", () => setBusy(undefined), { once: true });
              } else onProblem("This browser is blocking storage, which sign-in needs for a moment. You can type a name instead.");
            }}
          >
            {p === "google" ? <GoogleMark /> : <MicrosoftMark />}
            {busy === p ? `Opening ${PROVIDER_NAMES[p]}…` : `Continue with ${PROVIDER_NAMES[p]}`}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {PROVIDERS.includes("microsoft") && "Microsoft covers Outlook, Hotmail, work and school addresses. "}
        Only your first name is used, and it goes straight to this browser, not to us.
      </p>
    </div>
  );
}

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
const MicrosoftMark = () => (
  <svg viewBox="0 0 21 21" aria-hidden="true">
    <path fill="#f25022" d="M0 0h10v10H0z" />
    <path fill="#7fba00" d="M11 0h10v10H11z" />
    <path fill="#00a4ef" d="M0 11h10v10H0z" />
    <path fill="#ffb900" d="M11 11h10v10H11z" />
  </svg>
);
