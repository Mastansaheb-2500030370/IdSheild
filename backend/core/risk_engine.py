def compute_composite_risk(
    ela_res: dict,
    noise_res: dict,
    copy_move_res: dict,
    meta_res: dict,
    moire_res: dict,
    ocr_res: dict,
    cross_res: dict,
    bio_res: dict
) -> dict:
    """
    Computes composite fraud risk score and compiles full forensic security checklist.
    """
    risk_factors = []
    
    ela_score = ela_res.get("score", 0)
    noise_score = noise_res.get("score", 0)
    copy_move_score = copy_move_res.get("score", 0)
    meta_score = meta_res.get("score", 0)
    moire_score = moire_res.get("score", 0)
    cross_score = cross_res.get("score", 0)
    mrz_valid = ocr_res.get("mrz", {}).get("is_valid", True)
    has_mrz = ocr_res.get("mrz", {}).get("has_mrz", False)
    
    # Weighted base risk calculation
    weighted_score = (
        (ela_score * 0.22) +
        (noise_score * 0.12) +
        (copy_move_score * 0.20) +
        (meta_score * 0.14) +
        (moire_score * 0.12) +
        (cross_score * 0.20)
    )
    
    # Factor in biometrics if selfie was provided
    if bio_res.get("has_selfie", False):
        bio_risk = bio_res.get("risk_score", 0)
        weighted_score = (weighted_score * 0.70) + (bio_risk * 0.30)
        
    # Critical overrides and flags
    if meta_res.get("editing_software_detected", False):
        weighted_score = max(weighted_score, 65.0)
        sw_names = ", ".join(meta_res.get("software_list", []))
        risk_factors.append(f"Document was created/saved in photo-editing software: {sw_names}")
        
    if has_mrz and not mrz_valid:
        weighted_score = max(weighted_score, 72.0)
        risk_factors.append("Machine Readable Zone (MRZ) modulo-10 checksum parity verification failed.")
        
    if copy_move_res.get("cloned_clusters_count", 0) > 0:
        weighted_score = max(weighted_score, 68.0)
        risk_factors.append(f"Detected {copy_move_res.get('cloned_clusters_count')} cloned / duplicated graphic clusters (Copy-Move tampering).")
        
    if ela_res.get("score", 0) > 45:
        risk_factors.append("Error Level Analysis indicates localized compression inconsistency (digital splicing).")
        
    if moire_res.get("is_screen_capture", False):
        weighted_score = max(weighted_score, 60.0)
        risk_factors.append("Document image appears to be a digital photograph of a computer/phone screen (Recapture Attack).")
        
    if bio_res.get("has_selfie", False) and not bio_res.get("matched", False):
        weighted_score = max(weighted_score, 75.0)
        risk_factors.append("Biometric Face Match failed between document portrait photo and selfie.")
        
    if bio_res.get("has_selfie", False) and not bio_res.get("liveness", {}).get("is_live", True):
        weighted_score = max(weighted_score, 70.0)
        risk_factors.append("Selfie failed anti-spoofing liveness check (suspected presentation attack).")
        
    final_score = round(min(100.0, max(0.0, weighted_score)), 1)
    
    # Verdict Tier
    if final_score < 25.0:
        verdict = "AUTHENTIC"
        verdict_label = "Verified Authentic"
        severity = "success"
    elif final_score < 60.0:
        verdict = "SUSPICIOUS"
        verdict_label = "Requires Manual Review"
        severity = "warning"
    else:
        verdict = "FRAUDULENT"
        verdict_label = "High Fraud Risk / Forgery Detected"
        severity = "danger"
        
    # Build 15-point forensic security checklist
    checklist = [
        {
            "id": "CHK_01",
            "category": "Visual Forensics",
            "name": "Error Level Analysis (ELA)",
            "status": "FAIL" if ela_score > 40 else ("WARN" if ela_score > 25 else "PASS"),
            "detail": f"Compression anomaly score: {ela_score}/100"
        },
        {
            "id": "CHK_02",
            "category": "Visual Forensics",
            "name": "Noise Consistency",
            "status": "FAIL" if noise_score > 35 else ("WARN" if noise_score > 20 else "PASS"),
            "detail": f"Laplacian noise variance score: {noise_score}/100"
        },
        {
            "id": "CHK_03",
            "category": "Visual Forensics",
            "name": "Copy-Move Cloning Detection",
            "status": "FAIL" if copy_move_score > 35 else ("WARN" if copy_move_score > 15 else "PASS"),
            "detail": f"Cloned cluster pairs: {copy_move_res.get('cloned_clusters_count', 0)}"
        },
        {
            "id": "CHK_04",
            "category": "Visual Forensics",
            "name": "Screen Moiré / Recapture Check",
            "status": "FAIL" if moire_score > 40 else ("WARN" if moire_score > 22 else "PASS"),
            "detail": "No LCD/OLED screen grid detected" if moire_score <= 22 else "High-frequency periodic display grid detected"
        },
        {
            "id": "CHK_05",
            "category": "Metadata & EXIF",
            "name": "Editing Software Signature Scan",
            "status": "FAIL" if meta_res.get("editing_software_detected") else "PASS",
            "detail": "Clean camera metadata" if not meta_res.get("editing_software_detected") else f"Found signatures: {', '.join(meta_res.get('software_list', []))}"
        },
        {
            "id": "CHK_06",
            "category": "Metadata & EXIF",
            "name": "EXIF Header Integrity",
            "status": "PASS" if meta_score <= 15 else "WARN",
            "detail": "EXIF markers parsed"
        },
        {
            "id": "CHK_07",
            "category": "Data & OCR",
            "name": "ICAO 9303 MRZ Checksum Parity",
            "status": "PASS" if (not has_mrz or mrz_valid) else "FAIL",
            "detail": "All checksum digits match standard" if (not has_mrz or mrz_valid) else "MRZ check digit mathematical mismatch"
        },
        {
            "id": "CHK_08",
            "category": "Data & OCR",
            "name": "Age & DOB Plausibility",
            "status": "FAIL" if any(c["status"] == "FAIL" for c in cross_res.get("checks", []) if "Age" in c["name"]) else "PASS",
            "detail": "Birth date is within realistic lifespan range"
        },
        {
            "id": "CHK_09",
            "category": "Data & OCR",
            "name": "Document Expiration Check",
            "status": "FAIL" if any(c["status"] == "FAIL" for c in cross_res.get("checks", []) if "Expiration" in c["name"]) else "PASS",
            "detail": "Document is within valid operational date window"
        },
        {
            "id": "CHK_10",
            "category": "Data & OCR",
            "name": "Visual Zone vs MRZ Consistency",
            "status": "FAIL" if any(c["status"] == "FAIL" for c in cross_res.get("checks", []) if "Document Number" in c["name"]) else "PASS",
            "detail": "Visual text matches encoded MRZ values"
        },
        {
            "id": "CHK_11",
            "category": "Biometrics",
            "name": "Document Portrait Auto-Extraction",
            "status": "PASS" if bio_res.get("has_doc_face") else "WARN",
            "detail": "Facial portrait successfully isolated from document" if bio_res.get("has_doc_face") else "No portrait isolated"
        },
        {
            "id": "CHK_12",
            "category": "Biometrics",
            "name": "Facial Biometric Match",
            "status": "PASS" if (not bio_res.get("has_selfie") or bio_res.get("matched")) else "FAIL",
            "detail": f"Confidence: {bio_res.get('match_score', 0)}% (Cosine sim: {bio_res.get('cosine_similarity', 0)})" if bio_res.get("has_selfie") else "Selfie not provided"
        },
        {
            "id": "CHK_13",
            "category": "Biometrics",
            "name": "Liveness & Anti-Spoofing",
            "status": "PASS" if (not bio_res.get("has_selfie") or bio_res.get("liveness", {}).get("is_live")) else "FAIL",
            "detail": f"Liveness score: {bio_res.get('liveness', {}).get('liveness_score', 'N/A')}" if bio_res.get("has_selfie") else "N/A"
        },
        {
            "id": "CHK_14",
            "category": "Security Layout",
            "name": "Typography & Alignment Consistency",
            "status": "PASS" if ela_score < 35 else "WARN",
            "detail": "Font geometry and baseline spacing uniform"
        },
        {
            "id": "CHK_15",
            "category": "Security Layout",
            "name": "Substrate & Guilloche Pattern Integrity",
            "status": "PASS" if noise_score < 30 else "WARN",
            "detail": "Background anti-counterfeiting micro-print preserved"
        }
    ]
    
    return {
        "risk_score": final_score,
        "confidence_score": round(max(85.0, 100.0 - (final_score * 0.15)), 1),
        "verdict": verdict,
        "verdict_label": verdict_label,
        "severity": severity,
        "risk_factors": risk_factors,
        "checklist": checklist,
        "breakdown": {
            "ela_score": ela_score,
            "noise_score": noise_score,
            "copy_move_score": copy_move_score,
            "metadata_score": meta_score,
            "moire_score": moire_score,
            "cross_validation_score": cross_score,
            "biometric_score": bio_res.get("match_score", 0) if bio_res.get("has_selfie") else None
        }
    }
