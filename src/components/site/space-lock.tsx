"use client";

import { Lock, LockOpen } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { lockNow, MIN_PASSPHRASE, removeLock, setLock, unlock } from "@/lib/space-files";

export type LockState = "none" | "locked" | "open";
const message = (e: unknown) => (e instanceof Error && e.message ? e.message : "This browser couldn't do that.");

/** Shown in place of the kept files until the passphrase is given. */
export function UnlockForm({ onDone }: { onDone: () => void }) {
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  return (
    <form
      className="flex max-w-md flex-wrap items-end gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const ok = await unlock(pass).catch(() => false);
        setBusy(false);
        setWrong(!ok);
        if (ok) onDone();
      }}
    >
      <div className="min-w-0 flex-1">
        <label htmlFor="space-pass" className="font-medium">
          Your files are locked. Type your passphrase.
        </label>
        <input
          id="space-pass"
          type="password"
          autoComplete="current-password"
          value={pass}
          onChange={(e) => {
            setPass(e.target.value);
            setWrong(false);
          }}
          aria-invalid={wrong || undefined}
          aria-describedby={wrong ? "space-pass-wrong" : undefined}
          className="space-input mt-2"
        />
      </div>
      <Button type="submit" size="lg" className="h-13 px-5" disabled={!pass || busy}>
        <LockOpen aria-hidden /> {busy ? "Unlocking…" : "Unlock"}
      </Button>
      {wrong && (
        <p id="space-pass-wrong" role="alert" className="w-full text-sm text-danger">
          That passphrase doesn&rsquo;t open these files.
        </p>
      )}
    </form>
  );
}

export function LockControls({ state, onChange }: { state: LockState; onChange: () => void }) {
  if (state === "locked") return null;
  if (state === "open")
    return (
      <div className="flex gap-1">
        <Button variant="outline" onClick={lockNow}>
          <Lock aria-hidden /> Lock now
        </Button>
        <Button
          variant="ghost"
          onClick={async () => {
            try {
              await removeLock();
              toast("Passphrase removed. Kept files are no longer encrypted.");
            } catch (e) {
              toast.error(message(e));
            }
            onChange();
          }}
        >
          Remove passphrase
        </Button>
      </div>
    );
  return <SetLock onChange={onChange} />;
}

function SetLock({ onChange }: { onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [busy, setBusy] = useState(false);
  const short = a.length > 0 && a.length < MIN_PASSPHRASE;
  const differ = b.length > 0 && a !== b;
  function change(next: boolean) {
    setOpen(next);
    setA("");
    setB("");
  }
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger render={<Button variant="outline" />}>
        <Lock aria-hidden /> Add a passphrase
      </DialogTrigger>
      <DialogContent>
        <form
          className="contents"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await setLock(a);
              change(false);
              toast.success("Your kept files are encrypted");
              onChange();
            } catch (err) {
              toast.error(message(err));
            }
            setBusy(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>Lock your kept files</DialogTitle>
            <DialogDescription>
              Files are encrypted on this device, so nobody else using this browser can open them. If you forget the passphrase, the files are lost: nobody
              can reset it.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label htmlFor="lock-a" className="text-sm font-medium">
                Passphrase
              </label>
              <input id="lock-a" type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} className="space-input mt-1" />
              <p className={short ? "mt-1 text-sm text-danger" : "mt-1 text-sm text-muted-foreground"}>At least {MIN_PASSPHRASE} characters. Three or four words work well.</p>
            </div>
            <div>
              <label htmlFor="lock-b" className="text-sm font-medium">
                Type it again
              </label>
              <input id="lock-b" type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} className="space-input mt-1" />
              {differ && <p className="mt-1 text-sm text-danger">The two don&rsquo;t match yet.</p>}
            </div>
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={busy || a.length < MIN_PASSPHRASE || a !== b}>
              {busy ? "Encrypting…" : "Lock files"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
