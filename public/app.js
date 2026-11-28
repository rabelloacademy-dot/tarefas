const STORAGE_KEY = 'tarefas_app_v1';
const GOALS_KEY = 'tarefas_goals_v1';
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let goals = JSON.parse(localStorage.getItem(GOALS_KEY) || '[]');
let range = 'day';
let view = 'dashboard';

const $ = id => document.getElementById(id);
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
function saveGoals(){ localStorage.setItem(GOALS_KEY, JSON.stringify(goals)); }

function today(){ return new Date().toISOString().slice(0,10); }
function weekStart(d){ const dt=new Date(d); const day=dt.getDay(); dt.setDate(dt.getDate()-day); return dt.toISOString().slice(0,10); }
function monthKey(d){ return d.slice(0,7); }
function yearKey(d){ return d.slice(0,4); }

function inRange(t, r){
  const d = t.date; const now = today();
  if(r==='day') return d === now;
  if(r==='week') return weekStart(d) === weekStart(now);
  if(r==='month') return monthKey(d) === monthKey(now);
  if(r==='year') return yearKey(d) === yearKey(now);
  return true;
}

function addTask(){
  const title = $('t-title').value.trim();
  if(!title) return;
  tasks.push({
    id: Date.now(), title, desc: $('t-desc').value.trim(),
    cat: $('t-cat').value, goalId: $('t-goal').value || null,
    date: $('t-date').value || today(), done: false, order: tasks.length
  });
  save();
  $('t-title').value=''; $('t-desc').value='';
  render();
}

function toggle(id){ const t = tasks.find(x=>x.id===id); if(t){ t.done = !t.done; save(); render(); } }
function remove(id){ tasks = tasks.filter(x=>x.id!==id); save(); render(); }

function renderKPIs(list){
  const total = list.length, done = list.filter(t=>t.done).length, pend = total - done;
  $('kpi-total').textContent = total;
  $('kpi-done').textContent = done;
  $('kpi-pend').textContent = pend;
  $('kpi-rate').textContent = (total ? Math.round(done/total*100) : 0) + '%';
}

let barChart, donutChart, lineChart, catChart, goalsChart;

function renderCharts(list){
  const days = [];
  for(let i=6;i>=0;i--){ const d = new Date(); d.setDate(d.getDate()-i); days.push(d.toISOString().slice(0,10)); }
  const doneByDay = days.map(d => tasks.filter(t=>t.date===d && t.done).length);
  const pendByDay = days.map(d => tasks.filter(t=>t.date===d && !t.done).length);
  const labels = days.map(d => d.slice(5));

  if(barChart) barChart.destroy();
  barChart = new Chart($('chart-bar'), {
    type:'bar',
    data:{ labels, datasets:[
      {label:'Concluídas', data:doneByDay, backgroundColor:'#34d399', borderRadius:6},
      {label:'Pendentes', data:pendByDay, backgroundColor:'#fbbf24', borderRadius:6}
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:'#94a3b8'}}},scales:{x:{ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}},y:{ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}}}}
  });

  const done = list.filter(t=>t.done).length, pend = list.length - done;
  if(donutChart) donutChart.destroy();
  donutChart = new Chart($('chart-donut'), {
    type:'doughnut',
    data:{ labels:['Concluídas','Pendentes'], datasets:[{data:[done,pend],backgroundColor:['#34d399','#fbbf24'],borderWidth:0}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'70%',plugins:{legend:{position:'bottom',labels:{color:'#94a3b8'}}}}
  });
}

function renderList(list){
  const ul = $('task-list'); ul.innerHTML = '';
  const sorted = [...list].sort((a,b)=> (a.order||0)-(b.order||0));
  const catF = $('f-cat').value, stF = $('f-status').value;
  const filtered = sorted.filter(t=>{
    if(catF!=='all' && t.cat!==catF) return false;
    if(stF==='pend' && t.done) return false;
    if(stF==='done' && !t.done) return false;
    return true;
  });
  filtered.forEach((t,i)=>{
    const goal = goals.find(g=>g.id===t.goalId);
    const li = document.createElement('li');
    li.className = 'task-item' + (t.done?' done':'');
    li.innerHTML = `
      <div class="step">${i+1}</div>
      <div class="task-info">
        <div class="title">${escape(t.title)}</div>
        ${t.desc?`<div class="desc">${escape(t.desc)}</div>`:''}
        <div class="meta">
          <span class="badge cat">${t.cat}</span>
          ${goal?`<span class="badge cat" style="background:rgba(167,139,250,.15);color:#a78bfa">🎯 ${escape(goal.title)}</span>`:''}
          <span>📅 ${t.date}</span>
        </div>
      </div>
      <div class="task-actions">
        <button title="Concluir" onclick="toggle(${t.id})">${t.done?'↩':'✓'}</button>
        <button title="Excluir" onclick="remove(${t.id})">🗑</button>
      </div>`;
    ul.appendChild(li);
  });
  $('empty').classList.toggle('show', filtered.length===0);
}

