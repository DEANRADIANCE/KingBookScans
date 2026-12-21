import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button, Card, Select, Table, Tag, message } from "antd";
import { CrownOutlined } from "@ant-design/icons";
import { useAuth } from "../contexts/AuthContext";
import { kingbookApi } from "../services/api";
import type { AuthUser, UserRole } from "../types/kingbook";

export const AdminPage: React.FC = () => {
  const { isSuperAdmin } = useAuth();
  const [users, setUsers] = useState<Array<AuthUser & { created_at: string }>>([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = () => {
    setLoading(true);
    kingbookApi
      .getAdminUsers()
      .then((res) => setUsers(res.data))
      .catch(() => message.error("Gagal memuat daftar pengguna."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isSuperAdmin) {
      loadUsers();
    } else {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <div className="kb-container" style={{ paddingTop: 48, textAlign: "center" }}>
        <h2>Khusus Super Admin</h2>
        <p style={{ color: "var(--kb-text-muted)" }}>
          Halaman ini hanya dapat diakses oleh akun dengan peran{" "}
          <strong>Super Admin</strong>.
        </p>
        <Link to="/login">
          <Button type="primary">Masuk sebagai Super Admin</Button>
        </Link>
      </div>
    );
  }

  const handleRoleChange = async (userId: number, role: UserRole) => {
    try {
      await kingbookApi.updateUserRole(userId, role);
      message.success("Hak akses pengguna berhasil diperbarui.");
      loadUsers();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Gagal memperbarui role.");
    }
  };

  return (
    <div className="kb-container" style={{ paddingTop: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>
          <CrownOutlined style={{ color: "#f59e0b", marginRight: 10 }} />
          Panel <span style={{ color: "var(--kb-accent)" }}>Super Admin</span>
        </h1>
        <p style={{ color: "var(--kb-text-muted)", marginTop: 6, fontSize: 14 }}>
          Kelola seluruh pengguna dan hak akses (Super Admin, Author, Pembaca).
        </p>
      </div>

      <Card
        style={{
          background: "var(--kb-surface)",
          borderColor: "var(--kb-border)",
          borderRadius: 16,
        }}
      >
        <Table
          rowKey="id"
          loading={loading}
          dataSource={users}
          pagination={false}
          columns={[
            { title: "ID", dataIndex: "id", width: 70 },
            { title: "Nama", dataIndex: "name" },
            { title: "Email", dataIndex: "email" },
            {
              title: "Role Saat Ini",
              dataIndex: "role",
              render: (role: UserRole) => {
                const color =
                  role === "super_admin"
                    ? "red"
                    : role === "author"
                    ? "purple"
                    : "cyan";
                return <Tag color={color}>{role.toUpperCase()}</Tag>;
              },
            },
            {
              title: "Ubah Hak Akses",
              render: (_, record) => (
                <Select
                  value={record.role}
                  style={{ width: 170 }}
                  onChange={(val) => handleRoleChange(record.id, val)}
                  options={[
                    { label: "Super Admin", value: "super_admin" },
                    { label: "Author", value: "author" },
                    { label: "Pembaca", value: "pembaca" },
                  ]}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};
