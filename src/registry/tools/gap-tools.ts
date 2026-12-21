import { defineTool } from "../define";
import type { ToolInput } from "../schema";

/**
 * Batch N1 (2026-12-21): competitor-gap tools (developer, security, text, study, CSS design, money).
 * Text configs in src/tool-ui/configs/text-10.ts, calculators in src/tool-ui/configs/gap-calcs.ts.
 */
const ADDED = "2026-12-21";
type Base = { id: string; slug: string; name: string; icon: string; popularity: number; summary: string; tags: string[]; aliases: string[]; faq: [string, string][]; related: string[]; howTo?: string[] };
const cat = (id: string) => id.split(".")[0] as ToolInput["category"];
export const textTool = (t: Base & { generator?: boolean }): ToolInput =>
  defineTool({
    id: t.id, slug: t.slug, name: t.name, category: cat(t.id), template: t.generator ? "generator" : "text-transform", icon: t.icon, popularity: t.popularity,
    summary: t.summary, tags: t.tags, aliases: t.aliases, verbs: [], presets: [], faq: t.faq, related: t.related, addedAt: ADDED, howTo: t.howTo,
    input: t.generator ? { kind: "form" } : { kind: "text" }, output: { kind: "text" },
  });
export const calcTool = (t: Base): ToolInput =>
  defineTool({ id: t.id, slug: t.slug, name: t.name, category: cat(t.id), template: "calculator", icon: t.icon, popularity: t.popularity, summary: t.summary, tags: t.tags, aliases: t.aliases, faq: t.faq, related: t.related, addedAt: ADDED, howTo: t.howTo });
const text = textTool;
const calc = calcTool;

