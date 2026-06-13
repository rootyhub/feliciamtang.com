"use client";

import { useEffect } from "react";

const FONTS = [
  {
    id: "courier",
    name: "Courier New (current)",
    family: "'Courier New', Courier, monospace",
    href: null,
  },
  {
    id: "plex",
    name: "IBM Plex Mono",
    family: "'IBM Plex Mono', 'Courier New', monospace",
    href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&display=swap",
  },
  {
    id: "jetbrains",
    name: "JetBrains Mono",
    family: "'JetBrains Mono', 'Courier New', monospace",
    href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap",
  },
  {
    id: "geist",
    name: "Geist Mono",
    family: "'Geist Mono', 'Courier New', monospace",
    href: "https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;700&display=swap",
  },
] as const;

const SAMPLE_HEADING = "THE FELINE RECOVERY APPARATUS";
const SAMPLE_BODY =
  "Featuring Mr. Miyuki, Sergeant Seasame, Cloud, and Dumpling. Hold the red stud to engage the grasping claw.";
const SAMPLE_LIST = [
  "Grew the team from <20 to ~100+ (and counting!)",
  "Series B fundraise — $85M at a $700M valuation",
  "Finance / Ops / Data Partnerships / Special Projects",
];
const SAMPLE_META = "● FINISHED · 2024 · ★★★★☆";
const SAMPLE_LABEL = "FIG. 1 — STATUS: IDLE · plate I · 17 ON DISPLAY";

export default function FontPreviewPage() {
  useEffect(() => {
    // Inject each Google Fonts stylesheet so all 4 are available
    FONTS.forEach((f) => {
      if (!f.href) return;
      if (document.head.querySelector(`link[href="${f.href}"]`)) return;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = f.href;
      document.head.appendChild(link);
    });
  }, []);

  return (
    <div className="min-h-screen p-4 sm:p-8 bg-[#d8d4cf]">
      <div className="max-w-5xl mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-[#3a3632]">Font preview</h1>
          <p className="text-sm text-[#5a5550] mt-1">
            Same content rendered in each candidate. Pick a winner and tell me
            which one to ship site-wide.
          </p>
          <p className="text-xs text-[#6b6560] mt-2 italic">
            Tip: zoom in/out to see how each holds up at different sizes.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FONTS.map((f) => (
            <section
              key={f.id}
              className="bg-card outer-card-bg border-3d p-4"
              style={{ fontFamily: f.family }}
            >
              <div className="bg-muted inner-card-grey-muted px-3 py-1 mb-3 border-b border-[#a09890] flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wide">
                  {f.name}
                </span>
                <span className="text-[9px] uppercase tracking-widest text-[#6b6560]">
                  Specimen
                </span>
              </div>

              {/* Section label (small caps) */}
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-[#5a5550] mb-2">
                {SAMPLE_LABEL}
              </p>

              {/* Heading */}
              <h2 className="text-base sm:text-lg font-bold text-[#3a3632] uppercase tracking-wide mb-3">
                {SAMPLE_HEADING}
              </h2>

              {/* Body */}
              <p className="text-sm text-[#3a3632] leading-relaxed mb-3">
                {SAMPLE_BODY}
              </p>

              {/* Bulleted list */}
              <ul className="space-y-1 mb-3">
                {SAMPLE_LIST.map((b, i) => (
                  <li
                    key={i}
                    className="text-sm text-[#3a3632] leading-snug flex"
                  >
                    <span className="text-[#a09890] mr-2 flex-shrink-0">▸</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {/* Meta line (the kind you complained about) */}
              <p className="text-[11px] uppercase tracking-wider text-[#2a2622] font-bold border-t border-[#a09890] pt-2">
                {SAMPLE_META}
              </p>

              {/* Tiny print */}
              <p className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#6b6560] mt-2">
                ● last updated just now · hold to grasp · release to drop
              </p>

              {/* Numbers and special chars stress-test */}
              <div className="mt-3 pt-2 border-t border-[#a09890]">
                <p className="text-xs text-[#5a5550]">
                  0123456789 · &lt;&gt; ()[]{} — — &quot;curly&quot; &#39;quotes&#39;
                </p>
                <p className="text-xs text-[#5a5550] mt-1">
                  aA bB cC dD eE fF gG iI jJ lL oO 0 O · the quick brown fox
                </p>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-6 text-xs text-[#5a5550]">
          Pick one and reply, e.g. &quot;ship IBM Plex Mono&quot;.
        </div>
      </div>
    </div>
  );
}
