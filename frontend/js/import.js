/* Bulk import parsers (Excel / Word / PDF) */
if(window.pdfjsLib){
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

const FIELD_ALIASES = {
  bi: ["bi", "bi number", "project bi", "bi no", "biid"],
  name: ["project name", "name", "project", "project title"],
  scope: ["scope", "project scope", "description"],
  engineer: ["engineer", "project engineer", "pm", "project manager", "owner"],
  stage: ["stage", "project stage", "phase"],
  projectStatus: ["project status", "status", "projectstatus"],
  era: ["era", "estimated ready for award", "start date"],
  erc: ["erc", "estimated ready for construction", "end date", "completion date"],
  fromLocation: ["from location", "from", "start location", "origin"],
  toLocation: ["to location", "to", "destination", "end location"],
  location: ["location", "city", "site"],
  saving: ["cost saving", "saving", "savings", "cost savings"],
  avoidance: ["cost avoidance", "avoidance", "cost avoidances"],
  focs: ["total focs", "focs", "total foc"],
  focLength: ["foc length km", "foc length", "foc length in km", "fiber length"],
  buildings: ["buildings", "building"],
  dwdm: ["dwdm"],
  peRouters: ["pe routers", "pe router", "routers"],
  switches: ["switches", "switch"],
  wifiAPs: ["wifi access points", "wi fi access points", "wifi aps", "access points", "wifi"],
  users: ["users", "total users", "user count"],
  rectifiers: ["rectifiers", "rectifier"],
  generators: ["generators", "generator"],
  upss: ["upss", "ups"],
  radioRepeaters: ["indoor radio repeaters", "radio repeaters", "repeaters"],
  radioShelters: ["radio shelters", "shelters"],
  radioTowers: ["radio towers", "radio tower", "towers"],
  ipPhones: ["ip phones", "ip phone", "ip telephones", "ip telephony"],
  analogPhones: ["analog phones", "analog phone"],
  radioBaseStations: ["radio base stations", "radio base station", "base stations"],
  itScopeBlob: ["it scope", "it scope infrastructure", "it scope and infrastructure", "equipment search", "equipment summary", "infrastructure summary", "infrastructure"]
};
const IT_SCOPE_LABEL_PATTERNS = [
  {key:"focLength", patterns:[/foc\s*length/i, /fiber\s*length/i]},
  {key:"focs", patterns:[/total\s*focs?\b/i, /\bfocs?\b/i]},
  {key:"buildings", patterns:[/buildings?\b/i]},
  {key:"dwdm", patterns:[/dwdm/i]},
  {key:"peRouters", patterns:[/pe\s*routers?\b/i]},
  {key:"switches", patterns:[/switches?\b/i]},
  {key:"wifiAPs", patterns:[/wi.?fi\s*access\s*points?/i, /wi.?fi\s*aps?\b/i, /wifi\s*aps?\b/i, /access\s*points?\b/i]},
  {key:"users", patterns:[/users?\b/i]},
  {key:"rectifiers", patterns:[/rectifiers?\b/i]},
  {key:"generators", patterns:[/generators?\b/i]},
  {key:"upss", patterns:[/upss?\b/i, /\bups\b/i]},
  {key:"radioRepeaters", patterns:[/indoor\s*radio\s*repeaters?/i, /radio\s*repeaters?/i]},
  {key:"radioShelters", patterns:[/radio\s*shelters?/i]},
  {key:"radioBaseStations", patterns:[/radio\s*base\s*stations?/i, /base\s*stations?/i]},
  {key:"radioTowers", patterns:[/radio\s*towers?/i]},
  {key:"ipPhones", patterns:[/ip\s*phones?/i, /ip\s*telephon/i]},
  {key:"analogPhones", patterns:[/analog\s*phones?/i]}
];
const IT_SCOPE_FIELD_ORDER = ["focs","focLength","buildings","dwdm","peRouters","switches","wifiAPs","users","rectifiers","generators","upss","radioRepeaters","radioShelters","radioTowers","ipPhones","analogPhones","radioBaseStations"];
function splitItScopeBlob(text){
  const str = String(text);
  // prefer a delimiter that won't collide with thousands-separator commas inside numbers (e.g. "1,800 users")
  if(str.includes(";")) return str.split(/;+/);
  if(str.includes("|")) return str.split(/\|+/);
  if(str.includes("\n")) return str.split(/\n+/);
  return str.split(/,+/);
}
function parseCombinedItScopeText(text){
  const result = {};
  if(!text) return result;
  const pieces = splitItScopeBlob(text).map(s=>s.trim()).filter(Boolean);
  pieces.forEach(piece=>{
    let label, numStr, m;
    m = piece.match(/^(.*?)[:=]\s*([\d,.]+)/);
    if(m){ label = m[1]; numStr = m[2]; }
    if(!label){
      m = piece.match(/^([\d,.]+)\s*(?:km|units|cables)?\s+(.+)$/i);
      if(m){ numStr = m[1]; label = m[2]; }
    }
    if(!label){
      m = piece.match(/^(.*?)\s+([\d,.]+)\s*(?:km|units|cables)?$/i);
      if(m){ label = m[1]; numStr = m[2]; }
    }
    if(!label || numStr==null) return;
    const normLabel = label.toLowerCase().trim();
    if(/^(km|units|cables?)$/i.test(normLabel)) return; // bare unit, no field identity - leave for positional fallback
    const value = parseImportNumber(numStr);
    for(const entry of IT_SCOPE_LABEL_PATTERNS){
      if(entry.patterns.some(p=>p.test(normLabel))){
        if(result[entry.key]===undefined) result[entry.key] = value;
        break;
      }
    }
  });
  // positional fallback: if this blob has exactly our 13 known fields in order,
  // fill in anything a label couldn't identify (e.g. a bare "310 km" with no label at all)
  if(pieces.length === IT_SCOPE_FIELD_ORDER.length){
    IT_SCOPE_FIELD_ORDER.forEach((key, i)=>{
      if(result[key]===undefined){
        const m = pieces[i].match(/([\d,.]+)/);
        if(m) result[key] = parseImportNumber(m[1]);
      }
    });
  }
  return result;
}
function normalizeHeader(h){
  return String(h==null?"":h)
    .toLowerCase()
    .replace(/[#().,:_/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function mapHeaders(headerRow){
  return headerRow.map(h=>{
    const norm = normalizeHeader(h);
    if(!norm) return null;
    // exact match first
    for(const field in FIELD_ALIASES){
      if(FIELD_ALIASES[field].includes(norm)) return field;
    }
    // fuzzy: header contains an alias, or an alias contains the header, as whole words
    for(const field in FIELD_ALIASES){
      for(const alias of FIELD_ALIASES[field]){
        if(norm===alias) return field;
        if(norm.split(" ").includes(alias) ) return field;
        if((" "+norm+" ").includes(" "+alias+" ")) return field;
      }
    }
    return null;
  });
}
function rowsToRawObjects(headerMap, dataRows){
  const out = [];
  dataRows.forEach(row=>{
    if(!row || row.every(c=>c===undefined||c===null||String(c).trim()==="")) return;
    const obj = {};
    headerMap.forEach((field,idx)=>{ if(field) obj[field] = row[idx]; });
    out.push(obj);
  });
  return out;
}
function parseImportNumber(v){
  if(v==null || v==="") return 0;
  if(typeof v==="number") return isNaN(v) ? 0 : v;
  let s = String(v).trim();
  if(!s) return 0;
  const negative = /^\(.*\)$/.test(s);
  s = s.replace(/[(),]/g, "").replace(/[A-Za-z%$]/g, "").replace(/SAR/gi, "").trim();
  const n = parseFloat(s);
  if(isNaN(n)) return 0;
  return negative ? -n : n;
}
function excelSerialToDate(serial){
  const epoch = new Date(Date.UTC(1899,11,30));
  const d = new Date(epoch.getTime() + serial*86400000);
  return `${d.getUTCMonth()+1}/${d.getUTCDate()}/${d.getUTCFullYear()}`;
}
function parseSlashDate(s){
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(!m) return null;
  const a = parseInt(m[1],10), b = parseInt(m[2],10), year = parseInt(m[3],10);
  let day, month;
  if(a > 12){ day = a; month = b; }        // first number can't be a month -> it's the day
  else if(b > 12){ month = a; day = b; }   // second number can't be a month -> first is month (US-style)
  else { day = a; month = b; }             // ambiguous - assume day-first (international), the more common convention outside the US
  if(month<1 || month>12 || day<1 || day>31) return null;
  return `${month}/${day}/${year}`;
}
function parseImportDate(v){
  if(v==null || v==="") return "";
  if(typeof v==="number" && v>20000 && v<80000) return excelSerialToDate(v);
  if(v instanceof Date) return `${v.getMonth()+1}/${v.getDate()}/${v.getFullYear()}`;
  const s = String(v).trim();
  const slashParsed = parseSlashDate(s);
  if(slashParsed) return slashParsed;
  const parsed = new Date(s);
  if(!isNaN(parsed.getTime()) && /\d/.test(s)) return `${parsed.getMonth()+1}/${parsed.getDate()}/${parsed.getFullYear()}`;
  return s;
}
function normLocName(s){ return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,""); }
function findLocationByNameLoose(raw){
  if(!raw) return null;
  const target = normLocName(raw);
  if(!target) return null;
  const match = allLocationRecords().find(l=>normLocName(l.name)===target);
  return match ? match.name : null;
}
// "Riyadh-Al Kharj", "Abqaiq–Haradh", "Abqaiq to Jazan" → pipeline From/To
// Only treated as a route when BOTH sides match approved locations.
function splitPipelineLocation(raw){
  const s = String(raw||"").trim();
  if(!s) return null;
  const separators = [/\s+to\s+/i, /\s*[\u2013\u2014\u2192]\s*/, /\s*-\s*/];
  for(const sep of separators){
    const parts = s.split(sep);
    if(parts.length===2){
      const from = findLocationByNameLoose(parts[0]);
      const to = findLocationByNameLoose(parts[1]);
      if(from && to && from!==to) return {from, to};
    }
  }
  return null;
}
function validateImportRow(raw){
  const errors = [];
  const bi = String(raw.bi||"").trim();
  const name = String(raw.name||"").trim();
  const engineer = String(raw.engineer||"").trim();
  let stage = String(raw.stage||"Construction").trim();
  const stageMatch = STAGE_OPTIONS.find(s=>s.toLowerCase()===stage.toLowerCase());
  const projectStatus = normalizeProjectStatus(raw.projectStatus);
  const era = parseImportDate(raw.era);
  const erc = parseImportDate(raw.erc);
  const locationRaw = String(raw.location||"").trim();
  const fromRaw = String(raw.fromLocation||"").trim();
  const toRaw = String(raw.toLocation||"").trim();
  const saving = parseImportNumber(raw.saving);
  const avoidance = parseImportNumber(raw.avoidance);

  if(!bi) errors.push("Missing BI#");
  else if(RAW.some(r=>r.bi===bi)) errors.push("BI# already exists");
  if(!name) errors.push("Missing project name");
  if(!engineer) errors.push("Missing engineer");
  if(!era) errors.push("Missing ERA date");
  if(!erc) errors.push("Missing ERC date");
  if(!stageMatch) errors.push(`Unknown stage "${stage}" (defaulted to Construction)`);
  stage = stageMatch || "Construction";

  let location=null, fromLocation=null, toLocation=null;
  if(fromRaw && toRaw){
    const fromMatch = findLocationByNameLoose(fromRaw);
    const toMatch = findLocationByNameLoose(toRaw);
    if(!fromMatch) errors.push(`Unknown From location "${fromRaw}" \u2014 add it first under "Add a new location"`);
    if(!toMatch) errors.push(`Unknown To location "${toRaw}" \u2014 add it first under "Add a new location"`);
    fromLocation = fromMatch || fromRaw; toLocation = toMatch || toRaw;
  } else if(locationRaw){
    const pipeline = splitPipelineLocation(locationRaw);
    if(pipeline){
      fromLocation = pipeline.from;
      toLocation = pipeline.to;
    } else {
      const locMatch = findLocationByNameLoose(locationRaw);
      if(!locMatch) errors.push(`Unknown location "${locationRaw}" \u2014 add it first under "Add a new location"`);
      location = locMatch || locationRaw;
    }
  } else {
    errors.push("Missing location (or From/To)");
  }
  if(!saving) errors.push("Missing/invalid cost savings");
  if(!avoidance) errors.push("Missing/invalid cost avoidance");

  const combined = raw.itScopeBlob ? parseCombinedItScopeText(raw.itScopeBlob) : {};
  function eqField(fieldName){
    const direct = raw[fieldName];
    if(direct!=null && String(direct).trim()!==""){
      return parseImportNumber(direct);
    }
    return combined[fieldName] || 0;
  }

  const project = {
    bi, name, scope: String(raw.scope||"").trim(), engineer, stage, projectStatus, era, erc,
    location, fromLocation, toLocation, saving, avoidance,
    focs:eqField("focs"), focLength:eqField("focLength"), buildings:eqField("buildings"), dwdm:eqField("dwdm"),
    peRouters:eqField("peRouters"), switches:eqField("switches"), wifiAPs:eqField("wifiAPs"), users:eqField("users"),
    rectifiers:eqField("rectifiers"), generators:eqField("generators"), upss:eqField("upss"),
    radioRepeaters:eqField("radioRepeaters"), radioShelters:eqField("radioShelters"),
    radioTowers:eqField("radioTowers"), ipPhones:eqField("ipPhones"),
    analogPhones:eqField("analogPhones"), radioBaseStations:eqField("radioBaseStations")
  };
  return {project, errors};
}

async function parseExcelFile(file){
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, {type:"array"});
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, {header:1, raw:true, defval:""});
  return {headerRow: rows[0]||[], dataRows: rows.slice(1)};
}
async function parseWordFile(file){
  const buf = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({arrayBuffer:buf});
  const doc = new DOMParser().parseFromString(result.value, "text/html");
  const table = doc.querySelector("table");
  if(!table) throw new Error("No table found in the Word document. Bulk import needs the project data in a table.");
  const rows = [...table.querySelectorAll("tr")].map(tr=>[...tr.querySelectorAll("th,td")].map(td=>td.textContent.trim()));
  return {headerRow: rows[0]||[], dataRows: rows.slice(1)};
}
async function parsePdfFile(file){
  if(!window.pdfjsLib) throw new Error("PDF reader failed to load. Check your internet connection and try again.");
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({data:buf}).promise;
  const allLines = [];
  for(let p=1;p<=pdf.numPages;p++){
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const lineMap = new Map();
    content.items.forEach(item=>{
      const y = Math.round(item.transform[5]);
      if(!lineMap.has(y)) lineMap.set(y, []);
      lineMap.get(y).push(item);
    });
    [...lineMap.keys()].sort((a,b)=>b-a).forEach(y=>{
      const items = lineMap.get(y).sort((a,b)=>a.transform[4]-b.transform[4]);
      const lineText = items.map(i=>i.str).join(" ").trim();
      if(lineText) allLines.push(lineText);
    });
  }
  const rows = allLines.map(line=>line.split(/\s{2,}|\t/).map(s=>s.trim()).filter(s=>s!==""));
  return {headerRow: rows[0]||[], dataRows: rows.slice(1)};
}

