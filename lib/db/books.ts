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

// Felicia's reading list — source of truth.
// The Supabase `books` table is locked to authenticated writes and there's no
// admin UI anymore, so the list lives here in code. The readings section shows
// title + author only, so status/cover fields are just placeholders.
const ENTRIES: [title: string, author: string][] = [
  ["The Teahouse Fire", "Ellis Avery"],
  ["Mina's Matchbox", "Yoko Ogawa"],
  ["The Song of Achilles", "Madeline Miller"],
  ["Circe", "Madeline Miller"],
  ["Design as Art", "Bruno Munari"],
  ["Tao Te Ching", "Lao Tzu"],
  ["The Infinity Machine", "Sebastian Mallaby"],
  ["Breakneck", "Dan Wang"],
  ["Dune", "Frank Herbert"],
  ["Dune Messiah", "Frank Herbert"],
  ["Children of Dune", "Frank Herbert"],
  ["The Three-Body Problem", "Cixin Liu"],
  ["x+y", "Eugenia Cheng"],
  ["Land of Milk and Honey", "C Pam Zhang"],
  ["How Much of These Hills Is Gold", "C Pam Zhang"],
  ["Tomb Sweeping", "Alexandra Chang"],
  ["The Bell Jar", "Sylvia Plath"],
  ["A Game of Thrones", "George R. R. Martin"],
  ["Death Is in the Middle", "Gregoire"],
  ["The Odyssey", "Homer (trans. Robert Fagles)"],
  ["1Q84 (Books 1–3)", "Haruki Murakami"],
];

const READING_LIST: Book[] = ENTRIES.map(([title, author], i) => ({
  id: `b${i + 1}`,
  title,
  author,
  status: "finished",
  kind: "book",
  bg: "#3a5d4a",
  ink: "#f4ecd6",
}));

export async function getBooks(): Promise<Book[]> {
  return READING_LIST;
}
