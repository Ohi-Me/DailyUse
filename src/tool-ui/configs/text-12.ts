/** Batch N10 (2026-12-22): letters, English and Hindi study lists, exam reference tables and office cheat sheets. Merged by ./text.ts. */
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";
import { rowsOf, sheet } from "./text-11";

const textF = (id: string, label: string, def = "", placeholder?: string, width?: "full"): FieldDef => ({ id, label, kind: "text", default: def, placeholder, width });
const numF = (id: string, label: string, def: string, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: def, min, max, step: 1 });
const dateF = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "date", default: def });
const select = (id: string, label: string, options: [string, string][]): FieldDef => ({ id, label, kind: "select", default: options[0][0], options: options.map(([value, l]) => ({ value, label: l })) });

/* ---------- letters ---------- */
const longDate = (s: string | undefined) => {
  const m = (s ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "[date]";
};
const dayCount = (a: string | undefined, b: string | undefined) => Math.round((Date.parse(b ?? "") - Date.parse(a ?? "")) / 86400000) + 1;
const or = (s: string | undefined, blank: string) => s?.trim() || `[${blank}]`;

const REASONS: Record<string, string> = {
  sick: "I am unwell and have been advised to rest", family: "there is a family function that I need to attend", urgent: "an urgent family matter needs my attention",
  marriage: "there is a wedding in my family", exam: "I have an examination to appear for", travel: "I will be travelling out of town for personal work",
};
/** Leave application for an office, school or college. */
export function leaveLetter(v: Record<string, string>): string {
  const n = dayCount(v.from, v.to), one = n === 1, school = v.where !== "office";
  const when = one ? `on ${longDate(v.from)}` : `from ${longDate(v.from)} to ${longDate(v.to)}${n > 1 ? ` (${n} days)` : ""}`;
  const reason = v.reason === "other" ? or(v.other, "your reason") : REASONS[v.reason] ?? REASONS.sick;
  const extra = v.where === "office"
    ? "I will finish my urgent tasks before I leave and hand over anything pending to a colleague."
    : "I will complete the lessons and assignments I miss.";
  return `To\n${v.where === "office" ? "The Manager" : "The Principal"}\n${or(v.org, school ? "School or college name" : "Company name")}\n\nSubject: Application for leave ${when}\n\nRespected Sir/Madam,\n\nI am ${or(v.name, "your name")}${v.role?.trim() ? `, ${v.role.trim()}` : ""}. I request leave ${when}, as ${reason}.\n\n${extra} Kindly grant me leave for ${one ? "this day" : "this period"}.\n\nThank you.\n\nYours ${school ? "obediently" : "sincerely"},\n${or(v.name, "your name")}`;
}

const RESIGN_WHY: Record<string, string> = { none: "", growth: " I have accepted a new opportunity that fits my long-term goals.", study: " I have decided to pursue higher studies.", personal: " I am leaving for personal reasons.", move: " I am relocating to another city." };
export function resignationLetter(v: Record<string, string>): string {
  const start = Date.parse(v.date ?? ""), days = Math.max(0, Math.round(Number(v.notice)) || 0);
  const last = Number.isNaN(start) ? "[last working day]" : longDate(new Date(start + days * 86400000).toISOString().slice(0, 10));
  return `${longDate(v.date)}\n\nTo\n${or(v.boss, "Manager's name")}\n${or(v.org, "Company name")}\n\nSubject: Resignation from the position of ${or(v.role, "your job title")}\n\nDear ${or(v.boss, "Manager's name")},\n\nPlease accept this letter as my formal resignation from the position of ${or(v.role, "your job title")} at ${or(v.org, "Company name")}.${RESIGN_WHY[v.why] ?? ""}\n\n${days ? `As per my ${days}-day notice period, my last working day will be ${last}.` : `I request you to relieve me with effect from ${last}.`} I will do my best to hand over my work smoothly.\n\nThank you for the guidance and the opportunities I have had here. Kindly arrange my full and final settlement, experience letter and relieving letter.\n\nYours sincerely,\n${or(v.name, "Your name")}`;
}

const EMAILS: Record<string, (v: Record<string, string>) => [string, string]> = {
  followup: (v) => [`Following up on my application for ${or(v.topic, "job title")}`, `I hope you are well. I applied for ${or(v.topic, "job title")} recently and would like to know if there is any update.\n\nI am still very interested in the role and can share any further details you need.`],
  thanks: (v) => ["Thank you for the interview", `Thank you for taking the time to speak with me about ${or(v.topic, "job title")}. I enjoyed learning about the work and the team.\n\nOur conversation made me even more interested in the role. Please let me know if you need anything else from me.`],
  payment: (v) => [`Payment reminder: ${or(v.topic, "invoice number")}`, `This is a gentle reminder that the payment for ${or(v.topic, "invoice number")} is still pending on our side.\n\nCould you please tell me when we can expect it? If you have already paid, kindly share the transaction details and ignore this message.`],
  documents: (v) => [`Request for ${or(v.topic, "document name")}`, `I would like to request ${or(v.topic, "document name")}. I need it for my records.\n\nPlease let me know if I have to fill in a form or share any details.`],
  meeting: (v) => [`Meeting request: ${or(v.topic, "topic")}`, `I would like to set up a short meeting to discuss ${or(v.topic, "topic")}. About 30 minutes should be enough.\n\nPlease share a time that suits you this week.`],
  sorry: (v) => [`Apology for ${or(v.topic, "what happened")}`, `I am sorry for ${or(v.topic, "what happened")}. I understand that it caused inconvenience.\n\nI have taken steps to make sure it doesn't happen again. Please tell me if there is anything I can do to put it right.`],
};

/* ---------- study lists ---------- */
const TENSES = rowsOf(`
Simple present :: I write. / She writes. :: V1 (+s/es). Habits and facts. ता है / ती है
Present continuous :: I am writing. :: am/is/are + V-ing. Happening now. रहा है / रही है
Present perfect :: I have written. :: have/has + V3. Done, result matters now. चुका है / लिया है
Present perfect continuous :: I have been writing for two hours. :: have/has been + V-ing + for/since. से … रहा है
Simple past :: I wrote. :: V2. Finished at a past time. लिखा / था
Past continuous :: I was writing. :: was/were + V-ing. In progress in the past. रहा था
Past perfect :: I had written before he came. :: had + V3. The earlier of two past actions. चुका था
Past perfect continuous :: I had been writing for an hour. :: had been + V-ing + for/since. से … रहा था
Simple future :: I will write. :: will + V1. Decisions and predictions. गा / गी / गे
Future continuous :: I will be writing. :: will be + V-ing. In progress in the future. रहा होगा
Future perfect :: I will have written by noon. :: will have + V3. Finished before a future time. चुका होगा
Future perfect continuous :: I will have been writing for an hour. :: will have been + V-ing + for. से … रहा होगा`);

const CONFUSING = rowsOf(`
accept / except :: Please accept my gift. Everyone came except Ravi. :: accept = receive; except = apart from
advice / advise :: She gave me advice. I advise you to rest. :: advice is the noun, advise the verb
affect / effect :: Rain affects the match. The effect was clear. :: affect is usually the verb, effect the noun
all ready / already :: We are all ready. He has already left. :: all ready = all prepared; already = before now
beside / besides :: Sit beside me. Besides tea, we have juice. :: beside = next to; besides = in addition to
borrow / lend :: May I borrow a pen? Can you lend me one? :: borrow = take; lend = give
breath / breathe :: Take a deep breath. Breathe slowly. :: breath is the noun, breathe the verb
compliment / complement :: He paid me a compliment. The colours complement each other. :: compliment = praise; complement = go well with
desert / dessert :: Camels live in the desert. Ice cream is my favourite dessert. :: desert = dry land; dessert = sweet dish
every day / everyday :: I walk every day. These are everyday shoes. :: every day = each day; everyday = ordinary
farther / further :: Delhi is farther. Read further. :: farther = distance; further = more (also used for distance)
fewer / less :: Fewer cars, less traffic. :: fewer for things you count, less for things you don't
its / it's :: The dog wagged its tail. It's raining. :: its = belonging to it; it's = it is / it has
later / latter :: See you later. Of tea and coffee, I prefer the latter. :: later = after; latter = the second of two
lay / lie :: Lay the book down. I lie on the bed. :: lay needs an object; lie doesn't
loose / lose :: The shirt is loose. Don't lose the key. :: loose = not tight; lose = misplace
practice / practise :: I need practice. I practise daily. :: British: practice is the noun, practise the verb. American: practice for both
principal / principle :: The principal spoke. It's a matter of principle. :: principal = head or main; principle = rule
quiet / quite :: Be quiet. It's quite cold. :: quiet = silent; quite = fairly
stationary / stationery :: The bus was stationary. I bought stationery. :: stationary = not moving; stationery = paper and pens
than / then :: He is taller than me. We ate, then slept. :: than compares; then = next
their / there / they're :: Their house is there. They're home. :: their = belonging to them; there = that place; they're = they are
to / too / two :: Go to school. I want two, too. :: too = also or excessively
weather / whether :: The weather is nice. Ask whether he's coming. :: weather = climate; whether = if
who's / whose :: Who's there? Whose bag is this? :: who's = who is; whose = belonging to whom
your / you're :: Your bag is here. You're late. :: your = belonging to you; you're = you are`);

const IDIOMS = rowsOf(`
A piece of cake :: Very easy :: बाएँ हाथ का खेल
Once in a blue moon :: Very rarely :: कभी-कभार
Break the ice :: Start a friendly conversation :: बातचीत शुरू करना
Hit the nail on the head :: Say exactly the right thing :: सटीक बात कहना
Under the weather :: Slightly ill :: तबीयत ठीक न होना
Spill the beans :: Reveal a secret :: राज़ खोल देना
Let the cat out of the bag :: Reveal a secret by mistake :: भेद खोल देना
Bite the bullet :: Face something unpleasant bravely :: हिम्मत से सामना करना
Burn the midnight oil :: Work or study late at night :: देर रात तक मेहनत करना
Cost an arm and a leg :: Be very expensive :: बहुत महँगा होना
Cut corners :: Do something badly to save time or money :: काम में कंजूसी करना
Add fuel to the fire :: Make a bad situation worse :: आग में घी डालना
Cry over spilt milk :: Worry about what can't be changed :: बीती बात पर पछताना
A blessing in disguise :: Something good that seemed bad :: बुराई में छिपी भलाई
Beat around the bush :: Avoid the main point :: गोल-मोल बातें करना
Turn a blind eye :: Pretend not to notice :: अनदेखी करना
A bed of roses :: An easy, comfortable situation :: फूलों की सेज
Apple of one's eye :: A person loved very much :: आँखों का तारा
At the eleventh hour :: At the last moment :: ऐन मौके पर
Between the devil and the deep sea :: Two equally bad choices :: आगे कुआँ, पीछे खाई
Kill two birds with one stone :: Get two results with one action :: एक पंथ दो काज
Pull someone's leg :: Joke with someone :: मज़ाक करना
Keep an eye on :: Watch carefully :: नज़र रखना
Turn over a new leaf :: Start behaving better :: नई शुरुआत करना
Through thick and thin :: In good and bad times :: सुख-दुख में साथ
The ball is in your court :: It's your turn to decide :: अब फ़ैसला आपके हाथ में है`);

const ONE_WORD = rowsOf(`
People :: Atheist :: One who does not believe in God
People :: Philanthropist :: One who works for the welfare of others
People :: Optimist :: One who looks at the bright side
People :: Pessimist :: One who looks at the dark side
People :: Polyglot :: One who knows many languages
People :: Bibliophile :: One who loves books
People :: Ambidextrous :: Able to use both hands equally well
People :: Teetotaller :: One who never drinks alcohol
People :: Misanthrope :: One who hates people
People :: Connoisseur :: An expert judge in matters of taste
Government :: Democracy :: Government by the people
Government :: Autocracy :: Rule by one person with absolute power
Government :: Oligarchy :: Rule by a small group
Government :: Bureaucracy :: Government by officials
Government :: Anarchy :: Absence of government
Study :: Anthropology :: Study of humankind
Study :: Ornithology :: Study of birds
Study :: Entomology :: Study of insects
Study :: Etymology :: Study of the origin of words
Study :: Numismatics :: Study or collection of coins
Study :: Philately :: Collection of postage stamps
Fears :: Claustrophobia :: Fear of closed spaces
Fears :: Acrophobia :: Fear of heights
Fears :: Hydrophobia :: Fear of water
Fears :: Xenophobia :: Fear or dislike of foreigners
Killing :: Homicide :: Killing of a human being
Killing :: Genocide :: Deliberate killing of a whole people
Killing :: Regicide :: Killing of a king
Things :: Epitaph :: Words written on a tomb
Things :: Panacea :: A cure for all ills
Things :: Autobiography :: Life story written by the person
Things :: Anonymous :: By an unknown author
Things :: Inevitable :: That cannot be avoided
Things :: Illegible :: That cannot be read
Things :: Omnipresent :: Present everywhere
Things :: Unanimous :: Agreed by everyone`);

export const HINDI_NUMBERS = "शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे सौ".split(" ");
const devDigits = (n: number) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[+d]);

