"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronRight, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { getFeaturedPages, getNavPages } from "@/lib/db/pages";
import { getNotes, addNote } from "@/lib/db/notes";
import { Page } from "@/lib/types";
import type { Note } from "@/lib/db/notes";
import CareerPageContent from "./CareerPageContent";
import HabitgotchiGuide, { GUIDE_HASH, GUIDE_PAGE, withGuide } from "./HabitgotchiGuide";

export default function MyPages() {
  const [navPages, setNavPages] = useState<Page[]>([]);
  const [featuredPages, setFeaturedPages] = useState<Page[]>([]);
  const [selectedPage, setSelectedPage] = useState<Page | null>(null);
  
  // Note submission state
  const [noteContent, setNoteContent] = useState("");
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [noteSubmitted, setNoteSubmitted] = useState(false);
  const [showNotesPage, setShowNotesPage] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  
  useEffect(() => {
    // Load pages from Supabase
    const loadData = async () => {
      const [nav, featured, notesData] = await Promise.all([
        getNavPages(),
        getFeaturedPages(),
        getNotes(),
      ]);
      setNavPages(nav);
      setFeaturedPages(withGuide(featured));
      setNotes(notesData);
    };
    loadData();
  }, []);

  // The guide has its own link (/#guide), used by the star in the tracker
  useEffect(() => {
    const check = () => {
      if (window.location.hash === GUIDE_HASH) setSelectedPage(GUIDE_PAGE);
      else setSelectedPage((page) => (page?.id === GUIDE_PAGE.id ? null : page));
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  const openPage = (page: Page) => {
    if (page.id === GUIDE_PAGE.id) window.location.hash = GUIDE_HASH;
    else setSelectedPage(page);
  };

  const closePage = () => {
    if (window.location.hash === GUIDE_HASH) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    setSelectedPage(null);
  };

  const handleSubmitNote = async () => {
    if (!noteContent.trim()) return;
    
    setIsSubmittingNote(true);
    try {
      // Save note to Supabase
      await addNote(noteContent.trim());
      
      // Send email via API
      await fetch("/api/send-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: noteContent.trim() }),
      });
      
      setNoteContent("");
      setNoteSubmitted(true);
      // Refresh notes
      const updatedNotes = await getNotes();
      setNotes(updatedNotes);
      setTimeout(() => {
        setNoteSubmitted(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to submit note:", error);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Title box - matching "About Me" style */}
      <div className="flex items-stretch gap-1 mb-2">
        <div className="w-4 bg-muted inner-card-grey-muted flex items-center justify-center flex-shrink-0 border-3d">
          <span className="text-[6px] sm:text-[8px]">•</span>
        </div>
        <div className="flex-1 px-2 py-0.5 bg-muted inner-card-grey-muted flex items-center border-3d">
          <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide">MY PAGES</span>
        </div>
      </div>

      {/* Two-column content area - stacks on small screens, horizontal scroll on medium */}
      <div className="flex flex-col md:flex-row gap-3 flex-1 overflow-x-auto md:overflow-hidden">
        {/* Featured images - shows first on mobile (order-1), second on desktop (md:order-2) */}
        <div className="order-1 md:order-2 flex-1 flex flex-col gap-0 overflow-y-auto overflow-x-hidden md:min-w-0">
          {featuredPages.map((page) => {
            const isExternalLink = !!page.externalUrl;
            
            const handleClick = () => {
              if (isExternalLink && page.externalUrl) {
                window.open(page.externalUrl, "_blank", "noopener,noreferrer");
              } else {
                openPage(page);
              }
            };
            
            return (
              <div
                key={`preview-${page.id}`}
                className="flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity bg-card inner-card-grey border-3d relative"
                onClick={handleClick}
              >
                {/* External link icon in top right corner */}
                {isExternalLink && (
                  <div className="absolute top-1 right-1 z-10 bg-background/80 p-0.5 border border-border">
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  </div>
                )}
                {page.headingImage ? (
                  <div>
                    <img
                      src={page.headingImage}
                      alt={page.title}
                      className="w-full h-20 object-cover"
                    />
                    {/* Title below image in grey text */}
                    <div className="px-2 py-1">
                      <span className="text-sm font-bold text-muted-foreground">
                        {page.title}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-20 bg-muted inner-card-grey-muted flex items-center justify-center">
                    <span className="text-[8px] text-muted-foreground">No Image</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Nav links column - shows second on mobile (order-2), first on desktop (md:order-1) */}
        <div className="order-2 md:order-1 w-full md:w-48 flex flex-col gap-0 overflow-hidden flex-shrink-0">
        {navPages.map((page, index) => (
          <div
            key={page.id}
            className="flex items-stretch gap-1 cursor-pointer hover:opacity-80 transition-opacity h-5"
            onClick={() => setSelectedPage(page)}
            style={{
              marginBottom: index < navPages.length - 1 ? '2px' : '0',
            }}
          >
            {/* Left arrow square */}
            <div className="w-5 h-5 bg-card inner-card-grey flex items-center justify-center flex-shrink-0 border-3d">
              <ChevronRight className="h-3 w-3" />
            </div>
            
            {/* Right-aligned text rectangle - fixed height, truncate text */}
            <div className="flex-1 h-5 px-2 bg-card inner-card-grey flex items-center justify-end overflow-hidden border-3d">
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                {page.title}
              </span>
            </div>
          </div>
        ))}
        
        {/* Website Notes link - visible to everyone */}
        <div
          className="flex items-stretch gap-1 cursor-pointer hover:opacity-80 transition-opacity h-5 mt-2"
          onClick={() => setShowNotesPage(true)}
          style={{ marginBottom: '2px' }}
        >
          <div className="w-5 h-5 bg-card inner-card-grey flex items-center justify-center flex-shrink-0 border-3d">
            <ChevronRight className="h-3 w-3" />
          </div>
          <div className="flex-1 h-5 px-2 bg-card inner-card-grey flex items-center justify-end overflow-hidden border-3d">
            <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis">
              WEBSITE NOTES ({notes.length})
            </span>
          </div>
        </div>
        
        {/* Note submission box - always expanded */}
        <div className="mt-3 space-y-2">
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="write me a note! :)"
            className="w-full h-32 px-2 py-1 text-[10px] bg-card inner-card-grey border-3d resize-none focus:outline-none"
            disabled={isSubmittingNote}
          />
          <div className="flex justify-end">
            <button
              onClick={handleSubmitNote}
              disabled={!noteContent.trim() || isSubmittingNote}
              className="h-6 px-3 text-[10px] font-bold uppercase bg-card hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed border-3d"
              style={{
                borderWidth: '1px',
                borderStyle: 'solid',
                borderTopColor: 'white',
                borderRightColor: 'white',
                borderBottomColor: '#a09890',
                borderLeftColor: '#a09890',
              }}
            >
              {noteSubmitted ? "SENT! ♥" : isSubmittingNote ? "..." : "SEND"}
            </button>
          </div>
        </div>
        
      </div>
    </div>

      {/* POPUP DIALOG for viewing full page */}
      <Dialog open={selectedPage !== null} onOpenChange={closePage}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedPage && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-bold">{selectedPage.title}</DialogTitle>
              </DialogHeader>
              {selectedPage.slug === "career" ? (
                <CareerPageContent page={selectedPage} />
              ) : selectedPage.id === GUIDE_PAGE.id ? (
                <HabitgotchiGuide />
              ) : (
                <div className="space-y-5">
                  {selectedPage.body && (
                    <p className="text-sm sm:text-[15px] leading-relaxed text-foreground whitespace-pre-wrap break-words">
                      {selectedPage.body}
                    </p>
                  )}
                  {selectedPage.images.length > 0 && (
                    /* Instagram-style uniform 5:7 photo grid */
                    <div className="grid grid-cols-3 gap-1">
                      {selectedPage.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`${selectedPage.title} ${idx + 1}`}
                          loading="lazy"
                          className="w-full aspect-[5/7] object-cover bg-muted hover:opacity-90 transition-opacity"
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
      
      {/* POPUP DIALOG for viewing website notes (admin only) */}
      <Dialog open={showNotesPage} onOpenChange={setShowNotesPage}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Website Notes</DialogTitle>
            <DialogDescription>
              Notes left by visitors on your website
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {notes.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No notes yet. When visitors leave notes, they will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {notes.map((note) => (
                  <div key={note.id} className="p-3 bg-muted border-3d relative">
                    <p className="text-xs text-muted-foreground mb-1">
                      {note.createdAt.toLocaleString()}
                    </p>
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {note.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <button
              onClick={() => setShowNotesPage(false)}
              className="h-6 px-3 text-[10px] font-bold uppercase bg-card hover:bg-muted"
              style={{
                borderWidth: '1px',
                borderStyle: 'solid',
                borderTopColor: 'white',
                borderRightColor: 'white',
                borderBottomColor: '#a09890',
                borderLeftColor: '#a09890',
              }}
            >
              CLOSE
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