function escape(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function renderMetrics(){
  const now = today();
  const week = tasks.filter(t=>weekStart(t.date)===weekStart(now));
  const month = tasks.filter(t=>monthKey(t.date)===monthKey(now));
  const year = tasks.filter(t=>yearKey(t.date)===yearKey(now));
  $('m-day').textContent = tasks.filter(t=>t.date===now && t.done).length + '/' + tasks.filter(t=>t.date===now).length;
  $('m-week').textContent = week.filter(t=>t.done).length + '/' + week.length;
  $('m-month').textContent = month.filter(t=>t.done).length + '/' + month.length;
  $('m-year').textContent = year.filter(t=>t.done).length + '/' + year.length;

  const months = ['01','02','03','04','05','06','07','08','09','10','11','12'];
  const yr = yearKey(now);
  const donePerMonth = months.map(m => tasks.filter(t=>t.date.startsWith(yr+'-'+m) && t.done).length);
  const totalPerMonth = months.map(m => tasks.filter(t=>t.date.startsWith(yr+'-'+m)).length);
  if(lineChart) lineChart.destroy();
  lineChart = new Chart($('chart-line'), {
    type:'line',
    data:{ labels:months, datasets:[
      {label:'Concluídas', data:donePerMonth, borderColor:'#34d399', tension:.3, fill:true, backgroundColor:'rgba(52,211,153,.1)', pointBackgroundColor:'#34d399', pointRadius:4},
      {label:'Total', data:totalPerMonth, borderColor:'#7c5cff', tension:.3, fill:false, pointBackgroundColor:'#a78bfa', pointRadius:4}
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:'#94a3b8'}}},scales:{x:{ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}},y:{ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}}}}
  });

  const cats = ['Trabalho','Pessoal','Saúde','Estudos','Casa'];
  const catDone = cats.map(c => tasks.filter(t=>t.cat===c && t.done).length);
  const catTot = cats.map(c => tasks.filter(t=>t.cat===c).length);
  if(catChart) catChart.destroy();
  catChart = new Chart($('chart-cat'), {
    type:'bar',
    data:{ labels:cats, datasets:[
      {label:'Concluídas', data:catDone, backgroundColor:'#34d399', borderRadius:6},
      {label:'Total', data:catTot, backgroundColor:'#a78bfa', borderRadius:6}
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:'#94a3b8'}}},scales:{x:{ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}},y:{ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}}}}
  });
}

function goalStats(g){
  const linked = tasks.filter(t=>t.goalId===g.id);
  const done = linked.filter(t=>t.done).length;
  const total = linked.length;
  const pct = g.target ? Math.min(100, Math.round(done/g.target*100)) : (total?Math.round(done/total*100):0);
  return {done, total, pct};
}

function renderGoals(){
  const wrap = $('goals-list'); wrap.innerHTML = '';
  if(goals.length===0){
    wrap.innerHTML = '<div class="empty show">Nenhuma meta cadastrada.</div>';
  }
  const order = {curto:0, medio:1, longo:2};
  const sorted = [...goals].sort((a,b)=> (order[a.horizon]-order[b.horizon]) || (a.date||'').localeCompare(b.date||''));
  sorted.forEach(g=>{
    const s = goalStats(g);
    const card = document.createElement('div');
    card.className = 'goal-card';
    const horizonLabel = {curto:'Curto', medio:'Médio', longo:'Longo'}[g.horizon] || g.horizon;
    card.innerHTML = `
      <div class="goal-head">
        <span class="goal-title">${escape(g.title)}</span>
        <span class="goal-horizon ${g.horizon}">${horizonLabel}</span>
      </div>
      <div class="goal-meta">🎯 ${g.target} tarefas · 📅 ${g.date||'sem prazo'}</div>
      <div class="progress-bar"><div class="progress-fill" style="width:${s.pct}%"></div></div>
      <div class="goal-stats"><span>${s.done}/${g.target} tarefas</span><span>${s.pct}%</span></div>
      <div class="goal-actions"><button class="del" onclick="delGoal(${g.id})">Excluir meta</button></div>`;
    wrap.appendChild(card);
  });

  // goals progress chart
  const labels = sorted.map(g=>g.title);
  const pcts = sorted.map(g=>goalStats(g).pct);
  if(goalsChart) goalsChart.destroy();
  goalsChart = new Chart($('chart-goals'), {
    type:'bar',
    data:{ labels, datasets:[{label:'Progresso (%)', data:pcts, backgroundColor:'#7c5cff', borderRadius:6}]},
    options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{min:0,max:100,ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}},y:{ticks:{color:'#94a3b8'},grid:{color:'rgba(255,255,255,.05)'}}}}
  });
}