const PHRASES: Record<string, [string, string][]> = {
  Spanish: [["Hello", "Hola"], ["Thank you", "Gracias"], ["Please", "Por favor"], ["Excuse me / Sorry", "Perdón"], ["Yes / No", "Sí / No"], ["How much is it?", "¿Cuánto cuesta?"], ["Where is the toilet?", "¿Dónde está el baño?"], ["I don't understand", "No entiendo"], ["Do you speak English?", "¿Habla inglés?"], ["I am vegetarian", "Soy vegetariano / vegetariana"], ["Help!", "¡Ayuda!"], ["Goodbye", "Adiós"]],
  French: [["Hello", "Bonjour"], ["Thank you", "Merci"], ["Please", "S'il vous plaît"], ["Excuse me / Sorry", "Excusez-moi / Pardon"], ["Yes / No", "Oui / Non"], ["How much is it?", "C'est combien ?"], ["Where is the toilet?", "Où sont les toilettes ?"], ["I don't understand", "Je ne comprends pas"], ["Do you speak English?", "Parlez-vous anglais ?"], ["I am vegetarian", "Je suis végétarien / végétarienne"], ["Help!", "Au secours !"], ["Goodbye", "Au revoir"]],
  German: [["Hello", "Hallo"], ["Thank you", "Danke"], ["Please", "Bitte"], ["Excuse me / Sorry", "Entschuldigung"], ["Yes / No", "Ja / Nein"], ["How much is it?", "Wie viel kostet das?"], ["Where is the toilet?", "Wo ist die Toilette?"], ["I don't understand", "Ich verstehe nicht"], ["Do you speak English?", "Sprechen Sie Englisch?"], ["I am vegetarian", "Ich bin Vegetarier / Vegetarierin"], ["Help!", "Hilfe!"], ["Goodbye", "Auf Wiedersehen"]],
  Japanese: [["Hello", "こんにちは (konnichiwa)"], ["Thank you", "ありがとうございます (arigatō gozaimasu)"], ["Please", "お願いします (onegai shimasu)"], ["Excuse me / Sorry", "すみません (sumimasen)"], ["Yes / No", "はい / いいえ (hai / iie)"], ["How much is it?", "いくらですか (ikura desu ka)"], ["Where is the toilet?", "トイレはどこですか (toire wa doko desu ka)"], ["I don't understand", "わかりません (wakarimasen)"], ["Do you speak English?", "英語を話せますか (eigo o hanasemasu ka)"], ["I am vegetarian", "ベジタリアンです (bejitarian desu)"], ["Help!", "助けて (tasukete)"], ["Goodbye", "さようなら (sayōnara)"]],
  Hindi: [["Hello", "नमस्ते (namaste)"], ["Thank you", "धन्यवाद (dhanyavaad)"], ["Please", "कृपया (kripya)"], ["Excuse me / Sorry", "माफ़ कीजिए (maaf keejiye)"], ["Yes / No", "हाँ / नहीं (haan / nahin)"], ["How much is it?", "यह कितने का है? (yah kitne ka hai)"], ["Where is the toilet?", "शौचालय कहाँ है? (shauchaalay kahaan hai)"], ["I don't understand", "मुझे समझ नहीं आया (mujhe samajh nahin aaya)"], ["Do you speak English?", "क्या आप अंग्रेज़ी बोलते हैं? (kya aap angrezi bolte hain)"], ["I am vegetarian", "मैं शाकाहारी हूँ (main shaakaahaari hoon)"], ["Help!", "बचाओ! (bachao)"], ["Goodbye", "फिर मिलेंगे (phir milenge)"]],
};

