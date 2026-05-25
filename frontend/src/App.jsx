import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import AuthScreen from "./components/AuthScreen";
import RecruiterDashboard from "./components/RecruiterDashboard";
import CandidatePortal from "./components/CandidatePortal";
import ComparisonView from "./components/ComparisonView";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")) || null);
  const [activeTab, setActiveTab] = useState("sandbox"); // Default sandbox public portal
  const [selectedCandidates, setSelectedCandidates] = useState([]);
  
  // Theme Manager: default to dark
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");

  useEffect(() => {
    // Sync class list with selected theme
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.remove("theme-light");
      root.classList.add("theme-dark");
    } else {
      root.classList.remove("theme-dark");
      root.classList.add("theme-light");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Adjust default routing based on logged-in user role
  useEffect(() => {
    if (user) {
      if (user.role === "recruiter") {
        setActiveTab("dashboard");
      } else {
        setActiveTab("sandbox");
      }
    } else {
      setActiveTab("sandbox");
    }
  }, [user]);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const handleAuthSuccess = (newToken, newUser) => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setActiveTab("sandbox");
    setSelectedCandidates([]);
  };

  return (
    <div className="app-wrapper">
      {/* Sleek, responsive floating color gradient backgrounds */}
      <div className="mesh-bg" />

      {/* Main Header / Navigation */}
      <Navbar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <main className="main-content">
        {!user ? (
          /* Secure Authentication Screen if no active session */
          <AuthScreen onAuthSuccess={handleAuthSuccess} />
        ) : (
          /* Main Interactive Workspace tabs depending on router state */
          <>
            {activeTab === "dashboard" && user.role === "recruiter" && (
              <RecruiterDashboard
                token={token}
                setActiveTab={setActiveTab}
                setSelectedCandidates={setSelectedCandidates}
              />
            )}

            {activeTab === "compare" && (
              <ComparisonView
                candidates={user.role === "recruiter" ? selectedCandidates : []}
                onBack={() => setActiveTab(user.role === "recruiter" ? "dashboard" : "sandbox")}
                token={token}
              />
            )}

            {activeTab === "sandbox" && (
              <CandidatePortal />
            )}
          </>
        )}
      </main>
    </div>
  );
}
