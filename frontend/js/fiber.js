/* Fiber map filters, FOC cables, fiber rendering */
let fmFilters = {area:"",engineer:"",stage:"",minFocLength:"",minFocs:"",search:""};
let fmMapMode = "existing";
function initFiberFilterOptions(){
  /* fmMapMode declared once above */
  const areaSel = document.querySelector('.fm-select[data-fm="area"]');
  areaSel.querySelectorAll("option:not(:first-child)").forEach(o=>o.remove());
  allZones().forEach(z=>{ const o=document.createElement("option"); o.value=z; o.textContent=z; areaSel.appendChild(o); });

  const engSel = document.querySelector('.fm-select[data-fm="engineer"]');
  engSel.querySelectorAll("option:not(:first-child)").forEach(o=>o.remove());
  [...new Set(RAW.filter(r=>!r.isPipeline).map(r=>r.engineer))].sort().forEach(v=>{ const o=document.createElement("option"); o.value=v; o.textContent=v; engSel.appendChild(o); });

  const stageSel = document.querySelector('.fm-select[data-fm="stage"]');
  stageSel.querySelectorAll("option:not(:first-child)").forEach(o=>o.remove());
  [...STAGE_OPTIONS.filter(s=>RAW.some(r=>!r.isPipeline && r.stage===s))].forEach(v=>{ const o=document.createElement("option"); o.value=v; o.textContent=v; stageSel.appendChild(o); });
}

function getFiberFiltered(){
  return RAW.filter(r=>{
    if(r.isPipeline) return false;
    if(fmFilters.area && !projectZones(r).includes(fmFilters.area)) return false;
    if(fmFilters.engineer && r.engineer!==fmFilters.engineer) return false;
    if(fmFilters.stage && r.stage!==fmFilters.stage) return false;
    if(fmFilters.minFocLength && r.focLength < Number(fmFilters.minFocLength)) return false;
    if(fmFilters.minFocs && r.focs < Number(fmFilters.minFocs)) return false;
    if(fmFilters.search){
      const q = fmFilters.search.toLowerCase();
      const hay = [r.bi, r.name, r.engineer, r.location].filter(Boolean).join(" ").toLowerCase();
      if(!hay.includes(q)) return false;
    }
    return true;
  });
}

function getFilteredFocCables(){
  return FOC_CABLES.filter(c=>{
    if((c.status||"existing") !== fmMapMode) return false;
    if(fmFilters.area){
      const zFrom = zoneOf(c.from), zTo = zoneOf(c.to);
      if(zFrom!==fmFilters.area && zTo!==fmFilters.area) return false;
    }
    if(fmFilters.minFocLength && c.focLength < Number(fmFilters.minFocLength)) return false;
    if(fmFilters.minFocs && c.focs < Number(fmFilters.minFocs)) return false;
    if(fmFilters.search){
      const q = fmFilters.search.toLowerCase();
      const hay = (c.from + " " + c.to + " " + (c.biRef||"")).toLowerCase();
      if(!hay.includes(q)) return false;
    }
    return true;
  });
}

function buildFiberLegend(){
  const zones = ZONE_ORDER.map(z=>`<span><i style="background:${ZONE_COLOR[z]}"></i>${z}</span>`).join("");
  const lines = fmMapMode==="existing"
    ? `<span><span class="line-swatch" style="background:${FOC_NETWORK_COLOR};"></span>FOC network (from project data)</span>` +
      `<span><span class="line-swatch" style="background:${ADDED_FOC_COLOR};"></span>FOC cable (existing, added)</span>`
    : `<span><span class="line-swatch" style="background:${NEW_FOC_COLOR};border-top:2px dashed ${NEW_FOC_COLOR};background:none;"></span>FOC cable (new / upcoming)</span>`;
  document.getElementById("fiberLegend").innerHTML = zones + lines;
}

