// node tests.cjs：抽出 index.html 的 ENGINE 與 TEACH 區塊，比對官方投影片的判定。
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const block = (a, b) => { const m = html.match(new RegExp('/\\*' + a + '\\*/([\\s\\S]*?)/\\*' + b + '\\*/')); if (!m) throw new Error(a); return m[1]; };
const ctx = {};
vm.createContext(ctx);
vm.runInContext(block('ENGINE-START', 'ENGINE-END') + ';this.ESCE=ESCE;', ctx);
vm.runInContext(block('TEACH-START', 'TEACH-END') + ';this.TEACH=TEACH;', ctx);
const E = ctx.ESCE, T = ctx.TEACH;
let pass = 0, fail = 0;
function ok(c, name){ if (c) pass++; else { fail++; console.log('FAIL', name); } }
const rx = id => E.RX.find(r => r.id === id);
const hf = (o) => Object.assign(E.hfDefaults(), o);
const ev = (id, o) => E.evaluate(rx(id), hf(o));

// ── LVEF 邊界 ──
['ace','bb','sglt2','mra'].forEach(id => ok(ev(id,{lvef:12}).s === 'on', 'FMT at LVEF 12 ' + id));
['sglt2','mra','vacc','rehab'].forEach(id => ok(ev(id,{lvef:70}).s === 'on', id + ' at LVEF 70'));
ok(ev('ace',{lvef:49}).s === 'on', 'ace 49');
ok(ev('ace',{lvef:50}).s === 'off', 'ace 50 off');
ok(ev('bb',{lvef:50}).s === 'off', 'bb 50 off');
ok(ev('acep',{lvef:50}).s === 'on', 'acep 50 on');
ok(ev('acep',{lvef:49}).s === 'off', 'acep 49 off');
ok(ev('acep',{lvef:70}).s === 'on', 'acep 70 on');
ok(ev('veric',{lvef:44}).s === 'on' && ev('veric',{lvef:45}).s === 'off', 'vericiguat <45');
ok(ev('dig',{lvef:40}).s === 'on' && ev('dig',{lvef:41}).s === 'off', 'digoxin <=40');
ok(ev('glp',{lvef:45,bmi:31}).s === 'on' && ev('glp',{lvef:44,bmi:31}).s === 'off', 'glp >=45');
ok(ev('iron',{lvef:48,iron:true}).s === 'on' && ev('iron',{lvef:50,iron:true}).s === 'off', 'iron band to <50');
ok(ev('iron',{iron:true}).cl === 'I' && ev('iron',{iron:true}).loe === 'B1', 'iron I B1');
ok(ev('teer',{lvef:19,mr:true}).s === 'off' && ev('teer',{lvef:20,mr:true}).s === 'on', 'teer lower strict');
ok(ev('teer',{lvef:30,mr:true,adv:true}).s === 'cond', 'teer stage D excluded');
ok(ev('ace',{lvef:58,improved:true}).s === 'on', 'improved keeps ace');
ok(ev('ace',{lvef:58}).s === 'off', 'native HFpEF no ace FMT');
ok(E.phenotype(hf({lvef:49})) === 'HFrEF' && E.phenotype(hf({lvef:50})) === 'HFpEF', 'phenotype');
// 懷孕
['ace','mra','sglt2','ivab','acep'].forEach(id => { const e = ev(id,{preg:true,lvef:id==='acep'?55:30}); ok(e.s === 'no' && e.cl === 'III' && e.loe === 'C', 'preg ' + id); });
ok(ev('bb',{preg:true}).s === 'on' && ev('bb',{preg:true}).notes.length === 1, 'preg bb note');
// CRT 表（Figure 10、p.57–58）
const crt = (q, l, extra) => ev('crt', Object.assign({lvef:30,nyha:3,qrs:q,lbbb:l}, extra));
ok(crt(150,true).cl === 'I' && crt(150,true).loe === 'A', 'CRT LBBB>=150 I A');
ok(crt(150,false).cl === 'IIa' && crt(150,false).loe === 'C', 'CRT nonLBBB>=150');
ok(crt(149,true).cl === 'IIa' && crt(130,true).cl === 'IIa', 'CRT LBBB 130-149');
ok(crt(149,false).cl === 'IIb' && crt(130,false).cl === 'IIb', 'CRT nonLBBB 130-149');
ok(crt(129,true).s === 'no' && crt(129,true).cl === 'III' && crt(129,true).loe === 'A', 'CRT <130 III');
ok(crt(100,false,{avb:true}).s === 'on' && crt(100,false,{avb:true}).cl === 'IIa' && crt(100,false,{avb:true}).loe === 'B1', 'CRT AVB IIa B1');
ok(crt(100,false,{avb:true,lvef:45}).s === 'on', 'CRT AVB any HFrEF');
ok(crt(100,false,{avb:true,lvef:55}).s === 'off', 'CRT AVB HFpEF off');
ok(crt(156,true,{lvef:36}).s === 'off', 'CRT LVEF 36 off');
ok(crt(156,true,{fmt3m:false}).cl === 'IIb' && crt(156,true,{fmt3m:false}).s === 'on', 'CRT plan with FMT IIb');
ok(crt(140,true,{fmt3m:false}).s === 'cond', 'CRT needs FMT');
ok(crt(156,true,{rhythm:'af'}).s === 'cond', 'CRT AF not SR');
ok(crt(null,true).s === 'cond', 'CRT QRS blank');
// ICD
const icd = o => ev('icd', Object.assign({lvef:30,nyha:2}, o));
ok(icd({etio:'isch'}).cl === 'I' && icd({etio:'isch'}).s === 'on', 'ICD isch');
ok(icd({etio:'nonisch'}).cl === 'IIa' && icd({etio:'nonisch'}).loe === 'B1', 'ICD nonisch');
ok(icd({}).s === 'cond', 'ICD etio unknown');
ok(icd({etio:'isch',recentMI:true}).s === 'no' && icd({etio:'isch',recentMI:true}).loe === 'B1', 'ICD 40 d');
ok(icd({etio:'isch',nyha:4}).s === 'no' && icd({etio:'isch',nyha:4}).loe === 'C', 'ICD NYHA IV');
ok(icd({etio:'isch',nyha:1}).s === 'cond', 'ICD NYHA I');
ok(icd({etio:'isch',fmt3m:false}).s === 'cond', 'ICD no FMT');
ok(icd({etio:'isch',lvef:36}).s === 'off', 'ICD LVEF 36');
// ASV、TTR、其他條件
ok(ev('asv',{sdb:'csa',lvef:30}).s === 'no' && ev('asv',{sdb:'csa',lvef:30}).loe === 'A', 'ASV CSA III A');
ok(ev('asv',{sdb:'osa',lvef:30}).s === 'on' && ev('asv',{sdb:'osa',lvef:55}).s === 'cond', 'ASV HFrEF only');
ok(ev('asv',{sdb:'csa',lvef:55}).s === 'cond', 'ASV CSA HFpEF not III');
ok(ev('ttr',{amyl:true}).s === 'cond', 'suspected amyloid not treated');
ok(ev('ttr',{attr:true,nyha:3}).s === 'on' && ev('ttr',{attr:true,nyha:4}).s === 'cond', 'TTR NYHA');
ok(ev('ivab',{hr:71,lvef:35}).s === 'on' && ev('ivab',{hr:70,lvef:35}).s === 'cond', 'ivabradine HR >70');
ok(ev('ivab',{hr:80,rhythm:'af'}).s === 'cond', 'ivabradine AF');
ok(ev('ivab',{hr:null}).s === 'cond', 'ivabradine HR blank');
ok(ev('avn',{rhythm:'af',afPerm:true,hosp12:true}).s === 'on' && ev('avn',{rhythm:'af'}).s === 'cond', 'AV node');
ok(ev('tele',{nyha:3,hosp12:true}).s === 'on' && ev('tele',{nyha:2,hosp12:true}).s === 'cond', 'telemonitoring');
ok(ev('mcs',{shock:true,lvef:60}).s === 'on' && ev('mcs',{shock:true,lvef:60}).notes.length === 1, 'MCS soft band');
ok(ev('vacc',{}).loe === 'C' && ev('htx',{adv:true}).loe === 'C' && ev('krt',{esrd:true}).loe === 'C', 'filled LoE');
ok(ev('hisdn',{black:true,lvef:30}).loe === 'B2' && ev('cabg',{cad:true,lvef:30}).loe === 'B1', 'LoE hydralazine, CABG');
// eGFR
ok(ev('sglt2',{egfr:20}).s === 'on' && ev('sglt2',{egfr:19}).s === 'cond', 'SGLT2 eGFR 20');
ok(ev('sglt2',{egfr:null}).s === 'on', 'blank eGFR skips rule');
ok(ev('mra',{egfr:30,lvef:30}).s === 'on' && ev('mra',{egfr:29,lvef:30}).s === 'cond', 'sMRA eGFR 30');
ok(ev('mra',{egfr:27,lvef:45}).cl === 'IIa' && ev('mra',{egfr:24,lvef:45}).s === 'cond', 'MRA LVEF>=40 eGFR 25');
ok(ev('mra',{dial:true}).s === 'no' && ev('mra',{dial:true}).loe === 'A', 'MRA dialysis');
ok(ev('ace',{egfr:29}).cl === 'IIb' && ev('ace',{egfr:15}).s === 'on' && ev('ace',{egfr:14}).s === 'cond' && ev('ace',{egfr:30}).cl === 'I', 'ACE eGFR');
ok(ev('bb',{egfr:29}).cl === 'IIb' && ev('bb',{egfr:14}).s === 'cond', 'BB eGFR');
ok(ev('dig',{egfr:21,lvef:30}).s === 'on' && ev('dig',{egfr:20,lvef:30}).s === 'cond', 'digoxin >20');
ok(ev('veric',{egfr:29,lvef:30}).s === 'cond' && ev('ivab',{egfr:19,hr:80}).s === 'cond' && ev('glp',{egfr:14,lvef:55,bmi:32}).s === 'cond', 'other floors');
// 全組合不崩潰
let combos = 0;
[10,20,35,40,45,49,50,65,70].forEach(lvef => [1,2,3,4].forEach(nyha => ['sr','af'].forEach(rhythm => [null,100,130,149,150].forEach(qrs => [null,10,19,29,59,90].forEach(egfr => [true,false].forEach(preg => {
  E.RX.forEach(r => { const e = E.evaluate(r, hf({lvef,nyha,rhythm,qrs,egfr,preg})); combos++;
    if (!['on','cond','off','no'].includes(e.s) || !e.cls) ok(false, 'bad state ' + r.id);
    if (e.s === 'cond' && !e.miss.length) ok(false, 'cond without reason ' + r.id);
    if (e.s === 'on' && e.miss.length) ok(false, 'on with miss ' + r.id);
  });
}))))));
ok(combos > 10000, 'HF combos ' + combos);

