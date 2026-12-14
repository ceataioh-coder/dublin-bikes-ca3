const pptxgen = require('pptxgenjs');
const pptx = new pptxgen();
pptx.layout='LAYOUT_WIDE';
pptx.author='National College of Ireland - CA3 project';
pptx.subject='Dublin Bikes station redistribution decision support';
pptx.title='Using Big Data and Live Information to Improve Dublin Bikes Station Availability';
pptx.company='';
pptx.lang='en-IE';
pptx.theme={headFontFace:'Aptos Display',bodyFontFace:'Aptos',lang:'en-IE'};
pptx.defineSlideMaster({title:'MASTER',background:{color:'F5F7FB'},objects:[
 {rect:{x:0,y:0,w:13.333,h:0.11,fill:{color:'17365D'},line:{color:'17365D'}}},
 {text:{text:'DUBLIN BIKES | CA3 DATASTORY',options:{x:0.45,y:7.18,w:5.5,h:0.15,fontFace:'Aptos',fontSize:8,color:'74829A',charSpacing:1.2,margin:0}}},
 {text:{text:'Draft for review - add student details and live test evidence',options:{x:7.0,y:7.18,w:5.85,h:0.15,fontFace:'Aptos',fontSize:8,color:'74829A',align:'right',margin:0}}}
],slideNumber:{x:12.85,y:7.13,color:'74829A',fontFace:'Aptos',fontSize:8}});
const C={navy:'14233F',blue:'2B5B9A',teal:'167C80',gold:'D7A84A',ink:'192A43',muted:'60718A',pale:'EEF3F9',white:'FFFFFF',red:'A33A3A',green:'1D7954',line:'D8E0EB',lightBlue:'DDE8F5',lightTeal:'DCEFED',lightGold:'FBF1DB',lightRed:'F8E3E3'};
function title(slide,kicker,heading,sub=''){slide.addText(kicker.toUpperCase(),{x:.58,y:.36,w:6,h:.22,fontSize:10,bold:true,color:C.teal,charSpacing:2,margin:0});slide.addText(heading,{x:.58,y:.72,w:12.1,h:.55,fontSize:26,bold:true,color:C.navy,margin:0,fit:'shrink'});if(sub)slide.addText(sub,{x:.6,y:1.33,w:12,h:.42,fontSize:12,color:C.muted,margin:0,fit:'shrink'});}
function box(slide,x,y,w,h,heading,body,fill=C.white,accent=C.blue){slide.addShape(pptx.ShapeType.roundRect,{x,y,w,h,rectRadius:.08,fill:{color:fill},line:{color:C.line,width:1}});slide.addShape(pptx.ShapeType.rect,{x,y,w:.07,h,fill:{color:accent},line:{color:accent}});slide.addText(heading,{x:x+.22,y:y+.16,w:w-.42,h:.25,fontSize:13,bold:true,color:C.navy,margin:0,fit:'shrink'});slide.addText(body,{x:x+.22,y:y+.52,w:w-.42,h:h-.62,fontSize:10.5,color:C.ink,margin:0,breakLine:false,fit:'shrink',valign:'top'});}
function footer(slide,text){slide.addText(text,{x:.6,y:6.83,w:12.15,h:.22,fontSize:8,color:C.muted,margin:0,fit:'shrink'});}
function addBar(slide,x,y,w,h,val,max,color,label,value){slide.addText(label,{x,y:y+.01,w:1.9,h:.22,fontSize:10.5,color:C.ink,margin:0,fit:'shrink'});slide.addShape(pptx.ShapeType.roundRect,{x:x+2,y:y+.04,w:w-2.65,h:.16,rectRadius:.04,fill:{color:'E7ECF3'},line:{color:'E7ECF3'}});slide.addShape(pptx.ShapeType.roundRect,{x:x+2,y:y+.04,w:(w-2.65)*Math.max(0,Math.min(1,val/max)),h:.16,rectRadius:.04,fill:{color},line:{color}});slide.addText(value,{x:x+w-.58,y:y-.01,w:.56,h:.24,fontSize:10.5,bold:true,color:C.navy,align:'right',margin:0});}

