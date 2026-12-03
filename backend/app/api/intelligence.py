import traceback

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from supabase import Client

from app.services.document_service import (
    extract_text_from_storage,
    get_service_role_client,
)
from app.services.embedding_service import process_document_embeddings
from app.services.gemini_service import extract_contract_intelligence

from .deps import (
    get_current_user,
    get_supabase_client,
    get_user_organization_id,
    verify_contract_access,
)

router = APIRouter(prefix="/contracts", tags=["Intelligence"])

def process_contract_background(contract_id: str, document_id: str, storage_path: str):
    supabase = get_service_role_client()
    try:
        # 1. Extract text with Docling
        text = extract_text_from_storage(storage_path)
        
        # Save extracted text
        supabase.table("contract_documents").update({
            "extracted_text": text
        }).eq("id", document_id).execute()
        
        if not text or len(text.strip()) < 50:
            supabase.table("contract_documents").update({
                "extraction_status": "requires_ocr",
                "extraction_error": "Extracted text is too short or empty."
            }).eq("id", document_id).execute()
            return
            
        # 2. Generate chunks and embeddings in Qdrant
        # We need the org_id to properly isolate vectors
        org_id = None
        org_res = supabase.table("contracts").select("organization_id").eq("id", contract_id).execute()
        if org_res.data:
            org_id = org_res.data[0]["organization_id"]
            process_document_embeddings(org_id, contract_id, document_id, text)
            
        # 3. Extract intelligence with Gemini
        intelligence = extract_contract_intelligence(text)
        
        # 3. Store intelligence in DB
        intel_data = intelligence
        
        # Parse numeric financial value safely
        raw_val = intel_data.get("contract_value")
        parsed_val = None
        if isinstance(raw_val, (int, float)) and raw_val >= 0:
            parsed_val = float(raw_val)
        elif isinstance(raw_val, str):
            try:
                parsed_val = float(raw_val.replace(",", "").replace("$", "").strip())
            except ValueError:
                parsed_val = None

        currency_val = (intel_data.get("currency") or "USD").strip().upper()[:10] if isinstance(intel_data.get("currency"), str) else "USD"
        auto_renew_val = bool(intel_data.get("auto_renew", False))

        db_data = {
            "contract_id": contract_id,
            "contract_document_id": document_id,
            "contract_type": intel_data.get("contract_type"),
            "parties": intel_data.get("parties"),
            "effective_date": intel_data.get("effective_date"),
            "expiration_date": intel_data.get("expiration_date"),
            "renewal_date": intel_data.get("renewal_date"),
            "payment_terms": intel_data.get("payment_terms"),
            "contract_value": parsed_val,
            "currency": currency_val,
            "auto_renew": auto_renew_val,
            "confidence": intel_data.get("confidence"),
            "model_name": intel_data.get("model_name", "gpt-4o-mini")
        }
        
        # Upsert intelligence (delete old if exists)
        supabase.table("contract_intelligence").delete().eq("contract_id", contract_id).execute()
        supabase.table("contract_intelligence").insert(db_data).execute()

        # Sync extracted dates & financial metadata back onto contracts table for dashboard/search
        contract_sync: dict = {
            "auto_renew": auto_renew_val,
            "currency": currency_val,
        }
        if parsed_val is not None:
            contract_sync["contract_value"] = parsed_val
        for date_col in ("effective_date", "expiration_date", "renewal_date"):
            val = intel_data.get(date_col)
            if isinstance(val, str) and len(val.strip()) == 10:
                try:
                    from datetime import date as _dt_date
                    _dt_date.fromisoformat(val.strip())
                    contract_sync[date_col] = val.strip()
                except ValueError:
                    pass
        if contract_sync:
            supabase.table("contracts").update(contract_sync).eq("id", contract_id).execute()
        
        # 4. Extract Risks (applying any workspace custom playbook rules)
        from app.services.risk_scoring import calculate_risk_score
        from app.services.risk_service import extract_contract_risks

        playbook_rules = None
        if org_id:
            try:
                org_cfg = supabase.table("organizations").select("playbook_rules").eq("id", org_id).limit(1).execute()
                if org_cfg.data:
                    playbook_rules = org_cfg.data[0].get("playbook_rules")
            except Exception:
                playbook_rules = None
        
        risks = extract_contract_risks(
            text,
            db_data.get("contract_type", "Unknown"),
            db_data,
            playbook_rules=playbook_rules,
        )
        score, level = calculate_risk_score(risks)
        risk_data = risks.model_dump()
        
        # Upsert risks
        supabase.table("contract_risks").delete().eq("contract_id", contract_id).execute()
        supabase.table("contract_risks").insert({
            "contract_id": contract_id,
            "contract_document_id": document_id,
            "risk_score": score,
            "risk_level": level,
            "findings": {
                "high": risk_data.get("high_risks", []),
                "medium": risk_data.get("medium_risks", []),
                "low": risk_data.get("low_risks", [])
            },
            "missing_clauses": risk_data.get("missing_clauses", []),
            "recommendations": []
        }).execute()
        
        # 5. Extract Obligations
        from app.services.obligation_service import extract_contract_obligations
        obs = extract_contract_obligations(text, db_data.get("contract_type", "Unknown"))
        
        # Upsert obligations
        supabase.table("obligations").delete().eq("contract_id", contract_id).execute()
        VALID_TYPES = {'deliverable', 'payment', 'notice', 'reporting', 'renewal', 'other'}
        VALID_DUE_DATE_TYPES = {'exact', 'relative', 'recurring', 'event_based', 'not_specified'}
        
        obs_insert_data = []
        for o in obs.obligations:
            ob_type = getattr(o, "type", "deliverable")
            if ob_type not in VALID_TYPES:
                ob_type = "deliverable"
                
            dd_type = getattr(o, "due_date_type", "not_specified")
            if dd_type not in VALID_DUE_DATE_TYPES:
                dd_type = "not_specified"

            due_date = getattr(o, "due_date", None)
            if due_date and (not isinstance(due_date, str) or len(due_date) != 10):
                due_date = None

            conf = getattr(o, "confidence", 0.95)
            try:
                conf = float(conf)
            except Exception:
                conf = 0.95

            obs_insert_data.append({
                "organization_id": org_id,
                "contract_id": contract_id,
                "contract_document_id": document_id,
                "type": ob_type,
                "title": o.title or "Obligation",
                "description": o.description or "",
                "responsible_party": getattr(o, "responsible_party", None),
                "counterparty": getattr(o, "counterparty", None),
                "due_date": due_date,
                "due_date_type": dd_type,
                "due_date_expression": getattr(o, "due_date_expression", None),
                "recurrence": getattr(o, "recurrence", None),
                "notice_period_days": getattr(o, "notice_period_days", None),
                "status": "open",
                "source_clause": getattr(o, "source_clause", None),
                "evidence": getattr(o, "evidence", None) or getattr(o, "source_clause", None) or "No evidence provided",
                "confidence": conf
            })
        if obs_insert_data:
            supabase.table("obligations").insert(obs_insert_data).execute()
            
        # 6. Mark completed & record audit event
        supabase.table("contract_documents").update({
            "extraction_status": "completed",
            "obligation_extraction_status": "completed"
        }).eq("id", document_id).execute()

        try:
            from app.services.audit_service import log_audit_event
            c_meta = supabase.table("contracts").select("title, uploaded_by").eq("id", contract_id).limit(1).execute()
            c_title = c_meta.data[0].get("title") if c_meta.data else "Contract"
            c_user = c_meta.data[0].get("uploaded_by") if c_meta.data else None
            if org_id and c_user:
                log_audit_event(
                    supabase=supabase,
                    organization_id=org_id,
                    user_id=c_user,
                    action="CONTRACT_ANALYZED",
                    resource_type="contract",
                    resource_id=contract_id,
                    metadata={"title": c_title, "risk_score": score, "risk_level": level},
                )
        except Exception:
            pass
        
    except Exception as e:
        print(f"Background extraction failed: {e}")
        print(traceback.format_exc())
        supabase.table("contract_documents").update({
            "extraction_status": "failed",
            "extraction_error": str(e)
        }).eq("id", document_id).execute()

