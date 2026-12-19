'use strict';
const assert=require('node:assert/strict');
const {names,variant,MIC,microScreen,historicalMSNF,historicalAsh,METHOD_SOURCE,METHODS,DIRECT_METHODS,methodReconciliation,ADD,additiveScreen,CONTAM,EMRL,sampleOkay,contaminantScreen,phosphorusScreen,ADD_BASIS_SOURCE,PHOS_REFERENCE_INS,additiveBasisReconciliation,RDA,SML,nutritionCalc,displayMatches,panelScreen,labelScreen,futureLabelNotice,claimScreen,packagingScreen,PEST,VET_INPUT,residueResultOkay,pesticideScreen,veterinaryApplies,veterinaryInputScreen,conditionalToxinScreen,screen}=require('./PMSV-170-Dairy-Whitener-OPEN-screen-v9.cjs');
let tests=0;
function check(fn){fn();tests++}
for(const [v,e] of [[0,'skim'],[1.5,'skim'],[1.500001,'low'],[9.999999,'low'],[10,'medium'],[19.999999,'medium'],[20,'high'],[100,'high'],[100.0001,null],[-1,null],[NaN,null],[Infinity,null],[null,null],[undefined,null],['10',null]])
  check(()=>assert.equal(variant(v),e));
const micro=Object.fromEntries(Object.entries(MIC).map(([k,m])=>[k,Array.from({length:5},(_,i)=>m.m===undefined?'absent':i<m.c?m.M:m.m)]));
const additive={...Object.fromEntries(Object.keys(ADD).map(k=>[k,0])),naAlElement:0,phosphorusTotalAsSold:3000,phosphateBasisResolved:true,phosphateEvidenceRef:"synthetic test evidence",exactScopeBasisVerified:true,otherUnresolved:false};
const result=(value,unit,basis)=>({status:'quantified',value,unit,basis,reportingLimit:typeof value==='number'&&value>0?value/2:undefined,labScopeVerified:true,analyteDefinitionVerified:true});
const contaminants=Object.fromEntries(Object.entries(CONTAM).map(([k,[m,u,b]])=>[k,result(m,u,b)]));
const prohibitedResidues=Object.fromEntries(Object.entries(EMRL).map(([k,m])=>[k,result(m,'mg/kg','finished powder')]));
const resRecord=(row,value=row.max)=>({...result(value,row.unit,row.basis),reportingLimit:row.max/2});
const pestResults=Object.fromEntries(PEST.map(row=>[row.key,resRecord(row)]));
const sourcesFor=(inputType,species='cow')=>({id:inputType+'-'+species,inputType,species,speciesEvidenceVerified:true,
  liquidMilkTraceVerified:true,lawfulUseReviewed:true,nonCattleScopeReviewVerified:true,
  results:Object.fromEntries(VET_INPUT.filter(row=>veterinaryApplies(row,{species})).map(row=>[row.key,resRecord(row)]))});
const base={additiveBasisEvidence:{addedPComparisonBasis:'as-sold powder'},pesticides:{finishedMatrixVerified:true,riskScopeVerified:true,legalPermissionReviewed:true,markerGroupsVerified:true,results:pestResults,
    cs2AttributionReviewed:true,unlistedScopeReviewed:true,unlisted:[]},
  veterinary:{inputInventoryVerified:true,speciesAndDrugScopeVerified:true,withdrawalAndProhibitedUseVerified:true,finishedCarryoverReviewed:true,
    sources:['liquid','skim powder','whole powder'].map(t=>sourcesFor(t))},
  conditionalToxins:{formulaIngredientScopeVerified:true,otherInputToxinsReviewed:true,maceNutmegPresent:false},
  milkInputs:['liquid','skim powder','whole powder'],milkInputScopeVerified:true,powderIngredientMetalBasisVerified:true,
  contaminants,prohibitedResidues,consumedBasisVerified:true,finishedContaminantMappingVerified:true,finishedAFM1ScopeVerified:true,
  prohibitedUseAbsent:true,otherResidueScopeVerified:true,variant:'skim',legalName:names.skim,milkFat:1.5,moisture:4,milkProteinMSNF:34,
  insolubilityML:1.5,ashMoistureSugarFatFree:9.3,acidInsolubleAsh:.1,
  addedSugarAsSucrose:18,acidityLactic:1.5,scorchedDisc:'B',
  lawfulMilkSpecies:true,ratioUnchanged:true,sensoryAndPurityVerified:true,formulaVerified:true,
  microMethodStageVerified:true,actualMilkAllergenVerified:true,actualArtworkVerified:true,
  addedColour:false,nonMilkSubstitute:false,actualProteinAsSold:28,actualFatAsSold:1.5,
  availableCarbohydrate:60,totalSugars:56,panelAddedSugars:18,saturatedFat:1,transFat:.04,sodiumMG:350,
  micro,additive,
  nutrition:{polyols:0,erythritol:0,fibre:0,organicAcid:0,ethanol:0,naturalTransFat:.04,
    servingG:20,packG:100,carbohydrateBasisVerified:true,cholesterolMG:10,basis:'per100g',
    shelfLifePanelEvidence:true,nitrogenFactorEvidence:true,naturalTransBasisVerified:true,servingMetricDeclaration:true},
  label:{channel:'retail',surfaceCM2:101,pdpCM2:100,imported:false,reconstitutesToLiquidMilk:true,wheatDextroseOrMaltodextrin:false,sulphiteMGKG:0,
    ...Object.fromEntries(['exactFoodName','netWeight','manufacturerAddress','milkAllergenStatement','conditionalAllergenAndAdditivesReviewed',
      'specialStorageAndReconstitutionReviewed','artworkScopeVerified','infantWarning','brandOwnerAndApplicableFBO','legalMetrologyReviewed',
      'vegNonVegScopeAndLogo','ingredientsDescending','functionalClassAndINSorName','fssaiLogoAndLicence','lotCode','nutritionPanelLocation',
      'dateOfManufactureOrPackaging','expiryOrUseBy','datesGroupedFormatVerified'].map(k=>[k,true]))},
  claims:{types:[],inventoryVerified:true},
  packaging:{plasticContact:true,omlUnit:'mg/kg',omlValue:60,is9845Evidence:true,noVisibleColourMigration:true,recycledPlastic:false,tinPreviouslyUsed:false,
    sml:Object.fromEntries(Object.entries(SML).map(([k,m])=>[k,result(m,'mg/kg','packaging migration')])),
    ...Object.fromEntries(['materialIdentified','directAndLikelyContactLayersVerified','foodGrade','intendedUseSuitability','nablConformityCertificateVerified',
      'cleanTamperProofSealVerified','printingInkIS15495','noPrintedContact','materialBISScopeVerified','shelfLifeBarrierValidated'].map(k=>[k,true]))}
};
function syntheticPanel(q){
  const n=nutritionCalc(q);if(!n)return q;
  const declared=Object.fromEntries(n.required.map(k=>[k,{value:Math.round(n.per100[k]*10000)/10000,decimals:4}]));
  return {...q,nutrition:{...q.nutrition,declared,declaredRDA:Object.fromEntries(Object.entries(n.percentRDA).map(([k,v])=>[k,{value:Math.round(v*10000)/10000,decimals:4}])),
    declaredServings:{value:Math.round(n.servings*10000)/10000,decimals:4},numericShelfLifeData:Object.fromEntries(n.required.map(k=>[k,declared[k].value]))}};
}
function clean(q){const r=screen(syntheticPanel(q));assert.deepEqual(r.screenFindings,[]);assert.equal(r.releaseDecision,'HOLD');assert.equal(r.catalogueAudit,'OPEN')}
function bad(q){const r=screen(syntheticPanel(q));assert(r.screenFindings.length>0);assert.equal(r.releaseDecision,'HOLD')}
check(()=>clean(base));
for(const [fat,v,acid] of [[1.5,'skim',1.5],[1.500001,'low',1.5],[9.99999,'low',1.5],[10,'medium',1.5],[19.99999,'medium',1.5],[20,'high',1.2]])
  check(()=>clean({...base,milkFat:fat,actualFatAsSold:fat,availableCarbohydrate:45,totalSugars:40,variant:v,legalName:names[v],acidityLactic:acid}));
