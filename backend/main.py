import io
import os
import time
import uuid
import base64
import csv
import numpy as np
import cv2
from PIL import Image
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Response, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel

from forensics.ela import compute_ela
from forensics.noise_analysis import analyze_noise_consistency
from forensics.copy_move import detect_copy_move
from forensics.metadata_checker import analyze_metadata
from forensics.moire_detector import detect_moire_pattern
from forensics.perspective_corrector import auto_deskew_and_rectify
from ocr.ocr_engine import extract_text_and_fields
from ocr.cross_validator import validate_fields_consistency
from biometrics.face_verifier import verify_faces
from core.risk_engine import compute_composite_risk
from core.pdf_report import generate_pdf_report
from data.sample_documents import get_all_test_samples

app = FastAPI(
    title="AI Fake Identity and Document Screening API",
    version="2.1.0",
    description="Advanced AI-based identity verification, image forensics, MRZ checksum parsing, and biometric screening platform."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SCAN_HISTORY: list[dict] = []
SCANS_BY_ID: dict[str, dict] = {}
RAW_DOC_IMAGES: dict[str, np.ndarray] = {}

class ROIRequest(BaseModel):
    scan_id: str
    x: int
    y: int
    radius: int = 30

def process_screening_pipeline(
    doc_bytes: bytes,
    selfie_bytes: bytes | None = None,
    auto_rectify: bool = True,
    policy: str = "standard_kyc"
) -> dict:
    start_time = time.time()
    scan_id = f"SCAN-{uuid.uuid4().hex[:8].upper()}"
    
    nparr_doc = np.frombuffer(doc_bytes, np.uint8)
    doc_cv = cv2.imdecode(nparr_doc, cv2.IMREAD_COLOR)
    if doc_cv is None:
        raise ValueError("Invalid document image format")
        
    # Auto-deskew & rectify if enabled
    was_rectified = False
    if auto_rectify:
        doc_cv, was_rectified = auto_deskew_and_rectify(doc_cv)
        
    dh, dw = doc_cv.shape[:2]
    if max(dh, dw) > 1600:
        scale = 1600.0 / max(dh, dw)
        doc_cv = cv2.resize(doc_cv, (int(dw * scale), int(dh * scale)), interpolation=cv2.INTER_AREA)

    # Save raw document image for ROI inspection
    RAW_DOC_IMAGES[scan_id] = doc_cv.copy()
    if len(RAW_DOC_IMAGES) > 30:
        oldest = list(RAW_DOC_IMAGES.keys())[0]
        del RAW_DOC_IMAGES[oldest]

    _, buf_doc = cv2.imencode('.jpg', doc_cv)
    doc_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_doc).decode('utf-8')
    
    selfie_cv = None
    selfie_b64 = None
    if selfie_bytes and len(selfie_bytes) > 0:
        nparr_selfie = np.frombuffer(selfie_bytes, np.uint8)
        selfie_cv = cv2.imdecode(nparr_selfie, cv2.IMREAD_COLOR)
        if selfie_cv is not None:
            _, buf_selfie = cv2.imencode('.jpg', selfie_cv)
            selfie_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_selfie).decode('utf-8')

    # Multi-Stage Forensics
    ela_res = compute_ela(doc_cv)
    noise_res = analyze_noise_consistency(doc_cv)
    copy_move_res = detect_copy_move(doc_cv)
    meta_res = analyze_metadata(doc_bytes)
    moire_res = detect_moire_pattern(doc_cv)

    # OCR & Cross Validation
    ocr_res = extract_text_and_fields(doc_cv)
    cross_res = validate_fields_consistency(ocr_res.get("fields", {}), ocr_res.get("mrz", {}))

    # Biometrics Face Matching & Liveness
    bio_res = verify_faces(doc_cv, selfie_cv)

    # Risk Engine with Policy Support
    risk_res = compute_composite_risk(
        ela_res=ela_res,
        noise_res=noise_res,
        copy_move_res=copy_move_res,
        meta_res=meta_res,
        moire_res=moire_res,
        ocr_res=ocr_res,
        cross_res=cross_res,
        bio_res=bio_res
    )
    
    # Adjust score based on strictness policy
    if policy == "fintech_strict":
        if risk_res["risk_score"] > 18.0:
            risk_res["risk_score"] = min(100.0, risk_res["risk_score"] * 1.25)
    elif policy == "fast_onboarding":
        risk_res["risk_score"] = max(0.0, risk_res["risk_score"] * 0.85)

    elapsed_ms = round((time.time() - start_time) * 1000, 1)

    result_payload = {
        "id": scan_id,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "processing_time_ms": elapsed_ms,
        "document_preview": doc_b64,
        "selfie_preview": selfie_b64,
        "was_rectified": was_rectified,
        "policy": policy,
        "image_dimensions": {"width": dw, "height": dh},
        "risk": risk_res,
        "forensics": {
            "ela": ela_res,
            "noise": noise_res,
            "copy_move": copy_move_res,
            "metadata": meta_res,
            "moire": moire_res
        },
        "ocr": ocr_res,
        "cross_validation": cross_res,
        "biometrics": bio_res
    }

    SCANS_BY_ID[scan_id] = result_payload
    SCAN_HISTORY.insert(0, {
        "id": scan_id,
        "timestamp": result_payload["timestamp"],
        "document_type": ocr_res.get("fields", {}).get("document_type") or "ID Document",
        "full_name": ocr_res.get("fields", {}).get("full_name") or "Unknown",
        "document_number": ocr_res.get("fields", {}).get("document_number") or "N/A",
        "risk_score": risk_res["risk_score"],
        "verdict": risk_res["verdict"],
        "verdict_label": risk_res["verdict_label"],
        "severity": risk_res["severity"],
        "has_selfie": bio_res.get("has_selfie", False)
    })
    
    if len(SCAN_HISTORY) > 100:
        SCAN_HISTORY.pop()

    return result_payload

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "fake_id_detector", "version": "2.1.0"}

