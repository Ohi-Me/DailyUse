/** Batch N7 (2026-12-22): language, school reference tables and developer cheat sheets. Merged by ./text.ts. */
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const textF = (id: string, label: string, def = "", placeholder?: string, width?: "full"): FieldDef => ({ id, label, kind: "text", default: def, placeholder, width });
const numF = (id: string, label: string, def: string, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: def, min, max, step: 1 });
const toggle = (id: string, label: string, def = "false"): FieldDef => ({ id, label, kind: "toggle", default: def });
const select = (id: string, label: string, options: [string, string][]): FieldDef => ({ id, label, kind: "select", default: options[0][0], options: options.map(([value, l]) => ({ value, label: l })) });

/* ---------- Hindi typing ---------- */
const DEV_CONS: Record<string, string> = {
  ksh: "क्ष", chh: "छ", shr: "श्र", kh: "ख", gh: "घ", ch: "च", jh: "झ", jn: "ज्ञ", Th: "ठ", Dh: "ढ", th: "थ", dh: "ध", ph: "फ", bh: "भ", sh: "श", Sh: "ष", Rh: "ढ़", ng: "ङ्ग",
  k: "क", g: "ग", c: "क", j: "ज", T: "ट", D: "ड", N: "ण", t: "त", d: "द", n: "न", p: "प", b: "ब", m: "म", y: "य", r: "र", R: "ड़", l: "ल", L: "ळ", v: "व", w: "व", s: "स", h: "ह", f: "फ़", z: "ज़", q: "क़", x: "क्स",
};
const DEV_VOWELS: Record<string, [string, string]> = {
  aa: ["आ", "ा"], ai: ["ऐ", "ै"], au: ["औ", "ौ"], ee: ["ई", "ी"], ii: ["ई", "ी"], oo: ["ऊ", "ू"], uu: ["ऊ", "ू"], ou: ["औ", "ौ"], Ri: ["ऋ", "ृ"],
  a: ["अ", ""], A: ["आ", "ा"], i: ["इ", "ि"], I: ["ई", "ी"], u: ["उ", "ु"], U: ["ऊ", "ू"], e: ["ए", "े"], o: ["ओ", "ो"],
};
const pick = <T,>(map: Record<string, T>, s: string, i: number): [string, T] | null => {
  for (let n = 3; n > 0; n--) {
    const k = s.slice(i, i + n);
    if (k.length === n && Object.hasOwn(map, k)) return [k, map[k]];
  }
  return null;
};

/** Phonetic Roman → Devanagari. longFinal: a word-final a/i/u is written long (mera → मेरा, pani → पनी). */
export function romanToDevanagari(text: string, longFinal = true): string {
  return text.replace(/[A-Za-z~]+/g, (raw) => {
    // Capitals carry meaning (T, D, N, R…), but a sentence-style first letter usually doesn't.
    const w = /^[A-Z][a-z]/.test(raw) && !/^(Th|Dh|Sh|Rh|Ri)/.test(raw) ? raw[0].toLowerCase() + raw.slice(1) : raw;
    let out = "", open = false, i = 0;
    while (i < w.length) {
      const sign = i > 0 ? ({ M: "ं", H: "ः", "~": "ँ" } as Record<string, string>)[w[i]] : undefined;
      if (sign) { out += sign; open = false; i++; continue; }
      const v = pick(DEV_VOWELS, w, i);
      if (v) {
        const last = i + v[0].length === w.length;
        const key = longFinal && last && open && /^[aiu]$/.test(v[0]) ? v[0].toUpperCase() : v[0];
        out += DEV_VOWELS[key][open ? 1 : 0];
        open = false; i += v[0].length; continue;
      }
      const c = pick(DEV_CONS, w, i);
      if (!c) { out += w[i++]; open = false; continue; }
      out += (open ? "्" : "") + c[1];
      open = true; i += c[0].length;
    }
    return out;
  }).replace(/\|/g, "।");
}

