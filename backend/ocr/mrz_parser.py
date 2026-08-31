import re

ICAO_WEIGHTS = [7, 3, 1]

def get_char_value(c: str) -> int:
    """Returns numeric value of MRZ character according to ICAO 9303."""
    c = c.upper()
    if '0' <= c <= '9':
        return int(c)
    elif 'A' <= c <= 'Z':
        return ord(c) - ord('A') + 10
    elif c == '<':
        return 0
    return 0

def calculate_checksum(data: str) -> int:
    """Calculates weighted modulo-10 checksum according to ICAO 9303 standard."""
    total = 0
    for i, char in enumerate(data):
        weight = ICAO_WEIGHTS[i % 3]
        val = get_char_value(char)
        total += val * weight
    return total % 10

def parse_mrz(lines: list[str]) -> dict:
    """
    Parses Machine Readable Zone (MRZ) according to ICAO Doc 9303 specifications.
    Validates check digits and extracts passenger/identity details.
    """
    cleaned_lines = [re.sub(r'[^A-Z0-9<]', '', l.strip().upper()) for l in lines if l.strip()]
    
    # Filter to only lines that look like MRZ (containing '<' or standard lengths)
    mrz_lines = [l for l in cleaned_lines if len(l) in [30, 36, 44] or ('<' in l and len(l) >= 25)]
    
    if not mrz_lines:
        return {
            "has_mrz": False,
            "is_valid": False,
            "format": "NONE",
            "extracted_fields": {},
            "checksum_results": {},
            "verdict": "NO_MRZ_DETECTED",
            "score": 0
        }
        
    # Standardize TD3 (2 lines of 44 chars)
    if len(mrz_lines) >= 2 and len(mrz_lines[0]) >= 40:
        l1 = mrz_lines[0].ljust(44, '<')[:44]
        l2 = mrz_lines[1].ljust(44, '<')[:44]
        return parse_td3(l1, l2)
        
    # Standardize TD1 (3 lines of 30 chars)
    elif len(mrz_lines) >= 3 and len(mrz_lines[0]) >= 28:
        l1 = mrz_lines[0].ljust(30, '<')[:30]
        l2 = mrz_lines[1].ljust(30, '<')[:30]
        l3 = mrz_lines[2].ljust(30, '<')[:30]
        return parse_td1(l1, l2, l3)
        
    # Standardize TD2 (2 lines of 36 chars)
    elif len(mrz_lines) >= 2:
        l1 = mrz_lines[0].ljust(36, '<')[:36]
        l2 = mrz_lines[1].ljust(36, '<')[:36]
        return parse_td2(l1, l2)
        
    return {
        "has_mrz": True,
        "is_valid": False,
        "format": "UNKNOWN",
        "raw_lines": mrz_lines,
        "verdict": "INVALID_MRZ_LENGTH",
        "score": 50
    }

