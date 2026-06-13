// Mock data store for pages - replace with Supabase later
import { Page } from "./types";

// Check if we're in browser
const isBrowser = typeof window !== "undefined";

// Initial pages data — mirrors what's in prod Supabase so local dev matches
const initialPages: Page[] = [
  // Featured pages (the 3 image pages)
  {
    id: "feat-1",
    title: "Pockets of Entropy",
    slug: "pockets-of-entropy",
    headingImage: "/careerstuff.jpg", // placeholder until real cover added
    body: "Pockets of Entropy.",
    images: [],
    createdAt: new Date(),
    isFeatured: true,
    layout: "default",
    published: true,
  },
  {
    id: "feat-2",
    title: "Career",
    slug: "career",
    headingImage: "/careerstuff.jpg",
    body: "Career related content and projects.",
    images: [],
    createdAt: new Date(),
    isFeatured: true,
    layout: "default",
    published: true,
  },
  {
    id: "feat-3",
    title: "Touched by Magic",
    slug: "touched-by-magic",
    headingImage: "/touchedbymagic.webp",
    body: "Friendship is magic - a blog post about meaningful connections.",
    images: [],
    createdAt: new Date(),
    isFeatured: true,
    externalUrl: "https://open.substack.com/pub/capitolcitizen/p/friendship-is-magic?r=2whac9&utm_campaign=post&utm_medium=web",
    layout: "default",
    published: true,
  },
  // Regular navigation pages
  {
    id: "nav1",
    title: "53 NEW THINGS",
    headingImage: "",
    body: "53 new things I want to try.",
    images: [],
    createdAt: new Date(),
    isFeatured: false,
  },
  {
    id: "nav2",
    title: "MY KITTENS",
    headingImage: "",
    body: "All about my kittens.",
    images: [],
    createdAt: new Date(),
    isFeatured: false,
  },
  {
    id: "nav3",
    title: "CAFES (&OTHER RECS) PER CITY",
    headingImage: "",
    body: "Cafes and other recommendations per city.",
    images: [],
    createdAt: new Date(),
    isFeatured: false,
  },
  {
    id: "nav4",
    title: "BUCKET LIST",
    headingImage: "",
    body: "Things to do before I kick the bucket.",
    images: [],
    createdAt: new Date(),
    isFeatured: false,
  },
];

// Version for pages data - increment to force refresh
const PAGES_VERSION = 6;

// Load pages from localStorage or use initial data
const loadPagesFromStorage = (): Page[] => {
  if (isBrowser) {
    const storedVersion = localStorage.getItem("pages_version");
    
    // If version mismatch or no version, reset to initial data
    if (storedVersion !== String(PAGES_VERSION)) {
      console.log("Pages version mismatch, resetting to initial data");
      localStorage.setItem("pages_version", String(PAGES_VERSION));
      localStorage.setItem("pages", JSON.stringify(initialPages));
      return [...initialPages];
    }
    
    const stored = localStorage.getItem("pages");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Convert date strings back to Date objects
        return parsed.map((p: any) => ({
          ...p,
          createdAt: new Date(p.createdAt),
        }));
      } catch (e) {
        console.error("Failed to parse pages from localStorage", e);
        // Reset on parse error
        localStorage.setItem("pages", JSON.stringify(initialPages));
        return [...initialPages];
      }
    }
  }
  return [...initialPages];
};

// Save pages to localStorage
const savePagesToStorage = (pagesToSave: Page[]) => {
  if (isBrowser) {
    localStorage.setItem("pages", JSON.stringify(pagesToSave));
  }
};

let pages: Page[] = loadPagesFromStorage();

export const getPages = (): Page[] => {
  return pages;
};

export const getFeaturedPages = (): Page[] => {
  return pages.filter((p) => p.isFeatured);
};

export const getNavPages = (): Page[] => {
  return pages.filter((p) => !p.isFeatured);
};

export const getPageBySlug = (slug: string): Page | null => {
  if (isBrowser) {
    pages = loadPagesFromStorage();
  }
  return pages.find((p) => p.slug === slug) || null;
};

export const getPublishedPages = (): Page[] => {
  return pages.filter((p) => p.published !== false);
};

export const addPage = (page: Omit<Page, "id" | "createdAt">): Page => {
  const newPage: Page = {
    id: Date.now().toString(),
    ...page,
    createdAt: new Date(),
  };
  pages.push(newPage);
  savePagesToStorage(pages);
  return newPage;
};

export const updatePage = (id: string, updates: Partial<Omit<Page, "id" | "createdAt">>): Page | null => {
  const index = pages.findIndex((p) => p.id === id);
  if (index === -1) return null;
  pages[index] = { ...pages[index], ...updates };
  savePagesToStorage(pages);
  return pages[index];
};

export const deletePage = (id: string): boolean => {
  const index = pages.findIndex((p) => p.id === id);
  if (index === -1) return false;
  pages.splice(index, 1);
  savePagesToStorage(pages);
  return true;
};

// Force refresh pages from storage (useful after external changes)
export const refreshPages = (): Page[] => {
  pages = loadPagesFromStorage();
  return pages;
};
