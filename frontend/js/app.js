/* Main application — state, filters, persistence via backend API */
let RAW = [];
let FOC_CABLES = [];
let focCableCounter = 1;
let filters = {area:"",location:"",stage:"",engineer:"",bi:"",eraFrom:""};
let sortState = {key:"bi",dir:"asc"};
let persistTimer = null;

function projectPayload(p){
  return {
    bi:p.bi, scope:p.scope, name:p.name, engineer:p.engineer, stage:p.stage,
    projectStatus:normalizeProjectStatus(p.projectStatus),
    era:p.era, erc:p.erc, location:p.location, fromLocation:p.fromLocation,
    toLocation:p.toLocation, isPipeline:!!p.isPipeline, csvArea:p.csvArea||"",
    saving:p.saving, avoidance:p.avoidance, focs:p.focs, focLength:p.focLength,
    buildings:p.buildings, dwdm:p.dwdm, peRouters:p.peRouters, switches:p.switches,
    wifiAPs:p.wifiAPs, users:p.users, rectifiers:p.rectifiers, generators:p.generators,
    upss:p.upss, radioRepeaters:p.radioRepeaters, radioShelters:p.radioShelters,
    radioTowers:p.radioTowers, ipPhones:p.ipPhones, analogPhones:p.analogPhones,
    radioBaseStations:p.radioBaseStations
  };
}

async function persistAll(){
  try{
    await Api.sync({
      projects: RAW.map(projectPayload),
      focCables: FOC_CABLES,
      customLocations: CUSTOM_LOCATIONS
    });
  }catch(e){ console.warn("persist failed", e); }
}

function saveToStorage(){
  clearTimeout(persistTimer);
  persistTimer = setTimeout(()=>{ persistAll().catch(console.warn); }, 300);
}

async function loadFromBackend(){
  const state = await Api.getState();
  CUSTOM_LOCATIONS = state.customLocations || [];
  rebuildLocationIndex();
  RAW.length = 0;
  (state.projects || []).forEach(p=>RAW.push(p));
  enrichAll();
  FOC_CABLES = state.focCables || [];
  focCableCounter = FOC_CABLES.length + 1;
}

async function resetToDefaults(){
  const res = await Api.reset();
  CUSTOM_LOCATIONS = (res.state && res.state.customLocations) || [];
  rebuildLocationIndex();
  RAW.length = 0;
  ((res.state && res.state.projects) || []).forEach(p=>RAW.push(p));
  enrichAll();
  FOC_CABLES = (res.state && res.state.focCables) || [];
  focCableCounter = FOC_CABLES.length + 1;
  initFilterOptions();
  document.getElementById("recordCountHdr").textContent = RAW.length;
  render();
  renderFiberMap();
  renderFocCableTable();
  populateAddLocationSelects();
  populateFocSelects();
  renderLocationTable();
  showToast("Data reset to the original Excel dataset.", "success");
}

function populateSelect(key, values, current){
  document.querySelectorAll(`.filter-select[data-filter="${key}"]`).forEach(sel=>{
    sel.querySelectorAll("option:not(:first-child)").forEach(o=>o.remove());
    values.forEach(v=>{
      const o = document.createElement("option");
      o.value = v; o.textContent = v;
      if(v===current) o.selected = true;
      sel.appendChild(o);
    });
  });
}
function syncFilterSelects(){
  document.querySelectorAll(".filter-select").forEach(sel=>{ sel.value = filters[sel.dataset.filter] || ""; });
  document.querySelectorAll(".filter-input").forEach(inp=>{ inp.value = filters[inp.dataset.filter] || ""; });
}

function projectLocations(p){
  return p.isPipeline ? [p.fromLocation, p.toLocation] : [p.location];
}
function projectZones(p){
  return p.isPipeline ? [p.zoneFrom, p.zoneTo] : [p.zoneFrom];
}

