"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AUDIENCES } from "@/lib/day";
import { squarePhoto } from "@/lib/photo";
import type { Answer } from "@/lib/identity";
import { SPACE_HUES, type Profile } from "@/lib/space";
import { Icon } from "./icon";
import { Avatar } from "./my-space-avatar";
import { NameCard, type CardHandle } from "./name-card";
import { ProviderButtons } from "./provider-buttons";
import { PictureMaker, type Picture } from "./picture-maker";

const CHOICES = AUDIENCES.map((a) => (a.id === "popular" ? { ...a, label: "A bit of everything" } : a));
const STEPS = ["Name", "Interests", "Picture"];

/** Three small questions that fill in a card. The card swings with every letter, and its character watches. */
export function SignIn({ profile, answer, onSave, onCancel }: { profile: Profile | null; answer?: Answer | null; onSave: (p: Profile) => void; onCancel?: () => void }) {
  const known = answer && "name" in answer ? answer : null;
  const [step, setStep] = useState(profile ? 2 : known?.name ? 1 : 0);
  const [name, setName] = useState(profile?.name ?? known?.name ?? "");
  const [problem, setProblem] = useState(answer && "problem" in answer ? answer.problem : known && !known.name ? "Your account didn't share a name, so please type one." : "");
  const [audience, setAudience] = useState(profile?.audience ?? "");
  const [picture, setPicture] = useState<Picture>({ pic: profile?.pic ?? "tiger", look: profile?.look ?? {}, hue: profile?.hue ?? SPACE_HUES[0], photo: profile?.photo });
  const card = useRef<CardHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const first = name.trim().split(" ")[0];

  // Moving to another question puts the reader (and screen readers) at its title.
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [step]);
  function go(to: number) {
    moved.current = true;
    setStep(to);
  }

  function change(next: Partial<Picture>) {
    setPicture((p) => ({ ...p, ...next }));
    card.current?.nudge(next.pic ? -1.3 : 0.7);
  }
  async function takePhoto(file: File) {
    try {
      change({ photo: await squarePhoto(file), pic: "photo" });
    } catch {
      toast.error("That picture couldn't be opened. Try a JPG or PNG.");
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return go(0);
    if (step < 2) return go(step + 1);
    onSave({ name, audience: audience || "popular", ...picture, photo: picture.pic === "photo" ? picture.photo : undefined, since: profile?.since ?? "", via: profile?.via ?? known?.provider });
  }

  const title = [profile ? "Change your name" : "What should we call you?", `What brings you here${first ? `, ${first}` : ""}?`, "Choose your picture"][step];

  return (
    <div className="signin">
      <div className="card-stage signin-scene" style={{ "--tile-h": picture.hue } as React.CSSProperties}>
        <div className="signin-hang">
          <p className="card-hello" aria-live="polite">
            {first ? `Hello, ${first}!` : "Hello there!"}
          </p>
          <NameCard ref={card} face={{ name, ...picture }} audience={audience} />
        </div>
      </div>

      <form onSubmit={submit} className="signin-form">
        <ol className="signin-steps" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" onClick={() => go(i)} disabled={i > 0 && !name.trim()} aria-current={i === step ? "step" : undefined} data-done={i < step || undefined}>
                <span className="signin-sun" aria-hidden="true" />
                {s}
              </button>
            </li>
          ))}
        </ol>

        <div key={step} className="signin-card">
          <h1 ref={heading} tabIndex={-1} className="text-4xl font-semibold text-balance outline-none sm:text-5xl">
            {title}
          </h1>

          {step === 0 && (
            <>
              <p className="mt-3 text-muted-foreground">
                Get tools suggested for you, and keep files to come back to. No password, and it all stays in this browser. Every tool works without it too.
              </p>
              <label htmlFor="space-name" className="sr-only">
                Your name
              </label>
              <input
                id="space-name"
                value={name}
                placeholder="Your name"
                onChange={(e) => {
                  setName(e.target.value);
                  card.current?.nudge(e.target.value.length % 2 ? 0.55 : -0.55);
                  const r = e.target.getBoundingClientRect();
                  card.current?.look(r.left + Math.min(r.width, 24 + e.target.value.length * 11), r.top + r.height / 2);
                }}
                maxLength={40}
                autoComplete="given-name"
                className="space-input mt-6"
              />
              {problem && (
                <p role="alert" className="mt-3 rounded-xl bg-warning-soft px-4 py-3 text-sm">
                  {problem}
                </p>
              )}
            </>
          )}

          {step === 1 && (
            <fieldset className="mt-6">
              <legend className="sr-only">What brings you here most?</legend>
              <div className="flex flex-wrap gap-2">
                {CHOICES.map((a) => (
                  <label
                    key={a.id}
                    className="audience-tab cursor-pointer has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/60"
                  >
                    <input type="radio" name="audience" value={a.id} checked={audience === a.id} onChange={() => (setAudience(a.id), card.current?.nudge(1.1))} className="sr-only" />
                    <Icon name={a.icon} className="size-4" />
                    {a.label}
                  </label>
                ))}
              </div>
              <p className="mt-4 text-sm text-muted-foreground">This picks your first suggestions. After that they follow the tools you use.</p>
            </fieldset>
          )}

          {step === 2 && <PictureMaker value={picture} onChange={change} own={{ letter: [...first][0]?.toUpperCase() ?? "A", onPhoto: takePhoto }} />}
        </div>

        <div className="signin-go" data-still={step === 0 || undefined}>
          {step > 0 && !profile && (
            <Button type="button" variant="outline" size="icon-lg" className="size-12" aria-label="Back" onClick={() => go(step - 1)}>
              <ArrowLeft className="size-5" aria-hidden />
            </Button>
          )}
          <Button type="submit" size="lg" className="h-12 px-6 text-base" disabled={!name.trim()}>
            {step < 2 ? "Next" : profile ? "Save changes" : "Open my space"}
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" size="lg" className="h-12" onClick={onCancel}>
              Cancel
            </Button>
          )}
          {/* Where the card scrolls away, the picture stays in sight beside the button. */}
          {step === 2 && <Avatar {...picture} name={name} className="ml-auto size-12 text-xl lg:hidden" />}
        </div>
        {step === 0 && !profile && <ProviderButtons onProblem={setProblem} />}
      </form>
    </div>
  );
}
