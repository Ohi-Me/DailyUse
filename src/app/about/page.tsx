import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose-page";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "What DailyUse is and how it works.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ProsePage title="About DailyUse" intro="Small, reliable tools for the jobs that come up every day.">
      <p>
        DailyUse is a free collection of tools for PDFs, images, text, code and numbers. The tools run in your
        browser, so your files do not have to travel to a server to be processed.
      </p>
      <h2>What we hold ourselves to</h2>
      <ul>
        <li>A tool is listed only when it works.</li>
        <li>No sign-up, no watermarks and no daily limits.</li>
        <li>Tools say what they are not good at.</li>
      </ul>
      <h2>Open source</h2>
      <p>
        The code is released under the MIT licence. You can read it, report a problem or suggest a tool on{" "}
        <a href={REPO_URL}>GitHub</a>.
      </p>
    </ProsePage>
  );
}
