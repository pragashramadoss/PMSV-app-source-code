'use strict';
// PMSV helper: checkpoint 170, independent candidate screen, not integrated or approved.
// Parent R515 d86ba7269e3dddb903b07bd37109ec4e48f73ca8.
// FSSAI 2.1.11(2), Chapter 2.1, v3 07.05.2025 pp. 35–38.
// https://www.fssai.gov.in/docs/food-law/regulations/compendium/food-products-standards/Chapter%202_1_Dairy_products_and_analogues.pdf#page=35
// Appendix B v2 04.11.2024 Tables 2A/2B row 7:
// https://www.fssai.gov.in/docs/food-law/regulations/compendium/food-products-standards/Appendix%20B%281%29.pdf#page=12
// Appendix A v3 01.08.2025 pp.90–91 and notes 6,10,15,33,196,259:
 // https://fssai.gov.in/upload/uploadfiles/files/Appendix%20A%283%29.pdf#page=91
// 24 July 2023 order — historical interim calculation ONLY:
// https://www.fssai.gov.in/docs/food-testing/manuals-method/Revised%20Order_Dairy%20Whitener.pdf
// The complete 25.05.2026 published manual was retrieved 19 Dec 2026 IST.
// Revision list: only 01.009:2022, sodium chloride in milk, rev 1.0 dated 22.05.2026.
// 01.061 pp169–172, 01.062 pp173–174 and 01.064 pp178–180 remain rev 0.0.
// The published pages retain sucrose-based calculations; the July 2023 separate order
// explicitly applies until a dedicated dextrose/maltodextrin method exists. No dedicated
// quantitative dairy-whitener method found in retrieved manual; no approval inferred.
// https://fssai.gov.in/docs/food-testing/manuals-method/Manual-Dairy-Revision1.pdf
// This module cannot approve a SKU, claim, analytical method or completed audit.

const names = Object.freeze({
  skim: 'Skimmed Milk Dairy Whitener', low: 'Low Fat Dairy Whitener',
  medium: 'Medium Fat Dairy Whitener', high: 'High Fat Dairy Whitener'
});
const finite = (v, max = Infinity) => typeof v === 'number' &&
  Number.isFinite(v) && v >= 0 && v <= max;
function variant(fat) {
  if (!finite(fat, 100)) return null;
  if (fat <= 1.5) return 'skim';
  if (fat < 10) return 'low';
  if (fat < 20) return 'medium';
  return 'high';
}
const MIC = Object.freeze({
  APC: {n:5,c:2,m:30000,M:50000, stage:'process hygiene',unit:'CFU/g'},
  coliform: {n:5,c:2,m:10,M:50,stage:'process hygiene',unit:'CFU/g'},
  staph: {n:5,c:2,m:10,M:100,stage:'process hygiene',unit:'CFU/g'},
  salmonella: {n:5,c:0,stage:'food safety',unit:'absent/25 g'},
  listeria: {n:5,c:0,stage:'food safety',unit:'absent/1 g'},
  bacillus: {n:5,c:3,m:500,M:1000,stage:'food safety',unit:'CFU/g'},
  src: {n:5,c:3,m:50,M:100,stage:'food safety',unit:'CFU/g'}
});
function microScreen(samples) {
  const issues = [];
  for (const [k,s] of Object.entries(MIC)) {
    const a = samples && samples[k];
    // Reject missing slots, sparse arrays, samples with unknown result, wrong count.
    if (!Array.isArray(a) || a.length !== s.n || !Array.from(a).every(
      v => s.m === undefined ? v === 'absent' : finite(v,s.M))) {
      issues.push(k+': missing/invalid result or unit exceeds M/presence'); continue;
    }
    if (s.m !== undefined && a.filter(v => v>s.m).length>s.c)
      issues.push(k+': number above m exceeds c');
  }
  return issues;
}
// Returns only a labelled illustration of the 2023 order, never a current method conclusion.
// Analytical sucrose and separately quantified/declared dextrose and maltodextrin are independent
// inputs. Do not subtract intrinsic milk lactose; do not substitute label total/added sugars.
function historicalMSNF({moisture, milkFat, sucrose, dextrose, maltodextrin, nitrogen}={}) {
  if (![moisture,milkFat,sucrose,dextrose,maltodextrin,nitrogen].every(v=>finite(v,100)))
    return null;
  const addedCarb=sucrose+dextrose+maltodextrin;
  const msnf=100-moisture-milkFat-addedCarb;
  const milkProteinAsSold=6.38*nitrogen;
  if (!(msnf>0) || milkProteinAsSold>msnf) return null;
  return {referenceOnly:true, orderDate:'2023-07-24', addedCarb, msnf,
    milkProteinAsSold, milkProteinMSNF:100*milkProteinAsSold/msnf};
}