def parse_td3(l1: str, l2: str) -> dict:
    """TD3 format (Passports: 2 lines of 44 chars)"""
    doc_type = l1[0:2].replace('<', '')
    issuing_country = l1[2:5].replace('<', '')
    
    names_part = l1[5:44]
    name_split = names_part.split('<<')
    surname = name_split[0].replace('<', ' ').strip()
    given_names = name_split[1].replace('<', ' ').strip() if len(name_split) > 1 else ""
    
    doc_number_raw = l2[0:9]
    doc_number_check = l2[9]
    doc_number = doc_number_raw.replace('<', '')
    
    nationality = l2[10:13].replace('<', '')
    dob_raw = l2[13:19]
    dob_check = l2[19]
    sex = l2[20].replace('<', 'U')
    expiry_raw = l2[21:27]
    expiry_check = l2[27]
    
    optional_data = l2[28:42]
    optional_check = l2[42] if l2[42] != '<' else None
    composite_check = l2[43]
    
    # Checksum calculations
    doc_calc = calculate_checksum(doc_number_raw)
    dob_calc = calculate_checksum(dob_raw)
    exp_calc = calculate_checksum(expiry_raw)
    
    # Composite data string: l2[0:10] + l2[13:20] + l2[21:43]
    composite_data = l2[0:10] + l2[13:20] + l2[21:43]
    comp_calc = calculate_checksum(composite_data)
    
    doc_valid = str(doc_calc) == doc_number_check
    dob_valid = str(dob_calc) == dob_check
    exp_valid = str(exp_calc) == expiry_check
    comp_valid = str(comp_calc) == composite_check
    
    all_valid = doc_valid and dob_valid and exp_valid and comp_valid
    
    checksums = {
        "document_number": {
            "value": doc_number,
            "check_digit": doc_number_check,
            "calculated": str(doc_calc),
            "valid": doc_valid
        },
        "date_of_birth": {
            "value": dob_raw,
            "check_digit": dob_check,
            "calculated": str(dob_calc),
            "valid": dob_valid
        },
        "expiration_date": {
            "value": expiry_raw,
            "check_digit": expiry_check,
            "calculated": str(exp_calc),
            "valid": exp_valid
        },
        "composite": {
            "check_digit": composite_check,
            "calculated": str(comp_calc),
            "valid": comp_valid
        }
    }
    
    # Format DOB (YYMMDD -> YYYY-MM-DD)
    dob_formatted = format_mrz_date(dob_raw, is_dob=True)
    expiry_formatted = format_mrz_date(expiry_raw, is_dob=False)
    
    return {
        "has_mrz": True,
        "format": "TD3 (Passport)",
        "is_valid": all_valid,
        "raw_lines": [l1, l2],
        "extracted_fields": {
            "document_type": doc_type or "PASSPORT",
            "issuing_country": issuing_country,
            "surname": surname,
            "given_names": given_names,
            "full_name": f"{given_names} {surname}".strip(),
            "document_number": doc_number,
            "nationality": nationality,
            "date_of_birth": dob_formatted,
            "raw_dob": dob_raw,
            "sex": "Male" if sex == 'M' else ("Female" if sex == 'F' else "Unspecified"),
            "expiry_date": expiry_formatted,
            "raw_expiry": expiry_raw
        },
        "checksum_results": checksums,
        "verdict": "PASSED" if all_valid else "CHECKSUM_FAILED",
        "score": 0 if all_valid else 70
    }

def parse_td1(l1: str, l2: str, l3: str) -> dict:
    """TD1 format (ID Cards: 3 lines of 30 chars)"""
    doc_type = l1[0:2].replace('<', '')
    issuing_country = l1[2:5].replace('<', '')
    doc_number_raw = l1[5:14]
    doc_number_check = l1[14]
    doc_number = doc_number_raw.replace('<', '')
    
    dob_raw = l2[0:6]
    dob_check = l2[6]
    sex = l2[7].replace('<', 'U')
    expiry_raw = l2[8:14]
    expiry_check = l2[14]
    nationality = l2[15:18].replace('<', '')
    
    composite_check = l2[29]
    
    names_part = l3[0:30]
    name_split = names_part.split('<<')
    surname = name_split[0].replace('<', ' ').strip()
    given_names = name_split[1].replace('<', ' ').strip() if len(name_split) > 1 else ""
    
    doc_calc = calculate_checksum(doc_number_raw)
    dob_calc = calculate_checksum(dob_raw)
    exp_calc = calculate_checksum(expiry_raw)
    
    # Composite string for TD1
    comp_calc = calculate_checksum(l1[5:30] + l2[0:7] + l2[8:15] + l2[18:29])
    
    doc_valid = str(doc_calc) == doc_number_check
    dob_valid = str(dob_calc) == dob_check
    exp_valid = str(exp_calc) == expiry_check
    comp_valid = str(comp_calc) == composite_check
    all_valid = doc_valid and dob_valid and exp_valid and comp_valid
    
    return {
        "has_mrz": True,
        "format": "TD1 (National ID)",
        "is_valid": all_valid,
        "raw_lines": [l1, l2, l3],
        "extracted_fields": {
            "document_type": doc_type or "ID_CARD",
            "issuing_country": issuing_country,
            "surname": surname,
            "given_names": given_names,
            "full_name": f"{given_names} {surname}".strip(),
            "document_number": doc_number,
            "nationality": nationality,
            "date_of_birth": format_mrz_date(dob_raw, is_dob=True),
            "sex": "Male" if sex == 'M' else ("Female" if sex == 'F' else "Unspecified"),
            "expiry_date": format_mrz_date(expiry_raw, is_dob=False)
        },
        "checksum_results": {
            "document_number": {"valid": doc_valid, "check_digit": doc_number_check, "calculated": str(doc_calc)},
            "date_of_birth": {"valid": dob_valid, "check_digit": dob_check, "calculated": str(dob_calc)},
            "expiration_date": {"valid": exp_valid, "check_digit": expiry_check, "calculated": str(exp_calc)},
            "composite": {"valid": comp_valid, "check_digit": composite_check, "calculated": str(comp_calc)}
        },
        "verdict": "PASSED" if all_valid else "CHECKSUM_FAILED",
        "score": 0 if all_valid else 70
    }

