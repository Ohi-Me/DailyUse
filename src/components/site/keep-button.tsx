"use client";

import { BookmarkCheck, BookmarkPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/lib/space";
import { keepFile } from "@/lib/space-files";

/** Stores a finished file in the visitor's own space. Shown only to people who made one. */
export function KeepButton({ name, blob, tool }: { name: string; blob: Blob; tool: string }) {
  const profile = useProfile();
  const [state, setState] = useState<"idle" | "busy" | "kept">("idle");
  if (!profile) return null;
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={state !== "idle"}
      onClick={async () => {
        setState("busy");
        try {
          await keepFile(name, blob, tool);
          setState("kept");
          toast.success("Kept in your space, on this device");
        } catch (e) {
          setState("idle");
          toast.error(e instanceof Error && e.message ? e.message : "This browser couldn't store the file.");
        }
      }}
    >
      {state === "kept" ? <BookmarkCheck aria-hidden /> : <BookmarkPlus aria-hidden />}
      {state === "kept" ? "Kept" : "Keep"}
    </Button>
  );
}
