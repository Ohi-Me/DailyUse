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

/** Batch N3 (2026-12-22): exam calculators, Indian savings schemes, investing, health, aptitude. Configs: CALC_CONFIGS_N3 in configs/gap-calcs.ts. */
export const n3Tools: ToolInput[] = [
  calc({
    id: "education.exam-score", slug: "negative-marking-calculator", name: "Exam Score Calculator (Negative Marking)", icon: "Target", popularity: 66,
    summary: "Score with negative marking for JEE, NEET, CUET, CAT, UPSC, SSC, bank exams or a custom scheme, plus when guessing pays.",
    tags: ["jee main", "neet", "negative marking", "exam score", "cuet", "ssc", "upsc prelims", "answer key"], aliases: ["jee main marks calculator", "neet score calculator", "negative marking calculator", "answer key score calculator", "ssc cgl marks calculator", "cuet score calculator", "upsc prelims score calculator", "bank po score calculator"],
    faq: [["Is it worth guessing?", "Only when your chance of being right beats the break-even shown. For JEE/NEET (+4/−1) that's 20%, so ruling out even one option makes a guess worth it; for UPSC (+2/−0.66) it's 25%."], ["Does it give my rank?", "No, ranks depend on everyone's scores. Use the percentile to rank tool once results are out."]],
    related: ["education.percentile-to-rank", "education.marks-percentage", "education.study-planner"],
  }),
  calc({
    id: "education.upsc-age-eligibility", slug: "upsc-age-limit-calculator", name: "UPSC Age Limit & Attempts Calculator", icon: "Landmark", popularity: 52,
    summary: "Check UPSC CSE age eligibility on 1 August, attempts left and your last exam year for General, EWS, OBC, SC/ST or PwBD.",
    tags: ["upsc", "civil services", "ias", "age limit", "attempts", "eligibility"], aliases: ["upsc age limit", "upsc age calculator", "ias age limit calculator", "upsc attempts left", "upsc eligibility calculator", "upsc last attempt age"],
    faq: [["On which date is age counted?", "On 1 August of the exam year: you must be 21 and not past the upper limit (32 for General/EWS) on that day."], ["How many attempts do I get?", "Six for General/EWS, nine for OBC and PwBD, and unlimited for SC/ST until the age limit."]],
    related: ["education.upsc-answer-writing", "date-time.age", "education.study-planner"],
  }),
  calc({
    id: "education.ca-exam-result", slug: "ca-result-calculator", name: "CA Foundation & Inter Result Calculator", icon: "Award", popularity: 40,
    summary: "Check pass, group result, shortfall and exemptions for CA Foundation and Intermediate from your marks (40% / 50% rule).",
    tags: ["ca foundation", "ca inter", "icai", "chartered accountant", "exam result", "exemption"], aliases: ["ca inter result calculator", "ca foundation pass marks", "ca exemption calculator", "icai pass percentage", "ca group pass calculator"],
    faq: [["What are the pass marks?", "At least 40 in every paper and 50% aggregate in the group. Foundation counts all four papers together."], ["When do I get an exemption?", "In Intermediate, a paper with 60 or more in a group you did not clear is exempted for later attempts."]],
    related: ["education.marks-percentage", "education.exam-score", "business.ratio-analysis"],
  }),
  calc({
    id: "education.gate-score", slug: "gate-score-calculator", name: "GATE Score Calculator", icon: "GraduationCap", popularity: 38,
    summary: "Turn GATE marks into the GATE score (out of 1000) with the official formula, and check qualifying marks by category.",
    tags: ["gate", "gate score", "mtech", "psu", "qualifying marks", "iit"], aliases: ["gate marks to score", "gate score formula", "gate score calculator", "gate qualifying marks", "gate normalised score"],
    faq: [["Where do I find Mt and the qualifying marks?", "Both are published with the GATE result for each paper."], ["Why is my score 'not computed'?", "The formula only applies at or above the General qualifying mark; below it the score is under 350."]],
    related: ["education.exam-score", "education.percentile-to-rank", "education.cgpa"],
  }),
  calc({
    id: "education.cbse-best-five", slug: "cbse-best-of-five-calculator", name: "CBSE Best of Five Percentage Calculator", icon: "School", popularity: 54,
    summary: "Class 10 or 12 percentage from your best five subjects (English + best four), plus best four and all subjects.",
    tags: ["cbse", "class 12", "class 10", "board exam", "best of five", "percentage"], aliases: ["best of 5 percentage calculator", "cbse percentage calculator", "class 12 percentage calculator", "best five subjects percentage", "du best four calculator", "board marks percentage"],
    faq: [["Does CBSE give a best-of-five percentage?", "No. CBSE shows marks only; colleges and scholarships decide which subjects count."], ["What is DU's best four?", "Delhi University uses one language plus the best three other subjects."]],
    related: ["education.marks-percentage", "education.cgpa", "education.exam-score"],
  }),
  calc({
    id: "finance.lumpsum", slug: "lumpsum-calculator", name: "Lumpsum Investment Calculator", icon: "PiggyBank", popularity: 60,
    summary: "Future value of a one-time mutual fund or FD investment, the gain, and what it's worth in today's money after inflation.",
    tags: ["lumpsum", "mutual fund", "one time investment", "returns", "compounding"], aliases: ["lumpsum calculator", "mutual fund lumpsum calculator", "one time investment calculator", "lump sum returns", "lumpsum vs sip"],
    faq: [["Lumpsum or SIP?", "A lumpsum earns more if markets rise steadily after you invest; a SIP spreads the risk of investing at a high. Long-term returns are what matter most."]],
    related: ["finance.sip", "finance.cagr", "finance.xirr"],
  }),
  calc({
    id: "finance.xirr", slug: "xirr-calculator", name: "XIRR Calculator (SIP & Irregular Investments)", icon: "TrendingUp", popularity: 50,
    summary: "Real annual return (XIRR) of dated investments and withdrawals like SIPs, top-ups and redemptions, as in Excel.",
    tags: ["xirr", "returns", "sip returns", "mutual fund", "irr", "portfolio"], aliases: ["xirr calculator", "sip xirr calculator", "mutual fund xirr", "excel xirr online", "annualised return calculator"],
    faq: [["Why XIRR and not CAGR?", "CAGR assumes one investment at the start. XIRR handles many investments at different dates, so it's the right figure for SIPs."], ["How do I enter amounts?", "Money you put in is negative, money you get back (or the current value) is positive."]],
    related: ["finance.cagr", "finance.sip", "finance.npv-irr"],
  }),
  calc({
    id: "finance.capital-gains-tax", slug: "capital-gains-tax-calculator", name: "Capital Gains Tax Calculator (India)", icon: "Receipt", popularity: 58,
    summary: "LTCG or STCG tax on shares, mutual funds, gold or property with the July 2024 rates, the ₹1.25 lakh exemption and cess.",
    tags: ["capital gains", "ltcg", "stcg", "mutual fund tax", "share tax", "income tax"], aliases: ["ltcg calculator", "stcg calculator", "capital gain tax on shares", "mutual fund tax calculator", "property capital gains tax india", "ltcg tax 12.5"],
    faq: [["When is it long-term?", "Listed shares and equity funds after 12 months; gold, unlisted shares and property after 24 months. Debt funds bought from April 2023 are always taxed at your slab."], ["Is the ₹1.25 lakh exemption per sale?", "No, it's per financial year across all your equity long-term gains."]],
    related: ["finance.income-tax", "finance.stock-average", "finance.cagr"],
  }),
  calc({
    id: "finance.scss", slug: "scss-calculator", name: "Senior Citizen Savings Scheme (SCSS) Calculator", icon: "Landmark", popularity: 44,
    summary: "Quarterly interest, yearly income and maturity for a Senior Citizens' Savings Scheme deposit, with payout dates.",
    tags: ["scss", "senior citizen", "post office", "retirement income", "quarterly interest"], aliases: ["scss calculator", "senior citizen savings scheme calculator", "scss interest calculator", "post office scss"],
    faq: [["Who can open SCSS?", "Anyone 60 or older, and retired defence or civilian employees from 55 under conditions. The limit is ₹30 lakh per person."]],
    related: ["finance.post-office-mis", "finance.fd", "finance.retirement"],
  }),
  calc({
    id: "finance.post-office-mis", slug: "post-office-monthly-income-scheme-calculator", name: "Post Office Monthly Income Scheme Calculator", icon: "Mail", popularity: 46,
    summary: "Monthly income and total interest from a Post Office MIS deposit (single or joint account) over its 5-year term.",
    tags: ["pomis", "post office", "monthly income", "mis", "small savings"], aliases: ["post office mis calculator", "pomis calculator", "post office monthly income scheme", "mis interest calculator"],
    faq: [["What are the limits?", "₹9 lakh for a single account and ₹15 lakh for a joint account."]],
    related: ["finance.scss", "finance.rd", "finance.nsc"],
  }),
  calc({
    id: "finance.kvp", slug: "kisan-vikas-patra-calculator", name: "Kisan Vikas Patra (KVP) Calculator", icon: "Banknote", popularity: 32,
    summary: "When your Kisan Vikas Patra doubles: the maturity amount, term in months and maturity date at the current rate.",
    tags: ["kvp", "kisan vikas patra", "post office", "double money", "small savings"], aliases: ["kvp calculator", "kisan vikas patra calculator", "kvp maturity", "post office double money scheme"],
    faq: [["How long does KVP take to double?", "It depends on the rate when you invest: at 7.5% compounded yearly it's 115 months."]],
    related: ["finance.nsc", "finance.post-office-mis", "finance.rule-of-72"],
  }),
  calc({
    id: "finance.gold-jewellery-price", slug: "gold-jewellery-price-calculator", name: "Gold Jewellery Price Calculator", icon: "Coins", popularity: 56,
    summary: "Price of gold jewellery from weight, karat and today's rate, with making charges (% or per gram), stones and 3% GST.",
    tags: ["gold", "jewellery", "making charges", "22 carat", "gold rate", "gst"], aliases: ["gold price calculator", "gold jewellery price calculator", "making charges calculator", "22k gold price calculator", "gold rate calculator with gst"],
    faq: [["Do I get making charges back when I sell?", "Usually not. Buyers pay you for the gold content only, often after a small deduction."], ["How much GST is on jewellery?", "3% on the value of gold plus making charges."]],
    related: ["converters.gold-weight", "calculators.percentage", "finance.cagr"],
  }),
  calc({
    id: "business.partnership-profit-share", slug: "partnership-profit-sharing-calculator", name: "Partnership Profit Sharing Calculator", icon: "Users", popularity: 34,
    summary: "Split profit or loss between partners by capital × months, with the simplest ratio — for business and aptitude exams.",
    tags: ["partnership", "profit sharing", "ratio", "aptitude", "business"], aliases: ["profit sharing ratio calculator", "partnership calculator", "partnership aptitude", "capital ratio calculator"],
    faq: [["What if partners joined at different times?", "Enter the months each one's money was in the business; the share is capital × months."]],
    related: ["calculators.ratio", "business.profit-margin", "calculators.time-and-work"],
  }),
  calc({
    id: "health.pregnancy-weight-gain", slug: "pregnancy-weight-gain-calculator", name: "Pregnancy Weight Gain Calculator", icon: "Baby", popularity: 46,
    summary: "Healthy weight gain for your week of pregnancy from your pre-pregnancy BMI (IOM guidelines), for one baby or twins.",
    tags: ["pregnancy", "weight gain", "bmi", "trimester", "women's health"], aliases: ["pregnancy weight gain chart", "how much weight to gain in pregnancy", "pregnancy weight calculator", "weight gain week by week pregnancy"],
    faq: [["How much should I gain?", "With a normal BMI, 11.5–16 kg in total; less if you started overweight, more if underweight or carrying twins."]],
    related: ["health.due-date", "health.bmi", "health.period-tracker"],
  }),
  calc({
    id: "health.child-height-predictor", slug: "child-height-predictor", name: "Child Height Predictor", icon: "Ruler", popularity: 44,
    summary: "Estimate your child's adult height from both parents' heights (mid-parental method), in cm and feet, with a range.",
    tags: ["child height", "height prediction", "growth", "parenting", "kids"], aliases: ["how tall will my child be", "child height calculator", "adult height predictor", "baby height predictor", "mid parental height"],
    faq: [["How accurate is it?", "Most children end up within about 8.5 cm of the estimate."]],
    related: ["health.bmi", "health.ideal-weight", "health.baby-vaccination-schedule"],
  }),
  calc({
    id: "health.steps-to-calories", slug: "steps-to-calories-calculator", name: "Steps to Km & Calories Calculator", icon: "Footprints", popularity: 54,
    summary: "Turn your step count into distance, time and calories burned from your height, weight and walking pace.",
    tags: ["steps", "walking", "calories", "10000 steps", "km", "fitness"], aliases: ["steps to km", "steps to calories", "10000 steps calories", "how many km is 10000 steps", "walking calories calculator"],
    faq: [["How far is 10,000 steps?", "About 6.5–8 km depending on your height and stride."]],
    related: ["health.calories-burned", "health.pace", "health.bmi"],
  }),
  calc({
    id: "health.blood-pressure", slug: "blood-pressure-chart", name: "Blood Pressure Checker (BP Chart)", icon: "HeartPulse", popularity: 58,
    summary: "See what your BP reading means (normal, elevated, stage 1 or 2, crisis), with pulse pressure and mean arterial pressure.",
    tags: ["blood pressure", "bp", "hypertension", "systolic", "diastolic", "health"], aliases: ["bp chart", "blood pressure chart", "is my blood pressure normal", "bp normal range", "hypertension stages", "120/80"],
    faq: [["What is normal BP?", "Below 120/80 mmHg. From 130/80 (US) or 140/90 (India, Europe) it's called high blood pressure."], ["Is one high reading a problem?", "Not by itself: measure on several days, rested and seated."]],
    related: ["health.mean-arterial-pressure", "health.bmi", "health.heart-rate-zones"],
  }),
  calc({
    id: "health.baby-vaccination-schedule", slug: "baby-vaccination-schedule", name: "Baby Vaccination Schedule (India)", icon: "CalendarCheck", popularity: 52,
    summary: "Your baby's vaccination due dates on India's national immunisation schedule (UIP) from the birth date, and what's next.",
    tags: ["vaccination", "immunisation", "baby", "parenting", "uip", "vaccine chart"], aliases: ["vaccination chart for babies", "baby vaccine schedule india", "immunization schedule calculator", "vaccine due date calculator", "uip schedule"],
    faq: [["Are optional vaccines included?", "No, only the free national (UIP) schedule. Your paediatrician may add IAP-recommended vaccines."]],
    related: ["health.due-date", "health.child-height-predictor", "date-time.age"],
  }),
  calc({
    id: "health.quit-smoking-savings", slug: "quit-smoking-calculator", name: "Quit Smoking Savings Calculator", icon: "Flame", popularity: 34,
    summary: "How much money you save by quitting smoking per month and year, invested over 10–20 years, and since your quit date.",
    tags: ["quit smoking", "cigarettes", "savings", "health", "tobacco"], aliases: ["quit smoking savings", "cigarette cost calculator", "smoking money calculator", "how much do i spend on cigarettes"],
    faq: [["Where can I get help to quit?", "India's free national tobacco quitline is 1800-11-2356."]],
    related: ["finance.sip", "finance.savings-goal", "health.bmi"],
  }),
  calc({
    id: "calculators.time-and-work", slug: "time-and-work-calculator", name: "Time and Work / Pipes and Cisterns Calculator", icon: "Hourglass", popularity: 40,
    summary: "How long workers or pipes take together (emptying pipes count as minus), each one's share and work done in a given time.",
    tags: ["time and work", "pipes and cisterns", "aptitude", "ssc", "bank exam", "quant"], aliases: ["time and work calculator", "pipes and cisterns calculator", "work together calculator", "aptitude time and work", "a and b together"],
    faq: [["What's the formula?", "Add the rates: together time = 1 ÷ (1/a + 1/b + …). An emptying pipe subtracts its rate."]],
    related: ["business.partnership-profit-share", "calculators.ratio", "calculators.speed-distance-time"],
  }),
  calc({
    id: "finance.rent-vs-buy", slug: "rent-vs-buy-calculator", name: "Rent vs Buy a Home Calculator", icon: "House", popularity: 52,
    summary: "Rent or buy? Compare your wealth after N years with EMI, down payment, rent rise, home price growth and returns.",
    tags: ["rent vs buy", "home loan", "real estate", "renting", "property"], aliases: ["rent or buy calculator", "buy vs rent house india", "should i buy a house", "rent vs own calculator"],
    faq: [["Why can renting win?", "If rent is low compared with the home's price and you invest the difference, the investment can grow faster than the home's value."]],
    related: ["finance.mortgage", "finance.emi", "finance.loan-affordability"],
  }),
  calc({
    id: "finance.ev-vs-petrol", slug: "ev-vs-petrol-calculator", name: "EV vs Petrol Cost Calculator", icon: "BatteryCharging", popularity: 46,
    summary: "Running cost of an electric vs petrol car or scooter per km and per year, and how fast the EV's higher price pays back.",
    tags: ["ev", "electric vehicle", "petrol", "running cost", "car", "scooter"], aliases: ["ev vs petrol cost", "electric car savings calculator", "ev running cost calculator", "ev vs petrol scooter", "ev payback calculator"],
    faq: [["What efficiency should I enter?", "Electric cars usually do 6–8 km per kWh, scooters 25–35."]],
    related: ["calculators.fuel-cost", "finance.emi", "calculators.appliance-energy"],
  }),
];