/* ---------- romaji → kana ---------- */
const KANA: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  const row = (cons: string, kana: string, vowels = "aiueo") => [...kana].forEach((k, i) => { out[cons + vowels[i]] = k; });
  row("", "あいうえお"); row("k", "かきくけこ"); row("s", "さしすせそ"); row("t", "たちつてと"); row("n", "なにぬねの"); row("h", "はひふへほ"); row("m", "まみむめも"); row("y", "やゆよ", "auo"); row("r", "らりるれろ"); row("w", "わを", "ao");
  row("g", "がぎぐげご"); row("z", "ざじずぜぞ"); row("d", "だぢづでど"); row("b", "ばびぶべぼ"); row("p", "ぱぴぷぺぽ");
  Object.assign(out, { shi: "し", chi: "ち", tsu: "つ", fu: "ふ", ji: "じ" });
  const small = (cons: string, base: string, sep: string) => [..."auo"].forEach((v, i) => { out[cons + sep + v] = base + "ゃゅょ"[i]; });
  for (const [c, b] of [["k", "き"], ["g", "ぎ"], ["n", "に"], ["h", "ひ"], ["b", "び"], ["p", "ぴ"], ["m", "み"], ["r", "り"]]) small(c, b, "y");
  small("sh", "し", ""); small("ch", "ち", ""); small("j", "じ", "");
  return out;
})();
/** Hepburn-style romaji to hiragana or katakana. */
export function romajiToKana(text: string, katakana = false): string {
  const s = text.toLowerCase().replace(/[āâ]/g, "aa").replace(/[ūû]/g, "uu").replace(/[ēê]/g, "ee").replace(/[ōô]/g, "ou").replace(/ī/g, "ii");
  let out = "", i = 0;
  while (i < s.length) {
    if (/^([kstcpgdbzjfhrmw])\1/.test(s.slice(i)) || s.startsWith("tch", i)) { out += "っ"; i++; continue; }
    const hit = [3, 2, 1].map((n) => s.slice(i, i + n)).find((k) => Object.hasOwn(KANA, k));
    if (hit) { out += KANA[hit]; i += hit.length; continue; }
    if (s[i] === "n" || (s[i] === "m" && /[bp]/.test(s[i + 1] ?? ""))) { out += "ん"; i += s[i + 1] === "'" ? 2 : 1; continue; }
    out += s[i] === "-" ? "ー" : s[i]; i++;
  }
  return katakana ? out.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)) : out;
}

