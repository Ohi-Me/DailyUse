/**
 * Which tools use which shared template. Kept apart from the configs so the loader stays
 * tiny: a template's configs (and their engines) load only with that template's chunk.
 * tests/unit/tool-ui.test.ts checks these lists against the config maps and the registry.
 */
export const TEMPLATE_TOOL_IDS = {
  unit: [
    "converters.weight", "converters.temperature", "converters.area", "converters.volume", "converters.data-storage",
    "converters.speed", "converters.time", "converters.pressure", "converters.energy", "converters.power",
    "converters.angle", "converters.frequency", "converters.fuel-economy",
  ],
  calc: [
    "finance.sip", "finance.compound-interest", "finance.simple-interest", "finance.fd", "finance.rd", "finance.ppf",
    "finance.cagr", "finance.inflation", "finance.gst", "calculators.discount", "calculators.tip", "business.profit-margin",
    "health.bmi", "health.calories", "health.body-fat", "health.ideal-weight", "health.due-date",
    "date-time.age", "date-time.date-difference", "date-time.add-days", "date-time.working-days", "date-time.time-zone",
    "developer.unix-timestamp", "education.cgpa", "education.attendance", "calculators.average", "developer.number-base",
    "color-design.color-converter", "color-design.contrast-checker",
  ],
  text: [
    "text.remove-duplicate-lines",
    "text.sort-lines",
    "text.text-cleaner",
    "text.slug-generator",
    "text.find-replace",
    "text.word-frequency",
    "text.readability",
    "text.compare-lists",
    "text.text-diff",
    "text.reverse-text",
    "text.add-line-numbers",
    "text.remove-line-breaks",
    "text.text-to-binary",
    "text.morse-code",
    "text.caesar-cipher",
    "text.text-repeater",
    "text.lorem-ipsum",
    "developer.json-to-csv",
    "developer.csv-to-json",
    "developer.yaml-json",
    "developer.xml-formatter",
    "developer.url-encode",
    "developer.jwt-decoder",
    "developer.regex-tester",
    "developer.cron-explainer",
    "developer.sql-formatter",
    "developer.json-to-typescript",
    "developer.html-entities",
    "developer.uuid-generator",
    "security.hash-generator",
    "security.password-strength",
    "security.text-encryption",
    "fun.random-number",
    "fun.random-picker",
    "fun.dice-roller",
  ],
  image: [
    "image.png-to-jpg",
    "image.jpg-to-png",
    "image.webp-to-png",
    "image.webp-to-jpg",
    "image.convert-to-webp",
    "image.rotate-flip",
    "image.remove-exif",
    "image.black-and-white",
  ],
} as const;

export type TemplateKind = keyof typeof TEMPLATE_TOOL_IDS;