document.getElementById("parseImportBtn").addEventListener("click", async ()=>{
  const errEl = document.getElementById("importError");
  const statusEl = document.getElementById("importStatus");
  errEl.textContent = ""; statusEl.textContent = "";
  const file = document.getElementById("importFileInput").files[0];
  if(!file){ errEl.textContent = "Choose a file first."; return; }
  statusEl.textContent = "Parsing " + file.name + "\u2026";
  try{
    const ext = file.name.split(".").pop().toLowerCase();
    let headerRow, dataRows;
    if(["xlsx","xls","csv"].includes(ext)) ({headerRow, dataRows} = await parseExcelFile(file));
    else if(ext==="docx") ({headerRow, dataRows} = await parseWordFile(file));
    else if(ext==="pdf") ({headerRow, dataRows} = await parsePdfFile(file));
    else throw new Error("Unsupported file type. Use .xlsx, .xls, .csv, .docx, or .pdf.");

    const headerMap = mapHeaders(headerRow);
    if(!headerMap.some(Boolean)){
      throw new Error("Couldn't recognize any column headers. The first row/line needs headers like BI#, Project Name, Engineer, Location, Cost Savings, Cost Avoidance, etc.");
    }
    const candidates = rowsToRawObjects(headerMap, dataRows).map(validateImportRow);
    if(candidates.length===0) throw new Error("No data rows found under the header row.");
    window.__importCandidates = candidates;
    renderImportPreview(candidates, ext);
    statusEl.textContent = `Parsed ${candidates.length} row(s) from ${file.name}.`;
  }catch(err){
    console.error(err);
    errEl.textContent = "Could not parse this file: " + err.message;
    statusEl.textContent = "";
  }
});