/* ---------- exam reference ---------- */
const GREEK = rowsOf(`
Α α :: Alpha :: Angles, angular acceleration
Β β :: Beta :: Angles, current gain
Γ γ :: Gamma :: Gamma rays, Lorentz factor
Δ δ :: Delta :: Change in a quantity
Ε ε :: Epsilon :: Permittivity, small quantity
Ζ ζ :: Zeta :: Damping ratio
Η η :: Eta :: Efficiency, viscosity
Θ θ :: Theta :: Angle
Ι ι :: Iota :: Rarely used
Κ κ :: Kappa :: Curvature, dielectric constant
Λ λ :: Lambda :: Wavelength, decay constant
Μ μ :: Mu :: Micro, friction, permeability, mean
Ν ν :: Nu :: Frequency
Ξ ξ :: Xi :: Random variable
Ο ο :: Omicron :: Rarely used
Π π :: Pi :: 3.14159…; capital Π is product
Ρ ρ :: Rho :: Density, resistivity
Σ σ :: Sigma :: Sum; standard deviation, stress
Τ τ :: Tau :: Torque, time constant
Υ υ :: Upsilon :: Rarely used
Φ φ :: Phi :: Flux, golden ratio, phase
Χ χ :: Chi :: Chi-square test, susceptibility
Ψ ψ :: Psi :: Wave function
Ω ω :: Omega :: Ohm; angular velocity`);

const CONSTANTS = rowsOf(`
Speed of light in vacuum :: c = 299,792,458 m/s :: Exact
Planck constant :: h = 6.62607015 × 10⁻³⁴ J·s :: Exact
Elementary charge :: e = 1.602176634 × 10⁻¹⁹ C :: Exact
Avogadro constant :: Nₐ = 6.02214076 × 10²³ /mol :: Exact
Boltzmann constant :: k = 1.380649 × 10⁻²³ J/K :: Exact
Gas constant :: R = 8.314462618 J/(mol·K) :: Exact to these digits
Gravitational constant :: G = 6.6743 × 10⁻¹¹ N·m²/kg² :: Measured
Standard gravity :: g = 9.80665 m/s² :: Defined value
Electron mass :: mₑ = 9.10938 × 10⁻³¹ kg :: Measured
Proton mass :: mₚ = 1.67262 × 10⁻²⁷ kg :: Measured
Neutron mass :: mₙ = 1.67493 × 10⁻²⁷ kg :: Measured
Vacuum permittivity :: ε₀ = 8.85419 × 10⁻¹² F/m :: Measured
Vacuum permeability :: μ₀ = 1.25664 × 10⁻⁶ N/A² :: Measured, about 4π × 10⁻⁷
Coulomb constant :: k = 8.98755 × 10⁹ N·m²/C² :: 1/(4πε₀)
Faraday constant :: F = 96,485.33 C/mol :: Exact to these digits
Stefan–Boltzmann constant :: σ = 5.67037 × 10⁻⁸ W/(m²·K⁴) :: Exact to these digits
Rydberg constant :: R∞ = 1.09737 × 10⁷ /m :: Measured
Bohr radius :: a₀ = 5.29177 × 10⁻¹¹ m :: Measured
Atomic mass unit :: 1 u = 1.66054 × 10⁻²⁷ kg = 931.494 MeV/c² :: Measured
Electronvolt :: 1 eV = 1.602176634 × 10⁻¹⁹ J :: Exact
Standard atmosphere :: 1 atm = 101,325 Pa :: Exact`);

const COMPOUNDS = rowsOf(`
Water :: H₂O :: Drinking, solvent
Common salt :: NaCl :: Sodium chloride
Baking soda :: NaHCO₃ :: Sodium hydrogencarbonate
Washing soda :: Na₂CO₃·10H₂O :: Sodium carbonate decahydrate
Caustic soda :: NaOH :: Sodium hydroxide
Caustic potash :: KOH :: Potassium hydroxide
Quicklime :: CaO :: Calcium oxide
Slaked lime :: Ca(OH)₂ :: Calcium hydroxide
Limestone, marble, chalk :: CaCO₃ :: Calcium carbonate
Bleaching powder :: CaOCl₂ :: Calcium oxychloride
Gypsum :: CaSO₄·2H₂O :: Calcium sulphate dihydrate
Plaster of Paris :: CaSO₄·½H₂O :: Calcium sulphate hemihydrate
Blue vitriol :: CuSO₄·5H₂O :: Copper(II) sulphate pentahydrate
Green vitriol :: FeSO₄·7H₂O :: Iron(II) sulphate heptahydrate
Epsom salt :: MgSO₄·7H₂O :: Magnesium sulphate heptahydrate
Potash alum :: KAl(SO₄)₂·12H₂O :: Purifying water
Hydrochloric acid :: HCl :: Stomach acid
Sulphuric acid :: H₂SO₄ :: Car batteries, fertiliser
Nitric acid :: HNO₃ :: Fertiliser, explosives
Vinegar :: CH₃COOH :: Dilute acetic (ethanoic) acid
Ammonia :: NH₃ :: Fertiliser, cleaning
Laughing gas :: N₂O :: Nitrous oxide
Marsh gas :: CH₄ :: Methane
Alcohol in drinks :: C₂H₅OH :: Ethanol
Glucose :: C₆H₁₂O₆ :: Sugar in blood
Table sugar :: C₁₂H₂₂O₁₁ :: Sucrose
Urea :: CO(NH₂)₂ :: Fertiliser
Rust :: Fe₂O₃·xH₂O :: Hydrated iron(III) oxide
Sand :: SiO₂ :: Silicon dioxide
Hydrogen peroxide :: H₂O₂ :: Antiseptic, bleach
Ozone :: O₃ :: Absorbs ultraviolet light`);

