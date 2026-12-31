frappe.query_reports["EV VIN Lifecycle"] = {
    formatter(value, row, column, data, default_formatter) {
        const text = default_formatter(value, row, column, data);
        if (column.fieldname !== "event") return text;
        const colors = {
            "Factory installation": "#465874", "Delivery": "#1357ad",
            "Dealer return": "#ab3535", "Warranty activation": "#06705c",
            "Replacement": "#934b00"
        };
        const color = colors[value];
        return color ? `<span style="color:${color};font-weight:600">● ${text}</span>` : text;
    },
    filters: [{
        fieldname: "vehicle_vin",
        label: __("Vehicle VIN"),
        fieldtype: "Link",
        options: "Serial No",
        reqd: 1,
        get_query: () => ({filters: {item_code: ["in", ["EV-CITY", "EV-PRIME"]]}})
    }]
};
