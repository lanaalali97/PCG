/* Projects table + inline editing */
let editingBi = null;
function renderEditRow(r){
  const currentLocId = r.isPipeline ? "" : nameToId(r.location);
  const currentFromId = r.isPipeline ? nameToId(r.fromLocation) : "";
  const currentToId = r.isPipeline ? nameToId(r.toLocation) : "";
  const status = normalizeProjectStatus(r.projectStatus);
  return `
    <tr class="edit-row" data-bi="${esc(r.bi)}">
      <td class="mono">${r.bi}</td>
      <td><input type="text" class="table-input edit-name" value="${esc(r.name)}"></td>
      <td><input type="text" class="table-input edit-engineer" value="${esc(r.engineer)}"></td>
      <td><select class="table-input edit-stage">${STAGE_OPTIONS.map(s=>`<option value="${s}" ${s===r.stage?"selected":""}>${s}</option>`).join("")}</select></td>
      <td><select class="table-input edit-status">${STATUS_OPTIONS.map(s=>`<option value="${s}" ${s===status?"selected":""}>${s}</option>`).join("")}</select></td>
      <td><input type="text" class="table-input edit-era" value="${esc(r.era)}" placeholder="m/d/yyyy"></td>
      <td><input type="text" class="table-input edit-erc" value="${esc(r.erc)}" placeholder="m/d/yyyy"></td>
      <td style="min-width:230px;">
        <select class="table-input edit-location" style="margin-bottom:4px;">${locationOptionsHTML(currentLocId)}</select>
        <div style="display:flex;gap:4px;">
          <select class="table-input edit-from">${locationOptionsHTML(currentFromId)}</select>
          <select class="table-input edit-to">${locationOptionsHTML(currentToId)}</select>
        </div>
      </td>
      <td class="mono edit-area-preview">${esc(r.areaLabel)}</td>
      <td><input type="number" class="table-input edit-saving" value="${r.saving}"></td>
      <td><input type="number" class="table-input edit-avoidance" value="${r.avoidance}"></td>
      <td style="white-space:nowrap;">
        <button class="save-edit-btn" data-bi="${esc(r.bi)}">Save</button>
        <button class="cancel-edit-btn" data-bi="${esc(r.bi)}">Cancel</button>
      </td>
    </tr>
  `;
}
function wireEditRowAreaPreview(){
  const row = document.querySelector("tr.edit-row");
  if(!row) return;
  const locSel = row.querySelector(".edit-location");
  const fromSel = row.querySelector(".edit-from");
  const toSel = row.querySelector(".edit-to");
  const preview = row.querySelector(".edit-area-preview");
  function update(){
    const fromId = fromSel.value, toId = toSel.value, locId = locSel.value;
    if(fromId && toId) preview.textContent = getRouteArea(fromId, toId);
    else if(locId){ const l = LOC_BY_ID[locId]; preview.textContent = l ? l.area : ""; }
    else preview.textContent = "";
  }
  locSel.addEventListener("change", update);
  fromSel.addEventListener("change", update);
  toSel.addEventListener("change", update);
}

function renderTable(data){
  const rows = [...data].sort((a,b)=>{
    const k = sortState.key;
    let va=a[k], vb=b[k];
    if(typeof va==="string"){ va=va.toLowerCase(); vb=vb.toLowerCase(); }
    if(k==="era"||k==="erc"){ va=new Date(a[k]); vb=new Date(b[k]); }
    if(va<vb) return sortState.dir==="asc"?-1:1;
    if(va>vb) return sortState.dir==="asc"?1:-1;
    return 0;
  });
  window.__tableOrder = rows.map(r=>r.bi);
  const tbody = document.getElementById("tableBody");
  if(rows.length===0){
    tbody.innerHTML = `<tr class="empty-row"><td colspan="12">No projects match the current filters.</td></tr>`;
  } else {
    tbody.innerHTML = rows.map(r=>{
      if(r.bi===editingBi) return renderEditRow(r);
      const status = normalizeProjectStatus(r.projectStatus);
      return `
      <tr class="data-row" data-bi="${esc(r.bi)}">
        <td class="mono">${r.bi}</td>
        <td class="truncate-cell" title="${esc(r.name)}">${r.name}</td>
        <td>${r.engineer}</td>
        <td><span class="stage-pill" style="background:${STAGE_COLOR[r.stage]}22;color:${STAGE_COLOR[r.stage]}">${r.stage}</span></td>
        <td><span class="stage-pill" style="background:${STATUS_COLOR[status]}22;color:${STATUS_COLOR[status]}">${status}</span></td>
        <td class="mono">${r.era}</td>
        <td class="mono">${r.erc}</td>
        <td>${r.routeLabel}</td>
        <td>${r.areaLabel}</td>
        <td class="num-cell">${fmtFull(r.saving)}</td>
        <td class="num-cell">${fmtFull(r.avoidance)}</td>
        <td style="white-space:nowrap;">
          <button class="itscope-btn" data-bi="${esc(r.bi)}">IT Scope</button>
          <button class="edit-btn editor-only" data-bi="${esc(r.bi)}">Edit</button>
          <button class="cancel-edit-btn editor-only delete-project-btn" data-bi="${esc(r.bi)}">Delete</button>
          <span class="row-arrow">&rsaquo;</span>
        </td>
      </tr>
    `;
    }).join("");
  }
  document.getElementById("rowCountFoot").textContent = `Showing ${rows.length} of ${RAW.length} projects`;
  document.querySelectorAll("thead th[data-key]").forEach(th=>{
    th.classList.toggle("sorted", th.dataset.key===sortState.key);
  });
  if(editingBi) wireEditRowAreaPreview();
}

