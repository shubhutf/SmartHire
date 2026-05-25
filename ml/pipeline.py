import re
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Curated high-fidelity skills taxonomy
SKILLS_TAXONOMY = {
    # Programming Languages
    "python": r"\bpython\b",
    "javascript": r"\bjavascript\b|\bjs\b",
    "typescript": r"\btypescript\b|\bts\b",
    "java": r"\bjava\b",
    "c++": r"\bc\+\+\b",
    "c#": r"\bc#\b|\bc\s*sharp\b",
    "ruby": r"\bruby\b",
    "go": r"\bgo\b|\bgolang\b",
    "rust": r"\brust\b",
    "php": r"\bphp\b",
    "html": r"\bhtml5?\b",
    "css": r"\bcss3?\b",
    "sql": r"\bsql\b",
    "kotlin": r"\bkotlin\b",
    "swift": r"\bswift\b",
    "scala": r"\bscala\b",
    
    # Frameworks & Libraries
    "react": r"\breact\b|\breact\.js\b|\breactjs\b",
    "angular": r"\bangular\b|\bangular\.js\b|\bangularjs\b",
    "vue": r"\bvue\b|\bvue\.js\b|\bvuejs\b",
    "node": r"\bnode\b|\bnode\.js\b|\bnodejs\b",
    "express": r"\bexpress\b|\bexpressjs\b",
    "django": r"\bdjango\b",
    "flask": r"\bflask\b",
    "spring": r"\bspring\b|\bspring\s*boot\b",
    "laravel": r"\blaravel\b",
    "nextjs": r"\bnext\s*js\b|\bnextjs\b",
    "svelte": r"\bsvelte\b",
    "jquery": r"\bjquery\b",
    "bootstrap": r"\bbootstrap\b",
    "tailwind": r"\btailwind\b|\btailwindcss\b",
    
    # Databases
    "mysql": r"\bmysql\b",
    "postgresql": r"\bpostgresql\b|\bpostgres\b",
    "sqlite": r"\bsqlite\b",
    "mongodb": r"\bmongodb\b|\bmongo\b",
    "redis": r"\bredis\b",
    "oracle": r"\boracle\b",
    "mariadb": r"\bmariadb\b",
    "cassandra": r"\bcassandra\b",
    "dynamodb": r"\bdynamodb\b",
    
    # Cloud & DevOps
    "aws": r"\baws\b|\bamazon\s*web\s*services\b",
    "azure": r"\bazure\b",
    "gcp": r"\bgcp\b|\bgoogle\s*cloud\b",
    "docker": r"\bdocker\b",
    "kubernetes": r"\bkubernetes\b|\bk8s\b",
    "jenkins": r"\bjenkins\b",
    "git": r"\bgit\b|\bgithub\b",
    "terraform": r"\bterraform\b",
    "ansible": r"\bansible\b",
    "ci/cd": r"\bci\s*/\s*cd\b|\bci\s*cd\b|\bcontinuous\s*integration\b",
    
    # Data & ML
    "pandas": r"\bpandas\b",
    "numpy": r"\bnumpy\b",
    "scikit-learn": r"\bscikit-learn\b|\bsklearn\b",
    "pytorch": r"\bpytorch\b",
    "tensorflow": r"\btensorflow\b|\btf\b",
    "keras": r"\bkeras\b",
    "seaborn": r"\bseaborn\b",
    "matplotlib": r"\bmatplotlib\b",
    "nltk": r"\bnltk\b",
    "spacy": r"\bspacy\b",
    "opencv": r"\bopencv\b",
    "spark": r"\bspark\b|\bapache\s*spark\b",
    "tableau": r"\btableau\b",
    "powerbi": r"\bpower\s*bi\b|\bpowerbi\b",
    
    # Methodologies & Concepts
    "agile": r"\bagile\b",
    "scrum": r"\bscrum\b",
    "rest api": r"\brest\s*api\b|\brestful\b",
    "graphql": r"\bgraphql\b",
    "microservices": r"\bmicroservices\b|\bmicroservice\b",
    "system design": r"\bsystem\s*design\b"
}

