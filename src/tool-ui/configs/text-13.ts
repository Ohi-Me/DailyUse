/** Batch N12 (2026-12-22): exam, commerce, coding and job lists, blood groups and wishes. Merged by ./text.ts. */
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";
import { rowsOf, sheet } from "./text-11";

const textF = (id: string, label: string, def = "", placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder });
const select = (id: string, label: string, options: [string, string][], def = options[0][0]): FieldDef => ({ id, label, kind: "select", default: def, options: options.map(([value, l]) => ({ value, label: l })) });

/* ---------- blood groups ---------- */
export const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
const antigens = (g: string) => [...g.replace("O", "")].filter((c) => c !== "-");
/** Red cells are compatible when the donor has no antigen the receiver lacks. */
export const canGive = (from: string, to: string) => antigens(from).every((a) => antigens(to).includes(a));
const ALLELES: Record<string, string[]> = { O: ["O"], A: ["A", "O"], B: ["B", "O"], AB: ["A", "B"] };
/** Blood groups a child can have from the parents' groups (ABO and Rh inheritance). */
export function childGroups(a: string, b: string): string[] {
  const abo = new Set<string>();
  for (const x of ALLELES[a.slice(0, -1)] ?? []) for (const y of ALLELES[b.slice(0, -1)] ?? []) abo.add([...new Set([x, y])].filter((c) => c !== "O").sort().join("") || "O");
  const rh = a.endsWith("-") && b.endsWith("-") ? ["-"] : ["-", "+"];
  return BLOOD_GROUPS.filter((g) => abo.has(g.slice(0, -1)) && rh.includes(g.slice(-1)));
}
const groupOptions = BLOOD_GROUPS.map((g): [string, string] => [g, g.replace("-", "−")]);
const showGroups = (gs: string[]) => gs.map((g) => g.replace("-", "−")).join(", ");

/* ---------- wishes ---------- */
const WISHES: Record<string, string[]> = {
  birthday: ["Happy birthday, {name}! May the year ahead bring you good health, good friends and many reasons to smile.", "Many happy returns of the day, {name}. I hope today is as special as you are.", "Happy birthday, {name}! Wishing you success in everything you start this year.", "Another year older, and still wonderful. Have a great birthday, {name}!"],
  wedding: ["Congratulations, {name}! Wishing you both a lifetime of love, laughter and friendship.", "Best wishes on your wedding, {name}. May your home always be full of joy.", "Heartiest congratulations, {name}! May today be the start of your happiest years."],
  anniversary: ["Happy anniversary, {name}! May your love grow stronger every year.", "Congratulations on another beautiful year together, {name}.", "Happy anniversary, {name}! Wishing you many more years of happiness side by side."],
  exam: ["All the best for your exam, {name}! Stay calm, read each question carefully and trust your preparation.", "Good luck, {name}! You have worked hard for this, so go and show it.", "Best of luck, {name}. One question at a time, you've got this."],
  job: ["Congratulations on the new job, {name}! They are lucky to have you.", "Well done, {name}! Wishing you a great start and a bright future in your new role.", "So happy for you, {name}. Your hard work has paid off. Congratulations!"],
  baby: ["Congratulations on your little one, {name}! Wishing your family health and happiness.", "Welcome to the new arrival! Lots of love to you and the baby, {name}.", "So happy for you, {name}. May your baby bring endless joy to your home."],
  thanks: ["Thank you so much, {name}. Your help meant a lot to me.", "I'm truly grateful for your support, {name}. Thank you!", "Thanks a lot, {name}. I won't forget your kindness."],
  recovery: ["Get well soon, {name}. Take rest and don't worry about anything else.", "Wishing you a quick and full recovery, {name}.", "Thinking of you, {name}. Hope you feel better every day."],
  condolence: ["I'm so sorry for your loss, {name}. My thoughts are with you and your family.", "Please accept my heartfelt condolences, {name}. I am here if you need anything.", "Sending you strength in this difficult time, {name}."],
  festival: ["Wishing you and your family a happy festival, {name}! May it bring peace, health and prosperity.", "Warm festive wishes, {name}. May your home be full of light and laughter.", "Happy celebrations, {name}! Enjoy the sweets and the time with your family."],
};
export function wishes(occasion: string, name = "", from = ""): string[] {
  const n = name.trim();
  return (WISHES[occasion] ?? WISHES.birthday).map((w) => (n ? w.replaceAll("{name}", n) : w.replace(/,? \{name\}/g, "")) + (from.trim() ? `\n– ${from.trim()}` : ""));
}

