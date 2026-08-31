import main
import cv2
from data.sample_documents import get_all_test_samples

def run_tests():
    scenarios = get_all_test_samples()
    print(f"Running {len(scenarios)} test scenarios through AI Forensic Pipeline...\n")
    for s in scenarios:
        doc, selfie = s["generator"]()
        _, db = cv2.imencode('.jpg', doc)
        _, sb = cv2.imencode('.jpg', selfie) if selfie is not None else (None, None)
        
        res = main.process_screening_pipeline(db.tobytes(), sb.tobytes() if sb is not None else None)
        risk = res["risk"]
        print(f"Scenario: {s['name']}")
        print(f"  -> Risk Score: {risk['risk_score']} / 100")
        print(f"  -> Verdict: {risk['verdict']} ({risk['verdict_label']})")
        print(f"  -> ELA Score: {res['forensics']['ela']['score']}, Noise: {res['forensics']['noise']['score']}, CopyMove: {res['forensics']['copy_move']['score']}")
        print(f"  -> Face Match: {res['biometrics'].get('match_score')}%")
        print(f"  -> MRZ Valid: {res['ocr']['mrz'].get('is_valid')}")
        print(f"  -> Flags: {risk.get('risk_factors')}\n")

if __name__ == "__main__":
    run_tests()
