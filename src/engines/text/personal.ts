/**
 * Batch N2 engines (pure, no DOM): UPSC answer-writing practice, resume builder, cover letter builder and period
 * tracker. Everything runs in the browser; the UIs keep drafts and history in localStorage only.
 */

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));

/* ───────────────────────── Answer writing (UPSC mains style) ───────────────────────── */

export interface PracticeQuestion { paper: string; marks: 10 | 15 | 20 | 125; text: string }

/** Word limit and suggested minutes by marks, following the usual UPSC mains pattern. */
export const MARK_RULES: Record<number, { words: number; minutes: number }> = {
  10: { words: 150, minutes: 7 },
  15: { words: 250, minutes: 11 },
  20: { words: 250, minutes: 12 },
  125: { words: 1100, minutes: 90 },
};

/** Original practice questions in the style of mains papers (not copied from any past paper). */
export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  { paper: "GS1", marks: 10, text: "How did the Bhakti movement change social attitudes in medieval India? Discuss with examples." },
  { paper: "GS1", marks: 15, text: "Urban flooding has become a yearly event in Indian cities. Examine its causes and suggest measures." },
  { paper: "GS1", marks: 10, text: "Explain how the monsoon trough influences rainfall over the Indo-Gangetic plain." },
  { paper: "GS1", marks: 15, text: "Critically analyse the role of women in the Indian freedom struggle beyond the well-known leaders." },
  { paper: "GS1", marks: 10, text: "What are the social effects of rapid internal migration on source villages?" },
  { paper: "GS1", marks: 15, text: "Discuss the factors behind the location of the iron and steel industry in India, with changes after 1991." },
  { paper: "GS2", marks: 10, text: "Examine the role of the Finance Commission in strengthening cooperative federalism." },
  { paper: "GS2", marks: 15, text: "Critically evaluate the working of anti-defection law in India and suggest reforms." },
  { paper: "GS2", marks: 10, text: "How can local bodies be made financially self-reliant? Suggest measures." },
  { paper: "GS2", marks: 15, text: "Discuss the importance of the Indian Ocean region in India's foreign policy." },
  { paper: "GS2", marks: 10, text: "What are the challenges in delivering welfare schemes through Direct Benefit Transfer?" },
  { paper: "GS2", marks: 15, text: "“Judicial activism is both a strength and a risk for democracy.” Comment." },
  { paper: "GS3", marks: 10, text: "Explain the reasons for low female labour force participation in India." },
  { paper: "GS3", marks: 15, text: "Discuss how food processing can double farmers' income. What are the constraints?" },
  { paper: "GS3", marks: 10, text: "What is green hydrogen? Discuss its potential for India's energy transition." },
  { paper: "GS3", marks: 15, text: "Examine the security challenges posed by drones along India's borders and the response needed." },
  { paper: "GS3", marks: 10, text: "How does inflation targeting by the RBI work? Mention its limits." },
  { paper: "GS3", marks: 15, text: "Critically analyse the role of disaster risk reduction in climate adaptation for coastal states." },
  { paper: "GS4", marks: 10, text: "What do you understand by “conflict of interest”? How should a civil servant handle it?" },
  { paper: "GS4", marks: 10, text: "Differentiate between attitude and aptitude with examples from public service." },
  { paper: "GS4", marks: 15, text: "Is emotional intelligence more important than intelligence for administrators? Discuss." },
  { paper: "GS4", marks: 10, text: "Explain the relevance of compassion towards the weaker sections in governance." },
  { paper: "GS4", marks: 20, text: "As a district officer you find that a popular local leader is using relief material for his campaign. What will you do and why?" },
  { paper: "Essay", marks: 125, text: "Technology is a good servant but a bad master." },
  { paper: "Essay", marks: 125, text: "The quality of a nation is the quality of its villages." },
  { paper: "Essay", marks: 125, text: "Silence is sometimes the strongest argument." },
];

