import json
import os

import google.generativeai as genai

# Configure Gemini
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

# We define the JSON Schema manually because google-generativeai has bugs with nested Pydantic models ($ref and default fields)
contract_intelligence_schema = {
    "type": "OBJECT",
    "properties": {
        "contract_type": {"type": "STRING"},
        "parties": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "name": {"type": "STRING"},
                    "role": {"type": "STRING"}
                }
            }
        },
        "effective_date": {"type": "STRING"},
        "expiration_date": {"type": "STRING"},
        "renewal_date": {"type": "STRING"},
        "payment_terms": {"type": "STRING"},
        "confidence": {
            "type": "OBJECT",
            "properties": {
                "contract_type": {"type": "NUMBER"},
                "parties": {"type": "NUMBER"},
                "effective_date": {"type": "NUMBER"},
                "expiration_date": {"type": "NUMBER"},
                "renewal_date": {"type": "NUMBER"},
                "payment_terms": {"type": "NUMBER"}
            }
        }
    }
}

EXTRACTION_PROMPT = """
ROLE:
You are a contract intelligence extraction engine.

TASK:
Extract structured metadata from the supplied contract text.

RULES:
* Use only information present in the contract.
* Never invent or hallucinate missing information.
* Return null when information is unavailable.
* Preserve important legal meaning, especially for payment terms.
* Identify all relevant parties.
* Distinguish contract effective date from expiration/termination dates.
* Identify renewal dates or renewal mechanisms when explicitly present.
* Identify the contract type based on the actual content.
* Return valid structured JSON only, strictly matching the requested schema.
"""

def extract_contract_intelligence(text: str) -> dict:
    # Try OpenAI gpt-4o-mini if configured
    if os.getenv("OPENAI_API_KEY"):
        try:
            from app.services.openai_service import openai_extract_intelligence
            data = openai_extract_intelligence(text)
            data["model_name"] = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            return data
        except Exception as e:
            print(f"OpenAI extraction failed, falling back to Gemini: {e}")

    model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
    model = genai.GenerativeModel(model_name)
    
    response = model.generate_content(
        f"{EXTRACTION_PROMPT}\n\nCONTRACT TEXT:\n{text}",
        generation_config=genai.GenerationConfig(
            response_mime_type="application/json",
            temperature=0.0
        )
    )
    
    try:
        data = json.loads(response.text)
        data["model_name"] = model_name
        return data
    except Exception as e:
        raise ValueError(f"Failed to parse Gemini response: {e}")


