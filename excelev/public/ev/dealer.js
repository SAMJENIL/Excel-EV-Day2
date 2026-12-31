(() => {
    const el = id => document.getElementById(id);
    const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const pair = (label,value) => `<div class="pair"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
    const bike = v => `<span class="bike ${v.vehicle_model==="EV-PRIME"?"prime":""}">
        <img alt="${esc(v.vehicle_model)} scooter" src="${el("modelsEV").src}"></span>`;
    function resetFilters() {
        el("findEV").value="";
        el("modelEV").value="";
    }
    let data, tab = "pending";
    async function api(method,args={}) {
        const r = await frappe.call({method:"excelev.ev_dealer."+method,args,type:"POST"});
        if (!r.message || r.exc) throw new Error("Request failed");
        return r.message;
    }
    function home() {
        el("panel").hidden=true;
        el("home").hidden=false;
        el("notice").textContent="";
        for (const t of ["pending","registered"]) {
            el(t).className = t===tab?"on":"";
            el(t).setAttribute("aria-pressed",String(t===tab));
        }
        renderFleet();
    }
    function renderFleet() {
        const query=el("findEV").value.trim().toLowerCase();
        const model=el("modelEV").value;
        const list=data[tab].filter(v=>
            (!model || v.vehicle_model===model) &&
            [v.vehicle_vin,v.buyer_name,v.retail_invoice,v.delivery_note,v.name]
                .some(value=>String(value || "").toLowerCase().includes(query))
        );
        const action=tab==="pending"?"Register sale":"View certificate";
        el("fleet").innerHTML=list.map((v,i)=>`<article class="vehicle">
            ${bike(v)}
            <div><small>${esc(v.vehicle_model)}</small><h2>${esc(v.vehicle_vin)}</h2>
            <span>${esc(v.buyer_name || "Dealer stock")}</span></div>
            <div>${pair("Delivery note",v.delivery_note)}${pair(v.sale_date?"Retail sale":"Delivered",v.sale_date||v.delivered)}</div>
            <button class="primary" data-idx="${i}">${action} →</button></article>`).join("") ||
            (query || model ? "No matches. Try another search or model." :
            tab==="pending"?"No vehicles awaiting sale.":"No retail registrations yet.");
        el("fleet").querySelectorAll("button").forEach(btn=>btn.onclick=()=>openCard(list[+btn.dataset.idx]));
    }
    async function load(name) {
        el("reload").disabled=true;
        try {
            const first=!data;
            data=await api("dashboard");
            if (first && !data.pending.length && data.registered.length) tab="registered";
            for (const id of ["findEV","modelEV","pending","registered"]) el(id).disabled=false;
            el("dealerName").textContent=data.dealer;
            const n=data.pending.length, m=data.registered.length;
            el("stats").innerHTML=[["Total vehicles",n+m],["Awaiting sale",n],["Registered",m]].map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join("");
            home();
            const created=data.registered.find(v=>v.name===name);
            if(created) openCard(created);
        } catch {
            if (!data) el("fleet").textContent="";
            el("notice").textContent="Could not refresh. Verify your login and EV Dealer Access, then refresh before retrying.";
        } finally {el("reload").disabled=false;}
    }
    function servicePanel(v) {
        if (!v.installed) return '<div class="serviceEV">Service history unavailable. Check the VIN Lifecycle report with the service team.</div>';
        const parts = Object.entries(v.installed).map(([part, serial]) => {
            const key = part.toLowerCase();
            const end = v[key + "_expiry"];
            const term = !end ? "Date unavailable" : end >= data.today ? "In term" : "Expired";
            const changed = serial !== v[key + "_serial"];
            return `<div><small>${esc(part)}</small><h2>${esc(serial)}</h2>
                <span>${changed ? "Replacement" : "Factory fitted"} · ${term}</span></div>`;
        }).join("");
        const events = (v.changes || []).map(e =>
            pair(e.day + " · " + e.part, e.previous + " → " + e.current)).join("");
        return `<div class="serviceEV"><small>Service history</small><h2>Installed now</h2>
            <div class="partsEV">${parts}</div>${events || "<p>No submitted replacements.</p>"}</div>`;
    }
    function openCard(v) {
        el("home").hidden=true;
        el("panel").hidden=false;
        el("panel").innerHTML='<button id="backEV">← Vehicles</button>';
        if (v.name) {
            el("panel").innerHTML+=servicePanel(v)+`<div class="paper">
                <div class="letter"><b><i>ϟ</i> ${esc(data.company)}</b><strong>${esc(v.name)}</strong></div>
                <div class="cert"><div><small>${esc(v.vehicle_model)} / ${esc(v.vehicle_vin)}</small>
                <h1>Warranty certificate</h1><p>Issued to <b>${esc(v.buyer_name)}</b></p></div>${bike(v)}</div>
                ${pair("Dealer",data.dealer)}${pair("Retail invoice",v.retail_invoice)}${pair("Retail sale",v.sale_date)}
                <h2>Original components</h2>
                <table><thead><tr><th>Component</th><th>Factory serial</th><th>Covered through</th></tr></thead>
                <tbody>${["Battery","Motor","Controller"].map(part=>{
                    const key=part.toLowerCase();
                    return `<tr><td>${part}</td><td>${esc(v[key+"_serial"])}</td><td>${esc(v[key+"_expiry"])}</td></tr>`;
                }).join("")}</tbody></table>
                <p>Service replacements retain the original expiry. This certificate shows the components fitted at the factory.</p>
                <button class="primary" id="printEV">Print / Save PDF</button></div>`;
            el("printEV").onclick=()=>window.print();
        } else {
            el("panel").innerHTML+=`<div class="intro"><h1>Register retail sale</h1></div><div class="columns">
            <article>${bike(v)}<h2>${esc(v.vehicle_vin)}</h2>${pair("Delivery Note",v.delivery_note)}
            ${Object.entries(data.months).map(([k,n])=>pair(k,n+" months")).join("")}</article>
            <form id="registerEV"><h2>Buyer details</h2>
            <label>Buyer name<input name="buyer_name" required maxlength="120"></label>
            <label>Retail invoice number<input name="retail_invoice" required maxlength="100"></label>
            <label>Retail sale date<input type="date" name="sale_date" required min="${esc(v.delivered)}" max="${esc(data.today)}" value="${esc(data.today)}"></label>
            <p>Check the invoice and sale date. This submits one registration for this VIN.</p>
            <button class="primary" type="submit">Activate warranty</button></form></div>`;
            el("registerEV").onsubmit=async e=>{
                e.preventDefault();
                const form=e.currentTarget;
                const submit=form.querySelector("button");
                submit.disabled=true;
                try {
                    const name=await api("register",{...Object.fromEntries(new FormData(form)),vehicle_vin:v.vehicle_vin,delivery_note:v.delivery_note});
                    tab="registered";
                    resetFilters();
                    await load(name);
                } catch {el("notice").textContent="Registration could not be confirmed. Check the message and refresh before retrying.";}
                finally {submit.disabled=false;}
            };
        }
        el("backEV").onclick=home;
    }
    function start() {
        for(const t of ["pending","registered"]) el(t).onclick=()=>{tab=t;resetFilters();home();};
        el("findEV").oninput=renderFleet;
        el("modelEV").onchange=renderFleet;
        el("reload").onclick=()=>load();
        load();
    }
    if(document.readyState==="complete") start(); else window.addEventListener("load",start);
})();
