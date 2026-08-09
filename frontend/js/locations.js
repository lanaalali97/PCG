/* Approved locations + index helpers */
const MASTER_LOCATIONS = [
  {id:"abqaiq",name:'Abqaiq',area:"Southern Area",latitude:25.93,longitude:49.67},
  {id:"ain-dar",name:'Ain Dar',area:"Southern Area",latitude:26.15,longitude:49.35},
  {id:"al-udayliyah",name:'Al Udayliyah',area:"Southern Area",latitude:25.32,longitude:49.09},
  {id:"haradh",name:'Haradh',area:"Southern Area",latitude:24.18,longitude:49.15},
  {id:"shedgum",name:'Shedgum',area:"Southern Area",latitude:25.35,longitude:49.35},
  {id:"al-ahsa",name:'Al Ahsa',area:"Southern Area",latitude:25.39,longitude:49.59},
  {id:"jafurah",name:'Jafurah',area:"Southern Area",latitude:24.6,longitude:49.5},
  {id:"shaibah",name:'Shaybah',area:"Southern Area",latitude:22.5,longitude:53.85},
  {id:"hawiyah",name:'Hawiyah',area:"Southern Area",latitude:24.87,longitude:49.3},
  {id:"uthmaniyah",name:'Uthmaniyah',area:"Southern Area",latitude:25.1,longitude:49.35},
  {id:"ghawar",name:'Ghawar',area:"Southern Area",latitude:25.35,longitude:49.5},
  {id:"hasbah",name:'Hasbah',area:"Southern Area",latitude:27.05,longitude:49.9},
  {id:"hurmaliyah",name:'Hurmaliyah',area:"Southern Area",latitude:25.8,longitude:48.85},
  {id:"ras-tanura",name:'Ras Tanura',area:"Northern Area",latitude:26.64,longitude:50.17},
  {id:"as-saffaniyah",name:'As Saffaniyah',area:"Northern Area",latitude:28.2,longitude:48.75},
  {id:"jubail",name:'Jubail',area:"Northern Area",latitude:27.0,longitude:49.61},
  {id:"ras-alkhair",name:'Ras AlKhair',area:"Northern Area",latitude:27.53,longitude:49.75},
  {id:"fadhili",name:'Fadhili',area:"Northern Area",latitude:27.05,longitude:49.05},
  {id:"wasit",name:'Wasit',area:"Northern Area",latitude:26.9,longitude:49.35},
  {id:"juaymah",name:'Ju\'aymah',area:"Northern Area",latitude:26.75,longitude:50.05},
  {id:"marjan",name:'Marjan',area:"Northern Area",latitude:27.2,longitude:50.1},
  {id:"karan",name:'Karan',area:"Northern Area",latitude:27.55,longitude:49.85},
  {id:"manifa",name:'Manifa',area:"Northern Area",latitude:27.85,longitude:49.05},
  {id:"abu-safah",name:'Abu Safah',area:"Northern Area",latitude:27.05,longitude:50.2},
  {id:"zuluf",name:'Zuluf',area:"Northern Area",latitude:28.1,longitude:48.85},
  {id:"khursaniyah",name:'Khursaniyah',area:"Northern Area",latitude:27.2,longitude:49.2},
  {id:"tanajib",name:'Tanajib',area:"Northern Area",latitude:27.85,longitude:48.95},
  {id:"khafji",name:'Khafji',area:"Northern Area",latitude:28.43,longitude:48.51},
  {id:"qatif",name:'Qatif',area:"Northern Area",latitude:26.57,longitude:50.0},
  {id:"yanbu",name:'Yanbu',area:"Western Region",latitude:24.09,longitude:38.06},
  {id:"rabigh",name:'Rabigh',area:"Western Region",latitude:22.8,longitude:39.03},
  {id:"jeddah",name:'Jeddah',area:"Western Region",latitude:21.49,longitude:39.19},
  {id:"madinah",name:'Madinah',area:"Western Region",latitude:24.47,longitude:39.61},
  {id:"duba",name:'Duba',area:"Western Region",latitude:27.35,longitude:35.69},
  {id:"tabuk",name:'Tabuk',area:"Western Region",latitude:28.38,longitude:36.57},
  {id:"najran",name:'Najran',area:"Western Region",latitude:17.49,longitude:44.13},
  {id:"jazan",name:'Jazan',area:"Western Region",latitude:16.89,longitude:42.55},
  {id:"abha",name:'Abha',area:"Western Region",latitude:18.22,longitude:42.51},
  {id:"riyadh",name:'Riyadh',area:"Central Region",latitude:24.71,longitude:46.72},
  {id:"qassim",name:'Qassim',area:"Central Region",latitude:26.33,longitude:43.98},
  {id:"hail",name:'Hail',area:"Central Region",latitude:27.52,longitude:41.69},
  {id:"khurais",name:'Khurais',area:"Central Region",latitude:25.09,longitude:48.36},
  {id:"al-kharj",name:'Al Kharj',area:"Central Region",latitude:24.15,longitude:47.3},
  {id:"turaif",name:'Turaif',area:"Central Region",latitude:31.68,longitude:38.66},
  {id:"hawtah",name:'Hawtah',area:"Central Region",latitude:23.55,longitude:47.0},
  {id:"rumah",name:'Rumah',area:"Central Region",latitude:25.55,longitude:47.15},
  {id:"dhahran",name:'Dhahran',area:"Central Area",latitude:26.28,longitude:50.15},
  {id:"dammam",name:'Dammam',area:"Central Area",latitude:26.43,longitude:50.1},
  {id:"khobar",name:'Khobar',area:"Central Area",latitude:26.28,longitude:50.21},
  {id:"mishaab",name:'Mishaab',area:"Off Shore",latitude:28.1,longitude:48.62},
];