/** Batch N4 (2026-12-22): creative image filters and plain-background removal. Configs: FILE_CONFIGS_IMAGE_FX in configs/files-image.ts. */
const RASTER_IN = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"];
const fx = (t: Base & { out?: string[]; text?: boolean; multiple?: boolean }): ToolInput =>
  defineTool({
    id: t.id, slug: t.slug, name: t.name, category: "image", group: "Edit", template: "file-transform", icon: t.icon, popularity: t.popularity, summary: t.summary,
    tags: t.tags, aliases: t.aliases, verbs: [], input: { kind: "files", accept: RASTER_IN, multiple: t.multiple ?? true, maxSizeMB: 50 },
    output: { kind: t.text ? "text" : "file", formats: t.out ?? ["png", "jpg", "webp"] }, presets: [], faq: t.faq, related: t.related, addedAt: "2026-12-22", howTo: t.howTo,
  });

export const imageFxTools: ToolInput[] = [
  fx({
    id: "image.duotone", slug: "duotone-photo-effect", name: "Duotone Photo Effect", icon: "Blend", popularity: 34,
    summary: "Give photos a two-colour duotone look (shadows in one colour, highlights in another) with presets or your own colours.",
    tags: ["duotone", "photo effect", "filter", "poster", "gradient map"], aliases: ["duotone generator", "duotone effect online", "two color photo effect", "gradient map photo"],
    faq: [["Which colours work best?", "A very dark colour for shadows and a light, bright one for highlights, such as navy and sky blue."]],
    related: ["image.black-and-white", "image.posterize", "image.adjust"],
  }),
  fx({
    id: "image.posterize", slug: "posterize-image", name: "Posterize Image (Pop-Art Effect)", icon: "Palette", popularity: 26,
    summary: "Reduce a photo to a few flat colour levels for a bold poster or pop-art look.",
    tags: ["posterize", "pop art", "poster effect", "filter", "colour levels"], aliases: ["posterize photo", "pop art effect", "poster effect online", "reduce colors image"],
    faq: [["How many levels should I use?", "3 to 5 levels give a strong poster look; 8 or more stays closer to the photo."]],
    related: ["image.duotone", "image.halftone", "image.pixelate"],
  }),
  fx({
    id: "image.pencil-sketch", slug: "photo-to-pencil-sketch", name: "Photo to Pencil Sketch", icon: "NotebookPen", popularity: 48,
    summary: "Turn a photo into a pencil sketch drawing, with adjustable line softness and darkness. Works offline.",
    tags: ["sketch", "pencil drawing", "photo to sketch", "drawing effect", "art"], aliases: ["photo to sketch", "image to pencil sketch", "pencil sketch maker", "convert photo to drawing", "sketch filter"],
    faq: [["Which photos work best?", "Well-lit photos with clear edges, such as portraits against a plain background."]],
    related: ["image.black-and-white", "image.emboss", "image.sharpen"],
  }),
  fx({
    id: "image.emboss", slug: "emboss-image", name: "Emboss Image Effect", icon: "Stamp", popularity: 18,
    summary: "Turn a picture into a grey embossed relief, like stamped metal or paper.",
    tags: ["emboss", "relief", "filter", "effect", "edge"], aliases: ["emboss effect", "emboss photo online", "relief effect image"],
    faq: [["Can I keep the colours?", "No, emboss works on brightness, so the result is grey. Apply duotone afterwards for a tinted look."]],
    related: ["image.pencil-sketch", "image.sharpen", "image.duotone"],
  }),
  fx({
    id: "image.vignette", slug: "add-vignette-to-photo", name: "Add Vignette to Photo", icon: "Focus", popularity: 22,
    summary: "Darken or lighten the corners of photos to draw attention to the centre, with adjustable strength and reach.",
    tags: ["vignette", "photo effect", "dark corners", "filter"], aliases: ["vignette effect", "add vignette online", "dark edges photo", "vignette filter"],
    faq: [["Can it make white corners?", "Yes: set the colour to white for a soft, faded edge."]],
    related: ["image.film-grain", "image.adjust", "image.blur"],
  }),
  fx({
    id: "image.film-grain", slug: "add-film-grain", name: "Add Film Grain to Photo", icon: "Sparkles", popularity: 20,
    summary: "Add analogue film grain (noise) to photos, optionally in black and white, for a vintage look.",
    tags: ["film grain", "noise", "vintage", "analogue", "filter"], aliases: ["film grain effect", "add noise to image", "grainy photo effect", "vintage film filter"],
    faq: [["Why add noise on purpose?", "Grain gives a film look and also hides colour banding in skies and gradients."]],
    related: ["image.vignette", "image.black-and-white", "image.duotone"],
  }),
  fx({
    id: "image.halftone", slug: "halftone-image", name: "Halftone Effect (Comic Dots)", icon: "Grid3x3", popularity: 24,
    summary: "Redraw a picture as halftone dots, bigger where it's darker, in black, its own colours or a colour you pick.",
    tags: ["halftone", "comic", "dots", "newspaper", "pop art", "filter"], aliases: ["halftone generator", "halftone effect online", "comic dot effect", "dot pattern image"],
    faq: [["How do I get bigger dots?", "Raise the dot spacing; around 2% of the width gives a bold comic look."]],
    related: ["image.posterize", "image.pixelate", "image.duotone"],
  }),
  fx({
    id: "image.remove-background-color", slug: "remove-white-background", name: "Remove White or Plain Background", icon: "ImageOff", popularity: 62, out: ["png", "webp"],
    summary: "Make a white, green-screen or other plain background transparent — for logos, signatures and product photos.",
    tags: ["remove background", "transparent png", "white background", "signature", "logo", "chroma key", "green screen"], aliases: ["remove white background", "make background transparent", "transparent signature", "logo background remover", "green screen remover", "chroma key online", "remove background from signature"],
    faq: [["Does it work on any photo?", "It removes one plain colour (white paper, a studio backdrop, a green screen). Busy photo backgrounds need an AI cut-out tool."], ["How do I get a clean signature?", "Sign on white paper, photograph it in good light, then raise the tolerance until the paper disappears."]],
    related: ["image.fill-background", "pdf.add-image", "image.crop"],
  }),
  fx({
    id: "image.ascii-art", slug: "image-to-ascii-art", name: "Image to ASCII Art", icon: "Type", popularity: 30, text: true, multiple: false, out: ["txt"],
    summary: "Convert a picture into ASCII text art of any width, with standard, detailed or block characters.",
    tags: ["ascii art", "text art", "image to text", "characters", "fun"], aliases: ["ascii art generator", "image to ascii", "photo to text art", "picture to ascii"],
    faq: [["Why does it look stretched?", "Paste it where a monospaced font is used (a code block or Notepad). Characters are about twice as tall as wide; the tool allows for that."]],
    related: ["text.fancy-text", "image.pixelate", "image.posterize"],
  }),
];