export const gapTools: ToolInput[] = [
  text({
    id: "developer.query-string-parser", slug: "query-string-parser", name: "URL Query String Parser & Builder", icon: "Link2", popularity: 44,
    summary: "Split a URL's query string into decoded parameters, edit or remove them, and rebuild the URL correctly encoded.",
    tags: ["query string", "url parameters", "querystring", "url decode", "search params"], aliases: ["url parameter parser", "query string builder", "parse url params", "urlsearchparams online", "edit url parameters"],
    faq: [["Why do + signs become spaces?", "In query strings, + means a space (form encoding). The tool decodes it and encodes spaces again as %20 when it rebuilds the URL."], ["Can I remove tracking parameters?", "Yes. Turn on “Remove tracking” to drop utm_*, fbclid, gclid and similar."]],
    related: ["developer.url-encode", "web-seo.url-cleaner", "web-seo.utm-builder"],
  }),
  text({
    id: "developer.request-snippet-generator", slug: "curl-command-generator", name: "curl, fetch & axios Request Generator", icon: "Code2", popularity: 46, generator: true,
    summary: "Fill in a method, URL, headers and body to get ready-to-run curl, fetch, axios, Python requests and HTTPie code.",
    tags: ["curl", "fetch", "axios", "http request", "api", "httpie"], aliases: ["curl generator", "curl builder", "fetch code generator", "axios request builder", "python requests generator", "api request generator"],
    faq: [["Is my token sent anywhere?", "No. The request is only written out as code in your browser; nothing is called."], ["Can I convert an existing curl command?", "Use the curl to fetch converter for that direction."]],
    related: ["developer.curl-converter", "developer.http-headers-reference", "developer.http-status-codes"],
  }),
  text({
    id: "developer.conventional-commit", slug: "conventional-commit-generator", name: "Conventional Commit Message Builder", icon: "GitCommitHorizontal", popularity: 40, generator: true,
    summary: "Write a clean Conventional Commits message (feat, fix, scope, breaking change, closes #) and see the version bump.",
    tags: ["git commit", "conventional commits", "commit message", "semantic release", "changelog"], aliases: ["commit message generator", "git commit message builder", "conventional commits format", "how to write a commit message"],
    faq: [["What does “!” mean after the type?", "It marks a breaking change, which bumps the major version in semantic-release and similar tools."], ["Why lower-case and no full stop?", "That's the common convention for commit headers, and it keeps changelogs consistent."]],
    related: ["developer.git-branch-name", "developer.git-cheat-sheet", "developer.semver-checker"],
  }),
  text({
    id: "developer.git-branch-name", slug: "git-branch-name-generator", name: "Git Branch Name Generator", icon: "GitBranch", popularity: 34,
    summary: "Turn task or ticket titles into clean branch names like feature/PROJ-12-add-dark-mode, with the git command.",
    tags: ["git branch", "branch naming", "jira", "kebab-case", "git"], aliases: ["branch name generator", "git branch naming convention", "jira branch name", "feature branch name"],
    faq: [["How is the prefix chosen?", "Auto picks fix/ for bugs and errors, docs/ for documentation, chore/ for updates and refactors, and feature/ for the rest."]],
    related: ["developer.conventional-commit", "text.slug-generator", "developer.git-cheat-sheet"],
  }),
  text({
    id: "developer.github-url-parser", slug: "github-raw-url-converter", name: "GitHub Raw Link Converter & URL Parser", icon: "Link", popularity: 34,
    summary: "Turn a GitHub file link into its raw, jsDelivr CDN and download links, and get the owner, repo, branch and path.",
    tags: ["github", "raw githubusercontent", "jsdelivr", "git clone", "url"], aliases: ["github raw link", "github to raw url", "raw.githubusercontent converter", "github file direct link", "jsdelivr github link"],
    faq: [["Does it work for private repositories?", "It builds the links, but raw links to private repositories only open when you're signed in."]],
    related: ["developer.query-string-parser", "developer.git-cheat-sheet"],
  }),
  text({
    id: "developer.ipv6-calculator", slug: "ipv6-calculator", name: "IPv6 Address Expander, Compressor & Calculator", icon: "Network", popularity: 36,
    summary: "Expand or compress an IPv6 address, see its type, reverse DNS name, binary form and the size of its prefix.",
    tags: ["ipv6", "ip address", "subnet", "networking", "rfc 5952"], aliases: ["ipv6 expand", "ipv6 compress", "ipv6 subnet calculator", "ipv6 shortener", "ipv6 to binary"],
    faq: [["What is the compressed form?", "RFC 5952: leading zeros dropped, the longest run of zero groups replaced by ::, lower-case hex."]],
    related: ["developer.subnet", "developer.ip-range-to-cidr"],
  }),
  text({
    id: "developer.ip-range-to-cidr", slug: "ip-range-to-cidr", name: "IP Range to CIDR Converter", icon: "Network", popularity: 32, generator: true,
    summary: "Convert an IPv4 start–end range into the fewest CIDR blocks, or CIDR blocks back into address ranges.",
    tags: ["cidr", "ip range", "firewall", "allow list", "ipv4", "networking"], aliases: ["ip range to cidr", "cidr to ip range", "cidr calculator", "ip range calculator", "convert ip range to subnet"],
    faq: [["Why several blocks?", "A CIDR block always starts on a boundary and has a power-of-two size, so most ranges need a few blocks."]],
    related: ["developer.subnet", "developer.ipv6-calculator"],
  }),
  text({
    id: "developer.git-cheat-sheet", slug: "git-cheat-sheet", name: "Git Commands Cheat Sheet (Searchable)", icon: "BookOpen", popularity: 42, generator: true,
    summary: "Searchable list of everyday and rescue git commands: branches, remotes, undo, stash, rebase and more, explained simply.",
    tags: ["git", "git commands", "cheat sheet", "version control", "undo commit"], aliases: ["git cheat sheet", "git commands list", "how to undo git commit", "git reset vs revert", "basic git commands"],
    faq: [["How do I undo the last commit?", "git reset --soft HEAD~1 keeps the changes; git revert makes a new commit that undoes it, which is safe after pushing."]],
    related: ["developer.conventional-commit", "developer.git-branch-name", "developer.gitignore-generator"],
  }),
  text({
    id: "developer.http-headers-reference", slug: "http-headers-reference", name: "HTTP Headers Reference", icon: "FileCode", popularity: 30, generator: true,
    summary: "What every common HTTP request and response header does: caching, CORS, cookies, security and more.",
    tags: ["http headers", "cors", "cache-control", "csp", "web security"], aliases: ["http headers list", "cors headers", "cache control header", "security headers", "response headers explained"],
    faq: [["Which security headers should every site send?", "Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy and Permissions-Policy."]],
    related: ["developer.http-status-codes", "developer.mime-types", "developer.request-snippet-generator"],
  }),
  text({
    id: "developer.mock-data-generator", slug: "mock-data-generator", name: "Mock Data Generator (JSON, CSV, SQL)", icon: "Table", popularity: 48, generator: true,
    summary: "Generate fake test data with names, emails, cities, numbers and dates as JSON, CSV or SQL INSERT statements.",
    tags: ["mock data", "fake data", "test data", "json", "csv", "sql", "faker"], aliases: ["fake data generator", "random json generator", "test data generator", "dummy data generator", "sample csv data", "faker online"],
    faq: [["Is the data real?", "No. Names come from a small built-in list and emails use example.com, so nothing belongs to a real person."], ["How many rows can I make?", "Up to 1,000 at a time, instantly in your browser."]],
    related: ["developer.csv-to-json", "developer.json-formatter", "developer.uuid-generator"],
  }),
  text({
    id: "security.passphrase-generator", slug: "passphrase-generator", name: "Passphrase Generator (Memorable Passwords)", icon: "KeyRound", popularity: 52, generator: true,
    summary: "Create strong, easy-to-type passphrases from random words, with the real strength in bits shown.",
    tags: ["passphrase", "password", "diceware", "memorable password", "security"], aliases: ["diceware generator", "memorable password generator", "random word password", "xkcd password", "strong passphrase"],
    faq: [["Is a passphrase safer than a password?", "Five or six random words are as strong as a long random password and much easier to remember and type on a phone."], ["Are the words random?", "Yes, picked with the browser's cryptographic random generator, never sent anywhere."]],
    related: ["security.password-generator", "security.password-strength", "security.random-string-generator"],
  }),
  text({
    id: "security.text-redactor", slug: "text-redactor", name: "Redact Personal Info from Text", icon: "Eraser", popularity: 44,
    summary: "Hide emails, phone numbers, card numbers, Aadhaar, PAN, IPs and chosen names in text before you share it.",
    tags: ["redact", "pii", "privacy", "anonymise", "aadhaar", "pan", "gdpr"], aliases: ["redact text", "remove personal information", "anonymize text", "mask phone numbers", "hide email addresses", "pii remover"],
    faq: [["Is it safe for sensitive text?", "Yes. Everything runs in your browser; nothing is uploaded."], ["Before pasting into an AI chat?", "That's a good use: redact names and numbers first, then paste."]],
    related: ["text.email-extractor", "text.phone-extractor", "ai.ai-text-cleaner"],
  }),
  text({
    id: "text.repeated-phrase-finder", slug: "repeated-phrase-finder", name: "Repeated Phrase Finder", icon: "Repeat", popularity: 34,
    summary: "Find phrases of 2–8 words you repeat in an essay, article or script, sorted by how often they appear.",
    tags: ["repeated phrases", "n-gram", "writing", "essay", "editing"], aliases: ["find repeated phrases", "phrase frequency counter", "repetitive words checker", "n gram counter"],
    faq: [["Why does this matter?", "Repeating the same phrase makes writing feel padded; examiners and editors notice it."]],
    related: ["text.word-frequency", "text.duplicate-word-finder", "text.readability"],
  }),
  text({
    id: "text.duplicate-word-finder", slug: "duplicate-word-finder", name: "Duplicate Word Finder (“the the”)", icon: "Copy", popularity: 30,
    summary: "Catch accidental doubled words like “the the” or “and and”, with line numbers, and fix them in one click.",
    tags: ["doubled words", "proofreading", "typos", "editing"], aliases: ["find double words", "repeated word checker", "the the error", "proofread duplicate words"],
    faq: [["Can it remove correct doubles?", "“had had” or “that that” can be correct, so check the list; switch off fixing to only highlight them."]],
    related: ["text.repeated-phrase-finder", "text.word-frequency"],
  }),
  text({
    id: "text.strip-html", slug: "strip-html-tags", name: "Strip HTML Tags (HTML to Plain Text)", icon: "CodeXml", popularity: 40,
    summary: "Remove HTML tags, scripts and styles, decode entities like &amp;, and keep paragraphs and bullets as plain text.",
    tags: ["strip html", "html to text", "remove tags", "plain text"], aliases: ["remove html tags", "html tag remover", "html to plain text", "clean html"],
    faq: [["Are scripts removed?", "Yes, scripts, styles and comments are dropped together with their content."]],
    related: ["developer.html-entities", "text.text-cleaner"],
  }),
  text({
    id: "text.smart-quotes", slug: "smart-quotes-converter", name: "Smart Quotes ⇄ Straight Quotes Converter", icon: "Quote", popularity: 26,
    summary: "Turn straight quotes into curly “typographic” ones with apostrophes, dashes and ellipses, or back to plain.",
    tags: ["smart quotes", "curly quotes", "typography", "apostrophe"], aliases: ["curly quotes converter", "straight quotes to curly", "convert smart quotes", "typographic quotes"],
    faq: [["When should I use straight quotes?", "In code, CSV files and web forms; curly quotes can break them."]],
    related: ["text.text-cleaner", "text.case-converter"],
  }),
  text({
    id: "text.whitespace-visualizer", slug: "show-invisible-whitespace", name: "Whitespace Visualizer (Show Spaces & Tabs)", icon: "Pilcrow", popularity: 26,
    summary: "Show spaces, tabs, line breaks, non-breaking and zero-width characters so you can spot what breaks your data.",
    tags: ["whitespace", "tabs", "spaces", "invisible characters", "crlf"], aliases: ["show whitespace", "show tabs and spaces", "visualize whitespace", "find hidden spaces"],
    faq: [["Why would spaces break things?", "Trailing spaces, non-breaking spaces and zero-width characters make values look equal when they aren't (logins, CSV, code)."]],
    related: ["text.invisible-characters", "text.text-cleaner"],
  }),
  text({
    id: "education.study-planner", slug: "study-planner", name: "Exam Study Planner (Day-by-Day Timetable)", icon: "CalendarRange", popularity: 62, generator: true,
    summary: "Give your exam date and subjects to get a day-by-day study timetable with rest days, revision and mock tests.",
    tags: ["study plan", "timetable", "exam preparation", "board exams", "jee", "neet", "upsc"], aliases: ["study timetable generator", "exam preparation plan", "study schedule maker", "board exam timetable", "upsc study plan", "jee study planner"],
    faq: [["How are subjects balanced?", "Give each subject a weight (e.g. Maths 3, English 1); heavier subjects get more sessions, spread out evenly."], ["What happens near the exam?", "The last days are kept for revision rounds and full mock tests, ending with a light day."]],
    related: ["education.revision-scheduler", "productivity.pomodoro", "date-time.printable-calendar"],
    howTo: ["Pick the exam date.", "List your subjects, adding a number for the harder ones.", "Set study hours, rest day and revision days.", "Download or print the timetable."],
  }),
  text({
    id: "education.revision-scheduler", slug: "spaced-repetition-revision-scheduler", name: "Spaced Repetition Revision Scheduler", icon: "CalendarCheck", popularity: 50,
    summary: "Plan revision of each topic at growing gaps (1, 3, 7, 14, 30 days) and add the reminders to your calendar.",
    tags: ["spaced repetition", "revision", "memory", "ics", "study", "forgetting curve"], aliases: ["revision timetable", "spaced repetition schedule", "when to revise", "forgetting curve calculator", "revision reminder"],
    faq: [["Why growing gaps?", "Each review just before you'd forget makes the memory last longer, so the next gap can be longer (the forgetting curve)."], ["How do the reminders work?", "Download the .ics file and open it; your calendar app reminds you even when this site is closed."]],
    related: ["education.study-planner", "education.flashcards", "date-time.ics-event-generator"],
  }),
  calc({
    id: "color-design.text-shadow-generator", slug: "text-shadow-generator", name: "CSS Text Shadow Generator", icon: "Type", popularity: 38,
    summary: "Soft, neon glow, 3D, outline and long text shadows with a live preview and copy-ready CSS.",
    tags: ["text-shadow", "css", "neon text", "3d text", "typography"], aliases: ["css text shadow", "neon text css", "text outline css", "3d text effect css"],
    faq: [["Does text-shadow hurt readability?", "Strong shadows can. Keep body text plain and use effects for headings."]],
    related: ["color-design.box-shadow-generator", "color-design.gradient-generator"],
  }),
  calc({
    id: "color-design.neumorphism-generator", slug: "neumorphism-generator", name: "Neumorphism (Soft UI) CSS Generator", icon: "Box", popularity: 32,
    summary: "Make soft-UI cards and buttons (flat, concave, convex or pressed) from one surface colour, with the CSS.",
    tags: ["neumorphism", "soft ui", "css", "box-shadow"], aliases: ["neumorphism css", "soft ui generator", "neumorphic button css"],
    faq: [["Is neumorphism accessible?", "Its low contrast makes buttons hard to see; pair it with clear labels, icons or a coloured border."]],
    related: ["color-design.glassmorphism-generator", "color-design.box-shadow-generator"],
  }),
  calc({
    id: "color-design.css-button-generator", slug: "css-button-generator", name: "CSS Button Generator", icon: "MousePointerClick", popularity: 40,
    summary: "Design solid, outline, soft, gradient, pill or neo-brutalist buttons with hover and focus states, and copy the CSS.",
    tags: ["css button", "button design", "hover", "neo brutalism", "ui"], aliases: ["button css generator", "css button maker", "neo brutalism button", "html button style"],
    faq: [["Is keyboard focus included?", "Yes, a visible :focus-visible ring is part of the CSS."]],
    related: ["color-design.box-shadow-generator", "color-design.border-radius-generator", "color-design.contrast-checker"],
  }),
  calc({
    id: "color-design.css-pattern-generator", slug: "css-background-pattern-generator", name: "CSS Background Pattern Generator", icon: "Grid3x3", popularity: 32,
    summary: "Stripes, polka dots, grids, checkerboards, zigzags and graph paper made with pure CSS gradients.",
    tags: ["css pattern", "background", "gradient", "stripes", "polka dots"], aliases: ["css background patterns", "css stripes", "polka dot css", "checkerboard css", "graph paper css"],
    faq: [["Why CSS instead of an image?", "Gradients are tiny, sharp at any zoom and easy to recolour."]],
    related: ["color-design.gradient-generator", "color-design.palette-generator"],
  }),
  calc({
    id: "color-design.spacing-scale", slug: "spacing-scale-generator", name: "Spacing Scale Generator (8pt Grid)", icon: "Ruler", popularity: 26,
    summary: "Build a 4px or 8px spacing scale as px, rem and CSS variables for consistent padding, gaps and margins.",
    tags: ["spacing", "8pt grid", "design tokens", "css variables"], aliases: ["8px grid calculator", "spacing tokens", "design system spacing", "margin scale"],
    faq: [["4px or 8px?", "8px suits most apps; 4px gives finer steps for dense interfaces."]],
    related: ["color-design.type-scale", "converters.typography"],
  }),
  calc({
    id: "converters.viewport-units", slug: "px-to-vw-converter", name: "PX to VW / VH Converter", icon: "Monitor", popularity: 34,
    summary: "Convert pixels to vw, vh, vmin and rem for any screen size, and see what a vw value is on common devices.",
    tags: ["vw", "vh", "viewport units", "px", "responsive", "css"], aliases: ["px to vw", "vw to px", "px to vh", "viewport width calculator"],
    faq: [["Why not use 100vh on phones?", "Mobile browser bars make 100vh taller than the visible area; use 100dvh."]],
    related: ["converters.typography", "color-design.fluid-typography"],
  }),
  calc({
    id: "calculators.golden-ratio", slug: "golden-ratio-calculator", name: "Golden Ratio Calculator", icon: "Ratio", popularity: 30,
    summary: "Split any length by the golden ratio (1.618) and get a golden scale for layouts, fonts and logos.",
    tags: ["golden ratio", "phi", "1.618", "design", "proportion"], aliases: ["golden ratio calculator", "phi calculator", "golden section", "1.618 calculator"],
    faq: [["What is the golden ratio?", "φ ≈ 1.618: the whole is to the longer part as the longer part is to the shorter one."]],
    related: ["calculators.fibonacci", "calculators.aspect-ratio", "color-design.type-scale"],
  }),
  calc({
    id: "finance.mortgage", slug: "mortgage-calculator", name: "Mortgage Calculator (Taxes & Extra Payments)", icon: "House", popularity: 60,
    summary: "Monthly mortgage payment with property tax, insurance and maintenance, plus how much extra payments save.",
    tags: ["mortgage", "home loan", "amortization", "piti", "extra payments"], aliases: ["mortgage payment calculator", "home loan calculator with taxes", "mortgage amortization", "extra mortgage payment calculator", "piti calculator"],
    faq: [["What is PITI?", "Principal, interest, taxes and insurance: the full monthly cost of a home loan."], ["How much do extra payments save?", "Even a small extra amount each month cuts years off the loan; the tool shows the exact interest saved."]],
    related: ["finance.emi", "finance.loan-prepayment", "finance.loan-affordability"],
  }),
  calc({
    id: "business.commission", slug: "commission-calculator", name: "Sales Commission Calculator (Tiered)", icon: "BadgePercent", popularity: 40,
    summary: "Commission on sales with flat or tiered (slab) rates, total pay with base salary, and progress to target.",
    tags: ["commission", "sales", "incentive", "tiered", "slab"], aliases: ["sales commission calculator", "tiered commission calculator", "incentive calculator", "real estate commission"],
    faq: [["Marginal or flat tiers?", "Marginal pays each slab at its own rate (like income tax); flat pays the whole amount at the highest rate reached."]],
    related: ["business.profit-margin", "business.markup", "finance.salary"],
  }),
  calc({
    id: "business.job-offer-comparison", slug: "job-offer-comparison-calculator", name: "Job Offer Comparison Calculator", icon: "Scale", popularity: 50,
    summary: "Compare two job offers on fixed pay, variable, bonus, stock and commute costs, for year 1 and over 3 years.",
    tags: ["job offer", "ctc", "salary comparison", "offer letter", "career"], aliases: ["compare job offers", "offer comparison", "ctc comparison calculator", "which job offer is better"],
    faq: [["Why is CTC misleading?", "CTC includes variable pay, PF, gratuity and benefits you may not get in hand; the tool compares fixed pay and costs separately."]],
    related: ["business.salary-hike", "finance.salary", "date-time.notice-period"],
  }),
];

