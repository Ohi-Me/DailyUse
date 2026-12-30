"use client";

import { ArrowDown, ArrowUp, Download, FileText, Plus, Printer, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_ORDER, EMPTY_RESUME, FRESHER_ORDER, missingKeywords, resumeChecks, resumeHtml, resumeText, SAMPLE_RESUME, SECTION_TITLES,
  type Resume, type ResumeEdu, type ResumeJob, type ResumeProject, type ResumeSection, type ResumeStyle,
} from "@/engines/text/personal";
import { CopyButton, Field, Segmented } from "../parts/controls";
import { downloadText, printHtml, useMounted, useStoredState } from "../parts/live";
import { keepGood, RESUME_SHAPE } from "../parts/shape";

const NEW_JOB: ResumeJob = { role: "", org: "", place: "", start: "", end: "", bullets: "" };
const NEW_EDU: ResumeEdu = { degree: "", school: "", year: "", score: "" };
const NEW_PROJECT: ResumeProject = { name: "", link: "", bullets: "" };

function Text({ label, value, onChange, placeholder, hint, rows }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; rows?: number }) {
  return (
    <Field label={label} hint={hint}>{(id) => rows
      ? <Textarea id={id} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      : <Input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}</Field>
  );
}

/** List editor for experience, education and projects. */
function Items<T extends object>({ title, items, blank, onChange, render }: { title: string; items: T[]; blank: T; onChange: (v: T[]) => void; render: (item: T, set: (p: Partial<T>) => void) => React.ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-xl border p-3">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {items.map((it, i) => (
        <div key={i} className="space-y-2 rounded-lg bg-muted/40 p-3">
          {render(it, (p) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x))))}
          <div className="flex gap-1">
            <Button size="icon-sm" variant="ghost" aria-label={`Move ${title} ${i + 1} up`} disabled={i === 0} onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); }}><ArrowUp aria-hidden="true" /></Button>
            <Button size="icon-sm" variant="ghost" aria-label={`Move ${title} ${i + 1} down`} disabled={i === items.length - 1} onClick={() => { const n = [...items]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; onChange(n); }}><ArrowDown aria-hidden="true" /></Button>
            <Button size="icon-sm" variant="ghost" aria-label={`Remove ${title} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 aria-hidden="true" /></Button>
          </div>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => onChange([...items, { ...blank }])}><Plus aria-hidden="true" /> Add {title.toLowerCase().replace(/s$/, "")}</Button>
    </fieldset>
  );
}

/** Build a one-column, ATS-friendly resume with a live preview, checks, job-description keyword match and print to PDF. */
export default function ResumeBuilder() {
  const mounted = useMounted();
  const [r, setR] = useStoredState<Resume>("resume", EMPTY_RESUME, RESUME_SHAPE);
  const [look, setLook] = useStoredState<{ style: ResumeStyle; accent: string }>("resume-look", { style: "classic", accent: "#1f4e79" });
  const [jd, setJd] = useState("");
  const html = useMemo(() => resumeHtml(r, look.style, look.accent), [r, look]);
  const checks = useMemo(() => resumeChecks(r), [r]);
  const missing = useMemo(() => (jd.trim() ? missingKeywords(r, jd) : []), [r, jd]);
  if (!mounted) return <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>;

  const set = (p: Partial<Resume>) => setR((x) => ({ ...x, ...p }));
  const order = r.order ?? DEFAULT_ORDER;
  const move = (k: ResumeSection, d: -1 | 1) => { const n = [...order]; const i = n.indexOf(k); const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set({ order: n }); };
  const fileName = `${(r.name || "resume").trim().replace(/\s+/g, "-")}-resume`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setR(SAMPLE_RESUME)}><FileText aria-hidden="true" /> Load example</Button>
          <Button size="sm" variant="ghost" onClick={() => { if (confirm("Clear the whole resume?")) setR(EMPTY_RESUME); }}><Trash2 aria-hidden="true" /> Clear</Button>
        </div>
        <fieldset className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">Contact</legend>
          <Text label="Full name" value={r.name} onChange={(v) => set({ name: v })} />
          <Text label="Headline" value={r.title} onChange={(v) => set({ title: v })} placeholder="Data Analyst · B.Tech CSE 2026" />
          <Text label="Email" value={r.email} onChange={(v) => set({ email: v })} />
          <Text label="Phone" value={r.phone} onChange={(v) => set({ phone: v })} />
          <Text label="City" value={r.location} onChange={(v) => set({ location: v })} />
          <Text label="Links (one per line)" value={r.links} onChange={(v) => set({ links: v })} rows={2} placeholder="linkedin.com/in/you" />
        </fieldset>
        <Text label="Summary" value={r.summary} onChange={(v) => set({ summary: v })} rows={3} hint="2–3 lines: who you are, years of experience, your strongest result." />
        <Items title="Experience" items={r.experience} blank={NEW_JOB} onChange={(v) => set({ experience: v })} render={(j, s) => (
          <div className="grid gap-2 sm:grid-cols-2">
            <Text label="Role" value={j.role} onChange={(v) => s({ role: v })} />
            <Text label="Company" value={j.org} onChange={(v) => s({ org: v })} />
            <Text label="Place" value={j.place ?? ""} onChange={(v) => s({ place: v })} />
            <div className="grid grid-cols-2 gap-2"><Text label="From" value={j.start} onChange={(v) => s({ start: v })} placeholder="Jul 2022" /><Text label="To" value={j.end} onChange={(v) => s({ end: v })} placeholder="Present" /></div>
            <div className="sm:col-span-2"><Text label="Achievements (one per line)" value={j.bullets} onChange={(v) => s({ bullets: v })} rows={3} hint="Start with a verb and add a number: “Cut report time by 40%”." /></div>
          </div>
        )} />
        <Items title="Education" items={r.education} blank={NEW_EDU} onChange={(v) => set({ education: v })} render={(e, s) => (
          <div className="grid gap-2 sm:grid-cols-2">
            <Text label="Degree / class" value={e.degree} onChange={(v) => s({ degree: v })} placeholder="B.Tech, CSE / Class XII (CBSE)" />
            <Text label="College / school" value={e.school} onChange={(v) => s({ school: v })} />
            <Text label="Years" value={e.year} onChange={(v) => s({ year: v })} placeholder="2022 – 2026" />
            <Text label="Score" value={e.score ?? ""} onChange={(v) => s({ score: v })} placeholder="CGPA 8.4 / 92%" />
          </div>
        )} />
        <Items title="Projects" items={r.projects} blank={NEW_PROJECT} onChange={(v) => set({ projects: v })} render={(p, s) => (
          <div className="grid gap-2 sm:grid-cols-2">
            <Text label="Project" value={p.name} onChange={(v) => s({ name: v })} />
            <Text label="Link" value={p.link ?? ""} onChange={(v) => s({ link: v })} />
            <div className="sm:col-span-2"><Text label="What you did (one per line)" value={p.bullets} onChange={(v) => s({ bullets: v })} rows={2} /></div>
          </div>
        )} />
        <Text label="Skills" value={r.skills} onChange={(v) => set({ skills: v })} rows={2} placeholder="Python, SQL, Excel, Power BI, Communication" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Certifications (one per line)" value={r.certifications} onChange={(v) => set({ certifications: v })} rows={2} />
          <Text label="Achievements (one per line)" value={r.achievements} onChange={(v) => set({ achievements: v })} rows={2} />
        </div>
        <Text label="Languages" value={r.languages} onChange={(v) => set({ languages: v })} placeholder="English, Hindi" />
      </div>

      <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Style" value={look.style} options={[{ value: "classic", label: "Classic" }, { value: "modern", label: "Modern" }, { value: "compact", label: "Compact" }]} onChange={(v) => setLook({ ...look, style: v })} />
          <label className="flex items-center gap-2 text-sm">Colour <input type="color" value={look.accent} onChange={(e) => setLook({ ...look, accent: e.target.value })} className="h-8 w-10 rounded border" /></label>
          <Segmented label="Section order" value={order.join() === FRESHER_ORDER.join() ? "fresher" : order.join() === DEFAULT_ORDER.join() ? "exp" : "custom"}
            options={[{ value: "exp", label: "Experienced" }, { value: "fresher", label: "Fresher" }, { value: "custom", label: "Custom" }]}
            onChange={(v) => v !== "custom" && set({ order: v === "fresher" ? FRESHER_ORDER : DEFAULT_ORDER })} />
        </div>
        <details className="rounded-lg border p-2 text-sm"><summary className="cursor-pointer">Reorder sections</summary>
          <ol className="mt-2 space-y-1">{order.map((k, i) => (
            <li key={k} className="flex items-center gap-1"><span className="flex-1">{SECTION_TITLES[k]}</span>
              <Button size="icon-sm" variant="ghost" aria-label={`Move ${SECTION_TITLES[k]} up`} disabled={i === 0} onClick={() => move(k, -1)}><ArrowUp aria-hidden="true" /></Button>
              <Button size="icon-sm" variant="ghost" aria-label={`Move ${SECTION_TITLES[k]} down`} disabled={i === order.length - 1} onClick={() => move(k, 1)}><ArrowDown aria-hidden="true" /></Button></li>
          ))}</ol>
        </details>
        <iframe title="Resume preview" sandbox="" srcDoc={html} className="h-[42rem] w-full rounded-xl border bg-white" />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => printHtml(html)}><Printer aria-hidden="true" /> Print / Save as PDF</Button>
          <Button variant="outline" onClick={() => downloadText(`${fileName}.html`, html, "text/html;charset=utf-8")}><Download aria-hidden="true" /> HTML</Button>
          <Button variant="outline" onClick={() => downloadText(`${fileName}.json`, JSON.stringify(r, null, 2), "application/json")}><Download aria-hidden="true" /> Backup (JSON)</Button>
          <label className="inline-flex cursor-pointer items-center rounded-lg border px-3 text-sm hover:bg-muted">Restore
            <input type="file" accept=".json,application/json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setR(keepGood(JSON.parse(await f.text()), RESUME_SHAPE, EMPTY_RESUME)); } catch { alert("That file is not a resume backup."); } }} />
          </label>
          <CopyButton text={resumeText(r)} label="Copy as text" />
        </div>
        <section aria-labelledby="checks" className="rounded-lg border p-3 text-sm">
          <h2 id="checks" className="mb-1 font-semibold">Checks</h2>
          {checks.length ? <ul className="list-disc space-y-1 pl-5">{checks.map((c) => <li key={c}>{c}</li>)}</ul> : <p className="text-success">Looks good: contact details, action verbs and numbers are in place.</p>}
        </section>
        <Field label="Job description (optional)" hint="Paste the job post to see important words your resume doesn't mention yet. Add only the ones that are true for you.">{(id) => (
          <Textarea id={id} rows={4} value={jd} onChange={(e) => setJd(e.target.value)} />
        )}</Field>
        {jd.trim() && <p className="text-sm">{missing.length ? <>Missing: {missing.map((k) => <span key={k} className="mr-1 inline-block rounded bg-muted px-2 py-0.5">{k}</span>)}</> : "Your resume already mentions the main words of this job post."}</p>}
        <p className="text-xs text-muted-foreground">Your resume is saved in this browser only. Printing uses your browser’s “Save as PDF”, so text stays selectable for ATS systems.</p>
      </div>
    </div>
  );
}
