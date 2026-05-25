const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const DB_PATH = path.join(__dirname, "smarthire.db");

// Initialize database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error("Failed to connect to SQLite database:", err.message);
  } else {
    console.log("Connected to SQLite database at:", DB_PATH);
  }
});

// Helper functions wrapping SQLite queries in Promises for clean async/await syntax
const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Initialize database schema
const initializeDatabase = async () => {
  try {
    // 1. Users Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT CHECK(role IN ('recruiter', 'candidate')) NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Jobs Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        required_experience INTEGER DEFAULT 3,
        required_education INTEGER DEFAULT 2, -- 1: High School, 2: Bachelor, 3: Master, 4: PhD
        recruiter_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (recruiter_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 3. Candidates Table
    // This table holds structured metrics AND the raw resume text (mimicking a MongoDB document store)
    await dbRun(`
      CREATE TABLE IF NOT EXISTS candidates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        skills TEXT, -- Serialized JSON array of matched skills
        experience INTEGER DEFAULT 0,
        education TEXT, -- Friendly name (e.g. Master's Degree)
        fit_score REAL DEFAULT 0.0,
        explainability TEXT, -- Serialized JSON containing SHAP contributions
        resume_text TEXT, -- Raw text parsed from resume PDF/Document (the doc-store role)
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
      )
    `);

    console.log("Database schema initialized successfully.");
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
};

// Auto-run schema initialization
initializeDatabase();

module.exports = {
  db,
  dbRun,
  dbGet,
  dbAll,
};
