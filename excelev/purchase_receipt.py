import frappe
from frappe.utils import flt

def validate_rejection(doc, method):
    if doc.is_return:
        return
    for row in doc.items:
        received = flt(row.received_qty)
        rejected = flt(row.rejected_qty)
        row.custom_rejection_percentage = rejected / received * 100 if received > 0 else 0
        if rejected > 0 and not (row.custom_rejection_reason or "").strip():
            frappe.throw(f"Enter rejection reason for {row.item_code}")