"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ExternalLink, Mail, Twitter, Instagram, Music, Heart, Copy, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { getCurrentSong, SongSetting } from "@/lib/db/settings";

const links = [
  {
    name: "Substack",
    url: "https://substack.com/@capitolcitizen",
    icon: ExternalLink,
  },
  {
    name: "Instagram",
    url: "https://www.instagram.com/anabatesgaias/",
    icon: Instagram,
  },
  {
    name: "Twitter/X",
    url: "https://twitter.com/feliciamtang",
    icon: Twitter,
  },
  {
    name: "Email",
    url: "#",
    icon: Mail,
  },
];

const defaultSong: SongSetting = {
  title: "Don't Look Back in Anger",
  artist: "Oasis",
  albumCover: "/dontlookbackinanger.jpg",
  spotifyUrl: "https://open.spotify.com/track/7CVYxHq1L0Z4G84jTDS6Jl",
};

// 4 extra rotation slots — replace title/artist/cover/url with the songs you
// actually want. Index 0 is whatever's in Supabase (or the default above).
const EXTRA_SONGS: SongSetting[] = [
  {
    title: "Mr. Brightside",
    artist: "The Killers",
    albumCover: "https://i.scdn.co/image/ab67616d0000b27370dbc9f47669d120ad874ec1",
    spotifyUrl: "https://open.spotify.com/track/003vvx7Niy0yvhvHt4a68B",
  },
  {
    title: "Dreams",
    artist: "Fleetwood Mac",
    albumCover: "https://i.scdn.co/image/ab67616d0000b273e52a59a28efa4773dd2bfe1b",
    spotifyUrl: "https://open.spotify.com/track/0ofHAoxe9vBkTCp2UQIavz",
  },
  {
    title: "Float On",
    artist: "Modest Mouse",
    albumCover: "https://i.scdn.co/image/ab67616d0000b2733a2ad2bd25b7cfb24c0d2664",
    spotifyUrl: "https://open.spotify.com/track/7Aag9XtBjbptv5GAVu5GbS",
  },
  {
    title: "Heart of Glass",
    artist: "Blondie",
    albumCover: "https://i.scdn.co/image/ab67616d0000b273ab9bdb2c0c0f7f5b4be09872",
    spotifyUrl: "https://open.spotify.com/track/4kflIGfjdZJW4ot2ioixTB",
  },
];