function showFiberInfoRoute(rec){
  const panel = document.getElementById("fiberInfoPanel");
  panel.innerHTML = `
    <div class="fiber-info-title">${rec.name}</div>
    <div class="fiber-info-sub">BI# ${rec.bi} &middot; ${rec.routeLabel}</div>
    <div class="fiber-info-row"><span>Engineer</span><b>${rec.engineer}</b></div>
    <div class="fiber-info-row"><span>Stage</span><b>${rec.stage}</b></div>
    <div class="fiber-info-row"><span>From</span><b>${rec.fromLocation}</b></div>
    <div class="fiber-info-row"><span>To</span><b>${rec.toLocation}</b></div>
    <div class="fiber-info-row"><span>Area / Regions</span><b>${rec.areaLabel}</b></div>
    <div class="fiber-info-row"><span>Total FOCs</span><b>${fmtNum(rec.focs)}</b></div>
    <div class="fiber-info-row"><span>FOC Length</span><b>${fmtNum(rec.focLength)} km</b></div>
    <div class="fiber-info-row"><span>Buildings</span><b>${fmtNum(rec.buildings)}</b></div>
    <div class="fiber-info-row"><span>DWDM</span><b>${fmtNum(rec.dwdm)}</b></div>
    <div style="margin-top:12px;"><button class="itscope-btn" onclick="openItScope('${rec.bi}')">View IT Scope</button></div>
  `;
}
function showFiberInfoFocLine(rec){
  const hub = ZONE_HUB[rec.zoneFrom];
  const panel = document.getElementById("fiberInfoPanel");
  panel.innerHTML = `
    <div class="fiber-info-title">${rec.name}</div>
    <div class="fiber-info-sub">BI# ${rec.bi} &middot; ${rec.location} &rarr; ${hub} (existing FOC path)</div>
    <div class="fiber-info-row"><span>Engineer</span><b>${rec.engineer}</b></div>
    <div class="fiber-info-row"><span>Stage</span><b>${rec.stage}</b></div>
    <div class="fiber-info-row"><span>Area</span><b>${rec.areaLabel}</b></div>
    <div class="fiber-info-row"><span>Total FOCs</span><b>${fmtNum(rec.focs)}</b></div>
    <div class="fiber-info-row"><span>FOC Length</span><b>${fmtNum(rec.focLength)} km</b></div>
    <div class="fiber-info-row"><span>Buildings</span><b>${fmtNum(rec.buildings)}</b></div>
    <div class="fiber-info-row"><span>DWDM</span><b>${fmtNum(rec.dwdm)}</b></div>
    <div style="margin-top:12px;"><button class="itscope-btn" onclick="openItScope('${rec.bi}')">View IT Scope</button></div>
  `;
}

function showFiberInfoManualCable(cable){
  const panel = document.getElementById("fiberInfoPanel");
  const linkedProject = cable.biRef ? RAW.find(p=>p.bi===cable.biRef) : null;
  const status = cable.status||"existing";
  panel.innerHTML = `
    <div class="fiber-info-title">FOC Cable</div>
    <div class="fiber-info-sub">${cable.from} &rarr; ${cable.to} &middot; ${status==='existing'?'Existing network':'New / Upcoming'}</div>
    <div class="fiber-info-row"><span>Total FOCs</span><b>${fmtNum(cable.focs)}</b></div>
    <div class="fiber-info-row"><span>FOC Length</span><b>${fmtNum(cable.focLength)} km</b></div>
    <div class="fiber-info-row"><span>Linked project</span><b>${linkedProject ? linkedProject.bi : "None"}</b></div>
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
      ${linkedProject ? `<button class="itscope-btn" onclick="openItScope('${linkedProject.bi}')">View IT Scope</button>` : ""}
      <button class="cancel-edit-btn editor-only" onclick="deleteFocCable('${cable.id}')">Delete this cable</button>
    </div>
  `;
}

function showFiberInfoCity(city, projectsAtCity){
  const panel = document.getElementById("fiberInfoPanel");
  const cablesHere = FOC_CABLES.filter(c=>c.from===city || c.to===city);
  if(projectsAtCity.length===0 && cablesHere.length===0){
    panel.innerHTML = `
      <div class="fiber-info-title">${city}</div>
      <div class="fiber-info-sub">No projects or FOC cables on file for this city yet</div>
    `;
    return;
  }
  panel.innerHTML = `
    <div class="fiber-info-title">${city}</div>
    <div class="fiber-info-sub">${projectsAtCity.length} project${projectsAtCity.length===1?"":"s"} &middot; ${cablesHere.length} FOC cable${cablesHere.length===1?"":"s"} touching this city</div>
    ${projectsAtCity.map(r=>`
      <div class="fiber-info-list-item" onclick="openItScope('${r.bi}')">
        <div class="fli-name">${r.name}</div>
        <div class="fli-meta">${r.bi} &middot; ${r.routeLabel} &middot; ${r.engineer}</div>
      </div>
    `).join("")}
    ${cablesHere.map(c=>`
      <div class="fiber-info-list-item" onclick="showManualCableById('${c.id}')">
        <div class="fli-name">FOC cable: ${c.from} &rarr; ${c.to}</div>
        <div class="fli-meta">${fmtNum(c.focs)} FOCs &middot; ${fmtNum(c.focLength)} km</div>
      </div>
    `).join("")}
  `;
}
function showManualCableById(id){
  const cable = FOC_CABLES.find(c=>c.id===id);
  if(cable) showFiberInfoManualCable(cable);
}

