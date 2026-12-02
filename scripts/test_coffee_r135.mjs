import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const dir=new URL('../fssai-helper/',import.meta.url),ctx=vm.createContext({});ctx.window=ctx;
for(const [,file] of fs.readFileSync(new URL('index.html',dir),'utf8').matchAll(/<script src="((?:catalogue-|full-catalogue-|review-status-data|broad-contaminants)[a-z0-9-]*\.js)\?/g))
  vm.runInContext(fs.readFileSync(new URL(file,dir),'utf8'),ctx);
const {PMSVCoffee:C,PMSVTestingPlan:P,PMSVCatalogueWorksheets:W,PMSVPesticides:X}=ctx;
assert(W.available);assert.equal(ctx.PMSV_REVIEW_REGISTER.coffeeReview.comparisons,45);
assert.equal(P.coffeeRows().length,59);
for(const id of C.ids)for(const form of C.profiles.get(id)){
  const state={coffeeForm:form.key,reference:'Lot 17',compReport:'Test 22',unitConfirmed:'yes'};
  const chosen=P.coffeeRows(id,'2026-11-24',state).slice(1).filter(r=>r[3]!=='CTR 2.3.1, entry 129'&&!r[3].includes('Schedule'));
  assert(chosen.length&&chosen.every(r=>r[4]===form.name));
  for(const {v:{spec},i} of W.enabledCriteria(id,state)){
    const result=String(spec.value??spec.min),entry={...state,criterion:i,result};
    assert.match(W.resultText(id,entry),/Within the cited/);
    const row=P.coffeeRows(id,'2026-11-24',entry).find(r=>r[5]===spec.parameter);
    assert(row[9].includes('Lot 17')&&row[9].includes('Test 22')&&row[9].includes('Within'));
    const outside=spec.operator==='>='?spec.value-0.01:(spec.max??spec.value)+0.01;
    assert.match(W.resultText(id,{...entry,result:outside.toFixed(2)}),/Outside/);
    for(const patch of [{reference:''},{compReport:''},{unitConfirmed:''},{result:'<1'},{criterion:'1'}])
      assert.doesNotMatch(W.resultText(id,{...entry,...patch}),/Within the cited/);
    if(id!== 'chicory')assert.equal(W.resultText(id,{...entry,coffeeForm:''}),'');
  }
}
const held=P.coffeeRows('coffee','2026-11-24',{coffeeForm:'decaffeinated_roasted_ground'}).find(r=>r[5]==='Water-soluble ash');
assert.equal(held[7],'');assert(held[9].includes('65%')&&held[14].includes('#page=6'));
const rows=P.coffeeRows(C.blend);
assert.equal(rows.filter(r=>r[5].startsWith('Coffee content')).length,4);
const caffeine=rows.filter(r=>r[5].startsWith('Caffeine')).map(r=>r[7]);assert.equal(caffeine.join(','),'≥ 0.6,≥ 1.4,≤ 0.1,≤ 0.3');
const state={coffeeForm:'instant',coffeePct:'70.25'};
assert.equal(C.ratio('70.25'),'COFFEE : CHICORY = 70.25 : 29.75');
for(const bad of ['','100','110','0','-1','NaN','80/20'])assert.equal(C.ratio(bad),'');
for(const [date,show] of [['2026-06-30',false],['2026-07-01',false],['2026-07-20',false],['2026-07-21',true],['2026-11-24',true]]){
  const r=C.labelRow(date,state);assert.equal(r.source.includes('Direction'),show);assert.equal(r.notes.includes('COFFEE 70.25%, CHICORY 29.75%'),show);
}
assert(!C.labelRow('2026-11-24',{coffeePct:'80'}).notes.includes('COFFEE 80%'));
const proof={...state,coffeeArtwork:'Proof 17',coffeeFront:'yes',coffeePdp:'100',coffeeHeight:'1',coffeePrint:'70.25',chicoryPrint:'29.750'};
for(const date of ['2026-07-21','2026-11-28','2026-12-01','2027-06-30','2027-07-01']){
  const row=C.labelRow(date,proof),planning=date<'2027-07-01';
  assert.equal(row.status.startsWith('Artwork planning'),planning);
  assert.equal(row.notes.includes('in abeyance'),planning);
  assert.match(row.notes,/COFFEE 70.25%, CHICORY 29.75%/);
  assert.match(row.notes,/Printed shares match the entered recipe/);
  assert.match(row.notes,/Minimum font height 1 mm. Measured 1 mm, meets the minimum/);
  assert.doesNotMatch(row.notes,/percentage split headed|discernible graphic|70.25 :/);
}
for(const [pdp,height,outcome] of [['99.9','0.9999999999','below'],['100.0000000000','1','meets'],['100.0000000001','1.9999999999','below'],['101','2','meets']]){
  const r=C.labelRow('2027-07-01',{...proof,coffeePdp:pdp,coffeeHeight:height});
  assert(r.notes.includes(outcome+' the minimum'));
}
for(const date of ['','2026-02-30','2027-07-01x'])assert.equal(C.labelRow(date,proof).status,'Assessment date needed');
const review=overrides=>C.labelRow('2027-07-01',{...proof,...overrides}).notes;
assert.match(review({coffeeFront:'no'}),/missing from the front/);
assert.match(review({coffeeHeight:''}),/Measure the smallest/);
assert.match(review({coffeePdp:'0'}),/positive PDP/);
assert.match(review({chicoryPrint:''}),/Enter both printed/);
assert.match(review({coffeePrint:'75',chicoryPrint:'25'}),/differ from the entered recipe/);
assert.match(review({coffeePrint:'75'}),/must total 100%/);
assert.doesNotMatch(review({coffeeArtwork:''}),/meets the minimum/);
assert.doesNotMatch(C.labelRow('2026-07-20',proof).notes,/Proof 17|font height/);
assert(P.coffeeRows(C.blend,'2026-11-28',proof).some(r=>r[9].includes('Proof 17')));
assert(!P.coffeeRows(null,'2026-11-28',proof).some(r=>r[9].includes('Proof 17')));
for(const date of ['2026-11-28','2026-12-01']){
  const open=P.openProductRows(C.blend,date).find(r=>r[3]==='Pre-packaged artwork');
  assert.equal(open[4],C.labelRow(date).status);
  assert.equal(open[10],C.labelRow(date).notes);
}
const check=(id,form,role)=>X.current(id,{coffeeForm:form,pestRole:role,pestMatrix:'coffee'}).options.some(r=>r.serial===129);
assert(check('coffee','green','product'));assert(!check('coffee','roasted_ground','product'));
assert(!check(C.blend,'instant','product'));assert(check(C.blend,'instant','ingredient'));
assert(!P.coffeeRows('coffee','2026-11-24',{coffeeForm:'roasted_ground'}).some(r=>r[5]==='Monocrotophos'));
assert(rows.some(r=>r[5]==='Monocrotophos'&&r[6]==='Ingredient sample only'&&r[7]==='0.1'&&r[14].split(' | ').some(url=>url.endsWith('#page=44'))));
assert.equal(W.pendingSourceRows().length,10);assert(W.pendingSourceRows().some(r=>r[0]===C.blend));
console.log('Verified 45 quantitative criteria, 10 forms, dated front labels and raw-bean residue scope.');
