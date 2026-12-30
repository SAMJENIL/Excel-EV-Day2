frappe.ui.form.on("Purchase Receipt Item", {
    received_qty: calculate_rejection,
    rejected_qty: calculate_rejection,
    qty: calculate_rejection
});
function calculate_rejection(frm, cdt, cdn) {
    if (frm.doc.is_return) return;
    let row = frappe.get_doc(cdt, cdn);
    let received = flt(row.received_qty);
    let rejected = flt(row.rejected_qty);
    let digits = precision("received_qty", row);
    if (flt(received, digits) !== flt(flt(row.qty) + rejected, digits)) 
        return;
    let percentage = received > 0 ? rejected / received * 100 : 0;
    let previous = flt(row.custom_rejection_percentage);

    frappe.model.set_value(cdt, cdn, "custom_rejection_percentage", percentage);
    if (percentage > 5 && percentage !== previous) {
        frappe.show_alert({
            message: "High rejection for " + row.item_code + ": " + percentage.toFixed(2) + "%",
            indicator: "red"
        }, 5);
    }
}