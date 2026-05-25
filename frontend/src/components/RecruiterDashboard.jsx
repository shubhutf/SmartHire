import React, { useState, useEffect } from "react";
import { PlusCircle, Search, UploadCloud, ArrowRightLeft, FileText, ChevronRight, UserCheck, X, FileSignature } from "lucide-react";
import axios from "axios";
import ExplainabilityCard from "./ExplainabilityCard";

export default function RecruiterDashboard({ token, setActiveTab, setSelectedCandidates }) {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [activeCandidate, setActiveCandidate] = useState(null);
  
  // Job Post States
  const [newTitle, setNewTitle] = useState("");
  const [newJd, setNewJd] = useState("");
  const [reqExp, setReqExp] = useState(3);
  const [reqEdu, setReqEdu] = useState(2);
  
  // Upload States
  const [uploadFiles, setUploadFiles] = useState([]);
  const [screenLoading, setScreenLoading] = useState(false);
  const [screenSuccess, setScreenSuccess] = useState("");
  
  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [checkboxSelection, setCheckboxSelection] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load jobs on load
  useEffect(() => {
    fetchJobs();
  }, []);

  // Load candidates when selected job changes
  useEffect(() => {
    if (selectedJobId) {
      fetchCandidates(selectedJobId);
      setActiveCandidate(null);
      setCheckboxSelection([]);
    } else {
      setCandidates([]);
    }
  }, [selectedJobId]);

  const fetchJobs = async () => {
    try {
      const response = await axios.get("http://127.0.0.1:4000/api/jobs");
      if (response.data.status === "success") {
        setJobs(response.data.jobs);
        if (response.data.jobs.length > 0 && !selectedJobId) {
          setSelectedJobId(response.data.jobs[0].id);
        }
      }
    } catch (err) {
      console.error("Error retrieving job postings:", err);
    }
  };

  const fetchCandidates = async (jobId) => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(`http://127.0.0.1:4000/api/jobs/${jobId}/candidates`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.status === "success") {
        setCandidates(response.data.candidates);
      }
    } catch (err) {
      setError("Failed to retrieve candidate lists.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await axios.post(
        "http://127.0.0.1:4000/api/jobs",
        {
          title: newTitle,
          description: newJd,
          required_experience: reqExp,
          required_education: reqEdu
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.status === "success") {
        setNewTitle("");
        setNewJd("");
        fetchJobs();
        setSelectedJobId(response.data.job.id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create job posting.");
    }
  };

  const handleScreenResumes = async (e) => {
    e.preventDefault();
    if (uploadFiles.length === 0) return;
    
    setScreenLoading(true);
    setScreenSuccess("");
    setError("");

    const formData = new FormData();
    for (const file of uploadFiles) {
      formData.append("resumes", file);
    }

    try {
      const response = await axios.post(
        `http://127.0.0.1:4000/api/jobs/${selectedJobId}/screen`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.status === "success") {
        setScreenSuccess(response.data.message);
        setUploadFiles([]);
        fetchCandidates(selectedJobId);
      } else {
        setError("Inference processing error.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Resume upload failed.");
    } finally {
      setScreenLoading(false);
    }
  };

  const handleCandidateClick = async (candId) => {
    try {
      const response = await axios.get(`http://127.0.0.1:4000/api/candidates/${candId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.status === "success") {
        setActiveCandidate(response.data.candidate);
      }
    } catch (err) {
      console.error("Error retrieving candidate details:", err);
    }
  };

  const handleCheckboxClick = (e, cand) => {
    e.stopPropagation();
    if (checkboxSelection.some(x => x.id === cand.id)) {
      setCheckboxSelection(checkboxSelection.filter(x => x.id !== cand.id));
    } else {
      if (checkboxSelection.length < 2) {
        setCheckboxSelection([...checkboxSelection, cand]);
      } else {
        // Swap first element
        setCheckboxSelection([checkboxSelection[1], cand]);
      }
    }
  };

  const triggerCompare = () => {
    if (checkboxSelection.length === 2) {
      setSelectedCandidates(checkboxSelection);
      setActiveTab("compare");
    }
  };

  // Filter lists based on search
  const filteredCandidates = candidates.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.skills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      
      {/* Visual Analytics Metrics */}
      <div className="dashboard-stats">
        <div className="glass-panel stat-card stat-card-1">
          <div className="stat-icon"><FileSignature size={22} /></div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", textTransform: "uppercase" }}>Total Positions</div>
            <div style={{ fontSize: "1.5rem", fontWeight: "800" }}>{jobs.length}</div>
          </div>
        </div>
        <div className="glass-panel stat-card stat-card-2">
          <div className="stat-icon"><ChevronRight size={22} /></div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", textTransform: "uppercase" }}>Screened Profiles</div>
            <div style={{ fontSize: "1.5rem", fontWeight: "800" }}>{candidates.length}</div>
          </div>
        </div>
        <div className="glass-panel stat-card stat-card-3">
          <div className="stat-icon"><UserCheck size={22} /></div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", textTransform: "uppercase" }}>Avg Match Fit</div>
            <div style={{ fontSize: "1.5rem", fontWeight: "800" }}>
              {candidates.length > 0 ? `${(candidates.reduce((a, b) => a + b.fit_score, 0) / candidates.length).toFixed(0)}%` : "0%"}
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Left Side: Screening & Rankings */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          
          {/* Job Selection Drawer */}
          <div className="glass-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: "1.15rem", fontWeight: "600", fontFamily: "var(--font-heading)" }}>Select Job Position</h3>
              <span style={{ fontSize: "0.75rem", color: "var(--text-tertiary)" }}>{jobs.length} roles found</span>
            </div>
            
            <select
              className="input-field"
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              style={{ cursor: "pointer", fontWeight: "600" }}
            >
              <option value="" disabled>Choose an active role...</option>
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
          </div>

          {/* Batch Screen Uploader */}
          {selectedJobId && (
            <div className="glass-panel">
              <h3 style={{ fontSize: "1.15rem", fontWeight: "600", fontFamily: "var(--font-heading)", marginBottom: "1.25rem" }}>
                Screen Batch Resumes
              </h3>

              {screenSuccess && (
                <div style={{ background: "rgba(34, 197, 94, 0.08)", color: "var(--success)", padding: "0.75rem", borderRadius: "var(--radius-sm)", fontSize: "0.8rem", border: "1px solid rgba(34,197,94,0.2)", marginBottom: "1rem" }}>
                  {screenSuccess}
                </div>
              )}

              <form onSubmit={handleScreenResumes} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div className="file-dropzone" onClick={() => document.getElementById("batch-file-input").click()}>
                  <input
                    id="batch-file-input"
                    type="file"
                    accept=".pdf,.txt"
                    multiple
                    onChange={(e) => setUploadFiles(Array.from(e.target.files))}
                    style={{ display: "none" }}
                  />
                  <div className="file-dropzone-icon">
                    <UploadCloud size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: "0.85rem", fontWeight: "600", display: "block" }}>
                      {uploadFiles.length > 0 ? `${uploadFiles.length} Resumes Selected` : "Select or Drop Resumes (PDF/TXT)"}
                    </span>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>
                      Process up to 10 resumes simultaneously
                    </span>
                  </div>
                </div>

                {uploadFiles.length > 0 && (
                  <div style={{ background: "var(--bg-tertiary)", padding: "0.75rem", borderRadius: "var(--radius-xs)" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-secondary)", marginBottom: "0.25rem" }}>Selected Files:</div>
                    <ul style={{ fontSize: "0.7rem", color: "var(--text-tertiary)", listStyleType: "none", paddingLeft: 0 }}>
                      {uploadFiles.map((f, i) => <li key={i}>📄 {f.name}</li>)}
                    </ul>
                  </div>
                )}

                <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "0.8rem" }} disabled={screenLoading || uploadFiles.length === 0}>
                  {screenLoading ? "AI Engine Parsing Resumes..." : "Execute SmartScreen Analysis"}
                </button>
              </form>
            </div>
          )}

          {/* Interactive Candidate Ranked List */}
          {selectedJobId && (
            <div className="glass-panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
                <div>
                  <h3 style={{ fontSize: "1.15rem", fontWeight: "600", fontFamily: "var(--font-heading)" }}>Ranked Candidate Matches</h3>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-tertiary)" }}>Sorted automatically by ensembled probability score</span>
                </div>

                {/* Compare Trigger button */}
                {checkboxSelection.length === 2 && (
                  <button onClick={triggerCompare} className="btn btn-primary" style={{ padding: "0.45rem 1rem", fontSize: "0.75rem" }}>
                    <ArrowRightLeft size={14} /> Compare Selected (2)
                  </button>
                )}
              </div>

              {/* Search Box */}
              <div style={{ position: "relative", marginBottom: "1.25rem" }}>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Search candidates by name or technical skills..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ paddingLeft: "2.75rem" }}
                />
                <Search size={18} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
              </div>

              {loading ? (
                <div style={{ textAlign: "center", padding: "3rem" }}>Loading candidates...</div>
              ) : filteredCandidates.length === 0 ? (
                <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-tertiary)", fontSize: "0.85rem" }}>
                  No candidate profiles screened for this role yet.
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="ranked-table">
                    <thead>
                      <tr>
                        <th style={{ width: "40px" }}>Comp</th>
                        <th>Rank</th>
                        <th>Candidate</th>
                        <th>Exp</th>
                        <th>Education</th>
                        <th>Fit Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCandidates.map((c, index) => {
                        const isChecked = checkboxSelection.some(x => x.id === c.id);
                        return (
                          <tr key={c.id} onClick={() => handleCandidateClick(c.id)} style={{ cursor: "pointer" }}>
                            <td onClick={(e) => handleCheckboxClick(e, c)} style={{ padding: "0.5rem" }}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}} // custom handled by click
                                style={{ width: "16px", height: "16px", cursor: "pointer" }}
                              />
                            </td>
                            <td>
                              <span style={{ fontWeight: "700", color: index === 0 ? "var(--primary)" : "var(--text-secondary)" }}>
                                #{index + 1}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontWeight: "600", color: "var(--text-primary)" }}>{c.name}</div>
                              <div style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "160px" }}>
                                {c.skills.slice(0, 3).join(", ")}
                              </div>
                            </td>
                            <td>{c.experience} Years</td>
                            <td>{c.education}</td>
                            <td>
                              <span className={`badge ${c.fit_score >= 80 ? 'badge-success' : c.fit_score >= 60 ? 'badge-warning' : 'badge-danger'}`} style={{ fontWeight: "700" }}>
                                {c.fit_score.toFixed(0)}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right Side: Create Job OR Detailed Candidate Explainer */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          
          {/* Candidate Detailed Explainability Panel */}
          {activeCandidate ? (
            <div className="glass-panel" style={{ borderLeft: "4px solid var(--primary)", position: "relative" }}>
              {/* Close panel */}
              <button
                onClick={() => setActiveCandidate(null)}
                style={{
                  position: "absolute",
                  top: "1rem",
                  right: "1rem",
                  background: "none",
                  border: "none",
                  color: "var(--text-tertiary)",
                  cursor: "pointer"
                }}
              >
                <X size={18} />
              </button>

              <h3 style={{ fontSize: "1.25rem", fontWeight: "700", marginBottom: "0.25rem" }}>{activeCandidate.name}</h3>
              <p style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", marginBottom: "1.5rem" }}>
                📧 {activeCandidate.email} | 📞 {activeCandidate.phone}
              </p>

              <ExplainabilityCard explainability={activeCandidate.explainability} />

              <hr style={{ border: "none", borderTop: "1px solid var(--border-light)", margin: "1.5rem 0" }} />

              {/* Raw Parsed Document View */}
              <div>
                <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-tertiary)", marginBottom: "0.75rem" }}>
                  Raw Document Text (Parsed Document)
                </h4>
                <div style={{
                  background: "var(--bg-tertiary)",
                  border: "1px solid var(--border-light)",
                  borderRadius: "var(--radius-sm)",
                  padding: "1rem",
                  maxHeight: "220px",
                  overflowY: "auto",
                  fontSize: "0.75rem",
                  lineHeight: "1.5",
                  whiteSpace: "pre-wrap",
                  color: "var(--text-secondary)",
                  fontFamily: "monospace"
                }}>
                  {activeCandidate.resume_text}
                </div>
              </div>
            </div>
          ) : (
            /* Post Job form if no candidate clicked */
            <div className="glass-panel">
              <h3 style={{ fontSize: "1.15rem", fontWeight: "600", fontFamily: "var(--font-heading)", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <PlusCircle size={20} style={{ color: "var(--primary)" }} /> Post New Position
              </h3>

              {error && !selectedJobId && (
                <div style={{ background: "rgba(239, 68, 68, 0.08)", color: "var(--danger)", padding: "0.75rem", borderRadius: "var(--radius-sm)", fontSize: "0.8rem", border: "1px solid rgba(239,68,68,0.2)", marginBottom: "1rem" }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleCreateJob} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div className="form-group">
                  <label>Job Title</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Senior Python Developer"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Job Description Requirements</label>
                  <textarea
                    className="input-field input-textarea"
                    placeholder="Provide skills taxonomy criteria here. E.g. Require 5 years experience with Python, Django, React, AWS, Docker."
                    value={newJd}
                    onChange={(e) => setNewJd(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Required Experience: {reqExp} Years</label>
                  <input
                    type="range"
                    className="range-slider"
                    min="1"
                    max="15"
                    value={reqExp}
                    onChange={(e) => setReqExp(parseInt(e.target.value))}
                  />
                </div>

                <div className="form-group">
                  <label>Target Education Standard</label>
                  <select
                    className="input-field"
                    value={reqEdu}
                    onChange={(e) => setReqEdu(parseInt(e.target.value))}
                  >
                    <option value={1}>High School / Associate</option>
                    <option value={2}>Bachelor's Degree</option>
                    <option value={3}>Master's Degree</option>
                    <option value={4}>PhD / Doctorate</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary" style={{ padding: "0.8rem" }}>
                  Publish Position
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
