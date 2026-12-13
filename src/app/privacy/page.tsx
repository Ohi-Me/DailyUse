import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What DailyUse does and does not collect.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy" intro="Your files and text stay on your device.">
      <h2>Files and text you use in tools</h2>
      <p>
        They are read and processed by code running in your browser. They are not uploaded, stored on our side or
        logged. The site&apos;s security policy only allows scripts to connect back to the site itself.
      </p>
      <h2>What is stored in your browser</h2>
      <p>Your light or dark theme choice is saved in local storage. DailyUse sets no tracking cookies.</p>
      <h2>Analytics and advertising</h2>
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
