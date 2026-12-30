import frappe
from frappe.model.document import Document
from excelev.utils import MODELS, COMPONENTS

class EVVINMapping(Document):
    def validate(self):
        old = self.get_doc_before_save()
        if old and old.stock_entry != self.stock_entry:
            frappe.throw("Cannot change the linked Stock Entry")
        stock = frappe.get_doc("Stock Entry", self.stock_entry)
        stock.check_permission("write")

        if stock.purpose != "Manufacture" or stock.docstatus != 0:
            frappe.throw("Select a draft Manufacture Stock Entry")
        if self.vehicle_model not in MODELS:
            frappe.throw("Invalid vehicle model")
        for field in ["vehicle_vin"] + list(COMPONENTS.values()):
            value = self.get(field)
            if frappe.db.exists("EV VIN Mapping", {field: value, "name": ["!=", self.name]}):
                frappe.throw(f"{value} is already mapped")
        for prefix, field in COMPONENTS.items():
            item = self.vehicle_model.replace("EV", prefix)
            if not frappe.db.exists("Serial No", {
                "name": self.get(field),
                "item_code": item,
                "status": "Active",
                "warehouse": ["in", ["Stores - EEV", "Work In Progress - EEV"]]
            }):
                frappe.throw(f"Invalid component for {item}")