/* ---------- irregular verbs: base past participle Hindi (underscore = space) ---------- */
const VERBS = (
  "be was/were been होना;beat beat beaten पीटना;become became become बनना;begin began begun शुरू_करना;bite bit bitten काटना;blow blew blown फूँकना;break broke broken तोड़ना;" +
  "bring brought brought लाना;build built built बनाना;buy bought bought खरीदना;catch caught caught पकड़ना;choose chose chosen चुनना;come came come आना;cost cost cost लागत_होना;" +
  "cut cut cut काटना;dig dug dug खोदना;do did done करना;draw drew drawn खींचना;drink drank drunk पीना;drive drove driven चलाना;eat ate eaten खाना;fall fell fallen गिरना;" +
  "feed fed fed खिलाना;feel felt felt महसूस_करना;fight fought fought लड़ना;find found found पाना;fly flew flown उड़ना;forget forgot forgotten भूलना;forgive forgave forgiven माफ़_करना;" +
  "freeze froze frozen जमना;get got got/gotten पाना;give gave given देना;go went gone जाना;grow grew grown बढ़ना;hang hung hung लटकाना;have had had रखना;hear heard heard सुनना;" +
  "hide hid hidden छिपाना;hit hit hit मारना;hold held held पकड़ना;hurt hurt hurt चोट_पहुँचाना;keep kept kept रखना;know knew known जानना;lay laid laid रखना;lead led led नेतृत्व_करना;" +
  "leave left left छोड़ना;lend lent lent उधार_देना;let let let करने_देना;lie lay lain लेटना;lose lost lost खोना;make made made बनाना;mean meant meant मतलब_होना;meet met met मिलना;" +
  "pay paid paid भुगतान_करना;put put put रखना;read read read पढ़ना;ride rode ridden सवारी_करना;ring rang rung बजना;rise rose risen उठना;run ran run दौड़ना;say said said कहना;" +
  "see saw seen देखना;sell sold sold बेचना;send sent sent भेजना;set set set रखना;shake shook shaken हिलाना;shine shone shone चमकना;shoot shot shot गोली_चलाना;show showed shown दिखाना;" +
  "shut shut shut बंद_करना;sing sang sung गाना;sink sank sunk डूबना;sit sat sat बैठना;sleep slept slept सोना;speak spoke spoken बोलना;spend spent spent खर्च_करना;" +
  "spread spread spread फैलाना;stand stood stood खड़ा_होना;steal stole stolen चुराना;swim swam swum तैरना;take took taken लेना;teach taught taught पढ़ाना;tear tore torn फाड़ना;" +
  "tell told told बताना;think thought thought सोचना;throw threw thrown फेंकना;understand understood understood समझना;wake woke woken जागना;wear wore worn पहनना;win won won जीतना;write wrote written लिखना"
).split(";").map((l) => l.split(" ").map((x) => x.replace(/_/g, " ")));

