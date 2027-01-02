import type { Look, Stock } from "./look";

/** Everyone who can be a profile picture. Only the list: the drawings load when one is shown (components/site/art). */
export type GroupId = "kids" | "women" | "men" | "animals" | "fantasy";
export const GROUPS: readonly { id: GroupId; label: string }[] = [
  { id: "kids", label: "Kids" },
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
  { id: "animals", label: "Animals" },
  { id: "fantasy", label: "Fantasy" },
];

const PERSON = ["skin", "hair", "wear", "glasses"] as const satisfies readonly (keyof Look)[];
const COVERED = ["skin", "wear", "glasses"] as const;
const DRESSED = ["wear", "glasses"] as const;
const PLAIN = ["wear"] as const;

/** Colours a portrait starts with: skin, hair and clothes as places in SKINS, HAIRS and WEARS. */
const s = (skin: number, hair: number, wear: number, glasses = false): Stock => ({ skin, hair, wear, glasses });
const w = (wear: number): Stock => s(0, 0, wear);

export const CAST = [
  { id: "girl-plaits", label: "Girl with plaits", group: "kids", stock: s(2, 0, 0), can: PERSON },
  { id: "boy-tousled", label: "Boy with messy hair", group: "kids", stock: s(0, 2, 1), can: PERSON },
  { id: "girl-puffs", label: "Girl with two puffs", group: "kids", stock: s(4, 0, 5), can: PERSON },
  { id: "boy-patka", label: "Boy in a patka", group: "kids", stock: s(2, 0, 5), can: COVERED },
  { id: "girl-bob", label: "Girl with a bob", group: "kids", stock: s(0, 0, 7), can: PERSON },
  { id: "boy-curls", label: "Boy with curls", group: "kids", stock: s(3, 1, 2), can: PERSON },
  { id: "baby", label: "Baby", group: "kids", stock: s(1, 2, 4), can: PERSON },
  { id: "boy-cap", label: "Boy in a cap", group: "kids", stock: s(1, 4, 3), can: PERSON },
  { id: "girl-raincoat", label: "Girl in a raincoat", group: "kids", stock: s(1, 3, 2), can: PERSON },
  { id: "boy-dino", label: "Boy in a dino hood", group: "kids", stock: s(3, 1, 3), can: PERSON },
  { id: "girl-ponytail", label: "Girl with a ponytail", group: "kids", stock: s(2, 0, 5), can: PERSON },
  { id: "toddler-bunny", label: "Toddler in a bunny hood", group: "kids", stock: s(0, 4, 7), can: PERSON },

  { id: "woman-waves", label: "Woman with wavy hair", group: "women", stock: s(1, 2, 4), can: PERSON },
  { id: "woman-sari", label: "Woman in a sari", group: "women", stock: s(3, 0, 7), can: PERSON },
  { id: "woman-headwrap", label: "Woman with a headband", group: "women", stock: s(5, 0, 2), can: PERSON },
  { id: "woman-hijab", label: "Woman in a hijab", group: "women", stock: s(2, 0, 6), can: COVERED },
  { id: "woman-bob", label: "Woman in a blazer", group: "women", stock: s(0, 0, 0), can: PERSON },
  { id: "woman-plait", label: "Woman with a long plait", group: "women", stock: s(4, 0, 3), can: PERSON },
  { id: "woman-pixie", label: "Woman with short hair", group: "women", stock: s(0, 3, 5), can: PERSON },
  { id: "grandmother", label: "Grandmother", group: "women", stock: s(2, 5, 1, true), can: PERSON },
  { id: "woman-doctor", label: "Doctor", group: "women", stock: s(3, 1, 4), can: PERSON },
  { id: "woman-engineer", label: "Engineer", group: "women", stock: s(1, 3, 2), can: PERSON },
  { id: "woman-pilot", label: "Pilot", group: "women", stock: s(4, 0, 0), can: PERSON },
  { id: "woman-artist", label: "Artist", group: "women", stock: s(0, 4, 1), can: PERSON },

  { id: "man-parted", label: "Man with neat hair", group: "men", stock: s(1, 2, 5), can: PERSON },
  { id: "man-beard", label: "Man in a kurta", group: "men", stock: s(3, 0, 3), can: PERSON },
  { id: "man-turban", label: "Man in a turban", group: "men", stock: s(2, 0, 1), can: PERSON },
  { id: "man-curls", label: "Man in a hoodie", group: "men", stock: s(5, 0, 6), can: PERSON },
  { id: "man-bun", label: "Man with a bun", group: "men", stock: s(0, 4, 4), can: PERSON },
  { id: "man-moustache", label: "Man with a moustache", group: "men", stock: s(4, 0, 1), can: PERSON },
  { id: "man-bald", label: "Bald man with a beard", group: "men", stock: s(5, 0, 2), can: PERSON },
  { id: "grandfather", label: "Grandfather", group: "men", stock: s(1, 6, 0, true), can: PERSON },
  { id: "man-chef", label: "Chef", group: "men", stock: s(1, 1, 1), can: PERSON },
  { id: "man-farmer", label: "Farmer", group: "men", stock: s(4, 0, 3), can: PERSON },
  { id: "man-cricketer", label: "Cricketer", group: "men", stock: s(3, 0, 5), can: PERSON },
  { id: "man-headphones", label: "Man with headphones", group: "men", stock: s(0, 2, 6), can: PERSON },

  { id: "tiger", label: "Tiger", group: "animals", stock: w(1), can: DRESSED },
  { id: "elephant", label: "Elephant", group: "animals", stock: w(7), can: DRESSED },
  { id: "peacock", label: "Peacock", group: "animals", stock: w(1), can: DRESSED },
  { id: "panda", label: "Panda", group: "animals", stock: w(1), can: DRESSED },
  { id: "fox", label: "Fox", group: "animals", stock: w(4), can: DRESSED },
  { id: "owl", label: "Owl", group: "animals", stock: w(0), can: DRESSED },
  { id: "lion", label: "Lion", group: "animals", stock: w(4), can: DRESSED },
  { id: "rabbit", label: "Rabbit", group: "animals", stock: w(7), can: DRESSED },
  { id: "cat", label: "Cat", group: "animals", stock: w(1), can: DRESSED },
  { id: "dog", label: "Dog", group: "animals", stock: w(4), can: DRESSED },
  { id: "monkey", label: "Monkey", group: "animals", stock: w(5), can: DRESSED },
  { id: "penguin", label: "Penguin", group: "animals", stock: w(1), can: DRESSED },

  { id: "astronaut", label: "Astronaut", group: "fantasy", stock: s(4, 0, 1), can: PERSON },
  { id: "hero", label: "Superhero", group: "fantasy", stock: s(2, 3, 1), can: PERSON },
  { id: "wizard", label: "Wizard", group: "fantasy", stock: s(0, 6, 6), can: PERSON },
  { id: "pirate", label: "Pirate", group: "fantasy", stock: s(3, 1, 1), can: ["skin", "hair", "wear"] },
  { id: "robot", label: "Robot", group: "fantasy", stock: w(1), can: PLAIN },
  { id: "unicorn", label: "Unicorn", group: "fantasy", stock: w(6), can: DRESSED },
  { id: "dragon", label: "Dragon", group: "fantasy", stock: w(3), can: DRESSED },
  { id: "alien", label: "Alien", group: "fantasy", stock: w(4), can: PLAIN },
  { id: "queen", label: "Queen", group: "fantasy", stock: s(5, 0, 6), can: PERSON },
  { id: "fairy", label: "Fairy", group: "fantasy", stock: s(1, 7, 3), can: PERSON },
  { id: "ninja", label: "Ninja", group: "fantasy", stock: s(2, 0, 0), can: ["skin", "wear"] },
  { id: "yeti", label: "Yeti", group: "fantasy", stock: w(1), can: DRESSED },
] as const satisfies readonly { id: string; label: string; group: GroupId; stock: Stock; can: readonly (keyof Look)[] }[];

