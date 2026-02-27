import pandas as pd
import numpy as np
import re
import nltk
import seaborn as sns
import matplotlib.pyplot as plt
import joblib
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from nltk.stem import WordNetLemmatizer
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, classification_report, confusion_matrix, roc_auc_score,
    precision_recall_curve, f1_score
)
from imblearn.over_sampling import SMOTE

# ✅ Step 1: Download NLTK Data
nltk.download("stopwords")
nltk.download("punkt")
nltk.download("wordnet")

# ✅ Step 2: Load and Combine Datasets
def load_datasets():
    df1 = pd.read_csv("D1.csv", encoding="ISO-8859-1", header=None)
    df1.columns = ["sentiment", "id", "date", "query", "username", "text"]
    df1 = df1[["sentiment", "text"]]
    df1["sentiment"] = df1["sentiment"].replace({4: 1})

    df2 = pd.read_excel("D2.xlsx", engine="openpyxl")
    df2.columns = df2.columns.str.strip()
    df2 = df2.rename(columns={"Label": "sentiment", "Text": "text", "label": "sentiment"})
    df2 = df2[["sentiment", "text"]]
    df2["sentiment"] = df2["sentiment"].replace({4: 1})

    df3 = pd.read_csv("Combined Data.csv")
    df3 = df3.rename(columns={"statement": "text", "status": "sentiment"})
    df3 = df3[["sentiment", "text"]]

    df = pd.concat([df1, df2, df3], ignore_index=True)
    print("Combined dataset size:", len(df))
    return df

# ✅ Step 3: Text Preprocessing
stop_words = set(stopwords.words("english"))
lemmatizer = WordNetLemmatizer()

def preprocess_text(text):
    if isinstance(text, str):
        text = text.lower()
        text = re.sub(r"http\S+|www\S+|https\S+", "", text)
        text = re.sub(r"@\w+", "", text)
        text = re.sub(r"#", "", text)
        text = re.sub(r"[^a-zA-Z0-9\s]", "", text)
        tokens = word_tokenize(text)
        tokens = [lemmatizer.lemmatize(word) for word in tokens if word not in stop_words]
        return " ".join(tokens)
    return ""

# ✅ Step 4: Filter for Anxiety Keywords
anxiety_keywords = [
    "anxiety", "anxious", "stressed", "worried", "panic", "depression", "mental health", 
    "fear", "nervous", "restless", "insomnia", "paranoia", "hopeless", "helpless", "crying",
    "heart racing", "fatigue", "exhausted", "irritable", "trauma", "distress", "self-doubt",
    "overwhelm", "burnout", "anxiety attack", "panic attack", "social anxiety", "phobia",
    "obsessive", "compulsive", "ptsd", "post traumatic", "mood", "emotional", "therapy",
    "psychiatrist", "psychologist", "mental illness", "mental disorder", "bipolar",
    "manic", "depressive", "suicidal", "self-harm", "crisis", "breakdown", "nervous breakdown"
]

def filter_anxiety_related(text):
    return any(re.search(r'\b' + re.escape(k) + r's?\b', text) for k in anxiety_keywords)

# ✅ Step 5: Train Model with Logistic Regression + SMOTE
def train_model():
    df = load_datasets()
    df["clean_text"] = df["text"].apply(preprocess_text)
    df = df[df["clean_text"].apply(filter_anxiety_related)]
    print("Filtered dataset size:", len(df))

    X = df["clean_text"]
    y = df["sentiment"].map({
        "Anxiety": 1, "Normal": 0, "Depression": 1,
        "Suicidal": 1, "Stress": 1, 1: 1, 0: 0, '0': 0, '1': 1
    }).fillna(0).astype(int)

    print("\nClass distribution:\n", y.value_counts())

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    vectorizer = TfidfVectorizer(max_features=30000, ngram_range=(1, 3), min_df=2, max_df=0.95, stop_words="english")
    X_train_tfidf = vectorizer.fit_transform(X_train)
    X_test_tfidf = vectorizer.transform(X_test)

    joblib.dump(vectorizer, "tfidf_vectorizer.pkl")

    smote = SMOTE(random_state=42)
    X_train_balanced, y_train_balanced = smote.fit_resample(X_train_tfidf, y_train)

    model = LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)
    model.fit(X_train_balanced, y_train_balanced)
    joblib.dump(model, "logistic_regression.pkl")

    y_pred = model.predict(X_test_tfidf)
    y_proba = model.predict_proba(X_test_tfidf)[:, 1]

    print("\nAccuracy:", accuracy_score(y_test, y_pred))
    print("ROC AUC Score:", roc_auc_score(y_test, y_proba))
    print("\nClassification Report:\n", classification_report(y_test, y_pred))

    cm = confusion_matrix(y_test, y_pred)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=["Non-Anxiety", "Anxiety"], yticklabels=["Non-Anxiety", "Anxiety"])
    plt.title("Confusion Matrix")
    plt.xlabel("Predicted")
    plt.ylabel("Actual")
    plt.tight_layout()
    plt.savefig("confusion_matrix.png")
    plt.show()

    precisions, recalls, thresholds = precision_recall_curve(y_test, y_proba)
    f1s = 2 * (precisions * recalls) / (precisions + recalls + 1e-6)
    best_threshold = thresholds[np.argmax(f1s)]
    print("Optimal Threshold:", best_threshold)

    plt.figure(figsize=(8, 6))
    plt.plot(recalls, precisions, label="PR Curve")
    plt.axvline(x=recalls[np.argmax(f1s)], linestyle='--', color='r', label=f'Threshold: {best_threshold:.2f}')
    plt.title("Precision-Recall Curve")
    plt.xlabel("Recall")
    plt.ylabel("Precision")
    plt.legend()
    plt.tight_layout()
    plt.savefig("precision_recall_curve.png")
    plt.show()

    print("Model and vectorizer saved.")
    return model, best_threshold

# ✅ Step 6: Predict on New Input
def predict_anxiety(text, model, threshold):
    vectorizer = joblib.load("tfidf_vectorizer.pkl")
    clean = preprocess_text(text)
    text_tfidf = vectorizer.transform([clean])
    proba = model.predict_proba(text_tfidf)[0][1]
    prediction = "Anxiety" if proba >= threshold else "Non-Anxiety"
    return {"text": text, "prediction": prediction, "probability": proba}

# ✅ Run Training and Prediction
model, threshold = train_model()

sample_texts = [
    "I feel so anxious and worried all the time, I can't sleep properly",
    "Having a great day, everything is going well",
    "I'm experiencing panic attacks and constant fear",
    "Just had a normal day at work"
]

print("\n--- Sample Predictions ---")
for txt in sample_texts:
    result = predict_anxiety(txt, model, threshold)
    print(f"\nText: {result['text']}")
    print(f"Prediction: {result['prediction']} | Probability: {result['probability']:.2f}")
