import frappe
from frappe.model.document import Document
from excelev.ev_rules import PARTS


class EVDealerAccess(Document):
    def validate(self):
        if self.dealer_user == "Guest":
            frappe.throw("Select a named user")
        for part in PARTS:
            if not 1 <= (self.get(part.lower()+"_months") or 0) <= 240:
                frappe.throw("Set every component term between 1 and 240 months")