function renderImportPreview(candidates, ext){
  const wrap = document.getElementById("importPreviewWrap");
  const head = document.getElementById("importPreviewHead");
  const body = document.getElementById("importPreviewBody");
  const note = document.getElementById("importPreviewNote");
  const validCount = candidates.filter(c=>c.errors.length===0).length;
  note.textContent = `${validCount} of ${candidates.length} row(s) look valid and will be imported; rows with issues are flagged and skipped.` +
    (ext==="pdf" ? " PDF parsing is best-effort \u2014 please double-check flagged rows." : "");
  head.innerHTML = `<th class="nosort">Status</th><th class="nosort">BI#</th><th class="nosort">Name</th><th class="nosort">Location</th><th class="nosort">Saving</th><th class="nosort">Avoidance</th>`;
  body.innerHTML = candidates.map(c=>{
    const p = c.project;
    const ok = c.errors.length===0;
    const loc = p.location || (p.fromLocation && p.toLocation ? p.fromLocation+" \u2192 "+p.toLocation : "");
    const row1 = `<tr>
      <td>${ok
        ? `<span class="stage-pill" style="background:${ADDED_FOC_COLOR}22;color:${ADDED_FOC_COLOR}">OK</span>`
        : `<span class="stage-pill" style="background:${NEW_FOC_COLOR}22;color:${NEW_FOC_COLOR}">Issue</span>`}</td>
      <td class="mono">${esc(p.bi)}</td>
      <td>${esc(p.name)}</td>
      <td>${esc(loc)}</td>
      <td class="num-cell">${p.saving?fmtFull(p.saving):"\u2014"}</td>
      <td class="num-cell">${p.avoidance?fmtFull(p.avoidance):"\u2014"}</td>
    </tr>`;
    const row2 = !ok ? `<tr><td></td><td colspan="5" style="color:var(--rust);font-size:11px;padding-top:0;">${esc(c.errors.join("; "))}</td></tr>` : "";
    return row1 + row2;
  }).join("");
  wrap.style.display = "block";
}
document.getElementById("cancelImportBtn").addEventListener("click",()=>{
  document.getElementById("importPreviewWrap").style.display = "none";
  window.__importCandidates = null;
  document.getElementById("importFileInput").value = "";
  document.getElementById("importStatus").textContent = "";
});
document.getElementById("confirmImportBtn").addEventListener("click",()=>{
  const candidates = window.__importCandidates || [];
  const valid = candidates.filter(c=>c.errors.length===0);
  if(valid.length===0){ showToast("No valid rows to import.", "error"); return; }
  valid.forEach(c=>{
    const rec = Object.assign({}, c.project);
    enrichProject(rec);
    RAW.push(rec);
  });
  initFilterOptions();
  initFiberFilterOptions();
  document.getElementById("recordCountHdr").textContent = RAW.length;
  saveToStorage();
  render();
  renderFiberMap();
  document.getElementById("importPreviewWrap").style.display = "none";
  document.getElementById("importFileInput").value = "";
  window.__importCandidates = null;
  showToast(`${valid.length} project(s) imported and saved.`, "success");
});

