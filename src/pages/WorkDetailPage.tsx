import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Button, Input, Skeleton, Tag, message } from "antd";
import {
  BookOutlined,
  CheckOutlined,
  EyeOutlined,
  HeartFilled,
  HeartOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
  StarFilled,
} from "@ant-design/icons";
import {
  formatRelativeTime,
  formatViews,
  kingbookApi,
  resolveAssetUrl,
} from "../services/api";
import { getReadChapters } from "../services/localReading";
import type { WorkDetailResponse } from "../types/kingbook";
import { WorkInteractionsPanel } from "../components/WorkInteractionsPanel";

export const WorkDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [detail, setDetail] = useState<WorkDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [chapterFilter, setChapterFilter] = useState("");
  const [sortDesc, setSortDesc] = useState(true);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    kingbookApi
      .getWorkDetail(slug)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => {
        if (active) message.error("Judul tidak ditemukan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleToggleBookmark = async () => {
    if (!detail) return;
    setBookmarkLoading(true);
    try {
      const res = await kingbookApi.toggleBookmark(detail.work.id);
      setDetail({ ...detail, is_bookmarked: res.bookmarked });
      message.success(
        res.bookmarked ? "Ditambahkan ke Koleksi" : "Dihapus dari Koleksi"
      );
    } catch {
      message.error("Gagal memperbarui koleksi.");
    } finally {
      setBookmarkLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="kb-container" style={{ paddingTop: 32 }}>
        <Skeleton active paragraph={{ rows: 10 }} />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="kb-container" style={{ paddingTop: 48, textAlign: "center" }}>
        <h2>Seri tidak ditemukan</h2>
        <Link to="/">
          <Button type="primary">Kembali ke Beranda</Button>
        </Link>
      </div>
    );
  }

  const { work, is_bookmarked, last_read_chapter } = detail;
  const chapters = work.chapters ?? [];
  const readChapterNumbers = new Set(getReadChapters(work.slug));
  const firstChapter = chapters[chapters.length - 1];
  const filteredChapters = chapters
    .filter(
      (c) =>
        String(c.chapter_number).includes(chapterFilter.trim()) ||
        c.title.toLowerCase().includes(chapterFilter.trim().toLowerCase())
    )
    .sort((a, b) =>
      sortDesc ? b.chapter_number - a.chapter_number : a.chapter_number - b.chapter_number
    );

  return (
    <div
      className={`kb-container ${
        work.section === "edukasi" ? "theme-edukasi" : ""
      }`}
      style={{ paddingTop: 28 }}
    >
      {/* Header Metadata Card */}
      <div className="kb-detail-hero-grid">
        <div className="kb-detail-cover">
          <img
            src={resolveAssetUrl(work.cover_url)}
            alt={work.title}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Tag color={work.section === "edukasi" ? "green" : "magenta"}>
              {work.section === "edukasi" ? "EDUKASI" : "HIBURAN"}
            </Tag>
            <Tag color="blue">{work.type === "comic" ? "KOMIK" : "BUKU"}</Tag>
            <Tag color={work.status === "completed" ? "gold" : "purple"}>
              {work.status.toUpperCase()}
            </Tag>
          </div>

          <h1 style={{ margin: 0, fontSize: "clamp(22px, 3vw, 30px)", fontWeight: 800 }}>
            {work.title}
          </h1>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 18,
              fontSize: 13,
              color: "var(--kb-text-muted)",
            }}
          >
            <span style={{ color: "#fbbf24", fontWeight: 700 }}>
              <StarFilled /> {work.rating.toFixed(2)}
            </span>
            <span>
              <EyeOutlined /> {formatViews(work.views_count)} Pembaca
            </span>
            <span>
              Penulis:{" "}
              <Link
                to={`/explore?author=${encodeURIComponent(work.author)}&q=${encodeURIComponent(
                  work.author
                )}`}
                style={{ color: "#f8fafc", fontWeight: 700, textDecoration: "underline" }}
              >
                {work.author}
              </Link>
            </span>
            {work.artist && (
              <span>
                Studio / Ilustrator:{" "}
                <Link
                  to={`/explore?studio=${encodeURIComponent(work.artist)}&q=${encodeURIComponent(
                    work.artist
                  )}`}
                  style={{ color: "#f8fafc", fontWeight: 700, textDecoration: "underline" }}
                >
                  {work.artist}
                </Link>
              </span>
            )}
            {work.release_year && (
              <span>
                Rilis: <strong style={{ color: "#f8fafc" }}>{work.release_year}</strong>
              </span>
            )}
            {work.language && (
              <span>
                Bahasa:{" "}
                <strong style={{ color: "#f8fafc" }}>
                  {work.language.toUpperCase()}
                </strong>
              </span>
            )}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {work.genres.map((g) => (
              <Link key={g.id} to={`/explore?section=${work.section}&genre=${g.slug}`}>
                <Tag
                  style={{
                    background: "var(--kb-surface-2)",
                    borderColor: "var(--kb-border)",
                    color: "#cbd5e1",
                  }}
                >
                  {g.name}
                </Tag>
              </Link>
            ))}
          </div>

          <p style={{ color: "#cbd5e1", fontSize: 14, lineHeight: 1.7, margin: "4px 0 8px" }}>
            {work.synopsis}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: "auto" }}>
            {last_read_chapter ? (
              <Link
                to={`/read/${work.slug}/chapter/${last_read_chapter.chapter_number}`}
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
                  Lanjut Ch. {last_read_chapter.chapter_number}
                </Button>
              </Link>
            ) : firstChapter ? (
              <Link
                to={`/read/${work.slug}/chapter/${firstChapter.chapter_number}`}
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
                  Mulai Baca {work.type === "comic" ? "Chapter" : "Bab"}{" "}
                  {firstChapter.chapter_number}
                </Button>
              </Link>
            ) : null}

            <Button
              size="large"
              loading={bookmarkLoading}
              icon={is_bookmarked ? <HeartFilled style={{ color: "#f43f5e" }} /> : <HeartOutlined />}
              onClick={handleToggleBookmark}
              style={{
                background: "var(--kb-surface-2)",
                borderColor: "var(--kb-border)",
                color: "#fff",
                fontWeight: 600,
              }}
            >
              {is_bookmarked ? "Tersimpan di Koleksi" : "Simpan ke Koleksi"}
            </Button>
          </div>
        </div>
      </div>

      {/* Chapter List */}
      <section
        style={{
          background: "var(--kb-surface)",
          border: "1px solid var(--kb-border)",
          borderRadius: 16,
          padding: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
            Daftar {work.type === "comic" ? "Chapter" : "Bab"} ({chapters.length})
          </h2>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Button
              icon={sortDesc ? <SortDescendingOutlined /> : <SortAscendingOutlined />}
              onClick={() => setSortDesc((prev) => !prev)}
            >
              {sortDesc ? "Terbaru" : "Terlama"}
            </Button>
            <Input
              placeholder="Cari nomor atau judul..."
              prefix={<SearchOutlined />}
              allowClear
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              style={{ maxWidth: 260 }}
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filteredChapters.map((ch) => {
            const isRead = readChapterNumbers.has(ch.chapter_number);
            return (
              <Link
                key={ch.id}
                to={`/read/${work.slug}/chapter/${ch.chapter_number}`}
                className="kb-chapter-pill"
                style={{
                  padding: "12px 16px",
                  fontSize: 14,
                  opacity: isRead ? 0.72 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ color: "#fff" }}>
                    {work.type === "comic"
                      ? `Chapter ${ch.chapter_number}`
                      : `Bab ${ch.chapter_number}`}
                  </strong>
                  <span style={{ color: "var(--kb-text-muted)" }}>{ch.title}</span>
                  {isRead && (
                    <Tag
                      icon={<CheckOutlined />}
                      style={{
                        margin: 0,
                        fontSize: 11,
                        background: "rgba(255,255,255,0.06)",
                        borderColor: "var(--kb-border)",
                        color: "var(--kb-text-muted)",
                      }}
                    >
                      Dibaca
                    </Tag>
                  )}
                </div>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  {formatRelativeTime(ch.published_at)}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <WorkInteractionsPanel slug={work.slug} />
    </div>
  );
};
