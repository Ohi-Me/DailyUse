import { skyBody } from "@/lib/day";

/** The painted sky used by the home page window and the sign-in page. Colours come from data-phase on a .day-window. */
export function Sky({ time }: { time: number }) {
  const { body, x, y } = skyBody(time);
  return (
    <div className="day-sky" aria-hidden="true">
      <div className="day-stars" />
      {/* The outer box moves sideways and the inner one up, so together they follow the arc. */}
      <div key={body} className="day-track" style={{ transform: `translateX(${x * 100}%)` }}>
        <div className="day-climb" style={{ transform: `translateY(${-y * 100}%)` }}>
          <span className={body === "sun" ? "day-sun" : "day-moon"} />
        </div>
      </div>
      <div className="day-cloud" />
      <div className="day-birds">
        <svg viewBox="0 0 60 24" className="h-full w-full">
          <path className="day-bird" d="M2 10q5-7 10 0q5-7 10 0" />
          <path className="day-bird" d="M30 18q4-6 8 0q4-6 8 0" />
        </svg>
      </div>
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="day-hills">
        <path d="M0 62C70 22 130 26 200 58s140 34 200-8v70H0Z" className="day-hill-far" />
        <path d="M0 92c60-26 120-30 190-8s140 22 210-10v46H0Z" className="day-hill-near" />
      </svg>
    </div>
  );
}
