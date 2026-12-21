/**
 * A hand-written library of reusable AI prompts, grouped by who uses them. Text in [brackets] is a placeholder
 * to replace. Original wording (MIT, part of this project).
 */
export type Persona =
  | "school" | "college" | "exams" | "commerce" | "jobs" | "work" | "teacher" | "parent" | "developer"
  | "business" | "creator" | "language" | "home" | "research";

export const PERSONAS: [Persona, string][] = [
  ["school", "School students (class 6–12)"], ["college", "College: BTech, BSc, MCA, BCom"], ["exams", "UPSC, SSC, banking & entrance exams"],
  ["commerce", "CA, accounts & finance"], ["jobs", "Job seekers & interviews"], ["work", "Office & working professionals"],
  ["teacher", "Teachers & tutors"], ["parent", "Parents & family"], ["developer", "Developers & IT"], ["business", "Shop owners & small business"],
  ["creator", "Creators, marketing & social media"], ["language", "Language learners & translation"], ["home", "Home, money, health & travel"], ["research", "Research, thesis & writing"],
];

export interface LibraryPrompt { persona: Persona; title: string; prompt: string }

const P = (persona: Persona, title: string, prompt: string): LibraryPrompt => ({ persona, title, prompt });

export const PROMPT_LIBRARY: LibraryPrompt[] = [
  // School
  P("school", "Explain a chapter simply", "Explain [chapter/topic] from class [10] [subject] as if I am a student seeing it for the first time. Use simple language, one everyday example, and end with 5 quick questions (with answers hidden at the end) to check I understood."),
  P("school", "Board-exam answer in marks format", "Write a model answer for this [5]-mark board exam question: [question]. Follow the marking scheme style: key points first, a labelled diagram description if needed, and keep it within [120] words. Then list the keywords an examiner looks for."),
  P("school", "Solve a maths problem step by step", "Solve this step by step and explain why each step is done, not only how: [problem]. After solving, give me one similar practice problem with the answer at the end."),
  P("school", "Make a revision timetable", "I have exams starting on [date]. Subjects and how confident I feel (1–5): [list]. I can study [4] hours on school days and [7] on weekends. Make a day-by-day revision plan with breaks, weak subjects earlier, and two full revision days at the end."),
  P("school", "Mnemonics for memorising", "Create easy mnemonics or memory tricks to remember: [list, e.g. order of planets / periodic table group 1]. Make them funny and easy to say, and explain each letter."),
  // College
  P("college", "Understand a concept for engineering", "Explain [concept, e.g. Fourier transform] for a [2nd]-year [BTech ECE] student: intuition first, then the math, then one real application, then the 3 most common exam questions on it."),
  P("college", "Viva / oral exam preparation", "Act as an external examiner taking a viva on [subject/project]. Ask me one question at a time, wait for my answer, grade it out of 10 with the missing points, then ask a harder follow-up."),
  P("college", "Lab report draft", "Draft a lab report for the experiment [name]. Aim, apparatus, theory (short), procedure, observation table headings, sample calculation using [my readings], result and 3 precautions. Keep it in the standard college format."),
  P("college", "Project idea finder", "Suggest 8 final-year project ideas for [branch/course] students interested in [area], doable in [4] months with [budget/skills]. For each: problem, tech stack, what makes it novel, and a rough difficulty level."),
  P("college", "Code explained line by line", "Explain this code line by line for a beginner, then tell me the time complexity and one way to improve it:\n[paste code]"),
  // Exams
  P("exams", "UPSC mains answer (GS)", "Write a UPSC GS Paper [2] answer to: [question]. [250] words. Structure: a 2-line introduction with a fact or definition, a body with sub-headings covering dimensions (social, economic, political, constitutional), a way forward, and a balanced conclusion. Mention relevant Articles, reports or schemes only if you are sure they exist."),
  P("exams", "Evaluate my answer like an examiner", "Evaluate my answer as a strict UPSC/state PSC examiner. Question: [question]. My answer: [paste]. Score it out of [10], then list: what was good, missing dimensions, structure issues, and a rewritten introduction and conclusion."),
  P("exams", "Current affairs to static syllabus", "Link this news topic to the static syllabus for [UPSC prelims and mains]: [news]. Give the related GS papers, background concepts, 5 likely prelims facts to verify from official sources, and 2 possible mains questions."),
  P("exams", "Quick quiz on a topic", "Quiz me on [topic, e.g. Indian Polity – Fundamental Rights] for [SSC/banking/UPSC prelims]. Ask 10 multiple-choice questions one at a time, tell me if I am right after each, and give a short explanation. At the end, list topics I should revise."),
  P("exams", "Study plan till exam day", "Make a realistic study plan for [exam] on [date]. I can give [6] hours a day, I work/study [details]. Include syllabus coverage, revision cycles, weekly mock tests and buffer days. Show it week by week."),
  // Commerce / CA
  P("commerce", "Explain an accounting standard simply", "Explain [Ind AS / AS number or topic, e.g. revenue recognition] in plain language with one numerical example and the journal entries. Mention where students usually make mistakes. Remind me to verify against the latest official standard."),
  P("commerce", "Practice journal entries", "Give me 10 practice transactions for [topic, e.g. partnership admission] with increasing difficulty. Show only the questions first; when I reply 'answers', show the journal entries and ledger impact."),
  P("commerce", "GST / tax concept with example", "Explain [GST concept, e.g. input tax credit on capital goods] with a simple numerical example for a small trader. Note which parts change often so I should check the latest notification."),
  P("commerce", "Ratio analysis interpretation", "Here are a company's figures: [revenue, profit, assets, liabilities, inventory…]. Calculate the key liquidity, profitability, solvency and efficiency ratios, show the formulas, and interpret what they say about the business in 6 bullet points."),
  P("commerce", "Audit checklist", "Create an audit checklist for [area, e.g. inventory / payroll] of a [small manufacturing] company: what to check, documents to ask for, and common red flags."),
  // Jobs
  P("jobs", "Tailor my resume to a job", "Here is my resume: [paste]. Here is the job description: [paste]. Rewrite my summary and bullet points to match the role honestly (don't invent experience). Use action verbs and numbers, and list the keywords I am missing."),
  P("jobs", "Cover letter", "Write a short, specific cover letter for [role] at [company]. My background: [3–4 lines]. Why I want this role: [reason]. Keep it under 220 words, no clichés like 'I am writing to express my interest'."),
  P("jobs", "Mock interview", "Take a mock interview for [role, e.g. data analyst fresher]. Ask one question at a time (mix of HR, technical and situational). After each answer, rate it and suggest a better answer using the STAR method."),
  P("jobs", "Answer 'Tell me about yourself'", "Help me answer 'Tell me about yourself' for a [role] interview. My details: [education, experience, strengths, why this field]. Give a 60–90 second version and a 30 second version."),
  P("jobs", "Negotiate salary politely", "I got an offer for [role] at [CTC]. Market range I found: [range]. My current: [CTC]. Draft a polite email asking for [target] with reasons, and a short script for a phone call."),
  P("jobs", "LinkedIn headline and about", "Write 5 LinkedIn headline options and a 120-word About section for me: [role, skills, achievements, what I want next]. Friendly, professional, keyword-rich."),
  // Work
  P("work", "Turn notes into a professional email", "Turn these rough notes into a clear, polite email to [person/role]. Goal: [what I need]. Keep it short, with a clear subject line and one specific ask.\nNotes: [paste]"),
  P("work", "Meeting notes to action items", "Convert these meeting notes into: a 3-line summary, decisions made, and an action-item table (task, owner, due date).\n[paste notes]"),
  P("work", "Explain a document to me", "Summarise this document in 5 bullet points, then list anything I need to act on, deadlines, and questions I should ask.\n[paste]"),
  P("work", "Excel formula helper", "I have a sheet with columns [A: date, B: name, C: amount…]. I want to [goal, e.g. sum amounts per name per month]. Give me the Excel/Google Sheets formula, explain it, and an alternative using a pivot table."),
  P("work", "Presentation outline", "Create a [10]-slide presentation outline on [topic] for [audience]. For each slide: a title, 3 short bullet points and a suggested visual."),
  P("work", "Reply to a difficult message", "Help me reply to this message calmly and professionally without sounding defensive. I want to [goal].\nMessage: [paste]"),
  // Teacher
  P("teacher", "Lesson plan", "Create a [40]-minute lesson plan on [topic] for class [8]: learning objectives, a hook activity, explanation, group activity, quick assessment and homework. Include one idea for weaker students and one for advanced students."),
  P("teacher", "Question paper with answer key", "Make a [20]-mark question paper on [chapter] for class [9]: [4] MCQs, [3] short answers and [1] long answer, mixed difficulty, then the answer key with marking points."),
  P("teacher", "Explain with an analogy", "Give me 3 different analogies to explain [concept] to [age group] students, each with a short classroom activity."),
  P("teacher", "Feedback on student work", "Give kind, specific feedback on this student's answer for [task]: two strengths, two improvements, and one next step, written so a [13]-year-old understands.\n[paste]"),
  // Parent
  P("parent", "Explain a topic to my child", "My child is [8] years old and asked: '[question]'. Help me explain it in a simple, honest way, with a tiny experiment or example we can do at home."),
  P("parent", "Healthy weekly meal plan", "Plan a week of [vegetarian] meals for a family of [4] with a [child aged 6]. Simple Indian home cooking, under [30] minutes each, with a grocery list. Note: this is general guidance, not medical advice."),
  P("parent", "Screen-time routine", "Help me make a daily routine for my [11]-year-old with school, homework, play, chores and [2] hours of screen time, plus a simple reward system."),
  // Developer
  P("developer", "Code review", "Review this code like a senior engineer: bugs, edge cases, security issues, performance, readability. Rank issues by severity and show fixed code for the top 3.\n[paste code]"),
  P("developer", "Debug an error", "I get this error: [error + stack trace]. Code: [snippet]. Environment: [language/version/framework]. Explain the likely cause, how to confirm it, and the fix. Ask me for anything you need."),
  P("developer", "Write tests", "Write unit tests for this function using [Jest/pytest]. Cover normal cases, edge cases and errors. Explain what each test checks.\n[paste function]"),
  P("developer", "Design a database schema", "Design a database schema for [app, e.g. a clinic booking system]: tables, columns with types, keys, indexes, and the relationships. Then give 3 example queries."),
  P("developer", "Regex with explanation", "Write a regular expression that matches [description], with 5 examples that should match and 5 that shouldn't. Explain each part of the pattern."),
  // Business
  P("business", "Product description", "Write a product description for [product] for my [online store / WhatsApp catalogue]. Key features: [list]. Target buyer: [who]. Give a 40-word version and a 120-word version, plus 5 search keywords."),
  P("business", "Reply to a customer complaint", "A customer wrote: [paste]. Draft a polite reply that apologises, explains what we will do ([action]), and keeps the customer. Keep it warm and short."),
  P("business", "Festival offer post", "Create 5 short offer messages for [Diwali/Eid/Christmas] for my [shop type] in [city]. Offer: [details]. Include one for WhatsApp status, one for Instagram, and one SMS under 160 characters."),
  P("business", "Simple business plan", "Make a one-page business plan for [idea] in [city]: customers, offer, pricing, startup costs, monthly costs, break-even estimate, and 5 risks with how to handle them."),
  P("business", "Price my product", "Help me price [product/service]. My costs: [materials, labour, rent share]. Competitors charge: [range]. Suggest 3 price points with the margin for each and who each one targets."),
  // Creator
  P("creator", "YouTube video script", "Write a [6]-minute YouTube script on [topic] for [audience]: a strong 10-second hook, 3 main points with examples, a call to action, and timestamps. Add 10 title ideas and a description."),
  P("creator", "Instagram caption and hashtags", "Write 3 Instagram caption options for a post about [topic/photo], in a [fun/professional] tone, with a question to drive comments and 15 relevant hashtags (mix of broad and niche)."),
  P("creator", "30-day content calendar", "Create a 30-day content calendar for [brand/niche] on [platforms]: date, post type (reel, carousel, story), topic, hook and goal."),
  P("creator", "Repurpose one idea", "Turn this one idea into: a LinkedIn post, an X thread of 6 posts, an Instagram carousel (8 slides of text), and a 30-second reel script.\nIdea: [paste]"),
  // Language
  P("language", "Translate naturally", "Translate this from [English] to [Hindi/Tamil/Spanish…] so it sounds natural to a native speaker, not word-for-word. Keep names and numbers unchanged, then list any phrases that have no direct translation.\n[paste]"),
  P("language", "Practise conversation", "Be my [French] conversation partner at [A2] level. Talk about [topic]. Keep your replies short, correct my mistakes gently after each message, and introduce one new useful word each time."),
  P("language", "Fix my grammar and explain", "Correct the grammar and spelling in my text. Show the corrected version, then a table of each mistake, the fix, and the rule in one line.\n[paste]"),
  P("language", "Learn vocabulary with stories", "Teach me these 10 [English/German] words through a short story, then quiz me: [word list]."),
  // Home
  P("home", "Monthly budget", "My monthly take-home is [amount]. Fixed costs: [rent, EMIs, fees…]. Help me make a budget with savings of at least [20]%, suggest where I can cut, and an emergency-fund target."),
  P("home", "Trip itinerary", "Plan a [4]-day trip to [place] in [month] for [2 adults], budget [amount], interests [food, nature, history]. Day-by-day plan with travel time, rough costs and one rainy-day alternative."),
  P("home", "Understand a medical report (questions for the doctor)", "Explain in simple words what these test names on my report measure: [list]. Don't diagnose me; instead tell me which questions to ask my doctor. Values: [paste]."),
  P("home", "Write a formal application or complaint", "Write a formal [application/complaint letter] to [the bank / municipality / school principal] about [issue]. Include the facts: [details]. Polite, firm, with a clear request and date."),
  // Research
  P("research", "Literature review outline", "Create a literature review outline on [topic]: main themes, the debates between them, typical methods used, and gaps. Don't invent papers; tell me what kinds of sources to search for and which keywords to use."),
  P("research", "Improve academic writing", "Improve the academic tone and clarity of this paragraph without changing its meaning or adding claims. Show the revised text and a list of changes.\n[paste]"),
  P("research", "Research questions and hypotheses", "Suggest 5 focused research questions and testable hypotheses on [topic] for a [master's] thesis, with the data and method each one would need."),
  P("research", "Explain a statistical test", "I want to compare [groups/variables] with data like [describe]. Which statistical test fits, what are its assumptions, and how do I report the result in APA style?"),
];

/** Prompts for a persona (or all) whose title/text contains every search word. */
export function searchPrompts(query: string, persona: Persona | "all"): LibraryPrompt[] {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const label = Object.fromEntries(PERSONAS) as Record<Persona, string>;
  return PROMPT_LIBRARY.filter((p) => (persona === "all" || p.persona === persona) && words.every((w) => `${p.title} ${p.prompt} ${label[p.persona]}`.toLowerCase().includes(w)));
}
