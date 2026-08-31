import cv2
import numpy as np
from ocr.mrz_parser import calculate_checksum

def draw_face_portrait(img: np.ndarray, x: int, y: int, w: int, h: int, is_alternate: bool = False) -> np.ndarray:
    """Draws a portrait face within a specific bounding rectangle."""
    out = img.copy()
    cx = x + w // 2
    cy = y + h // 2
    rx = int(w * 0.35)
    ry = int(h * 0.42)
    
    # Skin & hair color
    skin = (195, 215, 240) if not is_alternate else (150, 180, 220)
    hair = (40, 45, 60) if not is_alternate else (30, 80, 150)
    eyes = (60, 45, 35)
    
    # Face oval
    cv2.ellipse(out, (cx, cy), (rx, ry), 0, 0, 360, skin, -1)
    
    # Hair
    cv2.ellipse(out, (cx, cy - int(ry * 0.45)), (int(rx * 1.05), int(ry * 0.7)), 0, 180, 360, hair, -1)
    
    # Eyes
    eye_dx = int(rx * 0.42)
    eye_y = cy - int(ry * 0.1)
    cv2.circle(out, (cx - eye_dx, eye_y), int(rx * 0.14), (255, 255, 255), -1)
    cv2.circle(out, (cx + eye_dx, eye_y), int(rx * 0.14), (255, 255, 255), -1)
    cv2.circle(out, (cx - eye_dx, eye_y), int(rx * 0.08), eyes, -1)
    cv2.circle(out, (cx + eye_dx, eye_y), int(rx * 0.08), eyes, -1)
    
    # Eyebrows
    cv2.line(out, (cx - eye_dx - 6, eye_y - 8), (cx - eye_dx + 6, eye_y - 10), hair, 2)
    cv2.line(out, (cx + eye_dx - 6, eye_y - 10), (cx + eye_dx + 6, eye_y - 8), hair, 2)
    
    # Nose & Mouth
    cv2.line(out, (cx, eye_y + 4), (cx - 2, cy + int(ry * 0.2)), (160, 180, 210), 2)
    cv2.ellipse(out, (cx, cy + int(ry * 0.45)), (int(rx * 0.35), int(ry * 0.15)), 0, 0, 180, (110, 110, 200), 2)
    
    # Shirt
    cv2.ellipse(out, (cx, y + h + int(h * 0.2)), (int(w * 0.65), int(h * 0.35)), 0, 180, 360, (180, 120, 80) if not is_alternate else (80, 140, 180), -1)
    return out

def create_sample_passport(tampered: bool = False, bad_mrz: bool = False) -> tuple[np.ndarray, np.ndarray]:
    """Generates a clean synthetic passport document and matching selfie."""
    canvas = np.ones((500, 800, 3), dtype=np.uint8) * 248
    
    # Header
    cv2.rectangle(canvas, (0, 0), (800, 55), (35, 45, 90), -1)
    cv2.putText(canvas, "PASSPORT / PASSEPORT", (35, 38), cv2.FONT_HERSHEY_SIMPLEX, 0.85, (255, 255, 255), 2)
    cv2.putText(canvas, "UTOPIA", (660, 38), cv2.FONT_HERSHEY_SIMPLEX, 0.85, (255, 255, 255), 2)
    
    # Photo box on left
    cv2.rectangle(canvas, (40, 80), (220, 320), (230, 230, 230), -1)
    cv2.rectangle(canvas, (40, 80), (220, 320), (180, 190, 200), 2)
    canvas = draw_face_portrait(canvas, 40, 80, 180, 240, is_alternate=False)
    
    # Document Fields
    cv2.putText(canvas, "Type: P", (250, 100), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (100, 100, 100), 1)
    cv2.putText(canvas, "Country: UTO", (460, 100), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (100, 100, 100), 1)
    
    doc_no = "A12345678" if not bad_mrz else "A99999999"
    cv2.putText(canvas, f"Passport No: {doc_no}", (250, 135), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (15, 23, 42), 2)
    
    cv2.putText(canvas, "Surname: STERLING", (250, 175), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (15, 23, 42), 2)
    cv2.putText(canvas, "Given Names: ALEXANDER JAMES", (250, 210), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (15, 23, 42), 2)
    cv2.putText(canvas, "Date of Birth: 14 MAY 1992", (250, 245), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (15, 23, 42), 2)
    cv2.putText(canvas, "Sex: M", (520, 245), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (15, 23, 42), 2)
    cv2.putText(canvas, "Expiry: 28 AUG 2032", (250, 280), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (15, 23, 42), 2)
    
    # MRZ Box at bottom
    cv2.rectangle(canvas, (20, 390), (780, 480), (255, 255, 255), -1)
    cv2.rectangle(canvas, (20, 390), (780, 480), (210, 210, 210), 1)
    
    l1 = "P<UTOSTERLING<<ALEXANDER<JAMES<<<<<<<<<<<<<<"
    if not bad_mrz:
        l2 = "A123456784UTO9205141M3208287<<<<<<<<<<<<<<08"
    else:
        l2 = "A999999990UTO9205149M3208289<<<<<<<<<<<<<<99"
        
    cv2.putText(canvas, l1, (35, 425), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (10, 10, 10), 2)
    cv2.putText(canvas, l2, (35, 465), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (10, 10, 10), 2)
    
    if tampered:
        # Simulate digital splicing over date of birth
        patch = canvas[230:260, 400:520].copy()
        patch = cv2.GaussianBlur(patch, (7, 7), 3.0)
        canvas[230:260, 400:520] = patch
        
    # Matching selfie
    selfie = np.ones((450, 400, 3), dtype=np.uint8) * 238
    selfie = draw_face_portrait(selfie, 50, 50, 300, 350, is_alternate=False)
    
    return canvas, selfie