// ── 心肌梗塞 ──
const mi = o => E.miClassify(Object.assign({injury:true,setting:'spont',isch:true,knownCad:false,angio:'none',wma:'na',comp:false,index:false}, o));
ok(mi({injury:false}).kind === 'n', 'no injury');
ok(mi({angio:'acute'}).kind === 'p' && mi({angio:'acute'}).cert === '確診', 'primary acute');
ok(mi({wma:'yes'}).kind === 'p' && mi({wma:'yes'}).code.includes('_9'), 'primary by imaging no coronary');
ok(mi({wma:'yes',angio:'nonobst'}).code.includes('_8'), 'primary undetermined');
ok(mi({angio:'nonobst',wma:'no'}).cert === '排除', 'primary excluded');
ok(mi({angio:'obst',wma:'no'}).cert === '排除', 'primary excluded obst');
ok(mi({}).cert === '可能', 'primary likely');
ok(mi({isch:false,angio:'acute'}).kind === 'i', 'no ischaemia');
ok(mi({setting:'late',angio:'acute'}).code.includes('_6'), 'late stent');
ok(mi({setting:'late',angio:'nonobst',wma:'no'}).cert === '排除', 'late with no pathology is not auto primary');
ok(mi({setting:'supply',isch:false,angio:'obst'}).kind === 'i', 'secondary needs ischaemia');
ok(mi({setting:'supply'}).cert === '考慮', 'secondary considered');
ok(mi({setting:'supply',knownCad:true}).cert === '可能', 'secondary likely');
ok(mi({setting:'supply',angio:'obst'}).kind === 's', 'secondary obst');
ok(mi({setting:'supply',wma:'yes',angio:'nonobst'}).kind === 's', 'secondary wma');
ok(mi({setting:'supply',angio:'acute',wma:'yes'}).kind === 'p', 'acute beats wma: primary');
ok(mi({setting:'supply',angio:'nonobst',wma:'no'}).cert === '排除', 'secondary excluded');
ok(mi({setting:'proc',comp:true}).kind === 'r', 'proc comp');
ok(mi({setting:'proc',wma:'yes'}).kind === 'r', 'proc wma');
ok(mi({setting:'proc',comp:true,index:true}).kind !== 'r', 'index needs both');
ok(mi({setting:'proc',comp:true,index:true,wma:'yes'}).kind === 'r', 'index both');
ok(mi({setting:'proc',comp:true,index:true,wma:'no'}).cert === '排除', 'complication without MI');
ok(mi({setting:'proc',isch:false,comp:true}).kind === 'i', 'proc needs features');
ok(mi({setting:'proc'}).cert === '可能', 'proc possible');
let miN = 0;
[true,false].forEach(injury => ['spont','supply','proc','late'].forEach(setting => [true,false].forEach(isch => [true,false].forEach(knownCad => ['acute','obst','nonobst','none'].forEach(angio => ['yes','no','na'].forEach(wma => [true,false].forEach(comp => [true,false].forEach(index => {
  const r = E.miClassify({injury,setting,isch,knownCad,angio,wma,comp,index}); miN++;
  if (!r.verdict || !r.cert || !r.steps.length || !'psrin'.includes(r.kind)) ok(false, 'mi shape');
  if (r.kind === 's' && angio === 'acute') ok(false, 'secondary with acute lesion');
  if (r.cert === '確診' && !r.code) ok(false, 'confirmed needs code');
  if (r.cert === '確診' && !isch) ok(false, 'confirmed without ischaemia');
}))))))));
ok(miN === 2*4*2*2*4*3*2*2, 'MI combos');

