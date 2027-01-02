import { defineTool } from "../define";
import type { ToolInput } from "../schema";

/** Wave 3 school and college science (configs in src/tool-ui/configs/science.ts). */
const calc = (t: Omit<Parameters<typeof defineTool>[0], "template">) => defineTool({ ...t, template: "calculator" });
const phy = (t: Omit<Parameters<typeof defineTool>[0], "template" | "category" | "group">) => calc({ ...t, category: "calculators", group: "Physics" });
const chem = (t: Omit<Parameters<typeof defineTool>[0], "template" | "category" | "group">) => calc({ ...t, category: "calculators", group: "Chemistry" });

export const scienceTools: ToolInput[] = [
  // ------------------------------------------------------------- physics
  phy({
    id: "calculators.suvat", slug: "kinematics-calculator", name: "Kinematics (SUVAT) Solver",
    summary: "Enter any three of displacement, initial and final velocity, acceleration and time; get the other two.",
    tags: ["suvat", "kinematics", "equations of motion", "physics", "class 9", "class 11"], aliases: ["equations of motion calculator", "suvat calculator", "v = u + at", "free fall calculator", "motion calculator"],
    faq: [["Which equations does it use?", "The three equations of motion for constant acceleration: v = u + at, s = ut + ½at² and v² = u² + 2as."], ["How do I do a free fall question?", "Set u = 0, a = 9.8 and enter the time or the height; leave the rest blank."]],
    related: ["calculators.projectile", "calculators.speed-distance-time", "calculators.force"], icon: "Rocket", popularity: 44,
  }),
  phy({
    id: "calculators.projectile", slug: "projectile-motion-calculator", name: "Projectile Motion Calculator",
    summary: "Range, time of flight and maximum height for a launch speed and angle, from the ground or a height.",
    tags: ["projectile", "range", "trajectory", "physics", "class 11"], aliases: ["projectile range calculator", "trajectory calculator", "time of flight", "maximum height projectile"],
    faq: [["Which angle gives the longest range?", "45° on level ground with no air resistance. From a height, a slightly lower angle goes further."]],
    related: ["calculators.suvat", "calculators.kinetic-energy"], icon: "Orbit", popularity: 38,
  }),
  phy({
    id: "calculators.force", slug: "force-calculator", name: "Force Calculator (F = ma)",
    summary: "Newton's second law: find force, mass or acceleration from the other two.",
    tags: ["force", "newton's second law", "f=ma", "mass", "acceleration"], aliases: ["f = ma calculator", "newton calculator", "acceleration calculator", "mass from force"],
    faq: [["What is 1 newton?", "The force that accelerates 1 kg by 1 m/s². A 100 g apple weighs about 1 N on Earth."]],
    related: ["calculators.suvat", "calculators.work-power"], icon: "Gauge", popularity: 36,
  }),
  phy({
    id: "calculators.kinetic-energy", slug: "kinetic-energy-calculator", name: "Kinetic Energy & Momentum Calculator",
    summary: "Kinetic energy, momentum and potential energy of a moving mass, with its total mechanical energy.",
    tags: ["kinetic energy", "momentum", "potential energy", "physics"], aliases: ["ke calculator", "momentum calculator", "potential energy calculator", "mgh calculator"],
    faq: [["Why does doubling speed quadruple the energy?", "Kinetic energy is ½mv², so it grows with the square of speed. That's why braking distance grows so fast."]],
    related: ["calculators.work-power", "calculators.force"], icon: "Zap", popularity: 34,
  }),
  phy({
    id: "calculators.work-power", slug: "work-power-calculator", name: "Work & Power Calculator",
    summary: "Work done by a force over a distance at any angle, and the power when you know the time.",
    tags: ["work", "power", "joule", "watt", "horsepower"], aliases: ["work done calculator", "power calculator physics", "joules to watts"],
    faq: [["When is no work done?", "When the force is at 90° to the motion, like carrying a bag across a level floor, or when nothing moves."]],
    related: ["calculators.kinetic-energy", "calculators.force"], icon: "Activity", popularity: 30,
  }),
  phy({
    id: "calculators.lens-mirror", slug: "lens-mirror-formula-calculator", name: "Lens & Mirror Formula Calculator",
    summary: "Image distance, magnification and nature of the image for lenses and mirrors, with NCERT sign convention.",
    tags: ["lens formula", "mirror formula", "optics", "magnification", "class 10", "class 12"], aliases: ["mirror formula calculator", "lens formula calculator", "image distance calculator", "1/f = 1/v - 1/u", "magnification calculator"],
    faq: [["Which sign convention is used?", "The Cartesian (New Cartesian) convention used in NCERT: distances to the left of the lens or mirror are negative."], ["Why is u negative?", "The object sits on the left, against the direction of incoming light."]],
    related: ["calculators.snell"], icon: "Focus", popularity: 42,
  }),
  phy({
    id: "calculators.snell", slug: "snells-law-calculator", name: "Snell's Law & Critical Angle",
    summary: "Angle of refraction between two media, the critical angle and whether total internal reflection happens.",
    tags: ["snell's law", "refraction", "critical angle", "total internal reflection", "refractive index"], aliases: ["refraction calculator", "critical angle calculator", "refractive index calculator", "angle of refraction"],
    faq: [["What is total internal reflection?", "When light goes from a denser to a less dense medium above the critical angle, it all reflects back. Optical fibres work this way."]],
    related: ["calculators.lens-mirror"], icon: "Waves", popularity: 30,
  }),
  phy({
    id: "calculators.resistors", slug: "series-parallel-resistor-calculator", name: "Series & Parallel Calculator",
    summary: "Total resistance, capacitance or inductance of components in series and in parallel.",
    tags: ["resistors", "series", "parallel", "capacitors", "inductors", "circuits"], aliases: ["parallel resistor calculator", "equivalent resistance", "capacitors in series", "resistance in parallel"],
    faq: [["Is parallel resistance always smaller?", "Yes, the total is smaller than the smallest resistor, because current gets more paths."]],
    related: ["calculators.ohms-law", "calculators.coulomb"], icon: "Zap", popularity: 40,
  }),
  phy({
    id: "calculators.coulomb", slug: "coulombs-law-calculator", name: "Coulomb's Law Calculator",
    summary: "Electrostatic force between two charges and its direction, in vacuum or another medium.",
    tags: ["coulomb's law", "electrostatics", "charge", "electric force", "class 12"], aliases: ["electrostatic force calculator", "electric force between charges", "coulomb force"],
    faq: [["Why divide by the dielectric constant?", "A medium like water weakens the force between charges by its relative permittivity, about 80 for water."]],
    related: ["calculators.gravitation", "calculators.resistors"], icon: "Magnet", popularity: 26,
  }),
  phy({
    id: "calculators.gravitation", slug: "gravitational-force-calculator", name: "Gravitational Force Calculator",
    summary: "Newton's law of gravitation, with g, escape velocity and orbital speed for the larger mass.",
    tags: ["gravitation", "gravity", "escape velocity", "orbital velocity", "newton"], aliases: ["escape velocity calculator", "universal gravitation", "orbital speed calculator"],
    faq: [["Why is escape velocity the same for every mass?", "It depends only on the planet's mass and radius, √(2GM/r): about 11.2 km/s for Earth."]],
    related: ["calculators.coulomb", "calculators.pendulum"], icon: "Orbit", popularity: 28,
  }),
  phy({
    id: "calculators.half-life", slug: "half-life-calculator", name: "Half-Life & Radioactive Decay",
    summary: "Amount left after a time, decay constant and mean life, with a half-life table. Works for carbon dating and medicines.",
    tags: ["half-life", "radioactive decay", "carbon dating", "decay constant", "nuclear"], aliases: ["radioactive decay calculator", "carbon dating calculator", "decay constant calculator"],
    faq: [["Does it work for drug half-life too?", "Yes: elimination follows the same exponential, so enter the dose and the drug's half-life in hours."]],
    related: ["finance.compound-interest", "calculators.suvat"], icon: "Atom", popularity: 32,
  }),
  phy({
    id: "calculators.density", slug: "density-calculator", name: "Density, Mass & Volume Calculator",
    summary: "Find density, mass or volume from the other two, and whether it floats in water.",
    tags: ["density", "mass", "volume", "float", "sink"], aliases: ["density formula", "mass from density", "volume from density", "g/cm3 calculator"],
    faq: [["Why do things float?", "Anything less dense than water (1 g/cm³) floats; ice at 0.92 g/cm³ floats with about 92% under water."]],
    related: ["calculators.volume", "converters.weight"], icon: "Weight", popularity: 34,
  }),
  phy({
    id: "calculators.wave-speed", slug: "wave-speed-calculator", name: "Wave Speed, Frequency & Wavelength",
    summary: "v = fλ: find wave speed, frequency or wavelength, with period and angular frequency.",
    tags: ["wave", "frequency", "wavelength", "sound", "light"], aliases: ["wavelength calculator", "frequency calculator", "wave equation"],
    faq: [["What's the wavelength of an FM radio station?", "At 100 MHz with light speed 3 × 10⁸ m/s, it's about 3 metres."]],
    related: ["calculators.pendulum", "calculators.snell"], icon: "Waves", popularity: 28,
  }),
  phy({
    id: "calculators.pendulum", slug: "pendulum-calculator", name: "Simple Pendulum Calculator",
    summary: "Period and frequency of a simple pendulum from its length, on Earth, the Moon or Mars.",
    tags: ["pendulum", "period", "oscillation", "shm", "physics"], aliases: ["pendulum period", "time period of pendulum", "seconds pendulum"],
    faq: [["Does the mass matter?", "No. For small swings the period depends only on length and gravity."]],
    related: ["calculators.wave-speed", "calculators.gravitation"], icon: "Hourglass", popularity: 24,
  }),
  phy({
    id: "calculators.specific-heat", slug: "specific-heat-calculator", name: "Heat Energy Calculator (Q = mcΔT)",
    summary: "Heat needed to warm or cool a material, in joules, calories and kWh.",
    tags: ["specific heat", "heat energy", "calorimetry", "q=mcΔt", "thermal"], aliases: ["q = mc delta t", "heat required calculator", "specific heat capacity calculator", "energy to boil water"],
    faq: [["How much energy does a litre of water need to boil?", "From 20 °C: 1 kg × 4,186 × 80 ≈ 335 kJ, about 0.09 kWh, before it starts to boil away."]],
    related: ["calculators.appliance-energy", "converters.temperature"], icon: "Thermometer", popularity: 30,
  }),
  // ------------------------------------------------------------- chemistry
  chem({
    id: "calculators.molar-mass", slug: "molar-mass-calculator", name: "Molar Mass Calculator",
    summary: "Molar mass of any formula, including brackets and hydrates, with each element's percent composition.",
    tags: ["molar mass", "molecular weight", "percent composition", "chemistry", "class 11"], aliases: ["molecular weight calculator", "molecular mass", "percent composition calculator", "gram formula mass"],
    faq: [["Does it handle hydrates and complexes?", "Yes: CuSO4·5H2O, Ca(OH)2 and K4[Fe(CN)6] all work."], ["Which atomic masses are used?", "IUPAC standard atomic weights."]],
    related: ["calculators.moles", "calculators.molarity", "calculators.balance-equation"], icon: "FlaskConical", popularity: 46,
  }),
  chem({
    id: "calculators.moles", slug: "moles-calculator", name: "Grams ↔ Moles ↔ Particles",
    summary: "Convert between mass, moles and number of particles for any formula, plus gas volume at STP.",
    tags: ["mole", "avogadro", "grams to moles", "mole concept", "stoichiometry"], aliases: ["grams to moles", "moles to grams", "avogadro number calculator", "mole concept calculator"],
    faq: [["What is a mole?", "6.022 × 10²³ particles. One mole of a substance weighs its molar mass in grams."]],
    related: ["calculators.molar-mass", "calculators.molarity"], icon: "Atom", popularity: 40,
  }),
  chem({
    id: "calculators.molarity", slug: "molarity-calculator", name: "Molarity Calculator",
    summary: "Molarity from grams and volume, or how many grams to weigh for a target molarity.",
    tags: ["molarity", "concentration", "solution", "mol/l", "lab"], aliases: ["solution preparation calculator", "grams needed for molarity", "concentration calculator chemistry"],
    faq: [["Is molarity the same as molality?", "No. Molarity is moles per litre of solution; molality is moles per kilogram of solvent."]],
    related: ["calculators.dilution", "calculators.molar-mass"], icon: "TestTubes", popularity: 38,
  }),
  chem({
    id: "calculators.dilution", slug: "dilution-calculator", name: "Dilution Calculator (C₁V₁ = C₂V₂)",
    summary: "How much stock solution and solvent to mix for a target concentration and volume.",
    tags: ["dilution", "c1v1", "stock solution", "lab", "concentration"], aliases: ["c1v1 = c2v2 calculator", "stock solution calculator", "dilution factor"],
    faq: [["Do the units need to match?", "Use the same concentration unit for C₁ and C₂ and the same volume unit for V₁ and V₂."]],
    related: ["calculators.molarity", "calculators.ph"], icon: "Beaker", popularity: 34,
  }),
  chem({
    id: "calculators.ph", slug: "ph-calculator", name: "pH Calculator",
    summary: "pH, pOH, [H⁺] and [OH⁻] from any one of them, and whether the solution is acidic or basic.",
    tags: ["ph", "poh", "acid", "base", "hydrogen ion"], aliases: ["ph from concentration", "poh calculator", "hydrogen ion concentration", "acidic or basic"],
    faq: [["What's the pH of 0.01 M HCl?", "HCl is a strong acid, so [H⁺] = 0.01 and pH = 2."]],
    related: ["calculators.dilution", "calculators.molarity"], icon: "Droplet", popularity: 36,
  }),
  chem({
    id: "calculators.ideal-gas", slug: "ideal-gas-law-calculator", name: "Ideal Gas Law (PV = nRT)",
    summary: "Solve for pressure, volume, moles or temperature of a gas from the other three.",
    tags: ["ideal gas law", "pv=nrt", "gas", "pressure", "chemistry"], aliases: ["pv = nrt calculator", "gas law calculator", "molar volume"],
    faq: [["What is the volume of one mole at STP?", "22.4 L at 0 °C and 1 atm (101.325 kPa)."]],
    related: ["calculators.gas-laws", "calculators.moles"], icon: "Wind", popularity: 32,
  }),
  chem({
    id: "calculators.gas-laws", slug: "gas-laws-calculator", name: "Boyle's, Charles's & Combined Gas Law",
    summary: "P₁V₁/T₁ = P₂V₂/T₂: find the missing pressure, volume or temperature when a gas changes state.",
    tags: ["boyle's law", "charles's law", "combined gas law", "gay-lussac", "gas"], aliases: ["boyles law calculator", "charles law calculator", "combined gas law calculator"],
    faq: [["Why must temperature be in kelvin?", "The laws are proportional to absolute temperature. The calculator converts your °C to kelvin for you."]],
    related: ["calculators.ideal-gas"], icon: "Wind", popularity: 28,
  }),
  chem({
    id: "calculators.balance-equation", slug: "chemical-equation-balancer", name: "Chemical Equation Balancer",
    summary: "Balance any chemical equation, including redox and ionic ones, with the smallest whole-number coefficients.",
    tags: ["balance equation", "stoichiometry", "chemistry", "redox", "class 10"], aliases: ["balance chemical equations", "equation balancer", "balancing equations", "redox balancer"],
    faq: [["Can it balance ionic equations?", "Yes. Write charges like Fe^3+ or MnO4^- and it conserves charge as well as atoms."], ["Why does it say more than one way?", "Some equations combine two independent reactions. Split them and balance each one."]],
    related: ["calculators.molar-mass", "calculators.moles"], icon: "Scale", popularity: 48,
  }),
];
