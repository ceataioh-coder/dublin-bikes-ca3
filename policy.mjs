export const DEFAULT_VAN_CAPACITY = 20; // fictional CA3 planning assumption
export const DEFAULT_STATION_LIMIT = 8; // fictional CA3 planning assumption
export const STALE_AFTER_MINUTES = 5;

function numberOr(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function blank(value) { return value === undefined || value === null || String(value).trim() === ''; }
function epochSeconds(value) {
  if (blank(value)) return 0;
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed / 1000 : 0;
}
function flagOn(value) { return value === true || Number(value) === 1 || String(value).toLowerCase() === 'true'; }

/** Deterministic policy: the model explains the result but does not choose the allocation. */
export function applyDecisionPolicy({ sheetRows, summaryRows, liveRows, feedUpdatedAt, now = Date.now() }) {
  const liveMap = new Map((liveRows || []).map(x => [String(x.station_id), x]));
  const summaryMap = new Map((summaryRows || []).map(x => [String(x.station_id), x]));
  const vanCapacity = numberOr(sheetRows?.[0]?.van_capacity_bikes, DEFAULT_VAN_CAPACITY);
  const eligible = [];
  const excluded = [];
  for (const input of sheetRows || []) {
    const id = String(input.station_id);
    const historic = summaryMap.get(id);
    if (!historic) {
      excluded.push({ station_id:id, station_name:input.station_name, recommendation:'NEEDS REVIEW', reason:'No stored historical summary row matches this station_id.' });
      continue;
    }
    const row = { ...historic, ...input };
    if (String(historic.analysis_eligible).toLowerCase() !== 'true' && !flagOn(historic.analysis_eligible)) {
      excluded.push({ station_id:id, station_name:input.station_name, recommendation:'NEEDS REVIEW', reason:'Insufficient weekday-morning history for a fair station comparison.' });
      continue;
    }
    const live = liveMap.get(id);
    if (!live) {
      excluded.push({ station_id:id, station_name:input.station_name, recommendation:'CHECK LIVE DATA', reason:'Station is missing from the live feed; no delivery recommendation is issued.' });
      continue;
    }
    if ((live.is_installed !== undefined && live.is_installed !== null && !flagOn(live.is_installed)) || (live.is_renting !== undefined && live.is_renting !== null && !flagOn(live.is_renting))) {
      excluded.push({ station_id:id, station_name:input.station_name, recommendation:'NO VISIT', reason:'Station is not currently installed or renting.' });
      continue;
    }
    const bikeValue = live.num_bikes_available ?? live.num_vehicles_available;
    const dockValue = live.num_docks_available;
    if (blank(bikeValue) || blank(dockValue) || !Number.isFinite(Number(bikeValue)) || !Number.isFinite(Number(dockValue))) {
      excluded.push({ station_id:id, station_name:input.station_name, recommendation:'CHECK LIVE DATA', reason:'Live bike or free-dock count is missing or invalid.' });
      continue;
    }
    const stationTimestamp = epochSeconds(!blank(live.last_reported) ? live.last_reported : feedUpdatedAt);
    const reportTs = stationTimestamp * 1000;
    const ageMinutes = reportTs > 0 ? Math.max(0, (now - reportTs) / 60000) : null;
    const hasBikeOverride = !blank(input.override_live_bikes);
    // A rehearsal override may deliberately replace the stale live bike count for a controlled test.
    // It is clearly labelled as a rehearsal and must be cleared before normal operation.
    if ((ageMinutes === null || ageMinutes > STALE_AFTER_MINUTES) && !hasBikeOverride) {
      const ageText = ageMinutes === null ? 'unavailable' : `${ageMinutes.toFixed(1)} minutes old`;
      excluded.push({ station_id:id, station_name:input.station_name, recommendation:'CHECK LIVE DATA', reason:`Station update time is ${ageText}; GBFS station data must be no more than ${STALE_AFTER_MINUTES} minutes old. No delivery recommendation is issued.` });
      continue;
    }
    const actualBikes = Number(bikeValue);
    const actualDocks = Number(dockValue);
    const bikes = hasBikeOverride ? numberOr(input.override_live_bikes, actualBikes) : actualBikes;
    const stationLimit = !blank(input.override_station_delivery_limit)
      ? Math.max(0, numberOr(input.override_station_delivery_limit, DEFAULT_STATION_LIMIT))
      : Math.max(0, numberOr(input.station_delivery_limit, DEFAULT_STATION_LIMIT));
    const threshold = numberOr(historic.low_bike_threshold, 2);
    const target = numberOr(historic.target_bikes_q90, threshold);
    const histRate = numberOr(historic.am_low_stock_rate, 0);
    const highRisk = String(historic.historical_risk_band).toLowerCase() === 'high';
    let level = 'NO VISIT';
    let reason = 'Current bike stock is above the station threshold.';
    let need = 0;
    const noteText = String(input.notes || '').trim();
    if (/^HOLD:/i.test(noteText)) {
      level = 'HOLD FOR OPERATOR REVIEW';
      reason = `Operator note requires review: ${noteText.replace(/^HOLD:/i, '').trim() || 'hold flag supplied'}.`;
    } else if (actualDocks <= 0) {
      level = 'NO DELIVERY';
      reason = 'There are no free docking spaces. A collection decision would be separate from this delivery rule.';
    } else if (bikes <= threshold) {
      need = Math.max(0, Math.min(target - bikes, actualDocks, stationLimit));
      if (bikes === 0 || highRisk) {
        level = 'VISIT FIRST';
        reason = bikes === 0
          ? 'No bikes are currently available and the station has free docks.'
          : `Live bikes (${bikes}) are at/below the station threshold (${threshold}); historical low-stock rate is ${(histRate*100).toFixed(1)}%.`;
      } else {
        level = 'VISIT IF CAPACITY ALLOWS';
        reason = `Live bikes (${bikes}) are at/below the station threshold (${threshold}), but historical risk is below the network high-risk cut-off.`;
      }
    }
    if (hasBikeOverride) {
      reason = `REHEARSAL ONLY: bike count overridden from ${actualBikes} to ${bikes}. ${reason}`;
    }
    eligible.push({
      station_id:id, station_name:input.station_name, address:input.address, operator_note:noteText,
      rehearsal_override_applied:hasBikeOverride,
      live_bikes_actual:actualBikes, live_bikes_used:bikes, live_docks_available:actualDocks,
      historical_low_stock_rate:histRate, historical_risk_band:historic.historical_risk_band,
      low_bike_threshold:threshold, target_bikes_q90:target, station_delivery_limit:stationLimit,
      recommendation:level, reason, requested_bikes:need, allocated_bikes:0,
      live_last_reported:live.last_reported ?? stationTimestamp, live_update_age_minutes:ageMinutes,
      capacity_mismatch_rate_pct:numberOr(historic.capacity_mismatch_rate_pct, 0)
    });
  }
  const rank = level => level === 'VISIT FIRST' ? 0 : level === 'VISIT IF CAPACITY ALLOWS' ? 1 : 2;
  eligible.sort((a,b) => rank(a.recommendation)-rank(b.recommendation)
    || b.historical_low_stock_rate-a.historical_low_stock_rate
    || a.live_bikes_used-b.live_bikes_used
    || Number(a.station_id)-Number(b.station_id));
  let remaining = Math.max(0, vanCapacity);
  for (const row of eligible) {
    if (row.recommendation === 'VISIT FIRST' || row.recommendation === 'VISIT IF CAPACITY ALLOWS') {
      row.allocated_bikes = Math.max(0, Math.min(row.requested_bikes, remaining));
      remaining -= row.allocated_bikes;
      if (row.allocated_bikes === 0 && row.requested_bikes > 0) row.reason += ' The van capacity has already been allocated to higher-priority stations.';
    }
  }
  const all = [...eligible, ...excluded];
  return {
    generated_at: new Date(now).toISOString(),
    feed_updated_at: epochSeconds(feedUpdatedAt) ? new Date(epochSeconds(feedUpdatedAt) * 1000).toISOString() : null,
    van_capacity_bikes: vanCapacity,
    allocated_bikes: vanCapacity - remaining,
    remaining_van_capacity: remaining,
    candidates: eligible.filter(x => !['NO VISIT','HOLD FOR OPERATOR REVIEW'].includes(x.recommendation)),
    stations: all,
    fresh_station_count: eligible.filter(x => !x.rehearsal_override_applied).length,
    stale_station_count: excluded.filter(x => String(x.reason || '').includes('GBFS station data must be no more than')).length,
    rehearsal_override_count: eligible.filter(x => x.rehearsal_override_applied).length,
    station_freshness_limit_minutes: STALE_AFTER_MINUTES,
    policy_note: 'Recommendations are advisory. If station data is stale, the station is held for review. A Sheet override is a labelled rehearsal only and must be cleared before normal use. An operations supervisor approves the final visit list.'
  };
}

