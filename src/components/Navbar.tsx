import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Button, Dropdown, Input, Tag } from "antd";
import {
  CompassOutlined,
  CrownOutlined,
  EditOutlined,
  HomeOutlined,
  LoginOutlined,
  LogoutOutlined,
  SearchOutlined,
  StarOutlined,
  TagsOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "../contexts/AuthContext";

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, canUpload, isSuperAdmin, logout } = useAuth();
  const [search, setSearch] = useState("");

  const handleSearch = (value: string) => {
    const trimmed = value.trim();
    if (trimmed) {
      navigate(`/explore?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/explore");
    }
  };

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  const roleBadgeColor =
    user?.role === "super_admin"
      ? "red"
      : user?.role === "author"
      ? "purple"
      : "cyan";

  return (
    <header className="kb-navbar">
      <div className="kb-container kb-navbar-inner">
        <Link to="/" className="kb-brand">
          <span className="kb-brand-badge">K</span>
          <span>
            KingBook <span style={{ color: "var(--kb-accent)" }}>Scans</span>
          </span>
        </Link>

        <nav className="kb-nav-links">
          <Link to="/" className={`kb-nav-link ${isActive("/") ? "active" : ""}`}>
            <HomeOutlined />
            <span>Beranda</span>
          </Link>
          <Link
            to="/explore"
            className={`kb-nav-link ${isActive("/explore") ? "active" : ""}`}
          >
            <CompassOutlined />
            <span>Jelajah</span>
          </Link>
          <Link
            to="/categories"
            className={`kb-nav-link ${isActive("/categories") ? "active" : ""}`}
          >
            <TagsOutlined />
            <span>Kategori</span>
          </Link>
          <Link
            to="/library"
            className={`kb-nav-link ${isActive("/library") ? "active" : ""}`}
          >
            <StarOutlined />
            <span>Pustaka</span>
          </Link>
          {canUpload && (
            <Link
              to="/studio"
              className={`kb-nav-link ${isActive("/studio") ? "active" : ""}`}
            >
              <EditOutlined />
              <span>Studio</span>
            </Link>
          )}
          {isSuperAdmin && (
            <Link
              to="/admin"
              className={`kb-nav-link ${isActive("/admin") ? "active" : ""}`}
            >
              <CrownOutlined />
              <span>Admin</span>
            </Link>
          )}
        </nav>

        <div className="kb-search-wrap">
          <Input.Search
            placeholder="Cari judul komik, buku, penulis..."
            allowClear
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={handleSearch}
            prefix={<SearchOutlined style={{ color: "#64748b" }} />}
            style={{ width: "100%" }}
          />
        </div>

        <div>
          {user ? (
            <Dropdown
              menu={{
                items: [
                  {
                    key: "info",
                    label: (
                      <div>
                        <div style={{ fontWeight: 700 }}>{user.name}</div>
                        <Tag color={roleBadgeColor} style={{ marginTop: 4 }}>
                          {user.role.replace("_", " ").toUpperCase()}
                        </Tag>
                      </div>
                    ),
                    disabled: true,
                  },
                  ...(canUpload
                    ? [
                        {
                          key: "studio",
                          icon: <EditOutlined />,
                          label: "Studio Upload Karya",
                          onClick: () => navigate("/studio"),
                        },
                      ]
                    : []),
                  ...(isSuperAdmin
                    ? [
                        {
                          key: "admin",
                          icon: <CrownOutlined />,
                          label: "Panel Super Admin",
                          onClick: () => navigate("/admin"),
                        },
                      ]
                    : []),
                  {
                    type: "divider" as const,
                  },
                  {
                    key: "logout",
                    icon: <LogoutOutlined />,
                    label: "Keluar",
                    danger: true,
                    onClick: () => {
                      logout();
                      navigate("/");
                    },
                  },
                ],
              }}
            >
              <Button icon={<UserOutlined />}>
                <span style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user.name}
                </span>
              </Button>
            </Dropdown>
          ) : (
            <Link to="/login">
              <Button
                type="primary"
                icon={<LoginOutlined />}
                style={{
                  background: "var(--kb-accent)",
                  borderColor: "var(--kb-accent)",
                  fontWeight: 700,
                }}
              >
                Masuk
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
