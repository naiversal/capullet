import os
import json
from typing import List, Optional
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