/** What each directive word asks for. */
export const DIRECTIVES: [RegExp, string, string][] = [
  [/critically (analy[sz]e|evaluate|examine)/i, "Critically analyse", "Give both sides (merits and limits), weigh them, and end with a balanced judgement."],
  [/\bexamine\b/i, "Examine", "Probe the topic in depth: causes, effects and implications, with facts and examples."],
  [/\bdiscuss\b/i, "Discuss", "Cover the main aspects and arguments for and against; you may give your view."],
  [/\banaly[sz]e\b/i, "Analyse", "Break the issue into parts and explain how they relate."],
  [/\bevaluate\b/i, "Evaluate", "Judge the worth or impact, with evidence for your verdict."],
  [/\bcomment\b/i, "Comment", "Give your opinion on the statement, backed by reasons and examples."],
  [/\bexplain\b/i, "Explain", "Make it clear how or why: concepts, mechanism and an example."],
  [/\belucidate\b/i, "Elucidate", "Explain clearly with examples, removing ambiguity."],
  [/\bdifferentiate|distinguish\b/i, "Differentiate", "Point out the differences clearly, ideally in a short table or paired points."],
  [/what will you do|what would you do|course of action/i, "Case study", "List the stakeholders and the ethical issues, compare options, then give your action with reasons."],
  [/suggest|measures|way forward/i, "Suggest", "Give specific, practical measures; a clear way forward."],
];

export function directiveHint(question: string): { word: string; hint: string } | null {
  for (const [re, word, hint] of DIRECTIVES) if (re.test(question)) return { word, hint };
  return null;
}

const STOP = new Set("a an and are as at be been both but by can do does for from has have how in into is it its of on or should that the their them there these this to was were what when which who why will with you your yourself india indian discuss examine explain critically analyse analyze evaluate comment suggest measures also".split(" "));

/** Key content words of a question (lower-case, de-duplicated). */
export function keywords(question: string): string[] {
  const out: string[] = [];
  for (const w of question.toLowerCase().match(/[\p{L}][\p{L}\p{N}-]+/gu) ?? []) {
    if (w.length < 4 || STOP.has(w) || out.includes(w)) continue;
    out.push(w);
  }
  return out;
}

export interface AnswerStats {
  words: number; characters: number; paragraphs: number; sentences: number; avgSentence: number;
  limit: number; percent: number; status: "short" | "good" | "long";
  covered: string[]; missing: string[]; tips: string[];
}

/** Live analysis of a practice answer against its word limit (±10% counts as within the limit). */
export function answerStats(answer: string, limit: number, question = ""): AnswerStats {
  const w = words(answer);
  const paragraphs = answer.split(/\n\s*\n|\n(?=\s*[-•*\d]+[.)]?\s)/).map((p) => p.trim()).filter(Boolean).length;
  const sentences = (answer.match(/[^.!?।]+[.!?।]+/g) ?? []).length || (w.length ? 1 : 0);
  const percent = limit > 0 ? Math.round((w.length / limit) * 100) : 0;
  const status = percent < 80 ? "short" : percent > 110 ? "long" : "good";
  const lower = answer.toLowerCase();
  const keys = keywords(question);
  // A keyword counts as covered if a word starts with its first five letters (catches plural and verb forms).
  const covered = keys.filter((k) => new RegExp(`(^|[^\\p{L}])${k.slice(0, 5)}`, "u").test(lower));
  const missing = keys.filter((k) => !covered.includes(k));
  const avgSentence = sentences ? Math.round((w.length / sentences) * 10) / 10 : 0;
  const tips: string[] = [];
  if (w.length) {
    if (paragraphs < 3) tips.push("Use at least three parts: a short introduction, a body in points or paragraphs, and a conclusion.");
    if (avgSentence > 28) tips.push("Sentences are long. Examiners skim, so keep most under 25 words.");
    if (status === "long") tips.push("Over the limit: cut repetition and adjectives first; marks are not given for extra length.");
    if (status === "short" && percent < 60) tips.push("Too short to cover the demand; add examples, data or a second dimension.");
    if (!/\d/.test(answer)) tips.push("Add a fact, figure, report, article or case to support your points.");
    if (!/(conclu|way forward|thus|hence|therefore|in sum)/i.test(answer)) tips.push("End with a clear conclusion or way forward.");
    if (missing.length && keys.length && missing.length / keys.length > 0.5) tips.push(`Address the question's key terms: ${missing.slice(0, 5).join(", ")}.`);
  }
  return { words: w.length, characters: answer.length, paragraphs, sentences, avgSentence, limit, percent, status, covered, missing, tips };
}