// Method reconciliation candidate: official 2022 01.064 arithmetic and 2023
// 01.062 interim order are deliberately separate denominators.
// Current revision list and product pages verified. Reconcile separate order applicability.
// https://fssai.gov.in/upload/uploadfiles/files/Manual_Dairy_07_10_2022.pdf#page=181
// https://www.fssai.gov.in/upload/uploadfiles/files/Revised%20Order_Dairy%20Whitener.pdf
function historicalAsh({moisture,milkFat,sucrose,ashAsSold}={}) {
  if(![moisture,milkFat,sucrose,ashAsSold].every(v=>finite(v,100)))return null;
  const denom=100-moisture-milkFat-sucrose;
  if(!(denom>0)||ashAsSold>denom)return null;
  const adjusted=100*ashAsSold/denom;
  return {referenceOnly:true,method:'FSSAI 01.064:2022',denominator:denom,
    ashAsSold,ashMoistureSugarFatFree:adjusted,withinReferenceCeiling:adjusted<=9.3};
}
const METHOD_SOURCE=Object.freeze({
  revisionPdf:'https://fssai.gov.in/docs/food-testing/manuals-method/Manual-Dairy-Revision1.pdf',
  uploadDate:'2026-05-25',revisionDate:'2026-05-22',revisionListMethod:'FSSAI 01.009:2022',
  revisionListSubject:'Sodium chloride in milk',revisionListRevision:'1.0',
  productPagesVerified:true,
  productPages:Object.freeze({sucrose:"169–172",proteinMSNF:"173–174",ash:"178–180"}),
  productMethodsRevision:"0.0",dedicatedQuantitativeDextroseMaltodextrinMethodInManual:false,
  interimOrderListed:true,manualCurrentPagesNeeded:false,
  externalSupersessionCheckNeeded:true,interimOrderConditional:true
});
const METHODS=Object.freeze({
  moisture:['FSSAI 01.056:2022','% m/m','free moisture'],
  fat:['FSSAI 01.057:2022','% m/m','as sold'],
  sucrose:['FSSAI 01.061:2022','% m/m','analytical sucrose'],
  nitrogen:['FSSAI 01.027:2022','% m/m','as sold milk nitrogen'],
  ash:['FSSAI 01.064:2022','% m/m','as sold total ash']
});
// 01.058 Gerber scope is whole milk powder only: do not apply automatically
// to dairy whitener despite the generic cross-reference in 01.062/064.
const DIRECT_METHODS=Object.freeze({
  acidity:['FSSAI 01.060:2022','% m/m','as lactic acid','acidityLactic'],
  acidInsolubleAsh:['FSSAI 01.065:2022','% m/m','as sold','acidInsolubleAsh'],
  insolubility:['FSSAI 01.068:2022','mL','method-specific sediment volume','insolubilityML'],
  scorched:['FSSAI 01.070:2022','disc','reference disc comparison','scorchedDisc']
});
const hasText=x=>typeof x==='string'&&x.trim().length>0;
function methodReconciliation(x={}) {
  const ev=x.methodEvidence||{},records=ev.records||{},issues=[];
  const selected={};
  if(!hasText(ev.sampleID)||!hasText(ev.labReportRef)||ev.labScopeVerified!==true||
     ev.sameRepresentativeSample!==true)
    issues.push('method evidence: sample identity, lab report and scope must be verified');
  for(const [k,[route,u,b]] of Object.entries(METHODS)){
    const q=records[k];
    if(!q||q.sampleID!==ev.sampleID||!hasText(q.reportRef)||q.unit!==u||q.basis!==b||
       !route.split('|').includes(q.method)||!finite(q.value,100)){
      issues.push(k+': documented method, basis and same sample result required');continue;
    }
    selected[k]=q.value;
  }
  for(const k of ['dextrose','maltodextrin']){
    const q=records[k];
    // Historical conditional route only; no inferred zero from ingredient absence.
    if(!q||q.sampleID!==ev.sampleID||!hasText(q.reportRef)||q.unit!=='% m/m'||
       q.basis!=='as sold added carbohydrate'||q.origin!=='label under interim order'||
       !finite(q.value,100))issues.push(k+': distinct label-derived amount and trace required for interim calculation');
    else selected[k]=q.value;
  }
  for(const [k,[method,unit,basis,field]] of Object.entries(DIRECT_METHODS)){
    const q=records[k],categorical=k==='scorched';
    if(!q||q.sampleID!==ev.sampleID||!hasText(q.reportRef)||q.unit!==unit||q.basis!==basis||
       q.method!==method||(categorical?!['A','B','C','D'].includes(q.value):!finite(q.value))||
       q.methodConditionsVerified!==true){
      issues.push(k+': method-specific report and condition evidence required');continue;
    }
    if(categorical?q.value!==x[field]:!finite(x[field])||Math.abs(q.value-x[field])>0.005000001)
      issues.push(k+': report result conflicts with product record');
    const lim=k==='acidity'?(variant(x.milkFat)==='high'?1.2:1.5):k==='acidInsolubleAsh'?.1:1.5;
    if(categorical?!['A','B'].includes(q.value):q.value>lim)
      issues.push(k+': report result exceeds composition limit');
  }
  // Apply exact limits to the underlying measured result, independently
  // of the display-precision consistency check. A near-boundary declaration
  // cannot turn a measured exceedance or different legal fat variant into a pass.
  if(Object.hasOwn(selected,'moisture')&&selected.moisture>4)
    issues.push('underlying moisture result exceeds 4%; display reconciliation is not tolerance');
  if(Object.hasOwn(selected,'sucrose')&&selected.sucrose>18)
    issues.push('underlying analytical sucrose result exceeds 18%; display reconciliation is not tolerance');
  if(Object.hasOwn(selected,'fat')&&variant(selected.fat)!==variant(x.milkFat))
    issues.push('underlying measured fat crosses legal variant boundary');
  // Use the measured fat variant to evaluate the direct acidity result too.
  const acidity=records.acidity;
  if(Object.hasOwn(selected,'fat')&&acidity?.sampleID===ev.sampleID&&
     acidity?.method===DIRECT_METHODS.acidity[0]&&acidity?.unit==='% m/m'&&
     acidity?.basis==='as lactic acid'&&acidity?.methodConditionsVerified===true&&
     hasText(acidity?.reportRef)&&finite(acidity?.value)&&
     acidity.value>(variant(selected.fat)==='high'?1.2:1.5))
    issues.push('underlying acidity result exceeds measured-fat variant limit');
  let protein=null,ash=null;
  if(Object.keys(selected).length===7){
    protein=historicalMSNF({moisture:selected.moisture,milkFat:selected.fat,sucrose:selected.sucrose,
      dextrose:selected.dextrose,maltodextrin:selected.maltodextrin,nitrogen:selected.nitrogen});
    ash=historicalAsh({moisture:selected.moisture,milkFat:selected.fat,sucrose:selected.sucrose,ashAsSold:selected.ash});
    if(!protein||!ash)issues.push('method reconciliation: nonphysical mass balance or divisor');
    else {
      // Same sample on the as-sold mass basis; total ash and protein cannot
      // each take up the same non-fat solids. No inference about legal ash basis.
      if(protein.milkProteinAsSold+selected.ash>protein.msnf+1e-9)
        issues.push('underlying protein plus ash exceeds interim milk non-fat solids; reconcile assay and ingredient basis');
      const delta=(a,b)=>!finite(a,100)||Math.abs(a-b)>0.005000001;
      if(delta(x.moisture,selected.moisture)||delta(x.milkFat,selected.fat)||
         delta(x.addedSugarAsSucrose,selected.sucrose))
        issues.push('reported composition conflicts with underlying same-sample analysis');
      if(delta(x.milkProteinMSNF,protein.milkProteinMSNF)||
         delta(x.actualProteinAsSold,protein.milkProteinAsSold))
        issues.push('reported protein conflicts with interim MSNF and as-sold nitrogen cross-check');
      if(delta(x.ashMoistureSugarFatFree,ash.ashMoistureSugarFatFree))
        issues.push('reported ash conflicts with distinct 01.064 sugar-free calculation');
      if(protein.milkProteinMSNF<34||!ash.withinReferenceCeiling)
        issues.push('reference arithmetic crosses statutory composition limit; no rounding allowance');
    }
  }
  // 0.005 consistency tolerance is only the two-decimal approximation for
  // reference arithmetic; real reported legal limits remain strict.
  return {status:'REFERENCE_ONLY',source:METHOD_SOURCE,protein,ash,issues,
    outstanding:['Any separate superseding method/order beyond retrieved current 2026 manual',
      'Current applicability of the conditional 2023 label route and sugar basis in ash',
      'Verified laboratory/authority evidence for actual product']};
}

// Parent category 1.5.1 permissions only under the hierarchy, no direct extra
// entries in 1.5.1.1, no import from non-dairy analogues. These are individual
// screening ceilings. Exact legal authority, basis, group and GMP still needed.
const ADD=Object.freeze({
  ascorbylEsters:500,bhaFatBasis:100,bhtFatBasis:200,caAlAsAl:265,
  datem:10000,phosphatesAsP:3000,pdms:10,propylGallate:200,naAlMass:265,sucroglycerides:10000
});
function additiveScreen(x={}) {
  const a=x.additive||{}, issues=[];
  for(const [k,m] of Object.entries(ADD))
    if(!finite(a[k],m))issues.push(k+': missing/invalid or above Table 1 individual cap');
  if(!finite(a.naAlElement,a.naAlMass)||a.caAlAsAl+a.naAlElement>265)
    issues.push('INS 554/556 combined Al screen or basis missing');
  if((a.bhaFatBasis>0||a.bhtFatBasis>0)&&!(x.milkFat>0))
    issues.push('fat-basis antioxidant with unavailable/zero fat basis');
  if([a.bhaFatBasis,a.bhtFatBasis,a.propylGallate].filter(v=>v>0).length>1&&a.groupEvidence!==true)
    issues.push('note 196 group: reconcile common mass basis and combined permitted limit');
  if(a.exactScopeBasisVerified!==true||a.otherUnresolved!==false)
    issues.push('check technological need, authorized formulation, GMP/carry-over and exact basis; analogue permissions not transferred');
  return issues;
}