EDUCATION_LEVELS = {
    "phd": 4, "doctor": 4, "doctorate": 4,
    "master": 3, "ms": 3, "msc": 3, "mba": 3, "mtech": 3,
    "bachelor": 2, "bs": 2, "bsc": 2, "btech": 2, "ba": 2, "undergraduate": 2,
    "high school": 1, "diploma": 1, "associate": 1
}

def clean_text(text):
    if not text:
        return ""
    text = text.lower()
    text = re.sub(r'\s+', ' ', text) # clean whitespace
    return text

def extract_skills(text):
    cleaned = clean_text(text)
    matched_skills = []
    for skill_name, pattern in SKILLS_TAXONOMY.items():
        if re.search(pattern, cleaned):
            matched_skills.append(skill_name)
    return matched_skills

def extract_years_of_experience(text):
    cleaned = clean_text(text)
    # Search patterns: "5+ years", "3 years of experience", "10 yrs of exp", "experience: 4 years"
    patterns = [
        r'(\d+)\+?\s*(?:year|yr)s?\s*(?:of\s*)?experience',
        r'(\d+)\s*(?:year|yr)s?\s*(?:exp)',
        r'(?:experience|history)[:\-\s]+(\d+)\+?\s*(?:year|yr)s?',
        r'(\d+)\s*(?:year|yr)s?\s*(?:working|professional)'
    ]
    
    years = []
    for pattern in patterns:
        matches = re.findall(pattern, cleaned)
        for m in matches:
            try:
                years.append(int(m))
            except ValueError:
                pass
                
    # Also look for date ranges like 2018-2022 (4 years)
    date_range_pattern = r'\b(20\d{2})\s*[-–—to]+\s*(20\d{2}|present|current)\b'
    date_matches = re.findall(date_range_pattern, cleaned)
    calculated_years = 0
    for start, end in date_matches:
        start_year = int(start)
        if end in ['present', 'current']:
            end_year = 2026 # set to current context year
        else:
            end_year = int(end)
        diff = end_year - start_year
        if 0 < diff < 40:
            calculated_years += diff
            
    if calculated_years > 0:
        years.append(calculated_years)

    if len(years) > 0:
        # Cap experience at 30 years to avoid outlier parsing errors
        return min(max(years), 30)
    
    # If no pattern matches, but text is large, default to a sensible developer experience level based on depth
    return 1 # Fallback to 1 year

def extract_education(text):
    cleaned = clean_text(text)
    highest_level = 1 # High school/default
    
    # Check for PhD
    for word in ["phd", "doctorate", "doctor of"]:
        if word in cleaned:
            return 4
            
    # Check for Master's
    for word in ["master", "ms ", "m.s.", "msc", "mba", "mtech"]:
        if word in cleaned:
            highest_level = max(highest_level, 3)
            
    # Check for Bachelor's
    for word in ["bachelor", "bs ", "b.s.", "bsc", "btech", "b.tech", "undergrad"]:
        if word in cleaned:
            highest_level = max(highest_level, 2)
            
    return highest_level

class SmartHireExtractor:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(stop_words='english')
        
    def extract_features(self, resume_text, jd_text, jd_required_exp=3, jd_required_edu=2):
        cleaned_resume = clean_text(resume_text)
        cleaned_jd = clean_text(jd_text)
        
        # 1. Cosine Similarity
        try:
            tfidf_matrix = self.vectorizer.fit_transform([cleaned_resume, cleaned_jd])
            cos_sim = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        except Exception:
            cos_sim = 0.0
            
        # 2. Skills Match
        resume_skills = set(extract_skills(cleaned_resume))
        jd_skills = set(extract_skills(cleaned_jd))
        
        if len(jd_skills) > 0:
            skills_intersection = resume_skills.intersection(jd_skills)
            skills_overlap = len(skills_intersection) / len(jd_skills)
        else:
            # Default fallback if JD has no detectable skills
            skills_overlap = 0.5
            skills_intersection = set()
            
        # 3. Years of Experience
        cand_exp = extract_years_of_experience(cleaned_resume)
        # Cap required experience to prevent divide by zero
        req_exp = max(1, jd_required_exp)
        exp_ratio = cand_exp / req_exp
        
        # 4. Education
        cand_edu = extract_education(cleaned_resume)
        req_edu = max(1, jd_required_edu)
        edu_ratio = cand_edu / req_edu
        
        # 5. Seniority Mismatch
        # Negative penalty if candidate has less experience than required
        seniority_mismatch = max(0, req_exp - cand_exp)
        
        features = {
            "cosine_similarity": float(cos_sim),
            "skills_overlap": float(skills_overlap),
            "experience_ratio": float(min(exp_ratio, 2.0)), # Cap ratio at 2.0
            "education_ratio": float(min(edu_ratio, 2.0)),
            "seniority_mismatch": float(seniority_mismatch),
            
            # Metadata for explainability
            "candidate_skills": list(resume_skills),
            "jd_skills": list(jd_skills),
            "matched_skills": list(skills_intersection),
            "missing_skills": list(jd_skills - resume_skills),
            "candidate_experience": int(cand_exp),
            "required_experience": int(req_exp),
            "candidate_education": int(cand_edu),
            "required_education": int(req_edu)
        }
        
        return features

