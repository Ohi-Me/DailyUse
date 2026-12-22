"use client";

import { Download, FileText, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AUDIENCES } from "@/lib/day";
import { downloadBlob, formatBytes } from "@/lib/files";
import type { SearchDoc } from "@/lib/search/client";
import { eraseSpace, removeDraft, saveProfile, SPACE_HUES, storedDrafts, useCounts, useProfile, type Profile } from "@/lib/space";
import { clearKept, KEEP_LIMIT_MB, listKept, removeKept, type KeptFile } from "@/lib/space-files";
import { clearRecent, useToolList } from "@/lib/user-tools";
import { Icon } from "./icon";
import { Avatar } from "./my-space-avatar";
import { Sky } from "./sky";
import { LiteCard } from "./tool-lite";

type SearchModule = typeof import("@/lib/search/client");
const hueStyle = (hue: number) => ({ "--tile-h": hue }) as React.CSSProperties;
const CHOICES = AUDIENCES.map((a) => (a.id === "popular" ? { ...a, label: "A bit of everything" } : a));
const COLOURS = ["Orange", "Green", "Teal", "Blue", "Purple", "Pink"];

export function MySpace() {
  const profile = useProfile();
  const [editing, setEditing] = useState(false);
  if (profile === undefined) return <div className="min-h-[36rem]" aria-busy="true" />;
  if (!profile || editing) return <SignIn profile={profile} onDone={() => setEditing(false)} />;
  return <Room profile={profile} onEdit={() => setEditing(true)} />;
}

