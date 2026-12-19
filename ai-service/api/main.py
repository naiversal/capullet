import os
import re
import json
import hmac
import logging
from pathlib import Path
from typing import List, Optional

import joblib
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from google import genai
from google.genai import types
from fastapi.middleware.cors import CORSMiddleware


# ---------- Keamanan ----------
# Mode produksi: AI_ENV=production, atau otomatis saat berjalan di Railway.
IS_PROD = os.getenv("AI_ENV", "").lower() == "production" or bool(os.getenv("RAILWAY_ENVIRONMENT_NAME"))
AI_SERVICE_KEY = os.getenv("AI_SERVICE_KEY", "")
if not AI_SERVICE_KEY:
    if IS_PROD:
        # sama seperti backend yang menolak jalan dengan JWT_SECRET lemah: lebih baik gagal start
        # daripada endpoint AI (dan kuota Gemini) bisa dipakai siapa saja
        raise RuntimeError("AI_SERVICE_KEY wajib diisi di produksi (samakan dengan AI_SERVICE_KEY di backend).")
    logging.warning("AI_SERVICE_KEY belum diisi: endpoint /api/* bisa dipanggil siapa saja. Isi sebelum online!")

# Halaman dokumentasi otomatis (/docs, /redoc, /openapi.json) hanya untuk development
app = FastAPI(
    title="Capullet AI Service",
    docs_url=None if IS_PROD else "/docs",
    redoc_url=None if IS_PROD else "/redoc",
    openapi_url=None if IS_PROD else "/openapi.json",
)

cors_origins = [o.strip() for o in os.getenv("AI_CORS_ORIGINS", "").split(",") if o.strip()]
if cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "X-AI-Key"],
    )


@app.middleware("http")
async def require_service_key(request: Request, call_next):
    if AI_SERVICE_KEY and request.url.path.startswith("/api/"):
        given = request.headers.get("x-ai-key", "")
        if not hmac.compare_digest(given.encode(), AI_SERVICE_KEY.encode()):
            return JSONResponse(status_code=401, content={"detail": "Kunci layanan AI tidak valid"})
    return await call_next(request)

# ---------- Analisis sentimen (model Logistic Regression 3 kelas) ----------
BASE_DIR = Path(__file__).resolve().parent.parent  # folder ai-service/
SENTIMENT_MODEL_NAME = "logreg-tfidf-trigram-food-3cls-v1"
ALLOWED_LABELS = {"positif", "negatif", "campuran"}

sentiment_model = joblib.load(BASE_DIR / "model_sentimen_kuliner.joblib")
with open(BASE_DIR / "slang_dict.json", "r", encoding="utf-8") as f:
    SLANG_DICT = json.load(f)

KATA_KONTRAS_RE = re.compile(
    r"\b(tapi|tp|namun|however|but|cuma|cuman|sayang|sayangnya|padahal|meski|meskipun|walaupun|walau)\b",
    re.IGNORECASE,
)