// 18 December 2026 retry: explicit legal sample basis, do not convert from powder
// to as-consumed automatically. Residual category limits are candidate screens;
// validate applicable specific category and effective amendments for the actual sample.
// CTR vIX 03.02.2026 2.1.1, 2.2.1, 2.3.2(2), 2.5.1; 14.05.2026 amendment
// effective 01.12.2026 omits 2.3.2(1), not (2).
const CONTAM = Object.freeze({
  leadConsumed: [0.02,'mg/kg','secondary milk product as consumed'],
  copper: [30,'mg/kg','finished powder'],
  arsenic: [1.1,'mg/kg','finished powder'],
  tin: [250,'mg/kg','finished powder'],
  cadmium: [1.5,'mg/kg','finished powder'],
  mercury: [1,'mg/kg','finished powder'],
  methylMercury: [0.25,'mg/kg','finished powder'],
  melamine: [2.5,'mg/kg','finished powder'],
  milkLead: [0.02,'mg/kg','liquid milk input'],
  milkArsenic: [0.1,'mg/kg','liquid milk input'],
  milkAFM1: [0.5,'ug/kg','liquid milk input'],
  skimMilkPowderAFM1: [6,'ug/kg','skim milk powder input'],
  wholeMilkPowderAFM1: [4,'ug/kg','whole milk powder input']
});
const EMRL = Object.freeze({
  carbadox:0.001,chloramphenicol:0.0003,chlorpromazine:0.001,clenbuterol:0.001,
  colistin:0.001,crystalVioletGroup:0.001,glycopeptides:0.001,malachiteGreenGroup:0.001,
  nitrofuransGroup:0.001,streptomycinGroup:0.001,nitroimidazolesGroup:0.001,
  steroids:0.001,stilbenes:0.001,sulphamethoxazole:0.001
});
// A valid numeric result alone cannot represent "not detected". ND must have an
// adequate positive reporting limit; grouping and method evidence mandatory.
function sampleOkay(record, limit, unit, basis) {
  if (!record || record.unit!==unit || record.basis!==basis ||
      record.labScopeVerified!==true || record.analyteDefinitionVerified!==true) return false;
  if (record.status==='ND') return finite(record.reportingLimit,limit) &&
      record.reportingLimit>0 && record.value===undefined;
  if (record.status!=='quantified') return false;
  return finite(record.reportingLimit,limit) && record.reportingLimit>0 &&
      finite(record.value,limit) && record.value>=record.reportingLimit;
}
function contaminantScreen(x={}) {
  const issues=[], data=x.contaminants||{}, vet=x.prohibitedResidues||{};
  const inputs=x.milkInputs;
  if (!Array.isArray(inputs)||!inputs.length||new Set(inputs).size!==inputs.length||
      !inputs.every(v=>['liquid','skim powder','whole powder','other dairy'].includes(v))||
      x.milkInputScopeVerified!==true) issues.push('milk input types and scope not established');
  const applicable=Object.keys(CONTAM).filter(k=>!['milkLead','milkArsenic','milkAFM1','skimMilkPowderAFM1','wholeMilkPowderAFM1'].includes(k));
  if (Array.isArray(inputs)&&inputs.includes('liquid')) applicable.push('milkLead','milkArsenic','milkAFM1');
  if (Array.isArray(inputs)&&inputs.includes('skim powder')) applicable.push('skimMilkPowderAFM1');
  if (Array.isArray(inputs)&&inputs.includes('whole powder')) applicable.push('wholeMilkPowderAFM1');
  if (Array.isArray(inputs)&&inputs.some(v=>v!=='liquid')&&x.powderIngredientMetalBasisVerified!==true)
    issues.push('powder ingredient metal concentration-factor/specific category assessment missing');
  for(const k of applicable) if(!sampleOkay(data[k],...CONTAM[k])) issues.push(k+': sample result, legal basis or limit unresolved');
  if(x.consumedBasisVerified!==true||x.finishedContaminantMappingVerified!==true)
    issues.push('lead as-consumed and finished-powder category mapping evidence required');
  if(x.finishedAFM1ScopeVerified!==true) issues.push('finished AFM1 category/risk assessment outstanding; do not transfer milk-powder input limit');
  for(const [k,m] of Object.entries(EMRL))
    if(!sampleOkay(vet[k],m,'mg/kg','finished powder')) issues.push(k+': EMRL, grouped markers or lab evidence unresolved');
  if(x.prohibitedUseAbsent!==true) issues.push('prohibited drug use has not been ruled out; EMRL is not permission');
  if(data.mercury?.status==='quantified'&&data.methylMercury?.status==='quantified'&&data.methylMercury.value>data.mercury.value)issues.push('methyl mercury exceeds total mercury: reconcile consistent analytical basis');
  if(x.otherResidueScopeVerified!==true) issues.push('pesticide, permitted-use veterinary drug and conditional toxin evidence outstanding');
  return issues;
}
// Note 33: assess phosphates as elemental phosphorus. The input for the permitted
// additive calculation is not interchangeable with lab total P. No automated
// dilution or subtraction of a speculative natural P estimate.
function phosphorusScreen(x={}) {
  const a=x.additive||{}, issues=[];
  const ev=x.additiveBasisEvidence||{}, prepared=ev.preparedTotalP;
  // Physical total >= added comparison must use matching matrix. A prepared
  // drink may contain additional P not present in the powder portion.
  const comparisonTotal=ev.addedPComparisonBasis==='as-sold powder'?a.phosphorusTotalAsSold:
    ev.addedPComparisonBasis==='actual as consumed'&&prepared?.unit==='mg/kg elemental P'&&
    prepared?.basis==='actual as consumed'&&nonempty(prepared.reportRef)&&nonempty(prepared.sampleRef)?prepared.value:null;
  if(!finite(a.phosphorusTotalAsSold,1000000)||!finite(a.phosphatesAsP,3000)||
      !finite(comparisonTotal,1000000)||comparisonTotal<a.phosphatesAsP||
      a.phosphateBasisResolved!==true||
      typeof a.phosphateEvidenceRef!=='string'||!a.phosphateEvidenceRef.trim())
    issues.push('phosphorus as elemental P: same-matrix total, added, basis and evidence must be reconciled');
  if(finite(a.phosphorusTotalAsSold)&&a.phosphorusTotalAsSold>3000&&
      (typeof a.phosphateAuthorityRef!=='string'||!a.phosphateAuthorityRef.trim()))
    issues.push('total P above 3000 mg/kg: independent written scope/method review required; neither automatic pass nor statutory failure');
  return issues;
}
// R515 candidate v8 — a numerical flag from a powder measurement cannot be
// compared to a different legal basis merely by selecting a checkbox.
// FSSR 3.1.1(6): default final-food-as-consumed basis unless otherwise specified.
// Appendix A v3 Table 1 p90-91: 1.5.1 parent, note 15 for BHA/BHT,
// note 33 for phosphates. Note 196 groups BHA/BHT/propyl gallate; no
// unverified numerical combined cap or automatic natural-P subtraction.
const ADD_BASIS_SOURCE=Object.freeze({
  rule:'3.1.1(6)',
  chapter:'https://fssai.gov.in/upload/uploadfiles/files/Chapter%203_Substances_added_to_food.pdf#page=2',
  table:'https://fssai.gov.in/upload/uploadfiles/files/Appendix%20A%283%29.pdf#page=91',
  note196:'https://www.fssai.gov.in/docs/food-law/regulations/compendium/food-products-standards/Appendix%20A%284%29.pdf',
  phosphateScope:'UNRESOLVED: regulatory use basis and intrinsic vs added P',
  groupScope:'UNRESOLVED: note 196 arithmetic with differing constituent bases'
});
const PHOS_REFERENCE_INS=Object.freeze(['338','339(i)','339(ii)','339(iii)','340(i)','340(ii)','340(iii)',
  '341(i)','341(ii)','341(iii)','342(i)','342(ii)','343(i)','343(ii)','343(iii)',
  '450(i)','450(ii)','450(iii)','450(v)','450(vi)','450(vii)','451(i)','451(ii)',
  '452(i)','452(ii)','452(iii)','452(iv)','452(v)']);