/** Batch N4 text and language helpers. Configs: TEXT_CONFIGS_N4 in configs/text-10.ts. */
export const n4TextTools: ToolInput[] = [
  text({
    id: "text.add-prefix-suffix", slug: "add-prefix-suffix-to-lines", name: "Add Prefix & Suffix to Each Line", icon: "ListOrdered", popularity: 40,
    summary: "Add text before and after every line, with an optional running number {n} — for bullets, numbering, quotes or code.",
    tags: ["prefix", "suffix", "lines", "bullet points", "numbering", "list"], aliases: ["add prefix to each line", "add suffix to lines", "add text to beginning of each line", "add bullet points to list", "number each line"],
    faq: [["How do I number lines?", "Put {n} in the prefix, such as “{n}. ”, and choose where counting starts."]],
    related: ["text.add-line-numbers", "text.list-to-comma", "text.find-replace"],
  }),
  text({
    id: "text.list-to-comma", slug: "list-to-comma-separated", name: "List to Comma-Separated (and Back)", icon: "Rows3", popularity: 50,
    summary: "Turn a column of lines into a comma list, quoted values, SQL IN (…) or a JSON array — or split a list back into lines.",
    tags: ["comma separated", "csv", "list", "sql in", "json array", "join lines"], aliases: ["comma separator", "lines to comma separated", "convert column to comma list", "add quotes and commas", "sql in clause generator", "comma separated to list"],
    faq: [["Can it remove duplicates?", "Yes, turn on “Remove duplicates”; the first copy of each item is kept."], ["How are quotes inside items handled?", "They are escaped: '' in SQL and \\\" in JSON."]],
    related: ["text.add-prefix-suffix", "text.remove-duplicate-lines", "text.sort-lines"],
  }),
  text({
    id: "language.indian-digits", slug: "hindi-numbers-converter", name: "Hindi & Indian Digits Converter (०१२ ↔ 012)", icon: "Languages", popularity: 36,
    summary: "Convert digits between 0–9 and Hindi, Bengali, Gujarati, Punjabi, Tamil, Telugu, Kannada, Malayalam, Odia or Urdu.",
    tags: ["hindi numbers", "devanagari digits", "indian languages", "numerals", "bengali numbers", "urdu numbers"], aliases: ["hindi numbers to english", "convert hindi digits", "devanagari numerals converter", "english to hindi numbers", "bengali digits converter", "marathi numbers"],
    faq: [["Does it translate number words?", "No, it changes digits only (१२३ ↔ 123). Use Number to Words for amounts in words."]],
    related: ["language.number-to-words", "language.devanagari-transliteration", "language.unicode-normalizer"],
  }),
];

/** Batch N5 (2026-12-22): bespoke calculator UIs. */
export const n5CustomTools: ToolInput[] = [
  custom({
    id: "calculators.scientific", slug: "scientific-calculator", name: "Scientific Calculator", icon: "Calculator", popularity: 88,
    summary: "Free online scientific calculator: trig in degrees or radians, logs, powers, roots, factorial, nCr/nPr, % and history.",
    tags: ["scientific calculator", "calculator", "trigonometry", "log", "factorial", "maths"], aliases: ["calculator", "online calculator", "scientific calculator online", "casio calculator online", "sin cos tan calculator", "calculator with history", "fx calculator"],
    faq: [["Degrees or radians?", "Use the DEG/RAD switch. In degrees, sin(30) = 0.5; in radians, sin(π/6) = 0.5."], ["How does % work?", "A number followed by % means it divided by 100, so 200 × 15% = 30. Use “mod” for remainders."], ["Can I type instead of tapping?", "Yes. Type any expression, such as 2^10 or log(1000), and press Enter."]],
    related: ["calculators.percentage", "calculators.equation-solver", "calculators.graph-plotter", "calculators.scientific-notation"],
    howTo: ["Tap the keys or type an expression.", "Press = or Enter; the answer is also previewed as you type.", "Use Ans for the last answer; tap a history line to reuse it."],
  }),
];

