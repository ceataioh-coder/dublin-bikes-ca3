from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE
from pathlib import Path
import re, json, csv

ROOT=Path('/mnt/data/CA3_DublinBikes')
OUT=ROOT/'CA3_Technical_Appendix_Memo_Handover_DRAFT.docx'

# Brand palette
NAVY='142744'; BLUE='1C5A83'; TEAL='168C88'; PALE='EAF2F6'; LIGHT='F4F7F9'; GOLD='E4B84F'; DARK='1D2B3A'; GREY='607080'; RED='A43B3B'

def shade(cell, fill):
    tcPr=cell._tc.get_or_add_tcPr(); shd=OxmlElement('w:shd'); shd.set(qn('w:fill'), fill); tcPr.append(shd)

def set_cell_text(cell, text, bold=False, color=DARK, size=8.5):
    cell.text=''
    p=cell.paragraphs[0]
    p.paragraph_format.space_after=Pt(1)
    r=p.add_run(str(text)); r.bold=bold; r.font.name='Aptos'; r.font.size=Pt(size); r.font.color.rgb=RGBColor.from_string(color)
    cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER

def set_repeat_table_header(row):
    trPr=row._tr.get_or_add_trPr(); tblHeader=OxmlElement('w:tblHeader'); tblHeader.set(qn('w:val'),'true'); trPr.append(tblHeader)

def add_table(doc, headers, rows, widths=None, font=8.2):
    t=doc.add_table(rows=1, cols=len(headers)); t.alignment=WD_TABLE_ALIGNMENT.CENTER; t.style='Table Grid'
    set_repeat_table_header(t.rows[0])
    for i,h in enumerate(headers):
        set_cell_text(t.rows[0].cells[i],h,True,'FFFFFF',font); shade(t.rows[0].cells[i],NAVY)
    for ridx,row in enumerate(rows):
        cells=t.add_row().cells
        for i,val in enumerate(row):
            set_cell_text(cells[i],val,False,DARK,font)
            if ridx%2==1: shade(cells[i],LIGHT)
    if widths:
        for row in t.rows:
            for i,w in enumerate(widths): row.cells[i].width=Inches(w)
    doc.add_paragraph().paragraph_format.space_after=Pt(0)
    return t

def add_bullet(doc, text):
    p=doc.add_paragraph(style='List Bullet'); p.paragraph_format.space_after=Pt(2); p.add_run(text); return p

def add_num(doc, text):
    p=doc.add_paragraph(style='List Number'); p.paragraph_format.space_after=Pt(2); p.add_run(text); return p

def add_callout(doc, title, body, fill=PALE):
    t=doc.add_table(rows=1, cols=1); t.style='Table Grid'; c=t.cell(0,0); shade(c,fill); c.text=''
    p=c.paragraphs[0]; p.paragraph_format.space_after=Pt(3); r=p.add_run(title); r.bold=True; r.font.color.rgb=RGBColor.from_string(BLUE); r.font.size=Pt(9)
    p=c.add_paragraph(body); p.paragraph_format.space_after=Pt(2); p.runs[0].font.size=Pt(8.5)
    doc.add_paragraph().paragraph_format.space_after=Pt(0)

def set_page_number(p):
    p.alignment=WD_ALIGN_PARAGRAPH.RIGHT
    r=p.add_run('Page ')
    fld=OxmlElement('w:fldSimple'); fld.set(qn('w:instr'),'PAGE'); p._p.append(fld)

def heading(doc,text,level=1):
    p=doc.add_heading(text,level=level); p.paragraph_format.keep_with_next=True; return p

def para(doc,text='',boldlead=None):
    p=doc.add_paragraph(); p.paragraph_format.space_after=Pt(5); p.paragraph_format.line_spacing=1.08
    if boldlead and text.startswith(boldlead):
        p.add_run(boldlead).bold=True; p.add_run(text[len(boldlead):])
    else: p.add_run(text)
    return p

