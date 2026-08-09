/* Chart.js visualizations */
if(window.ChartDataLabels) Chart.register(ChartDataLabels);
let areaDoughnutChart, engineerChart, savingByYearChart, avoidanceByYearChart, stageChart, statusChart;
function renderAreaDoughnut(data){
  const counts = {};
  ZONE_ORDER.forEach(z=>{ counts[z] = 0; });
  data.forEach(r=>{ counts[r.zoneFrom] = (counts[r.zoneFrom]||0) + 1; });
  const zonesWithData = ZONE_ORDER.filter(z=>counts[z]>0);
  const labels = zonesWithData.length ? zonesWithData : ZONE_ORDER;
  const values = labels.map(z=>counts[z]||0);
  const colors = labels.map(z=>ZONE_COLOR[z]);
  const total = values.reduce((a,b)=>a+b,0) || 1;
  const legend = document.getElementById("legendAreaDoughnut");
  legend.innerHTML = labels.map((z,i)=>`
    <span class="area-legend-item">
      <i style="background:${colors[i]}"></i>
      <b class="area-legend-count">${values[i]}</b>
      <span class="area-legend-name">${z}</span>
      <span class="area-legend-pct">${Math.round(values[i]/total*100)}%</span>
    </span>`).join("");
  const ctx = document.getElementById("areaDoughnutChart");
  if(areaDoughnutChart) areaDoughnutChart.destroy();
  areaDoughnutChart = new Chart(ctx, {
    type:"doughnut",
    data:{labels, datasets:[{data:values, backgroundColor:colors, borderColor:"#11283A", borderWidth:3}]},
    options:{responsive:true, maintainAspectRatio:false, cutout:"58%",
      layout:{padding:36},
      plugins:{legend:{display:false},
        datalabels:{
          display:(ctx)=>ctx.dataset.data[ctx.dataIndex] > 0,
          anchor:"end",
          align:"end",
          offset:8,
          clamp:true,
          color:(ctx)=>colors[ctx.dataIndex] || "#EAF2F6",
          font:{family:"Inter", weight:"600", size:10.5},
          textAlign:"center",
          formatter:(v, ctx)=>{
            const name = labels[ctx.dataIndex] || "";
            return name + "\n" + v;
          }
        },
        tooltip:{callbacks:{label:(c)=>c.label+": "+c.parsed+" project"+(c.parsed===1?"":"s")}}}}
  });
}

function renderEngineerChart(data){
  const counts = {};
  data.forEach(r=>{ counts[r.engineer] = (counts[r.engineer]||0) + 1; });
  const entries = Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  const labels = entries.map(e=>e[0]);
  const values = entries.map(e=>e[1]);
  const ctx = document.getElementById("engineerChart");
  if(engineerChart) engineerChart.destroy();
  engineerChart = new Chart(ctx, {
    type:"bar",
    data:{labels, datasets:[{data:values, backgroundColor:CHART_BAR_COLOR.engineer, borderRadius:4, maxBarThickness:40}]},
    options:{responsive:true, maintainAspectRatio:false,
      layout:{padding:{top:22}},
      scales:{
        x:{ticks:{color:"#EAF2F6",font:{family:"Inter",size:11}},grid:{display:false}},
        y:{beginAtZero:true,ticks:{color:"#8CA6B4",precision:0,font:{family:"JetBrains Mono",size:10.5}},grid:{color:"rgba(255,255,255,0.06)"}}
      },
      plugins:{legend:{display:false},
        datalabels:{display:true,anchor:"end",align:"top",color:"#EAF2F6",font:{family:"JetBrains Mono",weight:"600",size:11},formatter:(v)=>v},
        tooltip:{callbacks:{label:(c)=>c.parsed.y+" project"+(c.parsed.y===1?"":"s")}}}}
  });
}

function renderStageChart(data){
  const counts = {};
  data.forEach(r=>{ counts[r.stage] = (counts[r.stage]||0) + 1; });
  const stagesWithData = STAGE_OPTIONS.filter(s=>counts[s]>0);
  const labels = stagesWithData.length ? stagesWithData : STAGE_OPTIONS;
  const values = labels.map(s=>counts[s]||0);
  const colors = labels.map(s=>STAGE_COLOR[s] || "#7F9CB0");
  const total = values.reduce((a,b)=>a+b,0) || 1;
  const legend = document.getElementById("legendStageDoughnut");
  legend.innerHTML = labels.map((s,i)=>`
    <span class="area-legend-item">
      <i style="background:${colors[i]}"></i>
      <b class="area-legend-count">${values[i]}</b>
      <span class="area-legend-name">${s}</span>
      <span class="area-legend-pct">${Math.round(values[i]/total*100)}%</span>
    </span>`).join("");
  const ctx = document.getElementById("stageChart");
  if(stageChart) stageChart.destroy();
  stageChart = new Chart(ctx, {
    type:"doughnut",
    data:{labels, datasets:[{data:values, backgroundColor:colors, borderColor:"#11283A", borderWidth:3}]},
    options:{responsive:true, maintainAspectRatio:false, cutout:"58%",
      layout:{padding:36},
      plugins:{legend:{display:false},
        datalabels:{
          display:(ctx)=>ctx.dataset.data[ctx.dataIndex] > 0,
          anchor:"end",
          align:"end",
          offset:8,
          clamp:true,
          color:(ctx)=>colors[ctx.dataIndex] || "#EAF2F6",
          font:{family:"Inter", weight:"600", size:10.5},
          textAlign:"center",
          formatter:(v, ctx)=>{
            const name = labels[ctx.dataIndex] || "";
            return name + "\n" + v;
          }
        },
        tooltip:{callbacks:{label:(c)=>c.label+": "+c.parsed+" project"+(c.parsed===1?"":"s")}}}}
  });
}

