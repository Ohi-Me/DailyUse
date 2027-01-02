"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** An address people can use but simple address collectors can't read: the page's HTML never has it in one piece. */
export function Email({ address, className }: { address: string; className?: string }) {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const [user, host] = address.split("@");
  if (!ready)
    return (
      <span className={className}>
        {user} at {host}
      </span>
    );
  return (
    <a href={`mailto:${address}`} className={className}>
      {address}
    </a>
  );
}