def create_sample_driver_license(is_tampered: bool = True) -> tuple[np.ndarray, np.ndarray]:
    """Generates a driver license sample with digital tampering."""
    canvas = np.ones((480, 780, 3), dtype=np.uint8) * 250
    
    # Banner
    cv2.rectangle(canvas, (0, 0), (780, 60), (20, 90, 60), -1)
    cv2.putText(canvas, "STATE DRIVER LICENSE", (35, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.85, (255, 255, 255), 2)
    
    # Portrait
    cv2.rectangle(canvas, (35, 80), (210, 310), (220, 220, 220), -1)
    canvas = draw_face_portrait(canvas, 35, 80, 175, 230, is_alternate=False)
    
    # Fields
    cv2.putText(canvas, "DL NO: DL-8849201", (240, 110), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (180, 20, 20), 2)
    cv2.putText(canvas, "LN: HENDERSON", (240, 150), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (15, 23, 42), 2)
    cv2.putText(canvas, "FN: RACHEL CLAIRE", (240, 185), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (15, 23, 42), 2)
    cv2.putText(canvas, "DOB: 11/24/2005", (240, 225), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (15, 23, 42), 2)
    cv2.putText(canvas, "EXP: 11/24/2030", (240, 260), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (15, 23, 42), 2)
    
    # Rubber stamp
    cv2.circle(canvas, (650, 160), 35, (40, 120, 180), 2)
    cv2.putText(canvas, "VALID", (630, 165), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (40, 120, 180), 1)
    
    if is_tampered:
        # Splicing over DOB
        patch = canvas[205:235, 300:460].copy()
        patch = cv2.GaussianBlur(patch, (7, 7), 3.0)
        canvas[205:235, 300:460] = patch
        # Duplicate cloned stamp
        canvas[250:320, 615:685] = canvas[125:195, 615:685]
        
    selfie = np.ones((450, 400, 3), dtype=np.uint8) * 238
    selfie = draw_face_portrait(selfie, 50, 50, 300, 350, is_alternate=False)
    
    return canvas, selfie

def create_sample_screen_recapture() -> tuple[np.ndarray, np.ndarray]:
    """Generates an image mimicking an LCD screen recapture with moiré grid."""
    doc, selfie = create_sample_passport(tampered=False, bad_mrz=False)
    h, w, _ = doc.shape
    
    grid = np.zeros((h, w), dtype=np.float32)
    for y in range(h):
        for x in range(w):
            grid[y, x] = np.sin(x * 0.85) * np.cos(y * 0.85)
            
    grid_norm = cv2.normalize(grid, None, 0, 45, cv2.NORM_MINMAX).astype(np.uint8)
    grid_bgr = cv2.cvtColor(grid_norm, cv2.COLOR_GRAY2BGR)
    
    recaptured = cv2.add(doc, grid_bgr)
    cv2.circle(recaptured, (450, 200), 75, (255, 255, 255), -1)
    recaptured = cv2.GaussianBlur(recaptured, (3, 3), 0)
    
    return recaptured, selfie

def create_sample_mismatched_identity() -> tuple[np.ndarray, np.ndarray]:
    """Passport belonging to person A, but selfie captured by person B."""
    doc, _ = create_sample_passport(tampered=False, bad_mrz=False)
    selfie = np.ones((450, 400, 3), dtype=np.uint8) * 230
    selfie = draw_face_portrait(selfie, 50, 50, 300, 350, is_alternate=True)
    return doc, selfie

def get_all_test_samples() -> list[dict]:
    """Returns catalog of ready-to-test scenarios."""
    return [
        {
            "id": "scenario_genuine_passport",
            "name": "1. Verified Authentic Passport",
            "description": "Genuine passport document with valid ICAO 9303 MRZ checksums, clean compression, and matching selfie biometrics.",
            "doc_type": "PASSPORT",
            "expected_verdict": "AUTHENTIC",
            "generator": lambda: create_sample_passport(tampered=False, bad_mrz=False)
        },
        {
            "id": "scenario_tampered_dl",
            "name": "2. Photoshopped Driver License (Altered DOB + Cloned Stamp)",
            "description": "Driver's license with edited Date of Birth (causing ELA anomaly) and duplicated security seal (causing Copy-Move detection).",
            "doc_type": "DRIVER_LICENSE",
            "expected_verdict": "FRAUDULENT",
            "generator": lambda: create_sample_driver_license(is_tampered=True)
        },
        {
            "id": "scenario_corrupted_mrz",
            "name": "3. Forged National ID (Invalid MRZ Checksum)",
            "description": "Document where the printed MRZ lines fail ICAO 9303 modulo-10 parity checksum validation.",
            "doc_type": "PASSPORT",
            "expected_verdict": "FRAUDULENT",
            "generator": lambda: create_sample_passport(tampered=False, bad_mrz=True)
        },
        {
            "id": "scenario_screen_recapture",
            "name": "4. Presentation Attack (Screen Recapture Moiré)",
            "description": "A photograph taken of a laptop monitor displaying an ID card, exhibiting high-frequency moiré patterns and glare.",
            "doc_type": "PASSPORT",
            "expected_verdict": "SUSPICIOUS",
            "generator": lambda: create_sample_screen_recapture()
        },
        {
            "id": "scenario_face_mismatch",
            "name": "5. Identity Theft / Face Mismatch",
            "description": "Legitimate passport presented with an unrelated live webcam selfie, causing facial biometric failure.",
            "doc_type": "PASSPORT",
            "expected_verdict": "FRAUDULENT",
            "generator": lambda: create_sample_mismatched_identity()
        }
    ]
