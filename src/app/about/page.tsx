import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/site/prose-page";
import { CONTACT_EMAIL, COFFEE_URL, MAKER } from "@/lib/site";
import { tools } from "@/registry";

export const metadata: Metadata = {
  title: "About",
  description: `DailyUse is made by ${MAKER}: free everyday tools that work on your own device.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ProsePage title={`Hi, I'm ${MAKER}`} intro="I make DailyUse: one place for the small jobs that come up every day.">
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
      <h2>Make it yours</h2>
      <p>
        If you visit often, open <Link href="/my-space">your own space</Link> for suggestions and saved files. It stays on your device, and
        everything works without it.
      </p>
      {(CONTACT_EMAIL || COFFEE_URL) && (
        <>
          <h2>Talk to me</h2>
          <p>
            {CONTACT_EMAIL && (
              <>
                Missing a tool, or found a wrong answer? <Link href="/feedback">Send me a message</Link>.{" "}
              </>
            )}
            {COFFEE_URL && (
              <>
                If DailyUse saved you some time, you can <Link href="/coffee">buy me a coffee</Link>.
              </>
            )}
          </p>
        </>
      )}
    </ProsePage>
  );
}
