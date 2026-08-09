/* Shared configuration, colors, formatters */
const ZONE_COLOR = {
  "Southern Area":"#3FA9A2","Northern Area":"#5B8DEF","Western Region":"#D7A85B",
  "Central Region":"#C4694C","Central Area":"#9B7FD4","Off Shore":"#7F9CB0"
};
const ZONE_ORDER = ["Southern Area","Northern Area","Western Region","Central Region","Central Area","Off Shore"];
const ROUTE_COLORS = ["#D7A85B","#5B8DEF","#3FA9A2","#C4694C","#9B7FD4","#E0607E","#57C4E5"];
const FOC_NETWORK_COLOR = "#38BDF8";
const ADDED_FOC_COLOR = "#34D399";
const NEW_FOC_COLOR = "#D7A85B";
const ZONE_HUB = {
  "Southern Area":"Abqaiq","Northern Area":"Jubail","Western Region":"Jeddah",
  "Central Region":"Riyadh","Central Area":"Dhahran","Off Shore":"Mishaab"
};


const STAGE_COLOR = {Study:"#9B7FD4",DBSP:"#7F9CB0",PP:"#D7A85B",DD:"#C4694C",Construction:"#3FA9A2"};
const STAGE_OPTIONS = ["Study","DBSP","PP","DD","Construction"];
const STATUS_OPTIONS = ["Active","On Hold","Completed"];
const STATUS_COLOR = {Active:"#3FA9A2","On Hold":"#D7A85B",Completed:"#7F9CB0"};
const CHART_BAR_COLOR = {
  engineer: "#3FA9A2",
  saving: "#D7A85B",
  avoidance: "#C4694C"
};
const fmtMoney = v => "SAR " + (v/1000000).toFixed(2).replace(/\.00$/,"") + "MM";
const fmtFull = v => "SAR " + v.toLocaleString();
const fmtNum = v => (v||0).toLocaleString();
function esc(s){ return String(s==null?"":s).replace(/"/g,"&quot;"); }
function normalizeProjectStatus(v){
  const raw = String(v||"").trim().toLowerCase().replace(/[_-]+/g," ");
  if(raw==="on hold" || raw==="onhold" || raw==="hold") return "On Hold";
  if(raw==="completed" || raw==="complete" || raw==="done") return "Completed";
  if(raw==="active") return "Active";
  return "Active";
}
const EQUIPMENT_FIELDS = [
  {key:"peRouters", label:"PE Routers", unit:"units", color:"#2F6FD1", icon:"router"},
  {key:"switches", label:"Switches", unit:"units", color:"#7B5FC7", icon:"switch"},
  {key:"wifiAPs", label:"Wi-Fi Access Points", unit:"units", color:"#2E9E4F", icon:"wifi"},
  {key:"users", label:"Users", unit:"", color:"#3FA9A2", icon:"users"},
  {key:"rectifiers", label:"Rectifiers", unit:"units", color:"#D98A2B", icon:"rectifier"},
  {key:"generators", label:"Generators", unit:"units", color:"#4C9A4C", icon:"generator"},
  {key:"upss", label:"UPSs", unit:"units", color:"#2F7FD1", icon:"ups"},
  {key:"radioRepeaters", label:"Indoor Radio Repeaters", unit:"units", color:"#D14C4C", icon:"repeater"},
  {key:"radioShelters", label:"Radio Shelters", unit:"units", color:"#3FA9A2", icon:"shelter"},
  {key:"radioTowers", label:"Radio Towers", unit:"units", color:"#D7A85B", icon:"tower"},
  {key:"ipPhones", label:"IP Phones", unit:"units", color:"#5B8DEF", icon:"ipphone"},
  {key:"analogPhones", label:"Analog Phones", unit:"units", color:"#9B7FD4", icon:"analogphone"},
  {key:"radioBaseStations", label:"Radio Base Stations", unit:"units", color:"#E0607E", icon:"basestation"}
];
const SUMMARY_FIELDS = [
  {key:"focs", label:"Total FOCs", unit:"cables", icon:"focs"},
  {key:"focLength", label:"FOC Length", unit:"km", icon:"foclength"},
  {key:"buildings", label:"Buildings", unit:"", icon:"buildings"},
  {key:"dwdm", label:"DWDM", unit:"units", icon:"dwdm"}
];
const ICONS = {
  projects:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="13" width="7" height="7" rx="1"/><rect x="14" y="13" width="7" height="7" rx="1"/></svg>',
  router:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="8" rx="2"/><circle cx="8" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="1.1" fill="currentColor" stroke="none"/><path d="M12 8V5M9 5h6"/></svg>',
  switch:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="2"/><circle cx="6" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1" fill="currentColor" stroke="none"/></svg>',
  wifi:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9a12 12 0 0116 0"/><path d="M7 13a7.5 7.5 0 0110 0"/><circle cx="12" cy="18" r="1.6" fill="currentColor" stroke="none"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c2.6.4 4.5 2.7 4.5 5.3"/></svg>',
  rectifier:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9v3M7.5 10.5h3"/><path d="M13.5 10.5h3"/></svg>',
  generator:'<img class="equip-img-icon" src="assets/icon-generator.png" alt="Generator" width="28" height="28">',
  ups:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="17" rx="2"/><path d="M13 7l-3 5h3l-2 5"/></svg>',
  repeater:'<img class="equip-img-icon" src="assets/icon-radio-repeater.png" alt="Indoor Radio Repeater" width="28" height="28">',
  shelter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-6 8 6"/><path d="M6 10v9h12v-9"/><rect x="10.5" y="14" width="3" height="5"/></svg>',
  focs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7c4 0 4 4 8 4s4-4 8-4"/><path d="M3 13c4 0 4 4 8 4s4-4 8-4"/></svg>',
  foclength:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18"/><path d="M6 9v6M10 9v6M14 9v6M18 9v6"/></svg>',
  buildings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="7" height="12"/><rect x="13" y="4" width="7" height="17"/><path d="M7 12h.01M7 15h.01M7 18h.01M16 7h.01M16 10h.01M16 13h.01M16 16h.01"/></svg>',
  dwdm:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h3l2-7 3 14 3-10 2 6h3l2-3h4"/></svg>',
  tower:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4"/><path d="M9 21l3-14 3 14"/><path d="M10 16h4"/><path d="M8.5 5.5a5 5 0 017 0"/><path d="M6.5 3.5a8 8 0 0111 0"/></svg>',
  ipphone:'<img class="equip-img-icon" src="assets/icon-ip-phone.png" alt="IP Phone" width="28" height="28">',
  analogphone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8c0-1.5 3.6-3 8-3s8 1.5 8 3v2.5c0 .8-.7 1.5-1.5 1.4l-3-.4a1.4 1.4 0 01-1.2-1.2l-.2-1.3a11 11 0 00-4.2 0l-.2 1.3c-.1.6-.6 1.1-1.2 1.2l-3 .4C4.7 12 4 11.3 4 10.5z"/><rect x="9" y="14" width="6" height="6" rx="1"/></svg>',
  basestation:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="10" width="6" height="11" rx="1"/><path d="M12 10V7"/><circle cx="12" cy="6" r="1.2" fill="currentColor" stroke="none"/><path d="M8.5 4.5a5 5 0 017 0"/><path d="M6.5 2.5a8 8 0 0111 0"/></svg>'
};

