import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Empty, Input, Select, Skeleton, Tabs, Tag, message } from "antd";
import {
  BookOutlined,
  EyeOutlined,
  FolderOpenOutlined,
  HighlightOutlined,
  SearchOutlined,
  StarFilled,
  TagsOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { formatViews, kingbookApi, resolveAssetUrl } from "../services/api";
import type { Genre, Work } from "../types/kingbook";

interface CreatorGroup {
  name: string;
  works: Work[];
  totalViews: number;
  avgRating: number;
  comicCount: number;
  bookCount: number;
  genres: string[];
}

type CreatorSort = "works_desc" | "views_desc" | "rating_desc" | "name_asc";

function buildCreatorGroups(
  works: Work[],
  field: "author" | "artist"
): CreatorGroup[] {
  const map = new Map<string, Work[]>();

  works.forEach((work) => {
    const raw = field === "author" ? work.author : work.artist;
    const name = raw?.trim();
    if (!name) return;
    const list = map.get(name) ?? [];
    list.push(work);
    map.set(name, list);
  });

  return Array.from(map.entries()).map(([name, groupWorks]) => {
    const totalViews = groupWorks.reduce((sum, w) => sum + w.views_count, 0);
    const avgRating =
      groupWorks.reduce((sum, w) => sum + w.rating, 0) / groupWorks.length;
    const comicCount = groupWorks.filter((w) => w.type === "comic").length;
    const bookCount = groupWorks.filter((w) => w.type === "book").length;
    const genreSet = new Set<string>();
    groupWorks.forEach((w) => w.genres.forEach((g) => genreSet.add(g.name)));

    return {
      name,
      works: groupWorks,
      totalViews,
      avgRating,
      comicCount,
      bookCount,
      genres: Array.from(genreSet),
    };
  });
}

function sortCreators(groups: CreatorGroup[], sortBy: CreatorSort): CreatorGroup[] {
  const list = [...groups];
  switch (sortBy) {
    case "views_desc":
      return list.sort((a, b) => b.totalViews - a.totalViews);
    case "rating_desc":
      return list.sort((a, b) => b.avgRating - a.avgRating);
    case "name_asc":
      return list.sort((a, b) => a.name.localeCompare(b.name, "id"));
    case "works_desc":
    default:
      return list.sort(
        (a, b) => b.works.length - a.works.length || b.totalViews - a.totalViews
      );
  }
}

export const CategoriesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "genre";

  const [genres, setGenres] = useState<Genre[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);

  const [genreSectionFilter, setGenreSectionFilter] = useState<string>("");
  const [genreSearch, setGenreSearch] = useState("");
  const [creatorSearch, setCreatorSearch] = useState("");
  const [creatorSort, setCreatorSort] = useState<CreatorSort>("works_desc");

  useEffect(() => {
    let active = true;
    setLoading(true);

    const loadAll = async () => {
      try {
        const [genresRes, firstPage] = await Promise.all([
          kingbookApi.getGenres(),
          kingbookApi.getWorks({ per_page: 100, page: 1 }),
        ]);

        let allWorks = [...firstPage.data];
        if (firstPage.last_page > 1) {
          const restPages = await Promise.all(
            Array.from({ length: firstPage.last_page - 1 }, (_, i) =>
              kingbookApi.getWorks({ per_page: 100, page: i + 2 })
            )
          );
          restPages.forEach((p) => {
            allWorks = allWorks.concat(p.data);
          });
        }

        if (!active) return;
        setGenres(genresRes);
        setWorks(allWorks);
      } catch {
        if (active) message.error("Gagal memuat data kategori.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const genreWorkCount = useMemo(() => {
    const counts = new Map<string, number>();
    works.forEach((w) => {
      w.genres.forEach((g) => {
        counts.set(g.slug, (counts.get(g.slug) ?? 0) + 1);
      });
    });
    return counts;
  }, [works]);

  const filteredGenres = useMemo(() => {
    const q = genreSearch.trim().toLowerCase();
    return genres.filter((g) => {
      if (genreSectionFilter && g.section !== genreSectionFilter && g.section !== "all") {
        return false;
      }
      if (q && !g.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [genres, genreSectionFilter, genreSearch]);

  const authorGroups = useMemo(() => {
    const groups = buildCreatorGroups(works, "author");
    const q = creatorSearch.trim().toLowerCase();
    const filtered = q
      ? groups.filter(
          (g) =>
            g.name.toLowerCase().includes(q) ||
            g.works.some((w) => w.title.toLowerCase().includes(q))
        )
      : groups;
    return sortCreators(filtered, creatorSort);
  }, [works, creatorSearch, creatorSort]);

  const studioGroups = useMemo(() => {
    const groups = buildCreatorGroups(works, "artist");
    const q = creatorSearch.trim().toLowerCase();
    const filtered = q
      ? groups.filter(
          (g) =>
            g.name.toLowerCase().includes(q) ||
            g.works.some((w) => w.title.toLowerCase().includes(q))
        )
      : groups;
    return sortCreators(filtered, creatorSort);
  }, [works, creatorSearch, creatorSort]);

  const handleTabChange = (key: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", key);
    setSearchParams(next);
  };

  const renderCreatorGrid = (
    groups: CreatorGroup[],
    roleLabel: "Author" | "Studio / Ilustrator",
    filterKey: "author" | "studio"
  ) => {
    if (groups.length === 0) {
      return (
        <div
          style={{
            padding: 48,
            borderRadius: 14,
            background: "var(--kb-surface)",
            border: "1px solid var(--kb-border)",
          }}
        >
          <Empty description={`Belum ada data ${roleLabel.toLowerCase()} yang cocok.`} />
        </div>
      );
    }

    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
          gap: 16,
        }}
      >
        {groups.map((group) => (
          <div
            key={group.name}
            style={{
              background: "var(--kb-surface)",
              border: "1px solid var(--kb-border)",
              borderRadius: 14,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 10,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 800,
                    color: "#fff",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={group.name}
                >
                  {group.name}
                </div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                    fontSize: 12,
                    color: "var(--kb-text-muted)",
                    marginTop: 4,
                  }}
                >
                  <span>
                    <BookOutlined /> {group.works.length} Karya
                  </span>
                  <span>
                    <EyeOutlined /> {formatViews(group.totalViews)}
                  </span>
                  <span style={{ color: "#fbbf24" }}>
                    <StarFilled /> {group.avgRating.toFixed(1)}
                  </span>
                </div>
              </div>

              <Link
                to={`/explore?${filterKey}=${encodeURIComponent(group.name)}&q=${encodeURIComponent(
                  group.name
                )}`}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--kb-accent)",
                  whiteSpace: "nowrap",
                }}
              >
                Lihat Semua →
              </Link>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {group.comicCount > 0 && (
                <Tag color="magenta" style={{ margin: 0 }}>
                  {group.comicCount} Komik
                </Tag>
              )}
              {group.bookCount > 0 && (
                <Tag color="cyan" style={{ margin: 0 }}>
                  {group.bookCount} Buku
                </Tag>
              )}
              {group.genres.slice(0, 3).map((genreName) => (
                <Tag
                  key={genreName}
                  style={{
                    margin: 0,
                    background: "var(--kb-surface-2)",
                    borderColor: "var(--kb-border)",
                    color: "#cbd5e1",
                  }}
                >
                  {genreName}
                </Tag>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: "auto" }}>
              {group.works.slice(0, 3).map((work) => (
                <Link
                  key={work.id}
                  to={`/read/${work.slug}`}
                  className="kb-rank-item"
                  style={{ padding: 8 }}
                >
                  <img
                    src={resolveAssetUrl(work.cover_url)}
                    alt={work.title}
                    style={{
                      width: 36,
                      height: 48,
                      objectFit: "cover",
                      borderRadius: 6,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#f8fafc",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {work.title}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--kb-text-muted)" }}>
                      {work.type === "comic" ? "Komik" : "Buku"} •{" "}
                      {work.chapters_count ?? 0} {work.type === "comic" ? "Ch" : "Bab"}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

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
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>
            Kategori & <span style={{ color: "var(--kb-accent)" }}>Direktori</span>
          </h1>
          <p style={{ color: "var(--kb-text-muted)", marginTop: 6, marginBottom: 0, fontSize: 14 }}>
            Jelajahi katalog komik dan buku berdasarkan Genre, Author (Penulis), serta Studio / Ilustrator.
          </p>
        </div>

        {!loading && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <Tag color="magenta" style={{ padding: "4px 10px", fontSize: 13 }}>
              {genres.length} Genre
            </Tag>
            <Tag color="purple" style={{ padding: "4px 10px", fontSize: 13 }}>
              {authorGroups.length} Author
            </Tag>
            <Tag color="cyan" style={{ padding: "4px 10px", fontSize: 13 }}>
              {studioGroups.length} Studio / Ilustrator
            </Tag>
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : (
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          items={[
            {
              key: "genre",
              label: (
                <span>
                  <TagsOutlined /> Genre ({genres.length})
                </span>
              ),
              children: (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: 12,
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--kb-surface)",
                      border: "1px solid var(--kb-border)",
                      marginBottom: 20,
                    }}
                  >
                    <Input
                      placeholder="Cari nama genre..."
                      allowClear
                      value={genreSearch}
                      onChange={(e) => setGenreSearch(e.target.value)}
                      prefix={<SearchOutlined />}
                    />
                    <Select
                      value={genreSectionFilter}
                      onChange={setGenreSectionFilter}
                      options={[
                        { label: "Semua Tab (Hiburan & Edukasi)", value: "" },
                        { label: "Tab Hiburan", value: "hiburan" },
                        { label: "Tab Edukasi", value: "edukasi" },
                      ]}
                    />
                  </div>

                  {filteredGenres.length === 0 ? (
                    <Empty description="Genre tidak ditemukan." />
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 200px), 1fr))",
                        gap: 12,
                      }}
                    >
                      {filteredGenres.map((g) => {
                        const count = genreWorkCount.get(g.slug) ?? 0;
                        const sectionQuery =
                          g.section === "hiburan" || g.section === "edukasi"
                            ? `&section=${g.section}`
                            : "";
                        return (
                          <Link
                            key={g.id}
                            to={`/explore?genre=${g.slug}${sectionQuery}`}
                            style={{
                              background: "var(--kb-surface)",
                              border: "1px solid var(--kb-border)",
                              borderRadius: 12,
                              padding: 16,
                              display: "flex",
                              flexDirection: "column",
                              gap: 8,
                              transition: "border-color 0.2s ease",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                              }}
                            >
                              <span style={{ fontWeight: 700, fontSize: 15, color: "#fff" }}>
                                {g.name}
                              </span>
                              <FolderOpenOutlined style={{ color: "var(--kb-accent)" }} />
                            </div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <Tag
                                color={
                                  g.section === "edukasi"
                                    ? "green"
                                    : g.section === "hiburan"
                                    ? "magenta"
                                    : "blue"
                                }
                                style={{ margin: 0 }}
                              >
                                {g.section === "all"
                                  ? "Semua Tab"
                                  : g.section === "edukasi"
                                  ? "Edukasi"
                                  : "Hiburan"}
                              </Tag>
                              <span style={{ fontSize: 12, color: "var(--kb-text-muted)" }}>
                                {count} Judul
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </>
              ),
            },
            {
              key: "author",
              label: (
                <span>
                  <UserOutlined /> Author / Penulis ({authorGroups.length})
                </span>
              ),
              children: (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: 12,
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--kb-surface)",
                      border: "1px solid var(--kb-border)",
                      marginBottom: 20,
                    }}
                  >
                    <Input
                      placeholder="Cari nama author atau judul karya..."
                      allowClear
                      value={creatorSearch}
                      onChange={(e) => setCreatorSearch(e.target.value)}
                      prefix={<SearchOutlined />}
                    />
                    <Select
                      value={creatorSort}
                      onChange={(v) => setCreatorSort(v)}
                      options={[
                        { label: "Urutkan: Karya Terbanyak", value: "works_desc" },
                        { label: "Urutkan: Pembaca Terbanyak", value: "views_desc" },
                        { label: "Urutkan: Rating Tertinggi", value: "rating_desc" },
                        { label: "Urutkan: Nama (A–Z)", value: "name_asc" },
                      ]}
                    />
                  </div>
                  {renderCreatorGrid(authorGroups, "Author", "author")}
                </>
              ),
            },
            {
              key: "studio",
              label: (
                <span>
                  <HighlightOutlined /> Studio / Ilustrator ({studioGroups.length})
                </span>
              ),
              children: (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: 12,
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--kb-surface)",
                      border: "1px solid var(--kb-border)",
                      marginBottom: 20,
                    }}
                  >
                    <Input
                      placeholder="Cari nama studio, ilustrator, atau judul..."
                      allowClear
                      value={creatorSearch}
                      onChange={(e) => setCreatorSearch(e.target.value)}
                      prefix={<SearchOutlined />}
                    />
                    <Select
                      value={creatorSort}
                      onChange={(v) => setCreatorSort(v)}
                      options={[
                        { label: "Urutkan: Karya Terbanyak", value: "works_desc" },
                        { label: "Urutkan: Pembaca Terbanyak", value: "views_desc" },
                        { label: "Urutkan: Rating Tertinggi", value: "rating_desc" },
                        { label: "Urutkan: Nama (A–Z)", value: "name_asc" },
                      ]}
                    />
                  </div>
                  {renderCreatorGrid(studioGroups, "Studio / Ilustrator", "studio")}
                </>
              ),
            },
          ]}
        />
      )}
    </div>
  );
};
