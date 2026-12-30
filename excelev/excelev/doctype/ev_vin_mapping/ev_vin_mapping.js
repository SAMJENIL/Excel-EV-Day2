frappe.ui.form.on("EV VIN Mapping", {
    setup(frm) {
        let components = {
            battery_serial_no: "BAT",
            motor_serial_no: "MOT",
            controller_serial_no: "CON"
        };
        for (let field in components) {
            frm.set_query(field, () => ({
                filters: {
                    item_code: (frm.doc.vehicle_model || "").replace("EV", components[field]),
                    status: "Active",
                    warehouse: ["in", ["Stores - EEV", "Work In Progress - EEV"]]
                }
            }));
        }
    }
});