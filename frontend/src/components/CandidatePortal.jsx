import React, { useState } from "react";
import { UploadCloud, CheckCircle2, AlertCircle, FileText, ArrowRight, Brain, Award, Sparkles, BookOpen } from "lucide-react";
import axios from "axios";

// Predefined testing mock samples to make checking very easy
const PRESETS = [
  {
    title: "Senior Full Stack Dev JD",
    jd: "Looking for a Senior Full Stack Engineer. Requirements: 5+ years of experience. Core skills: Python, React, PostgreSQL, Docker, AWS, and Git. Must understand Microservices and REST APIs.",
    candResume: "Alex Rivera\nEmail: alex.rivera@gmail.com\nPhone: (555) 019-2834\n\nProfile:\nLead developer with 6+ years of software design experience building high-performance web systems.\n\nSkills:\nPython, Django, React, JS, Git, PostgreSQL, REST APIs, Microservices, and Agile.\n\nWork History:\nSenior Backend Developer at TechCorp (2020-Present)\n- Maintained critical REST APIs using Python and Docker\n- Collaborated on React dashboards for analytics data\n\nEducation:\nBachelor of Science in Computer Science, BTech"
  },
  {
    title: "Junior React Dev JD",
    jd: "We are hiring a Junior React Developer. Essential skills: React, JavaScript, HTML, CSS, Tailwind. Familiarity with Node and Git is a plus. No high experience required (1-2 years). Bachelor's degree desired.",
    candResume: "Mia Patel\nEmail: mia.patel@outlook.com\n\nSummary:\nRecent boot camp graduate looking for a React developer role. Passionate about design and front-end tools.\n\nTechnical Skills:\nJavaScript, HTML5, CSS3, React, Svelte, TailwindCSS, Bootstrap, jQuery.\n\nEducation:\nAssociate Degree in Graphic Design"
  }
];