function renderFiberMap(){
  const data = getFiberFiltered();
  const svg = document.getElementById("fiberMapSvg");
  const pinLayer = svg.querySelector(".pinLayer");
  const routeLayer = svg.querySelector(".routeLayer");
  pinLayer.innerHTML = "";
  routeLayer.innerHTML = "";
  const tooltip = document.getElementById("fiberMapTooltip");

  const byLoc = {};
  data.forEach(r=>{
    projectLocations(r).forEach(loc=>{
      if(!byLoc[loc]) byLoc[loc] = {location:loc, zone: zoneOf(loc), projects:[]};
      byLoc[loc].projects.push(r);
    });
  });
  const activeCables = getFilteredFocCables();
  activeCables.forEach(c=>{
    [c.from, c.to].forEach(loc=>{
      if(!byLoc[loc]) byLoc[loc] = {location:loc, zone: zoneOf(loc), projects:[]};
    });
  });
  CUSTOM_LOCATIONS.forEach(l=>{
    if(!byLoc[l.name]) byLoc[l.name] = {location:l.name, zone: l.area, projects:[]};
  });

  const maxLen = Math.max(...data.map(r=>r.focLength||0), 1);
  if(fmMapMode==="existing"){
    data.forEach(r=>{
      const hub = ZONE_HUB[r.zoneFrom];
      if(!hub || hub===r.location) return;
      const c1 = coordsOf(r.location), c2 = coordsOf(hub);
      if(!c1 || !c2) return;
      const [x1,y1] = projectXY(c1[0],c1[1]);
      const [x2,y2] = projectXY(c2[0],c2[1]);
      const width = (1.3 + (r.focLength/maxLen)*3).toFixed(1);
      const d = straightPathD(x1,y1,x2,y2);
      routeLayer.insertAdjacentHTML("beforeend", `<g class="foc-line" data-bi="${r.bi}">
        <path d="${d}" fill="none" stroke="${FOC_NETWORK_COLOR}" stroke-width="${width}" opacity="0.55"/>
        <path d="${d}" fill="none" stroke="transparent" stroke-width="12"/>
      </g>`);
    });
  }
  routeLayer.querySelectorAll(".foc-line").forEach(g=>{
    const rec = RAW.find(r=>r.bi===g.dataset.bi);
    if(!rec) return;
    g.style.cursor = "pointer";
    g.addEventListener("mouseenter",()=>{
      tooltip.innerHTML = `
        <div class="tt-title">${rec.name}</div>
        <div class="tt-row"><span>Path</span><b>${rec.location} &rarr; ${ZONE_HUB[rec.zoneFrom]}</b></div>
        <div class="tt-row"><span>Total FOCs</span><b>${fmtNum(rec.focs)}</b></div>
        <div class="tt-row"><span>FOC Length</span><b>${fmtNum(rec.focLength)} km</b></div>
      `;
      tooltip.style.opacity = 1;
    });
    g.addEventListener("mousemove",(e)=>{
      const rect = svg.parentElement.getBoundingClientRect();
      tooltip.style.left = (e.clientX-rect.left+14)+"px";
      tooltip.style.top = (e.clientY-rect.top+10)+"px";
    });
    g.addEventListener("mouseleave",()=>{ tooltip.style.opacity = 0; });
    g.addEventListener("click",()=> showFiberInfoFocLine(rec));
  });

  const maxCableFoc = Math.max(...activeCables.map(c=>c.focs||0), 1);
  const cableColor = fmMapMode==="new" ? NEW_FOC_COLOR : ADDED_FOC_COLOR;
  const cableDash = fmMapMode==="new" ? '8,6' : 'none';
  activeCables.forEach(c=>{
    const c1 = coordsOf(c.from), c2 = coordsOf(c.to);
    if(!c1 || !c2) return;
    const [x1,y1] = projectXY(c1[0],c1[1]);
    const [x2,y2] = projectXY(c2[0],c2[1]);
    const width = (1.6 + (c.focs/maxCableFoc)*3).toFixed(1);
    const d = straightPathD(x1,y1,x2,y2);
    routeLayer.insertAdjacentHTML("beforeend", `<g class="manual-foc-line" data-id="${c.id}">
      <path d="${d}" fill="none" stroke="${cableColor}" stroke-width="${width}" stroke-dasharray="${cableDash}" opacity="0.9"/>
      <path d="${d}" fill="none" stroke="transparent" stroke-width="12"/>
    </g>`);
  });
  routeLayer.querySelectorAll(".manual-foc-line").forEach(g=>{
    const cable = FOC_CABLES.find(c=>c.id===g.dataset.id);
    if(!cable) return;
    g.style.cursor = "pointer";
    g.addEventListener("mouseenter",()=>{
      tooltip.innerHTML = `
        <div class="tt-title">FOC cable</div>
        <div class="tt-row"><span>Route</span><b>${cable.from} &rarr; ${cable.to}</b></div>
        <div class="tt-row"><span>Total FOCs</span><b>${fmtNum(cable.focs)}</b></div>
        <div class="tt-row"><span>Length</span><b>${fmtNum(cable.focLength)} km</b></div>
      `;
      tooltip.style.opacity = 1;
    });
    g.addEventListener("mousemove",(e)=>{
      const rect = svg.parentElement.getBoundingClientRect();
      tooltip.style.left = (e.clientX-rect.left+14)+"px";
      tooltip.style.top = (e.clientY-rect.top+10)+"px";
    });
    g.addEventListener("mouseleave",()=>{ tooltip.style.opacity = 0; });
    g.addEventListener("click",()=> showFiberInfoManualCable(cable));
  });

  Object.values(byLoc).forEach(loc=>{
    const coords = coordsOf(loc.location);
    if(!coords) return;
    const [x,y] = projectXY(coords[0], coords[1]);
    const count = loc.projects.length;
    const r = count > 0 ? 3.2 : 2.2;
    const color = ZONE_COLOR[loc.zone];

    const g = document.createElementNS("http://www.w3.org/2000/svg","g");
    g.setAttribute("class","pin");
    g.innerHTML = `
      <circle class="core" cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#0B1B27" stroke-width="0.8"/>
      <text class="pin-label" x="${x}" y="${y+r+11}" text-anchor="middle">${loc.location}</text>
    `;
    g.addEventListener("mouseenter",()=>{
      tooltip.innerHTML = `<div class="tt-title">${loc.location} &middot; ${loc.zone}</div><div class="tt-row"><span>Projects here</span><b>${count}</b></div>`;
      tooltip.style.opacity = 1;
    });
    g.addEventListener("mousemove",(e)=>{
      const rect = svg.parentElement.getBoundingClientRect();
      tooltip.style.left = (e.clientX-rect.left+14)+"px";
      tooltip.style.top = (e.clientY-rect.top+10)+"px";
    });
    g.addEventListener("mouseleave",()=>{ tooltip.style.opacity = 0; });
    g.addEventListener("click",()=> showFiberInfoCity(loc.location, loc.projects));
    pinLayer.appendChild(g);
  });

  const activeCount = Object.values(fmFilters).filter(v=>v!==""&&v!==false).length;
  document.getElementById("fmActiveCount").textContent = activeCount ? `${activeCount} filter${activeCount>1?"s":""} active` : "";
}

