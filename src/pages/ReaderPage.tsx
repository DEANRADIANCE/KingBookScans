import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, Select, Skeleton, Tooltip, message } from "antd";
import {
  ArrowLeftOutlined,
  ColumnHeightOutlined,
  DownloadOutlined,
  LeftOutlined,
  RightOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { kingbookApi, resolveAssetUrl } from "../services/api";
import type { ReaderResponse } from "../types/kingbook";

type BookTheme = "dark" | "sepia" | "paper";

export const ReaderPage: React.FC = () => {
  const { slug, chapterNumber } = useParams<{
    slug: string;
    chapterNumber: string;
  }>();
  const navigate = useNavigate();

  const [data, setData] = useState<ReaderResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Comic settings
  const [comicMode, setComicMode] = useState<"scroll" | "page">("scroll");
  const [currentPage, setCurrentPage] = useState(0);
  const [comicWidth, setComicWidth] = useState<number>(820);

  // Book settings
  const [fontSize, setFontSize] = useState<number>(18);
  const [bookTheme, setBookTheme] = useState<BookTheme>("dark");

  useEffect(() => {
    if (!slug || !chapterNumber) return;
    let active = true;
    setLoading(true);
    setCurrentPage(0);
    window.scrollTo({ top: 0, behavior: "smooth" });

    kingbookApi
      .getChapter(slug, chapterNumber)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) message.error("Gagal memuat chapter.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, chapterNumber]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!data) return;
      if (e.key === "ArrowLeft" && data.prev_chapter) {
        navigate(`/read/${data.work.slug}/chapter/${data.prev_chapter.chapter_number}`);
      } else if (e.key === "ArrowRight" && data.next_chapter) {
        navigate(`/read/${data.work.slug}/chapter/${data.next_chapter.chapter_number}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [data, navigate]);

  if (loading) {
    return (
      <div className="kb-container" style={{ paddingTop: 32, maxWidth: 860 }}>
        <Skeleton active paragraph={{ rows: 14 }} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="kb-container" style={{ paddingTop: 48, textAlign: "center" }}>
        <h2>Chapter tidak ditemukan</h2>
        <Link to="/">
          <Button type="primary">Kembali ke Beranda</Button>
        </Link>
      </div>
    );
  }

  const { work, chapter, prev_chapter, next_chapter, chapters } = data;
  const pages = chapter.pages ?? [];

  const themeStyles: Record<BookTheme, { bg: string; color: string; border: string }> = {
    dark: { bg: "#13151d", color: "#e2e8f0", border: "#252938" },
    sepia: { bg: "#f4ecd8", color: "#3d2f1e", border: "#dfd1b4" },
    paper: { bg: "#ffffff", color: "#1e293b", border: "#e2e8f0" },
  };

  return (
    <div className={work.section === "edukasi" ? "theme-edukasi" : ""}>
      {/* Sticky Reader Toolbar */}
      <div
        style={{
          position: "sticky",
          top: 68,
          zIndex: 90,
          background: "rgba(15, 17, 25, 0.94)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid var(--kb-border)",
          padding: "10px 0",
        }}
      >
        <div
          className="kb-container"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Link to={`/read/${work.slug}`}>
              <Button icon={<ArrowLeftOutlined />}>Detail</Button>
            </Link>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>
                {work.title}
              </div>
              <div style={{ fontSize: 12, color: "var(--kb-text-muted)" }}>
                {work.type === "comic" ? "Chapter" : "Bab"} {chapter.chapter_number} —{" "}
                {chapter.title}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            {chapter.pdf_url ? (
              <a
                href={resolveAssetUrl(chapter.pdf_url)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button icon={<DownloadOutlined />}>Buka / Download PDF</Button>
              </a>
            ) : work.type === "comic" ? (
              <>
                <Tooltip title={comicMode === "scroll" ? "Ganti ke Mode Per Halaman" : "Ganti ke Scroll Vertikal"}>
                  <Button
                    icon={comicMode === "scroll" ? <ColumnHeightOutlined /> : <SwapOutlined />}
                    onClick={() =>
                      setComicMode((m) => (m === "scroll" ? "page" : "scroll"))
                    }
                  >
                    {comicMode === "scroll" ? "Webtoon Scroll" : "Per Halaman"}
                  </Button>
                </Tooltip>
                <Select
                  value={comicWidth}
                  onChange={setComicWidth}
                  style={{ width: 115 }}
                  options={[
                    { label: "Lebar 680px", value: 680 },
                    { label: "Lebar 820px", value: 820 },
                    { label: "Lebar 980px", value: 980 },
                  ]}
                />
              </>
            ) : (
              <>
                <Button onClick={() => setFontSize((s) => Math.max(14, s - 2))}>A-</Button>
                <Button onClick={() => setFontSize((s) => Math.min(26, s + 2))}>A+</Button>
                <Select
                  value={bookTheme}
                  onChange={setBookTheme}
                  style={{ width: 110 }}
                  options={[
                    { label: "Dark", value: "dark" },
                    { label: "Sepia", value: "sepia" },
                    { label: "Terang", value: "paper" },
                  ]}
                />
              </>
            )}

            <Select
              value={chapter.chapter_number}
              style={{ width: 155 }}
              onChange={(num) => navigate(`/read/${work.slug}/chapter/${num}`)}
              options={chapters.map((c) => ({
                label: `${work.type === "comic" ? "Ch." : "Bab"} ${c.chapter_number}`,
                value: c.chapter_number,
              }))}
            />

            <Button
              disabled={!prev_chapter}
              icon={<LeftOutlined />}
              onClick={() =>
                prev_chapter &&
                navigate(`/read/${work.slug}/chapter/${prev_chapter.chapter_number}`)
              }
            >
              Prev
            </Button>
            <Button
              type="primary"
              disabled={!next_chapter}
              onClick={() =>
                next_chapter &&
                navigate(`/read/${work.slug}/chapter/${next_chapter.chapter_number}`)
              }
              style={{
                background: "var(--kb-accent)",
                borderColor: "var(--kb-accent)",
              }}
            >
              Next <RightOutlined />
            </Button>
          </div>
        </div>
      </div>

      {/* Reader Canvas */}
      <div className="kb-container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        {chapter.pdf_url ? (
          <div
            style={{
              maxWidth: 960,
              margin: "0 auto",
              background: "var(--kb-surface)",
              border: "1px solid var(--kb-border)",
              borderRadius: 14,
              overflow: "hidden",
            }}
          >
            <iframe
              src={resolveAssetUrl(chapter.pdf_url)}
              title={`${work.title} - ${chapter.title}`}
              style={{
                width: "100%",
                height: "82vh",
                border: "none",
                display: "block",
              }}
            />
          </div>
        ) : work.type === "comic" ? (
          comicMode === "scroll" ? (
            <div
              style={{
                maxWidth: comicWidth,
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              {pages.map((url, idx) => (
                <img
                  key={idx}
                  src={resolveAssetUrl(url)}
                  alt={`Halaman ${idx + 1}`}
                  style={{ width: "100%", height: "auto", display: "block", borderRadius: 4 }}
                  loading="lazy"
                />
              ))}
            </div>
          ) : (
            <div style={{ maxWidth: comicWidth, margin: "0 auto", textAlign: "center" }}>
              {pages[currentPage] && (
                <img
                  src={resolveAssetUrl(pages[currentPage])}
                  alt={`Halaman ${currentPage + 1}`}
                  style={{ width: "100%", height: "auto", borderRadius: 8 }}
                />
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 16,
                  marginTop: 16,
                }}
              >
                <Button
                  disabled={currentPage === 0}
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                >
                  Halaman Sebelumnya
                </Button>
                <span>
                  {currentPage + 1} / {pages.length}
                </span>
                <Button
                  disabled={currentPage >= pages.length - 1}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(pages.length - 1, p + 1))
                  }
                >
                  Halaman Berikutnya
                </Button>
              </div>
            </div>
          )
        ) : (
          <article
            className="kb-book-prose"
            style={{
              maxWidth: 780,
              margin: "0 auto",
              padding: "36px clamp(20px, 4vw, 48px)",
              borderRadius: 16,
              background: themeStyles[bookTheme].bg,
              color: themeStyles[bookTheme].color,
              border: `1px solid ${themeStyles[bookTheme].border}`,
              fontSize,
            }}
          >
            {(chapter.content ?? "").split("\n\n").map((block, idx) => {
              if (block.startsWith("### ")) {
                return <h3 key={idx}>{block.replace("### ", "")}</h3>;
              }
              if (block.startsWith("#### ")) {
                return <h4 key={idx}>{block.replace("#### ", "")}</h4>;
              }
              if (block.startsWith("> ")) {
                return <blockquote key={idx}>{block.replace("> ", "")}</blockquote>;
              }
              if (block.startsWith("- ")) {
                return (
                  <ul key={idx} style={{ paddingLeft: 22 }}>
                    {block.split("\n").map((li, j) => (
                      <li key={j} style={{ marginBottom: 6 }}>
                        {li.replace(/^- /, "")}
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={idx} style={{ marginBottom: 18 }}>
                  {block}
                </p>
              );
            })}
          </article>
        )}

        {/* Bottom Chapter Navigation */}
        <div
          style={{
            maxWidth: 780,
            margin: "32px auto 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Button
            size="large"
            disabled={!prev_chapter}
            icon={<LeftOutlined />}
            onClick={() =>
              prev_chapter &&
              navigate(`/read/${work.slug}/chapter/${prev_chapter.chapter_number}`)
            }
          >
            {prev_chapter
              ? `${work.type === "comic" ? "Ch." : "Bab"} ${prev_chapter.chapter_number}`
              : "Awal"}
          </Button>

          <Link to={`/read/${work.slug}`}>
            <Button size="large">Daftar {work.type === "comic" ? "Chapter" : "Bab"}</Button>
          </Link>

          <Button
            type="primary"
            size="large"
            disabled={!next_chapter}
            onClick={() =>
              next_chapter &&
              navigate(`/read/${work.slug}/chapter/${next_chapter.chapter_number}`)
            }
            style={{
              background: "var(--kb-accent)",
              borderColor: "var(--kb-accent)",
            }}
          >
            {next_chapter
              ? `${work.type === "comic" ? "Ch." : "Bab"} ${next_chapter.chapter_number}`
              : "Tamat"}{" "}
            <RightOutlined />
          </Button>
        </div>
      </div>
    </div>
  );
};
