/* Infrastructure summary + IT Scope panel */
function sumField(list, key){ return list.reduce((s,r)=>s+(r[key]||0),0); }
let infraMode = "all";
const INFRA_CARD_DEFS = [
  {label:"Total Projects", key:null, unit:"", hero:true, icon:"projects", color:"#D7A85B"},
  {label:"Total FOCs", key:"focs", unit:"cables", icon:"focs", color:"#38BDF8"},
  {label:"Total FOC Length", key:"focLength", unit:"km", icon:"foclength", color:"#57C4E5"},
  {label:"Total Buildings", key:"buildings", unit:"", icon:"buildings", color:"#7F9CB0"},
  {label:"Total DWDM", key:"dwdm", unit:"units", icon:"dwdm", color:"#9B7FD4"},
  {label:"Total PE Routers", key:"peRouters", unit:"units", icon:"router", color:"#2F6FD1"},
  {label:"Total Switches", key:"switches", unit:"units", icon:"switch", color:"#7B5FC7"},
  {label:"Total Wi-Fi APs", key:"wifiAPs", unit:"units", icon:"wifi", color:"#2E9E4F"},
  {label:"Total Users", key:"users", unit:"", icon:"users", color:"#3FA9A2"},
  {label:"Total Rectifiers", key:"rectifiers", unit:"units", icon:"rectifier", color:"#D98A2B"},
  {label:"Total Generators", key:"generators", unit:"units", icon:"generator", color:"#4C9A4C"},
  {label:"Total UPSs", key:"upss", unit:"units", icon:"ups", color:"#2F7FD1"},
  {label:"Total Radio Repeaters", key:"radioRepeaters", unit:"units", icon:"repeater", color:"#D14C4C"},
  {label:"Total Radio Shelters", key:"radioShelters", unit:"units", icon:"shelter", color:"#3FA9A2"},
  {label:"Total Radio Towers", key:"radioTowers", unit:"units", icon:"tower", color:"#D7A85B"},
  {label:"Total IP Phones", key:"ipPhones", unit:"units", icon:"ipphone", color:"#5B8DEF"},
  {label:"Total Analog Phones", key:"analogPhones", unit:"units", icon:"analogphone", color:"#9B7FD4"},
  {label:"Total Radio Base Stations", key:"radioBaseStations", unit:"units", icon:"basestation", color:"#E0607E"}
];
function renderInfraPage(filteredData){
  document.getElementById("infraModeLabel").textContent = infraMode==="all"
    ? "Showing totals for all projects"
    : `Showing totals for ${filteredData.length} filtered project${filteredData.length===1?"":"s"}`;
  const dataset = infraMode==="all" ? RAW : filteredData;

  document.getElementById("infraGrid").innerHTML = INFRA_CARD_DEFS.map(c=>{
    const value = c.key ? sumField(dataset, c.key) : dataset.length;
    return `
    <div class="infra-card ${c.hero?'hero':''}">
      <div class="infra-card-top">
        <div class="infra-card-icon" style="color:${c.color};border-color:${c.color}55;background:${c.color}14">${ICONS[c.icon]||""}</div>
        <div class="i-label">${c.label}</div>
      </div>
      <div class="i-value">${fmtNum(value)}${c.unit?`<span class="unit">${c.unit}</span>`:""}</div>
    </div>`;
  }).join("");

  const rows = [...dataset].sort((a,b)=>a.bi.localeCompare(b.bi));
  const tbody = document.getElementById("infraTableBody");
  tbody.innerHTML = rows.length===0 ? `<tr class="empty-row"><td colspan="20">No projects match the current filters.</td></tr>` :
    rows.map(r=>`
      <tr>
        <td class="mono">${r.bi}</td>
        <td class="truncate-cell" title="${esc(r.name)}">${r.name}</td>
        <td>${r.routeLabel}</td>
        <td class="num-cell">${fmtNum(r.focs)}</td>
        <td class="num-cell">${fmtNum(r.focLength)}</td>
        <td class="num-cell">${fmtNum(r.buildings)}</td>
        <td class="num-cell">${fmtNum(r.dwdm)}</td>
        <td class="num-cell">${fmtNum(r.peRouters)}</td>
        <td class="num-cell">${fmtNum(r.switches)}</td>
        <td class="num-cell">${fmtNum(r.wifiAPs)}</td>
        <td class="num-cell">${fmtNum(r.users)}</td>
        <td class="num-cell">${fmtNum(r.rectifiers)}</td>
        <td class="num-cell">${fmtNum(r.generators)}</td>
        <td class="num-cell">${fmtNum(r.upss)}</td>
        <td class="num-cell">${fmtNum(r.radioRepeaters)}</td>
        <td class="num-cell">${fmtNum(r.radioShelters)}</td>
        <td class="num-cell">${fmtNum(r.radioTowers)}</td>
        <td class="num-cell">${fmtNum(r.ipPhones)}</td>
        <td class="num-cell">${fmtNum(r.analogPhones)}</td>
        <td class="num-cell">${fmtNum(r.radioBaseStations)}</td>
      </tr>
    `).join("");
  document.getElementById("infraRowCountFoot").textContent = `Showing ${rows.length} project${rows.length===1?"":"s"}`;
}
function exportInfraToExcel(){
  const dataset = infraMode==="all" ? RAW : getFiltered();
  const totals = INFRA_CARD_DEFS.map(c=>({
    Metric: c.label,
    Value: c.key ? sumField(dataset, c.key) : dataset.length,
    Unit: c.unit || ""
  }));
  const inventory = [...dataset].sort((a,b)=>a.bi.localeCompare(b.bi)).map(r=>({
    "BI#": r.bi,
    "Project Name": r.name,
    "Location / Route": r.routeLabel,
    "FOCs": r.focs||0,
    "FOC Length (km)": r.focLength||0,
    "Buildings": r.buildings||0,
    "DWDM": r.dwdm||0,
    "PE Routers": r.peRouters||0,
    "Switches": r.switches||0,
    "Wi-Fi APs": r.wifiAPs||0,
    "Users": r.users||0,
    "Rectifiers": r.rectifiers||0,
    "Generators": r.generators||0,
    "UPSs": r.upss||0,
    "Radio Repeaters": r.radioRepeaters||0,
    "Radio Shelters": r.radioShelters||0,
    "Radio Towers": r.radioTowers||0,
    "IP Phones": r.ipPhones||0,
    "Analog Phones": r.analogPhones||0,
    "Radio Base Stations": r.radioBaseStations||0
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(totals), "Totals");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(inventory), "Inventory by Project");
  XLSX.writeFile(wb, `PCG_IT_Scope_Infrastructure_${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast("Infrastructure export downloaded.", "success");
}
document.getElementById("exportInfraBtn").addEventListener("click", exportInfraToExcel);
document.getElementById("infraModeAll").addEventListener("click",()=>{
  infraMode="all";
  document.getElementById("infraModeAll").classList.add("active");
  document.getElementById("infraModeFiltered").classList.remove("active");
  render();
});
document.getElementById("infraModeFiltered").addEventListener("click",()=>{
  infraMode="filtered";
  document.getElementById("infraModeFiltered").classList.add("active");
  document.getElementById("infraModeAll").classList.remove("active");
  render();
});

/* ---------------- IT Scope slide-over ---------------- */
let itScopeBi = null;
let itScopeShowZero = false;
let itScopeSearchVal = "";
let itScopeTypeVal = "";
let itScopeEditing = false;

function populateItScopeTypeFilter(){
  const sel = document.getElementById("itScopeTypeFilter");
  sel.innerHTML = `<option value="">All Equipment</option>` + EQUIPMENT_FIELDS.map(f=>`<option value="${f.key}">${f.label}</option>`).join("");
}
populateItScopeTypeFilter();

function openItScope(bi){
  itScopeBi = bi;
  itScopeShowZero = false;
  itScopeSearchVal = "";
  itScopeTypeVal = "";
  itScopeEditing = false;
  document.getElementById("itScopeSearch").value = "";
  document.getElementById("itScopeTypeFilter").value = "";
  document.getElementById("itScopeZeroToggle").checked = false;
  renderItScope();
  document.getElementById("itScopeOverlay").classList.add("show");
  document.getElementById("itScopePanel").classList.add("show");
}
function closeItScope(){
  document.getElementById("itScopeOverlay").classList.remove("show");
  document.getElementById("itScopePanel").classList.remove("show");
}
document.getElementById("itScopeClose").addEventListener("click", closeItScope);
document.getElementById("itScopeOverlay").addEventListener("click", closeItScope);

function setItScopeEditUI(editing){
  document.getElementById("itScopeEditBtn").style.display = editing ? "none" : "";
  document.getElementById("itScopeSaveBtn").style.display = editing ? "" : "none";
  document.getElementById("itScopeCancelEditBtn").style.display = editing ? "" : "none";
  document.getElementById("itScopeSearch").style.display = editing ? "none" : "";
  document.getElementById("itScopeTypeFilter").style.display = editing ? "none" : "";
  document.querySelector(".zero-toggle").style.display = editing ? "none" : "";
}

function renderItScope(){
  const rec = RAW.find(r=>r.bi===itScopeBi);
  if(!rec) return;
  const order = (window.__tableOrder && window.__tableOrder.length) ? window.__tableOrder : RAW.map(r=>r.bi);
  const idx = order.indexOf(rec.bi);

  document.getElementById("itScopeTitle").textContent = rec.name;
  document.getElementById("itScopeRoute").textContent = rec.isPipeline ? rec.routeLabel : "";
  document.getElementById("itScopeBi").textContent = "BI# " + rec.bi;
  document.getElementById("itScopeMeta").innerHTML = `
    <span>Engineer: ${rec.engineer}</span>
    <span>Stage: ${rec.stage}</span>
    <span>Status: ${normalizeProjectStatus(rec.projectStatus)}</span>
    <span>Area: ${rec.areaLabel}</span>
    <span>ERA: ${rec.era}</span>
    <span>ERC: ${rec.erc}</span>
    <span>Saving: ${fmtMoney(rec.saving)}</span>
    <span>Avoidance: ${fmtMoney(rec.avoidance)}</span>
  `;
  document.getElementById("itScopeSummary").innerHTML = SUMMARY_FIELDS.map(f=>`
    <div class="itscope-stat">
      <div class="itscope-stat-icon">${ICONS[f.icon]}</div>
      <div>
        <div class="itscope-stat-label">${f.label}</div>
        ${itScopeEditing
          ? `<input type="number" class="itscope-edit-field" data-key="${f.key}" value="${rec[f.key]||0}" style="width:90px;">`
          : `<div class="itscope-stat-value">${fmtNum(rec[f.key])}<span class="unit">${f.unit}</span></div>`}
      </div>
    </div>
  `).join("");

  let fields = EQUIPMENT_FIELDS.filter(f=> !itScopeTypeVal || f.key===itScopeTypeVal);
  if(itScopeSearchVal){
    const q = itScopeSearchVal.toLowerCase();
    fields = fields.filter(f=>f.label.toLowerCase().includes(q));
  }
  if(!itScopeShowZero && !itScopeEditing){
    fields = fields.filter(f=>(rec[f.key]||0) > 0);
  }
  const grid = document.getElementById("equipmentGrid");
  grid.innerHTML = fields.length===0 ? `<div class="equip-empty">No matching equipment for this project.</div>` :
    fields.map(f=>`
      <div class="equip-card">
        <div class="equip-icon" style="background:${f.color}1a;color:${f.color}">${ICONS[f.icon]}</div>
        <div>
          <div class="equip-label">${f.label}</div>
          ${itScopeEditing
            ? `<input type="number" class="itscope-edit-field" data-key="${f.key}" value="${rec[f.key]||0}" style="width:100px;">`
            : `<div class="equip-value">${fmtNum(rec[f.key])}<span class="unit">${f.unit}</span></div>`}
        </div>
      </div>
    `).join("");

  document.getElementById("itScopePrev").disabled = idx<=0 || itScopeEditing;
  document.getElementById("itScopeNext").disabled = idx===-1 || idx>=order.length-1 || itScopeEditing;
  setItScopeEditUI(itScopeEditing);
}
document.getElementById("itScopeSearch").addEventListener("input",(e)=>{ itScopeSearchVal = e.target.value; renderItScope(); });
document.getElementById("itScopeTypeFilter").addEventListener("change",(e)=>{ itScopeTypeVal = e.target.value; renderItScope(); });
document.getElementById("itScopeZeroToggle").addEventListener("change",(e)=>{ itScopeShowZero = e.target.checked; renderItScope(); });
document.getElementById("itScopePrint").addEventListener("click",()=>{ window.print(); });
document.getElementById("itScopeEditBtn").addEventListener("click",()=>{
  itScopeEditing = true;
  itScopeShowZero = true;
  itScopeSearchVal = "";
  itScopeTypeVal = "";
  document.getElementById("itScopeSearch").value = "";
  document.getElementById("itScopeTypeFilter").value = "";
  renderItScope();
});
document.getElementById("itScopeCancelEditBtn").addEventListener("click",()=>{
  itScopeEditing = false;
  renderItScope();
});
document.getElementById("itScopeSaveBtn").addEventListener("click",()=>{
  const rec = RAW.find(r=>r.bi===itScopeBi);
  if(!rec) return;
  document.querySelectorAll(".itscope-edit-field").forEach(input=>{
    const key = input.dataset.key;
    const val = parseImportNumber(input.value);
    rec[key] = val;
  });
  itScopeEditing = false;
  saveToStorage();
  renderItScope();
  render();
  renderFiberMap();
  showToast(`${rec.bi} IT Scope updated and saved.`, "success");
});
document.getElementById("itScopePrev").addEventListener("click",()=>{
  const order = window.__tableOrder || RAW.map(r=>r.bi);
  const idx = order.indexOf(itScopeBi);
  if(idx>0){ itScopeBi = order[idx-1]; renderItScope(); }
});
document.getElementById("itScopeNext").addEventListener("click",()=>{
  const order = window.__tableOrder || RAW.map(r=>r.bi);
  const idx = order.indexOf(itScopeBi);
  if(idx>=0 && idx<order.length-1){ itScopeBi = order[idx+1]; renderItScope(); }
});

/* ---------------- Fiber Map page ---------------- */
