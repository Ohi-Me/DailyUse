import type { ToolInput } from "../schema";

export const textTools: ToolInput[] = [
  {
    id: "text.word-counter",
    slug: "word-counter",
    name: "Word Counter",
    summary: "Count words, characters, sentences, paragraphs and reading time.",
    description:
      "Live word and character counter for essays, posts and forms. Shows characters with and without spaces, sentences, paragraphs, and estimated reading and speaking time. Works with Hindi and other scripts.",
    category: "text",
    group: "Analyse",
    tags: ["word count", "character count", "letters", "essay", "reading time"],
    aliases: ["character counter", "letter counter", "count words", "word count tool", "char count", "reading time"],
    verbs: ["count", "measure"],
    input: { kind: "text" },
    output: { kind: "value" },
    processing: "local",
    template: "text-analyze",
    howTo: [
      "Type or paste your text.",
      "Read the live counts beside the editor.",
      "Use the limits to check against a word or character limit.",
    ],
    faqs: [
      {
        q: "How are words counted?",
        a: "A word is a run of letters or numbers, so hyphenated words like well-known count as one word and punctuation is ignored. Scripts without spaces, such as Chinese or Japanese, are counted per character.",
      },
      {
        q: "How is reading time estimated?",
        a: "Reading time assumes 238 words per minute and speaking time assumes 140 words per minute, which are typical adult averages.",
      },
    ],
    related: ["text.case-converter"],
    icon: "TextCursorInput",
    seo: {
      title: "Word Counter – Count Words and Characters Online | DailyUse",
      description:
        "Free live word counter: words, characters with and without spaces, sentences, paragraphs and reading time. Private; text never leaves your browser.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 85,
  },
  {
    id: "text.case-converter",
    slug: "case-converter",
    name: "Case Converter",
    summary: "Change text to UPPER, lower, Title, Sentence, camelCase and more.",
    description:
      "Convert text between upper case, lower case, title case, sentence case, and programmer cases like camelCase, snake_case and kebab-case in one click. Runs instantly in your browser.",
    category: "text",
    secondaryCategories: ["developer"],
    group: "Transform",
    tags: ["case", "uppercase", "lowercase", "title case", "camelcase", "snake case"],
    aliases: [
      "uppercase converter",
      "lowercase converter",
      "title case converter",
      "sentence case",
      "capitalize text",
      "change case",
      "camel case converter",
    ],
    verbs: ["convert", "capitalize", "capitalise", "change"],
    input: { kind: "text" },
    output: { kind: "text" },
    processing: "local",
    template: "text-transform",
    howTo: [
      "Paste your text.",
      "Pick the case you want.",
      "Copy the converted text.",
    ],
    faqs: [
      {
        q: "What is the difference between Title Case and Sentence case?",
        a: "Title Case capitalises the main words of every phrase (short words like 'and' or 'of' stay lower case). Sentence case capitalises only the first letter of each sentence.",
      },
      {
        q: "Does it work with accented letters?",
        a: "Yes. Upper and lower case use Unicode rules, so letters like é and ß are handled correctly.",
      },
    ],
    related: ["text.word-counter"],
    icon: "CaseSensitive",
    seo: {
      title: "Case Converter – UPPER, lower, Title & camelCase | DailyUse",
      description:
        "Convert text to uppercase, lowercase, title case, sentence case, camelCase, snake_case or kebab-case instantly. Free and private, nothing uploaded.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 80,
  },
];
