import os
import tempfile

from supabase import Client, create_client


def get_service_role_client() -> Client:
    url = (os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL") or "").strip().strip('"').strip("'")
    key = (os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or "").strip().strip('"').strip("'")
    if not url or not key:
        raise ValueError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for background tasks")
    return create_client(url, key)


def _extract_digital_pdf(file_path: str) -> str:
    """Fast-path digital PDF extraction using PyMuPDF (fitz) with page markers."""
    try:
        import fitz  # PyMuPDF

        doc = fitz.open(file_path)
        pages = []
        for idx, page in enumerate(doc, start=1):
            page_text = (page.get_text("text") or "").strip()
            if page_text:
                pages.append(f"--- Page {idx} ---\n{page_text}")
        doc.close()
        return "\n\n".join(pages).strip()
    except Exception as exc:
        print(f"PyMuPDF extraction failed, will try fallback: {exc}")
        return ""


def _extract_docx(file_path: str) -> str:
    """Fast-path DOCX extraction using python-docx (paragraphs + tables)."""
    try:
        from docx import Document

        doc = Document(file_path)
        parts: list[str] = []
        for para in doc.paragraphs:
            txt = para.text.strip()
            if txt:
                parts.append(txt)
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
        return "\n\n".join(parts).strip()
    except Exception as exc:
        print(f"python-docx extraction failed, will try Docling fallback: {exc}")
        return ""


def extract_text_from_storage(storage_path: str) -> str:
    """
    Download a document from Supabase Storage and extract text.
    Uses sub-second digital extraction (PyMuPDF / python-docx) first,
    falling back to Docling OCR only for scanned/complex documents.
    """
    supabase = get_service_role_client()

    response = supabase.storage.from_("contracts").download(storage_path)
    if not response:
        raise Exception("Failed to download file from storage")

    ext = ".docx" if storage_path.lower().endswith(".docx") else ".pdf"

    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
        temp_file.write(response)
        temp_file_path = temp_file.name

    try:
        # 1. Fast digital extraction
        if ext == ".pdf":
            fast_text = _extract_digital_pdf(temp_file_path)
        else:
            fast_text = _extract_docx(temp_file_path)

        if len(fast_text.strip()) >= 100:
            return fast_text

        # 2. Fallback to Docling if installed (handles scanned PDFs / OCR)
        try:
            from docling.document_converter import DocumentConverter

            converter = DocumentConverter()
            result = converter.convert(temp_file_path)
            return result.document.export_to_markdown()
        except ImportError:
            return fast_text
    finally:
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
