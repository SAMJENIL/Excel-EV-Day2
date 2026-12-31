"""Authenticated dealer operations. The browser never supplies a dealer identity."""
import frappe
from frappe.utils import getdate, today
from excelev.ev_rules import MODELS, PARTS, expiry, sale_error

REG = "EV Retail Registration"
SERVICE = "EV Component Replacement"


def access():
    user = frappe.session.user
    key = frappe.db.get_value("EV Dealer Access", {"dealer_user": user, "enabled": 1}, "name")
    if user == "Guest" or not key:
        frappe.throw("No enabled dealer account for this user", frappe.PermissionError)
    return frappe.get_doc("EV Dealer Access", key)


def serials(row):
    if row.get("serial_and_batch_bundle"):
        return frappe.get_all("Serial and Batch Entry",
            filters={"parent": row.serial_and_batch_bundle}, pluck="serial_no")
    return (row.get("serial_no") or "").replace(",", " ").split()


def inventory(account):
    # Trace submitted deliveries and returns, including ERPNext v16 serial bundles.
    notes = frappe.get_all("Delivery Note", filters={"company":account.company, "docstatus":1},
        fields=["name","customer","posting_date","is_return"],
        order_by="posting_date asc, posting_time asc, creation asc")
    if not notes:
        return {}
    rows = frappe.get_all("Delivery Note Item", filters={"parent":["in",[d.name for d in notes]],
        "item_code":["in", MODELS]}, fields=["parent","item_code","serial_no","serial_and_batch_bundle"])
    bundles = [r.serial_and_batch_bundle for r in rows if r.serial_and_batch_bundle]
    entries = {}
    if bundles:
        for r in frappe.get_all("Serial and Batch Entry", filters={"parent":["in",bundles]},
                                fields=["parent","serial_no"]):
            entries.setdefault(r.parent, []).append(r.serial_no)
    by_note = {}
    for r in rows:
        numbers = entries.get(r.serial_and_batch_bundle, []) if r.serial_and_batch_bundle else serials(r)
        for vin in numbers:
            by_note.setdefault(r.parent, []).append((vin,r.item_code))
    current = {}
    for d in notes:
        for vin, model in by_note.get(d.name, []):
            if d.is_return or d.customer != account.dealer:
                current.pop(vin, None)
            elif vin:
                current[vin] = dict(vehicle_vin=vin, vehicle_model=model,
                                    delivery_note=d.name, delivered=d.posting_date)
    if not current:
        return {}
    valid = frappe.get_all("Serial No", filters={"name":["in",list(current)],"status":"Delivered"},
                           pluck="name")
    return {vin:current[vin] for vin in valid}


def mapping(vin, model, company):
    rows = frappe.get_all("EV VIN Mapping", filters={"vehicle_vin": vin, "vehicle_model": model},
        fields=["stock_entry"] + [p.lower()+"_serial_no" for p in PARTS])
    if len(rows) != 1:
        frappe.throw("A single manufacturing VIN mapping is required")
    row = rows[0]
    if not frappe.db.exists("Stock Entry", {"name": row.stock_entry, "company": company,
            "purpose": "Manufacture", "docstatus": 1}):
        frappe.throw("Manufacture entry must be submitted")
    return row


def validate_registration(doc):
    account = access()
    record = inventory(account).get(doc.vehicle_vin)
    if not record or record["delivery_note"] != doc.delivery_note:
        frappe.throw("Choose a VIN currently delivered to this dealer")
    model = record["vehicle_model"]
    if frappe.db.exists(REG, {"vehicle_vin": doc.vehicle_vin, "name": ["!=", doc.name or ""]}):
        frappe.throw("This VIN has already been registered")
    if not doc.sale_date or not (doc.buyer_name or "").strip() or not (doc.retail_invoice or "").strip():
        frappe.throw("Enter buyer, retail invoice and date")
    sale = getdate(doc.sale_date)
    error = sale_error(getdate(record["delivered"]), sale, getdate(today()))
    if error:
        frappe.throw(error)
    doc.dealer, doc.company = account.dealer, account.company
    doc.vehicle_model, doc.registered_by = model, frappe.session.user
    mapped = mapping(doc.vehicle_vin, model, account.company)
    for part in PARTS:
        key = part.lower()
        serial = mapped.get(key + "_serial_no")
        if not serial:
            frappe.throw("Incomplete component mapping")
        doc.set(key + "_serial", serial)
        doc.set(key + "_expiry", expiry(sale, account.get(key + "_months")))


@frappe.whitelist()
def dashboard():
    a = access()
    regs = frappe.get_all(REG, filters={"dealer": a.dealer, "company": a.company, "docstatus": 1},
        fields=["name", "vehicle_vin", "vehicle_model", "sale_date", "buyer_name",
                "retail_invoice", "delivery_note"] +
                [p.lower()+"_"+s for p in PARTS for s in ("serial", "expiry")],
        order_by="creation desc")
    attach_service_history(regs)
    sold = {r.vehicle_vin for r in regs}
    pending = [r for vin,r in inventory(a).items() if vin not in sold]
    return dict(dealer=a.dealer, company=a.company, today=today(), pending=pending,
                registered=regs, months={p:a.get(p.lower()+"_months") for p in PARTS})


@frappe.whitelist(methods=["POST"])
def register(vehicle_vin, delivery_note, buyer_name, retail_invoice, sale_date):
    access()
    doc = frappe.get_doc(dict(doctype=REG, vehicle_vin=vehicle_vin, delivery_note=delivery_note,
        buyer_name=buyer_name.strip(), retail_invoice=retail_invoice.strip(), sale_date=sale_date))
    # Website users get this limited operation only. validate() verifies account and serial.
    doc.flags.ignore_permissions = True
    doc.submit()
    return doc.name


def attach_service_history(regs):
    """Only inspect the submitted registrations selected for this user's dealer."""
    if not regs:
        return
    scoped = {r.name: r for r in regs}
    for r in regs:
        r["installed"] = {part: r.get(part.lower() + "_serial") for part in PARTS}
        r["changes"] = []
    rows = frappe.get_all(SERVICE,
        filters={"registration": ["in", list(scoped)], "docstatus": 1},
        fields=["registration", "vehicle_vin", "component", "old_serial", "new_serial", "service_date"],
        order_by="sequence asc, creation asc")
    for row in rows:
        reg = scoped[row.registration]
        if (not reg.installed or row.vehicle_vin != reg.vehicle_vin or row.component not in PARTS
                or reg.installed.get(row.component) != row.old_serial or not row.new_serial):
            reg["installed"] = None
            reg["changes"] = []
            continue
        reg.installed[row.component] = row.new_serial
        reg.changes.append(dict(part=row.component, previous=row.old_serial,
                                current=row.new_serial, day=row.service_date))
