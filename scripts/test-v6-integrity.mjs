import fs from "node:fs/promises";
import path from "node:path";
const ROOT=process.cwd(), errors=[];
const ok=(cond,msg)=>{if(!cond)errors.push(msg)};
const read=async p=>JSON.parse(await fs.readFile(path.join(ROOT,p),"utf8"));
const text=async p=>await fs.readFile(path.join(ROOT,p),"utf8");
const index=await text("index.html");
const inlineScripts=[...index.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
ok(inlineScripts.length===2,`index must contain exactly 2 inline scripts (found ${inlineScripts.length})`);
inlineScripts.forEach((script,index)=>{
  try{ new Function(script); }
  catch(e){ errors.push(`index inline JavaScript ${index+1} syntax error: ${e.message}`); }
});
ok((index.match(/const STATE_KEY='uma_tracker_v4_state'/g)||[]).length===1,"STATE_KEY must exist exactly once");
ok(index.includes("serverProfiles.jp=normalizeServerProfile")&&index.includes("serverProfiles.kr=normalizeServerProfile"),"JP/KR saved profiles must remain separate");
ok(index.includes("cacheNeedsRefresh=!ids.has(30322)||!ids.has(30323)||!ids.has(30324)")&&index.includes("characterIds.has(102903)")&&index.includes("characterIds.has(107501)"),"old caches must refresh for Nov JP verified releases");
ok(index.includes("friend_manual_"),"friend_manual_ fallback missing");
ok(!index.includes("scenarioBase"),"obsolete scenarioBase must remain absent");
ok(index.includes("gametora.com/images/umamusume/skill_icons/utx_ico_skill_"),"GameTora fallback missing");
ok(index.includes("30305")&&index.includes("いつでも、毎秒、その時だ"),"Tazuna invariant missing");
ok(index.includes("./data/jp/system_status.json"),"system_status loader missing");
ok(index.includes("./data/jp/scenario_watch.json"),"scenario_watch loader missing");
ok(/<meta name="app-build" content="V7\.\d+(?:\.\d+)?">/.test(index),"V7.x app build marker missing");
ok(index.includes('id="dbLoadPanel"')&&index.includes('id="dbRetryBtn"'),"DB loading/retry UI missing");
const upcoming=await read("data/kr/upcoming.json");
const krClassic=upcoming.races?.find(item=>item.id==="kr_cm_2027_01_classic");
ok(Boolean(krClassic)&&krClassic.date==="2027-01-11 12:00~2027-01-17 11:59"&&krClassic.place==="京都"&&krClassic.meters===2000&&krClassic.course==="inner"&&krClassic.season==="autumn"&&krClassic.weather==="sunny"&&krClassic.condition==="good","KR Jan 2027 Champions Meeting CLASSIC data is incomplete");
ok(upcoming.nextChampionsMeeting?.id==="kr_cm_2027_01_classic"&&upcoming.nextChampionsMeeting?.officialUrl?.includes("articles/57861"),"KR next Champions Meeting pointer or official source is stale");
const meta=await read("data/kr/server_meta.json");
ok(Number(meta.supportMaxId)===30270,"KR supportMaxId must include released Daiichi Ruby 30270");
ok(meta.recentSupportIdFloor===30256&&[30256,30257,30258,30259,30260,30261,30262,30263,30264,30265,30266,30267,30268,30269,30270].every(id=>meta.verifiedRecentSupportIds?.includes(id)),"KR 12/18 recent support allowlist is incomplete");
const supportFilterSource=index.match(/function isKoreanImplementedSupport\(card\)\{[\s\S]*?\n\}/)?.[0];
if(supportFilterSource){
  const isKoreanImplementedSupport=new Function("KOREA_SERVER_DATA",`${supportFilterSource};return isKoreanImplementedSupport`)(meta);
  ok([30258,30259,30260,30261,30262,30263,30264,30265,30266,30267,30268,30269,30270].every(id=>isKoreanImplementedSupport({id}))&&[30271,30324,30325,30326,30327,30329,30330,30331].every(id=>!isKoreanImplementedSupport({id})),"KR must include all verified releases through 30270 and exclude JP-future cards");
}else errors.push("KR support filter is missing");
const jpSupports=await read("data/jp/current/supports.json");
const verifiedDetails=await read("data/jp/verified_support_details.json");
const supportOverrides=await read("data/common/support_overrides.json");
const chronoSupport=jpSupports.find(item=>Number(item.id)===30266);
ok(Boolean(chronoSupport)&&chronoSupport.name==="[この先の未来で]クロノジェネシス"&&chronoSupport.type==="wit"&&[200142,200482,202472,203052,203142,203232].every(id=>chronoSupport.hintSkillIds.includes(id)),"KR 4.5th anniversary Chrono Genesis support data is incomplete");
ok(supportOverrides.overrides?.["30266"]?.rareEvents?.[0]?.choices?.[0]?.skills?.some(skill=>Number(skill.skillId)===200721),"Chrono Genesis Killer Tune event reward is missing");
const durandalSupport=jpSupports.find(item=>Number(item.id)===30268);
ok(Boolean(durandalSupport)&&durandalSupport.name==="[今宵、我が君のために]デュランダル"&&durandalSupport.type==="wit"&&[200152,200362,201452,202382,202922,203152,203762,202402,203892,203902].every(id=>durandalSupport.hintSkillIds.includes(id)),"KR Durandal support data is incomplete");
const dantsuSupport=jpSupports.find(item=>Number(item.id)===30269);
ok(Boolean(dantsuSupport)&&dantsuSupport.name==="[今日が楽しかったから、]ダンツフレーム"&&dantsuSupport.type==="speed"&&[200052,200582,200602,202152,202722,202742,203122].every(id=>dantsuSupport.hintSkillIds.includes(id)),"KR Dantsu Flame support data is incomplete");
ok(supportOverrides.overrides?.["30269"]?.rareEvents?.[0]?.choices?.[0]?.skills?.some(skill=>Number(skill.skillId)===201701),"Dantsu Flame Determined Descent event reward is missing");
ok(index.includes("applyVerifiedSupportDetails(cards,skillMap)"),"verified JP card details must be applied during sync");
ok(index.includes("applyVerifiedSupportDetails(normalizeCachedCatalog"),"verified JP card details must be applied to saved data");
ok(index.includes("goshikiPerformanceGrid"),"Goshiki in-game performance icons are missing from the guide");
ok(Array.isArray(verifiedDetails.extraSkills)&&verifiedDetails.extraSkills.length>=7,"new JP skill metadata is incomplete");
for(const [id,name,type] of [[30322,"マヤノトップガン","power"],[30323,"吾妻","friend"]]){
  const card=jpSupports.find(item=>Number(item.id)===id);
  ok(Boolean(card)&&card.name.includes(name)&&card.type===type&&card.reviewStatus==="official_release_only",`JP support ${id} is missing or mislabeled`);
  ok(id>Number(meta.supportMaxId),`JP support ${id} must not appear in KR`);
  const detail=verifiedDetails.cards?.[String(id)];
  ok(Boolean(detail)&&Array.isArray(detail.supportEffects)&&detail.supportEffects.length>=10,`JP support ${id} effects are incomplete`);
  for(const effect of detail?.supportEffects||[])ok(effect.values?.length===5,`JP support ${id} ${effect.name} must have five limit break values`);
  ok(Array.isArray(detail?.rareEvents)&&detail.rareEvents.length>0,`JP support ${id} event choices are missing`);
  try{const image=await fs.readFile(path.join(ROOT,"assets","supports",`${id}.png`));ok(image.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),`JP support ${id} image is not PNG`)}
  catch{errors.push(`JP support ${id} image is missing`)}
}
ok(verifiedDetails.cards?.["30322"]?.rareEvents?.[0]?.choices?.length===6,"Mayano success and great-success choices are incomplete");
ok(verifiedDetails.cards?.["30323"]?.rareEvents?.[0]?.choices?.[0]?.skills?.some(skill=>skill.skillId===202551),"Azuma outing rare skill is missing");
ok(index.includes("20011,20012,20041,20042"),"new JP skill icon is not bundled");
const newSkillIcon=await fs.readFile(path.join(ROOT,"assets","skill-icons","20041.png"));
ok(newSkillIcon.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),"new JP skill icon is not PNG");
for(const id of [30256,30257])ok(index.includes(`${id}:`),`KR island support ${id} mapping missing`);
ok(Number(meta.implementedUmaCards)===223,"KR 12/29 must include 223 released Uma cards");
const uma=await read("data/kr/uma_ids.json");
ok(Array.isArray(uma.ids)&&uma.ids.length===223&&uma.count===223,"KR uma allowlist count must be 223");
for(const id of [103103,104003,113301,111301,108802,108902,109102,109701,109302,110602,108101])ok(uma.ids.includes(id),`released KR uma id ${id} is missing`);
for(const id of [100903,110802,102903,107501,112102,111102,109002,111702])ok(!uma.ids.includes(id),`JP-only future KR uma id ${id} must remain excluded`);
const jpRelease=await read("data/jp/verified_releases.json");
ok(jpRelease.scope==="jp"&&jpRelease.schemaVersion===1&&index.includes("./data/jp/verified_releases.json"),"verified JP release overlay must load");
for(const id of [102903,107501,112102,111102])ok(jpRelease.characters.some(x=>Number(x.id)===id&&x.name),"Nov JP character missing: "+id);
for(const id of [30324,30325,30326,30327,30259,30263,30257,30260])ok(jpRelease.supports.some(x=>Number(x.id)===id&&x.rarity==="SSR"),"verified support fallback missing: "+id);
for(const [id,count] of [[30329,16],[30330,13],[30331,10]]){
  const card=jpRelease.supports.find(x=>Number(x.id)===id);
  ok(Boolean(card)&&card.releaseDate==="2026-12-28"&&card.hintSkillIds?.length===count&&card.imageUrl?.includes(`/supports/full/small/${id}.png`),`JP New Year support ${id} verified image or hints missing`);
  ok(id>Number(meta.supportMaxId),`JP New Year support ${id} must stay outside KR`);
}
// Runtime regression: partial/stale cache or generic upstream card names must
// still expose the correct title and the exact rare skill choice bundles.
const verifiedNovCards=[
  [30325,"繋がる笑顔、ノエルの記憶",[[[203221,1],[204821,2]]]],
  [30326,"silent_night.log",[[[202421,2],[204781,1]],[[202561,1],[204781,2]]]],
  [30327,"あたたかな影を並べて",[[[200973,1]]]]
];
const context={JP_VERIFIED_SUPPORT_DETAILS:verifiedDetails,JP_VERIFIED_RELEASES:jpRelease,
  makeSkill:m=>m&&({...m}),materializeOverrideSkill:(m,x)=>({...m.get(x.skillId),hintLevel:x.hintLevel}),
  parseName:()=>({title:""}),koChar:name=>name,normalizeType:type=>type,
  supportPrimaryImageUrl:()=>"",supportImageFallbacks:()=>[],norm:x=>x.toLowerCase(),katakanaToHangul:x=>x};