for(const [k,v] of [['milkFat',1.500001],['moisture',4.000001],['milkProteinMSNF',33.9999],['insolubilityML',1.50001],['ashMoistureSugarFatFree',9.30001],['acidInsolubleAsh',.10001],['addedSugarAsSucrose',18.00001],['addedSugarAsSucrose',24],['acidityLactic',1.50001],['scorchedDisc','C'],['legalName',names.low],['variant','high'],['addedColour',true],['nonMilkSubstitute',true],['ratioUnchanged',false],['actualArtworkVerified',false],['actualMilkAllergenVerified',false],['sodiumMG',-1],['panelAddedSugars',57],['totalSugars',61],['saturatedFat',1.6],['actualFatAsSold',1.6],['actualProteinAsSold',50],['extraLowFatClaim',true],['noAddedSugarClaim',true],['otherClaim',true]])
  check(()=>bad({...base,[k]:v}));
for(const k of ['milkFat','moisture','milkProteinMSNF','insolubilityML','ashMoistureSugarFatFree','acidInsolubleAsh','addedSugarAsSucrose','acidityLactic','actualProteinAsSold','availableCarbohydrate','sodiumMG'])
  for(const v of [undefined,null,NaN,Infinity,-.1,'0'])check(()=>bad({...base,[k]:v}));
check(()=>bad({...base,variant:'high',legalName:names.high,milkFat:20,actualFatAsSold:20,availableCarbohydrate:45,totalSugars:40,acidityLactic:1.200001}));
check(()=>bad({...base,variant:'low',legalName:names.low,milkFat:4,actualFatAsSold:4,extraLowFatClaim:true,claimEvidence:true}));
check(()=>clean({...base,variant:'low',legalName:names.low,milkFat:3,actualFatAsSold:3,extraLowFatClaim:true,claimEvidence:true}));
check(()=>assert.deepEqual(microScreen(micro),[]));
for(const [k,m] of Object.entries(MIC)){
  const a=micro[k];
  for(const values of [a.slice(0,4),[...a,a[0]],Array(5),[null,...a.slice(1)],[m.m===undefined?'present':m.M+1,...a.slice(1)]])
    check(()=>assert(microScreen({...micro,[k]:values}).length));
  if(m.m!==undefined)
    check(()=>assert(microScreen({...micro,[k]:Array(5).fill(m.m+1)}).length));
}
for(const [k,m] of Object.entries(ADD)){
  check(()=>assert.deepEqual(additiveScreen({...base,additive:{...additive,[k]:m}}),[]));
  for(const v of [m+.00001,null,undefined,NaN,-1,'0'])
    check(()=>assert(additiveScreen({...base,additive:{...additive,[k]:v}}).length));
}
for(const a of [{naAlMass:265,naAlElement:66,caAlAsAl:200},{naAlElement:1},{bhaFatBasis:1,bhtFatBasis:1},{exactScopeBasisVerified:false},{otherUnresolved:true}])
  check(()=>bad({...base,additive:{...additive,...a}}));
check(()=>assert(additiveScreen({...base,milkFat:0,additive:{...additive,bhaFatBasis:1}}).length));
const z={moisture:4,milkFat:20,sucrose:18,dextrose:3,maltodextrin:5,nitrogen:3};
check(()=>{const r=historicalMSNF(z);assert.equal(r.msnf,50);assert.equal(r.addedCarb,26);assert.equal(r.milkProteinAsSold,19.14);assert.equal(r.milkProteinMSNF,38.28);assert.equal(r.referenceOnly,true)});
for(const k of Object.keys(z))
  for(const v of [null,undefined,-1,'5',Infinity])check(()=>assert.equal(historicalMSNF({...z,[k]:v}),null));
check(()=>assert.equal(historicalMSNF({...z,maltodextrin:55}),null));
check(()=>assert.equal(historicalMSNF({...z,nitrogen:10}),null));
check(()=>assert.equal(screen({...base,currentMethodVerified:true,releaseApproved:true}).releaseDecision,'HOLD'));
for(const [k,[m,u,b]] of Object.entries(CONTAM)){
  check(()=>assert.deepEqual(contaminantScreen(base),[]));
  for(const v of [m+1e-8,-1,undefined,null,NaN,Infinity,'0'])
    check(()=>assert(contaminantScreen({...base,contaminants:{...contaminants,[k]:result(v,u,b)}}).length));
  for(const r of [null,result(m,'ug/L',b),result(m,u,'wrong'),{...result(m,u,b),labScopeVerified:false},
      {...result(m,u,b),analyteDefinitionVerified:false},{status:'ND',unit:u,basis:b,reportingLimit:m+1e-8,labScopeVerified:true,analyteDefinitionVerified:true}])
    check(()=>assert(contaminantScreen({...base,contaminants:{...contaminants,[k]:r}}).length));
  check(()=>assert(sampleOkay({status:'ND',unit:u,basis:b,reportingLimit:m,labScopeVerified:true,analyteDefinitionVerified:true},m,u,b)));
}
for(const [k,m] of Object.entries(EMRL)){
  for(const v of [m+1e-8,-1,undefined,null,NaN,Infinity,'0'])
    check(()=>assert(contaminantScreen({...base,prohibitedResidues:{...prohibitedResidues,[k]:result(v,'mg/kg','finished powder')}}).length));
  check(()=>assert(contaminantScreen({...base,prohibitedResidues:{...prohibitedResidues,[k]:{...prohibitedResidues[k],analyteDefinitionVerified:false}}}).length));
}
for(const k of ['milkInputScopeVerified','powderIngredientMetalBasisVerified','consumedBasisVerified','finishedContaminantMappingVerified','finishedAFM1ScopeVerified','prohibitedUseAbsent','otherResidueScopeVerified'])
  check(()=>bad({...base,[k]:false}));
