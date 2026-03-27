import os
import random
import string
import sqlite3
import json
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
import warnings

warnings.filterwarnings("ignore")

app = Flask(__name__)
CORS(app)

DATABASE = os.path.join(os.path.dirname(__file__), "loan_approval.db")

# Global model storage
models = {}
model_metrics = {}
feature_importances = {}
scaler = StandardScaler()
label_encoders = {}

# ──────────────────────────────────────────────
# DATABASE SETUP
# ──────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        password TEXT
    );

    CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        applicant_name TEXT NOT NULL,
        email TEXT,
        gender TEXT,
        married TEXT,
        dependents TEXT,
        education TEXT,
        self_employed TEXT,
        applicant_income REAL,
        coapplicant_income REAL,
        loan_amount REAL,
        loan_term REAL,
        credit_history REAL,
        property_area TEXT,
        status TEXT DEFAULT 'Pending',
        prediction TEXT,
        confidence REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS model_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_name TEXT,
        accuracy REAL,
        precision_score REAL,
        recall REAL,
        f1 REAL,
        training_samples INTEGER,
        feature_importances TEXT,
        trained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    conn.commit()
    conn.close()


# ──────────────────────────────────────────────
# SEED DATA
# ──────────────────────────────────────────────

def random_name():
    first_names = [
        "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Reyansh", "Sai", "Arnav",
        "Dhruv", "Kabir", "Ananya", "Diya", "Isha", "Saanvi", "Aanya", "Priya",
        "Riya", "Neha", "Pooja", "Sneha", "Rahul", "Rohit", "Amit", "Suresh",
        "Rajesh", "Vikram", "Kiran", "Deepak", "Manish", "Sanjay", "Meera", "Kavita",
        "Sunita", "Lakshmi", "Geeta", "Rekha", "Anjali", "Swati", "Nisha", "Parul",
        "James", "Robert", "Michael", "William", "David", "Richard", "Joseph", "Thomas",
        "Mary", "Patricia", "Jennifer", "Linda", "Sarah", "Karen", "Nancy", "Lisa"
    ]
    last_names = [
        "Sharma", "Patel", "Singh", "Kumar", "Gupta", "Reddy", "Joshi", "Mehta",
        "Shah", "Verma", "Rao", "Nair", "Iyer", "Pillai", "Menon", "Das",
        "Bose", "Sen", "Dutta", "Ghosh", "Kapoor", "Malhotra", "Chopra", "Khanna",
        "Smith", "Johnson", "Williams", "Brown", "Jones", "Davis", "Miller", "Wilson"
    ]
    return f"{random.choice(first_names)} {random.choice(last_names)}"


def random_email(name):
    domains = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "protonmail.com"]
    clean = name.lower().replace(" ", ".") + str(random.randint(1, 999))
    return f"{clean}@{random.choice(domains)}"


