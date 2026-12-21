import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Button,
  Empty,
  Input,
  Progress,
  Select,
  Skeleton,
  Tabs,
  Tag,
  message,
} from "antd";
import {
  BookOutlined,
  ClearOutlined,
  HistoryOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  StarOutlined,
} from "@ant-design/icons";
import { formatRelativeTime, kingbookApi, resolveAssetUrl } from "../services/api";
import type { ReadingHistoryItem, Work } from "../types/kingbook";
import { WorkCard } from "../components/WorkCard";

type BookmarkSort =
  | "latest_update"
  | "title_asc"
  | "title_desc"
  | "rating_desc"
  | "views_desc"
  | "chapters_desc"
  | "year_desc";

type HistorySort = "recent" | "oldest" | "title_asc" | "progress_desc";

export const LibraryPage: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<Work[]>([]);
  const [history, setHistory] = useState<ReadingHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Bookmark filters & sort
  const [bmSearch, setBmSearch] = useState("");
  const [bmType, setBmType] = useState<string>("");
  const [bmSection, setBmSection] = useState<string>("");
  const [bmGenre, setBmGenre] = useState<string>("");
  const [bmStatus, setBmStatus] = useState<string>("");
  const [bmSort, setBmSort] = useState<BookmarkSort>("latest_update");

  // History filters & sort
  const [histSearch, setHistSearch] = useState("");
  const [histType, setHistType] = useState<string>("");
  const [histSort, setHistSort] = useState<HistorySort>("recent");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([kingbookApi.getBookmarks(), kingbookApi.getHistory()])
      .then(([bmRes, histRes]) => {
        if (!active) return;
        setBookmarks(bmRes.data);
        setHistory(histRes.data);
      })
      .catch(() => {
        if (active) message.error("Gagal memuat pustaka.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const availableGenres = useMemo(() => {
    const map = new Map<string, string>();
    bookmarks.forEach((w) => {
      w.genres.forEach((g) => map.set(g.slug, g.name));
    });
    return Array.from(map.entries())
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "id"));
  }, [bookmarks]);

  const filteredBookmarks = useMemo(() => {
    const q = bmSearch.trim().toLowerCase();
    const list = bookmarks.filter((w) => {
      if (bmType && w.type !== bmType) return false;
      if (bmSection && w.section !== bmSection) return false;
      if (bmStatus && w.status !== bmStatus) return false;
      if (bmGenre && !w.genres.some((g) => g.slug === bmGenre)) return false;
      if (q) {
        const hay = `${w.title} ${w.author} ${w.artist ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (bmSort) {
      case "title_asc":
        sorted.sort((a, b) => a.title.localeCompare(b.title, "id"));
        break;
      case "title_desc":
        sorted.sort((a, b) => b.title.localeCompare(a.title, "id"));
        break;
      case "rating_desc":
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case "views_desc":
        sorted.sort((a, b) => b.views_count - a.views_count);
        break;
      case "chapters_desc":
        sorted.sort((a, b) => (b.chapters_count ?? 0) - (a.chapters_count ?? 0));
        break;
      case "year_desc":
        sorted.sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0));
        break;
      case "latest_update":
      default:
        sorted.sort((a, b) => {
          const tA = a.latest_chapters?.[0]?.published_at
            ? new Date(a.latest_chapters[0].published_at).getTime()
            : 0;
          const tB = b.latest_chapters?.[0]?.published_at
            ? new Date(b.latest_chapters[0].published_at).getTime()
            : 0;
          return tB - tA;
        });
        break;
    }
    return sorted;
  }, [bookmarks, bmSearch, bmType, bmSection, bmGenre, bmStatus, bmSort]);

  const filteredHistory = useMemo(() => {
    const q = histSearch.trim().toLowerCase();
    const list = history.filter((item) => {
      if (histType && item.work.type !== histType) return false;
      if (q) {
        const hay = `${item.work.title} ${item.work.author} ${item.chapter.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (histSort) {
      case "oldest":
        sorted.sort(
          (a, b) => new Date(a.read_at).getTime() - new Date(b.read_at).getTime()
        );
        break;
      case "title_asc":
        sorted.sort((a, b) => a.work.title.localeCompare(b.work.title, "id"));
        break;
      case "progress_desc":
        sorted.sort((a, b) => b.progress_percent - a.progress_percent);
        break;
      case "recent":
      default:
        sorted.sort(
          (a, b) => new Date(b.read_at).getTime() - new Date(a.read_at).getTime()
        );
        break;
    }
    return sorted;
  }, [history, histSearch, histType, histSort]);

  const hasBmFilter = Boolean(bmSearch || bmType || bmSection || bmGenre || bmStatus);
  const resetBmFilters = () => {
    setBmSearch("");
    setBmType("");
    setBmSection("");
    setBmGenre("");
    setBmStatus("");
  };

  const comicCount = bookmarks.filter((w) => w.type === "comic").length;
  const bookCount = bookmarks.filter((w) => w.type === "book").length;

  return (
    <div className="kb-container" style={{ paddingTop: 28 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 800 }}>
            Pustaka & <span style={{ color: "var(--kb-accent)" }}>Riwayat Baca</span>
          </h1>
          <p style={{ color: "var(--kb-text-muted)", margin: 0, fontSize: 14 }}>
            Kelola, urutkan, dan saring koleksi komik serta buku favoritmu kapan saja.
          </p>
        </div>

        {!loading && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Tag color="magenta" style={{ padding: "4px 10px", fontSize: 13 }}>
              <BookOutlined /> {bookmarks.length} Total Pustaka
            </Tag>
            <Tag color="purple" style={{ padding: "4px 10px", fontSize: 13 }}>
              {comicCount} Komik
            </Tag>
            <Tag color="cyan" style={{ padding: "4px 10px", fontSize: 13 }}>
              {bookCount} Buku
            </Tag>
            <Tag color="default" style={{ padding: "4px 10px", fontSize: 13 }}>
              {history.length} Riwayat
            </Tag>
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : (
        <Tabs
          defaultActiveKey="bookmarks"
          items={[
            {
              key: "bookmarks",
              label: (
                <span>
                  <StarOutlined /> Pustaka Tersimpan ({bookmarks.length})
                </span>
              ),
              children:
                bookmarks.length > 0 ? (
                  <>
                    {/* Filter & Sort Bar */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
                        gap: 10,
                        padding: 14,
                        borderRadius: 12,
                        background: "var(--kb-surface)",
                        border: "1px solid var(--kb-border)",
                        marginBottom: 16,
                      }}
                    >
                      <Input
                        placeholder="Cari judul, penulis, studio..."
                        allowClear
                        value={bmSearch}
                        onChange={(e) => setBmSearch(e.target.value)}
                        prefix={<SearchOutlined />}
                      />

                      <Select
                        value={bmSort}
                        onChange={(v) => setBmSort(v)}
                        suffixIcon={<SortAscendingOutlined />}
                        options={[
                          { label: "Urutkan: Update Terbaru", value: "latest_update" },
                          { label: "Urutkan: Judul (A–Z)", value: "title_asc" },
                          { label: "Urutkan: Judul (Z–A)", value: "title_desc" },
                          { label: "Urutkan: Rating Tertinggi", value: "rating_desc" },
                          { label: "Urutkan: Terpopuler", value: "views_desc" },
                          { label: "Urutkan: Chapter Terbanyak", value: "chapters_desc" },
                          { label: "Urutkan: Tahun Rilis", value: "year_desc" },
                        ]}
                      />

                      <Select
                        value={bmType}
                        onChange={setBmType}
                        options={[
                          { label: "Semua Format", value: "" },
                          { label: "Komik Saja", value: "comic" },
                          { label: "Buku Saja", value: "book" },
                        ]}
                      />

                      <Select
                        value={bmSection}
                        onChange={setBmSection}
                        options={[
                          { label: "Semua Kategori", value: "" },
                          { label: "Tab Hiburan", value: "hiburan" },
                          { label: "Tab Edukasi", value: "edukasi" },
                        ]}
                      />

                      <Select
                        value={bmGenre}
                        onChange={setBmGenre}
                        options={[
                          { label: "Semua Genre", value: "" },
                          ...availableGenres.map((g) => ({
                            label: g.name,
                            value: g.slug,
                          })),
                        ]}
                      />

                      <Select
                        value={bmStatus}
                        onChange={setBmStatus}
                        options={[
                          { label: "Semua Status", value: "" },
                          { label: "Ongoing", value: "ongoing" },
                          { label: "Tamat (Completed)", value: "completed" },
                          { label: "Hiatus", value: "hiatus" },
                        ]}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 14,
                        fontSize: 13,
                        color: "var(--kb-text-muted)",
                      }}
                    >
                      <span>
                        Menampilkan <strong style={{ color: "#fff" }}>{filteredBookmarks.length}</strong>{" "}
                        dari <strong style={{ color: "#fff" }}>{bookmarks.length}</strong> judul di pustaka
                      </span>
                      {hasBmFilter && (
                        <Button size="small" icon={<ClearOutlined />} onClick={resetBmFilters}>
                          Reset Filter
                        </Button>
                      )}
                    </div>

                    {filteredBookmarks.length > 0 ? (
                      <div className="kb-works-grid">
                        {filteredBookmarks.map((work) => (
                          <WorkCard key={work.id} work={work} />
                        ))}
                      </div>
                    ) : (
                      <Empty description="Tidak ada judul di pustaka yang cocok dengan filter." />
                    )}
                  </>
                ) : (
                  <Empty description="Belum ada komik atau buku yang disimpan di pustaka." />
                ),
            },
            {
              key: "history",
              label: (
                <span>
                  <HistoryOutlined /> Riwayat Baca ({history.length})
                </span>
              ),
              children:
                history.length > 0 ? (
                  <>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: 10,
                        padding: 14,
                        borderRadius: 12,
                        background: "var(--kb-surface)",
                        border: "1px solid var(--kb-border)",
                        marginBottom: 16,
                      }}
                    >
                      <Input
                        placeholder="Cari judul atau bab..."
                        allowClear
                        value={histSearch}
                        onChange={(e) => setHistSearch(e.target.value)}
                        prefix={<SearchOutlined />}
                      />
                      <Select
                        value={histType}
                        onChange={setHistType}
                        options={[
                          { label: "Semua Format", value: "" },
                          { label: "Komik Saja", value: "comic" },
                          { label: "Buku Saja", value: "book" },
                        ]}
                      />
                      <Select
                        value={histSort}
                        onChange={(v) => setHistSort(v)}
                        suffixIcon={<SortAscendingOutlined />}
                        options={[
                          { label: "Urutkan: Terbaru Dibaca", value: "recent" },
                          { label: "Urutkan: Terlama Dibaca", value: "oldest" },
                          { label: "Urutkan: Judul (A–Z)", value: "title_asc" },
                          { label: "Urutkan: Progress Tertinggi", value: "progress_desc" },
                        ]}
                      />
                    </div>

                    {filteredHistory.length > 0 ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {filteredHistory.map((item) => (
                          <Link
                            key={item.id}
                            to={`/read/${item.work.slug}/chapter/${item.chapter.chapter_number}`}
                            className="kb-rank-item"
                            style={{ padding: 14, gap: 14 }}
                          >
                            <img
                              src={resolveAssetUrl(item.work.cover_url)}
                              alt={item.work.title}
                              style={{
                                width: 54,
                                height: 74,
                                objectFit: "cover",
                                borderRadius: 8,
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  flexWrap: "wrap",
                                }}
                              >
                                <span style={{ fontWeight: 700, fontSize: 15, color: "#fff" }}>
                                  {item.work.title}
                                </span>
                                <Tag
                                  color={item.work.type === "comic" ? "magenta" : "cyan"}
                                  style={{ margin: 0, fontSize: 11 }}
                                >
                                  {item.work.type === "comic" ? "KOMIK" : "BUKU"}
                                </Tag>
                              </div>
                              <div
                                style={{
                                  fontSize: 13,
                                  color: "var(--kb-text-muted)",
                                  marginTop: 4,
                                }}
                              >
                                Terakhir dibaca:{" "}
                                <strong style={{ color: "var(--kb-accent)" }}>
                                  {item.work.type === "comic" ? "Chapter" : "Bab"}{" "}
                                  {item.chapter.chapter_number}
                                </strong>{" "}
                                — {item.chapter.title}
                              </div>
                              <div style={{ maxWidth: 260, marginTop: 6 }}>
                                <Progress
                                  percent={Math.round(item.progress_percent ?? 0)}
                                  size="small"
                                  strokeColor="var(--kb-accent)"
                                />
                              </div>
                            </div>
                            <Tag>{formatRelativeTime(item.read_at)}</Tag>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <Empty description="Tidak ada riwayat baca yang cocok." />
                    )}
                  </>
                ) : (
                  <Empty description="Belum ada riwayat baca." />
                ),
            },
          ]}
        />
      )}
    </div>
  );
};