for(const v of [null,0,'liquid',[],['x'],['liquid','liquid']]) check(()=>bad({...base,milkInputs:v}));
for(const a of [{phosphorusTotalAsSold:3000.001},{phosphorusTotalAsSold:0,phosphatesAsP:1},{phosphateBasisResolved:false},{phosphateEvidenceRef:''},{phosphateEvidenceRef:null},{phosphorusTotalAsSold:null},{phosphatesAsP:3000.001},{phosphatesAsP:'0'},{phosphateAuthorityRef:' ',phosphorusTotalAsSold:4000}])
  check(()=>assert(phosphorusScreen({...base,additive:{...additive,...a}}).length));
check(()=>assert.deepEqual(phosphorusScreen(base),[]));
check(()=>{const r=screen({...base,additive:{...additive,phosphorusTotalAsSold:4000,phosphateAuthorityRef:'synthetic reviewed reference'}});assert.equal(r.releaseDecision,'HOLD');assert.equal(r.catalogueAudit,'OPEN')});
const full=syntheticPanel(base),n=nutritionCalc(full);
check(()=>assert.equal(n.per100.energy,365.5));
check(()=>assert.equal(n.per100.trans,0));
check(()=>assert.equal(n.perServe.fat,.3));
check(()=>assert.equal(n.percentRDA.added,7.2));
check(()=>assert.deepEqual(panelScreen(full),[]));
check(()=>assert.deepEqual(labelScreen(full),[]));
check(()=>assert.deepEqual(packagingScreen(full),[]));
for(const k of ['actualProteinAsSold','actualFatAsSold','availableCarbohydrate','saturatedFat','transFat','totalSugars','panelAddedSugars','sodiumMG']){
  for(const v of [undefined,null,NaN,-1,'0'])check(()=>assert.equal(nutritionCalc({...full,[k]:v}),null));
}
for(const k of ['polyols','erythritol','fibre','organicAcid','ethanol','naturalTransFat','servingG','packG','cholesterolMG']){
  for(const v of [undefined,null,NaN,-1,'0'])check(()=>assert.equal(nutritionCalc({...full,nutrition:{...full.nutrition,[k]:v}}),null));
}
check(()=>assert.equal(nutritionCalc({...full,nutrition:{...full.nutrition,servingG:0}}),null));
check(()=>assert.equal(nutritionCalc({...full,nutrition:{...full.nutrition,servingG:100.01}}),null));
check(()=>assert.equal(nutritionCalc({...full,nutrition:{...full.nutrition,naturalTransFat:.041}}),null));
check(()=>assert.equal(nutritionCalc({...full,nutrition:{...full.nutrition,carbohydrateBasisVerified:false}}),null));
for(const [f,expect] of [[.5,false],[.500001,true]]){
  const v={...full,actualFatAsSold:f,saturatedFat:0,transFat:0,nutrition:{...full.nutrition,naturalTransFat:0}};
  check(()=>assert.equal(nutritionCalc(v).required.includes('cholesterol'),expect));
  check(()=>assert.equal(nutritionCalc(v).required.includes('sat'),expect));
}
for(const k of n.required){
  check(()=>assert(panelScreen({...full,nutrition:{...full.nutrition,declared:{...full.nutrition.declared,[k]:null}}}).length));
  check(()=>assert(panelScreen({...full,nutrition:{...full.nutrition,declared:{...full.nutrition.declared,[k]:{value:999999,decimals:0}}}}).length));
}
for(const k of Object.keys(n.percentRDA))
  check(()=>assert(panelScreen({...full,nutrition:{...full.nutrition,declaredRDA:{...full.nutrition.declaredRDA,[k]:null}}}).length));
check(()=>assert(displayMatches({value:10,decimals:1},10.05)));
check(()=>assert(!displayMatches({value:10,decimals:1},10.051)));
check(()=>assert(!displayMatches({value:10.004,decimals:1},10)));
check(()=>assert.deepEqual(panelScreen({...full,nutrition:{...full.nutrition,numericShelfLifeData:{...full.nutrition.numericShelfLifeData,protein:25.2}}}),[]));
check(()=>assert(panelScreen({...full,nutrition:{...full.nutrition,numericShelfLifeData:{...full.nutrition.numericShelfLifeData,protein:25.199}}}).length));
for(const k of Object.keys(full.label).filter(k=>full.label[k]===true&&k!=='reconstitutesToLiquidMilk'))
  check(()=>assert(labelScreen({...full,label:{...full.label,[k]:false}}).length));
for(const [s,exempt] of [[99.99,true],[100,true],[100.001,false]])
  check(()=>assert.equal(labelScreen({...full,label:{...full.label,surfaceCM2:s,claimSmallPackExemption:true,multiunitInformationVerified:true,ingredientsDescending:false}}).length===0,exempt));
for(const [s,e] of [[29.999,true],[30,false],[30.001,false]])
  check(()=>assert.equal(labelScreen({...full,label:{...full.label,surfaceCM2:s,claimDateExemption:true,multiunitDatesVerified:true,expiryOrUseBy:false}}).length===0,e));
for(const [s,e] of [[9.999,true],[10,false],[10.001,false]])
  check(()=>assert.equal(labelScreen({...full,label:{...full.label,sulphiteMGKG:s,sulphiteDeclared:false}}).length===0,e));
for(const [g,e] of [[19.999,true],[20,true],[20.001,false]])
  check(()=>assert.equal(labelScreen({...full,label:{...full.label,wheatDextroseOrMaltodextrin:true,glutenExemptClaim:true,ingredientGlutenMGKG:g,ingredientSafetyAssessed:true}}).length===0,e));
for(const [area,dims] of [[100,[6,4.56,3]],[100.001,[8,6.08,4]],[500,[8,6.08,4]],[500.001,[12,9.12,6]],[2500,[12,9.12,6]],[2500.001,[16,12.16,8]]])
  check(()=>assert.deepEqual(futureLabelNotice({...full,label:{...full.label,pdpCM2:area}}).minimumSquareDropHeightWidthMM,dims));