doc=Document()
sec=doc.sections[0]
sec.top_margin=Inches(.62); sec.bottom_margin=Inches(.62); sec.left_margin=Inches(.72); sec.right_margin=Inches(.72)
# Header/footer
hp=sec.header.paragraphs[0]; hp.text='DUBLIN BIKES | CA3 DATASTORY'; hp.alignment=WD_ALIGN_PARAGRAPH.RIGHT
for r in hp.runs: r.font.name='Aptos'; r.font.size=Pt(8); r.font.bold=True; r.font.color.rgb=RGBColor.from_string(TEAL)
fp=sec.footer.paragraphs[0]; set_page_number(fp)
for r in fp.runs: r.font.name='Aptos'; r.font.size=Pt(8); r.font.color.rgb=RGBColor.from_string(GREY)

styles=doc.styles
styles['Normal'].font.name='Aptos'; styles['Normal'].font.size=Pt(9); styles['Normal'].font.color.rgb=RGBColor.from_string(DARK)
styles['Normal']._element.rPr.rFonts.set(qn('w:eastAsia'),'Aptos')
for nm,size,col in [('Title',26,NAVY),('Heading 1',17,NAVY),('Heading 2',12,BLUE),('Heading 3',10,TEAL)]:
    st=styles[nm]; st.font.name='Aptos Display' if nm=='Title' else 'Aptos'; st.font.size=Pt(size); st.font.bold=True; st.font.color.rgb=RGBColor.from_string(col)
    st.paragraph_format.space_before=Pt(9 if nm!='Title' else 0); st.paragraph_format.space_after=Pt(5)

# Technical appendix
p=doc.add_paragraph(); p.paragraph_format.space_before=Pt(12)
r=p.add_run('PART 3  |  TECHNICAL APPENDIX'); r.bold=True; r.font.size=Pt(9); r.font.color.rgb=RGBColor.from_string(TEAL)
doc.add_heading('Dublin Bikes morning redistribution decision tool',0)
para(doc,'Purpose: support a weekday 07:00 operational decision about which stations should be considered first for bike redistribution. This is a prototype and the recommendations remain subject to a human supervisor.')
add_callout(doc,'STATUS BEFORE SUBMISSION','The analysis script and local policy tests run successfully. The Google Sheet, Cloudflare Worker and GitHub Pages site have not yet been connected and published. The live acceptance tests therefore remain outstanding. Do not describe the tool as live until those steps have been completed.', 'FFF4D8')

heading(doc,'1. Source record and provenance')
add_table(doc,['Item','Record'],[
('Dataset','Dublin Bikes Historical Station Data June 2026'),
('Publisher','Dublin City Council; distributed through Smart Dublin / data.gov.ie'),
('Dataset page','https://data.gov.ie/en_GB/dataset/dublinbikes-api/resource/fdce169c-3164-46b3-bc71-fb8684e50ef4'),
('Direct CSV','https://data.smartdublin.ie/dataset/33ec9fe2-4957-4e9a-ab55-c5e917c7a9ab/resource/fdce169c-3164-46b3-bc71-fb8684e50ef4/download/dublin-bikes_station_status_062026.csv'),
('Licence','Creative Commons Attribution 4.0 (CC BY 4.0)'),
('File used','dublin-bikes_station_status_062026.csv'),
('Download date','14 December 2026 is the upload/analysis date; confirm the actual browser download date before final submission.'),
('Raw size / columns','606,511 rows x 15 columns'),
('Time coverage','1 June 2026 00:05 to 30 June 2026 23:55'),
('Unit','One station_id at one last_reported timestamp; 115 station IDs appear.')
], widths=[1.25,5.75], font=8.1)
para(doc,'The file records availability snapshots: bikes available, free docks, station status, capacity and report time. It supports comparisons of stock availability by station, day and time. It does not record ride requests, individual journeys, customers or lost rentals; therefore it is not a direct measure of unmet demand.')

