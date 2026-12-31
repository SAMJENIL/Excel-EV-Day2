frappe.ui.form.on("EV Component Replacement", {
    setup(frm) {
        frm.set_query("registration", () => ({filters: {docstatus: 1}}));
        for (const [field, purpose] of [["material_issue","Material Issue"],["return_receipt","Material Receipt"]]) {
            frm.set_query(field, () => ({filters: {purpose, docstatus: 1}}));
        }
        frm.set_query("new_serial", () => {
            const prefix = {Battery:"BAT", Motor:"MOT", Controller:"CON"}[frm.doc.component];
            return {filters: {item_code: prefix && frm.stateEV ? frm.stateEV.model.replace("EV",prefix) : ""}};
        });
    },
    refresh: loadEV,
    registration: loadEV,
    component: showPart
});

async function loadEV(frm) {
    const registration = frm.doc.registration;
    frm.stateEV = null;
    const box = frm.fields_dict.history.$wrapper;
    box.empty();
    if (!registration) return;
    const r = await frappe.call({
        method: "excelev.excelev.doctype.ev_component_replacement.ev_component_replacement.details",
        args: {registration}
    });
    if (frm.doc.registration !== registration || !r.message) return;
    const data = frm.stateEV = r.message;
    const esc = frappe.utils.escape_html;
    box.html('<h5>Installed components</h5>' +
        Object.entries(data.installed).map(([k,v]) => esc(k)+' · '+esc(v)).join(' &nbsp; | &nbsp; ') +
        '<hr><h5>Service history</h5>' + (data.events.map(e =>
            [e.service_date,e.component,e.old_serial+' → '+e.new_serial].map(x=>esc(x)).join(' · ')).join('<br>') || 'No replacements yet'));
    showPart(frm);
}

function showPart(frm) {
    if (frm.doc.docstatus || !frm.stateEV) return;
    const key = frm.doc.component;
    return frm.set_value({vehicle_vin:frm.stateEV.vin, old_serial:frm.stateEV.installed[key] || "",
                          coverage_until:frm.stateEV.expiry[key] || null});
}
