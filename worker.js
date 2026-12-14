import { applyDecisionPolicy } from './policy.mjs';

const DEFAULT_GBFS_URL = 'https://api.cyclocity.fr/contracts/dublin/gbfs/station_status.json';
const DEFAULT_MODEL = 'gemini-3.8-flash';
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
async function askGemini(env, question, decision, insights, summaryRows) {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set as a Cloudflare Worker secret. The AI part of the tool is not configured.');
  const model=env.GEMINI_MODEL || DEFAULT_MODEL;
  const decisionById = new Map((decision.stations || []).map(x => [String(x.station_id), x]));
  const stationResults = (summaryRows || []).map(h => {
    const d = decisionById.get(String(h.station_id)) || {};
    return {
      station_id: h.station_id,
      station_name: h.station_name,
      weekday_am_observations: Number(h.am_obs_count),
      weekday_am_low_count: Number(h.am_low_count),
      weekday_am_low_stock_rate_pct: Number((Number(h.am_low_stock_rate) * 100).toFixed(2)),
      historical_risk_band: h.historical_risk_band,
      historical_trigger_bikes: Number(h.low_bike_threshold),
      historical_refill_target_bikes: Number(h.target_bikes_q90),
      analysis_eligible: String(h.analysis_eligible).toLowerCase() === 'true',
      live_bikes: d.live_bikes_used ?? null,
      live_free_docks: d.live_docks_available ?? null,
      live_update_age_minutes: d.live_update_age_minutes ?? null,
      recommendation: d.recommendation || 'NEEDS REVIEW',
      reason: d.reason || 'No current decision result for this station.',
      requested_bikes: d.requested_bikes ?? 0,
      allocated_bikes: d.allocated_bikes ?? 0,
      hold_note_present: /^HOLD:/i.test(String(d.operator_note || ''))
    };
  });
  const compactDecision = {
    generated_at:decision.generated_at, feed_updated_at:decision.feed_updated_at,
    van_capacity_bikes:decision.van_capacity_bikes,
    allocated_bikes:decision.allocated_bikes,
    remaining_van_capacity:decision.remaining_van_capacity,
    priority_station_count:decision.candidates.length,
    station_results:stationResults,
    policy_note:decision.policy_note
  };
  const prompt = `You are explaining a bike-share redistribution decision to an operations supervisor.\n`+
    `Do not change the deterministic policy result or invent values. Clearly distinguish facts, policy rules and assumptions. A Sheet note beginning HOLD: blocks delivery and requires operator review; other notes are context only.\n`+
    `The van capacity is a fictional CA3 assumption. Historical information is stored separately as one computed summary row per station from the full June 2026 file; the Google Sheet contains station inputs, resources, constraints and rehearsal overrides.\n`+
    `The data measures station stock snapshots, not lost trips or unserved riders.\n`+
    `Decision summary JSON (all station rows, one per station):\n${JSON.stringify(compactDecision)}\n\n`+
    `Historical insights:\n${JSON.stringify(insights)}\n\n`+
    `Supervisor question: ${question}\n\n`+
    `Answer in plain English, briefly. The coded table already shows the recommendation for every station; summarise the highest priorities and explain a named station when asked. Cite only supplied station names, timestamps and figures. If the question is outside these data, say so.`;
  const resp=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.2,maxOutputTokens:600}})
  });
  if (!resp.ok) throw new Error(`Gemini API returned HTTP ${resp.status}. Check the model name, key and quota.`);
  const body=await resp.json();
  return body?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('\n') || 'No AI explanation was returned.';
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
      const explanation=await askGemini(env,question,decision,insights,summaryRows);
      return json({ok:true,question,feed_version:feedVersion,decision,explanation,live_source:env.GBFS_URL||DEFAULT_GBFS_URL},200,headers);
    } catch (e) {
      return json({ok:false,error:e.message||String(e),safety:'No recommendation should be acted on until the live data and Sheet connection are restored.'},502,headers);
    }
  }
};
