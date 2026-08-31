from datetime import datetime, date
import re

def validate_fields_consistency(fields: dict, mrz_data: dict) -> dict:
    """
    Cross-validates extracted fields, verifies date chronologies,
    and checks consistency between visual zone and MRZ data.
    """
    checks = []
    score = 0
    flags = []
    
    current_year = 2026
    
    # 1. Date of Birth Validation
    dob_str = fields.get("date_of_birth") or (mrz_data.get("extracted_fields", {}).get("date_of_birth"))
    if dob_str:
        try:
            # Parse date
            match = re.search(r'(\d{4})[-/\.](\d{1,2})[-/\.](\d{1,2})', dob_str)
            if match:
                birth_year = int(match.group(1))
                age = current_year - birth_year
                if age < 16 or age > 115:
                    checks.append({"name": "Age Plausibility Check", "status": "FAIL", "detail": f"Implied age ({age} yrs) is improbable for an ID holder."})
                    flags.append("Implausible Age / DOB")
                    score += 35
                else:
                    checks.append({"name": "Age Plausibility Check", "status": "PASS", "detail": f"Valid holder age: {age} years"})
        except Exception:
            checks.append({"name": "Date of Birth Format", "status": "WARN", "detail": "Unrecognized date format"})
            
    # 2. Expiration Date Check
    exp_str = fields.get("expiry_date") or (mrz_data.get("extracted_fields", {}).get("expiry_date"))
    if exp_str:
        try:
            match = re.search(r'(\d{4})[-/\.](\d{1,2})[-/\.](\d{1,2})', exp_str)
            if match:
                exp_year = int(match.group(1))
                if exp_year < 2020:
                    checks.append({"name": "Document Expiration", "status": "FAIL", "detail": f"Document expired in {exp_year}"})
                    flags.append(f"Expired Document ({exp_year})")
                    score += 25
                else:
                    checks.append({"name": "Document Expiration", "status": "PASS", "detail": f"Document is valid through {exp_year}"})
        except Exception:
            pass

    # 3. Visual vs MRZ Consistency Check
    if mrz_data.get("has_mrz") and mrz_data.get("extracted_fields"):
        mrz_fields = mrz_data["extracted_fields"]
        mrz_doc_no = mrz_fields.get("document_number", "").upper()
        vis_doc_no = fields.get("document_number", "").upper()
        
        if vis_doc_no and mrz_doc_no:
            if vis_doc_no != mrz_doc_no:
                checks.append({"name": "Document Number Cross-Check", "status": "FAIL", "detail": f"Visual ({vis_doc_no}) != MRZ ({mrz_doc_no})"})
                flags.append("Visual / MRZ Document Number Mismatch")
                score += 50
            else:
                checks.append({"name": "Document Number Cross-Check", "status": "PASS", "detail": "Visual and MRZ match exactly"})

        # MRZ Checksum Status
        if not mrz_data.get("is_valid", False):
            checks.append({"name": "ICAO 9303 MRZ Checksum Parity", "status": "FAIL", "detail": "One or more MRZ check digits failed parity calculation"})
            flags.append("Invalid MRZ Checksum Digit")
            score += 50
        else:
            checks.append({"name": "ICAO 9303 MRZ Checksum Parity", "status": "PASS", "detail": "All modulo-10 check digits mathematically verified"})
    else:
        checks.append({"name": "MRZ Zone Verification", "status": "INFO", "detail": "Document does not possess an ICAO MRZ zone (standard for Driver Licenses / non-passport IDs)"})

    return {
        "score": min(100, score),
        "checks": checks,
        "flags": flags,
        "verdict": "FLAGGED" if score > 35 else ("SUSPICIOUS" if score > 15 else "PASSED")
    }