const runtimeFns=["addVerifiedReleaseSupports","applyVerifiedSupportDetails","searchHay"].map(name=>{
  const start=index.indexOf("function "+name+"(");
  const end=name==="searchHay"?index.indexOf("\n",start):index.indexOf("\n}",start)+2;
  return index.slice(start,end)
});
const api=new Function(...Object.keys(context),runtimeFns.join("\n")+"\nreturn {addVerifiedReleaseSupports,applyVerifiedSupportDetails,searchHay}")( ...Object.values(context));
const skillMap=new Map((await read("data/jp/current/skills.json")).map(x=>[x.id,x]));
const partiallyCached=[{id:30326,title:"",character:"エアシャカール",jpName:"エアシャカール (SSR)",supportEffects:[{name:"existing data"}]}];
api.addVerifiedReleaseSupports(partiallyCached,skillMap);
api.applyVerifiedSupportDetails(partiallyCached,skillMap);
for(const [id,title,expected] of verifiedNovCards){
  const card=partiallyCached.find(x=>x.id===id),detail=verifiedDetails.cards[String(id)];
  ok(card.title===title&&card.jpName===jpRelease.supports.find(x=>x.id===id).name&&api.searchHay(card).includes(title),`JP support ${id} official title not searchable`);
  ok(card.hints.length===detail.hintSkillIds.length&&card.eventSkillsAll.length===detail.eventSkillIds.length,`JP support ${id} has unresolved skills`);
  const actual=card.rareEvents[0].choices.map(c=>c.skills.map(k=>[k.id,k.hintLevel]));
  ok(JSON.stringify(actual)===JSON.stringify(expected)&&card.rareEvents[0].choices.every(c=>c.skills.every(k=>k.rarity===2)),`JP support ${id} rare skill branches or hint levels are wrong`);
}
ok(partiallyCached[0].supportEffects[0]?.name==="existing data","skills-only overlay must preserve existing support effects");
const cacheLoader=index.slice(index.indexOf("function loadCache("),index.indexOf("function renderJpSyncStatus("));
ok(cacheLoader.includes("addVerifiedReleaseSupports(o.catalog,skillMap)")&&cacheLoader.indexOf("addVerifiedReleaseSupports(")<cacheLoader.indexOf("applyVerifiedSupportDetails("),"old saves must seed missing cards before patching their verified details");
ok(jpRelease.otherSupports.some(x=>Number(x.id)===20102&&x.rarity==="SR"),"SR Stay Gold release metadata missing");
ok(index.includes("mergeVerifiedReleaseCharacters")&&index.includes("addVerifiedReleaseSupports"),"verified releases must merge into normal and cached runtime");
const krUpcoming=await read("data/kr/upcoming.json");
const krLoh=krUpcoming.races?.find(x=>x.id==="kr_loh_2026_12_long");
ok(krLoh?.place==="札幌"&&krLoh?.meters===2600&&krLoh?.distance==="long"&&krLoh?.status==="종료","Dec KR LOH condition or status must match Kakao official");
ok(krUpcoming.nextChampionsMeeting?.id==="kr_cm_2027_01_classic","KR next event must default to Jan CLASSIC");
const jpUpcoming=await read("data/jp/upcoming.json");
const jpJanClassic=jpUpcoming.races?.find(x=>x.id==="cm_2027_01_classic");
const jpJanLong=jpUpcoming.races?.find(x=>x.id==="cm_2026_12_long");
const jpFebLoh=jpUpcoming.races?.find(x=>x.id==="loh_2027_02_dirt");
ok(jpUpcoming.races?.find(x=>x.id==="loh_2026_11_long")?.status==="종료","JP Nov LOH must be ended");
ok(jpJanClassic?.date==="2027-01-07~"&&jpJanClassic?.place==="東京"&&jpJanClassic?.meters===2400,"JP Jan CLASSIC schedule is stale");
ok(jpJanLong?.date==="2027-01-26~"&&jpJanLong?.place==="中山"&&jpJanLong?.meters===2500,"JP rescheduled LONG data is stale");
ok(jpFebLoh?.date==="2027-02-17~"&&jpFebLoh?.place==="船橋"&&jpFebLoh?.meters===2400&&jpFebLoh?.ground==="dirt","JP Feb LOH data is incomplete");
ok(jpUpcoming.races?.some(x=>x.id==="loh_2027_05_long"&&x.distance==="long"),"JP May LOH schedule is missing");
ok(jpUpcoming.nextRaceEvent?.id==="cm_2027_01_classic"&&jpUpcoming.nextRaceEvent?.officialUrl?.includes("id=3604"),"JP next race event pointer or official source is stale");
const scenarios=await read("data/common/scenarios.json");
for(const key of ["goshiki","tresenken","dreams","onsen","island","legends","mecha","harvest","uaf","none"])ok(Boolean(scenarios.scenarios?.[key]),`scenario ${key} missing`);
ok(scenarios.scenarios?.goshiki?.servers?.join(",")==="jp","Goshiki must remain JP only");
ok(scenarios.scenarios?.goshiki?.performances?.length===5,"Goshiki needs all five in-game performance icons");
ok(scenarios.scenarios?.goshiki?.runGuide?.milestones?.map(step=>step.level).join(",")==="3,5,6","Goshiki in-run guide milestones are missing");
ok(index.includes("오식 준대제 · 육성 중 공략")&&index.includes("서포트 종류 "),"Goshiki in-run guide UI is missing");
const goshiki=scenarios.scenarios?.goshiki;
const goshikiPairs=goshiki?.evolutions?.map(x=>`${x.from}>${x.to}`)||[];
ok(goshiki?.skillDataPending===false&&goshikiPairs.length===6,"Goshiki scenario pink skills must be active");
ok(goshiki?.progressChecks?.length===12&&goshiki.progressChecks.every(x=>x.default===false),"Goshiki result checks must start unconfirmed");
ok(goshikiPairs.includes("全身全霊>捧ぐる願い")&&goshikiPairs.includes("気骨稜稜>常磐なる誓い")&&goshikiPairs.includes("燃ゆる魂>祈りの篝火"),"Goshiki skill pairs are incomplete");
ok(goshiki?.evolutions?.filter(x=>x.scenarioRequirement==="goshikiAllBig").length===4&&goshiki?.evolutions?.filter(x=>["goshikiShort2","goshikiMileOrMid2"].includes(x.scenarioRequirement)).length===2,"Goshiki evolution requirements are incomplete");
ok(index.includes("function scenarioEvolutionRequirementStatus(x)")&&index.includes("goshikiMileOrMid2"),"Goshiki condition checker is missing");
const guidePlans=scenarios.scenarios?.goshiki?.runGuide?.teachingPlans;
const inlinePlansMatch=index.match(/teachingPlans:(\{[^\r\n]+\})/);
const inlinePlans=inlinePlansMatch?JSON.parse(inlinePlansMatch[1]):null;
ok(Boolean(guidePlans&&inlinePlans)&&JSON.stringify(guidePlans?.profiles)===JSON.stringify(inlinePlans?.profiles),"Goshiki main and fallback teaching plans differ");
for(const profile of ["speed_short","speed_long","wit_short","wit_long"]){
  const stages=guidePlans?.profiles?.[profile];
  ok(stages?.length===6&&stages.every(choices=>choices.length===5&&choices.every(Boolean)),`Goshiki ${profile} must cover six choices for all five performances`);
  const validTeachings=new Set(["絆","助力","得意率","体力","ヒント","特化","研鑽","協力","不屈","両道"]);
  for(const choice of stages?.flat(1)||[])for(const teaching of choice.split("+"))ok(validTeachings.has(teaching),`Goshiki ${profile} has an unknown teaching: ${teaching}`);
}
ok(guidePlans?.profiles?.speed_short?.[2]?.join("|")==="絆+研鑽|助力|ヒント|体力|得意率+特化","Goshiki speed short third teaching stage differs from checked source");
ok(guidePlans?.profiles?.speed_long?.[5]?.join("|")==="体力+協力|ヒント+両道|絆+研鑽|助力+不屈|得意率+特化","Goshiki speed long sixth teaching stage differs from checked source");
ok(index.includes("합숙 중에는 연목 Lv이 오르지")&&index.includes("추가 연습")&&index.includes("단거리·마일은 같은 추천표"),"Goshiki practical guidance is missing");
for(const performance of scenarios.scenarios?.goshiki?.performances||[]){
  ok(/^\.\/assets\/scenario\/goshiki\/utx_ico_festa_act_0[1-5]\.png$/.test(performance.icon),`invalid Goshiki icon path: ${performance.jp}`);
  try{const icon=await fs.readFile(path.join(ROOT,performance.icon));ok(icon.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),`Goshiki icon is not PNG: ${performance.jp}`)}
  catch{errors.push(`Goshiki icon file missing: ${performance.jp}`)}
}
const src=await read("data/jp/source_config.json");
ok(src.snapshotReady===true,"JP snapshotReady must be true");
for(const key of ["catalog","supports","events","skills","characters","courses"])ok(Boolean(src.snapshotSources?.[key]),`snapshot source ${key} missing`);
const review=await read("data/jp/review_queue.json");
ok(Array.isArray(review.items),"review_queue invalid");
const candidates=await read("data/kr/import_candidates.json");
ok(Array.isArray(candidates.characters)&&Array.isArray(candidates.supports),"KR candidates invalid");
const watch=await read("data/jp/scenario_watch.json");
ok(watch.machineReadableSourceConfigured===false,"scenario source must not be falsely claimed configured");
ok(watch.status==="verification_required","scenario watch must remain verification_required");
ok(watch.knownScenarioKeys?.includes("goshiki"),"goshiki scenario watch key missing");
const inheritance=await read("data/jp/inheritance_recommendations.json");
const iconOverrides=await read("data/jp/skill_icon_overrides.json");
await read("data/jp/system_status.json");
ok(inheritance?.scope==="jp","JP inheritance recommendation scope invalid");
ok(Array.isArray(inheritance?.distance?.mid)&&inheritance.distance.mid.length>=8,"JP mid inheritance recommendations missing");
ok(Array.isArray(inheritance?.style?.senko)&&inheritance.style.senko.length>=5,"JP style inheritance recommendations missing");
for(const [skillId,iconId] of Object.entries({"204572":20011,"204702":20011,"204532":20011,"204701":20012,"204531":20012,"204571":20012,"204372":20011}))ok(Number(iconOverrides?.overrides?.[skillId]?.iconId)===Number(iconId),`E F Fouria icon override missing: ${skillId}`);
ok(Number(iconOverrides?.overrides?.["100301311"]?.iconId)===20042,"Tokai Teio evolution icon override missing");
await read("data/jp/change_report.json");
await read("data/jp/manifest.json");
await read("data/jp/source_health.json");
await read("data/jp/entity_summary.json");
await read("data/jp/change_impact.json");
await read("data/jp/automation_report.json");

ok(index.includes('id="v7InheritanceRecommend"'),"V7 inheritance recommendation UI missing");
ok(index.includes("function v7InheritancePlan"),"V7 inheritance recommendation logic missing");
ok(index.includes('id="v7Planner"'),"V7 planner UI missing");
ok(index.includes("function renderV7Planner"),"V7 planner renderer missing");
ok(index.includes("function v7RecommendedOwnedDeck"),"V7 owned deck recommender missing");
ok(index.includes("function applyV7RecommendedDeck"),"V7 apply deck action missing");
ok(index.includes("function v7DeckDeficits"),"V7 deficit analysis missing");
ok(index.includes("function v7SkillPlan"),"V7 skill priority engine missing");
if(errors.length){console.error("V7 integrity test FAILED");for(const e of errors)console.error("-",e);process.exit(1)}
console.log("V7 integrity test PASS");
