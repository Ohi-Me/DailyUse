const COLOURS = ["#ff7a55", "#ef6a4c", "#2f9e6b", "#df4527", "#feba7d", "#fff"];

/** Paper windows, stars and strips fly out of an element and fall. Nothing happens for people who prefer less motion. */
export function burst(from: Element, pieces = 26, power = 1) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = from.getBoundingClientRect(), sky = document.createElement("div");
  sky.className = "confetti";
  sky.setAttribute("aria-hidden", "true");
  document.body.append(sky);
  const flights = Array.from({ length: pieces }, (_, i) => {
    const bit = document.createElement("i"), angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, far = (90 + Math.random() * 170) * power;
    const x = Math.cos(angle) * far, y = Math.sin(angle) * far, spin = (Math.random() - 0.5) * 900;
    bit.dataset.cut = ["window", "strip", "dot"][i % 3];
    bit.style.background = COLOURS[i % COLOURS.length];
    bit.style.left = `${r.left + r.width * (0.35 + Math.random() * 0.3)}px`;
    bit.style.top = `${r.top + r.height / 2}px`;
    sky.append(bit);
    return bit.animate(
      [
        { transform: "translate(0,0) scale(.3)", opacity: 1, easing: "cubic-bezier(.1,.8,.4,1)" },
        { transform: `translate(${x}px,${y}px) rotate(${spin / 2}deg) scale(1)`, opacity: 1, offset: 0.42, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: `translate(${x * 1.3}px,${y + 260 * power}px) rotate(${spin}deg) scale(.9)`, opacity: 0 },
      ],
      { duration: 1100 + Math.random() * 700 * power, delay: Math.random() * 90, fill: "both" },
    ).finished;
  });
  void Promise.allSettled(flights).then(() => sky.remove());
}
