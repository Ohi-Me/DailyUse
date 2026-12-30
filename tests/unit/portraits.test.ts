import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Art, Portrait } from "@/components/site/art";
import { HOSTS } from "@/components/site/host-window";
import { CAST, castOf, closeUp, GROUPS, isCharacter, MIX, type CharacterId } from "@/lib/cast";
import { HAIRS, parseLook, SKINS, WEARS, type Look } from "@/lib/look";
import { parseProfile } from "@/lib/space";
import { tools } from "@/registry";

const draw = (id: CharacterId, look?: Look) => renderToStaticMarkup(createElement(Art, { id, look, stock: castOf(id).stock }));

describe("who can be a profile picture", () => {
  it("has twelve in every group, each with its own short id and name", () => {
    for (const g of GROUPS) expect(CAST.filter((c) => c.group === g.id), g.label).toHaveLength(12);
    expect(CAST).toHaveLength(GROUPS.length * 12);
    expect(new Set(CAST.map((c) => c.id)).size).toBe(CAST.length);
    expect(new Set(CAST.map((c) => c.label)).size).toBe(CAST.length);
    for (const c of CAST) expect(c.id.length, c.id).toBeLessThanOrEqual(20);
  });
  it("is the number the avatar maker promises", () => {
    expect(tools.find((t) => t.id === "image.avatar-maker")?.summary).toContain(`one of ${CAST.length} cartoon faces`);
  });
  it("starts with a mix that has someone from every group", () => {
    expect(MIX).toHaveLength(12);
    expect(new Set(MIX).size).toBe(12);
    for (const id of MIX) expect(isCharacter(id), id).toBe(true);
    for (const g of GROUPS) expect(MIX.some((id) => castOf(id).group === g.id), g.label).toBe(true);
  });
  it("gives every kind of tool a host of its own", () => {
    const hosts = Object.values(HOSTS).map((h) => h.who);
    expect(new Set(hosts).size).toBe(hosts.length);
  });
  it("keeps the round crops square and inside the drawing", () => {
    for (const c of CAST) {
      const box = closeUp(c.id);
      if (!box) continue;
      const [x, y, w, h] = box.split(" ").map(Number);
      expect(w, c.id).toBe(h);
      expect(Math.min(x, y), c.id).toBeGreaterThanOrEqual(0);
      expect(Math.max(x + w, y + h), c.id).toBeLessThanOrEqual(64);
    }
  });
});

describe("the drawings", () => {
  it.each(CAST.map((c) => c.id))("%s is drawn in full, in every colour it offers", (id) => {
    const c = castOf(id), plain = draw(id);
    expect(plain.length).toBeGreaterThan(1500);
    expect(plain).not.toMatch(/NaN|undefined|null|Infinity/);
    // Eyes that look and blink, in all of them.
    expect(plain).toContain("ch-look");
    expect(plain).toContain("ch-eyes");
    const seen = new Set([plain]);
    let shown = 1;
    const add = (look: Look) => {
      const svg = draw(id, look);
      expect(svg).not.toMatch(/NaN|undefined|null|Infinity/);
      seen.add(svg);
      shown++;
    };
    if (c.can.includes("skin")) SKINS.forEach((_, skin) => skin !== c.stock.skin && add({ skin }));
    if (c.can.includes("hair")) HAIRS.forEach((_, hair) => hair !== c.stock.hair && add({ hair }));
    if (c.can.includes("wear")) WEARS.forEach((_, wear) => wear !== c.stock.wear && add({ wear }));
    if (c.can.includes("glasses")) add({ glasses: !c.stock.glasses });
    expect(seen.size, "every choice changes the picture").toBe(shown);
  });
  it("can be shown several times on one page without sharing parts", () => {
    const page = renderToStaticMarkup(createElement("div", null, CAST.map((c) => createElement(Portrait, { key: c.id, id: c.id, stock: c.stock }))));
    const ids = Array.from(page.matchAll(/<clipPath id="([^"]+)"/g), (m) => m[1]);
    expect(ids.length).toBeGreaterThan(CAST.length / 2);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, used] of page.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(used);
  });
});

describe("a chosen look that comes back from storage", () => {
  it("keeps what is ours and drops the rest", () => {
    expect(parseLook({ skin: 2, hair: 7, wear: 0, glasses: true })).toEqual({ skin: 2, hair: 7, wear: 0, glasses: true });
    expect(parseLook({ skin: 0 })).toMatchObject({ skin: 0 });
    for (const bad of [null, "x", 4, [], {}, { skin: 6 }, { hair: -1 }, { wear: 1.5 }, { glasses: "yes" }, { skin: "2" }, { skin: NaN }]) expect(parseLook(bad), JSON.stringify(bad)).toBeUndefined();
    expect(parseLook({ skin: 99, wear: 3, extra: "<b>" })).toEqual({ skin: undefined, hair: undefined, wear: 3, glasses: undefined });
  });
  it("travels with the profile", () => {
    const p = parseProfile({ name: "Asha", audience: "study", hue: 200, since: "", pic: "woman-doctor", look: { wear: 5, hair: 40 } });
    expect(p).toMatchObject({ name: "Asha", pic: "woman-doctor", look: { wear: 5 } });
    expect(p?.look?.hair).toBeUndefined();
    expect(parseProfile({ name: "Asha", pic: "tiger", look: { wear: "red" } })?.look).toBeUndefined();
  });
});