/** Batch N6 (2026-12-22): career money, insurance, health planning (CALC_CONFIGS_N6) and developer generators (TEXT_CONFIGS_N6). */
export const n6Tools: ToolInput[] = [
  calc({
    id: "finance.leave-encashment", slug: "leave-encashment-calculator", name: "Leave Encashment Calculator (with Tax)", icon: "CalendarCheck", popularity: 44,
    summary: "Leave encashment from basic + DA and leave days, and how much is tax-free at retirement or resignation (10(10AA)).",
    tags: ["leave encashment", "earned leave", "salary", "retirement", "tax exemption"], aliases: ["leave encashment calculator", "earned leave encashment", "leave encashment tax exemption", "el encashment formula"],
    faq: [["Is leave encashment taxable?", "While in service, fully. At retirement or resignation, government employees pay no tax; others get an exemption up to ₹25 lakh in their lifetime."]],
    related: ["finance.gratuity", "finance.salary", "finance.income-tax"],
  }),
  calc({
    id: "finance.advance-tax", slug: "advance-tax-calculator", name: "Advance Tax Due Dates & Instalments", icon: "CalendarClock", popularity: 40,
    summary: "How much advance tax to pay by 15 June, September, December and March, after TDS, including the 44AD single instalment.",
    tags: ["advance tax", "income tax", "freelancer", "234c", "due dates", "itr"], aliases: ["advance tax calculator", "advance tax due dates", "advance tax installments", "advance tax for freelancers", "44ad advance tax"],
    faq: [["Who must pay advance tax?", "Anyone whose tax after TDS is ₹10,000 or more in a year, except resident senior citizens without business income."]],
    related: ["finance.income-tax", "finance.capital-gains-tax", "business.freelance-rate"],
  }),
  calc({
    id: "finance.sip-delay-cost", slug: "cost-of-delay-sip-calculator", name: "Cost of Delaying Your SIP", icon: "Hourglass", popularity: 38,
    summary: "See how much a few years' delay in starting a SIP costs at the goal, and the bigger SIP you'd need to catch up.",
    tags: ["sip", "cost of delay", "mutual fund", "compounding", "start early"], aliases: ["cost of delay calculator", "sip delay calculator", "start sip early benefit", "power of compounding calculator"],
    faq: [["Why does a short delay cost so much?", "The earliest instalments compound the longest, so losing them removes the biggest part of the final corpus."]],
    related: ["finance.sip", "finance.lumpsum", "finance.goal-sip"],
  }),
  calc({
    id: "finance.term-insurance-cover", slug: "term-insurance-calculator", name: "Term Insurance Cover Calculator", icon: "Umbrella", popularity: 46,
    summary: "How much life cover you need: income your family would lose, plus loans and goals, minus savings (human life value).",
    tags: ["term insurance", "life cover", "human life value", "insurance", "family"], aliases: ["term insurance calculator", "how much life insurance do i need", "life cover calculator", "hlv calculator", "term plan cover amount"],
    faq: [["Is 10× income enough?", "It's a rough start. Loans, children's goals and your age can push the real need to 15× or more."]],
    related: ["finance.emergency-fund", "finance.retirement", "finance.net-worth"],
  }),
  calc({
    id: "health.weight-loss-date", slug: "weight-loss-date-calculator", name: "Weight Loss Goal Date Calculator", icon: "TrendingDown", popularity: 48,
    summary: "When you'll reach your goal weight at a safe weekly pace, the daily calorie deficit needed and monthly checkpoints.",
    tags: ["weight loss", "goal weight", "calorie deficit", "diet", "fitness"], aliases: ["weight loss calculator", "when will i reach my goal weight", "weight loss date", "how long to lose 10 kg", "calorie deficit calculator"],
    faq: [["How fast is safe?", "About 0.5–1 kg a week for most adults. Faster loss tends to cost muscle and come back."]],
    related: ["health.calories", "health.bmi", "health.protein-intake"],
  }),
  calc({
    id: "health.intermittent-fasting", slug: "intermittent-fasting-calculator", name: "Intermittent Fasting Timer & Window", icon: "Timer", popularity: 42,
    summary: "Your fasting end time and eating window for 16:8, 18:6, 20:4, 14:10 or OMAD from when you last ate.",
    tags: ["intermittent fasting", "16:8", "fasting window", "omad", "diet"], aliases: ["16 8 fasting calculator", "intermittent fasting schedule", "fasting window calculator", "when to break my fast", "omad calculator"],
    faq: [["Can I drink water while fasting?", "Yes — water, black coffee and plain tea don't break a fast."]],
    related: ["health.calories", "health.weight-loss-date", "health.water-intake"],
  }),
  calc({
    id: "health.protein-intake", slug: "protein-intake-calculator", name: "Protein Intake Calculator (Veg & Non-Veg)", icon: "Dumbbell", popularity: 50,
    summary: "Grams of protein you need daily and per meal for your weight and goal, with Indian veg, egg and non-veg food amounts.",
    tags: ["protein", "diet", "vegetarian protein", "gym", "nutrition"], aliases: ["protein calculator", "how much protein do i need", "daily protein intake", "protein for vegetarians", "protein per kg"],
    faq: [["Can vegetarians get enough protein?", "Yes: paneer, soya, dal, curd, milk and tofu across the day reach most targets."]],
    related: ["health.macros", "health.calories", "health.weight-loss-date"],
  }),
  text({
    id: "developer.jwt-generator", slug: "jwt-generator", name: "JWT Generator (HS256 Signer)", icon: "KeySquare", popularity: 44,
    summary: "Create and sign a JSON Web Token with HS256, HS384 or HS512, with issued-at and expiry, in your browser.",
    tags: ["jwt", "json web token", "hs256", "auth", "token", "sign"], aliases: ["jwt generator", "create jwt token", "jwt encoder", "sign jwt online", "hs256 jwt generator"],
    faq: [["Is my secret safe?", "Signing happens with your browser's built-in crypto; nothing is sent anywhere."]],
    related: ["developer.jwt-decoder", "security.hmac-generator", "security.random-string-generator"],
  }),
  text({
    id: "developer.json-to-code", slug: "json-to-go-python-classes", name: "JSON to Go, Pydantic, Python & C# Classes", icon: "Braces", popularity: 40,
    summary: "Generate Go structs, Pydantic models, Python dataclasses or C# classes from sample JSON, with nested types.",
    tags: ["json to go", "pydantic", "dataclass", "c#", "code generator", "json"], aliases: ["json to go struct", "json to pydantic", "json to python class", "json to c# class", "json to dataclass"],
    faq: [["How are optional fields found?", "In arrays of objects, a key missing or null in some items becomes optional."]],
    related: ["developer.json-to-typescript", "developer.json-schema-generator", "developer.json-formatter"],
  }),
  text({
    id: "developer.json-schema-generator", slug: "json-schema-generator", name: "JSON Schema Generator", icon: "FileJson", popularity: 36,
    summary: "Infer a JSON Schema (draft 2020-12) from sample JSON, with types, nested objects, arrays and required keys.",
    tags: ["json schema", "validation", "api", "openapi", "json"], aliases: ["json schema generator", "generate json schema from json", "json to json schema", "json schema from example"],
    faq: [["Which draft is used?", "Draft 2020-12, which current validators such as Ajv support."]],
    related: ["developer.json-to-code", "developer.json-formatter", "ai.json-output-prompt"],
  }),
  text({
    id: "developer.svg-optimizer", slug: "svg-optimizer", name: "SVG Optimizer & Minifier", icon: "Shapes", popularity: 38,
    summary: "Shrink SVG code: remove editor metadata, comments and whitespace and round long decimals, with bytes saved.",
    tags: ["svg", "optimize", "minify", "icons", "web performance"], aliases: ["svg optimizer", "svg minifier", "compress svg", "clean svg code", "reduce svg size"],
    faq: [["Will it change how the SVG looks?", "It only removes non-drawing data and rounds numbers; keep 2–3 decimals for small icons."]],
    related: ["image.svg-to-png", "developer.css-minifier", "developer.html-minifier"],
  }),
  text({
    id: "developer.html-minifier", slug: "html-minifier", name: "HTML Minifier", icon: "Minimize2", popularity: 32,
    summary: "Minify HTML by removing comments and extra whitespace while keeping pre, textarea, script and style intact.",
    tags: ["html", "minify", "compress", "web performance"], aliases: ["html minifier", "minify html online", "compress html", "html compressor"],
    faq: [["Is it safe for inline scripts?", "Yes: script and style blocks are left exactly as they are."]],
    related: ["developer.css-minifier", "developer.svg-optimizer", "developer.html-entities"],
  }),
  text({
    id: "date-time.date-format-converter", slug: "date-format-converter", name: "Date Format Converter (ISO 8601, Unix, RFC)", icon: "CalendarRange", popularity: 38,
    summary: "Convert dates between ISO 8601, RFC 2822, Unix seconds or milliseconds, DD/MM/YYYY, US format and SQL DATETIME.",
    tags: ["iso 8601", "date format", "unix time", "rfc 2822", "timestamp"], aliases: ["iso 8601 converter", "date format converter", "convert date format", "iso date to normal date", "timestamp to date"],
    faq: [["Which time zone is used?", "Local formats use your device's time zone; the UTC line shows the same moment in UTC."]],
    related: ["developer.unix-timestamp", "date-time.time-zone", "date-time.date-difference"],
  }),
];

