# Excel EV

A custom app developed using ERPNext for Excel EV Pvt Ltd.

## Customizations

### CUST-01 - Purchase Rejection

Calculates the rejection percentage, displays a warning when rejection
exceeds 5% and validates the rejection reason.

**Concepts Used**
- Child Table Events
- frappe.model.set_value()
- frappe.show_alert()
- Document Event (validate)
- frappe.throw()

### CUST-02 - VIN Mapping

Maps battery, motor and controller serial numbers to a unique vehicle
VIN for component traceability and prevents duplicate mapping.

**Concepts Used**
- Custom DocType and Controller
- frm.add_custom_button()
- frm.set_query()
- frappe.new_doc() and frappe.set_route()
- frappe.db.exists() and frappe.get_all()
- Document Events (validate, before_submit, on_trash)
- Common Utility Functions

### CUST-03 - Test Ride Management

Manages customer test ride bookings, checks vehicle availability
and prevents overlapping bookings.

**Concepts Used**
- Custom DocType and Controller
- Fetch From
- frm.set_query()
- frm.add_custom_button()
- frm.call() and @frappe.whitelist()
- frappe.db.get_value()
- get_doc_before_save()
- Date and Time Validation

## Technologies Used

- Frappe Framework
- ERPNext
- Python
- JavaScript
- MariaDB

## Other Concepts Used

- Hooks (doctype_js, doc_events)
- Fixtures
- Custom Fields
- Client-side and Server-side Validations 


## Day 2 - AI Assisted Customizations

### CUST-04 - Dealer Portal
- Dealer-specific vehicle access, retail registration and component warranty calculation.

### CUST-05 - Component Replacement
- Tracks battery, motor and controller replacements while preserving original VIN mapping and warranty expiry.

### CUST-06 - EV Studio
- 3D scooter configuration, colour and accessory selection, price calculation, automatic Lead and Quotation creation and test ride booking.

### Report
- EV VIN Lifecycle - Tracks vehicle manufacturing, delivery, warranty and replacement history.

## Additional Frappe Concepts Used

- Whitelisted Methods
- Document API and Database API
- Website User and Role Permissions
- Custom Web Pages
- Script Report
- Document Controller Methods
- Client-Server Communication