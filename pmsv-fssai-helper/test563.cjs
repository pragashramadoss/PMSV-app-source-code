const fs=require('fs'),assert=require('assert'),vm=require('vm'),zlib=require('zlib')
const html=zlib.gunzipSync(fs.readFileSync('PMSV-FSSAI-Product-Helper-R563.html.gz')).toString()
const code=Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),m=>m[1]);code.forEach(s=>new vm.Script(s))
const panel=code.find(x=>x.includes('function auditNutrition(')),calc=new Function(panel.slice(panel.indexOf('function auditNutrition'),panel.indexOf('const rows='))+';return auditNutrition')()
const rows=JSON.parse(panel.split('const rows=')[1].split(',root=document')[0]),modes=rows.slice(0,150).map(x=>x[5]),scripts=code
assert.equal(rows.length,703);assert.equal(new Set(rows.map(x=>x[13])).size,700)
let c=vm.createContext({console,TextEncoder,URL,Intl,structuredClone,setTimeout,clearTimeout});c.window=c
const start=code.findIndex(x=>x.includes('Source review snapshot 30 Oct')),end=code.findIndex(x=>x.includes('root.PMSVCatalogueWorksheets =')||x.includes('root.PMSVCatalogueWorksheets='))
assert(start>0 && end>start)
for(let i=start;i<=end;i++)if(i!==start+1)vm.runInContext(code[i],c)
let v=rows.slice(0,150).map(row=>{let id=row[13],g=c.PMSVProductReviews.get(id)||c.PMSVWaterReviews.get(id);assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-18').length,row[9]);if(row[0]===27)assert(g.markup().includes('<h3>Scheduled nutraceutical ingredients'));return {probe:g?[[20,25,50],[0,25,50],['',25,50],[-1,25,50],[20,0,50]].map(x=>g.calculate(...x)):null}})
const sample={p122Panel:true,dxData:true,chiData:true,katData:true,podAvailable:true,mcBasis:true,mcForm:"mass",cbCarb:true,cbEdible:true,unit:'g',serving:25,pack:100,kcal:255,protein:10,carb:25,fat:10,sugar:15,added:5,sat:2,trans:0,animal:true,chol:20,sodium:80,fibre:4,polyols:2,erythritol:5,organic:2,ethanol:1,mufa:3,pufa:4,omega3:1,omega6:2};
const results=modes.map((m,i)=>{
 let f=x=>calc(m,{...sample,...(m==='Sugandhit Ksheera'?{p44G:true,p44Retained:true,p44Yield:1000}:{}),...x}),a=f({voluntary:true});
 if(m==='Alcohol'||m==='RTD'||m==='Bamboo wine'||m==='Beer'||m==='Brandy'||m==='Carbonated Grape Wine'||m==='Carbonated Fruit Wine'||m==='Cider'){assert(!Object.keys(a.rda).length);assert(f({claim:true}).issues.length);assert(f({showEnergy:true,kcal:null}).missing.length)}
 else{
 assert.equal(a.energy,255);assert.equal(a.servings,4);if(m==='Functional premix'||m==='Scheduled ingredients'||m==='Child supplement')assert.equal(Object.keys(a.rda).length,0);else{assert.equal(a.rda.sodium,1);assert.equal(a.rda.added,2.5);assert.equal(a.rda.trans,0);assert(Math.abs(a.rda.fat-250/67)<0.00001);assert.equal(a.rda.kcal,3.1875);assert.equal(a.rda.sat,50/22)}
 let check=x=>f({voluntary:true,...x})
 for(let x of [{added:17},{sugar:29},{sat:11},{serving:0},{pack:10},{kcal:278}])assert(check(x).issues.length>a.issues.length||(m==='Sugandhit Ksheera'&&check(x).panel==='Calculation blocked'&&(x.serving===0||x.pack===10)))
 for(let k of ['sodium','trans','added','protein','chol','fibre','erythritol'])assert(check({[k]:null}).missing.includes(k))
 assert(!check({fat:.5,chol:null}).missing.includes('chol'))
 assert(!check({fat:.6,density:1.3,unit:'ml',chol:null}).missing.includes('chol'))
 if(m.startsWith('Exempt')){assert(f({}).panel.startsWith('Exemption'));assert.equal(f({claim:true}).panel,'Panel')}
 if(m==='Fat')assert(check({omega3:null}).missing.includes('omega3'))
 }
 let p=v[i].probe;if(p){assert(p.slice(2).every(x=>x===null));assert.equal(p[0].percent,i<2?1:10);assert.equal(p[1].percent,0)}
 return {n:i+1,m,common:true,old:p?'Serving arithmetic':'Separate panel'}
})
for(let code of scripts.filter(x=>/const b=document.getElementById\('nut\d+rev'/.test(x))){
 let i=Number(code.match(/nut(\d+)rev/)[1]),values=[25,100,255,10,25,15,5,10,2,0,20,80,4,2,5,2,1],rows=values.slice(2).map(()=>({cells:[{},{},{},{}]})),status={},b={querySelectorAll:k=>k==='input'?values.map(valueAsNumber=>({valueAsNumber})):rows,querySelector:()=>status}
 new Function('document',code)({getElementById:()=>b});b.oninput()
 assert.equal(rows[9].cells[3].textContent,1);assert.equal(rows[4].cells[3].textContent,2.5);assert(status.textContent.includes('255'));values[6]=17;b.oninput();assert(status.textContent.includes('sugar'));values[11]=NaN;b.oninput();assert.equal(rows[9].cells[3].textContent,'â€”');results[i-1].old+=' + panel arithmetic'
}
console.log(results.length,results.filter(r=>r.old.includes('+')).length)
const a=[panel]
const nodes={},el=()=>({querySelectorAll(){return []},value:'',children:[],append(e){this.children.push(e);this.lastChild=e},replaceChildren(){this.children=[];this.value=''},add(e){if(!this.value)this.value=e.value;this.append(e)},setAttribute(k,v){this[k]=v}});
const root={querySelector(k){return nodes[k]??=el()}},form=root.querySelector('#qaForm');form.elements=[];form.reset=()=>{};
vm.runInNewContext(a[0],{document:{getElementById:()=>root,createElement:el},Option:function(t,v){this.textContent=t;this.value=v},setTimeout});
const pick=nodes['#qaPick'];assert.equal(pick.children.length,new Set(rows.map(r=>r[13])).size);
const audited=rows.filter(r=>r[4]==='Full audit completed'),open=rows.filter(r=>r[4]==='Open');
assert.equal(new Set(audited.map(r=>r[13])).size,203);assert.equal(open.length,497);
assert.equal(c.PMSV_CATALOGUE.length,700);assert.equal(new Set(c.PMSV_CATALOGUE.map(x=>x.id)).size,700);
assert.deepStrictEqual([...new Set(rows.map(r=>r[13]))].sort(),Array.from(c.PMSV_CATALOGUE,x=>x.id).sort());
for(const row of rows){pick.value=row[0];pick.onchange();assert(nodes['#qaInfo'].children[0].textContent.includes(row[4]));assert(nodes['#qaInfo'].lastChild.href.startsWith('https://'));assert.equal(nodes['#qaBox'].hidden,row[4]==='Open')}
nodes['#qaStatus'].value='Open';nodes['#qaStatus'].onchange();assert.equal(pick.children.length,open.length);
assert.equal(+pick.value,open[0][0]);nodes['#qaFind'].value=String(open[0][0]);nodes['#qaFind'].oninput();assert.equal(pick.children.length,1);assert(nodes['#qaBox'].hidden);assert(calc('Pending full audit',{}).issues.some(t=>t.startsWith('HOLD')));
nodes['#qaStatus'].value='Full audit completed';nodes['#qaStatus'].onchange();assert.equal(pick.children.length,0);
nodes['#qaFind'].value='';nodes['#qaStatus'].value='';nodes['#qaFind'].oninput();assert.equal(pick.children.length,new Set(rows.map(r=>r[13])).size);
console.log(rows.length+' selections and status filters OK')
const starch=x=>calc("Arrowroot",{...x,unit:x.unit||'g'});
assert.equal(starch({arPlain:true}).panel,'Panel')
assert.equal(starch({arBasis:true}).panel,'Panel')
assert(starch({arBasis:true,arPlain:true}).panel.includes('omission'))
assert.equal(starch({arBasis:true,arPlain:true,claim:true}).panel,'Panel')
assert.equal(starch({arBasis:true,arPlain:true,oil:true}).panel,'Panel')
const dry=starch({serving:20,pack:200,protein:0.3,carb:84.75,fat:.1,fibre:3.4,polyols:0,erythritol:0,organic:0,ethanol:0,sodium:2,kcal:357})
assert(Math.abs(dry.energy-347.9)<1e-7);assert(dry.issues.some(t=>t.includes('Reconcile energy')))
assert(dry.missing.includes('added')&&dry.missing.includes('sugar'));assert.equal(dry.servings,10);assert.equal(dry.portions.sodium,.4);assert.equal(dry.rda.sodium,.02)
const plan=c.PMSVTestingPlan.entries(rows[2][13],'2026-12-15');assert.equal(plan.length,86);assert(plan[58].source.includes('FAQ_Labelling'));assert(plan[58].source.includes('Version_IX'));assert(plan[67].limit.includes('250 g'))
assert(c.PMSVProductReviews.get(rows[2][13]).markup().includes('FAQ 30'))
console.log('Arrowroot checks OK')
const cocoa=(x)=>calc('Cocoa beans',{...sample,...x})
assert.equal(cocoa({cbEdible:false}).energy,null)
assert.equal(cocoa({unit:'ml'}).energy,null)
assert.equal(cocoa({cbTrade:true}).panel,'Pack or documents')
assert(cocoa({cbPlain:true,cbBasis:true}).panel.includes('omission'))
assert.equal(cocoa({cbPlain:true,cbBasis:true,claim:true}).panel,'Panel')
assert.equal(cocoa({cbCarb:false,carb:38.25,fibre:15.31}).energy,null)
assert(cocoa({sodium:null}).missing.includes('sodium'))
const grade=new Function(panel.slice(panel.indexOf('function beanQuality'),panel.indexOf("const names=['Moisture"))+';return beanQuality')()
assert(grade([8,100,4,8,2,4]).every(x=>x.startsWith('Within')))
assert(grade([8.01,100,5,9,3,5]).every(x=>x.startsWith('Review')))
assert(grade([NaN,0,0,0,0,0]).every(x=>x.startsWith('Pending')))
assert(grade([8,100,1.1,-1,101,NaN]).slice(1).every(x=>x.startsWith('Pending')))
const beans=c.PMSVTestingPlan.entries(rows[3][13],'2026-12-15')
assert.equal(beans.length,98);assert(beans[72].source.includes('Version_IX'));assert(beans[78].notes.includes('NOT FOR RETAIL SALE'))
assert(!beans[81].notes.includes('today'))
assert.equal(rows[3][10],13);assert.equal(rows[3][4],'Full audit completed')
console.log('Cocoa beans checks OK')
const qa=new Function(panel.slice(panel.indexOf('function massQuality'),panel.indexOf('const mcNames'))+';return massQuality')()
for(const form of ['mass','cake']){
 let values=[10,5,form==='mass'?1.75:4.5,60,1,12,7]
 assert(qa(form,values).every(x=>x.startsWith('Within')||x==='Not applicable'))
 assert(qa(form,values.map(x=>x+0.01)).every(x=>x.startsWith('Review')||x==='Not applicable'))
 assert(qa(form,values.map(x=>NaN)).every(x=>x.startsWith('Pending')||x==='Not applicable'))
}
assert(qa('mass',[0,0,0,46.99])[3].startsWith('Review'));assert(qa('mass',[0,0,0,47])[3].startsWith('Within'));assert.equal(qa('cake',[0,0,0,47])[3],'Not applicable')
const cocoa5=x=>calc('Cocoa mass and cake',{...sample,protein:14,carb:14,sugar:.2,added:null,fat:52,sat:32,trans:null,animal:false,sodium:null,fibre:16,organic:0,ethanol:0,polyols:0,erythritol:0,kcal:612,...x})
let a5=cocoa5({});assert.equal(a5.energy,612);assert.equal(a5.portions.kcal,153);for(let k of ['sodium','trans','added'])assert(a5.missing.includes(k))
assert.equal(cocoa5({mcForm:''}).energy,null);assert.equal(cocoa5({mcBasis:false}).energy,null)
assert.equal(cocoa5({mcForm:'cake',fat:null}).energy,null)
assert.equal(cocoa5({mcTrade:true}).panel,'Pack or documents')
for(let [k,p] of [['mc473','HOLD'],['mcXS','XS141'],['mcRecipe','Identity conflict']])assert(cocoa5({[k]:true}).issues.some(t=>t.includes(p)))
const p5=c.PMSVTestingPlan.entries(rows[4][13],'2026-12-15');assert.equal(p5.length,119);assert(p5[110].notes.includes('NOT FOR RETAIL SALE'));assert(p5[113].source.includes('Version_IX'));assert.equal(rows[4][10],29)
console.log('Mass, cake, nutrition and restrictions OK')

const cp6=x=>calc('Coconut powder',{...sample,cpVerified:true,cpMoist:2.5,cpFFA:.2,cpDensity:.3,fat:58.5,...x})
assert.equal(cp6({}).dryFat,60)
for(const x of [{},{cpDensity:.45}])assert(!cp6(x).issues.some(t=>t.includes('HOLD')))
for(const x of [{fat:58.49},{cpDensity:.46},{cpDensity:.29},{cpMoist:2.51},{cpFFA:.201},{cpMilk:true,cpVegan:true},{cpAdded:true},{cpMoist:100}])assert(cp6(x).issues.some(t=>t.includes('HOLD')))
assert(cp6({cpMilk:true}).issues.some(t=>t.includes('Contains Milk')))
assert(!cp6({}).issues.some(t=>t.includes('Contains Milk')))
assert.equal(cp6({unit:'ml'}).dryFat,undefined)
for(const [protein,carb,fat,fibre,kcal,expected] of [[6,26,65,.6,706,714.2],[7.1,23.9,62,.5,682,683]])assert.equal(cp6({protein,carb,fat,fibre,kcal,polyols:0,erythritol:0,organic:0,ethanol:0}).energy,expected)
console.log('Coconut checks passed')
const coffee7=x=>calc('Coffee blend',{...sample,cfCoffee:51,cfChicory:49,cfAsh:7.5,cfAcid:.6,cfExtract:50,cfHot:30,cfCold:180,cfTemp:16,...x})
for(let [cfForm,cfCaf,cfMoist] of [['ground',.6,5],['instant',1.4,4],['dg',.1,5],['di',.3,4]]){
 let run=x=>coffee7({cfForm,cfCaf,cfMoist,...x}),bad=x=>run(x).issues.some(t=>t.includes('HOLD'))
 assert(!bad({}));assert(!run({}).missing.length);assert(run({}).panel.startsWith('Exemption'));assert.equal(run({claim:true}).panel,'Panel')
 for(let x of [{cfCoffee:50,cfChicory:50},{cfCoffee:52},{cfCaf:cfCaf+(cfForm.startsWith('d')?.01:-.01)},{cfMoist:cfMoist+.1},{cfExtra:true},{cfAcid:.61},...(cfMoist===4?[{cfHot:31},{cfCold:181},{cfTemp:13},{cfAsh:10.1}]:[{cfExtract:51},{cfAsh:7.6}])])assert(bad(x))
}
for(let [carb,k] of [[60.9,331.6],[76.3,393.2]]){const t={cfForm:'instant',voluntary:true,protein:14.3,carb,fibre:15.4,fat:0,organic:0,ethanol:0,polyols:0,erythritol:0,kcal:362};assert(Math.abs(coffee7(t).energy-k)<.001);assert.equal(coffee7({...t,cfInclusive:true}).energy,null)}
console.log('Four coffee forms passed')
const co8=x=>calc('Colostrum',{...sample,coForm:'liquid',coSource:'Cow',coMoist:80,coIg:1.8,coLf:.2,protein:7,fat:4,carb:4,sugar:4,added:0,sat:2,trans:0,mufa:0,pufa:0,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,kcal:80,...x})
const pow8=x=>co8({coForm:'powder',coMoist:4,coIg:8.5,coLf:1.2,protein:40,fat:17.5,coAsh:8.64,coScorch:15,...x})
const held8=r=>r.issues.some(t=>t.includes('HOLD'))
for(let run of [co8,pow8]){assert(!held8(run({})));assert(!run({}).missing.length);assert(held8(run({coAdd:true})));assert(run({animal:false,chol:null}).missing.includes('chol'))}
for(let x of [{coMoist:80.01},{coIg:1.79},{coLf:.19},{protein:6.99},{fat:3.99},{unit:'ml',density:null}])assert(held8(co8(x)))
for(let x of [{coMoist:4.01},{coIg:8.49},{coLf:1.19},{protein:39.99},{fat:17.49},{coAsh:8.65},{coScorch:15.1},{unit:'ml'}])assert(held8(pow8(x)))
assert(!held8(co8({unit:'ml',density:1.05,protein:7.35,fat:4.2})))
assert(Math.abs(pow8({}).dryAsh-9)<1e-8);assert.equal(pow8({coDry:true,coAsh:9}).dryAsh,9)
assert.equal(co8({coN:1}).nProtein,6.38)
assert(co8({coRaw:true}).panel.startsWith('Exemption'));assert.equal(co8({coRaw:true,claim:true}).panel,'Panel')
assert.equal(pow8({protein:50.5,carb:17.5,fat:22}).energy,470)
assert.equal(co8({}).energy,80);assert.equal(co8({}).portions.kcal,20)
console.log('Colostrum checks passed')
const ep9=x=>calc('Egg powder',{...sample,epForm:'whole',epWater:2,epSolids:98,epPH:4.2,epLipid:41.2,epSource:true,epLabel:true,protein:47.1,fat:41.2,carb:2,sugar:0,added:0,sat:0,trans:0,mufa:0,pufa:0,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,...x})
const hold9=x=>ep9(x).issues.some(t=>t.includes('HOLD'))
const yolk9={epForm:'yolk',protein:33.1,epLipid:61.6,fat:61.6,epPH:3.9},white9={epForm:'white',protein:84,fat:.32,epLipid:null,epPH:null}
for(let t of [{},yolk9,white9]){assert(!hold9(t));assert(!ep9(t).missing.length);assert(hold9({...t,epWater:2.01,epSolids:97.99}));assert(hold9({...t,epSolids:91.49}))}
for(let t of [{protein:44.99},{protein:45},{protein:47.099},{epPH:4.19},{epLipid:41.19},{...yolk9,protein:33.09},{...yolk9,epLipid:61.59},{...yolk9,epPH:3.89},{unit:'ml'},{epResidue:true},{epAdd:true}])assert(hold9(t))
assert(ep9({protein:45}).issues.some(t=>t.includes('Hindi')))
assert(ep9({animal:false,chol:null}).missing.includes('chol'))
assert(!ep9({...white9,chol:null}).missing.includes('chol'))
for(const [protein,carb,fat,energy] of [[48.17,2.38,43.95,597.75],[33.63,.66,59.13,669.33],[84.08,4.51,.32,357.24]])assert(Math.abs(ep9({protein,carb,fat}).energy-energy)<1e-6)
console.log('Egg powder checks passed')
const ez10=x=>calc('Enzyme preparation',{...sample,ezRoute:'enzyme',ezForm:'solid',ezPermission:true,ezAllergen:true,...x})
const flour10=x=>ez10({ezRoute:'additive',ezFlour:'specific',ezMg:1000,ezKg:10,...x})
assert.equal(rows[9][4],'Full audit completed');assert.equal(rows.filter(t=>t[4]==='Full audit completed').length,206)
assert(!html.includes('Carbohydrase from malted barley')&&!html.includes('Carbohydrase from A. niger'))
for(let ezRoute of ['enzyme','additive','aid']){
 assert(ez10({ezRoute}).panel.startsWith('Exemption'))
 assert.equal(ez10({ezRoute,claim:true}).energy,255)
 assert(ez10({ezRoute,claim:true,sodium:null}).missing.includes('sodium'))
 assert(ez10({ezRoute,oil:true,sat:null,trans:null}).missing.includes('trans'))
}
for(let ezRoute of ['food','direct',''])assert(!ez10({ezRoute}).panel.startsWith('Exemption'))
assert.equal(ez10({ezForm:'liquid',unit:'ml',claim:true,density:1.2}).portions.kcal,63.75)
assert.equal(ez10({unit:'ml',claim:true}).energy,null)
assert.equal(ez10({claim:true,ezActivity:true}).energy,null)
assert.equal(flour10({}).flourRate,100)
assert(!flour10({}).issues.some(t=>t.includes('HOLD')))
for(let t of [{ezMg:1000.01},{ezFlour:'excluded'},{ezPermission:false}])assert(flour10(t).issues.some(v=>v.includes('HOLD')))
assert(flour10({ezKg:0}).missing.length)
assert(ez10({ezAllergen:false}).missing.length)
console.log('Enzyme route, nutrition and flour limits passed')
const rj11=x=>calc('Royal jelly',{...sample,rjForm:'one',rjRaw:true,rjFeed:true,rjMark:true,rjWater:64,rjHda:1.4,rjTotal:12,rjF:5,rjG:4,rjAcid:30,rjIso:-20,rjS:2,rjM:1,rjT:.5,rjE:.5,protein:13,fat:5,carb:13,sugar:12,added:0,sat:1,trans:0,chol:1,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,mufa:0,pufa:0,omega3:0,omega6:0,kcal:149,...x})
const rh11=x=>rj11(x).issues.some(t=>t.includes('HOLD'))
for(let x of [{},{rjWater:62},{rjWater:68.5},{rjIso:-29},{rjAcid:53},{rjForm:'two',rjIso:-14,rjS:4,rjE:1,rjT:1,rjM:2}]){assert(!rh11(x));assert(!rj11(x).missing.length)}
for(let x of [{rjForm:'other'},{rjWater:61.99},{rjWater:68.51},{rjAdded:true},{added:1},{rjHda:1.39},{rjS:3.01},{rjT:.51},{rjM:1.51},{rjE:.51},{rjIso:-19.99},{rjForm:'two',rjIso:-13.99},{rjIso:-29.01},{rjAcid:53.1},{protein:10.99},{fat:1.99},{rjF:1.99},{rjG:9.01},{rjTotal:6.99},{sugar:11}])assert(rh11(x))
assert(rj11({}).panel.startsWith('Exemption'));assert(!rj11({rjForm:'other'}).panel.startsWith('Exemption'))
assert.equal(rj11({claim:true}).energy,149);assert.equal(rj11({claim:true}).portions.kcal,37.25)
assert(rj11({claim:true,chol:null}).missing.includes('chol'))
assert(rj11({rjIso:NaN}).missing.length)
console.log('Royal jelly checks passed')
const nk12=x=>calc('Narikela',{...sample,added:0,nkRecipe:true,nkAge:25,nkMilk:true,nkLabel:true,nkMilkG:1000,nkKernel:200,nkYield:500,...x})
const nh12=x=>nk12(x).issues.some(t=>t.includes('HOLD'))
assert(!nh12({}));assert(!nk12({}).missing.length)
for(let x of [{nkAge:24},{nkExtra:true},{nkDisease:true},{nkFort:true},{added:1},{nkYield:1200},{nkYield:260},{unit:'ml'},{animal:false}])assert(nh12(x))
assert(nk12({nkMilk:false}).missing.length);assert(nk12({nkYield:0}).missing.length)
assert.equal(nk12({nkExtra:true}).recipeKcal,undefined)
const legacy12=new Function(html.split('globalThis.PMSVNarikelaYield = ')[1].split('/* FSSAI Category A')[0].replace('(() => {','return (() => {'))()
const out12=legacy12.calculate(1000,200,500)
assert(Math.abs(out12[4]-4.168)<1e-8)
assert(Math.abs(nk12({}).recipeKcal-out12[6])<1e-8)
assert(Math.abs(out12[6]-(4*(out12[1]+out12[2])+9*out12[3]+2*out12[4]))<1e-8)
assert.equal(legacy12.calculate(1000,200,260),null);assert.equal(legacy12.calculate(1000,200,1200),null)
assert.equal(nk12({}).portions.kcal,63.75)
console.log('Narikela recipe and both yield calculators passed',out12)
for(const rjForm of ['one','two']){
 assert(rj11({rjForm}).panel.startsWith('Exemption'))
 for(const changed of [{added:.01},{oil:true},{rjAdded:true}]){
 const v=rj11({rjForm,...changed,sodium:null})
 assert(!v.panel.startsWith('Exemption'));assert(v.issues.some(i=>i.includes('HOLD')));assert(v.missing.includes('sodium'))
 }
}
console.log('Royal jelly recheck passed')
const kp13=x=>calc('Ksheerapaka',{...sample,kpRecipe:true,kpAge:25,kpPrecaution:true,kpMilk:true,kpLabel:true,kpMass:1000,kpWater:1000,kpSugar:50,kpYield:1000,unit:'ml',density:1.05,...x})
const kh13=x=>kp13(x).issues.some(v=>v.includes('HOLD'))
assert.equal(rows[12][4],'Full audit completed')
assert(!kh13({}));assert(!kp13({}).missing.length)
for(let x of [{kpAge:24},{kpWater:990},{kpSugar:0},{kpYield:100},{kpYield:2100},{kpExtra:true},{kpDisease:true},{kpFort:true},{kpPrecaution:false},{kpCan:true,kpTin:150.01},{kpTin:250.1}])assert(kh13(x))
assert(!kh13({kpCan:true,kpTin:150}));assert(!kh13({kpTin:250}))
assert(kp13({density:null}).missing.length);assert(kp13({kpMilk:false}).missing.length)
assert.equal(kp13({}).kpAdded,5);assert(Math.abs(kp13({}).kpKcal-127.5)<.00001)
assert(kp13({added:0}).issues.some(t=>t.includes('Reconcile added')))
assert(kp13({serving:200,pack:400}).issues.some(t=>t.includes('10.00 g')))
assert(kp13({unit:'g',serving:210,pack:420}).issues.some(t=>t.includes('10.00 g')))
const kpSrc=html.split('globalThis.PMSVKsheerapakaBatch = ')[1].split('})();')[0]+'})();'
const kpLegacy=new Function('return '+kpSrc)()
assert.equal(kpLegacy.calculate(1000,0,1000),null)
assert.equal(kpLegacy.calculate(1000,50,1000)[0],kp13({}).kpKcal)
console.log('Ksheerapaka checks passed')
const ad14=x=>calc('Additive review',{...sample,adRoute:'retail',adFood:true,adIdentity:true,adAllergy:true,...x})
const ah14=x=>ad14(x).issues.some(t=>t.includes('HOLD'))
assert.equal(rows[13][4],'Full audit completed')
for(let adRoute of ['trade','retail']){
 assert(ad14({adRoute}).panel.startsWith('Exemption'))
 assert.equal(ad14({adRoute,claim:true}).energy,255)
 assert(ad14({adRoute,claim:true,sodium:null}).missing.includes('sodium'))
 assert(ad14({adRoute,oil:true,sat:null}).missing.includes('sat'))
}
assert(!ad14({adRoute:'food',adUse:true}).panel.startsWith('Exemption'))
assert(!ah14({adRoute:'food',adUse:true}))
for(let t of [{adRoute:''},{adRoute:'outside'},{adFood:false},{adMix:true},{adRoute:'food',adUse:true,adCarry:true},{adRoute:'food',adUse:true,adCarry:true,adOrigin:true,adInfant:true}])assert(ah14(t))
assert(ad14({adRoute:'food',adPoly:10}).issues.some(t=>t.includes('laxative')))
const dose14=new Function('return '+html.split('globalThis.PMSVAdditiveUse = ')[1].split('})();')[0]+'})();')()
const check14=x=>dose14.compare({route:'chocolate',amount:50,strength:100,mass:100,other:0,salt:0,checked:true,...x})
for(let [route,max] of [['chocolate',500],['cocoa',1000],['dairy',350]]){
 const t={route,amount:max/10-4.4,salt:10}
 assert.equal(check14(t).max,max);assert(Math.abs(check14(t).level-max)<1e-7)
 assert(check14(t).message.includes('Within'));assert(check14({...t,other:.01}).message.includes('Above'))
 assert(!check14({...t,salt:''}).max);assert(!check14({...t,checked:false}).max)
}
assert(check14({route:'emulsifier'}).message.includes('GMP'))
assert(check14({route:'cocoa442'}).message.includes('GMP'))
assert(!check14({strength:101}).level)
assert(!html.includes('confirm.checked=saved.checked===true;'))
assert(dose14.markup().includes('data-ad-use="salt"'))
console.log('Additive dose and scope checks passed')
const d15=JSON.parse(html.split('globalThis.PMSVNutraceuticalAdditives = ')[1].split(';\n/* Annexure 3 lookup')[0])
const ns15=new Function('globalThis','return '+html.split('globalThis.PMSVNutraceuticalUse = ')[1].split('})();')[0]+'})();')({PMSVNutraceuticalAdditives:d15})
assert.equal(d15.provisions.length,176)
for(const e of d15.provisions){
 for(const c of (e.group===0?(e.slimOnly?['slimming']:['medical','slimming']):[[''],['dietary'],['supplement'],['format']][e.group])){
 const f=t=>ns15.evaluate(c,e.no,t,true,e.unit==='mg/capsule'?'capsule':'tablet',true,true)
 const high=c==='slimming'&&e.slim!=null?e.slim:e.max
 assert(ns15.evaluate(c,e.no,high,false).startsWith('Confirm'))
 if(e.unit==='GMP')assert(f('').startsWith('GMP'))
 else {assert(/^(At or|Within)/.test(f(high)));assert(f(high+.01).startsWith('Above'));assert(f(-1).startsWith('Enter'));if(e.min!=null)assert(f(e.min-.001).startsWith('Below'))}
 }}
for(const n of [2,22,23,34])assert(ns15.evaluate('format',n,1,true,'tablet').startsWith('HOLD'))
assert(ns15.evaluate('supplement',23,1,true).startsWith('HOLD'))
assert(!ns15.record('medical',2))
const nu15=t=>calc('Nutraceutical additive',{...sample,nuRoute:'food',nuBasis:'yes',nuDose:5,nuCount:2,nuOther:10,nuLimit:t}).issues.join(' ')
assert(nu15(20).includes('Daily comparison'));assert(nu15(19).includes('Above ceiling'));assert(nu15(null).includes('Enter verified'))
console.log('All 176 provisions, conditional gates and daily checks passed')
const cas16=x=>calc('Animal casing',{...sample,...x})
assert.equal(cas16({casRoute:'dry'}).panel,'Panel')
assert(cas16({casRoute:'dry',casProof:true}).panel.includes('Exemption'))
for(const t of [{casAdded:true},{claim:true},{casRoute:'wet'}])assert.equal(cas16({casRoute:'dry',casProof:true,...t}).panel,'Panel')
assert(cas16({casRoute:'trade'}).panel.includes('Non-retail'))
for(const p of [-1,1100,1100.01])assert.equal(cas16({casP:p}).issues.some(x=>x.includes('1100')),p!==1100)
const c16=html.split('globalThis.PMSVCasingInspection = ')[1].split('})();')[0]
const [inspect,defects]=new Function(c16.split('const forms')[0].includes('=>')?'return '+c16.replace('return {review,markup,attach};','return [review,findings];')+'})();':'')()
assert.equal(defects.length,17)
const ck16=x=>inspect({form:'dried',organ:'small',lot:'A',species:'pig',calibre:'23',inspection:'clear',defects:[],...x})
assert.equal(ck16({}).method,'Half-circumference');assert.equal(ck16({form:'salted'}).method,'Diameter')
for(const d of defects){assert(!ck16({defects:[d]}).ready);assert(ck16({inspection:'defect',defects:[d]}).status.includes('fails'))}
console.log('Casing checks passed')
const pod17=x=>calc('Carob powder',{...sample,...x})
assert.equal(pod17({podAvailable:false}).energy,null)
assert.equal(pod17({podAvailable:true}).energy,255)
const plain17={podPlain:true,podProof:true,podIdentity:true}
assert(pod17(plain17).panel.includes('Exemption'))
for(const opt of ['podSource','podHigh','podNoSugar','podAdd','claim'])assert.equal(pod17({...plain17,[opt]:true}).panel,'Panel')
for(const [flag,min] of [['podSource',3],['podHigh',6]])for(const [kcal,fibre,pass] of [[300,min,true],[300,min-.01,false],[100,min/2,true],[100,min/2-.01,false]]){
assert.equal(pod17({[flag]:true,podEvidence:true,kcal,fibre}).issues.some(t=>t.includes('threshold met')),pass)}
assert(pod17({podNoSugar:true,podSugarProof:true}).issues.some(t=>t.includes('zero added')))
const lot17=new Function('return '+html.split('globalThis.PMSVCarobLot = ')[1].split('})();')[0]+'})();')()
for(const [id,max] of [['ash',1.2],['matter',5],['tannin',.15]])for(const [unit,f] of [['percent',1],['gKg',10],['mgKg',10000]]){
 const check=(amount,changes={})=>lot17.assess({lot:'a',report:'b',material:'carob',basis:'asSold',tests:{[id]:{amount,unit}},...changes},id).status
 assert.equal(check(max*f),'within');assert.equal(check(max*f+.001),'above')
 for(const change of [{material:'gum'},{basis:'dry'},{report:''}])assert.equal(check(max*f,change),'pending')
 if(id==='tannin'){assert.equal(check(.1*f),'within');assert.equal(check(.1*f-.001),'below')}
}
console.log('Carob composition, nutrition and claims passed')
const lot18=new Function('globalThis','return '+html.split('globalThis.PMSVCatechuLot = ')[1].split('})();')[0]+'})();')(c)
for(const variant of ['ordinary','bhatti'])for(const [unit,f] of [['percent',1],['gKg',10],['mgKg',10000]]){
 const r={variant,unit,lot:'L',report:'A',variantRef:'method',mark:'present',colour:'expected',inspection:'clear',results:{}}
 for(const [k,m] of Object.entries({loss:16,water:25,alcohol:30,ash:8,acid:variant==='ordinary'?.5:1.5})){
 const t=r.results[k]={unit,method:true,amount:m*f}
 assert.equal(lot18.assess(r,k).status,'within');t.amount+=.001;assert.equal(lot18.assess(r,k).status,'above');t.amount=m*f;t.method=false;assert.equal(lot18.assess(r,k).status,'pending');t.method=true
 }
 assert(!lot18.summary(r).startsWith('HOLD'))
 for(const o of [{inspection:'present'},{colour:'other'},{variant:'unresolved'},...(variant==='bhatti'?[{mark:'absent'},{variantRef:''}]:[])])assert(lot18.summary({...r,...o}).startsWith('HOLD'))
}
const kat18=x=>calc('Edible catechu',{...sample,...x})
for(const so of [9.99,10,1000,1000.1]){
 const flags=kat18({katSO:so}).issues.join(' ')
 assert.equal(flags.includes('Declare sulphite'),so>=10)
 assert.equal(flags.includes('1000 mg/kg'),so>1000)
}
assert.equal(kat18({katData:false}).energy,null)
for(const sugar of [.5,.51])assert.equal(kat18({katFree:true,sugar}).issues.join(' ').includes('Sugar-free requires'),sugar>.5)
for(const fibre of [5.99,6])assert.equal(kat18({katHigh:true,fibre}).issues.join(' ').includes('Fibre claim threshold'),fibre<6)
console.log('Catechu variants, marking, units, identity, sulphites and claims passed')
const bounds19={chiMoist:11.5,chiTotal:1,chiMineral:.25,chiAnimal:.1,chiOther:.5,chiDamage:3,chiMass:1.6,chiAcid:2,chiUric:100}
const chia19=x=>calc('Whole chia',{...sample,...bounds19,chiRaw:true,chiSafe:true,...x})
assert(!chia19({}).issues.length)
for(const [k,v] of Object.entries(bounds19)){
 assert(chia19({[k]:v+.001}).issues.some(t=>t.includes('outside standard')))
 assert(chia19({[k]:null}).missing.length)
}
assert(chia19({chiMass:1.199}).issues.length);assert(!chia19({chiMass:1.2}).issues.length)
assert(chia19({chiTotal:.34}).issues.length);assert(!chia19({chiTotal:.35}).issues.length)
assert(chia19({}).panel.includes('Exemption'));assert.equal(chia19({chiAdd:true}).panel,'Panel')
assert.equal(chia19({claim:true,chiData:false}).energy,null)
for(const h of [false,true])for(const [flag,key,min,issue] of [['chiAlaClaim','chiAla',.3,'ALA claim'],['chiFibreClaim','fibre',3,'Fibre claim'],['chiProteinClaim','protein',10,'Protein claim'],['chiMinClaim','chiMinMg',15,'Mineral claim']]){
 for(const diff of [0,-.001]){
 const r=chia19({[flag]:true,chiHigh:h,[key]:min*(h?2:1)+diff,chiProteinRda:100,chiMinRda:100,kcal:400})
 assert.equal(r.panel,'Panel');assert.equal(r.issues.some(t=>t.includes(issue)),diff<0)
 }}
assert(!chia19({chiAlaClaim:true,chiAla:.15,kcal:50}).issues.some(t=>t.includes('ALA claim')))
console.log('Chia limits, impurities, exemption and claim checks passed')
const dx20=x=>calc('Soluble dextrin',{...sample,dxDP:12,dxOrigin:'maize',dxProcess:true,dxSafety:true,...x}).issues.join(' ')
for(const v of [11.99,12,25,25.01])assert.equal(dx20({dxDP:v}).includes('Average DP'),v<12||v>25)
assert(dx20({dxOrigin:'wheat'}).includes('allergen'))
assert(dx20({dxFood:true}).includes('GMP'))
for(const [f,s,g] of [[5,true,false],[6,true,true],[7,false,true]]){
const r=dx20({dxFood:true,dxHigh:true,fibre:f,kcal:500})
assert(r.includes('range '+(s?'met':'unmet'))&&r.includes('minimum '+(g?'met':'unmet'))&&r.includes('HOLD â€¢ High fibre'))}
for(const [ash,p,fail] of [[1,2.5,false],[1,2.51,true],[1.01,5,false],[1.01,5.01,true]])assert.equal(dx20({dxMatrix:true,dxAsh:ash,dxPb:p}).includes('Lead exceeds'),fail)
console.log('Dextrin checks passed')


const syrup21=x=>calc('Dried glucose syrup',{...sample,p21Id:true,p21Safe:true,p21Profile:true,p21S:93,p21R:20,p21A:1,p21SO:0,...x}).issues.join(' ')
assert(!syrup21({}).includes('HOLD'))
for(const x of [{p21S:92.99},{p21R:19.99},{p21A:1.001},{p21SO:150.01,p21Candy:true,p21All:true,p21Box:true},{p21No:true}])assert(syrup21(x).includes('HOLD'))
for(const p21SO of [9.99,10,40,40.01,150]){assert.equal(syrup21({p21SO}).includes('Declare sulphite'),p21SO>=10);assert.equal(syrup21({p21SO}).includes('Confectionery-only'),p21SO>40)}
assert(syrup21({p21Recipe:true,p21M:10,p21Y:100,p21O:2}).includes('3.500 g'))
console.log('Dried syrup boundaries passed')



const vending22=x=>calc('Vending water',{...sample,p22Public:true,p22Clear:true,p22Rest:true,p22POS:true,p22Outlet:true,p22EC:true,p22TC:true,p22PH:6.5,p22NTU:1,p22TDS:500,p22As:.01,p22Pb:.01,...x})
assert(!vending22({p22PH:8.5}).issues.length)
assert(vending22({}).panel.includes('Exemption'))
assert.equal(vending22({claim:true}).panel,'Panel')
for(const x of [{p22PH:6.49},{p22PH:8.51},{p22TDS:501},{p22NTU:1.01},{p22As:.011},{p22Pb:.011},{p22Other:true},{p22Add:true},{p22Outlet:false},{p22EC:false},{p22TC:false},{p22POS:false}])assert(vending22(x).issues.some(t=>t.includes('HOLD')))
console.log('Vending scope and acceptable limits passed')



const mix23=x=>calc('Cocoa sugar mixes',{...sample,p23Id:true,p23Label:true,p23Safe:true,p23Use:true,p23M:7,p23C:25,p23B:20,...x}).issues.join(' ')
for(const [p23C,grade] of [[19.99,'Sweetened Cocoa-flavoured Mix'],[20,'Sweetened Cocoa Mix'],[25,'Sweetened Cocoa']])for(const [p23B,suffix] of [[9.99,', Highly Fat-reduced'],[10,', Fat-reduced'],[20,'']]){
 const v=mix23({p23C,p23B});assert(v.includes('designation â€¢ '+grade+suffix));assert.equal(v.includes('overlaps'),p23C>=25);assert(!v.includes('HOLD'))
}
for(const x of [{p23C:31.99,p23Chocolate:true,p23Dry:true},{p23M:7.01},{p23K:350.1,p23Asp:0},{p23K:0,p23Asp:3001},{p23No:true},{p23Free:true,sugar:.51},{p23Low:true,sugar:5.01},{p23Reduced:true,p23Compare:true,p23Base:20,sugar:14.01}])assert(mix23(x).includes('HOLD'))
assert(!mix23({p23C:32,p23Chocolate:true,p23Dry:true,p23K:350,p23Asp:3000,p23Reduced:true,p23Compare:true,p23Base:20,sugar:14}).includes('HOLD'))
assert(!mix23({p23Free:true,sugar:.5,added:0}).includes('HOLD'))
console.log('Cocoa mix grades, sweeteners and claims passed')



const lac24=x=>calc('Edible lactose',{...sample,p24Id:true,p24Disc:true,p24Mark:true,p24Micro:true,p24Safe:true,p24A:.3,p24PH:4.5,p24M:6,p24L:99,p24Basis:true,sugar:93.06,carb:94,...x}).issues.join(' ')
assert(!lac24({p24PH:7}).includes('HOLD'))
assert(lac24({p24Dose:10}).includes('9.306 g'))
for(const x of [{p24M:6.01},{p24L:98.99},{p24L:101},{p24A:.301},{p24PH:4.49},{p24PH:7.01},{p24Disc:false},{p24Micro:false},{p24Add:true},{p24Free:true},{sugar:93},{sugar:99}])assert(lac24(x).includes('HOLD'))
console.log('Lactose basis and boundaries passed')



const child25=x=>calc('Child supplement',{...sample,kcal:400,protein:7.5,added:10,p25Age:36,p25M:8,p25Ash:7.5,p25Score:90,p25Recipe:true,p25Panel:true,p25Safety:true,p25Ratio:true,p25Nutrients:true,...x})
const held25=x=>child25(x).issues.some(t=>t.includes('HOLD'))
assert(!Object.keys(child25({}).rda).length)
assert(!held25({p25DClaim:true,p25DHA:.2,p25ARA:.2}))
assert(!held25({kcal:368,protein:6.9,added:9.2,fat:7.5,p25Age:25}))
for(const x of [{p25Age:24},{p25Age:37},{p25M:8.01},{p25Ash:7.51},{p25Block:true},{p25Score:89.99},{fat:7.49},{added:10.01},{protein:7.51},{kcal:367.9,protein:6,added:5},{p25DHA:.51,p25ARA:.51},{p25DClaim:true,p25DHA:.19,p25ARA:.2}])assert(held25(x))
;[[120, 400], [3, 10], [12, 40], [150, 500], [180, 600], [2.5, 8], [270, 900], [14.5, 48], [0.6, 2], [0.15, 0.5], [32, null], [4.5, 15], [2.5, 8], [1.5, 5], [90, 300], [270, 900], [240, 800], [180, 600], [135, 450], [15, 50], [2.5, 9], [27, 90], [102, 340], [1.5, 5], [0.3, 1.2], [5, 17], [0, 0.4], [0, 60], [9, null]].forEach(([lo,hi],i)=>{const k='p25V'+(27+i);assert(!held25({[k]:lo}));assert(held25({[k]:lo-.001}));if(hi!=null){assert(!held25({[k]:hi}));assert(held25({[k]:hi+.001}))}})
console.log('Child supplement boundaries and 29 nutrient ranges passed')



const fruit26=x=>calc('Frozen fruits',{...sample,added:0,p26Id:true,p26Stable:true,p26T:-18,p26SO:0,p26Safe:true,p26Label:true,p26Recipe:true,...x})
const held26=x=>fruit26(x).issues.some(t=>t.includes('HOLD'))
const apple26={p26Direct:true,p26Apple:true,p26SO:500,p26Declared:true},plain26={p26Single:true,p26Proof:true}
assert.equal(fruit26({p26Single:true}).panel,'Panel')
assert(fruit26(plain26).panel.startsWith('Exemption'))
for(const opt of ['claim','voluntary','p26Low','p26Free','p26No'])assert.equal(fruit26({...plain26,[opt]:true}).panel,'Panel')
for(const x of [{},apple26,{p26T:-21},{p26Carry:true,p26SO:9.99},{p26Carry:true,p26SO:10,p26Declared:true},{p26Free:true,sugar:.5},{p26Low:true,sugar:5},{p26No:true,p26Natural:true,p26Basis:true},{p26Milk:true,p26MilkLabel:true}])assert(!held26(x),JSON.stringify(x))
for(const x of [{p26T:-17.99},{p26T:NaN},{p26T:-274},{p26Stable:false},{p26Safe:false},{p26Recipe:false},{p26Label:false},{p26SO:NaN},{p26SO:-1},{p26SO:1},{p26Carry:true,p26SO:10},{...apple26,p26Apple:false},{...apple26,p26SO:500.01},{...apple26,p26Declared:false},{p26Low:true,sugar:5.01},{p26Free:true,sugar:.51},{p26No:true,p26Basis:true},{p26No:true,p26Natural:true},{p26No:true,p26Natural:true,p26Basis:true,added:.01},{p26Sweet:true},{...plain26,p26Milk:true,p26MilkLabel:true},{p26Milk:true},{unit:'ml'}])assert(held26(x),JSON.stringify(x))
const mix26=new Function(html.slice(html.indexOf('function dryMixNutrition('),html.indexOf('function attachCocoaRecipe('))+';return dryMixNutrition')()
const yield26=(v,y='100',u='Protein (g)')=>mix26([{name:'test',weight:'100',source:'synthetic',value:String(v)}],y,'25',u)
assert.equal(yield26(100).perServing,25)
assert.equal(yield26(100.01,'110'),null)
assert.equal(yield26(80,'79'),null)
assert.equal(yield26(100000,'100','Sodium (mg)').per100,100000)
assert.equal(yield26(100001,'100','Sodium (mg)'),null)
assert.equal(yield26(405,'100','Energy (kcal)').per100,405)
console.log('Frozen fruit temperature, sulphite, allergen, exemption and claim boundaries passed')



const ing27=x=>calc('Scheduled ingredients',{...sample,p27Identity:true,p27Proof:true,p27Safety:true,p27Label:true,p27Adult:true,p27Count:1,p27Pct:100,...x})
const h27=x=>ing27(x).issues.some(t=>t.includes('HOLD'))
const c27={p27Caf:true,p27Weight:100,p27Mass:150,p27Count:2,p27Peak:200},p27={p27Pep:true,p27Mass:300,p27Pct:5,p27Days:30},b27={p27Pre:true,p27Mass:40000}
assert.equal(ing27(p27).dailyMg,15)
assert.deepEqual(ing27(c27).rda,{})
for(const x of [p27,c27,b27,{...b27,p27Form:true,p27Approved:true},{p27Powder:true,p27Mass:3000},{p27Powder:true,p27Mass:6000},{p27Extract:true,p27Mass:500},{p27Extract:true,p27Mass:1000}])assert(!h27(x))
for(const x of [{...p27,p27Days:31},{...p27,p27Pct:5.01},{...b27,p27Form:true},{...b27,p27Mass:40001},{...c27,p27Weight:99},{...c27,p27Mass:151,p27Weight:110},{...c27,p27Peak:200.01},{...c27,p27Risk:true},{...c27,p27Adult:false},{...c27,p27Pct:101},{...c27,p27Peak:null},{...p27,p27Caf:true},{...p27,p27Safety:false},{...p27,claim:true},{p27Extract:true,p27Mass:1001},{p27Powder:true,p27Mass:2999},{p27Powder:true,p27Mass:3000,p27Leaf:true},{p27Other:true}])assert(h27(x))
console.log('27 â€¢ schedule, dose, duration, route and warning checks passed')



const mis28=x=>calc('Misri',{...sample,kcal:396,carb:99,sugar:99,added:99,protein:0,fat:0,sat:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,p28Sugar:true,p28Clear:true,p28Safe:true,p28Label:true,p28Suc:98,p28Ash:.4,p28Ext:.1,p28SO:70,p28Sul:true,p28SA:1,p28Pb:2.5,...x})
const h28=x=>mis28(x).issues.some(t=>t.includes('HOLD'))
assert.equal(mis28({}).energy,396)
for(const x of [{},{p28SA:1.01,p28Pb:5},{p28SO:9.99,p28Sul:false},{p28GI:true,p28Test:true,p28Index:54.99},{p28Palm:true,p28Sugar:false,added:0,p28No:true,p28Basis:true}])assert(!h28(x))
for(const x of [{p28SA:1,p28Pb:2.501},{p28SA:1.01,p28Pb:5.01},{p28SA:null},{p28Ash:.401},{p28Ext:.101},{sugar:90,added:90},{p28Suc:97.99},{p28Suc:100.01},{p28SO:70.01},{p28SO:10,p28Sul:false},{p28Clear:false},{p28Safe:false},{p28GI:true,p28Test:true,p28Index:55},{p28GI:true,p28Index:54},{p28No:true},{p28Low:true},{p28Free:true},{added:0},{unit:'ml'}])assert(h28(x),JSON.stringify(x))
const lot28={misLot:'test',misNutRef:'synthetic',misServing:'10',misPackMass:'50',misNsugar:'99',misNcarb:'99'}
assert(c.PMSVMisri.nutRows(lot28).some(z=>z[4]==='9.9'))
for(const x of [{misServing:'51'},{misNcarb:'101'},{misNadded:'100'}])assert(c.PMSVMisri.nutRows({...lot28,...x}).slice(1).every(z=>!z[4]&&!z[6]&&!z[10]))
console.log('28 â€¢ composition, lead, SOâ‚‚, claim and export checks passed')



const pm29=x=>calc('Functional premix',{...sample,p29Trade:true,p29Balanced:true,p29Quality:true,p29Label:true,p29N:2,p29Rate:10,p29Pot:2,p29Size:100,p29Times:2,p29Extra:0,...x})
const h29=x=>pm29(x).issues.some(t=>t.includes('HOLD'))
const a29={p29Ast:true},n29={p29Nut:true,p29Pot:100,p29RDA:1000,p29Declared:100,p29Measured:90},pre29={p29Pre:true,p29Pot:1000,p29Rate:200}
assert.equal(pm29(a29).dailyMg,4)
assert.equal(pm29(n29).targetPercent,20)
assert.deepEqual(pm29(n29).rda,{})
for(const x of [a29,{...a29,p29Times:1},{...a29,p29Extra:8},pre29,n29,{...n29,p29Content:true,p29Pot:75,p29Declared:75,p29Measured:75},{...n29,p29High:true,p29Pot:150,p29Declared:150,p29Measured:150},{...n29,p29Pot:500,p29Declared:500,p29Measured:500}])assert(!h29(x),JSON.stringify(x))
for(const x of [{...a29,p29N:1},{...a29,p29N:2.1},{...a29,p29Extra:8.01},{...a29,p29Extra:null},{...a29,p29Pot:.99},{...a29,p29Rate:1001},{...a29,p29Trade:false},{...a29,p29Quality:false},{...pre29,p29Extra:.01},{...n29,p29High:true},{...n29,p29Content:true,p29Pot:74.99},{...n29,p29Extra:800.01},{...n29,p29Measured:89.99},{...n29,p29RDA:0},{...n29,p29Declared:501,p29Measured:501}])assert(h29(x),JSON.stringify(x))
const d29=c.PMSVPremix
for(const [unit,cap] of [['g',100],['mg',100000],['Âµg',100000000]]){
const f=v=>d29.nutrient({mixLot:'test',mixNutrient:'marker',mixNutValue:String(v),mixNutUnit:unit,mixNutServing:'10',mixNutRef:'synthetic'})
assert(f(cap+1).startsWith('Review'));assert(!f(cap).startsWith('Review'))
}
const long29='0.12345678901234567890123456789012345'
assert.equal(d29.subtotals({rows:[{c:{active:'test'},activeUnit:'mg',activePer:long29,activeDay:long29}]})[0].day,long29)
console.log('29 â€¢ premix exposure, claim thresholds, shelf life and exact totals passed')
const fixture29={mixFamily:'synthetic',mixUse:'adult',mixUseRef:'test',mixLot:'test',mixFormula:'1',mixRecipe:JSON.stringify(['a','b'].map(name=>({name,active:'marker',assay:'2',assayUnit:'mg/g',assaySource:'test',share:'50',shareUnit:'% w/w'}))),mixTimes:'2',mixDoseMode:'dilution',mixRate:'10',mixRateUnit:'g/kg',mixServe:'100',mixServeUnit:'g',mixTarget:'marker',mixMetric:'marker',mixAggregateBasis:'yes',mixOther:'8',mixOtherUnit:'mg',mixOtherRef:'test'}
assert(d29.aggregate(fixture29).startsWith('12 mg/day'))
assert(d29.aggregate({...fixture29,mixOther:''}).startsWith('Pending'))
assert(d29.aggregate({...fixture29,mixRate:'1001'}).startsWith('Pending'))
const fine29={...fixture29,mixTimes:'1.12345678901234567890',mixServe:'100.1234567890123456789'}
assert(d29.exposure(fine29).rows[0].activeDay.length>32)
assert(d29.aggregate(fine29).includes('mg/day'))



const egg30=x=>calc('Pickled eggs',{...sample,p30V:true,p30Process:true,p30Basis:true,p30Label:true,p30Add:true,p30Safe:true,p30Claim:true,p30Acid:.8,p30PH:3.2,p30Salt:3,p30P:1000,...x})
const h30=x=>egg30(x).issues.some(t=>t.includes('HOLD')),oil30={p30V:false,p30O:true,p30Acid:.6,p30PH:3.6}
for(const x of [{},oil30,{p30Low:true,sodium:120},{p30Very:true,sodium:40},{p30Free:true,sodium:5},{p30Source:true,p30R:100},{p30High:true,p30R:50},{p30FreeS:true,sugar:.5,added:0}])assert(!h30(x),JSON.stringify(x))
for(const x of [{p30V:false},{p30O:true},{p30PH:3.201},{p30Acid:.799},{...oil30,p30Acid:.599},{...oil30,p30PH:3.601},{p30Salt:3.001},{p30Salt:null},{p30P:1000.01},{p30P:NaN},{p30Label:false},{p30Basis:false},{p30Safe:false},{p30Free:true,sodium:5.01},{p30Very:true,sodium:40.01},{p30Low:true,sodium:120.01},{p30High:true,p30R:51},{p30LowS:true,sugar:5.01},{p30FreeS:true,sugar:.501},{claim:true,p30Claim:false}])assert(h30(x),JSON.stringify(x))
assert(egg30({animal:false,chol:null}).missing.includes('chol'))
const e30=c.PMSVPickledEggs,v30={egLot:'synthetic',egProcessRef:'test',egProcessBasis:'yes',egVariant:'vinegar',egEggWeight:'100',egLiquidVolume:'125',egWaterVolume:'10',egVinegarVolume:'10'}
assert(e30.proportions(v30).includes('meets 1:1.25'))
assert(e30.proportions({...v30,egLiquidVolume:'125.01'}).includes('differs'))
console.log('30 â€¢ vinegar, oil, composition, solution, claims and allergen evidence passed')



const pol31=x=>calc('Polyols',{...sample,p31Food:true,p31Identity:true,p31Safe:true,p31Label:true,p31Proof:true,p31Sorb:0,p31Dex:0,p31Claim:true,...x})
const h31=x=>pol31(x).issues.some(t=>t.includes('HOLD')),tt31={p31Table:true,p31Food:false,p31Warn:true,p31B:2000,p31S:0,p31P:1000}
assert(pol31(tt31).panel.startsWith('Exemption'))
assert.equal(pol31({...tt31,claim:true}).panel,'Panel')
assert.equal(pol31({polyols:0,erythritol:7}).energy,251)
assert.equal(pol31({unit:'ml',density:1.2,polyols:7,erythritol:5}).polyolPct,10)
for(const x of [tt31,{...tt31,p31Liquid:true,unit:'ml',density:1,p31S:1000},{...tt31,p31Sorb:.1,p31Special:true},{p31Ni:true,p31Nickel:1},{p31Sorb:9.99,polyols:9.99,erythritol:0},{p31Warn:true,p31Sorb:10,p31Special:true,polyols:10},{p31Free:true,sugar:.5,added:0},{p31Low:true,unit:'ml',density:1,sugar:2.5,added:0}])assert(!h31(x),JSON.stringify(x))
for(const x of [{...tt31,p31Warn:false},{...tt31,p31Sorb:.1},{...tt31,p31B:2000.01},{...tt31,p31S:.01},{...tt31,unit:'ml',density:1,p31S:.01},{...tt31,p31Liquid:true,unit:'ml',density:1,p31S:1000.01},{...tt31,p31P:1000.01},{...tt31,p31Starch:true},{p31Ni:true,p31Nickel:1.001},{p31Dex:10},{p31Sorb:10},{polyols:5},{p31Powder:true},{p31Trade:true},{unit:'ml',density:1.2,polyols:7},{unit:'ml',density:0},{p31Low:true,unit:'ml',density:1,sugar:2.51},{p31Free:true,sugar:.51},{p31Sorb:null}])assert(h31(x),JSON.stringify(x))
const polytool=c.PMSVPolyolUse
assert(polytool.energy({polEnergyRef:'test',polEry:'80',polRest:'20'}).includes('40 kcal'))
assert(polytool.energy({polEnergyRef:'test',polEry:'81',polRest:'20'}).startsWith('Pending'))
assert(polytool.calculate({polAmount:'1',polAmountUnit:'kg',polYield:'10',polYieldUnit:'kg',polBatchRef:'test',polAssay:'50',polAssayBasis:'dry',polAssayRef:'test',polSolids:'80'}).status.includes('40000'))
console.log('31 â€¢ polyol warnings, dry assay, density, energy, additives and claims passed')



const kh32=x=>calc('Sajji Khar',{...sample,p32Custom:true,p32Food:true,p32Proof:true,p32Trade:true,p32Safe:true,p32Label:true,p32Element:true,p32M:15,p32Ash:.25,p32Acid:.2,p32U:100,p32Na:400,p32Q:1,p32Ret:100,p32Y:1000,p32Other:40,...x})
const h32=x=>kh32(x).issues.some(t=>t.includes('HOLD')),add32={p32Add:true,p32Food:false}
assert(kh32(add32).panel.startsWith('Exemption'))
assert.equal(kh32({...add32,claim:true}).panel,'Panel')
assert.equal(kh32({p32Na:433.8,p32Other:0}).allNa,43.38)
for(const x of [{},add32,{p32Low:true,p32Other:80,sodium:120},{p32Very:true,p32Other:0,sodium:40},{p32Free:true,p32Na:50,p32Other:0,sodium:5},{p32Less:true,p32Ref:160,sodium:120,p32Other:80}])assert(!h32(x),JSON.stringify(x))
for(const x of [{p32Salt:true},{p32Trade:false},{p32Proof:false},{p32M:15.01},{p32Ash:.251},{p32Acid:.201},{p32U:100.1},{p32Element:false},{p32Ret:100.01},{p32Other:null},{p32Na:1001},{p32Y:0},{p32Free:true,sodium:5.01,p32Na:50.1,p32Other:0},{p32Less:true,p32Ref:159.99,sodium:120,p32Other:80},{p32No:true,p32Basis:true},{p32No:true,p32Added:true},{sodium:81}])assert(h32(x),JSON.stringify(x))
const sk32=c.PMSVSajji,raw32={skLot:'test',skNaValue:'50',skNaUnit:'% w/w',skNaBasis:'dry',skSolids:'80',skNaAmount:'1',skNaMassUnit:'g',skYield:'1',skYieldUnit:'kg',skRetain:'100',skBatch:'test',skNaRef:'test',skOther:'0',skOtherRef:'test',skPortion:'25'}
assert(sk32.sodium(raw32).includes('40 mg sodium/100 g'))
assert(sk32.sodium({...raw32,skPortion:'1001'}).includes('Pending'))
assert(sk32.destination({skForm:'customary',skLot:'test',skSupplier:'test',skSpec:'test',skProcess:'test',skGrade:'yes',skOrigin:'import',skCountryRef:'test',skCountry:'pk'}).startsWith('Prohibited'))
assert(sk32.maximum('ND','2.5','mg/kg').startsWith('Pending'))
assert(sk32.maximum('>2.5','2.5','mg/kg').startsWith('Exceeds'))
console.log('32 â€¢ raw identity, trade restriction, finished papad and sodium tests passed')



const ss33=x=>calc('Salt substitutes',{...sample,p33Id:true,p33MgMix:true,p33ChMix:true,p33Label:true,p33Safe:true,p33Add:true,p33Proof:true,p33K:6000,p33Ca:1000,p33Am:3000,p33Mg:2000,p33Ch:3000,p33P:4000,p33Si:400,p33CS:600,p33D:16000,p33F:20,p33Ph:4400,sodium:120,...x})
const h33=x=>ss33(x).issues.some(t=>t.includes('HOLD'))
assert(ss33({}).panel.startsWith('Exemption'))
for(const k of ['claim','voluntary','p33Free','p33KHigh'])assert.equal(ss33({[k]:true}).panel,'Panel')
for(const x of [{},{p33Free:true,sodium:5},{p33Very:true,sodium:40},{p33Reduced:true,p33Ref:160},{p33KHigh:true,p33K:765,p33Mg:0,p33R:3000},{p33KHigh:true,p33K:900,p33Mg:0,p33R:3000},{p33KSource:true,p33K:450,p33Mg:0,p33R:3000}])assert(!h33(x))
for(const x of [{sodium:120.01},{p33Mg:2000.01},{p33Am:3001},{p33Ch:3001},{p33P:4001},{p33CS:601},{p33F:20.01},{p33D:16001},{p33Ph:4401},{p33K:0,p33Ca:0,p33Am:0},{p33Ca:null},{p33Label:false},{p33MgMix:false},{p33ChMix:false},{p33Add:false},{p33Free:true,sodium:5.01},{p33Very:true,sodium:40.01},{p33Reduced:true,p33Ref:159.99},{p33KHigh:true,p33K:764.99,p33Mg:0,p33R:3000},{p33K:99999}])assert(h33(x),JSON.stringify(x))
const ssLot={ssLot:'synthetic',ssMatrix:'sub',ssReport:'test',ssBasis:'yes',ssVNa:'1200',ssUNa:'mg/kg'}
assert(c.PMSVSaltSub.result(ssLot,'Na').includes('120'))
assert(c.PMSVSaltSub.result({...ssLot,ssVNa:'1201'},'Na').startsWith('Exceeds'))
assert(c.PMSVSaltSub.result({...ssLot,ssVNa:''},'Na').startsWith('Pending'))
console.log('33 â€¢ cations, claim override, additive and unit boundaries passed')



const fruit34=x=>calc('Seedless tamarind',{...sample,p34Id:true,p34Label:true,p34Safe:true,p34Dried:true,p34Add:true,p34M:20,p34Seed:0.5,p34E:5,p34Ash:6,p34Acid:1,p34Crude:9,p34Bz:1000,p34So:1000,p34Sul:100,p34S:true,...x})
const h34=x=>fruit34(x).issues.some(t=>t.includes('HOLD'))
assert(!h34({}));assert.equal(fruit34({}).energy,255)
for(const x of [{p34M:20.01},{p34Seed:0.501},{p34E:5.01},{p34Ash:6.01},{p34Acid:1.001},{p34Ash:0.9},{p34Crude:9.01},{p34M:null},{p34So:1001},{p34Bz:1001},{p34Sul:100.1},{p34Sul:10,p34S:false},{p34Minimal:true},{p34Dried:false},{p34Add:false},{p34Safe:false},{organic:null},{p34No:true,p34Recipe:true},{p34Free:true,sugar:0.501,added:0},{p34Low:true,sugar:5.01}])assert(h34(x),JSON.stringify(x))
const wet34={p34Wet:true,p34Ash:4.8,p34Acid:0.8,p34Crude:7.2}
assert(!h34(wet34));for(const x of [{p34Ash:4.801},{p34Acid:0.801},{p34Crude:7.201}])assert(h34({...wet34,...x}))
assert(!h34({p34Sul:9.99,p34S:false,p34No:true,p34Recipe:true,added:0,p34Free:true,sugar:0.5}))
const plain34={p34Dried:false,p34Minimal:true,p34Proof:true,p34Bz:0,p34So:0,p34Sul:0,kcal:null}
assert(!fruit34(plain34).missing.length);assert(fruit34({...plain34,claim:true}).missing.length)
const tam34=c.PMSVTamarind,s34={taArticle:'seedless',taLot:'test',taNutForm:'plain',taNutEvidence:'test',taNutClaim:'noadded',taNutClaimRef:'test',taNutRecipe:'clear',taNutadded:'1'}
assert(tam34.claim(s34).startsWith('Not eligible'));assert(tam34.claim({...s34,taNutadded:''}).startsWith('Pending'));assert(tam34.claim({...s34,taNutadded:'0'}).startsWith('Absence'))
assert(tam34.nutrient(tam34.nutrients.find(t=>t[0]==='sugar'),{...s34,taNutsugar:'5',taNutcarb:'4'}).startsWith('Reconcile'))
console.log('34 â€¢ dry basis, fruit routes, preservative and claim tests passed')



const leaf35=x=>calc('Silver leaf',{...sample,p35Id:true,p35Animal:true,p35Label:true,p35Use:true,p35Safe:true,p35Finished:true,p35Ag:999,p35Mass:28,p35Area:100,p35Pb:2.5,p35Cd:1.5,p35Cu:30,p35As:1.1,p35Sn:250,p35Hg:1,p35Me:0.25,...x})
const h35=x=>leaf35(x).issues.some(t=>t.includes('HOLD'))
assert(!h35({}));assert.equal(leaf35({}).energy,255)
const bare35={p35Finished:false,protein:0.05,carb:0.05,fat:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:0.4,sugar:0,added:0,sat:0,trans:0,mufa:0,pufa:0,omega3:0,omega6:0,sodium:0,animal:false,chol:0}
assert(!h35(bare35));assert(h35({...bare35,carb:0.051}))
for(const x of [{p35Mass:28.001},{p35Area:0},{p35Mass:0},{p35Ag:998.999},{p35Ag:1000.01},{p35Ag:1000},{p35Animal:false},{p35Id:false},{p35Pb:2.51},{p35Cd:1.51},{p35Cu:30.1},{p35As:1.11},{p35Sn:251},{p35Hg:1.01},{p35Me:0.251},{p35Hg:0.2},{p35Safe:false},{p35Vegan:true},{p35Use:false},{p35AgClaim:true},{p35Add:true}])assert(h35(x),JSON.stringify(x))
const sale35={p35Add:true,p35Finished:false,p35Spirit:true,p35Abv:15.01,p35Gmp:true,kcal:null,protein:null,carb:null,fat:null,fibre:null}
assert(!h35(sale35));assert(!leaf35(sale35).missing.length)
assert(leaf35({...sale35,claim:true}).missing.includes('kcal'));assert(leaf35({...sale35,p35Add:false}).missing.includes('kcal'))
for(const x of [{p35Abv:15},{p35Abv:101},{p35Gmp:false},{p35Abv:null}])assert(h35({...sale35,...x}))
assert(!Object.keys(leaf35({p35Spirit:true,p35Abv:40,p35Gmp:true}).rda).length)
const silver35=c.PMSVSilverLeaf,z35={svFood:'test',svLeafMass:'28',svLeafMassU:'mg',svYield:'0.1',svYieldU:'kg',svDoseRef:'test',svServe:'101',svNutName:'protein',svNutVal:'3',svNutUnit:'g',svNutRef:'test'}
assert(silver35.dose(z35).includes('Pending'));assert(silver35.nutrition(z35).startsWith('Pending'))
assert(silver35.dose({...z35,svServe:'100'}).includes('28 mg foil'))
const lot35={svLot:'test',svForm:'leaf',svSample:'test',svMetalForm:'leaf',svMetalRef:'test',svMetalBasis:'yes',svMetalUpb:'mg/kg',svMetalpb:'<0'}
assert(silver35.contamination(silver35.metals[0],lot35).startsWith('Pending'))
assert(silver35.contamination(silver35.metals[0],{...lot35,svMetalpb:'<2.5'}).startsWith('At or below'))
assert(silver35.animal({...lot35,svStageforming:'animal'}).startsWith('Nonconforming'))
assert(silver35.use({svFood:'test',svCategory:'test',svUseRoute:'unknown',svUseOK:'yes',svFunction:'test',svUseRef:'test',svUseConditions:'test'}).startsWith('Pending'))
console.log('35 â€¢ foil, residual metals, claims, destination, serving and pack boundaries passed')



const tr36=x=>calc('Trehalose',{...sample,p36Id:true,p36Safe:true,p36Label:true,p36Gmp:true,p36Loss:1.5,p36Ash:0.05,p36Bread:true,p36Use:10,p36Box:true,p36Sugar:5,...x})
const h36=x=>tr36(x).issues.some(t=>t.startsWith('HOLD'))
assert(!h36({}));assert(!h36({p36Low:true,sugar:5}));assert(!h36({p36Free:true,sugar:.5,added:.5,p36Sugar:.5}))
for(const x of [{p36Loss:1.501},{p36Ash:.0501},{p36Use:10.001},{p36Box:false},{p36Infant:true},{p36Health:true},{p36No:true},{p36Gmp:false},{p36Sugar:5.001},{p36Sugar:null},{p36Safe:false},{p36Low:true,unit:'ml',sugar:2.51,added:2,p36Sugar:2}])assert(h36(x),JSON.stringify(x))
const st36={trLot:'a',trSample:'b',trForm:'ingredient',trNutRef:'a',trNutLot:'yes',trAssay:'90',trSugarBasis:'as',trAdded:'added',trFood:'test',trBatchRef:'a',trRetained:'10',trRetainedU:'g',trYield:'100',trYieldU:'g',trBatchBasis:'retained',trServing:'100'}
const ft36=x=>c.PMSVTrehalose.formulation({...st36,...x})
assert(ft36({}).includes('9 g total sugars'));for(const x of [{trAssay:'0'},{trServing:'101'},{trBatchBasis:''},{trSugarBasis:'dry'}])assert(ft36(x).includes('Pending'))
assert(ft36({trSugarBasis:'hydrate',trForm:'dihydrate',trAssay:'100'}).includes('9.04'))
console.log('36 Trehalose identity, grade, host restrictions and formulation passed')



const wc37=x=>calc('Water chestnut flour',{...sample,p37Id:true,p37Label:true,p37Add:true,p37Safe:true,p37M:12,p37Ash:.5,p37Ac:.18,p37Pr:9,p37U:100,p37Review:true,p37SO:200,p37Sul:true,p37P:2500,p37Af:15,p37B:10,p37Gluten:true,p37Test:true,p37G:19.99,...x})
const h37=x=>wc37(x).issues.some(t=>t.startsWith('HOLD'))
assert(!h37({}));assert(!h37({p37Wet:true,p37Pr:7.92,p37Ac:.1584}));assert(!h37({p37SO:9.99,p37Sul:false}))
for(const x of [{p37M:12.01},{p37Ash:.501},{p37Ac:.181},{p37Wet:true,p37Ac:.15841},{p37U:null},{p37Review:false},{p37P:2501},{p37SO:201},{p37SO:10,p37Sul:false},{p37Af:15.1},{p37B:10.01},{p37Af:9},{p37G:20},{p37Test:false}])assert(h37(x),JSON.stringify(x))
assert(wc37({p37Pr:8.99}).issues.some(t=>t.includes('Below English')));assert(wc37({p37Pr:9.01}).issues.some(t=>t.includes('Above Hindi')))
const module37=c.PMSVWaterChestnut,z37={wcArticle:'flour',wcSpecies:'Trapa bispinosa',wcLot:'t',wcSample:'s',wcNutEvidence:'t',wcClaimRef:'t',wcClaim:'sourceProtein',wcNutprotein:'4',wcRDA:'50',wcNutenergy:'160'}
assert(module37.claim(z37).startsWith('Meets'));assert(module37.claim({...z37,wcNutenergy:'161'}).startsWith('Below'))
assert(module37.claim({...z37,wcClaim:'gluten',wcGluten:'<0',wcGlutenUnit:'mg/kg',wcGlutenMethod:'t',wcContact:'yes'}).startsWith('Pending'))
assert(module37.nutrient(module37.nutrients.find(a=>a[0]==='sugar'),{...z37,wcNutsugar:'5',wcNutcarb:'4'}).startsWith('Reconcile'))
console.log('37 Water chestnut flour composition, interpretation, contaminants, additives and claims passed')



const lj38=x=>calc('Lajadi Kashaya',{...sample,unit:'ml',density:1,p38Id:true,p38Age:25,p38Ready:true,p38Label:true,p38Add:true,p38Safe:true,p38Rice:.25,p38Fruit:.25,p38Wood:.25,p38Root:.25,p38Water:16,p38End:2,p38QS:55,p38Ret:50,p38Yield:1000,p38Sn:150,p38Can:true,p38Sf:10,p38Af:20,p38B:10,p38Mel:2.5,...x})
const h38=x=>lj38(x).issues.some(t=>t.startsWith('HOLD'))
assert(!h38({}));assert(!h38({p38Can:false,p38Sn:250}));assert(!h38({p38Rice:1,p38Fruit:1,p38Wood:1,p38Root:1,p38Water:64,p38End:8}));assert.equal(lj38({}).rda.added,2.5)
for(const x of [{p38Age:24},{p38Ready:false},{unit:'g'},{p38Label:false},{p38Add:false},{p38Safe:false},{p38Root:0.2},{p38Water:15},{p38End:1.99},{p38QS:49},{p38Ret:50.01},{p38Yield:999},{p38Yield:null},{p38Can:false,p38Sn:251},{p38Sn:150.01},{p38Mace:true,p38Sf:10.01},{p38Af:20.01},{p38B:10.01},{p38Af:9},{p38Mel:2.51},{p38Disease:true,p38ClaimOK:true},{p38Risk:true,p38ClaimOK:true}])assert(h38(x),JSON.stringify(x))
assert(!h38({p38Risk:true,p38ClaimOK:true,p38Approval:true}))
if(!c.PMSVLajadiBotanicals)vm.runInContext(code.find(s=>s.includes('root.PMSVLajadiBotanicals=api')),c)
assert(!c.PMSVLajadiBotanicals.reviewScope('hribera','named').batchRelease)
assert(c.PMSVTestingPlan.entries(rows[37][13],'2026-12-16').some(t=>JSON.stringify(t).includes('Saffrole')))
console.log('38 Lajadi recipe, measured yield, special declarations, claims, toxin and pack tests passed')



const calc39=x=>calc('Krishara',{...sample,p39Id:true,p39Ready:true,p39Safe:true,p39Add:true,p39Label:true,p39Milk:true,p39Age:25,p39Yield:1000,p39Pb:2.5,p39Cu:30,p39As:1.1,p39Sn:250,p39Cd:1.5,p39Hg:1,p39Me:0.25,p39Mel:2.5,p39Dal:1,p39Rice:.5,p39Water:3,p39Soak:30,p39Roast:4,p39Salt:2,p39Na:400,p39Ghee:100,p39Fat:99.5,p39Moist:.5,p39Af:20,p39B:10,p39SaltOK:true,p39Hing:true,p39Cook:true,...x})
const hold39=x=>calc39(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold39({}));assert(!hold39({p39Risk:true,p39Approved:true,p39Proof:true}))
for(const x of [{p39Id:false},{p39Ready:false},{p39Age:24},{p39Age:null},{p39Milk:false},{p39Vegan:true},{animal:false},{p39Disease:true,p39Proof:true},{p39Risk:true,p39Proof:true},{claim:true},{p39Label:false},{p39Add:false},{p39Safe:false},{p39Yield:null},{pack:1001},{unit:'ml'},{p39Pb:2.501},{p39Cu:30.01},{p39As:1.11},{p39Sn:251},{p39Cd:1.51},{p39Hg:1.01},{p39Me:.251},{p39Hg:.2},{p39Mel:2.51},{p39Dal:0},{p39Water:2.99},{p39Rice:.51},{p39Soak:29.99},{p39Roast:3.99},{p39Roast:5.01},{p39SaltOK:false},{p39Hing:false},{p39Cook:false},{sodium:79.99},{p39Ghee:101},{p39Fat:99.49},{p39Moist:.51},{p39Af:20.1},{p39B:10.01},{p39Af:9}])assert(hold39(x),JSON.stringify(x))
assert(calc39({animal:false,chol:null}).missing.includes('chol'))
assert(!calc39({fat:.5,chol:null}).missing.includes('chol'))
assert(!hold39({p39Roast:5,p39Dal:2,p39Rice:1,p39Water:6}));assert(!html.includes('Match 2.9.30(7); verify NaCl')||!JSON.stringify(c.PMSVTestingPlan.entries(rows[38][13],'2026-12-16')).includes('Match 2.9.30(7)'))
console.log('39 Krishara â€¢ formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



const calc40=x=>calc('Golaka Dugdha',{...sample,p40Id:true,p40Ready:true,p40Safe:true,p40Add:true,p40Label:true,p40Milk:true,p40Age:25,p40Yield:1000,p40Pb:2.5,p40Cu:30,p40As:1.1,p40Sn:250,p40Cd:1.5,p40Hg:1,p40Me:0.25,p40Mel:2.5,p40Raw:true,p40Dairy:true,p40Secondary:true,p40Pb:0.02,p40Drugs:true,p40Input:4000,p40Fat:3.2,p40SNF:8.3,p40Na:650,p40Urea:700,p40RawPb:.02,p40RawAs:.1,p40M1:.5,p40Chlor:.0003,p40Cef:.1,p40Fip:.02,p40Lac:10,p40Process:true,p40Firm:true,p40Plain:true,p40Repeats:7,p40RetFat:100,added:0,...x})
const hold40=x=>calc40(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold40({}));assert(!hold40({p40Risk:true,p40Approved:true,p40Proof:true}))
for(const x of [{p40Id:false},{p40Ready:false},{p40Age:24},{p40Age:null},{p40Milk:false},{p40Vegan:true},{animal:false},{p40Disease:true,p40Proof:true},{p40Risk:true,p40Proof:true},{claim:true},{p40Label:false},{p40Add:false},{p40Safe:false},{p40Yield:null},{pack:1001},{unit:'ml'},{p40Pb:2.501},{p40Cu:30.01},{p40As:1.11},{p40Sn:251},{p40Cd:1.51},{p40Hg:1.01},{p40Me:.251},{p40Hg:.2},{p40Mel:2.51},{p40Raw:false},{p40Fat:3.19},{p40SNF:8.29},{p40Na:651},{p40Urea:701},{p40M1:.501},{p40RawPb:.021},{p40RawAs:.101},{p40Pb:.0201},{p40Secondary:false},{p40Dry:true},{p40Secondary:false,p40Other:true},{p40Drugs:false},{p40Chlor:.00031},{p40Cef:.101},{p40Fip:.021},{p40Free:true,p40Proof:true},{p40Low:true,p40Proof:true},{p40Lac:null},{p40Lac:16},{p40Process:false},{p40Firm:false},{p40Plain:false},{p40Repeats:6},{p40Repeats:8},{p40RetFat:100.1},{p40RetFat:99.9},{p40Input:1000},{added:.01},{p40No:true,p40Proof:true}])assert(hold40(x),JSON.stringify(x))
assert(calc40({animal:false,chol:null}).missing.includes('chol'))
assert(!calc40({fat:.5,chol:null}).missing.includes('chol'))

assert(!hold40({p40No:true,p40Natural:true,p40Proof:true}))
assert(!hold40({p40Dry:true,p40Secondary:false,p40Pb:.08}));assert(hold40({p40Dry:true,p40Secondary:false,p40Pb:.08001}))
assert(!hold40({p40Other:true,p40Secondary:false,p40Cap:.02}));assert(hold40({p40Other:true,p40Secondary:false,p40Cap:.019}))
assert(hold40({p40Lac:15.01}));assert(!hold40({p40Lac:15}))

console.log('40 Golaka Dugdha â€¢ formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



const calc41=x=>calc('Ksheerasara',{...sample,p41Id:true,p41Ready:true,p41Safe:true,p41Add:true,p41Label:true,p41Milk:true,p41Age:25,p41Yield:1000,p41Pb:2.5,p41Cu:30,p41As:1.1,p41Sn:250,p41Cd:1.5,p41Hg:1,p41Me:0.25,p41Mel:2.5,p41Raw:true,p41Dairy:true,p41Secondary:true,p41Pb:0.02,p41Drugs:true,p41Input:4000,p41Fat:3.2,p41SNF:8.3,p41Na:650,p41Urea:700,p41RawPb:.02,p41RawAs:.1,p41M1:.5,p41Chlor:.0003,p41Cef:.1,p41Fip:.02,p41Lac:10,p41Process:true,p41Grade:true,p41Spice:true,p41Q:51,p41Ret:50,p41Pep:1,p41Card:1,p41SO:10,p41SOlabel:true,p41Af:20,p41B:10,p41PA:30,p41PB:15,p41PL:10,p41CA:30,p41CB:15,p41CL:10,...x})
const hold41=x=>calc41(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold41({}));assert(!hold41({p41Risk:true,p41Approved:true,p41Proof:true}))
for(const x of [{p41Id:false},{p41Ready:false},{p41Age:24},{p41Age:null},{p41Milk:false},{p41Vegan:true},{animal:false},{p41Disease:true,p41Proof:true},{p41Risk:true,p41Proof:true},{claim:true},{p41Label:false},{p41Add:false},{p41Safe:false},{p41Yield:null},{pack:1001},{unit:'ml'},{p41Pb:2.501},{p41Cu:30.01},{p41As:1.11},{p41Sn:251},{p41Cd:1.51},{p41Hg:1.01},{p41Me:.251},{p41Hg:.2},{p41Mel:2.51},{p41Raw:false},{p41Fat:3.19},{p41SNF:8.29},{p41Na:651},{p41Urea:701},{p41M1:.501},{p41RawPb:.021},{p41RawAs:.101},{p41Pb:.0201},{p41Secondary:false},{p41Dry:true},{p41Secondary:false,p41Other:true},{p41Drugs:false},{p41Chlor:.00031},{p41Cef:.101},{p41Fip:.021},{p41Free:true,p41Proof:true},{p41Low:true,p41Proof:true},{p41Lac:null},{p41Lac:16},{p41Grade:false},{p41Q:49},{p41Ret:49.99},{p41Ret:0},{p41Card:0},{p41Pep:null},{p41Spice:false},{p41SOlabel:false},{p41Af:20.1},{p41B:10.01},{p41PA:30.01},{p41PB:15.01},{p41PL:10.01},{p41CA:30.01},{p41CB:15.01},{p41CL:10.01},{p41CA:14},{p41No:true,p41Proof:true,p41Natural:true}])assert(hold41(x),JSON.stringify(x))
assert(calc41({animal:false,chol:null}).missing.includes('chol'))
assert(!calc41({fat:.5,chol:null}).missing.includes('chol'))

assert(!hold41({p41SO:9.99,p41SOlabel:false}))
const dry41={p41Dry:true,p41Secondary:false,p41Factor:3,p41Pb:.06}
assert(!hold41(dry41));assert(hold41({...dry41,p41Pb:.061}));assert(hold41({...dry41,p41Factor:null}))
assert(!h38({p38Sf:null}));assert(!h38({p38Sf:10.01}));assert(h38({p38Mace:true,p38Sf:10}))
assert(lj38({p38Mace:true,p38Sf:10.01}).issues.some(t=>t.includes('saffrole')))

console.log('41 Ksheerasara â€¢ formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



const calc42=x=>calc('Yava Ksheera',{...sample,p42Id:true,p42Ready:true,p42Safe:true,p42Add:true,p42Label:true,p42Milk:true,p42Age:25,p42Yield:1000,p42Pb:2.5,p42Cu:30,p42As:1.1,p42Sn:250,p42Cd:1.5,p42Hg:1,p42Me:0.25,p42Mel:2.5,p42Raw:true,p42Dairy:true,p42Secondary:true,p42Pb:0.02,p42Drugs:true,p42Input:4000,p42Fat:3.2,p42SNF:8.3,p42Na:650,p42Urea:700,p42RawPb:.02,p42RawAs:.1,p42M1:.5,p42Chlor:.0003,p42Cef:.1,p42Fip:.02,p42Lac:10,p42Path:true,p42SO:9.99,p42Retained:true,p42APN:2,p42APM:100000,p42YMN:2,p42YMM:1000,p42EBN:2,p42EBM:1000,density:1,p42Barley:true,p42Cook:true,p42Grade:true,p42Flour:50,p42Ghee:10,p42Water:.5,p42GF:99.5,p42GA:15,p42GB:10,p42OTA:5,p42DON:1000,p42GP:.2,p42D:.01,p42Af:20,p42B:10,...x})
const hold42=x=>calc42(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold42({}));assert(!hold42({p42Risk:true,p42Approved:true,p42Proof:true}))
for(const x of [{p42Id:false},{p42Ready:false},{p42Age:24},{p42Age:null},{p42Milk:false},{p42Vegan:true},{animal:false},{p42Disease:true,p42Proof:true},{p42Risk:true,p42Proof:true},{claim:true},{p42Label:false},{p42Add:false},{p42Safe:false},{p42Yield:null},{pack:1001},{unit:'ml',density:null},{p42Pb:2.501},{p42Cu:30.01},{p42As:1.11},{p42Sn:251},{p42Cd:1.51},{p42Hg:1.01},{p42Me:.251},{p42Hg:.2},{p42Mel:2.51},{p42Raw:false},{p42Fat:3.19},{p42SNF:8.29},{p42Na:651},{p42Urea:701},{p42M1:.501},{p42RawPb:.021},{p42RawAs:.101},{p42Pb:.0201},{p42Secondary:false},{p42Dry:true},{p42Secondary:false,p42Other:true},{p42Drugs:false},{p42Chlor:.00031},{p42Cef:.101},{p42Fip:.021},{p42Free:true,p42Proof:true},{p42Low:true,p42Proof:true},{p42Lac:null},{p42Lac:16},{p42Path:false},{p42SO:10},{p42Retained:false},{p42APN:3},{p42APN:0},{p42APM:100001},{p42APM:10000},{p42YMN:3},{p42YMN:0},{p42YMM:1001},{p42YMM:100},{p42EBN:3},{p42EBN:0},{p42EBM:1001},{p42EBM:100},{density:null},{p42Can:true},{unit:'ml',density:1.1,pack:910},{unit:'ml',density:.4},{p42Barley:false},{p42Cook:false},{p42Grade:false},{p42Flour:0},{p42Ghee:null},{p42GF:99.4},{p42Water:.51},{p42GA:15.01},{p42GB:10.01},{p42OTA:5.01},{p42DON:1001},{p42GP:.201},{p42D:.011},{p42Af:20.01},{p42B:10.01},{p42GA:9},{p42Af:9}])assert(hold42(x),JSON.stringify(x))
assert(calc42({animal:false,chol:null}).missing.includes('chol'))
assert(!calc42({fat:.5,chol:null}).missing.includes('chol'))

assert(!hold42({p42APN:0,p42APM:10000,p42YMN:0,p42YMM:100,p42EBN:0,p42EBM:100,p42SO:10,p42SOlabel:true}))
assert(hold42({p42EBN:1.5}))
const d42={p42Dry:true,p42Secondary:false,p42Factor:3,p42Pb:.06}
assert(!hold42(d42));assert(hold42({...d42,p42Pb:.061}));assert(hold42({...d42,p42Factor:null}))

const sweet42={p42Proof:true,p42Low:true,sugar:2.5,p42Lac:.4,added:0}
assert(!hold42({...sweet42,unit:'ml',density:1.1,p42Can:true,p42Sn:150}))
assert(hold42({...sweet42,unit:'ml',p42Can:true,p42Sn:150.01}))
assert(hold42({...sweet42,density:1.01}))
assert(!hold42({...sweet42,p42Free:true,sugar:.5}))
assert(hold42({...sweet42,p42Free:true,sugar:.501}))
assert(hold42({...sweet42,p42No:true}))
assert(!hold42({...sweet42,p42No:true,p42Natural:true}))

console.log('42 Yava Ksheera â€¢ formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



const calc43=x=>calc('Dugdha Kupika',{...sample,p43Id:true,p43Ready:true,p43Safe:true,p43Add:true,p43Label:true,p43Milk:true,p43Age:25,p43Yield:1000,p43Pb:2.5,p43Cu:30,p43As:1.1,p43Sn:250,p43Cd:1.5,p43Hg:1,p43Me:0.25,p43Mel:2.5,p43Raw:true,p43Dairy:true,p43Secondary:true,p43Pb:0.02,p43Drugs:true,p43Input:4000,p43Fat:3.2,p43SNF:8.3,p43Na:650,p43Urea:700,p43RawPb:.02,p43RawAs:.1,p43M1:.5,p43Chlor:.0003,p43Cef:.1,p43Fip:.02,p43Lac:10,p43Path:true,p43SO:9.99,p43Retained:true,p43APN:2,p43APM:100000,p43YMN:2,p43YMM:1000,p43EBN:2,p43EBM:1000,p43Warning:true,p43Karpura:true,p43Fry:true,p43Cheese:true,p43Rice:true,p43Pol:true,p43DM:65,p43DF:50,p43FM:70,p43FF:20,p43Grain:80,p43Ghee:40,p43GF:99.5,p43Syrup:100,p43Sugar:50,p43GA:15,p43GB:10,p43GP:.2,p43GC:.4,p43Af:20,p43B:10,...x})
const hold43=x=>calc43(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold43({}));assert(!hold43({p43Risk:true,p43Approved:true,p43Proof:true}))
for(const x of [{p43Id:false},{p43Ready:false},{p43Age:24},{p43Age:null},{p43Milk:false},{p43Vegan:true},{animal:false},{p43Disease:true,p43Proof:true},{p43Risk:true,p43Proof:true},{claim:true},{p43Label:false},{p43Add:false},{p43Safe:false},{p43Yield:null},{pack:1001},{unit:'ml'},{p43Pb:2.501},{p43Cu:30.01},{p43As:1.11},{p43Sn:251},{p43Cd:1.51},{p43Hg:1.01},{p43Me:.251},{p43Hg:.2},{p43Mel:2.51},{p43Raw:false},{p43Fat:3.19},{p43SNF:8.29},{p43Na:651},{p43Urea:701},{p43M1:.501},{p43RawPb:.021},{p43RawAs:.101},{p43Pb:.0201},{p43Secondary:false},{p43Dry:true},{p43Secondary:false,p43Other:true},{p43Drugs:false},{p43Chlor:.00031},{p43Cef:.101},{p43Fip:.021},{p43Free:true,p43Proof:true},{p43Low:true,p43Proof:true},{p43Lac:null},{p43Lac:16},{p43Path:false},{p43SO:10},{p43Retained:false},{p43APN:3},{p43APN:0},{p43APM:100001},{p43APM:10000},{p43YMN:3},{p43YMN:0},{p43YMM:1001},{p43YMM:100},{p43EBN:3},{p43EBN:0},{p43EBM:1001},{p43EBM:100},{p43Warning:false},{p43Karpura:false},{p43Fry:false},{p43No:true,p43Natural:true,p43Proof:true},{p43Cheese:false},{p43DM:65.1},{p43FM:70.1},{p43FF:20.01},{p43DF:101},{p43Ghee:101},{p43GF:99.49},{p43Syrup:49},{p43Sugar:49.99},{p43Grain:0},{p43Rice:false},{p43GC:.401},{p43GC:null},{p43GP:.201},{p43GA:15.01},{p43GB:10.01},{p43Af:20.01},{p43B:10.01}])assert(hold43(x),JSON.stringify(x))
assert(calc43({animal:false,chol:null}).missing.includes('chol'))
assert(!calc43({fat:.5,chol:null}).missing.includes('chol'))

assert(!hold43({p43APN:0,p43APM:10000,p43YMN:0,p43YMM:100,p43EBN:0,p43EBM:100,p43SO:10,p43SOlabel:true}))
assert(hold43({p43EBN:1.5}))
const d43={p43Dry:true,p43Secondary:false,p43Factor:3,p43Pb:.06}
assert(!hold43(d43));assert(hold43({...d43,p43Pb:.061}));assert(hold43({...d43,p43Factor:null}))

assert(!hold43({p43FM:65,p43FF:20.01,p43DF:49.99,p43Pol:false,p43GC:null}))
assert(hold43({p43FM:65.01,p43FF:49.99}))

console.log('43 Dugdha Kupika â€¢ formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



const calc44=x=>calc('Sugandhit Ksheera',{...sample,p44Id:true,p44Ready:true,p44Safe:true,p44Add:true,p44Label:true,p44Milk:true,p44Age:25,p44Yield:1000,p44Pb:2.5,p44Cu:30,p44As:1.1,p44Sn:250,p44Cd:1.5,p44Hg:1,p44Me:0.25,p44Mel:2.5,p44Raw:true,p44Dairy:true,p44Secondary:true,p44Pb:0.02,p44Drugs:true,p44Input:4000,p44Fat:5,p44SNF:9,p44Na:650,p44Urea:700,p44RawPb:.02,p44RawAs:.1,p44M1:.5,p44Chlor:.0003,p44Fip:.02,p44Lac:10,p44Path:true,p44SO:9.99,p44Retained:true,p44APN:2,p44APM:100000,p44YMN:2,p44YMM:1000,p44EBN:2,p44EBM:1000,p44G:true,p44Warn:true,p44Flower:true,p44Inputs:true,p44Stage:true,p44Ginger:0,p44Date:0,p44Mango:120,p44Rice:130,p44Ghee:15,p44Honey:65,p44Ret:50,p44Authentic:true,p44Pro:180,p44Dia:3,p44Water:20,p44HMF:80,p44C4:7,p44HC:.3,p44HN:1,p44GA:15,p44GB:10,p44GP:.2,p44Af:20,p44B:10,...x})
const hold44=x=>calc44(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold44({}));assert(!hold44({p44Risk:true,p44Approved:true,p44Proof:true}))
for(const x of [{p44Id:false},{p44Ready:false},{p44Age:24},{p44Age:null},{p44Milk:false},{p44Vegan:true},{animal:false},{p44Disease:true,p44Proof:true},{p44Risk:true,p44Proof:true},{claim:true},{p44Label:false},{p44Add:false},{p44Safe:false},{p44Yield:null},{pack:1001},{unit:'ml'},{p44Pb:2.501},{p44Cu:30.01},{p44As:1.11},{p44Sn:251},{p44Cd:1.51},{p44Hg:1.01},{p44Me:.251},{p44Hg:.2},{p44Mel:2.51},{p44Raw:false},{p44Fat:4.99},{p44SNF:8.99},{p44Na:651},{p44Urea:701},{p44M1:.501},{p44RawPb:.021},{p44RawAs:.101},{p44Pb:.0201},{p44Secondary:false},{p44Dry:true},{p44Secondary:false,p44Other:true},{p44Drugs:false},{p44Chlor:.00031},{p44Fip:.021},{p44Free:true,p44Proof:true},{p44Low:true,p44Proof:true},{p44Lac:null},{p44Lac:16},{p44Path:false},{p44SO:10},{p44Retained:false},{p44APN:3},{p44APN:0},{p44APM:100001},{p44APM:10000},{p44YMN:3},{p44YMN:0},{p44YMM:1001},{p44YMM:100},{p44EBN:3},{p44EBN:0},{p44EBM:1001},{p44EBM:100},{p44Dried:true},{p44Warn:false},{p44Stage:false},{p44Flower:false},{p44Inputs:false},{p44Ginger:1},{p44Rice:0},{p44Honey:0},{p44Ret:49},{p44Authentic:false},{p44Pro:179},{p44Dia:2.99},{p44Water:20.1},{p44HMF:81},{p44C4:7.1},{p44HC:.301},{p44HN:1.01},{p44GA:15.01},{p44GB:10.01},{p44GP:.201},{p44Af:20.01},{p44B:10.01},{p44Liquid:true,density:null},{p44No:true,p44Proof:true,p44Natural:true}])assert(hold44(x),JSON.stringify(x))
assert(calc44({animal:false,chol:null}).missing.includes('chol'))
assert(!calc44({fat:.5,chol:null}).missing.includes('chol'))

assert(!hold44({p44APN:0,p44APM:10000,p44YMN:0,p44YMM:100,p44EBN:0,p44EBM:100,p44SO:10,p44SOlabel:true}))
assert(hold44({p44EBN:1.5}))
const d44={p44Dry:true,p44Secondary:false,p44Factor:3,p44Pb:.06}
assert(!hold44(d44));assert(hold44({...d44,p44Pb:.061}));assert(hold44({...d44,p44Factor:null}))

for(let v of [{p44G:false},{p44S:true},{p44S:true,p44G:false},{p44K:true},{p44L:true},{p44Retained:false},{pack:0},{serving:0},{p44Yield:0}]){let z=calc44(v);assert(!z.energy&&!z.servings&&!Object.keys(z.rda).length&&!Object.keys(z.portions).length&&hold44(v))}
const l44={p44G:false,p44L:true,p44Date:80,p44Mango:0,p44Rice:0,p44Ghee:0,p44Honey:0,p44Ret:0,added:0,p44Dried:true,p44DM:30,p44DA:.1,p44DD:5,p44DE:1,p44Af:null,p44B:null,p44HMF:null}
assert(!hold44(l44))
for(let z of [{p44DM:30.01},{p44DA:.101},{p44DD:5.1},{p44DE:1.01},{p44Trigger:true},{p44Honey:1}])assert(hold44({...l44,...z}))
const k44={...l44,p44L:false,p44K:true,p44Dried:false,p44Date:0,p44Ginger:2,p44Liquid:true,density:1.03}
assert(hold44(k44));assert(!hold44({...k44,p44GingerBasis:true}));assert(!hold44({...k44,p44Trigger:true,p44Af:20,p44B:10}))
assert(hold44({...k44,p44GingerBasis:true,p44Can:true,p44Sn:151}))
assert(html.includes('"sharkara":{"label":"Sharkara')&&/"sharkara":\{[^}]*"blocked":true/.test(html))

console.log('44 Sugandhit Ksheera â€¢ formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



const calc45=x=>calc('Kulmasha',{...sample,p45Id:true,p45Ready:true,p45Safe:true,p45Add:true,p45Label:true,p45Age:25,p45Yield:1000,p45Pb:2.5,p45Cu:30,p45As:1.1,p45Sn:250,p45Cd:1.5,p45Hg:1,p45Me:0.25,p45Mel:2.5,animal:false,p45Veg:true,p45Path:true,p45SO:9.99,p45Retained:true,p45APN:2,p45APM:100000,p45YMN:2,p45YMM:1000,p45EBN:2,p45EBM:1000,p45Bar:true,p45Lots:true,p45Declare:true,p45Oil:true,p45Cold:true,p45AIT:.2,p45OP:.1,p45OS:.1,p45Q:.1,p45GP:.2,p45GC:.1,p45GA:15,p45GB:10,p45OA:15,p45OB:10,p45Af:20,p45B:10,p45OTA:5,p45DON:1000,p45Na:700,p45Fat:50,trans:.2,...x})
const hold45=x=>calc45(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold45({}));assert(!hold45({p45Risk:true,p45Approved:true,p45Proof:true}))
for(const x of [{p45Id:false},{p45Ready:false},{p45Age:24},{p45Age:null},{p45Disease:true,p45Proof:true},{p45Risk:true,p45Proof:true},{claim:true},{p45Label:false},{p45Add:false},{p45Safe:false},{p45Yield:null},{pack:1001},{unit:'ml'},{p45Pb:2.501},{p45Cu:30.01},{p45As:1.11},{p45Sn:251},{p45Cd:1.51},{p45Hg:1.01},{p45Me:.251},{p45Hg:.2},{p45Mel:2.51},{p45Path:false},{p45SO:10},{p45Retained:false},{p45APN:3},{p45APN:0},{p45APM:100001},{p45APM:10000},{p45YMN:3},{p45YMN:0},{p45YMM:1001},{p45YMM:100},{p45EBN:3},{p45EBN:0},{p45EBM:1001},{p45EBM:100},{p45Veg:false},{animal:true},{p45Vegan:true,p45Proof:true},{p45Free:true,p45Proof:true},{p45Low:true,p45Proof:true},{p45SaltClaim:true,sodium:120.01,p45Proof:true},{p45Bar:false},{p45Green:true},{p45Declare:false},{p45GF:true,p45Proof:true,p45Gl:1},{p45Oil:false},{p45AIT:.199},{p45OP:.101},{p45OS:.101},{p45Q:.101},{p45GP:.201},{p45GC:.101},{p45GA:15.1},{p45GB:10.1},{p45OA:15.1},{p45OB:10.1},{p45Af:20.1},{p45B:10.1},{p45OTA:5.1},{p45DON:1001},{trans:.201},{p45Na:801},{p45Fat:101}])assert(hold45(x),JSON.stringify(x))

assert(!calc45({chol:null}).missing.includes('chol'))
assert(calc45({animal:true,chol:null}).missing.includes('chol'))
assert(!hold45({p45APN:0,p45APM:10000,p45YMN:0,p45YMM:100,p45EBN:0,p45EBM:100,p45SO:10,p45SOlabel:true}))
assert(!hold45({p45SaltClaim:true,sodium:120,p45Proof:true}))

for(let base of [{p45Green:true},{p45Black:true}]){
 const z={...base,p45Bar:false,p45Declare:false,p45GF:true,p45Proof:true,p45Gl:19.99,p45DON:null,p45OTA:null}
 assert(!hold45(z));for(let e of [{p45Gl:20},{p45Gl:null},{p45GP:.201},{p45GC:.101}])assert(hold45({...z,...e}))
}

console.log('45 Kulmasha â€¢ variant, nutrition, labelling and safety tests passed')



const ace46=x=>calc('Ace-K',{...sample,p46Pure:true,p46Id:true,p46Metal:true,p46Mark:true,p46Chemical:true,p46Assay:99,p46HM:10,p46F:3,p46Loss:1,p46Pb:10,...x})
const block46=x=>ace46(x).issues.some(t=>t.startsWith('HOLD'))
assert(!block46({}));assert(!block46({p46Assay:101}));assert(!ace46({}).energy);assert.equal(ace46({claim:true}).energy,255)
for(let x of [{p46Assay:98.99},{p46Assay:101.01},{p46Assay:null},{p46Loss:1.01},{p46F:3.01},{p46HM:10.1},{p46Pb:10.1},{p46Id:false},{p46Metal:false},{p46Pure:false},{p46Table:true},{p46Mark:false},{claim:true},{p46Sugar:true,p46Proof:true}])assert(block46(x))
const f46={p46Pure:false,p46Food:true,p46Cat:'71',p46Dose:600,p46Eq:0,p46Size:true,p46Area:101,p46Height:3,p46Formula:true,p46Warn:true,p46Scope:true,p46Exposure:true,p46ADI:15,p46Special:true,p46Served:true}
assert.equal(ace46(f46).energy,255)
for(let [cat,m] of Object.entries({"17": 350, "18": 2000, "19": 1000, "20": 1000, "21": 350, "22": 350, "23": 1000, "24": 350, "25": 1000, "26": 800, "27": 200, "28": 350, "29": 1000, "30": 500, "31": 500, "32": 350, "33": 350, "34": 350, "35": 350, "36": 500, "37": 200, "38": 1000, "39": 350, "40": 1000, "41": 350, "42": 350, "43": 1000, "44": 500, "45": 3500, "46": 3500, "47": 1000, "48": 5000, "49": 500, "50": 1200, "51": 350, "52": 1000, "53": 1000, "54": 1000, "55": 1000, "56": 200, "57": 200, "58": 200, "59": 350, "60": 1000, "61": null, "62": 2000, "63": 350, "64": 110, "65": 1000, "66": 350, "67": 350, "68": 350, "69": 350, "70": 350, "71": 600, "72": 1500, "73": 600, "74": 350, "75": 350})){
 const z={...f46,p46Cat:cat,p46Food:cat!=='61',p46Table:cat==='61',p46Dose:m??20}
 assert(!block46(z),cat);if(m!==null)assert(block46({...z,p46Dose:m+.01}),cat)
}
for(let z of [{p46Cat:''},{p46Cat:76,p46Dose:1},{p46Cat:31,p46Dose:1,p46Murr:true},{p46Cat:46,p46Dose:2001,p46Mint:true},{p46Carbon:true,p46Dose:301},{p46Cat:72,p46Served:false},{p46Cat:53,p46Special:false},{p46Salt:true,p46Eq:1,p46Both:true},{p46Salt:true,p46Eq:1,p46Dose:599},{p46ADI:15.01},{p46Warn:false},{p46Scope:false},{p46Area:30,p46Height:.99},{p46Area:30.1,p46Height:1},{p46Area:100.1,p46Height:1.5}])assert(block46({...f46,...z}),JSON.stringify(z))
assert(!block46({...f46,p46Area:100,p46Height:1.5,p46Carbon:true,p46Dose:299,p46Salt:true,p46Eq:1,p46Both:true}))
assert(!block46({...f46,p46Area:30,p46Height:1,p46Cat:46,p46Mint:true,p46Dose:2000}))
console.log('46 Ace-K â€¢ pure, tabletop, all use rows, holds, warnings, ADI and claims passed')



const ah47=x=>calc('Ammonium bicarbonate',{...sample,p47Pure:true,p47Identity:true,p47Report:true,p47Label:true,p47Assay:98,p47Cl:.2,p47SO:.1,p47NV:.1,p47Iron:.004,p47As:.6,p47Pb:2,p47Cu:5,...x})
const h47=x=>ah47(x).issues.some(t=>t.startsWith('HOLD'))
assert(!h47({}));assert(!ah47({}).energy);assert.equal(ah47({claim:true}).energy,255)
for(let x of [{p47Assay:97.99},{p47Assay:100.01},{p47Cl:.201},{p47SO:.101},{p47NV:.101},{p47Iron:.00401},{p47As:.601},{p47Pb:2.01},{p47Cu:5.01},{p47Cu:null},{p47Report:false},{p47Label:false},{p47Identity:false},{p47Food:true},{p47Pure:false},{p47GMP:true},{p47Free:true,p47Proof:true,sodium:5.01},{claim:true}])assert(h47(x),JSON.stringify(x))
assert(!h47({p47Free:true,p47Proof:true,sodium:5}))
const f47={p47Pure:false,p47Food:true,p47Cat:'outside',p47GMP:true,p47Scope:true,p47Use:true,p47Raise:true,p47Dose:1,p47Process:true,p47NPN:true,p47Matrix:true,p47Yield:1000}
assert(!h47(f47));assert.equal(ah47(f47).energy,255)
const ann47=["1.1.1", "1.1.1.1", "1.1.1.2", "1.2", "1.2.1", "1.2.1.1", "1.2.1.2", "1.2.2", "1.4.1", "1.4.2", "1.6.3", "1.6.6", "1.8.2", "2.1", "2.1.1", "2.1.2", "2.1.3", "2.2.1", "4.1.1", "4.1.1.1", "4.1.1.2", "4.1.1.3", "4.2.1", "4.2.1.1", "4.2.1.2", "4.2.1.3", "4.2.2.1", "4.2.2.7", "6.1", "6.2", "6.2.1", "6.2.2", "6.4.1", "6.4.2", "8.1", "8.1.1", "8.1.2", "9.1", "9.1.1", "9.1.2", "9.2", "9.2.1", "9.2.2", "9.2.3", "9.2.4", "9.2.4.1", "9.2.4.2", "9.2.4.3", "9.2.5", "10.1", "10.2.1", "10.2.2", "11.1", "11.1.1", "11.1.2", "11.1.3", "11.1.3.1", "11.1.3.2", "11.1.4", "11.1.5", "11.1.6", "11.1.6.1", "11.1.6.2", "11.1.6.3", "11.2", "11.3", "11.4", "11.5", "12.1", "12.1.1", "12.1.2", "12.2.1", "14.1.1", "14.1.1.1", "14.1.1.2", "14.1.2", "14.1.2.1", "14.1.2.2", "14.1.2.3", "14.1.2.4", "14.1.3", "14.1.3.1", "14.1.3.2", "14.1.3.3", "14.1.3.4", "14.1.5", "14.2.3", "14.2.3.1", "14.2.3.2", "14.2.3.3"]
assert.equal(new Set(ann47).size,90)
for(let x of ann47)assert(h47({...f47,p47Cat:x}),x)
for(let z of [{p47Cat:''},{p47Cat:'unknown'},{p47Scope:false},{p47Use:false},{p47Dose:0},{p47Raise:false},{p47Process:false},{p47NPN:false},{p47Matrix:false},{p47Yield:99},{p47GMP:false,p47Standard:true},{p47Aid:true}])assert(h47({...f47,...z}))
const aid47={...f47,p47GMP:false,p47Cat:'6.2',p47Aid:true,p47Flour:true,p47Current:true}
assert(!h47(aid47));for(let x of [{p47Cat:'11.5'},{p47Flour:false},{p47Current:false},{p47Acid:true}])assert(h47({...aid47,...x}))
const child47={...f47,p47GMP:false,p47Child:true,p47Prepared:true,p47Min:25,p47Max:36}
assert(!h47(child47));for(let x of [{p47Min:24},{p47Max:37},{p47Max:23},{p47Prepared:false},{p47Acid:true}])assert(h47({...child47,...x}))
console.log('47 INS 503(ii) â€¢ composition, 90 Annex exclusions, specific use, nitrogen and claim tests passed')



const add48=x=>calc('Fumaric acid',{...sample,p48Pure:true,p48Identity:true,p48Label:true,p48Matrix:true,p48Pur:99.5,p48Moist:.5,p48Ash:.1,p48Maleic:.1,p48As:3,p48Pb:2,...x})
const hold48=x=>add48(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold48({}));assert(!add48({}).energy);assert.equal(add48({claim:true}).energy,255)
for(let x of [{p48Pure:false},{p48Food:true},{p48Identity:false},{p48Label:false},{p48Matrix:false},{claim:true},{p48Free:true,p48Proof:true,sodium:5.01},{p48SF:true,p48Proof:true,sugar:.501},{p48Pur:99.49},{p48Pur:null},{p48Pur:101},{p48Moist:.51},{p48Ash:.101},{p48Maleic:.101},{p48As:3.01},{p48Pb:2.01}])assert(hold48(x),JSON.stringify(x))
assert(!hold48({p48Free:true,p48SF:true,p48Proof:true,sodium:5,sugar:.5,added:0}))
const f48={p48Pure:false,p48Food:true,p48Cat:'outside',p48Use:true,p48Scope:true,p48Dose:100,p48Final:true,p48Yield:1000}

Object.assign(f48,{p48Ret:.01,p48Other:1.99})
assert(!hold48(f48));assert.equal(add48(f48).energy,255)
assert.equal(add48({...f48,organic:1.99}).energy,254.97)
for(let x of [{p48Ret:null},{p48Other:2},{p48Yield:99},{p48Cat:''},{p48Cat:'6.4.1',p48Dose:700.01},{p48Cat:'carbon'},{p48Carry:true},{p48Specific:true}])assert(hold48({...f48,...x}))
const allowed48=['6.4.1','6.4.2','9.2.2','9.2.4','9.2.5','12.1.2','14.1.5']
for(let cat of ["1.1.1", "1.1.1.1", "1.1.1.2", "1.2", "1.2.1", "1.2.1.1", "1.2.1.2", "1.2.2", "1.4.1", "1.4.2", "1.6.3", "1.6.6", "1.8.2", "2.1", "2.1.1", "2.1.2", "2.1.3", "2.2.1", "4.1.1", "4.1.1.1", "4.1.1.2", "4.1.1.3", "4.2.1", "4.2.1.1", "4.2.1.2", "4.2.1.3", "4.2.2.1", "4.2.2.7", "6.1", "6.2", "6.2.1", "6.2.2", "6.4.1", "6.4.2", "8.1", "8.1.1", "8.1.2", "9.1", "9.1.1", "9.1.2", "9.2", "9.2.1", "9.2.2", "9.2.3", "9.2.4", "9.2.4.1", "9.2.4.2", "9.2.4.3", "9.2.5", "10.1", "10.2.1", "10.2.2", "11.1", "11.1.1", "11.1.2", "11.1.3", "11.1.3.1", "11.1.3.2", "11.1.4", "11.1.5", "11.1.6", "11.1.6.1", "11.1.6.2", "11.1.6.3", "11.2", "11.3", "11.4", "11.5", "12.1", "12.1.1", "12.1.2", "12.2.1", "14.1.1", "14.1.1.1", "14.1.1.2", "14.1.2", "14.1.2.1", "14.1.2.2", "14.1.2.3", "14.1.2.4", "14.1.3", "14.1.3.1", "14.1.3.2", "14.1.3.3", "14.1.3.4", "14.1.5", "14.2.3", "14.2.3.1", "14.2.3.2", "14.2.3.3"]){
 const z={...f48,p48Cat:cat,p48Dose:700,p48Pasta:true,p48Coat:true,p48Salt:true,p48Drink:true}
 assert.equal(hold48(z),!allowed48.includes(cat),cat)
}
for(let cat of ['6.4.2','9.2.2','12.1.2','14.1.5'])assert(hold48({...f48,p48Cat:cat}))
assert(!hold48({...f48,p48Cat:'carbon',p48Carbon:true}))

console.log('48 Fumaric acid â€¢ composition, permissions, nutrition and claims passed')



const add49=x=>calc('Tartaric acid',{...sample,p49Pure:true,p49Identity:true,p49Label:true,p49Matrix:true,p49Plus:true,p49Ox:true,p49Clarified:true,p49Pur:99.5,p49Loss:.5,p49Ash:.1,p49As:3,p49Pb:2,...x})
const hold49=x=>add49(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold49({}));assert(!add49({}).energy);assert.equal(add49({claim:true}).energy,255)
for(let x of [{p49Pure:false},{p49Food:true},{p49Identity:false},{p49Label:false},{p49Matrix:false},{claim:true},{p49Free:true,p49Proof:true,sodium:5.01},{p49SF:true,p49Proof:true,sugar:.501},{p49Plus:false},{p49Clarified:false},{p49Ox:false},{p49Pur:99.49},{p49Loss:.501},{p49Ash:.101},{p49As:3.01},{p49Pb:2.01}])assert(hold49(x),JSON.stringify(x))
assert(!hold49({p49Free:true,p49SF:true,p49Proof:true,sodium:5,sugar:.5,added:0}))
const f49={p49Pure:false,p49Food:true,p49Cat:'outside',p49Use:true,p49Scope:true,p49Dose:100,p49Final:true,p49Yield:1000}

Object.assign(f49,{p49Cat:'18',p49Ret:.01,p49Other:1.99,p49ADI:30,p49Equiv:0,p49Basis:true,p49Article:true})
assert.equal(add49(f49).energy,255)
for(let x of [{p49ADI:30.01},{p49Equiv:null},{p49Ret:.02},{p49Basis:false},{p49Cat:'61'},{p49Carry:true},{p49Article:false}])assert(hold49({...f49,...x}))
const lim49={"18": 800, "19": 4000, "22": 4000, "23": 4000, "25": 4000, "32": 1500, "36": 5000, "39": 5000, "40": 2000, "41": 3000, "42": 5000, "43": 5000, "44": 2000, "45": 2000, "47": 3000, "48": 8000, "55": 1000, "59": 1000, "60": 1000, "20": 4000, "26": 800, "27": 800, "28": 800, "35": 5000, "46": 2000}
for(let j=18;j<=60;j++){
 const z={...f49,p49Cat:String(j),p49Dose:lim49[j]||100,p49Served:true,p49Grape:true,p49Disp:true,p49Shar:true,p49Must:true,p49Rise:54,p49Oil:true}
 assert(!hold49(z),String(j))
 if(lim49[j])assert(hold49({...z,p49Dose:z.p49Dose+.01}),String(j))
 if([22,25,27,28,29,56].includes(j))assert(hold49({...f49,p49Cat:String(j)}))
}
for(let x of [{p49Cat:'29',p49Must:true,p49Rise:54.01},{p49Cat:'23',p49Equiv:1},{p49Cat:'20',p49Equiv:3901},{p49Cat:'46',p49Equiv:1901}])assert(hold49({...f49,...x}))
assert(!hold49({...f49,p49Equiv:700}))

console.log('49 Tartaric acid â€¢ composition, permissions, nutrition and claims passed')



const add50=x=>calc('Trisodium citrate',{...sample,p50Pure:true,p50Identity:true,p50Label:true,p50Matrix:true,p50Dry:true,p50Pur:99,p50Water:1,p50Alk:true,p50As:3,p50Pb:2,...x})
const hold50=x=>add50(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold50({}));assert(!add50({}).energy);assert.equal(add50({claim:true}).energy,255)
for(let x of [{p50Pure:false},{p50Food:true},{p50Identity:false},{p50Label:false},{p50Matrix:false},{claim:true},{p50Free:true,p50Proof:true,sodium:5.01},{p50SF:true,p50Proof:true,sugar:.501},{p50Di:true},{p50Dry:false},{p50Pur:98.99},{p50Water:1.001},{p50Alk:false},{p50As:3.01},{p50Pb:2.01},{p50Free:true,p50Proof:true,sodium:0}])assert(hold50(x),JSON.stringify(x))
assert(!hold50({p50SF:true,p50Proof:true,sodium:26726,sugar:.5,added:0}))
const f50={p50Pure:false,p50Food:true,p50Cat:'outside',p50Use:true,p50Scope:true,p50Dose:100,p50Final:true,p50Yield:1000}

assert(!hold50({p50Dry:false,p50Di:true,p50Water:13}))
assert(hold50({p50Dry:false,p50Di:true,p50Water:13.001}))
const na50=3*22.98977/258.07*.99*.99*10
Object.assign(f50,{p50Narrow:true,p50Background:5-na50,p50Ret:100,sodium:5,p50Energy:true})
assert(!hold50({...f50,p50Free:true,p50Proof:true}))
assert(hold50({...f50,p50Free:true,p50Proof:true,sodium:5.01,p50Background:5.01-na50}))
assert(!hold50({...f50,p50Dry:false,p50Di:true,p50Water:13,sodium:5-na50+na50*.87/.99}))
assert(!hold50({...f50,unit:'ml',density:1.2,sodium:5+.2*na50}))
assert(Math.abs(add50({...f50,p50Pur:100,p50Water:0,p50Ret:10000,p50Background:0}).citrateSodium-267.250397)<1e-6)
for(let x of [{unit:'ml',density:null},{p50Carry:true},{p50Energy:false},{p50Ret:null},{p50Background:-1},{p50Narrow:false},{sodium:4.99},{p50Cat:'infant'},{p50Cat:'aid'}])assert(hold50({...f50,...x}))
for(let cat of ["1.1.1", "1.1.1.1", "1.1.1.2", "1.2", "1.2.1", "1.2.1.1", "1.2.1.2", "1.2.2", "1.4.1", "1.4.2", "1.6.3", "1.6.6", "1.8.2", "2.1", "2.1.1", "2.1.2", "2.1.3", "2.2.1", "4.1.1", "4.1.1.1", "4.1.1.2", "4.1.1.3", "4.2.1", "4.2.1.1", "4.2.1.2", "4.2.1.3", "4.2.2.1", "4.2.2.7", "6.1", "6.2", "6.2.1", "6.2.2", "6.4.1", "6.4.2", "8.1", "8.1.1", "8.1.2", "9.1", "9.1.1", "9.1.2", "9.2", "9.2.1", "9.2.2", "9.2.3", "9.2.4", "9.2.4.1", "9.2.4.2", "9.2.4.3", "9.2.5", "10.1", "10.2.1", "10.2.2", "11.1", "11.1.1", "11.1.2", "11.1.3", "11.1.3.1", "11.1.3.2", "11.1.4", "11.1.5", "11.1.6", "11.1.6.1", "11.1.6.2", "11.1.6.3", "11.2", "11.3", "11.4", "11.5", "12.1", "12.1.1", "12.1.2", "12.2.1", "14.1.1", "14.1.1.1", "14.1.1.2", "14.1.2", "14.1.2.1", "14.1.2.2", "14.1.2.3", "14.1.2.4", "14.1.3", "14.1.3.1", "14.1.3.2", "14.1.3.3", "14.1.3.4", "14.1.5", "14.2.3", "14.2.3.1", "14.2.3.2", "14.2.3.3"]){
 const z={...f50,p50Cat:cat,p50Flour:true,p50Minced:true,p50Egg:true,p50Syrup:true,p50Salt:true,p50RTD:true}
 assert.equal(hold50(z),!['1.2.2','1.4.2','1.8.2','2.1.3','6.2.1','6.2.2','9.2.1','9.2.2','9.2.3','9.2.4','10.2.1','10.2.2','11.4','12.1.2','14.1.5'].includes(cat),cat)
}
for(let cat of ['6.2.1','6.2.2','9.2.1','9.2.2','10.2.1','11.4','12.1.2','14.1.5'])assert(hold50({...f50,p50Cat:cat}))
const milk50={...f50,p50Cat:'1.3.1',p50SaltBasis:true,p50Citrate:1400,p50Dose:2000,p50OtherMass:0,p50OtherSalt:0}
assert(hold50({...milk50,p50OtherMass:1000.01,p50OtherSalt:500}));assert(!hold50(milk50));assert(hold50({...milk50,p50Dose:2000.01}))
assert(!hold50({...milk50,p50OtherMass:1000,p50OtherSalt:1000}));assert(hold50({...milk50,p50OtherMass:1000,p50OtherSalt:1600.01}))

console.log('50 Trisodium citrate â€¢ composition, permissions, nutrition and claims passed')



const spice51=o=>calc('Ajowan',{...sample,animal:false,added:0,p51Id:true,p51Lab:true,p51Label:true,p51Methods:true,p51Pb:10,p51As:5,p51Cu:30,p51Sn:250,p51Cd:1.5,p51Hg:1,p51Me:.25,p51Af:30,p51B1:15,p51Mel:2.5,p51Legal:true,p51Fallback:true,p51Max:.1,p51Res:.1,p51Water:11,p51EM:2,p51Damage:2,p51Inorg:.04,p51Oil:1.5,p51Dry:true,...Object.fromEntries(['APC','YM','SA','EB','Sal','BC','SRC'].map(t=>['p51'+t,'0,0,0,0,0'])),...o})
const hold51=o=>spice51(o).issues.some(t=>t.startsWith('HOLD'))
assert(!hold51({}));assert(!spice51({}).energy);assert.equal(spice51({claim:true}).energy,255)
assert(!hold51({p51SugarFree:true,p51NaFree:true,p51Proof:true,sugar:.5,sodium:5}))
for(let v of [{p51Water:11.01},{p51EM:2.01},{p51Damage:2.01},{p51Inorg:.041},{p51EM:0},{p51Oil:1.49},{p51Dry:false},{p51Mix:true},{p51Lab:false},{p51Label:false},{claim:true},{p51Medic:true},{p51SugarFree:true,p51Proof:true,sugar:.51},{p51NaFree:true,p51Proof:true,sodium:5.01},{p51Res:.101},{p51Max:.2},{p51India:true},{p51Codex:true},{p51Sal:'0,0,0,1,0'},{p51Af:14},{p51Hg:.2},{p51Dose:1},{p51Irr:true}])assert(hold51(v),JSON.stringify(v))
for(let [k,m] of Object.entries({Pb:10,As:5,Cu:30,Sn:250,Cd:1.5,Hg:1,Me:.25,Af:30,B1:15,Mel:2.5}))assert(hold51({['p51'+k]:m+.001}))
for(let [k,m] of Object.entries({APC:1e6,YM:1e4,SA:100,EB:100,BC:1000,SRC:100})){
 const z=a=>({['p51'+k]:a.join(',')})
 assert(hold51(z([0,0,0,0])));assert(!hold51(z([m,m,m,10*m,10*m])))
 for(let o of [z([0,0,0,0,10*m+1]),z([m,m,m+1,m+1,m+1])]){
 const safety=['BC','SRC'].includes(k);assert.equal(hold51(o),safety);assert.equal(spice51(o).issues.some(t=>t.startsWith('PROCESS')),!safety)
 }
}
for(let [k,a,b] of [['Pest',.3,1],['Decon',6,14]])for(let d of [a-.01,a,b,b+.01])assert.equal(hold51({p51Irr:true,p51Rad:true,['p51'+k]:true,p51Dose:d}),d<a||d>b)
console.log('51 Ajowan â€¢ identity, hygiene, safety, residues, radiation and claims passed')
assert(!hold51({p51EM:0,p51Inorg:0}))


const rt52=o=>calc('RTD',{...sample,unit:'ml',p52Id:true,p52Water:true,p52Lab:true,p52Label:true,p52Scope:true,p52Use:true,p52ABV:5,p52Dec:5,p52Size:200,p52Warn:1.5,p52Date:true,p52Evap:25,p52Acid:1,p52Meth:25,p52Sug:20,p52Cu:1,p52Fe:5,p52Pb:.2,p52As:.25,p52Cd:.1,p52PH:2,p52Agar:100,p52HCN:5,p52Hyp:1,p52Mace:true,p52Saf:10,p52Apple:true,p52Pat:50,p52Composite:true,p52Af:20,p52B1:10,p52Sn:250,p52Hg:1,p52Me:.25,p52Mel:2.5,...o})
const h52=o=>rt52(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h52({}));assert.deepEqual(rt52({}).rda,{});assert(!rt52({}).energy)
for(let o of [{p52ABV:.5,p52Dec:.6},{p52ABV:15,p52Dec:14.9},{p52ABV:4.5,p52Size:90},{p52Bottle:true,p52Size:91,p52ABV:4.5},{p52ABV:5.301},{p52Size:201},{p52Date:false},{p52PH:1.99},{p52Carbon:true,p52CO:.99},{p52Can:true},{p52Af:9},{claim:true},{other:true},{showEnergy:true},{p52Add:true,p52A50:50,p52A51:51},{p52Add:true,p52A46:10},{p52Add:true,p52A27:1}])assert(h52(o),JSON.stringify(o))
for(let o of [{p52ABV:.501,p52Dec:.501},{p52ABV:14.999,p52Dec:14.999},{p52ABV:4.5,p52Size:90,p52Bottle:true},{p52ABV:5.3},{p52ABV:4.7},{p52Size:201,p52Warn:3},{p52ABV:10,p52Dec:10,p52Date:false},{p52PH:5,p52Carbon:true,p52CO:1},{p52Can:true,p52Sn:150},{p52Mace:false,p52Saf:null},{p52Add:true,p52A50:50,p52A51:50},{showEnergy:true,p52Energy:true,ethanol:3.945,kcal:275.615}])assert(!h52(o),JSON.stringify(o))
assert(h52({showEnergy:true,p52Energy:true,ethanol:1,kcal:255}));assert(h52({showEnergy:true,p52Energy:true,ethanol:3.945,kcal:255}))
for(let [k,v] of Object.entries({Evap:25,Acid:1,Meth:25,Sug:20,Cu:1,Fe:5,Pb:.2,As:.25,Cd:.1,PH:5,Agar:100,HCN:5,Hyp:1,Saf:10,Af:20,B1:10,Pat:50,Sn:250,Hg:1,Me:.25,Mel:2.5}))assert(h52({['p52'+k]:v+.001}))
for(let [i,m] of [350, 600, 350, 1000, 200, 5, 50000, 50000, 600, 10000, 25, 300, 1000, 33, 120, 10, 100, 80, 500, 250, 700, 5000, 1000, 100, 100, 100, 100, 100, 100].entries()){
 let k='p52A'+(27+i),v=i===2?m/.44:m,z={p52Add:true,p52Sweet:true,p52SO:true,[k]:v}
 if(i===2)z.p52Asp=500
 assert(!h52(z),k);assert(h52({...z,[k]:v+.001}),k)
}
const mix52={p52Add:true,p52Sweet:true,p52A29:100,p52Asp:60,p52A27:306,p52A28:540}
assert(!h52(mix52));assert(h52({...mix52,p52A27:307}));assert(h52({...mix52,p52A28:541}))
console.log('52 RTD â€¢ Table 4, contaminants, 29 additive entries, warnings and energy passed')



const almond53=o=>calc('Almond kernels',{...sample,animal:false,added:0,protein:20,carb:12,fat:50,sugar:4,kcal:598,fibre:10,organic:0,polyols:0,erythritol:0,ethanol:0,p53Id:true,p53Grade:true,p53Lab:true,p53Label:true,p53Use:true,p53Exempt:true,p53Self:true,p53Dry:true,p53Water:6,p53Shell:.25,p53PestD:1,p53Gum:2,p53Blem:1,p53Shrunk:.75,p53Split:5,p53Chip:10,p53Twin:10,p53Ash:.1,p53Oil:45,p53OA:1.25,p53Pb:2.5,p53Cu:30,p53As:1.1,p53Sn:250,p53Cd:1.5,p53Hg:1,p53Me:.25,p53Mel:2.5,p53Af:15,p53B1:10,p53Match:true,p53Sum:.1,p53Car:.1,p53Eth:.1,...Object.fromEntries(['APC','YM','EB','SA','Sal','Lis','Ec','Vib'].map(t=>['p53'+t,'0,0,0,0,0'])),...o})
const h53=o=>almond53(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h53({}));assert(!almond53({}).energy)
for(let [k,v] of Object.entries({Water:6,Shell:.25,PestD:1,Gum:2,Blem:4,Shrunk:4,Split:5,Chip:10,Twin:10,Ash:.1,OA:1.25,Pb:2.5,Cu:30,As:1.1,Sn:250,Cd:1.5,Hg:1,Me:.25,Mel:2.5,Af:15,B1:10,Sum:.1,Car:.1,Eth:.1}))assert(h53({['p53'+k]:v+.001}),k)
for(let o of [{p53Oil:44.99},{p53Colour:true},{p53Blem:1.001},{p53Dry:false},{p53Self:false},{p53Fallback:true,p53Res:.011},{p53Af:9},{p53Match:false},{p53Add:true},{claim:true},{p53A61:10},{p53EB:'1,2,3,4,'}])assert(h53(o),JSON.stringify(o))
assert(!h53({p53Dry:false,p53Alt:true}))
for(let k of ['Sal','Lis','Ec','Vib'])assert(h53({['p53'+k]:'0,0,1,0,0'}))
for(let [k,m,M] of [['APC',40000,100000],['YM',100,10000],['EB',100,1000],['SA',10,100]]){
 const act=(a,b)=>almond53({['p53'+k]:[0,0,0,a,b].join(',')}).issues.some(t=>t.startsWith('PROCESS'))
 assert(!act(m,M));assert(act(m+1,M));assert(act(m,M+1))
}
const panel53={p53Exempt:false,p53Proof:true,p53Nut:true,p53Self:false}
assert(!h53(panel53));assert.equal(almond53(panel53).portions.fat,12.5)
for(let k of [3,6]){
 const z={...panel53,[k===6?'p53FHigh':'p53FSource']:true,fibre:k,kcal:578+2*k}
 assert(!h53(z));assert(h53({...z,fibre:k-.01,kcal:z.kcal-.02}))
}
assert(!h53({...panel53,p53PHigh:true,p53RDA:100}));assert(h53({...panel53,p53PHigh:true,p53RDA:101}))
for(let [i,m] of [80, 800, 265, 10000, 800, 200, 5000, 5000, 20000, 20000, 500, 1000].entries()){
 const z={...panel53,p53Add:true,p53Sul:true},k='p53A'+(50+i)
 assert(!h53({...z,[k]:m}),k);assert(h53({...z,[k]:m+.01}),k)
}
assert(h53({...panel53,p53Add:true,p53A61:10}));assert(!h53({...panel53,p53Add:true,p53A61:9.99}))
for(let [k,a,b] of [['Pest',.25,1],['Decon',1.5,5]])for(let d of [a-.01,a,b,b+.01])assert.equal(h53({p53Irr:true,p53Rad:true,['p53'+k]:true,p53Dose:d}),d<a||d>b)
console.log('53 Almond kernels â€¢ grading, food safety, ingredients, allergens and nutrition passed')



const review54=o=>calc('Dairy analogue',{...sample,p54Safety:true,p54Legal:true,p54Label:true,p54Lab:true,p54Residual:true,p54Pb:2.5,p54Cu:30,p54As:1.1,p54Sn:250,p54Cd:1.5,p54Hg:1,p54Me:.25,p54Mel:2.5,p54Id:true,p54Fat:true,p54Name:true,p54Milk:true,p54Powder:true,p54Process:true,p54Oil:true,trans:.2,p54Liquid:true,p54M1:.5,p54Skim:true,p54SMP:6,p54Whole:true,p54WMP:4,...o})
const h54=o=>review54(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h54({}),JSON.stringify(review54({}).issues))
for(let z of [{p54Safety:false},{p54Legal:false},{p54Label:false},{p54Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p54Pb:2.51},{p54Cu:30.01},{p54As:1.11},{p54Sn:251},{p54Cd:1.51},{p54Hg:1.01},{p54Me:.251},{p54Mel:2.51},{p54Hg:.1},{p54Named:true},{p54Residual:false},{p54Id:false},{p54Fat:false},{p54AllFat:true},{p54NoProtein:true},{p54Soy:true},{p54Mislead:true},{p54Milk:false},{p54Stable:true},{p54Process:false},{trans:.201},{p54M1:.501},{p54SMP:6.1},{p54WMP:4.1},{p54Use:true},{p54A56:1},{p54Mix:true},{p54NF:true,p54Claim:true,sodium:5.01}])assert(h54(z),JSON.stringify(z))

assert(!h54({p54AllFat:true,p54NoFat:true,p54NF:true,p54SF:true,p54Claim:true,sodium:5,sugar:.5,added:0}))
assert.equal(review54({p54Mix:true,p54Mass:10,p54Vol:100}).prepared,25.5)
const z54={p54Use:true,p54Resolve:true,p54Group:true,p54Sweet:true}
for(let [i,m] of [80, 2000, 6000, 100, 1000, 1000, 1000, 5000, 65, 13000, 4000, 1000, 300, 200, 570, 580, 20000, 100].entries()){
 const k='p54A'+(56+i);assert(!h54({...z54,[k]:m}));assert(h54({...z54,[k]:m+.01}))
}
assert(h54({...z54,p54A70:1,p54Powder:false,p54Chilled:true}))
assert(h54({...z54,p54A57:1,p54Sweet:false}))
assert(!h54({p54Powder:false,p54Stable:true,unit:'ml',density:1.1}))

console.log('54 Dairy analogue â€¢ product limits and regression tests passed')



const review55=o=>calc('Cream analogue',{...sample,p55Safety:true,p55Legal:true,p55Label:true,p55Lab:true,p55Residual:true,p55Pb:2.5,p55Cu:30,p55As:1.1,p55Sn:250,p55Cd:1.5,p55Hg:1,p55Me:.25,p55Mel:2.5,p55Id:true,p55Fat:true,p55Name:true,p55Milk:true,p55Stable:true,p55Sterile:true,p55Process:true,p55Oil:true,trans:.2,...o})
const h55=o=>review55(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h55({}),JSON.stringify(review55({}).issues))
for(let z of [{p55Safety:false},{p55Legal:false},{p55Label:false},{p55Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p55Pb:2.51},{p55Cu:30.01},{p55As:1.11},{p55Sn:251},{p55Cd:1.51},{p55Hg:1.01},{p55Me:.251},{p55Mel:2.51},{p55Hg:.1},{p55Named:true},{p55Residual:false},{p55Name:false},{p55Sterile:false},{p55Powder:true},{p55Milk:false},{p55AllFat:true},{p55Oil:false},{trans:.201},{p55A66:1,p55Use:true},{p55A73:1,p55Use:true},{p55A77:1,p55Use:true},{p55Use:true,p55A68:11,p55A71:10,p55Group:true}])assert(h55(z),JSON.stringify(z))

const all55={p55Use:true,p55Flavour:true,p55Group:true,p55Top:true,p55Sweet:true}
for(let [i,m] of [1000, 1000, 20, 5000, 5000, 20, 6000, 150, 33, 2200, 5000, 5000, 580].entries()){
 const k='p55A'+(66+i);assert(!h55({...all55,[k]:m}));assert(h55({...all55,[k]:m+.01}))
}
const powder55={p55Stable:false,p55Powder:true,...Object.fromEntries(['APC','Col','St','BC','SRC','Sal','Lis'].map(k=>['p55'+k,'0,0,0,0,0']))}
const cold55={...powder55,p55Powder:false,p55Chilled:true}
for(let route of [powder55,cold55]){
 assert(!h55(route));assert(h55({...route,p55Lis:'0,1,0,0,0'}));assert(h55({...route,p55Sal:'1,0,0,0,0'}));assert(h55({...route,p55APC:'1,1,1,1'}))
}
const proc55=o=>review55(o).issues.some(v=>v.startsWith('PROCESS'))
assert(proc55({...cold55,p55Col:'0,0,0,0,10'}));assert(!proc55({...cold55,p55Col:'9,9,9,9,9'}))
for(let [route,key,m,M,c,safety] of [[cold55,'APC',5e4,75e3,3],[powder55,'APC',3e4,5e4,2],[powder55,'Col',10,50,2],[powder55,'St',10,100,2],[powder55,'BC',500,1000,3,true],[powder55,'SRC',50,100,3,true]]){
 let check=(n,v)=>(safety?h55:proc55)({...route,['p55'+key]:Array.from({length:5},(_,i)=>i<n?v:m).join(',')})
 assert(!check(c,M));assert(check(c+1,m+1));assert(check(1,M+1))
}
assert(!html.includes('n=5; c=0; 50 CFU/g')||html.includes('Not applicable to cream powder under Table 2A footnote 3'))
assert(html.includes('Table 2A footnote 3 restricts 50 CFU/g to casein powder'))

console.log('55 Cream analogue â€¢ product limits and regression tests passed')



const review56=o=>calc('Powder analogue',{...sample,p56Safety:true,p56Legal:true,p56Label:true,p56Lab:true,p56Residual:true,p56Pb:2.5,p56Cu:30,p56As:1.1,p56Sn:250,p56Cd:1.5,p56Hg:1,p56Me:.25,p56Mel:2.5,p56Id:true,p56Fat:true,p56Name:true,p56Milk:true,p56Process:true,p56Oil:true,trans:.2,p56Moist:4,p56MaxMoist:4,p56Aw:.32,p56MaxAw:.32,...Object.fromEntries(['APC','Col','St','BC','SRC','Sal','Lis'].map(k=>['p56'+k,'0,0,0,0,0'])),...o})
const h56=o=>review56(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h56({}),JSON.stringify(review56({}).issues))
for(let z of [{p56Safety:false},{p56Legal:false},{p56Label:false},{p56Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p56Pb:2.51},{p56Cu:30.01},{p56As:1.11},{p56Sn:251},{p56Cd:1.51},{p56Hg:1.01},{p56Me:.251},{p56Mel:2.51},{p56Hg:.1},{p56Named:true},{p56Residual:false},{p56Moist:4.01},{p56Aw:.321},{p56MaxAw:null},{p56Use:true,p56A73:1},{p56Use:true,p56A71:1},{p56Direct:true},{p56Use:true,p56A69:1,p56Outside:true},{p56Use:true,p56A63:1,p56Group:true},{p56Milk:false},{p56NoFat:true},{unit:'ml',density:1.1},{p56Mix:true},{p56Lis:'1,0,0,0,0'},{p56Sal:'0,0,0,1,0'},{p56BC:'1,2,3,4'},{trans:.21}])assert(h56(z),JSON.stringify(z))

const z56={p56Use:true,p56Outside:true,p56Sweet:true,p56Flavour:true,p56Group:true,p56GMP:true}
for(let [i,m] of [80, 1000, 2000, 100, 570, 5000, 5000, 1000, 10000, 150, 65, 4400, 4000, null, 300, 570, 330].entries()){
 let k='p56A'+(60+i),o={...z56,p56Carry:i===11}
 assert(!h56({...o,[k]:m??1}),k)
 if(m!==null)assert(h56({...o,[k]:m+.01}),k)
}
assert(!h56({...z56,p56A64:300,p56A75:270}));assert(h56({...z56,p56A64:300,p56A75:270.01}))
assert(h56({...z56,p56A63:1,p56A67:1}));assert(h56({...z56,p56A69:1,p56Outside:false}))
const re56={p56Mix:true,p56Mass:25,p56Water:true,p56Yield:100,p56Vol:125}
assert(!h56(re56));assert.equal(review56(re56).prepared.g.kcal,63.75);assert.equal(review56(re56).prepared.mL.sodium,16)
assert(h56({...re56,p56Yield:20}));assert(h56({...re56,p56Water:false}))
for(let [key,m,M,c,safety] of [['APC',30000,50000,2],['Col',10,50,2],['St',10,100,2],['BC',500,1000,3,true],['SRC',50,100,3,true]]){
 const check=(n,v)=>review56({['p56'+key]:Array.from({length:5},(_,i)=>i<n?v:m).join(',')}).issues.some(t=>t.startsWith(safety?'HOLD':'PROCESS'))
 assert(!check(c,M));assert(check(c+1,m+1));assert(check(1,M+1))
}
assert(html.includes('No row 7 yeast and mould limit for milk or cream powder analogues'))
console.log('56 â€¢ combined aluminium, ingredient transfer, five-unit evidence and water-only preparation passed')

console.log('56 Powder analogue â€¢ product limits and regression tests passed')



const review57=o=>calc('Cheese analogue',{...sample,p57Safety:true,p57Legal:true,p57Label:true,p57Lab:true,p57Residual:true,p57Pb:2.5,p57Cu:30,p57As:1.1,p57Sn:250,p57Cd:1.5,p57Hg:1,p57Me:.25,p57Mel:2.5,p57Id:true,p57Name:true,p57Fat:true,p57Oil:true,p57Milk:true,p57Na:true,p57Processed:true,p57Process:true,trans:.2,...Object.fromEntries(['APC','St','Col','EC','Sal','Lis'].map(k=>['p57'+k,'0,0,0,0,0'])),...o})
const h57=o=>review57(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h57({}),JSON.stringify(review57({}).issues))
for(let z of [{p57Safety:false},{p57Legal:false},{p57Label:false},{p57Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p57Pb:2.51},{p57Cu:30.01},{p57As:1.11},{p57Sn:251},{p57Cd:1.51},{p57Hg:1.01},{p57Me:.251},{p57Mel:2.51},{p57Hg:.1},{p57Named:true},{p57Residual:false},{p57Milk:false},{p57Fat:false,p57Protein:true},{p57Mould:true},{p57Na:false},{p57AllFat:true},{trans:.201},{p57Use:true,p57A79:1,p57Surface:true},{p57Use:true,p57A72:1},{p57Use:true,p57A65:1},{p57Sal:'0,0,0,0,1'},{p57Lis:'0,0,0,1,0'},{p57Col:'0,0,,0,0'},{p57Liquid:true,p57M1:.51}])assert(h57(z),JSON.stringify(z))
for(let [key,v] of [['Ca',150],['CaHigh',300],['Pr',100],['PrHigh',50]]){
 const o={p57Claim:true,['p57'+key]:true,p57Calcium:v,p57CaRDA:1000,p57PrRDA:v}
 assert(!h57(o));assert(h57({...o,p57Calcium:v-.01,p57PrRDA:v+.01}));assert(h57({...o,p57Claim:false}))
}

const z57={p57Use:true,p57Surface:true,p57Flavour:true,p57Sweet:true,p57Group:true}
for(let [i,v] of [350, 100, 1000, 100, 200, 50, 15, 50000, 50000, 1000, 10000, 1000, 500, 100, 200, 40, 33, 12, 9000, 100, 300, 100, 3000, 500, 100].entries()){
 const k='p57A'+(64+i),o={...z57,[k]:v,...(i===15?{p57Dose:2,p57Depth:5}:{})}
 assert(!h57(o),k);assert(h57({...o,[k]:v+.01}),k)
 if([1,3,9,15,19,24].includes(i))assert(h57({...o,p57Surface:false}))
}
const nat57={...z57,p57A79:40,p57Dose:2,p57Depth:5}
assert(h57({...nat57,p57Dose:2.01}));assert(h57({...nat57,p57Depth:5.01}))
const other57={p57Processed:false,p57Other:true},proc57=o=>review57(o).issues.some(t=>t.startsWith('PROCESS'))
assert(h57(other57));assert(!h57({...other57,p57Mould:true}));assert(!proc57({...other57,p57Mould:true,p57YM:'501,0,0,0,0'}))
for(let key of ['St','Col','EC']){
 let o=key==='EC'?{...other57,p57Mould:true}:{}
 assert(!proc57({...o,['p57'+key]:'9.99,0,0,0,0'}));assert(proc57({...o,['p57'+key]:'10,0,0,0,0'}))
}
for(let [k,m,M,c] of [['APC',25000,50000,2],['Col',100,500,3],['St',10,100,3],['YM',100,500,3]]){
 const chk=(n,v)=>proc57({...(k==='APC'?{}:{...other57,p57YM:'0,0,0,0,0'}),['p57'+k]:Array.from({length:5},(_,i)=>i<n?v:m).join(',')})
 assert(!chk(c,M));assert(chk(c+1,m+1));assert(chk(1,M+1))
}
const dry57={p57Powder:true,p57Processed:false,p57Mix:true,p57Water:true,p57Mass:20,p57Yield:100}
assert(!h57(dry57));assert.equal(review57(dry57).prepared.g.kcal,51);assert(h57({...dry57,p57Water:false}))

console.log('57 Cheese analogue â€¢ product limits and regression tests passed')



const review58=o=>calc('Dessert analogue',{...sample,p58Safety:true,p58Legal:true,p58Label:true,p58Lab:true,p58Residual:true,p58Pb:2.5,p58Cu:30,p58As:1.1,p58Sn:250,p58Cd:1.5,p58Hg:1,p58Me:.25,p58Mel:2.5,p58Id:true,p58Name:true,p58Fat:true,p58Oil:true,p58Milk:true,p58Na:true,p58Frozen:true,p58Process:true,trans:.2,...Object.fromEntries(['APC','St','Col','EC','YM','Sal','Lis'].map(k=>['p58'+k,'0,0,0,0,0'])),...o})
const h58=o=>review58(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h58({}),JSON.stringify(review58({}).issues))
for(let z of [{p58Safety:false},{p58Legal:false},{p58Label:false},{p58Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p58Pb:2.51},{p58Cu:30.01},{p58As:1.11},{p58Sn:251},{p58Cd:1.51},{p58Hg:1.01},{p58Me:.251},{p58Mel:2.51},{p58Hg:.1},{p58Named:true},{p58Residual:false},{p58Excluded:true},{p58Nat:true},{p58Na:false},{p58Mix:true},{p58Soy:true},{p58Sal:'1,0,0,0,0'},{p58Lis:'0,1,0,0,0'},{p58Use:true,p58A57:1},{p58Use:true,p58A82:1,p58Dry:true},{p58Use:true,p58A106:1},{p58Use:true,p58A79:1},{p58Use:true,p58A92:1,p58GMP:true},{p58Use:true,p58A91:1}])assert(h58(z),JSON.stringify(z))
for(let [key,v] of [['Ca',150],['CaHigh',300],['Pr',100],['PrHigh',50]]){
 const o={p58Claim:true,['p58'+key]:true,p58Calcium:v,p58CaRDA:1000,p58PrRDA:v}
 assert(!h58(o));assert(h58({...o,p58Calcium:v-.01,p58PrRDA:v+.01}));assert(h58({...o,p58Claim:false}))
}

const z58={p58Use:true,p58Dry:true,p58FatBasis:true,p58Outside:true,p58GMP:true,p58Basis:true,p58Sweet:true,p58Group:true}
for(let [i,v] of [500, 350, 100, 5000, 1000, 350, 300, 200, 100, 100, 500, 2000, 3000, 1000, 10000, 100, 200, 120, 100, 100, 200, 100, 1500, 3000, 100, 90, 5000, 300, 100, 1000, 330, 400, 5000, 100, null, null, null, null, null, null, null, null, 10000, 1000, 100, 100, 100, 50, 100, 500].entries()){
 let k='p58A'+(57+i),o={...z58,[k]:v??1,...([35,37,38].includes(i)?{p58A80:3000}:{})}
 assert.equal(h58(o),[3,7].includes(i),k)
 if(v!==null)assert(h58({...o,[k]:v+.01}),k)
}
const both58={...z58,p58A62:340,p58A58:10,p58A61:500}
assert(!h58(both58));assert(h58({...both58,p58A61:500.01}));assert(h58({...both58,p58A58:10.01}))
assert(!h58({...z58,p58A80:3000,p58A92:1000,p58A94:1000,p58A95:1000}))
assert(h58({...z58,p58A80:3000,p58A92:1000,p58A94:1000,p58A95:1000.01}))
const liquid58={unit:'ml',density:1.05,p58Claim:true,p58Ca:true,p58CaRDA:1000,p58Calcium:75}
assert(!h58(liquid58));assert(h58({...liquid58,p58Calcium:74.9}))
for(const [route,p] of Object.entries({"Frozen": [[100000, 200000, 3], [10, 100, 3], [10, 100, 2], null, 0], "Fermented": [null, [10, 100, 2], [10, 100, 2], [50, 100, 3], 0], "Chhana": [[150000, 350000, 3], [10, 100, 3], [10, 100, 3], [50, 150, 3], 10], "Khoa": [[25000, 75000, 3], [50, 100, 2], [10, 100, 3], [10, 50, 3], 10]})){
 const o={p58Frozen:false,['p58'+route]:true},proc=(k,v)=>review58({...o,['p58'+k]:v}).issues.some(s=>s.startsWith('PROCESS'))
 assert(!h58(o));assert(h58({...o,p58Lis:'0,0,1,0,0'}))
 assert(proc('EC',(p[4]||1)+',0,0,0,0'));assert(!proc('EC',(p[4]?9:0)+',0,0,0,0'))
 for(let [i,k] of ['APC','Col','St','YM'].entries())if(p[i]){
 const [m,M,c]=p[i],check=(n,v)=>proc(k,Array.from({length:5},(_,j)=>j<n?v:m).join(','))
 assert(!check(c,M));assert(check(c+1,m+1));assert(check(1,M+1))
 }
}
const dry58={p58Frozen:false,p58Powder:true,p58Mix:true,p58Water:true,p58Mass:30,p58Vol:120}
assert(!h58(dry58));assert.equal(review58(dry58).prepared.mL.sodium,20);assert(h58({...dry58,p58Water:false}))

console.log('58 Dessert analogue â€¢ product limits and regression tests passed')



const review59=o=>calc('Spread analogue',{...sample,p59Safety:true,p59Legal:true,p59Label:true,p59Lab:true,p59Residual:true,p59Pb:2.5,p59Cu:30,p59As:1.1,p59Sn:250,p59Cd:1.5,p59Hg:1,p59Me:.25,p59Mel:2.5,p59Id:true,p59Fat:true,p59Generic:true,p59Name:true,p59Oil:true,p59Milk:true,p59Process:true,p59Panel:true,p59Nickel:true,p59Ni:1.5,p59Fresh:15,p59Solvent:true,p59Hex:5,trans:.2,...o})
const h59=o=>review59(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h59({}),JSON.stringify(review59({}).issues))
for(let z of [{p59Safety:false},{p59Legal:false},{p59Label:false},{p59Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p59Pb:2.51},{p59Cu:30.01},{p59As:1.11},{p59Sn:251},{p59Cd:1.51},{p59Hg:1.01},{p59Me:.251},{p59Mel:2.51},{p59Hg:.1},{p59Named:true},{p59Residual:false},{p59Ni:1.51},{p59NiOut:true},{p59Nickel:false},{p59Fresh:15.01},{p59Used:true,p59Spent:25.01},{p59Hex:5.01},{p59Generic:false},{p59Milk:false},{p59Panel:false},{p59Minarine:true},{p59Ripe:true},{p59Butter:true},{p59Use:true,p59A69:1},{p59Use:true,p59A96:1},{p59Use:true,p59A97:1},{p59Use:true,p59A94:1},{trans:.21}])assert(h59(z),JSON.stringify(z))
for(let [key,v] of [['Ca',150],['CaHigh',300],['Pr',100],['PrHigh',50]]){
 const o={p59Claim:true,['p59'+key]:true,p59Calcium:v,p59CaRDA:1000,p59PrRDA:v}
 assert(!h59(o));assert(h59({...o,p59Calcium:v-.01,p59PrRDA:v+.01}));assert(h59({...o,p59Claim:false}))
}

const z59={p59Use:true,p59GMP:true,p59Group:true,p59Baking:true,p59Fry:true,p59Identity243:true}
for(let [i,v] of [null, 200, null, 500, 200, 200, null, 1000, 200, 100, 10000, 20000, 10000, 10000, 1000, 1000, 20, 5, 35, 50, 1000, 15, 500, 500, 300, 200, 2200, 10, 5000, 300, 100, 10000, 5000, 200, 10000, 10000, 5000].entries()){
 const k='p59A'+(69+i)
 assert(!h59({...z59,[k]:v??1}),k);if(v!==null)assert(h59({...z59,[k]:v+.01}),k)
}
const f59=fat=>({fat,kcal:8+fat*9,carb:1,sugar:1,added:0,protein:1,polyols:0,organic:0,ethanol:0,erythritol:0,fibre:0})
const mixed59={...f59(60),p59Generic:false,p59Mixed:true,p59Mark:true,p59Sealed:true,p59Spread:true,p59Oils:1,p59MF:10,p59TotalT:2,p59Salt:2,p59Moist:36,p59Acid:.5,p59Unsap:1,p59Starch:100,pack:500,trans:1.2}
assert(!h59(mixed59),JSON.stringify(review59(mixed59)))
for(const t of [{p59MF:60},{p59MF:0},{p59Starch:99.9},{p59Starch:150.1},{p59Acid:.51},{p59Salt:2.01},{p59Moist:15.99},{p59Unsap:1.01},{p59TotalT:2.01},{trans:1.21},{p59Sealed:false},{pack:501},{p59Mark:false},{p59Oils:0},{mufa:null},{pufa:null},{omega3:null},{omega6:null},{omega3:3},{p59A90:1,p59Use:true},{p59A94:1,...z59}])assert(h59({...mixed59,...t}),JSON.stringify(t))
for(let [f,m] of [[40,56],[80,16]]){
 const o={...mixed59,...f59(f),p59Moist:m,trans:.5,p59Starch:150}
 assert(!h59(o));assert(h59({...o,...f59(f===40?39.99:80.01)}));assert(h59({...o,p59Moist:m===56?56.01:15.99}))
}
const veg59={...mixed59,p59Mixed:false,p59Veg:true,p59Oils:2,p59MF:0,p59Melt:37,p59Carr:true,p59Vit:25,p59Red:2.5,p59Unsap:1.5,animal:false}
assert(!h59(veg59));for(const t of [{p59Oils:1},{p59Red:2.49},{p59Vit:24.99},{p59Melt:37.1},{p59Carr:false},{p59Unsap:1.51}])assert(h59({...veg59,...t}))
const milk59={...mixed59,...f59(70),p59MF:70,p59Mixed:false,p59Dairy:true,p59Moist:25,p59Use:true,p59Oil:false,p59Nickel:false,p59NiOut:true,trans:0}
assert(!h59({...milk59,p59A81:1}));assert(h59({...milk59,...f59(70.1),p59MF:70.1,p59A81:1}))
assert(h59({...milk59,p59A103:1}));assert(!h59({...milk59,p59A103:1,p59Baking:true}));assert(!h59({...milk59,...f59(69.99),p59MF:69.99,p59A103:1}))
const anti59={...mixed59,...z59,p59A70:50,p59A73:50,p59A74:50,p59A77:50}
assert(!h59(anti59));assert(review59(anti59).issues.some(v=>v.includes('120 mg/kg')));assert(h59({...anti59,p59A74:50.01}))
assert(!h59({...z59,p59A82:4000,p59A103:5000,p59A104:1000}));assert(h59({...z59,p59A82:4000,p59A103:5000,p59A104:1001}))
const b59={p59Butter:true,...Object.fromEntries(['APC','Col','St','YM','EC','Sal','Lis'].map(k=>['p59'+k,'0,0,0,0,0']))}
assert(!h59(b59));assert(h59({...b59,p59Sal:'1,0,0,0,0'}));assert(h59({...b59,p59Lis:'1,0,0,0,0'}));assert(!h59({...b59,p59Ripe:true,p59APC:null}))
for(let [k,m,M,c] of [['APC',25000,50000,3],['Col',10,20,2],['St',10,50,2],['YM',20,50,3],['EC',0,0,0]]){
 let chk=(n,v)=>review59({...b59,['p59'+k]:Array.from({length:5},(_,i)=>i<n?v:m).join(',')}).issues.some(t=>t.startsWith('PROCESS'))
 assert(!chk(c,M));assert(chk(c+1,m+1));assert(chk(1,M+1))
}
assert(html.includes("m!=='Fat'&&m!=='Spread analogue'"))
const probe59=['mufa','omega3','p57APC','p58APC','p59APC','p59Ni'].map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
form.elements=probe59
for(let id of [57,58,59,60]){
 pick.value=id;pick.onchange()
 for(const e of probe59)assert.equal(e.parentElement.hidden,!(e.name.startsWith('p'+id)||id===59&&['mufa','omega3'].includes(e.name)),e.name)
}
form.elements=[]
assert(h59({p59Fat:true,p59Oil:false}))
assert(!h59({p59Minarine:true,p59Residual:false,p59Named:true,p59Pb:.1,p59As:.1}))
assert(h59({p59Minarine:true,p59Residual:false,p59Named:true,p59Pb:.101,p59As:.1}))
assert(!h59({p59Used:true,p59Spent:25}))
console.log('57â€“59 field visibility and route switching passed')

console.log('59 Spread analogue â€¢ product limits and regression tests passed')



const review60=o=>calc('Emulsion analogue',{...sample,p60Safety:true,p60Legal:true,p60Label:true,p60Lab:true,p60Residual:true,p60Pb:2.5,p60Cu:30,p60As:1.1,p60Sn:250,p60Cd:1.5,p60Hg:1,p60Me:.25,p60Mel:2.5,p60Id:true,p60Name:true,p60Fat:true,p60Milk:true,p60Oil:true,p60Process:true,p60Identity:true,p60Na:true,p60TPC:15,p60Ni:true,p60Nickel:1.5,p60Hex:true,p60Solvent:5,trans:.2,p60Cream:true,...Object.fromEntries(['APC','Col','Sal','Lis'].map(k=>['p60'+k,'0,0,0,0,0'])),...o})
const h60=o=>review60(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h60({}),JSON.stringify(review60({}).issues))
for(let z of [{p60Safety:false},{p60Legal:false},{p60Label:false},{p60Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p60Pb:2.51},{p60Cu:30.01},{p60As:1.11},{p60Sn:251},{p60Cd:1.51},{p60Hg:1.01},{p60Me:.251},{p60Mel:2.51},{p60Hg:.1},{p60Named:true},{p60Residual:false},{p60TPC:15.01},{p60Nickel:1.51},{p60Solvent:5.01},{p60Milk:false},{p60Fat:false},{p60Name:false},{p60Na:false},{p60Identity:false},{p60Soy:true},{p60NoFat:true},{p60Process:false},{trans:.201},{p60Liquid:true,p60M1:.51},{p60Whole:true,p60WMP:4.01},{p60Skim:true,p60SMP:6.01},{unit:'ml',density:0},{unit:'ml',density:.4},{p60MilkLike:true},{p60Cream:false,p60UC:true,p60M4238:true},{p60Cream:false,p60UM:true,p60C4884:true},{p60Sal:'0,1,0,0,0'},{p60Lis:'1,0,0,0,0'},{p60Col:'1,2,3'},{p60Use:true,p60A76:1},{p60Salt962:true},{p60Special:true}])assert(h60(z),JSON.stringify(z))
for(let [key,v] of [['Ca',150],['CaHigh',300],['Pr',100],['PrHigh',50]]){
 const o={p60Claim:true,['p60'+key]:true,p60Calcium:v,p60CaRDA:1000,p60PrRDA:v}
 assert(!h60(o));assert(h60({...o,p60Calcium:v-.01,p60PrRDA:v+.01}));assert(h60({...o,p60Claim:false}))
}

assert(!h60({p60NF:true,p60Claim:true,sodium:5}));assert(h60({p60NF:true,p60Claim:true,sodium:5.01}))
assert(!h60({p60SF:true,p60Claim:true,sugar:.5,added:0}));assert(h60({p60SF:true,p60Claim:true,sugar:.51,added:0}))
const ml60={unit:'ml',density:1.25,p60Claim:true,p60Ca:true,p60CaRDA:1000,p60Calcium:75}
assert(!h60(ml60));assert(h60({...ml60,p60Calcium:74.99}));assert.equal(review60(ml60).massBasis.kcal,204)

const z60={p60Use:true,p60Group:true,p60Sweet:true,p60Baking:true}
for(let [i,v] of [1000, 500, 1000, 1000, 100, 200, 200, 15, 20000, 1000, 200, 10000, 300, 100, 10, 2200, 5000, 200, 30000, 300, 1000, 20000, 3000, 3000, 5000, 5000, 10000, 200].entries()){
 const k='p60A'+(60+i);assert(!h60({...z60,[k]:v}),k);assert(h60({...z60,[k]:v+.01}),k)
 if([21,24,25].includes(i)){
 const o={...z60,p60Special:true,[k]:50000}
 assert(!h60(o));assert(h60({...o,[k]:50001}));assert.equal(h60({...o,p60Baking:false,p60Noodle:true}),i===25)
 }
}
const anti60={...z60,p60A65:50,p60A66:50,p60A77:50,p60A87:50}
assert(!h60(anti60));assert(h60({...anti60,p60A87:50.01}));assert(review60({...anti60,...ml60}).issues.some(s=>s.includes('16.0000')))
for(let b of [true,false]){
 let base={p60Cream:b,p60MilkLike:!b},proc=o=>review60({...base,...o}).issues.some(t=>t.startsWith('PROCESS')),m=b?50000:30000,M=b?75000:50000
 assert(!h60(base));assert(!proc({p60APC:[M,M,M,m,m].join()}));assert(proc({p60APC:[M,M,M,M,m].join()}));assert(proc({p60APC:[M+1,m,m,m,m].join()}))
 assert(!proc({p60Col:'9,0,0,0,0'}));assert(proc({p60Col:'10,0,0,0,0'}))
}
assert(!h60({p60Cream:false,p60UC:true,p60C4884:true}));assert(!h60({p60Cream:false,p60UM:true,p60M4238:true}))

console.log('60 Emulsion analogue â€¢ product limits and regression tests passed')



const review61=o=>calc('Fat dessert',{...sample,p61Safety:true,p61Legal:true,p61Label:true,p61Lab:true,p61Residual:true,p61Pb:2.5,p61Cu:30,p61As:1.1,p61Sn:250,p61Cd:1.5,p61Hg:1,p61Me:.25,p61Mel:2.5,p61Id:true,p61Name:true,p61Fat:true,p61Milk:true,p61Oil:true,p61Process:true,p61Identity:true,p61Na:true,p61TPC:15,p61Ni:true,p61Nickel:1.5,p61Hex:true,p61Solvent:5,trans:.2,p61Generic:true,...o})
const h61=o=>review61(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h61({}),JSON.stringify(review61({}).issues))
for(let z of [{p61Safety:false},{p61Legal:false},{p61Label:false},{p61Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p61Pb:2.51},{p61Cu:30.01},{p61As:1.11},{p61Sn:251},{p61Cd:1.51},{p61Hg:1.01},{p61Me:.251},{p61Mel:2.51},{p61Hg:.1},{p61Named:true},{p61Residual:false},{p61TPC:15.01},{p61Nickel:1.51},{p61Solvent:5.01},{p61Milk:false},{p61Fat:false},{p61Name:false},{p61Na:false},{p61Identity:false},{p61Soy:true},{p61NoFat:true},{p61Process:false},{trans:.201},{p61Liquid:true,p61M1:.51},{p61Whole:true,p61WMP:4.01},{p61Skim:true,p61SMP:6.01},{unit:'ml',density:0},{unit:'ml',density:.4},{p61Cocoa:true},{p61Use:true,p61A123:1},{p61Use:true,p61A82:1},{p61Use:true,p61A114:1,p61Poly:true},{p61Use:true,p61A95:11,p61A98:340,p61Sweet:true}])assert(h61(z),JSON.stringify(z))
for(let [key,v] of [['Ca',150],['CaHigh',300],['Pr',100],['PrHigh',50]]){
 const o={p61Claim:true,['p61'+key]:true,p61Calcium:v,p61CaRDA:1000,p61PrRDA:v}
 assert(!h61(o));assert(h61({...o,p61Calcium:v-.01,p61PrRDA:v+.01}));assert(h61({...o,p61Claim:false}))
}

assert(!h61({p61NF:true,p61Claim:true,sodium:5}));assert(h61({p61NF:true,p61Claim:true,sodium:5.01}))
assert(!h61({p61SF:true,p61Claim:true,sugar:.5,added:0}));assert(h61({p61SF:true,p61Claim:true,sugar:.51,added:0}))
const ml61={unit:'ml',density:1.25,p61Claim:true,p61Ca:true,p61CaRDA:1000,p61Calcium:75}
assert(!h61(ml61));assert(h61({...ml61,p61Calcium:74.99}));assert.equal(review61(ml61).massBasis.kcal,204)

const z61={p61Use:true,p61Group:true,p61Colour:true,p61Sweet:true,p61Baking:true,p61Poly:true,p61NoPowder:true,p61Surface:true,p61Sandwich:true}
const cocoa61={...z61,p61Generic:false,p61Cocoa:true,p61Child:true}
for(let [i,v] of [10000, 10000, 10000, 10000, 10000, 1000, 400, 100, 1000, 300, 100, 100, 100, 3000, 1000, 350, 100, 80, 350, 1000, 100, 200, 200, 100, 20000, 150, 500, 5000, 100, 200, 100, 350, 100, 1500, 3000, 50, 200, 40000, 100, 1000, 5000, 50, 200, 1000, 3000, 1500, 200, 500, 2000, 2000, 50, 300, 200, 880, 1000, 200, 400].entries()){
 const k='p61A'+(80+i),o={...(i>=43?cocoa61:z61),[k]:v}
 if(i>=2&&i<=4){assert(h61(o));assert(!h61({...o,[k]:3000,p61A114:3000}));continue}
 assert(!h61(o),k);assert(h61({...o,[k]:v+.01}),k)
}
assert(h61({...cocoa61,p61A95:1}));assert(h61({...cocoa61,p61A128:1,p61Surface:false}));assert(h61({...cocoa61,p61A136:1,p61Sandwich:false}))
assert(h61({...z61,p61A91:70,p61A92:31}));assert(!h61({...z61,p61A91:70,p61A92:30}))
assert(h61({...z61,p61A101:101,p61A122:100}));assert(!h61({...z61,p61A98:340,p61A95:10,p61A85:500}));assert(h61({...z61,p61A98:340,p61A85:500.01}))
const fd61={p61Generic:false,p61Frozen:true,p61Reg:true,p61Standard:true,p61Box:true,p61Solids:36,p61Weight:525,p61F:10,p61N:.56,p61Melt:37,p61Layer:true,p61Portion:true,...Object.fromEntries(['APC','Col','St','Sal','Lis','EC'].map(k=>['p61'+k,'0,0,0,0,0']))}
assert(!h61(fd61))
for(let t of [{p61Box:false},{p61Melt:37.1},{p61Solids:35.99},{p61Weight:524.99},{p61F:9.99},{p61N:.559},{p61Portion:false},{p61Lis:'1,0,0,0,0'},{p61Sal:'0,1,0,0,0'}])assert(h61({...fd61,...t}),JSON.stringify(t))
const med61={...fd61,p61Reg:false,p61Med:true,p61Solids:30,p61Weight:475,p61F:2.51}
assert(!h61(med61));for(let t of [{p61F:2.5},{p61F:10},{p61Solids:29.99},{p61Weight:474.99}])assert(h61({...med61,...t}))
const low61={...med61,p61Med:false,p61Low:true,p61F:2.5,p61Solids:26,p61N:.48}
assert(!h61(low61));assert(h61({...low61,p61F:2.501}));assert(h61({...low61,p61N:.479}))
const dry61={...med61,p61Med:true,p61Frozen:false,p61Dry:true,p61Moist:4,p61DryMass:40,p61Yield:100,p61Water:true,p61F:4,p61N:.64,p61Solids:38.4,p61Layer:false,p61Weight:null}
assert(!h61(dry61),JSON.stringify(review61(dry61)));assert.equal(review61(dry61).prepared.kcal,102)
for(let t of [{p61Moist:4.01},{p61Water:false},{p61Yield:99},{p61F:4.1}])assert(h61({...dry61,...t}))
for(const [k,m,M,c] of [['APC',100000,200000,3],['Col',10,100,3],['St',10,100,2],['EC',0,0,0]]){
 const check=(n,v)=>review61({...fd61,['p61'+k]:Array.from({length:5},(_,i)=>i<n?v:m).join(',')}).issues.some(t=>t.startsWith('PROCESS'))
 assert(!check(c,M));assert(check(c+1,m+1));assert(check(1,M+1))
}

console.log('61 Fat dessert â€¢ product limits and regression tests passed')



const review62=o=>calc('Anhydrous fat',{...sample,p62Safety:true,p62Legal:true,p62Label:true,p62Lab:true,p62Id:true,p62Baud:true,p62Beta:true,p62Authentic:true,p62Logo:true,p62Milk:true,p62Single:true,p62Matrix:true,p62Liquid:true,p62M1:.5,p62Residue:true,p62F:true,p62Result:.0499,p62MRL:.05,p62Natural:true,p62Applies:true,p62Shelf:true,p62Water:.1,p62MF:99.8,p62BR:40,p62RM:24,p62Pol:.5,p62FFA:.3,p62PV:.3,p62Oct:0,p62Eth:0,p62Dod:0,p62Pb:.02,p62Cu:30,p62As:1.1,p62Sn:250,p62Cd:1.5,p62Hg:1,p62Me:.25,p62Mel:2.5,fat:99.8,protein:0,carb:0,sugar:0,added:0,fibre:0,polyols:0,erythritol:0,ethanol:0,organic:0,kcal:898.2,trans:1.996,...o})
const h62=o=>review62(o).issues.some(t=>t.startsWith('HOLD'))
assert(!h62({}),JSON.stringify(review62({}).issues))
for(let z of [{p62Safety:false},{p62Legal:false},{p62Label:false},{p62Lab:false},{claim:true},{serving:0},{added:16},{kcal:256},{p62Water:.1001},{p62MF:99.79},{p62MF:100},{p62BR:39.99},{p62BR:44.01},{p62RM:23.99},{p62Pol:.49},{p62Pol:2.01},{p62FFA:.301},{p62PV:.301},{p62Baud:false},{p62Beta:false},{p62Excluded:true},{p62Oct:null},{p62Dod:1},{p62Gallate:true,p62Eth:1},{p62Other:true},{p62Pb:.02001},{p62As:1.11},{p62M1:.501},{p62Matrix:false},{p62Result:.04991},{p62Default:true},{p62Natural:false},{trans:1.997},{p62Outside:true},{p62Trade:true},{p62Milk:false},{p62Logo:false},{p62Shelf:false},{animal:false},{omega3:null},{mufa:null},{pufa:null},{omega6:null},{chol:null},{protein:.11,kcal:898.64}])assert(h62(z),JSON.stringify(z))

assert(!h62({p62BR:44,p62Pol:2}));assert(!h62({p62Milk:false,p62Exception:true}))
assert(!h62({p62Trade:true,p62Docs:true,serving:null,pack:null}))
assert(!h62({p62Applies:false,p62Outside:true}))
assert(!h62({p62F:false,p62Result:.05}));assert(Math.abs(review62({}).residue-.05)<1e-12)
const def62={p62F:false,p62Default:true,p62MRL:null,p62Result:.01}
assert(!h62(def62));assert(h62({...def62,p62Result:.0101}))
const g62={p62Ingredients:true,p62Single:false,p62Gallate:true,p62Oct:40,p62Eth:40,p62Dod:20}
assert(!h62(g62));assert(h62({...g62,p62Dod:20.01}));assert(h62({...g62,p62Gallate:false}))
assert(!h62({p62NF:true,p62Claim:true,sodium:5}));assert(h62({p62NF:true,p62Claim:true,sodium:5.01}))
assert(Math.abs(review62({}).energy-898.2)<1e-8)
form.elements=['omega3','mufa','pufa','omega6','p62BR','p60APC','p61APC'].map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
for(const id of [60,61,62,63]){
 pick.value=id;pick.onchange()
 for(const e of form.elements)assert.equal(e.parentElement.hidden,!(e.name.startsWith('p'+id)||id===62&&!/^p[0-9]/.test(e.name)),e.name)
}
form.elements=[]

console.log('62 Anhydrous fat â€¢ product limits and regression tests passed')



const spice63=o=>calc('Aniseed',{...sample,animal:false,added:0,p63Id:true,p63Lab:true,p63Label:true,p63Methods:true,p63Pb:10,p63As:5,p63Cu:30,p63Sn:250,p63Cd:1.5,p63Hg:1,p63Me:.25,p63Af:30,p63B1:15,p63Mel:2.5,p63Legal:true,p63Fallback:true,p63Max:.1,p63Res:.1,ethanol:0,carb:31.25,fibre:0,organic:0,polyols:0,erythritol:0,p63Dry:true,p63EtO:true,p63Water:12,p63EM:2,p63Damage:5,p63Insect:1,p63Seeds:2,p63Inorg:.04,p63Oil:1,p63Ash:9,p63Acid:1.5,...Object.fromEntries(['APC','YM','SA','EB','Sal','BC','SRC'].map(t=>['p63'+t,'0,0,0,0,0'])),...o})
const hold63=o=>spice63(o).issues.some(t=>t.startsWith('HOLD'))
assert(!hold63({}));assert(!spice63({}).energy);assert.equal(spice63({claim:true}).energy,255)
assert(!hold63({p63SugarFree:true,p63NaFree:true,p63Proof:true,sugar:.5,sodium:5}))
for(let v of [{p63Water:12.01},{p63EM:2.01},{p63Inorg:.0401},{p63Damage:5.01},{p63Damage:.99},{p63Insect:1.01},{p63Seeds:2.01},{p63Oil:.999},{p63Ash:9.01},{p63Acid:1.51},{p63Dry:false},{p63Basis:true},{p63Other:true},{p63Colour:true},{p63EtO:false},{p63Sulf:true},{p63Oil:null},{p63EM:0},{p63Acid:1,p63Ash:.9},{claim:true,p63Proof:true,kcal:254},{voluntary:true,p63Proof:true,sodium:null},{p63Mix:true},{p63Lab:false},{p63Label:false},{claim:true},{p63Medic:true},{p63SugarFree:true,p63Proof:true,sugar:.51},{p63NaFree:true,p63Proof:true,sodium:5.01},{p63Res:.101},{p63Max:.2},{p63India:true},{p63Codex:true},{p63Sal:'0,0,0,1,0'},{p63Af:14},{p63Hg:.2},{p63Dose:1},{p63Irr:true}])assert(hold63(v),JSON.stringify(v))
for(let [k,m] of Object.entries({Pb:10,As:5,Cu:30,Sn:250,Cd:1.5,Hg:1,Me:.25,Af:30,B1:15,Mel:2.5}))assert(hold63({['p63'+k]:m+.001}))
for(let [k,m] of Object.entries({APC:1e6,YM:1e4,SA:100,EB:100,BC:1000,SRC:100})){
 const z=a=>({['p63'+k]:a.join(',')})
 assert(hold63(z([0,0,0,0])));assert(!hold63(z([m,m,m,10*m,10*m])))
 for(let o of [z([0,0,0,0,10*m+1]),z([m,m,m+1,m+1,m+1])]){
 const safety=['BC','SRC'].includes(k);assert.equal(hold63(o),safety);assert.equal(spice63(o).issues.some(t=>t.startsWith('PROCESS')),!safety)
 }
}
for(let [k,a,b] of [['Pest',.3,1],['Decon',6,14]])for(let d of [a-.01,a,b,b+.01])assert.equal(hold63({p63Irr:true,p63Rad:true,['p63'+k]:true,p63Dose:d}),d<a||d>b)
console.log('63 Aniseed â€¢ identity, hygiene, safety, residues, radiation and claims passed')

assert(!hold63({p63EM:0,p63Inorg:0}))
assert(!hold63({p63Sulf:true,p63Declare:true}))
assert(!hold63({p63Fallback:false,p63India:true,p63Res:.02,p63Max:.02}))
assert(!hold63({p63Fallback:false,p63Codex:true,p63Res:.03,p63Max:.03}))
assert(hold63({p63Fallback:false,p63Codex:true,p63Res:.031,p63Max:.03}))

const wet63={p63Dry:false,p63Basis:true,p63Oil:.88,p63Ash:7.92,p63Acid:1.32,p63Pb:8.8}
assert(!hold63(wet63));for(let z of [{p63Oil:.879},{p63Ash:7.921},{p63Acid:1.321},{p63Pb:8.801}])assert(hold63({...wet63,...z}))
assert(!hold63({p63EM:1,p63Inorg:.02}));assert(hold63({p63EM:1,p63Inorg:.021}))



const add64=x=>calc('BHA',{...sample,p64Pure:true,p64Identity:true,p64Label:true,p64Matrix:true,p64Mark:true,p64UV:true,p64Assay:98.5,p64Iso:85,p64Melt:48,p64Ash:.05,p64Phen:.5,p64A290:190,p64A228:326,p64Pb:2,p64As:3,p64Fe:5,...x})
const hold64=x=>add64(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold64({}));assert(!add64({}).energy);assert.equal(add64({claim:true}).energy,255)
for(let x of [{p64Pure:false},{p64Food:true},{p64Identity:false},{p64Label:false},{p64Matrix:false},{claim:true},{p64Free:true,p64Proof:true,sodium:5.01},{p64SF:true,p64Proof:true,sugar:.501},{p64Assay:98.49},{p64Iso:84.99},{p64Iso:99},{p64Melt:47.99},{p64Melt:63.01},{p64Ash:.051},{p64Phen:.51},{p64A290:189},{p64A290:211},{p64A228:325},{p64A228:346},{p64Pb:2.01},{p64As:3.01},{p64Fe:5.01},{p64Mark:false},{p64Trade:true},{p64UV:false}])assert(hold64(x),JSON.stringify(x))
assert(!hold64({p64Free:true,p64SF:true,p64Proof:true,sodium:5,sugar:.5,added:0}))
const f64={p64Pure:false,p64Food:true,p64Cat:'outside',p64Use:true,p64Scope:true,p64Dose:100,p64Final:true,p64Yield:1000}

assert(!hold64({p64Melt:63,p64A290:210,p64A228:345,p64Trade:true,p64Docs:true}))
const use64={...f64,p64Class:true,p64BHT:0,p64PG:0,p64TB:0,p64Body:60,p64Daily:10,p64Background:0,p64Exposure:true,p64Comp:true}
for(let [j,max] of [100, 200, 175, 200, 200, 200, 200, 200, 200, 200, 200, 200, 400, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200].entries()){
 const i=j+12,limit=[13,24,28].includes(i)?max:max/10,k=({13:'Rasgulla',14:'Butter',21:'Potato',22:'White',28:'Vada',30:'Meat',31:'Meat'})[i]
 const o={...use64,p64Cat:String(i),p64Dose:limit,...(k?{['p64'+k]:true}:{})}
 assert(!hold64(o),JSON.stringify(add64(o).issues));assert(hold64({...o,p64Dose:limit+.001}))
 if(k)assert(hold64({...o,['p64'+k]:false}))
 if(![13,24,28,40].includes(i))assert(hold64({...o,p64BHT:i===14?2.51:.01}))
}
const bo64={...use64,p64Cat:'14',p64Butter:true,p64Dose:10,p64BHT:7.5,p64PG:2.5}
assert(!hold64(bo64));assert(hold64({...bo64,p64Excluded:true}));assert(hold64({...bo64,p64PG:2.51}));assert(hold64({...bo64,p64BHT:7.51,p64PG:0}))
const gum64={...use64,p64Cat:'24',p64Dose:300,p64Daily:100}
assert(!hold64(gum64));assert(hold64({...gum64,p64Background:.001}));assert(hold64({...gum64,p64Carry:true}))
assert(hold64({...use64,p64Cat:'22',p64Dose:10}));assert(hold64({...use64,p64Cat:'29',p64Dose:20,p64BHT:.1}));assert(hold64({...use64,p64Cat:'20',p64Dose:20,p64TB:.1}));assert(hold64({...use64,p64Cat:'26',p64Dose:20,p64PG:.1}))

console.log('64 BHA â€¢ composition, permissions, nutrition and claims passed')



const add65=x=>calc('Dodecyl gallate',{...sample,p65Pure:true,p65Identity:true,p65Label:true,p65Matrix:true,p65Mark:true,p65Assay:98.5,p65Water:.5,p65Ash:.05,p65Cl:100,p65Acid:.5,p65UV:300,p65Pb:2,p65As:3,...x})
const hold65=x=>add65(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold65({}));assert(!add65({}).energy);assert.equal(add65({claim:true}).energy,255)
for(let x of [{p65Pure:false},{p65Food:true},{p65Identity:false},{p65Label:false},{p65Matrix:false},{claim:true},{p65Free:true,p65Proof:true,sodium:5.01},{p65SF:true,p65Proof:true,sugar:.501},{p65Mark:false},{p65Trade:true},{p65Assay:98.49},{p65Assay:101},{p65Water:.501},{p65Ash:.051},{p65Cl:100.1},{p65Acid:.501},{p65UV:299.9},{p65UV:325.1},{p65Pb:2.01},{p65As:3.01},{p65As:null},{p65Pb:-1}])assert(hold65(x),JSON.stringify(x))
assert(!hold65({p65Free:true,p65SF:true,p65Proof:true,sodium:5,sugar:.5,added:0}))
const f65={p65Pure:false,p65Food:true,p65Cat:'outside',p65Use:true,p65Scope:true,p65Dose:100,p65Final:true,p65Yield:1000}

assert(!hold65({p65UV:325,p65Trade:true,p65Docs:true}))
const bo65={...f65,p65Cat:'butterOil',p65Milk:true,p65Class:true,p65Review:true,p65Exposure:true,p65Body:50,p65Daily:10,p65Background:.5,p65Oct:0,p65Eth:0,p65Comp:true,p65Moist:.4,p65FFA:.4,p65PV:.6,p65BR:40,p65RM:24,p65Pol:.5,fat:99.6,kcal:896.4,protein:0,carb:0,sugar:0,added:0,polyols:0,fibre:0,organic:0,ethanol:0,erythritol:0,mufa:25,pufa:4,omega3:1,omega6:3,sat:65}
assert(!hold65(bo65),JSON.stringify(add65(bo65).issues))
assert.equal(add65(bo65).intake,.03)
assert(add65(bo65).issues.some(t=>t.includes('No ADI')))
assert(!hold65({...bo65,p65Dose:60,p65Oct:30,p65Eth:10,p65Carry:true,p65Transfer:true}))
for(let z of [{p65Dose:100.001},{p65Oct:.01},{p65Eth:.01},{p65Eth:null},{p65Review:false},{p65Milk:false},{p65Carry:true},{p65Comp:false},{p65Cat:'ghee',p65Carry:true,p65Transfer:true},{p65Cat:'other'},{p65Cat:'amf'},{p65BR:39.9},{p65BR:44.01},{p65RM:23.9},{p65Pol:2.01},{p65Pol:.49},{p65Moist:.401},{p65PV:.61},{p65FFA:.41},{animal:false},{chol:null},{omega3:2},{mufa:null},{kcal:897},{p65Daily:0},{p65Background:null},{serving:0}])assert(hold65({...bo65,...z}),JSON.stringify(z))
const am65={...bo65,p65Cat:'amf',p65Moist:.1,p65FFA:.3,p65PV:.3,p65BR:44,p65Pol:2,fat:99.8,kcal:898.2}
assert(!hold65(am65))
for(let z of [{p65Moist:.101},{p65FFA:.301},{p65PV:.301},{fat:99.7,kcal:897.3}])assert(hold65({...am65,...z}))

console.log('65 Dodecyl gallate â€¢ composition, permissions, nutrition and claims passed')



const check66=o=>calc('Other foodgrains',{...sample,p66Water:16,p66FM:1,p66Min:0.25,p66Animal:0.1,p66Other:6,p66Weevil:10,p66Damage:5,p66Uric:100,p66Total:15,p66B1:10,p66Pb:0.2,p66Cu:30,p66As:1.1,p66Sn:250,p66Cd:0.1,p66Hg:1,p66Me:0.25,p66Mel:2.5,p66MRL31:0.01,p66MRL32:0.5,p66MRL33:1.5,p66MRL34:0.1,p66MRL35:0.1,p66MRL36:0.05,p66MRL37:2.0,p66MRL38:1.0,p66MRL39:0.2,p66MRL40:0.03,p66MRL41:4.0,p66MRL42:0.03,p66MRL43:0.02,p66MRL44:0.1,p66MRL45:0.05,p66MRL46:0.05,p66MRL47:7.0,p66MRL48:0.03,p66MRL49:0.05,p66Safety:true,p66Legal:true,p66Label:true,p66Lab:true,p66Residual:true,p66Scope:true,p66Raw:true,...o}), hold66=o=>check66(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold66({}),JSON.stringify(check66({}).issues))
for(let x of [{p66Water:16.0001},{p66FM:1.0001},{p66Min:0.2501},{p66Animal:0.10010000000000001},{p66Other:6.0001},{p66Weevil:10.0001},{p66Damage:5.0001},{p66Uric:100.0001},{p66Total:15.0001},{p66B1:10.0001},{p66Pb:0.2001},{p66Cu:30.0001},{p66As:1.1001},{p66Sn:250.0001},{p66Cd:0.10010000000000001},{p66Hg:1.0001},{p66Me:0.2501},{p66Mel:2.5001},{p66MRL31:0.0101},{p66MRL32:0.5001},{p66MRL33:1.5001},{p66MRL34:0.10010000000000001},{p66MRL35:0.10010000000000001},{p66MRL36:0.050100000000000006},{p66MRL37:2.0001},{p66MRL38:1.0001},{p66MRL39:0.2001},{p66MRL40:0.0301},{p66MRL41:4.0001},{p66MRL42:0.0301},{p66MRL43:0.0201},{p66MRL44:0.10010000000000001},{p66MRL45:0.050100000000000006},{p66MRL46:0.050100000000000006},{p66MRL47:7.0001},{p66MRL48:0.0301},{p66MRL49:0.050100000000000006},{p66Safety:false},{p66Legal:false},{p66Label:false},{p66Lab:false},{claim:true},{p66NF:true,p66Claim:true,sodium:5.01},{p66SF:true,p66Claim:true,sugar:.501},{voluntary:true,serving:0},{voluntary:true,kcal:256},{p66FM:.34},{p66Animal:null},{p66Min:-1},{p66Residual:false},{p66Excluded:true},{p66Scope:false},{p66B1:9,p66Total:8},{p66Hg:.1},{p66Rye:true,p66OTA:5.01},{p66Grinding:true,p66Clean:true},{p66Raw:false,serving:0}])assert(hold66(x),JSON.stringify(x))

assert(!check66({}).energy);assert.equal(check66({p66Raw:false}).energy,255)
assert(!hold66({p66Rye:true,p66OTA:5,p66FM:.35}))
assert(!hold66({p66Grinding:true,p66Clean:true,p66FM:0,p66Min:0,p66Animal:0,p66Other:0}))
assert(!hold66({p66SF:true,p66NF:true,p66Claim:true,sodium:5,sugar:.5,added:0}))

console.log('66 Other foodgrains â€¢ limits, evidence and nutrition tests passed')



const check67=o=>calc('Supari',{...sample,p67Water:7,p67Damage:12,p67Mould:3,p67Total:15,p67B1:10,p67Pb:2.5,p67Cu:30,p67As:1.1,p67Sn:250,p67Cd:1.5,p67Hg:1,p67Me:0.25,p67Mel:2.5,p67A13:80,p67A14:800,p67A15:265,p67A16:10000,p67A17:800,p67A18:200,p67A19:5000,p67A20:5000,p67A21:20000,p67A22:20000,p67A23:500,p67A24:1000,p67Test29:'0,0,0,0,0',p67Test30:'0,0,0,0,0',p67Test31:'0,0,0,0,0',p67Test32:'0,0,0,0,0',p67Test33:'0,0,0,0,0',p67Test34:'0,0,0,0,0',p67Test35:'0,0,0,0,0',p67Test36:'0,0,0,0,0',p67Safety:true,p67Legal:true,p67Label:true,p67Lab:true,animal:false,added:0,p67Whole:true,p67Id:true,p67Warn:true,p67Sul:true,p67Groups:true,p67Dried:true,p67Mal:8,p67Rows:true,...o}), hold67=o=>check67(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold67({}),JSON.stringify(check67({}).issues))
for(let x of [{p67Water:7.0001},{p67Damage:12.0001},{p67Mould:3.0001},{p67Total:15.0001},{p67B1:10.0001},{p67Pb:2.5001},{p67Cu:30.0001},{p67As:1.1001},{p67Sn:250.0001},{p67Cd:1.5001},{p67Hg:1.0001},{p67Me:0.2501},{p67Mel:2.5001},{p67A13:80.0001},{p67A14:800.0001},{p67A15:265.0001},{p67A16:10000.0001},{p67A17:800.0001},{p67A18:200.0001},{p67A19:5000.0001},{p67A20:5000.0001},{p67A21:20000.0001},{p67A22:20000.0001},{p67A23:500.0001},{p67A24:1000.0001},{p67Safety:false},{p67Legal:false},{p67Label:false},{p67Lab:false},{claim:true},{p67NF:true,p67Claim:true,sodium:5.01},{p67SF:true,p67Claim:true,sugar:.501},{voluntary:true,serving:0},{voluntary:true,kcal:256},{p67Cut:true},{p67Id:false},{p67Warn:false},{p67Bad:true},{p67Danger:true},{p67Sul:false,p67A24:10},{p67Dried:false},{p67Mal:8.01},{p67Groups:false},{p67Rows:false},{p67Hg:.2},{p67Total:9},{added:1},{animal:true}])assert(hold67(x),JSON.stringify(x))

assert(!hold67({p67Whole:false,p67Cut:true,p67Sul:false,p67A24:9.99}))
assert(!hold67({p67Dried:false,p67Fallback:true,p67Mal:.01}));assert(hold67({p67Dried:false,p67Fallback:true,p67Mal:.011}))
for(let i=0;i<8;i++){
 const key='p67Test'+(29+i),m=[40000,100,100,10][i],M=[100000,10000,1000,100][i],process=s=>check67({[key]:s}).issues.some(t=>t.startsWith('PROCESS'))
 assert(hold67({[key]:'0,0,,0,0'}))
 if(i<4){assert(!process([m,m,m,m,M].join(',')));assert(process([0,0,0,M,M].join(',')));assert(process([0,0,0,0,M+1].join(',')))}
 else assert(hold67({[key]:'0,0,0,0,1'}))
}

console.log('67 Supari â€¢ limits, evidence and nutrition tests passed')



const check68=o=>calc('Asafoetida',{...sample,p68Safety:true,p68Legal:true,p68Label:true,p68Lab:true,animal:false,added:0,p68Hing:true,p68Dry:true,p68Methods:true,p68Recipe:true,p68Scope:true,p68Spice:true,p68Ash:15,p68Acid:2.5,p68Alcohol:12,p68Starch:1,p68SO:0,p68Pb:10,p68As:5,p68Cu:30,p68Sn:250,p68Cd:1.5,p68Hg:1,p68Me:.25,p68Af:30,p68B1:15,p68Mel:2.5,p68Fallback:true,p68Max:.1,p68Res:.1,p68APC:'0,0,0,0,0',p68YM:'0,0,0,0,0',p68EB:'0,0,0,0,0',p68SA:'0,0,0,0,0',p68SRC:'0,0,0,0,0',p68BC:'0,0,0,0,0',p68Sal:'0,0,0,0,0',...o}), hold68=o=>check68(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold68({}),JSON.stringify(check68({}).issues))
for(let x of [{p68Safety:false},{p68Legal:false},{p68Label:false},{p68Lab:false},{claim:true},{p68NF:true,p68Claim:true,sodium:5.01},{p68SF:true,p68Claim:true,sugar:.501},{voluntary:true,serving:0},{voluntary:true,kcal:256}, {p68Ash:15.01},{p68Acid:2.51},{p68Ash:2},{p68Alcohol:11.99},{p68Starch:1.01},{p68Hingra:true},{p68Dry:false},{p68Foreign:true},{p68Recipe:false},{p68Scope:false},{p68Res:.101},{p68Codex:true},{p68Max:.2},{p68Sal:"0,0,0,1,0"},{p68Medic:true},{p68Pb:10.1},{p68Af:30.1},{p68B1:15.01},{p68Spice:false},{p68Add61:1}])assert(hold68(x),JSON.stringify(x))

assert(!check68({}).energy);assert.equal(check68({claim:true}).energy,255)
const hr68={p68Hing:false,p68Hingra:true,p68Ash:20,p68Acid:8,p68Alcohol:50}
assert(!hold68(hr68))
for(let z of [{p68Ash:20.01},{p68Acid:8.01},{p68Alcohol:49.9},{p68Starch:1.1}])assert(hold68({...hr68,...z}))
const comp68={p68Hing:false,p68Comp:true,p68Starch:55,p68Ash:10,p68Acid:1.5,p68Alcohol:5,p68Spice:false,p68Composite:true,p68Af:20,p68B1:10,p68Gluten:true,p68Declare:true}
assert(!hold68(comp68));assert.equal(check68(comp68).energy,255)
for(let z of [{p68Ash:10.1},{p68Acid:1.51},{p68Alcohol:4.99},{p68Af:20.01},{p68B1:10.01},{p68Declare:false},{serving:0}])assert(hold68({...comp68,...z}))
const ad68={...comp68,p68Use:true,p68Permit:true,p68Salt:1,p68Fat:10,p68SO:10,p68Sul:true,...Object.fromEntries([500,1999,5,5,70,32,5,1000,5,2000,150].map((v,i)=>['p68Add'+(61+i),v]))}
assert(!hold68(ad68),JSON.stringify(check68(ad68).issues))
for(let j=61;j<=71;j++)assert(hold68({...ad68,['p68Add'+j]:ad68['p68Add'+j]+.01}))
assert(hold68({...ad68,p68Sul:false}));assert(!hold68({...ad68,p68Sul:false,p68SO:9.99}));assert(hold68({...ad68,p68Permit:false}))
for(let [p,ms] of Object.entries({Dry:[1e6,1e4,100,100,100,1000],Extract:[1000,100,10,10,10,10],Wet:[1000,1000,100,10,10,10]})){
 const obj={p68Dry:false,['p68'+p]:true}
 assert(!hold68(obj));assert(hold68({...obj,p68Sal:'1,0,0,0,0'}))
 ms.forEach((m,i)=>{
 const k=['APC','YM','EB','SA','SRC','BC'][i],c=p==='Extract'&&i>=2?1:2
 const go=z=>({...obj,['p68'+k]:z.join(',')})
 const fail=z=>hold68(go(z))||check68(go(z)).issues.some(t=>t.startsWith('PROCESS'))
 assert(!fail(Array.from({length:5},(_,j)=>j<c?10*m:m)))
 assert(fail(Array.from({length:5},(_,j)=>j<=c?m+1:m)))
 assert(fail([m,m,m,m,10*m+1]));assert(hold68(go([0,0,0,0])))
 })
}
for(let [k,a,b] of [['Pest',.3,1],['Decon',6,14]])for(let d of [a-.01,a,b,b+.01])assert.equal(hold68({p68Irr:true,p68Rad:true,['p68'+k]:true,p68Dose:d}),d<a||d>b)

console.log('68 Asafoetida â€¢ limits, evidence and nutrition tests passed')



const add69=x=>calc('Aspartame',{...sample,p69Pure:true,p69Identity:true,p69Label:true,p69Matrix:true,p69Mark:true,p69Assay:98,p69Loss:4.3,p69Ash:.2,p69DKP:1,p69Pb:10,p69As:3,...x})
const hold69=x=>add69(x).issues.some(t=>t.startsWith('HOLD'))
assert(!hold69({}));assert(!add69({}).energy);assert.equal(add69({claim:true}).energy,255)
for(let x of [{p69Pure:false},{p69Food:true},{p69Identity:false},{p69Label:false},{p69Matrix:false},{claim:true},{p69Free:true,p69Proof:true,sodium:5.01},{p69SF:true,p69Proof:true,sugar:.501},{p69Assay:97.99},{p69Assay:102.01},{p69Loss:4.31},{p69Ash:.201},{p69DKP:1.01},{p69Pb:10.1},{p69As:3.1},{p69Contra:true},{p69Trade:true}])assert(hold69(x),JSON.stringify(x))
assert(!hold69({p69Free:true,p69SF:true,p69Proof:true,sodium:5,sugar:.5,added:0}))
const f69={p69Pure:false,p69Food:true,p69Cat:'outside',p69Use:true,p69Scope:true,p69Dose:100,p69Final:true,p69Yield:1000}

assert(!hold69({p69Assay:102}))
const use69={...f69,p69Comp:true,p69Box:true,p69Noncal:true,p69Height:1,p69Area:30,p69Body:50,p69Daily:10,p69Background:0,p69Exposure:true,p69Eq:0,p69Class:true,p69Prepared:true}
for(let [n,max] of [600, 6000, 1000, 2000, 1000, 1000, 1000, 1000, 1000, 3000, 1000, 300, 1000, 1000, 1000, 2000, 1000, 1000, 1000, 1000, 1000, 300, 1000, 1000, 1000, 2500, 1000, 3000, 1000, 3000, 3000, 10000, 3000, 3000, 10000, 1000, 1000, 200, 4000, 1700, 1700, 1700, 300, 300, 300, 1000, 3000, null, 2000, 350, 1200, 350, 200, 350, 600, 600, 600, 600, 600, 3000, 600, 600, 500].entries()){
 const i=n+7,k=({18:'Sweet',28:'Sweet',49:'Sweet',50:'Sweet',51:'Sweet',46:'Special',47:'Special',48:'Special',53:'Syrup',66:'Dispenser',67:'Ready',68:'Alcohol'})[i]
 const o={...use69,p69Cat:String(i),p69Dose:max||1,p69Dilution:5,...(k?{['p69'+k]:true}:{})}
 if(!max){assert(hold69(o));continue}
 assert(!hold69(o),i+' '+JSON.stringify(add69(o).issues))
 assert(hold69({...o,p69Dose:max+.01}))
 if(k)assert(hold69({...o,['p69'+k]:false}))
}
const dr69={...use69,p69Cat:'65',p69Dose:600,p69Daily:1000,p69Background:1400}
assert(!hold69(dr69));assert(hold69({...dr69,p69Background:1400.01}))
const mix69={...dr69,p69Salt:true,p69Eq:100,p69Basis:true,p69Dose:500,p69Both:true,p69Area:100,p69Height:1.5}
assert(!hold69(mix69));for(let v of [{p69Dose:500.1},{p69Height:1.49},{p69Basis:false},{p69Both:false},{p69Box:false},{p69Carry:true}])assert(hold69({...mix69,...v}))
assert(hold69({...dr69,p69Height:.99}));assert(hold69({...dr69,p69Area:30.1,p69Height:2.99}));assert(!hold69({...dr69,p69Area:30.1,p69Height:3}));assert(hold69({...mix69,p69Area:100.1,p69Height:2.99}));assert(!hold69({...dr69,p69Table:true}));assert(!add69({...dr69,p69Table:true}).energy);assert(hold69({...dr69,p69Table:true,p69Prepared:false}))
assert(!hold69({...use69,p69Cat:'39',p69Mint:true,p69Dose:10000}));assert(hold69({...use69,p69Cat:'39',p69Mint:true,p69Dose:10001}))
assert(hold69({...use69,p69Cat:'66',p69Dispenser:true,p69Dose:3000,p69Dilution:4.99}))

console.log('69 Aspartame â€¢ composition, permissions, nutrition and claims passed')



const check70=o=>calc('Bajra flour',{...sample,p70Safety:true,p70Legal:true,p70Label:true,p70Lab:true,p70Total:15,p70B1:10,p70RawPb:0.2,p70RawCd:0.1,p70Cu:30,p70As:1.1,p70Sn:250,p70Hg:1,p70Me:0.25,p70Mel:2.5,p70R48:0.01,p70R49:0.1,p70R50:0.01,p70R51:0.1,p70R52:0.03,p70R53:0.01,p70R54:0.2,p70R55:0.25,p70R56:0.05,p70R57:0.01,p70R59:0.01,p70R61:0.03,p70R62:0.01,p70R63:0.01,p70R64:1,p70R65:0.01,p70R66:0.01,p70R67:1,p70A14:200,p70A15:75,p70A16:2500,p70A17:300,p70A18:45,p70A19:2500,p70A20:300,p70A22:100,p70A25:3000,p70A28:2500,p70A29:5000,p70A30:500,p70A31:90,p70Metals:true,p70Panel:true,p70Id:true,p70Check:true,p70Form:true,p70Sul:true,animal:false,added:0,ethanol:0,organic:0,erythritol:0,polyols:0,p70Sieve:true,p70Dry:true,p70Factor:true,p70Water:13,p70Ash:.15,p70Crude:2.5,p70Acid:.25,p70Uric:100,protein:6.96,fat:6.09,mufa:1,pufa:2,omega3:.5,omega6:1,carb:65,sugar:1,kcal:350.65,...o}), hold70=o=>check70(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold70({}),JSON.stringify(check70({}).issues))
for(let x of [{p70Safety:false},{p70Legal:false},{p70Label:false},{p70Lab:false},{claim:true},{p70NF:true,p70Claim:true,sodium:5.01},{p70SF:true,p70Claim:true,sugar:.501},{voluntary:true,serving:0},{voluntary:true,kcal:256},{p70Total:15.0001},{p70B1:10.0001},{p70RawPb:0.2001},{p70RawCd:0.10010000000000001},{p70Cu:30.0001},{p70As:1.1001},{p70Sn:250.0001},{p70Hg:1.0001},{p70Me:0.2501},{p70Mel:2.5001},{p70R48:0.0101},{p70R49:0.10010000000000001},{p70R50:0.0101},{p70R51:0.10010000000000001},{p70R52:0.0301},{p70R53:0.0101},{p70R54:0.2001},{p70R55:0.2501},{p70R56:0.050100000000000006},{p70R57:0.0101},{p70R59:0.0101},{p70R61:0.0301},{p70R62:0.0101},{p70R63:0.0101},{p70R64:1.0001},{p70R65:0.0101},{p70R66:0.0101},{p70R67:1.0001},{p70A14:200.0001},{p70A15:75.0001},{p70A16:2500.0001},{p70A17:300.0001},{p70A18:45.0001},{p70A19:2500.0001},{p70A20:300.0001},{p70A22:100.0001},{p70A25:3000.0001},{p70A28:2500.0001},{p70A29:5000.0001},{p70A30:500.0001},{p70A31:90.0001},{p70Block:true},{p70Check:false},{p70Form:false},{p70Sul:false,p70A14:10},{p70Metals:false},{p70Panel:false},{p70Id:false},{p70Bad:true},{p70Hg:.1},{p70Total:9},{p70Rich:true,p70Claim:true},{p70GF:true,p70Print:true,p70Claim:true,p70Gluten:20},{p70GF:true,p70Print:true,p70Claim:true,p70Gluten:15,p70Shared:true},{p70Ash:.151},{p70Uric:100.1},{p70Crude:2.51},{p70Acid:.251},{p70Water:13.01},{protein:6.95,kcal:350.61},{fat:6.1,kcal:350.74},{p70Sieve:false},{p70Sieve:false,p70Inter:true},{p70Wet:true},{p70Factor:false}])assert(hold70(x),JSON.stringify(x))

assert(!hold70({p70Sul:false,p70A14:9.99}));assert(!hold70({p70GF:true,p70Print:true,p70Claim:true,p70Gluten:19.99,p70Shared:true,p70Statement:true}));assert(!hold70({p70Source:true,p70Claim:true}))

assert(!hold70({p70Sieve:false,p70Inter:true,p70Non:true}))
const w70={p70Dry:false,p70Wet:true,p70Ash:.1305,p70Crude:2.175,p70Acid:.2175}
assert(!hold70(w70));assert(hold70({...w70,p70Acid:.2176}))
assert(!hold70({p70Rich:true,p70Claim:true,fibre:6,kcal:354.65}))

console.log('70 Bajra flour â€¢ limits, evidence and nutrition tests passed')



const check71=o=>calc('Bakery margarine',{...sample,p71Safety:true,p71Legal:true,p71Label:true,p71Lab:true,p71Pb:0.1,p71As:0.1,p71Ni:1.5,p71Me:0.25,p71Cu:30,p71Cd:1.5,p71Sn:250,p71Hg:1,p71OilTotal:15,p71OilB:10,p71Total:20,p71B1:10,p71Mel:2.5,p71A22:0,p71A24:0,p71A25:0,p71A26:0,p71A28:0,p71A29:0,p71A30:0,p71A31:0,p71A32:0,p71A33:0,p71A34:0,p71A35:0,p71A40:0,p71A41:0,p71A45:0,p71A46:0,p71A47:0,p71A48:0,p71A49:0,p71A51:0,p71A52:0,p71A53:0,p71A54:0,p71A55:0,p71A56:0,p71A57:0,p71Id:true,p71Arg:true,p71Carr:true,p71Scope:true,p71Groups:true,p71Moist:16,p71Salt:2.5,p71Vit:30,p71Red:2,p71TFA:2,p71RBO:30,p71Unsap:2,p71FFA:true,p71Oleic:.25,animal:false,fat:80,sat:30,mufa:30,pufa:16,omega3:2,omega6:10,trans:1.6,protein:0,carb:0,sugar:0,added:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,kcal:720,sodium:990,...o}), hold71=o=>check71(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold71({}),JSON.stringify(check71({}).issues))
for(let x of [{p71Pb:0.10010000000000001},{p71As:0.10010000000000001},{p71Ni:1.5001},{p71Me:0.2501},{p71Cu:30.0001},{p71Cd:1.5001},{p71Sn:250.0001},{p71Hg:1.0001},{p71OilTotal:15.0001},{p71OilB:10.0001},{p71Total:20.0001},{p71B1:10.0001},{p71Mel:2.5001},{p71Moist:16.01},{p71Moist:11.99},{p71Salt:2.51},{p71Vit:29.9},{p71Red:1.99},{p71Carr:false},{p71Bad:true},{p71Arg:false},{p71TFA:2.01,trans:1.608},{trans:2},{p71RBO:30,p71Rice:true,p71Unsap:2.01},{p71RBO:30.01},{p71Unsap:2.51,p71RBO:31,p71Rice:true},{p71FFA:false},{p71Oleic:.251},{p71AV:true,p71Acid:.51},{p71Hg:.1},{p71OilTotal:9},{p71Total:9},{p71Solvent:true,p71Sol:true,p71Hex:5.01},{p71Down:true,p71DF:10,p71DT:.201},{p71A25:80,p71A29:81},{p71A55:5000,p71A56:5001},{p71A34:1},{p71A48:1},{p71A49:1},{p71A46:1},{p71A35:500,p71A41:501},{p71Trade:true},{omega6:15},{omega3:null},{mufa:null},{fat:79.99,kcal:719.91,trans:1.5998},{p71Claim:true,p71TF:true,p71Oil:true,trans:1,p71TFA:1.25}])assert(hold71(x),JSON.stringify(x))

assert(!hold71({p71Trade:true,p71Docs:true,p71Moist:12,p71FFA:false,p71AV:true,p71Acid:.5,p71RBO:30.01,p71Rice:true,p71Unsap:2.5,p71Solvent:true,p71Sol:true,p71Hex:5,p71Down:true,p71DF:10,p71DT:.2}))
assert(!hold71({p71A25:80,p71A29:80,p71A35:500,p71A41:500,p71A55:5000,p71A56:5000}))
for(let [j,m] of Object.entries({"22": 200, "24": 500, "25": 200, "26": 200, "28": 1000, "29": 200, "30": 100, "31": 10000, "32": 20000, "33": 10000, "34": 10000, "35": 1000, "40": 50, "41": 1000, "45": 300, "46": 200, "47": 2200, "48": 10, "49": 5000, "51": 100, "52": 10000, "53": 5000, "54": 200, "55": 10000, "56": 10000, "57": 5000})){
 const val=[22,25,26,29,51].includes(+j)?m*.8:m
 const o={p71Bake:true,p71Fry:true,p71Lauric:true,['p71A'+j]:val}
 assert(!hold71(o),j+JSON.stringify(check71(o).issues));assert(hold71({...o,['p71A'+j]:val+.01}))
}

console.log('71 Bakery margarine â€¢ limits, evidence and nutrition tests passed')



const check72=o=>calc('Shortening',{...sample,p72Safety:true,p72Legal:true,p72Label:true,p72Lab:true,p72Sal:10,p72RBO:100,p72Moist:0.25,p72Acid:0.6,p72Vol:12,p72Pb:0.5,p72As:1.1,p72Ni:1.5,p72Me:0.25,p72Cu:30,p72Cd:1.5,p72Sn:250,p72Hg:1,p72OilTotal:15,p72OilB:10,p72Total:20,p72B1:10,p72Mel:2.5,p72A21:200,p72A23:500,p72A24:200,p72A25:200,p72A28:1000,p72A29:200,p72A31:200,p72A32:100,p72A33:100,p72A34:10,p72A35:1000,p72A36:0,p72A37:10000,p72A38:0,p72A39:10000,p72A41:200,p72A42:10000,p72A44:5000,p72A21:0,p72A23:0,p72A24:0,p72A25:0,p72A28:0,p72A29:0,p72A31:0,p72A32:0,p72A33:0,p72A34:0,p72A35:0,p72A36:0,p72A37:0,p72A38:0,p72A39:0,p72A41:0,p72A42:0,p72A44:0,p72As:.1,p72RBO:30,p72Id:true,p72Arg:true,p72Carr:true,p72Scope:true,p72Groups:true,p72Vit:25,p72Red:2,p72Unsap:2,p72Composite:true,p72Gas:true,p72Inert:true,animal:false,fat:99.75,sat:40,mufa:35,pufa:20,omega3:2,omega6:15,trans:2,protein:0,carb:0,sugar:0,added:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,kcal:897.75,sodium:0,...o}), hold72=o=>check72(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold72({}),JSON.stringify(check72({}).issues))
for(let x of [{p72Sal:10.0001},{p72RBO:100.0001},{p72Moist:0.2501},{p72Acid:0.6001},{p72Vol:12.0001},{p72Pb:0.5001},{p72As:1.1001},{p72Ni:1.5001},{p72Me:0.2501},{p72Cu:30.0001},{p72Cd:1.5001},{p72Sn:250.0001},{p72Hg:1.0001},{p72OilTotal:15.0001},{p72OilB:10.0001},{p72Total:20.0001},{p72B1:10.0001},{p72Mel:2.5001},{p72A21:200.0001},{p72A23:500.0001},{p72A24:200.0001},{p72A25:200.0001},{p72A28:1000.0001},{p72A29:200.0001},{p72A31:200.0001},{p72A32:100.0001},{p72A33:100.0001},{p72A34:10.0001},{p72A35:1000.0001},{p72A36:0.0001},{p72A37:10000.0001},{p72A38:0.0001},{p72A39:10000.0001},{p72A41:200.0001},{p72A42:10000.0001},{p72A44:5000.0001},{p72As:.101},{p72Red:1.99},{p72Vit:24.99},{p72Carr:false},{p72Id:false},{p72Bad:true},{p72Arg:false},{p72Inert:false},{p72Gas:false},{p72Vol:0},{p72RBO:30.01},{p72Unsap:2.01},{p72Phys:true,p72Rice:true,p72Ory:.299},{p72Phys:true,p72RBO:23,p72Rice:true,p72Ory:1},{p72RBO:35,p72Rice:true,p72Unsap:2.51},{p72Solvent:true,p72Sol:true,p72Hex:5.01},{p72Down:true,p72DF:10,p72DT:.201},{p72Trade:true},{p72Composite:false},{p72A24:100,p72A21:99.51},{p72A32:50,p72A33:51},{p72A35:1},{p72OilTotal:9},{p72Total:9},{p72Me:.2,p72Hg:.1},{omega6:19},{mufa:null},{trans:2.01},{kcal:898},{p72Claim:true,p72TF:true,trans:1}])assert(hold72(x),JSON.stringify(x))

assert(!hold72({p72Phys:true,p72Rice:true,p72RBO:35,p72Ory:.35,p72Unsap:4,p72Solvent:true,p72Sol:true,p72Hex:5,p72Down:true,p72DF:10,p72DT:.2}))
assert(!hold72({p72Gas:false,p72Vol:0,p72RBO:30.01,p72Rice:true,p72Unsap:2.5,p72Trade:true,p72Docs:true,p72Composite:false,p72Total:15,p72Claim:true,p72TF:true,trans:.99,p72A32:50,p72A33:50,p72A24:100,p72A21:99.5}))
for(let [j,m] of Object.entries({"21": 200, "23": 500, "24": 200, "25": 200, "28": 1000, "29": 200, "31": 200, "32": 100, "33": 100, "34": 10, "35": 1000, "36": 0, "37": 10000, "38": 0, "39": 10000, "41": 200, "42": 10000, "44": 5000}))if(+j!==35)assert(!hold72({['p72A'+j]:[21,24,25,29].includes(+j)?199.5:m}),j)

console.log('72 Shortening â€¢ limits, evidence and nutrition tests passed')



const check73=o=>calc('Baking powder',{...sample,p73Safety:true,p73Legal:true,p73Label:true,p73Lab:true,p73Sil:10,p73Pb:10,p73Cu:30,p73As:1.1,p73Sn:250,p73Cd:1.5,p73Hg:1,p73Me:0.25,p73Mel:2.5,p73Powder:true,p73Fine:true,p73List:true,p73Mark:true,p73Matrix:true,p73Moist:4.99,p73Gas:10,p73Base:30,p73Acids:40,p73Carrier:30,sodium:8300,...o}), hold73=o=>check73(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold73({}),JSON.stringify(check73({}).issues))
for(let x of [{p73Sil:10.0001},{p73Pb:10.0001},{p73Cu:30.0001},{p73As:1.1001},{p73Sn:250.0001},{p73Cd:1.5001},{p73Hg:1.0001},{p73Me:0.2501},{p73Mel:2.5001},{p73Base:0,p73Carrier:60},{p73Acids:5,p73Carrier:65},{p73Carrier:29},{p73Gas:9.99},{p73Moist:5},{p73Gas:null},{p73Fine:false},{p73Conflict:true},{p73Mark:false},{p73Trade:true},{p73Matrix:false},{p73Hg:.2},{p73Food:true},{p73Powder:false},{p73Cereal:true,p73Total:15.1,p73B1:10},{p73Cereal:true,p73B1:10.01,p73Total:15},{p73Cereal:true,p73Total:9,p73B1:10},{p73Limited:true,p73Ratio:1.01},{claim:true},{voluntary:true},{voluntary:true,p73Sodium:true,sodium:100},{p73Sodium:true,p73Claim:true,p73NF:true,sodium:5},{p73Powder:false,p73Food:true,p73Sodium:true}])assert(hold73(x),JSON.stringify(x))

assert.equal(check73({}).energy,null)
assert(!hold73({p73Cereal:true,p73Total:15,p73B1:10,p73Trade:true,p73Docs:true,p73Conflict:true,p73Resolved:true,p73Limited:true,p73Ratio:1}))
assert(!hold73({claim:true,p73Claim:true,p73Sodium:true}))
assert.equal(check73({voluntary:true,p73Sodium:true}).portions.sodium,2075)
const food73={p73Powder:false,p73Food:true,p73Use:true,p73Yield:1000,p73Dose:10,p73Sodium:true,sodium:90}
assert(!hold73(food73))
for(let z of [{p73Dose:0},{p73Yield:99},{p73Use:false},{kcal:254},{p73Claim:true,p73NF:true},{serving:0},{p73Sodium:false}])assert(hold73({...food73,...z}))

console.log('73 Baking powder â€¢ limits, evidence and nutrition tests passed')



const check74=o=>calc('Bamboo wine',{...sample,p74Extract:50,p74Vol:1.2,p74Total:10,p74Meth:250,p74Est:0.2,p74Ald:1,p74As:0.25,p74Cd:0.01,p74Cu:5,p74Fe:5,p74Pb:0.2,p74OTA:20,p74Me:0.25,p74Hg:1,p74Agar:100,p74HCN:5,p74Hyp:1,p74Saf:10,p74Mel:2.5,p74A31:1000,p74A32:200,p74A33:1000,p74A34:1000,p74A35:600,p74A36:5000,p74A37:250,p74A38:300,p74A39:200,p74A40:300,p74A41:500,p74A42:200,p74A31:0,p74A32:0,p74A33:0,p74A34:0,p74A35:0,p74A36:0,p74A37:0,p74A38:0,p74A39:0,p74A40:0,p74A41:0,p74A42:0,p74Id:true,p74Safe:true,p74Sugar:true,p74Col:true,p74Path:true,p74Paste:true,p74Use:true,p74Label:true,p74ABV:8,p74Dec:7.5,p74Size:200,p74Warn:1.5,p74Sn:250,p74SugarPct:15,p74Jag:5,density:1,unit:"ml",...o}), hold74=o=>check74(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold74({}),JSON.stringify(check74({}).issues))
for(let x of [{p74Extract:50.0001},{p74Vol:1.2001},{p74Total:10.0001},{p74Meth:250.0001},{p74Est:0.2001},{p74Ald:1.0001},{p74As:0.2501},{p74Cd:0.0101},{p74Cu:5.0001},{p74Fe:5.0001},{p74Pb:0.2001},{p74OTA:20.0001},{p74Me:0.2501},{p74Hg:1.0001},{p74Agar:100.0001},{p74HCN:5.0001},{p74Hyp:1.0001},{p74Saf:10.0001},{p74Mel:2.5001},{p74A31:1000.0001},{p74A32:200.0001},{p74A33:1000.0001},{p74A34:1000.0001},{p74A35:600.0001},{p74A36:5000.0001},{p74A37:250.0001},{p74A38:300.0001},{p74A39:200.0001},{p74A40:300.0001},{p74A41:500.0001},{p74A42:200.0001},{p74Bulk:true},{p74Id:false},{p74Water:true},{p74Jag:5.01},{p74Sn:250.1},{p74Can:true},{p74Hg:.2},{p74Col:false},{p74Path:false},{p74Paste:false},{p74Pres:true},{p74ABV:8.01,p74Dec:8},{p74ABV:1.49,p74Dec:1.5},{p74Dec:7.49},{p74Size:201},{p74Warn:1.49},{p74A31:1,p74ABV:7,p74Dec:7},{p74A37:1},{p74A32:1,p74A35:1},{p74A41:250,p74A39:101},{p74A42:10},{p74A42:10.01,p74Allergy:true},{p74A42:9.9,density:1.02},{density:0},{p74Fin:true},{p74Drink:true,p74Drinks:1.4},{p74Vintage:true,p74VintagePct:84.99},{claim:true},{other:true},{showEnergy:true},{voluntary:true}])assert(hold74(x),JSON.stringify(x))

assert(!hold74({p74ABV:1.5,p74Dec:2,p74Water:true,p74Authority:true,p74Can:true,p74Sn:150,p74Size:201,p74Warn:3,p74Fin:true,p74Mark:true,p74Vintage:true,p74VintagePct:85}))
assert(!hold74({p74A42:10,p74Allergy:true,p74Drink:true,p74Drinks:1.3}))
assert(!hold74({p74A42:9.9,density:1.02,p74Wine:true}))
assert(!hold74({p74A31:500,p74A41:250,p74ABV:6.99,p74Dec:7,p74Paste:false,p74Pres:true}))
const energy74={showEnergy:true,p74Energy:true,ethanol:6.312,protein:0,carb:2,fat:0,organic:0,fibre:0,polyols:0,erythritol:0,kcal:52.184}
assert(!hold74(energy74));assert(hold74({...energy74,kcal:44.184}));assert(hold74({...energy74,ethanol:6,kcal:50}))
for(let [j,m] of Object.entries({"31": 1000, "32": 200, "33": 1000, "34": 1000, "35": 600, "36": 5000, "37": 250, "38": 300, "39": 200, "40": 300, "41": 500, "42": 200}))assert(!hold74({['p74A'+j]:m,p74ABV:6.9,p74Dec:7,p74ND:true,p74Wine:true,p74Allergy:true}),j)

console.log('74 Bamboo wine â€¢ limits, evidence and nutrition tests passed')


assert.deepEqual(check74(energy74).rda,{});assert.deepEqual(check74(energy74).portions,{});assert(Math.abs(check74(energy74).energy-52.184)<1e-9)


const check75=o=>calc('Barley Water',{...sample,p75Safety:true,p75Legal:true,p75Label:true,p75Lab:true,p75Acid:2.5,p75As:0.5,p75Cu:20,p75Pb:0.5,p75Cd:1.5,p75Hg:1,p75Me:0.25,p75Saf:10,p75Mel:2.5,p75Total:20,p75B1:10,p75A6:0,p75A7:0,p75A8:0,p75A10:0,p75A11:0,p75A12:0,p75A13:0,p75A14:0,p75A15:0,p75A16:0,p75A17:0,p75A18:0,p75A19:0,p75A20:0,p75A21:0,p75A22:0,p75A23:0,p75A24:0,p75A25:0,p75A26:0,p75A27:0,p75A28:0,p75A29:0,p75A30:0,p75A31:0,p75A32:0,p75A33:0,p75A34:0,p75A35:0,p75A36:0,p75A37:0,p75A38:0,p75A39:0,p75A41:0,p75A42:0,p75A43:0,p75A44:0,p75A45:0,p75A46:0,p75A47:0,p75A49:0,p75A50:0,p75A51:0,p75A52:0,p75A54:0,p75A55:0,p75A56:0,p75A57:0,p75A58:0,p75A59:0,p75A60:0,p75A61:0,p75A62:0,p75A63:0,p75A64:0,p75A65:0,p75A66:0,p75A67:0,p75Id:true,p75Barley:true,p75Docs:true,p75Rigid:true,p75Capacity:100,p75Fill:90,p75Juice:25,p75TSS:30,p75Starch:.25,p75PH:3.5,p75Dil:4,p75Scope:true,p75Sn:250,p75Micro:true,p75Hyg:true,p75MB:1,p75Group:true,p75SaltK:0,p75SaltA:0,unit:"ml",density:1.25,...o}), hold75=o=>check75(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold75({}),JSON.stringify(check75({}).issues))
for(let x of [{p75Acid:2.5001},{p75As:0.5001},{p75Cu:20.0001},{p75Pb:0.5001},{p75Cd:1.5001},{p75Hg:1.0001},{p75Me:0.2501},{p75Saf:10.0001},{p75Mel:2.5001},{p75Total:20.0001},{p75B1:10.0001},{p75Juice:24.99},{p75Starch:.249},{p75TSS:29.99},{p75Fill:89.99},{p75Id:false},{p75Barley:false},{p75Can:true},{p75Apple:true,p75Pat:51},{p75Stone:true,p75HCN:5.1},{p75Grain:true,p75OTA:5.1,p75DON:1000},{p75Hg:.1},{p75Dil:1},{p75A11:601},{p75A11:300,p75A41:1001},{p75A42:10},{p75A62:1},{p75A52:1},{p75A12:1},{p75A7:1},{p75A10:600,p75SaltA:1,p75SaltK:1,p75Salt:true,p75Sweet:true},{p75MB:4},{p75MB:2,p75Ex:true,p75PH:4.4},{p75Ex:true},{p75No:true},{density:0},{kcal:256},{claim:true},{p75NF:true,p75Claim:true},{p75SF:true,p75Claim:true}])assert(hold75(x),JSON.stringify(x))

assert(!hold75({p75MB:2,p75PH:4.39,p75Ex:true,p75A11:1000,p75Apple:true,p75Pat:50,p75Grain:true,p75OTA:5,p75DON:1000,p75Stone:true,p75HCN:5}))
assert(!hold75({p75A11:300,p75A41:1000,p75MB:4,p75Ret:true,p75Can:true,p75Sn:150}))
assert(!hold75({p75A7:500,p75A10:500,p75SaltA:100,p75SaltK:100,p75Salt:true,p75Sweet:true,p75A42:10,p75Allergy:true}))
for(const [j,m] of Object.entries({"6": 1000, "7": 600, "8": 100, "10": 600, "11": 600, "12": 200, "13": 100, "14": 100, "15": 300, "16": 200, "17": 5000, "18": 50000, "19": 200, "20": 2000, "21": 500, "22": 5000, "23": 200, "24": 100, "25": 150, "26": 300, "27": 500, "28": 100, "29": 100, "30": 200, "31": 33, "32": 1000, "33": 500, "34": 20, "35": 1000, "36": 100, "37": 1000, "38": 500, "39": 50, "41": 500, "42": 70, "43": 20, "44": 500, "45": 200, "46": 300, "47": 100, "49": 100, "50": 100, "51": 50, "52": 250, "54": 100, "55": 200, "56": 500, "57": 100, "58": 1000, "59": 200, "60": 100, "61": 800, "62": 5, "63": 10, "64": 50, "65": 500, "66": 50, "67": 300})){
 const max=[8, 15, 18, 22, 26, 32, 33, 34, 41, 42, 46, 57, 64, 67].includes(+j)?4*m:[6, 37, 58].includes(+j)?.08*m:m;
 const z={p75Allergy:true,p75Flavour:true,p75Canth:true,p75ND:true,p75Meth:200,p75Sweet:true,['p75A'+j]:max}
 assert(!hold75(z),j+JSON.stringify(check75(z).issues));assert(hold75({...z,['p75A'+j]:max+.01}),j)
}

console.log('75 Barley Water â€¢ limits, evidence and nutrition tests passed')



const check76=o=>calc('Basmati Rice',{...sample,p76Safety:true,p76Legal:true,p76Label:true,p76Lab:true,p76Moist:14,p76Org:1,p76Inorg:0.1,p76Other:15,p76Red:3.5,p76Frag:5,p76Damage:1,p76Amy:25,p76ASV:7,p76Uric:100,p76Pb:0.2,p76Cu:30,p76As:1.1,p76Sn:250,p76Hg:1,p76Me:0.25,p76Mel:2.5,p76Af:15,p76B1:10,p76Type:1,p76Id:true,p76Scope:true,p76Length:7,p76LB:3.5,p76Cook:12,p76Volume:3.51,p76Breadth:2,p76Elong:1.7,p76Paddy:.8,p76Green:6,p76Chalk:7,p76Cd:1.5,p76Residual:true,animal:false,added:0,...o}), hold76=o=>check76(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold76({}),JSON.stringify(check76({}).issues))
for(let x of [{p76Moist:14.0001},{p76Org:1.0001},{p76Inorg:0.10010000000000001},{p76Other:15.0001},{p76Red:3.5001},{p76Frag:5.0001},{p76Damage:1.0001},{p76Amy:25.0001},{p76ASV:7.0001},{p76Uric:100.0001},{p76Pb:0.2001},{p76Cu:30.0001},{p76As:1.1001},{p76Sn:250.0001},{p76Hg:1.0001},{p76Me:0.2501},{p76Mel:2.5001},{p76Af:15.0001},{p76B1:10.0001},{p76Length:6.99},{p76LB:3.49},{p76Cook:11.99},{p76Volume:3.5},{p76Breadth:2.01},{p76Elong:1.69},{p76Paddy:.81},{p76Amy:19.9},{p76ASV:3.99},{p76Bad:true},{p76PCR:true},{p76Broken:true},{p76Cd:1.51},{p76B1:10,p76Af:9},{p76Default:true,p76Value:.011,p76Basis:true,p76LOQ:.001},{p76MRL:true,p76Row:93,p76Basis:true,p76Value:.01,p76LOQ:.01},{p76Ex:true,claim:true},{added:1},{p76Trade:true},{kcal:256}])assert(hold76(x),JSON.stringify(x))

assert(!hold76({p76Broken:true,p76Grade:5,p76Prom:true,p76Length:null,p76Volume:0,p76ASV:4,p76Amy:20}))
assert(hold76({p76Broken:true,p76Grade:5,p76Prom:true,p76Frag:5.01}))
assert(!hold76({p76Default:true,p76Basis:true,p76LOQ:.01,p76Value:.01}))
assert(!check76({p76Ex:true}).energy);assert.equal(check76({p76Ex:true,claim:true,p76Claim:true}).energy,255)
const mill76={p76Type:2,p76Green:0,p76Length:6.61,p76Paddy:.3,p76Residual:false,p76Pol:true,p76Cd:.4}
assert(!hold76(mill76))
for(let o of [{p76Cd:.401},{p76Green:.01},{p76Length:6.6},{p76Paddy:.31}])assert(hold76({...mill76,...o}))
for(const t of [3,4]){
 let o={...(t===4?mill76:{}),p76Type:t,p76Thermal:true,p76Chalk:5-t,p76Elong:1.5,p76Paddy:.3}
 assert(!hold76(o))
 for(let z of [{p76Chalk:5.01-t},{p76Elong:1.49},{p76Thermal:false},{p76Ex:true},{p76Default:true,p76Basis:true,p76LOQ:.01,p76Value:0}])assert(hold76({...o,...z}))
}
for(let [j,[form,max]] of Object.entries({"92": ["rice", 0.1, false], "93": ["milled", 0.01, false], "94": ["rice", 1.0, false], "95": ["rice", 0.01, false], "96": ["rice", 0.1, false], "97": ["rice", 0.02, true], "98": ["rice", 0.03, true], "99": ["rice", 0.05, false], "100": ["group", 0.5, false], "101": ["milled", 0.1, false], "102": ["rice", 0.01, false], "103": ["rice", 0.05, false], "104": ["rice", 0.05, false], "105": ["rice", 0.05, false], "106": ["rice", 0.05, false], "107": ["rice", 0.3, false], "108": ["milled", 0.01, false], "109": ["rice", 2.5, false], "110": ["rice", 2.0, false], "111": ["milled", 0.1, false], "112": ["rice", 2.0, true], "113": ["group", 0.1, false], "114": ["milled", 0.03, false], "115": ["rice", 0.2, false], "116": ["rice", 0.1, true], "117": ["rice", 1.0, false], "118": ["rice", 0.5, false], "119": ["rice", 0.4, false], "120": ["rice", 0.01, false], "121": ["rice", 0.5, false], "122": ["group", 0.05, false], "123": ["milled", 0.01, false], "124": ["rice", 0.5, false], "125": ["rice", 0.03, true], "126": ["rice", 0.05, false], "127": ["rice", 0.01, false], "128": ["rice", null, false], "129": ["paddy", null, false], "130": ["paddy", null, false], "131": ["rice", 0.5, false], "132": ["rice", 2.0, false], "133": ["group", 2.0, false], "134": ["milled", 0.2, false], "135": ["rice", 2.0, false], "136": ["rice", 7.0, false], "137": ["milled", 0.25, false], "138": ["rice", 0.01, false], "139": ["rice", 8.0, false], "140": ["milled", 0.05, false], "141": ["rice", 0.5, true], "142": ["rice", 0.02, false], "143": ["rice", 0.05, true], "144": ["group", 0.03, false], "145": ["milled", 0.01, false], "146": ["rice", 0.01, false], "147": ["rice", 0.01, false], "148": ["rice", 0.01, false], "149": ["rice", 0.02, true], "150": ["rice", 0.03, true], "151": ["rice", 0.01, false], "152": ["rice", 0.05, true], "153": ["rice", 0.1, false], "154": ["rice", 0.05, false], "155": ["rice", 0.01, false], "156": ["rice", 0.01, false], "157": ["rice", 0.02, false], "158": ["rice", 0.05, false], "159": ["rice", 0.05, false], "160": ["rice", 0.2, false], "161": ["rice", 10.0, false], "162": ["rice", 0.1, false], "163": ["rice", 0.05, false], "164": ["rice", 1.0, false], "165": ["milled", 1.0, false], "166": ["rice", 0.05, false], "167": ["rice", 0.01, false], "168": ["rice", 0.01, false], "169": ["group", 0.03, false], "170": ["milled", 0.01, false], "171": ["paddy", 0.1, false], "172": ["rice", 0.1, false], "173": ["rice", 0.03, false], "174": ["rice", 0.05, false], "175": ["milled", 0.03, false], "176": ["rice", 0.01, false], "177": ["rice", 0.05, false], "178": ["rice", 0.1, true], "179": ["group", 0.05, false], "180": ["milled", 0.01, false], "181": ["group", 0.05, false], "182": ["milled", 0.01, false], "183": ["rice", 0.05, true], "184": ["rice", 0.05, false], "185": ["rice", 0.5, false], "186": ["rice", 0.05, false], "187": ["rice", 0.05, false], "188": ["rice", 0.02, true], "189": ["rice", 0.01, false], "190": ["rice", 0.01, true], "191": ["rice", 0.01, false], "192": ["rice", 1.5, false], "193": ["rice", 0.02, false], "194": ["rice", 0.05, false], "195": ["rice", 0.02, false], "196": ["group", 0.03, false], "197": ["milled", 0.01, false], "198": ["group", 0.05, false], "199": ["milled", 0.01, false], "200": ["rice", 0.6, false], "201": ["rice", 3.0, false], "202": ["rice", 0.01, false], "203": ["rice", 0.05, true], "204": ["rice", 0.01, true], "205": ["rice", 0.05, true], "206": ["rice", 0.02, true], "207": ["rice", 5.0, false], "208": ["rice", 0.01, true], "209": ["group", 0.2, false], "210": ["group", 4.0, false], "211": ["group", 0.02, false], "212": ["group", 0.1, false]})){
 const z={...mill76,p76MRL:true,p76Basis:true,p76Row:+j,p76Value:max??30,p76LOQ:.001}
 assert.equal(hold76(z),form==='paddy',j)
 assert(hold76({...z,p76Value:z.p76Value+.001}))
 assert(hold76({...z,p76LOQ:z.p76Value+.001}))
}

console.log('76 Basmati Rice â€¢ limits, evidence and nutrition tests passed')



const check77=o=>calc('Bean',{...sample,p77Safety:true,p77Legal:true,p77Label:true,p77Lab:true,p77Serious:1,p77Slight:7,p77Broken:3,p77Other:2,p77Disc:3,p77Uric:100,p77Pb:0.2,p77Cd:0.1,p77Cu:30,p77As:1.1,p77Sn:250,p77Hg:1,p77Me:0.25,p77Mel:2.5,p77Af:15,p77B1:10,p77Id:true,p77Coat:true,p77Whole:true,p77Scope:true,p77Moist:14,p77FM:1,p77Mineral:.25,p77Animal:.1,p77SO:9.99,animal:false,added:0,...o}), hold77=o=>check77(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold77({}),JSON.stringify(check77({}).issues))
for(let x of [{p77Serious:1.0001},{p77Slight:7.0001},{p77Broken:3.0001},{p77Other:2.0001},{p77Disc:3.0001},{p77Uric:100.0001},{p77Pb:0.2001},{p77Cd:0.10010000000000001},{p77Cu:30.0001},{p77As:1.1001},{p77Sn:250.0001},{p77Hg:1.0001},{p77Me:0.2501},{p77Mel:2.5001},{p77Af:15.0001},{p77B1:10.0001},{p77Moist:14.01},{p77Bare:true},{p77Coat:false},{p77Split:true},{p77Bad:true},{p77FM:1.01},{p77Mineral:.251},{p77Animal:.101},{p77FM:.34},{p77Slight:2.99},{p77Input:true},{p77Trade:true},{p77Mix:true},{p77SO:10},{p77Af:9},{p77Hg:.1},{p77Ex:true,p77Minimal:true},{p77Ex:true,p77Mix:true,p77Blend:true},{p77PS:true,p77Claim:true,p77RDA:101},{p77FH:true,p77Claim:true},{p77Minimal:true,p77FS:true},{claim:true},{kcal:256},{added:1},{p77SF:true,p77Claim:true},{p77NF:true,p77Claim:true}])assert(hold77(x),JSON.stringify(x))

const bare77={p77Coat:false,p77Bare:true,p77Whole:false,p77Split:true,p77Moist:12}
assert(!hold77(bare77));assert(hold77({...bare77,p77Moist:12.01}));assert(hold77({...bare77,p77Ex:true}))
const raw77={p77Input:true,p77Trade:true,p77Docs:true,p77FM:3,p77Mineral:.4,p77Animal:.1}
assert(!hold77(raw77));assert(hold77({...raw77,p77FM:3.01}));assert(hold77({...raw77,p77Animal:.11}));assert(hold77({...raw77,...bare77}))
assert(!hold77({p77SO:10,p77Allergy:true,p77Mix:true,p77Blend:true}))
assert.equal(check77({...bare77,p77Minimal:true}).energy,null)
assert.equal(check77({p77Ex:true,p77Claim:true,p77PS:true,p77RDA:100}).energy,255)
assert(!hold77({p77Claim:true,p77PH:true,p77RDA:50,p77FH:true,fibre:6,kcal:259}))
assert(!hold77({p77Claim:true,p77FS:true,fibre:3,kcal:253}))
assert(hold77({p77Claim:true,p77FS:true,fibre:2.99,kcal:252.98}))
assert(!hold77({p77Default:true,p77Basis:true,p77Value:.01,p77LOQ:.01}))
assert(hold77({p77Default:true,p77Basis:true,p77Value:.011,p77LOQ:.01}))
for(let [j,[mill,max]] of Object.entries({"26": [false, 0.01], "27": [true, 0.01], "28": [false, 0.5], "29": [true, 0.1], "30": [false, 1.5], "31": [true, 0.01], "32": [false, 0.1], "33": [true, 0.1], "34": [false, 0.1], "35": [true, 0.03], "36": [false, 0.05], "37": [true, 0.01], "38": [false, 2.0], "39": [true, 0.2], "40": [false, 1.0], "41": [true, 0.25], "42": [false, 0.2], "43": [true, 0.05], "44": [false, 0.03], "45": [true, 0.01], "46": [false, 4.0], "47": [true, 1.0], "48": [false, 0.03], "49": [true, 0.01], "50": [false, 0.02], "51": [false, 0.1], "52": [true, 0.03], "53": [false, 0.05], "54": [true, 0.01], "55": [false, 0.05], "56": [true, 0.01], "57": [false, 7.0], "58": [true, 1.0], "59": [false, 0.03], "60": [true, 0.01], "61": [false, 0.05], "62": [true, 0.01]})){
 const z={p77Basis:true,p77MRL:true,p77Mill:mill,p77Row:+j,p77Value:max,p77LOQ:.001}
 assert(!hold77(z),j);assert(hold77({...z,p77Value:max+.001}));assert(hold77({...z,p77Mill:!mill}));assert(hold77({...z,p77LOQ:max+.001}))
}

console.log('77 Bean â€¢ limits, evidence and nutrition tests passed')

const fields77=[...new Set([...panel.matchAll(/x\.(p7[567]\w+)/g)].map(m=>m[1]))]
assert(fields77.length>=226)
form.elements=fields77.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
for(const id of [75,76,77,74,75]){
 pick.value=id;pick.onchange()
 for(const e of form.elements)assert.equal(e.parentElement.hidden,!e.name.startsWith('p'+id),id+' '+e.name)
}
form.elements=[]
console.log('75â€“77 field visibility and isolation passed',fields77.length)


const check78=o=>calc('Beer',{...sample,p78PH:4.8,p78Gas:3.6,p78Meth:50,p78Cu:2,p78Fe:5,p78Pb:0.2,p78As:0.25,p78Cd:0.1,p78Hg:1,p78Me:0.25,p78Mel:2.5,p78Agar:100,p78HCN:5,p78Hyp:1,p78Saf:10,p78A27:50000,p78A28:50000,p78A29:600,p78A30:25,p78A31:10,p78A32:10,p78A33:50,unit:"ml",density:1,p78ABV:5,p78Dec:4.7,p78Size:200,p78Warn:1.5,p78TPC:9,p78Bottle:true,p78Sn:250,p78Id:true,p78Process:true,p78Safe:true,p78Micro:true,p78Use:true,p78Label:true,p78Sul:true,...o}), hold78=o=>check78(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold78({}),JSON.stringify(check78({}).issues))
for(let x of [{p78PH:4.8001},{p78Gas:3.6001000000000003},{p78Meth:50.0001},{p78Cu:2.0001},{p78Fe:5.0001},{p78Pb:0.2001},{p78As:0.2501},{p78Cd:0.10010000000000001},{p78Hg:1.0001},{p78Me:0.2501},{p78Mel:2.5001},{p78Agar:100.0001},{p78HCN:5.0001},{p78Hyp:1.0001},{p78Saf:10.0001},{p78A27:50000.0001},{p78A28:50000.0001},{p78A29:600.0001},{p78A30:25.0001},{p78A31:10.0001},{p78A32:10.0001},{p78A33:50.0001},{p78TPC:10},{p78Draught:true,p78TPC:100},{p78Yeast:true},{p78ABV:.5,p78Dec:.5},{p78Strong:true},{p78ABV:5.01},{p78ABV:8.01,p78Strong:true,p78Dec:8},{p78Dec:4.699},{p78Size:201},{p78Size:91,p78Dec:5.5},{p78Nitro:true},{p78Gas:1.79},{p78PH:3.29},{p78Free:true,p78ABV:.001,p78Route:true,ethanol:0},{p78Sul:false},{p78Micro:false},{p78Label:false},{p78Use:false},{p78Safe:false},{p78Bottle:false,p78Can:true,p78Sn:151},{claim:true},{other:true},{showEnergy:true},{p78Counter:true,p78ABV:.5}])assert(hold78(x),JSON.stringify(x))

for(let x of [{p78Strong:true,p78ABV:8,p78Dec:8},{p78PH:3.3,p78Gas:1.8,p78Size:90,p78Dec:5.5},{p78Craft:true,p78Nitro:true,p78TPC:99,p78Yeast:true},{p78Secondary:true,p78Yeast:true},{p78Free:true,p78ABV:0,p78Route:true,ethanol:0,kcal:248},{p78Sul:false,p78A33:9.999}])assert(!hold78(x),JSON.stringify(check78(x).issues))
const en78={showEnergy:true,p78Energy:true,ethanol:3.945,kcal:275.615}
assert(!hold78(en78));assert(hold78({...en78,kcal:275.63}));assert.equal(check78({p78Free:true,ethanol:0,p78ABV:0,p78Route:true}).energy,248)

console.log('78 Beer â€¢ limits, evidence and nutrition tests passed')



const check79=o=>calc('Bees Wax',{...sample,p79Melt:65,p79Acid:24,p79Per:5,p79Sap:104,p79Poly:0.5,p79Pb:2,p79Ash:0.5,p79Vol:0.75,p79Cu:30,p79As:1.1,p79Sn:250,p79Cd:1.5,p79Hg:1,p79Me:0.25,p79Mel:2.5,p79Id:true,p79Pure:true,p79Lab:true,p79Label:true,p79Food:true,...o}), hold79=o=>check79(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold79({}),JSON.stringify(check79({}).issues))
for(let x of [{p79Melt:65.0001},{p79Acid:24.0001},{p79Per:5.0001},{p79Sap:104.0001},{p79Poly:0.5001},{p79Pb:2.0001},{p79Ash:0.5001},{p79Vol:0.7501},{p79Cu:30.0001},{p79As:1.1001},{p79Sn:250.0001},{p79Cd:1.5001},{p79Hg:1.0001},{p79Me:0.2501},{p79Mel:2.5001},{p79Melt:61.999},{p79Acid:16.99},{p79Sap:86.99},{p79Vegan:true},{p79Food:false},{p79Pure:false},{p79Lab:false},{p79Label:false},{claim:true},{voluntary:true},{p79Final:true},{p79Aid:true}])assert(hold79(x),JSON.stringify(x))

assert(!hold79({p79Melt:62,p79Acid:17,p79Sap:87}));assert.equal(check79({}).energy,null)
const fg79={p79Final:true,p79Use:true,p79Panel:true,p79Declaration:true}
for(let i=15;i<=27;i++){
 const v={...fg79,['p79F'+i]:true,p79Carrier:true,p79Dose:200,p79Nuts:true,p79Surface:true,p79Beans:true,p79Fruit:true}
 assert(!hold79(v),JSON.stringify(check79(v).issues));assert.equal(check79(v).energy,255)
 assert(hold79({...v,kcal:254}));assert(hold79({...v,p79Aid:true}))
 if(![20,21,25,26].includes(i))assert(hold79({...v,p79Surface:false}))
}
for(let x of [{p79F16:true,p79Surface:true},{p79F26:true},{p79F25:true,p79Dose:200},{p79F25:true,p79Carrier:true,p79Dose:200.01},{p79F15:true,p79Surface:true},{p79Aid:true},{p79Cheese:true}])assert(hold79({...fg79,...x}))
for(let x of [{p79Aid:true,p79Residual:true},{p79Cheese:true,p79Remove:true},{p79Colour:true}])assert(!hold79({...fg79,...x}))

console.log('79 Bees Wax â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p78\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [78,78-1,78]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==78,e.name)
 }
 form.elements=[]
 console.log('78 product fields verified',names.length)
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p79\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [79,79-1,79]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==79,e.name)
 }
 form.elements=[]
 console.log('79 product fields verified',names.length)
}



const check80=o=>calc('Besan',{...sample,p80M:12,p80Ash:0.3,p80Ac:0.18,p80Uric:100,p80Pb:0.2,p80Cd:0.1,p80Me:0.25,p80Af:15,p80B1:10,p80SO:200,p80Cu:30,p80As:1.1,p80Sn:250,p80Hg:1,p80Mel:2.5,p80P42:0.01,p80P43:0.01,p80P44:0.5,p80P45:0.1,p80P46:1.5,p80P47:0.01,p80P48:0.1,p80P49:0.1,p80P50:0.1,p80P51:0.03,p80P52:0.05,p80P53:0.01,p80P54:2.0,p80P55:0.2,p80P56:1.0,p80P57:0.25,p80P58:0.2,p80P59:0.05,p80P61:0.01,p80P62:4.0,p80P63:1.0,p80P64:0.03,p80P65:0.01,p80P66:0.02,p80P67:0.1,p80P68:0.03,p80P69:0.05,p80P70:0.01,p80P71:0.05,p80P72:0.01,p80P73:7.0,p80P74:1.0,p80P75:0.03,p80P76:0.01,p80P77:0.05,p80P78:0.01,p80P79:0.2,p80P80:0.05,p80P81:0.01,p80P82:0.05,p80P92:0.03,p80P93:1,p80P94:0.01,p80N:2.816,protein:17.6,kcal:285.4,added:0,animal:false,p80Panel:true,p80Id:true,p80Use:true,p80Lab:true,p80Safe:true,p80Clean:true,p80Sul:true,p80Label:true,...o}), hold80=o=>check80(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold80({}),JSON.stringify(check80({}).issues))
for(let x of [{p80M:12.0001},{p80Ash:0.3001},{p80Ac:0.18009999999999998},{p80Uric:100.0001},{p80Pb:0.2001},{p80Cd:0.10010000000000001},{p80Me:0.2501},{p80Af:15.0001},{p80B1:10.0001},{p80SO:200.0001},{p80Cu:30.0001},{p80As:1.1001},{p80Sn:250.0001},{p80Hg:1.0001},{p80Mel:2.5001},{p80P42:0.0101},{p80P43:0.0101},{p80P44:0.5001},{p80P45:0.10010000000000001},{p80P46:1.5001},{p80P47:0.0101},{p80P48:0.10010000000000001},{p80P49:0.10010000000000001},{p80P50:0.10010000000000001},{p80P51:0.0301},{p80P52:0.050100000000000006},{p80P53:0.0101},{p80P54:2.0001},{p80P55:0.2001},{p80P56:1.0001},{p80P57:0.2501},{p80P58:0.2001},{p80P59:0.050100000000000006},{p80P61:0.0101},{p80P62:4.0001},{p80P63:1.0001},{p80P64:0.0301},{p80P65:0.0101},{p80P66:0.0201},{p80P67:0.10010000000000001},{p80P68:0.0301},{p80P69:0.050100000000000006},{p80P70:0.0101},{p80P71:0.050100000000000006},{p80P72:0.0101},{p80P73:7.0001},{p80P74:1.0001},{p80P75:0.0301},{p80P76:0.0101},{p80P77:0.050100000000000006},{p80P78:0.0101},{p80P79:0.2001},{p80P80:0.050100000000000006},{p80P81:0.0101},{p80P82:0.050100000000000006},{p80P92:0.0301},{p80P93:1.0001},{p80P94:0.0101},{p80N:2.81599},{p80N:null},{p80Id:false},{p80Colour:true},{p80Use:false},{p80Add:true},{p80Safe:false},{p80Sul:false},{p80Lab:false},{p80Clean:false},{p80Label:false},{p80B1:10,p80Af:9},{protein:20,kcal:295},{added:1},{p80Panel:false},{p80GF:true,p80Gluten:20,p80Evidence:true},{p80GF:true,p80Gluten:19},{p80FH:true,p80Evidence:true},{p80PH:true,p80RDA:88.01,p80Evidence:true},{p80Ex:true,voluntary:true,kcal:null},{claim:true}])assert(hold80(x),JSON.stringify(x))

for(let x of [{p80SO:9.999,p80Sul:false},{p80GF:true,p80Evidence:true,p80Gluten:19.999},{p80PH:true,p80RDA:88,p80Evidence:true},{p80FS:true,p80Evidence:true,fibre:3,kcal:283.4},{p80FH:true,p80Evidence:true,fibre:6,kcal:289.4},{p80Ex:true,p80Panel:false,kcal:null},{p80M:0,p80N:3.2,protein:20,kcal:295}])assert(!hold80(x),JSON.stringify(check80(x).issues))
 assert(check80({p80P92:.031}).issues.some(t=>t.includes("Chlorantraniliprole")&&t.includes("exceeds 0.03")));assert(hold80({p80P93:null}));assert.equal(check80({p80Ex:true}).energy,null);assert.equal(check80({}).rda.sodium,1);assert.equal(check80({}).portions.protein,4.4)

console.log('80 Besan â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p80\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [80,80-1,80]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==80,e.name)
 }
 form.elements=[]
 console.log('80 product fields verified',names.length)
}



const check81=o=>calc('Biscuit',{...sample,p81Panel:true,p81Label:true,p81Lab:true,p81Use:true,p81Id:true,p81E1:10,p81E2:0,p81E3:10,p81E4:100,p81E5:11,p81Hyg:true,p81Sal:true,p81Lis:true,p81Ash:0.1,p81Ac:2,p81Pb:2.5,p81Cu:30,p81As:1.1,p81Sn:250,p81Cd:1.5,p81Hg:1,p81Me:0.25,p81Mel:2.5,p81Af:15,p81B1:10,p81PD:100,p81Sor:100,p81Suc:10000,p81A4:1000.0,p81A6:200.0,p81A7:200.0,p81A9:100.0,p81A10:3000.0,p81A11:15000.0,p81A12:1000.0,p81A13:5000.0,p81A14:10000.0,p81A15:6.25,p81A16:3000.0,p81A17:1500.0,p81A18:10000.0,p81A19:50.0,p81A20:50.0,p81A21:1000.0,p81A22:100.0,p81A23:1700.0,p81A25:1000.0,p81A27:100.0,p81A28:100.0,p81A29:75.0,p81A31:50000.0,p81A32:1200.0,p81A33:1000.0,p81A34:20000.0,p81A35:300.0,p81A36:100.0,p81A37:100.0,p81A38:80.0,p81A39:9300.0,p81A40:300.0,p81A41:170.0,p81A42:50.0,p81A44:700.0,p81A45:10000.0,p81A48:40.0,p81A52:100.0,p81A53:50.0,p81A54:3000.0,p81A55:100.0,p81A56:10000.0,p81A58:5000.0,p81A59:3000.0,p81A7:0,p81A45:0,p81Suc:0,p81Pan:true,p81Phos:true,p81Special:true,p81Mix:true,p81Sul:true,p81Salt:0,p81Toc:200,p81PD:0,p81Sor:0,p81Fat:true,p81Oil:10,p81TFA:0,p81Basis:true,...o}), hold81=o=>check81(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold81({}),JSON.stringify(check81({}).issues))
for(let x of [{p81Id:false},{p81Panel:false},{p81Lab:false},{p81Label:false},{p81Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p81E1:11},{p81E4:101},{p81E1:null},{p81Sal:false},{p81Lis:false},{p81Hyg:false},{p81Ash:0.10010000000000001},{p81Ac:2.0001},{p81Pb:2.5001},{p81Cu:30.0001},{p81As:1.1001},{p81Sn:250.0001},{p81Cd:1.5001},{p81Hg:1.0001},{p81Me:0.2501},{p81Mel:2.5001},{p81Af:15.0001},{p81B1:10.0001},{p81PD:100.0001},{p81Sor:100.0001},{p81Suc:10000.0001},{p81A4:1000.0001},{p81A6:200.0001},{p81A7:200.0001},{p81A9:100.0001},{p81A10:3000.0001},{p81A11:15000.0001},{p81A12:1000.0001},{p81A13:5000.0001},{p81A14:10000.0001},{p81A15:6.2501},{p81A16:3000.0001},{p81A17:1500.0001},{p81A18:10000.0001},{p81A19:50.0001},{p81A20:50.0001},{p81A21:1000.0001},{p81A22:100.0001},{p81A23:1700.0001},{p81A25:1000.0001},{p81A27:100.0001},{p81A28:100.0001},{p81A29:75.0001},{p81A31:50000.0001},{p81A32:1200.0001},{p81A33:1000.0001},{p81A34:20000.0001},{p81A35:300.0001},{p81A36:100.0001},{p81A37:100.0001},{p81A38:80.0001},{p81A39:9300.0001},{p81A40:300.0001},{p81A41:170.0001},{p81A42:50.0001},{p81A44:700.0001},{p81A45:10000.0001},{p81A48:40.0001},{p81A52:100.0001},{p81A53:50.0001},{p81A54:3000.0001},{p81A55:100.0001},{p81A56:10000.0001},{p81A58:5000.0001},{p81A59:3000.0001},{p81TFA:.201},{p81A7:1},{p81A45:1},{p81Salt:1},{p81Special:false},{p81Sul:false},{p81Toc:201},{p81Nut:true,p81Toc:501},{p81Mace:true},{p81Pan:false},{p81Phos:false},{p81PD:10},{p81Sor:10},{p81HF:true,p81Proof:true},{p81SF:true,p81Proof:true},{p81TF:true,p81Total:.2,p81Proof:true}])assert(hold81(x),JSON.stringify(x))

for(let v of [{p81TFA:.2,trans:.2},{p81Nut:true,p81Toc:500},{p81Salt:1000,p81A21:560,p81A23:1020},{p81SF:true,p81Proof:true,sugar:.5,added:0},{p81Mace:true,p81Saf:10},{p81A42:9.99,p81Sul:false}])assert(!hold81(v),JSON.stringify(check81(v).issues))
assert.equal(check81({}).rda.sodium,1)

console.log('81 Biscuit â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p81\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [81,81-1,81]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==81,e.name)
 }
 form.elements=[]
 console.log('81 product fields verified',names.length)
}



const check82=o=>calc('BWG Peppers',{...sample,p82Panel:true,p82Label:true,p82Lab:true,p82Use:true,p82Id:true,p82B0U0:1000000,p82B0U1:1000000,p82B0U2:1000000,p82B0U3:10000000,p82B0U4:10000000,p82B1U0:10000,p82B1U1:10000,p82B1U2:10000,p82B1U3:100000,p82B1U4:100000,p82B2U0:100,p82B2U1:100,p82B2U2:100,p82B2U3:1000,p82B2U4:1000,p82B3U0:100,p82B3U1:100,p82B3U2:100,p82B3U3:1000,p82B3U4:1000,p82B4U0:100,p82B4U1:100,p82B4U2:100,p82B4U3:1000,p82B4U4:1000,p82B5U0:1000,p82B5U1:1000,p82B5U2:1000,p82B5U3:10000,p82B5U4:10000,p82Sal:true,p82Stage:true,p82Af:30,p82B1:15,p82Cu:30,p82As:5,p82Sn:250,p82Cd:1.5,p82Hg:1,p82Me:0.25,p82Mel:2.5,p82A69:500.0,p82A70:2000.0,p82A71:200.0,p82A72:200.0,p82A73:70.0,p82A74:32.0,p82A75:200.0,p82A76:1000.0,p82A77:200.0,p82A78:2000.0,p82A79:150.0,p82A69:0,p82A70:0,p82A71:0,p82A72:0,p82A73:0,p82A74:0,p82A75:0,p82A76:0,p82A77:0,p82A78:0,p82A79:0,p82Residue:true,p82Salable:true,p82Q0:13,p82Q1:7,p82Q2:1.5,p82Q3:1,p82Q4:6,p82Q5:2,p82Q6:400,p82Q7:10,p82Q8:2,p82Q9:0.5,p82Q12:3,p82Q13:2,p82Q14:2,p82Q15:4,p82Q16:2,p82Black:true,p82Matter:true,p82Manc:2,p82Metal:.5,p82Pb:8.7,...o}), hold82=o=>check82(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold82({}),JSON.stringify(check82({}).issues))
for(let x of [{p82B0U0:1000001},{p82B0U4:10000001},{p82B0U2:null},{p82B1U0:10001},{p82B1U4:100001},{p82B1U2:null},{p82B2U0:101},{p82B2U4:1001},{p82B2U2:null},{p82B3U0:101},{p82B3U4:1001},{p82B3U2:null},{p82B4U0:101},{p82B4U4:1001},{p82B4U2:null},{p82B5U0:1001},{p82B5U4:10001},{p82B5U2:null},{p82Sal:false},{p82Stage:false},{p82Colour:true},{p82Added:true},{p82Residue:false},{p82Salable:false},{claim:true},{p82High:true},{voluntary:true,kcal:254},{voluntary:true,sodium:null},{p82B1:5,p82Af:4},{p82Lab:false},{p82Label:false},{p82Use:false},{p82Id:false},{p82Af:30.0001},{p82B1:15.0001},{p82Cu:30.0001},{p82As:5.0001},{p82Sn:250.0001},{p82Cd:1.5001},{p82Hg:1.0001},{p82Me:0.2501},{p82Mel:2.5001},{p82A69:500.0001},{p82A70:2000.0001},{p82A71:200.0001},{p82A72:200.0001},{p82A73:70.0001},{p82A74:32.0001},{p82A75:200.0001},{p82A76:1000.0001},{p82A77:200.0001},{p82A78:2000.0001},{p82A79:150.0001},{p82White:true},{p82Black:false,p82Green:true,p82Ground:true},{p82Manc:2.01},{p82Metal:.501},{p82Pb:8.701},{p82Matter:false},{p82A70:1}])assert(hold82(x),JSON.stringify(x))
{const v={p82Black:false,p82Black:true,p82Ground:false,p82Q0:13,p82Q1:7,p82Q2:1.5,p82Q3:1,p82Q4:6,p82Q5:2,p82Q6:400,p82Q7:10,p82Q8:2,p82Q9:0.5,p82Q12:3,p82Q13:2,p82Q14:2,p82Q15:4,p82Q16:2};assert(!hold82(v),JSON.stringify(check82(v).issues));assert(hold82({...v,p82Q0:13.001}));assert(hold82({...v,p82Q1:7.001}));assert(hold82({...v,p82Q2:1.501}));assert(hold82({...v,p82Q3:0.999}));assert(hold82({...v,p82Q4:5.999}));assert(hold82({...v,p82Q5:1.999}));assert(hold82({...v,p82Q6:399.999}));assert(hold82({...v,p82Q7:10.001}));assert(hold82({...v,p82Q8:2.001}));assert(hold82({...v,p82Q9:0.501}));assert(hold82({...v,p82Q12:3.001}));assert(hold82({...v,p82Q13:2.001}));assert(hold82({...v,p82Q14:2.001}));assert(hold82({...v,p82Q15:4.001}));assert(hold82({...v,p82Q16:1.999}));}
{const v={p82Black:false,p82White:true,p82Ground:false,p82Q0:12,p82Q1:4,p82Q2:0.3,p82Q3:1,p82Q4:6,p82Q5:3,p82Q6:550,p82Q7:2,p82Q8:2,p82Q9:0.5,p82Q10:10,p82Q11:3,p82Q12:3,p82Q13:2,p82Q14:2,p82Q16:1.8};assert(!hold82(v),JSON.stringify(check82(v).issues));assert(hold82({...v,p82Q0:12.001}));assert(hold82({...v,p82Q1:4.001}));assert(hold82({...v,p82Q2:0.301}));assert(hold82({...v,p82Q3:0.999}));assert(hold82({...v,p82Q4:5.999}));assert(hold82({...v,p82Q5:2.999}));assert(hold82({...v,p82Q6:549.999}));assert(hold82({...v,p82Q7:2.001}));assert(hold82({...v,p82Q8:2.001}));assert(hold82({...v,p82Q9:0.501}));assert(hold82({...v,p82Q10:10.001}));assert(hold82({...v,p82Q11:3.001}));assert(hold82({...v,p82Q12:3.001}));assert(hold82({...v,p82Q13:2.001}));assert(hold82({...v,p82Q14:2.001}));assert(hold82({...v,p82Q16:1.7990000000000002}));}
{const v={p82Black:false,p82Green:true,p82Ground:false,p82Q0:12,p82Q1:5,p82Q2:0.3,p82Q3:1,p82Q4:0.3,p82Q8:1.2,p82Q9:0.5,p82Q10:5,p82Q11:10,p82Q12:2,p82Q13:2,p82Q14:2,p82Q16:2};assert(!hold82(v),JSON.stringify(check82(v).issues));assert(hold82({...v,p82Q0:12.001}));assert(hold82({...v,p82Q1:5.001}));assert(hold82({...v,p82Q2:0.301}));assert(hold82({...v,p82Q3:0.999}));assert(hold82({...v,p82Q4:0.299}));assert(hold82({...v,p82Q8:1.2009999999999998}));assert(hold82({...v,p82Q9:0.501}));assert(hold82({...v,p82Q10:5.001}));assert(hold82({...v,p82Q11:10.001}));assert(hold82({...v,p82Q12:2.001}));assert(hold82({...v,p82Q13:2.001}));assert(hold82({...v,p82Q14:2.001}));assert(hold82({...v,p82Q16:1.999}));}
{const v={p82Black:false,p82Black:true,p82Ground:true,p82Q0:12,p82Q1:6,p82Q2:1.2,p82Q3:1,p82Q4:6,p82Q5:2,p82Q17:17.5};assert(!hold82(v),JSON.stringify(check82(v).issues));assert(hold82({...v,p82Q0:12.001}));assert(hold82({...v,p82Q1:6.001}));assert(hold82({...v,p82Q2:1.2009999999999998}));assert(hold82({...v,p82Q3:0.999}));assert(hold82({...v,p82Q4:5.999}));assert(hold82({...v,p82Q5:1.999}));assert(hold82({...v,p82Q17:17.501}));}
{const v={p82Black:false,p82White:true,p82Ground:true,p82Q0:13,p82Q1:3.5,p82Q2:0.3,p82Q3:0.7,p82Q4:6,p82Q5:3,p82Q17:6.5};assert(!hold82(v),JSON.stringify(check82(v).issues));assert(hold82({...v,p82Q0:13.001}));assert(hold82({...v,p82Q1:3.501}));assert(hold82({...v,p82Q2:0.301}));assert(hold82({...v,p82Q3:0.699}));assert(hold82({...v,p82Q4:5.999}));assert(hold82({...v,p82Q5:2.999}));assert(hold82({...v,p82Q17:6.501}));}

assert.equal(check82({}).energy,null);assert.equal(check82({voluntary:true}).energy,255)
assert(!hold82({p82High:true,p82Review:true,fibre:6,kcal:259}))
assert(check82({p82A71:100,p82A77:101}).issues.some(s=>s.includes('Combined antioxidants')))
assert(check82({p82A79:10}).issues.some(s=>s.includes('sulphite')))

console.log('82 BWG Peppers â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p82\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [82,82-1,82]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==82,e.name)
 }
 form.elements=[]
 console.log('82 product fields verified',names.length)
}



const check83=o=>calc('Blended Rice',{...sample,p83Panel:true,p83Label:true,p83Lab:true,p83Use:true,p83Id:true,p83Pb:0.2,p83Af:15,p83B1:10,p83Cu:30,p83As:1.1,p83Sn:250,p83Hg:1,p83Me:0.25,p83Mel:2.5,p83Brown:false,p83Brown:true,p83Cd:1.5,p83Q0:15.5,p83Q1:1.5,p83Q2:0.1,p83Q3:0.2,p83Q4:5,p83Q5:5,p83Q6:12,p83Q7:11,p83Q8:100,added:0,animal:false,p83Actual:60,p83ActualB:40,p83First:60,p83Second:40,p83Box:true,p83Clean:true,p83Micro:true,p83Cad:true,p83Therm:true,p83Incoming:true,p83Scope:true,p83Index:51,p83Result:.1,p83LOQ:.001,...o}), hold83=o=>check83(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold83({}),JSON.stringify(check83({}).issues))
for(let x of [{p83Id:false},{p83Panel:false},{p83Lab:false},{p83Label:false},{p83Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p83Pb:0.2001},{p83Af:15.0001},{p83B1:10.0001},{p83Cu:30.0001},{p83As:1.1001},{p83Sn:250.0001},{p83Hg:1.0001},{p83Me:0.2501},{p83Mel:2.5001},{p83Actual:61},{p83First:40,p83Second:60},{p83Actual:100,p83First:100,p83Second:0,p83ActualB:0},{p83Box:false},{p83More:true},{p83Add:true},{p83Clean:false},{p83Milled:true},{p83Q1:.05},{p83Micro:false},{p83Cd:1.51},{p83Cad:false},{p83Weight:true,p83Protein1:8,p83Protein2:14},{p83High:true,p83Proof:true},{p83Index:172},{p83Index:52,p83Incoming:false,p83Result:0},{p83Index:88,p83Incoming:false},{p83LOQ:.11},{p83Fallback:true},{p83Fallback:true,p83Index:null,p83Result:.011},{p83Ex:true,voluntary:true,kcal:null}])assert(hold83(x),JSON.stringify(x))
{const v={p83Brown:false,p83Brown:true,p83Cd:1.5,p83Q0:15.5,p83Q1:1.5,p83Q2:0.1,p83Q3:0.2,p83Q4:5,p83Q5:5,p83Q6:12,p83Q7:11,p83Q8:100};assert(!hold83(v),JSON.stringify(check83(v).issues));assert(hold83({...v,p83Q0:15.501}));assert(hold83({...v,p83Q1:1.501}));assert(hold83({...v,p83Q2:0.101}));assert(hold83({...v,p83Q3:0.201}));assert(hold83({...v,p83Q4:5.001}));assert(hold83({...v,p83Q5:5.001}));assert(hold83({...v,p83Q6:12.001}));assert(hold83({...v,p83Q7:11.001}));assert(hold83({...v,p83Q8:100.001}));}
{const v={p83Brown:false,p83Milled:true,p83Cd:0.4,p83Q0:15.5,p83Q1:0.8,p83Q2:0.1,p83Q3:0.2,p83Q4:5,p83Q5:5,p83Q6:0.5,p83Q7:5,p83Q8:100};assert(!hold83(v),JSON.stringify(check83(v).issues));assert(hold83({...v,p83Q0:15.501}));assert(hold83({...v,p83Q1:0.801}));assert(hold83({...v,p83Q2:0.101}));assert(hold83({...v,p83Q3:0.201}));assert(hold83({...v,p83Q4:5.001}));assert(hold83({...v,p83Q5:5.001}));assert(hold83({...v,p83Q6:0.501}));assert(hold83({...v,p83Q7:5.001}));assert(hold83({...v,p83Q8:100.001}));}
{const v={p83Brown:false,p83PB:true,p83Cd:1.5,p83Q0:15.5,p83Q1:1.5,p83Q2:0.1,p83Q3:0.2,p83Q4:5,p83Q5:8,p83Q6:12,p83Q7:0,p83Q8:100};assert(!hold83(v),JSON.stringify(check83(v).issues));assert(hold83({...v,p83Q0:15.501}));assert(hold83({...v,p83Q1:1.501}));assert(hold83({...v,p83Q2:0.101}));assert(hold83({...v,p83Q3:0.201}));assert(hold83({...v,p83Q4:5.001}));assert(hold83({...v,p83Q5:8.001}));assert(hold83({...v,p83Q6:12.001}));assert(hold83({...v,p83Q7:0.001}));assert(hold83({...v,p83Q8:100.001}));}
{const v={p83Brown:false,p83MP:true,p83Cd:0.4,p83Q0:15.5,p83Q1:0.8,p83Q2:0.1,p83Q3:0.2,p83Q4:5,p83Q5:8,p83Q6:0.5,p83Q7:0.1,p83Q8:100};assert(!hold83(v),JSON.stringify(check83(v).issues));assert(hold83({...v,p83Q0:15.501}));assert(hold83({...v,p83Q1:0.801}));assert(hold83({...v,p83Q2:0.101}));assert(hold83({...v,p83Q3:0.201}));assert(hold83({...v,p83Q4:5.001}));assert(hold83({...v,p83Q5:8.001}));assert(hold83({...v,p83Q6:0.501}));assert(hold83({...v,p83Q7:0.101}));assert(hold83({...v,p83Q8:100.001}));}

const maxima83=[0.1, 0.01, 1.0, 0.01, 0.1, 0.02, 0.03, 0.05, 0.5, 0.1, 0.01, 0.05, 0.05, 0.05, 0.05, 0.3, 0.01, 2.5, 2.0, 0.1, 2.0, 0.1, 0.03, 0.2, 0.1, 1.0, 0.5, 0.4, 0.01, 0.5, 0.05, 0.01, 0.5, 0.03, 0.05, 0.01, 30, 30, 30, 0.5, 2.0, 2.0, 0.2, 2.0, 7.0, 0.25, 0.01, 8.0, 0.05, 0.5, 0.02, 0.05, 0.03, 0.01, 0.01, 0.01, 0.01, 0.02, 0.03, 0.01, 0.05, 0.1, 0.05, 0.01, 0.01, 0.02, 0.05, 0.05, 0.2, 10.0, 0.1, 0.05, 1.0, 1.0, 0.05, 0.01, 0.01, 0.03, 0.01, 0.1, 0.1, 0.03, 0.05, 0.03, 0.01, 0.05, 0.1, 0.05, 0.01, 0.05, 0.01, 0.05, 0.05, 0.5, 0.05, 0.05, 0.02, 0.01, 0.01, 0.01, 1.5, 0.02, 0.05, 0.02, 0.03, 0.01, 0.05, 0.01, 0.6, 3.0, 0.01, 0.05, 0.01, 0.05, 0.02, 5.0, 0.01, 0.2, 4.0, 0.02, 0.1]
maxima83.forEach((n,j)=>{
 const v={p83Index:j+51,p83Result:n,p83LOQ:.001}
 assert(!hold83(v),JSON.stringify(check83(v).issues));assert(hold83({...v,p83Result:n+.00001}))
})
assert(!hold83({p83Ex:true,kcal:null}));assert.equal(check83({p83Ex:true}).energy,null)
assert.equal(check83({}).rda.added,0);assert.equal(check83({}).portions.protein,2.5)
assert(!hold83({p83Weight:true,p83Protein1:8,p83Protein2:13}))
assert(!hold83({p83Fallback:true,p83Index:null,p83Result:.01}))
assert(!hold83({p83Fibre:true,p83Proof:true}))
assert(hold83({p83Brown:false,p83MP:true,p83Cd:0.4,p83Q0:15.5,p83Q1:0.8,p83Q2:0.1,p83Q3:0.2,p83Q4:5,p83Q5:8,p83Q6:0.5,p83Q7:0.1,p83Q8:100,p83Incoming:false}))
assert(hold83({p83Brown:false,p83PB:true,p83Cd:1.5,p83Q0:15.5,p83Q1:1.5,p83Q2:0.1,p83Q3:0.2,p83Q4:5,p83Q5:8,p83Q6:12,p83Q7:0,p83Q8:100,p83Therm:false}))

console.log('83 Blended Rice â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p83\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [83,83-1,83]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==83,e.name)
 }
 form.elements=[]
 console.log('83 product fields verified',names.length)
}



const check84=o=>calc('Bread',{...sample,p84Panel:true,p84Label:true,p84Lab:true,p84Use:true,p84Id:true,p84E1:10,p84E2:0,p84E3:10,p84E4:100,p84E5:11,p84Hyg:true,p84Sal:true,p84Lis:true,p84Ash:0.2,p84Tre:10,p84Olig:15,p84Pb:2.5,p84Cu:30,p84As:1.1,p84Sn:250,p84Cd:1.5,p84Hg:1,p84Me:0.25,p84Mel:2.5,p84Af:15,p84B1:10,p84PD:100,p84Sor:100,p84A27:1000.0,p84A28:1000.0,p84A29:200.0,p84A30:200.0,p84A32:100.0,p84A33:3000.0,p84A34:15000.0,p84A35:1000.0,p84A36:1000.0,p84A37:4000.0,p84A38:2500.0,p84A39:100.0,p84A40:6000.0,p84A41:70.0,p84A42:650.0,p84A45:5000.0,p84A46:5000.0,p84A47:2000.0,p84A48:10000.0,p84A49:4000.0,p84A50:5000.0,p84A51:90.0,p84A53:80.0,p84A55:3000.0,p84A57:3000.0,p84A58:200.0,p84A59:9300.0,p84A60:4000.0,p84A61:200.0,p84A62:6.0,p84A63:50000.0,p84A64:1000.0,p84A65:200.0,p84A67:3000.0,p84A68:10000.0,p84A70:10000.0,p84A30:0,p84A46:0,p84A58:0,p84A61:0,p84A62:0,p84A63:0,p84A64:0,p84A65:0,p84A67:0,p84A68:0,p84A70:0,p84Alc:7.5,p84Plain:true,p84Flour:400,p84Expiry:true,p84Days:7,p84SO:9,p84TLabel:true,p84Warn:true,p84Pan:true,p84Dough:true,p84Mix:true,p84Phos:true,p84Basis:true,p84Fat:true,p84Oil:10,p84TFA:0,p84Proof:true,...o}), hold84=o=>check84(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold84({}),JSON.stringify(check84({}).issues))
for(let x of [{p84Id:false},{p84Panel:false},{p84Lab:false},{p84Label:false},{p84Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p84E1:11},{p84E4:101},{p84E1:null},{p84Sal:false},{p84Lis:false},{p84Hyg:false},{p84Ash:0.2001},{p84Tre:10.0001},{p84Olig:15.0001},{p84Pb:2.5001},{p84Cu:30.0001},{p84As:1.1001},{p84Sn:250.0001},{p84Cd:1.5001},{p84Hg:1.0001},{p84Me:0.2501},{p84Mel:2.5001},{p84Af:15.0001},{p84B1:10.0001},{p84PD:100.0001},{p84Sor:100.0001},{p84A27:1000.0001},{p84A28:1000.0001},{p84A29:200.0001},{p84A30:200.0001},{p84A32:100.0001},{p84A33:3000.0001},{p84A34:15000.0001},{p84A35:1000.0001},{p84A36:1000.0001},{p84A37:4000.0001},{p84A38:2500.0001},{p84A39:100.0001},{p84A40:6000.0001},{p84A41:70.0001},{p84A42:650.0001},{p84A45:5000.0001},{p84A46:5000.0001},{p84A47:2000.0001},{p84A48:10000.0001},{p84A49:4000.0001},{p84A50:5000.0001},{p84A51:90.0001},{p84A53:80.0001},{p84A55:3000.0001},{p84A57:3000.0001},{p84A58:200.0001},{p84A59:9300.0001},{p84A60:4000.0001},{p84A61:200.0001},{p84A62:6.0001},{p84A63:50000.0001},{p84A64:1000.0001},{p84A65:200.0001},{p84A67:3000.0001},{p84A68:10000.0001},{p84A70:10000.0001},{p84Alc:7.501},{p84Days:8},{p84Expiry:false},{p84TLabel:false},{p84Dex:true},{p84SO:10},{p84Soda:true},{p84Brom:true},{p84A46:1},{p84A58:1},{p84Phos:false},{p84Mace:true},{p84Warn:false},{p84TFA:.201},{p84HF:true},{p84PH:true,p84RDA:51},{p84A61:1}])assert(hold84(x),JSON.stringify(x))
{const v={p84Plain:false,p84Name8:true,p84G8:300.0};assert(!hold84(v));assert(hold84({...v,p84G8:299.999}))}
{const v={p84Plain:false,p84Name9:true,p84G9:200.0};assert(!hold84(v));assert(hold84({...v,p84G9:199.999}))}
{const v={p84Plain:false,p84Name10:true,p84G10:80.0};assert(!hold84(v));assert(hold84({...v,p84G10:79.999}))}
{const v={p84Plain:false,p84Name11:true,p84G11:24.0};assert(!hold84(v));assert(hold84({...v,p84G11:23.999}))}
{const v={p84Plain:false,p84Name12:true,p84G12:20.0};assert(!hold84(v));assert(hold84({...v,p84G12:19.999}))}
{const v={p84Plain:false,p84Name13:true,p84G13:40.0};assert(!hold84(v));assert(hold84({...v,p84G13:39.999}))}
{const v={p84Plain:false,p84Name14:true,p84G14:60.0};assert(!hold84(v));assert(hold84({...v,p84G14:59.999}))}
{const v={p84Plain:false,p84Name15:true,p84G15:60.0};assert(!hold84(v));assert(hold84({...v,p84G15:59.999}))}
{const v={p84Plain:false,p84Name16:true,p84G16:8.0};assert(!hold84(v));assert(hold84({...v,p84G16:7.999}))}
{const v={p84Plain:false,p84Name17:true,p84G17:6.0};assert(!hold84(v));assert(hold84({...v,p84G17:5.999}))}
{const v={p84Plain:false,p84Name18:true,p84G18:40.0};assert(!hold84(v));assert(hold84({...v,p84G18:39.999}))}
{const v={p84Plain:false,p84Name19:true,p84G19:80.0};assert(!hold84(v));assert(hold84({...v,p84G19:79.999}))}
{const v={p84Plain:false,p84Name20:true,p84G20:80.0};assert(!hold84(v));assert(hold84({...v,p84G20:79.999}))}
{const v={p84Plain:false,p84Name21:true,p84G21:40.0};assert(!hold84(v));assert(hold84({...v,p84G21:39.999}))}
{const v={p84Plain:false,p84Name22:true,p84G22:20.0};assert(!hold84(v));assert(hold84({...v,p84G22:19.999}))}
{const v={p84Plain:false,p84Name23:true,p84G23:60.0};assert(!hold84(v));assert(hold84({...v,p84G23:59.999}))}
{const v={p84Plain:false,p84Name24:true,p84G24:8.0};assert(!hold84(v));assert(hold84({...v,p84G24:7.999}))}
{const v={p84Plain:false,p84Name25:true,p84G25:20.0};assert(!hold84(v));assert(hold84({...v,p84G25:19.999}))}

const rusk84={p84Rusk:true,p84A55:0,p84A57:0,p84A60:0,p84A67:3000,p84A61:200,p84Colour:true,p84A70:10000,p84Ac:1.5,p84Alc:null}
assert(!hold84(rusk84));assert(hold84({...rusk84,p84Ac:1.501}));assert(hold84({...rusk84,p84A60:1}))
assert(!hold84({p84Days:8,p84Mfd:true,p84SO:10,p84Sul:true,p84TFA:.2,trans:.2,p84PH:true,p84RDA:50}))
assert.equal(check84({}).rda.sodium,1)

console.log('84 Bread â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p84\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [84,84-1,84]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==84,e.name)
 }
 form.elements=[]
 console.log('84 product fields verified',names.length)
}



const check85=o=>calc('Brandy',{...sample,p85Res:2,p85Acid:100,p85Higher:600,p85Meth:150,p85Est:350,p85Fur:12,p85Ald:45,p85As:0.25,p85Cd:0.01,p85Cu:5,p85Pb:0.2,p85Hg:0.25,p85Me:0.25,p85Sn:250,p85Mel:2.5,p85Agar:100,p85HCN:5,p85Hyp:1,p85Saf:10,p85A31:200.0,p85A32:5.0,p85A33:50000.0,p85A34:50000.0,p85A35:600.0,p85A36:5000.0,p85A37:25.0,p85A38:300.0,p85A39:440.0,p85A40:120.0,p85A41:200.0,p85A42:5000.0,p85A49:100.0,p85A50:100.0,p85A51:100.0,p85A52:100.0,p85A53:100.0,p85A54:100.0,p85A55:100.0,unit:"ml",density:1,p85ABV:40,p85Dec:41,p85Size:200,p85Warn:1.5,p85Id:true,p85Lab:true,p85Use:true,p85Label:true,p85Sul:true,p85A51:0,p85A52:0,p85A53:0,p85A54:0,p85A55:0,...o}), hold85=o=>check85(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold85({}),JSON.stringify(check85({}).issues))
for(let x of [{p85Res:2.0001},{p85Acid:100.0001},{p85Higher:600.0001},{p85Meth:150.0001},{p85Est:350.0001},{p85Fur:12.0001},{p85Ald:45.0001},{p85As:0.2501},{p85Cd:0.0101},{p85Cu:5.0001},{p85Pb:0.2001},{p85Hg:0.2501},{p85Me:0.2501},{p85Sn:250.0001},{p85Mel:2.5001},{p85Agar:100.0001},{p85HCN:5.0001},{p85Hyp:1.0001},{p85Saf:10.0001},{p85A31:200.0001},{p85A32:5.0001},{p85A33:50000.0001},{p85A34:50000.0001},{p85A35:600.0001},{p85A36:5000.0001},{p85A37:25.0001},{p85A38:300.0001},{p85A39:440.0001},{p85A40:120.0001},{p85A41:200.0001},{p85A42:5000.0001},{p85A49:100.0001},{p85A50:100.0001},{p85A51:100.0001},{p85A52:100.0001},{p85A53:100.0001},{p85A54:100.0001},{p85A55:100.0001},{p85ABV:35.99,p85Dec:36},{p85ABV:50.01,p85Dec:50},{p85Dec:38.999},{p85Dec:41.001},{p85Size:90,p85Dec:41.51},{p85Size:91,p85Dec:41.5},{p85Size:201},{p85Warn:1.49},{p85Bulk:true},{p85Indian:true},{p85Id:false},{p85Label:false},{p85Lab:false},{p85Use:false},{p85A51:.1},{p85Can:true},{p85A41:10,p85Sul:false},{p85Age:true,p85Young:1,p85AgeText:2},{p85Mature:true,p85Years:.99},{p85Drink:true,p85Count:6.2},{claim:true},{other:true},{showEnergy:true}])assert(hold85(x),JSON.stringify(x))

const blend85={p85Blend:true,p85Grape:2,p85Higher:350,p85Meth:100,p85Est:250}, en85={showEnergy:true,p85Energy:true,ethanol:31.56,kcal:468.92}
for(const q of [blend85,en85,{p85ABV:36,p85Dec:35},{p85ABV:50,p85Dec:50},{p85Size:90,p85Dec:41.5},{p85Size:201,p85Warn:3},{p85Mature:true,p85Years:1,p85Age:true,p85Young:1,p85AgeText:1},{p85Drink:true,p85Count:6.3},{p85Can:true,p85Sn:150},{p85A41:9.99,p85Sul:false}])assert(!hold85(q),JSON.stringify(check85(q).issues))
for(const q of [{p85Grape:1.999},{p85Higher:350.1},{p85Meth:100.1},{p85Est:251}])assert(hold85({...blend85,...q}))
assert(hold85({...en85,kcal:468.94}));assert(hold85({...en85,ethanol:30}))

console.log('85 Brandy â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p85\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [85,85-1,85]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==85,e.name)
 }
 form.elements=[]
 console.log('85 product fields verified',names.length)
}



const check86=o=>calc('Breakfast Cereal',{...sample,p86Panel:true,p86Label:true,p86Lab:true,p86Use:true,p86Id:true,p86E1:10,p86E2:0,p86E3:10,p86E4:100,p86E5:11,p86Hyg:true,p86Sal:true,p86Lis:true,p86AIA:0.1,p86Pb:2.5,p86Cu:30,p86As:1.1,p86Sn:250,p86Cd:1.5,p86Hg:1,p86Me:0.25,p86Mel:2.5,p86Af:15,p86B1:10,p86PD:100,p86Sor:100,p86A9:200.0,p86A10:1200.0,p86A11:100.0,p86A12:1000.0,p86A15:100.0,p86A16:200.0,p86A17:100.0,p86A18:200.0,p86A19:50000.0,p86A20:2500.0,p86A21:400.0,p86A22:200.0,p86A23:75.0,p86A24:160.0,p86A25:200.0,p86A26:2200.0,p86A27:300.0,p86A28:100.0,p86A29:350.0,p86A30:1000.0,p86A31:100.0,p86A32:200.0,p86M:7.5,p86Oil:10,p86SO:9,p86Fat:true,p86Basis:true,p86A17:0,p86A25:0,p86PD:0,p86Sor:0,p86Warn:true,p86Mix:true,...o}), hold86=o=>check86(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold86({}),JSON.stringify(check86({}).issues))
for(let x of [{p86Id:false},{p86Panel:false},{p86Lab:false},{p86Label:false},{p86Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p86E1:11},{p86E4:101},{p86E1:null},{p86Sal:false},{p86Lis:false},{p86Hyg:false},{p86AIA:0.10010000000000001},{p86Pb:2.5001},{p86Cu:30.0001},{p86As:1.1001},{p86Sn:250.0001},{p86Cd:1.5001},{p86Hg:1.0001},{p86Me:0.2501},{p86Mel:2.5001},{p86Af:15.0001},{p86B1:10.0001},{p86PD:100.0001},{p86Sor:100.0001},{p86A9:200.0001},{p86A10:1200.0001},{p86A11:100.0001},{p86A12:1000.0001},{p86A15:100.0001},{p86A16:200.0001},{p86A17:100.0001},{p86A18:200.0001},{p86A19:50000.0001},{p86A20:2500.0001},{p86A21:400.0001},{p86A22:200.0001},{p86A23:75.0001},{p86A24:160.0001},{p86A25:200.0001},{p86A26:2200.0001},{p86A27:300.0001},{p86A28:100.0001},{p86A29:350.0001},{p86A30:1000.0001},{p86A31:100.0001},{p86A32:200.0001},{p86M:7.501},{p86Fruit:true,p86M:10.01},{p86Corn:true},{p86Whole:true},{p86Cook:true},{p86Wheat:true},{p86Rye:true,p86OTE:5.01},{p86Spice:true,p86Saf:10.01},{p86Fort:true},{p86Fe:1.4},{p86Rolled:true},{p86A17:1},{p86A25:1},{p86Salt:true},{p86Warn:false},{p86Mix:false},{p86PD:10},{p86Sor:10},{p86SO:10},{trans:.201},{p86Free:true,p86Proof:true},{p86High:true,p86Proof:true},{p86NoneAdded:true,p86Proof:true},{p86Low:true,p86Proof:true,sugar:5.01}])assert(hold86(x),JSON.stringify(x))

const wh86={p86Whole:true,p86Fruit:true,p86WG:25,p86Dry:100,p86Rank:true,p86M:10},co86={p86Corn:true,p86Ash:1,p86Ac:2}
for(const q of [wh86,co86,{p86Cook:true,p86Process:true,p86E1:null,p86Sal:false},{p86Wheat:true,p86DON:1000,p86OTE:5},{p86Spice:true,p86Saf:10},{p86Rolled:true,p86A19:0},{p86A16:0,p86A17:100},{p86A16:0,p86A25:200},{p86SO:10,p86Sul:true},{p86PD:10,p86Lax:true},{trans:.2},{claim:true,p86High:true,p86Proof:true,fibre:6,kcal:259},{p86Free:true,p86Proof:true,sugar:.5,added:0},{p86Low:true,p86Proof:true,sugar:5},{p86NoneAdded:true,p86Proof:true,added:0}])assert(!hold86(q),JSON.stringify(check86(q).issues))
for(const q of [{...wh86,p86WG:24.999},{...wh86,p86Rank:false},{...co86,p86Ash:1.01},{...co86,p86Ac:2.01},{...co86,p86Fruit:true,p86M:7.6},{p86Wheat:true,p86OTE:5,p86DON:1001},{p86Free:true,p86Proof:true,sugar:.51,added:0}])assert(hold86(q))
const values86={"p86Fe": [1.4, 2.7], "p86FA": [8, 16], "p86B12": [0.08, 0.16], "p86Zn": [1, 1.9], "p86VA": [48, 96], "p86B1v": [0.1, 0.19], "p86B2": [0.11, 0.22], "p86B3": [1.3, 2.6], "p86B6": [0.2, 0.3]}
const ft86={p86Fort:true,p86Eligible:true,...Object.fromEntries(Object.entries(values86).map(([k,[l]])=>[k,l]))}
assert(!hold86(ft86));assert(hold86({...ft86,p86Eligible:false}))
for(const [k,[lo,hi]] of Object.entries(values86)){
 assert(!hold86({...ft86,[k]:hi}));assert(hold86({...ft86,[k]:hi+.0001}));assert(hold86({...ft86,[k]:lo-.0001}))
}

console.log('86 Breakfast Cereal â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p86\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [86,86-1,86]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==86,e.name)
 }
 form.elements=[]
 console.log('86 product fields verified',names.length)
}



const check87=o=>calc('Brie',{...sample,p87Panel:true,p87Label:true,p87Lab:true,p87Use:true,p87Id:true,p87M:56,p87Cu:30,p87As:1.1,p87Sn:250,p87Cd:1.5,p87Hg:1,p87Me:0.25,p87Mel:2.5,p87Pb:0.02,p87AsMilk:0.1,p87PbMilk:0.02,p87M1:0.5,p87CAP:0.0003,p87EM:0.001,p87A6:15.0,p87A8:40.0,p87A9:12.0,p87A10:3000.0,p87A11:200.0,p87A12:300.0,p87A13:9000.0,p87A14:9000.0,p87A15:100.0,p87A16:100.0,p87A17:100.0,p87A18:50.0,p87A19:3000.0,p87A21:500.0,p87A22:100.0,p87A23:15.0,p87A24:15.0,p87A25:50000.0,p87A26:600.0,p87A27:10000.0,p87A28:25.0,p87A29:200.0,p87A31:40.0,p87A32:12.0,p87A33:300.0,p87A34:3000.0,p87A35:100.0,p87A36:100.0,p87A37:500.0,p87A38:75.0,p87A39:15.0,p87A40:50000.0,p87A41:50000.0,p87A42:1000.0,p87A43:1000.0,p87A44:100.0,p87A45:100.0,p87A47:30000.0,p87A48:40.0,p87A49:12.0,p87A50:100.0,p87A51:300.0,p87A52:3000.0,p87A53:100.0,p87A8:0,p87A14:0,p87A24:0,p87A26:0,p87A28:0,p87A31:0,p87A32:0,p87A33:0,p87A48:0,p87A34:0,p87MF:17.6,fat:17.6,carb:2,sugar:1,added:0,organic:0,ethanol:0,polyols:0,erythritol:0,fibre:0,kcal:206.4,p87Milk:true,p87Cold:true,p87Res:true,p87Safe:true,p87Rind:true,p87Flav:true,p87Remove:true,p87SO:0,p87C0:500,p87C1:101,p87C2:101,p87C3:100,p87C4:0,p87E0:9,p87E1:0,p87E2:0,p87E3:0,p87E4:0,p87S0:100,p87S1:11,p87S2:11,p87S3:10,p87S4:0,...o}), hold87=o=>check87(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold87({}),JSON.stringify(check87({}).issues))
for(let x of [{p87M:56.0001},{p87Cu:30.0001},{p87As:1.1001},{p87Sn:250.0001},{p87Cd:1.5001},{p87Hg:1.0001},{p87Me:0.2501},{p87Mel:2.5001},{p87Pb:0.0201},{p87AsMilk:0.10010000000000001},{p87PbMilk:0.0201},{p87M1:0.5001},{p87CAP:0.00039999999999999996},{p87EM:0.0011},{p87A6:15.0001},{p87A8:40.0001},{p87A9:12.0001},{p87A10:3000.0001},{p87A11:200.0001},{p87A12:300.0001},{p87A13:9000.0001},{p87A14:9000.0001},{p87A15:100.0001},{p87A16:100.0001},{p87A17:100.0001},{p87A18:50.0001},{p87A19:3000.0001},{p87A21:500.0001},{p87A22:100.0001},{p87A23:15.0001},{p87A24:15.0001},{p87A25:50000.0001},{p87A26:600.0001},{p87A27:10000.0001},{p87A28:25.0001},{p87A29:200.0001},{p87A31:40.0001},{p87A32:12.0001},{p87A33:300.0001},{p87A34:3000.0001},{p87A35:100.0001},{p87A36:100.0001},{p87A37:500.0001},{p87A38:75.0001},{p87A39:15.0001},{p87A40:50000.0001},{p87A41:50000.0001},{p87A42:1000.0001},{p87A43:1000.0001},{p87A44:100.0001},{p87A45:100.0001},{p87A47:30000.0001},{p87A48:40.0001},{p87A49:12.0001},{p87A50:100.0001},{p87A51:300.0001},{p87A52:3000.0001},{p87A53:100.0001},{p87Id:false},{p87Panel:false},{p87Lab:false},{p87Label:false},{p87Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p87SO:10},{p87LS:true,p87Proof:true,sodium:121},{p87PS:true},{p87PH:true,p87Proof:true,p87RDA:1000},{p87C0:501},{p87C3:101},{p87E0:10},{p87S0:101},{p87S3:11},{p87S1:null},{p87Safe:false},{p87MF:17.599},{p87M:55.9},{p87Milk:false},{p87Cold:false},{p87Egg:true},{p87Res:false},{p87Wrap:true,p87Remove:false},{p87A14:1},{p87A28:1},{p87A8:1},{p87A48:1},{p87A31:1},{p87A32:1},{p87Flav:false},{p87Rind:false},{p87A16:0,p87A26:101},{animal:false},{chol:null},{p87PH:true,p87RDA:50.01,p87Proof:true}])assert(hold87(x),JSON.stringify(x))

for(const q of [{p87LS:true,p87Proof:true,sodium:120},{p87SO:10,p87Sul:true},{p87PH:true,p87RDA:50,p87Proof:true},{p87A16:0,p87A26:600,p87Beta:true},{p87A13:0,p87A14:9000},{p87Wrap:true},{p87Egg:true,p87EggOK:true}])assert(!hold87(q),JSON.stringify(check87(q).issues))

console.log('87 Brie â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p87\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [87,87-1,87]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==87,e.name)
 }
 form.elements=[]
 console.log('87 product fields verified',names.length)
}



const check88=o=>calc('Chestnut',{...sample,p88Panel:true,p88Label:true,p88Lab:true,p88Use:true,p88Id:true,p88Pb:1,p88Cu:30,p88As:1.1,p88Sn:250,p88Cd:1.5,p88Hg:1,p88Me:0.25,p88Mel:2.5,p88Af:15,p88B1:10,p88Net:300,p88Salt:3,p88Whole:true,p88Medium:true,p88Nut:true,p88Basis:true,p88Heat:true,p88Hyg:true,p88Path:true,p88Therm:true,p88Water:true,p88Cap:300,p88Fill:270,p88WM:300,p88Avg:180,p88Dr:200,p88Def:28,p88Non:40,p88Small:10,p88Large:20,p88SO:0,p88A0:1000,p88A1:100,p88A2:1,p88A3:0,p88A4:1,p88Y0:100,p88Y1:50,p88Y2:1,p88Y3:0,p88Y4:0,...o}), hold88=o=>check88(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold88({}),JSON.stringify(check88({}).issues))
for(let x of [{p88Id:false},{p88Panel:false},{p88Lab:false},{p88Label:false},{p88Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p88Pb:1.0001},{p88Cu:30.0001},{p88As:1.1001},{p88Sn:250.0001},{p88Cd:1.5001},{p88Hg:1.0001},{p88Me:0.2501},{p88Mel:2.5001},{p88Af:15.0001},{p88B1:10.0001},{p88SO:10},{p88LS:true,p88Proof:true,sodium:121},{p88PS:true},{p88PH:true,p88Proof:true,p88RDA:1000},{p88Nut:false},{p88Add:true},{p88Salt:3.01},{p88Whole:false},{p88Fill:269.99},{p88Avg:179.99},{p88Large:20.1},{p88Def:28.1},{p88Non:40.1},{p88Medium:false},{p88Basis:false},{p88A1:101},{p88A0:1001},{p88Y0:101},{p88Y1:51},{p88Heat:false},{p88Hyg:false},{p88Path:false},{p88Ret:true},{p88Therm:false},{p88Free:true,p88Proof:true},{p88No:true,p88Proof:true}])assert(hold88(x),JSON.stringify(x))

const ret88={p88Therm:false,p88Ret:true,p88SRC:true,p88Inc:true,p88A0:50,p88A1:50,p88Y0:null},syr88={p88Water:false,p88Syrup:true,p88Min:10,p88B:14,p88Grade:2}
for(const q of [{p88LS:true,p88Proof:true,sodium:120},{p88SO:10,p88Sul:true},ret88,{p88Water:false,p88Dry:true,p88WM:null,p88Avg:null},{p88Cap:299,p88WM:299,p88Avg:164.45},{p88Other:true,p88Whole:false,p88Non:null},{p88Free:true,p88Proof:true,sugar:.5,added:0},{p88Low:true,p88Proof:true,sugar:5},{p88No:true,p88Proof:true,added:0}])assert(!hold88(q),JSON.stringify(check88(q).issues))
for(const q of [{p88A0:51},{p88Inc:false},{p88SRC:false}])assert(hold88({...ret88,...q}))
for(const [b,g,min] of [[10,1,10],[13.99,1,10],[14,2,10],[18,3,14],[22,4,18]]){
 const v={...syr88,p88B:b,p88Grade:g,p88Min:min}
 assert(!hold88(v));assert(hold88({...v,p88Min:min-.01}));assert(hold88({...v,p88Grade:g+1}))
}
assert(hold88({...syr88,p88No:true,added:0,p88Proof:true}))

console.log('88 Chestnut â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p88\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [88,88-1,88]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==88,e.name)
 }
 form.elements=[]
 console.log('88 product fields verified',names.length)
}



const check89=o=>calc('Retort Meat',{...sample,p89Panel:true,p89Label:true,p89Lab:true,p89Use:true,p89Id:true,p89Cu:30,p89As:1.1,p89Sn:250,p89Cd:1.5,p89Hg:1,p89Me:0.25,p89Mel:2.5,p89Pb:5,p89Chl:0.0003,p89EM:0.001,p89Nis:25,p89Nit:80,p89P:2200,p89Sacch:500,p89SG:5000,p89Toc:500,p89Poly:5000,p89PG:200,p89BHA:200,p89M29:0,p89M30:0,p89M31:0,p89M32:0,p89M33:0,p89M34:0,p89M35:0,p89Pb:2.5,p89PG:100,p89BHA:100,p89Nis:0,p89Nit:0,p89SO:0,p89F:4,p89Run:4,p89Process:true,p89Stable:true,p89Temp:35,p89Days:10,p89Hyg:true,p89Safety:true,p89Vet:true,p89Sac:true,p89Class:true,p89Mark:true,p89Mace:true,p89Af:20,p89B1:10,p89Saf:10,p89Ni:true,p89Nick:1.5,p89Oils:10,p89Mush:true,p89Ag:100,...o}), hold89=o=>check89(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold89({}),JSON.stringify(check89({}).issues))
for(let x of [{p89Id:false},{p89Panel:false},{p89Lab:false},{p89Label:false},{p89Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p89Cu:30.0001},{p89As:1.1001},{p89Sn:250.0001},{p89Cd:1.5001},{p89Hg:1.0001},{p89Me:0.2501},{p89Mel:2.5001},{p89Pb:5.0001},{p89Chl:0.00039999999999999996},{p89EM:0.0011},{p89Nis:25.0001},{p89Nit:80.0001},{p89P:2200.0001},{p89Sacch:500.0001},{p89SG:5000.0001},{p89Toc:500.0001},{p89Poly:5000.0001},{p89PG:200.0001},{p89BHA:200.0001},{p89M29:0.0001},{p89M30:0.0001},{p89M31:0.0001},{p89M32:0.0001},{p89M33:0.0001},{p89M34:0.0001},{p89M35:0.0001},{p89SO:10},{p89LS:true,p89Proof:true,sodium:121},{p89PS:true},{p89PH:true,p89Proof:true,p89RDA:1000},{p89Run:3.99},{p89F:null},{p89F:0},{p89Temp:37},{p89Days:5},{p89Temp:55},{p89Stable:false},{p89Process:false},{p89Hyg:false},{p89Safety:false},{p89Vet:false},{p89Sac:false},{p89Class:false},{p89Trade:true},{p89Mark:false},{p89Nis:1},{p89Nis:1,p89Pouch:true},{p89Nit:1},{p89Ban:true},{p89BHA:101},{p89Ham:true},{p89Saf:10.01},{p89Ag:101},{p89Nick:1.51},{p89Af:20.01},{p89B1:10.01},{p89Pb:2.51},{p89Tin:true,p89Pouch:true},{trans:.201},{animal:false},{chol:null},{p89M34:null}])assert(hold89(x),JSON.stringify(x))

const ham89={p89Ham:true,p89Sacch:0,p89SG:0,p89Toc:0,p89Poly:0,p89PG:0,p89BHA:0,p89Nit:80,p89Sn:50}
for(const q of [{p89LS:true,p89Proof:true,sodium:120},{p89SO:10,p89Sul:true},ham89,{...ham89,p89Tin:true,p89Sn:200},{p89Generic:true,p89Pb:5},{p89Temp:55,p89Days:5},{p89Pouch:true},{p89Trade:true,p89Docs:true},{trans:.2},{p89BHA:200,p89PG:0},{p89PH:true,p89RDA:50,p89Proof:true}])assert(!hold89(q),JSON.stringify(check89(q).issues))
for(const q of [{p89Tin:true,p89Sn:201},{p89Sn:51},{p89Nit:80.01},{p89PG:1},{p89Toc:1},{p89Sacch:1},{p89Generic:true}])assert(hold89({...ham89,...q}))

console.log('89 Retort Meat â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p89\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [89,89-1,89]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==89,e.name)
 }
 form.elements=[]
 console.log('89 product fields verified',names.length)
}



const check90=o=>calc('Canned Fish',{...sample,p90Panel:true,p90Label:true,p90Lab:true,p90Use:true,p90Id:true,p90Pb:5,p90Sn:200,p90Cr:12,p90Cd:2,p90As:86,p90Hg:1,p90Me:0.25,p90PCB:2,p90Cu:30,p90Mel:2.5,p90Chl:0.0003,p90EM:0.001,p90Trim:0.05,p90Ox:0.3,p90A26:200.0,p90A27:300.0,p90A28:200.0,p90A29:0,p90A30:200.0,p90A31:200.0,p90A32:0,p90A33:15.0,p90A34:0,p90A35:0,p90A36:500.0,p90A37:340.0,p90A38:0,p90A39:10.0,p90A40:2200.0,p90A41:0,p90A42:200.0,p90A43:150.0,p90A44:120.0,p90H1:100,p90H2:100,p90H3:100,p90H4:100,p90H5:100,p90H6:100,p90H7:100,p90H8:100,p90H9:100,p90R1:100,p90R2:100,p90R3:100,p90R4:100,p90R5:100,p90R6:100,p90R7:100,p90R8:100,p90R9:100,p90Type:1,p90Med:1,p90Cap:100,p90Dr:70,p90Wat:5,p90Vac:100,p90Space:5,p90D1:5,p90D2:5,p90D3:5,p90D4:5,p90D5:5,p90Pack:true,p90Ster:true,p90Bot:true,p90Res:true,p90As:76,p90Cd:.3,p90RawPb:.3,p90RawCar:.2,p90RawQ:.01,p90PCB:.5,p90A28:0,p90A31:0,p90Sweet:true,p90Warn:true,p90SO:150,p90Sul:true,p90Oils:10,p90Af:20,p90B1:10,...o}), hold90=o=>check90(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold90({}),JSON.stringify(check90({}).issues))
for(let x of [{p90Id:false},{p90Panel:false},{p90Lab:false},{p90Label:false},{p90Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p90Pb:5.0001},{p90Sn:200.0001},{p90Cr:12.0001},{p90Cd:2.0001},{p90As:86.0001},{p90Hg:1.0001},{p90Me:0.2501},{p90PCB:2.0001},{p90Cu:30.0001},{p90Mel:2.5001},{p90Chl:0.00039999999999999996},{p90EM:0.0011},{p90Trim:0.050100000000000006},{p90Ox:0.3001},{p90A26:200.0001},{p90A27:300.0001},{p90A28:200.0001},{p90A29:0.0001},{p90A30:200.0001},{p90A31:200.0001},{p90A32:0.0001},{p90A33:15.0001},{p90A34:0.0001},{p90A35:0.0001},{p90A36:500.0001},{p90A37:340.0001},{p90A38:0.0001},{p90A39:10.0001},{p90A40:2200.0001},{p90A41:0.0001},{p90A42:200.0001},{p90A43:150.0001},{p90A44:120.0001},{p90SO:10},{p90LS:true,p90Proof:true,sodium:121},{p90PS:true},{p90PH:true,p90Proof:true,p90RDA:1000},{p90Type:9},{p90Med:2},{p90Vac:99},{p90Flat:true},{p90Space:10.1},{p90D1:5.1},{p90Dr:66.49},{p90Dr:73.51},{p90Wat:6},{p90H1:101},{p90H1:201,p90H2:0,p90H3:0},{p90H1:101,p90H2:101,p90H3:101,p90H4:0},{p90R1:null},{p90As:76.1},{p90Cd:.301},{p90Bot:false},{p90Ster:false},{p90A28:1},{p90A31:1},{p90Sweet:false},{p90FO:true,p90Total:.12},{p90Warn:false},{p90Sul:false},{p90RawQ:.011},{p90PCB:.51},{p90Hg:.2},{trans:.21},{chol:null}])assert(hold90(x),JSON.stringify(x))

const shell90={p90Med:2,p90Ac:.06,p90Pb:.5,p90RawPb:.5,p90Cd:.5,p90Hg:.5},shr90={...shell90,p90Type:5,p90Dr:64},muss90={...shell90,p90Type:7,p90Med:1,p90Wat:5,p90Dr:65,p90As:86,p90Btx65:80,p90Btx66:20,p90Btx67:160,p90Btx68:160,p90Btx69:200},mac90={...shell90,p90Type:2,p90Dr:65,p90Salt:3.5,p90Cd:.3,p90RawPb:.3}
for(const q of [shr90,muss90,mac90,{...mac90,p90Type:3,p90Dr:70},{...mac90,p90Type:4,p90Dr:66,p90Med:1,p90Wat:10},{...shr90,p90Type:6,p90Dr:65},{...shr90,p90Type:8,p90As:86},{...shr90,p90Clean:true,p90Share:95},{...shr90,p90Broken:true,p90Share:10.1},{p90Flat:true,p90Neg:true,p90Space:10},{p90Dr:66.5},{p90Dr:73.5},{p90H1:200,p90H2:200,p90H3:0,p90H4:0},{p90A26:0,p90A27:0,p90A28:200},{p90FO:true,p90Total:.11,p90Inorg:.1},{p90LS:true,p90Proof:true,sodium:120}])assert(!hold90(q),JSON.stringify(check90(q).issues))
for(const q of [{...shr90,p90Clean:true,p90Share:94.99},{...shr90,p90Broken:true,p90Share:10},{...muss90,p90Btx65:81},{...mac90,p90Salt:3.4},{...mac90,p90Ac:.201},{...shr90,p90As:77}])assert(hold90(q))

console.log('90 Canned Fish â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p90\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [90,90-1,90]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==90,e.name)
 }
 form.elements=[]
 console.log('90 product fields verified',names.length)
}



const check91=o=>calc('Chestnut Puree',{...sample,p91Panel:true,p91Label:true,p91Lab:true,p91Use:true,p91Id:true,p91Pb:1,p91Cu:30,p91As:1.1,p91Sn:250,p91Cd:1.5,p91Hg:1,p91Me:0.25,p91Mel:2.5,p91Af:20,p91B1:10,added:2,p91Net:300,p91Salt:3,p91Sug:6,p91Sweet:true,p91TSS:12,p91Texture:true,p91Composite:true,p91Raw:15,p91RawB:10,p91Medium:true,p91Nut:true,p91Basis:true,p91Heat:true,p91Hyg:true,p91Path:true,p91Therm:true,p91Dry:true,p91Cap:300,p91Fill:270,p91SO:0,p91A0:1000,p91A1:100,p91A2:1,p91A3:0,p91A4:1,p91Y0:100,p91Y1:50,p91Y2:1,p91Y3:0,p91Y4:0,...o}), hold91=o=>check91(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold91({}),JSON.stringify(check91({}).issues))
for(let x of [{p91Id:false},{p91Panel:false},{p91Lab:false},{p91Label:false},{p91Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p91Pb:1.0001},{p91Cu:30.0001},{p91As:1.1001},{p91Sn:250.0001},{p91Cd:1.5001},{p91Hg:1.0001},{p91Me:0.2501},{p91Mel:2.5001},{p91Af:20.0001},{p91B1:10.0001},{p91SO:10},{p91LS:true,p91Proof:true,sodium:121},{p91PS:true},{p91PH:true,p91Proof:true,p91RDA:1000},{p91Nut:false},{p91Add:true},{p91Salt:3.01},{p91Sweet:false},{p91Fill:269.99},{p91TSS:11.99},{p91Sug:6.01},{p91Sug:0},{added:2.01},{p91Texture:false},{p91Composite:false},{p91Raw:15.1},{p91RawB:10.1},{p91Medium:false},{p91Basis:false},{p91A1:101},{p91A0:1001},{p91Y0:101},{p91Y1:51},{p91Heat:false},{p91Hyg:false},{p91Path:false},{p91Ret:true},{p91Therm:false},{p91Free:true,p91Proof:true},{p91No:true,p91Proof:true}])assert(hold91(x),JSON.stringify(x))

const ret91={p91Therm:false,p91Ret:true,p91SRC:true,p91Inc:true,p91A0:50,p91A1:50,p91Y0:null},li91={p91Dry:false,p91Water:true,p91WM:300,p91Avg:180,p91Dr:200,p91Def:28},plain91={p91Plain:true,p91Sweet:false,p91Sug:0,added:0,p91TSS:10},syr91={...li91,p91Water:false,p91Syrup:true,p91Min:10,p91B:14,p91Grade:2}
for(const q of [{p91LS:true,p91Proof:true,sodium:120},{p91SO:10,p91Sul:true},ret91,li91,plain91,{...li91,p91Cap:299,p91WM:299,p91Avg:164.45},{p91Composite:false,p91Af:15},{...plain91,p91Free:true,p91Proof:true,sugar:.5},{p91Low:true,p91Proof:true,sugar:5},{...plain91,p91No:true,p91Natural:true,p91Proof:true}])assert(!hold91(q),JSON.stringify(check91(q).issues))
for(const q of [{p91A0:51},{p91Inc:false},{p91SRC:false}])assert(hold91({...ret91,...q}))
for(const q of [{...li91,p91Avg:179.99},{...li91,p91Def:28.1},{...plain91,p91TSS:9.99},{...plain91,added:.1},{...plain91,p91No:true,p91Proof:true},{...plain91,p91Sug:1},{...syr91,...plain91}])assert(hold91(q))
for(const [b,g,min] of [[10,1,10],[13.99,1,10],[14,2,10],[18,3,14],[22,4,18]]){
 const v={...syr91,p91B:b,p91Grade:g,p91Min:min}
 assert(!hold91(v));assert(hold91({...v,p91Min:min-.01}));assert(hold91({...v,p91Grade:g+1}))
}

console.log('91 Chestnut Puree â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p91\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [91,91-1,91]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==91,e.name)
 }
 form.elements=[]
 console.log('91 product fields verified',names.length)
}



const check92=o=>calc('Cane Gur',{...sample,p92Panel:true,p92Label:true,p92Lab:true,p92Use:true,p92Id:true,p92M:7,p92Suc:100,p92Total:100,p92Red:20,p92Ash:4,p92AIA:0.5,p92Ext:2,p92Pb:5,p92Cu:30,p92As:1.1,p92Sn:250,p92Cd:1.5,p92Hg:1,p92Me:0.25,p92Mel:2.5,p92P23:0.05,p92P24:0.25,p92P25:0.03,p92P26:0.1,p92P27:0.5,p92P28:0.4,p92P29:0.02,p92P30:0.01,p92P31:0.03,p92P32:0.02,p92P33:0.03,p92P34:0.1,p92P35:0.01,p92P36:0.02,p92P37:0.05,p92P38:0.05,p92P39:0.05,p92Suc:70,p92Total:90,p92Raw:true,p92Added:true,p92Dry:true,p92Basis:true,p92Micro:true,p92Mfd:true,p92Expiry:true,p92SugarClass:true,p92SO:50,p92Sul:true,p92SulUse:true,protein:0,carb:83.7,sugar:83.7,added:0,fat:0,sat:0,trans:0,mufa:0,pufa:0,omega3:0,omega6:0,organic:0,fibre:0,polyols:0,erythritol:0,ethanol:0,kcal:334.8,animal:false,...o}), hold92=o=>check92(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold92({}),JSON.stringify(check92({}).issues))
for(let x of [{p92M:7.0001},{p92Suc:100.0001},{p92Total:100.0001},{p92Red:20.0001},{p92Ash:4.0001},{p92AIA:0.5001},{p92Ext:2.0001},{p92Pb:5.0001},{p92Cu:30.0001},{p92As:1.1001},{p92Sn:250.0001},{p92Cd:1.5001},{p92Hg:1.0001},{p92Me:0.2501},{p92Mel:2.5001},{p92P23:0.050100000000000006},{p92P24:0.2501},{p92P25:0.0301},{p92P26:0.10010000000000001},{p92P27:0.5001},{p92P28:0.4001},{p92P29:0.0201},{p92P30:0.0101},{p92P31:0.0301},{p92P32:0.0201},{p92P33:0.0301},{p92P34:0.10010000000000001},{p92P35:0.0101},{p92P36:0.0201},{p92P37:0.050100000000000006},{p92P38:0.050100000000000006},{p92P39:0.050100000000000006},{p92LS:true,p92Proof:true,sodium:121},{p92PS:true},{p92PH:true,p92Proof:true,p92RDA:1000},{p92Panel:false},{p92Id:false},{p92Label:false},{p92Lab:false},{p92Use:false},{p92Dry:false},{p92Suc:69.99},{p92Total:89.99},{p92Red:5.499},{p92Ash:1},{p92SugarClass:false},{p92SugarClass:false,p92Pb:2.51},{p92SO:50.1},{p92SO:10,p92Sul:false},{p92Colour:true},{p92Bicarb:true},{p92Other:true},{p92Micro:false},{p92Expiry:false},{p92Mfd:false},{p92Trade:true},{p92Low:true},{p92Added:false},{p92Ex:true},{p92Raw:true,p92P23:null},{kcal:335},{added:84},{sugar:15},{p92Me:.25,p92Hg:.24},{sugar:94,carb:94,kcal:376},{claim:true}])assert(hold92(x),JSON.stringify(x))

const exempt92={p92Ex:true,p92Legal:true,p92Single:true,p92SulUse:false,p92SO:0,p92Panel:false,kcal:null,sugar:null}
for(const q of [exempt92,{p92Suc:84.5,p92Red:5.5},{p92SO:9.99,p92Sul:false},{p92Expiry:false,p92Solid:true},{p92Trade:true,p92Docs:true},{p92Bicarb:true,p92Food:true},{p92SugarClass:false,p92Ash:1,p92Pb:2.5},{p92Ash:1.001},{p92Raw:false,p92P23:null},{p92LS:true,p92Proof:true,sodium:120}])assert(!hold92(q),JSON.stringify(check92(q).issues))
for(const q of [{p92Legal:false},{p92SulUse:true},{p92Single:false},{claim:true},{voluntary:true}])assert(hold92({...exempt92,...q}))
assert.equal(check92({}).energy,334.8)

console.log('92 Cane Gur â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p92\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [92,92-1,92]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==92,e.name)
 }
 form.elements=[]
 console.log('92 product fields verified',names.length)
}



const check93=o=>calc('Candied Produce',{...sample,p93Panel:true,p93Label:true,p93Lab:true,p93Use:true,p93Id:true,p93Pb:2.5,p93Cu:30,p93As:1.1,p93Sn:250,p93Cd:1.5,p93Hg:1,p93Me:0.25,p93Mel:2.5,p93A5:100,p93A6:200,p93A7:2000,p93A8:1000,p93A9:200,p93A10:200,p93A11:200,p93A12:250,p93A13:200,p93A14:7500,p93A15:1000,p93A16:200,p93A17:1000,p93A18:100,p93A19:200,p93A20:1000,p93A21:1000,p93A22:250,p93A23:200,p93A24:65,p93A25:10,p93A26:200,p93A27:300,p93A28:500,p93A30:800,p93A31:200,p93A32:200,p93A33:500,p93AP0:0,p93AP1:0,p93AP2:0,p93AP3:0,p93AP4:0,p93YM0:0,p93YM1:0,p93YM2:0,p93YM3:0,p93YM4:0,p93ST0:0,p93ST1:0,p93ST2:0,p93ST3:0,p93ST4:0,p93EB0:0,p93EB1:0,p93EB2:0,p93EB3:0,p93EB4:0,p93Map:true,p93Form:1,p93Tox:true,p93Sw:true,p93Red:17.5,p93Added:55,p93Proc:true,p93Path:true,p93Row:6,p93SO:0,carb:70,sugar:70,added:55,protein:5,erythritol:0,kcal:415,...o}), hold93=o=>check93(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold93({}),JSON.stringify(check93({}).issues))
for(let x of [{p93Id:false},{p93Panel:false},{p93Lab:false},{p93Label:false},{p93Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p93Pb:2.5001},{p93Cu:30.0001},{p93As:1.1001},{p93Sn:250.0001},{p93Cd:1.5001},{p93Hg:1.0001},{p93Me:0.2501},{p93Mel:2.5001},{p93A5:100.0001},{p93A6:200.0001},{p93A7:2000.0001},{p93A8:1000.0001},{p93A9:200.0001},{p93A10:200.0001},{p93A11:200.0001},{p93A12:250.0001},{p93A13:200.0001},{p93A14:7500.0001},{p93A15:1000.0001},{p93A16:200.0001},{p93A17:1000.0001},{p93A18:100.0001},{p93A19:200.0001},{p93A20:1000.0001},{p93A21:1000.0001},{p93A22:250.0001},{p93A23:200.0001},{p93A24:65.0001},{p93A25:10.0001},{p93A26:200.0001},{p93A27:300.0001},{p93A28:500.0001},{p93A30:800.0001},{p93A31:200.0001},{p93A32:200.0001},{p93A33:500.0001},{p93SO:10},{p93LS:true,p93Proof:true,sodium:121},{p93PS:true},{p93PH:true,p93Proof:true,p93RDA:1000},{p93Red:17.499},{p93Red:71},{sugar:69.99},{p93SO:100.01,p93Sul:true},{p93Sw:false},{p93Map:false},{p93Row:5},{p93AP0:100001},{p93YM0:101,p93YM1:101},{p93ST0:null},{p93Path:false},{p93Row:7},{p93Row:8,p93Ster:true},{p93Added:54},{p93Sugar:true}])assert(hold93(x),JSON.stringify(x))

for(const q of [{p93LS:true,p93Proof:true,sodium:120},{p93SO:10,p93Sul:true},{p93Form:2,p93AP0:100000,p93YM0:10000},{p93Form:3,p93Row:3,p93EB0:101,p93EB1:1000},{p93Row:7,p93Ster:true,p93YM0:100},{p93Row:8,p93Ster:true,p93Ret:true,p93AP2:50},{p93SO:100,p93Sul:true}])assert(!hold93(q))
for(const q of [{p93Row:3,p93EB0:101,p93EB1:101,p93EB2:101},{p93Row:7,p93Ster:true,p93YM0:101},{p93Row:8,p93Ster:true,p93Ret:true,p93AP2:51}])assert(hold93(q))
assert.equal(check93({}).rda.added,27.5)

console.log('93 Candied Produce â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p93\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [93,93-1,93]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==93,e.name)
 }
 form.elements=[]
 console.log('93 product fields verified',names.length)
}



const check94=o=>calc('Camembert',{...sample,p94Panel:true,p94Label:true,p94Lab:true,p94Use:true,p94Id:true,p94M:62,p94Cu:30,p94As:1.1,p94Sn:250,p94Cd:1.5,p94Hg:1,p94Me:0.25,p94Mel:2.5,p94Pb:0.02,p94AsMilk:0.1,p94PbMilk:0.02,p94M1:0.5,p94CAP:0.0003,p94EM:0.001,p94A12:15.0,p94A14:40.0,p94A15:12.0,p94A16:3000.0,p94A17:200.0,p94A18:300.0,p94A19:9000.0,p94A20:9000.0,p94A21:100.0,p94A22:100.0,p94A23:100.0,p94A24:50.0,p94A25:3000.0,p94A27:500.0,p94A28:100.0,p94A29:15.0,p94A30:15.0,p94A31:50000.0,p94A32:600.0,p94A33:10000.0,p94A34:25.0,p94A35:200.0,p94A37:40.0,p94A38:12.0,p94A39:300.0,p94A40:3000.0,p94A41:100.0,p94A42:100.0,p94A43:500.0,p94A44:75.0,p94A45:15.0,p94A46:50000.0,p94A47:50000.0,p94A48:1000.0,p94A49:1000.0,p94A50:100.0,p94A51:100.0,p94A53:30000.0,p94A54:40.0,p94A55:12.0,p94A56:100.0,p94A57:300.0,p94A58:3000.0,p94A59:100.0,p94A14:0,p94A20:0,p94A30:0,p94A32:0,p94A34:0,p94A37:0,p94A38:0,p94A39:0,p94A54:0,p94A40:0,p94Grade:40,p94M:56,p94W:0.25,p94Ref:0.25,p94MF:17.6,fat:17.6,carb:2,sugar:1,added:0,organic:0,ethanol:0,polyols:0,erythritol:0,fibre:0,kcal:206.4,p94Milk:true,p94Cold:true,p94Res:true,p94Safe:true,p94Rind:true,p94Flav:true,p94Remove:true,p94SO:0,p94C0:500,p94C1:101,p94C2:101,p94C3:100,p94C4:0,p94E0:9,p94E1:0,p94E2:0,p94E3:0,p94E4:0,p94S0:100,p94S1:11,p94S2:11,p94S3:10,p94S4:0,...o}), hold94=o=>check94(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold94({}),JSON.stringify(check94({}).issues))
for(let x of [{p94M:62.0001},{p94Cu:30.0001},{p94As:1.1001},{p94Sn:250.0001},{p94Cd:1.5001},{p94Hg:1.0001},{p94Me:0.2501},{p94Mel:2.5001},{p94Pb:0.0201},{p94AsMilk:0.10010000000000001},{p94PbMilk:0.0201},{p94M1:0.5001},{p94CAP:0.00039999999999999996},{p94EM:0.0011},{p94A12:15.0001},{p94A14:40.0001},{p94A15:12.0001},{p94A16:3000.0001},{p94A17:200.0001},{p94A18:300.0001},{p94A19:9000.0001},{p94A20:9000.0001},{p94A21:100.0001},{p94A22:100.0001},{p94A23:100.0001},{p94A24:50.0001},{p94A25:3000.0001},{p94A27:500.0001},{p94A28:100.0001},{p94A29:15.0001},{p94A30:15.0001},{p94A31:50000.0001},{p94A32:600.0001},{p94A33:10000.0001},{p94A34:25.0001},{p94A35:200.0001},{p94A37:40.0001},{p94A38:12.0001},{p94A39:300.0001},{p94A40:3000.0001},{p94A41:100.0001},{p94A42:100.0001},{p94A43:500.0001},{p94A44:75.0001},{p94A45:15.0001},{p94A46:50000.0001},{p94A47:50000.0001},{p94A48:1000.0001},{p94A49:1000.0001},{p94A50:100.0001},{p94A51:100.0001},{p94A53:30000.0001},{p94A54:40.0001},{p94A55:12.0001},{p94A56:100.0001},{p94A57:300.0001},{p94A58:3000.0001},{p94A59:100.0001},{p94Id:false},{p94Panel:false},{p94Lab:false},{p94Label:false},{p94Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p94SO:10},{p94LS:true,p94Proof:true,sodium:121},{p94PS:true},{p94PH:true,p94Proof:true,p94RDA:1000},{p94C0:501},{p94C3:101},{p94E0:10},{p94S0:101},{p94S3:11},{p94S1:null},{p94Safe:false},{p94MF:17.599},{p94M:55.9},{p94Milk:false},{p94Cold:false},{p94Egg:true},{p94Res:false},{p94Wrap:true,p94Remove:false},{p94A20:1},{p94A34:1},{p94A14:1},{p94A54:1},{p94A37:1},{p94A38:1},{p94Flav:false},{p94Rind:false},{p94A22:0,p94A32:101},{animal:false},{chol:null},{p94PH:true,p94RDA:50.01,p94Proof:true}])assert(hold94(x),JSON.stringify(x))

for(const q of [{p94LS:true,p94Proof:true,sodium:120},{p94SO:10,p94Sul:true},{p94PH:true,p94RDA:50,p94Proof:true},{p94A22:0,p94A32:600,p94Beta:true},{p94A19:0,p94A20:9000},{p94Wrap:true},{p94Egg:true,p94EggOK:true}])assert(!hold94(q),JSON.stringify(check94(q).issues))
for(const [g,m] of [[30,62],[40,59],[45,57],[55,52]]){
 const fat=g*(100-m)/100,q={p94Grade:g,p94M:m,p94MF:fat,fat,kcal:48+fat*9}
 assert(!hold94(q),JSON.stringify(check94(q).issues))
 assert(hold94({...q,p94M:m+.01}))
 assert(hold94({...q,p94MF:fat-.001}))
}
for(const q of [{p94W:.251},{p94Ref:null},{p94Grade:35},{p94Grade:null},{p94M:62.1}])assert(hold94(q))

console.log('94 Camembert â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p94\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [94,94-1,94]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==94,e.name)
 }
 form.elements=[]
 console.log('94 product fields verified',names.length)
}



const check95=o=>calc('Buffalo Milk',{...sample,p95Panel:true,p95Label:true,p95Lab:true,p95Use:true,p95Id:true,p95P:1500,p95U:700,p95Pb:0.02,p95Cu:30,p95As:1.1,p95Sn:250,p95Cd:1.5,p95Hg:1,p95Me:0.25,p95Mel:2.5,p95M1:0.5,p95CAP:0.0003,p95EM:0.001,p95P:0,p95N:.5,p95SNF:9,p95Treat:true,p95Cold:true,p95Safe:true,p95Route:3,p95Temp:72,p95Time:15,p95Ph:true,p95Cool:4,p95Life:7,p95Expiry:true,p95Sal:true,p95A0:50000,p95A1:30001,p95A2:30001,p95A3:30000,p95A4:0,p95C0:9,p95C1:0,p95C2:0,p95C3:0,p95C4:0,protein:3.19,fat:5,sat:3,trans:0,mufa:1,pufa:1,omega3:0,omega6:0,carb:5,sugar:5,added:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sodium:58.5,kcal:77.76,...o}), hold95=o=>check95(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold95({}),JSON.stringify(check95({}).issues))
for(let x of [{p95Id:false},{p95Panel:false},{p95Lab:false},{p95Label:false},{p95Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p95P:1500.0001},{p95U:700.0001},{p95Pb:0.0201},{p95Cu:30.0001},{p95As:1.1001},{p95Sn:250.0001},{p95Cd:1.5001},{p95Hg:1.0001},{p95Me:0.2501},{p95Mel:2.5001},{p95M1:0.5001},{p95CAP:0.00039999999999999996},{p95EM:0.0011},{p95SNF:8.99},{p95N:.51},{sodium:58.501},{p95P:1},{p95Other:true},{p95Temp:71.99},{p95Time:14.99},{p95Ph:false},{p95Cool:4.01},{p95A0:50001},{p95A3:30001},{p95C0:10},{p95Sal:false},{p95Life:8},{p95Expiry:false},{p95Omit:true},{p95Route:1},{p95Route:2},{unit:"ml"},{p95Can:true},{fat:4.99,kcal:77.67},{chol:null},{p95PH:true,p95Proof:true,density:1.03,p95RDA:50}])assert(hold95(x),JSON.stringify(x))

const sterile95={p95Seal:true,p95Ster:true,p95Date:true,p95P:1500},uht95={...sterile95,p95Route:5,p95Temp:135,p95Time:1,p95Life:15},sealed95={...sterile95,p95Route:4,p95Temp:115,p95Time:900,p95Life:30}
const ml95={unit:'ml',density:1.03,fat:5.15,sodium:60.255,kcal:79.11}
for(const q of [uht95,sealed95,ml95,{p95Route:1,p95Raw:true,p95Omit:true,p95Ex:true},{p95Route:2,p95Boil:true},{p95Temp:63,p95Time:1800},{p95Temp:71,p95Eq:true},{p95PS:true,p95RDA:50,p95Proof:true,density:1.03},{p95Can:true,p95Sn:150}])assert(!hold95(q),JSON.stringify(check95(q).issues))
for(const q of [{...uht95,p95Life:14},{...uht95,p95Temp:134.99},{...uht95,p95Time:.99},{...uht95,p95Ster:false},{...uht95,p95P:1500.1},{...sealed95,p95Time:899},{...sealed95,p95Life:29},{...sealed95,p95Seal:false},{...ml95,sodium:60.256},{p95Omit:true,p95Ex:true,claim:true},{p95Temp:63,p95Time:1799}])assert(hold95(q))

console.log('95 Buffalo Milk â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p95\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [95,95-1,95]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==95,e.name)
 }
 form.elements=[]
 console.log('95 product fields verified',names.length)
}



const check96=o=>calc('Bura Sugar',{...sample,p96Panel:true,p96Label:true,p96Lab:true,p96Use:true,p96Id:true,p96Suc:100,p96AIA:0.7,p96Ext:0.1,p96Ash:100,p96Pb:5,p96Cu:30,p96As:1.1,p96Sn:250,p96Cd:1.5,p96Hg:1,p96Me:0.25,p96Mel:2.5,p96P22:0.05,p96P23:0.25,p96P25:0.03,p96P27:0.1,p96P28:0.5,p96P29:0.4,p96P30:0.02,p96P31:0.01,p96P32:0.03,p96P33:0.02,p96P34:0.03,p96P35:0.1,p96P36:0.01,p96P37:0.02,p96P38:0.05,p96P39:0.05,p96P42:0.05,p96P24:0.1,p96P26:0.1,p96P40:0.05,p96P41:0.05,p96Cane:true,p96Beet:true,p96Suc:90,p96Ash:1.01,p96Added:true,p96Named:true,p96Basis:true,p96Micro:true,p96Mfd:true,p96SO:150,p96Sul:true,p96SulUse:true,p96Func:true,p96Ref:true,p96Cr:.02,p96RAsh:.03,p96RPb:.5,protein:0,carb:95,sugar:95,added:95,fat:0,sat:0,trans:0,mufa:0,pufa:0,omega3:0,omega6:0,organic:0,fibre:0,polyols:0,erythritol:0,ethanol:0,kcal:380,animal:false,...o}), hold96=o=>check96(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold96({}),JSON.stringify(check96({}).issues))
for(let x of [{p96Suc:100.0001},{p96AIA:0.7001},{p96Ext:0.10010000000000001},{p96Ash:100.0001},{p96Pb:5.0001},{p96Cu:30.0001},{p96As:1.1001},{p96Sn:250.0001},{p96Cd:1.5001},{p96Hg:1.0001},{p96Me:0.2501},{p96Mel:2.5001},{p96P22:0.050100000000000006},{p96P23:0.2501},{p96P25:0.0301},{p96P27:0.10010000000000001},{p96P28:0.5001},{p96P29:0.4001},{p96P30:0.0201},{p96P31:0.0101},{p96P32:0.0301},{p96P33:0.0201},{p96P34:0.0301},{p96P35:0.10010000000000001},{p96P36:0.0101},{p96P37:0.0201},{p96P38:0.050100000000000006},{p96P39:0.050100000000000006},{p96P42:0.050100000000000006},{p96P24:0.10010000000000001},{p96P26:0.10010000000000001},{p96P40:0.050100000000000006},{p96P41:0.050100000000000006},{p96Id:false},{p96Panel:false},{p96Lab:false},{p96Label:false},{p96Use:false},{kcal:254},{pack:20},{added:95.01},{sodium:null},{claim:true},{p96LS:true,p96Proof:true,sodium:121},{p96PS:true},{p96PH:true,p96Proof:true,p96RDA:1000},{p96Suc:89.99},{p96Suc:95.01},{p96Ash:1},{p96Named:false},{p96SO:150.01},{p96SO:10,p96Sul:false},{p96Colour:true},{p96Dirt:true},{p96Iron:true},{p96Other:true},{p96Micro:false},{p96Mfd:false},{p96Trade:true},{p96Sugar:true},{p96Added:false},{p96Func:false},{p96Ex:true},{p96P24:null},{p96Cr:.021},{p96RPb:.501},{p96RAsh:.031},{p96Basis:false}])assert(hold96(x),JSON.stringify(x))

for(const q of [{p96LS:true,p96Proof:true,sodium:120},{p96SO:10,p96Sul:true},{p96SO:9.99,p96Sul:false},{p96Trade:true,p96Docs:true},{p96Named:false,p96Ash:1,p96Pb:2.5},{p96Beet:false,p96P24:null},{p96Ex:true,p96Legal:true,p96SulUse:false,p96SO:0}])assert(!hold96(q),JSON.stringify(check96(q).issues))
assert.equal(check96({}).rda.added,47.5)

console.log('96 Bura Sugar â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p96\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [96,96-1,96]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==96,e.name)
 }
 form.elements=[]
 console.log('96 product fields verified',names.length)
}



const check97=o=>calc('Butter Oil',{...sample,p97Panel:true,p97Label:true,p97Lab:true,p97Use:true,p97Id:true,p97Milk:true,p97Cold:true,p97Res:true,p97Nat:true,p97Ratio:90,p97Tol:true,protein:0,carb:0,sugar:0,added:0,organic:0,ethanol:0,polyols:0,erythritol:0,fibre:0,trans:0,p97Total:3,p97Pb:0.02,p97Cu:30,p97As:1.1,p97Sn:250,p97Cd:1.5,p97Hg:1,p97Me:0.25,p97Mel:2.5,p97AsMilk:0.1,p97PbMilk:0.02,p97M1:0.5,p97CAP:0.0003,p97EM:0.001,p97M:0.4,p97BR:44,p97P:2,p97FFA:0.4,p97PV:0.6,p97AE:500,p97BHA:175,p97BHT:75,p97PG:100,p97Gall:100,p97Af:15,p97B1:10,p97MF:99.6,fat:99.6,sat:55,mufa:30,pufa:5,p97FA:95,kcal:896.4,p97RM:24,p97Baud:true,p97Beta:true,p97Hyg:true,p97Add:true,p97G:true,p97Scope:true,p97BHA:25,...o}), hold97=o=>check97(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold97({}),JSON.stringify(check97({}).issues))
for(let x of [{p97Pb:0.0201},{p97Cu:30.0001},{p97As:1.1001},{p97Sn:250.0001},{p97Cd:1.5001},{p97Hg:1.0001},{p97Me:0.2501},{p97Mel:2.5001},{p97AsMilk:0.10010000000000001},{p97PbMilk:0.0201},{p97M1:0.5001},{p97CAP:0.00039999999999999996},{p97EM:0.0011},{p97M:0.4001},{p97BR:44.0001},{p97P:2.0001},{p97FFA:0.4001},{p97PV:0.6001},{p97AE:500.0001},{p97BHA:175.0001},{p97BHT:75.0001},{p97PG:100.0001},{p97Gall:100.0001},{p97Af:15.0001},{p97B1:10.0001},{p97Id:false},{p97Panel:false},{p97Lab:false},{p97Label:false},{p97Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p97Milk:false},{p97Cold:false},{p97Res:false},{p97Tol:false},{p97Ratio:89.99},{p97Trade:true},{p97Nat:false},{p97Total:null},{p97FA:null},{p97MU:true,p97Proof:true},{p97PU:true,p97Proof:true},{p97TF:true,p97Proof:true},{animal:false},{chol:null},{omega3:null},{mufa:null},{pufa:null},{omega6:null},{p97BHA:25.01},{p97MF:99.59},{p97BR:39.999},{p97RM:23.99},{p97P:.49},{p97Baud:false},{p97Beta:false},{p97Hyg:false},{p97Add:false},{p97G:false},{p97Other:true},{p97Cit:true},{p97Scope:false},{p97Af:9},{p97TF:true,p97Total:1,p97Proof:true},{trans:2}])assert(hold97(x),JSON.stringify(x))

for(const q of [{p97BHA:175,p97BHT:25,p97PG:0},{p97BR:40,p97P:.5},{p97Cit:true,p97GMP:true},{p97MU:true,mufa:42.75,sat:40,p97Proof:true},{p97TF:true,p97Total:.99,p97Proof:true},{p97Trade:true,p97Docs:true}])assert(!hold97(q),JSON.stringify(check97(q).issues))
assert.equal(check97({}).energy,896.4)

console.log('97 Butter Oil â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p97\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [97,97-1,97]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==97,e.name)
 }
 form.elements=[]
 console.log('97 product fields verified',names.length)
}



const check98=o=>calc('Butter',{...sample,p98Panel:true,p98Label:true,p98Lab:true,p98Use:true,p98Id:true,p98Milk:true,p98Cold:true,p98Res:true,p98Nat:true,p98Ratio:90,p98Tol:true,protein:0,carb:0,sugar:0,added:0,organic:0,ethanol:0,polyols:0,erythritol:0,fibre:0,trans:0,p98Total:3,p98Pb:0.02,p98Cu:30,p98As:1.1,p98Sn:250,p98Cd:1.5,p98Hg:1,p98Me:0.25,p98Mel:2.5,p98AsMilk:0.1,p98PbMilk:0.02,p98M1:0.5,p98CAP:0.0003,p98EM:0.001,p98BR:44,p98Cur:100,p98Veg:600,p98Ann:20,p98Carot:35,p98AP0:50000,p98AP1:50000,p98AP2:50000,p98AP3:25000,p98AP4:25000,p98Col0:20,p98Col1:20,p98Col2:10,p98Col3:10,p98Col4:10,p98Sta0:50,p98Sta1:50,p98Sta2:10,p98Sta3:10,p98Sta4:10,p98YM0:50,p98YM1:50,p98YM2:50,p98YM3:20,p98YM4:20,p98Name:true,p98Paste:true,p98MF:80,fat:80,sat:43,mufa:25,pufa:5,p98FA:75,kcal:720,p98RM:24,p98Water:16,p98SNF:1,p98Salt:true,p98SaltPct:3,p98SaltNa:1179,sodium:1200,p98Na:true,p98Phos:739.2,p98P:true,p98Car:true,p98Hyg:true,p98EC:true,p98Sal:true,p98Lis:true,...o}), hold98=o=>check98(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold98({}),JSON.stringify(check98({}).issues))
for(let x of [{p98Pb:0.0201},{p98Cu:30.0001},{p98As:1.1001},{p98Sn:250.0001},{p98Cd:1.5001},{p98Hg:1.0001},{p98Me:0.2501},{p98Mel:2.5001},{p98AsMilk:0.10010000000000001},{p98PbMilk:0.0201},{p98M1:0.5001},{p98CAP:0.00039999999999999996},{p98EM:0.0011},{p98BR:44.0001},{p98Cur:100.0001},{p98Veg:600.0001},{p98Ann:20.0001},{p98Carot:35.0001},{p98AP3:25001},{p98AP0:50001},{p98AP1:null},{p98Col2:11},{p98Col0:21},{p98Col1:null},{p98Sta2:11},{p98Sta0:51},{p98Sta1:null},{p98YM3:21},{p98YM0:51},{p98YM1:null},{p98Id:false},{p98Panel:false},{p98Lab:false},{p98Label:false},{p98Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p98Milk:false},{p98Cold:false},{p98Res:false},{p98Tol:false},{p98Ratio:89.99},{p98Trade:true},{p98Nat:false},{p98Total:null},{p98FA:null},{p98MU:true,p98Proof:true},{p98PU:true,p98Proof:true},{p98TF:true,p98Proof:true},{animal:false},{chol:null},{omega3:null},{mufa:null},{pufa:null},{omega6:null},{p98Name:false},{p98Paste:false},{p98MF:79.99},{p98BR:39.99},{p98RM:23.99},{p98Water:16.01,p98SNF:0,p98Phos:0},{p98SNF:2.01,p98Water:14},{p98SaltPct:3.01,p98SNF:0},{p98SaltNa:1201},{p98Na:false},{p98White:true,p98Prefix:true},{p98Phos:739.21},{p98P:false},{p98Car:false},{p98Other:true},{p98GMP:true},{p98EC:false},{p98Sal:false},{p98Lis:false},{p98Hyg:false},{p98Rip:true,p98Col0:21},{p98TF:true,p98Total:.2,p98Proof:true}])assert(hold98(x),JSON.stringify(x))

const w98={p98White:true,p98Prefix:true,p98Salt:false,p98SaltPct:0,p98SaltNa:0,p98Water:20,p98SNF:4,p98MF:76,fat:76,kcal:684,p98Phos:704}
for(const q of [w98,{...w98,p98Paste:false,p98Prefix:false,p98Rip:true,p98AP0:null},{p98BR:40,p98Water:15,p98SNF:2},{p98Rip:true,p98AP0:50001},{p98GMP:true,p98Tech:true},{p98TF:true,p98Proof:true,p98Total:.99,p98Edible:true},{p98Trade:true,p98Docs:true}])assert(!hold98(q),JSON.stringify(check98(q).issues))
for(const q of [{p98Prefix:false},{p98Salt:true},{p98MF:75.99},{p98Phos:704.01},{p98Paste:false,p98Prefix:false}])assert(hold98({...w98,...q}))
assert.equal(check98({}).rda.sodium,15)

console.log('98 Butter â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p98\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [98,98-1,98]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==98,e.name)
 }
 form.elements=[]
 console.log('98 product fields verified',names.length)
}



const check99=o=>calc('Plain Buttermilk',{...sample,p99Panel:true,p99Label:true,p99Lab:true,p99Use:true,p99Id:true,p99Pb:0.02,p99Cu:30,p99As:1.1,p99Sn:250,p99Cd:1.5,p99Hg:1,p99Me:0.25,p99Mel:2.5,p99AsMilk:0.1,p99PbMilk:0.02,p99M1:0.5,p99CAP:0.0003,p99EM:0.001,p99P:1500,p99Col0:100,p99Col1:100,p99Col2:10,p99Col3:10,p99Col4:10,p99Sta0:100,p99Sta1:100,p99Sta2:10,p99Sta3:10,p99Sta4:10,p99YM0:100,p99YM1:100,p99YM2:100,p99YM3:50,p99YM4:50,p99Route:2,p99Heat:true,p99Name:true,p99Prot:2.9,p99Ac:.45,p99Count:1e7,p99Culture:true,p99Class:true,p99EC:true,p99Safe:true,p99Hyg:true,p99Basis:true,p99Expiry:true,p99Life:7,p99Tol:true,p99Ratio:90,unit:"ml",density:1.03,fat:1.5,sat:1,trans:0,protein:3,sugar:2.5,added:0,carb:3,fibre:0,polyols:0,organic:0,erythritol:0,ethanol:0,mufa:0,pufa:0,omega3:0,omega6:0,kcal:37.5,sodium:120,...o}), hold99=o=>check99(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold99({}),JSON.stringify(check99({}).issues))
for(let x of [{p99Pb:0.0201},{p99Cu:30.0001},{p99As:1.1001},{p99Sn:250.0001},{p99Cd:1.5001},{p99Hg:1.0001},{p99Me:0.2501},{p99Mel:2.5001},{p99AsMilk:0.10010000000000001},{p99PbMilk:0.0201},{p99M1:0.5001},{p99CAP:0.00039999999999999996},{p99EM:0.0011},{p99P:1500.0001},{p99Col2:11},{p99Col0:101},{p99Col1:null},{p99Sta2:11},{p99Sta0:101},{p99Sta1:null},{p99YM3:51},{p99YM0:101},{p99YM1:null},{p99Id:false},{p99Panel:false},{p99Lab:false},{p99Label:false},{p99Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p99Route:3,p99FM:40},{protein:2.9,kcal:37.1},{p99Prot:2.899},{p99Ac:.449},{p99Heat:false},{p99Name:false},{p99Culture:false},{p99Count:9999999},{p99Live:true,p99Proof:true,p99Extra:999999},{p99Post:true,p99Live:true,p99Proof:true},{p99Other:true},{p99Hyg:false},{p99Alt:true},{p99EC:false},{p99Safe:false},{p99Expiry:false},{p99Life:8},{p99Ratio:89.99},{p99Basis:false},{density:null},{p99LF:true,p99Proof:true,unit:"g"},{p99Na:true,p99Proof:true,sodium:121},{p99LS:true,p99Proof:true,sugar:2.51}])assert(hold99(x),JSON.stringify(x))

for(const q of [{p99Route:1,p99Class:false,p99Alt:true,p99Count:null,p99Prot:null,p99Ac:null},{p99Post:true,p99Count:null},{p99Live:true,p99Extra:1e6,p99Proof:true},{p99LF:true,p99LS:true,p99Na:true,p99Proof:true},{p99Life:8,p99Date:true}])assert(!hold99(q),JSON.stringify(check99(q).issues))
for(const v of [39.99,40])assert.equal(check99({p99Route:3,p99FM:v}).issues.some(s=>s.includes('fraction must')),v<40)

console.log('99 Plain Buttermilk â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p99\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [99,99-1,99]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==99,e.name)
 }
 form.elements=[]
 console.log('99 product fields verified',names.length)
}



const check100=o=>calc('Calcium Saccharin',{...sample,p100Panel:true,p100Label:true,p100Lab:true,p100Use:true,p100Id:true,p100Purity:100,p100Moist:15,p100Tol:25,p100Pb:10,p100Cu:30,p100As:1.1,p100Sn:250,p100Cd:1.5,p100Hg:1,p100Me:0.25,p100Mel:2.5,p100Id:true,p100Ben:true,p100Carb:true,p100IP:true,p100Hyg:true,p100Chem:true,p100Purity:99,p100Pack:true,p100Route:1,...o}), hold100=o=>check100(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold100({}),JSON.stringify(check100({}).issues))
for(let x of [{p100Purity:100.0001},{p100Moist:15.0001},{p100Tol:25.0001},{p100Pb:10.0001},{p100Cu:30.0001},{p100As:1.1001},{p100Sn:250.0001},{p100Cd:1.5001},{p100Hg:1.0001},{p100Me:0.2501},{p100Mel:2.5001},{p100Purity:98.999},{p100Id:false},{p100Ben:false},{p100Carb:false},{p100IP:false},{p100Hyg:false},{p100Chem:false},{p100Pack:false},{p100J:true,p100Se:30},{p100Mix:true},{p100Route:4},{claim:true}])assert(hold100(x),JSON.stringify(x))

const food100={p100Route:3,p100Cat:"1",p100Main:79,p100Other:1,p100Basis:true,p100Allowed:true,p100Warn:true,p100Non:true,p100Sweet:true,p100Special:true,p100Cocoa:true,p100Maple:true,p100Served:true,p100Disp:true,p100RTD:true}
assert(!check100({}).energy)
for(const [i,m] of [80, 100, 100, 100, 200, 100, 160, 200, 200, 200, 200, 100, 160, 160, 160, 160, 200, 200, 160, 100, 80, 500, 500, 500, 2500, 500, 100, 100, 170, 170, 170, 500, 500, 160, 160, 160, 200, 100, 300, null, 1500, 320, 110, 160, 200, 200, 500, 80, 80, 80, 300, 300, 300, 450, 200, 80, 100].entries()){
 const q={...food100,p100Cat:String(i+1),p100Main:m-1}
 if(!m){assert(hold100(q));continue}
 assert(!hold100(q),JSON.stringify(check100(q).issues));assert(hold100({...q,p100Main:m-.999}))
}
for(const [j,k] of [[15,'p100Sweet'],[28,'p100Cocoa'],[37,'p100Special'],[47,'p100Maple'],[58,'p100Served'],[62,'p100Disp'],[63,'p100RTD']])assert(hold100({...food100,p100Cat:j-8,[k]:false}))
for(const q of [{p100Cat:0},{p100Cat:58},{p100Cat:32,p100Pork:true},{p100Cat:24,p100Mint:true,p100Main:3000},{p100Non:false},{p100Warn:false},{p100Allowed:false},{p100Basis:false},{p100Free:true,p100Proof:true},{kcal:256},{p100Route:2,p100Table:true}])assert(hold100({...food100,...q}))
for(const q of [{p100Cat:24,p100Mint:true,p100Main:2999},{p100Route:2,p100Table:true,p100GMP:true},{p100Free:true,p100Proof:true,sugar:.5,added:0},{p100J:true,p100Pb:1,p100Se:30}])assert(!hold100({...food100,...q}))
assert(!hold100({p100Route:2,p100Table:true,p100GMP:true,p100Warn:true,p100Main:10,p100Other:0,p100Allowed:true,p100Basis:true,kcal:null}))
assert(hold100({p100J:true,p100Pb:1,p100Se:30.01}))
assert.equal((html.split('name="p100Cat"')[1].split('</select>')[0].match(/<option/g)||[]).length,58)

console.log('100 Calcium Saccharin â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p100\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [100,100-1,100]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==100,e.name)
 }
 form.elements=[]
 console.log('100 product fields verified',names.length)
}



const check101=o=>calc('Camel Milk',{...sample,p101Panel:true,p101Label:true,p101Lab:true,p101Use:true,p101Id:true,p101P:1500,p101U:700,p101Pb:0.02,p101Cu:30,p101As:1.1,p101Sn:250,p101Cd:1.5,p101Hg:1,p101Me:0.25,p101Mel:2.5,p101M1:0.5,p101CAP:0.0003,p101EM:0.001,p101P:0,p101N:.5,p101SNF:6,p101Method:true,p101Species:true,p101Tol:true,p101Ratio:90,p101Treat:true,p101Cold:true,p101Safe:true,p101Route:3,p101Temp:72,p101Time:15,p101Ph:true,p101Cool:4,p101Life:7,p101Expiry:true,p101Sal:true,p101A0:50000,p101A1:30001,p101A2:30001,p101A3:30000,p101A4:0,p101C0:9,p101C1:0,p101C2:0,p101C3:0,p101C4:0,protein:3.19,fat:2,sat:1,trans:0,mufa:.5,pufa:.5,omega3:0,omega6:0,carb:2.5,sugar:2.5,added:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sodium:39.0,kcal:40.76,...o}), hold101=o=>check101(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold101({}),JSON.stringify(check101({}).issues))
for(let x of [{p101Id:false},{p101Panel:false},{p101Lab:false},{p101Label:false},{p101Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p101P:1500.0001},{p101U:700.0001},{p101Pb:0.0201},{p101Cu:30.0001},{p101As:1.1001},{p101Sn:250.0001},{p101Cd:1.5001},{p101Hg:1.0001},{p101Me:0.2501},{p101Mel:2.5001},{p101M1:0.5001},{p101CAP:0.00039999999999999996},{p101EM:0.0011},{p101SNF:5.99},{p101Method:false},{p101Ratio:89.99},{p101Species:false},{p101LF:true,p101Proof:true,density:1.03},{p101N:.51},{sodium:39.001},{p101P:1},{p101Other:true},{p101Temp:71.99},{p101Time:14.99},{p101Ph:false},{p101Cool:4.01},{p101A0:50001},{p101A3:30001},{p101C0:10},{p101Sal:false},{p101Life:8},{p101Expiry:false},{p101Omit:true},{p101Route:1},{p101Route:2},{unit:"ml"},{p101Can:true},{fat:1.99,kcal:40.67},{chol:null},{p101PH:true,p101Proof:true,density:1.03,p101RDA:80}])assert(hold101(x),JSON.stringify(x))

const sterile101={p101Seal:true,p101Ster:true,p101Date:true,p101P:1500},uht101={...sterile101,p101Route:5,p101Temp:135,p101Time:1,p101Life:15},sealed101={...sterile101,p101Route:4,p101Temp:115,p101Time:900,p101Life:30}
const ml101={unit:'ml',density:1.03,fat:2.06,sodium:40.17,kcal:41.3}
for(const q of [uht101,sealed101,ml101,{p101Route:1,p101Raw:true,p101Omit:true,p101Ex:true},{p101Route:2,p101Boil:true},{p101Temp:63,p101Time:1800},{p101Temp:71,p101Eq:true},{p101PS:true,p101RDA:50,p101Proof:true,density:1.03},{p101Can:true,p101Sn:150},{p101LS:true,p101Proof:true,density:1.03}])assert(!hold101(q),JSON.stringify(check101(q).issues))
for(const q of [{...uht101,p101Life:14},{...uht101,p101Temp:134.99},{...uht101,p101Time:.99},{...uht101,p101Ster:false},{...uht101,p101P:1500.1},{...sealed101,p101Time:899},{...sealed101,p101Life:29},{...sealed101,p101Seal:false},{...ml101,sodium:40.171},{p101Omit:true,p101Ex:true,claim:true},{p101Temp:63,p101Time:1799}])assert(hold101(q))

console.log('101 Camel Milk â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p101\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [101,101-1,101]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==101,e.name)
 }
 form.elements=[]
 console.log('101 product fields verified',names.length)
}



const check102=o=>calc('Comminuted Retort Meat',{...sample,p102Panel:true,p102Label:true,p102Lab:true,p102Use:true,p102Id:true,p102Cu:30,p102As:1.1,p102Sn:250,p102Cd:1.5,p102Hg:1,p102Me:0.25,p102Mel:2.5,p102Pb:5,p102Chl:0.0003,p102EM:0.001,p102Nit:80,p102P:2200,p102SG:5000,p102Toc:500,p102Poly:5000,p102PG:200,p102BHA:200,p102Blue:200,p102Er:15,p102Grape:5000,p102Rib:1000,p102PGA:3000,p102Sor:1500,p102Dia:1000,p102Car:20,p102Ed:35,p102Yellow:200,p102M38:0,p102M39:0,p102M40:0,p102M41:0,p102M42:0,p102M43:0,p102M44:0,p102Na:true,p102Glaze:true,p102Decor:true,p102SGscope:true,p102Er:0,p102Pb:2.5,p102PG:100,p102BHA:100,p102Nit:0,p102SO:0,p102F:4,p102Run:4,p102Process:true,p102Stable:true,p102Temp:35,p102Days:10,p102Hyg:true,p102Safety:true,p102Vet:true,p102Class:true,p102Mark:true,p102Mace:true,p102Af:20,p102B1:10,p102Saf:10,p102Ni:true,p102Nick:1.5,p102Oils:10,p102Mush:true,p102Ag:100,...o}), hold102=o=>check102(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold102({}),JSON.stringify(check102({}).issues))
for(let x of [{p102Id:false},{p102Panel:false},{p102Lab:false},{p102Label:false},{p102Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p102Cu:30.0001},{p102As:1.1001},{p102Sn:250.0001},{p102Cd:1.5001},{p102Hg:1.0001},{p102Me:0.2501},{p102Mel:2.5001},{p102Pb:5.0001},{p102Chl:0.00039999999999999996},{p102EM:0.0011},{p102Nit:80.0001},{p102P:2200.0001},{p102SG:5000.0001},{p102Toc:500.0001},{p102Poly:5000.0001},{p102PG:200.0001},{p102BHA:200.0001},{p102Blue:200.0001},{p102Er:15.0001},{p102Grape:5000.0001},{p102Rib:1000.0001},{p102PGA:3000.0001},{p102Sor:1500.0001},{p102Dia:1000.0001},{p102Car:20.0001},{p102Ed:35.0001},{p102Yellow:200.0001},{p102M38:0.0001},{p102M39:0.0001},{p102M40:0.0001},{p102M41:0.0001},{p102M42:0.0001},{p102M43:0.0001},{p102M44:0.0001},{p102SO:10},{p102LS:true,p102Proof:true,sodium:121},{p102PS:true},{p102PH:true,p102Proof:true,p102RDA:1000},{p102Run:3.99},{p102F:null},{p102F:0},{p102Temp:37},{p102Days:5},{p102Temp:55},{p102Stable:false},{p102Process:false},{p102Hyg:false},{p102Safety:false},{p102Vet:false},{p102Na:false},{p102Class:false},{p102Trade:true},{p102Mark:false},{p102Glaze:false},{p102Decor:false},{p102SGscope:false},{p102Er:1},{p102Nit:1},{p102Ban:true},{p102BHA:101},{p102Lunch:true},{p102Saf:10.01},{p102Ag:101},{p102Nick:1.51},{p102Af:20.01},{p102B1:10.01},{p102Pb:2.51},{p102Tin:true,p102Pouch:true},{trans:.201},{animal:false},{chol:null},{p102M38:null}])assert(hold102(x),JSON.stringify(x))

const n102={p102Lunch:true,p102P:1320,p102Total:3520,p102Hum:true,p102Blue:0,p102Grape:0,p102PGA:0,p102Sor:0,p102Dia:0,p102Car:0,p102Ed:0,p102Yellow:0,p102SG:0,p102Toc:0,p102Poly:0,p102PG:0,p102BHA:0,p102Nit:80,p102Sn:50,p102Er:15,p102Binder:true}
for(const q of [{p102LS:true,p102Proof:true,sodium:120},{p102SO:10,p102Sul:true},n102,{...n102,p102Tin:true,p102Sn:200},{...n102,p102Lunch:false,p102Chop:true,p102Tin:true,p102Sn:250},{p102Generic:true,p102Pb:5},{p102Temp:55,p102Days:5},{p102Pouch:true},{p102Trade:true,p102Docs:true},{trans:.2},{p102PH:true,p102RDA:50,p102Proof:true}])assert(!hold102(q),JSON.stringify(check102(q).issues))
for(const q of [{p102Tin:true,p102Sn:201},{p102Sn:51},{p102Nit:80.01},{p102PG:1},{p102Toc:1},{p102P:1321},{p102Total:3521},{p102Total:null},{p102Hum:false},{p102Binder:false},{p102Generic:true},{p102Ed:1},{p102Chop:true}])assert(hold102({...n102,...q}))

console.log('102 Comminuted Retort Meat â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p102\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [102,102-1,102]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==102,e.name)
 }
 form.elements=[]
 console.log('102 product fields verified',names.length)
}



const check103=o=>calc('Canned Tomatoes',{...sample,p103Panel:true,p103Label:true,p103Lab:true,p103Use:true,p103Id:true,p103Pb:1,p103Cu:30,p103As:1.1,p103Sn:250,p103Cd:1.5,p103Hg:1,p103Me:0.25,p103Mel:2.5,p103Cr:1,p103Sb:1,p103Ni:1,p103Ace:200,p103Asp:1000,p103Ed:365,p103Neo:33,p103P:2200,p103Sil:10,p103Sac:160,p103Tin:25,p103Ste:70,p103Suc:580,sodium:1180.2,p103Net:400,p103Salt:12,p103Whole:true,p103Peeled:true,p103Can:true,p103Seal:true,p103Dr:224,p103Vac:1,p103Head:7,p103Liquid:true,p103Acid:true,p103Firm:true,p103Ca:.045,p103PHval:4.5,p103Blem:1.4,p103Peel:12,p103Sour:true,p103Warning:true,p103Combo:true,p103Af:20,p103B1:10,p103Basis:true,p103Heat:true,p103Hyg:true,p103Path:true,p103Therm:true,p103Cap:400,p103Fill:360,p103SO:0,p103A0:1000,p103A1:100,p103A2:1,p103A3:0,p103A4:1,p103Y0:100,p103Y1:50,p103Y2:1,p103Y3:0,p103Y4:0,...o}), hold103=o=>check103(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold103({}),JSON.stringify(check103({}).issues))
for(let x of [{p103Id:false},{p103Panel:false},{p103Lab:false},{p103Label:false},{p103Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p103Pb:1.0001},{p103Cu:30.0001},{p103As:1.1001},{p103Sn:250.0001},{p103Cd:1.5001},{p103Hg:1.0001},{p103Me:0.2501},{p103Mel:2.5001},{p103Cr:1.0001},{p103Sb:1.0001},{p103Ni:1.0001},{p103Ace:200.0001},{p103Asp:1000.0001},{p103Ed:365.0001},{p103Neo:33.0001},{p103P:2200.0001},{p103Sil:10.0001},{p103Sac:160.0001},{p103Tin:25.0001},{p103Ste:70.0001},{p103Suc:580.0001},{p103SO:10},{p103LS:true,p103Proof:true,sodium:121},{p103PS:true},{p103PH:true,p103Proof:true,p103RDA:1000},{p103Glass:true},{p103Ban:true},{p103Salt:12.01,sodium:1200},{sodium:1180.19},{p103Whole:false},{p103Fill:359.99},{p103Dr:223.99},{p103Peel:12.01},{p103Blem:1.401},{p103Ca:.0451},{p103PHval:4.51},{p103Vac:0},{p103Head:7.01},{p103Sour:false},{p103Warning:false},{p103Acid:false},{p103Af:21},{p103B1:11},{p103SO:51,p103Sul:true},{p103Basis:false},{p103A1:101},{p103A0:1001},{p103Y0:101},{p103Y1:51},{p103Heat:false},{p103Hyg:false},{p103Path:false},{p103Ret:true},{p103Therm:false},{p103Low:true,p103Proof:true}])assert(hold103(x),JSON.stringify(x))

const ret103={p103Therm:false,p103Ret:true,p103SRC:true,p103Inc:true,p103A0:50,p103A1:50,p103Y0:null},cut103={p103Whole:false,p103Cut:true,p103Ca:.08,p103Peel:50,p103Skin:true,p103Peeled:false},glass103={p103Can:false,p103Glass:true,p103Fill:342,p103Vac:null}
for(const q of [{p103LS:true,p103Proof:true,sodium:120,p103Salt:1},{p103SO:10,p103Sul:true},ret103,cut103,glass103,{p103Liquid:false,p103Solid:true,p103Firm:false,p103PHval:null},{p103Low:true,p103Proof:true,sugar:5},{p103SO:50,p103Sul:true}])assert(!hold103(q),JSON.stringify(check103(q).issues))
for(const q of [{p103A0:51},{p103Inc:false},{p103SRC:false}])assert(hold103({...ret103,...q}))
for(const q of [{...cut103,p103Peel:50.01},{...cut103,p103Ca:.0801},{...glass103,p103Fill:341.99}])assert(hold103(q))

console.log('103 Canned Tomatoes â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p103\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [103,103-1,103]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==103,e.name)
 }
 form.elements=[]
 console.log('103 product fields verified',names.length)
}



const check104=o=>calc('Carbonated Caffeinated Beverage',{...sample,p104Panel:true,p104Label:true,p104Lab:true,p104Use:true,p104Id:true,p104AP:50,p104Col:0,p104YM:2,p104Pb:10,p104Cu:1.5,p104As:0.25,p104Ch:0.001,p104Mal:0.01,p104NaSac:100,p104Cd:1.5,p104Hg:1,p104Me:0.25,p104Mel:2.5,p104A25:1000.0,p104A26:300,p104A27:100.0,p104A29:600.0,p104A31:200.0,p104A32:100.0,p104A33:100.0,p104A34:300.0,p104A35:200.0,p104A36:5000.0,p104A37:50000.0,p104A38:200.0,p104A39:2000.0,p104A40:500.0,p104A41:5000.0,p104A42:200.0,p104A43:100.0,p104A44:100.0,p104A45:300.0,p104A46:500.0,p104A47:100.0,p104A48:100.0,p104A49:200.0,p104A50:33.0,p104A51:1000.0,p104A52:500.0,p104A53:20.0,p104A54:1000.0,p104A55:50.0,p104A56:1000.0,p104A57:500.0,p104A58:50.0,p104A59:500.0,p104A61:20.0,p104A62:500.0,p104A63:200.0,p104A64:300.0,p104A65:100.0,p104A66:100.0,p104A67:100.0,p104A68:50.0,p104A69:250.0,p104A71:100.0,p104A72:200.0,p104A73:500.0,p104A74:100.0,p104A75:1000.0,p104A76:200.0,p104A77:100.0,p104A78:800.0,p104A79:5.0,p104A80:50.0,p104A81:50.0,p104A82:300.0,unit:"ml",density:1.02,serving:250,pack:250,protein:0,fat:0,sat:0,trans:0,animal:false,chol:0,sugar:5,carb:5,added:5,polyols:0,erythritol:0,organic:0,ethanol:0,fibre:0,mufa:0,pufa:0,omega3:0,omega6:0,kcal:20,p104Caf:300,p104Print:75,p104Count:2,p104High:true,p104Day:true,p104Water:true,p104Basis:true,p104Vit:true,p104D3:1000,p104D4:600,p104D5:50,p104D6:5,p104D7:50,p104D8:50,p104D9:50,p104D10:50,p104D11:50,p104Added:true,p104Box:true,p104Canned:true,p104Tin:150,p104PbReview:true,p104Mace:true,p104Saf:10,p104PH:3.5,p104Ben:600,p104SO:0,p104Sweet:true,p104Ester:true,p104ND:true,p104Met:200,p104Carrier:true,...o}), hold104=o=>check104(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold104({}),JSON.stringify(check104({}).issues))
for(let x of [{p104Id:false},{p104Panel:false},{p104Lab:false},{p104Label:false},{p104Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p104AP:50.0001},{p104Col:0.0001},{p104YM:2.0001},{p104Pb:10.0001},{p104Cu:1.5001},{p104As:0.2501},{p104Ch:0.0011},{p104Mal:0.0101},{p104NaSac:100.0001},{p104Cd:1.5001},{p104Hg:1.0001},{p104Me:0.2501},{p104Mel:2.5001},{p104A25:1000.0001},{p104A26:300.0001},{p104A27:100.0001},{p104A29:600.0001},{p104A31:200.0001},{p104A32:100.0001},{p104A33:100.0001},{p104A34:300.0001},{p104A35:200.0001},{p104A36:5000.0001},{p104A37:50000.0001},{p104A38:200.0001},{p104A39:2000.0001},{p104A40:500.0001},{p104A41:5000.0001},{p104A42:200.0001},{p104A43:100.0001},{p104A44:100.0001},{p104A45:300.0001},{p104A46:500.0001},{p104A47:100.0001},{p104A48:100.0001},{p104A49:200.0001},{p104A50:33.0001},{p104A51:1000.0001},{p104A52:500.0001},{p104A53:20.0001},{p104A54:1000.0001},{p104A55:50.0001},{p104A56:1000.0001},{p104A57:500.0001},{p104A58:50.0001},{p104A59:500.0001},{p104A61:20.0001},{p104A62:500.0001},{p104A63:200.0001},{p104A64:300.0001},{p104A65:100.0001},{p104A66:100.0001},{p104A67:100.0001},{p104A68:50.0001},{p104A69:250.0001},{p104A71:100.0001},{p104A72:200.0001},{p104A73:500.0001},{p104A74:100.0001},{p104A75:1000.0001},{p104A76:200.0001},{p104A77:100.0001},{p104A78:800.0001},{p104A79:5.0001},{p104A80:50.0001},{p104A81:50.0001},{p104A82:300.0001},{p104D3:1000.01},{p104D4:600.01},{p104D5:50.01},{p104D6:5.01},{p104D7:50.01},{p104D8:50.01},{p104D9:50.01},{p104D10:50.01},{p104D11:50.01},{unit:"g"},{density:null},{p104Caf:144.99,p104Print:36.2475},{p104Caf:300.01,p104Print:75.0025},{p104Print:74.99},{p104Count:2.1},{p104Count:3},{p104Count:0},{p104High:false},{p104Day:false},{p104Water:false},{p104Added:true,p104Box:false},{p104Vit:false},{p104Basis:false},{p104Extra:true},{p104Tin:151},{p104Saf:11},{p104PbReview:false},{p104PH:3.5,p104Ben:601},{p104PH:3.51,p104Ben:1001},{p104SO:10},{p104SOadd:true,p104SO:5},{p104SO:71,p104Sul:true},{p104Sweet:false},{p104Ret:true},{p104ND:false},{p104Met:201},{p104Ester:false},{p104Carrier:false},{p104Other:true},{p104Low:true,p104Proof:true},{p104No:true,p104Proof:true},{p104LE:true},{p104Free:true,p104Proof:true}])assert(hold104(x),JSON.stringify(x))

for(const q of [{p104Caf:145,p104Print:36.25},{p104PH:3.51,p104Ben:1000},{p104Extra:true,p104Approval:true},{p104Ret:true,p104Body:true},{p104SO:70,p104SOadd:true,p104SOtype:true,p104Sul:true},{p104SO:9.99},{p104LE:true,p104Proof:true},{p104Low:true,p104Proof:true,sugar:2.5,added:2.5},{p104Free:true,p104No:true,p104Proof:true,sugar:.5,added:0},{p104Added:false,p104Box:false},{p104Canned:false,p104Tin:null},{p104Count:1,p104D3:2000}])assert(!hold104(q),JSON.stringify(check104(q).issues))
assert(hold104({serving:251,pack:251,p104Print:75.3}))

console.log('104 Carbonated Caffeinated Beverage â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p104\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [104,104-1,104]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==104,e.name)
 }
 form.elements=[]
 console.log('104 product fields verified',names.length)
}



const check105=o=>calc('Carbonated Fruit Drinks',{...sample,p105Panel:true,p105Label:true,p105Lab:true,p105Use:true,p105Id:true,unit:"ml",density:1.02,serving:250,pack:250,protein:0,fat:0,sat:0,trans:0,animal:false,chol:0,sugar:5,carb:5,added:4,polyols:0,erythritol:0,organic:0,ethanol:0,fibre:0,mufa:0,pufa:0,omega3:0,omega6:0,kcal:20,p105Basis:true,p105Can:true,p105Tin:150,p105Mace:true,p105Saf:10,p105Apple:true,p105Pat:50,p105Stone:true,p105HC:5,p105Combo:true,p105Af:20,p105B1:10,p105PH:3.5,p105Ben:600,p105SO:0,p105Sweet:true,p105ND:true,p105Met:200,p105Carrier:true,p105A25:1000.0,p105A26:600.0,p105A27:100.0,p105A29:600.0,p105A31:200.0,p105A32:100.0,p105A33:100.0,p105A34:300.0,p105A35:200.0,p105A36:5000.0,p105A37:50000.0,p105A38:200.0,p105A39:2000.0,p105A40:500.0,p105A41:5000.0,p105A42:200.0,p105A43:100.0,p105A44:150.0,p105A45:300.0,p105A46:500.0,p105A47:100.0,p105A48:100.0,p105A49:200.0,p105A50:33.0,p105A51:1000.0,p105A52:500.0,p105A53:20.0,p105A54:1000.0,p105A55:100.0,p105A56:1000.0,p105A57:500.0,p105A58:50.0,p105A59:500.0,p105A61:20.0,p105A62:500.0,p105A63:200.0,p105A64:300.0,p105A65:100.0,p105A66:100.0,p105A67:100.0,p105A68:50.0,p105A69:250.0,p105A71:100.0,p105A72:200.0,p105A73:500.0,p105A74:100.0,p105A75:1000.0,p105A76:200.0,p105A77:100.0,p105A78:800.0,p105Canthaxanthin:100,p105Riboflavins:100,p105Cd:1.5,p105Hg:1,p105Me:0.25,p105Mel:2.5,p105As:1.1,p105Cu:7,p105Pb:2.5,p105Matrix:true,p105J:10,p105Batch:100,p105Name:true,p105Rigid:true,p105Cap:300,p105Fill:270,p105Hyg:true,p105Path:true,p105Lis:true,p105AP0:500,p105AP1:50,p105AP2:0,p105AP3:50,p105AP4:30,p105YM0:9,p105YM1:0,p105YM2:0,p105YM3:0,p105YM4:9,...o}), hold105=o=>check105(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold105({}),JSON.stringify(check105({}).issues))
for(let x of [{p105Id:false},{p105Panel:false},{p105Lab:false},{p105Label:false},{p105Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{unit:"g"},{density:null},{p105Tin:151},{p105Saf:11},{p105Pat:51},{p105HC:5.1},{p105Af:21},{p105B1:11},{p105Ben:601},{p105PH:3.51,p105Ben:1001},{p105SO:10},{p105SOadd:true,p105SO:5},{p105SO:71,p105Sul:true},{p105Sweet:false},{p105ND:false},{p105Met:201},{p105Carrier:false},{p105Other:true},{p105Low:true,p105Proof:true},{p105No:true,p105Proof:true},{p105LE:true},{p105Free:true,p105Proof:true},{p105A25:1000.0001},{p105A26:600.0001},{p105A27:100.0001},{p105A29:600.0001},{p105A31:200.0001},{p105A32:100.0001},{p105A33:100.0001},{p105A34:300.0001},{p105A35:200.0001},{p105A36:5000.0001},{p105A37:50000.0001},{p105A38:200.0001},{p105A39:2000.0001},{p105A40:500.0001},{p105A41:5000.0001},{p105A42:200.0001},{p105A43:100.0001},{p105A44:150.0001},{p105A45:300.0001},{p105A46:500.0001},{p105A47:100.0001},{p105A48:100.0001},{p105A49:200.0001},{p105A50:33.0001},{p105A51:1000.0001},{p105A52:500.0001},{p105A53:20.0001},{p105A54:1000.0001},{p105A55:100.0001},{p105A56:1000.0001},{p105A57:500.0001},{p105A58:50.0001},{p105A59:500.0001},{p105A61:20.0001},{p105A62:500.0001},{p105A63:200.0001},{p105A64:300.0001},{p105A65:100.0001},{p105A66:100.0001},{p105A67:100.0001},{p105A68:50.0001},{p105A69:250.0001},{p105A71:100.0001},{p105A72:200.0001},{p105A73:500.0001},{p105A74:100.0001},{p105A75:1000.0001},{p105A76:200.0001},{p105A77:100.0001},{p105A78:800.0001},{p105Canthaxanthin:100.0001},{p105Riboflavins:100.0001},{p105Cd:1.5001},{p105Hg:1.0001},{p105Me:0.2501},{p105Mel:2.5001},{p105As:1.1001},{p105Cu:7.0001},{p105Pb:2.5001},{p105J:9.99},{p105J:101},{p105Batch:0},{p105Mixed:true},{p105J:5,p105Lime:true},{p105Alt:true,p105Draw:10},{p105Alt:true,p105J:5,p105Draw:6},{p105Alt:true,p105J:4.99,p105Draw:4.99},{p105Lime:true,p105Alt:true,p105J:2.49,p105Draw:2.49},{p105Name:false},{p105Matrix:false},{p105Fill:269.99},{p105AP0:501},{p105AP1:51},{p105YM4:10},{p105Hyg:false},{p105Path:false},{p105Lis:false},{p105Lis:false,p105Skip:true,p105PH:4.4},{added:0}])assert(hold105(x),JSON.stringify(x))

for(const q of [{p105PH:3.51,p105Ben:1000},{p105SO:70,p105SOadd:true,p105SOtype:true,p105Sul:true},{p105SO:9.99},{p105LE:true,p105Proof:true},{p105Low:true,p105Proof:true,sugar:2.5,added:2.5},{p105Free:true,p105Proof:true,sugar:.5,added:.1},{p105Lime:true,p105J:5,p105Overlap:true},{p105J:2.5,p105Lime:true,p105Alt:true,p105Draw:2.5},{p105J:5,p105Alt:true,p105Draw:5},{p105Lis:false,p105Skip:true,p105PH:4.399},{p105Rigid:false,p105Flex:true,p105Cap:null}])assert(!hold105(q),JSON.stringify(check105(q).issues))

console.log('105 Carbonated Fruit Drinks â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[105-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 105 Â·'))
 assert(g.tableRows().length===rows[105-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,41)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p105\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [105,105-1,105]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==105,e.name)
 }
 form.elements=[]
 console.log('105 product fields verified',names.length)
}



const check106=o=>calc('Carbonated Water',{...sample,p106Panel:true,p106Label:true,p106Lab:true,p106Use:true,p106Id:true,unit:"ml",density:1.02,serving:250,pack:250,protein:0,fat:0,sat:0,trans:0,animal:false,chol:0,sugar:5,carb:5,added:4,polyols:0,erythritol:0,organic:0,ethanol:0,fibre:0,mufa:0,pufa:0,omega3:0,omega6:0,kcal:20,p106Basis:true,p106Can:true,p106Tin:150,p106Mace:true,p106Saf:10,p106Apple:true,p106Pat:50,p106Stone:true,p106HC:5,p106Combo:true,p106Af:20,p106B1:10,p106PH:3.5,p106Ben:600,p106SO:0,p106Sweet:true,p106ND:true,p106Met:200,p106Carrier:true,p106A25:1000.0,p106A26:300,p106A27:100.0,p106A29:600.0,p106A31:200.0,p106A32:100.0,p106A33:100.0,p106A34:300.0,p106A35:200.0,p106A36:5000.0,p106A37:50000.0,p106A38:200.0,p106A39:2000.0,p106A40:500.0,p106A41:5000.0,p106A42:200.0,p106A43:100.0,p106A44:100.0,p106A45:300.0,p106A46:500.0,p106A47:100.0,p106A48:100.0,p106A49:200.0,p106A50:33.0,p106A51:1000.0,p106A52:500.0,p106A53:20.0,p106A54:1000.0,p106A55:50.0,p106A56:1000.0,p106A57:500.0,p106A58:50.0,p106A59:500.0,p106A61:20.0,p106A62:500.0,p106A63:200.0,p106A64:300.0,p106A65:100.0,p106A66:100.0,p106A67:100.0,p106A68:50.0,p106A69:250.0,p106A71:100.0,p106A72:200.0,p106A73:500.0,p106A74:100.0,p106A75:1000.0,p106A76:200.0,p106A77:100.0,p106A78:800.0,p106A79:5.0,p106A80:50.0,p106A81:50.0,p106A82:300.0,p106Cd:1.5,p106Hg:1,p106Me:0.25,p106Mel:2.5,p106AP:50,p106Col:0,p106YM:2,p106Pb:10,p106Cu:1.5,p106As:0.25,p106Ch:0.001,p106Mal:0.01,p106Flav:true,p106Caf:145,p106Route:true,p106Added:true,p106Box:true,p106Sac:100,p106Ester:true,p106Drop:96,p106Ac:9,p106Hyd:45,p106EAs:3,p106EPb:10,p106Heavy:40,p106PbReview:true,p106Pack:true,p106Plastic:true,p106Mig:60,p106Specific:true,...o}), hold106=o=>check106(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold106({}),JSON.stringify(check106({}).issues))
for(let x of [{p106Id:false},{p106Panel:false},{p106Lab:false},{p106Label:false},{p106Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{unit:"g"},{density:null},{p106Tin:151},{p106Saf:11},{p106Pat:51},{p106HC:5.1},{p106Af:21},{p106B1:11},{p106Ben:601},{p106PH:3.51,p106Ben:1001},{p106SO:10},{p106SOadd:true,p106SO:5},{p106SO:71,p106Sul:true},{p106Sweet:false},{p106ND:false},{p106Met:201},{p106Carrier:false},{p106Other:true},{p106Low:true,p106Proof:true},{p106No:true,p106Proof:true},{p106LE:true},{p106Free:true,p106Proof:true},{p106A25:1000.0001},{p106A26:300.0001},{p106A27:100.0001},{p106A29:600.0001},{p106A31:200.0001},{p106A32:100.0001},{p106A33:100.0001},{p106A34:300.0001},{p106A35:200.0001},{p106A36:5000.0001},{p106A37:50000.0001},{p106A38:200.0001},{p106A39:2000.0001},{p106A40:500.0001},{p106A41:5000.0001},{p106A42:200.0001},{p106A43:100.0001},{p106A44:100.0001},{p106A45:300.0001},{p106A46:500.0001},{p106A47:100.0001},{p106A48:100.0001},{p106A49:200.0001},{p106A50:33.0001},{p106A51:1000.0001},{p106A52:500.0001},{p106A53:20.0001},{p106A54:1000.0001},{p106A55:50.0001},{p106A56:1000.0001},{p106A57:500.0001},{p106A58:50.0001},{p106A59:500.0001},{p106A61:20.0001},{p106A62:500.0001},{p106A63:200.0001},{p106A64:300.0001},{p106A65:100.0001},{p106A66:100.0001},{p106A67:100.0001},{p106A68:50.0001},{p106A69:250.0001},{p106A71:100.0001},{p106A72:200.0001},{p106A73:500.0001},{p106A74:100.0001},{p106A75:1000.0001},{p106A76:200.0001},{p106A77:100.0001},{p106A78:800.0001},{p106A79:5.0001},{p106A80:50.0001},{p106A81:50.0001},{p106A82:300.0001},{p106Cd:1.5001},{p106Hg:1.0001},{p106Me:0.2501},{p106Mel:2.5001},{p106AP:50.0001},{p106Col:0.0001},{p106YM:2.0001},{p106Pb:10.0001},{p106Cu:1.5001},{p106As:0.2501},{p106Ch:0.0011},{p106Mal:0.0101},{p106Caf:145.01},{p106Route:false},{p106Box:false},{p106Sac:101},{p106Ester:false},{p106Drop:87.99},{p106Drop:96.01},{p106Hyd:14.9},{p106Hyd:46},{p106Ac:2.9},{p106Ac:10},{p106EAs:3.01},{p106EPb:11},{p106Heavy:41},{p106Ret:true},{p106PbReview:false},{p106Pack:false},{p106Mig:61},{p106Area:true,p106Mig:10.01},{p106Specific:false},{p106Colour:true},{p106Omit:true}])assert(hold106(x),JSON.stringify(x))

for(const row of rows.slice(104,106))assert.equal(c.PMSVTestingPlan.entries(row[13]).length,row[9])
const plain106={p106A25:0,p106A26:0,p106A27:0,p106A29:0,p106A31:0,p106A32:0,p106A33:0,p106A34:0,p106A35:0,p106A36:0,p106A37:0,p106A38:0,p106A39:0,p106A40:0,p106A41:0,p106A42:0,p106A43:0,p106A44:0,p106A45:0,p106A46:0,p106A47:0,p106A48:0,p106A49:0,p106A50:0,p106A51:0,p106A52:0,p106A53:0,p106A54:0,p106A55:0,p106A56:0,p106A57:0,p106A58:0,p106A59:0,p106A61:0,p106A62:0,p106A63:0,p106A64:0,p106A65:0,p106A66:0,p106A67:0,p106A68:0,p106A69:0,p106A71:0,p106A72:0,p106A73:0,p106A74:0,p106A75:0,p106A76:0,p106A77:0,p106A78:0,p106A79:0,p106A80:0,p106A81:0,p106A82:0,p106Ben:0,p106Sac:0,p106Caf:0,p106Added:false,p106Apple:false,p106Mace:false,p106Stone:false,p106Combo:false,p106Plain:true,p106Flav:false,p106Omit:true,p106Panel:false,added:null,sugar:null,kcal:null,carb:null}
for(const q of [{p106PH:3.51,p106Ben:1000},{p106SO:70,p106SOadd:true,p106SOtype:true,p106Sul:true},{p106SO:9.99},{p106LE:true,p106Proof:true},{p106Low:true,p106Proof:true,sugar:2.5,added:2.5},{p106Free:true,p106Proof:true,sugar:.5,added:.1},plain106,{...plain106,p106A29:null,p106Ben:null},{p106Drop:88,p106Hyd:15,p106Ac:3},{p106Area:true,p106Mig:10},{p106Ret:true,p106Body:true},{p106No:true,added:0,p106Proof:true}])assert(!hold106(q),JSON.stringify(check106(q).issues))
assert(check106(plain106).panel.startsWith('Exemption'))
for(const q of [{claim:true},{voluntary:true},{p106A29:1},{p106Caf:1},{p106Apple:true},{sugar:1}])assert(hold106({...plain106,...q}))

console.log('106 Carbonated Water â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[106-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 106 Â·'))
 assert(g.tableRows().length===rows[106-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,44)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p106\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [106,106-1,106]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==106,e.name)
 }
 form.elements=[]
 console.log('106 product fields verified',names.length)
}



const check107=o=>calc('Carbonated Grape Wine',{...sample,p107W1:50.0,p107W2:1.2,p107W3:4.0,p107W4:10.0,p107W5:400.0,p107W6:4.0,p107W7:1.0,p107W8:0.25,p107W9:0.01,p107W10:5.0,p107W11:5.0,p107W12:0.2,p107W13:20.0,p107DM:200,p107Ly:500,p107Sor:200,p107SO:350,p107Asc:300,p107Cit:1000,p107Gum:300,p107Meta:100,p107PV:800,p107PVL:800,p107Copper:10,p107Silver:10,p107Ammon:300,p107Char:100,p107Mel:2.5,p107Me:0.25,p107Hg:1,p107Sn:250,p107Agar:100,p107HC:5,p107Hyp:1,p107Sugar:20,unit:"ml",density:1,p107ABV:10,p107Dec:10.5,p107Size:200,p107Warn:1.5,p107Id:true,p107Lab:true,p107Use:true,p107Label:true,p107Micro:true,p107Pasteur:true,p107Basis:true,p107Water:70,p107Stage:true,p107Delta:54,p107ND:true,p107Sul:true,p107WineSul:true,p107Mace:true,p107Saf:10,...o}), hold107=o=>check107(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold107({}),JSON.stringify(check107({}).issues))
for(let x of [{p107W1:50.0001},{p107W2:1.2001},{p107W3:4.0001},{p107W4:10.0001},{p107W5:400.0001},{p107W6:4.0001},{p107W7:1.0001},{p107W8:0.2501},{p107W9:0.0101},{p107W10:5.0001},{p107W11:5.0001},{p107W12:0.2001},{p107W13:20.0001},{p107DM:200.0001},{p107Ly:500.0001},{p107Sor:200.0001},{p107SO:350.0001},{p107Asc:300.0001},{p107Cit:1000.0001},{p107Gum:300.0001},{p107Meta:100.0001},{p107PV:800.0001},{p107PVL:800.0001},{p107Copper:10.0001},{p107Silver:10.0001},{p107Ammon:300.0001},{p107Char:100.0001},{p107Mel:2.5001},{p107Me:0.2501},{p107Hg:1.0001},{p107Sn:250.0001},{p107Agar:100.0001},{p107HC:5.0001},{p107Hyp:1.0001},{p107Sugar:20.0001},{p107ABV:6.99,p107Dec:7},{p107ABV:15.51,p107Dec:15.5},{p107Dec:9.49},{p107Dec:10.51},{p107Size:201},{p107Warn:1.49},{p107Size:201,p107Warn:2.99},{p107Water:70.1},{p107Must:true,p107Brix:13.49},{p107Stage:false},{p107Delta:54.01},{p107ND:false},{p107Can:true},{p107Saf:11},{p107Sul:false},{p107WineSul:false},{p107Animal:true},{p107Ban:true},{p107Bulk:true},{p107Id:false},{p107Lab:false},{p107Use:false},{p107Label:false},{p107Micro:false},{p107Pasteur:false},{p107Var:true,p107VP:74.99},{p107Place:true,p107RP:74.99},{p107Vintage:true,p107WV:84.99,p107YP:85},{p107Mature:true,p107Years:.99},{p107Drink:true,p107Count:1.5},{density:.99,p107PVL:792},{p107PVL:799},{claim:true},{other:true},{showEnergy:true}])assert(hold107(x),JSON.stringify(x))

const en107={showEnergy:true,p107Energy:true,ethanol:7.89,kcal:303.23}
for(const q of [{p107ABV:7,p107Dec:7},{p107ABV:15.5,p107Dec:15},{p107Dec:9.5},{p107Size:201,p107Warn:3},{p107Must:true,p107Brix:13.5},{p107Animal:true,p107Mark:true},{p107SO:10,p107WineSul:false},{p107SO:9.99,p107WineSul:false,p107Sul:false},{p107Can:true,p107Sn:150},{p107Pasteur:false,p107Pres:true},{p107Var:true,p107VP:75,p107Place:true,p107RP:75,p107Vintage:true,p107WV:85,p107YP:85,p107Drink:true,p107Count:1.6},en107])assert(!hold107(q),JSON.stringify([q,check107(q).issues]))
assert(hold107({...en107,kcal:303.25}))
assert(hold107({p107SO:10,p107WineSul:false,p107Sul:false}))
assert(hold107({p107SO:10.01,p107WineSul:false}))
assert(!c.PMSVProductReviews.get(rows[106][13]).markup().includes('data-ar-value'))

console.log('107 Carbonated Grape Wine â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[107-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 107 Â·'))
 assert(g.tableRows().length===rows[107-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,49)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p107\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [107,107-1,107]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==107,e.name)
 }
 form.elements=[]
 console.log('107 product fields verified',names.length)
}



const check108=o=>calc('Carbonated Fruit Wine',{...sample,p108W1:50.0,p108W2:1.2,p108W3:4.0,p108W4:10.0,p108W5:400.0,p108W6:4.0,p108W7:1.0,p108W8:0.25,p108W9:0.01,p108W10:5.0,p108W11:5.0,p108W12:0.2,p108W13:20.0,p108DM:250,p108Car:200,p108C3:1000,p108C4:1000,p108Beta:600,p108Dat:5000,p108Skin:300,p108Hyd:200,p108Rib:300,p108Sor:500,p108SO:200,p108Mel:2.5,p108Me:0.25,p108Hg:1,p108Sn:250,p108Agar:100,p108HC:5,p108Hyp:1,p108Sugar:20,unit:"ml",density:1,p108ABV:10,p108Dec:10.5,p108Size:200,p108Warn:1.5,p108Id:true,p108Lab:true,p108Use:true,p108Label:true,p108Micro:true,p108Pasteur:true,p108Basis:true,p108Water:70,p108W3:2,p108W6:3,p108Route:true,p108Ben:0,p108ND:true,p108Sul:true,p108WineSul:true,p108Mace:true,p108Saf:10,...o}), hold108=o=>check108(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold108({}),JSON.stringify(check108({}).issues))
for(let x of [{p108W1:50.0001},{p108W2:1.2001},{p108W3:4.0001},{p108W4:10.0001},{p108W5:400.0001},{p108W6:4.0001},{p108W7:1.0001},{p108W8:0.2501},{p108W9:0.0101},{p108W10:5.0001},{p108W11:5.0001},{p108W12:0.2001},{p108W13:20.0001},{p108DM:250.0001},{p108Car:200.0001},{p108C3:1000.0001},{p108C4:1000.0001},{p108Beta:600.0001},{p108Dat:5000.0001},{p108Skin:300.0001},{p108Hyd:200.0001},{p108Rib:300.0001},{p108Sor:500.0001},{p108SO:200.0001},{p108Mel:2.5001},{p108Me:0.2501},{p108Hg:1.0001},{p108Sn:250.0001},{p108Agar:100.0001},{p108HC:5.0001},{p108Hyp:1.0001},{p108Sugar:20.0001},{p108ABV:6.99,p108Dec:7},{p108ABV:15.51,p108Dec:15.5},{p108Dec:9.49},{p108Dec:10.51},{p108Size:201},{p108Warn:1.49},{p108Size:201,p108Warn:2.99},{p108Water:70.1},{p108Ben:.1},{p108Route:false},{p108W3:2.001},{p108W6:3.001},{p108ND:false},{p108Can:true},{p108Saf:11},{p108Sul:false},{p108WineSul:false},{p108Animal:true},{p108Ban:true},{p108Bulk:true},{p108Id:false},{p108Lab:false},{p108Use:false},{p108Label:false},{p108Micro:false},{p108Pasteur:false},{p108Place:true},{p108Vintage:true,p108WV:84.99},{p108Mature:true,p108Years:.99},{p108Drink:true,p108Count:1.5},{density:.99},{claim:true},{other:true},{showEnergy:true}])assert(hold108(x),JSON.stringify(x))

const en108={showEnergy:true,p108Energy:true,ethanol:7.89,kcal:303.23}
for(const q of [{p108ABV:7,p108Dec:7},{p108ABV:15.5,p108Dec:15},{p108Dec:9.5},{p108Size:201,p108Warn:3},{p108W6:.21},{p108Animal:true,p108Mark:true},{p108SO:10,p108WineSul:false},{p108SO:9.99,p108WineSul:false,p108Sul:false},{p108Can:true,p108Sn:150},{p108Pasteur:false,p108Pres:true},{p108Vintage:true,p108WV:85,p108YP:85,p108Drink:true,p108Count:1.6},en108])assert(!hold108(q),JSON.stringify([q,check108(q).issues]))
assert(hold108({...en108,kcal:303.25}))
assert(hold108({p108SO:10,p108WineSul:false,p108Sul:false}))
assert(hold108({p108SO:10.01,p108WineSul:false}))
assert(!c.PMSVProductReviews.get(rows[107][13]).markup().includes('data-ar-value'))

console.log('108 Carbonated Fruit Wine â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[108-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 108 Â·'))
 assert(g.tableRows().length===rows[108-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,48)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p108\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [108,108-1,108]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==108,e.name)
 }
 form.elements=[]
 console.log('108 product fields verified',names.length)
}



const check109=o=>calc('Cardamom',{...sample,p109Panel:true,p109Label:true,p109Lab:true,p109Use:true,p109Id:true,p109B0U0:1000000,p109B0U1:1000000,p109B0U2:1000000,p109B0U3:10000000,p109B0U4:10000000,p109B1U0:10000,p109B1U1:10000,p109B1U2:10000,p109B1U3:100000,p109B1U4:100000,p109B2U0:100,p109B2U1:100,p109B2U2:100,p109B2U3:1000,p109B2U4:1000,p109B3U0:100,p109B3U1:100,p109B3U2:100,p109B3U3:1000,p109B3U4:1000,p109B4U0:100,p109B4U1:100,p109B4U2:100,p109B4U3:1000,p109B4U4:1000,p109B5U0:1000,p109B5U1:1000,p109B5U2:1000,p109B5U3:10000,p109B5U4:10000,p109Sal:true,p109Stage:true,p109Af:30,p109B1:15,p109Cu:30,p109As:5,p109Sn:250,p109Cd:1.5,p109Hg:1,p109Me:0.25,p109Mel:2.5,p109A86:500.0,p109A87:2000.0,p109A88:200.0,p109A89:200.0,p109A90:70.0,p109A91:32.0,p109A92:200.0,p109A93:1000.0,p109A94:200.0,p109A95:2000.0,p109A96:150.0,p109P51:0.5,p109P52:0.2,p109P53:0.5,p109P54:0.01,p109A86:0,p109A87:0,p109A88:0,p109A89:0,p109A90:0,p109A91:0,p109A92:0,p109A93:0,p109A94:0,p109A95:0,p109A96:0,p109Residue:true,p109Salable:true,p109F0:false,p109F0:true,p109Q0:13,p109Q1:9.5,p109Q3:3.5,p109Q4:1,p109Q5:3,p109Q6:3,p109Q7:1,p109Unit:true,p109Packed:true,p109Pb:8.7,...o}), hold109=o=>check109(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold109({}),JSON.stringify(check109({}).issues))
for(let x of [{p109B0U0:1000001},{p109B0U4:10000001},{p109B0U2:null},{p109B1U0:10001},{p109B1U4:100001},{p109B1U2:null},{p109B2U0:101},{p109B2U4:1001},{p109B2U2:null},{p109B3U0:101},{p109B3U4:1001},{p109B3U2:null},{p109B4U0:101},{p109B4U4:1001},{p109B4U2:null},{p109B5U0:1001},{p109B5U4:10001},{p109B5U2:null},{p109Sal:false},{p109Stage:false},{p109Colour:true},{p109Added:true},{p109Residue:false},{p109Salable:false},{claim:true},{p109High:true},{voluntary:true,kcal:254},{voluntary:true,sodium:null},{p109B1:5,p109Af:4},{p109Lab:false},{p109Label:false},{p109Use:false},{p109Id:false},{p109Af:30.0001},{p109B1:15.0001},{p109Cu:30.0001},{p109As:5.0001},{p109Sn:250.0001},{p109Cd:1.5001},{p109Hg:1.0001},{p109Me:0.2501},{p109Mel:2.5001},{p109A86:500.0001},{p109A87:2000.0001},{p109A88:200.0001},{p109A89:200.0001},{p109A90:70.0001},{p109A91:32.0001},{p109A92:200.0001},{p109A93:1000.0001},{p109A94:200.0001},{p109A95:2000.0001},{p109A96:150.0001},{p109P51:0.5001},{p109P52:0.2001},{p109P53:0.5001},{p109P54:0.0101},{p109F1:true},{p109F0:false},{p109F0:false,p109F2:true,p109Q0:11,p109Q1:8,p109Q2:3,p109Packed:false},{p109Pb:8.701},{p109Unit:false},{p109Bleach:true},{p109A96:10,p109Bleach:true,p109Confirm:true}])assert(hold109(x),JSON.stringify(x))
{const v={p109F0:false,p109F0:true,p109Q0:13,p109Q1:9.5,p109Q3:3.5,p109Q4:1,p109Q5:3,p109Q6:3,p109Q7:1,};assert(!hold109(v),JSON.stringify(check109(v).issues));assert(hold109({...v,p109Q0:13.001}));assert(hold109({...v,p109Q1:9.501}));assert(hold109({...v,p109Q3:3.499}));assert(hold109({...v,p109Q4:1.001}));assert(hold109({...v,p109Q5:3.001}));assert(hold109({...v,p109Q6:3.001}));assert(hold109({...v,p109Q7:1.001}));}
{const v={p109F0:false,p109F1:true,p109Q0:13,p109Q1:9.5,p109Q3:3.5,p109Q4:2,p109Q7:1,p109Q8:3,};assert(!hold109(v),JSON.stringify(check109(v).issues));assert(hold109({...v,p109Q0:13.001}));assert(hold109({...v,p109Q1:9.501}));assert(hold109({...v,p109Q3:3.499}));assert(hold109({...v,p109Q4:2.001}));assert(hold109({...v,p109Q7:1.001}));assert(hold109({...v,p109Q8:3.001}));}
{const v={p109F0:false,p109F2:true,p109Q0:11,p109Q1:8,p109Q2:3,p109Q3:3,};assert(!hold109(v),JSON.stringify(check109(v).issues));assert(hold109({...v,p109Q0:11.001}));assert(hold109({...v,p109Q1:8.001}));assert(hold109({...v,p109Q2:3.001}));assert(hold109({...v,p109Q3:2.999}));}
{const v={p109F0:false,p109F3:true,p109Q0:12,p109Q1:8,p109Q2:2,p109Q3:1,p109Q4:1,p109Q5:2,p109Q6:2,p109Q7:1,};assert(!hold109(v),JSON.stringify(check109(v).issues));assert(hold109({...v,p109Q0:12.001}));assert(hold109({...v,p109Q1:8.001}));assert(hold109({...v,p109Q2:2.001}));assert(hold109({...v,p109Q3:0.999}));assert(hold109({...v,p109Q4:1.001}));assert(hold109({...v,p109Q5:2.001}));assert(hold109({...v,p109Q6:2.001}));assert(hold109({...v,p109Q7:1.001}));}
{const v={p109F0:false,p109F4:true,p109Q0:12,p109Q1:8,p109Q2:2,p109Q3:1,p109Q4:2,p109Q7:1,p109Q8:3,};assert(!hold109(v),JSON.stringify(check109(v).issues));assert(hold109({...v,p109Q0:12.001}));assert(hold109({...v,p109Q1:8.001}));assert(hold109({...v,p109Q2:2.001}));assert(hold109({...v,p109Q3:0.999}));assert(hold109({...v,p109Q4:2.001}));assert(hold109({...v,p109Q7:1.001}));assert(hold109({...v,p109Q8:3.001}));}
{const v={p109F0:false,p109F5:true,p109Q0:11,p109Q1:8,p109Q2:2,p109Q3:1,};assert(!hold109(v),JSON.stringify(check109(v).issues));assert(hold109({...v,p109Q0:11.001}));assert(hold109({...v,p109Q1:8.001}));assert(hold109({...v,p109Q2:2.001}));assert(hold109({...v,p109Q3:0.999}));}

assert.equal(check109({}).energy,null);assert.equal(check109({voluntary:true}).energy,255)
assert(!hold109({p109High:true,p109Review:true,fibre:6,kcal:259}))
assert(!hold109({p109Bleach:true,p109Confirm:true,p109Sul:true,p109A96:150}))
assert(hold109({p109Bleach:true,p109Confirm:true,p109Sul:true,p109A96:150.01}))

console.log('109 Cardamom â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[109-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 109 Â·'))
 assert(g.tableRows().length===rows[109-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,57)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p109\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [109,109-1,109]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==109,e.name)
 }
 form.elements=[]
 console.log('109 product fields verified',names.length)
}



const check110=o=>calc('Cashew Kernels',{...sample,p110Panel:true,p110Label:true,p110Lab:true,p110Use:true,p110Id:true,p110Cu:30,p110As:1.1,p110Sn:250,p110Cd:1.5,p110Hg:1,p110Me:0.25,p110Mel:2.5,p110Pb:2.5,p110Af:15,p110B1:10,p110Q0:5.0,p110Q1:0.1,p110Q10:10.0,p110A0:80,p110A1:800,p110A2:265,p110A3:10000,p110A4:800,p110A5:200,p110A6:5000,p110A7:5000,p110A8:20000,p110A9:20000,p110A10:500,p110SO:1000,p110B0U0:40000,p110B0U1:40000,p110B0U2:40000,p110B0U3:40000,p110B0U4:100000,p110B1U0:100,p110B1U1:100,p110B1U2:100,p110B1U3:100,p110B1U4:10000,p110B2U0:100,p110B2U1:100,p110B2U2:100,p110B2U3:100,p110B2U4:1000,p110B3U0:10,p110B3U1:10,p110B3U2:10,p110B3U3:10,p110B3U4:100,p110Dry:true,p110S0:true,p110S1:true,p110S2:true,p110S3:true,p110Whole:true,p110FFA:1.25,p110Total:5,p110D3:2,p110D4:2,p110D5:.5,p110D6:.4,p110D7:0,p110D8:.05,p110D9:.05,p110Inspect:true,p110Stage:true,p110Residue:true,p110Group:true,p110R0:.1,p110R1:.1,p110R2:.1,p110R3:8,p110Nut:true,added:0,animal:false,p110SO:0,p110A0:0,p110A1:0,p110A2:0,p110A3:0,p110A4:0,p110A5:0,p110A6:0,p110A7:0,p110A8:0,p110A9:0,p110A10:0,...o}), hold110=o=>check110(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold110({}),JSON.stringify(check110({}).issues))
for(let x of [{p110Id:false},{p110Panel:false},{p110Lab:false},{p110Label:false},{p110Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p110Cu:30.0001},{p110As:1.1001},{p110Sn:250.0001},{p110Cd:1.5001},{p110Hg:1.0001},{p110Me:0.2501},{p110Mel:2.5001},{p110Pb:2.5001},{p110Af:15.0001},{p110B1:10.0001},{p110Q0:5.0001},{p110Q1:0.10010000000000001},{p110Q10:10.0001},{p110A0:80.0001},{p110A1:800.0001},{p110A2:265.0001},{p110A3:10000.0001},{p110A4:800.0001},{p110A5:200.0001},{p110A6:5000.0001},{p110A7:5000.0001},{p110A8:20000.0001},{p110A9:20000.0001},{p110A10:500.0001},{p110SO:1000.0001},{p110B0U0:40001},{p110B0U4:100001},{p110B0U2:null},{p110B1U0:101},{p110B1U4:10001},{p110B1U2:null},{p110B2U0:101},{p110B2U4:1001},{p110B2U2:null},{p110B3U0:11},{p110B3U4:101},{p110B3U2:null},{p110SO:10},{p110LS:true,p110Proof:true,sodium:121},{p110PS:true},{p110PH:true,p110Proof:true,p110RDA:1000},{p110FFA:1.251},{p110Whole:false,p110Cut:true,p110FFA:2.001},{p110Cut:true},{p110Total:5.001},{p110D3:2.001},{p110D8:.051},{p110D7:.5,p110Overlap:true},{p110D4:1.5},{p110D6:1},{p110Inspect:false},{p110Nut:false},{p110Dry:false},{p110Heat:true},{p110R3:8.01},{p110R0:.099},{p110R2:.101},{p110Residue:false},{p110S1:false},{p110B1:9,p110Af:8},{added:1},{animal:true},{p110Omit:true},{p110Omit:true,p110Basis:true,p110LS:true,p110Proof:true},{p110Tart:true}])assert(hold110(x),JSON.stringify(x))

const hot110={p110Dry:false,p110Heat:true,p110ND:true,p110B0U0:100,p110B0U1:100,p110B0U2:100,p110B0U3:100,p110B0U4:1000,p110B1U0:50,p110B1U1:50,p110B1U2:50,p110B1U3:50,p110B1U4:100}
for(const v of [hot110,{p110Whole:false,p110Cut:true,p110FFA:2},{p110Nut:false,p110Self:true},{p110LS:true,p110Proof:true,sodium:120},{p110PH:true,p110Proof:true,p110RDA:50},{p110D6:2,p110Overlap:true},{p110Omit:true,p110Basis:true,p110Panel:false}])assert(!hold110(v),JSON.stringify(check110(v).issues))
for(const v of [{p110ND:false},{p110B0U0:101},{p110B1U4:101},{p110S2:false}])assert(hold110({...hot110,...v}))
assert(check110({p110SO:10}).issues.some(s=>s.includes('sulphite declaration')))
assert.equal(check110({}).rda.added,0)
assert.equal(check110({p110Omit:true,p110Basis:true}).energy,null)

console.log('110 Cashew Kernels â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[110-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 110 Â·'))
 assert(g.tableRows().length===rows[110-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,41)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p110\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [110,110-1,110]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==110,e.name)
 }
 form.elements=[]
 console.log('110 product fields verified',names.length)
}



const check111=o=>calc('Gari',{...sample,p111Panel:true,p111Label:true,p111Lab:true,p111Use:true,p111Id:true,p111E1:10,p111E2:0,p111E3:10,p111E4:100,p111E5:11,p111Hyg:true,p111Sal:true,p111Lis:true,p111Cu:30,p111As:1.1,p111Sn:250,p111Cd:1.5,p111Hg:1,p111Me:0.25,p111Mel:2.5,p111Pb:2.5,p111HCN:10,p111Af:15,p111B1:10,p111RootPb:0.1,p111RootCd:0.1,p111Q0:12.0,p111Q1:1.0,p111Q2:0.25,p111Q3:0.1,p111Q5:2.0,p111Q6:2.75,p111Q7:0.5,p111SO:200,p111A1:75,p111A2:2500,p111A3:300,p111A4:45,p111A5:2500,p111A6:300,p111A7:100,p111A8:3000,p111A9:2500,p111A10:5000,p111A11:500,p111A12:90,p111Add:true,p111ProofAdd:true,p111Sul:true,p111Safe:true,p111Map:true,p111Extra:true,p111Large:100,p111Small:40,p111Ac:.6,animal:false,added:0,...o}), hold111=o=>check111(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold111({}),JSON.stringify(check111({}).issues))
for(let x of [{p111Id:false},{p111Panel:false},{p111Lab:false},{p111Label:false},{p111Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p111E1:11},{p111E4:101},{p111E1:null},{p111Sal:false},{p111Lis:false},{p111Hyg:false},{p111Cu:30.0001},{p111As:1.1001},{p111Sn:250.0001},{p111Cd:1.5001},{p111Hg:1.0001},{p111Me:0.2501},{p111Mel:2.5001},{p111Pb:2.5001},{p111HCN:10.0001},{p111Af:15.0001},{p111B1:10.0001},{p111RootPb:0.10010000000000001},{p111RootCd:0.10010000000000001},{p111Q0:12.0001},{p111Q1:1.0001},{p111Q2:0.2501},{p111Q3:0.10010000000000001},{p111Q5:2.0001},{p111Q6:2.7501},{p111Q7:0.5001},{p111SO:200.0001},{p111A1:75.0001},{p111A2:2500.0001},{p111A3:300.0001},{p111A4:45.0001},{p111A5:2500.0001},{p111A6:300.0001},{p111A7:100.0001},{p111A8:3000.0001},{p111A9:2500.0001},{p111A10:5000.0001},{p111A11:500.0001},{p111A12:90.0001},{p111LS:true,p111Proof:true,sodium:121},{p111PS:true},{p111PH:true,p111Proof:true,p111RDA:1000},{p111SO:10,p111Sul:false},{p111ProofAdd:false},{p111Blocked:true},{p111Safe:false},{p111Map:false},{p111Ac:.599},{p111Ac:1.001},{p111Fine:true},{p111Q1:.34},{p111Q6:.43},{p111B1:8,p111Af:7},{p111Small:39.99},{p111Large:99.99},{p111Small:101},{added:1}])assert(hold111(x),JSON.stringify(x))

for(const g of ['Fine','Medium','Coarse']){
 const t={p111Extra:false,['p111'+g]:true,p111Ac:1}
 assert(!hold111(t));assert(hold111({...t,p111Small:40.01}));assert(hold111({...t,p111Large:99}))
}
assert(!hold111({p111Q1:.35,p111Q6:.44,p111LS:true,p111Proof:true,sodium:120}))
assert(!hold111({p111SO:9.99,p111Sul:false}))

console.log('111 Gari â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[111-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 111 Â·'))
 assert(g.tableRows().length===rows[111-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,44)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p111\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [111,111-1,111]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==111,e.name)
 }
 form.elements=[]
 console.log('111 product fields verified',names.length)
}



const check112=o=>calc('Cassia',{...sample,p112Panel:true,p112Label:true,p112Lab:true,p112Use:true,p112Id:true,p112B0U0:1000000,p112B0U1:1000000,p112B0U2:1000000,p112B0U3:10000000,p112B0U4:10000000,p112B1U0:10000,p112B1U1:10000,p112B1U2:10000,p112B1U3:100000,p112B1U4:100000,p112B2U0:100,p112B2U1:100,p112B2U2:100,p112B2U3:1000,p112B2U4:1000,p112B3U0:100,p112B3U1:100,p112B3U2:100,p112B3U3:1000,p112B3U4:1000,p112B4U0:100,p112B4U1:100,p112B4U2:100,p112B4U3:1000,p112B4U4:1000,p112B5U0:1000,p112B5U1:1000,p112B5U2:1000,p112B5U3:10000,p112B5U4:10000,p112Sal:true,p112Stage:true,p112Af:30,p112B1:15,p112Cu:30,p112As:5,p112Sn:250,p112Cd:1.5,p112Hg:1,p112Me:0.25,p112Mel:2.5,p112Moist:12,p112Total:5,p112A52:500.0,p112A53:2000.0,p112A54:200.0,p112A55:200.0,p112A56:70.0,p112A57:32.0,p112A58:200.0,p112A59:1000.0,p112A60:200.0,p112A61:2000.0,p112A62:150.0,p112A52:0,p112A53:0,p112A54:0,p112A55:0,p112A56:0,p112A57:0,p112A58:0,p112A59:0,p112A60:0,p112A61:0,p112A62:0,p112Residue:true,p112Salable:true,p112Whole:true,p112Oil:2,p112Ext:1,p112Ash:1,p112Pb:8.8,p112Auth:true,p112Basis:true,p112Fallback:true,p112Pest:.1,animal:false,added:0,...o}), hold112=o=>check112(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold112({}),JSON.stringify(check112({}).issues))
for(let x of [{p112B0U0:1000001},{p112B0U4:10000001},{p112B0U2:null},{p112B1U0:10001},{p112B1U4:100001},{p112B1U2:null},{p112B2U0:101},{p112B2U4:1001},{p112B2U2:null},{p112B3U0:101},{p112B3U4:1001},{p112B3U2:null},{p112B4U0:101},{p112B4U4:1001},{p112B4U2:null},{p112B5U0:1001},{p112B5U4:10001},{p112B5U2:null},{p112Sal:false},{p112Stage:false},{p112Af:30.0001},{p112B1:15.0001},{p112Cu:30.0001},{p112As:5.0001},{p112Sn:250.0001},{p112Cd:1.5001},{p112Hg:1.0001},{p112Me:0.2501},{p112Mel:2.5001},{p112Moist:12.0001},{p112Total:5.0001},{p112A52:500.0001},{p112A53:2000.0001},{p112A54:200.0001},{p112A55:200.0001},{p112A56:70.0001},{p112A57:32.0001},{p112A58:200.0001},{p112A59:1000.0001},{p112A60:200.0001},{p112A61:2000.0001},{p112A62:150.0001},{p112Colour:true},{p112Added:true},{p112Residue:false},{p112Salable:false},{claim:true},{p112High:true},{voluntary:true,kcal:254},{voluntary:true,sodium:null},{p112B1:5,p112Af:4},{p112Lab:false},{p112Label:false},{p112Use:false},{p112Id:false},{p112Oil:1.999},{p112Powder:true},{p112Whole:false},{p112Ash:1.001},{p112Ext:1.001},{p112Pest:.101},{p112Auth:false},{p112Pb:8.801},{p112Total:.99},{p112A52:1},{p112Basis:false}])assert(hold112(x),JSON.stringify(x))

const powder112={p112Whole:false,p112Powder:true,p112Packed:true,p112Oil:1.5,p112PowAsh:1,p112Ext:null,p112Ash:null}
assert(!hold112(powder112))
for(const z of [{p112Oil:1.499},{p112Packed:false},{p112PowAsh:1.001},{p112PowAsh:null},{p112Basis:false}])assert(hold112({...powder112,...z}))
assert.equal(check112({}).energy,null)
assert(!hold112({p112High:true,p112Review:true,fibre:6,kcal:259}))
assert(hold112({p112High:true,p112Review:true,fibre:5.99,kcal:258.98}))
assert(check112({p112A62:10}).issues.some(t=>t.includes('sulphite')))
assert(check112({p112A54:100,p112A60:101}).issues.some(t=>t.includes('Combined antioxidants')))

console.log('112 Cassia â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[112-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 112 Â·'))
 assert(g.tableRows().length===rows[112-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,49)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p112\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [112,112-1,112]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==112,e.name)
 }
 form.elements=[]
 console.log('112 product fields verified',names.length)
}



const check113=o=>calc('Catechu reconciliation',{...sample,p113Panel:true,p113Label:true,p113Lab:true,p113Use:true,p113Id:true,p113Cu:30,p113As:1.1,p113Sn:250,p113Cd:1.5,p113Hg:1,p113Me:0.25,p113Mel:2.5,p113Pb:2.5,p113Loss:16,p113Water:25,p113Alcohol:30,p113Ash:8,p113A27:80.0,p113A28:800.0,p113A29:265.0,p113A30:10000.0,p113A31:800.0,p113A32:200.0,p113A33:5000.0,p113A34:5000.0,p113A35:20000.0,p113A36:20000.0,p113A37:500.0,p113A38:1000.0,p113Normal:true,p113Test:true,p113Micro:true,p113Acid:.5,p113Raw:true,p113MRL:.01,p113Add:true,p113Pres:true,p113A28:400,p113A31:0,p113A32:0,p113A37:250,p113A38:0,added:0,animal:false,...o}), hold113=o=>check113(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold113({}),JSON.stringify(check113({}).issues))
for(let x of [{p113Id:false},{p113Panel:false},{p113Lab:false},{p113Label:false},{p113Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p113Cu:30.0001},{p113As:1.1001},{p113Sn:250.0001},{p113Cd:1.5001},{p113Hg:1.0001},{p113Me:0.2501},{p113Mel:2.5001},{p113Pb:2.5001},{p113Loss:16.0001},{p113Water:25.0001},{p113Alcohol:30.0001},{p113Ash:8.0001},{p113A27:80.0001},{p113A28:800.0001},{p113A29:265.0001},{p113A30:10000.0001},{p113A31:800.0001},{p113A32:200.0001},{p113A33:5000.0001},{p113A34:5000.0001},{p113A35:20000.0001},{p113A36:20000.0001},{p113A37:500.0001},{p113A38:1000.0001},{p113Bhatti:true},{p113Normal:false},{p113Bhatti:true,p113Normal:false,p113Acid:.4},{p113Acid:.501},{p113Bhatti:true,p113Normal:false,p113Mark:true,p113Acid:1.501},{p113Ash:.49},{p113MRL:.011},{p113Micro:false},{p113Test:false},{p113A28:400.01},{p113Pres:false},{p113A28:0,p113A38:10},{p113Add:false},{p113Omit:true,p113Basis:true},{p113Free:true,p113Proof:true,sugar:.51},{p113High:true,p113Proof:true,fibre:5.99,kcal:258.98}])assert(hold113(x),JSON.stringify(x))

for(const t of [{p113Bhatti:true,p113Normal:false,p113Mark:true,p113Acid:1.5},{p113A28:0,p113A37:0,p113A38:1000,p113Sul:true},{p113A28:0,p113A38:9.99},{p113Free:true,p113Proof:true,sugar:.5},{p113High:true,p113Proof:true,fibre:6,kcal:259}])assert(!hold113(t),JSON.stringify(check113(t).issues))
const pure113={p113Add:false,p113Basis:true,p113Omit:true,p113Panel:false,p113A27:0,p113A28:0,p113A29:0,p113A30:0,p113A31:0,p113A32:0,p113A33:0,p113A34:0,p113A35:0,p113A36:0,p113A37:0,p113A38:0}
assert(!hold113(pure113));assert.equal(check113(pure113).energy,null)
assert(hold113({...pure113,p113Free:true,p113Proof:true,sugar:.5}))
assert(hold113({...pure113,p113A38:1}))
assert.equal(rows[112][13],rows[17][13])
assert.equal(rows[17][5],'Edible catechu')
assert.equal(rows[112][9],93)
for(const date of ['2026-12-15','2026-12-17']){
 const entries=c.PMSVTestingPlan.entries(rows[112][13],date)
 assert.equal(entries.length,93)
 assert(entries[10].limit.includes('Bhatti Katha'))
 assert.equal(entries[8].limit,'â‰¤ 1.5')
}

console.log('113 Catechu reconciliation â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p113\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [113,113-1,113]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==113,e.name)
 }
 form.elements=[]
 console.log('113 product fields verified',names.length)
}



const check114=o=>calc('Celery seed',{...sample,p114Panel:true,p114Label:true,p114Lab:true,p114Use:true,p114Id:true,p114B0U0:1000000,p114B0U1:1000000,p114B0U2:1000000,p114B0U3:10000000,p114B0U4:10000000,p114B1U0:10000,p114B1U1:10000,p114B1U2:10000,p114B1U3:100000,p114B1U4:100000,p114B2U0:100,p114B2U1:100,p114B2U2:100,p114B2U3:1000,p114B2U4:1000,p114B3U0:100,p114B3U1:100,p114B3U2:100,p114B3U3:1000,p114B3U4:1000,p114B4U0:100,p114B4U1:100,p114B4U2:100,p114B4U3:1000,p114B4U4:1000,p114B5U0:1000,p114B5U1:1000,p114B5U2:1000,p114B5U3:10000,p114B5U4:10000,p114Sal:true,p114Stage:true,p114Af:30,p114B1:15,p114Cu:30,p114As:5,p114Sn:250,p114Cd:1.5,p114Hg:1,p114Me:0.25,p114Mel:2.5,p114Moist:10,p114Extra:2,p114A38:500.0,p114A39:2000.0,p114A40:200.0,p114A41:200.0,p114A42:70.0,p114A43:32.0,p114A44:200.0,p114A45:1000.0,p114A46:200.0,p114A47:2000.0,p114A48:150.0,p114A38:0,p114A39:0,p114A40:0,p114A41:0,p114A42:0,p114A43:0,p114A44:0,p114A45:0,p114A46:0,p114A47:0,p114A48:0,p114Residue:true,p114Salable:true,p114Inspect:true,p114Pb:9,p114Fallback:true,p114Pest:.1,animal:false,added:0,...o}), hold114=o=>check114(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold114({}),JSON.stringify(check114({}).issues))
for(let x of [{p114B0U0:1000001},{p114B0U4:10000001},{p114B0U2:null},{p114B1U0:10001},{p114B1U4:100001},{p114B1U2:null},{p114B2U0:101},{p114B2U4:1001},{p114B2U2:null},{p114B3U0:101},{p114B3U4:1001},{p114B3U2:null},{p114B4U0:101},{p114B4U4:1001},{p114B4U2:null},{p114B5U0:1001},{p114B5U4:10001},{p114B5U2:null},{p114Sal:false},{p114Stage:false},{p114Af:30.0001},{p114B1:15.0001},{p114Cu:30.0001},{p114As:5.0001},{p114Sn:250.0001},{p114Cd:1.5001},{p114Hg:1.0001},{p114Me:0.2501},{p114Mel:2.5001},{p114Moist:10.0001},{p114Extra:2.0001},{p114A38:500.0001},{p114A39:2000.0001},{p114A40:200.0001},{p114A41:200.0001},{p114A42:70.0001},{p114A43:32.0001},{p114A44:200.0001},{p114A45:1000.0001},{p114A46:200.0001},{p114A47:2000.0001},{p114A48:150.0001},{p114Colour:true},{p114Added:true},{p114Residue:false},{p114Salable:false},{claim:true},{p114High:true},{voluntary:true,kcal:254},{voluntary:true,sodium:null},{p114B1:5,p114Af:4},{p114Lab:false},{p114Label:false},{p114Use:false},{p114Id:false},{p114Pest:.101},{p114Inspect:false},{p114Pb:9.001},{p114Moist:null},{p114A38:1},{added:1},{animal:true}])assert(hold114(x),JSON.stringify(x))

assert.equal(check114({}).energy,null)
assert(!hold114({p114High:true,p114Review:true,fibre:6,kcal:259}))
assert(hold114({p114High:true,p114Review:true,fibre:5.99,kcal:258.98}))
assert(!hold114({p114Moist:0,p114Pb:10}))
assert(check114({p114A48:10}).issues.some(t=>t.includes('sulphite')))
assert(check114({p114A40:100,p114A46:101}).issues.some(t=>t.includes('Combined antioxidants')))

console.log('114 Celery seed â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[114-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 114 Â·'))
 assert(g.tableRows().length===rows[114-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,37)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p114\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [114,114-1,114]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==114,e.name)
 }
 form.elements=[]
 console.log('114 product fields verified',names.length)
}



const check115=o=>calc('Cereal sweets',{...sample,p115Panel:true,p115Label:true,p115Lab:true,p115Use:true,p115Id:true,p115E1:10,p115E2:0,p115E3:10,p115E4:100,p115E5:11,p115Hyg:true,p115Sal:true,p115Lis:true,p115Cu:30,p115As:1.1,p115Sn:250,p115Cd:1.5,p115Hg:1,p115Me:0.25,p115Mel:2.5,p115Pb:2.5,p115Asc:500,p115Ace:350,p115All:100,p115Asp:200,p115Ben:1000,p115Car:150,p115Chl:75,p115Can:15,p115C3:50000,p115C4:2500,p115Veg:1000,p115Dat:5000,p115ED:315,p115Grape:200,p115Iron:75,p115Laur:200,p115Neo:33,p115Nis:3,p115Phos:7000,p115Poly:3000,p115Gal:90,p115PG:40000,p115Rib:300,p115Sac:100,p115Sor:1000,p115Ste:165,p115Suc:400,p115Sg:5000,p115Tb:200,p115CMC:5000,p115Pon:100,p115Carm:100,p115Ery:50,p115Tar:100,p115Ind:100,p115Blue:100,p115Sun:100,p115Green:100,p115Fpc:true,p115Base:true,p115Recipe:true,p115Allergy:true,p115Grain:true,p115Fried:true,p115FatUse:true,p115Fresh:15,p115Used:25,trans:.2,p115SO:0,p115Wheat:true,p115DON:1000,p115OTA:5,p115Mace:true,p115Saf:10,p115Cass:true,p115HCN:10,p115BaseTest:true,p115AF:15,p115B1:10,p115Composite:true,p115Final:20,p115FinB:10,p115Review:true,p115Sweet:true,p115DairyFat:true,p115Dry:true,p115Syrup:true,p115Milk:true,p115MilkProof:true,p115Ben:500,p115Sor:500,p115Laur:0,p115Nis:0,...o}), hold115=o=>check115(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold115({}),JSON.stringify(check115({}).issues))
for(let x of [{p115Id:false},{p115Panel:false},{p115Lab:false},{p115Label:false},{p115Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p115Cu:30.0001},{p115As:1.1001},{p115Sn:250.0001},{p115Cd:1.5001},{p115Hg:1.0001},{p115Me:0.2501},{p115Mel:2.5001},{p115Pb:2.5001},{p115Asc:500.0001},{p115Ace:350.0001},{p115All:100.0001},{p115Asp:200.0001},{p115Ben:1000.0001},{p115Car:150.0001},{p115Chl:75.0001},{p115Can:15.0001},{p115C3:50000.0001},{p115C4:2500.0001},{p115Veg:1000.0001},{p115Dat:5000.0001},{p115ED:315.0001},{p115Grape:200.0001},{p115Iron:75.0001},{p115Laur:200.0001},{p115Neo:33.0001},{p115Nis:3.0001},{p115Phos:7000.0001},{p115Poly:3000.0001},{p115Gal:90.0001},{p115PG:40000.0001},{p115Rib:300.0001},{p115Sac:100.0001},{p115Sor:1000.0001},{p115Ste:165.0001},{p115Suc:400.0001},{p115Sg:5000.0001},{p115Tb:200.0001},{p115CMC:5000.0001},{p115Pon:100.0001},{p115Carm:100.0001},{p115Ery:50.0001},{p115Tar:100.0001},{p115Ind:100.0001},{p115Blue:100.0001},{p115Sun:100.0001},{p115Green:100.0001},{p115E1:11},{p115E4:101},{p115E1:null},{p115Sal:false},{p115Lis:false},{p115Hyg:false},{p115SO:10},{p115LS:true,p115Proof:true,sodium:121},{p115PS:true},{p115PH:true,p115Proof:true,p115RDA:1000},{p115Prop:true},{p115Fpc:false},{p115Fpc:false,p115Prop:true},{p115Alt:true},{p115Grain:false},{p115Fresh:15.01},{p115Used:25.01},{trans:.201},{p115DON:1001},{p115OTA:5.1},{p115Saf:10.1},{p115HCN:10.1},{p115BaseTest:false},{p115AF:15.01},{p115Final:20.01},{p115FinB:10.01},{p115AF:9},{p115Recipe:false},{p115Allergy:false},{p115Base:false},{p115Review:false},{p115Sweet:false},{p115Ben:500.01},{p115Dry:false},{p115MilkProof:false},{p115Syrup:false},{animal:false}])assert(hold115(x),JSON.stringify(x))
for(const z of [{p115LS:true,p115Proof:true,sodium:120},{p115SO:10,p115Sul:true},{p115Fpc:false,p115Prop:true,p115Nearest:true},{p115Alt:true,p115Grain:false,p115E1:null},{p115PH:true,p115Proof:true,p115RDA:50}])assert(!hold115(z),JSON.stringify(z))

for(const q of [{p115Ben:1000},{p115Sor:1000},{p115Nis:3},{p115Laur:200}])assert(!hold115({p115Ben:0,p115Sor:0,...q}))

console.log('115 Cereal sweets â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[115-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 115 Â·'))
 assert(g.tableRows().length===rows[115-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,29)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p115\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [115,115-1,115]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==115,e.name)
 }
 form.elements=[]
 console.log('115 product fields verified',names.length)
}



const check116=o=>calc('Cereal and pulse snacks',{...sample,p116Panel:true,p116Label:true,p116Lab:true,p116Use:true,p116Id:true,p116E1:10,p116E2:0,p116E3:10,p116E4:100,p116E5:11,p116Hyg:true,p116Sal:true,p116Lis:true,p116Cu:30,p116As:1.1,p116Sn:250,p116Cd:1.5,p116Hg:1,p116Me:0.25,p116Mel:2.5,p116Pb:2.5,p116Fpc:true,p116Base:true,p116Recipe:true,p116Allergy:true,p116Grain:true,p116Fried:true,p116FatUse:true,p116Fresh:15,p116Used:25,trans:.2,p116SO:0,p116Wheat:true,p116DON:1000,p116OTA:5,p116Mace:true,p116Saf:10,p116Cass:true,p116HCN:10,p116BaseTest:true,p116AF:15,p116B1:10,p116Composite:true,p116Final:20,p116FinB:10,p116Review:true,p116Sweet:true,p116Rte:true,p116Route:true,p116Pulse:true,p116PulsePb:.2,p116PulseCd:.1,p116Yield:true,p116SeasonNa:50,p116RestNa:30,p116Uptake:5,p116Other:true,p116ZAce:0,p116ZAsp:0,p116ZNeo:0,p116ZBees:0,p116ZBht:0,p116ZCand:0,p116ZCarna:0,p116ZC3:0,p116ZC4:0,p116ZPhos:0,p116ZSac:0,p116ZSte:0,p116ZSuc:0,p116ZShell:0,p116ZThio:0,p116ZTbhq:0,p116ZAsc:0,p116ZAll:0,p116ZBlue:0,p116ZBha:0,p116ZCar:0,p116ZChl:0,p116ZCan:0,p116ZVeg:0,p116ZCycl:0,p116ZDat:0,p116ZGrape:0,p116ZPara:0,p116ZIron:0,p116ZInd:0,p116ZPon:0,p116ZGal:0,p116ZRib:0,p116ZBen:0,p116ZSor:0,p116ZSulf:0,p116ZToc:0,p116ZSun:0,p116ZPap:0,p116ZCur:0,p116ZTur:0,...o}), hold116=o=>check116(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold116({}),JSON.stringify(check116({}).issues))
for(let x of [{p116Id:false},{p116Panel:false},{p116Lab:false},{p116Label:false},{p116Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p116Cu:30.0001},{p116As:1.1001},{p116Sn:250.0001},{p116Cd:1.5001},{p116Hg:1.0001},{p116Me:0.2501},{p116Mel:2.5001},{p116Pb:2.5001},{p116E1:11},{p116E4:101},{p116E1:null},{p116Sal:false},{p116Lis:false},{p116Hyg:false},{p116SO:10},{p116LS:true,p116Proof:true,sodium:121},{p116PS:true},{p116PH:true,p116Proof:true,p116RDA:1000},{p116Prop:true},{p116Fpc:false},{p116Fpc:false,p116Prop:true},{p116Alt:true},{p116Grain:false},{p116Fresh:15.01},{p116Used:25.01},{trans:.201},{p116DON:1001},{p116OTA:5.1},{p116Saf:10.1},{p116HCN:10.1},{p116BaseTest:false},{p116AF:15.01},{p116Final:20.01},{p116FinB:10.01},{p116AF:9},{p116Recipe:false},{p116Allergy:false},{p116Base:false},{p116Review:false},{p116Sweet:false},{p116PulsePb:.201},{p116PulseCd:.101},{p116SeasonNa:51},{p116Uptake:10.01},{p116Rte:false},{p116Breakfast:true},{p116Route:false},{p116ZBees:1},{p116Msg:true},{p116ZBha:100,p116ZBht:101},{p116ZBen:500,p116ZSor:501},{p116ZSulf:1},{p116Rte:false,p116Breakfast:true,p116Oats:true,p116ZC3:1},{p116Rte:false,p116Breakfast:true,p116ZBha:100,p116ZBht:50}])assert(hold116(x),JSON.stringify(x))
for(const z of [{p116LS:true,p116Proof:true,sodium:120,p116RestNa:70},{p116SO:10,p116Sul:true},{p116Fpc:false,p116Prop:true,p116Nearest:true},{p116Alt:true,p116Grain:false,p116E1:null},{p116PH:true,p116Proof:true,p116RDA:50}])assert(!hold116(z),JSON.stringify(z))
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAce:350}),"RteAce");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAce:350.001}),"RteAce over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAsp:500}),"RteAsp");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAsp:500.001}),"RteAsp over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZNeo:32}),"RteNeo");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZNeo:32.001}),"RteNeo over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBees:1}),"RteBees");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBht:200}),"RteBht");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBht:200.001}),"RteBht over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCand:1}),"RteCand");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCarna:1}),"RteCarna");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZC3:10000}),"RteC3");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZC3:10000.001}),"RteC3 over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZC4:10000}),"RteC4");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZC4:10000.001}),"RteC4 over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZPhos:2200}),"RtePhos");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZPhos:2200.001}),"RtePhos over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSac:100}),"RteSac");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSac:100.001}),"RteSac over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSte:170}),"RteSte");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSte:170.001}),"RteSte over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSuc:1000}),"RteSuc");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSuc:1000.001}),"RteSuc over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZShell:1}),"RteShell");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZThio:200}),"RteThio");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZThio:200.001}),"RteThio over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZTbhq:200}),"RteTbhq");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZTbhq:200.001}),"RteTbhq over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAsc:200}),"RteAsc");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAsc:200.001}),"RteAsc over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAll:100}),"RteAll");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZAll:100.001}),"RteAll over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBlue:100}),"RteBlue");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBlue:100.001}),"RteBlue over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBha:200}),"RteBha");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBha:200.001}),"RteBha over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCar:100}),"RteCar");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCar:100.001}),"RteCar over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZChl:350}),"RteChl");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZChl:350.001}),"RteChl over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCan:45}),"RteCan");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCan:45.001}),"RteCan over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZVeg:100}),"RteVeg");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZVeg:100.001}),"RteVeg over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCycl:500}),"RteCycl");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCycl:500.001}),"RteCycl over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZDat:20000}),"RteDat");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZDat:20000.001}),"RteDat over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZGrape:500}),"RteGrape");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZGrape:500.001}),"RteGrape over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZPara:300}),"RtePara");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZPara:300.001}),"RtePara over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZIron:500}),"RteIron");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZIron:500.001}),"RteIron over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZInd:100}),"RteInd");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZInd:100.001}),"RteInd over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZPon:100}),"RtePon");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZPon:100.001}),"RtePon over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZGal:200}),"RteGal");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZGal:200.001}),"RteGal over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZRib:300}),"RteRib");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZRib:300.001}),"RteRib over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBen:1000}),"RteBen");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZBen:1000.001}),"RteBen over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSor:1000}),"RteSor");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSor:1000.001}),"RteSor over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSulf:50,p116SO:50,p116Sul:true}),"RteSulf");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSulf:50.001}),"RteSulf over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZToc:1}),"RteToc");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSun:100}),"RteSun");
assert(hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZSun:100.001}),"RteSun over");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZPap:1}),"RtePap");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZCur:1}),"RteCur");
assert(!hold116({p116Rte:false,p116Rte:true,p116Surface:true,p116ZTur:1}),"RteTur");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAce:1200}),"BreakfastAce");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAce:1200.001}),"BreakfastAce over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAsp:1000}),"BreakfastAsp");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAsp:1000.001}),"BreakfastAsp over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZNeo:160}),"BreakfastNeo");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZNeo:160.001}),"BreakfastNeo over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBees:0.001}),"BreakfastBees over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBht:100}),"BreakfastBht");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBht:100.001}),"BreakfastBht over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZCand:0.001}),"BreakfastCand over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZCarna:0.001}),"BreakfastCarna over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZC3:50000}),"BreakfastC3");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZC3:50000.001}),"BreakfastC3 over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZC4:2500}),"BreakfastC4");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZC4:2500.001}),"BreakfastC4 over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZPhos:2200}),"BreakfastPhos");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZPhos:2200.001}),"BreakfastPhos over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSac:100}),"BreakfastSac");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSac:100.001}),"BreakfastSac over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSte:350}),"BreakfastSte");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSte:350.001}),"BreakfastSte over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSuc:1000}),"BreakfastSuc");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSuc:1000.001}),"BreakfastSuc over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZShell:0.001}),"BreakfastShell over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZThio:0.001}),"BreakfastThio over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZTbhq:0.001}),"BreakfastTbhq over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAsc:200}),"BreakfastAsc");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAsc:200.001}),"BreakfastAsc over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAll:100}),"BreakfastAll");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZAll:100.001}),"BreakfastAll over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBlue:100}),"BreakfastBlue");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBlue:100.001}),"BreakfastBlue over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBha:200}),"BreakfastBha");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBha:200.001}),"BreakfastBha over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZCar:200}),"BreakfastCar");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZCar:200.001}),"BreakfastCar over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZChl:0.001}),"BreakfastChl over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZCan:0.001}),"BreakfastCan over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZVeg:400}),"BreakfastVeg");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZVeg:400.001}),"BreakfastVeg over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZCycl:0.001}),"BreakfastCycl over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZDat:0.001}),"BreakfastDat over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZGrape:200}),"BreakfastGrape");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZGrape:200.001}),"BreakfastGrape over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZPara:0.001}),"BreakfastPara over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZIron:75}),"BreakfastIron");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZIron:75.001}),"BreakfastIron over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZInd:0.001}),"BreakfastInd over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZPon:0.001}),"BreakfastPon over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZGal:200}),"BreakfastGal");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZGal:200.001}),"BreakfastGal over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZRib:300}),"BreakfastRib");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZRib:300.001}),"BreakfastRib over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZBen:0.001}),"BreakfastBen over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSor:0.001}),"BreakfastSor over");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSulf:0.001}),"BreakfastSulf over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZToc:200}),"BreakfastToc");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZToc:200.001}),"BreakfastToc over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSun:100}),"BreakfastSun");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZSun:100.001}),"BreakfastSun over");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZPap:1}),"BreakfastPap");
assert(!hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZCur:1}),"BreakfastCur");
assert(hold116({p116Rte:false,p116Breakfast:true,p116Surface:true,p116ZTur:0.001}),"BreakfastTur over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZAce:0.001}),"ProcessedAce over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZAsp:0.001}),"ProcessedAsp over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZNeo:0.001}),"ProcessedNeo over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZBees:0.001}),"ProcessedBees over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZBht:0.001}),"ProcessedBht over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZCand:0.001}),"ProcessedCand over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZCarna:0.001}),"ProcessedCarna over");
assert(!hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZC3:50000}),"ProcessedC3");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZC3:50000.001}),"ProcessedC3 over");
assert(!hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZC4:2500}),"ProcessedC4");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZC4:2500.001}),"ProcessedC4 over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZPhos:0.001}),"ProcessedPhos over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZSac:0.001}),"ProcessedSac over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZSte:0.001}),"ProcessedSte over");
assert(!hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZSuc:200}),"ProcessedSuc");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZSuc:200.001}),"ProcessedSuc over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZShell:0.001}),"ProcessedShell over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZThio:0.001}),"ProcessedThio over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZTbhq:0.001}),"ProcessedTbhq over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZAsc:0.001}),"ProcessedAsc over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZAll:0.001}),"ProcessedAll over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZBlue:0.001}),"ProcessedBlue over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZBha:0.001}),"ProcessedBha over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZCar:0.001}),"ProcessedCar over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZChl:0.001}),"ProcessedChl over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZCan:0.001}),"ProcessedCan over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZVeg:0.001}),"ProcessedVeg over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZCycl:0.001}),"ProcessedCycl over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZDat:0.001}),"ProcessedDat over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZGrape:0.001}),"ProcessedGrape over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZPara:0.001}),"ProcessedPara over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZIron:0.001}),"ProcessedIron over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZInd:0.001}),"ProcessedInd over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZPon:0.001}),"ProcessedPon over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZGal:0.001}),"ProcessedGal over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZRib:0.001}),"ProcessedRib over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZBen:0.001}),"ProcessedBen over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZSor:0.001}),"ProcessedSor over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZSulf:0.001}),"ProcessedSulf over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZToc:0.001}),"ProcessedToc over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZSun:0.001}),"ProcessedSun over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZPap:0.001}),"ProcessedPap over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZCur:0.001}),"ProcessedCur over");
assert(hold116({p116Rte:false,p116Processed:true,p116Surface:true,p116ZTur:0.001}),"ProcessedTur over");

assert(!hold116({p116ZBha:100,p116ZBht:100,p116ZBen:500,p116ZSor:500}))
assert(!hold116({p116Msg:true,p116MsgOK:true,p116SoyDry:true,p116PulseCd:null}))
assert(!hold116({p116Rte:false,p116Breakfast:true,p116ZBha:100,p116ZBht:50,p116Blend:true}))
assert(hold116({p116LS:true,p116Proof:true,sodium:121,p116RestNa:71}))
assert(hold116({p116ZSulf:10,p116SO:10}))
assert.equal(check116({}).rda.sodium,1)

console.log('116 Cereal and pulse snacks â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[116-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 116 Â·'))
 assert(g.tableRows().length===rows[116-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,29)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p116\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [116,116-1,116]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==116,e.name)
 }
 form.elements=[]
 console.log('116 product fields verified',names.length)
}



const check117=o=>calc('Chakka',{...sample,p117Panel:true,p117Label:true,p117Lab:true,p117Use:true,p117Id:true,p117Cu:30,p117As:1.1,p117Sn:250,p117Cd:1.5,p117Hg:1,p117Me:0.25,p117Mel:2.5,p117Pb:0.02,p117D:0.05,p117Vet37:0.001,p117Vet38:0.0003,p117Vet39:0.001,p117Vet40:0.001,p117Vet41:0.001,p117Vet42:0.001,p117Vet43:0.001,p117Vet44:0.001,p117Vet45:0.001,p117Vet46:0.001,p117Vet47:0.001,p117Vet48:0.001,p117Vet49:0.001,p117Vet50:0.001,p117Art:true,p117Hyg:true,p117Safe:true,p117Vet:true,p117Milk:true,p117SO:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,added:0,mufa:0,pufa:0,omega3:0,omega6:0,p117T5U1:100,p117T5U2:100,p117T5U3:10,p117T5U4:10,p117T5U5:10,p117T6U1:100,p117T6U2:100,p117T6U3:10,p117T6U4:10,p117T6U5:10,p117T7U1:100,p117T7U2:100,p117T7U3:100,p117T7U4:50,p117T7U5:50,p117T8:true,p117T9:true,p117T10:true,p117TS:30,p117Ash:1.05,p117Ac:2.5,p117Starter:1e7,p117DAT:0,fat:9.9,protein:9,carb:6,sugar:4,kcal:149.1,...o}), hold117=o=>check117(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold117({}),JSON.stringify(check117({}).issues))
for(let x of [{p117Id:false},{p117Panel:false},{p117Lab:false},{p117Label:false},{p117Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p117Cu:30.0001},{p117As:1.1001},{p117Sn:250.0001},{p117Cd:1.5001},{p117Hg:1.0001},{p117Me:0.2501},{p117Mel:2.5001},{p117Pb:0.0201},{p117D:0.050100000000000006},{p117Vet37:0.0011},{p117Vet38:0.00039999999999999996},{p117Vet39:0.0011},{p117Vet40:0.0011},{p117Vet41:0.0011},{p117Vet42:0.0011},{p117Vet43:0.0011},{p117Vet44:0.0011},{p117Vet45:0.0011},{p117Vet46:0.0011},{p117Vet47:0.0011},{p117Vet48:0.0011},{p117Vet49:0.0011},{p117Vet50:0.0011},{p117SO:10},{p117LS:true,p117Proof:true,sodium:121},{p117PS:true},{p117PH:true,p117Proof:true,p117RDA:1000},{animal:false},{p117Art:false},{p117Hyg:false},{p117Safe:false},{p117Vet:false},{p117Milk:false},{p117Other:true},{p117Pb:null},{p117Me:.2,p117Hg:.1},{p117T5U5:11},{p117T5U1:101},{p117T5U1:null},{p117T6U5:11},{p117T6U1:101},{p117T6U1:null},{p117T7U5:51},{p117T7U1:101},{p117T7U1:null},{p117T8:false},{p117T9:false},{p117T10:false},{p117TS:29.99},{p117Ash:1.051},{p117Ac:2.501},{p117Starter:9999999},{p117Cult:true,p117Declare:true,p117Extra:999999},{p117HT:true},{p117Direct:true,p117Notes:true},{p117Wrong:true},{p117Starch:true},{p117HT:true,p117HTName:true,p117Direct:true,p117Notes:true,p117DAT:5001},{p117Sk:true,p117FC:true},{added:1},{fat:9.89,kcal:149.01},{protein:8.99,kcal:149.06},{p117Sk:true,p117TS:20,fat:1.01,protein:12,sat:.5,carb:5,p117Ash:1,kcal:77.09},{p117FC:true,p117TS:28,fat:10.63,protein:8.4,p117Ash:.98,kcal:153.27}])assert(hold117(x),JSON.stringify(x))

for(const q of [{p117LS:true,p117Proof:true,sodium:120},{p117SO:10,p117Sul:true},{p117Sk:true,p117TS:20,fat:1,protein:12,sat:.5,carb:5,p117Ash:1,kcal:77},{p117FC:true,p117TS:28,fat:10.64,protein:8.4,p117Ash:.98,kcal:153.36},{p117Cult:true,p117Declare:true,p117Extra:1e6},{p117HT:true,p117HTName:true,p117Starter:null,p117Direct:true,p117Notes:true,p117DAT:5000}])assert(!hold117(q),JSON.stringify(check117(q).issues))

console.log('117 Chakka â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[117-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 117 Â·'))
 assert(g.tableRows().length===rows[117-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,51)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p117\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [117,117-1,117]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==117,e.name)
 }
 form.elements=[]
 console.log('117 product fields verified',names.length)
}



const check118=o=>calc('Cheddar Cheese',{...sample,p118Panel:true,p118Label:true,p118Lab:true,p118Use:true,p118Id:true,p118Cu:30,p118As:1.1,p118Sn:250,p118Cd:1.5,p118Hg:1,p118Me:0.25,p118Mel:2.5,p118Pb:0.02,p118D:0.05,p118Vet36:0.001,p118Vet37:0.0003,p118Vet38:0.001,p118Vet39:0.001,p118Vet40:0.001,p118Vet41:0.001,p118Vet42:0.001,p118Vet43:0.001,p118Vet44:0.001,p118Vet45:0.001,p118Vet46:0.001,p118Vet47:0.001,p118Vet48:0.001,p118Vet49:0.001,p118Art:true,p118Hyg:true,p118Safe:true,p118Vet:true,p118Milk:true,p118SO:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,added:0,mufa:0,pufa:0,omega3:0,omega6:0,p118T4U1:500,p118T4U2:500,p118T4U3:500,p118T4U4:100,p118T4U5:100,p118T5U1:100,p118T5U2:100,p118T5U3:100,p118T5U4:10,p118T5U5:10,p118T6U1:500,p118T6U2:500,p118T6U3:500,p118T6U4:100,p118T6U5:100,p118T7:true,p118T8:true,p118T9:true,p118Nata:40,p118Nisin:12,p118Sorb:3000,p118Ca:200,p118Rib:300,p118Phos:9000,p118Cur:100,p118Beta:100,p118Nor:100,p118Bix:50,p118Prop:3000,p118Asc:500,p118Car:100,p118Chl:15,p118Caram:50000,p118DAT:10000,p118Lau:200,p118Heat:true,p118Enz:true,p118Wrap:true,p118Remove:true,p118Nat:true,p118Surface:true,p118Area:2,p118Depth:5,p118Add:true,p118Salt:true,p118NaCl:0,p118M:39,p118F:29.28,fat:29.28,protein:25,carb:2,sugar:1,kcal:371.52,p118EC1:9.99,p118EC2:1,p118EC3:2,p118EC4:0,p118EC5:0,...o}), hold118=o=>check118(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold118({}),JSON.stringify(check118({}).issues))
for(let x of [{p118Id:false},{p118Panel:false},{p118Lab:false},{p118Label:false},{p118Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p118Cu:30.0001},{p118As:1.1001},{p118Sn:250.0001},{p118Cd:1.5001},{p118Hg:1.0001},{p118Me:0.2501},{p118Mel:2.5001},{p118Pb:0.0201},{p118D:0.050100000000000006},{p118Vet36:0.0011},{p118Vet37:0.00039999999999999996},{p118Vet38:0.0011},{p118Vet39:0.0011},{p118Vet40:0.0011},{p118Vet41:0.0011},{p118Vet42:0.0011},{p118Vet43:0.0011},{p118Vet44:0.0011},{p118Vet45:0.0011},{p118Vet46:0.0011},{p118Vet47:0.0011},{p118Vet48:0.0011},{p118Vet49:0.0011},{p118SO:10},{p118LS:true,p118Proof:true,sodium:121},{p118PS:true},{p118PH:true,p118Proof:true,p118RDA:1000},{animal:false},{p118Art:false},{p118Hyg:false},{p118Safe:false},{p118Vet:false},{p118Milk:false},{p118Other:true},{p118Pb:null},{p118Me:.2,p118Hg:.1},{p118T4U5:101},{p118T4U1:501},{p118T4U1:null},{p118T5U5:11},{p118T5U1:101},{p118T5U1:null},{p118T6U5:101},{p118T6U1:501},{p118T6U1:null},{p118T7:false},{p118T8:false},{p118T9:false},{p118Nata:40.0001},{p118Nisin:12.0001},{p118Sorb:3000.0001},{p118Ca:200.0001},{p118Rib:300.0001},{p118Phos:9000.0001},{p118Cur:100.0001},{p118Beta:100.0001},{p118Nor:100.0001},{p118Bix:50.0001},{p118Prop:3000.0001},{p118Asc:500.0001},{p118Car:100.0001},{p118Chl:15.0001},{p118Caram:50000.0001},{p118DAT:10000.0001},{p118Lau:200.0001},{p118Heat:false},{p118Enz:false},{p118Remove:false},{p118Surface:false},{p118Area:2.001},{p118Depth:5.01},{p118Add:false},{p118Nat:false},{p118Bad:true},{p118M:39.01},{p118M:38.99},{p118F:29.27,fat:29.27,kcal:371.43},{p118F:30},{p118NaCl:1},{p118EC5:10,p118ECReport:true},{p118EC1:null},{p118Salt:false},{p118M:null},{added:.1}])assert(hold118(x),JSON.stringify(x))

for(const q of [{p118LS:true,p118Proof:true,sodium:120},{p118SO:10,p118Sul:true},{p118EC1:null,p118ECReport:true},{p118M:37.5,p118F:30,fat:30,kcal:378},{p118NaCl:1,sodium:400},{p118Nata:0,p118Nat:false,p118Surface:false,p118Wrap:false,p118Remove:false}])assert(!hold118(q),JSON.stringify(check118(q).issues))

console.log('118 Cheddar Cheese â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[118-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 118 Â·'))
 assert(g.tableRows().length===rows[118-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,50)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p118\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [118,118-1,118]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==118,e.name)
 }
 form.elements=[]
 console.log('118 product fields verified',names.length)
}



const check119=o=>calc('Exempt chewing and bubble gum',{...sample,p119Panel:true,p119Label:true,p119Lab:true,p119Use:true,p119Id:true,p119Cu:30,p119As:1.1,p119Sn:250,p119Cd:1.5,p119Hg:1,p119Me:0.25,p119Mel:2.5,p119Pb:2.5,p119HC:5,p119A0:100,p119A1:100,p119A2:5000,p119A5:10000,p119A6:1500,p119A7:100,p119A8:2100,p119A10:100,p119A11:100,p119A12:10000,p119A13:400,p119A14:400,p119A16:500,p119A20:3000,p119A22:20000,p119A23:20000,p119A25:500,p119A26:20000,p119A27:50000,p119A28:25,p119A29:200,p119A30:1500,p119A31:1500,p119A32:1000,p119A33:100,p119A34:225,p119A35:20000,p119A37:1000,p119A38:44000,p119A39:5000,p119A40:20000,p119A41:10000,p119A42:100,p119A43:20000,p119A44:20000,p119A45:100,p119A46:100,p119A47:2500,p119A48:1500,p119A51:15000,p119A52:3500,p119A53:5000,p119A54:1000,p119A55:100,p119A56:1500,p119A57:400,p119A58:20000,p119A13:0,p119A14:0,p119A57:0,voluntary:true,p119G:12.5,p119M:3.5,p119Ash:9.5,p119Ac:2,p119Red:4.5,p119Suc:70,p119Tot:75,p119Iso:0,p119P:0,p119Sor:0,p119Dex:0,p119SO:0,p119Risk:true,p119Sweet:true,p119Mix:true,p119Surface:true,p119Combo:true,p119Af:20,p119B1:10,p119Mace:true,p119Saf:10,protein:0,carb:75,fat:0,sat:0,trans:0,animal:false,chol:0,sugar:75,added:75,polyols:0,erythritol:0,organic:0,ethanol:0,fibre:0,mufa:0,pufa:0,omega3:0,omega6:0,kcal:300,...o}), hold119=o=>check119(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold119({}),JSON.stringify(check119({}).issues))
for(let x of [{p119Id:false},{p119Panel:false},{p119Lab:false},{p119Label:false},{p119Use:false},{kcal:254},{pack:20},{added:76},{sodium:null},{claim:true},{p119Cu:30.0001},{p119As:1.1001},{p119Sn:250.0001},{p119Cd:1.5001},{p119Hg:1.0001},{p119Me:0.2501},{p119Mel:2.5001},{p119Pb:2.5001},{p119HC:5.0001},{p119A0:100.0001},{p119A1:100.0001},{p119A2:5000.0001},{p119A5:10000.0001},{p119A6:1500.0001},{p119A7:100.0001},{p119A8:2100.0001},{p119A10:100.0001},{p119A11:100.0001},{p119A12:10000.0001},{p119A13:400.0001},{p119A14:400.0001},{p119A16:500.0001},{p119A20:3000.0001},{p119A22:20000.0001},{p119A23:20000.0001},{p119A25:500.0001},{p119A26:20000.0001},{p119A27:50000.0001},{p119A28:25.0001},{p119A29:200.0001},{p119A30:1500.0001},{p119A31:1500.0001},{p119A32:1000.0001},{p119A33:100.0001},{p119A34:225.0001},{p119A35:20000.0001},{p119A37:1000.0001},{p119A38:44000.0001},{p119A39:5000.0001},{p119A40:20000.0001},{p119A41:10000.0001},{p119A42:100.0001},{p119A43:20000.0001},{p119A44:20000.0001},{p119A45:100.0001},{p119A46:100.0001},{p119A47:2500.0001},{p119A48:1500.0001},{p119A51:15000.0001},{p119A52:3500.0001},{p119A53:5000.0001},{p119A54:1000.0001},{p119A55:100.0001},{p119A56:1500.0001},{p119A57:400.0001},{p119A58:20000.0001},{p119G:12.49},{p119M:3.51},{p119Ash:9.51},{p119Ac:2.01},{p119Red:4.49},{p119Suc:70.01},{p119Only:true},{p119Only:true,p119Sole:true,p119A52:0},{p119Risk:false},{p119Sweet:false},{p119Mix:false},{p119Surface:false},{p119Iso:37.51,p119Suc:20,p119IsoLab:true},{p119A13:200,p119A14:200,p119A54:1},{p119P:10,voluntary:false},{p119Sor:10},{p119Dex:10},{p119SO:10},{p119Saf:11},{p119Af:21},{p119B1:11},{p119Oil:true,p119OilLab:true,p119IT:2.01},{p119Free:true,p119Proof:true},{p119No:true,p119Proof:true},{p119Red:null}])assert(hold119(x),JSON.stringify(x))

const bub={p119BB:true,p119G:14,p119Ash:11.5,p119Ac:3.5,p119Red:5.5,p119Suc:60}
for(const q of [{p119G:13.99},{p119Ash:11.51},{p119Ac:3.51},{p119Red:5.49},{p119Suc:60.01}])assert(hold119({...bub,...q}))
const alt={p119A52:0,p119Only:true,p119Sole:true,p119Suc:null,p119Red:null,p119Free:true,p119Proof:true,p119Tot:.5,added:0,sugar:.5,carb:5,kcal:20}
for(const q of [bub,alt,{...alt,p119Low:true,p119Free:false,sugar:5,p119Tot:5},{p119Oil:true,p119OilLab:true,p119IT:2},{p119Suc:20,p119Iso:37.5,p119IsoLab:true},{p119A13:100,p119A14:100,p119A57:100,p119A54:100},{p119SO:10,p119Sul:true},{p119Suc:0,p119Tot:10,sugar:10,carb:10,added:10,p119P:10,polyols:6,erythritol:4,kcal:52,p119PW:true,p119Sor:10,p119SW:true,p119Dex:10,p119DW:true}])assert(!hold119(q),JSON.stringify(check119(q).issues))
assert(hold119({...alt,p119P:2,polyols:2,kcal:24}))
assert(hold119({...alt,p119Sole:false}))
assert(hold119({...alt,p119Only:false}))
assert(hold119({...alt,p119Only:false,p119Red:0,p119Suc:0}))
assert(hold119({...alt,sugar:.51,p119Tot:.51}))
assert(hold119({...alt,p119Free:false,p119Low:true,sugar:5.01,p119Tot:5.01,carb:5.01,kcal:20.04}))
assert(hold119({...alt,voluntary:false,kcal:null}))
assert(!hold119({voluntary:false,kcal:null}))
const warning={voluntary:false,p119Tot:10,p119Suc:5,p119P:10,p119Sor:10,p119Dex:10,p119PW:true,p119SW:true,p119DW:true}
assert(!hold119(warning))
for(const q of [{p119PW:false},{p119SW:false},{p119DW:false}])assert(hold119({...warning,...q}))
assert(!hold119({...warning,p119P:9.99,p119Sor:9.99,p119Dex:9.99,p119PW:false,p119SW:false,p119DW:false}))
for(const key of ['p119A13','p119A14','p119A57']){
 const one={p119A54:0,[key]:400}
 assert(!hold119(one))
 assert(hold119({...one,[key]:400.001}))
}
assert.equal(check119({...alt,voluntary:false}).panel,'Panel')

console.log('119 Exempt chewing and bubble gum â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[119-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 119 Â·'))
 assert(g.tableRows().length===rows[119-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,41)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p119\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [119,119-1,119]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==119,e.name)
 }
 form.elements=[]
 console.log('119 product fields verified',names.length)
}



const check120=o=>calc('Chhana and Paneer',{...sample,p120Panel:true,p120Label:true,p120Lab:true,p120Use:true,p120Id:true,p120Cu:30,p120As:1.1,p120Sn:250,p120Cd:1.5,p120Hg:1,p120Me:0.25,p120Mel:2.5,p120Pb:0.02,p120D:0.05,p120Vet49:0.001,p120Vet50:0.0003,p120Vet51:0.001,p120Vet52:0.001,p120Vet53:0.001,p120Vet54:0.001,p120Vet55:0.001,p120Vet56:0.001,p120Vet57:0.001,p120Vet58:0.001,p120Vet59:0.001,p120Vet60:0.001,p120Vet61:0.001,p120Vet62:0.001,p120Art:true,p120Hyg:true,p120Safe:true,p120Vet:true,p120Milk:true,p120SO:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,added:0,mufa:0,pufa:0,omega3:0,omega6:0,p120T16U1:350000,p120T16U2:350000,p120T16U3:350000,p120T16U4:150000,p120T16U5:150000,p120T17U1:100,p120T17U2:100,p120T17U3:100,p120T17U4:10,p120T17U5:10,p120T18U1:100,p120T18U2:100,p120T18U3:100,p120T18U4:10,p120T18U5:10,p120T19U1:150,p120T19U2:150,p120T19U3:150,p120T19U4:50,p120T19U5:50,p120T20:true,p120T21:true,p120T22:true,p120Asp:1000,p120Car:100,p120CuC:50,p120Can:15,p120C3:15000,p120C4:50000,p120Ind:200,p120Lau:200,p120Nat:40,p120Ph:4400,p120Pol:80,p120Pon:100,p120Rib:300,p120Sor:2000,p120Nis:12.5,p120Prop:3000,p120Sun:100,p120Ca:200,p120Beta:600,p120PGA:5000,p120Warn:true,p120Cream:true,p120Fl:true,p120Surface:true,p120Depth:5,p120Area:2,p120M:60,p120F:20,fat:20,protein:12,carb:4,sugar:3,kcal:244,p120Spice:true,p120Mace:true,p120Af:20,p120B1:10,p120Saf:10,...o}), hold120=o=>check120(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold120({}),JSON.stringify(check120({}).issues))
for(let x of [{p120Id:false},{p120Panel:false},{p120Lab:false},{p120Label:false},{p120Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p120Cu:30.0001},{p120As:1.1001},{p120Sn:250.0001},{p120Cd:1.5001},{p120Hg:1.0001},{p120Me:0.2501},{p120Mel:2.5001},{p120Pb:0.0201},{p120D:0.050100000000000006},{p120Vet49:0.0011},{p120Vet50:0.00039999999999999996},{p120Vet51:0.0011},{p120Vet52:0.0011},{p120Vet53:0.0011},{p120Vet54:0.0011},{p120Vet55:0.0011},{p120Vet56:0.0011},{p120Vet57:0.0011},{p120Vet58:0.0011},{p120Vet59:0.0011},{p120Vet60:0.0011},{p120Vet61:0.0011},{p120Vet62:0.0011},{p120SO:10},{p120LS:true,p120Proof:true,sodium:121},{p120PS:true},{p120PH:true,p120Proof:true,p120RDA:1000},{animal:false},{p120Art:false},{p120Hyg:false},{p120Safe:false},{p120Vet:false},{p120Milk:false},{p120Other:true},{p120Pb:null},{p120Me:.2,p120Hg:.1},{p120T16U5:150001},{p120T16U1:350001},{p120T16U1:null},{p120T17U5:11},{p120T17U1:101},{p120T17U1:null},{p120T18U5:11},{p120T18U1:101},{p120T18U1:null},{p120T19U5:51},{p120T19U1:151},{p120T19U1:null},{p120T20:false},{p120T21:false},{p120T22:false},{p120Asp:1000.0001},{p120Car:100.0001},{p120CuC:50.0001},{p120Can:15.0001},{p120C3:15000.0001},{p120C4:50000.0001},{p120Ind:200.0001},{p120Lau:200.0001},{p120Nat:40.0001},{p120Ph:4400.0001},{p120Pol:80.0001},{p120Pon:100.0001},{p120Rib:300.0001},{p120Sor:2000.0001},{p120Nis:12.5001},{p120Prop:3000.0001},{p120Sun:100.0001},{p120Ca:200.0001},{p120Beta:600.0001},{p120PGA:5000.0001},{p120M:60.01},{p120F:19.99},{p120M:null},{p120Med:true,p120Pack:true,p120Pct:true},{p120Ch:true},{p120Warn:false},{p120Cream:false},{p120Surface:false},{p120Depth:5.01},{p120Area:2.01},{p120Bad:true},{p120Af:21},{p120B1:11},{p120Saf:11}])assert(hold120(x),JSON.stringify(x))

const plain={p120Fl:false,p120Spice:false,p120Mace:false,p120C3:0,p120C4:0,p120Can:0}
const med={p120Med:true,p120Pct:true,p120Pack:true,p120F:8.01,fat:8.01,kcal:136.09}
const low={p120M:70,p120F:6,fat:6,kcal:118,p120Low:true,p120Pack:true}
const ch={...plain,p120Ch:true,p120M:65,p120F:17.5,fat:17.5,kcal:221.5}
for(const q of [{p120LS:true,p120Proof:true,sodium:120},{p120SO:10,p120Sul:true},plain,med,low,ch,{...ch,...med},{...ch,...low},{...med,p120F:19.99,fat:19.99,kcal:243.91}])assert(!hold120(q),JSON.stringify(check120(q).issues))
for(const q of [{...med,p120Pct:false},{...med,p120F:8,fat:8,kcal:136},{...med,p120Pack:false},{...low,p120Pack:false},{...low,p120M:70.01},{...low,p120F:6.01,fat:6.01,kcal:118.09},{...ch,p120M:65.01},{...plain,p120Season:true},{...plain,p120Can:1}])assert(hold120(q))

console.log('120 Chhana and Paneer â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[120-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 120 Â·'))
 assert(g.tableRows().length===rows[120-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,63)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p120\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [120,120-1,120]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==120,e.name)
 }
 form.elements=[]
 console.log('120 product fields verified',names.length)
}



const check121=o=>calc('Chhana based Sweets',{...sample,p121Panel:true,p121Label:true,p121Lab:true,p121Use:true,p121Id:true,p121Cu:30,p121As:1.1,p121Sn:250,p121Cd:1.5,p121Hg:1,p121Me:0.25,p121Mel:2.5,p121Pb:2.5,p121D:0.05,p121Vet36:0.001,p121Vet37:0.0003,p121Vet38:0.001,p121Vet39:0.001,p121Vet40:0.001,p121Vet41:0.001,p121Vet42:0.001,p121Vet43:0.001,p121Vet44:0.001,p121Vet45:0.001,p121Vet46:0.001,p121Vet47:0.001,p121Vet48:0.001,p121Vet49:0.001,p121Art:true,p121Hyg:true,p121Safe:true,p121Vet:true,p121Milk:true,p121SO:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,added:0,mufa:0,pufa:0,omega3:0,omega6:0,p121T3U1:350000,p121T3U2:350000,p121T3U3:350000,p121T3U4:150000,p121T3U5:150000,p121T4U1:100,p121T4U2:100,p121T4U3:100,p121T4U4:10,p121T4U5:10,p121T5U1:100,p121T5U2:100,p121T5U3:100,p121T5U4:10,p121T5U5:10,p121T6U1:150,p121T6U2:150,p121T6U3:150,p121T6U4:50,p121T6U5:50,p121T7:true,p121T8:true,p121T9:true,p121Asc:500,p121Ace:350,p121Red:100,p121Asp:1000,p121Ben:300,p121Blue:100,p121Car:100,p121Chl:500,p121C3:2000,p121C4:3000,p121Beta:1000,p121DAT:10000,p121Fast:100,p121Grape:200,p121Para:120,p121Iron:100,p121Ind:100,p121Lau:200,p121Neo:100,p121Ph:1500,p121Pol:3000,p121Pon:100,p121PG:90,p121Est:5000,p121Rib:300,p121Sac:100,p121Sor:1000,p121Ste:330,p121Suc:400,p121Gly:5000,p121Sun:100,p121Mic:10000,p121Tar:1000,p121Cur:100,p121Ann:100,p121Carm:100,p121Ery:50,p121Tart:100,p121Toc:500,p121FPC:true,p121Basis:true,p121Input:true,p121Warn:true,p121Dry:true,p121Out:1000,p121In:50,added:5,p121Salt:0,p121AceEq:0,p121AspEq:0,p121Mace:true,p121Saf:10,p121Af:20,p121B1:10,p121FatUse:true,trans:.2,carb:25,protein:10,fat:10,kcal:230,...o}), hold121=o=>check121(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold121({}),JSON.stringify(check121({}).issues))
for(let x of [{p121Id:false},{p121Panel:false},{p121Lab:false},{p121Label:false},{p121Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p121Cu:30.0001},{p121As:1.1001},{p121Sn:250.0001},{p121Cd:1.5001},{p121Hg:1.0001},{p121Me:0.2501},{p121Mel:2.5001},{p121Pb:2.5001},{p121D:0.050100000000000006},{p121Vet36:0.0011},{p121Vet37:0.00039999999999999996},{p121Vet38:0.0011},{p121Vet39:0.0011},{p121Vet40:0.0011},{p121Vet41:0.0011},{p121Vet42:0.0011},{p121Vet43:0.0011},{p121Vet44:0.0011},{p121Vet45:0.0011},{p121Vet46:0.0011},{p121Vet47:0.0011},{p121Vet48:0.0011},{p121Vet49:0.0011},{p121SO:10},{p121LS:true,p121Proof:true,sodium:121},{p121PS:true},{p121PH:true,p121Proof:true,p121RDA:1000},{animal:false},{p121Art:false},{p121Hyg:false},{p121Safe:false},{p121Vet:false},{p121Milk:false},{p121Other:true},{p121Pb:null},{p121Me:.2,p121Hg:.1},{p121T3U5:150001},{p121T3U1:350001},{p121T3U1:null},{p121T4U5:11},{p121T4U1:101},{p121T4U1:null},{p121T5U5:11},{p121T5U1:101},{p121T5U1:null},{p121T6U5:51},{p121T6U1:151},{p121T6U1:null},{p121T7:false},{p121T8:false},{p121T9:false},{p121Asc:500.0001},{p121Ace:350.0001},{p121Red:100.0001},{p121Asp:1000.0001},{p121Ben:300.0001},{p121Blue:100.0001},{p121Car:100.0001},{p121Chl:500.0001},{p121C3:2000.0001},{p121C4:3000.0001},{p121Beta:1000.0001},{p121DAT:10000.0001},{p121Fast:100.0001},{p121Grape:200.0001},{p121Para:120.0001},{p121Iron:100.0001},{p121Ind:100.0001},{p121Lau:200.0001},{p121Neo:100.0001},{p121Ph:1500.0001},{p121Pol:3000.0001},{p121Pon:100.0001},{p121PG:90.0001},{p121Est:5000.0001},{p121Rib:300.0001},{p121Sac:100.0001},{p121Sor:1000.0001},{p121Ste:330.0001},{p121Suc:400.0001},{p121Gly:5000.0001},{p121Sun:100.0001},{p121Mic:10000.0001},{p121Tar:1000.0001},{p121Cur:100.0001},{p121Ann:100.0001},{p121Carm:100.0001},{p121Ery:50.0001},{p121Tart:100.0001},{p121Toc:500.0001},{p121FPC:false},{p121Prop:true},{p121Prop:true,p121FPC:false},{p121Basis:false},{p121Input:false},{p121Warn:false},{p121Dry:false},{p121In:51},{p121Out:0},{p121BHA:true},{p121AP:true},{p121Salt:100,p121AceEq:44,p121AspEq:68},{p121Can:true},{trans:.201},{p121Saf:11},{p121Af:21},{p121B1:11},{p121Invalid:true}])assert(hold121(x),JSON.stringify(x))

for(const q of [{p121LS:true,p121Proof:true,sodium:120},{p121SO:10,p121Sul:true},{p121Prop:true,p121FPC:false,p121Eq:true},{p121Can:true,p121Process:true},{p121Salt:100,p121AceEq:44,p121AspEq:68,p121Ace:306,p121Asp:932}])assert(!hold121(q),JSON.stringify(check121(q).issues))
for(const q of [{p121Ace:306.001},{p121Asp:932.001},{p121AspEq:0}])assert(hold121({p121Salt:100,p121AceEq:44,p121AspEq:68,p121Ace:306,p121Asp:932,...q}))

console.log('121 Chhana based Sweets â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[121-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 121 Â·'))
 assert(g.tableRows().length===rows[121-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,36)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p121\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [121,121-1,121]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==121,e.name)
 }
 form.elements=[]
 console.log('121 product fields verified',names.length)
}



const check122=o=>calc('Chia reconciliation',{...sample,p122Panel:true,p122Label:true,p122Lab:true,p122Use:true,p122Id:true,p122N2:11.5,p122N3:1.0,p122N4:0.25,p122N5:0.1,p122N6:0.5,p122N7:3.0,p122N8:1.6,p122N9:2.0,p122N10:100.0,p122N30:0.2,p122N31:0.1,p122N32:30.0,p122N33:1.1,p122N34:250.0,p122N35:1.0,p122N36:0.25,p122N38:15.0,p122N39:10.0,p122N42:2.5,p122N46:0.01,p122N47:0.5,p122N48:1.5,p122N49:0.1,p122N50:0.1,p122N51:0.05,p122N52:2.0,p122N53:1.0,p122N54:0.2,p122N55:0.03,p122N56:4.0,p122N57:0.03,p122N58:0.02,p122N59:0.1,p122N60:0.05,p122N61:0.05,p122N62:7.0,p122N63:0.03,p122N64:0.05,p122E1:10,p122E2:0,p122E3:10,p122E4:100,p122E5:11,p122Hyg:true,p122Sal:true,p122Lis:true,voluntary:true,added:0,p122Method:true,p122Grain:true,p122Rte:true,p122Tol:true,p122Declared:10,p122Actual:9,p122Default:true,p122Def:.01,...o}), hold122=o=>check122(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold122({}),JSON.stringify(check122({}).issues))
for(let x of [{p122Id:false},{p122Panel:false},{p122Lab:false},{p122Label:false},{p122Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p122N2:11.5001},{p122N3:1.0001},{p122N4:0.2501},{p122N5:0.10010000000000001},{p122N6:0.5001},{p122N7:3.0001},{p122N8:1.6001},{p122N9:2.0001},{p122N10:100.0001},{p122N30:0.2001},{p122N31:0.10010000000000001},{p122N32:30.0001},{p122N33:1.1001},{p122N34:250.0001},{p122N35:1.0001},{p122N36:0.2501},{p122N38:15.0001},{p122N39:10.0001},{p122N42:2.5001},{p122N46:0.0101},{p122N47:0.5001},{p122N48:1.5001},{p122N49:0.10010000000000001},{p122N50:0.10010000000000001},{p122N51:0.050100000000000006},{p122N52:2.0001},{p122N53:1.0001},{p122N54:0.2001},{p122N55:0.0301},{p122N56:4.0001},{p122N57:0.0301},{p122N58:0.0201},{p122N59:0.10010000000000001},{p122N60:0.050100000000000006},{p122N61:0.050100000000000006},{p122N62:7.0001},{p122N63:0.0301},{p122N64:0.050100000000000006},{p122E1:11},{p122E4:101},{p122E1:null},{p122Sal:false},{p122Lis:false},{p122Hyg:false},{p122Actual:8.999},{p122Tol:false},{p122Grain:false},{p122Method:false},{p122Add:true},{p122Extra:true},{p122N8:1.199},{p122N3:.34},{p122N35:.1},{p122N38:9},{p122N47:.09},{p122Prep:true},{p122Rte:false},{p122Org:true},{p122Def:.0101},{p122GF:true,p122Proof:true,p122Gluten:20},{p122Protein:true,p122Proof:true,p122ProtRef:101},{p122Min:true,p122Proof:true,p122MinMg:12.749,p122MinRef:100},{p122Ala:true,p122Proof:true,p122AlaG:.299},{p122Fibre:true,p122High:true,p122Proof:true},{added:1}])assert(hold122(x),JSON.stringify(x))

const org={p122Org:true,p122Cert:true,p122DefQ:.001,p122Def:.001,p122N46:0,p122Q46:.001,p122N47:0,p122Q47:.001,p122N48:0,p122Q48:.001,p122N49:0,p122Q49:.001,p122N50:0,p122Q50:.001,p122N51:0,p122Q51:.001,p122N52:0,p122Q52:.001,p122N53:0,p122Q53:.001,p122N54:0,p122Q54:.001,p122N55:0,p122Q55:.001,p122N56:0,p122Q56:.001,p122N57:0,p122Q57:.001,p122N58:0,p122Q58:.001,p122N59:0,p122Q59:.001,p122N60:0,p122Q60:.001,p122N61:0,p122Q61:.001,p122N62:0,p122Q62:.001,p122N63:0,p122Q63:.001,p122N64:0,p122Q64:.001}
for(const q of [{p122N8:1.2,p122N3:.35},{p122Rte:false,p122Prep:true,p122E1:null},{p122GF:true,p122Gluten:19.99,p122Proof:true},{p122Ala:true,p122Proof:true,p122AlaG:.3},{p122Protein:true,p122Proof:true,p122ProtRef:100},{p122Fibre:true,p122Proof:true},{p122Min:true,p122Proof:true,p122MinMg:12.75,p122MinRef:100},{...org,p122N46:.001,p122N48:.075},{voluntary:false,p122Panel:false,kcal:null}])assert(!hold122(q),JSON.stringify(check122(q).issues))
for(const q of [{p122N46:.0011},{p122N48:.0751},{p122Def:.0011},{p122Q63:null},{p122Cert:false}])assert(hold122({...org,...q}))
assert(check122({voluntary:false}).panel.startsWith('Exemption'))
assert.equal(check122({voluntary:false,p122Fibre:true,p122Proof:true}).panel,'Panel')
assert(hold122({voluntary:false,p122Fibre:true,p122Proof:true,kcal:null}))
const illustrative={protein:16.54,fat:30.74,carb:7.72,sugar:0,sat:3.33,animal:false,fibre:34.4,polyols:0,erythritol:0,organic:0,ethanol:0,kcal:442.5}
assert(!hold122(illustrative))
assert(hold122({...illustrative,kcal:486}))
assert(hold122({...illustrative,carb:42.12}))
assert.equal(rows[121][13],rows[18][13])
for(const d of ['2026-12-15','2026-12-17'])assert.equal(c.PMSVTestingPlan.entries(rows[121][13],d).length,96)

console.log('122 Chia reconciliation â€¢ limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p122\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [122,122-1,122]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==122,e.name)
 }
 form.elements=[]
 console.log('122 product fields verified',names.length)
}



const check123=o=>calc('Roasted chicory',{...sample,p123Panel:true,p123Label:true,p123Lab:true,p123Use:true,p123Id:true,p123SO:0,p123Tol:true,p123Cu:30,p123As:4,p123Sn:250,p123Cd:1.5,p123Hg:1,p123Me:0.25,p123Mel:2.5,p123Pb:2.5,p123Ben:1000,p123DAT:500,p123DM:250,p123ED:35,p123Ste:200,p123Oil:1,p123Sug:1,added:1,p123Ash:3.5,p123Ac:2.5,p123Ext:55,p123Af:20,p123B1:10,p123Risk:true,p123Basis:true,p123Sweet:true,p123ND:true,p123Fat:true,trans:.2,...o}), hold123=o=>check123(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold123({}),JSON.stringify(check123({}).issues))
for(let x of [{p123Id:false},{p123Panel:false},{p123Lab:false},{p123Label:false},{p123Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p123SO:10},{p123Tol:false},{p123Other:true},{p123LS:true,p123Proof:true,sodium:121},{p123Free:true,p123Proof:true},{p123FH:true,p123Proof:true},{p123FS:true},{p123Cu:30.0001},{p123As:4.0001},{p123Sn:250.0001},{p123Cd:1.5001},{p123Hg:1.0001},{p123Me:0.2501},{p123Mel:2.5001},{p123Pb:2.5001},{p123Ben:1000.0001},{p123DAT:500.0001},{p123DM:250.0001},{p123ED:35.0001},{p123Ste:200.0001},{p123Ash:3.49},{p123Ash:8.01},{p123Ac:2.51},{p123Ext:54.99},{p123Ext:101},{p123Oil:1.01},{p123Wrong:true},{p123Risk:false},{p123ND:false},{p123Sweet:false},{p123Basis:false},{p123Af:21},{p123B1:11},{p123Omit:true},{trans:.201},{added:1.01}])assert(hold123(x),JSON.stringify(x))

const plain123={p123Single:true,p123Omit:true,p123Oil:0,p123Sug:0,p123Ben:0,p123DAT:0,p123ED:0,p123DM:0,p123Ste:0,added:0,kcal:null,p123Panel:false}
for(const q of [{p123SO:10,p123Sul:true},{p123LS:true,p123Proof:true,sodium:120},{p123FS:true,p123Proof:true},plain123,{p123Ash:8},{p123Free:true,p123Proof:true,added:.5,sugar:.5}])assert(!hold123(q),JSON.stringify(check123(q).issues))
for(const q of [{p123Single:false},{p123FS:true},{p123Ste:1},{p123Sug:.1},{p123Poly:true}])assert(hold123({...plain123,...q}))

console.log('123 Roasted chicory â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[123-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 123 Â·'))
 assert(g.tableRows().length===rows[123-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,32)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p123\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [123,123-1,123]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==123,e.name)
 }
 form.elements=[]
 console.log('123 product fields verified',names.length)
}



const check124=o=>calc('Chilli Sauce',{...sample,p124Panel:true,p124Label:true,p124Lab:true,p124Use:true,p124Id:true,p124SO:0,p124Tol:true,p124Cu:30,p124As:1.1,p124Sn:250,p124Cd:1.5,p124Hg:1,p124Me:0.25,p124Mel:2.5,p124Pb:2.5,p124Ace:1000,p124Asp:350,p124BHA:200,p124BHT:100,p124Ben:1000,p124C3:50000,p124C4:30000,p124Gu:600,p124Para:1000,p124PG:200,p124Sac:160,p124Sulf:300,p124Suc:450,p124Gly:10000,p124TB:200,p124PGA:200,p124Asc:500,p124ED:75,p124Ste:350,p124Lau:200,p124Neo:70,p124Ph:2200,p124Pol:5000,p124Sor:1000,p124YM1:1000,p124YM2:100,p124YM3:100,p124YM4:100,p124YM5:100,p124EN1:1000,p124EN2:1000,p124EN3:100,p124EN4:100,p124EN5:100,p124ST1:100,p124ST2:10,p124ST3:10,p124ST4:10,p124ST5:10,p124Rigid:true,p124Acid:true,p124TSS:8,p124Ac:1,p124Fill:90,p124Cap:100,p124Salt:0,p124Na:80,p124Fresh:true,p124Dry:true,p124FreshR:2,p124DryR:20,p124IA:30,p124IB:15,p124Af:20,p124B1:10,p124Mace:true,p124Saf:10,p124Basis:true,p124Mix:true,p124Warn:true,p124Unit:true,p124Hyg:true,p124Safe:true,p124Sulf:0,p124Ben:500,p124Sor:500,p124Para:0,p124BHA:100,p124BHT:50,p124PG:0,p124TB:0,...o}), hold124=o=>check124(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold124({}),JSON.stringify(check124({}).issues))
for(let x of [{p124Id:false},{p124Panel:false},{p124Lab:false},{p124Label:false},{p124Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p124SO:10},{p124Tol:false},{p124Other:true},{p124LS:true,p124Proof:true,sodium:121},{p124Free:true,p124Proof:true},{p124FH:true,p124Proof:true},{p124FS:true},{p124Cu:30.0001},{p124As:1.1001},{p124Sn:250.0001},{p124Cd:1.5001},{p124Hg:1.0001},{p124Me:0.2501},{p124Mel:2.5001},{p124Pb:2.5001},{p124Ace:1000.0001},{p124Asp:350.0001},{p124BHA:200.0001},{p124BHT:100.0001},{p124Ben:1000.0001},{p124C3:50000.0001},{p124C4:30000.0001},{p124Gu:600.0001},{p124Para:1000.0001},{p124PG:200.0001},{p124Sac:160.0001},{p124Sulf:300.0001},{p124Suc:450.0001},{p124Gly:10000.0001},{p124TB:200.0001},{p124PGA:200.0001},{p124Asc:500.0001},{p124ED:75.0001},{p124Ste:350.0001},{p124Lau:200.0001},{p124Neo:70.0001},{p124Ph:2200.0001},{p124Pol:5000.0001},{p124Sor:1000.0001},{p124YM1:1001},{p124YM5:101},{p124YM5:null},{p124EN1:1001},{p124EN5:101},{p124EN5:null},{p124ST1:101},{p124ST5:11},{p124ST5:null},{p124Bad:true},{p124TSS:7.99},{p124Ac:.99},{p124Fill:89.99},{p124Fill:101},{p124Na:79},{p124Ben:501},{p124BHT:51},{p124FreshR:2.01},{p124DryR:20.01},{p124Af:21},{p124IA:31},{p124B1:11},{p124IB:16},{p124Saf:11},{p124Unit:false},{p124Hyg:false},{p124Safe:false},{p124Heat:true},{p124Warn:false},{p124Mix:false},{p124Omit:true}])assert(hold124(x),JSON.stringify(x))

const heat124={p124Acid:false,p124Heat:true,p124AP1:1000,p124AP2:100,p124AP3:0,p124AP4:0,p124AP5:100,p124YM1:100,p124YM2:50,p124YM3:50,p124YM4:50,p124YM5:50}
const ret124={...heat124,p124Heat:false,p124Ret:true,p124RetDoc:true,p124SRC:true,p124AP1:50,p124AP2:50,p124AP5:50}
for(const q of [heat124,ret124,{p124Ben:1000,p124Sor:0},{p124Ben:0,p124Sor:1000},{p124Ben:0,p124Sor:0,p124Para:1000},...['BHA','BHT','PG','TB'].map(k=>({p124BHA:0,p124BHT:0,['p124'+k]:k==='BHT'?100:200})),{...ret124,p124Liquid:true},{p124Rigid:false,p124Flex:true,p124Fill:null},{p124Fer:true,p124YM1:null},{p124SO:300,p124Sul:true,p124Ben:0,p124Sor:0,p124Sulf:300},{p124LS:true,p124Proof:true,sodium:120,p124Na:120},{p124Salt:.1,p124Na:80-100*22.99/58.44}])assert(!hold124(q),JSON.stringify(check124(q).issues))
for(const q of [{...heat124,p124AP2:101},{...heat124,p124YM2:51},{...ret124,p124AP1:51},{...ret124,p124SRC:false},{...ret124,p124RetDoc:false}])assert(hold124(q))
for(const date of ['2026-12-15','2026-12-17'])assert.equal(c.PMSVTestingPlan.entries(rows[123][13],date)[0].form,'Chilli Sauce')

console.log('124 Chilli Sauce â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[124-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 124 Â·'))
 assert(g.tableRows().length===rows[124-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,75)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p124\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [124,124-1,124]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==124,e.name)
 }
 form.elements=[]
 console.log('124 product fields verified',names.length)
}



const check125=o=>calc('Chilli spice',{...sample,p125Panel:true,p125Label:true,p125Lab:true,p125Use:true,p125Id:true,p125SO:0,p125Tol:true,p125Af:30,p125B1:15,p125Cu:30,p125As:5,p125Sn:250,p125Cd:1.5,p125Hg:1,p125Me:0.25,p125Mel:2.5,p125Pb:10,p125Water:11,p125Ash:8,p125HCl:1.3,p125R51:20,p125R52:2,p125R53:10,p125R54:20,p125R55:50,p125R56:20,p125R57:6,p125R58:0.5,p125R59:5,p125R60:0.5,p125R61:0.5,p125R62:10,p125R63:0.1,p125R64:5,p125R65:10,p125R66:10,p125R67:10,p125R68:5,p125R69:10,p125R70:0.1,p125R71:0.2,p125R72:0.1,p125R73:5,p125R74:0.1,p125R75:3,p125R76:0.1,p125R77:1.5,p125R78:0.5,p125R79:0.5,p125R80:0.2,p125R81:0.5,p125R82:0.1,p125R83:2,p125R84:2,p125R85:0.1,p125R86:20,p125R87:0.5,p125R88:0.5,p125R89:20,p125R90:20,p125R91:0.5,p125R92:0.2,p125R93:0.2,p125R94:2,p125R95:0.1,p125R96:1,p125R97:4,p125R98:0.2,p125R99:0.1,p125R100:5,p125R101:4,p125R102:4,p125R103:2,p125R104:3,p125R105:0.5,p125R106:20,p125R107:0.5,p125A0:500,p125A1:2000,p125A2:200,p125A3:200,p125A4:70,p125A5:32,p125A6:200,p125A7:1000,p125A8:200,p125A9:2000,p125A10:150,p125A0:0,p125A1:0,p125A2:0,p125A3:0,p125A4:0,p125A5:0,p125A6:0,p125A7:0,p125A8:0,p125A9:0,p125A10:0,p125Aid:true,ethanol:0,organic:0,erythritol:0,polyols:0,kcal:238,added:0,animal:false,chol:0,p125Powder:true,p125Basis:true,p125Residue:true,p125Crude:30,p125Ether:12,p125Oil:0,p125B0U0:1000000,p125B0U1:1000000,p125B0U2:1000000,p125B0U3:10000000,p125B0U4:10000000,p125B1U0:10000,p125B1U1:10000,p125B1U2:10000,p125B1U3:100000,p125B1U4:100000,p125B2U0:100,p125B2U1:100,p125B2U2:100,p125B2U3:1000,p125B2U4:1000,p125B3U0:100,p125B3U1:100,p125B3U2:100,p125B3U3:1000,p125B3U4:1000,p125B4U0:100,p125B4U1:100,p125B4U2:100,p125B4U3:1000,p125B4U4:1000,p125B5U0:1000,p125B5U1:1000,p125B5U2:1000,p125B5U3:10000,p125B5U4:10000,p125Sal:true,p125Stage:true,...o}), hold125=o=>check125(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold125({}),JSON.stringify(check125({}).issues))
for(let x of [{p125Id:false},{p125Panel:false},{p125Lab:false},{p125Label:false},{p125Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p125SO:10},{p125Tol:false},{p125Other:true},{p125LS:true,p125Proof:true,sodium:121},{p125Free:true,p125Proof:true},{p125FH:true,p125Proof:true},{p125FS:true},{p125Af:30.0001},{p125B1:15.0001},{p125Cu:30.0001},{p125As:5.0001},{p125Sn:250.0001},{p125Cd:1.5001},{p125Hg:1.0001},{p125Me:0.2501},{p125Mel:2.5001},{p125Pb:10.0001},{p125Water:11.0001},{p125Ash:8.0001},{p125HCl:1.3001},{p125R51:20.0001},{p125R52:2.0001},{p125R53:10.0001},{p125R54:20.0001},{p125R55:50.0001},{p125R56:20.0001},{p125R57:6.0001},{p125R58:0.5001},{p125R59:5.0001},{p125R60:0.5001},{p125R61:0.5001},{p125R62:10.0001},{p125R63:0.10010000000000001},{p125R64:5.0001},{p125R65:10.0001},{p125R66:10.0001},{p125R67:10.0001},{p125R68:5.0001},{p125R69:10.0001},{p125R70:0.10010000000000001},{p125R71:0.2001},{p125R72:0.10010000000000001},{p125R73:5.0001},{p125R74:0.10010000000000001},{p125R75:3.0001},{p125R76:0.10010000000000001},{p125R77:1.5001},{p125R78:0.5001},{p125R79:0.5001},{p125R80:0.2001},{p125R81:0.5001},{p125R82:0.10010000000000001},{p125R83:2.0001},{p125R84:2.0001},{p125R85:0.10010000000000001},{p125R86:20.0001},{p125R87:0.5001},{p125R88:0.5001},{p125R89:20.0001},{p125R90:20.0001},{p125R91:0.5001},{p125R92:0.2001},{p125R93:0.2001},{p125R94:2.0001},{p125R95:0.10010000000000001},{p125R96:1.0001},{p125R97:4.0001},{p125R98:0.2001},{p125R99:0.10010000000000001},{p125R100:5.0001},{p125R101:4.0001},{p125R102:4.0001},{p125R103:2.0001},{p125R104:3.0001},{p125R105:0.5001},{p125R106:20.0001},{p125R107:0.5001},{p125A0:500.0001},{p125A1:2000.0001},{p125A2:200.0001},{p125A3:200.0001},{p125A4:70.0001},{p125A5:32.0001},{p125A6:200.0001},{p125A7:1000.0001},{p125A8:200.0001},{p125A9:2000.0001},{p125A10:150.0001},{p125B0U0:1000001},{p125B0U4:10000001},{p125B0U2:null},{p125B1U0:10001},{p125B1U4:100001},{p125B1U2:null},{p125B2U0:101},{p125B2U4:1001},{p125B2U2:null},{p125B3U0:101},{p125B3U4:1001},{p125B3U2:null},{p125B4U0:101},{p125B4U4:1001},{p125B4U2:null},{p125B5U0:1001},{p125B5U4:10001},{p125B5U2:null},{p125Sal:false},{p125Stage:false},{p125Aid:false},{p125Whole:true},{p125Powder:false},{p125Bad:true},{p125Crude:30.1},{p125Ether:11.99},{p125Oil:1},{p125Residue:false},{p125Basis:false},{p125R59:null},{p125R67:-1},{p125Af:14},{p125Hg:.2},{p125Ash:1},{p125Org:true},{p125Add:true},{added:1},{animal:true},{p125Omit:true}])assert(hold125(x),JSON.stringify(x))

const pods125={p125Whole:true,p125Powder:false,p125Ext:1,p125Inorg:.02,p125Dam:1,p125Unripe:2,p125Broken:5,p125Crude:null,p125Ether:null}
const oil125={oil:true,p125Oil:2,p125OilProof:true,p125OilAf:15,p125OilB:10,trans:.2}
const omit125={p125Omit:true,p125ExProof:true,p125Panel:false,kcal:null}
const org125={p125Org:true,p125Doc:true,p125LOQ:.01,p125R51:1}
for(const q of [{p125SO:10,p125Sul:true},{p125LS:true,p125Proof:true,sodium:120},{p125FS:true,p125Proof:true},pods125,{...pods125,p125Ext:0,p125Inorg:0},oil125,omit125,{...oil125,...omit125},org125,{...org125,p125LOQ:2,p125R51:2},{p125No:true,p125Proof:true}])assert(!hold125(q),JSON.stringify(check125(q).issues))
for(const q of [{p125Ext:1.01},{p125Inorg:.02001},{p125Ext:.5},{p125Dam:1.01},{p125Dam:null},{p125Unripe:2.01},{p125Broken:5.01},oil125])assert(hold125({...pods125,...q}))
for(const q of [{p125Oil:2.01},{p125OilProof:false},{p125OilAf:16},{p125OilB:11},{trans:.201},{...omit125,sat:null}])assert(hold125({...oil125,...q}))
for(const q of [{...org125,p125R51:1.001},{...omit125,p125FS:true,p125Proof:true},{...omit125,voluntary:true}])assert(hold125(q))
for(let i=0;i<11;i++){
 const max=[500,2000,200,200,70,32,200,1000,200,2000,150][i]
 const evaluate=v=>check125({['p125A'+i]:v,p125SO:150,p125Sul:true}).issues
 assert(!evaluate(max).some(t=>t.includes('exceeds')))
 assert(evaluate(max).some(t=>t.includes('individual additive')))
 assert(evaluate(max+.01).some(t=>t.includes('exceeds')))
}
assert(check125({p125A2:100,p125A8:101}).issues.some(t=>t.includes('note 130')))
assert(!check125({p125A2:100,p125A8:100}).issues.some(t=>t.includes('note 130')))

console.log('125 Chilli spice â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[125-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 125 Â·'))
 assert(g.tableRows().length===rows[125-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,110)
 assert(c.PMSVProductReviews.completed(id,'2026-12-17'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p125\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [125,125-1,125]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==125,e.name)
 }
 form.elements=[]
 console.log('125 product fields verified',names.length)
}



const check126=o=>calc('Chocolate review',{...sample,p126Panel:true,p126Label:true,p126Lab:true,p126Use:true,p126Id:true,p126SO:0,p126Tol:true,p126Cu:30,p126As:1.1,p126Sn:250,p126Cd:1.5,p126Hg:1,p126Me:0.25,p126Mel:2.5,p126Pb:2.5,p126A0:500,p126A1:2000,p126A2:10,p126A3:2000,p126A4:200,p126A5:1000,p126A6:100,p126A7:200,p126A8:100,p126A10:3000,p126A12:100,p126A13:200,p126A14:200,p126A15:200,p126A16:100,p126A17:700,p126A18:100,p126A20:100,p126A21:50000,p126A22:50000,p126A23:100,p126A25:100,p126A26:50,p126A27:100,p126A28:200,p126A29:1000,p126A31:100,p126A32:300,p126A33:2500,p126A34:100,p126A35:5000,p126A36:100,p126A37:300,p126A38:500,p126A39:50,p126A41:100,p126A42:800,p126A43:100,p126A44:1500,p126A45:2000,p126A46:5000,p126A47:10000,p126A49:3000,p126A50:350,p126A51:750,p126A0:0,p126A1:0,p126A2:0,p126A3:0,p126A4:0,p126A5:0,p126A6:0,p126A7:0,p126A8:0,p126A9:0,p126A10:0,p126A11:0,p126A12:0,p126A13:0,p126A14:0,p126A15:0,p126A16:0,p126A17:0,p126A18:0,p126A19:0,p126A20:0,p126A21:0,p126A22:0,p126A23:0,p126A24:0,p126A25:0,p126A26:0,p126A27:0,p126A28:0,p126A29:0,p126A30:0,p126A31:0,p126A32:0,p126A33:0,p126A34:0,p126A35:0,p126A36:0,p126A37:0,p126A38:0,p126A39:0,p126A40:0,p126A41:0,p126A42:0,p126A43:0,p126A44:0,p126A45:0,p126A46:0,p126A47:0,p126A48:0,p126A49:0,p126A50:0,p126A51:0,p126A52:0,p126Water:2,fat:25,kcal:390,p126Type:1,p126Style:2,p126Choc:60,p126Incl:10,p126OtherFood:40,p126Veg:3,oil:true,p126CBE:true,p126Dry:25,p126Milk:2,p126MS:10.5,p126Coc:2.5,p126Ash:.2,p126Sug:10,p126Iso:5,p126Dex:0,p126Sorb:0,p126Warnings:true,p126Bases:true,p126Haz:true,p126Centre:true,p126Dairy:true,p126MilkOK:true,p126Mix:true,p126Af:20,p126B1:10,p126Mace:true,p126Saf:10,p126Em:0,p126A46:5000,p126A47:10000,p126A29:500,p126A44:750,trans:.5,...o}), hold126=o=>check126(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold126({}),JSON.stringify(check126({}).issues))
for(let x of [{p126Id:false},{p126Panel:false},{p126Lab:false},{p126Label:false},{p126Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p126SO:10},{p126Tol:false},{p126Other:true},{p126LS:true,p126Proof:true,sodium:121},{p126Free:true,p126Proof:true},{p126FH:true,p126Proof:true},{p126FS:true},{p126Cu:30.0001},{p126As:1.1001},{p126Sn:250.0001},{p126Cd:1.5001},{p126Hg:1.0001},{p126Me:0.2501},{p126Mel:2.5001},{p126Pb:2.5001},{p126A0:500.0001},{p126A1:2000.0001},{p126A2:10.0001},{p126A3:2000.0001},{p126A4:200.0001},{p126A5:1000.0001},{p126A6:100.0001},{p126A7:200.0001},{p126A8:100.0001},{p126A10:3000.0001},{p126A12:100.0001},{p126A13:200.0001},{p126A14:200.0001},{p126A15:200.0001},{p126A16:100.0001},{p126A17:700.0001},{p126A18:100.0001},{p126A20:100.0001},{p126A21:50000.0001},{p126A22:50000.0001},{p126A23:100.0001},{p126A25:100.0001},{p126A26:50.0001},{p126A27:100.0001},{p126A28:200.0001},{p126A29:1000.0001},{p126A31:100.0001},{p126A32:300.0001},{p126A33:2500.0001},{p126A34:100.0001},{p126A35:5000.0001},{p126A36:100.0001},{p126A37:300.0001},{p126A38:500.0001},{p126A39:50.0001},{p126A41:100.0001},{p126A42:800.0001},{p126A43:100.0001},{p126A44:1500.0001},{p126A45:2000.0001},{p126A46:5000.0001},{p126A47:10000.0001},{p126A49:3000.0001},{p126A50:350.0001},{p126A51:750.0001},{p126Type:0},{p126Style:4},{p126Choc:59.99},{p126Incl:9.99},{p126Veg:3.01},{p126CBE:false},{p126OtherFood:41},{p126Dry:24.99},{p126Milk:1.99},{p126Coc:2.49},{p126MS:10.49},{p126Ash:.201},{p126Iso:5.01},{p126Warnings:false},{p126Bases:false},{p126Haz:false},{p126MilkOK:false},{p126Centre:false},{p126Af:21},{p126B1:11},{p126Saf:11},{p126Em:1},{p126A44:751},{p126A13:1},{p126A51:1},{p126A8:1},{p126A11:1},{trans:.501},{p126Water:null},{fat:14,kcal:291},{p126Omit:true}])assert(hold126(x),JSON.stringify(x))

const dk126={p126Type:4,p126Coc:12,p126Dry:25,p126CB:21,p126FF:14,p126Tot:35}
const cv126={p126Type:8,p126Dry:31,p126CB:31,p126FF:4,p126Tot:35}
const wh126={p126Type:6,p126A13:100,p126A4:100}
for(const q of [{p126SO:10,p126Sul:true},{p126LS:true,p126Proof:true,sodium:120},{p126FS:true,p126Proof:true},dk126,{...dk126,p126CB:18,p126FF:17},cv126,{...cv126,p126Dry:33,p126CB:32.5,p126FF:2.5},wh126,{p126Type:2},{p126Type:3,p126Coc:12},{p126Type:5,p126Coc:12},{p126Type:7,p126MS:1,p126Coc:3},{p126Type:7,p126MS:9,p126Coc:3},{p126Style:1,p126Choc:25},{p126Style:3,p126Choc:25},{p126Style:0,p126Choc:100,p126Incl:0,p126OtherFood:0,p126Veg:5,p126Sug:15,fat:24.5,kcal:385.5,trans:.49},{p126A8:100,p126Decor:true},{p126A35:5000,p126A47:0,p126A52:5000}])assert(!hold126(q),JSON.stringify(check126(q).issues))
for(const q of [{...dk126,p126CB:17.99,p126FF:17.01},{...dk126,p126FF:13.99,p126CB:21.01},{...cv126,p126CB:30.99,p126FF:4.01},{...cv126,p126CB:32.51,p126Dry:33,p126FF:2.49},{...wh126,p126A4:101},{p126Type:7,p126MS:9.01,p126Coc:3},{p126Type:7,p126MS:.99,p126Coc:3},{p126Type:3,p126Coc:11.99},{p126Style:1,p126Choc:24.99},{p126Style:3,p126Choc:24.99},{p126Iso:0,p126Warnings:false,p126Dex:10}])assert(hold126(q))
assert(!c.PMSVProductReviews.completed(rows[125][13],'2026-12-17'))

console.log('126 Chocolate review â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[126-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 126 Â·'))
 assert(g.tableRows().length===rows[126-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,74)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p126\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [126,126-1,126]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==126,e.name)
 }
 form.elements=[]
 console.log('126 product fields verified',names.length)
}



const check127=o=>calc('Cider',{...sample,p127W0:50.0,p127W1:1.2,p127W2:10.0,p127W3:250.0,p127W4:0.2,p127W5:1.0,p127W6:0.25,p127W7:0.01,p127W8:5.0,p127W9:5.0,p127W10:0.2,p127W11:20.0,p127Ben:1000,p127Car:200,p127C3:1000,p127C4:1000,p127Beta:600,p127Dat:5000,p127DM:250,p127Grape:300,p127Para:200,p127Lys:500,p127Phos:880,p127Sil:10,p127PVP:2,p127Rib:300,p127Sor:500,p127SO:200,p127Mel:2.5,p127Me:0.25,p127Hg:1,p127Sn:250,p127Agar:100,p127HC:5,p127Hyp:1,p127Sugar:20,p127Pat:50,p127Water:70,unit:"ml",density:1,p127ABV:5,p127Dec:5,p127Soft:true,p127Size:200,p127Warn:1.5,p127Id:true,p127Lab:true,p127Use:true,p127Label:true,p127Micro:true,p127Pasteur:true,p127Basis:true,p127ND:true,p127Ben:500,p127Sor:0,p127Para:0,p127SO:100,p127Sul:true,p127WineSul:true,p127Mace:true,p127Saf:10,...o}), hold127=o=>check127(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold127({}),JSON.stringify(check127({}).issues))
for(let x of [{p127W0:50.0001},{p127W1:1.2001},{p127W2:10.0001},{p127W3:250.0001},{p127W4:0.2001},{p127W5:1.0001},{p127W6:0.2501},{p127W7:0.0101},{p127W8:5.0001},{p127W9:5.0001},{p127W10:0.2001},{p127W11:20.0001},{p127Ben:1000.0001},{p127Car:200.0001},{p127C3:1000.0001},{p127C4:1000.0001},{p127Beta:600.0001},{p127Dat:5000.0001},{p127DM:250.0001},{p127Grape:300.0001},{p127Para:200.0001},{p127Lys:500.0001},{p127Phos:880.0001},{p127Sil:10.0001},{p127PVP:2.0001},{p127Rib:300.0001},{p127Sor:500.0001},{p127SO:200.0001},{p127Mel:2.5001},{p127Me:0.2501},{p127Hg:1.0001},{p127Sn:250.0001},{p127Agar:100.0001},{p127HC:5.0001},{p127Hyp:1.0001},{p127Sugar:20.0001},{p127Pat:50.0001},{p127Water:70.0001},{p127ABV:.5,p127Dec:.5},{p127ABV:5.01},{p127Dec:4.49},{p127Hard:true},{p127Soft:false},{p127Size:201},{p127Warn:1.49},{p127Micro:false},{p127Pasteur:false},{p127Animal:true},{p127WineSul:false},{p127Sul:false},{p127Ben:501},{p127ND:false},{p127Can:true},{density:.99},{p127Saf:11},{claim:true},{other:true},{p127Ban:true},{p127Vintage:true,p127WV:84.99},{p127Drink:true,p127Count:1},{showEnergy:true}])assert(hold127(x),JSON.stringify(x))

const hard127={p127Hard:true,p127Soft:false,p127ABV:7,p127Dec:7,p127Ben:0}
const en127={showEnergy:true,p127Energy:true,ethanol:3.945,kcal:275.615}
for(const q of [hard127,{...hard127,p127ABV:9,p127Dec:9},{...hard127,p127ABV:5.01,p127Dec:5.01},{...hard127,p127ABV:6.99,p127Dec:6.99,p127Ben:1000,p127SO:0},{p127ABV:.51,p127Dec:.51},{p127Dec:4.5},{p127Size:201,p127Warn:3},{p127Animal:true,p127Mark:true},{p127SO:10,p127WineSul:false},{p127SO:9.99,p127Sul:false,p127WineSul:false},{p127SO:200,p127Ben:0},{p127Sor:500,p127SO:0,p127Ben:0},{p127Para:200,p127SO:0,p127Ben:0},{p127Can:true,p127Sn:150},{p127Pasteur:false,p127Pres:true},{p127Drink:true,p127Count:.8,p127Vintage:true,p127WV:85},en127])assert(!hold127(q),JSON.stringify(check127(q).issues))
for(const q of [{...hard127,p127ABV:5,p127Dec:5},{...hard127,p127ABV:9.01,p127Dec:9},{...hard127,p127Ben:1},{p127SO:10,p127Sul:false},{p127SO:10.01,p127WineSul:false},{...en127,kcal:275.63},{...en127,ethanol:4}])assert(hold127(q))
assert(!c.PMSVProductReviews.get(rows[126][13]).markup().includes('data-ar-value'))

console.log('127 Cider â€¢ limits, evidence and nutrition tests passed')

{
 const id=rows[127-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 127 Â·'ãŽÊ×¬¢h­µç[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLËLËLKL×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLŽ[ÏO˜Ø[Ê	ÐÚ[›˜[[Ûˆ˜\šÉËË‹‹œØ[\KLŽ[™[YKLŽX™[YKLŽXŽYKLŽ\ÙNYKLŽYYKLŽÓÎŒLŽÛYKLŽYŽŒÌLŽŒNŒMKLŽÝNŒÌLŽ\ÎKLŽÛŽŒLLŽÙŒKKLŽÎŒKLŽYNŒŒKLŽY[Œ‹KLŽØ]\ŽŒL‹LŽ\ÚËLŽÛŒ‹LŽLLLŽLNŒŒLŽLŽŒŒLŽLÎŒŒLŽMÌLŽMNŒÌ‹LŽMŽŒŒLŽMÎŒLLŽNŒŒLŽNNŒŒLŽLLŒMLLŽLŒLŽLNŒLŽLŽŒLŽLÎŒLŽMŒLŽMNŒLŽMŽŒLŽMÎŒLŽNŒLŽNNŒLŽLLŒLŽÚÛNYKLŽ^ŒKLŽ[›Ü™Î‹Œ‹LŽ[NŒKLŽ›Û‹ËLŽÝ›[LŽÛÝNŒLŽŽŽŽLŽ]]YKLŽZYYKLŽ˜\Ú\ÎYKLŽ™\ÚYYNYKLŽ[Z]‹ŒKLŽ˜[˜XÚÎYKLŽ™\Ý[‹ŒKYYŒ[š[X[™˜[ÙKÚÛŒ][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒŒÎLŽŒLŒLLŽŒLNŒLLŽŒLŽŒLLŽŒLÎŒLLŽŒMŒLLŽŒULŒLLŽŒULNŒLLŽŒULŽŒLLŽŒULÎŒLLŽŒUMŒLLŽŒ•LŒLLŽŒ•LNŒLLŽŒ•LŽŒLLŽŒ•LÎŒLLŽŒ•MŒLLŽŒÕLŒLLŽŒÕLNŒLLŽŒÕLŽŒLLŽŒÕLÎŒLLŽŒÕMŒLLŽLŒLLŽLNŒLLŽLŽŒLLŽLÎŒLLŽMŒLLŽULŒLLŽULNŒLLŽULŽŒLLŽULÎŒLLŽUMŒLLŽØ[YKLŽÝYÙNYK‹‹›ßJKÛLŽ[ÏO˜ÚXÚÌLŽ
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLŽ
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLŽ
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLŽY™˜[Ù_KÜLŽ[™[™˜[Ù_KÜLŽXŽ™˜[Ù_KÜLŽX™[™˜[Ù_KÜLŽ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLŽÓÎŒLKÜLŽÛ™˜[Ù_KÜLŽÝ\ŽY_KÜLŽÎYKLŽ›ÛÙŽYKÛÙ][NŒLŒ_KÜLŽœ™YNYKLŽ›ÛÙŽY_KÜLŽ’YKLŽ›ÛÙŽY_KÜLŽ”ÎY_KÜLŽYŽŒÌŒ_KÜLŽŒNŒMKŒ_KÜLŽÝNŒÌŒ_KÜLŽ\ÎKŒ_KÜLŽÛŽŒLŒ_KÜLŽÙŒKL_KÜLŽÎŒKŒ_KÜLŽYNŒŒL_KÜLŽY[Œ‹L_KÜLŽØ]\ŽŒL‹Œ_KÜLŽ\ÚËŒ_KÜLŽÛŒ‹Œ_KÜLŽLLŒ_KÜLŽLNŒŒŒ_KÜLŽLŽŒŒŒ_KÜLŽLÎŒŒŒ_KÜLŽMÌŒ_KÜLŽMNŒÌ‹Œ_KÜLŽMŽŒŒŒ_KÜLŽMÎŒLŒ_KÜLŽNŒŒŒ_KÜLŽNNŒŒŒ_KÜLŽLLŒMLŒ_KÜLŽŒLŒL_KÜLŽŒMŒL_KÜLŽŒLŽ›[KÜLŽŒULŒL_KÜLŽŒUMŒL_KÜLŽŒULŽ›[KÜLŽŒ•LŒL_KÜLŽŒ•MŒL_KÜLŽŒ•LŽ›[KÜLŽŒÕLŒL_KÜLŽŒÕMŒL_KÜLŽŒÕLŽ›[KÜLŽLŒL_KÜLŽMŒL_KÜLŽLŽ›[KÜLŽULŒL_KÜLŽUMŒL_KÜLŽULŽ›[KÜLŽØ[™˜[Ù_KÜLŽÝYÙN™˜[Ù_KÜLŽÚÛN™˜[Ù_KÜLŽÝÙ\ŽY_KÜLŽ^ŒKŒ_KÜLŽ[›Ü™Î‹ŒŒ_KÜLŽ^‹_KÜLŽ[NŒKŒ_KÜLŽ›Û‹ŽN_KÜLŽ›Û›[LŽÝ‹ŽKÜLŽÛÝNŒŒ_KÜLŽŽŽŽ_KÜLŽ˜YY_KÜLŽ]]™˜[Ù_KÜLŽ˜\Ú\Î™˜[Ù_KÜLŽZY™˜[Ù_KÜLŽ™\ÚYYN™˜[Ù_KÜLŽ™\Ý[‹ŒL_KÜLŽ[Z]‹ŒŸKÜLŽÜ™ÎY_KÜLŽYY_KÜLŽYŽŒMKÜLŽÎ‹ŒŸKÜLŽ\ÚŒ_KÜLŽÛZ]Y_KØYYŒ_KØ[š[X[Y_KÛÚ[Y_WJX\ÜÙ\
ÛLŽ

K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝÝÙ\ŒLŽ^ÜLŽÚÛN™˜[ÙKLŽÝÙ\ŽYKLŽXÚÙYYKLŽÝ‹KLŽ›Û›[LŽ^›[LŽ[›Ü™Î›[LŽ[N›[B˜ÛÛœÝÜ™ÌLŽ^ÜLŽÜ™ÎYKLŽÜ™ÓÒÎYKLŽÔN‹Œ‹LŽ™\Ý[‹Œ_B˜ÛÛœÝÛZ]LŽ^ÜLŽÛZ]YKLŽ^›ÛÙŽYKLŽ[™[™˜[ÙKØØ[›[B™›ÜŠÛÛœÝHÙˆÞÜLŽÓÎŒLLŽÝ[Y_KÜLŽÎYKLŽ›ÛÙŽYKÛÙ][NŒLŒKÜLŽ”ÎYKLŽ›ÛÙŽY_KÝÙ\ŒLŽÛZ]LŽÜ™ÌLŽË‹‹›Ü™ÌLŽLŽÔN‹Œ‹LŽ™\Ý[‹ŒŸKÜLŽØ]\ŽŒLŽÛÝNŒÌLŽŽŒLKÜLŽ^ŒLŽ[›Ü™ÎŒKÜLŽ˜[˜XÚÎ™˜[ÙKLŽ[Z]‹ŒËLŽ™\Ý[‹ŒßWJX\ÜÙ\
ZÛLŽ
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLŽ
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹œÝÙ\ŒLŽLŽXÚÙY™˜[Ù_KË‹‹œÝÙ\ŒLŽLŽÝ‹N_KË‹‹œÝÙ\ŒLŽLŽÝ›[LŽ›Û‹ŽKË‹‹›ÛZ]LŽ›Û[\žNY_KË‹‹›ÛZ]LŽLŽ”ÎYKLŽ›ÛÙŽY_KË‹‹›Ü™ÌLŽLŽ™\Ý[‹ŒL_KË‹‹›Ü™ÌLŽLŽÔN›[KÜLŽ^ŒLŽ[›Ü™Î‹Œ_WJX\ÜÙ\
ÛLŽ
JJB™›ÜŠ]OLÚOLNÚJÊÊ^ÂˆÛÛœÝX^VÍLŒŒŒÌÌ‹ŒLŒŒMLVÚWBˆÛÛœÝ]˜[X]O]O˜ÚXÚÌLŽ
ÖÉÜLŽIÊÚWN‹LŽÓÎŒMLLŽÝ[Y_JKš\ÜÝY\Âˆ\ÜÙ\
Y]˜[X]JX^
KœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBˆ\ÜÙ\
]˜[X]JX^
KœÛÛYJOš[˜ÛY\Ê	Ú[™]šYX[Y]]™IÊJJBˆ\ÜÙ\
]˜[X]JX^
ËŒJKœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBŸB˜\ÜÙ\
ÚXÚÌLŽ
ÜLŽLŽŒLLŽNŒL_JKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	Û›ÝHLÌ	ÊJJB˜\ÜÙ\
XÚXÚÌLŽ
ÜLŽLŽŒLLŽNŒLJKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	Û›ÝHLÌ	ÊJJB‚˜ÛÛœÛÛK›ÙÊ	ÌLŽÚ[›˜[[Ûˆ˜\šÈ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLŽLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLŽ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLŽLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝL
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLŽÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLŽLŽLKLŽJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLŽK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLŽ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLŽO[ÏO˜Ø[Ê	ÐÛÝ™\ÉËË‹‹œØ[\KLŽT[™[YKLŽSX™[YKLŽSXŽYKLŽU\ÙNYKLŽRYYKLŽTÓÎŒLŽUÛYKLŽPYŽŒÌLŽPŒNŒMKLŽPÝNŒÌLŽP\ÎKLŽTÛŽŒLLŽPÙŒKKLŽRÎŒKLŽSYNŒŒKLŽSY[Œ‹KLŽPLLLŽPLNŒŒLŽPLŽŒŒLŽPLÎŒŒLŽPMÌLŽPMNŒÌ‹LŽPMŽŒŒLŽPMÎŒLLŽPNŒŒLŽPNNŒŒLŽPLLŒMLLŽPLŒLŽPLNŒLŽPLŽŒLŽPLÎŒLŽPMŒLŽPMNŒLŽPMŽŒLŽPMÎŒLŽPNŒLŽPNNŒLŽPLLŒLŽUÚÛNYKLŽQ^ŒKLŽR[›Ü™Î‹Œ‹LŽUØ]\ŽŒL‹LŽRXYŒ‹LŽQ[NŒ‹LŽU[™Œ‹LŽRÚÚÎŒ‹LŽU›ÛŒMËLŽTŽŽŽLŽP]]YKLŽPZYYKLŽP˜\Ú\ÎYKLŽT™\ÚYYNYKLŽS[Z]‹ŒKLŽQ˜[˜XÚÎYKLŽT™\Ý[‹ŒKYYŒ[š[X[™˜[ÙKÚÛŒ][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒŒÎLŽPŒLŒLLŽPŒLNŒLLŽPŒLŽŒLLŽPŒLÎŒLLŽPŒMŒLLŽPŒULŒLLŽPŒULNŒLLŽPŒULŽŒLLŽPŒULÎŒLLŽPŒUMŒLLŽPŒ•LŒLLŽPŒ•LNŒLLŽPŒ•LŽŒLLŽPŒ•LÎŒLLŽPŒ•MŒLLŽPŒÕLŒLLŽPŒÕLNŒLLŽPŒÕLŽŒLLŽPŒÕLÎŒLLŽPŒÕMŒLLŽPLŒLLŽPLNŒLLŽPLŽŒLLŽPLÎŒLLŽPMŒLLŽPULŒLLŽPULNŒLLŽPULŽŒLLŽPULÎŒLLŽPUMŒLLŽTØ[YKLŽTÝYÙNYK‹‹›ßJKÛLŽO[ÏO˜ÚXÚÌLŽJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLŽJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLŽJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLŽRY™˜[Ù_KÜLŽT[™[™˜[Ù_KÜLŽSXŽ™˜[Ù_KÜLŽSX™[™˜[Ù_KÜLŽU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLŽTÓÎŒLKÜLŽUÛ™˜[Ù_KÜLŽSÝ\ŽY_KÜLŽSÎYKLŽT›ÛÙŽYKÛÙ][NŒLŒ_KÜLŽQœ™YNYKLŽT›ÛÙŽY_KÜLŽQ’YKLŽT›ÛÙŽY_KÜLŽQ”ÎY_KÜLŽPYŽŒÌŒ_KÜLŽPŒNŒMKŒ_KÜLŽPÝNŒÌŒ_KÜLŽP\ÎKŒ_KÜLŽTÛŽŒLŒ_KÜLŽPÙŒKL_KÜLŽRÎŒKŒ_KÜLŽSYNŒŒL_KÜLŽSY[Œ‹L_KÜLŽPLLŒ_KÜLŽPLNŒŒŒ_KÜLŽPLŽŒŒŒ_KÜLŽPLÎŒŒŒ_KÜLŽPMÌŒ_KÜLŽPMNŒÌ‹Œ_KÜLŽPMŽŒŒŒ_KÜLŽPMÎŒLŒ_KÜLŽPNŒŒŒ_KÜLŽPNNŒŒŒ_KÜLŽPLLŒMLŒ_KÜLŽPŒLŒL_KÜLŽPŒMŒL_KÜLŽPŒLŽ›[KÜLŽPŒULŒL_KÜLŽPŒUMŒL_KÜLŽPŒULŽ›[KÜLŽPŒ•LŒL_KÜLŽPŒ•MŒL_KÜLŽPŒ•LŽ›[KÜLŽPŒÕLŒL_KÜLŽPŒÕMŒL_KÜLŽPŒÕLŽ›[KÜLŽPLŒL_KÜLŽPMŒL_KÜLŽPLŽ›[KÜLŽPULŒL_KÜLŽPUMŒL_KÜLŽPULŽ›[KÜLŽTØ[™˜[Ù_KÜLŽTÝYÙN™˜[Ù_KÜLŽUÚÛN™˜[Ù_KÜLŽTÝÙ\ŽY_KÜLŽQ^ŒKŒ_KÜLŽR[›Ü™Î‹ŒŒ_KÜLŽQ^‹_KÜLŽQ[NŒ‹Œ_KÜLŽRXYŒ‹Œ_KÜLŽU[™Œ‹Œ_KÜLŽRÚÚÎŒ‹Œ_KÜLŽU›ÛŒM‹ŽN_KÜLŽU›Û›[KÜLŽUØ]\ŽŒL‹Œ_KÜLŽTŽŽŽ_KÜLŽP˜YY_KÜLŽP]]™˜[Ù_KÜLŽP˜\Ú\Î™˜[Ù_KÜLŽPZY™˜[Ù_KÜLŽT™\ÚYYN™˜[Ù_KÜLŽT™\Ý[‹ŒL_KÜLŽS[Z]‹ŒŸKÜLŽSÜ™ÎY_KÜLŽPYY_KÜLŽPYŽŒMKÜLŽRÎ‹ŒŸKÜLŽSÛZ]Y_KØYYŒ_KØ[š[X[Y_KÛÚ[Y_WJX\ÜÙ\
ÛLŽJ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝÝÙ\ŒLŽO^ÜLŽUÚÛN™˜[ÙKLŽTÝÙ\ŽYKLŽTXÚÙYYKLŽUØ]\ŽŒLLŽP\ÚËLŽRÛ‹KLŽPÜYNŒLËLŽU›ÛŒM‹LŽQ^›[LŽR[›Ü™Î›[LŽQ[N›[LŽRXY›[LŽU[™›[LŽRÚÚÎ›[LŽTŽŽ_B˜ÛÛœÝÜ™ÌLŽO^ÜLŽSÜ™ÎYKLŽSÜ™ÓÒÎYKLŽSÔN‹Œ‹LŽT™\Ý[‹Œ_B˜ÛÛœÝÛZ]LŽO^ÜLŽSÛZ]YKLŽQ^›ÛÙŽYKLŽT[™[™˜[ÙKØØ[›[B™›ÜŠÛÛœÝHÙˆÞÜLŽTÓÎŒLLŽTÝ[Y_KÜLŽSÎYKLŽT›ÛÙŽYKÛÙ][NŒLŒKÜLŽQ”ÎYKLŽT›ÛÙŽY_KÝÙ\ŒLŽKÛZ]LŽKÜ™ÌLŽKË‹‹›Ü™ÌLŽKLŽSÔN‹Œ‹LŽT™\Ý[‹ŒŸKÜLŽUØ]\ŽŒLŽTŽŒLKÜLŽQ^ŒLŽR[›Ü™ÎŒKÜLŽQ˜[˜XÚÎ™˜[ÙKLŽS[Z]‹ŒËLŽT™\Ý[‹ŒßWJX\ÜÙ\
ZÛLŽJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLŽJJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜLŽTXÚÙY™˜[Ù_KÜLŽU›ÛŒMKŽN_KÜLŽUØ]\ŽŒLŒ_KÜLŽP\ÚËŒ_KÜLŽP\Ú‹_KÜLŽPÜYNŒLËŒ_KÜLŽRÛ‹L_KÜLŽPÜYN›[KÜLŽTŽŽKŒ_KÜLŽPLŒ_WJX\ÜÙ\
ÛLŽJË‹‹œÝÙ\ŒLŽK‹‹œ_JJB™›ÜŠÛÛœÝHÙˆÞÜLŽRXY›[KÜLŽQ[N›[KÜLŽR[›Ü™Î›[KÜLŽU[™›[KÜLŽRÚÚÎ›[KÜLŽUØ]\Ž›[KË‹‹›ÛZ]LŽK›Û[\žNY_KË‹‹›ÛZ]LŽKLŽQ”ÎYKLŽT›ÛÙŽY_KË‹‹›Ü™ÌLŽKLŽT™\Ý[‹ŒL_KË‹‹›Ü™ÌLŽKLŽSÔN›[KÜLŽQ^ŒLŽR[›Ü™Î‹Œ_WJX\ÜÙ\
ÛLŽJJJB™›ÜŠ]OLÚOLNÚJÊÊ^ÂˆÛÛœÝX^VÍLŒŒŒÌÌ‹ŒLŒŒMLVÚWBˆÛÛœÝ]˜[X]O]O˜ÚXÚÌLŽJÖÉÜLŽPIÊÚWN‹LŽTÓÎŒMLLŽTÝ[Y_JKš\ÜÝY\Âˆ\ÜÙ\
Y]˜[X]JX^
KœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBˆ\ÜÙ\
]˜[X]JX^
KœÛÛYJOš[˜ÛY\Ê	Ú[™]šYX[Y]]™IÊJJBˆ\ÜÙ\
]˜[X]JX^
ËŒJKœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBŸB˜\ÜÙ\
ÚXÚÌLŽJÜLŽPLŽŒLLŽPNŒL_JKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	Û›ÝHLÌ	ÊJJB˜\ÜÙ\
XÚXÚÌLŽJÜLŽPLŽŒLLŽPNŒLJKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	Û›ÝHLÌ	ÊJJB‚˜ÛÛœÛÛK›ÙÊ	ÌLŽHÛÝ™\È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLŽKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLŽH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLŽKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝLÊBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLŽWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLŽKLŽKLKLŽWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLŽKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLŽH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÌ[ÏO˜Ø[Ê	ÐÛØÛØHÝÙ\‰ËË‹‹œØ[\KLÌ[™[YKLÌX™[YKLÌXŽYKLÌ\ÙNYKLÌYYKLÌÓÎŒLÌÛYKLÌ\ÎŒKŒKLÌÛŽŒLLÌÙŒKKLÌÎŒKLÌYNŒŒKLÌY[Œ‹KLÌØ]\ŽËLÌYYŒŒLÌÚ[ŒLLÌYÚŒŒLÌÎŒŒLÌXÙNŒÍLLÌ\ÜŒÌLÌÛÜŽŒMLLÌÜÎŒLLLÌÛNLLÌØXÎŒLLÌÝXÎŒLLÌÝXÜŽNLÌ\ŽLLÌ\ÝLLÌÔŽLLÌØ™NŒŒLÌYYŒLÌÚ[ŒLÌYÚŒLÌÎŒLÌXÙNŒLÌ[[NŒLÌ\ÜŒLÌÛÜŽŒLÌÜÎŒLÌÛNŒLÌØXÎŒLÌÝXÎŒLÌÝXÜŽŒLÌ\ŽŒLÌ\ÝŒLÌÔŽŒLÌØ™NŒLÌØ]\ŽKLÌ™YÎYKLÌ˜\Ú\ÎYKLÌ[ÎYKLÌZYYKLÌØY™]NYKLÌ]\ŽŒNKLÌ\Ú‹Í‹LÌÎŽKŒL‹LÌÜYNKŒÌ‹LÌŽŒËŽLÌÝNM‹ËLÌ˜NŒLLÌ˜PYÌLÌ\ØÎŒLÌ™[ŽŒ[š[X[™˜[ÙKÚÛŒYYŒÝYØ\ŽŒK˜]ŒNK][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒÌNK‹‹›ßJKÛLÌ[ÏO˜ÚXÚÌLÌ
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÌ
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÌ
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÌY™˜[Ù_KÜLÌ[™[™˜[Ù_KÜLÌXŽ™˜[Ù_KÜLÌX™[™˜[Ù_KÜLÌ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÌÓÎŒLKÜLÌÛ™˜[Ù_KÜLÌÝ\ŽY_KÜLÌÎYKLÌ›ÛÙŽYKÛÙ][NŒLŒ_KÜLÌœ™YNYKLÌ›ÛÙŽY_KÜLÌ’YKLÌ›ÛÙŽY_KÜLÌ”ÎY_KÜLÌ\ÎŒKŒL_KÜLÌÛŽŒLŒ_KÜLÌÙŒKL_KÜLÌÎŒKŒ_KÜLÌYNŒŒL_KÜLÌY[Œ‹L_KÜLÌØ]\ŽËŒ_KÜLÌYYŒŒŒ_KÜLÌÚ[ŒLŒ_KÜLÌYÚŒŒŒ_KÜLÌÎŒŒŒ_KÜLÌXÙNŒÍLŒ_KÜLÌ\ÜŒÌŒ_KÜLÌÛÜŽŒMLŒ_KÜLÌÜÎŒLLŒ_KÜLÌÛNLŒ_KÜLÌØXÎŒLŒ_KÜLÌÝXÎŒLŒ_KÜLÌÝXÜŽNŒ_KÜLÌ\ŽLŒ_KÜLÌ\ÝLŒ_KÜLÌÔŽLŒ_KÜLÌØ™NŒŒŒ_KÜLÌ]\ŽŒNŽN_KÜLÌ]\ŽŒNKŒ_KÜLÌYY˜]Y_KÜLÌ™YÎ™˜[Ù_KÜLÌŽŒËŽ_KÜLÌÝNM‹Ì_KÜLÌ\Ú‹ÍŒ_KÜLÌÎŽKŒLŒ_KÜLÌÜYNKŒÌŒ_KÜLÌÝN›[KÜLÌØ]\Ž›[KÜLÌ˜\Ú\Î™˜[Ù_KÜLÌØY™]N™˜[Ù_KÜLÌ[Î™˜[Ù_KÜLÌZY™˜[Ù_KÜLÌYY_KÜLÌ™[Ž‹Œ_KÜLÌ\ØÎ‹Œ_KÜLÌ[[N‹Œ_KÜLÌ˜PYÌ_KÜLÌÛZ]Y_KØYYŒ_KØ[š[X[Y_WJX\ÜÙ\
ÛLÌ

K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝYY][LLÌ^ÜLÌ™YÎ™˜[ÙKLÌYY˜]Y_B˜ÛÛœÝ[ŒLÌ^Ë‹‹›YY][LLÌLÌ]\ŽŽKK˜]ŽKKØØ[ŒŒÌË_B˜ÛÛœÝÝÌLÌ^Ë‹‹[ŒLÌLÌYY˜]™˜[ÙKLÌÝÑ˜]Y_B™›ÜŠÛÛœÝHÙˆÛYY][LLÌ[ŒLÌÝÌLÌÜLÌÎYKLÌ›ÛÙŽYKÛÙ][NŒLŒLÌ˜PYŒLLKÜLÌ›ÎYKLÌ›ÛÙŽY_KÜLÌ”ÎYKLÌ›ÛÙŽY_KÜLÌØ]\ŽËLÌ]\ŽŒN‹˜]ŒN‹ØØ[ŒÌMKLÌŽŒËÌ‹LÌÝNM‹ŽNLÌ\Ú‹ÍLÌÎŽŽLŽLÌÜYNKŒŒWJX\ÜÙ\
ZÛLÌ
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÌ
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹[ŒLÌLÌ]\ŽŽK_KË‹‹›ÝÌLÌLÌ]\ŽŽKLK˜]ŽKLKØØ[ŒŒÌËN_KË‹‹›YY][LLÌLÌ]\ŽŒNKŒK˜]ŒNKŒKØØ[ŒÌNKŒ_KÙ˜]ŽM_KÜLÌÎYKLÌ›ÛÙŽYKÛÙ][NŒLŒKLÌ˜PYŒLL_WJX\ÜÙ\
ÛLÌ
JJB™›ÜŠÛÛœÝÚËWHÙˆØš™XÝ™[šY\ÊÈœLÌYYŽˆŒœLÌÚ[ŽˆLœLÌYÚŽˆŒœLÌÈŽˆŒœLÌXÙHŽˆÍLœLÌ\ÜŽˆÌœLÌÛÜˆŽˆMLœLÌÜÈŽˆLLœLÌÛHŽˆLœLÌØXÈŽˆLœLÌÝXÈŽˆLœLÌÝXÜˆŽˆNœLÌ\ˆŽˆLœLÌ\ÝŽˆLœLÌÔˆŽˆLœLÌØ™HŽˆŒJJ^ÂˆÛÛœÝ]]O˜ÚXÚÌLÌ
ÖÚ×NŸJKš\ÜÝY\Âˆ\ÜÙ\
X]
JKœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBˆ\ÜÙ\
]
JKœÛÛYJOš[˜ÛY\Ê	Ô™Y™\ˆ[Y][ÛœÉÊJJBˆ\ÜÙ\
]
JËŒJKœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBŸBžÂ˜ÛÛœÝØÜš\XÛÙK™š[™
Ož‹š[˜ÛY\Ê˜ÛÛœÝYØÝ[Y[™Ù][[Y[žRY
	Ü\Ý‹\ŒÌŒ\LÌ	ÊHŠJB˜ÛÛœÝšY[Ï^ßK^Ü]Y\žTÙ[XÝÜŽšÏO™šY[ÖÚ×OÏÏ^Ý˜[YN‰ÉßK]Y\žTÙ[XÝÜ[Š
OO–×KY]™[\Ý[™\Š
^ß_B˜ÛÛœÝ[J
OO›™]È[˜Ý[ÛŠ	ÙØÝ[Y[	ËØÜš\
JÙÙ][[Y[žRYŠ
OOœJBœ[Š
B™›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\ÊÛ[ÎK˜]ŒNKŽŒËŽÝNM‹ËÜ˜YN‰Ô™YÝ[\‰ßJJYšY[ÖÉÈÜLÌ	ÊÚ×K˜[YOTÝš[™ÊŠBœ[Š
B™›ÜŠÛÛœÝÈÙˆÉÜ‰Ë	ØÝI×JX\ÜÙ\
šY[ÖÉÈÜLÌ	ÊÚÊÉÛÝ]	×K^ÛÛ[š[˜ÛY\Ê	ÔTÔÈÐÔ‘QS‰ÊJB™šY[ÖÉÈÜLÌ‰×K˜[YOIÌËŽIÂœ[Š
B˜\ÜÙ\
šY[ÖÉÈÜLÌ›Ý]	×K^ÛÛ[š[˜ÛY\Ê	ÑRS	ÊJB˜\ÜÙ\
[š[˜ÛY\Ê	Ù]KZOHH[Ý“XYÝŒ8 $ÈOÝ›YËÚÙÈžH˜]Yœ™YIÊJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌLÌÛØÛØHÝÙ\ˆ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÌLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÌ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÌLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝN
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÌÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÌLÌLKLÌJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÌK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÌ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÌO[ÏO˜Ø[Ê	ÐÛØÛÛ]Ü™X[IËË‹‹œØ[\KLÌT[™[YKLÌSX™[YKLÌSXŽYKLÌU\ÙNYKLÌRYYKLÌTÓÎŒLÌUÛYKLÌPÝNŒÌLÌP\ÎŒKŒKLÌTÛŽŒLLÌPÙŒKKLÌRÎŒKLÌSYNŒŒKLÌSY[Œ‹KLÌTŽŒ‹KLÌPXÙNŒLÌT™YŒLÌTØ[ŒLÌP\ÜŒLÌP™[ŽŒLÌP›YNŒLÌPØ\ŽŒLÌPÚŒLÌPÎŒLÌRRRNŒLÌRUŽŒLÌQ]ŒLÌQÜ™Y[ŽŒLÌQÜ˜\NŒLÌT\˜NŒLÌR[™ŒLÌS™[ÎŒLÌTÜÎŒLÌTÛÜŽŒLÌTÛ˜ÙNŒLÌTÎŒLÌTšXŽŒLÌTØXÎŒLÌTÝNŒLÌTÝXÎŒLÌTÝ[ŽŒLÌQ\ÝŒLÌPTNŒLLÌPTŽŒLLÌPTÎŒLLÌPTŒLLÌPTNŒLLÌVSLNŒLLÌVSLŽLLÌVSLÎLLÌVSMLLÌVSMNL›ÝZ[ŽŒKØ\˜ŽŒË˜]ŒŒYYŒÝYØ\ŽŒ‹Ø]ŒN˜[œÎŒ]Y˜NŒKY˜N‹KÛYYØLÎŒÛYYØMŽŒ[š[X[™˜[ÙKÚÛŒšXœ™N‹KÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒØØ[ŒNMËÛÙ][NŽLÌPÜ™X[NYKLÌS[ÎÍ‹LÌUÎŒKLÌTÓ‘ŽKLÌTKŽKLÌTÙX[YKLÌQš[ŽLLÌPØ\ŒLLÌRX]YKLÌRYÎYKLÌTØY™NYKLÌTÝÜ˜YÙNYKLÌT™\ÚYX[YKLÌP˜\Ú\ÎYKLÌU\Ù\ÎYK‹‹›ßJKÛLÌO[ÏO˜ÚXÚÌLÌJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÌJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÌJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÌRY™˜[Ù_KÜLÌT[™[™˜[Ù_KÜLÌSXŽ™˜[Ù_KÜLÌSX™[™˜[Ù_KÜLÌU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÌTÓÎŒLKÜLÌUÛ™˜[Ù_KÜLÌSÝ\ŽY_KÜLÌSÎYKLÌT›ÛÙŽYKÛÙ][NŒLŒ_KÜLÌQœ™YNYKLÌT›ÛÙŽY_KÜLÌQ’YKLÌT›ÛÙŽY_KÜLÌQ”ÎY_KÜLÌPÝNŒÌŒ_KÜLÌP\ÎŒKŒL_KÜLÌTÛŽŒLŒ_KÜLÌPÙŒKL_KÜLÌRÎŒKŒ_KÜLÌSYNŒŒL_KÜLÌSY[Œ‹L_KÜLÌTŽŒ‹L_KÜLÌPXÙNŒÍLŒ_KÜLÌT™YŒLŒ_KÜLÌTØ[ŒÍLŒ_KÜLÌP\ÜŒLŒ_KÜLÌP™[ŽŒLŒ_KÜLÌP›YNŒLŒ_KÜLÌPØ\ŽŒLŒ_KÜLÌPÚŒLŒ_KÜLÌPÎŒLŒ_KÜLÌRRRNÍLŒ_KÜLÌRUŽÍLŒ_KÜLÌQ]ŒLŒ_KÜLÌQÜ™Y[ŽŒLŒ_KÜLÌQÜ˜\NLŒ_KÜLÌT\˜NŽŒ_KÜLÌR[™ŒLŒ_KÜLÌS™[ÎŒLŒ_KÜLÌTÜÎŒÍLŒ_KÜLÌTÛÜŽŒLŒ_KÜLÌTÛ˜ÙNLŒ_KÜLÌTÎŒ_KÜLÌTšXŽŒÌŒ_KÜLÌTØXÎŒŒŒ_KÜLÌTÝNŒÌÌŒ_KÜLÌTÝXÎŒ_KÜLÌTÝ[ŽŒLŒ_KÜLÌQ\ÝŒMLŒ_KÜLÌPTNŒL_KÜLÌPTNŒL_KÜLÌPTN›[KÜLÌVSLNŒL_KÜLÌVSMNL_KÜLÌVSMN›[KÜLÌPÜ™X[N™˜[Ù_KÜLÌPÛÛ˜ÎY_KÜLÌS[ÎÍŒ_KÜLÌUÎŒKŒÎ_KÜLÌTÓ‘ŽKŒÎ_KÜLÌTÓ‘ŽK_KÜLÌUÎŒÍËŒÍKLÌS[ÎŒ‹KLÌTÓ‘ŽŒMËŒÍ_KÜLÌTKŽ_KÜLÌTÙX[™˜[Ù_KÜLÌPØ\ŒKÜLÌQš[ŽKŽN_KÜLÌQš[ŒL_KÜLÌPØ\ÙNY_KÜLÌPØ\ÙNYKLÌSZ[ÎYKLÌU™YØ[ŽYKLÌT›ÛÙŽYKLÌU‘ØÎY_KÜLÌPØ\ÙNYKLÌSZ[ÎYKLÌQZ\žQœ™YNYKLÌT›ÛÙŽY_KÜLÌU™YØ[ŽYKLÌT›ÛÙŽY_KÜLÌUÚX]Y_KÜLÌUÚX]YKLÌQ^Ù\[ÛŽYKLÌP\ÜÙ\ÜÙYYKLÌQÛ][ŽŒŒŒ_KÜLÌRX]™˜[Ù_KÜLÌTÝÜ˜YÙN™˜[Ù_KÜLÌTØY™N™˜[Ù_KÜLÌRYÎ™˜[Ù_KÜLÌT™]Y_KÜLÌUØ]\ŽYKLÌQ™[Ž‹ŒŒ_KÜLÌT™\ÚYX[™˜[Ù_KÜLÌP˜\Ú\Î™˜[Ù_KÜLÌRÎ‹Œ_KÜLÌPÛÛX›ÎYKLÌPYŽŒŒŒKLÌPŒNŒLKÜLÌS]YKLÌSYŽŒMKLÌSŒNŒLŒ_KÜLÌP›XXÚYKLÌTÓÎŒÌŒKLÌTÝ[Y_KÜLÌTÝ[YKLÌTÓÎŒLŒ_KÜLÌU\Ù\Î™˜[Ù_KÜLÌPÎŒ_KÜLÌTÛNY_KÜLÌTÛÜ˜‘\ÝY_KÜLÌPXÙNŒ_KÜLÌTØ[LÌPXÙNLÌP\ÜËŽNKLÌUØ\›ŽY_KÜLÌTØ[LÌPXÙNËLÌP\ÜŽLÌUØ\›ŽY_KÜLÌP™[ŽLKLÌTÛÜŽLKÜLÌSÚ[Y_KÜÛ[ÛÎŒKØØ[ŒNN_KÜLÌTÓ‘ŽKKLÌUÎŒK˜]ŒNKŽNKØØ[ŒNM‹ŽL_KÜ›ÝZ[ŽŒ‹ØØ[ŒŒ_WJX\ÜÙ\
ÛLÌJ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝÛÛ˜ÌLÌO^ÜLÌPÛÛ˜ÎYKLÌPÜ™X[N™˜[ÙKLÌQ]˜\YKLÌUÎŒÍËLÌS[ÎŒ‹‹LÌTÓ‘ŽŽ˜]ŒŽKØ]Œ‹ØØ[ŒÎB˜ÛÛœÝ™]LÌO^ÜLÌRX]™˜[ÙKLÌT™]YKLÌPTNLLÌPTŽLLÌPTÎLLÌPTLLÌPTNLLÌVSLN›[LÌT™]ØÎYKLÌTÔÎY_B™›ÜŠÛÛœÝHÙˆØÛÛ˜ÌLÌK™]LÌKÜLÌUÎŒÍËŒËLÌS[ÎŒ‹ËLÌTÓ‘ŽŒMËŒßKÜLÌQš[ŒLKØÛZ[NYKLÌU™YØ[ŽYKLÌU‘ØÎYKLÌT›ÛÙŽY_KÜLÌPØ\ÙNYKLÌSZ[ÎY_KÜLÌUÚX]YKLÌP\ÜÙ\ÜÙYYKLÌQ^Ù\[ÛŽYKLÌQÛ][ŽŒŒKÜLÌUØ]\ŽYKLÌQ™[Ž‹ŒŸKÜLÌPÛÛX›ÎYKLÌPYŽŒŒLÌPŒNŒLLÌS]YKLÌSYŽŒMKLÌSŒNŒLKÜLÌTÓÎŽKŽN_KÜLÌTÓÎŒLLÌTÝ[Y_KÜLÌP›XXÚYKLÌTÓÎŒÌLÌTÝ[Y_KÜLÌTÓÎŒLLÌTÝ[Y_KÜLÌSÎYKLÌT›ÛÙŽYKÛÙ][NŒLŒKÜLÌP™[ŽLLÌTÛÜŽLKÜLÌS›ÎYKLÌT›ÛÙŽY_KÜLÌTØ[LÌPXÙNLÌP\ÜŽLÌUØ\›ŽY_WJX\ÜÙ\
ZÛLÌJJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌLÌJJKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞË‹‹˜ÛÛ˜ÌLÌKLÌQ]˜\™˜[Ù_KË‹‹˜ÛÛ˜ÌLÌKLÌUÎŒÍËŒÍKLÌS[ÎŒ‹KLÌTÓ‘ŽŽŒÍ_KË‹‹˜ÛÛ˜ÌLÌK˜]ŒŽŽNKLÌTÓ‘ŽŽKØØ[ŒÍËŽL_KË‹‹œ™]LÌKLÌPTNL_KË‹‹œ™]LÌKLÌT™]ØÎ™˜[Ù_KË‹‹œ™]LÌKLÌTÔÎ™˜[Ù_WJX\ÜÙ\
ÛLÌJJJB™›ÜŠÛÛœÝÚËWHÙˆØš™XÝ™[šY\ÊÈœLÌPÝHŽˆÌœLÌP\ÈŽˆKŒKœLÌTÛˆŽˆLœLÌPÙŽˆKKœLÌRÈŽˆKœLÌSYHŽˆŒKœLÌSY[Žˆ‹KœLÌTˆŽˆ‹KœLÌPXÙHŽˆÍLœLÌT™YŽˆLœLÌTØ[ŽˆÍLœLÌP\ÜŽˆLœLÌP™[ˆŽˆLœLÌP›YHŽˆLœLÌPØ\ˆŽˆLœLÌPÚŽˆLœLÌPÈŽˆLœLÌRRRHŽˆÍLœLÌRUˆŽˆÍLœLÌQ]ŽˆLœLÌQÜ™Y[ˆŽˆLœLÌQÜ˜\HŽˆLœLÌT\˜HŽˆœLÌR[™ŽˆLœLÌS™[ÈŽˆLœLÌTÜÈŽˆÍLœLÌTÛÜˆŽˆLœLÌTÛ˜ÙHŽˆLœLÌTÈŽˆœLÌTšXˆŽˆÌœLÌTØXÈŽˆŒœLÌTÝHŽˆÌÌœLÌTÝXÈŽˆœLÌTÝ[ˆŽˆLœLÌQ\ÝŽˆMLJJ^ÂˆÛÛœÝO^ÜLÌUØ\›ŽYKLÌP™]NYK‹‹ŠÏOOIÜLÌTØ[	ÏÞÜLÌPXÙNŒÍLLÌP\ÜMLNžßJKÚ×N›_Bˆ\ÜÙ\
ZÛLÌJJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌLÌJJKš\ÜÝY\×JJBˆ\ÜÙ\
ÚXÚÌLÌJË‹‹œKÚ×N›JËŒ_JKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBŸBžÂ˜ÛÛœÝØÜš\XÛÙK™š[™
Ož‹š[˜ÛY\Ê˜ÛÛœÝYØÝ[Y[™Ù][[Y[žRY
	Ü\Ý‹\ŒÌŒK\LÌIÊHŠJB˜ÛÛœÝšY[Ï^ßK^Ü]Y\žTÙ[XÝÜŽšÏO™šY[ÖÚ×OÏÏ^Ý˜[YN‰ÉßK]Y\žTÙ[XÝÜ[Š
OO–×KY]™[\Ý[™\Š
^ß_B˜ÛÛœÝ[J
OO›™]È[˜Ý[ÛŠ	ÙØÝ[Y[	ËØÜš\
JÙÙ][[Y[žRYŠ
OOœJBœ[Š
B™›ÜŠÛÛœÝÙÜ˜YK[Ë˜]HÙˆÖÉÐÜ™X[IËÍ‹ŒKÉÐÛÛ˜Ù[˜]IËŒ‹‹ŽWWJHÂˆ›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\ÊÛ[Ë˜]Ü˜YK›ÛŽLØ\ŒLJJYšY[ÖÉÈÜLÌIÊÚ×K˜[YOTÝš[™ÊŠBˆ[Š
Bˆ›ÜŠÛÛœÝÈÙˆÉÝÉË	ÜÛ™‰Ë	Ùš[	×JX\ÜÙ\
šY[ÖÉÈÜLÌIÊÚ×K^ÛÛ[š[˜ÛY\Ê	ÔTÔÈÐÔ‘QS‰ÊJBˆšY[ÖÉÈÜLÌ[[É×K˜[YOTÝš[™Ê[ÊËŒJBˆ[Š
Bˆ\ÜÙ\
šY[ÖÉÈÜLÌ\Û™‰×K^ÛÛ[š[˜ÛY\Ê	ÑRS	ÊJBŸBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌLÌHÛØÛÛ]Ü™X[H8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÌKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÌH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÌKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÌWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÌKLÌKLKLÌWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÌKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÌH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÌ[ÏO˜Ø[Ê	ÐÛØÛÛ]Z[ÉËË‹‹œØ[\KLÌ”[™[YKLÌ“X™[YKLÌ“XŽYKLÌ•\ÙNYKLÌ’YYKLÌ”ÓÎŒLÌ•ÛYKLÌÝNŒÌLÌ\ÎŒKŒKLÌ”ÛŽŒLLÌÙŒKKLÌ’ÎŒKLÌ“YNŒŒKLÌ“Y[Œ‹KLÌ”ŽŒ‹KLÌXÙNŒLÌ”™YŒLÌ”Ø[ŒLÌ\ÜŒLÌ™[ŽŒLÌ›YNŒLÌØ\ŽŒLÌÚŒLÌ”ÛNŒLÌ’RRNŒLÌ’UŽŒLÌ‘]ŒLÌ‘Ü™Y[ŽŒLÌ‘Ü˜\NŒLÌ”\˜NŒLÌ’[™ŒLÌ“™[ÎŒLÌ”ÜÎŒLÌ”ÛÜŽŒLÌ”Û˜ÙNŒLÌ”ÎŒLÌ”šXŽŒLÌ”ØXÎŒLÌ”ÝNŒLÌ”ÝXÎŒLÌ”Ý[ŽŒLÌ‘\ÝŒLÌTNŒLLÌTŽŒLLÌTÎŒLLÌTŒLLÌTNŒLLÌ–SLNŒLLÌ–SLŽLLÌ–SLÎLLÌ–SMLLÌ–SMNL[š]ˆ›[‹[œÚ]NŒK›ÝZ[Ž‹KØ\˜ŽŒKK˜]ŒLYYŒÝYØ\ŽŒKØ]ŽK˜[œÎŒ]Y˜N‹KY˜N‹Œ‹ÛYYØLÎŒÛYYØMŽŒ[š[X[™˜[ÙKÚÛŒšXœ™N‹Œ‹Û[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒØØ[ŽNÛÙ][NŽLÌ”™YÝ[\ŽYKLÌ“[ÎŽËŒËLÌ•ÎŒL‹ËLÌ”Ó‘ŽŒ‹ËLÌ”KŽKLÌ”ÙX[YKLÌ‘š[ŽLLÌØ\ŒLLÌ’X]YKLÌ’YÎYKLÌ”ØY™NYKLÌ”ÝÜ˜YÙNYKLÌ”™\ÚYX[YKLÌ˜\Ú\ÎYKLÌ•\Ù\ÎYK‹‹›ßJKÛLÌ[ÏO˜ÚXÚÌLÌŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÌŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÌŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÌ’Y™˜[Ù_KÜLÌ”[™[™˜[Ù_KÜLÌ“XŽ™˜[Ù_KÜLÌ“X™[™˜[Ù_KÜLÌ•\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÌ”ÓÎŒLKÜLÌ•Û™˜[Ù_KÜLÌ“Ý\ŽY_KÜLÌ“ÎYKLÌ”›ÛÙŽYKÛÙ][NŒLŒ_KÜLÌ‘œ™YNYKLÌ”›ÛÙŽY_KÜLÌ‘’YKLÌ”›ÛÙŽY_KÜLÌ‘”ÎY_KÜLÌÝNŒÌŒ_KÜLÌ\ÎŒKŒL_KÜLÌ”ÛŽŒLŒ_KÜLÌÙŒKL_KÜLÌ’ÎŒKŒ_KÜLÌ“YNŒŒL_KÜLÌ“Y[Œ‹L_KÜLÌ”ŽŒ‹L_KÜLÌXÙNŒÍLŒ_KÜLÌ”™YŒLŒ_KÜLÌ”Ø[ŒÍLŒ_KÜLÌ\ÜŒLŒ_KÜLÌ™[ŽŒLŒ_KÜLÌ›YNŒLŒ_KÜLÌØ\ŽŒLŒ_KÜLÌÚŒLŒ_KÜLÌ”ÛNŒLŒ_KÜLÌ’RRNÍLŒ_KÜLÌ’UŽÍLŒ_KÜLÌ‘]ŒLŒ_KÜLÌ‘Ü™Y[ŽŒLŒ_KÜLÌ‘Ü˜\NLŒ_KÜLÌ”\˜NŽŒ_KÜLÌ’[™ŒLŒ_KÜLÌ“™[ÎŒLŒ_KÜLÌ”ÜÎŒÍLŒ_KÜLÌ”ÛÜŽŒLŒ_KÜLÌ”Û˜ÙNLŒ_KÜLÌ”ÎŒ_KÜLÌ”šXŽŒÌŒ_KÜLÌ”ØXÎŒŒŒ_KÜLÌ”ÝNŒÌÌŒ_KÜLÌ”ÝXÎŒ_KÜLÌ”Ý[ŽŒLŒ_KÜLÌ‘\ÝŒMLŒ_KÜLÌTNŒL_KÜLÌTNŒL_KÜLÌTN›[KÜLÌ–SLNŒL_KÜLÌ–SMNL_KÜLÌ–SMN›[KÜLÌ”™YÝ[\Ž™˜[Ù_KÜLÌ“YÚY_KÜLÌ“[ÎŽËŒÌ_KÜLÌ•ÎŒL‹Ž_KÜLÌ”Ó‘ŽŒ‹Ž_KÜLÌ”Ó‘ŽŒ‹Ì_KÜLÌ•ÎŒKŒÌKLÌ“[ÎÍŽKLÌ”Ó‘ŽŒMKŒÌ_KÜLÌ”KŽ_KÜLÌ”ÙX[™˜[Ù_KÜLÌØ\ŒKÜLÌ‘š[ŽKŽN_KÜLÌ‘š[ŒL_KÜLÌØ\ÙNY_KÜLÌØ\ÙNYKLÌ“Z[ÎYKLÌ•™YØ[ŽYKLÌ”›ÛÙŽYKLÌ•‘ØÎY_KÜLÌØ\ÙNYKLÌ“Z[ÎYKLÌ‘Z\žQœ™YNYKLÌ”›ÛÙŽY_KÜLÌ•™YØ[ŽYKLÌ”›ÛÙŽY_KÜLÌ•ÚX]Y_KÜLÌ•ÚX]YKLÌ‘^Ù\[ÛŽYKLÌ\ÜÙ\ÜÙYYKLÌ‘Û][ŽŒŒŒ_KÜLÌ’X]™˜[Ù_KÜLÌ”ÝÜ˜YÙN™˜[Ù_KÜLÌ”ØY™N™˜[Ù_KÜLÌ’YÎ™˜[Ù_KÜLÌ”™]Y_KÜLÌ•Ø]\ŽYKLÌ‘™[Ž‹ŒŒ_KÜLÌ”™\ÚYX[™˜[Ù_KÜLÌ˜\Ú\Î™˜[Ù_KÜLÌ’Î‹Œ_KÜLÌÛÛX›ÎYKLÌYŽŒŒŒKLÌŒNŒLKÜLÌ“]YKLÌ“YŽŒMKLÌ“ŒNŒLŒ_KÜLÌ›XXÚYKLÌ”ÓÎŒÌŒKLÌ”Ý[Y_KÜLÌ”Ý[YKLÌ”ÓÎŒLŒ_KÜLÌ•\Ù\Î™˜[Ù_KÜLÌÎŒ_KÙ[œÚ]N›[KÜLÌ”ÛÜ˜‘\ÝY_KÜLÌXÙNŒ_KÜLÌ”Ø[LÌXÙNLÌ\ÜËŽNKLÌ•Ø\›ŽY_KÜLÌ”Ø[LÌXÙNËLÌ\ÜŽLÌ•Ø\›ŽY_KÜLÌ™[ŽLKLÌ”ÛÜŽLKÜLÌ“Ú[Y_KÜÛ[ÛÎŒKØØ[ŒLKÜLÌ”Ó‘ŽŒ‹ÌKLÌ•ÎŒK˜]ŽKŽNKØØ[ŽNŒÌ_KÜ›ÝZ[ŽŒ‹ØØ[ŒLKÙ[œÚ]NŒKŒ_KÝ[š]ˆ™ÈŸKÜLÌ“ÝÎYKLÌ”›ÛÙŽYKÝYØ\ŽŒ‹LKØ\˜ŽŒ‹LKØØ[ŒL‹LÌ•ÎŒMLÌ“[ÎŽ‹LÌ”Ó‘ŽWJX\ÜÙ\
ÛLÌŠ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝÛÛ˜ÌLÌ^ÜLÌ“YÚYKLÌ”™YÝ[\Ž™˜[ÙKLÌ”›Ý]NYKLÌ•Î‹‹LÌ“[ÎŽLËLÌ”Ó‘ŽŒK‹˜]KØ]Ø\˜ŽŒK›ÝZ[Ž‹ŒKØØ[LB˜ÛÛœÝ™]LÌ^ÜLÌ’X]™˜[ÙKLÌ”™]YKLÌTNLLÌTŽLLÌTÎLLÌTLLÌTNLLÌ–SLN›[LÌ”™]ØÎYKLÌ”ÔÎY_B™›ÜŠÛÛœÝHÙˆØÛÛ˜ÌLÌ‹™]LÌ‹ÜLÌ•ÎŒKŒËLÌ“[ÎÍËLÌ”Ó‘ŽŒMKŒßKË‹‹˜ÛÛ˜ÌLÌ‹LÌ•ÎŒL‹‹LÌ“[ÎŽËLÌ”Ó‘ŽËŸKÙ[œÚ]NŒKŒ‹˜]ŒLŒ‹ØØ[ŒLŒŸKÜLÌ“ÝÎYKLÌ”›ÛÙŽYKÝYØ\ŽŒ‹KØ\˜ŽŒ‹KØØ[ŒL‹LÌ•ÎŒMLÌ“[ÎŽ‹LÌ”Ó‘ŽKÜLÌ‘š[ŒLKØÛZ[NYKLÌ•™YØ[ŽYKLÌ•‘ØÎYKLÌ”›ÛÙŽY_KÜLÌØ\ÙNYKLÌ“Z[ÎY_KÜLÌ•ÚX]YKLÌ\ÜÙ\ÜÙYYKLÌ‘^Ù\[ÛŽYKLÌ‘Û][ŽŒŒKÜLÌ•Ø]\ŽYKLÌ‘™[Ž‹ŒŸKÜLÌÛÛX›ÎYKLÌYŽŒŒLÌŒNŒLLÌ“]YKLÌ“YŽŒMKLÌ“ŒNŒLKÜLÌ”ÓÎŽKŽN_KÜLÌ”ÓÎŒLLÌ”Ý[Y_KÜLÌ›XXÚYKLÌ”ÓÎŒÌLÌ”Ý[Y_KÜLÌ”ÓÎŒLLÌ”Ý[Y_KÜLÌ“ÎYKLÌ”›ÛÙŽYKÛÙ][NŒLŒKÜLÌ™[ŽLLÌ”ÛÜŽLKÜLÌ“›ÎYKLÌ”›ÛÙŽY_KÜLÌ”Ø[LÌXÙNLÌ\ÜŽLÌ•Ø\›ŽY_WJX\ÜÙ\
ZÛLÌŠJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌLÌŠJKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞË‹‹˜ÛÛ˜ÌLÌ‹LÌ”›Ý]N™˜[Ù_KË‹‹˜ÛÛ˜ÌLÌ‹LÌ•ÎŒL‹KLÌ“[ÎŽËŒÍKLÌ”Ó‘ŽË_KË‹‹˜ÛÛ˜ÌLÌ‹˜]ŽNKLÌ”Ó‘ŽŒKŒKØØ[LŒÌ_KË‹‹œ™]LÌ‹LÌTNL_KË‹‹œ™]LÌ‹LÌ”™]ØÎ™˜[Ù_KË‹‹œ™]LÌ‹LÌ”ÔÎ™˜[Ù_WJX\ÜÙ\
ÛLÌŠJJB™›ÜŠÛÛœÝÚËWHÙˆØš™XÝ™[šY\ÊÈœLÌÝHŽˆÌœLÌ\ÈŽˆKŒKœLÌ”ÛˆŽˆLœLÌÙŽˆKKœLÌ’ÈŽˆKœLÌ“YHŽˆŒKœLÌ“Y[Žˆ‹KœLÌ”ˆŽˆ‹KœLÌXÙHŽˆÍLœLÌ”™YŽˆLœLÌ”Ø[ŽˆÍLœLÌ\ÜŽˆLœLÌ™[ˆŽˆLœLÌ›YHŽˆLœLÌØ\ˆŽˆLœLÌÚŽˆLœLÌ”ÛHŽˆLœLÌ’RRHŽˆÍLœLÌ’UˆŽˆÍLœLÌ‘]ŽˆLœLÌ‘Ü™Y[ˆŽˆLœLÌ‘Ü˜\HŽˆLœLÌ”\˜HŽˆœLÌ’[™ŽˆLœLÌ“™[ÈŽˆLœLÌ”ÜÈŽˆÍLœLÌ”ÛÜˆŽˆLœLÌ”Û˜ÙHŽˆLœLÌ”ÈŽˆœLÌ”šXˆŽˆÌœLÌ”ØXÈŽˆŒœLÌ”ÝHŽˆÌÌœLÌ”ÝXÈŽˆœLÌ”Ý[ˆŽˆLœLÌ‘\ÝŽˆMLJJ^ÂˆÛÛœÝO^ÜLÌ•Ø\›ŽYK‹‹ŠÏOOIÜLÌ”Ø[	ÏÞÜLÌXÙNŒÍLLÌ\ÜMLNžßJKÚ×N›_Bˆ\ÜÙ\
ZÛLÌŠJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌLÌŠJKš\ÜÝY\×JJBˆ\ÜÙ\
ÚXÚÌLÌŠË‹‹œKÚ×N›JËŒ_JKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	Ù^ÙYYÉÊJJBŸBžÂ˜ÛÛœÝØÜš\XÛÙK™š[™
Ož‹š[˜ÛY\Ê˜ÛÛœÝYØÝ[Y[™Ù][[Y[žRY
	Ü\Ý‹\ŒÌŒ‹\LÌ‰ÊHŠJB˜ÛÛœÝšY[Ï^ßK^Ü]Y\žTÙ[XÝÜŽšÏO™šY[ÖÚ×OÏÏ^Ý˜[YN‰ÉßK]Y\žTÙ[XÝÜ[Š
OO–×KY]™[\Ý[™\Š
^ß_B˜ÛÛœÝ[J
OO›™]È[˜Ý[ÛŠ	ÙØÝ[Y[	ËØÜš\
JÙÙ][[Y[žRYŠ
OOœJBœ[Š
B™›ÜŠÛÛœÝÙÜ˜YK[Ë˜]HÙˆÖÉÐÛØÛÛ]Z[ÉËËŒËLKÉÓYÚZ[ÉËLËWWJHÂˆ›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\ÊÛ[Ë˜]Ü˜YK›ÛŽLØ\ŒLJJYšY[ÖÉÈÜLÌ‰ÊÚ×K˜[YOTÝš[™ÊŠBˆ[Š
Bˆ›ÜŠÛÛœÝÈÙˆÉÝÉË	ÜÛ™‰Ë	Ùš[	×JX\ÜÙ\
šY[ÖÉÈÜLÌ‰ÊÚ×K^ÛÛ[š[˜ÛY\Ê	ÔTÔÈÐÔ‘QS‰ÊJBˆšY[ÖÉÈÜLÌ›[É×K˜[YOTÝš[™Ê[ÊËŒJBˆ[Š
Bˆ\ÜÙ\
šY[ÖÉÈÜLÌœÛ™‰×K^ÛÛ[š[˜ÛY\Ê	ÑRS	ÊJBŸBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌLÌˆÛØÛÛ]Z[È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÌ‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÌˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÌ‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÌ—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÌ‹LÌ‹LKLÌ—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÌ‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÌˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÌÏ[ÏO˜Ø[Ê	ÐÛØÛÛ]™Y\˜IËË‹‹œØ[\KLÌÔ[™[YKLÌÓX™[YKLÌÓXŽYKLÌÕ\ÙNYKLÌÒYYKLÌÔÓÎŒLÌÕÛYKLÌÐ\ÎŒKŒKLÌÐÙŒKKLÌÒÎŒKLÌÓYNŒŒKLÌÓY[Œ‹KLÌÔŽŒ‹KLÌÐMLÎŒKLÌÐMMŒK[š]ˆ›[‹[œÚ]NŒKŒK›ÝZ[ŽŒØ\˜ŽŒL‹˜]ŒØ]Œ˜[œÎŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒ[š[X[™˜[ÙKÚÛŒÝYØ\ŽŒL‹YYŒšXœ™NŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›Û‹ŒÎMKØØ[LÍKLÌÔ\ÝNYKLÌÔ›ØÙ\ÜÎYKLÌÐÛÛYKLÌÐÛÛ™\œÚ[ÛŽYKLÌÐP•Ž‹KLÌÐœš^ŒL‹LÌÔKLÌÕÝ[ŒL‹LÌÔ™YŒKLÌÔÛÙYKLÌÐÝNËLÌÐØ[ŽYKLÌÔÛŽŒMLLÌÔXÚÎYKLÌÐZYYKLÌÑNYKLÌÔÝYKLÌÔØNYKLÌÓNYKLÌÐTNŒLLÌÐTŽŒLKLÌÐTÎŒLLÌÐTŒLÌÐTNŒL‹‹›ßJKÛLÌÏ[ÏO˜ÚXÚÌLÌÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÌÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÌÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÌÒY™˜[Ù_KÜLÌÔ[™[™˜[Ù_KÜLÌÓXŽ™˜[Ù_KÜLÌÓX™[™˜[Ù_KÜLÌÕ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÌÔÓÎŒLKÜLÌÕÛ™˜[Ù_KÜLÌÓÝ\ŽY_KÜLÌÓÎYKLÌÔ›ÛÙŽYKÛÙ][NŒLŒ_KÜLÌÑœ™YNYKLÌÔ›ÛÙŽY_KÜLÌÑ’YKLÌÔ›ÛÙŽY_KÜLÌÑ”ÎY_KÜLÌÐ\ÎŒKŒL_KÜLÌÐÙŒKL_KÜLÌÒÎŒKŒ_KÜLÌÓYNŒŒL_KÜLÌÓY[Œ‹L_KÜLÌÔŽŒ‹L_KÜLÌÐMLÎŒKŒ_KÜLÌÐMMŒKŒ_KÜLÌÑœ™\ÚY_KÜLÌÔ\ÝN™˜[Ù_KÜLÌÔÚ[™ÛNY_KÜLÌÓÛZ]Y_KÜLÌÔ›ØÙ\ÜÎ™˜[Ù_KÜLÌÐÛÛ™˜[Ù_KÜLÌÐÛÛ™\œÚ[ÛŽ™˜[Ù_KÜLÌÐP•Ž‹L_KÜLÌÐP•ŽŒKÜLÌÐœš^ŒLKŽN_KÜLÌÔŽN_KÜLÌÔËL_KÜLÌÕÝ[ŒLKŽN_KÜLÌÕÝ[ŒL‹Œ_KÜLÌÔ™Y‹ŽN_KÜLÌÔ™YŒL‹Œ_KÜLÌÐYY_KÜLÌÐZY™˜[Ù_KÜLÌÔÛŽŒMLŒ_KÜLÌÐÝNËŒ_KÜLÌÔ™\ÚYX[Y_KÜLÌÔÛÙ™˜[Ù_KÜLÌÑN™˜[Ù_KÜLÌÔÝ™˜[Ù_KÜLÌÔØN™˜[Ù_KÜLÌÓN™˜[Ù_KÜLÌÐTÎŒL_KÜLÌÐTŽŒL_KÜLÌÐT›[KÙ[œÚ]N›[KØYYŒ_KÜLÌÓÝÎYKLÌÔ›ÛÙŽY_WJX\ÜÙ\
ÛLÌÊ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝœ™\ÚLÌÏ^ÜLÌÔ\ÝN™˜[ÙKLÌÑœ™\ÚYKLÌÓÛZ]YKLÌÔÚ[™ÛNYKLÌÔ˜]ÎYKLÌÐMLÎŒLÌÐMMŒLÌÐœš^ŒMLÌÔ‹LÌÕÝ[ŒLËLÌÐTN›[LÌÔØN™˜[ÙKÝYØ\Ž›[Ø\˜Ž›[ØØ[›[B™›ÜŠÛÛœÝHÙˆÙœ™\ÚLÌËË‹‹™œ™\ÚLÌËLÌÓÛZ]™˜[ÙKÝYØ\ŽŒLËØ\˜ŽŒLËØØ[MÍ_KÜLÌÔËKLÌÔ™YŒLŸKÜLÌÔÛÙ™˜[ÙKLÌÔ™\ÚYX[YKLÌÐÝNŒÌLÌÐØ[Ž™˜[ÙKLÌÔÛŽŒLKÜLÌÓ›ÎYKLÌÔ›ÛÙŽY_KÜLÌÔÓÎŒLLÌÔÝ[Y_WJX\ÜÙ\
ZÛLÌÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÌÊJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜLÌÔKŽN_KÜLÌÐœš^ŒLËŽN_KÜLÌÕÝ[ŒL‹ŽN_KÜLÌÔÚ[™ÛN™˜[Ù_KÜLÌÔ˜]Î™˜[Ù_KÜLÌÐYY_KÜLÌÑÓTY_KÜLÌÐMLÎ‹Œ_KÜLÌÓ›ÎYKLÌÔ›ÛÙŽY_KÝ›Û[\žNY_WJX\ÜÙ\
ÛLÌÊË‹‹™œ™\ÚLÌË‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJB˜\ÜÙ\
ÚXÚÌLÌÊÜLÌÐTNŒL_JKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	ÌLPIÊJJB˜\ÜÙ\
ÚXÚÌLÌÊÜLÌÔØN™˜[Ù_JKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	ÌLP‰ÊJJB‚˜ÛÛœÛÛK›ÙÊ	ÌLÌÈÛØÛÛ]™Y\˜H8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÌËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÌÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÌËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝŠBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÌ×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÌËLÌËLKLÌ×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÌËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÌÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÍ[ÏO˜Ø[Ê	ÔZ[ˆÛÙ™™YIËË‹‹œØ[\KLÍ[™[YKLÍX™[YKLÍXŽYKLÍ\ÙNYKLÍYYKLÍÓÎŒLÍÛYKLÍÝNŒÌLÍ\ÎŒKŒKLÍÛŽŒLLÍÙŒKKLÍÎŒKLÍYNŒŒKLÍY[Œ‹KLÍŽŒ‹KLÍÕNKLÍ\ÎŒŒKLÍ]ŒŒKLÍ[Û›ÎŒŒKLÍ\ŽŒŒKLÍšNŒKLÍ˜]ÐÝNŒÌLÍ˜NŒKLÍÛÎŒŒKLÍPÝNKLÍ™NLÍNŒ‹LÍ[ŽŒ‹LÍ›ŽŒKLÍØŽŒŒLÍRŒKKYYŒLÍ›Ø\ÝYKLÍ˜\Ú\ÎYKLÍ[ÎKLÍ\ÚŒËLÍXÚY‹ŒKLÍØ]\ŽKLÍ[ÎŒËKLÍ^˜XÝŒ‹LÍØYŽŒKLÍZYYKLÍš\ÚÎYKLÍ[\ÜYYKLÍ]ÎYKLÍ™\ÚYY\ÎYKLÍ˜]ÎYKLÍXÚÎYKLÍ\ÝXÎYKLÍÓNŒ‹‹›ßJKÛLÍ[ÏO˜ÚXÚÌLÍ
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÍ
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍ
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÍY™˜[Ù_KÜLÍ[™[™˜[Ù_KÜLÍXŽ™˜[Ù_KÜLÍX™[™˜[Ù_KÜLÍ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÍÓÎŒLKÜLÍÛ™˜[Ù_KÜLÍÝ\ŽY_KÜLÍÎYKLÍ›ÛÙŽYKÛÙ][NŒLŒ_KÜLÍœ™YNYKLÍ›ÛÙŽY_KÜLÍ’YKLÍ›ÛÙŽY_KÜLÍ”ÎY_KÜLÍÝNŒÌŒ_KÜLÍ\ÎŒKŒL_KÜLÍÛŽŒLŒ_KÜLÍÙŒKL_KÜLÍÎŒKŒ_KÜLÍYNŒŒL_KÜLÍY[Œ‹L_KÜLÍŽŒ‹L_KÜLÍÕNKŒ_KÜLÍ\ÎŒŒLLŸKÜLÍ]ŒŒLL_KÜLÍ[Û›ÎŒŒLL_KÜLÍ\ŽŒŒLLŸKÜLÍšNŒL_KÜLÍ˜]ÐÝNŒÌŒ_KÜLÍ˜NŒKŒ_KÜLÍÛÎŒŒLLŸKÜLÍPÝNKŒ_KÜLÍ™NŒ_KÜLÍNŒŒ_KÜLÍ[ŽŒŒ_KÜLÍ›ŽŒKŒ_KÜLÍØŽŒŒLKÜLÍRŒKL_KÜLÍ›Ø\Ý™˜[Ù_KÜLÍÜ™Y[ŽY_KÜLÍ˜\Ú\Î™˜[Ù_KÜLÍ[ÎKŒ_KÜLÍ\ÚŒ‹ŽN_KÜLÍ\Ú‹Œ_KÜLÍXÚY‹ŒL_KÜLÍØ]\ŽŽN_KÜLÍØ]\ŽŒL_KÜLÍ[ÎŒË_KÜLÍ[ÎKŒ_KÜLÍ^˜XÝŒKŽN_KÜLÍ^˜XÝŒÍKŒ_KÜLÍØYŽ‹ŽNN_KÜLÍZY™˜[Ù_KÜLÍÓNY_KÜLÍ^˜NY_KÜLÍš\ÚÎ™˜[Ù_KÜLÍ]Î™˜[Ù_KÜLÍÜ™ÎY_KÜLÍ™\ÚYY\Î™˜[Ù_KÜLÍXÚÎ™˜[Ù_KÜLÍÓNŒŒ_KÜLÍ\™XNYKLÍÓNŒLŒ_KÜLÍÛÛÝ\ŽY_KÜLÍÛZ]YKLÍ›ÎYKLÍ›ÛÙŽY_KØYYŒ_WJX\ÜÙ\
ÛLÍ

K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝLÍ^ÜLÍXØYŽYKLÍ[ŽYKLÍÝYÙNYKLÍØYŽ‹ŒKLÍÓNYKLÍŒLLÍQRÎYKLÍŽŒŸB˜ÛÛœÝLLÍ^ÜLÍ[œÝ[YKLÍ›Ø\Ý™˜[ÙKLÍØYŽŒ‹ŽLÍ\ÚŒL‹LÍ[ÎLÍÛÛYKLÍÝŒÌLÍÛÛŒNLÍ[\ŒMB˜ÛÛœÝÌLÍ^ÜLÍÜ™Y[ŽYKLÍ›Ø\Ý™˜[ÙKLÍ[Î›[LÍØYŽ›[LÍÛZ]YKØØ[›[B™›ÜŠÛÛœÝHÙˆÙLÍLLÍÌLÍË‹‹šLLÍ‹‹™LÍLÍØYŽ‹ŒËLÍ[\ŒNLÍ[Ž™˜[Ù_KÜLÍØ]\ŽŒLLÍ\Ú‹LÍ[ÎKLÍ^˜XÝŒÍKLÍÓNŒLLÍ\™XNY_KÜLÍÜ™ÎYKLÍÜ™ÓÒÎY_KÜLÍÛZ]YK›Û[\žNY_KÜLÍ›ÎYKLÍ›ÛÙŽY_WJX\ÜÙ\
ZÛLÍ
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍ
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜLÍ[Ž™˜[Ù_KÜLÍØYŽ‹ŒL_KÜLÍÝYÙN™˜[Ù_KÜLÍŒLŒ_KÜLÍŽŒ‹Œ_WJX\ÜÙ\
ÛLÍ
Ë‹‹™LÍ‹‹œ_JJB™›ÜŠÛÛœÝHÙˆÞÜLÍ[ÎŒ_KÜLÍØYŽŒ‹Î_KÜLÍ\ÚŒL‹Œ_KÜLÍÛÛ™˜[Ù_KÜLÍÝŒÌ_KÜLÍÛÛŒN_KÜLÍ[\ŒLËŽN_KÜLÍ[\ŒNŒ_KË‹‹™LÍLÍØYŽ‹ŒÌ_WJX\ÜÙ\
ÛLÍ
Ë‹‹šLLÍ‹‹œ_JJB™›ÜŠÛÛœÝHÙˆÞÜLÍ˜]Î™˜[Ù_KÜLÍXØYŽY_KÝ›Û[\žNY_KØÛZ[NY_WJX\ÜÙ\
ÛLÍ
Ë‹‹™ÌLÍ‹‹œ_JJBžÂ˜ÛÛœÝØÜš\XÛÙK™š[™
Ož‹š[˜ÛY\Ê›]YØÝ[Y[™Ù][[Y[žRY
	Ü\Ý‹\ŒÌ\LÍ	ÊHŠJB˜ÛÛœÝÝ]^ßK›ÝÏ^Ù]\Ù]žÜLÍ‰ÌL	ËÜ˜YN‰ÑXØYˆ›Ø\ÝYÈÜ›Ý[™	ËÎ‰ÍIËN‰ÌL	ßK]Y\žTÙ[XÝÜŽŠ
OO›Ý]B˜ÛÛœÝšY[Ï^ÉÈÜLÍÜ˜YIÎžÝ˜[YNœ›ÝË™]\Ù]™Ü˜Y_K	ÈÜLÍÌL	ÎžÝ˜[YN‰ÍIßK	ÈÜLÍIÎžÝ˜[YN‰Í	ßK	ÈÜLÍ	ÎžÝ˜[YN‰ÌŽM‰ßK	ÈÜLÍžIÎžßK	ÈÜLÍ‰Îžß_B˜ÛÛœÝ^Ü]Y\žTÙ[XÝÜŽšÏO™šY[ÖÚ×K]Y\žTÙ[XÝÜ[Š
OO–Ü›Ý×KY]™[\Ý[™\Š
^ß_B˜ÛÛœÝ[J
OO›™]È[˜Ý[ÛŠ	ÙØÝ[Y[	ËØÜš\
JÙÙ][[Y[žRYŠ
OOœJBœ[Š
B˜\ÜÙ\
Ý]^ÛÛ[š[˜ÛY\Ê	ÒÓ	ÊJB˜\ÜÙ\™\]X[
šY[ÖÉÈÜLÍ‰×K^ÛÛ[	ÌKŒ	IÊB˜\ÜÙ\™\]X[
šY[ÖÉÈÜLÍžI×K^ÛÛ[	ÍŒMÉIÊB™šY[ÖÉÈÜLÍÌL	×K˜[YOIÌLIÂœ[Š
B˜\ÜÙ\
Ý]^ÛÛ[š[˜ÛY\Ê	ÑRS	ÊJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌLÍZ[ˆÛÙ™™YH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÍLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÍ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÍLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝNJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÍÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÍLÍLKLÍJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÍK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÍ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÍO[ÏO˜Ø[Ê	ÐÛÙ™™YH›[™™]šY]ÉËË‹‹œØ[\KLÍT[™[YKLÍSX™[YKLÍSXŽYKLÍU\ÙNYKLÍRYYKLÍTÓÎŒLÍUÛYKLÍPÝNŒÌLÍP\ÎŒKŒKLÍTÛŽŒLLÍPÙŒKKLÍRÎŒKLÍSYNŒŒKLÍSY[Œ‹KLÍTŽŒ‹KLÍSÕNKLÍP™X[ÝNŒÌLÍT›ÛÝÝNŒÌLÍT›ÛÝ\ÎLÍT›ÛÝYŒ‹LÍT›ÛÝXÚYŒ‹KYYŒLÍPÛÙ™™YNLKLÍT›ÛÝKLÍTÎLKLÍTŽKLÍQÜ›Ý[™YKLÍP˜\Ú\ÎYKLÍP\YKLÍTØY™]NYKLÍTØÛÜNYKLÍPZYYKLÍS[ÎKLÍP\ÚËKLÍPXÚY‹‹LÍPØYŽ‹‹LÍQ^˜XÝLLÍT˜]ÎYKLÍS[Û›Î‹ŒKLÍT›ÛÝ\ÚŽLÍT›ÛÝ^MK‹‹›ßJKÛLÍO[ÏO˜ÚXÚÌLÍJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÍJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÍRY™˜[Ù_KÜLÍT[™[™˜[Ù_KÜLÍSXŽ™˜[Ù_KÜLÍSX™[™˜[Ù_KÜLÍU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÍTÓÎŒLKÜLÍUÛ™˜[Ù_KÜLÍSÝ\ŽY_KÜLÍSÎYKLÍT›ÛÙŽYKÛÙ][NŒLŒ_KÜLÍQœ™YNYKLÍT›ÛÙŽY_KÜLÍQ’YKLÍT›ÛÙŽY_KÜLÍQ”ÎY_KÜLÍPÝNŒÌŒ_KÜLÍP\ÎŒKŒL_KÜLÍTÛŽŒLŒ_KÜLÍPÙŒKL_KÜLÍRÎŒKŒ_KÜLÍSYNŒŒL_KÜLÍSY[Œ‹L_KÜLÍTŽŒ‹L_KÜLÍSÕNKŒ_KÜLÍP™X[ÝNŒÌŒ_KÜLÍT›ÛÝÝNŒÌŒ_KÜLÍT›ÛÝ\ÎŒ_KÜLÍT›ÛÝYŒ‹Œ_KÜLÍT›ÛÝXÚYŒ‹L_KÜLÍTÎL‹LÍTŽKÜLÍPÛÙ™™YNLŽNKLÍT›ÛÝKŒ_KÜLÍT›ÛÝŒKÜLÍR[œÝ[Y_KÜLÍP\™˜[Ù_KÜLÍQ]\™NY_KÜLÍSÝ\YY_KÜLÍS[ÎKŒ_KÜLÍP\ÚËL_KÜLÍPXÚY‹Œ_KÜLÍP\Ú‹_KÜLÍQ^˜XÝLŒ_KÜLÍPØYŽ‹NN_KÜLÍT›ÛÝ\ÚŒË_KÜLÍT›ÛÝ^MŽN_KÜLÍS[Û›Î‹ŒL_KÜLÍTØY™]N™˜[Ù_KÜLÍTØÛÜN™˜[Ù_KÜLÍPZY™˜[Ù_KÜLÍT›ÛÝYŒYYŒ_KÜLÍSÛZ]YKLÍS›ÎYKLÍT›ÛÙŽY_WJX\ÜÙ\
ÛLÍJ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝ[œÝLÍO^ÜLÍQÜ›Ý[™™˜[ÙKLÍR[œÝ[YKLÍS[ÎLÍP\ÚŒLLÍPØYŽŒKLÍTÝ\ŽYKLÍRÝŒÌLÍPÛÛŒNLÍU[\ŒMB˜ÛÛœÝXÌLÍO^ÜLÍQXØYŽYKLÍPØYŽ‹ŒKLÍQÓNYKLÍQŒLLÍSQRÎYKLÍPŽŒŸB™›ÜŠÛÛœÝHÙˆÚ[œÝLÍKXÌLÍKË‹‹š[œÝLÍK‹‹™XÌLÍKLÍPØYŽ‹ŒËLÍU[\ŒNKÜLÍSÛZ]YKØØ[›[KÜLÍT›ÛÝ\ÚŒËKLÍPÛÙ™™YNÌLÍT›ÛÝŒÌLÍTÎÌLÍTŽŒÌWJX\ÜÙ\
ZÛLÍJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍJJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜLÍS[ÎŒ_KÜLÍP\ÚŒLŒ_KÜLÍPØYŽŒKŒÎN_KÜLÍU[\ŒLËŽN_KÜLÍU[\ŒNŒ_KÜLÍRÝŒÌ_KÜLÍPÛÛŒN_KË‹‹™XÌLÍKLÍPØYŽ‹ŒÌ_WJX\ÜÙ\
ÛLÍJË‹‹š[œÝLÍK‹‹œ_JJB™›ÜŠÛÛœÝHÙˆÞÜLÍQŒLŒ_KÜLÍPŽŒ‹Œ_KÜLÍPØYŽ‹ŒL_WJX\ÜÙ\
ÛLÍJË‹‹™XÌLÍK‹‹œ_JJB˜\ÜÙ\™\]X[
›ÝÜÖÌLÍVÌL×K›ÝÜÖÍ—VÌL×JB˜\ÜÙ\™\]X[
›ÝÜÖÍ—VÍWK	ÐÛÙ™™YH›[™	ÊB˜\ÜÙ\
Z[š[˜ÛY\Ê	ÔØÚY[HRHXÛ\˜][ÛˆY™™XÝ]™HH[HŒ‰ÊJB˜\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\Ê›ÝÜÖÌLÍVÌL×K	ÌŒ‹LL‹LN	ÊK›[™ÝLLÊB‚˜ÛÛœÛÛK›ÙÊ	ÌLÍHÛÙ™™YH›[™™]šY]È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÍWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÍKLÍKLKLÍWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÍKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÍH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÍ[ÏO˜Ø[Ê	ÐÛÛÝ\š[™È›ÛÙÉËË‹‹œØ[\KLÍ”[™[YKLÍ“X™[YKLÍ“XŽYKLÍ•\ÙNYKLÍ’YYKLÍ”ÓÎŒLÍ•ÛYKLÍ”ÛŽŒLLÍÙŒKKLÍ’ÎŒKLÍ“YNŒŒKLÍ“Y[Œ‹KLÍTNŒLLÍTŽLÍTÎLÍTLÍTNLÍ–SLNŒLLÍ–SLŽŒLLÍ–SLÎŒLLÍ–SMŒLLÍ–SMNŒLLÍ‘SŒNŒLLÍ‘SŒŽŒLLÍ‘SŒÎŒLLÍ‘SŒLLÍ‘SNŒLLÍ”ÕNŒLLÍ”ÕŽŒLLÍ”ÕÎŒLLÍ”ÕŒLLÍ”ÕNŒLYYŒLÍ•Ø]\ŽYKLÍ”ÝÙ\ŽYKLÍ\ÜØ^NYKLÍ”™XÙZ]™\ŽYKLÍ”XÚÎYKLÍ”ØÛÜNYKLÍ‘žNYKLÍ“X\YKLÍ’YÎYKLÍ”ØY™NYKLÍ•ÎŽLLÍ”YÎŒKLÍ–ZY[ŒLLÍ”ÝYÎŒLÍ“QŒLLÍ”ŽŒ‹KLÍ\ÎŒKŒKLÍÝNŒÌ‹‹›ßJKÛLÍ[ÏO˜ÚXÚÌLÍŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÍŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÍ’Y™˜[Ù_KÜLÍ”[™[™˜[Ù_KÜLÍ“XŽ™˜[Ù_KÜLÍ“X™[™˜[Ù_KÜLÍ•\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÍ”ÓÎŒLKÜLÍ•Û™˜[Ù_KÜLÍ“Ý\ŽY_KÜLÍ“ÎYKLÍ”›ÛÙŽYKÛÙ][NŒLŒ_KÜLÍ‘œ™YNYKLÍ”›ÛÙŽY_KÜLÍ‘’YKLÍ”›ÛÙŽY_KÜLÍ‘”ÎY_KÜLÍ”ÛŽŒLŒ_KÜLÍÙŒKL_KÜLÍ’ÎŒKŒ_KÜLÍ“YNŒŒL_KÜLÍ“Y[Œ‹L_KÜLÍTNŒL_KÜLÍTN_KÜLÍTN›[KÜLÍ–SLNŒL_KÜLÍ–SMNŒL_KÜLÍ–SMN›[KÜLÍ‘SŒNŒL_KÜLÍ‘SNŒL_KÜLÍ‘SN›[KÜLÍ”ÕNŒL_KÜLÍ”ÕNŒL_KÜLÍ”ÕN›[KÜLÍ“\]ZYY_KÜLÍ•Ø]\Ž™˜[Ù_KÜLÍ”Ù[XÝ]™NY_KÜLÍ\ÜØ^N™˜[Ù_KÜLÍ”™XÙZ]™\Ž™˜[Ù_KÜLÍ‘^˜NY_KÜLÍ•˜YNY_KÜLÍY]]™NY_KÜLÍ”ØÛÜN™˜[Ù_KÜLÍ”‘žNY_KÜLÍ”ŽŒ‹L_KÜLÍ\ÎŒKŒL_KÜLÍÝNŒÌŒ_KÜLÍ”YÎ‹ŽN_KÜLÍ•ÎŽKŽN_KÜLÍ”ÝYÎŒ_KÜLÍ“QŒLKÜLÍ–ZY[ŒKÜLÍ‘žN™˜[Ù_KÜLÍ“X\™˜[Ù_KÜLÍ”ØY™N™˜[Ù_KÜLÍ’YÎ™˜[Ù_KÜLÍ“XXÙNY_KÜLÍ\NYKLÍ”]LŒ_WJX\ÜÙ\
ÛLÍŠ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝLÍ^Ý[š]‰Û[	Ë[œÚ]NŒKŒKLÍ”ÝÙ\Ž™˜[ÙKLÍ“\]ZYYKLÍ‘žN™˜[ÙKLÍ’X]YKLÍ•ÎKLÍ”YÎ‹KLÍ“QŒLÍ”ÝYÎŒŒÝYØ\ŽŒŒ‹YYŒŒ‹›ÝZ[ŽŒK˜]ŒØ]Œ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŒLLÍTNŒLLÍTŽŒLLÍTÎŒLLÍTŒLLÍTNŒLLÍ–SLNŒLLÍ–SLŽLLÍ–SLÎLLÍ–SMLLÍ–SMNLB˜ÛÛœÝLÍ^Ë‹‹›LÍ‹LÍ’X]™˜[ÙKLÍ”™]YKLÍ”ÔÎYKLÍTNLLÍTŽLLÍTÎLLÍTLLÍTNLB˜ÛÛœÝÜXÙLLÍ^ÜLÍ”ÜXÙNYKLÍ‘žN™˜[ÙKLÍ“Ý\”›Ý]NYKLÍ[YKLÍ’PNŒÌLÍ’PŽŒMKLÍ“Z^YKLÍYŽŒŒLÍŒNŒLLÍ“XXÙNYKLÍ”ØYŽŒLB™›ÜŠÛÛœÝHÙˆÛLÍ‹LÍ‹ÜXÙLLÍ‹ÜLÍ•˜YNYKLÍ‘ØÜÎY_KÜLÍ”‘žNYKLÍ\ÑžNYKLÍ‘žT›ÛÙŽYKLÍ”ŽŒLLÍ\Î_KÜLÍ‘^˜NYKLÍ“YØ[Y_WJX\ÜÙ\
ZÛLÍŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍŠJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜLÍ“QŒ_KÜLÍ”ÝYÎŒŒŒ_KØYYŒŒKŽN_KÜLÍ•ÎŽN_KÜLÍ”YÎ‹N_KÜLÍTŽŒL_KÜLÍ–SLŽL_KÙ[œÚ]N›[WJX\ÜÙ\
ÛLÍŠË‹‹›LÍ‹‹‹œ_JJB™›ÜŠÛÛœÝHÙˆÞË‹‹œLÍ‹LÍTŽL_KË‹‹œLÍ‹LÍ”ÔÎ™˜[Ù_KË‹‹œÜXÙLLÍ‹LÍ”ØYŽŒLŒ_KË‹‹œÜXÙLLÍ‹LÍ[™˜[Ù_KË‹‹œÜXÙLLÍ‹LÍ’PŽŒMKŒ_KË‹‹œÜXÙLLÍ‹LÍYŽŒŒŒ_WJX\ÜÙ\
ÛLÍŠJJB‚˜ÛÛœÛÛK›ÙÊ	ÌLÍˆÛÛÝ\š[™È›ÛÙÈ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÍ‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÍˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÍ‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÌÊBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÍ—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÍ‹LÍ‹LKLÍ—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÍ‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÍˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÍÏ[ÏO˜Ø[Ê	Ô™\ÝXÝ\™YYX]	ËË‹‹œØ[\KLÍÔ[™[YKLÍÓX™[YKLÍÓXŽYKLÍÕ\ÙNYKLÍÒYYKLÍÔÓÎŒLÍÕÛYKLÍÐÝNŒÌLÍÐ\ÎŒKŒKLÍÐÙŒKKLÍÒÎŒKLÍÓYNŒŒKLÍÓY[Œ‹KLÍÔŽŒ‹KLÍÕŽŽŒŒKLÍÕŽÎŒŒËLÍÕŽŒŒKLÍÕŽNŒŒKLÍÕŽLŒŒKLÍÕŽLNŒŒKLÍÕŽLŽŒŒKLÍÕŽLÎŒŒKLÍÕŽMŒŒKLÍÕŽMNŒŒKLÍÕŽMŽŒŒKLÍÕŽMÎŒŒKLÍÕŽNŒŒKLÍÕŽNNŒŒKLÍÐ›YNŒLÍÐ’NŒLÍÐ’ŒLÍÕŽŒLÍÔÎŒLÍÑ\žNŒLÍÑÜ˜\NŒLÍÓš]ŒLÍÔÜÎŒLÍÔÛNŒLÍÔšXŽŒLÍÐ[ÎŒLÍÔÛÜŽŒLÍÑXNŒLÍÕØÎŒLÍÐ™]NŒLÍÐØ[ŽŒLÍÐÚ]ŒLÍÓ˜]ŒLÍÐ™[ŽŒLÍÔÝ[ŽŒLÍÔÓØYŒLÍÔÝXÎŒLÍÐØ\ŽŒLÍÑQŒLÍÓÚ[Œ›ÝZ[ŽŒMK˜]ŒLØ\˜ŽÝYØ\ŽŒ‹YYŒKØ]Œ‹˜[œÎŒ[š[X[YKÚÛ]Y˜NŒ‹Y˜NŒ‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒÛÙ][NØØ[ŒM‹LÍÓ[ÎÌLÍÕØ]\ŽŒÌLÍÓYX]LLÍÓX[ŽŒKLÍÓT“NŒŒLÍÔNŒLÍÐš[™\ŽŒËKLÍÔÛÞNŒ‹LÍÕ[\LÍÔÛŽŒLLÍÔØ[ŒLÍÓÝ\“˜NLÍÓÝ\‘˜]YKLÍÔÛÞSX™[YKLÍÓ•ŽYKLÍÐÛÛÚÎYKLÍÓX\YKLÍÕ™]YKLÍÓX]š^YKLÍÐYØÎYKœLÍÔ˜]ÈŽˆYKœLÍÓ›Û’X]ŽˆYKœLÍÒX]YŽˆ˜[ÙKœLÍÐØ[\Žˆ˜[ÙKœLÍÔÙX[Žˆ˜[ÙKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[ŽˆYKœLÍÐTHŽˆLœLÍÐTˆŽˆLœLÍÐTÈŽˆLœLÍÐTŽˆLœLÍÐTHŽˆLœLÍÖSLHŽˆLœLÍÖSLˆŽˆLœLÍÖSLÈŽˆLœLÍÖSMŽˆLœLÍÖSMHŽˆLœLÍÑPÌHŽˆLœLÍÑPÌˆŽˆLœLÍÑPÌÈŽˆLœLÍÑPÍŽˆLœLÍÑPÍHŽˆLœLÍÔÕHŽˆLœLÍÔÕˆŽˆLœLÍÔÕÈŽˆLœLÍÔÕŽˆLœLÍÔÕHŽˆLœLÍÓÒÔØ[ŽˆYK‹‹›ßJKÛLÍÏ[ÏO˜ÚXÚÌLÍÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÍÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÍÒY™˜[Ù_KÜLÍÔ[™[™˜[Ù_KÜLÍÓXŽ™˜[Ù_KÜLÍÓX™[™˜[Ù_KÜLÍÕ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÍÔÓÎŒLKÜLÍÕÛ™˜[Ù_KÜLÍÓÝ\ŽY_KÜLÍÓÎYKLÍÔ›ÛÙŽYKÛÙ][NŒLŒ_KÜLÍÑœ™YNYKLÍÔ›ÛÙŽY_KÜLÍÑ’YKLÍÔ›ÛÙŽY_KÜLÍÑ”ÎY_KÜLÍÐÝNŒÌŒ_KÜLÍÐ\ÎŒKŒL_KÜLÍÐÙŒKL_KÜLÍÒÎŒKŒ_KÜLÍÓYNŒŒL_KÜLÍÓY[Œ‹L_KÜLÍÔŽŒ‹L_KÜLÍÕŽŽŒŒL_KÜLÍÕŽÎŒŒÎNNNNNNNNNNNNNNMŸKÜLÍÕŽŒŒL_KÜLÍÕŽNŒŒL_KÜLÍÕŽLŒŒL_KÜLÍÕŽLNŒŒL_KÜLÍÕŽLŽŒŒL_KÜLÍÕŽLÎŒŒL_KÜLÍÕŽMŒŒL_KÜLÍÕŽMNŒŒL_KÜLÍÕŽMŽŒŒL_KÜLÍÕŽMÎŒŒL_KÜLÍÕŽNŒŒL_KÜLÍÕŽNNŒŒL_KÜLÍÐ›YNŒŒŒ_KÜLÍÐ’NŒŒŒ_KÜLÍÐ’ŒLŒ_KÜLÍÕŽŒLŒ_KÜLÍÔÎŒŒŒ_KÜLÍÑ\žNŒÌŒ_KÜLÍÑÜ˜\NLŒ_KÜLÍÓš]ŽŒ_KÜLÍÔÜÎŒŒŒŒ_KÜLÍÔÛNLŒ_KÜLÍÔšXŽŒLŒ_KÜLÍÐ[ÎŒÌŒ_KÜLÍÔÛÜŽŒMLŒ_KÜLÍÑXNŒLŒ_KÜLÍÕØÎLŒ_KÜLÍÐ™]NŒŒŒ_KÜLÍÐØ[ŽŒLŒ_KÜLÍÐÚ]ŒŒŒ_KÜLÍÓ˜]ŒŒŒ_KÜLÍÐ™[ŽŒLŒ_KÜLÍÔÝ[ŽŒŒŒ_KÜLÍÔÓØYLŒ_KÜLÍÔÝXÎLŒ_KÜLÍÐØ\ŽŒŒŒ_KÜLÍÑQŒÍKŒ_KÜLÍÓÚ[ŽMLŒ_KÜLÍÓÛZ]Y_KÜLÍÓ˜[YYYKLÍÔÛŽLLÍÓš]ŽKÜLÍÐÝ\™QžNY_KÜLÍÓ[ÎÌŒ_KÜLÍÕØ]\ŽŒÌŒ_KÜLÍÓYX]KŽN_KÜLÍÓX[ŽŒŽN_KÜLÍÓT“NŒŒŒ_KÜLÍÔNŒ_KÜLÍÔNŽKLÍÔÝ[žNYKLÍÔÙ\ŽY_KÜLÍÔÝ[žNY_KÜLÍÔÜšÎY_KÜLÍÓÝ\‘˜]™˜[Ù_KÜLÍÐš[™\ŽŒËL_KÜLÍÔÛÞNŒ‹Œ_KÜLÍÔÛÞSX™[™˜[Ù_KÜLÍÓ•Ž™˜[Ù_KÜLÍÐ\YšXÚX[Y_KÜLÍÐÛÛÚÎ™˜[Ù_KÜLÍÓX\™˜[Ù_KÜLÍÔ˜]Î™˜[Ù_KÜLÍÑ™\ŽY_KÜLÍÕ[\Œ_KÜLÍÕ[\›[KÜLÍÐÚ[™˜[ÙKLÍÑœ›Þ™[ŽYKLÍÕ[\‹LMËŽN_KÜLÍÕ™]™˜[Ù_KÜLÍÓX]š^™˜[Ù_KÜLÍÐ˜[›™YY_KÜLÍÔÛŽŒLŒ_KÜLÍÔØ[Œ_KÜLÍÐYØÎ™˜[Ù_KÜLÍÓš]Œ_KÜLÍÔÜÎŒ_KÜLÍÐ›YNŒLKLÍÑXÛÎYKLÍÑÛ^™NY_KÜLÍÐ’NŒLKLÍÔÎŒLKÜLÍÐ’Œ_KÜLÍÑ˜]YYK˜[œÎ‹ŒŒ_KÜLÍÓXXÙNY_KÜLÍÐÚ]Œ_KÜLÍÐ™[ŽŒ_KÜLÍÓÚ[Œ_KÜLÍÔÓØYŒKLÍÔÓÎŒ_KÜLÍÔÝ[ŽŒ_KÜLÍÑQŒ_KÜLÍÓÝÐÛZ[NYKLÍÔ›ÛÙŽY_KÜLÍÑ^˜SX[ŽYKLÍÔ›ÛÙŽY_WJX\ÜÙ\
ÛLÍÊ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝ›Ý]\ÏVÞÈœLÍÔ˜]ÈŽˆYKœLÍÓ›Û’X]ŽˆYKœLÍÒX]YŽˆ˜[ÙKœLÍÐØ[\Žˆ˜[ÙKœLÍÔÙX[Žˆ˜[ÙKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[ŽˆYKœLÍÐTHŽˆLœLÍÐTˆŽˆLœLÍÐTÈŽˆLœLÍÐTŽˆLœLÍÐTHŽˆLœLÍÖSLHŽˆLœLÍÖSLˆŽˆLœLÍÖSLÈŽˆLœLÍÖSMŽˆLœLÍÖSMHŽˆLœLÍÑPÌHŽˆLœLÍÑPÌˆŽˆLœLÍÑPÌÈŽˆLœLÍÑPÍŽˆLœLÍÑPÍHŽˆLœLÍÔÕHŽˆLœLÍÔÕˆŽˆLœLÍÔÕÈŽˆLœLÍÔÕŽˆLœLÍÔÕHŽˆLœLÍÓÒÔØ[ŽˆY_KÈœLÍÔ˜]ÈŽˆ˜[ÙKœLÍÓ›Û’X]Žˆ˜[ÙKœLÍÒX]YŽˆYKœLÍÔÙ[ZHŽˆYKœLÍÐØ[\ŽˆYKœLÍÔÙX[Žˆ˜[ÙKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[ŽˆYKœLÍÐTHŽˆLœLÍÐTˆŽˆLœLÍÐTÈŽˆLœLÍÐTŽˆLœLÍÐTHŽˆLœLÍÖSLHŽˆLœLÍÖSLˆŽˆLœLÍÖSLÈŽˆLœLÍÖSMŽˆLœLÍÖSMHŽˆLœLÍÑPÌHŽˆLœLÍÑPÌˆŽˆLœLÍÑPÌÈŽˆLœLÍÑPÍŽˆLœLÍÑPÍHŽˆLœLÍÔÕHŽˆLœLÍÔÕˆŽˆLœLÍÔÕÈŽˆLœLÍÔÕŽˆLœLÍÔÕHŽˆLœLÍÓÒÔØ[ŽˆYKœLÍÓÒÐØ[\HŽˆY_KÈœLÍÔ˜]ÈŽˆ˜[ÙKœLÍÓ›Û’X]ŽˆYKœLÍÒX]YŽˆ˜[ÙKœLÍÐÝ\™HŽˆYKœLÍÐØ[\Žˆ˜[ÙKœLÍÔÙX[Žˆ˜[ÙKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[ŽˆYKœLÍÐTHŽˆLœLÍÐTˆŽˆLœLÍÐTÈŽˆLœLÍÐTŽˆLœLÍÐTHŽˆLœLÍÖSLHŽˆLœLÍÖSLˆŽˆLœLÍÖSLÈŽˆLœLÍÖSMŽˆLœLÍÖSMHŽˆLœLÍÑPÌHŽˆLœLÍÑPÌˆŽˆLœLÍÑPÌÈŽˆLœLÍÑPÍŽˆLœLÍÑPÍHŽˆLœLÍÔÕHŽˆLœLÍÔÕˆŽˆLœLÍÔÕÈŽˆLœLÍÔÕŽˆLœLÍÔÕHŽˆLœLÍÓÒÔØ[ŽˆYKœLÍÓÒÓ\ÝŽˆYKœLÍÔÔŒHŽˆLœLÍÔÔŒˆŽˆLœLÍÔÔŒÈŽˆLœLÍÔÔŽˆLœLÍÔÔHŽˆLKÈœLÍÔ˜]ÈŽˆ˜[ÙKœLÍÓ›Û’X]ŽˆYKœLÍÒX]YŽˆ˜[ÙKœLÍÑ™\ˆŽˆYKœLÍÐØ[\Žˆ˜[ÙKœLÍÔÙX[Žˆ˜[ÙKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[ŽˆYKœLÍÑPÌHŽˆLœLÍÑPÌˆŽˆLœLÍÑPÌÈŽˆLœLÍÑPÍŽˆLœLÍÑPÍHŽˆLœLÍÔÕHŽˆLœLÍÔÕˆŽˆLœLÍÔÕÈŽˆLœLÍÔÕŽˆLœLÍÔÕHŽˆLœLÍÓÒÔØ[ŽˆYKœLÍÓÒÓ\ÝŽˆYKœLÍÔÔŒHŽˆLœLÍÔÔŒˆŽˆLœLÍÔÔŒÈŽˆLœLÍÔÔŽˆLœLÍÔÔHŽˆLKÈœLÍÔ˜]ÈŽˆ˜[ÙKœLÍÓ›Û’X]ŽˆYKœLÍÒX]YŽˆ˜[ÙKœLÍÑžHŽˆYKœLÍÐØ[\Žˆ˜[ÙKœLÍÔÙX[Žˆ˜[ÙKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[ŽˆYKœLÍÐTHŽˆLœLÍÐTˆŽˆLœLÍÐTÈŽˆLœLÍÐTŽˆLœLÍÐTHŽˆLœLÍÖSLHŽˆLœLÍÖSLˆŽˆLœLÍÖSLÈŽˆLœLÍÖSMŽˆLœLÍÖSMHŽˆLœLÍÑPÌHŽˆLœLÍÑPÌˆŽˆLœLÍÑPÌÈŽˆLœLÍÑPÍŽˆLœLÍÑPÍHŽˆLœLÍÔÕHŽˆLœLÍÔÕˆŽˆLœLÍÔÕÈŽˆLœLÍÔÕŽˆLœLÍÔÕHŽˆLœLÍÓÒÔØ[ŽˆYKœLÍÓÒÓ\ÝŽˆYKœLÍÔÔŒHŽˆLœLÍÔÔŒˆŽˆLœLÍÔÔŒÈŽˆLœLÍÔÔŽˆLœLÍÔÔHŽˆLKÈœLÍÔ˜]ÈŽˆ˜[ÙKœLÍÓ›Û’X]Žˆ˜[ÙKœLÍÒX]YŽˆYKœLÍÐÛÛÚÙYŽˆYKœLÍÐØ[\ŽˆYKœLÍÔÙX[Žˆ˜[ÙKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[ŽˆYKœLÍÐTHŽˆLœLÍÐTˆŽˆLœLÍÐTÈŽˆLœLÍÐTŽˆLœLÍÐTHŽˆLœLÍÖSLHŽˆLœLÍÖSLˆŽˆLœLÍÖSLÈŽˆLœLÍÖSMŽˆLœLÍÖSMHŽˆLœLÍÑPÌHŽˆLœLÍÑPÌˆŽˆLœLÍÑPÌÈŽˆLœLÍÑPÍŽˆLœLÍÑPÍHŽˆLœLÍÔÕHŽˆLœLÍÔÕˆŽˆLœLÍÔÕÈŽˆLœLÍÔÕŽˆLœLÍÔÕHŽˆLœLÍÓÒÔØ[ŽˆYKœLÍÓÒÓ\ÝŽˆYKœLÍÔÔŒHŽˆLœLÍÔÔŒˆŽˆLœLÍÔÔŒÈŽˆLœLÍÔÔŽˆLœLÍÔÔHŽˆLœLÍÓÒÐØ[\HŽˆY_KÈœLÍÔ˜]ÈŽˆ˜[ÙKœLÍÓ›Û’X]Žˆ˜[ÙKœLÍÒX]YŽˆYKœLÍÔ™]ŽˆYKœLÍÐØ[\ŽˆYKœLÍÔÙX[ŽˆYKœLÍÐÛÜ™HŽˆÍKœLÍÐÚ[Žˆ˜[ÙKœLÍÓÒÑPÈŽˆYKœLÍÓÒÔÕŽˆYKœLÍÓÒÔØ[ŽˆYKœLÍÓÒÓ\ÝŽˆYKœLÍÓÒÔÔˆŽˆYKœLÍÓÒÐ›ÝŽˆYKœLÍÓÒÐØ[\HŽˆY_WKÚ[[™Ù\ÏVÖÞÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆ[KÈœLÍÖSLHŽˆL_KÈœLÍÖSMHŽˆL_KÈœLÍÖSMHŽˆ[KÈœLÍÑPÌHŽˆL_KÈœLÍÑPÍHŽˆL_KÈœLÍÑPÍHŽˆ[KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆ[KÈœLÍÓÒÔØ[Žˆ˜[Ù_WKÞÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆ[KÈœLÍÖSLHŽˆL_KÈœLÍÖSMHŽˆL_KÈœLÍÖSMHŽˆ[KÈœLÍÑPÌHŽˆL_KÈœLÍÑPÍHŽˆL_KÈœLÍÑPÍHŽˆ[KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆ[KÈœLÍÓÒÔØ[Žˆ˜[Ù_KÈœLÍÓÒÐØ[\HŽˆ˜[Ù_WKÞÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆ[KÈœLÍÖSLHŽˆL_KÈœLÍÖSMHŽˆL_KÈœLÍÖSMHŽˆ[KÈœLÍÑPÌHŽˆL_KÈœLÍÑPÍHŽˆL_KÈœLÍÑPÍHŽˆ[KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆ[KÈœLÍÓÒÔØ[Žˆ˜[Ù_KÈœLÍÓÒÓ\ÝŽˆ˜[Ù_KÈœLÍÔÔŒHŽˆL_KÈœLÍÔÔHŽˆL_KÈœLÍÔÔHŽˆ[WKÞÈœLÍÑPÌHŽˆL_KÈœLÍÑPÍHŽˆL_KÈœLÍÑPÍHŽˆ[KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆ[KÈœLÍÓÒÔØ[Žˆ˜[Ù_KÈœLÍÓÒÓ\ÝŽˆ˜[Ù_KÈœLÍÔÔŒHŽˆL_KÈœLÍÔÔHŽˆL_KÈœLÍÔÔHŽˆ[WKÞÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆ[KÈœLÍÖSLHŽˆL_KÈœLÍÖSMHŽˆL_KÈœLÍÖSMHŽˆ[KÈœLÍÑPÌHŽˆL_KÈœLÍÑPÍHŽˆL_KÈœLÍÑPÍHŽˆ[KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆ[KÈœLÍÓÒÔØ[Žˆ˜[Ù_KÈœLÍÓÒÓ\ÝŽˆ˜[Ù_KÈœLÍÔÔŒHŽˆL_KÈœLÍÔÔHŽˆL_KÈœLÍÔÔHŽˆ[WKÞÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆL_KÈœLÍÐTHŽˆ[KÈœLÍÖSLHŽˆL_KÈœLÍÖSMHŽˆL_KÈœLÍÖSMHŽˆ[KÈœLÍÑPÌHŽˆL_KÈœLÍÑPÍHŽˆL_KÈœLÍÑPÍHŽˆ[KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆL_KÈœLÍÔÕHŽˆ[KÈœLÍÓÒÔØ[Žˆ˜[Ù_KÈœLÍÓÒÓ\ÝŽˆ˜[Ù_KÈœLÍÔÔŒHŽˆL_KÈœLÍÔÔHŽˆL_KÈœLÍÔÔHŽˆ[KÈœLÍÓÒÐØ[\HŽˆ˜[Ù_WKÞÈœLÍÓÒÑPÈŽˆ˜[Ù_KÈœLÍÓÒÔÕŽˆ˜[Ù_KÈœLÍÓÒÔØ[Žˆ˜[Ù_KÈœLÍÓÒÓ\ÝŽˆ˜[Ù_KÈœLÍÓÒÔÔˆŽˆ˜[Ù_KÈœLÍÓÒÐ›ÝŽˆ˜[Ù_KÈœLÍÓÒÐØ[\HŽˆ˜[Ù_WWB™›ÜŠÛÛœÝÚKWHÙˆ›Ý]\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛLÍÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍÊJKš\ÜÝY\ÊJBˆYŠOOOL
^Âˆ\ÜÙ\
ÚXÚÌLÍÊË‹‹œKLÍÐTNL_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPHYÚY[™H™]šY]ÈÛ›HŠJJBˆ\ÜÙ\
ÚXÚÌLÍÊË‹‹œKLÍÓÒÔØ[™˜[Ù_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPˆÝØY™]HŠJJBˆBˆ›ÜŠÛÛœÝˆÙˆÚ[[™Ù\ÖÚWJX\ÜÙ\
ÛLÍÊË‹‹œK‹‹žŸJK”ÓÓ‹œÝš[™ÚYžJŠJBŸB˜ÛÛœÝY˜]OŠÙ˜]ØØ[ÍŠÎJ™˜]LÍÕØ]\ŽY˜]LÍÓ[Î“X]›Z[ŠÌY˜]
KØ]ŒK]Y˜N‹KY˜N‹KLÍÔ›ÛÙŽY_JB™›ÜŠÛÛœÝÚËX^HÙˆÖÉÜLÍÓÝ\‘˜]	ËWKÉÜLÍÐš\™	ËMWKÉÜLÍÔÜšÉËÌKÉÜLÍÓÝÐÛZ[IË×KÉÜLÍÓÝÔ›ÙXÝ	ËLKÉÜLÍÑ^˜SX[‰ËŽNWWJ^ÂˆÛÛœÝO^ÜLÍÓÝ\‘˜]ˆVÉÜLÍÐš\™	Ë	ÜLÍÔÜšÉ×Kš[˜ÛY\ÊÊKÚ×NY_Bˆ\ÜÙ\
ZÛLÍÊË‹‹œK‹‹žŠX^
_JKÊBˆ\ÜÙ\
ÛLÍÊË‹‹œK‹‹žŠX^
ËŒJ_JKÊBŸB˜ÛÛœÝ˜[YY^Ë‹‹œ›Ý]\ÖÍWKLÍÓ˜[YYYKLÍÓš]ŽLÍÔÛŽLLÍÔÜÎŒLÌŒLÍÕŒÍLŒLÍÒ[NYKLÍÑ\žNŒMKLÍÐÛÛÝ\“ÜÜÎY_B˜ÛÛœÝžO^Ë‹‹œ›Ý]\ÖÍKLÍÐÝ\™QžNYKLÍÓ˜]ŒŒLÍÑ\KLÍÐ\™XNŒKLÍÔÝ\™˜XÙNYKLÍÔÝ[ŽŒLLÍÐÚ]ŒŒLÍÐ™[ŽŒLB˜ÛÛœÝÜXÙO^ÜLÍÓXXÙNYKLÍÔÜXÙNYKLÍÐYŽŒŒLÍÐŒNŒLLÍÒPNŒÌLÍÒPŽŒMKLÍÔØYŽŒLB˜ÛÛœÝÝ[^Ë‹‹œ›Ý]\ÖÌ×KLÍÔØ]\ÎYKLÍÔÓØYLLÍÔÓÎLLÍÔÝ[Y_B˜ÛÛœÝÛÛ^ÜLÍÐÚ[™˜[ÙKLÍÑœ›Þ™[ŽYKLÍÕ[\‹LNLÍÓ›Û’X]™˜[ÙKLÍÑœ™Y^™PØ]YKLÍÔÝ\™˜XÙNYKLÍÓÚ[ŽMLB™›ÜŠÛÛœÝHÙˆÛ˜[YYžKÜXÙKÝ[ÛÛË‹‹›˜[YYLÍÕ[œ]NYKLÍÔÛŽŒŒKË‹‹›˜[YYLÍÕ[œ]NYKLÍÐÚÜYKLÍÔÛŽŒLKÜLÍÔÝ[žNYKLÍÔÙ\ŽYKLÍÔNŒLLÍÓT“NŒLÍÐš\™YKLÍÓÝ\‘˜]™˜[Ù_KÜLÍÐš[™\ŽŒËLKLÍÒ[Z]][ÛŽY_KÜLÍÐ’NŒLLÍÔÎŒLKÜLÍÑ˜]YYK˜[œÎ‹ŒŸKÜLÍÐ›YNŒLLÍÑXÛÎYKLÍÑÛ^™NY_KÜLÍÔÜÎŒŒŒLÍÕŒÌWJX\ÜÙ\
ZÛLÍÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÍÊJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹œ›Ý]\ÖÍWKLÍÐÛÜ™NÍŽN_KË‹‹œ›Ý]\ÖÍ—KLÍÔÙX[™˜[Ù_KË‹‹œ›Ý]\ÖÌWKLÍÐØ[\™˜[Ù_KË‹‹›˜[YYLÍÕŒÍLŒ_KË‹‹›˜[YYLÍÔÜÎŒLÌŒ_KË‹‹›˜[YYLÍÔÛŽL_KË‹‹›˜[YYLÍÕ[œ]NYKLÍÔÛŽŒŒ_KË‹‹›˜[YYLÍÑ\žNŒMŸKË‹‹›˜[YYLÍÔÎŒ_KË‹‹›˜[YYLÍÓš]ŽŒ_KË‹‹™žKLÍÐ\™XNŒKŒ_KË‹‹™žKLÍÑ\KŒ_KË‹‹™žKLÍÔÝ\™˜XÙN™˜[Ù_KË‹‹™žKLÍÔÝ[ŽŒL_KË‹‹œÜXÙKLÍÐYŽŒŒ_KË‹‹œÜXÙKLÍÒPŽŒMŸKË‹‹œÜXÙKLÍÔØYŽŒL_KË‹‹œÝ[LÍÔÓÎ_KË‹‹œÝ[LÍÔÝ[™˜[Ù_KË‹‹˜ÛÛLÍÔÝ\™˜XÙN™˜[Ù_WJX\ÜÙ\
ÛLÍÊJK”ÓÓ‹œÝš[™ÚYžJJJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌLÍÈ™\ÝXÝ\™YYX]8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÍËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÍÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÍËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝL
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÍ×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÍËLÍËLKLÍ×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÍËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÍÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÎ[ÏO˜Ø[Ê	ÐÛÛ\™\ÜÙYÝ\™	ËË‹‹œØ[\KLÎ[™[YKLÎX™[YKLÎXŽYKLÎ\ÙNYKLÎYYKLÎÓÎŒLÎÛYKLÎÝNŒÌLÎ\ÎŒKŒKLÎÛŽŒLLÎÙŒKKLÎÎŒKLÎYNŒŒKLÎY[Œ‹KLÎŽŒ‹KLÎÌNŒMKLÎÌŽŒLLÎYŽŒŒLÎŒNŒL›ÝZ[ŽŒMKØ\˜Ž˜]KØ]ŒK˜[œÎŒ]Y˜NŒ‹Y˜NŒKÛYYØLÎŒÛYYØMŽŒ[š[X[™˜[ÙKÚÛŒÝYØ\ŽŒ‹YYŒKšXœ™NŒKÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒLŒËLÎ[ÎÌLÎ\Ž‹ŒKLÎÛÞNYKLÎÛØYÎYKLÎØ]YKLÎX\YKLÎYÎYKLÎØY™NYKLÎÙYYYK‹‹›ßJKÛLÎ[ÏO˜ÚXÚÌLÎ
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÎ
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÎ
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÎY™˜[Ù_KÜLÎ[™[™˜[Ù_KÜLÎXŽ™˜[Ù_KÜLÎX™[™˜[Ù_KÜLÎ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÎÓÎŒLKÜLÎÛ™˜[Ù_KÜLÎÝ\ŽY_KÜLÎÎYKLÎ›ÛÙŽYKÛÙ][NŒLŒ_KÜLÎœ™YNYKLÎ›ÛÙŽY_KÜLÎ’YKLÎ›ÛÙŽY_KÜLÎ”ÎY_KÜLÎÝNŒÌŒ_KÜLÎ\ÎŒKŒL_KÜLÎÛŽŒLŒ_KÜLÎÙŒKL_KÜLÎÎŒKŒ_KÜLÎYNŒŒL_KÜLÎY[Œ‹L_KÜLÎŽŒ‹L_KÜLÎÌNŒMKŒ_KÜLÎÌŽŒLŒ_KÜLÎYŽŒŒŒ_KÜLÎŒNŒLŒ_KÜLÎÛÞN™˜[Ù_KÜLÎÛØYÎ™˜[Ù_KÜLÎØ]™˜[Ù_KÜLÎÙNY_KÜLÎX\™˜[Ù_KÜLÎYÎ™˜[Ù_KÜLÎØY™N™˜[Ù_KÜLÎÙYY™˜[Ù_KÜLÎ[ÎÍ_KÜLÎ[ÎÍKŒ_KÜ›ÝZ[ŽŒLËØØ[ŒLM_KÜ›ÝZ[ŽŒL‹ŽNKØØ[ŒLMŽMŸKÜLÎ\Ž‹ŒN_KÜLÎ\Ž‹ŒŒ_KÜLÎžNYKLÎŽ_KÜLÎYKLÎ›ÛÙŽY_KÜLÎYKLÎ›ÛÙŽYKLÎ‘NŒLÌKÜLÎÌNŽ_KÜLÎYŽŽ_KÜLÎÜXÙNY_KÛÚ[YK˜[œÎ‹ŒL_WJX\ÜÙ\
ÛLÎ

K”ÓÓ‹œÝš[™ÚYžJ
JB‚™›ÜŠÛÛœÝHÙˆÞÜLÎ\Ž‹ŒŸKÜLÎ[ÎÍŽN_KÜ›ÝZ[ŽŒLËŒKØØ[ŒLMKŒKÜLÎžNYKLÎŽLKÜLÎYKLÎ‘NŒLÎ›ÛÙŽY_KÛÚ[YK˜[œÎ‹Œ_KÜLÎÜXÙNYKLÎPNŒÌLÎPŽŒMKLÎXXÙNYKLÎØYŽŒLWJX\ÜÙ\
ZÛLÎ
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÎ
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜLÎ[ÎÍ_KÜ›ÝZ[ŽŒLËØØ[ŒLM_WJX\ÜÙ\
ÚXÚÌLÎ
JKš\ÜÝY\ËœÛÛYJOš[˜ÛY\Ê	Ð›Ý[™\žH™]šY]ÉÊJJB‚˜ÛÛœÛÛK›ÙÊ	ÌLÎÛÛ\™\ÜÙYÝ\™8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÎLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÎ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÎLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝLÊBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÎÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÎLÎLKLÎJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÎK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÎ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌLÎO[ÏO˜Ø[Ê	Ò[™\ÝšX[ZXÙIËË‹‹œØ[\KLÎT[™[YKLÎSX™[YKLÎSXŽYKLÎU\ÙNYKLÎRYYKÙ\š[™Î›[XÚÎ›[›ÝZ[ŽŒKØ\˜ŽŒMË˜]ŒØ]Œ˜[œÎŒÝYØ\ŽŒMKYYŒ[š[X[™˜[ÙKÚÛŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒ][›ÛŒšXœ™NŒKÜ™Ø[šXÎŒKÛ[ÛÎŒ\ž]š]ÛŒØØ[ÍËLÎTÓÎŒLLÎTÝ[YKLÎUÛYKLÎU˜YNYKLÎQØÎYKLÎP˜\Ú\ÎYKLÎSX\YKLÎSX]š^YKLÎT™YŽŒLLÎSÜšYÎŒLKLÎUÔÎŒŒLÎPØ\ŒLLÎQš[ŽLLÎTšYÚYYKLÎPÛÝ[ÝLNŒLLÎPÛÝ[ÝLŽŒLLÎPÛÝ[ÝLÎŒLLÎPÛÝ[ÝMŒLLÎPÛÝ[ÝMNŒLLÎPÛÝ[LNŒLLÎPÛÝ[LŽŒLLÎPÛÝ[LÎŒLLÎPÛÝ[MŒLLÎPÛÝ[MNŒLLÎPÛÝ[]LNŒLLÎPÛÝ[]LŽŒLLÎPÛÝ[]LÎŒLLÎPÛÝ[]MŒLLÎPÛÝ[]MNŒLLÎPXœÙ[ŽYKLÎPXœÙ[ÎYKLÎPXœÙ[YKLÎPXœÙ[NYKLÎTŽŒŒKLÎT“X^ŒŒKLÎPÝNKLÎPÝSX^KLÎP\ÎŒŒ‹LÎP\ÓX^ŒŒ‹LÎTÛŽŒMLLÎTÛ“X^ŒMLLÎPÙŒKKLÎRÎŒKLÎSYNŒŒKLÎSY[Œ‹KLÎTŒLLÎQÎŒLLÎTŒLLÎULÎQš[˜[LLÎQÜ›Ý\ŒLLÎTŒLÎUŒLÎPÓNŒKLÎQ“NŒŒLÎP™[ŽŒLLÎTÛÜŽŒLLÎP‘ÎŒLÎTÑÎŒLÎTÓÎŒLLÎQœZ]Œ‹LÎP\NYKLÎT]LLÎQÝÛŽYK‹‹›ßJKÛLÎO[ÏO˜ÚXÚÌLÎJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛLÎJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÎJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜLÎRY™˜[Ù_KÜLÎT[™[™˜[Ù_KÜLÎSXŽ™˜[Ù_KÜLÎSX™[™˜[Ù_KÜLÎU\ÙN™˜[Ù_KÚØØ[ŒMKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜLÎUÛ™˜[Ù_KÜLÎU˜YN™˜[Ù_KÜLÎQØÎ™˜[Ù_KÜLÎSX\™˜[Ù_KÜLÎSX]š^™˜[Ù_KÜLÎP˜\Ú\Î™˜[Ù_KÜLÎT™YŽŒKÜLÎSÜšYÎŒŒKÜLÎUÔÎŒNKŽN_KÜLÎQš[ŽNKŽN_KÜLÎPØ\ŒKÜLÎQš[ŒL_KÜLÎQ›^Y_KÜLÎTÝ[™˜[Ù_KÜLÎSÝ\ŽY_KÝ[š]ˆ›[ŸKÜLÎSXXÙNY_KÜLÎSZ^YKLÎPYŽŒŒLÎPŒNŒLŒ_KÜLÎTÝÛ™NYKLÎRÎKŒ_KÜLÎP\NYKLÎT]LŒ_KÜLÎPÛÝ[ÝLNŒL_KÜLÎPÛÝ[ÝMNŒL_KÜLÎPÛÝ[ÝMN›[KÜLÎPÛÝ[LNŒL_KÜLÎPÛÝ[MNŒL_KÜLÎPÛÝ[MN›[KÜLÎPÛÝ[]LNŒL_KÜLÎPÛÝ[]MNŒL_KÜLÎPÛÝ[]MN›[KÜLÎPXœÙ[Ž™˜[Ù_KÜLÎPXœÙ[Î™˜[Ù_KÜLÎPXœÙ[™˜[Ù_KÜLÎPXœÙ[N™˜[Ù_KÜLÎTŽŒŒLLKÜLÎT“X^ŽN_KÜLÎPÝNKŒ_KÜLÎPÝSX^ŽN_KÜLÎP\ÎŒŒŒ_KÜLÎP\ÓX^ŽN_KÜLÎTÛŽŒMLŒ_KÜLÎTÛ“X^ŽN_KÜLÎPÙŒKL_KÜLÎRÎŒKŒ_KÜLÎSYNŒŒL_KÜLÎSY[Œ‹L_KÜLÎTŒLŒ_KÜLÎQÎŒLŒ_KÜLÎTŒLŒ_KÜLÎUŒ_KÜLÎQš[˜[LŒ_KÜLÎQÜ›Ý\ŒLŒ_KÜLÎQœZ]Œ‹Œ_KÜLÎQœZ]ŒŽKÜLÎQœZ]Ì_KÜLÎP\N™˜[Ù_KÜLÎQÝÛŽ™˜[Ù_KÜLÎPÓNŒKÜLÎQ“NŒNKŽN_KÜLÎQ“NŒKLÎTÓÎŒL_KÜLÎTÑÎ‹Œ_KÜLÎP‘Î‹Œ_KÜLÎP™[ŽŒL_KÜLÎTÛÜŽ›[KÜLÎPÓÎY_KÜLÎTXÝ[ŽY_KÜLÎTŒ_KÜLÎU\ÙNYKLÎUŒ_KÜLÎUŒ_KÜLÎTÓÎŒLÎP™[ŽŒLÎTÛÜŽŒWJX\ÜÙ\
ÛLÎJ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚™›ÜŠ]HÙˆÞÜLÎTšYÚY™˜[ÙKLÎQ›^YKLÎPØ\›[LÎQš[›[KÝ[š]ˆ›[‹[œÚ]NŒKŒ_KÜLÎSZ^YKLÎPYŽŒŒLÎPŒNŒLLÎSXXÙNYKLÎTØYŽŒLLÎTÝÛ™NYKLÎRÎKLÎP\NYKLÎT]LKÜLÎTŒLLÎT\ÙNY_KÜLÎTXÝ[ŽYKLÎPÛÝYYKLÎPÓÎYKLÎQØ\ÎY_KÜLÎU\ÙNYKLÎQœZ]KLÎT™YŽŒM‹LÎUÔÎŒÌ‹LÎUWJX\ÜÙ\
ZÛLÎJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌLÎJJKš\ÜÝY\ÊJB‚™›ÜŠÛÛœÝÚK—HÙˆÌLKKLMKMKËKËË‹ËKLLKKËKLLKŒ‹‹‹NËKMË‹LKŒ‹‹KLMKLËKL‹NKLŒMMËLNKLKL‹KL‹LLKLËKKKKLLKLKŒKLLLKLKLKLËMKËKLLM‹KM‹KNKLLMK™[šY\Ê
J^ÂˆÛÛœÝO^ÜLÎQœZ]šJÌKLÎT™YŽ‹LÎUÔÎŒŠ‹LÎSÜšYÎ‹LÎTÜXÚX[YKLÎTÝÛ™NYKLÎRÎ_Bˆ\ÜÙ\
ZÛLÎJJKÝš[™ÊJÌJJBˆ\ÜÙ\
ÛLÎJË‹‹œKLÎUÔÎŒŠ‹KŒ_JJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌLÎH[™\ÝšX[ZXÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÎKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝLÎH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌLÎKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍŠBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠLÎWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌLÎKLÎKLKLÎWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLLÎKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌLÎH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌM[ÏO˜Ø[Ê	Ò[™\ÝšX[[	ËË‹‹œØ[\KM[™[YKMX™[YKMXŽYKM\ÙNYKMYYKÙ\š[™Î›[XÚÎ›[›ÝZ[ŽŒKØ\˜ŽŒMË˜]ŒØ]Œ˜[œÎŒÝYØ\ŽŒMKYYŒ[š[X[™˜[ÙKÚÛŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒ][›ÛŒšXœ™NŒKÜ™Ø[šXÎŒKÛ[ÛÎŒ\ž]š]ÛŒØØ[ÍËMÓÎŒLMÝ[YKMÛYKM˜YNYKMØÎYKM˜\Ú\ÎYKMX\YKMX]š^YKM™YŽŒLMÜšYÎŒLKMÔÎŒŒMØ\ŒLMš[ŽLMšYÚYYKMÛÝ[ÝLNŒLMÛÝ[ÝLŽŒLMÛÝ[ÝLÎŒLMÛÝ[ÝMŒLMÛÝ[ÝMNŒLMÛÝ[LNŒLMÛÝ[LŽŒLMÛÝ[LÎŒLMÛÝ[MŒLMÛÝ[MNŒLMÛÝ[]LNŒLMÛÝ[]LŽŒLMÛÝ[]LÎŒLMÛÝ[]MŒLMÛÝ[]MNŒLMXœÙ[ŽYKMXœÙ[ÎYKMXœÙ[YKMXœÙ[NYKMÛÝ[LLNŒLMÛÝ[LLŽŒLMÛÝ[LLÎŒLMÛÝ[LMŒLMÛÝ[LMNŒLMÛÝ[L]LNŒLMÛÝ[L]LŽŒLMÛÝ[L]LÎŒLMÛÝ[L]MŒLMÛÝ[L]MNŒLMÛÝ[LLNŒLMÛÝ[LLŽŒLMÛÝ[LLÎŒLMÛÝ[LMŒLMÛÝ[LMNŒLMXœÙ[LÎYKMXœÙ[MYKMXœÙ[MNYKMXœÙ[MŽYKMÝ\™[ŽŒM[Z]™[ŽLŒMXÝX[™[ŽLŒMÝ\”ÛÜŽŒM[Z]ÛÜŽLŒMXÝX[ÛÜŽLŒMÝ\”ÓÎŒM[Z]ÓÎLŒMXÝX[ÓÎLŒMÝNKM\ÎŒŒ‹MÛŽŒLMÙŒKKMÎŒKMYNŒŒKMY[Œ‹KMŽŒ‹KMXÙNŒM™YŒMØ[ŒM\ÜŒM™[ŽŒLM›YNŒMØ\ŽŒMÚŒM™]NŒMÌÎŒMÍŒM]ŒMÜŽŒMÚÚ[ŽŒM\˜NŒM[™ŒM™[ÎŒMŒMÛÜŽŒLMÛŽŒM\ÝŒMšXŽŒMØXÎŒMÛNŒMÓÎŒLMÝNŒMÝXÎŒMÝ[ŽŒMÛÜ˜ŽŒMÑNŒMÛÛYYKM™\ÚYX[YKM[YKMØÛÜNYKMœZ]Œ‹MX\ÜÎŒKM˜]ÚŒ‹MÝÛŽYK‹‹›ßJKÛM[ÏO˜ÚXÚÌM
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛM
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMY™˜[Ù_KÜM[™[™˜[Ù_KÜMXŽ™˜[Ù_KÜMX™[™˜[Ù_KÜM\ÙN™˜[Ù_KÚØØ[ŒMKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMÛ™˜[Ù_KÜM˜YN™˜[Ù_KÜMØÎ™˜[Ù_KÜMX\™˜[Ù_KÜMX]š^™˜[Ù_KÜM˜\Ú\Î™˜[Ù_KÜM™YŽŒKÜMÜšYÎŒŒKÜMÔÎŒNKŽN_KÜMš[ŽNKŽN_KÜMØ\ŒKÜMš[ŒL_KÜM›^Y_KÜMÝ[™˜[Ù_KÜMÝ\ŽY_KÝ[š]ˆ›[ŸKÜMXXÙNY_KÜMZ^YKMYŽŒŒMŒNŒLŒ_KÜMÝÛ™NYKMÎKŒ_KÜM\NYKM]LŒ_KÜMÛÝ[ÝLNŒL_KÜMÛÝ[ÝMNŒL_KÜMÛÝ[ÝMN›[KÜMÛÝ[LNŒL_KÜMÛÝ[MNŒL_KÜMÛÝ[MN›[KÜMÛÝ[]LNŒL_KÜMÛÝ[]MNŒL_KÜMÛÝ[]MN›[KÜMXœÙ[Ž™˜[Ù_KÜMXœÙ[Î™˜[Ù_KÜMXœÙ[™˜[Ù_KÜMXœÙ[N™˜[Ù_KÜMÝ\™[Ž‹Œ_KÜMXÝX[™[ŽLŒ_KÜM[Z]™[Ž›[KÜMÝ\”ÛÜŽ‹Œ_KÜMXÝX[ÛÜŽLŒ_KÜM[Z]ÛÜŽ›[KÜMÝ\”ÓÎ‹Œ_KÜMXÝX[ÓÎLŒ_KÜM[Z]ÓÎ›[KÜMÝNKŒ_KÜM\ÎŒŒŒ_KÜMÛŽŒLŒ_KÜMÙŒKL_KÜMÎŒKŒ_KÜMYNŒŒL_KÜMY[Œ‹L_KÜMŽŒ‹L_KÜMXÙNŒÍLŒ_KÜM™YŒLŒ_KÜMØ[ŒÍLŒ_KÜM\ÜŒLŒ_KÜM™[ŽŒLŒ_KÜM›YNŒLŒ_KÜMØ\ŽŒLŒ_KÜMÚŒLŒ_KÜM™]NŒLŒ_KÜMÌÎÍLŒ_KÜMÍÍLŒ_KÜM]ŒLŒ_KÜMÜŽŒLŒ_KÜMÚÚ[ŽLŒ_KÜM\˜NŽŒ_KÜM[™ŒLŒ_KÜM™[ÎŒLŒ_KÜMŒÍLŒ_KÜMÛÜŽŒLŒ_KÜMÛŽLŒ_KÜM\ÝŒ_KÜMšXŽŒÌŒ_KÜMØXÎŒŒŒ_KÜMÛNŒLŒ_KÜMÓÎŒLŒ_KÜMÝNŒÌÌŒ_KÜMÝXÎŒ_KÜMÝ[ŽŒLŒ_KÜMÛÜ˜ŽLŒ_KÜMÑNŒMLŒ_KÜMÛÛY™˜[Ù_KÜM\]ZYY_KÜM[™˜[Ù_KÜMØÛÜN™˜[Ù_KÜMœZ]ŒŽKÜMœZ]ÌKÜM™\ÚYX[™˜[Ù_KÜMX\ÜÎŒKÜM˜]ÚŒKŽN_KÜMÝÛŽ™˜[Ù_KÜMÛNŒ_KÜM]NY_KÜMÓÎŒL_KÜMXÙNŒ_KÜMÝÙY]YKMXÙNŒÌËMØ[KÜMÝÙY]YKM\ÜŽLÌ‹ŒKMØ[KÜMÓÎŒM™[ŽŒMÛÜŽŒWJX\ÜÙ\
ÛM

K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝ\]ZY^ÜMÛÛY™˜[ÙKM\]ZYY_B™›ÜŠÛÛœÝHÙˆÞÜMšYÚY™˜[ÙKM›^YKMØ\›[Mš[›[KÝ[š]ˆ›[‹[œÚ]NŒKŒ_KÜMZ^YKMYŽŒŒMŒNŒLMXXÙNYKMØYŽŒLMÝÛ™NYKMÎKM\NYKM]LK\]ZYÜMÝÙY]YKMXÙNŒÌ‹MØ[M\ÜŽLÌŸKÜMÑNŒMLMÛÜ˜ŽLKÜMÓÎŽKŽKMÝ[™˜[Ù_WJX\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜMÛÝ[LLNŒL_KÜMÛÝ[LMNŒL_KÜMÛÝ[LMN›[KÜMÛÝ[L]LNŒL_KÜMÛÝ[L]MNŒL_KÜMÛÝ[L]MN›[KÜMÛÝ[LLNŒL_KÜMÛÝ[LMNŒL_KÜMÛÝ[LMN›[KÜMXœÙ[LÎ™˜[Ù_KÜMXœÙ[M™˜[Ù_KÜMXœÙ[MN™˜[Ù_KÜMXœÙ[MŽ™˜[Ù_WJX\ÜÙ\
ÛM
Ë‹‹›\]ZY‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJB™›ÜŠÛÛœÝÚK—HÙˆÌLKKLMKMKËKËË‹ËKLLKKËKLLKŒ‹‹‹NËKMË‹LKŒ‹‹KLMKLËKL‹NKLŒMMËLNKLKL‹KL‹LLKLËKKKKLLKLKŒKLLLKLKLKLËMKËKLLM‹KM‹KNKLLMK™[šY\Ê
J^ÂˆÛÛœÝO^ÜMœZ]šJÌKM™YŽ‹MÔÎŒŠ‹MÜšYÎ‹MÜXÚX[Y_Bˆ\ÜÙ\
ZÛM
JKÝš[™ÊJÌJJBˆ\ÜÙ\
ÛM
Ë‹‹œKMÔÎŒŠ‹KŒ_JJBˆ\ÜÙ\
ÛM
Ë‹‹œKMØÛÜN™˜[Ù_JJBŸBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌM[™\ÝšX[[8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌLÎWVÌL×KXË”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LN	ÊBˆ\ÜÙ\
œÛXÙJŠK™]™\žJO™›Ü›Kš[˜ÛY\Ê	Ü[Üˆ\°êYIÊJJBˆ\ÜÙ\™\]X[
Ì×K[š]	ØÙKÙÉÊBˆ\ÜÙ\™\]X[
ÌLK[š]	ØÙKÛ[	ÊBˆ\ÜÙ\™\]X[
Í—K›K	ÐXœÙ[ÌYÉÊBˆ\ÜÙ\™\]X[
ÌL×K›K	ÐXœÙ[Ì[[	ÊBˆ\ÜÙ\
[š[˜ÛY\Ê	Ñ›Üˆ\]ZYØ[\\ÈÙ[XÝÚXÚÜÚ[M	ÊJBŸB‚žÂˆÛÛœÝY\›ÝÜÖÌMLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝM0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™Ý
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMMLKMJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌM›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMO[ÏO˜Ø[Ê	Õ™YÙ]X›HZXÙHÛÛ˜Ù[˜]IËË‹‹œØ[\KMT[™[YKMSX™[YKMSXŽYKMU\ÙNYKMRYYKÙ\š[™Î›[XÚÎ›[›ÝZ[ŽŒKØ\˜ŽŒMË˜]ŒØ]Œ˜[œÎŒÝYØ\ŽŒMKYYŒ[š[X[™˜[ÙKÚÛŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒ][›ÛŒšXœ™NŒKÜ™Ø[šXÎŒKÛ[ÛÎŒ\ž]š]ÛŒØØ[ÍËMTÓÎŒLMTÝ[YKMUÛYKMU˜YNYKMQØÎYKMP˜\Ú\ÎYKMSX\YKMSX]š^YKMT™YŽŒLMSÜšYÎŒLKMUÔÎŒŒMPØ\ŒLMQš[ŽLMTšYÚYYKMPÛÝ[ÝLNŒLMPÛÝ[ÝLŽŒLMPÛÝ[ÝLÎŒLMPÛÝ[ÝMŒLMPÛÝ[ÝMNŒLMPÛÝ[LNŒLMPÛÝ[LŽŒLMPÛÝ[LÎŒLMPÛÝ[MŒLMPÛÝ[MNŒLMPÛÝ[]LNŒLMPÛÝ[]LŽŒLMPÛÝ[]LÎŒLMPÛÝ[]MŒLMPÛÝ[]MNŒLMPXœÙ[ŽYKMPXœÙ[ÎYKMPXœÙ[YKMPXœÙ[NYKMT™Y”›ÛÙŽYKMUØ]\ŽYKMST“YKMQ[™YKMPÓNŒKMQ“NŒÌMTØ[ŒMS˜NŽMP™[ŽŒMSÐ™[ŽŒMQ™[ŽŒŒMTÓÎŒMLMSÔÓÎŒMQÓÎLMTÛÜŽŒÌMSÔÛÜŽŒMQÛÜŽŒLMTÝNŒÍÍLMSÔÝNŒMQÝNŒLLMTŒÌMSÔŒMQŒLMQÎŒÌMSÑÎŒMQÎŒLMTŽŒKMT“X^ŒKMPÝNKMPÝSX^KMP\ÎŒŒ‹MP\ÓX^ŒŒ‹MTÛŽŒMLMTÛ“X^ŒMLMPÙŒKKMPÙX^ŒKKMSY[Œ‹KMRÎŒKMSYNŒŒKMTÝÙY]YKMS™[ŽŒŒ‹‹›ßJKÛMO[ÏO˜ÚXÚÌMJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMRY™˜[Ù_KÜMT[™[™˜[Ù_KÜMSXŽ™˜[Ù_KÜMSX™[™˜[Ù_KÜMU\ÙN™˜[Ù_KÚØØ[ŒMKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMUÛ™˜[Ù_KÜMU˜YN™˜[Ù_KÜMQØÎ™˜[Ù_KÜMSX\™˜[Ù_KÜMSX]š^™˜[Ù_KÜMP˜\Ú\Î™˜[Ù_KÜMT™YŽŒKÜMSÜšYÎŒŒKÜMUÔÎŒNKŽN_KÜMQš[ŽNKŽN_KÜMPØ\ŒKÜMQš[ŒL_KÜMQ›^Y_KÜMTÝ[™˜[Ù_KÜMSÝ\ŽY_KÝ[š]ˆ›[ŸKÜMSXXÙNY_KÜMSZ^YKMPYŽŒŒMPŒNŒLŒ_KÜMTÝÛ™NYKMRÎKŒ_KÜMP\NYKMT]LŒ_KÜMPÛÝ[ÝLNŒL_KÜMPÛÝ[ÝMNŒL_KÜMPÛÝ[ÝMN›[KÜMPÛÝ[LNŒL_KÜMPÛÝ[MNŒL_KÜMPÛÝ[MN›[KÜMPÛÝ[]LNŒL_KÜMPÛÝ[]MNŒL_KÜMPÛÝ[]MN›[KÜMPXœÙ[Ž™˜[Ù_KÜMPXœÙ[Î™˜[Ù_KÜMPXœÙ[™˜[Ù_KÜMPXœÙ[N™˜[Ù_KÜMT™Y”›ÛÙŽ™˜[Ù_KÜMUØ]\Ž™˜[Ù_KÜMST“™˜[Ù_KÜMQ[™™˜[Ù_KÜMPÓNŒKÜMQ“N‹Ž_KÜMTØ[‹Œ_KÜMS˜N›[KÜMS]\ÚYKMPQÎŒLŒ_KÜMPØ\ÜÎYKMPÞNŒLŒ_KÜMSÐ™[Ž‹Œ_KÜMQ™[ŽŒŒŒ_KÜMP™[Ž›[KÜMSÔÓÎ‹Œ_KÜMQÓÎLŒ_KÜMTÓÎ›[KÜMSÔÛÜŽ‹Œ_KÜMQÛÜŽŒLŒ_KÜMTÛÜŽ›[KÜMSÔÝN‹Œ_KÜMQÝNŒLLŒ_KÜMTÝN›[KÜMSÔ‹Œ_KÜMQŒLŒ_KÜMT›[KÜMSÑÎ‹Œ_KÜMQÎŒLŒ_KÜMQÎ›[KÜMTŽŒKŒ_KÜMT“X^ŽNN_KÜMPÝNKŒ_KÜMPÝSX^ŽNN_KÜMP\ÎŒŒŒ_KÜMP\ÓX^ŽNN_KÜMTÛŽŒMLŒ_KÜMTÛ“X^ŽNN_KÜMPÙŒKL_KÜMPÙX^ŽNN_KÜMSY[Œ‹L_KÜMRÎŒKŒ_KÜMSYNŒŒL_KÜMUÚ^NY_KÜMUÚ^NYKMSZ[ÎYKMUÎŒLŒ_KÜMT™XÛÛŽY_KÜMTÝÙY]™˜[Ù_KÜMTÓÎŒMLKMQ“NKÜMP™[ŽŒKMQ“NKÜMQ“NŒŽKŽN_KÜMS™[Ž›[KÜMP™[ŽŒMTÛÜŽŒMTÓÎŒWJX\ÜÙ\
ÛMJ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚™›ÜŠÛÛœÝHÙˆÞÜMTšYÚY™˜[ÙKMQ›^YKMPØ\›[MQš[›[KÝ[š]ˆ›[‹[œÚ]NŒKŒ_KÜMSZ^YKMPYŽŒŒMPŒNŒLMSXXÙNYKMTØYŽŒLMTÝÛ™NYKMRÎKMP\NYKMT]LKÜMPØ\ÜÎYKMPÞNŒLMS]\ÚYKMPQÎŒLKÜMTØ[ŒKÛÙ][NŽ
ÌL
ŒŒ‹ŽNKÍNKÜMT™YŽKMSÜšYÎKMUÔÎŽ_KÜMUÚ^NYKMSZ[ÎYKMUÎŒLMT™XÛÛŽYKMU^Y_KÜMTÓÎŽKŽNKMTÝ[™˜[ÙKMQÓÎ‹ŒÌÌßKÜMT“X^Œ‹MTŽŒŸKÜMPÙX^‹ŒKMPÙ‹Œ_WJX\ÜÙ\
ZÛMJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJJKš\ÜÝY\ÊJB˜\ÜÙ\
ÛMJÜMPÙX^‹ŒKMPÙ‹ŒL_JJB˜\ÜÙ\
Ë”TÕ•\Ý[™Ô[‹™[šY\Ê›ÝÜÖÌMVÌL×K	ÌŒ‹LL‹LN	ÊKœÛXÙJŠK™]™\žJO™›Ü›Kš[˜ÛY\Ê	Ý™YÙ]X›HZXÙIÊJJB‚˜ÛÛœÛÛK›ÙÊ	ÌMH™YÙ]X›HZXÙHÛÛ˜Ù[˜]H8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍŠBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMKMKLKMWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌM[ÏO˜Ø[Ê	Õ™YÙ]X›H[ÛÛ˜Ù[˜]IËË‹‹œØ[\KM”[™[YKM“X™[YKM“XŽYKM•\ÙNYKM’YYKÙ\š[™Î›[XÚÎ›[›ÝZ[ŽŒKØ\˜ŽŒMË˜]ŒØ]Œ˜[œÎŒÝYØ\ŽŒMKYYŒ[š[X[™˜[ÙKÚÛŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒ][›ÛŒšXœ™NŒKÜ™Ø[šXÎŒKÛ[ÛÎŒ\ž]š]ÛŒØØ[ÍËM”ÓÎŒLM”Ý[YKM•ÛYKM•˜YNYKM‘ØÎYKM˜\Ú\ÎYKM“X\YKM“X]š^YKM”™YŽŒLM“ÜšYÎŒLKM•ÔÎŒŒMØ\ŒLM‘š[ŽLM”šYÚYYKMÛÝ[ÝLNŒLMÛÝ[ÝLŽŒLMÛÝ[ÝLÎŒLMÛÝ[ÝMŒLMÛÝ[ÝMNŒLMÛÝ[LNŒLMÛÝ[LŽŒLMÛÝ[LÎŒLMÛÝ[MŒLMÛÝ[MNŒLMÛÝ[]LNŒLMÛÝ[]LŽŒLMÛÝ[]LÎŒLMÛÝ[]MŒLMÛÝ[]MNŒLMXœÙ[ŽYKMXœÙ[ÎYKMXœÙ[YKMXœÙ[NYKMÛÝ[LLNŒLMÛÝ[LLŽŒLMÛÝ[LLÎŒLMÛÝ[LMŒLMÛÝ[LMNŒLMÛÝ[L]LNŒLMÛÝ[L]LŽŒLMÛÝ[L]LÎŒLMÛÝ[L]MŒLMÛÝ[L]MNŒLMÛÝ[LLNŒLMÛÝ[LLŽŒLMÛÝ[LLÎŒLMÛÝ[LMŒLMÛÝ[LMNŒLMXœÙ[LÎYKMXœÙ[MYKMXœÙ[MNYKMXœÙ[MŽYKM”™Y”›ÛÙŽYKM•Ø]\ŽYKM“T“YKM‘[™YKMÓNŒKM‘“NŒÌM”Ø[ŒM“˜NŽM”ŽŒ‹KM”“X^Œ‹KMÙŒKKMÙX^ŒKKM”ÛÛYYKMÛ\ÜÚYžNYKM‘šXœ™NYKM”\™[YKM”[YKMÝNŒÌM“Y[Œ‹KM’ÎŒKM“YNŒŒKM”ÛŽŒLM\ÎŒKŒKM”™YŒMXÙNŒM\ÜŒM›[™MŒŽŒM™[ŽŒÌM›YNŒMÌÎŒM™]NŒMØ\ŽŒMÚŒM‘]ŒM‘QŒM‘Ü˜\NŒM”\˜NŒLM’[™ŒM“™[ÎŒM”ŒM”ŒM”ÛNŒM‘\ÝŒM”šXŽŒM”ØXÎŒM”ÛÜŽŒLM”ÝNŒM”ÝNŒM”ÑÎŒM”ÓÎŒÌM”Ý[ŽŒM“Ð™[ŽŒM‘™[ŽŒLM“™[ŽŒLM“ÔÛÜŽŒM‘ÛÜŽŒLM“ÛÜŽŒLM“ÔÓÎŒM‘ÓÎŒLM“ÓÎŒLM“Ô\˜NŒM‘\˜NŒLM“\˜NŒL‹‹›ßJKÛM[ÏO˜ÚXÚÌMŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜM’Y™˜[Ù_KÜM”[™[™˜[Ù_KÜM“XŽ™˜[Ù_KÜM“X™[™˜[Ù_KÜM•\ÙN™˜[Ù_KÚØØ[ŒMKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜM•Û™˜[Ù_KÜM•˜YN™˜[Ù_KÜM‘ØÎ™˜[Ù_KÜM“X\™˜[Ù_KÜM“X]š^™˜[Ù_KÜM˜\Ú\Î™˜[Ù_KÜM”™YŽŒKÜM“ÜšYÎŒŒKÜM•ÔÎŒNKŽN_KÜM‘š[ŽNKŽN_KÜMØ\ŒKÜM‘š[ŒL_KÜM‘›^Y_KÜM”Ý[™˜[Ù_KÜM“Ý\ŽY_KÝ[š]ˆ›[ŸKÜM“XXÙNY_KÜM“Z^YKMYŽŒŒMŒNŒLŒ_KÜM”ÝÛ™NYKM’ÎKŒ_KÜM\NYKM”]LŒ_KÜMÛÝ[ÝLNŒL_KÜMÛÝ[ÝMNŒL_KÜMÛÝ[ÝMN›[KÜMÛÝ[LNŒL_KÜMÛÝ[MNŒL_KÜMÛÝ[MN›[KÜMÛÝ[]LNŒL_KÜMÛÝ[]MNŒL_KÜMÛÝ[]MN›[KÜMXœÙ[Ž™˜[Ù_KÜMXœÙ[Î™˜[Ù_KÜMXœÙ[™˜[Ù_KÜMXœÙ[N™˜[Ù_KÜM”™Y”›ÛÙŽ™˜[Ù_KÜM•Ø]\Ž™˜[Ù_KÜM“T“™˜[Ù_KÜM‘[™™˜[Ù_KÜMÓNŒKÜM‘“N‹Ž_KÜM”Ø[‹Œ_KÜM“˜N›[KÜM“]\ÚYKMQÎŒLŒ_KÜMØ\ÜÎYKMÞNŒLŒ_KÜM”ŽŒ‹L_KÜM”“X^ŽNN_KÜMÙŒKL_KÜMÙX^ŽNN_KÜM“Y[Œ‹L_KÜM’ÎŒKŒ_KÜM“YNŒŒL_KÜM”ÛŽŒLŒ_KÜM\ÎŒKŒL_KÜM”™YŒLŒ_KÜMXÙNŒÍLŒ_KÜM\ÜŒLŒ_KÜM›[™MŒŽŒÍLŒ_KÜM™[ŽŒÌŒ_KÜM›YNŒLŒ_KÜMÌÎLŒ_KÜM™]NŒLŒ_KÜMØ\ŽLŒ_KÜMÚŒLŒ_KÜM‘]ŒLŒ_KÜM‘QŽŒ_KÜM‘Ü˜\NŒLŒ_KÜM”\˜NŒLŒ_KÜM’[™ŒLŒ_KÜM“™[ÎŒÌËŒ_KÜM”ŒŒŒŒ_KÜM”LŒ_KÜM”ÛNŒÌŒ_KÜM‘\ÝLŒ_KÜM”šXŽŒÌŒ_KÜM”ØXÎŒŒŒ_KÜM”ÛÜŽŒLŒ_KÜM”ÝNŒMKŒ_KÜM”ÝNŒ_KÜM”ÑÎLŒ_KÜM”ÓÎŒÌŒ_KÜM”Ý[ŽLŒ_KÜM“Ð™[ŽŒL_KÜM‘™[ŽŒLŒ_KÜM“™[Ž›[KÜM“ÔÛÜŽŒL_KÜM‘ÛÜŽŒLŒ_KÜM“ÛÜŽ›[KÜM“ÔÓÎŒL_KÜM‘ÓÎŒLŒ_KÜM“ÓÎ›[KÜM“Ô\˜NŒL_KÜM‘\˜NŒLŒ_KÜM“\˜N›[KÜM”ÛÛY™˜[Ù_KÜM“\]ZYY_KÜM”[™˜[Ù_KÜM”\™NY_KÜMÛ\ÜÚYžN™˜[Ù_KÜM”\™[™˜[Ù_KÜM‘šXœ™N™˜[Ù_KÜM”Ø]XÙNY_KÜMÝNŒÌŒ_KÜM•ÛNY_KÜM•ÛNYKM•ÛTÛÛŒŒMÝNŒŒŒ_KÜMœ›ÝÛŽYKM”ÓÎLŒ_KÜMXÙNŒ_KÜM”ÝÙY]YKM›[™MŒŽMXÙNŒÌßKÜM”ÝÙY]YKM›[™MŒŽM\ÜŽLÌ‹Œ_WJX\ÜÙ\
ÛMŠ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝ\]ZY^ÜM”ÛÛY™˜[ÙKM“\]ZYY_K\™O^ÜM”[™˜[ÙKM”\™NYKM™[ŽŒLM”ÓÎLM‘[™\™ÞNYKM”ÝÙY]Y_B™›ÜŠÛÛœÝHÙˆÞÜM”šYÚY™˜[ÙKM‘›^YKMØ\›[M‘š[›[KÝ[š]ˆ›[‹[œÚ]NŒKŒ_KÜM“Z^YKMYŽŒŒMŒNŒLM“XXÙNYKM”ØYŽŒLM”ÝÛ™NYKM’ÎKM\NYKM”]LKÜMØ\ÜÎYKMÞNŒLM“]\ÚYKMQÎŒLKÜM”Ø[ŒKÛÙ][NŽ
ÌL
ŒŒ‹ŽNKÍNKÜM”™YŽKM“ÜšYÎKM•ÔÎŽ_K\]ZY\™KÜM•ÛNYKM•ÛTÛÛŒŒMÝNŒŒKÜMœ›ÝÛŽYKM”ÓÎLKÜM”ÝÙY]YKMXÙNŒÌ‹M\ÜŽLÌ‹M›[™MŒŽKË‹‹œ\™KM”ŒŒŒM”Ý]ÎYKM‘Ü˜\NŒLM”™\ÝÜ™NYKM”ÝNŒÌÌM‘QŒLWJX\ÜÙ\
ZÛMŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜMÛÝ[LLNŒL_KÜMÛÝ[LMNŒL_KÜMÛÝ[LMN›[KÜMÛÝ[L]LNŒL_KÜMÛÝ[L]MNŒL_KÜMÛÝ[L]MN›[KÜMÛÝ[LLNŒL_KÜMÛÝ[LMNŒL_KÜMÛÝ[LMN›[KÜMXœÙ[LÎ™˜[Ù_KÜMXœÙ[M™˜[Ù_KÜMXœÙ[MN™˜[Ù_KÜMXœÙ[MŽ™˜[Ù_WJX\ÜÙ\
ÛMŠË‹‹›\]ZY‹‹œ_JJB™›ÜŠÛÛœÝHÙˆÞÜM‘[™\™ÞN™˜[Ù_KÜM”Œ_KÜM‘Ü˜\NŒ_KÜMœ›ÝÛŽY_KÜM”™YŒŒ_KÜMXÙNŒLŒ_KÜM\ÜŒLŒ_KÜM›[™MŒŽŒŒ_KÜM™[ŽŒLŒ_KÜM›YNŒŒ_KÜMÌÎLŒ_KÜM™]NŒLŒ_KÜMØ\ŽLŒ_KÜMÚŒLŒ_KÜM‘]ŒŒ_KÜM‘QŒLŒ_KÜM‘Ü˜\NŒLŒ_KÜM”\˜NŒLŒ_KÜM’[™ŒŒ_KÜM“™[ÎŒÌËŒ_KÜM”ŒŒŒŒ_KÜM”ŒLŒ_KÜM”ÛNŒŒ_KÜM‘\ÝŒŒ_KÜM”šXŽŒŒ_KÜM”ØXÎŒMŒŒ_KÜM”ÛÜŽŒLŒ_KÜM”ÝNŒÌÌŒ_KÜM”ÝNŒŒ_KÜM”ÑÎŒŒ_KÜM”ÓÎLŒ_KÜM”Ý[ŽŒŒ_WJX\ÜÙ\
ÛMŠË‹‹œ\™K‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJB˜\ÜÙ\
[š[˜ÛY\Ê	Ô[Û›H8 (ˆŒ‹Œ‹‰ÊJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMˆ™YÙ]X›H[ÛÛ˜Ù[˜]H8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌM‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌM‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™Ý
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠM—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌM‹M‹LKM—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLM‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMÏ[ÏO˜Ø[Ê	Ñœ›Þ™[ˆÛÛ[Z[]YYX]	ËË‹‹œØ[\KMÔ[™[YKMÓX™[YKMÓXŽYKMÕ\ÙNYKMÒYYKMÔÓÎŒMÕÛYKMÐÝNŒÌMÐ\ÎŒKŒKMÐÙŒKKMÒÎŒKMÓYNŒŒKMÓY[Œ‹KMÔŽŒ‹KMÕNŒŒKMÕŽŒŒËMÕÎŒŒKMÕŒŒKMÕNŒŒKMÕLŒŒKMÕLNŒŒKMÕLŽŒŒKMÕLÎŒŒKMÕMŒŒKMÕMNŒŒKMÕMŽŒŒKMÕMÎŒŒKMÕNŒŒKMÐ›YNŒMÐ’NŒMÐ’ŒMÕŽŒMÔÎŒMÑ\žNŒMÑÜ˜\NŒMÓš]ŒMÔÜÎŒMÔÛNŒMÔšXŽŒMÐ[ÎŒMÔÛÜŽŒMÑXNŒMÕØÎŒMÔÝ[ŽŒMÓÚ[Œ›ÝZ[ŽŒMK˜]ŒLØ\˜ŽÝYØ\ŽŒ‹YYŒKØ]Œ‹˜[œÎŒ[š[X[YKÚÛ]Y˜NŒ‹Y˜NŒ‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒÛÙ][NØØ[ŒM‹MÓ[ÎÌMÕØ]\ŽŒÌMÓYX]LMÓX[ŽŒKMÓT“NŒŒMÔNŒMÐš[™\ŽŒËKMÔÛÞNŒ‹MÕ[\‹LNMÕ˜[œÚ]‹LNMÐØ[\YKMÓÝ™\›\YKMÔ›ØÙ\ÜÎYKMÔÛŽŒLMÔØ[ŒMÓÝ\“˜NMÓÝ\‘˜]YKMÔÛÞSX™[YKMÓ•ŽYKMÐÛÛÚÎYKMÓX\YKMÕ™]YKMÓX]š^YKMÐYØÎYKœMÔÙ[ZHŽˆYKœMÐÛÛÚÙYŽˆ˜[ÙKœMÐÛÜ™HŽˆŒœMÐTHŽˆLœMÐTˆŽˆLœMÐTÈŽˆLœMÐTŽˆLœMÐTHŽˆLœMÖSLHŽˆLœMÖSLˆŽˆLœMÖSLÈŽˆLœMÖSMŽˆLœMÖSMHŽˆLœMÑPÌHŽˆLœMÑPÌˆŽˆLœMÑPÌÈŽˆLœMÑPÍŽˆLœMÑPÍHŽˆLœMÔÕHŽˆLœMÔÕˆŽˆLœMÔÕÈŽˆLœMÔÕŽˆLœMÔÕHŽˆLœMÓÒÔØ[ŽˆYKœMÓÒÐØ[\HŽˆYK‹‹›ßJKÛMÏ[ÏO˜ÚXÚÌMÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMÒY™˜[Ù_KÜMÔ[™[™˜[Ù_KÜMÓXŽ™˜[Ù_KÜMÓX™[™˜[Ù_KÜMÕ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMÔÓÎŒLKÜMÕÛ™˜[Ù_KÜMÓÝ\ŽY_KÜMÓÎYKMÔ›ÛÙŽYKÛÙ][NŒLŒ_KÜMÑœ™YNYKMÔ›ÛÙŽY_KÜMÑ’YKMÔ›ÛÙŽY_KÜMÑ”ÎY_KÜMÐÝNŒÌŒ_KÜMÐ\ÎŒKŒL_KÜMÐÙŒKL_KÜMÒÎŒKŒ_KÜMÓYNŒŒL_KÜMÓY[Œ‹L_KÜMÔŽŒ‹L_KÜMÕNŒŒL_KÜMÕŽŒŒÎNNNNNNNNNNNNNNMŸKÜMÕÎŒŒL_KÜMÕŒŒL_KÜMÕNŒŒL_KÜMÕLŒŒL_KÜMÕLNŒŒL_KÜMÕLŽŒŒL_KÜMÕLÎŒŒL_KÜMÕMŒŒL_KÜMÕMNŒŒL_KÜMÕMŽŒŒL_KÜMÕMÎŒŒL_KÜMÕNŒŒL_KÜMÐ›YNŒŒŒ_KÜMÐ’NŒŒŒ_KÜMÐ’ŒLŒ_KÜMÕŽŒLŒ_KÜMÔÎŒŒŒ_KÜMÑ\žNŒÌŒ_KÜMÑÜ˜\NLŒ_KÜMÓš]ŽŒ_KÜMÔÜÎŒŒŒŒ_KÜMÔÛNLŒ_KÜMÔšXŽŒLŒ_KÜMÐ[ÎŒÌŒ_KÜMÔÛÜŽŒMLŒ_KÜMÑXNŒLŒ_KÜMÕØÎLŒ_KÜMÔÝ[ŽŒŒŒ_KÜMÓÚ[ŽMLŒ_KÜMÓÛZ]Y_KÜMÓ˜[YYYKMÔÛŽLMÓš]ŽKÜMÓÝ™\›\™˜[Ù_KÜMÓÝ]ÚYNY_KÜMÔ•NY_KÜMÐÛÜ™NÍ_KÜMÔ›ØÙ\ÜÎ™˜[Ù_KÜMÕ˜[œÚ]‹LMËŽN_KÜMÕ˜[œÚ]›[KÜMÐØ[\™˜[Ù_KÜMÓ[ÎÌŒ_KÜMÕØ]\ŽŒÌŒ_KÜMÓYX]KŽN_KÜMÓX[ŽŒŽN_KÜMÓT“NŒŒŒ_KÜMÔNŒ_KÜMÔNŽKMÔÝ[žNYKMÔÙ\ŽY_KÜMÔÝ[žNY_KÜMÔÜšÎY_KÜMÓÝ\‘˜]™˜[Ù_KÜMÐš[™\ŽŒËL_KÜMÔÛÞNŒ‹Œ_KÜMÔÛÞSX™[™˜[Ù_KÜMÓ•Ž™˜[Ù_KÜMÐ\YšXÚX[Y_KÜMÐÛÛÚÎ™˜[Ù_KÜMÓX\™˜[Ù_KÜMÔÙ[ZN™˜[Ù_KÜMÐÛÛÚÙYY_KÜMÕ[\‹LMËŽN_KÜMÕ[\›[KÜMÕ[\‹LÍKÜMÕ™]™˜[Ù_KÜMÓX]š^™˜[Ù_KÜMÐ˜[›™YY_KÜMÔÛŽŒLŒ_KÜMÔØ[Œ_KÜMÐYØÎ™˜[Ù_KÜMÓš]Œ_KÜMÔÜÎŒ_KÜMÐ›YNŒLKMÑXÛÎYKMÑÛ^™NY_KÜMÐ’NŒLKMÔÎŒLKÜMÐ’Œ_KÜMÑ˜]YYK˜[œÎ‹ŒŒ_KÜMÓXXÙNY_KÜMÓÚ[Œ_KÜMÔÝ[ŽŒL_KÜMÐ›YNŒ_KÜMÓÝÐÛZ[NYKMÔ›ÛÙŽY_KÜMÑ^˜SX[ŽYKMÔ›ÛÙŽY_WJX\ÜÙ\
ÛMÊ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝ›Ý]\ÏVÞÈœMÔÙ[ZHŽˆYKœMÐÛÛÚÙYŽˆ˜[ÙKœMÐÛÜ™HŽˆŒœMÐTHŽˆLœMÐTˆŽˆLœMÐTÈŽˆLœMÐTŽˆLœMÐTHŽˆLœMÖSLHŽˆLœMÖSLˆŽˆLœMÖSLÈŽˆLœMÖSMŽˆLœMÖSMHŽˆLœMÑPÌHŽˆLœMÑPÌˆŽˆLœMÑPÌÈŽˆLœMÑPÍŽˆLœMÑPÍHŽˆLœMÔÕHŽˆLœMÔÕˆŽˆLœMÔÕÈŽˆLœMÔÕŽˆLœMÔÕHŽˆLœMÓÒÔØ[ŽˆYKœMÓÒÐØ[\HŽˆY_KÈœMÔÙ[ZHŽˆ˜[ÙKœMÐÛÛÚÙYŽˆYKœMÐÛÜ™HŽˆÍKœMÐTHŽˆLœMÐTˆŽˆLœMÐTÈŽˆLœMÐTŽˆLœMÐTHŽˆLœMÖSLHŽˆLœMÖSLˆŽˆLœMÖSLÈŽˆLœMÖSMŽˆLœMÖSMHŽˆLœMÑPÌHŽˆLœMÑPÌˆŽˆLœMÑPÌÈŽˆLœMÑPÍŽˆLœMÑPÍHŽˆLœMÔÕHŽˆLœMÔÕˆŽˆLœMÔÕÈŽˆLœMÔÕŽˆLœMÔÕHŽˆLœMÓÒÔØ[ŽˆYKœMÓÒÓ\ÝŽˆYKœMÔÔŒHŽˆLœMÔÔŒˆŽˆLœMÔÔŒÈŽˆLœMÔÔŽˆLœMÔÔHŽˆLœMÓÒÐØ[\HŽˆY_WKÚ[[™Ù\ÏVÖÞÈœMÐTHŽˆL_KÈœMÐTHŽˆL_KÈœMÐTHŽˆ[KÈœMÖSLHŽˆL_KÈœMÖSMHŽˆL_KÈœMÖSMHŽˆ[KÈœMÑPÌHŽˆL_KÈœMÑPÍHŽˆL_KÈœMÑPÍHŽˆ[KÈœMÔÕHŽˆL_KÈœMÔÕHŽˆL_KÈœMÔÕHŽˆ[KÈœMÓÒÔØ[Žˆ˜[Ù_KÈœMÓÒÐØ[\HŽˆ˜[Ù_WKÞÈœMÐTHŽˆL_KÈœMÐTHŽˆL_KÈœMÐTHŽˆ[KÈœMÖSLHŽˆL_KÈœMÖSMHŽˆL_KÈœMÖSMHŽˆ[KÈœMÑPÌHŽˆL_KÈœMÑPÍHŽˆL_KÈœMÑPÍHŽˆ[KÈœMÔÕHŽˆL_KÈœMÔÕHŽˆL_KÈœMÔÕHŽˆ[KÈœMÓÒÔØ[Žˆ˜[Ù_KÈœMÓÒÓ\ÝŽˆ˜[Ù_KÈœMÔÔŒHŽˆL_KÈœMÔÔHŽˆL_KÈœMÔÔHŽˆ[KÈœMÓÒÐØ[\HŽˆ˜[Ù_WWB™›ÜŠÛÛœÝÚKWHÙˆ›Ý]\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMÊJKš\ÜÝY\ÊJBˆYŠOOOL
^Âˆ\ÜÙ\
ÚXÚÌMÊË‹‹œKMÐTNŒL_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPHYÚY[™H™]šY]ÈÛ›HŠJJBˆ\ÜÙ\
ÚXÚÌMÊË‹‹œKMÓÒÔØ[™˜[Ù_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPˆÝØY™]HŠJJBˆBˆ›ÜŠÛÛœÝˆÙˆÚ[[™Ù\ÖÚWJX\ÜÙ\
ÛMÊË‹‹œK‹‹žŸJK”ÓÓ‹œÝš[™ÚYžJŠJBŸB˜ÛÛœÝY˜]OŠÙ˜]ØØ[ÍŠÎJ™˜]MÕØ]\ŽY˜]MÓ[Î“X]›Z[ŠÌY˜]
KØ]ŒK]Y˜N‹KY˜N‹KMÔ›ÛÙŽY_JB™›ÜŠÛÛœÝÚËX^HÙˆÖÉÜMÓÝ\‘˜]	ËWKÉÜMÐš\™	ËMWKÉÜMÔÜšÉËÌKÉÜMÓÝÐÛZ[IË×KÉÜMÓÝÔ›ÙXÝ	ËLKÉÜMÑ^˜SX[‰ËŽNWWJ^ÂˆÛÛœÝO^ÜMÓÝ\‘˜]ˆVÉÜMÐš\™	Ë	ÜMÔÜšÉ×Kš[˜ÛY\ÊÊKÚ×NY_Bˆ\ÜÙ\
ZÛMÊË‹‹œK‹‹žŠX^
_JKÊBˆ\ÜÙ\
ÛMÊË‹‹œK‹‹žŠX^
ËŒJ_JKÊBŸB˜ÛÛœÝ˜[YY^Ë‹‹œ›Ý]\ÖÌWKMÓ˜[YYYKMÓš]ŽMÔÛŽLMÔÜÎŒLÌŒMÕŒÍLŒMÒ[NYKMÑ\žNŒMKMÐÛÛÝ\“ÜÜÎY_B˜ÛÛœÝÜXÙO^ÜMÓXXÙNYKMÔÜXÙNYKMÐYŽŒŒMÐŒNŒLMÒPNŒÌMÒPŽŒMKMÔØYŽŒLB˜ÛÛœÝÛÛ^ÜMÔÝ\™˜XÙNYKMÓÚ[ŽMLMÐ›YNŒLMÑXÛÎYKMÔÝ[ŽŒLB™›ÜŠÛÛœÝHÙˆÛ˜[YYÜXÙKÛÛË‹‹œ›Ý]\ÖÌWKMÐ›YNŒŒMÑXÛÎYKMÔÝ[ŽŒŒKÜMÕ[\‹LŒMÕ˜[œÚ]‹LŒŸKÜMÓÝ]ÚYNYKMÓÝ™\›\™˜[Ù_KÜMÓÎYKMÔ›ÛÙŽYKÛÙ][NŒLŒMÓÝ\“˜NŒLŒKË‹‹›˜[YYMÕ[œ]NYKMÔÛŽŒŒKË‹‹›˜[YYMÕ[œ]NYKMÐÚÜYKMÔÛŽŒLKÜMÔÝ[žNYKMÔÙ\ŽYKMÔNŒLMÓT“NŒMÐš\™YKMÓÝ\‘˜]™˜[Ù_KÜMÐš[™\ŽŒËLKMÒ[Z]][ÛŽY_KÜMÐ’NŒLMÔÎŒLKÜMÑ˜]YYK˜[œÎ‹ŒŸKÜMÐ›YNŒLMÑXÛÎYKMÑÛ^™NY_KÜMÔÜÎŒŒŒMÕŒÌWJX\ÜÙ\
ZÛMÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMÊJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹œ›Ý]\ÖÌWKMÐÛÜ™NÍŽN_KË‹‹œ›Ý]\ÖÌWKMÐÛÜ™N›[KË‹‹›˜[YYMÑXNŒ_KË‹‹›˜[YYMÕŒÍLŒ_KË‹‹›˜[YYMÔÜÎŒLÌŒ_KË‹‹›˜[YYMÔÛŽL_KË‹‹›˜[YYMÕ[œ]NYKMÔÛŽŒŒ_KË‹‹›˜[YYMÑ\žNŒMŸKË‹‹›˜[YYMÔÎŒ_KË‹‹›˜[YYMÓš]ŽŒ_KË‹‹œÜXÙKMÐYŽŒŒ_KË‹‹œÜXÙKMÒPŽŒMŸKË‹‹œÜXÙKMÔØYŽŒL_KË‹‹˜ÛÛMÔÝ\™˜XÙN™˜[Ù_KÜMÓÎYKMÔ›ÛÙŽYKÛÙ][NŒLŒŒKMÓÝ\“˜NŒLŒŒ_WJX\ÜÙ\
ÛMÊJK”ÓÓ‹œÝš[™ÚYžJJJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMÈœ›Þ™[ˆÛÛ[Z[]YYX]8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝNJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠM×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMËMËLKM×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌM[ÏO˜Ø[Ê	ÒX]™X]YÚÛHÝ]ÉËË‹‹œØ[\KM[™[YKMX™[YKMXŽYKM\ÙNYKMYYKMÓÎŒMÛYKMÝNŒÌM\ÎŒKŒKMÙŒKKMÎŒKMYNŒŒKMY[Œ‹KMŽŒ‹KMNŒŒKMŽŒŒËMÎŒŒKMŒŒKMNŒŒKMLŒŒKMLNŒŒKMLŽŒŒKMLÎŒŒKMMŒŒKMMNŒŒKMMŽŒŒKMMÎŒŒKMNŒŒKMš\Ú[ŽŒMš]ŒMÜÎŒMØXÎŒMÝXÎŒMØÎŒMÛNŒM’NŒM’ŒMŽŒMÎŒ›ÝZ[ŽŒMK˜]ŒLØ\˜ŽÝYØ\ŽŒ‹YYŒKØ]Œ‹˜[œÎŒ[š[X[YKÚÛ]Y˜NŒ‹Y˜NŒ‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒÛÙ][NØØ[ŒM‹MÝ]YKM[\M˜[œÚ]MÜšYÚ[ŽYKMØ[\YKM›ØÙ\ÜÎYKMÛŽŒLMØ[ŒMÝ\“˜NM•ŽYKMÛÛÚÎYKMX\YKM™]YKMX]š^YKMYØÎYKœMÙ[ZHŽˆYKœMÛÛÚÙYŽˆ˜[ÙKœMÛÜ™HŽˆŒœM™]Žˆ˜[ÙKœMÚ[ŽˆYKœMÙX[Žˆ˜[ÙKœMž™\›ÈŽˆ˜[ÙKœMTHŽˆLœMTˆŽˆLœMTÈŽˆLœMTŽˆLœMTHŽˆLœMSLHŽˆLœMSLˆŽˆLœMSLÈŽˆLœMSMŽˆLœMSMHŽˆLœMPÌHŽˆLœMPÌˆŽˆLœMPÌÈŽˆLœMPÍŽˆLœMPÍHŽˆLœMÕHŽˆLœMÕˆŽˆLœMÕÈŽˆLœMÕŽˆLœMÕHŽˆLœMÒÔØ[ŽˆYKœMÒÐØ[\HŽˆYK‹‹›ßJKÛM[ÏO˜ÚXÚÌM
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛM
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMY™˜[Ù_KÜM[™[™˜[Ù_KÜMXŽ™˜[Ù_KÜMX™[™˜[Ù_KÜM\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMÓÎŒLKÜMÛ™˜[Ù_KÜMÝ\ŽY_KÜMÎYKM›ÛÙŽYKÛÙ][NŒLŒ_KÜMœ™YNYKM›ÛÙŽY_KÜM’YKM›ÛÙŽY_KÜM”ÎY_KÜMÝNŒÌŒ_KÜM\ÎŒKŒL_KÜMÙŒKL_KÜMÎŒKŒ_KÜMYNŒŒL_KÜMY[Œ‹L_KÜMŽŒ‹L_KÜMNŒŒL_KÜMŽŒŒÎNNNNNNNNNNNNNNMŸKÜMÎŒŒL_KÜMŒŒL_KÜMNŒŒL_KÜMLŒŒL_KÜMLNŒŒL_KÜMLŽŒŒL_KÜMLÎŒŒL_KÜMMŒŒL_KÜMMNŒŒL_KÜMMŽŒŒL_KÜMMÎŒŒL_KÜMNŒŒL_KÜMš\Ú[ŽŒKŒ_KÜMš]ŽŒ_KÜMÜÎŒŒŒŒ_KÜMØXÎLŒ_KÜMÝXÎLŒ_KÜMØÎLŒ_KÜMÛNLŒ_KÜM’NŒŒŒ_KÜM’ŒLŒ_KÜMŽŒLŒ_KÜMÎŒŒŒ_KÜMÛZ]Y_KÜM›ØÙ\ÜÎ™˜[Ù_KÜMÜšYÚ[Ž™˜[Ù_KÜMÛÛ™›XÝY_KÜMÓNY_KÜM•NY_KÜMÛÜ™NÍ_KÜMÛÜ™N›[KÜMÙ[ZN™˜[Ù_KÜMÛÛÚÙYY_KÜMÛÛÚÎ™˜[Ù_KÜMX\™˜[Ù_KÜMØ[\™˜[Ù_KÜM[\Œ_KÜM˜[œÚ]Œ_KÜM˜[œÚ]›[KÜMÚ[™˜[Ù_KÜMœ›Þ™[ŽY_KÜM™]™˜[Ù_KÜM˜[›™YY_KÜMX]š^™˜[Ù_KÜMÛŽŒLŒ_KÜMØ[Œ_KÜMÝ\“˜N›[KÜMÝ[žNY_KÜM•Ž™˜[Ù_KÜMYØÎ™˜[Ù_KÜM’NŒLKMÎŒLKÜM’Œ_KÜM˜]YYK˜[œÎ‹ŒŒ_KÜMXXÙNY_KÜMÝÐÛZ[NYKM›ÛÙŽY_KÜMÝ]™˜[Ù_KÜMÛÛÝ\ŽY_KÜM›]›Ý\ŽY_KÜM[™\ŽY_KÜMØXÎŒ_KÜMš]Œ_KÜMš\Ú[ŽŒKMØ[ŽY_KÜMÛÜ›ŽY_WJX\ÜÙ\
ÛM

K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝ›Ý]\ÏVÞÈœMÙ[ZHŽˆYKœMÛÛÚÙYŽˆ˜[ÙKœMÛÜ™HŽˆŒœM™]Žˆ˜[ÙKœMÚ[ŽˆYKœMÙX[Žˆ˜[ÙKœMž™\›ÈŽˆ˜[ÙKœMTHŽˆLœMTˆŽˆLœMTÈŽˆLœMTŽˆLœMTHŽˆLœMSLHŽˆLœMSLˆŽˆLœMSLÈŽˆLœMSMŽˆLœMSMHŽˆLœMPÌHŽˆLœMPÌˆŽˆLœMPÌÈŽˆLœMPÍŽˆLœMPÍHŽˆLœMÕHŽˆLœMÕˆŽˆLœMÕÈŽˆLœMÕŽˆLœMÕHŽˆLœMÒÔØ[ŽˆYKœMÒÐØ[\HŽˆY_KÈœMÙ[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆYKœMÛÜ™HŽˆMKœM™]Žˆ˜[ÙKœMÚ[ŽˆYKœMÙX[Žˆ˜[ÙKœMž™\›ÈŽˆ˜[ÙKœMTHŽˆLœMTˆŽˆLœMTÈŽˆLœMTŽˆLœMTHŽˆLœMSLHŽˆLœMSLˆŽˆLœMSLÈŽˆLœMSMŽˆLœMSMHŽˆLœMPÌHŽˆLœMPÌˆŽˆLœMPÌÈŽˆLœMPÍŽˆLœMPÍHŽˆLœMÕHŽˆLœMÕˆŽˆLœMÕÈŽˆLœMÕŽˆLœMÕHŽˆLœMÒÔØ[ŽˆYKœMÒÓ\ÝŽˆYKœMÔŒHŽˆLœMÔŒˆŽˆLœMÔŒÈŽˆLœMÔŽˆLœMÔHŽˆLœMÒÐØ[\HŽˆY_KÈœMÙ[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆ˜[ÙKœMÛÜ™HŽˆMKœM™]ŽˆYKœMÚ[Žˆ˜[ÙKœMÙX[ŽˆYKœMž™\›ÈŽˆYKœMÒÑPÔˆŽˆYKœMÒÔÕˆŽˆYKœMÒÔØ[ŽˆYKœMÒÓ\ÝŽˆYKœMÒÔÔ”ˆŽˆYKœMÒÐ›ÝŽˆYKœMÒÐØ[\HŽˆY_WKÚ[[™Ù\ÏVÖÞÈœMTHŽˆL_KÈœMTHŽˆL_KÈœMTHŽˆ[KÈœMSLHŽˆL_KÈœMSMHŽˆL_KÈœMSMHŽˆ[KÈœMPÌHŽˆL_KÈœMPÍHŽˆL_KÈœMPÍHŽˆ[KÈœMÕHŽˆL_KÈœMÕHŽˆL_KÈœMÕHŽˆ[KÈœMÒÔØ[Žˆ˜[Ù_KÈœMÒÐØ[\HŽˆ˜[Ù_WKÞÈœMTHŽˆL_KÈœMTHŽˆL_KÈœMTHŽˆ[KÈœMSLHŽˆL_KÈœMSMHŽˆL_KÈœMSMHŽˆ[KÈœMPÌHŽˆL_KÈœMPÍHŽˆL_KÈœMPÍHŽˆ[KÈœMÕHŽˆL_KÈœMÕHŽˆL_KÈœMÕHŽˆ[KÈœMÒÔØ[Žˆ˜[Ù_KÈœMÒÓ\ÝŽˆ˜[Ù_KÈœMÔŒHŽˆL_KÈœMÔHŽˆL_KÈœMÔHŽˆ[KÈœMÒÐØ[\HŽˆ˜[Ù_WKÞÈœMÒÑPÔˆŽˆ˜[Ù_KÈœMÒÔÕˆŽˆ˜[Ù_KÈœMÒÔØ[Žˆ˜[Ù_KÈœMÒÓ\ÝŽˆ˜[Ù_KÈœMÒÔÔ”ˆŽˆ˜[Ù_KÈœMÒÐ›ÝŽˆ˜[Ù_KÈœMÒÐØ[\HŽˆ˜[Ù_WWB™›ÜŠÛÛœÝÚKWHÙˆ›Ý]\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
JKš\ÜÝY\ÊJBˆYŠOOOL
^Âˆ\ÜÙ\
ÚXÚÌM
Ë‹‹œKMTNŒL_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPHYÚY[™H™]šY]ÈÛ›HŠJJBˆ\ÜÙ\
ÚXÚÌM
Ë‹‹œKMÒÔØ[™˜[Ù_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPˆÝØY™]HŠJJBˆBˆ›ÜŠÛÛœÝˆÙˆÚ[[™Ù\ÖÚWJX\ÜÙ\
ÛM
Ë‹‹œK‹‹žŸJK”ÓÓ‹œÝš[™ÚYžJŠJBŸB˜ÛÛœÝY˜]OŠÙ˜]ØØ[ÍŠÎJ™˜]MØ]\ŽY˜]M[Î“X]›Z[ŠÌY˜]
KØ]ŒK]Y˜N‹KY˜N‹KM›ÛÙŽY_JB˜ÛÛœÝÜXÙO^ÜMXXÙNYKMÜXÙNYKMYŽŒŒMŒNŒLMPNŒÌMPŽŒMKMØYŽŒLB˜ÛÛœÝœ›ÜÝ^ÜMÚ[™˜[ÙKMœ›Þ™[ŽYKM[\‹LNM˜[œÚ]‹LNB™›ÜŠÛÛœÝHÙˆÜÜXÙKœ›ÜÝË‹‹žŠÊKMÝÐÛZ[NY_KÜM˜]YYK˜[œÎ‹ŒŸKÜMÝ[žNYKMÙ\ŽY_KÜMÎYKM›ÛÙŽYKÛÙ][NŒLŒMÝ\“˜NŒLŒKÜM’NŒLMÎŒLKË‹‹œ›Ý]\ÖÌWKMÛÜ™NÍ_WJH\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹™œ›ÜÝM[\‹LMËŽN_KË‹‹™œ›ÜÝM˜[œÚ]‹LMËŽN_KË‹‹œ›Ý]\ÖÌWKMÛÜ™NÍŽN_KË‹‹œ›Ý]\ÖÌ—KMž™\›Î™˜[Ù_KË‹‹œ›Ý]\ÖÌ—KMÙX[™˜[Ù_KË‹‹œ›Ý]\ÖÌ—KMÚ[Y_KË‹‹œÜXÙKMØYŽŒLŒ_KË‹‹œÜXÙKMYŽŒŒŒ_KË‹‹œÜXÙKMPŽŒMKŒ_KË‹‹žŠËŒJKMÝÐÛZ[NY_KÜMÎYKM›ÛÙŽYKÛÙ][NŒLŒŒKMÝ\“˜NŒLŒŒ_WJX\ÜÙ\
ÛM
JK”ÓÓ‹œÝš[™ÚYžJJJB˜ÛÛœÝ[O^Ë‹‹œ›Ý]\ÖÌWKMÜXÚX[YKMš]ŽMÛŽLB™›ÜŠÛÛœÝHÙˆÚ[KË‹‹š[KM[œ]NYKMÛŽŒŒKÜMØXÎLMØ\›š[™ÎY_KÜMš\Ú[ŽŒ_KÜMÜÎŒŒŒKÜM’ŒLMžNY_WJX\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹š[KMš\Ú[ŽŒ_KË‹‹š[KMÛŽL_KË‹‹š[KM[œ]NYKMÛŽŒŒ_KË‹‹š[KMÝXÎŒ_KË‹‹œ›Ý]\ÖÌ—KMš\Ú[ŽŒ_WJX\ÜÙ\
ÛM
JK”ÓÓ‹œÝš[™ÚYžJJJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMX]™X]YÚÛHÝ]È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝM0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝNJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMMLKMJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌM›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMO[ÏO˜Ø[Ê	Ñœ›Þ™[ˆÚÛHÝ]ÉËË‹‹œØ[\KMT[™[YKMSX™[YKMSXŽYKMU\ÙNYKMRYYKMTÓÎŒMUÛYKMPÝNŒÌMP\ÎŒKŒKMPÙŒKKMRÎŒKMSYNŒŒKMSY[Œ‹KMTŽŒ‹KMUMŒŒKMUMNŒŒËMUMŽŒŒKMUMÎŒŒKMUNŒŒKMUNNŒŒKMUŒŒŒKMUŒNŒŒKMUŒŽŒŒKMUŒÎŒŒKMUŒŒKMUNŒŒKMUŽŒŒKMUÎŒŒKMTÜÎŒMSÚ[ŒMTÛNŒMP’NŒMP’ŒMUŽŒMTÎŒMP›YNŒMP™]NŒMQ\žNŒMQÜ™Y[ŽŒMTšXŽŒMTÝ[ŽŒ›ÝZ[ŽŒMK˜]ŒLØ\˜ŽÝYØ\ŽŒ‹YYŒKØ]Œ‹˜[œÎŒ[š[X[YKÚÛ]Y˜NŒ‹Y˜NŒ‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒÛÙ][NØØ[ŒM‹MU[\‹LNMU˜[œÚ]‹LNMSÜšYÚ[ŽYKMPØ[\YKMPÝ]YKMPÛ\ÜÎYKMT›ØÙ\ÜÎYKMTÛŽŒLMTØ[ŒMSÝ\“˜NMS•ŽYKMPÛÛÚÎYKMSX\YKMU™]YKMSX]š^YKMPYØÎYKœMTZ[ˆŽˆ˜[ÙKœMSX\ˆŽˆYKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆ˜[ÙKœMPÛÜ™HŽˆ[œMTÜšÈŽˆ˜[ÙKœMPÙ[™HŽˆLNœMS[ÛÈŽˆLœMS[ÈŽˆÌœMP›Û™HŽˆ˜[ÙKœMTˆŽˆŒKœMPXœÛÜ˜ˆŽˆYKœMR[š]X[ŽˆLœMQš[˜[ŽˆLKœMTXÚÝ\ŽˆKœMTÚ\™HŽˆŒœMPTHŽˆLœMPTˆŽˆLœMPTÈŽˆLœMPTŽˆLœMPTHŽˆLœMVSLHŽˆLœMVSLˆŽˆLœMVSLÈŽˆLœMVSMŽˆLœMVSMHŽˆLœMQPÌHŽˆLœMQPÌˆŽˆLœMQPÌÈŽˆLœMQPÍŽˆLœMQPÍHŽˆLœMTÕHŽˆLœMTÕˆŽˆLœMTÕÈŽˆLœMTÕŽˆLœMTÕHŽˆLœMSÒÔØ[ŽˆYK‹‹›ßJKÛMO[ÏO˜ÚXÚÌMJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMRY™˜[Ù_KÜMT[™[™˜[Ù_KÜMSXŽ™˜[Ù_KÜMSX™[™˜[Ù_KÜMU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMTÓÎŒLKÜMUÛ™˜[Ù_KÜMSÝ\ŽY_KÜMSÎYKMT›ÛÙŽYKÛÙ][NŒLŒ_KÜMQœ™YNYKMT›ÛÙŽY_KÜMQ’YKMT›ÛÙŽY_KÜMQ”ÎY_KÜMPÝNŒÌŒ_KÜMP\ÎŒKŒL_KÜMPÙŒKL_KÜMRÎŒKŒ_KÜMSYNŒŒL_KÜMSY[Œ‹L_KÜMTŽŒ‹L_KÜMUMŒŒL_KÜMUMNŒŒÎNNNNNNNNNNNNNNMŸKÜMUMŽŒŒL_KÜMUMÎŒŒL_KÜMUNŒŒL_KÜMUNNŒŒL_KÜMUŒŒŒL_KÜMUŒNŒŒL_KÜMUŒŽŒŒL_KÜMUŒÎŒŒL_KÜMUŒŒL_KÜMUNŒŒL_KÜMUŽŒŒL_KÜMUÎŒŒL_KÜMTÜÎŒŒŒŒ_KÜMSÚ[ŽMLŒ_KÜMTÛNLŒ_KÜMP’NŒŒŒ_KÜMP’ŒLŒ_KÜMUŽŒLŒ_KÜMTÎŒŒŒ_KÜMP›YNŒLŒ_KÜMP™]NLŒ_KÜMQ\žNŒÌŒ_KÜMQÜ™Y[ŽŒLŒ_KÜMTšXŽŒÌŒ_KÜMTÝ[ŽŒLŒ_KÜMSÛZ]Y_KÜMT›ØÙ\ÜÎ™˜[Ù_KÜMSÜšYÚ[Ž™˜[Ù_KÜMPÛÛ™›XÝY_KÜMQÓNY_KÜMT•NY_KÜMPÛÜ™NÍ_KÜMPÛÜ™NŒKÜMTÙ[ZNY_KÜMPÛÛÚÙYY_KÜMPÛÛÚÎ™˜[Ù_KÜMSX\™˜[Ù_KÜMU[\‹LMËŽN_KÜMU˜[œÚ]‹LMËŽN_KÜMU˜[œÚ]›[KÜMSX\Ž™˜[Ù_KÜMU™]™˜[Ù_KÜMP˜[›™YY_KÜMSX]š^™˜[Ù_KÜMTÛŽŒLŒ_KÜMTØ[Œ_KÜMSÝ\“˜N›[KÜMTÝ[žNY_KÜMS•Ž™˜[Ù_KÜMPYØÎ™˜[Ù_KÜMP’NŒLKMTÎŒLKÜMP’Œ_KÜMQ˜]YYK˜[œÎ‹ŒŒ_KÜMSXXÙNY_KÜMSÝÐÛZ[NYKMT›ÛÙŽY_KÜMTXÚÝ\ŒŒKÜMTÚ\™NŒ_KÜMR[š]X[ŒKÜMQš[˜[ŽN_KÜMPXœÛÜ˜Ž™˜[Ù_KÜMPÛ\ÜÎ™˜[Ù_KÜMSÚ[Œ_KÜMP›YNŒ_KÜMU[›\ÝYY_WJX\ÜÙ\
ÛMJ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝ›Ý]\ÏVÞÈœMTZ[ˆŽˆYKœMSX\ˆŽˆ˜[ÙKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆ˜[ÙKœMPÛÜ™HŽˆ[œMTÜšÈŽˆYKœMPÙ[™HŽˆLNœMS[ÛÈŽˆLœMS[ÈŽˆÌœMP›Û™HŽˆ˜[ÙKœMTˆŽˆŒKœMPXœÛÜ˜ˆŽˆ˜[ÙKœMR[š]X[ŽˆLœMQš[˜[ŽˆLKœMTXÚÝ\ŽˆKœMTÚ\™HŽˆŒœ›ÝZ[ˆŽˆŒ™˜]ŽˆKšØØ[ŽˆLK˜Ø\˜ˆŽˆœÝYØ\ˆŽˆ˜YYŽˆœØ]ŽˆK›]Y˜HŽˆKœY˜HŽˆKœMSÝ\“˜HŽˆœÛÙ][HŽˆœMPTHŽˆLœMPTˆŽˆLœMPTÈŽˆLœMPTŽˆLœMPTHŽˆLœMVSLHŽˆLœMVSLˆŽˆLœMVSLÈŽˆLœMVSMŽˆLœMVSMHŽˆLœMQPÌHŽˆLœMQPÌˆŽˆLœMQPÌÈŽˆLœMQPÍŽˆLœMQPÍHŽˆLœMTÕHŽˆLœMTÕˆŽˆLœMTÕÈŽˆLœMTÕŽˆLœMTÕHŽˆLœMSÒÔØ[ŽˆY_KÈœMTZ[ˆŽˆ˜[ÙKœMSX\ˆŽˆYKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆ˜[ÙKœMPÛÜ™HŽˆ[œMTÜšÈŽˆ˜[ÙKœMPÙ[™HŽˆLNœMS[ÛÈŽˆLœMS[ÈŽˆÌœMP›Û™HŽˆ˜[ÙKœMTˆŽˆŒKœMPXœÛÜ˜ˆŽˆYKœMR[š]X[ŽˆLœMQš[˜[ŽˆLKœMTXÚÝ\ŽˆKœMTÚ\™HŽˆŒœMPTHŽˆLœMPTˆŽˆLœMPTÈŽˆLœMPTŽˆLœMPTHŽˆLœMVSLHŽˆLœMVSLˆŽˆLœMVSLÈŽˆLœMVSMŽˆLœMVSMHŽˆLœMQPÌHŽˆLœMQPÌˆŽˆLœMQPÌÈŽˆLœMQPÍŽˆLœMQPÍHŽˆLœMTÕHŽˆLœMTÕˆŽˆLœMTÕÈŽˆLœMTÕŽˆLœMTÕHŽˆLœMSÒÔØ[ŽˆY_KÈœMTZ[ˆŽˆ˜[ÙKœMSX\ˆŽˆ˜[ÙKœMTÙ[ZHŽˆYKœMPÛÛÚÙYŽˆ˜[ÙKœMPÛÜ™HŽˆŒœMTÜšÈŽˆ˜[ÙKœMPÙ[™HŽˆLNœMS[ÛÈŽˆLœMS[ÈŽˆÌœMP›Û™HŽˆ˜[ÙKœMTˆŽˆŒKœMPXœÛÜ˜ˆŽˆ˜[ÙKœMR[š]X[ŽˆLœMQš[˜[ŽˆLKœMTXÚÝ\ŽˆKœMTÚ\™HŽˆŒœMPTHŽˆLœMPTˆŽˆLœMPTÈŽˆLœMPTŽˆLœMPTHŽˆLœMVSLHŽˆLœMVSLˆŽˆLœMVSLÈŽˆLœMVSMŽˆLœMVSMHŽˆLœMQPÌHŽˆLœMQPÌˆŽˆLœMQPÌÈŽˆLœMQPÍŽˆLœMQPÍHŽˆLœMTÕHŽˆLœMTÕˆŽˆLœMTÕÈŽˆLœMTÕŽˆLœMTÕHŽˆLœMSÒÔØ[ŽˆYKœMSÒÐØ[\HŽˆY_KÈœMTZ[ˆŽˆ˜[ÙKœMSX\ˆŽˆ˜[ÙKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆYKœMPÛÜ™HŽˆÍKœMTÜšÈŽˆ˜[ÙKœMPÙ[™HŽˆLNœMS[ÛÈŽˆLœMS[ÈŽˆÌœMP›Û™HŽˆ˜[ÙKœMTˆŽˆŒKœMPXœÛÜ˜ˆŽˆ˜[ÙKœMR[š]X[ŽˆLœMQš[˜[ŽˆLKœMTXÚÝ\ŽˆKœMTÚ\™HŽˆŒœMPTHŽˆLœMPTˆŽˆLœMPTÈŽˆLœMPTŽˆLœMPTHŽˆLœMVSLHŽˆLœMVSLˆŽˆLœMVSLÈŽˆLœMVSMŽˆLœMVSMHŽˆLœMQPÌHŽˆLœMQPÌˆŽˆLœMQPÌÈŽˆLœMQPÍŽˆLœMQPÍHŽˆLœMTÕHŽˆLœMTÕˆŽˆLœMTÕÈŽˆLœMTÕŽˆLœMTÕHŽˆLœMSÒÔØ[ŽˆYKœMSÒÓ\ÝŽˆYKœMTÔŒHŽˆLœMTÔŒˆŽˆLœMTÔŒÈŽˆLœMTÔŽˆLœMTÔHŽˆLœMSÒÐØ[\HŽˆY_WKÚ[[™Ù\ÏVÖÞÈœMPTHŽˆL_KÈœMPTHŽˆL_KÈœMPTHŽˆ[KÈœMVSLHŽˆL_KÈœMVSMHŽˆL_KÈœMVSMHŽˆ[KÈœMQPÌHŽˆL_KÈœMQPÍHŽˆL_KÈœMQPÍHŽˆ[KÈœMTÕHŽˆL_KÈœMTÕHŽˆL_KÈœMTÕHŽˆ[KÈœMSÒÔØ[Žˆ˜[Ù_WKÞÈœMPTHŽˆL_KÈœMPTHŽˆL_KÈœMPTHŽˆ[KÈœMVSLHŽˆL_KÈœMVSMHŽˆL_KÈœMVSMHŽˆ[KÈœMQPÌHŽˆL_KÈœMQPÍHŽˆL_KÈœMQPÍHŽˆ[KÈœMTÕHŽˆL_KÈœMTÕHŽˆL_KÈœMTÕHŽˆ[KÈœMSÒÔØ[Žˆ˜[Ù_WKÞÈœMPTHŽˆL_KÈœMPTHŽˆL_KÈœMPTHŽˆ[KÈœMVSLHŽˆL_KÈœMVSMHŽˆL_KÈœMVSMHŽˆ[KÈœMQPÌHŽˆL_KÈœMQPÍHŽˆL_KÈœMQPÍHŽˆ[KÈœMTÕHŽˆL_KÈœMTÕHŽˆL_KÈœMTÕHŽˆ[KÈœMSÒÔØ[Žˆ˜[Ù_KÈœMSÒÐØ[\HŽˆ˜[Ù_WKÞÈœMPTHŽˆL_KÈœMPTHŽˆL_KÈœMPTHŽˆ[KÈœMVSLHŽˆL_KÈœMVSMHŽˆL_KÈœMVSMHŽˆ[KÈœMQPÌHŽˆL_KÈœMQPÍHŽˆL_KÈœMQPÍHŽˆ[KÈœMTÕHŽˆL_KÈœMTÕHŽˆL_KÈœMTÕHŽˆ[KÈœMSÒÔØ[Žˆ˜[Ù_KÈœMSÒÓ\ÝŽˆ˜[Ù_KÈœMTÔŒHŽˆL_KÈœMTÔHŽˆL_KÈœMTÔHŽˆ[KÈœMSÒÐØ[\HŽˆ˜[Ù_WWB™›ÜŠÛÛœÝÚKWHÙˆ›Ý]\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJJKš\ÜÝY\ÊJBˆYŠOOOL
^Âˆ\ÜÙ\
ÚXÚÌMJË‹‹œKMPTNL_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPHYÚY[™H™]šY]ÈÛ›HŠJJBˆ\ÜÙ\
ÚXÚÌMJË‹‹œKMSÒÔØ[™˜[Ù_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPˆÝØY™]HŠJJBˆBˆ›ÜŠÛÛœÝˆÙˆÚ[[™Ù\ÖÚWJX\ÜÙ\
ÛMJË‹‹œK‹‹žŸJK”ÓÓ‹œÝš[™ÚYžJŠJBŸB˜ÛÛœÝY˜]OŠÙ˜]ØØ[ÍŠÎJ™˜]MUØ]\ŽY˜]MS[Î“X]›Z[ŠÌY˜]
KØ]ŒK]Y˜N‹KY˜N‹KMT›ÛÙŽY_JB˜ÛÛœÝÜXÙO^ÜMSXXÙNYKMTÜXÙNYKMPYŽŒŒMPŒNŒLMRPNŒÌMRPŽŒMKMTØYŽŒLB˜ÛÛœÝÜZ[‹X\‹Ù[ZKÛÛÚÙYO\›Ý]\Â™›ÜŠÛÛœÝÜÜ[Ë›ÝZ[‹˜]Y™WHÙˆÖÉÔ˜X˜š]	ËÌ‹KŒKLKÉÔÜšÉËÌŒKLKÉÐØ]IËŽMËKL—KÉÐY™˜[ÉËŽMËKKL—KÉÓZ][‰ËŽMËKËL—KÉÑÛØ]	ËÍŒ‹L—KÉÔÚY\	ËŽŒL—KÉÔÝ[žIËŒNKKËKL—WJ^ÂˆÛÛœÝO^Ë‹‹œZ[‹MTÜšÎ™˜[ÙKÉÜMIÊÜÜNYKMTÙ\ŽYKMS[ÛÎ›Y™KMS[Î›[Ë›ÝZ[‹˜]ØØ[œ›ÝZ[Š
Ù˜]
ŽKØ]‹ŒK]Y˜N‹ŒKY˜N‹Œ_Bˆ\ÜÙ\
ZÛMJJKÜ
Ò”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ\ÜÝYHÙˆÞÜMS[ÛÎ›Y™JËŒ_KÜMS[Î›[ËKŒ_KÜ›ÝZ[Žœ›ÝZ[‹KŒKØØ[œKšØØ[KŒKÙ˜]™˜]KŒKØØ[œKšØØ[KŒ_WJX\ÜÙ\
ÛMJË‹‹œK‹‹š\ÜÝY_JKÜ
BŸB™›ÜŠÛÛœÝHÙˆÜÜXÙKÜMTÜÎŒŒŒMSÚ[ŽMLMTÝ\™˜XÙNY_KÜMSÎYKMT›ÛÙŽYKÛÙ][NŒLŒMSÝ\“˜NŒLŒKÜMP›YNŒLMQXÛÎY_KË‹‹œZ[‹MSÛZ]YKMU[œ›ØÙ\ÜÙYY_KË‹‹œZ[‹MP›Û™NYKMS[ÎŸKË‹‹œZ[‹MTÜšÎ™˜[ÙKMTÝ[žNYKMTÙ\ŽYKMS[ÛÎŒL‹MS[ÎÍŽŸKË‹‹œÙ[ZKMPÛÜ™NÍŽN_KË‹‹˜ÛÛÚÙYMPÛÜ™NÍ_WJX\ÜÙ\
ZÛMJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹œZ[‹MTÜšÎ™˜[Ù_KË‹‹œZ[‹MS[ÎŽKŽN_KË‹‹œZ[‹MPÙ[™N‹LMËŽN_KË‹‹œZ[‹MS[ÛÎŒLŒ_KË‹‹œZ[‹MTŽ‹ŒL_KË‹‹œZ[‹MTÜÎŒ_KË‹‹œZ[‹MTÜšÎ™˜[ÙKMTÝ[žNYKMTÙ\ŽYKMS[ÎÍŽßKË‹‹œZ[‹MSÛZ]YKMU[œ›ØÙ\ÜÙYYKMSÎYKMT›ÛÙŽY_KË‹‹œÙ[ZKMPÛÜ™NÍ_KË‹‹œÙ[ZKMPØ[\™˜[Ù_KË‹‹˜ÛÛÚÙYMPÛÜ™NÍŽN_KË‹‹˜ÛÛÚÙYMT›ÚXš]Y_KË‹‹˜ÛÛÚÙYMTÝ[Ž_KË‹‹œÜXÙKMPYŽŒŒ_KË‹‹œÜXÙKMTØYŽŒL_WJX\ÜÙ\
ÛMJJK”ÓÓ‹œÝš[™ÚYžJJJB˜\ÜÙ\
[š[˜ÛY\Ê	ÔZ[ˆœ›Þ™[ÝÚXÚÈÜXÚY\È[™\ˆ‹KŒŠ¸ $ÌLJH[™ŒKŒIÊJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMHœ›Þ™[ˆÚÛHÝ]È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝŽ
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMKMKLKMWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌM[ÏO˜Ø[Ê	ÒX]™X]YÛÛ[Z[]YYX]	ËË‹‹œØ[\KM”[™[YKM“X™[YKM“XŽYKM•\ÙNYKM’YYKM”ÓÎŒM•ÛYKMÝNŒÌM\ÎŒKŒKMÙŒKKM’ÎŒKM“YNŒŒKM“Y[Œ‹KM”ŽŒ‹KM•NŒŒKM•ŽŒŒËM•ÎŒŒKM•ŒŒKM•NŒŒKM•LŒŒKM•LNŒŒKM•LŽŒŒKM•LÎŒŒKM•MŒŒKM•MNŒŒKM•MŽŒŒKM•MÎŒŒKM•NŒŒKM›YNŒM’NŒM’ŒM•ŽŒM”ÎŒM‘\žNŒM‘Ü˜\NŒM“š]ŒM”ÜÎŒM”ÛNŒM”šXŽŒM[ÎŒM”ÛÜŽŒM‘XNŒM•ØÎŒM”Ý[ŽŒM”ÝXÎŒMØ\ŽŒM™]NŒM‘QŒ›ÝZ[ŽŒMK˜]ŒLØ\˜ŽÝYØ\ŽŒ‹YYŒKØ]Œ‹˜[œÎŒ[š[X[YKÚÛ]Y˜NŒ‹Y˜NŒ‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒÛÙ][NØØ[ŒM‹M“[ÎÌM•Ø]\ŽŒÌM“YX]LM“X[ŽŒKM“T“NŒŒM”NŒMš[™\ŽŒËKM”ÛÞNŒ‹M•[\M•˜[œÚ]M“ÜšYÚ[ŽYKMØ[\YKM“Ý™\›\YKM”›ØÙ\ÜÎYKM”ÛŽŒLM”Ø[ŒM“Ý\“˜NM“Ý\‘˜]YKM”ÛÞSX™[YKM“•ŽYKMÛÛÚÎYKM“X\YKM•™]YKM“X]š^YKMYØÎYKœM”Ù[ZHŽˆYKœMÛÛÚÙYŽˆ˜[ÙKœMÛÜ™HŽˆŒœM”™]Žˆ˜[ÙKœMÚ[ŽˆYKœM”ÙX[Žˆ˜[ÙKœM‘ž™\›ÈŽˆ˜[ÙKœMTHŽˆLœMTˆŽˆLœMTÈŽˆLœMTŽˆLœMTHŽˆLœM–SLHŽˆLœM–SLˆŽˆLœM–SLÈŽˆLœM–SMŽˆLœM–SMHŽˆLœM‘PÌHŽˆLœM‘PÌˆŽˆLœM‘PÌÈŽˆLœM‘PÍŽˆLœM‘PÍHŽˆLœM”ÕHŽˆLœM”ÕˆŽˆLœM”ÕÈŽˆLœM”ÕŽˆLœM”ÕHŽˆLœM“ÒÔØ[ŽˆYKœM“ÒÐØ[\HŽˆYK‹‹›ßJKÛM[ÏO˜ÚXÚÌMŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜM’Y™˜[Ù_KÜM”[™[™˜[Ù_KÜM“XŽ™˜[Ù_KÜM“X™[™˜[Ù_KÜM•\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜM”ÓÎŒLKÜM•Û™˜[Ù_KÜM“Ý\ŽY_KÜM“ÎYKM”›ÛÙŽYKÛÙ][NŒLŒ_KÜM‘œ™YNYKM”›ÛÙŽY_KÜM‘’YKM”›ÛÙŽY_KÜM‘”ÎY_KÜMÝNŒÌŒ_KÜM\ÎŒKŒL_KÜMÙŒKL_KÜM’ÎŒKŒ_KÜM“YNŒŒL_KÜM“Y[Œ‹L_KÜM”ŽŒ‹L_KÜM•NŒŒL_KÜM•ŽŒŒÎNNNNNNNNNNNNNNMŸKÜM•ÎŒŒL_KÜM•ŒŒL_KÜM•NŒŒL_KÜM•LŒŒL_KÜM•LNŒŒL_KÜM•LŽŒŒL_KÜM•LÎŒŒL_KÜM•MŒŒL_KÜM•MNŒŒL_KÜM•MŽŒŒL_KÜM•MÎŒŒL_KÜM•NŒŒL_KÜM›YNŒŒŒ_KÜM’NŒŒŒ_KÜM’ŒLŒ_KÜM•ŽŒLŒ_KÜM”ÎŒŒŒ_KÜM‘\žNŒÌŒ_KÜM‘Ü˜\NLŒ_KÜM“š]ŽŒ_KÜM”ÜÎŒŒŒŒ_KÜM”ÛNLŒ_KÜM”šXŽŒLŒ_KÜM[ÎŒÌŒ_KÜM”ÛÜŽŒMLŒ_KÜM‘XNŒLŒ_KÜM•ØÎLŒ_KÜM”Ý[ŽŒŒŒ_KÜM”ÝXÎLŒ_KÜMØ\ŽŒŒŒ_KÜM™]NŒŒŒ_KÜM‘QŒÍKŒ_KÜM“ÛZ]Y_KÜM”›ØÙ\ÜÎ™˜[Ù_KÜM“ÜšYÚ[Ž™˜[Ù_KÜMÛÛ™›XÝY_KÜM‘ÓNY_KÜM”•NY_KÜMÛÜ™NÍ_KÜMÛÜ™N›[KÜM”Ù[ZN™˜[Ù_KÜMÛÛÚÙYY_KÜMÛÛÚÎ™˜[Ù_KÜM“X\™˜[Ù_KÜMØ[\™˜[Ù_KÜM•[\Œ_KÜM•˜[œÚ]Œ_KÜM•˜[œÚ]›[KÜMÚ[™˜[Ù_KÜM‘œ›Þ™[ŽY_KÜM•™]™˜[Ù_KÜM˜[›™YY_KÜM“X]š^™˜[Ù_KÜM”ÛŽŒLŒ_KÜM”Ø[Œ_KÜM“Ý\“˜N›[KÜM”Ý[žNY_KÜM“•Ž™˜[Ù_KÜMYØÎ™˜[Ù_KÜM’NŒLKM”ÎŒLKÜM’Œ_KÜM‘˜]YYK˜[œÎ‹ŒŒ_KÜM“XXÙNY_KÜM“ÝÐÛZ[NYKM”›ÛÙŽY_KÜM“Ý™\›\™˜[Ù_KÜM“Ý]ÚYNY_KÜM“[ÎÌŒ_KÜM•Ø]\ŽŒÌŒ_KÜM“YX]KŽN_KÜM“X[ŽŒŽN_KÜM“T“NŒŒŒ_KÜM”NŒ_KÜM”NŽKM”Ý[žNYKM”Ù\ŽY_KÜM”ÜšÎY_KÜM“Ý\‘˜]™˜[Ù_KÜMš[™\ŽŒËL_KÜM”ÛÞNŒ‹Œ_KÜM”ÛÞSX™[™˜[Ù_KÜM\YšXÚX[Y_KÜM“š]Œ_KÜM”ÜÎŒ_KÜM›YNŒ_KÜM”ÝXÎŒ_KÜM‘^˜SX[ŽYKM”›ÛÙŽY_KÜM”›ÝÛÝ\˜ÙNYKM”›ÛÙŽY_KÜM”›ÝYÚYKM”›ÛÙŽYKM”™NŒLWJX\ÜÙ\
ÛMŠ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝ›Ý]\ÏVÞÈœM”Ù[ZHŽˆYKœMÛÛÚÙYŽˆ˜[ÙKœMÛÜ™HŽˆŒœM”™]Žˆ˜[ÙKœMÚ[ŽˆYKœM”ÙX[Žˆ˜[ÙKœM‘ž™\›ÈŽˆ˜[ÙKœMTHŽˆLœMTˆŽˆLœMTÈŽˆLœMTŽˆLœMTHŽˆLœM–SLHŽˆLœM–SLˆŽˆLœM–SLÈŽˆLœM–SMŽˆLœM–SMHŽˆLœM‘PÌHŽˆLœM‘PÌˆŽˆLœM‘PÌÈŽˆLœM‘PÍŽˆLœM‘PÍHŽˆLœM”ÕHŽˆLœM”ÕˆŽˆLœM”ÕÈŽˆLœM”ÕŽˆLœM”ÕHŽˆLœM“ÒÔØ[ŽˆYKœM“ÒÐØ[\HŽˆY_KÈœM”Ù[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆYKœMÛÜ™HŽˆMKœM”™]Žˆ˜[ÙKœMÚ[ŽˆYKœM”ÙX[Žˆ˜[ÙKœM‘ž™\›ÈŽˆ˜[ÙKœMTHŽˆLœMTˆŽˆLœMTÈŽˆLœMTŽˆLœMTHŽˆLœM–SLHŽˆLœM–SLˆŽˆLœM–SLÈŽˆLœM–SMŽˆLœM–SMHŽˆLœM‘PÌHŽˆLœM‘PÌˆŽˆLœM‘PÌÈŽˆLœM‘PÍŽˆLœM‘PÍHŽˆLœM”ÕHŽˆLœM”ÕˆŽˆLœM”ÕÈŽˆLœM”ÕŽˆLœM”ÕHŽˆLœM“ÒÔØ[ŽˆYKœM“ÒÓ\ÝŽˆYKœM”ÔŒHŽˆLœM”ÔŒˆŽˆLœM”ÔŒÈŽˆLœM”ÔŽˆLœM”ÔHŽˆLœM“ÒÐØ[\HŽˆY_KÈœM”Ù[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆ˜[ÙKœMÛÜ™HŽˆMKœM”™]ŽˆYKœMÚ[Žˆ˜[ÙKœM”ÙX[ŽˆYKœM‘ž™\›ÈŽˆYKœM“ÒÑPÔˆŽˆYKœM“ÒÔÕˆŽˆYKœM“ÒÔØ[ŽˆYKœM“ÒÓ\ÝŽˆYKœM“ÒÔÔ”ˆŽˆYKœM“ÒÐ›ÝŽˆYKœM“ÒÐØ[\HŽˆY_WKÚ[[™Ù\ÏVÖÞÈœMTHŽˆL_KÈœMTHŽˆL_KÈœMTHŽˆ[KÈœM–SLHŽˆL_KÈœM–SMHŽˆL_KÈœM–SMHŽˆ[KÈœM‘PÌHŽˆL_KÈœM‘PÍHŽˆL_KÈœM‘PÍHŽˆ[KÈœM”ÕHŽˆL_KÈœM”ÕHŽˆL_KÈœM”ÕHŽˆ[KÈœM“ÒÔØ[Žˆ˜[Ù_KÈœM“ÒÐØ[\HŽˆ˜[Ù_WKÞÈœMTHŽˆL_KÈœMTHŽˆL_KÈœMTHŽˆ[KÈœM–SLHŽˆL_KÈœM–SMHŽˆL_KÈœM–SMHŽˆ[KÈœM‘PÌHŽˆL_KÈœM‘PÍHŽˆL_KÈœM‘PÍHŽˆ[KÈœM”ÕHŽˆL_KÈœM”ÕHŽˆL_KÈœM”ÕHŽˆ[KÈœM“ÒÔØ[Žˆ˜[Ù_KÈœM“ÒÓ\ÝŽˆ˜[Ù_KÈœM”ÔŒHŽˆL_KÈœM”ÔHŽˆL_KÈœM”ÔHŽˆ[KÈœM“ÒÐØ[\HŽˆ˜[Ù_WKÞÈœM“ÒÑPÔˆŽˆ˜[Ù_KÈœM“ÒÔÕˆŽˆ˜[Ù_KÈœM“ÒÔØ[Žˆ˜[Ù_KÈœM“ÒÓ\ÝŽˆ˜[Ù_KÈœM“ÒÔÔ”ˆŽˆ˜[Ù_KÈœM“ÒÐ›ÝŽˆ˜[Ù_KÈœM“ÒÐØ[\HŽˆ˜[Ù_WWB™›ÜŠÛÛœÝÚKWHÙˆ›Ý]\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠJKš\ÜÝY\ÊJBˆYŠOOOL
^Âˆ\ÜÙ\
ÚXÚÌMŠË‹‹œKMTNŒL_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPHYÚY[™H™]šY]ÈÛ›HŠJJBˆ\ÜÙ\
ÚXÚÌMŠË‹‹œKM“ÒÔØ[™˜[Ù_JKš\ÜÝY\ËœÛÛYJÏOœËš[˜ÛY\ÊPˆÝØY™]HŠJJBˆBˆ›ÜŠÛÛœÝˆÙˆÚ[[™Ù\ÖÚWJX\ÜÙ\
ÛMŠË‹‹œK‹‹žŸJK”ÓÓ‹œÝš[™ÚYžJŠJBŸB˜ÛÛœÝY˜]OŠÙ˜]ØØ[ÍŠÎJ™˜]M•Ø]\ŽY˜]M“[Î“X]›Z[ŠÌY˜]
KØ]ŒK]Y˜N‹KY˜N‹KM”›ÛÙŽY_JB˜ÛÛœÝÜXÙO^ÜM“XXÙNYKM”ÜXÙNYKMYŽŒŒMŒNŒLM’PNŒÌM’PŽŒMKM”ØYŽŒLB˜ÛÛœÝœ›ÜÝ^ÜM‘œ›Þ™[”ØÛÜNYKMÚ[™˜[ÙKM‘œ›Þ™[ŽYKM•[\‹LNM•˜[œÚ]‹LNB™›ÜŠÛÛœÝHÙˆÜÜXÙKœ›ÜÝË‹‹žŠÊKM“ÝÐÛZ[NY_KÜM‘˜]YYK˜[œÎ‹ŒŸKÜM”Ý[žNYKM”Ù\ŽY_KÜM“ÎYKM”›ÛÙŽYKÛÙ][NŒLŒM“Ý\“˜NŒLŒKÜM’NŒLM”ÎŒLKË‹‹œ›Ý]\ÖÌWKMÛÜ™NÍ_WJH\ÜÙ\
ZÛMŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹™œ›ÜÝM•[\‹LMËŽN_KË‹‹™œ›ÜÝM•˜[œÚ]‹LMËŽN_KË‹‹œ›Ý]\ÖÌWKMÛÜ™NÍŽN_KË‹‹œ›Ý]\ÖÌ—KM‘ž™\›Î™˜[Ù_KË‹‹œ›Ý]\ÖÌ—KM”ÙX[™˜[Ù_KË‹‹œ›Ý]\ÖÌ—KMÚ[Y_KË‹‹œÜXÙKM”ØYŽŒLŒ_KË‹‹œÜXÙKMYŽŒŒŒ_KË‹‹œÜXÙKM’PŽŒMKŒ_KË‹‹žŠËŒJKM“ÝÐÛZ[NY_KÜM“ÎYKM”›ÛÙŽYKÛÙ][NŒLŒŒKM“Ý\“˜NŒLŒŒ_WJX\ÜÙ\
ÛMŠJK”ÓÓ‹œÝš[™ÚYžJJJB™›ÜŠÛÛœÝÚËX^HÙˆÖÉÜM“Ý\‘˜]	ËWKÉÜMš\™	ËMWKÉÜM”ÜšÉËÌKÉÜM“ÝÐÛZ[IË×KÉÜM“ÝÔ›ÙXÝ	ËLKÉÜM‘^˜SX[‰ËŽNWWJ^ÂˆÛÛœÝO^ÜM“Ý\‘˜]ˆVÉÜMš\™	Ë	ÜM”ÜšÉ×Kš[˜ÛY\ÊÊKÚ×NY_Bˆ\ÜÙ\
ZÛMŠË‹‹œK‹‹žŠX^
_JKÊBˆ\ÜÙ\
ÛMŠË‹‹œK‹‹žŠX^
ËŒJ_JKÊBŸB˜ÛÛœÝ˜[YY^Ë‹‹œ›Ý]\ÖÌWKM“˜[YYYKM“š]ŽM”ÛŽLM”ÜÎŒLÌŒM•ŒÍLŒM’[NYKM‘\žNŒMKMÛÛÝ\“ÜÜÎY_B˜ÛÛœÝÙ\š[™ÐÛZ[O^ÜM”›ÝYÚYKM”›ÛÙŽYKM”™NŒLÙ\š[™ÎŒMXÚÎŒŽB˜\ÜÙ\
ZÛMŠÙ\š[™ÐÛZ[JJB˜\ÜÙ\
ÛMŠË‹‹œÙ\š[™ÐÛZ[KÙ\š[™ÎŒLÌJJB˜ÛÛœÝ[™\™ÞPÛZ[O^ÜM”›ÝYÚYKM”›ÛÙŽYKM”™NŒL‹‹žŠ
_B˜\ÜÙ\
ZÛMŠ[™\™ÞPÛZ[JJB˜\ÜÙ\
ÛMŠË‹‹™[™\™ÞPÛZ[K‹‹žŠJ_JJB™›ÜŠÛÛœÝÙ^HÙˆÉÜMØ\‰Ë	ÜM™]IË	ÜM‘Q	Ë	ÜM‘XIË	ÜM•ØÉË	ÜM”Ý[‰Ë	ÜM›YI×J^Âˆ\ÜÙ\
ÛMŠË‹‹›˜[YYÚÙ^WNŒKM‘XÛÎY_JJBŸB˜\ÜÙ\
ÛMŠË‹‹›˜[YYM•›[JJB˜\ÜÙ\
ÛMŠË‹‹›˜[YYMÛÛÝ\“ÜÜÎ™˜[Ù_JJB˜\ÜÙ\
ÛMŠË‹‹›˜[YYM”ÜÎŒJJB˜\ÜÙ\
ÛMŠÜM”›ÝYÚYKM”›ÛÙŽ™˜[ÙKM”™NŒJJB˜\ÜÙ\
ÛMŠÜM”›ÝYÚYKM”›ÛÙŽYKM”™NŒJJB™›ÜŠÛÛœÝHÙˆÛ˜[YYË‹‹›˜[YYM•[œ]NYKM”ÛŽŒŒKË‹‹›˜[YYM•[œ]NYKMÚÜYKM”ÛŽŒLKÜM”Ý[žNYKM”Ù\ŽYKM”NŒLM“T“NŒMš\™YKM“Ý\‘˜]™˜[Ù_KÜMš[™\ŽŒËLKM’[Z]][ÛŽY_KÜM›YNŒŒM‘XÛÎY_KÜM”ÜÎŒŒŒM•ŒÌKÜM”ÝXÎLM˜\Ú\ÎYKM‘QŒÍKM”Ý[ŽŒŒKÜM”›ÝYÚYKM”›ÛÙŽYKM”™NÍ_KÜM”›ÝÛÝ\˜ÙNYKM”›ÛÙŽYKM”™NŒLWJX\ÜÙ\
ZÛMŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹™œ›ÜÝM‘œ›Þ™[”ØÛÜN™˜[Ù_KË‹‹›˜[YYM•ŒÍLŒ_KË‹‹›˜[YYM”ÜÎŒLÌŒ_KË‹‹›˜[YYM”ÛŽL_KË‹‹›˜[YYM•[œ]NYKM”ÛŽŒŒ_KË‹‹›˜[YYM‘\žNŒMŸKË‹‹›˜[YYM”ÎŒ_KË‹‹›˜[YYM“š]ŽŒ_KË‹‹›˜[YYM”ÝXÎKM˜\Ú\ÎY_KË‹‹›˜[YYM‘QŒ_KÜM”ÝXÎLŒKM˜\Ú\ÎY_KÜM”ÝXÎŒLM˜\Ú\ÎY_WJX\ÜÙ\
ÛMŠJK”ÓÓ‹œÝš[™ÚYžJJJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMˆX]™X]YÛÛ[Z[]YYX]8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌM‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌM‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝNJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠM—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌM‹M‹LKM—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLM‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMÏ[ÏO˜Ø[Ê	ÐÛ\šYšYYÛÜ™X[	ËË‹‹œØ[\KMÔ[™[YKMÓX™[YKMÓXŽYKMÕ\ÙNYKMÒYYK[š]ˆ›[‹[œÚ]NŒKŒ‹Ù\š[™ÎŒLXÚÎŒL›ÝZ[ŽŒ˜]ŒØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÝYØ\ŽŒÌØ\˜ŽŒÌYYŒKÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒšXœ™NŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒØØ[ŒLŒMÐ˜\Ú\ÎYKMÐØ[ŽYKMÕ[ŽŒMLMÓXXÙNYKMÔØYŽŒLMÐ\NYKMÔ]LMÔÝÛ™NYKMÒÎKMÐÛÛX›ÎYKMÐYŽŒŒMÐŒNŒLMÔŒËKMÐ™[ŽŒMÔÓÎŒMÔÝÙY]YKMÓ‘YKMÓY]ŒŒMÐØ\œšY\ŽYKMÓX]š^YKMÕÛYKMÐÛÛX›Ô›ÛÙŽYKMÕØ]\ŽYKMÒŽŒKMÕÔÎŒÌMÐXÚYŒËKMÔšYÚYYKMÐØ\LMÑš[LMÕ\ÙYLMÖZY[ŒLMÒÎŒMÓ˜NŽMÔÙ\”ÓÎŒMÓX\YKMÒ[˜ÎYKMÖYKMÐLNŒLŒMÐLŽŒŒMÐLÎŒLŒMÐLŽNŒŒMÐLÌNŒŒŒMÐLÌŽŒLŒMÐLÌÎŒLŒMÐLÍŒÌŒMÐLÍNŒŒŒMÐLÍŽLŒMÐLÍÎLŒMÐLÎŒŒŒMÐLÎNŒŒŒMÐMLŒMÐMNLŒMÐMŽŒŒŒMÐMÎŒLŒMÐMŒMLŒMÐMNŒÌŒMÐMŽLŒMÐMÎŒLŒMÐMŒLŒMÐMNŒŒŒMÐMLŒÌËŒMÐMLNŒLŒMÐMLŽLŒMÐMLÎŒŒŒMÐMMŒLŒMÐMMNŒLŒMÐMMŽŒLŒMÐMMÎLŒMÐMNLŒMÐMNNLŒMÐMŒNŒŒŒMÐMŒŽLŒMÐMŒÎŒŒŒMÐMŒÌŒMÐMNŒLŒMÐMŽŒLŒMÐMÎŒLŒMÐMŽLŒMÐMŽNŒLŒMÐMÌNŒLŒMÐMÌŽŒŒŒMÐMÌÎLŒMÐMÍŒLŒMÐMÍNŒLŒMÐMÍŽŒŒŒMÐMÍÎŒLŒMÐMÎŽŒMÐØ[KMÒ\›ÛŽŒLMÓ]\ŽLMÔ”LMÔšXŽLMÔØXÎŒÌMÐÙŒKKMÒÎŒKMÓYNŒŒKMÓY[Œ‹KMÔŽŒKMÐÝNŒŒMÐ\ÎŒKœMÔ™\ÈŽˆYKœMÒX]Žˆ˜[ÙKœMÔ™]Žˆ˜[ÙKœMÐŒÕLHŽˆLœMÐŒÕLˆŽˆLœMÐŒÕLÈŽˆLœMÐŒÕMŽˆLœMÐŒÕMHŽˆLœMÐLHŽˆLœMÐLˆŽˆLœMÐLÈŽˆLœMÐMŽˆLœMÐMHŽˆLœMÐULHŽˆLœMÐULˆŽˆLœMÐULÈŽˆLœMÐUMŽˆLœMÐUMHŽˆLœMÐ•HŽˆYKœMÐÕHŽˆYKœMÐŽHŽˆYKœMÐŽUHŽˆYK‹‹›ßJKÛMÏ[ÏO˜ÚXÚÌMÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMÒY™˜[Ù_KÜMÔ[™[™˜[Ù_KÜMÓXŽ™˜[Ù_KÜMÓX™[™˜[Ù_KÜMÕ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒÌ_KÜÛÙ][N›[KØÛZ[NY_KÝ[š]ˆ™ÈŸKÙ[œÚ]N›[KÜMÕ[ŽŒML_KÜMÔØYŽŒL_KÜMÔ]L_KÜMÒÎKŒ_KÜMÐYŽŒŒ_KÜMÐŒNŒL_KÜMÐ™[ŽŒ_KÜMÔŒËLKMÐ™[ŽŒL_KÜMÔÓÎŒLKÜMÔÓØYYKMÔÓÎ_KÜMÔÓÎŽMÔÙ\”ÓÎÌŒKMÔÝ[Y_KÜMÔÝÙY]™˜[Ù_KÜMÓ‘™˜[Ù_KÜMÓY]ŒŒ_KÜMÐØ\œšY\Ž™˜[Ù_KÜMÓÝ\ŽY_KÜMÓÝÎYKMÔ›ÛÙŽY_KÜMÓ›ÎYKMÔ›ÛÙŽY_KÜMÓNY_KÜMÑœ™YNYKMÔ›ÛÙŽY_KÜMÐLNŒLŒ_KÜMÐLŽŒŒ_KÜMÐLÎŒLŒ_KÜMÐLŽNŒŒ_KÜMÐLÌNŒŒŒ_KÜMÐLÌŽŒLŒ_KÜMÐLÌÎŒLŒ_KÜMÐLÍŒÌŒ_KÜMÐLÍNŒŒŒ_KÜMÐLÍŽLŒ_KÜMÐLÍÎLŒ_KÜMÐLÎŒŒŒ_KÜMÐLÎNŒŒŒ_KÜMÐMLŒ_KÜMÐMNLŒ_KÜMÐMŽŒŒŒ_KÜMÐMÎŒLŒ_KÜMÐMŒMLŒ_KÜMÐMNŒÌŒ_KÜMÐMŽLŒ_KÜMÐMÎŒLŒ_KÜMÐMŒLŒ_KÜMÐMNŒŒŒ_KÜMÐMLŒÌËŒ_KÜMÐMLNŒLŒ_KÜMÐMLŽLŒ_KÜMÐMLÎŒŒŒ_KÜMÐMMŒLŒ_KÜMÐMMNŒLŒ_KÜMÐMMŽŒLŒ_KÜMÐMMÎLŒ_KÜMÐMNLŒ_KÜMÐMNNLŒ_KÜMÐMŒNŒŒŒ_KÜMÐMŒŽLŒ_KÜMÐMŒÎŒŒŒ_KÜMÐMŒÌŒ_KÜMÐMNŒLŒ_KÜMÐMŽŒLŒ_KÜMÐMÎŒLŒ_KÜMÐMŽLŒ_KÜMÐMŽNŒLŒ_KÜMÐMÌNŒLŒ_KÜMÐMÌŽŒŒŒ_KÜMÐMÌÎLŒ_KÜMÐMÍŒLŒ_KÜMÐMÍNŒLŒ_KÜMÐMÍŽŒŒŒ_KÜMÐMÍÎŒLŒ_KÜMÐMÎŽŒ_KÜMÐØ[KŒ_KÜMÒ\›ÛŽŒLŒ_KÜMÓ]\ŽLŒ_KÜMÔ”LŒ_KÜMÔšXŽLŒ_KÜMÔØXÎŒÌŒ_KÜMÐÙŒKL_KÜMÒÎŒKŒ_KÜMÓYNŒŒL_KÜMÓY[Œ‹L_KÜMÔŽŒL_KÜMÐÝNŒŒŒ_KÜMÐ\ÎŒL_KÜMÒŽŒŽN_KÜMÕÔÎŒŽKŽN_KÜMÐXÚYŒËL_KÜMÑš[KŽN_KÜMÑ›^Y_KÜMÕ\ÙYŒKÜMÖZY[LKÜMÒÎŒ_KÜMÕÛ™˜[Ù_KÜMÖ™˜[Ù_KÜMÓX\™˜[Ù_KÜMÔ™\Î™˜[Ù_KÜMÔ™]Y_KÜMÓ˜NÎ_KÜMÓÎYKMÔ›ÛÙŽYKÛÙ][NŒLŒKMÓ˜NŒLŒ_WJX\ÜÙ\
ÛMÊ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMÔ™\ÈŽˆYKœMÒX]Žˆ˜[ÙKœMÔ™]Žˆ˜[ÙKœMÐŒÕLHŽˆLœMÐŒÕLˆŽˆLœMÐŒÕLÈŽˆLœMÐŒÕMŽˆLœMÐŒÕMHŽˆLœMÐLHŽˆLœMÐLˆŽˆLœMÐLÈŽˆLœMÐMŽˆLœMÐMHŽˆLœMÐULHŽˆLœMÐULˆŽˆLœMÐULÈŽˆLœMÐUMŽˆLœMÐUMHŽˆLœMÐ•HŽˆYKœMÐÕHŽˆYKœMÐŽHŽˆYKœMÐŽUHŽˆY_KÈœMÔ™\ÈŽˆ˜[ÙKœMÒX]ŽˆYKœMÔ™]Žˆ˜[ÙKœMÐŒLLHŽˆLœMÐŒLLˆŽˆLœMÐŒLLÈŽˆLœMÐŒLMŽˆLœMÐŒLMHŽˆLœMÐŒLULHŽˆLœMÐŒLULˆŽˆLœMÐŒLULÈŽˆLœMÐŒLUMŽˆLœMÐŒLUMHŽˆLœMÐŒL•HŽˆYKœMÐŒLÕHŽˆYKœMÐŒMHŽˆYKœMÐŒMUHŽˆYKœMÐŒM•HŽˆYKœMÐŒMÕHŽˆY_KÈœMÔ™\ÈŽˆ˜[ÙKœMÒX]Žˆ˜[ÙKœMÔ™]ŽˆYKœMÐŒNLHŽˆLœMÐŒNLˆŽˆLœMÐŒNLÈŽˆLœMÐŒNMŽˆLœMÐŒNMHŽˆLœMÐŒNUHŽˆYKœMÐŒŒHŽˆYKœMÐŒŒUHŽˆYKœMÐŒŒ•HŽˆYKœMÐŒŒÕHŽˆYKœMÐŒHŽˆYKœMÐŒUHŽˆY_WK\œ›ÜœÏVÖÞÈœMÐŒÕMHŽˆ[KÈœMÐŒÕLHŽˆL_KÈœMÐŒÕMHŽˆL_KÈœMÐMHŽˆ[KÈœMÐLHŽˆL_KÈœMÐMHŽˆL_KÈœMÐUMHŽˆ[KÈœMÐULHŽˆL_KÈœMÐUMHŽˆL_KÈœMÐ•HŽˆ˜[Ù_KÈœMÐÕHŽˆ˜[Ù_KÈœMÐŽHŽˆ˜[Ù_KÈœMÐŽUHŽˆ˜[Ù_WKÞÈœMÐŒLMHŽˆ[KÈœMÐŒLLHŽˆL_KÈœMÐŒLMHŽˆL_KÈœMÐŒLUMHŽˆ[KÈœMÐŒLULHŽˆL_KÈœMÐŒLUMHŽˆL_KÈœMÐŒL•HŽˆ˜[Ù_KÈœMÐŒLÕHŽˆ˜[Ù_KÈœMÐŒMHŽˆ˜[Ù_KÈœMÐŒMUHŽˆ˜[Ù_KÈœMÐŒM•HŽˆ˜[Ù_KÈœMÐŒMÕHŽˆ˜[Ù_WKÞÈœMÐŒNMHŽˆ[KÈœMÐŒNLHŽˆL_KÈœMÐŒNMHŽˆL_KÈœMÐŒNUHŽˆ˜[Ù_KÈœMÐŒŒHŽˆ˜[Ù_KÈœMÐŒŒUHŽˆ˜[Ù_KÈœMÐŒŒ•HŽˆ˜[Ù_KÈœMÐŒŒÕHŽˆ˜[Ù_KÈœMÐŒHŽˆ˜[Ù_KÈœMÐŒUHŽˆ˜[Ù_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMÊJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMÊË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸB™›ÜŠÛÛœÝHÙˆÞÜMÔŒËLKMÐ™[ŽŒLKÜMÔÙ\”ÓÎÌMÔÓÎŒÍLMÔÝ[YKMÔÓØYYKMÔÓÝ\NY_KÜMÔšYÚY™˜[ÙKMÑ›^Y_KÜMÓÎYKMÔ›ÛÙŽYKMÓ˜NŒLŒÛÙ][NŒLŒWJX\ÜÙ\
ZÛMÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMÊJKš\ÜÝY\ÊJB˜\ÜÙ\
ÛMÊË‹‹žÈœMÔ™\ÈŽˆ˜[ÙKœMÒX]Žˆ˜[ÙKœMÔ™]ŽˆYKœMÐŒNLHŽˆLœMÐŒNLˆŽˆLœMÐŒNLÈŽˆLœMÐŒNMŽˆLœMÐŒNMHŽˆLœMÐŒNUHŽˆYKœMÐŒŒHŽˆYKœMÐŒŒUHŽˆYKœMÐŒŒ•HŽˆYKœMÐŒŒÕHŽˆYKœMÐŒHŽˆYKœMÐŒUHŽˆY_KMÒ[˜Î™˜[Ù_JJB‚˜ÛÛœÛÛK›ÙÊ	ÌMÈÛ\šYšYYÛÜ™X[8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝLÊBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠM×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMËMËLKM×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌM[ÏO˜Ø[Ê	ÐÛÜšX[™\ˆÜXÙIËË‹‹œØ[\KM[™[YKMX™[YKMXŽYKM\ÙNYKMYYKMÓÎŒMÛYKMYŽŒÌMŒNŒMKMÝNŒÌM\ÎKMÛŽŒLMÙŒKKMÎŒKMYNŒŒKMY[Œ‹KMLLMLNŒŒMLŽŒŒMLÎŒŒMMÌMMNŒÌ‹MMŽŒŒMMÎŒLMNŒŒMNNŒŒMLLŒMLMLŒMLNŒMLŽŒMLÎŒMMŒMMNŒMMŽŒMMÎŒMNŒMNNŒMLLŒM^ŒKM[›Ü™Î‹Œ‹MØ]\ŽŽKMÜ]ŒLM\ÎŒ‹M[NŒKMŽŽKŒKMXYÙ]YKMžNYKM\ÚËMÛŒKKMX\YKM]]YKMZYYKM˜\Ú\ÎYKM™X]Y[YKM™\ÚYYNYKM[Z]‹ŒKM˜[˜XÚÎYKM™\Ý[‹ŒKYYŒ[š[X[™˜[ÙKÚÛŒ][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒŒÎœMÚÛHŽˆYKœMÝÙ\ˆŽˆ˜[ÙKœMŽLHŽˆLœMŽLˆŽˆLœMŽLÈŽˆLœMŽMŽˆLœMŽMHŽˆLœMŽULHŽˆLœMŽULˆŽˆLœMŽULÈŽˆLœMŽUMŽˆLœMŽUMHŽˆLœMŒLLHŽˆLœMŒLLˆŽˆLœMŒLLÈŽˆLœMŒLMŽˆLœMŒLMHŽˆLœMŒLULHŽˆLœMŒLULˆŽˆLœMŒLULÈŽˆLœMŒLUMŽˆLœMŒLUMHŽˆLœMŒL•HŽˆYKœMŒLÕLHŽˆLœMŒLÕLˆŽˆLœMŒLÕLÈŽˆLœMŒLÕMŽˆLœMŒLÕMHŽˆLœMŒMLHŽˆLœMŒMLˆŽˆLœMŒMLÈŽˆLœMŒMMŽˆLœMŒMMHŽˆLœMXÚÙYŽˆYKœM›ÛŽˆŒK‹‹›ßJKÛM[ÏO˜ÚXÚÌM
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛM
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMY™˜[Ù_KÜM[™[™˜[Ù_KÜMXŽ™˜[Ù_KÜMX™[™˜[Ù_KÜM\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMÓÎŒLKÜMÛ™˜[Ù_KÜMÝ\ŽY_KÜMÎYKM›ÛÙŽYKÛÙ][NŒLŒ_KÜMœ™YNYKM›ÛÙŽY_KÜM’YKM›ÛÙŽY_KÜM”ÎY_KÜMYŽŒÌŒ_KÜMŒNŒMKŒ_KÜMÝNŒÌŒ_KÜM\ÎKŒ_KÜMÛŽŒLŒ_KÜMÙŒKL_KÜMÎŒKŒ_KÜMYNŒŒL_KÜMY[Œ‹L_KÜMLLŒ_KÜMLNŒŒŒ_KÜMLŽŒŒŒ_KÜMLÎŒŒŒ_KÜMMÌŒ_KÜMMNŒÌ‹Œ_KÜMMŽŒŒŒ_KÜMMÎŒLŒ_KÜMNŒŒŒ_KÜMNNŒŒŒ_KÜMLLŒMLŒ_KÜMÚÛN™˜[Ù_KÜMÝÙ\ŽY_KÜM^ŒKŒ_KÜM[›Ü™Î‹ŒŒ_KÜM^‹_KÜM[NŒKŒ_KÜMÜ]ŒLŒ_KÜM\ÎŒ‹Œ_KÜM›Û‹ŒNNN_KÜM›Û›[KÜMØ]\ŽŽKŒ_KÜMŽŽKŒL_KÜM˜YY_KÜM]]™˜[Ù_KÜM˜\Ú\Î™˜[Ù_KÜMZY™˜[Ù_KÜM™\ÚYYN™˜[Ù_KÜM™\Ý[‹ŒL_KÜM[Z]‹ŒŸKÜMÜ™ÎY_KÜMYY_KÜMYŽŒMKÜMÎ‹ŒŸKÜMÛZ]Y_KØYYŒ_KØ[š[X[Y_KÛÚ[Y_KÜM\ÚËŒ_KÜMÛŒKL_KÜM\ÚŒKKÜMÙ]Y_KÜMXYžNY_KÜMÜš[šÛ\ŽY_KÜM™X]Y[™˜[Ù_WJX\ÜÙ\
ÛM

K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMÚÛHŽˆYKœMÝÙ\ˆŽˆ˜[ÙKœMŽLHŽˆLœMŽLˆŽˆLœMŽLÈŽˆLœMŽMŽˆLœMŽMHŽˆLœMŽULHŽˆLœMŽULˆŽˆLœMŽULÈŽˆLœMŽUMŽˆLœMŽUMHŽˆLœMŒLLHŽˆLœMŒLLˆŽˆLœMŒLLÈŽˆLœMŒLMŽˆLœMŒLMHŽˆLœMŒLULHŽˆLœMŒLULˆŽˆLœMŒLULÈŽˆLœMŒLUMŽˆLœMŒLUMHŽˆLœMŒL•HŽˆYKœMŒLÕLHŽˆLœMŒLÕLˆŽˆLœMŒLÕLÈŽˆLœMŒLÕMŽˆLœMŒLÕMHŽˆLœMŒMLHŽˆLœMŒMLˆŽˆLœMŒMLÈŽˆLœMŒMMŽˆLœMŒMMHŽˆLœMXÚÙYŽˆYKœM›ÛŽˆŒ_KÈœMÚÛHŽˆ˜[ÙKœMÝÙ\ˆŽˆYKœMŒMULHŽˆLœMŒMULˆŽˆLœMŒMULÈŽˆLœMŒMUMŽˆLœMŒMUMHŽˆLœMŒM•LHŽˆLœMŒM•LˆŽˆLœMŒM•LÈŽˆLœMŒM•MŽˆLœMŒM•MHŽˆLœMŒMÕLHŽˆLœMŒMÕLˆŽˆLœMŒMÕLÈŽˆLœMŒMÕMŽˆLœMŒMÕMHŽˆLœMŒNLHŽˆLœMŒNLˆŽˆLœMŒNLÈŽˆLœMŒNMŽˆLœMŒNMHŽˆLœMŒNUHŽˆYKœMŒŒLHŽˆLœMŒŒLˆŽˆLœMŒŒLÈŽˆLœMŒŒMŽˆLœMŒŒMHŽˆLœMŒŒULHŽˆLœMŒŒULˆŽˆLœMŒŒULÈŽˆLœMŒŒUMŽˆLœMŒŒUMHŽˆLœMXÚÙYŽˆYKœM›ÛŽˆŒ_WK\œ›ÜœÏVÖÞÈœMŽMHŽˆ[KÈœMŽLHŽˆL_KÈœMŽMHŽˆL_KÈœMŽUMHŽˆ[KÈœMŽULHŽˆL_KÈœMŽUMHŽˆL_KÈœMŒLMHŽˆ[KÈœMŒLLHŽˆL_KÈœMŒLMHŽˆL_KÈœMŒLUMHŽˆ[KÈœMŒLULHŽˆL_KÈœMŒLUMHŽˆL_KÈœMŒL•HŽˆ˜[Ù_KÈœMŒLÕMHŽˆ[KÈœMŒLÕLHŽˆL_KÈœMŒLÕMHŽˆL_KÈœMŒMMHŽˆ[KÈœMŒMLHŽˆL_KÈœMŒMMHŽˆL_WKÞÈœMŒMUMHŽˆ[KÈœMŒMULHŽˆL_KÈœMŒMUMHŽˆL_KÈœMŒM•MHŽˆ[KÈœMŒM•LHŽˆL_KÈœMŒM•MHŽˆL_KÈœMŒMÕMHŽˆ[KÈœMŒMÕLHŽˆL_KÈœMŒMÕMHŽˆL_KÈœMŒNMHŽˆ[KÈœMŒNLHŽˆL_KÈœMŒNMHŽˆL_KÈœMŒNUHŽˆ˜[Ù_KÈœMŒŒMHŽˆ[KÈœMŒŒLHŽˆL_KÈœMŒŒMHŽˆL_KÈœMŒŒUMHŽˆ[KÈœMŒŒULHŽˆL_KÈœMŒŒUMHŽˆL_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
JKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛM
Ë‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÝÙ\^ÈœMÚÛHŽˆ˜[ÙKœMÝÙ\ˆŽˆYKœMŒMULHŽˆLœMŒMULˆŽˆLœMŒMULÈŽˆLœMŒMUMŽˆLœMŒMUMHŽˆLœMŒM•LHŽˆLœMŒM•LˆŽˆLœMŒM•LÈŽˆLœMŒM•MŽˆLœMŒM•MHŽˆLœMŒMÕLHŽˆLœMŒMÕLˆŽˆLœMŒMÕLÈŽˆLœMŒMÕMŽˆLœMŒMÕMHŽˆLœMŒNLHŽˆLœMŒNLˆŽˆLœMŒNLÈŽˆLœMŒNMŽˆLœMŒNMHŽˆLœMŒNUHŽˆYKœMŒŒLHŽˆLœMŒŒLˆŽˆLœMŒŒLÈŽˆLœMŒŒMŽˆLœMŒŒMHŽˆLœMŒŒULHŽˆLœMŒŒULˆŽˆLœMŒŒULÈŽˆLœMŒŒUMŽˆLœMŒŒUMHŽˆLœMXÚÙYŽˆYKœM›ÛŽˆŒ_KÙ]^ÜMžN™˜[ÙKMÙ]YKM›Û‹ŒLKM\Ú‹ŒÍËMÛŒKŒÍ_KÛZ]^ÜMÛZ]YKM^›ÛÙŽYKM[™[™˜[ÙKØØ[›[B™›ÜŠÛÛœÝHÙˆÞÜMÓÎŒLMÝ[Y_KÜMÎYKM›ÛÙŽYKÛÙ][NŒLŒKÜM”ÎYKM›ÛÙŽY_KÙ]ÛZ]Ë‹‹œÝÙ\‹‹‹Ù]M›Û‹ŒN_KÜMXYÙ]™˜[ÙKMXYžNYKMŽŒLKÜMÜ™ÎYKMÜ™ÓÒÎYKMÔN‹Œ‹M™\Ý[‹Œ_KÜM^‹KM[›Ü™Î‹Œ_KÜM^ŒM[›Ü™ÎŒWJX\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
JKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞÜMXÚÙY™˜[Ù_KÜM›Ü˜šY[ŽY_KÜM›Û‹ŒNN_KÜMØ]\ŽŽKŒ_KÜMMÎŒ_KÜMLLŒ_KË‹‹Ù]M›Û‹ŒN_KË‹‹Ù]M\Ú‹ŒÍÌ_KË‹‹›ÛZ]Mœ™YNYKM›ÛÙŽY_KÜMÜ™ÎYKMÜ™ÓÒÎYKMÔN‹Œ‹M™\Ý[‹ŒL_WJX\ÜÙ\
ÛM
Ë‹‹œÝÙ\‹‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMÛÜšX[™\ˆÜXÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝM0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝL
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMMLKMJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌM›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMO[ÏO˜Ø[Ê	ÐÛÜ›ˆ›ZÙ\ÈÙ\™X[	ËË‹‹œØ[\KMT[™[YKMSX™[YKMSXŽYKMU\ÙNYKMRYYKMTÓÎŒMUÛYKMPÝNŒÌMP\ÎŒKŒKMTÛŽŒLMPÙŒKKMRÎŒKMSYNŒŒKMSY[Œ‹KMTŽŒ‹KMT˜]ÔŽŒŒ‹MT˜]ÐÙŒŒKMP]ŽŒŒKMPYŽŒMKMPŒNŒLMT˜]ÐYŽŒMKMT˜]ÐŒNŒLMP\ØÎŒMPXÙNŒMT™YŒMP\ÜŒMP›YNŒMP’NŒMP’ŒMPØ\ŽŒMPÌÎŒMPÍŒMP™]NŒMQÜ˜\NŒMR\›ÛŽŒMS™[ÎŒMTÎŒMTÜÎŒMTšXŽŒMTØXÎŒMTÝ]ŽŒMTÝXÎŒMTÝ[ŽŒMUØÎŒœMT•HŽˆYKœMPULHŽˆLœMPULˆŽˆLœMPULÈŽˆLœMPUMŽˆLœMPUMHŽˆLœMP•HŽˆYKœMPÕHŽˆYKMSX\YKMP˜\Ú\ÎYKMTÛÛYKMT™\ÚYYNYKMQžNYKMUØ]\ŽËKMP\ÚŒKŒKMQYXÝ‹ŒKMRÛ‹ŒKMPXÚYŒ‹MTØ[‹ŒKMSÝ\“˜N‹›ÝZ[ŽŽ˜]Œ‹Ø]‹˜[œÎŒ[š[X[™˜[ÙKÚÛŒ]Y˜N‹Y˜N‹KÛYYØLÎŒÛYYØMŽŒØ\˜ŽÎÝYØ\ŽŽYYKšXœ™NÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒÍÌÛÙ][NŽ‹‹›ßJKÛMO[ÏO˜ÚXÚÌMJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMRY™˜[Ù_KÜMT[™[™˜[Ù_KÜMSXŽ™˜[Ù_KÜMSX™[™˜[Ù_KÜMU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMTÓÎŒLKÜMUÛ™˜[Ù_KÜMSÝ\ŽY_KÜMSÎYKMT›ÛÙŽYKÛÙ][NŒLŒ_KÜMQœ™YNYKMT›ÛÙŽY_KÜMQ’YKMT›ÛÙŽY_KÜMQ”ÎY_KÜMPÝNŒÌŒ_KÜMP\ÎŒKŒL_KÜMTÛŽŒLŒ_KÜMPÙŒKL_KÜMRÎŒKŒ_KÜMSYNŒŒL_KÜMSY[Œ‹L_KÜMTŽŒ‹L_KÜMT˜]ÔŽŒŒŒ_KÜMT˜]ÐÙŒŒLL_KÜMP]ŽŒŒL_KÜMPYŽŒMKŒ_KÜMPŒNŒLŒ_KÜMT˜]ÐYŽŒMKŒ_KÜMT˜]ÐŒNŒLŒ_KÜMP\ØÎŒŒŒ_KÜMPXÙNŒLŒŒ_KÜMT™YŒLŒ_KÜMP\ÜŒLŒ_KÜMP›YNŒLŒ_KÜMP’NŒŒŒ_KÜMP’ŒLŒ_KÜMPØ\ŽŒŒŒ_KÜMPÌÎLŒ_KÜMPÍŒLŒ_KÜMP™]NŒ_KÜMQÜ˜\NŒŒŒ_KÜMR\›ÛŽÍKŒ_KÜMS™[ÎŒMŒŒ_KÜMTÎŒŒŒ_KÜMTÜÎŒŒŒŒ_KÜMTšXŽŒÌŒ_KÜMTØXÎŒLŒ_KÜMTÝ]ŽŒÍLŒ_KÜMTÝXÎŒLŒ_KÜMTÝ[ŽŒLŒ_KÜMUØÎŒŒŒ_KÜMT•N™˜[Ù_KÜMSX\™˜[Ù_KÜMP˜\Ú\Î™˜[Ù_KÜMT™\ÚYYN™˜[Ù_KÜMTÛÛ™˜[Ù_KÜMUØ]\ŽËL_KÜMP\ÚŒKŒL_KÜMRÛ‹ŒL_KÜMPXÚYŒ‹Œ_KÜMQžN™˜[Ù_KÜMUÙ]Y_KÜMQYXÝŒKŒŸKÜMQYXÝŒKŒ_KÜMSÝ\“˜NKŒŸKÜMTØ[›[KÜMSX[Y_KÜMP[\™ÞNY_KÜMT›ÝYKMT‘NŽKMT›ÛÙŽY_KÜMQÑŽYKMQÑ›ÚÎYKMT›ÛÙŽYKMQÛ][ŽŒŒKÜMQ›ÜY_KÜMQ™NŒŸKÜMQÓTY_KÜMPXÙNŒ_KÜMP’NŒLMP’ŒLKÜMP’NŒLKMP’ŒLMSZ^Y_KÜMTÎŒKMP’Œ_KÜMP’NLKMP’LMSZ^YKMPØ\ŒLMP›[™ŒL_KÜMP’NLKMP’LMSZ^YKMPØ\ŒLMP›[™ŒLKÜMTÎŒKMP’ŒKMSZ^Y_KÜMSXXÙNYKMTØYŽŒLŒ_KÜMSÚ[YKMR[™‹ŒK˜[œÎ‹Œ_KÜMRÎ‹ŒŸKÜMPYŽŽ_KÜMT˜]ÐYŽŽ_KÜMTÝXÎ›[KÜMSÛZ]Y_WJX\ÜÙ\
ÛMJ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMT•HŽˆYKœMPULHŽˆLœMPULˆŽˆLœMPULÈŽˆLœMPUMŽˆLœMPUMHŽˆLœMP•HŽˆYKœMPÕHŽˆY_WK\œ›ÜœÏVÖÞÈœMPUMHŽˆ[KÈœMPULHŽˆL_KÈœMPUMHŽˆL_KÈœMP•HŽˆ˜[Ù_KÈœMPÕHŽˆ˜[Ù_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMJË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÙ]^ÜMQžN™˜[ÙKMUÙ]YKMP\ÚŒKŒKMRÛ‹ŒLKMPXÚYŒKŽ_K›Ü^ÜMQ›ÜYKMQ›ÚÎYKMQ™NŒKMQ›ÛŽMPŒLŽŒŒMV›ŽŒKMUNMUŒNŒŒKMUŒŽŒŒLKMUŒÎŒKŒËMUŽŒŒŸKÙ^ÜMQÑŽYKMQÑ›ÚÎYKMT›ÛÙŽYKMQÛ][ŽŒNKŽN_B™›ÜŠÛÛœÝHÙˆÝÙ]›ÜÙ‹ÜMSX[YKMQXÛ\™YY_KÜMQ”ÎYKMT›ÛÙŽY_KÜMRYÚYKMT‘NMT›ÛÙŽY_KÜMT›ÝYKMT‘NŽMT›ÛÙŽY_KÜMSXXÙNYKMTØYŽŒLKÜMSÚ[YKMR[™‹Œ˜[œÎ‹ŒKÜMQÓTYKMUXÚY_KÜMP’LMP’NLMSZ^YKMPØ\ŒLMP›[™ŒLWJX\ÜÙ\
ZÛMJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝHÙˆÞË‹‹Ù]MPXÚYŒKŽL_KË‹‹Ù]MP\ÚŒKŒL_KË‹‹Ù]MRÛ‹ŒLL_KË‹‹™›ÜMQ›ÚÎ™˜[Ù_KË‹‹™Ù‹MSX[YKMQXÛ\™YY_WJX\ÜÙ\
ÛMJJK”ÓÓ‹œÝš[™ÚYžJJJB™›ÜŠÛÛœÝÚËÝËWWHÙˆØš™XÝ™[šY\ÊÈ‘™HŽˆÈ’\›ÛˆYÈ‹K‹×K‘›ÛŽˆÈ‘›ÛXÈXÚYLYÈ‹M—KŒLˆŽˆÈ•š][Z[ˆŒLˆLYÈ‹ŒŒM—K–›ˆŽˆÈ–š[˜ÈYÈ‹KKŽWK•HŽˆÈ•š][Z[ˆHLYÈ‘H‹M—K•ŒHŽˆÈ•X[Z[™HYÈ‹ŒKŒNWK•ŒˆŽˆÈ”šX›Ù›]š[ˆYÈ‹ŒLKŒŒ—K•ŒÈŽˆÈ“šXXÚ[ˆYÈ‹KŒË‹—K•ˆŽˆÈ”\šYÞ[™HYÈ‹Œ‹Œ×_JJ^ÂˆÛÛœÝ\Ý]OšÛMJË‹‹™›ÜÉÜMIÊÚ×NŸJBˆ\ÜÙ\
]\Ý
JI‰\Ý
JËŒJI‰\Ý
ËKŒJI‰\Ý
[
KÊBŸB™›ÜŠÛÛœÝÚËÝWWHÙˆØš™XÝ™[šY\ÊÈ\ØÈŽˆÈ\ØÛÜ˜ž[\Ý\œÈ\È\ØÛÜ˜ž[ÝX\˜]H‹ŒKXÙHŽˆÈXÙ\Ý[˜[YHÈÝ[[˜ÛY[™È\]Z]˜[[È‹LŒK”™YŽˆÈ[\˜H™YPÈ‹LK\ÜŽˆÈ\Ü\[YHÝ[[˜ÛY[™È\]Z]˜[[È‹LK›YHŽˆÈœš[X[›YHÑˆ‹LK’HŽˆÈ’HÛˆ˜]ÜˆÚ[‹ŒK’ŽˆÈ’Ûˆ˜]ÜˆÚ[‹LKØ\ˆŽˆÈØ\›Ý[›ÚYÈ‹ŒKÌÈŽˆÈØ\˜[Y[RRH‹LKÍŽˆÈØ\˜[Y[Uˆ‹LK™]HŽˆÈ•™YÙ]X›H™]KXØ\›Ý[™\È‹K‘Ü˜\HŽˆÈ‘Ü˜\HÚÚ[ˆ^˜XÝ‹ŒK’\›ÛˆŽˆÈ’\›ÛˆÞY\È‹ÍWK“™[ÈŽˆÈ“™[Ý[YH‹MŒK”ÈŽˆÈ”›Ü[Ø[]H‹ŒK”ÜÈŽˆÈ”ÜÜ]\È\ÈÜÜÜ\È‹ŒŒK”šXˆŽˆÈ”šX›Ù›]š[œÈ‹ÌK”ØXÈŽˆÈ”ØXØÚ\š[œÈ‹LK”Ý]ˆŽˆÈ”Ý]š[ÛÛXÛÜÚY\È\ÈÝ]š[Û\]Z]˜[[È‹ÍLK”ÝXÈŽˆÈ”ÝXÜ˜[ÜÙH‹LK”Ý[ˆŽˆÈ”Ý[œÙ]Y[ÝÈÑˆ‹LK•ØÈŽˆÈ•ØÛÜ\›ÛÈ‹Œ_JJX\ÜÙ\
ZÛMJÖÉÜMIÊÚ×NšKMTÝÙY]Y_JKÊBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMHÛÜ›ˆ›ZÙ\ÈÙ\™X[8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMKMKLKMWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌML[ÏO˜Ø[Ê	ÐÛÝYÙHÚY\ÙIËË‹‹œØ[\KML[™[YKMLX™[YKMLXŽYKML\ÙNYKMLYYKMLÓÎŒMLÛYKMLÝNŒÌML\ÎŒKŒKMLÛŽŒLMLÙŒKKMLÎŒKMLYNŒŒKMLY[Œ‹KMLŽŒŒ‹MLZ[ÔŽŒŒ‹MLZ[Ð\ÎŒŒKMLLNŒKMLŒŒKMLNŒŒKMLŒÍÎŒŒKMLŒÎŒŒËMLŒÎNŒŒKMLŒŒKMLNŒŒKMLŽŒŒKMLÎŒŒKMLŒŒKMLNŒŒKMLŽŒŒKMLÎŒŒKMLŒŒKMLNŒŒKMLLŒŒKML\ÜŒMLØ\ŽŒMLÚŒMLØ[ŽŒMLÌÎŒMLÍŒML[™ŒMLNŒML˜]ŒMLŒMLÛNŒML™YŒMLšXŽŒMLš\ÎŒML›ÜŒMLÝ[ŽŒMLÛŒML™]NŒMLÐNŒœMLÚY\ÙHŽˆYKœMLULHŽˆLœMLULˆŽˆLœMLULÈŽˆLœMLUMŽˆLœMLUMHŽˆLœML•LHŽˆLœML•LˆŽˆLœML•LÈŽˆLœML•MŽˆLœML•MHŽˆLœMLÕLHŽˆLœMLÕLˆŽˆLœMLÕLÈŽˆLœMLÕMŽˆLœMLÕMHŽˆLœMLŽUHŽˆYKœMLŒLHŽˆYKœMLPÌHŽˆKœMLPÌˆŽˆKœMLPÌÈŽˆKœMLPÍŽˆKœMLPÍHŽˆKMLX\YKMLZ[ÎYKML™]YKMLÛÝÎYKML[Ž‹ŒMLžNYKMLØ\˜‘Ž‹ŒKMLØ\˜“N‹ŒKMLÚ[YKMLÜ™X[NYKML™\ÜÎYKML˜\Ú\ÎYKMLXÎŒËMLØ]\ŽŽMLQŽMLØ[‹ŒKML˜N‹MLÛÜ˜ŽŒ›ÝZ[ŽŒLØ\˜ŽÝYØ\ŽŒËYYŒ˜]Ø]Œ‹˜[œÎŒ]Y˜NŒKY˜N‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŽL‹‹‹›ßJKÛML[ÏO˜ÚXÚÌML
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛML
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌML
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMLY™˜[Ù_KÜML[™[™˜[Ù_KÜMLXŽ™˜[Ù_KÜMLX™[™˜[Ù_KÜML\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMLÓÎŒLKÜMLÛ™˜[Ù_KÜMLÝ\ŽY_KÜMLÎYKML›ÛÙŽYKÛÙ][NŒLŒ_KÜMLœ™YNYKML›ÛÙŽY_KÜML’YKML›ÛÙŽY_KÜML”ÎY_KÜMLÝNŒÌŒ_KÜML\ÎŒKŒL_KÜMLÛŽŒLŒ_KÜMLÙŒKL_KÜMLÎŒKŒ_KÜMLYNŒŒL_KÜMLY[Œ‹L_KÜMLŽŒŒŒ_KÜMLZ[ÔŽŒŒŒ_KÜMLZ[Ð\ÎŒŒLL_KÜMLLNŒL_KÜMLŒŒLLŸKÜMLNŒŒLLŸKÜMLŒÍÎŒŒL_KÜMLŒÎŒŒÎNNNNNNNNNNNNNNMŸKÜMLŒÎNŒŒL_KÜMLŒŒL_KÜMLNŒŒL_KÜMLŽŒŒL_KÜMLÎŒŒL_KÜMLŒŒL_KÜMLNŒŒL_KÜMLŽŒŒL_KÜMLÎŒŒL_KÜMLŒŒL_KÜMLNŒŒL_KÜMLLŒŒL_KÜML\ÜŒLŒ_KÜMLØ\ŽŒLŒ_KÜMLÚLŒ_KÜMLØ[ŽŒMKŒ_KÜMLÌÎŒMLŒ_KÜMLÍLŒ_KÜML[™ŒŒŒ_KÜMLNŒŒŒ_KÜML˜]Œ_KÜMLŒ_KÜMLÛNŽŒ_KÜML™YŒLŒ_KÜMLšXŽŒÌŒ_KÜMLš\ÎŒL‹L_KÜML›ÜŒÌŒ_KÜMLÝ[ŽŒLŒ_KÜMLÛŒŒŒ_KÜML™]NŒŒ_KÜMLÐNLŒ_KÜMLZ[ŽY_KÜMLÜ™X[N™˜[Ù_KÜML™\ÜÎ™˜[Ù_KÜMLØ]\ŽŽŒ_KÜMLQŽŒËŽNNNN_KÜMLQŽŒ_KÜMLØ]\Ž›[KÛÚ[Y_KÜML˜YY_KÜMLÚ[™˜[Ù_KÜMLZ[Î™˜[Ù_KÜMLÜ˜\Y_KÜML[žŽY_KÜMLXÎŒËŒ_KØYY‹Œ_KÜML˜NŸKÜML˜\Ú\Î™˜[Ù_KØ[š[X[™˜[Ù_KØÚÛ›[KÝ˜[œÎ›[KÜØ]›[KÜMLŽYKML›ÛÙŽY_KÜMLXÝYKMLXÎ‹ŒLKML›ÛÙŽY_KÜMLÛZ]Y_KÜML˜[ŽY_KÜML™]™˜[Ù_KÜMLÛÝÎ™˜[Ù_KÜML[Ž‹Œ_KÜMLÓTYKMLÚÛNKÜMLÓTYKMLÚÚ[N‹Œ_KÜMLØ\˜“N‹ŒL_KÜMLØ\˜‘Ž‹ŒL_KÜMLžN™˜[Ù_KÜMLÙ]Y_KÜMLÎ‹ŒŸKÜMLÜXÙNY_KÜMLXXÙNYKMLØYŽŒLKÜMLÑY_KÜML[ÎY_KÜMLØ\œŽY_KÜMLØ[ŽÎY_KÜML\Y_KÜMLÝ\ŽY_KÜML[›ŽY_KÜML\ÜŒKMLXÚY_KÜMLÛÜ˜ŽŒŒŒKMLXÚYKML›]ŽY_KÜMLœZ]Y_KÜMLÛÜ˜Ž›[KÜMLX\™˜[Ù_KÜMLÚY\ÙN™˜[Ù_KÜMLÎYKML›ÛÙŽY_KÜMLÔÎYKML›ÛÙŽY_WJX\ÜÙ\
ÛML

K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMLÚY\ÙHŽˆYKœMLULHŽˆLœMLULˆŽˆLœMLULÈŽˆLœMLUMŽˆLœMLUMHŽˆLœML•LHŽˆLœML•LˆŽˆLœML•LÈŽˆLœML•MŽˆLœML•MHŽˆLœMLÕLHŽˆLœMLÕLˆŽˆLœMLÕLÈŽˆLœMLÕMŽˆLœMLÕMHŽˆLœMLŽUHŽˆYKœMLŒLHŽˆYKœMLPÌHŽˆKœMLPÌˆŽˆKœMLPÌÈŽˆKœMLPÍŽˆKœMLPÍHŽˆ_WK\œ›ÜœÏVÖÞÈœMLUMHŽˆ[KÈœMLULHŽˆL_KÈœMLUMHŽˆL_KÈœML•MHŽˆ[KÈœML•LHŽˆL_KÈœML•MHŽˆL_KÈœMLÕMHŽˆ[KÈœMLÕLHŽˆL_KÈœMLÕMHŽˆL_KÈœMLŽUHŽˆ˜[Ù_KÈœMLŒLHŽˆ˜[Ù_KÈœMLPÌHŽˆLKÈœMLPÌHŽˆ[KÈœMLPÌˆŽˆLKÈœMLPÌˆŽˆ[KÈœMLPÌÈŽˆLKÈœMLPÌÈŽˆ[KÈœMLPÍŽˆLKÈœMLPÍŽˆ[KÈœMLPÍHŽˆLKÈœMLPÍHŽˆ[WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛML
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌML
JKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛML
Ë‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝZ[^ÜMLÜ™X[N™˜[ÙKML™\ÜÎ™˜[ÙKMLZ[ŽYKMLQŽ‹K˜]‹KØ]›[˜[œÎ›[ÚÛ›[]Y˜NŒY˜NŒØØ[Œ_B˜ÛÛœÝÙ]^ÜMLÙ]YKMLžN™˜[ÙKMLØ\˜‘Ž‹ŒMLØ\˜“N‹ŒKMLZ[Ñ˜]‹_B˜ÛÛœÝ\Ï^ÜMLXÚYKML›]ŽYKMLÝ\™˜XÙNYKMLÝÙY]YKML\™XNŒ‹ML\_B˜ÛÛœÝÜXÙO^ÜMLÜXÙNYKMLXXÙNYKMLØYŽŒLMLYŽŒŒMLŒNŒLML›]ŽY_B˜ÛÛœÝÛÝ\˜ÙO^ÜMLÔÎYKMLØN‹MLØTŽŒLML›ÛÙŽY_B™›ÜŠÛÛœÝHÙˆÜZ[‹Ë‹‹œZ[‹ML‘ŽYKML›ÛÙŽY_KË‹‹œZ[‹MLQŽŒ˜]ŒØØ[MŸKË‹‹œZ[‹MLQŽŒË˜]ŒËØØ[ŽËØ]Œ‹˜[œÎŒÚÛŒLMLŽYKML›ÛÙŽY_KÙ]ÜXÙKÜMLÓTYKMLÛÚÎYKMLÚÛNMLÓTYKMLÚÚ[NŸKÜMLÜ˜\YKML™[[Ý™NYKML[žŽYKML[ž“ÚÎY_KÜMLXÝYKMLXÎ‹ŒKML›ÛÙŽY_KÜMLYKML›ÛÙŽYKML‘NŒLKÛÝ\˜ÙKË‹‹œÛÝ\˜ÙKMLÒYKMLØNŽLŸKÜMLÎYKML›ÛÙŽY_KÜMLÓÎŒLMLÝ[Y_KË‹‹œ\ËMLÛÜ˜ŽŒŒKË‹‹œ\ËMLœZ]YKMLÛÜ˜ŽŒÌKË‹‹œ\ËML[›ŽYKML\YKMLÝ\ŽY_WJX\ÜÙ\
ZÛML
JK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌML
JKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞË‹‹œZ[‹MLØ]\ŽŽŒ_KË‹‹œZ[‹ML™\ÜÎY_KË‹‹œZ[‹MLÛNŒKMLXÚY_KË‹‹œZ[‹MLQŽ‹L_KË‹‹Ù]MLØ\˜‘Ž‹Œ_KË‹‹Ù]MLØ\˜“N‹ŒL_KË‹‹Ù]MLZ[Ñ˜]ŒKË‹‹œÜXÙKMLØYŽŒLŒ_KË‹‹œÜXÙKMLYŽŒŒŒ_KË‹‹œÜXÙKMLŒNŒLŒ_KË‹‹œÜXÙKMLYŽŽ_KË‹‹œÛÝ\˜ÙKMLØNKŽN_KË‹‹œÛÝ\˜ÙKMLÒYKMLØNŽLKŽN_KÜMLYKML›ÛÙŽYKML‘NŒL_KÜMLÓTYKMLÛÚÎYKMLÚÛNŒ_KË‹‹œ\ËMLœZ]YKMLÛÜ˜ŽŒÌŒ_KË‹‹œ\ËML˜]ML\KŒ_KË‹‹œ\ËML˜]ML\™XNŒ‹Œ_KË‹‹œ\ËML˜]ML\™XN›[WJX\ÜÙ\
ÛML
JK”ÓÓ‹œÝš[™ÚYžJJJB™›ÜŠÛÛœÝÚËÝWWHÙˆØš™XÝ™[šY\ÊÈ\ÜŽˆÈ\Ü\[YHMLH‹LŒNLKÝ[[˜ÛY[™È\]Z]˜[[œ›ÛH[žHÙ\\˜][H]]Üš\ÙYS”ÈMŒ‹ˆÚXÚÈØÚY[HRH˜[YH[™Ø\›š[™ÜÈ›Üˆ[ž[Ù]Û\šXÜËÚ[™[ˆÚ]ÙZ^\™H\ÛÜ™\œÈ[™™YÛ˜[ÜˆXÝ][™È[Ý\œËˆ—KØ\ˆŽˆÈØ\›Ý[›ÚYÈ‹Lˆ—KÚŽˆÈÛÜ\ˆÛÛ\^\ÈÙˆÚÜ›Ü[È[™ÚÜ›Ü[[œÈ‹Lˆ—KØ[ˆŽˆÈØ[^[[ˆMŒYÈ‹MKŒŒK›]›Ý\™YÛ›Kˆ—KÌÈŽˆÈØ\˜[Y[RRHMLÈ‹MLŒŒK›]›Ý\™YÛ›Kˆ—KÍŽˆÈØ\˜[Y[UˆML‹LŒŒK›]›Ý\™YÛ›Kˆ[˜ÛYHÝ[]HÛÛšX][Û‹ˆ—K’[™ŽˆÈ’[™YÛÝ[™HLÌˆ‹ŒŒËÝ\™˜XÙHÛ›Kˆ—K“HŽˆÈ“]\šXÈ\™Ú[˜]H][\Ý\ˆÈ‹Œˆ—K“˜]ŽˆÈ“˜][^XÚ[ˆŒÍH‹ŒÈ[™Ý\™˜XÙHÛ›KˆYËÙWLŒˆ\]Z]˜[[[™X^[][HH[H\ˆ—K”ŽˆÈ”ÜÜ]\È\ÈÜÜÜ\È‹ŒÌËYÙÜ™YØ]H\Èˆ—K”ÛHŽˆÈ”Û\ÛÜ˜˜]\È[ˆÜ™X[Z[™ÈZ^\™H‹ŒÎ\ˆÙÈÙˆÜ™X[Z[™ÈZ^\™HÛ›Kˆ—K”™YŽˆÈ”Û˜ÙX]HˆL‹LŒËÝ\™˜XÙHÛ›Kˆ—K”šXˆŽˆÈ”šX›Ù›]š[œÈ‹Ìˆ—K“š\ÈŽˆÈ“š\Ú[ˆŒÍ‹L‹KŒŒÌË^™\ÜÙY\Èš\Ú[‹ˆ—K”›ÜŽˆÈ”›Ü[ÛšXÈXÚY[™›Ü[Û˜]\ÈŽLŒLÌŽÈ‹Ì”Ý[H\È›Ü[ÛšXÈXÚYˆ™\šYžHØ[˜[YKˆ™Y™\ˆS”ÈŽÈYHÈ[X™\ˆ[™˜[YH\ØÜ™\[˜ÞKˆ—K”Ý[ˆŽˆÈ”Ý[œÙ]Y[ÝÈÑˆLL‹LŒËÝ\™˜XÙHÛ›Kˆ—KÛŽˆÈØ[Ú][HÚÜšYHLH‹ŒÜ™X[HÚY\ÙH^Ù\[ÛˆÙ\È›ÝÛÝ™\ˆÜ™X[YYÛÝYÙHÚY\ÙKˆ—K™]HŽˆÈ•™YÙ]X›H™]KXØ\›Ý[™\ÈMŒJZJH‹ŒÛÝ[Û[ZY\œÈ^ÛYYˆ—K”ÐHŽˆÈ”›Ü[[™HÛXÛÛ[Ú[˜]HH‹L”Ù\\˜]Hœ›ÛHS”ÈKˆ[™ˆ—_JJ^ÂˆÛÛœÝO^Ë‹‹œ\ËÉÜML	ÊÚ×Nš_Bˆ\ÜÙ\
ZÛML
JKÊNØ\ÜÙ\
ÛML
Ë‹‹œKÉÜML	ÊÚ×NšJËŒ_JKÊNØ\ÜÙ\
ÛML
Ë‹‹œKMLXÚ™˜[Ù_JKÊBˆYŠÉÒ[™	Ë	Ó˜]	Ë	Ô™Y	Ë	ÔÝ[‰×Kš[˜ÛY\ÊÊJX\ÜÙ\
ÛML
Ë‹‹œKMLÝ\™˜XÙN™˜[Ù_JKÊBˆYŠÉÐØ[‰Ë	ÐÌÉË	ÐÍ	×Kš[˜ÛY\ÊÊJX\ÜÙ\
ÛML
Ë‹‹œKML›]Ž™˜[Ù_JKÊBŸB™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹”ˆ‹“Z[Ôˆ‹“Z[Ð\È‹“LH‹‘‹‘H‹•ŒÍÈ‹•ŒÎ‹•ŒÎH‹•‹•H‹•ˆ‹•È‹•‹•H‹•ˆ‹•È‹•‹•H‹•L‹\Ü‹Ø\ˆ‹Ú‹Ø[ˆ‹ÌÈ‹Í‹’[™‹“H‹“˜]‹”‹”ÛH‹”™Y‹”šXˆ‹“š\È‹”›Ü‹”Ý[ˆ‹Û‹™]H‹”ÐH—JX\ÜÙ\
ÛML
ÖÉÜML	ÊÚ×N›[JKÊB˜\ÜÙ\
ZÛML
Ë‹‹œÛÝ\˜ÙKMLØNŒMLØØ[ŽLŸJJB˜\ÜÙ\
ZÛML
Ë‹‹œZ[‹MLXÝYKMLXÎŒML›ÛÙŽY_JJB˜\ÜÙ\
ÛML
Ë‹‹œZ[‹MLQŽ‹LK˜]‹LKØØ[ŒL_JJB˜\ÜÙ\
ZÛML
ÜMLÛNŽMLXÚY_JJB˜\ÜÙ\
ÛML
ÜMLÛNŽŒKMLXÚY_JJB˜\ÜÙ\™\]X[
ÚXÚÌML
ßJK™[™\™ÞKLŠB˜\ÜÙ\™\]X[
ÚXÚÌML
ßJKœÙ\š[™ÜË
B˜\ÜÙ\™\]X[
ÚXÚÌML
ßJKœ™KœÛÙ][KJB˜\ÜÙ\™\]X[
ÚXÚÌML
ßJKœ™KšØØ[KŒMJB˜ÛÛœÝ\ÝXÛÙK™š[™
Ožš[˜ÛY\Ê™Ù][[Y[žRY
	ØÙŒML	ÊHŠJB›]˜\šX[LK[\ÏVÎŒKK‹KÝ]Ï[[\Ë›X\


OOŠßJJKÜÝ^Ü]Y\žTÙ[XÝÜŽŠ
OOŠÝ˜[YN˜\šX[JK]Y\žTÙ[XÝÜ[šÏOšÏOOIÚ[œ]	ÏÛ[\Ë›X\
˜[YP\Ó[X™\OŠÝ˜[YP\Ó[X™\ŸJJN›Ý]Ë›X\
Ý]OŠÜ]Y\žTÙ[XÝÜŽŠ
OO›Ý]JJ_B›™]È[˜Ý[ÛŠ	ÙØÝ[Y[	Ë\Ý
JÙÙ][[Y[žRYšÏOšÏOOIØÙŒML	ÏÚÜÝžÜ]Y\žTÙ[XÝÜ[Š
OO–×__JB˜\ÜÙ\™\]X[
Ý]ÖÌWK^ÛÛ[	Ô™]šY]ÉÊNÛ[\ÖÌWOLÚÜÝ›Ûš[œ]

NØ\ÜÙ\™\]X[
Ý]ÖÌWK^ÛÛ[	Ó›ÈZ[š[][IÊB˜\šX[LŽÚÜÝ›Ûš[œ]

NØ\ÜÙ\™\]X[
Ý]ÖÌWK^ÛÛ[	Ô™]šY]ÉÊNÛ[\ÖÌWOMÚÜÝ›Ûš[œ]

NØ\ÜÙ\™\]X[
Ý]ÖÌWK^ÛÛ[	ÕÚ][‰ÊB›[\ÖÌOS˜SŽÚÜÝ›Ûš[œ]

NØ\ÜÙ\™\]X[
Ý]ÖÌWK^ÛÛ[	Ô[™[™ÉÊB˜\ÜÙ\
[š[˜ÛY\Ê	ÐØ]YÛÜžHK‹ŒH
ŠIÊJB˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜË›X\
OžÌJK\œ˜^K™œ›ÛJÛ[™ÝÌßK
ËJOOšJÌJJB˜\ÜÙ\
›ÝÜËœÛXÙJML
K™]™\žJOœ–ÍOOOIÑ[]Y]ÛÛ\]Y	ÊJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMLÛÝYÙHÚY\ÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMLLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝML0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMLLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝLJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMLÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMLMLLKMLJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMLK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌML›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMLO[ÏO˜Ø[Ê	ÐØ\˜]Ø^HÜXÙIËË‹‹œØ[\KMLT[™[YKMLSX™[YKMLSXŽYKMLU\ÙNYKMLRYYKMLTÓÎŒMLUÛYKMLPYŽŒÌMLPŒNŒMKMLPÝNŒÌMLP\ÎKMLTÛŽŒLMLPÙŒKKMLRÎŒKMLSYNŒŒKMLSY[Œ‹KMLPLLMLPLNŒŒMLPLŽŒŒMLPLÎŒŒMLPMÌMLPMNŒÌ‹MLPMŽŒŒMLPMÎŒLMLPNŒŒMLPNNŒŒMLPLLŒMLMLPLŒMLPLNŒMLPLŽŒMLPLÎŒMLPMŒMLPMNŒMLPMŽŒMLPMÎŒMLPNŒMLPNNŒMLPLLŒMLQ^ŒKMLR[›Ü™Î‹Œ‹MLQ[NŒKMLSXYÙ]YKMLQžNYKMLP\ÚŽMLRÛŒKKMLSX\YKMLP]]YKMLPZYYKMLP˜\Ú\ÎYKMLU™X]Y[YKMLT™\ÚYYNYKMLS[Z]‹ŒKMLQ˜[˜XÚÎYKMLT™\Ý[‹ŒKYYŒ[š[X[™˜[ÙKÚÛŒ][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒŒÎœMLUÚÛHŽˆYKœMLTÝÙ\ˆŽˆ˜[ÙKœMLPÕLHŽˆLœMLPÕLˆŽˆLœMLPÕLÈŽˆLœMLPÕMŽˆLœMLPÕMHŽˆLœMLPŽLHŽˆLœMLPŽLˆŽˆLœMLPŽLÈŽˆLœMLPŽMŽˆLœMLPŽMHŽˆLœMLPŽULHŽˆLœMLPŽULˆŽˆLœMLPŽULÈŽˆLœMLPŽUMŽˆLœMLPŽUMHŽˆLœMLPŒLLHŽˆLœMLPŒLLˆŽˆLœMLPŒLLÈŽˆLœMLPŒLMŽˆLœMLPŒLMHŽˆLœMLPŒLUHŽˆYKœMLPŒL•LHŽˆLœMLPŒL•LˆŽˆLœMLPŒL•LÈŽˆLœMLPŒL•MŽˆLœMLPŒL•MHŽˆLœMLPŒLÕLHŽˆLœMLPŒLÕLˆŽˆLœMLPŒLÕLÈŽˆLœMLPŒLÕMŽˆLœMLPŒLÕMHŽˆLœMLTXÚÙYŽˆYKœMLU›ÛŽˆ‹KœMLP›Û™ÝÙ\ˆŽˆ˜[ÙKœMLUØ]\ˆŽˆLËœMLTˆŽˆË‹‹›ßJKÛMLO[ÏO˜ÚXÚÌMLJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMLJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMLJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMLRY™˜[Ù_KÜMLT[™[™˜[Ù_KÜMLSXŽ™˜[Ù_KÜMLSX™[™˜[Ù_KÜMLU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMLTÓÎŒLKÜMLUÛ™˜[Ù_KÜMLSÝ\ŽY_KÜMLSÎYKMLT›ÛÙŽYKÛÙ][NŒLŒ_KÜMLQœ™YNYKMLT›ÛÙŽY_KÜMLQ’YKMLT›ÛÙŽY_KÜMLQ”ÎY_KÜMLPYŽŒÌŒ_KÜMLPŒNŒMKŒ_KÜMLPÝNŒÌŒ_KÜMLP\ÎKŒ_KÜMLTÛŽŒLŒ_KÜMLPÙŒKL_KÜMLRÎŒKŒ_KÜMLSYNŒŒL_KÜMLSY[Œ‹L_KÜMLPLLŒ_KÜMLPLNŒŒŒ_KÜMLPLŽŒŒŒ_KÜMLPLÎŒŒŒ_KÜMLPMÌŒ_KÜMLPMNŒÌ‹Œ_KÜMLPMŽŒŒŒ_KÜMLPMÎŒLŒ_KÜMLPNŒŒŒ_KÜMLPNNŒŒŒ_KÜMLPLLŒMLŒ_KÜMLUÚÛN™˜[Ù_KÜMLTÝÙ\ŽY_KÜMLQ^ŒKŒ_KÜMLR[›Ü™Î‹ŒŒ_KÜMLQ^‹_KÜMLQ[NŒKŒ_KÜMLU›ÛŒ‹NNN_KÜMLU›Û›[KÜMLUØ]\ŽŒLËŒ_KÜMLTŽŽÌ_KÜMLP˜YY_KÜMLP]]™˜[Ù_KÜMLP˜\Ú\Î™˜[Ù_KÜMLPZY™˜[Ù_KÜMLT™\ÚYYN™˜[Ù_KÜMLT™\Ý[‹ŒL_KÜMLS[Z]‹ŒŸKÜMLSÜ™ÎY_KÜMLPYY_KÜMLPYŽŒMKÜMLRÎ‹ŒŸKÜMLSÛZ]Y_KØYYŒ_KØ[š[X[Y_KÛÚ[Y_KÜMLP\ÚŽŒ_KÜMLRÛŒKL_KÜMLP\ÚŒKKÜMLUÙ]Y_KÜMLSXYžNY_KÜMLTÜš[šÛ\ŽY_KÜMLU™X]Y[™˜[Ù_WJX\ÜÙ\
ÛMLJ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMLUÚÛHŽˆYKœMLTÝÙ\ˆŽˆ˜[ÙKœMLPÕLHŽˆLœMLPÕLˆŽˆLœMLPÕLÈŽˆLœMLPÕMŽˆLœMLPÕMHŽˆLœMLPŽLHŽˆLœMLPŽLˆŽˆLœMLPŽLÈŽˆLœMLPŽMŽˆLœMLPŽMHŽˆLœMLPŽULHŽˆLœMLPŽULˆŽˆLœMLPŽULÈŽˆLœMLPŽUMŽˆLœMLPŽUMHŽˆLœMLPŒLLHŽˆLœMLPŒLLˆŽˆLœMLPŒLLÈŽˆLœMLPŒLMŽˆLœMLPŒLMHŽˆLœMLPŒLUHŽˆYKœMLPŒL•LHŽˆLœMLPŒL•LˆŽˆLœMLPŒL•LÈŽˆLœMLPŒL•MŽˆLœMLPŒL•MHŽˆLœMLPŒLÕLHŽˆLœMLPŒLÕLˆŽˆLœMLPŒLÕLÈŽˆLœMLPŒLÕMŽˆLœMLPŒLÕMHŽˆLœMLTXÚÙYŽˆYKœMLU›ÛŽˆ‹KœMLP›Û™ÝÙ\ˆŽˆ˜[ÙKœMLUØ]\ˆŽˆLËœMLTˆŽˆßKÈœMLUÚÛHŽˆ˜[ÙKœMLTÝÙ\ˆŽˆYKœMLPŒMLHŽˆLœMLPŒMLˆŽˆLœMLPŒMLÈŽˆLœMLPŒMMŽˆLœMLPŒMMHŽˆLœMLPŒMULHŽˆLœMLPŒMULˆŽˆLœMLPŒMULÈŽˆLœMLPŒMUMŽˆLœMLPŒMUMHŽˆLœMLPŒM•LHŽˆLœMLPŒM•LˆŽˆLœMLPŒM•LÈŽˆLœMLPŒM•MŽˆLœMLPŒM•MHŽˆLœMLPŒMÕLHŽˆLœMLPŒMÕLˆŽˆLœMLPŒMÕLÈŽˆLœMLPŒMÕMŽˆLœMLPŒMÕMHŽˆLœMLPŒNHŽˆYKœMLPŒNULHŽˆLœMLPŒNULˆŽˆLœMLPŒNULÈŽˆLœMLPŒNUMŽˆLœMLPŒNUMHŽˆLœMLPŒŒLHŽˆLœMLPŒŒLˆŽˆLœMLPŒŒLÈŽˆLœMLPŒŒMŽˆLœMLPŒŒMHŽˆLœMLTXÚÙYŽˆYKœMLU›ÛŽˆKŒÌËœMLP›Û™ÝÙ\ˆŽˆYKœMLUØ]\ˆŽˆL‹œMLTˆŽˆŽWK\œ›ÜœÏVÖÞÈœMLPÕMHŽˆ[KÈœMLPÕLHŽˆL_KÈœMLPÕMHŽˆL_KÈœMLPŽMHŽˆ[KÈœMLPŽLHŽˆL_KÈœMLPŽMHŽˆL_KÈœMLPŽUMHŽˆ[KÈœMLPŽULHŽˆL_KÈœMLPŽUMHŽˆL_KÈœMLPŒLMHŽˆ[KÈœMLPŒLLHŽˆL_KÈœMLPŒLMHŽˆL_KÈœMLPŒLUHŽˆ˜[Ù_KÈœMLPŒL•MHŽˆ[KÈœMLPŒL•LHŽˆL_KÈœMLPŒL•MHŽˆL_KÈœMLPŒLÕMHŽˆ[KÈœMLPŒLÕLHŽˆL_KÈœMLPŒLÕMHŽˆL_WKÞÈœMLPŒMMHŽˆ[KÈœMLPŒMLHŽˆL_KÈœMLPŒMMHŽˆL_KÈœMLPŒMUMHŽˆ[KÈœMLPŒMULHŽˆL_KÈœMLPŒMUMHŽˆL_KÈœMLPŒM•MHŽˆ[KÈœMLPŒM•LHŽˆL_KÈœMLPŒM•MHŽˆL_KÈœMLPŒMÕMHŽˆ[KÈœMLPŒMÕLHŽˆL_KÈœMLPŒMÕMHŽˆL_KÈœMLPŒNHŽˆ˜[Ù_KÈœMLPŒNUMHŽˆ[KÈœMLPŒNULHŽˆL_KÈœMLPŒNUMHŽˆL_KÈœMLPŒŒMHŽˆ[KÈœMLPŒŒLHŽˆL_KÈœMLPŒŒMHŽˆL_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMLJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMLJJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMLJË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÝÙ\^ÈœMLUÚÛHŽˆ˜[ÙKœMLTÝÙ\ˆŽˆYKœMLPŒMLHŽˆLœMLPŒMLˆŽˆLœMLPŒMLÈŽˆLœMLPŒMMŽˆLœMLPŒMMHŽˆLœMLPŒMULHŽˆLœMLPŒMULˆŽˆLœMLPŒMULÈŽˆLœMLPŒMUMŽˆLœMLPŒMUMHŽˆLœMLPŒM•LHŽˆLœMLPŒM•LˆŽˆLœMLPŒM•LÈŽˆLœMLPŒM•MŽˆLœMLPŒM•MHŽˆLœMLPŒMÕLHŽˆLœMLPŒMÕLˆŽˆLœMLPŒMÕLÈŽˆLœMLPŒMÕMŽˆLœMLPŒMÕMHŽˆLœMLPŒNHŽˆYKœMLPŒNULHŽˆLœMLPŒNULˆŽˆLœMLPŒNULÈŽˆLœMLPŒNUMŽˆLœMLPŒNUMHŽˆLœMLPŒŒLHŽˆLœMLPŒŒLˆŽˆLœMLPŒŒLÈŽˆLœMLPŒŒMŽˆLœMLPŒŒMHŽˆLœMLTXÚÙYŽˆYKœMLU›ÛŽˆKŒÌËœMLP›Û™ÝÙ\ˆŽˆYKœMLUØ]\ˆŽˆL‹œMLTˆŽˆŽKÙ]^ÜMLQžN™˜[ÙKMLUÙ]YKMLU›ÛŒ‹ŒMÍKMLP\Ú‹ŽM‹MLRÛŒKŒÌ_KÛZ]^ÜMLSÛZ]YKMLQ^›ÛÙŽYKMLT[™[™˜[ÙKØØ[›[K›XÚÏ^ÜMLP›XÚÎYKMLUØ]\ŽŒL‹MLTŽŽŽMLP\ÚŽKMLRÛŒ‹MLU›ÛŒK_K›XÚÔÝÙ\^Ë‹‹œÝÙ\‹MLP›Û™ÝÙ\Ž™˜[ÙKMLP›XÚÔÝÙ\ŽYKMLU›ÛŒ‹Œ_NÂ™›ÜŠÛÛœÝHÙˆÞÜMLTÓÎŒLMLTÝ[Y_KÜMLSÎYKMLT›ÛÙŽYKÛÙ][NŒLŒKÜMLQ”ÎYKMLT›ÛÙŽY_KÙ]ÛZ]›XÚË›XÚÔÝÙ\‹ÝÙ\‹ÜMLSXYÙ]™˜[ÙKMLSXYžNYKMLTŽŒLKÜMLSÜ™ÎYKMLSÜ™ÓÒÎYKMLSÔN‹Œ‹MLT™\Ý[‹Œ_KÜMLQ^‹KMLR[›Ü™Î‹Œ_KÜMLQ^ŒMLR[›Ü™ÎŒWJX\ÜÙ\
ZÛMLJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMLJJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝØ˜\ÙKWHÙˆÖÜÝÙ\‹ÜMLTXÚÙY™˜[Ù_WKÜÝÙ\‹ÜMLP›Û™ÝÙ\Ž™˜[Ù_WKÜÝÙ\‹ÜMLP›XÚÔÝÙ\ŽY_WKÜÝÙ\‹ÜMLU›ÛŒKŒÌŽNN_WKÜÝÙ\‹ÜMLUØ]\ŽŒL‹Œ_WKØ›XÚÔÝÙ\‹ÜMLU›ÛŒ‹ŒNN_WKØ›XÚËÜMLU›ÛŒKNNN_WKØ›XÚËÜMLP\ÚŽKŒ_WKØ›XÚËÜMLRÛŒ‹Œ_WKØ›XÚËÜMLUØ]\ŽŒL‹Œ_WKÝÙ]ÜMLU›ÛŒ‹ŒMÍN_WKÝÙ]ÜMLP\Ú‹ŽMŒ_WKÛÛZ]ÜMLQœ™YNYKMLT›ÛÙŽY_WKÞßKÜMLSÜ™ÎYKMLSÜ™ÓÒÎYKMLSÔN‹Œ‹MLT™\Ý[‹ŒL_WWJX\ÜÙ\
ÛMLJË‹‹˜˜\ÙK‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMLHØ\˜]Ø^HÜXÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMLKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMLH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMLKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMLWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMLKMLKLKMLWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMLKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMLH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌML[ÏO˜Ø[Ê	ÐÛÝ[Û[ZY\œÈÚY\ÙIËË‹‹œØ[\KML”[™[YKML“X™[YKML“XŽYKML•\ÙNYKML’YYKML”ÓÎŒML•ÛYKMLÝNŒÌML\ÎŒKŒKML”ÛŽŒLMLÙŒKKML’ÎŒKML“YNŒŒKML“Y[Œ‹KML”ŽŒŒ‹ML“Z[ÔŽŒŒ‹ML“Z[Ð\ÎŒŒKML“LNŒKML‘ŒŒKML‘NŒŒKML•ŒÍŽŒŒKML•ŒÍÎŒŒËML•ŒÎŒŒKML•ŒÎNŒŒKML•ŒŒKML•NŒŒKML•ŽŒŒKML•ÎŒŒKML•ŒŒKML•NŒŒKML•ŽŒŒKML•ÎŒŒKML•ŒŒKML•NŒŒKML\ÜŒMLØ\ŽŒMLÚŒML’[™ŒML“NŒML“˜]ŒML”ŒML”™YŒML”šXŽŒML“š\ÎŒML”›ÜŒML”Ý[ŽŒMLÛŒML”ÐNŒML”ÛÜ˜ŽŒœMLÚY\ÙHŽˆYKœMLLHŽˆLœMLLˆŽˆLœMLLÈŽˆLœMLMŽˆLœMLMHŽˆLœMLULHŽˆLœMLULˆŽˆLœMLULÈŽˆLœMLUMŽˆLœMLUMHŽˆLœML•LHŽˆLœML•LˆŽˆLœML•LÈŽˆLœML•MŽˆLœML•MHŽˆLœMLŽHŽˆYKœMLŽUHŽˆYKœML‘PÌHŽˆKœML‘PÌˆŽˆKœML‘PÌÈŽˆKœML‘PÍŽˆKœML‘PÍHŽˆKML“X\YKML“Z[ÎYKML•™]YKMLÛÝÎYKML”[Ž‹ŒML‘žNYKMLØ\˜‘Ž‹ŒKMLØ\˜“N‹ŒKMLÛÛYKML•[œš\[™YYKML‘[žŽYKML˜\Ú\ÎYKML“XÎŒËML•Ø]\ŽM‹ML“QŽŒŒŒML”Ø[‹ŒKML“˜N‹›ÝZ[ŽŒLØ\˜ŽÝYØ\ŽŒËYYŒ˜]ŒŒŒØ]ŒL˜[œÎŒ]Y˜NŒKY˜N‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŒŒÎŒM‹‹‹›ßJKÛML[ÏO˜ÚXÚÌMLŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMLŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMLŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜML’Y™˜[Ù_KÜML”[™[™˜[Ù_KÜML“XŽ™˜[Ù_KÜML“X™[™˜[Ù_KÜML•\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜML”ÓÎŒLKÜML•Û™˜[Ù_KÜML“Ý\ŽY_KÜML“ÎYKML”›ÛÙŽYKÛÙ][NŒLŒ_KÜML‘œ™YNYKML”›ÛÙŽY_KÜML‘’YKML”›ÛÙŽY_KÜML‘”ÎY_KÜMLÝNŒÌŒ_KÜML\ÎŒKŒL_KÜML”ÛŽŒLŒ_KÜMLÙŒKL_KÜML’ÎŒKŒ_KÜML“YNŒŒL_KÜML“Y[Œ‹L_KÜML”ŽŒŒŒ_KÜML“Z[ÔŽŒŒŒ_KÜML“Z[Ð\ÎŒŒLL_KÜML“LNŒL_KÜML‘ŒŒLLŸKÜML‘NŒŒLLŸKÜML•ŒÍŽŒŒL_KÜML•ŒÍÎŒŒÎNNNNNNNNNNNNNNMŸKÜML•ŒÎŒŒL_KÜML•ŒÎNŒŒL_KÜML•ŒŒL_KÜML•NŒŒL_KÜML•ŽŒŒL_KÜML•ÎŒŒL_KÜML•ŒŒL_KÜML•NŒŒL_KÜML•ŽŒŒL_KÜML•ÎŒŒL_KÜML•ŒŒL_KÜML•NŒŒL_KÜML\ÜŒLŒ_KÜMLØ\ŽŒLŒ_KÜMLÚLŒ_KÜML’[™ŒŒŒ_KÜML“NŒŒŒ_KÜML“˜]Œ_KÜML”Œ_KÜML”™YŒLŒ_KÜML”šXŽŒÌŒ_KÜML“š\ÎŒL‹L_KÜML”›ÜŒÌŒ_KÜML”Ý[ŽŒLŒ_KÜMLÛŒŒŒ_KÜML”ÐNLŒ_KÜML”ÛÜ˜ŽŒŒŒ_KÜML•Ø]\ŽM‹Œ_KÜML“QŽŒŒŒŒÎNN_KÜML“QŽŒŒŒ_KÜML•Ø]\Ž›[KÛÚ[Y_KÜMLÛÛ™˜[Ù_KÜML“Z[Î™˜[Ù_KÜML•Ü˜\Y_KÜML‘[žŽ™˜[Ù_KÜML•[œš\[™Y™˜[Ù_KÜML“Ý\’[™Ü™YY[Y_KÜML“XÎŒËŒ_KØYY‹Œ_KÜML“˜NŸKÜML˜\Ú\Î™˜[Ù_KØ[š[X[™˜[Ù_KØÚÛ›[KÝ˜[œÎ›[KÜØ]›[KÜML“XÝYKML“XÎ‹ŒLKML”›ÛÙŽY_KÜML“ÛZ]Y_KÜML˜[ŽY_KÜML•™]™˜[Ù_KÜMLÛÝÎ™˜[Ù_KÜML”[Ž‹Œ_KÜML•ÓTYKML•ÚÛNŒ_KÜML”ÓTYKML”ÚÚ[N‹Œ_KÜMLØ\˜“N‹ŒL_KÜMLØ\˜‘Ž‹ŒL_KÜML‘žN™˜[Ù_KÜML•Ù]Y_KÜML’Î‹ŒŸKÜML™]NY_KÜMLØ[ŽY_KÜMLÌÎY_KÜMLÍY_KÜML”ÛNY_KÜML‘ÑY_KÜML[ÎY_KÜMLØ\œŽY_KÜML”Ø[ŽÎY_KÜML”\Y_KÜMLÝ\ŽY_KÜML[›ŽY_KÜML\ÜŒKML•XÚY_KÜML“X\™˜[Ù_KÜMLÚY\ÙN™˜[Ù_KÜML”ÎYKML”›ÛÙŽY_KÜMLÔÎYKML”›ÛÙŽY_WJX\ÜÙ\
ÛMLŠ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMLÚY\ÙHŽˆYKœMLLHŽˆLœMLLˆŽˆLœMLLÈŽˆLœMLMŽˆLœMLMHŽˆLœMLULHŽˆLœMLULˆŽˆLœMLULÈŽˆLœMLUMŽˆLœMLUMHŽˆLœML•LHŽˆLœML•LˆŽˆLœML•LÈŽˆLœML•MŽˆLœML•MHŽˆLœMLŽHŽˆYKœMLŽUHŽˆYKœML‘PÌHŽˆKœML‘PÌˆŽˆKœML‘PÌÈŽˆKœML‘PÍŽˆKœML‘PÍHŽˆ_WK\œ›ÜœÏVÖÞÈœMLMHŽˆ[KÈœMLLHŽˆL_KÈœMLMHŽˆL_KÈœMLUMHŽˆ[KÈœMLULHŽˆL_KÈœMLUMHŽˆL_KÈœML•MHŽˆ[KÈœML•LHŽˆL_KÈœML•MHŽˆL_KÈœMLŽHŽˆ˜[Ù_KÈœMLŽUHŽˆ˜[Ù_KÈœML‘PÌHŽˆLKÈœML‘PÌHŽˆ[KÈœML‘PÌˆŽˆLKÈœML‘PÌˆŽˆ[KÈœML‘PÌÈŽˆLKÈœML‘PÌÈŽˆ[KÈœML‘PÍŽˆLKÈœML‘PÍŽˆ[KÈœML‘PÍHŽˆLKÈœML‘PÍHŽˆ[WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMLŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMLŠJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMLŠË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÙ]^ÜML•Ù]YKML‘žN™˜[ÙKMLØ\˜‘Ž‹ŒŒMLØ\˜“N‹ŒML“Z[Ñ˜]K\Ï^ÜML•XÚYKML”Ý\™˜XÙNYKML”ÝÙY]YKML\™XNŒ‹ML‘\_NÂ™›ÜŠÛÛœÝHÙˆÝÙ]ÜML•ÓTYKML•ÚÛNML”ÓTYKML”ÚÚ[NŸKÜML•Ü˜\YKML”™[[Ý™NY_KÜML“XÝYKML“XÎ‹ŒKML”›ÛÙŽY_KÜML”YKML”›ÛÙŽYKML”‘NLKÜMLÔÎYKML”›ÛÙŽYKMLØNŒMLMLØTŽŒLKÜML“ÎYKML”›ÛÙŽY_KÜML”ÓÎŒLML”Ý[Y_KË‹‹œ\ËML[›ŽYKML”\YKMLÝ\ŽY_WJX\ÜÙ\
ZÛMLŠJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMLŠJKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞË‹‹Ù]MLØ\˜‘Ž‹ŒŒ_KË‹‹Ù]MLØ\˜“N‹Œ_KË‹‹Ù]ML“Z[Ñ˜]ŒKË‹‹œ\ËML“˜]ML‘\KŒ_KË‹‹œ\ËML“˜]ML\™XNŒ‹Œ_KË‹‹œ\ËML“˜]ML\™XN›[KÜML“QŽŒŒŒML•Ø]\ŽMKŽN_WJX\ÜÙ\
ÛMLŠJK”ÓÓ‹œÝš[™ÚYžJJJB™›ÜŠÛÛœÝÚËÝWWHÙˆØš™XÝ™[šY\ÊÈ\ÜŽˆÈ\Ü\[YHMLH‹LŒNLKˆÝ[[˜ÛY[™È\XØX›H\Ü\[YH\]Z]˜[[ˆ™\šYžHXÚÙYØ[H[™	‘ØÚY[HRHÝÙY][™\ˆØ\›š[™ÜËˆ—KØ\ˆŽˆÈØ\›Ý[›ÚYÈ‹L•™\šYžH[™]šYX[S”Ë^ÛYH™YÙ]X›H™]KXØ\›Ý[™\ÈÙ\\˜][Kˆ—KÚŽˆÈÛÜ\ˆÛÛ\^\ÈÙˆÚÜ›Ü[È[™ÚÜ›Ü[[œÈ‹Lˆ—K’[™ŽˆÈ’[™YÛÝ[™HLÌˆ‹ŒŒËÝ\™˜XÙHÛ›Kˆ—K“HŽˆÈ“]\šXÈ\™Ú[˜]H][\Ý\ˆÈ‹Œˆ—K“˜]ŽˆÈ“˜][^XÚ[ˆŒÍH‹ŒÈ[™Ý\™˜XÙHÛ›KˆYËÙWLŒˆ[™X^[][HH[H\È™\šYžHÛÛ\]Xš[]HÚ]Ú\˜XÝ\š\ÝXÈ[Ý[Ëˆ—K”ŽˆÈ”ÜÜ]\È\ÈÜÜÜ\È‹ŒÌËYÙÜ™YØ]H\Èˆ—K”™YŽˆÈ”Û˜ÙX]HˆL‹LŒËÝ\™˜XÙHÛ›Kˆ—K”šXˆŽˆÈ”šX›Ù›]š[œÈ‹Ìˆ—K“š\ÈŽˆÈ“š\Ú[ˆŒÍ‹L‹KŒŒÌË^™\ÜÙY\Èš\Ú[‹ˆ—K”›ÜŽˆÈ”›Ü[ÛšXÈXÚY[™›Ü[Û˜]\ÈŽLŒLÌŽÈ‹Ì”Ý[H\È›Ü[ÛšXÈXÚYÈ™\šYžHØ[˜[YH[™š[YS”ÈŽÈ\ØÜ™\[˜ÞKˆ—K”Ý[ˆŽˆÈ”Ý[œÙ]Y[ÝÈÑˆLL‹LŒËÝ\™˜XÙHÛ›Kˆ—KÛŽˆÈØ[Ú][HÚÜšYHLH‹Œ“›ÝHÜ™X[HÚY\ÙH^Ù\[Û‹ˆ—K”ÐHŽˆÈ”›Ü[[™HÛXÛÛ[Ú[˜]HH‹Lˆ—K”ÛÜ˜ˆŽˆÈ”ÛÜ˜˜]\È‹Œˆ\ÈÛÜ˜šXÈXÚYÈŒŒÈYÚ\ˆÙZ[[™ÈÙ\È›Ý\HÈZ[ˆ˜[YYÚY\ÙKˆ—_JJ^ÂˆÛÛœÝO^Ë‹‹œ\ËÉÜML‰ÊÚ×Nš_Bˆ\ÜÙ\
ZÛMLŠJKÊNØ\ÜÙ\
ÛMLŠË‹‹œKÉÜML‰ÊÚ×NšJËŒ_JKÊNØ\ÜÙ\
ÛMLŠË‹‹œKML•XÚ™˜[Ù_JKÊBˆYŠÉÒ[™	Ë	Ó˜]	Ë	Ô™Y	Ë	ÔÝ[‰×Kš[˜ÛY\ÊÊJX\ÜÙ\
ÛMLŠË‹‹œKML”Ý\™˜XÙN™˜[Ù_JKÊBŸB™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹”ˆ‹“Z[Ôˆ‹“Z[Ð\È‹“LH‹‘‹‘H‹•ŒÍˆ‹•ŒÍÈ‹•ŒÎ‹•ŒÎH‹•‹•H‹•ˆ‹•È‹•‹•H‹•ˆ‹•È‹•‹•H‹\Ü‹Ø\ˆ‹Ú‹’[™‹“H‹“˜]‹”‹”™Y‹”šXˆ‹“š\È‹”›Ü‹”Ý[ˆ‹Û‹”ÐH‹”ÛÜ˜ˆ—JX\ÜÙ\
ÛMLŠÖÉÜML‰ÊÚ×N›[JKÊBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMLˆÛÝ[Û[ZY\œÈÚY\ÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌML‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMLˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌML‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝL
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠML—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌML‹ML‹LKML—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLML‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMLˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMLÏ[ÏO˜Ø[Ê	ÐÛÝ[žHÜˆ[™X[ˆ\][Ü‰ËË‹‹œØ[\KMLÔ™\ÎŒKMLÐXÚYŒLMLÒYÚ\ŽŒLMLÓY]LMLÑ\ÝŒMLMLÑ\ŽŒL‹MLÐ[ŒÍKMLÐ\ÎŒŒKMLÐÙŒŒKMLÐÝNKMLÔŽŒŒ‹MLÒÎŒKMLÓYNŒŒKMLÔÛŽŒLMLÓY[Œ‹KMLÐYØ\ŽŒLMLÒÓŽKMLÒ\ŒKMLÐLŒŒMLÐLNKMLÐLŽLMLÐLÎLMLÐMŒMLÐMNLMLÐMŽŒKMLÐMÎŒÌMLÐNMLÐNNŒLŒMLÐLLŒŒMLÐLLNLMLÐLLŽŒL[š]ˆ›[‹[œÚ]NŒKMLÐP•ŽMLÑXÎKMLÔÚ^™NŒŒMLÕØ\›ŽŒKKMLÒYYKMLÓXŽYKMLÕ\ÙNYKMLÓX™[YKMLÐ˜\Ú\ÎYKMLÓZXÜ›ÎYKMLÔZ[ŽYKMLÐ›ÝNYKMLÓ›ÐÛÛÝ\ŽYKMLÔÝ[YKMLÕXÚYK‹‹›ßJKÛMLÏ[ÏO˜ÚXÚÌMLÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMLÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMLÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMLÔ™\ÎŒKŒ_KÜMLÐXÚYŒLŒ_KÜMLÒYÚ\ŽŒLŒ_KÜMLÓY]LŒ_KÜMLÑ\ÝŒMLŒ_KÜMLÑ\ŽŒL‹Œ_KÜMLÐ[ŒÍKŒ_KÜMLÐ\ÎŒŒL_KÜMLÐÙŒŒL_KÜMLÐÝNKŒ_KÜMLÔŽŒŒŒ_KÜMLÒÎŒKŒ_KÜMLÓYNŒŒL_KÜMLÔÛŽŒLŒ_KÜMLÓY[Œ‹L_KÜMLÐYØ\ŽŒLŒ_KÜMLÒÓŽKŒ_KÜMLÒ\ŒKŒ_KÜMLÐLŒŒŒ_KÜMLÐLNKŒ_KÜMLÐLŽLŒ_KÜMLÐLÎLŒ_KÜMLÐMŒŒ_KÜMLÐMNLŒ_KÜMLÐMŽŒKŒ_KÜMLÐMÎŒÌŒ_KÜMLÐNŒ_KÜMLÐNNŒLŒŒ_KÜMLÐLLŒŒŒ_KÜMLÐLLNLŒ_KÜMLÐLLŽŒLŒ_KÜMLÔZ[Ž™˜[Ù_KÜMLÐ›[™Y_KÜMLÐP•ŽŒNŽNKMLÑXÎŒN_KÜMLÐP•ŽËŒKMLÑXÎßKÜMLÑXÎŒÎŽNN_KÜMLÑXÎKŒ_KÜMLÔÚ^™NŽLMLÑXÎKL_KÜMLÔÚ^™NŽLKMLÑXÎK_KÜMLÔÚ^™NŒŒ_KÜMLÕØ\›ŽŒK_KÜMLÐ[ÎY_KÜMLÒY™˜[Ù_KÜMLÓX™[™˜[Ù_KÜMLÓXŽ™˜[Ù_KÜMLÕ\ÙN™˜[Ù_KÜMLÓZXÜ›Î™˜[Ù_KÜMLÐ˜\Ú\Î™˜[Ù_KÜMLÓ›ÐÛÛÝ\Ž™˜[Ù_KÜMLÐ˜[ŽY_KÜMLÐØ[ŽY_KÜMLÐØ[ŽYKMLÐ›ÝN™˜[ÙKMLÔÛŽŒML_KÜMLÐLLŒLMLÔÝ[™˜[Ù_KÜMLÐYÙNYKMLÖ[Ý[™ÎŒKMLÐYÙU^ŒŸKÜMLÓX]\™NYKMLÖYX\œÎ‹ŽN_KÜMLÑš[šÎYKMLÐÛÝ[‹ŒŸKÜMLÔÝY_KÜMLÑÒNY_KÜMLÐÛÛ\ÜÚ]NY_KÜMLÐ\NY_KÜMLÓXXÙNY_KÜMLÕXÚ™˜[Ù_KØÛZ[NY_KÛÝ\ŽY_KÜÚÝÑ[™\™ÞNY_WJX\ÜÙ\
ÛMLÊ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝ›[™^ÜMLÔZ[Ž™˜[ÙKMLÐ›[™YKMLÐXÚYLMLÑ\ÝŒLK[™\™ÞO^ÜÚÝÑ[™\™ÞNYKMLÑ[™\™ÞNYK][›ÛŒÌKM‹ØØ[ŽŽLŸNÂ™›ÜŠÛÛœÝHÙˆØ›[™[™\™ÞKÜMLÐP•ŽŒNKMLÑXÎŒN_KÜMLÐP•ŽËMLÑXÎßKÜMLÐP•ŽŒNKËMLÑXÎŒŒKÜMLÐP•ŽŒŒŒËMLÑXÎŒŒKÜMLÐP•ŽŒNKKMLÑXÎŒŒMLÔÚ^™NŽLKÜMLÐP•ŽŒŒKMLÑXÎŒŒ_KÜMLÔÚ^™NŽLMLÑXÎK_KÜMLÔÚ^™NŒŒKMLÕØ\›ŽŒßKÜMLÓX]\™NYKMLÖYX\œÎŒKMLÐYÙNYKMLÖ[Ý[™ÎŒKMLÐYÙU^Œ_KÜMLÑš[šÎYKMLÐÛÝ[‹ŒßKÜMLÐØ[ŽYKMLÐ›ÝN™˜[ÙKMLÔÛŽŒMLKÜMLÐLLŽKŽNKMLÔÝ[™˜[Ù_KÜMLÔÝYKMLÔÝX\šÎY_KÜMLÑÒNYKMLÑÒ[ÚÎY_KÜMLÓXXÙNYKMLÔØYŽŒLKÜMLÐ\NYKMLÔ]LKÜMLÐÛÛ\ÜÚ]NYKMLÐYŽŒŒMLÐŒNŒLWJX\ÜÙ\
ZÛMLÊJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMLÊJKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞË‹‹˜›[™MLÐXÚYLŒ_KË‹‹˜›[™MLÑ\ÝŒLŒ_KË‹‹™[™\™ÞKØØ[ŽŽMKÜMLÐP•ŽŒNKŽNNKMLÑXÎŒŒKÜMLÐP•ŽŒŒŒÌKMLÑXÎŒŒKÜMLÐP•ŽŒNKNNKMLÑXÎŒŒMLÔÚ^™NŽLKÜMLÐP•ŽŒNKKMLÑXÎŒŒMLÔÚ^™NŽL_KÜMLÐP•ŽŒNKKMLÑXÎŒŒMLÔÚ^™NŽLMLÐ›ÝN™˜[Ù_KÜMLÐÛÛ\ÜÚ]NYKMLÐYŽŽKMLÐŒNŒLKÜMLÔ]LŒKMLÐ\NY_KÜMLÔØYŽŒLŒKMLÓXXÙNY_WJX\ÜÙ\
ÛMLÊJK”ÓÓ‹œÝš[™ÚYžJJJB˜\ÜÙ\
XË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
›ÝÜÖÌML—VÌL×JK›X\šÝ\

Kš[˜ÛY\Ê	Ù]KX\‹]˜[YIÊJB‚˜ÛÛœÛÛK›ÙÊ	ÌMLÈÛÝ[žHÜˆ[™X[ˆ\][Üˆ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMLËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMLÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMLËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝLŠBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠML×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMLËMLËLKML×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMLËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMLÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMM[ÏO˜Ø[Ê	ÐÛÝ\ØÛÝ\ÉËË‹‹œØ[\KMM[™[YKMMX™[YKMMXŽYKMM\ÙNYKMMYYKMMÓÎŒMMÛYKMMY[Œ‹KMMŽŒ‹KMMÝNŒÌMM\ÎŒKŒKMMÛŽŒLMMÙŒKKMMÎŒKMMYNŒŒKMMYŽŒMKMMŒNŒLMMÕNKMMÓŽŒLMMÌÎLMMÍŒLMMÝNŒŒMMÌÎŒMMÍŒMMÝNŒMMš[™NYKMMš[™TÎŒŒMMÛØ\œÙNŽMMYY][TÎŒMMØ]\ŽŒLËMM\ÚŒKŒKMM\ÚžNYKMM™[ÝÎŒËMMX›Ý™NŒËMMÚ][ŽŽMMM˜\Ú\ÎYKMMÚX]YKMMžNYKMMX\YKMMš\ÚÎYKMM˜]ÎYKMMÜÙ\ÎYKYYŒ[š[X[™˜[ÙKÚÛŒ‹‹›ßJKÛMM[ÏO˜ÚXÚÌMM
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMM
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMM
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMMY™˜[Ù_KÜMM[™[™˜[Ù_KÜMMXŽ™˜[Ù_KÜMMX™[™˜[Ù_KÜMM\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMMÓÎŒLKÜMMÛ™˜[Ù_KÜMMÝ\ŽY_KÜMMÎYKMM›ÛÙŽYKÛÙ][NŒLŒ_KÜMMœ™YNYKMM›ÛÙŽY_KÜMM’YKMM›ÛÙŽY_KÜMM”ÎY_KÜMMY[Œ‹L_KÜMMŽŒ‹L_KÜMMÝNŒÌŒ_KÜMM\ÎŒKŒL_KÜMMÛŽŒLŒ_KÜMMÙŒKL_KÜMMÎŒKŒ_KÜMMYNŒŒL_KÜMMYŽŒMKŒ_KÜMMŒNŒLŒ_KÜMMÕNKŒ_KÜMMÓŽŒLŒ_KÜMMÌÎLŒ_KÜMMÍŒLŒ_KÜMMÝNŒŒŒ_KÜMMš[™TÎŒNKŽN_KÜMMš[™TÎŒÌŒ_KÜMMÛØ\œÙNÎKŽ_KÜMM\ÚŒKŒL_KÜMMØ]\ŽŒLËŒ_KÜMM™[ÝÎŒËŒKMMÚ][ŽŽLËŽNN_KÜMMÚ][ŽŽLËŽ_KÜMMYY][NY_KÜMMš[™N™˜[Ù_KÜMMYY][TÎ›[KÜMMÚX]™˜[Ù_KÜMMÛ][ŽY_KÜMM˜]Î™˜[Ù_KÜMMX\™˜[Ù_KÜMMš\ÚÎ™˜[Ù_KÜMMÜÙ\Î™˜[Ù_KÜMMÌÎŒ_KÜMMÝNŒ_KÜMMÛZ]Y_KÜMMYYY_KÜMM\ÚžN™˜[Ù_KÜMM\ÚÙ]Y_KÜMMYŽŽ_KÜMMÎ‹ŒŸKÜMMžN™˜[Ù_WJX\ÜÙ\
ÛMM

K”ÓÓ‹œÝš[™ÚYžJ
JB‚™›ÜŠÛÛœÝHÙˆÈÜMMš[™TÎŒÌMMÛØ\œÙNÌKÜMMš[™N™˜[ÙKMMYY][NYKMMš[™TÎŒMMÛØ\œÙNŒKMMYY][TÎÍ_KÜMMš[™N™˜[ÙKMMYY][NYKMMš[™TÎŒMMÛØ\œÙNŒÌMMYY][TÎÌKÜMM\ÚžN™˜[ÙKMM\ÚÙ]YKMM\Ú‹ŽMMßKÜMM™[ÝÎŒMMX›Ý™N‹MMÚ][ŽŽMWJX\ÜÙ\
ZÛMM
JK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMM
JKš\ÜÝY\×JJB˜ÛÛœÝO^ÜMMžN™˜[ÙKMM•NYKMMLNŒLMMLŽŒLMMLÎŒMMMŒLMMMNŒLKMMØ[YKMM\ÎY_NÂ˜\ÜÙ\
ZÛMM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMM
JKš\ÜÝY\ÊJNØ\ÜÙ\
ZÛMM
Ë‹‹œKMM•N™˜[ÙKMM\ÝNYKMM\Î™˜[Ù_JJNÂ™›ÜŠÛÛœÝHÙˆÞÜMMLNŒL_KÜMMMŒL_KÜMMLŽ›[KÜMMØ[™˜[Ù_KÜMM\Î™˜[Ù_KÜMMžNY_WJX\ÜÙ\
ÛMM
Ë‹‹œK‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJB˜\ÜÙ\
ÛMM
ÜMMš[™N™˜[ÙKMMYY][NYKMMš[™TÎŒMMÛØ\œÙNŒŽNNKMMYY][TÎÍKŒ_JJB‚˜ÛÛœÛÛK›ÙÊ	ÌMMÛÝ\ØÛÝ\È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMMLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMM0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMMLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÌJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMMÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMMMMLKMMJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMMK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMM›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMMO[ÏO˜Ø[Ê	ÐÛÝÈZ[ÉËË‹‹œØ[\KMMT[™[YKMMSX™[YKMMSXŽYKMMU\ÙNYKMMRYYKMMTŒMLMMUNÌMMSY[Œ‹KMMTŽŒŒ‹MMPÝNŒÌMMP\ÎŒŒKMMTÛŽŒLMMPÙŒKKMMRÎŒKMMSYNŒŒKMMSLNŒKMMTŒÎNŒŒKMMTŒŒ‹MMTNŒŒ‹MMTŽŒŒKMMTÎŒŒKMMTŒŒ‹MMTNŒŒKMMTŽŒŒKMMTÎŒŒKMMTŒŒKMMTNŒŒKMMTLŒŒKMMTLNŒŒËMMTLŽŒŒ‹MMTLÎŒŒ‹MMTMŒŒKMMTMNŒŒKMMTMŽŒŒKMMTMÎŒŒ‹MMTNŒŒKMMTNNŒŒKMMTŒŒŒKMMTŒNŒŒKMMTŒŽŒŒKMMTŒÎŒŒKMMTŒKMMTNŒŒ‹MMTŽŒŒKMMTÎŒŒKMMTŽŒŒ‹MMTŽNŒŒKMMTÌŒŒKMMTÌNŒŒ‹MMTÌŽŒŒKMMTÌÎŒŒKMMTÍŒŒKMMTÍNŒŒ‹MMTÍŽŒŒMMTÍÎŒŒKMMTÎŒŒ‹MMTÎNŒŒKMMTŽŒŒKMMTŽNŒŒKMMTŽŽŒŒKMMTŽÎŒŒKMMTŽŒŒKMMTŽNŒŒËMMTŽŽŒŒKMMTŽÎŒŒKMMTŽŒŒKMMTŽNŒŒKMMTŽLŒŒKMMTŽLNŒŒKMMTŽLŽŒŒKMMTŽMŒŒKMMTŽMNŒŒËMMTŽMŽŒŒKMMTŽMÎŒŒKMMTŽNŒŒKMMTŽNNŒŒKMMTŒLŒŒKMMTŒLNŒŒKMMTŒLŽŒŒKMMTŒLÎŒŒKMMTŒLŒŒKMMTŒLNŒŒKMMTŒLŽŒŒKMMTŒLÎŒŒKMMTŒLŒŒKMMTŒLNŒŒKMMTŒLLŒŒKMMTŒLLNŒŒMMTŒLLŽŒŒËMMTŒLLÎŒŒKMMTŒLMŒŒKMMTŒLMNŒŒ‹MMTŒLMŽŒŒKMMTŒLMÎŒŒLKMMTŒLNŒŒKMMTŒLNNŒŒMKMMTŒLŒŒŒMKMMTŒLŒNŒŒKMMTŒLŒŽŒŒKMMTŒLŒÎŒŒ‹MMTŒLŒŒKMMTŒLNŒŒMKMMTŒLŽŒŒ‹MMTŒLÎŒŒMKMMTŒLŽŒKKMMTŒLŽNŒŒKMMTŒLÌŒŒKMMTŒLÌNŒŒMMTŒLÌŽŒŒ‹MMTŒLÌÎŒŒKMMTŒLÍŒŒKMMTŒLÍNŒŒKMMTŒLÍŽŒŒKMMTŒLÍÎŒŒKMMTŒLÎŒŒKMMTŒLÎNŒŒKMMTŒMŒŒKMMTŒMNŒŒKMMTŒMŽŒŒKMMTŒMÎŒŒKMMT\˜\]X]ŒŒKMMTŒMMSŽ‹KMMTÓ‘ŽŽŒËMMUÛYKMMT˜][ÎŽLMMU™X]YKMMPÛÛYKMMTØY™NYKMMT›Ý]NŒËMMU[\Ì‹MMU[YNŒMKMMTYKMMPÛÛÛMMSY™NËMMQ^\žNYKMMTØ[YKMMS\ÎYKMMPLLMMPLNŒÌKMMPLŽŒÌKMMPLÎŒÌMMPMŒMMPÌŽKMMPÌNŒMMPÌŽŒMMPÌÎŒMMPÍŒ›ÝZ[ŽŒËŒNK˜]ŒËŒ‹Ø]ŒK‹˜[œÎŒ]Y˜N‹ŽY˜N‹ŽÛYYØLÎŒÛYYØMŽŒØ\˜ŽKÝYØ\ŽKYYŒšXœ™NŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÛÙ][NLËŽMKØØ[ŒKM‹‹‹›ßJKÛMMO[ÏO˜ÚXÚÌMMJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMMJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMMJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMMRY™˜[Ù_KÜMMT[™[™˜[Ù_KÜMMSXŽ™˜[Ù_KÜMMSX™[™˜[Ù_KÜMMU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMMTŒMLŒ_KÜMMUNÌŒ_KÜMMSY[Œ‹L_KÜMMTŽŒŒŒ_KÜMMPÝNŒÌŒ_KÜMMP\ÎŒŒLL_KÜMMTÛŽŒLŒ_KÜMMPÙŒKL_KÜMMRÎŒKŒ_KÜMMSYNŒŒL_KÜMMSLNŒL_KÜMMTŒÎNŒŒLLŸKÜMMTŒŒŒ_KÜMMTNŒŒŒ_KÜMMTŽŒŒL_KÜMMTÎŒŒLL_KÜMMTŒŒŒ_KÜMMTNŒŒLLŸKÜMMTŽŒŒL_KÜMMTÎŒŒLLŸKÜMMTŒŒLL_KÜMMTNŒŒLLŸKÜMMTLŒŒLLŸKÜMMTLNŒŒÌL_KÜMMTLŽŒŒŒ_KÜMMTLÎŒŒŒ_KÜMMTMŒŒLLŸKÜMMTMNŒŒLLŸKÜMMTMŽŒŒL_KÜMMTMÎŒŒŒ_KÜMMTNŒŒLLŸKÜMMTNNŒŒLL_KÜMMTŒŒŒLLŸKÜMMTŒNŒŒLLŸKÜMMTŒŽŒŒL_KÜMMTŒÎŒŒL_KÜMMTŒL_KÜMMTNŒŒŒ_KÜMMTŽŒŒLL_KÜMMTÎŒŒL_KÜMMTŽŒŒŒ_KÜMMTŽNŒŒLL_KÜMMTÌŒŒLLŸKÜMMTÌNŒŒŒ_KÜMMTÌŽŒŒLL_KÜMMTÌÎŒŒLL_KÜMMTÍŒŒL_KÜMMTÍNŒŒŒ_KÜMMTÍŽŒŒLKÜMMTÍÎŒŒL_KÜMMTÎŒŒŒ_KÜMMTÎNŒŒL_KÜMMTŽŒŒL_KÜMMTŽNŒŒL_KÜMMTŽŽŒŒLLŸKÜMMTŽÎŒŒLLŸKÜMMTŽŒŒL_KÜMMTŽNŒŒÌ_KÜMMTŽŽŒŒL_KÜMMTŽÎŒŒLLŸKÜMMTŽŒŒLLŸKÜMMTŽNŒŒLLŸKÜMMTŽLŒŒLLŸKÜMMTŽLNŒŒL_KÜMMTŽLŽŒŒL_KÜMMTŽMŒŒL_KÜMMTŽMNŒŒÎNNNNNNNNNNNNNNMŸKÜMMTŽMŽŒŒL_KÜMMTŽMÎŒŒL_KÜMMTŽNŒŒL_KÜMMTŽNNŒŒL_KÜMMTŒLŒŒL_KÜMMTŒLNŒŒL_KÜMMTŒLŽŒŒL_KÜMMTŒLÎŒŒL_KÜMMTŒLŒŒL_KÜMMTŒLNŒŒL_KÜMMTŒLŽŒŒL_KÜMMTŒLÎŒŒL_KÜMMTŒLŒŒL_KÜMMTŒLNŒŒL_KÜMMTŒLLŒŒLL_KÜMMTŒLLNŒŒ_KÜMMTŒLLŽŒŒÌ_KÜMMTŒLLÎŒŒLL_KÜMMTŒLMŒŒLL_KÜMMTŒLMNŒŒŒ_KÜMMTŒLMŽŒŒL_KÜMMTŒLMÎŒŒLL_KÜMMTŒLNŒŒLL_KÜMMTŒLNNŒŒMLNNNNNNNNNNNNN_KÜMMTŒLŒŒŒMLNNNNNNNNNNNNKÜMMTŒLŒNŒŒL_KÜMMTŒLŒŽŒŒLL_KÜMMTŒLŒÎŒŒŒ_KÜMMTŒLŒŒL_KÜMMTŒLNŒŒMLNNNNNNNNNNNNKÜMMTŒLŽŒŒŒ_KÜMMTŒLÎŒŒMLNNNNNNNNNNNNN_KÜMMTŒLŽŒKL_KÜMMTŒLŽNŒŒL_KÜMMTŒLÌŒŒL_KÜMMTŒLÌNŒŒ_KÜMMTŒLÌŽŒŒŒ_KÜMMTŒLÌÎŒŒL_KÜMMTŒLÍŒŒL_KÜMMTŒLÍNŒŒL_KÜMMTŒLÍŽŒŒL_KÜMMTŒLÍÎŒŒL_KÜMMTŒLÎŒŒL_KÜMMTŒLÎNŒŒLL_KÜMMTŒMŒŒL_KÜMMTŒMNŒŒLLŸKÜMMTŒMŽŒŒLL_KÜMMTŒMÎŒŒLL_KÜMMT\˜\]X]ŒŒL_KÜMMTÓ‘ŽŽŒŽN_KÜMMSŽ‹L_KÜÛÙ][NLËŽML_KÜMMTŒ_KÜMMSÝ\ŽY_KÜMMU[\ÌKŽN_KÜMMU[YNŒMŽN_KÜMMT™˜[Ù_KÜMMPÛÛÛŒ_KÜMMPLL_KÜMMPLÎŒÌ_KÜMMPÌŒLKÜMMTØ[™˜[Ù_KÜMMS\Î™˜[Ù_KÜMMSY™NŽKÜMMQ^\žN™˜[Ù_KÜMMSÛZ]Y_KÜMMT›Ý]NŒ_KÜMMT›Ý]NŒŸKÝ[š]ˆ›[ŸKÜMMPØ[ŽY_KÙ˜]ŒËŒNNKØØ[ŒKML_KØÚÛ›[KÜMMTYKMMT›ÛÙŽYK[œÚ]NŒKŒËMMT‘NŽKÜMMSŽYKMMT›ÛÙŽYK[œÚ]NŒKŒßKÜMMT˜][ÎŽKŽN_KÜMMTŽMN›[KÜMMTŒLM›[KÜMMSÜ™ÎY_WJX\ÜÙ\
ÛMMJ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝÝ\ŒMMO^ÜMMTÙX[YKMMTÝ\ŽYKMMQ]NYKMMTŒMLMMTÜÎY_KZMMO^Ë‹‹œÝ\ŒMMKMMT›Ý]NKMMU[\ŒLÍKMMU[YNŒKMMSY™NŒM_KÙX[YMMO^Ë‹‹œÝ\ŒMMKMMT›Ý]NMMU[\ŒLMKMMU[YNŽLMMSY™NŒÌNÂ˜ÛÛœÝ[MMO^Ý[š]‰Û[	Ë[œÚ]NŒKŒË˜]ŒËŒŽM‹ÛÙ][NMKMŽKØØ[Œ‹NÂ™›ÜŠÛÛœÝHÙˆÝZMMKÙX[YMMK[MMKÜMMT›Ý]NŒKMMT˜]ÎYKMMSÛZ]YKMMQ^Y_KÜMMT›Ý]NŒ‹MMP›Ú[Y_KÜMMU[\ŒËMMU[YNŒNKÜMMU[\ÌKMMQ\NY_KÜMMTÎYKMMT‘NLMMT›ÛÙŽYK[œÚ]NŒKŒßKÜMMPØ[ŽYKMMTÛŽŒMLKÜMMSÎYKMMT›ÛÙŽYK[œÚ]NŒKŒßKÜMMSÜ™ÎYKMMSÜ™ÓÒÎYKMMSÜ™ÓT“‹ŒKMMSÜ™ÓÔN‹ŒKMMSÜ™Ô™\Î‹Œ_WJX\ÜÙ\
ZÛMMJJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMMJJKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞË‹‹ZMMKMMSY™NŒMKË‹‹ZMMKMMTÜÎ™˜[Ù_KË‹‹ZMMKMMU[\ŒLÍŽN_KË‹‹ZMMKMMU[YN‹ŽN_KË‹‹ZMMKMMTÝ\Ž™˜[Ù_KË‹‹ZMMKMMTŒMLŒ_KË‹‹œÙX[YMMKMMU[YNŽN_KË‹‹œÙX[YMMKMMSY™NŒŽ_KË‹‹œÙX[YMMKMMTÙX[™˜[Ù_KË‹‹›[MMKÛÙ][NMKMŽ_KÜMMSÛZ]YKMMQ^Y_KÜMMU[\ŒËMMU[YNŒMÎN_KÜMMSÜ™ÎYKMMSÜ™ÓÒÎYKMMSÜ™ÓT“‹ŒKMMSÜ™ÓÔN‹ŒKMMSÜ™Ô™\Î‹ŒL_WJX\ÜÙ\
ÛMMJJK”ÓÓ‹œÝš[™ÚYžJJJNÂ‚˜ÛÛœÛÛK›ÙÊ	ÌMMHÛÝÈZ[È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMMKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMMH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMMKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝM
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMMWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMMKMMKLKMMWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMMKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMMH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMM[ÏO˜Ø[Ê	ÐÜ™X[IËË‹‹œØ[\KMM”[™[YKMM“X™[YKMM“XŽYKMM•\ÙNYKMM’YYKMMÝNŒÌMM\ÎŒKŒKMM”ÛŽŒLMMÙŒKKMM’ÎŒKMM“YNŒŒKMM“Y[Œ‹KMM”ŽŒŒ‹MMXÎŒŒMKMM”ŒŒŒMM”ÛNŒLMM‘ÎŒMM”ÝXŽŒŒMM•ŒÍÎŒŒKMM•ŒÎŒŒËMM•ŒÎNŒŒKMM•ŒŒKMM•NŒŒKMM•ŽŒŒKMM•ÎŒŒKMM•ŒŒKMM•NŒŒKMM•ŽŒŒKMM•ÎŒŒKMM•ŒŒKMM•NŒŒKMM•LŒŒKMM”ŒŒŒKMM”ŒNŒŒ‹MM”ŒŽŒŒ‹MM”ŒÎŒŒKMM”ŒŒKMM”NŒŒ‹MM”ŽŒŒKMM”ÎŒŒKMM”ŽŒŒKMM”ŽNŒŒKMM”ŒLŒŒKMM”ŒLNŒŒKMM”ŒLŽŒŒËMM”ŒLÎŒŒ‹MM”ŒMŒŒ‹MM”ŒMNŒŒKMM”ŒMŽŒŒKMM”ŒMÎŒŒKMM”ŒNŒŒ‹MM”ŒNNŒŒKMM”ŒŒŒŒKMM”ŒŒNŒŒKMM”ŒŒŽŒŒKMM”ŒŒÎŒŒKMM”ŒŒŒKMM”ŒNŒKMM”ŒŽŒŒ‹MM”ŒÎŒŒKMM”ŒŽŒŒKMM”ŒŽNŒŒ‹MM”ŒÌŒŒKMM”ŒÌNŒŒKMM”ŒÌŽŒŒ‹MM”ŒÌÎŒŒKMM”ŒÍŒŒKMM”ŒÍNŒŒKMM”ŒÍŽŒŒ‹MM”ŒÍÎŒŒMM”ŒÎŒŒKMM”ŒÎNŒŒ‹MM”ŒŒKMM”NŒŒKMM”ŽŒŒKMM”ÎŒŒKMM”ŒŒKMM”NŒŒKMM”ŽŒŒËMM”ÎŒŒKMM”ŒŒKMM”NŒŒKMM”LŒŒKMM”LNŒŒKMM”LŽŒŒKMM”LÎŒŒKMM”MŒŒKMM”ŒMM”ÛNŒMM‘ÎŒMM”ÝXŽŒMM•˜\ŽMM’X]ŒKMM“Z[Ñ˜]ŒLMM‘XÛŒLMM‘Ü˜YNŒKMM“Ž‹KMM‘˜XÝÜŽ‹ŒÎMM”˜][ÎŽLMMÛÛŽŒMM”ÓÎŒMMY“‹KMMY”Î‹MMY•ÎMM\ÓZ[Î‹ŒKMM•\NYKMM“X\YKMMÛÛYKMM”˜]ÎYKMM”ØY™NYKMMÛ\ÜÌNYKMM”™]šY]ÎYKMM•ÛYKMM”Ø[YKMM“\ÎYKMMLÍLMMLNLKMMLŽÍLMMLÎLMMMŒMMÌŽKMMÌNŒMMÌŽŒMMÌÎŒMMÍŒ›ÝZ[ŽŒËŒNKØ\˜Ž˜]ŒLÝYØ\ŽYYŒØ]‹˜[œÎ‹ŒKÚÛŒÌ]Y˜NŒ‹Y˜N‹ŒËšXœ™NŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÛYYØLÎŒÛYYØMŽŒØØ[ŒLNÍ‹‹‹›ßJKÛMM[ÏO˜ÚXÚÌMMŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMMŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMMŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMM’Y™˜[Ù_KÜMM”[™[™˜[Ù_KÜMM“XŽ™˜[Ù_KÜMM“X™[™˜[Ù_KÜMM•\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMMÝNŒÌŒ_KÜMM\ÎŒKŒL_KÜMM”ÛŽŒLŒ_KÜMMÙŒKL_KÜMM’ÎŒKŒ_KÜMM“YNŒŒL_KÜMM“Y[Œ‹L_KÜMM”ŽŒŒŒ_KÜMMXÎŒŒMLNNNNNNNNNNNNKÜMM”ŒŒŒŒ_KÜMM”ÛNŒLŒ_KÜMM‘ÎŒŒ_KÜMM”ÝXŽŒŒŒ_KÜMM•ŒÍÎŒŒL_KÜMM•ŒÎŒŒÎNNNNNNNNNNNNNNMŸKÜMM•ŒÎNŒŒL_KÜMM•ŒŒL_KÜMM•NŒŒL_KÜMM•ŽŒŒL_KÜMM•ÎŒŒL_KÜMM•ŒŒL_KÜMM•NŒŒL_KÜMM•ŽŒŒL_KÜMM•ÎŒŒL_KÜMM•ŒŒL_KÜMM•NŒŒL_KÜMM•LŒŒL_KÜMM”ŒŒŒLLŸKÜMM”ŒNŒŒŒ_KÜMM”ŒŽŒŒŒ_KÜMM”ŒÎŒŒL_KÜMM”ŒŒLL_KÜMM”NŒŒŒ_KÜMM”ŽŒŒLLŸKÜMM”ÎŒŒL_KÜMM”ŽŒŒLLŸKÜMM”ŽNŒŒLL_KÜMM”ŒLŒŒLLŸKÜMM”ŒLNŒŒLLŸKÜMM”ŒLŽŒŒÌL_KÜMM”ŒLÎŒŒŒ_KÜMM”ŒMŒŒŒ_KÜMM”ŒMNŒŒLLŸKÜMM”ŒMŽŒŒLLŸKÜMM”ŒMÎŒŒL_KÜMM”ŒNŒŒŒ_KÜMM”ŒNNŒŒLLŸKÜMM”ŒŒŒŒLL_KÜMM”ŒŒNŒŒLLŸKÜMM”ŒŒŽŒŒLLŸKÜMM”ŒŒÎŒŒL_KÜMM”ŒŒŒL_KÜMM”ŒNŒL_KÜMM”ŒŽŒŒŒ_KÜMM”ŒÎŒŒLL_KÜMM”ŒŽŒŒL_KÜMM”ŒŽNŒŒŒ_KÜMM”ŒÌŒŒLL_KÜMM”ŒÌNŒŒLLŸKÜMM”ŒÌŽŒŒŒ_KÜMM”ŒÌÎŒŒLL_KÜMM”ŒÍŒŒLL_KÜMM”ŒÍNŒŒL_KÜMM”ŒÍŽŒŒŒ_KÜMM”ŒÍÎŒŒLKÜMM”ŒÎŒŒL_KÜMM”ŒÎNŒŒŒ_KÜMM”ŒŒL_KÜMM”NŒŒL_KÜMM”ŽŒŒL_KÜMM”ÎŒŒLLŸKÜMM”ŒŒLLŸKÜMM”NŒŒL_KÜMM”ŽŒŒÌ_KÜMM”ÎŒŒL_KÜMM”ŒŒLLŸKÜMM”NŒŒLLŸKÜMM”LŒŒLLŸKÜMM”LNŒŒLLŸKÜMM”LŽŒŒL_KÜMM”LÎŒŒL_KÜMM”MŒŒL_KÜMM“Z[Ñ˜]ŽKŽN_KÜMM‘XÛŽKŽN_KÜMM‘Ü˜YNŒŸKÜMM“Ž‹L_KÜMM‘˜XÝÜŽ‹Œ_KÜMM”˜][ÎŽKŽ_KÜMM•\N™˜[Ù_KÜMM“X\™˜[Ù_KÜMM”˜]Î™˜[Ù_KÜMM”ØY™N™˜[Ù_KÜMM”™]šY]Î™˜[Ù_KÜMM’X]ŒŸKÜMMÛ\ÜÌŽY_KÜMMÝ[\™NY_KÜMM‘ÓTY_KÜMM‘^ÛYNY_KÜMM‘Ø\ÎY_KÜMMLÍL_KÜMMLÎL_KÜMMÌŒLKÜMMÌN›[KÜMM”Ø[™˜[Ù_KÜMM“\Î™˜[Ù_KÜMMY“‹L_KÜMMY•ÎŒ_KÜMM\ÓZ[Î‹ŒL_KÜMM“ÛZ]Y_KÜMM“ŽYKMM”›ÛÙŽY_KÜMM“ÝÎYKMM“\NYK[œÚ]NŒKMM”›ÛÙŽY_KÜMM”ÓÎŒLKÜMM”ŒN›[KÜMM•ŒÎ›[WJX\ÜÙ\
ÛMMŠ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚˜ÛÛœÝÝ\š[LMM^ÜMMÛ\ÜÌN™˜[ÙKMMÛ\ÜÌŽYKMM’X]ŒËMM”Ý\ŽYKMM”ŒŒŒMM”ÛNŒLMM‘ÎŒMM”ÝXŽŒŒMMÛÛŽŒÍKMM”ÝX“ÒÎY_NÂ™›ÜŠÛÛœÝHÙˆÜÝ\š[LMM‹Ë‹‹œÝ\š[LMM‹MM’X]ŒŸKË‹‹œÝ\š[LMM‹MM”ÝXŽŒMMÛÛŽŒKË‹‹œÝ\š[LMM‹MM•˜\Ž‹MM‘Ø\ÎYKMM‘Ø\ÓÒÎY_KÜMM“Z[Ñ˜]ŒÎKŽNKMM‘XÛŒÎKŽNK˜]ŒÎKŽNKØØ[ŒÎËMM‘Ü˜YNŒ_KÜMM“Z[Ñ˜]MM‘XÛ˜]ØØ[ŒÎÍ‹MM‘Ü˜YNŒŸKÜMM“Z[Ñ˜]ŒMM‘XÛŒ˜]ŒØØ[MŽÍ‹MM‘Ü˜YNŒßKÜMM“ÎYKMM”›ÛÙŽYKÛÙ][NŒLŒKÜMM“ÝÎYKMM”›ÛÙŽY_KÜMM•ŽYKMM”›ÛÙŽY_KÜMM”ÎYKMM”›ÛÙŽYKMM”‘NŒÌKÜMM”ÓÎŒLMM”Ý[Y_WJX\ÜÙ\
ZÛMMŠJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMMŠJKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞÜMM”Ý\Ž™˜[Ù_KÜMM”ŒŒŒŒ_KÜMM”ÝXŽŒŒŒ_KÜMMÛÛŽŒÍŽN_KÜMM”ÝX“ÒÎ™˜[Ù_KÜMM‘^ÛYNY_KÜMM‘Ø\ÎYKMM‘Ø\ÓÒÎY_KÜMMÛ\ÜÌNY_KÜMM’X]Œ_WJX\ÜÙ\
ÛMMŠË‹‹œÝ\š[LMM‹‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJNÂ˜\ÜÙ\
ÛMMŠÜMM“Z[Ñ˜]MM‘XÛ˜]ØØ[ŒÎÍ‹MM‘Ü˜YNŒ_JJNÂ˜\ÜÙ\
ÛMMŠÜMM•ŽYKMM”›ÛÙŽYK˜[œÎ‹ŒŸJJNÂ‚˜ÛÛœÛÛK›ÙÊ	ÌMMˆÜ™X[H8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMM‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMMˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMM‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝLJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMM—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMM‹MM‹LKMM—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMM‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMMˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMMÏ[ÏO˜Ø[Ê	ÐÜ™X[HÚY\ÙIËË‹‹œØ[\KMMÔ[™[YKMMÓX™[YKMMÓXŽYKMMÕ\ÙNYKMMÒYYKMMÔÓÎŒMMÕÛYKMMÐÝNŒÌMMÐ\ÎŒKŒKMMÔÛŽŒLMMÐÙŒKKMMÒÎŒKMMÓYNŒŒKMMÓY[Œ‹KMMÔŽŒŒ‹MMÓZ[ÔŽŒŒ‹MMÓZ[Ð\ÎŒŒKMMÓLNŒKMMÑŒŒKMMÑNŒŒKMMÕŒÍŽŒŒKMMÕŒÍÎŒŒËMMÕŒÎŒŒKMMÕŒÎNŒŒKMMÕŒŒKMMÕNŒŒKMMÕŽŒŒKMMÕÎŒŒKMMÕŒŒKMMÕNŒŒKMMÕŽŒŒKMMÕÎŒŒKMMÕŒŒKMMÕNŒŒKMMÐ\ÜŒMMÐØ\ŽŒMMÐÚŒMMÒ[™ŒMMÓNŒMMÓ˜]ŒMMÔŒMMÔ™YŒMMÔšXŽŒMMÓš\ÎŒMMÔ›ÜŒMMÔÝ[ŽŒMMÐ™]NŒMMÐØ\œŽŒMMÐ[ÎŒMMÐØ[ŽŒMMÐÌÎŒMMÐÍŒMMÔÐNŒMMÔÛÜ˜ŽŒMMÔŒŒŒKMMÔŒNŒŒ‹MMÔŒŽŒŒ‹MMÔŒÎŒŒKMMÔŒŒKMMÔNŒŒ‹MMÔŽŒŒKMMÔÎŒŒKMMÔŽŒŒKMMÔŽNŒŒKMMÔŒLŒŒKMMÔŒLNŒŒKMMÔŒLŽŒŒËMMÔŒLÎŒŒ‹MMÔŒMŒŒ‹MMÔŒMNŒŒKMMÔŒMŽŒŒKMMÔŒMÎŒŒKMMÔŒNŒŒ‹MMÔŒNNŒŒKMMÔŒŒŒŒKMMÔŒŒNŒŒKMMÔŒŒŽŒŒKMMÔŒŒÎŒŒKMMÔŒŒŒKMMÔŒNŒKMMÔŒŽŒŒ‹MMÔŒÎŒŒKMMÔŒŽŒŒKMMÔŒŽNŒŒ‹MMÔŒÌŒŒKMMÔŒÌNŒŒKMMÔŒÌŽŒŒ‹MMÔŒÌÎŒŒKMMÔŒÍŒŒKMMÔŒÍNŒŒKMMÔŒÍŽŒŒ‹MMÔŒÍÎŒŒMMÔŒÎŒŒKMMÔŒÎNŒŒ‹MMÔŒŒKMMÔNŒŒKMMÔŽŒŒKMMÔÎŒŒKMMÔŒŒKMMÔNŒŒKMMÔŽŒŒËMMÔÎŒŒKMMÔŒŒKMMÔNŒŒKMMÔLŒŒKMMÔLNŒŒKMMÔLŽŒŒKMMÔLÎŒŒKMMÔMŒŒKœMMÐÚY\ÙHŽˆYKœMMÐLHŽˆLœMMÐLˆŽˆLœMMÐLÈŽˆLœMMÐMŽˆLœMMÐMHŽˆLœMMÐULHŽˆLœMMÐULˆŽˆLœMMÐULÈŽˆLœMMÐUMŽˆLœMMÐUMHŽˆLœMMÐ•LHŽˆLœMMÐ•LˆŽˆLœMMÐ•LÈŽˆLœMMÐ•MŽˆLœMMÐ•MHŽˆLœMMÐŽHŽˆYKœMMÐŽUHŽˆYKœMMÑPÌHŽˆKœMMÑPÌˆŽˆKœMMÑPÌÈŽˆKœMMÑPÍŽˆKœMMÑPÍHŽˆKMMÓX\YKMMÔ\Ý]\ŽYKMMÔ˜]ÎYKMMÓŽŒKMÌÎNLNLLŒŒMËMMÔ˜][ÎŽLMMÓZ[ÎYKMMÕ™]YKMMÐÛÝÎYKMMÔ[Ž‹ŒMMÑžNYKMMÐØ\˜‘Ž‹ŒKMMÐØ\˜“N‹ŒKMMÐÛÛYKMMÕ[œš\[™YYKMMÑ[žŽYKMMÐ˜\Ú\ÎYKMMÓXÎŒËMMÕØ]\ŽMKMMÓQŽŒÌKKMMÔØ[‹ŒKMMÓ˜N‹›ÝZ[ŽŒLØ\˜ŽŒËÝYØ\ŽŒËYYŒ˜]ŒÌKKØ]ŒN˜[œÎŒ]Y˜NŒKY˜N‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŒÌÍKK‹‹›ßJKÛMMÏ[ÏO˜ÚXÚÌMMÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMMÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMMÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMMÒY™˜[Ù_KÜMMÔ[™[™˜[Ù_KÜMMÓXŽ™˜[Ù_KÜMMÓX™[™˜[Ù_KÜMMÕ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMMÔÓÎŒLKÜMMÕÛ™˜[Ù_KÜMMÓÝ\ŽY_KÜMMÓÎYKMMÔ›ÛÙŽYKÛÙ][NŒLŒ_KÜMMÑœ™YNYKMMÔ›ÛÙŽY_KÜMMÑ’YKMMÔ›ÛÙŽY_KÜMMÑ”ÎY_KÜMMÐÝNŒÌŒ_KÜMMÐ\ÎŒKŒL_KÜMMÔÛŽŒLŒ_KÜMMÐÙŒKL_KÜMMÒÎŒKŒ_KÜMMÓYNŒŒL_KÜMMÓY[Œ‹L_KÜMMÔŽŒŒŒ_KÜMMÓZ[ÔŽŒŒŒ_KÜMMÓZ[Ð\ÎŒŒLL_KÜMMÓLNŒL_KÜMMÑŒŒLLŸKÜMMÑNŒŒLLŸKÜMMÕŒÍŽŒŒL_KÜMMÕŒÍÎŒŒÎNNNNNNNNNNNNNNMŸKÜMMÕŒÎŒŒL_KÜMMÕŒÎNŒŒL_KÜMMÕŒŒL_KÜMMÕNŒŒL_KÜMMÕŽŒŒL_KÜMMÕÎŒŒL_KÜMMÕŒŒL_KÜMMÕNŒŒL_KÜMMÕŽŒŒL_KÜMMÕÎŒŒL_KÜMMÕŒŒL_KÜMMÕNŒŒL_KÜMMÐ\ÜŒLŒ_KÜMMÐØ\ŽŒLŒ_KÜMMÐÚLŒ_KÜMMÒ[™ŒŒŒ_KÜMMÓNŒŒŒ_KÜMMÓ˜]Œ_KÜMMÔŒ_KÜMMÔ™YŒLŒ_KÜMMÔšXŽŒÌŒ_KÜMMÓš\ÎŒL‹L_KÜMMÔ›ÜŒÌŒ_KÜMMÔÝ[ŽŒLŒ_KÜMMÐ™]NŒŒ_KÜMMÐØ\œŽLŒ_KÜMMÐ[ÎLŒ_KÜMMÐØ[ŽŒMKŒ_KÜMMÐÌÎŒMLŒ_KÜMMÐÍLŒ_KÜMMÔÐNLŒ_KÜMMÔÛÜ˜ŽŒŒŒ_KÜMMÔŒŒŒLLŸKÜMMÔŒNŒŒŒ_KÜMMÔŒŽŒŒŒ_KÜMMÔŒÎŒŒL_KÜMMÔŒŒLL_KÜMMÔNŒŒŒ_KÜMMÔŽŒŒLLŸKÜMMÔÎŒŒL_KÜMMÔŽŒŒLLŸKÜMMÔŽNŒŒLL_KÜMMÔŒLŒŒLLŸKÜMMÔŒLNŒŒLLŸKÜMMÔŒLŽŒŒÌL_KÜMMÔŒLÎŒŒŒ_KÜMMÔŒMŒŒŒ_KÜMMÔŒMNŒŒLLŸKÜMMÔŒMŽŒŒLLŸKÜMMÔŒMÎŒŒL_KÜMMÔŒNŒŒŒ_KÜMMÔŒNNŒŒLLŸKÜMMÔŒŒŒŒLL_KÜMMÔŒŒNŒŒLLŸKÜMMÔŒŒŽŒŒLLŸKÜMMÔŒŒÎŒŒL_KÜMMÔŒŒŒL_KÜMMÔŒNŒL_KÜMMÔŒŽŒŒŒ_KÜMMÔŒÎŒŒLL_KÜMMÔŒŽŒŒL_KÜMMÔŒŽNŒŒŒ_KÜMMÔŒÌŒŒLL_KÜMMÔŒÌNŒŒLLŸKÜMMÔŒÌŽŒŒŒ_KÜMMÔŒÌÎŒŒLL_KÜMMÔŒÍŒŒLL_KÜMMÔŒÍNŒŒL_KÜMMÔŒÍŽŒŒŒ_KÜMMÔŒÍÎŒŒLKÜMMÔŒÎŒŒL_KÜMMÔŒÎNŒŒŒ_KÜMMÔŒŒL_KÜMMÔNŒŒL_KÜMMÔŽŒŒL_KÜMMÔÎŒŒLLŸKÜMMÔŒŒLLŸKÜMMÔNŒŒL_KÜMMÔŽŒŒÌ_KÜMMÔÎŒŒL_KÜMMÔŒŒLLŸKÜMMÔNŒŒLLŸKÜMMÔLŒŒLLŸKÜMMÔLNŒŒLLŸKÜMMÔLŽŒŒL_KÜMMÔLÎŒŒL_KÜMMÔMŒŒL_KÜMMÕØ]\ŽMKŒ_KÜMMÓQŽŒÌKNNN_KÜMMÓQŽŒÌKL_KÜMMÕØ]\Ž›[KÛÚ[Y_KÜMMÐÛÛ™˜[Ù_KÜMMÓZ[Î™˜[Ù_KÜMMÕÜ˜\Y_KÜMMÑ[žŽ™˜[Ù_KÜMMÕ[œš\[™Y™˜[Ù_KÜMMÓÝ\’[™Ü™YY[Y_KÜMMÓXÎŒËŒ_KØYY‹Œ_KÜMMÓ˜NŸKÜMMÐ˜\Ú\Î™˜[Ù_KØ[š[X[™˜[Ù_KØÚÛ›[KÝ˜[œÎ›[KÜØ]›[KÜMMÓXÝYKMMÓXÎ‹ŒLKMMÔ›ÛÙŽY_KÜMMÓÛZ]Y_KÜMMÐ˜[ŽY_KÜMMÕ™]™˜[Ù_KÜMMÐÛÝÎ™˜[Ù_KÜMMÔ[Ž‹Œ_KÜMMÕÓTYKMMÕÚÛNŒ_KÜMMÔÓTYKMMÔÚÚ[N‹Œ_KÜMMÐØ\˜“N‹ŒL_KÜMMÐØ\˜‘Ž‹ŒL_KÜMMÑžN™˜[Ù_KÜMMÕÙ]Y_KÜMMÒÎ‹ŒŸKÜMMÐÛY_KÜMMÐØ[ŽŒMKMMÕXÚY_KÜMMÐÌÎŒMLMMÕXÚY_KÜMMÐÍLMMÕXÚY_KÜMMÔÛNY_KÜMMÑÑY_KÜMMÔØ[ŽÎY_KÜMMÔ\Y_KÜMMÐÝ\ŽY_KÜMMÐ[›ŽY_KÜMMÐ\ÜŒKMMÕXÚY_KÜMMÓX\™˜[Ù_KÜMMÔ\Ý]\Ž™˜[Ù_KÜMMÔ˜]Î™˜[Ù_KÜMMÑ›]ŽY_KÜMMÑÓTY_KÜMMÓŽ›[KÜMMÔ˜][ÎŽKŽN_KÜMMÓXXÙNY_KÜMMÐÛÛX›ÎY_KÜMMÐÚY\ÙN™˜[Ù_KÜMMÔÎYKMMÔ›ÛÙŽY_KÜMMÐÔÎYKMMÔ›ÛÙŽY_WJX\ÜÙ\
ÛMMÊ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMMÐÚY\ÙHŽˆYKœMMÐLHŽˆLœMMÐLˆŽˆLœMMÐLÈŽˆLœMMÐMŽˆLœMMÐMHŽˆLœMMÐULHŽˆLœMMÐULˆŽˆLœMMÐULÈŽˆLœMMÐUMŽˆLœMMÐUMHŽˆLœMMÐ•LHŽˆLœMMÐ•LˆŽˆLœMMÐ•LÈŽˆLœMMÐ•MŽˆLœMMÐ•MHŽˆLœMMÐŽHŽˆYKœMMÐŽUHŽˆYKœMMÑPÌHŽˆKœMMÑPÌˆŽˆKœMMÑPÌÈŽˆKœMMÑPÍŽˆKœMMÑPÍHŽˆ_WK\œ›ÜœÏVÖÞÈœMMÐMHŽˆ[KÈœMMÐLHŽˆL_KÈœMMÐMHŽˆL_KÈœMMÐUMHŽˆ[KÈœMMÐULHŽˆL_KÈœMMÐUMHŽˆL_KÈœMMÐ•MHŽˆ[KÈœMMÐ•LHŽˆL_KÈœMMÐ•MHŽˆL_KÈœMMÐŽHŽˆ˜[Ù_KÈœMMÐŽUHŽˆ˜[Ù_KÈœMMÑPÌHŽˆLKÈœMMÑPÌHŽˆ[KÈœMMÑPÌˆŽˆLKÈœMMÑPÌˆŽˆ[KÈœMMÑPÌÈŽˆLKÈœMMÑPÌÈŽˆ[KÈœMMÑPÍŽˆLKÈœMMÑPÍŽˆ[KÈœMMÑPÍHŽˆLKÈœMMÑPÍHŽˆ[WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMMÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMMÊJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMMÊË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÙ]^ÜMMÕÙ]YKMMÑžN™˜[ÙKMMÐØ\˜‘Ž‹ŒÌMKMMÐØ\˜“N‹ŒMMÓZ[Ñ˜]K\Ï^ÜMMÕXÚYKMMÔÝ\™˜XÙNYKMMÔÝÙY]YKMMÐ\™XNŒ‹MMÑ\_NÂ™›ÜŠÛÛœÝHÙˆÝÙ]ÜMMÕÓTYKMMÕÚÛNMMÔÓTYKMMÔÚÚ[NŸKÜMMÕÜ˜\YKMMÔ™[[Ý™NY_KÜMMÓXÝYKMMÓXÎ‹ŒKMMÔ›ÛÙŽY_KÜMMÔYKMMÔ›ÛÙŽYKMMÔ‘NLKÜMMÐÔÎYKMMÔ›ÛÙŽYKMMÐØNŒMLMMÐØTŽŒLKÜMMÓÎYKMMÔ›ÛÙŽY_KÜMMÔÓÎŒLMMÔÝ[Y_KË‹‹œ\ËMMÐ[›ŽYKMMÔ\YKMMÐÝ\ŽY_WJX\ÜÙ\
ZÛMMÊJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMMÊJKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞË‹‹Ù]MMÐØ\˜‘Ž‹ŒÌML_KË‹‹Ù]MMÐØ\˜“N‹Œ_KË‹‹Ù]MMÓZ[Ñ˜]ŒKË‹‹œ\ËMMÓ˜]MMÑ\KŒ_KË‹‹œ\ËMMÓ˜]MMÐ\™XNŒ‹Œ_KË‹‹œ\ËMMÓ˜]MMÐ\™XN›[KÜMMÓQŽŒÌKKMMÕØ]\ŽMŽN_WJX\ÜÙ\
ÛMMÊJK”ÓÓ‹œÝš[™ÚYžJJJB™›ÜŠÛÛœÝÚËÝWWHÙˆØš™XÝ™[šY\ÊÈ\ÜŽˆÈ\Ü\[YHMLH‹LŒNLKˆÝ[[˜ÛY[™È\XØX›H\Ü\[YH\]Z]˜[[ˆ™\šYžHXÚÙYØ[H[™	‘ØÚY[HRHÝÙY][™\ˆØ\›š[™ÜËˆ—KØ\ˆŽˆÈØ\›Ý[›ÚYÈ‹L•™\šYžH[™]šYX[S”Ë^ÛYH™YÙ]X›H™]KXØ\›Ý[™\ÈÙ\\˜][Kˆ—KÚŽˆÈÛÜ\ˆÛÛ\^\ÈÙˆÚÜ›Ü[È[™ÚÜ›Ü[[œÈ‹Lˆ—K’[™ŽˆÈ’[™YÛÝ[™HLÌˆ‹ŒŒËÝ\™˜XÙHÛ›Kˆ—K“HŽˆÈ“]\šXÈ\™Ú[˜]H][\Ý\ˆÈ‹Œˆ—K“˜]ŽˆÈ“˜][^XÚ[ˆŒÍH‹ŒÈ[™Ý\™˜XÙHÛ›KˆYËÙWLŒˆ[™X^[][HH[H\È™\šYžHÝ\™˜XÙH\XØ][Ûˆ[ˆXÝX[™\Ù[][Û‹ˆ—K”ŽˆÈ”ÜÜ]\È\ÈÜÜÜ\È‹ŒÌËYÙÜ™YØ]H\Èˆ—K”™YŽˆÈ”Û˜ÙX]HˆL‹LŒËÝ\™˜XÙHÛ›Kˆ—K”šXˆŽˆÈ”šX›Ù›]š[œÈ‹Ìˆ—K“š\ÈŽˆÈ“š\Ú[ˆŒÍ‹L‹KŒŒÌË^™\ÜÙY\Èš\Ú[‹ˆ—K”›ÜŽˆÈ”›Ü[ÛšXÈXÚY[™›Ü[Û˜]\ÈŽLŒLÌŽÈ‹Ì”Ý[H\È›Ü[ÛšXÈXÚYÈ™\šYžHØ[˜[YH[™š[YS”ÈŽÈ\ØÜ™\[˜ÞKˆ—K”Ý[ˆŽˆÈ”Ý[œÙ]Y[ÝÈÑˆLL‹LŒËÝ\™˜XÙHÛ›Kˆ—K™]HŽˆÈ•™YÙ]X›H™]KXØ\›Ý[™HMŒJZJH‹Œ”Ù\\˜]HÜXÚYšXÈ›ÝÈœ›ÛHØ\›Ý[›ÚYÜ›Ý\ˆ—KØ\œˆŽˆÈØ\œ˜YÙY[˜[ˆÈ‹LÜ™X[HÚY\ÙHÛ›Kˆ—K[ÈŽˆÈ[Ú[˜]\ÈKÍ‹Í‹LÜ™X[HÚY\ÙHÛ›KÝ[HÛÛœÙ\˜]]™[Kˆ—KØ[ˆŽˆÈØ[^[[ˆMŒYÈ‹MKŒŒH›]›Ý\™YÛ›Kˆ—KÌÈŽˆÈØ\˜[Y[RRHMLÈ‹MLŒŒH›]›Ý\™YÛ›Kˆ—KÍŽˆÈØ\˜[Y[UˆML‹LŒŒH›]›Ý\™YÛ›Kˆ—K”ÐHŽˆÈ”›Ü[[™HÛXÛÛ[Ú[˜]HH‹Lˆ—K”ÛÜ˜ˆŽˆÈ”ÛÜ˜˜]\È‹Œˆ\ÈÛÜ˜šXÈXÚYÈ›ÝHŒŒÈÛZ]Yˆ—_JJ^ÂˆÛÛœÝO^Ë‹‹œ\Ë‹‹ŠÉÐØ[‰Ë	ÐÌÉË	ÐÍ	×Kš[˜ÛY\ÊÊOÞÜMMÑ›]ŽYKMMÑ›]“ÒÎY_NžßJKÉÜMMÉÊÚ×Nš_Bˆ\ÜÙ\
ZÛMMÊJKÊNØ\ÜÙ\
ÛMMÊË‹‹œKÉÜMMÉÊÚ×NšJËŒ_JKÊNØ\ÜÙ\
ÛMMÊË‹‹œKMMÕXÚ™˜[Ù_JKÊBˆYŠÉÒ[™	Ë	Ó˜]	Ë	Ô™Y	Ë	ÔÝ[‰×Kš[˜ÛY\ÊÊJX\ÜÙ\
ÛMMÊË‹‹œKMMÔÝ\™˜XÙN™˜[Ù_JKÊBŸB˜ÛÛœÝÜ›Ü^ÜMMÑ›]ŽYKMMÑ›]“ÒÎYKMMÓXXÙNYKMMÔØYŽŒLMMÐÛÛX›ÎYKMMÐÜ›ÜÎŒŒMMÐŒNŒLNÂ˜\ÜÙ\
ZÛMMÊÜ›Ü
JNÙ›ÜŠÛÛœÝHÙˆÞÜMMÔØYŽŒLŒ_KÜMMÐÜ›ÜÎŒŒŒ_KÜMMÐŒNŒLŒ_KÜMMÔØYŽ›[KÜMMÐÜ›ÜÎ›[KÜMMÐŒN›[KÜMMÑ›]“ÒÎ™˜[Ù_KÜMMÑ›]Ž™˜[Ù_KÜMMÐÜ›ÜÎŽ_WJX\ÜÙ\
ÛMMÊË‹‹˜Ü›Ü‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJNÂ˜\ÜÙ\
ZÛMMÊÜMMÑÓTYKMMÑÓTÚÎY_JJNØ\ÜÙ\
ÛMMÊÜMMÑÓTYKMMÑÓTÚÎYKMMÐÛY_JJNÂ™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹”ˆ‹“Z[Ôˆ‹“Z[Ð\È‹“LH‹‘‹‘H‹•ŒÍˆ‹•ŒÍÈ‹•ŒÎ‹•ŒÎH‹•‹•H‹•ˆ‹•È‹•‹•H‹•ˆ‹•È‹•‹•H‹\Ü‹Ø\ˆ‹Ú‹’[™‹“H‹“˜]‹”‹”™Y‹”šXˆ‹“š\È‹”›Ü‹”Ý[ˆ‹™]H‹Ø\œˆ‹[È‹Ø[ˆ‹ÌÈ‹Í‹”ÐH‹”ÛÜ˜ˆ‹”Œ‹”ŒH‹”Œˆ‹”ŒÈ‹”‹”H‹”ˆ‹”È‹”Ž‹”ŽH‹”ŒL‹”ŒLH‹”ŒLˆ‹”ŒLÈ‹”ŒM‹”ŒMH‹”ŒMˆ‹”ŒMÈ‹”ŒN‹”ŒNH‹”ŒŒ‹”ŒŒH‹”ŒŒˆ‹”ŒŒÈ‹”Œ‹”ŒH‹”Œˆ‹”ŒÈ‹”ŒŽ‹”ŒŽH‹”ŒÌ‹”ŒÌH‹”ŒÌˆ‹”ŒÌÈ‹”ŒÍ‹”ŒÍH‹”ŒÍˆ‹”ŒÍÈ‹”ŒÎ‹”ŒÎH‹”‹”H‹”ˆ‹”È‹”‹”H‹”ˆ‹”È‹”‹”H‹”L‹”LH‹”Lˆ‹”LÈ‹”M—JX\ÜÙ\
ÛMMÊÖÉÜMMÉÊÚ×N›[JKÊBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMMÈÜ™X[HÚY\ÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMMËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMMÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMMËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝL
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMM×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMMËMMËLKMM×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMMËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMMÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMN[ÏO˜Ø[Ê	ÐÜ™X[YYÚ^HÚY\ÙIËË‹‹œØ[\KMN[™[YKMNX™[YKMNXŽYKMN\ÙNYKMNYYKMNÓÎŒMNÛYKMNÝNŒÌMN\ÎŒKŒKMNÛŽŒLMNÙŒKKMNÎŒKMNYNŒŒKMNY[Œ‹KMNŽŒŒ‹MNZ[ÔŽŒŒ‹MNZ[Ð\ÎŒŒKMNY“ŒKMNY”Î‹MNY•ÎMNŒÍNŒŒKMNŒÍŽŒŒËMNŒÍÎŒŒKMNŒÎŒŒKMNŒÎNŒŒKMNŒŒKMNNŒŒKMNŽŒŒKMNÎŒŒKMNŒŒKMNNŒŒKMNŽŒŒKMNÎŒŒKMNŒŒKMNNŒMNÛÜ˜ŽŒMN›ÜŒMN˜]ŒMNš\ÎŒMNŒŒŒKMNŒNŒŒ‹MNŒŽŒŒ‹MNŒÎŒŒKMNŒŒKMNNŒŒ‹MNŽŒŒKMNÎŒŒKMNŽŒŒKMNŽNŒŒKMNŒLŒŒKMNŒLNŒŒKMNŒLŽŒŒËMNŒLÎŒŒ‹MNŒMŒŒ‹MNŒMNŒŒKMNŒMŽŒŒKMNŒMÎŒŒKMNŒNŒŒ‹MNŒNNŒŒKMNŒŒŒŒKMNŒŒNŒŒKMNŒŒŽŒŒKMNŒŒÎŒŒKMNŒŒŒKMNŒNŒKMNŒŽŒŒ‹MNŒÎŒŒKMNŒŽŒŒKMNŒŽNŒŒ‹MNŒÌŒŒKMNŒÌNŒŒKMNŒÌŽŒŒ‹MNŒÌÎŒŒKMNŒÍŒŒKMNŒÍNŒŒKMNŒÍŽŒŒ‹MNŒÍÎŒŒMNŒÎŒŒKMNŒÎNŒŒ‹MNŒŒKMNNŒŒKMNŽŒŒKMNÎŒŒKMNŒŒKMNNŒŒKMNŽŒŒËMNÎŒŒKMNŒŒKMNNŒŒKMNLŒŒKMNLNŒŒKMNLŽŒŒKMNLÎŒŒKMNMŒŒKœMNÚY\ÙHŽˆYKœMNŒÕLHŽˆLœMNŒÕLˆŽˆLœMNŒÕLÈŽˆLœMNŒÕMŽˆLœMNŒÕMHŽˆLœMNLHŽˆLœMNLˆŽˆLœMNLÈŽˆLœMNMŽˆLœMNMHŽˆLœMNÕHŽˆYKœMNŽHŽˆYKœMNPÌHŽˆKœMNSLHŽˆLœMNPÌˆŽˆKœMNSLˆŽˆLœMNPÌÈŽˆKœMNSLÈŽˆLœMNPÍŽˆKœMNSMŽˆLœMNPÍHŽˆKœMNSMHŽˆLMNX\YKMNZ[ÎYKMN˜]ÎYKMNØY™NYKMN™]šY]ÎYKMNÛÛ˜Ù[˜]NYKMNÛÛYKMN˜\Ú\ÎYKMNØ]\ŽŒMNQŽŒLËŒ‹MNXÎŒËMNØ[‹ŒKMN˜N‹MNŽŒKMÌÎNLNLLŒŒMËMNÛ˜][ÎŽL›ÝZ[ŽŒLØ\˜ŽŒËÝYØ\ŽŒËYYŒ˜]ŒLËŒ‹Ø]Ë˜[œÎŒ]Y˜NŒKY˜N‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŒMÌŽ‹‹›ßJKÛMN[ÏO˜ÚXÚÌMN
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMN
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMN
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMNY™˜[Ù_KÜMN[™[™˜[Ù_KÜMNXŽ™˜[Ù_KÜMNX™[™˜[Ù_KÜMN\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMNÓÎŒLKÜMNÛ™˜[Ù_KÜMNÝ\ŽY_KÜMNÎYKMN›ÛÙŽYKÛÙ][NŒLŒ_KÜMNœ™YNYKMN›ÛÙŽY_KÜMN’YKMN›ÛÙŽY_KÜMN”ÎY_KÜMNÝNŒÌŒ_KÜMN\ÎŒKŒL_KÜMNÛŽŒLŒ_KÜMNÙŒKL_KÜMNÎŒKŒ_KÜMNYNŒŒL_KÜMNY[Œ‹L_KÜMNŽŒŒŒ_KÜMNZ[ÔŽŒŒŒ_KÜMNZ[Ð\ÎŒŒLL_KÜMNY“ŒL_KÜMNY”Î‹Œ_KÜMNY•ÎŒ_KÜMNŒÍNŒŒL_KÜMNŒÍŽŒŒÎNNNNNNNNNNNNNNMŸKÜMNŒÍÎŒŒL_KÜMNŒÎŒŒL_KÜMNŒÎNŒŒL_KÜMNŒŒL_KÜMNNŒŒL_KÜMNŽŒŒL_KÜMNÎŒŒL_KÜMNŒŒL_KÜMNNŒŒL_KÜMNŽŒŒL_KÜMNÎŒŒL_KÜMNŒŒL_KÜMNNŒŒŒ_KÜMNÛÜ˜ŽŒÌŒ_KÜMN›ÜŒÌŒ_KÜMN˜]Œ_KÜMNš\ÎŒL‹Œ_KÜMNŒŒŒLLŸKÜMNŒNŒŒŒ_KÜMNŒŽŒŒŒ_KÜMNŒÎŒŒL_KÜMNŒŒLL_KÜMNNŒŒŒ_KÜMNŽŒŒLLŸKÜMNÎŒŒL_KÜMNŽŒŒLLŸKÜMNŽNŒŒLL_KÜMNŒLŒŒLLŸKÜMNŒLNŒŒLLŸKÜMNŒLŽŒŒÌL_KÜMNŒLÎŒŒŒ_KÜMNŒMŒŒŒ_KÜMNŒMNŒŒLLŸKÜMNŒMŽŒŒLLŸKÜMNŒMÎŒŒL_KÜMNŒNŒŒŒ_KÜMNŒNNŒŒLLŸKÜMNŒŒŒŒLL_KÜMNŒŒNŒŒLLŸKÜMNŒŒŽŒŒLLŸKÜMNŒŒÎŒŒL_KÜMNŒŒŒL_KÜMNŒNŒL_KÜMNŒŽŒŒŒ_KÜMNŒÎŒŒLL_KÜMNŒŽŒŒL_KÜMNŒŽNŒŒŒ_KÜMNŒÌŒŒLL_KÜMNŒÌNŒŒLLŸKÜMNŒÌŽŒŒŒ_KÜMNŒÌÎŒŒLL_KÜMNŒÍŒŒLL_KÜMNŒÍNŒŒL_KÜMNŒÍŽŒŒŒ_KÜMNŒÍÎŒŒLKÜMNŒÎŒŒL_KÜMNŒÎNŒŒŒ_KÜMNŒŒL_KÜMNNŒŒL_KÜMNŽŒŒL_KÜMNÎŒŒLLŸKÜMNŒŒLLŸKÜMNNŒŒL_KÜMNŽŒŒÌ_KÜMNÎŒŒL_KÜMNŒŒLLŸKÜMNNŒŒLLŸKÜMNLŒŒLLŸKÜMNLNŒŒLLŸKÜMNLŽŒŒL_KÜMNLÎŒŒL_KÜMNMŒŒL_KÜMNØ]\Ž›[KÜMNØ]\ŽŒLKÜMNØ]\ŽNKŽN_KÜMNQŽŒLËŒNNNN_KÜMNQŽŒLËŒŒ_KÜMNQŽ›[KÛÚ[Y_KØ[š[X[™˜[Ù_KÜMNÛÛ˜Ù[˜]N™˜[Ù_KÜMNÛØYÎY_KÜMNÛÛ™˜[Ù_KÜMN˜]Î™˜[Ù_KÜMNØY™N™˜[Ù_KÜMN™]šY]Î™˜[Ù_KÜMNZ[Î™˜[Ù_KÜMNÜ˜\Y_KÜMN[›\ÝYY_KÜMN[Ý[Y_KÜMNÛÜ˜ŽŒLŒ_KÜMNXÚYY_KÜMNš\ÎŒ_KÜMN˜]Œ_KÜMN›ÜŒ_KÜMN˜[ŽY_KÜMNXÎŒËŒ_KØYY‹Œ_KÜMN˜NŸKÜMNŽ›[KÜMNÛ˜][ÎŽKŽN_KÜMN˜\Ú\Î™˜[Ù_KÜMNÛZ]Y_KØÚÛ›[KÜMNÎYKMN›ÛÙŽY_KÜMNŽYKMN›ÛÙŽY_KÜMN‘ŽYKMN›ÛÙŽY_WJX\ÜÙ\
ÛMN

K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMNÚY\ÙHŽˆYKœMNŒÕLHŽˆLœMNŒÕLˆŽˆLœMNŒÕLÈŽˆLœMNŒÕMŽˆLœMNŒÕMHŽˆLœMNLHŽˆLœMNLˆŽˆLœMNLÈŽˆLœMNMŽˆLœMNMHŽˆLœMNÕHŽˆYKœMNŽHŽˆYKœMNPÌHŽˆKœMNSLHŽˆLœMNPÌˆŽˆKœMNSLˆŽˆLœMNPÌÈŽˆKœMNSLÈŽˆLœMNPÍŽˆKœMNSMŽˆLœMNPÍHŽˆKœMNSMHŽˆLWK\œ›ÜœÏVÖÞÈœMNŒÕMHŽˆ[KÈœMNŒÕLHŽˆL_KÈœMNŒÕMHŽˆL_KÈœMNMHŽˆ[KÈœMNLHŽˆL_KÈœMNMHŽˆL_KÈœMNÕHŽˆ˜[Ù_KÈœMNŽHŽˆ˜[Ù_KÈœMNPÌHŽˆLKÈœMNPÌHŽˆ[KÈœMNSLHŽˆL_KÈœMNSLHŽˆ[KÈœMNPÌˆŽˆLKÈœMNPÌˆŽˆ[KÈœMNSLˆŽˆL_KÈœMNSLˆŽˆ[KÈœMNPÌÈŽˆLKÈœMNPÌÈŽˆ[KÈœMNSLÈŽˆL_KÈœMNSLÈŽˆ[KÈœMNPÍŽˆLKÈœMNPÍŽˆ[KÈœMNSMŽˆL_KÈœMNSMŽˆ[KÈœMNPÍHŽˆLKÈœMNPÍHŽˆ[KÈœMNSMHŽˆL_KÈœMNSMHŽˆ[KÈœMNSMHŽˆL_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMN
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMN
JKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMN
Ë‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÛØYÏ^ÜMNÛÛ˜Ù[˜]N™˜[ÙKMNÛØYÎYKMNÔŽŒKMNTŽ‹ŒKMN˜][ÓÒÎYKMNÛÜ˜ŽŒÌMN›ÜŒÌMNš\ÎŒL‹MNXÚYYKMN˜]MN\™XNŒ‹MN\KMNÝ\™˜XÙNY_NÂ™›ÜŠÛÛœÝHÙˆÞÜMNNŒŒMNÛÜ˜ŽŒLKÛØYËË‹‹˜ÛØYËMN[Ý[YKMN[Ý[ÒÎYKMNSLN›[MNSMNŽNNNN_KË‹‹˜ÛØYËMN\™YKMN˜]Ø\›ŽY_KÜMNÜ˜\YKMN™[[Ý™NY_KÜMNYKMN›ÛÙŽYKMN‘NLKÜMNÔÎYKMN›ÛÙŽYKMNØNŒMLMNØTŽŒLKÜMNXÝYKMNXÎ‹ŒKMN›ÛÙŽY_KÜMNØ]\ŽŽMNQŽ‹‹˜]‹‹Ø]ŒË›ÝZ[ŽŒLØ\˜ŽŒËØØ[ŒLLKWJX\ÜÙ\
ZÛMN
JK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMN
JKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞÜMNNŒ_KÜMNÔŽ‹Œ_KÜMNTŽ›[KÜMN˜][ÓÒÎ™˜[Ù_KÜMNÛÜ˜ŽŒÌŒ_KÜMN›ÜŒÌŒ_KÜMNš\ÎŒL‹Œ_KÜMN\™XNŒ‹Œ_KÜMN\KŒ_KÜMN\™XN›[KÜMNÝ\™˜XÙN™˜[Ù_KÜMN\™Y_KÜMN[Ý[Y_KÜMN[Ý[YKMN[Ý[ÒÎYKMNPÌNŒLWJX\ÜÙ\
ÛMN
Ë‹‹˜ÛØYË‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJNÂ™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹”ˆ‹“Z[Ôˆ‹“Z[Ð\È‹Y“‹Y”È‹Y•È‹•ŒÍH‹•ŒÍˆ‹•ŒÍÈ‹•ŒÎ‹•ŒÎH‹•‹•H‹•ˆ‹•È‹•‹•H‹•ˆ‹•È‹•‹“H‹”ÛÜ˜ˆ‹”›Ü‹“˜]‹“š\È‹”Œ‹”ŒH‹”Œˆ‹”ŒÈ‹”‹”H‹”ˆ‹”È‹”Ž‹”ŽH‹”ŒL‹”ŒLH‹”ŒLˆ‹”ŒLÈ‹”ŒM‹”ŒMH‹”ŒMˆ‹”ŒMÈ‹”ŒN‹”ŒNH‹”ŒŒ‹”ŒŒH‹”ŒŒˆ‹”ŒŒÈ‹”Œ‹”ŒH‹”Œˆ‹”ŒÈ‹”ŒŽ‹”ŒŽH‹”ŒÌ‹”ŒÌH‹”ŒÌˆ‹”ŒÌÈ‹”ŒÍ‹”ŒÍH‹”ŒÍˆ‹”ŒÍÈ‹”ŒÎ‹”ŒÎH‹”‹”H‹”ˆ‹”È‹”‹”H‹”ˆ‹”È‹”‹”H‹”L‹”LH‹”Lˆ‹”LÈ‹”M—JX\ÜÙ\
ÛMN
ÖÉÜMN	ÊÚ×N›[JKÊNÂŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMNÜ™X[YYÚ^HÚY\ÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMNLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMN0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMNLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMNÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMNMNLKMNJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMNK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMN›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMNO[ÏO˜Ø[Ê	ÐÜ\Ú	ËË‹‹œØ[\KMNT[™[YKMNSX™[YKMNSXŽYKMNU\ÙNYKMNRYYKMNTŽŒKMNPÝNŒŒMNP\ÎŒKMNPÙŒKKMNRÎŒKMNSYNŒŒKMNSY[Œ‹KMNPLNŒMNPLŽŒMNPLŽNŒMNPLÌNŒMNPLÌŽŒMNPLÌÎŒMNPLÍNŒMNPLÍŽŒMNPLÎŒMNPLÎNŒMNPMŒMNPMŽŒMNPMÎŒMNPMŒMNPMŽŒMNPMÎŒMNPMŒMNPMNŒMNPMLŒMNPMMŒMNPMMNŒMNPMMŽŒMNPMMÎŒMNPMNŒMNPMŒNŒMNPMŒŽŒMNPMŒÎŒMNPMNŒMNPMŽŒMNPMÎŒMNPMŽŒMNPMŽNŒMNPMÌNŒMNPMÌŽŒMNPMÌÎŒMNPMÍNŒMNPMÍŽŒMNPMÍÎŒMNPMÎŒMNR\›ÛŽŒMNT”ŒMNPLÎŒMNPLÍŒMNPLÍÎŒMNPMNŒMNPMNŒMNPMLNŒMNPMLŽŒMNPMLÎŒMNPMNNŒMNPMŒMNPMÍŒMNPØ[ŒMNS]\ŽŒMNTšXŽŒMNTØXÎŒœMNT™\ÈŽˆYKœMNRX]Žˆ˜[ÙKœMNT™]Žˆ˜[ÙKœMNPŒÕLHŽˆLœMNPŒÕLˆŽˆLœMNPŒÕLÈŽˆLœMNPŒÕMŽˆLœMNPŒÕMHŽˆLœMNPLHŽˆLœMNPLˆŽˆLœMNPLÈŽˆLœMNPMŽˆLœMNPMHŽˆLœMNPULHŽˆLœMNPULˆŽˆLœMNPULÈŽˆLœMNPUMŽˆLœMNPUMHŽˆLœMNP•HŽˆYKœMNPÕHŽˆYKœMNPŽHŽˆYKœMNPŽUHŽˆYK[š]ˆ›[‹[œÚ]NŒKŒKÙ\š[™ÎLXÚÎL›ÝZ[ŽŒØ\˜ŽŽÍKÝYØ\ŽŽÍKYYL˜]ŒØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŒÍKÛÙ][NŽMNRŽŒKMNUÔÎMKMNPXÚYŒËKMNTŒËKMNTšYÚYYKMNPØ\LMNQš[LMNU\ÙYLMNVZY[ŒLMNTŒKMNRÎMKMNTÎŒLËÍKMNS˜NŽMNT˜][ÎŽLMNSX\YKMNSX]š^YKMNUÛYKMNU\ÙP˜\Ú\ÎYKMNPÛÛX›Ô›ÛÙŽYKMNUØ]\ŽYKMNTÓÎŒMNP™[ŽŒMNU[ŽŒMLMNTØ[MŒŽŒMNR[˜ÎYK‹‹›ßJKÛMNO[ÏO˜ÚXÚÌMNJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMNJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMNJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMNRY™˜[Ù_KÜMNT[™[™˜[Ù_KÜMNSXŽ™˜[Ù_KÜMNSX™[™˜[Ù_KÜMNU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŽ_KÜÛÙ][N›[KØÛZ[NY_KÜMNTŽŒL_KÜMNPÝNŒŒŒ_KÜMNP\ÎŒL_KÜMNPÙŒKL_KÜMNRÎŒKŒ_KÜMNSYNŒŒL_KÜMNSY[Œ‹L_KÜMNPLNŒLŒ_KÜMNPLŽŒŒ_KÜMNPLŽNŒŒ_KÜMNPLÌNŒŒŒ_KÜMNPLÌŽŒLŒ_KÜMNPLÌÎŒLŒ_KÜMNPLÍNŒŒŒ_KÜMNPLÍŽLŒ_KÜMNPLÎŒŒŒ_KÜMNPLÎNŒŒŒ_KÜMNPMLŒ_KÜMNPMŽŒŒŒ_KÜMNPMÎŒLŒ_KÜMNPMŒMLŒ_KÜMNPMŽLŒ_KÜMNPMÎŒLŒ_KÜMNPMŒLŒ_KÜMNPMNŒŒŒ_KÜMNPMLŒÌËŒ_KÜMNPMMŒLŒ_KÜMNPMMNŒLŒ_KÜMNPMMŽŒLŒ_KÜMNPMMÎLŒ_KÜMNPMNLŒ_KÜMNPMŒNŒŒŒ_KÜMNPMŒŽLŒ_KÜMNPMŒÎŒŒŒ_KÜMNPMNŒLŒ_KÜMNPMŽŒLŒ_KÜMNPMÎŒLŒ_KÜMNPMŽLŒ_KÜMNPMŽNŒLŒ_KÜMNPMÌNŒLŒ_KÜMNPMÌŽŒŒŒ_KÜMNPMÌÎLŒ_KÜMNPMÍNŒLŒ_KÜMNPMÍŽŒŒŒ_KÜMNPMÍÎŒLŒ_KÜMNPMÎŽŒ_KÜMNR\›ÛŽŒLŒ_KÜMNT”LŒ_KÜMNRŽŒŽN_KÜMNUÔÎMŽN_KÜMNPXÚYŒËL_KÜMNRŽ›[KÜMNUÔÎ›[KÜMNPXÚY›[KÜMNTšYÚY™˜[Ù_KÜMNQš[KŽN_KÜMNQš[L_KÜMNU\ÙYŒKÜMNVZY[LKÜMNT›[KÜMNRÎMŽN_KÜMNTÎŒLËÍŸKÜMNS˜NÎ_KÜMNT˜][ÎŽKŽN_KÜMNSX]š^™˜[Ù_KÜMNUÛ™˜[Ù_KÜMNU\ÙP˜\Ú\Î™˜[Ù_KÜMNPÛÛX›Ô›ÛÙŽ™˜[Ù_KÜMNUØ]\Ž™˜[Ù_KÜMNSX\™˜[Ù_KÜMNT™\Î™˜[Ù_KÜMNP™[ŽŒŒ_KÜMNTÓÎŒLKÜMNTÓÎŒŽŒKMNTÝ[Y_KÜMNPØ[ŽYKMNU[ŽŒMLŒ_KÜMNSXXÙNY_KÜMNP\NY_KÜMNTÝÛ™NY_KÜMNPÛÛX›ÎY_KÜMNTØ[YYY_KÜMNQ\Ü[œÙ\ŽY_KÜMNPLNŒ_KÜMNPMMŽŒ_KÜMNPMÍNŒ_KÜMNSÝ\‘ÓTY_KÜMNTØ[MŒŽŒ_KÜMNPLŽŒ_KÜMNPLÌNŒ_KÜMNPMŽNŒ_KÜMNSÝÎYKMNT›ÛÙŽY_KÜMNQœ™YNYKMNT›ÛÙŽY_KÜMNSNYKMNT›ÛÙŽY_KÜMNS›ÎYKMNT›ÛÙŽY_KÝ[š]ˆ™ÈŸKÙ[œÚ]N›[WJX\ÜÙ\
ÛMNJ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMNT™\ÈŽˆYKœMNRX]Žˆ˜[ÙKœMNT™]Žˆ˜[ÙKœMNPŒÕLHŽˆLœMNPŒÕLˆŽˆLœMNPŒÕLÈŽˆLœMNPŒÕMŽˆLœMNPŒÕMHŽˆLœMNPLHŽˆLœMNPLˆŽˆLœMNPLÈŽˆLœMNPMŽˆLœMNPMHŽˆLœMNPULHŽˆLœMNPULˆŽˆLœMNPULÈŽˆLœMNPUMŽˆLœMNPUMHŽˆLœMNP•HŽˆYKœMNPÕHŽˆYKœMNPŽHŽˆYKœMNPŽUHŽˆY_KÈœMNT™\ÈŽˆ˜[ÙKœMNRX]ŽˆYKœMNT™]Žˆ˜[ÙKœMNPŒLLHŽˆLœMNPŒLLˆŽˆLœMNPŒLLÈŽˆLœMNPŒLMŽˆLœMNPŒLMHŽˆLœMNPŒLULHŽˆLœMNPŒLULˆŽˆLœMNPŒLULÈŽˆLœMNPŒLUMŽˆLœMNPŒLUMHŽˆLœMNPŒL•HŽˆYKœMNPŒLÕHŽˆYKœMNPŒMHŽˆYKœMNPŒMUHŽˆYKœMNPŒM•HŽˆYKœMNPŒMÕHŽˆY_KÈœMNT™\ÈŽˆ˜[ÙKœMNRX]Žˆ˜[ÙKœMNT™]ŽˆYKœMNPŒNLHŽˆLœMNPŒNLˆŽˆLœMNPŒNLÈŽˆLœMNPŒNMŽˆLœMNPŒNMHŽˆLœMNPŒNUHŽˆYKœMNPŒŒHŽˆYKœMNPŒŒUHŽˆYKœMNPŒŒ•HŽˆYKœMNPŒŒÕHŽˆYKœMNPŒHŽˆYKœMNPŒUHŽˆY_WK\œ›ÜœÏVÖÞÈœMNPŒÕMHŽˆ[KÈœMNPŒÕLHŽˆL_KÈœMNPŒÕMHŽˆL_KÈœMNPMHŽˆ[KÈœMNPLHŽˆL_KÈœMNPMHŽˆL_KÈœMNPUMHŽˆ[KÈœMNPULHŽˆL_KÈœMNPUMHŽˆL_KÈœMNP•HŽˆ˜[Ù_KÈœMNPÕHŽˆ˜[Ù_KÈœMNPŽHŽˆ˜[Ù_KÈœMNPŽUHŽˆ˜[Ù_WKÞÈœMNPŒLMHŽˆ[KÈœMNPŒLLHŽˆL_KÈœMNPŒLMHŽˆL_KÈœMNPŒLUMHŽˆ[KÈœMNPŒLULHŽˆL_KÈœMNPŒLUMHŽˆL_KÈœMNPŒL•HŽˆ˜[Ù_KÈœMNPŒLÕHŽˆ˜[Ù_KÈœMNPŒMHŽˆ˜[Ù_KÈœMNPŒMUHŽˆ˜[Ù_KÈœMNPŒM•HŽˆ˜[Ù_KÈœMNPŒMÕHŽˆ˜[Ù_WKÞÈœMNPŒNMHŽˆ[KÈœMNPŒNLHŽˆL_KÈœMNPŒNMHŽˆL_KÈœMNPŒNUHŽˆ˜[Ù_KÈœMNPŒŒHŽˆ˜[Ù_KÈœMNPŒŒUHŽˆ˜[Ù_KÈœMNPŒŒ•HŽˆ˜[Ù_KÈœMNPŒŒÕHŽˆ˜[Ù_KÈœMNPŒHŽˆ˜[Ù_KÈœMNPŒUHŽˆ˜[Ù_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMNJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMNJJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMNJË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ™›ÜŠÛÛœÝHÙˆÞÜMNTŒËLKMNP™[ŽŒLKÜMNTÓÎŒŽMNTÝ[Y_KÜMNTÓÎŽKŽN_KÜMNTšYÚY™˜[ÙKMNQ›^Y_KÜMNTØ[YYYKMNTØ[Ø\›ŽY_KÜMNSÝ\‘ÓTYKMNQÓTÚÎY_KÜMNPØ[ŽYKMNU[ŽŒMLKÜMNSXXÙNYKMNTØYŽŒLMNP\NYKMNT]LMNTÝÛ™NYKMNRÎKMNPÛÛX›ÎYKMNPYŽŒŒMNPŒNŒLKÜMNPLŽŒMNPLŽNŒMNTÝÙY]Y_KÜMNPLÌNŒŒMNPØ\œšY\ŽY_KÜMNPMŽNŒLMNS‘YKMNSY]ŒŒKÜMNSÎYKMNT›ÛÙŽYKÛÙ][NŒLŒMNS˜NŒLŒWJX\ÜÙ\
ZÛMNJJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMNJJKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞÜMNTŒËLKMNP™[ŽŒLŒ_KÜMNPMŽNŒLMNS‘YKMNSY]ŒŒŒ_KÜMNSXXÙNYKMNTØYŽŒLŒ_KÜMNP\NYKMNT]LŒ_KÜMNTÝÛ™NYKMNRÎKŒ_KÜMNPÛÛX›ÎYKMNPYŽŒŒMNPŒNŒLŒ_KÜMNPØ[Ž™˜[ÙKMNU[ŽŒLŒ_WJX\ÜÙ\
ÛMNJJK”ÓÓ‹œÝš[™ÚYžJJJNÂ™›ÜŠÛÛœÝÚËÝWWHÙˆØš™XÝ™[šY\ÊÈLÈŽˆÈ[\˜H™YPÈYËÚÙÈÝ\YY‹LŒKLÍŽˆÈÚÜ›Ü[È[™ÚÜ›Ü[[œËÛÜ\ˆÛÛ\^\ÈYËÚÙÈÝ\YY‹ÌŒKLÍÈŽˆÈØ\˜[Y[UˆLŒMÝ[š]H[[[ÛšXHØ\˜[Y[YËÚÙÈÝ\YY‹LŒKMHŽˆÈ‘XXÙ][\\šXÈ[™˜]HXÚY\Ý\œÈÙˆÛXÙ\›Û
USJHYËÚÙÈÝ\YY‹LŒKMHŽˆÈ‘Ü˜\HÚÚ[ˆ^˜XÝYËÚÙÈÝ\YY‹ÌŒKMLHŽˆÈ”ÜÜ]\ÈYËÚÙÈÝ\YY‹LŒKMLˆŽˆÈ”Û\ÛÜ˜˜]\ÈYËÚÙÈÝ\YY‹LŒKMLÈŽˆÈ”ÛY[Y][Ú[Þ[™HYËÚÙÈÝ\YY‹ŒŒKMNHŽˆÈ”ÛÜ˜˜]\ÈYËÚÙÈÝ\YY‹LŒKMŽˆÈ”ÝXÜ˜[ÜÙHYËÚÙÈÝ\YY‹ÌŒKMÍŽˆÈ”Ý[œÙ]Y[ÝÈÑˆYËÚÙÈÝ\YY‹LŒKØ[ŽˆÈØ[^[[ˆYËÚÙÈÝ\YY‹WK“]\ˆŽˆÈ“]\šXÈ\™Ú[˜]H][\Ý\ˆYËÚÙÈÝ\YY‹LK”šXˆŽˆÈ”šX›Ù›]š[œÈYËÚÙÈÝ\YY‹LK”ØXÈŽˆÈ”ØXØÚ\š[œÈYËÚÙÈÝ\YY‹Ì_JJ^ÂˆÛÛœÝO^ÖÉÜMNIÊÚ×N›JMNTÝÙY]Y_NØ\ÜÙ\
ZÛMNJJK”ÓÓ‹œÝš[™ÚYžJÚËÚXÚÌMNJJKš\ÜÝY\×JJNØ\ÜÙ\
ÛMNJË‹‹œKÉÜMNIÊÚ×N›J
ËŒ_JKÊNØ\ÜÙ\
ÛMNJË‹‹œKÉÜMNIÊÚ×N›[JKÊNØ\ÜÙ\
ÛMNJË‹‹œKMNT‹ŽN_JKÊNÂŸB˜\ÜÙ\
ÛMNJË‹‹žÈœMNT™\ÈŽˆ˜[ÙKœMNRX]Žˆ˜[ÙKœMNT™]ŽˆYKœMNPŒNLHŽˆLœMNPŒNLˆŽˆLœMNPŒNLÈŽˆLœMNPŒNMŽˆLœMNPŒNMHŽˆLœMNPŒNUHŽˆYKœMNPŒŒHŽˆYKœMNPŒŒUHŽˆYKœMNPŒŒ•HŽˆYKœMNPŒŒÕHŽˆYKœMNPŒHŽˆYKœMNPŒUHŽˆY_KMNR[˜Î™˜[Ù_JJNØ\ÜÙ\
ZÛMNJË‹‹žÈœMNT™\ÈŽˆ˜[ÙKœMNRX]Žˆ˜[ÙKœMNT™]ŽˆYKœMNPŒNLHŽˆLœMNPŒNLˆŽˆLœMNPŒNLÈŽˆLœMNPŒNMŽˆLœMNPŒNMHŽˆLœMNPŒNUHŽˆYKœMNPŒŒHŽˆYKœMNPŒŒUHŽˆYKœMNPŒŒ•HŽˆYKœMNPŒŒÕHŽˆYKœMNPŒHŽˆYKœMNPŒUHŽˆY_KMNR[˜ÎY_JJNÂ™›ÜŠÛÛœÝÈÙˆÈ”ˆ‹ÝH‹\È‹Ù‹’È‹“YH‹“Y[‹LH‹Lˆ‹LŽH‹LÌH‹LÌˆ‹LÌÈ‹LÍH‹LÍˆ‹LÎ‹LÎH‹M‹Mˆ‹MÈ‹M‹Mˆ‹MÈ‹M‹MH‹ML‹MM‹MMH‹MMˆ‹MMÈ‹MN‹MŒH‹MŒˆ‹MŒÈ‹MH‹Mˆ‹MÈ‹MŽ‹MŽH‹MÌH‹MÌˆ‹MÌÈ‹MÍH‹MÍˆ‹MÍÈ‹MÎ‹’\›Ûˆ‹””—JX\ÜÙ\
ÛMNJÖÉÜMNIÊÚ×N›[JKÊBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMNHÜ\Ú8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMNKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMNH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMNKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝLÊBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMNWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMNKMNKLKMNWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMNKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMNH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMŒ[ÏO˜Ø[Ê	ÐÝX™HÝYØ\‰ËË‹‹œØ[\KMŒ[™[YKMŒX™[YKMŒXŽYKMŒ\ÙNYKMŒYYKMŒÝNŒÌMŒ\ÎŒKŒKMŒÛŽŒLMŒÙŒKKMŒÎŒKMŒYNŒŒKMŒY[Œ‹KMŒŽŒKMŒÜŽŒŒ‹[š]ˆ™È‹Ù\š[™ÎXÚÎŒL›ÝZ[ŽŒØ\˜ŽŽNKËÝYØ\ŽŽNKËYYŽNKË˜]ŒØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒ]Y˜NŒY˜NŒÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŒÎNŽÛÙ][NŒKMŒÝXÎŽNKËMŒØ]\Ž‹ŒKMŒ\Ú‹ŒËMŒÐ\Ú‹ŒËMŒ[œ]ÝXÎŽNKKMŒ[œ]Ø]\Ž‹KMŒ[œ]“N‹ŒKMŒ[œ]ÓÎŒŒMŒÓÎŒMŒÛYKMŒ™YŽYKMŒÝX™NYKMŒ˜\Ú\ÎYKMŒØÛÜNYKMŒ\™NYKMŒš\ÚÎYKMŒZYYKMŒ˜]ÎYKMŒÑ]NYK‹‹›ßJKÛMŒ[ÏO˜ÚXÚÌMŒ
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŒ
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒ
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMŒY™˜[Ù_KÜMŒ[™[™˜[Ù_KÜMŒXŽ™˜[Ù_KÜMŒX™[™˜[Ù_KÜMŒ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒßKØYYŒLKÜÛÙ][N›[KØÛZ[NY_KÜMŒÝNŒÌŒ_KÜMŒ\ÎŒKŒL_KÜMŒÛŽŒLŒ_KÜMŒÙŒKL_KÜMŒÎŒKŒ_KÜMŒYNŒŒL_KÜMŒY[Œ‹L_KÜMŒŽŒL_KÜMŒÜŽŒŒŒ_KÜMŒÝXÎŽNKŽNN_KÜMŒØ]\Ž‹ŒL_KÜMŒ\Ú‹ŒÌ_KÜMŒÐ\Ú‹ŒÌ_KÜMŒÐ\Ú›[KÜMŒÝXÎŒLKÜMŒÝXÎ›[KÜMŒ[œ]ÝXÎŽNKNN_KÜMŒ[œ]Ø]\Ž‹L_KÜMŒ[œ]“N‹ŒL_KÜMŒ[œ]ÓÎŒŒŒ_KÜMŒÓÎÌŒKMŒX›Ý™LŒYKMŒÝ[Y_KÜMŒÓÎŒŒŒKMŒÝ[Y_KÜMŒÓÎŒLKÜMŒ\™XÝY_KÜMŒ™YŽ™˜[Ù_KÜMŒÝX™N™˜[Ù_KÜMŒØÛÜN™˜[Ù_KÜMŒš\ÚÎ™˜[Ù_KÜMŒZY™˜[Ù_KÜMŒ˜]Î™˜[Ù_KÜMŒ™\Ú[ŽY_KÜMŒ™\Ú[ŽYKMŒ™\ÎŒKŒ_KÜMŒÑ]N™˜[Ù_KÜÝYØ\ŽŽNKŸKÜMŒ›ÎYKMŒ›ÛÙŽYKYYŒKÜMŒÛZ]Y_KÜMŒÛZ]YKMŒ\™XÝ[ÛŽYKMŒ\™N™˜[Ù_KÜMŒÛZ]YKMŒ\™XÝ[ÛŽYKMŒÓÎŒLMŒÝ[Y_KÜMŒÛZ]YKMŒ\™XÝ[ÛŽYKMŒ\™XÝYKMŒÓÎŒKMŒ\™N™˜[Ù_WJX\ÜÙ\
ÛMŒ

K”ÓÓ‹œÝš[™ÚYžJ
JB‚™›ÜŠÛÛœÝHÙˆÞÜMŒÓÎÌMŒX›Ý™LŒYKMŒÝ[Y_KÜMŒÓÎŒŒMŒÝ[Y_KÜMŒÓÎŽKŽNN_KÜMŒ™\Ú[ŽYKMŒ™\ÎŒ_KÜMŒÓÎŽKŽNNKMŒ\™XÝYKMŒ\™N™˜[Ù_KÜMŒÛZ]YKMŒ\™XÝ[ÛŽY_WJX\ÜÙ\
ZÛMŒ
JK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMŒ
JKš\ÜÝY\×JJB™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹”ˆ‹Üˆ—JX\ÜÙ\
ÛMŒ
ÖÉÜMŒ	ÊÚ×N›[JKÊB˜\ÜÙ\
ÛMŒ
ÜMŒÛZ]YKMŒ\™XÝ[ÛŽYK›Û[\žNYKMŒ[™[™˜[Ù_JJB‚˜ÛÛœÛÛK›ÙÊ	ÌMŒÝX™HÝYØ\ˆ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMŒLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMŒ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMŒLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÌÊBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMŒÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMŒMŒLKMŒJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMŒK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMŒ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMŒO[ÏO˜Ø[Ê	ÐÝ[[˜\žH\Ý\ÉËË‹‹œØ[\KMŒT[™[YKMŒSX™[YKMŒSXŽYKMŒU\ÙNYKMŒRYYKMŒTÓÎŒMŒUÛYKMŒPÝNŒÌMŒP\ÎŒKŒKMŒTÛŽŒLMŒPÙŒKKMŒRÎŒKMŒSYNŒŒKMŒSY[Œ‹KMŒTŽŒ‹KMŒPXÙNŒMŒP\ÜŒMŒP’NŒMŒP’ŒMŒP™[ŽŒMŒPÌÎŒMŒPÍŒMŒQÝXZNŒMŒTŽŒMŒTÎŒMŒTØXÎŒMŒTÝNŒMŒTÝXÜ›ÎŒMŒU’NŒMŒTÐNŒœMŒT™\ÈŽˆYKœMŒRX]Žˆ˜[ÙKœMŒT™]Žˆ˜[ÙKœMŒPŒ•LHŽˆLœMŒPŒ•LˆŽˆLœMŒPŒ•LÈŽˆLœMŒPŒ•MŽˆLœMŒPŒ•MHŽˆLœMŒPŒÕLHŽˆLœMŒPŒÕLˆŽˆLœMŒPŒÕLÈŽˆLœMŒPŒÕMŽˆLœMŒPŒÕMHŽˆLœMŒPLHŽˆLœMŒPLˆŽˆLœMŒPLÈŽˆLœMŒPMŽˆLœMŒPMHŽˆLœMŒPUHŽˆYKœMŒP•HŽˆYKœMŒPÕHŽˆYKœMŒPŽHŽˆYKMŒSX\YKMŒQÙ[™\šXÎYKMŒUÔÎŽMŒPXÚYŒKMŒP˜\Ú\ÎYKMŒTšYÚYYKMŒPØ\LMŒQš[LMŒSZ^YKMŒT›Ý]NYKMŒSZ^\™XÝ[ÛœÎYKMŒP›[™YKMŒQÓTYKMŒP\ØÎŒŒMŒS™[ÎŒMŒTÜÎŒŒŒMŒTÛNLMŒTÛÜŽŒLMŒTÝ]ŽŒMŒQQNŒMŒSQNŒMŒTÐTÎMÌMŒSX]š^YKMŒT˜]ÎYKMŒR[˜ÎYK‹‹›ßJKÛMŒO[ÏO˜ÚXÚÌMŒJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŒJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMŒRY™˜[Ù_KÜMŒT[™[™˜[Ù_KÜMŒSXŽ™˜[Ù_KÜMŒSX™[™˜[Ù_KÜMŒU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMŒTÓÎŒLKÜMŒUÛ™˜[Ù_KÜMŒSÝ\ŽY_KÜMŒSÎYKMŒT›ÛÙŽYKÛÙ][NŒLŒ_KÜMŒQœ™YNYKMŒT›ÛÙŽY_KÜMŒQ’YKMŒT›ÛÙŽY_KÜMŒQ”ÎY_KÜMŒPÝNŒÌŒ_KÜMŒP\ÎŒKŒL_KÜMŒTÛŽŒLŒ_KÜMŒPÙŒKL_KÜMŒRÎŒKŒ_KÜMŒSYNŒŒL_KÜMŒSY[Œ‹L_KÜMŒTŽŒ‹L_KÜMŒPXÙNŒLŒ_KÜMŒP\ÜŒÍLŒ_KÜMŒP’NŒŒŒ_KÜMŒP’ŒLŒ_KÜMŒP™[ŽŒLŒ_KÜMŒPÌÎLŒ_KÜMŒPÍŒÌŒ_KÜMŒQÝXZNŒŒ_KÜMŒTŽŒLŒ_KÜMŒTÎŒŒŒ_KÜMŒTØXÎŒMŒŒ_KÜMŒTÝNLŒ_KÜMŒTÝXÜ›ÎŒLŒ_KÜMŒU’NŒŒŒ_KÜMŒTÐNŒŒŒ_KÜMŒUÔÎËŽNN_KÜMŒPXÚY‹ŽNN_KÜMŒUÔÎ›[KÜMŒPXÚY›[KÜMŒQÙ[™\šXÎ™˜[Ù_KÜMŒQÚ[™Ù\ŽY_KÜMŒQÚ[™Ù\ŽYKMŒQÙ[™\šXÎ™˜[ÙKMŒUÔÎŒ‹ŽNN_KÜMŒP˜\Ú\Î™˜[Ù_KÜMŒQš[KŽN_KÜMŒQš[L_KÜMŒTšYÚY™˜[Ù_KÜMŒPÛÛÝ\ŽY_KÜMŒPÌŽY_KÜMŒSZ^\™XÝ[ÛœÎ™˜[Ù_KÜMŒSZ^™˜[Ù_KÜMŒT™XYNY_KÜMŒP›[™™˜[Ù_KÜMŒQÓT™˜[Ù_KÜMŒTÓÎŒÌŒKMŒTÝ[Y_KÜMŒP\ØÎŒŒŒ_KÜMŒS™[ÎŒL‹Œ_KÜMŒTÜÎŒŒŒŒ_KÜMŒTÛNLŒ_KÜMŒTÛÜŽŒLŒ_KÜMŒTÝ]ŽŒÍLŒ_KÜMŒQQNŒ_KÜMŒSQNŒ_KÜMŒTÐTÎMÌŒ_KÜMŒS™[ÎŒ_KÜMŒP’NŒŒ_KÜMŒSX]š^™˜[Ù_KÜMŒT˜]Î™˜[Ù_KÜMŒPÛÛX›ÎY_KÜMŒS]\ÚY_KÜMŒSXXÙNY_KÜMŒPØ\ÜÎY_KÜMŒTÝÛ™NY_KÜMŒQ™\ŽY_KÜMŒSÛZ]Y_WJX\ÜÙ\
ÛMŒJ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMŒT™\ÈŽˆYKœMŒRX]Žˆ˜[ÙKœMŒT™]Žˆ˜[ÙKœMŒPŒ•LHŽˆLœMŒPŒ•LˆŽˆLœMŒPŒ•LÈŽˆLœMŒPŒ•MŽˆLœMŒPŒ•MHŽˆLœMŒPŒÕLHŽˆLœMŒPŒÕLˆŽˆLœMŒPŒÕLÈŽˆLœMŒPŒÕMŽˆLœMŒPŒÕMHŽˆLœMŒPLHŽˆLœMŒPLˆŽˆLœMŒPLÈŽˆLœMŒPMŽˆLœMŒPMHŽˆLœMŒPUHŽˆYKœMŒP•HŽˆYKœMŒPÕHŽˆYKœMŒPŽHŽˆY_KÈœMŒT™\ÈŽˆ˜[ÙKœMŒRX]ŽˆYKœMŒT™]Žˆ˜[ÙKœMŒPŽULHŽˆLœMŒPŽULˆŽˆLœMŒPŽULÈŽˆLœMŒPŽUMŽˆLœMŒPŽUMHŽˆLœMŒPŒLLHŽˆLœMŒPŒLLˆŽˆLœMŒPŒLLÈŽˆLœMŒPŒLMŽˆLœMŒPŒLMHŽˆLœMŒPŒLUHŽˆYKœMŒPŒL•HŽˆYKœMŒPŒLÕHŽˆYKœMŒPŒMHŽˆYKœMŒPŒMUHŽˆYKœMŒPŒM•HŽˆY_KÈœMŒT™\ÈŽˆ˜[ÙKœMŒRX]Žˆ˜[ÙKœMŒT™]ŽˆYKœMŒPŒMÕLHŽˆLœMŒPŒMÕLˆŽˆLœMŒPŒMÕLÈŽˆLœMŒPŒMÕMŽˆLœMŒPŒMÕMHŽˆLœMŒPŒNHŽˆYKœMŒPŒNUHŽˆYKœMŒPŒŒHŽˆYKœMŒPŒŒUHŽˆYKœMŒPŒŒ•HŽˆYKœMŒPŒŒÕHŽˆYKœMŒPŒHŽˆY_WK\œ›ÜœÏVÖÞÈœMŒPŒ•MHŽˆ[KÈœMŒPŒ•LHŽˆL_KÈœMŒPŒ•MHŽˆL_KÈœMŒPŒÕMHŽˆ[KÈœMŒPŒÕLHŽˆL_KÈœMŒPŒÕMHŽˆL_KÈœMŒPMHŽˆ[KÈœMŒPLHŽˆL_KÈœMŒPMHŽˆL_KÈœMŒPUHŽˆ˜[Ù_KÈœMŒP•HŽˆ˜[Ù_KÈœMŒPÕHŽˆ˜[Ù_KÈœMŒPŽHŽˆ˜[Ù_WKÞÈœMŒPŽUMHŽˆ[KÈœMŒPŽULHŽˆL_KÈœMŒPŽUMHŽˆL_KÈœMŒPŒLMHŽˆ[KÈœMŒPŒLLHŽˆL_KÈœMŒPŒLMHŽˆL_KÈœMŒPŒLUHŽˆ˜[Ù_KÈœMŒPŒL•HŽˆ˜[Ù_KÈœMŒPŒLÕHŽˆ˜[Ù_KÈœMŒPŒMHŽˆ˜[Ù_KÈœMŒPŒMUHŽˆ˜[Ù_KÈœMŒPŒM•HŽˆ˜[Ù_WKÞÈœMŒPŒMÕMHŽˆ[KÈœMŒPŒMÕLHŽˆL_KÈœMŒPŒMÕMHŽˆL_KÈœMŒPŒNHŽˆ˜[Ù_KÈœMŒPŒNUHŽˆ˜[Ù_KÈœMŒPŒŒHŽˆ˜[Ù_KÈœMŒPŒŒUHŽˆ˜[Ù_KÈœMŒPŒŒ•HŽˆ˜[Ù_KÈœMŒPŒŒÕHŽˆ˜[Ù_KÈœMŒPŒHŽˆ˜[Ù_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMŒJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒJJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMŒJË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸB™›ÜŠÛÛœÝHÙˆÞÜMŒQÙ[™\šXÎ™˜[ÙKMŒQÚ[™Ù\ŽYKMŒUÔÎŒßKÜMŒQ›^YKMŒTšYÚY™˜[Ù_KÜMŒTÓÎŒÌMŒTÝ[Y_KÜMŒS™[ÎŒL‹MŒTÝ]ŽŒÍLMŒTÝÙY]Y_KÜMŒPÛÛX›ÎYKMŒPYŽŒŒMŒPŒNŒLMŒS]\ÚYKMŒPYÎŒLMŒSXXÙNYKMŒTØYŽŒLMŒPØ\ÜÎYKMŒRÎŒLMŒTÝÛ™NYKMŒRÔÎ_KÜMŒQ™\ŽYKMŒQ™\”›ÛÙŽYKMŒPŒ•LN›[KÜMŒSZ^™˜[ÙKMŒT™XYNYKMŒTÐTÎŒMŒP\ØÎLMŒQQNÍKMŒSQNŒŒMŒS™[ÎÌMŒTÝÙY]Y_KÜMŒSZ^™˜[ÙKMŒQ[NYKMŒTÐTÎŒMŒP\ØÎLMŒQQNŒLMŒSQNŒŒMŒS™[ÎKMŒTÛNŒÌMŒTÝÙY]Y_WJX\ÜÙ\
ZÛMŒJJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMŒJJKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞÜMŒSZ^™˜[ÙKMŒT™XYNYKMŒTÐTÎŒMŒQQNÍKŒ_KÜMŒSZ^™˜[ÙKMŒQ[NYKMŒTÐTÎŒMŒTÛNŒÌŒ_KÜMŒSZ^™˜[ÙKMŒT™XYNYKMŒTÐTÎŒ_KÜMŒPÛÛX›ÎYKMŒPYŽŒŒMŒPŒNŒLŒ_KÜMŒS]\ÚYKMŒPYÎŒLŒ_KÜMŒSXXÙNYKMŒTØYŽŒLŒ_WJX\ÜÙ\
ÛMŒJJK”ÓÓ‹œÝš[™ÚYžJJJB˜\ÜÙ\
ÛMŒJË‹‹žÈœMŒT™\ÈŽˆ˜[ÙKœMŒRX]Žˆ˜[ÙKœMŒT™]ŽˆYKœMŒPŒMÕLHŽˆLœMŒPŒMÕLˆŽˆLœMŒPŒMÕLÈŽˆLœMŒPŒMÕMŽˆLœMŒPŒMÕMHŽˆLœMŒPŒNHŽˆYKœMŒPŒNUHŽˆYKœMŒPŒŒHŽˆYKœMŒPŒŒUHŽˆYKœMŒPŒŒ•HŽˆYKœMŒPŒŒÕHŽˆYKœMŒPŒHŽˆY_KMŒR[˜Î™˜[Ù_JJB™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹”ˆ‹XÙH‹\Ü‹’H‹’‹™[ˆ‹ÌÈ‹Í‹‘ÝXZH‹”ˆ‹”È‹”ØXÈ‹”ÝH‹”ÝXÜ›È‹•’H‹”ÐH‹\ØÈ‹“™[È‹”ÜÈ‹”ÛH‹”ÛÜˆ‹”Ý]ˆ‹‘QH‹“QH‹”ÐTÈ—JX\ÜÙ\
ÛMŒJÖÉÜMŒIÊÚ×N›[JKÊB‚˜ÛÛœÛÛK›ÙÊ	ÌMŒHÝ[[˜\žH\Ý\È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMŒKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMŒH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMŒKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMŒWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMŒKMŒKLKMŒWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMŒKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMŒH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMŒ[ÏO˜Ø[Ê	ÐÝ[[˜\žHØ]XÙIËË‹‹œØ[\KMŒ”[™[YKMŒ“X™[YKMŒ“XŽYKMŒ•\ÙNYKMŒ’YYKMŒ”ÓÎŒMŒ•ÛYKMŒÝNŒÌMŒ\ÎŒKŒKMŒ”ÛŽŒLMŒÙŒKKMŒ’ÎŒKMŒ“YNŒŒKMŒ“Y[Œ‹KMŒ”ŽŒ‹KMŒXÙNŒMŒ\ÜŒMŒ’NŒMŒ’ŒMŒ™[ŽŒMŒÌÎŒMŒÍŒMŒ‘ÝXZNŒMŒ”ŽŒMŒ”ÎŒMŒ”ØXÎŒMŒ”ÝNŒMŒ”ÝXÜ›ÎŒMŒ•’NŒMŒ”ÐNŒœMŒ”™\ÈŽˆYKœMŒ”™\ÕˆŽˆ˜[ÙKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]Žˆ˜[ÙKœMŒ”™]ˆŽˆ˜[ÙKœMŒŒ•LHŽˆLœMŒŒ•LˆŽˆLœMŒŒ•LÈŽˆLœMŒŒ•MŽˆLœMŒŒ•MHŽˆLœMŒŒÕLHŽˆLœMŒŒÕLˆŽˆLœMŒŒÕLÈŽˆLœMŒŒÕMŽˆLœMŒŒÕMHŽˆLœMŒLHŽˆLœMŒLˆŽˆLœMŒLÈŽˆLœMŒMŽˆLœMŒMHŽˆLœMŒUHŽˆYKœMŒ•HŽˆYKœMŒÕHŽˆYKœMŒŽHŽˆYK[š]Žˆ™È‹™[œÚ]HŽˆKMŒ“X\YKMŒ‘Ù[™\šXÎYKMŒ•ÔÎŽMŒXÚYŒKMŒ˜\Ú\ÎYKMŒ”šYÚYYKMŒØ\LMŒ‘š[LMŒ”™XYNYKMŒ”›Ý]NYKMŒ›[™YKMŒ‘ÓTYKMŒ\ØÎLMŒ“™[ÎŒMŒ”ÜÎŒŒŒMŒ”ÛNLMŒ”ÛÜŽŒLMŒ”Ý]ŽŒMŒ‘QNÍKMŒ“QNŒŒMŒ”ÐTÎŒMŒ“X]š^YKMŒ”˜]ÎYKMŒ’[˜ÎYK‹‹›ßJKÛMŒ[ÏO˜ÚXÚÌMŒŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŒŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMŒ’Y™˜[Ù_KÜMŒ”[™[™˜[Ù_KÜMŒ“XŽ™˜[Ù_KÜMŒ“X™[™˜[Ù_KÜMŒ•\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMŒ”ÓÎŒLKÜMŒ•Û™˜[Ù_KÜMŒ“Ý\ŽY_KÜMŒ“ÎYKMŒ”›ÛÙŽYKÛÙ][NŒLŒ_KÜMŒ‘œ™YNYKMŒ”›ÛÙŽY_KÜMŒ‘’YKMŒ”›ÛÙŽY_KÜMŒ‘”ÎY_KÜMŒÝNŒÌŒ_KÜMŒ\ÎŒKŒL_KÜMŒ”ÛŽŒLŒ_KÜMŒÙŒKL_KÜMŒ’ÎŒKŒ_KÜMŒ“YNŒŒL_KÜMŒ“Y[Œ‹L_KÜMŒ”ŽŒ‹L_KÜMŒXÙNŒLŒ_KÜMŒ\ÜŒÍLŒ_KÜMŒ’NŒŒŒ_KÜMŒ’ŒLŒ_KÜMŒ™[ŽŒLŒ_KÜMŒÌÎLŒ_KÜMŒÍŒÌŒ_KÜMŒ‘ÝXZNŒŒ_KÜMŒ”ŽŒLŒ_KÜMŒ”ÎŒŒŒ_KÜMŒ”ØXÎŒMŒŒ_KÜMŒ”ÝNLŒ_KÜMŒ”ÝXÜ›ÎŒLŒ_KÜMŒ•’NŒŒŒ_KÜMŒ”ÐNŒŒŒ_KÜMŒ•ÔÎËŽNN_KÜMŒXÚY‹ŽNN_KÜMŒ•ÔÎ›[KÜMŒXÚY›[KÜMŒ‘Ù[™\šXÎ™˜[Ù_KÜMŒ‘œZ]Y_KÜMŒ‘œZ]YKMŒ‘Ù[™\šXÎ™˜[ÙKMŒ•ÔÎŒMŽNNKMŒXÚYŒKŒŸKÜMŒ‘œZ]YKMŒ‘Ù[™\šXÎ™˜[ÙKMŒ•ÔÎŒMKMŒXÚYŒKŒNN_KÜMŒ˜\Ú\Î™˜[Ù_KÜMŒ‘š[KŽN_KÜMŒ‘š[L_KÜMŒ”šYÚY™˜[Ù_KÜMŒÛÛÝ\ŽY_KÜMŒÌŽY_KÜMŒ”™XYN™˜[Ù_KÜMŒ‘[NY_KÜMŒ›[™™˜[Ù_KÜMŒ‘ÓT™˜[Ù_KÜMŒ”ÓÎŒÌŒKMŒ”Ý[Y_KÜMŒ\ØÎLŒ_KÜMŒ“™[ÎÌŒ_KÜMŒ”ÜÎŒŒŒŒ_KÜMŒ”ÛNLŒ_KÜMŒ”ÛÜŽŒLŒ_KÜMŒ”Ý]ŽŒÍLŒ_KÜMŒ‘QNÍKŒ_KÜMŒ“QNŒŒŒ_KÜMŒ”ÐTÎ‹Œ_KÜMŒ“™[ÎŒ_KÜMŒ’NŒŒ_KÜMŒ“X]š^™˜[Ù_KÜMŒ”˜]Î™˜[Ù_KÜMŒÛÛX›ÎY_KÜMŒ“]\ÚY_KÜMŒ“XXÙNY_KÜMŒØ\ÜÎY_KÜMŒ”ÝÛ™NY_KÜMŒ‘™\ŽY_KÜMŒ“ÛZ]Y_KÝ[š]ˆ›[‹[œÚ]NŒ_WJX\ÜÙ\
ÛMŒŠ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMŒ”™\ÈŽˆYKœMŒ”™\ÕˆŽˆ˜[ÙKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]Žˆ˜[ÙKœMŒ”™]ˆŽˆ˜[ÙKœMŒŒ•LHŽˆLœMŒŒ•LˆŽˆLœMŒŒ•LÈŽˆLœMŒŒ•MŽˆLœMŒŒ•MHŽˆLœMŒŒÕLHŽˆLœMŒŒÕLˆŽˆLœMŒŒÕLÈŽˆLœMŒŒÕMŽˆLœMŒŒÕMHŽˆLœMŒLHŽˆLœMŒLˆŽˆLœMŒLÈŽˆLœMŒMŽˆLœMŒMHŽˆLœMŒUHŽˆYKœMŒ•HŽˆYKœMŒÕHŽˆYKœMŒŽHŽˆYK[š]Žˆ™È‹™[œÚ]HŽˆ_KÈœMŒ”™\ÈŽˆ˜[ÙKœMŒ”™\ÕˆŽˆYKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]Žˆ˜[ÙKœMŒ”™]ˆŽˆ˜[ÙKœMŒŽULHŽˆLœMŒŽULˆŽˆLœMŒŽULÈŽˆLœMŒŽUMŽˆLœMŒŽUMHŽˆLœMŒŒLLHŽˆLœMŒŒLLˆŽˆLœMŒŒLLÈŽˆLœMŒŒLMŽˆLœMŒŒLMHŽˆLœMŒŒLULHŽˆLœMŒŒLULˆŽˆLœMŒŒLULÈŽˆLœMŒŒLUMŽˆLœMŒŒLUMHŽˆLœMŒŒL•HŽˆYKœMŒŒLÕHŽˆYKœMŒŒMHŽˆYKœMŒŒMUHŽˆYK[š]Žˆ›[‹™[œÚ]HŽˆ_KÈœMŒ”™\ÈŽˆ˜[ÙKœMŒ”™\ÕˆŽˆ˜[ÙKœMŒ’X]ŽˆYKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]Žˆ˜[ÙKœMŒ”™]ˆŽˆ˜[ÙKœMŒŒM•LHŽˆLœMŒŒM•LˆŽˆLœMŒŒM•LÈŽˆLœMŒŒM•MŽˆLœMŒŒM•MHŽˆLœMŒŒMÕLHŽˆLœMŒŒMÕLˆŽˆLœMŒŒMÕLÈŽˆLœMŒŒMÕMŽˆLœMŒŒMÕMHŽˆLœMŒŒNHŽˆYKœMŒŒNUHŽˆYKœMŒŒŒHŽˆYKœMŒŒŒUHŽˆYKœMŒŒŒ•HŽˆYKœMŒŒŒÕHŽˆYK[š]Žˆ™È‹™[œÚ]HŽˆ_KÈœMŒ”™\ÈŽˆ˜[ÙKœMŒ”™\ÕˆŽˆ˜[ÙKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆYKœMŒ”™]Žˆ˜[ÙKœMŒ”™]ˆŽˆ˜[ÙKœMŒŒLHŽˆLœMŒŒLˆŽˆLœMŒŒLÈŽˆLœMŒŒMŽˆLœMŒŒMHŽˆLœMŒŒULHŽˆLœMŒŒULˆŽˆLœMŒŒULÈŽˆLœMŒŒUMŽˆLœMŒŒUMHŽˆLœMŒŒ•HŽˆYKœMŒŒÕHŽˆYKœMŒŒŽHŽˆYKœMŒŒŽUHŽˆYKœMŒŒÌHŽˆYKœMŒŒÌUHŽˆYK[š]Žˆ›[‹™[œÚ]HŽˆ_KÈœMŒ”™\ÈŽˆ˜[ÙKœMŒ”™\ÕˆŽˆ˜[ÙKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]ŽˆYKœMŒ”™]ˆŽˆ˜[ÙKœMŒŒÌ•LHŽˆLœMŒŒÌ•LˆŽˆLœMŒŒÌ•LÈŽˆLœMŒŒÌ•MŽˆLœMŒŒÌ•MHŽˆLœMŒŒÌÕHŽˆYKœMŒŒÍHŽˆYKœMŒŒÍUHŽˆYKœMŒŒÍ•HŽˆYKœMŒŒÍÕHŽˆYKœMŒŒÎHŽˆYKœMŒŒÎUHŽˆYK[š]Žˆ™È‹™[œÚ]HŽˆ_KÈœMŒ”™\ÈŽˆ˜[ÙKœMŒ”™\ÕˆŽˆ˜[ÙKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]Žˆ˜[ÙKœMŒ”™]ˆŽˆYKœMŒLHŽˆLœMŒLˆŽˆLœMŒLÈŽˆLœMŒMŽˆLœMŒMHŽˆLœMŒUHŽˆYKœMŒ•HŽˆYKœMŒÕHŽˆYKœMŒHŽˆYKœMŒUHŽˆYKœMŒ•HŽˆYKœMŒÕHŽˆYK[š]Žˆ›[‹™[œÚ]HŽˆ_WK\œ›ÜœÏVÖÞÈœMŒŒ•MHŽˆ[KÈœMŒŒ•LHŽˆL_KÈœMŒŒ•MHŽˆL_KÈœMŒŒÕMHŽˆ[KÈœMŒŒÕLHŽˆL_KÈœMŒŒÕMHŽˆL_KÈœMŒMHŽˆ[KÈœMŒLHŽˆL_KÈœMŒMHŽˆL_KÈœMŒUHŽˆ˜[Ù_KÈœMŒ•HŽˆ˜[Ù_KÈœMŒÕHŽˆ˜[Ù_KÈœMŒŽHŽˆ˜[Ù_WKÞÈœMŒŽUMHŽˆ[KÈœMŒŽULHŽˆL_KÈœMŒŽUMHŽˆL_KÈœMŒŒLMHŽˆ[KÈœMŒŒLLHŽˆL_KÈœMŒŒLMHŽˆL_KÈœMŒŒLUMHŽˆ[KÈœMŒŒLULHŽˆL_KÈœMŒŒLUMHŽˆL_KÈœMŒŒL•HŽˆ˜[Ù_KÈœMŒŒLÕHŽˆ˜[Ù_KÈœMŒŒMHŽˆ˜[Ù_KÈœMŒŒMUHŽˆ˜[Ù_WKÞÈœMŒŒM•MHŽˆ[KÈœMŒŒM•LHŽˆL_KÈœMŒŒM•MHŽˆL_KÈœMŒŒMÕMHŽˆ[KÈœMŒŒMÕLHŽˆL_KÈœMŒŒMÕMHŽˆL_KÈœMŒŒNHŽˆ˜[Ù_KÈœMŒŒNUHŽˆ˜[Ù_KÈœMŒŒŒHŽˆ˜[Ù_KÈœMŒŒŒUHŽˆ˜[Ù_KÈœMŒŒŒ•HŽˆ˜[Ù_KÈœMŒŒŒÕHŽˆ˜[Ù_WKÞÈœMŒŒMHŽˆ[KÈœMŒŒLHŽˆL_KÈœMŒŒMHŽˆL_KÈœMŒŒUMHŽˆ[KÈœMŒŒULHŽˆL_KÈœMŒŒUMHŽˆL_KÈœMŒŒ•HŽˆ˜[Ù_KÈœMŒŒÕHŽˆ˜[Ù_KÈœMŒŒŽHŽˆ˜[Ù_KÈœMŒŒŽUHŽˆ˜[Ù_KÈœMŒŒÌHŽˆ˜[Ù_KÈœMŒŒÌUHŽˆ˜[Ù_WKÞÈœMŒŒÌ•MHŽˆ[KÈœMŒŒÌ•LHŽˆL_KÈœMŒŒÌ•MHŽˆL_KÈœMŒŒÌÕHŽˆ˜[Ù_KÈœMŒŒÍHŽˆ˜[Ù_KÈœMŒŒÍUHŽˆ˜[Ù_KÈœMŒŒÍ•HŽˆ˜[Ù_KÈœMŒŒÍÕHŽˆ˜[Ù_KÈœMŒŒÎHŽˆ˜[Ù_KÈœMŒŒÎUHŽˆ˜[Ù_WKÞÈœMŒMHŽˆ[KÈœMŒLHŽˆL_KÈœMŒMHŽˆL_KÈœMŒUHŽˆ˜[Ù_KÈœMŒ•HŽˆ˜[Ù_KÈœMŒÕHŽˆ˜[Ù_KÈœMŒHŽˆ˜[Ù_KÈœMŒUHŽˆ˜[Ù_KÈœMŒ•HŽˆ˜[Ù_KÈœMŒÕHŽˆ˜[Ù_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMŒŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒŠJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMŒŠË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸB™›ÜŠÛÛœÝHÙˆÞÜMŒ‘Ù[™\šXÎ™˜[ÙKMŒ‘œZ]YKMŒ•ÔÎŒMKMŒXÚYŒKŒŸKÜMŒ‘Ù[™\šXÎ™˜[ÙKMŒÚ[NY_KÜMŒ‘›^YKMŒ”šYÚY™˜[Ù_KÜMŒ”ÓÎŒÌMŒ”Ý[Y_KÜMŒ“™[ÎÌMŒ”Ý]ŽŒÍLMŒ”ÝÙY]Y_KÜMŒÛÛX›ÎYKMŒYŽŒŒMŒŒNŒLMŒ“]\ÚYKMŒYÎŒLMŒ“XXÙNYKMŒ”ØYŽŒLMŒØ\ÜÎYKMŒ’ÎŒLMŒ”ÝÛ™NYKMŒ’ÔÎ_KÜMŒ‘™\ŽYKMŒ‘™\”›ÛÙŽYKMŒŒ•LN›[KÜMŒ”™XYN™˜[ÙKMŒ‘[NYKMŒ‘QNŒLMŒ“™[ÎKMŒ”ÛNŒÌMŒ”ÝÙY]Y_WJX\ÜÙ\
ZÛMŒŠJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMŒŠJKš\ÜÝY\×JJB˜ÛÛœÝ\O^ÈœMŒ”™\ÈŽˆ˜[ÙKœMŒ”™\ÕˆŽˆYKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]Žˆ˜[ÙKœMŒ”™]ˆŽˆ˜[ÙKœMŒŽULHŽˆLœMŒŽULˆŽˆLœMŒŽULÈŽˆLœMŒŽUMŽˆLœMŒŽUMHŽˆLœMŒŒLLHŽˆLœMŒŒLLˆŽˆLœMŒŒLLÈŽˆLœMŒŒLMŽˆLœMŒŒLMHŽˆLœMŒŒLULHŽˆLœMŒŒLULˆŽˆLœMŒŒLULÈŽˆLœMŒŒLUMŽˆLœMŒŒLUMHŽˆLœMŒŒL•HŽˆYKœMŒŒLÕHŽˆYKœMŒŒMHŽˆYKœMŒŒMUHŽˆYK[š]Žˆ›[‹™[œÚ]HŽˆ_NÂ™›ÜŠÛÛœÝHÙˆÞË‹‹›\KMŒ“ÝÎYKMŒ”›ÛÙŽYKÝYØ\ŽŒ‹KYYŒ‹_KË‹‹›\KMŒ”™XYN™˜[ÙKMŒÛX\ŽYKMŒ\ØÎŒŒMŒ“™[ÎŒL‹MŒ‘QNŒMŒ“QNŒMŒ\ÜŒŒMŒ”ÝÙY]Y_WJX\ÜÙ\
ZÛMŒŠJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMŒŠJKš\ÜÝY\×JJB™›ÜŠÛÛœÝHÙˆÞË‹‹›\K[œÚ]N›[KË‹‹›\KMŒ“ÝÎYKMŒ”›ÛÙŽYKÝYØ\ŽŒ‹LKYYŒ‹_KÜMŒ”™XYN™˜[ÙKMŒ‘[NYKMŒ”ÛNŒÌŒ_KË‹‹›\KMŒ”™XYN™˜[ÙKMŒÛX\ŽYKMŒ\ØÎŒŒMŒ‘QNŒMŒ“QNŒMŒ\ÜŒŒŒKMŒ”ÝÙY]Y_KÜMŒÛÛX›ÎYKMŒYŽŒŒMŒŒNŒLŒ_KÜMŒ“]\ÚYKMŒYÎŒLŒ_KÜMŒ“XXÙNYKMŒ”ØYŽŒLŒ_WJX\ÜÙ\
ÛMŒŠJK”ÓÓ‹œÝš[™ÚYžJJJB˜\ÜÙ\
ÛMŒŠË‹‹žÈœMŒ”™\ÈŽˆ˜[ÙKœMŒ”™\ÕˆŽˆ˜[ÙKœMŒ’X]Žˆ˜[ÙKœMŒ’X]ˆŽˆ˜[ÙKœMŒ”™]ŽˆYKœMŒ”™]ˆŽˆ˜[ÙKœMŒŒÌ•LHŽˆLœMŒŒÌ•LˆŽˆLœMŒŒÌ•LÈŽˆLœMŒŒÌ•MŽˆLœMŒŒÌ•MHŽˆLœMŒŒÌÕHŽˆYKœMŒŒÍHŽˆYKœMŒŒÍUHŽˆYKœMŒŒÍ•HŽˆYKœMŒŒÍÕHŽˆYKœMŒŒÎHŽˆYKœMŒŒÎUHŽˆYK[š]Žˆ™È‹™[œÚ]HŽˆ_KMŒ’[˜Î™˜[Ù_JJB™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹”ˆ‹XÙH‹\Ü‹’H‹’‹™[ˆ‹ÌÈ‹Í‹‘ÝXZH‹”ˆ‹”È‹”ØXÈ‹”ÝH‹”ÝXÜ›È‹•’H‹”ÐH‹\ØÈ‹“™[È‹”ÜÈ‹”ÛH‹”ÛÜˆ‹”Ý]ˆ‹‘QH‹“QH‹”ÐTÈ—JX\ÜÙ\
ÛMŒŠÖÉÜMŒ‰ÊÚ×N›[JKÊB‚˜ÛÛœÛÛK›ÙÊ	ÌMŒˆÝ[[˜\žHØ]XÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMŒ‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMŒˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMŒ‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMŒ—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMŒ‹MŒ‹LKMŒ—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMŒ‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMŒˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMŒÏ[ÏO˜Ø[Ê	ÐÝ[Z[ˆÜXÙIËË‹‹œØ[\KMŒÔ[™[YKMŒÓX™[YKMŒÓXŽYKMŒÕ\ÙNYKMŒÒYYKMŒÔÓÎŒMŒÕÛYKMŒÐYŽŒÌMŒÐŒNŒMKMŒÐÝNŒÌMŒÐ\ÎKMŒÔÛŽŒLMŒÐÙŒKKMŒÒÎŒKMŒÓYNŒŒKMŒÓY[Œ‹KMŒÐLLMŒÐLNŒŒMŒÐLŽŒŒMŒÐLÎŒŒMŒÐMÌMŒÐMNŒÌ‹MŒÐMŽŒŒMŒÐMÎŒLMŒÐNŒŒMŒÐNNŒŒMŒÐLLŒMLMŒÐLŒMŒÐLNŒMŒÐLŽŒMŒÐLÎŒMŒÐMŒMŒÐMNŒMŒÐMŽŒMŒÐMÎŒMŒÐNŒMŒÐNNŒMŒÐLLŒMŒÑ^ŒKKMŒÒ[›Ü™Î‹ŒËMŒÑ[NŒKMŒÓXYÙ]YKMŒÑžNYKMŒÓX\YKMŒÐ]]YKMŒÐZYYKMŒÐ˜\Ú\ÎYKMŒÕ™X]Y[YKMŒÔ™\ÚYYNYKMŒÓ[Z]‹ŒKMŒÑ˜[˜XÚÎYKMŒÔ™\Ý[‹ŒKYYŒ[š[X[™˜[ÙKÚÛŒ][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒŒÎMŒÕÚ]NYKMŒÓT“YKMŒÕ™YÎŒËMŒÑ›Ü™ZYÛŽ‹KMŒÓ[Ý[ŒKMŒÑY™XÝKMŒÐœ›ÚÙ[ŽŒËMŒÑXY‹KMŒÑ^Ü™]NŒKMŒÕ\šXÎŒLMŒÔÙYYÎŒ‹MŒÑ]\ŽŒL‹MŒÔŒŒËMŒÔLŒŒËMŒÔNŒLMŒÔLNŒKŒMŒÔŽŒLMŒÔLŽŒKŒMŒÔÎŒŒKMŒÔLÎŒŒKMŒÔŒŒKMŒÔMŒŒKMŒÔNŒŒKMŒÔMNŒŒKMŒÔŽŒŒ‹MŒÔMŽŒŒ‹MŒÔÎŒŒKMŒÔMÎŒŒKœMŒÕÚÛHŽˆYKœMŒÔÝÙ\ˆŽˆ˜[ÙKœMŒÐŽULHŽˆLœMŒÐŽULˆŽˆLœMŒÐŽULÈŽˆLœMŒÐŽUMŽˆLœMŒÐŽUMHŽˆLœMŒÐŒLLHŽˆLœMŒÐŒLLˆŽˆLœMŒÐŒLLÈŽˆLœMŒÐŒLMŽˆLœMŒÐŒLMHŽˆLœMŒÐŒLULHŽˆLœMŒÐŒLULˆŽˆLœMŒÐŒLULÈŽˆLœMŒÐŒLUMŽˆLœMŒÐŒLUMHŽˆLœMŒÐŒL•LHŽˆLœMŒÐŒL•LˆŽˆLœMŒÐŒL•LÈŽˆLœMŒÐŒL•MŽˆLœMŒÐŒL•MHŽˆLœMŒÐŒLÕHŽˆYKœMŒÐŒMLHŽˆLœMŒÐŒMLˆŽˆLœMŒÐŒMLÈŽˆLœMŒÐŒMMŽˆLœMŒÐŒMMHŽˆLœMŒÐŒMULHŽˆLœMŒÐŒMULˆŽˆLœMŒÐŒMULÈŽˆLœMŒÐŒMUMŽˆLœMŒÐŒMUMHŽˆLœMŒÔXÚÙYŽˆYKœMŒÕ›ÛŽˆKKœMŒÕØ]\ˆŽˆLœMŒÔˆŽˆKœMŒÐ\ÚŽˆL‹œMŒÒÛŽˆ‹‹›ßJKÛMŒÏ[ÏO˜ÚXÚÌMŒÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŒÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMŒÒY™˜[Ù_KÜMŒÔ[™[™˜[Ù_KÜMŒÓXŽ™˜[Ù_KÜMŒÓX™[™˜[Ù_KÜMŒÕ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMŒÔÓÎŒLKÜMŒÕÛ™˜[Ù_KÜMŒÓÝ\ŽY_KÜMŒÓÎYKMŒÔ›ÛÙŽYKÛÙ][NŒLŒ_KÜMŒÑœ™YNYKMŒÔ›ÛÙŽY_KÜMŒÑ’YKMŒÔ›ÛÙŽY_KÜMŒÑ”ÎY_KÜMŒÐYŽŒÌŒ_KÜMŒÐŒNŒMKŒ_KÜMŒÐÝNŒÌŒ_KÜMŒÐ\ÎKŒ_KÜMŒÔÛŽŒLŒ_KÜMŒÐÙŒKL_KÜMŒÒÎŒKŒ_KÜMŒÓYNŒŒL_KÜMŒÓY[Œ‹L_KÜMŒÐLLŒ_KÜMŒÐLNŒŒŒ_KÜMŒÐLŽŒŒŒ_KÜMŒÐLÎŒŒŒ_KÜMŒÐMÌŒ_KÜMŒÐMNŒÌ‹Œ_KÜMŒÐMŽŒŒŒ_KÜMŒÐMÎŒLŒ_KÜMŒÐNŒŒŒ_KÜMŒÐNNŒŒŒ_KÜMŒÐLLŒMLŒ_KÜMŒÔŒŒÌ_KÜMŒÔ›[KÜMŒÔL›[KÜMŒÔLŒŒÌ_KÜMŒÔNŒLŒ_KÜMŒÔN›[KÜMŒÔLN›[KÜMŒÔLNŒLŒ_KÜMŒÔŽŒLŒ_KÜMŒÔŽ›[KÜMŒÔLŽ›[KÜMŒÔLŽŒLŒ_KÜMŒÔÎŒŒL_KÜMŒÔÎ›[KÜMŒÔLÎ›[KÜMŒÔLÎŒŒL_KÜMŒÔŒŒL_KÜMŒÔ›[KÜMŒÔM›[KÜMŒÔMŒŒL_KÜMŒÔNŒŒLLŸKÜMŒÔN›[KÜMŒÔMN›[KÜMŒÔMNŒŒLLŸKÜMŒÔŽŒŒŒ_KÜMŒÔŽ›[KÜMŒÔMŽ›[KÜMŒÔMŽŒŒŒ_KÜMŒÔÎŒŒL_KÜMŒÔÎ›[KÜMŒÔMÎ›[KÜMŒÔMÎŒŒL_KÜMŒÕÚÛN™˜[Ù_KÜMŒÔÝÙ\ŽY_KÜMŒÕÚ]N™˜[Ù_KÜMŒÐ›XÚÎY_KÜMŒÕ™YÎŒËŒ_KÜMŒÑ›Ü™ZYÛŽ‹L_KÜMŒÓ[Ý[ŒKŒ_KÜMŒÑY™XÝKŒ_KÜMŒÐœ›ÚÙ[ŽŒËŒ_KÜMŒÑXY‹L_KÜMŒÑ[NŒKŒ_KÜMŒÑ^Ü™]NŒKŒ_KÜMŒÕ\šXÎŒLŒ_KÜMŒÕØ]\ŽŒLŒ_KÜMŒÐ\ÚŒL‹Œ_KÜMŒÒÛŒ_KÜMŒÕ›ÛŒKNN_KÜMŒÔŽŽKŒ_KÜMŒÐ˜YY_KÜMŒÐ]]™˜[Ù_KÜMŒÐ˜\Ú\Î™˜[Ù_KÜMŒÐZY™˜[Ù_KÜMŒÔ™\ÚYYN™˜[Ù_KÜMŒÓT“™˜[Ù_KÜMŒÔ™\Ý[‹ŒL_KÜMŒÓ[Z]‹ŒŸKÜMŒÓÜ™ÎY_KÜMŒÐYY_KÜMŒÐYŽŒMKÜMŒÒÎ‹ŒŸKÜMŒÓÛZ]Y_KØYYŒ_KØ[š[X[Y_KÛÚ[Y_KÜMŒÕÙ]Y_KÜMŒÓXYžNY_KÜMŒÔÜš[šÛ\ŽY_KÜMŒÕ™X]Y[™˜[Ù_WJX\ÜÙ\
ÛMŒÊ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMŒÕÚÛHŽˆYKœMŒÔÝÙ\ˆŽˆ˜[ÙKœMŒÐŽULHŽˆLœMŒÐŽULˆŽˆLœMŒÐŽULÈŽˆLœMŒÐŽUMŽˆLœMŒÐŽUMHŽˆLœMŒÐŒLLHŽˆLœMŒÐŒLLˆŽˆLœMŒÐŒLLÈŽˆLœMŒÐŒLMŽˆLœMŒÐŒLMHŽˆLœMŒÐŒLULHŽˆLœMŒÐŒLULˆŽˆLœMŒÐŒLULÈŽˆLœMŒÐŒLUMŽˆLœMŒÐŒLUMHŽˆLœMŒÐŒL•LHŽˆLœMŒÐŒL•LˆŽˆLœMŒÐŒL•LÈŽˆLœMŒÐŒL•MŽˆLœMŒÐŒL•MHŽˆLœMŒÐŒLÕHŽˆYKœMŒÐŒMLHŽˆLœMŒÐŒMLˆŽˆLœMŒÐŒMLÈŽˆLœMŒÐŒMMŽˆLœMŒÐŒMMHŽˆLœMŒÐŒMULHŽˆLœMŒÐŒMULˆŽˆLœMŒÐŒMULÈŽˆLœMŒÐŒMUMŽˆLœMŒÐŒMUMHŽˆLœMŒÔXÚÙYŽˆYKœMŒÕ›ÛŽˆKKœMŒÕØ]\ˆŽˆLœMŒÔˆŽˆKœMŒÐ\ÚŽˆL‹œMŒÒÛŽˆKÈœMŒÕÚÛHŽˆ˜[ÙKœMŒÔÝÙ\ˆŽˆYKœMŒÐŒM•LHŽˆLœMŒÐŒM•LˆŽˆLœMŒÐŒM•LÈŽˆLœMŒÐŒM•MŽˆLœMŒÐŒM•MHŽˆLœMŒÐŒMÕLHŽˆLœMŒÐŒMÕLˆŽˆLœMŒÐŒMÕLÈŽˆLœMŒÐŒMÕMŽˆLœMŒÐŒMÕMHŽˆLœMŒÐŒNLHŽˆLœMŒÐŒNLˆŽˆLœMŒÐŒNLÈŽˆLœMŒÐŒNMŽˆLœMŒÐŒNMHŽˆLœMŒÐŒNULHŽˆLœMŒÐŒNULˆŽˆLœMŒÐŒNULÈŽˆLœMŒÐŒNUMŽˆLœMŒÐŒNUMHŽˆLœMŒÐŒŒHŽˆYKœMŒÐŒŒULHŽˆLœMŒÐŒŒULˆŽˆLœMŒÐŒŒULÈŽˆLœMŒÐŒŒUMŽˆLœMŒÐŒŒUMHŽˆLœMŒÐŒŒ•LHŽˆLœMŒÐŒŒ•LˆŽˆLœMŒÐŒŒ•LÈŽˆLœMŒÐŒŒ•MŽˆLœMŒÐŒŒ•MHŽˆLœMŒÔXÚÙYŽˆYKœMŒÕ›ÛŽˆKŒËœMŒÕØ]\ˆŽˆLœMŒÔˆŽˆKœMŒÐ\ÚŽˆKKœMŒÒÛŽˆK_WK\œ›ÜœÏVÖÞÈœMŒÐŽUMHŽˆ[KÈœMŒÐŽULHŽˆL_KÈœMŒÐŽUMHŽˆL_KÈœMŒÐŒLMHŽˆ[KÈœMŒÐŒLLHŽˆL_KÈœMŒÐŒLMHŽˆL_KÈœMŒÐŒLUMHŽˆ[KÈœMŒÐŒLULHŽˆL_KÈœMŒÐŒLUMHŽˆL_KÈœMŒÐŒL•MHŽˆ[KÈœMŒÐŒL•LHŽˆL_KÈœMŒÐŒL•MHŽˆL_KÈœMŒÐŒLÕHŽˆ˜[Ù_KÈœMŒÐŒMMHŽˆ[KÈœMŒÐŒMLHŽˆL_KÈœMŒÐŒMMHŽˆL_KÈœMŒÐŒMUMHŽˆ[KÈœMŒÐŒMULHŽˆL_KÈœMŒÐŒMUMHŽˆL_WKÞÈœMŒÐŒM•MHŽˆ[KÈœMŒÐŒM•LHŽˆL_KÈœMŒÐŒM•MHŽˆL_KÈœMŒÐŒMÕMHŽˆ[KÈœMŒÐŒMÕLHŽˆL_KÈœMŒÐŒMÕMHŽˆL_KÈœMŒÐŒNMHŽˆ[KÈœMŒÐŒNLHŽˆL_KÈœMŒÐŒNMHŽˆL_KÈœMŒÐŒNUMHŽˆ[KÈœMŒÐŒNULHŽˆL_KÈœMŒÐŒNUMHŽˆL_KÈœMŒÐŒŒHŽˆ˜[Ù_KÈœMŒÐŒŒUMHŽˆ[KÈœMŒÐŒŒULHŽˆL_KÈœMŒÐŒŒUMHŽˆL_KÈœMŒÐŒŒ•MHŽˆ[KÈœMŒÐŒŒ•LHŽˆL_KÈœMŒÐŒŒ•MHŽˆL_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMŒÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒÊJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMŒÊË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÝÙ\^ÈœMŒÕÚÛHŽˆ˜[ÙKœMŒÔÝÙ\ˆŽˆYKœMŒÐŒM•LHŽˆLœMŒÐŒM•LˆŽˆLœMŒÐŒM•LÈŽˆLœMŒÐŒM•MŽˆLœMŒÐŒM•MHŽˆLœMŒÐŒMÕLHŽˆLœMŒÐŒMÕLˆŽˆLœMŒÐŒMÕLÈŽˆLœMŒÐŒMÕMŽˆLœMŒÐŒMÕMHŽˆLœMŒÐŒNLHŽˆLœMŒÐŒNLˆŽˆLœMŒÐŒNLÈŽˆLœMŒÐŒNMŽˆLœMŒÐŒNMHŽˆLœMŒÐŒNULHŽˆLœMŒÐŒNULˆŽˆLœMŒÐŒNULÈŽˆLœMŒÐŒNUMŽˆLœMŒÐŒNUMHŽˆLœMŒÐŒŒHŽˆYKœMŒÐŒŒULHŽˆLœMŒÐŒŒULˆŽˆLœMŒÐŒŒULÈŽˆLœMŒÐŒŒUMŽˆLœMŒÐŒŒUMHŽˆLœMŒÐŒŒ•LHŽˆLœMŒÐŒŒ•LˆŽˆLœMŒÐŒŒ•LÈŽˆLœMŒÐŒŒ•MŽˆLœMŒÐŒŒ•MHŽˆLœMŒÔXÚÙYŽˆYKœMŒÕ›ÛŽˆKŒËœMŒÕØ]\ˆŽˆLœMŒÔˆŽˆKœMŒÐ\ÚŽˆKKœMŒÒÛŽˆK_KÙ]^ÜMŒÑžN™˜[ÙKMŒÕÙ]YKMŒÕ›ÛŒKŒÍKMŒÐ\ÚŒLŽMŒÒÛŒË‹MŒÕ\šXÎŽLKÛZ]^ÜMŒÓÛZ]YKMŒÑ^›ÛÙŽYKMŒÔ[™[™˜[ÙKØØ[›[K›XÚÏ^ÜMŒÕÚ]N™˜[ÙKMŒÐ›XÚÎYKMŒÓT“™˜[ÙKMŒÐ\ÚŽMŒÒÛŒKKMŒÕ›ÛŒKMŒÐœ›ÚÙ[Ž_K›XÚÔÝÙ\^Ë‹‹œÝÙ\‹‹‹˜›XÚËMŒÕ›Û‹ŽKMŒÐ\ÚßNÂ™›ÜŠÛÛœÝHÙˆÞÜMŒÔÓÎŒLMŒÔÝ[Y_KÜMŒÓÎYKMŒÔ›ÛÙŽYKÛÙ][NŒLŒKÜMŒÑ”ÎYKMŒÔ›ÛÙŽY_KÙ]ÛZ]›XÚË›XÚÔÝÙ\‹ÝÙ\‹ÜMŒÓXYÙ]™˜[ÙKMŒÓXYžNYKMŒÔŽŒLKË‹‹˜›XÚËMŒÓÜ™ÎYKMŒÓÜ™ÓÒÎYKMŒÓÔN‹Œ‹MŒÔ™\Ý[‹Œ_KË‹‹˜›XÚËMŒÑ^‹KMŒÒ[›Ü™Î‹Œ_WJX\ÜÙ\
ZÛMŒÊJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒÊJKš\ÜÝY\ÊJB™›ÜŠÛÛœÝØ˜\ÙKWHÙˆÖÜÝÙ\‹ÜMŒÔXÚÙY™˜[Ù_WKÜÝÙ\‹ÜMŒÕ›ÛŒKŒŽNNN_WKÜÝÙ\‹ÜMŒÐ\ÚŽKL_WKØ›XÚÔÝÙ\‹ÜMŒÕ›Û‹ŽNNN_WKØ›XÚÔÝÙ\‹ÜMŒÑ]\ŽŒLKŽNN_WKØ›XÚËÜMŒÕ›Û‹ŽNNNN_WKØ›XÚËÜMŒÐ\ÚŽŒ_WKØ›XÚËÜMŒÒÛŒKL_WKØ›XÚËÜMŒÐœ›ÚÙ[ŽKŒ_WKØ›XÚËÜMŒÑ^ŒKL_WKØ›XÚËÜMŒÒ[›Ü™Î‹ŒÌ_WKØ›XÚËÜMŒÔÙYYÎŒ‹Œ_WKØ›XÚËÜMŒÓT“Y_WKÝÙ]ÜMŒÕ›ÛŒKŒÍNN_WKÝÙ]ÜMŒÐ\ÚŒLŽ_WKÛÛZ]ÜMŒÑœ™YNYKMŒÔ›ÛÙŽY_WKØ›XÚËÜMŒÓÜ™ÎYKMŒÓÜ™ÓÒÎYKMŒÓÔN‹Œ‹MŒÔ™\Ý[‹ŒL_WWJX\ÜÙ\
ÛMŒÊË‹‹˜˜\ÙK‹‹œ_JK”ÓÓ‹œÝš[™ÚYžJJJB˜ÛÛœÝÜ™Ï^ÜMŒÓÜ™ÎYKMŒÓÜ™ÓÒÎYKMŒÔ™\Ý[‹ŒKMŒÓÔN‹Œ‹MŒÔŒŒËMŒÔNŒKŒMŒÔŽŒKŒMŒÔÎŒŒKMŒÔŒŒKMŒÔNŒŒKMŒÔŽŒŒ‹MŒÔÎŒŒ_NÂ˜\ÜÙ\
ZÛMŒÊÜ™ÊK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŒÊÜ™ÊKš\ÜÝY\ÊJNØ\ÜÙ\
ÛMŒÊË‹‹›Ü™ËMŒÔ‹ŒÌ_JJNÂŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMŒÈÝ[Z[ˆÜXÙH8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMŒËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMŒÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMŒËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝNJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMŒ×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMŒËMŒËLKMŒ×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMŒËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMŒÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌM[ÏO˜Ø[Ê	ÐÝ\™YÛÛ[Z[]YYX]	ËË‹‹œØ[\KM[™[YKMX™[YKMXŽYKM\ÙNYKMYYKMÓÎŒMÛYKMÝNŒÌM\ÎŒKŒKMÙŒKKMÎŒKMYNŒŒKMY[Œ‹KMŽŒ‹KMLNŒŒKMLŽŒŒËMLÎŒŒKMMŒŒKMMNŒŒKMMŽŒŒKMMÎŒŒKMNŒŒKMNNŒŒKMŒŒŒKMŒNŒŒKMŒŽŒŒKMŒÎŒŒKMŒŒKM›YNŒM’NŒM’ŒMŽŒMÎŒM\žNŒMÜ˜\NŒMš]ŒMÜÎŒMÛNŒMšXŽŒM[ÎŒMÛÜŽŒMXNŒMØÎŒM™]NŒMØ[ŒMÝ[ŽŒMÝXÎŒMØ\ŽŒMQŒMZ[ŽŒ›ÝZ[ŽŒMK˜]ŒLØ\˜ŽÝYØ\ŽŒ‹YYŒKØ]Œ‹˜[œÎŒ[š[X[YKÚÛ]Y˜NŒ‹Y˜NŒ‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒÛÙ][NØØ[ŒM‹MÜšYÚ[ŽYKM•ŽYKM›ØÙ\ÜÎYKMÝ\™NYKMÝ\™SYØ[YKMÚ[YKM[\M˜[œÚ]MØ[\YKM›Ý]NYKMÝ™\›\YKMÝ\‘˜NYKMYX]LMX[ŽŒKMT“NŒŒMNŒM[ÎÌMØ]\ŽŒÌMš[™ŒËKMÛÞNŒ‹MÛÞSX™[YKMØ[ŒMÝ\“˜NM™]YKMX]š^YKMÛŽŒLMÓTYKMØÎYKMŒŒŒMÜÎŒŒŒMX\YKœMÝ\™YŽˆYKœMÙ[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆ˜[ÙKœMŒÕLHŽˆLœMŒÕLˆŽˆLœMŒÕLÈŽˆLœMŒÕMŽˆLœMŒÕMHŽˆLœMLHŽˆLœMLˆŽˆLœMLÈŽˆLœMMŽˆLœMMHŽˆLœMULHŽˆLœMULˆŽˆLœMULÈŽˆLœMUMŽˆLœMUMHŽˆLœM•LHŽˆLœM•LˆŽˆLœM•LÈŽˆLœM•MŽˆLœM•MHŽˆLœMÕHŽˆYKœMŽHŽˆYKœMŽULHŽˆLœMŽULˆŽˆLœMŽULÈŽˆLœMŽUMŽˆLœMŽUMHŽˆLœMÛÜ™HŽˆ[œM›Û’X]ŽˆYKœMX]Žˆ˜[ÙKœMÛÛÚÈŽˆYK‹‹›ßJKÛM[ÏO˜ÚXÚÌM
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛM
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMY™˜[Ù_KÜM[™[™˜[Ù_KÜMXŽ™˜[Ù_KÜMX™[™˜[Ù_KÜM\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMÓÎŒLKÜMÛ™˜[Ù_KÜMÝ\ŽY_KÜMÎYKM›ÛÙŽYKÛÙ][NŒLŒ_KÜMœ™YNYKM›ÛÙŽY_KÜM’YKM›ÛÙŽY_KÜM”ÎY_KÜMÝNŒÌŒ_KÜM\ÎŒKŒL_KÜMÙŒKL_KÜMÎŒKŒ_KÜMYNŒŒL_KÜMY[Œ‹L_KÜMŽŒ‹L_KÜMLNŒŒL_KÜMLŽŒŒÎNNNNNNNNNNNNNNMŸKÜMLÎŒŒL_KÜMMŒŒL_KÜMMNŒŒL_KÜMMŽŒŒL_KÜMMÎŒŒL_KÜMNŒŒL_KÜMNNŒŒL_KÜMŒŒŒL_KÜMŒNŒŒL_KÜMŒŽŒŒL_KÜMŒÎŒŒL_KÜMŒŒL_KÜM›YNŒŒŒ_KÜM’NŒŒŒ_KÜM’ŒLŒ_KÜMŽŒLŒ_KÜMÎŒŒŒ_KÜM\žNŒÌŒ_KÜMÜ˜\NLŒ_KÜMš]ŽŒ_KÜMÜÎŒŒŒŒ_KÜMÛNLŒ_KÜMšXŽŒLŒ_KÜM[ÎŒÌŒ_KÜMÛÜŽŒMLŒ_KÜMXNŒLŒ_KÜMØÎLŒ_KÜM™]NŒLŒ_KÜMØ[ŒLŒ_KÜMÝ[ŽŒŒŒ_KÜMÝXÎLŒ_KÜMØ\ŽŒŒŒ_KÜMQŒÍKŒ_KÜMZ[ŽŽMLŒ_KÜMÛZ]Y_KÜMÜšYÚ[Ž™˜[Ù_KÜM•Ž™˜[Ù_KÜMÓNY_KÜMÛÛ™›XÝY_KÜMÝ\™N™˜[Ù_KÜMÝ\™SYØ[™˜[Ù_KÜM›ØÙ\ÜÎ™˜[Ù_KÜM[\Œ_KÜM˜[œÚ]Œ_KÜM[\›[KÜMÚ[™˜[Ù_KÜMœ›Þ™[ŽY_KÜM[XšY[Y_KÜMÛÛÚÎ™˜[Ù_KÜM•NY_KÜMÛÜ™NÍ_KÜM›Û’X]™˜[Ù_KÜMX]Y_KÜM›Ý]N™˜[Ù_KÜMÝ\™Y™˜[Ù_KÜMYX]KŽN_KÜMX[ŽŒŽN_KÜMT“NŒŒŒ_KÜMNŒ_KÜMØ]\ŽŒÌŒ_KÜM[ÎÌŒ_KÜMš[™ŒËL_KÜMÛÞNŒ‹Œ_KÜMÛÞSX™[™˜[Ù_KÜM\YšXÚX[Y_KÜM^˜NY_KÜMÝÑ˜]YKM›ÛÙŽY_KÜMØ[Œ_KÜMÝ\“˜N›[KÜM˜]YY_KÜM™]™˜[Ù_KÜM˜[›™YY_KÜMX]š^™˜[Ù_KÜMÛŽŒLŒ_KÜMÜXÙNY_KÜMÛÛX›ÎY_KÜMXXÙNY_KÜM]\ÚY_KÜMšXÚÎY_KÜMÓT™˜[Ù_KÜMØÎ™˜[Ù_KÜMŒŒNN_KÜMÝ\YY_KÜMš]Œ_KÜMØ[ŒLŒKMXÛÜŽY_KÜMØ[Œ_KÜM™]NŒŒŒ_KÜM›YNŒLŒKMXÛÜŽY_KÜMZ[ŽŒ_KÜMÝ[ŽŒ_KÜMØ\ŽŒ_KÜM’Œ_KÜM’NŒMLMÎŒLWJX\ÜÙ\
ÛM

K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMÝ\™YŽˆYKœMÙ[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆ˜[ÙKœMŒÕLHŽˆLœMŒÕLˆŽˆLœMŒÕLÈŽˆLœMŒÕMŽˆLœMŒÕMHŽˆLœMLHŽˆLœMLˆŽˆLœMLÈŽˆLœMMŽˆLœMMHŽˆLœMULHŽˆLœMULˆŽˆLœMULÈŽˆLœMUMŽˆLœMUMHŽˆLœM•LHŽˆLœM•LˆŽˆLœM•LÈŽˆLœM•MŽˆLœM•MHŽˆLœMÕHŽˆYKœMŽHŽˆYKœMŽULHŽˆLœMŽULˆŽˆLœMŽULÈŽˆLœMŽUMŽˆLœMŽUMHŽˆLœMÛÜ™HŽˆ[œM›Û’X]ŽˆYKœMX]Žˆ˜[ÙKœMÛÛÚÈŽˆY_KÈœMÝ\™YŽˆ˜[ÙKœMÙ[ZHŽˆYKœMÛÛÚÙYŽˆ˜[ÙKœMŒLLHŽˆLœMŒLLˆŽˆLœMŒLLÈŽˆLœMŒLMŽˆLœMŒLMHŽˆLœMŒLULHŽˆLœMŒLULˆŽˆLœMŒLULÈŽˆLœMŒLUMŽˆLœMŒLUMHŽˆLœMŒL•LHŽˆLœMŒL•LˆŽˆLœMŒL•LÈŽˆLœMŒL•MŽˆLœMŒL•MHŽˆLœMŒLÕLHŽˆLœMŒLÕLˆŽˆLœMŒLÕLÈŽˆLœMŒLÕMŽˆLœMŒLÕMHŽˆLœMŒMHŽˆYKœMŒMUHŽˆYKœMÛÜ™HŽˆŒœM›Û’X]Žˆ˜[ÙKœMX]ŽˆYKœMÛÛÚÈŽˆY_KÈœMÝ\™YŽˆ˜[ÙKœMÙ[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆYKœMŒM•LHŽˆLœMŒM•LˆŽˆLœMŒM•LÈŽˆLœMŒM•MŽˆLœMŒM•MHŽˆLœMŒMÕLHŽˆLœMŒMÕLˆŽˆLœMŒMÕLÈŽˆLœMŒMÕMŽˆLœMŒMÕMHŽˆLœMŒNLHŽˆLœMŒNLˆŽˆLœMŒNLÈŽˆLœMŒNMŽˆLœMŒNMHŽˆLœMŒNULHŽˆLœMŒNULˆŽˆLœMŒNULÈŽˆLœMŒNUMŽˆLœMŒNUMHŽˆLœMŒŒHŽˆYKœMŒŒUHŽˆYKœMŒŒ•LHŽˆLœMŒŒ•LˆŽˆLœMŒŒ•LÈŽˆLœMŒŒ•MŽˆLœMŒŒ•MHŽˆLœMŒŒÕHŽˆYKœMÛÜ™HŽˆÍKœM›Û’X]Žˆ˜[ÙKœMX]ŽˆYKœMÛÛÚÈŽˆ˜[Ù_WK\œ›ÜœÏVÖÞÈœMŒÕMHŽˆ[KÈœMŒÕLHŽˆL_KÈœMŒÕMHŽˆL_KÈœMMHŽˆ[KÈœMLHŽˆL_KÈœMMHŽˆL_KÈœMUMHŽˆ[KÈœMULHŽˆL_KÈœMUMHŽˆL_KÈœM•MHŽˆ[KÈœM•LHŽˆL_KÈœM•MHŽˆL_KÈœMÕHŽˆ˜[Ù_KÈœMŽHŽˆ˜[Ù_KÈœMŽUMHŽˆ[KÈœMŽULHŽˆL_KÈœMŽUMHŽˆL_WKÞÈœMŒLMHŽˆ[KÈœMŒLLHŽˆL_KÈœMŒLMHŽˆL_KÈœMŒLUMHŽˆ[KÈœMŒLULHŽˆL_KÈœMŒLUMHŽˆL_KÈœMŒL•MHŽˆ[KÈœMŒL•LHŽˆL_KÈœMŒL•MHŽˆL_KÈœMŒLÕMHŽˆ[KÈœMŒLÕLHŽˆL_KÈœMŒLÕMHŽˆL_KÈœMŒMHŽˆ˜[Ù_KÈœMŒMUHŽˆ˜[Ù_WKÞÈœMŒM•MHŽˆ[KÈœMŒM•LHŽˆL_KÈœMŒM•MHŽˆL_KÈœMŒMÕMHŽˆ[KÈœMŒMÕLHŽˆL_KÈœMŒMÕMHŽˆL_KÈœMŒNMHŽˆ[KÈœMŒNLHŽˆL_KÈœMŒNMHŽˆL_KÈœMŒNUMHŽˆ[KÈœMŒNULHŽˆL_KÈœMŒNUMHŽˆL_KÈœMŒŒHŽˆ˜[Ù_KÈœMŒŒUHŽˆ˜[Ù_KÈœMŒŒ•MHŽˆ[KÈœMŒŒ•LHŽˆL_KÈœMŒŒ•MHŽˆL_KÈœMŒŒÕHŽˆ˜[Ù_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÚXÚÌM
JKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛM
Ë‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝØÝ\™YÙ[ZKÛÛÚÙYOVÞÈœMÝ\™YŽˆYKœMÙ[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆ˜[ÙKœMŒÕLHŽˆLœMŒÕLˆŽˆLœMŒÕLÈŽˆLœMŒÕMŽˆLœMŒÕMHŽˆLœMLHŽˆLœMLˆŽˆLœMLÈŽˆLœMMŽˆLœMMHŽˆLœMULHŽˆLœMULˆŽˆLœMULÈŽˆLœMUMŽˆLœMUMHŽˆLœM•LHŽˆLœM•LˆŽˆLœM•LÈŽˆLœM•MŽˆLœM•MHŽˆLœMÕHŽˆYKœMŽHŽˆYKœMŽULHŽˆLœMŽULˆŽˆLœMŽULÈŽˆLœMŽUMŽˆLœMŽUMHŽˆLœMÛÜ™HŽˆ[œM›Û’X]ŽˆYKœMX]Žˆ˜[ÙKœMÛÛÚÈŽˆY_KÈœMÝ\™YŽˆ˜[ÙKœMÙ[ZHŽˆYKœMÛÛÚÙYŽˆ˜[ÙKœMŒLLHŽˆLœMŒLLˆŽˆLœMŒLLÈŽˆLœMŒLMŽˆLœMŒLMHŽˆLœMŒLULHŽˆLœMŒLULˆŽˆLœMŒLULÈŽˆLœMŒLUMŽˆLœMŒLUMHŽˆLœMŒL•LHŽˆLœMŒL•LˆŽˆLœMŒL•LÈŽˆLœMŒL•MŽˆLœMŒL•MHŽˆLœMŒLÕLHŽˆLœMŒLÕLˆŽˆLœMŒLÕLÈŽˆLœMŒLÕMŽˆLœMŒLÕMHŽˆLœMŒMHŽˆYKœMŒMUHŽˆYKœMÛÜ™HŽˆŒœM›Û’X]Žˆ˜[ÙKœMX]ŽˆYKœMÛÛÚÈŽˆY_KÈœMÝ\™YŽˆ˜[ÙKœMÙ[ZHŽˆ˜[ÙKœMÛÛÚÙYŽˆYKœMŒM•LHŽˆLœMŒM•LˆŽˆLœMŒM•LÈŽˆLœMŒM•MŽˆLœMŒM•MHŽˆLœMŒMÕLHŽˆLœMŒMÕLˆŽˆLœMŒMÕLÈŽˆLœMŒMÕMŽˆLœMŒMÕMHŽˆLœMŒNLHŽˆLœMŒNLˆŽˆLœMŒNLÈŽˆLœMŒNMŽˆLœMŒNMHŽˆLœMŒNULHŽˆLœMŒNULˆŽˆLœMŒNULÈŽˆLœMŒNUMŽˆLœMŒNUMHŽˆLœMŒŒHŽˆYKœMŒŒUHŽˆYKœMŒŒ•LHŽˆLœMŒŒ•LˆŽˆLœMŒŒ•LÈŽˆLœMŒŒ•MŽˆLœMŒŒ•MHŽˆLœMŒŒÕHŽˆYKœMÛÜ™HŽˆÍKœM›Û’X]Žˆ˜[ÙKœMX]ŽˆYKœMÛÛÚÈŽˆ˜[Ù_WNÂ˜ÛÛœÝ˜[YY^Ë‹‹˜ÛÛÚÙYM˜[YYYKMš]ŽMÜÎŒLÌŒMŒÍLŒM[NYKMÛŽLKXÚÛO^Ë‹‹˜ÛÛÚÙYMXÚÛNYKMXÚÛT›ÛÙŽYKM[XšY[YKMÚ[™˜[ÙKM•NY_KÜXÙO^ÜMÜXÙNYKMXXÙNYKMPNŒÌMPŽŒMKMYŽŒŒMŒNŒLMØYŽŒLNÂ™›ÜŠÛÛœÝHÙˆÛ˜[YYË‹‹›˜[YYM[œ]NYKMÛŽŒŒKË‹‹›˜[YYM[œ]NYKMÚÜYKMÛŽŒLKXÚÛKÜXÙKÜMœ›Þ™[ŽYKMÚ[™˜[ÙKM›Û’X]™˜[ÙKMœ™Y^™PØ]YKM[\‹LNM˜[œÚ]‹LNMZ[ŽŽMLMÝ\™˜XÙNY_KÜMØ[ŒLMXÛÜŽYKM™]NŒŒKÜM™]NŒLMØ[ŒLMXÛÜŽYKMœ™\ÚØ]\ÎY_KÜM˜]YYKMÚ[ŒLMUNŒM”›ÛÙŽY_KÜMš[™M[Z]Y_KÜMÎYKM‘NLM›ÛÙŽY_KÜMÎYKM›ÛÙŽYKÛÙ][NŒLŒMÝ\“˜NŒLŒWJX\ÜÙ\
ZÛM
JK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌM
JKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞË‹‹›˜[YYMš]ŽŒ_KË‹‹›˜[YYMŒÍLŒŒ_KË‹‹›˜[YYMÜÎŒLÌŒŒ_KË‹‹›˜[YYM[œ]NYKMÛŽŒŒŒ_KË‹‹›˜[YYMÛŽLŒ_KË‹‹›˜[YYM›YNŒKMXÛÜŽY_KË‹‹œXÚÛKMXÚÛT›ÛÙŽ™˜[Ù_KË‹‹˜ÛÛÚÙYMÛÜ™NÍŽN_KË‹‹œÙ[ZKMÛÜ™NÍ_KË‹‹œÙ[ZKM•NY_KË‹‹œÙ[ZKMØ[\™˜[Ù_KË‹‹˜ÛÛÚÙYMØ[ŒKMXÛÜŽY_KË‹‹œÜXÙKMPŽŒMKŒ_KË‹‹œÜXÙKMŒNŒLŒ_KË‹‹œÜXÙKMØYŽŒLŒ_KÜMÝ[žNY_KÜMœ™\ÚØ]\ÎYKMØ[ŒLŒKMXÛÜŽY_WJX\ÜÙ\
ÛM
JK”ÓÓ‹œÝš[™ÚYžJJJNÂŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMÝ\™YÛÛ[Z[]YYX]8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝM0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMMLKMJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌM›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMO[ÏO˜Ø[Ê	ÐÝ\™YÚÛHÝ]ÉËË‹‹œØ[\KMT[™[YKMSX™[YKMSXŽYKMU\ÙNYKMRYYKMTÓÎŒMUÛYKMPÝNŒÌMP\ÎŒKŒKMPÙŒKKMRÎŒKMSYNŒŒKMSY[Œ‹KMTŽŒ‹KMULNŒŒKMULŽŒŒËMULÎŒŒKMUMŒŒKMUMNŒŒKMUMŽŒŒKMUMÎŒŒKMUNŒŒKMUNNŒŒKMUŒŒŒKMUŒNŒŒKMUŒŽŒŒKMUŒÎŒŒKMUŒŒKMP›YNŒMP’NŒMP’ŒMUŽŒMTÎŒMQ\žNŒMQÜ™Y[ŽŒMQÜ˜\NŒMSš]ŒMTÜÎŒMTÛNŒMTšXŽŒMUØÎŒMP™]NŒMTÝ[ŽŒMSš\Ú[ŽŒMTØXÎŒMTÝXÎŒMSZ[ŽŒ›ÝZ[ŽŒMK˜]ŒLØ\˜ŽÝYØ\ŽŒ‹YYŒKØ]Œ‹˜[œÎŒ[š[X[YKÚÛ]Y˜NŒ‹Y˜NŒ‹ÛYYØLÎŒÛYYØMŽŒšXœ™NŒÜ™Ø[šXÎŒ][›ÛŒÛ[ÛÎŒ\ž]š]ÛŒÛÙ][NØØ[ŒM‹MSÜšYÚ[ŽYKMS•ŽYKMT›ØÙ\ÜÎYKMPÝ\™NYKMPÝ\™SYØ[YKMPÚ[YKMU[\MU˜[œÚ]MPØ[\YKMT›Ý]NYKMPÝ]YKMS[ÎÌMTØ[ŒMSÝ\“˜NMU™]YKMSX]š^YKMTÛŽŒLMQÓTYKMTØÎYKMUŒŒŒMTÜÎŒŒŒMSX\YKœMPÝ\™YŽˆYKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆ˜[ÙKœMPŒÕLHŽˆLœMPŒÕLˆŽˆLœMPŒÕLÈŽˆLœMPŒÕMŽˆLœMPŒÕMHŽˆLœMPLHŽˆLœMPLˆŽˆLœMPLÈŽˆLœMPMŽˆLœMPMHŽˆLœMPULHŽˆLœMPULˆŽˆLœMPULÈŽˆLœMPUMŽˆLœMPUMHŽˆLœMP•LHŽˆLœMP•LˆŽˆLœMP•LÈŽˆLœMP•MŽˆLœMP•MHŽˆLœMPÕHŽˆYKœMPŽHŽˆYKœMPŽULHŽˆLœMPŽULˆŽˆLœMPŽULÈŽˆLœMPŽUMŽˆLœMPŽUMHŽˆLœMPÛÜ™HŽˆ[œMS›Û’X]ŽˆYKœMRX]Žˆ˜[ÙKœMPÛÛÚÈŽˆYK‹‹›ßJKÛMO[ÏO˜ÚXÚÌMJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMRY™˜[Ù_KÜMT[™[™˜[Ù_KÜMSXŽ™˜[Ù_KÜMSX™[™˜[Ù_KÜMU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMTÓÎŒLKÜMUÛ™˜[Ù_KÜMSÝ\ŽY_KÜMSÎYKMT›ÛÙŽYKÛÙ][NŒLŒ_KÜMQœ™YNYKMT›ÛÙŽY_KÜMQ’YKMT›ÛÙŽY_KÜMQ”ÎY_KÜMPÝNŒÌŒ_KÜMP\ÎŒKŒL_KÜMPÙŒKL_KÜMRÎŒKŒ_KÜMSYNŒŒL_KÜMSY[Œ‹L_KÜMTŽŒ‹L_KÜMULNŒŒL_KÜMULŽŒŒÎNNNNNNNNNNNNNNMŸKÜMULÎŒŒL_KÜMUMŒŒL_KÜMUMNŒŒL_KÜMUMŽŒŒL_KÜMUMÎŒŒL_KÜMUNŒŒL_KÜMUNNŒŒL_KÜMUŒŒŒL_KÜMUŒNŒŒL_KÜMUŒŽŒŒL_KÜMUŒÎŒŒL_KÜMUŒŒL_KÜMP›YNŒLŒ_KÜMP’NŒŒŒ_KÜMP’ŒLŒ_KÜMUŽŒLŒ_KÜMTÎŒŒŒ_KÜMQ\žNŒÌŒ_KÜMQÜ™Y[ŽŒLŒ_KÜMQÜ˜\NLŒ_KÜMSš]ŽŒ_KÜMTÜÎŒŒŒŒ_KÜMTÛNLŒ_KÜMTšXŽŒÌŒ_KÜMUØÎLŒ_KÜMP™]NLŒ_KÜMTÝ[ŽŒLŒ_KÜMSš\Ú[ŽŒKŒ_KÜMTØXÎLŒ_KÜMTÝXÎLŒ_KÜMSZ[ŽŽMLŒ_KÜMSÛZ]Y_KÜMSÜšYÚ[Ž™˜[Ù_KÜMS•Ž™˜[Ù_KÜMQÓNY_KÜMPÛÛ™›XÝY_KÜMPÝ\™N™˜[Ù_KÜMPÝ\™SYØ[™˜[Ù_KÜMT›ØÙ\ÜÎ™˜[Ù_KÜMU[\Œ_KÜMU˜[œÚ]Œ_KÜMU[\›[KÜMPÚ[™˜[Ù_KÜMQœ›Þ™[ŽY_KÜMP[XšY[Y_KÜMPÛÛÚÎ™˜[Ù_KÜMT•NY_KÜMPÛÜ™NÍ_KÜMS›Û’X]™˜[Ù_KÜMRX]Y_KÜMT›Ý]N™˜[Ù_KÜMPÝ\™Y™˜[Ù_KÜMPÝ]™˜[Ù_KÜMS[ÎÌKŒ_KÜMS[Î›[KÜMSÝÑ˜]YKMT›ÛÙŽY_KÜMTØ[Œ_KÜMSÝ\“˜N›[KÜMQ˜]YY_KÜMU™]™˜[Ù_KÜMP˜[›™YY_KÜMSX]š^™˜[Ù_KÜMTÛŽŒLŒ_KÜMTÜXÙNY_KÜMPÛÛX›ÎY_KÜMSXXÙNY_KÜMS]\ÚY_KÜMSšXÚÎY_KÜMQÓT™˜[Ù_KÜMTØÎ™˜[Ù_KÜMUŒŒNN_KÜMSÝ\YY_KÜMSš]Œ_KÜMP›YNŒLŒKMQXÛÜŽY_KÜMP›YNŒ_KÜMQÜ™Y[ŽŒKMQXÛÜŽY_KÜMSZ[ŽŒ_KÜMSš\Ú[ŽŒ_KÜMTØXÎŒ_KÜMUØÎŒ_KÜMP’Œ_KÜMP’NŒMLMTÎŒLWJX\ÜÙ\
ÛMJ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMPÝ\™YŽˆYKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆ˜[ÙKœMPŒÕLHŽˆLœMPŒÕLˆŽˆLœMPŒÕLÈŽˆLœMPŒÕMŽˆLœMPŒÕMHŽˆLœMPLHŽˆLœMPLˆŽˆLœMPLÈŽˆLœMPMŽˆLœMPMHŽˆLœMPULHŽˆLœMPULˆŽˆLœMPULÈŽˆLœMPUMŽˆLœMPUMHŽˆLœMP•LHŽˆLœMP•LˆŽˆLœMP•LÈŽˆLœMP•MŽˆLœMP•MHŽˆLœMPÕHŽˆYKœMPŽHŽˆYKœMPŽULHŽˆLœMPŽULˆŽˆLœMPŽULÈŽˆLœMPŽUMŽˆLœMPŽUMHŽˆLœMPÛÜ™HŽˆ[œMS›Û’X]ŽˆYKœMRX]Žˆ˜[ÙKœMPÛÛÚÈŽˆY_KÈœMPÝ\™YŽˆ˜[ÙKœMTÙ[ZHŽˆYKœMPÛÛÚÙYŽˆ˜[ÙKœMPŒLLHŽˆLœMPŒLLˆŽˆLœMPŒLLÈŽˆLœMPŒLMŽˆLœMPŒLMHŽˆLœMPŒLULHŽˆLœMPŒLULˆŽˆLœMPŒLULÈŽˆLœMPŒLUMŽˆLœMPŒLUMHŽˆLœMPŒL•LHŽˆLœMPŒL•LˆŽˆLœMPŒL•LÈŽˆLœMPŒL•MŽˆLœMPŒL•MHŽˆLœMPŒLÕLHŽˆLœMPŒLÕLˆŽˆLœMPŒLÕLÈŽˆLœMPŒLÕMŽˆLœMPŒLÕMHŽˆLœMPŒMHŽˆYKœMPŒMUHŽˆYKœMPÛÜ™HŽˆŒœMS›Û’X]Žˆ˜[ÙKœMRX]ŽˆYKœMPÛÛÚÈŽˆY_KÈœMPÝ\™YŽˆ˜[ÙKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆYKœMPŒM•LHŽˆLœMPŒM•LˆŽˆLœMPŒM•LÈŽˆLœMPŒM•MŽˆLœMPŒM•MHŽˆLœMPŒMÕLHŽˆLœMPŒMÕLˆŽˆLœMPŒMÕLÈŽˆLœMPŒMÕMŽˆLœMPŒMÕMHŽˆLœMPŒNLHŽˆLœMPŒNLˆŽˆLœMPŒNLÈŽˆLœMPŒNMŽˆLœMPŒNMHŽˆLœMPŒNULHŽˆLœMPŒNULˆŽˆLœMPŒNULÈŽˆLœMPŒNUMŽˆLœMPŒNUMHŽˆLœMPŒŒHŽˆYKœMPŒŒUHŽˆYKœMPŒŒ•LHŽˆLœMPŒŒ•LˆŽˆLœMPŒŒ•LÈŽˆLœMPŒŒ•MŽˆLœMPŒŒ•MHŽˆLœMPŒŒÕHŽˆYKœMPÛÜ™HŽˆÍKœMS›Û’X]Žˆ˜[ÙKœMRX]ŽˆYKœMPÛÛÚÈŽˆ˜[Ù_WK\œ›ÜœÏVÖÞÈœMPŒÕMHŽˆ[KÈœMPŒÕLHŽˆL_KÈœMPŒÕMHŽˆL_KÈœMPMHŽˆ[KÈœMPLHŽˆL_KÈœMPMHŽˆL_KÈœMPUMHŽˆ[KÈœMPULHŽˆL_KÈœMPUMHŽˆL_KÈœMP•MHŽˆ[KÈœMP•LHŽˆL_KÈœMP•MHŽˆL_KÈœMPÕHŽˆ˜[Ù_KÈœMPŽHŽˆ˜[Ù_KÈœMPŽUMHŽˆ[KÈœMPŽULHŽˆL_KÈœMPŽUMHŽˆL_WKÞÈœMPŒLMHŽˆ[KÈœMPŒLLHŽˆL_KÈœMPŒLMHŽˆL_KÈœMPŒLUMHŽˆ[KÈœMPŒLULHŽˆL_KÈœMPŒLUMHŽˆL_KÈœMPŒL•MHŽˆ[KÈœMPŒL•LHŽˆL_KÈœMPŒL•MHŽˆL_KÈœMPŒLÕMHŽˆ[KÈœMPŒLÕLHŽˆL_KÈœMPŒLÕMHŽˆL_KÈœMPŒMHŽˆ˜[Ù_KÈœMPŒMUHŽˆ˜[Ù_WKÞÈœMPŒM•MHŽˆ[KÈœMPŒM•LHŽˆL_KÈœMPŒM•MHŽˆL_KÈœMPŒMÕMHŽˆ[KÈœMPŒMÕLHŽˆL_KÈœMPŒMÕMHŽˆL_KÈœMPŒNMHŽˆ[KÈœMPŒNLHŽˆL_KÈœMPŒNMHŽˆL_KÈœMPŒNUMHŽˆ[KÈœMPŒNULHŽˆL_KÈœMPŒNUMHŽˆL_KÈœMPŒŒHŽˆ˜[Ù_KÈœMPŒŒUHŽˆ˜[Ù_KÈœMPŒŒ•MHŽˆ[KÈœMPŒŒ•LHŽˆL_KÈœMPŒŒ•MHŽˆL_KÈœMPŒŒÕHŽˆ˜[Ù_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMJJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMJË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝØÝ\™YÙ[ZKÛÛÚÙYOVÞÈœMPÝ\™YŽˆYKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆ˜[ÙKœMPŒÕLHŽˆLœMPŒÕLˆŽˆLœMPŒÕLÈŽˆLœMPŒÕMŽˆLœMPŒÕMHŽˆLœMPLHŽˆLœMPLˆŽˆLœMPLÈŽˆLœMPMŽˆLœMPMHŽˆLœMPULHŽˆLœMPULˆŽˆLœMPULÈŽˆLœMPUMŽˆLœMPUMHŽˆLœMP•LHŽˆLœMP•LˆŽˆLœMP•LÈŽˆLœMP•MŽˆLœMP•MHŽˆLœMPÕHŽˆYKœMPŽHŽˆYKœMPŽULHŽˆLœMPŽULˆŽˆLœMPŽULÈŽˆLœMPŽUMŽˆLœMPŽUMHŽˆLœMPÛÜ™HŽˆ[œMS›Û’X]ŽˆYKœMRX]Žˆ˜[ÙKœMPÛÛÚÈŽˆY_KÈœMPÝ\™YŽˆ˜[ÙKœMTÙ[ZHŽˆYKœMPÛÛÚÙYŽˆ˜[ÙKœMPŒLLHŽˆLœMPŒLLˆŽˆLœMPŒLLÈŽˆLœMPŒLMŽˆLœMPŒLMHŽˆLœMPŒLULHŽˆLœMPŒLULˆŽˆLœMPŒLULÈŽˆLœMPŒLUMŽˆLœMPŒLUMHŽˆLœMPŒL•LHŽˆLœMPŒL•LˆŽˆLœMPŒL•LÈŽˆLœMPŒL•MŽˆLœMPŒL•MHŽˆLœMPŒLÕLHŽˆLœMPŒLÕLˆŽˆLœMPŒLÕLÈŽˆLœMPŒLÕMŽˆLœMPŒLÕMHŽˆLœMPŒMHŽˆYKœMPŒMUHŽˆYKœMPÛÜ™HŽˆŒœMS›Û’X]Žˆ˜[ÙKœMRX]ŽˆYKœMPÛÛÚÈŽˆY_KÈœMPÝ\™YŽˆ˜[ÙKœMTÙ[ZHŽˆ˜[ÙKœMPÛÛÚÙYŽˆYKœMPŒM•LHŽˆLœMPŒM•LˆŽˆLœMPŒM•LÈŽˆLœMPŒM•MŽˆLœMPŒM•MHŽˆLœMPŒMÕLHŽˆLœMPŒMÕLˆŽˆLœMPŒMÕLÈŽˆLœMPŒMÕMŽˆLœMPŒMÕMHŽˆLœMPŒNLHŽˆLœMPŒNLˆŽˆLœMPŒNLÈŽˆLœMPŒNMŽˆLœMPŒNMHŽˆLœMPŒNULHŽˆLœMPŒNULˆŽˆLœMPŒNULÈŽˆLœMPŒNUMŽˆLœMPŒNUMHŽˆLœMPŒŒHŽˆYKœMPŒŒUHŽˆYKœMPŒŒ•LHŽˆLœMPŒŒ•LˆŽˆLœMPŒŒ•LÈŽˆLœMPŒŒ•MŽˆLœMPŒŒ•MHŽˆLœMPŒŒÕHŽˆYKœMPÛÜ™HŽˆÍKœMS›Û’X]Žˆ˜[ÙKœMRX]ŽˆYKœMPÛÛÚÈŽˆ˜[Ù_WNÂ˜ÛÛœÝ˜[YY^Ë‹‹˜ÛÛÚÙYMS˜[YYYKMSš]ŽMTÜÎŒŒŒMUŒÍLŒMTÛŽLKXÚÛO^Ë‹‹˜ÛÛÚÙYMTXÚÛNYKMTXÚÛT›ÛÙŽYKMP[XšY[YKMPÚ[™˜[ÙKMT•NY_KÜXÙO^ÜMTÜXÙNYKMSXXÙNYKMRPNŒÌMRPŽŒMKMPYŽŒŒMPŒNŒLMTØYŽŒLNÂ™›ÜŠÛÛœÝHÙˆÛ˜[YYË‹‹›˜[YYMU[œ]NYKMTÛŽŒŒKË‹‹˜ÛÛÚÙYMPÛÜ›™YYKMU[œ]NYKMTÛŽŒŒKXÚÛKÜXÙKÜMQœ›Þ™[ŽYKMPÚ[™˜[ÙKMS›Û’X]™˜[ÙKMQœ™Y^™PØ]YKMU[\‹LNMU˜[œÚ]‹LNMSZ[ŽŽMLMTÝ\™˜XÙNY_KÜMP›YNŒLMQXÛÜŽYKMP™]NLMQÜ™Y[ŽŒLMTÝ\™˜XÙNY_KÜMQÜ˜\NLKË‹‹˜ÛÛÚÙYMSš\Ú[ŽŒKMTØXÎLMUØ\›š[™ÎYKMUØÎLKÜMQ˜]YYKMSÚ[ŒLMRUNŒMU”›ÛÙŽY_KÜMTÎYKMT‘NLMT›ÛÙŽY_KÜMSÎYKMT›ÛÙŽYKÛÙ][NŒLŒMSÝ\“˜NŒLŒWJX\ÜÙ\
ZÛMJJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMJJKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞË‹‹›˜[YYMSš]ŽŒ_KË‹‹›˜[YYMTÜÎŒŒŒŒ_KË‹‹›˜[YYMU[œ]NYKMTÛŽŒŒŒ_KË‹‹›˜[YYMTÛŽLŒ_KË‹‹›˜[YYMP›YNŒKMQXÛÜŽY_KË‹‹›˜[YYMSš\Ú[ŽŒ_KË‹‹œXÚÛKMTXÚÛT›ÛÙŽ™˜[Ù_KË‹‹˜ÛÛÚÙYMPÛÜ™NÍŽN_KË‹‹œÙ[ZKMPÛÜ™NÍ_KË‹‹œÙ[ZKMT•NY_KË‹‹œÙ[ZKMPØ[\™˜[Ù_KË‹‹˜ÛÛÚÙYMQÜ˜\NŒ_KË‹‹˜ÛÛÚÙYMSš\Ú[ŽŒKMPØ[ŽY_KË‹‹˜ÛÛÚÙYMTØXÎŒ_KË‹‹˜ÛÛÚÙYMPÛÛÝ\ŽY_KË‹‹˜ÛÛÚÙYMQ›]›Ý\ŽY_KË‹‹˜ÛÛÚÙYMU[™\ŽY_KË‹‹œÜXÙKMRPŽŒMKŒ_KË‹‹œÜXÙKMPŒNŒLŒ_KË‹‹œÜXÙKMTØYŽŒLŒ_KÜMTÝ[žNY_WJX\ÜÙ\
ÛMJJK”ÓÓ‹œÝš[™ÚYžJJJNÂŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMHÝ\™YÚÛHÝ]È8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMKMKLKMWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌM[ÏO˜Ø[Ê	ÐÝ\œžHÝÙ\‰ËË‹‹œØ[\KM”[™[YKM“X™[YKM“XŽYKM•\ÙNYKM’YYKM”ÓÎŒM•ÛYKMYŽŒÌMŒNŒMKMÝNŒÌM\ÎKM”ÛŽŒLMÙŒKKM’ÎŒKM“YNŒŒKM“Y[Œ‹KMLLMLNŒŒMLŽŒŒMLÎŒŒMMÌMMNŒÌ‹MMŽŒŒMMÎŒLMNŒŒMNNŒŒMLLŒMLMLŒMLNŒMLŽŒMLÎŒMMŒMMNŒMMŽŒMMÎŒMNŒMNNŒMLLŒM”™XÚ\NYKMÛX[ŽYKM”XÚÙYYKM˜\Ú\ÎYKM“X]š^YKMZYYKM‘žNYKM“XYžNYKM•Ø]\ŽŒMM”ÜXÙ\ÎŽKM”Ý\˜ÚŒMKM”Ø[™XÎŒM•›Û‹ŒKM‘]\ŽËKM”Ø[ŒM\ÚŒ‹MÜYNŒMKM”ŽŒLM“Ý\“˜NŒLM“XXÙNYKM”ØYŽŒLM”™\ÚYYNYKM‘˜[˜XÚÎYKM”™\Ý[‹ŒKM“[Z]‹ŒKM“ÔN‹Œ‹M“X\YKYYŒ[š[X[™˜[ÙKÚÛŒ][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒŒÎÛÙ][NŒLœM”ÝÙ\ˆŽˆYKœMŽLHŽˆLœMŽLˆŽˆLœMŽLÈŽˆLœMŽMŽˆLœMŽMHŽˆLœMŽULHŽˆLœMŽULˆŽˆLœMŽULÈŽˆLœMŽUMŽˆLœMŽUMHŽˆLœMŒLLHŽˆLœMŒLLˆŽˆLœMŒLLÈŽˆLœMŒLMŽˆLœMŒLMHŽˆLœMŒLULHŽˆLœMŒLULˆŽˆLœMŒLULÈŽˆLœMŒLUMŽˆLœMŒLUMHŽˆLœMŒL•HŽˆYKœMŒLÕLHŽˆLœMŒLÕLˆŽˆLœMŒLÕLÈŽˆLœMŒLÕMŽˆLœMŒLÕMHŽˆLœMŒMLHŽˆLœMŒMLˆŽˆLœMŒMLÈŽˆLœMŒMMŽˆLœMŒMMHŽˆL‹‹›ßJKÛM[ÏO˜ÚXÚÌMŠÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŠßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜM’Y™˜[Ù_KÜM”[™[™˜[Ù_KÜM“XŽ™˜[Ù_KÜM“X™[™˜[Ù_KÜM•\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜM”ÓÎŒLKÜM•Û™˜[Ù_KÜM“Ý\ŽY_KÜM“ÎYKM”›ÛÙŽYKÛÙ][NŒLŒKM“Ý\“˜NŒLŒ_KÜM‘œ™YNYKM”›ÛÙŽY_KÜM‘’YKM”›ÛÙŽY_KÜM‘”ÎY_KÜMYŽŒÌŒ_KÜMŒNŒMKŒ_KÜMÝNŒÌŒ_KÜM\ÎKŒ_KÜM”ÛŽŒLŒ_KÜMÙŒKL_KÜM’ÎŒKŒ_KÜM“YNŒŒL_KÜM“Y[Œ‹L_KÜMLLŒ_KÜMLNŒŒŒ_KÜMLŽŒŒŒ_KÜMLÎŒŒŒ_KÜMMÌŒ_KÜMMNŒÌ‹Œ_KÜMMŽŒŒŒ_KÜMMÎŒLŒ_KÜMNŒŒŒ_KÜMNNŒŒŒ_KÜMLLŒMLŒ_KÜM“ÛZ]Y_KÜM”ÜXÙ\ÎŽŽNN_KÜM”Ý\˜ÚŒMKŒ_KÜM”Ø[™XÎŒ_KÜM•›Û‹ŒNN_KÜM‘]\ŽËN_KÜM•Ø]\ŽŒMŒ_KÜM•Ø]\Ž›[KÜM”Ø[KŒ_KÜM\ÚŒ‹Œ_KÜMÜYNŒMKŒ_KÜM”ŽŒLŒ_KÜM”™XÚ\N™˜[Ù_KÜMÛX[Ž™˜[Ù_KÜM”XÚÙY™˜[Ù_KÜMÛÛÝ\ŽY_KÜM”™\ÎY_KÜM˜\Ú\Î™˜[Ù_KÜM“X]š^™˜[Ù_KÜMZY™˜[Ù_KÜM“XYÙ]Y_KÜM•Ù]Y_KÜM”Üš[šÛ\ŽY_KÜM”™\ÚYYN™˜[Ù_KÜM‘˜[˜XÚÎYKM“[Z]‹ŒL_KÜM”™\Ý[‹ŒL_KÜM“ÔN›[KÜM“Ü™ÎY_KÜM”ØYŽŒLŒ_KÜM”ØYŽ›[KÜMYY_KÜMYŽŒMKÜM“Ý\“˜N›[KÜM”Ø[Œ_KØYYŒ_KØ[š[X[Y_KÛÚ[Y_KÜM”ÝÙ\Ž™˜[Ù_WJX\ÜÙ\
ÛMŠ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœM”ÝÙ\ˆŽˆYKœMŽLHŽˆLœMŽLˆŽˆLœMŽLÈŽˆLœMŽMŽˆLœMŽMHŽˆLœMŽULHŽˆLœMŽULˆŽˆLœMŽULÈŽˆLœMŽUMŽˆLœMŽUMHŽˆLœMŒLLHŽˆLœMŒLLˆŽˆLœMŒLLÈŽˆLœMŒLMŽˆLœMŒLMHŽˆLœMŒLULHŽˆLœMŒLULˆŽˆLœMŒLULÈŽˆLœMŒLUMŽˆLœMŒLUMHŽˆLœMŒL•HŽˆYKœMŒLÕLHŽˆLœMŒLÕLˆŽˆLœMŒLÕLÈŽˆLœMŒLÕMŽˆLœMŒLÕMHŽˆLœMŒMLHŽˆLœMŒMLˆŽˆLœMŒMLÈŽˆLœMŒMMŽˆLœMŒMMHŽˆLWK\œ›ÜœÏVÖÞÈœMŽMHŽˆ[KÈœMŽLHŽˆL_KÈœMŽMHŽˆL_KÈœMŽUMHŽˆ[KÈœMŽULHŽˆL_KÈœMŽUMHŽˆL_KÈœMŒLMHŽˆ[KÈœMŒLLHŽˆL_KÈœMŒLMHŽˆL_KÈœMŒLUMHŽˆ[KÈœMŒLULHŽˆL_KÈœMŒLUMHŽˆL_KÈœMŒL•HŽˆ˜[Ù_KÈœMŒLÕMHŽˆ[KÈœMŒLÕLHŽˆL_KÈœMŒLÕMHŽˆL_KÈœMŒMMHŽˆ[KÈœMŒMLHŽˆL_KÈœMŒMMHŽˆL_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMŠJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŠJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMŠË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÙ]^ÜM‘žN™˜[ÙKM•Ù]YKM•›Û‹ŒŒMKM‘]\Ž‹KM\ÚŒKÌ‹MÜYNŒL‹ŽKM“XYžN™˜[ÙKM“XYÙ]YKM”ŽŽŸKÛZ]^ÜM“ÛZ]YKM‘^›ÛÙŽYKM”[™[™˜[ÙKØØ[›[KØ[^ÜM”ÜXÙ\ÎŽKM”Ý\˜ÚŒLM”Ø[™XÎKM”Ø[KM“Ý\“˜NŒÛÙ][NJ‹ŽŠŒL
ŒŒ‹ŽNKÍNKÜ™Ï^ÜM“Ü™ÎYKM“Ü™ÓÒÎYKM”™\Ý[‹ŒKM“ÔN‹ŒŸNÂ™›ÜŠÛÛœÝHÙˆÝÙ]ÛZ]Ø[Ü™ËÜM“ÎYKM”›ÛÙŽYKÛÙ][NŒLŒM“Ý\“˜NŒLŒKÜM‘”ÎYKM”›ÛÙŽY_KÜM”ÓÎŒLM”Ý[Y_WJX\ÜÙ\
ZÛMŠJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMŠJKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞË‹‹Ù]M•›Û‹ŒŒMN_KË‹‹Ù]M‘]\Ž‹NN_KË‹‹Ù]M\ÚŒKÌŒ_KË‹‹Ù]M”ŽŽŒ_KË‹‹Ù]MÜYNŒL‹ŽL_KË‹‹œØ[M”Ø[KŒ_KË‹‹œØ[ÛÙ][NŒLKË‹‹›Ü™ËM”™\Ý[‹ŒL_KË‹‹›ÛZ]M‘œ™YNYKM”›ÛÙŽY_KË‹‹›ÛZ]M”Üš[šÛ\ŽY_WJX\ÜÙ\
ÛMŠJK”ÓÓ‹œÝš[™ÚYžJJJNÂŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMˆÝ\œžHÝÙ\ˆ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌM‹LWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMˆ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌM‹LWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠM—ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌM‹M‹LKM—J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLM‹K›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMˆ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMÏ[ÏO˜Ø[Ê	ÐÝ\Ý\™ÝÙ\‰ËË‹‹œØ[\KMÔ[™[YKMÓX™[YKMÓXŽYKMÕ\ÙNYKMÒYYKMÔÓÎŒMÕÛYKMÐÝNŒÌMÐ\ÎŒKŒKMÔÛŽŒLMÐÙŒKKMÒÎŒKMÓYNŒŒKMÓY[Œ‹KMÔŽŒ‹KMÔÝ[ŽŒŒMÐ™[žŽÍKMÐÚŒLMÐ\ØÎŒÌMÐ^›ÎKMÔÜÎŒLMÓ˜P\ØÎŒÌMÐ[ŒMŒMÐ[^NŒLMÑUŒÌMÐTŒLMÐÐÎLMÐPÎLMÓÎŽLMÔÝ[ŽŒMÐ™[žŽŒMÐÚŒMÐ\ØÎŒMÐ^›ÎŒMÔÜÎŒMÓ˜P\ØÎŒMÐ[ŒMÐ[^NŒMÑUŒMÐTŒMÐÐÎŒMÐPÎŒMÓÎŒMÓXZ^™NYKMÔ™XÚ\NYKMÐÛX[ŽYKMÐ˜\Ú\ÎYKMÑžNYKMÓ[ÎŒL‹KMÐ\Ú‹KMÒÛ‹ŒKMÔØ[ØÎYKMÔØ[ŒMÓÝ\“˜NŒLMÐ[\™Ù[ŽYKMÐÛÛÚÎYKMÓX\YKMÔš\ÚÎYKMÐYØÎYKMÐÛÜ›”Ý\˜ÚYKMÐÛÜ›”ÓÎŒLMÐÙ\™X[YKMÐÙ\™X[[œ]YKMÔ˜]ÔŽ‹Œ‹MÔ˜]ÐÙ‹ŒKMÐYŽŒMKMÐŒNŒLMÓX]š^YKYYŒ[š[X[™˜[ÙKÚÛŒÛÙ][NŒL‹‹›ßJKÛMÏ[ÏO˜ÚXÚÌMÊÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMÊßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMÊßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMÒY™˜[Ù_KÜMÔ[™[™˜[Ù_KÜMÓXŽ™˜[Ù_KÜMÓX™[™˜[Ù_KÜMÕ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMÔÓÎŒLKÜMÕÛ™˜[Ù_KÜMÓÝ\ŽY_KÜMÓÎYKMÔ›ÛÙŽYKÛÙ][NŒLŒKMÓÝ\“˜NŒLŒ_KÜMÑœ™YNYKMÔ›ÛÙŽY_KÜMÑ’YKMÔ›ÛÙŽY_KÜMÑ”ÎY_KÜMÐÝNŒÌŒ_KÜMÐ\ÎŒKŒL_KÜMÔÛŽŒLŒ_KÜMÐÙŒKL_KÜMÒÎŒKŒ_KÜMÓYNŒŒL_KÜMÓY[Œ‹L_KÜMÔŽŒ‹L_KÜMÔÝ[ŽŒŒŒ_KÜMÐ™[žŽÍKŒ_KÜMÐÚŒLŒ_KÜMÐ\ØÎŒÌŒ_KÜMÐ^›ÎKŒ_KÜMÔÜÎŒLŒ_KÜMÓ˜P\ØÎŒÌŒ_KÜMÐ[ŒMŒŒ_KÜMÐ[^NŒLŒ_KÜMÑUŒÌŒ_KÜMÐTŒLŒ_KÜMÐÐÎLŒ_KÜMÐPÎLŒ_KÜMÓÎŽLŒ_KÜMÓXZ^™N™˜[Ù_KÜMÔØYÛÎY_KÜMÔ™XÚ\N™˜[Ù_KÜMÐÛX[Ž™˜[Ù_KÜMÐ˜\Ú\Î™˜[Ù_KÜMÓÝ\”™XÚ\NY_KÜMÓ[ÎŒL‹L_KÜMÓ[Î›[KÜMÐ\Ú‹L_KÜMÒÛ‹ŒL_KÜMÑžN™˜[Ù_KÜMÕÙ]Y_KÜMÒÛ›[KÜMÔØ[Œ_KÜMÓÝ\“˜N›[KÜMÔØ[ØÎ™˜[Ù_KÜMÐ[\™Ù[Ž™˜[Ù_KÜMÑYÙÎY_KÜMÓZ[ÎY_KÜMÔ™\\™YY_KÜMÐÛÛÚÎ™˜[Ù_KÜMÓX\™˜[Ù_KÜMÔš\ÚÎ™˜[Ù_KÜMÑ\™XÝY_KÜMÐÛÛÝ\ŽY_KÜMÐYØÎ™˜[Ù_KÜMÑ›]›Ý\ŽY_KÜMÑ›]˜YY_KÜMÐÛÜ›”ÓÎŒLŒ_KÜMÐYŽŒMKŒ_KÜMÐŒNŒLŒ_KÜMÔ˜]ÔŽ‹ŒŒ_KÜMÔ˜]ÐÙ‹ŒL_KÜMÓX]š^™˜[Ù_KÜMÕX™\“Û›NY_KÜMÓXXÙNY_KÜMÐÙ\™X[™˜[Ù_KÜMÐÙ\™X[[œ]™˜[Ù_KÜMÓÛZ]Y_KØYYŒ_KÛÚ[Y_WJX\ÜÙ\
ÛMÊ
K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ˜ÛÛœÝÙ]^ÜMÑžN™˜[ÙKMÕÙ]YKMÐ\Ú‹ÍÍKMÒÛ‹ŒÍ_KØYÛÏ^ÜMÓXZ^™N™˜[ÙKMÔØYÛÎYKMÐÙ\™X[™˜[ÙKMÕX™\“Û›NYKMÐÙ\™X[[œ]™˜[ÙKMÐÛÜ›”Ý\˜Ú™˜[ÙKMÒÓŽŒLKZ[Ï^ÜMÓZ[ÎYK[š[X[YKÚÛŒMÓLN‹_KYÙÏ^ÜMÑYÙÎYK[š[X[YKÚÛŒKÛÛX›Ï^ÜMÐÙ\™X[™˜[ÙKMÐÛÛ\ÜÚ]NYKMÐYŽŒŒMÐŒNŒLNÂ™›ÜŠÛÛœÝHÙˆÝÙ]ØYÛËZ[ËYÙËÛÛX›ËË‹‹›Z[ËMÓZ[ÔÝÙ\ŽYKMÔÚÚ[NYKMÓLNŸKË‹‹›Z[ËMÓZ[ÔÝÙ\ŽYKMÓLNKÜMÑ›]›Ý\ŽYKMÑ›]“ÒÎY_KÜMÔ™\\™YYKMÖZY[ÒÎY_KÜMÓXXÙNYKMÔØYŽŒLKÜMÓÎYKMÔ›ÛÙŽYKÛÙ][NŒLŒMÓÝ\“˜NŒLŒKÜMÔÓÎŒLMÔÝ[Y_WJX\ÜÙ\
ZÛMÊJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMÊJKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞË‹‹Ù]MÐ\Ú‹ÍÍL_KË‹‹Ù]MÒÛ‹ŒÍL_KË‹‹œØYÛËMÒÓŽŒLŒ_KË‹‹œØYÛËMÒÓŽ›[KË‹‹›Z[ËMÓLN‹L_KË‹‹›Z[ËMÓZ[ÔÝÙ\ŽYKMÔÚÚ[NYKMÓLN‹Œ_KË‹‹›Z[ËMÓZ[ÔÝÙ\ŽYKMÓLNŒ_KË‹‹˜ÛÛX›ËMÐYŽŒŒŒ_KË‹‹˜ÛÛX›ËMÐŒNŒLŒ_KÜMÓXXÙNYKMÔØYŽŒLŒ_WJX\ÜÙ\
ÛMÊJK”ÓÓ‹œÝš[™ÚYžJJJNÂŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMÈÝ\Ý\™ÝÙ\ˆ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMËLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMÈ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMËLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÌJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠM×ÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMËMËLKM×J^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMËK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMÈ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMŽ[ÏO˜Ø[Ê	ÐÝ]˜[š[IËË‹‹œØ[\KMŽ[™[YKMŽX™[YKMŽXŽYKMŽ\ÙNYKMŽYYKMŽÓÎŒMŽÛYKMŽYŽŒÌMŽŒNŒMKMŽÝNŒÌMŽ\ÎKMŽÛŽŒLMŽÙŒKKMŽÎŒKMŽYNŒŒKMŽY[Œ‹KMŽÝ]YKMŽÛX[ŽYKMŽ\š]NYKMŽ™X]Y[YKMŽ˜\Ú\ÎYKMŽX]š^YKMŽ˜[•Ù]YKMŽ\ÚžNYKMŽXYžNYKMŽØ]\ŽŒÌMŽ˜[ŽŒ‹MŽ\ÚKMŽÛŒKMŽŽŒLMŽ™\ÚYYNYKMŽ˜[˜XÚÎYKMŽ™\Ý[‹ŒKMŽ[Z]‹ŒKMŽÔN‹Œ‹YYŒ[š[X[™˜[ÙKÚÛŒ][›ÛŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒØØ[ŒŒÎMŽŒLŒLMŽŒLNŒLMŽŒLŽŒLMŽŒLÎŒLMŽŒMŒLMŽŒULŒLMŽŒULNŒLMŽŒULŽŒLMŽŒULÎŒLMŽŒUMŒLMŽŒ•LŒLMŽŒ•LNŒLMŽŒ•LŽŒLMŽŒ•LÎŒLMŽŒ•MŒLMŽŒÕLŒLMŽŒÕLNŒLMŽŒÕLŽŒLMŽŒÕLÎŒLMŽŒÕMŒLMŽLŒLMŽLNŒLMŽLŽŒLMŽLÎŒLMŽMŒLMŽULŒLMŽULNŒLMŽULŽŒLMŽULÎŒLMŽUMŒLMŽØ[YKMŽÝYÙNYK‹‹›ßJKÛMŽ[ÏO˜ÚXÚÌMŽ
ÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŽ
ßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŽ
ßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMŽY™˜[Ù_KÜMŽ[™[™˜[Ù_KÜMŽXŽ™˜[Ù_KÜMŽX™[™˜[Ù_KÜMŽ\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYŒMŸKÜÛÙ][N›[KØÛZ[NY_KÜMŽÓÎŒLKÜMŽÛ™˜[Ù_KÜMŽÝ\ŽY_KÜMŽÎYKMŽ›ÛÙŽYKÛÙ][NŒLŒ_KÜMŽœ™YNYKMŽ›ÛÙŽY_KÜMŽ’YKMŽ›ÛÙŽY_KÜMŽ”ÎY_KÜMŽYŽŒÌŒ_KÜMŽŒNŒMKŒ_KÜMŽÝNŒÌŒ_KÜMŽ\ÎKŒ_KÜMŽÛŽŒLŒ_KÜMŽÙŒKL_KÜMŽÎŒKŒ_KÜMŽYNŒŒL_KÜMŽY[Œ‹L_KÜMŽŒLŒL_KÜMŽŒMŒL_KÜMŽŒLŽ›[KÜMŽŒULŒL_KÜMŽŒUMŒL_KÜMŽŒULŽ›[KÜMŽŒ•LŒL_KÜMŽŒ•MŒL_KÜMŽŒ•LŽ›[KÜMŽŒÕLŒL_KÜMŽŒÕMŒL_KÜMŽŒÕLŽ›[KÜMŽLŒL_KÜMŽMŒL_KÜMŽLŽ›[KÜMŽULŒL_KÜMŽUMŒL_KÜMŽULŽ›[KÜMŽØ[™˜[Ù_KÜMŽÝYÙN™˜[Ù_KÜMŽÝ]™˜[Ù_KÜMŽÛX[Ž™˜[Ù_KÜMŽ\š]N™˜[Ù_KÜMŽ™X]Y[™˜[Ù_KÜMŽ˜\Ú\Î™˜[Ù_KÜMŽX]š^™˜[Ù_KÜMŽYY_KÜMŽØ]\ŽŒÌŒ_KÜMŽØ]\Ž›[KÜMŽ˜[ŽŒKŽNNN_KÜMŽ˜[Ž›[KÜMŽ\ÚKŒ_KÜMŽ\Ú›[KÜMŽÛŒKŒ_KÜMŽÛ›[KÜMŽ\Ú‹Ž_KÜMŽŽŒLŒ_KÜMŽŽ›[KÜMŽ\ÚÙ]Y_KÜMŽ˜[‘žNY_KÜMŽXYÙ]Y_KÜMŽ™\Ý[‹ŒL_KÜMŽÔN›[KÜMŽ[Z]‹ŒL_KÜMŽÜ™ÎY_KÜMŽ™\ÚYYN™˜[Ù_KÜMŽYŽŒMKÜMŽÎ‹ŒŸKÜMŽÛZ]Y_KØYYŒ_KØ[š[X[Y_KÛÚ[Y_WJX\ÜÙ\
ÛMŽ

K”ÓÓ‹œÝš[™ÚYžJ
JB‚žÂ›]ÛÛ™\Y^ÜMŽ˜[•Ù]™˜[ÙKMŽ˜[‘žNYKMŽ˜[ŽŒ‹ËËMŽ\ÚžN™˜[ÙKMŽ\ÚÙ]YKMŽ\ÚŒËKMŽÛ‹ËMŽXYžN™˜[ÙKMŽXYÙ]YKMŽŽßKÛZ]^ÜMŽÛZ]YKMŽ^›ÛÙŽYKMŽ[™[™˜[ÙKØØ[›[KÜ™Ï^ÜMŽÜ™ÎYKMŽÜ™ÓÒÎYKMŽ™\Ý[‹ŒKMŽÔN‹ŒŸNÂ™›ÜŠÛÛœÝHÙˆØÛÛ™\YÛZ]Ü™ËÜMŽ”ÎYKMŽ›ÛÙŽY_KÜMŽÎYKMŽ›ÛÙŽYKÛÙ][NŒLŒKÜMŽÓÎŒLMŽÝ[Y_WJX\ÜÙ\
ZÛMŽ
JK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMŽ
JKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞË‹‹˜ÛÛ™\YMŽ˜[ŽŒ‹ËËKŒ_KË‹‹˜ÛÛ™\YMŽ\ÚŒËL_KË‹‹˜ÛÛ™\YMŽÛ‹Ì_KË‹‹˜ÛÛ™\YMŽŽËŒ_KË‹‹›Ü™ËMŽ™\Ý[‹ŒL_KË‹‹›ÛZ]MŽYY_KË‹‹›ÛZ]MŽœ™YNYKMŽ›ÛÙŽY_WJX\ÜÙ\
ÛMŽ
JK”ÓÓ‹œÝš[™ÚYžJJJNÂŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMŽÝ]˜[š[H8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMŽLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMŽ0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMŽLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝÍ
Bˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMŽÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMŽMŽLKMŽJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMŽK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMŽ›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‚˜ÛÛœÝÚXÚÌMŽO[ÏO˜Ø[Ê	ÑZ\žH\›YX]HÝÙ\œÉËË‹‹œØ[\KMŽT[™[YKMŽSX™[YKMŽSXŽYKMŽU\ÙNYKMŽRYYKMŽTÓÎŒMŽUÛYKMŽPÝNŒÌMŽP\ÎŒKŒKMŽTÛŽŒLMŽPÙŒKKMŽRÎŒKMŽSYNŒŒKMŽSY[Œ‹KMŽSZ[ÔŽŒŒ‹MŽSZ[Ð\ÎŒŒKMŽPY“ŒKMŽPY”Î‹MŽPY•ÎMŽULNŒŒKMŽULŽŒŒËMŽULÎŒŒKMŽUMŒŒKMŽUMNŒŒKMŽUMŽŒŒKMŽUMÎŒŒKMŽUNŒŒKMŽUNNŒŒKMŽUŒŒŒKMŽUŒNŒŒKMŽUŒŽŒŒKMŽUŒÎŒŒKMŽUŒŒKMŽP\ØÎŒMŽP’NŒMŽP’ŒMŽPØ[[ŒMŽS˜P[ŒMŽQUŒMŽTÜÎŒMŽTTÎŒMŽTÎŒMŽTÝXÜ›ÎŒMŽTŒŒŒKMŽTŒNŒŒ‹MŽTŒŽŒŒ‹MŽTŒÎŒŒKMŽTŒŒKMŽTNŒŒ‹MŽTŽŒŒKMŽTÎŒŒKMŽTŽŒŒKMŽTŽNŒŒKMŽTŒLŒŒKMŽTŒLNŒŒKMŽTŒLŽŒŒËMŽTŒLÎŒŒ‹MŽTŒMŒŒ‹MŽTŒMNŒŒKMŽTŒMŽŒŒKMŽTŒMÎŒŒKMŽTŒNŒŒ‹MŽTŒNNŒŒKMŽTŒŒŒŒKMŽTŒŒNŒŒKMŽTŒŒŽŒŒKMŽTŒŒÎŒŒKMŽTŒŒŒKMŽTŒNŒKMŽTŒŽŒŒ‹MŽTŒÎŒŒKMŽTŒŽŒŒKMŽTŒŽNŒŒ‹MŽTŒÌŒŒKMŽTŒÌNŒŒKMŽTŒÌŽŒŒ‹MŽTŒÌÎŒŒKMŽTŒÍŒŒKMŽTŒÍNŒŒKMŽTŒÍŽŒŒ‹MŽTŒÍÎŒŒMŽTŒÎŒŒKMŽTŒÎNŒŒ‹MŽTŒŒKMŽTNŒŒKMŽTŽŒŒKMŽTÎŒŒKMŽTŒŒKMŽTNŒŒKMŽTŽŒŒËMŽTÎŒŒKMŽTŒŒKMŽTNŒŒKMŽTLŒŒKMŽTLNŒŒKMŽTLŽŒŒKMŽTLÎŒŒKMŽTMŒŒKœMŽTÝÙ\ˆŽˆYKœMŽPŒNLHŽˆLœMŽPŒNLˆŽˆLœMŽPŒNLÈŽˆÌœMŽPŒNMŽˆÌœMŽPŒNMHŽˆÌœMŽPŒNULHŽˆLœMŽPŒNULˆŽˆLœMŽPŒNULÈŽˆLœMŽPŒNUMŽˆLœMŽPŒNUMHŽˆLœMŽPŒŒLHŽˆLœMŽPŒŒLˆŽˆLœMŽPŒŒLÈŽˆLœMŽPŒŒMŽˆLœMŽPŒŒMHŽˆLœMŽPŒŒUHŽˆYKœMŽPŒŒ•HŽˆYKœMŽPŒŒÕLHŽˆLœMŽPŒŒÕLˆŽˆLœMŽPŒŒÕLÈŽˆLœMŽPŒŒÕMŽˆLœMŽPŒŒÕMHŽˆLœMŽPŒLHŽˆLœMŽPŒLˆŽˆLœMŽPŒLÈŽˆLœMŽPŒMŽˆLœMŽPŒMHŽˆLMŽSX\YKMŽQZ\žNYKMŽSÜšYÚ[ŽYKMŽT›ØÙ\ÜÎYKMŽP˜\Ú\ÎYKMŽTØÛÜ˜ÚYKMŽSZ[ÓX™[YKMŽT˜]ÎYKMŽSX]š^YKMŽPZYÎYKMŽP]]YKMŽUÝ[XÎYKMŽSXÎÍ‹MŽUØ]\ŽKMŽPÜž\Ý[ŒMŽSŽŒKŒKMŽSQŽŒKKMŽP\ÚŒMMŽTÙYYYYŒMŽS˜NŒLMŽUÛ˜][ÎŽLMŽT”ÝÎ‹Œ‹MŽQœ˜XÝ[ÛŽŒKMŽS˜P[[[Y[Œ[š[X[YK›ÝZ[ŽŒ‹Ø\˜ŽÍ‹ÝYØ\ŽÍ‹YYŒ˜]ŒKKØ]ŒK˜[œÎŒÚÛK]Y˜N‹ŒËY˜N‹ŒKÛYYØLÎŒÛYYØMŽŒÛÙ][NŒLšXœ™NŒÜ™Ø[šXÎŒÛ[ÛÎŒ\ž]š]ÛŒ][›ÛŒØØ[ŒÌKK‹‹›ßJKÛMŽO[ÏO˜ÚXÚÌMŽJÊKš\ÜÝY\ËœÛÛYJÏOœËœÝ\ÕÚ]
	ÒÓ	ÊJB˜\ÜÙ\
ZÛMŽJßJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŽJßJKš\ÜÝY\ÊJB™›ÜŠ]ÙˆÞÜMŽRY™˜[Ù_KÜMŽT[™[™˜[Ù_KÜMŽSXŽ™˜[Ù_KÜMŽSX™[™˜[Ù_KÜMŽU\ÙN™˜[Ù_KÚØØ[ŒMKÜXÚÎŒŒKØYYÍßKÜÛÙ][N›[KØÛZ[NY_KÜMŽTÓÎŒLKÜMŽUÛ™˜[Ù_KÜMŽSÝ\ŽY_KÜMŽSÎYKMŽT›ÛÙŽYKÛÙ][NŒLŒ_KÜMŽQœ™YNYKMŽT›ÛÙŽY_KÜMŽQ’YKMŽT›ÛÙŽY_KÜMŽQ”ÎY_KÜMŽPÝNŒÌŒ_KÜMŽP\ÎŒKŒL_KÜMŽTÛŽŒLŒ_KÜMŽPÙŒKL_KÜMŽRÎŒKŒ_KÜMŽSYNŒŒL_KÜMŽSY[Œ‹L_KÜMŽSZ[ÔŽŒŒŒ_KÜMŽSZ[Ð\ÎŒŒLL_KÜMŽPY“ŒL_KÜMŽPY”Î‹Œ_KÜMŽPY•ÎŒ_KÜMŽULNŒŒL_KÜMŽULŽŒŒÎNNNNNNNNNNNNNNMŸKÜMŽULÎŒŒL_KÜMŽUMŒŒL_KÜMŽUMNŒŒL_KÜMŽUMŽŒŒL_KÜMŽUMÎŒŒL_KÜMŽUNŒŒL_KÜMŽUNNŒŒL_KÜMŽUŒŒŒL_KÜMŽUŒNŒŒL_KÜMŽUŒŽŒŒL_KÜMŽUŒÎŒŒL_KÜMŽUŒŒL_KÜMŽP\ØÎLŒ_KÜMŽP’NŒLŒ_KÜMŽP’ŒŒŒ_KÜMŽPØ[[ŒKŒ_KÜMŽS˜P[ŒKŒ_KÜMŽQUŒLŒ_KÜMŽTÜÎŒÌŒ_KÜMŽTTÎŒLŒ_KÜMŽTÎŒŒŒ_KÜMŽTÝXÜ›ÎŒLŒ_KÜMŽTŒŒŒLLŸKÜMŽTŒNŒŒŒ_KÜMŽTŒŽŒŒŒ_KÜMŽTŒÎŒŒL_KÜMŽTŒŒLL_KÜMŽTNŒŒŒ_KÜMŽTŽŒŒLLŸKÜMŽTÎŒŒL_KÜMŽTŽŒŒLLŸKÜMŽTŽNŒŒLL_KÜMŽTŒLŒŒLLŸKÜMŽTŒLNŒŒLLŸKÜMŽTŒLŽŒŒÌL_KÜMŽTŒLÎŒŒŒ_KÜMŽTŒMŒŒŒ_KÜMŽTŒMNŒŒLLŸKÜMŽTŒMŽŒŒLLŸKÜMŽTŒMÎŒŒL_KÜMŽTŒNŒŒŒ_KÜMŽTŒNNŒŒLLŸKÜMŽTŒŒŒŒLL_KÜMŽTŒŒNŒŒLLŸKÜMŽTŒŒŽŒŒLLŸKÜMŽTŒŒÎŒŒL_KÜMŽTŒŒŒL_KÜMŽTŒNŒL_KÜMŽTŒŽŒŒŒ_KÜMŽTŒÎŒŒLL_KÜMŽTŒŽŒŒL_KÜMŽTŒŽNŒŒŒ_KÜMŽTŒÌŒŒLL_KÜMŽTŒÌNŒŒLLŸKÜMŽTŒÌŽŒŒŒ_KÜMŽTŒÌÎŒŒLL_KÜMŽTŒÍŒŒLL_KÜMŽTŒÍNŒŒL_KÜMŽTŒÍŽŒŒŒ_KÜMŽTŒÍÎŒŒLKÜMŽTŒÎŒŒL_KÜMŽTŒÎNŒŒŒ_KÜMŽTŒŒL_KÜMŽTNŒŒL_KÜMŽTŽŒŒL_KÜMŽTÎŒŒLLŸKÜMŽTŒŒLLŸKÜMŽTNŒŒL_KÜMŽTŽŒŒÌ_KÜMŽTÎŒŒL_KÜMŽTŒŒLLŸKÜMŽTNŒŒLLŸKÜMŽTLŒŒLLŸKÜMŽTLNŒŒLLŸKÜMŽTLŽŒŒL_KÜMŽTLÎŒŒL_KÜMŽTMŒŒL_KÜMŽQZ\žN™˜[Ù_KÜMŽUÚ^NY_KÜMŽSZ[ÓÛ›NY_KÜMŽSÜšYÚ[Ž™˜[Ù_KÜMŽT›ØÙ\ÜÎ™˜[Ù_KÜMŽTØÛÜ˜Ú™˜[Ù_KÜMŽP˜\Ú\Î™˜[Ù_KÜMŽSX]š^™˜[Ù_KÜMŽT˜]Î™˜[Ù_KÜMŽSZ[ÓX™[™˜[Ù_KÜMŽP]]™˜[Ù_KÜMŽPZYÎ™˜[Ù_KÜMŽSÝ\YY_KÜMŽP˜[ŽY_KÜMŽTÙYYY_KÜMŽUØ]\ŽKŒ_KÜMŽUØ]\Ž›[KÜMŽSXÎÍKŽNN_KÜMŽSXÎ›[KÜMŽSŽŒKŒL_KÜMŽSŽ›[KÜMŽSQŽŒKL_KÜMŽP\ÚŒMŒ_KÜMŽP\Ú›[KÜMŽPÜž\Ý[ŒŸKÜMŽUÝ[XÎ™˜[Ù_KÜMŽTÜ]XÎY_KÜÝYØ\ŽÍ_KÜMŽTÙYYYYŒ_KÜÛÙ][NŒL_KÜMŽUÛ˜][ÎŽKŽN_KÜMŽQœ˜XÝ[ÛŽŒKÜMŽQœ˜XÝ[ÛŽ›[KÜMŽT”ÝÎ‹ŒŒ_KÜMŽQœ˜XÝ[ÛŽŒKŒ_KÜMŽS˜P[ŒŒMŽS˜P[[[Y[ŒLMŽPØ[[ŒŒKÜMŽS˜P[[[Y[Œ_KÜMŽP’NŒKMŽP’Œ_KÜMŽQÓTY_KÜMŽSXÝYKMŽT›ÛÙŽY_KÜMŽTÎYKMŽT›ÛÙŽY_KÜMŽQ‘ŽYKMŽT›ÛÙŽY_KÜMŽSÛZ]Y_KØ[š[X[™˜[Ù_KÛÚ[Y_KÜMŽSYN‹Œ‹MŽRÎ‹Œ_WJX\ÜÙ\
ÛMŽJ
K”ÓÓ‹œÝš[™ÚYžJ
JBžÂ˜ÛÛœÝØ\Ù\ÏVÞÈœMŽTÝÙ\ˆŽˆYKœMŽPŒNLHŽˆLœMŽPŒNLˆŽˆLœMŽPŒNLÈŽˆÌœMŽPŒNMŽˆÌœMŽPŒNMHŽˆÌœMŽPŒNULHŽˆLœMŽPŒNULˆŽˆLœMŽPŒNULÈŽˆLœMŽPŒNUMŽˆLœMŽPŒNUMHŽˆLœMŽPŒŒLHŽˆLœMŽPŒŒLˆŽˆLœMŽPŒŒLÈŽˆLœMŽPŒŒMŽˆLœMŽPŒŒMHŽˆLœMŽPŒŒUHŽˆYKœMŽPŒŒ•HŽˆYKœMŽPŒŒÕLHŽˆLœMŽPŒŒÕLˆŽˆLœMŽPŒŒÕLÈŽˆLœMŽPŒŒÕMŽˆLœMŽPŒŒÕMHŽˆLœMŽPŒLHŽˆLœMŽPŒLˆŽˆLœMŽPŒLÈŽˆLœMŽPŒMŽˆLœMŽPŒMHŽˆLWK\œ›ÜœÏVÖÞÈœMŽPŒNMHŽˆ[KÈœMŽPŒNLHŽˆL_KÈœMŽPŒNMHŽˆÌ_KÈœMŽPŒNUMHŽˆ[KÈœMŽPŒNULHŽˆL_KÈœMŽPŒNUMHŽˆL_KÈœMŽPŒŒMHŽˆ[KÈœMŽPŒŒLHŽˆL_KÈœMŽPŒŒMHŽˆL_KÈœMŽPŒŒUHŽˆ˜[Ù_KÈœMŽPŒŒ•HŽˆ˜[Ù_KÈœMŽPŒŒÕMHŽˆ[KÈœMŽPŒŒÕLHŽˆL_KÈœMŽPŒŒÕMHŽˆL_KÈœMŽPŒMHŽˆ[KÈœMŽPŒLHŽˆL_KÈœMŽPŒMHŽˆL_WWNÂ™›ÜŠÛÛœÝÚ‹WHÙˆØ\Ù\Ë™[šY\Ê
J^Âˆ\ÜÙ\
ZÛMŽJJK”ÓÓ‹œÝš[™ÚYžJÚXÚÌMŽJJKš\ÜÝY\ÊJBˆ›ÜŠÛÛœÝ˜YÙˆ\œ›ÜœÖÚ—JX\ÜÙ\
ÛMŽJË‹‹œK‹‹˜˜YJK”ÓÓ‹œÝš[™ÚYžJ˜Y
JBŸBŸBžÂ˜ÛÛœÝÚ^O^ÜMŽQZ\žN™˜[ÙKMŽUÚ^NYKMŽP\ÚŒLŸKZ[Ï^ÜMŽQZ\žN™˜[ÙKMŽSZ[ÓÛ›NYKMŽP\ÚŒL‹MŽSŽ‹ŽKÜ]^ÜMŽUÝ[XÎ™˜[ÙKMŽTÜ]XÎYKMŽSXÎŒMŽS[Û›ÎŽMŽPÜž\Ý[MŽP\ÚŒLKÙYY^ÜMŽTÙYYYKMŽT™NYKMŽTÙYYYY‹Œ‹YY‹ŒŸK\ÙO^ÜMŽQœ˜XÝ[ÛŽ‹Œ‹MŽT”ÝÎ‹Œ_KZ^^ÜMŽP’NŒŒMŽP’ŒŒMŽQÜ›Ý\Y_NÂ™›ÜŠÛÛœÝHÙˆÝÚ^KZ[ËÜ]ÙYY\ÙKZ^ÜMŽQÓTYKMŽQÓTÚÎY_KÜMŽSŽYKMŽT›ÛÙŽY_KÜMŽTÎYKMŽT›ÛÙŽYKMŽT‘NŒLKÜMŽS›ÎYKMŽT›ÛÙŽY_KÜMŽS˜P[ŒKMŽS˜P[[[Y[KMŽPØ[[ŒŒWJX\ÜÙ\
ZÛMŽJJK”ÓÓ‹œÝš[™ÚYžJÜKÚXÚÌMŽJJKš\ÜÝY\×JJNÂ™›ÜŠÛÛœÝHÙˆÞË‹‹Ú^KMŽP\ÚŒL‹Œ_KË‹‹›Z[ËMŽSŽ‹Ž_KË‹‹œÜ]MŽS[Û›ÎÎKŽN_KË‹‹œÜ]MŽPÜž\Ý[›[KË‹‹œÜ]MŽPÜž\Ý[ŒËŽ_KË‹‹œÙYYMŽT™N™˜[Ù_KË‹‹œÙYYMŽS›ÎYKMŽT›ÛÙŽY_KË‹‹\ÙKMŽT”ÝÎ‹ŒL_KË‹‹›Z^MŽQÜ›Ý\™˜[Ù_WJX\ÜÙ\
ÛMŽJJK”ÓÓ‹œÝš[™ÚYžJJJNÂ™›ÜŠÛÛœÝÈÙˆÈÝH‹\È‹”Ûˆ‹Ù‹’È‹“YH‹“Y[‹“Z[Ôˆ‹“Z[Ð\È‹Y“‹Y”È‹Y•È‹•LH‹•Lˆ‹•LÈ‹•M‹•MH‹•Mˆ‹•MÈ‹•N‹•NH‹•Œ‹•ŒH‹•Œˆ‹•ŒÈ‹•‹\ØÈ‹’H‹’‹Ø[[‹“˜P[‹‘U‹”ÜÈ‹”TÈ‹”È‹”ÝXÜ›È‹”Œ‹”ŒH‹”Œˆ‹”ŒÈ‹”‹”H‹”ˆ‹”È‹”Ž‹”ŽH‹”ŒL‹”ŒLH‹”ŒLˆ‹”ŒLÈ‹”ŒM‹”ŒMH‹”ŒMˆ‹”ŒMÈ‹”ŒN‹”ŒNH‹”ŒŒ‹”ŒŒH‹”ŒŒˆ‹”ŒŒÈ‹”Œ‹”ŒH‹”Œˆ‹”ŒÈ‹”ŒŽ‹”ŒŽH‹”ŒÌ‹”ŒÌH‹”ŒÌˆ‹”ŒÌÈ‹”ŒÍ‹”ŒÍH‹”ŒÍˆ‹”ŒÍÈ‹”ŒÎ‹”ŒÎH‹”‹”H‹”ˆ‹”È‹”‹”H‹”ˆ‹”È‹”‹”H‹”L‹”LH‹”Lˆ‹”LÈ‹”M—JX\ÜÙ\
ÛMŽJÖÉÜMŽIÊÚ×N›[JKÊBŸB‚˜ÛÛœÛÛK›ÙÊ	ÌMŽHZ\žH\›YX]HÝÙ\œÈ8 (ˆ[Z]Ë]šY[˜ÙH[™]š][Ûˆ\ÝÈ\ÜÙY	ÊB‚žÂˆÛÛœÝY\›ÝÜÖÌMŽKLWVÌL×KÏXË”TÕ”›ÙXÝ™]šY]ÜË™Ù]
Y
Bˆ\ÜÙ\
Ë›X\šÝ\

Kš[˜ÛY\Ê	Ô›ÙXÝMŽH0­ÉÊJBˆ\ÜÙ\
ËX›T›ÝÜÊ
K›[™ÝOO\›ÝÜÖÌMŽKLWVÎWJÌJBˆ\ÜÙ\™\]X[
Ë”TÕ•\Ý[™Ô[‹™[šY\ÊY	ÌŒ‹LL‹LMIÊK›[™ÝJBˆ\ÜÙ\
Ë”TÕ”›ÙXÝ™]šY]ÜË˜ÛÛ\]Y
Y	ÌŒ‹LL‹LN	ÊJBˆ\ÜÙ\
Ëœ[”›ÝÜÊ
K™]™\žJOœ‹œÛÝ\˜ÙKœÝ\ÕÚ]
	ÚÎ‹ËÉÊJJBŸB‚žÂˆÛÛœÝ˜[Y\ÏVË‹‹›™]ÈÙ]
Ë‹‹œ[™[›X]Ú[
ÞŠMŽWÊÊKÙÊWK›X\
OO›VÌWJJWBˆ\ÜÙ\
˜[Y\Ë›[™ÝŒL
Bˆ›Ü›K™[[Y[Ï[˜[Y\Ë›X\
˜[YOOŠÛ˜[YK\N‰Û[X™\‰Ë˜[YP\Ó[X™\Ž“˜S‹\™[[[Y[žß_JJBˆ›ÜŠÛÛœÝYÙˆÌMŽKMŽKLKMŽWJ^ÂˆXÚË˜[YOZYÜXÚË›Û˜Ú[™ÙJ
Bˆ›ÜŠÛÛœÝHÙˆ›Ü›K™[[Y[ÊX\ÜÙ\™\]X[
Kœ\™[[[Y[šY[‹YOOLMŽKK›˜[YJBˆBˆ›Ü›K™[[Y[ÏV×BˆÛÛœÛÛK›ÙÊ	ÌMŽH›ÙXÝšY[È™\šYšYY	Ë˜[Y\Ë›[™Ý
BŸB‚‚‹ËÈLLˆÛÝ™\˜YÙK[Û›HY][ÛœË›ÈÛÛ\]Y]Y]ˆ™\Ù\™Hš[ÜˆQÈ[™›ÝÜË‚˜\ÜÙ\™\]X[
]Y]Y›[™ÝŒŠNÈ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNÂ˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJLÎM
K›X\
Oœ–ÌL×JKÈŽNKNNKLKX[[ÞY[ËX\ØÛÜ˜ž[\[Z]]H‹ŽNKNNKLKX[[ÞY[Ë[ØÝ[YØ[]H‹ŽNKNNKLKX[[ÞY[Ë\›Ü[YØ[]H‹ŽNKNNKLKX[[ÞY[Ë\ÛÙ][KX\ØÛÜ˜˜]H‹ŽNKNNKLKX\ØÛÜ˜šXËXXÚYZ[œËLÌ‹ŽNKNNKLKXØ[Ú][K\›Ü[Û˜]KZ[œËLŽˆ‹ŽNKNNKLKY›]›Ü‹Y[š[˜Ù\œË[[Û›ÜÛÙ][K[YÛ][X]H‹ŽNKNNKLKYÙ[[™ËXYÙ[[Ü‹]XÚÙ[™\‹[Ü‹\ÝXš[^™\‹YÛXÙ\›ÛY\Ý\œË[Ù‹]ÛÛÙ\›ÜÚ[ˆ‹ŽNKNNKLKYÛ^š[™ËXYÙ[[Z[™\˜[[Ú[ZYÚ]š\ØÛÜÚ]H‹ŽNKNNKLKYÛ^š[™ËXYÙ[[Z[™\˜[[Ú[[ÝË]š\ØÛÜÚ]H—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJLÎM
J^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØÛÛœÝ][OXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JNØ\ÜÙ\™\]X[
][Kœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNßB˜\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUËÝ[Ì
NØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›[X™\™YÚXÚÜÚ[ËÌÊNÂ˜ÛÛœÛÛK›ÙÊ”LLÛÝ™\˜YÙK[Û›HX\[™È[™™^ÚXÚÜÚ[™\šYšYYŠNÂ‚‹ËÈLLNˆLHY][Û˜[Ý[™[Û™HÝ[™\™Ë[Ü[‹‚˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJMMNJK›X\
Oœ–ÌL×JKÈŽNKNNKLKXXÚY]K\™YÝ[]ÜœËXÚ]šXËXXÚY‹ŽNKNNKLKXXÚY]K\™YÝ[]ÜœËYXØ[Ú][K\ÜÜ]H‹ŽNKNNKLKXXÚY]K\™YÝ[]ÜœË[X[XËXXÚY‹ŽNKNNKLKXXÚY]K\™YÝ[]ÜœË\ÜÜÜšXËXXÚY‹ŽNKNNKLKXXÚY]K\™YÝ[]ÜœË\ÛÙ][KZY›ÞYH‹ŽNKNNKLKYÙ[[™ËXYÙ[[Ü‹]XÚÙ[™\‹[Ü‹\ÝXš[^™\‹\ÛYÛXÙ\›ÛY\Ý\œË[Ù‹Y˜]KXXÚYÈ‹ŽNKNNKLKYÙ[[™ËXYÙ[[Ü‹]XÚÙ[™\‹[Ü‹\ÝXš[^™\‹\ÛYÛXÙ\›ÛY\Ý\œË[Ù‹Z[\™\Ý\šYšYY\šXÚ[›ÛZXËXXÚY‹ŽNKNNKLKYÙ[[™ËXYÙ[[Ü‹]XÚÙ[™\‹[Ü‹\ÝXš[^™\‹\ÛÙ][KX[Ú[˜]H‹ŽNKNNKLKYÙ[[™ËXYÙ[[Ü‹]XÚÙ[™\‹[Ü‹\ÝXš[^™\‹\ÛÙ][KXØ\˜›Þ[Y][XÙ[[ÜÙH‹ŽNKNNKLKYÙ[[™ËXYÙ[[Ü‹]XÚÙ[™\‹[Ü‹\ÝXš[^™\‹\ÛÙ][KXØ\˜›Þ[Y][XÙ[[ÜÙKY[žž[YKZY›Û\ÙY‹ŽNKNNKLKZ[YXÝ[[Ü‹]Ù][™ËXYÙ[[Ü‹Y\Ü\œÚ[™ËXYÙ[\›Ü[[™KYÛXÛÛ—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJMMNJJ^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JKœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNÜXÚË˜[YO\–ÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÈˆÜXP›Þ—KšY[ŠNßB˜\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›Ü[ÚXÚÜÚ[ËMÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNÂ˜ÛÛœÛÛK›ÙÊ”LLHÛÝ™\˜YÙK[Û›H^[œÚ[Ûˆ™\šYšYYŠNÂ‚‹ËÈLLŽˆNHY][Û˜[Ý[™[Û™HÜXÚYšXØ][ÛœË[Ü[‹‚˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJMNKMÎ
K›X\
Oœ–ÌL×JKÈŽNKNNKLKY›ÛÙXÛÛÝ\œËX[[Z[š][K[ZÙK[Ù‹\Ý[œÙ]^Y[ÝËY˜Ùˆ‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËX[›˜]È‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËX™]KX\ËNXØ\›Ý[˜[‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËX™]KXØ\›Ý[™H‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËXœš[X[X›YKY˜Ùˆ‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËXØ\›[Ú\Ú[™H‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËXÚÜ›Ü[‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËY\ž]›ÜÚ[™H‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËY][Y\Ý\‹[Ù‹X™]KX\ËNXØ\›Ý[›ÚXËXXÚY‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËY˜\ÝYÜ™Y[‹Y˜Ùˆ‹ŽNKNNKLKY›ÛÙXÛÛÝ\œËZ[™YÛËXØ\›Z[™H‹ŽNKNNKLKY›ÛÙXÛÛÝ\œË\Û˜ÙX]KMˆ‹ŽNKNNKLKY›ÛÙXÛÛÝ\œË\™\\˜][ÛœËX[™[Z^\™\È‹ŽNKNNKLKY›ÛÙXÛÛÝ\œË\šX›Ù›]š[ˆ‹ŽNKNNKLKY›ÛÙXÛÛÝ\œË\Ý[œÙ]^Y[ÝÈ‹ŽNKNNKLKY›ÛÙXÛÛÝ\œË]\˜^š[™H‹ŽNKNNKLKY›ÛÙXÛÛÝ\œË]][š][KY[ÞYH‹ŽNKNNKLKY›ÛÙ\™\Ù\˜]]™\Ë\ÛÙ][KX™[ž›Ø]H‹ŽNKNNKLK\Ý]š[ÛYÛXÛÜÚY\ËYœ›ÛK\Ý]šXK\™X˜]YX[˜KX™\ÛšH—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJMNKMÎ
J^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JKœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNÜXÚË˜[YO\–ÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÈˆÜXP›Þ—KšY[ŠNßB˜\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØ\ÜÙ\
›ÝÜÖÌMŽWVÎKš[˜ÛY\ÊŒHX^HŒˆŠJNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\›ÝÜÖÌMŽWVÌL×JK™š[™[™Ë›ÝÜÖÌMŽWVÎJNÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÈˆÜXQÈ—KšY[ŠNØ\ÜÙ\
[›Ù\ÖÈˆÜXP›Þ—KšY[ŠNÂ˜ÛÛœÛÛK›ÙÊ”LLˆÛÝ™\˜YÙK[Û›H[™ÚXÚÜÚ[MÌÛ™\šYšYYŠNÂ‚‹ËÈLLÎˆMY][Û˜[X\YÝ[™\™ËÙÜ›Ý\Ë[ÔSŽÈÛÜ˜š]Û[\›˜]H›Ý]H™]Z[™Y]M‹‚˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJMÎNLŠK›X\
Oœ–ÌL×JKÈŽNKNNKMX[Y›Ø[Z[™ËXYÙ[È‹ŽNKNNKLËX\YšXÚX[Y›]›Ý\š[™Ë\ÝXœÝ[˜Ù\È‹ŽNKNNKLKX˜ZÙ\‹\Ë^YX\ÝXÛÛ\™\ÜÙYYšYY‹ŽNKNNKMY[žž[Y\ËY\š]™YYœ›ÛKYÙ[™]XØ[K[[ÙYšYY[ZXÜ›ÛÜ™Ø[š\Û\ËYÛ[H‹ŽNKNNKLKY›ÛÙ\™\Ù\˜]]™\ËX™[ž›ÚXËXXÚY‹ŽNKNNKLKY›ÛÙ\™\Ù\˜]]™\Ë\Ý\ÜÚ][K[š]˜]H‹ŽNKNNKLKY›ÛÙ\™\Ù\˜]]™\Ë\Ý\ÜÚ][K[š]š]H‹ŽNKNNKLKY›ÛÙ\™\Ù\˜]]™\Ë\ÛÙ][K\›Ü[Û˜]H‹ŽNKNNKLKY›ÛÙ\™\Ù\˜]]™\Ë\ÛÜ˜šXËXXÚY‹ŽNKNNKLKY›ÛÙ\™\Ù\˜]]™\Ë\Ý[\‹Y[ÞYH‹ŽNKNNKLK[XÝXËXXÚYZ[œËLÌ‹ŽNKNNKM‹[ZXÜ›ÛÜ™Ø[š\Û\Ë\ÜXÚYšYY][™\‹YœÜÜ‹X[™\™\\˜][ÛœË[›Ý[YX[Y›Ü‹Y\™XÝXÛÛœÝ[\[Ûˆ‹ŽNKNNKLË[˜]\˜[Y›]›Ý\œËX[™[˜]\˜[Y›]›Ý\š[™Ë\ÝXœÝ[˜Ù\È‹ŽNKNNKLË[˜]\™KZY[XØ[Y›]›Ý\š[™Ë\ÝXœÝ[˜Ù\È—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJMÎNLŠJ^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØÛÛœÝ][OXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JNØ\ÜÙ\™\]X[
][Kœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNØ\ÜÙ\™\]X[
][K™˜ÜË–Ì—JNÜXÚË˜[YO\–ÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÈˆÜXP›Þ—KšY[ŠNßB˜\ÜÙ\™\]X[
›ÝÜË™š[\ŠOœ–ÌWKÓÝÙ\Ø\ÙJ
OOOHœÛÜ˜š]ÛŠK›[™ÝJNØ\ÜÙ\™\]X[
›ÝÜÖÍMWVÌWK”ÛÜ˜š]ÛŠNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›Ü[ÚXÚÜÚ[ËMÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNÂ˜ÛÛœÛÛK›ÙÊ”LLÈÛÝ™\˜YÙK[Û›H^[œÚ[Ûˆ[™›È\XØ]HÛÜ˜š]Û™\šYšYYŠNÂ‚‹ËÈLMˆ™\šYšYYÛÝ\˜ÙKXXØÙ\ÜÈ›ÙÜ™\ÜÈ›ÜˆMÌ
Ý[ÔSŠKLˆÛÛ™š\›YY›ØÙ\ÜÚ[™ËXZYÜ›Ý\Ë‚˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJNL‹Œ
K›X\
Oœ–ÌL×JKÈŽNKNNKMX›XXÚ[™Ë]Ø\Ú[™ËY[Y[™ËX[™\Y[[™ËXYÙ[È‹ŽNKNNKMXØ][\Ý‹ŽNKNNKMXÛ\šYžZ[™ËXYÙ[ËX[™Yš[˜][Û‹XZYÈ‹ŽNKNNKMXÛÛXÝYœ™Y^š[™ËX[™XÛÛÛ[™ËXYÙ[È‹ŽNKNNKMY\ÚXØØ][™ËXYÙ[È‹ŽNKNNKMY[žž[Y\ËYœ›ÛK[›Û‹YÛK\ÛÝ\˜ÙKY›Ü‹]™X]Y[[Ü‹\›ØÙ\ÜÚ[™Ë[Ù‹\˜]Ë[X]\šX[ËY›ÛÙË[Ü‹Z[™Ü™YY[È‹ŽNKNNKMY›ØØÝ[][™ËXYÙ[È‹ŽNKNNKMYÙ[™\˜[K\\›Z]Y\›ØÙ\ÜÚ[™ËXZYÈ‹ŽNKNNKM[XœšXØ[Ë\™[X\ÙKX[™X[\ÝXÚËXYÙ[È‹ŽNKNNKM[ZXÜ›ØšX[XÛÛ›ÛXYÙ[Ë[ZXÜ›ØšX[[]šY[ËX[™[ZXÜ›ØšX[[]šY[XY[˜ÝÈ‹ŽNKNNKM[Z^\™\Ë\™[Z^\ËX[™\™\\˜][ÛœË[Ù‹\\›Z]Y\›ØÙ\ÜÚ[™ËXZYÈ‹ŽNKNNKM\ÛÛ™[Y›Ü‹Y^˜XÝ[Û‹X[™\›ØÙ\ÜÚ[™È—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJNL‹Œ
J^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØÛÛœÝ][OXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JNØ\ÜÙ\™\]X[
][Kœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNØ\ÜÙ\™\]X[
][K™˜ÜËŽNKŠNÜXÚË˜[YO\–ÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÈˆÜXP›Þ—KšY[ŠNßB˜\ÜÙ\™\]X[
›ÝÜË™š[\ŠOœ–Ì—OOOHŽNKŠK›[™ÝM
NØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›Ü[ÚXÚÜÚ[ËMÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNÛ]ÍLMXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\›ÝÜÖÌMŽWVÌL×JNØ\ÜÙ\™\]X[
ÍLM™š[™[™Ë›ÝÜÖÌMŽWVÎJNØ\ÜÙ\
ÍLM™š[™[™Ëš[˜ÛY\Êœ™]šY]™Y™]š\ÙYHX^HŒˆZ\žHX[X[ŠJNØ\ÜÙ\
ÍLMœÛÝ\˜ÙPÚXÚË›X[X[YÙ\Õ™\šYšYYš[˜ÛY\ÊœMŽHŠJNØ\ÜÙ\™\]X[
ÍLMœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÈˆÜXQÈ—KšY[ŠNØ\ÜÙ\
[›Ù\ÖÈˆÜXP›Þ—KšY[ŠNØÛÛœÛÛK›ÙÊ”LMÝ\œ™[ÛÝ\˜ÙH]šY[˜ÙH[™›ØÙ\ÜÚ[™ÈZYÛÝ™\˜YÙNÈMÌ™[XZ[œÈÔSˆŠNÂ‚‹ËÈLMNˆLÈNKH[™Ü™YY[Ù›ÜYšXØ][Ûˆ›Ý]\È[™ØÛÜH]šY[˜ÙK›Ý[]Y]Ë‚˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJŒŒMÊK›X\
Oœ–ÌL×JKÈŽNKNNKMKY›ÜYšYY\šXÙKZÙ\›™[‹ŽNKNNKMK[]šY[Ë[\ÝY][™\‹YœÜÜ‹X[™]Z\‹[›Û‹Y\™XÝXÛÛœÝ[\[Û‹\™\\˜][ÛœÈ‹ŽNKNNKMK\Ý\ÜÚ][KZ[Ù]H‹ŽNKNNKMK\™[Z^Y›Ü‹YÝX›KY›ÜYšYY\Ø[‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYYX]KY›ÜYšYY[][YÜ˜Z[‹X]H‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYYX˜ZÙ\žK]Ø\™\È‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYYXÙ\™X[\›ÙXÝÈ‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYYYœZ]ZZXÙ\È‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYY[XZYH‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYY[Z[È‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYY[Z[Ë\ÝÙ\ˆ‹ŽNKNNKMK\™[Z^Y›Ü‹Y›ÜYšYY[Ú[‹ŽNKNNKMK]š][Z[‹[Z[™\˜[\™[Z^Y›Ü‹\™\\˜][Û‹[Ù‹Y›ÜYšYY\šXÙKZÙ\›™[YœšÈ—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJŒŒMÊJ^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØÛÛœÝ][OXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JNØ\ÜÙ\™\]X[
][Kœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNØ\ÜÙ\™\]X[
][K™˜ÜËŽNKHŠNÜXÚË˜[YO\–ÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÈˆÜXP›Þ—KšY[ŠNßB˜\ÜÙ\™\]X[
›ÝÜË™š[\ŠOœ–Ì—OOOHŽNKHŠK›[™ÝLÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›Ü[ÚXÚÜÚ[ËMÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNÛ]ÍLMOXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\›ÝÜÖÌMŽWVÌL×JNØ\ÜÙ\™\]X[
ÍLMK™š[™[™Ë›ÝÜÖÌMŽWVÎJNØ\ÜÙ\
ÍLMKœÛÝ\˜ÙPÚXÚË˜Ø[™Y]Kš[˜ÛY\ÊŽHŠJNØ\ÜÙ\™\]X[
ÍLMKœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÈˆÜXQÈ—KšY[ŠNØ\ÜÙ\
[›Ù\ÖÈˆÜXP›Þ—KšY[ŠNØÛÛœÛÛK›ÙÊ”LMHNKH\Ý[˜][ÛˆÛÝ™\˜YÙH[™Z\žHÚ][™\ˆÔSˆØ]H™\šYšYYŠNÂ‚‹ËÈLMŽˆZ\ÜÚ[™ÈZ\žKÙ˜]ÛÚ[Y[]Y\ÎÈ™Yš[™Y[˜[YH[X\Ù\ÈÚ\™HÜ[ˆÚXÚÜÚ[Ë‚˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJŒMËŽLŠK›X\
Oœ–ÌL×JKÈŒ‹L‹LKL‹X[[Û™[Ú[‹Œ‹L‹LKLKX[šY›Ý\ËX]\‹[Ú[‹Œ‹L‹LKL‹X]›ØØYË[Ú[‹Œ‹L‹LKLËX™YY‹Y˜][Ü‹\ÝY]‹Œ‹L‹LKL‹X›Ü›™[Ë][ÝËZ[\KX]\ˆ‹Œ‹L‹LKL‹XÚXK[Ú[‹Œ‹L‹LKL‹XÛØÛØKX]\ˆ‹Œ‹L‹LKL‹XÛØÛÛ][Ú[[˜\žX[ZØK][‹Œ‹L‹LKL‹XÛÝÛ‹\ÙYY[Ú[Xš[›ÛKZØK][‹Œ‹L‹LKL‹Y\KY˜]‹Œ‹L‹LKL‹Y^˜K]š\™Ú[‹[Û]™K[Ú[‹Œ‹L‹LKL‹Y›^ÙYY[Ü‹[[œÙYY[Ú[]\ÚKZØK][‹Œ‹L‹LKLKYÚYH‹Œ‹L‹LKLËYÛØ]Y˜]‹Œ‹L‹LKL‹YÜ˜\\ÙYY[Ú[‹Œ‹L‹LKL‹YÜ›Ý[™][Ú[[[ÛÛ™Ú\[KZØK][‹Œ‹L‹LKL‹Z[\ÜY\ØY™›ÝÙ\‹\ÙYY[Ú[X[™\ØY™›ÝÙ\‹\ÙYY[Ú[ZYÚ[ÛZXËXXÚYZ[\ÜY[Ü‹YÛY\ÝXÈ‹Œ‹L‹LKL‹ZÛÚÝ[KY˜]‹Œ‹L‹LKLË[\™‹Œ‹L‹LKL‹[XZXK[Ú[‹Œ‹L‹LKL‹[XZ^™KXÛÜ›‹[Ú[‹Œ‹L‹LKL‹[X[™ÛËZÙ\›™[Y˜]‹Œ‹L‹LKL‹[][K\ÛÝ\˜ÙKYYX›K[Ú[‹Œ‹L‹LKLË[]]Û‹Y˜]‹Œ‹L‹LKL‹[šYÙ\‹\ÙYY[Ú[\Ø\™Ú^XKZØK][‹Œ‹L‹LKL‹[Û]™K[Ú[‹Œ‹L‹LKL‹[Û]™K\ÛXXÙK[Ú[‹Œ‹L‹LKL‹[Ü™[˜\žK]š\™Ú[‹[Û]™K[Ú[‹Œ‹L‹LKL‹\[KZÙ\›™[[Ú[‹Œ‹L‹LKL‹\[KZÙ\›™[[ÛZ[ˆ‹Œ‹L‹LKL‹\[KZÙ\›™[\ÝX\š[ˆ‹Œ‹L‹LKL‹\[K[Ú[‹Œ‹L‹LKL‹\[K\ÝX\š[ˆ‹Œ‹L‹LKL‹\[K\Ý\\›ÛZ[ˆ‹Œ‹L‹LKL‹\[[ÛZ[ˆ‹Œ‹L‹LKL‹\[Ø\˜KY˜]‹Œ‹L‹LKL‹\ÜK\ÙYY[Ú[‹Œ‹L‹LKL‹\˜\\ÙYY[Ú[]ÜšXK[Ú[[Ü‹[]\Ý\™[Ú[\Ø\œÛÛ‹ZØK][‹Œ‹L‹LKL‹\˜\\ÙYY[Ü‹[]\Ý\™[Ú[[ÝËY\XÚXËXXÚY‹Œ‹L‹LKL‹\™Yš[™YX[[Û™[Ú[‹Œ‹L‹LKL‹\™Yš[™YX]›ØØYË[Ú[‹Œ‹L‹LKL‹\™Yš[™YXÚXK[Ú[‹Œ‹L‹LKL‹\™Yš[™YXÛØÛÛ][Ú[‹Œ‹L‹LKL‹\™Yš[™YY›^ÙYY[Ü‹[[œÙYY[Ú[]\ÚKZØK][‹Œ‹L‹LKL‹\™Yš[™YYÜ›Ý[™][Ú[‹Œ‹L‹LKL‹\™Yš[™Y[]\Ý\™\˜\\ÙYY[Ú[‹Œ‹L‹LKL‹\™Yš[™Y[šYÙ\œÙYY[Ú[‹Œ‹L‹LKL‹\™Yš[™Y[Û]™K[Ú[‹Œ‹L‹LKL‹\™Yš[™Y[Û]™K\ÛXXÙK[Ú[‹Œ‹L‹LKL‹\™Yš[™Y\[KZÙ\›™[[Ú[‹Œ‹L‹LKL‹\™Yš[™Y\[KZÙ\›™[\ÝX\š[ˆ‹Œ‹L‹LKL‹\™Yš[™Y\[K[Ú[‹Œ‹L‹LKL‹\™Yš[™Y\[K\ÝX\š[ˆ‹Œ‹L‹LKL‹\™Yš[™Y\[K\Ý\\›ÛZ[ˆ‹Œ‹L‹LKL‹\™Yš[™Y\[[ÛZ[ˆ‹Œ‹L‹LKL‹\™Yš[™Y\Ü\ÙYY[Ú[‹Œ‹L‹LKL‹\™Yš[™Y\ØY™›ÝÙ\‹\ÙYY[Ú[X˜\œ™^KZØK][‹Œ‹L‹LKL‹\™Yš[™Y\Ø[ÙYYY˜]‹Œ‹L‹LKL‹\™Yš[™Y\ÛÞXX™X[‹[Ú[‹Œ‹L‹LKL‹\™Yš[™Y\Ý[™›ÝÙ\‹\ÙYY[Ú[‹Œ‹L‹LKL‹\™Yš[™Y\Ý[™›ÝÙ\‹\ÙYY[Ú[ZYÚ[ÛZXËXXÚY‹Œ‹L‹LKL‹\™Yš[™Y]\˜[Z\˜K[Ú[‹Œ‹L‹LKL‹\™Yš[™Y][[Ú[YÚ[™Ù[K[Ü‹\Ù\Ø[YK[Ú[‹Œ‹L‹LKL‹\™Yš[™Y]Ø]\›Y[ÛœÙYY[Ú[‹Œ‹L‹LKL‹\šXÙKXœ˜[‹[Ú[‹Œ‹L‹LKL‹\ØY™›ÝÙ\‹\ÙYY[Ú[X˜\œ™^KZØK][‹Œ‹L‹LKL‹\ÚXKX]\ˆ‹Œ‹L‹LKL‹\ÛÞXX™X[‹[Ú[‹Œ‹L‹LKL‹\Ý[‹Y›ÝÙ\‹\ÙYY[Ú[‹Œ‹L‹LKL‹\Ý[™›ÝÙ\‹\ÙYY[Ú[ZYÚ[ÛZXËXXÚY‹Œ‹L‹LKL‹]\˜[Z\˜K[Ú[‹Œ‹L‹LKL‹][[Ú[YÚ[™Ù[K[Ü‹\Ù\Ø[YK[Ú[‹Œ‹L‹LKL‹]š\™Ú[‹XÛØÛÛ][Ú[‹Œ‹L‹LKL‹]š\™Ú[‹[Û]™K[Ú[‹Œ‹L‹LKL‹]Ø]\‹[Y[Û‹\ÙYY[Ú[—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJŒMËŽLŠJ^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØÛÛœÝ][OXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JNØ\ÜÙ\™\]X[
][Kœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNØ\ÜÙ\™\]X[
][K™˜ÜË–Ì—JNÜXÚË˜[YO\–ÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÈˆÜXP›Þ—KšY[ŠNßB˜\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›Ü[ÚXÚÜÚ[ËMÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNÛ]ÍLMXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\›ÝÜÖÌMŽWVÌL×JNØ\ÜÙ\™\]X[
ÍLM‹™š[™[™Ë›ÝÜÖÌMŽWVÎJNØ\ÜÙ\
ÍLM‹œÛÝ\˜ÙPÚXÚË˜Ø[™Y]Kš[˜ÛY\ÊŽHŠJNØ\ÜÙ\™\]X[
ÍLM‹œ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÈˆÜXQÈ—KšY[ŠNØ\ÜÙ\
[›Ù\ÖÈˆÜXP›Þ—KšY[ŠNØÛÛœÛÛK›ÙÊ”LMˆÚ[Ù˜]ÛÝ™\˜YÙH[™Z\žHÚ][™\ˆÔSˆØ]H™\šYšYYŠNÂ‚‹ËÈLMÎˆZ\ÜÚ[™È›Ý]\ÎÈ™]Z[ˆ^XÝ™]š[Ý\ÈQÈ[™È›Ý›Ý]HÜ[ˆ›ÙXÝÈÈHÛÛ\]YØ[Ý[]Ü‹‚˜\ÜÙ\™Y\ÝšXÝ\]X[
›ÝÜËœÛXÙJŽLŠK›X\
Oœ–ÌL×JKÈŒMLML‹MËX\›ÛX]^™Y]Ú[™H‹ŒMLML‹LKY›]›Ý\™YX™Y\ˆ‹ŽNKNNKMËZ[™Ü™YY[Ë[\ÝY][™\‹Y›ÛÙ\ØY™]KX[™\Ý[™\™Ë\™YÝ[][ÛœËY^ÛY[™Ë[]˜XÙ]]XØ[\™YÝ[][ÛœÈ‹ŽNKNNKMË[XÝ[ÜÙK\Þ\\‹ŽNKNNKMË[™]]˜[\Ü\š][™]]˜[X[ÛÚÛ[™]]˜[YÜ˜Z[‹\Ü\š]\\™KYÜ˜Z[‹X[ÛÚÛ[Ü‹Y^˜K[™]]˜[X[ÛÚÛY[˜H‹ŒMLML‹[›Û‹X[ÛÚÛXËXÛÝ[\œ\[Ù‹X[ÛÚÛXËX™]™\˜YÙH‹ŽNKNNKMË[ÛYÛÙœXÝÜÙH‹ŽNKNNKMË\]Ë[Ü‹\[\Ý[›Û‹ŽNKNNKMË\]Ë[Ü‹\[\Ý\›Û‹ŒLLKL‹LL\XÚÛ\Ë[XYKYœ›ÛKYœZ]ËY˜ÜËLLKL‹LL‹ŒMLML‹LËLË\Ú\œžH—JNÂ™›ÜŠÛÛœÝˆÙˆ›ÝÜËœÛXÙJŽLŠJ^Ø\ÜÙ\™\]X[
–ÍK“Ü[ˆŠNØ\ÜÙ\™\]X[
–ÍWK”[™[™È[]Y]ŠNØÛÛœÝ][OXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\–ÌL×JNØ\ÜÙ\™\]X[
][Kœ™[X\ÙTÝ]\Ë““ÕÐT“Õ‘QŠNØ\ÜÙ\™\]X[
][K™˜ÜË–Ì—JNÜXÚË˜[YO\–ÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÈˆÜXP›Þ—KšY[ŠNßB˜\ÜÙ\™\]X[
›ÝÜÖÌÎMVÌ—KŒŒKŒ‹ŒÈŠNØ\ÜÙ\™\]X[
›ÝÜË™š[\ŠOœ–ÌWKœÝ\ÕÚ]
”XÚÛ\È
XYHœ›ÛHœZ]ÊHŠI‰œ–Ì—OOOHŒŒKŒ‹ŒLŠK›[™ÝJNØ\ÜÙ\™\]X[
›ÝÜË™š[\ŠOœ–ÌWKÓÝÙ\Ø\ÙJ
OOOHœÛÜ˜š]ÛŠK›[™ÝJNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÈˆÜXQÈ—KšY[ŠNØ\ÜÙ\
[›Ù\ÖÈˆÜXP›Þ—KšY[ŠNØÛÛœÛÛK›ÙÊ”LMÈY][Û˜[ÛÝ™\˜YÙH[™^\Ý[™ÈMÌÔSˆØ]H™\šYšYYŠNÂ‚˜ÛÛœÝ\Ú›[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÐ\ÚÙ[œÚ]]š]IÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÐ\ÚÙ[œÚ]]š]IÊJ
NÂ˜ÛÛœÝ\Ú˜\ÙO^Û[Ú\Ý\™N‰Í	Ë˜]‰ÌŒ	ËÝXÜ›ÜÙN‰ÌM‰Ë^›ÜÙN‰Ì	ËX[Ù^š[Ž‰Ì	Ë\Ú‰ÍKN	ßNÂ›]\ÚÛÝ[LØÛÛœÝ™\šYžP\ÚJ›ŠOOžÙ›Š
NØ\ÚÛÝ[
ÊßNÂ˜ÛÛœÝ\ÚJO^ßJOO˜\Ú›ŠË‹‹˜\Ú˜\ÙK‹‹œ_JNÂ™\šYžP\Ú


OOžÛ]X\Ú

NØ\ÜÙ\™\]X[
‹›Y]Ùœ™[][Û‹	Ù\]X[	ÊNØ\ÜÙ\™\]X[
‹œÙ[œÚ]]š]Kœ™[][Û‹	Ù\]X[	ÊNØ\ÜÙ\™\]X[
‹›Y]Ù™[›ÛZ[˜]Ü‹Œ
NØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	Ñ•SÐUQUÐÓÓTUQ	ÊNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\
‹œ™Y™\™[˜ÙSÛ›J_JNÂ™\šYžP\Ú


OO˜\ÜÙ\™\]X[
\Ú
Ø\Ú‰ÍKMÎNNNIßJK›Y]Ùœ™[][Û‹	Ø™[ÝÉÊJNÂ™\šYžP\Ú


OO˜\ÜÙ\™\]X[
\Ú
Ø\Ú‰ÍKNIßJK›Y]Ùœ™[][Û‹	ØX›Ý™IÊJNÂ™\šYžP\Ú


OOžÛ]X\Ú
Ù^›ÜÙN‰Ì‰ËX[Ù^š[Ž‰ÌÉË\Ú‰ÍKIßJNØ\ÜÙ\™\]X[
‹›Y]Ùœ™[][Û‹	Ø™[ÝÉÊNØ\ÜÙ\™\]X[
‹œÙ[œÚ]]š]Kœ™[][Û‹	ØX›Ý™IÊNØ\ÜÙ\
‹˜ÛÛ\\š\ÛÛÚ[™Ù\ÊNØ\ÜÙ\™\]X[
‹œÙ[œÚ]]š]K™[›ÛZ[˜]Ü‹MJ_JNÂ™\šYžP\Ú


OOžÛ]X\Ú
Ù^›ÜÙN‰Ì‰ËX[Ù^š[Ž‰ÌÉË\Ú‰ÍKŒLMIßJNØ\ÜÙ\™\]X[
‹œÙ[œÚ]]š]Kœ™[][Û‹	Ù\]X[	ÊNØ\ÜÙ\™\]X[
‹›Y]Ùœ™[][Û‹	Ø™[ÝÉÊ_JNÂ™\šYžP\Ú


OO˜\ÜÙ\™\]X[
\Ú
Ù^›ÜÙN‰Ì‰ËX[Ù^š[Ž‰ÌÉË\Ú‰ÍKŒLMNNIßJKœÙ[œÚ]]š]Kœ™[][Û‹	Ø™[ÝÉÊJNÂ™\šYžP\Ú


OO˜\ÜÙ\™\]X[
\Ú
Ù^›ÜÙN‰Ì‰ËX[Ù^š[Ž‰ÌÉË\Ú‰ÍKŒLMLIßJKœÙ[œÚ]]š]Kœ™[][Û‹	ØX›Ý™IÊJNÂ™›ÜŠÛÛœÝÈÙˆØš™XÝšÙ^\Ê\Ú˜\ÙJJY›ÜŠÛÛœÝˆÙˆÉÉË[[™Yš[™Y	Ó˜S‰Ë	Ò[™š[š]IË	ËLIË	ÌLIË	ÌKŒIË	ÌYKMIË	ÈIË	ÌH	Ë	ÌKI×JBˆ™\šYžP\Ú


OOžÛ]X\Ú
ÖÚ×NŸJNØ\ÜÙ\™\]X[
‹œÝ]K	Ú[˜[YZ[œ]	ÊNØ\ÜÙ\
‹›Z\ÜÚ[™Ëš[˜ÛY\ÊÊJNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	Ê_JNÂ™›ÜŠÛÛœÝHÙˆÞÙ˜]‰ÎM‰ßKÙ˜]‰Î	ËÝXÜ›ÜÙN‰ÌM‰ßKÙ^›ÜÙN‰ÍŒ	ßKÛX[Ù^š[Ž‰ÍŒ	ßKØ\Ú‰ÍŒŒIßKÙ^›ÜÙN‰ÌL	Ë\Ú‰ÍLIßWJBˆ™\šYžP\Ú


OO˜\ÜÙ\™\]X[
\Ú
JKœÝ]K	Û›Ûœ\ÚXØ[Z[œ]	ÊJNÂ™\šYžP\Ú


OO˜\ÜÙ\
\Ú
Û[Ú\Ý\™N‰ÍŒIßJKœ™XÛÜ™Y[Ú\Ý\™PX›Ý™M
JNÂ™\šYžP\Ú


OO˜\ÜÙ\
X\Ú

Kœ™XÛÜ™Y[Ú\Ý\™PX›Ý™M
JNÂ™\šYžP\Ú


OO˜\ÜÙ\
\Ú
ÜÝXÜ›ÜÙN‰ÌNŒIßJKœ™XÛÜ™YÝXÜ›ÜÙPX›Ý™LN
JNÂ™\šYžP\Ú


OO˜\ÜÙ\
X\Ú
ÜÝXÜ›ÜÙN‰ÌN	ßJKœ™XÛÜ™YÝXÜ›ÜÙPX›Ý™LN
JNÂ™\šYžP\Ú


OOžÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÉÈÜXQÉ×KšY[ŠNØ\ÜÙ\
[›Ù\ÖÉÈÜXP›Þ	×KšY[ŠNÙ›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\Ê\Ú˜\ÙJJ[›Ù\ÖÉÈÜXQÉÊÚ×K˜[YO]ŽÛ›Ù\ÖÉÈÜXQØ\Ú	×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ù\]X[KŒÉIÊJNØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[–ÌK^ÛÛ[š[˜ÛY\Ê	ÒÓ	ÊJNßJNÂ™\šYžP\Ú


OOžÜXÚË˜[YOLMŽNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÉÈÜXQÉ×KšY[ŠNØ\ÜÙ\
[›Ù\ÖÉÈÜXP›Þ	×KšY[ŠNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›[™Ý
NÙ›ÜŠÛÛœÝÈÙˆØš™XÝšÙ^\Ê\Ú˜\ÙJJX\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÉÊÚ×K˜[YK	ÉÊ_JNÂ™\šYžP\Ú


OOžÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÉÈÜXQÉ×KšY[ŠNØ\ÜÙ\
[›Ù\ÖÉÈÜXP›Þ	×KšY[ŠNÙ›ÜŠÛÛœÝÈÙˆØš™XÝšÙ^\Ê\Ú˜\ÙJJX\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÉÊÚ×K˜[YK	ÉÊNÛ›Ù\ÖÉÈÜXQš[™	×K˜[YOIÎNNNNNIÎÛ›Ù\ÖÉÈÜXQš[™	×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQÉ×KšY[ŠNÛ›Ù\ÖÉÈÜXQš[™	×K˜[YOIÉÎÛ›Ù\ÖÉÈÜXQš[™	×K›Ûš[œ]

NßJNÂ˜ÛÛœÛÛK›ÙÊ	ÔLNXÝX[RH\ÚÙ[œÚ]]š]H[™ÛØ]\Îˆ	ÊØ\ÚÛÝ[
ÉÈ\ÝÈ\ÜÙY	ÊNÂ‚˜ÛÛœÝ›ÝZ[‘›[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÔ›ÝZ[”™Y™\™[˜ÙIÊJ
NÂ˜ÛÛœÝXÚY]Q›[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÕ˜\šX[XÚY]T™Y™\™[˜ÙIÊJ
NÂ˜ÛÛœÝ›Ý˜\ÙO^Û[Ú\Ý\™N‰Í	Ë˜]‰ÌM‰ËÝXÜ›ÜÙN‰ÌLKŒ‰Ë^›ÜÙN‰Ì‰ËX[Ù^š[Ž‰ÌÉËš]›ÙÙ[Ž‰ÌË	Ë\Ú‰ÍIßNÂ˜ÛÛœÝ›ÝJO^ßJOOœ›ÝZ[‘›ŠË‹‹œ›Ý˜\ÙK‹‹œ_JNÛ]›ÝÛÝ[LØÛÛœÝ™\šYžT›ÝY›OžÙ›Š
NÜ›ÝÛÝ[
ÊßNÂ™\šYžT›Ý


OOžÛ]\›Ý

NØ\ÜÙ\™\]X[
™[›ÛZ[˜]Ü‹ŒËŽ
NØ\ÜÙ\™\]X[
œ›ÝZ[\ÔÛÛŒKŽLŠNØ\ÜÙ\™\]X[
œ›ÝZ[“TÓ‘‹Í
NØ\ÜÙ\™\]X[
œ™[][Û‹	Ù\]X[	ÊNØ\ÜÙ\™\]X[
˜Ø][ÙÝYP]Y]	Ñ•SÐUQUÐÓÓTUQ	ÊNØ\ÜÙ\™\]X[
œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\
œ™Y™\™[˜ÙSÛ›J_JNÂ™\šYžT›Ý


OO˜\ÜÙ\™\]X[
›Ý
Ûš]›ÙÙ[Ž‰ÌËŒÎNNNNIßJKœ™[][Û‹	Ø™[ÝÉÊJNÂ™\šYžT›Ý


OO˜\ÜÙ\™\]X[
›Ý
Ûš]›ÙÙ[Ž‰ÌËIßJKœ™[][Û‹	ØX›Ý™IÊJNÂ™\šYžT›Ý


OO˜\ÜÙ\™\]X[
›Ý
Ù^›ÜÙN‰Ì	ËX[Ù^š[Ž‰Ì	ßJK™[›ÛZ[˜]Ü‹ŽŽ
JNÂ™\šYžT›Ý


OO˜\ÜÙ\™\]X[
›Ý
Ù^›ÜÙN‰Ì	ËX[Ù^š[Ž‰Ì	ßJKœ™[][Û‹	Ø™[ÝÉÊJNÂ™\šYžT›Ý


OO˜\ÜÙ\
›Ý
Ø\Ú‰ÍÉßJKœ›ÝZ[”\Ð\ÚÛÛ™›XÝ
JNÂ™\šYžT›Ý


OO˜\ÜÙ\
\›Ý
Ø\Ú‰Í‹ŒL	ßJKœ›ÝZ[”\Ð\ÚÛÛ™›XÝ
JNÂ™\šYžT›Ý


OO˜\ÜÙ\
›Ý
Ø\Ú‰Í‹ŒLIßJKœ›ÝZ[”\Ð\ÚÛÛ™›XÝ
JNÂ™\šYžT›Ý


OO˜\ÜÙ\™\]X[
›Ý
Ø\Ú‰ÉßJKœÝ]K	Ü™Y™\™[˜ÙK[Û›IÊJNÂ™›ÜŠÛÛœÝÈÙˆÉÛ[Ú\Ý\™IË	Ù˜]	Ë	ÜÝXÜ›ÜÙIË	Ù^›ÜÙIË	ÛX[Ù^š[‰Ë	Ûš]›ÙÙ[‰×JY›ÜŠÛÛœÝ˜[ÙˆÉÉË[[™Yš[™Y	Ó˜S‰Ë	Ò[™š[š]IË	ËLIË	ÌLIË	ÌKŒIË	ÌYKMIË	ÈIË	ÌH	Ë	ÌKI×JBˆ™\šYžT›Ý


OOžÛ]\›Ý
ÖÚ×N˜[JNØ\ÜÙ\™\]X[
œÝ]K	Ú[˜[YZ[œ]	ÊNØ\ÜÙ\
›Z\ÜÚ[™Ëš[˜ÛY\ÊÊJNØ\ÜÙ\™\]X[
œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	Ê_JNÂ™›ÜŠÛÛœÝHÙˆÞÙ˜]‰ÎM‰ßKÙ^›ÜÙN‰Î	ßKÛX[Ù^š[Ž‰Î	ßKÛš]›ÙÙ[Ž‰ÌLŒIßKÛš]›ÙÙ[Ž‰ÌL	ßWJ]™\šYžT›Ý


OO˜\ÜÙ\™\]X[
›Ý
JKœÝ]K	Û›Ûœ\ÚXØ[Z[œ]	ÊJNÂ™\šYžT›Ý


OO˜\ÜÙ\
›Ý
Û[Ú\Ý\™N‰ÍŒIßJKœ™XÛÜ™Y[Ú\Ý\™PX›Ý™M
JNÂ™\šYžT›Ý


OO˜\ÜÙ\
\›Ý

Kœ™XÛÜ™Y[Ú\Ý\™PX›Ý™M
JNÂ™\šYžT›Ý


OO˜\ÜÙ\
›Ý
ÜÝXÜ›ÜÙN‰ÌNŒIßJKœ™XÛÜ™YÝXÜ›ÜÙPX›Ý™LN
JNÂ™\šYžT›Ý


OO˜\ÜÙ\
\›Ý
ÜÝXÜ›ÜÙN‰ÌN	ßJKœ™XÛÜ™YÝXÜ›ÜÙPX›Ý™LN
JNÂ™›ÜŠÛÛœÝÙ˜]‹Ø\HÙˆÖÉÌ	Ë	ÔÚÚ[[YY	ËKWKÉÌKIË	ÔÚÚ[[YY	ËKWKÉÌKLIË	ÓÝÈ˜]	ËKWKÉÎKŽNNNNNIË	ÓÝÈ˜]	ËKWKÉÌL	Ë	ÓYY][H˜]	ËKWKÉÌNKŽNNNNNIË	ÓYY][H˜]	ËKWKÉÌŒ	Ë	ÒYÚ˜]	ËKŒ—KÉÌŒŒIË	ÒYÚ˜]	ËKŒ—WJBˆ›ÜŠÛÛœÝØXÚY^XÝYHÙˆÖÊØ\KŒJKÑš^Y
ŠK	Ø™[ÝÉ×KØØ\Ñš^Y
ŠK	Ù\]X[	×KÊØ\
ËŒJKÑš^Y
ŠK	ØX›Ý™I×WJBˆ™\šYžT›Ý


OOžÛ]XXÚY]Q›ŠÙ˜]XÚY]N˜XÚYJNØ\ÜÙ\
˜\šX[œÝ\ÕÚ]
ŠJNØ\ÜÙ\™\]X[
˜ÙZ[[™ËØ\
NØ\ÜÙ\™\]X[
œ™[][Û‹^XÝY
NØ\ÜÙ\™\]X[
œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	Ê_JNÂ™›ÜŠÛÛœÝÈÙˆÉÙ˜]	Ë	ØXÚY]I×JY›ÜŠÛÛœÝHÙˆÉÉË[	ËLIË	ÌLIË	ÌYKM‰×J]™\šYžT›Ý


OO˜\ÜÙ\™\]X[
XÚY]Q›ŠÙ˜]‰ÌŒ	ËXÚY]N‰ÌKŒ‰ËÚ×Nœ_JKœÝ]K	Ú[˜[YZ[œ]	ÊJNÂ™\šYžT›Ý


OOžÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NÙ›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\Ê›Ý˜\ÙJJ[›Ù\ÖÉÈÜXQÉÊÚ×K˜[YO]ŽÛ›Ù\ÖÉÈÜXQØXÚY]I×K˜[YOIÌKIÎÛ›Ù\ÖÉÈÜXQÛš]›ÙÙ[‰×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ›ÝZ[”™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ù\]X[Í	IÊJNØ\ÜÙ\
›Ù\ÖÉÈÜXQÕ˜\šX[™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	ÓYY][H˜]	ÊJNØ\ÜÙ\
[›Ù\ÖÉÈÜXP›Þ	×KšY[ŠNØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ›ÝZ[”™\Ý[	×K˜Ú[™[–ÌK^ÛÛ[š[˜ÛY\Ê	ÒÓ	ÊJNßJNÂ™\šYžT›Ý


OOžÛ›Ù\ÖÉÈÜXQØ\Ú	×K˜[YOIÉÎÛ›Ù\ÖÉÈÜXQØ\Ú	×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ›ÝZ[”™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ù\]X[Í	IÊJNØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ý˜[Y˜[Y\ÉÊJNßJNÂ™\šYžT›Ý


OOžÜXÚË˜[YOLMŽNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÉÈÜXQÉ×KšY[ŠNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÛš]›ÙÙ[‰×K˜[YK	ÉÊNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQØXÚY]I×K˜[YK	ÉÊNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÔ›ÝZ[”™\Ý[	×K˜Ú[™[‹›[™Ý
NØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÕ˜\šX[™\Ý[	×K˜Ú[™[‹›[™Ý
NßJNÂ˜ÛÛœÛÛK›ÙÊ	ÔLNHXÝX[RHÛÛ™][Û˜[›ÝZ[‹YX\Ý\™Y˜\šX[ØXÚY]H[™ÛØ]\Îˆ	ÊÜ›ÝÛÝ[
ÉÈ\ÝÈ\ÜÙY	ÊNÂ˜ÛÛœÝ™Y[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÔÜÜÜ\Ô™Y™\™[˜ÙIÊJ
NÂ˜ÛÛœÝT™Y[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÐ[[ÞY[™Y™\™[˜ÙIÊJ
NÂ›]YÛÝ[LØÛÛœÝ™\šYžPYY›OžÙ›Š
NØYÛÝ[
ÊßNÂ™›ÜŠÛÛœÝX]š^ÙˆÉÔÛÛ	Ë	ÐÛÛœÝ[YY	×JY›ÜŠÛÛœÝÝ˜[™[][Û—HÙˆÖÉÌŽNNKŽNNNNNIË	Ø™[ÝÉ×KÉÌÌ	Ë	Ù\]X[	×KÉÌÌŒIË	ØX›Ý™I×WJ]™\šYžPY


OOžÛ]O\™YŠÖÉØYY	ÊÛX]š^N˜[ÉÝÝ[	ÊÛX]š^N˜[KX]š^
NØ\ÜÙ\™\]X[
K˜YY™[][Û‹™[][ÛŠNØ\ÜÙ\™\]X[
KÝ[™[][Û‹™[][ÛŠNØ\ÜÙ\™\]X[
Kœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\™\]X[
K˜Ø][ÙÝYP]Y]	Ñ•SÐUQUÐÓÓTUQ	ÊNßJNÂ™\šYžPY


OOžÛ]O\™YŠØYYÛÛœÝ[YY‰ÌŒ	ËÝ[ÛÛœÝ[YY‰ÌÍL	ßK	ÐÛÛœÝ[YY	ÊNØ\ÜÙ\™\]X[
K˜YY™[][Û‹	Ø™[ÝÉÊNØ\ÜÙ\™\]X[
KÝ[™[][Û‹	ØX›Ý™IÊNØ\ÜÙ\
\K›X\ÜÐÛÛ™›XÝ
NßJNÂ™\šYžPY


OO˜\ÜÙ\
™YŠØYYÛÛ‰ÌÌŒIËÝ[ÛÛ‰ÌÌ	ßK	ÔÛÛ	ÊK›X\ÜÐÛÛ™›XÝ
JNÂ™\šYžPY


OO˜\ÜÙ\™\]X[
™YŠØYYÛÛ‰Ì	ËÝ[ÛÛ‰Ì	ßK	ÐÛÛœÝ[YY	ÊKœÝ]K	Ú[˜[YZ[œ]	ÊJNÂ™\šYžPY


OO˜\ÜÙ\™\]X[
™YŠßK	ÕXIÊKœÝ]K	Ú[˜[Y[X]š^	ÊJNÂ˜ÛÛœÝP˜\ÙO^ØÛÛœÝ[YY˜]‰ÌŒ	ËÛÛœÝ[YY’N‰ÌŒ	ËÛÛœÝ[YY’‰Í	ËÛÛœÝ[YYÎ‰ÌŒ	ßNÂ™›ÜŠÛÛœÝÚÙ^K˜[ËÙ]HÙˆÖÉØÛÛœÝ[YY’IËÉÌNKŽNNNNNIË	ÌŒ	Ë	ÌŒŒI×KOœ˜šKœ™[][Û—KÉØÛÛœÝ[YY’	ËÉÌÎKŽNNNNNIË	Í	Ë	ÍŒI×KOœ˜šœ™[][Û—KÉØÛÛœÝ[YYÉËÉÌNNKŽNNNNNIË	ÌŒ	Ë	ÌŒŒI×KOœœ×WJY›ÜŠÛÛœÝÚK˜[HÙˆ˜[Ë™[šY\Ê
J]™\šYžPY


OOžÛ]OXT™YŠË‹‹˜P˜\ÙKÚÙ^WN˜[JNØ\ÜÙ\™\]X[
Ù]
JKÉØ™[ÝÉË	Ù\]X[	Ë	ØX›Ý™I×VÚWJNØ\ÜÙ\™\]X[
Kœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\
K›Z^YÜ›Ý\
NßJNÂ™\šYžPY


OOžÛ]OXT™YŠP˜\ÙJNØ\ÜÙ\™\]X[
K˜šK˜[YKL
NØ\ÜÙ\™\]X[
K˜š˜[YKŒ
NØ\ÜÙ\™\]X[
K˜Ø][ÙÝYP]Y]	Ñ•SÐUQUÐÓÓTUQ	ÊNßJNÂ™\šYžPY


OO˜\ÜÙ\™\]X[
T™YŠË‹‹˜P˜\ÙKÛÛœÝ[YY˜]‰Ì	ßJKœÝ]K	Û›Ûœ\ÚXØ[Z[œ]	ÊJNÂ™\šYžPY


OOžÛ]OXT™YŠØÛÛœÝ[YY˜]‰Ì	ËÛÛœÝ[YY’N‰Ì	ËÛÛœÝ[YY’‰Ì	ËÛÛœÝ[YYÎ‰Ì	ßJNØ\ÜÙ\™\]X[
K˜šK[
NØ\ÜÙ\™\]X[
K˜š[
NØ\ÜÙ\
\K›Z^YÜ›Ý\
NßJNÂ™\šYžPY


OO˜\ÜÙ\
XT™YŠË‹‹˜P˜\ÙKÛÛœÝ[YY’‰Ì	ËÛÛœÝ[YYÎ‰Ì	ßJK›Z^YÜ›Ý\
JNÂ™›ÜŠÛÛœÝ˜[YHÙˆÉÉË[[™Yš[™Y	Ó˜S‰Ë	Ò[™š[š]IË	ËLIË	ÌLŒIË	ÌŒIË	ÌYKM‰Ë	ÈIË	ÌH	×JY›ÜŠÛÛœÝÈÙˆÉØYYÛÛ	Ë	ÝÝ[ÛÛ	×J]™\šYžPY


OOžÛ]O\™YŠØYYÛÛ‰ÌIËÝ[ÛÛ‰Ì‰ËÚ×N˜[Y_K	ÔÛÛ	ÊNØ\ÜÙ\™\]X[
KœÝ]K	Ú[˜[YZ[œ]	ÊNØ\ÜÙ\
K›Z\ÜÚ[™Ëš[˜ÛY\ÊÊJNßJNÂ™›ÜŠÛÛœÝ˜[YHÙˆÉÉË[[™Yš[™Y	Ó˜S‰Ë	Ò[™š[š]IË	ËLIË	ÌLŒIË	ÌŒIË	ÌYKM‰Ë	ÈIË	ÌH	×JY›ÜŠÛÛœÝÈÙˆØš™XÝšÙ^\ÊP˜\ÙJJ]™\šYžPY


OOžÛ]OXT™YŠË‹‹˜P˜\ÙKÚ×N˜[Y_JNØ\ÜÙ\™\]X[
KœÝ]K	Ú[˜[YZ[œ]	ÊNØ\ÜÙ\
K›Z\ÜÚ[™Ëš[˜ÛY\ÊÊJNßJNÂ™\šYžPY


OOžÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NÙ›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\ÊË‹‹˜P˜\ÙKYYÛÛ‰ÌL	ËÝ[ÛÛ‰ÌÍL	ËYYÛÛœÝ[YY‰Ì	ËÝ[ÛÛœÝ[YY‰ÌL	ËÚ[™ÛÛ‰Ü]X[YšYY	ËÜTÛÛ‰ÍIËY]ÙÛÛ‰ÜÞ[]XÈY]Ù	ËØÛÜTÛÛ‰ÙØÝ[Y[Y	Ë›Ý]TÛÛ‰ØYÜY	ËÚ[™ÛÛœÝ[YY‰Ü]X[YšYY	ËÜTÛÛœÝ[YY‰ÍIËY]ÙÛÛœÝ[YY‰ÜÞ[]XÈY]Ù	ËØÛÜTÛÛœÝ[YY‰ÙØÝ[Y[Y	Ë›Ý]TÛÛœÝ[YY‰Ý˜[Y]YX[\›˜]IË[]šY[˜ÙN‰Ù›Ü›][][Û‰ßJJ[›Ù\ÖÉÈÜXQÉÊÚ×K˜[YO]ŽÛ›Ù\ÖÉÈÜXQØÛÛœÝ[YY’I×K›Ûš[œ]

NÛ][›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKO[›Ù\ÖÉÈÜXQÐT™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊNØ\ÜÙ\
š[˜ÛY\Ê	ÛXˆÝ[X›Ý™IÊJNØ\ÜÙ\
š[˜ÛY\Ê	ÐXÝX[ÛÛœÝ[YY›ÛÙ	ÊJNØ\ÜÙ\
Kš[˜ÛY\Ê	Ù\]X[L	ÊJNØ\ÜÙ\
Kš[˜ÛY\Ê	Ó›ÝHNM‰ÊJNØ\ÜÙ\
[›Ù\ÖÉÈÜXP›Þ	×KšY[ŠNßJNÂ™\šYžPY


OOžÜXÚË˜[YOLMŽNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÉÈÜXQÉ×KšY[ŠNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQØÛÛœÝ[YY’I×K˜[YK	ÉÊNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›[™Ý
NØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÐT™\Ý[	×K˜Ú[™[‹›[™Ý
NßJNÂ˜ÛÛœÛÛK›ÙÊ	ÔLŒÜšYÚ[˜[Ø^™]H›Ý™[˜[˜ÙH
ÈY]]™HXYÛ›ÜÝXÎˆ	ÊØYÛÝ[
ÉÈ\ÝÈ\ÜÙY	ÊNÂ˜ÛÛœÝX”™Y[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÔÜÜÜ\ÓX”™Y™\™[˜ÙIÊJ
NÂ˜ÛÛœÝ]šY[˜ÙT™Y[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÐ[[ÞY[]šY[˜ÙIÊJ
NÂ›]XÛÝ[LØÛÛœÝ›Y›OžÙ›Š
NÛXÛÝ[
ÊßNÂ˜ÛÛœÝ^ØYYÛÛ‰ÌL	ËÝ[ÛÛ‰ÌÌ	ËÜTÛÛ‰Í‰ËÚ[™ÛÛ‰Ü]X[YšYY	ËØÛÜTÛÛ‰ÙØÝ[Y[Y	Ë›Ý]TÛÛ‰ØYÜY	ËY]ÙÛÛ‰ÜÞ[]XÈ˜[Y]Y›ØÙY\™IßNÂ›


OOžØÛÛœÝO[X”™YŠ‹	ÔÛÛ	ÊNØ\ÜÙ\™\]X[
KœÝ]K	Ü]X[YšYY\™Y™\™[˜ÙIÊNØ\ÜÙ\™\]X[
KÝ[™[][Û‹	Ù\]X[	ÊNØ\ÜÙ\™\]X[
Kœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\™\]X[
K˜Ø][ÙÝYP]Y]	Ñ•SÐUQUÐÓÓTUQ	Ê_JNÂ™›ÜŠÛÛœÝÙ^HÙˆÉÜØÛÜTÛÛ	Ë	ÛY]ÙÛÛ	×JY›ÜŠÛÛœÝ˜[YHÙˆÉÉË[[™Yš[™Y	È	×J]›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹ÚÙ^WN˜[Y_K	ÔÛÛ	ÊKœÝ]K	ÛY]ÙY]šY[˜ÙK[Z\ÜÚ[™ÉÊJNÂ›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹ØÛÜTÛÛ‰Ý[™\šYšYY	ßK	ÔÛÛ	ÊKœÝ]K	ÛY]ÙY]šY[˜ÙK[Z\ÜÚ[™ÉÊJNÂ™›ÜŠÛÛœÝ›Ý]HÙˆÉÉË[	Ý[šÛ›ÝÛ‰Ë	Ù˜Y	Ë	ÛÝ\‰×J]›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹›Ý]TÛÛœ›Ý]_K	ÔÛÛ	ÊKœÝ]K	ÛY]Ù\›Ý]K[Z\ÜÚ[™ÉÊJNÂ›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹›Ý]TÛÛ‰Ý˜[Y]YX[\›˜]IßK	ÔÛÛ	ÊKœÝ]K	Ü]X[YšYY\™Y™\™[˜ÙIÊJNÂ›


OO˜\ÜÙ\™\]X[
X”™YŠ‹	ÐÛÛœÝ[YY	ÊKœÝ]K	ÛY]ÙY]šY[˜ÙK[Z\ÜÚ[™ÉÊJNÂ›


OO˜\ÜÙ\™\]X[
X”™YŠ‹	Ý[šÛ›ÝÛ‰ÊKœÝ]K	Ú[˜[Y[X]š^	ÊJNÂ™›ÜŠÛÛœÝÝ˜[Ý]WHÙˆÖÉÌ	Ë	Ø™[ÝË\]X[]][Û‹[[Z]	×KÉÍKŽNNNNNIË	Ø™[ÝË\]X[]][Û‹[[Z]	×KÉÍ‰Ë	Ü]X[YšYY\™Y™\™[˜ÙI×KÉÍ‹ŒIË	Ü]X[YšYY\™Y™\™[˜ÙI×WJ]›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹Ý[ÛÛ˜[K	ÔÛÛ	ÊKœÝ]KÝ]JJNÂ™›ÜŠÛÛœÝˆÙˆÉÉË[	Ì	Ë	ËLIË	Ó˜S‰Ë	ÌYKM‰×J]›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹ÜTÛÛŸK	ÔÛÛ	ÊKœÝ]K	Ü]X[]][Û‹Y]šY[˜ÙK[Z\ÜÚ[™ÉÊJNÂ™›ÜŠÛÛœÝÚ[™ÙˆÉÛ™	Ë	ÛÜI×J^Âˆ›ÜŠÛÛœÝ˜[ÙˆÉÌ	Ë	Í‰Ë	ÌL	×J]›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹Ú[™ÛÛšÚ[™Ý[ÛÛ˜[K	ÔÛÛ	ÊKœÝ]K	ØÙ[œÛÜ™Y\Ú[XÛÛ™›XÝ	ÊJNÂˆ›ÜŠÛÛœÝØ›Ý[™™[HÙˆÖÉÌŽNNKŽNNNNNIË	Ø™[ÝÉ×KÉÌÌ	Ë	Ù\]X[	×KÉÌÌŒIË	ØX›Ý™I×WJ]›


OOžØÛÛœÝO[X”™YŠË‹‹›‹Ú[™ÛÛšÚ[™Ý[ÛÛ‰ÉËÜTÛÛ˜›Ý[™K	ÔÛÛ	ÊNØ\ÜÙ\™\]X[
KœÝ]K	ØÙ[œÛÜ™Y	ÊNØ\ÜÙ\™\]X[
K˜›Ý[™™[][Û‹™[
NØ\ÜÙ\™\]X[
KÝ[™[][Û‹[™Yš[™Y
NØ\ÜÙ\™\]X[
K›X\ÜÐÛÛ™›XÝ[™Yš[™Y
NØ\ÜÙ\™\]X[
Kœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	Ê_JNÂˆ›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹Ú[™ÛÛšÚ[™Ý[ÛÛ‰ÉËÜTÛÛ‰Ì	ßK	ÔÛÛ	ÊKœÝ]K	Ü™\Ü[™ËX›Ý[™[Z\ÜÚ[™ÉÊJNÂŸB›


OO˜\ÜÙ\™\]X[
X”™YŠË‹‹›‹Ú[™ÛÛ‰ÉßK	ÔÛÛ	ÊKœÝ]K	Ü™\Ý[]\K[Z\ÜÚ[™ÉÊJNÂ›


OOžÛ]O[X”™YŠË‹‹›‹YYÛÛ‰ÉßK	ÔÛÛ	ÊNØ\ÜÙ\™\]X[
KœÝ]K	Ù›Ü›][][Û‹Y]šY[˜ÙK[Z\ÜÚ[™ÉÊNØ\ÜÙ\™\]X[
KÝ[™[][Û‹	Ù\]X[	ÊNØ\ÜÙ\™\]X[
K›X\ÜÐÛÛ™›XÝ[™Yš[™Y
_JNÂ›


OO˜\ÜÙ\™\]X[
]šY[˜ÙT™YŠP˜\ÙJKœÝ]K	Ù]šY[˜ÙK[Z\ÜÚ[™ÉÊJNÂ›


OO˜\ÜÙ\™\]X[
]šY[˜ÙT™YŠË‹‹˜P˜\ÙK[]šY[˜ÙN‰ØÛÛÜš[Y]šXË][œ™\ÛÛ™Y	ßJKœÝ]K	Ú[\™™\™[˜ÙK][œ™\ÛÛ™Y	ÊJNÂ›


OO˜\ÜÙ\™\]X[
]šY[˜ÙT™YŠË‹‹˜P˜\ÙK[]šY[˜ÙN‰Ý˜[Y]Y[X‰ßJKœÝ]K	ÛY]Ù\›Ý]K[Z\ÜÚ[™ÉÊJNÂ›


OO˜\ÜÙ\™\]X[
]šY[˜ÙT™YŠË‹‹˜P˜\ÙK[]šY[˜ÙN‰Ý˜[Y]Y[X‰Ë[]]Üš]N‰Ý[šÛ›ÝÛ‰ßJKœÝ]K	ÛY]Ù\›Ý]K[Z\ÜÚ[™ÉÊJNÂ™›ÜŠÛÛœÝ]ˆÙˆÉÙ›Ü›][][Û‰Ë	Ý˜[Y]Y[X‰×J]›


OOžÛ]OY]šY[˜ÙT™YŠË‹‹˜P˜\ÙK[]šY[˜ÙN™]‹[]]Üš]N‰ØYÜY	ßJNØ\ÜÙ\™\]X[
KœÝ]K	Ü™Y™\™[˜ÙK[Û›IÊNØ\ÜÙ\
K›Z^YÜ›Ý\
NØ\ÜÙ\™\]X[
Kœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\™\]X[
K™]šY[˜ÙK]Š_JNÂ›


OOžÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NÙ›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\ÊË‹‹›‹‹‹˜P˜\ÙKÚ[™ÛÛ‰Û™	ËÝ[ÛÛ‰ÉË[]šY[˜ÙN‰ØÛÛÜš[Y]šXË][œ™\ÛÛ™Y	ßJJ[›Ù\ÖÉÈÜXQÉÊÚ×K˜[YO]ŽÛ›Ù\ÖÉÈÜXQÚÚ[™ÛÛ	×K›Û˜Ú[™ÙJ
NÛ][›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKO[›Ù\ÖÉÈÜXQÐT™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊNØ\ÜÙ\
š[˜ÛY\Ê	Ó›È^XÝÝ[T™\Ý[	ÊJNØ\ÜÙ\
\š[˜ÛY\Ê	ÛXˆÝ[	ÊJNØ\ÜÙ\
Kš[˜ÛY\Ê	Ú[\™™\™[˜ÙH[œ™\ÛÛ™Y	ÊJNØ\ÜÙ\
XKš[˜ÛY\Ê	Ù\]X[L	ÊJNØ\ÜÙ\
[›Ù\ÖÉÈÜXP›Þ	×KšY[Š_JNÂ›


OOžÛ›Ù\ÖÉÈÜXQÝÝ[ÛÛ	×K˜[YOIÌ	ÎÛ›Ù\ÖÉÈÜXQÝÝ[ÛÛ	×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	ÐÛX\ˆHÚ[ÛÛ˜Ù[˜][Û‰ÊJ_JNÂ›


OOžÛ›Ù\ÖÉÈÜXQÚÚ[™ÛÛ	×K˜[YOIÜ]X[YšYY	ÎÛ›Ù\ÖÉÈÜXQÝÝ[ÛÛ	×K˜[YOIÍ‰ÎÛ›Ù\ÖÉÈÜXQÚÚ[™ÛÛ	×K›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	ÛXˆÝ[™[ÝÉÊJ_JNÂ›


OOžÜXÚË˜[YOLMŽNÜXÚË›Û˜Ú[™ÙJ
NÙ›ÜŠÛÛœÝÈÙˆÉÛY]ÙÛÛ	Ë	ÚÚ[™ÛÛ	Ë	ÜØÛÜTÛÛ	Ë	Ü›Ý]TÛÛ	Ë	ÛÜTÛÛ	Ë	Ø[]šY[˜ÙIË	Ø[]]Üš]I×JX\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÉÊÚ×K˜[YK	ÉÊNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›[™Ý
NØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÐT™\Ý[	×K˜Ú[™[‹›[™Ý
_JNÂ˜ÛÛœÛÛK›ÙÊ	ÔLŒHX›Ü˜]ÜžH›Ý™[˜[˜ÙKÙ[œÛÜ™Y™\Ý[[™[\™™\™[˜ÙHÛØ]\Îˆ	ÊÛXÛÝ[
ÉÈ\ÝÈ\ÜÙY	ÊNÂ‚˜ÛÛœÝ™\ÜY\Ú›[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÔ™\ÜY\Ú™Y™\™[˜ÙIÊJ
NÂ˜ÛÛœÝ\˜\ÙO^Ü™\ÜY\Ú‰ÎKŒÉË™\ÜY\Ú˜\Ú\Î‰Û[Ú\Ý\™KY˜]XYY\ÝYØ\‹Yœ™YIË™\ÜY\ÚY]Ù‰ÙœÜØZKLKŒ	Ë\ÚÛÛ\ÜÚ][Û‘]šY[˜ÙN‰ÙØÝ[Y[Y	Ë^›ÜÙN‰Ì	ËX[Ù^š[Ž‰Ì	ßNÂ›]\ÛÝ[LØÛÛœÝ˜OY›OžÙ›Š
NØ\ÛÝ[
ÊßNÂ™›ÜŠÛÛœÝÝ‹™[HÙˆÖÉÎKŒŽNNNNIË	Ø™[ÝÉ×KÉÎKŒÉË	Ù\]X[	×KÉÎKŒÌIË	ØX›Ý™I×WJ^Âˆ›ÜŠÛÛœÝÙ^X[Ý]WHÙˆÖÉÌ	Ë	Ì	Ë	Ü™\ØÜšX™Y[Y]Ù\™Y™\™[˜ÙI×KÉÌŒIË	Ì	Ë	Ü™\ØÜšX™Y[Y]Ù\™Y™\™[˜ÙI×KÉÌ	Ë	ÌŒIË	Ü™\ØÜšX™Y[Y]Ù\™Y™\™[˜ÙI×WJ]˜J

OOžØÛÛœÝ\™\ÜY\Ú›ŠË‹‹˜\˜\ÙK™\ÜY\Ú‹^›ÜÙN™^X[Ù^š[Ž›X[JNØ\ÜÙ\™\]X[
‹œ™[][Û‹™[
NØ\ÜÙ\™\]X[
‹œÝ]KÝ]JNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	Ñ•SÐUQUÐÓÓTUQ	Ê_JNÂŸB™›ÜŠÛÛœÝˆÙˆÉÉË	Ø\Ë\ÛÛ	Ë	ÙžIË	ÛÝ\‰×J]˜J

OOžØÛÛœÝ\™\ÜY\Ú›ŠË‹‹˜\˜\ÙK™\ÜY\Ú˜\Ú\ÎŸJNØ\ÜÙ\™\]X[
‹œÝ]K	Ø˜\Ú\Ë[Z\ÜÚ[™Ë[Ü‹Z[˜ÛÛ\]X›IÊNØ\ÜÙ\™\]X[
‹œ™[][Û‹[™Yš[™Y
_JNÂ™›ÜŠÛÛœÝˆÙˆÉÉË	Øš\Ë[Û›IË	ÛÝ\‰×J]˜J

OOžØÛÛœÝ\™\ÜY\Ú›ŠË‹‹˜\˜\ÙK™\ÜY\ÚY]ÙŸJNØ\ÜÙ\™\]X[
‹œÝ]K	ÛY]ÙY]šY[˜ÙK[Z\ÜÚ[™ÉÊNØ\ÜÙ\™\]X[
‹œ™[][Û‹[™Yš[™Y
_JNÂ™›ÜŠÛÛœÝˆÙˆÉÉË	ËLIË	ÌLIË	ÎKŒÌIË	Ó˜S‰Ë	ÌYKM‰×J]˜J

OO˜\ÜÙ\™\]X[
™\ÜY\Ú›ŠË‹‹˜\˜\ÙK™\ÜY\ÚŸJKœÝ]K	Ú[˜[Y\™\Ý[	ÊJNÂ™›ÜŠÛÛœÝÈÙˆÉÙ^›ÜÙIË	ÛX[Ù^š[‰Ë	Ø\ÚÛÛ\ÜÚ][Û‘]šY[˜ÙI×J]˜J

OOžØÛÛœÝ\™\ÜY\Ú›ŠË‹‹˜\˜\ÙKÚ×N‰ÉßJNØ\ÜÙ\™\]X[
‹œÝ]K	ØÛÛ\ÜÚ][Û‹][™\šYšYY	ÊNØ\ÜÙ\™\]X[
‹œ™[][Û‹[™Yš[™Y
_JNÂ˜J

OOžÜXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NÙ›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\Ê\˜\ÙJJ[›Ù\ÖÉÈÜXQÉÊÚ×K˜[YO]ŽÛ›Ù\ÖÉÈÜXQÜ™\ÜY\Ú	×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\ÜY\Ú™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ù\]X[KŒÉIÊJNØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ñ[\ˆ˜[Y˜[Y\ÉÊJ_JNÂ˜J

OOžÛ›Ù\ÖÉÈÜXQÙ^›ÜÙI×K˜[YOIÌIÎÛ›Ù\ÖÉÈÜXQÙ^›ÜÙI×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQÔ™\ÜY\Ú™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	ÌKŒÝ[\Ù\È]ÈX›\ÚYKŒŒHYY\ÝYØ\ˆ[œ]	ÊJ_JNÂ˜J

OOžÛ›Ù\ÖÉÈÜXQÜ™\ÜY\Ú˜\Ú\É×K˜[YOIÙžIÎÛ›Ù\ÖÉÈÜXQÜ™\ÜY\Ú˜\Ú\É×K›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÉÈÜXQÔ™\ÜY\Ú™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ù\]X[KŒÉIÊJ_JNÂ˜J

OOžÜXÚË˜[YOLMŽNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÉÈÜXQÜ™\ÜY\Ú	×K˜[YJNØ\ÜÙ\
[›Ù\ÖÉÈÜXQÜ™\ÜY\ÚY]Ù	×K˜[YJNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQÔ™\ÜY\Ú™\Ý[	×K˜Ú[™[‹›[™Ý
_JNÂ˜ÛÛœÛÛK›ÙÊ	ÔLŒˆ[™\[™[™\ÜY\Ú˜\Ú\È[™Y]ÙZ^YXØ\˜›ÚY˜]H[™Ý[HÝ]HØ]\Îˆ	ÊØ\ÛÝ[
ÉÈ\ÝÈ\ÜÙY	ÊNÂ‚‹ËÈLŒÈØ][ÙÝYH™\ÛÛ][Ûˆ\ÝÎˆ[]Y]Ý]\È™]™\ˆ™XÛÛY\ÈÒÕH™[X\ÙK‚˜\ÜÙ\™\]X[
›ÝÜÖÌMŽWVÍK	Ñ[]Y]ÛÛ\]Y	ÊNÂ˜\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË˜ÛÛ\]YÚXÚÜÚ[ËŒŠNÂ˜\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNÂ˜\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›Ü[ÚXÚÜÚ[ËMÊNÂ˜\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNÂ˜ÛÛœÝÍLŒÏXË”TÕ—ÐÐUSÑÕQK™š[™
OOœKšYOO\›ÝÜÖÌMŽWVÌL×JNÂ˜\ÜÙ\™\]X[
ÍLŒËœ™]šY]ÔÝ]\Ë	Ñ•SUQUÓÓTUQ8 (ˆÒÕHU’QSÑHÓ	ÊNÂ˜\ÜÙ\™\]X[
ÍLŒËœ™[X\ÙTÝ]\Ë	Ó“ÕÐT“Õ‘Q	ÊNÂ˜\ÜÙ\
ÍLŒËœÛÝ\˜ÙPÚXÚË”LŒËš[˜ÛY\Ê	Ó›È[œš[YÜ›Ý\\Ý[H›Ü›][IÊJNÂœXÚË˜[YOLMÌÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÉÈÜXQÉ×KšY[ŠNÂ˜ÛÛœÝLŒÏ[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆÔ™XY\˜Ù[	ÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÔÜÜÜ\ÓX”™Y™\™[˜ÙIÊJ
NÂ›]MLŒÏ\LŒÊØYYÛÛ‰ÌÌ	ËYY]šY[˜ÙTÛÛ‰ÙØÝ[Y[Y	ËÝ[ÛÛ‰ÉËÚ[™ÛÛ‰ÉËÜTÛÛ‰ÉËY]ÙÛÛ‰ÉËØÛÜTÛÛ‰ÉË›Ý]TÛÛ‰ÉßK	ÔÛÛ	ÊNÂ˜\ÜÙ\™\]X[
MLŒË˜YY™[][Û‹	Ù\]X[	ÊNØ\ÜÙ\™\]X[
MLŒË˜Ø][ÙÝYP]Y]	Ñ•SÐUQUÐÓÓTUQ	ÊNØ\ÜÙ\™\]X[
MLŒËœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNÂœMLŒÏ\LŒÊØYYÛÛ‰ÌÌ	ËYY]šY[˜ÙTÛÛ‰Ý[šÛ›ÝÛ‰ËÝ[ÛÛ‰ÉËÚ[™ÛÛ‰ÉËÜTÛÛ‰ÉËY]ÙÛÛ‰ÉËØÛÜTÛÛ‰ÉË›Ý]TÛÛ‰ÉßK	ÔÛÛ	ÊNÂ˜\ÜÙ\™\]X[
MLŒË˜YY™[][Û‹[
NØ\ÜÙ\™\]X[
MLŒËœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNÂ™›ÜŠÛÛœÝˆÙˆÉÌŽNNKŽNNNNNIË	ÌÌ	Ë	ÌÌŒI×J^ÂˆÛÛœÝO\LŒÊØYYÛÛ‹YY]šY[˜ÙTÛÛ‰ÙØÝ[Y[Y	ËÝ[ÛÛ‰ÉËÚ[™ÛÛ‰ÉËÜTÛÛ‰ÉËY]ÙÛÛ‰ÉËØÛÜTÛÛ‰ÉË›Ý]TÛÛ‰ÉßK	ÔÛÛ	ÊNÂˆ\ÜÙ\™\]X[
K˜YY™[][Û‹OOIÌŽNNKŽNNNNNIÏÉØ™[ÝÉÎOOIÌÌ	ÏÉÙ\]X[	Î‰ØX›Ý™IÊNÂŸB˜ÛÛœÛÛK›ÙÊ	ÔLŒÈZ\žHÚ][™\ˆØ][ÙÝYK\[H™\ÛÛ][Ûˆ[™ÒÕHÓØ]\È\ÜÙY	ÊNÂ‚‹ËÈL[š\]YH˜XÚÙ\Žˆ[˜[ZXÈÛÝ™\˜YÙK^XÝ\XØ]HX\[™È\ÝÜžKÝX›HQË‚˜ÛÛœÝ˜XÚÙ\‘›[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[ÛˆZ[[š\]YP]Y]˜XÚÙ\‰ÊK[™[š[™^ÙŠ	ØÛÛœÝ]Y]˜XÚÙ\IÊJJÉÎÜ™]\›ˆZ[[š\]YP]Y]˜XÚÙ\‰ÊJ
NÂ˜ÛÛœÝL]˜XÚÙ\‘›Š›ÝÜÊNÂ˜\ÜÙ\™Y\ÝšXÝ\]X[
LœÝ]ËÝÝ[[š\]YNÌ\Ý[˜Ý]Y]YŒŒËÜ[•[š\]YNMË[X™\™YÚXÚÜÚ[ÎÌËÛÛ\]YÚXÚÜÚ[ÎŒŒ‹Ü[ÚXÚÜÚ[ÎMË™\X]™XÛÜ™ÎŒË™\X]Ü›Ý\ÎŒßJNÂ˜\ÜÙ\
›Ù\ÖÉÈÜXPÛÝ™\˜YÙTÝ[[X\žI×K^ÛÛ[š[˜ÛY\Ê	ÌŒÈÈÌ[š\]YH›ÙXÝÈ[H]Y]Y
ŽKŒ	JIÊJNÂ˜\ÜÙ\
›Ù\ÖÉÈÜXQ\XØ]TÝ[[X\žI×K^ÛÛ[š[˜ÛY\Ê	ÌÈ^˜H\ÝÜšXØ[™XÛÜ™ÉÊJNÂ˜\ÜÙ\™Y\ÝšXÝ\]X[
L™Ü›Ý\Ë™š[\ŠÏO™Ëœ›ÝÜË›[™ÝŒJK›X\
ÏO™Ëœ›ÝÜË›X\
Oœ–ÌJJKÖÍËLÍWKÌNLL×KÌNKLŒ—WJNÂ››Ù\ÖÉÈÜXQš[™	×K˜[YOIÉÎÛ›Ù\ÖÉÈÜXTÝ]\É×K˜[YOIÉÎÛ›Ù\ÖÉÈÜXTÝ]\É×K›Û˜Ú[™ÙJ
NØ\ÜÙ\™\]X[
XÚË˜Ú[™[‹›[™ÝÌ
NÂ››Ù\ÖÉÈÜXTÝ]\É×K˜[YOIÑ[]Y]ÛÛ\]Y	ÎÛ›Ù\ÖÉÈÜXTÝ]\É×K›Û˜Ú[™ÙJ
NØ\ÜÙ\™\]X[
XÚË˜Ú[™[‹›[™ÝŒÊNÂ››Ù\ÖÉÈÜXTÝ]\É×K˜[YOIÚ\ÝÜžIÎÛ›Ù\ÖÉÈÜXTÝ]\É×K›Û˜Ú[™ÙJ
NØ\ÜÙ\™\]X[
XÚË˜Ú[™[‹›[™ÝÌÊNÂ››Ù\ÖÉÈÜXTÝ]\É×K˜[YOIÙ\XØ]\ÉÎÛ›Ù\ÖÉÈÜXTÝ]\É×K›Û˜Ú[™ÙJ
NØ\ÜÙ\™\]X[
XÚË˜Ú[™[‹›[™ÝŠNÂ››Ù\ÖÉÈÜXTÝ]\É×K˜[YOIÉÎÛ›Ù\ÖÉÈÜXQš[™	×K˜[YOIÌLÍIÎÛ›Ù\ÖÉÈÜXQš[™	×K›Ûš[œ]

NØ\ÜÙ\™\]X[
XÚË˜Ú[™[‹›[™ÝJNØ\ÜÙ\™\]X[

ÜXÚË˜[YKLÍJNØ\ÜÙ\
›Ù\ÖÉÈÜXR[™›É×K˜Ú[™[‹œÛÛYJOž^ÛÛ[Ëš[˜ÛY\Ê	ÜÝX›HÚXÚÜÚ[ÈËLÍIÊJJNÂ››Ù\ÖÉÈÜXQš[™	×K˜[YOIÐÛÙ™™YKPÚXÛÜžHZ^\™IÎÛ›Ù\ÖÉÈÜXQš[™	×K›Ûš[œ]

NØ\ÜÙ\™\]X[
XÚË˜Ú[™[‹›[™ÝJNÂ˜ÛÛœÝZ^Y\›ÝÜË›X\
Oœ‹œÛXÙJ
JNÛZ^YÌLÍVÍOIÓÜ[‰ÎØÛÛœÝ]]˜XÚÙ\‘›ŠZ^Y
NØ\ÜÙ\™\]X[
]œÝ]Ë™\Ý[˜Ý]Y]YŒŠNØ\ÜÙ\™\]X[
]œÝ]Ë›Ü[•[š\]YKN
NØ\ÜÙ\™\]X[
]˜žPÚXÚÜÚ[™Ù]
ÊKœ™\™\Ù[]]™VÌKLÍJNÂ˜\ÜÙ\™\]X[
L™Ü›Ý\Ë™š[™
ÏO™ËœÝ]\ÏOOIÓÜ[‰ÊK›Ü™[˜[Œ
NØ\ÜÙ\™\]X[
L™Ü›Ý\Ë™š[™
ÏO™ËœÝ]\ÏOOIÓÜ[‰ÊKœ™\™\Ù[]]™VÌKŒÊNÂ˜ÛÛœÛÛK›ÙÊ	ÔL[š\]YK\›ÙXÝ˜XÚÙ\‹™YH\ÝÜšXØ[™\X]X\[™ÜËZ\ÜÚ[™ËÛÜ[ˆÜ›Ý\Ø]\È[™ÝX›HÚXÚÜÚ[ÙX\˜Ú\ÜÙY	ÊNÂ‚˜ÛÛœÝ[˜›Ï[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ[˜›Ô™Y™\™[˜ÙIÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆ[˜›Ô™Y™\™[˜ÙIÊJ
NÂ˜ÛÛœÝLO^Û[Ú\Ý\™N‰ÌÎIË˜]‰ÌËIË˜]˜\Ú\Î‰ÝÙ]	ËØ[\N‰ÜØ[YIËÛÛY›Ü›N‰ÌLLLLL	ËÝ\‰ÌLLLLL	ËYX\Ý‰ÌLLLLL	ËXÛÛN‰ÏLKKIË]˜\Ú\Î‰ÌYÉËØ[[Û™[N‰ØXœÙ[XœÙ[XœÙ[XœÙ[XœÙ[	Ë\Ý\šXN‰ØXœÙ[XœÙ[XœÙ[XœÙ[XœÙ[	Ë˜]T›Ý]N‰ÜÝ\™˜XÙIË˜]N‰Í	Ë\™XN‰Ì‰Ë\‰ÍIËY]šY[˜ÙN‰ÙØÝ[Y[Y	Ëš\Ú[Ž‰ÌL‰ËØ[Ú][N‰ÌŒ	ËšXŽ‰ÌÌ	ËÛÜ˜˜]N‰ÌÌ	ËÛÜ˜˜\Ú\Î‰ØXÚY	Ë›Ü‰ÌÌ	Ë›Ü˜\Ú\Î‰ØXÚY	ËÛÝ™\Ž‰ÞY\ÉË™[[Ý™N‰ÞY\ÉßNÂ›]ÛÝ[LOLÂ™[˜Ý[ÛˆLJÙ^K^XÝY
^ØÛÛœÝY[˜›ÊË‹‹˜LK‹‹œJNØ\ÜÙ\™\]X[
Ù^KœÜ]
	Ë‰ÊKœ™YXÙJ
ÊOOžÚ×KŠK^XÝY
NØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØÛÝ[LJÊßB™LJßK	ØÛÛ\ÜÚ][Û‹›[Ú\Ý\™SÒÉËYJNÙLJßK	ØÛÛ\ÜÚ][Û‹™˜]ÒÉËYJNÂ™LJÙ˜]‰ÌËNNNIßK	ØÛÛ\ÜÚ][Û‹™˜]ÒÉË˜[ÙJNÙLJÙ˜]‰ÌËLIßK	ØÛÛ\ÜÚ][Û‹™˜]ÒÉËYJNÂ™LJÛ[Ú\Ý\™N‰ÌÎKŒIßK	ØÛÛ\ÜÚ][Û‹›[Ú\Ý\™SÒÉË˜[ÙJNÙLJÛ[Ú\Ý\™N‰ÌÎŽNNNNNIßK	ØÛÛ\ÜÚ][Û‹›[Ú\Ý\™SÒÉËYJNÂ™LJÙ˜]˜\Ú\Î‰ÙžIË˜]‰ÍIßK	ØÛÛ\ÜÚ][Û‹™˜]ÒÉËYJNÙLJÙ˜]˜\Ú\Î‰ÙžIË˜]‰ÍŽNNNNNIßK	ØÛÛ\ÜÚ][Û‹™˜]ÒÉË˜[ÙJNÂ™LJÙ˜]‰ÍÌ	ßK	ØÛÛ\ÜÚ][Û‹œÝ]IË	ÛX\ÜËXÛÛ™›XÝ	ÊNÙLJÛ[Ú\Ý\™N‰ÌL	ßK	ØÛÛ\ÜÚ][Û‹œÝ]IË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÂ™›ÜŠÛÛœÝˆÙˆÉÉË	ËLIË	ÌLIË	ÌÎKŒIË	Ó˜S‰Ë	ÌYKM‰×JYLJÛ[Ú\Ý\™NŸK	ØÛÛ\ÜÚ][Û‹œÝ]IË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÂ™LJÜØ[\N‰ÉßK	ØÛÛ\ÜÚ][Û‹œÝ]IË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÂ™›ÜŠÛÛœÝÚËKWHÙˆÖÉØÛÛY›Ü›IËLLKÉÜÝ\	ËLLKÉÞYX\Ý	ËLLWJ^ÂˆLJßK	ÚYÚY[™K‰ÊÚË	ÝÚ][‰ÊNÙLJÖÚ×N–ÛKKKKWKš›Ú[Š	Ë	Ê_K	ÚYÚY[™K‰ÊÚË	ÛÝ]ÚYIÊNÂˆLJÖÚ×N–ÛKKJÌKKWKš›Ú[Š	Ë	Ê_K	ÚYÚY[™K‰ÊÚË	ÛÝ]ÚYIÊNÙLJÖÚ×N‰Ì	ßK	ÚYÚY[™K‰ÊÚË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÂŸB™LJßK	ÚYÚY[™K™XÛÛIË	ÝÚ][‰ÊNÙLJÙXÛÛN‰ÏLL	ßK	ÚYÚY[™K™XÛÛIË	ÛÝ]ÚYIÊNÙLJÙXÛÛN‰ÏLK	ßK	ÚYÚY[™K™XÛÛIË	Ú[œÝY™šXÚY[\™\Ü[™Ë[[Z]	ÊNÂ™›ÜŠÛÛœÝÈÙˆÉÜØ[[Û™[IË	Û\Ý\šXI×J^ÙLJßK	ÜØY™]K‰ÊÚË	ÝÚ][‰ÊNÙLJÖÚ×N‰ØXœÙ[XœÙ[XœÙ[XœÙ[™\Ù[	ßK	ÜØY™]K‰ÊÚË	ÛÝ]ÚYIÊNÙLJÖÚ×N‰ØXœÙ[	ßK	ÜØY™]K‰ÊÚË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÙLJÜ]˜\Ú\Î‰ÉßK	ÜØY™]K‰ÊÚË	Ø˜\Ú\Ë][™\šYšYY	Ê_B™LJßK	ØY]]™\Ë›˜][^XÚ[‰Ë	ÝÚ][‹\™Y™\™[˜ÙIÊNÙLJÛ˜]T›Ý]N‰Ø[ÉßK	ØY]]™\Ë›˜][^XÚ[‰Ë	Ü›Ý]K[›Ý\\›Z]Y	ÊNÙLJÛ˜]T›Ý]N‰Û›Û™IË˜]N‰Ì	ßK	ØY]]™\Ë›˜][^XÚ[‰Ë	ÙØÝ[Y[Y[›Ë]\ÙIÊNÂ™›ÜŠÛÛœÝÚË—HÙˆÖÉÛ˜]IË	ÍŒI×KÉØ\™XIË	Ì‹ŒI×KÉÙ\	Ë	ÍKŒI×WJ^ÙLJÖÚ×NŸK	ØY]]™\Ë›˜][^XÚ[‰Ë	ØX›Ý™IÊNÙLJÖÚ×N‰ÉßK	ØY]]™\Ë›˜][^XÚ[‰Ë	Ø˜\Ú\Ë[Ü‹Y]K[Z\ÜÚ[™ÉÊ_B™›ÜŠÛÛœÝÚËÝ]Ø\HÙˆÖÉÛš\Ú[‰Ë	Ûš\Ú[‰ËL—KÉØØ[Ú][IË	ØØ[Ú][PÚÜšYIËŒKÉÜšX‰Ë	ÜšX›Ù›]š[œÉËÌKÉÜÛÜ˜˜]IË	ÜÛÜ˜˜]\ÉËÌKÉÜ›Ü	Ë	Ü›Ü[Û˜]\ÉËÌWJ^ÙLJßK	ØY]]™\Ë‰ÊÛÝ]	ÝÚ][‰ÊNÙLJÖÚ×N”Ýš[™ÊØ\
ÌJ_K	ØY]]™\Ë‰ÊÛÝ]	ØX›Ý™IÊNÙLJØY]šY[˜ÙN‰ÉßK	ØY]]™\Ë‰ÊÛÝ]	Ø˜\Ú\Ë[Ü‹Y]K[Z\ÜÚ[™ÉÊ_B™LJÜÛÜ˜˜\Ú\Î‰ÜØ[	ßK	ØY]]™\ËœÛÜ˜˜]\ÉË	Ø˜\Ú\Ë[Ü‹Y]K[Z\ÜÚ[™ÉÊNÙLJÜ›Ü˜\Ú\Î‰ÜØ[	ßK	ØY]]™\Ëœ›Ü[Û˜]\ÉË	Ø˜\Ú\Ë[Ü‹Y]K[Z\ÜÚ[™ÉÊNÂ™LJßK	ØÛÝ™\•Ø\›š[™ÉË	Ü™XÛÜ™Y	ÊNÙLJÜ™[[Ý™N‰ÉßK	ØÛÝ™\•Ø\›š[™ÉË	ÛZ\ÜÚ[™ÉÊNÙLJØÛÝ™\Ž‰ÉßK	ØÛÝ™\•Ø\›š[™ÉË	ÜØÛÜK][šÛ›ÝÛ‰ÊNÂœXÚË˜[YOLMÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÉÈÜXQ[˜›É×KšY[ŠNØ\ÜÙ\
[›Ù\ÖÉÈÜXP›Þ	×KšY[ŠNÂ™›ÜŠÛÛœÝÚË—HÙˆØš™XÝ™[šY\ÊLJJ[›Ù\ÖÉÈÜXQ[˜›ÉÊÚ×K˜[YO]ŽÂ››Ù\ÖÉÈÜXQ[˜›Ù˜]	×K›Ûš[œ]

NØ\ÜÙ\
›Ù\ÖÉÈÜXQ[˜›Ô™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	ÙžHZ[È˜]KŒ	IÊJNÂœXÚË˜[YOLMÌŽÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÉÈÜXQ[˜›É×KšY[ŠNØ\ÜÙ\
[›Ù\ÖÉÈÜXQ[˜›Ù˜]	×K˜[YJNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQ[˜›Ô™\Ý[	×K˜Ú[™[‹›[™Ý
NÂ˜\ÜÙ\™\]X[
›ÝÜÖÌMÌVÍK	Ñ[]Y]ÛÛ\]Y	ÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNÂ˜ÛÛœÛÛK›ÙÊ	ÔLH[˜›È\X[™Y™\™[˜ÙK^XÝ›Ý[™\šY\ËZ\ÜÚ[™È]šY[˜ÙKX]š^ÜÝYÙH[™Ý[H[œ]ˆ	ÊØÛÝ[LJÉÈ\ÝÈ\ÜÙYÈØ][ÙÝYHÛÝ\˜ÙHÚXÚÜÈ[™ÒÕHÓ	ÊNÂ‚˜ÛÛœÝ™YÍL[™]È[˜Ý[ÛŠ[™[œÛXÙJ[™[š[™^ÙŠ	ØÛÛœÝS“×Ô‘Q×Ô“ÕÔÏIÊK[™[š[™^ÙŠ	Ù[˜Ý[Ûˆ]Y]]š][Û‰ÊJJÉÎÜ™]\›ˆÜ›ÝÜÎ‘S“×Ô‘Q×Ô“ÕÔËÚXÚÎ™[˜›Ô™YÝ[]ÜžT™Y™\™[˜Ù_IÊJ
NÂ›]LLØÛÛœÝ\ÝLJ‹Ù^K^XÝY
OOžØÛÛœÝ\™YÍL‹˜ÚXÚÊŠNØ\ÜÙ\™\]X[
Ù^KœÜ]
	Ë‰ÊKœ™YXÙJ
ÊOOžÚ×KŠK^XÝY
NØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNÛLŠÊßNÂ™›ÜŠÛÛœÝHÙˆ™YÍL‹œ›ÝÜË™š[\ŠOOˆXKœÜXÚY\É‰ˆXKšYœÝ\ÕÚ]
›Z[Ë\\ÝHŠJJ^ÂˆÛÛœÝ^Ø[˜[]N˜KšYX]š^˜K›X]š^X\šÙ\Ž‰ÙØÝ[Y[Y	Ë™\Ü‰Ü]X[YšYY	Ë™\Ý[˜K˜Ø\[š]˜K[š]˜\Ú\Î˜K˜˜\Ú\ËX\šÙ\”ÜXÚYšXÎ˜K›X\šÙ\”[_NÂˆÛÛœÝÛÛÙXKšYœÝ\ÕÚ]
	Ù[\›IÊOÉÝÚ][‹QST“\›ÚXš]Y]\ÙKS“Õ\\›Z\ÜÚ[Û‰Î‰ÝÚ][‹\™Y™\™[˜ÙIÎÂˆ\ÝLŠ‹	Ü™\ÚYYIËÛÛÙ
NÂˆ\ÝLŠË‹‹˜‹™\Ý[Š[X™\ŠK˜Ø\
JÌŒJKÑš^Y
Š_K	Ü™\ÚYYIË	ØX›Ý™K\™Y™\™[˜ÙIÊNÂˆ\ÝLŠË‹‹˜‹X]š^‰ÝÜ›Û™ÉßK	Ü™\ÚYYIË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÂˆ\ÝLŠË‹‹˜‹™\Ü‰Ó‘]Ú]SÔIË™\Ý[‰Ì	ßK	Ü™\ÚYYIË	Ü™\Ü[™Ë[[Z][Z\ÜÚ[™ÉÊNÂˆ\ÝLŠË‹‹˜‹™\Ü‰Û\ÜË][‰Ë™\Ý[Š[X™\ŠK˜Ø\
JÌŒJKÑš^Y
Š_K	Ü™\ÚYYIË	Ú[œÝY™šXÚY[\™\Ü[™Ë[[Z]	ÊNÂˆ\ÝLŠË‹‹˜‹[š]‰ÛYËÓ	ßK	Ü™\ÚYYIË	Ý[š][Ü‹X˜\Ú\Ë][™\šYšYY	ÊNÂŸB˜ÛÛœÝ˜]L\™YÍL‹œ›ÝÜË™š[™
OO˜K˜˜\Ú\ÏOOIÙ˜]	É‰˜K˜Ø\OOIÌŒIÊNÂ˜ÛÛœÝ˜]^Ø[˜[]N™˜]L‹šYX]š^‰ØÚY\ÙIËX\šÙ\Ž‰ÙØÝ[Y[Y	Ë™\Ü‰Ü]X[YšYY	Ë™\Ý[‰ÌŒIË[š]‰ÛYËÚÙÉË˜\Ú\Î‰ÝÚÛIËØ[\Q˜]‰ÌIËØ[YTØ[\N‰ÞY\ÉßNÂ\ÝLŠ˜]‹	Ü™\ÚYYIË	ÝÚ][‹\™Y™\™[˜ÙIÊNÝ\ÝLŠË‹‹™˜]‹™\Ý[‰ÌŒLIßK	Ü™\ÚYYIË	ØX›Ý™K\™Y™\™[˜ÙIÊNÝ\ÝLŠË‹‹™˜]‹Ø[YTØ[\N‰ÉßK	Ü™\ÚYYIË	Ý[š][Ü‹X˜\Ú\Ë][™\šYšYY	ÊNÝ\ÝLŠË‹‹™˜]‹Ø[\Q˜]‰Ì	ßK	Ü™\ÚYYIË	Ý[š][Ü‹X˜\Ú\Ë][™\šYšYY	ÊNÂ\ÝLŠØ™]N‰ÌL	ËÛÛÝ\”›Ý]N‰Û˜[YY	ßK	ØY]]™K˜™]IË	ÝÚ][‹\™Y™\™[˜ÙIÊNÝ\ÝLŠØ™]N‰ÌLŒIËÛÛÝ\”›Ý]N‰Û˜[YY	ßK	ØY]]™K˜™]IË	ØX›Ý™K\™Y™\™[˜ÙIÊNÝ\ÝLŠØ™]N‰ÍŒ	ËÛÛÝ\”›Ý]N‰ÙÙ[™\šXÉßK	ØY]]™K˜™]IË	ÜØÛÜKRÓ	ÊNÂ\ÝLŠØØ[Ž‰ÌŒIßK	ØY]]™K˜Ø[^[[‰Ë	Û˜[YY\Z[‹\›Ý]K[›Ý\\›Z]Y	ÊNÂ\ÝLŠÛ˜T‰ÍL	ËÔ‰ÍL	Ë˜\Ú\Î‰ØYYY[[Y[[T	ËØ[ØÛÜN‰ÜÜÜ]\Ë[Û›IËØ[]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ØY]]™KœÜÜ]IË	ÝÚ][‹\™Y™\™[˜ÙIÊNÝ\ÝLŠÛ˜T‰ÍL	ËÔ‰ÍLŒIË˜\Ú\Î‰ØYYY[[Y[[T	ËØ[ØÛÜN‰ÜÜÜ]\Ë[Û›IËØ[]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ØY]]™KœÜÜ]IË	ØX›Ý™K\™Y™\™[˜ÙIÊNÝ\ÝLŠÛ˜T‰ÌL	ËÔ‰ÌL	ßK	ØY]]™KœÜÜ]IË	Ø˜\Ú\Ë[Ü‹Y]K[Z\ÜÚ[™ÉÊNÂ\ÝLŠÜXÚÐ\™XN‰ÌL	ßK	ÜÛX[	Ë	Î
JKY[[Y\˜]YY^[\[ÛœË[][][š]	ÊNÝ\ÝLŠÜXÚÐ\™XN‰ÌLŒIßK	ÜÛX[	Ë	Û›ÝY^[\	ÊNÝ\ÝLŠÜXÚÐ\™XN‰ÌÌ	ßK	Ù]IË	Ù]K\™\]Z\™Y	ÊNÝ\ÝLŠÜXÚÐ\™XN‰ÌŽKŽNNNNNIßK	Ù]IË	Î
JJJK[][][š]Y]KY^[\[Û‰ÊNÂ™›ÜŠÛÛœÝÚË×HÙˆÖÉÛÝËY˜]	Ë×KÉÙ˜]Yœ™YIËWKÉÛÝË\ÝYØ\œÉËWKÉÜÝYØ\‹Yœ™YIËWKÉÛÝË\ÛÙ][IËLŒKÉÝ™\žK[ÝË\ÛÙ][IËKÉÜÛÙ][KYœ™YIËWKÉÛXÝÜÙKYœ™YIËŒWWJ^Ý\ÝLŠØÛZ[NšË]šY[”Ýš[™ÊÊKÛZ[Q]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ØÛZ[IË	ÝÚ][‹\™Y™\™[˜ÙIÊNÝ\ÝLŠØÛZ[NšË]šY[ŠÊËŒJKÑš^Y
ŠKÛZ[Q]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ØÛZ[IË	ØX›Ý™K\™Y™\™[˜ÙIÊ_B\ÝLŠØÛZ[N‰Ü›ÝZ[‹ZYÚ	ËÛZ[Q]šY[˜ÙN‰ÙØÝ[Y[Y	Ë]šY[‰ÌL	Ë™N‰ÍL	ËÛZ[P˜\Ú\Î‰ÌLÉßK	ØÛZ[IË	ÛYY]Ë[[Y\šXË\™Y™\™[˜ÙIÊNÂ\ÝLŠØÛZ[N‰Ü›ÝZ[‹ZYÚ	ËÛZ[Q]šY[˜ÙN‰ÙØÝ[Y[Y	Ë]šY[‰ÎKŽNNNNNIË™N‰ÍL	ËÛZ[P˜\Ú\Î‰ÌLÉßK	ØÛZ[IË	Ø™[ÝË\™Y™\™[˜ÙIÊNÂ\ÝLŠØÛZ[N‰Ü›ÝZ[‹\ÛÝ\˜ÙIËÛZ[Q]šY[˜ÙN‰ÙØÝ[Y[Y	Ë]šY[‰ÌL	Ë™N‰ÍL	ËÙ\™N‰ÍL	ËÛZ[P˜\Ú\Î‰ÜÙ\™IßK	ØÛZ[IË	ÛYY]Ë[[Y\šXË\™Y™\™[˜ÙIÊNÂ\ÝLŠØÛZ[N‰Ü›ÝZ[‹\ÛÝ\˜ÙIËÛZ[Q]šY[˜ÙN‰ÙØÝ[Y[Y	Ë]šY[‰ÌL	Ë™N‰ÍL	Ë[™\™ÞN‰Í	ËÛZ[P˜\Ú\Î‰ÌLØØ[	ßK	ØÛZ[IË	ÛYY]Ë[[Y\šXË\™Y™\™[˜ÙIÊNÂ\ÝLŠØÛZ[N‰ÛZ[™\˜[ZYÚ	ËÛZ[Q]šY[˜ÙN‰ÙØÝ[Y[Y	Ë]šY[‰ÌÌ	Ë™N‰ÌL	ËÛZ[P˜\Ú\Î‰ÌLÉßK	ØÛZ[IË	ÛYY]Ë[[Y\šXË\™Y™\™[˜ÙIÊNÂ\ÝLŠØÛZ[QZ[N‰Í	Ë™N‰ÌŒ	ËÙ\™N‰ÌIßK	Ü\”Ù\™IËJNÂ\ÝLŠÛÛ[‰ÍŒ	ËÛ[[š]‰ÛYËÚÙÉËQ]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ÜXÚØYÚ[™ÉË	ÝÚ][‹\™Y™\™[˜ÙIÊNÝ\ÝLŠÛÛ[‰ÍŒŒIËÛ[[š]‰ÛYËÚÙÉËQ]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ÜXÚØYÚ[™ÉË	ØX›Ý™K\™Y™\™[˜ÙIÊNÝ\ÝLŠÛÛ[‰ÌL	ËÛ[[š]‰ÛYËÙL‰ËQ]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ÜXÚØYÚ[™ÉË	ÝÚ][‹\™Y™\™[˜ÙIÊNÝ\ÝLŠÛÛ[‰ÌLŒIËÛ[[š]‰ÛYËÙL‰ËQ]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ÜXÚØYÚ[™ÉË	ØX›Ý™K\™Y™\™[˜ÙIÊNÝ\ÝLŠÛÛ[‰Ì	ËÛ[[š]‰ÛYËÚÙÉßK	ÜXÚØYÚ[™ÉË	ÛZ\ÜÚ[™ËY]šY[˜ÙIÊNÂ™›ÜŠÛÛœÝÚË×HÙˆÖÉØ˜\š][IËWKÉØÛØ˜[	ËŒWKÉØÛÜ\‰ËWKÉÚ\›Û‰ËKÉÛ]][IË—KÉÛX[™Ø[™\ÙIË—KÉÞš[˜ÉËWKÉØ[[[ÛžIËŒKÉÙZ	ËKWWJ^Ý\ÝLŠÜÛ[Ú[™šËÛ[[š]‰ÛYËÚÙÉËÛ[˜[YN”Ýš[™ÊÊKQ]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ÜÛ[	Ë	ÝÚ][‹\™Y™\™[˜ÙIÊNÝ\ÝLŠÜÛ[Ú[™šËÛ[[š]‰ÛYËÚÙÉËÛ[˜[YNŠÊËŒJKÑš^Y
ŠKQ]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ÜÛ[	Ë	ØX›Ý™K\™Y™\™[˜ÙIÊNÝ\ÝLŠÜÛ[Ú[™šËÛ[[š]‰ÛYËÙL‰ËÛ[˜[YN”Ýš[™ÊÊKQ]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ÜÛ[	Ë	ÛZ\ÜÚ[™ËY]šY[˜ÙK[Ü‹][š]	Ê_BœXÚË˜[YOLMÌNÜXÚË›Û˜Ú[™ÙJ
NÛ›Ù\ÖÉÈÜXQ[˜›Ô™YÜXÚÐ\™XI×K˜[YOIÌÌ	ÎÛ›Ù\ÖÉÈÜXQ[˜›Ô™YÜXÚÐ\™XI×K›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÉÈÜXQ[˜›Ô™YÔ™\Ý[	×K˜Ú[™[‹›X\
Ož^ÛÛ[
Kš›Ú[Š	È	ÊKš[˜ÛY\Ê	Ù]K\™\]Z\™Y	ÊJNÜXÚË˜[YOLMÌŽÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
[›Ù\ÖÉÈÜXQ[˜›Ô™YÜXÚÐ\™XI×K˜[YJNØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQ[˜›Ô™YÔ™\Ý[	×K˜Ú[™[‹›[™Ý
NÂ˜ÛÛœÛÛK›ÙÊ	ÔLˆ[˜›È™YÝ[]ÜžH^XÝ›Ý[™\žKZ\ÜÚ[™ËY]KX]š^˜]˜\Ú\È[™RH\ÝÎˆ	ÊÛLŠÉÈ\ÜÙYÈÒÕHÓ™]Z[™Y‰ÊNÂ‚›]LÏLÙ[˜Ý[ÛˆÚXÚÍLÊ‹šY[Ø[
^Û]\™YÍL‹˜ÚXÚÊŠNØ\ÜÙ\™\]X[
šY[œÜ]
	Ë‰ÊKœ™YXÙJ
ÊOOžÚ×KŠKØ[
NØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNÛLÊÊßB™›ÜŠÛÛœÝHÙˆ™YÍL‹œ›ÝÜË™š[\ŠOOŠKœÜXÚY\ßKšYœÝ\ÕÚ]
	ÛZ[Ë\\ÝIÊJI‰ˆK×™]JßŒ
KKË\Ý
KšY
JJ^Âˆ]ÏXKœÜXÚY\ÏOOIÝ[œÜXÚYšYY	ßKœÜXÚY\ÏOOIØ›Ýš[™IßKœÜXÚY\ÏOOIÜ[Z[˜[	ÏÉØØ]IÎ˜KœÜXÚY\ÎÂˆ]^Ø[˜[]N˜KšYX]š^˜K›X]š^X\šÙ\Ž‰ÙØÝ[Y[Y	ËX\šÙ\”ÜXÚYšXÎ˜K›X\šÙ\”[K™\Ü‰Ü]X[YšYY	Ë™\Ý[˜K˜Ø\[š]˜K[š]˜\Ú\Î˜K˜˜\Ú\ËÜXÚY\ÎœËÓY]Ù‰ÜÚ^]\™Ù]ËX[™[YØ[XYÙÜ™YØ][Û‹YØÝ[Y[Y	ßNÂˆÚXÚÍLÊ‹	Ü™\ÚYYIË	ÝÚ][‹\™Y™\™[˜ÙIÊNØÚXÚÍLÊË‹‹˜‹™\Ý[Š[X™\ŠK˜Ø\
JÌŒJKÑš^Y
Š_K	Ü™\ÚYYIË	ØX›Ý™K\™Y™\™[˜ÙIÊNÂˆÚXÚÍLÊË‹‹˜‹X]š^‰ØÚY\ÙIßK	Ü™\ÚYYIË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNØÚXÚÍLÊË‹‹˜‹™\Ü‰Ó‘]Ú]SÔIË™\Ý[‰Ì	ßK	Ü™\ÚYYIË	Ü™\Ü[™Ë[[Z][Z\ÜÚ[™ÉÊNÂˆYŠKœÜXÚY\Ê^ØÚXÚÍLÊË‹‹˜‹ÜXÚY\Î‰ÉßK	Ü™\ÚYYIË	ÜÜXÚY\Ë][™\šYšYY	ÊNØÚXÚÍLÊË‹‹˜‹˜\Ú\Î‰Ù˜]	ËØ[YTØ[\N‰ÞY\ÉËØ[\Q˜]‰Í	ßK	Ü™\ÚYYIË	Ý[š][Ü‹X˜\Ú\Ë][™\šYšYY	ÊNØÚXÚÍLÊË‹‹˜‹[š]˜K[š]OOIÛYËÓ	ÏÉÛYËÚÙÉÎ‰ÛYËÓ	ßK	Ü™\ÚYYIË	Ý[š][Ü‹X˜\Ú\Ë][™\šYšYY	ÊNÚYŠKœÜXÚY\ÈOOIÝ[œÜXÚYšYY	ÊXÚXÚÍLÊË‹‹˜‹ÜXÚY\Î‰ÛÝ\‰ßK	Ü™\ÚYYIË	ÜÜXÚY\Ë][™\šYšYY	ÊNßBŸB˜ÛÛœÝš\LÏ\™YÍL‹œ›ÝÜË™š[™
OO˜K›˜[YOOOIÑš\›Ûš[	É‰˜K›X]š^OOIØÚY\ÙIÊNÂ˜ÚXÚÍLÊØ[˜[]N™š\LËšYX]š^‰ØÚY\ÙIËX\šÙ\Ž‰ÙØÝ[Y[Y	Ë™\Ü‰Ü]X[YšYY	Ë™\Ý[‰ÌŒIË[š]‰ÛYËÚÙÉË˜\Ú\Î‰ÝÚÛIßK	Ü™\ÚYYIË	ÜÜXÚYšXË[X\šÙ\‹][™\šYšYY	ÊNÂ˜ÚXÚÍLÊØ[˜[]N™š\LËšYX]š^‰ØÚY\ÙIËX\šÙ\Ž‰ÙØÝ[Y[Y	ËX\šÙ\”ÜXÚYšXÎ‰Ùš\›Ûš[\\Ë\Ý[›Û™IË™\Ü‰Ü]X[YšYY	Ë™\Ý[‰ÌŒ‰Ë[š]‰ÛYËÚÙÉË˜\Ú\Î‰ÝÚÛIßK	Ü™\ÚYYIË	ÝÚ][‹\™Y™\™[˜ÙIÊNÂ™›ÜŠÛÛœÝÚK×HÙˆÖÉÌLŽIË	ÌL	×KÉÌMŒJZJIË	ÌL	×KÉÎLXÊJIË	ÌÌ	×KÉÌŒÍIË	Í	×WJ^ÂˆÚXÚÍLÊÜš[™S”ÎšKš[™X]š^‰ÙYX›K\š[™	Ëš[™˜[YN˜ßK	ØY]]™Kœš[™	Ë	ÝÚ][‹\š[™\™Y™\™[˜ÙK\ØÛÜKRÓ	ÊNÂˆÚXÚÍLÊÜš[™S”ÎšKš[™X]š^‰ÙYX›K\š[™	Ëš[™˜[YNŠ[X™\ŠÊJËŒJKÑš^Y
Š_K	ØY]]™Kœš[™	Ë	ØX›Ý™K\š[™\™Y™\™[˜ÙKRÓ	ÊNÂˆÚXÚÍLÊÜš[™S”ÎšKš[™X]š^‰ÝÚÛKXÚY\ÙIËš[™˜[YN˜ßK	ØY]]™Kœš[™	Ë	ÝÜ›Û™Ë[X]š^RÓ	ÊNÂˆÚXÚÍLÊÜš[™S”ÎšKš[™X]š^‰Ù^\›˜[Yš[IËš[™˜[YN˜ßK	ØY]]™Kœš[™	Ë	ÝÜ›Û™Ë[X]š^RÓ	ÊNÂŸB˜ÚXÚÍLÊÜš[™S”Î‰ÌLLIËš[™X]š^‰ÙYX›K\š[™	ßK	ØY]]™Kœš[™	Ë	ÑÓT]XÚšXØ[[™YYX[™\ØÛÜKRÓ	ÊNÂœXÚË˜[YOLMÌNÜXÚË›Û˜Ú[™ÙJ
NÛ›Ù\ÖÉÈÜXQ[˜›Ô™YÜÜXÚY\É×K˜[YOIØØ]IÎÛ›Ù\ÖÉÈÜXQ[˜›Ô™YÜÜXÚY\É×K›Û˜Ú[™ÙJ
NÜXÚË˜[YOLMÌŽÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQ[˜›Ô™YÜÜXÚY\É×K˜[YK	ÉÊNÂ˜ÛÛœÛÛK›ÙÊ	ÔLÈ›ÙXÝMŽˆ	ÊÛLÊÉÈÛÝ\˜ÙK\ÜXÚYšXÈ™\ÚYYKÛX\šÙ\‹ÜÜXÚY\ËÜš[™ÚXÚÜÈ\ÜÙYÈÒÕHÓ™]Z[™Y‰ÊNÂ‚›]LŽLÙ[˜Ý[ÛˆÚXÚÍLŽ
‹Ù^KØ[
^Û]\™YÍL‹˜ÚXÚÊŠNØ\ÜÙ\™\]X[
Ù^KœÜ]
	Ë‰ÊKœ™YXÙJ
ÊOOžÚ×KŠKØ[
NØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNÛLŽ
ÊßB˜ÛÛœÝLŽ^ØYX]š^‰ÝÚÛKXÚY\ÙIËY]šY[˜ÙN‰ÙØÝ[Y[Y	ËY˜\Ú\Î‰ØXÝ]™IßNÂ™›ÜŠÛÛœÝÚYË‹›Ý]WHÙˆÖÉÌMŒJZJIË	ÌL	Ë	ØXÝ]™IË	Û˜[YY	×KÉÌŒÍ	Ë	ÌL‰Ë	ØXÝ]™IË	Û˜[YY	×KÉÌŒ	Ë	ÌÌ	Ë	ÜÛÜ˜šXËXXÚY	Ë	Û˜[YY	×KÉÌŒ‰Ë	ÌÌ	Ë	ÜÛÜ˜šXËXXÚY	Ë	Û˜[YY	×KÉÍLIË	ÌŒ	Ë	ØXÝ]™IË	Û˜[YY	×KÉÌLJZJIË	ÌÌ	Ë	ÙÜ›Ý\]Ý[	Ë	Û˜[YY	×KÉÌL	Ë	ÌL	Ë	ØXÝ]™IË	Û˜[YY	×KÉÌMŒŠJIË	ÍL	Ë	ØXÝ]™IË	Û˜[YY	×KÉÌMŒŠZJIË	ÌL	Ë	ØXÝ]™IË	Û˜[YY	×KÉÌŽ‰Ë	ÌÌ	Ë	Ü›Ü[ÛšXËXXÚY	Ë	Û˜[YY	×KÉÌÌ	Ë	ÍL	Ë	ÙÜ›Ý\]Ý[	Ë	ØÚ[	×KÉÌMŒJZZJIË	ÌL	Ë	ÙÜ›Ý\]Ý[	Ë	ØÚ[	×KÉÌMJZJIË	ÌMIË	ÙÜ›Ý\]Ý[	Ë	ØÚ[	×KÉÌML	Ë	ÍL	Ë	ØXÝ]™IË	ØÚ[	×KÉÍÌ™IË	ÌL	Ë	ØXÝ]™IË	ØÚ[	×KÉÌÉË	ÌŒ	Ë	ØXÝ]™IË	ØÚ[	×WJ^ÂˆÛÛœÝ^Ë‹‹˜LŽYS”ÎšYY[[Ý[˜ËY˜\Ú\Î˜‹Yš^[Ž‰Û›Ü›X[]Ë[Ü˜[™ÙKYØÝ[Y[Y	ßNÂˆÚXÚÍLŽ
	ØY]]™K™^XÝ	Ë›Ý]OOOIØÚ[	ÏÉÝÚ][‹XÚ[\™Y™\™[˜ÙK\›ÙXÝZY[]KRÓ	Î‰ÝÚ][‹[˜[YY\™Y™\™[˜ÙIÊNÂˆÚXÚÍLŽ
Ë‹‹žY[[Ý[Š[X™\ŠÊJËŒJKÑš^Y
Š_K	ØY]]™K™^XÝ	ËYOOIÌMŒJZJIÏÉØX›Ý™K[˜[YY\™Y™\™[˜ÙKXÚ[XÛÛ™›XÝRÓ	Î‰ØX›Ý™K\™Y™\™[˜ÙIÊNÂˆÚXÚÍLŽ
Ë‹‹žY˜\Ú\Î‰ÉßK	ØY]]™K™^XÝ	Ë	Ø˜\Ú\Ë[Ü‹Y]K[Z\ÜÚ[™ÉÊNÂˆÚXÚÍLŽ
Ë‹‹žY]šY[˜ÙN‰ÉßK	ØY]]™K™^XÝ	Ë	ÝXÚšXØ[[™YYZY[]KY]šY[˜ÙKRÓ	ÊNÂˆÚXÚÍLŽ
Ë‹‹žYX]š^‰Ù^\›˜[Yš[IßK	ØY]]™K™^XÝ	Ë	ÝÚÛKXÚY\ÙK\›Ý]K[Û›KRÓ	ÊNÂŸB™›ÜŠÛÛœÝHÙˆÉÍLÊJIË	ÍLÊZJIË	ÌMÌ
JIË	ÍL
JIË	ÍL
ZJIË	ÍLJJIË	ÍLJZJIË	ÌÌÌŠJIË	ÌÌÌŠZJIË	ÌÌÌJJIË	ÌÌÌJZZJIË	ÌÌÌÊZZJIË	ÌÎ	Ë	ÍL
JIË	ÍL
ZJIË	ÍL
ZZJIË	ÍLL	Ë	ÍLLIË	ÍL	Ë	ÌÌŒŠJIË	ÌÌŒŠZJIË	ÍÌ
ZZJI×JXÚXÚÍLŽ
Ë‹‹˜LŽYS”Îš_K	ØY]]™K™^XÝ	Ë	ÑÓT[\ÝY]XÚšXØ[\ØÜ™Y[‹[Û›IÊNÂ™›ÜŠÛÛœÝHÙˆÉÌÌÌJZJIË	ÌÌÌÊJIË	ÌÌÌÊZJIË	ÌÌÎIË	ÍL
šJIË	ÎNNNIË	××Ü›Ý××É×JXÚXÚÍLŽ
Ë‹‹˜LŽYS”Îš_K	ØY]]™K™^XÝ	Ë	Ý[›\ÝYZY[]KRÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹˜LŽYS”Î‰ÌŒÎIËY[[Ý[‰ÌŒIßK	ØY]]™K™^XÝ	Ë	Ô›Ý›ÛÛ™K[Û›KS“ÕQ[˜›ÉÊNÂ˜ÚXÚÍLŽ
Ë‹‹˜LŽYS”Î‰ÌMŒYÉËY[[Ý[‰ÌIßK	ØY]]™K™^XÝ	Ë	Ó›ÝKLŒK\Z[‹[Ü‹][™\šYšYYRÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹˜LŽYS”Î‰ÌMŒYÉËY[[Ý[‰ÌMIËY›]›Ý\™Y‰Ù›]›Ý\™Y\›ÙXÝZY[]KXÛÛ™š\›YY	ßK	ØY]]™K™^XÝ	Ë	ÝÚ][‹[˜[YY\™Y™\™[˜ÙIÊNÂ˜ÚXÚÍLŽ
Ë‹‹˜LŽYS”Î‰ÌLLIßK	ØY]]™K™^XÝ	Ë	ÑÓT[\ÝY]XÚšXØ[\ØÜ™Y[‹[Û›IÊNÂ˜ÚXÚÍLŽ
Ë‹‹˜LŽYS”Î‰ÌMŒÉßK	ØY]]™K™^XÝ	Ë	ÑÓT[\ÝY]XÚšXØ[\ØÜ™Y[‹[Û›IÊNÂ˜ÚXÚÍLŽ
Ë‹‹˜LŽYS”Î‰ÌÍ
ZJIßK	ØY]]™K™^XÝ	Ë	Ý\ÙK\Ú\™Y\ÜÜ]K\[™[	ÊNÂ›]˜]LŽ^Ë‹‹˜LŽYS”Î‰ÌŒÍIËY[[Ý[‰Í	ËYÝ\™˜XÙN‰Ì‰ËY\‰ÍIËY\XØ][ÛŽ‰ÜÝ\™˜XÙIßNÂ˜ÚXÚÍLŽ
˜]LŽ	ØY]]™K™^XÝ	Ë	ÝÚ][‹[˜[YY\™Y™\™[˜ÙIÊNÂ™›ÜŠÛÛœÝÈÙˆÉØY\	Ë	ØYÝ\™˜XÙIË	ØY[[Ý[	×JXÚXÚÍLŽ
Ë‹‹›˜]LŽÚ×NŠ[X™\Š˜]LŽÚ×JJËŒJKÑš^Y
Š_K	ØY]]™K™^XÝ	Ë	ØX›Ý™K[˜[YY\Ý\™˜XÙK\™Y™\™[˜ÙIÊNÂ˜ÚXÚÍLŽ
Ë‹‹›˜]LŽY\XØ][ÛŽ‰Ø›ÙIßK	ØY]]™K™^XÝ	Ë	ÜÝ\™˜XÙKX[™Y\Y]šY[˜ÙKRÓ	ÊNÂ˜ÛÛœÝLŽ^Û˜T‰ÍL	ËÔ‰ÍL	Ë˜\Ú\Î‰ØYYY[[Y[[T	ßNÂ˜ÚXÚÍLŽ
LŽ	ØY]]™KœÜÜ]IË	ÜÜÜ]K\ÝXÝ[[Û›K[Z^Y\ØÛÜKRÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹œLŽØ[ØÛÜN‰ÜÜÜ]\Ë[Û›IËØ[]šY[˜ÙN‰ÙØÝ[Y[Y	ßK	ØY]]™K›Z^YØ[	Ë	ÝÚ][‹\™Y™\™[˜ÙIÊNÂ˜ÛÛœÝZ^LŽ^Ë‹‹œLŽÔ‰ÍMÉËØ[ØÛÜN‰ÛZ^YXY]]™KZ[ÛœÉËØ[S”Î‰ÍLÊJKÌÌJJKL	ËØ[Ø\˜›Û˜]N‰ÌIËØ[Ú]˜]N‰ÌIËØ[ÚÜšYN‰ÌIËØ[]šY[˜ÙN‰ÙØÝ[Y[Y	ßNÂ˜ÚXÚÍLŽ
Z^LŽ	ØY]]™K›Z^YØ[	Ë	ÝÚ][‹XÛÛœÙ\˜]]™K[Z^Y\ØÜ™Y[‹\ØÛÜKRÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹›Z^LŽØ[Ú]˜]N‰ÌKŒIßK	ØY]]™K›Z^YØ[	Ë	ØX›Ý™KXÛÛœÙ\˜]]™K[Z^Y\ØÜ™Y[‹RÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹›Z^LŽØ[S”Î‰ÌÌÌJZJIßK	ØY]]™K›Z^YØ[	Ë	ÜØ[ZY[]K[Ü‹X˜\Ú\ËRÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹›Z^LŽØ[Ø\˜›Û˜]N‰ÉßK	ØY]]™K›Z^YØ[	Ë	Ø˜\Ú\Ë[Ü‹Y]K[Z\ÜÚ[™ÉÊNÂ˜ÚXÚÍLŽ
Ë‹‹›Z^LŽØ[S”Î‰ÍL	ßK	ØY]]™K›Z^YØ[	Ë	ÜÜÚ]]™KZ[Û‹]Ú]Ý][X]Ú[™Ë\Ø[RÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹›Z^LŽØ[S”Î‰ÍLÊJKÌÌJJKLIßK	ØY]]™K›Z^YØ[	Ë	ØØ[Ú][KXÚÜšYKY]šY[˜ÙK[Ü‹XØ\RÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹›Z^LŽØ[S”Î‰ÍLÊJKÌÌJJKLIËØ[ØPÛŽ‰ÌŒŒIßK	ØY]]™K›Z^YØ[	Ë	ØØ[Ú][KXÚÜšYKY]šY[˜ÙK[Ü‹XØ\RÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹›Z^LŽØ[S”Î‰ÍLÊJKÌÌJJKLIËØ[ØPÛŽ‰ÌŒ	ßK	ØY]]™K›Z^YØ[	Ë	ÝÚ][‹XÛÛœÙ\˜]]™K[Z^Y\ØÜ™Y[‹\ØÛÜKRÓ	ÊNÂ˜ÛÛœÝÍLŽ^Ø[˜[]N‰Ý™]MËXØ]IËX]š^‰ÛZ[ÉËÜXÚY\Î‰ØØ]IËX\šÙ\Ž‰ÙØÝ[Y[Y	Ë™\Ü‰Ü]X[YšYY	Ë™\Ý[‰ÌŒIË[š]‰ÛYËÚÙÉË˜\Ú\Î‰ÝÚÛIßNÂ˜ÚXÚÍLŽ
ÍLŽ	Ü™\ÚYYIË	ÙÜ›Ý\[Y]Ù[Ü‹[X\šÙ\‹Y]šY[˜ÙKRÓ	ÊNÂ˜ÚXÚÍLŽ
Ë‹‹ÍLŽÓY]Ù‰ÜÚ^]\™Ù]ËX[™[YØ[XYÙÜ™YØ][Û‹YØÝ[Y[Y	ßK	Ü™\ÚYYIË	ÙÜ›Ý\[Y]Ù[Ü‹[X\šÙ\‹Y]šY[˜ÙKRÓ	ÊNÂœXÚË˜[YOLMÌNÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\
›Ù\ÖÉÈÜXR[™›É×K˜Ú[™[‹œÛÛYJOž^ÛÛ[Ëš[˜ÛY\Ê	Ô›ÙXÝMŽ0­È[˜›ÈÚY\ÙIÊJJNÂ››Ù\ÖÉÈÜXQ[˜›Ô™YØYS”É×K˜[YOIÍLIÎÛ›Ù\ÖÉÈÜXQ[˜›Ô™YØYS”É×K›Û˜Ú[™ÙJ
NÜXÚË˜[YOLMÌŽÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQ[˜›Ô™YØYS”É×K˜[YK	ÉÊNÂ˜ÛÛœÛÛK›ÙÊ	ÔLŽ›ÙXÝMŽˆ	ÊÛLŽ
ÉÈY]]™K^XÝS”ËZ^YØ[Y]Ù[™]šY[˜ÙH›Ý[™\žHÚXÚÜÈ\ÜÙYˆÒÕHÓ™]Z[™Y‰ÊNÂ‚›]LŽOLÙ[˜Ý[ÛˆÚXÚÍLŽJ‹šY[Ø[
^Û]\™YÍL‹˜ÚXÚÊŠNØ\ÜÙ\™\]X[
šY[œÜ]
	Ë‰ÊKœ™YXÙJ
ÊOOžÚ×KŠKØ[
NØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNÛLŽJÊßB˜ÛÛœÝ™]LŽO\™YÍL‹œ›ÝÜË™š[\ŠOO˜KœÜXÚY\ÊNØ\ÜÙ\™\]X[
™]LŽK›[™Ý
NÂ™›ÜŠÛÛœÝÜÙˆÉØØ]IË	ÜÚY\	×J^Âˆ]^Ë‹‹ÍLŽ[˜[]N‰Ý™]MËIÊÜÜÜXÚY\ÎœÜÓY]Ù‰Ý˜[Y]Y\Ú^]\™Ù]\™\Ü	ËÐÕÎ‰ÌŒIËÓÕÎ‰Ì	ËÕÎ‰Ì	ËÑPÕÎ‰Ì	ËÑSÕÎ‰Ì	ËÑUÎ‰Ì	ßNÂˆÚXÚÍLŽJ‹	Ü™\ÚYYIË	ÝÚ][‹XÛÛœÙ\˜]]™KYÜ›Ý\\Ý[K[›Ý\Ý]]ÜžKXYÙÜ™YØ]KRÓ	ÊNÂˆÚXÚÍLŽJË‹‹˜‹ÐÕÎ‰ÌŒLIßK	Ü™\ÚYYIË	ØX›Ý™K[˜[YY\\™[\™Y™\™[˜ÙKRÓ	ÊNÂˆÚXÚÍLŽJË‹‹˜‹ÐÕÎ‰ÏŒLIßK	Ü™\ÚYYIË	Ú[œÝY™šXÚY[\\™[\™\Ü[™Ë[[Z]RÓ	ÊNÂˆÚXÚÍLŽJË‹‹˜‹ÐÕÎ‰ÏŒIßK	Ü™\ÚYYIË	ÝÚ][‹XÛÛœÙ\˜]]™KYÜ›Ý\\Ý[K[›Ý\Ý]]ÜžKXYÙÜ™YØ]KRÓ	ÊNÂˆÚXÚÍLŽJË‹‹˜‹ÓÕÎ‰ÌŒIßK	Ü™\ÚYYIË	ØX›Ý™KXÛÛœÙ\˜]]™KYÜ›Ý\\Ý[KZ[\œ™]][Û‹RÓ	ÊNÂˆÚXÚÍLŽJË‹‹˜‹ÑPÕÎ‰ÌŒIßK	Ü™\ÚYYIË	ØX›Ý™KXÛÛœÙ\˜]]™KYÜ›Ý\\Ý[KZ[\œ™]][Û‹RÓ	ÊNÂˆ›ÜŠÛÛœÝÈÙˆÉÝÐÕÉË	ÝÓÕÉË	ÝÕÉË	ÝÑPÕÉË	ÝÑSÕÉË	ÝÑUÉ×JY›ÜŠÛÛœÝ˜YÙˆÉÉË	Ï	Ë	ËLŒIË	Ó˜S‰Ë	ÌYKLÉ×JXÚXÚÍLŽJË‹‹˜‹Ú×N˜˜YK	Ü™\ÚYYIË	ÙÜ›Ý\Z[™]šYX[\™\Ý[Ë[Z\ÜÚ[™ËRÓ	ÊNÂˆÚXÚÍLŽJË‹‹˜‹X]š^‰ØÚY\ÙIßK	Ü™\ÚYYIË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÂˆÚXÚÍLŽJË‹‹˜‹ÜXÚY\Î‰ØY™˜[ÉßK	Ü™\ÚYYIË	ÜÜXÚY\Ë][™\šYšYY	ÊNÂˆÚXÚÍLŽJË‹‹˜‹[š]‰ÛYËÓ	ßK	Ü™\ÚYYIË	Ý[š][Ü‹X˜\Ú\Ë][™\šYšYY	ÊNÂˆÚXÚÍLŽJË‹‹˜‹˜\Ú\Î‰Ù˜]	ßK	Ü™\ÚYYIË	Ý[š][Ü‹X˜\Ú\Ë][™\šYšYY	ÊNÂˆÚXÚÍLŽJË‹‹˜‹X\šÙ\Ž‰ÉßK	Ü™\ÚYYIË	ÛZ\ÜÚ[™Ë[Ü‹Z[˜[Y	ÊNÂˆÚXÚÍLŽJË‹‹˜‹ÓY]Ù‰ÉßK	Ü™\ÚYYIË	ÙÜ›Ý\[Y]Ù[Ü‹[X\šÙ\‹Y]šY[˜ÙKRÓ	ÊNÂˆ]^Ë‹‹˜‹[˜[]N‰Ý™]LŒIÊÜÜÓY]Ù‰Ý˜[Y]Y]™YK\\™[X[™[X\šÙ\‹\™\Ü	Ë˜‘™X˜[[‰ÌŒ	Ë˜‘™[˜™[™^›ÛN‰ÌŒIË˜“Þ™[™^›ÛN‰ÏŒIßNÂˆÚXÚÍLŽJ‹	Ü™\ÚYYIË	ÝÚ][‹XÛÛœÙ\˜]]™KYÜ›Ý\\Ý[K[›Ý\Ý]]ÜžKXYÙÜ™YØ]KRÓ	ÊNÂˆÚXÚÍLŽJË‹‹™‹˜“Þ™[™^›ÛN‰ÏŒLIßK	Ü™\ÚYYIË	ØX›Ý™KXÛÛœÙ\˜]]™KYÜ›Ý\\Ý[KZ[\œ™]][Û‹RÓ	ÊNÂˆÚXÚÍLŽJË‹‹™‹˜“Þ™[™^›ÛN‰ÌŒLIßK	Ü™\ÚYYIË	ØX›Ý™K[˜[YY\\™[\™Y™\™[˜ÙKRÓ	ÊNÂˆÚXÚÍLŽJË‹‹™‹˜“Þ™[™^›ÛN‰ÏŒLIßK	Ü™\ÚYYIË	Ú[œÝY™šXÚY[\\™[\™\Ü[™Ë[[Z]RÓ	ÊNÂˆÚXÚÍLŽJË‹‹™‹˜“Þ™[™^›ÛN‰ÉßK	Ü™\ÚYYIË	ÙÜ›Ý\Z[™]šYX[\™\Ý[Ë[Z\ÜÚ[™ËRÓ	ÊNÂˆÚXÚÍLŽJË‹‹™‹ÓY]Ù‰Ý˜[Y]Y\Ú^]\™Ù]\™\Ü	ßK	Ü™\ÚYYIË	ÙÜ›Ý\[Y]Ù[Ü‹[X\šÙ\‹Y]šY[˜ÙKRÓ	ÊNÂŸB˜ÛÛœÝÚY\LŽO^Ø[˜[]N‰Ý™]MK\ÚY\	ËX]š^‰ÛZ[ÉËX\šÙ\Ž‰ÙØÝ[Y[Y	Ë™\Ü‰Ü]X[YšYY	Ë™\Ý[‰ÌŒ	Ë[š]‰ÛYËÚÙÉË˜\Ú\Î‰ÝÚÛIËÜXÚY\Î‰ÜÚY\	ßNÂ˜ÚXÚÍLŽJÚY\LŽK	Ü™\ÚYYIË	ÝÚ][‹\™Y™\™[˜ÙIÊNØÚXÚÍLŽJË‹‹œÚY\LŽK™\Ý[‰ÌŒIßK	Ü™\ÚYYIË	ØX›Ý™K\™Y™\™[˜ÙIÊNØÚXÚÍLŽJË‹‹œÚY\LŽKÜXÚY\Î‰ØØ]IßK	Ü™\ÚYYIË	ÜÜXÚY\Ë][™\šYšYY	ÊNÂ™›ÜŠÛÛœÝ[œÈÙˆÉÌÍJJIË	ÌÍJZJIË	ÌÍJZZJIË	ÌÍIË	ÌÌÌJZJI×JXÚXÚÍLŽJË‹‹˜LŽYS”Îš[œßK	ØY]]™K™^XÝ	Ë	Ý[›\ÝYZY[]KRÓ	ÊNÂ™›ÜŠÛÛœÝÈÙˆÉÜØ[Ø\˜›Û˜]IË	ÜØ[Ú]˜]IË	ÜØ[ÚÜšYIË	ÜØ[ØPÛ‰×JXÚXÚÍLŽJË‹‹œLŽØ[ØÛÜN‰ÜÜÜ]\Ë[Û›IËÚ×N‰ÌIßK	ØY]]™KœÜÜ]IË	ØÛÛ˜YXÝÜžK\ÜÜ]K[Û›KRÓ	ÊNÂ˜ÚXÚÍLŽJË‹‹œLŽØ[ØÛÜN‰ÜÜÜ]\Ë[Û›IËØ[S”Î‰ÌÍJJIßK	ØY]]™K›Z^YØ[	Ë	ØÛÛ˜YXÝÜžK\ÜÜ]K[Û›KRÓ	ÊNÂ˜ÚXÚÍLŽJË‹‹›Z^LŽØ[S”Î‰ÌÍJJIßK	ØY]]™K›Z^YØ[	Ë	ÜØ[ZY[]K[Ü‹X˜\Ú\ËRÓ	ÊNÂ˜ÛÛœÝž^Ë‹‹˜LŽYS”Î‰ÌMŒŠJIËY[[Ý[‰ÍL	ßNÂ˜ÚXÚÍLŽJž	ØY]]™K™^XÝ	Ë	Øš^[‹XÛÛÝ\‹[›ÝKY]šY[˜ÙKRÓ	ÊNÂ˜ÚXÚÍLŽJË‹‹˜žYš^[Ž‰Û›Ü›X[]Ë[Ü˜[™ÙKYØÝ[Y[Y	ßK	ØY]]™K™^XÝ	Ë	ÝÚ][‹[˜[YY\™Y™\™[˜ÙIÊNÂ˜ÚXÚÍLŽJË‹‹˜žYš^[Ž‰Û›Ü›X[]Ë[Ü˜[™ÙKYØÝ[Y[Y	ËY[[Ý[‰ÍLŒIßK	ØY]]™K™^XÝ	Ë	ØX›Ý™K\™Y™\™[˜ÙIÊNÂœXÚË˜[YOLMÌNÜXÚË›Û˜Ú[™ÙJ
NÛ›Ù\ÖÉÈÜXQ[˜›Ô™YÝÐÕÉ×K˜[YOIÌŒIÎÛ›Ù\ÖÉÈÜXQ[˜›Ô™YÝÐÕÉ×K›Û˜Ú[™ÙJ
NÜXÚË˜[YOLMÌŽÜXÚË›Û˜Ú[™ÙJ
NØ\ÜÙ\™\]X[
›Ù\ÖÉÈÜXQ[˜›Ô™YÝÐÕÉ×K˜[YK	ÉÊNÂ˜ÛÛœÛÛK›ÙÊ	ÔLŽH›ÙXÝMŽˆ	ÊÛLŽJÉÈÜšYÚ[˜[QØ^™]HÜXÚY\Ë[™]šYX[Ü›Ý\™\Ý[ËÔKÛÛœÙ\˜]]™HÝ[KØ[ÛÛ˜YXÝ[Ûˆ[™ÛÛÝ\ˆ›ÝH\ÝÈ\ÜÙYˆÒÕHÓ™]Z[™Y‰ÊNÂ‚˜ÛÛœÝLÌ^Ë‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒKØ\˜ŽŒ‹˜]ŒËKÝYØ\ŽŒKYYŒÛÙ][NŒØØ[ŒÍMKŒKšXœ™NŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒØ]ŒMË˜[œÎŒ[š[X[YKÚÛŽLÙ\š[™ÎŒKXÚÎŒL˜\Ú\ÎYK’Y[]NYK“[Ú\ÝŒÎK“Z[Ñ˜]YK•˜[œÎYK•˜YN™˜[Ù_NÂ˜ÛÛœÝ^O˜Ø[Ê	Ñ[˜›ÈÚY\ÙIËË‹‹™LÌ‹‹žJNÂ˜\ÜÙ\™\]X[
ŠßJK˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\™\]X[
ŠßJKœ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNÂ˜\ÜÙ\™\]X[
ŠßJK™žSZ[Ñ˜]JNØ\ÜÙ\™\]X[
ŠßJK™žSZ[Ñ˜]ÒËYJNØ\ÜÙ\™\]X[
ŠßJK›[Ú\Ý\™SÒËYJNÂ˜\ÜÙ\
X]˜XœÊŠßJK™[™\™ÞKLÍMKŒJOYKN
NØ\ÜÙ\™\]X[
ŠßJKœÙ\š[™ÜË
NØ\ÜÙ\™\]X[
ŠßJKœ™KœÛÙ][KËJNÂ˜\ÜÙ\™\]X[
ŠÙ˜]ŒËNNN_JK™žSZ[Ñ˜]ÒË˜[ÙJNØ\ÜÙ\™\]X[
ŠÙ˜]ŒËL_JK™žSZ[Ñ˜]ÒËYJNÂ˜\ÜÙ\™\]X[
ŠÙ“[Ú\ÝŒÎKŒ_JK›[Ú\Ý\™SÒË˜[ÙJNØ\ÜÙ\™\]X[
ŠÙ“[Ú\ÝŒÎŽNNNNN_JK›[Ú\Ý\™SÒËYJNÂ™›ÜŠÛÛœÝˆÙˆÝ[™Yš[™Y[LKLLK˜S—JX\ÜÙ\
J	ÙžSZ[Ñ˜]	È[ˆŠÙ“[Ú\ÝŸJJJNÂ™›ÜŠÛÛœÝˆÙˆÞÙ˜\Ú\Î™˜[Ù_KÝ[š]‰Û[	ßWJ^ØÛÛœÝYŠŠNØ\ÜÙ\™\]X[
‹™[™\™ÞK[
NØ\ÜÙ\™\]X[
‹œÙ\š[™ÜË[
NØ\ÜÙ\™Y\\]X[
‹œ™KßJNØ\ÜÙ\™Y\\]X[
‹œÜ[ÛœËßJNØ\ÜÙ\
J	ÙžSZ[Ñ˜]	È[ˆŠJNßB˜\ÜÙ\
J	ÙžSZ[Ñ˜]	È[ˆŠÙ“Z[Ñ˜]™˜[Ù_JJJNØ\ÜÙ\
J	ÙžSZ[Ñ˜]	È[ˆŠØ[š[X[™˜[Ù_JJJNØ\ÜÙ\
J	ÙžSZ[Ñ˜]	È[ˆŠÙ˜]ÌJJJNÂ˜\ÜÙ\
ŠÜ›ÝZ[ŽLJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛX\ÜÈ^ÙYYÉÊJJNÂ˜\ÜÙ\
ŠÙ•˜[œÎ™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Û˜]\˜[HØØÝ\œš[™ÉÊJJNÂ˜\ÜÙ\
ŠØYYŒ_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØYYÝYØ\œÉÊJJNÂ˜\ÜÙ\
ŠÙ’Y[]N™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Û˜[YYÙ[ZKZ\™	ÊJJNÂ˜\ÜÙ\
ŠÙ•˜YNY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ô™YËˆL	ÊJJNÂ˜\ÜÙ\
X]˜XœÊŠÙ“ŽJKœ›ÝZ[‘œ›ÛS‹LKLŠOYKN
NÂ˜\ÜÙ\
ŠÙ“ŽJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ô™XÛÛ˜Ú[HXÛ\™Y›ÝZ[‰ÊJJNÂ˜\ÜÙ\
™YÍL‹˜ÚXÚÊÛ˜T‰ÍL	ËÔ‰ÍL	Ë˜\Ú\Î‰ØYYY[[Y[[T	ËØ[ØÛÜN‰ÜÜÜ]\Ë[Û›IßJK˜Y]]™KœÜÜ]OOOIÜÜÜ]K\ÛÝ\˜ÙKY]šY[˜ÙKRÓ	ÊNÂ˜\ÜÙ\™\]X[
›ÝÜÖÌMÌVÍWK	Ñ[˜›ÈÚY\ÙIÊNÂ˜\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQK™š[™
OžšYOO\›ÝÜÖÌMÌVÌL×JKœ™]šY]ÔÝ]\Ë	Ñ•SUQUÓÓTUQ8 (ˆÒÕHU’QSÑHÓ	ÊNÂ˜\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQK™š[™
OžšYOO\›ÝÜÖÌMÌVÌL×JKœ™[X\ÙTÝ]\Ë	Ó“ÕÐT“Õ‘Q	ÊNÂ˜\ÜÙ\™\]X[
Ü[–ÌVÌWK	Ñ\[HÚX]Ù[[Û[˜H[™ÚÛH\[HÚX]Ù[[Û[˜IÊNÂ˜ÛÛœÛÛK›ÙÊ	ÔLÌ›ÙXÝMŽˆ^XÝ]š][ÛˆÛÛ\ÜÚ][Û‹Z\ÜÚ[™È[™Ü›Û™È˜\Ú\Ë]šY[˜ÙKÜÜ]KÝ]\È[™˜XÚÙ\ˆ\ÝÈ\ÜÙYÈÒÕHÓ‰ÊNÂ‚‚‹ËÈLÌNˆ›ÙXÝÈMŽx $ÌMÌH[Ø][ÙÝYH]Y]ÈÒÕHÓ™]Z[™Y‚˜ÛÛœÝ˜\ÙMLÌO^Ë‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽKØ\˜ŽÌ˜]ŒKšXœ™NKÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒYYŒÛÙ][NKØØ[ŒÌLØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒKXÚÎŒLNÂ˜ÛÛœÝ^O˜Ø[Ê	Ñ]H\ÝIËË‹‹˜˜\ÙMLÌK˜\Ú\ÎYKY[]NYK›ÐYYK[Ú\ÝŒŒ\ÚŒKŒ‹RPN‹ŒKZXÜ›Î‰ÙØÝ[Y[YYšYY	Ë‹‹žJNÂ›]Y
ßJNØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\™\]X[
‹œ™[X\ÙQXÚ\Ú[Û‹	ÒÓ	ÊNØ\ÜÙ\
‹™[Ú\ÝÒÉ‰ž‹™\ÚÒÉ‰ž‹™RPSÒÊNØ\ÜÙ\
Y
Ù[Ú\ÝŒŒŒ_JK™[Ú\ÝÒÊNØ\ÜÙ\
Y
Ù\ÚŒKŒŒ_JK™\ÚÒÊNØ\ÜÙ\
Y
ÙRPN‹ŒL_JK™RPSÒÊNØ\ÜÙ\

Ù›ÐY™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ó›ÈY]]™\ÉÊJJNØ\ÜÙ\

ÙZXÜ›Î‰Ý[œ™\ÛÛ™Y	ßJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ùš[˜[\ÝH›ØÙ\ÜÉÊJJNØ\ÜÙ\™\]X[

Ù˜\Ú\Î™˜[Ù_JK™[™\™ÞK[
NÂ˜ÛÛœÝ^O˜Ø[Ê	Ñ]\ÉËË‹‹˜˜\ÙMLÌK˜\Ú\ÎYKYÚY[™NYK›ÐÛÛÝ\ŽYK[Ú\ÝŒÌRPN‹ŒK[XYÙNK^˜[™[Ý\ÎŒK™X]Y[‰Û›Û™IËY\ÙY™˜[ÙKY]šY[˜ÙN™˜[ÙK‹‹žJNÂžY
ßJNØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\
‹™[Ú\ÝÒÉ‰ž‹™RPSÒÉ‰ž‹™[XYÙSÒÉ‰ž‹™^˜[™[Ý\ÓÒÊNØ\ÜÙ\
Y
Ù[XYÙNKŒ_JK™[XYÙSÒÊNØ\ÜÙ\
Y
Ù^˜[™[Ý\ÎŒKŒ_JK™^˜[™[Ý\ÓÒÊNØ\ÜÙ\

Ù›ÐÛÛÝ\Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØÛÛÝ\š[™ÉÊJJNØ\ÜÙ\

ÙY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^HŒKŒ‹Œ‰ÊJJNØ\ÜÙ\

Ù™X]Y[‰Ù›Ý\‰Ë›Ý\[\™Ù[Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ù›Ý\ˆÙ\™X[	ÊJJNØ\ÜÙ\

Ù™X]Y[‰ÜÝYØ\‰ËYYŒJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØYYÝYØ\œÉÊJJNÂ˜ÛÛœÝO^O˜Ø[Ê	ÑYÙ\›YYXZ^™IËË‹‹˜˜\ÙMLÌKP˜\Ú\ÎYKRY[]NYKQžP˜\Ú\ÎYKQ›Ü›N‰ÛYX[	ËR[\›YYX]N™˜[ÙKS[Ú\ÝŒMP\ÚŒKT›ÝZ[ŽËQ˜]Œ‹ŒKLNŽMKLÌSYX[KLŒNŒKSZXÜ›Î‰ÜZ[‹YžIËPY\ÙY™˜[ÙK‹‹žJNÂžYJßJNØ\ÜÙ\™\]X[
‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNÙ›ÜŠÛÛœÝÈÙˆÉÙS[Ú\ÝÒÉË	ÙP\ÚÒÉË	ÙT›ÝZ[“ÒÉË	ÙQ˜]ÒÉË	ÙLSÒÉË	ÙLÌSYX[ÒÉË	ÙLŒSÒÉ×JX\ÜÙ\
–Ú×JNØ\ÜÙ\
YJÙT›ÝZ[Ž‹ŽNNNNN_JK™T›ÝZ[“ÒÊNØ\ÜÙ\
YJÙQ˜]Œ‹ŒL_JK™Q˜]ÒÊNØ\ÜÙ\
YJÙLNŽMŽNNNNN_JK™LSÒÊNØ\ÜÙ\
YJÙLŒNŒKŒ_JK™LŒSÒÊNØ\ÜÙ\
JÙQžP˜\Ú\Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÙžK[X]\ˆ˜\Ú\ÉÊJJNØ\ÜÙ\
JÙPY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^H‹Œ‹ŒIÊJJNØ\ÜÙ\
JÙSZXÜ›Î‰ÉßJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛZXÜ›Øš[ÛÙÚXØ[Û\ÜÚYšXØ][Û‰ÊJJNØ\ÜÙ\
JÙR[\›YYX]NYKLNŒLÌSYX[ŒLŒNŒLJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ú[\›YYX]K\›ÙXÝ	ÊJJNÂ˜\ÜÙ\™\]X[
›ÝÜÖÌMÌWVÍWK	Ñ]H\ÝIÊNØ\ÜÙ\™\]X[
›ÝÜÖÌMÌ—VÍWK	Ñ]\ÉÊNØ\ÜÙ\™\]X[
›ÝÜÖÌMÌ×VÍWK	ÑYÙ\›YYXZ^™IÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË™\Ý[˜Ý]Y]YŒÊNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË˜ÛÛ\]YÚXÚÜÚ[ËŒŠNØ\ÜÙ\™\]X[
Ë”TÕ—ÐÐUSÑÕQWÔÕUË›Ü[ÚXÚÜÚ[ËMÊNÂ™›ÜŠÛÛœÝHÙˆÌMÌKMÌ‹MÌ×J^ØÛÛœÝ][OXË”TÕ—ÐÐUSÑÕQK™š[™
OžšYOO\›ÝÜÖÚWVÌL×JNØ\ÜÙ\™\]X[
][Kœ™]šY]ÔÝ]\Ë	Ñ•SUQUÓÓTUQ8 (ˆÒÕHU’QSÑHÓ	ÊNØ\ÜÙ\™\]X[
][Kœ™[X\ÙTÝ]\Ë	Ó“ÕÐT“Õ‘Q	ÊNßB˜ÛÛœÛÛK›ÙÊ	ÔLÌH›ÙXÝÈMŽx $ÌMÌNˆÛÛ\ÜÚ][Û‹Y™XÝ™X]Y[Y]]™KZXÜ›Øš[ÛÙÞKžKX˜\Ú\È[™ÚY]™H›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÌˆ›ÙXÝMÌˆZY˜]YœZ]Ë‚˜\ÜÙ\
[š[˜ÛY\Ê	ÏšY[Ù]]K[[ÙOH‘]H\ÝH‰ÊI‰š[š[˜ÛY\Êœ]Y\žTÙ[XÝÜ[
	ÙšY[Ù]Ù]K[[ÙWIÊHŠJNÂ˜ÛÛœÝ^O˜Ø[Ê	ÑZY˜]YœZ]ÉËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒËØ\˜ŽÌ˜]ŒKšXœ™NŽÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽLYYŒÛÙ][NKØØ[ŒÌLØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒKXÚÎŒL˜\Ú\ÎYK’Y[]NYK•[šY›Ü›NYK‘›Ü›N‰ÝÚÛIË“[Ú\ÝŒŒY\ÙY™˜[ÙK‹‹žJNÛ]MLÌYŠßJNØ\ÜÙ\™\]X[
MLÌ‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\
MLÌ‹™“[Ú\ÝÒÊNØ\ÜÙ\
YŠÙ“[Ú\ÝŒŒŒ_JK™“[Ú\ÝÒÊNØ\ÜÙ\
ŠÙY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^HŒKŒ‹Œ‰ÊJJNØ\ÜÙ\
ŠÙ’Y[]N™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÜÛÝ[™X]\™IÊJJNØ\ÜÙ\™\]X[
ŠÙ˜\Ú\Î™˜[Ù_JK™[™\™ÞK[
NØ\ÜÙ\™\]X[
›ÝÜÖÌMÍVÍWK	ÑZY˜]YœZ]ÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÌˆ›ÙXÝMÌˆZY˜]YœZ]È›Ý[™\šY\È[™LÌHšY[Ù]š\ÚXš[]H™YÜ™\ÜÚ[Ûˆ\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÌÈ›ÙXÝMÌÈZY˜]YÛš[Û‹‚˜ÛÛœÝÛš[Û^O˜Ø[Ê	ÑZY˜]YÛš[Û‰ËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒLØ\˜ŽÌ˜]ŒKšXœ™NŒLÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒŒYYŒÛÙ][NLØØ[ŒÌÌØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒLXÚÎŒLÐ˜\Ú\ÎYKÒY[]NYKÓ›ÐÛÛÝ\ŽYKÑ›Ü›N‰ÜÝÙ\‰ËÓ[Ú\ÝKÑ^˜[™[Ý\Î‹KÐ\ÚKÐRPN‹KÔ\›ÞY\ÙN‰Û™YØ]]™IËÐY\ÙY™˜[ÙK‹‹žJNÛ]MLÌÏ[Ûš[ÛŠßJNÙ›ÜŠÛÛœÝÈÙˆÉÙÓ[Ú\ÝÒÉË	ÙÑ^˜[™[Ý\ÓÒÉË	ÙÐ\ÚÒÉË	ÙÐRPSÒÉË	ÙÔ\›ÞY\ÙSÒÉ×JX\ÜÙ\
MLÌÖÚ×JNØ\ÜÙ\
[Ûš[ÛŠÙÓ[Ú\ÝKŒ_JK™Ó[Ú\ÝÒÊNØ\ÜÙ\
Ûš[ÛŠÙÑ›Ü›N‰ÛÝ\‰ËÓ[Ú\ÝŽJK™Ó[Ú\ÝÒÊNØ\ÜÙ\
[Ûš[ÛŠÙÑ›Ü›N‰ÛÝ\‰ËÓ[Ú\ÝŽŒ_JK™Ó[Ú\ÝÒÊNØ\ÜÙ\
[Ûš[ÛŠÙÔ\›ÞY\ÙN‰ÜÜÚ]]™IßJK™Ô\›ÞY\ÙSÒÊNØ\ÜÙ\
Ûš[ÛŠÙÓ›ÐÛÛÝ\Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØÛÛÝ\š[™ÉÊJJNØ\ÜÙ\
Ûš[ÛŠÙÐY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^HL‹Œ‹ŒIÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌMÍWVÍWK	ÑZY˜]YÛš[Û‰ÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÌÈ›ÙXÝMÌÈZY˜]YÛš[Ûˆ^XÝ›Ü›H[™ÛÛ\ÜÚ][Ûˆ›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÍ›ÙXÝMÍZY˜]YÛÞX™X[ˆÝ\™š[K‚˜ÛÛœÝš[O^O˜Ø[Ê	ÑZY˜]YÛÞX™X[ˆÝ\™š[IËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒÌØ\˜ŽŒÍK˜]ŒŒšXœ™NKÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒ‹YYŒÛÙ][NŒLØØ[Ø]ŒË˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒŒXÚÎŒLÙ˜\Ú\ÎYKÙ’Y[]NYKÙ’[™Ü™YY[ÎYKÙ”ÛÞP[\™Ù[ŽYKÙ“[Ú\ÝŒŒÙ”›ÝZ[ŽŒÌÙ•\™X\ÙN‹ŒKÙ“ZXÜ›Î‰ÙžKZ[™Ü™YY[	ËÙY\ÙY™˜[ÙK‹‹žJNÛ]MLÍYš[JßJNØ\ÜÙ\
MLÍœÙ“[Ú\ÝÒÉ‰œMLÍœÙ”›ÝZ[“ÒÉ‰œMLÍœÙ•\™X\ÙSÒÊNØ\ÜÙ\
Yš[JÜÙ“[Ú\ÝŒŒŒ_JKœÙ“[Ú\ÝÒÊNØ\ÜÙ\
Yš[JÜÙ”›ÝZ[ŽŒŽKŽNNNNNK›ÝZ[ŽŒŽKŽNNNNN_JKœÙ”›ÝZ[“ÒÊNØ\ÜÙ\
š[JÜÙ•\™X\ÙN‹ŒŸJKœÙ•\™X\ÙSÒÊNØ\ÜÙ\
Yš[JÜÙ•\™X\ÙN‹ŒŒ_JKœÙ•\™X\ÙSÒÊNØ\ÜÙ\
Yš[JÜÙ•\™X\ÙN‹ŒNNN_JKœÙ•\™X\ÙSÒÊNØ\ÜÙ\
š[JÜÙY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^H‹ŽŒ‰ÊJJNØ\ÜÙ\
š[JÜÙ”ÛÞP[\™Ù[Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ø[\™Ù[‰ÊJJNØ\ÜÙ\
š[JÜÙ“ZXÜ›Î‰ÉßJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛZXÜ›Øš[ÛÙÚXØ[Û\ÜÚYšXØ][Û‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌMÍ—VÍWK	ÑZY˜]YÛÞX™X[ˆÝ\™š[IÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÍ›ÙXÝMÍZY˜]YÛÞX™X[ˆÝ\™š[H^XÝÛÛ\ÜÚ][Ûˆ[™]šY[˜ÙH›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÍH›ÙXÝMÍHZY˜]Y\œ˜YÛÛ‹‚˜ÛÛœÝ^O˜Ø[Ê	ÑZY˜]Y\œ˜YÛÛ‰ËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒËØ\˜ŽK˜]ËšXœ™NŽÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒKYYŒÛÙ][NLØØ[ŒÌØ]ŒK˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒ‹XÚÎŒŒ˜\Ú\ÎYK’Y[]NYK‘›Ü›N‰ÝÚÛIË“]š][ÛŽ‰Ù^[\	Ë“[Ú\ÝŒL\ÚŒL‹RPNŒKK“Ú[‹‹‘›Ü™ZYÛŽ‰ØXœÙ[	Ë‘^˜[™[Ý\ÎŒK”Ý[\ÎŒË–Y[ÝÎŒMK”›Ùš[NYK“XYŒL\œÙ[šXÎK“ZXÜ›ÎYKY\ÙY™˜[ÙK‹‹žJNÛ]MLÍO]ŠßJNÙ›ÜŠÛÛœÝÈÙˆÉÝ“[Ú\ÝÒÉË	Ý\ÚÒÉË	ÝRPSÒÉË	Ý“Ú[ÒÉË	Ý‘›Ü™ZYÛ“ÒÉË	Ý‘^˜[™[Ý\ÓÒÉË	Ý”Ý[\ÓÒÉË	Ý–Y[ÝÓÒÉË	Ý“XYÒÉË	Ý\œÙ[šXÓÒÉ×JX\ÜÙ\
MLÍVÚ×JNØ\ÜÙ\
]ŠÝ“[Ú\ÝŒLŒ_JK“[Ú\ÝÒÊNØ\ÜÙ\
]ŠÝ“Ú[‹NNNNN_JK“Ú[ÒÊNØ\ÜÙ\
ŠÝ‘›Ü›N‰ÜÝÙ\‰Ë“Ú[‹_JK“Ú[ÒÊNØ\ÜÙ\
]ŠÝ‘›Ü›N‰ÜÝÙ\‰Ë“Ú[‹NNNN_JK“Ú[ÒÊNØ\ÜÙ\
ŠÝ”›Ùš[N™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØÚ\ËÝ˜[œÉÊJJNØ\ÜÙ\
ŠÝ“ZXÜ›Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÕX›HÐIÊJJNØ\ÜÙ\
ŠÝY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^HL‹Œ‹ŒIÊJJNØ\ÜÙ\
ŠÝ“]š][ÛŽ‰Ù^[\	ËÛZ[NY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ù^[\[Û‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌMÍ×VÍWK	ÑZY˜]Y\œ˜YÛÛ‰ÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÍH›ÙXÝMÍHZY˜]Y\œ˜YÛÛˆ^XÝÛÛ\ÜÚ][Û‹Y[]KZXÜ›Øš[ÛÙÞKÛÛ[Z[˜[È[™]š][Û‹\›Ý]H›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÍˆ›ÙXÝMÍˆZY˜]Y™YÙ]X›\Ë‚˜ÛÛœÝ™YÏ^O˜Ø[Ê	ÑZY˜]Y™YÙ]X›\ÉËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŽØ\˜ŽŒ˜]Œ‹šXœ™NŒLÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒŒYYŒÛÙ][NŒLØØ[ŒÌØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒŒXÚÎŒL˜\Ú\ÎYK’Y[]NYKÛÛ™][ÛŽYK‘›Ü›N‰ÜÝÙ\‰Ë“[Ú\ÝKRPN‹K”\›ÞY\ÙN‰Û™YØ]]™IË“XYK“ZXÜ›ÎYKY\ÙY™˜[ÙK‹‹žJNÛ]MLÍ]™YÊßJNØ\ÜÙ\
MLÍ‹™“[Ú\ÝÒÉ‰œMLÍ‹™RPSÒÉ‰œMLÍ‹™”\›ÞY\ÙSÒÉ‰œMLÍ‹™“XYÒÊNØ\ÜÙ\
]™YÊÙ“[Ú\ÝKŒ_JK™“[Ú\ÝÒÊNØ\ÜÙ\
™YÊÙ‘›Ü›N‰ÛÝ\‰Ë“[Ú\ÝŽJK™“[Ú\ÝÒÊNØ\ÜÙ\
]™YÊÙ‘›Ü›N‰ÛÝ\‰Ë“[Ú\ÝŽŒ_JK™“[Ú\ÝÒÊNØ\ÜÙ\
]™YÊÙRPN‹L_JK™RPSÒÊNØ\ÜÙ\
]™YÊÙ”\›ÞY\ÙN‰ÜÜÚ]]™IßJK™”\›ÞY\ÙSÒÊNØ\ÜÙ\
]™YÊÙ“XYKŒ_JK™“XYÒÊNØ\ÜÙ\
™YÊÙ“ZXÜ›Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÕX›HIÊJJNØ\ÜÙ\
™YÊÙY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^HŒ‹Œ‹Œ‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌMÎVÍWK	ÑZY˜]Y™YÙ]X›\ÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÍˆ›ÙXÝMÍˆZY˜]Y™YÙ]X›\È^XÝ›Ü›KÛÛ\ÜÚ][Û‹\›ÞY\ÙKXY[™ZXÜ›Øš[ÛÙÞH›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÍÈ›ÙXÝMÍÈ\ÚXØØ]YÛØÛÛ]‚˜ÛÛœÝÛÏ^O˜Ø[Ê	Ñ\ÚXØØ]YÛØÛÛ]	ËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽËØ\˜ŽŒŒ˜]ŒšXœ™NŒLÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽËYYŒÛÙ][NŒÌØØ[LØ]LË˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒŒXÚÎŒLÐ˜\Ú\ÎYKÒY[]NYKÔ›Ý]N‰Ý[™^˜XÝY	ËÓ[Ú\ÝŒËÐXÚY]N‹ŒËÓÚ[ŒÐ\ÚŒ‹KÑœ˜YÛY[ÎŒMKÑ›Ü™ZYÛŽ‰ØXœÙ[	ËÔ™YXÙYX™[YKÓZXÜ›ÎYKÐÝ”ØÛÜNYKÐY\ÙY™˜[ÙK‹‹žJNÛ]MLÍÏYÛÊßJNØ\ÜÙ\
MLÍË™Ó[Ú\ÝÒÉ‰œMLÍË™ÐXÚY]SÒÉ‰œMLÍË™ÓÚ[ÒÉ‰œMLÍË™Ð\ÚÒÉ‰œMLÍË™Ñœ˜YÛY[ÓÒÉ‰œMLÍË™Ñ›Ü™ZYÛ“ÒÊNØ\ÜÙ\
YÛÊÙÓ[Ú\ÝŒËŒ_JK™Ó[Ú\ÝÒÊNØ\ÜÙ\
YÛÊÙÐXÚY]N‹ŒÌ_JK™ÐXÚY]SÒÊNØ\ÜÙ\
YÛÊÙÓÚ[NKŽNNNNN_JK™ÓÚ[ÒÊNØ\ÜÙ\
ÛÊÙÔ›Ý]N‰Ü\X[	ËÓÚ[ŒÍ_JK™ÓÚ[ÒÊNØ\ÜÙ\
ÛÊÙÔ›Ý]N‰Ü\X[	ËÓÚ[ŒJK™ÓÚ[ÒÊNØ\ÜÙ\
YÛÊÙÔ›Ý]N‰Ü\X[	ËÓÚ[ŒŒ_JK™ÓÚ[ÒÊNØ\ÜÙ\
ÛÊÙÓÚ[ŒÔ™YXÙYX™[™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ô™YXÙY˜]	ÊJJNØ\ÜÙ\
YÛÊÙÑœ˜YÛY[ÎŒMŸJK™Ñœ˜YÛY[ÓÒÊNØ\ÜÙ\
ÛÊÙÑ›Ü™ZYÛŽ‰Ü™\Ù[	ßJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ñ›Ü™ZYÛˆX]\‰ÊJJNØ\ÜÙ\
ÛÊÙÐÝ”ØÛÜN™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Û]Y›]Þ[‰ÊJJNØ\ÜÙ\
ÛÊÙÐY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛØœÛÛ]H™\XØ[ÓÌ‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌMÎWVÍWK	Ñ\ÚXØØ]YÛØÛÛ]	ÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÍÈ›ÙXÝMÍÈ\ÚXØØ]YÛØÛÛ]^XÝÛÛ\ÜÚ][Û‹Œ	H˜[Z[™ÈÝ™\›\Y]]™KZXÜ›Øš[ÛÙÞH[™Õˆ›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÎ›ÙXÝMÎ^›ÜÙK‚˜ÛÛœÝ^^O˜Ø[Ê	Ñ^›ÜÙIËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒØ\˜ŽŽNK˜]ŒšXœ™NŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŽNKYYŽNKÛÙ][NŒØØ[ŒÎM‹Ø]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎKXÚÎŒL˜\Ú\ÎYKÜ˜YN‰Ø[šY›Ý\ÉËY[]NYK™XXÝ[ÛŽ‰Ü\ÜÉË\Ú‹ŒËXÚY]N‹Œ‹ÛXÛÜÙNŽNKXY‹KÝ”ØÛÜNYKZXÜ›ÎYKY\ÙY™˜[ÙK‹‹žJNÛ]MLÎY^
ßJNØ\ÜÙ\
MLÎ™\ÚÒÉ‰œMLÎ™XÚY]SÒÉ‰œMLÎ™ÛXÛÜÙSÒÉ‰œMLÎ™XYÒÉ‰œMLÎ™™XXÝ[Û“ÒÊNØ\ÜÙ\
Y^
Ù\Ú‹ŒL_JK™\ÚÒÊNØ\ÜÙ\
Y^
ÙXÚY]N‹ŒŒ_JK™XÚY]SÒÊNØ\ÜÙ\
Y^
ÙÛXÛÜÙNŽNŽNNNNN_JK™ÛXÛÜÙSÒÊNØ\ÜÙ\
Y^
ÙXY‹L_JK™XYÒÊNØ\ÜÙ\™\]X[
^
ÙÜ˜YN‰ÙÙ[™\šXÉË\Ú‹ŒXY_JK™XYÒË[™Yš[™Y
NØ\ÜÙ\
^
Ù™XXÝ[ÛŽ‰Ù˜Z[	ßJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØÝ\›Ý\ÈÞYIÊJJNØ\ÜÙ\
^
ÙÝ”ØÛÜN™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛXY›ÝÉÊJJNØ\ÜÙ\
^
ÙZXÜ›Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Û›ÈÜXÚYšXÈ^›ÜÙH›ÝÉÊJJNØ\ÜÙ\
^
ÙY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^HLKŒKŒIÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌNVÍWK	Ñ^›ÜÙIÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÎ›ÙXÝMÎ^›ÜÙH^XÝY[]KÛÛ\ÜÚ][Û‹ÛÛ™][Û˜[XY[™]šY[˜ÙH›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈLÎH›ÙXÝMÎHÝX›HÛ™YZ[Ë‚˜ÛÛœÝZ[Ï^O˜Ø[Ê	ÑÝX›HÛ™YZ[ÉËË‹‹œØ[\K[š]‰Û[	Ë[œÚ]NŒKŒË›ÝZ[ŽŒËŒ‹Ø\˜ŽK˜]ŒKŒËšXœ™NŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽKYYŒÛÙ][NKØØ[KØ]‹Ž˜[œÎŒ[š[X[YKÚÛKÙ\š[™ÎŒŒXÚÎLP˜\Ú\ÎYKRY[]NYKT›ØÙ\ÜÎ‰Ü\Ý]\š^™Y	ËQ˜]ŒKŒËTÓ‘ŽŽKTÛÙ][TÓ‘ŽLU\™XNÌSXY‹Œ‹PQ“LN‹KSY[[Z[™NŒ‹KSZ[Ð[\™Ù[ŽYKSZXÜ›ÎYKPY\ÙY™˜[ÙK‹‹žJNÛ]MLÎO[Z[ÊßJNÙ›ÜŠÛÛœÝÈÙˆÉÝQ˜]ÒÉË	ÝTÓ‘“ÒÉË	ÝTÛÙ][TÓ‘“ÒÉË	ÝU\™XSÒÉË	ÝSXYÒÉË	ÝPQ“LSÒÉË	ÝSY[[Z[™SÒÉ×JX\ÜÙ\
MLÎVÚ×JNØ\ÜÙ\
[Z[ÊÝQ˜]ŒKŒŽNNNNK˜]ŒKŒŽNNNN_JKQ˜]ÒÊNØ\ÜÙ\
[Z[ÊÝTÓ‘ŽŽŽNNNNN_JKTÓ‘“ÒÊNØ\ÜÙ\
[Z[ÊÝTÛÙ][TÓ‘ŽLŒ_JKTÛÙ][TÓ‘“ÒÊNØ\ÜÙ\
[Z[ÊÝU\™XNÌŒ_JKU\™XSÒÊNØ\ÜÙ\
[Z[ÊÝSXY‹ŒŒ_JKSXYÒÊNØ\ÜÙ\
[Z[ÊÝPQ“LN‹L_JKPQ“LSÒÊNØ\ÜÙ\
[Z[ÊÝSY[[Z[™NŒ‹L_JKSY[[Z[™SÒÊNØ\ÜÙ\
Z[ÊÝT›ØÙ\ÜÎ‰ÜÝ\š[^™Y	ËSZXÜ›Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÒTÈŒÎ	ÊJJNØ\ÜÙ\
Z[ÊÝPY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÜÚ[›ÝÛÛZ[ˆ\™XÝ	ÊJJNØ\ÜÙ\
Z[ÊÝSZ[Ð[\™Ù[Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÓZ[È[\™Ù[‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌNWVÍWK	ÑÝX›HÛ™YZ[ÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔLÎH›ÙXÝMÎHÝX›HÛ™YZ[ÈÝ\œ™[KŒÉH˜]Ó‘‹ÛÛ[Z[˜[ËZXÜ›Øš[ÛÙÞH[™X™[[™È›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈM›ÙXÝN˜]YÚ™Y\‹‚˜ÛÛœÝ™Y\^O˜Ø[Ê	Ñ˜]YÚ™Y\‰ËË‹‹œØ[\K[š]‰Û[	Ë[œÚ]NŒK›ÝZ[Ž‹KØ\˜ŽŒËK˜]ŒšXœ™NŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛÝYØ\ŽŒYYŒÛÙ][NKØØ[Ø]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒÌÌXÚÎŒÌÌ’Y[]NYK‘Ü˜YN‰Ü™YÝ[\‰Ë”›ØÙ\ÜÎ‰Ý[œ\Ý]\š^™Y	ËP•ŽK”ŒËŒËÓÌŽŒKŽ“Y][›ÛLÛÜ\ŽŒ‹’\›ÛŽK“XY‹Œ‹\œÙ[šXÎ‹ŒKØYZ][N‹ŒK•ÎŽNKÛÛY›Ü›N‰ØXœÙ[	Ë•Ú[‰ØXœÙ[	Ë“X™[YK•Ø\›š[™ÎYK“›ÐÛZ[\ÎYKY\ÙY™˜[ÙK‹‹žJNÛ]MMX™Y\ŠßJNÙ›ÜŠÛÛœÝÈÙˆÉÙP•“ÒÉË	Ù”ÒÉË	ÙÓÌ“ÒÉË	Ù“Y][›ÛÒÉË	ÙÛÜ\“ÒÉË	Ù’\›Û“ÒÉË	Ù“XYÒÉË	Ù\œÙ[šXÓÒÉË	ÙØYZ][SÒÉË	Ù•ÓÒÉË	ÙÛÛY›Ü›SÒÉË	Ù•Ú[ÒÉ×JX\ÜÙ\
MMÚ×JNØ\ÜÙ\
X™Y\ŠÙP•Ž‹_JK™P•“ÒÊNØ\ÜÙ\
X™Y\ŠÙP•ŽKŒ_JK™P•“ÒÊNØ\ÜÙ\
™Y\ŠÙ‘Ü˜YN‰ÜÝ›Û™ÉËP•ŽKŒ_JK™P•“ÒÊNØ\ÜÙ\
™Y\ŠÙ‘Ü˜YN‰ÜÝ›Û™ÉËP•ŽŽJK™P•“ÒÊNØ\ÜÙ\
X™Y\ŠÙ‘Ü˜YN‰ÜÝ›Û™ÉËP•ŽŽŒ_JK™P•“ÒÊNØ\ÜÙ\
X™Y\ŠÙ”Ž_JK™”ÒÊNØ\ÜÙ\
X™Y\ŠÙÓÌŽŒËŒ_JK™ÓÌ“ÒÊNØ\ÜÙ\
X™Y\ŠÙ•ÎŒLJK™•ÓÒÊNØ\ÜÙ\
™Y\ŠÙ•Ø\›š[™Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÐÓÓ”ÕSTSÓˆÑˆSÓÒÓ	ÊJJNØ\ÜÙ\
™Y\ŠÙ“›ÐÛZ[\Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ó›ÈX[ÛZ[IÊJJNØ\ÜÙ\
™Y\ŠÙY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛÜ™[˜\žH˜]YÚ™Y\‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌN—VÍWK	Ñ˜]YÚ™Y\‰ÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔM›ÙXÝN˜]YÚ™Y\ˆ^XÝÛ\ÜËÚ[Z\ÝžKÝšXÝZXÜ›Øš[ÛÙÞH[™X™[[™È›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMH›ÙXÝNHšYY\šXÛÝË‚˜ÛÛœÝ\^O˜Ø[Ê	ÑšYY\šXÛÝÉËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒËØ\˜ŽŒË˜]‹KšXœ™NËÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽLËYYŒÛÙ][NŒLØØ[ŒŽLØ]Œ˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒÌXÚÎŒL\˜\Ú\ÎYK\Y[]NYK\Ý[N‰Ú[™\ÉË\™X]Y[‰Ý[™X]Y	Ë\[Ú\ÝŒŒ\ÛXœÎŒ‹\[XYÙYŒ‹\œ›ÚÙ[ŽŒ‹\[œÙXÝ\NŒ‹\[Ý[NŒK\[[X]\™NŒL\Ý[SX™[YK\ZXÜ›ÎYK\Ý”ØÛÜNYK\Y\ÙY™˜[ÙK\Ý[š]\Õ\ÙY™˜[ÙK‹‹žJNÛ]MMOX\ŠßJNØ\ÜÙ\
MMK˜\[Ú\ÝÒÉ‰œMMK˜\ÛÛXš[™YÒÉ‰œMMK˜\[Ý[SÒÉ‰œMMK˜\[[X]\™SÒÊNØ\ÜÙ\
X\ŠØ\[Ú\ÝŒŒŒ_JK˜\[Ú\ÝÒÊNØ\ÜÙ\
\ŠØ\™X]Y[‰Ü™\Ù\™Y	Ë\[Ú\ÝŒK\Y\ÙYYK\Y]šY[˜ÙNY_JK˜\[Ú\ÝÒÊNØ\ÜÙ\
X\ŠØ\™X]Y[‰Ü™\Ù\™Y	Ë\[Ú\ÝŒKŒK\Y\ÙYYK\Y]šY[˜ÙNY_JK˜\[Ú\ÝÒÊNØ\ÜÙ\
X\ŠØ\ÛXœÎ\[XYÙY\œ›ÚÙ[Ž\[œÙXÝ\NŒ‹\[Ý[NŒKŒ_JK˜\ÛÛXš[™YÒÊNØ\ÜÙ\
\ŠØ\[[X]\™NŒLJK˜\ÛÛXš[™YOONJNØ\ÜÙ\
X\ŠØ\[[X]\™NŒLŒ_JK˜\[[X]\™SÒÊNØ\ÜÙ\™\]X[
\ŠØ\Ý[N‰ÜÛXœÉË\ÛXœÎ›[\[XYÙY›[\œ›ÚÙ[Ž›[\[œÙXÝ\N›[\[Ý[N›[\[[X]\™N›[JK˜\ÛÛXš[™YÒË[™Yš[™Y
NØ\ÜÙ\
\ŠØ\Ý[š]\Õ\ÙYYK\Ý[š]\ÎŒL\Y]šY[˜ÙNY_JK˜\Ý[š]\ÓÒÊNØ\ÜÙ\
X\ŠØ\Ý[š]\Õ\ÙYYK\Ý[š]\ÎŒLŒK\Y]šY[˜ÙNY_JK˜\Ý[š]\ÓÒÊNØ\ÜÙ\
\ŠØ\™X]Y[‰Ü™\Ù\™Y	Ë\Y\ÙY™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÚY[YšYY\›Z]Y™\Ù\˜]]™IÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌN×VÍWK	ÑšYY\šXÛÝÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMH›ÙXÝNHšYY\šXÛÝÈ[Ú\Ý\™KY™XÝXÛÛXš[˜][Û‹Ý[H[™Y]]™H›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMˆ›ÙXÝNˆšYYœZ]Ý™YÙ]X›KÛ][Ý]œ™\Ú[™\‹‚˜ÛÛœÝ[Ý]^O˜Ø[Ê	ÑšYYœZ]ËÝ™YÙ]X›\ËÛ]˜\ÙY[Ý]œ™\Ú[™\œÉËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŽØ\˜ŽK˜]ŒL‹šXœ™NŽÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒÍKYYKÛÙ][NŒLØØ[Ø]Œ‹˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎKXÚÎŒLY˜\Ú\ÎYKYØ]YÛÜžNYKY“XZ›ÜÛ\ÜÎ‰ÙœZ]	ËY“XZ›ÜŽ‰ÑšYY]HMIIËY‘›Ü›][NYKY’Üš^›Û[YKY\™XØN‰Û›ÉËY“›ÕØ˜XØÛÎYKY[\™Ù[œÎYKY“ZXÜ›ÎYKYÝ”ØÛÜNYKYÛZ[\ÎYKY“X™[YKYY\ÙY™˜[ÙKY”Ú[ŽYK‹‹žJNÛ]MM[[Ý]
ßJNØ\ÜÙ\™\]X[
MM‹˜Ø][ÙÝYP]Y]	ÐÓÓTUIÊNØ\ÜÙ\
[Ý]
ÛYØ]YÛÜžN™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÍKŒ‹ŒIÊJJNØ\ÜÙ\
[Ý]
ÛY’Üš^›Û[™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Û\™Ù\ÝÛXZ›Üˆ[™Ü™YY[	ÊJJNØ\ÜÙ\
[Ý]
ÛY“XZ›ÜŽ‰ÉßJK›Z\ÜÚ[™Ëš[˜ÛY\Ê	Û\™Ù\ÝÛXZ›Üˆ[™Ü™YY[[™\˜Ù[YÙIÊJNØ\ÜÙ\
[Ý]
ÛY\™XØN‰ÞY\ÉËY\™XØQ]šY[˜ÙN™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛÜ™[˜\žH™YH]	ÊJJNØ\ÜÙ\
[Ý]
ÛY“›ÕØ˜XØÛÎ™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÝØ˜XØÛÉÊJJNØ\ÜÙ\
[Ý]
ÛYY\ÙYYKYY]šY[˜ÙN™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛXZ[ˆØ]YÛÜžHKŒ‰ÊJJNØ\ÜÙ\
[Ý]
ÛY“ZXÜ›Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Û›Ë\]ÙÙ[‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌNVÍWK	ÑšYYœZ]ËÝ™YÙ]X›\ËÛ]˜\ÙY[Ý]œ™\Ú[™\œÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMˆ›ÙXÝNˆÙ™šXÚX[KŒ‹ŒHXZ›Ü‹Z[™Ü™YY[›ÜšY]\žKY]]™H[™ØY™]H›Ý]\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMÈ›ÙXÝNÈšYY[™ÚK‚˜ÛÛœÝ[™ÚO^O˜Ø[Ê	ÑšYY[™ÚIËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒKØ\˜ŽL˜]ŒËšXœ™NŒŒÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽKYYŒÛÙ][NŒKØØ[ŒÌØ]‹K˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒLXÚÎŒLP˜\Ú\ÎYKRY[]NYKT›Ý]N‰Ùœ™Y^™IËUØ]\Ž‹SZ[™\˜[Œ‹SÜ™Ø[šXÎ‹Œ‹SXYÙÛÝŒKTÙ\š[Ý\Î‹KPÜ\ÚY‹PØ\˜›Ûš^™YŒ‹Q[XYÙYŒŒTÝ[Ô›Ý]N‰Û[Z]Y	ËTÝ[ÜÎŒLPØ\ÎŒLSX™[YKS]\Ú›ÛÛNYKPYØ\šXÎŒLPÝ”ØÛÜNYKSZXÜ›ÎYKPY\ÙY™˜[ÙK‹‹žJNÛ]MMÏY[™ÚJßJNÙ›ÜŠÛÛœÝÈÙˆÉÙUØ]\“ÒÉË	ÙSZ[™\˜[ÒÉË	ÙSÜ™Ø[šXÓÒÉË	ÙSXYÙÛÝÒÉË	ÙTÙ\š[Ý\ÓÒÉË	ÙPÜ\ÚYÒÉË	ÙPØ\˜›Ûš^™YÒÉË	ÙQ[XYÙYÒÉË	ÙTÝ[ÓÒÉË	ÙPYØ\šXÓÒÉ×JX\ÜÙ\
MMÖÚ×JNØ\ÜÙ\
Y[™ÚJÙUØ]\Ž‹Œ_JK™UØ]\“ÒÊNØ\ÜÙ\
[™ÚJÙT›Ý]N‰ÛÝ\‰ËUØ]\ŽŒLŸJK™UØ]\“ÒÊNØ\ÜÙ\
Y[™ÚJÙT›Ý]N‰ÛÝ\‰ËUØ]\ŽŒL‹Œ_JK™UØ]\“ÒÊNØ\ÜÙ\
[™ÚJÙT›Ý]N‰ÜÚZ]ZÙIËUØ]\ŽŒLËSÜ™Ø[šXÎŒ_JK™UØ]\“ÒÉ‰™[™ÚJÙT›Ý]N‰ÜÚZ]ZÙIËUØ]\ŽŒLËSÜ™Ø[šXÎŒ_JK™SÜ™Ø[šXÓÒÊNØ\ÜÙ\
Y[™ÚJÙSÜ™Ø[šXÎ‹ŒŒ_JK™SÜ™Ø[šXÓÒÊNØ\ÜÙ\
Y[™ÚJÙTÙ\š[Ý\Î‹L_JK™TÙ\š[Ý\ÓÒÊNØ\ÜÙ\
[™ÚJÙSXYÙÛÝ‹ËTÙ\š[Ý\Î‹ŽJKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYYÝ[XYÙÛÝ	ÊJJNØ\ÜÙ\
Y[™ÚJÙTÝ[ÜÎŒLKPØ\ÎŒLJK™TÝ[ÓÒÊNØ\ÜÙ\
Y[™ÚJÙPYØ\šXÎŒLŒ_JK™PYØ\šXÓÒÊNØ\ÜÙ\™\]X[
[™ÚJÙS]\Ú›ÛÛN™˜[ÙKPYØ\šXÎLJK™PYØ\šXÓÒË[™Yš[™Y
NØ\ÜÙ\
[™ÚJÙPY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÌŒ‹Œ‹Œ‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌNWVÍWK	ÑšYY[™ÚIÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMÈ›ÙXÝNÈšYY[™ÚH›Ý]K[\\š]KY™XÝX™[[™ÞXØ[›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈM›ÙXÝNšYY[™ÚHÛÛ˜Ù[˜]K‚˜ÛÛœÝ˜Ï^O˜Ø[Ê	ÑšYY[™ÚHÛÛ˜Ù[˜]IËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒŒØ\˜ŽL˜]Œ‹šXœ™NŒLÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽKYYŒÛÙ][NŒNLØØ[ŒÌØ]‹ŒË˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒLXÚÎŒL˜Ð˜\Ú\ÎYK˜ÒY[]NYK˜Ô™XÝ\œÛÜŽ‰Ù^˜XÝ	Ë˜ÔØ[\ÜÎË˜ÕØ]\ŽŽK˜ÔØ[K˜ÓZ[™\˜[XœÙ[YK˜ÓÜ™Ø[šXÐXœÙ[YK˜ÔÜXÚY\ÎYK˜ÓX™[YK˜ÓZXÜ›ÎYK˜Ó]\Ú›ÛÛNYK˜ÐYØ\šXÎŒL˜ÐÝ”ØÛÜNYK˜ÐY\ÙY™˜[ÙK˜ÔÛÙ][T™XÛÛ˜Ú[NYK‹‹žJNÛ]MMY˜ÊßJNÙ›ÜŠÛÛœÝÈÙˆÉÙ˜ÔØ[\ÜÓÒÉË	Ù˜ÕØ]\“ÒÉË	Ù˜ÔØ[ÒÉË	Ù˜ÐYØ\šXÓÒÉ×JX\ÜÙ\
MMÚ×JNØ\ÜÙ\
Y˜ÊÙ˜ÔØ[\ÜÎ‹ŽNNNNN_JK™˜ÔØ[\ÜÓÒÊNØ\ÜÙ\
˜ÊÙ˜Ô™XÝ\œÛÜŽ‰ØÛÛ˜Ù[˜]IË˜ÔØ[\ÜÎŒJK™˜ÔØ[\ÜÓÒÊNØ\ÜÙ\
Y˜ÊÙ˜Ô™XÝ\œÛÜŽ‰ØÛÛ˜Ù[˜]IË˜ÔØ[\ÜÎŒŒËŽNNNNN_JK™˜ÔØ[\ÜÓÒÊNØ\ÜÙ\
Y˜ÊÙ˜ÕØ]\ŽŽKŒ_JK™˜ÕØ]\“ÒÊNØ\ÜÙ\
Y˜ÊÙ˜ÔØ[KŒ_JK™˜ÔØ[ÒÊNØ\ÜÙ\
˜ÊÙ˜ÓZ[™\˜[XœÙ[™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛZ[™\˜[[\\š]Y\ÉÊJJNØ\ÜÙ\
˜ÊÙ˜ÓÜ™Ø[šXÐXœÙ[™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛÜ™Ø[šXÈ[\\š]Y\ÉÊJJNØ\ÜÙ\
Y˜ÊÙ˜ÐYØ\šXÎŒLŒ_JK™˜ÐYØ\šXÓÒÊNØ\ÜÙ\™\]X[
˜ÊÙ˜Ó]\Ú›ÛÛN™˜[ÙK˜ÐYØ\šXÎLJK™˜ÐYØ\šXÓÒË[™Yš[™Y
NØ\ÜÙ\
˜ÊÙ˜ÐY\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÌŒ‹Œ‹Œ‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌN—VÍWK	ÑšYY[™ÚHÛÛ˜Ù[˜]IÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔM›ÙXÝNšYY[™ÚHÛÛ˜Ù[˜]H™XÝ\œÛÜ‹ÛÛ\ÜÚ][Û‹[\\š]H[™ØÛÜH›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMH›ÙXÝNHšYYÚ[™Ù\‹‚˜ÛÛœÝÚ[™Ù\^O˜Ø[Ê	ÑšYYÚ[™Ù\ˆ
ÛÛšYYY˜ZÊIËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŽKØ\˜ŽÌ‹˜]šXœ™NŒMÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒËYYŒÛÙ][NŒŒØØ[ŒÌÍKØ]Œ‹˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎKXÚÎŒLÐ˜\Ú\ÎYKÒY[]NYKÑ›Ü›N‰ÝÚÛIËÐ›XXÚ‰Ý[˜›XXÚY	ËÓ[Ú\ÝŒL‹Ñ^˜[™[Ý\ÎŒKÐ\ÚŽÐØSÎŒKŒKÕ›Û][NŒKKÒ[œÙXÝŒKÓ›ÐÛÛÝ\ŽYKÓZXÜ›ÎYKÓXYŒLÐ\œÙ[šXÎKÐY›]Þ[•Ý[ŒÌÐY›]Þ[ŒNŒMKÐÝ”ØÛÜNYKÐY\ÙY™˜[ÙKÔÝ[š]U\ÙY™˜[ÙKÓX™[YK‹‹žJNÛ]MMOYÚ[™Ù\ŠßJNÙ›ÜŠÛÛœÝÈÙˆÉÙÓ[Ú\ÝÒÉË	ÙÑ^˜[™[Ý\ÓÒÉË	ÙÐ\ÚÒÉË	ÙÐØSÓÒÉË	ÙÕ›Û][SÒÉË	ÙÒ[œÙXÝÒÉË	ÙÓXYÒÉË	ÙÐ\œÙ[šXÓÒÉË	ÙÐY›]Þ[•Ý[ÒÉË	ÙÐY›]Þ[ŒSÒÉ×JX\ÜÙ\
MMVÚ×JNØ\ÜÙ\
YÚ[™Ù\ŠÙÓ[Ú\ÝŒL‹Œ_JK™Ó[Ú\ÝÒÊNØ\ÜÙ\
Ú[™Ù\ŠÙÐ›XXÚ‰Ø›XXÚY	ËÐ\ÚŒL‹ÐØSÎŒ‹_JK™Ð\ÚÒÉ‰™Ú[™Ù\ŠÙÐ›XXÚ‰Ø›XXÚY	ËÐ\ÚŒL‹ÐØSÎŒ‹_JK™ÐØSÓÒÊNØ\ÜÙ\
YÚ[™Ù\ŠÙÐ›XXÚ‰Ø›XXÚY	ËÐ\ÚŒL‹ŒKÐØSÎŒ‹_JK™Ð\ÚÒÊNØ\ÜÙ\
YÚ[™Ù\ŠÙÕ›Û][NŒKNNNN_JK™Õ›Û][SÒÊNÛ]ÜYÚ[™Ù\ŠÙÑ›Ü›N‰ÜÝÙ\‰ËÕ›Û][NŒKÕØ]\\ÚŒKËÐRPNŒKÐ[ÛÚÛKŒKÐÛÛŒLŽ_JNÙ›ÜŠÛÛœÝÈÙˆÉÙÕ›Û][SÒÉË	ÙÕØ]\\ÚÒÉË	ÙÐRPSÒÉË	ÙÐ[ÛÚÛÒÉË	ÙÐÛÛÒÉ×JX\ÜÙ\
ÜÚ×JNØ\ÜÙ\
YÚ[™Ù\ŠÙÑ›Ü›N‰ÜÝÙ\‰ËÕ›Û][N‹ŽNNNNNKÕØ]\\ÚŒKËÐRPNŒKÐ[ÛÚÛKŒKÐÛÛŒLŽ_JK™Õ›Û][SÒÊNØ\ÜÙ\
Ú[™Ù\ŠÙÐY›]Þ[•Ý[ŒLÐY›]Þ[ŒNŒL_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYY	ÊJJNØ\ÜÙ\
Ú[™Ù\ŠÙÔÝ[š]U\ÙYYKÔÝ[š]NŒMLÐY]šY[˜ÙNY_JK™ÔÝ[š]SÒÊNØ\ÜÙ\
YÚ[™Ù\ŠÙÔÝ[š]U\ÙYYKÔÝ[š]NŒMLŒKÐY]šY[˜ÙNY_JK™ÔÝ[š]SÒÊNØ\ÜÙ\™\]X[
›ÝÜÖÌN×VÍWK	ÑšYYÚ[™Ù\ˆ
ÛÛšYYY˜ZÊIÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMH›ÙXÝNHšYYÚ[™Ù\ˆ›Ü›K™X]Y[ÛÛ\ÜÚ][Û‹ZXÜ›Øš[ÛÙÞH[™ÛÛ[Z[˜[›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMˆ›ÙXÝNˆšYY]\™[ÜˆšYY˜^HXY‹‚˜ÛÛœÝ˜^O^O˜Ø[Ê	ÑšYY]\™[ÜˆšYY˜^HXY‰ËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŽØ\˜ŽÍK˜]ŽšXœ™NŒ‹Û[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒKYYŒÛÙ][NŒŒØØ[ŒÌLØ]Œ‹˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒ‹XÚÎL›˜\Ú\ÎYK›ÜXÚY\ÎYK›Y[]NYK››Ü›N‰ÝÚÛIË›[Ú\ÝŽ›^˜[™[Ý\ÎŒ‹››Ü™ZYÛŽ‹Œ‹›RPNŒ‹››Û][NŒK›ZXÜ›ÎYK›XYŒL›\œÙ[šXÎK›Y›]Þ[•Ý[ŒÌ›Y›]Þ[ŒNŒMK›Ý”ØÛÜNYK›Y\ÙY™˜[ÙK›Ý[š]U\ÙY™˜[ÙK›X™[YK‹‹žJNÛ]MMX˜^JßJNÙ›ÜŠÛÛœÝÈÙˆÉØ›[Ú\ÝÒÉË	Ø›^˜[™[Ý\ÓÒÉË	Ø››Ü™ZYÛ“ÒÉË	Ø›RPSÒÉË	Ø››Û][SÒÉË	Ø›XYÒÉË	Ø›\œÙ[šXÓÒÉË	Ø›Y›]Þ[•Ý[ÒÉË	Ø›Y›]Þ[ŒSÒÉ×JX\ÜÙ\
MM–Ú×JNØ\ÜÙ\
X˜^JØ›[Ú\ÝŽŒ_JK˜›[Ú\ÝÒÊNØ\ÜÙ\
X˜^JØ››Ü™ZYÛŽ‹ŒŒ_JK˜››Ü™ZYÛ“ÒÊNØ\ÜÙ\
X˜^JØ››Û][N‹ŽNNNNN_JK˜››Û][SÒÊNÛ]œX˜^JØ››Ü›N‰ÜÝÙ\‰Ë››Û][N‹Ž›šXœ™NŒÌJNØ\ÜÙ\
œ˜››Û][SÒÉ‰˜œ˜›šXœ™SÒÊNØ\ÜÙ\
X˜^JØ››Ü›N‰ÜÝÙ\‰Ë››Û][N‹ÎNNNNK›šXœ™NŒÌJK˜››Û][SÒÊNØ\ÜÙ\
X˜^JØ››Ü›N‰ÜÝÙ\‰Ë››Û][N‹Ž›šXœ™NŒÌŒ_JK˜›šXœ™SÒÊNØ\ÜÙ\
˜^JØ›ÜXÚY\Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ó]\\È›Øš[\ÉÊJJNØ\ÜÙ\
˜^JØ›Y›]Þ[•Ý[ŒL›Y›]Þ[ŒNŒL_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYY	ÊJJNØ\ÜÙ\
˜^JØ›Ý[š]U\ÙYYK›Ý[š]NŒML›Y]šY[˜ÙNY_JK˜›Ý[š]SÒÊNØ\ÜÙ\
X˜^JØ›Ý[š]U\ÙYYK›Ý[š]NŒMLŒK›Y]šY[˜ÙNY_JK˜›Ý[š]SÒÊNØ\ÜÙ\™\]X[
›ÝÜÖÌNVÍWK	ÑšYY]\™[ÜˆšYY˜^HXY‰ÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMˆ›ÙXÝNˆšYY]\™[Ð˜^HXYˆÜXÚY\Ë›Ü›KÛÛ\ÜÚ][Ûˆ[™ÛÛ[Z[˜[›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMÈ›ÙXÝNÈšYYX[™ÛÈÝÙ\ˆ
[XÚ\ŠK‚˜ÛÛœÝ[XÚ\^O˜Ø[Ê	ÑšYYX[™ÛÈÝÙ\ˆ
[XÚ\ŠIËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽØ\˜ŽÍK˜]ŒËšXœ™N‹Û[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒÌYYŒÛÙ][NŒNLØØ[ŒÌŒØ]‹K˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎKXÚÎŒL[\˜\Ú\ÎYK[\Y[]NYK[\[Ú\ÝŒL‹[\\Ú‹[\RPNŒKK[\šXœ™N‹[\XÚY]NŒL‹[\Ø[\ÙYYK[\Ø[K[\›Ô™\Ù\˜]]™NYK[\›ÐÛÛÝ\‘›]›Ý\ŽYK[\ZXÜ›ÎYK[\XYŒL[\\œÙ[šXÎK[\Y›]Þ[•Ý[ŒÌ[\Y›]Þ[ŒNŒMK[\Ý”ØÛÜNYK[\Y\ÙY™˜[ÙK[\ÛÙ][T™XÛÛ˜Ú[NYK[\X™[YK‹‹žJNÛ]MMÏX[XÚ\ŠßJNÙ›ÜŠÛÛœÝÈÙˆÉØ[\[Ú\ÝÒÉË	Ø[\\ÚÒÉË	Ø[\RPSÒÉË	Ø[\šXœ™SÒÉË	Ø[\XÚY]SÒÉË	Ø[\Ø[ÒÉË	Ø[\XYÒÉË	Ø[\\œÙ[šXÓÒÉË	Ø[\Y›]Þ[•Ý[ÒÉË	Ø[\Y›]Þ[ŒSÒÉ×JX\ÜÙ\
MMÖÚ×JNØ\ÜÙ\
X[XÚ\ŠØ[\[Ú\ÝŒL‹Œ_JK˜[\[Ú\ÝÒÊNØ\ÜÙ\
X[XÚ\ŠØ[\\Ú‹Œ_JK˜[\\ÚÒÊNØ\ÜÙ\
X[XÚ\ŠØ[\XÚY]NŒLKŽNNNNN_JK˜[\XÚY]SÒÊNØ\ÜÙ\
[XÚ\ŠØ[\XÚY]NŒŸJK˜[\XÚY]SÒÊNØ\ÜÙ\
X[XÚ\ŠØ[\XÚY]NŒ‹Œ_JK˜[\XÚY]SÒÊNØ\ÜÙ\
X[XÚ\ŠØ[\Ø[KŒ_JK˜[\Ø[ÒÊNØ\ÜÙ\
[XÚ\ŠØ[\Ø[\ÙY™˜[ÙK[\Ø[Œ_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÜÜÚ]]™HØ[	ÊJJNØ\ÜÙ\
[XÚ\ŠØ[\›Ô™\Ù\˜]]™N™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ü›ÚXš]È™\Ù\˜]]™\ÉÊJJNØ\ÜÙ\
[XÚ\ŠØ[\›ÐÛÛÝ\‘›]›Ý\Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØÛÛÝ\š[™ÉÊJJNØ\ÜÙ\
[XÚ\ŠØ[\Y›]Þ[•Ý[ŒL[\Y›]Þ[ŒNŒL_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYY	ÊJJNØ\ÜÙ\
[XÚ\ŠØ[\Y\ÙYY_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ð\[™^IÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌNWVÍWK	ÑšYYX[™ÛÈÝÙ\ˆ
[XÚ\ŠIÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMÈ›ÙXÝNÈ[XÚ\ˆÛÛ\ÜÚ][Û‹XÚY]KY]]™H[™ÛÛ[Z[˜[›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈM›ÙXÝNšYYX[™ÛÈÛXÙ\Ë‚˜ÛÛœÝX[™ÛÔÛXÙ\Ï^O˜Ø[Ê	ÑšYYX[™ÛÈÛXÙ\ÉËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒËØ\˜ŽŽ˜]ŒKšXœ™NËÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽKYYŒÛÙ][NŒNLØØ[ŒÍØ]‹Œ‹˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒŒXÚÎŒL\Ð˜\Ú\ÎYK\ÒY[]NYK\ÔÚÚ[‘XÛ\™YYK\Ñ^˜[™[Ý\Î\Ò[›Ü™Ø[šXÎŒ‹\Ó[Ú\ÝŒL‹\Ñ[XYÙYK\ÔÙYY‹\ÔØ[\ÙYYK\ÔØ[K\Ó›Ô™\Ù\˜]]™NYK\Ó›ÐÛÛÝ\‘›]›Ý\ŽYK\ÓZXÜ›ÎYK\ÓXYŒL\Ð\œÙ[šXÎK\ÐY›]Þ[•Ý[ŒÌ\ÐY›]Þ[ŒNŒMK\ÐÝ”ØÛÜNYK\ÐY\ÙY™˜[ÙK\ÔÛÙ][T™XÛÛ˜Ú[NYK\ÓX™[YK‹‹žJNÛ]MM[X[™ÛÔÛXÙ\ÊßJNÙ›ÜŠÛÛœÝÈÙˆÉÙ\Ñ^˜[™[Ý\ÓÒÉË	Ù\Ò[›Ü™Ø[šXÓÒÉË	Ù\Ó[Ú\ÝÒÉË	Ù\Ñ[XYÙYÒÉË	Ù\ÔÙYYÒÉË	Ù\ÔØ[ÒÉË	Ù\ÓXYÒÉË	Ù\Ð\œÙ[šXÓÒÉË	Ù\ÐY›]Þ[•Ý[ÒÉË	Ù\ÐY›]Þ[ŒSÒÉ×JX\ÜÙ\
MMÚ×JNØ\ÜÙ\
[X[™ÛÔÛXÙ\ÊÙ\Ñ^˜[™[Ý\ÎŒ_JK™\Ñ^˜[™[Ý\ÓÒÊNØ\ÜÙ\
[X[™ÛÔÛXÙ\ÊÙ\Ò[›Ü™Ø[šXÎŒ‹Œ_JK™\Ò[›Ü™Ø[šXÓÒÊNØ\ÜÙ\
X[™ÛÔÛXÙ\ÊÙ\Ñ^˜[™[Ý\ÎŒK\Ò[›Ü™Ø[šXÎŒK_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYY	ÊJJNØ\ÜÙ\
[X[™ÛÔÛXÙ\ÊÙ\Ó[Ú\ÝŒL‹Œ_JK™\Ó[Ú\ÝÒÊNØ\ÜÙ\
[X[™ÛÔÛXÙ\ÊÙ\Ñ[XYÙYKŒ_JK™\Ñ[XYÙYÒÊNØ\ÜÙ\
[X[™ÛÔÛXÙ\ÊÙ\ÔÙYY‹Œ_JK™\ÔÙYYÒÊNØ\ÜÙ\
[X[™ÛÔÛXÙ\ÊÙ\ÔØ[KŒ_JK™\ÔØ[ÒÊNØ\ÜÙ\
X[™ÛÔÛXÙ\ÊÙ\ÔÚÚ[‘XÛ\™Y™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÝÚ]\ÚÚ[‰ÊJJNØ\ÜÙ\
X[™ÛÔÛXÙ\ÊÙ\Ó›Ô™\Ù\˜]]™N™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ü›ÚXš]È™\Ù\˜]]™\ÉÊJJNØ\ÜÙ\
X[™ÛÔÛXÙ\ÊÙ\ÐY›]Þ[•Ý[ŒL\ÐY›]Þ[ŒNŒL_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYY	ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌNLVÍWK	ÑšYYX[™ÛÈÛXÙ\ÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔM›ÙXÝNšYYX[™ÛÈÛXÙ\ÈY™XÝY]]™KZXÜ›Øš[ÛÙÞH[™ÛÛ[Z[˜[›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMH›ÙXÝNHšYYZ[‚˜ÛÛœÝZ[^O˜Ø[Ê	ÑšYYZ[	ËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒŒØ\˜ŽL‹˜]‹šXœ™NŒŽKÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒ‹YYŒÛÙ][NŒLØØ[ŒŽKØ]ŒKK˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒ‹XÚÎL[˜\Ú\ÎYK[”ÜXÚY\ÎYK[’Y[]NYK[“[Ú\ÝŒLË[‘›Ü™ZYÛŽŒK[‘^˜[™[Ý\ÎŒË[\ÚŒL‹[RPNŒ‹K[•›Û][N‹K[“ZXÜ›ÎYK[“XYŒL[\œÙ[šXÎK[Y›]Þ[•Ý[ŒÌ[Y›]Þ[ŒNŒMK[Ý”ØÛÜNYK[Y\ÙY™˜[ÙK[”Ý[š]U\ÙY™˜[ÙK[“X™[YK‹‹žJNÛ]MMO[Z[
ßJNÙ›ÜŠÛÛœÝÈÙˆÉÙ[“[Ú\ÝÒÉË	Ù[‘›Ü™ZYÛ“ÒÉË	Ù[‘^˜[™[Ý\ÓÒÉË	Ù[\ÚÒÉË	Ù[RPSÒÉË	Ù[•›Û][SÒÉË	Ù[“XYÒÉË	Ù[\œÙ[šXÓÒÉË	Ù[Y›]Þ[•Ý[ÒÉË	Ù[Y›]Þ[ŒSÒÉ×JX\ÜÙ\
MMVÚ×JNØ\ÜÙ\
[Z[
Ù[“[Ú\ÝŒLËŒ_JK™[“[Ú\ÝÒÊNØ\ÜÙ\
[Z[
Ù[‘›Ü™ZYÛŽŒKŒ_JK™[‘›Ü™ZYÛ“ÒÊNØ\ÜÙ\
[Z[
Ù[‘^˜[™[Ý\ÎŒËŒ_JK™[‘^˜[™[Ý\ÓÒÊNØ\ÜÙ\
[Z[
Ù[\ÚŒL‹Œ_JK™[\ÚÒÊNØ\ÜÙ\
[Z[
Ù[RPNŒ‹L_JK™[RPSÒÊNØ\ÜÙ\
[Z[
Ù[•›Û][N‹NNNN_JK™[•›Û][SÒÊNØ\ÜÙ\
Z[
Ù[”ÜXÚY\Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÓY[HÜXØ]IÊJJNØ\ÜÙ\
Z[
Ù[Y›]Þ[•Ý[ŒL[Y›]Þ[ŒNŒL_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYY	ÊJJNØ\ÜÙ\
Z[
Ù[”Ý[š]U\ÙYYK[”Ý[š]NŒML[Y]šY[˜ÙNY_JK™[”Ý[š]SÒÊNØ\ÜÙ\
[Z[
Ù[”Ý[š]U\ÙYYK[”Ý[š]NŒMLŒK[Y]šY[˜ÙNY_JK™[”Ý[š]SÒÊNØ\ÜÙ\™\]X[
›ÝÜÖÌNLWVÍWK	ÑšYYZ[	ÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMH›ÙXÝNHšYYZ[ÜXÚY\ËÛÛ\ÜÚ][Û‹ZXÜ›Øš[ÛÙÞH[™ÛÛ[Z[˜[›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMLˆ›ÙXÝNLˆšYYÜ™YØ[›Ë‚˜ÛÛœÝÜ™YØ[›Ï^O˜Ø[Ê	ÑšYYÜ™YØ[›ÉËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŽKØ\˜ŽŽK˜]šXœ™NËÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽYYŒÛÙ][NŒKØØ[ŒKØ]Œ‹˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒ‹XÚÎLÜ™Ð˜\Ú\ÎYKÜ™ÔÜXÚY\ÎYKÜ™ÒY[]NYKÜ™Ñ›Ü›N‰ÝÚÛIËÜ™Ó[Ú\ÝŒL‹Ü™Ñ^˜[™[Ý\ÎŒËÜ™Ñ›Ü™ZYÛŽ‹Œ‹Ü™ÐRPNŒ‹Ü™Õ›Û][NŒKŽÜ™ÓZXÜ›ÎYKÜ™ÓXYŒLÜ™Ð\œÙ[šXÎKÜ™ÐY›]Þ[•Ý[ŒÌÜ™ÐY›]Þ[ŒNŒMKÜ™ÐÝŽYKÜ™ÐY\ÙY™˜[ÙKÜ™ÓX™[YK‹‹žJNÛ]MML[Ü™YØ[›ÊßJNÙ›ÜŠÛÛœÝÈÙˆÉÛÜ™Ó[Ú\ÝÒÉË	ÛÜ™Ñ^˜[™[Ý\ÓÒÉË	ÛÜ™Ñ›Ü™ZYÛ“ÒÉË	ÛÜ™ÐRPSÒÉË	ÛÜ™Õ›Û][SÒÉË	ÛÜ™ÓXYÒÉË	ÛÜ™Ð\œÙ[šXÓÒÉË	ÛÜ™ÐY›]Þ[•Ý[ÒÉË	ÛÜ™ÐY›]Þ[ŒSÒÉ×JX\ÜÙ\
MML–Ú×JNØ\ÜÙ\
[Ü™YØ[›ÊÛÜ™Ó[Ú\ÝŒL‹Œ_JK›Ü™Ó[Ú\ÝÒÊNØ\ÜÙ\
[Ü™YØ[›ÊÛÜ™Õ›Û][NŒKÎNNNN_JK›Ü™Õ›Û][SÒÊNÛ]Ü[Ü™YØ[›ÊÛÜ™Ñ›Ü›N‰ÜÝÙ\‰ËÜ™Õ›Û][NŒK_JNØ\ÜÙ\
Ü›Ü™Õ›Û][SÒÊNØ\ÜÙ\
[Ü™YØ[›ÊÛÜ™Ñ›Ü›N‰ÜÝÙ\‰ËÜ™Õ›Û][NŒKNNNN_JK›Ü™Õ›Û][SÒÊNØ\ÜÙ\
Ü™YØ[›ÊÛÜ™ÔÜXÚY\Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÛXZ›Ü˜[˜IÊJJNØ\ÜÙ\
Ü™YØ[›ÊÛÜ™ÐY›]Þ[•Ý[ŒLÜ™ÐY›]Þ[ŒNŒL_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ØØ[››Ý^ÙYY	ÊJJNØ\ÜÙ\
Ü™YØ[›ÊÛÜ™ÐY\ÙYYKÜ™ÐY™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÌL‹Œ‹ŒIÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌNMVÍWK	ÑšYYÜ™YØ[›ÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMLˆ›ÙXÝNLˆšYYÜ™YØ[›ÈÜXÚY\Ë›Ü›KÛÛ\ÜÚ][Ûˆ[™ÛÛ[Z[˜[›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMMH›ÙXÝNMHšYYØYÙK‚˜ÛÛœÝØYÙO^O˜Ø[Ê	Ñ’QQÐQÑIËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒLKØ\˜ŽŒK˜]ŒLËšXœ™NÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒ‹YYŒÛÙ][NŒLKØØ[ŒÌMKØ]Ë˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒ‹XÚÎLØYÙP˜\Ú\ÎYKØYÙTÜXÚY\ÎYKØYÙRY[]NYKØYÙTÝ[NYKØYÙS[Ú\ÝŒL‹ØYÙP\ÚŒL‹ØYÙPRPNŒ‹ØYÙU›Û][NŒKKØYÙQ^˜[™[Ý\ÎŒKØYÙTÝ[ÎŒËØYÙPœ›ÝÛŽKØYÙPPÐÎ‰ÌLLLLL	ËØYÙVSN‰ÌLLLLL	ËØYÙQS•‰ÌLLLLL	ËØYÙTÐN‰ÌLLLLL	ËØYÙTØ[YKØYÙTÔÎ‰ÌLLLLL	ËØYÙPÎ‰ÌLLLLL	ËØYÙSXYŒLØYÙP\œÙ[šXÎKØYÙPY›]Þ[•Ý[ŒÌØYÙPY›]Þ[ŒNŒMKØYÙPÝŽYKØYÙPY\ÙY™˜[ÙKØYÙS]š][ÛŽYKØYÙTXÚÎYKØYÙSX™[YKØYÙPÛZ[\ÎYK‹‹žJNÛ]MMMO\ØYÙJßJNÙ›ÜŠÛÛœÝÈÙˆÉÜØYÙS[Ú\ÝÒÉË	ÜØYÙP\ÚÒÉË	ÜØYÙPRPSÒÉË	ÜØYÙU›Û][SÒÉË	ÜØYÙQ^˜[™[Ý\ÓÒÉË	ÜØYÙTÝ[ÓÒÉË	ÜØYÙPœ›ÝÛ“ÒÉË	ÜØYÙPPÐÓÒÉË	ÜØYÙPÓÒÉ×JX\ÜÙ\
MMMVÚ×JNØ\ÜÙ\
\ØYÙJÜØYÙPœ›ÝÛŽKŒ_JKœØYÙPœ›ÝÛ“ÒÊNØ\ÜÙ\
\ØYÙJÜØYÙU›Û][NŒKNNNN_JKœØYÙU›Û][SÒÊNØ\ÜÙ\
ØYÙJÜØYÙTÝ[N™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÜÝ[IÊJJNØ\ÜÙ\
ØYÙJÜØYÙTÜXÚY\Î™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ø™Y›Ü™H›ÝÙ\š[™ÉÊJJNØ\ÜÙ\
\ØYÙJÜØYÙPÎ‰ÌLKLLLL	ßJKœØYÙPÓÒÊNØ\ÜÙ\™\]X[
›ÝÜÖÌNM×VÍWK	Ñ’QQÐQÑIÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMMH›ÙXÝNMHšYYØYÙHY[]KÝ[KÛÛ\ÜÚ][Ûˆ[™ZXÜ›Øš[ÛÙÞH›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMN›ÙXÝNNšYY[YK‚˜ÛÛœÝ[YO^O˜Ø[Ê	Ñ’QQSQIËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŽKØ\˜Ž˜]ËšXœ™NŒÍËÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒ‹YYŒÛÙ][NMKØØ[ŒÍ‹Ø]ŒË˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒ‹XÚÎL[YP˜\Ú\ÎYK[YTÜXÚY\ÎYK[YRY[]NYK[YTÝ[N‰ÝÚÛIË[YTÝ[SX™[YK[YS[Ú\ÝŒL‹[YQ^˜[™[Ý\Î‹K[YQ›Ü™ZYÛŽ‹K[YR[œÙXÝ[XYÙNŒK[YT\Ýœ˜YÛY[ÎŒK[YQ^Ü™]NŒK[YTÝ[ÎK[YP\ÚŒL‹[YPRPNŒËK[YU›Û][NŒK[YU\šXÎŒL[YPPÐÎ‰ÌLLLLL	Ë[YVSN‰ÌLLLLL	Ë[YQS•‰ÌLLLLL	Ë[YTÐN‰ÌLLLLL	Ë[YTØ[YK[YTÔÎ‰ÌLLLLL	Ë[YPÎ‰ÌLLLLL	Ë[YSXYŒL[YP\œÙ[šXÎK[YPY›]Þ[•Ý[ŒÌ[YPY›]Þ[ŒNŒMK[YPÝŽYK[YPY\ÙY™˜[ÙK[YS]š][ÛŽYK[YTXÚÎYK[YSX™[YK[YPÛZ[\ÎYK‹‹žJNÛ]MMN][YJßJNÙ›ÜŠÛÛœÝÈÙˆÉÝ[YS[Ú\ÝÒÉË	Ý[YQ^˜[™[Ý\ÓÒÉË	Ý[YQ›Ü™ZYÛ“ÒÉË	Ý[YR[œÙXÝ[XYÙSÒÉË	Ý[YT\Ýœ˜YÛY[ÓÒÉË	Ý[YQ^Ü™]SÒÉË	Ý[YTÝ[ÓÒÉË	Ý[YP\ÚÒÉË	Ý[YPRPSÒÉË	Ý[YU›Û][SÒÉË	Ý[YU\šXÓÒÉË	Ý[YPPÐÓÒÉË	Ý[YPÓÒÉ×JX\ÜÙ\
MMNÚ×JNÙ›ÜŠÛÛœÝÚË—HÙˆÖÉÝ[YS[Ú\Ý	ËL‹ŒWKÉÝ[YQ^˜[™[Ý\ÉËLWKÉÝ[YQ›Ü™ZYÛ‰ËLWKÉÝ[YR[œÙXÝ[XYÙIËKŒWKÉÝ[YT\Ýœ˜YÛY[ÉËKŒWKÉÝ[YQ^Ü™]IËKŒWKÉÝ[YTÝ[ÉËKŒWKÉÝ[YP\Ú	ËL‹ŒWKÉÝ[YPRPIËËLWKÉÝ[YU\šXÉËLŒWWJX\ÜÙ\
][YJÖÚ×NŸJVÚÊÉÓÒÉ×JNØ\ÜÙ\
][YJÝ[YU›Û][N‹ŽNNNNN_JK[YU›Û][SÒÊNØ\ÜÙ\
[YJÝ[YTÝ[N‰ÙÜ›Ý[™	Ë[YTÝ[SX™[™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÑXÛ\™IÊJJNØ\ÜÙ\
[YJÝ[YRY[]N™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Û]\Ý[™\ÜÉÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌŒVÍWK	Ñ’QQSQIÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMN›ÙXÝNNšYY[YHY[]KÝ[K[]™[ˆ[Z]È[™ZXÜ›Øš[ÛÙÞH›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMŒH›ÙXÝŒHžHœZ]È[™]Ë‚˜ÛÛœÝ›^O˜Ø[Ê	ÑžHœZ]È[™]ÉËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒMKØ\˜ŽK˜]ŒÌšXœ™NŽKÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒKYYŒÛÙ][NŒLØØ[LØ]˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎŒÌXÚÎŒL›˜\Ú\ÎYK›’Y[]NYK›ÛÛ™][ÛŽYK›“›ÐÛÛÝ\ŽYK›‘^˜[™[Ý\ÎŒK›‘[XYÙYŒ‹›XÚY]NŒKŒK›TÎ‰ÍL	Ë›–SN‰ÌLLLLL	Ë›‘[\›Î‰ÌLLLLL	Ë›”Ý\‰ÌLLLLL	Ë›”Ø[YK›“\Ý\šXNYK›‘XÛÛNYK›•šXœš[ÎYK›Y›]Þ[Û\ÜÎ‰Û]ÉË›Y›]Þ[•Ý[ŒMK›Y›]Þ[ŒNŒL›“Ý\Y›]Þ[Ž™˜[ÙK›ÝŽYK›Y\ÙY™˜[ÙK›“]š][ÛŽYK›”XÚÎYK›“X™[YK›ÛZ[\ÎYK‹‹žJNÛ]MMŒOY›ŠßJNÙ›ÜŠÛÛœÝÈÙˆÉÙ›‘^˜[™[Ý\ÓÒÉË	Ù›‘[XYÙYÒÉË	Ù›XÚY]SÒÉË	Ù›TÓÒÉË	Ù›–SSÒÉË	Ù›‘[\›ÓÒÉË	Ù›”Ý\ÒÉË	Ù›Y›]Þ[•Ý[ÒÉË	Ù›Y›]Þ[ŒSÒÉ×JX\ÜÙ\
MMŒVÚ×JNØ\ÜÙ\
Y›ŠÙ›‘^˜[™[Ý\ÎŒKŒ_JK™›‘^˜[™[Ý\ÓÒÊNØ\ÜÙ\
Y›ŠÙ›‘[XYÙYŒ‹Œ_JK™›‘[XYÙYÒÊNØ\ÜÙ\
Y›ŠÙ›XÚY]NŒKŒL_JK™›XÚY]SÒÊNØ\ÜÙ\
Y›ŠÙ›TÎ‰ÌLK	ßJK™›TÓÒÊNØ\ÜÙ\
Y›ŠÙ›–SN‰ÌLKLLLL	ßJK™›–SSÒÊNØ\ÜÙ\
Y›ŠÙ›Y›]Þ[•Ý[ŒMKŒ_JK™›Y›]Þ[•Ý[ÒÊNÛ]šYÏY›ŠÙ›Y›]Þ[Û\ÜÎ‰ÙšYÜÉË›Y›]Þ[•Ý[ŒL›Y›]Þ[ŒNŒLJNØ\ÜÙ\
šYË™›Y›]Þ[•Ý[ÒÉ‰™šYË™›Y›]Þ[ŒSÒÊNØ\ÜÙ\
Y›ŠÙ›Y›]Þ[Û\ÜÎ‰ÙšYÜÉË›Y›]Þ[•Ý[ŒLŒK›Y›]Þ[ŒNŒLJK™›Y›]Þ[•Ý[ÒÊNØ\ÜÙ\
›ŠÙ›Y›]Þ[Û\ÜÎ‰ÛÝ\‰Ë›Y›]Þ[•Ý[‰ÉË›Y›]Þ[ŒN‰ÉË›“Ý\Y›]Þ[Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÙÈ›Ý˜[œÙ™\‰ÊJJNØ\ÜÙ\
›ŠÙ›“›ÐÛÛÝ\Ž™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	Ü›ÚXš]Y	ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌŒ×VÍWK	ÑžHœZ]È[™]ÉÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMŒH›ÙXÝŒHY[]KÛÛ\ÜÚ][Û‹ZXÜ›Øš[ÛÙÞH[™\XÛK\ÜXÚYšXÈY›]Þ[ˆ›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ‚‹ËÈMŒÈ›ÙXÝŒÈ\[HÚX]XZYK‚˜ÛÛœÝÛO^O˜Ø[Ê	Ñ\[HÚX]XZYIËË‹‹œØ[\K[š]‰ÙÉË›ÝZ[ŽŒL‹Ø\˜ŽÍ˜]ŒKšXœ™NŒËÛ[ÛÎŒ\ž]š]ÛŒÜ™Ø[šXÎŒ][›ÛŒÝYØ\ŽŒKYYŒÛÙ][NKØØ[ŒÍLØ]‹Œ‹˜[œÎŒ[š[X[™˜[ÙKÚÛŒÙ\š[™ÎLXÚÎŒLÛP˜\Ú\ÎYKÛRY[]NYKÛS[Ú\Ý\™NŒLËÛP\ÚŒKÍKÛPRPN‹ŒMKÛT›ÝZ[ŽŒLKÛPXÚY]N‹ŒL‹ÛT\ÜÌÌMNŽÛPY›]Þ[•Ý[ŒMKÛPY›]Þ[ŒNŒLÛS^XÛÝÞ[”ØÛÜNYKÛPÝŽYKÛPY\ÙY™˜[ÙKÛSZXÜ›ÐÛ\ÜÎYKÛS]š][ÛŽYKÛTXÚÎYKÛSX™[YKÛPÛZ[\ÎYK‹‹žJNÛ]MMŒÏYÛJßJNÙ›ÜŠÛÛœÝÈÙˆÉÙÛS[Ú\Ý\™SÒÉË	ÙÛP\ÚÒÉË	ÙÛPRPSÒÉË	ÙÛT›ÝZ[“ÒÉË	ÙÛPXÚY]SÒÉË	ÙÛT\ÜÌÌMSÒÉË	ÙÛPY›]Þ[•Ý[ÒÉË	ÙÛPY›]Þ[ŒSÒÉ×JX\ÜÙ\
MMŒÖÚ×JNØ\ÜÙ\
YÛJÙÛS[Ú\Ý\™NŒLËŒ_JK™ÛS[Ú\Ý\™SÒÊNØ\ÜÙ\
YÛJÙÛP\ÚŒKÍL_JK™ÛP\ÚÒÊNØ\ÜÙ\
YÛJÙÛPRPN‹ŒML_JK™ÛPRPSÒÊNØ\ÜÙ\
YÛJÙÛT›ÝZ[ŽŒLŽNNNNN_JK™ÛT›ÝZ[“ÒÊNØ\ÜÙ\
YÛJÙÛPXÚY]N‹ŒLŒ_JK™ÛPXÚY]SÒÊNØ\ÜÙ\
YÛJÙÛT\ÜÌÌMNÎKŽNNNNN_JK™ÛT\ÜÌÌMSÒÊNØ\ÜÙ\
ÛJÙÛS^XÛÝÞ[”ØÛÜN™˜[Ù_JKš\ÜÝY\ËœÛÛYJOžš[˜ÛY\Ê	ÙÈ›Ý˜[œÙ™\‰ÊJJNØ\ÜÙ\™\]X[
›ÝÜÖÌŒWVÍWK	Ñ\[HÚX]XZYIÊNØ\ÜÙ\™\]X[
Ü[–ÌVÌKŒÊNØÛÛœÛÛK›ÙÊ	ÔMŒÈ›ÙXÝŒÈ\[HÚX]XZYHY[]KÛÛ\ÜÚ][Ûˆ[™\XÛK\Ú^™H›Ý[™\šY\È\ÜÙYÈÒÕHÓ‰ÊNÂ