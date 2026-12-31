from frappe.model.document import Document
from excelev.ev_dealer import validate_registration


class EVRetailRegistration(Document):
    def validate(self):
        validate_registration(self)
