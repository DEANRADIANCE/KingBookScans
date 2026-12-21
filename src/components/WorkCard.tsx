import React from "react";
import { Link } from "react-router";
import { StarFilled } from "@ant-design/icons";
import type { Work } from "../types/kingbook";
import { formatRelativeTime, resolveAssetUrl } from "../services/api";

interface WorkCardProps {
  work: Work;
}

export const WorkCard: React.FC<WorkCardProps> = ({ work }) => {
  const latestChapters = work.latest_chapters ?? [];
  const creatorLabel =
    work.artist && work.artist !== work.author
      ? `${work.author} • ${work.artist}`
      : work.author;

  return (
    <article className="kb-card">
      <Link to={`/read/${work.slug}`} className="kb-card-thumb">
        <img
          src={resolveAssetUrl(work.cover_url)}
          alt={work.title}
          loading="lazy"
        />
        <span className="kb-badge-type">
          {work.type === "comic" ? "Komik" : "Buku"}
        </span>
        <span className="kb-badge-rating">
          <StarFilled style={{ fontSize: 10 }} />
          {work.rating.toFixed(1)}
        </span>
      </Link>

      <div className="kb-card-body">
        <Link to={`/read/${work.slug}`} className="kb-card-title" title={work.title}>
          {work.title}
        </Link>

        <div
          style={{
            fontSize: 11,
            color: "var(--kb-text-muted)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginBottom: 4,
          }}
          title={creatorLabel}
        >
          {creatorLabel}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: "auto" }}>
          {latestChapters.slice(0, 2).map((ch) => (
            <Link
              key={ch.id}
              to={`/read/${work.slug}/chapter/${ch.chapter_number}`}
              className="kb-chapter-pill"
            >
              <span style={{ fontWeight: 600 }}>
                {work.type === "comic" ? `Ch. ${ch.chapter_number}` : `Bab ${ch.chapter_number}`}
              </span>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                {formatRelativeTime(ch.published_at)}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
};
