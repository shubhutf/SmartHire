import React, { useState } from "react";
import { Sparkles, Shield, User, Mail, Lock, LogIn, UserPlus } from "lucide-react";
import axios from "axios";

export default function AuthScreen({ onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("recruiter");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const url = isRegister
      ? "http://127.0.0.1:4000/api/auth/register"
      : "http://127.0.0.1:4000/api/auth/login";

    const payload = isRegister
      ? { username, email, password, role }
      : { username, password };

    try {
      const response = await axios.post(url, payload);
      if (response.data.status === "success") {
        setMessage(response.data.message);
        // Call success trigger (sets token and user session state)
        setTimeout(() => {
          onAuthSuccess(response.data.token, response.data.user);
        }, 800);
      } else {
        setError(response.data.message || "Authentication failed.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  // Helper to trigger fast mock log-ins for interviewers
  const handleQuickLogin = async (selectedRole) => {
    setError("");
    setLoading(true);
    const mockCreds = selectedRole === "recruiter" 
      ? { username: "recruiter_demo", email: "recruiter@smarthire.ai", password: "password123", role: "recruiter" }
      : { username: "candidate_demo", email: "candidate@smarthire.ai", password: "password123", role: "candidate" };

    try {
      // Attempt login first. If failure, attempt registration automatically then login!
      try {
        const loginResponse = await axios.post("http://127.0.0.1:4000/api/auth/login", {
          username: mockCreds.username,
          password: mockCreds.password
        });
        if (loginResponse.data.status === "success") {
          onAuthSuccess(loginResponse.data.token, loginResponse.data.user);
          return;
        }
      } catch (loginErr) {
        // Register it
        const regResponse = await axios.post("http://127.0.0.1:4000/api/auth/register", mockCreds);
        if (regResponse.data.status === "success") {
          onAuthSuccess(regResponse.data.token, regResponse.data.user);
          return;
        }
      }
    } catch (err) {
      setError("Failed to initialize quick demo credentials. Start the servers first.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "80vh",
      padding: "2rem"
    }}>
      <div className="glass-panel animate-slide-up" style={{
        maxWidth: "460px",
        width: "100%",
        padding: "3rem 2.5rem",
        position: "relative"
      }}>
        {/* Brand Banner */}
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <div style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "var(--gradient-rainbow)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            margin: "0 auto 1rem",
            boxShadow: "0 8px 24px var(--primary-glow)"
          }}>
            <Sparkles size={28} />
          </div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: "800", fontFamily: "var(--font-heading)" }}>
            Smart<span style={{ background: "var(--gradient-rainbow)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Hire</span>
          </h2>
          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>
            {isRegister ? "Create an account to screen & rank resumes" : "AI-Powered Resume Screening & Candidate Ranking System"}
          </p>
        </div>

        {error && (
          <div style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            color: "var(--danger)",
            borderRadius: "var(--radius-sm)",
            padding: "0.75rem 1rem",
            fontSize: "0.85rem",
            marginBottom: "1.5rem",
            textAlign: "center"
          }}>
            {error}
          </div>
        )}

        {message && (
          <div style={{
            background: "rgba(34, 197, 94, 0.1)",
            border: "1px solid rgba(34, 197, 94, 0.2)",
            color: "var(--success)",
            borderRadius: "var(--radius-sm)",
            padding: "0.75rem 1rem",
            fontSize: "0.85rem",
            marginBottom: "1.5rem",
            textAlign: "center"
          }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          
          <div className="form-group">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><User size={14} /> Username</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. johndoe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          {isRegister && (
            <>
              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Mail size={14} /> Email Address</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="e.g. john@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Shield size={14} /> Account Role</label>
                <select
                  className="input-field"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={{ cursor: "pointer" }}
                >
                  <option value="recruiter">Recruiter (Upload JDs & Screen Batch Resumes)</option>
                  <option value="candidate">Candidate (Check Personal Fit Gap analysis)</option>
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Lock size={14} /> Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", padding: "0.85rem", marginTop: "0.5rem" }}
            disabled={loading}
          >
            {loading ? "Authenticating..." : isRegister ? (
              <>
                <UserPlus size={16} /> Register & Sign In
              </>
            ) : (
              <>
                <LogIn size={16} /> Secure Sign In
              </>
            )}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
          <button
            onClick={() => setIsRegister(!isRegister)}
            style={{
              background: "none",
              border: "none",
              color: "var(--primary)",
              fontSize: "0.85rem",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            {isRegister ? "Already have an account? Sign In" : "Don't have an account? Create one"}
          </button>
        </div>

        {/* Quick Demo Credentials Widget */}
        <div style={{
          marginTop: "2.5rem",
          paddingTop: "1.5rem",
          borderTop: "1px solid var(--border-light)",
          textAlign: "center"
        }}>
          <span style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", fontWeight: "500", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            ⚡ 1-Click Interactive Presets:
          </span>
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.75rem" }}>
            <button
              onClick={() => handleQuickLogin("recruiter")}
              className="btn btn-outline"
              style={{ flex: 1, padding: "0.5rem", fontSize: "0.75rem", display: "flex", flexDirection: "column", gap: "0.2rem" }}
              disabled={loading}
            >
              <strong>Demo Recruiter</strong>
              <span style={{ fontSize: "0.6rem", opacity: 0.8 }}>Access Rankings & JDs</span>
            </button>
            <button
              onClick={() => handleQuickLogin("candidate")}
              className="btn btn-outline"
              style={{ flex: 1, padding: "0.5rem", fontSize: "0.75rem", display: "flex", flexDirection: "column", gap: "0.2rem" }}
              disabled={loading}
            >
              <strong>Demo Candidate</strong>
              <span style={{ fontSize: "0.6rem", opacity: 0.8 }}>Access Self Sandboxing</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
