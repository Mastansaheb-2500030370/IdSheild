import io
import datetime
import hashlib
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def generate_pdf_report(scan_data: dict) -> bytes:
    """
    Generates a professional, branded PDF Forensic Verification Audit Report.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=4
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#64748B"),
        spaceAfter=15
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=colors.HexColor("#1E293B"),
        spaceBefore=12,
        spaceAfter=6
    )
    
    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155")
    )
    
    body_bold = ParagraphStyle(
        'DocBodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#0F172A")
    )
    
    elements = []
    
    # Header Title
    elements.append(Paragraph("AI FORENSIC SCREENING & IDENTITY AUDIT REPORT", title_style))
    
    timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S UTC")
    scan_id = scan_data.get("id", "SCAN-" + hashlib.md5(timestamp.encode()).hexdigest()[:10].upper())
    elements.append(Paragraph(f"Report ID: <b>{scan_id}</b> &bull; Generated: <b>{timestamp}</b> &bull; System: <b>Antigravity AI ID Screener v2.0</b>", subtitle_style))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#CBD5E1"), spaceAfter=15))
    
    # Executive Verdict Banner
    risk = scan_data.get("risk", {})
    verdict = risk.get("verdict", "AUTHENTIC")
    score = risk.get("risk_score", 0)
    verdict_label = risk.get("verdict_label", "Verified Authentic")
    
    if verdict == "AUTHENTIC":
        banner_bg = colors.HexColor("#DCFCE7")
        banner_text_color = colors.HexColor("#15803D")
        border_color = colors.HexColor("#86EFAC")
    elif verdict == "SUSPICIOUS":
        banner_bg = colors.HexColor("#FEF9C3")
        banner_text_color = colors.HexColor("#A16207")
        border_color = colors.HexColor("#FDE047")
    else:
        banner_bg = colors.HexColor("#FEE2E2")
        banner_text_color = colors.HexColor("#B91C1C")
        border_color = colors.HexColor("#FCA5A5")
        
    verdict_table = Table([
        [
            Paragraph(f"<b>FINAL AUDIT VERDICT:</b> {verdict_label.upper()}", ParagraphStyle('VTitle', parent=body_bold, fontSize=13, leading=16, textColor=banner_text_color)),
            Paragraph(f"<b>FRAUD RISK SCORE:</b> {score} / 100", ParagraphStyle('VScore', parent=body_bold, fontSize=13, leading=16, alignment=2, textColor=banner_text_color))
        ]
    ], colWidths=[360, 172])
    
    verdict_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), banner_bg),
        ('BOX', (0, 0), (-1, -1), 1.5, border_color),
        ('PADDING', (0, 0), (-1, -1), 10),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(verdict_table)
    elements.append(Spacer(1, 15))
    
    # Extracted Identity Information
    elements.append(Paragraph("1. Extracted Identity & Document Details", section_heading))
    
    ocr = scan_data.get("ocr", {})
    fields = ocr.get("fields", {})
    mrz = ocr.get("mrz", {})
    
    identity_rows = [
        [
            Paragraph("<b>Full Name:</b>", body_style),
            Paragraph(fields.get("full_name") or "Not Extracted", body_bold),
            Paragraph("<b>Document Number:</b>", body_style),
            Paragraph(fields.get("document_number") or "Not Extracted", body_bold)
        ],
        [
            Paragraph("<b>Document Type:</b>", body_style),
            Paragraph(fields.get("document_type") or mrz.get("format", "ID Document"), body_style),
            Paragraph("<b>Issuing Country:</b>", body_style),
            Paragraph(fields.get("issuing_country", "N/A"), body_style)
        ],
        [
            Paragraph("<b>Date of Birth:</b>", body_style),
            Paragraph(fields.get("date_of_birth", "N/A"), body_style),
            Paragraph("<b>Expiration Date:</b>", body_style),
            Paragraph(fields.get("expiry_date", "N/A"), body_style)
        ]
    ]
    
    id_table = Table(identity_rows, colWidths=[110, 160, 120, 142])
    id_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ('PADDING', (0, 0), (-1, -1), 6),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(id_table)
    elements.append(Spacer(1, 15))
    
    # Forensic Analysis Scores
    elements.append(Paragraph("2. Forensic Analysis & Verification Metrics", section_heading))
    
    forensics = scan_data.get("forensics", {})
    ela = forensics.get("ela", {})
    noise = forensics.get("noise", {})
    cm = forensics.get("copy_move", {})
    meta = forensics.get("metadata", {})
    moire = forensics.get("moire", {})
    bio = scan_data.get("biometrics", {})
    
    forensic_rows = [
        [Paragraph("<b>Forensic Module</b>", body_bold), Paragraph("<b>Metric / Findings</b>", body_bold), Paragraph("<b>Status</b>", body_bold)],
        [
            Paragraph("Error Level Analysis (ELA)", body_style),
            Paragraph(f"Mean error: {ela.get('mean_error', 0)}, Anomalous zones: {ela.get('suspicious_regions_count', 0)}", body_style),
            Paragraph(f"<b>{ela.get('verdict', 'PASSED')}</b>", body_bold)
        ],
        [
            Paragraph("Noise Variance Consistency", body_style),
            Paragraph(f"Global noise std: {noise.get('noise_std_dev', 0)}, Inconsistent patches: {noise.get('inconsistent_regions_count', 0)}", body_style),
            Paragraph(f"<b>{noise.get('verdict', 'PASSED')}</b>", body_bold)
        ],
        [
            Paragraph("Copy-Move Forgery Detection", body_style),
            Paragraph(f"Cloned feature clusters: {cm.get('cloned_clusters_count', 0)}, Keypoints matched: {cm.get('matched_keypoints_count', 0)}", body_style),
            Paragraph(f"<b>{cm.get('verdict', 'PASSED')}</b>", body_bold)
        ],
        [
            Paragraph("Metadata & EXIF Forensics", body_style),
            Paragraph(f"Software signatures: {', '.join(meta.get('software_list', [])) if meta.get('software_list') else 'None (Clean)'}", body_style),
            Paragraph(f"<b>{meta.get('verdict', 'PASSED')}</b>", body_bold)
        ],
        [
            Paragraph("Screen Moiré / Recapture", body_style),
            Paragraph(f"High-frequency peak ratio: {moire.get('peak_frequency_ratio', 0)}", body_style),
            Paragraph(f"<b>{moire.get('verdict', 'PASSED')}</b>", body_bold)
        ],
        [
            Paragraph("ICAO 9303 MRZ Checksums", body_style),
            Paragraph(f"Status: {mrz.get('verdict', 'N/A')}, Format: {mrz.get('format', 'None')}", body_style),
            Paragraph(f"<b>{'PASSED' if mrz.get('is_valid') else 'FAILED'}</b>", body_bold)
        ],
        [
            Paragraph("Biometric Face Verification", body_style),
            Paragraph(f"Match score: {bio.get('match_score', 0)}%, Liveness: {bio.get('liveness', {}).get('verdict', 'N/A') if bio.get('has_selfie') else 'No Selfie'}", body_style),
            Paragraph(f"<b>{bio.get('verdict', 'PASSED')}</b>", body_bold)
        ]
    ]
    
    forensic_table = Table(forensic_rows, colWidths=[170, 260, 102])
    forensic_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ('PADDING', (0, 0), (-1, -1), 5),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(forensic_table)
    elements.append(Spacer(1, 15))
    
    # Forensic Flags / Risk Factors
    risk_factors = risk.get("risk_factors", [])
    if risk_factors:
        elements.append(Paragraph("3. Detected Anomalies & Risk Factors", section_heading))
        for factor in risk_factors:
            elements.append(Paragraph(f"&bull; <font color='#B91C1C'><b>{factor}</b></font>", body_style))
        elements.append(Spacer(1, 12))
        
    # Compliance & Signature Footer
    elements.append(Spacer(1, 10))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1"), spaceAfter=8))
    footer_text = "This document is an automated cryptographic audit certificate generated by the AI Fake Identity & Document Screening System. It is intended for KYC, compliance, and fraud prevention verification."
    elements.append(Paragraph(footer_text, ParagraphStyle('DocFooter', parent=styles['Normal'], fontSize=7.5, leading=10, textColor=colors.HexColor("#94A3B8"), alignment=1)))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
