import { defineTool } from "../define";
import type { ToolInput } from "../schema";

const calc = (t: Omit<Parameters<typeof defineTool>[0], "template" | "category">) => defineTool({ ...t, category: "color-design", template: "calculator", addedAt: "2026-12-14" });

export const designTools: ToolInput[] = [
  calc({
    id: "color-design.palette-generator", slug: "color-palette-generator", name: "Color Palette Generator (Harmonies)",
    summary: "Build complementary, analogous, triadic, tetradic and monochromatic palettes from one colour, with CSS variables.",
    tags: ["palette", "color scheme", "harmony", "complementary"], aliases: ["color scheme generator", "complementary color", "color wheel", "palette maker"],
    faq: [["Which harmony should I use?", "Analogous and monochromatic feel calm; complementary and triadic give strong contrast for accents."]],
    related: ["color-design.tints-shades", "color-design.color-converter"], icon: "Palette", popularity: 58,
  }),
  calc({
    id: "color-design.tints-shades", slug: "tints-and-shades-generator", name: "Tints & Shades Generator (50–950)",
    summary: "Make a 50–950 colour scale from one colour, with contrast checks, CSS variables and a Tailwind theme block.",
    tags: ["tints", "shades", "scale", "tailwind"], aliases: ["color shades generator", "tailwind color palette generator", "lighter darker color"],
    faq: [["Which steps work for text?", "The table shows contrast with white and black; 4.5:1 or more passes WCAG AA for normal text."]],
    related: ["color-design.palette-generator", "color-design.contrast-checker"], icon: "SwatchBook", popularity: 52,
  }),
  calc({
    id: "color-design.gradient-generator", slug: "css-gradient-generator", name: "CSS Gradient Generator",
    summary: "Create linear, radial and conic CSS gradients with two or three colours and a live preview.",
    tags: ["gradient", "css", "background", "linear-gradient"], aliases: ["gradient maker", "css background gradient", "linear gradient generator"],
    faq: [["Do gradients work in all browsers?", "Yes, linear, radial and conic gradients work in every current browser; a solid fallback is included for very old ones."]],
    related: ["color-design.palette-generator", "color-design.glassmorphism-generator"], icon: "Blend", popularity: 54,
  }),
  calc({
    id: "color-design.color-mixer", slug: "color-mixer", name: "Color Mixer",
    summary: "Mix two colours in any proportion, see the steps between them and copy the CSS color-mix().",
    tags: ["mix colors", "blend", "color-mix", "between"], aliases: ["mix two colors", "color blender", "blend colors online"],
    faq: [["Why do the two modes differ?", "sRGB mixing matches CSS color-mix and can look muddy in the middle; linear mixing behaves like light and stays brighter."]],
    related: ["color-design.gradient-generator"], icon: "Droplets", popularity: 40,
  }),
  calc({
    id: "color-design.color-blindness-simulator", slug: "color-blindness-simulator", name: "Color Blindness Simulator (Palette)",
    summary: "See how your colours look with protanopia, deuteranopia, tritanopia and achromatopsia, and which pairs clash.",
    tags: ["color blind", "accessibility", "cvd", "deuteranopia"], aliases: ["color blind test palette", "colorblind simulator", "accessible colors check"],
    faq: [["How accurate is it?", "It uses the Machado 2009 model at full severity, the same model many design tools use. Real vision varies from person to person."]],
    related: ["color-design.contrast-checker", "color-design.palette-generator"], icon: "Focus", popularity: 46,
  }),
  calc({
    id: "color-design.kelvin-to-rgb", slug: "color-temperature-to-rgb", name: "Color Temperature (Kelvin) to RGB",
    summary: "Turn a colour temperature in kelvin into HEX, RGB and HSL, from candlelight to blue sky.",
    tags: ["kelvin", "color temperature", "white balance", "lighting"], aliases: ["kelvin to hex", "kelvin to rgb", "light temperature color"],
    faq: [["What is daylight in kelvin?", "Around 5,500–6,500 K. Warm household bulbs are about 2,700 K."]],
    related: ["color-design.color-converter"], icon: "Sun", popularity: 30,
  }),
  calc({
    id: "color-design.box-shadow-generator", slug: "box-shadow-generator", name: "CSS Box Shadow Generator",
    summary: "Design soft, layered or inset box shadows with a live preview and copy the CSS.",
    tags: ["box-shadow", "css", "shadow", "elevation"], aliases: ["css shadow generator", "box shadow css", "smooth shadow"],
    faq: [["What are layers for?", "Stacking a few shadows with growing blur looks softer and more natural than one big shadow."]],
    related: ["color-design.border-radius-generator", "color-design.glassmorphism-generator"], icon: "Box", popularity: 48,
  }),
  calc({
    id: "color-design.border-radius-generator", slug: "border-radius-generator", name: "CSS Border Radius Generator",
    summary: "Set each corner's radius or make an organic blob shape, with a live preview and CSS.",
    tags: ["border-radius", "css", "rounded corners", "blob"], aliases: ["rounded corners css", "css blob shape", "border radius css"],
    faq: [["How does the blob shape work?", "It uses the eight-value form of border-radius (horizontal / vertical radii) with percentages."]],
    related: ["color-design.box-shadow-generator"], icon: "Circle", popularity: 36,
  }),
  calc({
    id: "color-design.fluid-typography", slug: "css-clamp-generator", name: "Fluid Typography (CSS clamp) Generator",
    summary: "Generate a CSS clamp() font size that scales smoothly between a phone and a desktop width.",
    tags: ["clamp", "fluid", "responsive", "font size"], aliases: ["css clamp calculator", "fluid type calculator", "responsive font size"],
    faq: [["Why rem and not px?", "rem respects the reader's browser font-size setting, which helps accessibility."]],
    related: ["color-design.type-scale", "converters.typography"], icon: "Type", popularity: 38,
  }),
  calc({
    id: "color-design.type-scale", slug: "type-scale-generator", name: "Type Scale Generator",
    summary: "Build a modular type scale from a base size and ratio, with px, rem and CSS variables.",
    tags: ["type scale", "typography", "modular scale", "font sizes"], aliases: ["modular scale calculator", "typography scale", "font size scale"],
    faq: [["Which ratio should I pick?", "1.2–1.25 suits apps and dense pages; 1.333 and up suit marketing pages with big headings."]],
    related: ["color-design.fluid-typography"], icon: "Ratio", popularity: 34,
  }),
  calc({
    id: "color-design.glassmorphism-generator", slug: "glassmorphism-generator", name: "Glassmorphism CSS Generator",
    summary: "Create frosted-glass panels with backdrop blur, transparency and a subtle border, with a live preview.",
    tags: ["glassmorphism", "frosted glass", "backdrop-filter", "css"], aliases: ["frosted glass css", "glass effect css", "backdrop blur generator"],
    faq: [["Does backdrop-filter work everywhere?", "Yes in all current browsers; Safari needs the -webkit- prefix, which is included."]],
    related: ["color-design.box-shadow-generator", "color-design.gradient-generator"], icon: "Sparkles", popularity: 36,
  }),
];
