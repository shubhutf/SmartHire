import os
import sys
import joblib
from flask import Flask, request, jsonify
from flask_cors import CORS

# Add current folder to path to import pipeline and train modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from pipeline import SmartHireExtractor, calculate_shap_contributions
from train import train_and_save_model

app = Flask(__name__)
CORS(app) # Enable Cross-Origin Resource Sharing

# Global variables for model and extractor
model_data = None
extractor = SmartHireExtractor()

def load_ml_model():
    global model_data
    model_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(model_dir, "model.joblib")
    
    # Auto-train model if it doesn't exist
    if not os.path.exists(model_path):
        print("Model file not found. Auto-generating model using synthetic calibration dataset...")
        try:
            train_and_save_model()
        except Exception as e:
            print(f"Error training model: {e}")
            return False
            
    try:
        model_data = joblib.load(model_path)
        print("Loaded ensemble machine learning model successfully.")
        return True
    except Exception as e:
        print(f"Error loading model: {e}")
        return False

@app.before_request
def initialize():
    # Load model on the very first API hit if not already loaded
    global model_data
    if model_data is None:
        load_ml_model()

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "model_loaded": model_data is not None,
        "message": "SmartHire ML Inference service is up and running."
    }), 200

@app.route("/train", methods=["POST"])
def retrain():
    try:
        train_and_save_model()
        success = load_ml_model()
        if success:
            return jsonify({
                "status": "success",
                "message": "Model retrained and loaded successfully.",
                "accuracy": model_data.get("training_accuracy"),
                "cv_rf_accuracy": model_data.get("cv_rf_accuracy")
            }), 200
        else:
            return jsonify({"status": "error", "message": "Model trained but failed to load."}), 500
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/inference", methods=["POST"])
def inference():
    global model_data, extractor
    
    if model_data is None:
        # Retry loading
        success = load_ml_model()
        if not success:
            return jsonify({"status": "error", "message": "ML model is not loaded."}), 500
            
    data = request.get_json() or {}
    
    resume_text = data.get("resume_text", "")
    jd_text = data.get("jd_text", "")
    
    if not resume_text:
        return jsonify({"status": "error", "message": "Missing 'resume_text' in payload."}), 400
    if not jd_text:
        return jsonify({"status": "error", "message": "Missing 'jd_text' in payload."}), 400
        
    try:
        req_exp = int(data.get("required_experience", 3))
    except ValueError:
        req_exp = 3
        
    try:
        req_edu = int(data.get("required_education", 2))
    except ValueError:
        req_edu = 2
        
    try:
        # 1. Feature Engineering
        features = extractor.extract_features(
            resume_text=resume_text,
            jd_text=jd_text,
            jd_required_exp=req_exp,
            jd_required_edu=req_edu
        )
        
        # 2. Extract inputs for the ML model
        # Feature order must match training structure:
        # ["cosine_similarity", "skills_overlap", "experience_ratio", "education_ratio", "seniority_mismatch"]
        X_input = [[
            features["cosine_similarity"],
            features["skills_overlap"],
            features["experience_ratio"],
            features["education_ratio"],
            features["seniority_mismatch"]
        ]]
        
        # 3. Model Prediction
        ensemble_model = model_data["model"]
        probabilities = ensemble_model.predict_proba(X_input)
        fit_probability = float(probabilities[0][1]) # Class 1 (fit) probability
        
        # Calibrate fit score for dynamic, professional presentation
        # Give a baseline score of 40% for basic textual matches, scaling up to 99% for perfect matches
        calibrated_score = 40.0 + (fit_probability * 59.0)
        
        # If skills overlap is extremely high, adjust upward
        if features["skills_overlap"] > 0.8:
            calibrated_score = min(99.0, calibrated_score + 5.0)
            
        # Ensure it fits between 0 and 100
        fit_score = max(5.0, min(99.0, calibrated_score))
        
        # 4. Explainability Calculations
        explainability = calculate_shap_contributions(features, fit_score)
        
        return jsonify({
            "status": "success",
            "fit_score": round(fit_score, 1),
            "features": features,
            "explainability": explainability
        }), 200
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"status": "error", "message": f"Inference execution failed: {str(e)}"}), 500

if __name__ == "__main__":
    # Load model on startup
    load_ml_model()
    # Run server on port 5000
    app.run(host="127.0.0.1", port=5000, debug=False)
