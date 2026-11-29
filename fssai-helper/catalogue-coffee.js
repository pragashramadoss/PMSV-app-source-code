/* FPSFA 2.10.2–4 and the dated front-label provisions for coffee–chicory blends. */
(function(root){
  'use strict';
  const evidence=root.PMSVCatalogueEvidence,rules=root.PMSVCatalogueRules;
  const blend='coffee-chicory-mixture',ids=['coffee',blend,'chicory'];
  const chapter='https://fssai.gov.in/upload/uploadfiles/files/Chapter%202_10_BEVERAGES_Other%20than%20Dairy%20and%20Fruits%20Vegetables%20based.pdf';
  const gazette='https://www.fssai.gov.in/upload/notifications/2025/08/689d8d163d422coffee%20chicory_gazette.pdf';
  const direction='https://www.fssai.gov.in/upload/advisories/2026/07/6a604e4037173Direction_Coffee%20Chicory.pdf';
  const earlier='https://www.fssai.gov.in/upload/uploadfiles/files/Comp_Labelling%20Display_Version%20VIII_09_09_2025.pdf#page=36';
  const definitions={
    coffee:[['green','Green or raw coffee beans',[4,5]],['roasted_ground','Roasted or ground coffee',[5]],['decaffeinated_roasted_ground','Decaffeinated roasted and ground coffee',[5,6]],['soluble_coffee','Soluble coffee',[6]],['decaffeinated_soluble','Decaffeinated soluble coffee',[6,7]]],
    [blend]:[['regular_roasted_ground','Roasted and ground blend',[7,8]],['instant','Instant blend',[8]],['decaffeinated_roasted_ground','Decaffeinated roasted and ground blend',[8,9]],['decaffeinated_instant','Decaffeinated instant blend',[9,10]]],
    chicory:[['roasted_chicory','Roasted chicory powder',[7]]]
  };
  const profiles=new Map();
  for(const id of ids){
    const standard=rules.standards[evidence.products[id].standard];
    const forms=definitions[id].map(([key,name,pages])=>{
      const decaf=key.startsWith('decaffeinated');
      const original=decaf?(id===blend?'food-11':'food-25'):'baser02-1';
      const gazetteUrl=evidence.documents[original].url;
      const page=decaf?(id===blend?30:key==='decaffeinated_soluble'?7:6):id===blend?121:120;
      const chapterPages=pages.map(p=>chapter+'#page='+p);
      const source=[gazetteUrl+'#page='+page,...chapterPages].join(' | ');
      const recipe=standard.sections.formulation_rules||[];
      const raw=[...recipe.filter(r=>!r.applies_to||r.applies_to.includes(key)),...(standard.testTables?.[key]||standard.criteria.map(r=>r.spec))];
      const rows=raw.map(original=>{
        const {applies_to,automatic_comparison_requires_variant,source_pages,...spec}=original;
        const pageForSpec=id==='chicory'&&!recipe.includes(original)?121:page;
        const gazettePage=gazetteUrl+'#page='+pageForSpec;
        const review=id==='coffee'&&key==='decaffeinated_roasted_ground'&&spec.parameter==='Water-soluble ash'
          ?'The Gazette gives a 65% minimum without specifying the denominator. The FSSAI method distinguishes percent of sample from percent of total ash. Confirm the reporting basis before comparison.':'';
        const links=[gazettePage,...chapterPages];
        if(review)links.push('https://www.fssai.gov.in/upload/uploadfiles/files/Manual%20of%20Methods%20of%20Analysis%20for%20Beverages%20Tea%2C%20Coffee%20and%20Chicory.pdf');
        return {spec,review,gazettePage,source:links.join(' | ')};
      });
      const criteria=rows.flatMap(({spec,review,gazettePage},i)=>!review&&['<=','>=','range'].includes(spec.operator)?[{i:'coffee-'+key+'-'+i,v:{spec,compare:true,gazette:gazettePage}}]:[]);
      return {key,name,source,rows,criteria};
    });
    profiles.set(id,forms);
  }
  function selected(id,state={}){
    const forms=profiles.get(id);
    return forms?.length===1?forms[0]:forms?.find(f=>f.key===state.coffeeForm);
  }
  function blendNote(){
    return 'Identify the blend as roasted-ground or instant, and regular or decaffeinated. Check the 51% coffee minimum by mass for ground blends and on dry matter for instant blends. Match the front declaration to the approved recipe. A raw-bean residue report applies only to its sampled ingredient lot.';
  }
  const directionDate='2026-07-21',effectiveDate='2027-07-01';
  const productDirection='https://fssai.gov.in/upload/advisories/2021/11/6195ef50cb7b3Letter_Compliance_Coffee_Chicory_18_11_2021.pdf#page=1';
  const proofFields=['coffeeArtwork','coffeeFront','coffeePdp','coffeeHeight','coffeePrint','chicoryPrint'];
  const scale=10000000000n;
  function decimal(value){
    const text=String(value??'').trim();
    if(!/^(?:\d{1,12}(?:\.\d{1,10})?|\.\d{1,10})$/.test(text))return null;
    const [whole,frac='']=text.split('.');
    return BigInt(whole||'0')*scale+BigInt(frac.padEnd(10,'0'));
  }
  function format(n){
    const fraction=String(n%scale).padStart(10,'0').replace(/0+$/,'');
    return String(n/scale)+(fraction?'.'+fraction:'');
  }
  function percentages(value){
    const coffee=decimal(value);
    return coffee!==null&&coffee>0n&&coffee<100n*scale?{coffee,chicory:100n*scale-coffee}:null;
  }
  function ratio(value){
    const p=percentages(value);
    return p?'COFFEE : CHICORY = '+format(p.coffee)+' : '+format(p.chicory):'';
  }
  function validDate(date){
    return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
  }
  function proofNotes(state,recipe){
    const revision=String(state.coffeeArtwork||'').trim();
    if(!revision)return proofFields.slice(1).some(k=>state[k])?'Enter the artwork revision to associate the measurements with the proof.':'';
    const notes=['Artwork '+revision+'.'];
    if(state.coffeeFront==='yes')notes.push('Declaration observed on the front.');
    else if(state.coffeeFront==='no')notes.push('Declaration missing from the front.');
    else notes.push('Confirm that the declaration is on the front.');
    const pdp=decimal(state.coffeePdp),height=decimal(state.coffeeHeight);
    if(pdp===null||pdp===0n)notes.push('Enter the actual positive PDP area in cm².');
    else{
      const minimum=pdp>100n*scale?2n:1n;
      notes.push('PDP '+format(pdp)+' cm². Minimum font height '+minimum+' mm.');
      if(height===null)notes.push('Measure the smallest font height at print scale.');
      else notes.push('Measured '+format(height)+' mm, '+(height>=minimum*scale?'meets':'below')+' the minimum.');
    }
    const coffee=decimal(state.coffeePrint),chicory=decimal(state.chicoryPrint);
    if(coffee===null||chicory===null)notes.push('Enter both printed percentages.');
    else{
      notes.push('Printed COFFEE '+format(coffee)+'%, CHICORY '+format(chicory)+'%.');
      if(coffee<=0n||chicory<=0n||coffee+chicory!==100n*scale)notes.push('Review the printed percentages. Both ingredients must be present and the two shares must total 100%.');
      else if(!recipe)notes.push('Enter the approved two-ingredient recipe to compare the printed shares.');
      else notes.push(coffee===recipe.coffee&&chicory===recipe.chicory?'Printed shares match the entered recipe.':'Printed shares differ from the entered recipe.');
    }
    return notes.join(' ');
  }
  function labelRow(date,state={}){
    const article='Labelling and Display, Schedule II, paragraph 2.2',parameter='Front-of-pack coffee and chicory declaration';
    const base={article,parameter,form:'Packaged coffee–chicory blend',status:'Review front artwork'};
    if(!validDate(date))return {...base,status:'Assessment date needed',notes:'Enter a valid assessment date to select the applicable wording.',source:direction+'#page=2'};
    if(date<'2026-07-01')return {...base,parameter:'Coffee and chicory package declaration',status:'Review pack artwork',notes:'Use the earlier Schedule II declaration for the relevant ground or instant blend.',source:earlier};
    if(date<directionDate)return {...base,notes:'Use the 2025 Gazette front declaration for the actual ground or instant blend and give both percentages.',source:[gazette+'#page=3',gazette+'#page=4'].join(' | ')};
    const planning=date<effectiveDate;
    const notes=[planning?'The 21 July 2026 direction holds the 2025 notification in abeyance. Continue declaring the coffee and chicory percentages on the label. The following front and font checks are for artwork planning until 1 July 2027.':'The 21 July 2026 direction specifies this front declaration from 1 July 2027 for ground and instant coffee–chicory mixtures.'];
    notes.push('Show COFFEE …%, CHICORY …% on the front. Minimum font height is 1 mm for a PDP up to and including 100 cm² and 2 mm above 100 cm².');
    if(selected(blend,state)){
      const p=percentages(state.coffeePct);
      if(p)notes.push('Recipe preview: COFFEE '+format(p.coffee)+'%, CHICORY '+format(p.chicory)+'%.');
      else if(state.coffeePct)notes.push('Enter a valid coffee percentage above 0 and below 100.');
      const proof=proofNotes(state,p);
      if(proof)notes.push(proof);
    }
    return {...base,status:planning?'Artwork planning for 1 July 2027':'Front declaration in force from 1 July 2027',notes:notes.join(' '),source:[direction+'#page=1',direction+'#page=2',productDirection,earlier].join(' | ')};
  }
  function rawBeanRow(id){
    const section=root.PMSV_REVIEW_REGISTER.pesticideReview;
    const group=section.groups.find(g=>g.serial===129);
    const [article,limit,page]=group.rows.find(r=>r[0]==='Coffee (Raw beans)');
    return {orgKey:'raw-coffee-129',article:'CTR 2.3.1, entry 129',form:id===blend?'Separately sampled incoming raw coffee beans':'Raw coffee beans only',parameter:group.printed,
      status:id===blend?'Ingredient sample only':'Confirm raw bean sample',limit,unit:'mg/kg',notes:'Apply to the identified lot of '+article+'. Record the sampling stage and laboratory report. Roasted, extracted and blended samples require a separate residue assessment.',
      source:section.sources.gazette+'#page='+page};
  }
  root.PMSVCoffee=Object.freeze({blend,ids,profiles,selected,ratio,blendNote,labelRow,rawBeanRow,chapter,directionDate,effectiveDate,validDate,proofFields});
})(globalThis);
