import React, { useState, useEffect } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { Users, Code, Award, CheckCircle2, AlertTriangle, ArrowLeftRight, ArrowLeft } from "lucide-react";
import axios from "axios";

export default function ComparisonView({ candidates, onBack, token }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Auto-select first two candidates if passed from parent
  useEffect(() => {
    if (candidates && candidates.length >= 2) {
      setSelectedIds([candidates[0].id, candidates[1].id]);
    }
  }, [candidates]);

  // Load detailed comparison from backend
  useEffect(() => {
    if (selectedIds.length === 2) {
      fetchComparison();
    } else {
      setComparisonData(null);
    }
  }, [selectedIds]);

  const fetchComparison = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.post(
        "http://127.0.0.1:4000/api/candidates/compare",
        { candidateIds: selectedIds },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.status === "success") {
        setComparisonData(response.data.comparison);
      } else {
        setError("Failed to fetch comparison details.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Server connection error.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
    } else {
      if (selectedIds.length < 2) {
        setSelectedIds([...selectedIds, id]);
      } else {
        // Swap out the first one
        setSelectedIds([selectedIds[1], id]);
      }
    }
  };

  // Format Recharts data
  const getChartData = () => {
    if (!comparisonData) return [];
    const [c1, c2] = comparisonData;
    
    // Calculate metric percentages
    return [
      {
        metric: "Overall Fit Score",
        [c1.name]: c1.fit_score,
        [c2.name]: c2.fit_score
      },
      {
        metric: "Experience Match",
        [c1.name]: Math.min((c1.experience / (c1.explainability?.contributions ? c1.explainability.contributions[2].description.match(/\d+/g)?.pop() || 3 : 3)) * 100, 100),
        [c2.name]: Math.min((c2.experience / (c2.explainability?.contributions ? c2.explainability.contributions[2].description.match(/\d+/g)?.pop() || 3 : 3)) * 100, 100)
      },
      {
        metric: "Skills Overlap",
        [c1.name]: c1.skills.length * 15 > 100 ? 100 : c1.skills.length * 15,
        [c2.name]: c2.skills.length * 15 > 100 ? 100 : c2.skills.length * 15
      }
    ];
  };

  return (
    <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      {/* Header Area */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: "700", fontFamily: "var(--font-heading)" }}>Compare Candidates Side-by-Side</h2>
          <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
            Perform side-by-side analysis of alignment, skill matching, and AI breakdowns.
          </p>
        </div>
        {onBack && (
          <button onClick={onBack} className="btn btn-secondary">
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        )}
      </div>

      {/* Candidate Selection Bar */}
      <div className="glass-panel" style={{ padding: "1.25rem" }}>
        <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-tertiary)", marginBottom: "1rem" }}>
          Select 2 Candidates to Compare ({selectedIds.length}/2 selected):
        </h4>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
          {candidates && candidates.map(c => {
            const isSelected = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                onClick={() => handleSelect(c.id)}
                className="btn"
                style={{
                  background: isSelected ? "var(--primary-glow)" : "var(--bg-tertiary)",
                  borderColor: isSelected ? "var(--primary)" : "var(--border-light)",
                  color: isSelected ? "var(--primary)" : "var(--text-secondary)",
                  padding: "0.5rem 1rem",
                  fontSize: "0.8rem",
                  borderStyle: "solid",
                  borderWidth: "1px"
                }}
              >
                {c.name} ({c.fit_score.toFixed(1)}%)
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="glass-panel" style={{ padding: "4rem", textAlign: "center" }}>
          <div className="gauge-indicator" style={{ border: "4px solid var(--primary)", borderTopColor: "transparent", width: "40px", height: "40px", borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto 1rem" }} />
          <div>Crunching comparative profiles...</div>
        </div>
      )}

      {error && <div className="glass-panel" style={{ borderLeft: "4px solid var(--danger)", color: "var(--danger)" }}>{error}</div>}

      {/* Comparison Workspace */}
      {!loading && comparisonData && comparisonData.length === 2 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
          
          {/* Visual Overlap Comparison Chart */}
          <div className="glass-panel" style={{ gridColumn: "1 / -1", minHeight: "320px" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: "600", marginBottom: "1.5rem", fontFamily: "var(--font-heading)" }}>AI Performance Dimension Chart</h3>
            <div style={{ width: "100%", height: "260px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getChartData()} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
                  <XAxis dataKey="metric" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: "var(--text-tertiary)", fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "var(--bg-secondary)", borderColor: "var(--border-light)", borderRadius: "var(--radius-sm)" }} />
                  <Legend />
                  <Bar dataKey={comparisonData[0].name} fill="var(--primary)" radius={[4, 4, 0, 0]} barSize={24} />
                  <Bar dataKey={comparisonData[1].name} fill="var(--secondary)" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Candidate 1 Details Card */}
          <div className="glass-panel" style={{ borderTop: "4px solid var(--primary)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ fontSize: "1.35rem", fontWeight: "700" }}>{comparisonData[0].name}</h3>
                <div style={{ fontSize: "0.8rem", color: "var(--text-tertiary)" }}>{comparisonData[0].email}</div>
              </div>
              <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "var(--primary-glow)", color: "var(--primary)", display: "flex", alignItems: "center", justifyCenter: "center", flexDirection: "column" }}>
                <span style={{ fontSize: "1.25rem", fontWeight: "800" }}>{comparisonData[0].fit_score.toFixed(0)}</span>
                <span style={{ fontSize: "0.5rem", fontWeight: "600", textTransform: "uppercase" }}>Fit</span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ display: "flex", gap: "1rem" }}>
                <div style={{ flex: 1, background: "rgba(255,255,255,0.02)", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-light)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>EXPERIENCE</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: "700", marginTop: "0.2rem" }}>{comparisonData[0].experience} Years</div>
                </div>
                <div style={{ flex: 1, background: "rgba(255,255,255,0.02)", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-light)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>EDUCATION</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: "700", marginTop: "0.2rem" }}>{comparisonData[0].education}</div>
                </div>
              </div>

              {/* Skills */}
              <div>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-tertiary)", marginBottom: "0.5rem" }}>MATCHED SKILLS</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {comparisonData[0].skills.map((skill, index) => (
                    <span key={index} className="badge badge-primary" style={{ fontSize: "0.7rem", textTransform: "none", padding: "0.2rem 0.5rem" }}>{skill}</span>
                  ))}
                  {comparisonData[0].skills.length === 0 && <span style={{ color: "var(--text-tertiary)", fontSize: "0.8rem" }}>No skills matched.</span>}
                </div>
              </div>

              {/* Key Features explanations */}
              <div>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-tertiary)", marginBottom: "0.5rem" }}>AI DECISION METRICS</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {comparisonData[0].explainability?.contributions?.slice(0, 3).map((item, idx) => (
                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", background: "rgba(255,255,255,0.01)", padding: "0.5rem", borderRadius: "4px" }}>
                      <span style={{ color: "var(--text-secondary)" }}>{item.feature}</span>
                      <span style={{ fontWeight: "600", color: item.contribution >= 0 ? "var(--success)" : "var(--danger)" }}>
                        {item.contribution >= 0 ? "+" : ""}{item.contribution.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Candidate 2 Details Card */}
          <div className="glass-panel" style={{ borderTop: "4px solid var(--secondary)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ fontSize: "1.35rem", fontWeight: "700" }}>{comparisonData[1].name}</h3>
                <div style={{ fontSize: "0.8rem", color: "var(--text-tertiary)" }}>{comparisonData[1].email}</div>
              </div>
              <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "rgba(14,165,233,0.15)", color: "var(--secondary)", display: "flex", alignItems: "center", justifyCenter: "center", flexDirection: "column" }}>
                <span style={{ fontSize: "1.25rem", fontWeight: "800" }}>{comparisonData[1].fit_score.toFixed(0)}</span>
                <span style={{ fontSize: "0.5rem", fontWeight: "600", textTransform: "uppercase" }}>Fit</span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ display: "flex", gap: "1rem" }}>
                <div style={{ flex: 1, background: "rgba(255,255,255,0.02)", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-light)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>EXPERIENCE</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: "700", marginTop: "0.2rem" }}>{comparisonData[1].experience} Years</div>
                </div>
                <div style={{ flex: 1, background: "rgba(255,255,255,0.02)", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-light)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>EDUCATION</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: "700", marginTop: "0.2rem" }}>{comparisonData[1].education}</div>
                </div>
              </div>

              {/* Skills */}
              <div>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-tertiary)", marginBottom: "0.5rem" }}>MATCHED SKILLS</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {comparisonData[1].skills.map((skill, index) => (
                    <span key={index} className="badge badge-success" style={{ fontSize: "0.7rem", textTransform: "none", padding: "0.2rem 0.5rem", background: "rgba(14,165,233,0.15)", color: "var(--secondary)", borderColor: "rgba(14,165,233,0.25)" }}>{skill}</span>
                  ))}
                  {comparisonData[1].skills.length === 0 && <span style={{ color: "var(--text-tertiary)", fontSize: "0.8rem" }}>No skills matched.</span>}
                </div>
              </div>

              {/* Key Features explanations */}
              <div>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-tertiary)", marginBottom: "0.5rem" }}>AI DECISION METRICS</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {comparisonData[1].explainability?.contributions?.slice(0, 3).map((item, idx) => (
                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", background: "rgba(255,255,255,0.01)", padding: "0.5rem", borderRadius: "4px" }}>
                      <span style={{ color: "var(--text-secondary)" }}>{item.feature}</span>
                      <span style={{ fontWeight: "600", color: item.contribution >= 0 ? "var(--success)" : "var(--danger)" }}>
                        {item.contribution >= 0 ? "+" : ""}{item.contribution.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {(!comparisonData || selectedIds.length !== 2) && !loading && (
        <div className="glass-panel" style={{ padding: "5rem", textAlign: "center", color: "var(--text-tertiary)" }}>
          <ArrowLeftRight size={48} style={{ marginBottom: "1rem", color: "var(--primary)" }} />
          <h3>Select Two Candidates</h3>
          <p style={{ maxWidth: "450px", margin: "0.5rem auto 0" }}>
            Choose exactly two candidates from the selector above to calculate fit differences, skills overlap matrices, and AI decision vector comparisons.
          </p>
        </div>
      )}
    </div>
  );
}