/* ---------- searchable sheets: "Topic :: item :: meaning" per line ---------- */
export type Row3 = [string, string, string];
export const rowsOf = (text: string): Row3[] => text.trim().split("\n").map((l) => l.split(" :: ") as Row3);
export const sheet = (rows: Row3[], head: Row3, label: string, hint: string, note?: string): TextConfig => ({
  input: null,
  fields: [textF("q", "Search", "", hint, "full")],
  run: (_t, v) => {
    const words = (v.q ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    const hit = rows.filter((r) => { const t = r.join(" ").toLowerCase(); return words.every((w) => t.includes(w)); });
    return { stats: [{ label, value: hit.length }], table: { head: [...head], rows: hit }, note: hit.length ? note : "Nothing matches. Try a shorter or different word." };
  },
});

const MATHS = rowsOf(String.raw`
Algebra :: (a + b)² = a² + 2ab + b² :: Square of a sum
Algebra :: (a − b)² = a² − 2ab + b² :: Square of a difference
Algebra :: a² − b² = (a + b)(a − b) :: Difference of squares
Algebra :: (a + b)³ = a³ + 3a²b + 3ab² + b³ :: Cube of a sum
Algebra :: a³ + b³ = (a + b)(a² − ab + b²) :: Sum of cubes
Algebra :: a³ − b³ = (a − b)(a² + ab + b²) :: Difference of cubes
Algebra :: x = (−b ± √(b² − 4ac)) / 2a :: Roots of ax² + bx + c = 0
Algebra :: α + β = −b/a, αβ = c/a :: Sum and product of quadratic roots
Exponents :: aᵐ × aⁿ = aᵐ⁺ⁿ, (aᵐ)ⁿ = aᵐⁿ :: Laws of indices
Logarithms :: log(xy) = log x + log y, log(xⁿ) = n log x :: Laws of logarithms
Sequences :: aₙ = a + (n − 1)d, Sₙ = n/2 [2a + (n − 1)d] :: Arithmetic progression: nth term and sum
Sequences :: aₙ = arⁿ⁻¹, Sₙ = a(rⁿ − 1)/(r − 1) :: Geometric progression: nth term and sum (r ≠ 1)
Sequences :: 1 + 2 + … + n = n(n + 1)/2 :: Sum of the first n whole numbers
Sequences :: 1² + 2² + … + n² = n(n + 1)(2n + 1)/6 :: Sum of the first n squares
Trigonometry :: sin²θ + cos²θ = 1 :: Pythagorean identity
Trigonometry :: 1 + tan²θ = sec²θ, 1 + cot²θ = cosec²θ :: Other Pythagorean identities
Trigonometry :: sin(A ± B) = sin A cos B ± cos A sin B :: Sine of a sum or difference
Trigonometry :: cos(A ± B) = cos A cos B ∓ sin A sin B :: Cosine of a sum or difference
Trigonometry :: sin 2θ = 2 sin θ cos θ, cos 2θ = cos²θ − sin²θ :: Double angle
Trigonometry :: a/sin A = b/sin B = c/sin C = 2R :: Sine rule
Trigonometry :: c² = a² + b² − 2ab cos C :: Cosine rule
Coordinate geometry :: d = √((x₂ − x₁)² + (y₂ − y₁)²) :: Distance between two points
Coordinate geometry :: m = (y₂ − y₁)/(x₂ − x₁) :: Slope of a line
Coordinate geometry :: ((m₁x₂ + m₂x₁)/(m₁ + m₂), (m₁y₂ + m₂y₁)/(m₁ + m₂)) :: Section formula, internal division m₁ : m₂
Mensuration :: Circle: area πr², circumference 2πr :: Circle
Mensuration :: Cylinder: volume πr²h, total surface 2πr(r + h) :: Cylinder
Mensuration :: Cone: volume ⅓πr²h, curved surface πrl :: Cone, l = slant height
Mensuration :: Sphere: volume 4/3 πr³, surface 4πr² :: Sphere
Mensuration :: Triangle: √(s(s − a)(s − b)(s − c)), s = (a + b + c)/2 :: Heron's formula
Statistics :: mean = Σfx / Σf :: Mean of grouped data
Statistics :: mode = 3 median − 2 mean :: Empirical relation
Statistics :: σ = √(Σ(x − x̄)² / n) :: Population standard deviation
Probability :: P(A ∪ B) = P(A) + P(B) − P(A ∩ B) :: Addition rule
Probability :: P(A | B) = P(A ∩ B) / P(B) :: Conditional probability
Counting :: ⁿPᵣ = n!/(n − r)!, ⁿCᵣ = n!/(r!(n − r)!) :: Permutations and combinations
Calculus :: d/dx xⁿ = nxⁿ⁻¹ :: Power rule
Calculus :: d/dx (uv) = u′v + uv′ :: Product rule
Calculus :: d/dx (u/v) = (u′v − uv′)/v² :: Quotient rule
Calculus :: d/dx sin x = cos x, d/dx cos x = −sin x, d/dx tan x = sec²x :: Trig derivatives
Calculus :: d/dx eˣ = eˣ, d/dx ln x = 1/x :: Exponential and logarithm
Calculus :: ∫xⁿ dx = xⁿ⁺¹/(n + 1) + C :: Power rule for integrals (n ≠ −1)
Calculus :: ∫1/x dx = ln|x| + C, ∫eˣ dx = eˣ + C :: Standard integrals
Calculus :: ∫u dv = uv − ∫v du :: Integration by parts`);

const PHYSICS = rowsOf(String.raw`
Motion :: v = u + at :: Velocity after time t at constant acceleration
Motion :: s = ut + ½at² :: Distance covered
Motion :: v² = u² + 2as :: Without time
Motion :: R = u² sin 2θ / g, H = u² sin²θ / 2g :: Projectile range and maximum height
Forces :: F = ma :: Newton's second law
Forces :: p = mv, FΔt = Δp :: Momentum and impulse
Forces :: f = μN :: Friction
Forces :: F = mv²/r :: Centripetal force
Work and energy :: W = Fs cos θ :: Work done
Work and energy :: KE = ½mv², PE = mgh :: Kinetic and potential energy
Work and energy :: P = W/t = Fv :: Power
Gravitation :: F = Gm₁m₂/r² :: Newton's law of gravitation
Gravitation :: g = GM/R², vₑ = √(2GM/R) :: Surface gravity and escape velocity
Rotation :: τ = Iα, L = Iω :: Torque and angular momentum
Oscillations :: T = 2π√(l/g) :: Simple pendulum
Oscillations :: T = 2π√(m/k) :: Mass on a spring
Fluids :: P = P₀ + ρgh :: Pressure at depth h
Fluids :: A₁v₁ = A₂v₂ :: Continuity equation
Fluids :: P + ½ρv² + ρgh = constant :: Bernoulli's equation
Heat :: Q = mcΔT, Q = mL :: Heating, and change of state
Heat :: PV = nRT :: Ideal gas law
Heat :: ΔU = Q − W :: First law of thermodynamics (W done by the gas)
Heat :: η = 1 − T₂/T₁ :: Carnot efficiency (T₁ hot, T₂ cold, in kelvin)
Waves :: v = fλ :: Wave speed
Waves :: f′ = f (v ± vₒ)/(v ∓ vₛ) :: Doppler effect for sound
Electricity :: V = IR :: Ohm's law
Electricity :: P = VI = I²R = V²/R :: Electrical power
Electricity :: Rₛ = R₁ + R₂, 1/Rₚ = 1/R₁ + 1/R₂ :: Resistors in series and parallel
Electricity :: F = kq₁q₂/r² :: Coulomb's law
Electricity :: C = Q/V, U = ½CV² :: Capacitance and stored energy
Magnetism :: F = qvB sin θ, F = BIl sin θ :: Force on a charge and on a wire
Magnetism :: ε = −dΦ/dt :: Faraday's law
Magnetism :: Vₛ/Vₚ = Nₛ/Nₚ :: Transformer
Optics :: 1/v + 1/u = 1/f :: Mirror formula (sign convention)
Optics :: 1/v − 1/u = 1/f :: Lens formula (sign convention)
Optics :: n₁ sin i = n₂ sin r :: Snell's law
Optics :: β = λD/d :: Fringe width in Young's double slit
Modern physics :: E = hf = hc/λ :: Photon energy
Modern physics :: KE = hf − φ :: Photoelectric equation
Modern physics :: λ = h/p :: de Broglie wavelength
Modern physics :: E = mc² :: Mass–energy equivalence
Modern physics :: N = N₀e^(−λt), T½ = 0.693/λ :: Radioactive decay
Modern physics :: Eₙ = −13.6/n² eV :: Hydrogen energy levels`);

const LINUX = rowsOf(String.raw`
Files :: ls -lah :: List all files with sizes and permissions
Files :: cd - :: Go back to the previous folder
Files :: cp -r src/ dest/ :: Copy a folder
Files :: mv old new :: Move or rename
Files :: rm -r folder/ :: Delete a folder (careful: no recycle bin)
Files :: mkdir -p a/b/c :: Create nested folders
Files :: ln -s target link :: Create a symbolic link
Search :: find . -name "*.log" -mtime -7 :: Log files changed in the last 7 days
Search :: grep -rn "text" . :: Search text in all files, with line numbers
Text :: less file.txt :: Read a file page by page (q quits)
Text :: tail -f app.log :: Follow a log as it grows
Text :: sort file | uniq -c | sort -rn :: Count repeated lines
Text :: awk '{print $2}' file :: Print the second column
Text :: sed -i 's/old/new/g' file :: Replace text in a file (GNU sed)
Text :: wc -l file :: Count lines
Permissions :: chmod +x script.sh :: Make a script executable
Permissions :: sudo chown -R user:group folder/ :: Change owner
Processes :: ps aux | grep node :: Find a process
Processes :: kill PID :: Ask a process to stop
Processes :: kill -9 PID :: Force it to stop (last resort)
Processes :: nohup command & :: Keep running after logout
Disk :: df -h :: Free space per disk
Disk :: du -sh * | sort -h :: Size of each item here
System :: free -h :: Memory use
System :: uname -a :: Kernel and architecture
System :: systemctl status nginx :: Check a service
System :: journalctl -u nginx -f :: Follow a service's log
Network :: ss -tulpn :: Which process listens on which port
Network :: curl -I https://example.com :: Show response headers
Network :: ssh user@host :: Log in to a server
Network :: scp file user@host:/path :: Copy a file to a server
Network :: rsync -avz src/ user@host:dest/ :: Sync folders
Archives :: tar -czf out.tar.gz folder/ :: Create a compressed archive
Archives :: tar -xzf file.tar.gz :: Extract one`);

const SQL = rowsOf(String.raw`
Read :: SELECT name, city FROM users WHERE age >= 18 ORDER BY name LIMIT 10; :: Filter, sort and limit
Read :: SELECT DISTINCT city FROM users; :: Unique values
Read :: SELECT * FROM users WHERE name LIKE 'A%'; :: Names starting with A
Read :: SELECT * FROM users WHERE phone IS NULL; :: Missing values (never = NULL)
Read :: SELECT CASE WHEN marks >= 40 THEN 'Pass' ELSE 'Fail' END FROM results; :: If/else in a query
Aggregate :: SELECT city, COUNT(*) FROM users GROUP BY city HAVING COUNT(*) > 5; :: Group, then filter groups
Aggregate :: SELECT AVG(price), MIN(price), MAX(price), SUM(qty) FROM items; :: Aggregate functions
Join :: SELECT u.name, o.total FROM users u INNER JOIN orders o ON o.user_id = u.id; :: Only matching rows
Join :: SELECT u.name FROM users u LEFT JOIN orders o ON o.user_id = u.id WHERE o.id IS NULL; :: Users with no orders
Window :: ROW_NUMBER() OVER (PARTITION BY city ORDER BY score DESC) :: Rank inside each group
Window :: SUM(amount) OVER (ORDER BY day) :: Running total
Window :: LAG(amount) OVER (ORDER BY day) :: Previous row's value
Subquery :: SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp); :: Second-highest salary
Subquery :: WITH t AS (SELECT …) SELECT * FROM t; :: Common table expression
Set :: SELECT a FROM x UNION ALL SELECT a FROM y; :: Stack results (plain UNION removes duplicates)
Write :: INSERT INTO users (name, age) VALUES ('Asha', 21); :: Add a row
Write :: UPDATE users SET age = 22 WHERE id = 1; :: Change rows (always check the WHERE)
Write :: DELETE FROM users WHERE id = 1; :: Delete rows (always check the WHERE)
Tables :: CREATE TABLE users (id INT PRIMARY KEY, name VARCHAR(100) NOT NULL); :: Create a table
Tables :: ALTER TABLE users ADD COLUMN email VARCHAR(255); :: Add a column
Tables :: CREATE INDEX idx_users_city ON users (city); :: Speed up lookups
Tables :: FOREIGN KEY (user_id) REFERENCES users (id) :: Link two tables
Transactions :: BEGIN; … COMMIT; (or ROLLBACK;) :: All or nothing`);

const REGEX = rowsOf(String.raw`
Characters :: . :: Any character except a line break
Characters :: \d \w \s :: Digit, word character, whitespace
Characters :: \D \W \S :: The opposites
Characters :: [abc] [^abc] [a-z] :: One of, none of, a range
Repeats :: * + ? :: 0 or more, 1 or more, 0 or 1
Repeats :: {3} {2,5} {2,} :: Exactly 3, 2 to 5, 2 or more
Repeats :: *? +? :: Lazy: match as little as possible
Position :: ^ $ :: Start and end of the text (or line with the m flag)
Position :: \b :: Word boundary
Groups :: (abc) \1 :: Capture, and refer back to it
Groups :: (?:abc) :: Group without capturing
Groups :: (?<year>\d{4}) :: Named group
Groups :: a|b :: Either
Lookaround :: (?=x) (?!x) :: Lookahead: followed by, not followed by
Lookaround :: (?<=x) (?<!x) :: Lookbehind: preceded by, not preceded by
Flags :: g i m s u :: All matches, ignore case, multiline, dot matches newline, Unicode
Ready-made :: ^[^\s@]+@[^\s@]+\.[^\s@]+$ :: Email (simple check)
Ready-made :: ^[6-9]\d{9}$ :: Indian mobile number
Ready-made :: ^[1-9]\d{5}$ :: Indian PIN code
Ready-made :: ^[A-Z]{5}\d{4}[A-Z]$ :: PAN
Ready-made :: ^[A-Z]{4}0[A-Z0-9]{6}$ :: IFSC code
Ready-made :: ^\d{4}-\d{2}-\d{2}$ :: Date as YYYY-MM-DD
Ready-made :: ^#?([0-9a-f]{3}|[0-9a-f]{6})$ :: Hex colour (use the i flag)
Ready-made :: \s{2,} :: Two or more spaces
Ready-made :: ^\s*$ :: Empty line (use the m flag)`);

const DOCKER = rowsOf(String.raw`
Images :: docker build -t app:1.0 . :: Build an image from the Dockerfile here
Images :: docker images :: List images
Images :: docker pull postgres:17 :: Download an image
Images :: docker push user/app:1.0 :: Upload an image
Containers :: docker run -d -p 8080:80 --name web nginx :: Run in the background, host port 8080 → 80
Containers :: docker run -it --rm ubuntu bash :: Temporary interactive container
Containers :: docker ps -a :: List containers, stopped ones too
Containers :: docker stop web && docker rm web :: Stop and remove
Containers :: docker logs -f web :: Follow the log
Containers :: docker exec -it web sh :: Open a shell inside
Containers :: docker cp web:/etc/nginx/nginx.conf . :: Copy a file out
Containers :: docker stats :: Live CPU and memory use
Volumes :: docker run -v data:/var/lib/data app :: Keep data in a named volume
Volumes :: docker run -v "$(pwd)":/app app :: Mount the current folder
Networks :: docker network create mynet :: Create a network
Compose :: docker compose up -d --build :: Build and start all services
Compose :: docker compose down :: Stop and remove them (add -v to delete volumes too)
Compose :: docker compose logs -f api :: Follow one service
Clean up :: docker system df :: Space used by Docker
Clean up :: docker system prune :: Delete unused containers, networks and dangling images (careful)
Dockerfile :: FROM node:24-alpine :: Base image
Dockerfile :: COPY package.json . then RUN npm install :: Install before copying code, so the layer is cached
Dockerfile :: CMD ["node", "server.js"] :: Default command`);

/* ---------- ASCII and RSA ---------- */
const CTRL = "NUL SOH STX ETX EOT ENQ ACK BEL BS TAB LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US".split(" ");
const charName = (c: number) => (c < 32 ? CTRL[c] : c === 32 ? "space" : c === 127 ? "DEL" : String.fromCharCode(c));
const toB64 = (bytes: Iterable<number>) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
const pemOf = (label: string, buf: ArrayBuffer) => `-----BEGIN ${label}-----\n${toB64(new Uint8Array(buf)).match(/.{1,64}/g)!.join("\n")}\n-----END ${label}-----`;

/** OpenSSH public key line from the JWK modulus and exponent (RFC 4253 wire format). */
export function sshRsa(n: string, e: string, comment = ""): string {
  const bytes = (s: string) => Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const part = (b: number[]) => [b.length >>> 24, (b.length >>> 16) & 255, (b.length >>> 8) & 255, b.length & 255, ...b];
  const mpint = (b: number[]) => part(b[0] & 0x80 ? [0, ...b] : b);
  const all = [...part(Array.from("ssh-rsa", (c) => c.charCodeAt(0))), ...mpint(bytes(e)), ...mpint(bytes(n))];
  return `ssh-rsa ${toB64(all)}${comment ? ` ${comment}` : ""}`;
}

export const TEXT_CONFIGS_N7: Record<string, TextConfig> = {
  "language.hindi-typing": {
    input: { label: "Type Hindi in English letters", placeholder: "namaste, aap kaise haiM?", sample: "namaste, meraa naam aashaa hai| aap kaise haiM?" },
    fields: [toggle("final", "Long vowel at the end of words (mera → मेरा)", "true")],
    outputLabel: "Hindi (Devanagari)",
    run: (text, v) => ({
      output: romanToDevanagari(text, v.final !== "false"),
      note: "aa आ, ee ई, oo ऊ, ai ऐ, au औ · t त, T ट, d द, D ड, N ण, R ड़ · chh छ, sh श, Sh ष, ksh क्ष, jn ज्ञ · M ं, ~ ँ, H ः, | ।. It spells by sound, so double-check important text.",
    }),
  },
  "language.irregular-verbs": {
    input: null,
    fields: [textF("q", "Search", "", "go, went, खाना…", "full")],
    run: (_t, v) => {
      const q = (v.q ?? "").toLowerCase().trim();
      const rows = VERBS.filter((r) => !q || r.join(" ").toLowerCase().includes(q));
      return { stats: [{ label: "Verbs", value: rows.length }], table: { head: ["Base (V1)", "Past (V2)", "Past participle (V3)", "Hindi"], rows }, note: rows.length ? "Use V2 for the simple past (I went) and V3 after have, has, had or be (I have gone)." : "Not in this list. Most other verbs are regular: add -ed (work, worked, worked)." };
    },
  },
  "education.multiplication-table": {
    input: null,
    fields: [numF("from", "Table of", "2", 1, 1000), numF("to", "Up to the table of", "10", 1, 1000), numF("n", "Multiply up to", "10", 1, 50)],
    outputLabel: "Tables",
    run: (_t, v) => {
      const a = Math.max(1, Math.round(Number(v.from) || 2)), b = Math.min(a + 29, Math.max(a, Math.round(Number(v.to) || a))), n = Math.min(50, Math.max(1, Math.round(Number(v.n) || 10)));
      const cols = Array.from({ length: b - a + 1 }, (_, i) => a + i), rows = Array.from({ length: n }, (_, i) => i + 1);
      return {
        output: cols.map((c) => rows.map((r) => `${c} × ${r} = ${c * r}`).join("\n")).join("\n\n"),
        table: { caption: "Multiplication grid", head: ["×", ...cols.map(String)], rows: rows.map((r) => [r, ...cols.map((c) => c * r)]) },
        note: "Shows up to 30 tables at a time. Copy or download the list to print it.",
      };
    },
  },
  "education.trigonometry-table": {
    input: null,
    fields: [select("set", "Angles", [["std", "Standard (0°, 30°, 45°, 60°, 90°…)"], ["all", "Every degree, 0° to 90°"]])],
    run: (_t, v) => {
      if (v.set === "all") {
        const rows = Array.from({ length: 91 }, (_, d) => { const r = (d * Math.PI) / 180; return [`${d}°`, Math.sin(r).toFixed(4), Math.cos(r).toFixed(4), d === 90 ? "not defined" : Math.tan(r).toFixed(4)]; });
        return { table: { caption: "Values to 4 decimals", head: ["Angle", "sin", "cos", "tan"], rows } };
      }
      const nd = "not defined";
      return {
        table: {
          caption: "Exact values", head: ["Angle", "Radians", "sin", "cos", "tan", "cosec", "sec", "cot"],
          rows: [
            ["0°", "0", "0", "1", "0", nd, "1", nd], ["30°", "π/6", "1/2", "√3/2", "1/√3", "2", "2/√3", "√3"], ["45°", "π/4", "1/√2", "1/√2", "1", "√2", "√2", "1"],
            ["60°", "π/3", "√3/2", "1/2", "√3", "2/√3", "2", "1/√3"], ["90°", "π/2", "1", "0", nd, "1", nd, "0"], ["180°", "π", "0", "−1", "0", nd, "−1", nd],
            ["270°", "3π/2", "−1", "0", nd, "−1", nd, "0"], ["360°", "2π", "0", "1", "0", nd, "1", nd],
          ],
        },
        note: "Memory trick: sin of 0°, 30°, 45°, 60°, 90° is √0/2, √1/2, √2/2, √3/2, √4/2. Cos is the same list backwards.",
      };
    },
  },
  "education.maths-formulas": sheet(MATHS, ["Topic", "Formula", "Use"], "Formulas", "circle, log, probability, identity…"),
  "education.physics-formulas": sheet(PHYSICS, ["Topic", "Formula", "Use"], "Formulas", "motion, lens, power, photon…", "Use SI units: metres, kilograms, seconds, amperes and kelvin."),
  "developer.linux-commands": sheet(LINUX, ["Topic", "Command", "What it does"], "Commands", "disk, port, find, log…"),
  "developer.sql-cheat-sheet": sheet(SQL, ["Topic", "SQL", "What it does"], "Snippets", "join, group, second-highest…", "Standard SQL. LIMIT is TOP or FETCH FIRST in SQL Server and Oracle."),
  "developer.regex-cheat-sheet": sheet(REGEX, ["Topic", "Pattern", "Meaning"], "Patterns", "email, digit, lookahead, pan…"),
  "developer.docker-cheat-sheet": sheet(DOCKER, ["Topic", "Command", "What it does"], "Commands", "logs, volume, compose, clean…"),
  "developer.ascii-table": {
    input: null,
    fields: [textF("q", "Search", "", "A, 65, 0x41, ESC…", "full")],
    run: (_t, v) => {
      const q = (v.q ?? "").trim(), low = q.toLowerCase();
      const rows = Array.from({ length: 128 }, (_, c) => [String(c), `0x${c.toString(16).toUpperCase().padStart(2, "0")}`, c.toString(8).padStart(3, "0"), c.toString(2).padStart(7, "0"), charName(c)])
        .filter((r) => !q || r[0] === q || r[1].toLowerCase() === low || r[4] === q || (q.length > 1 && r[4].toLowerCase() === low));
      return { stats: [{ label: "Characters", value: rows.length }], table: { head: ["Decimal", "Hex", "Octal", "Binary", "Character"], rows }, note: "A–Z are 65–90 and a–z are 97–122: add 32 to go from upper to lower case. 0–9 are 48–57." };
    },
  },
  "developer.rsa-key-generator": {
    input: null, regenerate: true, mono: true, outputLabel: "Key pair", extension: "pem", manual: "Generate key pair",
    fields: [select("bits", "Key size", [["2048", "2048 bits (standard)"], ["3072", "3072 bits"], ["4096", "4096 bits (slower)"]]), textF("comment", "SSH key comment", "", "you@laptop")],
    run: async (_t, v) => {
      const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: Number(v.bits) || 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
      const [priv, pub, jwk] = await Promise.all([crypto.subtle.exportKey("pkcs8", pair.privateKey), crypto.subtle.exportKey("spki", pair.publicKey), crypto.subtle.exportKey("jwk", pair.publicKey)]);
      return {
        output: `${pemOf("PRIVATE KEY", priv)}\n\n${pemOf("PUBLIC KEY", pub)}\n\n${sshRsa(jwk.n!, jwk.e!, (v.comment ?? "").trim())}\n`,
        note: "Private key (PKCS#8), public key (SPKI) and the OpenSSH line for authorized_keys, in that order. Made in your browser and not stored: save the private key now and never share it. It has no passphrase.",
      };
    },
  },
};

/* Batch N8: cron builder. */
/** Builds a five-field cron expression from plain choices. */
export function buildCron(v: Record<string, string>): string {
  const int = (s: string | undefined, lo: number, hi: number, d: number) => { const n = Math.round(Number(s)); return s?.trim() && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const [h, m] = (v.time || "09:00").split(":").map(Number), at = `${m || 0} ${h || 0}`;
  switch (v.freq) {
    case "minutes": { const n = int(v.every, 1, 59, 5); return n === 1 ? "* * * * *" : `*/${n} * * * *`; }
    case "hours": { const n = int(v.every, 1, 23, 1); return `${m || 0} ${n === 1 ? "*" : `*/${n}`} * * *`; }
    case "weekdays": return `${at} * * 1-5`;
    case "weekly": return `${at} * * ${v.dow || "1"}`;
    case "monthly": return `${at} ${int(v.dom, 1, 31, 1)} * *`;
    case "yearly": return `${at} ${int(v.dom, 1, 31, 1)} ${v.month || "1"} *`;
    default: return `${at} * * *`;
  }
}
const names = (s: string, from: number): [string, string][] => s.split(" ").map((n, i) => [String(i + from), n]);

export const TEXT_CONFIGS_N8: Record<string, TextConfig> = {
  "developer.cron-generator": {
    input: null, mono: true, outputLabel: "Cron expression",
    fields: [
      select("freq", "Run", [["daily", "Every day"], ["weekdays", "Monday to Friday"], ["weekly", "Every week"], ["monthly", "Every month"], ["yearly", "Every year"], ["hours", "Every few hours"], ["minutes", "Every few minutes"]]),
      { id: "every", label: "Every how many", kind: "number", default: "5", min: 1, max: 59, step: 1, show: (v) => v.freq === "hours" || v.freq === "minutes" },
      { id: "time", label: "At (for hours: the minute is used)", kind: "time", default: "09:00", show: (v) => v.freq !== "minutes" },
      { ...select("dow", "Day of the week", [...names("Monday Tuesday Wednesday Thursday Friday Saturday", 1), ["0", "Sunday"]]), show: (v) => v.freq === "weekly" },
      { id: "dom", label: "Day of the month", kind: "number", default: "1", min: 1, max: 31, step: 1, show: (v) => v.freq === "monthly" || v.freq === "yearly" },
      { ...select("month", "Month", names("January February March April May June July August September October November December", 1)), show: (v) => v.freq === "yearly" },
    ],
    run: async (_t, v) => {
      const cron = buildCron(v), every = Number(v.every), dom = Number(v.dom);
      const cronstrue = (await import("cronstrue")).default;
      const uneven = (v.freq === "minutes" && 60 % every !== 0) || (v.freq === "hours" && 24 % every !== 0);
      const warn = uneven ? ` ${every} doesn't divide evenly, so the last gap before each ${v.freq === "hours" ? "midnight" : "hour"} is shorter.` : (v.freq === "monthly" || v.freq === "yearly") && dom > 28 ? " Months without that day are skipped." : "";
      return {
        output: cron,
        stats: [{ label: "Meaning", value: cronstrue.toString(cron, { verbose: true }) }],
        table: { caption: "Use it in", head: ["Where", "Line"], rows: [["crontab -e", `${cron} /path/to/script.sh`], ["GitHub Actions (UTC)", `- cron: "${cron}"`], ["Kubernetes CronJob", `schedule: "${cron}"`]] },
        note: `Fields: minute, hour, day of month, month, day of week.${warn} Cron uses the server's time zone, which is often UTC (India is UTC+5:30).`,
      };
    },
  },
};
