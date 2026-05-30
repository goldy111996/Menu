"""
Procurement & Supply Chain Module
================================
Simulated stock burn-rate, revenue-at-risk, least-cost vendor routing
and WhatsApp draft generation for Bhatinda Junction.
"""
from __future__ import annotations
import re
import uuid
from datetime import datetime, timezone
from typing import Any

RESTAURANT_NAME = "Bhatinda Junction"

# =============================================================
# DEMO VENDOR CATALOG  (10 vendors, all WhatsApp numbers fake)
# =============================================================
# Each entry: ingredient_match (lowercase substrings to match against recipe ingredient names),
# pack_size (string for display), pack_units (numeric quantity per pack), unit_label (kg/L/g),
# price_per_pack (INR), moq_packs, lead_time_hours.
DEMO_VENDORS: list[dict[str, Any]] = [
    {
        "id": "balaji-dairy",
        "name": "Balaji Dairy",
        "whatsapp": "+91 98220 11122",
        "rating": 4.8,
        "tagline": "Same-day fresh dairy supply",
        "catalog": [
            {"ingredient": "Cottage Cheese", "match": ["cottage cheese", "paneer"], "pack_size": "5kg block", "pack_units": 5, "unit": "kg", "price_per_pack": 1450, "moq_packs": 3, "lead_time_hours": 8},
            {"ingredient": "Fresh Cream", "match": ["fresh cream", "cream"], "pack_size": "1L pouch", "pack_units": 1, "unit": "L", "price_per_pack": 320, "moq_packs": 6, "lead_time_hours": 8},
            {"ingredient": "Butter", "match": ["butter"], "pack_size": "500g pack", "pack_units": 0.5, "unit": "kg", "price_per_pack": 285, "moq_packs": 8, "lead_time_hours": 10},
            {"ingredient": "Pure Ghee", "match": ["pure ghee", "ghee"], "pack_size": "1L tin", "pack_units": 1, "unit": "L", "price_per_pack": 680, "moq_packs": 4, "lead_time_hours": 10},
            {"ingredient": "Full Cream Milk", "match": ["full cream milk", "milk"], "pack_size": "1L pouch", "pack_units": 1, "unit": "L", "price_per_pack": 64, "moq_packs": 20, "lead_time_hours": 6},
            {"ingredient": "Yogurt", "match": ["yogurt", "curd"], "pack_size": "1kg tub", "pack_units": 1, "unit": "kg", "price_per_pack": 120, "moq_packs": 10, "lead_time_hours": 8},
            {"ingredient": "Milk Solids (Khoya)", "match": ["milk solids", "khoya"], "pack_size": "1kg pack", "pack_units": 1, "unit": "kg", "price_per_pack": 420, "moq_packs": 3, "lead_time_hours": 12},
        ],
    },
    {
        "id": "patel-dairy",
        "name": "Patel Dairy Co.",
        "whatsapp": "+91 98765 43210",
        "rating": 4.5,
        "tagline": "Premium dairy, slightly pricier",
        "catalog": [
            {"ingredient": "Cottage Cheese", "match": ["cottage cheese", "paneer"], "pack_size": "5kg block", "pack_units": 5, "unit": "kg", "price_per_pack": 1620, "moq_packs": 2, "lead_time_hours": 6},
            {"ingredient": "Fresh Cream", "match": ["fresh cream", "cream"], "pack_size": "1L pouch", "pack_units": 1, "unit": "L", "price_per_pack": 355, "moq_packs": 4, "lead_time_hours": 6},
            {"ingredient": "Butter", "match": ["butter"], "pack_size": "500g pack", "pack_units": 0.5, "unit": "kg", "price_per_pack": 305, "moq_packs": 6, "lead_time_hours": 6},
            {"ingredient": "Pure Ghee", "match": ["pure ghee", "ghee"], "pack_size": "1L tin", "pack_units": 1, "unit": "L", "price_per_pack": 715, "moq_packs": 3, "lead_time_hours": 6},
            {"ingredient": "Full Cream Milk", "match": ["full cream milk", "milk"], "pack_size": "1L pouch", "pack_units": 1, "unit": "L", "price_per_pack": 70, "moq_packs": 15, "lead_time_hours": 4},
        ],
    },
    {
        "id": "krishna-mandi",
        "name": "Krishna Vegetable Mandi",
        "whatsapp": "+91 99887 71100",
        "rating": 4.6,
        "tagline": "Morning-fresh vegetables",
        "catalog": [
            {"ingredient": "Tomatoes", "match": ["tomato"], "pack_size": "10kg crate", "pack_units": 10, "unit": "kg", "price_per_pack": 340, "moq_packs": 2, "lead_time_hours": 12},
            {"ingredient": "Onion & Tomato", "match": ["onion"], "pack_size": "25kg sack", "pack_units": 25, "unit": "kg", "price_per_pack": 720, "moq_packs": 1, "lead_time_hours": 12},
            {"ingredient": "Bell Peppers", "match": ["bell pepper", "capsicum"], "pack_size": "5kg box", "pack_units": 5, "unit": "kg", "price_per_pack": 480, "moq_packs": 2, "lead_time_hours": 14},
            {"ingredient": "Spinach (Palak)", "match": ["spinach", "palak"], "pack_size": "5kg bundle", "pack_units": 5, "unit": "kg", "price_per_pack": 220, "moq_packs": 2, "lead_time_hours": 12},
            {"ingredient": "Mixed Vegetables", "match": ["mixed vegetable"], "pack_size": "10kg crate", "pack_units": 10, "unit": "kg", "price_per_pack": 380, "moq_packs": 1, "lead_time_hours": 12},
            {"ingredient": "Fresh Ginger", "match": ["ginger"], "pack_size": "2kg pack", "pack_units": 2, "unit": "kg", "price_per_pack": 280, "moq_packs": 1, "lead_time_hours": 14},
            {"ingredient": "Potatoes & Peas", "match": ["potato", "peas"], "pack_size": "25kg sack", "pack_units": 25, "unit": "kg", "price_per_pack": 480, "moq_packs": 1, "lead_time_hours": 14},
        ],
    },
    {
        "id": "janta-mandi",
        "name": "Janta Wholesale Mandi",
        "whatsapp": "+91 98330 22244",
        "rating": 4.2,
        "tagline": "Lowest prices, larger MOQs",
        "catalog": [
            {"ingredient": "Tomatoes", "match": ["tomato"], "pack_size": "10kg crate", "pack_units": 10, "unit": "kg", "price_per_pack": 295, "moq_packs": 5, "lead_time_hours": 18},
            {"ingredient": "Onion & Tomato", "match": ["onion"], "pack_size": "25kg sack", "pack_units": 25, "unit": "kg", "price_per_pack": 640, "moq_packs": 3, "lead_time_hours": 18},
            {"ingredient": "Bell Peppers", "match": ["bell pepper", "capsicum"], "pack_size": "5kg box", "pack_units": 5, "unit": "kg", "price_per_pack": 425, "moq_packs": 4, "lead_time_hours": 18},
            {"ingredient": "Spinach (Palak)", "match": ["spinach", "palak"], "pack_size": "5kg bundle", "pack_units": 5, "unit": "kg", "price_per_pack": 195, "moq_packs": 4, "lead_time_hours": 18},
        ],
    },
    {
        "id": "royal-spices",
        "name": "Royal Spices House",
        "whatsapp": "+91 91234 55667",
        "rating": 4.9,
        "tagline": "Heritage masalas & whole spices",
        "catalog": [
            {"ingredient": "Tandoori Spices", "match": ["tandoori spice", "tandoori"], "pack_size": "1kg pouch", "pack_units": 1, "unit": "kg", "price_per_pack": 950, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Spices Mix", "match": ["spices mix", "spices &", "spices", "masala"], "pack_size": "1kg pouch", "pack_units": 1, "unit": "kg", "price_per_pack": 720, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Kadai Masala", "match": ["kadai masala"], "pack_size": "500g pouch", "pack_units": 0.5, "unit": "kg", "price_per_pack": 480, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Chai Masala", "match": ["chai masala"], "pack_size": "500g pouch", "pack_units": 0.5, "unit": "kg", "price_per_pack": 380, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Saffron", "match": ["saffron"], "pack_size": "10g jar", "pack_units": 0.01, "unit": "kg", "price_per_pack": 420, "moq_packs": 6, "lead_time_hours": 36},
            {"ingredient": "Cumin Seeds", "match": ["cumin"], "pack_size": "1kg pouch", "pack_units": 1, "unit": "kg", "price_per_pack": 540, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Royal Spices", "match": ["royal spices"], "pack_size": "500g pouch", "pack_units": 0.5, "unit": "kg", "price_per_pack": 620, "moq_packs": 2, "lead_time_hours": 24},
        ],
    },
    {
        "id": "sunrise-poultry",
        "name": "Sunrise Poultry Farms",
        "whatsapp": "+91 90909 33344",
        "rating": 4.7,
        "tagline": "Same-day chicken delivery",
        "catalog": [
            {"ingredient": "Chicken", "match": ["chicken"], "pack_size": "5kg cleaned", "pack_units": 5, "unit": "kg", "price_per_pack": 1280, "moq_packs": 3, "lead_time_hours": 6},
            {"ingredient": "Chicken Leg Quarter", "match": ["chicken leg", "leg quarter"], "pack_size": "5kg pack", "pack_units": 5, "unit": "kg", "price_per_pack": 1450, "moq_packs": 2, "lead_time_hours": 6},
        ],
    },
    {
        "id": "golden-grains",
        "name": "Golden Grains Mills",
        "whatsapp": "+91 98889 11223",
        "rating": 4.5,
        "tagline": "Premium basmati & flours",
        "catalog": [
            {"ingredient": "Basmati Rice", "match": ["basmati"], "pack_size": "25kg sack", "pack_units": 25, "unit": "kg", "price_per_pack": 2800, "moq_packs": 1, "lead_time_hours": 24},
            {"ingredient": "Wheat Flour", "match": ["wheat flour", "atta"], "pack_size": "10kg bag", "pack_units": 10, "unit": "kg", "price_per_pack": 480, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Refined Flour", "match": ["refined flour", "maida"], "pack_size": "25kg sack", "pack_units": 25, "unit": "kg", "price_per_pack": 1050, "moq_packs": 1, "lead_time_hours": 24},
            {"ingredient": "Rice Flour", "match": ["rice flour"], "pack_size": "5kg pouch", "pack_units": 5, "unit": "kg", "price_per_pack": 380, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Black Lentils", "match": ["black lentil", "urad"], "pack_size": "10kg sack", "pack_units": 10, "unit": "kg", "price_per_pack": 1380, "moq_packs": 1, "lead_time_hours": 24},
            {"ingredient": "Kidney Beans", "match": ["kidney bean", "rajma"], "pack_size": "10kg sack", "pack_units": 10, "unit": "kg", "price_per_pack": 1280, "moq_packs": 1, "lead_time_hours": 24},
            {"ingredient": "Chickpeas", "match": ["chickpea", "chole"], "pack_size": "10kg sack", "pack_units": 10, "unit": "kg", "price_per_pack": 920, "moq_packs": 1, "lead_time_hours": 24},
        ],
    },
    {
        "id": "pure-oils",
        "name": "Pure Oils Trading Co",
        "whatsapp": "+91 90000 88877",
        "rating": 4.4,
        "tagline": "Bulk cooking oils & ghee",
        "catalog": [
            {"ingredient": "Cooking Oil", "match": ["cooking oil", "oil &", "salt & oil", "lemon & oil", "oil & butter"], "pack_size": "15L tin", "pack_units": 15, "unit": "L", "price_per_pack": 1850, "moq_packs": 2, "lead_time_hours": 18},
            {"ingredient": "Pure Ghee", "match": ["pure ghee", "ghee"], "pack_size": "5L tin", "pack_units": 5, "unit": "L", "price_per_pack": 3250, "moq_packs": 1, "lead_time_hours": 18},
        ],
    },
    {
        "id": "bharat-dryfruits",
        "name": "Bharat Dry Fruits & Nuts",
        "whatsapp": "+91 93939 12345",
        "rating": 4.6,
        "tagline": "Premium cashews & dry fruits",
        "catalog": [
            {"ingredient": "Cashew Paste", "match": ["cashew"], "pack_size": "1kg pouch", "pack_units": 1, "unit": "kg", "price_per_pack": 980, "moq_packs": 2, "lead_time_hours": 36},
            {"ingredient": "Dry Fruits & Rose Water", "match": ["dry fruit", "rose water"], "pack_size": "1kg pack", "pack_units": 1, "unit": "kg", "price_per_pack": 1450, "moq_packs": 1, "lead_time_hours": 36},
            {"ingredient": "Cashews & Herbs", "match": ["cashew", "herb"], "pack_size": "1kg pack", "pack_units": 1, "unit": "kg", "price_per_pack": 920, "moq_packs": 2, "lead_time_hours": 36},
        ],
    },
    {
        "id": "modern-bakery",
        "name": "Modern Bakery Supplies",
        "whatsapp": "+91 88880 76543",
        "rating": 4.3,
        "tagline": "Baking essentials & sugar",
        "catalog": [
            {"ingredient": "Sugar", "match": ["sugar"], "pack_size": "25kg sack", "pack_units": 25, "unit": "kg", "price_per_pack": 1180, "moq_packs": 1, "lead_time_hours": 24},
            {"ingredient": "Sugar Syrup", "match": ["sugar syrup"], "pack_size": "5L jar", "pack_units": 5, "unit": "L", "price_per_pack": 480, "moq_packs": 2, "lead_time_hours": 24},
            {"ingredient": "Yeast & Salt", "match": ["yeast"], "pack_size": "1kg pack", "pack_units": 1, "unit": "kg", "price_per_pack": 320, "moq_packs": 2, "lead_time_hours": 36},
            {"ingredient": "CTC Tea Leaves", "match": ["tea", "ctc"], "pack_size": "5kg pack", "pack_units": 5, "unit": "kg", "price_per_pack": 1480, "moq_packs": 1, "lead_time_hours": 36},
        ],
    },
]


# =============================================================
#  Helpers
# =============================================================
QTY_RE = re.compile(r"([\d.]+)\s*(kg|g|ml|l)", re.IGNORECASE)


def _parse_qty_to_kg_or_l(qty_str: str) -> float:
    """Convert recipe portion like '250g', '50ml', '1.5kg' into kg or L base units."""
    if not qty_str:
        return 0.0
    m = QTY_RE.search(qty_str)
    if not m:
        return 0.0
    val = float(m.group(1))
    unit = m.group(2).lower()
    if unit == "g":
        return val / 1000.0
    if unit == "ml":
        return val / 1000.0
    return val  # kg or L


def aggregate_ingredient_usage(items: list[dict]) -> dict[str, dict]:
    """
    Compute per-ingredient: monthly_units_consumed (kg/L), dependent_items list,
    daily_revenue_at_risk (sum of price*volume/30 across items using it).
    """
    agg: dict[str, dict] = {}
    for item in items:
        item_daily_revenue = (item.get("price", 0) * item.get("volume", 0)) / 30.0
        for ing in item.get("ingredients", []):
            ing_name = ing.get("name", "").strip()
            if not ing_name:
                continue
            per_dish_units = _parse_qty_to_kg_or_l(ing.get("quantity", ""))
            monthly_units = per_dish_units * item.get("volume", 0)
            entry = agg.setdefault(ing_name, {
                "ingredient": ing_name,
                "monthly_units": 0.0,
                "dependent_items": [],
                "daily_revenue_at_risk": 0.0,
            })
            entry["monthly_units"] += monthly_units
            entry["dependent_items"].append({
                "name": item["name"],
                "quadrant": item.get("quadrant", "dog"),
                "daily_revenue": round(item_daily_revenue, 2),
                "volume": item.get("volume", 0),
            })
            entry["daily_revenue_at_risk"] += item_daily_revenue
    return agg


def find_vendor_options(ingredient_name: str) -> list[dict]:
    """Return all vendor catalog entries that match the given recipe ingredient name."""
    lower = ingredient_name.lower()
    options: list[dict] = []
    for vendor in DEMO_VENDORS:
        for cat in vendor["catalog"]:
            if any(m in lower for m in cat["match"]):
                options.append({
                    "vendor_id": vendor["id"],
                    "vendor_name": vendor["name"],
                    "whatsapp": vendor["whatsapp"],
                    "rating": vendor["rating"],
                    "ingredient": cat["ingredient"],
                    "pack_size": cat["pack_size"],
                    "pack_units": cat["pack_units"],
                    "unit": cat["unit"],
                    "price_per_pack": cat["price_per_pack"],
                    "unit_price": round(cat["price_per_pack"] / cat["pack_units"], 2) if cat["pack_units"] else cat["price_per_pack"],
                    "moq_packs": cat["moq_packs"],
                    "moq_units": round(cat["moq_packs"] * cat["pack_units"], 2),
                    "lead_time_hours": cat["lead_time_hours"],
                })
                break  # one catalog hit per vendor max
    # Sort by unit_price ascending; cheapest first.
    options.sort(key=lambda o: (o["unit_price"], o["lead_time_hours"]))
    return options


def build_inventory_snapshot(items: list[dict]) -> dict:
    """
    Build a simulated stock state for every ingredient used across the menu.
    Stock runway is computed from monthly consumption rate → hourly burn rate.
    The simulation seeds 3 ingredients as critically low (matches existing
    stockRiskIngredients fixture) so the UI demonstrates the full lifecycle.
    """
    usage = aggregate_ingredient_usage(items)

    # Critical seeds — pretend these are nearing zero.
    critical_seeds = {"Fresh Cream", "Chicken Leg Quarter", "Pure Ghee"}
    warning_seeds = {"Cottage Cheese", "Tomatoes"}

    inventory: list[dict] = []
    for ing_name, data in usage.items():
        monthly = data["monthly_units"]
        hourly_burn = monthly / (30 * 24) if monthly > 0 else 0.0
        # Seed current stock such that:
        #  - critical ingredients ~ 3-5 hours runway
        #  - warning ingredients ~ 12-18 hours runway
        #  - healthy ingredients ~ 3-5 days runway
        if ing_name in critical_seeds:
            hours_left = 3.5 if "Cream" in ing_name else (4.2 if "Ghee" in ing_name else 2.8)
        elif ing_name in warning_seeds:
            hours_left = 14.0 if "Cottage" in ing_name else 18.0
        else:
            hours_left = 72.0 + (len(ing_name) % 5) * 6  # deterministic, looks varied

        current_stock = round(hourly_burn * hours_left, 3)
        # Reorder threshold = 24h of consumption
        reorder_threshold_units = round(hourly_burn * 24, 3)
        critical_threshold_units = round(hourly_burn * 8, 3)

        if current_stock < critical_threshold_units:
            status = "critical"
        elif current_stock < reorder_threshold_units:
            status = "warning"
        else:
            status = "healthy"

        # Suggested order quantity = 5 days of burn rate
        suggested_units = round(hourly_burn * 24 * 5, 2)

        # Vendor options + cheapest
        vendor_options = find_vendor_options(ing_name)
        cheapest = vendor_options[0] if vendor_options else None
        # Filter to "compliant" vendors that satisfy MOQ for the order size
        # If no vendor exists, just skip vendor block.
        compliant_options = []
        if vendor_options and suggested_units > 0:
            for opt in vendor_options:
                # Compute packs needed = ceil(suggested_units / pack_units), at least moq
                if opt["pack_units"] <= 0:
                    continue
                packs_needed = max(int(-(-suggested_units // opt["pack_units"])), opt["moq_packs"])
                total_cost = round(packs_needed * opt["price_per_pack"], 2)
                total_units = round(packs_needed * opt["pack_units"], 2)
                compliant_options.append({
                    **opt,
                    "packs_needed": packs_needed,
                    "total_cost": total_cost,
                    "total_units": total_units,
                })
            compliant_options.sort(key=lambda o: o["total_cost"])
            cheapest = compliant_options[0] if compliant_options else cheapest

        # Savings vs next cheapest
        savings_vs_next = 0
        if len(compliant_options) >= 2:
            savings_vs_next = round(compliant_options[1]["total_cost"] - compliant_options[0]["total_cost"], 2)

        # Sort dependents: Stars first, then Plowhorses, then by daily_revenue desc
        deps_sorted = sorted(
            data["dependent_items"],
            key=lambda d: ({"star": 0, "plowhorse": 1, "puzzle": 2, "dog": 3}.get(d["quadrant"], 9), -d["daily_revenue"]),
        )

        # Revenue loss if stockout for X hours (use hours_left as proxy until next delivery for critical/warning)
        # Use a 1-day projection for clarity.
        projected_revenue_loss = round(data["daily_revenue_at_risk"], 2)

        inventory.append({
            "ingredient": ing_name,
            "status": status,
            "hourly_burn": round(hourly_burn, 3),
            "current_stock": current_stock,
            "stock_unit": "kg / L" if hourly_burn else "",
            "hours_to_stockout": round(hours_left, 1),
            "reorder_threshold": reorder_threshold_units,
            "critical_threshold": critical_threshold_units,
            "suggested_order_units": suggested_units,
            "projected_revenue_loss_per_day": projected_revenue_loss,
            "dependent_items": deps_sorted,
            "vendor_options": compliant_options,
            "cheapest_vendor": cheapest,
            "savings_vs_next_vendor": savings_vs_next,
        })

    # Sort by status priority then by projected revenue loss desc.
    status_order = {"critical": 0, "warning": 1, "healthy": 2}
    inventory.sort(key=lambda x: (status_order[x["status"]], -x["projected_revenue_loss_per_day"]))
    return {
        "inventory": inventory,
        "summary": {
            "total_ingredients": len(inventory),
            "critical_count": sum(1 for i in inventory if i["status"] == "critical"),
            "warning_count": sum(1 for i in inventory if i["status"] == "warning"),
            "healthy_count": sum(1 for i in inventory if i["status"] == "healthy"),
            "total_revenue_at_risk": round(sum(i["projected_revenue_loss_per_day"] for i in inventory if i["status"] != "healthy"), 2),
        },
    }


def build_draft_queue(inventory: list[dict]) -> list[dict]:
    """
    Group reorder-needed ingredients by their cheapest vendor and build a draft
    WhatsApp message per vendor. Only critical + warning ingredients are queued.
    """
    needs_reorder = [i for i in inventory if i["status"] in ("critical", "warning") and i["cheapest_vendor"]]
    grouped: dict[str, dict] = {}
    for item in needs_reorder:
        cv = item["cheapest_vendor"]
        vid = cv["vendor_id"]
        bucket = grouped.setdefault(vid, {
            "vendor_id": vid,
            "vendor_name": cv["vendor_name"],
            "whatsapp": cv["whatsapp"],
            "lines": [],
            "total_cost": 0.0,
            "total_savings": 0.0,
            "max_lead_time_hours": 0,
            "highest_priority": "warning",
        })
        line = f"- {cv['total_units']}{cv['unit']} {cv['ingredient']} (Pack of {cv['pack_size']})"
        bucket["lines"].append({
            "line": line,
            "ingredient": item["ingredient"],
            "status": item["status"],
            "total_units": cv["total_units"],
            "unit": cv["unit"],
            "pack_size": cv["pack_size"],
            "packs_needed": cv["packs_needed"],
            "total_cost": cv["total_cost"],
            "savings_vs_next": item["savings_vs_next_vendor"],
        })
        bucket["total_cost"] += cv["total_cost"]
        bucket["total_savings"] += item["savings_vs_next_vendor"]
        bucket["max_lead_time_hours"] = max(bucket["max_lead_time_hours"], cv["lead_time_hours"])
        if item["status"] == "critical":
            bucket["highest_priority"] = "critical"

    drafts = []
    for vid, b in grouped.items():
        lines_text = "\n".join(ln["line"] for ln in b["lines"])
        message = (
            f"Hi {b['vendor_name']}, this is an automated order from {RESTAURANT_NAME}. "
            f"Please fulfill the following items for tomorrow morning's delivery:\n"
            f"{lines_text}\n"
            f"Please reply to confirm receipt and share the invoice total. Thanks!"
        )
        drafts.append({
            "draft_id": f"draft-{vid}",
            "vendor_id": b["vendor_id"],
            "vendor_name": b["vendor_name"],
            "whatsapp": b["whatsapp"],
            "lines": b["lines"],
            "total_cost": round(b["total_cost"], 2),
            "total_savings": round(b["total_savings"], 2),
            "max_lead_time_hours": b["max_lead_time_hours"],
            "highest_priority": b["highest_priority"],
            "message": message,
        })
    # Critical first.
    drafts.sort(key=lambda d: (0 if d["highest_priority"] == "critical" else 1, -d["total_savings"]))
    return drafts


def make_dispatch_record(draft: dict, mode: str = "copilot") -> dict:
    """Build an activity-ledger record after a (simulated) WhatsApp dispatch."""
    items_summary = ", ".join(f"{ln['total_units']}{ln['unit']} {ln['ingredient']}" for ln in draft["lines"])
    return {
        "id": str(uuid.uuid4()),
        "vendor_id": draft["vendor_id"],
        "vendor_name": draft["vendor_name"],
        "whatsapp": draft["whatsapp"],
        "mode": mode,  # "copilot" | "autonomous"
        "items_summary": items_summary,
        "lines": draft["lines"],
        "total_cost": draft["total_cost"],
        "savings": draft["total_savings"],
        "message": draft["message"],
        "status": "dispatched",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# =============================================================
# NEGOTIATION BASELINES — 30-day historical avg unit prices
# =============================================================
# Drift = (current_unit_price - baseline_unit_price) / baseline_unit_price
# Negotiation Assistant flags any (vendor, ingredient) drifting >NEGOTIATION_DRIFT_THRESHOLD up.
# Below we hand-pick 6 baselines so the demo shows meaningful candidates.
# All other vendor/ingredient combinations default to current price (no drift).
NEGOTIATION_DRIFT_THRESHOLD = 0.07  # 7%

# Keyed by (vendor_id, ingredient_display_name) — same display name as in catalog["ingredient"]
NEGOTIATION_BASELINES: dict[tuple[str, str], float] = {
    ("patel-dairy", "Fresh Cream"): 320.0,        # current 355  →  +10.9%
    ("patel-dairy", "Butter"): 555.0,             # current 610/kg → +9.9%  (610 = 305/0.5)
    ("sunrise-poultry", "Chicken Leg Quarter"): 270.0,  # current 290  → +7.4%
    ("royal-spices", "Tandoori Spices"): 850.0,   # current 950  →  +11.8%
    ("krishna-mandi", "Tomatoes"): 30.0,          # current 34/kg → +13.3%
    ("janta-mandi", "Bell Peppers"): 78.0,        # current 85/kg → +9.0%
}


def find_negotiation_candidates(inventory: list[dict]) -> list[dict]:
    """
    Identify (vendor, ingredient) pairs whose chosen cheapest quote has drifted >7%
    above its 30-day baseline. Returns ranked list (largest drift first) with the
    savings opportunity if vendor agrees to baseline price.

    Multiple recipe ingredients can map to the same vendor catalog entry
    (e.g. "Butter" + "Butter Topping" both → Balaji Butter). We dedupe by
    (vendor_id, catalog ingredient) and keep the candidate with the largest
    packs_needed (cumulative savings opportunity).
    """
    by_key: dict[tuple[str, str], dict] = {}
    for entry in inventory:
        cv = entry.get("cheapest_vendor")
        if not cv:
            continue
        key = (cv["vendor_id"], cv["ingredient"])
        baseline = NEGOTIATION_BASELINES.get(key)
        if baseline is None:
            continue
        current_unit = cv["unit_price"]
        if baseline <= 0:
            continue
        drift = (current_unit - baseline) / baseline
        if drift <= NEGOTIATION_DRIFT_THRESHOLD:
            continue

        baseline_pack_price = round(baseline * cv["pack_units"], 2)
        baseline_total = round(cv["packs_needed"] * baseline_pack_price, 2)
        potential_savings = round(cv["total_cost"] - baseline_total, 2)

        cand = {
            "vendor_id": cv["vendor_id"],
            "vendor_name": cv["vendor_name"],
            "whatsapp": cv["whatsapp"],
            "ingredient": cv["ingredient"],
            "pack_size": cv["pack_size"],
            "pack_units": cv["pack_units"],
            "unit": cv["unit"],
            "current_unit_price": current_unit,
            "baseline_unit_price": baseline,
            "drift_percent": round(drift * 100, 1),
            "packs_needed": cv["packs_needed"],
            "current_total_cost": cv["total_cost"],
            "target_total_cost": baseline_total,
            "potential_savings": potential_savings,
            "ingredient_status": entry.get("status"),
        }
        # Keep the entry with the largest order size for this (vendor, ingredient).
        prev = by_key.get(key)
        if prev is None or cand["packs_needed"] > prev["packs_needed"]:
            by_key[key] = cand

    candidates = sorted(by_key.values(), key=lambda c: -c["drift_percent"])
    return candidates


def build_negotiation_fallback_message(candidate: dict, restaurant_name: str = RESTAURANT_NAME) -> str:
    """Deterministic fallback when the LLM is unavailable."""
    return (
        f"Hi {candidate['vendor_name']} team, this is {restaurant_name}. "
        f"We really value our partnership and have been ordering {candidate['ingredient']} from you consistently. "
        f"Quick note — our records show your last 30-day average for {candidate['ingredient']} was "
        f"Rs.{int(candidate['baseline_unit_price'])}/{candidate['unit']}, but today's quote is "
        f"Rs.{int(candidate['current_unit_price'])}/{candidate['unit']} ({candidate['drift_percent']}% higher). "
        f"For our next pickup of {candidate['packs_needed']} {candidate['pack_size']}, could you honour the earlier rate? "
        f"Happy to confirm the order immediately if you can match it. Thanks!"
    )


def make_negotiation_record(candidate: dict, message: str, mode: str = "copilot") -> dict:
    """Build an activity-ledger record after a (simulated) negotiation dispatch."""
    return {
        "id": str(uuid.uuid4()),
        "kind": "negotiation",
        "vendor_id": candidate["vendor_id"],
        "vendor_name": candidate["vendor_name"],
        "whatsapp": candidate["whatsapp"],
        "mode": mode,
        "ingredient": candidate["ingredient"],
        "drift_percent": candidate["drift_percent"],
        "current_unit_price": candidate["current_unit_price"],
        "baseline_unit_price": candidate["baseline_unit_price"],
        "potential_savings": candidate["potential_savings"],
        "message": message,
        "status": "dispatched",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
