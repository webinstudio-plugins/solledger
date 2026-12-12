const byId = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const put = (id, value) => { byId(id).textContent = value; };
const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const finite = Number.isFinite;
const fmt = (value, digits = 1) => finite(value)
  ? value.toLocaleString('en-US', { maximumFractionDigits: digits }) : '—';
const compactFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
const compact = value => finite(value) ? compactFormat.format(value) : '—';
const dollars = value => finite(value) ? '$' + fmt(value, 2) : '—';
const money = value => finite(value) ? (value < 0 ? '−$' : '$') + compact(Math.abs(value)) : '—';
const pct = (value, signed = false) => finite(value)
  ? (signed && value > 0 ? '+' : '') + fmt(value, 2) + '%' : '—';
const tone = value => value < 0 ? 'neg' : value > 0 ? 'pos' : '';
const widget = document.body.classList.contains('widget');
const topics = { treasury: 'Corporate treasuries', survival: 'Launchpad liquidity', sectors: 'Sector rotation' };
const requested = new URLSearchParams(location.search).get('widget');
const kind = Object.hasOwn(topics, requested) ? requested : 'treasury';
const state = { data: null, price: null, live: true, filter: 'all', sort: 'holdings', ascending: false };
const ink = { blue: '#1e40af', red: '#b91c1c', teal: '#0f766e', grid: '#e4ded3', stone: '#938e82' };
const copyIcon = '<svg class="copy-icon" aria-hidden="true" viewBox="0 0 16 16"><path d="M5.5 4.5V2h8v9h-2.5"/><rect x="2" y="5" width="8" height="9" rx=".6"/></svg>';

function drawIllustration() {
  // The engraved ledger is a conceptual illustration, independent of market observations.
  const slats = 'M46 40H118L105 58H33ZM33 69H105L118 87H46ZM46 98H118L105 116H33Z';
  function slab(y, top) {
    const left = y + 71, front = y + 142;
    const sides = `M37 ${left}l165 71v12L37 ${left + 12}z M202 ${front}l165 -71v12l-165 71z`;
    const holes = [[9,9],[155,9],[9,155],[155,155]].map(([x,y]) =>
      `<circle cx="${x}" cy="${y}" r="2.4" fill="#e4dccb"/><path d="M${x-1.4} ${y}h2.8"/>`).join('');
    return `<g stroke="#4a453b" stroke-linejoin="round"><path d="${sides}" fill="#d6cdbc"/><path d="${sides}" fill="url(#edge)"/>
      <path d="M38 ${left + 9}l164 70.5 164 -70.5" fill="none" stroke="#716c60"/>
      <g transform="matrix(1 .43 -1 .43 202 ${y})"><rect width="165" height="165" fill="#f4efe4"/><rect x="3" y="3" width="159" height="159" fill="url(#engrave)"/>
      <rect x="6" y="6" width="153" height="153" fill="none"/><rect x="13" y="13" width="139" height="139" fill="none" stroke-width=".7"/>
      ${top ? `<rect x="18" y="18" width="129" height="129" fill="#efe8d9"/><rect x="22" y="22" width="121" height="121" fill="url(#fine)"/>
      <g transform="translate(7 5)"><path d="${slats}" transform="translate(2 3)" fill="#aaa08e"/><path d="${slats}" fill="#49463e"/><path d="${slats}" fill="url(#mark-hatch)"/></g>` : ''}
      ${holes}</g></g>`;
  }
  byId('illustration').innerHTML = `<svg viewBox="0 0 412 286" role="img" aria-label="Engraved illustration of three ledger plates with the Solana mark on the upper plate">
    <defs>
      <pattern id="fine" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0v3" stroke="#b9af9b" stroke-width=".6"/></pattern>
      <pattern id="edge" width="3" height="4" patternUnits="userSpaceOnUse"><path d="M0 4l2 -4" stroke="#655d4f" stroke-width=".75"/></pattern>
      <pattern id="engrave" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5l5 -5" stroke="#bbae97" stroke-width=".85"/></pattern>
      <pattern id="mark-hatch" width="3" height="4" patternUnits="userSpaceOnUse"><path d="M0 0v4" stroke="#e4d9c5" stroke-width="1.05"/></pattern>
      <pattern id="graph" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 2V0h2" fill="none" stroke="#b8afa0" stroke-width=".8"/></pattern>
    </defs>
    <rect x="8" y="9" width="396" height="263" fill="url(#graph)"/>
    <g stroke="#b1a897" stroke-width=".7" fill="none"><path d="M15 177l213 92 164 -71 M22 191l200 -87 171 74 M42 205l194 -84 M65 215l195 -84 M94 226l192 -83 M120 237l192 -83 M147 248l192 -83 M176 260l192 -83"/></g>
    <g fill="none" stroke="#a46a51" stroke-dasharray="3 4" stroke-width=".8"><path d="M37 86v106m165 -38v117M367 85v105M202 8v99"/></g>
    ${slab(99,false)}${slab(60,false)}${slab(18,true)}
    <g stroke="#98644d" fill="none" stroke-width=".9"><path d="M17 14h9m-4.5 -4.5v9 M389 257h9m-4.5 -4.5v9 M312 55l31 -19h31 M316 201l23 15h37"/><circle cx="312" cy="55" r="1.7"/><circle cx="316" cy="201" r="1.7"/></g>
    <g fill="#895c49" font-family="Georgia,serif" font-size="11" font-style="italic"><text x="362" y="32">a.</text><text x="362" y="212">b.</text></g></svg>`;
}