function addGoal(){
  const title = $('g-title').value.trim();
  if(!title) return;
  goals.push({
    id: Date.now(), title,
    horizon: $('g-horizon').value,
    target: Math.max(1, parseInt($('g-target').value)||1),
    date: $('g-date').value || null
  });
  saveGoals();
  $('g-title').value=''; $('g-target').value='';
  populateGoalSelect();
  render();
}
function delGoal(id){
  goals = goals.filter(g=>g.id!==id);
  tasks.forEach(t=>{ if(t.goalId===id) t.goalId=null; });
  saveGoals(); save();
  populateGoalSelect();
  render();
}

function populateGoalSelect(){
  const sel = $('t-goal');
  sel.innerHTML = '<option value="">Sem meta</option>';
  goals.forEach(g=>{
    const o = document.createElement('option');
    o.value = g.id;
    o.textContent = g.title + ' (' + g.horizon + ')';
    sel.appendChild(o);
  });
}

function exportPDF(){
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  let y = 20;
  const addLine = (txt, size=11, bold=false) => {
    doc.setFontSize(size);
    doc.setFont(undefined, bold?'bold':'normal');
    doc.text(txt, 14, y);
    y += size*0.6;
  };
  addLine('Relatório de Tarefas e Metas', 18, true);
  addLine('Gerado em ' + new Date().toLocaleString('pt-BR'), 10);
  y += 4;

  // Metrics
  addLine('Métricas por Período', 14, true);
  const now = today();
  addLine('Hoje: ' + $('m-day').textContent + ' tarefas concluídas');
  addLine('Semana: ' + $('m-week').textContent);
  addLine('Mês: ' + $('m-month').textContent);
  addLine('Ano: ' + $('m-year').textContent);
  y += 4;

  // Goals
  addLine('Metas', 14, true);
  if(goals.length===0) addLine('Nenhuma meta cadastrada.');
  goals.forEach(g=>{
    const s = goalStats(g);
    const hl = {curto:'Curto', medio:'Médio', longo:'Longo'}[g.horizon];
    addLine(`• ${g.title} [${hl}] — ${s.done}/${g.target} tarefas (${s.pct}%) — prazo ${g.date||'sem prazo'}`, 11);
  });
  y += 4;

  // Tasks
  addLine('Tarefas (período: ' + range + ')', 14, true);
  const list = tasks.filter(t=>inRange(t,range)).sort((a,b)=>(a.order||0)-(b.order||0));
  if(list.length===0) addLine('Nenhuma tarefa.');
  list.forEach((t,i)=>{
    const goal = goals.find(g=>g.id===t.goalId);
    const extra = goal ? ' [meta: ' + goal.title + ']' : '';
    addLine(`${i+1}. ${t.done?'✓':'○'} ${t.title} (${t.cat}, ${t.date})${extra}`, 10);
  });

  doc.save('relatorio-tarefas-' + now + '.pdf');
}

function render(){
  const list = tasks.filter(t=>inRange(t,range));
  renderKPIs(list);
  renderCharts(list);
  renderList(list);
  renderMetrics();
  renderGoals();
  const isMetrics = view==='metrics';
  const isGoals = view==='goals';
  document.querySelector('main').style.display = (isMetrics||isGoals)?'none':'block';
  $('metrics-view').classList.toggle('hidden', !isMetrics);
  $('goals-view').classList.toggle('hidden', !isGoals);
}

// events
$('btn-add').addEventListener('click', addTask);
$('btn-goal').addEventListener('click', addGoal);
$('btn-export').addEventListener('click', exportPDF);
document.querySelectorAll('.rng').forEach(b=>b.addEventListener('click', e=>{
  document.querySelectorAll('.rng').forEach(x=>x.classList.remove('active'));
  e.target.classList.add('active');
  range = e.target.dataset.range;
  render();
}));
document.querySelectorAll('.nav[data-view]').forEach(b=>b.addEventListener('click', e=>{
  document.querySelectorAll('.nav').forEach(x=>x.classList.remove('active'));
  e.target.classList.add('active');
  view = e.target.dataset.view;
  render();
}));
$('f-cat').addEventListener('change', render);
$('f-status').addEventListener('change', render);
$('t-date').value = today();
$('g-date').value = today();
populateGoalSelect();

if('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}

render();