const PREFIXES = rowsOf(`
quetta (Q) :: 10³⁰ :: Added in 2022
ronna (R) :: 10²⁷ :: Added in 2022
yotta (Y) :: 10²⁴ :: 1 followed by 24 zeros
zetta (Z) :: 10²¹ :: World data is counted in zettabytes
exa (E) :: 10¹⁸ :: Exabyte
peta (P) :: 10¹⁵ :: Petabyte
tera (T) :: 10¹² :: Lakh crore, terabyte
giga (G) :: 10⁹ :: 100 crore, gigahertz
mega (M) :: 10⁶ :: 10 lakh, megapixel
kilo (k) :: 10³ :: Thousand, kilogram
hecto (h) :: 10² :: Hundred, hectare
deca (da) :: 10¹ :: Ten
deci (d) :: 10⁻¹ :: Decibel
centi (c) :: 10⁻² :: Centimetre
milli (m) :: 10⁻³ :: Millilitre
micro (µ) :: 10⁻⁶ :: Micrometre
nano (n) :: 10⁻⁹ :: Nanometre, chip sizes
pico (p) :: 10⁻¹² :: Picofarad
femto (f) :: 10⁻¹⁵ :: Size of a nucleus
atto (a) :: 10⁻¹⁸ :: Attosecond pulses
zepto (z) :: 10⁻²¹ :: Very rare in daily use
yocto (y) :: 10⁻²⁴ :: Very rare in daily use
ronto (r) :: 10⁻²⁷ :: Added in 2022
quecto (q) :: 10⁻³⁰ :: Added in 2022`);

const STATES = rowsOf(`
Andhra Pradesh :: Amaravati :: State
Arunachal Pradesh :: Itanagar :: State
Assam :: Dispur :: State
Bihar :: Patna :: State
Chhattisgarh :: Raipur (Nava Raipur) :: State
Goa :: Panaji :: State
Gujarat :: Gandhinagar :: State
Haryana :: Chandigarh :: State
Himachal Pradesh :: Shimla (winter: Dharamshala) :: State
Jharkhand :: Ranchi :: State
Karnataka :: Bengaluru :: State
Kerala :: Thiruvananthapuram :: State
Madhya Pradesh :: Bhopal :: State
Maharashtra :: Mumbai (winter: Nagpur) :: State
Manipur :: Imphal :: State
Meghalaya :: Shillong :: State
Mizoram :: Aizawl :: State
Nagaland :: Kohima :: State
Odisha :: Bhubaneswar :: State
Punjab :: Chandigarh :: State
Rajasthan :: Jaipur :: State
Sikkim :: Gangtok :: State
Tamil Nadu :: Chennai :: State
Telangana :: Hyderabad :: State
Tripura :: Agartala :: State
Uttar Pradesh :: Lucknow :: State
Uttarakhand :: Dehradun (summer: Gairsain) :: State
West Bengal :: Kolkata :: State
Andaman and Nicobar Islands :: Sri Vijaya Puram (Port Blair) :: Union territory
Chandigarh :: Chandigarh :: Union territory
Dadra and Nagar Haveli and Daman and Diu :: Daman :: Union territory
Delhi (NCT) :: New Delhi :: Union territory
Jammu and Kashmir :: Srinagar (winter: Jammu) :: Union territory
Ladakh :: Leh :: Union territory
Lakshadweep :: Kavaratti :: Union territory
Puducherry :: Puducherry :: Union territory`);

const ARTICLES = rowsOf(`
Article 1 :: Name and territory of the Union :: Union and its territory
Article 3 :: Forming new states and changing boundaries :: Union and its territory
Article 13 :: Laws that violate fundamental rights are void :: Fundamental rights
Article 14 :: Equality before the law :: Fundamental rights
Article 15 :: No discrimination on religion, race, caste, sex or birthplace :: Fundamental rights
Article 16 :: Equal opportunity in public employment :: Fundamental rights
Article 17 :: Abolition of untouchability :: Fundamental rights
Article 18 :: Abolition of titles :: Fundamental rights
Article 19 :: Freedom of speech, assembly, movement and others :: Fundamental rights
Article 20 :: Protection in respect of conviction for offences :: Fundamental rights
Article 21 :: Right to life and personal liberty :: Fundamental rights
Article 21A :: Free and compulsory education, ages 6 to 14 :: Fundamental rights
Article 22 :: Protection against arrest and detention :: Fundamental rights
Article 23 :: Ban on human trafficking and forced labour :: Fundamental rights
Article 24 :: Ban on child labour in factories and hazardous work :: Fundamental rights
Article 25 :: Freedom of conscience and religion :: Fundamental rights
Article 29 :: Protection of the interests of minorities :: Fundamental rights
Article 30 :: Minorities' right to run educational institutions :: Fundamental rights
Article 32 :: Right to constitutional remedies (writs, Supreme Court) :: Fundamental rights
Article 39A :: Equal justice and free legal aid :: Directive principles
Article 40 :: Organisation of village panchayats :: Directive principles
Article 44 :: Uniform civil code :: Directive principles
Article 48A :: Protection of the environment and wildlife :: Directive principles
Article 50 :: Separation of the judiciary from the executive :: Directive principles
Article 51A :: Fundamental duties :: Fundamental duties
Article 52 :: The President of India :: Union executive
Article 61 :: Impeachment of the President :: Union executive
Article 72 :: President's power to pardon :: Union executive
Article 74 :: Council of Ministers to advise the President :: Union executive
Article 76 :: Attorney General of India :: Union executive
Article 79 :: Constitution of Parliament :: Parliament
Article 108 :: Joint sitting of both Houses :: Parliament
Article 110 :: Definition of a Money Bill :: Parliament
Article 112 :: Annual financial statement (Budget) :: Parliament
Article 123 :: President's power to issue ordinances :: Union executive
Article 124 :: Establishment of the Supreme Court :: Judiciary
Article 143 :: Advisory jurisdiction of the Supreme Court :: Judiciary
Article 148 :: Comptroller and Auditor General (CAG) :: Union
Article 153 :: Governors of states :: State executive
Article 161 :: Governor's power to pardon :: State executive
Article 213 :: Governor's power to issue ordinances :: State executive
Article 214 :: High Courts for states :: Judiciary
Article 226 :: High Courts' power to issue writs :: Judiciary
Article 243 :: Panchayats, definitions :: Local government
Article 280 :: Finance Commission :: Finance
Article 300A :: Right to property (a legal right) :: Finance and property
Article 312 :: All-India Services :: Services
Article 315 :: Public Service Commissions (UPSC and state) :: Services
Article 324 :: Election Commission :: Elections
Article 326 :: Elections on the basis of adult suffrage :: Elections
Article 343 :: Official language of the Union :: Language
Article 352 :: National emergency :: Emergency
Article 356 :: President's rule in a state :: Emergency
Article 360 :: Financial emergency :: Emergency
Article 368 :: Amendment of the Constitution :: Amendment`);

