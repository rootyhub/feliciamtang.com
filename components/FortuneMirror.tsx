"use client";

import { useEffect, useState } from "react";

const FORTUNES = [
  "A small kindness today will echo louder than you expect.",
  "The thing you have been avoiding is smaller than it appears.",
  "An old idea will return — this time, it is ready.",
  "Do the boring thing first. The rest will follow.",
  "Someone is thinking of you. They will not say so.",
  "Trust the version of yourself from six months ago.",
  "A door you didn't know was open will close. Another opens behind you.",
  "You will be right. It will not feel like winning.",
  "The signal is in the noise. Listen longer.",
  "What you are calling laziness is grief in disguise.",
  "Make the message shorter. Then send it.",
  "The cat knows. Ask the cat.",
  "You have already begun. Keep going.",
  "Today's mistake is tomorrow's anecdote.",
  "Look up from the screen. The sky has been waiting.",
  "An unanswered question is also an answer.",
  "The detour is the path.",
  "Stop refreshing. The reply will come.",
  "Drink water. Then decide.",
  "Your taste is sharper than your output. For now.",
];

type Phase = "idle" | "tuning" | "typing" | "shown";

export default function FortuneMirror() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [fortune, setFortune] = useState("");
  const [typedText, setTypedText] = useState("");
  const [scanY, setScanY] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setScanY((y) => (y + 1.5) % 100);
    }, 30);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (phase !== "typing") return;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setTypedText(fortune.slice(0, i));
      if (i >= fortune.length) {
        clearInterval(interval);
        setPhase("shown");
      }
    }, 28);
    return () => clearInterval(interval);
  }, [phase, fortune]);

  const consult = () => {
    if (phase === "tuning" || phase === "typing") return;
    const next = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    setFortune(next);
    setTypedText("");
    setPhase("tuning");
    setTimeout(() => setPhase("typing"), 900);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#5a4a3a]">
        ◊ Oracle Mk. III ◊
      </div>

      <button
        onClick={consult}
        className="relative group block"
        aria-label="Consult the oracle"
      >
        {/* Ornate frame */}
        <div className="relative p-3 bg-gradient-to-b from-[#8a7a5e] via-[#6a5a44] to-[#4a3a28] shadow-[0_6px_20px_rgba(0,0,0,0.4)]">
          {/* Corner ornaments */}
          <div className="absolute top-1 left-1 w-3 h-3 border-t-2 border-l-2 border-[#d4b87a]" />
          <div className="absolute top-1 right-1 w-3 h-3 border-t-2 border-r-2 border-[#d4b87a]" />
          <div className="absolute bottom-1 left-1 w-3 h-3 border-b-2 border-l-2 border-[#d4b87a]" />
          <div className="absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 border-[#d4b87a]" />

          {/* Screen */}
          <div className="relative w-[260px] h-[200px] sm:w-[280px] sm:h-[220px] bg-[#0a1a14] overflow-hidden border border-[#1a3a2a]">
            {/* CRT glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(80,200,140,0.15) 0%, transparent 70%)",
              }}
            />

            {/* Scanlines */}
            <div
              className="absolute inset-0 pointer-events-none opacity-30"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(0,0,0,0.6) 0px, rgba(0,0,0,0.6) 1px, transparent 1px, transparent 3px)",
              }}
            />

            {/* Moving scan beam */}
            <div
              className="absolute left-0 right-0 h-4 pointer-events-none opacity-30"
              style={{
                top: `${scanY}%`,
                background:
                  "linear-gradient(to bottom, transparent, rgba(120,255,180,0.5), transparent)",
              }}
            />

            {/* Content layer */}
            <div className="relative h-full w-full flex items-center justify-center p-5 text-center">
              {phase === "idle" && (
                <div className="font-mono text-[#7adba0] text-[11px] leading-relaxed">
                  <div className="text-[#7adba0]/60 mb-2 tracking-widest">
                    [ READY ]
                  </div>
                  <div className="text-[#7adba0]">
                    Press to consult.
                    <span className="ml-1 animate-pulse">▌</span>
                  </div>
                </div>
              )}

              {phase === "tuning" && (
                <div className="font-mono text-[#7adba0] text-[10px] leading-relaxed space-y-1 w-full">
                  <div className="opacity-70">&gt; tuning frequencies...</div>
                  <div className="opacity-50">&gt; channel 0x{Math.floor(Math.random() * 4096).toString(16).toUpperCase().padStart(3, "0")}</div>
                  <div className="opacity-70">
                    &gt; reading{" "}
                    <span className="inline-block w-12 overflow-hidden align-bottom">
                      ▓▒░▒▓▒░▒
                    </span>
                  </div>
                </div>
              )}

              {(phase === "typing" || phase === "shown") && (
                <div className="font-mono text-[#7adba0] text-[12px] sm:text-[13px] leading-relaxed text-left w-full">
                  <div className="text-[#7adba0]/60 text-[10px] mb-2 tracking-widest">
                    [ TRANSMISSION ]
                  </div>
                  <div>
                    {typedText}
                    {phase === "typing" && (
                      <span className="animate-pulse">▌</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bezel label */}
          <div className="mt-2 flex justify-between items-center font-mono text-[8px] text-[#d4b87a] uppercase tracking-widest">
            <span>SN: 0007-XF</span>
            <span className={phase === "idle" ? "opacity-50" : "text-[#7adba0]"}>
              ● {phase === "idle" ? "STBY" : "LIVE"}
            </span>
          </div>
        </div>
      </button>

      {phase === "shown" && (
        <button
          onClick={consult}
          className="font-mono text-[10px] uppercase tracking-wider text-[#5a4a3a] hover:text-[#3a2e22] underline"
        >
          ◊ ask again ◊
        </button>
      )}
    </div>
  );
}