const nonempty=(v)=>typeof v==='string'&&v.trim().length>0;
const positive=(v,max=Infinity)=>finite(v,max)&&v>0;
// Formula input is elemental-P assay as supplied, not an assumed stoichiometric
// conversion or dry-basis supplier assay. No P2O5 or salt mass accepted as P.
function additiveBasisReconciliation(x={}) {
  const ev=x.additiveBasisEvidence, a=x.additive||{}, issues=[];
  const out={status:'REFERENCE_ONLY',source:ADD_BASIS_SOURCE,issues,phosphorus:null,antioxidants:null,preparation:null};
  if(!ev||typeof ev!=='object') {issues.push('additive basis: preparation, batch formulation and analytical trace required');return out;}
  const pow=ev.powderG, consumed=ev.consumedG, batch=ev.batchPowderKG;
  let ratio=null;
  if(!positive(pow)||!positive(consumed)||consumed<pow||!positive(batch)||
     !['as-sold powder','documented preparation'].includes(ev.route)||
     (ev.route==='as-sold powder'&&pow!==consumed)||
     (ev.route==='documented preparation'&&pow>=consumed)||
     !nonempty(ev.preparationRef)||!nonempty(ev.legalMatrixRef)||
     !nonempty(ev.batchRef)||ev.allUseRoutesReviewed!==true)
    issues.push('document representative actual consumption mass, legal basis and batch; no arbitrary dilution');
  else ratio=pow/consumed;

  // The dilution ratio alone is not proof of final additive contribution. Every
  // non-powder constituent in the actual intact consumed matrix is separately
  // inventoried, with explicit zero evidence if absent; mass loss/retention is
  // not assumed. This is diagnostic only, not an interpretation of legal scope.
  let prep=null;
  if(ratio!==null){
    const rows=ev.otherPreparationIngredients;
    if(ev.preparationInventoryComplete!==true||ev.preparationRetentionVerified!==true||
       !Array.isArray(rows)||!Array.from(rows).every(r=>r&&nonempty(r.id)&&
         positive(r.retainedG,consumed)&&r.assayBasis==='mg/kg in retained ingredient'&&
         finite(r.addedElementalP,1000000)&&finite(r.totalElementalP,1000000)&&
         r.addedElementalP<=r.totalElementalP&&['bha','bht','propylGallate'].every(k=>finite(r[k],1000000))&&
         nonempty(r.compositionRef)&&nonempty(r.retentionRef))||
       (Array.isArray(rows)&&new Set(rows.map(r=>r?.id)).size!==rows.length)||
       (Array.isArray(rows)&&Math.abs(rows.reduce((sum,r)=>sum+(r?.retainedG||0),0)-(consumed-pow))>1e-8)){
      issues.push('preparation inventory: all additional retained ingredient masses and elemental P/antioxidant evidence required, including documented zeros');
    }else{
      const contribution=k=>rows.reduce((sum,r)=>sum+r.retainedG/consumed*r[k],0);
      prep={otherRetainedG:consumed-pow,addedP:contribution('addedElementalP'),totalP:contribution('totalElementalP'),
        bha:contribution('bha'),bht:contribution('bht'),propylGallate:contribution('propylGallate')};
      out.preparation=prep;
    }
  }

  let addedP=null;
  if(!Array.isArray(ev.phosphateInputs)||ev.phosphateInventoryComplete!==true||
     !Array.from(ev.phosphateInputs).every(r=>r&&nonempty(r.id)&&PHOS_REFERENCE_INS.includes(r.ins)&&
       ['direct','carry-over'].includes(r.route)&&positive(r.inputKG,batch)&&positive(r.pctElementalPAsSupplied,100)&&
       r.assayBasis==='elemental P mass percent as supplied'&&nonempty(r.coaRef)&&nonempty(r.formulaRef)&&
       nonempty(r.currentPermissionRef))||
     new Set(ev.phosphateInputs?.map(r=>r?.id)).size!==ev.phosphateInputs?.length||
     (Array.isArray(ev.phosphateInputs)&&ev.phosphateInputs.reduce((sum,r)=>sum+(r?.inputKG||0),0)>batch))
    issues.push('phosphate inventory: require separate authorized INS rows, as-supplied elemental-P assay and batch trace');
  else if(positive(batch)) addedP=ev.phosphateInputs.reduce((sum,r)=>sum+(r.inputKG/batch)*(r.pctElementalPAsSupplied/100)*1000000,0);
  if(addedP!==null&&(!finite(addedP,1000000)||!finite(a.phosphorusTotalAsSold,1000000)||addedP>a.phosphorusTotalAsSold))
    issues.push('calculated added elemental P exceeds measured powder total or is nonphysical; reconcile evidence');
  if(addedP!==null&&ratio!==null){
    const addedConsumed=addedP*ratio;
    const powderContribution=finite(a.phosphorusTotalAsSold,1000000)?a.phosphorusTotalAsSold*ratio:null;
    // Prepared total includes other ingredients, which may not be P-free. Do not
    // claim powder contribution is a laboratory result or a finished total.
    const prepared=ev.preparedTotalP;
    if(!prepared||prepared.unit!=='mg/kg elemental P'||prepared.basis!=='actual as consumed'||
       !finite(prepared.value,1000000)||!nonempty(prepared.reportRef)||!nonempty(prepared.sampleRef)||
       (powderContribution!==null&&prepared.value+1e-8<powderContribution))
      issues.push('prepared total P needs matching consumed-matrix report; powder contribution is not total P');
    const modeledPreparedAdded=prep===null?null:addedConsumed+prep.addedP;
    const modeledPreparedTotal=prep===null||powderContribution===null?null:powderContribution+prep.totalP;
    if(modeledPreparedTotal!==null&&finite(prepared?.value,1000000)&&prepared.value+1e-8<modeledPreparedTotal)
      issues.push('prepared total elemental P is below modeled combined ingredient contribution; reconcile retention/analysis');
    const legalAdded=ev.addedPComparisonBasis==='as-sold powder'?addedP:
       ev.addedPComparisonBasis==='actual as consumed'?modeledPreparedAdded:null;
    if(legalAdded===null||!finite(a.phosphatesAsP,3000)||Math.abs(a.phosphatesAsP-legalAdded)>0.005000001)
      issues.push('reported phosphate group value does not reconcile to explicitly selected legal matrix');
    if(legalAdded!==null&&legalAdded>3000)
      issues.push('calculated added P alone exceeds 3000 mg/kg on selected matrix; authority review');
    if((a.phosphorusTotalAsSold>3000||(prepared&&prepared.value>3000))&&!nonempty(ev.phosphorusScopeAuthorityRef))
      issues.push('total P above 3000 on at least one matrix: unresolved scope; no release or subtraction');
    out.phosphorus={addedPAsSold:addedP,addedPContributionAsConsumed:addedConsumed,
      measuredTotalPAsSold:a.phosphorusTotalAsSold,calculatedPowderPContributionAsConsumed:powderContribution,
      measuredPreparedTotalP:finite(prepared?.value,1000000)?prepared.value:null,
      additionalIngredientsAddedPContribution:prep?.addedP??null,modeledPreparedAddedP:modeledPreparedAdded,
      modeledPreparedTotalP:modeledPreparedTotal,legalAddedPComparison:legalAdded,
      status:'AUTHORITY_REVIEW_REQUIRED'};
  }
  // Individual antioxidants, normalize each measured powder mg/kg to both
  // powder and fat basis. Then show common-basis totals for expert review only.
  const ao=ev.antioxidantsAsSold;
  if(!ao||!nonempty(ev.antioxidantReportRef)||!['as-sold powder','actual as consumed'].includes(ev.propylGallateComparisonBasis)||
     !['bha','bht','propylGallate'].every(k=>finite(ao[k],1000000))||!finite(x.milkFat,100))
    issues.push('antioxidant matrix and quantified as-sold mg/kg evidence missing');
  else if((ao.bha>0||ao.bht>0)&&x.milkFat===0)
    issues.push('cannot calculate fat-basis concentration when fat is zero');
  else if(ratio!==null){
    const b= x.milkFat>0?ao.bha*100/x.milkFat:0;
    const h= x.milkFat>0?ao.bht*100/x.milkFat:0;
    const p=ev.propylGallateComparisonBasis==='as-sold powder'?ao.propylGallate:prep===null?null:ao.propylGallate*ratio+prep.propylGallate;
    if(p===null) issues.push('propyl gallate consumed-matrix preparation contribution not established');
    if(b>100||h>200||(p!==null&&p>200)) issues.push('individual antioxidant candidate ceiling exceeded on declared legal basis');
    if(![['bhaFatBasis',b],['bhtFatBasis',h],['propylGallate',p]].every(([k,v])=>finite(v)&&finite(a[k])&&Math.abs(a[k]-v)<=0.005000001))
      issues.push('reported antioxidant values fail basis-conversion reconciliation');
    const extraAntioxidant=prep!==null&&[prep.bha,prep.bht,prep.propylGallate].some(v=>v>0);
    if(extraAntioxidant) issues.push('additional preparation antioxidant contribution: prepared fat basis and legal scope require authority review');
    const groupPresence=prep===null?null:[ao.bha*ratio+prep.bha,ao.bht*ratio+prep.bht,ao.propylGallate*ratio+prep.propylGallate];
    const grouped=(groupPresence??[ao.bha,ao.bht,ao.propylGallate]).filter(v=>v>0).length>1;
    if(grouped) issues.push('note 196 combined antioxidant use: numerical combined cap not verified; HOLD regardless of input flags');
    out.antioxidants={bhaFatBasis:b,bhtFatBasis:h,propylGallateSelectedBasis:p,
      summedAsSold:ao.bha+ao.bht+ao.propylGallate, summedPowderContributionAsConsumed:(ao.bha+ao.bht+ao.propylGallate)*ratio,
      modeledPreparedAntioxidants:groupPresence===null?null:{bha:groupPresence[0],bht:groupPresence[1],propylGallate:groupPresence[2]},
      summedFatBasis:x.milkFat>0?(ao.bha+ao.bht+ao.propylGallate)*100/x.milkFat:null,
      status:grouped||extraAntioxidant||prep===null?'AUTHORITY_REVIEW_REQUIRED':'REFERENCE_ONLY'};
  }
  return out;
}