document.querySelectorAll(".fm-select").forEach(sel=>{
  sel.addEventListener("change",(e)=>{ fmFilters[e.target.dataset.fm] = e.target.value; renderFiberMap(); });
});
document.getElementById("fmMinFocLength").addEventListener("input",(e)=>{ fmFilters.minFocLength = e.target.value; renderFiberMap(); });
document.getElementById("fmMinFocs").addEventListener("input",(e)=>{ fmFilters.minFocs = e.target.value; renderFiberMap(); });
document.getElementById("fmSearch").addEventListener("input",(e)=>{ fmFilters.search = e.target.value; renderFiberMap(); });
document.getElementById("fmMapModeExisting").addEventListener("click",()=>{
  fmMapMode = "existing";
  document.getElementById("fmMapModeExisting").classList.add("active");
  document.getElementById("fmMapModeNew").classList.remove("active");
  buildFiberLegend();
  renderFiberMap();
});
document.getElementById("fmMapModeNew").addEventListener("click",()=>{
  fmMapMode = "new";
  document.getElementById("fmMapModeNew").classList.add("active");
  document.getElementById("fmMapModeExisting").classList.remove("active");
  buildFiberLegend();
  renderFiberMap();
});

document.getElementById("fmResetBtn").addEventListener("click",()=>{
  fmFilters = {area:"",engineer:"",stage:"",minFocLength:"",minFocs:"",search:""};
  document.querySelectorAll(".fm-select").forEach(s=>s.value="");
  document.getElementById("fmMinFocLength").value = "";
  document.getElementById("fmMinFocs").value = "";
  document.getElementById("fmSearch").value = "";
  document.getElementById("fiberInfoPanel").innerHTML = `<p class="fiber-info-empty">Click a city marker or an FOC line to see project details here.</p>`;
  renderFiberMap();
});

