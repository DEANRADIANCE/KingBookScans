import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, Select, Skeleton, Tooltip, message } from "antd";
import {
  ArrowLeftOutlined,
  ColumnHeightOutlined,
  DownloadOutlined,
  LeftOutlined,
  RightOutlined,
  SwapOutlined,
  VerticalAlignBottomOutlined,
  VerticalAlignTopOutlined,
} from "@ant-design/icons";
import { kingbookApi, resolveAssetUrl } from "../services/api";
import {
  getReaderPreferences,
  recordLocalReading,
  saveReaderPreferences,
  type BookTheme,
} from "../services/localReading";
import type { ReaderResponse } from "../types/kingbook";

export const ReaderPage: React.FC = () => {
  const { slug, chapterNumber } = useParams<{
    slug: string;
    chapterNumber: string;
  }>();
  const navigate = useNavigate();

  const [data, setData] = useState<ReaderResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const initialPrefs = getReaderPreferences();

  // Comic settings
  const [comicMode, setComicMode] = useState<"scroll" | "page">(initialPrefs.comicMode);
  const [currentPage, setCurrentPage] = useState(0);
  const [comicWidth, setComicWidth] = useState<number>(initialPrefs.comicWidth);

  // Book settings
  const [fontSize, setFontSize] = useState<number>(initialPrefs.fontSize);
  const [bookTheme, setBookTheme] = useState<BookTheme>(initialPrefs.bookTheme);

  // Reader HUD: scroll progress & swipe-down bottom taskbar
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showTaskbar, setShowTaskbar] = useState(false);
  const touchStartYRef = useRef<number | null>(null);
  const lastScrollYRef = useRef<number>(0);

  useEffect(() => {
    saveReaderPreferences({ comicMode, comicWidth, fontSize, bookTheme });
  }, [comicMode, comicWidth, fontSize, bookTheme]);

  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0;
      setScrollProgress(pct);

      const delta = scrollTop - lastScrollYRef.current;
      if (delta > 28) {
        setShowTaskbar(false);
      } else if (delta < -28) {
        setShowTaskbar(true);
      }
      lastScrollYRef.current = scrollTop;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null || e.touches.length === 0) return;
      const dy = e.touches[0].clientY - touchStartYRef.current;
      if (dy > 28) {
        // Menarik jari ke bawah -> tampilkan taskbar
        setShowTaskbar(true);
        touchStartYRef.current = e.touches[0].clientY;
      } else if (dy < -28) {
        // Menggeser jari ke atas (lanjut baca) -> sembunyikan taskbar
        setShowTaskbar(false);
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const onTouchEnd = () => {
      touchStartYRef.current = null;
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [data, comicMode, currentPage]);

  useEffect(() => {
    if (!slug || !chapterNumber) return;
    let active = true;
    setLoading(true);
    setCurrentPage(0);
    setShowTaskbar(false);
    window.scrollTo({ top: 0, behavior: "smooth" });

    kingbookApi
      .getChapter(slug, chapterNumber)
      .then((res) => {
        if (active) {
          setData(res);
          recordLocalReading({
            slug: res.work.slug,
            title: res.work.title,
            cover_url: res.work.cover_url,
            type: res.work.type,
            section: res.work.section,
            chapter_number: res.chapter.chapter_number,
            chapter_title: res.chapter.title,
          });
        }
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

  const effectiveProgress =
    work.type === "comic" && comicMode === "page" && pages.length > 0
      ? Math.round(((currentPage + 1) / pages.length) * 100)
      : scrollProgress;

  return (
    <div className={work.section === "edukasi" ? "theme-edukasi" : ""}>
      {/* Reading Progress Bar */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          zIndex: 60,
          background: "rgba(255,255,255,0.08)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${effectiveProgress}%`,
            background: "var(--kb-accent)",
            transition: "width 120ms ease-out",
          }}
        />
      </div>
      {/* Sticky Reader Toolbar */}
      <div className="kb-reader-toolbar">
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

      {/* Hidden Swipe-Down Reader Taskbar */}
      <nav
        aria-label="Navigasi Cepat Reader"
        style={{
          position: "fixed",
          left: "50%",
          bottom: 18,
          transform: showTaskbar ? "translate(-50%, 0)" : "translate(-50%, 140%)",
          opacity: showTaskbar ? 1 : 0,
          pointerEvents: showTaskbar ? "auto" : "none",
          transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease",
          zIndex: 60,
          width: "min(440px, calc(100vw - 24px))",
          padding: "10px 14px",
          borderRadius: 16,
          background: "rgba(19, 21, 29, 0.94)",
          backdropFilter: "blur(12px)",
          border: "1px solid var(--kb-border)",
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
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
          style={{ flex: 1, height: 44 }}
        >
          Prev
        </Button>

        <Button
          size="large"
          icon={<VerticalAlignBottomOutlined />}
          onClick={() =>
            window.scrollTo({
              top: document.documentElement.scrollHeight,
              behavior: "smooth",
            })
          }
          style={{ flex: 1, height: 44 }}
        >
          Down
        </Button>

        <Button
          size="large"
          icon={<VerticalAlignTopOutlined />}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          style={{ flex: 1, height: 44 }}
        >
          Up
        </Button>

        <Button
          type="primary"
          size="large"
          disabled={!next_chapter}
          onClick={() =>
            next_chapter &&
            navigate(`/read/${work.slug}/chapter/${next_chapter.chapter_number}`)
          }
          style={{
            flex: 1,
            height: 44,
            background: "var(--kb-accent)",
            borderColor: "var(--kb-accent)",
          }}
        >
          Next <RightOutlined />
        </Button>
      </nav>
    </div>
  );
};