function getFiltered(){
  return RAW.filter(r=>{
    if(filters.area && !projectZones(r).includes(filters.area)) return false;
    if(filters.location && !projectLocations(r).includes(filters.location)) return false;
    if(filters.stage && r.stage!==filters.stage) return false;
    if(filters.engineer && r.engineer!==filters.engineer) return false;
    if(filters.bi && !r.bi.toLowerCase().includes(filters.bi.toLowerCase())) return false;
    if(filters.eraFrom && new Date(r.era) < new Date(filters.eraFrom)) return false;
    return true;
  });
}

function allZones(){
  return ZONE_ORDER;
}
function allLocations(){
  return allLocationRecords().map(l=>l.name).sort();
}

function initFilterOptions(){
  populateSelect("area", allZones(), filters.area);
  populateSelect("location", allLocations(), filters.location);
  populateSelect("stage", STAGE_OPTIONS.filter(s=>RAW.some(r=>r.stage===s)), filters.stage);
  populateSelect("engineer",[...new Set(RAW.map(r=>r.engineer))].sort(), filters.engineer);
}

function render(){
  const data = getFiltered();

  document.getElementById("kpiCount").textContent = data.length;
  document.getElementById("kpiCountNote").textContent = data.length===RAW.length ? "across all areas" : `of ${RAW.length} total`;
  const totalSaving = data.reduce((s,r)=>s+r.saving,0);
  const totalAvoidance = data.reduce((s,r)=>s+r.avoidance,0);
  document.getElementById("kpiSaving").textContent = fmtMoney(totalSaving);
  document.getElementById("kpiAvoidance").textContent = fmtMoney(totalAvoidance);

  const activeCount = Object.values(filters).filter(Boolean).length;
  const activeText = activeCount ? `${activeCount} filter${activeCount>1?'s':''} active` : "";
  document.querySelectorAll(".filter-count").forEach(el=>el.textContent = activeText);
  syncFilterSelects();

  renderOverviewMap(data);
  renderAreaDoughnut(data);
  renderEngineerChart(data);
  renderSavingByYearChart(data);
  renderAvoidanceByYearChart(data);
  renderStageChart(data);
  renderStatusChart(data);
  renderTable(data);
  renderInfraPage(data);
}
function showConfirm(message){
  return new Promise(resolve=>{
    const overlay = document.getElementById("confirmOverlay");
    const modal = document.getElementById("confirmModal");
    document.getElementById("confirmModalText").textContent = message;
    overlay.classList.add("show");
    modal.classList.add("show");
    const okBtn = document.getElementById("confirmModalOk");
    const cancelBtn = document.getElementById("confirmModalCancel");
    function cleanup(result){
      overlay.classList.remove("show");
      modal.classList.remove("show");
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
      overlay.removeEventListener("click", onCancel);
      resolve(result);
    }
    function onOk(){ cleanup(true); }
    function onCancel(){ cleanup(false); }
    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
    overlay.addEventListener("click", onCancel);
  });
}

function showToast(message, type){
  const container = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = "toast " + (type||"error");
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(()=>el.classList.add("show"));
  setTimeout(()=>{ el.classList.remove("show"); setTimeout(()=>el.remove(), 300); }, 3500);
}

