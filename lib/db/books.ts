import { supabase, isSupabaseConfigured } from "../supabase";

export type BookStatus = "reading" | "finished" | "want";
export type BookKind = "book" | "paper";

export type Book = {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  kind: BookKind;
  year?: number;
  rating?: number; // 1-5
  coverUrl?: string;
  linkUrl?: string; // for papers — click-through URL
  bg: string; // cover background color
  ink: string; // cover text color
};

const FALLBACK_BOOKS: Book[] = [
  { id: "f1", title: "A Visit from the Goon Squad", author: "Jennifer Egan", status: "reading", kind: "book", bg: "#3a5d4a", ink: "#f4ecd6" },
  { id: "f2", title: "The Body Keeps the Score", author: "Bessel van der Kolk", status: "reading", kind: "book", bg: "#7d2e2e", ink: "#f4ecd6" },
  { id: "f3", title: "Bluets", author: "Maggie Nelson", status: "reading", kind: "book", bg: "#2a3d6e", ink: "#e0e8f4" },
  { id: "f4", title: "Tomorrow, and Tomorrow, and Tomorrow", author: "Gabrielle Zevin", status: "finished", kind: "book", year: 2024, rating: 5, bg: "#c4894a", ink: "#2a1810" },
  { id: "f5", title: "Pachinko", author: "Min Jin Lee", status: "finished", kind: "book", year: 2024, rating: 5, bg: "#4a2e3a", ink: "#f0d8b8" },
  { id: "f6", title: "Klara and the Sun", author: "Kazuo Ishiguro", status: "finished", kind: "book", year: 2024, rating: 4, bg: "#d8c878", ink: "#2a1810" },
  { id: "f7", title: "All the Light We Cannot See", author: "Anthony Doerr", status: "finished", kind: "book", year: 2023, rating: 4, bg: "#5a6a4a", ink: "#f4ecd6" },
  { id: "f8", title: "A Little Life", author: "Hanya Yanagihara", status: "finished", kind: "book", year: 2023, rating: 5, bg: "#1a1a1a", ink: "#e8c878" },
  { id: "f9", title: "The Name of the Wind", author: "Patrick Rothfuss", status: "finished", kind: "book", year: 2023, rating: 4, bg: "#2e3a4a", ink: "#d8b878" },
  { id: "f10", title: "Crying in H Mart", author: "Michelle Zauner", status: "finished", kind: "book", year: 2023, rating: 5, bg: "#b85878", ink: "#f4ecd6" },
  { id: "f11", title: "The Overstory", author: "Richard Powers", status: "want", kind: "book", bg: "#4a6a3a", ink: "#f4ecd6" },
  { id: "f12", title: "Demon Copperhead", author: "Barbara Kingsolver", status: "want", kind: "book", bg: "#8a3a2a", ink: "#f4ecd6" },
  { id: "f13", title: "Trust", author: "Hernan Diaz", status: "want", kind: "book", bg: "#1a3a4a", ink: "#d8c878" },
  { id: "f14", title: "Stay True", author: "Hua Hsu", status: "want", kind: "book", bg: "#c47878", ink: "#2a1810" },
  { id: "f15", title: "The Idiot", author: "Elif Batuman", status: "want", kind: "book", bg: "#5a3a6a", ink: "#f4ecd6" },
  // Sample papers — replace with real ones in Supabase after running supabase-readings-extend.sql
  { id: "f16", title: "Attention Is All You Need", author: "Vaswani et al., 2017", status: "finished", kind: "paper", linkUrl: "https://arxiv.org/abs/1706.03762", bg: "#2a3d6e", ink: "#e0e8f4" },
  { id: "f17", title: "On the Dangers of Stochastic Parrots", author: "Bender et al., 2021", status: "want", kind: "paper", linkUrl: "https://dl.acm.org/doi/10.1145/3442188.3445922", bg: "#5a6a4a", ink: "#f4ecd6" },
];

const rowToBook = (row: Record<string, unknown>): Book => ({
  id: row.id as string,
  title: row.title as string,
  author: row.author as string,
  status: row.status as BookStatus,
  kind: ((row.kind as BookKind) ?? "book"),
  year: (row.year as number) ?? undefined,
  rating: (row.rating as number) ?? undefined,
  coverUrl: (row.cover_url as string) ?? undefined,
  linkUrl: (row.link_url as string) ?? undefined,
  bg: (row.cover_bg as string) ?? "#3a5d4a",
  ink: (row.cover_ink as string) ?? "#f4ecd6",
});

export async function getBooks(): Promise<Book[]> {
  if (!isSupabaseConfigured) return FALLBACK_BOOKS;

  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("order_index", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    // Table may not exist yet — fall back to the local list silently.
    console.warn("getBooks fallback:", error.message);
    return FALLBACK_BOOKS;
  }

  return (data ?? []).map(rowToBook);
}