def clean_text(text: str) -> str:
    text = str(text).lower()
    text = re.sub(r"http\S+|www\.\S+|@\w+|#\w+", " ", text)
    text = re.sub(
        r"\b(tidak|gak|gk|ga|nggak|nga)\s+ada\s+(yang|yg)\s+(zonk|kecewa|gagal)\b",
        "sangat bagus",
        text,
    )
    text = re.sub(r"\btanpa\s+berasa\s+karet\b", "tidak keras", text)
    text = re.sub(r"(.)\1{2,}", r"\1", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    tokens = text.split()
    normalized = [SLANG_DICT.get(tok, tok) for tok in tokens]
    return " ".join([t for t in normalized if t])


class SentimentRequest(BaseModel):
    texts: List[str] = Field(
        ...,
        min_length=1,
        max_length=500,
        example=["Enak bangeet, renyah!", "Kemasannya bocor, kecewa", "Rasanya enak tapi porsinya kecil"],
    )


class SentimentItem(BaseModel):
    label: Optional[str]  # "positif" | "negatif" | "campuran" | None
    score: float          # P(positif) - P(negatif), rentang -1..1
    confidence: float     # peluang label terpilih, 0..1


class SentimentResponse(BaseModel):
    model: str
    classes: List[str]
    results: List[SentimentItem]


@app.get("/health")
def health():
    classes = [str(c) for c in getattr(sentiment_model, "classes_", [])]
    return {
        "status": "ok",
        "sentiment_model": SENTIMENT_MODEL_NAME,
        "classes": classes,
        "is_3_class": set(classes) == ALLOWED_LABELS,
    }


@app.post("/api/sentiment", response_model=SentimentResponse)
def predict_sentiment(payload: SentimentRequest):
    classes = [str(c) for c in sentiment_model.classes_]
    cleaned = [clean_text(t) for t in payload.texts]
    to_predict = [c for c in cleaned if c]
    probs = sentiment_model.predict_proba(to_predict) if to_predict else []

    results, k = [], 0
    for c in cleaned:
        if not c:
            results.append(SentimentItem(label=None, score=0.0, confidence=0.0))
            continue
        p = probs[k]
        k += 1
        prob_map = dict(zip(classes, p))
        best_idx = int(p.argmax())
        label = classes[best_idx]
        p_pos = float(prob_map.get("positif", 0.0))
        p_neg = float(prob_map.get("negatif", 0.0))
        results.append(SentimentItem(
            label=label,
            score=round(p_pos - p_neg, 4),
            confidence=round(float(p[best_idx]), 4),
        ))
    return SentimentResponse(model=SENTIMENT_MODEL_NAME, classes=classes, results=results)


# ---------- Generator deskripsi produk (Gemini) ----------
class ProductDescriptionRequest(BaseModel):
    name: str = Field(..., example="Keripik Pisang Cokelat Lumer")
    category: str = Field(..., example="Camilan Manis")
    price: int = Field(..., example=15000)
    highlights: List[str] = Field(
        default=[],
        example=["Pisang kepok pilihan", "Cokelat premium tebal", "Tanpa pengawet"],
    )
    sentiment_summary: Optional[str] = Field(
        default=None,
        example="Mayoritas pelanggan memuji tekstur renyah dan cokelat yang tidak bikin enek",
    )
    tone: str = Field(default="ramah_kuliner", example="ramah_kuliner")


class ProductDescriptionResponse(BaseModel):
    tagline: str
    description: str
    highlights_bullet: List[str] = Field(default_factory=list)
    model: str = ""


GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


def gemini_error(e: Exception) -> HTTPException:
    code = getattr(e, "code", None)
    status = str(getattr(e, "status", "") or "").upper()
    text = str(e).upper()
    if code == 429 or "RESOURCE_EXHAUSTED" in status or "RESOURCE_EXHAUSTED" in text or "QUOTA" in text:
        return HTTPException(
            status_code=429,
            detail="Kuota AI gratis sedang habis. Coba lagi beberapa saat lagi (kuota harian pulih keesokan harinya), atau tulis deskripsi secara manual.",
        )
    if code in (401, 403) or "API_KEY_INVALID" in text or "PERMISSION_DENIED" in status:
        return HTTPException(status_code=503, detail="Kunci API Gemini tidak valid. Hubungi pengelola server.")
    if code in (500, 503, 504) or "UNAVAILABLE" in status or "DEADLINE_EXCEEDED" in status:
        return HTTPException(status_code=503, detail="Layanan AI sedang sibuk. Coba lagi sebentar lagi.")
    return HTTPException(status_code=502, detail="AI gagal membuat deskripsi. Coba lagi sebentar lagi.")


# Sengaja `def` (bukan `async def`): pemanggilan Gemini bersifat blocking, jadi FastAPI menjalankannya
# di thread terpisah. Dengan `async def`, seluruh layanan (termasuk analisis sentimen ulasan) ikut
# tertahan selama Gemini menjawab.
@app.post("/api/generate-description", response_model=ProductDescriptionResponse)
def generate_product_description(payload: ProductDescriptionRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Layanan AI belum dikonfigurasi (GEMINI_API_KEY kosong). Hubungi pengelola server.",
        )

    # batas waktu 30 dtk (sama dengan AI_TIMEOUT_MS backend) agar thread tidak tertahan selamanya
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=30_000))
    category_clean = re.sub(r"^\s*kategori\s+", "", payload.category, flags=re.IGNORECASE).strip()

    system_instruction = (
        "Kamu adalah copywriter katalog kuliner Capullet. "
        "Tulis HANYA satu paragraf penjelasan produk yang singkat (maksimal 3 kalimat, sekitar 45-60 kata). "
        "Gunakan hanya fakta yang diberikan tanpa mengarang."
    )

    prompt = f"""
Data Produk:
- Nama: {payload.name.strip()}
- Kategori: {category_clean}
- Ringkasan Ulasan: {(payload.sentiment_summary or 'Belum ada').strip()}
- Gaya Bahasa: {payload.tone.strip()}

Balas HANYA JSON valid:
{{
  "tagline": "maksimal 6 kata",
  "description": "1 paragraf singkat (3-4 kalimat)"
}}
"""

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                temperature=0.3,
            ),
        )
    except Exception as e:
        logging.error("ERROR GEMINI: %r", e)
        raise gemini_error(e)

    try:
        raw = json.loads(response.text or "")
        desc = re.sub(r"(\n|\r)+", " ", str(raw.get("description", "")).strip())
        desc = re.sub(r"\s{2,}", " ", desc)

        return ProductDescriptionResponse(
            tagline=str(raw.get("tagline", "")).strip(),
            description=desc,
            highlights_bullet=[],
            model=GEMINI_MODEL,
        )
    except Exception as e:
        logging.error("Format jawaban Gemini tidak sesuai: %r | %s", e, (response.text or "")[:300])
        raise HTTPException(status_code=502, detail="Jawaban AI tidak sesuai format. Coba buat ulang.")