def seed_data():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM applications")
    count = cursor.fetchone()[0]

    if count >= 500:
        conn.close()
        return

    records = []
    genders = ["Male", "Female"]
    married_opts = ["Yes", "No"]
    dependents_opts = ["0", "1", "2", "3+"]
    education_opts = ["Graduate", "Not Graduate"]
    self_employed_opts = ["Yes", "No"]
    property_areas = ["Urban", "Semiurban", "Rural"]
    credit_histories = [1.0, 0.0]
    loan_terms = [360.0, 180.0, 120.0, 240.0, 300.0, 480.0, 60.0, 84.0]

    for i in range(550):
        name = random_name()
        email = random_email(name)
        gender = random.choice(genders)
        married = random.choice(married_opts)
        dependents = random.choice(dependents_opts)
        education = random.choices(education_opts, weights=[0.7, 0.3])[0]
        self_employed = random.choices(self_employed_opts, weights=[0.15, 0.85])[0]
        applicant_income = round(random.gauss(5500, 3000), 0)
        applicant_income = max(1000, applicant_income)
        coapplicant_income = round(random.gauss(1800, 2000), 0)
        coapplicant_income = max(0, coapplicant_income)
        loan_amount = round(random.gauss(150, 80), 0)
        loan_amount = max(20, loan_amount)
        loan_term = random.choice(loan_terms)
        credit_history = random.choices(credit_histories, weights=[0.78, 0.22])[0]
        property_area = random.choice(property_areas)

        # Determine realistic approval
        approval_score = 0
        if credit_history == 1.0:
            approval_score += 40
        if education == "Graduate":
            approval_score += 10
        total_income = applicant_income + coapplicant_income
        if total_income > 6000:
            approval_score += 15
        if total_income > 10000:
            approval_score += 10
        if loan_amount < 200:
            approval_score += 10
        if married == "Yes":
            approval_score += 5
        if property_area == "Semiurban":
            approval_score += 8
        elif property_area == "Urban":
            approval_score += 5
        if self_employed == "No":
            approval_score += 3

        approval_prob = min(approval_score / 100, 0.95)
        approved = random.random() < approval_prob
        status = "Approved" if approved else "Rejected"
        prediction = status
        confidence = round(random.uniform(0.60, 0.98), 2) if approved else round(random.uniform(0.55, 0.92), 2)

        days_ago = random.randint(0, 180)
        created_at = (datetime.now() - timedelta(days=days_ago)).strftime("%Y-%m-%d %H:%M:%S")

        records.append((
            name, email, gender, married, dependents, education, self_employed,
            applicant_income, coapplicant_income, loan_amount, loan_term,
            credit_history, property_area, status, prediction, confidence, created_at
        ))

    cursor.executemany("""
        INSERT INTO applications (
            applicant_name, email, gender, married, dependents, education, self_employed,
            applicant_income, coapplicant_income, loan_amount, loan_term,
            credit_history, property_area, status, prediction, confidence, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, records)
    conn.commit()
    conn.close()
    print(f"✅ Seeded {len(records)} loan application records.")


# ──────────────────────────────────────────────
# ML FEATURE ENGINEERING & TRAINING
# ──────────────────────────────────────────────

def prepare_features(df):
    df = df.copy()

    # Fill missing
    df["Gender"] = df["Gender"].fillna("Male")
    df["Married"] = df["Married"].fillna("Yes")
    df["Dependents"] = df["Dependents"].fillna("0")
    df["Self_Employed"] = df["Self_Employed"].fillna("No")
    df["LoanAmount"] = df["LoanAmount"].fillna(df["LoanAmount"].median())
    df["Loan_Amount_Term"] = df["Loan_Amount_Term"].fillna(360)
    df["Credit_History"] = df["Credit_History"].fillna(1.0)

    # Feature engineering
    df["TotalIncome"] = df["ApplicantIncome"] + df["CoapplicantIncome"]
    df["TotalIncome_Log"] = np.log1p(df["TotalIncome"])
    df["LoanAmount_Log"] = np.log1p(df["LoanAmount"])
    df["IncomeToLoan"] = df["TotalIncome"] / (df["LoanAmount"] + 1)
    df["EMI"] = df["LoanAmount"] / (df["Loan_Amount_Term"] + 1)
    df["BalanceIncome"] = df["TotalIncome"] - (df["EMI"] * 1000)
    df["LoanAmountToIncome"] = df["LoanAmount"] / (df["ApplicantIncome"] + 1)
    df["IncomePerDependent"] = df["TotalIncome"] / (df["Dependents"].replace("3+", "3").astype(float) + 1)

    # Encode categorical
    categorical_cols = ["Gender", "Married", "Dependents", "Education", "Self_Employed", "Property_Area"]
    for col in categorical_cols:
        if col not in label_encoders:
            label_encoders[col] = LabelEncoder()
            df[col] = label_encoders[col].fit_transform(df[col].astype(str))
        else:
            df[col] = df[col].astype(str).map(
                lambda x, c=col: label_encoders[c].transform([x])[0]
                if x in label_encoders[c].classes_
                else 0
            )

    feature_cols = [
        "Gender", "Married", "Dependents", "Education", "Self_Employed",
        "ApplicantIncome", "CoapplicantIncome", "LoanAmount", "Loan_Amount_Term",
        "Credit_History", "Property_Area", "TotalIncome", "TotalIncome_Log",
        "LoanAmount_Log", "IncomeToLoan", "EMI", "BalanceIncome",
        "LoanAmountToIncome", "IncomePerDependent"
    ]

    return df[feature_cols], feature_cols


def train_models():
    global models, model_metrics, feature_importances, scaler, label_encoders

    label_encoders = {}

    conn = get_db()
    df = pd.read_sql_query("SELECT * FROM applications", conn)

    if len(df) < 20:
        conn.close()
        return {"error": "Not enough data to train models. Need at least 20 records."}

    ml_df = pd.DataFrame({
        "Gender": df["gender"],
        "Married": df["married"],
        "Dependents": df["dependents"],
        "Education": df["education"],
        "Self_Employed": df["self_employed"],
        "ApplicantIncome": df["applicant_income"],
        "CoapplicantIncome": df["coapplicant_income"],
        "LoanAmount": df["loan_amount"],
        "Loan_Amount_Term": df["loan_term"],
        "Credit_History": df["credit_history"],
        "Property_Area": df["property_area"],
        "Loan_Status": df["status"].map({"Approved": 1, "Rejected": 0})
    })

    ml_df = ml_df.dropna(subset=["Loan_Status"])

    X, feature_cols = prepare_features(ml_df)
    y = ml_df["Loan_Status"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model_configs = {
        "Random Forest": RandomForestClassifier(n_estimators=200, max_depth=10, random_state=42, n_jobs=-1),
        "Gradient Boosting": GradientBoostingClassifier(n_estimators=150, max_depth=5, learning_rate=0.1, random_state=42),
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42, C=1.0)
    }

    results = {}
    for name, model in model_configs.items():
        model.fit(X_train_scaled, y_train)
        y_pred = model.predict(X_test_scaled)

        accuracy = round(accuracy_score(y_test, y_pred), 4)
        precision = round(precision_score(y_test, y_pred, zero_division=0), 4)
        recall_val = round(recall_score(y_test, y_pred, zero_division=0), 4)
        f1 = round(f1_score(y_test, y_pred, zero_division=0), 4)

        models[name] = model
        model_metrics[name] = {
            "accuracy": accuracy,
            "precision": precision,
            "recall": recall_val,
            "f1": f1
        }

        # Feature importances
        if hasattr(model, "feature_importances_"):
            imp = model.feature_importances_
        else:
            imp = np.abs(model.coef_[0])
        imp_normalized = imp / imp.sum()
        feature_importances[name] = {
            feat: round(float(val), 4) for feat, val in zip(feature_cols, imp_normalized)
        }

        # Save to history
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO model_history (model_name, accuracy, precision_score, recall, f1, training_samples, feature_importances)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (name, accuracy, precision, recall_val, f1, len(X_train), json.dumps(feature_importances[name])))

        results[name] = {
            "accuracy": accuracy,
            "precision": precision,
            "recall": recall_val,
            "f1": f1,
            "training_samples": len(X_train),
            "test_samples": len(X_test)
        }

    conn.commit()
    conn.close()
    print("✅ Models trained successfully.")
    return results


def predict_loan(data):
    if not models:
        return None, None, None

    ml_data = pd.DataFrame([{
        "Gender": data.get("gender", "Male"),
        "Married": data.get("married", "No"),
        "Dependents": data.get("dependents", "0"),
        "Education": data.get("education", "Graduate"),
        "Self_Employed": data.get("self_employed", "No"),
        "ApplicantIncome": float(data.get("applicant_income", 5000)),
        "CoapplicantIncome": float(data.get("coapplicant_income", 0)),
        "LoanAmount": float(data.get("loan_amount", 150)),
        "Loan_Amount_Term": float(data.get("loan_term", 360)),
        "Credit_History": float(data.get("credit_history", 1)),
        "Property_Area": data.get("property_area", "Urban"),
    }])

    X, _ = prepare_features(ml_data)
    X_scaled = scaler.transform(X)

    # Use best model (highest accuracy)
    best_model_name = max(model_metrics, key=lambda k: model_metrics[k]["accuracy"])
    best_model = models[best_model_name]

    prediction = best_model.predict(X_scaled)[0]
    proba = best_model.predict_proba(X_scaled)[0]
    confidence = round(float(max(proba)), 4)

    result = "Approved" if prediction == 1 else "Rejected"
    return result, confidence, best_model_name


# ──────────────────────────────────────────────
# API ENDPOINTS
# ──────────────────────────────────────────────
# -------- USER AUTHENTICATION --------

@app.route("/api/signup", methods=["POST"])
def signup():
    data = request.json
    email = data["email"]
    password = data["password"]

    conn = get_db()
    cur = conn.cursor()

    # 🔥 Check if user already exists
    existing = cur.execute(
        "SELECT * FROM users WHERE email=?",
        (email,)
    ).fetchone()

    if existing:
        conn.close()
        return jsonify({"success": False, "message": "Email already exists"})

    # Insert new user
    cur.execute(
        "INSERT INTO users(email,password) VALUES (?,?)",
        (email, password)
    )

    conn.commit()
    conn.close()

    return jsonify({"success": True})

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()

    email = data.get("email")
    password = data.get("password")

    db = get_db()

    user = db.execute(
        "SELECT * FROM users WHERE email=? AND password=?",
        (email, password)
    ).fetchone()

    db.close()  # ✅ ADD THIS

    if user:
        return jsonify({"success": True})
    else:
        return jsonify({"success": False})
@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM applications")
    total = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM applications WHERE status = 'Approved'")
    approved = cursor.fetchone()[0]

    cursor.execute("SELECT AVG(loan_amount) FROM applications")
    avg_loan = cursor.fetchone()[0] or 0

    cursor.execute("SELECT AVG(applicant_income) FROM applications")
    avg_income = cursor.fetchone()[0] or 0

    approval_rate = round((approved / total * 100), 1) if total > 0 else 0
    rejection_rate = round(100 - approval_rate, 1)

    # Trend data (last 6 months)
    trend = []
    for i in range(6, -1, -1):
        date = (datetime.now() - timedelta(days=i * 30)).strftime("%Y-%m")
        cursor.execute(
            "SELECT COUNT(*) FROM applications WHERE strftime('%Y-%m', created_at) = ?", (date,)
        )
        total_m = cursor.fetchone()[0]
        cursor.execute(
            "SELECT COUNT(*) FROM applications WHERE strftime('%Y-%m', created_at) = ? AND status = 'Approved'",
            (date,)
        )
        approved_m = cursor.fetchone()[0]
        trend.append({
            "month": date,
            "total": total_m,
            "approved": approved_m,
            "rejected": total_m - approved_m
        })

    # Recent applications
    cursor.execute("""
        SELECT id, applicant_name, loan_amount, status, prediction, confidence, created_at
        FROM applications ORDER BY created_at DESC LIMIT 8
    """)
    recent = [dict(r) for r in cursor.fetchall()]

    # Best model accuracy
    best_accuracy = 0
    if model_metrics:
        best_accuracy = max(m["accuracy"] for m in model_metrics.values())

    conn.close()
    return jsonify({
        "total_applications": total,
        "approval_rate": approval_rate,
        "rejection_rate": rejection_rate,
        "avg_loan_amount": round(avg_loan, 2),
        "avg_income": round(avg_income, 2),
        "model_accuracy": round(best_accuracy * 100, 1),
        "trend": trend,
        "recent_applications": recent
    })


@app.route("/api/predict", methods=["POST"])
def predict():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400

    result, confidence, model_used = predict_loan(data)
    if result is None:
        return jsonify({"error": "Models not trained yet. Please train first."}), 400

    # Save application
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO applications (
            applicant_name, email, gender, married, dependents, education, self_employed,
            applicant_income, coapplicant_income, loan_amount, loan_term,
            credit_history, property_area, status, prediction, confidence
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data.get("applicant_name", "Anonymous"),
        data.get("email", ""),
        data.get("gender", "Male"),
        data.get("married", "No"),
        data.get("dependents", "0"),
        data.get("education", "Graduate"),
        data.get("self_employed", "No"),
        float(data.get("applicant_income", 0)),
        float(data.get("coapplicant_income", 0)),
        float(data.get("loan_amount", 0)),
        float(data.get("loan_term", 360)),
        float(data.get("credit_history", 1)),
        data.get("property_area", "Urban"),
        result,
        result,
        confidence
    ))

    app_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return jsonify({
        "id": app_id,
        "prediction": result,
        "confidence": confidence,
        "model_used": model_used
    })


@app.route("/api/applications", methods=["GET"])
def get_applications():
    conn = get_db()
    cursor = conn.cursor()

    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 15))
    status = request.args.get("status", "")
    property_area = request.args.get("property_area", "")
    education = request.args.get("education", "")
    search = request.args.get("search", "")

    query = "SELECT * FROM applications WHERE 1=1"
    count_query = "SELECT COUNT(*) FROM applications WHERE 1=1"
    params = []

    if status:
        query += " AND status = ?"
        count_query += " AND status = ?"
        params.append(status)
    if property_area:
        query += " AND property_area = ?"
        count_query += " AND property_area = ?"
        params.append(property_area)
    if education:
        query += " AND education = ?"
        count_query += " AND education = ?"
        params.append(education)
    if search:
        query += " AND (applicant_name LIKE ? OR email LIKE ?)"
        count_query += " AND (applicant_name LIKE ? OR email LIKE ?)"
        params.extend([f"%{search}%", f"%{search}%"])

    cursor.execute(count_query, params)
    total = cursor.fetchone()[0]

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
    params.extend([per_page, (page - 1) * per_page])

    cursor.execute(query, params)
    applications = [dict(r) for r in cursor.fetchall()]

    conn.close()
    return jsonify({
        "applications": applications,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": max(1, (total + per_page - 1) // per_page)
    })


@app.route("/api/applications", methods=["POST"])
def create_application():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO applications (
            applicant_name, email, gender, married, dependents, education, self_employed,
            applicant_income, coapplicant_income, loan_amount, loan_term,
            credit_history, property_area, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
    """, (
        data.get("applicant_name", ""),
        data.get("email", ""),
        data.get("gender", "Male"),
        data.get("married", "No"),
        data.get("dependents", "0"),
        data.get("education", "Graduate"),
        data.get("self_employed", "No"),
        float(data.get("applicant_income", 0)),
        float(data.get("coapplicant_income", 0)),
        float(data.get("loan_amount", 0)),
        float(data.get("loan_term", 360)),
        float(data.get("credit_history", 1)),
        data.get("property_area", "Urban"),
    ))
    app_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return jsonify({"id": app_id, "message": "Application submitted successfully."}), 201