/* ---------------- Add project ---------------- */
function addProject(){
  const errEl = document.getElementById("addError");
  const okEl = document.getElementById("addSuccess");
  errEl.textContent = "";
  okEl.textContent = "";

  const bi = document.getElementById("addBi").value.trim();
  const name = document.getElementById("addName").value.trim();
  const engineer = document.getElementById("addEngineer").value.trim();
  const stage = document.getElementById("addStage").value;
  const projectStatus = normalizeProjectStatus(document.getElementById("addProjectStatus").value);
  const era = document.getElementById("addEra").value.trim();
  const erc = document.getElementById("addErc").value.trim();
  const saving = Number(document.getElementById("addSaving").value);
  const avoidance = Number(document.getElementById("addAvoidance").value);
  const locationId = document.getElementById("addLocation").value;
  const fromId = document.getElementById("addFrom").value;
  const toId = document.getElementById("addTo").value;
  const location = idToName(locationId);
  const from = idToName(fromId);
  const to = idToName(toId);
  const isRoute = addLocMode==="route";

  if(!bi || !name || !engineer || !era || !erc || (isRoute ? !(from&&to) : !location)){
    errEl.textContent = isRoute
      ? "Fill in the required project fields and both From/To locations."
      : "Fill in the required project fields and a site location.";
    return;
  }
  if(isRoute && from===to){
    errEl.textContent = "From and To must be different locations.";
    return;
  }
  if(!saving || !avoidance || saving<0 || avoidance<0){
    errEl.textContent = "Enter valid saving and avoidance amounts.";
    return;
  }
  if(RAW.some(r=>r.bi===bi)){
    errEl.textContent = "This BI# already exists.";
    showToast("This BI# already exists.", "error");
    return;
  }

  const rec = {
    bi, name, scope: "", engineer, stage, projectStatus, era, erc,
    location: isRoute ? null : location,
    fromLocation: isRoute ? from : null,
    toLocation: isRoute ? to : null,
    saving, avoidance,
    focs: Number(document.getElementById("addFocs").value)||0,
    focLength: Number(document.getElementById("addFocLength").value)||0,
    buildings: Number(document.getElementById("addBuildings").value)||0,
    dwdm: Number(document.getElementById("addDwdm").value)||0,
    peRouters: Number(document.getElementById("addPeRouters").value)||0,
    switches: Number(document.getElementById("addSwitches").value)||0,
    wifiAPs: Number(document.getElementById("addWifiAPs").value)||0,
    users: Number(document.getElementById("addUsers").value)||0,
    rectifiers: Number(document.getElementById("addRectifiers").value)||0,
    generators: Number(document.getElementById("addGenerators").value)||0,
    upss: Number(document.getElementById("addUpss").value)||0,
    radioRepeaters: Number(document.getElementById("addRadioRepeaters").value)||0,
    radioShelters: Number(document.getElementById("addRadioShelters").value)||0,
    radioTowers: Number(document.getElementById("addRadioTowers").value)||0,
    ipPhones: Number(document.getElementById("addIpPhones").value)||0,
    analogPhones: Number(document.getElementById("addAnalogPhones").value)||0,
    radioBaseStations: Number(document.getElementById("addRadioBaseStations").value)||0
  };
  enrichProject(rec);
  RAW.push(rec);

  ["addBi","addName","addEngineer","addLocation","addFrom","addTo","addAreaPreview","addAreaPreviewRoute","addEra","addErc","addSaving","addAvoidance",
    "addFocs","addFocLength","addBuildings","addDwdm","addPeRouters","addSwitches","addWifiAPs","addUsers","addRectifiers","addGenerators","addUpss","addRadioRepeaters","addRadioShelters",
    "addRadioTowers","addIpPhones","addAnalogPhones","addRadioBaseStations"
  ].forEach(id=>{ const el=document.getElementById(id); if(el) el.value = ""; });
  document.getElementById("addStage").value = "Study";
  document.getElementById("addProjectStatus").value = "Active";
  setAddLocMode("single");

  initFilterOptions();
  initFiberFilterOptions();
  document.getElementById("recordCountHdr").textContent = RAW.length;
  saveToStorage();
  render();
  renderFiberMap();
  okEl.textContent = `${bi} added \u2014 dashboard updated and saved.`;
  showToast(`${bi} added and saved.`, "success");
}
function populateAddLocationSelects(){
  document.getElementById("addLocation").innerHTML = locationOptionsHTML("");
  document.getElementById("addFrom").innerHTML = locationOptionsHTML("");
  document.getElementById("addTo").innerHTML = locationOptionsHTML("");
}
let addLocMode = "single";
function setAddLocMode(mode){
  addLocMode = mode;
  const single = mode==="single";
  document.getElementById("addLocModeSingle").classList.toggle("active", single);
  document.getElementById("addLocModeRoute").classList.toggle("active", !single);
  document.getElementById("addLocSingleBar").style.display = single ? "" : "none";
  document.getElementById("addLocRouteBar").style.display = single ? "none" : "";
  if(single){
    document.getElementById("addFrom").value = "";
    document.getElementById("addTo").value = "";
  } else {
    document.getElementById("addLocation").value = "";
  }
  updateAddAreaPreview();
}
function updateAddAreaPreview(){
  const locationId = document.getElementById("addLocation").value;
  const fromId = document.getElementById("addFrom").value;
  const toId = document.getElementById("addTo").value;
  const preview = document.getElementById("addAreaPreview");
  const previewRoute = document.getElementById("addAreaPreviewRoute");
  if(addLocMode==="route" && fromId && toId){
    const area = getRouteArea(fromId, toId);
    previewRoute.value = area;
    preview.value = area;
  } else if(addLocMode==="single" && locationId){
    const loc = LOC_BY_ID[locationId];
    const area = loc ? loc.area : "";
    preview.value = area;
    previewRoute.value = area;
  } else {
    preview.value = "";
    previewRoute.value = "";
  }
}
document.getElementById("addLocModeSingle").addEventListener("click",()=> setAddLocMode("single"));
document.getElementById("addLocModeRoute").addEventListener("click",()=> setAddLocMode("route"));
document.getElementById("addLocation").addEventListener("change", updateAddAreaPreview);
document.getElementById("addFrom").addEventListener("change", updateAddAreaPreview);
document.getElementById("addTo").addEventListener("change", updateAddAreaPreview);
populateAddLocationSelects();
setAddLocMode("single");