@app.post("/api/verify")
async def verify_document(
    document: UploadFile = File(...),
    selfie: UploadFile | None = File(None),
    policy: str = Form("standard_kyc"),
    auto_rectify: bool = Form(True)
):
    try:
        doc_bytes = await document.read()
        selfie_bytes = await selfie.read() if selfie else None
        result = process_screening_pipeline(doc_bytes, selfie_bytes, auto_rectify=auto_rectify, policy=policy)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/verify/batch")
async def verify_batch(
    documents: list[UploadFile] = File(...),
    policy: str = Form("standard_kyc")
):
    results = []
    for doc in documents:
        try:
            doc_bytes = await doc.read()
            res = process_screening_pipeline(doc_bytes, None, policy=policy)
            results.append({
                "filename": doc.filename,
                "status": "success",
                "result": res
            })
        except Exception as e:
            results.append({
                "filename": doc.filename,
                "status": "error",
                "error": str(e)
            })
    return {"total": len(documents), "results": results}

@app.post("/api/forensics/roi")
def inspect_roi(req: ROIRequest):
    """
    Returns localized forensic micro-analysis for a clicked (X, Y) coordinate.
    """
    if req.scan_id not in RAW_DOC_IMAGES:
        raise HTTPException(status_code=404, detail="Document image expired or scan ID not found")
        
    img = RAW_DOC_IMAGES[req.scan_id]
    h, w = img.shape[:2]
    
    x1 = max(0, req.x - req.radius)
    y1 = max(0, req.y - req.radius)
    x2 = min(w, req.x + req.radius)
    y2 = min(h, req.y + req.radius)
    
    roi = img[y1:y2, x1:x2]
    if roi.size == 0:
        raise HTTPException(status_code=400, detail="Coordinates outside image bounds")
        
    gray_roi = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    
    # Local ELA on patch
    pil_roi = Image.fromarray(cv2.cvtColor(roi, cv2.COLOR_BGR2RGB))
    buf = io.BytesIO()
    pil_roi.save(buf, 'JPEG', quality=90)
    buf.seek(0)
    resaved = np.array(Image.open(buf))
    diff = np.abs(roi.astype(np.float32) - resaved.astype(np.float32))
    ela_mean = float(np.mean(diff)) * 12.0
    
    # Local Noise Variance
    lap_var = float(cv2.Laplacian(gray_roi, cv2.CV_64F).var())
    
    # Local RGB & HSV
    avg_b = float(np.mean(roi[:, :, 0]))
    avg_g = float(np.mean(roi[:, :, 1]))
    avg_r = float(np.mean(roi[:, :, 2]))
    
    # Encode micro crop
    _, buf_crop = cv2.imencode('.jpg', roi)
    crop_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_crop).decode('utf-8')
    
    is_anomaly = ela_mean > 28.0 or lap_var > 350.0
    
    return {
        "x": req.x,
        "y": req.y,
        "radius": req.radius,
        "ela_error_level": round(ela_mean, 2),
        "laplacian_sharpness": round(lap_var, 2),
        "average_color_rgb": [round(avg_r, 1), round(avg_g, 1), round(avg_b, 1)],
        "is_tampered_patch": is_anomaly,
        "patch_image": crop_b64,
        "verdict": "SUSPICIOUS_PATCH" if is_anomaly else "NORMAL_SUBSTRATE"
    }

