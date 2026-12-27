"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getPetWeeks, type PetWeek } from "@/lib/db/petWeeks";
import HabitgotchiStar3D, { loadStar } from "./HabitgotchiStar3D";
import styles from "./HabitgotchiTracker.module.css";

// ---- things you might want to change ----
const GOAL_EXERCISE = 3; // a week, the same as on the star
const GOAL_FRIENDS = 1; // a week, the same as on the star
const FIRST_MONDAY = Date.UTC(2027, 0, 4); // week 1 of 2027, the same start as the year on the star
const TIME_ZONE = "America/Los_Angeles";
const REFRESH_MS = 30_000; // look for new logs this often
const GUIDE = "#guide"; // opens the guide in My Pages

const GREEN = "#6CC24A";
const RED = "#F0605A";
const BLUE = "#4F6BFF";
const PINK = "#FF8FB8";
const GOLD = "#FFD83D";

const WEEK_MS = 7 * 86_400_000;
const EXERCISES = ["volleyball", "tennis", "gym", "hike"] as const;
const NOTHING: PetWeek = { volleyball: 0, tennis: 0, gym: 0, hike: 0, friends: 0, projects: 0 };

// Made-up weeks, so the 2026 card isn't empty. The star was only built in the
// last days of 2026, and any week it sends replaces the made-up one.
const EXAMPLES: Record<string, PetWeek> = {};
{
  const missed = [5, 6, 13, 21, 22, 28, 34, 35, 41, 46, 49];
  const projects = [4, 11, 17, 25, 31, 38, 44, 48, 51];
  for (let n = 1; n <= 51; n++) {
    const w: PetWeek = { ...NOTHING, friends: 1 + ((n * 5) % 3), projects: projects.includes(n) ? 1 : 0 };
    const times = missed.includes(n) ? 1 + (n % 2) : 3 + (n % 4 === 0 ? 1 : 0);
    for (let j = 0; j < times; j++) w[EXERCISES[(n * 3 + j * (1 + (n % 3))) % 4]]++;
    EXAMPLES[new Date(FIRST_MONDAY + (n - 53) * WEEK_MS).toISOString().slice(0, 10)] = w;
  }
}

