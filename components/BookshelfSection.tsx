"use client";

import { useEffect, useState, useMemo } from "react";
import { getBooks, type Book, type BookStatus as ReadingStatus } from "@/lib/db/books";

type FilterId = "all" | "reading" | "finished" | "want" | "papers";

const STATUS_LABEL: Record<ReadingStatus, string> = {
  reading: "READING",
  finished: "FINISHED",
  want: "TO READ",
};

const STATUS_GLYPH: Record<ReadingStatus, string> = {
  reading: "◐",
  finished: "●",
  want: "○",
};

const TAB_LABEL: Record<FilterId, string> = {
  all: "ALL",
  reading: "READING",
  finished: "FINISHED",
  want: "TO READ",
  papers: "PAPERS",
};

export default function BookshelfSection() {
  const [books, setBooks] = useState<Book[]>([]);
  const [filter, setFilter] = useState<FilterId>("all");

  useEffect(() => {
    getBooks().then(setBooks);
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return books;
    if (filter === "papers") return books.filter((b) => b.kind === "paper");
    return books.filter((b) => b.status === filter);
  }, [books, filter]);

  const counts = useMemo<Record<FilterId, number>>(
    () => ({
      all: books.length,
      reading: books.filter((b) => b.status === "reading").length,
      finished: books.filter((b) => b.status === "finished").length,
      want: books.filter((b) => b.status === "want").length,
      papers: books.filter((b) => b.kind === "paper").length,
    }),
    [books]
  );

  const tabs: FilterId[] = ["all", "reading", "finished", "want", "papers"];

  return (
    <div className="bg-card outer-card-bg border-3d">
      {/* Single filter row — papers is its own tab so kind+status don't fight */}
      <div className="flex border-b border-[#a09890] bg-[#f5f3f0]">
        {tabs.map((t) => {
          const active = filter === t;
          const isPapers = t === "papers";
          return (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`flex-1 px-2 py-1.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-widest border-r border-[#a09890] last:border-r-0 transition-colors ${
                active
                  ? "bg-[#fff9c4] text-[#3a3632] font-bold"
                  : "text-[#6b6560] hover:bg-[#ebe7e0]"
              } ${isPapers ? "border-l-2 border-l-[#a09890]" : ""}`}
              title={isPapers ? "Only research papers (any status)" : undefined}
            >
              {isPapers && "¶ "}
              {TAB_LABEL[t]} ({counts[t]})
            </button>
          );
        })}
      </div>

      {/* Grid */}
      <div className="p-3 sm:p-4">
        {filtered.length === 0 ? (
          <p className="font-mono text-xs text-[#6b6560] italic text-center py-6">
            Empty shelf — check another tab.
          </p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3">
            {filtered.map((b) => {
              const CardWrap: React.ElementType = b.linkUrl ? "a" : "article";
              const wrapProps = b.linkUrl
                ? { href: b.linkUrl, target: "_blank", rel: "noreferrer" }
                : {};
              return (
                <CardWrap
                  key={b.id}
                  {...wrapProps}
                  className="flex flex-col group"
                  title={`${b.title} — ${b.author}${b.year ? ` · ${b.year}` : ""}`}
                >
                {/* Cover — real image if coverUrl, else colored "spine" */}
                <div
                  className="aspect-[2/3] border-3d relative overflow-hidden flex flex-col p-1.5 group-hover:translate-y-[-2px] transition-transform"
                  style={{ backgroundColor: b.bg, color: b.ink }}
                >
                  {/* Kind badge in the corner for papers */}
                  {b.kind === "paper" && (
                    <span
                      className="absolute top-0 right-0 z-10 px-1 py-0.5 font-mono text-[7px] sm:text-[8px] uppercase tracking-widest font-bold"
                      style={{ backgroundColor: b.ink, color: b.bg }}
                    >
                      ¶ paper
                    </span>
                  )}
                  {b.coverUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={b.coverUrl}
                        alt={`${b.title} cover`}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    </>
                  ) : (
                    <>
                      {/* subtle paper grain on cover */}
                      <div
                        className="absolute inset-0 pointer-events-none opacity-20 mix-blend-overlay"
                        style={{
                          backgroundImage:
                            "repeating-linear-gradient(0deg, rgba(255,255,255,0.3) 0px, rgba(255,255,255,0.3) 1px, transparent 1px, transparent 3px)",
                        }}
                      />
                      {/* Title takes the cover */}
                      <h3 className="relative font-serif text-[9px] sm:text-[10px] leading-tight font-bold uppercase tracking-wide">
                        {b.title}
                      </h3>
                      {/* Author at the bottom of cover */}
                      <div className="mt-auto relative">
                        <div
                          className="w-6 h-px mb-0.5"
                          style={{ backgroundColor: b.ink, opacity: 0.6 }}
                        />
                        <p className="text-[7px] sm:text-[8px] uppercase tracking-widest opacity-80 leading-tight">
                          {b.author}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                {/* Meta below */}
                <div className="mt-1 px-0.5">
                  <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[#2a2622] font-bold leading-snug">
                    {STATUS_GLYPH[b.status]} {STATUS_LABEL[b.status]}
                    {b.year ? ` · ${b.year}` : ""}
                  </p>
                  {b.rating && (
                    <p className="font-mono text-[11px] sm:text-xs text-[#c98a1a] leading-none">
                      {"★".repeat(b.rating)}
                      <span className="text-[#c8bea0]">
                        {"★".repeat(5 - b.rating)}
                      </span>
                    </p>
                  )}
                </div>
                </CardWrap>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
