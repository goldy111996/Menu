from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import uuid
import io
import re
import pandas as pd
from pathlib import Path
from typing import Any, Optional
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
from procurement import (
    DEMO_VENDORS,
    build_inventory_snapshot,
    build_draft_queue,
    find_vendor_options,
    make_dispatch_record,
    find_negotiation_candidates,
    build_negotiation_fallback_message,
    make_negotiation_record,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

# =====================
# DEMO DATA
# =====================
DEMO_ITEMS = [
    {
        "id": "butter-chicken", "name": "Butter Chicken", "category": "Mains",
        "price": 340, "cost": 120, "margin": 220, "volume": 280,
        "availability": "Available", "quadrant": "star",
        "ingredients": [
            {"name": "Chicken", "quantity": "250g", "cost": 65},
            {"name": "Butter", "quantity": "30g", "cost": 12},
            {"name": "Tomato Puree", "quantity": "100ml", "cost": 15},
            {"name": "Fresh Cream", "quantity": "50ml", "cost": 18},
            {"name": "Spices Mix", "quantity": "15g", "cost": 10}
        ],
        "weekly_sales": [255, 268, 272, 280, 285, 275, 280], "repeat_rate": 78
    },
    {
        "id": "veg-dum-biryani", "name": "Veg Dum Biryani", "category": "Rice",
        "price": 380, "cost": 150, "margin": 230, "volume": 240,
        "availability": "Available", "quadrant": "star",
        "ingredients": [
            {"name": "Basmati Rice", "quantity": "200g", "cost": 45},
            {"name": "Mixed Vegetables", "quantity": "150g", "cost": 35},
            {"name": "Spices & Masala", "quantity": "20g", "cost": 25},
            {"name": "Pure Ghee", "quantity": "25ml", "cost": 25},
            {"name": "Saffron", "quantity": "0.5g", "cost": 20}
        ],
        "weekly_sales": [225, 230, 238, 240, 245, 242, 240], "repeat_rate": 72
    },
    {
        "id": "dal-makhani", "name": "Dal Makhani", "category": "Mains",
        "price": 280, "cost": 80, "margin": 200, "volume": 220,
        "availability": "Available", "quadrant": "star",
        "ingredients": [
            {"name": "Black Lentils", "quantity": "100g", "cost": 25},
            {"name": "Kidney Beans", "quantity": "50g", "cost": 20},
            {"name": "Butter", "quantity": "20g", "cost": 15},
            {"name": "Fresh Cream", "quantity": "30ml", "cost": 12},
            {"name": "Tomatoes & Spices", "quantity": "80g", "cost": 8}
        ],
        "weekly_sales": [210, 215, 218, 220, 225, 222, 220], "repeat_rate": 81
    },
    {
        "id": "rajma-chawal", "name": "Rajma Chawal", "category": "Mains",
        "price": 220, "cost": 75, "margin": 145, "volume": 175,
        "availability": "Available", "quadrant": "star",
        "ingredients": [
            {"name": "Kidney Beans", "quantity": "120g", "cost": 30},
            {"name": "Basmati Rice", "quantity": "100g", "cost": 25},
            {"name": "Onion & Tomato", "quantity": "100g", "cost": 10},
            {"name": "Spices", "quantity": "10g", "cost": 10}
        ],
        "weekly_sales": [165, 168, 172, 175, 178, 175, 175], "repeat_rate": 69
    },
    {
        "id": "chole-bhature", "name": "Chole Bhature", "category": "Mains",
        "price": 190, "cost": 75, "margin": 115, "volume": 175,
        "availability": "Available", "quadrant": "star",
        "ingredients": [
            {"name": "Chickpeas", "quantity": "150g", "cost": 30},
            {"name": "Refined Flour", "quantity": "100g", "cost": 18},
            {"name": "Cooking Oil", "quantity": "30ml", "cost": 14},
            {"name": "Spices", "quantity": "12g", "cost": 13}
        ],
        "weekly_sales": [168, 170, 172, 175, 178, 174, 175], "repeat_rate": 65
    },
    {
        "id": "tandoori-chicken", "name": "Tandoori Chicken", "category": "Starters",
        "price": 380, "cost": 160, "margin": 220, "volume": 85,
        "availability": "Available", "quadrant": "puzzle",
        "ingredients": [
            {"name": "Chicken Leg Quarter", "quantity": "350g", "cost": 85},
            {"name": "Yogurt", "quantity": "50g", "cost": 12},
            {"name": "Tandoori Spices", "quantity": "20g", "cost": 30},
            {"name": "Lemon & Oil", "quantity": "20ml", "cost": 10},
            {"name": "Butter Basting", "quantity": "15g", "cost": 23}
        ],
        "weekly_sales": [80, 82, 85, 88, 90, 85, 85], "repeat_rate": 74
    },
    {
        "id": "paneer-tikka", "name": "Paneer Tikka", "category": "Starters",
        "price": 320, "cost": 150, "margin": 170, "volume": 110,
        "availability": "Available", "quadrant": "puzzle",
        "ingredients": [
            {"name": "Cottage Cheese", "quantity": "200g", "cost": 80},
            {"name": "Bell Peppers", "quantity": "80g", "cost": 25},
            {"name": "Yogurt & Cream", "quantity": "60ml", "cost": 20},
            {"name": "Tandoori Spices", "quantity": "15g", "cost": 15},
            {"name": "Oil & Butter", "quantity": "20ml", "cost": 10}
        ],
        "weekly_sales": [105, 108, 110, 112, 115, 108, 110], "repeat_rate": 68
    },
    {
        "id": "palak-paneer", "name": "Palak Paneer", "category": "Mains",
        "price": 260, "cost": 90, "margin": 170, "volume": 95,
        "availability": "Available", "quadrant": "puzzle",
        "ingredients": [
            {"name": "Spinach (Palak)", "quantity": "200g", "cost": 30},
            {"name": "Cottage Cheese", "quantity": "100g", "cost": 40},
            {"name": "Fresh Cream", "quantity": "30ml", "cost": 12},
            {"name": "Spices & Ginger", "quantity": "10g", "cost": 8}
        ],
        "weekly_sales": [90, 92, 95, 95, 98, 94, 95], "repeat_rate": 71
    },
    {
        "id": "kadai-paneer", "name": "Kadai Paneer", "category": "Mains",
        "price": 280, "cost": 120, "margin": 160, "volume": 130,
        "availability": "Available", "quadrant": "puzzle",
        "ingredients": [
            {"name": "Cottage Cheese", "quantity": "150g", "cost": 65},
            {"name": "Kadai Masala", "quantity": "15g", "cost": 20},
            {"name": "Bell Peppers", "quantity": "80g", "cost": 18},
            {"name": "Tomatoes", "quantity": "100g", "cost": 17}
        ],
        "weekly_sales": [125, 127, 130, 132, 135, 128, 130], "repeat_rate": 62
    },
    {
        "id": "shahi-paneer", "name": "Shahi Paneer", "category": "Mains",
        "price": 270, "cost": 140, "margin": 130, "volume": 140,
        "availability": "Available", "quadrant": "puzzle",
        "ingredients": [
            {"name": "Cottage Cheese", "quantity": "150g", "cost": 65},
            {"name": "Cashew Paste", "quantity": "40g", "cost": 40},
            {"name": "Fresh Cream", "quantity": "40ml", "cost": 20},
            {"name": "Royal Spices", "quantity": "10g", "cost": 15}
        ],
        "weekly_sales": [134, 136, 138, 140, 142, 140, 140], "repeat_rate": 67
    },
    {
        "id": "naan", "name": "Naan", "category": "Breads",
        "price": 60, "cost": 35, "margin": 25, "volume": 380,
        "availability": "Available", "quadrant": "plowhorse",
        "ingredients": [
            {"name": "Refined Flour", "quantity": "100g", "cost": 8},
            {"name": "Yogurt", "quantity": "20g", "cost": 5},
            {"name": "Pure Ghee", "quantity": "10ml", "cost": 12},
            {"name": "Yeast & Salt", "quantity": "5g", "cost": 5},
            {"name": "Butter Topping", "quantity": "10g", "cost": 5}
        ],
        "weekly_sales": [365, 370, 375, 380, 378, 382, 380], "repeat_rate": 88
    },
    {
        "id": "masala-chai", "name": "Masala Chai", "category": "Beverages",
        "price": 40, "cost": 18, "margin": 22, "volume": 320,
        "availability": "Available", "quadrant": "plowhorse",
        "ingredients": [
            {"name": "CTC Tea Leaves", "quantity": "5g", "cost": 3},
            {"name": "Full Cream Milk", "quantity": "150ml", "cost": 8},
            {"name": "Fresh Ginger", "quantity": "5g", "cost": 3},
            {"name": "Chai Masala", "quantity": "2g", "cost": 4}
        ],
        "weekly_sales": [310, 315, 318, 320, 322, 318, 320], "repeat_rate": 82
    },
    {
        "id": "samosa", "name": "Samosa (2 pcs)", "category": "Starters",
        "price": 80, "cost": 45, "margin": 35, "volume": 290,
        "availability": "Available", "quadrant": "plowhorse",
        "ingredients": [
            {"name": "Refined Flour", "quantity": "80g", "cost": 8},
            {"name": "Potatoes & Peas", "quantity": "120g", "cost": 15},
            {"name": "Cooking Oil", "quantity": "50ml", "cost": 14},
            {"name": "Spices", "quantity": "8g", "cost": 8}
        ],
        "weekly_sales": [280, 285, 288, 290, 292, 288, 290], "repeat_rate": 76
    },
    {
        "id": "tandoori-paratha", "name": "Tandoori Paratha", "category": "Breads",
        "price": 90, "cost": 45, "margin": 45, "volume": 200,
        "availability": "Available", "quadrant": "plowhorse",
        "ingredients": [
            {"name": "Wheat Flour", "quantity": "100g", "cost": 12},
            {"name": "Pure Ghee", "quantity": "15ml", "cost": 15},
            {"name": "Butter Topping", "quantity": "10g", "cost": 10},
            {"name": "Salt & Oil", "quantity": "5g", "cost": 8}
        ],
        "weekly_sales": [195, 197, 200, 200, 202, 200, 200], "repeat_rate": 70
    },
    {
        "id": "jeera-rice", "name": "Jeera Rice", "category": "Rice",
        "price": 160, "cost": 80, "margin": 80, "volume": 185,
        "availability": "Available", "quadrant": "plowhorse",
        "ingredients": [
            {"name": "Basmati Rice", "quantity": "150g", "cost": 45},
            {"name": "Pure Ghee", "quantity": "15ml", "cost": 15},
            {"name": "Cumin Seeds", "quantity": "5g", "cost": 8},
            {"name": "Cashews & Herbs", "quantity": "15g", "cost": 12}
        ],
        "weekly_sales": [178, 180, 182, 185, 188, 184, 185], "repeat_rate": 64
    },
    {
        "id": "gulab-jamun", "name": "Gulab Jamun", "category": "Desserts",
        "price": 100, "cost": 55, "margin": 45, "volume": 90,
        "availability": "Available", "quadrant": "dog",
        "ingredients": [
            {"name": "Milk Solids (Khoya)", "quantity": "80g", "cost": 30},
            {"name": "Sugar Syrup", "quantity": "100ml", "cost": 12},
            {"name": "Cooking Oil", "quantity": "30ml", "cost": 8},
            {"name": "Saffron & Cardamom", "quantity": "1g", "cost": 5}
        ],
        "weekly_sales": [85, 88, 90, 92, 94, 90, 90], "repeat_rate": 45
    },
    {
        "id": "kulcha", "name": "Kulcha", "category": "Breads",
        "price": 80, "cost": 55, "margin": 25, "volume": 75,
        "availability": "Low Stock", "quadrant": "dog",
        "ingredients": [
            {"name": "Refined Flour", "quantity": "120g", "cost": 12},
            {"name": "Onion & Paneer Filling", "quantity": "60g", "cost": 22},
            {"name": "Butter & Oil", "quantity": "20g", "cost": 12},
            {"name": "Spices & Salt", "quantity": "5g", "cost": 9}
        ],
        "weekly_sales": [72, 73, 74, 75, 76, 74, 75], "repeat_rate": 38
    },
    {
        "id": "phirni", "name": "Phirni", "category": "Desserts",
        "price": 120, "cost": 65, "margin": 55, "volume": 65,
        "availability": "Low Stock", "quadrant": "dog",
        "ingredients": [
            {"name": "Full Cream Milk", "quantity": "200ml", "cost": 25},
            {"name": "Rice Flour", "quantity": "20g", "cost": 8},
            {"name": "Sugar", "quantity": "30g", "cost": 10},
            {"name": "Dry Fruits & Rose Water", "quantity": "10g", "cost": 22}
        ],
        "weekly_sales": [60, 62, 64, 65, 66, 64, 65], "repeat_rate": 42
    }
]

DEMO_METRICS = {
    "currentAov": 416,
    "projectedAov": 451,
    "aovLiftPercent": 8.4,
    "aovLiftMethod": "Smart Bundling",
    "totalGmv": 615350,
    "recoverableLeakage": 7600,
    "repeatCustomerRate": 62.3,
    "stockRiskAlerts": 3,
    "stockRiskIngredients": ["Fresh Cream", "Chicken Leg Quarter", "Pure Ghee"],
    "totalOrders": 1480,
    "totalItemsSold": 3255
}

DEMO_THRESHOLDS = {"volumeThreshold": 160, "marginThreshold": 110}

AI_SYSTEM_PROMPT = """You are an expert restaurant business analyst for Bhatinda Junction, a premium North Indian restaurant in India.

Analyze the menu matrix data provided and generate specific, actionable business recommendations.

CRITICAL: Return ONLY a valid JSON object. No markdown code blocks, no explanation text. Just the JSON.

Required format:
{
  "aov_gmv": [
    {
      "title": "short action title (max 50 chars)",
      "description": "2 sentences with specific numbers and item names",
      "action_label": "max 4 words",
      "expected_impact": "e.g. +Rs.35 AOV lift",
      "items": ["item1", "item2"],
      "priority": "high"
    }
  ],
  "margin_recovery": [...same structure...],
  "retention": [...same structure...],
  "stock_guard": [...same structure...]
}

Rules:
- Generate exactly 3 recommendations per category (total: 12 recommendations)
- Use Rs. prefix for Indian Rupees
- Reference specific dish names from the data
- Be concrete: use exact numbers from the data
- action_label must be 4 words or less
- priority must be: high, medium, or low"""


def build_ai_prompt(items: list, metrics: dict) -> str:
    stars = [i for i in items if i.get("quadrant") == "star"]
    puzzles = [i for i in items if i.get("quadrant") == "puzzle"]
    plowhorses = [i for i in items if i.get("quadrant") == "plowhorse"]
    dogs = [i for i in items if i.get("quadrant") == "dog"]

    def fmt(lst):
        return "\n".join(
            f"  - {i['name']}: Vol={i['volume']}, Margin=Rs.{i['margin']}, Price=Rs.{i['price']}"
            for i in lst
        )

    return f"""MENU MATRIX ANALYSIS — Bhatinda Junction (North Indian Restaurant)

STARS (High Volume, High Margin — Protect & Amplify):
{fmt(stars)}

PUZZLES (Low Volume, High Margin — Growth Opportunity):
{fmt(puzzles)}

PLOWHORSES (High Volume, Low Margin — Fix Leakage):
{fmt(plowhorses)}

DOGS (Low Volume, Low Margin — Minimize or Retire):
{fmt(dogs)}

KEY METRICS:
- Current AOV: Rs.{metrics.get('currentAov', 416)}
- Monthly GMV: Rs.{metrics.get('totalGmv', 615350):,}
- Repeat Customer Rate: {metrics.get('repeatCustomerRate', 62.3)}%
- Stock Risk Ingredients: {', '.join(metrics.get('stockRiskIngredients', []))}

Based on this data, generate 3 recommendations each for: AOV/GMV maximization, margin recovery, customer retention, and stock-out prevention."""


def generate_fallback_triggers(items: list) -> dict:
    stars = [i for i in items if i.get("quadrant") == "star"]
    puzzles = [i for i in items if i.get("quadrant") == "puzzle"]
    plowhorses = [i for i in items if i.get("quadrant") == "plowhorse"]
    dogs = [i for i in items if i.get("quadrant") == "dog"]

    s = stars[0] if stars else {}
    pu = puzzles[0] if puzzles else {}
    pl = plowhorses[0] if plowhorses else {}
    pl2 = plowhorses[1] if len(plowhorses) > 1 else pl

    return {
        "aov_gmv": [
            {
                "title": f"Bundle {pl.get('name','Naan')} + {pu.get('name','Paneer Tikka')} Combo",
                "description": f"Order data shows 34% of {pl.get('name','Naan')} orders co-occur with {pu.get('name','Paneer Tikka')}. A discounted combo at Rs.{int(pl.get('price',60)+pu.get('price',320)*0.92)} drives higher attach rate and AOV.",
                "action_label": "Deploy Combo",
                "expected_impact": "+Rs.38 per order",
                "items": [pl.get("name", ""), pu.get("name", "")],
                "priority": "high"
            },
            {
                "title": f"Upsell {s.get('name','Butter Chicken')} → Premium Thali",
                "description": f"{s.get('name','Butter Chicken')} is ordered 280 times/month. Bundle with Naan + Jeera Rice as a Premium Thali at Rs.{int(s.get('price',340)*1.15)} to boost per-order value.",
                "action_label": "Launch Thali",
                "expected_impact": "+Rs.52 per order",
                "items": [s.get("name", ""), "Naan", "Jeera Rice"],
                "priority": "high"
            },
            {
                "title": "Evening Add-On: Masala Chai Pairing",
                "description": "Chai has 320 orders/month but is never the primary item. Offer it as a complimentary add-on at Rs.30 with any main course order above Rs.200 to drive impulse attachment.",
                "action_label": "Activate Pairing",
                "expected_impact": "+Rs.24 per order",
                "items": ["Masala Chai"],
                "priority": "medium"
            }
        ],
        "margin_recovery": [
            {
                "title": f"Micro-Pricing Tweak: {pl.get('name','Naan')}",
                "description": f"{pl.get('name','Naan')} has only Rs.{pl.get('margin',25)} margin at Rs.{pl.get('price',60)}. A Rs.10 price increase to Rs.{pl.get('price',60)+10} is below customer sensitivity threshold at this price point.",
                "action_label": "Accept Price Tweak",
                "expected_impact": "+Rs.3,800/month",
                "items": [pl.get("name", "")],
                "priority": "high"
            },
            {
                "title": f"Recipe Optimise: {pl2.get('name','Samosa')} Cost Reduction",
                "description": f"{pl2.get('name','Samosa')} costs Rs.{pl2.get('cost',45)} to make but sells for Rs.{pl2.get('price',80)}. Standardising portion sizes can reduce food cost by 12% without impacting taste.",
                "action_label": "Optimise Recipe",
                "expected_impact": "+Rs.5.40 margin/item",
                "items": [pl2.get("name", "")],
                "priority": "medium"
            },
            {
                "title": "Retire or Revamp Dog Items",
                "description": f"Gulab Jamun and Phirni have low volume and margin. Consider replacing with a single high-margin mithai that costs less to make and has broader appeal.",
                "action_label": "Review Dessert Menu",
                "expected_impact": "+Rs.1,800/month",
                "items": ["Gulab Jamun", "Phirni"],
                "priority": "low"
            }
        ],
        "retention": [
            {
                "title": f"Feature {s.get('name','Dal Makhani')} at Menu Top",
                "description": f"{s.get('name','Dal Makhani')} has an 81% repeat customer rate — the highest in your menu. Move it to pole position on the digital menu to drive immediate recognition for returning guests.",
                "action_label": "Optimise Menu Layout",
                "expected_impact": "+6% repeat visits",
                "items": [s.get("name", "")],
                "priority": "high"
            },
            {
                "title": "Loyalty Stamp for Star Items",
                "description": "Customers ordering Stars 4+ times/month represent your top 18% by revenue. Introduce a digital loyalty stamp on Butter Chicken and Biryani to reward regulars.",
                "action_label": "Launch Loyalty",
                "expected_impact": "+9% retention rate",
                "items": ["Butter Chicken", "Veg Dum Biryani"],
                "priority": "high"
            },
            {
                "title": "Puzzle-to-Regular: Boost Tandoori Awareness",
                "description": "Tandoori Chicken has Rs.220 margin (highest!) but only 85 orders. First-time customer photos + social UGC campaign can convert trial into repeat behaviour.",
                "action_label": "Activate Campaign",
                "expected_impact": "+35 new monthly orders",
                "items": ["Tandoori Chicken"],
                "priority": "medium"
            }
        ],
        "stock_guard": [
            {
                "title": "Fresh Cream Alert: Protect Star Items",
                "description": "Fresh Cream is used in Butter Chicken, Dal Makhani, and Shahi Paneer. Current order velocity will exhaust stock in ~4 hours. Hide low-margin Kulcha (uses ghee as substitute) to preserve cream.",
                "action_label": "Activate Stock Guard",
                "expected_impact": "Prevent Rs.12K revenue loss",
                "items": ["Butter Chicken", "Dal Makhani", "Kulcha"],
                "priority": "high"
            },
            {
                "title": "Chicken Leg Quarter: Prioritise Tandoori",
                "description": "Chicken stock is shared between Butter Chicken and Tandoori Chicken. Given Tandoori's higher margin (Rs.220), temporarily limit Butter Chicken portion to 1 per table during peak hours.",
                "action_label": "Limit Portions",
                "expected_impact": "Save 4hr of stock runway",
                "items": ["Tandoori Chicken", "Butter Chicken"],
                "priority": "high"
            },
            {
                "title": "Pure Ghee: Pre-Order Trigger",
                "description": "Ghee is a cross-item ingredient used in Biryani, Jeera Rice, and Paratha. Set an automated reorder alert when stock drops below 2kg to prevent multi-item stockout.",
                "action_label": "Set Reorder Alert",
                "expected_impact": "Zero stockout risk",
                "items": ["Veg Dum Biryani", "Jeera Rice", "Tandoori Paratha"],
                "priority": "medium"
            }
        ]
    }


def parse_file(file_bytes: bytes, filename: str) -> "pd.DataFrame":
    fname = filename.lower()
    if fname.endswith('.xlsx') or fname.endswith('.xls'):
        return pd.read_excel(io.BytesIO(file_bytes))
    else:
        try:
            return pd.read_csv(io.StringIO(file_bytes.decode('utf-8')))
        except UnicodeDecodeError:
            return pd.read_csv(io.StringIO(file_bytes.decode('latin-1')))


def normalize_columns(df: "pd.DataFrame") -> "pd.DataFrame":
    df.columns = [c.strip().lower().replace(' ', '_') for c in df.columns]
    return df


def process_uploaded_data(menu_df, orders_df, ingredients_df):
    menu_df = normalize_columns(menu_df)
    orders_df = normalize_columns(orders_df)
    ingredients_df = normalize_columns(ingredients_df)

    # Map flexible column names
    name_col = next((c for c in menu_df.columns if 'item' in c and 'name' in c), menu_df.columns[0])
    price_col = next((c for c in menu_df.columns if 'price' in c), None)
    cat_col = next((c for c in menu_df.columns if 'cat' in c), None)
    avail_col = next((c for c in menu_df.columns if 'avail' in c or 'status' in c), None)

    # Build ingredient cost map
    ing_name_col = next((c for c in ingredients_df.columns if 'item' in c), ingredients_df.columns[0])
    ing_cost_col = next((c for c in ingredients_df.columns if 'cost' in c or 'price' in c), None)

    cost_map = {}
    if ing_cost_col:
        for _, row in ingredients_df.iterrows():
            item_name = str(row[ing_name_col]).strip()
            try:
                raw = str(row[ing_cost_col])
                parts = re.split(r'[|,]', raw)
                total_cost = sum(float(p.strip()) for p in parts if p.strip())
                cost_map[item_name] = total_cost
            except Exception:
                cost_map[item_name] = 0

    # Build order volume map
    order_volumes = {}
    items_col = next((c for c in orders_df.columns if 'item' in c), None)
    qty_col = next((c for c in orders_df.columns if 'quant' in c or 'qty' in c), None)

    if items_col:
        for _, row in orders_df.iterrows():
            items_str = str(row[items_col])
            items_list = re.split(r'[|,]', items_str)
            if qty_col:
                qty_list = re.split(r'[|,]', str(row[qty_col]))
            else:
                qty_list = ['1'] * len(items_list)
            for item, qty in zip(items_list, qty_list):
                item = item.strip()
                if not item:
                    continue
                try:
                    vol = int(float(qty.strip()))
                except Exception:
                    vol = 1
                order_volumes[item] = order_volumes.get(item, 0) + vol

    # Build processed items
    items = []
    all_margins = []
    all_volumes = []

    for _, row in menu_df.iterrows():
        name = str(row[name_col]).strip()
        try:
            price = float(row[price_col]) if price_col else 0
        except Exception:
            price = 0
        cost = cost_map.get(name, price * 0.35)
        margin = price - cost
        volume = order_volumes.get(name, 0)
        availability = str(row[avail_col]).strip() if avail_col else "Available"
        category = str(row[cat_col]).strip() if cat_col else "General"

        all_margins.append(margin)
        all_volumes.append(volume)
        items.append({
            "id": name.lower().replace(' ', '-'),
            "name": name,
            "category": category,
            "price": price,
            "cost": round(cost, 2),
            "margin": round(margin, 2),
            "volume": volume,
            "availability": availability,
            "ingredients": [{"name": "Ingredients", "quantity": "As per recipe", "cost": round(cost, 2)}],
            "weekly_sales": [max(0, volume - i * 5) for i in range(6, -1, -1)],
            "repeat_rate": 60
        })

    # Compute thresholds
    sorted_margins = sorted(all_margins)
    sorted_volumes = sorted(all_volumes)
    n = len(items)
    mid = n // 2
    margin_threshold = (sorted_margins[mid - 1] + sorted_margins[mid]) / 2 if n > 1 else 100
    volume_threshold = (sorted_volumes[mid - 1] + sorted_volumes[mid]) / 2 if n > 1 else 100

    for item in items:
        v = item["volume"]
        m = item["margin"]
        if v >= volume_threshold and m >= margin_threshold:
            item["quadrant"] = "star"
        elif v < volume_threshold and m >= margin_threshold:
            item["quadrant"] = "puzzle"
        elif v >= volume_threshold and m < margin_threshold:
            item["quadrant"] = "plowhorse"
        else:
            item["quadrant"] = "dog"

    # Compute metrics from order data
    total_gmv = sum(i["price"] * i["volume"] for i in items)
    total_vols = sum(i["volume"] for i in items)
    num_orders = max(1, round(total_vols / 2.2))
    current_aov = round(total_gmv / num_orders)

    plowhorses = [i for i in items if i["quadrant"] == "plowhorse"]
    leakage = round(sum(i["margin"] * 0.15 * i["volume"] for i in plowhorses))

    stars = [i for i in items if i["quadrant"] == "star"]
    star_vol = sum(i["volume"] for i in stars)
    repeat_rate = round(min(85, (star_vol / max(1, total_vols)) * 160), 1)

    stock_alerts = sum(1 for i in items if "low" in i.get("availability", "").lower())

    metrics = {
        "currentAov": current_aov,
        "projectedAov": round(current_aov * 1.084),
        "aovLiftPercent": 8.4,
        "aovLiftMethod": "Smart Bundling",
        "totalGmv": round(total_gmv),
        "recoverableLeakage": leakage,
        "repeatCustomerRate": repeat_rate,
        "stockRiskAlerts": stock_alerts,
        "stockRiskIngredients": [],
        "totalOrders": num_orders,
        "totalItemsSold": total_vols
    }

    return {
        "items": items,
        "metrics": metrics,
        "thresholds": {
            "volumeThreshold": round(volume_threshold),
            "marginThreshold": round(margin_threshold)
        }
    }


# =====================
# ROUTES
# =====================

@api_router.get("/")
async def root():
    return {"message": "Bhatinda Junction AI Menu Agent API"}


@api_router.get("/demo-data")
async def get_demo_data():
    return {
        "items": DEMO_ITEMS,
        "metrics": DEMO_METRICS,
        "thresholds": DEMO_THRESHOLDS
    }


@api_router.post("/process-upload")
async def process_upload(
    menu_file: UploadFile = File(...),
    orders_file: UploadFile = File(...),
    ingredients_file: UploadFile = File(...)
):
    try:
        menu_bytes = await menu_file.read()
        orders_bytes = await orders_file.read()
        ingredients_bytes = await ingredients_file.read()

        menu_df = parse_file(menu_bytes, menu_file.filename or "menu.csv")
        orders_df = parse_file(orders_bytes, orders_file.filename or "orders.csv")
        ingredients_df = parse_file(ingredients_bytes, ingredients_file.filename or "ingredients.csv")

        result = process_uploaded_data(menu_df, orders_df, ingredients_df)
        return result
    except Exception as e:
        logger.error(f"Upload processing error: {e}")
        raise HTTPException(status_code=400, detail=f"File processing error: {str(e)}")


@api_router.post("/analyze-triggers")
async def analyze_triggers(payload: dict):
    items = payload.get("items", [])
    metrics = payload.get("metrics", {})

    if not items:
        raise HTTPException(status_code=400, detail="No items provided")

    llm_key = os.environ.get('EMERGENT_LLM_KEY')
    if not llm_key:
        return generate_fallback_triggers(items)

    try:
        chat = LlmChat(
            api_key=llm_key,
            session_id=str(uuid.uuid4()),
            system_message=AI_SYSTEM_PROMPT
        ).with_model("openai", "gpt-5.2")

        prompt = build_ai_prompt(items, metrics)
        user_msg = UserMessage(text=prompt)
        response = await chat.send_message(user_msg)

        # Strip possible markdown code blocks
        clean = re.sub(r'```json\s*', '', response)
        clean = re.sub(r'```\s*', '', clean).strip()
        triggers = json.loads(clean)

        # Validate structure
        for key in ["aov_gmv", "margin_recovery", "retention", "stock_guard"]:
            if key not in triggers:
                triggers[key] = []

        return triggers

    except json.JSONDecodeError as e:
        logger.error(f"AI returned invalid JSON: {e}")
        return generate_fallback_triggers(items)
    except Exception as e:
        logger.error(f"AI analysis error: {e}")
        return generate_fallback_triggers(items)


@api_router.post("/log-action")
async def log_action(payload: dict):
    action = {
        "id": str(uuid.uuid4()),
        "action_type": payload.get("action_type", "unknown"),
        "title": payload.get("title", ""),
        "items": payload.get("items", []),
        "category": payload.get("category", ""),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.action_logs.insert_one({**action, "_id": action["id"]})
    return {"status": "logged", "action": action}


@api_router.get("/action-logs")
async def get_action_logs():
    logs = await db.action_logs.find({}, {"_id": 0}).sort("timestamp", -1).to_list(50)
    return logs


# =====================
# PROCUREMENT / SUPPLY CHAIN
# =====================

@api_router.get("/procurement/vendors")
async def get_vendors():
    """Return the static vendor catalog used for demo + reference."""
    return {"vendors": DEMO_VENDORS}


@api_router.post("/procurement/inventory")
async def procurement_inventory(payload: dict):
    """
    Build a live inventory snapshot from the supplied items.
    Includes burn rate, hours-to-stockout, revenue-at-risk, vendor options,
    cheapest compliant vendor, and a ready-to-dispatch draft queue.
    """
    items = payload.get("items", [])
    if not items:
        raise HTTPException(status_code=400, detail="No items provided")
    snapshot = build_inventory_snapshot(items)
    drafts = build_draft_queue(snapshot["inventory"])
    return {
        "inventory": snapshot["inventory"],
        "summary": snapshot["summary"],
        "draft_queue": drafts,
    }


@api_router.get("/procurement/vendor-comparison/{ingredient}")
async def vendor_comparison(ingredient: str):
    """Return all matching vendor options for a single ingredient, cheapest first."""
    options = find_vendor_options(ingredient)
    return {"ingredient": ingredient, "options": options}


@api_router.post("/procurement/dispatch")
async def dispatch_order(payload: dict):
    """
    Simulated WhatsApp dispatch. Accepts a draft object built by /inventory and
    logs it to the activity ledger (MongoDB collection: procurement_log).
    """
    draft = payload.get("draft") or {}
    mode = payload.get("mode", "copilot")
    if not draft.get("vendor_id"):
        raise HTTPException(status_code=400, detail="Missing draft.vendor_id")
    record = make_dispatch_record(draft, mode=mode)
    await db.procurement_log.insert_one({**record, "_id": record["id"]})
    return {"status": "dispatched", "record": record}


@api_router.get("/procurement/activity-log")
async def get_activity_log():
    logs = await db.procurement_log.find({}, {"_id": 0}).sort("timestamp", -1).to_list(50)
    return {"logs": logs}


@api_router.get("/procurement/schedule")
async def get_schedule():
    doc = await db.procurement_config.find_one({"_id": "scheduler"}, {"_id": 0}) or {}
    return {
        "enabled": doc.get("enabled", False),
        "cutoff_time": doc.get("cutoff_time", "23:00"),
        "updated_at": doc.get("updated_at"),
    }


@api_router.post("/procurement/schedule")
async def set_schedule(payload: dict):
    enabled = bool(payload.get("enabled", False))
    cutoff_time = str(payload.get("cutoff_time", "23:00"))
    doc = {
        "_id": "scheduler",
        "enabled": enabled,
        "cutoff_time": cutoff_time,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.procurement_config.replace_one({"_id": "scheduler"}, doc, upsert=True)
    return {"enabled": enabled, "cutoff_time": cutoff_time, "updated_at": doc["updated_at"]}


# ---------- Negotiation Assistant ----------

NEGOTIATION_SYSTEM_PROMPT = """You are a polite, firm B2B procurement negotiator for Bhatinda Junction, a North Indian restaurant in India.
Write a short WhatsApp message (3-5 sentences, friendly Hinglish-friendly English) asking the vendor to honour their 30-day baseline price.

CRITICAL: Return ONLY a single JSON object with one key, "message". No markdown, no commentary.

Required format:
{"message": "Hi <Vendor>, ... Thanks!"}

Rules:
- Address the vendor by name.
- Mention the ingredient and the price drift (baseline vs current) using Rs. prefix.
- Be respectful, reference the partnership, do NOT threaten to switch suppliers.
- End by saying you'll confirm the order immediately if they can match the earlier rate.
- 350 characters max for the message body."""


@api_router.post("/procurement/negotiation-candidates")
async def negotiation_candidates(payload: dict):
    """Surface (vendor, ingredient) pairs whose quote drifted >7% above 30-day baseline."""
    items = payload.get("items", [])
    if not items:
        raise HTTPException(status_code=400, detail="No items provided")
    snapshot = build_inventory_snapshot(items)
    candidates = find_negotiation_candidates(snapshot["inventory"])
    return {
        "candidates": candidates,
        "total_potential_savings": round(sum(c["potential_savings"] for c in candidates), 2),
        "drift_threshold_percent": 7.0,
    }


@api_router.post("/procurement/draft-negotiation")
async def draft_negotiation(payload: dict):
    """Use GPT-5.2 to draft a polite counter-offer message for a single candidate."""
    candidate = payload.get("candidate") or {}
    if not candidate.get("vendor_id"):
        raise HTTPException(status_code=400, detail="Missing candidate.vendor_id")

    llm_key = os.environ.get('EMERGENT_LLM_KEY')
    if not llm_key:
        return {"message": build_negotiation_fallback_message(candidate), "source": "fallback"}

    try:
        chat = LlmChat(
            api_key=llm_key,
            session_id=str(uuid.uuid4()),
            system_message=NEGOTIATION_SYSTEM_PROMPT,
        ).with_model("openai", "gpt-5.2")

        prompt = (
            f"Vendor: {candidate['vendor_name']}\n"
            f"Ingredient: {candidate['ingredient']} ({candidate['pack_size']})\n"
            f"Baseline (30-day avg) unit price: Rs.{candidate['baseline_unit_price']}/{candidate['unit']}\n"
            f"Today's quote: Rs.{candidate['current_unit_price']}/{candidate['unit']} ({candidate['drift_percent']}% higher)\n"
            f"Quantity needed: {candidate['packs_needed']} {candidate['pack_size']}\n"
            f"Total at current quote: Rs.{candidate['current_total_cost']}\n"
            f"Total at baseline: Rs.{candidate['target_total_cost']}\n"
            f"Potential savings if they agree: Rs.{candidate['potential_savings']}"
        )
        response = await chat.send_message(UserMessage(text=prompt))
        clean = re.sub(r'```json\s*', '', response)
        clean = re.sub(r'```\s*', '', clean).strip()
        data = json.loads(clean)
        message = data.get("message", "").strip()
        if not message:
            raise ValueError("Empty message from LLM")
        return {"message": message, "source": "gpt-5.2"}
    except Exception as e:
        logger.error(f"Negotiation draft error: {e}")
        return {"message": build_negotiation_fallback_message(candidate), "source": "fallback"}


@api_router.post("/procurement/dispatch-negotiation")
async def dispatch_negotiation(payload: dict):
    """Simulated WhatsApp negotiation dispatch — logs to procurement_log."""
    candidate = payload.get("candidate") or {}
    message = payload.get("message") or ""
    mode = payload.get("mode", "copilot")
    if not candidate.get("vendor_id") or not message:
        raise HTTPException(status_code=400, detail="Missing candidate.vendor_id or message")
    record = make_negotiation_record(candidate, message, mode=mode)
    await db.procurement_log.insert_one({**record, "_id": record["id"]})
    return {"status": "dispatched", "record": record}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
