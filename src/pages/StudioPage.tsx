import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Button,
  Card,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Skeleton,
  Tag,
  Upload,
  message,
} from "antd";
import {
  ClearOutlined,
  DeleteOutlined,
  EditOutlined,
  FilePdfOutlined,
  PlusOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { useAuth } from "../contexts/AuthContext";
import { kingbookApi, resolveAssetUrl } from "../services/api";
import type { Genre, SectionType, Work } from "../types/kingbook";

export const StudioPage: React.FC = () => {
  const { user, canUpload } = useAuth();
  const [works, setWorks] = useState<Work[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [chapterModalWork, setChapterModalWork] = useState<Work | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [workForm] = Form.useForm();
  const [chapterForm] = Form.useForm();

  // Studio list filters & sort
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterGenre, setFilterGenre] = useState("");
  const [sortBy, setSortBy] = useState<
    "default" | "title_asc" | "title_desc" | "chapters_desc" | "views_desc" | "rating_desc"
  >("default");

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = works.filter((w) => {
      if (filterSection && w.section !== filterSection) return false;
      if (filterType && w.type !== filterType) return false;
      if (filterStatus && w.status !== filterStatus) return false;
      if (filterGenre && !w.genres.some((g) => g.slug === filterGenre)) return false;
      if (q) {
        const hay = `${w.title} ${w.author} ${w.artist ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "default") return list;
    const sorted = [...list];
    switch (sortBy) {
      case "title_asc":
        sorted.sort((a, b) => a.title.localeCompare(b.title, "id"));
        break;
      case "title_desc":
        sorted.sort((a, b) => b.title.localeCompare(a.title, "id"));
        break;
      case "chapters_desc":
        sorted.sort((a, b) => (b.chapters_count ?? 0) - (a.chapters_count ?? 0));
        break;
      case "views_desc":
        sorted.sort((a, b) => b.views_count - a.views_count);
        break;
      case "rating_desc":
        sorted.sort((a, b) => b.rating - a.rating);
        break;
    }
    return sorted;
  }, [works, searchQuery, filterSection, filterType, filterStatus, filterGenre, sortBy]);

  const hasStudioFilter = Boolean(
    searchQuery || filterSection || filterType || filterStatus || filterGenre
  );
  const resetStudioFilters = () => {
    setSearchQuery("");
    setFilterSection("");
    setFilterType("");
    setFilterStatus("");
    setFilterGenre("");
  };

  const loadData = () => {
    setLoading(true);
    Promise.all([kingbookApi.getStudioWorks(), kingbookApi.getGenres()])
      .then(([worksRes, genresRes]) => {
        setWorks(worksRes.data);
        setGenres(genresRes);
      })
      .catch(() => message.error("Gagal memuat data Studio."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (canUpload) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [canUpload]);

  if (!user || !canUpload) {
    return (
      <div className="kb-container" style={{ paddingTop: 48, textAlign: "center" }}>
        <h2>Akses Ditolak</h2>
        <p style={{ color: "var(--kb-text-muted)" }}>
          Halaman Studio hanya dapat diakses oleh <strong>Author</strong> dan{" "}
          <strong>Super Admin</strong>.
        </p>
        <Link to="/login">
          <Button type="primary">Masuk sebagai Author / Admin</Button>
        </Link>
      </div>
    );
  }

  const handleCreateWork = async (values: {
    title: string;
    type: "comic" | "book";
    section: SectionType;
    synopsis: string;
    status: "ongoing" | "completed" | "hiatus";
    author?: string;
    artist?: string;
    genres?: string[];
  }) => {
    setSubmitting(true);
    try {
      await kingbookApi.createWork({
        ...values,
        genres: values.genres ?? [],
        coverFile,
      });
      message.success("Karya baru berhasil diupload!");
      workForm.resetFields();
      setCoverFile(null);
      loadData();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal upload karya.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateChapter = async (values: {
    chapter_number: number;
    title: string;
    content?: string;
  }) => {
    if (!chapterModalWork) return;
    setSubmitting(true);
    try {
      await kingbookApi.createChapter(chapterModalWork.slug, {
        ...values,
        pdfFile,
      });
      message.success("Bab / Chapter berhasil diterbitkan!");
      chapterForm.resetFields();
      setPdfFile(null);
      setChapterModalWork(null);
      loadData();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal menerbitkan bab.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteWork = async (slug: string) => {
    try {
      await kingbookApi.deleteWork(slug);
      message.success("Karya berhasil dihapus.");
      loadData();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal menghapus karya.");
    }
  };

  return (
    <div className="kb-container" style={{ paddingTop: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>
          <EditOutlined style={{ color: "var(--kb-accent)", marginRight: 10 }} />
          Studio Author & <span style={{ color: "var(--kb-accent)" }}>Upload Karya</span>
        </h1>
        <p style={{ color: "var(--kb-text-muted)", marginTop: 6, fontSize: 14 }}>
          Upload cerita komik atau buku baru ke Tab Hiburan maupun Tab Edukasi, serta
          terbitkan bab/chapter baru.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(300px, 420px) 1fr",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* Upload Work Form */}
        <Card
          title="Upload Judul Baru"
          style={{
            background: "var(--kb-surface)",
            borderColor: "var(--kb-border)",
            borderRadius: 16,
          }}
        >
          <Form
            form={workForm}
            layout="vertical"
            initialValues={{ type: "book", section: "hiburan", status: "ongoing" }}
            onFinish={handleCreateWork}
          >
            <Form.Item
              label="Judul Karya"
              name="title"
              rules={[{ required: true, message: "Judul wajib diisi" }]}
            >
              <Input placeholder="Contoh: Algoritma Kehidupan" />
            </Form.Item>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Form.Item label="Kategori Tab" name="section" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: "Tab Hiburan", value: "hiburan" },
                    { label: "Tab Edukasi", value: "edukasi" },
                  ]}
                />
              </Form.Item>

              <Form.Item label="Format" name="type" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: "Buku (Per Bab)", value: "book" },
                    { label: "Komik (Panel)", value: "comic" },
                  ]}
                />
              </Form.Item>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Form.Item label="Nama Penulis / Author" name="author">
                <Input placeholder={user.name} />
              </Form.Item>
              <Form.Item label="Ilustrator / Studio" name="artist">
                <Input placeholder="Contoh: KingBook Studio" />
              </Form.Item>
            </div>

            <Form.Item label="Status" name="status">
              <Select
                options={[
                  { label: "Ongoing", value: "ongoing" },
                  { label: "Tamat (Completed)", value: "completed" },
                  { label: "Hiatus", value: "hiatus" },
                ]}
              />
            </Form.Item>

            <Form.Item label="Genre" name="genres">
              <Select
                mode="multiple"
                placeholder="Pilih genre"
                options={genres.map((g) => ({ label: g.name, value: g.slug }))}
              />
            </Form.Item>

            <Form.Item
              label="Sinopsis"
              name="synopsis"
              rules={[
                { required: true, message: "Sinopsis wajib diisi" },
                { min: 10, message: "Minimal 10 karakter" },
              ]}
            >
              <Input.TextArea rows={4} placeholder="Tulis ringkasan cerita atau materi..." />
            </Form.Item>

            <Form.Item label="Cover Gambar (Opsional, disimpan lokal)">
              <Upload
                accept="image/*"
                maxCount={1}
                beforeUpload={(file) => {
                  setCoverFile(file);
                  return false;
                }}
                onRemove={() => setCoverFile(null)}
                fileList={
                  coverFile
                    ? [{ uid: "-1", name: coverFile.name, status: "done" }]
                    : []
                }
              >
                <Button icon={<UploadOutlined />}>Pilih Gambar Cover</Button>
              </Upload>
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              icon={<UploadOutlined />}
              loading={submitting}
              block
              size="large"
              style={{
                background: "var(--kb-accent)",
                borderColor: "var(--kb-accent)",
                fontWeight: 700,
              }}
            >
              Upload Karya
            </Button>
          </Form>
        </Card>

        {/* Works List */}
        <Card
          title={`Daftar Karya (${works.length})`}
          style={{
            background: "var(--kb-surface)",
            borderColor: "var(--kb-border)",
            borderRadius: 16,
          }}
        >
          {loading ? (
            <Skeleton active paragraph={{ rows: 6 }} />
          ) : works.length === 0 ? (
            <Empty description="Belum ada karya yang diupload." />
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <Input
                  placeholder="Cari judul, penulis, studio..."
                  allowClear
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  prefix={<SearchOutlined />}
                />
                <Select
                  value={filterSection}
                  onChange={setFilterSection}
                  options={[
                    { label: "Semua Tab", value: "" },
                    { label: "Tab Hiburan", value: "hiburan" },
                    { label: "Tab Edukasi", value: "edukasi" },
                  ]}
                />
                <Select
                  value={filterType}
                  onChange={setFilterType}
                  options={[
                    { label: "Semua Format", value: "" },
                    { label: "Komik Saja", value: "comic" },
                    { label: "Buku Saja", value: "book" },
                  ]}
                />
                <Select
                  value={filterStatus}
                  onChange={setFilterStatus}
                  options={[
                    { label: "Semua Status", value: "" },
                    { label: "Ongoing", value: "ongoing" },
                    { label: "Tamat", value: "completed" },
                    { label: "Hiatus", value: "hiatus" },
                  ]}
                />
                <Select
                  value={filterGenre}
                  onChange={setFilterGenre}
                  options={[
                    { label: "Semua Genre", value: "" },
                    ...genres.map((g) => ({ label: g.name, value: g.slug })),
                  ]}
                />
                <Select
                  value={sortBy}
                  onChange={setSortBy}
                  suffixIcon={<SortAscendingOutlined />}
                  options={[
                    { label: "Urutkan: Default", value: "default" },
                    { label: "Judul (A–Z)", value: "title_asc" },
                    { label: "Judul (Z–A)", value: "title_desc" },
                    { label: "Bab/Ch Terbanyak", value: "chapters_desc" },
                    { label: "Pembaca Terbanyak", value: "views_desc" },
                    { label: "Rating Tertinggi", value: "rating_desc" },
                  ]}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                  fontSize: 13,
                  color: "var(--kb-text-muted)",
                }}
              >
                <span>
                  Menampilkan <strong style={{ color: "#fff" }}>{filteredWorks.length}</strong>{" "}
                  dari <strong style={{ color: "#fff" }}>{works.length}</strong> karya
                </span>
                {hasStudioFilter && (
                  <Button size="small" icon={<ClearOutlined />} onClick={resetStudioFilters}>
                    Reset Filter
                  </Button>
                )}
              </div>

              {filteredWorks.length === 0 ? (
                <Empty description="Tidak ada karya yang cocok dengan filter." />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {filteredWorks.map((work) => (
                <div
                  key={work.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: 12,
                    borderRadius: 12,
                    background: "var(--kb-surface-2)",
                    border: "1px solid var(--kb-border)",
                  }}
                >
                  <img
                    src={resolveAssetUrl(work.cover_url)}
                    alt={work.title}
                    style={{
                      width: 52,
                      height: 70,
                      objectFit: "cover",
                      borderRadius: 8,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link
                      to={`/read/${work.slug}`}
                      style={{ fontWeight: 700, fontSize: 15, color: "#fff" }}
                    >
                      {work.title}
                    </Link>
                    <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                      <Tag color={work.section === "edukasi" ? "green" : "magenta"}>
                        {work.section.toUpperCase()}
                      </Tag>
                      <Tag color="blue">{work.type === "comic" ? "KOMIK" : "BUKU"}</Tag>
                      <Tag color={work.status === "completed" ? "gold" : "purple"}>
                        {work.status.toUpperCase()}
                      </Tag>
                      <Tag>{work.chapters_count ?? 0} Bab/Ch</Tag>
                      {work.artist && <Tag color="cyan">Studio: {work.artist}</Tag>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Button
                      icon={<PlusOutlined />}
                      onClick={() => {
                        setChapterModalWork(work);
                        chapterForm.setFieldsValue({
                          chapter_number: (work.chapters_count ?? 0) + 1,
                        });
                      }}
                    >
                      Tambah {work.type === "comic" ? "Ch" : "Bab"}
                    </Button>
                    <Popconfirm
                      title="Hapus karya ini?"
                      onConfirm={() => handleDeleteWork(work.slug)}
                    >
                      <Button danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </div>
                </div>
              ))}
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Add Chapter Modal */}
      <Modal
        open={!!chapterModalWork}
        onCancel={() => {
          setChapterModalWork(null);
          setPdfFile(null);
        }}
        footer={null}
        title={
          chapterModalWork
            ? `Tambah ${chapterModalWork.type === "comic" ? "Chapter" : "Bab"} — ${
                chapterModalWork.title
              }`
            : ""
        }
      >
        <Form form={chapterForm} layout="vertical" onFinish={handleCreateChapter}>
          <Form.Item
            label="Nomor Bab / Chapter"
            name="chapter_number"
            rules={[{ required: true, message: "Masukkan nomor" }]}
          >
            <InputNumber min={0.1} step={1} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            label="Judul Bab / Chapter"
            name="title"
            rules={[{ required: true, message: "Masukkan judul bab" }]}
          >
            <Input placeholder="Contoh: Bab I — Pendahuluan" />
          </Form.Item>

          <Form.Item label="Upload File PDF (Opsional, Maks 50MB — Storage Lokal)">
            <Upload.Dragger
              accept="application/pdf,.pdf"
              maxCount={1}
              beforeUpload={(file) => {
                setPdfFile(file);
                return false;
              }}
              onRemove={() => setPdfFile(null)}
              fileList={
                pdfFile ? [{ uid: "-1", name: pdfFile.name, status: "done" }] : []
              }
            >
              <p className="ant-upload-drag-icon">
                <FilePdfOutlined style={{ color: "var(--kb-accent)", fontSize: 28 }} />
              </p>
              <p className="ant-upload-text" style={{ fontSize: 13 }}>
                Klik atau seret file PDF ke sini
              </p>
              <p className="ant-upload-hint" style={{ fontSize: 12 }}>
                Jika upload PDF, pembaca akan langsung membuka PDF viewer di halaman baca.
              </p>
            </Upload.Dragger>
          </Form.Item>

          {chapterModalWork?.type === "book" && !pdfFile && (
            <Form.Item
              label="Atau Tulis Isi Teks Buku"
              name="content"
              rules={[
                {
                  required: !pdfFile,
                  message: "Upload PDF atau tulis isi bab",
                },
              ]}
            >
              <Input.TextArea rows={6} placeholder="Tulis isi bab di sini..." />
            </Form.Item>
          )}
          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            block
            style={{
              background: "var(--kb-accent)",
              borderColor: "var(--kb-accent)",
              fontWeight: 700,
            }}
          >
            Terbitkan
          </Button>
        </Form>
      </Modal>
    </div>
  );
};
