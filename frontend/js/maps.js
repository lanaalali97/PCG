/* SVG map projection, zoom, overview map */
const MAP_W = 600, MAP_H = 500;
function projectXY(lon,lat){
  const x = (lon-33)/24*MAP_W;
  const y = (33.5-lat)/19*MAP_H;
  return [x,y];
}
const SILHOUETTE_PTS = [
  [34.5,29],[36,27],[37,24],[39,21],[41.5,18],[43,17],[44,16.5],[46.5,17.3],
  [49,18.5],[52,19],[55,22],[56,24],[55.5,25],[51.6,24.7],[51,26.5],[50,28],
  [48.5,29.5],[47,31],[42,32],[38,31.5],[35,29.5]
];
function buildMapBase(svgId){
  const svg = document.getElementById(svgId);
  const pathD = SILHOUETTE_PTS.map((p,i)=>{
    const [x,y]=projectXY(p[0],p[1]);
    return (i===0?"M":"L")+x.toFixed(1)+","+y.toFixed(1);
  }).join(" ")+" Z";
  let gridLines = "";
  for(let gx=0;gx<=MAP_W;gx+=60){ gridLines += `<line x1="${gx}" y1="0" x2="${gx}" y2="${MAP_H}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>`; }
  for(let gy=0;gy<=MAP_H;gy+=60){ gridLines += `<line x1="0" y1="${gy}" x2="${MAP_W}" y2="${gy}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>`; }
  svg.innerHTML = `
    <defs>
      <marker id="arrow-${svgId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/>
      </marker>
    </defs>
    <g class="zoom-content">
      <g class="gridLayer">${gridLines}</g>
      <path d="${pathD}" fill="rgba(63,169,162,0.055)" stroke="rgba(63,169,162,0.35)" stroke-width="1.3" stroke-dasharray="3,3"/>
      <g class="routeLayer"></g>
      <g class="pinLayer"></g>
    </g>
  `;
  initMapZoom(svgId);
}

