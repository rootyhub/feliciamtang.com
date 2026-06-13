"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type LocalNote = {
  id: string;
  content: string;
  createdAt: number;
};

const MAX_LEN = 240;

export default function VisitorNotes() {
  const [notes, setNotes] = useState<LocalNote[]>([]);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const text = draft.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    // Optimistically add — and try to send to server.
    const optimistic: LocalNote = {
      id: `local-${Date.now()}`,
      content: text,
      createdAt: Date.now(),
    };
    setNotes((prev) => [optimistic, ...prev]);
    setDraft("");
    try {
      await fetch("/api/send-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
    } catch {
      // ignore — still shown locally
    } finally {
      setSubmitting(false);
    }
  };

  const remaining = MAX_LEN - draft.length;

  return (
    <div className="bg-card outer-card-bg border-3d">
      {/* Header bar */}
      <div className="bg-muted inner-card-grey-muted px-3 py-1 flex justify-between items-center font-mono text-[10px] sm:text-xs uppercase tracking-wider border-b border-[#a09890]">
        <span className="font-bold">§ VISITOR NOTES</span>
        <span>{notes.length.toString().padStart(2, "0")} ON FILE</span>
      </div>

      <div className="p-3 sm:p-4 space-y-3">
        {/* Composer */}
        <div className="bg-[#fffde7] border border-[#a09890] p-2 sm:p-3">
          <label className="font-mono text-[9px] uppercase tracking-widest text-[#6b6560] block mb-2">
            ✎ Leave a note for Felicia
          </label>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_LEN))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Say hello, leave a fortune, report a typo..."
            rows={3}
            className="w-full resize-none bg-transparent text-sm text-[#3a3632] placeholder:text-[#a09890] focus:outline-none font-mono"
          />
          <div className="flex items-center justify-between pt-2 border-t border-[#a09890] mt-1">
            <span className="font-mono text-[9px] text-[#6b6560]">
              {remaining} chars · ⌘+enter to send
            </span>
            <button
              onClick={submit}
              disabled={!draft.trim() || submitting}
              className="font-mono text-[10px] uppercase tracking-wider px-3 py-1 border border-[#a09890] bg-[#fff9c4] text-[#3a3632] hover:bg-[#fff5a8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? "sending..." : "▸ send"}
            </button>
          </div>
        </div>

        {/* Recent notes from this session */}
        <div>
          <div className="font-mono text-[9px] uppercase tracking-widest text-[#6b6560] mb-2">
            Recently added
          </div>
          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            <AnimatePresence initial={false}>
              {notes.length === 0 && (
                <p className="font-mono text-xs text-[#6b6560] italic py-3">
                  No notes yet. Be the first.
                </p>
              )}
              {notes.map((note) => (
                <motion.div
                  key={note.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="border border-[#a09890] bg-[#fffde7] p-2 text-sm text-[#3a3632]"
                >
                  <p className="leading-snug">{note.content}</p>
                  <time className="font-mono text-[9px] text-[#6b6560] block mt-1">
                    {new Date(note.createdAt).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
