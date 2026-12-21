import { ConfigProvider, theme } from "antd";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "@refinedev/antd/dist/reset.css";
import "./styles/kingbook.css";

import { AuthProvider } from "./contexts/AuthContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { ExplorePage } from "./pages/ExplorePage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { WorkDetailPage } from "./pages/WorkDetailPage";
import { ReaderPage } from "./pages/ReaderPage";
import { LibraryPage } from "./pages/LibraryPage";
import { LoginPage } from "./pages/LoginPage";
import { StudioPage } from "./pages/StudioPage";
import { AdminPage } from "./pages/AdminPage";

function App() {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: "#e11d48",
          colorBgBase: "#0b0c10",
          colorBgContainer: "#13151d",
          borderRadius: 10,
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        },
      }}
    >
      <AuthProvider>
        <BrowserRouter>
          <div
            style={{
              minHeight: "100vh",
              display: "flex",
              flexDirection: "column",
              background: "var(--kb-bg)",
            }}
          >
            <Navbar />
            <main style={{ flex: 1 }}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/studio" element={<StudioPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/read/:slug" element={<WorkDetailPage />} />
                <Route
                  path="/read/:slug/chapter/:chapterNumber"
                  element={<ReaderPage />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ConfigProvider>
  );
}

export default App;