const mapZoomState = {};
function initMapZoom(svgId){
  const svg = document.getElementById(svgId);
  mapZoomState[svgId] = {scale:1, x:0, y:0};
  let dragging = false, lastX=0, lastY=0;

  function screenDeltaToSVG(dxPix, dyPix){
    const rect = svg.getBoundingClientRect();
    const factor = MAP_W / rect.width;
    return [dxPix*factor, dyPix*factor];
  }

  svg.addEventListener("wheel",(e)=>{
    e.preventDefault();
    const state = mapZoomState[svgId];
    const factor = e.deltaY < 0 ? 1.18 : 1/1.18;
    const newScale = Math.min(6, Math.max(1, state.scale*factor));
    const rect = svg.getBoundingClientRect();
    const scaleFactor = MAP_W/rect.width;
    const cursorX = (e.clientX-rect.left)*scaleFactor;
    const cursorY = (e.clientY-rect.top)*scaleFactor;
    const contentX = (cursorX - state.x)/state.scale;
    const contentY = (cursorY - state.y)/state.scale;
    state.scale = newScale;
    state.x = cursorX - contentX*newScale;
    state.y = cursorY - contentY*newScale;
    updateMapTransform(svgId);
  }, {passive:false});

  svg.addEventListener("mousedown",(e)=>{
    if(e.target.closest(".pin, .route-line, .foc-line, .manual-foc-line")) return;
    dragging = true; lastX=e.clientX; lastY=e.clientY;
    svg.classList.add("dragging");
  });
  window.addEventListener("mousemove",(e)=>{
    if(!dragging) return;
    const state = mapZoomState[svgId];
    const [dx,dy] = screenDeltaToSVG(e.clientX-lastX, e.clientY-lastY);
    state.x += dx; state.y += dy;
    lastX = e.clientX; lastY = e.clientY;
    updateMapTransform(svgId);
  });
  window.addEventListener("mouseup",()=>{ dragging=false; svg.classList.remove("dragging"); });

  /* touch support: one-finger pan, two-finger pinch-zoom */
  let pinching = false, pinchStartDist = 0, pinchStartScale = 1;
  function touchDist(t1,t2){
    return Math.hypot(t1.clientX-t2.clientX, t1.clientY-t2.clientY);
  }
  function touchMid(t1,t2,rect){
    const scaleFactor = MAP_W/rect.width;
    return [((t1.clientX+t2.clientX)/2-rect.left)*scaleFactor, ((t1.clientY+t2.clientY)/2-rect.top)*scaleFactor];
  }
  svg.addEventListener("touchstart",(e)=>{
    if(e.touches.length===1){
      const t = e.touches[0];
      if(t.target.closest(".pin, .route-line, .foc-line, .manual-foc-line")) return;
      dragging = true; lastX=t.clientX; lastY=t.clientY;
    } else if(e.touches.length===2){
      dragging = false;
      pinching = true;
      pinchStartDist = touchDist(e.touches[0], e.touches[1]);
      pinchStartScale = mapZoomState[svgId].scale;
    }
  }, {passive:true});
  svg.addEventListener("touchmove",(e)=>{
    if(pinching && e.touches.length===2){
      e.preventDefault();
      const state = mapZoomState[svgId];
      const rect = svg.getBoundingClientRect();
      const newDist = touchDist(e.touches[0], e.touches[1]);
      const newScale = Math.min(6, Math.max(1, pinchStartScale * (newDist/pinchStartDist)));
      const [midX, midY] = touchMid(e.touches[0], e.touches[1], rect);
      const contentX = (midX - state.x)/state.scale;
      const contentY = (midY - state.y)/state.scale;
      state.scale = newScale;
      state.x = midX - contentX*newScale;
      state.y = midY - contentY*newScale;
      updateMapTransform(svgId);
    } else if(dragging && e.touches.length===1){
      e.preventDefault();
      const t = e.touches[0];
      const state = mapZoomState[svgId];
      const [dx,dy] = screenDeltaToSVG(t.clientX-lastX, t.clientY-lastY);
      state.x += dx; state.y += dy;
      lastX = t.clientX; lastY = t.clientY;
      updateMapTransform(svgId);
    }
  }, {passive:false});
  svg.addEventListener("touchend",(e)=>{
    if(e.touches.length<2) pinching = false;
    if(e.touches.length===0) dragging = false;
  });
  svg.addEventListener("touchcancel",()=>{ dragging=false; pinching=false; });
}
function updateMapTransform(svgId){
  const state = mapZoomState[svgId];
  const g = document.querySelector("#"+svgId+" .zoom-content");
  if(g) g.setAttribute("transform", `translate(${state.x},${state.y}) scale(${state.scale})`);
}
function zoomMap(svgId, factor){
  const state = mapZoomState[svgId];
  const cx = MAP_W/2, cy = MAP_H/2;
  const newScale = Math.min(6, Math.max(1, state.scale*factor));
  const contentX = (cx - state.x)/state.scale;
  const contentY = (cy - state.y)/state.scale;
  state.scale = newScale;
  state.x = cx - contentX*newScale;
  state.y = cy - contentY*newScale;
  updateMapTransform(svgId);
}
function resetMapZoom(svgId){
  mapZoomState[svgId] = {scale:1, x:0, y:0};
  updateMapTransform(svgId);
}

