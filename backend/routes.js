const express = require("express");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const axios = require("axios");
const { dbGet, dbAll, dbRun } = require("./database");
const { authenticateToken } = require("./auth");

const router = express.Router();

// Configure Multer for file uploads (storing files in memory as buffers)
const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter(req, file, cb) {
    if (!file.originalname.match(/\.(pdf|txt)$/)) {
      return cb(new Error("Please upload a PDF or plain text file."));
    }
    cb(undefined, true);
  },
});

// Flask ML Service Endpoint
const FLASK_URL = process.env.FLASK_URL || "http://127.0.0.1:5000";

// Helper: Extract contact info using regular expressions
const extractContactDetails = (text) => {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
  const phoneRegex = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;

  const emailMatch = text.match(emailRegex);
  const phoneMatch = text.match(phoneRegex);

  // Fallback candidate name extraction: get first non-empty line (capped to 4 words)
  const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  let name = "Anonymous Candidate";
  if (lines.length > 0) {
    const candidateName = lines[0].replace(/[^a-zA-Z\s]/g, ""); // clean non-alpha
    if (candidateName && candidateName.split(/\s+/).length <= 4) {
      name = candidateName;
    }
  }

  return {
    name,
    email: emailMatch ? emailMatch[0] : "not-found@smarthire.ai",
    phone: phoneMatch ? phoneMatch[0] : "Not Provided",
  };
};

/* ==========================================================================
   1. JOB POSTINGS ROUTING
   ========================================================================== */

// Create a new job listing
router.post("/jobs", authenticateToken, async (req, res) => {
  if (req.user.role !== "recruiter") {
    return res.status(403).json({ status: "error", message: "Only recruiters can create job listings." });
  }

  const { title, description, required_experience, required_education } = req.body;

  if (!title || !description) {
    return res.status(400).json({ status: "error", message: "Title and description are required." });
  }

  try {
    const result = await dbRun(
      "INSERT INTO jobs (title, description, required_experience, required_education, recruiter_id) VALUES (?, ?, ?, ?, ?)",
      [
        title,
        description,
        parseInt(required_experience || 3),
        parseInt(required_education || 2),
        req.user.id,
      ]
    );

    const newJob = await dbGet("SELECT * FROM jobs WHERE id = ?", [result.id]);

    return res.status(201).json({
      status: "success",
      message: "Job posting created successfully.",
      job: newJob,
    });
  } catch (error) {
    console.error("Create job error:", error);
    return res.status(500).json({ status: "error", message: "Failed to create job posting." });
  }
});

// List all jobs
router.get("/jobs", async (req, res) => {
  try {
    const jobs = await dbAll("SELECT jobs.*, users.username as recruiter_name FROM jobs JOIN users ON jobs.recruiter_id = users.id ORDER BY jobs.created_at DESC");
    return res.json({ status: "success", jobs });
  } catch (error) {
    console.error("List jobs error:", error);
    return res.status(500).json({ status: "error", message: "Failed to retrieve job listings." });
  }
});

// Fetch detailed job posting
router.get("/jobs/:id", async (req, res) => {
  try {
    const job = await dbGet("SELECT * FROM jobs WHERE id = ?", [req.params.id]);
    if (!job) {
      return res.status(404).json({ status: "error", message: "Job posting not found." });
    }
    return res.json({ status: "success", job });
  } catch (error) {
    console.error("Get job details error:", error);
    return res.status(500).json({ status: "error", message: "Failed to retrieve job details." });
  }
});

/* ==========================================================================
   2. RESUME UPLOADS & SCREENING PIPELINE
   ========================================================================== */

