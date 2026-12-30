import frappe
from excelev.utils import MODELS, COMPONENTS, get_serials

def validate_vin_mapping(doc, method):
    if doc.purpose != "Manufacture":
        return
    vehicles = [r for r in doc.items if r.is_finished_item and r.item_code in MODELS]
    if not vehicles:
        return
    model = vehicles[0].item_code
    qty = sum(r.qty for r in vehicles)
    
    if any(r.item_code != model for r in vehicles):
        frappe.throw("Only one vehicle model is allowed")
    fields = ["vehicle_vin", "vehicle_model", "work_order"] + list(COMPONENTS.values())
    mappings = frappe.get_all(
        "EV VIN Mapping",
        filters={"stock_entry": doc.name},
        fields=fields
        )
    if len(mappings) != qty:
        frappe.throw("Complete VIN mapping for all vehicles")

    for mapping in mappings:
        if mapping.vehicle_model != model:
            frappe.throw("Vehicle model mismatch")
        if (mapping.work_order or "") != (doc.work_order or ""):
            frappe.throw("Work Order mismatch")
    components = {"EV": "vehicle_vin", **COMPONENTS}
    
    for prefix, field in components.items():
        item = model.replace("EV", prefix)
        actual = []
        mapped = [m.get(field) for m in mappings]
        for row in doc.items:
            relevant = row.is_finished_item if prefix == "EV" else row.s_warehouse
            if row.item_code == item and relevant:
                actual.extend(get_serials(row))
        if not all(mapped) or len(set(mapped)) != len(mapped):
            frappe.throw(f"Missing or duplicate serial for {item}")
        if not all(actual) or sorted(actual) != sorted(mapped):
            frappe.throw(f"Serial number mismatch for {item}")