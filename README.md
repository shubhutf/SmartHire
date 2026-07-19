# SmartHire: AI-Powered Resume Screening & Candidate Ranking System

SmartHire is a full-stack Machine Learning web application designed to automate resume screening, estimate candidate-job fit, and provide explainable ranking insights.

Recruiters get a centralized dashboard to post job descriptions, batch-upload resume PDFs, and review candidates sorted by ML-based alignment scores. Each score is accompanied by an interactive **Explainable AI (XAI)** report showing the key factors that influenced the prediction. Candidates also have access to a self-service portal where they can evaluate their resume against a job description and receive actionable gap-analysis feedback.

---

## 🏗️ System Architecture

SmartHire implements a decoupled three-tier architecture that provides clear separation of concerns:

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
1. **Frontend Client (React + Vite + Recharts)**: Single Page Application styled with a glassmorphism-inspired UI, dark/light theme support, responsive components, and interactive Recharts visualizations.

2. **Web API Backend (Express.js + SQLite)**: Handles JWT-based authentication, processes uploaded PDFs using `pdf-parse`, manages candidate data with SQLite, and forwards processed information to the Python ML service.

3. **ML Inference Service (Flask + Scikit-Learn)**: Cleans text, extracts skills using a predefined technical skills dictionary, identifies years of experience through regex-based parsing, scales education levels, runs a pre-trained soft-voting classifier, and generates feature contribution explanations inspired by SHAP concepts.

---

## 🧠 ML Pipeline & Feature Engineering

Real candidate-job matching requires structured, multidimensional feature extraction. SmartHire extracts five primary engineered features:

* **TF-IDF Cosine Similarity**: Measures overall textual alignment and keyword similarity between the candidate's resume and the target Job Description (JD).

* **Skills Taxonomy Overlap**: Searches for exact word-boundary matches from a predefined dictionary of 60+ technical skills (languages, frameworks, databases, and DevOps tools). Computes `(Resume Skills ∩ JD Skills) / (Total JD Skills)`.

* **Years of Experience Ratio**: Extracted using regex patterns (e.g. `\d+\+?\s*years\s*exp`) and work-history date ranges (e.g. `2018 - 2022`). Normalizes candidate experience against the job requirement.

* **Education Rank Ratio**: Maps education levels into standardized categories: PhD (`4`), Master's (`3`), Bachelor's (`2`), High School (`1`).

* **Seniority Mismatch**: Measures experience gaps to reduce scores for candidates whose experience is significantly below the job requirement.

### Ensemble Classifier & Evaluation

SmartHire trains both a **Logistic Regression** and a **Random Forest Classifier** using a synthetic dataset created for training and evaluation. The models are evaluated using 5-Fold Stratified Cross-Validation.

* **Logistic Regression CV Accuracy**: `95.25%`
* **Random Forest CV Accuracy**: `93.62%`
* **Soft-Voting Ensemble (0.4 LR + 0.6 RF)**: Final ensemble model accuracy: **`97.12%`**

---

## 📂 Project Directory Structure

```text
SMARTHIRE/
├── ml/                       # Python Flask ML Service
│   ├── app.py                # Flask API Server (Port 5000)
│   ├── pipeline.py           # Feature extraction & SHAP explainer
│   ├── train.py              # Dataset preparation & ensemble model training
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
│   │   ├── App.jsx               # Main application router
│   │   ├── index.css             # Glassmorphism-inspired custom styles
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
* **⚡ Demo Recruiter**: Instantly logs you into the recruiter dashboard where you can create job postings, upload multiple resumes, review ranked candidates with XAI explanations, and compare shortlisted candidates.

* **⚡ Demo Candidate**: Opens the candidate portal where users can paste job descriptions and upload resumes to evaluate their match and receive improvement suggestions.

---

## 🛡️ License

This project is open-source and licensed under the standard [MIT License](LICENSE).
