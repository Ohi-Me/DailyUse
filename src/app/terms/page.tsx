import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose-page";

export const metadata: Metadata = {
  title: "Terms",
  description: "The terms for using DailyUse.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <ProsePage title="Terms of use" intro="Free to use, with no warranty.">
      <h2>Use</h2>
      <p>You may use DailyUse for personal and commercial work. Only process files you have the right to process.</p>
      <h2>No warranty</h2>
      <p>
        The tools are provided as they are. Check important results yourself and keep a copy of your original files.
        We are not liable for loss that comes from using the site.
      </p>
      <h2>Calculators</h2>
      <p>Calculator results are estimates for information, not financial, legal or medical advice.</p>
    </ProsePage>
  );
}