@app.get("/api/samples")
def list_samples():
    scenarios = get_all_test_samples()
    return [
        {
            "id": s["id"],
            "name": s["name"],
            "description": s["description"],
            "doc_type": s["doc_type"],
            "expected_verdict": s["expected_verdict"]
        }
        for s in scenarios
    ]

@app.post("/api/samples/{sample_id}")
def run_sample_scenario(sample_id: str, policy: str = Query("standard_kyc")):
    scenarios = get_all_test_samples()
    target = next((s for s in scenarios if s["id"] == sample_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Sample scenario not found")
        
    doc_np, selfie_np = target["generator"]()
    
    _, doc_buf = cv2.imencode('.jpg', doc_np)
    doc_bytes = doc_buf.tobytes()
    
    selfie_bytes = None
    if selfie_np is not None:
        _, selfie_buf = cv2.imencode('.jpg', selfie_np)
        selfie_bytes = selfie_buf.tobytes()
        
    return process_screening_pipeline(doc_bytes, selfie_bytes, policy=policy)

@app.get("/api/history")
def get_history():
    return SCAN_HISTORY

@app.get("/api/history/csv")
def export_history_csv():
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Scan ID", "Timestamp", "Full Name", "Document Type", "Document Number", "Risk Score", "Verdict", "Has Selfie"])
    for s in SCAN_HISTORY:
        writer.writerow([
            s.get("id"),
            s.get("timestamp"),
            s.get("full_name"),
            s.get("document_type"),
            s.get("document_number"),
            s.get("risk_score"),
            s.get("verdict"),
            s.get("has_selfie")
        ])
    output.seek(0)
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=Verification_History.csv"}
    )

@app.get("/api/scan/{scan_id}")
def get_scan(scan_id: str):
    if scan_id not in SCANS_BY_ID:
        raise HTTPException(status_code=404, detail="Scan result not found")
    return SCANS_BY_ID[scan_id]

@app.get("/api/stats")
def get_stats():
    total = len(SCAN_HISTORY)
    if total == 0:
        return {
            "total_screened": 0,
            "authentic_count": 0,
            "suspicious_count": 0,
            "fraudulent_count": 0,
            "avg_risk_score": 0.0
        }
    auth = sum(1 for s in SCAN_HISTORY if s["verdict"] == "AUTHENTIC")
    susp = sum(1 for s in SCAN_HISTORY if s["verdict"] == "SUSPICIOUS")
    fraud = sum(1 for s in SCAN_HISTORY if s["verdict"] == "FRAUDULENT")
    avg_risk = round(sum(s["risk_score"] for s in SCAN_HISTORY) / total, 1)
    
    return {
        "total_screened": total,
        "authentic_count": auth,
        "suspicious_count": susp,
        "fraudulent_count": fraud,
        "avg_risk_score": avg_risk
    }

@app.get("/api/report/pdf/{scan_id}")
def download_pdf_report(scan_id: str):
    if scan_id not in SCANS_BY_ID:
        raise HTTPException(status_code=404, detail="Scan not found")
    scan_data = SCANS_BY_ID[scan_id]
    pdf_bytes = generate_pdf_report(scan_data)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=Forensic_Audit_{scan_id}.pdf"}
    )

@app.get("/api/report/json/{scan_id}")
def download_json_report(scan_id: str):
    if scan_id not in SCANS_BY_ID:
        raise HTTPException(status_code=404, detail="Scan not found")
    return SCANS_BY_ID[scan_id]

frontend_dist = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(frontend_dist):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        file_path = os.path.join(frontend_dist, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(frontend_dist, "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