/** Batch N2 (2026-12-21): bespoke tools for exam aspirants, job seekers and women's health. UIs in src/tool-ui/tools/. */
const STORED = "Only in this browser's local storage on your device. It is never uploaded. Clearing site data or using a private window removes it; use the backup or export button to keep a copy.";
const custom = (t: Base): ToolInput =>
  defineTool({
    id: t.id, slug: t.slug, name: t.name, category: cat(t.id), template: "custom", icon: t.icon, popularity: t.popularity, summary: t.summary,
    tags: t.tags, aliases: t.aliases, verbs: [], input: { kind: "none" }, output: { kind: "view" }, presets: [],
    faq: [...t.faq, ["Where is my data kept?", STORED]], related: t.related, addedAt: ADDED, howTo: t.howTo,
    description: `${t.summary} It runs in your browser; anything you save stays in this browser's local storage on your device and is never uploaded.`,
  });

export const personalTools: ToolInput[] = [
  custom({
    id: "education.upsc-answer-writing", slug: "upsc-answer-writing-practice", name: "UPSC Answer Writing Practice (Timer)", icon: "NotebookPen", popularity: 58,
    summary: "Write mains answers against the clock with a live 150/250-word limit, directive-word hints, key-term checks and history.",
    tags: ["upsc", "mains", "answer writing", "word limit", "civil services", "state psc"], aliases: ["upsc answer writing practice", "mains answer writing", "answer writing timer", "150 words answer practice", "250 word answer", "upsc mains practice online", "psc answer writing"],
    faq: [["What word limit and time should I use?", "The usual pattern is 150 words in about 7 minutes for a 10-mark question and 250 words in about 11 minutes for 15 marks. Essays are around 1,000–1,200 words. You can change both."],
      ["Are the questions from past papers?", "No. They are original practice questions in the style of GS1–GS4 and the essay paper. Paste any question from a test series or past paper instead."],
      ["How are key terms checked?", "The main words of the question are matched against your answer, so you can see at a glance if part of the demand is not addressed."]],
    related: ["education.study-planner", "productivity.pomodoro", "text.word-counter", "education.typing-test"],
    howTo: ["Pick a practice question or paste your own, and choose the marks.", "Start the timer (it also starts when you begin typing) and write.", "Watch the word bar and tips, then save the attempt with a self-score."],
  }),
  custom({
    id: "business.resume-builder", slug: "resume-builder", name: "Resume Builder (ATS-Friendly, Print to PDF)", icon: "FileUser", popularity: 78,
    summary: "Build a clean one-column resume with a live preview, checks, job-post keyword match and print to PDF. No sign-up.",
    tags: ["resume", "cv", "ats", "job", "fresher resume", "biodata"], aliases: ["resume maker", "cv maker", "free resume builder", "ats resume builder", "resume format for freshers", "cv builder online", "resume pdf", "make resume online free"],
    faq: [["Is it ATS-friendly?", "Yes. It uses a single column, standard section headings and real text (no images or tables), which applicant tracking systems read reliably. Print with “Save as PDF” to keep the text selectable."],
      ["Should a fresher put education first?", "Usually yes. Choose the Fresher order to put education and projects before experience."],
      ["What does the job description box do?", "It lists important words from the job post that your resume doesn't mention yet. Add the ones that are genuinely true for you."]],
    related: ["business.cover-letter-builder", "business.job-offer-comparison", "ai.prompt-library", "text.word-counter"],
    howTo: ["Fill in your details, or load the example to see the layout.", "Pick a style, colour and section order; fix anything the checks point out.", "Print and choose “Save as PDF”, or copy it as text for job portals."],
  }),
  custom({
    id: "business.cover-letter-builder", slug: "cover-letter-generator", name: "Cover Letter Builder", icon: "Mail", popularity: 62,
    summary: "Answer a few questions for a tailored cover letter (fresher, experienced or career switch), then edit and print it.",
    tags: ["cover letter", "job application", "application letter", "fresher", "covering letter"], aliases: ["cover letter generator", "cover letter maker", "job application letter", "cover letter for freshers", "covering letter format", "cover letter template"],
    faq: [["How long should a cover letter be?", "About 200–350 words: one opening, one paragraph of results, one on why this company, and a short close."],
      ["Can it use my resume?", "If you have built a resume with the resume builder in this browser, “Fill from my saved resume” copies your contact details, skills and results."]],
    related: ["business.resume-builder", "business.job-offer-comparison", "ai.prompt-builder"],
    howTo: ["Fill in your details and the job.", "Choose your stage and tone, and add two or three results.", "Edit the letter on the right, then print, copy or download it."],
  }),
  custom({
    id: "health.period-tracker", slug: "period-tracker", name: "Period Tracker (Private, No Sign-Up)", icon: "Droplet", popularity: 64,
    summary: "Log periods and symptoms; see your average cycle, next period, fertile window and a calendar. Stays on your device.",
    tags: ["period", "menstrual cycle", "period tracker", "cycle", "fertile window", "women's health"], aliases: ["period tracker", "menstrual cycle tracker", "period calendar", "next period date", "cycle tracker private", "period log", "menstruation tracker"],
    faq: [["How is the next period predicted?", "From the average of your recent cycle lengths (gaps under 15 or over 60 days are ignored as missed logs). With fewer than two periods logged it uses your usual cycle length."],
      ["Can I use the fertile window for birth control?", "No. It's an estimate that assumes ovulation 14 days before the next period. Cycles vary, so don't rely on it to avoid pregnancy."],
      ["When should I see a doctor?", "If cycles are often shorter than 21 or longer than 35 days, vary by more than 9 days, periods last over 7 days, or a period is very late. The tracker points these out."]],
    related: ["health.ovulation", "health.due-date", "productivity.habit-tracker"],
    howTo: ["Press “My period started today”, or pick a past date and save it.", "Add the end date, flow and symptoms if you like.", "See the next period and fertile days on the calendar; back up your log now and then."],
  }),
];
