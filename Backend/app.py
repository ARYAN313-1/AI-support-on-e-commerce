import os
import re
from flask import Flask, request, jsonify
from openai import OpenAI

app = Flask(__name__)
client = OpenAI()

try:
    from dotenv import load_dotenv

    load_dotenv()
except Exception:
    pass

CATALOG = [
    {
        "id": "P1001",
        "name": "Satin Wrap Dress",
        "category": "Women",
        "price": 1499,
        "tags": ["dress", "satin", "party", "evening"],
        "sizes": ["XS", "S", "M", "L", "XL"],
    },
    {
        "id": "P1002",
        "name": "Chunky Trainer",
        "category": "Footwear",
        "price": 2299,
        "tags": ["sneaker", "trainer", "streetwear", "sport"],
        "sizes": ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9"],
    },
    {
        "id": "P1003",
        "name": "Cotton Co-ord Set",
        "category": "Women",
        "price": 1899,
        "tags": ["coord", "cotton", "casual", "summer"],
        "sizes": ["S", "M", "L", "XL"],
    },
    {
        "id": "P1004",
        "name": "Chain Mini Bag",
        "category": "Accessories",
        "price": 1099,
        "tags": ["bag", "accessory", "party"],
        "sizes": ["One Size"],
    },
    {
        "id": "P1005",
        "name": "Jacquard Kurta Set",
        "category": "Ethnic",
        "price": 2699,
        "tags": ["kurta", "ethnic", "festive"],
        "sizes": ["S", "M", "L", "XL", "XXL"],
    },
    {
        "id": "P1006",
        "name": "Silk Blend Shirt",
        "category": "Men",
        "price": 1299,
        "tags": ["shirt", "silk", "formal"],
        "sizes": ["S", "M", "L", "XL"],
    },
]

ORDERS = {
    "ORD-1024": {"status": "Shipped", "eta": "2-3 days", "items": ["P1001"]},
    "ORD-1025": {"status": "Processing", "eta": "3-5 days", "items": ["P1003", "P1004"]},
    "ORD-1026": {"status": "Delivered", "eta": "Delivered", "items": ["P1002"]},
}

RETURN_POLICY = (
    "Returns are accepted within 7 days of delivery. "
    "Items must be unused with tags attached. Refunds are processed within 3-5 business days."
)

SIZE_GUIDE = {
    "women": "Women sizing: XS(32-34), S(34-36), M(36-38), L(38-40), XL(40-42).",
    "men": "Men sizing: S(36-38), M(38-40), L(40-42), XL(42-44).",
    "footwear": "Footwear: UK 5 (24cm), UK 6 (25cm), UK 7 (26cm), UK 8 (27cm), UK 9 (28cm).",
}


@app.after_request
def add_cors_headers(response):
    # Allow frontend served from a different origin during local dev
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    return response


@app.route("/chat", methods=["POST", "OPTIONS"])
def chat():
    if request.method == "OPTIONS":
        return ("", 204)

    data = request.get_json(silent=True) or {}
    user_message = (data.get("message") or "").strip()
    session_id = (data.get("session_id") or "guest_session").strip()
    if not user_message:
        return jsonify({"reply": "Please type a message so I can help."})

    order_id = extract_order_id(user_message)
    matched_products = find_products(user_message)

    if not os.environ.get("OPENAI_API_KEY"):
        reply = rule_based_reply(user_message, order_id, matched_products)
        return jsonify({"reply": reply})

    model = os.environ.get("OPENAI_MODEL", "gpt-5-mini")
    system_prompt = (
        "You are VISTA's AI Support Service. You handle order tracking, returns, "
        "size guidance, and catalog-aware recommendations. Be concise and friendly. "
        "If the user asks to track an order, request an order ID if missing. "
        "If they ask for returns, mention the return policy."
    )
    catalog_context = format_catalog(matched_products)
    order_context = format_order_context(order_id)
    size_context = format_size_context(user_message)

    assistant_context = (
        f"Return policy: {RETURN_POLICY}\n"
        f"{size_context}\n"
        f"{order_context}\n"
        f"{catalog_context}"
    )

    try:
        result = client.responses.create(
            model=model,
            instructions=system_prompt,
            input=f"{assistant_context}\nUser: {user_message}",
            safety_identifier=session_id,
        )
        reply = (result.output_text or "").strip()
        if not reply:
            reply = "I can help with orders, returns, sizes, and recommendations. What are you shopping for?"
    except Exception:
        reply = "Sorry, I'm having trouble connecting to the AI right now."

    return jsonify({"reply": reply})


def extract_order_id(text):
    match = re.search(r"(ORD-\d{4})", text.upper())
    return match.group(1) if match else ""


def find_products(text):
    tokens = set(re.findall(r"[a-zA-Z]+", text.lower()))
    matches = []
    for product in CATALOG:
        tags = set(product["tags"])
        name_tokens = set(product["name"].lower().split())
        if tokens & tags or tokens & name_tokens:
            matches.append(product)
    return matches


def format_catalog(products):
    if not products:
        return "Catalog matches: None found."
    lines = ["Catalog matches:"]
    for product in products[:3]:
        lines.append(
            f"- {product['name']} ({product['category']}), ₹{product['price']}, sizes: {', '.join(product['sizes'])}"
        )
    return "\n".join(lines)


def format_order_context(order_id):
    if not order_id:
        return "Order status: No order ID provided."
    order = ORDERS.get(order_id)
    if not order:
        return f"Order status: {order_id} not found."
    return f"Order status: {order_id} is {order['status']} (ETA: {order['eta']})."


def format_size_context(text):
    text_lower = text.lower()
    if "size" not in text_lower and "fit" not in text_lower:
        return "Size guide: Only include if asked."
    if "men" in text_lower:
        return SIZE_GUIDE["men"]
    if "women" in text_lower or "dress" in text_lower or "kurta" in text_lower:
        return SIZE_GUIDE["women"]
    if "shoe" in text_lower or "sneaker" in text_lower or "footwear" in text_lower:
        return SIZE_GUIDE["footwear"]
    return "Size guide: Ask whether they want women, men, or footwear sizing."


def rule_based_reply(user_message, order_id, matched_products):
    text = user_message.lower()
    if "order" in text or "track" in text or order_id:
        if not order_id:
            return "Please share your order ID (e.g., ORD-1024) so I can track it."
        order = ORDERS.get(order_id)
        if not order:
            return f"I couldn't find {order_id}. Please double-check the ID."
        return f"{order_id} is {order['status']} with ETA {order['eta']}."

    if "return" in text or "refund" in text:
        return RETURN_POLICY

    if "size" in text or "fit" in text:
        return format_size_context(text)

    if "recommend" in text or "suggest" in text or "recommendation" in text:
        if matched_products:
            product = matched_products[0]
            return (
                f"Try {product['name']} in {product['category']} for ₹{product['price']}. "
                f"Available sizes: {', '.join(product['sizes'])}."
            )
        return "Tell me the style or category (women, men, footwear, ethnic) and your budget, and I'll recommend."

    if matched_products:
        product = matched_products[0]
        return (
            f"Try {product['name']} in {product['category']} for ₹{product['price']}. "
            f"Available sizes: {', '.join(product['sizes'])}."
        )

    return "I can help with order tracking, returns, size guides, and recommendations. What do you need?"


if __name__ == "__main__":
    app.run(debug=True)