const nr={...full.label,channel:'non-retail',nonRetailIntendedSaleEvidence:true,notForRetailSaleMarking:true,ingredientsLabelOrDocuments:true,vegNonVegLabelOrDocuments:true,nutritionLabelOrDocuments:true};
check(()=>assert.deepEqual(labelScreen({...full,label:nr}),[]));
for(const k of ['netWeight','notForRetailSaleMarking','ingredientsLabelOrDocuments','nutritionLabelOrDocuments','vegNonVegLabelOrDocuments'])
 check(()=>assert(labelScreen({...full,label:{...nr,[k]:false}}).length));
for(const [f,e] of [[3,true],[3.001,false]])
 check(()=>assert.equal(claimScreen({...full,actualFatAsSold:f,claims:{types:['lowFat'],inventoryVerified:true,evidenceVerified:true,basis:'as sold solid'}}).length===0,e));
for(const [t,e] of [[.19999,true],[.2,false],[.20001,false]])
 check(()=>assert.equal(claimScreen({...full,transFat:t,claims:{types:['transFree'],inventoryVerified:true,evidenceVerified:true,basis:'as sold solid'}}).length===0,e));
const noSugar={types:['noAddedSugar'],inventoryVerified:true,evidenceVerified:true,basis:'as sold solid',noSugarIngredients:true,noSugarSubstitution:true,noSugarIncrease:true,noAddedSugarFormulaVerified:true,naturalSugarStatement:true};
check(()=>assert.deepEqual(claimScreen({...full,panelAddedSugars:0,claims:noSugar}),[]));
for(const k of ['noSugarIngredients','noSugarSubstitution','noSugarIncrease','noAddedSugarFormulaVerified','naturalSugarStatement'])
 check(()=>assert(claimScreen({...full,panelAddedSugars:0,claims:{...noSugar,[k]:false}}).length));
check(()=>assert(claimScreen({...full,claims:noSugar}).length));
for(const [unit,max] of [['mg/kg',60],['mg/dm2',10]]){
 check(()=>assert.deepEqual(packagingScreen({...full,packaging:{...full.packaging,omlUnit:unit,omlValue:max}}),[]));
 for(const value of [max+1e-8,-1,null,undefined,NaN,Infinity,'0'])
  check(()=>assert(packagingScreen({...full,packaging:{...full.packaging,omlUnit:unit,omlValue:value}}).length));
}
for(const [k,m] of Object.entries(SML)){
 for(const value of [m+1e-8,-1,undefined,null,NaN,Infinity,'0'])
  check(()=>assert(packagingScreen({...full,packaging:{...full.packaging,sml:{...full.packaging.sml,[k]:result(value,'mg/kg','packaging migration')}}}).length));
 check(()=>assert(packagingScreen({...full,packaging:{...full.packaging,sml:{...full.packaging.sml,[k]:result(m,'mg/kg','finished powder')}}}).length));
}
for(const k of Object.keys(full.packaging).filter(k=>full.packaging[k]===true&&k!=='plasticContact'))
 check(()=>assert(packagingScreen({...full,packaging:{...full.packaging,[k]:false}}).length));
check(()=>assert(packagingScreen({...full,packaging:{...full.packaging,recycledPlastic:true,recycledType:'PE'}}).length));
check(()=>assert.deepEqual(packagingScreen({...full,packaging:{...full.packaging,recycledPlastic:true,recycledType:'PET',rpetAuthorityAndGuidelinesVerified:true}}),[]));
check(()=>assert.equal(screen(full).catalogueAudit,'OPEN'));
check(()=>assert.equal(PEST.length,55));
check(()=>assert.equal(VET_INPUT.length,40));
check(()=>assert.equal(new Set(VET_INPUT.map(x=>x.name)).size,36));
check(()=>assert.equal(PEST.filter(x=>x.basis==='finished powder fat').length,9));
check(()=>assert.equal(PEST.filter(x=>x.loq).length,3));
check(()=>assert.deepEqual(pesticideScreen(base),[]));
check(()=>assert.deepEqual(veterinaryInputScreen(base),[]));
check(()=>assert.deepEqual(conditionalToxinScreen(base),[]));
for(const row of PEST){
  const {key,max,unit,basis}=row;
  const r=resRecord(row);
  const edit=v=>({...base,pesticides:{...base.pesticides,results:{...pestResults,[key]:v}}});
  for(const v of [max+1e-9,null,undefined,NaN,-1,Infinity,'0',0])
    check(()=>assert(pesticideScreen(edit({...r,value:v})).length));
  for(const v of [null,undefined,0,max+1e-9,-1,NaN,'0'])
    check(()=>assert(pesticideScreen(edit({...r,reportingLimit:v})).length));
  for(const patch of [{unit:'ug/kg'},{basis:'wrong'},{analyteDefinitionVerified:false},{labScopeVerified:false},{status:'not detected'}])
    check(()=>assert(pesticideScreen(edit({...r,...patch})).length));
  const nd={...r,status:'ND',value:undefined,reportingLimit:max};
  check(()=>assert(residueResultOkay(nd,row)));
  check(()=>assert(!residueResultOkay({...nd,reportingLimit:max+1e-9},row)));
  check(()=>assert(!residueResultOkay({...nd,value:0},row)));
}
check(()=>assert(pesticideScreen({...base,milkFat:0}).length>=9));
check(()=>assert(pesticideScreen({...base,pesticides:{...base.pesticides,results:{...pestResults,P05:{...pestResults.P05,value:.06},P10:pestResults.P10}}}).length));
for(const k of ['finishedMatrixVerified','riskScopeVerified','legalPermissionReviewed','markerGroupsVerified','cs2AttributionReviewed','unlistedScopeReviewed'])
 check(()=>assert(pesticideScreen({...base,pesticides:{...base.pesticides,[k]:false}}).length));
const unlisted={analyte:'synthetic unlisted pesticide',noNamedMRLVerified:true,noGroupOverlapVerified:true,
 result:resRecord({max:.01,unit:'mg/kg',basis:'finished powder'})};
const withUnlisted=(u)=>({...base,pesticides:{...base.pesticides,unlisted:u}});
check(()=>assert.deepEqual(pesticideScreen(withUnlisted([unlisted])),[]));
for(const u of [null,[null],[unlisted,unlisted],[{...unlisted,analyte:PEST[0].name}],[{...unlisted,analyte:'P01'}],[{...unlisted,noNamedMRLVerified:false}],
 [{...unlisted,noGroupOverlapVerified:false}],[{...unlisted,result:{...unlisted.result,value:.0100001}}]])
 check(()=>assert(pesticideScreen(withUnlisted(u)).length));
