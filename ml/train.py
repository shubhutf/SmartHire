import os
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, VotingClassifier

def generate_synthetic_data(n_samples=500):
    """
    Generates a high-quality synthetic dataset of candidate applications
    to train and calibrate our Logistic Regression and Random Forest models.
    """
    np.random.seed(42)
    
    # 1. Cosine similarity: random uniform between 0.05 and 0.70
    cos_sim = np.random.uniform(0.05, 0.70, n_samples)
    
    # 2. Skills overlap: random uniform between 0.0 and 1.0
    skills_overlap = np.random.uniform(0.0, 1.0, n_samples)
    
    # 3. Experience ratio: candidate_exp / required_exp
    exp_ratio = np.random.uniform(0.2, 2.0, n_samples)
    
    # 4. Education ratio: candidate_edu / required_edu
    edu_ratio = np.random.uniform(0.5, 2.0, n_samples)
    
    # 5. Seniority mismatch: positive penalty if experience ratio < 1.0
    seniority_mismatch = np.array([max(0.0, 3.0 - (ratio * 3.0)) for ratio in exp_ratio])
    
    # Create DataFrame
    df = pd.DataFrame({
        "cosine_similarity": cos_sim,
        "skills_overlap": skills_overlap,
        "experience_ratio": exp_ratio,
        "education_ratio": edu_ratio,
        "seniority_mismatch": seniority_mismatch
    })
    
    # Generate ground truth 'fit' label (1 = fit, 0 = no)
    # Fit criteria: weighted combination of features
    score = (
        cos_sim * 25 + 
        skills_overlap * 40 + 
        np.clip(exp_ratio, 0, 1.2) * 20 - 
        seniority_mismatch * 3 + 
        np.clip(edu_ratio, 0, 1.2) * 15
    )
    
    # Standardize score to 0 - 100 range
    score_min, score_max = score.min(), score.max()
    normalized_score = 100 * (score - score_min) / (score_max - score_min)
    
    # Threshold for 'fit' at 65% fit probability
    df["fit"] = (normalized_score >= 65).astype(int)
    
    return df

def train_and_save_model():
    print("Generating training dataset...")
    df = generate_synthetic_data(800)
    
    X = df[["cosine_similarity", "skills_overlap", "experience_ratio", "education_ratio", "seniority_mismatch"]]
    y = df["fit"]
    
    print(f"Dataset summary: Labeled {y.sum()} fit candidates out of {len(y)} total profiles.")
    
    # 1. Initialize models
    lr = LogisticRegression(random_state=42, C=1.0)
    rf = RandomForestClassifier(random_state=42, n_estimators=100, max_depth=5)
    
    # 2. Perform cross-validation
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    
    lr_scores = cross_val_score(lr, X, y, cv=cv, scoring='accuracy')
    rf_scores = cross_val_score(rf, X, y, cv=cv, scoring='accuracy')
    
    print(f"Logistic Regression 5-fold CV Accuracy: {lr_scores.mean():.4f} (+/- {lr_scores.std():.4f})")
    print(f"Random Forest 5-fold CV Accuracy: {rf_scores.mean():.4f} (+/- {rf_scores.std():.4f})")
    
    # 3. Create soft-voting ensemble
    ensemble = VotingClassifier(
        estimators=[('lr', lr), ('rf', rf)],
        voting='soft',
        weights=[0.4, 0.6]
    )
    
    print("Fitting ensemble model on full dataset...")
    ensemble.fit(X, y)
    
    # Validate final fit accuracy
    train_acc = ensemble.score(X, y)
    print(f"Ensemble Model Final Training Accuracy: {train_acc:.4f}")
    
    # 4. Serialize models
    model_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(model_dir, "model.joblib")
    
    # Save both models and feature scale params
    model_data = {
        "model": ensemble,
        "features": list(X.columns),
        "logistic_coefficients": ensemble.named_estimators_['lr'].coef_[0].tolist(),
        "random_forest_importances": ensemble.named_estimators_['rf'].feature_importances_.tolist(),
        "training_accuracy": float(train_acc),
        "cv_lr_accuracy": float(lr_scores.mean()),
        "cv_rf_accuracy": float(rf_scores.mean())
    }
    
    joblib.dump(model_data, model_path)
    print(f"Model successfully saved to: {model_path}")
    
    # Generate text log for recordkeeping
    log_path = os.path.join(model_dir, "model_training_summary.txt")
    with open(log_path, "w") as f:
        f.write("SMARTHIRE ML ENSEMBLE TRAINING LOG\n")
        f.write("==================================\n")
        f.write(f"Training Samples: {len(df)}\n")
        f.write(f"Fit Candidate Count: {y.sum()} ({y.sum()/len(y)*100:.1f}%)\n\n")
        f.write("CROSS-VALIDATION RESULTS (5-Fold Strategy):\n")
        f.write(f"- Logistic Regression: {lr_scores.mean()*100:.2f}% accuracy\n")
        f.write(f"- Random Forest: {rf_scores.mean()*100:.2f}% accuracy\n\n")
        f.write("ENSEMBLE HYPERPARAMETERS:\n")
        f.write("- Model type: Soft-Voting Classifier\n")
        f.write("- Weighted Ensembling: 40% Logistic Regression / 60% Random Forest\n")
        f.write(f"- Final Full Training Set Accuracy: {train_acc*100:.2f}%\n")
        
    print(f"Metrics log saved to: {log_path}")

if __name__ == "__main__":
    train_and_save_model()