export const TEXT_CONFIGS_N12: Record<string, TextConfig> = {
  "health.blood-group": {
    input: null,
    fields: [select("a", "Your blood group (or the mother's)", groupOptions, "O+"), select("b", "The father's blood group (for the child's group)", groupOptions, "A+")],
    run: (_t, v) => {
      const a = BLOOD_GROUPS.includes(v.a) ? v.a : "O+", b = BLOOD_GROUPS.includes(v.b) ? v.b : "A+";
      return {
        stats: [{ label: "Can give red cells to", value: showGroups(BLOOD_GROUPS.filter((g) => canGive(a, g))) }, { label: "Can receive red cells from", value: showGroups(BLOOD_GROUPS.filter((g) => canGive(g, a))) }, { label: "Child's possible groups", value: showGroups(childGroups(a, b)) }],
        table: { head: ["Group", "Can give to", "Can receive from"], rows: BLOOD_GROUPS.map((g) => [showGroups([g]), showGroups(BLOOD_GROUPS.filter((x) => canGive(g, x))), showGroups(BLOOD_GROUPS.filter((x) => canGive(x, g)))]) },
        note: "For red cells; plasma works the other way round. Hospitals always cross-match before a transfusion. Rare gene variants exist, so a blood group can't prove or rule out who a parent is. An Rh-negative mother should tell her doctor early in pregnancy.",
      };
    },
  },
  "fun.wishes": {
    input: null,
    fields: [select("for", "Occasion", [["birthday", "Birthday"], ["wedding", "Wedding"], ["anniversary", "Anniversary"], ["festival", "Festival"], ["exam", "Exam luck"], ["job", "New job or promotion"], ["baby", "New baby"], ["thanks", "Thank you"], ["recovery", "Get well soon"], ["condolence", "Condolence"]]), textF("name", "Their name (optional)", "", "Asha"), textF("from", "Your name (optional)", "", "Ravi")],
    run: (_t, v) => ({ output: wishes(v.for, v.name, v.from).join("\n\n"), note: "Pick the one you like and add a memory of your own; one personal line matters more than a long message." }),
  },
  "education.world-capitals": sheet(rowsOf(`
Afghanistan :: Kabul :: Afghani (AFN)
Albania :: Tirana :: Lek (ALL)
Algeria :: Algiers :: Dinar (DZD)
Andorra :: Andorra la Vella :: Euro (EUR)
Angola :: Luanda :: Kwanza (AOA)
Antigua and Barbuda :: St. John's :: East Caribbean dollar (XCD)
Argentina :: Buenos Aires :: Peso (ARS)
Armenia :: Yerevan :: Dram (AMD)
Australia :: Canberra :: Australian dollar (AUD)
Austria :: Vienna :: Euro (EUR)
Azerbaijan :: Baku :: Manat (AZN)
Bahamas :: Nassau :: Bahamian dollar (BSD)
Bahrain :: Manama :: Dinar (BHD)
Bangladesh :: Dhaka :: Taka (BDT)
Barbados :: Bridgetown :: Barbados dollar (BBD)
Belarus :: Minsk :: Rouble (BYN)
Belgium :: Brussels :: Euro (EUR)
Belize :: Belmopan :: Belize dollar (BZD)
Benin :: Porto-Novo :: West African CFA franc (XOF)
Bhutan :: Thimphu :: Ngultrum (BTN)
Bolivia :: Sucre (government sits in La Paz) :: Boliviano (BOB)
Bosnia and Herzegovina :: Sarajevo :: Convertible mark (BAM)
Botswana :: Gaborone :: Pula (BWP)
Brazil :: Brasília :: Real (BRL)
Brunei :: Bandar Seri Begawan :: Brunei dollar (BND)
Bulgaria :: Sofia :: Euro (EUR), since 2026
Burkina Faso :: Ouagadougou :: West African CFA franc (XOF)
Burundi :: Gitega :: Franc (BIF)
Cabo Verde :: Praia :: Escudo (CVE)
Cambodia :: Phnom Penh :: Riel (KHR)
Cameroon :: Yaoundé :: Central African CFA franc (XAF)
Canada :: Ottawa :: Canadian dollar (CAD)
Central African Republic :: Bangui :: Central African CFA franc (XAF)
Chad :: N'Djamena :: Central African CFA franc (XAF)
Chile :: Santiago :: Peso (CLP)
China :: Beijing :: Yuan renminbi (CNY)
Colombia :: Bogotá :: Peso (COP)
Comoros :: Moroni :: Franc (KMF)
Congo (Democratic Republic) :: Kinshasa :: Franc (CDF)
Congo (Republic) :: Brazzaville :: Central African CFA franc (XAF)
Costa Rica :: San José :: Colón (CRC)
Côte d'Ivoire (Ivory Coast) :: Yamoussoukro :: West African CFA franc (XOF)
Croatia :: Zagreb :: Euro (EUR)
Cuba :: Havana :: Peso (CUP)
Cyprus :: Nicosia :: Euro (EUR)
Czechia :: Prague :: Koruna (CZK)
Denmark :: Copenhagen :: Krone (DKK)
Djibouti :: Djibouti :: Franc (DJF)
Dominica :: Roseau :: East Caribbean dollar (XCD)
Dominican Republic :: Santo Domingo :: Peso (DOP)
Ecuador :: Quito :: US dollar (USD)
Egypt :: Cairo :: Pound (EGP)
El Salvador :: San Salvador :: US dollar (USD)
Equatorial Guinea :: Malabo (moving to Ciudad de la Paz) :: Central African CFA franc (XAF)
Eritrea :: Asmara :: Nakfa (ERN)
Estonia :: Tallinn :: Euro (EUR)
Eswatini :: Mbabane (parliament sits in Lobamba) :: Lilangeni (SZL)
Ethiopia :: Addis Ababa :: Birr (ETB)
Fiji :: Suva :: Fijian dollar (FJD)
Finland :: Helsinki :: Euro (EUR)
France :: Paris :: Euro (EUR)
Gabon :: Libreville :: Central African CFA franc (XAF)
Gambia :: Banjul :: Dalasi (GMD)
Georgia :: Tbilisi :: Lari (GEL)
Germany :: Berlin :: Euro (EUR)
Ghana :: Accra :: Cedi (GHS)
Greece :: Athens :: Euro (EUR)
Grenada :: St. George's :: East Caribbean dollar (XCD)
Guatemala :: Guatemala City :: Quetzal (GTQ)
Guinea :: Conakry :: Franc (GNF)
Guinea-Bissau :: Bissau :: West African CFA franc (XOF)
Guyana :: Georgetown :: Guyanese dollar (GYD)
Haiti :: Port-au-Prince :: Gourde (HTG)
Honduras :: Tegucigalpa :: Lempira (HNL)
Hungary :: Budapest :: Forint (HUF)
Iceland :: Reykjavik :: Króna (ISK)
India :: New Delhi :: Rupee (INR)
Indonesia :: Jakarta (moving to Nusantara) :: Rupiah (IDR)
Iran :: Tehran :: Rial (IRR)
Iraq :: Baghdad :: Dinar (IQD)
Ireland :: Dublin :: Euro (EUR)
Israel :: Jerusalem (status disputed) :: New shekel (ILS)
Italy :: Rome :: Euro (EUR)
Jamaica :: Kingston :: Jamaican dollar (JMD)
Japan :: Tokyo :: Yen (JPY)
Jordan :: Amman :: Dinar (JOD)
Kazakhstan :: Astana :: Tenge (KZT)
Kenya :: Nairobi :: Shilling (KES)
Kiribati :: South Tarawa :: Australian dollar (AUD)
Kuwait :: Kuwait City :: Dinar (KWD)
Kyrgyzstan :: Bishkek :: Som (KGS)
Laos :: Vientiane :: Kip (LAK)
Latvia :: Riga :: Euro (EUR)
Lebanon :: Beirut :: Pound (LBP)
Lesotho :: Maseru :: Loti (LSL)
Liberia :: Monrovia :: Liberian dollar (LRD)
Libya :: Tripoli :: Dinar (LYD)
Liechtenstein :: Vaduz :: Swiss franc (CHF)
Lithuania :: Vilnius :: Euro (EUR)
Luxembourg :: Luxembourg :: Euro (EUR)
Madagascar :: Antananarivo :: Ariary (MGA)
Malawi :: Lilongwe :: Kwacha (MWK)
Malaysia :: Kuala Lumpur :: Ringgit (MYR)
Maldives :: Malé :: Rufiyaa (MVR)
Mali :: Bamako :: West African CFA franc (XOF)
Malta :: Valletta :: Euro (EUR)
Marshall Islands :: Majuro :: US dollar (USD)
Mauritania :: Nouakchott :: Ouguiya (MRU)
Mauritius :: Port Louis :: Rupee (MUR)
Mexico :: Mexico City :: Peso (MXN)
Micronesia :: Palikir :: US dollar (USD)
Moldova :: Chișinău :: Leu (MDL)
Monaco :: Monaco :: Euro (EUR)
Mongolia :: Ulaanbaatar :: Tögrög (MNT)
Montenegro :: Podgorica :: Euro (EUR)
Morocco :: Rabat :: Dirham (MAD)
Mozambique :: Maputo :: Metical (MZN)
Myanmar :: Naypyidaw :: Kyat (MMK)
Namibia :: Windhoek :: Namibian dollar (NAD)
Nauru :: Yaren (no official capital) :: Australian dollar (AUD)
Nepal :: Kathmandu :: Rupee (NPR)
Netherlands :: Amsterdam :: Euro (EUR)
New Zealand :: Wellington :: New Zealand dollar (NZD)
Nicaragua :: Managua :: Córdoba (NIO)
Niger :: Niamey :: West African CFA franc (XOF)
Nigeria :: Abuja :: Naira (NGN)
North Korea :: Pyongyang :: Won (KPW)
North Macedonia :: Skopje :: Denar (MKD)
Norway :: Oslo :: Krone (NOK)
Oman :: Muscat :: Rial (OMR)
Pakistan :: Islamabad :: Rupee (PKR)
Palau :: Ngerulmud :: US dollar (USD)
Palestine :: Ramallah (administrative; East Jerusalem claimed) :: New shekel (ILS)
Panama :: Panama City :: Balboa (PAB) and US dollar
Papua New Guinea :: Port Moresby :: Kina (PGK)
Paraguay :: Asunción :: Guaraní (PYG)
Peru :: Lima :: Sol (PEN)
Philippines :: Manila :: Peso (PHP)
Poland :: Warsaw :: Złoty (PLN)
Portugal :: Lisbon :: Euro (EUR)
Qatar :: Doha :: Riyal (QAR)
Romania :: Bucharest :: Leu (RON)
Russia :: Moscow :: Rouble (RUB)
Rwanda :: Kigali :: Franc (RWF)
Saint Kitts and Nevis :: Basseterre :: East Caribbean dollar (XCD)
Saint Lucia :: Castries :: East Caribbean dollar (XCD)
Saint Vincent and the Grenadines :: Kingstown :: East Caribbean dollar (XCD)
Samoa :: Apia :: Tālā (WST)
San Marino :: San Marino :: Euro (EUR)
São Tomé and Príncipe :: São Tomé :: Dobra (STN)
Saudi Arabia :: Riyadh :: Riyal (SAR)
Senegal :: Dakar :: West African CFA franc (XOF)
Serbia :: Belgrade :: Dinar (RSD)
Seychelles :: Victoria :: Rupee (SCR)
Sierra Leone :: Freetown :: Leone (SLE)
Singapore :: Singapore :: Singapore dollar (SGD)
Slovakia :: Bratislava :: Euro (EUR)
Slovenia :: Ljubljana :: Euro (EUR)
Solomon Islands :: Honiara :: Solomon Islands dollar (SBD)
Somalia :: Mogadishu :: Shilling (SOS)
South Africa :: Pretoria, Cape Town, Bloemfontein :: Rand (ZAR)
South Korea :: Seoul :: Won (KRW)
South Sudan :: Juba :: Pound (SSP)
Spain :: Madrid :: Euro (EUR)
Sri Lanka :: Sri Jayawardenepura Kotte (Colombo is the commercial capital) :: Rupee (LKR)
Sudan :: Khartoum :: Pound (SDG)
Suriname :: Paramaribo :: Surinamese dollar (SRD)
Sweden :: Stockholm :: Krona (SEK)
Switzerland :: Bern :: Swiss franc (CHF)
Syria :: Damascus :: Pound (SYP)
Tajikistan :: Dushanbe :: Somoni (TJS)
Tanzania :: Dodoma :: Shilling (TZS)
Thailand :: Bangkok :: Baht (THB)
Timor-Leste :: Dili :: US dollar (USD)
Togo :: Lomé :: West African CFA franc (XOF)
Tonga :: Nukuʻalofa :: Paʻanga (TOP)
Trinidad and Tobago :: Port of Spain :: Trinidad and Tobago dollar (TTD)
Tunisia :: Tunis :: Dinar (TND)
Turkey (Türkiye) :: Ankara :: Lira (TRY)
Turkmenistan :: Ashgabat :: Manat (TMT)
Tuvalu :: Funafuti :: Australian dollar (AUD)
Uganda :: Kampala :: Shilling (UGX)
Ukraine :: Kyiv :: Hryvnia (UAH)
United Arab Emirates :: Abu Dhabi :: Dirham (AED)
United Kingdom :: London :: Pound sterling (GBP)
United States :: Washington, D.C. :: US dollar (USD)
Uruguay :: Montevideo :: Peso (UYU)
Uzbekistan :: Tashkent :: Soʻm (UZS)
Vanuatu :: Port Vila :: Vatu (VUV)
Vatican City :: Vatican City :: Euro (EUR)
Venezuela :: Caracas :: Bolívar (VES)
Vietnam :: Hanoi :: Đồng (VND)
Yemen :: Sana'a (government sits in Aden) :: Rial (YER)
Zambia :: Lusaka :: Kwacha (ZMW)
Zimbabwe :: Harare :: Zimbabwe Gold (ZWG)
`), ["Country", "Capital", "Currency"], "Countries", "Japan, Canberra, euro…", "All 193 UN member states plus Palestine and Vatican City."),
  "education.vitamins": sheet(rowsOf(`
Vitamin A (retinol) :: Night blindness, dry eyes :: Carrots, leafy greens, milk, eggs, liver
Vitamin B1 (thiamine) :: Beriberi :: Whole grains, pulses, nuts
Vitamin B2 (riboflavin) :: Cracks at the corners of the mouth, sore tongue :: Milk, eggs, green vegetables
Vitamin B3 (niacin) :: Pellagra :: Groundnuts, fish, meat, whole grains
Vitamin B5 (pantothenic acid) :: Rare; tiredness and burning feet :: Most foods, eggs, mushrooms
Vitamin B6 (pyridoxine) :: Anaemia, nerve problems :: Bananas, chickpeas, potatoes, fish
Vitamin B7 (biotin) :: Hair loss, skin rash :: Eggs, nuts, seeds
Vitamin B9 (folate) :: Megaloblastic anaemia; birth defects of the spine :: Leafy greens, pulses, citrus fruit
Vitamin B12 (cobalamin) :: Pernicious anaemia, nerve damage :: Milk, curd, eggs, fish, meat
Vitamin C (ascorbic acid) :: Scurvy :: Amla, guava, citrus fruit, tomatoes
Vitamin D (calciferol) :: Rickets in children, osteomalacia in adults :: Sunlight, egg yolk, oily fish, fortified milk
Vitamin E (tocopherol) :: Rare; nerve and muscle weakness :: Vegetable oils, nuts, seeds
Vitamin K (phylloquinone) :: Blood takes long to clot :: Spinach, cabbage, broccoli
Iron :: Anaemia :: Leafy greens, pulses, dates, meat
Iodine :: Goitre; poor growth in babies :: Iodised salt, sea fish
Calcium :: Weak bones and teeth :: Milk, curd, ragi, sesame seeds
Zinc :: Slow growth and healing :: Nuts, seeds, pulses, meat
Protein :: Kwashiorkor :: Pulses, eggs, milk, paneer, meat
Protein and energy :: Marasmus :: A balanced diet with enough food
`), ["Nutrient", "Deficiency disease or sign", "Good sources"], "Nutrients", "scurvy, vitamin D, milk…", "Vitamins A, D, E and K dissolve in fat; B and C dissolve in water. For study, not diagnosis: ask a doctor before taking supplements."),
  "education.important-days": sheet(rowsOf(`
12 January :: National Youth Day :: Birthday of Swami Vivekananda
15 January :: Army Day :: K. M. Cariappa became the first Indian army chief in 1949
24 January :: National Girl Child Day :: Rights and education of girls in India
25 January :: National Voters' Day :: Election Commission of India founded in 1950
26 January :: Republic Day :: The Constitution came into force in 1950
30 January :: Martyrs' Day :: Mahatma Gandhi was assassinated in 1948
4 February :: World Cancer Day :: Awareness and prevention
21 February :: International Mother Language Day :: UNESCO; marks the 1952 language movement in Dhaka
28 February :: National Science Day :: Discovery of the Raman effect in 1928
3 March :: World Wildlife Day :: CITES was signed in 1973
8 March :: International Women's Day :: Women's rights and achievements
21 March :: International Day of Forests :: Value of trees and forests
22 March :: World Water Day :: Fresh water and its care
23 March :: Shaheed Diwas :: Bhagat Singh, Rajguru and Sukhdev were hanged in 1931
24 March :: World Tuberculosis Day :: Robert Koch announced the TB bacterium in 1882
7 April :: World Health Day :: WHO was founded in 1948
14 April :: Ambedkar Jayanti :: Birthday of Dr B. R. Ambedkar
22 April :: Earth Day :: Care for the environment, since 1970
23 April :: World Book and Copyright Day :: Reading and authors' rights
24 April :: National Panchayati Raj Day :: The 73rd Amendment came into force in 1993
1 May :: International Workers' Day :: Labour rights
11 May :: National Technology Day :: Pokhran nuclear tests of 1998
31 May :: World No Tobacco Day :: Dangers of tobacco
5 June :: World Environment Day :: Stockholm Conference of 1972
21 June :: International Day of Yoga :: Proposed by India in 2014
1 July :: National Doctors' Day; GST Day; CA Day :: Dr B. C. Roy; GST began in 2017; ICAI founded in 1949
11 July :: World Population Day :: World population reached five billion in 1987
26 July :: Kargil Vijay Diwas :: Victory in the 1999 Kargil war
29 July :: International Tiger Day :: Saving tigers
7 August :: National Handloom Day :: The Swadeshi movement began in 1905
15 August :: Independence Day :: India became free in 1947
23 August :: National Space Day :: Chandrayaan-3 landed on the Moon in 2023
29 August :: National Sports Day :: Birthday of Major Dhyan Chand
5 September :: Teachers' Day :: Birthday of Dr S. Radhakrishnan
8 September :: International Literacy Day :: UNESCO
14 September :: Hindi Diwas :: Hindi was adopted as an official language in 1949
15 September :: Engineers' Day :: Birthday of M. Visvesvaraya
16 September :: World Ozone Day :: Montreal Protocol of 1987
2 October :: Gandhi Jayanti :: Also the International Day of Non-Violence
8 October :: Indian Air Force Day :: Founded in 1932
10 October :: World Mental Health Day :: Mental health awareness
16 October :: World Food Day :: FAO was founded in 1945
24 October :: United Nations Day :: The UN Charter came into force in 1945
31 October :: National Unity Day :: Birthday of Sardar Vallabhbhai Patel
11 November :: National Education Day :: Birthday of Maulana Abul Kalam Azad
14 November :: Children's Day; World Diabetes Day :: Birthday of Jawaharlal Nehru; birthday of Frederick Banting
26 November :: Constitution Day :: The Constitution was adopted in 1949
1 December :: World AIDS Day :: HIV awareness
4 December :: Indian Navy Day :: Operation Trident in 1971
7 December :: Armed Forces Flag Day :: Support for soldiers and their families
10 December :: Human Rights Day :: Universal Declaration of 1948
16 December :: Vijay Diwas :: Victory in the 1971 war
22 December :: National Mathematics Day :: Birthday of Srinivasa Ramanujan
23 December :: Kisan Diwas :: Birthday of Chaudhary Charan Singh
25 December :: Good Governance Day; Christmas :: Birthday of Atal Bihari Vajpayee
`), ["Date", "Day", "Why"], "Days", "October, science, birthday…", "Fixed dates only. Days that move each year, such as Mother's Day, are left out."),
  "education.computer-full-forms": sheet(rowsOf(`
AI :: Artificial Intelligence :: Software that does tasks needing human-like thinking
ALU :: Arithmetic Logic Unit :: Part of the CPU that calculates and compares
API :: Application Programming Interface :: A way for programs to talk to each other
ASCII :: American Standard Code for Information Interchange :: Number codes for characters
ATM :: Automated Teller Machine :: Cash machine; in networks, Asynchronous Transfer Mode
BIOS :: Basic Input/Output System :: Starts the computer before the operating system
CD :: Compact Disc :: Optical disc of about 700 MB
CPU :: Central Processing Unit :: The main processor
CSS :: Cascading Style Sheets :: Styles web pages
DBMS :: Database Management System :: Software that stores and manages data
DNS :: Domain Name System :: Turns website names into IP addresses
DVD :: Digital Versatile Disc :: Optical disc of 4.7 GB or more
FTP :: File Transfer Protocol :: Moves files over a network
GPU :: Graphics Processing Unit :: Processor for graphics and AI
GUI :: Graphical User Interface :: Windows, icons and buttons
HDD :: Hard Disk Drive :: Storage on spinning disks
HTML :: HyperText Markup Language :: Structure of web pages
HTTP :: HyperText Transfer Protocol :: How browsers fetch pages
HTTPS :: HyperText Transfer Protocol Secure :: HTTP with encryption
IP :: Internet Protocol :: Addresses and routes data
ISP :: Internet Service Provider :: Company that gives internet access
JPEG :: Joint Photographic Experts Group :: Compressed photo format
LAN :: Local Area Network :: Network in one building
LCD :: Liquid Crystal Display :: Flat screen type
LED :: Light Emitting Diode :: Light source used in screens
MAN :: Metropolitan Area Network :: Network across a city
MICR :: Magnetic Ink Character Recognition :: Reads the numbers on cheques
OCR :: Optical Character Recognition :: Turns pictures of text into text
OMR :: Optical Mark Recognition :: Reads filled circles on answer sheets
OS :: Operating System :: Windows, Linux, Android and others
OTP :: One-Time Password :: Code that works once
PDF :: Portable Document Format :: Document that looks the same everywhere
PNG :: Portable Network Graphics :: Lossless image format
RAM :: Random Access Memory :: Working memory, cleared when power goes
ROM :: Read-Only Memory :: Memory that keeps its data without power
SMPS :: Switched-Mode Power Supply :: Powers the computer's parts
SMTP :: Simple Mail Transfer Protocol :: Sends email
SQL :: Structured Query Language :: Language for databases
SSD :: Solid State Drive :: Fast storage with no moving parts
TCP :: Transmission Control Protocol :: Reliable delivery of data
UPS :: Uninterruptible Power Supply :: Battery backup for a computer
URL :: Uniform Resource Locator :: Web address
USB :: Universal Serial Bus :: Common cable and port
VPN :: Virtual Private Network :: Encrypted connection over the internet
VoIP :: Voice over Internet Protocol :: Calls over the internet
WAN :: Wide Area Network :: Network across cities or countries
WWW :: World Wide Web :: Linked pages on the internet
XML :: eXtensible Markup Language :: Text format for structured data
`), ["Short form", "Full form", "What it is"], "Terms", "RAM, network, storage…"),
  "language.phrasal-verbs": sheet(rowsOf(`
break down :: stop working (खराब हो जाना) :: The bus broke down on the highway.
bring up :: raise a child; mention (पालना; बात उठाना) :: She was brought up in Pune.
call off :: cancel (रद्द करना) :: They called off the match.
carry on :: continue (जारी रखना) :: Carry on with your work.
come across :: find by chance (अचानक मिलना) :: I came across an old photo.
cut down on :: reduce (कम करना) :: Cut down on sugar.
deal with :: handle (निपटना) :: I'll deal with the complaint.
drop out :: leave a course early (बीच में छोड़ना) :: He dropped out of college.
fall apart :: break into pieces (टूट जाना) :: The old book fell apart.
fill in :: complete a form (भरना) :: Fill in your name here.
find out :: discover (पता लगाना) :: Find out when the train leaves.
get along with :: be friendly with (अच्छी बनना) :: I get along with my neighbours.
get over :: recover from (उबरना) :: She got over the flu.
get up :: rise from bed (उठना) :: I get up at six.
give up :: stop trying; quit (हार मानना; छोड़ना) :: Don't give up now.
go through :: experience; examine (गुज़रना; जाँचना) :: Go through the notes once.
grow up :: become an adult (बड़ा होना) :: I grew up in a village.
hand in :: submit (जमा करना) :: Hand in your homework.
hold on :: wait (रुकना) :: Hold on, I'm coming.
keep up with :: stay level with (साथ बनाए रखना) :: I can't keep up with the news.
let down :: disappoint (निराश करना) :: He never lets his friends down.
look after :: take care of (देखभाल करना) :: She looks after her parents.
look for :: search (ढूँढना) :: I'm looking for my keys.
look forward to :: wait for happily (बेसब्री से इंतज़ार करना) :: I look forward to meeting you.
look into :: investigate (जाँच करना) :: The police are looking into it.
look up to :: respect (आदर करना) :: He looks up to his teacher.
make up :: invent; become friends again (गढ़ना; सुलह करना) :: He made up a story.
pass away :: die, politely (गुज़र जाना) :: Her grandfather passed away.
pick up :: lift; collect (उठाना; लेने जाना) :: Pick me up at five.
point out :: draw attention to (ध्यान दिलाना) :: She pointed out my mistake.
put off :: postpone (टालना) :: Don't put off your studies.
put on :: wear (पहनना) :: Put on your helmet.
put up with :: tolerate (सहना) :: I can't put up with the noise.
run into :: meet by chance (टकरा जाना) :: I ran into an old friend.
run out of :: have none left (खत्म हो जाना) :: We ran out of milk.
set up :: start; arrange (स्थापित करना) :: They set up a small shop.
show up :: arrive (आ पहुँचना) :: He showed up late.
sort out :: solve; arrange (सुलझाना) :: Let's sort out this problem.
take after :: resemble a parent (माता-पिता पर जाना) :: She takes after her mother.
take off :: remove; leave the ground (उतारना; उड़ान भरना) :: The plane took off on time.
take over :: get control of (संभाल लेना) :: She took over the business.
throw away :: put in the bin (फेंक देना) :: Don't throw away the bill.
try on :: test clothes (पहनकर देखना) :: Try on this shirt.
turn down :: refuse; make quieter (ठुकराना; धीमा करना) :: He turned down the offer.
turn up :: appear; make louder (आ जाना; तेज़ करना) :: Turn up the volume.
wake up :: stop sleeping (जागना) :: I wake up early.
work out :: exercise; solve (कसरत करना; हल निकालना) :: She works out every day.
write down :: note (लिख लेना) :: Write down the number.
`), ["Phrasal verb", "Meaning", "Example"], "Phrasal verbs", "give up, रद्द, look…"),
  "language.linking-words": sheet(rowsOf(`
Adding :: moreover, furthermore, in addition, besides, also :: The plan is cheap; moreover, it is quick.
Contrast :: however, although, whereas, on the other hand, despite :: Although it rained, we went out.
Cause :: because, since, as, due to, owing to :: The match stopped due to rain.
Result :: therefore, as a result, consequently, thus, hence :: Sales fell; as a result, prices dropped.
Example :: for example, for instance, such as, namely :: Eat more fruit, such as guavas and oranges.
Emphasis :: indeed, in fact, above all, especially :: Above all, stay calm.
Order :: first, next, then, after that, finally :: First, read the question.
Time :: meanwhile, while, as soon as, until, since then :: Meanwhile, the crowd grew.
Comparison :: similarly, likewise, in the same way :: Likewise, cities need more parks.
Condition :: if, unless, provided that, as long as :: You can go provided that you finish your work.
Purpose :: so that, in order to, so as to :: She left early so as to catch the train.
Opinion :: in my opinion, I believe that, from my point of view :: In my opinion, exams should test ideas.
Admitting a point :: admittedly, it is true that, even though, granted :: Admittedly, the cost is high.
Rephrasing :: in other words, that is, to put it simply :: In other words, we have no choice.
Generalising :: in general, on the whole, usually, as a rule :: On the whole, people liked the film.
Alternatives :: alternatively, instead, otherwise, or else :: Leave now; otherwise, you'll be late.
Conclusion :: in conclusion, to sum up, overall, in short :: To sum up, both sides have a point.
`), ["Use", "Linking words", "Example"], "Groups", "contrast, therefore, conclusion…", "Two or three linking words in a paragraph are enough. IELTS examiners mark down answers that force one into every sentence."),
  "language.hindi-antonyms": sheet(rowsOf(`
अंधकार :: प्रकाश :: darkness – light
अमीर :: गरीब :: rich – poor
अपना :: पराया :: one's own – someone else's
आदि :: अंत :: beginning – end
आय :: व्यय :: income – expense
आशा :: निराशा :: hope – despair
आकाश :: पाताल :: sky – underworld
आयात :: निर्यात :: import – export
इच्छा :: अनिच्छा :: willingness – unwillingness
उचित :: अनुचित :: proper – improper
उत्तर :: प्रश्न :: answer – question
उत्थान :: पतन :: rise – fall
उदय :: अस्त :: rising – setting
उधार :: नकद :: credit – cash
उपकार :: अपकार :: favour – harm
उपस्थित :: अनुपस्थित :: present – absent
एकता :: अनेकता :: unity – diversity
कठोर :: कोमल :: hard – soft
कृतज्ञ :: कृतघ्न :: grateful – ungrateful
क्रय :: विक्रय :: buying – selling
गुण :: दोष :: merit – fault
ज्ञान :: अज्ञान :: knowledge – ignorance
जन्म :: मृत्यु :: birth – death
जय :: पराजय :: victory – defeat
दिन :: रात :: day – night
देव :: दानव :: god – demon
धर्म :: अधर्म :: righteousness – wickedness
नवीन :: प्राचीन :: new – ancient
निर्माण :: विनाश :: creation – destruction
न्याय :: अन्याय :: justice – injustice
पाप :: पुण्य :: sin – virtue
प्रशंसा :: निंदा :: praise – blame
मान :: अपमान :: honour – insult
मित्र :: शत्रु :: friend – enemy
यश :: अपयश :: fame – disgrace
राजा :: रंक :: king – pauper
लाभ :: हानि :: profit – loss
वरदान :: अभिशाप :: blessing – curse
विष :: अमृत :: poison – nectar
सजीव :: निर्जीव :: living – non-living
सत्य :: असत्य :: truth – falsehood
सफल :: असफल :: successful – unsuccessful
साक्षर :: निरक्षर :: literate – illiterate
सुख :: दुख :: happiness – sorrow
स्वतंत्र :: परतंत्र :: free – dependent
स्वर्ग :: नरक :: heaven – hell
स्वदेश :: विदेश :: homeland – foreign land
`), ["शब्द", "विलोम", "English"], "Pairs", "दिन, victory…"),
  "language.hindi-muhavare": sheet(rowsOf(`
अंगूठा दिखाना :: साफ़ मना कर देना :: to refuse flatly
अंधे की लाठी :: एकमात्र सहारा :: someone's only support
अपना उल्लू सीधा करना :: अपना मतलब निकालना :: to serve one's own interest
अपने पैरों पर खड़ा होना :: आत्मनिर्भर होना :: to stand on one's own feet
आँखों का तारा :: बहुत प्यारा :: the apple of someone's eye
आँखें खुलना :: सच समझ में आना :: to realise the truth
आग बबूला होना :: बहुत क्रोधित होना :: to be furious
आसमान सिर पर उठाना :: बहुत शोर करना :: to make a great noise
ईंट से ईंट बजाना :: पूरी तरह नष्ट करना :: to destroy completely
ईद का चाँद होना :: बहुत दिनों बाद दिखना :: to be seen very rarely
उल्टी गंगा बहाना :: नियम के विपरीत काम करना :: to do things the wrong way round
एक और एक ग्यारह होना :: एकता में शक्ति होना :: unity is strength
कमर कसना :: तैयार होना :: to get ready for a task
कान भरना :: चुगली करना :: to poison someone's mind
कान पर जूँ न रेंगना :: कोई असर न होना :: to pay no attention at all
खून पसीना एक करना :: कड़ी मेहनत करना :: to work very hard
गागर में सागर भरना :: कम शब्दों में बहुत कहना :: to say much in few words
घी के दिए जलाना :: खुशी मनाना :: to celebrate with joy
घोड़े बेचकर सोना :: निश्चिंत होकर सोना :: to sleep like a log
चार चाँद लगाना :: शोभा बढ़ाना :: to add to the beauty
छक्के छुड़ाना :: बुरी तरह हराना :: to defeat soundly
जान पर खेलना :: प्राणों की बाज़ी लगाना :: to risk one's life
टाँग अड़ाना :: दखल देना :: to interfere
दाल न गलना :: काम न बनना :: to fail in one's trick
दाँत खट्टे करना :: पराजित करना :: to give a crushing defeat
दिन दूना रात चौगुना बढ़ना :: बहुत तेज़ी से उन्नति करना :: to grow by leaps and bounds
नाक कटना :: बदनामी होना :: to lose face
नाक में दम करना :: बहुत परेशान करना :: to harass
नौ दो ग्यारह होना :: भाग जाना :: to run away
पहाड़ टूट पड़ना :: भारी विपत्ति आना :: to be struck by disaster
पानी पानी होना :: बहुत लज्जित होना :: to be deeply ashamed
फूला न समाना :: बहुत खुश होना :: to be overjoyed
बाल बाँका न होना :: कुछ भी नुकसान न होना :: to be completely unharmed
मुँह में पानी आना :: जी ललचाना :: to have one's mouth water
राई का पहाड़ बनाना :: छोटी बात को बढ़ाना :: to make a mountain out of a molehill
लोहे के चने चबाना :: बहुत कठिन काम करना :: to do something very hard
श्रीगणेश करना :: शुरुआत करना :: to begin
हवा से बातें करना :: बहुत तेज़ दौड़ना :: to go very fast
हाथ मलना :: पछताना :: to regret
हाथ पाँव फूलना :: घबरा जाना :: to panic
`), ["मुहावरा", "अर्थ", "English meaning"], "Muhavare", "नाक, regret, भाग…"),
  "business.hr-interview-questions": sheet(rowsOf(`
Tell me about yourself. :: A short story that fits the job :: Present, past, future: what you do now, one or two achievements, why this role. Under 90 seconds.
Why do you want to work here? :: Whether you did your homework :: Name one real thing about the company and link it to your skills.
What are your strengths? :: Proof, not adjectives :: Pick two that the job needs and give an example of each.
What is your greatest weakness? :: Honesty and self-improvement :: Name a real but manageable one and what you are doing about it.
Why should we hire you? :: A clear match :: Match your skills to their top two needs, with a result you achieved.
Where do you see yourself in five years? :: Whether you will stay and grow :: Talk about skills and responsibility you want to build in this field.
Why are you leaving your job? :: Attitude towards past employers :: Stay positive: growth, new challenges, location. Never complain.
Why is there a gap in your resume? :: Honesty :: State the reason briefly, then what you learned or did in that time.
Describe a challenge you faced. :: How you solve problems :: Use STAR: situation, task, action, result.
Tell me about a failure. :: Whether you learn :: Pick a real one, own it, and say what you changed after.
Describe a conflict with a colleague. :: Maturity :: Show that you listened, found common ground and kept the work moving.
How do you handle pressure? :: Method :: Explain how you list, prioritise and communicate, with an example.
How do you prioritise your work? :: Organisation :: Urgency and impact, a daily list, and telling people early about delays.
Give an example of leadership. :: Initiative, even without a title :: A project, event or team where people followed your plan.
Are you a team player? :: Balance :: Yes, with an example, and mention that you can also work alone.
What is your expected salary? :: Whether you fit the budget :: Give a researched range and say you are open to discussing the full offer.
Are you willing to relocate or work shifts? :: Practical fit :: Be honest. A false yes causes trouble later.
Tell me about your final-year project. :: Whether you did the work yourself :: Problem, your part, tools used, result, what you'd improve.
Why are your marks low? :: Honesty :: Own it, then point to projects, skills or later improvement.
What do you know about our company? :: Interest :: What they sell, who buys it, and one recent item of news.
What motivates you? :: Fit with the daily work :: Link it to tasks you will really do in the job.
When can you start? :: Notice period :: Give the real date after your notice period.
Do you have any questions for us? :: Real interest :: Always ask: what does success look like in the first six months?
`), ["Question", "What they want to know", "How to answer"], "Questions", "salary, weakness, fresher project…", "Practise aloud, not only in your head. Two or three true stories from your work or college can answer most of these."),
  "business.resume-action-verbs": sheet(rowsOf(`
Leadership :: led, managed, directed, supervised, mentored, coordinated :: Led a team of 6 to finish the project two weeks early
Achievement :: achieved, exceeded, delivered, won, completed :: Exceeded the yearly sales target by 18%
Improvement :: improved, increased, reduced, streamlined, simplified, upgraded :: Reduced report time from 3 hours to 20 minutes
Creation :: built, designed, developed, launched, created, founded :: Built a booking website used by 400 customers
Analysis :: analysed, researched, evaluated, measured, forecast, identified :: Analysed 2,000 survey replies to find the top 3 complaints
Technical :: programmed, automated, tested, deployed, debugged, integrated :: Automated monthly backups with a Python script
Finance :: audited, budgeted, reconciled, calculated, saved :: Reconciled 300 vendor accounts with no open items
Communication :: presented, wrote, negotiated, persuaded, explained :: Presented findings to 50 senior staff
Teaching :: taught, trained, coached, guided, tutored :: Trained 12 new joiners in the billing system
Organising :: planned, organised, scheduled, arranged, prepared :: Organised a college fest for 1,500 visitors
Sales and marketing :: sold, promoted, generated, grew, converted :: Grew the Instagram page from 0 to 8,000 followers
Customer service :: resolved, assisted, supported, handled, advised :: Resolved about 40 customer calls a day
Teamwork :: collaborated, partnered, contributed, assisted :: Collaborated with design and sales on the new catalogue
`), ["Skill", "Verbs", "Example line"], "Skill groups", "leadership, fresher, sales…", "Start each line with a verb and end with a number where you can. Change the examples to your own true results."),
  "business.journal-entries": sheet(rowsOf(`
Started business with cash :: Cash A/c :: Capital A/c
Cash deposited into the bank :: Bank A/c :: Cash A/c
Cash withdrawn from the bank for office use :: Cash A/c :: Bank A/c
Bought goods for cash :: Purchases A/c :: Cash A/c
Bought goods on credit :: Purchases A/c :: Supplier's (creditor's) A/c
Sold goods for cash :: Cash A/c :: Sales A/c
Sold goods on credit :: Customer's (debtor's) A/c :: Sales A/c
Goods returned to a supplier :: Supplier's A/c :: Purchases Return A/c
Goods returned by a customer :: Sales Return A/c :: Customer's A/c
Paid a creditor and received a discount :: Creditor's A/c :: Cash or Bank A/c; Discount Received A/c
Received from a debtor and allowed a discount :: Cash or Bank A/c; Discount Allowed A/c :: Debtor's A/c
Paid rent, salary or wages :: Rent, Salary or Wages A/c :: Cash or Bank A/c
Bought furniture or machinery :: Furniture or Machinery A/c :: Cash, Bank or Supplier's A/c
Charged depreciation :: Depreciation A/c :: Asset A/c (or Accumulated Depreciation)
Owner took cash for personal use :: Drawings A/c :: Cash A/c
Owner took goods for personal use :: Drawings A/c :: Purchases A/c
Took a bank loan :: Bank A/c :: Bank Loan A/c
Paid interest on the loan :: Interest A/c :: Bank A/c
Received interest or commission :: Cash or Bank A/c :: Interest or Commission Received A/c
Salary due but not paid :: Salary A/c :: Outstanding Salary A/c
Insurance paid in advance :: Prepaid Insurance A/c :: Insurance A/c
Income earned but not yet received :: Accrued Income A/c :: Income A/c
Income received in advance :: Income A/c :: Income Received in Advance A/c
Bad debt written off :: Bad Debts A/c :: Debtor's A/c
Recovered a bad debt :: Cash A/c :: Bad Debts Recovered A/c
Goods given as free samples :: Advertisement A/c :: Purchases A/c
Goods given to charity :: Charity A/c :: Purchases A/c
Goods lost by fire :: Loss by Fire A/c :: Purchases A/c
Bought goods within the state with GST :: Purchases A/c; Input CGST A/c; Input SGST A/c :: Cash, Bank or Supplier's A/c
Sold goods within the state with GST :: Cash, Bank or Debtor's A/c :: Sales A/c; Output CGST A/c; Output SGST A/c
Sold goods to another state with GST :: Cash, Bank or Debtor's A/c :: Sales A/c; Output IGST A/c
Closed the year with a net profit :: Profit and Loss A/c :: Capital A/c
`), ["Transaction", "Debit", "Credit"], "Entries", "drawings, GST, discount…", "Golden rules: debit the receiver, credit the giver (personal); debit what comes in, credit what goes out (real); debit expenses and losses, credit incomes and gains (nominal)."),
  "developer.javascript-cheat-sheet": sheet(rowsOf(`
Variables :: const name = "Asha"; let count = 0; :: Use const unless the value changes
Template string :: \`Hello \${name}\` :: Backticks, with values inside \${ }
Arrow function :: const add = (a, b) => a + b; :: Returns the expression
Default value :: function greet(name = "friend") { } :: Used when nothing is passed
Destructuring :: const { id, name } = user; const [first] = list; :: Pull values out
Spread :: const all = [...a, ...b]; const copy = { ...user, age: 20 }; :: Copy and join
Optional chaining :: user?.address?.city :: undefined instead of an error
Fallback :: value ?? "none" :: Only for null or undefined
Strict equality :: a === b :: Compares without changing types
Ternary :: age >= 18 ? "adult" : "minor" :: Short if and else
Loop over values :: for (const x of list) { } :: Arrays, strings, sets
Loop over an object :: for (const [k, v] of Object.entries(obj)) { } :: Keys and values
map :: nums.map((n) => n * 2) :: New array of the same length
filter :: nums.filter((n) => n > 10) :: Keeps matching items
reduce :: nums.reduce((sum, n) => sum + n, 0) :: One value from many
find :: users.find((u) => u.id === 5) :: First match or undefined
some and every :: nums.some((n) => n < 0) :: true or false
includes :: list.includes("a") :: Is it there?
Sort numbers :: nums.sort((a, b) => a - b) :: Without the function, it sorts as text
Add and remove :: list.push(x); list.pop(); list.shift(); list.unshift(x) :: End, end, start, start
slice and splice :: list.slice(1, 3); list.splice(1, 2) :: slice copies, splice changes the array
Remove repeats :: [...new Set(list)] :: Unique values
Split and join :: "a,b".split(","); list.join("-") :: Text to array and back
Trim and replace :: s.trim(); s.replaceAll("a", "b") :: Strings are never changed in place
Text to number :: Number("42"); parseInt("42px", 10) :: NaN if it fails
Round :: Math.round(x); x.toFixed(2) :: toFixed returns text
Random whole number :: Math.floor(Math.random() * 6) + 1 :: 1 to 6; not for passwords
JSON :: JSON.stringify(obj); JSON.parse(text) :: Object to text and back
Fetch data :: const res = await fetch(url); const data = await res.json(); :: Inside an async function
Handle errors :: try { } catch (err) { } finally { } :: Also catches awaited errors
Run together :: await Promise.all([a(), b()]) :: Waits for all
Timer :: setTimeout(fn, 1000); const id = setInterval(fn, 1000); clearInterval(id); :: Milliseconds
Find an element :: document.querySelector(".card") :: First match for a CSS selector
Listen for a click :: btn.addEventListener("click", () => { }) :: Runs on each click
Change text safely :: el.textContent = "Hi" :: Safer than innerHTML
Classes :: class Dog extends Animal { constructor(n) { super(n); } } :: super runs the parent
Modules :: export const x = 1; import { x } from "./file.js"; :: One file to another
`), ["Task", "Code", "Notes"], "Examples", "loop, array, fetch…"),
  "developer.css-cheat-sheet": sheet(rowsOf(`
Centre anything :: display: grid; place-items: center; :: On the parent
Row of items :: display: flex; gap: 16px; :: Items sit side by side
Column of items :: display: flex; flex-direction: column; :: Main axis goes down
Space along the main axis :: justify-content: space-between; :: Also center, flex-end, space-around, space-evenly
Align across :: align-items: center; :: Also stretch, flex-start, baseline
Wrap to new lines :: flex-wrap: wrap; :: Good for chips and cards
Fill the free space :: flex: 1; :: On the item
Push one item to the end :: margin-left: auto; :: On the item
Stop shrinking :: flex-shrink: 0; :: For icons and avatars
Equal columns :: display: grid; grid-template-columns: repeat(3, 1fr); :: Three equal columns
Responsive cards :: grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); :: No media query needed
Sidebar layout :: grid-template-columns: 240px 1fr; :: Fixed side, flexible content
Span columns :: grid-column: span 2; :: On the item; 1 / -1 fills the row
Media query :: @media (min-width: 768px) { } :: Mobile first
Dark mode :: @media (prefers-color-scheme: dark) { } :: Follows the device
Less motion :: @media (prefers-reduced-motion: reduce) { } :: Respect this setting
Variables :: :root { --brand: #f97316; } color: var(--brand); :: Reuse colours and sizes
Fluid text :: font-size: clamp(1rem, 2vw + 0.5rem, 2rem); :: Smallest, preferred, largest
Cut long text :: overflow: hidden; text-overflow: ellipsis; white-space: nowrap; :: One line with dots
Sticky header :: position: sticky; top: 0; :: Stays while scrolling
Place over the parent :: position: absolute; inset: 0; :: Parent needs position: relative
Keep image shape :: aspect-ratio: 16 / 9; object-fit: cover; :: Crops instead of stretching
Include padding in width :: box-sizing: border-box; :: Usually set on everything
Hover and focus :: a:hover { } button:focus-visible { } :: Keep a visible focus ring
Every other row :: tr:nth-child(even) { } :: Striped tables
First, last, not :: li:first-child { } li:last-child { } li:not(:last-child) { } :: Handy for borders
Parent with a child :: .card:has(img) { } :: Style a parent by its content
Smooth change :: transition: transform 200ms ease; :: Animate transform and opacity for speed
Centre a block :: max-width: 720px; margin-inline: auto; :: For page content
`), ["Task", "CSS", "Notes"], "Examples", "center, grid, dark…"),
  "developer.java-cheat-sheet": sheet(rowsOf(`
Main method :: public static void main(String[] args) { } :: The program starts here
Print :: System.out.println("Hi"); :: print stays on the same line
Read input :: Scanner sc = new Scanner(System.in); int n = sc.nextInt(); :: import java.util.Scanner
Basic types :: int, long, double, char, boolean :: String is a class, not a basic type
Text to number :: Integer.parseInt("42"); String.valueOf(42); :: And back
Compare text :: a.equals(b) :: == compares references, not text
String methods :: s.length(); s.charAt(0); s.substring(1, 3); s.toUpperCase(); :: substring leaves out the end index
Build text :: StringBuilder sb = new StringBuilder(); sb.append("a"); sb.reverse(); :: Fast inside loops
Array :: int[] a = {3, 1, 2}; Arrays.sort(a); a.length :: Size is fixed
2D array :: int[][] m = new int[3][4]; :: 3 rows, 4 columns
For loop :: for (int i = 0; i < n; i++) { } :: Classic loop
For each :: for (int x : a) { } :: Reads every item
Switch :: switch (day) { case 1 -> System.out.println("Mon"); default -> { } } :: Arrow form needs Java 14+
ArrayList :: List<String> list = new ArrayList<>(); list.add("a"); list.get(0); list.size(); :: Grows as needed
HashMap :: Map<String, Integer> m = new HashMap<>(); m.put("a", 1); m.getOrDefault("b", 0); :: Fast lookup by key
HashSet :: Set<Integer> s = new HashSet<>(); s.add(5); s.contains(5); :: No repeats
Queue and stack :: Deque<Integer> d = new ArrayDeque<>(); d.push(1); d.pop(); d.offer(2); d.poll(); :: Better than Stack
Class :: class Dog { private String name; Dog(String name) { this.name = name; } } :: Private fields, public methods
Inheritance :: class Dog extends Animal { } :: One parent class only
Interface :: interface Shape { double area(); } class Circle implements Shape { } :: A class can have many
Override :: @Override public String toString() { return name; } :: Same method, new behaviour
Abstract class :: abstract class Shape { abstract double area(); } :: Can't be created directly
Exception :: try { } catch (Exception e) { } finally { } :: finally runs either way
Throw :: throw new IllegalArgumentException("bad age"); :: Stop with a clear message
Lambda :: list.forEach(x -> System.out.println(x)); :: Java 8+
Stream :: list.stream().filter(x -> x > 5).map(x -> x * 2).toList(); :: toList needs Java 16+
Record :: record Point(int x, int y) { } :: Data class in one line, Java 16+
Constant :: static final double RATE = 0.18; :: Can't be changed
Thread :: new Thread(() -> work()).start(); :: start, not run
Access levels :: public, protected, (none), private :: Everyone; package and children; package; class only
`), ["Task", "Code", "Notes"], "Examples", "array, map, class…"),
  "developer.big-o": sheet(rowsOf(`
Array: read by index :: O(1) :: Search O(n); insert or delete in the middle O(n)
Dynamic array: add at the end :: O(1) on average :: O(n) when it has to grow
Linked list: add at the start :: O(1) :: Search and read by position O(n)
Stack and queue :: O(1) push, pop, enqueue, dequeue :: Search O(n)
Hash table :: O(1) average for search, insert, delete :: O(n) in the worst case
Binary search tree :: O(log n) average for search, insert, delete :: O(n) if it becomes a chain
AVL and red-black tree :: O(log n) always :: Balances itself
Binary heap :: O(log n) insert and remove top :: Reading the top is O(1); building is O(n)
Trie :: O(L) search and insert :: L is the length of the word
Linear search :: O(n) :: Works on unsorted data
Binary search :: O(log n) :: Data must be sorted
Bubble sort :: O(n²) average and worst :: Best O(n) with an early stop; space O(1); stable
Selection sort :: O(n²) always :: Space O(1); not stable
Insertion sort :: O(n²) average and worst :: Best O(n); good for small or nearly sorted data; stable
Merge sort :: O(n log n) always :: Space O(n); stable
Quick sort :: O(n log n) average, O(n²) worst :: Space O(log n) average; not stable
Heap sort :: O(n log n) always :: Space O(1); not stable
Counting sort :: O(n + k) :: k is the range of values; space O(n + k)
Radix sort :: O(d(n + k)) :: d is the number of digits
BFS and DFS :: O(V + E) :: V vertices, E edges, with an adjacency list
Dijkstra with a binary heap :: O((V + E) log V) :: No negative weights
Bellman–Ford :: O(V × E) :: Allows negative weights
Floyd–Warshall :: O(V³) :: Shortest paths between all pairs
Kruskal's MST :: O(E log E) :: Sorts the edges
Prim's MST with a binary heap :: O(E log V) :: Grows one tree
Topological sort :: O(V + E) :: Only for graphs without cycles
0/1 knapsack (DP) :: O(n × W) :: W is the capacity
Longest common subsequence :: O(m × n) :: Lengths of the two strings
All subsets :: O(2ⁿ) :: Listing them takes O(n × 2ⁿ)
All permutations :: O(n!) :: Listing them takes O(n × n!)
`), ["Algorithm or structure", "Time", "Notes"], "Entries", "sort, tree, O(log n)…", "From fast to slow: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ), O(n!)."),
};
