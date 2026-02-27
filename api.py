import joblib
import re
import nltk
import uvicorn
import logging
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Union
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from nltk.stem import WordNetLemmatizer
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.openapi.docs import get_swagger_ui_html
from database import database, users, connect_db, disconnect_db
from auth import get_password_hash, verify_password, create_access_token, decode_access_token, SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from datetime import timedelta

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

# Initialize FastAPI app
app = FastAPI(
    title="Anxiety Detection API",
    description="API for detecting anxiety in text using logistic regression",
    version="1.1.1",
    docs_url=None, # Disable default docs at /docs
    redoc_url=None # Disable default redoc at /redoc
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # More permissive for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection events
import sys

@app.on_event("startup")
async def startup():
    try:
        await connect_db()
        logging.info("Database connected successfully.")
    except Exception as e:
        logging.error(f"Database connection error during startup: {e}")
        # Instead of sys.exit, we'll just log the error and let the application continue
        # The application will handle database connection errors gracefully

@app.on_event("shutdown")
async def shutdown():
    try:
        await disconnect_db()
        logging.info("Database disconnected successfully.")
    except Exception as e:
        logging.error(f"Database disconnection error during shutdown: {e}")

# OAuth2PasswordBearer for token authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# Pydantic models for users and authentication
class UserBase(BaseModel):
    username: str
    email: Union[str, None] = None
    full_name: Union[str, None] = None

class UserCreate(UserBase):
    password: str

class UserInDB(UserBase):
    hashed_password: str
    id: int

    class Config:
        orm_mode = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Union[str, None] = None

class UserProfile(UserBase):
    pass

# --- Authentication and User Endpoints ---

async def get_user(username: str):
    query = users.select().where(users.c.username == username)
    return await database.fetch_one(query)

async def authenticate_user(username: str, password: str):
    user = await get_user(username)
    if not user:
        return False
    if not verify_password(password, user["hashed_password"]):
        return False
    return user

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except JWTError:
        raise credentials_exception
    user = await get_user(token_data.username)
    if user is None:
        raise credentials_exception
    return UserInDB(**user)

@app.post("/signup", response_model=UserInDB)
async def signup(user: UserCreate):
    query = users.select().where(users.c.username == user.username)
    existing_user = await database.fetch_one(query)
    if existing_user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username already registered")

    hashed_password = get_password_hash(user.password)
    query = users.insert().values(
        username=user.username,
        hashed_password=hashed_password,
        full_name=user.full_name,
        email=user.email
    )
    last_record_id = await database.execute(query)
    return {**user.dict(), "id": last_record_id, "hashed_password": hashed_password}

@app.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=user["username"],
        expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/profile", response_model=UserProfile)
async def read_profile(current_user: UserInDB = Depends(get_current_user)):
    return current_user

@app.put("/profile", response_model=UserProfile)
async def update_profile(profile_update: UserProfile, current_user: UserInDB = Depends(get_current_user)):
    # Ensure the username of the profile_update matches the current user
    if profile_update.username != current_user.username:
         raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot change username")
         
    query = users.update().where(users.c.id == current_user.id).values(
        full_name=profile_update.full_name,
        email=profile_update.email
    )
    await database.execute(query)
    # Fetch the updated user to return in the response
    updated_user = await get_user(current_user.username)
    return UserProfile(**updated_user)

# --- Existing Text Analysis Endpoints ---

# Define request models
class PredictionRequest(BaseModel):
    text: str

class BatchPredictionRequest(BaseModel):
    texts: List[str]

# Download necessary NLTK data
nltk.download("stopwords", quiet=True)
nltk.download("punkt", quiet=True)
nltk.download("wordnet", quiet=True)

# Initialize NLP tools
stop_words = set(stopwords.words("english"))
lemmatizer = WordNetLemmatizer()

def preprocess_text(text: str) -> str:
    """Cleans and preprocesses input text."""
    if not isinstance(text, str) or not text.strip():
        return ""
    text = text.lower()
    text = re.sub(r"http\S+|www\S+|https\S+", "", text)  # Remove URLs
    text = re.sub(r"@\w+|#\w+", "", text)  # Remove mentions and hashtags
    text = re.sub(r"[^a-zA-Z\s]", "", text)  # Remove special characters & numbers
    tokens = word_tokenize(text)
    tokens = [lemmatizer.lemmatize(word) for word in tokens if word not in stop_words]
    return " ".join(tokens)

# Load the model and vectorizer
try:
    model = joblib.load("logistic_regression.pkl")
    vectorizer = joblib.load("tfidf_vectorizer.pkl")
    # Verify the vectorizer is fitted
    if not hasattr(vectorizer, 'vocabulary_'):
        raise ValueError("Vectorizer is not fitted")
    logging.info("Model and vectorizer loaded successfully.")
except Exception as e:
    logging.error(f"Error loading model or vectorizer: {e}")
    raise HTTPException(
        status_code=500,
        detail=f"Failed to load model: {str(e)}"
    )

@app.post("/predict")
async def predict(request: PredictionRequest):
    try:
        processed_text = preprocess_text(request.text)
        if not processed_text:
            raise HTTPException(status_code=400, detail="Invalid or empty input text")
        
        # Transform the text using the vectorizer
        text_vector = vectorizer.transform([processed_text])
        
        # Get prediction and probabilities
        prediction = int(model.predict(text_vector)[0])
        probabilities = model.predict_proba(text_vector)[0].tolist()
        
        result_label = "Anxiety" if prediction == 1 else "Non-Anxiety"
        return {
            "text": request.text,
            "processed_text": processed_text,
            "prediction": prediction,
            "result": result_label,
            "confidence": max(probabilities),
            "probabilities": {"Non-Anxiety": probabilities[0], "Anxiety": probabilities[1]}
        }
    except Exception as e:
        logging.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.post("/batch-predict")
def batch_predict(request: BatchPredictionRequest):
    if model is None or vectorizer is None:
        raise HTTPException(status_code=500, detail="Model or vectorizer not loaded")
    try:
        processed_texts = [preprocess_text(text) for text in request.texts]
        if not any(processed_texts):
            raise HTTPException(status_code=400, detail="All input texts are empty or invalid")
        text_vectors = vectorizer.transform(processed_texts)
        predictions = model.predict(text_vectors).tolist()
        probabilities = model.predict_proba(text_vectors).tolist()
        results = []
        for i, (text, pred, probs) in enumerate(zip(request.texts, predictions, probabilities)):
            result_label = "Anxiety" if pred == 1 else "Non-Anxiety"
            results.append({
                "text": text,
                "processed_text": processed_texts[i],
                "prediction": pred,
                "result": result_label,
                "confidence": max(probs),
                "probabilities": {"Non-Anxiety": probs[0], "Anxiety": probs[1]}
            })
        return {"results": results}
    except Exception as e:
        logging.error(f"Batch prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Batch prediction error: {str(e)}")

@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui():
    return get_swagger_ui_html(
        title="🚀 Anxiety Prediction API",
        openapi_url="/openapi.json",
        swagger_favicon_url="https://your-logo-url.com/favicon.ico",
        swagger_js_url="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.11.1/swagger-ui-bundle.min.js",
        swagger_css_url="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.11.1/swagger-ui.min.css",
        swagger_ui_parameters={
            "displayOperationId": True,
            "defaultModelsExpandDepth": -1,
        },
    )

# Serve the static files for the frontend - This should be at the end!
app.mount("/", StaticFiles(directory="./gad-frontend/build", html=True), name="static")

if __name__ == "__main__":
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True, log_level="info")