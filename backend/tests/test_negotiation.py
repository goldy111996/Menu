"""Negotiation Assistant backend tests."""
import os
import requests
import pytest

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/')


@pytest.fixture(scope="module")
def demo_items():
    r = requests.get(f"{BASE_URL}/api/demo-data", timeout=20)
    assert r.status_code == 200
    return r.json()["items"]


# ---------- Negotiation Candidates ----------
class TestNegotiationCandidates:
    def test_returns_400_when_no_items(self):
        r = requests.post(f"{BASE_URL}/api/procurement/negotiation-candidates", json={"items": []}, timeout=20)
        assert r.status_code == 400

    def test_returns_4_unique_candidates(self, demo_items):
        r = requests.post(f"{BASE_URL}/api/procurement/negotiation-candidates",
                          json={"items": demo_items}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "candidates" in data
        assert "total_potential_savings" in data
        assert data["drift_threshold_percent"] == 7.0
        cands = data["candidates"]

        # Expect exactly 4 candidates based on hand-picked baselines
        assert len(cands) == 4, f"Expected 4 candidates, got {len(cands)}"

        # Dedup: each (vendor_id, ingredient) appears once
        pairs = [(c["vendor_id"], c["ingredient"]) for c in cands]
        assert len(pairs) == len(set(pairs)), "Duplicate (vendor_id, ingredient) in candidates"

        # Check each expected candidate present with right drift values
        expected = {
            ("krishna-mandi", "Tomatoes"): 13.3,
            ("royal-spices", "Tandoori Spices"): 11.8,
            ("patel-dairy", "Fresh Cream"): 10.9,
            ("patel-dairy", "Butter"): 9.9,
        }
        for c in cands:
            key = (c["vendor_id"], c["ingredient"])
            assert key in expected, f"Unexpected candidate: {key}"
            assert abs(c["drift_percent"] - expected[key]) < 0.2, \
                f"Drift mismatch for {key}: expected {expected[key]} got {c['drift_percent']}"

        # All required fields present
        required = ["vendor_id", "vendor_name", "ingredient", "drift_percent",
                    "baseline_unit_price", "current_unit_price", "current_total_cost",
                    "target_total_cost", "potential_savings", "packs_needed",
                    "pack_size", "unit", "whatsapp"]
        for c in cands:
            for f in required:
                assert f in c, f"Missing field '{f}' in candidate {c['vendor_id']}/{c['ingredient']}"

        # Total potential savings ~ Rs.620 (allow tolerance)
        total = data["total_potential_savings"]
        assert 500 < total < 750, f"Total savings {total} out of expected band ~620"

        # Sorted by drift desc
        drifts = [c["drift_percent"] for c in cands]
        assert drifts == sorted(drifts, reverse=True)


# ---------- Draft Negotiation ----------
class TestDraftNegotiation:
    def test_missing_vendor_id_returns_400(self):
        r = requests.post(f"{BASE_URL}/api/procurement/draft-negotiation",
                          json={"candidate": {}}, timeout=20)
        assert r.status_code == 400

    def test_draft_returns_message_with_source(self, demo_items):
        # First get a candidate
        c_r = requests.post(f"{BASE_URL}/api/procurement/negotiation-candidates",
                            json={"items": demo_items}, timeout=30).json()
        assert c_r["candidates"], "No candidates available"
        cand = c_r["candidates"][0]

        r = requests.post(f"{BASE_URL}/api/procurement/draft-negotiation",
                          json={"candidate": cand}, timeout=60)
        assert r.status_code == 200
        data = r.json()
        assert "message" in data
        assert "source" in data
        assert data["source"] in ("gpt-5.2", "fallback")
        msg = data["message"]
        assert isinstance(msg, str) and len(msg) > 30
        # Should reference vendor and ingredient
        # Vendor name (or partial) and ingredient should be present (case-insensitive)
        assert cand["ingredient"].lower() in msg.lower() or cand["vendor_name"].split()[0].lower() in msg.lower()


# ---------- Dispatch Negotiation ----------
class TestDispatchNegotiation:
    def test_dispatch_logs_to_activity(self, demo_items):
        c_r = requests.post(f"{BASE_URL}/api/procurement/negotiation-candidates",
                            json={"items": demo_items}, timeout=30).json()
        cand = c_r["candidates"][0]
        message = "TEST_negotiation message for automated testing."
        r = requests.post(f"{BASE_URL}/api/procurement/dispatch-negotiation",
                          json={"candidate": cand, "message": message, "mode": "copilot"}, timeout=20)
        assert r.status_code == 200
        rec = r.json()["record"]
        assert rec["status"] == "dispatched"
        assert rec["kind"] == "negotiation"
        assert rec["vendor_id"] == cand["vendor_id"]
        assert rec["ingredient"] == cand["ingredient"]
        assert rec["message"] == message

        # Verify it appears in activity-log
        log_r = requests.get(f"{BASE_URL}/api/procurement/activity-log", timeout=20)
        assert log_r.status_code == 200
        logs = log_r.json()["logs"]
        match = next((le for le in logs if le.get("id") == rec["id"]), None)
        assert match is not None
        assert match.get("kind") == "negotiation"

    def test_dispatch_missing_message_returns_400(self):
        r = requests.post(f"{BASE_URL}/api/procurement/dispatch-negotiation",
                          json={"candidate": {"vendor_id": "x"}, "message": ""}, timeout=20)
        assert r.status_code == 400


# ---------- Regression: analyze-triggers should use gpt-5.2 ----------
class TestAnalyzeTriggersRegression:
    def test_analyze_triggers_returns_valid_json(self, demo_items):
        metrics = {"currentAov": 416, "totalGmv": 615350, "repeatCustomerRate": 62.3,
                   "stockRiskIngredients": ["Fresh Cream"]}
        r = requests.post(f"{BASE_URL}/api/analyze-triggers",
                          json={"items": demo_items, "metrics": metrics}, timeout=90)
        assert r.status_code == 200
        data = r.json()
        for k in ("aov_gmv", "margin_recovery", "retention", "stock_guard"):
            assert k in data
            assert isinstance(data[k], list)
