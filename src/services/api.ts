import type {
  AuthUser,
  CommentItem,
  Genre,
  HomeResponse,
  PaginatedWorks,
  ReactionType,
  ReaderResponse,
  ReadingHistoryItem,
  SectionType,
  UserRole,
  Work,
  WorkDetailResponse,
  WorkInteractions,
} from "../types/kingbook";

export const BACKEND_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000";

const CLIENT_ID_KEY = "kingbook_client_id";
export const AUTH_TOKEN_KEY = "kingbook_auth_token";

export function getClientId(): string {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = `kb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function resolveAssetUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${BACKEND_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  const isFormData = init?.body instanceof FormData;
  const response = await fetch(`${BACKEND_URL}/api${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      "X-Client-Id": getClientId(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let errMsg = `API Error (${response.status})`;
    try {
      const body = await response.json();
      if (body?.message) errMsg = body.message;
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }

  return response.json() as Promise<T>;
}

export const kingbookApi = {
  getHome: (section: SectionType) =>
    apiFetch<HomeResponse>(`/home?section=${section}`),

  getWorks: (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") {
        sp.set(k, String(v));
      }
    });
    return apiFetch<PaginatedWorks>(`/works?${sp.toString()}`);
  },

  getWorkDetail: (slug: string) =>
    apiFetch<WorkDetailResponse>(`/works/${encodeURIComponent(slug)}`),

  getChapter: (slug: string, chapterNumber: string | number) =>
    apiFetch<ReaderResponse>(
      `/works/${encodeURIComponent(slug)}/chapters/${chapterNumber}`
    ),

  getGenres: (section?: SectionType) =>
    apiFetch<Genre[]>(`/genres${section ? `?section=${section}` : ""}`),

  getBookmarks: () => apiFetch<{ data: Work[] }>(`/bookmarks`),

  toggleBookmark: (workId: number) =>
    apiFetch<{ bookmarked: boolean }>(`/bookmarks/toggle`, {
      method: "POST",
      body: JSON.stringify({ work_id: workId }),
    }),

  getHistory: () => apiFetch<{ data: ReadingHistoryItem[] }>(`/history`),

  // Auth
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: AuthUser }>(`/auth/login`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: "author" | "pembaca";
  }) =>
    apiFetch<{ token: string; user: AuthUser }>(`/auth/register`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  me: () => apiFetch<{ user: AuthUser }>(`/auth/me`),

  // Interactions
  getInteractions: (slug: string) =>
    apiFetch<WorkInteractions>(`/works/${encodeURIComponent(slug)}/interactions`),

  toggleUpvote: (slug: string) =>
    apiFetch<{ upvoted: boolean; upvotes_count: number }>(
      `/works/${encodeURIComponent(slug)}/upvote`,
      { method: "POST" }
    ),

  toggleReaction: (slug: string, reaction: ReactionType) =>
    apiFetch<{ reaction: ReactionType; active: boolean }>(
      `/works/${encodeURIComponent(slug)}/react`,
      { method: "POST", body: JSON.stringify({ reaction }) }
    ),

  addComment: (slug: string, content: string) =>
    apiFetch<{ comment: CommentItem }>(
      `/works/${encodeURIComponent(slug)}/comments`,
      { method: "POST", body: JSON.stringify({ content }) }
    ),

  toggleCommentUpvote: (commentId: number) =>
    apiFetch<{ upvoted: boolean; upvotes_count: number }>(
      `/comments/${commentId}/upvote`,
      { method: "POST" }
    ),

  toggleCommentHighlight: (commentId: number) =>
    apiFetch<{ is_highlighted: boolean; highlighted_by_name: string | null }>(
      `/comments/${commentId}/highlight`,
      { method: "POST" }
    ),

  deleteComment: (commentId: number) =>
    apiFetch<{ message: string }>(`/comments/${commentId}`, {
      method: "DELETE",
    }),

  // Author & Super Admin Studio
  getStudioWorks: () => apiFetch<{ data: Work[] }>(`/studio/works`),

  createWork: (payload: {
    title: string;
    type: "comic" | "book";
    section: SectionType;
    synopsis: string;
    status: "ongoing" | "completed" | "hiatus";
    author?: string;
    artist?: string;
    genres: string[];
    coverFile?: File | null;
  }) => {
    const fd = new FormData();
    fd.append("title", payload.title);
    fd.append("type", payload.type);
    fd.append("section", payload.section);
    fd.append("synopsis", payload.synopsis);
    fd.append("status", payload.status);
    if (payload.author) fd.append("author", payload.author);
    if (payload.artist) fd.append("artist", payload.artist);
    payload.genres.forEach((g) => fd.append("genres[]", g));
    if (payload.coverFile) fd.append("cover", payload.coverFile);

    return apiFetch<{ message: string; work: Work }>(`/studio/works`, {
      method: "POST",
      body: fd,
    });
  },

  createChapter: (
    slug: string,
    payload: {
      chapter_number: number;
      title: string;
      content?: string;
      pdfFile?: File | null;
    }
  ) => {
    const fd = new FormData();
    fd.append("chapter_number", String(payload.chapter_number));
    fd.append("title", payload.title);
    if (payload.content) fd.append("content", payload.content);
    if (payload.pdfFile) fd.append("pdf", payload.pdfFile);

    return apiFetch<{ message: string }>(
      `/studio/works/${encodeURIComponent(slug)}/chapters`,
      { method: "POST", body: fd }
    );
  },

  deleteWork: (slug: string) =>
    apiFetch<{ message: string }>(`/studio/works/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    }),

  // Super Admin
  getAdminUsers: () =>
    apiFetch<{ data: Array<AuthUser & { created_at: string }> }>(`/admin/users`),

  updateUserRole: (userId: number, role: UserRole) =>
    apiFetch<{ message: string; user: AuthUser }>(
      `/admin/users/${userId}/role`,
      { method: "PATCH", body: JSON.stringify({ role }) }
    ),
};

export function formatRelativeTime(isoDate: string | null): string {
  if (!isoDate) return "Baru";
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return new Date(isoDate).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

export function formatViews(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}