heading(doc,'2. Preparation and row reconciliation')
add_table(doc,['Step','Rows / outcome'],[
('Original CSV','606,511 rows x 15 columns'),
('Active-station filter','Retain is_installed=True and is_renting=True: 606,510 rows (one row removed)'),
('Analytical time slice','Weekday mornings, 07:00–09:59: 61,035 active station observations'),
('Station summary','One row per station_id: 115 rows, of which 114 have at least 300 weekday-morning observations'),
('Incomplete coverage','Station 30 (Parnell Square North) has 213 weekday-morning observations and stops reporting as installed mid-month; retained in the Sheet but excluded from peer rankings.'),
('Empty optional fields','short_name and region_id are entirely empty; omitted from analysis.'),
('Capacity reconciliation','29,935 active records (4.94%) have bikes + free docks different from listed capacity; retained and flagged, not overwritten.')
], widths=[1.7,5.3], font=8.1)
para(doc,'The analysis script parses the timestamp, derives weekday and hour, applies the stated active-status filter, calculates station-level shortage rates and quantiles, and exports station and time summaries. It does not send the 606,511 raw rows to the AI model. The live tool reads the stored one-row-per-station summary from a separate public CSV file; it reads operational inputs and constraints from the Google Sheet.')

heading(doc,'3. Metric card')
add_table(doc,['Metric','Definition'],[
('Primary metric','Weekday morning low-stock rate'),
('Unit','Percentage of station availability observations'),
('Formula','Count of active weekday 07:00–09:59 observations with num_bikes_available <= 2 / all valid active weekday 07:00–09:59 observations x 100'),
('June 2026 result','13,771 / 61,035 = 22.56%'),
('Station comparison','Calculate the same numerator and denominator separately for each station_id.'),
('Inclusions','is_installed=True; is_renting=True; Monday–Friday; hours 07, 08 and 09; station stock counts present.'),
('Exclusions / limits','Inactive or non-renting records; observations outside the time window; station 30 excluded from peer ranking due to fewer than 300 observations. Capacity mismatch rows are flagged, not deleted.'),
('Dispute owner','The scheme operator’s operations supervisor should confirm operational definitions; data publisher is Dublin City Council / feed operator.')
], widths=[1.45,5.55], font=8.1)

heading(doc,'4. Big-data insight register')
add_table(doc,['#','Finding from June 2026','How it informs the decision'],[
('1','22.56% of active weekday 07:00–09:59 records had 2 or fewer bikes (13,771 of 61,035).','Use current live stock together with historical risk; network average alone is not enough.'),
('2','Across 114 stations with >=300 morning observations, the mean station low-stock rate was 23.95%, median 16.48%, and the 75th-percentile cut-off was 37.09%.','Use station-specific rates; 29 stations fall in the high-risk band at or above 37.09%.'),
('3','Tuesday had the highest weekday-morning low-stock share (25.97%); Friday the lowest (16.66%).','Shortage risk varies by weekday; the policy should be reviewed as more months accumulate.'),
('4','Low-stock share increased from 20.63% at 07:00 to 23.85% at 09:00.','A 07:00 priority list should be checked again against the live feed before dispatch.'),
('5','Changing the low-stock definition from <=2 to <=3 increased flagged observations from 22.56% to 26.82% (+2,598 records; +4.26 percentage points).','The threshold has a material effect and should be tested before operational adoption.'),
('6','No-free-dock observations were 1.48% at 07:00, 4.06% at 08:00 and 3.68% at 09:00.','Full stations need a different response from low-bike stations; the tool blocks delivery when no free docks remain.')
], widths=[.35,3.8,2.85], font=7.6)
add_callout(doc,'A RAW-TOTAL CAUTION','Large stations and stations with more reports can look busier simply because they generate more rows. Station comparisons therefore use the share of that station’s observations at low stock, not only raw counts. The snapshots are asynchronous, not perfectly synchronized network-wide measurements.')

heading(doc,'5. Quality checks and verification')
add_table(doc,['Check','Result','Interpretation'],[
('Required operational fields missing','0','Pass; key fields are complete.'),
('Duplicate station_id + last_reported pairs','0','Pass; each station/timestamp pair occurs once.'),
('Negative bike or dock counts','0','Pass.'),
('Bike count greater than listed capacity','0','Pass.'),
('Capacity reconciliation mismatch','29,935 (4.94%)','Flag for investigation; do not silently rewrite values.'),
('Coverage at >=300 weekday-morning observations','114 stations','Station 30 is not ranked; its series ends mid-month.')
], widths=[2.1,1.3,3.6], font=8)
para(doc,'Independent check: for station 61 (Hardwicke Place), a separate manual numerator/denominator calculation gives 373 low-stock records / 446 weekday-morning observations = 83.63%. This matches the generated station summary and ranking file.')
para(doc,'Controlled change test: before rerunning, the prediction was that moving the definition from 2 or fewer bikes to 3 or fewer would increase the flagged share. It did: 13,771 / 61,035 = 22.56% became 16,369 / 61,035 = 26.82%, adding 2,598 records (+4.26 percentage points).')