document.getElementById("addProjectBtn").addEventListener("click", addProject);
document.getElementById("resetDataBtn").addEventListener("click", resetToDefaults);

/* ---------------- Location manager ---------------- */
function populateNewLocArea(){
  document.getElementById("newLocArea").innerHTML = ZONE_ORDER.map(z=>`<option value="${z}">${z}</option>`).join("");
}
function refreshAllLocationUI(){
  initFilterOptions();
  initFiberFilterOptions();
  populateAddLocationSelects();
  populateFocSelects();
  renderLocationTable();
}
function renderLocationTable(){
  const tbody = document.getElementById("locationTableBody");
  if(CUSTOM_LOCATIONS.length===0){
    tbody.innerHTML = `<tr class="empty-row"><td colspan="4">No custom locations added yet \u2014 the 50 approved locations are always available above.</td></tr>`;
    return;
  }
  tbody.innerHTML = CUSTOM_LOCATIONS.map(l=>`
    <tr>
      <td>${esc(l.name)}</td>
      <td>${esc(l.area)}</td>
      <td class="mono">${l.latitude.toFixed(4)}, ${l.longitude.toFixed(4)}${l.approximate?' <span style="color:var(--text-dim);">(approx.)</span>':''}</td>
      <td><button class="cancel-edit-btn delete-location-btn" data-id="${l.id}">Delete</button></td>
    </tr>
  `).join("");
}
document.getElementById("locationTableBody").addEventListener("click", async (e)=>{
  const btn = e.target.closest(".delete-location-btn");
  if(!btn) return;
  const loc = CUSTOM_LOCATIONS.find(l=>l.id===btn.dataset.id);
  if(!loc) return;
  const inUse = RAW.some(r=>r.location===loc.name || r.fromLocation===loc.name || r.toLocation===loc.name)
    || FOC_CABLES.some(c=>c.from===loc.name || c.to===loc.name);
  if(inUse){
    const ok = await showConfirm(`"${loc.name}" is used by at least one project or FOC cable. Delete it anyway? Those records will keep the name but it won't be selectable for new entries.`);
    if(!ok) return;
  }
  CUSTOM_LOCATIONS = CUSTOM_LOCATIONS.filter(l=>l.id!==loc.id);
  rebuildLocationIndex();
  saveToStorage();
  refreshAllLocationUI();
  render();
  renderFiberMap();
  showToast(`${loc.name} removed from the location list.`, "success");
});
document.getElementById("addLocationBtn").addEventListener("click",()=>{
  const errEl = document.getElementById("newLocError");
  errEl.textContent = "";
  const name = document.getElementById("newLocName").value.trim();
  const area = document.getElementById("newLocArea").value;
  const latVal = document.getElementById("newLocLat").value;
  const lonVal = document.getElementById("newLocLon").value;

  if(!name){ errEl.textContent = "Enter a location name."; return; }
  if(LOC_BY_NAME[name]){ errEl.textContent = "That location name already exists."; return; }
  if((latVal && !lonVal) || (!latVal && lonVal)){ errEl.textContent = "Enter both latitude and longitude, or leave both blank for an approximate placement."; return; }
  const lat = latVal ? Number(latVal) : null;
  const lon = lonVal ? Number(lonVal) : null;
  if(lat!=null && (lat < -90 || lat > 90)){ errEl.textContent = "Latitude must be between -90 and 90."; return; }
  if(lon!=null && (lon < -180 || lon > 180)){ errEl.textContent = "Longitude must be between -180 and 180."; return; }

  const rec = addCustomLocation(name, area, lat, lon);
  saveToStorage();
  document.getElementById("newLocName").value = "";
  document.getElementById("newLocLat").value = "";
  document.getElementById("newLocLon").value = "";
  refreshAllLocationUI();
  render();
  renderFiberMap();
  showToast(
    rec.approximate
      ? `${name} added with an approximate position in ${area}. Edit it later with exact coordinates if you have them.`
      : `${name} added at the coordinates you provided.`,
    "success"
  );
});
populateNewLocArea();
renderLocationTable();

