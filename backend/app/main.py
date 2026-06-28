"""
FinSight AI - FastAPI Application
Main entry point for the backend server.

Exposes:
  GET  /         -> basic info
  GET  /health   -> health check
  POST /analyze  -> upload financial files (PDF / CSV / Excel / image),
                    run the multi-agent pipeline, return the report.
"""

import os
import shutil
import tempfile

from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.services.file_parser import parse_pdf, parse_csv, parse_excel
from app.agents.orchestrator import analyze

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Multimodal multi-agent financial analyst — analyzes PDFs, charts, and spreadsheets.",
    openapi_version="3.0.2",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# File extensions we recognize, grouped by how they're handled
PDF_EXTS = {".pdf"}
CSV_EXTS = {".csv"}
EXCEL_EXTS = {".xlsx", ".xls"}
IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


@app.get("/")
def root():
    return {"app": settings.APP_NAME, "version": settings.APP_VERSION, "status": "running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


def _save_temp(upload: UploadFile) -> str:
    """Save an uploaded file to a temp path and return that path."""
    suffix = os.path.splitext(upload.filename)[1].lower()
    fd, temp_path = tempfile.mkstemp(suffix=suffix)
    with os.fdopen(fd, "wb") as f:
        shutil.copyfileobj(upload.file, f)
    return temp_path


@app.post("/analyze")
async def analyze_files(files: list[UploadFile] = File(...)):
    """
    Upload one or more financial files and get a unified analysis.

    Accepts any mix of:
      - PDF   (.pdf)            -> Document Agent
      - CSV   (.csv)            -> Data Agent
      - Excel (.xlsx, .xls)     -> Data Agent
      - Image (.png/.jpg/...)   -> Vision Agent (charts)

    Returns the synthesized financial report.
    """
    document_text = ""
    data_text = ""
    image_path = ""
    temp_paths = []
    processed = []

    try:
        for upload in files:
            ext = os.path.splitext(upload.filename)[1].lower()
            temp_path = _save_temp(upload)
            temp_paths.append(temp_path)

            if ext in PDF_EXTS:
                document_text += parse_pdf(temp_path) + "\n\n"
                processed.append(f"{upload.filename} (PDF → Document Agent)")
            elif ext in CSV_EXTS:
                data_text += parse_csv(temp_path) + "\n\n"
                processed.append(f"{upload.filename} (CSV → Data Agent)")
            elif ext in EXCEL_EXTS:
                data_text += parse_excel(temp_path) + "\n\n"
                processed.append(f"{upload.filename} (Excel → Data Agent)")
            elif ext in IMAGE_EXTS:
                image_path = temp_path  # Vision agent reads the path directly
                processed.append(f"{upload.filename} (Image → Vision Agent)")
            else:
                processed.append(f"{upload.filename} (UNSUPPORTED — skipped)")

        # Guardrail: nothing usable uploaded
        if not any([document_text.strip(), data_text.strip(), image_path.strip()]):
            return {"error": "No supported files found. Upload a PDF, CSV, Excel, or image."}

        # Run the full multi-agent pipeline
        result = analyze(
            document_text=document_text,
            data_text=data_text,
            image_path=image_path,
        )

        return {
            "processed_files": processed,
            "report": result.get("final_report", ""),
        }

    finally:
        # Always clean up temp files
        for path in temp_paths:
            if os.path.exists(path):
                os.remove(path)