/* ---------- office and code cheat sheets ---------- */
const EXCEL = rowsOf(`
Lookup :: =XLOOKUP(A2, D:D, E:E, "Not found") :: Find A2 in column D and return column E
Lookup :: =VLOOKUP(A2, D:F, 3, FALSE) :: Older lookup; FALSE means an exact match
Lookup :: =INDEX(E:E, MATCH(A2, D:D, 0)) :: Lookup that works in any direction
Logic :: =IF(B2>=40, "Pass", "Fail") :: One condition
Logic :: =IFS(B2>=90,"A", B2>=75,"B", TRUE,"C") :: Several conditions
Logic :: =IFERROR(A2/B2, "") :: Hide errors such as #DIV/0!
Logic :: =AND(A2>0, B2>0) :: True if all are true; OR() for any
Sum and count :: =SUMIF(A:A, "Pune", C:C) :: Add C where A is Pune
Sum and count :: =SUMIFS(C:C, A:A, "Pune", B:B, ">100") :: Add with several conditions
Sum and count :: =COUNTIF(A:A, "Yes") :: Count matching cells
Sum and count :: =COUNTA(A:A) :: Count cells that aren't empty
Sum and count :: =AVERAGEIF(A:A, "Pune", C:C) :: Average with a condition
Sum and count :: =SUBTOTAL(9, C2:C100) :: Sum of the rows left by a filter
Text :: =TRIM(A2) :: Remove extra spaces
Text :: =A2 & " " & B2 :: Join text
Text :: =TEXTJOIN(", ", TRUE, A2:A10) :: Join many cells with commas
Text :: =LEFT(A2, 3) :: First 3 letters; RIGHT and MID also work
Text :: =PROPER(A2) :: Capitalise Each Word; UPPER and LOWER too
Text :: =SUBSTITUTE(A2, "-", "") :: Replace text
Dates :: =TODAY() :: Today's date
Dates :: =DATEDIF(A2, TODAY(), "Y") :: Age in full years
Dates :: =NETWORKDAYS(A2, B2) :: Working days between two dates
Dates :: =EOMONTH(A2, 0) :: Last day of the month
Dates :: =TEXT(A2, "dd-mmm-yyyy") :: Format a date as text
Maths :: =ROUND(A2, 2) :: Round to 2 decimals
Maths :: =(B2-A2)/A2 :: Percentage change (format as %)
Maths :: =PMT(9%/12, 60, -500000) :: EMI for ₹5 lakh, 9%, 5 years
Lists :: =UNIQUE(A2:A100) :: Values without repeats
Lists :: =SORT(A2:C100, 3, -1) :: Sort by column 3, largest first
Lists :: =FILTER(A2:C100, C2:C100>100) :: Only the matching rows
References :: $A$1 :: Locked cell that doesn't move when copied (press F4)`);

const SHORTCUTS = rowsOf(`
Everywhere :: Ctrl + C, Ctrl + X, Ctrl + V :: Copy, cut, paste
Everywhere :: Ctrl + Z, Ctrl + Y :: Undo, redo
Everywhere :: Ctrl + A :: Select all
Everywhere :: Ctrl + F :: Find
Everywhere :: Ctrl + S, Ctrl + P :: Save, print
Everywhere :: Ctrl + Backspace :: Delete the whole word before the cursor
Windows :: Win + V :: Clipboard history
Windows :: Win + Shift + S :: Screenshot of an area
Windows :: Win + D :: Show the desktop
Windows :: Win + E :: Open File Explorer
Windows :: Win + L :: Lock the computer
Windows :: Win + . :: Emoji panel
Windows :: Win + Left or Right :: Snap the window to half the screen
Windows :: Alt + Tab :: Switch windows
Windows :: Ctrl + Shift + Esc :: Task Manager
Windows :: Win + H :: Voice typing
Mac :: Cmd + Space :: Spotlight search
Mac :: Cmd + Shift + 4 :: Screenshot of an area
Mac :: Cmd + Tab :: Switch apps
Mac :: Cmd + Option + Esc :: Force quit
Mac :: Ctrl + Cmd + Space :: Emoji panel
Browser :: Ctrl + T, Ctrl + W :: New tab, close tab
Browser :: Ctrl + Shift + T :: Reopen the closed tab
Browser :: Ctrl + L :: Go to the address bar
Browser :: Ctrl + Shift + N :: Private window (Chrome, Edge)
Browser :: Ctrl + Tab :: Next tab
Excel :: Ctrl + Arrow :: Jump to the edge of the data
Excel :: Ctrl + Shift + L :: Turn filters on or off
Excel :: Ctrl + ; :: Insert today's date
Excel :: Alt + = :: AutoSum
Excel :: F2 :: Edit the cell
Excel :: F4 :: Lock the reference with $ (while editing)
Excel :: Ctrl + T :: Make a table
Word :: Ctrl + B, Ctrl + I, Ctrl + U :: Bold, italic, underline
Word :: Ctrl + K :: Insert a link
Word :: Ctrl + Enter :: Page break
Word :: Shift + F3 :: Change upper or lower case`);