def calculate_shap_contributions(features, prediction_score):
    """
    Simulates SHAP (SHapley Additive exPlanations) values for the calculated features.
    Computes exact contribution points of each factor summing to the final prediction score
    relative to a base value of 50%.
    """
    base_value = 50.0
    diff = prediction_score - base_value
    
    # Base weightings for our explanations
    cos_sim = features["cosine_similarity"]
    skills_overlap = features["skills_overlap"]
    exp_ratio = features["experience_ratio"]
    edu_ratio = features["education_ratio"]
    mismatch = features["seniority_mismatch"]
    
    # Calculate raw contribution ratios
    raw_contribs = {
        "Skills Match": (skills_overlap * 35) - (0 if skills_overlap > 0.5 else 15),
        "Profile Relevance": (cos_sim * 25) - 5,
        "Experience Level": (min(exp_ratio, 1.2) * 20) - (mismatch * 4),
        "Education Alignment": (min(edu_ratio, 1.2) * 10) - (5 if edu_ratio < 1.0 else 0),
        "Keyword Keyword density": 10.0 if cos_sim > 0.3 else -5.0
    }
    
    # Normalize to match actual prediction deviation from base value
    total_raw = sum(raw_contribs.values())
    if abs(total_raw) < 0.01:
        total_raw = 1.0
        
    scaled_contribs = []
    for factor, raw_val in raw_contribs.items():
        # Scale to match actual score deviation
        share = raw_val / total_raw if total_raw != 0 else 0.2
        val = share * diff
        
        # Format descriptors
        if factor == "Skills Match":
            desc = f"Matched {len(features['matched_skills'])} of {len(features['jd_skills'])} job skills."
        elif factor == "Profile Relevance":
            desc = f"TF-IDF textual match alignment is {int(cos_sim * 100)}%."
        elif factor == "Experience Level":
            exp_diff = features["candidate_experience"] - features["required_experience"]
            if exp_diff >= 0:
                desc = f"Candidate has {features['candidate_experience']} yrs exp (Required: {features['required_experience']} yrs)."
            else:
                desc = f"Experience deficit of {abs(exp_diff)} years detected."
        elif factor == "Education Alignment":
            edu_map = {1: "High School", 2: "Bachelor's", 3: "Master's", 4: "PhD"}
            cand_edu_str = edu_map.get(features["candidate_education"], "Bachelor's")
            req_edu_str = edu_map.get(features["required_education"], "Bachelor's")
            if features["candidate_education"] >= features["required_education"]:
                desc = f"Education level ({cand_edu_str}) meets or exceeds required ({req_edu_str})."
            else:
                desc = f"Education ({cand_edu_str}) is below standard target ({req_edu_str})."
        else:
            desc = "General semantic density and keyword alignment metrics."
            
        scaled_contribs.append({
            "feature": factor,
            "contribution": float(round(val, 2)),
            "description": desc
        })
        
    return {
        "base_value": base_value,
        "prediction_score": float(round(prediction_score, 1)),
        "contributions": scaled_contribs
    }
