"""Read-only history. The manufacturing mapping stays unchanged."""
import frappe
from frappe.utils import getdate, today
from excelev.ev_rules import PARTS, MODELS
from excelev.ev_dealer import REG, SERVICE, serials

MAPPING = "EV VIN Mapping"


def read(doctype, name):
    doc = frappe.get_doc(doctype, name)
    doc.check_permission("read")
    return doc


def columns():
    fields = [
        ("Date", "event_date", "Date", 110),
        ("Event", "event", "Data", 165),
        ("Component", "component", "Data", 115),
        ("Previous serial", "previous", "Data", 145),
        ("Serial at event", "serial", "Data", 145),
        ("Covered through", "expiry", "Date", 140),
        ("Details", "details", "Data", 255),
        ("Source", "source", "Dynamic Link", 180),
        ("Stock entry", "stock_entry", "Link", 190),
        ("Source type", "source_type", "Data", 160),
    ]
    result = [dict(label=l, fieldname=k, fieldtype=t, width=w) for l,k,t,w in fields]
    result[7]["options"] = "source_type"
    result[8]["options"] = "Stock Entry"
    return result


def deliveries(vin, model, company):
    # Restrict the search to rows matching either a direct serial or a bundle.
    bundles = frappe.get_all("Serial and Batch Entry", filters={"serial_no":vin}, pluck="parent")
    match = {"serial_no":["like", "%" + vin + "%"]}
    if bundles:
        match["serial_and_batch_bundle"] = ["in", bundles]
    rows = frappe.get_all("Delivery Note Item", filters={"item_code":model}, or_filters=match,
                          fields=["parent","serial_no","serial_and_batch_bundle"])
    ids = {r.parent for r in rows if vin in serials(r)}
    if not ids:
        return []
    return frappe.get_list("Delivery Note", filters={"name":["in",list(ids)], "docstatus":1,
                           "company":company}, fields=["name","posting_date","is_return","customer"],
                           order_by="posting_date asc, posting_time asc, creation asc", limit_page_length=0)


def execute(filters=None):
    vin = (filters or {}).get("vehicle_vin")
    if not vin:
        return columns(), []
    if not isinstance(vin, str):
        frappe.throw("Select one vehicle VIN")
    vehicle = read("Serial No", vin)
    if vehicle.item_code not in MODELS:
        frappe.throw("Select an Excel EV scooter")
    names = frappe.get_all(MAPPING, filters={"vehicle_vin":vin}, pluck="name")
    if len(names) != 1:
        frappe.throw("Select a VIN with one manufacturing mapping")
    mapping = read(MAPPING, names[0])
    build = read("Stock Entry", mapping.stock_entry)
    if build.docstatus != 1 or build.purpose != "Manufacture" or mapping.vehicle_model != vehicle.item_code:
        frappe.throw("Check the manufacturing entry and mapped model")
    rows = []
    current = {}
    for part in PARTS:
        number = mapping.get(part.lower()+"_serial_no")
        current[part] = number
        rows.append(dict(event_date=build.posting_date, event="Factory installation",
                         component=part, serial=number, details=vehicle.item_code,
                         source_type=MAPPING, source=mapping.name, stock_entry=build.name))
    for dn in deliveries(vin, vehicle.item_code, build.company):
        rows.append(dict(event_date=dn.posting_date, event="Dealer return" if dn.is_return else "Delivery",
                         details=dn.customer, source_type="Delivery Note", source=dn.name))

    registration = frappe.db.get_value(REG, {"vehicle_vin":vin,"docstatus":1}, "name")
    notices = []
    if registration:
        reg = read(REG, registration)
        if reg.company != build.company:
            frappe.throw("Company mismatch in registration")
        for part in PARTS:
            key = part.lower()
            original = reg.get(key+"_serial")
            if current[part] != original:
                notices.append("Check the original " + part.lower() + " serial against the registration.")
            current[part] = original
            rows.append(dict(event_date=reg.sale_date, event="Warranty activation",
                             component=part, serial=original, expiry=reg.get(key+"_expiry"),
                             details=reg.buyer_name+" / "+reg.retail_invoice, source_type=REG, source=reg.name))
        events = frappe.get_all(SERVICE, filters={"registration":registration, "docstatus":1},
                                pluck="name", order_by="sequence asc, creation asc")
        for name in events:
            event = read(SERVICE, name)
            part = event.component
            if current.get(part) != event.old_serial:
                notices.append("Check the " + part.lower() + " replacement sequence.")
            current[part] = event.new_serial
            rows.append(dict(event_date=event.service_date, event="Replacement", component=part,
                             previous=event.old_serial, serial=event.new_serial, expiry=event.coverage_until,
                             details=event.service_type+" / "+event.reason, source_type=SERVICE,
                             source=name, stock_entry=event.material_issue))
    else:
        notices.append("No submitted retail registration. Showing manufacturing and delivery records.")
    rows.sort(key=lambda row: getdate(row["event_date"]))
    summary = []
    for part, serial in current.items():
        end = reg.get(part.lower()+"_expiry") if registration else None
        state = ("In term" if getdate(end) >= getdate(today()) else "Expired") if end else "No term"
        summary.append(dict(label="Current "+part.lower()+" · "+state, value=serial,
                            datatype="Data", indicator={"In term":"Green","Expired":"Red"}.get(state,"Blue")))
    return columns(), rows, " ".join(notices) or None, None, summary