function straightPathD(x1,y1,x2,y2){
  return `M ${x1.toFixed(1)},${y1.toFixed(1)} L ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

function routeLineSVG(svgId, x1,y1,x2,y2, color, idx){
  const d = straightPathD(x1,y1,x2,y2);
  return `<g class="route-line" data-idx="${idx}">
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="8,6" opacity="0.9"></path>
    <path d="${d}" fill="none" stroke="transparent" stroke-width="14"/>
  </g>`;
}

/* ---------------- Overview map ---------------- */
function buildOverviewLegend(){
  const el = document.getElementById("overviewLegend");
  if(!el) return;
  el.innerHTML = ZONE_ORDER.map(z=>`<span><i style="background:${ZONE_COLOR[z]}"></i>${z}</span>`).join("") +
    `<span><span class="line-swatch" style="background:${ROUTE_COLORS[0]};border-top:2px dashed ${ROUTE_COLORS[0]};background:none;"></span>Pipeline route</span>`;
}

function renderOverviewMap(data){
  const svg = document.getElementById("mapSvg");
  if(!svg) return;
  if(!svg.querySelector(".pinLayer")) buildMapBase("mapSvg");
  const pinLayer = svg.querySelector(".pinLayer");
  const routeLayer = svg.querySelector(".routeLayer");
  if(!pinLayer || !routeLayer) return;
  pinLayer.innerHTML = "";
  routeLayer.innerHTML = "";
  const tooltip = document.getElementById("mapTooltip");

  const byLoc = {};
  RAW.forEach(r=>{
    projectLocations(r).forEach(loc=>{
      if(!byLoc[loc]) byLoc[loc] = {location:loc, zone: zoneOf(loc), benefit:0, count:0, saving:0, avoidance:0};
    });
  });
  CUSTOM_LOCATIONS.forEach(l=>{
    if(!byLoc[l.name]) byLoc[l.name] = {location:l.name, zone: l.area, benefit:0, count:0, saving:0, avoidance:0};
  });
  data.forEach(r=>{
    projectLocations(r).forEach(loc=>{
      byLoc[loc].benefit += r.benefit / projectLocations(r).length;
      byLoc[loc].count += 1;
      byLoc[loc].saving += r.saving / projectLocations(r).length;
      byLoc[loc].avoidance += r.avoidance / projectLocations(r).length;
    });
  });

  const maxBenefit = Math.max(...Object.values(byLoc).map(l=>l.benefit||0), 1);

  let routeIdx = 0;
  data.filter(r=>r.isPipeline).forEach(r=>{
    const c1 = coordsOf(r.fromLocation), c2 = coordsOf(r.toLocation);
    if(!c1 || !c2) return;
    const [x1,y1] = projectXY(c1[0],c1[1]);
    const [x2,y2] = projectXY(c2[0],c2[1]);
    const color = ROUTE_COLORS[routeIdx % ROUTE_COLORS.length];
    routeIdx++;
    routeLayer.insertAdjacentHTML("beforeend", routeLineSVG("mapSvg", x1,y1,x2,y2, color, r.bi));
  });

  Object.values(byLoc).forEach(loc=>{
    const coords = coordsOf(loc.location);
    if(!coords) return;
    const [x,y] = projectXY(coords[0], coords[1]);
    const active = loc.count>0;
    const r = active ? 3.2 : 2.2;
    const color = ZONE_COLOR[loc.zone];
    const opacity = active ? 1 : 0.18;

    const g = document.createElementNS("http://www.w3.org/2000/svg","g");
    g.setAttribute("class","pin");
    g.setAttribute("opacity", opacity);
    g.innerHTML = `
      <circle class="core" cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#0B1B27" stroke-width="0.8"/>
      <text class="pin-label" x="${x}" y="${y+r+11}" text-anchor="middle">${loc.location}</text>
    `;
    g.addEventListener("mouseenter",()=>{
      if(!active) return;
      tooltip.innerHTML = `
        <div class="tt-title">${loc.location} &middot; ${loc.zone}</div>
        <div class="tt-row"><span>Projects</span><b>${loc.count}</b></div>
        <div class="tt-row"><span>Saving</span><b>${fmtMoney(loc.saving)}</b></div>
        <div class="tt-row"><span>Avoidance</span><b>${fmtMoney(loc.avoidance)}</b></div>
        `;
      tooltip.style.opacity = 1;
    });
    g.addEventListener("mousemove",(e)=>{
      const rect = svg.parentElement.getBoundingClientRect();
      tooltip.style.left = (e.clientX-rect.left+14)+"px";
      tooltip.style.top = (e.clientY-rect.top+10)+"px";
    });
    g.addEventListener("mouseleave",()=>{ tooltip.style.opacity = 0; });
    g.addEventListener("click",()=>{
      if(!active) return;
      filters.location = filters.location===loc.location ? "" : loc.location;
      render();
    });
    pinLayer.appendChild(g);
  });
}

/* ---------------- Table ---------------- */
