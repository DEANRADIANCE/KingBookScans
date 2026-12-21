import React, { useState } from "react";
import { Button, Modal, Tag, Tooltip } from "antd";
import {
  BookOutlined,
  CheckCircleOutlined,
  SwapRightOutlined,
} from "@ant-design/icons";

export const EdukasiPerceptionModal: React.FC = () => {
  const [open, setOpen] = useState(false);

  const sections = [
    {
      group: "1. Bagian Awal (Preliminaries)",
      badge: "Pembuka",
      color: "#06b6d4",
      items: [
        {
          title: "Halaman Sampul (Cover)",
          desc: "Memuat judul utama buku, subjudul, nama penulis/ilustrator, serta identitas penerbit/KingBook Scans.",
        },
        {
          title: "Halaman Judul & Hak Cipta",
          desc: "Informasi edisi, tahun terbit, bahasa, dan catatan hak cipta karya.",
        },
        {
          title: "Kata Pengantar / Prakata",
          desc: "Sambutan penulis mengenai tujuan penulisan, manfaat buku, dan ucapan terima kasih.",
        },
        {
          title: "Daftar Isi",
          desc: "Pemetaan struktur bab dan sub-bab agar pembaca mudah menavigasi materi.",
        },
      ],
    },
    {
      group: "2. Bagian Isi (Konten Utama — Per Bab)",
      badge: "Inti Materi",
      color: "#10b981",
      items: [
        {
          title: "Bab I — Pendahuluan",
          desc: "Latar belakang topik, tujuan pembelajaran, serta batasan ruang lingkup pembahasan.",
        },
        {
          title: "Bab II, III, dst. — Pembahasan Materi",
          desc: "Penyampaian konsep inti secara bertahap per bab, dilengkapi sub-bab, contoh, dan studi kasus.",
        },
        {
          title: "Rangkuman & Evaluasi Bab",
          desc: "Ringkasan poin penting dan latihan/refleksi di setiap akhir bab.",
        },
      ],
    },
    {
      group: "3. Bagian Akhir (Postliminaries)",
      badge: "Penutup",
      color: "#8b5cf6",
      items: [
        {
          title: "Penutup / Kesimpulan",
          desc: "Benang merah dan simpulan menyeluruh dari seluruh bab yang telah dibahas.",
        },
        {
          title: "Daftar Pustaka",
          desc: "Daftar sumber referensi buku, jurnal, atau materi rujukan yang valid.",
        },
        {
          title: "Glosarium & Lampiran (Opsional)",
          desc: "Daftar istilah teknis beserta artinya serta data pendukung tambahan.",
        },
      ],
    },
  ];

  const mappings = [
    { from: "Cover / Thumbnail", to: "Halaman Sampul (Cover)" },
    { from: "Prolog / Intro", to: "Kata Pengantar & Pendahuluan" },
    { from: "Chapter 1, 2, 3...", to: "Bab I, Bab II, Bab III..." },
    { from: "Epilog / Ending", to: "Penutup & Kesimpulan" },
    { from: "Author Notes / Extra", to: "Daftar Pustaka & Glosarium" },
  ];

  return (
    <>
      <Tooltip title="Penyamaan Persepsi: Standar Buku Indonesia" placement="left">
        <button
          type="button"
          aria-label="Penyamaan Persepsi Standar Buku Indonesia"
          onClick={() => setOpen(true)}
          style={{
            position: "fixed",
            right: 24,
            bottom: 24,
            zIndex: 95,
            width: 52,
            height: 52,
            borderRadius: "50%",
            border: "2px solid rgba(255, 255, 255, 0.2)",
            background: "#dc2626",
            color: "#ffffff",
            fontSize: 20,
            fontWeight: 900,
            letterSpacing: "0.5px",
            cursor: "pointer",
            display: "grid",
            placeItems: "center",
            boxShadow: "0 8px 24px rgba(220, 38, 38, 0.45)",
            transition: "transform 0.18s ease, box-shadow 0.18s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "scale(1.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          !?
        </button>
      </Tooltip>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={
          <Button
            type="primary"
            onClick={() => setOpen(false)}
            style={{
              background: "#10b981",
              borderColor: "#10b981",
              fontWeight: 700,
            }}
          >
            Saya Mengerti
          </Button>
        }
        width={760}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <BookOutlined style={{ color: "#10b981", fontSize: 20 }} />
            <span>Penyamaan Persepsi — Standar Daftar Isi Buku Indonesia</span>
          </div>
        }
      >
        <p style={{ color: "#cbd5e1", fontSize: 14, lineHeight: 1.65, marginTop: 4 }}>
          Istilah <strong>Chapter</strong> umumnya dipakai pada komik, novel, dan
          buku terjemahan barat. Pada <strong>Tab Edukasi KingBook Scans</strong>,
          struktur buku disamakan dengan standar penulisan buku Indonesia yang
          terbagi menjadi <strong>Bagian Awal</strong>,{" "}
          <strong>Bagian Isi (Per Bab)</strong>, dan <strong>Bagian Akhir</strong>:
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
          {sections.map((sec) => (
            <div
              key={sec.group}
              style={{
                background: "#181b26",
                border: "1px solid #262b3d",
                borderRadius: 12,
                padding: 14,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <strong style={{ fontSize: 15, color: "#f8fafc" }}>{sec.group}</strong>
                <Tag color={sec.color} style={{ margin: 0, fontWeight: 700 }}>
                  {sec.badge}
                </Tag>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {sec.items.map((item) => (
                  <div
                    key={item.title}
                    style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
                  >
                    <CheckCircleOutlined
                      style={{ color: sec.color, marginTop: 4, flexShrink: 0 }}
                    />
                    <div style={{ fontSize: 13, lineHeight: 1.5 }}>
                      <strong style={{ color: "#f1f5f9" }}>{item.title}:</strong>{" "}
                      <span style={{ color: "#94a3b8" }}>{item.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 16,
            background: "rgba(16, 185, 129, 0.08)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: 12,
            padding: 14,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 13, color: "#34d399", marginBottom: 8 }}>
            Padanan Istilah (Komik/Barat ↔ Standar Buku Indonesia)
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {mappings.map((m) => (
              <div
                key={m.from}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 13,
                  color: "#e2e8f0",
                }}
              >
                <span style={{ color: "#94a3b8", minWidth: 155 }}>{m.from}</span>
                <SwapRightOutlined style={{ color: "#10b981" }} />
                <strong style={{ color: "#fff" }}>{m.to}</strong>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
};