// ── CKD ──
const ck = (e, a, u) => E.ckdClassify(e, a, u);
ok(!ck(null, 3).ok && !ck(50, null).ok, 'blank not zero');
[[60,'G1–G2'],[59.9995,'G3a'],[45,'G3a'],[44.9995,'G3b'],[30,'G3b'],[29.9,'G4'],[15,'G4'],[14.9,'G5']].forEach(([e,g]) => ok(ck(e,1).g === g, 'G boundary ' + e));
ok(ck(70,2.9).ai === 0 && ck(70,3).ai === 1 && ck(70,30).ai === 1 && ck(70,30.1).ai === 2, 'A boundary');
ok(ck(70,29,'mgg').ai === 0 && ck(70,30,'mgg').ai === 1 && ck(70,300,'mgg').ai === 1 && ck(70,301,'mgg').ai === 2, 'A boundary mg/g');
ok(ck(70,1).risk === '低風險' && ck(50,1).risk === '中度增加' && ck(50,10).risk === '高風險' && ck(50,40).risk === '極高風險' && ck(35,1).risk === '高風險' && ck(35,10).risk === '極高風險', 'KDIGO');
ok(ck(70,1).isCKD === false && ck(59,1).isCKD && ck(70,3).isCKD, 'CKD definition');
ok(ck(29,1).cv === '相對極高' && ck(35,10).cv === '相對極高' && ck(90,40).cv === '相對極高', 'CV very high');
ok(ck(35,1).cv === '相對高' && ck(50,10).cv === '相對高' && ck(50,1).cv === '' && ck(70,10).cv === '', 'CV high');
const has = (e, a, o) => E.ckdActions(ck(e,a), o).map(x => x.id);
ok(has(38,40,{dm:true}).includes('fine') && has(24,40,{dm:true}).includes('fine') === false, 'finerenone eGFR 25');
ok(has(38,2,{dm:true}).includes('fine') === false, 'finerenone uACR 3');
ok(has(38,10,{dm:true}).includes('sema') && has(38,9,{dm:true}).includes('sema') === false, 'sema 25-49');
ok(has(60,30,{dm:true}).includes('sema') && has(60,29,{dm:true}).includes('sema') === false && has(75,40,{dm:true}).includes('sema') === false, 'sema 50-74');
ok(has(38,1,{dm:true}).includes('sglt2') && has(19,1,{dm:true}).includes('sglt2') === false, 'SGLT2 DM');
ok(has(50,20,{}).includes('sglt2') && has(50,19,{}).includes('sglt2') === false, 'SGLT2 no DM');
ok(has(30,5,{}).includes('sglt2b') && has(50,5,{}).includes('sglt2b') === false, 'SGLT2 IIa');
ok(has(59,1,{}).includes('statin') && has(60,1,{}).includes('statin') === false, 'statin');
ok(has(30,1,{}).includes('doac') && has(29,1,{}).includes('xa') && has(14,1,{}).includes('afi'), 'AF by eGFR');
ok(has(90,1,{dm:true}).includes('acei') === false && has(90,1,{dm:true}).includes('sglt2') === false, 'no CKD no CKD drugs');
ok(has(20,40,{krt:true}).includes('mraDial') && has(20,40,{krt:true}).includes('sglt2') === false, 'dialysis list');
ok(E.checkNum('', 1, 9).st === 'blank' && E.checkNum('10', 1, 9).st === 'range' && E.checkNum('5', 1, 9).v === 5, 'checkNum');

