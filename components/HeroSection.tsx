"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ExternalLink, Twitter, Instagram, Music, Heart, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "./ui/card";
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
];

// Slot 0 of the rotation. Overridden at runtime by whatever's in Supabase
// (settings.current_song), so keep that row in sync with this song.
const defaultSong: SongSetting = {
  title: "Mais Ninguém",
  artist: "Banda do Mar",
  albumCover: "https://i.scdn.co/image/ab67616d00001e02fdd29f4d7b4345b95f02e44f",
  spotifyUrl: "https://open.spotify.com/track/6uFwhB7gVs7ExCAfJD5BWg",
};

// Rotation slots 1–4, shown after slot 0.
const EXTRA_SONGS: SongSetting[] = [
  {
    title: "Don't Look Back in Anger",
    artist: "Oasis",
    albumCover: "/dontlookbackinanger.jpg",
    spotifyUrl: "https://open.spotify.com/track/7CVYxHq1L0Z4G84jTDS6Jl",
  },
  {
    title: "Cocaine Jesus",
    artist: "Rainbow Kitten Surprise",
    albumCover: "https://i.scdn.co/image/ab67616d00001e02dd0a58110b4fd2496e283bb1",
    spotifyUrl: "https://open.spotify.com/track/3yy1OnN0D8Zlq6rfHfJ5UK",
  },
  {
    title: "Viva la Vida",
    artist: "Coldplay",
    albumCover: "https://i.scdn.co/image/ab67616d00001e0228fe6262778b3fb0fd834c1a",
    spotifyUrl: "https://open.spotify.com/track/0OqZ5dL8oTSLhnUbaRg5gG",
  },
  {
    title: "Still Into You",
    artist: "CYRIL, maryjo",
    albumCover: "https://i.scdn.co/image/ab67616d00001e029bbf276a1558319e41f825b0",
    spotifyUrl: "https://open.spotify.com/track/0GYx8Q9iS05CRe9kyzwAIL",
  },
];

export default function HeroSection() {
  const [songs, setSongs] = useState<SongSetting[]>([defaultSong, ...EXTRA_SONGS]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    getCurrentSong().then((songData) => {
      setSongs([songData, ...EXTRA_SONGS]);
    });
  }, []);

  const song = songs[index] ?? defaultSong;
  const next = () => setIndex((i) => (i + 1) % songs.length);
  const prev = () => setIndex((i) => (i - 1 + songs.length) % songs.length);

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
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
