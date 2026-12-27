"use client";

import { useState, type ReactNode } from "react";
import { Check, Code, Copy, Download, ExternalLink, Printer, ShoppingCart, Star, Wrench } from "lucide-react";
import type { Page } from "@/lib/types";
import { PlugsPicture, SolderPicture } from "./HabitgotchiDrawings";
import HabitgotchiModel from "./HabitgotchiModel";

// The card in My Pages. It takes the place of the old "Touched by Magic" card,
// and feliciamtang.com/#guide opens it directly.
export const GUIDE_HASH = "#guide";
export const GUIDE_PAGE: Page = {
  id: "habitgotchi-guide",
  title: "Habitgotchi tutorial",
  slug: "habitgotchi-guide",
  headingImage: "/habitgotchi/guide-card.webp",
  body: "",
  images: [],
  createdAt: new Date("2026-12-27T12:00:00"),
  isFeatured: true,
  published: true,
};
export const withGuide = (pages: Page[]): Page[] => {
  const i = pages.findIndex((p) => p.slug === "touched-by-magic" || /touched by magic/i.test(p.title));
  return i < 0 ? [...pages, GUIDE_PAGE] : pages.map((p, n) => (n === i ? GUIDE_PAGE : p));
};

// ---- the words ----
// **bold** and [links](https://...) work in here. The Copy button copies all of it as plain text.
const SITE = "https://www.feliciamtang.com";
const KIT = "/habitgotchi/habitgotchi-kit.zip";
const CODE = "https://github.com/rootyhub/feliciamtang.com/tree/main/habitgotchi";

const TITLE = "A habit tracker Tamagotchi";
const LINE = "Hey! This is how to recreate the Habitgotchi.";

type Part = { name: string; item: string; url: string; note?: string };
const NEED: Part[] = [
  { name: "Touch screen", item: "Waveshare ESP32-S3-Touch-LCD-1.28", url: "https://www.amazon.com/dp/B0CM6JCJ2H" },
  { name: "Battery", item: "3.7V 400mAh, size 802525", url: "https://www.amazon.com/dp/B0GHY9YB6R" },
];
const EXTRA: Part[] = [
  { name: "Button pack", item: "TWTADE button kit", url: "https://www.amazon.com/dp/B0HB3VKT82", note: "Use the one marked 12*12*7." },
  { name: "Solder", item: "Rosin core, 0.8 mm", url: "https://www.amazon.com/dp/B0B6397413" },
  { name: "Soldering iron", item: "Pinecil", url: "https://www.amazon.com/dp/B096X6SG13" },
];

const PARTS_NOTE = "You can make it with just the screen and the battery, and it still works! I added a button, so I needed a few extra tools.";

const SOFTWARE = [
  "Plug the screen into your computer with a USB-C cable.",
  "Make a copy of **secrets_example.h**, name it **secrets.h**, and type in your Wi-Fi. That’s how the cat knows what time it is. Keep that file to yourself!",
  "Ask Claude Code to put the code on the screen. The cat should pop up.",
  "Make it yours! Mine tracks exercise, friends, and hardware projects. Ask Claude to swap in your own.",
  "No button? Set **HAS_BUTTON** to false, and a tap will wake it up instead.",
];

const PRINT = [
  "I used a [Bambu Lab X2D](https://blog.bambulab.com/xcellence-made-simple-bambu-lab-presents-the-x2d/). If you don’t have a printer, ask a friend or a print shop.",
  "Print **1_fit_test** first to make sure your parts fit. It took me a few tries, too.",
  "Then print **2_star_case** with 0.12 mm layers, a brim, and no supports.",
  "I used ABS with shrinkage at 99.5%. PETG is easier, and you can leave it at 100%.",
];