function renderStatusChart(data){
  const counts = {};
  STATUS_OPTIONS.forEach(s=>{ counts[s] = 0; });
  data.forEach(r=>{
    const status = normalizeProjectStatus(r.projectStatus);
    counts[status] = (counts[status]||0) + 1;
  });
  const labels = STATUS_OPTIONS.filter(s=>counts[s]>0);
  const chartLabels = labels.length ? labels : STATUS_OPTIONS;
  const values = chartLabels.map(s=>counts[s]||0);
  const colors = chartLabels.map(s=>STATUS_COLOR[s] || "#7F9CB0");
  const total = values.reduce((a,b)=>a+b,0) || 1;
  const legend = document.getElementById("legendStatusDoughnut");
  if(legend){
    legend.innerHTML = chartLabels.map((s,i)=>`
      <span class="area-legend-item">
        <i style="background:${colors[i]}"></i>
        <b class="area-legend-count">${values[i]}</b>
        <span class="area-legend-name">${s}</span>
        <span class="area-legend-pct">${Math.round(values[i]/total*100)}%</span>
      </span>`).join("");
  }
  const ctx = document.getElementById("statusChart");
  if(!ctx) return;
  if(statusChart) statusChart.destroy();
  statusChart = new Chart(ctx, {
    type:"doughnut",
    data:{labels:chartLabels, datasets:[{data:values, backgroundColor:colors, borderColor:"#11283A", borderWidth:3}]},
    options:{responsive:true, maintainAspectRatio:false, cutout:"58%",
      layout:{padding:36},
      plugins:{legend:{display:false},
        datalabels:{
          display:(c)=>c.dataset.data[c.dataIndex] > 0,
          anchor:"end",
          align:"end",
          offset:8,
          clamp:true,
          color:(c)=>colors[c.dataIndex] || "#EAF2F6",
          font:{family:"Inter", weight:"600", size:10.5},
          textAlign:"center",
          formatter:(v, c)=>{
            const name = chartLabels[c.dataIndex] || "";
            return name + "\n" + v;
          }
        },
        tooltip:{callbacks:{label:(c)=>c.label+": "+c.parsed+" project"+(c.parsed===1?"":"s")}}}}
  });
}

function yearOfEra(era){
  const m = String(era||"").match(/(19|20)\d{2}/);
  return m ? m[0] : "Unknown";
}
function sumsByYear(data, field){
  const sums = {};
  data.forEach(r=>{
    const y = yearOfEra(r.era);
    sums[y] = (sums[y]||0) + (r[field]||0);
  });
  const labels = Object.keys(sums).sort();
  return {labels, values: labels.map(y=>sums[y])};
}
function renderSavingByYearChart(data){
  const {labels, values} = sumsByYear(data, "saving");
  const ctx = document.getElementById("savingByYearChart");
  if(savingByYearChart) savingByYearChart.destroy();
  savingByYearChart = new Chart(ctx, {
    type:"bar",
    data:{labels, datasets:[{data:values, backgroundColor:CHART_BAR_COLOR.saving, borderRadius:4, maxBarThickness:48}]},
    options:{responsive:true, maintainAspectRatio:false,
      layout:{padding:{top:22}},
      scales:{
        x:{ticks:{color:"#EAF2F6",font:{family:"Inter",size:11}},grid:{display:false}},
        y:{beginAtZero:true,ticks:{color:"#8CA6B4",callback:(v)=>fmtMoney(v),font:{family:"JetBrains Mono",size:10}},grid:{color:"rgba(255,255,255,0.06)"}}
      },
      plugins:{legend:{display:false},
        datalabels:{display:true,anchor:"end",align:"top",color:"#EAF2F6",font:{family:"JetBrains Mono",weight:"600",size:10.5},formatter:(v)=>fmtMoney(v)},
        tooltip:{callbacks:{label:(c)=>fmtMoney(c.parsed.y)}}}}
  });
}
function renderAvoidanceByYearChart(data){
  const {labels, values} = sumsByYear(data, "avoidance");
  const ctx = document.getElementById("avoidanceByYearChart");
  if(avoidanceByYearChart) avoidanceByYearChart.destroy();
  avoidanceByYearChart = new Chart(ctx, {
    type:"bar",
    data:{labels, datasets:[{data:values, backgroundColor:CHART_BAR_COLOR.avoidance, borderRadius:4, maxBarThickness:48}]},
    options:{responsive:true, maintainAspectRatio:false,
      layout:{padding:{top:22}},
      scales:{
        x:{ticks:{color:"#EAF2F6",font:{family:"Inter",size:11}},grid:{display:false}},
        y:{beginAtZero:true,ticks:{color:"#8CA6B4",callback:(v)=>fmtMoney(v),font:{family:"JetBrains Mono",size:10}},grid:{color:"rgba(255,255,255,0.06)"}}
      },
      plugins:{legend:{display:false},
        datalabels:{display:true,anchor:"end",align:"top",color:"#EAF2F6",font:{family:"JetBrains Mono",weight:"600",size:10.5},formatter:(v)=>fmtMoney(v)},
        tooltip:{callbacks:{label:(c)=>fmtMoney(c.parsed.y)}}}}
  });
}