/* ---------------- Manual FOC cables ---------------- */
function populateFocSelects(){
  document.getElementById("focFrom").innerHTML = locationOptionsHTML("");
  document.getElementById("focTo").innerHTML = locationOptionsHTML("");
  const biSel = document.getElementById("focBiRef");
  const sortedProjects = [...RAW].sort((a,b)=>a.bi.localeCompare(b.bi));
  biSel.innerHTML = `<option value="">No linked project</option>` +
    sortedProjects.map(p=>`<option value="${p.bi}">${p.bi} \u2014 ${esc(p.name)}</option>`).join("");
}
function renderFocCableTable(){
  const tbody = document.getElementById("focCableTableBody");
  if(FOC_CABLES.length===0){
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No FOC cables added yet.</td></tr>`;
  } else {
    tbody.innerHTML = FOC_CABLES.map(c=>{
      const linkedProject = c.biRef ? RAW.find(p=>p.bi===c.biRef) : null;
      const status = c.status||"existing";
      return `
      <tr>
        <td>${c.from}</td>
        <td>${c.to}</td>
        <td class="num-cell">${fmtNum(c.focLength)}</td>
        <td class="num-cell">${fmtNum(c.focs)}</td>
        <td>${linkedProject ? `${linkedProject.bi} &mdash; ${linkedProject.name}` : "&mdash;"}</td>
        <td><span class="stage-pill" style="background:${status==='existing'?ADDED_FOC_COLOR:NEW_FOC_COLOR}22;color:${status==='existing'?ADDED_FOC_COLOR:NEW_FOC_COLOR}">${status==='existing'?'Existing':'New / Upcoming'}</span></td>
        <td><button class="cancel-edit-btn delete-foc-btn editor-only" data-id="${c.id}">Delete</button></td>
      </tr>
    `;
    }).join("");
  }
}
document.getElementById("focCableTableBody").addEventListener("click",(e)=>{
  const btn = e.target.closest(".delete-foc-btn");
  if(btn) deleteFocCable(btn.dataset.id);
});
function deleteFocCable(id){
  FOC_CABLES = FOC_CABLES.filter(c=>c.id!==id);
  saveToStorage();
  renderFocCableTable();
  renderFiberMap();
  document.getElementById("fiberInfoPanel").innerHTML = `<p class="fiber-info-empty">Click a city marker or an FOC line to see project details here.</p>`;
  showToast("FOC cable removed.", "success");
}
function addFocCable(){
  const errEl = document.getElementById("focError");
  errEl.textContent = "";
  const fromId = document.getElementById("focFrom").value;
  const toId = document.getElementById("focTo").value;
  const length = Number(document.getElementById("focLengthInput").value);
  const total = Number(document.getElementById("focTotalInput").value);
  const biRef = document.getElementById("focBiRef").value || null;
  const status = document.getElementById("focStatus").value;

  if(!fromId || !toId){ errEl.textContent = "Select both a From and a To location."; return; }
  if(fromId===toId){ errEl.textContent = "From and To must be different locations."; return; }
  if(!length || length<=0){ errEl.textContent = "Enter a valid FOC length (km)."; return; }
  if(!total || total<=0){ errEl.textContent = "Enter a valid total FOC count."; return; }

  const from = idToName(fromId), to = idToName(toId);
  const id = "foc-" + focCableCounter++;
  FOC_CABLES.push({id, from, to, focLength:length, focs:total, biRef, status});

  document.getElementById("focFrom").value = "";
  document.getElementById("focTo").value = "";
  document.getElementById("focLengthInput").value = "";
  document.getElementById("focTotalInput").value = "";
  document.getElementById("focBiRef").value = "";
  document.getElementById("focStatus").value = "existing";

  saveToStorage();
  renderFocCableTable();
  renderFiberMap();
  showToast(`FOC cable ${from} \u2192 ${to} added and saved.`, "success");
}
document.getElementById("addFocBtn").addEventListener("click", addFocCable);
populateFocSelects();
renderFocCableTable();

/* ---------------- Toasts ---------------- */
