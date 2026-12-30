frappe.ui.form.on("EV Test Ride", {
    setup(frm) {
        frm.set_query("vehicle_model", () => ({
            filters: {item_code: ["in", ["EV-CITY", "EV-PRIME"]]}
        }));
        frm.set_query("demo_vehicle", () => ({
            filters: {
                item_code: frm.doc.vehicle_model || "",
                warehouse: "Finished Goods - EEV",
                status: "Active"
            }
        }));
    },

    vehicle_model(frm) {
        frm.set_value("demo_vehicle", "");
    },

    refresh(frm) {
        let status = frm.doc.status;
        if (["Completed", "Cancelled"].includes(status)) return;
        frm.add_custom_button("Check Availability", function () {
            frm.call("check_availability").then(r => {
                frappe.msgprint(r.message ? "Vehicle available" : "Vehicle already booked");
            });
        });
        if (frm.is_new()) return;
        if (status === "Pending") add_button(frm, "Confirm Ride", "Confirmed");
        if (status === "Confirmed") add_button(frm, "Complete Ride", "Completed");
        add_button(frm, "Cancel Ride", "Cancelled");
    }
});

function add_button(frm, label, status) {
    frm.add_custom_button(label, async function () {
        await frm.set_value("status", status);
        await frm.save();
    });
}