import frappe
from frappe.model.document import Document
from frappe.utils import getdate, today
from excelev.ev_dealer import REG, SERVICE, serials
from excelev.ev_rules import PARTS, service_error


def history(name, lock=False):
    if lock:
        frappe.db.get_value(REG, name, "name", for_update=True)
    reg = frappe.get_doc(REG, name)
    reg.check_permission("read")
    if reg.docstatus != 1:
        frappe.throw("Select a submitted registration")
    installed = {p:reg.get(p.lower()+"_serial") for p in PARTS}
    events = frappe.get_all(SERVICE, filters={"registration":name, "docstatus":1},
        fields=["name","component","old_serial","new_serial","service_date","sequence"],
        order_by="sequence asc")
    for event in events:
        installed[event.component] = event.new_serial
    return reg, installed, events


@frappe.whitelist()
def details(registration):
    frappe.has_permission(SERVICE, "read", throw=True)
    reg, installed, events = history(registration)
    return dict(vin=reg.vehicle_vin, model=reg.vehicle_model, installed=installed, events=events,
                expiry={p:reg.get(p.lower()+"_expiry") for p in PARTS})


def check_transfer(name, purpose, serial, item, reg, day):
    entry = frappe.get_doc("Stock Entry", name)
    entry.check_permission("read")
    if entry.docstatus != 1 or entry.company != reg.company or entry.purpose != purpose:
        frappe.throw(f"Select a submitted {purpose} for {reg.company}")
    if getdate(entry.posting_date) != day:
        frappe.throw("Stock posting and service dates must match")
    if not any(r.item_code == item and serial in serials(r) for r in entry.items):
        frappe.throw(f"{serial} is missing from {purpose}")


class EVComponentReplacement(Document):
    def validate(self):
        if self.component not in PARTS or not self.registration or not self.service_date:
            frappe.throw("Select a registration, component and service date")
        reg, installed, events = history(self.registration, lock=True)
        self.vehicle_vin = reg.vehicle_vin
        self.sequence = len(events)+1
        self.technician = frappe.session.user
        self.coverage_until = reg.get(self.component.lower()+"_expiry")
        last = events[-1].service_date if events else reg.sale_date
        day = getdate(self.service_date)
        error = service_error(installed[self.component],self.old_serial,self.new_serial,
                              getdate(last),day,getdate(today()),getdate(self.coverage_until),self.service_type)
        if error:
            frappe.throw(error)
        item = reg.vehicle_model.replace("EV", PARTS[self.component])
        actual = frappe.db.get_value("Serial No", self.new_serial, ["item_code","warehouse"], as_dict=True, for_update=True)
        if not actual or actual.item_code != item or actual.warehouse:
            frappe.throw("Choose a compatible part already issued from stock")
        if frappe.db.exists("EV VIN Mapping", {self.component.lower()+"_serial_no": self.new_serial}):
            frappe.throw("Serial already used in manufacturing")
        if frappe.db.get_value(SERVICE, {"new_serial":self.new_serial,"docstatus":1},
                               "name", for_update=True):
            frappe.throw("Replacement serial already used")
        check_transfer(self.material_issue,"Material Issue",self.new_serial,item,reg,day)
        if self.return_receipt:
            check_transfer(self.return_receipt,"Material Receipt",self.old_serial,item,reg,day)
