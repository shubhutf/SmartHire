import React from "react";
import { Sparkles, Sun, Moon, LogOut, ShieldAlert } from "lucide-react";

export default function Navbar({ user, activeTab, setActiveTab, onLogout, theme, toggleTheme }) {
  return (
    <nav className="glass-panel" style={{
      padding: "1rem 2rem",
      borderRadius: "0 0 16px 16px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: "2rem",
      borderTop: "none"
    }}>
      {/* Brand Identity */}
      <div style={{ display: "flex", alignCols: "center", gap: "0.75rem", cursor: "pointer" }} onClick={() => setActiveTab(user?.role === "recruiter" ? "dashboard" : "sandbox")}>
        <div style={{
          width: "40px",
          height: "40px",
          borderRadius: "10px",
          background: "var(--gradient-rainbow)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#ffffff",
          boxShadow: "0 4px 12px var(--primary-glow)"
        }}>
          <Sparkles size={20} />
        </div>
        <div>
          <h2 style={{ fontSize: "1.25rem", fontWeight: "700", fontFamily: "var(--font-heading)" }}>
            Smart<span style={{ background: "var(--gradient-rainbow)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Hire</span>
          </h2>
          <span style={{ fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-tertiary)", fontWeight: "600", display: "block", marginTop: "-3px" }}>
            AI-Engine v1.0
          </span>
        </div>
      </div>

      {/* Main Nav Links */}
      {user && (
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
          {user.role === "recruiter" && (
            <>
              <button
                onClick={() => setActiveTab("dashboard")}
                className="btn"
                style={{
                  background: activeTab === "dashboard" ? "var(--bg-tertiary)" : "transparent",
                  color: activeTab === "dashboard" ? "var(--primary)" : "var(--text-secondary)",
                  border: "none",
                  padding: "0.5rem 1rem",
                  fontWeight: activeTab === "dashboard" ? "600" : "500"
                }}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab("compare")}
                className="btn"
                style={{
                  background: activeTab === "compare" ? "var(--bg-tertiary)" : "transparent",
                  color: activeTab === "compare" ? "var(--primary)" : "var(--text-secondary)",
                  border: "none",
                  padding: "0.5rem 1rem",
                  fontWeight: activeTab === "compare" ? "600" : "500"
                }}
              >
                Compare Profiles
              </button>
            </>
          )}

          <button
            onClick={() => setActiveTab("sandbox")}
            className="btn"
            style={{
              background: activeTab === "sandbox" ? "var(--bg-tertiary)" : "transparent",
              color: activeTab === "sandbox" ? "var(--primary)" : "var(--text-secondary)",
              border: "none",
              padding: "0.5rem 1rem",
              fontWeight: activeTab === "sandbox" ? "600" : "500"
            }}
          >
            Candidate Sandbox
          </button>
        </div>
      )}

      {/* Right-Side Operations */}
      <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="btn btn-secondary"
          style={{
            width: "40px",
            height: "40px",
            padding: 0,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", borderLeft: "1px solid var(--border-light)", paddingLeft: "1.25rem" }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>{user.username}</div>
              <span className={`badge ${user.role === 'recruiter' ? 'badge-primary' : 'badge-success'}`} style={{ fontSize: "0.6rem", padding: "0.1rem 0.5rem", marginTop: "0.2rem" }}>
                {user.role}
              </span>
            </div>
            <button
              onClick={onLogout}
              className="btn btn-outline"
              style={{
                width: "40px",
                height: "40px",
                padding: 0,
                borderRadius: "50%",
                borderColor: "rgba(239, 68, 68, 0.2)",
                color: "var(--danger)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
              title="Sign Out"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <span className="badge badge-warning" style={{ gap: "0.25rem" }}>
            <ShieldAlert size={14} /> Unauthorized
          </span>
        )}
      </div>
    </nav>
  );
}