export type CharacterId = (typeof CAST)[number]["id"];
export interface CastMember {
  id: CharacterId;
  label: string;
  group: GroupId;
  stock: Stock;
  /** What a visitor may change on them. */
  can: readonly (keyof Look)[];
}

const byId = new Map<string, CastMember>(CAST.map((c) => [c.id, c]));
export const isCharacter = (x: unknown): x is CharacterId => typeof x === "string" && byId.has(x);
export const castOf = (id: CharacterId) => byId.get(id)!;

/** A few of everyone, shown first. */
export const MIX: readonly CharacterId[] = [
  "tiger", "woman-waves", "man-beard", "girl-puffs",
  "grandfather", "woman-hijab", "boy-dino", "astronaut",
  "woman-sari", "man-turban", "woman-doctor", "peacock",
];

/** Hats, hoods and high hair need a little more room in a round picture. */
const ROOM: Partial<Record<CharacterId, string>> = {
  "girl-puffs": "5 5 54 54",
  "boy-patka": "7 3 50 50",
  "girl-raincoat": "6 4 52 52",
  "boy-dino": "4 0 56 56",
  "girl-ponytail": "9 4 50 50",
  "toddler-bunny": "4 0 56 56",
  "woman-sari": "6 1 52 52",
  "woman-engineer": "7 1 50 50",
  "woman-pilot": "7 1 50 50",
  "woman-artist": "7 0 50 50",
  "man-chef": "6 0 52 52",
  "man-farmer": "4 0 56 56",
  "man-cricketer": "7 0 52 52",
};

/** The part of the drawing shown in small round pictures. People are cut closer, so their faces stay readable. */
export const closeUp = (id: CharacterId) => ROOM[id] ?? { kids: "8 9 48 48", women: "7 3 50 50", men: "7 3 50 50", animals: undefined, fantasy: "4 2 56 56" }[castOf(id).group];