export interface AnswerRecord { id: string; date: string; paper: string; question: string; answer: string; words: number; limit: number; seconds: number; allowed: number; selfScore?: number }

/** Summary of saved practice: count, average words vs limit, on-time share, streak of distinct days. */
export function practiceSummary(records: AnswerRecord[], today = new Date()): { total: number; onTime: number; withinLimit: number; streak: number; avgScore: number | null } {
  if (!records.length) return { total: 0, onTime: 0, withinLimit: 0, streak: 0, avgScore: null };
  const onTime = records.filter((r) => r.seconds <= r.allowed).length;
  const withinLimit = records.filter((r) => r.words >= r.limit * 0.8 && r.words <= r.limit * 1.1).length;
  const days = new Set(records.map((r) => r.date.slice(0, 10)));
  let streak = 0;
  const d = new Date(today);
  const key = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  if (!days.has(key(d))) d.setDate(d.getDate() - 1);
  while (days.has(key(d))) { streak++; d.setDate(d.getDate() - 1); }
  const scored = records.filter((r) => typeof r.selfScore === "number");
  const avgScore = scored.length ? Math.round((scored.reduce((s, r) => s + (r.selfScore ?? 0), 0) / scored.length) * 10) / 10 : null;
  return { total: records.length, onTime, withinLimit, streak, avgScore };
}

/* ───────────────────────── Resume ───────────────────────── */

export interface ResumeJob { role: string; org: string; place?: string; start: string; end: string; bullets: string }
export interface ResumeEdu { degree: string; school: string; year: string; score?: string }
export interface ResumeProject { name: string; link?: string; bullets: string }
export interface Resume {
  name: string; title: string; email: string; phone: string; location: string; links: string; summary: string;
  experience: ResumeJob[]; education: ResumeEdu[]; projects: ResumeProject[];
  skills: string; certifications: string; achievements: string; languages: string;
  /** Section order; unknown or missing keys fall back to the default order. */
  order?: ResumeSection[];
}
export type ResumeSection = "summary" | "experience" | "projects" | "education" | "skills" | "certifications" | "achievements" | "languages";
export const SECTION_TITLES: Record<ResumeSection, string> = {
  summary: "Summary", experience: "Experience", projects: "Projects", education: "Education", skills: "Skills",
  certifications: "Certifications", achievements: "Achievements", languages: "Languages",
};
export const DEFAULT_ORDER: ResumeSection[] = ["summary", "experience", "projects", "education", "skills", "certifications", "achievements", "languages"];
/** Freshers usually lead with education and projects. */
export const FRESHER_ORDER: ResumeSection[] = ["summary", "education", "projects", "skills", "experience", "achievements", "certifications", "languages"];

export const EMPTY_RESUME: Resume = {
  name: "", title: "", email: "", phone: "", location: "", links: "", summary: "",
  experience: [], education: [], projects: [], skills: "", certifications: "", achievements: "", languages: "",
};

export const SAMPLE_RESUME: Resume = {
  name: "Ananya Rao", title: "Software Engineer", email: "ananya.rao@example.com", phone: "+91 98765 43210", location: "Bengaluru, India",
  links: "linkedin.com/in/ananya-example\ngithub.com/ananya-example",
  summary: "Backend engineer with 3 years of experience building payment APIs in Java and Go. Cut checkout latency by 40% and led a team of 3.",
  experience: [
    { role: "Software Engineer", org: "Example Payments Pvt Ltd", place: "Bengaluru", start: "Jul 2022", end: "Present", bullets: "Built a refund service handling 2 lakh requests a day with 99.95% uptime\nReduced p95 checkout latency from 800 ms to 480 ms by adding Redis caching\nMentored 2 interns; both joined full time" },
    { role: "Software Engineering Intern", org: "Sample Labs", place: "Remote", start: "Jan 2022", end: "Jun 2022", bullets: "Wrote integration tests that raised coverage from 52% to 81%" },
  ],
  education: [{ degree: "B.Tech, Computer Science", school: "Example Institute of Technology", year: "2018 – 2022", score: "CGPA 8.6/10" }],
  projects: [{ name: "Expense splitter app", link: "github.com/ananya-example/split", bullets: "React + Node app used by 300 students in my hostel" }],
  skills: "Java, Go, Python, SQL, PostgreSQL, Redis, Docker, Kubernetes, AWS, Git",
  certifications: "AWS Certified Developer – Associate (2023)", achievements: "Winner, college hackathon 2021 (120 teams)", languages: "English, Hindi, Kannada",
};

