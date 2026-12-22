import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, Skeleton, Tag, message } from "antd";
import {
  BookOutlined,
  DeleteOutlined,
  EyeOutlined,
  FireOutlined,
  HistoryOutlined,
  LeftOutlined,
  ReadOutlined,
  RightOutlined,
  RocketOutlined,
  StarFilled,
} from "@ant-design/icons";
import { formatViews, kingbookApi, resolveAssetUrl } from "../services/api";
import {
  clearLocalReadingHistory,
  getLocalReadingHistory,
  type LocalReadingEntry,
} from "../services/localReading";
import type { HomeResponse, SectionType } from "../types/kingbook";
import { WorkCard } from "../components/WorkCard";
import { EdukasiPerceptionModal } from "../components/EdukasiPerceptionModal";

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSection: SectionType =
    searchParams.get("section") === "edukasi" ? "edukasi" : "hiburan";

  const [section, setSection] = useState<SectionType>(initialSection);
  const [data, setData] = useState<HomeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [continueList, setContinueList] = useState<LocalReadingEntry[]>(() =>
    getLocalReadingHistory(initialSection)
  );

  useEffect(() => {
    setContinueList(getLocalReadingHistory(section));
  }, [section]);

  useEffect(() => {
    const paramSection = searchParams.get("section");
    if (paramSection === "hiburan" || paramSection === "edukasi") {
      setSection(paramSection);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setHeroIndex(0);

    kingbookApi
      .getHome(section)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) message.error("Gagal memuat data dari server.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section]);

  const handleSwitchSection = (next: SectionType) => {
    setSection(next);
    setSearchParams({ section: next });
  };

  const featuredList = data?.featured ?? [];
  const activeHero = featuredList[heroIndex] ?? featuredList[0];

  return (
    <div className={section === "edukasi" ? "theme-edukasi" : ""}>
      <div className="kb-container" style={{ paddingTop: 24 }}>
        {/* Landing Header + Two-Tab Switcher (Hiburan & Edukasi) */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div className="kb-section-tabs" role="tablist" aria-label="Kategori Utama">
            <button
              type="button"
              role="tab"
              aria-selected={section === "hiburan"}
              className={`kb-section-tab ${
                section === "hiburan" ? "active-hiburan" : ""
              }`}
              onClick={() => handleSwitchSection("hiburan")}
            >
              <FireOutlined />
              <span>Tab Hiburan</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === "edukasi"}
              className={`kb-section-tab ${
                section === "edukasi" ? "active-edukasi" : ""
              }`}
              onClick={() => handleSwitchSection("edukasi")}
            >
              <ReadOutlined />
              <span>Tab Edukasi</span>
            </button>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 12,
            }}
          >
            {section === "edukasi" && <EdukasiPerceptionModal />}

            {data?.stats && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 16,
                  fontSize: 13,
                  color: "var(--kb-text-muted)",
                }}
              >
                <span>
                  <strong style={{ color: "#fff" }}>{data.stats.total_works}</strong> Judul
                </span>
                <span>
                  <strong style={{ color: "#fff" }}>{data.stats.total_comics}</strong> Komik
                </span>
                <span>
                  <strong style={{ color: "#fff" }}>{data.stats.total_books}</strong> Buku
                </span>
                <span>
                  <strong style={{ color: "#fff" }}>{data.stats.total_chapters}</strong> Chapter
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Hero Spotlight */}
        {loading ? (
          <Skeleton active paragraph={{ rows: 6 }} style={{ marginBottom: 32 }} />
        ) : activeHero ? (
          <section className="kb-hero" style={{ marginBottom: 32 }}>
            <div className="kb-hero-glow" />
            <div style={{ position: "relative", zIndex: 2 }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "4px 12px",
                  borderRadius: 999,
                  background: "var(--kb-accent-soft)",
                  color: "var(--kb-accent)",
                  fontSize: 12,
                  fontWeight: 700,
                  marginBottom: 14,
                }}
              >
                <RocketOutlined />
                <span>
                  {section === "hiburan"
                    ? "PILIHAN HIBURAN TERPOPULER"
                    : "REKOMENDASI EDUKASI UNGGULAN"}
                </span>
              </div>

              <h1
                style={{
                  fontSize: "clamp(24px, 3vw, 34px)",
                  fontWeight: 800,
                  margin: "0 0 10px",
                  lineHeight: 1.2,
                  color: "#fff",
                }}
              >
                {activeHero.title}
              </h1>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 14,
                  alignItems: "center",
                }}
              >
                <Tag color={activeHero.type === "comic" ? "magenta" : "cyan"}>
                  {activeHero.type === "comic" ? "KOMIK" : "BUKU"}
                </Tag>
                <span style={{ color: "#fbbf24", fontWeight: 700, fontSize: 13 }}>
                  <StarFilled /> {activeHero.rating.toFixed(1)}
                </span>
                <span style={{ color: "var(--kb-text-muted)", fontSize: 13 }}>
                  • {activeHero.author}
                </span>
                {activeHero.genres.map((g) => (
                  <Tag
                    key={g.id}
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid var(--kb-border)",
                      color: "#cbd5e1",
                    }}
                  >
                    {g.name}
                  </Tag>
                ))}
              </div>

              <p
                style={{
                  color: "#cbd5e1",
                  fontSize: 14,
                  lineHeight: 1.65,
                  maxWidth: 640,
                  margin: "0 0 22px",
                }}
              >
                {activeHero.synopsis}
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                {activeHero.latest_chapters?.[0] && (
                  <Link
                    to={`/read/${activeHero.slug}/chapter/${activeHero.latest_chapters[0].chapter_number}`}
                  >
                    <Button
                      type="primary"
                      size="large"
                      icon={<BookOutlined />}
                      style={{
                        background: "var(--kb-accent)",
                        borderColor: "var(--kb-accent)",
                        fontWeight: 700,
                      }}
                    >
                      Baca Sekarang
                    </Button>
                  </Link>
                )}
                <Link to={`/read/${activeHero.slug}`}>
                  <Button
                    size="large"
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      borderColor: "var(--kb-border)",
                      color: "#fff",
                      fontWeight: 600,
                    }}
                  >
                    Detail Seri
                  </Button>
                </Link>

                {featuredList.length > 1 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto" }}>
                    <Button
                      shape="circle"
                      icon={<LeftOutlined />}
                      onClick={() =>
                        setHeroIndex((i) => (i - 1 + featuredList.length) % featuredList.length)
                      }
                    />
                    <Button
                      shape="circle"
                      icon={<RightOutlined />}
                      onClick={() => setHeroIndex((i) => (i + 1) % featuredList.length)}
                    />
                  </div>
                )}
              </div>
            </div>

            <Link to={`/read/${activeHero.slug}`} className="kb-hero-cover">
              <img src={resolveAssetUrl(activeHero.cover_url)} alt={activeHero.title} />
            </Link>
          </section>
        ) : null}

        {/* Main Content + Popular Sidebar */}
        <div className="kb-home-layout">
          <div>
            {/* Continue Reading (Local History) */}
            {continueList.length > 0 && (
              <section style={{ marginBottom: 28 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 18,
                      fontWeight: 800,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <HistoryOutlined style={{ color: "var(--kb-accent)" }} />
                    <span>Lanjutkan Membaca</span>
                  </h2>
                  <Button
                    type="text"
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => {
                      clearLocalReadingHistory();
                      setContinueList([]);
                    }}
                    style={{ color: "var(--kb-text-muted)", fontSize: 12 }}
                  >
                    Hapus Riwayat
                  </Button>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 12,
                  }}
                >
                  {continueList.slice(0, 4).map((item) => (
                    <Link
                      key={item.slug}
                      to={`/read/${item.slug}/chapter/${item.chapter_number}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 10,
                        borderRadius: 10,
                        background: "var(--kb-surface)",
                        border: "1px solid var(--kb-border)",
                        textDecoration: "none",
                      }}
                    >
                      <img
                        src={resolveAssetUrl(item.cover_url)}
                        alt={item.title}
                        style={{
                          width: 48,
                          height: 66,
                          objectFit: "cover",
                          borderRadius: 6,
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            color: "#fff",
                            fontWeight: 700,
                            fontSize: 13,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {item.title}
                        </div>
                        <div
                          style={{
                            color: "var(--kb-accent)",
                            fontWeight: 700,
                            fontSize: 12,
                            marginTop: 4,
                          }}
                        >
                          {item.type === "comic" ? "Ch." : "Bab"} {item.chapter_number}
                        </div>
                        <div
                          style={{
                            color: "var(--kb-text-muted)",
                            fontSize: 11,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {item.chapter_title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Latest Updates */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                Update Terbaru{" "}
                <span style={{ color: "var(--kb-accent)" }}>
                  {section === "hiburan" ? "Hiburan" : "Edukasi"}
                </span>
              </h2>
              <Link
                to={`/explore?section=${section}`}
                style={{ color: "var(--kb-accent)", fontSize: 13, fontWeight: 700 }}
              >
                Lihat Semua →
              </Link>
            </div>

            {loading ? (
              <div className="kb-works-grid">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton.Image key={idx} active style={{ width: "100%", height: 240 }} />
                ))}
              </div>
            ) : (
              <div className="kb-works-grid">
                {(data?.latest_updates ?? []).map((work) => (
                  <WorkCard key={work.id} work={work} />
                ))}
              </div>
            )}

            {/* Genre Pills */}
            <section style={{ marginTop: 36 }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 14 }}>
                Jelajah Genre {section === "hiburan" ? "Hiburan" : "Edukasi"}
              </h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {(data?.genres ?? []).map((genre) => (
                  <Link
                    key={genre.id}
                    to={`/explore?section=${section}&genre=${genre.slug}`}
                    style={{
                      padding: "7px 14px",
                      borderRadius: 999,
                      background: "var(--kb-surface)",
                      border: "1px solid var(--kb-border)",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#cbd5e1",
                    }}
                  >
                    {genre.name}
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar: Populer Minggu Ini */}
          <aside
            style={{
              background: "var(--kb-surface)",
              border: "1px solid var(--kb-border)",
              borderRadius: 16,
              padding: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 16,
              }}
            >
              <FireOutlined style={{ color: "var(--kb-accent)", fontSize: 18 }} />
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                Populer Minggu Ini
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(data?.popular_weekly ?? []).map((work, index) => (
                <Link
                  key={work.id}
                  to={`/read/${work.slug}`}
                  className="kb-rank-item"
                >
                  <span className={`kb-rank-num ${index < 3 ? "top-3" : ""}`}>
                    {index + 1}
                  </span>
                  <img
                    src={resolveAssetUrl(work.cover_url)}
                    alt={work.title}
                    style={{
                      width: 44,
                      height: 60,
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
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--kb-text-muted)",
                        marginTop: 4,
                        display: "flex",
                        gap: 10,
                      }}
                    >
                      <span style={{ color: "#fbbf24" }}>
                        <StarFilled /> {work.rating.toFixed(1)}
                      </span>
                      <span>
                        <EyeOutlined /> {formatViews(work.views_count)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