/** Batch N7 (2026-12-22): language, school tables and developer cheat sheets (TEXT_CONFIGS_N7 in text-11.ts). */
export const n7Tools: ToolInput[] = [
  text({
    id: "language.hindi-typing", slug: "hindi-typing", name: "Hindi Typing (English to Hindi Letters)", icon: "Languages", popularity: 60,
    summary: "Type Hindi with an English keyboard: write namaste and get नमस्ते, with matras, half letters and conjuncts.",
    tags: ["hindi", "devanagari", "typing", "phonetic", "transliteration"], aliases: ["hindi typing", "english to hindi typing", "type in hindi", "hinglish to hindi", "roman to hindi"],
    faq: [["Does it translate English into Hindi?", "No. It changes the letters, not the language: type the Hindi words by sound."]],
    related: ["language.devanagari-transliteration", "language.indian-digits", "education.typing-test"],
  }),
  text({
    id: "language.irregular-verbs", slug: "irregular-verbs-list", name: "Irregular Verbs List (V1 V2 V3, with Hindi)", icon: "BookOpen", popularity: 46, generator: true,
    summary: "Searchable list of common English irregular verbs: base, past and past participle forms with Hindi meanings.",
    tags: ["english grammar", "verbs", "v1 v2 v3", "past participle", "hindi meaning"], aliases: ["irregular verbs", "v1 v2 v3 list", "verb forms", "past participle list", "verb forms with hindi meaning"],
    faq: [["When do I use V3?", "After have, has, had or be: I have written, it was broken."]],
    related: ["language.hindi-typing", "education.flashcards", "text.readability"],
  }),
  text({
    id: "education.multiplication-table", slug: "multiplication-table", name: "Multiplication Tables Generator", icon: "Table", popularity: 54, generator: true,
    summary: "Make times tables for any numbers from 1 to 1000 as a grid and as a list you can copy, download or print.",
    tags: ["tables", "maths", "kids", "times table", "school"], aliases: ["multiplication table", "times tables", "table of 17", "maths tables 2 to 20", "pahada"],
    faq: [["Can I make tables from 2 to 20?", "Yes: set the first table to 2 and the last to 20."]],
    related: ["education.maths-drill", "calculators.long-division", "education.maths-formulas"],
  }),
  text({
    id: "education.trigonometry-table", slug: "trigonometry-table", name: "Trigonometry Table (0° to 360°)", icon: "Table", popularity: 44, generator: true,
    summary: "Exact sin, cos, tan, cosec, sec and cot values for standard angles, or decimals for every degree from 0 to 90.",
    tags: ["trigonometry", "sin cos tan", "class 10", "maths", "angles"], aliases: ["trigonometry table", "sin cos tan table", "trigonometric values", "value of sin 60", "trig table"],
    faq: [["Why is tan 90° not defined?", "tan is sin ÷ cos, and cos 90° is 0, so it would mean dividing by zero."]],
    related: ["calculators.trigonometry", "calculators.scientific", "education.maths-formulas"],
  }),
  text({
    id: "education.maths-formulas", slug: "maths-formulas", name: "Maths Formulas (Class 9–12, Searchable)", icon: "BookOpen", popularity: 48, generator: true,
    summary: "Searchable maths formula sheet: algebra, trigonometry, mensuration, sequences, statistics, probability and calculus.",
    tags: ["maths", "formula", "class 10", "class 12", "jee", "revision"], aliases: ["maths formulas", "math formula sheet", "class 10 maths formulas", "class 12 maths formulas", "algebra formulas"],
    faq: [["Which classes does it cover?", "The most used formulas from Class 9 to 12, useful for boards and entrance revision."]],
    related: ["education.physics-formulas", "education.trigonometry-table", "calculators.equation-solver"],
  }),
  text({
    id: "education.physics-formulas", slug: "physics-formulas", name: "Physics Formulas (Class 11–12, Searchable)", icon: "Atom", popularity: 44, generator: true,
    summary: "Searchable physics formula sheet: motion, forces, energy, heat, waves, electricity, optics and modern physics.",
    tags: ["physics", "formula", "class 12", "neet", "jee", "revision"], aliases: ["physics formulas", "physics formula sheet", "class 12 physics formulas", "neet physics formulas"],
    faq: [["Which units should I use?", "SI units throughout: metres, kilograms, seconds, amperes and kelvin."]],
    related: ["education.maths-formulas", "calculators.suvat", "calculators.lens-mirror"],
  }),
  text({
    id: "developer.linux-commands", slug: "linux-commands-cheat-sheet", name: "Linux Commands Cheat Sheet", icon: "BookOpen", popularity: 42, generator: true,
    summary: "Searchable Linux and bash commands for files, search, processes, disk, network, permissions and archives.",
    tags: ["linux", "bash", "terminal", "commands", "cheat sheet"], aliases: ["linux commands", "bash commands list", "linux cheat sheet", "ubuntu terminal commands"],
    faq: [["Do these work on a Mac?", "Most do. A few, such as ss, free and systemctl, are Linux only, and sed -i needs an extra argument."]],
    related: ["developer.git-cheat-sheet", "developer.docker-cheat-sheet", "developer.chmod"],
  }),
  text({
    id: "developer.sql-cheat-sheet", slug: "sql-cheat-sheet", name: "SQL Cheat Sheet (Searchable)", icon: "BookOpen", popularity: 44, generator: true,
    summary: "Searchable SQL examples: filters, joins, GROUP BY, window functions, subqueries, inserts, tables and transactions.",
    tags: ["sql", "database", "joins", "interview", "cheat sheet"], aliases: ["sql cheat sheet", "sql commands list", "sql joins", "second highest salary query", "sql interview queries"],
    faq: [["Which database is this for?", "Standard SQL that runs on PostgreSQL and MySQL; a few keywords differ in SQL Server and Oracle."]],
    related: ["developer.sql-formatter", "data.csv-to-sql", "developer.git-cheat-sheet"],
  }),
  text({
    id: "developer.regex-cheat-sheet", slug: "regex-cheat-sheet", name: "Regex Cheat Sheet with Ready Patterns", icon: "BookOpen", popularity: 40, generator: true,
    summary: "Regex syntax in plain words, plus ready patterns for email, Indian mobile, PIN code, PAN, IFSC, dates and colours.",
    tags: ["regex", "regular expression", "pattern", "validation", "cheat sheet"], aliases: ["regex cheat sheet", "regex for mobile number", "regex for email", "pan card regex", "regular expression list"],
    faq: [["How do I try a pattern?", "Copy it into the Regex Tester with some sample text."]],
    related: ["developer.regex-tester", "text.find-replace", "calculators.pan-validator"],
  }),
  text({
    id: "developer.docker-cheat-sheet", slug: "docker-cheat-sheet", name: "Docker Commands Cheat Sheet", icon: "BookOpen", popularity: 38, generator: true,
    summary: "Searchable Docker commands for images, containers, volumes, networks, Compose and clean-up, with Dockerfile basics.",
    tags: ["docker", "containers", "compose", "devops", "cheat sheet"], aliases: ["docker commands", "docker cheat sheet", "docker compose commands", "docker commands list"],
    faq: [["How do I free disk space?", "docker system df shows what is used; docker system prune removes stopped containers and unused data."]],
    related: ["developer.linux-commands", "developer.git-cheat-sheet", "developer.port-numbers"],
  }),
  text({
    id: "developer.ascii-table", slug: "ascii-table", name: "ASCII Table (Decimal, Hex, Octal, Binary)", icon: "Table", popularity: 38, generator: true,
    summary: "Full ASCII table of 128 characters with decimal, hex, octal and binary codes, searchable by letter or number.",
    tags: ["ascii", "character codes", "hex", "binary", "programming"], aliases: ["ascii table", "ascii chart", "ascii value of a", "ascii code", "character code table"],
    faq: [["What is the ASCII value of A?", "65 for A and 97 for a: the lower-case letters are always 32 higher."]],
    related: ["developer.unicode-inspector", "text.text-to-binary", "developer.number-base"],
  }),
  text({
    id: "developer.rsa-key-generator", slug: "rsa-key-generator", name: "RSA & SSH Key Pair Generator", icon: "KeyRound", popularity: 40, generator: true,
    summary: "Create a 2048, 3072 or 4096-bit RSA key pair in PEM and OpenSSH format, made in your browser and never uploaded.",
    tags: ["rsa", "ssh key", "pem", "public key", "private key"], aliases: ["rsa key generator", "ssh key generator", "generate pem key", "public private key generator", "openssh key"],
    faq: [["Is it safe to create a private key here?", "It is made by your browser's built-in crypto and never leaves the page. For important servers, ssh-keygen on your own machine with a passphrase is safer still."]],
    related: ["developer.jwt-generator", "security.password-generator", "security.hash-generator"],
  }),
];

/** Batch N8 (2026-12-22): bespoke timetable, code picture and key viewer, plus the cron builder (TEXT_CONFIGS_N8). */
export const n8Tools: ToolInput[] = [
  custom({
    id: "education.timetable-maker", slug: "timetable-maker", name: "Class Timetable Maker (Printable)", icon: "CalendarRange", popularity: 58,
    summary: "Make a weekly class timetable with periods and breaks, colour-coded subjects, and print or save it as PDF.",
    tags: ["timetable", "schedule", "school", "study plan", "college", "printable"], aliases: ["timetable maker", "class timetable", "school time table", "weekly schedule maker", "class schedule maker"],
    faq: [["Is my timetable saved?", "Yes, in this browser only. Print it or save the PDF to keep a copy elsewhere."], ["Can I change the timings later?", "Yes. Subjects stay in place when you change the start time, period length or break."]],
    related: ["education.study-planner", "date-time.printable-calendar", "education.revision-scheduler"],
    howTo: ["Set the start time, number of periods and break.", "Choose the days and type a subject in each box.", "Print it, save it as PDF or download a CSV for Excel."],
  }),
  custom({
    id: "developer.code-to-image", slug: "code-to-image", name: "Code to Image Converter", icon: "Image", popularity: 40,
    summary: "Turn a code snippet into a clean PNG with syntax colours, line numbers and a backdrop, for posts and slides.",
    tags: ["code screenshot", "snippet", "syntax highlighting", "png", "social media"], aliases: ["code to image", "code screenshot", "carbon code image", "code snippet to png", "beautiful code image"],
    faq: [["Which languages work?", "The colours suit most of them, including JavaScript, Python, Java, C, Go and SQL. No language needs to be chosen."]],
    related: ["image.add-border", "developer.markdown-table", "developer.json-formatter"],
    howTo: ["Paste your code and give it a title.", "Choose a theme, backdrop and text size.", "Download the PNG or copy the image."],
  }),
  custom({
    id: "developer.keycode-viewer", slug: "javascript-keycode-viewer", name: "JavaScript Keycode Viewer", icon: "Keyboard", popularity: 34,
    summary: "Press any key to see its event.key, event.code and keyCode, with a ready JavaScript condition to copy.",
    tags: ["keycode", "javascript", "keyboard event", "event.key", "event.code"], aliases: ["keycode", "javascript key codes", "event.code viewer", "key code finder", "keyboard event viewer"],
    faq: [["key, code or keyCode?", "Use key for the character, code for the physical key. keyCode is deprecated."]],
    related: ["developer.ascii-table", "developer.unicode-inspector", "developer.user-agent"],
    howTo: ["Click the box if it isn't active.", "Press a key or a combination.", "Copy the values or the ready condition."],
  }),
  text({
    id: "developer.cron-generator", slug: "cron-expression-generator", name: "Cron Expression Generator", icon: "CalendarClock", popularity: 42, generator: true,
    summary: "Build a cron schedule by choosing how often, the time and day, with lines for crontab, GitHub Actions and Kubernetes.",
    tags: ["cron", "crontab", "schedule", "github actions", "devops"], aliases: ["cron generator", "crontab generator", "cron expression generator", "cron every 5 minutes", "cron job schedule maker"],
    faq: [["Why does my job run at the wrong time?", "Servers and GitHub Actions usually use UTC. India is 5 hours 30 minutes ahead, so 9:00 am IST is 3:30 am UTC."]],
    related: ["developer.cron-explainer", "developer.linux-commands", "date-time.time-zone"],
  }),
];