for(const row of VET_INPUT){
  const species=row.scope==='sheep'?'sheep':row.scope==='goat'?'goat':'cow';
  const s=sourcesFor('liquid',species),r=s.results[row.key];
  check(()=>assert(r!==undefined,row.key));
  const edit=v=>({...base,milkInputs:['liquid'],veterinary:{...base.veterinary,sources:[{...s,results:{...s.results,[row.key]:v}}]}});
  check(()=>assert.deepEqual(veterinaryInputScreen(edit(r)),[]));
  for(const v of [row.max+1e-9,null,undefined,NaN,-1,Infinity,'0',0])
    check(()=>assert(veterinaryInputScreen(edit({...r,value:v})).length));
  for(const patch of [{reportingLimit:row.max+1e-9},{unit:row.unit==='mg/L'?'mg/kg':'mg/L'},
   {basis:'finished powder'},{labScopeVerified:false},{analyteDefinitionVerified:false}])
    check(()=>assert(veterinaryInputScreen(edit({...r,...patch})).length));
  const nd={...r,status:'ND',value:undefined,reportingLimit:row.max};
  check(()=>assert(residueResultOkay(nd,row)));
}
for(const s of ['cow','buffalo','sheep','goat','camel']){
 const r=sourcesFor('liquid',s);
 check(()=>assert.deepEqual(veterinaryInputScreen({...base,milkInputs:['liquid'],veterinary:{...base.veterinary,sources:[r]}}),[]));
 if(s!=='cow')check(()=>assert(veterinaryInputScreen({...base,milkInputs:['liquid'],veterinary:{...base.veterinary,sources:[{...r,nonCattleScopeReviewVerified:false}]}}).length));
}
check(()=>assert(!veterinaryApplies(VET_INPUT.find(r=>r.name==='Ceftiofur'),{species:'buffalo'})));
check(()=>assert(veterinaryApplies(VET_INPUT.find(r=>r.name==='Closantel'),{species:'buffalo'})));
check(()=>assert(veterinaryApplies(VET_INPUT.find(r=>r.name==='Triclabendazole'),{species:'goat'})));
for(const v of [[],null,[null],[{...sourcesFor('liquid'),liquidMilkTraceVerified:false}],[sourcesFor('liquid'),sourcesFor('liquid')]])
 check(()=>assert(veterinaryInputScreen({...base,veterinary:{...base.veterinary,sources:v}}).length));
for(const k of ['inputInventoryVerified','speciesAndDrugScopeVerified','withdrawalAndProhibitedUseVerified','finishedCarryoverReviewed'])
 check(()=>assert(veterinaryInputScreen({...base,veterinary:{...base.veterinary,[k]:false}}).length));
check(()=>assert(veterinaryInputScreen({...base,veterinary:{...base.veterinary,sources:[sourcesFor('liquid'),sourcesFor('skim powder')]}}).some(x=>x.includes('whole powder'))));
const saffrole={max:10,unit:'mg/kg',basis:'finished powder'};
check(()=>assert.equal(conditionalToxinScreen({...base,conditionalToxins:{...base.conditionalToxins,maceNutmegPresent:true,saffrole:resRecord(saffrole)}}).length,1));
check(()=>assert.equal(conditionalToxinScreen({...base,conditionalToxins:{...base.conditionalToxins,maceNutmegPresent:true,saffrole:resRecord(saffrole,10.0001)}}).length,2));
for(const k of ['formulaIngredientScopeVerified','otherInputToxinsReviewed'])
 check(()=>assert(conditionalToxinScreen({...base,conditionalToxins:{...base.conditionalToxins,[k]:false}}).length));
check(()=>assert(conditionalToxinScreen({...base,conditionalToxins:{...base.conditionalToxins,maceNutmegPresent:undefined}}).length));
check(()=>assert(contaminantScreen({...base,contaminants:{...base.contaminants,mercury:{...base.contaminants.mercury,value:.2}}}).some(x=>x.includes('methyl mercury exceeds'))));
check(()=>assert(veterinaryInputScreen({...base,milkInputs:['liquid'],veterinary:{...base.veterinary,sources:[sourcesFor('liquid','other lawful species')]}}).length));
check(()=>assert.equal(screen(syntheticPanel(base)).releaseDecision,'HOLD'));

// Verify uniform reporting limit rules for every contaminant and prohibited residue.
for(const [k,[m,u,b]] of [...Object.entries(CONTAM),...Object.entries(EMRL).map(([k,m])=>[k,[m,'mg/kg','finished powder']])]){
  const r=result(m,u,b),nd={status:'ND',unit:u,basis:b,labScopeVerified:true,analyteDefinitionVerified:true,reportingLimit:m};
  check(()=>assert(sampleOkay(r,m,u,b)));
  check(()=>assert(sampleOkay(nd,m,u,b)));
  check(()=>assert(sampleOkay({...r,reportingLimit:m},m,u,b)));
  for(const v of [undefined,null,0,-1,NaN,Infinity,'0',m*1.000001])
    check(()=>assert(!sampleOkay({...r,reportingLimit:v},m,u,b)));
  check(()=>assert(!sampleOkay({...r,value:m/4},m,u,b)));
  check(()=>assert(!sampleOkay({...r,value:0},m,u,b)));
  check(()=>assert(!sampleOkay({...nd,value:0},m,u,b)));
}
const ashInputs={moisture:4,milkFat:18,sucrose:18,ashAsSold:5.58};
check(()=>assert.equal(historicalAsh(ashInputs).denominator,60));
check(()=>assert.equal(historicalAsh(ashInputs).ashMoistureSugarFatFree,9.3));
check(()=>assert(historicalAsh(ashInputs).withinReferenceCeiling));
check(()=>assert(!historicalAsh({...ashInputs,ashAsSold:5.5800001}).withinReferenceCeiling));
check(()=>assert.equal(historicalAsh({...ashInputs,milkFat:78}),null));
check(()=>assert.equal(historicalAsh({...ashInputs,ashAsSold:61}),null));
for(const k of Object.keys(ashInputs))for(const v of [undefined,null,NaN,Infinity,-1,'5',101])
  check(()=>assert.equal(historicalAsh({...ashInputs,[k]:v}),null));
const methodValues={moisture:4,fat:18,sucrose:18,nitrogen:3,ash:5.58};
const methodRecords=Object.fromEntries(Object.entries(METHODS).map(([k,[m,unit,basis]])=>[k,
  {method:m.split('|')[0],unit,basis,value:methodValues[k],sampleID:'synthetic-001',reportRef:'SYN-COA'}]));