@router.post("/{contract_id}/analyze")
def analyze_contract(
    contract_id: str,
    background_tasks: BackgroundTasks,
    user = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    # 1. Verify contract exists and user has access
    org_id = get_user_organization_id(supabase, user)
    contract = verify_contract_access(supabase, contract_id, org_id, "id, storage_path")
        
    storage_path = contract["storage_path"]
    
    # 2. Create or update contract_document record
    doc_res = supabase.table("contract_documents").select("id").eq("contract_id", contract_id).execute()
    if doc_res.data:
        document_id = doc_res.data[0]["id"]
        supabase.table("contract_documents").update({
            "extraction_status": "processing",
            "extraction_error": None
        }).eq("id", document_id).execute()
    else:
        new_doc = supabase.table("contract_documents").insert({
            "contract_id": contract_id,
            "extraction_status": "processing"
        }).execute()
        document_id = new_doc.data[0]["id"]
        
    # 3. Dispatch background task
    background_tasks.add_task(process_contract_background, contract_id, document_id, storage_path)
    
    return {"message": "Analysis started", "document_id": document_id, "status": "processing"}

@router.get("/{contract_id}/intelligence/status")
def get_intelligence_status(
    contract_id: str,
    user = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    org_id = get_user_organization_id(supabase, user)
    verify_contract_access(supabase, contract_id, org_id)
    doc_res = supabase.table("contract_documents").select("extraction_status, extraction_error").eq("contract_id", contract_id).order("created_at", desc=True).limit(1).execute()
    
    if not doc_res.data:
        return {"status": "none", "extraction_status": "none"}
        
    return doc_res.data[0]

@router.get("/{contract_id}/intelligence")
def get_intelligence(
    contract_id: str,
    user = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    org_id = get_user_organization_id(supabase, user)
    verify_contract_access(supabase, contract_id, org_id)
    intel_res = supabase.table("contract_intelligence").select("*").eq("contract_id", contract_id).execute()
    
    if not intel_res.data:
        raise HTTPException(status_code=404, detail="Intelligence not found")
        
    return intel_res.data[0]

@router.get("/{contract_id}/document-text")
def get_document_text(
    contract_id: str,
    user = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    """Return the raw extracted text from the contract document so the frontend can display it."""
    org_id = get_user_organization_id(supabase, user)
    verify_contract_access(supabase, contract_id, org_id)
    doc_res = (
        supabase.table("contract_documents")
        .select("extracted_text, extraction_status")
        .eq("contract_id", contract_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    
    if not doc_res.data:
        raise HTTPException(status_code=404, detail="Document not found")
    
    doc = doc_res.data[0]
    if doc.get("extraction_status") != "completed":
        raise HTTPException(status_code=400, detail="Text extraction is not yet complete")
    
    return {"extracted_text": doc.get("extracted_text", "")}
