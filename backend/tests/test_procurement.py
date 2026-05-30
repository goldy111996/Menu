"""Procurement / Supply Chain backend tests for Bhatinda Junction Fulfillment Hub."""
import os
import requests
import pytest

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://github-bridge-31.preview.emergentagent.com').rstrip('/')


@pytest.fixture(scope="module")
def demo_items():
    r = requests.get(f"{BASE_URL}/api/demo-data", timeout=20)
    assert r.status_code == 200
    return r.json()["items"]


# ---------- Vendors ----------
class TestVendors:
    def test_vendors_endpoint(self):
        r = requests.get(f"{BASE_URL}/api/procurement/vendors", timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert "vendors" in data
        assert len(data["vendors"]) == 10
        # spot check
        ids = [v["id"] for v in data["vendors"]]
        assert "balaji-dairy" in ids
        assert "sunrise-poultry" in ids


# ---------- Inventory snapshot ----------
class TestInventory:
    def test_inventory_requires_items(self):
        r = requests.post(f"{BASE_URL}/api/procurement/inventory", json={"items": []}, timeout=20)
        assert r.status_code == 400

    def test_inventory_snapshot_with_demo(self, demo_items):
        r = requests.post(f"{BASE_URL}/api/procurement/inventory", json={"items": demo_items}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        # Structure
        for key in ("inventory", "summary", "draft_queue"):
            assert key in data
        s = data["summary"]
        for k in ("critical_count", "warning_count", "healthy_count", "total_revenue_at_risk", "total_ingredients"):
            assert k in s
        assert s["critical_count"] >= 3
        assert s["total_revenue_at_risk"] > 0
        # Critical seeds appear
        by_name = {i["ingredient"]: i for i in data["inventory"]}
        for crit in ("Fresh Cream", "Pure Ghee", "Chicken Leg Quarter"):
            assert crit in by_name, f"Missing critical seed: {crit}"
            assert by_name[crit]["status"] == "critical"
            assert by_name[crit]["hours_to_stockout"] < 8
        # Draft queue grouped by vendor with WhatsApp message
        assert isinstance(data["draft_queue"], list)
        assert len(data["draft_queue"]) >= 1
        first = data["draft_queue"][0]
        assert "vendor_id" in first
        assert "message" in first
        assert "Bhatinda Junction" in first["message"]
        assert "lines" in first and len(first["lines"]) > 0


# ---------- Vendor comparison ----------
class TestVendorComparison:
    def test_fresh_cream_sorted_cheapest_first(self):
        r = requests.get(f"{BASE_URL}/api/procurement/vendor-comparison/Fresh%20Cream", timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert data["ingredient"] == "Fresh Cream"
        opts = data["options"]
        assert len(opts) >= 2
        prices = [o["unit_price"] for o in opts]
        assert prices == sorted(prices)
        # Balaji Dairy at 320/L should be cheapest
        assert opts[0]["vendor_name"] == "Balaji Dairy"
        assert opts[0]["unit_price"] == 320

    def test_unknown_ingredient_returns_empty(self):
        r = requests.get(f"{BASE_URL}/api/procurement/vendor-comparison/Nonexistent", timeout=20)
        assert r.status_code == 200
        assert r.json()["options"] == []


# ---------- Dispatch + activity log ----------
class TestDispatch:
    def test_dispatch_and_persist(self, demo_items):
        # Build inventory, pick first draft
        inv = requests.post(f"{BASE_URL}/api/procurement/inventory", json={"items": demo_items}, timeout=30).json()
        assert inv["draft_queue"], "No drafts to dispatch"
        draft = inv["draft_queue"][0]
        r = requests.post(f"{BASE_URL}/api/procurement/dispatch", json={"draft": draft, "mode": "copilot"}, timeout=20)
        assert r.status_code == 200
        rec = r.json()["record"]
        assert rec["status"] == "dispatched"
        assert rec["mode"] == "copilot"
        assert rec["vendor_id"] == draft["vendor_id"]

        # GET activity log
        log_r = requests.get(f"{BASE_URL}/api/procurement/activity-log", timeout=20)
        assert log_r.status_code == 200
        logs = log_r.json()["logs"]
        assert any(le["id"] == rec["id"] for le in logs)

    def test_dispatch_missing_vendor_id_returns_400(self):
        r = requests.post(f"{BASE_URL}/api/procurement/dispatch", json={"draft": {}}, timeout=20)
        assert r.status_code == 400


# ---------- Scheduler ----------
class TestScheduler:
    def test_schedule_default(self):
        r = requests.get(f"{BASE_URL}/api/procurement/schedule", timeout=20)
        assert r.status_code == 200
        data = r.json()
        # cutoff_time always present
        assert data["cutoff_time"] in ("23:00",) or isinstance(data["cutoff_time"], str)

    def test_schedule_persistence(self):
        # Set enabled true
        r = requests.post(f"{BASE_URL}/api/procurement/schedule",
                          json={"enabled": True, "cutoff_time": "23:00"}, timeout=20)
        assert r.status_code == 200
        assert r.json()["enabled"] is True
        # Verify GET
        g = requests.get(f"{BASE_URL}/api/procurement/schedule", timeout=20).json()
        assert g["enabled"] is True
        assert g["cutoff_time"] == "23:00"
        assert g["updated_at"] is not None
