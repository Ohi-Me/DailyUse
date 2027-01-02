/** A small motion engine for the objects in the home page drawer: round bodies that fall, bump and come to rest. */
export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Tilt in degrees, its speed, and the tilt the object likes to rest at. */
  a: number;
  va: number;
  rest: number;
  /** Held by a finger or the pointer, so nothing else may move it. */
  held?: boolean;
}

const GRAVITY = 0.42, BOUNCE = 0.28, MAX_SPEED = 38, PASSES = 6;

/** After this many frames without a touch, everything is slowed until it stops, so no pile trembles for ever. */
const TIRED = 260;

/**
 * Moves everything by one frame inside a box of w by h (open at the top). Returns how much is still moving.
 * `age` is the number of frames since someone last touched the pile.
 */
export function step(bodies: Body[], w: number, h: number, age = 0): number {
  const drag = age < TIRED ? 1 : Math.max(0, 1 - (age - TIRED) / 160);
  for (const b of bodies) {
    if (b.held) continue;
    b.vx *= drag;
    b.vy = b.vy * drag + GRAVITY * drag;
    b.va *= drag;
    b.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vx * 0.992));
    b.vy = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vy));
    b.x += b.vx;
    b.y += b.vy;
    b.va = (b.va + (b.rest - b.a) * 0.012 * drag + b.vx * 0.05) * 0.93;
    b.a += b.va;
  }
  for (let pass = 0; pass < PASSES; pass++) {
    for (let i = 0; i < bodies.length; i++) {
      const p = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const q = bodies[j];
        let dx = q.x - p.x;
        const dy = q.y - p.y, min = p.r + q.r;
        if (Math.abs(dx) >= min || Math.abs(dy) >= min) continue;
        if (dx === 0 && dy === 0) dx = 0.01;
        const d = Math.hypot(dx, dy);
        if (d >= min) continue;
        const nx = dx / d, ny = dy / d, push = (min - d) * (p.held || q.held ? 1 : 0.5);
        if (!p.held) {
          p.x -= nx * push;
          p.y -= ny * push;
        }
        if (!q.held) {
          q.x += nx * push;
          q.y += ny * push;
        }
        const speed = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (speed >= 0) continue;
        // Slow contacts don't bounce, or a resting pile would never stop trembling.
        const hit = -speed * (speed < -1.5 ? 1 + BOUNCE : 1) * (p.held || q.held ? 1 : 0.5);
        if (!p.held) {
          p.vx -= hit * nx;
          p.vy -= hit * ny;
        }
        if (!q.held) {
          q.vx += hit * nx;
          q.vy += hit * ny;
        }
      }
    }
    for (const b of bodies) {
      if (b.held) continue;
      if (b.x > w - b.r) {
        b.x = w - b.r;
        b.vx = -Math.abs(b.vx) * BOUNCE;
      }
      if (b.x < b.r) {
        b.x = b.r;
        b.vx = Math.abs(b.vx) * BOUNCE;
      }
      if (b.y > h - b.r) {
        b.y = h - b.r;
        b.vy = b.vy > 1.5 ? -b.vy * BOUNCE : 0;
        b.vx *= 0.97;
      }
    }
  }
  let moving = 0;
  for (const b of bodies) moving = Math.max(moving, b.held ? 9 : 0, Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.va));
  return moving;
}

/** Where the objects start: above the box, spread out, the same for everyone so tests can repeat it. */
export function drop(sizes: number[], w: number): Body[] {
  return sizes.map((r, i) => {
    const spread = ((i * 0.618 + 0.18) % 1) * Math.max(1, w - 2 * r) + r;
    return { x: spread, y: -r - i * r * 0.9, vx: ((i * 37) % 7) - 3, vy: 0, r, a: ((i * 53) % 90) - 45, va: 0, rest: ((i * 29) % 25) - 12 };
  });
}