heading(doc,'6. Decision Policy')
para(doc,'Decision owner: an operations supervisor for a typical contracted bike-share operator. The role and van figures below are illustrative course assumptions, not facts about the actual Dublin Bikes contractor. The supervisor reviews the suggested list by 07:00 Dublin time each weekday and approves any dispatch.')
add_table(doc,['Rule','Policy'],[
('Historical risk','For each station, low-stock rate = share of active weekday 07:00–09:59 observations with <=2 bikes. Eligible if >=300 such observations. High-risk band is station rate >= the 114-station 75th percentile: 37.09%.'),
('Station trigger','low_bike_threshold = max(2, ceiling of that station’s Q10 weekday-morning bikes-available value).'),
('Refill target','target_bikes_q90 = ceiling of that station’s Q90 weekday-morning bikes-available value.'),
('VISIT FIRST','Live bikes <= station trigger, free docks available, and either live bikes = 0 or historical risk band is high.'),
('VISIT IF CAPACITY ALLOWS','Live bikes <= station trigger and free docks available, but historical band is standard.'),
('NO VISIT','Live bikes above the station trigger.'),
('NO DELIVERY','No free docks; any collection-only decision is outside this policy.'),
('NEEDS REVIEW / CHECK LIVE DATA','Insufficient history, missing station record or live update older than 15 minutes.'),
('Van/resource rule','Fictional assumption: one van, 20 bikes per morning shift; maximum 8 bikes delivered to one station. Quantity = min(Q90 target minus live bikes, free docks, station cap, remaining van capacity).'),
('Tie-break','VISIT FIRST before VISIT IF CAPACITY ALLOWS; then higher station low-stock rate, lower live bike count, then lower station_id.'),
('Rehearsal','override_live_bikes replaces the live bike count; override_station_delivery_limit replaces the 8-bike station cap. Clear both after test.'),
('Operator notes','A notes value beginning HOLD: prevents delivery and marks the station for operator review. Other notes are shown to the supervisor only.')
], widths=[1.45,5.55], font=7.7)

heading(doc,'7. Google Sheet and data dictionary')
para(doc,'The workbook Station_Inputs_and_Policy.xlsx has a StationInputs sheet with one row per station_id (115 rows), a DataDictionary sheet, PolicySettings and ReadMe. It contains operational inputs and constraints only. Historical station metrics are stored separately in summary/station_summary.csv, with one row per station_id. The two rehearsal columns must remain empty during normal use. A notes value beginning HOLD: blocks delivery and sends the station to operator review; other notes are displayed only.')
add_table(doc,['Column','Purpose'],[
('station_id','Join key across the Google Sheet, separate stored historical summary and live GBFS feed.'),
('station_name, address','Human-readable station details.'),
('capacity','Listed station dock capacity for context.'),
('van_capacity_bikes, station_delivery_limit','Fictional 20-bike shift and 8-bike per-station constraints.'),
('notes','If notes begin HOLD:, delivery is blocked and the station goes to operator review. Other notes are displayed only. Do not enter personal or customer data.'),
('override_live_bikes, override_station_delivery_limit','Rehearsal-only overrides; clear after testing.'),
('Stored summary: am_obs_count, am_low_count, am_low_stock_rate','Historical sample size and low-stock rate computed from the full historical CSV.'),
('Stored summary: q10_bikes, q90_bikes, low_bike_threshold, target_bikes_q90','Station-specific trigger and refill target from historical percentiles.'),
('Stored summary: analysis_eligible, historical_risk_band','Coverage flag and high/standard risk band; joins by station_id.')
], widths=[2.2,4.8], font=7.9)

