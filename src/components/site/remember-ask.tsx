"use client";

import { usePathname } from "next/navigation";
import { saveRemember, useRemember } from "@/lib/space";
import { useToolList } from "@/lib/user-tools";

/** Asks once, after a second tool, whether this browser may remember what is used. Nothing is remembered before a yes. */
export function RememberAsk() {
  const remember = useRemember(), recent = useToolList("recent"), path = usePathname();
  if (remember !== "" || recent.length < 2 || path === "/my-space") return null;
  return (
    <section aria-labelledby="ask-title" className="ask">
      <h2 id="ask-title" className="font-heading text-xl font-semibold">
        Remember the tools you use?
      </h2>
      <p>You get better suggestions. The list stays in this browser. We never see it.</p>
      <div className="flex gap-2">
        <button type="button" className="ask-button" onClick={() => saveRemember(true)}>
          Yes, remember
        </button>
        <button type="button" className="ask-button" onClick={() => saveRemember(false)}>
          No, thanks
        </button>
      </div>
    </section>
  );
}