const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 5.4 : 11.6;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return `${(12 + r * Math.cos(a)).toFixed(1)},${(12.6 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

function Mark({ star, fill }: { star?: boolean; fill: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {star ? (
        <polygon points={STAR} fill={fill} stroke="#111" strokeWidth="2" strokeLinejoin="round" />
      ) : (
        <circle cx="12" cy="12" r="9.5" fill={fill} stroke="#111" strokeWidth="2" />
      )}
    </svg>
  );
}

// Weeks are counted from FIRST_MONDAY, so 2027 is weeks 0 to 51 and 2026 is weeks -52 to -1.
const YEARS = [2026, 2027];
const startOf = (year: number) => (year - 2027) * 52;
const yearOf = (week: number) => (week < 0 ? 2026 : 2027);
const numberOf = (week: number) => week - startOf(yearOf(week)) + 1;
const mondayOf = (week: number) => new Date(FIRST_MONDAY + week * WEEK_MS);
const keyOf = (week: number) => mondayOf(week).toISOString().slice(0, 10);

function thisWeek() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date()).split("-").map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - FIRST_MONDAY) / WEEK_MS);
}

function dates(week: number) {
  const a = mondayOf(week);
  const b = new Date(a.getTime() + 6 * 86_400_000);
  const show = (x: Date) => x.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
  return `${show(a)} – ${a.getUTCMonth() === b.getUTCMonth() ? b.getUTCDate() : show(b)}`;
}

const exerciseCount = (w: PetWeek) => EXERCISES.reduce((n, k) => n + w[k], 0);
const goalsMet = (w: PetWeek) => exerciseCount(w) >= GOAL_EXERCISE && w.friends >= GOAL_FRIENDS;
const marks = (n: number, atLeast: number, fill: string) =>
  Array.from({ length: Math.max(n, atLeast) }, (_, i) => <Mark key={i} star fill={i < n ? fill : "none"} />);

export default function HabitgotchiTracker() {
  const [weeks, setWeeks] = useState<Record<string, PetWeek> | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null); // null = this week
  const [turnedTo, setTurnedTo] = useState<number | null>(null); // null = this year

  useEffect(() => {
    let gone = false;
    const load = async () => {
      if (document.hidden) return;
      setNow(thisWeek());
      const found = await getPetWeeks();
      if (!gone && found) setWeeks(found); // if it can't be read, keep showing the last totals
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      gone = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const week = picked ?? now;
  const year = turnedTo ?? (now === null ? 2026 : yearOf(now));
  const start = startOf(year);
  const get = (w: number) => weeks?.[keyOf(w)] ?? EXAMPLES[keyOf(w)] ?? NOTHING;
  const turnTo = (y: number) => {
    setTurnedTo(y);
    setPicked(null);
  };
  const known = (w: number) => weeks !== null || keyOf(w) in EXAMPLES;

  return (
    <div className={styles.tracker}>
      <SpinningStar />

      <div className={`connect-card connect-text ${styles.card}`}>
        <h3 className={`connect-header ${styles.head}`}>
          <span className={styles.year}>
            {YEARS.includes(year - 1) && (
              <button type="button" aria-label={`Back to ${year - 1}`} title={`${year - 1}`} onClick={() => turnTo(year - 1)}>
                <Arrow back />
              </button>
            )}
            {year}
            {YEARS.includes(year + 1) && (
              <button type="button" aria-label={`On to ${year + 1}`} title={`${year + 1}`} onClick={() => turnTo(year + 1)}>
                <Arrow />
              </button>
            )}
          </span>
          <span>
            {now === null ? "" : now < start ? `starts ${dates(start).split(" – ")[0]}` : now > start + 51 ? "all done!" : `week ${now - start + 1} of 52`}
          </span>
        </h3>
        <div className={styles.dots}>
          {Array.from({ length: 52 }, (_, i) => {
            const n = start + i;
            const w = get(n);
            const state =
              now === null || !known(n) || n > now ? "to come" : goalsMet(w) ? "goals met" : n === now ? "this week" : "missed";
            const fill = { "to come": "none", "goals met": GREEN, "this week": "#fff", missed: RED }[state];
            return (
              <button
                key={n}
                type="button"
                title={dates(n)}
                aria-label={`Week ${i + 1} of ${year}, ${dates(n)}, ${state}${w.projects ? ", project finished" : ""}`}
                aria-pressed={week === n}
                onClick={() => setPicked(n === now ? null : n)}
              >
                <Mark star={w.projects > 0} fill={fill} />
              </button>
            );
          })}
        </div>
        <div className={styles.key}>
          <span><Mark fill={GREEN} />goals met</span>
          <span><Mark fill={RED} />missed</span>
          <span><Mark star fill={GREEN} />project</span>
          <span><Mark fill="none" />to come</span>
        </div>
      </div>

      <div className={`connect-card connect-text ${styles.card}`} aria-live="polite">
        <h3 className={`connect-header ${styles.head}`}>
          <span>{picked === null ? "This week" : `Week ${numberOf(picked)}`}</span>
          <span>{week === null ? "" : dates(week)}</span>
        </h3>
        <WeekDetails week={week === null ? NOTHING : get(week)} isNow={picked === null} toCome={now !== null && week !== null && week > now} />
        {picked !== null && (
          <button
            type="button"
            className={styles.back}
            onClick={() => {
              setPicked(null);
              setTurnedTo(null);
            }}
          >
            Back to this week
          </button>
        )}
      </div>
    </div>
  );
}

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true">
      <path d={back ? "M8 1 2 5l6 4z" : "M2 1l6 4-6 4z"} fill="currentColor" stroke="currentColor" strokeLinejoin="round" />
    </svg>
  );
}

function WeekDetails({ week, isNow, toCome }: { week: PetWeek; isNow: boolean; toCome: boolean }) {
  if (toCome) {
    return (
      <div className={styles.week}>
        <div>This week hasn’t happened yet.</div>
      </div>
    );
  }
  const did = EXERCISES.filter((k) => week[k] > 0).map((k) => (week[k] > 1 ? `${k} ×${week[k]}` : k));
  const rows = [
    {
      title: "Exercise",
      stars: marks(exerciseCount(week), GOAL_EXERCISE, BLUE),
      text: did.length ? did.join(", ") : isNow ? "nothing yet" : "nothing",
    },
    {
      title: "Friends",
      stars: marks(week.friends, GOAL_FRIENDS, PINK),
      text: week.friends > 1 ? `saw friends ${week.friends} times` : week.friends ? "saw friends once" : isNow ? "nobody yet" : "didn’t see anyone",
    },
    {
      title: "Hardware project",
      stars: marks(week.projects, 1, GOLD),
      text: week.projects > 1 ? `finished ${week.projects}!` : week.projects ? "finished one!" : isNow ? "none finished yet" : "none finished",
    },
  ];
  return (
    <div className={styles.week}>
      {rows.map((r) => (
        <div key={r.title}>
          <div className={styles.row}>
            <span>{r.title}</span>
            <span className={styles.stars}>{r.stars}</span>
          </div>
          <small>{r.text}</small>
        </div>
      ))}
    </div>
  );
}

// The little blue star. It spins slowly. Point at it (or tap it) and it flies to
// the middle of the page, much bigger, where you can drag it around. The link under it opens the guide.
const FRAMES = 60;
const COLUMNS = 10;
const ROWS = FRAMES / COLUMNS;
const frameAt = (position: number) => {
  const f = Math.floor(position) % FRAMES;
  return `${((f % COLUMNS) / (COLUMNS - 1)) * 100}% ${(Math.floor(f / COLUMNS) / (ROWS - 1)) * 100}%`;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function SpinningStar() {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(0); // how far around the little star was when it opened
  const small = useRef<HTMLButtonElement>(null);
  const big = useRef<HTMLDivElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const flying = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const position = useRef(0);

  // how to get from the middle of the page to the little star's place
  const fly = useCallback((home: boolean) => {
    const a = small.current?.getBoundingClientRect();
    const b = big.current;
    if (!a || !b || calm()) return null;
    const x = a.left + a.width / 2 - window.innerWidth / 2;
    const y = a.top + a.height / 2 - (b.offsetTop + b.offsetHeight / 2);
    const there = { transform: `translate(${x}px, ${y}px) scale(${a.width / b.offsetWidth})` };
    const here = { transform: "none" };
    return b.animate(home ? [here, there] : [there, here], { duration: home ? 260 : 460, easing: home ? "ease-in" : "cubic-bezier(.2,.9,.25,1.08)" });
  }, []);

  const show = () => {
    setFrom(position.current / FRAMES);
    setOpen(true);
  };

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    flying.current?.setAttribute("data-leaving", "");
    const done = () => {
      closing.current = false;
      setOpen(false);
    };
    const trip = fly(true);
    if (trip) trip.onfinish = done;
    else done();
  }, [fly]);

  useLayoutEffect(() => {
    if (!open) return;
    fly(false);
    if (document.activeElement === small.current) link.current?.focus({ preventScroll: true });
  }, [open, fly]);

  // while it's big: close it when the pointer wanders off, on scroll, on Escape, or on a tap elsewhere
  useEffect(() => {
    if (!open) return;
    let leaving = 0;
    const scrolledFrom = window.scrollY;
    const near = (px: number, py: number) => {
      const a = small.current?.getBoundingClientRect();
      const b = flying.current?.getBoundingClientRect();
      if (!a || !b) return false;
      // the big star, the little star's place, and the path between them
      const [ax, ay, bx, by] = [a.left + a.width / 2, a.top + a.height / 2, b.left + b.width / 2, b.top + b.height / 2];
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
      const reach = (a.width + (Math.max(b.width, b.height) - a.width) * t) / 2 + 24;
      return Math.hypot(px - ax - dx * t, py - ay - dy * t) < reach;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (e.buttons || near(e.clientX, e.clientY)) {
        clearTimeout(leaving);
        leaving = 0;
      } else if (!leaving) leaving = window.setTimeout(close, 220);
    };
    const press = (e: PointerEvent) => !flying.current?.contains(e.target as Node) && close();
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    const scroll = () => Math.abs(window.scrollY - scrolledFrom) > 30 && close();
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      clearTimeout(leaving);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scroll);
    };
  }, [open, close]);

  // fetch the 3D star once the tracker is nearly on screen
  useEffect(() => {
    const spot = small.current;
    if (!spot) return;
    const watch = new IntersectionObserver(
      ([seen]) => {
        if (!seen.isIntersecting) return;
        watch.disconnect();
        loadStar().catch(() => {}); // it tries again when you open it
      },
      { rootMargin: "300px" }
    );
    watch.observe(spot);
    return () => watch.disconnect();
  }, []);

  // turn the little star
  useEffect(() => {
    if (calm()) return;
    let frame = 0;
    let last = 0;
    const turn = (t: number) => {
      const seconds = Math.min(0.1, (t - last) / 1000);
      last = t;
      position.current = (position.current + 9 * seconds) % FRAMES;
      if (small.current) small.current.style.backgroundPosition = frameAt(position.current);
      frame = requestAnimationFrame(turn);
    };
    frame = requestAnimationFrame(turn);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className={styles.pet}>
      <button
        ref={small}
        type="button"
        className={`${styles.spin} ${open ? styles.away : ""}`}
        aria-label="The Habitgotchi, a blue star with a yellow cat on its round screen. Press to see it bigger."
        aria-expanded={open}
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onClick={show}
      />
      {open &&
        createPortal(
          <div className={styles.stage}>
            <div ref={flying} className={styles.flying}>
              <div ref={big} className={styles.big}>
                <HabitgotchiStar3D from={from} waiting={<div className={styles.blurry} style={{ backgroundPosition: frameAt(from * FRAMES) }} />} />
              </div>
              <a ref={link} href={GUIDE} className={styles.guide} onClick={close}>
                Make your own
              </a>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
