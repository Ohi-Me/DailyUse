import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/site/prose-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What DailyUse does and does not collect.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy" intro="Your files and text stay on your device. We only keep what you choose to show others.">
      <h2>Files and text you use in tools</h2>
      <p>
        They are read and processed by code running in your browser. They are not uploaded, stored on our side or
        logged. The site&apos;s security policy only allows its own scripts to run, and only lets them connect back to the site itself.
      </p>
      <h2>What is stored in your browser</h2>
      <p>
        Your theme, saved and recent tools, the currency you picked, and anything a tool is meant to remember, such as notes or a habit list. If you say
        yes to being remembered, or open your own space, it also holds how often and on which days you use each tool. You can switch that off in My space,
        which forgets it. Your space holds your name and picture too, and the files you press Keep on. All of it stays in this browser and is never sent
        to us. You can remove single items, or everything at once, in <Link href="/my-space">My space</Link>. DailyUse sets no tracking cookies.
      </p>
      <h2>Continuing with Google or Microsoft</h2>
      <p>
        This is optional. If you choose it, you sign in on their own page, and they learn that you used it for DailyUse. Their answer comes back to your
        browser, not to us: we read your first name from it, throw the rest away, and never see your password. There is still no account
        on our side, so nothing follows you to another device.
      </p>
      <h2>The puzzle leaderboard</h2>
      <p>
        You can play the daily puzzles without it, and then nothing about your game leaves your browser. If you choose to play for the leaderboard, our server stores the
        name and picture you picked, your answers’ score, your time, and a fingerprint of a random number that your browser made, so that your
        days can be added up. Everyone can see the name, picture, score and time. Rows are deleted after two weeks when new rounds are played, and
        “Take me off the board” under the <Link href="/puzzles#board">leaderboard</Link> deletes yours at once. A nickname is fine.
      </p>
      <h2>Shared phones and computers</h2>
      <p>
        Anyone who uses the same browser profile can open what is stored in it. You can put a passphrase on your kept files, which encrypts them. It
        does not cover notes and lists that tools remember, so erase those on a shared device. We can&apos;t reset a forgotten passphrase.
      </p>
      <h2>Messages and payments</h2>
      <p>
        If you email us, we receive your address and whatever you write. If you buy a coffee, you pay on the page of Razorpay or Stripe, whichever handles your currency. They may ask for your name, phone number, email or address there. We never see your
        card details. The page picks a currency from your browser&apos;s time zone and language; it does not ask for your location. A name and message you leave with it are stored by us and shown on the supporters’ shelf once the payment has gone
        through. If it doesn’t, they are deleted after two days, when the next note is left. Write to us and we take yours down.
      </p>
      <h2>Counting visits</h2>
      <p>
        We keep one number for each day: how many visits there were. Your browser asks us to add one, once a day, and remembers by itself that it did.
        We don&apos;t save your address, your device, the pages you open or anything else that could tell you apart from others.
      </p>
      <h2>Advertising and trackers</h2>
      <p>There are none.</p>
      <h2>Hosting</h2>
      <p>
        Like any website, the hosting provider receives technical request data such as your IP address, browser type
        and the page requested, in order to deliver pages and protect the service.
      </p>
      <h2>Addresses can contain what you typed</h2>
      <p>
        The search page puts your search words in the page address so you can share it. Do not type private
        information into search.
      </p>
    </ProsePage>
  );
}
