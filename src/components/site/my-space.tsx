"use client";

import { Download, FileText, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { isCharacter } from "@/lib/cast";
import { AUDIENCES, greetingAt } from "@/lib/day";
import { downloadBlob, formatBytes } from "@/lib/files";
import { finishSignIn, PROVIDER_NAMES, type Answer } from "@/lib/identity";
import { portraitPng } from "@/lib/photo";
import type { SearchDoc } from "@/lib/search/client";
import { eraseSpace, removeDraft, saveProfile, storedDrafts, useCounts, useDays, useProfile, weekOf, type Profile } from "@/lib/space";
import { clearKept, KEEP_LIMIT_MB, listKept, lockState, removeKept, type KeptFile } from "@/lib/space-files";
import { useMinutes } from "@/lib/use-minutes";
import { clearRecent, useToolList } from "@/lib/user-tools";
import { NameCard } from "./name-card";
import { SignIn } from "./sign-in";
import { RememberSwitch, SpaceStory } from "./space-story";
import { LockControls, UnlockForm, type LockState } from "./space-lock";
import { LiteCard } from "./tool-lite";

type SearchModule = typeof import("@/lib/search/client");

export function MySpace() {
  const profile = useProfile();
  const [editing, setEditing] = useState(false);
  /** What Google or Microsoft answered, when this visit is the way back from their page. */
  const [answer, setAnswer] = useState<Answer | null>(null);
  useEffect(() => {
    // It can be read only once, so never inside an updater, which React may run twice.
    const back = finishSignIn();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (back) setAnswer(back);
  }, []);
  /** Two doorways rise over the screen, the page changes behind them, and they lift away. */
  const [door, setDoor] = useState<{ stage: "cover" | "clear"; hue: number }>();

  function save(next: Profile) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      if (!saveProfile(next)) {
        setDoor(undefined);
        toast.error("This browser is blocking storage, so your space can't be saved. Private windows often do this.");
        return;
      }
      setEditing(false);
      window.scrollTo({ top: 0 });
      setDoor(calm ? undefined : { stage: "clear", hue: next.hue });
    };
    if (calm) return finish();
    setDoor({ stage: "cover", hue: next.hue });
    setTimeout(finish, 650);
  }

  return (
    <>
      {profile === undefined ? (
        <div className="min-h-[36rem]" aria-busy="true" />
      ) : !profile || editing ? (
        <SignIn key={answer ? "answered" : "new"} profile={profile} answer={answer} onSave={save} onCancel={profile ? () => setEditing(false) : undefined} />
      ) : (
        <Room profile={profile} onEdit={() => setEditing(true)} />
      )}
      {door && (
        <div
          className="burst"
          data-stage={door.stage}
          style={{ "--tile-h": door.hue } as React.CSSProperties}
          aria-hidden="true"
          onAnimationEnd={(e) => door.stage === "clear" && e.pseudoElement === "::before" && setDoor(undefined)}
        />
      )}
    </>
  );
}

function Room({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  const [mod, setMod] = useState<SearchModule>();
  const [files, setFiles] = useState<KeptFile[]>();
  const [lock, setLock] = useState<LockState>("none");
  const [drafts, setDrafts] = useState<ReturnType<typeof storedDrafts>>([]);
  const counts = useCounts(), favs = useToolList("favs"), recent = useToolList("recent"), days = useDays();
  const minutes = useMinutes() ?? 600;

  const refresh = useCallback(() => {
    void lockState().then(
      async (s) => {
        setLock(s);
        setFiles(s === "locked" ? [] : await listKept().catch(() => []));
      },
      () => setFiles([]),
    );
    setDrafts(storedDrafts());
  }, []);
  useEffect(() => {
    void import("@/lib/search/client").then(setMod);
    // Reads what this browser has stored, which the server can't know.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    window.addEventListener("du-locked", refresh);
    return () => window.removeEventListener("du-locked", refresh);
  }, [refresh]);

  const pick = (list: readonly string[]) => (mod ? list.flatMap((s) => mod.docBySlug(s) ?? []) : []);
  const chosen = AUDIENCES.find((a) => a.id === profile.audience)?.slugs ?? [];
  const starters = chosen.length ? chosen : (mod?.popularDocs.map((d) => d.slug) ?? []);
  const forYou = mod?.suggest(counts, starters, 8) ?? [];
  const most = pick(Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s]) => s));
  const saved = pick(favs);
  const used = files?.reduce((a, f) => a + f.size, 0) ?? 0;
  const week = weekOf(new Date(), days);
  const first = profile.name.split(" ")[0];
  const top = useRef<HTMLElement>(null);

  async function savePicture() {
    const art = top.current?.querySelector<SVGSVGElement>(".card-pic svg");
    if (!art) return;
    try {
      downloadBlob(await portraitPng(art, profile.hue), `${first}-picture.png`);
    } catch {
      toast.error("This browser couldn't turn your character into a picture.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-content space-y-12 px-4 pt-4 pb-8 sm:pt-6">
      <header ref={top} className="card-stage room" style={{ "--tile-h": profile.hue } as React.CSSProperties}>
        <div className="room-text">
          <h1 className="text-4xl font-bold text-balance sm:text-6xl">
            {greetingAt(minutes)}, {first}
          </h1>
          <ul className="week" aria-label="Days you used a tool this week">
            {week.map((d, i) => (
              <li key={d.key} data-used={d.used || undefined} data-today={d.today || undefined} style={{ "--i": i } as React.CSSProperties}>
                <span className="week-pane" aria-hidden="true" />
                <span>
                  {d.label}
                  {d.used && <span className="sr-only">: used</span>}
                </span>
              </li>
            ))}
          </ul>
          {profile.via && <p className="-mt-2 text-sm font-medium">Name from {PROVIDER_NAMES[profile.via]}. Everything here stays in this browser.</p>}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="room-button" onClick={onEdit}>
              Edit card
            </button>
            {isCharacter(profile.pic) && (
              <button type="button" className="room-button room-soft" onClick={savePicture}>
                <Download className="size-4.5" aria-hidden /> Save picture
              </button>
            )}
          </div>
        </div>
        <NameCard face={profile} audience={profile.audience} />
      </header>

      <SpaceStory docOf={mod?.docBySlug} saved={favs.length} kept={files?.length ?? 0} />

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

      <Section
        title="Kept files"
        action={<LockControls state={lock} onChange={refresh} />}
        note={files?.length ? `${formatBytes(used)} of ${KEEP_LIMIT_MB} MB used, on this device only${lock === "open" ? " and encrypted" : ""}.` : undefined}
      >
        {lock === "locked" ? (
          <UnlockForm onDone={refresh} />
        ) : files?.length ? (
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
        <Section title="Remembered by your tools" note="Notes, lists and settings that tools keep for you on this device. A passphrase does not cover these.">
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

      <RememberSwitch />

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
                  // Files first: if they can't be removed, the page must not claim that everything is gone.
                  try {
                    await clearKept();
                  } catch {
                    toast.error("Your kept files couldn't be erased. Close other DailyUse tabs and try again.");
                    return;
                  }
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
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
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
