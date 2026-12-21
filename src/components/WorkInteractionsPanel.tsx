import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button, Input, Popconfirm, Tag, message } from "antd";
import {
  DeleteOutlined,
  HighlightOutlined,
  LikeFilled,
  LikeOutlined,
  SendOutlined,
} from "@ant-design/icons";
import { useAuth } from "../contexts/AuthContext";
import { formatRelativeTime, kingbookApi } from "../services/api";
import type { ReactionType, WorkInteractions } from "../types/kingbook";

interface Props {
  slug: string;
}

const REACTION_ITEMS: Array<{ key: ReactionType; emoji: string; label: string }> = [
  { key: "love", emoji: "❤️", label: "Suka" },
  { key: "fire", emoji: "🔥", label: "Keren" },
  { key: "mindblown", emoji: "🤯", label: "Mindblown" },
  { key: "smart", emoji: "💡", label: "Edukatif" },
];

export const WorkInteractionsPanel: React.FC<Props> = ({ slug }) => {
  const { user, canHighlight, isSuperAdmin } = useAuth();
  const [data, setData] = useState<WorkInteractions | null>(null);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadInteractions = () => {
    kingbookApi
      .getInteractions(slug)
      .then(setData)
      .catch(() => {});
  };

  useEffect(() => {
    loadInteractions();
  }, [slug, user?.id]);

  const requireLogin = () => {
    if (!user) {
      message.warning("Silakan login terlebih dahulu untuk berinteraksi.");
      return false;
    }
    return true;
  };

  const handleUpvoteWork = async () => {
    if (!requireLogin() || !data) return;
    try {
      const res = await kingbookApi.toggleUpvote(slug);
      setData({
        ...data,
        user_upvoted: res.upvoted,
        upvotes_count: res.upvotes_count,
      });
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal upvote.");
    }
  };

  const handleReaction = async (reaction: ReactionType) => {
    if (!requireLogin()) return;
    try {
      await kingbookApi.toggleReaction(slug, reaction);
      loadInteractions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal memberi reaction.");
    }
  };

  const handleSubmitComment = async () => {
    if (!requireLogin()) return;
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      await kingbookApi.addComment(slug, trimmed);
      setCommentText("");
      message.success("Komentar dikirim!");
      loadInteractions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal mengirim komentar.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCommentUpvote = async (commentId: number) => {
    if (!requireLogin()) return;
    try {
      await kingbookApi.toggleCommentUpvote(commentId);
      loadInteractions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal upvote komentar.");
    }
  };

  const handleHighlight = async (commentId: number) => {
    if (!requireLogin()) return;
    try {
      const res = await kingbookApi.toggleCommentHighlight(commentId);
      message.success(
        res.is_highlighted ? "Komentar pembaca di-highlight!" : "Highlight dihapus."
      );
      loadInteractions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal mengubah highlight.");
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      await kingbookApi.deleteComment(commentId);
      message.success("Komentar dihapus.");
      loadInteractions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal menghapus komentar.");
    }
  };

  if (!data) return null;

  return (
    <section
      style={{
        marginTop: 28,
        background: "var(--kb-surface)",
        border: "1px solid var(--kb-border)",
        borderRadius: 16,
        padding: 22,
      }}
    >
      {/* Upvote & Reactions Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          paddingBottom: 18,
          borderBottom: "1px solid var(--kb-border)",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Button
            type={data.user_upvoted ? "primary" : "default"}
            icon={data.user_upvoted ? <LikeFilled /> : <LikeOutlined />}
            onClick={handleUpvoteWork}
            style={
              data.user_upvoted
                ? {
                    background: "var(--kb-accent)",
                    borderColor: "var(--kb-accent)",
                    fontWeight: 700,
                  }
                : { fontWeight: 700 }
            }
          >
            Upvote ({data.upvotes_count})
          </Button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {REACTION_ITEMS.map((item) => {
            const active = data.user_reactions.includes(item.key);
            return (
              <Button
                key={item.key}
                onClick={() => handleReaction(item.key)}
                style={{
                  background: active ? "var(--kb-accent-soft)" : "var(--kb-surface-2)",
                  borderColor: active ? "var(--kb-accent)" : "var(--kb-border)",
                  color: "#f8fafc",
                  fontWeight: 600,
                }}
              >
                <span>{item.emoji}</span>{" "}
                <span style={{ fontSize: 12, marginLeft: 4 }}>{item.label}</span>{" "}
                <strong style={{ marginLeft: 6 }}>{data.reactions[item.key]}</strong>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Comments Header & Input */}
      <h3 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>
        Diskusi & Komentar ({data.comments.length})
      </h3>

      {user ? (
        <div style={{ display: "flex", gap: 10, marginBottom: 22 }}>
          <Input.TextArea
            rows={2}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={`Tulis komentar sebagai ${user.name}...`}
            maxLength={1500}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            loading={submitting}
            onClick={handleSubmitComment}
            style={{
              height: "auto",
              background: "var(--kb-accent)",
              borderColor: "var(--kb-accent)",
              fontWeight: 700,
            }}
          >
            Kirim
          </Button>
        </div>
      ) : (
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: "var(--kb-surface-2)",
            border: "1px solid var(--kb-border)",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span style={{ color: "var(--kb-text-muted)", fontSize: 13 }}>
            Ingin ikut komentar, upvote, atau memberi reaction?
          </span>
          <Link to="/login">
            <Button type="primary" size="small">
              Masuk Sekarang
            </Button>
          </Link>
        </div>
      )}

      {/* Comments List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {data.comments.map((comment) => {
          const roleColor =
            comment.user.role === "super_admin"
              ? "red"
              : comment.user.role === "author"
              ? "purple"
              : "cyan";

          return (
            <div
              key={comment.id}
              style={{
                padding: 14,
                borderRadius: 12,
                background: comment.is_highlighted
                  ? "rgba(245, 158, 11, 0.08)"
                  : "var(--kb-surface-2)",
                border: comment.is_highlighted
                  ? "1px solid rgba(245, 158, 11, 0.55)"
                  : "1px solid var(--kb-border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <strong style={{ color: "#fff", fontSize: 14 }}>
                    {comment.user.name}
                  </strong>
                  <Tag color={roleColor} style={{ margin: 0, fontSize: 10 }}>
                    {comment.user.role.replace("_", " ").toUpperCase()}
                  </Tag>
                  {comment.is_highlighted && (
                    <Tag color="gold" style={{ margin: 0, fontWeight: 700 }}>
                      ★ Highlight{comment.highlighted_by_name ? ` oleh ${comment.highlighted_by_name}` : ""}
                    </Tag>
                  )}
                </div>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  {formatRelativeTime(comment.created_at)}
                </span>
              </div>

              <p
                style={{
                  margin: "0 0 10px",
                  color: "#e2e8f0",
                  fontSize: 14,
                  lineHeight: 1.6,
                }}
              >
                {comment.content}
              </p>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Button
                  size="small"
                  type={comment.user_upvoted ? "primary" : "default"}
                  icon={comment.user_upvoted ? <LikeFilled /> : <LikeOutlined />}
                  onClick={() => handleCommentUpvote(comment.id)}
                >
                  {comment.upvotes_count}
                </Button>

                {canHighlight && (
                  <Button
                    size="small"
                    icon={<HighlightOutlined />}
                    onClick={() => handleHighlight(comment.id)}
                    style={
                      comment.is_highlighted
                        ? { borderColor: "#f59e0b", color: "#fbbf24" }
                        : undefined
                    }
                  >
                    {comment.is_highlighted ? "Hapus Highlight" : "Highlight Pembaca"}
                  </Button>
                )}

                {(isSuperAdmin || user?.id === comment.user.id) && (
                  <Popconfirm
                    title="Hapus komentar ini?"
                    onConfirm={() => handleDeleteComment(comment.id)}
                  >
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
