"use client";

import { ExternalLink, Briefcase, GraduationCap, Heart } from "lucide-react";
import { Page } from "@/lib/types";

type Role = {
  title: string;
  company: string;
  period: string;
  current?: boolean;
  bullets: string[];
  url?: string;
  tag?: string; // small label e.g. "current" or company shorthand
};

const CURRENT_ROLE = {
  title: "Product Manager",
  company: "Sunday Robotics",
  period: "2025 — present",
  url: "https://sunday.ai",
  launchUrl: "https://x.com/sundayrobotics/status/2128551148751851613",
};

const PRIOR_ROLES: Role[] = [
  {
    title: "Chief of Staff",
    company: "Exa",
    period: "2025 — 2026",
    url: "https://exa.ai",
    bullets: [
      "Grew the team from <20 to ~100+ (and counting!)",
      "Series B fundraise — $85M at a $700M valuation led by Benchmark",
      "Series C fundraise — $250M at a $2.2B valuation led by a16z",
      "Finance / Ops / Data Partnerships / Special Projects",
    ],
  },
  {
    title: "Growth & Strategy",
    company: "Mixedbread",
    period: "2024 — 2025",
    bullets: [
      "5-person search company.",
      "Lived in Berlin. Learned a lot about life, culture, and the world of ML.",
    ],
  },
  {
    title: "Product Manager",
    company: "Centigrade",
    period: "2023 — 2024",
    bullets: [
      "Nature finance platform.",
      "Where I discovered ChatGPT (late to the game) — it blew my mind and pulled me into AI-adjacent work.",
    ],
  },
];

const INTERNSHIPS: Role[] = [
  {
    title: "Strategy & Finance",
    company: "Blade",
    period: "Intern",
    bullets: [
      "Uber for helicopters.",
      "Required me to learn French geography (I was bad at this).",
    ],
  },
  {
    title: "Private Equity — Commercial Real Estate",
    company: "Blackstone",
    period: "Intern",
    bullets: [
      "Worked in my \"dream job\" and learned that dreams can, and should, change.",
    ],
  },
  {
    title: "Investment Banking — Commercial Real Estate",
    company: "Eastdil Secured",
    period: "Intern",
    bullets: [
      "Saw the Barbie movie get filmed.",
      "Lived by the beach.",
    ],
  },
];

const VOLUNTEER: Role[] = [
  {
    title: "Speech & Debate Coach",
    company: "Ages 9–17",
    period: "2020–2024",
    bullets: [
      "The most fulfilling work I've done. I learned so much from the kids!",
    ],
  },
];

function RoleCard({ role }: { role: Role }) {
  return (
    <article className="bg-card border-3d p-3 sm:p-4">
      <header className="flex items-baseline justify-between gap-3 mb-2 flex-wrap">
        <div className="min-w-0">
          <h3 className="font-bold text-sm sm:text-base text-[#3a3632] truncate">
            {role.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#5a5550] flex items-center gap-1 flex-wrap">
            <span className="font-bold">{role.company}</span>
            {role.url && (
              <a
                href={role.url}
                target="_blank"
                rel="noreferrer"
                className="text-[#5a5550] hover:text-[#3a3632]"
              >
                <ExternalLink className="h-3 w-3 inline" />
              </a>
            )}
          </p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest text-[#6b6560] flex-shrink-0">
          {role.period}
        </span>
      </header>
      <ul className="space-y-1 mt-2">
        {role.bullets.map((b, i) => (
          <li key={i} className="text-xs sm:text-sm text-[#3a3632] leading-snug flex">
            <span className="text-[#a09890] mr-2 flex-shrink-0">▸</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

function SectionHeader({
  icon: Icon,
  label,
  count,
}: {
  icon: typeof Briefcase;
  label: string;
  count?: number;
}) {
  return (
    <div className="flex items-stretch gap-1 mb-3 mt-4 first:mt-0">
      <div className="w-4 bg-muted inner-card-grey-muted flex items-center justify-center flex-shrink-0 border-3d">
        <Icon className="h-2 w-2" />
      </div>
      <div className="flex-1 px-2 py-0.5 bg-muted inner-card-grey-muted flex items-center justify-between border-3d">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">
          {label}
        </span>
        {count !== undefined && (
          <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#5a5550]">
            {count} {count === 1 ? "role" : "roles"}
          </span>
        )}
      </div>
    </div>
  );
}

export default function CareerPageContent({ page }: { page: Page }) {
  return (
    <div className="space-y-3">
      {/* Currently — link-only, no description */}
      <div className="bg-[#fff9c4] border-3d p-3 sm:p-4">
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#5a5550] mb-1">
          Currently
        </p>
        <h2 className="font-bold text-base sm:text-lg text-[#3a3632] leading-snug">
          {CURRENT_ROLE.title} at{" "}
          <a
            href={CURRENT_ROLE.url}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-2 underline-offset-2 hover:text-[#5a5550]"
          >
            {CURRENT_ROLE.company} ↗
          </a>
        </h2>
        <p className="text-xs sm:text-sm text-[#5a5550] mt-1">
          Research, robotics.
          <br />
          Shipped some of the first autonomous robots to real homes in{" "}
          <a
            href={CURRENT_ROLE.launchUrl}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-[#3a3632]"
          >
            2026
          </a>
          .
        </p>
      </div>

      {/* Previous full-time */}
      <SectionHeader
        icon={Briefcase}
        label="Previously"
        count={PRIOR_ROLES.length}
      />
      <div className="space-y-2">
        {PRIOR_ROLES.map((r) => (
          <RoleCard key={r.company} role={r} />
        ))}
      </div>

      {/* Internships */}
      <SectionHeader
        icon={GraduationCap}
        label="Internships"
        count={INTERNSHIPS.length}
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {INTERNSHIPS.map((r) => (
          <article key={r.company} className="bg-card border-3d p-2 sm:p-3">
            <h4 className="font-bold text-xs sm:text-sm text-[#3a3632]">
              {r.company}
            </h4>
            <p className="text-[10px] sm:text-xs text-[#6b6560] mt-0.5 leading-snug">
              {r.title}
            </p>
            <ul className="mt-2 space-y-1">
              {r.bullets.map((b, i) => (
                <li
                  key={i}
                  className="text-[10px] sm:text-xs text-[#3a3632] leading-snug flex"
                >
                  <span className="text-[#a09890] mr-1.5 flex-shrink-0">·</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {/* Volunteer */}
      <SectionHeader icon={Heart} label="Volunteer & Community" />
      {VOLUNTEER.map((r) => (
        <RoleCard key={r.title} role={r} />
      ))}

      {/* Footer credits */}
      <div className="mt-4 pt-3 border-t border-[#a09890] flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] uppercase tracking-widest text-[#6b6560]">
          More on{" "}
          <a
            href="https://linkedin.com/in/feliciamtang"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[#3a3632]"
          >
            LinkedIn ↗
          </a>
        </p>
        <p className="text-[10px] text-[#a09890]">
          {page.title} · updated {new Date(page.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
        </p>
      </div>
    </div>
  );
}