/** Night turns to morning as the two questions are answered. */
function SignIn({ profile, onDone }: { profile: Profile | null; onDone: () => void }) {
  const [name, setName] = useState(profile?.name ?? "");
  const [audience, setAudience] = useState(profile?.audience ?? "");
  const [hue, setHue] = useState(profile?.hue ?? SPACE_HUES[0]);
  const named = name.trim().length > 0;
  const steps = (named ? 1 : 0) + (audience ? 1 : 0);
  const time = [1410, 400, 660][steps];
  const phase = (["night", "dawn", "day"] as const)[steps];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!named) return;
    if (!saveProfile({ name, audience: audience || "popular", hue, since: profile?.since })) {
      toast.error("This browser is blocking storage, so your space can't be saved. Private windows often do this.");
      return;
    }
    onDone();
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="mx-auto grid w-full max-w-content items-center gap-8 px-4 py-6 sm:py-12 lg:grid-cols-2 lg:gap-16">
      <div className="day-window signin-window" data-phase={phase} data-live="true">
        <Sky time={time} />
        <div className="day-sill flex min-h-24 items-center gap-3">
          <Avatar name={name} hue={hue} big />
          <div className="min-w-0">
            <p className="truncate font-heading text-xl font-semibold">{named ? `Hello, ${name.trim().split(" ")[0]}` : "Hello there"}</p>
            <p className="text-sm text-muted-foreground">{steps === 2 ? "Your space is ready to open." : "The sun comes up as you fill this in."}</p>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="min-w-0 space-y-7">
        <div>
          <h1 className="text-4xl font-semibold sm:text-5xl">{profile ? "Change your space" : "Make this place yours"}</h1>
          <p className="mt-3 max-w-md text-muted-foreground">
            Get tool suggestions based on what you use, and keep files to come back to. No email and no password: your space lives in this
            browser only. Every tool works without it.
          </p>
        </div>
        <div className="max-w-md space-y-2">
          <label htmlFor="space-name" className="font-medium">
            What should we call you?
          </label>
          <input id="space-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" className="space-input" />
        </div>
        <fieldset>
          <legend className="mb-2.5 font-medium">What brings you here most?</legend>
          <div className="flex flex-wrap gap-2">
            {CHOICES.map((a) => (
              <label
                key={a.id}
                className="audience-tab cursor-pointer has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/60"
              >
                <input type="radio" name="audience" value={a.id} checked={audience === a.id} onChange={() => setAudience(a.id)} className="sr-only" />
                <Icon name={a.icon} className="size-4" />
                {a.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2.5 font-medium">Pick a colour</legend>
          <div className="flex gap-2.5">
            {SPACE_HUES.map((h, i) => (
              <label key={h} className="space-dot" style={hueStyle(h)}>
                <input type="radio" name="hue" checked={hue === h} onChange={() => setHue(h)} className="sr-only" aria-label={COLOURS[i]} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" className="h-12 px-6 text-base" disabled={!named}>
            {profile ? "Save changes" : "Open my space"}
          </Button>
          {profile && (
            <Button type="button" variant="ghost" size="lg" className="h-12" onClick={onDone}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function Room({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  const [mod, setMod] = useState<SearchModule>();
  const [files, setFiles] = useState<KeptFile[]>();
  const [drafts, setDrafts] = useState<ReturnType<typeof storedDrafts>>([]);
  const counts = useCounts(), favs = useToolList("favs"), recent = useToolList("recent");

  const refresh = useCallback(() => {
    listKept().then(setFiles, () => setFiles([]));
    setDrafts(storedDrafts());
  }, []);
  useEffect(() => {
    void import("@/lib/search/client").then(setMod);
    // Reads what this browser has stored, which the server can't know.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const pick = (list: readonly string[]) => (mod ? list.flatMap((s) => mod.docBySlug(s) ?? []) : []);
  const chosen = AUDIENCES.find((a) => a.id === profile.audience)?.slugs ?? [];
  const starters = chosen.length ? chosen : (mod?.popularDocs.map((d) => d.slug) ?? []);
  const forYou = mod?.suggest(counts, starters, 8) ?? [];
  const most = pick(Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s]) => s));
  const saved = pick(favs);
  const used = files?.reduce((a, f) => a + f.size, 0) ?? 0;

  return (
    <div className="tool-page mx-auto w-full max-w-content space-y-12 px-4 py-8" style={{ ...hueStyle(profile.hue), "--wash-h": "9rem" } as React.CSSProperties}>
      <header className="flex items-center gap-4">
        <Avatar name={profile.name} hue={profile.hue} big />
        <h1 className="min-w-0 truncate text-3xl font-semibold sm:text-4xl">{profile.name.split(" ")[0]}&rsquo;s space</h1>
        <Button variant="outline" onClick={onEdit} className="ml-auto">
          Edit
        </Button>
      </header>

      <Section title="Suggested for you" note={most.length ? "Based on the tools you use most." : "Use a few tools and these get closer to what you need."}>
        <Grid docs={forYou} />
      </Section>
      {most.length > 0 && (
        <Section
          title="You use these most"
          action={
            recent.length > 0 && (
              <button type="button" onClick={clearRecent} className="py-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
                Clear recent list
              </button>
            )
          }
        >
          <Grid docs={most} />
        </Section>
      )}
      {saved.length > 0 && (
        <Section title="Saved tools">
          <Grid docs={saved} />
        </Section>
      )}

      <Section title="Kept files" note={files?.length ? `${formatBytes(used)} of ${KEEP_LIMIT_MB} MB used, on this device only.` : undefined}>
        {files?.length ? (
          <ul className="divide-y rounded-xl border bg-card">
            {files.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
                <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{f.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatBytes(f.size)}, kept {new Date(f.savedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                  </p>
                </div>
                <Button variant="outline" size="icon" aria-label={`Download ${f.name}`} onClick={() => downloadBlob(f.blob, f.name)}>
                  <Download aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${f.name}`}
                  onClick={async () => {
                    await removeKept(f.id);
                    refresh();
                    toast(`Removed ${f.name}`);
                  }}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-md text-muted-foreground">
            Nothing kept yet. After a tool makes a file, press Keep next to Download. Try it with{" "}
            <Link href="/split-pdf" className="text-foreground underline underline-offset-4">
              Split PDF
            </Link>
            .
          </p>
        )}
      </Section>

      {drafts.length > 0 && (
        <Section title="Remembered by your tools" note="Notes, lists and settings that tools keep for you on this device.">
          <ul className="flex flex-wrap gap-2">
            {drafts.map((d) => (
              <li key={d.key} className="flex items-center gap-1 rounded-xl border bg-card py-1 pr-1 pl-3 text-sm">
                {d.label}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${d.label}`}
                  onClick={() => {
                    removeDraft(d.key);
                    refresh();
                  }}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6">
        <p className="max-w-md text-sm text-muted-foreground">
          Clearing your browser data also clears this space. Download anything you can&rsquo;t afford to lose.
        </p>
        <Dialog>
          <DialogTrigger render={<Button variant="outline" className="text-danger" />}>Sign out and erase</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Erase your space?</DialogTitle>
              <DialogDescription>
                This erases your name, saved tools, history, kept files and everything tools remember, such as notes and habits. It can&rsquo;t be
                undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Keep my space</DialogClose>
              <Button
                variant="destructive"
                onClick={async () => {
                  await clearKept().catch(() => {});
                  eraseSpace();
                  toast("Your space has been erased");
                }}
              >
                Erase everything
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

function Section({ title, note, action, children }: { title: string; note?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-2xl font-semibold">{title}</h2>
        {action}
        {note && <p className="w-full text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Grid({ docs }: { docs: SearchDoc[] }) {
  return (
    <ul className="rise -mx-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
      {docs.map((d, i) => (
        <li key={d.slug} style={{ "--i": i } as React.CSSProperties}>
          <LiteCard tool={d} />
        </li>
      ))}
    </ul>
  );
}
