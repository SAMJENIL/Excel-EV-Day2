"""Excel EV showroom. Only server-approved items, prices and demo vehicles."""
import re
from datetime import timedelta
from hashlib import sha256

import frappe
from frappe.utils import add_days, flt, getdate, now_datetime, today

COMPANY = "Excel EV Pvt Ltd"
LIST = "Standard Selling"
DEMO = {"EV-CITY": "EEV-CITY-DEMO-001", "EV-PRIME": "EEV-PRIME-DEMO-001"}
PAINT = {"EV-CITY": ("Pearl", "Lagoon", "Ember"), "EV-PRIME": ("Graphite", "Ocean", "Garnet")}
EXTRAS = {"EV-BOX": "Top box + rack", "EV-REST": "Pillion backrest",
          "EV-SEAT": "Cognac seat cover", "EV-MAT": "Ribbed floor mat"}


def valid_price(row, uom, day):
    return (row.uom == uom and not row.customer and not row.batch_no
            and flt(row.packing_unit) <= 1 and row.price_list_rate > 0
            and (not row.valid_from or getdate(row.valid_from) <= day)
            and (not row.valid_upto or getdate(row.valid_upto) >= day))


def prices():
    if not frappe.db.exists("Price List", {"name": LIST, "enabled": 1, "selling": 1, "currency": "INR"}):
        frappe.throw("Enable Standard Selling in INR")
    items = frappe.get_all("Item", filters={"disabled": 0, "is_sales_item": 1,
        "item_code": ["in", list(DEMO) + list(EXTRAS)]}, fields=["item_code","stock_uom","item_name","item_group"])
    units = {i.item_code: i.stock_uom for i in items if i.item_code in DEMO or (i.item_group == "Vehicle Accessories" and i.item_name == EXTRAS.get(i.item_code))}
    if not units:
        return {}
    rows = frappe.get_all("Item Price", filters={"item_code": ["in", list(units)],
        "price_list": LIST, "currency": "INR"}, fields=["item_code","price_list_rate",
        "customer","batch_no","uom","packing_unit","valid_from","valid_upto"],
        order_by="valid_from desc, creation desc")
    day, rates = getdate(today()), {}
    for row in rows:
        if valid_price(row, units[row.item_code], day):
            rates.setdefault(row.item_code, flt(row.price_list_rate, 2))
    return rates


@frappe.whitelist(allow_guest=True)
def catalogue():
    return dict(rates=prices(), today=today(), extras=EXTRAS)


def seed_accessories():
    """Optional demo setup only. Never change existing Item Prices or Item settings."""
    frappe.only_for("System Manager")
    prices()
    result = {}
    for code, price in (("EV-BOX", 4990), ("EV-REST", 1490), ("EV-SEAT", 1190), ("EV-MAT", 690)):
        if not frappe.db.exists("Item", code):
            frappe.get_doc(dict(doctype="Item", item_code=code, item_name=EXTRAS[code],
                item_group="Vehicle Accessories", stock_uom="Nos", is_stock_item=1,
                is_sales_item=1, is_purchase_item=1)).insert()
        item = frappe.get_doc("Item", code)
        if item.item_group != "Vehicle Accessories" or item.item_name != EXTRAS[code]:
            result[code] = "Skipped. Check existing item code."
        elif item.disabled or not item.is_sales_item:
            result[code] = "Skipped. Enable selling manually if appropriate."
        elif frappe.db.exists("Item Price", {"item_code": code, "price_list": LIST}):
            result[code] = "Skipped existing rate"
        else:
            row = frappe.get_doc(dict(doctype="Item Price", item_code=code, uom=item.stock_uom,
                price_list=LIST, currency="INR", price_list_rate=price, valid_from=today()))
            row.insert()
            result[code] = row.name
    return result


