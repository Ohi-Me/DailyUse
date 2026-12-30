"use client";

import { Check, Equal, FileUp, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { formatBytes } from "@/lib/files";
import { setPendingFiles } from "@/lib/pending-files";
import type { SearchResult } from "@/lib/search/client";
import { IconTile } from "./icon";

type SearchModule = typeof import("@/lib/search/client");

const hrefOf = ({ doc, params }: SearchResult) => `/${doc.slug}${params ? `?${new URLSearchParams(params)}` : ""}`;

/** Search that works in place on the home page: tools, quick sums, and "what can I do with this file?". */
export function HeroSearch() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [mod, setMod] = useState<SearchModule>();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = () => {
    if (!mod) void import("@/lib/search/client").then(setMod);
  };

  function takeFiles(list: File[]) {
    if (!list.length) return;
    load();
    setFiles(list);
    setQuery("");
    setActive(0);
    setOpen(true);
    input.current?.focus();
  }

  // Files can be dropped anywhere on the home page, not only on the search box.
  const take = useRef(takeFiles);
  useEffect(() => {
    take.current = takeFiles;
  });
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes("Files");
    const enter = (e: DragEvent) => {
      if (hasFiles(e)) {
        depth++;
        setDragging(true);
      }
    };
    const leave = (e: DragEvent) => {
      if (hasFiles(e) && --depth <= 0) {
        depth = 0;
        setDragging(false);
      }
    };
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      take.current(Array.from(e.dataTransfer?.files ?? []));
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, []);

  const trimmed = query.trim();
  const answer = mod && !files.length ? mod.instantAnswer(trimmed) : null;
  const results: SearchResult[] = !mod ? [] : files.length ? mod.toolsForFiles(files, trimmed) : trimmed && !answer ? mod.search(trimmed, 6) : [];
  const show = open && (files.length > 0 || trimmed.length > 0);
  const current = Math.min(active, Math.max(0, results.length - 1));

  function go(r: SearchResult) {
    if (files.length) setPendingFiles(files);
    setOpen(false);
    router.push(hrefOf(r));
  }

  async function copyAnswer() {
    if (!answer) return;
    try {
      await navigator.clipboard.writeText(answer.copy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: the answer is still on screen to select.
    }
  }

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className={cn("hero-search", show && "is-open", dragging && "is-dragging")}>
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-expanded={show}
          aria-controls="hero-results"
          aria-autocomplete="list"
          aria-activedescendant={show && results.length ? `hero-r-${current}` : undefined}
          aria-label="Search tools"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          placeholder={dragging ? "Drop it to see what you can do" : files.length ? "Filter these tools" : "Photo to 50kb, 18% of 2499"}
          onFocus={() => {
            load();
            setOpen(true);
          }}
          onChange={(e) => {
            load();
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
              if (results.length) setActive((current + (e.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (answer && !results.length) void copyAnswer();
              else if (results[current]) go(results[current]);
              else if (trimmed && !files.length) router.push(`/search?q=${encodeURIComponent(trimmed)}`);
            } else if (e.key === "Escape") {
              setOpen(false);
              setFiles([]);
            }
          }}
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <input ref={picker} type="file" multiple hidden onChange={(e) => (takeFiles(Array.from(e.target.files ?? [])), (e.target.value = ""))} />
        <button type="button" onClick={() => picker.current?.click()} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">
          <FileUp className="size-4" aria-hidden="true" />
          <span className="max-sm:sr-only">Open a file</span>
        </button>
      </div>

      {show && (
        <div className="hero-panel">
          {files.length > 0 && (
            <p className="flex items-center gap-2 border-b px-3 py-2.5 text-sm">
              <span className="min-w-0 truncate font-medium">{files.length === 1 ? files[0].name : `${files.length} files`}</span>
              <span className="shrink-0 text-muted-foreground tabular">{formatBytes(files.reduce((s, f) => s + f.size, 0))}</span>
              <button type="button" onClick={() => setFiles([])} aria-label="Remove file" className="ml-auto rounded p-1 text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </p>
          )}
          {answer && (
            <button type="button" onClick={copyAnswer} className="flex w-full items-center gap-3 border-b px-3 py-3 text-left hover:bg-accent">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Equal className="size-4" aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1 truncate font-heading text-xl font-semibold tabular">{answer.text}</span>
              <span className="shrink-0 text-sm text-muted-foreground" aria-live="polite">
                {copied ? "Copied" : "Copy"}
              </span>
            </button>
          )}
          <ul id="hero-results" role="listbox" aria-label="Tools" className="p-1.5">
            {results.map((r, i) => (
              <li
                key={r.doc.id}
                id={`hero-r-${i}`}
                role="option"
                aria-selected={i === current}
                onMouseMove={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(r)}
                className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2", i === current && "bg-accent")}
              >
                <IconTile name={r.doc.icon} hue={r.doc.hue} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{r.doc.name}</span>
                  <span className="block truncate text-[0.8125rem] text-muted-foreground">{r.doc.summary}</span>
                </span>
              </li>
            ))}
          </ul>
          {mod && !results.length && !answer && (
            <p className="px-3 pb-4 text-sm text-muted-foreground">
              {files.length ? "No tool opens this type of file yet. You can " : "Nothing matches. Try fewer or simpler words, or "}
              {/* The box keeps the focus, so that the panel is still open when the link is let go. */}
              <Link href="/feedback" onMouseDown={(e) => e.preventDefault()} className="font-medium text-foreground underline underline-offset-4">
                suggest a tool
              </Link>
              .
            </p>
          )}
          {!mod && <p className="px-3 pb-4 text-sm text-muted-foreground">Getting tools ready…</p>}
        </div>
      )}
    </div>
  );
}
