"use client";

import { useEffect, useState, useMemo } from "react";
import { getBooks, type Book } from "@/lib/db/books";

export default function BookshelfSection() {
  const [books, setBooks] = useState<Book[]>([]);

  useEffect(() => {
    getBooks().then(setBooks);
  }, []);

  // Papers are excluded — just a flat list of books.
  const shelf = useMemo(() => books.filter((b) => b.kind !== "paper"), [books]);

  return (
    <div className="bg-card outer-card-bg border-3d">
      <div className="p-3 sm:p-4">
        {shelf.length === 0 ? (
          <p className="font-mono text-xs text-[#6b6560] italic text-center py-6">
            Empty shelf.
          </p>
        ) : (
          <ul className="divide-y divide-[#e6e1d8]">
            {shelf.map((b) => {
              const RowWrap: React.ElementType = b.linkUrl ? "a" : "li";
              const wrapProps = b.linkUrl
                ? {
                    href: b.linkUrl,
                    target: "_blank",
                    rel: "noreferrer",
                    className:
                      "flex flex-wrap items-baseline gap-x-2 py-1.5 hover:text-[#c98a1a] transition-colors",
                  }
                : {
                    className: "flex flex-wrap items-baseline gap-x-2 py-1.5",
                  };
              const inner = (
                <>
                  <span className="text-sm leading-snug text-[#2a2622]">
                    {b.title}
                  </span>
                  <span className="text-xs leading-snug text-[#6b6560]">
                    {b.author}
                  </span>
                </>
              );
              return b.linkUrl ? (
                <li key={b.id}>
                  <RowWrap {...wrapProps}>{inner}</RowWrap>
                </li>
              ) : (
                <RowWrap key={b.id} {...wrapProps}>
                  {inner}
                </RowWrap>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