// ── 教學內容 ──
ok(T.cases.length === 6, '6 cases');
ok(T.quiz.length === 20, '20 quiz');
ok(T.quiz.filter(q => q.level === 'basic').length === 10 && T.quiz.filter(q => q.level === 'advanced').length === 10, '10+10');
[0,1,2,3].forEach(i => ok(T.quiz.filter(q => q.answer === i).length === 5, 'answer balance ' + i));
ok(new Set(T.quiz.map(q => q.id)).size === 20, 'unique ids');
T.quiz.forEach(q => { ok(q.options.length === 4 && q.answer >= 0 && q.answer < 4 && q.explanation && q.source && T.docs[q.document], 'quiz shape ' + q.id); });
ok(T.map.length === 4 && T.map.every(t => T.docs[t.document] && t.branches.length >= 5), 'map');
T.cases.forEach(c => {
  ok(c.steps.length >= 3 && c.steps.every(s => s.question && s.answer && s.points.length && s.source), 'case shape ' + c.id);
  ok(c.loads && c.loads.length, 'case loads ' + c.id);
  c.loads.forEach(l => {
    if (l.tool === 'hf'){
      const v = Object.assign(E.hfDefaults(), {fmt3m:false, cong:false}, l.set);
      Object.keys(l.set).forEach(k => ok(k in E.hfDefaults(), 'HF key ' + k));
      Object.keys(l.expect || {}).forEach(id => {
        const e = E.evaluate(rx(id), v), x = l.expect[id];
        ok(e.s === x.s && (!x.cl || e.cl === x.cl) && (!x.loe || e.loe === x.loe), `case ${c.id} ${l.label} ${id}: ${e.s} ${e.cl} ${e.loe}`);
      });
    }
    if (l.tool === 'mi'){
      const r = mi(l.set);
      ok(r.cert === l.expectMi.cert && r.kind === l.expectMi.kind, `case ${c.id} ${l.label}: ${r.cert} ${r.kind}`);
    }
    if (l.tool === 'ckd'){
      const r = ck(l.set.egfr, l.set.acr, l.set.unit);
      ok(r.label === l.expectCkd.label && r.cv === l.expectCkd.cv, `case ${c.id} ${l.label}: ${r.label} ${r.cv}`);
      const a = E.ckdActions(r, {dm:l.set.dm}).map(x => x.id);
      l.expectCkd.has.forEach(id => ok(a.includes(id), `case ${c.id} ${l.label} has ${id}`));
    }
  });
});
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