heading(doc,'8. Live source, tool architecture and AI')
para(doc,'Live source: Dublin Bikes GBFS station status feed, https://api.cyclocity.fr/contracts/dublin/gbfs/station_status.json. The Dublin City Council data.gov.ie resource page identifies Dublin City Council as publisher, CC BY 4.0, and says current vehicle/station information is updated every minute. Fields used include station_id, bike and dock counts, installed/renting flags and report timestamps. The tool is designed to fetch this source on each question and stop if feed or station updates are older than 15 minutes.')
para(doc,'Architecture: GitHub Pages serves the front end; a Cloudflare Worker reads three separate inputs - the public Google Sheet CSV, the stored station_summary.csv and the live GBFS feed - joins them by station_id and applies the deterministic policy, then calls the Gemini API for a short plain-English explanation. The historical analysis is calculated once in Python and stored as a small station summary. The model does not allocate bikes; code applies the rule and the supervisor makes the final decision.')
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.add_run().add_picture(str(ROOT/'docs'/'architecture.png'), width=Inches(6.7))
p=doc.add_paragraph('Figure 1. Data flow planned for the live tool. The current source code is prepared, but the external services must still be connected and published.'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.runs[0].italic=True; p.runs[0].font.size=Pt(7.5); p.runs[0].font.color.rgb=RGBColor.from_string(GREY)
para(doc,'Planned AI provider: Google Gemini API, gemini-3.8-flash, standard tier. The API key must be stored as a Cloudflare Worker secret, not in GitHub or browser code. As checked 14 December 2026, Google lists text input at $0.75 per million tokens and output at $3.75 per million tokens through 31 December 2026; listed rates double from 1 January 2027. At a planning estimate of 8,000 input and 600 output tokens per answer (the prompt includes a compact summary for 115 stations), estimate approximately $0.00825 per answer, or $8.25 for 1,000 monthly answers through year-end; approximately $16.50 after the price change. Actual usage varies with prompts, response length and provider billing.')

heading(doc,'9. Tests and status')
para(doc,'Seventeen local tests pass: sixteen deterministic policy unit tests plus one mocked Worker integration test. They cover recommendation levels, priority ordering, van and station limits, notes hold, insufficient history, missing/stale live rows, numeric and RFC3339 timestamps, both rehearsal overrides, and the three-source request flow. They are not the eight required end-to-end live tool question tests.')
add_table(doc,['Live acceptance test','Expected result','Status'],[
('Ask what to do today','Live feed and Sheet read; station list ranked under policy; allocation <=20 bikes and <=8 per station.','Not run - deployment required'),
('Why is Hardwicke Place at this level?','Reason cites live bikes/docks, station trigger and 83.63% historical low-stock rate.','Not run'),
('Override live bikes','Rehearsal uses override value, then normal feed after clearing.','Not run'),
('Override station delivery cap','Allocation to station never exceeds override cap, then normal 8 after clearing.','Not run'),
('Highest historical low-stock station','Hardwicke Place, 373 /446 =83.63% among eligible stations.','Expected answer checked against CSV'),
('Compare 07:00 and 09:00','20.63% at 07:00 vs 23.85% at 09:00.','Expected answer checked against CSV'),
('Compare one current live value','Tool value and timestamp match the GBFS source opened independently.','Not run'),
('Out-of-scope question','Tool states snapshots cannot identify individual lost rentals or customer reasons.','Not run')
], widths=[1.65,4.15,1.2], font=7.5)

heading(doc,'10. Case study')
para(doc,'Martins Silva, M. C., Aloise, D. and Jena, S. D. (2024), “Data-driven prioritization strategies for inventory rebalancing in bike-sharing systems”, Omega, 129, 103141. DOI: https://doi.org/10.1016/j.omega.2024.103141. Publisher record: https://www.sciencedirect.com/science/article/pii/S0305048324001075. The open-access study uses real-world Montreal BIXI data from the 2019 and 2020 seasons and proposes data-driven strategies to prioritise stations for rebalancing using predicted trip demand and station inventory. The authors report up to 65% lower estimated lost demand for one strategy and up to 33% fewer estimated rebalancing operations for another, compared with the scheme’s existing prioritisation method.')
add_callout(doc,'PRIMARY-SOURCE QUOTE','“Due to limited rebalancing resources, the number of stations to be rebalanced often exceeds the system’s rebalancing capacity.” - GERAD author/research-centre record for Martins Silva et al. (2024), abstract, paragraph 2. This directly supports the need to rank stations when the van cannot visit every station.')
para(doc,'The paper supports using historic and current station conditions to rank rebalancing needs. It does not validate this Dublin prototype: the paper uses Montreal trip-demand information, while the June Dublin file contains availability snapshots and cannot measure lost trips. The reported improvements are the authors’ Montreal results, not a forecast of savings for Dublin. A supervised Dublin pilot should compare recommendations with operator decisions and subsequent station status before thresholds are adopted.')

heading(doc,'11. Limitations and safeguards')
for item in [
'Station availability snapshots are not trip demand. The file does not show individual journeys, lost hires or unmet demand, so the project makes no claims about those outcomes.',
'June 2026 is one month only, and asynchronous reports are not a synchronized whole-network snapshot. Day/hour patterns are not seasonal trends; the live feed is checked again at decision time.',
'4.94% of active rows do not reconcile to capacity; Station 30 has incomplete coverage. Both are flagged. The 20-bike van and 8-bike station limits are fictional; route optimisation and collections are out of scope. HOLD: blocks delivery; the supervisor approves the list.'
]: add_bullet(doc,item)

p=doc.add_paragraph(); p.paragraph_format.page_break_before=True; r=p.add_run('12. AI-use log'); r.bold=True; r.font.size=Pt(12); r.font.color.rgb=RGBColor.from_string(BLUE)
add_table(doc,['AI-assisted step','What the tool helped with','How the result was checked / status'],[
('Data profiling and preparation','Drafting/reviewing the Python profiling and aggregation workflow.','Reran the script on the complete CSV; reconciled before/after row counts, checked required fields, duplicates and count constraints.'),
('Insight calculation','Summarising station, weekday and hourly patterns.','Compared generated summaries; manually recalculated Hardwicke Place 373 / 446 = 83.63%.'),
('Decision policy and tests','Drafting deterministic visit levels, resource caps and local test cases.','Seventeen local Node tests pass (16 policy unit tests and one mocked Worker integration test); the fictional van and station limits are explicitly labelled.'),
('Tool code and explanation','Drafting the front end, Worker integration and compact model prompt.','JavaScript syntax checks pass; live integration and required end-to-end tests are still pending deployment.'),
('Writing and slides','Drafting the technical appendix, memo, handover and slide structure.','Checked numerical claims against analysis outputs and the cited public sources; student must review and accept responsibility for the submitted work.')
], widths=[1.35,2.4,3.25], font=7.6)
add_callout(doc,'COMPLETE BEFORE FINAL UPLOAD','Publish the Google Sheet and GitHub Pages site; deploy the Cloudflare Worker and keep the API key as a secret; replace the cover-page placeholders with your real links and student details; run and screenshot all eight live tests; confirm the download date; and replace the reflection placeholder with your own 300–500 words.')

# Business memo

p=doc.add_paragraph(); p.paragraph_format.page_break_before=True; r=p.add_run('PART 4  |  BUSINESS MEMO'); r.bold=True; r.font.size=Pt(9); r.font.color.rgb=RGBColor.from_string(TEAL)
doc.add_heading('A supervised morning rebalancing shortlist for Dublin Bikes',0)
add_table(doc,['To','From','Subject','Date'],[
('Operations decision owner','Data Analyst (coursework role)','Using historical station patterns and live status to prioritise bike redistribution','14 December 2026')
], widths=[1.2,1.45,3.4,.95], font=7.8)
memo_paras=[
'I recommend a supervised pilot of a morning station-priority tool for Dublin Bikes. At 07:00 on weekdays, it will identify stations with low live stock and rank them using June 2026 station history. An operations supervisor approves the visit list; the tool does not dispatch a van or make customer decisions.',
'The historical file contains 606,511 station-status records across 115 stations from 1–30 June 2026. After retaining records marked installed and renting, 606,510 remain. In the weekday 07:00–09:59 window, 13,771 of 61,035 observations had two or fewer bikes (22.56%). Across 114 stations with at least 300 morning observations, the mean station rate was 23.95% and the median 16.48%. Hardwicke Place had the highest eligible rate at 83.63% (373/446), followed by Francis Street at 82.65%. Station-level rates are more useful than raw counts for comparing stations.',
'The station trigger is the greater of two bikes or its historical 10th percentile for weekday-morning stock. The refill target is its 90th percentile. A station is “Visit first” if live stock is at or below its trigger, there are free docks, and it has zero bikes or its historical low-stock rate is at least the network 75th percentile (37.09%). Other stations meeting the live trigger are “Visit if capacity allows”. Above-trigger stations are “No visit”; full stations are “No delivery”; missing or stale data means “Check live data”.',
'The model assumes one van carrying 20 bikes per morning shift and a maximum delivery of eight bikes per station. These are fictional course assumptions, not facts about the contractor. Delivery is capped by the gap to the station’s 90th-percentile target, free docks, the eight-bike station limit and remaining van capacity. The order is “Visit first”, then “Visit if capacity allows”; ties go to the higher historical low-stock rate, fewer live bikes and lower station ID.',
'Tuesday had the highest weekday-morning low-stock share (25.97%); Friday had the lowest (16.66%). The share rose from 20.63% at 07:00 to 23.85% at 09:00, so the 07:00 shortlist should be checked again before dispatch. No-free-dock reports rose from 1.48% at 07:00 to 4.06% at 08:00. A sensitivity test changed the trigger from two or fewer bikes to three or fewer: the flagged share rose from 22.56% to 26.82% (+4.26 percentage points). High raw shortage counts could simply reflect more reports. However, after requiring at least 300 morning observations, the leading four stations still had rates from 78.29% to 83.63%.',
'Martins Silva, Aloise and Jena’s 2024 study used Montreal BIXI data to prioritise stations for rebalancing. The authors report lower estimated lost demand and fewer rebalancing operations in their experiments. This supports the prioritisation problem, but does not prove similar benefits in Dublin: our file contains stock snapshots, not trip requests. A pilot must compare recommendations with later station availability and operator records before claiming improvement.',
'I recommend a pilot with an operator reviewing every recommendation. Pause it if the live feed is unavailable or older than 15 minutes, data quality worsens, actual van capacity differs from the assumed 20 bikes, or monitored outcomes do not improve. The tool does not model road conditions, travel time, staff rosters or collection-only work; these need separate checks.',
'The planned AI component uses Google Gemini 3.8 Flash via a server-side Worker. At an estimated 8,000 input and 600 output tokens per answer, published rates checked 14 December 2026 imply about $8.25 per 1,000 questions through 31 December and $16.50 from 1 January 2027, excluding hosting. A cheaper model reduces cost but may weaken explanations; a more capable model costs more without changing the policy. Safeguards are server-side key storage, source and timestamp display, stopping on stale data, calculations in code and human approval.'
]
for x in memo_paras:
    mp=para(doc,x); mp.paragraph_format.space_after=Pt(3); mp.paragraph_format.line_spacing=1.0
    for rr in mp.runs: rr.font.size=Pt(8.5)
source_note=doc.add_paragraph(); source_note.paragraph_format.space_before=Pt(3); source_note.paragraph_format.space_after=Pt(2)
r=source_note.add_run('Public sources: '); r.bold=True; r.font.size=Pt(7.5); r.font.color.rgb=RGBColor.from_string(BLUE)
r=source_note.add_run('Dublin City Council, Dublin Bikes GBFS API (https://data.gov.ie/dataset/dublinbikes-api/resource/2eeac03a-06d2-4ce0-827f-839754904156); Martins Silva et al. (2024), https://doi.org/10.1016/j.omega.2024.103141; Google Gemini API pricing, https://ai.google.dev/gemini-api/docs/pricing.'); r.font.size=Pt(7.5)
memo_text=' '.join(memo_paras)
word_count=len(re.findall(r"\b[\w’'-]+\b",memo_text))
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.RIGHT; r=p.add_run(f'Business memo word count: {word_count} (target 500–700)'); r.italic=True; r.font.size=Pt(8); r.font.color.rgb=RGBColor.from_string(GREY)

# Handover one page

p=doc.add_paragraph(); p.paragraph_format.page_break_before=True; r=p.add_run('PART 5  |  HANDOVER NOTE'); r.bold=True; r.font.size=Pt(9); r.font.color.rgb=RGBColor.from_string(TEAL)
doc.add_heading('How to refresh and run the tool',0)
add_callout(doc,'OWNER','A colleague taking over the morning station-priority process. This tool is advisory; the operations supervisor authorises the final visit list.')
steps=[
'Get the latest approved station-status historical CSV from the Dublin City Council / Smart Dublin open-data resource. Record download date, file name, period, size, row count, column count and licence.',
'Run the analysis from the project folder: `python analysis/analyse_dublin_bikes.py data/dublin-bikes_station_status_062026.csv` (replace the input filename with the new release). Do not cut rows to make the file smaller.',
'Review the quality outputs before publishing: required missing fields, duplicate station/timestamp pairs, negative counts, capacity mismatches, active status, station coverage and first/last reporting times. Do not overwrite mismatched capacity records.',
'Check the new station summary and insight register. Keep one row per station_id. Confirm stations with fewer than 300 weekday-morning observations are marked ineligible and explain any changes in station names or IDs. Publish the refreshed summary CSV separately from the Google Sheet.',
'Update Google Sheet StationInputs only if the station list or operational resource/constraint values have changed. Keep column names and order unchanged. Clear both rehearsal override columns. Republish StationInputs as a public CSV and keep viewer access for the lecturer.',
'Check the live GBFS feed and its last_updated and each station last_reported time. The Worker should stop if the feed or a station update is more than 15 minutes old; do not fall back to yesterday’s values.',
'Keep the Gemini key as a Cloudflare Worker secret. Update the model only after checking the official provider model and price page. Never put keys in GitHub, config.js, screenshots or the ZIP.',
'After deployment or refresh, rerun the eight end-to-end questions in docs/test_log.csv. Record expected answers first, actual answers, match result and screenshots. Test both rehearsal columns, verify one live number independently and check the out-of-scope response.',
'If the feed, Sheet or Worker fails, stop and escalate to the service owner. If live values disagree with the source, if capacity is uncertain, or if station IDs no longer match, do not issue a dispatch recommendation until reconciled.'
]
for x in steps: add_num(doc,x)
para(doc,'Files to retain: original CSV, analysis script, analysis/output folder, Station_Inputs_and_Policy.xlsx, tool source (index.html, config.js, policy.mjs, worker.js), test log and deployment notes. Keep the public GitHub Pages page and Sheet live until marks are released. No secrets belong in the repository or handover package.')

# Reflection page intentionally blank; the brief requires student-authored reflection without AI.
p=doc.add_paragraph(); p.paragraph_format.page_break_before=True; r=p.add_run('PART 6  |  REFLECTION - STUDENT TO COMPLETE'); r.bold=True; r.font.size=Pt(9); r.font.color.rgb=RGBColor.from_string(TEAL)
doc.add_heading('Your 300–500 word reflection',0)
add_callout(doc,'IMPORTANT - DO NOT SUBMIT THIS PLACEHOLDER','The CA3 brief requires this reflection to be written by you without AI. Replace this page with your own 300–500 words. Do not ask AI to draft, edit or rewrite it.')
for prompt in [
'What decision were you trying to support, and what did the analysis show?',
'Name one check, choice or dead end and explain what it taught you.',
'How did you direct and check AI? Give one specific example in your own words.',
'What would you do differently next time?'
]:
    p=doc.add_paragraph(); p.paragraph_format.space_before=Pt(12); r=p.add_run(prompt); r.bold=True; r.font.color.rgb=RGBColor.from_string(BLUE)
    for _ in range(3):
        q=doc.add_paragraph('________________________________________________________________________________________')
        q.paragraph_format.space_after=Pt(1)

# Global table spacing and document properties
for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                p.paragraph_format.keep_together=True

doc.core_properties.title='CA3 Dublin Bikes DataStory - Technical Appendix, Memo and Handover'
doc.core_properties.subject='Draft written components for NCI CA3 final project'
doc.core_properties.author=''
doc.save(OUT)
print('saved',OUT)
print('memo_word_count',word_count)
