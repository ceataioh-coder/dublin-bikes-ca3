import { applyDecisionPolicy } from './policy.mjs';

const DEFAULT_GBFS_URL = 'https://api.cyclocity.fr/contracts/dublin/gbfs/station_status.json';
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const HISTORICAL_INSIGHTS = [
  'Weekday 07:00-09:59: 13,771 of 61,035 active station observations (22.56%) had 2 or fewer bikes.',
  'Across 114 stations with at least 300 weekday-morning observations, mean station low-stock rate was 23.95% and median was 16.48%.',
  'Top eligible station rates: Hardwicke Place 83.63% (446 observations), Francis Street 82.65% (513), Hardwicke Street 80.70% (430), Eccles Street 78.29% (433).',
  'Weekday morning low-stock rate was highest Tuesday at 25.97% and lowest Friday at 16.66%.',
  'Weekday hourly low-stock rate rose from 20.63% at 07:00 to 23.85% at 09:00.',
  'Increasing the fixed trigger from 2 or fewer bikes to 3 or fewer increased flagged observations from 13,771 (22.56%) to 16,369 (26.82%), a rise of 2,598 records and 4.26 percentage points.',
  'No-free-dock observations were 1.48% at 07:00, 4.06% at 08:00 and 3.68% at 09:00; a station with no free docks cannot receive a delivery.'
];

