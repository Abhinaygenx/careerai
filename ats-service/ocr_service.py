"""
ocr_service.py — Optional PaddleOCR wrapper for scanned PDFs and resume images.
Lazy-loads PaddleOCR (https://github.com/PaddlePaddle/PaddleOCR) so the core
FastAPI server starts fast even if PaddleOCR dependencies are not installed.
"""
from __future__ import annotations

import io
import logging
from typing import Any

logger = logging.getLogger(__name__)

_ocr_instance: Any = None
_ocr_load_error: str | None = None


def is_paddleocr_available() -> bool:
    """Return True if paddleocr package can be imported."""
    try:
        import importlib.util
        return importlib.util.find_spec("paddleocr") is not None
    except Exception:
        return False


def _get_ocr():
    global _ocr_instance, _ocr_load_error
    if _ocr_instance is not None:
        return _ocr_instance
    if _ocr_load_error is not None:
        raise RuntimeError(_ocr_load_error)

    try:
        from paddleocr import PaddleOCR

        _ocr_instance = PaddleOCR(
            use_angle_cls=True,
            lang="en",
            show_log=False,
        )
        return _ocr_instance
    except Exception as exc:
        _ocr_load_error = f"PaddleOCR unavailable: {exc}"
        logger.warning(_ocr_load_error)
        raise RuntimeError(_ocr_load_error) from exc


def _extract_lines_from_result(result: Any) -> tuple[list[str], list[float]]:
    """Support both PaddleOCR 2.x list output and 3.x dict/object output."""
    lines: list[str] = []
    scores: list[float] = []

    if not result:
        return lines, scores

    # PaddleOCR 3.x style: iterable of result objects/dicts with rec_texts & rec_scores
    for item in result:
        if isinstance(item, dict) and "rec_texts" in item:
            rec_texts = item.get("rec_texts") or []
            rec_scores = item.get("rec_scores") or []
            for idx, txt in enumerate(rec_texts):
                clean = str(txt).strip()
                if clean:
                    lines.append(clean)
                    if idx < len(rec_scores):
                        scores.append(float(rec_scores[idx]))
            continue

        # PaddleOCR 2.x style: list of [box, (text, conf)]
        if isinstance(item, list):
            for det in item:
                if (
                    isinstance(det, (list, tuple))
                    and len(det) >= 2
                    and isinstance(det[1], (list, tuple))
                    and len(det[1]) >= 2
                ):
                    txt = str(det[1][0]).strip()
                    conf = float(det[1][1])
                    if txt:
                        lines.append(txt)
                        scores.append(conf)

    return lines, scores


def extract_text_with_paddleocr(file_bytes: bytes, filename: str = "resume.png") -> dict[str, Any]:
    """
    Run PaddleOCR on an image (PNG/JPG/WEBP) or PDF file (rendered page-by-page via pypdfium2).
    Returns dict: { text, lines, confidence, page_count, engine }.
    """
    import numpy as np
    from PIL import Image

    ocr = _get_ocr()
    lower = (filename or "").lower()
    images: list[Any] = []

    if lower.endswith(".pdf"):
        try:
            import pypdfium2 as pdfium
        except ImportError as exc:
            raise RuntimeError("Install pypdfium2 to OCR PDF files with PaddleOCR.") from exc

        pdf = pdfium.PdfDocument(file_bytes)
        max_pages = min(len(pdf), 6)
        for i in range(max_pages):
            page = pdf[i]
            bitmap = page.render(scale=2.0)
            pil_img = bitmap.to_pil().convert("RGB")
            images.append(np.array(pil_img))
    else:
        pil_img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
        images.append(np.array(pil_img))

    all_lines: list[str] = []
    all_scores: list[float] = []
    page_texts: list[str] = []

    for img_np in images:
        result = ocr.ocr(img_np, cls=True)
        lines, scores = _extract_lines_from_result(result)
        all_lines.extend(lines)
        all_scores.extend(scores)
        if lines:
            page_texts.append("\n".join(lines))

    avg_conf = round(sum(all_scores) / len(all_scores), 3) if all_scores else 0.0
    return {
        "text": "\n\n".join(page_texts).strip(),
        "lines": all_lines,
        "confidence": avg_conf,
        "page_count": len(images),
        "engine": "paddleocr",
    }

