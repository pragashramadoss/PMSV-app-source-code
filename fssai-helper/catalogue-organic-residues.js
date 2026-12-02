/* FSSAI Organic Foods Regulation 7, using the domestic residue rows already matched to each sample. */
(function(root){
  'use strict';
  const area='Organic food · insecticide residues';
  const provision='Organic Foods Regulations, regulation 7';
  const source='https://fssai.gov.in/upload/uploadfiles/files/Gazette_Notification_Organic_Food_04_01_17.pdf#page=5';
  const guidance='https://jaivikbharat.fssai.gov.in/pdf/organic%20food%20MRL.pdf';
  const currentGuide='https://jaivikbharat.fssai.gov.in/pdf/Compliance%20of%20Organic%20Food.pdf';
  const labManual='https://fssai.gov.in/upload/uploadfiles/files/Manual_Pesticides_Residues_09_01_2017.pdf';
  // Gazette serials and Jaivik Bharat table serials differ. The second value is the PDF page.
  // The two sources define standalone carbendazim differently, so it has no preset.
  const eggMethods=new Map([[1,[13,3,'0.01*']],[13,[24,5,'0.01*']],[67,[30,6,'0.01*']],
    [71,[14,3,'0.01*']],[129,[15,4,'0.005*']],[144,[33,7,'0.01*']],[145,[34,7,'0.01*']],[150,[35,7,'0.01*']]]);
  const rhizomeMethods=new Map([[13,[24,5,'0.025']],[53,[2,1,'0.0075']],[114,[9,2,'0.15']]]);
  function methodReference(id,key){
    let match;
    if(key==='raw-coffee-129')match=[15,4,'0.005*'];
    if(id==='10-10-2-egg-powder'||id==='10-10-1-fresh-eggs'){
      const serial=/^(?:ingredient-|gazette-eggs-)(\d+)/.exec(key);
      if(serial)match=eggMethods.get(Number(serial[1]));
    }
    if(id==='06-06-2-arrowroot')match=rhizomeMethods.get(Number(key.replace('ingredient-','')));
    if(!match)return null;
    return {serial:match[0],source:guidance+'#page='+match[1],printed:match[2],value:match[2].replace(/\*$/,''),instrument:'LC-MS/MS'};
  }
  const table=root.PMSV_REVIEW_REGISTER.pesticideReview.sources.gazette+'#page=31';
  const fields=['orgRow','orgLot','orgProof','orgReport','orgLoq','orgKind','orgValue','orgBasis','orgRefLoq','orgMethodRef'];
  const cache=new Map();
  const role={product:'Marketed article',ingredient:'Separately sampled ingredient'};
  const clean=v=>typeof v==='string'?v.trim():'';
  const decimalInput=v=>clean(v).replace(/^\./,'0.');
  const rule='Regulation 7 uses the higher of 5% of the applicable Indian insecticide MRL and the applicable limit of quantification (LOQ). Verify the method for the analyte and sample. A laboratory LOQ above the assessment limit requires method review.';
  const evidence='Match the organic status, commodity, sampling point, process, analyte, residue definition and reporting basis to the sample and its laboratory report.';
  function fivePercent(base){
    // Source MRLs are printed decimals. Multiplication and decimal placement are exact.
    const [whole,fraction='']=base.split('.');
    const places=fraction.length+2;
    const digits=(BigInt(whole+fraction)*5n).toString().padStart(places+1,'0');
    const tail=digits.slice(-places).replace(/0+$/,'');
    return digits.slice(0,-places)+(tail?'.'+tail:'');
  }
  function candidates(id){
    if(cache.has(id))return cache.get(id);
    const plan=root.PMSVTestingPlan;
    const rows=[...root.PMSVPesticides.planRows(id),...plan.incomingSamples.rows(id)];
    if(id==='coffee')rows.push(root.PMSVCoffee.rawBeanRow(id));
    const available=rows.filter(r=>r.orgKey&&r.unit==='mg/kg'&&/^\d+(?:\.\d+)?\*?$/.test(r.limit)).map(r=>{
      const base=r.limit.replace(/\*$/,'');
      return {...r,method:methodReference(id,r.orgKey),role:r.sampleRole==='ingredient'?'ingredient':'product',base,five:fivePercent(base),starred:r.orgStar||r.limit.endsWith('*')};
    });
    cache.set(id,available);
    return available;
  }
  function supported(date){
    return date>='2018-07-01'&&!!root.PMSVTestingPlan.metalEdition(date);
  }
  function decision(id,state={},date=root.PMSVVeterinary.reviewDate){
    const row=supported(date)&&candidates(id).find(r=>r.orgKey===state.orgRow);
    if(!row)return {status:'Select the sampled article and insecticide.'};
    const pending=status=>({row,status});
    if(state.vetDate&&state.vetDate!==date)return pending('Review the sample against the selected assessment date.');
    if(id==='coffee'&&state.coffeeForm!=='green')return pending('The selected coffee form requires its own finished-product assessment. This entry covers raw beans.');
    if(!clean(state.orgLot)||!clean(state.orgProof)||!clean(state.orgReport)||state.orgBasis!=='yes')
      return pending('Record the sample lot, organic-status evidence and laboratory report. Confirm that the listed sample, method and reporting basis match.');
    const loq=decimalInput(state.orgLoq);
    const cmp=(v,operator,reference)=>root.PMSVCatalogueWorksheets.compare({operator,value:reference},v);
    if(cmp(loq,'>','0')!==true)return pending('Enter the positive validated method LOQ in mg/kg for this analyte and sample.');
    if(row.starred&&cmp(loq,'>',row.base))return pending('The LOQ exceeds the starred maximum in the source table. Review the analytical method.');
    const referenceLoq=decimalInput(state.orgRefLoq);
    if(!row.method&&(!clean(state.orgMethodRef)||cmp(referenceLoq,'>','0')!==true))
      return pending('Enter the applicable reference LOQ and its current method or regulatory source for this analyte and sample.');
    const reference=row.method?row.method.value:referenceLoq;
    if(row.method&&cmp(row.five,'>',reference))
      return pending('Five per cent of the current Indian MRL exceeds the published organic reference. Review the source edition.');
    const limit=cmp(reference,'>',row.five)?reference:row.five;
    if(cmp(loq,'>',limit))return pending('The laboratory LOQ exceeds the assessment limit of '+limit+' mg/kg. Review method sensitivity or obtain a suitable report.');
    const result=root.PMSVPesticides.reading(limit,{pestKind:state.orgKind,pestValue:decimalInput(state.orgValue),pestLoq:loq});
    return {row,limit,loq,kind:result.kind,status:result.text};
  }
  function planRow(id,date,state={}){
    if(!supported(date)||!candidates(id).length)return null;
    const d=decision(id,state,date),r=d.row;
    const ref=r?[source,...r.source.split(' | '),r.method?.source||labManual]:[source,table,currentGuide];
    const recorded=r?[r.notes,'Indian MRL '+r.base+' mg/kg. Five per cent is '+r.five+' mg/kg.',
      r.method?'Jaivik Bharat reference '+r.method.printed+' mg/kg, '+r.method.instrument+'.':clean(state.orgMethodRef)&&'Applicable LOQ source '+clean(state.orgMethodRef)+' at '+clean(state.orgRefLoq)+' mg/kg.',
      clean(state.orgLot)&&'Lot '+clean(state.orgLot),clean(state.orgProof)&&'Organic-status evidence '+clean(state.orgProof),
      clean(state.orgReport)&&'Report '+clean(state.orgReport),clean(state.orgLoq)&&'Method LOQ '+clean(state.orgLoq)+' mg/kg',
      ['quantified','less'].includes(state.orgKind)&&clean(state.orgValue)&&'Reported '+(state.orgKind==='less'?'< ':'')+clean(state.orgValue)+' mg/kg',d.status].filter(Boolean).join(' '):evidence;
    const inputsOnly=candidates(id).every(x=>x.role==='ingredient');
    return {area,article:provision,parameter:r?r.parameter:'Insecticide residue in a documented organic sample',
      form:r?r.form:inputsOnly?'Separately sampled organic ingredient':'Confirm the sampled organic article',
      status:r?(d.limit?'Sample-specific organic maximum':'Sample evidence pending'):'Organic status and laboratory LOQ required',
      limit:d.limit||'',unit:d.limit?'mg/kg':'',notes:rule+' '+recorded,source:[...new Set(ref)].join(' | ')};
  }
  const headers=['Catalogue ID','Product','Assessment date','Sample role','Sample or form','Insecticide','Indian provision','Indian MRL (mg/kg)','Printed at quantification limit','5% of Indian MRL (mg/kg)','Validated LOQ (mg/kg)','Applicable organic maximum (mg/kg)','Lot','Organic-status evidence','Lab report','Reported result (mg/kg)','Comparison','Sample and reporting conditions','Indian MRL sources','Organic provision','Published organic reference (mg/kg)','Instrument in published reference','Jaivik Bharat source','Entered reference LOQ (mg/kg)','Current method or regulatory reference'];
  function exportRows(id,date=root.PMSVVeterinary.reviewDate,state={}){
    const rows=[headers];
    if(!supported(date))return rows;
    const products=root.PMSVCatalogueRules.products;
    for(const key of id?[id]:Object.keys(products)){
      if(!Object.hasOwn(products,key))continue;
      const s=id?state:{},d=id?decision(key,s,date):{};
      for(const r of candidates(key)){
        const entered=d.row?.orgKey===r.orgKey;
        rows.push([key,products[key].name,date,role[r.role],r.form,r.parameter,r.article,r.base,r.starred?'Yes':'',r.five,
          entered?clean(s.orgLoq):'',entered?d.limit||'':'',entered?clean(s.orgLot):'',entered?clean(s.orgProof):'',entered?clean(s.orgReport):'',
          entered&&['less','quantified'].includes(s.orgKind)&&clean(s.orgValue)?(s.orgKind==='less'?'< ':'')+clean(s.orgValue):'',entered?d.status:'',
          [r.notes,rule].join(' '),r.source,source,r.method?.printed||'',r.method?.instrument||'',r.method?.source||'',
          entered&&!r.method?clean(s.orgRefLoq):'',entered&&!r.method?clean(s.orgMethodRef):'']);
      }
    }
    return rows;
  }
  root.PMSVOrganicResidues=Object.freeze({area,source,currentGuide,labManual,rule,fields,candidates,decision,planRow,exportRows,supported});
})(globalThis);
