import { describe, expect, it } from "vitest";
import { OBJECTS } from "@/components/site/objects";
import { drop, step } from "@/lib/pile";
import { tools } from "@/registry";

describe("the drawer on the home page", () => {
  it.each([[360, 362, 39], [390, 362, 42], [430, 362, 46], [820, 340, 48], [1366, 340, 58], [2560, 340, 58]])("comes to rest inside a %i wide box", (w, h, r) => {
    const bodies = drop(OBJECTS.map((o) => r * o.size), w);
    let moving = 9, frames = 0;
    while (moving >= 0.55 && frames < 480) {
      moving = step(bodies, w, h, frames);
      frames++;
    }
    expect(frames).toBeLessThan(480);
    for (const b of bodies) {
      expect(b.x).toBeGreaterThanOrEqual(b.r - 1);
      expect(b.x).toBeLessThanOrEqual(w - b.r + 1);
      expect(b.y).toBeLessThanOrEqual(h - b.r + 1);
      expect(Math.abs(b.a)).toBeLessThan(40);
    }
    for (const [i, p] of bodies.entries())
      for (const q of bodies.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan((p.r + q.r) * 0.85);
  });
  it("leaves an object alone while it is held", () => {
    const [a, b] = drop([40, 40], 400);
    Object.assign(a, { x: 200, y: 200, held: true });
    Object.assign(b, { x: 200, y: 150, vx: 0 });
    for (let i = 0; i < 60; i++) step([a, b], 400, 400);
    expect([a.x, a.y]).toEqual([200, 200]);
  });
  it("only holds objects that open a live tool", () => {
    const live = new Set(tools.map((t) => t.slug));
    expect(OBJECTS.filter((o) => !live.has(o.slug)).map((o) => o.slug)).toEqual([]);
  });
});