for(const [k,value] of [['dextrose',3],['maltodextrin',7]])
  methodRecords[k]={unit:'% m/m',basis:'as sold added carbohydrate',origin:'label under interim order',
    sampleID:'synthetic-001',value,reportRef:'SYN-LABEL'};
const directValues={acidity:1.5,acidInsolubleAsh:.1,insolubility:1.5,scorched:'B'};
for(const [k,[method,unit,basis]] of Object.entries(DIRECT_METHODS))
 methodRecords[k]={method,unit,basis,value:directValues[k],sampleID:'synthetic-001',reportRef:'SYN-COA',methodConditionsVerified:true};
const methodEvidence={sampleID:'synthetic-001',labReportRef:'SYN-COA',
  labScopeVerified:true,sameRepresentativeSample:true,records:methodRecords};
const methodInput={moisture:4,milkFat:18,addedSugarAsSucrose:18,actualProteinAsSold:19.14,
  milkProteinMSNF:38.28,ashMoistureSugarFatFree:9.3,acidityLactic:1.5,acidInsolubleAsh:.1,insolubilityML:1.5,scorchedDisc:'B',methodEvidence};
check(()=>assert.deepEqual(methodReconciliation(methodInput).issues,[]));
check(()=>assert.equal(methodReconciliation(methodInput).protein.msnf,50));
check(()=>assert.equal(methodReconciliation(methodInput).ash.denominator,60));
check(()=>assert.equal(methodReconciliation(methodInput).status,'REFERENCE_ONLY'));
check(()=>assert.equal(METHOD_SOURCE.productPagesVerified,true));
check(()=>assert.equal(METHOD_SOURCE.revisionListMethod,'FSSAI 01.009:2022'));
for(const k of Object.keys(methodRecords)){
  const r=methodRecords[k];
  for(const bad of [undefined,null,{...r,sampleID:'different'},{...r,reportRef:''},{...r,unit:'mg/kg'},
      {...r,basis:'wrong'},{...r,value:null},{...r,value:'1'},{...r,value:-1},{...r,value:Infinity}]){
    check(()=>assert(methodReconciliation({...methodInput,methodEvidence:{...methodEvidence,records:{...methodRecords,[k]:bad}}}).issues.length));
  }
  if(k in METHODS||k in DIRECT_METHODS)check(()=>assert(methodReconciliation({...methodInput,methodEvidence:{...methodEvidence,records:{...methodRecords,[k]:{...r,method:'wrong'}}}}).issues.length));
  else check(()=>assert(methodReconciliation({...methodInput,methodEvidence:{...methodEvidence,records:{...methodRecords,[k]:{...r,origin:'unverified'}}}}).issues.length));
}
for(const k of ['moisture','milkFat','addedSugarAsSucrose','actualProteinAsSold','milkProteinMSNF','ashMoistureSugarFatFree'])
  for(const v of [undefined,null,'0',-1,99])check(()=>assert(methodReconciliation({...methodInput,[k]:v}).issues.length));
for(const k of ['labScopeVerified','sameRepresentativeSample','sampleID','labReportRef'])
  check(()=>assert(methodReconciliation({...methodInput,methodEvidence:{...methodEvidence,[k]:false}}).issues.length));
check(()=>assert(methodReconciliation({}).issues.length));
check(()=>assert(methodReconciliation({...methodInput,methodEvidence:{...methodEvidence,records:{...methodRecords,fat:{...methodRecords.fat,method:'FSSAI 01.058:2022'}}}}).issues.length));
for(const [k,[m,u,b,field]] of Object.entries(DIRECT_METHODS)){
  const q=methodRecords[k];
  check(()=>assert(methodReconciliation({...methodInput,methodEvidence:{...methodEvidence,records:{...methodRecords,[k]:{...q,methodConditionsVerified:false}}}}).issues.length));
  const v=k==='scorched'?'C':q.value+.00001;
  check(()=>assert(methodReconciliation({...methodInput,[field]:v,methodEvidence:{...methodEvidence,records:{...methodRecords,[k]:{...q,value:v}}}}).issues.length));
}
check(()=>assert.equal(screen({...base,methodEvidence,currentMethodVerified:true}).catalogueAudit,'OPEN'));
check(()=>{const r=screen(syntheticPanel(base));assert(r.methodReconciliation.issues.length);assert.deepEqual(r.allFindings,[...r.screenFindings,...r.methodReconciliation.issues,...r.additiveBasisReconciliation.issues]);});
check(()=>assert.equal(screen({...base,methodEvidence,currentMethodVerified:true}).releaseDecision,'HOLD'));

// v6: source-based additive matrix and note 196 diagnostics. Synthetic data only.
const PE={powderG:20,consumedG:100,batchPowderKG:100,route:'documented preparation',
  preparationRef:'synthetic-density/mass record',legalMatrixRef:'synthetic matrix review',
  batchRef:'synthetic batch',allUseRoutesReviewed:true,
  preparationInventoryComplete:true,preparationRetentionVerified:true,otherPreparationIngredients:[{id:'water',retainedG:80,assayBasis:'mg/kg in retained ingredient',addedElementalP:0,totalElementalP:0,bha:0,bht:0,propylGallate:0,compositionRef:'synthetic water trace',retentionRef:'synthetic retained mass'}],
  phosphateInventoryComplete:true,phosphateInputs:[
    {id:'p1',ins:'339(ii)',route:'direct',inputKG:1,pctElementalPAsSupplied:20,
      assayBasis:'elemental P mass percent as supplied',coaRef:'synthetic COA',formulaRef:'synthetic formula',currentPermissionRef:'synthetic permission'},
    {id:'p2',ins:'450(i)',route:'carry-over',inputKG:1,pctElementalPAsSupplied:10,
      assayBasis:'elemental P mass percent as supplied',coaRef:'synthetic COA 2',formulaRef:'synthetic input',currentPermissionRef:'synthetic permission 2'}],
  addedPComparisonBasis:'actual as consumed',preparedTotalP:{value:1200,unit:'mg/kg elemental P',basis:'actual as consumed',reportRef:'synthetic lab',sampleRef:'synthetic prepared sample'},
  phosphorusScopeAuthorityRef:'synthetic review',antioxidantsAsSold:{bha:2,bht:0,propylGallate:0},
  antioxidantReportRef:'synthetic antioxidant report',propylGallateComparisonBasis:'actual as consumed'};