def day_for_ride(date):
    if not isinstance(date, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        frappe.throw("Select a ride date")
    day = getdate(date)
    if not getdate(today()) <= day <= getdate(today()) + timedelta(days=30):
        frappe.throw("Select today or a date within 30 days")
    return day


def minutes(value):
    if isinstance(value, timedelta):
        return value.total_seconds() / 60
    h, m, *s = str(value).split(":")
    return int(h)*60 + int(m) + (float(s[0])/60 if s else 0)


def clock(value):
    return f"{value//60:02d}:{value%60:02d}"


def available(model, day):
    if not frappe.db.exists("Serial No", {"name": DEMO[model], "item_code": model,
            "warehouse": "Finished Goods - EEV", "status": "Active"}):
        return []
    rows = frappe.get_all("EV Test Ride", filters={"demo_vehicle": DEMO[model],
        "ride_date": day, "status": ["in", ["Pending", "Confirmed"]]}, fields=["from_time","to_time"])
    now = now_datetime()
    return [clock(t) for t in range(600, 1080, 30)
        if (day > now.date() or t > now.hour*60 + now.minute)
        and not any(minutes(r.from_time) < t+30 and minutes(r.to_time) > t for r in rows)]


@frappe.whitelist()
def slots(model, date):
    if not isinstance(model, str) or model not in DEMO:
        frappe.throw("Select a vehicle")
    return available(model, day_for_ride(date))


def selection(model, paint, extras, rates):
    if not isinstance(model, str) or model not in DEMO or paint not in PAINT[model]:
        frappe.throw("Check the model and colour")
    if not isinstance(extras, list) or len(extras) > len(EXTRAS) or any(
            not isinstance(x, str) or x not in EXTRAS for x in extras) or len(set(extras)) != len(extras):
        frappe.throw("Invalid accessories")
    codes = [model] + sorted(extras)
    if any(code not in rates for code in codes):
        frappe.throw("A selling price is missing. Refresh the page.")
    return codes, flt(sum(rates[code] for code in codes), 2)


def account_lead(email):
    if not email:
        frappe.throw("Add an email to your account")
    rows = frappe.get_all("Lead", filters={"email_id": email},
        fields=["name", "lead_name", "mobile_no", "company"], limit=2)
    if not rows:
        return None
    if len(rows) > 1 or rows[0].company not in (None, "", COMPANY):
        frappe.throw("Please ask sales to review your account before booking")
    return rows[0]


def contact_details(lead):
    if not lead:
        return {"full": "", "mobile": ""}
    full = (lead.lead_name or "").strip()
    mobile = re.sub(r"[\s()-]", "", lead.mobile_no or "")
    mobile = re.sub(r"^(?:\+?91|0)(?=[6-9][0-9]{9}$)", "", mobile)
    if (full and not re.fullmatch(r"[^<>\r\n]{2,80}", full)) or (
            mobile and not re.fullmatch(r"[6-9][0-9]{9}", mobile)):
        frappe.throw("Ask sales to correct your contact details before booking")
    return {"full": full, "mobile": mobile}


@frappe.whitelist(methods=["POST"])
def my_contact():
    user = frappe.session.user
    if user == "Guest":
        frappe.throw("Please sign in", frappe.PermissionError)
    email = frappe.db.get_value("User", user, "email")
    return contact_details(account_lead(email))


def make_lead(email, name, phone):
    lead = account_lead(email)
    if lead:
        saved = contact_details(lead)
        if (saved["full"] and saved["full"] != name) or (saved["mobile"] and saved["mobile"] != phone):
            frappe.throw("Contact details changed. Reopen the quotation or contact sales.")
        return lead.name
    doc = frappe.get_doc(dict(doctype="Lead", first_name=name, lead_name=name,
        email_id=email, mobile_no=phone, company=COMPANY,lead_owner="Administrator"
))
    doc.insert(ignore_permissions=True)
    return doc.name


def make_quote(lead, codes, paint, rates):
    items = []
    for code in codes:
        item = frappe.get_doc("Item", code)
        desc = item.item_name + " / Finish: " + paint if code in DEMO else EXTRAS[code]
        items.append(dict(item_code=code, qty=1, rate=rates[code], price_list_rate=rates[code],
                          uom=item.stock_uom, conversion_factor=1, description=desc))
    quote = frappe.get_doc(dict(doctype="Quotation", quotation_to="Lead", party_name=lead,
        transaction_date=today(), valid_till=add_days(today(), 14), company=COMPANY,
        currency="INR", conversion_rate=1, selling_price_list=LIST, price_list_currency="INR",
        plc_conversion_rate=1, ignore_pricing_rule=1, order_type="Sales", items=items))
    original_user = frappe.session.user
    original_session = frappe.local.session.copy()
    original_form = frappe.local.form_dict

    try:
        frappe.set_user("Administrator")
        quote.insert()
    finally:
        frappe.set_user(original_user)
        frappe.local.session.update(original_session)
        frappe.local.form_dict = original_form
    if any(flt(row.rate, 2) != rates[row.item_code] for row in quote.items):
        frappe.throw("Selling rates changed. Ask sales to review the price list.")
    return quote.name


@frappe.whitelist(methods=["POST"])
def request_quote(payload):
    data = frappe.parse_json(payload)
    user = frappe.session.user
    if user == "Guest" or not isinstance(data, dict):
        frappe.throw("Please sign in", frappe.PermissionError)
    token = data.get("token")
    if not isinstance(token, str) or not re.fullmatch("[a-f0-9]{32}", token):
        frappe.throw("Reload the configurator")
    key = sha256((user + "/" + token).encode()).hexdigest()
    email = frappe.db.get_value("User", user, "email", for_update=True)
    if not email:
        frappe.throw("Add an email to your account")
    prior = frappe.db.get_value("EV Configuration", {"request_key": key}, ["name","ride"], as_dict=True, for_update=True)
    if prior:
        return dict(reference=prior.name, booked=bool(prior.ride))
    if frappe.db.count("EV Configuration", {"requested_by": user,
            "creation": [">=", now_datetime() - timedelta(hours=1)]}) >= 10:
        frappe.throw("Request limit reached. Please try later.")
    name, phone = data.get("name"), data.get("phone")
    if not isinstance(name, str) or not re.fullmatch(r"[^<>\r\n]{2,80}", name.strip()):
        frappe.throw("Enter your full name")
    if not isinstance(phone, str) or not re.fullmatch(r"[6-9][0-9]{9}", phone):
        frappe.throw("Enter a 10-digit Indian mobile number")
    model, paint = data.get("model"), data.get("paint")
    rates = prices()
    codes, total = selection(model, paint, data.get("extras"), rates)
    if total != data.get("estimate"):
        frappe.throw("Prices changed. Reload before requesting a quote.")
    ride = None
    if data.get("ride"):
        day = day_for_ride(data.get("date"))
        start = data.get("time")
        if start not in available(model, day):
            frappe.throw("Slot unavailable. Select another time.")
    lead = make_lead(email, name.strip(), phone)
    quote = make_quote(lead, codes, paint, rates)
    if data.get("ride"):
        ride = frappe.get_doc(dict(doctype="EV Test Ride", lead=lead, vehicle_model=model,
            customer_name=name.strip(), mobile_number=phone, status="Pending", demo_vehicle=DEMO[model],
            ride_date=day, from_time=start+":00", to_time=clock(int(minutes(start))+30)+":00"))
        ride.insert(ignore_permissions=True)
    # All inserts share the Frappe POST transaction. Let errors roll everything back.
    record = frappe.get_doc(dict(doctype="EV Configuration", requested_by=user, buyer_name=name.strip(),
        mobile=phone, vehicle_model=model, paint=paint, extras=", ".join(codes[1:]),
        estimate=total, lead=lead, quotation=quote, ride=ride.name if ride else None, request_key=key))
    record.insert(ignore_permissions=True)
    return dict(reference=record.name, booked=bool(ride))
