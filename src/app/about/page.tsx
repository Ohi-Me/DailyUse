import type { Metadata } from "next";
import Link from "next/link";
import { Email } from "@/components/site/email";
import { NameCard } from "@/components/site/name-card";
import { Prose } from "@/components/site/prose-page";
import { COFFEE_OPEN, CONTACT_EMAIL, MAKER } from "@/lib/site";
import { tools } from "@/registry";

export const metadata: Metadata = {
  title: "About",
  description: `DailyUse is made by ${MAKER}: free everyday tools that work on your own device.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <article className="mx-auto w-full max-w-content px-4 pt-4 pb-12 sm:pt-6">
      <header className="card-stage room" style={{ "--tile-h": 50 } as React.CSSProperties}>
        <div className="room-text">
          <div>
            <h1 className="text-5xl font-bold text-balance sm:text-7xl">Hi, I&apos;m {MAKER}</h1>
            <p className="mt-4 max-w-md text-lg text-pretty sm:text-xl">I make DailyUse: one place for the small jobs that come up every day.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/my-space" className="room-button">
              Make your card
            </Link>
            {CONTACT_EMAIL && (
              <Link href="/feedback" className="room-button room-soft">
                Suggest a tool
              </Link>
            )}
          </div>
        </div>
        <NameCard face={{ name: MAKER, pic: "tiger", hue: 50 }} line="Makes DailyUse" />
      </header>
      <div className="mx-auto max-w-2xl pt-10 sm:pt-14">
        <Prose>
          <p>
            A form wants your photo under 50 KB. A bill has to be split four ways. An exam is six weeks away and you need a plan. Each of these used to
            mean a new website, a sign-up and a file sent to someone else&apos;s computer. I wanted one site that simply does the job.
          </p>
          <p>
            There are now {tools.length} tools here. They run inside your browser, so your files and text stay on your device, and there is nothing to
            pay and no limit to hit.
          </p>
          <h2>What I hold the tools to</h2>
          <ul>
            <li>A tool is listed only when it works. One that gives poor results gets fixed or taken down.</li>
            <li>No watermarks, no daily limits and no forced sign-up.</li>
            <li>A tool says what it is not good at.</li>
          </ul>
          <h2>Why I can&apos;t see your files</h2>
          <p>
            There is no server behind the tools for your files to go to, and no database of visitors. The only things we keep are the ones people choose to put on the puzzle leaderboard and the supporters’ shelf. Your browser is also told to block these pages
            from sending data to any other site. You can check: open a tool, switch off your internet, and it still works.
          </p>
          <h2>Make it yours</h2>
          <p>
            If you visit often, open <Link href="/my-space">your own space</Link> for suggestions and saved files. It stays on your device, and
            everything works without it.
          </p>
          {(CONTACT_EMAIL || COFFEE_OPEN) && (
            <>
              <h2>Talk to me</h2>
              <p>
                {CONTACT_EMAIL && (
                  <>
                    Missing a tool, or found a wrong answer? Write to <Email address={CONTACT_EMAIL} />, or{" "}
                    <Link href="/feedback">use the form</Link> and it fills in the email for you.{" "}
                  </>
                )}
                {COFFEE_OPEN && (
                  <>
                    If DailyUse saved you some time, you can <Link href="/coffee">buy me a coffee</Link>.
                  </>
                )}
              </p>
            </>
          )}
        </Prose>
      </div>
    </article>
  );
}