function downloadImportTemplate(){
  const headers = [
    "BI#","Project Name","Scope","Engineer","Stage","Project Status","ERA","ERC",
    "Location","From Location","To Location","Cost Savings","Cost Avoidance",
    "FOCs","FOC Length (km)","Buildings","DWDM","PE Routers","Switches","Wi-Fi APs","Users",
    "Rectifiers","Generators","UPSs","Radio Repeaters","Radio Shelters","Radio Towers",
    "IP Phones","Analog Phones","Radio Base Stations"
  ];
  const sampleSingle = {
    "BI#": "BI-EXAMPLE-001",
    "Project Name": "Example City Project",
    "Scope": "General scope",
    "Engineer": "Engineer Name",
    "Stage": "Study",
    "Project Status": "Active",
    "ERA": "1/15/2026",
    "ERC": "6/30/2026",
    "Location": "Dhahran",
    "From Location": "",
    "To Location": "",
    "Cost Savings": 1000000,
    "Cost Avoidance": 500000,
    "FOCs": 0, "FOC Length (km)": 0, "Buildings": 0, "DWDM": 0, "PE Routers": 0, "Switches": 0,
    "Wi-Fi APs": 0, "Users": 0, "Rectifiers": 0, "Generators": 0, "UPSs": 0,
    "Radio Repeaters": 0, "Radio Shelters": 0, "Radio Towers": 0, "IP Phones": 0,
    "Analog Phones": 0, "Radio Base Stations": 0
  };
  const sampleRoute = {
    "BI#": "BI-EXAMPLE-002",
    "Project Name": "Example Pipeline Route",
    "Scope": "Pipeline communications",
    "Engineer": "Engineer Name",
    "Stage": "DBSP",
    "Project Status": "On Hold",
    "ERA": "2/1/2026",
    "ERC": "12/31/2026",
    "Location": "",
    "From Location": "Abqaiq",
    "To Location": "Dhahran",
    "Cost Savings": 2000000,
    "Cost Avoidance": 750000,
    "FOCs": 0, "FOC Length (km)": 0, "Buildings": 0, "DWDM": 0, "PE Routers": 0, "Switches": 0,
    "Wi-Fi APs": 0, "Users": 0, "Rectifiers": 0, "Generators": 0, "UPSs": 0,
    "Radio Repeaters": 0, "Radio Shelters": 0, "Radio Towers": 0, "IP Phones": 0,
    "Analog Phones": 0, "Radio Base Stations": 0
  };
  const notes = [
    {Field:"Stage values", Guidance:"Study, DBSP, PP, DD, Construction (in that order)"},
    {Field:"Project Status values", Guidance:"Active, On Hold, Completed"},
    {Field:"Single site", Guidance:"Fill Location; leave From/To blank"},
    {Field:"Pipeline route", Guidance:"Fill From Location and To Location; leave Location blank"},
    {Field:"Dates", Guidance:"Use m/d/yyyy (example: 1/15/2026)"},
    {Field:"Amounts", Guidance:"Cost Savings and Cost Avoidance are USD ($) numbers"},
    {Field:"Locations", Guidance:"Use approved location names from the dashboard list"}
  ];
  const wb = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet([sampleSingle, sampleRoute], {header:headers});
  XLSX.utils.book_append_sheet(wb, sheet, "Projects");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(notes), "Instructions");
  XLSX.writeFile(wb, "PCG_Projects_Import_Template.xlsx");
  showToast("Import template downloaded.", "success");
}
document.getElementById("downloadTemplateBtn").addEventListener("click", downloadImportTemplate);

/* ---------------- Init ---------------- */
initFilterOptions();
buildMapBase("mapSvg");
buildMapBase("fiberMapSvg");
buildOverviewLegend();
buildFiberLegend();
loadFromStorage();
initFilterOptions();
initFiberFilterOptions();
document.getElementById("recordCountHdr").textContent = RAW.length;
render();
renderFiberMap();

