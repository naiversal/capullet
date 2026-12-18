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


app = FastAPI(title="Capullet AI Service")

# ---------- Keamanan ----------
# Layanan ini dipanggil oleh BACKEND (server ke server), bukan langsung oleh browser, sehingga:
#  1. CORS tidak dibuka untuk semua situs. Isi AI_CORS_ORIGINS (pisahkan koma) hanya bila memang perlu.
#  2. Setiap request /api/* wajib membawa header X-AI-Key yang sama dengan AI_SERVICE_KEY
#     (nilai yang sama juga diisi di backend/.env) agar kuota Gemini tidak dipakai orang lain.
#  3. Jalankan uvicorn dengan --host 127.0.0.1 (bawaan) supaya port 8000 tidak terbuka ke internet.
AI_SERVICE_KEY = os.getenv("AI_SERVICE_KEY", "")
if not AI_SERVICE_KEY:
    logging.warning("AI_SERVICE_KEY belum diisi: endpoint /api/* bisa dipanggil siapa saja. Isi sebelum online!")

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

# ---------- Analisis sentimen (model Naive Bayes dari model_sentimen_kuliner.ipynb) ----------
BASE_DIR = Path(__file__).resolve().parent.parent  # folder ai-service/
SENTIMENT_MODEL_NAME = "nb-tfidf-bigram-v1"
sentiment_model = joblib.load(BASE_DIR / "model_sentimen_kuliner.joblib")
with open(BASE_DIR / "slang_dict.json", "r", encoding="utf-8") as f:
    SLANG_DICT = json.load(f)


def clean_text(text: str) -> str:
    """Preprocessing yang SAMA PERSIS dengan saat pelatihan di notebook."""
    text = str(text).lower()
    text = re.sub(r"http\S+|www\.\S+|@\w+|#\w+", " ", text)
    text = re.sub(r"(.)\1{2,}", r"\1", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    tokens = text.split()
    normalized = [SLANG_DICT.get(tok, tok) for tok in tokens]
    return " ".join([t for t in normalized if t])


class SentimentRequest(BaseModel):
    texts: List[str] = Field(..., min_length=1, max_length=500, example=["Enak bangeet, renyah!", "Kemasannya bocor, kecewa"])


class SentimentItem(BaseModel):
    label: Optional[str]  # "positif" | "negatif" | None (teks kosong setelah dibersihkan)
    score: float          # P(positif) - P(negatif), rentang -1..1
    confidence: float     # peluang label terpilih, 0..1


class SentimentResponse(BaseModel):
    model: str
    results: List[SentimentItem]


@app.get("/health")
def health():
    return {"status": "ok", "sentiment_model": SENTIMENT_MODEL_NAME}


@app.post("/api/sentiment", response_model=SentimentResponse)
def predict_sentiment(payload: SentimentRequest):
    cleaned = [clean_text(t) for t in payload.texts]
    to_predict = [c for c in cleaned if c]
    probs = sentiment_model.predict_proba(to_predict) if to_predict else []
    classes = list(sentiment_model.classes_)
    i_pos, i_neg = classes.index("positif"), classes.index("negatif")

    results, k = [], 0
    for c in cleaned:
        if not c:
            results.append(SentimentItem(label=None, score=0.0, confidence=0.0))
            continue
        p = probs[k]
        k += 1
        label = "positif" if p[i_pos] >= p[i_neg] else "negatif"
        results.append(SentimentItem(
            label=label,
            score=round(float(p[i_pos] - p[i_neg]), 4),
            confidence=round(float(max(p[i_pos], p[i_neg])), 4),
        ))
    return SentimentResponse(model=SENTIMENT_MODEL_NAME, results=results)


# ---------- Generator deskripsi produk (Gemini) ----------
class ProductDescriptionRequest(BaseModel):
    name: str = Field(..., example="Keripik Pisang Cokelat Lumer")
    category: str = Field(..., example="Camilan Manis")
    price: int = Field(..., example=15000)
    highlights: List[str] = Field(
        default=[],
        example=["Pisang kepok pilihan", "Cokelat premium tebal", "Tanpa pengawet"]
    )
    sentiment_summary: Optional[str] = Field(
        default=None,
        example="Mayoritas pelanggan memuji tekstur renyah dan cokelat yang tidak bikin enek"
    )
    tone: str = Field(default="ramah_kuliner", example="ramah_kuliner")

class ProductDescriptionResponse(BaseModel):
    tagline: str
    description: str
    highlights_bullet: List[str]
    model: str = ""

# Model Gemini bisa diganti lewat .env tanpa mengubah kode
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


def gemini_error(e: Exception) -> HTTPException:
    """Ubah error Gemini menjadi pesan yang bisa dipahami admin. Detail teknis hanya ditulis di log."""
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


@app.post("/api/generate-description", response_model=ProductDescriptionResponse)
async def generate_product_description(payload: ProductDescriptionRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail="Layanan AI belum dikonfigurasi (GEMINI_API_KEY kosong). Hubungi pengelola server.")

    client = genai.Client(api_key=api_key)

    prompt = f"""
    Buatkan deskripsi produk kuliner untuk katalog toko online Capullet berdasarkan data berikut.
    ATURAN KETAT: Gunakan HANYA fakta yang tertulis di bawah ini. Jangan mengarang bahan, sertifikasi, atau klaim yang tidak disebutkan.

    Data Produk:
    - Nama Produk: {payload.name}
    - Kategori: {payload.category}
    - Harga: Rp{payload.price:,}
    - Keunggulan/Bahan: {', '.join(payload.highlights) if payload.highlights else 'Tidak disebutkan'}
    - Ringkasan Ulasan Pelanggan: {payload.sentiment_summary or 'Belum ada ringkasan ulasan'}
    - Gaya Bahasa: {payload.tone}

    Keluarkan hasil dalam format JSON valid dengan struktur persis seperti ini:
    {{
      "tagline": "1 kalimat singkat menarik maksimal 10 kata",
      "description": "2-3 kalimat deskripsi produk yang menggugah selera dan informatif",
      "highlights_bullet": ["poin keunggulan 1", "poin keunggulan 2", "poin keunggulan 3"]
    }}
    """

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.6,
            ),
        )
    except Exception as e:
        logging.error("ERROR GEMINI: %r", e)
        raise gemini_error(e)

    try:
        result_data = json.loads(response.text or "")
        result_data["model"] = GEMINI_MODEL
        return ProductDescriptionResponse(**result_data)
    except Exception as e:
        logging.error("Format jawaban Gemini tidak sesuai: %r | %s", e, (response.text or "")[:300])
        raise HTTPException(status_code=502, detail="Jawaban AI tidak sesuai format. Coba buat ulang.")
