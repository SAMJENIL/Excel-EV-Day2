frappe.ui.form.on("Stock Entry", {
    refresh(frm) {
        let doc = frm.doc;
        if (frm.is_new() || doc.purpose !== "Manufacture")
            return;
        let vehicle = doc.items.find(row =>
            row.is_finished_item && ["EV-CITY", "EV-PRIME"].includes(row.item_code));
        if (!vehicle)
            return;
        if (doc.docstatus === 0) {
            frm.add_custom_button("Map VIN", function () {
                if (frm.is_dirty()) 
                    return frappe.msgprint("Save the Stock Entry first");
                frappe.new_doc("EV VIN Mapping", {
                    stock_entry: doc.name,
                    work_order: doc.work_order,
                    vehicle_model: vehicle.item_code
                });
            });
        }
        frm.add_custom_button("View VIN Mapping", function () {
            frappe.set_route("List", "EV VIN Mapping", {stock_entry: doc.name});
        });
    }
});