const PS={milkFat:10,additive:{phosphatesAsP:600,phosphorusTotalAsSold:6000,bhaFatBasis:20,bhtFatBasis:0,propylGallate:0},additiveBasisEvidence:PE};
check(()=>{const z=additiveBasisReconciliation(PS);assert.deepEqual(z.issues,[]);assert.equal(z.phosphorus.addedPAsSold,3000);assert.equal(z.phosphorus.addedPContributionAsConsumed,600);assert.equal(z.phosphorus.measuredTotalPAsSold,6000);assert.equal(z.phosphorus.measuredPreparedTotalP,1200);assert.equal(z.phosphorus.status,'AUTHORITY_REVIEW_REQUIRED');assert.equal(z.antioxidants.bhaFatBasis,20);assert.equal(z.status,'REFERENCE_ONLY');});
for(const k of ['powderG','consumedG','batchPowderKG'])for(const v of [undefined,null,0,-1,'20',NaN,Infinity])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,[k]:v}}).issues.length));
for(const k of ['preparationRef','legalMatrixRef','batchRef','antioxidantReportRef','phosphorusScopeAuthorityRef'])for(const v of [undefined,null,0,'',' '])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,[k]:v}}).issues.length));
for(const k of ['allUseRoutesReviewed','phosphateInventoryComplete'])for(const v of [undefined,null,false,1,'true'])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,[k]:v}}).issues.length));
for(const v of [null,undefined,{},'339(ii)',Array(1),[PE.phosphateInputs[0],PE.phosphateInputs[0]]])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,phosphateInputs:v}}).issues.length));
for(const k of ['id','ins','route','inputKG','pctElementalPAsSupplied','assayBasis','coaRef','formulaRef','currentPermissionRef'])for(const v of [null,undefined,'',false,-1])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,phosphateInputs:[{...PE.phosphateInputs[0],[k]:v},PE.phosphateInputs[1]]}}).issues.length));
for(const a of [{ins:'450(iv)'},{ins:'999'},{route:'native milk phosphate'},{inputKG:101},{pctElementalPAsSupplied:100.1},{assayBasis:'P2O5'},{assayBasis:'dry basis P'},{assayBasis:'mg/kg salt'}])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,phosphateInputs:[{...PE.phosphateInputs[0],...a},PE.phosphateInputs[1]]}}).issues.length));
for(const v of [undefined,null,{}, {...PE.preparedTotalP,unit:'mg/L'}, {...PE.preparedTotalP,basis:'as sold'}, {...PE.preparedTotalP,reportRef:''}, {...PE.preparedTotalP,sampleRef:''}, {...PE.preparedTotalP,value:1199.99}, {...PE.preparedTotalP,value:Infinity}])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,preparedTotalP:v}}).issues.length));
for(const a of [{route:'as-sold powder'},{powderG:100},{powderG:101},{consumedG:10},{addedPComparisonBasis:'unchecked arbitrary basis'},{propylGallateComparisonBasis:'fat basis'}])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,...a}}).issues.length));
for(const a of [{phosphatesAsP:599.99},{phosphatesAsP:600.01},{phosphorusTotalAsSold:2999},{bhaFatBasis:19.99},{bhaFatBasis:20.01},{bhtFatBasis:1},{propylGallate:1}])check(()=>assert(additiveBasisReconciliation({...PS,additive:{...PS.additive,...a}}).issues.length));
for(const k of ['bha','bht','propylGallate'])for(const v of [null,undefined,-1,NaN,Infinity,'0'])check(()=>assert(additiveBasisReconciliation({...PS,additiveBasisEvidence:{...PE,antioxidantsAsSold:{...PE.antioxidantsAsSold,[k]:v}}}).issues.length));
check(()=>assert(additiveBasisReconciliation({...PS,milkFat:0}).issues.length));
check(()=>{const z=additiveBasisReconciliation({...PS,additive:{...PS.additive,bhaFatBasis:100},additiveBasisEvidence:{...PE,antioxidantsAsSold:{bha:10,bht:0,propylGallate:0}}});assert.deepEqual(z.issues,[]);assert.equal(z.antioxidants.bhaFatBasis,100)});
check(()=>assert(additiveBasisReconciliation({...PS,additive:{...PS.additive,bhaFatBasis:100.0001},additiveBasisEvidence:{...PE,antioxidantsAsSold:{bha:10.00001,bht:0,propylGallate:0}}}).issues.length));
check(()=>{const z=additiveBasisReconciliation({...PS,additive:{...PS.additive,bhtFatBasis:200},additiveBasisEvidence:{...PE,antioxidantsAsSold:{bha:2,bht:20,propylGallate:0}}});assert(z.issues.some(s=>s.includes('note 196')));assert.equal(z.antioxidants.status,'AUTHORITY_REVIEW_REQUIRED');assert.equal(z.antioxidants.summedAsSold,22);assert.equal(z.antioxidants.summedFatBasis,220)});
check(()=>{const z=additiveBasisReconciliation({...PS,additive:{...PS.additive,propylGallate:200},additiveBasisEvidence:{...PE,antioxidantsAsSold:{bha:0,bht:0,propylGallate:1000}}});assert.equal(z.antioxidants.propylGallateSelectedBasis,200);assert(z.issues.some(s=>s.includes('reconciliation')))});
check(()=>{const z=additiveBasisReconciliation({...PS,additive:{...PS.additive,phosphatesAsP:3000},additiveBasisEvidence:{...PE,addedPComparisonBasis:'as-sold powder'}});assert.deepEqual(z.issues,[]);assert.equal(z.phosphorus.legalAddedPComparison,3000)});
check(()=>{const r=screen({...base,...PS,releaseApproved:true,additiveBasisVerified:true});assert.equal(r.releaseDecision,'HOLD');assert.equal(r.catalogueAudit,'OPEN');assert.equal(r.additiveBasisReconciliation.status,'REFERENCE_ONLY');});
check(()=>assert(additiveBasisReconciliation({}).issues.length));
check(()=>assert(PHOS_REFERENCE_INS.includes('452(v)')));
check(()=>assert.equal(ADD_BASIS_SOURCE.rule,'3.1.1(6)'));
check(()=>assert.equal(METHOD_SOURCE.manualCurrentPagesNeeded,false));
check(()=>assert.equal(METHOD_SOURCE.dedicatedQuantitativeDextroseMaltodextrinMethodInManual,false));
check(()=>assert.equal(METHOD_SOURCE.externalSupersessionCheckNeeded,true));
check(()=>assert.equal(METHOD_SOURCE.interimOrderConditional,true));
check(()=>assert.equal(METHOD_SOURCE.productMethodsRevision,'0.0'));
check(()=>assert.deepEqual(METHOD_SOURCE.productPages,{sucrose:'169–172',proteinMSNF:'173–174',ash:'178–180'}));
check(()=>assert.equal(screen({...base,currentMethodVerified:true,releaseApproved:true}).currentMethod,'CURRENT_PRODUCT_PAGES_VERIFIED_CONDITIONAL_ORDER_RECONCILIATION'));
check(()=>assert.equal(screen({...base,currentMethodVerified:true,releaseApproved:true}).catalogueAudit,'OPEN'));
check(()=>assert.equal(screen({...base,currentMethodVerified:true,releaseApproved:true}).releaseDecision,'HOLD'));
// v8: retain additional preparation ingredients and never compare a powder-only
// contribution as though it represented the complete prepared matrix.
const W=PE.otherPreparationIngredients[0];
const withOther=(rows,changes={})=>({ ...PS,additiveBasisEvidence:{...PE,otherPreparationIngredients:rows,...changes}});
for(const v of [null,undefined,{},'water',Array(1),[],[W,W],[{...W,retainedG:79.999}],[{...W,retainedG:80.001}]])check(()=>{const z=additiveBasisReconciliation(withOther(v));assert(z.issues.some(x=>x.includes('preparation inventory')));assert.equal(z.phosphorus.legalAddedPComparison,null);});
for(const k of ['preparationInventoryComplete','preparationRetentionVerified'])for(const v of [null,undefined,false,1,'true'])check(()=>assert(additiveBasisReconciliation(withOther([W],{[k]:v})).issues.length));
for(const k of ['retainedG','addedElementalP','totalElementalP','bha','bht','propylGallate'])for(const v of [null,undefined,-1,NaN,Infinity,'0',1000001])check(()=>assert(additiveBasisReconciliation(withOther([{...W,[k]:v}])).issues.length));
for(const k of ['id','compositionRef','retentionRef','assayBasis'])for(const v of [null,undefined,'',' ',false])check(()=>assert(additiveBasisReconciliation(withOther([{...W,[k]:v}])).issues.length));
check(()=>assert(additiveBasisReconciliation(withOther([{...W,addedElementalP:1,totalElementalP:0}])).issues.length));
check(()=>{const z=additiveBasisReconciliation(withOther([{...W,addedElementalP:250,totalElementalP:500}]));assert.equal(z.phosphorus.addedPContributionAsConsumed,600);assert.equal(z.phosphorus.additionalIngredientsAddedPContribution,200);assert.equal(z.phosphorus.modeledPreparedAddedP,800);assert.equal(z.phosphorus.modeledPreparedTotalP,1600);assert(z.issues.some(x=>x.includes('combined ingredient contribution')));assert(z.issues.some(x=>x.includes('reconcile to explicitly selected')));});
check(()=>{const z=additiveBasisReconciliation(withOther([{...W,bht:1,propylGallate:1}]));assert.equal(z.antioxidants.modeledPreparedAntioxidants.propylGallate,.8);assert(z.issues.some(x=>x.includes('additional preparation antioxidant')));assert(z.issues.some(x=>x.includes('note 196')));});
check(()=>{const z=additiveBasisReconciliation(withOther([{...W,addedElementalP:3000,totalElementalP:3000}],{preparedTotalP:{...PE.preparedTotalP,value:3600}}));assert.equal(z.phosphorus.modeledPreparedAddedP,3000);assert(!z.issues.some(x=>x.includes('alone exceeds')));});
check(()=>{const z=additiveBasisReconciliation(withOther([{...W,addedElementalP:3000.01,totalElementalP:3000.01}],{preparedTotalP:{...PE.preparedTotalP,value:3601}}));assert(z.issues.some(x=>x.includes('alone exceeds')));});
check(()=>{const z=screen({...base,...withOther([W]),releaseApproved:true,additiveBasisVerified:true});assert.equal(z.catalogueAudit,'OPEN');assert.equal(z.releaseDecision,'HOLD');});
check(()=>assert(phosphorusScreen({...base,additiveBasisEvidence:{}}).length));
check(()=>assert(phosphorusScreen({...base,additiveBasisEvidence:{addedPComparisonBasis:'actual as consumed'}}).length));
check(()=>{const a={...additive,phosphorusTotalAsSold:100,phosphatesAsP:200};const e={addedPComparisonBasis:'actual as consumed',preparedTotalP:{...PE.preparedTotalP,value:250}};assert.deepEqual(phosphorusScreen({...base,additive:a,additiveBasisEvidence:e}),[]);assert(phosphorusScreen({...base,additive:a,additiveBasisEvidence:{...e,preparedTotalP:{...e.preparedTotalP,value:199}}}).length);assert(phosphorusScreen({...base,additive:a,additiveBasisEvidence:{addedPComparisonBasis:'as-sold powder'}}).length);});
// v9: direct measured limits must be checked even within the display reconciliation window.
const changedMethod=(k,value,changes={})=>({...methodInput,...changes,methodEvidence:{...methodEvidence,records:{...methodRecords,[k]:{...methodRecords[k],value}}}});
for(const [k,b,issue] of [['moisture',4,'underlying moisture'],['sucrose',18,'underlying analytical sucrose']]){
 for(const delta of [-.000001,0,.000001,.001,.005]){
  check(()=>assert.equal(methodReconciliation(changedMethod(k,b+delta)).issues.some(s=>s.includes(issue)),delta>0));
 }
}
for(const [a,b] of [[1.5,1.500001],[1.500001,1.5],[9.999999,10],[10,9.999999],[19.999999,20],[20,19.999999]]){
 check(()=>assert(methodReconciliation(changedMethod('fat',b,{milkFat:a})).issues.some(s=>s.includes('crosses legal variant'))));
}
for(const fat of [0,1.5,1.500001,9.99999,10,19.99999,20,21]){
 check(()=>assert(!methodReconciliation(changedMethod('fat',fat,{milkFat:fat})).issues.some(s=>s.includes('crosses legal variant'))));
}
check(()=>assert(methodReconciliation(changedMethod('fat',20,{milkFat:19.999999})).issues.some(s=>s.includes('underlying acidity'))));
check(()=>assert(!methodReconciliation(changedMethod('fat',19.999999,{milkFat:19.999999})).issues.some(s=>s.includes('underlying acidity'))));
const impossible=changedMethod('nitrogen',7.5);
check(()=>assert(methodReconciliation(impossible).issues.some(s=>s.includes('protein plus ash'))));
check(()=>assert(!methodReconciliation(methodInput).issues.some(s=>s.includes('protein plus ash'))));
check(()=>assert.equal(screen({...base,...impossible,releaseApproved:true}).releaseDecision,'HOLD'));
check(()=>assert.equal(screen({...base,...impossible,releaseApproved:true}).catalogueAudit,'OPEN'));
console.log(tests+' independent boundary and fail-closed tests passed; checkpoint remains OPEN');
