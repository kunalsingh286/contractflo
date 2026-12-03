import re

from fastembed import TextEmbedding

from app.api.deps import get_supabase_client

# Lazy-loaded singleton so Uvicorn boots fast under 512MB RAM on free tiers
_embedding_model: TextEmbedding | None = None


def get_embedding_model() -> TextEmbedding:
    """Return cached fastembed TextEmbedding model, initializing on first use."""
    global _embedding_model
    if _embedding_model is None:
        _embedding_model = TextEmbedding(model_name="BAAI/bge-small-en-v1.5")
    return _embedding_model

def chunk_markdown(text: str, max_chunk_length: int = 1000) -> list[dict]:
    """
    Intelligently chunks document text while tracking page numbers and section headings.
    """
    chunks = []
    current_section = "General"
    current_page: int | None = None
    chunk_page: int | None = None

    paragraphs = re.split(r'\n\s*\n', text)
    current_chunk_text = ""

    for para in paragraphs:
        para = para.strip()
        if not para:
            continue

        # Check for page marker injected by fast PDF parser
        page_match = re.match(r'^---\s*Page\s+(\d+)\s*---(?:\n(.*))?$', para, re.DOTALL)
        if page_match:
            current_page = int(page_match.group(1))
            remainder = (page_match.group(2) or "").strip()
            if not remainder:
                continue
            para = remainder

        # Check if paragraph starts with a markdown heading or numbered legal clause header
        md_match = re.match(r'^(#{1,6})\s+(.*)', para)
        clause_match = re.match(r'^((?:Section|Article|Clause)?\s*\d+(?:\.\d+)?[\.:]\s+[A-Z][A-Z0-9\s,&/\-()]{2,80})', para)
        if md_match or clause_match:
            if current_chunk_text:
                chunks.append({
                    "text": current_chunk_text.strip(),
                    "section_title": current_section,
                    "page_number": chunk_page,
                })
                current_chunk_text = ""
            current_section = (md_match.group(2) if md_match else clause_match.group(1)).strip()[:120]
            current_chunk_text = para + "\n\n"
            chunk_page = current_page
            continue

        if len(current_chunk_text) + len(para) > max_chunk_length and current_chunk_text:
            chunks.append({
                "text": current_chunk_text.strip(),
                "section_title": current_section,
                "page_number": chunk_page,
            })
            current_chunk_text = para + "\n\n"
            chunk_page = current_page
        else:
            if not current_chunk_text:
                chunk_page = current_page
            current_chunk_text += para + "\n\n"

    if current_chunk_text.strip():
        chunks.append({
            "text": current_chunk_text.strip(),
            "section_title": current_section,
            "page_number": chunk_page,
        })

    return chunks


def process_document_embeddings(organization_id: str, contract_id: str, document_id: str, text: str):
    """
    Chunks a document, generates embeddings locally using fastembed,
    and upserts them into Supabase pgvector table `contract_chunks`.
    """
    supabase = get_supabase_client()

    chunks = chunk_markdown(text)
    if not chunks:
        return

    documents = [chunk["text"] for chunk in chunks]

    try:
        # Remove stale chunks for this contract before re-indexing
        supabase.table("contract_chunks").delete().eq("contract_id", contract_id).execute()

        embeddings_generator = get_embedding_model().embed(documents)
        embeddings = list(embeddings_generator)

        records = []
        for i, chunk in enumerate(chunks):
            records.append({
                "organization_id": organization_id,
                "contract_id": contract_id,
                "contract_document_id": document_id,
                "section_title": chunk["section_title"],
                "page_number": chunk.get("page_number"),
                "text": chunk["text"],
                "embedding": embeddings[i].tolist(),
            })

        supabase.table("contract_chunks").insert(records).execute()
        print(f"Uploaded {len(records)} chunk embeddings to Supabase pgvector for contract {contract_id}")

    except Exception as e:
        print(f"WARNING: pgvector embedding skipped due to: {e}")