const lines = (s: string) => s.split("\n").map((l) => l.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);

const WEAK = /^(responsible for|worked on|helped|assisted|involved in|tasked with|duties included|handled)\b/i;

/** Plain-language checks recruiters and ATS parsers care about. */
export function resumeChecks(r: Resume): string[] {
  const out: string[] = [];
  if (!r.name.trim()) out.push("Add your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) out.push("Add a valid email address.");
  if (!r.phone.trim()) out.push("Add a phone number.");
  const sw = words(r.summary).length;
  if (sw > 70) out.push(`Summary is ${sw} words; keep it to 2–3 lines (under 60 words).`);
  const bullets = [...r.experience.flatMap((j) => lines(j.bullets)), ...r.projects.flatMap((p) => lines(p.bullets))];
  const weak = bullets.filter((b) => WEAK.test(b));
  if (weak.length) out.push(`${weak.length} bullet${weak.length > 1 ? "s start" : " starts"} with a weak phrase like “responsible for”; start with an action verb (built, led, cut, grew).`);
  const noNumber = bullets.filter((b) => !/\d/.test(b)).length;
  if (bullets.length >= 3 && noNumber / bullets.length > 0.6) out.push("Most bullets have no numbers; add results (%, ₹, time saved, users, rank).");
  const longB = bullets.filter((b) => words(b).length > 30).length;
  if (longB) out.push(`${longB} bullet${longB > 1 ? "s are" : " is"} over 30 words; split or trim them.`);
  if (!r.skills.trim()) out.push("Add a skills line; ATS systems match job keywords against it.");
  const total = words([r.summary, ...bullets, r.skills, r.achievements, r.certifications].join(" ")).length;
  if (total > 700) out.push(`About ${total} words: likely over 2 pages. One page suits under 5 years of experience.`);
  if (/\b(photo|date of birth|dob|marital|religion|father'?s name)\b/i.test(JSON.stringify(r))) out.push("Personal details like date of birth, marital status or religion are usually not needed (and some firms must ignore them).");
  return out;
}

/** Keywords from a job description that the resume does not mention (simple bag-of-words match). */
export function missingKeywords(r: Resume, jobDescription: string, max = 20): string[] {
  const body = JSON.stringify(r).toLowerCase();
  const seen: string[] = [];
  for (const raw of jobDescription.match(/[A-Za-z][A-Za-z0-9+#.]*/g) ?? []) {
    const w = raw.replace(/\.$/, "");
    const k = w.toLowerCase();
    if (k.length < 3 || STOP.has(k) || JD_STOP.has(k) || seen.includes(k)) continue;
    seen.push(k);
  }
  const counts = new Map<string, number>();
  const jd = jobDescription.toLowerCase();
  for (const k of seen) counts.set(k, jd.split(k).length - 1);
  return seen.filter((k) => !body.includes(k)).sort((a, b) => counts.get(b)! - counts.get(a)!).slice(0, max);
}
const JD_STOP = new Set("about across ability able experience team work working years year strong good great excellent knowledge skills skill required requirements preferred must plus role candidate candidates looking join company including within using ensure etc job responsibilities other well least more such like will would our we they who based level new any all must-have nice".split(" "));

export type ResumeStyle = "classic" | "modern" | "compact";

/** One-column, ATS-friendly resume as a printable A4 HTML page. */
export function resumeHtml(r: Resume, style: ResumeStyle = "classic", accent = "#1f4e79"): string {
  const color = /^#[0-9a-f]{3,8}$/i.test(accent) ? accent : "#1f4e79";
  const order = [...(r.order ?? DEFAULT_ORDER).filter((k) => k in SECTION_TITLES), ...DEFAULT_ORDER.filter((k) => !(r.order ?? DEFAULT_ORDER).includes(k))];
  const ul = (s: string) => { const l = lines(s); return l.length ? `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""; };
  const sec = (key: ResumeSection, body: string) => (body ? `<section><h2>${SECTION_TITLES[key]}</h2>${body}</section>` : "");
  const body: Record<ResumeSection, string> = {
    summary: r.summary.trim() ? `<p>${esc(r.summary.trim())}</p>` : "",
    experience: r.experience.filter((j) => j.role || j.org).map((j) => `<div class="item"><div class="row"><strong>${esc(j.role)}</strong><span>${esc([j.start, j.end].filter(Boolean).join(" – "))}</span></div><div class="row sub"><span>${esc(j.org)}</span><span>${esc(j.place)}</span></div>${ul(j.bullets)}</div>`).join(""),
    projects: r.projects.filter((p) => p.name).map((p) => `<div class="item"><div class="row"><strong>${esc(p.name)}</strong><span>${esc(p.link)}</span></div>${ul(p.bullets)}</div>`).join(""),
    education: r.education.filter((e) => e.degree || e.school).map((e) => `<div class="item"><div class="row"><strong>${esc(e.degree)}</strong><span>${esc(e.year)}</span></div><div class="row sub"><span>${esc(e.school)}</span><span>${esc(e.score)}</span></div></div>`).join(""),
    skills: r.skills.trim() ? `<p>${esc(r.skills.trim())}</p>` : "",
    certifications: ul(r.certifications),
    achievements: ul(r.achievements),
    languages: r.languages.trim() ? `<p>${esc(r.languages.trim())}</p>` : "",
  };
  const contact = [r.email, r.phone, r.location, ...lines(r.links)].filter((x) => x?.trim()).map((x) => `<span>${esc(x.trim())}</span>`).join("");
  const size = style === "compact" ? 10.5 : 11.5;
  const heading = style === "modern"
    ? `h2{font-size:11pt;color:#fff;background:${color};padding:2px 8px;border-radius:3px;margin:12px 0 6px;letter-spacing:.06em;text-transform:uppercase}`
    : `h2{font-size:11pt;color:${color};border-bottom:1.5px solid ${color};padding-bottom:2px;margin:${style === "compact" ? 8 : 12}px 0 5px;letter-spacing:.06em;text-transform:uppercase}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(r.name || "Resume")} – Resume</title><style>
@page{size:A4;margin:${style === "compact" ? 10 : 14}mm}*{box-sizing:border-box}body{margin:0;color:#111;font:${size}pt/1.4 Calibri,"Segoe UI",Roboto,"Noto Sans",Arial,sans-serif}
.cv{max-width:186mm;margin:0 auto}header{text-align:${style === "modern" ? "left" : "center"};margin-bottom:6px}h1{margin:0;font-size:${style === "compact" ? 18 : 22}pt;color:${style === "classic" ? "#111" : color}}
.title{font-size:12pt;color:#444;margin-top:2px}.contact{margin-top:4px;color:#333;font-size:${size - 1}pt}.contact span+span:before{content:" · ";color:#999}
${heading}p{margin:0 0 4px}.item{margin-bottom:${style === "compact" ? 4 : 7}px;break-inside:avoid}.row{display:flex;justify-content:space-between;gap:10px}.row span{color:#444;white-space:nowrap}
.sub{color:#444;font-style:italic}ul{margin:3px 0 0;padding-left:18px}li{margin:1px 0}section{break-inside:auto}
</style></head><body><div class="cv"><header><h1>${esc(r.name || "Your Name")}</h1>${r.title ? `<div class="title">${esc(r.title)}</div>` : ""}<div class="contact">${contact}</div></header>
${order.map((k) => sec(k, body[k])).join("\n")}</div></body></html>`;
}

/** Plain-text version for pasting into job portals' "paste resume" boxes. */
export function resumeText(r: Resume): string {
  const order = r.order ?? DEFAULT_ORDER;
  const out = [r.name, r.title, [r.email, r.phone, r.location, ...lines(r.links)].filter(Boolean).join(" | ")].filter(Boolean);
  const add = (title: string, body: string[]) => { if (body.length) out.push("", title.toUpperCase(), ...body); };
  for (const k of order) {
    if (k === "summary" && r.summary.trim()) add("Summary", [r.summary.trim()]);
    if (k === "experience") add("Experience", r.experience.filter((j) => j.role || j.org).flatMap((j) => [`${j.role}, ${j.org}${j.place ? `, ${j.place}` : ""} (${[j.start, j.end].filter(Boolean).join(" – ")})`, ...lines(j.bullets).map((b) => `- ${b}`)]));
    if (k === "projects") add("Projects", r.projects.filter((p) => p.name).flatMap((p) => [`${p.name}${p.link ? ` (${p.link})` : ""}`, ...lines(p.bullets).map((b) => `- ${b}`)]));
    if (k === "education") add("Education", r.education.filter((e) => e.degree || e.school).map((e) => [e.degree, e.school, e.year, e.score].filter(Boolean).join(", ")));
    if (k === "skills" && r.skills.trim()) add("Skills", [r.skills.trim()]);
    if (k === "certifications") add("Certifications", lines(r.certifications).map((b) => `- ${b}`));
    if (k === "achievements") add("Achievements", lines(r.achievements).map((b) => `- ${b}`));
    if (k === "languages" && r.languages.trim()) add("Languages", [r.languages.trim()]);
  }
  return out.join("\n");
}

/* ───────────────────────── Cover letter ───────────────────────── */

export interface CoverInput {
  name: string; email: string; phone: string; city: string;
  manager: string; company: string; companyCity: string; role: string; source: string;
  stage: "fresher" | "experienced" | "switch"; years: string; currentRole: string;
  skills: string; achievements: string; whyCompany: string; tone: "formal" | "warm" | "concise";
  date: string;
}
export const EMPTY_COVER: CoverInput = {
  name: "", email: "", phone: "", city: "", manager: "", company: "", companyCity: "", role: "", source: "",
  stage: "experienced", years: "", currentRole: "", skills: "", achievements: "", whyCompany: "", tone: "formal", date: "",
};

const list = (items: string[]) => items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** Builds the letter body (salutation to sign-off) from the inputs. */
export function coverLetter(c: CoverInput): string {
  const role = c.role.trim();
  const company = c.company.trim() || "your company";
  const skills = c.skills.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 4);
  const wins = lines(c.achievements).slice(0, 3).map((w) => w.replace(/[.;]$/, ""));
  const greeting = c.manager.trim() ? `Dear ${c.manager.trim()},` : "Dear Hiring Manager,";
  const source = c.source.trim() ? ` advertised on ${c.source.trim()}` : "";
  const opening = {
    formal: `I am writing to apply for ${role ? `the position of ${role}` : "this position"}${source} at ${company}.`,
    warm: `I was excited to see ${role ? `the ${role}` : "this"} opening${source} at ${company}, and I would love to be considered.`,
    concise: `I'd like to apply for ${role ? `the ${role}` : "this"} role${source} at ${company}.`,
  }[c.tone];
  const intro = c.stage === "fresher"
    ? `As a recent graduate${c.currentRole.trim() ? ` (${c.currentRole.trim()})` : ""}${skills.length ? ` with hands-on work in ${list(skills)}` : ""}, I am keen to start my career with a team that values learning and ownership.`
    : c.stage === "switch"
      ? `After ${c.years.trim() || "several"} years as ${c.currentRole.trim() || "a professional in another field"}, I am moving into this field and bring transferable strengths${skills.length ? ` in ${list(skills)}` : ""}.`
      : `I have ${c.years.trim() || "several"} years of experience${c.currentRole.trim() ? ` as ${c.currentRole.trim()}` : ""}${skills.length ? `, with strong skills in ${list(skills)}` : ""}.`;
  const winPara = wins.length
    ? `${c.tone === "concise" ? "Highlights:" : "A few results I am proud of:"}\n${wins.map((w) => `• ${w}`).join("\n")}`
    : "";
  const why = c.whyCompany.trim()
    ? `${c.tone === "warm" ? "What draws me to" : "I am particularly interested in"} ${company} ${c.tone === "warm" ? "is" : "because of"} ${c.whyCompany.trim().replace(/^(is|because( of)?)\s+/i, "").replace(/[.]$/, "")}. I believe I can contribute from the first month.`
    : `I would welcome the chance to bring this experience to ${company}.`;
  const close = {
    formal: "Thank you for considering my application. I have attached my resume and would be glad to discuss how I can contribute to your team.",
    warm: "Thank you so much for your time. I'd be delighted to talk about how I can help your team, and my resume is attached.",
    concise: "My resume is attached. I'd be glad to talk at your convenience.",
  }[c.tone];
  const sign = c.tone === "warm" ? "Warm regards," : c.tone === "concise" ? "Best regards," : "Yours sincerely,";
  return [greeting, "", `${opening} ${intro}`, ...(winPara ? ["", winPara] : []), "", why, "", close, "", sign, c.name.trim() || "Your Name"].join("\n");
}

/** Full printable letter (sender block, date, recipient, body) as A4 HTML. */
export function coverLetterHtml(c: CoverInput, body = coverLetter(c)): string {
  const date = c.date ? new Date(`${c.date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  const sender = [c.name, c.city, c.email, c.phone].filter((x) => x.trim()).map(esc).join("<br>");
  const to = [c.manager, c.company, c.companyCity].filter((x) => x.trim()).map(esc).join("<br>");
  const paras = body.split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cover letter – ${esc(c.role || "application")}</title><style>
@page{size:A4;margin:22mm}body{margin:0;font:11.5pt/1.55 Georgia,"Times New Roman",serif;color:#111}.l{max-width:170mm;margin:0 auto}
.from{text-align:right;margin-bottom:16px}.date{margin-bottom:16px}.to{margin-bottom:18px}p{margin:0 0 12px}
</style></head><body><div class="l"><div class="from">${sender}</div>${date ? `<div class="date">${esc(date)}</div>` : ""}${to ? `<div class="to">${to}</div>` : ""}${c.role ? `<p><strong>Subject: Application for ${esc(c.role)}</strong></p>` : ""}${paras}</div></body></html>`;
}

/* ───────────────────────── Period tracker ───────────────────────── */

export interface PeriodEntry { start: string; end?: string; flow?: "light" | "medium" | "heavy"; symptoms?: string[]; note?: string }

const DAY = 86_400_000;
const toUtc = (d: string) => { const [y, m, dd] = d.split("-").map(Number); return Date.UTC(y, m - 1, dd); };
export const addDays = (d: string, n: number) => new Date(toUtc(d) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY);
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toUtc(s));

export interface CycleStats {
  count: number; cycles: number[]; average: number | null; shortest: number | null; longest: number | null;
  variation: number | null; regular: boolean | null; periodLength: number | null;
  lastStart: string | null; cycleDay: number | null; late: number;
  next: { start: string; ovulation: string; fertileFrom: string; fertileTo: string }[];
  notes: string[];
}

/**
 * Cycle statistics from logged period start dates. Cycles outside 15–60 days (a missed log, most likely) are left out
 * of the average. With no usable cycles, `fallback` (default 28) is used for predictions. Ovulation is estimated as
 * 14 days before the next period, which fits regular cycles only.
 */
export function cycleStats(entries: PeriodEntry[], today: string, fallback = 28, recent = 6): CycleStats {
  const sorted = [...new Map(entries.filter((e) => isDate(e.start)).map((e) => [e.start, e])).values()].sort((a, b) => a.start.localeCompare(b.start));
  const all = sorted.slice(1).map((e, i) => daysBetween(sorted[i].start, e.start));
  const cycles = all.filter((c) => c >= 15 && c <= 60).slice(-recent);
  const avg = cycles.length ? Math.round(cycles.reduce((s, c) => s + c, 0) / cycles.length) : null;
  const lens = sorted.filter((e) => isDate(e.end) && daysBetween(e.start, e.end!) >= 0 && daysBetween(e.start, e.end!) < 15).map((e) => daysBetween(e.start, e.end!) + 1);
  const periodLength = lens.length ? Math.round(lens.slice(-recent).reduce((s, l) => s + l, 0) / lens.slice(-recent).length) : null;
  const shortest = cycles.length ? Math.min(...cycles) : null;
  const longest = cycles.length ? Math.max(...cycles) : null;
  const variation = cycles.length >= 2 ? longest! - shortest! : null;
  const last = sorted.at(-1)?.start ?? null;
  const len = avg ?? fallback;
  const next: CycleStats["next"] = [];
  let cycleDay: number | null = null, late = 0;
  if (last) {
    cycleDay = daysBetween(last, today) + 1;
    let start = addDays(last, len);
    // If the predicted date has passed without a new log, the period is late; keep the next prediction at today.
    if (daysBetween(start, today) > 0) late = daysBetween(start, today);
    for (let i = 0; i < 3; i++) {
      const ov = addDays(start, -14);
      next.push({ start, ovulation: ov, fertileFrom: addDays(ov, -5), fertileTo: addDays(ov, 1) });
      start = addDays(start, len);
    }
  }
  const notes: string[] = [];
  if (cycles.length < 3) notes.push("Log at least 3 periods for a reliable average; until then predictions use " + (avg ? "the cycles so far." : `${fallback} days.`));
  if (all.length > cycles.length && all.some((c) => c < 15 || c > 60)) notes.push("Some gaps were under 15 or over 60 days and were left out of the average (a missed or doubled log?).");
  if (avg != null && (avg < 21 || avg > 35)) notes.push("Your average cycle is outside the usual 21–35 days. It's worth mentioning to a doctor.");
  if (variation != null && variation > 9) notes.push("Your cycle length varies by more than 9 days, which counts as irregular; predictions will be less exact.");
  if (late > 7) notes.push(`Your period is ${late} days later than predicted. Stress, illness, travel or pregnancy can cause this; take a test or see a doctor if unsure.`);
  if (periodLength != null && periodLength > 7) notes.push("Periods lasting more than 7 days are worth discussing with a doctor.");
  return { count: sorted.length, cycles, average: avg, shortest, longest, variation, regular: variation == null ? null : variation <= 9, periodLength, lastStart: last, cycleDay, late, next, notes };
}

/** Which phase a calendar day falls in, for colouring a month view. */
export function dayPhase(day: string, entries: PeriodEntry[], stats: CycleStats): "period" | "predicted" | "fertile" | "ovulation" | null {
  const pl = stats.periodLength ?? 5;
  for (const e of entries) {
    if (!isDate(e.start)) continue;
    const end = isDate(e.end) ? e.end : addDays(e.start, pl - 1);
    if (day >= e.start && day <= end) return "period";
  }
  for (const n of stats.next) {
    if (day === n.ovulation) return "ovulation";
    if (day >= n.fertileFrom && day <= n.fertileTo) return "fertile";
    if (day >= n.start && day <= addDays(n.start, pl - 1)) return "predicted";
  }
  return null;
}

export function periodCsv(entries: PeriodEntry[]): string {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  return ["Start,End,Length (days),Flow,Symptoms,Note", ...[...entries].sort((a, b) => a.start.localeCompare(b.start)).map((e) =>
    [e.start, e.end ?? "", e.end ? daysBetween(e.start, e.end) + 1 : "", e.flow ?? "", q((e.symptoms ?? []).join("; ")), q(e.note ?? "")].join(","))].join("\n");
}

/** Validates an imported JSON backup; returns only well-formed entries. */
export function parsePeriodBackup(json: string): PeriodEntry[] {
  let data: unknown;
  try { data = JSON.parse(json); } catch { throw new Error("This file is not a period tracker backup."); }
  const arr = Array.isArray(data) ? data : (data as { entries?: unknown })?.entries;
  if (!Array.isArray(arr)) throw new Error("This file is not a period tracker backup.");
  return arr.filter((e): e is PeriodEntry => !!e && isDate((e as PeriodEntry).start)).map((e) => ({
    start: e.start, end: isDate(e.end) ? e.end : undefined,
    flow: ["light", "medium", "heavy"].includes(e.flow as string) ? e.flow : undefined,
    symptoms: Array.isArray(e.symptoms) ? e.symptoms.filter((s) => typeof s === "string").slice(0, 20) : undefined,
    note: typeof e.note === "string" ? e.note.slice(0, 500) : undefined,
  }));
}