export default function CandidatePortal() {
  const [jdText, setJdText] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleApplyPreset = (idx) => {
    const preset = PRESETS[idx];
    setJdText(preset.jd);
    setResumeText(preset.candResume);
    setResumeFile(null);
    setResult(null);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setResumeFile(e.target.files[0]);
      setResumeText(""); // override pasted text
    }
  };

  const handleScan = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!jdText.trim()) {
      setError("Please provide a target Job Description.");
      return;
    }

    if (!resumeFile && !resumeText.trim()) {
      setError("Please upload a resume PDF file or paste your resume text.");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("jd_text", jdText);
    formData.append("required_experience", "3");
    formData.append("required_education", "2");

    if (resumeFile) {
      formData.append("resume", resumeFile);
    } else {
      formData.append("resume_text", resumeText);
    }

    try {
      const response = await axios.post("http://127.0.0.1:4000/api/sandbox/scan", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      if (response.data.status === "success") {
        setResult(response.data);
      } else {
        setError(response.data.message || "Failed to scan profile.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to communicate with screening engine.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      {/* Page Title */}
      <div>
        <h2 style={{ fontSize: "1.5rem", fontWeight: "700", fontFamily: "var(--font-heading)" }}>Candidate Gap Analysis sandbox</h2>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          Screen your profile against any job description to discover skill gaps, experience matching, and resume improvement ideas.
        </p>
      </div>

      {/* Preset selector shortcuts */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--bg-tertiary)", padding: "0.75rem 1.25rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-light)" }}>
        <span style={{ fontSize: "0.8rem", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase" }}>⚡ Quick Presets:</span>
        {PRESETS.map((p, idx) => (
          <button key={idx} onClick={() => handleApplyPreset(idx)} className="btn btn-outline" style={{ padding: "0.35rem 0.75rem", fontSize: "0.75rem", borderRadius: "var(--radius-xs)" }}>
            {p.title}
          </button>
        ))}
      </div>

      <div className="dashboard-grid">
        {/* Left Column: Form Controls */}
        <form onSubmit={handleScan} className="glass-panel" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <h3 style={{ fontSize: "1.15rem", fontWeight: "600", fontFamily: "var(--font-heading)", borderBottom: "1px solid var(--border-light)", paddingBottom: "0.75rem" }}>
            Scanning Parameters
          </h3>

          {error && <div style={{ background: "rgba(239, 68, 68, 0.08)", color: "var(--danger)", padding: "0.75rem", borderRadius: "var(--radius-sm)", fontSize: "0.8rem", border: "1px solid rgba(239,68,68,0.2)" }}>{error}</div>}

          {/* Job Description Textbox */}
          <div className="form-group">
            <label>Target Job Description (JD)</label>
            <textarea
              className="input-field input-textarea"
              placeholder="Paste the target job description requirements here (e.g. skills required, languages, experience required)..."
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              required
            />
          </div>

          {/* Resume Upload Selector */}
          <div className="form-group">
            <label>Upload Resume (PDF / TXT)</label>
            <div className="file-dropzone" onClick={() => document.getElementById("file-input").click()}>
              <input
                id="file-input"
                type="file"
                accept=".pdf,.txt"
                onChange={handleFileChange}
                style={{ display: "none" }}
              />
              <div className="file-dropzone-icon">
                <UploadCloud size={24} />
              </div>
              <div>
                <span style={{ fontSize: "0.85rem", fontWeight: "600", display: "block" }}>
                  {resumeFile ? resumeFile.name : "Select Resume PDF or Text"}
                </span>
                <span style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>
                  Maximum upload capacity: 10MB
                </span>
              </div>
            </div>
          </div>

          <div style={{ textAlign: "center", fontSize: "0.75rem", color: "var(--text-tertiary)", marginTop: "-0.5rem" }}>— OR —</div>

          {/* Resume Text Box */}
          <div className="form-group">
            <label>Paste Resume Text</label>
            <textarea
              className="input-field input-textarea"
              placeholder="Paste raw resume text here if you don't have a PDF file..."
              value={resumeText}
              onChange={(e) => {
                setResumeText(e.target.value);
                setResumeFile(null);
              }}
              disabled={!!resumeFile}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: "0.9rem", width: "100%" }} disabled={loading}>
            {loading ? "AI Analysis in Progress..." : (
              <>
                <Brain size={18} /> Analyze Profile Match <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Right Column: Visual Feedback */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          
          {/* Default Placeholder */}
          {!loading && !result && (
            <div className="glass-panel" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "4rem 2rem", color: "var(--text-tertiary)" }}>
              <Brain size={56} style={{ marginBottom: "1rem", color: "var(--primary)" }} />
              <h3>Awaiting Match Scan</h3>
              <p style={{ fontSize: "0.85rem", maxWidth: "280px", margin: "0.5rem auto 0" }}>
                Submit your target Job Description and Candidate Profile to review comprehensive visual match ratings and action guides.
              </p>
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="glass-panel" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "6rem 2rem" }}>
              <div className="gauge-indicator" style={{ border: "4px solid var(--primary)", borderTopColor: "transparent", width: "48px", height: "48px", borderRadius: "50%", animation: "spin 1s linear infinite", marginBottom: "1.5rem" }} />
              <h3>Calculating Alignment...</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", maxWidth: "280px", marginTop: "0.5rem" }}>
                Running regex models, parsing education ranks, ensembling Logistic & Forest probabilities.
              </p>
            </div>
          )}

          {/* Render Screening Results */}
          {!loading && result && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              
              {/* Radial Fit Score Card */}
              <div className="glass-panel" style={{ textAlign: "center", padding: "2.5rem 1.5rem", position: "relative" }}>
                <div style={{ position: "absolute", top: "1rem", right: "1rem" }}>
                  <span className="badge badge-primary" style={{ gap: "0.25rem" }}>
                    <Sparkles size={12} /> Model Confirmed
                  </span>
                </div>
                
                <h3 style={{ fontSize: "1.1rem", fontWeight: "600", marginBottom: "1.5rem", fontFamily: "var(--font-heading)" }}>Job Matching Fit Score</h3>
                
                <div className="gauge-container">
                  <svg className="gauge-svg">
                    <circle className="gauge-track" cx="80" cy="80" r="70" />
                    <circle
                      className="gauge-indicator"
                      cx="80"
                      cy="80"
                      r="70"
                      style={{
                        strokeDashoffset: 452.3 - (452.3 * result.fit_score) / 100
                      }}
                    />
                  </svg>
                  <div className="gauge-text">
                    <div className="gauge-value">{result.fit_score.toFixed(0)}%</div>
                    <div className="gauge-label">Match Ratio</div>
                  </div>
                </div>

                <div style={{ marginTop: "1.5rem", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: "500" }}>
                  {result.fit_score >= 80 ? (
                    <span style={{ color: "var(--success)" }}>🔥 Excellent Profile Overlap - Highly Recommended!</span>
                  ) : result.fit_score >= 60 ? (
                    <span style={{ color: "var(--warning)" }}>🛡️ Good Match. Highlight missing elements to boost relevance.</span>
                  ) : (
                    <span style={{ color: "var(--danger)" }}>⚠️ Low Matching. Review gap recommendations below.</span>
                  )}
                </div>
              </div>

              {/* Skills Analysis checklist */}
              <div className="glass-panel" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <h3 style={{ fontSize: "1.15rem", fontWeight: "600", fontFamily: "var(--font-heading)", borderBottom: "1px solid var(--border-light)", paddingBottom: "0.75rem" }}>
                  Role Gaps & Recommendations
                </h3>

                {/* Years Experience Met */}
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: result.features.candidate_experience >= result.features.required_experience ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
                    color: result.features.candidate_experience >= result.features.required_experience ? "var(--success)" : "var(--danger)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}>
                    <Award size={20} />
                  </div>
                  <div>
                    <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>Experience Alignment</div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                      Possess {result.features.candidate_experience} yrs of experience (Job seeks {result.features.required_experience} yrs).
                    </span>
                  </div>
                </div>

                {/* Education */}
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: result.features.candidate_education >= result.features.required_education ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
                    color: result.features.candidate_education >= result.features.required_education ? "var(--success)" : "var(--danger)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}>
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>Education Check</div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                      Degree rank meets or exceeds targeted selection parameter.
                    </span>
                  </div>
                </div>

                <hr style={{ border: "none", borderTop: "1px solid var(--border-light)" }} />

                {/* Matched skills */}
                <div>
                  <div style={{ fontSize: "0.8rem", fontWeight: "600", color: "var(--text-tertiary)", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <CheckCircle2 size={14} style={{ color: "var(--success)" }} /> MATCHED SKILLS ({result.features.matched_skills.length})
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {result.features.matched_skills.map((s, idx) => (
                      <span key={idx} className="badge badge-success" style={{ fontSize: "0.7rem", textTransform: "none", padding: "0.2rem 0.5rem" }}>{s}</span>
                    ))}
                    {result.features.matched_skills.length === 0 && <span style={{ fontSize: "0.8rem", color: "var(--text-tertiary)" }}>No direct technical matches detected.</span>}
                  </div>
                </div>

                {/* Missing skills gap */}
                <div>
                  <div style={{ fontSize: "0.8rem", fontWeight: "600", color: "var(--text-tertiary)", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <AlertCircle size={14} style={{ color: "var(--danger)" }} /> MISSING PROFILE KNOWLEDGE ({result.features.missing_skills.length})
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "1rem" }}>
                    {result.features.missing_skills.map((s, idx) => (
                      <span key={idx} className="badge badge-danger" style={{ fontSize: "0.7rem", textTransform: "none", padding: "0.2rem 0.5rem" }}>{s}</span>
                    ))}
                    {result.features.missing_skills.length === 0 && <span style={{ fontSize: "0.8rem", color: "var(--success)" }}>Excellent! All targeted keyword skills met.</span>}
                  </div>
                  
                  {result.features.missing_skills.length > 0 && (
                    <div style={{
                      background: "var(--bg-tertiary)",
                      padding: "0.75rem",
                      borderRadius: "var(--radius-xs)",
                      fontSize: "0.75rem",
                      lineHeight: "1.4",
                      color: "var(--text-secondary)",
                      border: "1px solid var(--border-light)"
                    }}>
                      <strong>💡 Quick Win Resume Boost:</strong> To maximize alignment with this role, incorporate practical projects or mentions highlighting: <em>{result.features.missing_skills.slice(0, 3).join(", ")}</em>.
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