const ASSEMBLE = [
  "Unplug everything. (No button? Skip to 6.)",
  "Cut the ends off the **brown** wire and the **black** wire next to RESET, then strip them. Never use the **red** ones. They carry power!",
  "Push both wires through the little tunnel in the star **before** you solder. The button won’t fit through after.",
  "Solder brown to one leg and black to the leg **diagonally across**, then tape over both. Open a window, and wash your hands after.",
  "Plug in the rainbow cable and press the button. The screen should turn off, then on.",
  "Slide the screen in from the back, then add the button and its little frame.",
  "Plug in the battery. Check it first: **red goes on the side closer to RESET.** The wrong way can ruin the board.",
  "Charge it with the USB-C cable. Stay with it while it charges, and unplug it if it gets hot.",
  "Twist the lid on until it clicks. That’s it!",
];

// ---- the Copy button's version ----
const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)");
const list = (items: string[]) => items.map((s, i) => `${i + 1}. ${plain(s)}`).join("\n");
const parts = (items: Part[]) => items.map((p) => `- ${p.name}: ${p.item} ${p.url}${p.note ? ` (${p.note})` : ""}`).join("\n");
const COPY = `Help me recreate the Habitgotchi, a habit tracker Tamagotchi, using the tutorial below.

I'm a beginner, so use plain words and give me one step at a time. Ask before you install anything. Check a photo before I solder or plug in the battery. Never ask for my Wi-Fi password in this chat: I'll type it into secrets.h myself.

Start by asking which parts I have, which 3D printer and computer I'm using, my time zone, and which habits I want to track.

Print files, design files, and code: ${SITE}${KIT}
Read START_HERE.md in there first. If you can't download it, ask me to attach it.
Just the code: ${CODE}

HABITGOTCHI TUTORIAL (${SITE}/${GUIDE_HASH})

STEP 1: GATHER YOUR PARTS
${PARTS_NOTE}
What you need:
${parts(NEED)}
Extra, for the button:
${parts(EXTRA)}

STEP 2: ADD THE CODE
${list(SOFTWARE)}

STEP 3: PRINT THE STAR
${list(PRINT)}

STEP 4: ASSEMBLE AND CHECK
Where things plug in, looking at the back of the board with the USB-C port at the bottom: the rainbow cable goes in the long white socket at the top, between BOOT and RESET. The battery goes in the small white socket on the right, coming from the middle of the board, with its red wire on the side by RESET. The USB-C cable goes in at the bottom.
Rainbow cable, counted from the RESET side: black (GND, use this), red (power, never use), green, yellow, black, red (power, never use), brown (GPIO15, use this), orange, green, blue, purple, gray.
${list(ASSEMBLE)}`;

// ---- the look, the same as the career page ----
const BUTTON =
  "inline-flex items-center gap-2 min-h-9 px-3 py-1.5 bg-card border-3d text-xs font-bold text-[#3a3632] text-left hover:bg-[#ffe53d] transition-colors";
const TEXT = "text-xs sm:text-sm text-[#3a3632] leading-snug";

function Words({ children }: { children: string }) {
  return (
    <>
      {children.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((s, i) => {
        const link = s.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          return (
            <a key={i} href={link[2]} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-[#5a5550]">
              {link[1]}
            </a>
          );
        }
        return s.startsWith("**") ? <b key={i}>{s.slice(2, -2)}</b> : s;
      })}
    </>
  );
}