export default function HeroSection() {
  const [songs, setSongs] = useState<SongSetting[]>([defaultSong, ...EXTRA_SONGS]);
  const [index, setIndex] = useState(0);
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  useEffect(() => {
    getCurrentSong().then((songData) => {
      setSongs([songData, ...EXTRA_SONGS]);
    });
  }, []);

  const song = songs[index] ?? defaultSong;
  const next = () => setIndex((i) => (i + 1) % songs.length);
  const prev = () => setIndex((i) => (i - 1 + songs.length) % songs.length);

  const copyToClipboard = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  return (
    <Card className="flex flex-col h-auto min-h-[250px] overflow-hidden">
      <CardContent className="flex-1 flex flex-col p-1.5 sm:p-2 md:p-3 overflow-auto min-w-0">
        <div className="flex-1 min-w-0">
          <h1 className="mb-1 sm:mb-2 text-xl sm:text-2xl md:text-3xl tracking-tight truncate" style={{ fontFamily: '"Great Vibes", "Pinyon Script", cursive', lineHeight: '1.4' }}>
            Felicia Tang
          </h1>
          {/* Current Song Card */}
          <div className="mb-2 sm:mb-3 overflow-hidden now-playing-card">
            <div className="flex items-center gap-2 p-2 now-playing-header">
              <Music className="h-4 w-4 flex-shrink-0" />
              <span className="text-xs font-bold uppercase">NOW PLAYING</span>
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous song"
                  className="hover:opacity-80 active:translate-y-[1px] transition-all"
                >
                  <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <span className="text-[10px] font-mono tabular-nums text-[#5a5550]">
                  {index + 1}/{songs.length}
                </span>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next song"
                  className="hover:opacity-80 active:translate-y-[1px] transition-all"
                >
                  <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            </div>
            <a
              href={song.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex gap-2 sm:gap-3 hover:opacity-80 transition-opacity p-2 sm:p-3"
            >
              <img
                src={song.albumCover}
                alt={`${song.title} album cover`}
                className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-cover"
                style={{ border: '1px solid #a09890' }}
              />
              <div className="flex flex-col justify-start min-w-0">
                <p className="text-xs sm:text-sm font-bold break-words now-playing-text">{song.title}</p>
                <p className="text-[10px] sm:text-xs break-words now-playing-text" style={{ opacity: 0.7 }}>{song.artist}</p>
              </div>
            </a>
          </div>
        </div>
        
        <div className="mt-auto overflow-hidden connect-card">
          <div className="flex items-center gap-2 px-2 py-2 connect-header">
            <Heart className="h-4 w-4 flex-shrink-0" />
            <span className="text-xs font-bold uppercase">CONNECT</span>
          </div>
          <div className="flex flex-col">
            <a
              href="https://substack.com/@capitolcitizen"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2 py-0.5 hover:opacity-80 transition-opacity connect-link"
            >
              <img src="/substack-icon.svg" alt="Substack" className="w-3 h-3 flex-shrink-0" />
              <span className="text-[10px] sm:text-xs connect-text">Substack</span>
            </a>
            <a
              href="https://www.instagram.com/anabatesgaias/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2 py-0.5 hover:opacity-80 transition-opacity connect-link"
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png" alt="Instagram" className="w-3 h-3 flex-shrink-0" />
              <span className="text-[10px] sm:text-xs connect-text">Instagram</span>
            </a>
            <a
              href="https://twitter.com/feliciamtang"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2 py-0.5 hover:opacity-80 transition-opacity connect-link"
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/5/57/X_logo_2023_%28white%29.png" alt="X/Twitter" className="w-3 h-3 bg-black p-0.5 flex-shrink-0" />
              <span className="text-[10px] sm:text-xs connect-text">Twitter/X</span>
            </a>
            <a
              href="https://linkedin.com/in/feliciamtang"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2 py-0.5 hover:opacity-80 transition-opacity connect-link"
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png" alt="LinkedIn" className="w-3 h-3 flex-shrink-0" />
              <span className="text-[10px] sm:text-xs connect-text">LinkedIn</span>
            </a>
            <Dialog open={isEmailOpen} onOpenChange={setIsEmailOpen}>
              <DialogTrigger asChild>
                <button
                  className="flex items-center gap-1.5 px-2 py-0.5 hover:opacity-80 transition-opacity w-full text-left"
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/7/7e/Gmail_icon_%282020%29.svg" alt="Gmail" className="w-3 h-3 flex-shrink-0" />
                  <span className="text-[10px] sm:text-xs connect-text">Email</span>
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-sm">
                <DialogHeader>
                  <DialogTitle>Contact Me</DialogTitle>
                </DialogHeader>
                <div className="space-y-3 py-2">
                  <div className="flex items-center justify-between p-2 bg-muted border border-border">
                    <div>
                      <p className="text-xs text-muted-foreground">Work</p>
                      <p className="text-sm font-medium">felicia @ exa . ai</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("felicia@exa.ai")}
                      className="h-8 w-8 p-0"
                    >
                      {copiedEmail === "felicia@exa.ai" ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-muted border border-border">
                    <div>
                      <p className="text-xs text-muted-foreground">Personal</p>
                      <p className="text-sm font-medium">feliciamtang @ gmail . com</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("feliciamtang@gmail.com")}
                      className="h-8 w-8 p-0"
                    >
                      {copiedEmail === "feliciamtang@gmail.com" ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