let CUSTOM_LOCATIONS = [];
function allLocationRecords(){ return MASTER_LOCATIONS.concat(CUSTOM_LOCATIONS); }

const LOC_BY_ID = {};
const LOC_BY_NAME = {};
function rebuildLocationIndex(){
  Object.keys(LOC_BY_ID).forEach(k=>delete LOC_BY_ID[k]);
  Object.keys(LOC_BY_NAME).forEach(k=>delete LOC_BY_NAME[k]);
  allLocationRecords().forEach(l=>{ LOC_BY_ID[l.id] = l; LOC_BY_NAME[l.name] = l; });
}
rebuildLocationIndex();

function idToName(id){ const l = LOC_BY_ID[id]; return l ? l.name : null; }
function nameToId(name){ const l = LOC_BY_NAME[name]; return l ? l.id : ""; }
function coordsOf(name){ const l = LOC_BY_NAME[name]; return l ? [l.longitude, l.latitude] : null; }
function locationOptionsHTML(selectedId){
  return '<option value="">-- select location --</option>' + allLocationRecords().map(l=>
    `<option value="${l.id}" ${l.id===selectedId?"selected":""}>${l.name} (${l.area})${l.approximate?" \u2248":""}</option>`
  ).join("");
}
function getRouteArea(fromLocationId, toLocationId){
  const from = LOC_BY_ID[fromLocationId];
  const to = LOC_BY_ID[toLocationId];
  if(!from || !to) return "";
  if(from.area === to.area) return from.area;
  return `${from.area} to ${to.area}`;
}
function zoneCentroid(zone){
  const pts = MASTER_LOCATIONS.filter(l=>l.area===zone);
  if(!pts.length) return [24.7, 46.7];
  const avgLat = pts.reduce((s,p)=>s+p.latitude,0)/pts.length;
  const avgLon = pts.reduce((s,p)=>s+p.longitude,0)/pts.length;
  return [avgLat, avgLon];
}
function addCustomLocation(name, area, lat, lon){
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
  const id = "custom-" + slug + "-" + Date.now();
  let latitude, longitude, approximate;
  if(lat!=null && lon!=null && !isNaN(lat) && !isNaN(lon)){
    latitude = lat; longitude = lon; approximate = false;
  } else {
    const [cLat,cLon] = zoneCentroid(area);
    latitude = cLat + (Math.random()-0.5)*0.6;
    longitude = cLon + (Math.random()-0.5)*0.6;
    approximate = true;
  }
  const rec = {id, name, area, latitude, longitude, approximate};
  CUSTOM_LOCATIONS.push(rec);
  rebuildLocationIndex();
  return rec;
}


function zoneOf(city){ const l = LOC_BY_NAME[city]; return l ? l.area : "Central Area"; }

function enrichProject(p){
  if(p.fromLocation && p.toLocation){
    p.isPipeline = true;
    p.location = p.fromLocation + " to " + p.toLocation;
  } else {
    p.isPipeline = false;
    p.fromLocation = null;
    p.toLocation = null;
  }
  const zFrom = zoneOf(p.isPipeline ? p.fromLocation : p.location);
  const zTo = p.isPipeline ? zoneOf(p.toLocation) : zFrom;
  p.zoneFrom = zFrom;
  p.zoneTo = zTo;
  p.areaLabel = zFrom===zTo ? zFrom : (zFrom + " to " + zTo);
  p.routeLabel = p.isPipeline ? (p.fromLocation + " → " + p.toLocation) : p.location;
  p.benefit = (p.saving||0) + (p.avoidance||0);
  p.projectStatus = normalizeProjectStatus(p.projectStatus);
  return p;
}
function enrichAll(){ RAW.forEach(enrichProject); }