/** Batch N10 (2026-12-22): letters, language lists, exam tables and office cheat sheets (TEXT_CONFIGS_N10 in text-12.ts). */
export const n10Tools: ToolInput[] = [
  text({
    id: "business.leave-application", slug: "leave-application-generator", name: "Leave Application Generator", icon: "FileText", popularity: 56, generator: true,
    summary: "Write a leave application for office, school or college in seconds: pick the reason and dates, then copy or download it.",
    tags: ["leave", "application", "letter", "office", "school"], aliases: ["leave application", "leave letter", "sick leave application", "leave application for school", "leave application for office"],
    faq: [["Can I send it by email?", "Yes. Use the subject line as the email subject and leave out the address at the top."]],
    related: ["business.email-templates", "business.resignation-letter", "finance.leave-encashment"],
  }),
  text({
    id: "business.resignation-letter", slug: "resignation-letter-generator", name: "Resignation Letter Generator", icon: "LogOut", popularity: 50, generator: true,
    summary: "Create a polite resignation letter with your last working day worked out from the notice period, ready to copy.",
    tags: ["resignation", "job", "notice period", "letter", "hr"], aliases: ["resignation letter", "resignation letter format", "resign letter", "notice period letter"],
    faq: [["Do I have to give a reason?", "No. A short, polite letter without a reason is perfectly normal."]],
    related: ["date-time.notice-period", "business.cover-letter-builder", "business.leave-application"],
  }),
  text({
    id: "business.email-templates", slug: "formal-email-templates", name: "Formal Email Templates", icon: "Mail", popularity: 44, generator: true,
    summary: "Ready formal emails for job follow-ups, interview thanks, payment reminders, documents, meetings and apologies.",
    tags: ["email", "formal", "office", "job", "template"], aliases: ["formal email format", "professional email template", "follow up email after interview", "payment reminder email"],
    faq: [["Is my text saved?", "No. It is put together in your browser and disappears when you close the page."]],
    related: ["business.leave-application", "business.cover-letter-builder", "web-seo.email-signature"],
  }),
  text({
    id: "language.english-tenses", slug: "english-tenses-chart", name: "English Tenses Chart (12 Tenses, with Hindi)", icon: "BookOpen", popularity: 48, generator: true,
    summary: "All 12 English tenses with examples, structure, use and matching Hindi verb endings, in one searchable chart.",
    tags: ["english grammar", "tenses", "hindi", "spoken english", "school"], aliases: ["tenses chart", "english tenses", "12 tenses", "tense chart in hindi", "tenses with examples"],
    faq: [["How many tenses are there?", "Twelve in the usual school chart: past, present and future, each in four forms."]],
    related: ["language.irregular-verbs", "language.confusing-words", "language.idioms"],
  }),
  text({
    id: "language.confusing-words", slug: "commonly-confused-words", name: "Commonly Confused English Words", icon: "BookOpen", popularity: 38, generator: true,
    summary: "Affect or effect, its or it's, lose or loose: the difference between similar words, with example sentences.",
    tags: ["english", "grammar", "spelling", "vocabulary", "exam"], aliases: ["commonly confused words", "affect vs effect", "its vs it's", "difference between advice and advise"],
    faq: [["Affect or effect?", "Affect is usually the verb and effect the noun: rain affects the match; the effect was clear."]],
    related: ["language.english-tenses", "language.one-word-substitution", "text.duplicate-word-finder"],
  }),
  text({
    id: "language.idioms", slug: "english-idioms-with-hindi-meaning", name: "English Idioms with Hindi Meanings", icon: "BookOpen", popularity: 42, generator: true,
    summary: "Common English idioms with plain meanings and matching Hindi expressions, searchable, for exams and conversation.",
    tags: ["idioms", "vocabulary", "hindi", "ssc", "spoken english"], aliases: ["idioms and phrases", "idioms with hindi meaning", "english idioms list", "muhavare in english"],
    faq: [["Are these useful for SSC and bank exams?", "Yes, idioms like these are often asked in the English section."]],
    related: ["language.one-word-substitution", "language.confusing-words", "education.flashcards"],
  }),
  text({
    id: "language.one-word-substitution", slug: "one-word-substitution", name: "One Word Substitution List", icon: "BookOpen", popularity: 40, generator: true,
    summary: "Important one-word substitutions for SSC, bank and UPSC exams by topic: people, study, fears, government and more.",
    tags: ["ssc", "vocabulary", "english", "competitive exam", "bank exam"], aliases: ["one word substitution", "one word for many words", "one word substitution for ssc"],
    faq: [["How should I revise these?", "Learn one topic at a time, then test yourself with the Flashcards tool."]],
    related: ["language.idioms", "education.flashcards", "language.confusing-words"],
  }),
  text({
    id: "language.hindi-numbers", slug: "hindi-numbers-1-to-100", name: "Hindi Numbers 1 to 100 in Words", icon: "Languages", popularity: 50, generator: true,
    summary: "Hindi counting from 0 to 100 in digits and words, from एक to सौ, with search by number or word.",
    tags: ["hindi", "counting", "ginti", "numbers", "kids"], aliases: ["hindi numbers", "hindi counting", "1 to 100 in hindi", "ginti in hindi", "hindi ginti"],
    faq: [["Why is Hindi counting hard to learn?", "Numbers up to 100 are mostly irregular, so each word is learned separately."]],
    related: ["language.indian-digits", "language.number-to-words", "language.hindi-typing"],
  }),
  text({
    id: "language.travel-phrases", slug: "travel-phrases", name: "Travel Phrases in 5 Languages", icon: "Globe", popularity: 34, generator: true,
    summary: "Hello, thank you, how much and other useful travel phrases in Spanish, French, German, Japanese and Hindi.",
    tags: ["travel", "spanish", "french", "german", "japanese", "phrases"], aliases: ["travel phrases", "basic spanish phrases", "basic french phrases", "basic japanese phrases", "thank you in other languages"],
    faq: [["Are these formal or casual?", "Polite forms that are safe to use with strangers."]],
    related: ["language.romaji-to-kana", "date-time.time-zone", "language.nato-alphabet"],
  }),
  text({
    id: "language.romaji-to-kana", slug: "romaji-to-hiragana-katakana", name: "Romaji to Hiragana & Katakana Converter", icon: "Languages", popularity: 36,
    summary: "Type Japanese in English letters and get hiragana or katakana, with small っ, long vowels and combined sounds.",
    tags: ["japanese", "hiragana", "katakana", "romaji", "jlpt"], aliases: ["romaji to hiragana", "romaji to katakana", "english to hiragana", "japanese converter"],
    faq: [["Does it translate?", "No. It writes the sounds you type in Japanese letters."]],
    related: ["language.travel-phrases", "language.hindi-typing", "text.fancy-text"],
  }),
  text({
    id: "education.greek-alphabet", slug: "greek-alphabet", name: "Greek Alphabet Chart (Maths & Science Uses)", icon: "Sigma", popularity: 36, generator: true,
    summary: "All 24 Greek letters, capital and small, with names and how each is used in maths, physics and statistics.",
    tags: ["greek", "symbols", "maths", "physics", "alpha beta gamma"], aliases: ["greek alphabet", "greek letters", "greek symbols", "alpha beta gamma list"],
    faq: [["What does Σ mean?", "Capital sigma means the sum of; small sigma σ is often the standard deviation."]],
    related: ["education.maths-formulas", "education.physics-formulas", "document.latex-math"],
  }),
  text({
    id: "education.physical-constants", slug: "physical-constants", name: "Physical Constants List", icon: "Atom", popularity: 36, generator: true,
    summary: "Speed of light, Planck, Avogadro, gas and other constants with SI values and units, searchable for quick revision.",
    tags: ["physics", "chemistry", "constants", "jee", "neet"], aliases: ["physical constants", "value of planck constant", "value of g", "avogadro number", "physics constants list"],
    faq: [["Why are some values exact?", "Since 2019 the SI units are defined by fixing these constants."]],
    related: ["education.physics-formulas", "education.si-prefixes", "calculators.moles"],
  }),
  text({
    id: "education.chemical-formulas", slug: "chemical-formulas-list", name: "Chemical Formulas of Common Compounds", icon: "FlaskConical", popularity: 42, generator: true,
    summary: "Common names, formulas and chemical names: baking soda, plaster of Paris, bleaching powder, vitriols and more.",
    tags: ["chemistry", "class 10", "compounds", "formula", "science"], aliases: ["chemical formulas list", "formula of baking soda", "plaster of paris formula", "common chemical names", "chemistry formulas"],
    faq: [["What is the formula of baking soda?", "NaHCO₃, sodium hydrogencarbonate. Washing soda is Na₂CO₃·10H₂O."]],
    related: ["calculators.molar-mass", "education.periodic-table", "calculators.balance-equation"],
  }),
  text({
    id: "education.si-prefixes", slug: "si-prefixes", name: "SI Prefixes Table (Nano to Tera)", icon: "Scale", popularity: 32, generator: true,
    summary: "Metric prefixes from quecto to quetta with powers of ten and examples, including the four added in 2022.",
    tags: ["metric", "units", "nano", "giga", "science"], aliases: ["si prefixes", "metric prefixes", "nano micro milli", "mega giga tera", "power of ten prefixes"],
    faq: [["What comes after tera?", "Peta (10¹⁵), then exa (10¹⁸), zetta, yotta, ronna and quetta."]],
    related: ["calculators.scientific-notation", "converters.data-storage", "education.physical-constants"],
  }),
  text({
    id: "education.indian-states-capitals", slug: "indian-states-and-capitals", name: "Indian States, UTs and Capitals", icon: "Map", popularity: 50, generator: true,
    summary: "All 28 states and 8 union territories of India with their capitals, including winter and summer capitals.",
    tags: ["india", "gk", "states", "capitals", "upsc", "ssc"], aliases: ["states and capitals", "indian states and capitals", "state capitals", "states and capitals of india", "union territories of india", "capital of assam"],
    faq: [["How many states does India have?", "28 states and 8 union territories."]],
    related: ["education.constitution-articles", "education.flashcards", "education.upsc-answer-writing"],
  }),
  text({
    id: "education.constitution-articles", slug: "important-articles-of-indian-constitution", name: "Important Articles of the Constitution", icon: "Landmark", popularity: 46, generator: true,
    summary: "Important articles of the Indian Constitution for UPSC, PSC and SSC, searchable by number, topic or part.",
    tags: ["upsc", "polity", "constitution", "ssc", "gk"], aliases: ["important articles of indian constitution", "article 21", "fundamental rights articles", "polity articles list"],
    faq: [["Which articles are fundamental rights?", "Articles 12 to 35, in Part III."]],
    related: ["education.indian-states-capitals", "education.upsc-answer-writing", "education.upsc-age-eligibility"],
  }),
  text({
    id: "education.squares-cubes", slug: "squares-and-cubes-table", name: "Squares, Cubes and Roots Table", icon: "Table", popularity: 42, generator: true,
    summary: "Squares, cubes, square roots and cube roots for any range, such as 1 to 30, in a table you can download.",
    tags: ["maths", "squares", "cubes", "roots", "aptitude"], aliases: ["squares and cubes", "squares from 1 to 30", "cubes 1 to 20", "square root table", "square table"],
    faq: [["Which ones should I learn?", "Squares up to 30 and cubes up to 15 save the most time in aptitude tests."]],
    related: ["education.multiplication-table", "calculators.exponent-root", "education.maths-drill"],
  }),
  text({
    id: "data.excel-formulas", slug: "excel-formulas-list", name: "Excel Formulas List with Examples", icon: "Sheet", popularity: 54, generator: true,
    summary: "Searchable Excel and Google Sheets formulas with examples: lookups, IF, SUMIFS, text, dates, EMI, FILTER and UNIQUE.",
    tags: ["excel", "google sheets", "vlookup", "office", "job"], aliases: ["excel formulas", "excel formulas list", "vlookup formula", "excel cheat sheet", "google sheets formulas"],
    faq: [["XLOOKUP or VLOOKUP?", "XLOOKUP is easier and safer. Use VLOOKUP only when the file must open in Excel 2019 or older."]],
    related: ["productivity.keyboard-shortcuts", "data.excel-to-csv", "data.csv-to-excel"],
  }),
  text({
    id: "productivity.keyboard-shortcuts", slug: "keyboard-shortcuts", name: "Keyboard Shortcuts List", icon: "Keyboard", popularity: 44, generator: true,
    summary: "Time-saving keyboard shortcuts for Windows, Mac, browsers, Excel and Word, searchable by key or task.",
    tags: ["shortcuts", "windows", "mac", "excel", "productivity"], aliases: ["keyboard shortcuts", "computer shortcut keys", "windows shortcuts", "excel shortcuts", "shortcut keys list"],
    faq: [["How do I take a screenshot of one area?", "Win + Shift + S on Windows, Cmd + Shift + 4 on a Mac."]],
    related: ["data.excel-formulas", "developer.keycode-viewer", "education.typing-test"],
  }),
  text({
    id: "developer.python-cheat-sheet", slug: "python-cheat-sheet", name: "Python Cheat Sheet for Beginners", icon: "Code", popularity: 46, generator: true,
    summary: "Searchable Python examples: lists, dictionaries, strings, loops, functions, files, JSON, errors and environments.",
    tags: ["python", "programming", "coding", "beginner", "interview"], aliases: ["python cheat sheet", "python basics", "python syntax", "python commands list"],
    faq: [["Which Python version is it for?", "Any Python 3. The f-strings need 3.6 or newer."]],
    related: ["developer.sql-cheat-sheet", "developer.json-to-code", "developer.regex-cheat-sheet"],
  }),
  text({
    id: "text.palindrome-anagram", slug: "palindrome-anagram-checker", name: "Palindrome & Anagram Checker", icon: "Type", popularity: 28,
    summary: "Check whether a word or sentence is a palindrome, and whether two texts are anagrams, ignoring spaces and case.",
    tags: ["palindrome", "anagram", "words", "puzzle", "coding"], aliases: ["palindrome checker", "anagram checker", "is it a palindrome"],
    faq: [["Do spaces and commas count?", "No. Only letters and digits are compared."]],
    related: ["text.reverse-text", "text.word-counter", "text.word-frequency"],
  }),
  text({
    id: "text.acronym-generator", slug: "acronym-generator", name: "Acronym Generator", icon: "CaseSensitive", popularity: 28,
    summary: "Turn long names into acronyms, one per line, with or without small words and dots, such as UPSC or U.P.S.C.",
    tags: ["acronym", "abbreviation", "initials", "short form"], aliases: ["acronym generator", "abbreviation maker", "initials generator", "short form maker"],
    faq: [["Are small words included?", "Only if you choose Keep: of, the and and are usually left out."]],
    related: ["text.case-converter", "text.slug-generator", "text.hashtag-formatter"],
  }),
];

