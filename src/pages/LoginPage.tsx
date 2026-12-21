import React, { useState } from "react";
import { useNavigate } from "react-router";
import { Button, Card, Divider, Form, Input, Select, Tabs, Tag, message } from "antd";
import {
  CrownOutlined,
  EditOutlined,
  LockOutlined,
  MailOutlined,
  ReadOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "../contexts/AuthContext";

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (values: { email: string; password: string }) => {
    setSubmitting(true);
    try {
      const user = await login(values.email, values.password);
      message.success(`Selamat datang, ${user.name}!`);
      navigate("/");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Login gagal.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (values: {
    name: string;
    email: string;
    password: string;
    role: "author" | "pembaca";
  }) => {
    setSubmitting(true);
    try {
      const user = await register(values);
      message.success(`Akun ${user.name} berhasil dibuat!`);
      navigate("/");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Registrasi gagal.");
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (email: string) => {
    await handleLogin({ email, password: "password123" });
  };

  return (
    <div
      className="kb-container"
      style={{
        paddingTop: 40,
        paddingBottom: 48,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <Card
        style={{
          width: "100%",
          maxWidth: 480,
          background: "var(--kb-surface)",
          borderColor: "var(--kb-border)",
          borderRadius: 18,
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
            Masuk ke <span style={{ color: "var(--kb-accent)" }}>KingBook Scans</span>
          </h1>
          <p style={{ color: "var(--kb-text-muted)", fontSize: 13, marginTop: 6 }}>
            Akses fitur komentar, upvote, reaction, upload cerita, dan panel admin.
          </p>
        </div>

        <Tabs
          defaultActiveKey="login"
          centered
          items={[
            {
              key: "login",
              label: "Masuk",
              children: (
                <Form layout="vertical" onFinish={handleLogin}>
                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                      { required: true, message: "Masukkan email" },
                      { type: "email", message: "Format email tidak valid" },
                    ]}
                  >
                    <Input
                      prefix={<MailOutlined />}
                      placeholder="email@kingbook.id"
                      size="large"
                    />
                  </Form.Item>
                  <Form.Item
                    label="Password"
                    name="password"
                    rules={[{ required: true, message: "Masukkan password" }]}
                  >
                    <Input.Password
                      prefix={<LockOutlined />}
                      placeholder="Password"
                      size="large"
                    />
                  </Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    size="large"
                    block
                    loading={submitting}
                    style={{
                      background: "var(--kb-accent)",
                      borderColor: "var(--kb-accent)",
                      fontWeight: 700,
                    }}
                  >
                    Masuk
                  </Button>
                </Form>
              ),
            },
            {
              key: "register",
              label: "Daftar Akun",
              children: (
                <Form
                  layout="vertical"
                  initialValues={{ role: "pembaca" }}
                  onFinish={handleRegister}
                >
                  <Form.Item
                    label="Nama Lengkap"
                    name="name"
                    rules={[{ required: true, message: "Masukkan nama" }]}
                  >
                    <Input
                      prefix={<UserOutlined />}
                      placeholder="Nama Anda"
                      size="large"
                    />
                  </Form.Item>
                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                      { required: true, message: "Masukkan email" },
                      { type: "email", message: "Format email tidak valid" },
                    ]}
                  >
                    <Input
                      prefix={<MailOutlined />}
                      placeholder="email@contoh.com"
                      size="large"
                    />
                  </Form.Item>
                  <Form.Item
                    label="Password"
                    name="password"
                    rules={[
                      { required: true, message: "Masukkan password" },
                      { min: 6, message: "Minimal 6 karakter" },
                    ]}
                  >
                    <Input.Password
                      prefix={<LockOutlined />}
                      placeholder="Minimal 6 karakter"
                      size="large"
                    />
                  </Form.Item>
                  <Form.Item label="Daftar Sebagai" name="role">
                    <Select
                      size="large"
                      options={[
                        {
                          label: "Pembaca (Baca, Koleksi, Komen, Upvote, Reaction)",
                          value: "pembaca",
                        },
                        {
                          label: "Author (Upload Cerita, Highlight Pembaca + Fitur Pembaca)",
                          value: "author",
                        },
                      ]}
                    />
                  </Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    size="large"
                    block
                    loading={submitting}
                    style={{
                      background: "var(--kb-accent)",
                      borderColor: "var(--kb-accent)",
                      fontWeight: 700,
                    }}
                  >
                    Buat Akun
                  </Button>
                </Form>
              ),
            },
          ]}
        />

        <Divider style={{ borderColor: "var(--kb-border)", color: "#94a3b8", fontSize: 12 }}>
          Login Cepat Akun Demo (Password: password123)
        </Divider>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Button
            block
            icon={<CrownOutlined />}
            loading={submitting}
            onClick={() => quickLogin("admin@kingbook.id")}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              height: 40,
            }}
          >
            <span>Super Admin (Semua Hak Akses)</span>
            <Tag color="red" style={{ margin: 0 }}>SUPER ADMIN</Tag>
          </Button>
          <Button
            block
            icon={<EditOutlined />}
            loading={submitting}
            onClick={() => quickLogin("author@kingbook.id")}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              height: 40,
            }}
          >
            <span>Raka Author (Upload & Highlight)</span>
            <Tag color="purple" style={{ margin: 0 }}>AUTHOR</Tag>
          </Button>
          <Button
            block
            icon={<ReadOutlined />}
            loading={submitting}
            onClick={() => quickLogin("pembaca@kingbook.id")}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              height: 40,
            }}
          >
            <span>Siti Pembaca (Baca & Interaksi)</span>
            <Tag color="cyan" style={{ margin: 0 }}>PEMBACA</Tag>
          </Button>
        </div>
      </Card>
    </div>
  );
};
