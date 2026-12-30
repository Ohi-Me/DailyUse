"use client";

import { Download, Printer, RotateCcw, User } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { coverLetter, coverLetterHtml, EMPTY_COVER, type CoverInput, type Resume } from "@/engines/text/personal";
import { CopyButton, Field, Segmented } from "../parts/controls";
import { downloadText, printHtml, useMounted, useStoredState } from "../parts/live";
import { RESUME_SHAPE } from "../parts/shape";

/** Write a tailored cover letter from a few answers, edit it freely, then copy, download or print it. */
export default function CoverLetterBuilder() {
  const mounted = useMounted();
  const [c, setC] = useStoredState<CoverInput>("cover-letter", EMPTY_COVER);
  // null = follow the generated text; a string = the user's own edits.
  const [edited, setEdited] = useStoredState<string | null>("cover-letter-edit", null, "");
  const [resume] = useStoredState<Resume | null>("resume", null, RESUME_SHAPE);
  const generated = useMemo(() => coverLetter(c), [c]);
  if (!mounted) return <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>;

  const body = edited ?? generated;
  const date = c.date || new Date().toLocaleDateString("en-CA");
  const set = (p: Partial<CoverInput>) => setC((x) => ({ ...x, ...p }));
  const F = ({ k, label, placeholder, rows, hint }: { k: keyof CoverInput; label: string; placeholder?: string; rows?: number; hint?: string }) => (
    <Field label={label} hint={hint}>{(id) => rows
      ? <Textarea id={id} rows={rows} value={c[k] as string} placeholder={placeholder} onChange={(e) => set({ [k]: e.target.value })} />
      : <Input id={id} value={c[k] as string} placeholder={placeholder} onChange={(e) => set({ [k]: e.target.value })} />}</Field>
  );
  const fromResume = () => {
    if (!resume) return;
    const wins = resume.experience.flatMap((j) => j.bullets.split("\n")).filter((b) => /\d/.test(b)).slice(0, 3).join("\n");
    set({ name: resume.name, email: resume.email, phone: resume.phone, city: resume.location, skills: resume.skills.split(",").slice(0, 4).join(", "), currentRole: resume.experience[0]?.role ? `${/^[aeiou]/i.test(resume.experience[0].role) ? "an" : "a"} ${resume.experience[0].role}` : c.currentRole, achievements: wins || c.achievements });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        {resume?.name && <Button size="sm" variant="outline" onClick={fromResume}><User aria-hidden="true" /> Fill from my saved resume</Button>}
        <fieldset className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">You</legend>
          {F({ k: "name", label: "Your name" })}
          {F({ k: "city", label: "City" })}
          {F({ k: "email", label: "Email" })}
          {F({ k: "phone", label: "Phone" })}
        </fieldset>
        <fieldset className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">The job</legend>
          {F({ k: "role", label: "Job title", placeholder: "Data Analyst" })}
          {F({ k: "company", label: "Company" })}
          {F({ k: "manager", label: "Hiring manager (if known)", placeholder: "Ms. Priya Sharma" })}
          {F({ k: "companyCity", label: "Company city" })}
          {F({ k: "source", label: "Where you saw it", placeholder: "Naukri, LinkedIn, the careers page" })}
          <Field label="Date">{(id) => <Input id={id} type="date" value={date} onChange={(e) => set({ date: e.target.value })} />}</Field>
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <Segmented label="Your stage" value={c.stage} options={[{ value: "fresher", label: "Fresher" }, { value: "experienced", label: "Experienced" }, { value: "switch", label: "Career switch" }]} onChange={(v) => set({ stage: v })} />
          <Segmented label="Tone" value={c.tone} options={[{ value: "formal", label: "Formal" }, { value: "warm", label: "Warm" }, { value: "concise", label: "Short" }]} onChange={(v) => set({ tone: v })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {c.stage !== "fresher" && F({ k: "years", label: "Years of experience", placeholder: "3" })}
          {F({ k: "currentRole", label: c.stage === "fresher" ? "Degree and year" : "Current role", placeholder: c.stage === "fresher" ? "B.Tech CSE, 2026" : "a business analyst at XYZ" })}
        </div>
        {F({ k: "skills", label: "Top skills for this job (comma separated)", placeholder: "SQL, Python, Power BI, stakeholder communication" })}
        {F({ k: "achievements", label: "2–3 results (one per line)", rows: 3, hint: "Numbers make letters stand out: “Built a dashboard used by 40 managers”." })}
        {F({ k: "whyCompany", label: "Why this company?", rows: 2, placeholder: "its work on affordable healthcare in small towns", hint: "One specific reason: a product, mission, recent news or the team." })}
      </div>

      <div className="space-y-3 lg:sticky lg:top-4 lg:self-start">
        <Field label="Your letter (edit freely)" hint={edited != null ? "You've edited the letter, so changes on the left no longer update it." : "It updates as you fill in the form."}>{(id) => (
          <Textarea id={id} rows={22} value={body} onChange={(e) => setEdited(e.target.value)} className="font-serif text-base leading-relaxed" />
        )}</Field>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => printHtml(coverLetterHtml({ ...c, date }, body))}><Printer aria-hidden="true" /> Print / Save as PDF</Button>
          <CopyButton text={body} />
          <Button variant="outline" onClick={() => downloadText(`cover-letter-${(c.company || "job").replace(/\s+/g, "-")}.txt`, body)}><Download aria-hidden="true" /> .txt</Button>
          {edited != null && <Button variant="ghost" onClick={() => setEdited(null)}><RotateCcw aria-hidden="true" /> Back to generated text</Button>}
        </div>
        <p className="text-xs text-muted-foreground">{body.trim().split(/\s+/).length} words. Most recruiters prefer 200–350 words. Everything stays in this browser.</p>
      </div>
    </div>
  );
}