/** Batch N9 (2026-12-22): home, money, creator, sleep and study calculators (CALC_CONFIGS_N9 in gap-calcs.ts). */
export const n9Tools: ToolInput[] = [
  calc({
    id: "calculators.gas-cylinder", slug: "lpg-gas-cylinder-calculator", name: "Gas Cylinder Duration Calculator", icon: "Flame", popularity: 40,
    summary: "How many days your LPG cylinder will last from your daily cooking time, with the likely empty date and cost per day.",
    tags: ["lpg", "gas cylinder", "cooking", "home", "kitchen"], aliases: ["gas cylinder calculator", "how long will lpg cylinder last", "lpg calculator", "14.2 kg cylinder days"],
    faq: [["How long does a 14.2 kg cylinder last?", "Around 30–45 days for a family of four that cooks 2–3 burner hours a day."]], related: ["calculators.appliance-energy", "calculators.electricity-bill", "finance.budget-50-30-20"],
  }),
  calc({
    id: "calculators.water-tank", slug: "water-tank-capacity-calculator", name: "Water Tank Capacity Calculator (Litres)", icon: "Droplets", popularity: 44,
    summary: "Litres in a rectangular, round or lying tank from feet, inches, cm or metres, and how many days it lasts your family.",
    tags: ["water tank", "litres", "capacity", "home", "construction"], aliases: ["water tank calculator", "tank capacity in litres", "water tank size calculator", "tank volume calculator"],
    faq: [["How many litres in one cubic foot?", "About 28.3 litres."]], related: ["calculators.volume", "converters.volume", "calculators.bricks"],
  }),
  calc({
    id: "calculators.bricks", slug: "brick-calculator", name: "Brick Calculator for Walls", icon: "BrickWall", popularity: 44,
    summary: "Bricks or blocks, cement bags and sand for a wall, after doors, windows and wastage, for common Indian brick sizes.",
    tags: ["bricks", "construction", "wall", "cement", "sand", "civil"], aliases: ["brick calculator", "how many bricks do i need", "brickwork calculator", "bricks per square metre", "block calculator"],
    faq: [["How many bricks are in 1 m³?", "500 modular bricks (19 × 9 × 9 cm) with a 1 cm joint."]], related: ["calculators.concrete-mix", "calculators.tiles", "calculators.paint"],
  }),
  calc({
    id: "calculators.staircase", slug: "staircase-calculator", name: "Staircase Calculator", icon: "TrendingUp", popularity: 34,
    summary: "Number of steps, exact step height, floor length and slope for a straight staircase, with a comfort check.",
    tags: ["stairs", "construction", "riser", "tread", "home"], aliases: ["stair calculator", "staircase calculator", "riser and tread calculator", "how many steps"],
    faq: [["What is a comfortable step?", "About 15–18 cm high and 25–30 cm deep."]], related: ["calculators.bricks", "calculators.slope-distance", "calculators.concrete-mix"],
  }),
  calc({
    id: "calculators.tv-distance", slug: "tv-viewing-distance-calculator", name: "TV Size & Viewing Distance Calculator", icon: "Monitor", popularity: 40,
    summary: "How far to sit from a 43, 55 or 65-inch TV, or which TV size suits your sofa distance, for HD, 4K and 8K.",
    tags: ["tv", "viewing distance", "screen size", "4k", "living room"], aliases: ["tv viewing distance", "tv size calculator", "how far to sit from 55 inch tv", "best tv size for room"],
    faq: [["How far should I sit from a 55-inch TV?", "Roughly 1.7 to 2.3 metres."]], related: ["calculators.screen-ppi", "calculators.aspect-ratio", "calculators.mobile-data"],
  }),
  calc({
    id: "calculators.curtain-fabric", slug: "curtain-fabric-calculator", name: "Curtain Fabric Calculator", icon: "Ruler", popularity: 30,
    summary: "Metres of fabric to buy for curtains from rod width, length, fullness, fabric width, hems and pattern repeat.",
    tags: ["curtains", "sewing", "fabric", "home decor", "tailoring"], aliases: ["curtain calculator", "how much fabric for curtains", "curtain fabric calculator", "curtain cloth in metres"],
    faq: [["What does fullness mean?", "How gathered the curtain looks: 2× means fabric twice as wide as the rod."]], related: ["converters.length", "calculators.area", "calculators.paint"],
  }),
  calc({
    id: "calculators.party-food", slug: "party-food-calculator", name: "Party Food Quantity Calculator (Indian)", icon: "Utensils", popularity: 38,
    summary: "How much rice, dal, paneer, chicken, rotis, sweets and water to buy for your guests, veg or non-veg.",
    tags: ["party", "catering", "cooking", "guests", "function"], aliases: ["party food calculator", "food quantity for 50 people", "catering calculator", "rice for 100 people", "how much food for party"],
    faq: [["How much rice for 50 people?", "About 4 kg uncooked when rotis and other dishes are served too."]], related: ["calculators.recipe-scaler", "calculators.bill-splitter", "converters.cooking"],
  }),
  calc({
    id: "calculators.mobile-data", slug: "mobile-data-usage-calculator", name: "Mobile Data Usage Calculator", icon: "Smartphone", popularity: 38,
    summary: "Estimate how many GB a day you need for video, reels, music and calls, and whether your data plan is enough.",
    tags: ["data", "gb", "recharge plan", "streaming", "mobile"], aliases: ["data usage calculator", "how much data do i need", "how much data does youtube use", "gb per hour streaming"],
    faq: [["How much data does an hour of video use?", "Roughly 0.7 GB at 480p, 1.5 GB at 720p and 3 GB at 1080p."]], related: ["calculators.download-time", "converters.data-storage", "calculators.video-file-size"],
  }),
  calc({
    id: "calculators.video-file-size", slug: "video-file-size-calculator", name: "Video File Size Calculator", icon: "FileVideo", popularity: 36,
    summary: "Work out a video's size from its length and bitrate, the upload time, and the bitrate that fits a size limit.",
    tags: ["video", "bitrate", "file size", "youtube", "export"], aliases: ["video size calculator", "video file size calculator", "bitrate calculator", "bitrate for 10 mb video"],
    faq: [["What decides the size?", "Bitrate and length. Resolution matters only because it needs a higher bitrate."]], related: ["calculators.download-time", "calculators.cctv-storage", "converters.data-storage"],
  }),
  calc({
    id: "calculators.cctv-storage", slug: "cctv-storage-calculator", name: "CCTV Storage Calculator", icon: "HardDrive", popularity: 36,
    summary: "Hard disk size for CCTV recording from cameras, resolution, H.264 or H.265, frame rate and days to keep.",
    tags: ["cctv", "dvr", "nvr", "hard disk", "security camera"], aliases: ["cctv storage calculator", "cctv hard disk calculator", "dvr storage calculator", "1tb cctv how many days"],
    faq: [["How do I store more days on the same disk?", "Use H.265, lower the frame rate, or record only on motion."]], related: ["calculators.video-file-size", "converters.data-storage", "calculators.download-time"],
  }),
  calc({
    id: "finance.no-cost-emi", slug: "no-cost-emi-calculator", name: "No-Cost EMI Calculator (Real Cost)", icon: "CreditCard", popularity: 48,
    summary: "See what a no-cost EMI really costs after GST on interest, the processing fee and the discount you give up.",
    tags: ["no cost emi", "credit card", "shopping", "gst", "interest"], aliases: ["no cost emi calculator", "is no cost emi really free", "zero cost emi", "credit card emi calculator"],
    faq: [["Is no-cost EMI free?", "Rarely. You usually pay 18% GST on the interest and a processing fee, and miss the cash discount."]], related: ["finance.emi", "finance.credit-card", "finance.flat-vs-reducing"],
  }),
  calc({
    id: "finance.loan-balance-transfer", slug: "home-loan-balance-transfer-calculator", name: "Loan Balance Transfer Calculator", icon: "ArrowLeftRight", popularity: 40,
    summary: "Check whether moving your home loan to a lower rate saves money after fees, and how soon the costs are recovered.",
    tags: ["balance transfer", "home loan", "refinance", "interest rate", "emi"], aliases: ["home loan balance transfer calculator", "loan refinance calculator", "should i transfer my home loan", "balance transfer savings"],
    faq: [["When is it worth it?", "Usually early in the loan, with a rate cut of about 0.5% or more and many years left."]], related: ["finance.emi", "finance.loan-prepayment", "finance.mortgage"],
  }),
  calc({
    id: "finance.hours-of-work", slug: "price-in-work-hours-calculator", name: "Price in Hours of Work Calculator", icon: "Hourglass", popularity: 34,
    summary: "Turn a price into hours and days of your work, using your take-home pay and real working hours, before you buy.",
    tags: ["spending", "saving", "salary", "budget", "impulse buying"], aliases: ["how many hours of work to buy", "price in work hours", "is it worth it calculator", "time cost calculator"],
    faq: [["Why include travel time?", "You give that time up for the job too, so it lowers what an hour really earns."]], related: ["finance.pay-converter", "finance.budget-50-30-20", "finance.subscription-cost"],
  }),
  calc({
    id: "business.overtime-pay", slug: "overtime-calculator", name: "Overtime Pay Calculator", icon: "Clock", popularity: 40,
    summary: "Overtime pay from monthly basic + DA, 26 or 30 days, daily hours and a double or 1.5× overtime rate.",
    tags: ["overtime", "wages", "salary", "hr", "payroll"], aliases: ["overtime calculator", "ot calculator", "overtime pay calculator", "double overtime salary"],
    faq: [["How is the hourly rate found?", "Monthly basic + DA ÷ 26 (or 30) days ÷ 8 hours."]], related: ["date-time.hours-worked", "finance.salary", "finance.leave-encashment"],
  }),
  calc({
    id: "business.youtube-earnings", slug: "youtube-earnings-calculator", name: "YouTube Earnings Calculator", icon: "MonitorPlay", popularity: 50,
    summary: "Estimate monthly and yearly YouTube income from long videos, Shorts and sponsors, using your own RPM.",
    tags: ["youtube", "creator", "rpm", "shorts", "income"], aliases: ["youtube money calculator", "youtube earnings calculator", "youtube income per 1000 views", "youtube shorts earnings"],
    faq: [["What is RPM?", "What you receive per 1,000 views after YouTube takes its share. CPM is what advertisers pay before that."]], related: ["business.ad-metrics", "text.youtube-chapters", "business.freelance-rate"],
  }),
  calc({
    id: "health.caffeine-cutoff", slug: "caffeine-calculator", name: "Caffeine & Sleep Cut-off Calculator", icon: "Coffee", popularity: 38,
    summary: "How much caffeine from tea or coffee is left at bedtime, and the latest time for your last cup.",
    tags: ["caffeine", "coffee", "tea", "sleep", "half-life"], aliases: ["caffeine calculator", "when to stop drinking coffee", "caffeine half life calculator", "coffee before bed"],
    faq: [["How long does caffeine last?", "About half is left after 5 hours and a quarter after 10, though people differ a lot."]], related: ["health.sleep-cycle", "health.sleep-debt", "health.water-intake"],
  }),
  calc({
    id: "health.sleep-debt", slug: "sleep-debt-calculator", name: "Sleep Debt Calculator", icon: "Moon", popularity: 36,
    summary: "Add up the sleep you missed this week, your nightly average and how many nights it takes to catch up.",
    tags: ["sleep", "sleep debt", "rest", "health", "tired"], aliases: ["sleep debt calculator", "how much sleep am i missing", "sleep deficit"],
    faq: [["Can I repay sleep debt?", "Partly. Going to bed an hour earlier for several nights works better than one long lie-in."]], related: ["health.sleep-cycle", "health.caffeine-cutoff", "productivity.habit-tracker"],
  }),
  calc({
    id: "education.reading-planner", slug: "book-reading-planner", name: "Book Reading Planner", icon: "BookOpen", popularity: 34,
    summary: "When you'll finish a book at your reading speed, or how many pages a day you need to finish by a date.",
    tags: ["reading", "books", "study", "pages per day", "planner"], aliases: ["reading time calculator book", "pages per day calculator", "how long to read a book", "finish book by date"],
    faq: [["How do I find my speed?", "Time yourself reading 5 pages, then work out the pages for an hour."]], related: ["education.study-planner", "text.readability", "date-time.add-days"],
  }),
  calc({
    id: "date-time.age-difference", slug: "age-difference-calculator", name: "Age Difference Calculator", icon: "Users", popularity: 46,
    summary: "The exact age gap between two people in years, months and days, and the day one was twice the other's age.",
    tags: ["age gap", "birthday", "couple", "siblings", "dates"], aliases: ["age difference calculator", "age gap calculator", "difference between two birthdays"],
    faq: [["How are months counted?", "By calendar months from the older person's birthday, then the days left over."]], related: ["date-time.age", "date-time.date-difference", "date-time.day-of-week"],
  }),
];