function exportProjectsToExcel(){
  const data = getFiltered();
  const rows = data.map(r=>({
    "BI#": r.bi,
    "Project Name": r.name,
    "Scope": r.scope||"",
    "Engineer": r.engineer,
    "Stage": r.stage,
    "Project Status": normalizeProjectStatus(r.projectStatus),
    "ERA": r.era,
    "ERC": r.erc,
    "Location": r.isPipeline ? "" : (r.location||""),
    "From Location": r.isPipeline ? (r.fromLocation||"") : "",
    "To Location": r.isPipeline ? (r.toLocation||"") : "",
    "Area": r.areaLabel,
    "Cost Savings": r.saving||0,
    "Cost Avoidance": r.avoidance||0,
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
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Projects List");
  XLSX.writeFile(wb, `PCG_Projects_List_${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast("Projects list export downloaded.", "success");
}
document.getElementById("exportProjectsBtn").addEventListener("click", exportProjectsToExcel);

document.getElementById("tableBody").addEventListener("click", async (e)=>{
  const deleteBtn = e.target.closest(".delete-project-btn");
  if(deleteBtn){
    const rec = RAW.find(r=>r.bi===deleteBtn.dataset.bi);
    if(!rec) return;
    const ok = await showConfirm(`Delete project ${rec.bi} \u2014 "${rec.name}"? This cannot be undone.`);
    if(!ok) return;
    RAW.splice(RAW.indexOf(rec), 1);
    if(editingBi===rec.bi) editingBi = null;
    initFilterOptions();
    document.getElementById("recordCountHdr").textContent = RAW.length;
    saveToStorage();
    render();
    renderFiberMap();
    showToast(`${rec.bi} deleted.`, "success");
    return;
  }

  const editBtn = e.target.closest(".edit-btn");
  if(editBtn){ editingBi = editBtn.dataset.bi; render(); return; }

  const cancelBtn = e.target.closest(".cancel-edit-btn");
  if(cancelBtn){ editingBi = null; render(); return; }

  const itscopeBtn = e.target.closest(".itscope-btn");
  if(itscopeBtn){ openItScope(itscopeBtn.dataset.bi); return; }

  const saveBtn = e.target.closest(".save-edit-btn");
  if(saveBtn){
    const row = saveBtn.closest("tr");
    const rec = RAW.find(r=>r.bi===saveBtn.dataset.bi);
    if(!rec) return;
    rec.name = row.querySelector(".edit-name").value.trim() || rec.name;
    rec.engineer = row.querySelector(".edit-engineer").value.trim() || rec.engineer;
    rec.stage = row.querySelector(".edit-stage").value;
    rec.projectStatus = normalizeProjectStatus(row.querySelector(".edit-status").value);
    rec.era = row.querySelector(".edit-era").value.trim() || rec.era;
    rec.erc = row.querySelector(".edit-erc").value.trim() || rec.erc;
    const locId = row.querySelector(".edit-location").value;
    const fromId = row.querySelector(".edit-from").value;
    const toId = row.querySelector(".edit-to").value;
    const loc = idToName(locId);
    const from = idToName(fromId);
    const to = idToName(toId);
    if(from && to){ rec.fromLocation = from; rec.toLocation = to; rec.location = null; }
    else { rec.location = loc || rec.location; rec.fromLocation = null; rec.toLocation = null; }
    rec.saving = Number(row.querySelector(".edit-saving").value) || 0;
    rec.avoidance = Number(row.querySelector(".edit-avoidance").value) || 0;
    enrichProject(rec);
    editingBi = null;
    initFilterOptions();
    saveToStorage();
    render();
    renderFiberMap();
    showToast(`${rec.bi} updated and saved.`, "success");
    return;
  }

  const dataRow = e.target.closest(".data-row");
  if(dataRow){ openItScope(dataRow.dataset.bi); }
});

document.querySelectorAll("thead th[data-key]").forEach(th=>{
  th.addEventListener("click",()=>{
    const key = th.dataset.key;
    if(sortState.key===key){ sortState.dir = sortState.dir==="asc"?"desc":"asc"; }
    else { sortState.key = key; sortState.dir = "desc"; }
    renderTable(getFiltered());
  });
});

document.querySelectorAll(".filter-select").forEach(sel=>{
  sel.addEventListener("change",(e)=>{ filters[e.target.dataset.filter] = e.target.value; render(); });
});
document.querySelectorAll(".filter-input").forEach(inp=>{
  inp.addEventListener("input",(e)=>{ filters[e.target.dataset.filter] = e.target.value; render(); });
});
document.querySelectorAll(".filter-reset").forEach(btn=>{
  btn.addEventListener("click",()=>{ filters = {area:"",location:"",stage:"",engineer:"",bi:"",eraFrom:""}; render(); });
});

/* ---------------- Infrastructure page ---------------- */
