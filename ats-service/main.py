"""
main.py — FastAPI ATS microservice entrypoint
Endpoints:
    POST /analyze  — analyze a resume PDF (+ optional job description)
    GET  /health   — liveness probe
Run with: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""
import os
os.environ["HF_HUB_DISABLE_SYMLINKS"] = "1"
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

# Pre-load the embedding model at startup (avoids cold-start on first request)
try:
    from embeddings import get_model
except:
    get_model = None

try:
    from llm_feedback import generate_feedback
except:
    generate_feedback = None

try:
    from parser import extract_text
except:
    extract_text = None

try:
    from scorer import score_resume
except:
    score_resume = None

try:
    from ocr_service import extract_text_with_paddleocr, is_paddleocr_available
except:
    extract_text_with_paddleocr = None
    is_paddleocr_available = lambda: False



# ---------------------------------------------------------------------------
# App init
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Antigravity ATS Engine",
    description="High-precision ATS resume scorer",
    version="1.0.0",
)
# Allow the Next.js frontend to call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://*.vercel.app",
        "https://*.huggingface.co",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "model": "BAAI/bge-small-en-v1.5",
        "llm": "llama-3-8b-8192 (groq)",
        "vectordb": "chromadb",
        "paddleocr": bool(is_paddleocr_available()),
    }


@app.post("/ocr")
async def ocr_resume(
    file: UploadFile = File(..., description="PDF or image resume file (PNG/JPG/WEBP)"),
):
    """Extract text from a scanned PDF or image resume using PaddleOCR."""
    if not extract_text_with_paddleocr or not is_paddleocr_available():
        raise HTTPException(
            status_code=503,
            detail="PaddleOCR is not installed. Run: pip install -r requirements_ocr.txt",
        )

    filename = file.filename or "resume.png"
    allowed = (".pdf", ".png", ".jpg", ".jpeg", ".webp")
    if not filename.lower().endswith(allowed):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format for OCR. Allowed: {', '.join(allowed)}",
        )

    try:
        raw_bytes = await file.read()
        if len(raw_bytes) < 100:
            raise ValueError("Uploaded file appears to be empty.")
        result = extract_text_with_paddleocr(raw_bytes, filename)
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PaddleOCR error: {e}")

@app.get("/")
def home():
    return {"status": "backend running 🚀"}
@app.post("/analyze")
async def analyze_resume(
    resume: UploadFile = File(..., description="PDF resume file"),
    job_description: str = Form(default="", description="Job description text (optional)"),
):
    """
    Analyze a resume PDF against an optional job description.

    Returns:
    - overall_score (0-100)
    - breakdown (semantic, keyword, format subscores)
    - matched_keywords / missing_keywords
    - critical_improvements (LLM or rule-based)
    - star_analysis (narrative summary)
    """
    # --- Validate file type ---
    if not resume.filename or not resume.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported. Please upload a .pdf resume.",
        )

    # --- Read & parse PDF ---
    try:
        pdf_bytes = await resume.read()
        if len(pdf_bytes) < 100:
            raise ValueError("PDF file appears to be empty.")
        resume_text = extract_text(pdf_bytes)
        if len(resume_text.strip()) < 50:
            raise ValueError("Could not extract readable text from PDF. Try a text-based PDF (not a scanned image).")
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF parsing error: {e}")

    # --- Score the resume ---
    try:
        scoring_data = score_resume(resume_text, job_description)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Scoring error: {e}")

    # --- Generate LLM / rule-based feedback ---
    try:
        feedback = generate_feedback(scoring_data, resume_text, job_description)
    except Exception as e:
        feedback = {
            "critical_improvements": ["Feedback generation failed. Please check logs."],
            "star_analysis": "",
            "ai_powered": False,
        }

    # --- Build final response ---
    return {
        "overall_score": scoring_data["overall_score"],
        "breakdown": scoring_data["breakdown"],
        "matched_keywords": scoring_data["matched_keywords"],
        "missing_keywords": scoring_data["missing_keywords"],
        "sections_detected": scoring_data["sections_detected"],
        "word_count": scoring_data["word_count"],
        "top_improvement": feedback.get("top_improvement", ""),
        "missing_critical_skills": feedback.get("missing_critical_skills", []),
        "bullet_point_rewrite": feedback.get("bullet_point_rewrite", {"original": "", "suggested": ""}),
        "formatting_tip": feedback.get("formatting_tip", ""),
        "star_analysis": feedback.get("star_analysis", ""),
        "ai_powered": feedback.get("ai_powered", False),
        "model_used": feedback.get("model", "rule-based"),
    }


# ---------------------------------------------------------------------------
# Dev runner
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host=host, port=port, reload=True)