// Batch upload and screen resumes against a specific job
router.post("/jobs/:jobId/screen", authenticateToken, upload.array("resumes", 10), async (req, res) => {
  if (req.user.role !== "recruiter") {
    return res.status(403).json({ status: "error", message: "Only recruiters can screen resumes." });
  }

  const { jobId } = req.params;

  try {
    // 1. Validate Job Posting
    const job = await dbGet("SELECT * FROM jobs WHERE id = ?", [jobId]);
    if (!job) {
      return res.status(404).json({ status: "error", message: "Target job listing not found." });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ status: "error", message: "No resume files uploaded." });
    }

    const results = [];
    const errors = [];

    // 2. Process each file in the batch
    for (const file of req.files) {
      try {
        let text = "";
        
        // Extract text depending on file type
        if (file.mimetype === "text/plain") {
          text = file.buffer.toString("utf8");
        } else {
          // Parse PDF
          const parsedPdf = await pdfParse(file.buffer);
          text = parsedPdf.text;
        }

        if (!text || text.trim().length < 50) {
          errors.push({ filename: file.originalname, reason: "Text extraction resulted in empty or insufficient content." });
          continue;
        }

        // 3. Extract candidate metadata from resume text
        const contactInfo = extractContactDetails(text);

        // Override name with filename prefix if it's generic
        if (contactInfo.name === "Anonymous Candidate") {
          const friendlyName = file.originalname.split(".")[0].replace(/[-_]/g, " ");
          contactInfo.name = friendlyName.charAt(0).toUpperCase() + friendlyName.slice(1);
        }

        // 4. Hit Flask ML Inference Service
        console.log(`Forwarding candidate "${contactInfo.name}" to ML Service for analysis...`);
        const mlResponse = await axios.post(`${FLASK_URL}/inference`, {
          resume_text: text,
          jd_text: job.description,
          required_experience: job.required_experience,
          required_education: job.required_education,
        });

        const mlData = mlResponse.data;

        if (mlData.status !== "success") {
          errors.push({ filename: file.originalname, reason: "ML Inference failure." });
          continue;
        }

        // 5. Save structured metrics and unstructured resume to database
        const eduMap = { 1: "High School", 2: "Bachelor's", 3: "Master's", 4: "PhD" };
        const candEduStr = eduMap[mlData.features.candidate_education] || "Bachelor's";

        const dbResult = await dbRun(
          `INSERT INTO candidates 
          (job_id, name, email, phone, skills, experience, education, fit_score, explainability, resume_text) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            jobId,
            contactInfo.name,
            contactInfo.email,
            contactInfo.phone,
            JSON.stringify(mlData.features.matched_skills),
            mlData.features.candidate_experience,
            candEduStr,
            mlData.fit_score,
            JSON.stringify(mlData.explainability),
            text,
          ]
        );

        results.push({
          candidateId: dbResult.id,
          name: contactInfo.name,
          email: contactInfo.email,
          fit_score: mlData.fit_score,
          skills: mlData.features.matched_skills,
          experience: mlData.features.candidate_experience,
          education: candEduStr,
        });

      } catch (fileErr) {
        console.error(`Error processing file ${file.originalname}:`, fileErr.message);
        errors.push({
          filename: file.originalname,
          reason: fileErr.response?.data?.message || fileErr.message,
        });
      }
    }

    return res.json({
      status: "success",
      message: `Processed ${results.length} resumes successfully. ${errors.length} failures.`,
      processed_count: results.length,
      failed_count: errors.length,
      candidates: results,
      errors,
    });

  } catch (error) {
    console.error("Screening route error:", error);
    return res.status(500).json({ status: "error", message: "Resume screening pipeline failed." });
  }
});

// Fetch sorted ranked candidate listings for a specific job
router.get("/jobs/:jobId/candidates", authenticateToken, async (req, res) => {
  const { jobId } = req.params;

  try {
    const candidates = await dbAll(
      "SELECT id, name, email, phone, skills, experience, education, fit_score FROM candidates WHERE job_id = ? ORDER BY fit_score DESC",
      [jobId]
    );

    // Deserialize skills arrays before returning
    const formatted = candidates.map(c => ({
      ...c,
      skills: JSON.parse(c.skills || "[]"),
    }));

    return res.json({ status: "success", candidates: formatted });
  } catch (error) {
    console.error("Get candidates error:", error);
    return res.status(500).json({ status: "error", message: "Failed to retrieve job candidates." });
  }
});

// Fetch detailed candidate overview
router.get("/candidates/:id", authenticateToken, async (req, res) => {
  try {
    const candidate = await dbGet("SELECT * FROM candidates WHERE id = ?", [req.params.id]);
    if (!candidate) {
      return res.status(404).json({ status: "error", message: "Candidate profile not found." });
    }

    const formatted = {
      ...candidate,
      skills: JSON.parse(candidate.skills || "[]"),
      explainability: JSON.parse(candidate.explainability || "{}"),
    };

    return res.json({ status: "success", candidate: formatted });
  } catch (error) {
    console.error("Get candidate details error:", error);
    return res.status(500).json({ status: "error", message: "Failed to retrieve candidate information." });
  }
});

// Side-by-side Candidate Comparison endpoint
router.post("/candidates/compare", authenticateToken, async (req, res) => {
  const { candidateIds } = req.body;

  if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length !== 2) {
    return res.status(400).json({ status: "error", message: "Exactly two candidate IDs must be provided for comparison." });
  }

  try {
    const [cand1, cand2] = await Promise.all([
      dbGet("SELECT * FROM candidates WHERE id = ?", [candidateIds[0]]),
      dbGet("SELECT * FROM candidates WHERE id = ?", [candidateIds[1]]),
    ]);

    if (!cand1 || !cand2) {
      return res.status(404).json({ status: "error", message: "One or both candidate profiles could not be found." });
    }

    const formatted = [cand1, cand2].map(c => ({
      ...c,
      skills: JSON.parse(c.skills || "[]"),
      explainability: JSON.parse(c.explainability || "{}"),
    }));

    return res.json({ status: "success", comparison: formatted });
  } catch (error) {
    console.error("Compare error:", error);
    return res.status(500).json({ status: "error", message: "Failed to build comparison profile." });
  }
});

/* ==========================================================================
   3. CANDIDATE SANDBOX & PUBLIC SELF-SERVICE API
   ========================================================================== */

// Sandbox resume scanner (Stateless - does not require authentication)
router.post("/sandbox/scan", upload.single("resume"), async (req, res) => {
  const { jd_text, required_experience, required_education } = req.body;
  let resumeText = req.body.resume_text;

  if (!jd_text) {
    return res.status(400).json({ status: "error", message: "Target Job Description text is required." });
  }

  try {
    // If a file was uploaded, parse it. Otherwise, use the pasted text.
    if (req.file) {
      if (req.file.mimetype === "text/plain") {
        resumeText = req.file.buffer.toString("utf8");
      } else {
        const parsedPdf = await pdfParse(req.file.buffer);
        resumeText = parsedPdf.text;
      }
    }

    if (!resumeText || resumeText.trim().length < 50) {
      return res.status(400).json({ status: "error", message: "Please provide a valid resume file or paste your resume text." });
    }

    // Direct relay to Flask inference
    console.log("Forwarding sandbox resume check to ML Service...");
    const mlResponse = await axios.post(`${FLASK_URL}/inference`, {
      resume_text: resumeText,
      jd_text,
      required_experience: parseInt(required_experience || 3),
      required_education: parseInt(required_education || 2),
    });

    return res.json(mlResponse.data);

  } catch (error) {
    console.error("Sandbox screening error:", error.message);
    const errorMsg = error.response?.data?.message || "Failed to process sandbox candidate fit screening.";
    return res.status(500).json({ status: "error", message: errorMsg });
  }
});

module.exports = router;
