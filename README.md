# SmartHire: AI-Powered Resume Screening & Candidate Ranking System

SmartHire is a full-stack, production-grade Machine Learning web application designed to automate resume screening, predict candidate-job fit, and deliver explainable ranking analytics. 

Recruiters get a centralized command center to post job descriptions, batch-upload resume PDFs, and review candidates sorted by ensembled ML alignment probability. Each score is backed by an interactive **Explainable AI (XAI)** report revealing exactly why a candidate scored what they did. Candidates also receive a public, self-service sandbox portal to parse their fit ratio and receive actionable gap-analysis feedback.

---

## 🏗️ System Architecture

SmartHire implements a decoupled three-tier architecture that guarantees structural separation of concerns:

```mermaid
graph TD
    subgraph Client [React + Vite SPA Client]
        A[Recruiter Dashboard]
        B[Candidate Sandbox Portal]
        C[Side-by-Side Comparison]
    end

    subgraph CoreBackend [Express.js API Gateway Server]
        D[JWT Security & Router]
        E[SQLite Unified DB]
        F[File Processor / PDF Parser]
    end

    subgraph MLBackend [Flask Machine Learning Engine]
        G[Curated Skills Taxonomy Extractor]
        H[TF-IDF Cosine Matcher]
        I[Regex Experience Parser]
        J[Voting Ensemble lr + rf]
        K[SHAP-style Feature Impact Explainer]
    end

    Client -->|Port 4000 HTTP / JSON| CoreBackend
    CoreBackend -->|Port 5000 Forwarding| MLBackend
    CoreBackend -->|Read/Write SQLite| E
```

### Core Architecture Components:
1. **Frontend Client (React + Vite + Recharts)**: Single Page Application styled using premium glassmorphism design tokens, micro-hover states, standard theme-switching (dark/light), and custom Recharts visual impact graphs.
2. **Web API backend (Express.js + SQLite)**: Directs session authentication (JWT), parses uploaded PDFs via stream buffers (`pdf-parse`), manages candidate data persistence (relational SQLite), and forwards content to the Python service.
3. **ML Inference Service (Flask + Scikit-Learn)**: Cleans text strings, extracts skills matching a curated technical taxonomy, isolates years of experience via regex date-range and pattern models, scales education tiers, runs a pre-trained soft-voting classifier, and generates mathematical local feature contributions (SHAP-style).

---

## 🧠 ML Pipeline & Feature Engineering

Real candidate-job matching requires structured, multidimensional feature extraction. SmartHire extracts five primary engineered vectors:

* **TF-IDF Cosine Similarity**: Measures overall textual alignment and keyword semantic density between the candidate's resume and target Job Description (JD).
* **Skills Taxonomy Overlap**: Searches for exact word-boundary matches from a curated dictionary of 60+ core tech skills (Languages, frameworks, databases, DevOps tools). Computes `(Resume Skills ∩ JD Skills) / (Total JD Skills)`.
* **Years of Experience Ratio**: Extracted via regex pattern blocks (e.g. `\d+\+?\s*years\s*exp`) and work history date ranges (e.g. `2018 - 2022`). Normalizes candidate experience against required job experience.
* **Education Rank Ratio**: Identifies degrees and standardizes them into levels: PhD (`4`), Master's (`3`), Bachelor's (`2`), High School (`1`).
* **Seniority Mismatch**: Measures experience deficits to penalize candidates who are severely under-qualified for a senior position.

### Ensemble Classifier & Accuracy:
SmartHire trains both a **Logistic Regression** and a **Random Forest Classifier** on a calibrated synthetic dataset, evaluating them via 5-Fold Stratified Cross-Validation:
* **Logistic Regression CV Accuracy**: `95.25%`
* **Random Forest CV Accuracy**: `93.62%`
* **Soft-Voting Ensemble (0.4 LR + 0.6 RF)**: Fits a joint ensembled model achieving a final training accuracy of **`97.12%`**.

