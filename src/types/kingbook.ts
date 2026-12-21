export type SectionType = "hiburan" | "edukasi";
export type WorkType = "comic" | "book";
export type WorkStatus = "ongoing" | "completed" | "hiatus";
export type UserRole = "super_admin" | "author" | "pembaca";
export type ReactionType = "love" | "fire" | "mindblown" | "smart";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  avatar_url?: string | null;
}

export interface CommentItem {
  id: number;
  work_id: number;
  content: string;
  is_highlighted: boolean;
  highlighted_by_name: string | null;
  upvotes_count: number;
  user_upvoted: boolean;
  created_at: string;
  user: {
    id: number;
    name: string;
    role: UserRole;
  };
}

export interface WorkInteractions {
  upvotes_count: number;
  user_upvoted: boolean;
  reactions: Record<ReactionType, number>;
  user_reactions: ReactionType[];
  comments: CommentItem[];
}

export interface Genre {
  id: number;
  name: string;
  slug: string;
  section: SectionType | "all";
}

export interface ChapterSummary {
  id: number;
  chapter_number: number;
  title: string;
  published_at: string | null;
  views_count?: number;
}

export interface ChapterDetail extends ChapterSummary {
  work_id: number;
  pages: string[] | null;
  content: string | null;
  pdf_url?: string | null;
}

export interface Work {
  id: number;
  title: string;
  slug: string;
  type: WorkType;
  section: SectionType;
  author: string;
  artist: string | null;
  synopsis: string;
  cover_url: string;
  banner_url: string | null;
  status: WorkStatus;
  rating: number;
  views_count: number;
  is_featured: boolean;
  release_year: number | null;
  language: string;
  chapters_count?: number;
  genres: Genre[];
  latest_chapters?: ChapterSummary[];
  chapters?: ChapterSummary[];
}

export interface HomeResponse {
  section: SectionType;
  featured: Work[];
  latest_updates: Work[];
  popular_weekly: Work[];
  genres: Genre[];
  stats: {
    total_works: number;
    total_comics: number;
    total_books: number;
    total_chapters: number;
  };
}

export interface PaginatedWorks {
  data: Work[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

export interface WorkDetailResponse {
  work: Work;
  is_bookmarked: boolean;
  last_read_chapter: {
    chapter_number: number;
    title: string;
  } | null;
}

export interface ReaderResponse {
  work: {
    id: number;
    title: string;
    slug: string;
    type: WorkType;
    section: SectionType;
    author: string;
    cover_url: string;
  };
  chapter: ChapterDetail;
  prev_chapter: ChapterSummary | null;
  next_chapter: ChapterSummary | null;
  chapters: ChapterSummary[];
}

export interface ReadingHistoryItem {
  id: number;
  work_id: number;
  chapter_id: number;
  progress_percent: number;
  read_at: string;
  work: Work;
  chapter: ChapterSummary;
}
