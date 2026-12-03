"""Generate realistic sample contract PDFs for ContractFlo Capstone demonstration."""

import os
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from reportlab.lib import colors

os.makedirs("sample_contracts", exist_ok=True)

def create_pdf(filename: str, title: str, paragraphs: list[tuple[str, str]]):
    filepath = os.path.join("sample_contracts", filename)
    doc = SimpleDocTemplate(filepath, pagesize=letter, rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0f172a'),
        alignment=1, # Center
        spaceAfter=15
    )
    
    section_title_style = ParagraphStyle(
        'SectionTitle',
        parent=styles['Heading2'],
        fontSize=12,
        leading=16,
        textColor=colors.HexColor('#1e293b'),
        spaceBefore=10,
        spaceAfter=4,
        fontName='Helvetica-Bold'
    )
    
    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#334155'),
        spaceAfter=6
    )

    story = []
    story.append(Paragraph(title, title_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#cbd5e1'), spaceAfter=15))

    for heading, text in paragraphs:
        if heading:
            story.append(Paragraph(heading, section_title_style))
        story.append(Paragraph(text, body_style))
        story.append(Spacer(1, 4))

    doc.build(story)
    print(f"Generated: {filepath}")


# ─── 1. SaaS Agreement (High Risk) ───────────────────────────────────────────
saas_paragraphs = [
    ("1. PARTIES & RECITALS", 
     "This Cloud Software License and Master Services Agreement (the 'Agreement') is entered into as of January 15, 2026 (the 'Effective Date'), by and between Acme Cloud Solutions Inc., a Delaware corporation ('Vendor'), and Vertex Enterprises LLC, a California limited liability company ('Client')."),
    
    ("2. TERM AND AUTOMATIC RENEWAL", 
     "This Agreement shall commence on the Effective Date and remain in full force and effect until January 14, 2027 (the 'Initial Term'). Thereafter, this Agreement shall automatically renew for successive one-year renewal terms unless either party provides written notice of non-renewal at least sixty (60) days prior to the expiration of the then-current term."),
    
    ("3. FEES AND PAYMENT TERMS", 
     "Client shall pay Vendor an annual subscription fee of Forty-Five Thousand United States Dollars ($45,000 USD). Invoices shall be payable within thirty (30) days from the invoice date (Net 30). Late payments shall incur a penalty interest rate of 1.5% per month."),
    
    ("4. SERVICE LEVEL AGREEMENT & SECURITY AUDIT", 
     "Vendor agrees to maintain a 99.9% uptime availability for the Hosted Service. Furthermore, Vendor shall provide Client with a quarterly third-party penetration test and SOC 2 compliance report within thirty (30) days following the end of each calendar quarter."),
    
    ("5. INDEMNIFICATION AND LIABILITY (HIGH RISK)", 
     "Client shall defend, indemnify, and hold harmless Vendor, its officers, directors, and affiliates from and against any and all claims, losses, damages, liabilities, and expenses arising out of Client's use of the Service. NOTWITHSTANDING ANYTHING TO THE CONTRARY, VENDOR'S TOTAL AGGREGATE LIABILITY ARISING OUT OF OR RELATED TO THIS AGREEMENT SHALL BE STRICTLY LIMITED TO ONE HUNDRED DOLLARS ($100), AND CLIENT'S LIABILITY FOR BREACH OR DATA INCIDENTS SHALL BE UNLIMITED AND UNCAPPED."),
    
    ("6. INTELLECTUAL PROPERTY & DATA RIGHTS", 
     "All feedback, modifications, custom configurations, and derivatives created during the term of this Agreement shall become the sole and exclusive property of Vendor upon creation, and Client hereby assigns all rights therein."),
    
    ("7. GOVERNING LAW & JURISDICTION", 
     "This Agreement shall be governed by, construed, and enforced in accordance with the laws of the State of New York, without regard to conflict of laws principles.")
]

# ─── 2. Mutual NDA (Low Risk) ────────────────────────────────────────────────
nda_paragraphs = [
    ("1. PREAMBLE", 
     "This Mutual Non-Disclosure Agreement ('Agreement') is made effective as of March 1, 2026 (the 'Effective Date'), by and between ContractFlo Technologies Inc. ('ContractFlo') and Horizon Ventures Ltd. ('Partner'). Each party may disclose confidential business information to the other."),
    
    ("2. DEFINITION OF CONFIDENTIAL INFORMATION", 
     "'Confidential Information' refers to any proprietary information, technical data, trade secrets, software code, financial plans, or business strategies disclosed by one party ('Disclosing Party') to the other ('Receiving Party'), whether orally or in tangible form, marked as confidential or reasonably understood to be confidential."),
    
    ("3. OBLIGATIONS OF RECEIVING PARTY", 
     "The Receiving Party agrees to hold all Confidential Information in strict confidence and protect it with the same degree of care it uses for its own confidential information, but in no event less than reasonable care. The Receiving Party shall not disclose Confidential Information to any third party without prior written consent, except to employees and contractors with a need to know."),
    
    ("4. TERM AND TERMINATION", 
     "This Agreement shall govern disclosures made during a period of two (2) years from the Effective Date (the 'Term'). The confidentiality obligations regarding trade secrets and confidential records shall survive for three (3) years following the termination or expiration of this Agreement."),
    
    ("5. RETURN OF MATERIALS", 
     "Within fourteen (14) days upon written request of the Disclosing Party or upon expiration of this Agreement, the Receiving Party shall return or certify destruction of all documents, files, and copies containing Confidential Information."),
    
    ("6. GOVERNING LAW", 
     "This Agreement shall be governed by and interpreted under the laws of the State of Delaware.")
]

# ─── 3. Consulting Services Agreement (Expiring Soon) ─────────────────────────
consulting_paragraphs = [
    ("1. ENGAGEMENT AND PARTIES", 
     "This Professional Consulting Agreement (the 'Agreement') is made effective as of November 1, 2025, between Apex Digital Partners ('Consultant') and Nova FinTech Inc. ('Company')."),
    
    ("2. SCOPE OF SERVICES & DELIVERABLES", 
     "Consultant shall provide software architecture consulting, API integrations, and cloud infrastructure optimization. Consultant must submit bi-weekly progress reports and sprint deliverables every alternate Friday."),
    
    ("3. COMPENSATION & INVOICING", 
     "Company agrees to pay Consultant a monthly fixed retainer of Eight Thousand Five Hundred Dollars ($8,500 USD). Invoices shall be submitted on the 1st day of each calendar month and are payable net fifteen (15) days."),
    
    ("4. TERM AND EXPIRATION", 
     "This Agreement shall expire on November 30, 2026. The parties may extend this Agreement by mutual written amendment provided notice of intent to extend is communicated at least thirty (30) days prior to expiration (no later than October 31, 2026)."),
    
    ("5. STANDARD OF WORK AND WARRANTIES", 
     "Consultant warrants that all services rendered hereunder will be performed in a professional, workmanlike manner in conformity with standard commercial practices."),
    
    ("6. GOVERNING LAW", 
     "This Agreement shall be construed in accordance with the laws of the State of California.")
]

if __name__ == "__main__":
    create_pdf("Acme_SaaS_Master_Agreement_High_Risk.pdf", "MASTER CLOUD SERVICES & SOFTWARE LICENSE AGREEMENT", saas_paragraphs)
    create_pdf("Standard_Mutual_NDA_Low_Risk.pdf", "MUTUAL NON-DISCLOSURE & CONFIDENTIALITY AGREEMENT", nda_paragraphs)
    create_pdf("Apex_Consulting_Services_Agreement.pdf", "PROFESSIONAL SERVICES & CONSULTING AGREEMENT", consulting_paragraphs)
    print("All 3 demo contracts generated successfully in sample_contracts/ folder.")
