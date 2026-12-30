import frappe
MODELS = ["EV-CITY", "EV-PRIME"]
COMPONENTS = {"BAT": "battery_serial_no",
              "MOT": "motor_serial_no",
              "CON": "controller_serial_no"}

def get_serials(row):
    if row.serial_and_batch_bundle:
        return frappe.get_all("Serial and Batch Entry",
                              filters={"parent": row.serial_and_batch_bundle},
                              pluck="serial_no")          
    return(row.serial_no or "").replace(",", " ").split()