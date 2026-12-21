import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, Empty, Input, Pagination, Select, Skeleton, Tag, message } from "antd";
import {
  BookOutlined,
  ClearOutlined,
  HighlightOutlined,
  SearchOutlined,
  TagsOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { kingbookApi } from "../services/api";
import type { Genre, PaginatedWorks } from "../types/kingbook";
import { WorkCard } from "../components/WorkCard";

export const ExplorePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const section = searchParams.get("section") || "";
  const type = searchParams.get("type") || "";
  const genre = searchParams.get("genre") || "";
  const status = searchParams.get("status") || "";
  const sort = searchParams.get("sort") || "latest";
  const q = searchParams.get("q") || "";
  const author = searchParams.get("author") || "";
  const studio = searchParams.get("studio") || "";
  const page = Number(searchParams.get("page") || "1");

  const [searchInput, setSearchInput] = useState(q);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [result, setResult] = useState<PaginatedWorks | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    kingbookApi
      .getGenres(section === "hiburan" || section === "edukasi" ? section : undefined)
      .then(setGenres)
      .catch(() => {});
  }, [section]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const effectiveQuery = q || author || studio;
    kingbookApi
      .getWorks({ section, type, genre, status, sort, q: effectiveQuery, page, per_page: 16 })
      .then((res) => {
        if (active) setResult(res);
      })
      .catch(() => {
        if (active) message.error("Gagal memuat katalog.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section, type, genre, status, sort, q, author, studio, page]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key === "q") {
      next.delete("author");
      next.delete("studio");
    }
    if (key !== "page") {
      next.delete("page");
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchInput("");
    setSearchParams({});
  };

  const hasActiveFilter = Boolean(section || type || genre || status || q || author || studio);

  const itemNoun = type === "comic" ? "Komik" : type === "book" ? "Buku" : "Judul";
  const startIdx = result && result.total > 0 ? (result.current_page - 1) * result.per_page + 1 : 0;
  const endIdx = result
    ? Math.min(result.current_page * result.per_page, result.total)
    : 0;

  return (
    <div
      className={`kb-container ${section === "edukasi" ? "theme-edukasi" : ""}`}
      style={{ paddingTop: 28 }}
    >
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
            Jelajah Katalog{" "}
            <span style={{ color: "var(--kb-accent)" }}>KingBook</span>
          </h1>
          <p style={{ color: "var(--kb-text-muted)", marginTop: 6, marginBottom: 0, fontSize: 14 }}>
            Temukan komik, manga, manhwa, serta buku hiburan dan edukasi favoritmu.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Link to="/categories?tab=genre">
            <Button size="small" icon={<TagsOutlined />}>
              Daftar Genre
            </Button>
          </Link>
          <Link to="/categories?tab=author">
            <Button size="small" icon={<UserOutlined />}>
              Daftar Author
            </Button>
          </Link>
          <Link to="/categories?tab=studio">
            <Button size="small" icon={<HighlightOutlined />}>
              Daftar Studio
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 12,
          padding: 16,
          borderRadius: 14,
          background: "var(--kb-surface)",
          border: "1px solid var(--kb-border)",
          marginBottom: 16,
        }}
      >
        <Input.Search
          placeholder="Cari judul / penulis..."
          allowClear
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onSearch={(val) => updateFilter("q", val.trim())}
          prefix={<SearchOutlined />}
        />

        <Select
          value={section}
          onChange={(v) => updateFilter("section", v)}
          options={[
            { label: "Semua Kategori", value: "" },
            { label: "Tab Hiburan", value: "hiburan" },
            { label: "Tab Edukasi", value: "edukasi" },
          ]}
        />

        <Select
          value={type}
          onChange={(v) => updateFilter("type", v)}
          options={[
            { label: "Komik & Buku", value: "" },
            { label: "Komik Saja", value: "comic" },
            { label: "Buku Saja", value: "book" },
          ]}
        />

        <Select
          value={genre}
          onChange={(v) => updateFilter("genre", v)}
          options={[
            { label: "Semua Genre", value: "" },
            ...genres.map((g) => ({ label: g.name, value: g.slug })),
          ]}
        />

        <Select
          value={status}
          onChange={(v) => updateFilter("status", v)}
          options={[
            { label: "Semua Status", value: "" },
            { label: "Ongoing", value: "ongoing" },
            { label: "Tamat (Completed)", value: "completed" },
            { label: "Hiatus", value: "hiatus" },
          ]}
        />

        <Select
          value={sort}
          onChange={(v) => updateFilter("sort", v)}
          options={[
            { label: "Update Terbaru", value: "latest" },
            { label: "Terpopuler", value: "popular" },
            { label: "Rating Tertinggi", value: "rating" },
          ]}
        />
      </div>

      {/* Total Count & Active Filter Summary */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 20,
          padding: "10px 14px",
          borderRadius: 10,
          background: "var(--kb-surface)",
          border: "1px solid var(--kb-border)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <Tag color="magenta" style={{ margin: 0, fontSize: 13, padding: "3px 10px" }}>
            <BookOutlined /> Total: {loading ? "..." : result?.total ?? 0} {itemNoun}
          </Tag>
          {!loading && result && result.total > 0 && (
            <span style={{ fontSize: 13, color: "var(--kb-text-muted)" }}>
              Menampilkan <strong style={{ color: "#fff" }}>{startIdx}–{endIdx}</strong> dari{" "}
              <strong style={{ color: "#fff" }}>{result.total}</strong> hasil
            </span>
          )}
          {author && (
            <Tag
              closable
              color="purple"
              onClose={() => {
                const next = new URLSearchParams(searchParams);
                next.delete("author");
                if (next.get("q") === author) next.delete("q");
                setSearchParams(next);
              }}
            >
              Author: {author}
            </Tag>
          )}
          {studio && (
            <Tag
              closable
              color="cyan"
              onClose={() => {
                const next = new URLSearchParams(searchParams);
                next.delete("studio");
                if (next.get("q") === studio) next.delete("q");
                setSearchParams(next);
              }}
            >
              Studio: {studio}
            </Tag>
          )}
        </div>

        {hasActiveFilter && (
          <Button size="small" icon={<ClearOutlined />} onClick={resetAllFilters}>
            Reset Filter
          </Button>
        )}
      </div>

      {loading ? (
        <div className="kb-works-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton.Image key={i} active style={{ width: "100%", height: 240 }} />
          ))}
        </div>
      ) : result && result.data.length > 0 ? (
        <>
          <div className="kb-works-grid">
            {result.data.map((work) => (
              <WorkCard key={work.id} work={work} />
            ))}
          </div>

          {result.last_page > 1 && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: 32 }}>
              <Pagination
                current={result.current_page}
                total={result.total}
                pageSize={result.per_page}
                onChange={(p) => updateFilter("page", String(p))}
                showSizeChanger={false}
              />
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            padding: 48,
            borderRadius: 14,
            background: "var(--kb-surface)",
            border: "1px solid var(--kb-border)",
          }}
        >
          <Empty description="Tidak ada judul yang cocok dengan filter." />
        </div>
      )}
    </div>
  );
};