// 18 Dec 2026 regulatory label review. This candidate does not infer permission
// from a nutrition declaration or treat a future amendment as operative today.
const RDA=Object.freeze({energy:2000,fat:67,sat:22,trans:2,added:50,sodium:2000});
const SML=Object.freeze({barium:1,cobalt:.05,copper:5,iron:48,lithium:.6,manganese:.6,zinc:25,antimony:.04,dehp:1.5});
function nutritionCalc(x={}) {
  const a=x.nutrition||{};
  const p=x.actualProteinAsSold,c=x.availableCarbohydrate,f=x.actualFatAsSold;
  if(![p,c,f,x.totalSugars,x.panelAddedSugars,x.saturatedFat,x.transFat,
       a.polyols,a.erythritol,a.fibre,a.organicAcid,a.ethanol,a.naturalTransFat,
       x.moisture].every(v=>finite(v,100))||!finite(x.sodiumMG,100000)||
       !finite(a.servingG,1000000)||a.servingG===0||!finite(a.packG,1000000)||
       a.packG===0||a.servingG>a.packG||a.carbohydrateBasisVerified!==true||
       a.naturalTransFat>x.transFat||x.saturatedFat+x.transFat>f+1e-9||
       x.totalSugars+a.polyols+a.erythritol>c+1e-9||x.panelAddedSugars>x.totalSugars||
       p+c+f+a.fibre+a.organicAcid+a.ethanol+x.moisture>100+1e-9||
       (f>.5&&!finite(a.cholesterolMG,100000))) return null;
  // Available carbohydrate above includes polyols and erythritol but not fibre,
  // organic acids or ethanol; do not double-count energy contributions.
  const energy=4*(c-a.polyols-a.erythritol)+2*a.polyols+4*p+9*f+
       2*a.fibre+3*a.organicAcid+7*a.ethanol;
  const per100={energy,protein:p,carb:c,totalSugars:x.totalSugars,added:x.panelAddedSugars,
    fat:f,sat:x.saturatedFat,trans:x.transFat-a.naturalTransFat,sodium:x.sodiumMG,cholesterol:a.cholesterolMG};
  const perServe=Object.fromEntries(Object.entries(per100).filter(([,v])=>finite(v)).map(([k,v])=>[k,v*a.servingG/100]));
  const percentRDA=Object.fromEntries(Object.entries(RDA).filter(([k])=>f>.5||!['sat','trans'].includes(k)).map(([k,v])=>[k,100*perServe[k]/v]));
  const required=['energy','protein','carb','totalSugars','added','fat','sodium'];
  if(f>.5) required.push('sat','trans','cholesterol');
  return {per100,perServe,percentRDA,required,servings:a.packG/a.servingG,
    unit:'g',natTransExcluded:a.naturalTransFat,
    note:'Calculated as-sold powder; no milk or water added by consumer. Check declared rounding independently.'};
}
// ± half a unit at the stated display precision, not a statutory nutrient
// tolerance or permission to round a claim away from its actual result.
function displayMatches(declaration,expected) {
  if(!declaration||!finite(declaration.value)||!Number.isInteger(declaration.decimals)||
     declaration.decimals<0||declaration.decimals>6||!finite(expected))return false;
  const step=10**-declaration.decimals;
  if(Math.abs(declaration.value/step-Math.round(declaration.value/step))>1e-6)return false;
  return Math.abs(declaration.value-expected)<=step/2+1e-9;
}
function panelScreen(x={}) {
  const a=x.nutrition||{}, result=nutritionCalc(x),issues=[];
  if(!result)return ['nutrition panel: missing data or incompatible as-sold mass/energy/serving basis'];
  if(!['per100g','single consumption pack'].includes(a.basis)||
     (a.basis==='single consumption pack'&&(a.singleConsumptionPackVerified!==true||a.servingG!==a.packG)))
    return ['nutrition panel: invalid declaration basis'];
  const expected=a.basis==='per100g'?result.per100:result.perServe;
  for(const k of result.required) if(!displayMatches(a.declared?.[k],expected[k]))issues.push('panel '+k+': absent or inconsistent declaration');
  for(const [k,v] of Object.entries(result.percentRDA))
    if(!displayMatches(a.declaredRDA?.[k],v))issues.push('per serve RDA '+k+': absent or inconsistent declaration');
  if(!displayMatches(a.declaredServings,result.servings)||a.shelfLifePanelEvidence!==true||
     a.nitrogenFactorEvidence!==true||a.naturalTransBasisVerified!==true||
     a.servingMetricDeclaration!==true)issues.push('servings, protein nitrogen factor, trans-fat basis or shelf-life label review incomplete');
  // Regulation 5(3)(d): maximum minus 10% of declared value; do not
  // import +/-20% or a tolerance into a legal compositional limit or claim.
  // Candidate check only for quantified nutrient data on the same basis;
  // "not more than" declarations require distinct upper-bound review.
  if(a.numericShelfLifeData){
    for(const k of result.required.filter(k=>k!=='energy')) {
      const d=a.declared?.[k]?.value,measured=a.numericShelfLifeData[k];
      if(!finite(d)||!finite(measured)||measured+1e-9<.90*d)
        issues.push('shelf-life '+k+': missing or below 90% of declaration; review upper-bound claims separately');
    }
  } else issues.push('documented shelf-life nutrient data missing');
  return issues;
}
function labelScreen(x={}) {
  const l=x.label||{},issues=[];
  if(!['retail','non-retail'].includes(l.channel))return ['identify actual sale/pack route'];
  const req=(k)=>{if(l[k]!==true)issues.push('label '+k+': evidence missing')};
  const validArea=finite(l.surfaceCM2,10000000)&&l.surfaceCM2>0;
  if(!validArea)issues.push('actual package surface area missing');
  req('exactFoodName');req('netWeight');req('manufacturerAddress');
  if(typeof l.imported!=='boolean')issues.push('import status unknown');
  if(l.imported===true)req('countryOfOrigin');
  req('milkAllergenStatement');req('conditionalAllergenAndAdditivesReviewed');
  req('specialStorageAndReconstitutionReviewed');req('artworkScopeVerified');
  if(typeof l.reconstitutesToLiquidMilk!=='boolean')issues.push('Schedule II 2.3: intended reconstitution scope unknown');
  else if(l.reconstitutesToLiquidMilk)req('infantWarning');
  // Current 2026 L&D 5,8 and 10. Separate future 2027/2028 readiness.
  if(l.channel==='retail'){
    req('brandOwnerAndApplicableFBO');req('legalMetrologyReviewed');req('vegNonVegScopeAndLogo');
    const small=validArea&&l.surfaceCM2<=100;
    if(small&&l.claimSmallPackExemption===true){
      req('multiunitInformationVerified');
    }else{
      req('ingredientsDescending');req('functionalClassAndINSorName');req('fssaiLogoAndLicence');
      req('lotCode');req('nutritionPanelLocation');issues.push(...panelScreen(x));
    }
    if(validArea&&l.surfaceCM2<30&&l.claimDateExemption===true)req('multiunitDatesVerified');
    else {req('dateOfManufactureOrPackaging');req('expiryOrUseBy');req('datesGroupedFormatVerified');}
  }else{
    req('nonRetailIntendedSaleEvidence');req('fssaiLogoAndLicence');req('lotCode');
    req('dateOfManufactureOrPackaging');req('expiryOrUseBy');req('datesGroupedFormatVerified');
    req('notForRetailSaleMarking');req('ingredientsLabelOrDocuments');req('vegNonVegLabelOrDocuments');
    req('nutritionLabelOrDocuments');issues.push(...panelScreen(x));
  }
  if(l.wheatDextroseOrMaltodextrin===true&&l.glutenExemptClaim===true&&
    (!finite(l.ingredientGlutenMGKG,20)||l.ingredientSafetyAssessed!==true))
    issues.push('wheat dextrose/maltodextrin allergen exception requires safety assessment and <=20 mg/kg gluten');
  if(typeof l.wheatDextroseOrMaltodextrin!=='boolean')issues.push('carbohydrate source and allergen assessment unresolved');
  if(typeof l.sulphiteMGKG!=='number'||!finite(l.sulphiteMGKG))issues.push('sulphite status missing');
  else if(l.sulphiteMGKG>=10)req('sulphiteDeclared');
  return issues;
}
function futureLabelNotice(x={}) {
  const l=x.label||{}, area=l.pdpCM2;
  // Exemption at <=100 cm2 from 2027 must be separately documented on multiunit.
  const dims=finite(area,10000000)&&area>0?(area<=100?[6,4.56,3]:area<=500?[8,6.08,4]:area<=2500?[12,9.12,6]:[16,12.16,8]):null;
  return {asOf:'2026-12-18',nonRetailAndSmallLogoChanges:'2027-07-01',
    milkLogoEffective:'2028-07-01',minimumSquareDropHeightWidthMM:dims,
    operativeNow:false,note:'Future readiness only; verify small package exemption/outer label and exact logo artwork.'};
}
function claimScreen(x={}) {
  const a=x.claims||{},types=a.types,issues=[], n=nutritionCalc(x);
  if(!Array.isArray(types)||new Set(types).size!==types.length)return ['claim inventory or scope missing'];
  if(types.length===0)return a.inventoryVerified===true?[]:['claim absence not verified'];
  if(!n||a.inventoryVerified!==true||a.evidenceVerified!==true||a.basis!=='as sold solid')
      return ['actual claim evidence and correct as-sold solids basis missing'];
  const q=n.per100;
  const simple={lowEnergy:[q.energy,40],lowFat:[q.fat,3],fatFree:[q.fat,.5],
    lowSugar:[q.totalSugars,5],sugarFree:[q.totalSugars,.5],satFree:[q.sat,.1]};
  for(const t of types) {
    if(Object.hasOwn(simple,t)){if(!finite(...simple[t])) issues.push(t+': numeric criterion not met');}
    else if(t==='transFree'){if(!(finite(x.transFat)&&x.transFat<.2))issues.push('trans-free claim: total trans fat must be below 0.2 g/100g; do not use panel exclusion');}
    else if(t==='lowSat'||t==='lowChol'||t==='cholFree'){
      if(!(q.energy>0&&9*q.sat<=.10*q.energy&&q.sat<=1.5)||
         (t==='lowChol'&&!finite(q.cholesterol,20))||
         (t==='cholFree'&&!finite(q.cholesterol,5)))issues.push(t+': combined sat-fat energy and cholesterol conditions not met');
    }else if(t==='noAddedSugar'){
      if(q.added!==0||a.noSugarIngredients!==true||a.noSugarSubstitution!==true||
         a.noSugarIncrease!==true||a.noAddedSugarFormulaVerified!==true||
         (q.totalSugars>0&&a.naturalSugarStatement!==true))
        issues.push('non-addition claim: formula, sugar-increasing process, substitution and natural-sugar wording unresolved');
    }else if(t==='proteinSource'||t==='highProtein'){
      const r=a.proteinRdaG, rich=t==='highProtein',fraction=rich ? .2 : .1;
      if(!finite(r)||r===0||a.proteinRdaSourceVerified!==true||
         !(q.protein>=r*fraction||q.energy>0&&q.protein*100/q.energy>=r*fraction/2||
          n.perServe.protein>=r*fraction))issues.push(t+': documented RDA and qualifying basis required');
    }else issues.push(t+': product-specific claim scope/legal authorization requires manual review');
  }
  return issues;
}
function packagingScreen(x={}) {
  const p=x.packaging||{},issues=[];
  for(const k of ['materialIdentified','directAndLikelyContactLayersVerified','foodGrade','intendedUseSuitability',
    'nablConformityCertificateVerified','cleanTamperProofSealVerified','printingInkIS15495',
    'noPrintedContact','materialBISScopeVerified','shelfLifeBarrierValidated'])
    if(p[k]!==true)issues.push('packaging '+k+': evidence missing');
  if(typeof p.plasticContact!=='boolean')issues.push('plastic contact scope missing');
  else if(p.plasticContact){
    const lim=p.omlUnit==='mg/kg'?60:p.omlUnit==='mg/dm2'?10:undefined;
    if(typeof lim!=='number'||!finite(p.omlValue,lim)||p.is9845Evidence!==true||p.noVisibleColourMigration!==true)
      issues.push('overall migration: verified IS 9845 result and no colour migration required');
    for(const [k,v] of Object.entries(SML))
      if(!sampleOkay(p.sml?.[k],v,'mg/kg','packaging migration'))issues.push('specific migration '+k+': limit, unit or evidence unresolved');
    if(p.recycledPlastic===true&&(p.recycledType!=='PET'||p.rpetAuthorityAndGuidelinesVerified!==true))
      issues.push('recycled plastic authority unresolved; November 2026 chemical recycling draft is not permission');
    if(typeof p.recycledPlastic!=='boolean')issues.push('recycled material status missing');
  }
  if(p.tinPreviouslyUsed!==false)issues.push('confirm no reused tin for food packaging');
  return issues;
}