// 0 Title slide
{
 const s=pptx.addSlide();s.background={color:C.navy};
 s.addShape(pptx.ShapeType.rect,{x:0,y:0,w:13.333,h:.13,fill:{color:C.gold},line:{color:C.gold}});
 s.addText('FINAL PROJECT | DATASTORY',{x:.85,y:1.05,w:5.8,h:.25,fontSize:11,bold:true,color:'BFD0E7',charSpacing:2,margin:0});
 s.addText('Using Big Data and Live Information to Improve Dublin Bikes Station Availability',{x:.85,y:1.75,w:10.9,h:1.45,fontSize:32,bold:true,color:C.white,breakLine:false,margin:0,fit:'shrink'});
 s.addText('A morning redistribution decision-support tool for station operations',{x:.88,y:3.47,w:9.5,h:.42,fontSize:17,color:'DCE6F5',margin:0});
 s.addShape(pptx.ShapeType.roundRect,{x:.85,y:4.45,w:5.0,h:1.05,rectRadius:.08,fill:{color:'20395F'},line:{color:'42618A',width:1}});
 s.addText('DECISION',{x:1.1,y:4.64,w:1.3,h:.2,fontSize:9,bold:true,color:C.gold,charSpacing:1.5,margin:0});
 s.addText('Which stations should receive bikes first at 07:00?',{x:1.1,y:4.98,w:4.4,h:.35,fontSize:14,bold:true,color:C.white,margin:0,fit:'shrink'});
 s.addText('Prepared by: [Your name]  |  Student number: [Insert]  |  14 December 2026',{x:.88,y:6.75,w:9.5,h:.2,fontSize:9,color:'C2CDE0',margin:0});
 s.addText('Dublin City Council / Dublin Bikes',{x:9.2,y:6.75,w:3.2,h:.2,fontSize:9,color:'C2CDE0',align:'right',margin:0});
}
// 1 Purpose
{
 const s=pptx.addSlide('MASTER');title(s,'01 | Purpose','A focused morning decision, not a city-wide forecast','The tool supports an operations supervisor who must choose where a limited number of bikes should go.');
 box(s,.65,2.0,3.8,1.35,'The decision','At 07:00 each weekday, decide which stations the van should visit first.',C.white,C.blue);
 box(s,4.78,2.0,3.8,1.35,'The evidence','June 2026 station availability patterns + current live bike and dock counts.',C.white,C.teal);
 box(s,8.9,2.0,3.8,1.35,'The constraint','One illustrative van with 20 bikes per shift; max 8 bikes delivered per station.',C.white,C.gold);
 s.addShape(pptx.ShapeType.roundRect,{x:.65,y:4.0,w:12.05,h:1.25,rectRadius:.08,fill:{color:'EAF0F8'},line:{color:'D4DFEE'}});
 s.addText('Proposed action',{x:.95,y:4.25,w:1.6,h:.22,fontSize:10,bold:true,color:C.teal,charSpacing:1,margin:0});
 s.addText('Prioritise stations with low current stock and a repeated history of weekday-morning shortages, while respecting available docks and the van limit.',{x:.95,y:4.62,w:11.2,h:.38,fontSize:16,bold:true,color:C.navy,margin:0,fit:'shrink'});
 footer(s,'Role is modelled as an Operations Supervisor at a typical contracted bike-share operator; the contractor arrangement is not represented as a personal employment fact.');
}
// 2 Context / data
{
 const s=pptx.addSlide('MASTER');title(s,'02 | Context','A large station-status history gives us a practical baseline','One row is one station availability observation at its reported timestamp.');
 const metrics=[['606,511','raw rows'],['15','columns'],['115','station IDs'],['1-30 Jun 2026','period']];
 metrics.forEach((m,i)=>{let x=.7+i*3.1;s.addShape(pptx.ShapeType.roundRect,{x,y:2.0,w:2.75,h:1.0,rectRadius:.08,fill:{color:C.white},line:{color:C.line}});s.addText(m[0],{x:x+.15,y:2.2,w:2.45,h:.35,fontSize:22,bold:true,color:C.blue,align:'center',margin:0,fit:'shrink'});s.addText(m[1],{x:x+.15,y:2.62,w:2.45,h:.2,fontSize:10,color:C.muted,align:'center',margin:0});});
 box(s,.72,3.35,5.75,1.45,'What it measures','Available bikes, free docks, station status, capacity and report time. After excluding one not-installed record: 606,510 active rows.',C.white,C.blue);
 box(s,6.78,3.35,5.75,1.45,'What it does not measure','It does not show trip requests, customers, lost hires or why a person could not rent. Stock availability is a proxy, not direct unmet demand.',C.white,C.gold);
 footer(s,'Source: Dublin City Council / Smart Dublin, Dublin Bikes Historical Station Data June 2026, CC BY 4.0. Uploaded file: dublin-bikes_station_status_062026.csv.');
}
// 3 network/time insights
{
 const s=pptx.addSlide('MASTER');title(s,'03 | Insights','Low-stock reports are common, but not evenly spread','Low stock is defined as two bikes or fewer; analysis uses active weekday observations.');
 s.addShape(pptx.ShapeType.roundRect,{x:.75,y:2.0,w:3.2,h:2.55,rectRadius:.08,fill:{color:C.navy},line:{color:C.navy}});
 s.addText('22.56%',{x:1.0,y:2.45,w:2.7,h:.6,fontSize:34,bold:true,color:C.white,align:'center',margin:0});
 s.addText('13,771 of 61,035 weekday 07:00-09:59 observations had <=2 bikes',{x:1.05,y:3.2,w:2.6,h:.68,fontSize:12,color:'DCE6F5',align:'center',margin:0,fit:'shrink'});
 s.addText('Weekday low-stock rate by hour',{x:4.45,y:2.05,w:4.3,h:.28,fontSize:13,bold:true,color:C.navy,margin:0});
 addBar(s,4.45,2.55,5.8,.45,.2063,.30,C.teal,'07:00','20.63%');
 addBar(s,4.45,3.25,5.8,.45,.2354,.30,C.teal,'08:00','23.54%');
 addBar(s,4.45,3.95,5.8,.45,.2385,.30,C.teal,'09:00','23.85%');
 box(s,10.05,2.0,2.55,2.55,'Two pressures, not one','Weekday evening low-stock rate was 22.78%, close to morning. No-free-dock reports were 1.48% at 07:00, 4.06% at 08:00 and 3.68% at 09:00. Full stations need collection, not delivery.',C.white,C.gold);
 footer(s,'June 2026, active rows only. Rates are shares of station observations, not counts of unmet customer demand.');
}
// 4 Station distribution
{
 const s=pptx.addSlide('MASTER');title(s,'04 | Insights','A few stations account for much of the morning shortage pattern','Station-level rates avoid ranking large stations by raw event count alone.');
 s.addText('Highest eligible weekday-morning low-stock rates',{x:.8,y:1.95,w:5.3,h:.3,fontSize:13,bold:true,color:C.navy,margin:0});
 const top=[['Hardwicke Place',.8363,'83.63%'],['Francis Street',.8265,'82.65%'],['Hardwicke Street',.8070,'80.70%'],['Eccles Street',.7829,'78.29%']];
 top.forEach((r,i)=>addBar(s,.8,2.42+i*.55,5.55,.32,r[1],1,C.blue,r[0],r[2]));
 s.addText('Lowest eligible rates',{x:6.85,y:1.95,w:3.5,h:.3,fontSize:13,bold:true,color:C.navy,margin:0});
 const bottom=[['James Street East',0,'0.00%'],['Hanover Quay East',0,'0.00%'],['Benson Street',0,'0.00%'],['The Point',0,'0.00%']];
 bottom.forEach((r,i)=>addBar(s,6.85,2.42+i*.55,5.55,.32,r[1],1,C.teal,r[0],r[2]));
 s.addShape(pptx.ShapeType.roundRect,{x:.8,y:4.92,w:11.8,h:.82,rectRadius:.08,fill:{color:'FBF1DB'},line:{color:'F0D99E'}});
 s.addText('114 stations met the minimum 300 weekday-morning observation check. Station 30 had 213 observations and stopped reporting on 16 June, so it is held out of the peer ranking.',{x:1.05,y:5.17,w:11.3,h:.32,fontSize:11,bold:true,color:'6C4A0B',margin:0,fit:'shrink'});
 footer(s,'Station rates = count of weekday 07:00-09:59 observations with <=2 bikes / all weekday 07:00-09:59 observations for that station.');
}
// 5 Decision rules
{
 const s=pptx.addSlide('MASTER');title(s,'05 | Decision policy','The rules are visible, measurable and constrained','Numbers from the history set the thresholds; live stock changes the recommendation.');
 box(s,.75,2.0,3.7,1.45,'Historical high-risk cut-off','37.09% - the 75th percentile of station low-stock rates across 114 eligible stations.',C.white,C.blue);
 box(s,4.82,2.0,3.7,1.45,'Station trigger and target','Trigger = max(2 bikes, station Q10). Refill target = station Q90, rounded up.',C.white,C.teal);
 box(s,8.88,2.0,3.7,1.45,'Limited resource','1 van, 20 bikes per morning shift; max 8 bikes dropped at one station. Fictional assumptions.',C.white,C.gold);
 s.addShape(pptx.ShapeType.roundRect,{x:.75,y:3.9,w:11.85,h:1.4,rectRadius:.08,fill:{color:C.white},line:{color:C.line}});
 s.addText('VISIT FIRST',{x:1.0,y:4.18,w:1.6,h:.25,fontSize:13,bold:true,color:'8B4D00',margin:0});
 s.addText('Live stock at/below trigger + free dock; zero bikes or high historical risk.',{x:2.55,y:4.18,w:3.1,h:.25,fontSize:10.5,color:C.ink,margin:0,fit:'shrink'});
 s.addText('VISIT IF CAPACITY ALLOWS',{x:5.8,y:4.18,w:2.3,h:.25,fontSize:12,bold:true,color:C.blue,margin:0,fit:'shrink'});
 s.addText('Live stock low but historical rate below 37.09%.',{x:8.1,y:4.18,w:2.85,h:.25,fontSize:10.5,color:C.ink,margin:0,fit:'shrink'});
 s.addText('NO DELIVERY if free docks = 0. NO VISIT if live bikes are above the station threshold. Tie-break: higher historical low-stock rate, then fewer live bikes, then lower station ID.',{x:1.0,y:4.78,w:11.15,h:.32,fontSize:10.5,bold:true,color:C.navy,margin:0,fit:'shrink'});
 footer(s,'Decision owner: Operations Supervisor by 07:00 on weekdays. Tool is advisory; a human approves the visit list.');
}
// 6 Tool example
{
 const s=pptx.addSlide('MASTER');title(s,'06 | Tool','A live answer joins three sources before it explains the result','Historical summary + published Sheet + current station feed; the code applies the policy and AI explains it.');
 s.addShape(pptx.ShapeType.roundRect,{x:.78,y:1.95,w:11.75,h:3.7,rectRadius:.1,fill:{color:C.white},line:{color:C.line}});
 s.addShape(pptx.ShapeType.rect,{x:.78,y:1.95,w:11.75,h:.42,fill:{color:C.navy},line:{color:C.navy}});
 s.addText('MORNING REBALANCING | PROTOTYPE EXAMPLE - NOT A LIVE RESULT',{x:1.02,y:2.08,w:10.9,h:.18,fontSize:9,bold:true,color:C.white,charSpacing:1,margin:0});
 const tableX=.98, tableY=2.65, widths=[2.6,1.2,1.2,1.9,2.1,1.5], heads=['Station','Live bikes','Free docks','History low rate','Recommendation','Deliver'];
 let xx=tableX; heads.forEach((h,i)=>{s.addText(h,{x:xx,y:tableY,w:widths[i],h:.22,fontSize:9.5,bold:true,color:C.muted,margin:0});xx+=widths[i];});
 const rows=[['Hardwicke Place','1','10','83.63%','VISIT FIRST','4'],['Francis Street','2','8','82.65%','VISIT FIRST','2'],['James Street East','19','11','0.00%','NO VISIT','0']];
 rows.forEach((r,ri)=>{let x=tableX,y=tableY+.42+ri*.55; s.addShape(pptx.ShapeType.rect,{x:tableX,y:y-.08,w:11.25,h:.43,fill:{color:ri%2?'F6F8FB':'FFFFFF'},line:{color:ri%2?'F6F8FB':'FFFFFF'}});let cur=x;r.forEach((v,i)=>{s.addText(v,{x:cur,y,w:widths[i],h:.23,fontSize:9.5,bold:i===4,color:i===4?(ri===2?C.muted:C.green):C.ink,margin:0,fit:'shrink'});cur+=widths[i];});});
 s.addText('Example values are test inputs only; replace this example with a screenshot of the deployed tool after completing the eight live tests.',{x:1.0,y:5.18,w:10.95,h:.28,fontSize:10,italic:true,color:C.red,margin:0,fit:'shrink'});
 box(s,.78,5.95,5.65,.55,'Data flow','Sheet + live GBFS -> deterministic policy -> Gemini explanation.',C.white,C.blue);
 box(s,6.72,5.95,5.8,.55,'Safety','No stale-feed recommendation; API key stays in the server Worker; person approves.',C.white,C.teal);
 footer(s,'Prototype source files in the ZIP: index.html, worker.js, policy.mjs. Deployment and live tests remain to be completed.');
}
// 7 Case study
{
 const s=pptx.addSlide('MASTER');title(s,'07 | Published case','A Montreal study tackled the same limited-capacity problem','A peer-reviewed 2024 paper tested data-driven station prioritisation for bike-share rebalancing.');
 s.addShape(pptx.ShapeType.roundRect,{x:.8,y:2.0,w:5.2,h:2.8,rectRadius:.1,fill:{color:C.navy},line:{color:C.navy}});
 s.addText('“Due to limited rebalancing resources, the number of stations to be rebalanced often exceeds the system’s rebalancing capacity.”',{x:1.2,y:2.52,w:4.35,h:1.0,fontSize:19,bold:true,color:C.white,italic:true,margin:0,fit:'shrink'});
 s.addText('Martins Silva, Aloise & Jena (2024), abstract, GERAD record G-2023-30, paragraph 2',{x:1.2,y:4.0,w:4.35,h:.42,fontSize:9.5,color:'DCE6F5',margin:0,fit:'shrink'});
 box(s,6.45,2.0,5.95,1.2,'Reported experimental results','Using 2019 and 2020 Montreal bike-share trips, the authors report up to 65% lower estimated lost demand for one strategy and up to 33% fewer rebalancing operations for another, relative to their use case.',C.white,C.teal);
 box(s,6.45,3.55,5.95,1.2,'What it means for Dublin','The paper supports ranking stations when a van cannot visit all of them. Our prototype uses a simpler, transparent rule because the Dublin file contains stock snapshots, not trip records.',C.white,C.gold);
 footer(s,'Source: GERAD author/research-centre record https://www.gerad.ca/en/papers/G-2023-30; publisher article https://doi.org/10.1016/j.omega.2024.103141. Results are not transferable guarantees.');
}
// 8 Call to action
{
 const s=pptx.addSlide('MASTER');title(s,'08 | Call to action','Pilot the shortlist, measure outcomes, then revise the thresholds','The first version is a transparent decision aid, not an automatic dispatch system.');
 box(s,.8,2.0,3.75,1.35,'1 | Start small','Run a supervised 07:00 weekday pilot. Compare the suggested list with operator judgement.',C.white,C.blue);
 box(s,4.78,2.0,3.75,1.35,'2 | Record outcomes','Capture delivery quantities, later station status, missed/available stock and any override reasons.',C.white,C.teal);
 box(s,8.75,2.0,3.75,1.35,'3 | Recalibrate','After a suitable trial period, test whether the 2-bike floor, station Q10/Q90 and 37.09% cut-off remain useful.',C.white,C.gold);
 s.addShape(pptx.ShapeType.roundRect,{x:.8,y:3.85,w:11.7,h:1.25,rectRadius:.08,fill:{color:'F9EAEA'},line:{color:'E8CACA'}});
 s.addText('Risks and safeguards',{x:1.05,y:4.08,w:2.5,h:.25,fontSize:13,bold:true,color:C.red,margin:0});
 s.addText('Stale API -> stop and recheck. Capacity mismatches (4.94% of active observations) -> flag, never overwrite. Partial station history -> exclude from ranking. No trip data -> do not claim lost demand. Human supervisor -> final approval.',{x:3.15,y:4.08,w:8.95,h:.58,fontSize:11,color:C.ink,margin:0,fit:'shrink'});
 s.addText('Recommendation: approve a limited, human-supervised pilot. Reverse the recommendation if the live feed is not reliable, actual operating capacity differs from the fictional inputs, or monitored outcomes do not show a useful improvement.',{x:1.05,y:5.6,w:11.0,h:.58,fontSize:14,bold:true,color:C.navy,margin:0,fit:'shrink'});
 footer(s,'No automated vehicle dispatch. No claim that inventory snapshots equal customer demand or unserved trips.');
}

pptx.writeFile({fileName:'/mnt/data/CA3_DublinBikes/DataStory_Executive_Deck.pptx'});