function Step({ n, title, icon: Icon }: { n: number; title: string; icon: typeof Star }) {
  return (
    <div className="flex items-stretch gap-1 mb-3 mt-4">
      <div className="w-4 bg-muted inner-card-grey-muted flex items-center justify-center flex-shrink-0 border-3d">
        <Icon className="h-2 w-2" />
      </div>
      <h3 className="flex-1 px-2 py-0.5 bg-muted inner-card-grey-muted border-3d text-[10px] sm:text-xs font-bold uppercase tracking-wider">
        Step {n}: {title}
      </h3>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ol className="space-y-2">
      {items.map((item, i) => (
        <li key={item} className={`${TEXT} flex`}>
          <span className="text-[#6b6560] mr-2 flex-shrink-0">{i + 1}.</span>
          <span className="min-w-0">
            <Words>{item}</Words>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Picture({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="bg-[#fffde7] border border-[#a09890] mb-3">
      <figcaption className="bg-[#fff9c4] border-b border-[#f0b0b0] px-2.5 py-1 text-xs font-bold text-[#3a3632]">{title}</figcaption>
      <div className="p-2 sm:p-4">{children}</div>
    </figure>
  );
}

function Shopping({ title, items }: { title: string; items: Part[] }) {
  return (
    <div>
      <h4 className="text-xs sm:text-sm font-bold text-[#3a3632] mb-1">{title}</h4>
      <ul>
        {items.map((p) => (
          <li key={p.name} className={`${TEXT} py-1.5 border-t border-[#d8d4cf]`}>
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>{p.name}</span>
              <a href={p.url} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-2 hover:text-[#5a5550]">
                {p.item} <ExternalLink className="h-3 w-3 inline" />
              </a>
            </span>
            {p.note && <span className="block text-xs text-[#5a5550] mt-0.5">{p.note}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CopyButton() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COPY);
    } catch {
      // older browsers, or no permission: copy it the old way
      const box = document.createElement("textarea");
      box.value = COPY;
      box.style.position = "fixed";
      box.style.opacity = "0";
      (document.querySelector('[role="dialog"]') ?? document.body).appendChild(box);
      box.select();
      const worked = document.execCommand("copy");
      box.remove();
      if (!worked) return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <button type="button" onClick={copy} aria-live="polite" className={BUTTON}>
      {copied ? <Check className="h-3 w-3 flex-shrink-0" /> : <Copy className="h-3 w-3 flex-shrink-0" />}
      {copied ? "Copied! Paste it in a chat" : "Copy to Claude"}
    </button>
  );
}

export default function HabitgotchiGuide() {
  return (
    <div className="space-y-3 min-w-0">
      <div className="bg-[#fff9c4] border-3d p-3 sm:p-4">
        <p className="text-[10px] uppercase tracking-widest text-[#5a5550] mb-1">Full guide</p>
        <h2 className="font-bold text-base sm:text-lg text-[#3a3632] leading-snug">{TITLE}</h2>
        <p className="text-xs sm:text-sm text-[#5a5550] mt-1 mb-3">{LINE}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a href={KIT} download className={BUTTON}>
            <Download className="h-3 w-3 flex-shrink-0" />
            Download print files, design files, and code
          </a>
          <CopyButton />
        </div>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/habitgotchi/front-back.webp"
        alt="The blue star from the front, with a yellow cat on its round screen, and from the back, with a round lid and a black button"
        width={1200}
        height={521}
        className="w-full h-auto py-2"
      />

      <Step n={1} title="Gather your parts" icon={ShoppingCart} />
      <div className="bg-card border-3d p-3 sm:p-4 space-y-4">
        <p className={TEXT}>{PARTS_NOTE}</p>
        <Shopping title="What you need" items={NEED} />
        <Shopping title="Extra, for the button" items={EXTRA} />
      </div>

      <Step n={2} title="Add the code" icon={Code} />
      <div className="bg-card border-3d p-3 sm:p-4">
        <a href={CODE} target="_blank" rel="noreferrer" className={`${BUTTON} mb-3`}>
          <Code className="h-3 w-3 flex-shrink-0" />
          Copy the code from my GitHub
          <ExternalLink className="h-3 w-3 flex-shrink-0" />
        </a>
        <List items={SOFTWARE} />
      </div>

      <Step n={3} title="Print the star" icon={Printer} />
      <HabitgotchiModel />
      <div className="bg-card border-3d p-3 sm:p-4">
        <List items={PRINT} />
      </div>

      <Step n={4} title="Assemble and check" icon={Wrench} />
      <div className="bg-card border-3d p-3 sm:p-4">
        <Picture title="How it all plugs in">
          <PlugsPicture />
        </Picture>
        <Picture title="How to solder the button">
          <SolderPicture />
        </Picture>
        <List items={ASSEMBLE} />
      </div>

      <div className="mt-4 pt-3 border-t border-[#a09890] text-xs text-[#5a5550]">
        <p>
          Made one?{" "}
          <a href="https://www.instagram.com/anabatesgaias/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-[#3a3632]">
            Show me!
          </a>
        </p>
      </div>
    </div>
  );
}
