import frappe
from frappe.model.document import Document
from frappe.utils import get_time, getdate, today
from excelev.utils import MODELS

class EVTestRide(Document):
    def validate(self):
        old = self.get_doc_before_save()
        previous = old.status if old else None
        allowed = {
            None: ["Pending"],
            "Pending": ["Confirmed", "Cancelled"],
            "Confirmed": ["Completed", "Cancelled"]
        }
        if (not old or self.status != previous) and self.status not in allowed.get(previous, []):
            frappe.throw("Invalid ride status change")
        if self.status == "Cancelled":
            return
        changed = not old or getdate(old.ride_date) != getdate(self.ride_date)
        if changed and getdate(self.ride_date) < getdate(today()):
            frappe.throw("Cannot book a past date")
        if not self.check_availability():
            frappe.throw("Vehicle already booked")

    @frappe.whitelist()
    def check_availability(self):
        if not all([self.demo_vehicle, self.ride_date, self.from_time, self.to_time]):
            frappe.throw("Enter vehicle, date and time")
        if get_time(self.from_time) >= get_time(self.to_time):
            frappe.throw("Invalid time range")
        fields = ["item_code", "warehouse", "status"]
        vehicle = frappe.db.get_value("Serial No", self.demo_vehicle, fields, as_dict=True, for_update=True)
        if not vehicle or self.vehicle_model not in MODELS or vehicle.item_code != self.vehicle_model:
            frappe.throw("Invalid vehicle")
        if vehicle.status != "Active" or vehicle.warehouse != "Finished Goods - EEV":
            frappe.throw("Vehicle unavailable")
        filters = {
            "demo_vehicle": self.demo_vehicle, "ride_date": self.ride_date,
            "status": ["in", ["Pending", "Confirmed"]], "name": ["!=", self.name or ""],
            "from_time": ["<", self.to_time], "to_time": [">", self.from_time]
        }
        return not frappe.db.get_value("EV Test Ride", filters, "name", for_update=True)