// CTR Version IX 03.02.2026, 2.3.1 milk/milk-products rows, footnotes;
// 2.3.2(4) species-specific or unqualified *liquid milk* entries.
// Candidate covers all 55 named dairy pesticide rows and 40 milk drug
// matrix rows (36 names/groups). 14 May 2026 final amendment effective
// 1 December 2026 changes seafood entries, not these milk routes.
// Source: https://fssai.gov.in/upload/uploadfiles/files/Comp_Contaminants_Regulations_03_02_2026_IX.pdf
// Each row includes source line index from retrieved PDF text, not a regulation number.
const PEST=Object.freeze([{"key":"P01","name":"2,4-Dichlorophenoxy acetic acid","line":703,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P02","name":"Acephate group (acephate and methamidophos)","line":712,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P03","name":"Acetamiprid","line":719,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P04","name":"Azoxystrobin","line":750,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P05","name":"Benomyl and carbendazim sum as carbendazim","line":772,"max":0.1,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P06","name":"Bifenthrin","line":784,"max":0.2,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P07","name":"Bitertanol","line":788,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P08","name":"Buprofezin","line":799,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P09","name":"Carbaryl","line":822,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P10","name":"Carbendazim","line":837,"max":0.1,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P11","name":"Carbofuran plus 3-hydroxy carbofuran as carbofuran","line":851,"max":0.05,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P12","name":"Chlorantraniliprole","line":874,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P13","name":"Chlorothalonil","line":893,"max":0.07,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P14","name":"Chlorpyriphos","line":908,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P15","name":"Clothianidin group (TMG, TZMU, MNG)","line":923,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P16","name":"Cypermethrin sum of isomers","line":1001,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P17","name":"Deltamethrin","line":1018,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P18","name":"Dichlorvos (DCA reported where possible)","line":1034,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P19","name":"Difenoconazole","line":1055,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P20","name":"Dimethoate","line":1067,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P21","name":"Dinotefuran","line":1076,"max":0.1,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P22","name":"Mancozeb as CS2","line":1106,"max":0.05,"unit":"mg CS2/kg","basis":"finished powder","loq":false},{"key":"P23","name":"Metiram as CS2","line":1121,"max":0.05,"unit":"mg CS2/kg","basis":"finished powder","loq":false},{"key":"P24","name":"Edifenphos","line":1145,"max":0.01,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P25","name":"Emamectin benzoate","line":1150,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":true},{"key":"P26","name":"Ethion plus oxygen analogue as ethion","line":1176,"max":0.5,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P27","name":"Ethofenprox","line":1185,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P28","name":"Fenpropathrin","line":1221,"max":0.1,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P29","name":"Fenvalerate","line":1234,"max":0.01,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P30","name":"Fipronil","line":1242,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P31","name":"Flubendiamide","line":1262,"max":0.1,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P32","name":"Flusilazole","line":1273,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P33","name":"Glufosinate ammonium","line":1285,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P34","name":"Imidacloprid","line":1328,"max":0.1,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P35","name":"Indoxacarb","line":1342,"max":0.1,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P36","name":"Kresoxim methyl","line":1354,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P37","name":"Methomyl","line":1426,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P38","name":"Methyl chlorophenoxy acetic acid (MCPA)","line":1432,"max":0.04,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P39","name":"Metolachlor","line":1445,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":true},{"key":"P40","name":"Monocrotophos","line":1463,"max":0.02,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P41","name":"Oxydemeton-methyl","line":1495,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P42","name":"Paraquat dichloride as paraquat cations","line":1515,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P43","name":"Penconazole","line":1524,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P44","name":"Phenthoate","line":1546,"max":0.01,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P45","name":"Phorate marker group as phorate","line":1559,"max":0.05,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P46","name":"Pirimiphos-methyl","line":1587,"max":0.05,"unit":"mg/kg","basis":"finished powder fat","loq":false},{"key":"P47","name":"Propiconazole","line":1605,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P48","name":"Pyraclostrobin","line":1622,"max":0.03,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P49","name":"Tebuconazole","line":1696,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P50","name":"Thiacloprid","line":1718,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P51","name":"Thiamethoxam","line":1743,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P52","name":"Thiophanate-methyl","line":1765,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P53","name":"Trichlorfon","line":1780,"max":0.05,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P54","name":"Triacontanol","line":1781,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":false},{"key":"P55","name":"Triadimefon","line":1785,"max":0.01,"unit":"mg/kg","basis":"finished powder","loq":true}].map(Object.freeze));
const VET_INPUT=Object.freeze([{"key":"V01","name":"Ampicillin","scope":"milk","line":1954,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V02","name":"Apramycin","scope":"milk","line":1966,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V03","name":"Albendazole","scope":"milk","line":1973,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V04","name":"Amoxicillin","scope":"cattle","line":1979,"max":0.004,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V05","name":"Amoxicillin","scope":"sheep","line":1992,"max":0.004,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V06","name":"Cloxacillin","scope":"milk","line":1999,"max":0.03,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V07","name":"Chlortetracycline or oxytetracycline or tetracycline","scope":"cattle","line":2007,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V08","name":"Chlortetracycline or oxytetracycline or tetracycline","scope":"sheep","line":2025,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V09","name":"Ceftiofur","scope":"cattle","line":2032,"max":0.1,"unit":"mg/L","basis":"source liquid milk"},{"key":"V10","name":"Cephapirine","scope":"milk","line":2045,"max":0.06,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V11","name":"Closantel","scope":"bovine","line":2059,"max":0.045,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V12","name":"Cefphacetrile","scope":"milk","line":2063,"max":0.125,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V13","name":"Cephalexin","scope":"milk","line":2067,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V14","name":"Doramectin","scope":"cattle","line":2088,"max":0.015,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V15","name":"Diminazene","scope":"cattle","line":2098,"max":0.15,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V16","name":"Flunixin","scope":"milk","line":2134,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V17","name":"Febantel or fenbendazole or oxyfendazole","scope":"cattle","line":2144,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V18","name":"Febantel or fenbendazole or oxyfendazole","scope":"sheep","line":2156,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V19","name":"Gentamicin","scope":"cattle","line":2163,"max":0.2,"unit":"mg/L","basis":"source liquid milk"},{"key":"V20","name":"Ivermectin","scope":"cattle","line":2174,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V21","name":"Lincomycin","scope":"cattle","line":2186,"max":0.15,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V22","name":"Monensin","scope":"cattle","line":2223,"max":0.002,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V23","name":"Meloxicam","scope":"bovine","line":2263,"max":0.015,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V24","name":"Neomycin","scope":"cattle","line":2266,"max":1.5,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V25","name":"Oxyclozanide","scope":"milk","line":2311,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V26","name":"Parbendazole","scope":"milk","line":2315,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V27","name":"Penicillin G / benzylpenicillin","scope":"cattle","line":2334,"max":0.004,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V28","name":"Spectinomycin","scope":"cattle","line":2342,"max":0.2,"unit":"mg/L","basis":"source liquid milk"},{"key":"V29","name":"Sulfadiazine","scope":"milk","line":2361,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V30","name":"Sulfanilamide","scope":"milk","line":2365,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V31","name":"Sulfaquinoxaline","scope":"milk","line":2369,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V32","name":"Sulfadimidine","scope":"cattle","line":2372,"max":0.025,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V33","name":"Sulfachloropyrazine","scope":"milk","line":2380,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V34","name":"Sulfadimethoxine","scope":"milk","line":2387,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V35","name":"Thiabendazole","scope":"cattle","line":2394,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V36","name":"Thiabendazole","scope":"goat","line":2410,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V37","name":"Triclabendazole","scope":"all ruminants","line":2421,"max":0.01,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V38","name":"Trimethoprim","scope":"milk","line":2425,"max":0.05,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V39","name":"Tylosin","scope":"cattle","line":2431,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"},{"key":"V40","name":"Zinc bacitracin (minimum 60 IU/mg dry substance)","scope":"milk","line":2458,"max":0.1,"unit":"mg/kg","basis":"source liquid milk"}].map(Object.freeze));
function residueResultOkay(record,row) {
  // A numeric zero and an ND are not interchangeable. Require a positive method
  // reporting limit no higher than the regulatory cap, including LOQ-fixed rows.
  if(!record||!finite(record.reportingLimit,row.max)||record.reportingLimit===0||
      !sampleOkay(record,row.max,row.unit,row.basis))return false;
  if(record.status==='quantified'&&record.value<record.reportingLimit)return false;
  return true;
}
function pesticideScreen(x={}) {
  const p=x.pesticides||{},issues=[];
  if(p.finishedMatrixVerified!==true||p.riskScopeVerified!==true||
      p.legalPermissionReviewed!==true||p.markerGroupsVerified!==true)
    issues.push('pesticides: product matrix, risk scope, permitted uses and prescribed analyte groups not verified');
  const records=p.results||{};
  for(const row of PEST){
    if(row.basis==='finished powder fat'&&(!finite(x.milkFat,100)||x.milkFat===0)){
      issues.push(row.key+': fat-basis unresolved for zero/unknown fat; no zero or whole-product substitution'); continue;
    }
    if(!residueResultOkay(records[row.key],row))
      issues.push(row.key+' '+row.name+': missing result, wrong basis/unit/marker/reporting limit, or MRL exceeded');
  }
  // Named overlapping marker groups require reconciliation, not independent
  // arbitrary zero values or summing the same result twice.
  if(records.P05?.status==='quantified'&&records.P10?.status==='quantified'&&
      records.P05.value+1e-12<records.P10.value)
    issues.push('benomyl/carbendazim combined equivalent less than component carbendazim');
  if(p.cs2AttributionReviewed!==true)issues.push('Mancozeb and Metiram CS2 group attribution evidence missing; do not duplicate common measurement');
  // 0.01 mg/kg default only when MRL has not been fixed for the exact pesticide/
  // relevant food. Never substitute default for listed higher/lower or grouped MRL.
  if(p.unlistedScopeReviewed!==true||!Array.isArray(p.unlisted))issues.push('unlisted pesticide inventory and regulatory applicability review missing');
  else{
    const names=new Set();
    for(const row of p.unlisted){
      if(!row||typeof row.analyte!=='string'||!row.analyte.trim()){issues.push('unlisted pesticide exact analyte required');continue;}
      const key=row.analyte.trim().toLowerCase();
      if(names.has(key)||PEST.some(r=>r.name.toLowerCase()===key||r.key.toLowerCase()===key)||
          row.noNamedMRLVerified!==true||row.noGroupOverlapVerified!==true||
          !residueResultOkay(row.result,{max:.01,unit:'mg/kg',basis:'finished powder'}))
        issues.push('unlisted pesticide '+key+': scope not established or default 0.01 mg/kg exceeded/unsupported');
      names.add(key);
    }
  }
  return issues;
}
const SPECIES=Object.freeze(['cow','buffalo','sheep','goat','camel','other lawful species']);
function veterinaryApplies(row,source){
  // "Cattle" and "bovine" are distinct source wording; no automatic
  // transfer of the cattle row to buffalo. An independently documented
  // authority review is needed for disputed species scope.
  if(row.scope==='milk')return true;
  if(row.scope==='cattle')return source.species==='cow';
  if(row.scope==='bovine')return ['cow','buffalo'].includes(source.species);
  if(row.scope==='all ruminants')return ['cow','buffalo','sheep','goat'].includes(source.species);
  return row.scope===source.species;
}
function veterinaryInputScreen(x={}) {
  const v=x.veterinary||{},issues=[];
  if(v.inputInventoryVerified!==true||v.speciesAndDrugScopeVerified!==true||
      v.withdrawalAndProhibitedUseVerified!==true||v.finishedCarryoverReviewed!==true)
    issues.push('veterinary: source species/lot, treatment, withdrawal, permitted-use and finished transfer evidence missing');
  if(!Array.isArray(v.sources)||!v.sources.length)return [...issues,'veterinary: source liquid milk evidence inventory missing'];
  const ids=new Set(),covered=new Set();
  for (const s of v.sources) {
    if(!s||typeof s.id!=='string'||!s.id.trim()||ids.has(s.id)||
       !Array.isArray(x.milkInputs)||!x.milkInputs.includes(s.inputType)||
       !SPECIES.includes(s.species)||s.speciesEvidenceVerified!==true||
       (s.species==='other lawful species'&&(typeof s.exactSpeciesName!=='string'||!s.exactSpeciesName.trim()))||
       s.liquidMilkTraceVerified!==true||s.lawfulUseReviewed!==true){
      issues.push('veterinary: unique source, actual milk input type, species and associated liquid sample trace required');continue;
    }
    ids.add(s.id);covered.add(s.inputType);
    if(s.species!=='cow'&&s.nonCattleScopeReviewVerified!==true)
      issues.push(s.id+': non-cattle or species-specific legal applicability evidence required; no cattle-limit extrapolation');
    for(const row of VET_INPUT.filter(r=>veterinaryApplies(r,s))) {
      if(!residueResultOkay(s.results?.[row.key],row))
        issues.push(s.id+' '+row.key+' '+row.name+': source liquid-milk tolerance, mg/L or mg/kg, marker or evidence unresolved');
    }
  }
  for(const t of Array.isArray(x.milkInputs)?x.milkInputs:[])
    if(!covered.has(t))issues.push(t+': associated upstream liquid-milk evidence missing; powder result cannot stand in for liquid sample');
  return issues;
}
function conditionalToxinScreen(x={}){
  const t=x.conditionalToxins||{},issues=[];
  if(t.formulaIngredientScopeVerified!==true||t.otherInputToxinsReviewed!==true)
    issues.push('conditional toxin and all actual input ingredient scope review incomplete');
  if(typeof t.maceNutmegPresent!=='boolean')issues.push('mace and/or nutmeg kernel status missing');
  else if(t.maceNutmegPresent){
    issues.push('mace/nutmeg ingredient triggers separate standardized identity review; toxin ceiling is not ingredient permission');
    if(!residueResultOkay(t.saffrole,{max:10,unit:'mg/kg',basis:'finished powder'}))
      issues.push('saffrole: 10 mg/kg ingredient-triggered requirement effective 1 December 2026');
  }
  return issues;
}

function screen(x={}) {
  const issues=[];
  const max=(k,limit)=>{if(!finite(x[k],limit)) issues.push(k+': missing/invalid or above '+limit);};
  const v=variant(x.milkFat);
  if(!v||!Object.hasOwn(names,x.variant)||x.variant!==v||x.legalName!==names[v])
    issues.push('milk fat range and exactly matching legal product name required');
  max('moisture',4);
  if(!finite(x.milkProteinMSNF,100)||x.milkProteinMSNF<34)
    issues.push('lab-reported milk protein on MSNF basis must be at least 34%');
  max('insolubilityML',1.5);
  // Independent laboratory report, not the provisional MSNF denominator or as-sold ash.
  max('ashMoistureSugarFatFree',9.3);
  max('acidInsolubleAsh',0.1);
  // Regulatory as-sucrose test, NOT declared total sugar/added sugar/carbohydrate on artwork.
  max('addedSugarAsSucrose',18);
  max('acidityLactic',v==='high'?1.2:1.5);
  if(!['A','B'].includes(x.scorchedDisc)) issues.push('reference-disc result A or B required');
  for(const k of ['lawfulMilkSpecies','ratioUnchanged','sensoryAndPurityVerified','formulaVerified',
     'microMethodStageVerified','actualMilkAllergenVerified','actualArtworkVerified'])
    if(x[k]!==true) issues.push(k+': affirmative documentary evidence missing');
  if(x.addedColour!==false) issues.push('no added colours; confirm absence');
  if(x.nonMilkSubstitute!==false) issues.push('no non-milk substitution of milk constituents');
  if(!finite(x.actualProteinAsSold,100)||!finite(x.actualFatAsSold,100)||
     !finite(x.availableCarbohydrate,100)||!finite(x.totalSugars,100)||!finite(x.panelAddedSugars,100)||
     !finite(x.saturatedFat,100)||!finite(x.transFat,100)||!finite(x.sodiumMG,100000)||
     x.panelAddedSugars>x.totalSugars||x.totalSugars>x.availableCarbohydrate||
     x.saturatedFat+x.transFat>x.actualFatAsSold+1e-9||
     Math.abs(x.milkFat-x.actualFatAsSold)>0.005000001||
     x.actualProteinAsSold+x.actualFatAsSold+x.availableCarbohydrate+x.moisture>100.000001)
    issues.push('actual as-sold nutrition mass balance, units and analytical reconciliation required');
  // Category name is not permission for an additional nutrient content claim.
  if(x.extraLowFatClaim===true&&(!(finite(x.actualFatAsSold,3))||x.claimEvidence!==true))
    issues.push('separate low-fat nutrition claim requires <=3 g/100 g and evidence');
  if(x.noAddedSugarClaim===true&&(!Array.isArray(x.claims?.types)||!x.claims.types.includes('noAddedSugar')||x.panelAddedSugars!==0||x.claimEvidence!==true))
    issues.push('separate no-added-sugar claim needs qualifying formulation and wording');
  if(x.otherClaim===true) issues.push('other claim: separate legal review');
  issues.push(...microScreen(x.micro),...additiveScreen(x),...phosphorusScreen(x),...contaminantScreen(x),...pesticideScreen(x),...veterinaryInputScreen(x),...conditionalToxinScreen(x),...labelScreen(x),...claimScreen(x),...packagingScreen(x));
  // Unconditional, cannot be cleared by a user-supplied checkbox.
  const methodResult=methodReconciliation(x);
  const additiveBasisResult=additiveBasisReconciliation(x);
  return {variant:v, legalName:v?names[v]:null, screenFindings:issues,
    allFindings:[...issues,...methodResult.issues,...additiveBasisResult.issues],
    additiveBasisReconciliation:additiveBasisResult,
    currentMethod:'CURRENT_PRODUCT_PAGES_VERIFIED_CONDITIONAL_ORDER_RECONCILIATION', methodReconciliation:methodResult, catalogueAudit:'OPEN',
    releaseDecision:'HOLD',
    outstanding:['Status of conditional 2023 interim order outside retrieved current 2026 manual; confirm ash sugar basis',
      'current analytical basis and lab evidence','additive permissions and grouped limits',
      'contaminants and pesticide/veterinary residues','complete labelling and claim evidence',
      'packaging, process and shelf-life evidence']};
}
module.exports={names,variant,MIC,microScreen,historicalMSNF,historicalAsh,METHOD_SOURCE,METHODS,DIRECT_METHODS,methodReconciliation,ADD,additiveScreen,CONTAM,EMRL,sampleOkay,contaminantScreen,phosphorusScreen,ADD_BASIS_SOURCE,PHOS_REFERENCE_INS,additiveBasisReconciliation,RDA,SML,nutritionCalc,displayMatches,panelScreen,labelScreen,futureLabelNotice,claimScreen,packagingScreen,PEST,VET_INPUT,residueResultOkay,pesticideScreen,veterinaryApplies,veterinaryInputScreen,conditionalToxinScreen,screen};
