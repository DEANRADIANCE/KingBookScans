import React from "react";
import { Link } from "react-router";

export const Footer: React.FC = () => {
  return (
    <footer
      style={{
        borderTop: "1px solid var(--kb-border)",
        marginTop: 56,
        padding: "32px 0",
        background: "#090a0e",
      }}
    >
      <div
        className="kb-container"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: 16 }}>
            KingBook <span style={{ color: "var(--kb-accent)" }}>Scans</span>
          </div>
          <div style={{ color: "var(--kb-text-muted)", fontSize: 13, marginTop: 4 }}>
            Platform baca komik & buku digital — Hiburan & Edukasi dalam satu atap.
          </div>
        </div>
        <div style={{ display: "flex", gap: 20, fontSize: 13, color: "var(--kb-text-muted)" }}>
          <Link to="/?section=hiburan">Tab Hiburan</Link>
          <Link to="/?section=edukasi">Tab Edukasi</Link>
          <Link to="/explore">Jelajah Katalog</Link>
          <Link to="/categories">Kategori & Direktori</Link>
          <Link to="/library">Pustaka & Riwayat</Link>
        </div>
      </div>
    </footer>
  );
};