function emptyChart(el, message) {
  el.innerHTML = '<p class="empty">' + esc(message) + '</p>';
}
function chartText(x, y, value, type = '', anchor = 'start') {
  return `<text x="${x}" y="${y}" class="${type}" text-anchor="${anchor}">${esc(value)}</text>`;
}
function line(x1, y1, x2, y2, color = ink.grid, width = 1) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"/>`;
}
function bar(x, y, width, height, color) {
  return `<rect x="${x}" y="${y}" width="${Math.max(0,width)}" height="${height}" fill="${color}"/>`;
}
function svg(el, width, height, title, body) {
  el.innerHTML = `<svg role="img" aria-label="${esc(title)}" viewBox="0 0 ${width} ${height}"><title>${esc(title)}</title>${body}</svg>`;
}
function chartWidth(el) { return Math.max(210, Math.floor(el.clientWidth)); }
function axisMax(value) {
  if (!(value > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1,1.5,2,2.5,3,4,5,6,8,10].find(n => n * power >= value) * power;
}
function valued(company) {
  const value = state.live ? company.currentUsd : company.holdings * state.price;
  const pnl = company.costBasisDisclosed ? value - company.entryUsd : null;
  return { ...company, value, pnl, pnlPct: company.costBasisDisclosed ? pnl / company.entryUsd * 100 : null };
}
function treasuryChart(el) {
  const rows = state.data.treasury.companies.slice().sort((a,b) => b.holdings - a.holdings).slice(0,10).map(valued);
  if (!rows.length) return emptyChart(el,'No corporate holdings in this edition.');
  const w = chartWidth(el), right = w - 64, max = axisMax(Math.max(...rows.map(r => Math.max(r.value, r.entryUsd || 0))));
  const step = widget ? 33 : 38, h = rows.length * step + 24;
  const x = n => 2 + (right - 2) * n / max;
  let body = '';
  for (const frac of [0,.5,1]) {
    const pos = x(max * frac);
    body += line(pos,4,pos,h-19) + chartText(pos,h-4,money(frac*max),'axis',frac ? 'middle' : 'start');
  }
  rows.forEach((r,i) => {
    const y = i*step + 13;
    body += chartText(2,y,r.name) + bar(2,y+5,x(r.value)-2,9,ink.blue)
      + chartText(w-1,y+14,money(r.value),'figure','end');
    if (r.costBasisDisclosed) body += line(x(r.entryUsd),y+2,x(r.entryUsd),y+17,r.pnl < 0 ? ink.red : ink.teal,2.5);
  });
  svg(el,w,h,'Largest SOL holdings by value. Vertical markers show disclosed purchase costs.',body);
}
function liquidityChart(el, venues = false) {
  const {cohorts,byVenue,thresholds} = state.data.survival;
  const rows = venues ? byVenue.map(r => [r.venue,r]) :
    [['Fresh launches (<24h)',cohorts.fresh24h],['7–14 days',cohorts.week1to2],['14–30 days',cohorts.week2to4]];
  if (!rows.length) return emptyChart(el,'No venues in this sample.');
  const w = chartWidth(el), end = venues ? w-55 : w-92, step = 43, h = 28+step*rows.length;
  let body = chartText(1,10,'Share ≥'+money(thresholds.liquidReserveUsd),'column');
  if (!venues) body += chartText(w-1,10,'Median reserve','column','end');
  rows.forEach(([label,r],i) => {
    const y = i*step+32, rate = r.sampleSize ? r.liquidRatePct : null;
    body += chartText(1,y,label+' · n='+fmt(r.sampleSize))
      + bar(1,y+6,end-2,6,'#edeae3') + bar(1,y+6,(end-2)*(rate ?? 0)/100,6,ink.teal)
      + chartText(end+5,y+13,pct(rate),'figure');
    if (!venues) body += chartText(w-1,y,money(r.sampleSize ? r.medianReserveUsd : null),'figure','end');
  });
  body += chartText(1,h-2,'0%','axis') + chartText(end,h-2,'100%','axis','end');
  svg(el,w,h,venues ? 'Share of liquid pools by venue' : 'Liquid pool share and median reserve by pool age',body);
}
function sectorChart(el) {
  const rows = [...state.data.narratives.sectors].sort((a,b) => b.turnoverPct-a.turnoverPct);
  if (!rows.length) return emptyChart(el,'No sectors in this edition.');
  const w = chartWidth(el), half = w*.5, end = w-2, span = half-14;
  const center = half+span*.5+7, step = 43, h = rows.length*step+28;
  const vmax = axisMax(Math.max(...rows.map(r => r.turnoverPct)));
  const cmax = axisMax(Math.max(...rows.map(r => Math.abs(r.change24hPct))));
  let body = chartText(0,10,'24h turnover','column') + chartText(end,10,'24h market cap change','column','end');
  rows.forEach((r,i) => {
    const y = 31+i*step, delta = (span*.5)*r.change24hPct/cmax;
    body += chartText(0,y,r.name) + chartText(half-8,y+14,pct(r.turnoverPct),'figure','end')
      + bar(0,y+7,(half-66)*r.turnoverPct/vmax,7,ink.blue)
      + line(half+7,y+10,end,y+10) + line(center,y+2,center,y+18,ink.stone)
      + bar(center+Math.min(delta,0),y+7,Math.abs(delta),7,delta < 0 ? ink.red : ink.teal)
      + chartText(end,y,pct(r.change24hPct,true),'figure','end');
  });
  body += chartText(0,h-2,'0','axis') + chartText(half-66,h-2,pct(vmax),'axis','end')
    + chartText(half+7,h-2,pct(-cmax),'axis') + chartText(center,h-2,'0','axis','middle')
    + chartText(end,h-2,pct(cmax,true),'axis','end');
  svg(el,w,h,'Sector turnover and diverging 24-hour change in market cap',body);
}
function renderCharts() {
  if (!state.data) return;
  if (widget) {
    ({treasury:treasuryChart,survival:liquidityChart,sectors:sectorChart})[kind](byId('widget-chart'));
  } else {
    treasuryChart(byId('treasuryChart')); liquidityChart(byId('survivalChart'));
    liquidityChart(byId('venueChart'),true); sectorChart(byId('sectorChart'));
  }
}

const ledgerColumns = [
  ['name','Company'], ['symbol','Ticker'], ['country','Country'], ['holdings','SOL held'],
  ['supplyPct','% of supply'], ['avgCostUsd','Avg cost / SOL'], ['value','Current value'], ['pnl','Unrealized P&L']
];
function renderLedger() {
  const rows = state.data.treasury.companies.filter(c => state.filter === 'all' || c.costBasisDisclosed).map(valued);
  rows.sort((a,b) => {
    const x = a[state.sort], y = b[state.sort];
    if (x == null || y == null) return Number(x == null) - Number(y == null);
    const diff = typeof x === 'string' ? x.localeCompare(y) : x-y;
    return state.ascending ? diff : -diff;
  });
  const head = ledgerColumns.map(([key,title],i) => {
    const active = key === state.sort, direction = state.ascending ? 'ascending' : 'descending';
    const label = key === 'value' && !state.live ? 'Simulated value' : title;
    return `<th scope="col" class="${i>=3?'num':''}" aria-sort="${active?direction:'none'}"><button data-sort="${key}">${label} <span aria-hidden="true">${active?(state.ascending?'↑':'↓'):'↕'}</span></button></th>`;
  }).join('');
  const body = rows.map(r => `<tr><td>${esc(r.name)}</td><td class="ticker">${esc(r.symbol||'—')}</td><td>${esc(r.country||'—')}</td>
    <td class="num">${fmt(r.holdings,2)}</td><td class="num">${pct(r.supplyPct)}</td>
    <td class="num">${r.costBasisDisclosed ? dollars(r.avgCostUsd) : '<span class="muted">Not disclosed</span>'}</td>
    <td class="num" title="${dollars(r.value)}">${money(r.value)}</td><td class="num ${tone(r.pnl)}" title="${dollars(r.pnl)}">${money(r.pnl)}${r.costBasisDisclosed ? '<small>'+pct(r.pnlPct,true)+'</small>' : ''}</td></tr>`).join('');
  byId('ledger').innerHTML = `<table aria-label="Corporate holdings, cost basis and valuation"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  if (!rows.length) byId('ledger').insertAdjacentHTML('beforeend','<p class="empty">No companies match this view.</p>');
}
function renderTable(id, name, headers, rows) {
  byId(id).innerHTML = rows.length ? `<table aria-label="${esc(name)}"><thead><tr>${headers.map(h => '<th scope="col">'+esc(h)+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
    : '<p class="empty">No qualifying observations in this edition.</p>';
}
function overviewTables() {
  const pools = state.data.survival.breakoutSurvivors;
  renderTable('survivors','Breakout survivors',['Pool pair','Launchpad / DEX','Age','Liquidity','24h volume','24h change','Buy / sell flow','Explorer'],pools.map(p => {
    const buy = Math.max(0,Math.min(100,p.buyRatioPct));
    const flow = p.tx24h > 0 ? `<span class="flow"><i style="width:${buy}%"></i></span>${pct(buy)} buys` : 'No trades';
    const link = p.address ? `<a href="https://solscan.io/account/${encodeURIComponent(p.address)}" target="_blank" rel="noopener">Solscan ↗</a>` : '—';
    return `<tr><td>${esc(p.name)}</td><td>${esc(p.dexName||p.dexId)}</td><td class="num">${fmt(p.ageDays)}d</td><td class="num">${money(p.reserveUsd)}</td><td class="num">${money(p.vol24h)}</td><td class="num ${tone(p.change24h)}">${pct(p.change24h,true)}</td><td class="num">${flow}</td><td>${link}</td></tr>`;
  }));
  renderTable('sectors','Sector narratives',['Sector','Market cap','24h volume','Turnover velocity','24h market cap return'],state.data.narratives.sectors.map(s =>
    `<tr><td>${esc(s.name)}</td><td class="num">${money(s.marketCapUsd)}</td><td class="num">${money(s.volume24hUsd)}</td><td class="num">${pct(s.turnoverPct)}</td><td class="num ${tone(s.change24hPct)}">${pct(s.change24hPct,true)}</td></tr>`));
}

function scenarioPrice(key) {
  if (key === 'spot') return state.data.treasury.solSpotUsd;
  if (key === 'breakeven') {
    const d = state.data.treasury.disclosedSummary;
    return d.holdingsSol > 0 ? d.entryUsd / d.holdingsSol : 0;
  }
  return Number(key);
}
function renderScenario() {
  const d = state.data.treasury.disclosedSummary, price = state.price;
  const pnl = d.count ? (state.live ? d.pnlUsd : Math.round((d.holdingsSol * price - d.entryUsd) * 100) / 100) : null;
  byId('price').max = Math.ceil(Math.max(300, d.weightedAvgBreakevenSol, state.data.treasury.solSpotUsd));
  byId('price').min = Math.floor(Math.min(30, d.weightedAvgBreakevenSol || 30, state.data.treasury.solSpotUsd));
  const underwater = state.live ? d.underwaterCount : state.data.treasury.companies.filter(c => c.costBasisDisclosed && c.holdings*price<c.entryUsd).length;
  byId('price').value = price;
  put('price-output',dollars(price));
  put('scenario-pnl',money(pnl)); byId('scenario-pnl').className = tone(pnl);
  put('scenario-note',d.count ? pct(pnl/d.entryUsd*100,true)+' vs. cost · '+underwater+' of '+d.count+' below cost' : 'No disclosed cost basis in this edition.');
  all('[data-price]').forEach(el => {
    const key = el.dataset.price;
    el.setAttribute('aria-pressed',String(state.live ? key === 'spot' : key !== 'spot' && scenarioPrice(key) === price));
    if (key === 'breakeven') {
      el.disabled = !d.count;
      el.textContent = d.count ? 'Breakeven '+dollars(scenarioPrice(key)) : 'Breakeven';
    }
  });
  treasuryChart(byId('treasuryChart')); renderLedger();
}
function selectPrice(price,live) {
  state.price = price; state.live = live; renderScenario();
}
function insight(topic) {
  const {treasury:t,survival:s,narratives:n} = state.data, fresh = s.cohorts.fresh24h;
  if (topic === 'treasury') return t.companies.length
    ? `${t.top1Company} holds ${pct(t.top1SharePct)} of reported corporate SOL.` : 'No treasury holdings reported.';
  if (topic === 'survival') return fresh.sampleSize
    ? `${fresh.liquidCount} of ${fresh.sampleSize} fresh pools clear ${money(s.thresholds.liquidReserveUsd)} in liquidity.` : 'No fresh pools in this edition.';
  return n.highestVelocity ? `${n.highestVelocity.name} leads turnover at ${pct(n.highestVelocity.turnoverPct)} of market cap in 24 hours.` : 'No sector observations in this edition.';
}
function renderWidget() {
  put('widget-date',state.data.editorial.dateStr+' · UTC');
  put('widget-title',insight(kind));
  put('widget-note',({
    treasury:'Top corporate holders by live USD value. Vertical ticks show disclosed purchase costs.',
    survival:'Liquidity by age group. Each row represents a separate pool sample.',
    sectors:'Daily volume / market cap and 24-hour market cap change by sector.'
  })[kind]);
  renderCharts();
}
function updateSharing() {
  const {editorial,provenance} = state.data;
  byId('thread').innerHTML = editorial.xThread.map((p,i) =>
    `<li><p>${esc(p)}</p><button data-post="${i}" aria-label="Copy post ${i+1}">Copy</button></li>`).join('');
  put('markdown',editorial.newsletterMarkdown);
  byId('provenance').innerHTML = provenance.map(p =>
    `<li><code>${esc(p.endpoint)}</code><time datetime="${esc(p.fetchedAt)}">${esc(p.fetchedAt.replace('T',' ').replace('Z',' UTC'))} · ${p.cached ? 'cached' : 'fetched'}</time></li>`).join('');
}
function renderDispatch() {
  const {editorial:e,market:m,treasury:t,survival:s,narratives:n} = state.data;
  const d = t.disclosedSummary, f = s.cohorts.fresh24h;
  document.body.classList.add('live');
  put('edition','Live edition · '+e.dateStr);
  put('spot','SOL '+dollars(m.solSpotUsd)+' ('+pct(m.solChange24h,true)+')');
  byId('spot').className = tone(m.solChange24h);
  put('headline',e.leadHeadline); byId('headline').classList.add('populated');
  put('dek',e.leadDek); put('article-date',e.dateStr+' · UTC');
  byId('stat-hold').innerHTML = compact(t.totalHoldingsSol)+' <small>SOL</small>';
  put('note-hold',t.companyCount+' public firms · '+pct(t.supplyDominancePct)+' of supply');
  put('stat-pnl',money(d.count ? d.pnlUsd : null)); byId('stat-pnl').className = tone(d.pnlUsd);
  put('note-pnl',d.count ? pct(d.pnlPct,true)+' across '+d.count+' disclosing firms' : 'No disclosed cost basis');
  put('stat-fresh',pct(f.sampleSize ? f.liquidRatePct : null));
  put('note-fresh',f.liquidCount+' of '+f.sampleSize+' pools ≥'+money(s.thresholds.liquidReserveUsd));
  put('stat-sector',n.highestVelocity?.name ?? '—');
  put('note-sector',n.highestVelocity ? pct(n.highestVelocity.turnoverPct)+' daily turnover' : 'No sector observations');
  put('treasury-dek',insight('treasury')+' Reprice the holdings of '+t.companyCount+' public firms below.');
  put('survival-dek',insight('survival')+' Compare the newest launches with volume-ranked samples of older pools.');
  put('narrative-dek',insight('sectors'));
  document.querySelector('[data-filter="all"]').textContent = 'All '+t.companyCount+' companies';
  document.querySelector('[data-filter="disclosed"]').textContent = 'Disclosed cost basis only ('+d.count+')';
  renderScenario(); liquidityChart(byId('survivalChart')); liquidityChart(byId('venueChart'),true);
  sectorChart(byId('sectorChart')); overviewTables(); updateSharing();
}

function feedStatus(message,retry = false) {
  const el = document.querySelector('[data-feed-status]');
  el.hidden = !message; el.replaceChildren(document.createTextNode(message));
  if (retry) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Retry live feed';
    button.addEventListener('click',loadDispatch); el.append(button);
  }
}
async function fetchJSON(path) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(),30000);
  try {
    const response = await fetch(path,{cache:'no-store',signal:controller.signal,headers:{accept:'application/json'}});
    if (!response.ok) throw new Error('Feed unavailable');
    return await response.json();
  } finally { clearTimeout(timer); }
}
let loading = false;
function enableDataControls(enabled) {
  all('#price,[data-price],[data-filter],[data-copy]').forEach(el => { el.disabled = !enabled; });
}
async function loadDispatch() {
  if (loading) return;
  loading = true;
  if (!state.data) feedStatus('Fetching the live edition…');
  try {
    const data = await fetchJSON('/api/dispatch');
    if (!data.ok || !data.editorial || !data.treasury || !data.survival || !data.narratives) throw new Error('Incomplete edition');
    state.data = data;
    if (state.live) state.price = data.treasury.solSpotUsd;
    enableDataControls(true);
    if (widget) renderWidget(); else renderDispatch();
    feedStatus('');
  } catch {
    feedStatus(state.data ? 'Refresh unavailable. Showing the last loaded edition.' : 'Live edition unavailable.',true);
    if (!state.data) {
      if (!widget) put('edition','Data feed offline');
      all('.plot').forEach(el => emptyChart(el,'Awaiting live observations.'));
    }
  } finally { loading = false; }
}
let toastTimer;
function toast(message) {
  clearTimeout(toastTimer); put('toast',message);
  toastTimer = setTimeout(() => put('toast',''),3000);
}
async function copyText(value,message) {
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
    else {
      const box = document.createElement('textarea'); box.value = value;
      box.style.cssText = 'position:fixed;top:0;left:-9999px'; document.body.append(box);
      const prior = document.activeElement;
      try { box.select(); if (!document.execCommand('copy')) throw new Error('Copy unavailable'); }
      finally { box.remove(); prior?.focus({preventScroll:true}); }
    }
    toast(message);
  } catch { toast('Clipboard unavailable. Check browser clipboard permissions.'); }
}
function embedURL(topic) {
  return new URL('/embed?widget='+topic,location.origin).href;
}
function embedCode(topic) {
  const height = {treasury:690,survival:480,sectors:740}[topic];
  return `<iframe src="${esc(embedURL(topic))}" title="SolLedger — ${topics[topic]}" width="100%" height="${height}" style="border:0" loading="lazy"></iframe>`;
}
let blinkRequest = 0;
async function showBlink() {
  const dialog = byId('blinkPreview'), version = ++blinkRequest;
  if (!dialog.open) dialog.showModal();
  put('blink-content','Fetching live Solana Action…');
  try {
    const action = await fetchJSON('/api/actions/brief');
    if (action.type !== 'action') throw new Error('Invalid action');
    if (version !== blinkRequest) return;
    const actions = (action.links?.actions||[]).map(a => {
      const endpoint = new URL(a.href, location.origin);
      const view = endpoint.searchParams.get('view');
      const pages = new Map([['treasury','/#treasury'],['survival','/#survival'],['embed',embedURL('treasury')]]);
      if (endpoint.origin !== location.origin || !pages.has(view)) return '';
      return `<a href="${esc(pages.get(view))}" target="_blank" rel="noopener">${esc(a.label)} ↗</a>`;
    }).join('');
    byId('blink-content').innerHTML = `<article class="blink-card"><h3>${esc(action.title)}</h3><p>${esc(action.description)}</p>${actions}</article><h3 class="table-heading">Action payload</h3><pre>${esc(JSON.stringify(action,null,2))}</pre>`;
  } catch {
    if (version === blinkRequest) byId('blink-content').innerHTML = '<p class="empty">The live Solana Action is unavailable.</p><button data-blink>Retry preview</button>';
  }
}
function initMain() {
  drawIllustration(); enableDataControls(false);
  all('[data-tools]').forEach(el => {
    const topic = el.dataset.tools;
    el.innerHTML = `<button data-embed="${topic}">${copyIcon} Copy Embed &lt;iframe&gt;</button><a href="${esc(embedURL(topic))}" target="_blank" rel="noopener">Open Live Embed ↗</a>`;
  });
  byId('price').addEventListener('input',event => selectPrice(event.target.valueAsNumber,false));
  byId('read-method').addEventListener('click',() => { byId('methodology').open = true; });
  const dialog = byId('blinkPreview');
  byId('close-blink').addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => { blinkRequest++; });
  dialog.addEventListener('click',event => {
    if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dialog.close();
  });
  document.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const act = button.dataset;
    if (act.blink !== undefined) return void showBlink();
    if (act.embed) return void copyText(embedCode(act.embed),'Embed iframe copied');
    if (!state.data) return;
    if (act.price) selectPrice(scenarioPrice(act.price),act.price==='spot');
    if (act.filter) {
      state.filter = act.filter;
      all('[data-filter]').forEach(el => el.setAttribute('aria-pressed',String(el.dataset.filter===state.filter)));
      renderLedger();
    }
    if (act.sort) {
      state.ascending = state.sort === act.sort ? !state.ascending : ['name','symbol','country'].includes(act.sort);
      state.sort = act.sort; renderLedger();
      document.querySelector('[data-sort="'+act.sort+'"]').focus({preventScroll:true});
    }
    const editorial = state.data.editorial;
    if (act.copy === 'thread') void copyText(editorial.xThread.join('\n\n'),'Full thread copied');
    if (act.copy === 'markdown') void copyText(editorial.newsletterMarkdown,'Newsletter Markdown copied');
    if (act.post !== undefined) void copyText(editorial.xThread[Number(act.post)],'Post copied');
  });
}
if (widget) {
  put('widget-topic',topics[kind]); put('widget-title',({treasury:'Largest corporate SOL holders',survival:'Liquidity by pool age',sectors:'Where capital turns fastest'})[kind]);
  byId('full-link').href = '/#'+(kind==='sectors'?'narratives':kind);
} else { initMain(); }
let resizeTimer;
window.addEventListener('resize',() => {
  clearTimeout(resizeTimer); resizeTimer = setTimeout(renderCharts,100);
});
void loadDispatch();
setInterval(() => { if (!document.hidden) void loadDispatch(); },180000);