/* ---------------- Tabs ---------------- */
document.querySelectorAll(".tab-btn").forEach(btn=>{
  btn.addEventListener("click",()=>{
    const target = btn.dataset.page;
    document.querySelectorAll(".tab-btn").forEach(b=>b.classList.toggle("active", b===btn));
    document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active", p.dataset.page===target));
    render();
    if(target==="fibermap") renderFiberMap();
  });
});

/* ---------------- Clock ---------------- */
function tickClock(){
  const now = new Date();
  document.getElementById("clockLine").textContent = now.toLocaleString('en-GB',{
    weekday:'short', year:'numeric', month:'short', day:'2-digit', hour:'2-digit', minute:'2-digit'
  });
}
tickClock();
setInterval(tickClock, 30000);

/* ---------------- Access control (Editor / Viewer) ---------------- */
function applyRole(role){
  document.body.classList.remove("role-editor", "role-viewer");
  document.body.classList.add(role==="editor" ? "role-editor" : "role-viewer");
  document.getElementById("roleLabel").textContent = role==="editor" ? "PCG Editor" : "Executive Viewer";
}
function enterDashboard(role){
  sessionStorage.setItem("userRole", role);
  applyRole(role);
  const landing = document.getElementById("landingScreen");
  landing.classList.add("fade-out");
  document.body.classList.remove("pre-access");
  setTimeout(()=>{ landing.style.display = "none"; }, 450);
}
document.getElementById("chooseEditor").addEventListener("click", ()=> enterDashboard("editor"));
document.getElementById("chooseViewer").addEventListener("click", ()=> enterDashboard("viewer"));
document.getElementById("switchAccessBtn").addEventListener("click", ()=>{
  sessionStorage.removeItem("userRole");
  location.reload();
});

/* ---------------- Bulk file import ---------------- */

async function boot(){
  try{
    await loadFromBackend();
  }catch(e){
    console.error(e);
    showToast("Could not reach backend — check that the server is running.", "error");
  }
  rebuildLocationIndex();
  enrichAll();
  initFilterOptions();
  initFiberFilterOptions();
  populateAddLocationSelects();
  populateNewLocArea();
  populateFocSelects();
  renderLocationTable();
  renderFocCableTable();
  document.getElementById("recordCountHdr").textContent = RAW.length;
  buildMapBase("mapSvg");
  buildMapBase("fiberMapSvg");
  buildOverviewLegend();
  buildFiberLegend();
  render();
  tickClock();
  setInterval(tickClock, 1000);

  const landingLogoImg = document.getElementById("landingLogoImg");
  const headerLogo = document.getElementById("headerLogoImg");
  if(landingLogoImg && headerLogo) landingLogoImg.src = headerLogo.src;

  const savedRole = sessionStorage.getItem("userRole");
  if(savedRole === "editor" || savedRole === "viewer"){
    document.getElementById("landingScreen").style.display = "none";
    applyRole(savedRole);
  }
}

boot();