const PYTHON = rowsOf(`
Basics :: name = input("Name: ") :: Read text; use int(input()) for a number
Basics :: print(f"Hi {name}, {3.14159:.2f}") :: f-string with 2 decimals
Basics :: a, b = b, a :: Swap two values
Basics :: x if ok else y :: One-line if
Lists :: nums = [3, 1, 2]; nums.append(4) :: Create and add
Lists :: nums[0], nums[-1], nums[1:3], nums[::-1] :: First, last, slice, reversed
Lists :: sorted(nums, reverse=True) :: New sorted list; nums.sort() changes it in place
Lists :: [x * 2 for x in nums if x > 1] :: List comprehension
Lists :: sum(nums), len(nums), max(nums) :: Total, count, largest
Dictionaries :: d = {"a": 1}; d.get("b", 0) :: Read with a default
Dictionaries :: for k, v in d.items(): :: Loop over keys and values
Sets :: set(nums) :: Remove duplicates (order isn't kept)
Strings :: "a,b".split(","), "-".join(["a", "b"]) :: Split and join
Strings :: s.strip().lower().replace(" ", "_") :: Clean text
Loops :: for i, x in enumerate(nums, start=1): :: Loop with a counter
Loops :: for a, b in zip(list1, list2): :: Loop over two lists together
Loops :: range(1, 11, 2) :: 1, 3, 5, 7, 9
Functions :: def area(w, h=1): return w * h :: Function with a default value
Functions :: lambda x: x[1] :: Small function, useful as a sort key
Files :: with open("a.txt", encoding="utf-8") as f: text = f.read() :: Read a file safely
Files :: import json; json.load(f), json.dumps(d, indent=2) :: Read and write JSON
Errors :: try: … except ValueError as e: print(e) :: Handle an error
Classes :: class Dog: def __init__(self, name): self.name = name :: Class with a constructor
Useful modules :: from collections import Counter; Counter("hello") :: Count items
Useful modules :: import random; random.choice(nums) :: Random item
Useful modules :: from datetime import date; date.today() :: Today's date
Environment :: python -m venv .venv :: Create a virtual environment
Environment :: pip install requests :: Install a package`);

const letters = (s: string) => s.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]/gu) ?? [];
const SMALL = new Set("a an and the of for in on to by with or at from".split(" "));

