import type { Metadata } from "next";
import { FeedbackForm } from "@/components/site/feedback-form";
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
      <h1 className="text-4xl font-semibold">What should be better?</h1>
      <p className="mt-3 text-lg text-muted-foreground">Ask for a tool, or report a wrong answer. Messages go straight to {MAKER}.</p>
      <FeedbackForm email={CONTACT_EMAIL} />
    </div>
  );
}