function cors(request, env) {
  const origin = request.headers.get('Origin') || '*';
  const allowed = env.ALLOWED_ORIGIN || '*';
  const allow = allowed === '*' || allowed === origin ? origin : allowed;
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function epochSeconds(value) {
  if (value === undefined || value === null || String(value).trim() === '') return 0;
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed / 1000 : 0;
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data, null, 2), { status, headers: { 'Content-Type':'application/json; charset=utf-8', ...headers } });
}
function parseCsv(text) {
  const rows=[]; let row=[], cell='', quoted=false;
  for (let i=0;i<text.length;i++) {
    const ch=text[i];
    if (quoted) {
      if (ch === '"' && text[i+1] === '"') { cell+='"'; i++; }
      else if (ch === '"') quoted=false;
      else cell+=ch;
    } else {
      if (ch === '"') quoted=true;
      else if (ch === ',') { row.push(cell); cell=''; }
      else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row=[]; cell=''; }
      else cell+=ch;
    }
  }
  if (cell.length || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  if (!rows.length) return [];
  const headers=rows.shift().map(x=>x.trim());
  return rows.filter(r=>r.some(v=>v!=='' )).map(r=>Object.fromEntries(headers.map((h,i)=>[h, r[i] ?? ''])));
}
async function getSnapshot(env) {
  if (!env.SHEET_CSV_URL) throw new Error('SHEET_CSV_URL is not set in the Worker environment.');
  if (!env.SUMMARY_CSV_URL) throw new Error('SUMMARY_CSV_URL is not set. The stored historical summary is a separate required input.');
  const [sheetResponse, summaryResponse, liveResponse] = await Promise.all([
    fetch(env.SHEET_CSV_URL, { headers:{'Accept':'text/csv'}, cf:{cacheTtl:0, cacheEverything:false} }),
    fetch(env.SUMMARY_CSV_URL, { headers:{'Accept':'text/csv'}, cf:{cacheTtl:0, cacheEverything:false} }),
    fetch(env.GBFS_URL || DEFAULT_GBFS_URL, { headers:{'Accept':'application/json'}, cf:{cacheTtl:0, cacheEverything:false} })
  ]);
  if (!sheetResponse.ok) throw new Error(`Google Sheet CSV returned HTTP ${sheetResponse.status}. Check Publish to web and the CSV URL.`);
  if (!summaryResponse.ok) throw new Error(`Stored historical summary returned HTTP ${summaryResponse.status}.`);
  if (!liveResponse.ok) throw new Error(`Dublin Bikes live feed returned HTTP ${liveResponse.status}.`);
  const sheetRows=parseCsv(await sheetResponse.text());
  const summaryRows=parseCsv(await summaryResponse.text());
  const feed=await liveResponse.json();
  const liveRows=feed?.data?.stations;
  if (!Array.isArray(liveRows)) throw new Error('Live GBFS response did not contain data.stations. Check the feed URL/version.');
  const updated=epochSeconds(feed.last_updated);
  if (!updated) throw new Error('The live GBFS feed did not provide last_updated. No visit recommendation has been issued.');
  if ((Date.now() - updated*1000) > 15*60*1000 || updated*1000 > Date.now()+60*1000) throw new Error('The live GBFS feed timestamp is stale or invalid. No visit recommendation has been issued.');
  return { sheetRows, summaryRows, liveRows, feedUpdatedAt:updated, feedVersion:feed.version || 'not supplied' };
}
function answerHistoricalStationQuestion(question, summaryRows) {
  const q = String(question || '').toLowerCase();

  const station = (summaryRows || []).find(row =>
    q.includes(String(row.station_name || '').toLowerCase())
  );

  if (!station || !/(histor|risk|shortage|low.stock|rate|morning|why)/i.test(q)) {
    return null;
  }

  const observations = Number(station.am_obs_count);
  const lowCount = Number(station.am_low_count);
  const rate = Number(station.am_low_stock_rate);

  if (!observations || !Number.isFinite(lowCount) || !Number.isFinite(rate)) {
    return null;
  }

  return `Historical data lookup (June 2026): ${station.station_name} (Station ${station.station_id}) had ${lowCount} low-stock observations out of ${observations} weekday-morning observations. That is a low-stock rate of ${(rate * 100).toFixed(2)}%. The stored summary classifies this station as ${station.historical_risk_band} historical risk.`;
}
async function askGemini(env, question, decision, insights, summaryRows) {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set as a Cloudflare Worker secret.');
  const model = env.GEMINI_MODEL || DEFAULT_MODEL;

  // Keep the prompt small: the deterministic policy already processes every station.
  // Gemini only explains the result; it does not calculate or change allocations.
  const candidates = (decision.candidates || []).slice(0, 8);
  const questionLower = String(question || '').toLowerCase();
  const namedStation = (decision.stations || []).find(s => {
    const name = String(s.station_name || '').toLowerCase();
    return name.length > 2 && questionLower.includes(name);
  });
  const selected = [...candidates];
  if (namedStation && !selected.some(s => String(s.station_id) === String(namedStation.station_id))) {
    selected.push(namedStation);
  }

  const compact = {
    generated_at: decision.generated_at,
    feed_updated_at: decision.feed_updated_at,
    van_capacity_bikes: decision.van_capacity_bikes,
    allocated_bikes: decision.allocated_bikes,
    remaining_van_capacity: decision.remaining_van_capacity,
    candidate_count: (decision.candidates || []).length,
    stations_for_explanation: selected.map(s => ({
      station_id: s.station_id,
      station_name: s.station_name,
      live_bikes: s.live_bikes_used,
      free_docks: s.live_docks_available,
      historical_low_stock_rate_pct: Number((Number(s.historical_low_stock_rate || 0) * 100).toFixed(1)),
      historical_risk_band: s.historical_risk_band,
      trigger_bikes: s.low_bike_threshold,
      requested_bikes: s.requested_bikes,
      allocated_bikes: s.allocated_bikes,
      recommendation: s.recommendation,
      reason: s.reason,
      operator_note: s.operator_note || ''
    }))
  };

  const prompt = [
    'Explain this Dublin Bikes morning redistribution result to an operations supervisor in plain English.',
    'The coded policy has already made every station decision and allocated the van capacity. Do not change, override or invent any recommendation or number.',
    'The van limit is a fictional coursework assumption. Historical data is June 2026 station stock snapshots, not lost trips or unserved riders.',
    'A Sheet note beginning HOLD: blocks delivery and requires operator review.',
    `Decision summary: ${JSON.stringify(compact)}`,
    `Historical findings: ${JSON.stringify(insights)}`,
    `Supervisor question: ${String(question || 'What should we do today?').slice(0, 500)}`,
    'Answer in no more than 120 words. Use only supplied facts. If the question cannot be answered from these data, say so.'
  ].join('\n\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      thinkingConfig: { thinkingLevel: 'MINIMAL' },
      maxOutputTokens: 600
    }
  };

  // One short retry for transient quota/service-pressure responses; don't loop on timeouts.
  let response;
  for (let attempt = 0; attempt < 2; attempt++) {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (response.ok) break;
    if (attempt === 0 && (response.status === 429 || response.status === 503)) {
      await new Promise(resolve => setTimeout(resolve, 700));
      continue;
    }
    let detail = '';
    try {
      const errBody = await response.clone().json();
      detail = errBody?.error?.message || '';
    } catch (_) {
      try { detail = (await response.clone().text()).slice(0, 250); } catch (_) { /* no detail */ }
    }
    throw new Error(`Gemini returned HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
  }

  if (!response || !response.ok) throw new Error('Gemini did not return a successful response.');
  const body = await response.json();
  const text = body?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
  if (!text) throw new Error('Gemini returned an empty explanation.');
  return text;
}

export default {
  async fetch(request, env) {
    const headers=cors(request,env);
    if (request.method==='OPTIONS') return new Response(null,{status:204,headers});
    const url=new URL(request.url);
    if (url.pathname==='/health') return json({ok:true,service:'Dublin Bikes decision support',model:env.GEMINI_MODEL||DEFAULT_MODEL},200,headers);
    if (url.pathname!=='/api/decision') return json({error:'Not found'},404,headers);
    if (request.method!=='POST') return json({error:'Use POST /api/decision'},405,headers);
    try {
      const body=await request.json();
      const question=String(body.question||'What should we do today?').slice(0,1000);
      const {sheetRows,summaryRows,liveRows,feedUpdatedAt,feedVersion}=await getSnapshot(env);
      const decision=applyDecisionPolicy({sheetRows,summaryRows,liveRows,feedUpdatedAt});
      const insights=HISTORICAL_INSIGHTS;
      let explanation;
      let aiStatus = 'ok';
      try {
        const historicalLookup = answerHistoricalStationQuestion(question, summaryRows);

if (historicalLookup) {
  explanation = historicalLookup;
} else {
  explanation = await askGemini(env, question, decision, insights, summaryRows);
} 
      } catch (aiError) {
        // Preserve the deterministic station decisions if Gemini is temporarily unavailable.
        aiStatus = 'unavailable';
        const top = (decision.candidates || []).slice(0, 5)
          .map(s => `${s.station_name}: ${s.recommendation}, ${s.allocated_bikes} bikes allocated (${s.reason})`)
          .join('; ');
        explanation = `Gemini could not provide an explanation on this request (${aiError.message}). The station recommendations and van allocation shown below were still calculated by the fixed policy using the Sheet, June 2026 history and live station feed. Highest-priority results: ${top || 'No stations currently qualify for delivery'}. A supervisor must review the results before acting.`;
      }
      return json({ok:true,ai_status:aiStatus,question,feed_version:feedVersion,decision,explanation,live_source:env.GBFS_URL||DEFAULT_GBFS_URL},200,headers);
    } catch (e) {
      return json({ok:false,error:e.message||String(e),safety:'No recommendation should be acted on until the live data and Sheet connection are restored.'},502,headers);
    }
  }
};