@app.route("/api/train", methods=["POST"])
def train():
    results = train_models()
    if "error" in results:
        return jsonify(results), 400
    return jsonify({
        "message": "Models trained successfully",
        "results": results,
        "feature_importances": feature_importances
    })


@app.route("/api/analytics", methods=["GET"])
def analytics():
    conn = get_db()
    cursor = conn.cursor()

    # Approval by property area
    cursor.execute("""
        SELECT property_area,
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved
        FROM applications GROUP BY property_area
    """)
    by_area = []
    for r in cursor.fetchall():
        by_area.append({
            "area": r["property_area"],
            "total": r["total"],
            "approved": r["approved"],
            "rate": round(r["approved"] / r["total"] * 100, 1) if r["total"] > 0 else 0
        })

    # Approval by education
    cursor.execute("""
        SELECT education,
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved
        FROM applications GROUP BY education
    """)
    by_education = []
    for r in cursor.fetchall():
        by_education.append({
            "education": r["education"],
            "total": r["total"],
            "approved": r["approved"],
            "rate": round(r["approved"] / r["total"] * 100, 1) if r["total"] > 0 else 0
        })

    # Approval by gender
    cursor.execute("""
        SELECT gender,
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved
        FROM applications GROUP BY gender
    """)
    by_gender = []
    for r in cursor.fetchall():
        by_gender.append({
            "gender": r["gender"],
            "total": r["total"],
            "approved": r["approved"],
            "rate": round(r["approved"] / r["total"] * 100, 1) if r["total"] > 0 else 0
        })

    # Income distribution
    cursor.execute("SELECT applicant_income, status FROM applications")
    income_data = []
    rows = cursor.fetchall()
    bins = [0, 2000, 4000, 6000, 8000, 10000, 15000, 20000, 50000]
    bin_labels = ["0-2K", "2K-4K", "4K-6K", "6K-8K", "8K-10K", "10K-15K", "15K-20K", "20K+"]
    income_dist = {label: {"approved": 0, "rejected": 0} for label in bin_labels}
    for r in rows:
        income = r["applicant_income"]
        for i in range(len(bins) - 1):
            if bins[i] <= income < bins[i + 1]:
                key = bin_labels[i]
                if r["status"] == "Approved":
                    income_dist[key]["approved"] += 1
                else:
                    income_dist[key]["rejected"] += 1
                break
        else:
            if r["status"] == "Approved":
                income_dist["20K+"]["approved"] += 1
            else:
                income_dist["20K+"]["rejected"] += 1

    income_distribution = [
        {"range": k, "approved": v["approved"], "rejected": v["rejected"]}
        for k, v in income_dist.items()
    ]

    # Credit history impact
    cursor.execute("""
        SELECT credit_history,
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved
        FROM applications GROUP BY credit_history
    """)
    credit_impact = []
    for r in cursor.fetchall():
        credit_impact.append({
            "credit_history": "Good" if r["credit_history"] == 1.0 else "Bad",
            "total": r["total"],
            "approved": r["approved"],
            "rejected": r["total"] - r["approved"],
            "rate": round(r["approved"] / r["total"] * 100, 1) if r["total"] > 0 else 0
        })

    # Loan amount distribution
    cursor.execute("SELECT loan_amount, status FROM applications")
    loan_rows = cursor.fetchall()
    loan_bins = [0, 50, 100, 150, 200, 300, 500, 1000]
    loan_labels = ["0-50", "50-100", "100-150", "150-200", "200-300", "300-500", "500+"]
    loan_dist = {label: {"approved": 0, "rejected": 0} for label in loan_labels}
    for r in loan_rows:
        amt = r["loan_amount"]
        for i in range(len(loan_bins) - 1):
            if loan_bins[i] <= amt < loan_bins[i + 1]:
                key = loan_labels[i]
                if r["status"] == "Approved":
                    loan_dist[key]["approved"] += 1
                else:
                    loan_dist[key]["rejected"] += 1
                break
        else:
            if r["status"] == "Approved":
                loan_dist["500+"]["approved"] += 1
            else:
                loan_dist["500+"]["rejected"] += 1

    loan_distribution = [
        {"range": k, "approved": v["approved"], "rejected": v["rejected"]}
        for k, v in loan_dist.items()
    ]

    # Approval by marital status
    cursor.execute("""
        SELECT married,
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved
        FROM applications GROUP BY married
    """)
    by_married = []
    for r in cursor.fetchall():
        by_married.append({
            "status": "Married" if r["married"] == "Yes" else "Single",
            "total": r["total"],
            "approved": r["approved"],
            "rate": round(r["approved"] / r["total"] * 100, 1) if r["total"] > 0 else 0
        })

    conn.close()
    return jsonify({
        "by_property_area": by_area,
        "by_education": by_education,
        "by_gender": by_gender,
        "income_distribution": income_distribution,
        "credit_history_impact": credit_impact,
        "loan_distribution": loan_distribution,
        "by_marital_status": by_married
    })


@app.route("/api/model-history", methods=["GET"])
def get_model_history():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM model_history ORDER BY trained_at DESC LIMIT 30")
    history = [dict(r) for r in cursor.fetchall()]
    conn.close()

    return jsonify({
        "history": history,
        "current_metrics": model_metrics,
        "feature_importances": feature_importances
    })


@app.route("/api/filters", methods=["GET"])
def get_filters():
    return jsonify({
        "statuses": ["Approved", "Rejected", "Pending"],
        "property_areas": ["Urban", "Semiurban", "Rural"],
        "education": ["Graduate", "Not Graduate"],
        "genders": ["Male", "Female"],
        "married": ["Yes", "No"],
        "dependents": ["0", "1", "2", "3+"],
        "self_employed": ["Yes", "No"],
        "loan_terms": [60, 84, 120, 180, 240, 300, 360, 480]
    })


# ──────────────────────────────────────────────
# STARTUP
# ──────────────────────────────────────────────

if __name__ == "__main__":
    init_db()
    seed_data()
    print("🚀 Training ML models on startup data...")
    train_models()
    print("🏦 LoanSense AI Backend running on http://localhost:5002")
    app.run(debug=True, port=5002)