import os
import re
import json
from pathlib import Path
from typing import List, Optional

import joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from google import genai
from google.genai import types
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI(title="Capullet AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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

@app.post("/api/generate-description", response_model=ProductDescriptionResponse)
async def generate_product_description(payload: ProductDescriptionRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY belum dikonfigurasi di server.")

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
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.6,
            ),
        )
        result_data = json.loads(response.text)
        return ProductDescriptionResponse(**result_data)
    except Exception as e:
        print("ERROR GEMINI:", repr(e))
        raise HTTPException(status_code=502, detail=f"Gagal menghasilkan deskripsi: {str(e)}")