"use client";

import { ExternalLink } from "lucide-react";

type Project = {
  id: string;
  index: string;
  title: string;
  year: string;
  description: string;
  tags: string[];
  url?: string;
  status: "active" | "archived" | "in-progress";
};

const PROJECTS: Project[] = [
  {
    id: "p1",
    index: "001",
    title: "Placeholder Project Alpha",
    year: "2025",
    description:
      "A short description of what this project is, why it exists, and what makes it interesting. Replace with real content.",
    tags: ["typescript", "ai", "tool"],
    status: "active",
  },
  {
    id: "p2",
    index: "002",
    title: "Placeholder Project Beta",
    year: "2024",
    description:
      "Another project goes here. Two or three sentences usually does it. Link out for the full write-up.",
    tags: ["product", "research"],
    status: "archived",
  },
  {
    id: "p3",
    index: "003",
    title: "Placeholder Project Gamma",
    year: "2025",
    description:
      "Currently in progress. Describe what you're building and what stage it's at.",
    tags: ["design", "experiment"],
    status: "in-progress",
  },
  {
    id: "p4",
    index: "004",
    title: "Placeholder Project Delta",
    year: "2023",
    description:
      "A small thing that taught you something big. Or the opposite.",
    tags: ["essay", "side-quest"],
    status: "archived",
  },
];

const STATUS_GLYPH: Record<Project["status"], string> = {
  active: "●",
  "in-progress": "◐",
  archived: "○",
};

const STATUS_LABEL: Record<Project["status"], string> = {
  active: "ACTIVE",
  "in-progress": "IN PROGRESS",
  archived: "ARCHIVED",
};

export default function ProjectsSection() {
  return (
    <section className="border-3d bg-card outer-card-bg">
      {/* Header bar */}
      <div className="bg-muted inner-card-grey-muted px-3 py-1 flex justify-between items-center font-mono text-[10px] sm:text-xs uppercase tracking-wider border-b border-[#a09890]">
        <span className="font-bold">§ PROJECTS — CATALOG</span>
        <span>{PROJECTS.length.toString().padStart(2, "0")} ENTRIES</span>
      </div>

      <div className="divide-y divide-[#a09890]">
        {PROJECTS.map((p) => (
          <article
            key={p.id}
            className="group px-3 sm:px-4 py-3 hover:bg-[#ebe7e0] transition-colors"
          >
            <div className="flex items-baseline gap-3 mb-1">
              <span className="font-mono text-[10px] text-[#6b6560] flex-shrink-0">
                {p.index}
              </span>
              <h3 className="font-mono text-sm sm:text-base font-bold text-[#3a3632] flex-1">
                {p.title}
              </h3>
              <span className="font-mono text-[10px] text-[#6b6560] flex-shrink-0">
                {p.year}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#3a3632] leading-relaxed mb-2 pl-10">
              {p.description}
            </p>

            <div className="pl-10 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono text-[9px] uppercase tracking-wider text-[#6b6560]">
                {STATUS_GLYPH[p.status]} {STATUS_LABEL[p.status]}
              </span>
              <span className="text-[#a09890]">·</span>
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <span
                    key={t}
                    className="font-mono text-[9px] uppercase tracking-wider text-[#3a3632] border border-[#a09890] px-1.5 py-[1px]"
                  >
                    {t}
                  </span>
                ))}
              </div>
              {p.url && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[9px] uppercase tracking-wider text-[#3a3632] hover:underline inline-flex items-center gap-1 ml-auto"
                >
                  view <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