---

## 📂 Project Directory Structure

```text
SMARTHIRE/
├── ml/                       # Python Flask ML Service
│   ├── app.py                # Flask API Server (Port 5000)
│   ├── pipeline.py           # Feature extraction & SHAP explainer
│   ├── train.py              # Calibration dataset & ensemble trainer
│   ├── notebook.ipynb        # Jupyter analysis notebook
│   ├── model.joblib          # Serialized voting model pipeline
│   └── requirements.txt      # Python dependencies
├── backend/                  # Node Express Web Backend
│   ├── server.js             # Entry Point API gateway (Port 4000)
│   ├── database.js           # SQLite setup and schema initializers
│   ├── routes.js             # Jobs, candidates, uploads, compare routes
│   ├── auth.js               # JWT registration & session token handlers
│   ├── smarthire.db          # Local SQLite Database file
│   └── package.json          # Node dependencies (bcryptjs, multer, pdf-parse)
├── frontend/                 # React SPA Client
│   ├── src/
│   │   ├── components/       # Custom React Dashboards
│   │   │   ├── AuthScreen.jsx           # Auth entry + 1-Click presets
│   │   │   ├── Navbar.jsx               # Navigation bar & theme switcher
│   │   │   ├── RecruiterDashboard.jsx   # Batch uploads & ranked tables
│   │   │   ├── CandidatePortal.jsx      # Sandbox scan & gap analyser
│   │   │   ├── ComparisonView.jsx       # Side-by-side Recharts charts
│   │   │   └── ExplainabilityCard.jsx   # Recharts waterfall impact bars
│   │   ├── App.jsx           # Client router state manager
│   │   ├── index.css         # Glassmorphic custom CSS property rules
│   │   └── main.jsx          # Vite React bootstrap
│   ├── package.json          # Recharts, Lucide, Axios dependencies
│   └── vite.config.js        # Vite compilation options
├── LICENSE                   # Open-source MIT License
└── README.md                 # System documentation manual
```

---

## ⚡ Setup & Installation

Follow these steps to launch the entire SmartHire application stack locally:

### Prerequisites:
* **Node.js**: v18.0.0 or higher (v24.12.0 recommended)
* **Python**: v3.8.0 or higher (v3.10.11 recommended)

---

### Step 1: Set Up & Launch the ML Backend
1. Open a terminal and navigate to the `/ml` directory:
   ```bash
   cd ml
   ```
2. Install Python requirements:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the model training script to calibrate weights and generate `model.joblib`:
   ```bash
   python train.py
   ```
4. Start the Flask ML inference service (runs on `http://127.0.0.1:5000`):
   ```bash
   python app.py
   ```

---

### Step 2: Set Up & Launch the Core Node Backend
1. Open a new terminal and navigate to the `/backend` directory:
   ```bash
   cd backend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Start the Express API gateway (runs on `http://127.0.0.1:4000`, automatically creates and updates `smarthire.db`):
   ```bash
   node server.js
   ```

---

### Step 3: Set Up & Launch the React Client
1. Open a third terminal and navigate to the `/frontend` directory:
   ```bash
   cd frontend
   ```
2. Install client dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Start the Vite React client development server (runs on `http://localhost:5173/`):
   ```bash
   npm run dev
   ```

---

## ⚡ Interactive Testing Presets

To make evaluation frictionless, the **Auth Screen** contains **1-Click Interactive Presets** at the bottom of the form:
* **⚡ Demo Recruiter**: Instantly logs you into the recruiter dashboard where you can publish positions, drag-and-drop batch resume files, click rows to review ensembled XAI bars, and select candidates to compare.
* **⚡ Demo Candidate**: Accesses the public candidate sandbox where you can paste Job Descriptions and paste/upload resumes to analyze matching gaps and receive recommendations.

---

## 🛡️ License

This project is open-source and licensed under the standard [MIT License](LICENSE).
