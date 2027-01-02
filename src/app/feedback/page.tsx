import type { Metadata } from "next";
import { FeedbackForm } from "@/components/site/feedback-form";
import { HostWindow } from "@/components/site/host-window";
import { CONTACT_EMAIL, MAKER } from "@/lib/site";

export const metadata: Metadata = {
  title: "Suggest a tool or report a problem",
  description: "Ask for a new tool, or tell us about a wrong answer or something that broke.",
  alternates: { canonical: "/feedback" },
  robots: CONTACT_EMAIL ? undefined : { index: false },
};

export default function FeedbackPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-14">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 gap-y-3 sm:grid-rows-[1fr_auto] sm:gap-x-10">
        <h1 className="text-4xl font-semibold">What should be better?</h1>
        <HostWindow who="tiger" hue={50} className="sm:row-span-2" />
        <p className="text-lg text-muted-foreground max-sm:col-span-2">Ask for a tool, or report a wrong answer. Messages go straight to {MAKER}.</p>
      </div>
      <FeedbackForm email={CONTACT_EMAIL} />
    </div>
  );
}
