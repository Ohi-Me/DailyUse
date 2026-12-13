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
} as const;

export type TemplateKind = keyof typeof TEMPLATE_TOOL_IDS;
