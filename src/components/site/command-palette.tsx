"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { SearchResult } from "@/lib/search/client";
import { Icon } from "./icon";
import { OPEN_SEARCH_EVENT } from "./open-search";

type SearchModule = typeof import("@/lib/search/client");

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mod, setMod] = useState<SearchModule>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "/" && !isTyping(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open && !mod) void import("@/lib/search/client").then(setMod);
  }, [open, mod]);

  const trimmed = query.trim();
  const results: SearchResult[] = !mod
    ? []
    : trimmed
      ? mod.search(trimmed, 8)
      : mod.popularDocs.map((doc) => ({ doc, score: 0 }));

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="top-[12vh] translate-y-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Search tools</DialogTitle>
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search tools, e.g. photo to 50kb" />
          <CommandList className="max-h-[55vh]">
            {mod && results.length === 0 && <p className="py-6 text-center text-sm">No tool matches that yet.</p>}
            {results.length > 0 && (
              <CommandGroup heading={trimmed ? "Tools" : "Popular tools"}>
                {results.map(({ doc, params }) => (
                  <CommandItem
                    key={doc.id}
                    value={doc.id}
                    onSelect={() => go(`/${doc.slug}${params ? `?${new URLSearchParams(params)}` : ""}`)}
                  >
                    <Icon name={doc.icon} />
                    <span className="truncate">{doc.name}</span>
                    <CommandShortcut className="tracking-normal">{doc.categoryName}</CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {mod && trimmed && (
              <CommandGroup>
                {results.length > 0 ? (
                  <CommandItem value="all-results" onSelect={() => go(`/search?q=${encodeURIComponent(trimmed)}`)}>
                    See all results for “{trimmed}”
                  </CommandItem>
                ) : (
                  <CommandItem value="suggest" onSelect={() => go("/feedback")}>
                    Suggest a tool
                  </CommandItem>
                )}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