export const TEXT_CONFIGS_N10: Record<string, TextConfig> = {
  "business.leave-application": {
    input: null, outputLabel: "Leave application",
    fields: [
      select("where", "For", [["office", "Office"], ["school", "School"], ["college", "College"]]), textF("name", "Your name", "", "Asha Verma"), textF("role", "Job title, or class and roll number", "", "Class 10-B, roll no. 12"), textF("org", "Company, school or college", "", "ABC Public School"),
      select("reason", "Reason", [["sick", "Illness"], ["family", "Family function"], ["marriage", "Wedding in the family"], ["urgent", "Urgent family matter"], ["exam", "Examination"], ["travel", "Travel"], ["other", "Other"]]),
      { ...textF("other", "Your reason (I request leave, as …)", "", "I have to visit the passport office", "full"), show: (v) => v.reason === "other" }, dateF("from", "From", "today+1"), dateF("to", "To", "today+2"),
    ],
    run: (_t, v) => v.from && v.to && dayCount(v.from, v.to) < 1 ? { error: "The end date is before the start date." } : { output: leaveLetter(v), note: "Fill in anything in [brackets] before sending. For an email, use the subject line as the subject and leave out the address at the top." },
  },
  "business.resignation-letter": {
    input: null, outputLabel: "Resignation letter",
    fields: [textF("name", "Your name", "", "Asha Verma"), textF("role", "Job title", "", "Software Engineer"), textF("boss", "Manager's name", "", "Mr Sharma"), textF("org", "Company", "", "ABC Pvt Ltd"), dateF("date", "Date of the letter", "today"), numF("notice", "Notice period in days", "30", 0, 365), select("why", "Reason to mention", [["none", "Don't mention one"], ["growth", "New opportunity"], ["study", "Higher studies"], ["personal", "Personal reasons"], ["move", "Relocating"]])],
    run: (_t, v) => ({ output: resignationLetter(v), note: "The last day is the letter's date plus the notice period; check your contract for how it's counted. Tell your manager in person before you send it." }),
  },
  "business.email-templates": {
    input: null, outputLabel: "Email",
    fields: [select("kind", "Email for", [["followup", "Following up on a job application"], ["thanks", "Thanks after an interview"], ["payment", "Payment reminder"], ["documents", "Asking for a document"], ["meeting", "Asking for a meeting"], ["sorry", "Saying sorry"]]), textF("topic", "Job title, invoice, document or topic", "", "Marketing Executive"), textF("to", "To (name)", "", "Ms Rao"), textF("name", "Your name", "", "Asha Verma")],
    run: (_t, v) => { const [subject, body] = (EMAILS[v.kind] ?? EMAILS.followup)(v); return { output: `Subject: ${subject}\n\nDear ${v.to?.trim() || "Sir/Madam"},\n\n${body}\n\nRegards,\n${or(v.name, "Your name")}`, note: "Fill in anything in [brackets], and add one detail of your own so it doesn't read like a template." }; },
  },
  "language.english-tenses": sheet(TENSES, ["Tense", "Example", "Structure and use"], "Tenses", "past, perfect, for/since…", "Use for with a length of time (for two hours) and since with a starting point (since Monday)."),
  "language.confusing-words": sheet(CONFUSING, ["Words", "Examples", "Difference"], "Pairs", "affect, its, than, lose…"),
  "language.idioms": sheet(IDIOMS, ["Idiom", "Meaning", "Hindi"], "Idioms", "easy, secret, आग…"),
  "language.one-word-substitution": sheet(ONE_WORD, ["Topic", "Word", "Meaning"], "Words", "fear, study, government…"),
  "language.hindi-numbers": {
    input: null, fields: [textF("q", "Search", "", "45, पैंतालीस…", "full")],
    run: (_t, v) => { const q = (v.q ?? "").trim(); const rows = HINDI_NUMBERS.map((w, i) => [String(i), devDigits(i), w]).filter((r) => !q || r[0] === q || r[1] === q || r[2].includes(q)); return { stats: [{ label: "Numbers", value: rows.length }], table: { head: ["Number", "Hindi digits", "In words"], rows }, note: "Several numbers have more than one accepted spelling, such as छह / छः." }; },
  },
  "language.travel-phrases": {
    input: null, fields: [select("lang", "Language", Object.keys(PHRASES).map((k) => [k, k]))],
    run: (_t, v) => ({ table: { caption: `Useful phrases in ${v.lang || "Spanish"}`, head: ["English", v.lang || "Spanish"], rows: PHRASES[v.lang] ?? PHRASES.Spanish }, note: "Polite forms you can use with strangers. Where two forms are given, the first is for a man and the second for a woman, or either works." }),
  },
  "language.romaji-to-kana": {
    input: { label: "Japanese in English letters (romaji)", placeholder: "arigatou", sample: "arigatou, gakkou, toukyou, shin'you" },
    fields: [select("to", "Write in", [["hira", "Hiragana"], ["kata", "Katakana"]])], outputLabel: "Kana",
    run: (text, v) => ({ output: romajiToKana(text, v.to === "kata"), note: "Type long vowels as written (toukyou), a double consonant for っ (gakkou), n' before a vowel (shin'you) and - for ー. It writes sounds only: the particles は and へ must be typed ha and he." }),
  },
  "education.greek-alphabet": sheet(GREEK, ["Letter", "Name", "Common use"], "Letters", "angle, density, sigma…"),
  "education.physical-constants": sheet(CONSTANTS, ["Constant", "Value", "Note"], "Constants", "planck, charge, gas…", "Values from the SI and CODATA, rounded where measured. Use the rounded figures your exam paper gives."),
  "education.chemical-formulas": sheet(COMPOUNDS, ["Common name", "Formula", "Chemical name or use"], "Compounds", "soda, lime, acid…"),
  "education.si-prefixes": sheet(PREFIXES, ["Prefix", "Power of ten", "Example or note"], "Prefixes", "nano, giga, 10⁶…"),
  "education.indian-states-capitals": sheet(STATES, ["State or union territory", "Capital", "Type"], "Places", "Assam, Ranchi, union territory…", "28 states and 8 union territories. Some states hold sessions in a second capital, shown in brackets."),
  "education.constitution-articles": sheet(ARTICLES, ["Article", "What it covers", "Part"], "Articles", "21, emergency, rights, writs…", "Important articles for UPSC, state PSC and SSC revision, in short form. Read the official text for exact wording."),
  "education.squares-cubes": {
    input: null, fields: [numF("from", "From", "1", 0, 10000), numF("to", "To", "30", 0, 10000)],
    run: (_t, v) => { const a = Math.max(0, Math.round(Number(v.from) || 0)), b = Math.min(a + 199, Math.max(a, Math.round(Number(v.to) || a))); return { table: { caption: "Squares, cubes and roots", head: ["n", "n²", "n³", "√n", "∛n"], rows: Array.from({ length: b - a + 1 }, (_, i) => { const n = a + i; return [String(n), String(n * n), String(n ** 3), Math.sqrt(n).toFixed(4), Math.cbrt(n).toFixed(4)]; }) }, note: "Shows up to 200 rows at a time. Squares up to 30 and cubes up to 15 are worth learning for aptitude tests." }; },
  },
  "data.excel-formulas": sheet(EXCEL, ["Topic", "Formula", "What it does"], "Formulas", "lookup, date, count, text…", "XLOOKUP, FILTER, UNIQUE and SORT need Excel 2021, Microsoft 365 or Google Sheets."),
  "productivity.keyboard-shortcuts": sheet(SHORTCUTS, ["Where", "Keys", "What it does"], "Shortcuts", "screenshot, excel, tab, mac…", "On a Mac, most Ctrl shortcuts use Cmd instead."),
  "developer.python-cheat-sheet": sheet(PYTHON, ["Topic", "Code", "What it does"], "Snippets", "list, file, loop, json…"),
  "text.palindrome-anagram": {
    input: { label: "Word or sentence", placeholder: "A man, a plan, a canal: Panama", sample: "listen" }, second: { label: "Second text (to check for an anagram)", placeholder: "silent", sample: "silent" },
    run: (text, _v, second) => {
      const a = letters(text), b = letters(second);
      if (!a.length) return {};
      const pal = a.join("") === [...a].reverse().join(""), ana = [...a].sort().join("") === [...b].sort().join("");
      return { stats: [{ label: "Palindrome", value: pal ? "Yes" : "No" }, ...(b.length ? [{ label: "Anagram", value: ana ? "Yes" : "No" }] : []), { label: "Letters", value: a.length }], output: [...text.normalize("NFC")].reverse().join(""), note: "Spaces, punctuation and capitals are ignored. The box shows the text reversed." };
    },
    outputLabel: "Reversed",
  },
  "text.acronym-generator": {
    input: { label: "Names or phrases (one per line)", placeholder: "Union Public Service Commission", sample: "Union Public Service Commission\nState Bank of India\nWorld Health Organization" },
    fields: [select("small", "Small words (of, the, and)", [["skip", "Leave out"], ["keep", "Keep"]]), select("dots", "Style", [["", "UPSC"], [".", "U.P.S.C."]])], outputLabel: "Acronyms",
    run: (text, v) => ({ output: text.split("\n").map((l) => { const w = l.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu) ?? [], use = v.small === "keep" ? w : w.filter((x) => !SMALL.has(x.toLowerCase())); return (use.length ? use : w).map((x) => [...x][0].toUpperCase() + (v.dots ?? "")).join(""); }).join("\n") }),
  },
};