def parse_td2(l1: str, l2: str) -> dict:
    """TD2 format (ID Cards / Visas: 2 lines of 36 chars)"""
    doc_type = l1[0:2].replace('<', '')
    issuing_country = l1[2:5].replace('<', '')
    
    names_part = l1[5:36]
    name_split = names_part.split('<<')
    surname = name_split[0].replace('<', ' ').strip()
    given_names = name_split[1].replace('<', ' ').strip() if len(name_split) > 1 else ""
    
    doc_number_raw = l2[0:9]
    doc_number_check = l2[9]
    nationality = l2[10:13].replace('<', '')
    dob_raw = l2[13:19]
    dob_check = l2[19]
    sex = l2[20]
    expiry_raw = l2[21:27]
    expiry_check = l2[27]
    composite_check = l2[35]
    
    doc_valid = str(calculate_checksum(doc_number_raw)) == doc_number_check
    dob_valid = str(calculate_checksum(dob_raw)) == dob_check
    exp_valid = str(calculate_checksum(expiry_raw)) == expiry_check
    all_valid = doc_valid and dob_valid and exp_valid
    
    return {
        "has_mrz": True,
        "format": "TD2 (Visa / ID)",
        "is_valid": all_valid,
        "raw_lines": [l1, l2],
        "extracted_fields": {
            "document_type": doc_type or "VISA_OR_ID",
            "issuing_country": issuing_country,
            "full_name": f"{given_names} {surname}".strip(),
            "document_number": doc_number_raw.replace('<', ''),
            "nationality": nationality,
            "date_of_birth": format_mrz_date(dob_raw, is_dob=True),
            "sex": "Male" if sex == 'M' else ("Female" if sex == 'F' else "Unspecified"),
            "expiry_date": format_mrz_date(expiry_raw, is_dob=False)
        },
        "checksum_results": {
            "document_number": {"valid": doc_valid},
            "date_of_birth": {"valid": dob_valid},
            "expiration_date": {"valid": exp_valid}
        },
        "verdict": "PASSED" if all_valid else "CHECKSUM_FAILED",
        "score": 0 if all_valid else 70
    }

def format_mrz_date(yymmdd: str, is_dob: bool = True) -> str:
    """Converts YYMMDD into YYYY-MM-DD"""
    if len(yymmdd) != 6 or not yymmdd.isdigit():
        return yymmdd
    yy = int(yymmdd[0:2])
    mm = yymmdd[2:4]
    dd = yymmdd[4:6]
    
    current_year_two_digit = 26 # 2026
    if is_dob:
        century = 1900 if yy > current_year_two_digit else 2000
    else:
        century = 2000 if yy <= 80 else 1900
        
    return f"{century + yy}-{mm}-{dd}"
