import type { Metadata } from "next";
import Link from "next/link";
import { Email } from "@/components/site/email";
import { ProsePage } from "@/components/site/prose-page";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refunds and delivery",
  description: "How to get the money for a coffee back, and why nothing is shipped.",
  alternates: { canonical: "/refunds" },
};

export default function RefundsPage() {
  return (
    <ProsePage title="Refunds and delivery" intro="Changed your mind? You get your money back.">
      <h2>What you pay for</h2>
      <p>
        Every tool is free. The only thing you can pay for is a <Link href="/coffee">coffee</Link>, which is a one-time way to support the site. It
        unlocks nothing, and it never renews by itself.
      </p>
      <h2>Refunds</h2>
      <p>
        Write to <Email address={CONTACT_EMAIL} /> within 14 days of paying, with the payment number from your receipt. You don&apos;t have to give a
        reason. We send the full amount back the way you paid. After that, your bank may need 5 to 10 working days to show it.
      </p>
      <p>Paid twice by mistake, or paid and got an error? Write to us at any time, and we sort it out.</p>
      <h2>Cancelling</h2>
      <p>Close the payment page before you pay, and nothing is charged. There is no subscription to cancel.</p>
      <h2>Delivery</h2>
      <p>Nothing is shipped. If you leave a name or a note, it appears on the supporters&apos; shelf as soon as the payment is confirmed, usually within a minute.</p>
    </ProsePage>
  );
}
