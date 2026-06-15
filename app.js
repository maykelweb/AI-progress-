const CSV_URL = 'https://raw.githubusercontent.com/AlexTheAnalyst/MySQL-YouTube-Series/main/layoffs.csv';
const FALLBACK_CSV = `company,location,industry,total_laid_off,percentage_laid_off,date,stage,country,funds_raised_millions
Airbnb,SF Bay Area,Travel,1900,0.25,5/5/2020,Series F,United States,5400
Uber,SF Bay Area,Transportation,3700,0.14,5/6/2020,Post-IPO,United States,24700
Booking.com,Amsterdam,Travel,4375,0.25,8/4/2020,Post-IPO,Netherlands,
Better.com,New York City,Real Estate,900,0.09,12/1/2021,Unknown,United States,905
Peloton,New York City,Fitness,2800,0.20,2/8/2022,Post-IPO,United States,1900
Meta,SF Bay Area,Consumer,11000,0.13,11/9/2022,Post-IPO,United States,26000
Amazon,Seattle,Retail,10000,0.03,11/16/2022,Post-IPO,United States,108
Google,SF Bay Area,Consumer,12000,0.06,1/20/2023,Post-IPO,United States,26
Microsoft,Seattle,Other,10000,0.05,1/18/2023,Post-IPO,United States,1
Salesforce,SF Bay Area,Sales,8000,0.10,1/4/2023,Post-IPO,United States,65`;

const state = { rows: [], weekly: [], selectedYear: 'all', mode: 'weekly' };
const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat('en-US');
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (c === '"' && quoted && n === '"') { cell += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && n === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const headers = rows.shift().map(h => h.trim());
  return rows.map(values => Object.fromEntries(headers.map((h, i) => [h, values[i] || ''])));
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function weekStart(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - day + 1);
  return d;
}

async function loadData() {
  $('chartSubtitle').textContent = 'Fetching latest CSV…';
  try {
    const response = await fetch(`${CSV_URL}?cacheBust=${Date.now()}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    $('chartSubtitle').textContent = `Live CSV unavailable (${error.message}); showing bundled sample data.`;
    return FALLBACK_CSV;
  }
}

function prepare(csv) {
  state.rows = parseCsv(csv)
    .map(r => ({ date: parseDate(r.date), layoffs: Number((r.total_laid_off || '').replace(/,/g, '')) || 0 }))
    .filter(r => r.date && r.layoffs > 0 && r.date.getFullYear() >= 2020);
  buildYearOptions();
  aggregate();
}

function buildYearOptions() {
  const years = [...new Set(state.rows.map(r => r.date.getFullYear()))].sort((a, b) => b - a);
  $('yearSelect').innerHTML = `<option value="all">All years</option>` + years.map(y => `<option value="${y}">${y}</option>`).join('');
  if (!years.includes(Number(state.selectedYear))) state.selectedYear = 'all';
  $('yearSelect').value = state.selectedYear;
}

function aggregate() {
  const rows = state.selectedYear === 'all' ? state.rows : state.rows.filter(r => r.date.getFullYear() === Number(state.selectedYear));
  const byWeek = new Map();
  rows.forEach(r => {
    const key = weekStart(r.date).toISOString().slice(0, 10);
    const current = byWeek.get(key) || { week: key, layoffs: 0, events: 0 };
    current.layoffs += r.layoffs; current.events += 1;
    byWeek.set(key, current);
  });
  state.weekly = [...byWeek.values()].sort((a, b) => a.week.localeCompare(b.week));
  render();
}

function render() {
  const data = state.weekly;
  const total = data.reduce((sum, d) => sum + d.layoffs, 0);
  const events = data.reduce((sum, d) => sum + d.events, 0);
  const peak = data.reduce((max, d) => d.layoffs > (max?.layoffs || 0) ? d : max, null);
  $('totalLayoffs').textContent = fmt.format(total);
  $('eventCount').textContent = fmt.format(events);
  $('peakWeek').textContent = peak ? `${dateFmt.format(new Date(peak.week))} · ${fmt.format(peak.layoffs)}` : '—';
  $('dateRange').textContent = data.length ? `${dateFmt.format(new Date(data[0].week))} – ${dateFmt.format(new Date(data.at(-1).week))}` : '—';
  $('chartTitle').textContent = state.mode === 'weekly' ? 'Weekly layoffs' : 'Cumulative layoffs';
  $('chartSubtitle').textContent = `${state.selectedYear === 'all' ? 'All available years' : state.selectedYear} · ${fmt.format(total)} layoffs across ${fmt.format(data.length)} weeks`;
  drawChart(data);
  $('weeklyRows').innerHTML = [...data].reverse().map(d => `<tr><td>${dateFmt.format(new Date(d.week))}</td><td>${fmt.format(d.layoffs)}</td><td>${fmt.format(d.events)}</td></tr>`).join('');
}

function drawChart(source) {
  const svg = $('chart');
  const width = Math.max(860, source.length * 10 + 90), height = 430;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const margin = { top: 24, right: 20, bottom: 56, left: 72 };
  const chartW = width - margin.left - margin.right, chartH = height - margin.top - margin.bottom;
  let running = 0;
  const data = source.map(d => ({ ...d, value: state.mode === 'cumulative' ? (running += d.layoffs) : d.layoffs }));
  const max = Math.max(...data.map(d => d.value), 1);
  const barW = Math.max(3, chartW / Math.max(data.length, 1) - 2);
  const y = v => margin.top + chartH - (v / max) * chartH;
  const ticks = [0, .25, .5, .75, 1].map(p => Math.round(max * p));
  svg.innerHTML = `<g class="grid">${ticks.map(t => `<line x1="${margin.left}" x2="${width - margin.right}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}</g>
    <g class="axis">${ticks.map(t => `<text x="${margin.left - 10}" y="${y(t) + 4}" text-anchor="end">${fmt.format(t)}</text>`).join('')}</g>
    ${data.map((d, i) => { const x = margin.left + i * (chartW / data.length); const h = chartH + margin.top - y(d.value); return `<rect class="bar" tabindex="0" x="${x}" y="${y(d.value)}" width="${barW}" height="${h}"><title>${dateFmt.format(new Date(d.week))}: ${fmt.format(d.value)} ${state.mode === 'weekly' ? 'laid off' : 'cumulative'}</title></rect>`; }).join('')}
    <g class="axis"><text x="${margin.left}" y="${height - 18}">${source[0] ? dateFmt.format(new Date(source[0].week)) : ''}</text><text x="${width - margin.right}" y="${height - 18}" text-anchor="end">${source.at(-1) ? dateFmt.format(new Date(source.at(-1).week)) : ''}</text></g>`;
}

$('yearSelect').addEventListener('change', e => { state.selectedYear = e.target.value; aggregate(); });
$('modeSelect').addEventListener('change', e => { state.mode = e.target.value; render(); });
$('refreshButton').addEventListener('click', async () => prepare(await loadData()));
loadData().then(prepare);
