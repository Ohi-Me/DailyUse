/** Every portrait on the site. Loaded only when one is about to be shown; the list of them lives in lib/cast. */
import { memo } from "react";
import type { CharacterId } from "@/lib/cast";
import { paintOf, type Look, type Stock } from "@/lib/look";
import { ANIMALS } from "./animals";
import { DRESS_UP } from "./dress-up";
import { FANTASY } from "./fantasy";
import { Person } from "./parts";
import { PEOPLE } from "./people";
import { WORK } from "./work";

const PERSONS = { ...PEOPLE, ...WORK, ...DRESS_UP };
const BEASTS = { ...ANIMALS, ...FANTASY };
const isPerson = (id: CharacterId): id is keyof typeof PERSONS => id in PERSONS;

export function Art({ id, stock, look }: { id: CharacterId; stock: Stock; look?: Look }) {
  const paint = paintOf(stock, look);
  return isPerson(id) ? <Person paint={paint} art={PERSONS[id](paint)} /> : BEASTS[id](paint);
}

export const Portrait = memo(function Portrait({ box = "0 0 64 64", ...art }: { id: CharacterId; stock: Stock; look?: Look; box?: string }) {
  return (
    <svg viewBox={box} aria-hidden="true">
      <Art {...art} />
    </svg>
  );
});
