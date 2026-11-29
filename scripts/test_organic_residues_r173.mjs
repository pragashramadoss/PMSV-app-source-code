import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dir=new URL('../fssai-helper/',import.meta.url);
const ctx=vm.createContext({});
ctx.window=ctx;
const page=fs.readFileSync(new URL('index.html',dir),'utf8');
for(const [,file] of page.matchAll(/<script src="((?:catalogue-|full-catalogue-|review-status-data|broad-contaminants)[a-z0-9-]*\.js)\?/g)){
  vm.runInContext(fs.readFileSync(new URL(file,dir),'utf8'),ctx);
}
const organic=ctx.PMSVOrganicResidues, plan=ctx.PMSVTestingPlan;
const blend='coffee-chicory-mixture',arrow='06-06-2-arrowroot',egg='10-10-2-egg-powder';
const today='2026-11-29', december='2026-12-01';
const review=ctx.PMSV_REVIEW_REGISTER.finishedSampleReview;
assert.deepEqual([review.organicProducts,review.organicReferences,review.organicIngredientReferences],[51,2223,16]);
assert(organic.source.endsWith('Gazette_Notification_Organic_Food_04_01_17.pdf#page=5'));
const sample={vetDate:today,orgRow:'raw-coffee-129',orgLot:'Organic intake 173',orgProof:'Organic certificate 173',orgReport:'Bean report 173',orgBasis:'yes',orgLoq:'.002',orgKind:'quantified',orgValue:'.005'};
const check=changes=>organic.decision(blend,{...sample,...changes},today);
const result=(changes,limit,kind)=>{
  const d=check(changes);
  assert.equal(d.limit,limit);
  assert.equal(d.kind,kind);
};
result({},'0.005','within');
result({orgValue:'0.00500000000000000001'},'0.005','above');
result({orgLoq:'0.01',orgValue:'0.01'},undefined,undefined);
assert.match(check({orgLoq:'0.01'}).status,/LOQ exceeds the assessment limit of 0.005/);
result({orgKind:'less',orgValue:'0.020'},'0.005','inconclusive');
result({orgKind:'less',orgValue:'0.005'},'0.005','within');
result({orgLoq:'.002',orgValue:'.0019'},'0.005','hold');
result({orgValue:'ND'},'0.005','hold');
result({orgKind:''},'0.005','hold');
result({orgLoq:'0.000000000000000000000001'},'0.005','within');
for(const change of [{orgRow:'other'},{orgLot:''},{orgProof:' '},{orgReport:''},{orgBasis:''},{orgLoq:''},{orgLoq:'0'},{orgLoq:'-1'},{orgLoq:'1e-3'},{vetDate:december}]){
  result(change,undefined,undefined);
}
for(const form of ['','roasted','regular_roasted_ground'])assert(!organic.decision('coffee',{...sample,coffeeForm:form},today).limit);
assert.equal(organic.decision('coffee',{...sample,coffeeForm:'green'},today).limit,'0.005');
const egg2d=organic.candidates(egg).find(r=>r.orgKey==='ingredient-1');
assert.equal(egg2d.method.printed,'0.01*');
assert.equal(organic.decision(egg,{...sample,orgRow:egg2d.orgKey},today).limit,'0.01');
const carb=organic.candidates(egg).find(r=>r.orgKey==='ingredient-23');
assert.equal(carb.method,null);
assert.match(organic.decision(egg,{...sample,orgRow:carb.orgKey},today).status,/reference LOQ/);
const documented={...sample,orgRow:carb.orgKey,orgRefLoq:'.008',orgMethodRef:'Validated matrix method M42'};
assert.equal(organic.decision(egg,documented,today).limit,'0.008');
assert.equal(organic.decision(egg,{...documented,orgRefLoq:'.001'},today).limit,'0.005');
assert(!organic.decision(egg,{...documented,orgLoq:'0.02'},today).limit);
assert.deepEqual(Array.from(organic.exportRows(egg,today,documented).find(r=>r[5]==='Carbendazim').slice(23)),['.008','Validated matrix method M42']);
const starred=organic.candidates('tea').find(r=>r.starred);
assert(starred);
assert.match(organic.decision('tea',{...sample,orgRow:starred.orgKey,orgLoq:'9999'},today).status,/starred/);
assert.equal(organic.exportRows(null,'2010-01-01').length,1);
assert.equal(organic.exportRows('not-a-product',today).length,1);
for(const id of ['05-05-1-cocoa-mass-or-cocoa-chocolate-liquor-and-cocoa-cake','05-05-1-chocolate','04-04-1-coconut-milk-powder']){
  assert.equal(organic.candidates(id).length,0);
}
for(const [date,total,pending] of [[today,27868,9],[december,27820,10]]){
  const [head,...rows]=organic.exportRows(null,date,sample);
  assert.equal(head.length,25);
  assert.equal(rows.length,2223);
  const ids=[...new Set(rows.map(r=>r[0]))];
  assert.equal(ids.length,51);
  assert(rows.every(r=>r.length===25&&r[23]===''&&r[24]===''&&r[2]===date&&r.slice(10,17).every(cell=>cell==='')&&r[18].includes('Gazette_Notification_MRL_Pesticides_03_01_2019.pdf#page=')&&r[19]===organic.source));
  for(const id of ids){
    const candidates=organic.candidates(id);
    assert.equal(new Set(candidates.map(r=>r.orgKey)).size,candidates.length);
    assert(candidates.every(r=>r.unit==='mg/kg'&&r.base!=='$'&&Number(r.base)>0&&Math.abs(Number(r.five)-Number(r.base)*.05)<1e-12));
  }
  const published=rows.filter(r=>r[20]);
  assert.equal(published.length,review.organicMethodReferences);
  assert.equal(published.length,21);
  assert(published.every(r=>r[21]==='LC-MS/MS'&&/organic%20food%20MRL.pdf#page=[1-7]$/.test(r[22])));
  assert.equal(published.filter(r=>r[3]==='Separately sampled ingredient').length,12);
  const ingredients=rows.filter(r=>r[3]==='Separately sampled ingredient');
  assert.equal(ingredients.length,16);
  assert.equal(ingredients.filter(r=>r[0]===blend&&r[4].includes('raw coffee beans')).length,1);
  assert.equal(ingredients.filter(r=>r[0]===arrow&&r[4].includes('rhizome')).length,4);
  assert.equal(ingredients.filter(r=>r[0]===egg&&/shell-free/i.test(r[4])).length,9);
  assert.equal(ingredients.filter(r=>/raw coconut water/i.test(r[4])).length,2);
  assert.equal(plan.openScope(date).size,pending);
  assert.deepEqual(new Set([...plan.openScope(date).keys()].filter(id=>organic.candidates(id).length)),new Set([blend,arrow,egg]));
  const all=plan.exportRows(null,date);
  assert.equal(all.length,total);
  assert.equal(new Set(all.slice(1).map(r=>r[0])).size,533);
  const conditional=all.filter(r=>r[2]===organic.area);
  assert.equal(conditional.length,51);
  assert(conditional.every(r=>!r[7]&&!r[8]&&r[14].includes(organic.source)));
  const focused=organic.exportRows(blend,date,{...sample,vetDate:date});
  assert.equal(focused.length,2);
  assert.deepEqual(Array.from(focused[1].slice(7,17)),['0.1','','0.005','.002','0.005',sample.orgLot,sample.orgProof,sample.orgReport,'.005','At or below the cited limit']);
  const individual=plan.exportRows(blend,date,false,{...sample,vetDate:date}).find(r=>r[2]===organic.area);
  assert.equal(individual[7],'0.005');
  assert.equal(individual[8],'mg/kg');
  for(const value of [sample.orgLot,sample.orgProof,sample.orgReport])assert(individual[9].includes(value));
}
console.log('Verified domestic base MRLs, exact organic limits, LOQ and result boundaries, ingredient scope, private worksheet exports and two public 533-product plans.');
