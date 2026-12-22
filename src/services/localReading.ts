import type { SectionType, WorkType } from "../types/kingbook";

export type BookTheme = "dark" | "sepia" | "paper";

export interface ReaderPreferences {
  comicMode: "scroll" | "page";
  comicWidth: number;
  fontSize: number;
  bookTheme: BookTheme;
}

export interface LocalReadingEntry {
  slug: string;
  title: string;
  cover_url: string;
  type: WorkType;
  section: SectionType;
  chapter_number: number;
  chapter_title: string;
  updated_at: string;
}

const PREFS_KEY = "kb_reader_prefs_v1";
const HISTORY_KEY = "kb_reading_history_v1";
const READ_CHAPTERS_KEY = "kb_read_chapters_v1";
const MAX_HISTORY_ITEMS = 10;

const DEFAULT_PREFS: ReaderPreferences = {
  comicMode: "scroll",
  comicWidth: 820,
  fontSize: 18,
  bookTheme: "dark",
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getReaderPreferences(): ReaderPreferences {
  const saved = safeReadJson<Partial<ReaderPreferences>>(PREFS_KEY, {});
  return { ...DEFAULT_PREFS, ...saved };
}

export function saveReaderPreferences(prefs: ReaderPreferences): void {
  safeWriteJson(PREFS_KEY, prefs);
}

export function getLocalReadingHistory(section?: SectionType): LocalReadingEntry[] {
  const items = safeReadJson<LocalReadingEntry[]>(HISTORY_KEY, []);
  if (!section) return items;
  return items.filter((item) => item.section === section);
}

export function clearLocalReadingHistory(): void {
  safeWriteJson(HISTORY_KEY, []);
}

export function getReadChapters(slug: string): number[] {
  const map = safeReadJson<Record<string, number[]>>(READ_CHAPTERS_KEY, {});
  return map[slug] ?? [];
}

export function recordLocalReading(entry: Omit<LocalReadingEntry, "updated_at">): void {
  const history = safeReadJson<LocalReadingEntry[]>(HISTORY_KEY, []);
  const nextEntry: LocalReadingEntry = {
    ...entry,
    updated_at: new Date().toISOString(),
  };
  const updatedHistory = [
    nextEntry,
    ...history.filter((item) => item.slug !== entry.slug),
  ].slice(0, MAX_HISTORY_ITEMS);
  safeWriteJson(HISTORY_KEY, updatedHistory);

  const readMap = safeReadJson<Record<string, number[]>>(READ_CHAPTERS_KEY, {});
  const existing = readMap[entry.slug] ?? [];
  if (!existing.includes(entry.chapter_number)) {
    readMap[entry.slug] = [...existing, entry.chapter_number];
    safeWriteJson(READ_CHAPTERS_KEY, readMap);
  }
}
