import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://smart-stock-menu.preview.emergentagent.com').rstrip('/')

class TestDemoData:
    """Test demo data endpoint"""
    
    def test_demo_data_returns_200(self):
        r = requests.get(f"{BASE_URL}/api/demo-data")
        assert r.status_code == 200
    
    def test_demo_data_has_18_items(self):
        r = requests.get(f"{BASE_URL}/api/demo-data")
        data = r.json()
        assert "items" in data
        assert len(data["items"]) == 18
    
    def test_demo_data_metrics(self):
        r = requests.get(f"{BASE_URL}/api/demo-data")
        data = r.json()
        m = data["metrics"]
        assert m["currentAov"] == 416
        assert m["totalGmv"] == 615350
        assert m["repeatCustomerRate"] == 62.3
        assert m["stockRiskAlerts"] == 3
    
    def test_demo_data_thresholds(self):
        r = requests.get(f"{BASE_URL}/api/demo-data")
        data = r.json()
        assert "thresholds" in data
        assert "volumeThreshold" in data["thresholds"]
        assert "marginThreshold" in data["thresholds"]

class TestAnalyzeTriggers:
    """Test AI trigger analysis endpoint"""
    
    def test_analyze_triggers_with_demo_items(self):
        demo = requests.get(f"{BASE_URL}/api/demo-data").json()
        r = requests.post(f"{BASE_URL}/api/analyze-triggers", json={
            "items": demo["items"],
            "metrics": demo["metrics"]
        })
        assert r.status_code == 200
    
    def test_analyze_triggers_has_all_categories(self):
        demo = requests.get(f"{BASE_URL}/api/demo-data").json()
        r = requests.post(f"{BASE_URL}/api/analyze-triggers", json={
            "items": demo["items"],
            "metrics": demo["metrics"]
        })
        data = r.json()
        for key in ["aov_gmv", "margin_recovery", "retention", "stock_guard"]:
            assert key in data, f"Missing category: {key}"
    
    def test_analyze_triggers_empty_items_returns_400(self):
        r = requests.post(f"{BASE_URL}/api/analyze-triggers", json={"items": []})
        assert r.status_code == 400

class TestLogAction:
    """Test action logging endpoint"""
    
    def test_log_action_returns_200(self):
        r = requests.post(f"{BASE_URL}/api/log-action", json={
            "action_type": "deploy_combo",
            "title": "Test Action",
            "items": ["Butter Chicken", "Naan"],
            "category": "aov_gmv"
        })
        assert r.status_code == 200
    
    def test_log_action_response_has_id(self):
        r = requests.post(f"{BASE_URL}/api/log-action", json={
            "action_type": "test",
            "title": "TEST_action"
        })
        data = r.json()
        assert "action" in data
        assert "id" in data["action"]
        assert data["status"] == "logged"

class TestActionLogs:
    """Test get action logs"""
    
    def test_get_action_logs_returns_200(self):
        r = requests.get(f"{BASE_URL}/api/action-logs")
        assert r.status_code == 200
    
    def test_get_action_logs_is_list(self):
        r = requests.get(f"{BASE_URL}/api/action-logs")
        data = r.json()
        assert isinstance(data, list)

