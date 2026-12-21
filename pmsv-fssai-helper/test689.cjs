const fs=require('fs'),assert=require('assert'),vm=require('vm'),zlib=require('zlib')
const html=zlib.gunzipSync(fs.readFileSync('PMSV-FSSAI-Product-Helper-R689.html.gz')).toString()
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
 assert.equal(rows[9].cells[3].textContent,1);assert.equal(rows[4].cells[3].textContent,2.5);assert(status.textContent.includes('255'));values[6]=17;b.oninput();assert(status.textContent.includes('sugar'));values[11]=NaN;b.oninput();assert.equal(rows[9].cells[3].textContent,'—');results[i-1].old+=' + panel arithmetic'
}
console.log(results.length,results.filter(r=>r.old.includes('+')).length)
const a=[panel]
const nodes={},el=()=>({querySelectorAll(){return []},value:'',children:[],append(e){this.children.push(e);this.lastChild=e},replaceChildren(){this.children=[];this.value=''},add(e){if(!this.value)this.value=e.value;this.append(e)},setAttribute(k,v){this[k]=v}});
const root={querySelector(k){return nodes[k]??=el()}},form=root.querySelector('#qaForm');form.elements=[];form.reset=()=>{};
vm.runInNewContext(a[0],{document:{getElementById:()=>root,createElement:el},Option:function(t,v){this.textContent=t;this.value=v},setTimeout});
const pick=nodes['#qaPick'];assert.equal(pick.children.length,new Set(rows.map(r=>r[13])).size);
const audited=rows.filter(r=>r[4]==='Full audit completed'),open=rows.filter(r=>r[4]==='Open');
assert.equal(new Set(audited.map(r=>r[13])).size,329);assert.equal(open.length,371);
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
assert.equal(rows[9][4],'Full audit completed');assert.equal(rows.filter(t=>t[4]==='Full audit completed').length,332)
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
assert(r.includes('range '+(s?'met':'unmet'))&&r.includes('minimum '+(g?'met':'unmet'))&&r.includes('HOLD • High fibre'))}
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
 const v=mix23({p23C,p23B});assert(v.includes('designation • '+grade+suffix));assert.equal(v.includes('overlaps'),p23C>=25);assert(!v.includes('HOLD'))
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
console.log('27 • schedule, dose, duration, route and warning checks passed')



const mis28=x=>calc('Misri',{...sample,kcal:396,carb:99,sugar:99,added:99,protein:0,fat:0,sat:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,p28Sugar:true,p28Clear:true,p28Safe:true,p28Label:true,p28Suc:98,p28Ash:.4,p28Ext:.1,p28SO:70,p28Sul:true,p28SA:1,p28Pb:2.5,...x})
const h28=x=>mis28(x).issues.some(t=>t.includes('HOLD'))
assert.equal(mis28({}).energy,396)
for(const x of [{},{p28SA:1.01,p28Pb:5},{p28SO:9.99,p28Sul:false},{p28GI:true,p28Test:true,p28Index:54.99},{p28Palm:true,p28Sugar:false,added:0,p28No:true,p28Basis:true}])assert(!h28(x))
for(const x of [{p28SA:1,p28Pb:2.501},{p28SA:1.01,p28Pb:5.01},{p28SA:null},{p28Ash:.401},{p28Ext:.101},{sugar:90,added:90},{p28Suc:97.99},{p28Suc:100.01},{p28SO:70.01},{p28SO:10,p28Sul:false},{p28Clear:false},{p28Safe:false},{p28GI:true,p28Test:true,p28Index:55},{p28GI:true,p28Index:54},{p28No:true},{p28Low:true},{p28Free:true},{added:0},{unit:'ml'}])assert(h28(x),JSON.stringify(x))
const lot28={misLot:'test',misNutRef:'synthetic',misServing:'10',misPackMass:'50',misNsugar:'99',misNcarb:'99'}
assert(c.PMSVMisri.nutRows(lot28).some(z=>z[4]==='9.9'))
for(const x of [{misServing:'51'},{misNcarb:'101'},{misNadded:'100'}])assert(c.PMSVMisri.nutRows({...lot28,...x}).slice(1).every(z=>!z[4]&&!z[6]&&!z[10]))
console.log('28 • composition, lead, SO₂, claim and export checks passed')



const pm29=x=>calc('Functional premix',{...sample,p29Trade:true,p29Balanced:true,p29Quality:true,p29Label:true,p29N:2,p29Rate:10,p29Pot:2,p29Size:100,p29Times:2,p29Extra:0,...x})
const h29=x=>pm29(x).issues.some(t=>t.includes('HOLD'))
const a29={p29Ast:true},n29={p29Nut:true,p29Pot:100,p29RDA:1000,p29Declared:100,p29Measured:90},pre29={p29Pre:true,p29Pot:1000,p29Rate:200}
assert.equal(pm29(a29).dailyMg,4)
assert.equal(pm29(n29).targetPercent,20)
assert.deepEqual(pm29(n29).rda,{})
for(const x of [a29,{...a29,p29Times:1},{...a29,p29Extra:8},pre29,n29,{...n29,p29Content:true,p29Pot:75,p29Declared:75,p29Measured:75},{...n29,p29High:true,p29Pot:150,p29Declared:150,p29Measured:150},{...n29,p29Pot:500,p29Declared:500,p29Measured:500}])assert(!h29(x),JSON.stringify(x))
for(const x of [{...a29,p29N:1},{...a29,p29N:2.1},{...a29,p29Extra:8.01},{...a29,p29Extra:null},{...a29,p29Pot:.99},{...a29,p29Rate:1001},{...a29,p29Trade:false},{...a29,p29Quality:false},{...pre29,p29Extra:.01},{...n29,p29High:true},{...n29,p29Content:true,p29Pot:74.99},{...n29,p29Extra:800.01},{...n29,p29Measured:89.99},{...n29,p29RDA:0},{...n29,p29Declared:501,p29Measured:501}])assert(h29(x),JSON.stringify(x))
const d29=c.PMSVPremix
for(const [unit,cap] of [['g',100],['mg',100000],['µg',100000000]]){
const f=v=>d29.nutrient({mixLot:'test',mixNutrient:'marker',mixNutValue:String(v),mixNutUnit:unit,mixNutServing:'10',mixNutRef:'synthetic'})
assert(f(cap+1).startsWith('Review'));assert(!f(cap).startsWith('Review'))
}
const long29='0.12345678901234567890123456789012345'
assert.equal(d29.subtotals({rows:[{c:{active:'test'},activeUnit:'mg',activePer:long29,activeDay:long29}]})[0].day,long29)
console.log('29 • premix exposure, claim thresholds, shelf life and exact totals passed')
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
console.log('30 • vinegar, oil, composition, solution, claims and allergen evidence passed')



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
console.log('31 • polyol warnings, dry assay, density, energy, additives and claims passed')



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
console.log('32 • raw identity, trade restriction, finished papad and sodium tests passed')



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
console.log('33 • cations, claim override, additive and unit boundaries passed')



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
console.log('34 • dry basis, fruit routes, preservative and claim tests passed')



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
console.log('35 • foil, residual metals, claims, destination, serving and pack boundaries passed')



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
console.log('39 Krishara • formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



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

console.log('40 Golaka Dugdha • formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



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

console.log('41 Ksheerasara • formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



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

console.log('42 Yava Ksheera • formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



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

console.log('43 Dugdha Kupika • formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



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

console.log('44 Sugandhit Ksheera • formula, yield, claims, milk, Schedule D and ingredient boundaries passed')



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

console.log('45 Kulmasha • variant, nutrition, labelling and safety tests passed')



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
console.log('46 Ace-K • pure, tabletop, all use rows, holds, warnings, ADI and claims passed')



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
console.log('47 INS 503(ii) • composition, 90 Annex exclusions, specific use, nitrogen and claim tests passed')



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

console.log('48 Fumaric acid • composition, permissions, nutrition and claims passed')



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

console.log('49 Tartaric acid • composition, permissions, nutrition and claims passed')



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

console.log('50 Trisodium citrate • composition, permissions, nutrition and claims passed')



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
console.log('51 Ajowan • identity, hygiene, safety, residues, radiation and claims passed')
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
console.log('52 RTD • Table 4, contaminants, 29 additive entries, warnings and energy passed')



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
console.log('53 Almond kernels • grading, food safety, ingredients, allergens and nutrition passed')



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

console.log('54 Dairy analogue • product limits and regression tests passed')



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

console.log('55 Cream analogue • product limits and regression tests passed')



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
console.log('56 • combined aluminium, ingredient transfer, five-unit evidence and water-only preparation passed')

console.log('56 Powder analogue • product limits and regression tests passed')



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

console.log('57 Cheese analogue • product limits and regression tests passed')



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

console.log('58 Dessert analogue • product limits and regression tests passed')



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
console.log('57–59 field visibility and route switching passed')

console.log('59 Spread analogue • product limits and regression tests passed')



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

console.log('60 Emulsion analogue • product limits and regression tests passed')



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

console.log('61 Fat dessert • product limits and regression tests passed')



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

console.log('62 Anhydrous fat • product limits and regression tests passed')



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
console.log('63 Aniseed • identity, hygiene, safety, residues, radiation and claims passed')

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

console.log('64 BHA • composition, permissions, nutrition and claims passed')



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

console.log('65 Dodecyl gallate • composition, permissions, nutrition and claims passed')



const check66=o=>calc('Other foodgrains',{...sample,p66Water:16,p66FM:1,p66Min:0.25,p66Animal:0.1,p66Other:6,p66Weevil:10,p66Damage:5,p66Uric:100,p66Total:15,p66B1:10,p66Pb:0.2,p66Cu:30,p66As:1.1,p66Sn:250,p66Cd:0.1,p66Hg:1,p66Me:0.25,p66Mel:2.5,p66MRL31:0.01,p66MRL32:0.5,p66MRL33:1.5,p66MRL34:0.1,p66MRL35:0.1,p66MRL36:0.05,p66MRL37:2.0,p66MRL38:1.0,p66MRL39:0.2,p66MRL40:0.03,p66MRL41:4.0,p66MRL42:0.03,p66MRL43:0.02,p66MRL44:0.1,p66MRL45:0.05,p66MRL46:0.05,p66MRL47:7.0,p66MRL48:0.03,p66MRL49:0.05,p66Safety:true,p66Legal:true,p66Label:true,p66Lab:true,p66Residual:true,p66Scope:true,p66Raw:true,...o}), hold66=o=>check66(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold66({}),JSON.stringify(check66({}).issues))
for(let x of [{p66Water:16.0001},{p66FM:1.0001},{p66Min:0.2501},{p66Animal:0.10010000000000001},{p66Other:6.0001},{p66Weevil:10.0001},{p66Damage:5.0001},{p66Uric:100.0001},{p66Total:15.0001},{p66B1:10.0001},{p66Pb:0.2001},{p66Cu:30.0001},{p66As:1.1001},{p66Sn:250.0001},{p66Cd:0.10010000000000001},{p66Hg:1.0001},{p66Me:0.2501},{p66Mel:2.5001},{p66MRL31:0.0101},{p66MRL32:0.5001},{p66MRL33:1.5001},{p66MRL34:0.10010000000000001},{p66MRL35:0.10010000000000001},{p66MRL36:0.050100000000000006},{p66MRL37:2.0001},{p66MRL38:1.0001},{p66MRL39:0.2001},{p66MRL40:0.0301},{p66MRL41:4.0001},{p66MRL42:0.0301},{p66MRL43:0.0201},{p66MRL44:0.10010000000000001},{p66MRL45:0.050100000000000006},{p66MRL46:0.050100000000000006},{p66MRL47:7.0001},{p66MRL48:0.0301},{p66MRL49:0.050100000000000006},{p66Safety:false},{p66Legal:false},{p66Label:false},{p66Lab:false},{claim:true},{p66NF:true,p66Claim:true,sodium:5.01},{p66SF:true,p66Claim:true,sugar:.501},{voluntary:true,serving:0},{voluntary:true,kcal:256},{p66FM:.34},{p66Animal:null},{p66Min:-1},{p66Residual:false},{p66Excluded:true},{p66Scope:false},{p66B1:9,p66Total:8},{p66Hg:.1},{p66Rye:true,p66OTA:5.01},{p66Grinding:true,p66Clean:true},{p66Raw:false,serving:0}])assert(hold66(x),JSON.stringify(x))

assert(!check66({}).energy);assert.equal(check66({p66Raw:false}).energy,255)
assert(!hold66({p66Rye:true,p66OTA:5,p66FM:.35}))
assert(!hold66({p66Grinding:true,p66Clean:true,p66FM:0,p66Min:0,p66Animal:0,p66Other:0}))
assert(!hold66({p66SF:true,p66NF:true,p66Claim:true,sodium:5,sugar:.5,added:0}))

console.log('66 Other foodgrains • limits, evidence and nutrition tests passed')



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

console.log('67 Supari • limits, evidence and nutrition tests passed')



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

console.log('68 Asafoetida • limits, evidence and nutrition tests passed')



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

console.log('69 Aspartame • composition, permissions, nutrition and claims passed')



const check70=o=>calc('Bajra flour',{...sample,p70Safety:true,p70Legal:true,p70Label:true,p70Lab:true,p70Total:15,p70B1:10,p70RawPb:0.2,p70RawCd:0.1,p70Cu:30,p70As:1.1,p70Sn:250,p70Hg:1,p70Me:0.25,p70Mel:2.5,p70R48:0.01,p70R49:0.1,p70R50:0.01,p70R51:0.1,p70R52:0.03,p70R53:0.01,p70R54:0.2,p70R55:0.25,p70R56:0.05,p70R57:0.01,p70R59:0.01,p70R61:0.03,p70R62:0.01,p70R63:0.01,p70R64:1,p70R65:0.01,p70R66:0.01,p70R67:1,p70A14:200,p70A15:75,p70A16:2500,p70A17:300,p70A18:45,p70A19:2500,p70A20:300,p70A22:100,p70A25:3000,p70A28:2500,p70A29:5000,p70A30:500,p70A31:90,p70Metals:true,p70Panel:true,p70Id:true,p70Check:true,p70Form:true,p70Sul:true,animal:false,added:0,ethanol:0,organic:0,erythritol:0,polyols:0,p70Sieve:true,p70Dry:true,p70Factor:true,p70Water:13,p70Ash:.15,p70Crude:2.5,p70Acid:.25,p70Uric:100,protein:6.96,fat:6.09,mufa:1,pufa:2,omega3:.5,omega6:1,carb:65,sugar:1,kcal:350.65,...o}), hold70=o=>check70(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold70({}),JSON.stringify(check70({}).issues))
for(let x of [{p70Safety:false},{p70Legal:false},{p70Label:false},{p70Lab:false},{claim:true},{p70NF:true,p70Claim:true,sodium:5.01},{p70SF:true,p70Claim:true,sugar:.501},{voluntary:true,serving:0},{voluntary:true,kcal:256},{p70Total:15.0001},{p70B1:10.0001},{p70RawPb:0.2001},{p70RawCd:0.10010000000000001},{p70Cu:30.0001},{p70As:1.1001},{p70Sn:250.0001},{p70Hg:1.0001},{p70Me:0.2501},{p70Mel:2.5001},{p70R48:0.0101},{p70R49:0.10010000000000001},{p70R50:0.0101},{p70R51:0.10010000000000001},{p70R52:0.0301},{p70R53:0.0101},{p70R54:0.2001},{p70R55:0.2501},{p70R56:0.050100000000000006},{p70R57:0.0101},{p70R59:0.0101},{p70R61:0.0301},{p70R62:0.0101},{p70R63:0.0101},{p70R64:1.0001},{p70R65:0.0101},{p70R66:0.0101},{p70R67:1.0001},{p70A14:200.0001},{p70A15:75.0001},{p70A16:2500.0001},{p70A17:300.0001},{p70A18:45.0001},{p70A19:2500.0001},{p70A20:300.0001},{p70A22:100.0001},{p70A25:3000.0001},{p70A28:2500.0001},{p70A29:5000.0001},{p70A30:500.0001},{p70A31:90.0001},{p70Block:true},{p70Check:false},{p70Form:false},{p70Sul:false,p70A14:10},{p70Metals:false},{p70Panel:false},{p70Id:false},{p70Bad:true},{p70Hg:.1},{p70Total:9},{p70Rich:true,p70Claim:true},{p70GF:true,p70Print:true,p70Claim:true,p70Gluten:20},{p70GF:true,p70Print:true,p70Claim:true,p70Gluten:15,p70Shared:true},{p70Ash:.151},{p70Uric:100.1},{p70Crude:2.51},{p70Acid:.251},{p70Water:13.01},{protein:6.95,kcal:350.61},{fat:6.1,kcal:350.74},{p70Sieve:false},{p70Sieve:false,p70Inter:true},{p70Wet:true},{p70Factor:false}])assert(hold70(x),JSON.stringify(x))

assert(!hold70({p70Sul:false,p70A14:9.99}));assert(!hold70({p70GF:true,p70Print:true,p70Claim:true,p70Gluten:19.99,p70Shared:true,p70Statement:true}));assert(!hold70({p70Source:true,p70Claim:true}))

assert(!hold70({p70Sieve:false,p70Inter:true,p70Non:true}))
const w70={p70Dry:false,p70Wet:true,p70Ash:.1305,p70Crude:2.175,p70Acid:.2175}
assert(!hold70(w70));assert(hold70({...w70,p70Acid:.2176}))
assert(!hold70({p70Rich:true,p70Claim:true,fibre:6,kcal:354.65}))

console.log('70 Bajra flour • limits, evidence and nutrition tests passed')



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

console.log('71 Bakery margarine • limits, evidence and nutrition tests passed')



const check72=o=>calc('Shortening',{...sample,p72Safety:true,p72Legal:true,p72Label:true,p72Lab:true,p72Sal:10,p72RBO:100,p72Moist:0.25,p72Acid:0.6,p72Vol:12,p72Pb:0.5,p72As:1.1,p72Ni:1.5,p72Me:0.25,p72Cu:30,p72Cd:1.5,p72Sn:250,p72Hg:1,p72OilTotal:15,p72OilB:10,p72Total:20,p72B1:10,p72Mel:2.5,p72A21:200,p72A23:500,p72A24:200,p72A25:200,p72A28:1000,p72A29:200,p72A31:200,p72A32:100,p72A33:100,p72A34:10,p72A35:1000,p72A36:0,p72A37:10000,p72A38:0,p72A39:10000,p72A41:200,p72A42:10000,p72A44:5000,p72A21:0,p72A23:0,p72A24:0,p72A25:0,p72A28:0,p72A29:0,p72A31:0,p72A32:0,p72A33:0,p72A34:0,p72A35:0,p72A36:0,p72A37:0,p72A38:0,p72A39:0,p72A41:0,p72A42:0,p72A44:0,p72As:.1,p72RBO:30,p72Id:true,p72Arg:true,p72Carr:true,p72Scope:true,p72Groups:true,p72Vit:25,p72Red:2,p72Unsap:2,p72Composite:true,p72Gas:true,p72Inert:true,animal:false,fat:99.75,sat:40,mufa:35,pufa:20,omega3:2,omega6:15,trans:2,protein:0,carb:0,sugar:0,added:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,kcal:897.75,sodium:0,...o}), hold72=o=>check72(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold72({}),JSON.stringify(check72({}).issues))
for(let x of [{p72Sal:10.0001},{p72RBO:100.0001},{p72Moist:0.2501},{p72Acid:0.6001},{p72Vol:12.0001},{p72Pb:0.5001},{p72As:1.1001},{p72Ni:1.5001},{p72Me:0.2501},{p72Cu:30.0001},{p72Cd:1.5001},{p72Sn:250.0001},{p72Hg:1.0001},{p72OilTotal:15.0001},{p72OilB:10.0001},{p72Total:20.0001},{p72B1:10.0001},{p72Mel:2.5001},{p72A21:200.0001},{p72A23:500.0001},{p72A24:200.0001},{p72A25:200.0001},{p72A28:1000.0001},{p72A29:200.0001},{p72A31:200.0001},{p72A32:100.0001},{p72A33:100.0001},{p72A34:10.0001},{p72A35:1000.0001},{p72A36:0.0001},{p72A37:10000.0001},{p72A38:0.0001},{p72A39:10000.0001},{p72A41:200.0001},{p72A42:10000.0001},{p72A44:5000.0001},{p72As:.101},{p72Red:1.99},{p72Vit:24.99},{p72Carr:false},{p72Id:false},{p72Bad:true},{p72Arg:false},{p72Inert:false},{p72Gas:false},{p72Vol:0},{p72RBO:30.01},{p72Unsap:2.01},{p72Phys:true,p72Rice:true,p72Ory:.299},{p72Phys:true,p72RBO:23,p72Rice:true,p72Ory:1},{p72RBO:35,p72Rice:true,p72Unsap:2.51},{p72Solvent:true,p72Sol:true,p72Hex:5.01},{p72Down:true,p72DF:10,p72DT:.201},{p72Trade:true},{p72Composite:false},{p72A24:100,p72A21:99.51},{p72A32:50,p72A33:51},{p72A35:1},{p72OilTotal:9},{p72Total:9},{p72Me:.2,p72Hg:.1},{omega6:19},{mufa:null},{trans:2.01},{kcal:898},{p72Claim:true,p72TF:true,trans:1}])assert(hold72(x),JSON.stringify(x))

assert(!hold72({p72Phys:true,p72Rice:true,p72RBO:35,p72Ory:.35,p72Unsap:4,p72Solvent:true,p72Sol:true,p72Hex:5,p72Down:true,p72DF:10,p72DT:.2}))
assert(!hold72({p72Gas:false,p72Vol:0,p72RBO:30.01,p72Rice:true,p72Unsap:2.5,p72Trade:true,p72Docs:true,p72Composite:false,p72Total:15,p72Claim:true,p72TF:true,trans:.99,p72A32:50,p72A33:50,p72A24:100,p72A21:99.5}))
for(let [j,m] of Object.entries({"21": 200, "23": 500, "24": 200, "25": 200, "28": 1000, "29": 200, "31": 200, "32": 100, "33": 100, "34": 10, "35": 1000, "36": 0, "37": 10000, "38": 0, "39": 10000, "41": 200, "42": 10000, "44": 5000}))if(+j!==35)assert(!hold72({['p72A'+j]:[21,24,25,29].includes(+j)?199.5:m}),j)

console.log('72 Shortening • limits, evidence and nutrition tests passed')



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

console.log('73 Baking powder • limits, evidence and nutrition tests passed')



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

console.log('74 Bamboo wine • limits, evidence and nutrition tests passed')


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

console.log('75 Barley Water • limits, evidence and nutrition tests passed')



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

console.log('76 Basmati Rice • limits, evidence and nutrition tests passed')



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

console.log('77 Bean • limits, evidence and nutrition tests passed')

const fields77=[...new Set([...panel.matchAll(/x\.(p7[567]\w+)/g)].map(m=>m[1]))]
assert(fields77.length>=226)
form.elements=fields77.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
for(const id of [75,76,77,74,75]){
 pick.value=id;pick.onchange()
 for(const e of form.elements)assert.equal(e.parentElement.hidden,!e.name.startsWith('p'+id),id+' '+e.name)
}
form.elements=[]
console.log('75–77 field visibility and isolation passed',fields77.length)


const check78=o=>calc('Beer',{...sample,p78PH:4.8,p78Gas:3.6,p78Meth:50,p78Cu:2,p78Fe:5,p78Pb:0.2,p78As:0.25,p78Cd:0.1,p78Hg:1,p78Me:0.25,p78Mel:2.5,p78Agar:100,p78HCN:5,p78Hyp:1,p78Saf:10,p78A27:50000,p78A28:50000,p78A29:600,p78A30:25,p78A31:10,p78A32:10,p78A33:50,unit:"ml",density:1,p78ABV:5,p78Dec:4.7,p78Size:200,p78Warn:1.5,p78TPC:9,p78Bottle:true,p78Sn:250,p78Id:true,p78Process:true,p78Safe:true,p78Micro:true,p78Use:true,p78Label:true,p78Sul:true,...o}), hold78=o=>check78(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold78({}),JSON.stringify(check78({}).issues))
for(let x of [{p78PH:4.8001},{p78Gas:3.6001000000000003},{p78Meth:50.0001},{p78Cu:2.0001},{p78Fe:5.0001},{p78Pb:0.2001},{p78As:0.2501},{p78Cd:0.10010000000000001},{p78Hg:1.0001},{p78Me:0.2501},{p78Mel:2.5001},{p78Agar:100.0001},{p78HCN:5.0001},{p78Hyp:1.0001},{p78Saf:10.0001},{p78A27:50000.0001},{p78A28:50000.0001},{p78A29:600.0001},{p78A30:25.0001},{p78A31:10.0001},{p78A32:10.0001},{p78A33:50.0001},{p78TPC:10},{p78Draught:true,p78TPC:100},{p78Yeast:true},{p78ABV:.5,p78Dec:.5},{p78Strong:true},{p78ABV:5.01},{p78ABV:8.01,p78Strong:true,p78Dec:8},{p78Dec:4.699},{p78Size:201},{p78Size:91,p78Dec:5.5},{p78Nitro:true},{p78Gas:1.79},{p78PH:3.29},{p78Free:true,p78ABV:.001,p78Route:true,ethanol:0},{p78Sul:false},{p78Micro:false},{p78Label:false},{p78Use:false},{p78Safe:false},{p78Bottle:false,p78Can:true,p78Sn:151},{claim:true},{other:true},{showEnergy:true},{p78Counter:true,p78ABV:.5}])assert(hold78(x),JSON.stringify(x))

for(let x of [{p78Strong:true,p78ABV:8,p78Dec:8},{p78PH:3.3,p78Gas:1.8,p78Size:90,p78Dec:5.5},{p78Craft:true,p78Nitro:true,p78TPC:99,p78Yeast:true},{p78Secondary:true,p78Yeast:true},{p78Free:true,p78ABV:0,p78Route:true,ethanol:0,kcal:248},{p78Sul:false,p78A33:9.999}])assert(!hold78(x),JSON.stringify(check78(x).issues))
const en78={showEnergy:true,p78Energy:true,ethanol:3.945,kcal:275.615}
assert(!hold78(en78));assert(hold78({...en78,kcal:275.63}));assert.equal(check78({p78Free:true,ethanol:0,p78ABV:0,p78Route:true}).energy,248)

console.log('78 Beer • limits, evidence and nutrition tests passed')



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

console.log('79 Bees Wax • limits, evidence and nutrition tests passed')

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

console.log('80 Besan • limits, evidence and nutrition tests passed')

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

console.log('81 Biscuit • limits, evidence and nutrition tests passed')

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

console.log('82 BWG Peppers • limits, evidence and nutrition tests passed')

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

console.log('83 Blended Rice • limits, evidence and nutrition tests passed')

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

console.log('84 Bread • limits, evidence and nutrition tests passed')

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

console.log('85 Brandy • limits, evidence and nutrition tests passed')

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

console.log('86 Breakfast Cereal • limits, evidence and nutrition tests passed')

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

console.log('87 Brie • limits, evidence and nutrition tests passed')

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

console.log('88 Chestnut • limits, evidence and nutrition tests passed')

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

console.log('89 Retort Meat • limits, evidence and nutrition tests passed')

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

console.log('90 Canned Fish • limits, evidence and nutrition tests passed')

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

console.log('91 Chestnut Puree • limits, evidence and nutrition tests passed')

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

console.log('92 Cane Gur • limits, evidence and nutrition tests passed')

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

console.log('93 Candied Produce • limits, evidence and nutrition tests passed')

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

console.log('94 Camembert • limits, evidence and nutrition tests passed')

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

console.log('95 Buffalo Milk • limits, evidence and nutrition tests passed')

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

console.log('96 Bura Sugar • limits, evidence and nutrition tests passed')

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

console.log('97 Butter Oil • limits, evidence and nutrition tests passed')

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

console.log('98 Butter • limits, evidence and nutrition tests passed')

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

console.log('99 Plain Buttermilk • limits, evidence and nutrition tests passed')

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

console.log('100 Calcium Saccharin • limits, evidence and nutrition tests passed')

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

console.log('101 Camel Milk • limits, evidence and nutrition tests passed')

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

console.log('102 Comminuted Retort Meat • limits, evidence and nutrition tests passed')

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

console.log('103 Canned Tomatoes • limits, evidence and nutrition tests passed')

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

console.log('104 Carbonated Caffeinated Beverage • limits, evidence and nutrition tests passed')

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

console.log('105 Carbonated Fruit Drinks • limits, evidence and nutrition tests passed')

{
 const id=rows[105-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 105 ·'))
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

console.log('106 Carbonated Water • limits, evidence and nutrition tests passed')

{
 const id=rows[106-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 106 ·'))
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

console.log('107 Carbonated Grape Wine • limits, evidence and nutrition tests passed')

{
 const id=rows[107-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 107 ·'))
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

console.log('108 Carbonated Fruit Wine • limits, evidence and nutrition tests passed')

{
 const id=rows[108-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 108 ·'))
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

console.log('109 Cardamom • limits, evidence and nutrition tests passed')

{
 const id=rows[109-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 109 ·'))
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

console.log('110 Cashew Kernels • limits, evidence and nutrition tests passed')

{
 const id=rows[110-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 110 ·'))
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

console.log('111 Gari • limits, evidence and nutrition tests passed')

{
 const id=rows[111-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 111 ·'))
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

console.log('112 Cassia • limits, evidence and nutrition tests passed')

{
 const id=rows[112-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 112 ·'))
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
 assert.equal(entries[8].limit,'≤ 1.5')
}

console.log('113 Catechu reconciliation • limits, evidence and nutrition tests passed')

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

console.log('114 Celery seed • limits, evidence and nutrition tests passed')

{
 const id=rows[114-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 114 ·'))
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

console.log('115 Cereal sweets • limits, evidence and nutrition tests passed')

{
 const id=rows[115-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 115 ·'))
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

console.log('116 Cereal and pulse snacks • limits, evidence and nutrition tests passed')

{
 const id=rows[116-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 116 ·'))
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

console.log('117 Chakka • limits, evidence and nutrition tests passed')

{
 const id=rows[117-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 117 ·'))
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

console.log('118 Cheddar Cheese • limits, evidence and nutrition tests passed')

{
 const id=rows[118-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 118 ·'))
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

console.log('119 Exempt chewing and bubble gum • limits, evidence and nutrition tests passed')

{
 const id=rows[119-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 119 ·'))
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

console.log('120 Chhana and Paneer • limits, evidence and nutrition tests passed')

{
 const id=rows[120-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 120 ·'))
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

console.log('121 Chhana based Sweets • limits, evidence and nutrition tests passed')

{
 const id=rows[121-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 121 ·'))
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

console.log('122 Chia reconciliation • limits, evidence and nutrition tests passed')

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

console.log('123 Roasted chicory • limits, evidence and nutrition tests passed')

{
 const id=rows[123-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 123 ·'))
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

console.log('124 Chilli Sauce • limits, evidence and nutrition tests passed')

{
 const id=rows[124-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 124 ·'))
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

console.log('125 Chilli spice • limits, evidence and nutrition tests passed')

{
 const id=rows[125-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 125 ·'))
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

console.log('126 Chocolate review • limits, evidence and nutrition tests passed')

{
 const id=rows[126-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 126 ·'))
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

console.log('127 Cider • limits, evidence and nutrition tests passed')

{
 const id=rows[127-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 127 ·'))
 assert(g.tableRows().length===rows[127-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,48)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p127\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [127,127-1,127]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==127,e.name)
 }
 form.elements=[]
 console.log('127 product fields verified',names.length)
}



const check128=o=>calc('Cinnamon bark',{...sample,p128Panel:true,p128Label:true,p128Lab:true,p128Use:true,p128Id:true,p128SO:0,p128Tol:true,p128Af:30,p128B1:15,p128Cu:30,p128As:5,p128Sn:250,p128Cd:1.5,p128Hg:1,p128Me:0.25,p128Mel:2.5,p128Water:12,p128Ash:7,p128HCl:2,p128A0:500,p128A1:2000,p128A2:200,p128A3:200,p128A4:70,p128A5:32,p128A6:200,p128A7:1000,p128A8:200,p128A9:2000,p128A10:150,p128A0:0,p128A1:0,p128A2:0,p128A3:0,p128A4:0,p128A5:0,p128A6:0,p128A7:0,p128A8:0,p128A9:0,p128A10:0,p128Whole:true,p128Ext:1,p128Inorg:.02,p128Dam:1,p128Vol:.7,p128Wt:null,p128Cou:2640,p128Pb:8.8,p128Auth:true,p128Aid:true,p128Basis:true,p128Residue:true,p128Limit:.1,p128Fallback:true,p128Result:.1,added:0,animal:false,chol:0,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:238,p128B0U0:1000000,p128B0U1:1000000,p128B0U2:1000000,p128B0U3:10000000,p128B0U4:10000000,p128B1U0:10000,p128B1U1:10000,p128B1U2:10000,p128B1U3:100000,p128B1U4:100000,p128B2U0:100,p128B2U1:100,p128B2U2:100,p128B2U3:1000,p128B2U4:1000,p128B3U0:100,p128B3U1:100,p128B3U2:100,p128B3U3:1000,p128B3U4:1000,p128B4U0:100,p128B4U1:100,p128B4U2:100,p128B4U3:1000,p128B4U4:1000,p128B5U0:1000,p128B5U1:1000,p128B5U2:1000,p128B5U3:10000,p128B5U4:10000,p128Sal:true,p128Stage:true,...o}), hold128=o=>check128(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold128({}),JSON.stringify(check128({}).issues))
for(let x of [{p128Id:false},{p128Panel:false},{p128Lab:false},{p128Label:false},{p128Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p128SO:10},{p128Tol:false},{p128Other:true},{p128LS:true,p128Proof:true,sodium:121},{p128Free:true,p128Proof:true},{p128FH:true,p128Proof:true},{p128FS:true},{p128Af:30.0001},{p128B1:15.0001},{p128Cu:30.0001},{p128As:5.0001},{p128Sn:250.0001},{p128Cd:1.5001},{p128Hg:1.0001},{p128Me:0.2501},{p128Mel:2.5001},{p128Water:12.0001},{p128Ash:7.0001},{p128HCl:2.0001},{p128A0:500.0001},{p128A1:2000.0001},{p128A2:200.0001},{p128A3:200.0001},{p128A4:70.0001},{p128A5:32.0001},{p128A6:200.0001},{p128A7:1000.0001},{p128A8:200.0001},{p128A9:2000.0001},{p128A10:150.0001},{p128B0U0:1000001},{p128B0U4:10000001},{p128B0U2:null},{p128B1U0:10001},{p128B1U4:100001},{p128B1U2:null},{p128B2U0:101},{p128B2U4:1001},{p128B2U2:null},{p128B3U0:101},{p128B3U4:1001},{p128B3U2:null},{p128B4U0:101},{p128B4U4:1001},{p128B4U2:null},{p128B5U0:1001},{p128B5U4:10001},{p128B5U2:null},{p128Sal:false},{p128Stage:false},{p128Whole:false},{p128Powder:true},{p128Ext:1.01},{p128Inorg:.02001},{p128Ext:.5},{p128Dam:1.01},{p128Vol:.699},{p128Vol:null,p128Wt:.8},{p128Cou:2640.01},{p128Pb:8.801},{p128Bad:true},{p128Auth:false},{p128Basis:false},{p128Aid:false},{p128Residue:false},{p128Result:.101},{p128Limit:.2},{p128Org:true},{p128Add:true},{p128Af:14},{p128Hg:.2},{p128Ash:1},{p128Omit:true},{added:1},{animal:true},{oil:true}])assert(hold128(x),JSON.stringify(x))

const powder128={p128Whole:false,p128Powder:true,p128Packed:true,p128Wt:.5,p128Vol:null,p128Ext:null,p128Inorg:null,p128Dam:null}
const org128={p128Org:true,p128OrgOK:true,p128LOQ:.002,p128Result:.005}
const omit128={p128Omit:true,p128ExProof:true,p128Panel:false,kcal:null}
for(const q of [{p128SO:10,p128Sul:true},{p128LS:true,p128Proof:true,sodium:120},{p128FS:true,p128Proof:true},powder128,omit128,org128,{...org128,p128LOQ:.02,p128Result:.02},{p128Water:0,p128Cou:3000,p128Pb:10},{p128Ext:0,p128Inorg:0},{p128Fallback:false,p128Limit:.3,p128Result:.3}])assert(!hold128(q),JSON.stringify(check128(q).issues))
for(const q of [{...powder128,p128Packed:false},{...powder128,p128Wt:.499},{...powder128,p128Wt:null,p128Vol:.8},{...omit128,voluntary:true},{...omit128,p128FS:true,p128Proof:true},{...org128,p128Result:.0051},{...org128,p128LOQ:null},{p128Ext:0,p128Inorg:.001}])assert(hold128(q))
for(let i=0;i<11;i++){
 const max=[500,2000,200,200,70,32,200,1000,200,2000,150][i]
 const evaluate=v=>check128({['p128A'+i]:v,p128SO:150,p128Sul:true}).issues
 assert(!evaluate(max).some(t=>t.includes('exceeds')))
 assert(evaluate(max).some(t=>t.includes('individual additive')))
 assert(evaluate(max+.01).some(t=>t.includes('exceeds')))
}
assert(check128({p128A2:100,p128A8:101}).issues.some(t=>t.includes('note 130')))
assert(!check128({p128A2:100,p128A8:100}).issues.some(t=>t.includes('note 130')))

console.log('128 Cinnamon bark • limits, evidence and nutrition tests passed')

{
 const id=rows[128-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 128 ·'))
 assert(g.tableRows().length===rows[128-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,50)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p128\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [128,128-1,128]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==128,e.name)
 }
 form.elements=[]
 console.log('128 product fields verified',names.length)
}



const check129=o=>calc('Cloves',{...sample,p129Panel:true,p129Label:true,p129Lab:true,p129Use:true,p129Id:true,p129SO:0,p129Tol:true,p129Af:30,p129B1:15,p129Cu:30,p129As:5,p129Sn:250,p129Cd:1.5,p129Hg:1,p129Me:0.25,p129Mel:2.5,p129A0:500,p129A1:2000,p129A2:200,p129A3:200,p129A4:70,p129A5:32,p129A6:200,p129A7:1000,p129A8:200,p129A9:2000,p129A10:150,p129A0:0,p129A1:0,p129A2:0,p129A3:0,p129A4:0,p129A5:0,p129A6:0,p129A7:0,p129A8:0,p129A9:0,p129A10:0,p129Whole:true,p129Ext:1,p129Inorg:.02,p129Water:12,p129Head:2,p129Dam:2,p129Tend:2,p129Khok:2,p129Vol:17,p129Pb:8.8,p129Auth:true,p129Aid:true,p129Basis:true,p129Residue:true,p129Limit:.1,p129Fallback:true,p129Result:.1,added:0,animal:false,chol:0,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:238,p129B0U0:1000000,p129B0U1:1000000,p129B0U2:1000000,p129B0U3:10000000,p129B0U4:10000000,p129B1U0:10000,p129B1U1:10000,p129B1U2:10000,p129B1U3:100000,p129B1U4:100000,p129B2U0:100,p129B2U1:100,p129B2U2:100,p129B2U3:1000,p129B2U4:1000,p129B3U0:100,p129B3U1:100,p129B3U2:100,p129B3U3:1000,p129B3U4:1000,p129B4U0:100,p129B4U1:100,p129B4U2:100,p129B4U3:1000,p129B4U4:1000,p129B5U0:1000,p129B5U1:1000,p129B5U2:1000,p129B5U3:10000,p129B5U4:10000,p129Sal:true,p129Stage:true,...o}), hold129=o=>check129(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold129({}),JSON.stringify(check129({}).issues))
for(let x of [{p129Id:false},{p129Panel:false},{p129Lab:false},{p129Label:false},{p129Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p129SO:10},{p129Tol:false},{p129Other:true},{p129LS:true,p129Proof:true,sodium:121},{p129Free:true,p129Proof:true},{p129FH:true,p129Proof:true},{p129FS:true},{p129Af:30.0001},{p129B1:15.0001},{p129Cu:30.0001},{p129As:5.0001},{p129Sn:250.0001},{p129Cd:1.5001},{p129Hg:1.0001},{p129Me:0.2501},{p129Mel:2.5001},{p129A0:500.0001},{p129A1:2000.0001},{p129A2:200.0001},{p129A3:200.0001},{p129A4:70.0001},{p129A5:32.0001},{p129A6:200.0001},{p129A7:1000.0001},{p129A8:200.0001},{p129A9:2000.0001},{p129A10:150.0001},{p129B0U0:1000001},{p129B0U4:10000001},{p129B0U2:null},{p129B1U0:10001},{p129B1U4:100001},{p129B1U2:null},{p129B2U0:101},{p129B2U4:1001},{p129B2U2:null},{p129B3U0:101},{p129B3U4:1001},{p129B3U2:null},{p129B4U0:101},{p129B4U4:1001},{p129B4U2:null},{p129B5U0:1001},{p129B5U4:10001},{p129B5U2:null},{p129Sal:false},{p129Stage:false},{p129Whole:false},{p129Powder:true},{p129Ext:1.01},{p129Inorg:.02001},{p129Ext:.5},{p129Dam:2.01},{p129Head:2.01},{p129Tend:2.01},{p129Khok:2.01},{p129Vol:16.99},{p129Vol:null},{p129Water:12.01},{p129Pb:8.801},{p129Bad:true},{p129Auth:false},{p129Basis:false},{p129Aid:false},{p129Residue:false},{p129Result:.101},{p129Limit:.2},{p129Org:true},{p129Add:true},{p129Af:14},{p129Hg:.2},{p129Omit:true},{added:1},{animal:true},{oil:true}])assert(hold129(x),JSON.stringify(x))

const powder129={p129Whole:false,p129Powder:true,p129Packed:true,p129Water:10,p129Ash:7,p129HCl:.5,p129Crude:13,p129Vol:16,p129Ext:null,p129Inorg:null,p129Dam:null,p129Head:null,p129Tend:null,p129Khok:null,p129Pb:9}
const org129={p129Org:true,p129OrgOK:true,p129LOQ:.002,p129Result:.005}
const omit129={p129Omit:true,p129ExProof:true,p129Panel:false,kcal:null}
for(const q of [{p129SO:10,p129Sul:true},{p129LS:true,p129Proof:true,sodium:120},{p129FS:true,p129Proof:true},powder129,omit129,org129,{...org129,p129LOQ:.02,p129Result:.02},{p129Water:0,p129Pb:10},{p129Ext:0,p129Inorg:0},{p129Fallback:false,p129Limit:.3,p129Result:.3}])assert(!hold129(q),JSON.stringify(check129(q).issues))
for(const q of [{p129Packed:false},{p129Vol:15.99},{p129Water:10.01},{p129Ash:7.01},{p129Ash:.49},{p129Crude:13.01},{p129HCl:.501},{p129Crude:null},{p129Pb:9.001},{p129A0:1}])assert(hold129({...powder129,...q}))
for(const q of [{p129Head:null},{p129Dam:null},{p129Inorg:null},{p129Tend:null},{p129Khok:null},{p129Water:null},{...omit129,voluntary:true},{...omit129,p129FS:true,p129Proof:true},{...org129,p129Result:.0051},{...org129,p129LOQ:null},{p129Ext:0,p129Inorg:.001}])assert(hold129(q))
for(let i=0;i<11;i++){
 const max=[500,2000,200,200,70,32,200,1000,200,2000,150][i]
 const evaluate=v=>check129({['p129A'+i]:v,p129SO:150,p129Sul:true}).issues
 assert(!evaluate(max).some(t=>t.includes('exceeds')))
 assert(evaluate(max).some(t=>t.includes('individual additive')))
 assert(evaluate(max+.01).some(t=>t.includes('exceeds')))
}
assert(check129({p129A2:100,p129A8:101}).issues.some(t=>t.includes('note 130')))
assert(!check129({p129A2:100,p129A8:100}).issues.some(t=>t.includes('note 130')))

console.log('129 Cloves • limits, evidence and nutrition tests passed')

{
 const id=rows[129-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 129 ·'))
 assert(g.tableRows().length===rows[129-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,53)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p129\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [129,129-1,129]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==129,e.name)
 }
 form.elements=[]
 console.log('129 product fields verified',names.length)
}



const check130=o=>calc('Cocoa Powder',{...sample,p130Panel:true,p130Label:true,p130Lab:true,p130Use:true,p130Id:true,p130SO:0,p130Tol:true,p130As:1.1,p130Sn:250,p130Cd:1.5,p130Hg:1,p130Me:0.25,p130Mel:2.5,p130Water:7,p130Med:2000,p130Sil:10,p130High:2000,p130PG:200,p130Ace:350,p130Asp:3000,p130Sor:1500,p130Phos:1100,p130Gly:5000,p130Sac:100,p130Suc:10000,p130Sucr:580,p130Tar:5000,p130Est:5000,p130PGPR:5000,p130Sbe:2000,p130Med:0,p130Sil:0,p130High:0,p130PG:0,p130Ace:0,p130Amm:0,p130Asp:0,p130Sor:0,p130Phos:0,p130Gly:0,p130Sac:0,p130Suc:0,p130Sucr:0,p130Tar:0,p130Est:0,p130PGPR:0,p130Sbe:0,p130Water:5,p130Reg:true,p130Basis:true,p130Alk:true,p130Aid:true,p130Safety:true,p130Butter:19,p130Ash:.76,p130K:9.12,p130Crude:5.32,p130Pb:3.8,p130Cu:56.7,p130Na:10,p130NaAdd:70,p130Asc:0,p130Ben:0,animal:false,chol:0,added:0,sugar:1,fat:19,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:319,...o}), hold130=o=>check130(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold130({}),JSON.stringify(check130({}).issues))
for(let x of [{p130Id:false},{p130Panel:false},{p130Lab:false},{p130Label:false},{p130Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p130SO:10},{p130Tol:false},{p130Other:true},{p130LS:true,p130Proof:true,sodium:121},{p130Free:true,p130Proof:true},{p130FH:true,p130Proof:true},{p130FS:true},{p130As:1.1001},{p130Sn:250.0001},{p130Cd:1.5001},{p130Hg:1.0001},{p130Me:0.2501},{p130Mel:2.5001},{p130Water:7.0001},{p130Med:2000.0001},{p130Sil:10.0001},{p130High:2000.0001},{p130PG:200.0001},{p130Ace:350.0001},{p130Asp:3000.0001},{p130Sor:1500.0001},{p130Phos:1100.0001},{p130Gly:5000.0001},{p130Sac:100.0001},{p130Suc:10000.0001},{p130Sucr:580.0001},{p130Tar:5000.0001},{p130Est:5000.0001},{p130PGPR:5000.0001},{p130Sbe:2000.0001},{p130Butter:18.99},{p130Butter:19.01},{p130MedFat:true},{p130Reg:false},{p130Pb:3.801},{p130Cu:56.701},{p130Ash:.761},{p130K:9.121},{p130Crude:5.321},{p130Cu:null},{p130Water:null},{p130Basis:false},{p130Safety:false},{p130Alk:false},{p130Aid:false},{p130Add:true},{p130Ben:.001},{p130Asc:.001},{p130Amm:.001},{p130NaAdd:71},{p130Omit:true},{added:1},{animal:true}])assert(hold130(x),JSON.stringify(x))

const medium130={p130Reg:false,p130MedFat:true}
const ten130={...medium130,p130Butter:9.5,fat:9.5,kcal:233.5}
const low130={...ten130,p130MedFat:false,p130LowFat:true}
for(const q of [medium130,ten130,low130,{p130LS:true,p130Proof:true,sodium:120,p130NaAdd:110},{p130No:true,p130Proof:true},{p130FS:true,p130Proof:true},{p130Water:7,p130Butter:18.6,fat:18.6,kcal:315.4,p130Pb:3.72,p130Cu:56.98,p130Ash:.744,p130K:8.928,p130Crude:5.208}])assert(!hold130(q),JSON.stringify(check130(q).issues))
for(const q of [{...ten130,p130Butter:9.49},{...low130,p130Butter:9.51,fat:9.51,kcal:233.59},{...medium130,p130Butter:19.01,fat:19.01,kcal:319.09},{fat:95},{p130LS:true,p130Proof:true,sodium:121,p130NaAdd:111}])assert(hold130(q))
for(const [k,m] of Object.entries({"p130Med": 2000, "p130Sil": 10, "p130High": 2000, "p130PG": 200, "p130Ace": 350, "p130Asp": 3000, "p130Sor": 1500, "p130Phos": 1100, "p130Gly": 5000, "p130Sac": 100, "p130Suc": 10000, "p130Sucr": 580, "p130Tar": 5000, "p130Est": 5000, "p130PGPR": 5000, "p130Sbe": 2000})){
 const at=v=>check130({[k]:v}).issues
 assert(!at(m).some(t=>t.includes('exceeds')))
 assert(at(m).some(t=>t.includes('Refer all additions')))
 assert(at(m+.01).some(t=>t.includes('exceeds')))
}
{
const script=code.find(z=>z.includes("const p=document.getElementById('pmsv-r320-p130')"))
const fields={},p={querySelector:k=>fields[k]??={value:''},querySelectorAll:()=>[],addEventListener(){}}
const run=()=>new Function('document',script)({getElementById:()=>p})
run()
for(const [k,v] of Object.entries({mo:5,fat:19,pb:3.8,cu:56.7,grade:'Regular'}))fields['#p130'+k].value=String(v)
run()
for(const k of ['pb','cu'])assert(fields['#p130'+k+'out'].textContent.includes('PASS SCREEN'))
fields['#p130pb'].value='3.801'
run()
assert(fields['#p130pbout'].textContent.includes('FAIL'))
assert(html.includes('data-hi="5"><td>All</td><td>Lead</td><td>0 – 5</td><td>mg/kg dry fat-free'))
}

console.log('130 Cocoa Powder • limits, evidence and nutrition tests passed')

{
 const id=rows[130-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 130 ·'))
 assert(g.tableRows().length===rows[130-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,58)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p130\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [130,130-1,130]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==130,e.name)
 }
 form.elements=[]
 console.log('130 product fields verified',names.length)
}



const check131=o=>calc('Coconut cream',{...sample,p131Panel:true,p131Label:true,p131Lab:true,p131Use:true,p131Id:true,p131SO:0,p131Tol:true,p131Cu:30,p131As:1.1,p131Sn:250,p131Cd:1.5,p131Hg:1,p131Me:0.25,p131Mel:2.5,p131Pb:2.5,p131Ace:0,p131Red:0,p131Salt:0,p131Asp:0,p131Ben:0,p131Blue:0,p131Car:0,p131Chl:0,p131BC:0,p131III:0,p131IV:0,p131Dat:0,p131Green:0,p131Grape:0,p131Para:0,p131Ind:0,p131Neo:0,p131Phos:0,p131Sor:0,p131Ponce:0,p131PG:0,p131Rib:0,p131Sac:0,p131Ste:0,p131Suc:0,p131Sun:0,p131Est:0,p131AP1:1000,p131AP2:100,p131AP3:100,p131AP4:100,p131AP5:100,p131YM1:100,p131YM2:50,p131YM3:50,p131YM4:50,p131YM5:50,protein:1,carb:3,fat:20,added:0,sugar:2,sat:18,trans:0,mufa:1,pufa:.5,omega3:0,omega6:0,animal:false,chol:0,fibre:.5,polyols:0,erythritol:0,organic:0,ethanol:0,kcal:197,sodium:80,p131Cream:true,p131Mo:74.6,p131TS:25.4,p131SNF:5.4,p131PH:5.9,p131Seal:true,p131Fill:90,p131Cap:100,p131Heat:true,p131Hyg:true,p131Safe:true,p131Storage:true,p131Residual:true,p131Basis:true,p131Uses:true,...o}), hold131=o=>check131(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold131({}),JSON.stringify(check131({}).issues))
for(let x of [{p131Id:false},{p131Panel:false},{p131Lab:false},{p131Label:false},{p131Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p131SO:10},{p131Tol:false},{p131Other:true},{p131LS:true,p131Proof:true,sodium:121},{p131Free:true,p131Proof:true},{p131FH:true,p131Proof:true},{p131FS:true},{p131Cu:30.0001},{p131As:1.1001},{p131Sn:250.0001},{p131Cd:1.5001},{p131Hg:1.0001},{p131Me:0.2501},{p131Mel:2.5001},{p131Pb:2.5001},{p131Ace:350.0001},{p131Red:100.0001},{p131Salt:350.0001},{p131Asp:1000.0001},{p131Ben:1000.0001},{p131Blue:100.0001},{p131Car:100.0001},{p131Chl:100.0001},{p131BC:100.0001},{p131III:7500.0001},{p131IV:7500.0001},{p131Dat:2500.0001},{p131Green:100.0001},{p131Grape:500.0001},{p131Para:800.0001},{p131Ind:100.0001},{p131Neo:100.0001},{p131Phos:350.0001},{p131Sor:1000.0001},{p131Ponce:50.0001},{p131PG:40000.0001},{p131Rib:300.0001},{p131Sac:200.0001},{p131Ste:330.0001},{p131Suc:400.0001},{p131Sun:100.0001},{p131Est:1500.0001},{p131AP1:1001},{p131AP5:101},{p131AP5:null},{p131YM1:101},{p131YM5:51},{p131YM5:null},{p131Cream:false},{p131Conc:true},{p131Mo:74.61},{p131TS:25.39},{p131SNF:5.39},{p131SNF:5.41},{p131TS:37.35,p131Mo:62.65,p131SNF:17.35},{p131PH:5.89},{p131Seal:false},{p131Cap:0},{p131Fill:89.99},{p131Fill:101},{p131Case:true},{p131Case:true,p131Milk:true,p131Vegan:true,p131Proof:true,p131VDoc:true},{p131Case:true,p131Milk:true,p131DairyFree:true,p131Proof:true},{p131Vegan:true,p131Proof:true},{p131Wheat:true},{p131Wheat:true,p131Exception:true,p131Assessed:true,p131Gluten:20.01},{p131Heat:false},{p131Storage:false},{p131Safe:false},{p131Hyg:false},{p131Ret:true},{p131Water:true,p131Fen:.021},{p131Residual:false},{p131Basis:false},{p131Hg:.249},{p131Combo:true,p131Af:20.01,p131B1:10},{p131Nut:true,p131NAf:15,p131NB1:10.01},{p131Bleach:true,p131SO:30.01,p131Sul:true},{p131Sul:true,p131SO:100.01},{p131Uses:false},{p131BC:1},{p131Poly:true},{p131SorbEst:true},{p131Ace:1},{p131Salt:44,p131Ace:44,p131Asp:67.99,p131Warn:true},{p131Salt:44,p131Ace:43,p131Asp:68,p131Warn:true},{p131Ben:501,p131Sor:500},{p131Oil:true},{polyols:1,kcal:199},{p131SNF:5.41,p131TS:25.4,fat:19.99,kcal:196.91},{protein:2,kcal:201}])assert(hold131(x),JSON.stringify(x))

const conc131={p131Conc:true,p131Cream:false,p131Evap:true,p131TS:37.4,p131Mo:62.6,p131SNF:8.4,fat:29,sat:26,kcal:278}
const ret131={p131Heat:false,p131Ret:true,p131AP1:50,p131AP2:50,p131AP3:50,p131AP4:50,p131AP5:50,p131YM1:null,p131RetDoc:true,p131SRC:true}
for(const q of [conc131,ret131,{p131TS:37.3,p131Mo:62.7,p131SNF:17.3},{p131Fill:100},{claim:true,p131Vegan:true,p131VDoc:true,p131Proof:true},{p131Case:true,p131Milk:true},{p131Wheat:true,p131Assessed:true,p131Exception:true,p131Gluten:20},{p131Water:true,p131Fen:.02},{p131Combo:true,p131Af:20,p131B1:10,p131Nut:true,p131NAf:15,p131NB1:10},{p131SO:9.99},{p131SO:10,p131Sul:true},{p131Bleach:true,p131SO:30,p131Sul:true},{p131SO:100,p131Sul:true},{p131LS:true,p131Proof:true,sodium:120},{p131Ben:500,p131Sor:500},{p131No:true,p131Proof:true},{p131Salt:44,p131Ace:44,p131Asp:68,p131Warn:true}])assert(!hold131(q),JSON.stringify([q,check131(q).issues]))
for(const q of [{...conc131,p131Evap:false},{...conc131,p131TS:37.35,p131Mo:62.65,p131SNF:8.35},{...conc131,fat:28.99,p131SNF:8.41,kcal:277.91},{...ret131,p131AP1:51},{...ret131,p131RetDoc:false},{...ret131,p131SRC:false}])assert(hold131(q))
for(const [k,m] of Object.entries({"p131Cu": 30, "p131As": 1.1, "p131Sn": 250, "p131Cd": 1.5, "p131Hg": 1, "p131Me": 0.25, "p131Mel": 2.5, "p131Pb": 2.5, "p131Ace": 350, "p131Red": 100, "p131Salt": 350, "p131Asp": 1000, "p131Ben": 1000, "p131Blue": 100, "p131Car": 100, "p131Chl": 100, "p131BC": 100, "p131III": 7500, "p131IV": 7500, "p131Dat": 2500, "p131Green": 100, "p131Grape": 500, "p131Para": 800, "p131Ind": 100, "p131Neo": 100, "p131Phos": 350, "p131Sor": 1000, "p131Ponce": 50, "p131PG": 40000, "p131Rib": 300, "p131Sac": 200, "p131Ste": 330, "p131Suc": 400, "p131Sun": 100, "p131Est": 1500})){
 const q={p131Warn:true,p131Beta:true,...(k==='p131Salt'?{p131Ace:350,p131Asp:550}:{}),[k]:m}
 assert(!hold131(q),JSON.stringify([q,check131(q).issues]))
 assert(check131({...q,[k]:m+.01}).issues.some(t=>t.includes('exceeds')))
}
{
const script=code.find(z=>z.includes("const p=document.getElementById('pmsv-r321-p131')"))
const fields={},p={querySelector:k=>fields[k]??={value:''},querySelectorAll:()=>[],addEventListener(){}}
const run=()=>new Function('document',script)({getElementById:()=>p})
run()
for(const [grade,mo,fat] of [['Cream',74.6,20],['Concentrate',62.6,29]]) {
 for(const [k,v] of Object.entries({mo,fat,grade,vol:90,cap:100}))fields['#p131'+k].value=String(v)
 run()
 for(const k of ['ts','snf','fill'])assert(fields['#p131'+k].textContent.includes('PASS SCREEN'))
 fields['#p131mo'].value=String(mo+.001)
 run()
 assert(fields['#p131snf'].textContent.includes('FAIL'))
}
}

console.log('131 Coconut cream • limits, evidence and nutrition tests passed')

{
 const id=rows[131-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 131 ·'))
 assert(g.tableRows().length===rows[131-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,35)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p131\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [131,131-1,131]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==131,e.name)
 }
 form.elements=[]
 console.log('131 product fields verified',names.length)
}



const check132=o=>calc('Coconut milk',{...sample,p132Panel:true,p132Label:true,p132Lab:true,p132Use:true,p132Id:true,p132SO:0,p132Tol:true,p132Cu:30,p132As:1.1,p132Sn:250,p132Cd:1.5,p132Hg:1,p132Me:0.25,p132Mel:2.5,p132Pb:2.5,p132Ace:0,p132Red:0,p132Salt:0,p132Asp:0,p132Ben:0,p132Blue:0,p132Car:0,p132Chl:0,p132Poly:0,p132III:0,p132IV:0,p132Dat:0,p132Green:0,p132Grape:0,p132Para:0,p132Ind:0,p132Neo:0,p132Phos:0,p132Sor:0,p132Ponce:0,p132PG:0,p132Rib:0,p132Sac:0,p132Ste:0,p132Suc:0,p132Sun:0,p132Est:0,p132AP1:1000,p132AP2:100,p132AP3:100,p132AP4:100,p132AP5:100,p132YM1:100,p132YM2:50,p132YM3:50,p132YM4:50,p132YM5:50,unit:"ml",density:1,protein:.5,carb:1.5,fat:10,added:0,sugar:1,sat:9,trans:0,mufa:.5,pufa:.2,omega3:0,omega6:0,animal:false,chol:0,fibre:.2,polyols:0,erythritol:0,organic:0,ethanol:0,kcal:98.4,sodium:80,p132Regular:true,p132Mo:87.3,p132TS:12.7,p132SNF:2.7,p132PH:5.9,p132Seal:true,p132Fill:90,p132Cap:100,p132Heat:true,p132Hyg:true,p132Safe:true,p132Storage:true,p132Residual:true,p132Basis:true,p132Uses:true,...o}), hold132=o=>check132(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold132({}),JSON.stringify(check132({}).issues))
for(let x of [{p132Id:false},{p132Panel:false},{p132Lab:false},{p132Label:false},{p132Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p132SO:10},{p132Tol:false},{p132Other:true},{p132LS:true,p132Proof:true,sodium:121},{p132Free:true,p132Proof:true},{p132FH:true,p132Proof:true},{p132FS:true},{p132Cu:30.0001},{p132As:1.1001},{p132Sn:250.0001},{p132Cd:1.5001},{p132Hg:1.0001},{p132Me:0.2501},{p132Mel:2.5001},{p132Pb:2.5001},{p132Ace:350.0001},{p132Red:100.0001},{p132Salt:350.0001},{p132Asp:1000.0001},{p132Ben:1000.0001},{p132Blue:100.0001},{p132Car:100.0001},{p132Chl:100.0001},{p132Poly:1000.0001},{p132III:7500.0001},{p132IV:7500.0001},{p132Dat:2500.0001},{p132Green:100.0001},{p132Grape:500.0001},{p132Para:800.0001},{p132Ind:100.0001},{p132Neo:100.0001},{p132Phos:350.0001},{p132Sor:1000.0001},{p132Ponce:50.0001},{p132PG:40000.0001},{p132Rib:300.0001},{p132Sac:200.0001},{p132Ste:330.0001},{p132Suc:400.0001},{p132Sun:100.0001},{p132Est:1500.0001},{p132AP1:1001},{p132AP5:101},{p132AP5:null},{p132YM1:101},{p132YM5:51},{p132YM5:null},{p132Regular:false},{p132Light:true},{p132Mo:87.31},{p132TS:12.69},{p132SNF:2.69},{p132SNF:2.71},{p132TS:25.31,p132Mo:74.69,p132SNF:15.31},{p132PH:5.89},{p132Seal:false},{p132Cap:0},{p132Fill:89.99},{p132Fill:101},{p132Case:true},{p132Case:true,p132Milk:true,p132Vegan:true,p132Proof:true,p132VDoc:true},{p132Case:true,p132Milk:true,p132DairyFree:true,p132Proof:true},{p132Vegan:true,p132Proof:true},{p132Wheat:true},{p132Wheat:true,p132Exception:true,p132Assessed:true,p132Gluten:20.01},{p132Heat:false},{p132Storage:false},{p132Safe:false},{p132Hyg:false},{p132Ret:true},{p132Water:true,p132Fen:.021},{p132Residual:false},{p132Basis:false},{p132Hg:.249},{p132Combo:true,p132Af:20.01,p132B1:10},{p132Nut:true,p132NAf:15,p132NB1:10.01},{p132Bleach:true,p132SO:30.01,p132Sul:true},{p132Sul:true,p132SO:100.01},{p132Uses:false},{p132BC:1},{density:null},{p132SorbEst:true},{p132Ace:1},{p132Salt:44,p132Ace:44,p132Asp:67.99,p132Warn:true},{p132Salt:44,p132Ace:43,p132Asp:68,p132Warn:true},{p132Ben:501,p132Sor:500},{p132Oil:true},{polyols:1,kcal:100.4},{p132SNF:2.71,p132TS:25.4,fat:9.99,kcal:98.31},{protein:2,kcal:104.4},{density:1.01},{unit:"g"},{p132Low:true,p132Proof:true,sugar:2.51,carb:2.51,kcal:102.44,p132TS:14,p132Mo:86,p132SNF:4}])assert(hold132(x),JSON.stringify(x))

const conc132={p132Light:true,p132Regular:false,p132Route:true,p132TS:6.6,p132Mo:93.4,p132SNF:1.6,fat:5,sat:4,carb:1,protein:.25,kcal:50.4}
const ret132={p132Heat:false,p132Ret:true,p132AP1:50,p132AP2:50,p132AP3:50,p132AP4:50,p132AP5:50,p132YM1:null,p132RetDoc:true,p132SRC:true}
for(const q of [conc132,ret132,{p132TS:25.3,p132Mo:74.7,p132SNF:15.3},{...conc132,p132TS:12.6,p132Mo:87.4,p132SNF:7.6},{density:1.02,fat:10.2,kcal:100.2},{p132Low:true,p132Proof:true,sugar:2.5,carb:2.5,kcal:102.4,p132TS:14,p132Mo:86,p132SNF:4},{p132Fill:100},{claim:true,p132Vegan:true,p132VDoc:true,p132Proof:true},{p132Case:true,p132Milk:true},{p132Wheat:true,p132Assessed:true,p132Exception:true,p132Gluten:20},{p132Water:true,p132Fen:.02},{p132Combo:true,p132Af:20,p132B1:10,p132Nut:true,p132NAf:15,p132NB1:10},{p132SO:9.99},{p132SO:10,p132Sul:true},{p132Bleach:true,p132SO:30,p132Sul:true},{p132SO:100,p132Sul:true},{p132LS:true,p132Proof:true,sodium:120},{p132Ben:500,p132Sor:500},{p132No:true,p132Proof:true},{p132Salt:44,p132Ace:44,p132Asp:68,p132Warn:true}])assert(!hold132(q),JSON.stringify([q,check132(q).issues]))
for(const q of [{...conc132,p132Route:false},{...conc132,p132TS:12.65,p132Mo:87.35,p132SNF:7.65},{...conc132,fat:4.99,p132SNF:1.61,kcal:50.31},{...ret132,p132AP1:51},{...ret132,p132RetDoc:false},{...ret132,p132SRC:false}])assert(hold132(q))
for(const [k,m] of Object.entries({"p132Cu": 30, "p132As": 1.1, "p132Sn": 250, "p132Cd": 1.5, "p132Hg": 1, "p132Me": 0.25, "p132Mel": 2.5, "p132Pb": 2.5, "p132Ace": 350, "p132Red": 100, "p132Salt": 350, "p132Asp": 1000, "p132Ben": 1000, "p132Blue": 100, "p132Car": 100, "p132Chl": 100, "p132Poly": 1000, "p132III": 7500, "p132IV": 7500, "p132Dat": 2500, "p132Green": 100, "p132Grape": 500, "p132Para": 800, "p132Ind": 100, "p132Neo": 100, "p132Phos": 350, "p132Sor": 1000, "p132Ponce": 50, "p132PG": 40000, "p132Rib": 300, "p132Sac": 200, "p132Ste": 330, "p132Suc": 400, "p132Sun": 100, "p132Est": 1500})){
 const q={p132Warn:true,...(k==='p132Salt'?{p132Ace:350,p132Asp:550}:{}),[k]:m}
 assert(!hold132(q),JSON.stringify([q,check132(q).issues]))
 assert(check132({...q,[k]:m+.01}).issues.some(t=>t.includes('exceeds')))
}
{
const script=code.find(z=>z.includes("const p=document.getElementById('pmsv-r322-p132')"))
const fields={},p={querySelector:k=>fields[k]??={value:''},querySelectorAll:()=>[],addEventListener(){}}
const run=()=>new Function('document',script)({getElementById:()=>p})
run()
for(const [grade,mo,fat] of [['Coconut milk',87.3,10],['Light milk',93.4,5]]) {
 for(const [k,v] of Object.entries({mo,fat,grade,vol:90,cap:100}))fields['#p132'+k].value=String(v)
 run()
 for(const k of ['ts','snf','fill'])assert(fields['#p132'+k].textContent.includes('PASS SCREEN'))
 fields['#p132mo'].value=String(mo+.001)
 run()
 assert(fields['#p132snf'].textContent.includes('FAIL'))
}
}

console.log('132 Coconut milk • limits, evidence and nutrition tests passed')

{
 const id=rows[132-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 132 ·'))
 assert(g.tableRows().length===rows[132-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,35)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p132\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [132,132-1,132]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==132,e.name)
 }
 form.elements=[]
 console.log('132 product fields verified',names.length)
}



const check133=o=>calc('Coconut neera',{...sample,p133Panel:true,p133Label:true,p133Lab:true,p133Use:true,p133Id:true,p133SO:0,p133Tol:true,p133As:1.1,p133Cd:1.5,p133Hg:1,p133Me:0.25,p133Mel:2.5,p133Pb:2.5,p133A493:1,p133A494:1,unit:"ml",density:1.05,protein:0,carb:12,fat:0,sat:0,trans:0,mufa:0,pufa:0,omega3:0,omega6:0,animal:false,chol:0,sugar:12,added:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:.395,kcal:50.765,p133Paste:true,p133Process:true,p133Cold:true,p133Conversion:true,p133ABV:.5,p133Brix:12,p133PH:5,p133Total:12,p133Red:1,p133Soft:true,p133Cu:7,p133Can:true,p133Sn:150,p133Pack:true,p133Aid:true,p133E:true,p133St:true,p133Sa:true,p133Li:true,p133AP1:10000,p133AP2:101,p133AP3:100,p133AP4:0,p133AP5:100,...o}), hold133=o=>check133(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold133({}),JSON.stringify(check133({}).issues))
for(let x of [{p133Id:false},{p133Panel:false},{p133Lab:false},{p133Label:false},{p133Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p133SO:10},{p133Tol:false},{p133Other:true},{p133LS:true,p133Proof:true,sodium:121},{p133Free:true,p133Proof:true},{p133FH:true,p133Proof:true},{p133FS:true},{p133As:1.1001},{p133Cd:1.5001},{p133Hg:1.0001},{p133Me:0.2501},{p133Mel:2.5001},{p133Pb:2.5001},{p133A493:1.0001},{p133A494:1.0001},{p133Fresh:true},{p133Paste:false},{p133Single:true},{p133Omit:true},{p133Process:false},{p133Cold:false},{p133Conversion:false},{p133ABV:.501},{p133ABV:0},{p133Brix:11.99},{p133PH:4.99},{p133PH:7.51},{p133Total:11.99},{p133Total:12.01},{p133Red:.99},{p133Red:12.1},{p133Add:true},{p133Aid:false},{p133Sn:150.01},{p133Cu:7.01},{p133Residual:true},{p133Soft:false},{p133E:false},{p133St:false},{p133Sa:false},{p133Li:false},{p133AP3:101},{p133AP2:10001},{p133AP4:null},{density:null},{added:1},{p133Low:true,p133Proof:true}])assert(hold133(x),JSON.stringify(x))

const fresh133={p133Paste:false,p133Fresh:true,p133Omit:true,p133Single:true,p133Raw:true,p133A493:0,p133A494:0,p133Brix:14,p133PH:6,p133Total:13,p133AP1:null,p133Sa:false,sugar:null,carb:null,kcal:null}
for(const q of [fresh133,{...fresh133,p133Omit:false,sugar:13,carb:13,kcal:54.765},{p133PH:7.5,p133Red:12},{p133Soft:false,p133Residual:true,p133Cu:30,p133Can:false,p133Sn:250},{p133No:true,p133Proof:true},{p133SO:10,p133Sul:true}])assert(!hold133(q),JSON.stringify(check133(q).issues))
for(const q of [{p133PH:5.99},{p133Brix:13.99},{p133Total:12.99},{p133Single:false},{p133Raw:false},{p133Add:true},{p133GMP:true},{p133A493:.01},{p133No:true,p133Proof:true},{voluntary:true}])assert(hold133({...fresh133,...q}),JSON.stringify(q))
assert(check133({p133AP5:101}).issues.some(t=>t.includes('11A')))
assert(check133({p133Sa:false}).issues.some(t=>t.includes('11B')))

console.log('133 Coconut neera • limits, evidence and nutrition tests passed')

{
 const id=rows[133-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 133 ·'))
 assert(g.tableRows().length===rows[133-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,46)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p133\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [133,133-1,133]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==133,e.name)
 }
 form.elements=[]
 console.log('133 product fields verified',names.length)
}



const check134=o=>calc('Plain coffee',{...sample,p134Panel:true,p134Label:true,p134Lab:true,p134Use:true,p134Id:true,p134SO:0,p134Tol:true,p134Cu:30,p134As:1.1,p134Sn:250,p134Cd:1.5,p134Hg:1,p134Me:0.25,p134Mel:2.5,p134Pb:2.5,p134OTA:5,p134Epo:0.05,p134Eth:0.1,p134Mono:0.1,p134Pyr:0.05,p134Tri:0.5,p134RawCu:30,p134Ba:1,p134Co:0.05,p134PMCu:5,p134Fe:48,p134Li:0.6,p134Mn:0.6,p134Zn:25,p134Sb:0.04,p134DEHP:1.5,added:0,p134Roast:true,p134Basis:true,p134Mo:5,p134Ash:3,p134Acid:.1,p134Water:65,p134Alk:3.5,p134Extract:26,p134Caf:1,p134Aid:true,p134Risk:true,p134Imported:true,p134Phyto:true,p134Residues:true,p134Raw:true,p134Pack:true,p134Plastic:true,p134OM:60,...o}), hold134=o=>check134(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold134({}),JSON.stringify(check134({}).issues))
for(let x of [{p134Id:false},{p134Panel:false},{p134Lab:false},{p134Label:false},{p134Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p134SO:10},{p134Tol:false},{p134Other:true},{p134LS:true,p134Proof:true,sodium:121},{p134Free:true,p134Proof:true},{p134FH:true,p134Proof:true},{p134FS:true},{p134Cu:30.0001},{p134As:1.1001},{p134Sn:250.0001},{p134Cd:1.5001},{p134Hg:1.0001},{p134Me:0.2501},{p134Mel:2.5001},{p134Pb:2.5001},{p134OTA:5.0001},{p134Epo:0.050100000000000006},{p134Eth:0.10010000000000001},{p134Mono:0.10010000000000001},{p134Pyr:0.050100000000000006},{p134Tri:0.5001},{p134RawCu:30.0001},{p134Ba:1.0001},{p134Co:0.050100000000000006},{p134PMCu:5.0001},{p134Fe:48.0001},{p134Li:0.6001},{p134Mn:0.6001},{p134Zn:25.0001},{p134Sb:0.040100000000000004},{p134DEHP:1.5001},{p134Roast:false},{p134Green:true},{p134Basis:false},{p134Mo:5.01},{p134Ash:2.99},{p134Ash:6.01},{p134Acid:.101},{p134Water:64.99},{p134Water:101},{p134Alk:3.49},{p134Alk:5.01},{p134Extract:25.99},{p134Extract:35.01},{p134Caf:.999},{p134Aid:false},{p134DCM:true},{p134Extra:true},{p134Risk:false},{p134Phyto:false},{p134Org:true},{p134Residues:false},{p134Pack:false},{p134OM:60.01},{p134Area:true,p134OM:10.01},{p134Colour:true},{p134Omit:true,p134No:true,p134Proof:true},{added:1}])assert(hold134(x),JSON.stringify(x))

const d134={p134Decaf:true,p134Den:true,p134Stage:true,p134Caf:.1,p134DCM:true,p134D:10,p134MEK:true,p134B:2}
const i134={p134Instant:true,p134Roast:false,p134Caf:2.8,p134Ash:12,p134Mo:4,p134Sol:true,p134Hot:30,p134Cold:180,p134Temp:14}
const g134={p134Green:true,p134Roast:false,p134Mo:null,p134Caf:null,p134Omit:true,kcal:null}
for(const q of [d134,i134,g134,{...i134,...d134,p134Caf:.3,p134Temp:18,p134Den:false},{p134Water:100,p134Ash:6,p134Alk:5,p134Extract:35,p134OM:10,p134Area:true},{p134Org:true,p134OrgOK:true},{p134Omit:true,voluntary:true},{p134No:true,p134Proof:true}])assert(!hold134(q),JSON.stringify(check134(q).issues))
for(const q of [{p134Den:false},{p134Caf:.101},{p134Stage:false},{p134D:10.01},{p134B:2.01}])assert(hold134({...d134,...q}))
for(const q of [{p134Mo:4.01},{p134Caf:2.79},{p134Ash:12.01},{p134Sol:false},{p134Hot:31},{p134Cold:181},{p134Temp:13.99},{p134Temp:18.01},{...d134,p134Caf:.301}])assert(hold134({...i134,...q}))
for(const q of [{p134Raw:false},{p134Decaf:true},{voluntary:true},{claim:true}])assert(hold134({...g134,...q}))
{
const script=code.find(z=>z.includes("let p=document.getElementById('pmsv-r324-p134')"))
const out={},row={dataset:{p134:'10',grade:'Decaf roasted / ground',lo:'65',hi:'100'},querySelector:()=>out}
const fields={'#p134grade':{value:row.dataset.grade},'#p134c10':{value:'65'},'#p134m':{value:'4'},'#p134x':{value:'0.96'},'#p134dry':{},'#p134db':{}}
const p={querySelector:k=>fields[k],querySelectorAll:()=>[row],addEventListener(){}}
const run=()=>new Function('document',script)({getElementById:()=>p})
run()
assert(out.textContent.includes('HOLD'))
assert.equal(fields['#p134db'].textContent,'1.0000%')
assert.equal(fields['#p134dry'].textContent,'4.166667%')
fields['#p134c10'].value='101'
run()
assert(out.textContent.includes('FAIL'))
}

console.log('134 Plain coffee • limits, evidence and nutrition tests passed')

{
 const id=rows[134-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 134 ·'))
 assert(g.tableRows().length===rows[134-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,59)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p134\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [134,134-1,134]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==134,e.name)
 }
 form.elements=[]
 console.log('134 product fields verified',names.length)
}



const check135=o=>calc('Coffee blend review',{...sample,p135Panel:true,p135Label:true,p135Lab:true,p135Use:true,p135Id:true,p135SO:0,p135Tol:true,p135Cu:30,p135As:1.1,p135Sn:250,p135Cd:1.5,p135Hg:1,p135Me:0.25,p135Mel:2.5,p135Pb:2.5,p135OTA:5,p135BeanCu:30,p135RootCu:30,p135RootAs:4,p135RootAdd:2,p135RootAcid:2.5,added:0,p135Coffee:51,p135Root:49,p135PC:51,p135PR:49,p135Ground:true,p135Basis:true,p135Art:true,p135Safety:true,p135Scope:true,p135Aid:true,p135Mo:5,p135Ash:7.5,p135Acid:.6,p135Caf:.6,p135Extract:50,p135Raw:true,p135Mono:.1,p135RootAsh:8,p135RootEx:55,...o}), hold135=o=>check135(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold135({}),JSON.stringify(check135({}).issues))
for(let x of [{p135Id:false},{p135Panel:false},{p135Lab:false},{p135Label:false},{p135Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p135SO:10},{p135Tol:false},{p135Other:true},{p135LS:true,p135Proof:true,sodium:121},{p135Free:true,p135Proof:true},{p135FH:true,p135Proof:true},{p135FS:true},{p135Cu:30.0001},{p135As:1.1001},{p135Sn:250.0001},{p135Cd:1.5001},{p135Hg:1.0001},{p135Me:0.2501},{p135Mel:2.5001},{p135Pb:2.5001},{p135OTA:5.0001},{p135BeanCu:30.0001},{p135RootCu:30.0001},{p135RootAs:4.0001},{p135RootAdd:2.0001},{p135RootAcid:2.5001},{p135PC:52,p135PR:48},{p135Coffee:50.99,p135Root:49.01},{p135Root:0},{p135Instant:true},{p135Art:false},{p135Future:true},{p135OtherAdd:true},{p135Mo:5.01},{p135Ash:7.51},{p135Acid:.61},{p135Ash:.5},{p135Extract:50.1},{p135Caf:.599},{p135RootAsh:3.49},{p135RootEx:54.99},{p135Mono:.101},{p135Safety:false},{p135Scope:false},{p135Aid:false},{p135RootAdd:0,added:1},{p135Omit:true,p135No:true,p135Proof:true}])assert(hold135(x),JSON.stringify(x))

const inst135={p135Ground:false,p135Instant:true,p135Mo:4,p135Ash:10,p135Caf:1.4,p135Stir:true,p135Hot:30,p135Cold:180,p135Temp:14}
const dec135={p135Decaf:true,p135Caf:.1,p135DCM:true,p135D:10,p135MEK:true,p135B:2}
for(const q of [inst135,dec135,{...inst135,...dec135,p135Caf:.3,p135Temp:18},{p135Omit:true,kcal:null},{p135RootAsh:3.5,p135Coffee:700,p135Root:300,p135PC:70,p135PR:30}])assert(!hold135(q),JSON.stringify(check135(q).issues))
for(const q of [{p135Mo:4.01},{p135Ash:10.01},{p135Caf:1.399},{p135Temp:13.99},{p135Temp:18.01},{p135Hot:31},{p135Cold:181},{...dec135,p135Caf:.301}])assert(hold135({...inst135,...q}))
for(const q of [{p135D:10.01},{p135B:2.01},{p135Caf:.101}])assert(hold135({...dec135,...q}))
assert.equal(rows[134][13],rows[6][13])
assert.equal(rows[6][5],'Coffee blend')
assert(!html.includes('Schedule II declaration effective 1 July 2026'))
assert.equal(c.PMSVTestingPlan.entries(rows[134][13],'2026-12-18').length,113)

console.log('135 Coffee blend review • limits, evidence and nutrition tests passed')

{
 const names=[...new Set([...panel.matchAll(/x\.(p135\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [135,135-1,135]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==135,e.name)
 }
 form.elements=[]
 console.log('135 product fields verified',names.length)
}



const check136=o=>calc('Colouring foods',{...sample,p136Panel:true,p136Label:true,p136Lab:true,p136Use:true,p136Id:true,p136SO:0,p136Tol:true,p136Sn:250,p136Cd:1.5,p136Hg:1,p136Me:0.25,p136Mel:2.5,p136AP1:100000,p136AP2:40000,p136AP3:40000,p136AP4:40000,p136AP5:40000,p136YM1:10000,p136YM2:100,p136YM3:100,p136YM4:100,p136YM5:100,p136EN1:1000,p136EN2:100,p136EN3:100,p136EN4:100,p136EN5:100,p136ST1:100,p136ST2:10,p136ST3:10,p136ST4:10,p136ST5:10,added:0,p136Water:true,p136Powder:true,p136Assay:true,p136Receiver:true,p136Pack:true,p136Scope:true,p136Dry:true,p136Map:true,p136Hyg:true,p136Safe:true,p136TS:90,p136Pig:1,p136Yield:100,p136Sug:0,p136MD:10,p136Pb:2.5,p136As:1.1,p136Cu:30,...o}), hold136=o=>check136(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold136({}),JSON.stringify(check136({}).issues))
for(let x of [{p136Id:false},{p136Panel:false},{p136Lab:false},{p136Label:false},{p136Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p136SO:10},{p136Tol:false},{p136Other:true},{p136LS:true,p136Proof:true,sodium:121},{p136Free:true,p136Proof:true},{p136FH:true,p136Proof:true},{p136FS:true},{p136Sn:250.0001},{p136Cd:1.5001},{p136Hg:1.0001},{p136Me:0.2501},{p136Mel:2.5001},{p136AP1:100001},{p136AP5:40001},{p136AP5:null},{p136YM1:10001},{p136YM5:101},{p136YM5:null},{p136EN1:1001},{p136EN5:101},{p136EN5:null},{p136ST1:101},{p136ST5:11},{p136ST5:null},{p136Liquid:true},{p136Water:false},{p136Selective:true},{p136Assay:false},{p136Receiver:false},{p136Extra:true},{p136Trade:true},{p136Additive:true},{p136Scope:false},{p136PbDry:true},{p136Pb:2.51},{p136As:1.11},{p136Cu:30.01},{p136Pig:.99},{p136TS:89.99},{p136Sug:1},{p136MD:100},{p136Yield:0},{p136Dry:false},{p136Map:false},{p136Safe:false},{p136Hyg:false},{p136Mace:true},{p136Apple:true,p136Pat:50.01}])assert(hold136(x),JSON.stringify(x))

const l136={unit:'ml',density:1.1,p136Powder:false,p136Liquid:true,p136Dry:false,p136Heat:true,p136TS:45,p136Pig:.5,p136MD:0,p136Sug:20,sugar:22,added:22,protein:1,fat:0,sat:0,mufa:0,pufa:0,omega3:0,omega6:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:104,p136AP1:1000,p136AP2:100,p136AP3:100,p136AP4:100,p136AP5:100,p136YM1:100,p136YM2:50,p136YM3:50,p136YM4:50,p136YM5:50}
const rt136={...l136,p136Heat:false,p136Ret:true,p136SRC:true,p136AP1:50,p136AP2:50,p136AP3:50,p136AP4:50,p136AP5:50}
const spice136={p136Spice:true,p136Dry:false,p136OtherRoute:true,p136Alt:true,p136IA:30,p136IB:15,p136Mix:true,p136Af:20,p136B1:10,p136Mace:true,p136Saf:10}
for(const q of [l136,rt136,spice136,{p136Trade:true,p136Docs:true},{p136PbDry:true,p136AsDry:true,p136DryProof:true,p136Pb:10,p136As:5},{p136Extra:true,p136Legal:true}])assert(!hold136(q),JSON.stringify(check136(q).issues))
for(const q of [{p136MD:1},{p136Sug:20.01},{added:21.99},{p136TS:44.99},{p136Pig:.499},{p136AP2:101},{p136YM2:51},{density:null}])assert(hold136({...l136,...q}))
for(const q of [{...rt136,p136AP2:51},{...rt136,p136SRC:false},{...spice136,p136Saf:10.01},{...spice136,p136Alt:false},{...spice136,p136IB:15.1},{...spice136,p136Af:20.1}])assert(hold136(q))

console.log('136 Colouring foods • limits, evidence and nutrition tests passed')

{
 const id=rows[136-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 136 ·'))
 assert(g.tableRows().length===rows[136-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,33)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p136\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [136,136-1,136]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==136,e.name)
 }
 form.elements=[]
 console.log('136 product fields verified',names.length)
}



const check137=o=>calc('Restructured meat',{...sample,p137Panel:true,p137Label:true,p137Lab:true,p137Use:true,p137Id:true,p137SO:0,p137Tol:true,p137Cu:30,p137As:1.1,p137Cd:1.5,p137Hg:1,p137Me:0.25,p137Mel:2.5,p137Pb:2.5,p137V86:0.001,p137V87:0.0003,p137V88:0.001,p137V89:0.001,p137V90:0.001,p137V91:0.001,p137V92:0.001,p137V93:0.001,p137V94:0.001,p137V95:0.001,p137V96:0.001,p137V97:0.001,p137V98:0.001,p137V99:0.001,p137Blue:0,p137BHA:0,p137BHT:0,p137TB:0,p137PG:0,p137Ery:0,p137Grape:0,p137Nit:0,p137Phos:0,p137Poly:0,p137Rib:0,p137Alg:0,p137Sor:0,p137Dia:0,p137Toc:0,p137Beta:0,p137Can:0,p137Cit:0,p137Nat:0,p137Ben:0,p137Sun:0,p137SOadd:0,p137Suc:0,p137Car:0,p137ED:0,p137Oil:0,protein:15,fat:10,carb:4,sugar:2,added:1,sat:2,trans:0,animal:true,chol:40,mufa:2,pufa:2,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,sodium:400,kcal:166,p137Mo:70,p137Water:30,p137Meat:50,p137Lean:25,p137MRM:20,p137PM:0,p137Binder:3.5,p137Soy:2,p137Temp:4,p137Sn:250,p137Salt:0,p137OtherNa:400,p137OtherFat:true,p137SoyLabel:true,p137NV:true,p137Cook:true,p137Map:true,p137Vet:true,p137Matrix:true,p137AddDoc:true,"p137Raw": true, "p137NonHeat": true, "p137Heated": false, "p137Camp": false, "p137Seal": false, "p137Core": 75, "p137Chill": true, "p137AP1": 5000000, "p137AP2": 5000000, "p137AP3": 500000, "p137AP4": 500000, "p137AP5": 500000, "p137YM1": 50000, "p137YM2": 50000, "p137YM3": 10000, "p137YM4": 10000, "p137YM5": 10000, "p137EC1": 1000, "p137EC2": 1000, "p137EC3": 100, "p137EC4": 100, "p137EC5": 100, "p137ST1": 1000, "p137ST2": 1000, "p137ST3": 100, "p137ST4": 100, "p137ST5": 100, "p137OKSal": true,...o}), hold137=o=>check137(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold137({}),JSON.stringify(check137({}).issues))
for(let x of [{p137Id:false},{p137Panel:false},{p137Lab:false},{p137Label:false},{p137Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p137SO:10},{p137Tol:false},{p137Other:true},{p137LS:true,p137Proof:true,sodium:121},{p137Free:true,p137Proof:true},{p137FH:true,p137Proof:true},{p137FS:true},{p137Cu:30.0001},{p137As:1.1001},{p137Cd:1.5001},{p137Hg:1.0001},{p137Me:0.2501},{p137Mel:2.5001},{p137Pb:2.5001},{p137V86:0.0011},{p137V87:0.00039999999999999996},{p137V88:0.0011},{p137V89:0.0011},{p137V90:0.0011},{p137V91:0.0011},{p137V92:0.0011},{p137V93:0.0011},{p137V94:0.0011},{p137V95:0.0011},{p137V96:0.0011},{p137V97:0.0011},{p137V98:0.0011},{p137V99:0.0011},{p137Blue:200.0001},{p137BHA:200.0001},{p137BHT:100.0001},{p137TB:100.0001},{p137PG:200.0001},{p137Ery:30.0001},{p137Grape:5000.0001},{p137Nit:80.0001},{p137Phos:2200.0001},{p137Poly:5000.0001},{p137Rib:1000.0001},{p137Alg:3000.0001},{p137Sor:1500.0001},{p137Dia:1000.0001},{p137Toc:500.0001},{p137Beta:20.0001},{p137Can:100.0001},{p137Cit:200.0001},{p137Nat:20.0001},{p137Ben:1000.0001},{p137Sun:200.0001},{p137SOadd:450.0001},{p137Suc:5000.0001},{p137Car:20.0001},{p137ED:35.0001},{p137Oil:950.0001},{p137Omit:true},{p137Named:true,p137Sn:50,p137Nit:80},{p137CureDry:true},{p137Mo:70.01},{p137Water:30.01},{p137Meat:49.99},{p137Lean:24.99},{p137MRM:20.01},{p137PM:1},{p137PM:81,p137Poultry:true,p137Ser:true},{p137Poultry:true},{p137Pork:true},{p137OtherFat:false},{p137Binder:3.51},{p137Soy:2.01},{p137SoyLabel:false},{p137NV:false},{p137Artificial:true},{p137Cook:false},{p137Map:false},{p137Raw:false},{p137Fer:true},{p137Temp:4.01},{p137Temp:null},{p137Chill:false,p137Frozen:true,p137Temp:-17.99},{p137Vet:false},{p137Matrix:false},{p137Banned:true},{p137Sn:250.1},{p137Salt:1},{p137AddDoc:false},{p137Nit:1},{p137Phos:1},{p137Blue:101,p137Deco:true,p137Glaze:true},{p137BHA:101,p137PG:100},{p137BHT:1},{p137FatAdd:true,trans:.201},{p137Mace:true},{p137Cit:1},{p137Ben:1},{p137Oil:1},{p137SOadd:1,p137SO:1},{p137Sun:1},{p137ED:1},{p137LowClaim:true,p137Proof:true},{p137ExtraLean:true,p137Proof:true}])assert(hold137(x),JSON.stringify(x))

{
const routes=[{"p137Raw": true, "p137NonHeat": true, "p137Heated": false, "p137Camp": false, "p137Seal": false, "p137Core": 75, "p137Chill": true, "p137AP1": 5000000, "p137AP2": 5000000, "p137AP3": 500000, "p137AP4": 500000, "p137AP5": 500000, "p137YM1": 50000, "p137YM2": 50000, "p137YM3": 10000, "p137YM4": 10000, "p137YM5": 10000, "p137EC1": 1000, "p137EC2": 1000, "p137EC3": 100, "p137EC4": 100, "p137EC5": 100, "p137ST1": 1000, "p137ST2": 1000, "p137ST3": 100, "p137ST4": 100, "p137ST5": 100, "p137OKSal": true}, {"p137Raw": false, "p137NonHeat": false, "p137Heated": true, "p137Semi": true, "p137Camp": true, "p137Seal": false, "p137Core": 75, "p137Chill": true, "p137AP1": 100000, "p137AP2": 100000, "p137AP3": 10000, "p137AP4": 10000, "p137AP5": 10000, "p137YM1": 100, "p137YM2": 100, "p137YM3": 10, "p137YM4": 10, "p137YM5": 10, "p137EC1": 100, "p137EC2": 100, "p137EC3": 10, "p137EC4": 10, "p137EC5": 10, "p137ST1": 100, "p137ST2": 100, "p137ST3": 10, "p137ST4": 10, "p137ST5": 10, "p137OKSal": true, "p137OKCampy": true}, {"p137Raw": false, "p137NonHeat": true, "p137Heated": false, "p137Cure": true, "p137Camp": false, "p137Seal": false, "p137Core": 75, "p137Chill": true, "p137AP1": 5000, "p137AP2": 5000, "p137AP3": 500, "p137AP4": 500, "p137AP5": 500, "p137YM1": 1000, "p137YM2": 1000, "p137YM3": 100, "p137YM4": 100, "p137YM5": 100, "p137EC1": 100, "p137EC2": 100, "p137EC3": 10, "p137EC4": 10, "p137EC5": 10, "p137ST1": 1000, "p137ST2": 100, "p137ST3": 100, "p137ST4": 100, "p137ST5": 100, "p137OKSal": true, "p137OKList": true, "p137SR1": 5000, "p137SR2": 5000, "p137SR3": 500, "p137SR4": 500, "p137SR5": 500}, {"p137Raw": false, "p137NonHeat": true, "p137Heated": false, "p137Fer": true, "p137Camp": false, "p137Seal": false, "p137Core": 75, "p137Chill": true, "p137EC1": 100, "p137EC2": 100, "p137EC3": 10, "p137EC4": 10, "p137EC5": 10, "p137ST1": 1000, "p137ST2": 100, "p137ST3": 100, "p137ST4": 100, "p137ST5": 100, "p137OKSal": true, "p137OKList": true, "p137SR1": 5000, "p137SR2": 5000, "p137SR3": 500, "p137SR4": 500, "p137SR5": 500}, {"p137Raw": false, "p137NonHeat": true, "p137Heated": false, "p137Dry": true, "p137Camp": false, "p137Seal": false, "p137Core": 75, "p137Chill": true, "p137AP1": 10000, "p137AP2": 10000, "p137AP3": 1000, "p137AP4": 1000, "p137AP5": 1000, "p137YM1": 1000, "p137YM2": 1000, "p137YM3": 100, "p137YM4": 100, "p137YM5": 100, "p137EC1": 100, "p137EC2": 100, "p137EC3": 10, "p137EC4": 10, "p137EC5": 10, "p137ST1": 100, "p137ST2": 10, "p137ST3": 10, "p137ST4": 10, "p137ST5": 10, "p137OKSal": true, "p137OKList": true, "p137SR1": 5000, "p137SR2": 5000, "p137SR3": 500, "p137SR4": 500, "p137SR5": 500}, {"p137Raw": false, "p137NonHeat": false, "p137Heated": true, "p137Cooked": true, "p137Camp": true, "p137Seal": false, "p137Core": 75, "p137Chill": true, "p137AP1": 10000, "p137AP2": 10000, "p137AP3": 1000, "p137AP4": 1000, "p137AP5": 1000, "p137YM1": 100, "p137YM2": 10, "p137YM3": 10, "p137YM4": 10, "p137YM5": 10, "p137EC1": 100, "p137EC2": 100, "p137EC3": 10, "p137EC4": 10, "p137EC5": 10, "p137ST1": 100, "p137ST2": 10, "p137ST3": 10, "p137ST4": 10, "p137ST5": 10, "p137OKSal": true, "p137OKList": true, "p137SR1": 1000, "p137SR2": 100, "p137SR3": 100, "p137SR4": 100, "p137SR5": 100, "p137OKCampy": true}, {"p137Raw": false, "p137NonHeat": false, "p137Heated": true, "p137Ret": true, "p137Camp": true, "p137Seal": true, "p137Core": 75, "p137Chill": false, "p137OKEC": true, "p137OKST": true, "p137OKSal": true, "p137OKList": true, "p137OKSR": true, "p137OKBot": true, "p137OKCampy": true}],challenges=[[{"p137AP1": 5000001}, {"p137AP5": 500001}, {"p137AP5": null}, {"p137YM1": 50001}, {"p137YM5": 10001}, {"p137YM5": null}, {"p137EC1": 1001}, {"p137EC5": 101}, {"p137EC5": null}, {"p137ST1": 1001}, {"p137ST5": 101}, {"p137ST5": null}, {"p137OKSal": false}], [{"p137AP1": 100001}, {"p137AP5": 10001}, {"p137AP5": null}, {"p137YM1": 101}, {"p137YM5": 11}, {"p137YM5": null}, {"p137EC1": 101}, {"p137EC5": 11}, {"p137EC5": null}, {"p137ST1": 101}, {"p137ST5": 11}, {"p137ST5": null}, {"p137OKSal": false}, {"p137OKCampy": false}], [{"p137AP1": 5001}, {"p137AP5": 501}, {"p137AP5": null}, {"p137YM1": 1001}, {"p137YM5": 101}, {"p137YM5": null}, {"p137EC1": 101}, {"p137EC5": 11}, {"p137EC5": null}, {"p137ST1": 1001}, {"p137ST5": 101}, {"p137ST5": null}, {"p137OKSal": false}, {"p137OKList": false}, {"p137SR1": 5001}, {"p137SR5": 501}, {"p137SR5": null}], [{"p137EC1": 101}, {"p137EC5": 11}, {"p137EC5": null}, {"p137ST1": 1001}, {"p137ST5": 101}, {"p137ST5": null}, {"p137OKSal": false}, {"p137OKList": false}, {"p137SR1": 5001}, {"p137SR5": 501}, {"p137SR5": null}], [{"p137AP1": 10001}, {"p137AP5": 1001}, {"p137AP5": null}, {"p137YM1": 1001}, {"p137YM5": 101}, {"p137YM5": null}, {"p137EC1": 101}, {"p137EC5": 11}, {"p137EC5": null}, {"p137ST1": 101}, {"p137ST5": 11}, {"p137ST5": null}, {"p137OKSal": false}, {"p137OKList": false}, {"p137SR1": 5001}, {"p137SR5": 501}, {"p137SR5": null}], [{"p137AP1": 10001}, {"p137AP5": 1001}, {"p137AP5": null}, {"p137YM1": 101}, {"p137YM5": 11}, {"p137YM5": null}, {"p137EC1": 101}, {"p137EC5": 11}, {"p137EC5": null}, {"p137ST1": 101}, {"p137ST5": 11}, {"p137ST5": null}, {"p137OKSal": false}, {"p137OKList": false}, {"p137SR1": 1001}, {"p137SR5": 101}, {"p137SR5": null}, {"p137OKCampy": false}], [{"p137OKEC": false}, {"p137OKST": false}, {"p137OKSal": false}, {"p137OKList": false}, {"p137OKSR": false}, {"p137OKBot": false}, {"p137OKCampy": false}]]
for(const [i,q] of routes.entries()){
 assert(!hold137(q),JSON.stringify(check137(q).issues))
 if(i===0){
  assert(check137({...q,p137AP1:5000001}).issues.some(s=>s.includes("5A hygiene review only")))
  assert(check137({...q,p137OKSal:false}).issues.some(s=>s.includes("5B lot safety")))
 }
 for(const z of challenges[i])assert(hold137({...q,...z}),JSON.stringify(z))
}
const z=fat=>({fat,kcal:76+9*fat,p137Water:40-fat,p137Mo:Math.min(70,80-fat),sat:1,mufa:.5,pufa:.5,p137Proof:true})
for(const [k,max] of [['p137OtherFat',25],['p137Bird',15],['p137Pork',30],['p137LowClaim',3],['p137LowProduct',10],['p137ExtraLean',4.99]]){
 const q={p137OtherFat:!['p137Bird','p137Pork'].includes(k),[k]:true}
 assert(!hold137({...q,...z(max)}),k)
 assert(hold137({...q,...z(max+.01)}),k)
}
const named={...routes[5],p137Named:true,p137Nit:80,p137Sn:50,p137Phos:1320,p137TP:3520,p137Hum:true,p137Ery:15,p137ColourLoss:true}
const dry={...routes[4],p137CureDry:true,p137Nat:20,p137Depth:5,p137Area:1,p137Surface:true,p137Sun:100,p137Cit:200,p137Ben:1000}
const spice={p137Mace:true,p137Spice:true,p137Af:20,p137B1:10,p137IA:30,p137IB:15,p137Saf:10}
const sul={...routes[3],p137Saus:true,p137SOadd:450,p137SO:450,p137Sul:true}
const cold={p137Chill:false,p137Frozen:true,p137Temp:-18,p137NonHeat:false,p137FreezeCat:true,p137Surface:true,p137Oil:950}
for(const q of [named,dry,spice,sul,cold,{...named,p137Tinplate:true,p137Sn:200},{...named,p137Tinplate:true,p137Chop:true,p137Sn:250},{p137Poultry:true,p137Ser:true,p137PM:100,p137MRM:0,p137Bird:true,p137OtherFat:false},{p137Binder:3.51,p137Imitation:true},{p137BHA:100,p137PG:100},{p137FatAdd:true,trans:.2},{p137Blue:100,p137Deco:true,p137Glaze:true},{p137Phos:2200,p137TP:3000}])assert(!hold137(q),JSON.stringify(check137(q).issues))
for(const q of [{...routes[5],p137Core:74.99},{...routes[6],p137Seal:false},{...routes[1],p137Camp:false},{...named,p137TP:3521},{...named,p137Phos:1321},{...named,p137Sn:51},{...named,p137Tinplate:true,p137Sn:201},{...named,p137Ery:16},{...named,p137PG:1},{...named,p137Nit:80.01},{...dry,p137Area:1.01},{...dry,p137Depth:5.01},{...dry,p137Surface:false},{...dry,p137Sun:101},{...spice,p137Af:21},{...spice,p137IB:16},{...spice,p137Saf:11},{...sul,p137SO:449},{...sul,p137Sul:false},{...cold,p137Surface:false}])assert(hold137(q),JSON.stringify(q))
}

console.log('137 Restructured meat • limits, evidence and nutrition tests passed')

{
 const id=rows[137-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 137 ·'))
 assert(g.tableRows().length===rows[137-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,100)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p137\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [137,137-1,137]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==137,e.name)
 }
 form.elements=[]
 console.log('137 product fields verified',names.length)
}



const check138=o=>calc('Compressed curd',{...sample,p138Panel:true,p138Label:true,p138Lab:true,p138Use:true,p138Id:true,p138SO:0,p138Tol:true,p138Cu:30,p138As:1.1,p138Sn:250,p138Cd:1.5,p138Hg:1,p138Me:0.25,p138Mel:2.5,p138Pb:2.5,p138S1:15,p138S2:10,p138Af:20,p138B1:10,protein:15,carb:4,fat:5,sat:1,trans:0,mufa:2,pufa:1,omega3:0,omega6:0,animal:false,chol:0,sugar:2,added:1,fibre:1,organic:0,ethanol:0,polyols:0,erythritol:0,kcal:123,p138Mo:70,p138Ur:.05,p138Soy:true,p138Coag:true,p138Cat:true,p138Map:true,p138Hyg:true,p138Safe:true,p138Seed:true,...o}), hold138=o=>check138(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold138({}),JSON.stringify(check138({}).issues))
for(let x of [{p138Id:false},{p138Panel:false},{p138Lab:false},{p138Label:false},{p138Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p138SO:10},{p138Tol:false},{p138Other:true},{p138LS:true,p138Proof:true,sodium:121},{p138Free:true,p138Proof:true},{p138FH:true,p138Proof:true},{p138FS:true},{p138Cu:30.0001},{p138As:1.1001},{p138Sn:250.0001},{p138Cd:1.5001},{p138Hg:1.0001},{p138Me:0.2501},{p138Mel:2.5001},{p138Pb:2.5001},{p138S1:15.0001},{p138S2:10.0001},{p138Af:20.0001},{p138B1:10.0001},{p138Soy:false},{p138Coag:false},{p138Cat:false},{p138Tofu:true},{p138Map:false},{p138Hyg:false},{p138Safe:false},{p138Seed:false},{p138Mo:75},{p138Mo:75.01},{protein:13,kcal:115},{protein:12.99,kcal:114.96},{p138Ur:.0499},{p138Ur:.2001},{p138Dry:true,p138DB:49},{p138PH:true,p138Proof:true},{p138PH:true,p138Proof:true,p138RDA:130},{p138S1:9},{p138Af:9},{p138Spice:true},{oil:true,trans:.101}])assert(hold138(x),JSON.stringify(x))

for(const q of [{p138Ur:.2},{p138Mo:74.99},{protein:13.01,kcal:115.04},{p138Dry:true,p138DB:50},{p138PH:true,p138RDA:60,p138Proof:true},{oil:true,trans:.1},{p138Spice:true,p138IA:30,p138IB:15,p138Mace:true,p138Saf:10}])assert(!hold138(q),JSON.stringify(check138(q).issues))
for(const q of [{p138Mo:75},{protein:13,kcal:115}])assert(check138(q).issues.some(t=>t.includes('Boundary review')))

console.log('138 Compressed curd • limits, evidence and nutrition tests passed')

{
 const id=rows[138-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 138 ·'))
 assert(g.tableRows().length===rows[138-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,53)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p138\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [138,138-1,138]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==138,e.name)
 }
 form.elements=[]
 console.log('138 product fields verified',names.length)
}



const check139=o=>calc('Industrial juice',{...sample,p139Panel:true,p139Label:true,p139Lab:true,p139Use:true,p139Id:true,serving:null,pack:null,protein:1,carb:17,fat:0,sat:0,trans:0,sugar:15,added:0,animal:false,chol:0,mufa:0,pufa:0,omega3:0,omega6:0,ethanol:0,fibre:1,organic:1,polyols:0,erythritol:0,kcal:77,p139SO:10,p139Sul:true,p139Tol:true,p139Trade:true,p139Doc:true,p139Basis:true,p139Map:true,p139Matrix:true,p139Ref:10,p139Orig:11,p139TSS:20,p139Cap:1000,p139Fill:900,p139Rigid:true,p139Count3u1:1000,p139Count3u2:100,p139Count3u3:100,p139Count3u4:100,p139Count3u5:100,p139Count4u1:1000,p139Count4u2:1000,p139Count4u3:100,p139Count4u4:100,p139Count4u5:100,p139Count5u1:100,p139Count5u2:10,p139Count5u3:10,p139Count5u4:10,p139Count5u5:10,p139Absent6:true,p139Absent7:true,p139Absent8:true,p139Absent9:true,p139Pb:0.05,p139PbMax:0.05,p139Cu:5,p139CuMax:5,p139As:0.2,p139AsMax:0.2,p139Sn:150,p139SnMax:150,p139Cd:1.5,p139Hg:1,p139Me:0.25,p139Mel:2.5,p139PD:10,p139DG:10,p139P:1000,p139T:4000,p139Final:50,p139Group:1000,p139P:0,p139T:0,p139CM:1,p139FM:20,p139Ben:10000,p139Sor:10000,p139BG:0,p139SG:0,p139SO:1000,p139Fruit:26,p139Apple:true,p139Pat:50,p139Down:true,...o}), hold139=o=>check139(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold139({}),JSON.stringify(check139({}).issues))
for(let x of [{p139Id:false},{p139Panel:false},{p139Lab:false},{p139Label:false},{p139Use:false},{kcal:254},{added:16},{sodium:null},{claim:true},{p139Tol:false},{p139Trade:false},{p139Doc:false},{p139Map:false},{p139Matrix:false},{p139Basis:false},{p139Ref:0},{p139Orig:20},{p139TSS:19.99},{p139Fill:899.99},{p139Cap:0},{p139Fill:1001},{p139Flex:true},{p139Sul:false},{p139Other:true},{unit:"ml"},{p139Mace:true},{p139Mix:true,p139Af:20,p139B1:10.1},{p139Stone:true,p139HC:5.01},{p139Apple:true,p139Pat:50.1},{p139Count3u1:1001},{p139Count3u5:101},{p139Count3u5:null},{p139Count4u1:1001},{p139Count4u5:101},{p139Count4u5:null},{p139Count5u1:101},{p139Count5u5:11},{p139Count5u5:null},{p139Absent6:false},{p139Absent7:false},{p139Absent8:false},{p139Absent9:false},{p139Pb:0.051000000000000004},{p139PbMax:99},{p139Cu:5.001},{p139CuMax:99},{p139As:0.201},{p139AsMax:99},{p139Sn:150.001},{p139SnMax:99},{p139Cd:1.5001},{p139Hg:1.0001},{p139Me:0.2501},{p139Mel:2.5001},{p139PD:10.0001},{p139DG:10.0001},{p139P:1000.0001},{p139T:4000.0001},{p139Final:50.0001},{p139Group:1000.0001},{p139Fruit:26.1},{p139Fruit:28},{p139Fruit:71},{p139Apple:false},{p139Down:false},{p139CM:0},{p139FM:19.99},{p139FM:25,p139SO:1001},{p139SG:.1},{p139BG:.1},{p139Ben:10001},{p139Sor:null},{p139CO:true},{p139Pectin:true},{p139P:1},{p139Tuse:true,p139T:1},{p139T:1},{p139SO:0,p139Ben:0,p139Sor:0}])assert(hold139(x),JSON.stringify(x))

for(let q of [{p139Rigid:false,p139Flex:true,p139Cap:null,p139Fill:null},{unit:"ml",density:1.1},{p139Mix:true,p139Af:20,p139B1:10,p139Mace:true,p139Saf:10,p139Stone:true,p139HC:5,p139Apple:true,p139Pat:50},{p139P:1000,p139Puse:true},{p139Pectin:true,p139Cloud:true,p139CO:true,p139Gas:true},{p139Tuse:true,p139Fruit:65,p139Ref:16,p139TSS:32,p139T:4000}])assert(!hold139(q),JSON.stringify(check139(q).issues))

for(const [i,v] of [11.5, 10, 14.5, 14.5, 7.5, 7, 7, 6, 8, 7.5, 10, 10, 4.5, 4.5, 7.5, 10, 11.2, 6, 6, 18, 7.5, 17, 6, 11.2, 6.5, 10, 15.4, 13.5, 12, 18.5, 10, 20, 14, 17, 10, 18.5, 10.5, 10, 6, 8.5, 12, 10, 11, 10, 7.5, 9, 9, 9, 10, 8, 10.5, 11.1, 10, 10, 10.5, 11, 10, 9, 13, 14, 9, 7.5, 10, 10, 16, 5, 16, 9, 19, 10, 10, 14].entries()){
 const q={p139Fruit:i+1,p139Ref:v,p139TSS:2*v,p139Orig:v,p139Special:true,p139Stone:true,p139HC:5}
 assert(!hold139(q),String(i+1))
 assert(hold139({...q,p139TSS:2*v-.01}))
}

console.log('139 Industrial juice • limits, evidence and nutrition tests passed')

{
 const id=rows[139-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 139 ·'))
 assert(g.tableRows().length===rows[139-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,36)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p139\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [139,139-1,139]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==139,e.name)
 }
 form.elements=[]
 console.log('139 product fields verified',names.length)
}



const check140=o=>calc('Industrial pulp',{...sample,p140Panel:true,p140Label:true,p140Lab:true,p140Use:true,p140Id:true,serving:null,pack:null,protein:1,carb:17,fat:0,sat:0,trans:0,sugar:15,added:0,animal:false,chol:0,mufa:0,pufa:0,omega3:0,omega6:0,ethanol:0,fibre:1,organic:1,polyols:0,erythritol:0,kcal:77,p140SO:10,p140Sul:true,p140Tol:true,p140Trade:true,p140Doc:true,p140Basis:true,p140Map:true,p140Matrix:true,p140Ref:10,p140Orig:11,p140TSS:20,p140Cap:1000,p140Fill:900,p140Rigid:true,p140Count3u1:1000,p140Count3u2:100,p140Count3u3:100,p140Count3u4:100,p140Count3u5:100,p140Count4u1:1000,p140Count4u2:1000,p140Count4u3:100,p140Count4u4:100,p140Count4u5:100,p140Count5u1:100,p140Count5u2:10,p140Count5u3:10,p140Count5u4:10,p140Count5u5:10,p140Absent6:true,p140Absent7:true,p140Absent8:true,p140Absent9:true,p140Count10u1:1000,p140Count10u2:100,p140Count10u3:100,p140Count10u4:100,p140Count10u5:100,p140Count11u1:1000,p140Count11u2:1000,p140Count11u3:100,p140Count11u4:100,p140Count11u5:100,p140Count12u1:100,p140Count12u2:10,p140Count12u3:10,p140Count12u4:10,p140Count12u5:10,p140Absent13:true,p140Absent14:true,p140Absent15:true,p140Absent16:true,p140OtherBen:0,p140LimitBen:500.0,p140ActualBen:500.0,p140OtherSor:0,p140LimitSor:500.0,p140ActualSor:500.0,p140OtherSO:0,p140LimitSO:50.0,p140ActualSO:50.0,p140Cu:5,p140As:0.2,p140Sn:250,p140Cd:1.5,p140Hg:1,p140Me:0.25,p140Mel:2.5,p140Pb:2.5,p140Ace:0,p140Red:0,p140Salt:0,p140Asp:0,p140Ben:1000,p140Blue:0,p140Car:0,p140Chl:0,p140Beta:0,p140C3:0,p140C4:0,p140Dat:0,p140Gr:0,p140Skin:0,p140Para:0,p140Ind:0,p140Neo:0,p140P:0,p140Sor:1000,p140Pon:0,p140Est:0,p140Rib:0,p140Sac:0,p140Poly:0,p140SO:100,p140Ste:0,p140Suc:0,p140Sun:0,p140Sorb:0,p140SE:0,p140Solid:true,p140Residual:true,p140Pulp:true,p140Scope:true,p140Fruit:26,p140Mass:1,p140Batch:2,p140Down:true,...o}), hold140=o=>check140(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold140({}),JSON.stringify(check140({}).issues))
for(let x of [{p140Id:false},{p140Panel:false},{p140Lab:false},{p140Label:false},{p140Use:false},{kcal:254},{added:16},{sodium:null},{claim:true},{p140Tol:false},{p140Trade:false},{p140Doc:false},{p140Map:false},{p140Matrix:false},{p140Basis:false},{p140Ref:0},{p140Orig:20},{p140TSS:19.99},{p140Fill:899.99},{p140Cap:0},{p140Fill:1001},{p140Flex:true},{p140Sul:false},{p140Other:true},{unit:"ml"},{p140Mace:true},{p140Mix:true,p140Af:20,p140B1:10.1},{p140Stone:true,p140HC:5.01},{p140Apple:true,p140Pat:50.1},{p140Count3u1:1001},{p140Count3u5:101},{p140Count3u5:null},{p140Count4u1:1001},{p140Count4u5:101},{p140Count4u5:null},{p140Count5u1:101},{p140Count5u5:11},{p140Count5u5:null},{p140Absent6:false},{p140Absent7:false},{p140Absent8:false},{p140Absent9:false},{p140OtherBen:.01},{p140ActualBen:500.01},{p140LimitBen:null},{p140OtherSor:.01},{p140ActualSor:500.01},{p140LimitSor:null},{p140OtherSO:.01},{p140ActualSO:50.01},{p140LimitSO:null},{p140Cu:5.0001},{p140As:0.2001},{p140Sn:250.0001},{p140Cd:1.5001},{p140Hg:1.0001},{p140Me:0.2501},{p140Mel:2.5001},{p140Pb:2.5001},{p140Ace:350.0001},{p140Red:100.0001},{p140Salt:350.0001},{p140Asp:1000.0001},{p140Ben:1000.0001},{p140Blue:100.0001},{p140Car:100.0001},{p140Chl:100.0001},{p140Beta:100.0001},{p140C3:7500.0001},{p140C4:7500.0001},{p140Dat:2500.0001},{p140Gr:100.0001},{p140Skin:500.0001},{p140Para:800.0001},{p140Ind:100.0001},{p140Neo:100.0001},{p140P:350.0001},{p140Sor:1000.0001},{p140Pon:50.0001},{p140Est:40000.0001},{p140Rib:300.0001},{p140Sac:200.0001},{p140Poly:1000.0001},{p140SO:100.0001},{p140Ste:330.0001},{p140Suc:400.0001},{p140Sun:100.0001},{p140Sorb:5000.0001},{p140SE:1500.0001},{p140Solid:false},{p140Liquid:true},{p140Pulp:false},{p140Scope:false},{p140Fruit:28},{p140Fruit:70},{p140Residual:false},{p140Mass:0},{p140Batch:1.99},{p140Down:false},{p140Poly:1},{p140Date:true},{p140SO:101},{p140Ace:1},{p140Sweet:true,p140Ace:307,p140Salt:44},{p140Sweet:true,p140Asp:932.01,p140Salt:44},{p140SO:0,p140Ben:0,p140Sor:0}])assert(hold140(x),JSON.stringify(x))

{
const liquid={p140Solid:false,p140Liquid:true}
for(const q of [{p140Rigid:false,p140Flex:true,p140Cap:null,p140Fill:null},{unit:"ml",density:1.1},{p140Mix:true,p140Af:20,p140B1:10,p140Mace:true,p140Saf:10,p140Stone:true,p140HC:5,p140Apple:true,p140Pat:50},liquid,{p140Sweet:true,p140Ace:306,p140Salt:44,p140Asp:932},{p140SE:1500,p140Sorb:5000},{p140SO:9.9,p140Sul:false}])assert(!hold140(q),JSON.stringify(check140(q).issues))
for(const q of [{p140Count10u1:1001},{p140Count10u5:101},{p140Count10u5:null},{p140Count11u1:1001},{p140Count11u5:101},{p140Count11u5:null},{p140Count12u1:101},{p140Count12u5:11},{p140Count12u5:null},{p140Absent13:false},{p140Absent14:false},{p140Absent15:false},{p140Absent16:false}])assert(hold140({...liquid,...q}),JSON.stringify(q))
for(const [i,v] of [11.5, 10, 14.5, 14.5, 7.5, 7, 7, 6, 8, 7.5, 10, 10, 4.5, 4.5, 7.5, 10, 11.2, 6, 6, 18, 7.5, 17, 6, 11.2, 6.5, 10, 15.4, 13.5, 12, 18.5, 10, 20, 14, 17, 10, 18.5, 10.5, 10, 6, 8.5, 12, 10, 11, 10, 7.5, 9, 9, 9, 10, 8, 10.5, 11.1, 10, 10, 10.5, 11, 10, 9, 13, 14, 9, 7.5, 10, 10, 16, 5, 16, 9, 19, 10, 10, 14].entries()){
 const q={p140Fruit:i+1,p140Ref:v,p140TSS:2*v,p140Orig:v,p140Special:true}
 assert(!hold140(q),String(i+1))
 assert(hold140({...q,p140TSS:2*v-.01}))
 assert(hold140({...q,p140Scope:false}))
}
}

console.log('140 Industrial pulp • limits, evidence and nutrition tests passed')

{
 const id=rows[139][13],p=c.PMSVTestingPlan.entries(id,'2026-12-18')
 assert(p.slice(0,2).every(t=>t.form.includes('pulp or purée')))
 assert.equal(p[3].unit,'cfu/g')
 assert.equal(p[10].unit,'cfu/ml')
 assert.equal(p[6].m,'Absent/25g')
 assert.equal(p[13].m,'Absent/25ml')
 assert(html.includes('For liquid samples select checkpoint 140'))
}

{
 const id=rows[140-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 140 ·'))
 assert(g.tableRows().length===rows[140-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,44)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p140\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [140,140-1,140]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==140,e.name)
 }
 form.elements=[]
 console.log('140 product fields verified',names.length)
}



const check141=o=>calc('Vegetable juice concentrate',{...sample,p141Panel:true,p141Label:true,p141Lab:true,p141Use:true,p141Id:true,serving:null,pack:null,protein:1,carb:17,fat:0,sat:0,trans:0,sugar:15,added:0,animal:false,chol:0,mufa:0,pufa:0,omega3:0,omega6:0,ethanol:0,fibre:1,organic:1,polyols:0,erythritol:0,kcal:77,p141SO:10,p141Sul:true,p141Tol:true,p141Trade:true,p141Doc:true,p141Basis:true,p141Map:true,p141Matrix:true,p141Ref:10,p141Orig:11,p141TSS:20,p141Cap:1000,p141Fill:900,p141Rigid:true,p141Count3u1:1000,p141Count3u2:100,p141Count3u3:100,p141Count3u4:100,p141Count3u5:100,p141Count4u1:1000,p141Count4u2:1000,p141Count4u3:100,p141Count4u4:100,p141Count4u5:100,p141Count5u1:100,p141Count5u2:10,p141Count5u3:10,p141Count5u4:10,p141Count5u5:10,p141Absent6:true,p141Absent7:true,p141Absent8:true,p141Absent9:true,p141RefProof:true,p141Water:true,p141MRL:true,p141End:true,p141CM:1,p141FM:30,p141Salt:0,p141Na:80,p141Ben:600,p141OBen:0,p141DBen:20,p141SO:1500,p141OSO:0,p141DSO:50,p141Sor:3000,p141OSor:0,p141DSor:100,p141Su:37500,p141OSu:0,p141DSu:1250,p141PD:300,p141OPD:0,p141DPD:10,p141DG:300,p141ODG:0,p141DDG:10,p141Pb:1,p141PbMax:1,p141Cu:5,p141CuMax:5,p141As:0.2,p141AsMax:0.2,p141Sn:150,p141SnMax:150,p141Cd:1.5,p141CdMax:1.5,p141Mel:2.5,p141Hg:1,p141Me:0.25,p141Sweet:true,p141LBen:20,...o}), hold141=o=>check141(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold141({}),JSON.stringify(check141({}).issues))
for(let x of [{p141Id:false},{p141Panel:false},{p141Lab:false},{p141Label:false},{p141Use:false},{kcal:254},{added:16},{sodium:null},{claim:true},{p141Tol:false},{p141Trade:false},{p141Doc:false},{p141Map:false},{p141Matrix:false},{p141Basis:false},{p141Ref:0},{p141Orig:20},{p141TSS:19.99},{p141Fill:899.99},{p141Cap:0},{p141Fill:1001},{p141Flex:true},{p141Sul:false},{p141Other:true},{unit:"ml"},{p141Mace:true},{p141Mix:true,p141Af:20,p141B1:10.1},{p141Stone:true,p141HC:5.01},{p141Apple:true,p141Pat:50.1},{p141Count3u1:1001},{p141Count3u5:101},{p141Count3u5:null},{p141Count4u1:1001},{p141Count4u5:101},{p141Count4u5:null},{p141Count5u1:101},{p141Count5u5:11},{p141Count5u5:null},{p141Absent6:false},{p141Absent7:false},{p141Absent8:false},{p141Absent9:false},{p141RefProof:false},{p141Water:false},{p141MRL:false},{p141End:false},{p141CM:0},{p141FM:.9},{p141Salt:.01},{p141Na:null},{p141Mush:true,p141AG:100.01},{p141Cass:true,p141Cy:10.1},{p141OBen:.001},{p141DBen:20.001},{p141Ben:null},{p141OSO:.001},{p141DSO:50.001},{p141SO:null},{p141OSor:.001},{p141DSor:100.001},{p141Sor:null},{p141OSu:.001},{p141DSu:1250.001},{p141Su:null},{p141OPD:.001},{p141DPD:10.001},{p141PD:null},{p141ODG:.001},{p141DDG:10.001},{p141DG:null},{p141Pb:1.001},{p141PbMax:999},{p141Cu:5.001},{p141CuMax:999},{p141As:0.201},{p141AsMax:999},{p141Sn:150.001},{p141SnMax:999},{p141Cd:1.501},{p141CdMax:999},{p141Mel:2.5001},{p141Hg:1.0001},{p141Me:0.2501},{p141Whey:true},{p141Whey:true,p141Milk:true,p141W:100.1},{p141Recon:true},{p141Sweet:false},{p141SO:1501,p141FM:40},{p141Ben:601,p141FM:40},{p141FM:29.99},{p141LBen:null},{p141Ben:0,p141Sor:0,p141SO:0}])assert(hold141(x),JSON.stringify(x))

for(const q of [{p141Rigid:false,p141Flex:true,p141Cap:null,p141Fill:null},{unit:"ml",density:1.1},{p141Mix:true,p141Af:20,p141B1:10,p141Mace:true,p141Saf:10,p141Stone:true,p141HC:5,p141Apple:true,p141Pat:50},{p141Cass:true,p141Cy:10,p141Mush:true,p141AG:100},{p141Salt:1,sodium:80+1000*22.99/58.44},{p141Ref:4.5,p141Orig:5,p141TSS:9},{p141Whey:true,p141Milk:true,p141W:100,p141Recon:true,p141Text:true},{p141SO:9.99,p141Sul:false,p141DSO:.333},{p141PbMax:2,p141Pb:2},{p141CdMax:.05,p141Cd:.05}])assert(!hold141(q),JSON.stringify(check141(q).issues))
assert(hold141({p141CdMax:.05,p141Cd:.051}))
assert(c.PMSVTestingPlan.entries(rows[140][13],'2026-12-18').slice(0,2).every(t=>t.form.includes('vegetable juice')))

console.log('141 Vegetable juice concentrate • limits, evidence and nutrition tests passed')

{
 const id=rows[141-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 141 ·'))
 assert(g.tableRows().length===rows[141-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,36)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p141\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [141,141-1,141]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==141,e.name)
 }
 form.elements=[]
 console.log('141 product fields verified',names.length)
}



const check142=o=>calc('Vegetable pulp concentrate',{...sample,p142Panel:true,p142Label:true,p142Lab:true,p142Use:true,p142Id:true,serving:null,pack:null,protein:1,carb:17,fat:0,sat:0,trans:0,sugar:15,added:0,animal:false,chol:0,mufa:0,pufa:0,omega3:0,omega6:0,ethanol:0,fibre:1,organic:1,polyols:0,erythritol:0,kcal:77,p142SO:10,p142Sul:true,p142Tol:true,p142Trade:true,p142Doc:true,p142Basis:true,p142Map:true,p142Matrix:true,p142Ref:10,p142Orig:11,p142TSS:20,p142Cap:1000,p142Fill:900,p142Rigid:true,p142Count3u1:1000,p142Count3u2:100,p142Count3u3:100,p142Count3u4:100,p142Count3u5:100,p142Count4u1:1000,p142Count4u2:1000,p142Count4u3:100,p142Count4u4:100,p142Count4u5:100,p142Count5u1:100,p142Count5u2:10,p142Count5u3:10,p142Count5u4:10,p142Count5u5:10,p142Absent6:true,p142Absent7:true,p142Absent8:true,p142Absent9:true,p142Count10u1:1000,p142Count10u2:100,p142Count10u3:100,p142Count10u4:100,p142Count10u5:100,p142Count11u1:1000,p142Count11u2:1000,p142Count11u3:100,p142Count11u4:100,p142Count11u5:100,p142Count12u1:100,p142Count12u2:10,p142Count12u3:10,p142Count12u4:10,p142Count12u5:10,p142Absent13:true,p142Absent14:true,p142Absent15:true,p142Absent16:true,p142RefProof:true,p142Water:true,p142MRL:true,p142End:true,p142CM:1,p142FM:30,p142Salt:0,p142Na:80,p142Pb:2.5,p142PbMax:2.5,p142Cd:1.5,p142CdMax:1.5,p142Solid:true,p142Classify:true,p142Fibre:true,p142Parent:true,p142Pulp:true,p142Cu:30,p142Mel:2.5,p142Hg:1,p142Me:0.25,p142Sn:250,p142As:1.1,p142Red:0,p142Ace:0,p142Asp:0,p142Blend962:0,p142Ben:3000,p142Blue:0,p142C3:0,p142Beta:0,p142Car:0,p142Chl:0,p142Dat:0,p142ED:0,p142Grape:0,p142Para:1000,p142Ind:0,p142Neo:0,p142P:0,p142PD:0,p142Poly:0,p142Est:0,p142Rib:0,p142Sac:0,p142Sor:1000,p142Ste:0,p142Su:0,p142SG:0,p142SO:300,p142Sun:0,p142OBen:0,p142DBen:100,p142LBen:100,p142OSor:0,p142DSor:100,p142LSor:100,p142OSO:0,p142DSO:100,p142LSO:100,p142OPara:0,p142DPara:100,p142LPara:100,...o}), hold142=o=>check142(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold142({}),JSON.stringify(check142({}).issues))
for(let x of [{p142Id:false},{p142Panel:false},{p142Lab:false},{p142Label:false},{p142Use:false},{kcal:254},{added:16},{sodium:null},{claim:true},{p142Tol:false},{p142Trade:false},{p142Doc:false},{p142Map:false},{p142Matrix:false},{p142Basis:false},{p142Ref:0},{p142Orig:20},{p142TSS:19.99},{p142Fill:899.99},{p142Cap:0},{p142Fill:1001},{p142Flex:true},{p142Sul:false},{p142Other:true},{unit:"ml"},{p142Mace:true},{p142Mix:true,p142Af:20,p142B1:10.1},{p142Stone:true,p142HC:5.01},{p142Apple:true,p142Pat:50.1},{p142Count3u1:1001},{p142Count3u5:101},{p142Count3u5:null},{p142Count4u1:1001},{p142Count4u5:101},{p142Count4u5:null},{p142Count5u1:101},{p142Count5u5:11},{p142Count5u5:null},{p142Absent6:false},{p142Absent7:false},{p142Absent8:false},{p142Absent9:false},{p142RefProof:false},{p142Water:false},{p142MRL:false},{p142End:false},{p142CM:0},{p142FM:.9},{p142Salt:.01},{p142Na:null},{p142Mush:true,p142AG:100.01},{p142Cass:true,p142Cy:10.1},{p142Pb:2.501},{p142PbMax:999},{p142Cd:1.501},{p142CdMax:999},{p142Mel:2.5001},{p142Hg:1.0001},{p142Me:0.2501},{p142Sn:250.0001},{p142As:1.1001},{p142Red:100.0001},{p142Ace:350.0001},{p142Asp:1000.0001},{p142Blend962:350.0001},{p142Ben:3000.0001},{p142Blue:100.0001},{p142C3:50000.0001},{p142Beta:1000.0001},{p142Car:50.0001},{p142Chl:100.0001},{p142Dat:2500.0001},{p142ED:80.0001},{p142Grape:100.0001},{p142Para:1000.0001},{p142Ind:100.0001},{p142Neo:33.0001},{p142P:2200.0001},{p142PD:50.0001},{p142Poly:3000.0001},{p142Est:5000.0001},{p142Rib:300.0001},{p142Sac:200.0001},{p142Sor:1000.0001},{p142Ste:165.0001},{p142Su:400.0001},{p142SG:5000.0001},{p142SO:300.0001},{p142Sun:50.0001},{p142OBen:101},{p142DBen:100.1},{p142LBen:null},{p142OSor:101},{p142DSor:100.1},{p142LSor:null},{p142OSO:101},{p142DSO:100.1},{p142LSO:null},{p142OPara:101},{p142DPara:100.1},{p142LPara:null},{p142Solid:false},{p142Liquid:true},{p142Pulp:false},{p142Pure:true},{p142Classify:false},{p142Parent:false},{p142Fibre:false},{p142Sauce:true},{p142Cu:30.01},{p142Tom:true},{p142Tom:true,p142TomSol:20,p142Cu:20.1},{p142Brown:true,p142SO:50.01},{p142Ace:1},{p142Sweet:true,p142Blend962:44,p142Ace:307},{p142Sweet:true,p142Blend962:44,p142Asp:932.01}])assert(hold142(x),JSON.stringify(x))

{
const liquid={p142Solid:false,p142Liquid:true},pure={p142Pulp:false,p142Pure:true,p142Ben:1000,p142SO:500,p142Energy:true,p142Sweet:true}
for(const q of [{p142Rigid:false,p142Flex:true,p142Cap:null,p142Fill:null},{unit:"ml",density:1.1},{p142Mix:true,p142Af:20,p142B1:10,p142Mace:true,p142Saf:10,p142Stone:true,p142HC:5,p142Apple:true,p142Pat:50},{p142Cass:true,p142Cy:10,p142Mush:true,p142AG:100},{p142Salt:1,sodium:80+1000*22.99/58.44},{p142Ref:4.5,p142Orig:5,p142TSS:9},liquid,pure,{p142Tom:true,p142TomSol:20,p142Cu:20},{p142Brown:true,p142SO:50},{p142Sweet:true,p142Ace:306,p142Asp:932,p142Blend962:44},{...pure,p142P:2200,p142Potato:true,p142Grape:100,p142Restore:true,p142Ste:330,p142ED:250}])assert(!hold142(q),JSON.stringify(check142(q).issues))
for(const q of [{p142Count10u1:1001},{p142Count10u5:101},{p142Count10u5:null},{p142Count11u1:1001},{p142Count11u5:101},{p142Count11u5:null},{p142Count12u1:101},{p142Count12u5:11},{p142Count12u5:null},{p142Absent13:false},{p142Absent14:false},{p142Absent15:false},{p142Absent16:false}])assert(hold142({...liquid,...q}))
for(const q of [{p142Energy:false},{p142P:1},{p142Grape:1},{p142Brown:true},{p142Red:0.0001},{p142Ace:1000.0001},{p142Asp:1000.0001},{p142Blend962:0.0001},{p142Ben:1000.0001},{p142Blue:0.0001},{p142C3:50000.0001},{p142Beta:1000.0001},{p142Car:50.0001},{p142Chl:100.0001},{p142Dat:0.0001},{p142ED:250.0001},{p142Grape:100.0001},{p142Para:1000.0001},{p142Ind:0.0001},{p142Neo:33.0001},{p142P:2200.0001},{p142PD:10.0001},{p142Poly:0.0001},{p142Est:0.0001},{p142Rib:0.0001},{p142Sac:160.0001},{p142Sor:1000.0001},{p142Ste:330.0001},{p142Su:0.0001},{p142SG:0.0001},{p142SO:500.0001},{p142Sun:0.0001}])assert(hold142({...pure,...q}),JSON.stringify(q))
assert(html.includes('Pulp only • 4.2.2.6'))
}

console.log('142 Vegetable pulp concentrate • limits, evidence and nutrition tests passed')

{
 const id=rows[142-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 142 ·'))
 assert(g.tableRows().length===rows[142-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,44)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p142\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [142,142-1,142]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==142,e.name)
 }
 form.elements=[]
 console.log('142 product fields verified',names.length)
}



const check143=o=>calc('Frozen comminuted meat',{...sample,p143Panel:true,p143Label:true,p143Lab:true,p143Use:true,p143Id:true,p143SO:0,p143Tol:true,p143Cu:30,p143As:1.1,p143Cd:1.5,p143Hg:1,p143Me:0.25,p143Mel:2.5,p143Pb:2.5,p143V45:0.001,p143V46:0.0003,p143V47:0.001,p143V48:0.001,p143V49:0.001,p143V50:0.001,p143V51:0.001,p143V52:0.001,p143V53:0.001,p143V54:0.001,p143V55:0.001,p143V56:0.001,p143V57:0.001,p143V58:0.001,p143Blue:0,p143BHA:0,p143BHT:0,p143TB:0,p143PG:0,p143Ery:0,p143Grape:0,p143Nit:0,p143Phos:0,p143Poly:0,p143Rib:0,p143Alg:0,p143Sor:0,p143Dia:0,p143Toc:0,p143Sun:0,p143Oil:0,protein:15,fat:10,carb:4,sugar:2,added:1,sat:2,trans:0,animal:true,chol:40,mufa:2,pufa:2,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,sodium:400,kcal:166,p143Mo:70,p143Water:30,p143Meat:50,p143Lean:25,p143MRM:20,p143PM:0,p143Binder:3.5,p143Soy:2,p143Temp:-18,p143Transit:-18,p143Camp:true,p143Overlap:true,p143Process:true,p143Sn:250,p143Salt:0,p143OtherNa:400,p143OtherFat:true,p143SoyLabel:true,p143NV:true,p143Cook:true,p143Map:true,p143Vet:true,p143Matrix:true,p143AddDoc:true,"p143Semi": true, "p143Cooked": false, "p143Core": 60, "p143AP1": 100000, "p143AP2": 100000, "p143AP3": 10000, "p143AP4": 10000, "p143AP5": 10000, "p143YM1": 100, "p143YM2": 100, "p143YM3": 10, "p143YM4": 10, "p143YM5": 10, "p143EC1": 100, "p143EC2": 100, "p143EC3": 10, "p143EC4": 10, "p143EC5": 10, "p143ST1": 100, "p143ST2": 100, "p143ST3": 10, "p143ST4": 10, "p143ST5": 10, "p143OKSal": true, "p143OKCampy": true,...o}), hold143=o=>check143(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold143({}),JSON.stringify(check143({}).issues))
for(let x of [{p143Id:false},{p143Panel:false},{p143Lab:false},{p143Label:false},{p143Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p143SO:10},{p143Tol:false},{p143Other:true},{p143LS:true,p143Proof:true,sodium:121},{p143Free:true,p143Proof:true},{p143FH:true,p143Proof:true},{p143FS:true},{p143Cu:30.0001},{p143As:1.1001},{p143Cd:1.5001},{p143Hg:1.0001},{p143Me:0.2501},{p143Mel:2.5001},{p143Pb:2.5001},{p143V45:0.0011},{p143V46:0.00039999999999999996},{p143V47:0.0011},{p143V48:0.0011},{p143V49:0.0011},{p143V50:0.0011},{p143V51:0.0011},{p143V52:0.0011},{p143V53:0.0011},{p143V54:0.0011},{p143V55:0.0011},{p143V56:0.0011},{p143V57:0.0011},{p143V58:0.0011},{p143Blue:200.0001},{p143BHA:200.0001},{p143BHT:100.0001},{p143TB:100.0001},{p143PG:200.0001},{p143Ery:30.0001},{p143Grape:5000.0001},{p143Nit:80.0001},{p143Phos:2200.0001},{p143Poly:5000.0001},{p143Rib:1000.0001},{p143Alg:3000.0001},{p143Sor:1500.0001},{p143Dia:1000.0001},{p143Toc:500.0001},{p143Sun:200.0001},{p143Oil:950.0001},{p143Omit:true},{p143Named:true,p143Sn:50,p143Nit:80},{p143Overlap:false},{p143Outside:true},{p143RTE:true},{p143Core:75},{p143Process:false},{p143Transit:-17.99},{p143Transit:null},{p143Camp:false},{p143Mo:70.01},{p143Water:30.01},{p143Meat:49.99},{p143Lean:24.99},{p143MRM:20.01},{p143PM:1},{p143PM:81,p143Poultry:true,p143Ser:true},{p143Poultry:true},{p143Pork:true},{p143OtherFat:false},{p143Binder:3.51},{p143Soy:2.01},{p143SoyLabel:false},{p143NV:false},{p143Artificial:true},{p143Cook:false},{p143Map:false},{p143Semi:false},{p143Cooked:true},{p143Temp:-17.99},{p143Temp:null},{p143Temp:-274},{p143Vet:false},{p143Matrix:false},{p143Banned:true},{p143Sn:250.1},{p143Salt:1},{p143AddDoc:false},{p143Nit:1},{p143Phos:1},{p143Blue:101,p143Deco:true,p143Glaze:true},{p143BHA:101,p143PG:100},{p143BHT:1},{p143FatAdd:true,trans:.201},{p143Mace:true},{p143Oil:1},{p143Sun:101},{p143Blue:1},{p143LowClaim:true,p143Proof:true},{p143ExtraLean:true,p143Proof:true}])assert(hold143(x),JSON.stringify(x))

{
const routes=[{"p143Semi": true, "p143Cooked": false, "p143Core": 60, "p143AP1": 100000, "p143AP2": 100000, "p143AP3": 10000, "p143AP4": 10000, "p143AP5": 10000, "p143YM1": 100, "p143YM2": 100, "p143YM3": 10, "p143YM4": 10, "p143YM5": 10, "p143EC1": 100, "p143EC2": 100, "p143EC3": 10, "p143EC4": 10, "p143EC5": 10, "p143ST1": 100, "p143ST2": 100, "p143ST3": 10, "p143ST4": 10, "p143ST5": 10, "p143OKSal": true, "p143OKCampy": true}, {"p143Semi": false, "p143Cooked": true, "p143Core": 75, "p143AP1": 10000, "p143AP2": 10000, "p143AP3": 1000, "p143AP4": 1000, "p143AP5": 1000, "p143YM1": 100, "p143YM2": 10, "p143YM3": 10, "p143YM4": 10, "p143YM5": 10, "p143EC1": 100, "p143EC2": 100, "p143EC3": 10, "p143EC4": 10, "p143EC5": 10, "p143ST1": 100, "p143ST2": 10, "p143ST3": 10, "p143ST4": 10, "p143ST5": 10, "p143OKSal": true, "p143OKList": true, "p143SR1": 1000, "p143SR2": 100, "p143SR3": 100, "p143SR4": 100, "p143SR5": 100, "p143OKCampy": true}],challenges=[[{"p143AP1": 100001}, {"p143AP5": 10001}, {"p143AP5": null}, {"p143YM1": 101}, {"p143YM5": 11}, {"p143YM5": null}, {"p143EC1": 101}, {"p143EC5": 11}, {"p143EC5": null}, {"p143ST1": 101}, {"p143ST5": 11}, {"p143ST5": null}, {"p143OKSal": false}, {"p143OKCampy": false}], [{"p143AP1": 10001}, {"p143AP5": 1001}, {"p143AP5": null}, {"p143YM1": 101}, {"p143YM5": 11}, {"p143YM5": null}, {"p143EC1": 101}, {"p143EC5": 11}, {"p143EC5": null}, {"p143ST1": 101}, {"p143ST5": 11}, {"p143ST5": null}, {"p143OKSal": false}, {"p143OKList": false}, {"p143SR1": 1001}, {"p143SR5": 101}, {"p143SR5": null}, {"p143OKCampy": false}]]
for(const [i,q] of routes.entries()){
 assert(!hold143(q),JSON.stringify(check143(q).issues))
 if(i===0){
  assert(check143({...q,p143AP1:100001}).issues.some(s=>s.includes("5A hygiene review only")))
  assert(check143({...q,p143OKSal:false}).issues.some(s=>s.includes("5B lot safety")))
 }
 for(const z of challenges[i])assert(hold143({...q,...z}),JSON.stringify(z))
}
const z=fat=>({fat,kcal:76+9*fat,p143Water:40-fat,p143Mo:Math.min(70,80-fat),sat:1,mufa:.5,pufa:.5,p143Proof:true})
for(const [k,max] of [['p143OtherFat',25],['p143Bird',15],['p143Pork',30],['p143LowClaim',3],['p143LowProduct',10],['p143ExtraLean',4.99]]){
 const q={p143OtherFat:!['p143Bird','p143Pork'].includes(k),[k]:true}
 assert(!hold143({...q,...z(max)}),k)
 assert(hold143({...q,...z(max+.01)}),k)
}
const named={...routes[1],p143Named:true,p143Nit:80,p143Sn:50,p143Phos:1320,p143TP:3520,p143Hum:true,p143Ery:15,p143ColourLoss:true}
const spice={p143Mace:true,p143Spice:true,p143Af:20,p143B1:10,p143IA:30,p143IB:15,p143Saf:10}
const cold={p143Surface:true,p143Oil:950,p143Blue:100,p143Deco:true,p143Sun:100}
for(const q of [named,spice,cold,{...routes[1],p143Blue:200,p143Deco:true,p143Sun:200},{p143Temp:-20,p143Transit:-22},{p143Outside:true,p143Overlap:false},{p143LS:true,p143Proof:true,sodium:120,p143OtherNa:120},{...named,p143Tinplate:true,p143Sn:200},{...named,p143Tinplate:true,p143Chop:true,p143Sn:250},{p143Poultry:true,p143Ser:true,p143PM:100,p143MRM:0,p143Bird:true,p143OtherFat:false},{p143Binder:3.51,p143Imitation:true},{p143BHA:100,p143PG:100},{p143FatAdd:true,trans:.2},{p143Blue:100,p143Deco:true,p143Glaze:true},{p143Phos:2200,p143TP:3000}])assert(!hold143(q),JSON.stringify(check143(q).issues))
for(const q of [{...routes[1],p143Core:74.99},{...routes[1],p143Core:null},{...named,p143Dia:1},{...named,p143TP:3521},{...named,p143Phos:1321},{...named,p143Sn:51},{...named,p143Tinplate:true,p143Sn:201},{...named,p143Ery:16},{...named,p143PG:1},{...named,p143Nit:80.01},{...spice,p143Af:21},{...spice,p143IB:16},{...spice,p143Saf:11},{...cold,p143Surface:false},{p143LS:true,p143Proof:true,sodium:120.01,p143OtherNa:120.01}])assert(hold143(q),JSON.stringify(q))
}

console.log('143 Frozen comminuted meat • limits, evidence and nutrition tests passed')

{
 const id=rows[143-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 143 ·'))
 assert(g.tableRows().length===rows[143-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,59)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p143\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [143,143-1,143]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==143,e.name)
 }
 form.elements=[]
 console.log('143 product fields verified',names.length)
}



const check144=o=>calc('Heat treated whole cuts',{...sample,p144Panel:true,p144Label:true,p144Lab:true,p144Use:true,p144Id:true,p144SO:0,p144Tol:true,p144Cu:30,p144As:1.1,p144Cd:1.5,p144Hg:1,p144Me:0.25,p144Mel:2.5,p144Pb:2.5,p144V45:0.001,p144V46:0.0003,p144V47:0.001,p144V48:0.001,p144V49:0.001,p144V50:0.001,p144V51:0.001,p144V52:0.001,p144V53:0.001,p144V54:0.001,p144V55:0.001,p144V56:0.001,p144V57:0.001,p144V58:0.001,p144Nisin:0,p144Nit:0,p144Phos:0,p144Sac:0,p144Suc:0,p144Toc:0,p144Poly:0,p144BHA:0,p144BHT:0,p144TB:0,p144PG:0,protein:15,fat:10,carb:4,sugar:2,added:1,sat:2,trans:0,animal:true,chol:40,mufa:2,pufa:2,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,sodium:400,kcal:166,p144Cut:true,p144Temp:4,p144Transit:4,p144Origin:true,p144Camp:true,p144Process:true,p144Sn:250,p144Salt:0,p144OtherNa:400,p144NV:true,p144Cook:true,p144Map:true,p144Vet:true,p144Matrix:true,p144AddDoc:true,"p144Semi": true, "p144Cooked": false, "p144Core": 60, "p144Ret": false, "p144Chill": true, "p144Seal": false, "p144Fzero": false, "p144AP1": 100000, "p144AP2": 100000, "p144AP3": 10000, "p144AP4": 10000, "p144AP5": 10000, "p144YM1": 100, "p144YM2": 100, "p144YM3": 10, "p144YM4": 10, "p144YM5": 10, "p144EC1": 100, "p144EC2": 100, "p144EC3": 10, "p144EC4": 10, "p144EC5": 10, "p144ST1": 100, "p144ST2": 100, "p144ST3": 10, "p144ST4": 10, "p144ST5": 10, "p144OKSal": true, "p144OKCampy": true,...o}), hold144=o=>check144(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold144({}),JSON.stringify(check144({}).issues))
for(let x of [{p144Id:false},{p144Panel:false},{p144Lab:false},{p144Label:false},{p144Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p144SO:10},{p144Tol:false},{p144Other:true},{p144LS:true,p144Proof:true,sodium:121},{p144Free:true,p144Proof:true},{p144FH:true,p144Proof:true},{p144FS:true},{p144Cu:30.0001},{p144As:1.1001},{p144Cd:1.5001},{p144Hg:1.0001},{p144Me:0.2501},{p144Mel:2.5001},{p144Pb:2.5001},{p144V45:0.0011},{p144V46:0.00039999999999999996},{p144V47:0.0011},{p144V48:0.0011},{p144V49:0.0011},{p144V50:0.0011},{p144V51:0.0011},{p144V52:0.0011},{p144V53:0.0011},{p144V54:0.0011},{p144V55:0.0011},{p144V56:0.0011},{p144V57:0.0011},{p144V58:0.0011},{p144Nisin:25.0001},{p144Nit:80.0001},{p144Phos:2200.0001},{p144Sac:500.0001},{p144Suc:5000.0001},{p144Toc:500.0001},{p144Poly:5000.0001},{p144BHA:200.0001},{p144BHT:100.0001},{p144TB:100.0001},{p144PG:200.0001},{p144Omit:true},{p144Process:false},{p144Origin:false},{p144Conflict:true},{p144GM:true},{p144RTE:true},{p144Core:75},{p144Core:null},{p144Semi:false},{p144Cooked:true},{p144Cook:false},{p144Map:false},{p144Camp:false},{p144Temp:4.01},{p144Transit:4.01},{p144Transit:null},{p144Chill:false},{p144Frozen:true},{p144Vet:false},{p144Banned:true},{p144Matrix:false},{p144Sn:250.01},{p144Salt:1},{p144OtherNa:null},{p144Poultry:true},{p144NV:false},{p144AddDoc:false},{p144BHA:101,p144PG:100},{p144BHT:1},{p144FatAdd:true,trans:.201},{p144Mace:true},{p144LowClaim:true,p144Proof:true},{p144Cut:false},{p144Colour:true},{p144Flavour:true},{p144Tender:true},{p144Sac:1},{p144Nit:1},{p144Nisin:1,p144Can:true},{p144Corn:true}])assert(hold144(x),JSON.stringify(x))

{
const routes=[{"p144Semi": true, "p144Cooked": false, "p144Core": 60, "p144Ret": false, "p144Chill": true, "p144Seal": false, "p144Fzero": false, "p144AP1": 100000, "p144AP2": 100000, "p144AP3": 10000, "p144AP4": 10000, "p144AP5": 10000, "p144YM1": 100, "p144YM2": 100, "p144YM3": 10, "p144YM4": 10, "p144YM5": 10, "p144EC1": 100, "p144EC2": 100, "p144EC3": 10, "p144EC4": 10, "p144EC5": 10, "p144ST1": 100, "p144ST2": 100, "p144ST3": 10, "p144ST4": 10, "p144ST5": 10, "p144OKSal": true, "p144OKCampy": true}, {"p144Semi": false, "p144Cooked": true, "p144Core": 95, "p144Ret": false, "p144Chill": true, "p144Seal": false, "p144Fzero": false, "p144AP1": 10000, "p144AP2": 10000, "p144AP3": 1000, "p144AP4": 1000, "p144AP5": 1000, "p144YM1": 100, "p144YM2": 10, "p144YM3": 10, "p144YM4": 10, "p144YM5": 10, "p144EC1": 100, "p144EC2": 100, "p144EC3": 10, "p144EC4": 10, "p144EC5": 10, "p144ST1": 100, "p144ST2": 10, "p144ST3": 10, "p144ST4": 10, "p144ST5": 10, "p144OKSal": true, "p144OKList": true, "p144SR1": 1000, "p144SR2": 100, "p144SR3": 100, "p144SR4": 100, "p144SR5": 100, "p144OKCampy": true}, {"p144Semi": false, "p144Cooked": false, "p144Core": 95, "p144Ret": true, "p144Chill": false, "p144Seal": true, "p144Fzero": true, "p144OKECR": true, "p144OKSTR": true, "p144OKSal": true, "p144OKList": true, "p144OKSRR": true, "p144OKBot": true, "p144OKCampy": true}],challenges=[[{"p144AP1": 100001}, {"p144AP5": 10001}, {"p144AP5": null}, {"p144YM1": 101}, {"p144YM5": 11}, {"p144YM5": null}, {"p144EC1": 101}, {"p144EC5": 11}, {"p144EC5": null}, {"p144ST1": 101}, {"p144ST5": 11}, {"p144ST5": null}, {"p144OKSal": false}, {"p144OKCampy": false}], [{"p144AP1": 10001}, {"p144AP5": 1001}, {"p144AP5": null}, {"p144YM1": 101}, {"p144YM5": 11}, {"p144YM5": null}, {"p144EC1": 101}, {"p144EC5": 11}, {"p144EC5": null}, {"p144ST1": 101}, {"p144ST5": 11}, {"p144ST5": null}, {"p144OKSal": false}, {"p144OKList": false}, {"p144SR1": 1001}, {"p144SR5": 101}, {"p144SR5": null}, {"p144OKCampy": false}], [{"p144OKECR": false}, {"p144OKSTR": false}, {"p144OKSal": false}, {"p144OKList": false}, {"p144OKSRR": false}, {"p144OKBot": false}, {"p144OKCampy": false}]]
for(const [i,q] of routes.entries()){
 assert(!hold144(q),JSON.stringify(check144(q).issues))
 if(i===0){
  assert(check144({...q,p144AP1:100001}).issues.some(s=>s.includes("5A hygiene review only")))
  assert(check144({...q,p144OKSal:false}).issues.some(s=>s.includes("5B lot safety")))
 }
 for(const z of challenges[i])assert(hold144({...q,...z}),JSON.stringify(z))
}
const z=fat=>({fat,kcal:76+9*fat,p144Water:40-fat,p144Mo:Math.min(70,80-fat),sat:1,mufa:.5,pufa:.5,p144Proof:true})
const spice={p144Mace:true,p144Spice:true,p144Af:20,p144B1:10,p144IA:30,p144IB:15,p144Saf:10}
const frost={p144Chill:false,p144Frozen:true,p144Temp:-18,p144Transit:-18}
for(const q of [spice,frost,{...z(3),p144LowClaim:true},{p144FatAdd:true,trans:.2},{p144Poultry:true,p144Ser:true},{p144LS:true,p144Proof:true,sodium:120,p144OtherNa:120},{p144BHA:100,p144PG:100},{...routes[1],p144Core:75}]) assert(!hold144(q),JSON.stringify(check144(q).issues))
for(const q of [{...frost,p144Temp:-17.99},{...frost,p144Transit:-17.99},{...routes[1],p144Core:74.99},{...routes[2],p144Fzero:false},{...routes[2],p144Seal:false},{...routes[2],p144Chill:true},{...spice,p144Saf:10.01},{...spice,p144Af:20.01},{...spice,p144IB:15.01},{...z(3.01),p144LowClaim:true},{p144LS:true,p144Proof:true,sodium:120.01,p144OtherNa:120.01}])assert(hold144(q),JSON.stringify(q))
const ham={...routes[1],p144Special:true,p144Nit:80,p144Sn:50}
for(const q of [ham,{...ham,p144Tinplate:true,p144Sn:200},{p144Sac:500,p144Warning:true},{p144Nisin:25},{p144Phos:2200},{p144BHT:100,p144Dry:true}])assert(!hold144(q),JSON.stringify(check144(q).issues))
for(const q of [{...ham,p144Nisin:1},{...ham,p144Sn:51},{...ham,p144Tinplate:true,p144Sn:201},{...ham,p144Suc:1},{...routes[2],p144Nisin:1}])assert(hold144(q),JSON.stringify(q))
}

console.log('144 Heat treated whole cuts • limits, evidence and nutrition tests passed')

{
 const id=rows[144-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 144 ·'))
 assert(g.tableRows().length===rows[144-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,59)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p144\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [144,144-1,144]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==144,e.name)
 }
 form.elements=[]
 console.log('144 product fields verified',names.length)
}



const check145=o=>calc('Frozen whole cuts',{...sample,p145Panel:true,p145Label:true,p145Lab:true,p145Use:true,p145Id:true,p145SO:0,p145Tol:true,p145Cu:30,p145As:1.1,p145Cd:1.5,p145Hg:1,p145Me:0.25,p145Mel:2.5,p145Pb:2.5,p145V54:0.001,p145V55:0.0003,p145V56:0.001,p145V57:0.001,p145V58:0.001,p145V59:0.001,p145V60:0.001,p145V61:0.001,p145V62:0.001,p145V63:0.001,p145V64:0.001,p145V65:0.001,p145V66:0.001,p145V67:0.001,p145Phos:0,p145Oil:0,p145Poly:0,p145BHA:0,p145BHT:0,p145TB:0,p145PG:0,p145Blue:0,p145Beta:0,p145Ery:0,p145Green:0,p145Rib:0,p145Sun:0,protein:15,fat:10,carb:4,sugar:2,added:1,sat:2,trans:0,animal:true,chol:40,mufa:2,pufa:2,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,sodium:400,kcal:166,p145Temp:-18,p145Transit:-18,p145Origin:true,p145Camp:true,p145Cut:true,p145Class:true,p145Process:true,p145Sn:250,p145Salt:0,p145OtherNa:400,p145NV:true,p145Cook:true,p145Map:true,p145Vet:true,p145Matrix:true,p145AddDoc:true,"p145Plain": false, "p145Mar": true, "p145Semi": false, "p145Cooked": false, "p145Core": null, "p145Pork": false, "p145Centre": -18, "p145Months": 10, "p145Mo": 70, "p145Bone": false, "p145Pb": 0.1, "p145Absorb": true, "p145Initial": 100, "p145Final": 125, "p145Pickup": 25, "p145Share": 20, "p145AP1": 5000000, "p145AP2": 5000000, "p145AP3": 500000, "p145AP4": 500000, "p145AP5": 500000, "p145YM1": 50000, "p145YM2": 50000, "p145YM3": 10000, "p145YM4": 10000, "p145YM5": 10000, "p145EC1": 1000, "p145EC2": 1000, "p145EC3": 100, "p145EC4": 100, "p145EC5": 100, "p145ST1": 1000, "p145ST2": 1000, "p145ST3": 100, "p145ST4": 100, "p145ST5": 100, "p145OKSal": true,...o}), hold145=o=>check145(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold145({}),JSON.stringify(check145({}).issues))
for(let x of [{p145Id:false},{p145Panel:false},{p145Lab:false},{p145Label:false},{p145Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p145SO:10},{p145Tol:false},{p145Other:true},{p145LS:true,p145Proof:true,sodium:121},{p145Free:true,p145Proof:true},{p145FH:true,p145Proof:true},{p145FS:true},{p145Cu:30.0001},{p145As:1.1001},{p145Cd:1.5001},{p145Hg:1.0001},{p145Me:0.2501},{p145Mel:2.5001},{p145Pb:2.5001},{p145V54:0.0011},{p145V55:0.00039999999999999996},{p145V56:0.0011},{p145V57:0.0011},{p145V58:0.0011},{p145V59:0.0011},{p145V60:0.0011},{p145V61:0.0011},{p145V62:0.0011},{p145V63:0.0011},{p145V64:0.0011},{p145V65:0.0011},{p145V66:0.0011},{p145V67:0.0011},{p145Phos:2200.0001},{p145Oil:950.0001},{p145Poly:5000.0001},{p145BHA:200.0001},{p145BHT:100.0001},{p145TB:100.0001},{p145PG:200.0001},{p145Blue:100.0001},{p145Beta:5000.0001},{p145Ery:30.0001},{p145Green:100.0001},{p145Rib:300.0001},{p145Sun:100.0001},{p145Omit:true},{p145Process:false},{p145Origin:false},{p145Conflict:true},{p145GM:true},{p145RTE:true},{p145Core:75},{p145Core:0},{p145Semi:true},{p145Cooked:true},{p145Cook:false},{p145Map:false},{p145Temp:-17.99},{p145Transit:-17.99},{p145Transit:null},{p145Mar:false},{p145Vet:false},{p145Banned:true},{p145Matrix:false},{p145Sn:250.01},{p145Salt:1},{p145OtherNa:null},{p145Poultry:true},{p145NV:false},{p145AddDoc:false},{p145BHA:101,p145PG:100},{p145BHT:1},{p145FatAdd:true,trans:.201},{p145Mace:true},{p145LowClaim:true,p145Proof:true},{p145Pickup:20},{p145Share:25},{p145Initial:0},{p145Final:99},{p145Absorb:false},{p145Class:false},{p145Oil:1},{p145Blue:1},{p145Unlisted:true}])assert(hold145(x),JSON.stringify(x))

{
const routes=[{"p145Plain": true, "p145Mar": false, "p145Semi": false, "p145Cooked": false, "p145Core": null, "p145Pork": true, "p145Centre": -18, "p145Months": 10, "p145Mo": 70, "p145Bone": false, "p145Pb": 0.1, "p145Absorb": false, "p145Initial": 100, "p145Final": 125, "p145Pickup": 25, "p145Share": 20, "protein": 20, "fat": 5, "kcal": 125, "carb": 0, "sugar": 0, "added": 0, "sat": 1, "mufa": 1, "pufa": 1, "p145OtherNa": 80, "sodium": 80, "p145AP1": 5000000, "p145AP2": 5000000, "p145AP3": 100000, "p145AP4": 100000, "p145AP5": 100000, "p145YM1": 10000, "p145YM2": 10000, "p145YM3": 1000, "p145YM4": 1000, "p145YM5": 1000, "p145EC1": 100, "p145EC2": 100, "p145EC3": 10, "p145EC4": 10, "p145EC5": 10, "p145ST1": 100, "p145ST2": 100, "p145ST3": 10, "p145ST4": 10, "p145ST5": 10, "p145OKSal": true}, {"p145Plain": false, "p145Mar": true, "p145Semi": false, "p145Cooked": false, "p145Core": null, "p145Pork": false, "p145Centre": -18, "p145Months": 10, "p145Mo": 70, "p145Bone": false, "p145Pb": 0.1, "p145Absorb": true, "p145Initial": 100, "p145Final": 125, "p145Pickup": 25, "p145Share": 20, "p145AP1": 5000000, "p145AP2": 5000000, "p145AP3": 500000, "p145AP4": 500000, "p145AP5": 500000, "p145YM1": 50000, "p145YM2": 50000, "p145YM3": 10000, "p145YM4": 10000, "p145YM5": 10000, "p145EC1": 1000, "p145EC2": 1000, "p145EC3": 100, "p145EC4": 100, "p145EC5": 100, "p145ST1": 1000, "p145ST2": 1000, "p145ST3": 100, "p145ST4": 100, "p145ST5": 100, "p145OKSal": true}, {"p145Plain": false, "p145Mar": false, "p145Semi": true, "p145Cooked": false, "p145Core": 60, "p145Pork": false, "p145Centre": -18, "p145Months": 10, "p145Mo": 70, "p145Bone": false, "p145Pb": 0.1, "p145Absorb": false, "p145Initial": 100, "p145Final": 125, "p145Pickup": 25, "p145Share": 20, "p145AP1": 100000, "p145AP2": 100000, "p145AP3": 10000, "p145AP4": 10000, "p145AP5": 10000, "p145YM1": 100, "p145YM2": 100, "p145YM3": 10, "p145YM4": 10, "p145YM5": 10, "p145EC1": 100, "p145EC2": 100, "p145EC3": 10, "p145EC4": 10, "p145EC5": 10, "p145ST1": 100, "p145ST2": 100, "p145ST3": 10, "p145ST4": 10, "p145ST5": 10, "p145OKSal": true, "p145OKCampy": true}, {"p145Plain": false, "p145Mar": false, "p145Semi": false, "p145Cooked": true, "p145Core": 75, "p145Pork": false, "p145Centre": -18, "p145Months": 10, "p145Mo": 70, "p145Bone": false, "p145Pb": 0.1, "p145Absorb": false, "p145Initial": 100, "p145Final": 125, "p145Pickup": 25, "p145Share": 20, "p145AP1": 10000, "p145AP2": 10000, "p145AP3": 1000, "p145AP4": 1000, "p145AP5": 1000, "p145YM1": 100, "p145YM2": 10, "p145YM3": 10, "p145YM4": 10, "p145YM5": 10, "p145EC1": 100, "p145EC2": 100, "p145EC3": 10, "p145EC4": 10, "p145EC5": 10, "p145ST1": 100, "p145ST2": 10, "p145ST3": 10, "p145ST4": 10, "p145ST5": 10, "p145OKSal": true, "p145OKList": true, "p145SR1": 1000, "p145SR2": 100, "p145SR3": 100, "p145SR4": 100, "p145SR5": 100, "p145OKCampy": true}],challenges=[[{"p145AP1": 5000001}, {"p145AP5": 100001}, {"p145AP5": null}, {"p145YM1": 10001}, {"p145YM5": 1001}, {"p145YM5": null}, {"p145EC1": 101}, {"p145EC5": 11}, {"p145EC5": null}, {"p145ST1": 101}, {"p145ST5": 11}, {"p145ST5": null}, {"p145OKSal": false}], [{"p145AP1": 5000001}, {"p145AP5": 500001}, {"p145AP5": null}, {"p145YM1": 50001}, {"p145YM5": 10001}, {"p145YM5": null}, {"p145EC1": 1001}, {"p145EC5": 101}, {"p145EC5": null}, {"p145ST1": 1001}, {"p145ST5": 101}, {"p145ST5": null}, {"p145OKSal": false}], [{"p145AP1": 100001}, {"p145AP5": 10001}, {"p145AP5": null}, {"p145YM1": 101}, {"p145YM5": 11}, {"p145YM5": null}, {"p145EC1": 101}, {"p145EC5": 11}, {"p145EC5": null}, {"p145ST1": 101}, {"p145ST5": 11}, {"p145ST5": null}, {"p145OKSal": false}, {"p145OKCampy": false}], [{"p145AP1": 10001}, {"p145AP5": 1001}, {"p145AP5": null}, {"p145YM1": 101}, {"p145YM5": 11}, {"p145YM5": null}, {"p145EC1": 101}, {"p145EC5": 11}, {"p145EC5": null}, {"p145ST1": 101}, {"p145ST5": 11}, {"p145ST5": null}, {"p145OKSal": false}, {"p145OKList": false}, {"p145SR1": 1001}, {"p145SR5": 101}, {"p145SR5": null}, {"p145OKCampy": false}]]
for(const [i,q] of routes.entries()){
 assert(!hold145(q),JSON.stringify(check145(q).issues))
 if(i===0){
  assert(check145({...q,p145AP1:5000001}).issues.some(s=>s.includes("5A hygiene review only")))
  assert(check145({...q,p145OKSal:false}).issues.some(s=>s.includes("5B lot safety")))
 }
 for(const z of challenges[i])assert(hold145({...q,...z}),JSON.stringify(z))
}
const z=fat=>({fat,kcal:76+9*fat,p145Water:40-fat,p145Mo:Math.min(70,80-fat),sat:1,mufa:.5,pufa:.5,p145Proof:true})
const spice={p145Mace:true,p145Spice:true,p145Af:20,p145B1:10,p145IA:30,p145IB:15,p145Saf:10}
const [plain,mar,semi,cooked]=routes
for(const [sp,mo,protein,fat,life] of [['Rabbit',72.5,20,1,10],['Pork',70,20,5,10],['Cattle',68,17.5,8,12],['Buffalo',68,17.5,1,12],['Mithun',68,17.5,.7,12],['Goat',74,20,2,12],['Sheep',68,20,4,12],['Poultry',60,19.5,3.5,12]]){
 const q={...plain,p145Pork:false,['p145'+sp]:true,p145Ser:true,p145Months:life,p145Mo:mo,protein,fat,kcal:protein*4+fat*9,sat:.1,mufa:.1,pufa:.1}
 assert(!hold145(q),sp+JSON.stringify(check145(q).issues))
 for(const issue of [{p145Months:life+.01},{p145Mo:mo-.01},{protein:protein-.01,kcal:q.kcal-.04},{fat:fat-.01,kcal:q.kcal-.09}])assert(hold145({...q,...issue}),sp)
}
for(const q of [spice,{p145Phos:2200,p145Oil:950,p145Surface:true},{p145LS:true,p145Proof:true,sodium:120,p145OtherNa:120},{p145Blue:100,p145Deco:true},{...plain,p145Omit:true,p145Unprocessed:true},{...plain,p145Bone:true,p145Mo:66},{...plain,p145Pork:false,p145Poultry:true,p145Ser:true,p145Months:12,p145Mo:74.86},{...semi,p145Core:74.99},{...cooked,p145Core:75}])assert(!hold145(q),JSON.stringify(check145(q).issues))
for(const q of [{...plain,p145Pork:false},{...plain,p145Mo:69.99},{...plain,p145Centre:-17.99},{...plain,p145Months:10.01},{...plain,p145Pb:.101},{...plain,p145Phos:1},{...plain,p145Pork:false,p145Poultry:true,p145Ser:true,p145Mo:74.87},{...plain,p145Omit:true,p145Unprocessed:true,p145LS:true,p145Proof:true},{...semi,p145Core:75},{...semi,p145Camp:false},{...cooked,p145Core:74.99},{...cooked,p145Prohibit:true},{...cooked,p145Sun:5},{...spice,p145Af:21},{...spice,p145Saf:11}])assert(hold145(q),JSON.stringify(q))
assert(html.includes('Plain frozen</th><td>Check species under 2.5.2(6–11) and 08.1.1'))
}

console.log('145 Frozen whole cuts • limits, evidence and nutrition tests passed')

{
 const id=rows[145-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 145 ·'))
 assert(g.tableRows().length===rows[145-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,68)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p145\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [145,145-1,145]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==145,e.name)
 }
 form.elements=[]
 console.log('145 product fields verified',names.length)
}



const check146=o=>calc('Heat treated comminuted meat',{...sample,p146Panel:true,p146Label:true,p146Lab:true,p146Use:true,p146Id:true,p146SO:0,p146Tol:true,p146Cu:30,p146As:1.1,p146Cd:1.5,p146Hg:1,p146Me:0.25,p146Mel:2.5,p146Pb:2.5,p146V45:0.001,p146V46:0.0003,p146V47:0.001,p146V48:0.001,p146V49:0.001,p146V50:0.001,p146V51:0.001,p146V52:0.001,p146V53:0.001,p146V54:0.001,p146V55:0.001,p146V56:0.001,p146V57:0.001,p146V58:0.001,p146Blue:0,p146BHA:0,p146BHT:0,p146TB:0,p146PG:0,p146Ery:0,p146Grape:0,p146Nit:0,p146Phos:0,p146Poly:0,p146Rib:0,p146Alg:0,p146Sor:0,p146Dia:0,p146Toc:0,p146Sun:0,p146Suc:0,p146Car:0,p146Beta:0,p146ED:0,protein:15,fat:10,carb:4,sugar:2,added:1,sat:2,trans:0,animal:true,chol:40,mufa:2,pufa:2,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,sodium:400,kcal:166,p146Mo:70,p146Water:30,p146Meat:50,p146Lean:25,p146MRM:20,p146PM:0,p146Binder:3.5,p146Soy:2,p146Temp:4,p146Transit:4,p146Origin:true,p146Camp:true,p146Overlap:true,p146Process:true,p146Sn:250,p146Salt:0,p146OtherNa:400,p146OtherFat:true,p146SoyLabel:true,p146NV:true,p146Cook:true,p146Map:true,p146Vet:true,p146Matrix:true,p146AddDoc:true,"p146Semi": true, "p146Cooked": false, "p146Core": 60, "p146Ret": false, "p146Chill": true, "p146Seal": false, "p146Fzero": false, "p146AP1": 100000, "p146AP2": 100000, "p146AP3": 10000, "p146AP4": 10000, "p146AP5": 10000, "p146YM1": 100, "p146YM2": 100, "p146YM3": 10, "p146YM4": 10, "p146YM5": 10, "p146EC1": 100, "p146EC2": 100, "p146EC3": 10, "p146EC4": 10, "p146EC5": 10, "p146ST1": 100, "p146ST2": 100, "p146ST3": 10, "p146ST4": 10, "p146ST5": 10, "p146OKSal": true, "p146OKCampy": true,...o}), hold146=o=>check146(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold146({}),JSON.stringify(check146({}).issues))
for(let x of [{p146Id:false},{p146Panel:false},{p146Lab:false},{p146Label:false},{p146Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p146SO:10},{p146Tol:false},{p146Other:true},{p146LS:true,p146Proof:true,sodium:121},{p146Free:true,p146Proof:true},{p146FH:true,p146Proof:true},{p146FS:true},{p146Cu:30.0001},{p146As:1.1001},{p146Cd:1.5001},{p146Hg:1.0001},{p146Me:0.2501},{p146Mel:2.5001},{p146Pb:2.5001},{p146V45:0.0011},{p146V46:0.00039999999999999996},{p146V47:0.0011},{p146V48:0.0011},{p146V49:0.0011},{p146V50:0.0011},{p146V51:0.0011},{p146V52:0.0011},{p146V53:0.0011},{p146V54:0.0011},{p146V55:0.0011},{p146V56:0.0011},{p146V57:0.0011},{p146V58:0.0011},{p146Blue:200.0001},{p146BHA:200.0001},{p146BHT:100.0001},{p146TB:100.0001},{p146PG:200.0001},{p146Ery:30.0001},{p146Grape:5000.0001},{p146Nit:80.0001},{p146Phos:2200.0001},{p146Poly:5000.0001},{p146Rib:1000.0001},{p146Alg:3000.0001},{p146Sor:1500.0001},{p146Dia:1000.0001},{p146Toc:500.0001},{p146Sun:200.0001},{p146Suc:5000.0001},{p146Car:20.0001},{p146Beta:20.0001},{p146ED:35.0001},{p146Omit:true},{p146Process:false},{p146Origin:false},{p146Conflict:true},{p146GM:true},{p146RTE:true},{p146Core:75},{p146Core:null},{p146Semi:false},{p146Cooked:true},{p146Cook:false},{p146Map:false},{p146Camp:false},{p146Temp:4.01},{p146Transit:4.01},{p146Transit:null},{p146Chill:false},{p146Frozen:true},{p146Vet:false},{p146Banned:true},{p146Matrix:false},{p146Sn:250.01},{p146Salt:1},{p146OtherNa:null},{p146Poultry:true},{p146NV:false},{p146AddDoc:false},{p146BHA:101,p146PG:100},{p146BHT:1},{p146FatAdd:true,trans:.201},{p146Mace:true},{p146LowClaim:true,p146Proof:true},{p146Overlap:false},{p146Outside:true},{p146Mo:70.01},{p146Water:30.01},{p146Meat:49.99},{p146Lean:24.99},{p146MRM:20.01},{p146PM:1},{p146PM:81,p146Poultry:true,p146Ser:true},{p146Pork:true},{p146OtherFat:false},{p146Binder:3.51},{p146Soy:2.01},{p146SoyLabel:false},{p146Artificial:true},{p146Nit:1},{p146Phos:1},{p146Blue:1},{p146Suc:1},{p146ExtraLean:true,p146Proof:true},{p146ProtSource:true,p146Proof:true},{p146ProtHigh:true,p146Proof:true,p146Rda:100}])assert(hold146(x),JSON.stringify(x))

{
const routes=[{"p146Semi": true, "p146Cooked": false, "p146Core": 60, "p146Ret": false, "p146Chill": true, "p146Seal": false, "p146Fzero": false, "p146AP1": 100000, "p146AP2": 100000, "p146AP3": 10000, "p146AP4": 10000, "p146AP5": 10000, "p146YM1": 100, "p146YM2": 100, "p146YM3": 10, "p146YM4": 10, "p146YM5": 10, "p146EC1": 100, "p146EC2": 100, "p146EC3": 10, "p146EC4": 10, "p146EC5": 10, "p146ST1": 100, "p146ST2": 100, "p146ST3": 10, "p146ST4": 10, "p146ST5": 10, "p146OKSal": true, "p146OKCampy": true}, {"p146Semi": false, "p146Cooked": true, "p146Core": 95, "p146Ret": false, "p146Chill": true, "p146Seal": false, "p146Fzero": false, "p146AP1": 10000, "p146AP2": 10000, "p146AP3": 1000, "p146AP4": 1000, "p146AP5": 1000, "p146YM1": 100, "p146YM2": 10, "p146YM3": 10, "p146YM4": 10, "p146YM5": 10, "p146EC1": 100, "p146EC2": 100, "p146EC3": 10, "p146EC4": 10, "p146EC5": 10, "p146ST1": 100, "p146ST2": 10, "p146ST3": 10, "p146ST4": 10, "p146ST5": 10, "p146OKSal": true, "p146OKList": true, "p146SR1": 1000, "p146SR2": 100, "p146SR3": 100, "p146SR4": 100, "p146SR5": 100, "p146OKCampy": true}, {"p146Semi": false, "p146Cooked": false, "p146Core": 95, "p146Ret": true, "p146Chill": false, "p146Seal": true, "p146Fzero": true, "p146OKECR": true, "p146OKSTR": true, "p146OKSal": true, "p146OKList": true, "p146OKSRR": true, "p146OKBot": true, "p146OKCampy": true}],challenges=[[{"p146AP1": 100001}, {"p146AP5": 10001}, {"p146AP5": null}, {"p146YM1": 101}, {"p146YM5": 11}, {"p146YM5": null}, {"p146EC1": 101}, {"p146EC5": 11}, {"p146EC5": null}, {"p146ST1": 101}, {"p146ST5": 11}, {"p146ST5": null}, {"p146OKSal": false}, {"p146OKCampy": false}], [{"p146AP1": 10001}, {"p146AP5": 1001}, {"p146AP5": null}, {"p146YM1": 101}, {"p146YM5": 11}, {"p146YM5": null}, {"p146EC1": 101}, {"p146EC5": 11}, {"p146EC5": null}, {"p146ST1": 101}, {"p146ST5": 11}, {"p146ST5": null}, {"p146OKSal": false}, {"p146OKList": false}, {"p146SR1": 1001}, {"p146SR5": 101}, {"p146SR5": null}, {"p146OKCampy": false}], [{"p146OKECR": false}, {"p146OKSTR": false}, {"p146OKSal": false}, {"p146OKList": false}, {"p146OKSRR": false}, {"p146OKBot": false}, {"p146OKCampy": false}]]
for(const [i,q] of routes.entries()){
 assert(!hold146(q),JSON.stringify(check146(q).issues))
 if(i===0){
  assert(check146({...q,p146AP1:100001}).issues.some(s=>s.includes("5A hygiene review only")))
  assert(check146({...q,p146OKSal:false}).issues.some(s=>s.includes("5B lot safety")))
 }
 for(const z of challenges[i])assert(hold146({...q,...z}),JSON.stringify(z))
}
const z=fat=>({fat,kcal:76+9*fat,p146Water:40-fat,p146Mo:Math.min(70,80-fat),sat:1,mufa:.5,pufa:.5,p146Proof:true})
const spice={p146Mace:true,p146Spice:true,p146Af:20,p146B1:10,p146IA:30,p146IB:15,p146Saf:10}
const frost={p146FrozenScope:true,p146Chill:false,p146Frozen:true,p146Temp:-18,p146Transit:-18}
for(const q of [spice,frost,{...z(3),p146LowClaim:true},{p146FatAdd:true,trans:.2},{p146Poultry:true,p146Ser:true},{p146LS:true,p146Proof:true,sodium:120,p146OtherNa:120},{p146BHA:100,p146PG:100},{...routes[1],p146Core:75}]) assert(!hold146(q),JSON.stringify(check146(q).issues))
for(const q of [{...frost,p146Temp:-17.99},{...frost,p146Transit:-17.99},{...routes[1],p146Core:74.99},{...routes[2],p146Fzero:false},{...routes[2],p146Seal:false},{...routes[2],p146Chill:true},{...spice,p146Saf:10.01},{...spice,p146Af:20.01},{...spice,p146IB:15.01},{...z(3.01),p146LowClaim:true},{p146LS:true,p146Proof:true,sodium:120.01,p146OtherNa:120.01}])assert(hold146(q),JSON.stringify(q))
for(const [k,max] of [['p146OtherFat',25],['p146Bird',15],['p146Pork',30],['p146LowClaim',3],['p146LowProduct',10],['p146ExtraLean',4.99]]){
 const q={p146OtherFat:!['p146Bird','p146Pork'].includes(k),[k]:true}
 assert(!hold146({...q,...z(max)}),k)
 assert(hold146({...q,...z(max+.01)}),k)
}
const named={...routes[1],p146Named:true,p146Nit:80,p146Sn:50,p146Phos:1320,p146TP:3520,p146Hum:true,p146Ery:15,p146ColourLoss:true}
const servingClaim={p146ProtHigh:true,p146Proof:true,p146Rda:100,serving:140,pack:280}
assert(!hold146(servingClaim))
assert(hold146({...servingClaim,serving:130}))
const energyClaim={p146ProtHigh:true,p146Proof:true,p146Rda:100,...z(8)}
assert(!hold146(energyClaim))
assert(hold146({...energyClaim,...z(9)}))
for(const key of ['p146Car','p146Beta','p146ED','p146Dia','p146Toc','p146Sun','p146Blue']){
 assert(hold146({...named,[key]:1,p146Deco:true}))
}
assert(hold146({...named,p146TP:null}))
assert(hold146({...named,p146ColourLoss:false}))
assert(hold146({...named,p146Phos:0}))
assert(hold146({p146ProtHigh:true,p146Proof:false,p146Rda:60}))
assert(hold146({p146ProtHigh:true,p146Proof:true,p146Rda:0}))
for(const q of [named,{...named,p146Tinplate:true,p146Sn:200},{...named,p146Tinplate:true,p146Chop:true,p146Sn:250},{p146Poultry:true,p146Ser:true,p146PM:100,p146MRM:0,p146Bird:true,p146OtherFat:false},{p146Binder:3.51,p146Imitation:true},{p146Blue:200,p146Deco:true},{p146Phos:2200,p146TP:3000},{p146Suc:5000,p146Basis:true,p146ED:35,p146Sun:200},{p146ProtHigh:true,p146Proof:true,p146Rda:75},{p146ProtSource:true,p146Proof:true,p146Rda:100}])assert(!hold146(q),JSON.stringify(check146(q).issues))
for(const q of [{...frost,p146FrozenScope:false},{...named,p146TP:3521},{...named,p146Phos:1321},{...named,p146Sn:51},{...named,p146Tinplate:true,p146Sn:201},{...named,p146Ery:16},{...named,p146PG:1},{...named,p146Nit:80.01},{...named,p146Suc:5,p146Basis:true},{...named,p146ED:1},{p146Suc:5000.01,p146Basis:true},{p146Suc:10000,p146Basis:true}])assert(hold146(q),JSON.stringify(q))
}

console.log('146 Heat treated comminuted meat • limits, evidence and nutrition tests passed')

{
 const id=rows[146-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 146 ·'))
 assert(g.tableRows().length===rows[146-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,59)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p146\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [146,146-1,146]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==146,e.name)
 }
 form.elements=[]
 console.log('146 product fields verified',names.length)
}



const check147=o=>calc('Clarified cordial',{...sample,p147Panel:true,p147Label:true,p147Lab:true,p147Use:true,p147Id:true,unit:"ml",density:1.02,serving:250,pack:250,protein:0,fat:0,sat:0,trans:0,animal:false,chol:0,sugar:30,carb:30,added:25,polyols:0,erythritol:0,organic:0,ethanol:0,fibre:0,mufa:0,pufa:0,omega3:0,omega6:0,kcal:120,p147Basis:true,p147Can:true,p147Tin:150,p147Mace:true,p147Saf:10,p147Apple:true,p147Pat:50,p147Stone:true,p147HC:5,p147Combo:true,p147Af:20,p147B1:10,p147PH:3.5,p147Ben:600,p147SO:0,p147Sweet:true,p147ND:true,p147Met:200,p147Carrier:true,p147Matrix:true,p147Tol:true,p147ComboProof:true,p147Water:true,p147J:25,p147TSS:30,p147Acid:3.5,p147Rigid:true,p147Cap:500,p147Fill:450,p147Used:50,p147Yield:250,p147K:24,p147Na:80,p147ServSO:0,p147Map:true,p147Inc:true,p147XT:true,p147A25:1000.0,p147A26:600.0,p147A27:100.0,p147A29:600.0,p147A31:200.0,p147A32:100.0,p147A33:100.0,p147A34:300.0,p147A35:200.0,p147A36:5000.0,p147A37:50000.0,p147A38:200.0,p147A39:2000.0,p147A40:500.0,p147A41:5000.0,p147A42:200.0,p147A43:100.0,p147A44:150.0,p147A45:300.0,p147A46:500.0,p147A47:100.0,p147A48:100.0,p147A49:200.0,p147A50:33.0,p147A51:1000.0,p147A52:500.0,p147A53:20.0,p147A54:1000.0,p147A55:100.0,p147A56:1000.0,p147A57:500.0,p147A58:50.0,p147A59:500.0,p147A61:20.0,p147A62:500.0,p147A63:200.0,p147A64:300.0,p147A65:100.0,p147A66:100.0,p147A67:100.0,p147A68:50.0,p147A69:250.0,p147A71:100.0,p147A72:200.0,p147A73:500.0,p147A74:100.0,p147A75:1000.0,p147A76:200.0,p147A77:100.0,p147A78:800.0,p147Cant:5,p147Iron:10,p147Laur:50,p147PVP:500,p147Rib:50,p147Sac:300,p147Cd:1.5,p147Hg:1,p147Me:0.25,p147Mel:2.5,p147Pb:0.5,p147Cu:20,p147As:0.5,"p147Pres": true, "p147Heat": false, "p147Ret": false, "p147B3U1": 1000, "p147B3U2": 100, "p147B3U3": 100, "p147B3U4": 100, "p147B3U5": 100, "p147B4U1": 1000, "p147B4U2": 1000, "p147B4U3": 100, "p147B4U4": 100, "p147B4U5": 100, "p147B5U1": 100, "p147B5U2": 10, "p147B5U3": 10, "p147B5U4": 10, "p147B5U5": 10, "p147B6U": true, "p147B7U": true, "p147B8U": true, "p147B9U": true,...o}), hold147=o=>check147(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold147({}),JSON.stringify(check147({}).issues))
for(let x of [{p147Id:false},{p147Panel:false},{p147Lab:false},{p147Label:false},{p147Use:false},{kcal:254},{pack:20},{added:31},{sodium:null},{claim:true},{unit:"g"},{density:null},{p147Tin:151},{p147Saf:11},{p147Pat:51},{p147HC:5.1},{p147Af:21},{p147B1:11},{p147Ben:601},{p147PH:3.51,p147Ben:1001},{p147SO:10},{p147SOadd:true,p147SO:5},{p147SO:80,p147ServSO:70.01,p147Sul:true},{p147Sweet:false},{p147ND:false},{p147Met:201},{p147Carrier:false},{p147Other:true},{p147Low:true,p147Proof:true},{p147No:true,p147Proof:true},{p147LE:true},{p147Free:true,p147Proof:true},{p147A25:1000.0001},{p147A26:600.0001},{p147A27:100.0001},{p147A29:600.0001},{p147A31:200.0001},{p147A32:100.0001},{p147A33:100.0001},{p147A34:300.0001},{p147A35:200.0001},{p147A36:5000.0001},{p147A37:50000.0001},{p147A38:200.0001},{p147A39:2000.0001},{p147A40:500.0001},{p147A41:5000.0001},{p147A42:200.0001},{p147A43:100.0001},{p147A44:150.0001},{p147A45:300.0001},{p147A46:500.0001},{p147A47:100.0001},{p147A48:100.0001},{p147A49:200.0001},{p147A50:33.0001},{p147A51:1000.0001},{p147A52:500.0001},{p147A53:20.0001},{p147A54:1000.0001},{p147A55:100.0001},{p147A56:1000.0001},{p147A57:500.0001},{p147A58:50.0001},{p147A59:500.0001},{p147A61:20.0001},{p147A62:500.0001},{p147A63:200.0001},{p147A64:300.0001},{p147A65:100.0001},{p147A66:100.0001},{p147A67:100.0001},{p147A68:50.0001},{p147A69:250.0001},{p147A71:100.0001},{p147A72:200.0001},{p147A73:500.0001},{p147A74:100.0001},{p147A75:1000.0001},{p147A76:200.0001},{p147A77:100.0001},{p147A78:800.0001},{p147Cant:5.0001},{p147Iron:10.0001},{p147Laur:50.0001},{p147PVP:500.0001},{p147Rib:50.0001},{p147Sac:300.0001},{p147Cd:1.5001},{p147Hg:1.0001},{p147Me:0.2501},{p147Mel:2.5001},{p147Pb:0.5001},{p147Cu:20.0001},{p147As:0.5001},{p147J:24.99},{p147TSS:29.99},{p147Acid:3.51},{p147Fill:449.99},{p147Flex:true},{p147Used:0},{p147Yield:50},{p147K:25},{p147Tol:false},{p147XT:false},{p147Map:false},{p147Pres:false},{p147Ret:true},{p147Na:79},{p147LS:true,p147Proof:true,sodium:121,p147Na:121}])assert(hold147(x),JSON.stringify(x))
{
const cases=[{"p147Pres": true, "p147Heat": false, "p147Ret": false, "p147B3U1": 1000, "p147B3U2": 100, "p147B3U3": 100, "p147B3U4": 100, "p147B3U5": 100, "p147B4U1": 1000, "p147B4U2": 1000, "p147B4U3": 100, "p147B4U4": 100, "p147B4U5": 100, "p147B5U1": 100, "p147B5U2": 10, "p147B5U3": 10, "p147B5U4": 10, "p147B5U5": 10, "p147B6U": true, "p147B7U": true, "p147B8U": true, "p147B9U": true}, {"p147Pres": false, "p147Heat": true, "p147Ret": false, "p147B10U1": 1000, "p147B10U2": 100, "p147B10U3": 100, "p147B10U4": 100, "p147B10U5": 100, "p147B11U1": 100, "p147B11U2": 50, "p147B11U3": 50, "p147B11U4": 50, "p147B11U5": 50, "p147B12U": true, "p147B13U": true, "p147B14U": true, "p147B15U": true, "p147B16U": true, "p147B17U": true}, {"p147Pres": false, "p147Heat": false, "p147Ret": true, "p147B18U1": 50, "p147B18U2": 50, "p147B18U3": 50, "p147B18U4": 50, "p147B18U5": 50, "p147B19U": true, "p147B20U": true, "p147B21U": true, "p147B22U": true, "p147B23U": true, "p147B24U": true, "p147B25U": true}],errors=[[{"p147B3U5": null}, {"p147B3U1": 1001}, {"p147B3U5": 101}, {"p147B4U5": null}, {"p147B4U1": 1001}, {"p147B4U5": 101}, {"p147B5U5": null}, {"p147B5U1": 101}, {"p147B5U5": 11}, {"p147B6U": false}, {"p147B7U": false}, {"p147B8U": false}, {"p147B9U": false}], [{"p147B10U5": null}, {"p147B10U1": 1001}, {"p147B10U5": 101}, {"p147B11U5": null}, {"p147B11U1": 101}, {"p147B11U5": 51}, {"p147B12U": false}, {"p147B13U": false}, {"p147B14U": false}, {"p147B15U": false}, {"p147B16U": false}, {"p147B17U": false}], [{"p147B18U5": null}, {"p147B18U1": 51}, {"p147B18U5": 51}, {"p147B19U": false}, {"p147B20U": false}, {"p147B21U": false}, {"p147B22U": false}, {"p147B23U": false}, {"p147B24U": false}, {"p147B25U": false}]];
for(const [j,q] of cases.entries()){
 assert(!hold147(q),JSON.stringify(check147(q).issues))
 for(const bad of errors[j])assert(hold147({...q,...bad}),JSON.stringify(bad))
}
}
for(const q of [{p147PH:3.501,p147Ben:1000},{p147ServSO:70,p147SO:350,p147Sul:true,p147SOadd:true,p147SOtype:true},{p147Rigid:false,p147Flex:true},{p147LS:true,p147Proof:true,p147Na:120,sodium:120}])assert(!hold147(q),JSON.stringify(check147(q).issues))
assert(hold147({...{"p147Pres": false, "p147Heat": false, "p147Ret": true, "p147B18U1": 50, "p147B18U2": 50, "p147B18U3": 50, "p147B18U4": 50, "p147B18U5": 50, "p147B19U": true, "p147B20U": true, "p147B21U": true, "p147B22U": true, "p147B23U": true, "p147B24U": true, "p147B25U": true},p147Inc:false}))

console.log('147 Clarified cordial • limits, evidence and nutrition tests passed')

{
 const id=rows[147-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 147 ·'))
 assert(g.tableRows().length===rows[147-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,53)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p147\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [147,147-1,147]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==147,e.name)
 }
 form.elements=[]
 console.log('147 product fields verified',names.length)
}



const check148=o=>calc('Coriander spice',{...sample,p148Panel:true,p148Label:true,p148Lab:true,p148Use:true,p148Id:true,p148SO:0,p148Tol:true,p148Af:30,p148B1:15,p148Cu:30,p148As:5,p148Sn:250,p148Cd:1.5,p148Hg:1,p148Me:0.25,p148Mel:2.5,p148A0:500,p148A1:2000,p148A2:200,p148A3:200,p148A4:70,p148A5:32,p148A6:200,p148A7:1000,p148A8:200,p148A9:2000,p148A10:150,p148A0:0,p148A1:0,p148A2:0,p148A3:0,p148A4:0,p148A5:0,p148A6:0,p148A7:0,p148A8:0,p148A9:0,p148A10:0,p148Ext:1,p148Inorg:.02,p148Water:9,p148Split:10,p148Dis:2,p148Dam:1,p148Pb:9.1,p148LeadWet:true,p148Dry:true,p148Ash:7,p148HCl:1.5,p148Map:true,p148Auth:true,p148Aid:true,p148Basis:true,p148Treatment:true,p148Residue:true,p148Limit:.1,p148Fallback:true,p148Result:.1,added:0,animal:false,chol:0,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:238,"p148Whole": true, "p148Powder": false, "p148B8U1": 10000000, "p148B8U2": 10000000, "p148B8U3": 1000000, "p148B8U4": 1000000, "p148B8U5": 1000000, "p148B9U1": 100000, "p148B9U2": 100000, "p148B9U3": 10000, "p148B9U4": 10000, "p148B9U5": 10000, "p148B10U1": 1000, "p148B10U2": 1000, "p148B10U3": 100, "p148B10U4": 100, "p148B10U5": 100, "p148B11U1": 1000, "p148B11U2": 1000, "p148B11U3": 100, "p148B11U4": 100, "p148B11U5": 100, "p148B12U": true, "p148B13U1": 1000, "p148B13U2": 1000, "p148B13U3": 100, "p148B13U4": 100, "p148B13U5": 100, "p148B14U1": 10000, "p148B14U2": 10000, "p148B14U3": 1000, "p148B14U4": 1000, "p148B14U5": 1000, "p148Packed": true, "p148Vol": 0.1,...o}), hold148=o=>check148(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold148({}),JSON.stringify(check148({}).issues))
for(let x of [{p148Id:false},{p148Panel:false},{p148Lab:false},{p148Label:false},{p148Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p148SO:10},{p148Tol:false},{p148Other:true},{p148LS:true,p148Proof:true,sodium:121},{p148Free:true,p148Proof:true},{p148FH:true,p148Proof:true},{p148FS:true},{p148Af:30.0001},{p148B1:15.0001},{p148Cu:30.0001},{p148As:5.0001},{p148Sn:250.0001},{p148Cd:1.5001},{p148Hg:1.0001},{p148Me:0.2501},{p148Mel:2.5001},{p148A0:500.0001},{p148A1:2000.0001},{p148A2:200.0001},{p148A3:200.0001},{p148A4:70.0001},{p148A5:32.0001},{p148A6:200.0001},{p148A7:1000.0001},{p148A8:200.0001},{p148A9:2000.0001},{p148A10:150.0001},{p148Whole:false},{p148Powder:true},{p148Ext:1.01},{p148Inorg:.02001},{p148Ext:.5},{p148Dam:1.01},{p148Split:10.01},{p148Dis:2.01},{p148Vol:.09999},{p148Vol:null},{p148Water:9.01},{p148Pb:9.101},{p148Bad:true},{p148Auth:false},{p148Basis:false},{p148Aid:false},{p148Residue:false},{p148Result:.101},{p148Limit:.2},{p148Org:true},{p148Add:true},{p148Af:14},{p148Hg:.2},{p148Omit:true},{added:1},{animal:true},{oil:true},{p148Ash:7.01},{p148HCl:1.51},{p148Ash:1.4},{p148Wet:true},{p148LeadDry:true},{p148Sprinkler:true},{p148Treatment:false}])assert(hold148(x),JSON.stringify(x))
{
const cases=[{"p148Whole": true, "p148Powder": false, "p148B8U1": 10000000, "p148B8U2": 10000000, "p148B8U3": 1000000, "p148B8U4": 1000000, "p148B8U5": 1000000, "p148B9U1": 100000, "p148B9U2": 100000, "p148B9U3": 10000, "p148B9U4": 10000, "p148B9U5": 10000, "p148B10U1": 1000, "p148B10U2": 1000, "p148B10U3": 100, "p148B10U4": 100, "p148B10U5": 100, "p148B11U1": 1000, "p148B11U2": 1000, "p148B11U3": 100, "p148B11U4": 100, "p148B11U5": 100, "p148B12U": true, "p148B13U1": 1000, "p148B13U2": 1000, "p148B13U3": 100, "p148B13U4": 100, "p148B13U5": 100, "p148B14U1": 10000, "p148B14U2": 10000, "p148B14U3": 1000, "p148B14U4": 1000, "p148B14U5": 1000, "p148Packed": true, "p148Vol": 0.1}, {"p148Whole": false, "p148Powder": true, "p148B15U1": 10000000, "p148B15U2": 10000000, "p148B15U3": 1000000, "p148B15U4": 1000000, "p148B15U5": 1000000, "p148B16U1": 100000, "p148B16U2": 100000, "p148B16U3": 10000, "p148B16U4": 10000, "p148B16U5": 10000, "p148B17U1": 1000, "p148B17U2": 1000, "p148B17U3": 100, "p148B17U4": 100, "p148B17U5": 100, "p148B18U1": 1000, "p148B18U2": 1000, "p148B18U3": 100, "p148B18U4": 100, "p148B18U5": 100, "p148B19U": true, "p148B20U1": 1000, "p148B20U2": 1000, "p148B20U3": 100, "p148B20U4": 100, "p148B20U5": 100, "p148B21U1": 10000, "p148B21U2": 10000, "p148B21U3": 1000, "p148B21U4": 1000, "p148B21U5": 1000, "p148Packed": true, "p148Vol": 0.09}],errors=[[{"p148B8U5": null}, {"p148B8U1": 10000001}, {"p148B8U5": 1000001}, {"p148B9U5": null}, {"p148B9U1": 100001}, {"p148B9U5": 10001}, {"p148B10U5": null}, {"p148B10U1": 1001}, {"p148B10U5": 101}, {"p148B11U5": null}, {"p148B11U1": 1001}, {"p148B11U5": 101}, {"p148B12U": false}, {"p148B13U5": null}, {"p148B13U1": 1001}, {"p148B13U5": 101}, {"p148B14U5": null}, {"p148B14U1": 10001}, {"p148B14U5": 1001}], [{"p148B15U5": null}, {"p148B15U1": 10000001}, {"p148B15U5": 1000001}, {"p148B16U5": null}, {"p148B16U1": 100001}, {"p148B16U5": 10001}, {"p148B17U5": null}, {"p148B17U1": 1001}, {"p148B17U5": 101}, {"p148B18U5": null}, {"p148B18U1": 1001}, {"p148B18U5": 101}, {"p148B19U": false}, {"p148B20U5": null}, {"p148B20U1": 1001}, {"p148B20U5": 101}, {"p148B21U5": null}, {"p148B21U1": 10001}, {"p148B21U5": 1001}]];
for(const [j,q] of cases.entries()){
 assert(!hold148(q),JSON.stringify(check148(q).issues))
 for(const bad of errors[j])assert(hold148({...q,...bad}),JSON.stringify(bad))
}
}
{
const powder={"p148Whole": false, "p148Powder": true, "p148B15U1": 10000000, "p148B15U2": 10000000, "p148B15U3": 1000000, "p148B15U4": 1000000, "p148B15U5": 1000000, "p148B16U1": 100000, "p148B16U2": 100000, "p148B16U3": 10000, "p148B16U4": 10000, "p148B16U5": 10000, "p148B17U1": 1000, "p148B17U2": 1000, "p148B17U3": 100, "p148B17U4": 100, "p148B17U5": 100, "p148B18U1": 1000, "p148B18U2": 1000, "p148B18U3": 100, "p148B18U4": 100, "p148B18U5": 100, "p148B19U": true, "p148B20U1": 1000, "p148B20U2": 1000, "p148B20U3": 100, "p148B20U4": 100, "p148B20U5": 100, "p148B21U1": 10000, "p148B21U2": 10000, "p148B21U3": 1000, "p148B21U4": 1000, "p148B21U5": 1000, "p148Packed": true, "p148Vol": 0.09},wet={p148Dry:false,p148Wet:true,p148Vol:.091,p148Ash:6.37,p148HCl:1.365},omit={p148Omit:true,p148ExProof:true,p148Panel:false,kcal:null}
for(const q of [{p148SO:10,p148Sul:true},{p148LS:true,p148Proof:true,sodium:120},{p148FS:true,p148Proof:true},wet,omit,{...powder,...wet,p148Vol:.0819},{p148LeadWet:false,p148LeadDry:true,p148Pb:10},{p148Org:true,p148OrgOK:true,p148LOQ:.002,p148Result:.005},{p148Ext:.5,p148Inorg:.01},{p148Ext:0,p148Inorg:0}])assert(!hold148(q),JSON.stringify(check148(q).issues))
for(const q of [{p148Packed:false},{p148Forbidden:true},{p148Vol:.08999},{p148Water:9.01},{p148A7:1},{p148A10:1},{...wet,p148Vol:.08189},{...wet,p148Ash:6.3701},{...omit,p148Free:true,p148Proof:true},{p148Org:true,p148OrgOK:true,p148LOQ:.002,p148Result:.0051}])assert(hold148({...powder,...q}),JSON.stringify(q))
}

console.log('148 Coriander spice • limits, evidence and nutrition tests passed')

{
 const id=rows[148-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 148 ·'))
 assert(g.tableRows().length===rows[148-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,50)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p148\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [148,148-1,148]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==148,e.name)
 }
 form.elements=[]
 console.log('148 product fields verified',names.length)
}



const check149=o=>calc('Corn flakes cereal',{...sample,p149Panel:true,p149Label:true,p149Lab:true,p149Use:true,p149Id:true,p149SO:0,p149Tol:true,p149Cu:30,p149As:1.1,p149Sn:250,p149Cd:1.5,p149Hg:1,p149Me:0.25,p149Mel:2.5,p149Pb:2.5,p149RawPb:0.2,p149RawCd:0.1,p149Atr:0.01,p149Af:15,p149B1:10,p149RawAf:15,p149RawB1:10,p149Asc:0,p149Ace:0,p149Red:0,p149Asp:0,p149Blue:0,p149BHA:0,p149BHT:0,p149Car:0,p149C3:0,p149C4:0,p149Beta:0,p149Grape:0,p149Iron:0,p149Neo:0,p149PG:0,p149Phos:0,p149Rib:0,p149Sac:0,p149Stev:0,p149Suc:0,p149Sun:0,p149Toc:0,"p149RTE": true, "p149B5U1": 100, "p149B5U2": 100, "p149B5U3": 10, "p149B5U4": 10, "p149B5U5": 10, "p149B6U": true, "p149B7U": true,p149Map:true,p149Basis:true,p149Sold:true,p149Residue:true,p149Dry:true,p149Water:7.5,p149Ash:1.1,p149Deduct:.1,p149HCl:.1,p149Acid:2,p149Salt:.1,p149OtherNa:40.66,protein:8,fat:2,sat:.4,trans:0,animal:false,chol:0,mufa:.4,pufa:.5,omega3:0,omega6:0,carb:78,sugar:8,added:5,fibre:4,organic:0,ethanol:0,polyols:0,erythritol:0,kcal:370,sodium:80,...o}), hold149=o=>check149(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold149({}),JSON.stringify(check149({}).issues))
for(let x of [{p149Id:false},{p149Panel:false},{p149Lab:false},{p149Label:false},{p149Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p149SO:10},{p149Tol:false},{p149Other:true},{p149LS:true,p149Proof:true,sodium:121},{p149Free:true,p149Proof:true},{p149FH:true,p149Proof:true},{p149FS:true},{p149Cu:30.0001},{p149As:1.1001},{p149Sn:250.0001},{p149Cd:1.5001},{p149Hg:1.0001},{p149Me:0.2501},{p149Mel:2.5001},{p149Pb:2.5001},{p149RawPb:0.2001},{p149RawCd:0.10010000000000001},{p149Atr:0.0101},{p149Af:15.0001},{p149B1:10.0001},{p149RawAf:15.0001},{p149RawB1:10.0001},{p149Asc:200.0001},{p149Ace:1200.0001},{p149Red:100.0001},{p149Asp:1000.0001},{p149Blue:100.0001},{p149BHA:200.0001},{p149BHT:100.0001},{p149Car:200.0001},{p149C3:50000.0001},{p149C4:2500.0001},{p149Beta:400.0001},{p149Grape:200.0001},{p149Iron:75.0001},{p149Neo:160.0001},{p149PG:200.0001},{p149Phos:2200.0001},{p149Rib:300.0001},{p149Sac:100.0001},{p149Stev:350.0001},{p149Suc:1000.0001},{p149Sun:100.0001},{p149Toc:200.0001},{p149RTE:false},{p149Map:false},{p149Basis:false},{p149Residue:false},{p149Sold:false},{p149Water:7.501},{p149Ash:1.1001},{p149HCl:.1001},{p149Acid:2.001},{p149Dry:false},{p149Wet:true},{p149Deduct:1.2},{p149Deduct:1.01},{p149OtherNa:41.2},{p149Salt:null},{p149Malt:true},{p149Allergy:true},{p149Prot:true,p149RDA:81,p149Proof:true},{p149GF:true,p149GFok:true,p149Proof:true,p149Gluten:20},{p149Fort:true},{p149Fe:2},{p149GMP:true},{p149Ace:1},{p149BHA:100,p149BHT:100},{p149BHA:101,p149BHT:100,p149Mix:true},{p149PG:1,p149BHT:1},{p149BHA:51,p149BHT:50,p149Mix:true,p149Cap:100,p149Blend:101},{p149BHA:51,p149BHT:50,p149Mix:true,p149Cap:100,p149Blend:100},{p149PG:1,p149BHT:1,p149Mix:true},{p149Mace:true,p149Saf:10.1},{p149Oil:true,p149Ind:.041,trans:.05},{p149Hg:.2},{p149Af:9},{p149RawAf:9},{p149Suc:null},{p149Omit:true}])assert(hold149(x),JSON.stringify(x))
{
const cases=[{"p149RTE": true, "p149B5U1": 100, "p149B5U2": 100, "p149B5U3": 10, "p149B5U4": 10, "p149B5U5": 10, "p149B6U": true, "p149B7U": true}],errors=[[{"p149B5U5": null}, {"p149B5U1": 101}, {"p149B5U5": 11}, {"p149B6U": false}, {"p149B7U": false}]];
for(const [j,q] of cases.entries()){
 assert(!hold149(q),JSON.stringify(check149(q).issues))
 for(const bad of errors[j])assert(hold149({...q,...bad}),JSON.stringify(bad))
}
}
{
const wet={p149Dry:false,p149Wet:true,p149Ash:1.025,p149HCl:.0925,p149Acid:1.85},fort={p149Fort:true,p149Fok:true,p149Fe:1.4,p149Fol:8,p149B12:0.08,p149Zn:1,p149VA:48,p149VB1:0.1,p149VB2:0.11,p149VB3:1.3,p149VB6:0.2},gf={p149GF:true,p149GFok:true,p149Proof:true,p149Gluten:19.99}
for(const q of [wet,fort,gf,{p149Malt:true,p149Declared:true},{p149FS:true,p149Proof:true},{p149High:true,p149RDA:40,p149Proof:true},{p149Prot:true,p149RDA:80,p149Proof:true},{p149Mace:true,p149Saf:10},{p149Oil:true,p149Ind:.04,trans:.04},{p149GMP:true,p149Tech:true},{p149BHT:50,p149BHA:50,p149Mix:true,p149Cap:100,p149Blend:100}])assert(!hold149(q),JSON.stringify(check149(q).issues))
for(const q of [{...wet,p149Acid:1.85001},{...wet,p149Ash:1.02501},{...wet,p149HCl:.09251},{...fort,p149Fok:false},{...gf,p149Malt:true,p149Declared:true}])assert(hold149(q),JSON.stringify(q))
for(const [k,[t,lo,hi]] of Object.entries({"Fe": ["Iron mg", 1.4, 2.7], "Fol": ["Folic acid \u00b5g", 8, 16], "B12": ["Vitamin B12 \u00b5g", 0.08, 0.16], "Zn": ["Zinc mg", 1, 1.9], "VA": ["Vitamin A \u00b5g RE", 48, 96], "VB1": ["Thiamine mg", 0.1, 0.19], "VB2": ["Riboflavin mg", 0.11, 0.22], "VB3": ["Niacin mg", 1.3, 2.6], "VB6": ["Pyridoxine mg", 0.2, 0.3]})){
 const test=v=>hold149({...fort,['p149'+k]:v})
 assert(!test(hi)&&test(hi+.0001)&&test(lo-.0001)&&test(null),k)
}
for(const [k,[t,hi]] of Object.entries({"Asc": ["Ascorbyl esters as ascorbyl stearate", 200], "Ace": ["Acesulfame K total including equivalents", 1200], "Red": ["Allura red AC", 100], "Asp": ["Aspartame total including equivalents", 1000], "Blue": ["Brilliant blue FCF", 100], "BHA": ["BHA on fat or oil", 200], "BHT": ["BHT on fat or oil", 100], "Car": ["Carotenoids", 200], "C3": ["Caramel III", 50000], "C4": ["Caramel IV", 2500], "Beta": ["Vegetable beta-carotenes", 400], "Grape": ["Grape skin extract", 200], "Iron": ["Iron oxides", 75], "Neo": ["Neotame", 160], "PG": ["Propyl gallate", 200], "Phos": ["Phosphates as phosphorus", 2200], "Rib": ["Riboflavins", 300], "Sac": ["Saccharins", 100], "Stev": ["Steviol glycosides as steviol equivalents", 350], "Suc": ["Sucralose", 1000], "Sun": ["Sunset yellow FCF", 100], "Toc": ["Tocopherols", 200]}))assert(!hold149({['p149'+k]:hi,p149Sweet:true}),k)
}

console.log('149 Corn flakes cereal • limits, evidence and nutrition tests passed')

{
 const id=rows[149-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 149 ·'))
 assert(g.tableRows().length===rows[149-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,35)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p149\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [149,149-1,149]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==149,e.name)
 }
 form.elements=[]
 console.log('149 product fields verified',names.length)
}



const check150=o=>calc('Cottage cheese',{...sample,p150Panel:true,p150Label:true,p150Lab:true,p150Use:true,p150Id:true,p150SO:0,p150Tol:true,p150Cu:30,p150As:1.1,p150Sn:250,p150Cd:1.5,p150Hg:1,p150Me:0.25,p150Mel:2.5,p150Pb:0.02,p150MilkPb:0.02,p150MilkAs:0.1,p150M1:0.5,p150D:0.05,p150DM:0.05,p150V37:0.001,p150V38:0.0003,p150V39:0.001,p150V40:0.001,p150V41:0.001,p150V42:0.001,p150V43:0.001,p150V44:0.001,p150V45:0.001,p150V46:0.001,p150V47:0.001,p150V48:0.001,p150V49:0.001,p150V50:0.001,p150Asp:0,p150Car:0,p150Chl:0,p150Can:0,p150C3:0,p150C4:0,p150Ind:0,p150LA:0,p150Nat:0,p150P:0,p150Poly:0,p150Red:0,p150Rib:0,p150Nis:0,p150Prop:0,p150Sun:0,p150Cl:0,p150Beta:0,p150PGA:0,"p150Cheese": true, "p150B5U1": 500, "p150B5U2": 500, "p150B5U3": 500, "p150B5U4": 100, "p150B5U5": 100, "p150B6U1": 100, "p150B6U2": 100, "p150B6U3": 100, "p150B6U4": 10, "p150B6U5": 10, "p150B7U1": 500, "p150B7U2": 500, "p150B7U3": 500, "p150B7U4": 100, "p150B7U5": 100, "p150B9U": true, "p150B10U": true, "p150EC1": 9, "p150EC2": 9, "p150EC3": 9, "p150EC4": 9, "p150EC5": 9,p150Map:true,p150Milk:true,p150Vet:true,p150Cow:true,p150Pen:.004,p150Dry:true,p150CarbF:.1,p150CarbM:.1,p150Chill:true,p150Cream:true,p150Dress:true,p150Basis:true,p150Lac:3,p150Water:80,p150MF:4,p150Salt:.1,p150Na:40.66,p150Sorb:0,protein:10,carb:4,sugar:3,added:0,fat:4,sat:2,trans:0,mufa:1,pufa:.4,omega3:0,omega6:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:92,...o}), hold150=o=>check150(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold150({}),JSON.stringify(check150({}).issues))
for(let x of [{p150Id:false},{p150Panel:false},{p150Lab:false},{p150Label:false},{p150Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p150SO:10},{p150Tol:false},{p150Other:true},{p150LS:true,p150Proof:true,sodium:121},{p150Free:true,p150Proof:true},{p150FH:true,p150Proof:true},{p150FS:true},{p150Cu:30.0001},{p150As:1.1001},{p150Sn:250.0001},{p150Cd:1.5001},{p150Hg:1.0001},{p150Me:0.2501},{p150Mel:2.5001},{p150Pb:0.0201},{p150MilkPb:0.0201},{p150MilkAs:0.10010000000000001},{p150M1:0.5001},{p150D:0.050100000000000006},{p150DM:0.050100000000000006},{p150V37:0.0011},{p150V38:0.00039999999999999996},{p150V39:0.0011},{p150V40:0.0011},{p150V41:0.0011},{p150V42:0.0011},{p150V43:0.0011},{p150V44:0.0011},{p150V45:0.0011},{p150V46:0.0011},{p150V47:0.0011},{p150V48:0.0011},{p150V49:0.0011},{p150V50:0.0011},{p150Asp:1000.0001},{p150Car:100.0001},{p150Chl:50.0001},{p150Can:15.0001},{p150C3:15000.0001},{p150C4:50000.0001},{p150Ind:200.0001},{p150LA:200.0001},{p150Nat:40.0001},{p150P:4400.0001},{p150Poly:80.0001},{p150Red:100.0001},{p150Rib:300.0001},{p150Nis:12.5001},{p150Prop:3000.0001},{p150Sun:100.0001},{p150Cl:200.0001},{p150Beta:600.0001},{p150PGA:5000.0001},{p150Plain:true},{p150Cream:false},{p150Dress:false},{p150Water:80.001},{p150MF:3.99999},{p150MF:4.01},{p150Water:null},{oil:true},{p150Bad:true},{p150Chill:false},{p150Milk:false},{p150Wrap:true},{p150Enz:true},{p150Lac:3.01},{added:.1},{p150Na:42},{p150Basis:false},{animal:false},{chol:null},{trans:null},{sat:null},{p150LF:true,p150Proof:true},{p150Lact:true,p150Lac:.10001,p150Proof:true},{p150Omit:true},{p150Ban:true},{p150Vet:false},{p150Cow:false},{p150Pen:.00401},{p150WMP:true,p150Whole:4},{p150SMP:true,p150Skim:6.01},{p150CarbM:.1001},{p150CarbF:.1001},{p150Dry:false},{p150Wet:true},{p150Hg:.2},{p150Spice:true},{p150Mace:true,p150Saf:10},{p150GDL:true},{p150Alg:true},{p150Carr:true},{p150Salt283:true},{p150Pap:true},{p150Cur:true},{p150Ann:true},{p150Asp:1,p150Tech:true},{p150Sorb:2000.01,p150Tech:true,p150Flav:true},{p150Fruit:true},{p150Sorb:null},{p150Map:false},{p150Cheese:false},{p150PS:true,p150Proof:true},{p150CS:true,p150Proof:true}])assert(hold150(x),JSON.stringify(x))
{
const cases=[{"p150Cheese": true, "p150B5U1": 500, "p150B5U2": 500, "p150B5U3": 500, "p150B5U4": 100, "p150B5U5": 100, "p150B6U1": 100, "p150B6U2": 100, "p150B6U3": 100, "p150B6U4": 10, "p150B6U5": 10, "p150B7U1": 500, "p150B7U2": 500, "p150B7U3": 500, "p150B7U4": 100, "p150B7U5": 100, "p150B9U": true, "p150B10U": true, "p150EC1": 9, "p150EC2": 9, "p150EC3": 9, "p150EC4": 9, "p150EC5": 9}],errors=[[{"p150B5U5": null}, {"p150B5U1": 501}, {"p150B5U5": 101}, {"p150B6U5": null}, {"p150B6U1": 101}, {"p150B6U5": 11}, {"p150B7U5": null}, {"p150B7U1": 501}, {"p150B7U5": 101}, {"p150B9U": false}, {"p150B10U": false}, {"p150EC1": 10}, {"p150EC1": null}, {"p150EC2": 10}, {"p150EC2": null}, {"p150EC3": 10}, {"p150EC3": null}, {"p150EC4": 10}, {"p150EC4": null}, {"p150EC5": 10}, {"p150EC5": null}]];
for(const [j,q] of cases.entries()){
 assert(!hold150(q),JSON.stringify(check150(q).issues))
 for(const bad of errors[j])assert(hold150({...q,...bad}),JSON.stringify(bad))
}
}
{
const plain={p150Cream:false,p150Dress:false,p150Plain:true,p150MF:.5,fat:.5,sat:null,trans:null,chol:null,mufa:0,pufa:0,kcal:60.5}
const wet={p150Wet:true,p150Dry:false,p150CarbF:.004,p150CarbM:.0005,p150MilkFat:.5}
const plus={p150Tech:true,p150Flav:true,p150Surface:true,p150Sweet:true,p150Area:2,p150Depth:5}
const spice={p150Spice:true,p150Mace:true,p150Saf:10,p150Af:20,p150B1:10,p150Flav:true}
const source={p150CS:true,p150Ca:46,p150CaR:1000,p150Proof:true}
for(const q of [plain,{...plain,p150FF:true,p150Proof:true},{...plain,p150MF:0,fat:0,kcal:56},{...plain,p150MF:3,fat:3,kcal:83,sat:2,trans:0,chol:10,p150LF:true,p150Proof:true},wet,spice,{p150WMP:true,p150Wok:true,p150Whole:4,p150SMP:true,p150Skim:6},{p150Wrap:true,p150Remove:true,p150Enz:true,p150EnzOk:true},{p150Lact:true,p150Lac:.1,p150Proof:true},{p150PH:true,p150Proof:true,p150RDA:100},source,{...source,p150CH:true,p150Ca:92},{p150LS:true,p150Proof:true},{p150SO:10,p150Sul:true},{...plus,p150Sorb:2000},{...plus,p150Fruit:true,p150Sorb:3000},{...plus,p150Ann:true,p150Pap:true,p150Cur:true}])assert(!hold150(q),JSON.stringify([q,check150(q).issues]))
for(const q of [{...plain,p150Water:80.01},{...plain,p150Dress:true},{...plain,p150Poly:1,p150Tech:true},{...plain,p150MF:.51},{...wet,p150CarbF:.00401},{...wet,p150CarbM:.00051},{...wet,p150MilkFat:0},{...spice,p150Saf:10.001},{...spice,p150Af:20.1},{...spice,p150B1:10.1},{...spice,p150Af:9},{...source,p150Ca:45.99},{...source,p150CH:true,p150Ca:91.99},{p150PH:true,p150Proof:true,p150RDA:109},{p150WMP:true,p150Wok:true,p150Whole:4.01},{...plus,p150Fruit:true,p150Sorb:3000.01},{...plus,p150Nat:40,p150Depth:5.01},{...plus,p150Nat:40,p150Area:2.01},{...plus,p150Nat:40,p150Area:null}])assert(hold150(q),JSON.stringify(q))
for(const [k,[t,hi]] of Object.entries({"Asp": ["Aspartame 951", 1000, "191, total including equivalent from any separately authorised INS 962. Check Schedule II name and warnings for phenylketonurics, children with seizure disorders and pregnant or lactating mothers."], "Car": ["Carotenoids", 100, ""], "Chl": ["Copper complexes of chlorophylls and chlorophyllins", 50, ""], "Can": ["Canthaxanthin 161g", 15, "201, flavoured only."], "C3": ["Caramel III 150c", 15000, "201, flavoured only."], "C4": ["Caramel IV 150d", 50000, "201, flavoured only. Include sulphite contribution."], "Ind": ["Indigotine 132", 200, "3, surface only."], "LA": ["Lauric arginate ethyl ester 243", 200, ""], "Nat": ["Natamycin 235", 40, "3 and 80, surface only, 2 mg/dm\u00b2 equivalent and maximum 5 mm depth."], "P": ["Phosphates as phosphorus", 4400, "33, aggregate as P."], "Poly": ["Polysorbates in creaming mixture", 80, "38, per kg of creaming mixture only."], "Red": ["Ponceau 4R 124", 100, "3, surface only."], "Rib": ["Riboflavins", 300, ""], "Nis": ["Nisin 234", 12.5, "233, expressed as nisin."], "Prop": ["Propionic acid and propionates 280\u2013283", 3000, "Sum as propionic acid. Verify salt name. Refer INS 283 due to number and name discrepancy."], "Sun": ["Sunset Yellow FCF 110", 100, "3, surface only."], "Cl": ["Calcium chloride 509", 200, "Cream cheese exception does not cover creamed cottage cheese."], "Beta": ["Vegetable beta-carotenes 160a(ii)", 600, "Coulommiers excluded."], "PGA": ["Propylene glycol alginate 405", 5000, "Separate from INS 401, 402 and 404."]})){
 const q={...plus,['p150'+k]:hi}
 assert(!hold150(q),k);assert(hold150({...q,['p150'+k]:hi+.00001}),k);assert(hold150({...q,p150Tech:false}),k)
 if(['Ind','Nat','Red','Sun'].includes(k))assert(hold150({...q,p150Surface:false}),k)
 if(['Can','C3','C4'].includes(k))assert(hold150({...q,p150Flav:false}),k)
}
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "Pb", "MilkPb", "MilkAs", "M1", "D", "DM", "V37", "V38", "V39", "V40", "V41", "V42", "V43", "V44", "V45", "V46", "V47", "V48", "V49", "V50", "Asp", "Car", "Chl", "Can", "C3", "C4", "Ind", "LA", "Nat", "P", "Poly", "Red", "Rib", "Nis", "Prop", "Sun", "Cl", "Beta", "PGA"])assert(hold150({['p150'+k]:null}),k)
assert(!hold150({...source,p150Ca:150,kcal:92}))
assert(!hold150({...plain,p150Lact:true,p150Lac:0,p150Proof:true}))
assert(hold150({...plain,p150MF:.501,fat:.501,kcal:60.509}))
assert(!hold150({p150Poly:80,p150Tech:true}))
assert(hold150({p150Poly:80.01,p150Tech:true}))
assert.equal(check150({}).energy,92)
assert.equal(check150({}).servings,4)
assert.equal(check150({}).rda.sodium,1)
assert.equal(check150({}).rda.kcal,1.15)
const hist=code.find(x=>x.includes("getElementById('cf150')"))
let variant=1,nums=[80,21,.5,6,4],outs=nums.map(()=>({})),host={querySelector:()=>({value:variant}),querySelectorAll:k=>k==='input'?nums.map(valueAsNumber=>({valueAsNumber})):outs.map(out=>({querySelector:()=>out}))}
new Function('document',hist)({getElementById:k=>k==='cf150'?host:{querySelectorAll:()=>[]}})
assert.equal(outs[1].textContent,'Review');nums[1]=0;host.oninput();assert.equal(outs[1].textContent,'No minimum')
variant=2;host.oninput();assert.equal(outs[1].textContent,'Review');nums[1]=4;host.oninput();assert.equal(outs[1].textContent,'Within')
nums[0]=NaN;host.oninput();assert.equal(outs[1].textContent,'Pending')
assert(html.includes('Category 01.6.1 (26)'))
assert.deepStrictEqual(rows.map(x=>x[0]),Array.from({length:703},(_,i)=>i+1))
assert(rows.slice(0,150).every(r=>r[4]==='Full audit completed'))
}

console.log('150 Cottage cheese • limits, evidence and nutrition tests passed')

{
 const id=rows[150-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 150 ·'))
 assert(g.tableRows().length===rows[150-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,51)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p150\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [150,150-1,150]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==150,e.name)
 }
 form.elements=[]
 console.log('150 product fields verified',names.length)
}



const check151=o=>calc('Caraway spice',{...sample,p151Panel:true,p151Label:true,p151Lab:true,p151Use:true,p151Id:true,p151SO:0,p151Tol:true,p151Af:30,p151B1:15,p151Cu:30,p151As:5,p151Sn:250,p151Cd:1.5,p151Hg:1,p151Me:0.25,p151Mel:2.5,p151A0:500,p151A1:2000,p151A2:200,p151A3:200,p151A4:70,p151A5:32,p151A6:200,p151A7:1000,p151A8:200,p151A9:2000,p151A10:150,p151A0:0,p151A1:0,p151A2:0,p151A3:0,p151A4:0,p151A5:0,p151A6:0,p151A7:0,p151A8:0,p151A9:0,p151A10:0,p151Ext:1,p151Inorg:.02,p151Dam:1,p151LeadWet:true,p151Dry:true,p151Ash:8,p151HCl:1.5,p151Map:true,p151Auth:true,p151Aid:true,p151Basis:true,p151Treatment:true,p151Residue:true,p151Limit:.1,p151Fallback:true,p151Result:.1,added:0,animal:false,chol:0,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:238,"p151Whole": true, "p151Powder": false, "p151B7U1": 10000000, "p151B7U2": 10000000, "p151B7U3": 1000000, "p151B7U4": 1000000, "p151B7U5": 1000000, "p151B8U1": 100000, "p151B8U2": 100000, "p151B8U3": 10000, "p151B8U4": 10000, "p151B8U5": 10000, "p151B9U1": 1000, "p151B9U2": 1000, "p151B9U3": 100, "p151B9U4": 100, "p151B9U5": 100, "p151B10U1": 1000, "p151B10U2": 1000, "p151B10U3": 100, "p151B10U4": 100, "p151B10U5": 100, "p151B11U": true, "p151B12U1": 1000, "p151B12U2": 1000, "p151B12U3": 100, "p151B12U4": 100, "p151B12U5": 100, "p151B13U1": 10000, "p151B13U2": 10000, "p151B13U3": 1000, "p151B13U4": 1000, "p151B13U5": 1000, "p151Packed": true, "p151Vol": 2.5, "p151BlondPowder": false, "p151Water": 13, "p151Pb": 8.7,...o}), hold151=o=>check151(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold151({}),JSON.stringify(check151({}).issues))
for(let x of [{p151Id:false},{p151Panel:false},{p151Lab:false},{p151Label:false},{p151Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p151SO:10},{p151Tol:false},{p151Other:true},{p151LS:true,p151Proof:true,sodium:121},{p151Free:true,p151Proof:true},{p151FH:true,p151Proof:true},{p151FS:true},{p151Af:30.0001},{p151B1:15.0001},{p151Cu:30.0001},{p151As:5.0001},{p151Sn:250.0001},{p151Cd:1.5001},{p151Hg:1.0001},{p151Me:0.2501},{p151Mel:2.5001},{p151A0:500.0001},{p151A1:2000.0001},{p151A2:200.0001},{p151A3:200.0001},{p151A4:70.0001},{p151A5:32.0001},{p151A6:200.0001},{p151A7:1000.0001},{p151A8:200.0001},{p151A9:2000.0001},{p151A10:150.0001},{p151Whole:false},{p151Powder:true},{p151Ext:1.01},{p151Inorg:.02001},{p151Ext:.5},{p151Dam:1.01},{p151Vol:2.49999},{p151Vol:null},{p151Water:13.01},{p151Pb:8.701},{p151Bad:true},{p151Auth:false},{p151Basis:false},{p151Aid:false},{p151Residue:false},{p151Result:.101},{p151Limit:.2},{p151Org:true},{p151Add:true},{p151Af:14},{p151Hg:.2},{p151Omit:true},{added:1},{animal:true},{oil:true},{p151Ash:8.01},{p151HCl:1.51},{p151Ash:1.4},{p151Wet:true},{p151LeadDry:true},{p151Sprinkler:true},{p151Treatment:false}])assert(hold151(x),JSON.stringify(x))
{
const cases=[{"p151Whole": true, "p151Powder": false, "p151B7U1": 10000000, "p151B7U2": 10000000, "p151B7U3": 1000000, "p151B7U4": 1000000, "p151B7U5": 1000000, "p151B8U1": 100000, "p151B8U2": 100000, "p151B8U3": 10000, "p151B8U4": 10000, "p151B8U5": 10000, "p151B9U1": 1000, "p151B9U2": 1000, "p151B9U3": 100, "p151B9U4": 100, "p151B9U5": 100, "p151B10U1": 1000, "p151B10U2": 1000, "p151B10U3": 100, "p151B10U4": 100, "p151B10U5": 100, "p151B11U": true, "p151B12U1": 1000, "p151B12U2": 1000, "p151B12U3": 100, "p151B12U4": 100, "p151B12U5": 100, "p151B13U1": 10000, "p151B13U2": 10000, "p151B13U3": 1000, "p151B13U4": 1000, "p151B13U5": 1000, "p151Packed": true, "p151Vol": 2.5, "p151BlondPowder": false, "p151Water": 13, "p151Pb": 8.7}, {"p151Whole": false, "p151Powder": true, "p151B14U1": 10000000, "p151B14U2": 10000000, "p151B14U3": 1000000, "p151B14U4": 1000000, "p151B14U5": 1000000, "p151B15U1": 100000, "p151B15U2": 100000, "p151B15U3": 10000, "p151B15U4": 10000, "p151B15U5": 10000, "p151B16U1": 1000, "p151B16U2": 1000, "p151B16U3": 100, "p151B16U4": 100, "p151B16U5": 100, "p151B17U1": 1000, "p151B17U2": 1000, "p151B17U3": 100, "p151B17U4": 100, "p151B17U5": 100, "p151B18U": true, "p151B19U1": 1000, "p151B19U2": 1000, "p151B19U3": 100, "p151B19U4": 100, "p151B19U5": 100, "p151B20U1": 10000, "p151B20U2": 10000, "p151B20U3": 1000, "p151B20U4": 1000, "p151B20U5": 1000, "p151Packed": true, "p151Vol": 1.33, "p151BlondPowder": true, "p151Water": 12, "p151Pb": 8.8}],errors=[[{"p151B7U5": null}, {"p151B7U1": 10000001}, {"p151B7U5": 1000001}, {"p151B8U5": null}, {"p151B8U1": 100001}, {"p151B8U5": 10001}, {"p151B9U5": null}, {"p151B9U1": 1001}, {"p151B9U5": 101}, {"p151B10U5": null}, {"p151B10U1": 1001}, {"p151B10U5": 101}, {"p151B11U": false}, {"p151B12U5": null}, {"p151B12U1": 1001}, {"p151B12U5": 101}, {"p151B13U5": null}, {"p151B13U1": 10001}, {"p151B13U5": 1001}], [{"p151B14U5": null}, {"p151B14U1": 10000001}, {"p151B14U5": 1000001}, {"p151B15U5": null}, {"p151B15U1": 100001}, {"p151B15U5": 10001}, {"p151B16U5": null}, {"p151B16U1": 1001}, {"p151B16U5": 101}, {"p151B17U5": null}, {"p151B17U1": 1001}, {"p151B17U5": 101}, {"p151B18U": false}, {"p151B19U5": null}, {"p151B19U1": 1001}, {"p151B19U5": 101}, {"p151B20U5": null}, {"p151B20U1": 10001}, {"p151B20U5": 1001}]];
for(const [j,q] of cases.entries()){
 assert(!hold151(q),JSON.stringify(check151(q).issues))
 for(const bad of errors[j])assert(hold151({...q,...bad}),JSON.stringify(bad))
}
}
{
const powder={"p151Whole": false, "p151Powder": true, "p151B14U1": 10000000, "p151B14U2": 10000000, "p151B14U3": 1000000, "p151B14U4": 1000000, "p151B14U5": 1000000, "p151B15U1": 100000, "p151B15U2": 100000, "p151B15U3": 10000, "p151B15U4": 10000, "p151B15U5": 10000, "p151B16U1": 1000, "p151B16U2": 1000, "p151B16U3": 100, "p151B16U4": 100, "p151B16U5": 100, "p151B17U1": 1000, "p151B17U2": 1000, "p151B17U3": 100, "p151B17U4": 100, "p151B17U5": 100, "p151B18U": true, "p151B19U1": 1000, "p151B19U2": 1000, "p151B19U3": 100, "p151B19U4": 100, "p151B19U5": 100, "p151B20U1": 10000, "p151B20U2": 10000, "p151B20U3": 1000, "p151B20U4": 1000, "p151B20U5": 1000, "p151Packed": true, "p151Vol": 1.33, "p151BlondPowder": true, "p151Water": 12, "p151Pb": 8.8},wet={p151Dry:false,p151Wet:true,p151Vol:2.175,p151Ash:6.96,p151HCl:1.305},omit={p151Omit:true,p151ExProof:true,p151Panel:false,kcal:null},black={p151Black:true,p151Water:12,p151Pb:8.8,p151Ash:9,p151HCl:2,p151Vol:1.5},blackPowder={...powder,p151BlondPowder:false,p151BlackPowder:true,p151Vol:2.25};
for(const q of [{p151SO:10,p151Sul:true},{p151LS:true,p151Proof:true,sodium:120},{p151FS:true,p151Proof:true},wet,omit,black,blackPowder,powder,{p151LeadWet:false,p151LeadDry:true,p151Pb:10},{p151Org:true,p151OrgOK:true,p151LOQ:.002,p151Result:.005},{p151Ext:.5,p151Inorg:.01},{p151Ext:0,p151Inorg:0}])assert(!hold151(q),JSON.stringify(check151(q).issues))
for(const [base,q] of [[powder,{p151Packed:false}],[powder,{p151BlondPowder:false}],[powder,{p151BlackPowder:true}],[powder,{p151Vol:1.32999}],[powder,{p151Water:12.01}],[blackPowder,{p151Vol:2.24999}],[black,{p151Vol:1.49999}],[black,{p151Ash:9.01}],[black,{p151HCl:2.01}],[black,{p151Water:12.01}],[wet,{p151Vol:2.17499}],[wet,{p151Ash:6.9601}],[omit,{p151Free:true,p151Proof:true}],[{},{p151Org:true,p151OrgOK:true,p151LOQ:.002,p151Result:.0051}]])assert(hold151({...base,...q}),JSON.stringify(q))
}

console.log('151 Caraway spice • limits, evidence and nutrition tests passed')

{
 const id=rows[151-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 151 ·'))
 assert(g.tableRows().length===rows[151-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,49)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p151\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [151,151-1,151]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==151,e.name)
 }
 form.elements=[]
 console.log('151 product fields verified',names.length)
}



const check152=o=>calc('Coulommiers cheese',{...sample,p152Panel:true,p152Label:true,p152Lab:true,p152Use:true,p152Id:true,p152SO:0,p152Tol:true,p152Cu:30,p152As:1.1,p152Sn:250,p152Cd:1.5,p152Hg:1,p152Me:0.25,p152Mel:2.5,p152Pb:0.02,p152MilkPb:0.02,p152MilkAs:0.1,p152M1:0.5,p152D:0.05,p152DM:0.05,p152V36:0.001,p152V37:0.0003,p152V38:0.001,p152V39:0.001,p152V40:0.001,p152V41:0.001,p152V42:0.001,p152V43:0.001,p152V44:0.001,p152V45:0.001,p152V46:0.001,p152V47:0.001,p152V48:0.001,p152V49:0.001,p152Asp:0,p152Car:0,p152Chl:0,p152Ind:0,p152LA:0,p152Nat:0,p152P:0,p152Red:0,p152Rib:0,p152Nis:0,p152Prop:0,p152Sun:0,p152Cl:0,p152PGA:0,p152Sorb:0,"p152Cheese": true, "p152B4U1": 500, "p152B4U2": 500, "p152B4U3": 500, "p152B4U4": 100, "p152B4U5": 100, "p152B5U1": 100, "p152B5U2": 100, "p152B5U3": 100, "p152B5U4": 10, "p152B5U5": 10, "p152B6U1": 500, "p152B6U2": 500, "p152B6U3": 500, "p152B6U4": 100, "p152B6U5": 100, "p152B8U": true, "p152B9U": true, "p152EC1": 9, "p152EC2": 9, "p152EC3": 9, "p152EC4": 9, "p152EC5": 9,p152Map:true,p152Milk:true,p152Vet:true,p152Cow:true,p152Pen:.004,p152Dry:true,p152CarbF:.1,p152CarbM:.1,p152Cold:true,p152Unripened:true,p152Enz:true,p152Basis:true,p152Lac:3,p152Water:56,p152MF:20.24,p152Salt:.1,p152Na:40.66,protein:10,carb:4,sugar:3,added:0,fat:20.24,sat:10,trans:0,mufa:1,pufa:.4,omega3:0,omega6:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:238.16,...o}), hold152=o=>check152(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold152({}),JSON.stringify(check152({}).issues))
for(let x of [{p152Id:false},{p152Panel:false},{p152Lab:false},{p152Label:false},{p152Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p152SO:10},{p152Tol:false},{p152Other:true},{p152LS:true,p152Proof:true,sodium:121},{p152Free:true,p152Proof:true},{p152FH:true,p152Proof:true},{p152FS:true},{p152Cu:30.0001},{p152As:1.1001},{p152Sn:250.0001},{p152Cd:1.5001},{p152Hg:1.0001},{p152Me:0.2501},{p152Mel:2.5001},{p152Pb:0.0201},{p152MilkPb:0.0201},{p152MilkAs:0.10010000000000001},{p152M1:0.5001},{p152D:0.050100000000000006},{p152DM:0.050100000000000006},{p152V36:0.0011},{p152V37:0.00039999999999999996},{p152V38:0.0011},{p152V39:0.0011},{p152V40:0.0011},{p152V41:0.0011},{p152V42:0.0011},{p152V43:0.0011},{p152V44:0.0011},{p152V45:0.0011},{p152V46:0.0011},{p152V47:0.0011},{p152V48:0.0011},{p152V49:0.0011},{p152Asp:1000.0001},{p152Car:100.0001},{p152Chl:50.0001},{p152Ind:200.0001},{p152LA:200.0001},{p152Nat:40.0001},{p152P:4400.0001},{p152Red:100.0001},{p152Rib:300.0001},{p152Nis:12.5001},{p152Prop:3000.0001},{p152Sun:100.0001},{p152Cl:200.0001},{p152PGA:5000.0001},{p152Sorb:2000.0001},{p152Water:56.0001},{p152MF:20.23999},{p152MF:20.241},{p152Water:null},{oil:true},{p152Cold:false},{p152Milk:false},{p152Wrap:true},{p152Enz:false},{p152Unripened:false},{p152OtherIngredient:true},{p152Lac:3.01},{added:.1},{p152Na:42},{p152Basis:false},{animal:false},{chol:null},{trans:null},{sat:null},{p152Lact:true,p152Lac:.10001,p152Proof:true},{p152Omit:true},{p152Ban:true},{p152Vet:false},{p152Cow:false},{p152Pen:.00401},{p152WMP:true,p152Whole:4.01},{p152SMP:true,p152Skim:6.01},{p152CarbM:.1001},{p152CarbF:.1001},{p152Dry:false},{p152Wet:true},{p152Hg:.2},{p152Beta:true},{p152Can:true},{p152C3:true},{p152C4:true},{p152Poly:true},{p152GDL:true},{p152Alg:true},{p152Carr:true},{p152Salt283:true},{p152Pap:true},{p152Cur:true},{p152Ann:true},{p152Asp:1,p152Tech:true},{p152Map:false},{p152Cheese:false},{p152PS:true,p152Proof:true},{p152CS:true,p152Proof:true}])assert(hold152(x),JSON.stringify(x))
{
const cases=[{"p152Cheese": true, "p152B4U1": 500, "p152B4U2": 500, "p152B4U3": 500, "p152B4U4": 100, "p152B4U5": 100, "p152B5U1": 100, "p152B5U2": 100, "p152B5U3": 100, "p152B5U4": 10, "p152B5U5": 10, "p152B6U1": 500, "p152B6U2": 500, "p152B6U3": 500, "p152B6U4": 100, "p152B6U5": 100, "p152B8U": true, "p152B9U": true, "p152EC1": 9, "p152EC2": 9, "p152EC3": 9, "p152EC4": 9, "p152EC5": 9}],errors=[[{"p152B4U5": null}, {"p152B4U1": 501}, {"p152B4U5": 101}, {"p152B5U5": null}, {"p152B5U1": 101}, {"p152B5U5": 11}, {"p152B6U5": null}, {"p152B6U1": 501}, {"p152B6U5": 101}, {"p152B8U": false}, {"p152B9U": false}, {"p152EC1": 10}, {"p152EC1": null}, {"p152EC2": 10}, {"p152EC2": null}, {"p152EC3": 10}, {"p152EC3": null}, {"p152EC4": 10}, {"p152EC4": null}, {"p152EC5": 10}, {"p152EC5": null}]];
for(const [j,q] of cases.entries()){
 assert(!hold152(q),JSON.stringify(check152(q).issues))
 for(const bad of errors[j])assert(hold152({...q,...bad}),JSON.stringify(bad))
}
}
{
const wet={p152Wet:true,p152Dry:false,p152CarbF:.02024,p152CarbM:.004,p152MilkFat:4},plus={p152Tech:true,p152Surface:true,p152Sweet:true,p152Area:2,p152Depth:5};
for(const q of [wet,{p152WMP:true,p152Whole:4,p152SMP:true,p152Skim:6},{p152Wrap:true,p152Remove:true},{p152Lact:true,p152Lac:.1,p152Proof:true},{p152PH:true,p152Proof:true,p152RDA:50},{p152CS:true,p152Proof:true,p152Ca:150,p152CaR:1000},{p152LS:true,p152Proof:true},{p152SO:10,p152Sul:true},{...plus,p152Ann:true,p152Pap:true,p152Cur:true}])assert(!hold152(q),JSON.stringify([q,check152(q).issues]))
for(const q of [{...wet,p152CarbF:.020241},{...wet,p152CarbM:.00401},{...wet,p152MilkFat:0},{...plus,p152Nat:40,p152Depth:5.01},{...plus,p152Nat:40,p152Area:2.01},{...plus,p152Nat:40,p152Area:null},{p152MF:20.24,p152Water:55.99}])assert(hold152(q),JSON.stringify(q))
for(const [k,[t,hi]] of Object.entries({"Asp": ["Aspartame 951", 1000, "191. Total including applicable aspartame equivalent. Verify packed sale and L&D Schedule II sweetener warnings."], "Car": ["Carotenoids", 100, "Verify individual INS, exclude vegetable beta-carotenes separately."], "Chl": ["Copper complexes of chlorophylls and chlorophyllins", 50, ""], "Ind": ["Indigotine 132", 200, "3, surface only."], "LA": ["Lauric arginate ethyl ester 243", 200, ""], "Nat": ["Natamycin 235", 40, "3 and 80, surface only, 2 mg/dm\u00b2 and maximum 5 mm depth; verify compatibility with characteristic moulds."], "P": ["Phosphates as phosphorus", 4400, "33, aggregate as P."], "Red": ["Ponceau 4R 124", 100, "3, surface only."], "Rib": ["Riboflavins", 300, ""], "Nis": ["Nisin 234", 12.5, "233, expressed as nisin."], "Prop": ["Propionic acid and propionates 280\u2013283", 3000, "Sum as propionic acid; verify salt name and printed INS 283 discrepancy."], "Sun": ["Sunset Yellow FCF 110", 100, "3, surface only."], "Cl": ["Calcium chloride 509", 200, "Not the cream cheese exception."], "PGA": ["Propylene glycol alginate 405", 5000, ""], "Sorb": ["Sorbates", 2000, "42 as sorbic acid; 223 higher ceiling does not apply to plain named cheese."]})){
 const q={...plus,['p152'+k]:hi}
 assert(!hold152(q),k);assert(hold152({...q,['p152'+k]:hi+.00001}),k);assert(hold152({...q,p152Tech:false}),k)
 if(['Ind','Nat','Red','Sun'].includes(k))assert(hold152({...q,p152Surface:false}),k)
}
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "Pb", "MilkPb", "MilkAs", "M1", "D", "DM", "V36", "V37", "V38", "V39", "V40", "V41", "V42", "V43", "V44", "V45", "V46", "V47", "V48", "V49", "Asp", "Car", "Chl", "Ind", "LA", "Nat", "P", "Red", "Rib", "Nis", "Prop", "Sun", "Cl", "PGA", "Sorb"])assert(hold152({['p152'+k]:null}),k)
}

console.log('152 Coulommiers cheese • limits, evidence and nutrition tests passed')

{
 const id=rows[152-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 152 ·'))
 assert(g.tableRows().length===rows[152-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,50)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p152\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [152,152-1,152]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==152,e.name)
 }
 form.elements=[]
 console.log('152 product fields verified',names.length)
}



const check153=o=>calc('Country or Indian liquor',{...sample,p153Res:1,p153Acid:100,p153Higher:250,p153Meth:50,p153Est:150,p153Fur:12,p153Ald:35,p153As:0.25,p153Cd:0.01,p153Cu:5,p153Pb:0.2,p153Hg:1,p153Me:0.25,p153Sn:250,p153Mel:2.5,p153Agar:100,p153HCN:5,p153Hyp:1,p153A0:200,p153A1:5,p153A2:50000,p153A3:50000,p153A4:600,p153A5:5000,p153A6:25,p153A7:300,p153A8:440,p153A9:120,p153A10:200,p153A11:5000,p153A12:100,unit:"ml",density:1,p153ABV:40,p153Dec:41,p153Size:200,p153Warn:1.5,p153Id:true,p153Lab:true,p153Use:true,p153Label:true,p153Basis:true,p153Micro:true,p153Plain:true,p153Bottle:true,p153NoColour:true,p153Sul:true,p153Tech:true,...o}), hold153=o=>check153(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold153({}),JSON.stringify(check153({}).issues))
for(let x of [{p153Res:1.0001},{p153Acid:100.0001},{p153Higher:250.0001},{p153Meth:50.0001},{p153Est:150.0001},{p153Fur:12.0001},{p153Ald:35.0001},{p153As:0.2501},{p153Cd:0.0101},{p153Cu:5.0001},{p153Pb:0.2001},{p153Hg:1.0001},{p153Me:0.2501},{p153Sn:250.0001},{p153Mel:2.5001},{p153Agar:100.0001},{p153HCN:5.0001},{p153Hyp:1.0001},{p153A0:200.0001},{p153A1:5.0001},{p153A2:50000.0001},{p153A3:50000.0001},{p153A4:600.0001},{p153A5:5000.0001},{p153A6:25.0001},{p153A7:300.0001},{p153A8:440.0001},{p153A9:120.0001},{p153A10:200.0001},{p153A11:5000.0001},{p153A12:100.0001},{p153Plain:false},{p153Blend:true},{p153ABV:18.99,p153Dec:19},{p153ABV:43.01,p153Dec:43},{p153Dec:38.999},{p153Dec:41.001},{p153Size:90,p153Dec:41.51},{p153Size:91,p153Dec:41.5},{p153Size:201},{p153Warn:1.49},{p153Bulk:true},{p153Id:false},{p153Label:false},{p153Lab:false},{p153Use:false},{p153Micro:false},{p153Basis:false},{p153NoColour:false},{p153Ban:true},{p153Can:true},{p153Can:true,p153Bottle:false,p153Sn:151},{p153A10:10,p153Sul:false},{p153Age:true,p153Young:1,p153AgeText:2},{p153Mature:true,p153Years:.99},{p153Drink:true,p153Count:6.2},{p153Pot:true},{p153GI:true},{p153Composite:true},{p153Apple:true},{p153Mace:true},{p153Tech:false},{claim:true},{other:true},{showEnergy:true}])assert(hold153(x),JSON.stringify(x))

const blend={p153Plain:false,p153Blend:true,p153Acid:50,p153Est:100},energy={showEnergy:true,p153Energy:true,ethanol:31.56,kcal:468.92};
for(const q of [blend,energy,{p153ABV:19,p153Dec:19},{p153ABV:43,p153Dec:43},{p153ABV:19.7,p153Dec:20},{p153ABV:20.3,p153Dec:20},{p153ABV:19.5,p153Dec:20,p153Size:90},{p153ABV:20.5,p153Dec:21},{p153Size:90,p153Dec:41.5},{p153Size:201,p153Warn:3},{p153Mature:true,p153Years:1,p153Age:true,p153Young:1,p153AgeText:1},{p153Drink:true,p153Count:6.3},{p153Can:true,p153Bottle:false,p153Sn:150},{p153A10:9.99,p153Sul:false},{p153Pot:true,p153PotMark:true},{p153GI:true,p153GIok:true},{p153Mace:true,p153Saf:10},{p153Apple:true,p153Pat:50},{p153Composite:true,p153Af:20,p153B1:10}])assert(!hold153(q),JSON.stringify([q,check153(q).issues]))
for(const q of [{...blend,p153Acid:50.0001},{...blend,p153Est:100.0001},{...energy,kcal:468.94},{p153ABV:19.6999,p153Dec:20},{p153ABV:20.3001,p153Dec:20},{p153ABV:19.4999,p153Dec:20,p153Size:90},{p153ABV:19.5,p153Dec:20,p153Size:91},{p153ABV:19.5,p153Dec:20,p153Size:90,p153Bottle:false},{p153Composite:true,p153Af:9,p153B1:10},{p153Pat:50.01,p153Apple:true},{p153Saf:10.01,p153Mace:true}])assert(hold153(q),JSON.stringify(q))
assert(!c.PMSVProductReviews.get(rows[152][13]).markup().includes('data-ar-value'))

console.log('153 Country or Indian liquor • limits, evidence and nutrition tests passed')

{
 const id=rows[153-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 153 ·'))
 assert(g.tableRows().length===rows[153-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,52)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p153\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [153,153-1,153]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==153,e.name)
 }
 form.elements=[]
 console.log('153 product fields verified',names.length)
}



const check154=o=>calc('Couscous',{...sample,p154Panel:true,p154Label:true,p154Lab:true,p154Use:true,p154Id:true,p154SO:0,p154Tol:true,p154Mel:2.5,p154Pb:2.5,p154Cu:30,p154As:1.1,p154Sn:250,p154Cd:1.5,p154Hg:1,p154Me:0.25,p154Af:15,p154B1:10,p154OTA:5,p154DON:1000,p154C3:50000,p154C4:2500,p154Su:200,p154C3:0,p154C4:0,p154Su:0,p154Fine:true,p154FinePc:20,p154Coarse:80,p154MediumPc:0,p154Water:13,p154Ash:1.1,p154AshDry:true,p154Below:3,p154Above:3,p154Within:94,p154Basis:true,p154Wheat:true,p154Dry:true,p154Map:true,p154Risk:true,p154Raw:true,p154Doses:true,added:0,animal:false,chol:0,...o}), hold154=o=>check154(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold154({}),JSON.stringify(check154({}).issues))
for(let x of [{p154Id:false},{p154Panel:false},{p154Lab:false},{p154Label:false},{p154Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p154SO:10},{p154Tol:false},{p154Other:true},{p154LS:true,p154Proof:true,sodium:121},{p154Free:true,p154Proof:true},{p154FH:true,p154Proof:true},{p154FS:true},{p154Mel:2.5001},{p154Pb:2.5001},{p154Cu:30.0001},{p154As:1.1001},{p154Sn:250.0001},{p154Cd:1.5001},{p154Hg:1.0001},{p154Me:0.2501},{p154Af:15.0001},{p154B1:10.0001},{p154OTA:5.0001},{p154DON:1000.0001},{p154C3:50000.0001},{p154C4:2500.0001},{p154Su:200.0001},{p154FinePc:19.99},{p154FinePc:30.01},{p154Coarse:79.9},{p154Ash:1.1001},{p154Water:13.01},{p154Below:3.001,p154Within:93.999},{p154Within:93.9},{p154Medium:true},{p154Fine:false},{p154MediumPc:null},{p154Wheat:false},{p154Gluten:true},{p154Raw:false},{p154Map:false},{p154Risk:false},{p154Doses:false},{p154C3:1},{p154Su:1},{p154Omit:true},{p154Added:true},{p154AshDry:false},{p154AshWet:true},{p154Af:9},{p154Hg:.2},{p154Dry:false}])assert(hold154(x),JSON.stringify(x))

for(const q of [ {p154FinePc:30,p154Coarse:70},{p154Fine:false,p154Medium:true,p154FinePc:0,p154Coarse:25,p154MediumPc:75},{p154Fine:false,p154Medium:true,p154FinePc:0,p154Coarse:30,p154MediumPc:70},{p154AshDry:false,p154AshWet:true,p154Ash:.957},{p154Below:0,p154Above:6,p154Within:94}])assert(!hold154(q),JSON.stringify([q,check154(q).issues]))
const rte={p154Dry:false,p154RTE:true,p154E1:10,p154E2:10,p154E3:0,p154E4:100,p154E5:11,p154Sal:true,p154Lis:true};
assert(!hold154(rte),JSON.stringify(check154(rte).issues));assert(!hold154({...rte,p154RTE:false,p154Pasta:true,p154Lis:false}));
for(const q of [{p154E1:11},{p154E4:101},{p154E2:null},{p154Sal:false},{p154Lis:false},{p154Dry:true}])assert(hold154({...rte,...q}),JSON.stringify(q))
assert(hold154({p154Fine:false,p154Medium:true,p154FinePc:0,p154Coarse:24.999,p154MediumPc:75.001}))

console.log('154 Couscous • limits, evidence and nutrition tests passed')

{
 const id=rows[154-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 154 ·'))
 assert(g.tableRows().length===rows[154-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,31)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p154\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [154,154-1,154]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==154,e.name)
 }
 form.elements=[]
 console.log('154 product fields verified',names.length)
}



const check155=o=>calc('Cow Milk',{...sample,p155Panel:true,p155Label:true,p155Lab:true,p155Use:true,p155Id:true,p155P:1500,p155U:700,p155Mel:2.5,p155Pb:0.02,p155Cu:30,p155As:0.1,p155Sn:250,p155Cd:1.5,p155Hg:1,p155Me:0.25,p155M1:0.5,p155R39:0.05,p155R40:0.02,p155R41:0.02,p155R42:0.01,p155R43:0.1,p155R44:0.2,p155R45:0.05,p155R46:0.01,p155R47:0.05,p155R48:0.1,p155R49:0.05,p155R50:0.05,p155R51:0.07,p155R52:0.02,p155R53:0.02,p155R54:0.05,p155R55:0.05,p155R56:0.01,p155R57:0.02,p155R58:0.05,p155R59:0.1,p155R60:0.05,p155R61:0.05,p155R62:0.01,p155R63:0.01,p155R64:0.5,p155R65:0.02,p155R66:0.1,p155R67:0.01,p155R68:0.02,p155R69:0.1,p155R70:0.05,p155R71:0.02,p155R72:0.1,p155R73:0.1,p155R74:0.01,p155R75:0.02,p155R76:0.04,p155R77:0.01,p155R78:0.02,p155R79:0.01,p155R80:0.01,p155R81:0.01,p155R82:0.05,p155R83:0.05,p155R84:0.01,p155R85:0.03,p155R86:0.01,p155R87:0.05,p155R88:0.05,p155R89:0.05,p155R90:0.05,p155R91:0.01,p155R92:0.01,p155R94:0.001,p155R95:0.0003,p155R96:0.001,p155R97:0.001,p155R98:0.001,p155R99:0.001,p155R100:0.001,p155R101:0.001,p155R102:0.001,p155R103:0.001,p155R104:0.001,p155R105:0.001,p155R106:0.001,p155R107:0.001,p155R108:0.01,p155R109:0.01,p155R110:0.1,p155R111:0.004,p155R112:0.03,p155R113:0.1,p155R114:0.1,p155R115:0.06,p155R116:0.045,p155R117:0.125,p155R118:0.1,p155R119:0.015,p155R120:0.15,p155R121:0.01,p155R122:0.1,p155R123:0.2,p155R124:0.01,p155R125:0.15,p155R126:0.002,p155R127:0.015,p155R128:1.5,p155R129:0.01,p155R130:0.01,p155R131:0.004,p155R132:0.2,p155R133:0.01,p155R134:0.01,p155R135:0.01,p155R136:0.025,p155R137:0.01,p155R138:0.01,p155R139:0.1,p155R140:0.01,p155R141:0.05,p155R142:0.1,p155R143:0.1,p155Paraquat:0.01,p155P:0,p155N:.5,p155SNF:8.3,p155Tol:true,p155Ratio:90,p155Treat:true,p155Cold:true,p155Safe:true,p155Route:3,p155Temp:72,p155Time:15,p155Ph:true,p155Cool:4,p155Life:7,p155Expiry:true,p155Sal:true,p155Lis:true,p155A0:50000,p155A1:30001,p155A2:30001,p155A3:30000,p155A4:0,p155C0:9,p155C1:0,p155C2:0,p155C3:0,p155C4:0,protein:3.19,fat:3.2,sat:1.6,trans:0,mufa:.8,pufa:.8,omega3:0,omega6:0,carb:5,sugar:5,added:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sodium:53.95,kcal:61.56,...o}), hold155=o=>check155(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold155({}),JSON.stringify(check155({}).issues))
for(let x of [{p155Id:false},{p155Panel:false},{p155Lab:false},{p155Label:false},{p155Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p155P:1500.0001},{p155U:700.0001},{p155Mel:2.5001},{p155Pb:0.0201},{p155Cu:30.0001},{p155As:0.10010000000000001},{p155Sn:250.0001},{p155Cd:1.5001},{p155Hg:1.0001},{p155Me:0.2501},{p155M1:0.5001},{p155R39:0.050100000000000006},{p155R40:0.0201},{p155R41:0.0201},{p155R42:0.0101},{p155R43:0.10010000000000001},{p155R44:0.2001},{p155R45:0.050100000000000006},{p155R46:0.0101},{p155R47:0.050100000000000006},{p155R48:0.10010000000000001},{p155R49:0.050100000000000006},{p155R50:0.050100000000000006},{p155R51:0.07010000000000001},{p155R52:0.0201},{p155R53:0.0201},{p155R54:0.050100000000000006},{p155R55:0.050100000000000006},{p155R56:0.0101},{p155R57:0.0201},{p155R58:0.050100000000000006},{p155R59:0.10010000000000001},{p155R60:0.050100000000000006},{p155R61:0.050100000000000006},{p155R62:0.0101},{p155R63:0.0101},{p155R64:0.5001},{p155R65:0.0201},{p155R66:0.10010000000000001},{p155R67:0.0101},{p155R68:0.0201},{p155R69:0.10010000000000001},{p155R70:0.050100000000000006},{p155R71:0.0201},{p155R72:0.10010000000000001},{p155R73:0.10010000000000001},{p155R74:0.0101},{p155R75:0.0201},{p155R76:0.040100000000000004},{p155R77:0.0101},{p155R78:0.0201},{p155R79:0.0101},{p155R80:0.0101},{p155R81:0.0101},{p155R82:0.050100000000000006},{p155R83:0.050100000000000006},{p155R84:0.0101},{p155R85:0.0301},{p155R86:0.0101},{p155R87:0.050100000000000006},{p155R88:0.050100000000000006},{p155R89:0.050100000000000006},{p155R90:0.050100000000000006},{p155R91:0.0101},{p155R92:0.0101},{p155R94:0.0011},{p155R95:0.00039999999999999996},{p155R96:0.0011},{p155R97:0.0011},{p155R98:0.0011},{p155R99:0.0011},{p155R100:0.0011},{p155R101:0.0011},{p155R102:0.0011},{p155R103:0.0011},{p155R104:0.0011},{p155R105:0.0011},{p155R106:0.0011},{p155R107:0.0011},{p155R108:0.0101},{p155R109:0.0101},{p155R110:0.10010000000000001},{p155R111:0.0041},{p155R112:0.0301},{p155R113:0.10010000000000001},{p155R114:0.10010000000000001},{p155R115:0.0601},{p155R116:0.0451},{p155R117:0.1251},{p155R118:0.10010000000000001},{p155R119:0.015099999999999999},{p155R120:0.15009999999999998},{p155R121:0.0101},{p155R122:0.10010000000000001},{p155R123:0.2001},{p155R124:0.0101},{p155R125:0.15009999999999998},{p155R126:0.0021},{p155R127:0.015099999999999999},{p155R128:1.5001},{p155R129:0.0101},{p155R130:0.0101},{p155R131:0.0041},{p155R132:0.2001},{p155R133:0.0101},{p155R134:0.0101},{p155R135:0.0101},{p155R136:0.0251},{p155R137:0.0101},{p155R138:0.0101},{p155R139:0.10010000000000001},{p155R140:0.0101},{p155R141:0.050100000000000006},{p155R142:0.10010000000000001},{p155R143:0.10010000000000001},{p155Paraquat:0.0101},{p155SNF:8.299},{p155N:.51},{sodium:53.951},{p155P:1},{p155Other:true},{p155Temp:71.99},{p155Time:14.99},{p155Ph:false},{p155Cool:4.01},{p155A0:50001},{p155A3:30001},{p155C0:10},{p155Sal:false},{p155Lis:false},{p155Life:8},{p155Expiry:false},{p155Omit:true},{p155Route:1},{p155Route:2},{unit:"ml"},{p155Can:true},{fat:3.199,kcal:61.551},{chol:null},{p155PH:true,p155Proof:true,density:1.03,p155RDA:80},{p155LF:true,p155Proof:true,density:1.03},{p155Ratio:89.99},{p155R95:null},{p155R114:null},{p155Org:true}])assert(hold155(x),JSON.stringify(x))

const ster155={p155Seal:true,p155Ster:true,p155Date:true,p155P:1500,p155Phos:true},uht155={...ster155,p155Route:5,p155Temp:135,p155Time:1,p155Life:15},sealed155={...ster155,p155Route:4,p155Temp:115,p155Time:900,p155Life:30};
const ml155={unit:'ml',density:1.03,fat:3.296,sodium:55.5685,kcal:62.424};
for(const q of [uht155,sealed155,ml155,{p155Route:1,p155Raw:true,p155Omit:true,p155Ex:true},{p155Route:2,p155Boil:true},{p155Temp:63,p155Time:1800},{p155Temp:71,p155Eq:true},{p155PS:true,p155RDA:50,p155Proof:true,density:1.03},{p155Can:true,p155Sn:150},{p155LS:true,p155Proof:true,density:1.03},{p155Org:true,p155OrgOK:true,p155OrgMRL:.1,p155OrgLOQ:.001,p155OrgRes:.005}])assert(!hold155(q),JSON.stringify([q,check155(q).issues]));
for(const q of [{...uht155,p155Life:14},{...uht155,p155Phos:false},{...uht155,p155Temp:134.99},{...uht155,p155Time:.99},{...uht155,p155Ster:false},{...uht155,p155P:1500.1},{...sealed155,p155Time:899},{...sealed155,p155Life:29},{...sealed155,p155Seal:false},{...ml155,sodium:55.569},{p155Omit:true,p155Ex:true},{p155Temp:63,p155Time:1799},{p155Org:true,p155OrgOK:true,p155OrgMRL:.1,p155OrgLOQ:.001,p155OrgRes:.0051}])assert(hold155(q),JSON.stringify(q));

console.log('155 Cow Milk • limits, evidence and nutrition tests passed')

{
 const id=rows[155-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 155 ·'))
 assert(g.tableRows().length===rows[155-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,144)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p155\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [155,155-1,155]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==155,e.name)
 }
 form.elements=[]
 console.log('155 product fields verified',names.length)
}



const check156=o=>calc('Cream',{...sample,p156Panel:true,p156Label:true,p156Lab:true,p156Use:true,p156Id:true,p156Cu:30,p156As:1.1,p156Sn:250,p156Cd:1.5,p156Hg:1,p156Me:0.25,p156Mel:2.5,p156Pb:0.02,p156Ac:0.15,p156P:2200,p156Poly:1000,p156D47:6000,p156Stab:20,p156V37:0.001,p156V38:0.0003,p156V39:0.001,p156V40:0.001,p156V41:0.001,p156V42:0.001,p156V43:0.001,p156V44:0.001,p156V45:0.001,p156V46:0.001,p156V47:0.001,p156V48:0.001,p156V49:0.001,p156V50:0.001,p156R0:0.05,p156R1:0.02,p156R2:0.02,p156R3:0.01,p156R4:0.1,p156R5:0.2,p156R6:0.05,p156R7:0.01,p156R8:0.05,p156R9:0.1,p156R10:0.05,p156R11:0.05,p156R12:0.07,p156R13:0.02,p156R14:0.02,p156R15:0.05,p156R16:0.05,p156R17:0.01,p156R18:0.02,p156R19:0.05,p156R20:0.1,p156R21:0.05,p156R22:0.05,p156R23:0.01,p156R24:0.01,p156R25:0.5,p156R26:0.02,p156R27:0.1,p156R28:0.01,p156R29:0.02,p156R30:0.1,p156R31:0.05,p156R32:0.02,p156R33:0.1,p156R34:0.1,p156R35:0.01,p156R36:0.02,p156R37:0.04,p156R38:0.01,p156R39:0.02,p156R40:0.01,p156R41:0.01,p156R42:0.01,p156R43:0.05,p156R44:0.05,p156R45:0.01,p156R46:0.03,p156R47:0.01,p156R48:0.05,p156R49:0.05,p156R50:0.05,p156R51:0.05,p156R52:0.01,p156R53:0.01,p156R54:0.01,p156P:0,p156Poly:0,p156D47:0,p156Stab:0,p156Var:4,p156Heat:1,p156MilkFat:10,p156Decl:10,p156Grade:1,p156N:.5,p156Factor:6.38,p156Ratio:90,p156Con:0,p156SO:0,p156AfL:.5,p156AfS:6,p156AfW:4,p156AsMilk:.1,p156Type:true,p156Map:true,p156Cold:true,p156Raw:true,p156Safe:true,p156Class1:true,p156Review:true,p156Tol:true,p156Sal:true,p156Lis:true,p156A0:75000,p156A1:50001,p156A2:75000,p156A3:50000,p156A4:0,p156C0:9,p156C1:0,p156C2:0,p156C3:0,p156C4:0,protein:3.19,carb:4,fat:10,sugar:4,added:0,sat:6,trans:.1,chol:30,mufa:2,pufa:.3,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,omega3:0,omega6:0,kcal:118.76,...o}), hold156=o=>check156(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold156({}),JSON.stringify(check156({}).issues))
for(let x of [{p156Id:false},{p156Panel:false},{p156Lab:false},{p156Label:false},{p156Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p156Cu:30.0001},{p156As:1.1001},{p156Sn:250.0001},{p156Cd:1.5001},{p156Hg:1.0001},{p156Me:0.2501},{p156Mel:2.5001},{p156Pb:0.0201},{p156Ac:0.15009999999999998},{p156P:2200.0001},{p156Poly:1000.0001},{p156D47:6000.0001},{p156Stab:20.0001},{p156V37:0.0011},{p156V38:0.00039999999999999996},{p156V39:0.0011},{p156V40:0.0011},{p156V41:0.0011},{p156V42:0.0011},{p156V43:0.0011},{p156V44:0.0011},{p156V45:0.0011},{p156V46:0.0011},{p156V47:0.0011},{p156V48:0.0011},{p156V49:0.0011},{p156V50:0.0011},{p156R0:0.050100000000000006},{p156R1:0.0201},{p156R2:0.0201},{p156R3:0.0101},{p156R4:0.10010000000000001},{p156R5:0.2001},{p156R6:0.050100000000000006},{p156R7:0.0101},{p156R8:0.050100000000000006},{p156R9:0.10010000000000001},{p156R10:0.050100000000000006},{p156R11:0.050100000000000006},{p156R12:0.07010000000000001},{p156R13:0.0201},{p156R14:0.0201},{p156R15:0.050100000000000006},{p156R16:0.050100000000000006},{p156R17:0.0101},{p156R18:0.0201},{p156R19:0.050100000000000006},{p156R20:0.10010000000000001},{p156R21:0.050100000000000006},{p156R22:0.050100000000000006},{p156R23:0.0101},{p156R24:0.0101},{p156R25:0.5001},{p156R26:0.0201},{p156R27:0.10010000000000001},{p156R28:0.0101},{p156R29:0.0201},{p156R30:0.10010000000000001},{p156R31:0.050100000000000006},{p156R32:0.0201},{p156R33:0.10010000000000001},{p156R34:0.10010000000000001},{p156R35:0.0101},{p156R36:0.0201},{p156R37:0.040100000000000004},{p156R38:0.0101},{p156R39:0.0201},{p156R40:0.0101},{p156R41:0.0101},{p156R42:0.0101},{p156R43:0.050100000000000006},{p156R44:0.050100000000000006},{p156R45:0.0101},{p156R46:0.0301},{p156R47:0.0101},{p156R48:0.050100000000000006},{p156R49:0.050100000000000006},{p156R50:0.050100000000000006},{p156R51:0.050100000000000006},{p156R52:0.0101},{p156R53:0.0101},{p156R54:0.0101},{p156MilkFat:9.99},{p156Decl:9.99},{p156Grade:2},{p156N:.51},{p156Factor:6.25},{p156Ratio:89.9},{p156Type:false},{p156Map:false},{p156Raw:false},{p156Safe:false},{p156Review:false},{p156Heat:2},{p156Class2:true},{p156Culture:true},{p156GMP:true},{p156Exclude:true},{p156Gas:true},{p156A0:75001},{p156A3:50001},{p156C0:10},{p156C1:null},{p156Sal:false},{p156Lis:false},{p156AfL:.501},{p156AfW:4.01},{p156AsMilk:.101},{p156Omit:true},{p156LF:true,p156Proof:true},{p156Low:true,p156Liq:true,density:1,p156Proof:true},{p156SO:10},{p156R1:null},{p156V38:null}])assert(hold156(x),JSON.stringify(x))

const sterile156={p156Class1:false,p156Class2:true,p156Heat:3,p156Ster:true,p156P:2200,p156Poly:1000,p156D47:6000,p156Stab:20,p156Con:35,p156StabOK:true};
for(const q of [sterile156,{...sterile156,p156Heat:2},{...sterile156,p156Stab:0,p156Con:0},{...sterile156,p156Var:6,p156Gas:true,p156GasOK:true},{p156MilkFat:39.99,p156Decl:39.99,fat:39.99,kcal:388.67,p156Grade:1},{p156MilkFat:40,p156Decl:40,fat:40,kcal:388.76,p156Grade:2},{p156MilkFat:60,p156Decl:60,fat:60,kcal:568.76,p156Grade:3},{p156LS:true,p156Proof:true,sodium:120},{p156Low:true,p156Proof:true},{p156TF:true,p156Proof:true},{p156PS:true,p156Proof:true,p156RDA:30},{p156SO:10,p156Sul:true}])assert(!hold156(q),JSON.stringify([q,check156(q).issues]));
for(const q of [{p156Ster:false},{p156P:2200.01},{p156Stab:20.01},{p156Con:34.99},{p156StabOK:false},{p156Exclude:true},{p156Gas:true,p156GasOK:true},{p156Class1:true},{p156Heat:1}])assert(hold156({...sterile156,...q}),JSON.stringify(q));
assert(hold156({p156MilkFat:40,p156Decl:40,fat:40,kcal:388.76,p156Grade:1}));
assert(hold156({p156TF:true,p156Proof:true,trans:.2}));

console.log('156 Cream • limits, evidence and nutrition tests passed')

{
 const id=rows[156-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 156 ·'))
 assert(g.tableRows().length===rows[156-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,51)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p156\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [156,156-1,156]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==156,e.name)
 }
 form.elements=[]
 console.log('156 product fields verified',names.length)
}



const check157=o=>calc('Cream Cheese',{...sample,p157Panel:true,p157Label:true,p157Lab:true,p157Use:true,p157Id:true,p157SO:0,p157Tol:true,p157Cu:30,p157As:1.1,p157Sn:250,p157Cd:1.5,p157Hg:1,p157Me:0.25,p157Mel:2.5,p157Pb:0.02,p157MilkPb:0.02,p157MilkAs:0.1,p157M1:0.5,p157D:0.05,p157DM:0.05,p157V36:0.001,p157V37:0.0003,p157V38:0.001,p157V39:0.001,p157V40:0.001,p157V41:0.001,p157V42:0.001,p157V43:0.001,p157V44:0.001,p157V45:0.001,p157V46:0.001,p157V47:0.001,p157V48:0.001,p157V49:0.001,p157Asp:0,p157Car:0,p157Chl:0,p157Ind:0,p157LA:0,p157Nat:0,p157P:0,p157Red:0,p157Rib:0,p157Nis:0,p157Prop:0,p157Sun:0,p157Beta:0,p157Carr:0,p157Alg:0,p157Can:0,p157C3:0,p157C4:0,p157PGA:0,p157Sorb:0,p157R0:0.05,p157R1:0.02,p157R2:0.02,p157R3:0.01,p157R4:0.1,p157R5:0.2,p157R6:0.05,p157R7:0.01,p157R8:0.05,p157R9:0.1,p157R10:0.05,p157R11:0.05,p157R12:0.07,p157R13:0.02,p157R14:0.02,p157R15:0.05,p157R16:0.05,p157R17:0.01,p157R18:0.02,p157R19:0.05,p157R20:0.1,p157R21:0.05,p157R22:0.05,p157R23:0.01,p157R24:0.01,p157R25:0.5,p157R26:0.02,p157R27:0.1,p157R28:0.01,p157R29:0.02,p157R30:0.1,p157R31:0.05,p157R32:0.02,p157R33:0.1,p157R34:0.1,p157R35:0.01,p157R36:0.02,p157R37:0.04,p157R38:0.01,p157R39:0.02,p157R40:0.01,p157R41:0.01,p157R42:0.01,p157R43:0.05,p157R44:0.05,p157R45:0.01,p157R46:0.03,p157R47:0.01,p157R48:0.05,p157R49:0.05,p157R50:0.05,p157R51:0.05,p157R52:0.01,p157R53:0.01,p157R54:0.01,"p157Cheese": true, "p157B4U1": 500, "p157B4U2": 500, "p157B4U3": 500, "p157B4U4": 100, "p157B4U5": 100, "p157B5U1": 100, "p157B5U2": 100, "p157B5U3": 100, "p157B5U4": 10, "p157B5U5": 10, "p157B6U1": 500, "p157B6U2": 500, "p157B6U3": 500, "p157B6U4": 100, "p157B6U5": 100, "p157B8U": true, "p157B9U": true, "p157EC1": 9, "p157EC2": 9, "p157EC3": 9, "p157EC4": 9, "p157EC5": 9,p157Map:true,p157Pasteur:true,p157Raw:true,p157N:1.567398119122257,p157Ratio:90,p157Milk:true,p157Vet:true,p157Cow:true,p157Pen:.004,p157Dry:true,p157CarbF:.1,p157CarbM:.1,p157Cold:true,p157Unripened:true,p157Enz:true,p157Basis:true,p157Lac:3,p157Water:55,p157MF:31.5,p157Salt:.1,p157Na:40.66,protein:10,carb:3,sugar:3,added:0,fat:31.5,sat:18,trans:0,mufa:1,pufa:.4,omega3:0,omega6:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:335.5,...o}), hold157=o=>check157(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold157({}),JSON.stringify(check157({}).issues))
for(let x of [{p157Id:false},{p157Panel:false},{p157Lab:false},{p157Label:false},{p157Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p157SO:10},{p157Tol:false},{p157Other:true},{p157LS:true,p157Proof:true,sodium:121},{p157Free:true,p157Proof:true},{p157FH:true,p157Proof:true},{p157FS:true},{p157Cu:30.0001},{p157As:1.1001},{p157Sn:250.0001},{p157Cd:1.5001},{p157Hg:1.0001},{p157Me:0.2501},{p157Mel:2.5001},{p157Pb:0.0201},{p157MilkPb:0.0201},{p157MilkAs:0.10010000000000001},{p157M1:0.5001},{p157D:0.050100000000000006},{p157DM:0.050100000000000006},{p157V36:0.0011},{p157V37:0.00039999999999999996},{p157V38:0.0011},{p157V39:0.0011},{p157V40:0.0011},{p157V41:0.0011},{p157V42:0.0011},{p157V43:0.0011},{p157V44:0.0011},{p157V45:0.0011},{p157V46:0.0011},{p157V47:0.0011},{p157V48:0.0011},{p157V49:0.0011},{p157Asp:1000.0001},{p157Car:100.0001},{p157Chl:50.0001},{p157Ind:200.0001},{p157LA:200.0001},{p157Nat:40.0001},{p157P:4400.0001},{p157Red:100.0001},{p157Rib:300.0001},{p157Nis:12.5001},{p157Prop:3000.0001},{p157Sun:100.0001},{p157Beta:600.0001},{p157Carr:5000.0001},{p157Alg:5000.0001},{p157Can:15.0001},{p157C3:15000.0001},{p157C4:50000.0001},{p157PGA:5000.0001},{p157Sorb:2000.0001},{p157R0:0.050100000000000006},{p157R1:0.0201},{p157R2:0.0201},{p157R3:0.0101},{p157R4:0.10010000000000001},{p157R5:0.2001},{p157R6:0.050100000000000006},{p157R7:0.0101},{p157R8:0.050100000000000006},{p157R9:0.10010000000000001},{p157R10:0.050100000000000006},{p157R11:0.050100000000000006},{p157R12:0.07010000000000001},{p157R13:0.0201},{p157R14:0.0201},{p157R15:0.050100000000000006},{p157R16:0.050100000000000006},{p157R17:0.0101},{p157R18:0.0201},{p157R19:0.050100000000000006},{p157R20:0.10010000000000001},{p157R21:0.050100000000000006},{p157R22:0.050100000000000006},{p157R23:0.0101},{p157R24:0.0101},{p157R25:0.5001},{p157R26:0.0201},{p157R27:0.10010000000000001},{p157R28:0.0101},{p157R29:0.0201},{p157R30:0.10010000000000001},{p157R31:0.050100000000000006},{p157R32:0.0201},{p157R33:0.10010000000000001},{p157R34:0.10010000000000001},{p157R35:0.0101},{p157R36:0.0201},{p157R37:0.040100000000000004},{p157R38:0.0101},{p157R39:0.0201},{p157R40:0.0101},{p157R41:0.0101},{p157R42:0.0101},{p157R43:0.050100000000000006},{p157R44:0.050100000000000006},{p157R45:0.0101},{p157R46:0.0301},{p157R47:0.0101},{p157R48:0.050100000000000006},{p157R49:0.050100000000000006},{p157R50:0.050100000000000006},{p157R51:0.050100000000000006},{p157R52:0.0101},{p157R53:0.0101},{p157R54:0.0101},{p157Water:55.0001},{p157MF:31.49999},{p157MF:31.51},{p157Water:null},{oil:true},{p157Cold:false},{p157Milk:false},{p157Wrap:true},{p157Enz:false},{p157Unripened:false},{p157OtherIngredient:true},{p157Lac:3.01},{added:.1},{p157Na:42},{p157Basis:false},{animal:false},{chol:null},{trans:null},{sat:null},{p157Lact:true,p157Lac:.10001,p157Proof:true},{p157Omit:true},{p157Ban:true},{p157Vet:false},{p157Cow:false},{p157Pen:.00401},{p157WMP:true,p157Whole:4.01},{p157SMP:true,p157Skim:6.01},{p157CarbM:.1001},{p157CarbF:.1001},{p157Dry:false},{p157Wet:true},{p157Hg:.2},{p157Cl:true},{p157Can:15,p157Tech:true},{p157C3:15000,p157Tech:true},{p157C4:50000,p157Tech:true},{p157Poly:true},{p157GDL:true},{p157Salt283:true},{p157Pap:true},{p157Cur:true},{p157Ann:true},{p157Asp:1,p157Tech:true},{p157Map:false},{p157Pasteur:false},{p157Raw:false},{p157Flav:true},{p157GMP:true},{p157N:null},{p157Ratio:89.99},{p157Mace:true},{p157Combo:true},{p157Cheese:false},{p157PS:true,p157Proof:true},{p157CS:true,p157Proof:true}])assert(hold157(x),JSON.stringify(x))
{
const cases=[{"p157Cheese": true, "p157B4U1": 500, "p157B4U2": 500, "p157B4U3": 500, "p157B4U4": 100, "p157B4U5": 100, "p157B5U1": 100, "p157B5U2": 100, "p157B5U3": 100, "p157B5U4": 10, "p157B5U5": 10, "p157B6U1": 500, "p157B6U2": 500, "p157B6U3": 500, "p157B6U4": 100, "p157B6U5": 100, "p157B8U": true, "p157B9U": true, "p157EC1": 9, "p157EC2": 9, "p157EC3": 9, "p157EC4": 9, "p157EC5": 9}],errors=[[{"p157B4U5": null}, {"p157B4U1": 501}, {"p157B4U5": 101}, {"p157B5U5": null}, {"p157B5U1": 101}, {"p157B5U5": 11}, {"p157B6U5": null}, {"p157B6U1": 501}, {"p157B6U5": 101}, {"p157B8U": false}, {"p157B9U": false}, {"p157EC1": 10}, {"p157EC1": null}, {"p157EC2": 10}, {"p157EC2": null}, {"p157EC3": 10}, {"p157EC3": null}, {"p157EC4": 10}, {"p157EC4": null}, {"p157EC5": 10}, {"p157EC5": null}]];
for(const [j,q] of cases.entries()){
 assert(!hold157(q),JSON.stringify(check157(q).issues))
 for(const bad of errors[j])assert(hold157({...q,...bad}),JSON.stringify(bad))
}
}
{
const wet={p157Wet:true,p157Dry:false,p157CarbF:.0315,p157CarbM:.004,p157MilkFat:4},plus={p157Tech:true,p157Surface:true,p157Sweet:true,p157Area:2,p157Depth:5};
for(const q of [wet,{p157WMP:true,p157Whole:4,p157SMP:true,p157Skim:6},{p157Wrap:true,p157Remove:true},{p157Lact:true,p157Lac:.1,p157Proof:true},{p157PH:true,p157Proof:true,p157RDA:50},{p157CS:true,p157Proof:true,p157Ca:150,p157CaR:1000},{p157LS:true,p157Proof:true},{p157SO:10,p157Sul:true},{...plus,p157Ann:true,p157Pap:true,p157Cur:true}])assert(!hold157(q),JSON.stringify([q,check157(q).issues]))
for(const q of [{...wet,p157CarbF:.031501},{...wet,p157CarbM:.00401},{...wet,p157MilkFat:0},{...plus,p157Nat:40,p157Depth:5.01},{...plus,p157Nat:40,p157Area:2.01},{...plus,p157Nat:40,p157Area:null},{p157MF:31.5,p157Water:54.99}])assert(hold157(q),JSON.stringify(q))
for(const [k,[t,hi]] of Object.entries({"Asp": ["Aspartame 951", 1000, "191. Total including applicable aspartame equivalent. Verify packed sale and L&D Schedule II sweetener warnings."], "Car": ["Carotenoids", 100, "Verify individual INS, exclude vegetable beta-carotenes separately."], "Chl": ["Copper complexes of chlorophylls and chlorophyllins", 50, ""], "Ind": ["Indigotine 132", 200, "3, surface only."], "LA": ["Lauric arginate ethyl ester 243", 200, ""], "Nat": ["Natamycin 235", 40, "3 and 80, surface only, 2 mg/dm\u00b2 and maximum 5 mm depth; verify surface application in actual presentation."], "P": ["Phosphates as phosphorus", 4400, "33, aggregate as P."], "Red": ["Ponceau 4R 124", 100, "3, surface only."], "Rib": ["Riboflavins", 300, ""], "Nis": ["Nisin 234", 12.5, "233, expressed as nisin."], "Prop": ["Propionic acid and propionates 280\u2013283", 3000, "Sum as propionic acid; verify salt name and printed INS 283 discrepancy."], "Sun": ["Sunset Yellow FCF 110", 100, "3, surface only."], "Beta": ["Vegetable beta-carotene 160a(ii)", 600, "Separate specific row from carotenoid group."], "Carr": ["Carrageenan 407", 5000, "Cream cheese only."], "Alg": ["Alginates 401/402/404", 5000, "Cream cheese only, sum conservatively."], "Can": ["Canthaxanthin 161g", 15, "201 flavoured only."], "C3": ["Caramel III 150c", 15000, "201 flavoured only."], "C4": ["Caramel IV 150d", 50000, "201 flavoured only."], "PGA": ["Propylene glycol alginate 405", 5000, ""], "Sorb": ["Sorbates", 2000, "42 as sorbic acid; note 223 omitted."]})){
 const q={...plus,...(['Can','C3','C4'].includes(k)?{p157Flav:true,p157FlavOK:true}:{}),['p157'+k]:hi}
 assert(!hold157(q),k);assert(hold157({...q,['p157'+k]:hi+.00001}),k);assert(hold157({...q,p157Tech:false}),k)
 if(['Ind','Nat','Red','Sun'].includes(k))assert(hold157({...q,p157Surface:false}),k)
}
const crop={p157Flav:true,p157FlavOK:true,p157Mace:true,p157Saf:10,p157Combo:true,p157Crops:20,p157B1:10};
assert(!hold157(crop));for(const q of [{p157Saf:10.01},{p157Crops:20.01},{p157B1:10.01},{p157Saf:null},{p157Crops:null},{p157B1:null},{p157FlavOK:false},{p157Flav:false},{p157Crops:9}])assert(hold157({...crop,...q}),JSON.stringify(q));
assert(!hold157({p157GMP:true,p157GMPok:true}));assert(hold157({p157GMP:true,p157GMPok:true,p157Cl:true}));
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "Pb", "MilkPb", "MilkAs", "M1", "D", "DM", "V36", "V37", "V38", "V39", "V40", "V41", "V42", "V43", "V44", "V45", "V46", "V47", "V48", "V49", "Asp", "Car", "Chl", "Ind", "LA", "Nat", "P", "Red", "Rib", "Nis", "Prop", "Sun", "Beta", "Carr", "Alg", "Can", "C3", "C4", "PGA", "Sorb", "R0", "R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10", "R11", "R12", "R13", "R14", "R15", "R16", "R17", "R18", "R19", "R20", "R21", "R22", "R23", "R24", "R25", "R26", "R27", "R28", "R29", "R30", "R31", "R32", "R33", "R34", "R35", "R36", "R37", "R38", "R39", "R40", "R41", "R42", "R43", "R44", "R45", "R46", "R47", "R48", "R49", "R50", "R51", "R52", "R53", "R54"])assert(hold157({['p157'+k]:null}),k)
}

console.log('157 Cream Cheese • limits, evidence and nutrition tests passed')

{
 const id=rows[157-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 157 ·'))
 assert(g.tableRows().length===rows[157-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,50)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p157\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [157,157-1,157]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==157,e.name)
 }
 form.elements=[]
 console.log('157 product fields verified',names.length)
}



const check158=o=>calc('Creamed whey cheese',{...sample,p158Panel:true,p158Label:true,p158Lab:true,p158Use:true,p158Id:true,p158SO:0,p158Tol:true,p158Cu:30,p158As:1.1,p158Sn:250,p158Cd:1.5,p158Hg:1,p158Me:0.25,p158Mel:2.5,p158Pb:0.02,p158MilkPb:0.02,p158MilkAs:0.1,p158AfL:0.5,p158AfS:6,p158AfW:4,p158V35:0.001,p158V36:0.0003,p158V37:0.001,p158V38:0.001,p158V39:0.001,p158V40:0.001,p158V41:0.001,p158V42:0.001,p158V43:0.001,p158V44:0.001,p158V45:0.001,p158V46:0.001,p158V47:0.001,p158V48:0.001,p158LA:0,p158Sorb:0,p158Prop:0,p158Nat:0,p158Nis:0,p158R0:0.05,p158R1:0.02,p158R2:0.02,p158R3:0.01,p158R4:0.1,p158R5:0.2,p158R6:0.05,p158R7:0.01,p158R8:0.05,p158R9:0.1,p158R10:0.05,p158R11:0.05,p158R12:0.07,p158R13:0.02,p158R14:0.02,p158R15:0.05,p158R16:0.05,p158R17:0.01,p158R18:0.02,p158R19:0.05,p158R20:0.1,p158R21:0.05,p158R22:0.05,p158R23:0.01,p158R24:0.01,p158R25:0.5,p158R26:0.02,p158R27:0.1,p158R28:0.01,p158R29:0.02,p158R30:0.1,p158R31:0.05,p158R32:0.02,p158R33:0.1,p158R34:0.1,p158R35:0.01,p158R36:0.02,p158R37:0.04,p158R38:0.01,p158R39:0.02,p158R40:0.01,p158R41:0.01,p158R42:0.01,p158R43:0.05,p158R44:0.05,p158R45:0.01,p158R46:0.03,p158R47:0.01,p158R48:0.05,p158R49:0.05,p158R50:0.05,p158R51:0.05,p158R52:0.01,p158R53:0.01,p158R54:0.01,"p158Cheese": true, "p158B3U1": 500, "p158B3U2": 500, "p158B3U3": 500, "p158B3U4": 100, "p158B3U5": 100, "p158B4U1": 100, "p158B4U2": 100, "p158B4U3": 100, "p158B4U4": 10, "p158B4U5": 10, "p158B7U": true, "p158B8U": true, "p158EC1": 9, "p158YM1": 500, "p158EC2": 9, "p158YM2": 500, "p158EC3": 9, "p158YM3": 500, "p158EC4": 9, "p158YM4": 100, "p158EC5": 9, "p158YM5": 100,p158Map:true,p158Milk:true,p158Raw:true,p158Safe:true,p158Review:true,p158Concentrate:true,p158Cold:true,p158Basis:true,p158Water:60,p158MF:13.2,p158Lac:3,p158Salt:.1,p158Na:40.66,p158N:1.567398119122257,p158TolRatio:90,protein:10,carb:3,sugar:3,added:0,fat:13.2,sat:7,trans:0,mufa:1,pufa:.4,omega3:0,omega6:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:170.8,...o}), hold158=o=>check158(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold158({}),JSON.stringify(check158({}).issues))
for(let x of [{p158Id:false},{p158Panel:false},{p158Lab:false},{p158Label:false},{p158Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p158SO:10},{p158Tol:false},{p158Other:true},{p158LS:true,p158Proof:true,sodium:121},{p158Free:true,p158Proof:true},{p158FH:true,p158Proof:true},{p158FS:true},{p158Cu:30.0001},{p158As:1.1001},{p158Sn:250.0001},{p158Cd:1.5001},{p158Hg:1.0001},{p158Me:0.2501},{p158Mel:2.5001},{p158Pb:0.0201},{p158MilkPb:0.0201},{p158MilkAs:0.10010000000000001},{p158AfL:0.5001},{p158AfS:6.0001},{p158AfW:4.0001},{p158V35:0.0011},{p158V36:0.00039999999999999996},{p158V37:0.0011},{p158V38:0.0011},{p158V39:0.0011},{p158V40:0.0011},{p158V41:0.0011},{p158V42:0.0011},{p158V43:0.0011},{p158V44:0.0011},{p158V45:0.0011},{p158V46:0.0011},{p158V47:0.0011},{p158V48:0.0011},{p158LA:200.0001},{p158Sorb:3000.0001},{p158Prop:3000.0001},{p158Nat:40.0001},{p158Nis:12.0001},{p158R0:0.050100000000000006},{p158R1:0.0201},{p158R2:0.0201},{p158R3:0.0101},{p158R4:0.10010000000000001},{p158R5:0.2001},{p158R6:0.050100000000000006},{p158R7:0.0101},{p158R8:0.050100000000000006},{p158R9:0.10010000000000001},{p158R10:0.050100000000000006},{p158R11:0.050100000000000006},{p158R12:0.07010000000000001},{p158R13:0.0201},{p158R14:0.0201},{p158R15:0.050100000000000006},{p158R16:0.050100000000000006},{p158R17:0.0101},{p158R18:0.0201},{p158R19:0.050100000000000006},{p158R20:0.10010000000000001},{p158R21:0.050100000000000006},{p158R22:0.050100000000000006},{p158R23:0.0101},{p158R24:0.0101},{p158R25:0.5001},{p158R26:0.0201},{p158R27:0.10010000000000001},{p158R28:0.0101},{p158R29:0.0201},{p158R30:0.10010000000000001},{p158R31:0.050100000000000006},{p158R32:0.0201},{p158R33:0.10010000000000001},{p158R34:0.10010000000000001},{p158R35:0.0101},{p158R36:0.0201},{p158R37:0.040100000000000004},{p158R38:0.0101},{p158R39:0.0201},{p158R40:0.0101},{p158R41:0.0101},{p158R42:0.0101},{p158R43:0.050100000000000006},{p158R44:0.050100000000000006},{p158R45:0.0101},{p158R46:0.0301},{p158R47:0.0101},{p158R48:0.050100000000000006},{p158R49:0.050100000000000006},{p158R50:0.050100000000000006},{p158R51:0.050100000000000006},{p158R52:0.0101},{p158R53:0.0101},{p158R54:0.0101},{p158Water:null},{p158Water:100},{p158Water:59.99},{p158MF:13.19999},{p158MF:13.21},{p158MF:null},{oil:true},{animal:false},{p158Concentrate:false},{p158Coag:true},{p158Cold:false},{p158Raw:false},{p158Safe:false},{p158Review:false},{p158Milk:false},{p158Wrap:true},{p158Unlisted:true},{p158Mould:true},{p158Sorb:1000.01},{p158Acid:true},{p158Nis:1},{p158Nat:1},{p158Prop:1},{p158Ban:true},{p158Lac:3.01},{added:.1},{p158Na:42},{p158N:null},{p158TolRatio:89.99},{p158Basis:false},{p158Omit:true},{chol:null},{p158PS:true,p158Proof:true},{p158LF:true,p158Proof:true},{p158FF:true,p158Proof:true}])assert(hold158(x),JSON.stringify(x))
{
const cases=[{"p158Cheese": true, "p158B3U1": 500, "p158B3U2": 500, "p158B3U3": 500, "p158B3U4": 100, "p158B3U5": 100, "p158B4U1": 100, "p158B4U2": 100, "p158B4U3": 100, "p158B4U4": 10, "p158B4U5": 10, "p158B7U": true, "p158B8U": true, "p158EC1": 9, "p158YM1": 500, "p158EC2": 9, "p158YM2": 500, "p158EC3": 9, "p158YM3": 500, "p158EC4": 9, "p158YM4": 100, "p158EC5": 9, "p158YM5": 100}],errors=[[{"p158B3U5": null}, {"p158B3U1": 501}, {"p158B3U5": 101}, {"p158B4U5": null}, {"p158B4U1": 101}, {"p158B4U5": 11}, {"p158B7U": false}, {"p158B8U": false}, {"p158EC1": 10}, {"p158EC1": null}, {"p158YM1": 501}, {"p158YM1": null}, {"p158EC2": 10}, {"p158EC2": null}, {"p158YM2": 501}, {"p158YM2": null}, {"p158EC3": 10}, {"p158EC3": null}, {"p158YM3": 501}, {"p158YM3": null}, {"p158EC4": 10}, {"p158EC4": null}, {"p158YM4": 501}, {"p158YM4": null}, {"p158EC5": 10}, {"p158EC5": null}, {"p158YM5": 501}, {"p158YM5": null}, {"p158YM5": 101}]];
for(const [j,q] of cases.entries()){
 assert(!hold158(q),JSON.stringify(check158(q).issues))
 for(const bad of errors[j])assert(hold158({...q,...bad}),JSON.stringify(bad))
}
}
{
const coag={p158Concentrate:false,p158Coag:true,p158WR:1,p158MR:.25,p158RatioOK:true,p158Sorb:3000,p158Prop:3000,p158Nis:12,p158Acid:true,p158Nat:40,p158Area:2,p158Depth:5,p158Surface:true};
for(const q of [{p158LA:200,p158Sorb:1000},coag,{...coag,p158Mould:true,p158MouldOK:true,p158YM1:null,p158YM5:99999},{...coag,p158Hard:true,p158NatWarn:true},{p158Wrap:true,p158Remove:true},{p158PH:true,p158Proof:true,p158RDA:50},{p158CS:true,p158Proof:true,p158Ca:150,p158CaR:1000},{p158Lact:true,p158Lac:.1,p158Proof:true},{p158Water:80,p158MF:6.6,fat:6.6,sat:3,protein:10,carb:3,kcal:111.4}])assert(!hold158(q),JSON.stringify([q,check158(q).issues]));
for(const q of [{p158LA:1},{p158WR:.25},{p158MR:null},{p158RatioOK:false},{p158Sorb:3000.01},{p158Prop:3000.01},{p158Nis:12.01},{p158Area:2.01},{p158Depth:5.01},{p158Area:null},{p158Surface:false},{p158Hard:true},{p158Mould:true},{p158Mould:true,p158MouldOK:true,p158EC1:10}])assert(hold158({...coag,...q}),JSON.stringify(q));
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "Pb", "MilkPb", "MilkAs", "AfL", "AfS", "AfW", "V35", "V36", "V37", "V38", "V39", "V40", "V41", "V42", "V43", "V44", "V45", "V46", "V47", "V48", "LA", "Sorb", "Prop", "Nat", "Nis", "R0", "R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10", "R11", "R12", "R13", "R14", "R15", "R16", "R17", "R18", "R19", "R20", "R21", "R22", "R23", "R24", "R25", "R26", "R27", "R28", "R29", "R30", "R31", "R32", "R33", "R34", "R35", "R36", "R37", "R38", "R39", "R40", "R41", "R42", "R43", "R44", "R45", "R46", "R47", "R48", "R49", "R50", "R51", "R52", "R53", "R54"])assert(hold158({['p158'+k]:null}),k);
}

console.log('158 Creamed whey cheese • limits, evidence and nutrition tests passed')

{
 const id=rows[158-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 158 ·'))
 assert(g.tableRows().length===rows[158-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,49)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p158\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [158,158-1,158]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==158,e.name)
 }
 form.elements=[]
 console.log('158 product fields verified',names.length)
}



const check159=o=>calc('Crush',{...sample,p159Panel:true,p159Label:true,p159Lab:true,p159Use:true,p159Id:true,p159Pb:0.5,p159Cu:20,p159As:0.5,p159Cd:1.5,p159Hg:1,p159Me:0.25,p159Mel:2.5,p159A25:0,p159A26:0,p159A29:0,p159A31:0,p159A32:0,p159A33:0,p159A35:0,p159A36:0,p159A38:0,p159A39:0,p159A40:0,p159A42:0,p159A43:0,p159A44:0,p159A46:0,p159A47:0,p159A48:0,p159A49:0,p159A50:0,p159A54:0,p159A55:0,p159A56:0,p159A57:0,p159A58:0,p159A61:0,p159A62:0,p159A63:0,p159A65:0,p159A66:0,p159A67:0,p159A68:0,p159A69:0,p159A71:0,p159A72:0,p159A73:0,p159A75:0,p159A76:0,p159A77:0,p159A78:0,p159Iron:0,p159PVP:0,p159A27:0,p159A34:0,p159A37:0,p159A41:0,p159A45:0,p159A51:0,p159A52:0,p159A53:0,p159A59:0,p159A64:0,p159A74:0,p159Cant:0,p159Laur:0,p159Rib:0,p159Sac:0,"p159Pres": true, "p159Heat": false, "p159Ret": false, "p159B3U1": 1000, "p159B3U2": 100, "p159B3U3": 100, "p159B3U4": 100, "p159B3U5": 100, "p159B4U1": 1000, "p159B4U2": 1000, "p159B4U3": 100, "p159B4U4": 100, "p159B4U5": 100, "p159B5U1": 100, "p159B5U2": 10, "p159B5U3": 10, "p159B5U4": 10, "p159B5U5": 10, "p159B6U": true, "p159B7U": true, "p159B8U": true, "p159B9U": true,unit:"ml",density:1.25,serving:50,pack:500,protein:0,carb:68.75,sugar:68.75,added:50,fat:0,sat:0,trans:0,animal:false,chol:0,mufa:0,pufa:0,omega3:0,omega6:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:275,sodium:80,p159J:25,p159TSS:55,p159Acid:3.5,p159PH:3.5,p159Rigid:true,p159Cap:500,p159Fill:450,p159Used:50,p159Yield:250,p159PD:1,p159K:55,p159PS:13.75,p159Na:80,p159Ratio:90,p159Map:true,p159Matrix:true,p159Tol:true,p159UseBasis:true,p159ComboProof:true,p159Water:true,p159SO:0,p159Ben:600,p159Tin:150,p159Salt962:0,p159Inc:true,...o}), hold159=o=>check159(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold159({}),JSON.stringify(check159({}).issues))
for(let x of [{p159Id:false},{p159Panel:false},{p159Lab:false},{p159Label:false},{p159Use:false},{kcal:254},{pack:20},{added:69},{sodium:null},{claim:true},{p159Pb:0.5001},{p159Cu:20.0001},{p159As:0.5001},{p159Cd:1.5001},{p159Hg:1.0001},{p159Me:0.2501},{p159Mel:2.5001},{p159A25:1000.0001},{p159A26:600.0001},{p159A29:600.0001},{p159A31:200.0001},{p159A32:100.0001},{p159A33:100.0001},{p159A35:200.0001},{p159A36:5000.0001},{p159A38:200.0001},{p159A39:2000.0001},{p159A40:500.0001},{p159A42:200.0001},{p159A43:100.0001},{p159A44:150.0001},{p159A46:500.0001},{p159A47:100.0001},{p159A48:100.0001},{p159A49:200.0001},{p159A50:33.0001},{p159A54:1000.0001},{p159A55:100.0001},{p159A56:1000.0001},{p159A57:500.0001},{p159A58:50.0001},{p159A61:20.0001},{p159A62:500.0001},{p159A63:200.0001},{p159A65:100.0001},{p159A66:100.0001},{p159A67:100.0001},{p159A68:50.0001},{p159A69:250.0001},{p159A71:100.0001},{p159A72:200.0001},{p159A73:500.0001},{p159A75:1000.0001},{p159A76:200.0001},{p159A77:100.0001},{p159A78:800.0001},{p159Iron:10.0001},{p159PVP:500.0001},{p159J:24.99},{p159TSS:54.99},{p159Acid:3.51},{p159J:null},{p159TSS:null},{p159Acid:null},{p159Rigid:false},{p159Fill:449.99},{p159Fill:501},{p159Used:0},{p159Yield:50},{p159PD:null},{p159K:54.99},{p159PS:13.76},{p159Na:79},{p159Ratio:89.99},{p159Matrix:false},{p159Tol:false},{p159UseBasis:false},{p159ComboProof:false},{p159Water:false},{p159Map:false},{p159Pres:false},{p159Ben:600.01},{p159SO:10},{p159SO:280.01,p159Sul:true},{p159Can:true,p159Tin:150.01},{p159Mace:true},{p159Apple:true},{p159Stone:true},{p159Combo:true},{p159SaltAdded:true},{p159Dispenser:true},{p159A25:1},{p159A56:1},{p159A75:1},{p159OtherGMP:true},{p159Salt962:1},{p159A26:1},{p159A31:1},{p159A69:1},{p159Low:true,p159Proof:true},{p159Free:true,p159Proof:true},{p159LE:true,p159Proof:true},{p159No:true,p159Proof:true},{unit:"g"},{density:null}])assert(hold159(x),JSON.stringify(x))
{
const cases=[{"p159Pres": true, "p159Heat": false, "p159Ret": false, "p159B3U1": 1000, "p159B3U2": 100, "p159B3U3": 100, "p159B3U4": 100, "p159B3U5": 100, "p159B4U1": 1000, "p159B4U2": 1000, "p159B4U3": 100, "p159B4U4": 100, "p159B4U5": 100, "p159B5U1": 100, "p159B5U2": 10, "p159B5U3": 10, "p159B5U4": 10, "p159B5U5": 10, "p159B6U": true, "p159B7U": true, "p159B8U": true, "p159B9U": true}, {"p159Pres": false, "p159Heat": true, "p159Ret": false, "p159B10U1": 1000, "p159B10U2": 100, "p159B10U3": 100, "p159B10U4": 100, "p159B10U5": 100, "p159B11U1": 100, "p159B11U2": 50, "p159B11U3": 50, "p159B11U4": 50, "p159B11U5": 50, "p159B12U": true, "p159B13U": true, "p159B14U": true, "p159B15U": true, "p159B16U": true, "p159B17U": true}, {"p159Pres": false, "p159Heat": false, "p159Ret": true, "p159B18U1": 50, "p159B18U2": 50, "p159B18U3": 50, "p159B18U4": 50, "p159B18U5": 50, "p159B19U": true, "p159B20U": true, "p159B21U": true, "p159B22U": true, "p159B23U": true, "p159B24U": true, "p159B25U": true}],errors=[[{"p159B3U5": null}, {"p159B3U1": 1001}, {"p159B3U5": 101}, {"p159B4U5": null}, {"p159B4U1": 1001}, {"p159B4U5": 101}, {"p159B5U5": null}, {"p159B5U1": 101}, {"p159B5U5": 11}, {"p159B6U": false}, {"p159B7U": false}, {"p159B8U": false}, {"p159B9U": false}], [{"p159B10U5": null}, {"p159B10U1": 1001}, {"p159B10U5": 101}, {"p159B11U5": null}, {"p159B11U1": 101}, {"p159B11U5": 51}, {"p159B12U": false}, {"p159B13U": false}, {"p159B14U": false}, {"p159B15U": false}, {"p159B16U": false}, {"p159B17U": false}], [{"p159B18U5": null}, {"p159B18U1": 51}, {"p159B18U5": 51}, {"p159B19U": false}, {"p159B20U": false}, {"p159B21U": false}, {"p159B22U": false}, {"p159B23U": false}, {"p159B24U": false}, {"p159B25U": false}]];
for(const [j,q] of cases.entries()){
 assert(!hold159(q),JSON.stringify(check159(q).issues))
 for(const bad of errors[j])assert(hold159({...q,...bad}),JSON.stringify(bad))
}
}
{
for(const q of [{p159PH:3.5001,p159Ben:1000},{p159SO:280,p159Sul:true},{p159SO:9.99},{p159Rigid:false,p159Flex:true},{p159SaltAdded:true,p159SaltWarn:true},{p159OtherGMP:true,p159GMPok:true},{p159Can:true,p159Tin:150},{p159Mace:true,p159Saf:10,p159Apple:true,p159Pat:50,p159Stone:true,p159HC:5,p159Combo:true,p159Af:20,p159B1:10},{p159A26:600,p159A29:600,p159Sweet:true},{p159A31:200,p159Carrier:true},{p159A69:250,p159ND:true,p159Met:200},{p159LS:true,p159Proof:true,sodium:120,p159Na:120}])assert(!hold159(q),JSON.stringify([q,check159(q).issues]));
for(const q of [{p159PH:3.5001,p159Ben:1000.01},{p159A69:250,p159ND:true,p159Met:200.01},{p159Mace:true,p159Saf:10.01},{p159Apple:true,p159Pat:50.01},{p159Stone:true,p159HC:5.01},{p159Combo:true,p159Af:20,p159B1:10.01},{p159Can:false,p159Tin:250.01}])assert(hold159(q),JSON.stringify(q));
for(const [k,[t,m]] of Object.entries({"A27": ["Allura Red AC mg/kg supplied", 100.0], "A34": ["Chlorophylls and chlorophyllins, copper complexes mg/kg supplied", 300.0], "A37": ["Caramel IV \u2014 sulfite ammonia caramel mg/kg supplied", 50000.0], "A41": ["Diacetyltartaric and fatty acid esters of glycerol (DATEM) mg/kg supplied", 5000.0], "A45": ["Grape skin extract mg/kg supplied", 300.0], "A51": ["Phosphates mg/kg supplied", 1000.0], "A52": ["Polysorbates mg/kg supplied", 500.0], "A53": ["Polydimethylsiloxane mg/kg supplied", 20.0], "A59": ["Sorbates mg/kg supplied", 500.0], "A64": ["Sucralose mg/kg supplied", 300.0], "A74": ["Sunset Yellow FCF mg/kg supplied", 100.0], "Cant": ["Canthaxanthin mg/kg supplied", 5], "Laur": ["Lauric arginate ethyl ester mg/kg supplied", 50], "Rib": ["Riboflavins mg/kg supplied", 50], "Sac": ["Saccharins mg/kg supplied", 300]})){
 const q={['p159'+k]:m*4,p159Sweet:true};assert(!hold159(q),JSON.stringify([k,check159(q).issues]));assert(hold159({...q,['p159'+k]:m*4+.0001}),k);assert(hold159({...q,['p159'+k]:null}),k);assert(hold159({...q,p159PD:.99}),k);
}
assert(hold159({...{"p159Pres": false, "p159Heat": false, "p159Ret": true, "p159B18U1": 50, "p159B18U2": 50, "p159B18U3": 50, "p159B18U4": 50, "p159B18U5": 50, "p159B19U": true, "p159B20U": true, "p159B21U": true, "p159B22U": true, "p159B23U": true, "p159B24U": true, "p159B25U": true},p159Inc:false}));assert(!hold159({...{"p159Pres": false, "p159Heat": false, "p159Ret": true, "p159B18U1": 50, "p159B18U2": 50, "p159B18U3": 50, "p159B18U4": 50, "p159B18U5": 50, "p159B19U": true, "p159B20U": true, "p159B21U": true, "p159B22U": true, "p159B23U": true, "p159B24U": true, "p159B25U": true},p159Inc:true}));
for(const k of ["Pb", "Cu", "As", "Cd", "Hg", "Me", "Mel", "A25", "A26", "A29", "A31", "A32", "A33", "A35", "A36", "A38", "A39", "A40", "A42", "A43", "A44", "A46", "A47", "A48", "A49", "A50", "A54", "A55", "A56", "A57", "A58", "A61", "A62", "A63", "A65", "A66", "A67", "A68", "A69", "A71", "A72", "A73", "A75", "A76", "A77", "A78", "Iron", "PVP"])assert(hold159({['p159'+k]:null}),k)
}

console.log('159 Crush • limits, evidence and nutrition tests passed')

{
 const id=rows[159-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 159 ·'))
 assert(g.tableRows().length===rows[159-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,53)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p159\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [159,159-1,159]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==159,e.name)
 }
 form.elements=[]
 console.log('159 product fields verified',names.length)
}



const check160=o=>calc('Cube Sugar',{...sample,p160Panel:true,p160Label:true,p160Lab:true,p160Use:true,p160Id:true,p160Cu:30,p160As:1.1,p160Sn:250,p160Cd:1.5,p160Hg:1,p160Me:0.25,p160Mel:2.5,p160Pb:0.5,p160Cr:0.02,unit:"g",serving:4,pack:100,protein:0,carb:99.7,sugar:99.7,added:99.7,fat:0,sat:0,trans:0,animal:false,chol:0,mufa:0,pufa:0,omega3:0,omega6:0,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:398.8,sodium:1,p160Suc:99.7,p160Water:.25,p160Ash:.03,p160SAsh:.03,p160InputSuc:99.5,p160InputWater:.5,p160InputFM:.1,p160InputSO:20,p160SO:0,p160Tol:true,p160Ref:true,p160Cube:true,p160Basis:true,p160Scope:true,p160Pure:true,p160Risk:true,p160Aid:true,p160Raw:true,p160SData:true,...o}), hold160=o=>check160(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold160({}),JSON.stringify(check160({}).issues))
for(let x of [{p160Id:false},{p160Panel:false},{p160Lab:false},{p160Label:false},{p160Use:false},{kcal:254},{pack:3},{added:100},{sodium:null},{claim:true},{p160Cu:30.0001},{p160As:1.1001},{p160Sn:250.0001},{p160Cd:1.5001},{p160Hg:1.0001},{p160Me:0.2501},{p160Mel:2.5001},{p160Pb:0.5001},{p160Cr:0.0201}, {p160Suc:99.6999},{p160Water:.2501},{p160Ash:.0301},{p160SAsh:.0301},{p160SAsh:null},{p160Suc:100},{p160Suc:null},{p160InputSuc:99.4999},{p160InputWater:.5001},{p160InputFM:.1001},{p160InputSO:20.0001},{p160SO:70.0001,p160Above20:true,p160Sul:true},{p160SO:20.0001,p160Sul:true},{p160SO:10},{p160Direct:true},{p160Ref:false},{p160Cube:false},{p160Scope:false},{p160Risk:false},{p160Aid:false},{p160Raw:false},{p160Resin:true},{p160Resin:true,p160Res:1.0001},{p160SData:false},{sugar:99.6},{p160No:true,p160Proof:true,added:0},{p160Omit:true},{p160Omit:true,p160Direction:true,p160Pure:false},{p160Omit:true,p160Direction:true,p160SO:10,p160Sul:true},{p160Omit:true,p160Direction:true,p160Direct:true,p160SO:1,p160Pure:false}])assert(hold160(x),JSON.stringify(x))

for(const q of [{p160SO:70,p160Above20:true,p160Sul:true},{p160SO:20,p160Sul:true},{p160SO:9.999},{p160Resin:true,p160Res:1},{p160SO:9.999,p160Direct:true,p160Pure:false},{p160Omit:true,p160Direction:true}])assert(!hold160(q),JSON.stringify([q,check160(q).issues]))
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "Pb", "Cr"])assert(hold160({['p160'+k]:null}),k)
assert(hold160({p160Omit:true,p160Direction:true,voluntary:true,p160Panel:false}))

console.log('160 Cube Sugar • limits, evidence and nutrition tests passed')

{
 const id=rows[160-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 160 ·'))
 assert(g.tableRows().length===rows[160-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,33)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p160\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [160,160-1,160]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==160,e.name)
 }
 form.elements=[]
 console.log('160 product fields verified',names.length)
}



const check161=o=>calc('Culinary Pastes',{...sample,p161Panel:true,p161Label:true,p161Lab:true,p161Use:true,p161Id:true,p161SO:0,p161Tol:true,p161Cu:30,p161As:1.1,p161Sn:250,p161Cd:1.5,p161Hg:1,p161Me:0.25,p161Mel:2.5,p161Pb:2.5,p161Ace:0,p161Asp:0,p161BHA:0,p161BHT:0,p161Ben:0,p161C3:0,p161C4:0,p161Guai:0,p161PHB:0,p161PG:0,p161Sac:0,p161Su:0,p161Sucro:0,p161TBHQ:0,p161PGA:0,"p161Pres": true, "p161Heat": false, "p161Ret": false, "p161B2U1": 1000, "p161B2U2": 100, "p161B2U3": 100, "p161B2U4": 100, "p161B2U5": 100, "p161B3U1": 1000, "p161B3U2": 1000, "p161B3U3": 100, "p161B3U4": 100, "p161B3U5": 100, "p161B4U1": 100, "p161B4U2": 10, "p161B4U3": 10, "p161B4U4": 10, "p161B4U5": 10, "p161B5U": true, "p161B6U": true, "p161B7U": true, "p161B8U": true,p161Map:true,p161Generic:true,p161TSS:8,p161Acid:1,p161Basis:true,p161Rigid:true,p161Cap:500,p161Fill:450,p161Mix:true,p161Route:true,p161MixDirections:true,p161Blend:true,p161GMP:true,p161Asc:200,p161Neo:0,p161Phos:2200,p161Poly:5000,p161Sor:1000,p161Stev:0,p161EDTA:0,p161LAE:0,p161SAS:570,p161Matrix:true,p161Raw:true,p161Inc:true,...o}), hold161=o=>check161(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold161({}),JSON.stringify(check161({}).issues))
for(let x of [{p161Id:false},{p161Panel:false},{p161Lab:false},{p161Label:false},{p161Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p161SO:10},{p161Tol:false},{p161Other:true},{p161LS:true,p161Proof:true,sodium:121},{p161Free:true,p161Proof:true},{p161FH:true,p161Proof:true},{p161FS:true},{p161Cu:30.0001},{p161As:1.1001},{p161Sn:250.0001},{p161Cd:1.5001},{p161Hg:1.0001},{p161Me:0.2501},{p161Mel:2.5001},{p161Pb:2.5001},{p161Ace:1000.0001},{p161Asp:350.0001},{p161BHA:200.0001},{p161BHT:100.0001},{p161Ben:1000.0001},{p161C3:50000.0001},{p161C4:30000.0001},{p161Guai:600.0001},{p161PHB:1000.0001},{p161PG:200.0001},{p161Sac:160.0001},{p161Su:450.0001},{p161Sucro:10000.0001},{p161TBHQ:200.0001},{p161PGA:200.0001}, {p161TSS:7.999},{p161Acid:.999},{p161TSS:null},{p161Acid:null},{p161Generic:false},{p161Ginger:true},{p161Ginger:true,p161Generic:false,p161TSS:2.999},{p161Basis:false},{p161Fill:449.99},{p161Fill:501},{p161Rigid:false},{p161Colour:true},{p161C2:true},{p161MixDirections:false},{p161Mix:false},{p161Ready:true},{p161Blend:false},{p161GMP:false},{p161SO:300.01,p161Sul:true},{p161Asc:200.001},{p161Neo:12.001},{p161Phos:2200.01},{p161Poly:5000.01},{p161Sor:1000.01},{p161Stev:350.01},{p161EDTA:1},{p161LAE:1},{p161SAS:570.01},{p161Neo:1},{p161BHA:201},{p161Matrix:false},{p161Raw:false},{p161Combo:true},{p161Mush:true},{p161Mace:true},{p161Cass:true},{p161Stone:true},{p161Fer:true},{p161Omit:true}])assert(hold161(x),JSON.stringify(x))
{
const cases=[{"p161Pres": true, "p161Heat": false, "p161Ret": false, "p161B2U1": 1000, "p161B2U2": 100, "p161B2U3": 100, "p161B2U4": 100, "p161B2U5": 100, "p161B3U1": 1000, "p161B3U2": 1000, "p161B3U3": 100, "p161B3U4": 100, "p161B3U5": 100, "p161B4U1": 100, "p161B4U2": 10, "p161B4U3": 10, "p161B4U4": 10, "p161B4U5": 10, "p161B5U": true, "p161B6U": true, "p161B7U": true, "p161B8U": true}, {"p161Pres": false, "p161Heat": true, "p161Ret": false, "p161B9U1": 1000, "p161B9U2": 100, "p161B9U3": 100, "p161B9U4": 100, "p161B9U5": 100, "p161B10U1": 100, "p161B10U2": 50, "p161B10U3": 50, "p161B10U4": 50, "p161B10U5": 50, "p161B11U": true, "p161B12U": true, "p161B13U": true, "p161B14U": true, "p161B15U": true, "p161B16U": true}, {"p161Pres": false, "p161Heat": false, "p161Ret": true, "p161B17U1": 50, "p161B17U2": 50, "p161B17U3": 50, "p161B17U4": 50, "p161B17U5": 50, "p161B18U": true, "p161B19U": true, "p161B20U": true, "p161B21U": true, "p161B22U": true, "p161B23U": true, "p161B24U": true}],errors=[[{"p161B2U5": null}, {"p161B2U1": 1001}, {"p161B2U5": 101}, {"p161B3U5": null}, {"p161B3U1": 1001}, {"p161B3U5": 101}, {"p161B4U5": null}, {"p161B4U1": 101}, {"p161B4U5": 11}, {"p161B5U": false}, {"p161B6U": false}, {"p161B7U": false}, {"p161B8U": false}], [{"p161B9U5": null}, {"p161B9U1": 1001}, {"p161B9U5": 101}, {"p161B10U5": null}, {"p161B10U1": 101}, {"p161B10U5": 51}, {"p161B11U": false}, {"p161B12U": false}, {"p161B13U": false}, {"p161B14U": false}, {"p161B15U": false}, {"p161B16U": false}], [{"p161B17U5": null}, {"p161B17U1": 51}, {"p161B17U5": 51}, {"p161B18U": false}, {"p161B19U": false}, {"p161B20U": false}, {"p161B21U": false}, {"p161B22U": false}, {"p161B23U": false}, {"p161B24U": false}]];
for(const [j,q] of cases.entries()){
 assert(!hold161(q),JSON.stringify(check161(q).issues))
 for(const bad of errors[j])assert(hold161({...q,...bad}),JSON.stringify(bad))
}
}
for(const q of [{p161Generic:false,p161Ginger:true,p161TSS:3},{p161Flex:true,p161Rigid:false},{p161SO:300,p161Sul:true},{p161Neo:12,p161Stev:350,p161Sweet:true},{p161Combo:true,p161Af:20,p161B1:10,p161Mush:true,p161Ag:100,p161Mace:true,p161Saf:10,p161Cass:true,p161HC:10,p161Stone:true,p161HCS:5},{p161Fer:true,p161FerProof:true,p161B2U1:null},{p161Mix:false,p161Ready:true,p161SAS:0,p161Asc:500,p161EDTA:75,p161LAE:200,p161Neo:70,p161Sweet:true},{p161Mix:false,p161Em:true,p161SAS:0,p161Asc:500,p161EDTA:100,p161LAE:200,p161Neo:65,p161Poly:3000,p161Sweet:true}])assert(!hold161(q),JSON.stringify([q,check161(q).issues]))
for(const q of [{p161Mix:false,p161Ready:true,p161SAS:0,p161EDTA:75.01},{p161Mix:false,p161Em:true,p161SAS:0,p161Poly:3000.01},{p161Mix:false,p161Ready:true,p161SAS:1},{p161Combo:true,p161Af:20,p161B1:10.01},{p161Mush:true,p161Ag:100.01},{p161Mace:true,p161Saf:10.01}])assert(hold161(q),JSON.stringify(q))
assert(hold161({...{"p161Pres": false, "p161Heat": false, "p161Ret": true, "p161B17U1": 50, "p161B17U2": 50, "p161B17U3": 50, "p161B17U4": 50, "p161B17U5": 50, "p161B18U": true, "p161B19U": true, "p161B20U": true, "p161B21U": true, "p161B22U": true, "p161B23U": true, "p161B24U": true},p161Inc:false}))
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "Pb", "Ace", "Asp", "BHA", "BHT", "Ben", "C3", "C4", "Guai", "PHB", "PG", "Sac", "Su", "Sucro", "TBHQ", "PGA", "Asc", "Neo", "Phos", "Poly", "Sor", "Stev", "EDTA", "LAE", "SAS"])assert(hold161({['p161'+k]:null}),k)

console.log('161 Culinary Pastes • limits, evidence and nutrition tests passed')

{
 const id=rows[161-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 161 ·'))
 assert(g.tableRows().length===rows[161-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,75)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p161\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [161,161-1,161]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==161,e.name)
 }
 form.elements=[]
 console.log('161 product fields verified',names.length)
}



const check162=o=>calc('Culinary Sauce',{...sample,p162Panel:true,p162Label:true,p162Lab:true,p162Use:true,p162Id:true,p162SO:0,p162Tol:true,p162Cu:30,p162As:1.1,p162Sn:250,p162Cd:1.5,p162Hg:1,p162Me:0.25,p162Mel:2.5,p162Pb:2.5,p162Ace:0,p162Asp:0,p162BHA:0,p162BHT:0,p162Ben:0,p162C3:0,p162C4:0,p162Guai:0,p162PHB:0,p162PG:0,p162Sac:0,p162Su:0,p162Sucro:0,p162TBHQ:0,p162PGA:0,"p162Pres": true, "p162PresV": false, "p162Heat": false, "p162HeatV": false, "p162Ret": false, "p162RetV": false, "p162B2U1": 1000, "p162B2U2": 100, "p162B2U3": 100, "p162B2U4": 100, "p162B2U5": 100, "p162B3U1": 1000, "p162B3U2": 1000, "p162B3U3": 100, "p162B3U4": 100, "p162B3U5": 100, "p162B4U1": 100, "p162B4U2": 10, "p162B4U3": 10, "p162B4U4": 10, "p162B4U5": 10, "p162B5U": true, "p162B6U": true, "p162B7U": true, "p162B8U": true, "unit": "g", "density": 1,p162Map:true,p162Generic:true,p162TSS:8,p162Acid:1,p162Basis:true,p162Rigid:true,p162Cap:500,p162Fill:450,p162Ready:true,p162Route:true,p162Blend:true,p162GMP:true,p162Asc:500,p162Neo:0,p162Phos:2200,p162Poly:5000,p162Sor:1000,p162Stev:0,p162EDTA:75,p162LAE:200,p162SAS:0,p162Matrix:true,p162Raw:true,p162Inc:true,...o}), hold162=o=>check162(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold162({}),JSON.stringify(check162({}).issues))
for(let x of [{p162Id:false},{p162Panel:false},{p162Lab:false},{p162Label:false},{p162Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p162SO:10},{p162Tol:false},{p162Other:true},{p162LS:true,p162Proof:true,sodium:121},{p162Free:true,p162Proof:true},{p162FH:true,p162Proof:true},{p162FS:true},{p162Cu:30.0001},{p162As:1.1001},{p162Sn:250.0001},{p162Cd:1.5001},{p162Hg:1.0001},{p162Me:0.2501},{p162Mel:2.5001},{p162Pb:2.5001},{p162Ace:1000.0001},{p162Asp:350.0001},{p162BHA:200.0001},{p162BHT:100.0001},{p162Ben:1000.0001},{p162C3:50000.0001},{p162C4:30000.0001},{p162Guai:600.0001},{p162PHB:1000.0001},{p162PG:200.0001},{p162Sac:160.0001},{p162Su:450.0001},{p162Sucro:10000.0001},{p162TBHQ:200.0001},{p162PGA:200.0001}, {p162TSS:7.999},{p162Acid:.999},{p162TSS:null},{p162Acid:null},{p162Generic:false},{p162Fruit:true},{p162Fruit:true,p162Generic:false,p162TSS:14.999,p162Acid:1.2},{p162Fruit:true,p162Generic:false,p162TSS:15,p162Acid:1.199},{p162Basis:false},{p162Fill:449.99},{p162Fill:501},{p162Rigid:false},{p162Colour:true},{p162C2:true},{p162Ready:false},{p162Em:true},{p162Blend:false},{p162GMP:false},{p162SO:300.01,p162Sul:true},{p162Asc:500.001},{p162Neo:70.001},{p162Phos:2200.01},{p162Poly:5000.01},{p162Sor:1000.01},{p162Stev:350.01},{p162EDTA:75.001},{p162LAE:200.01},{p162SAS:.01},{p162Neo:1},{p162BHA:201},{p162Matrix:false},{p162Raw:false},{p162Combo:true},{p162Mush:true},{p162Mace:true},{p162Cass:true},{p162Stone:true},{p162Fer:true},{p162Omit:true},{unit:"ml",density:1}])assert(hold162(x),JSON.stringify(x))
{
const cases=[{"p162Pres": true, "p162PresV": false, "p162Heat": false, "p162HeatV": false, "p162Ret": false, "p162RetV": false, "p162B2U1": 1000, "p162B2U2": 100, "p162B2U3": 100, "p162B2U4": 100, "p162B2U5": 100, "p162B3U1": 1000, "p162B3U2": 1000, "p162B3U3": 100, "p162B3U4": 100, "p162B3U5": 100, "p162B4U1": 100, "p162B4U2": 10, "p162B4U3": 10, "p162B4U4": 10, "p162B4U5": 10, "p162B5U": true, "p162B6U": true, "p162B7U": true, "p162B8U": true, "unit": "g", "density": 1}, {"p162Pres": false, "p162PresV": true, "p162Heat": false, "p162HeatV": false, "p162Ret": false, "p162RetV": false, "p162B9U1": 1000, "p162B9U2": 100, "p162B9U3": 100, "p162B9U4": 100, "p162B9U5": 100, "p162B10U1": 1000, "p162B10U2": 1000, "p162B10U3": 100, "p162B10U4": 100, "p162B10U5": 100, "p162B11U1": 100, "p162B11U2": 10, "p162B11U3": 10, "p162B11U4": 10, "p162B11U5": 10, "p162B12U": true, "p162B13U": true, "p162B14U": true, "p162B15U": true, "unit": "ml", "density": 1}, {"p162Pres": false, "p162PresV": false, "p162Heat": true, "p162HeatV": false, "p162Ret": false, "p162RetV": false, "p162B16U1": 1000, "p162B16U2": 100, "p162B16U3": 100, "p162B16U4": 100, "p162B16U5": 100, "p162B17U1": 100, "p162B17U2": 50, "p162B17U3": 50, "p162B17U4": 50, "p162B17U5": 50, "p162B18U": true, "p162B19U": true, "p162B20U": true, "p162B21U": true, "p162B22U": true, "p162B23U": true, "unit": "g", "density": 1}, {"p162Pres": false, "p162PresV": false, "p162Heat": false, "p162HeatV": true, "p162Ret": false, "p162RetV": false, "p162B24U1": 1000, "p162B24U2": 100, "p162B24U3": 100, "p162B24U4": 100, "p162B24U5": 100, "p162B25U1": 100, "p162B25U2": 50, "p162B25U3": 50, "p162B25U4": 50, "p162B25U5": 50, "p162B26U": true, "p162B27U": true, "p162B28U": true, "p162B29U": true, "p162B30U": true, "p162B31U": true, "unit": "ml", "density": 1}, {"p162Pres": false, "p162PresV": false, "p162Heat": false, "p162HeatV": false, "p162Ret": true, "p162RetV": false, "p162B32U1": 50, "p162B32U2": 50, "p162B32U3": 50, "p162B32U4": 50, "p162B32U5": 50, "p162B33U": true, "p162B34U": true, "p162B35U": true, "p162B36U": true, "p162B37U": true, "p162B38U": true, "p162B39U": true, "unit": "g", "density": 1}, {"p162Pres": false, "p162PresV": false, "p162Heat": false, "p162HeatV": false, "p162Ret": false, "p162RetV": true, "p162B40U1": 50, "p162B40U2": 50, "p162B40U3": 50, "p162B40U4": 50, "p162B40U5": 50, "p162B41U": true, "p162B42U": true, "p162B43U": true, "p162B44U": true, "p162B45U": true, "p162B46U": true, "p162B47U": true, "unit": "ml", "density": 1}],errors=[[{"p162B2U5": null}, {"p162B2U1": 1001}, {"p162B2U5": 101}, {"p162B3U5": null}, {"p162B3U1": 1001}, {"p162B3U5": 101}, {"p162B4U5": null}, {"p162B4U1": 101}, {"p162B4U5": 11}, {"p162B5U": false}, {"p162B6U": false}, {"p162B7U": false}, {"p162B8U": false}], [{"p162B9U5": null}, {"p162B9U1": 1001}, {"p162B9U5": 101}, {"p162B10U5": null}, {"p162B10U1": 1001}, {"p162B10U5": 101}, {"p162B11U5": null}, {"p162B11U1": 101}, {"p162B11U5": 11}, {"p162B12U": false}, {"p162B13U": false}, {"p162B14U": false}, {"p162B15U": false}], [{"p162B16U5": null}, {"p162B16U1": 1001}, {"p162B16U5": 101}, {"p162B17U5": null}, {"p162B17U1": 101}, {"p162B17U5": 51}, {"p162B18U": false}, {"p162B19U": false}, {"p162B20U": false}, {"p162B21U": false}, {"p162B22U": false}, {"p162B23U": false}], [{"p162B24U5": null}, {"p162B24U1": 1001}, {"p162B24U5": 101}, {"p162B25U5": null}, {"p162B25U1": 101}, {"p162B25U5": 51}, {"p162B26U": false}, {"p162B27U": false}, {"p162B28U": false}, {"p162B29U": false}, {"p162B30U": false}, {"p162B31U": false}], [{"p162B32U5": null}, {"p162B32U1": 51}, {"p162B32U5": 51}, {"p162B33U": false}, {"p162B34U": false}, {"p162B35U": false}, {"p162B36U": false}, {"p162B37U": false}, {"p162B38U": false}, {"p162B39U": false}], [{"p162B40U5": null}, {"p162B40U1": 51}, {"p162B40U5": 51}, {"p162B41U": false}, {"p162B42U": false}, {"p162B43U": false}, {"p162B44U": false}, {"p162B45U": false}, {"p162B46U": false}, {"p162B47U": false}]];
for(const [j,q] of cases.entries()){
 assert(!hold162(q),JSON.stringify(check162(q).issues))
 for(const bad of errors[j])assert(hold162({...q,...bad}),JSON.stringify(bad))
}
}
for(const q of [{p162Generic:false,p162Fruit:true,p162TSS:15,p162Acid:1.2},{p162Generic:false,p162Chilli:true},{p162Flex:true,p162Rigid:false},{p162SO:300,p162Sul:true},{p162Neo:70,p162Stev:350,p162Sweet:true},{p162Combo:true,p162Af:20,p162B1:10,p162Mush:true,p162Ag:100,p162Mace:true,p162Saf:10,p162Cass:true,p162HC:10,p162Stone:true,p162HCS:5},{p162Fer:true,p162FerProof:true,p162B2U1:null},{p162Ready:false,p162Em:true,p162EDTA:100,p162Neo:65,p162Poly:3000,p162Sweet:true}])assert(!hold162(q),JSON.stringify([q,check162(q).issues]))
const liq={"p162Pres": false, "p162PresV": true, "p162Heat": false, "p162HeatV": false, "p162Ret": false, "p162RetV": false, "p162B9U1": 1000, "p162B9U2": 100, "p162B9U3": 100, "p162B9U4": 100, "p162B9U5": 100, "p162B10U1": 1000, "p162B10U2": 1000, "p162B10U3": 100, "p162B10U4": 100, "p162B10U5": 100, "p162B11U1": 100, "p162B11U2": 10, "p162B11U3": 10, "p162B11U4": 10, "p162B11U5": 10, "p162B12U": true, "p162B13U": true, "p162B14U": true, "p162B15U": true, "unit": "ml", "density": 1};
for(const q of [{...liq,p162Low:true,p162Proof:true,sugar:2.5,added:2.5},{...liq,p162Ready:false,p162Clear:true,p162Asc:200,p162Neo:12,p162EDTA:0,p162LAE:0,p162Asp:200,p162Sweet:true}])assert(!hold162(q),JSON.stringify([q,check162(q).issues]))
for(const q of [{...liq,density:null},{...liq,p162Low:true,p162Proof:true,sugar:2.501,added:2.5},{p162Ready:false,p162Em:true,p162Poly:3000.01},{...liq,p162Ready:false,p162Clear:true,p162Asc:200,p162EDTA:0,p162LAE:0,p162Asp:200.01,p162Sweet:true},{p162Combo:true,p162Af:20,p162B1:10.01},{p162Mush:true,p162Ag:100.01},{p162Mace:true,p162Saf:10.01}])assert(hold162(q),JSON.stringify(q))
assert(hold162({...{"p162Pres": false, "p162PresV": false, "p162Heat": false, "p162HeatV": false, "p162Ret": true, "p162RetV": false, "p162B32U1": 50, "p162B32U2": 50, "p162B32U3": 50, "p162B32U4": 50, "p162B32U5": 50, "p162B33U": true, "p162B34U": true, "p162B35U": true, "p162B36U": true, "p162B37U": true, "p162B38U": true, "p162B39U": true, "unit": "g", "density": 1},p162Inc:false}))
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "Pb", "Ace", "Asp", "BHA", "BHT", "Ben", "C3", "C4", "Guai", "PHB", "PG", "Sac", "Su", "Sucro", "TBHQ", "PGA", "Asc", "Neo", "Phos", "Poly", "Sor", "Stev", "EDTA", "LAE", "SAS"])assert(hold162({['p162'+k]:null}),k)

console.log('162 Culinary Sauce • limits, evidence and nutrition tests passed')

{
 const id=rows[162-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 162 ·'))
 assert(g.tableRows().length===rows[162-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,75)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p162\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [162,162-1,162]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==162,e.name)
 }
 form.elements=[]
 console.log('162 product fields verified',names.length)
}



const check163=o=>calc('Cumin spice',{...sample,p163Panel:true,p163Label:true,p163Lab:true,p163Use:true,p163Id:true,p163SO:0,p163Tol:true,p163Af:30,p163B1:15,p163Cu:30,p163As:5,p163Sn:250,p163Cd:1.5,p163Hg:1,p163Me:0.25,p163Mel:2.5,p163A0:500,p163A1:2000,p163A2:200,p163A3:200,p163A4:70,p163A5:32,p163A6:200,p163A7:1000,p163A8:200,p163A9:2000,p163A10:150,p163A0:0,p163A1:0,p163A2:0,p163A3:0,p163A4:0,p163A5:0,p163A6:0,p163A7:0,p163A8:0,p163A9:0,p163A10:0,p163Ext:1.5,p163Inorg:.03,p163Dam:1,p163LeadWet:true,p163Dry:true,p163Map:true,p163Auth:true,p163Aid:true,p163Basis:true,p163Treatment:true,p163Residue:true,p163Limit:.1,p163Fallback:true,p163Result:.1,added:0,animal:false,chol:0,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:238,p163White:true,p163MRL:true,p163Veg:3,p163Foreign:.5,p163Mould:1,p163Defect:5,p163Broken:3,p163Dead:.5,p163Excreta:1,p163Uric:100,p163Seeds:2,p163Ether:12,p163P0:0.03,p163Q0:0.003,p163P1:10,p163Q1:1.0,p163P2:10,p163Q2:1.0,p163P3:0.01,p163Q3:0.001,p163P4:0.01,p163Q4:0.001,p163P5:0.05,p163Q5:0.005,p163P6:0.02,p163Q6:0.002,p163P7:0.01,p163Q7:0.001,"p163Whole": true, "p163Powder": false, "p163B9U1": 10000000, "p163B9U2": 10000000, "p163B9U3": 1000000, "p163B9U4": 1000000, "p163B9U5": 1000000, "p163B10U1": 100000, "p163B10U2": 100000, "p163B10U3": 10000, "p163B10U4": 10000, "p163B10U5": 10000, "p163B11U1": 1000, "p163B11U2": 1000, "p163B11U3": 100, "p163B11U4": 100, "p163B11U5": 100, "p163B12U1": 1000, "p163B12U2": 1000, "p163B12U3": 100, "p163B12U4": 100, "p163B12U5": 100, "p163B13U": true, "p163B14U1": 1000, "p163B14U2": 1000, "p163B14U3": 100, "p163B14U4": 100, "p163B14U5": 100, "p163B15U1": 10000, "p163B15U2": 10000, "p163B15U3": 1000, "p163B15U4": 1000, "p163B15U5": 1000, "p163Packed": true, "p163Vol": 1.5, "p163Water": 10, "p163Pb": 9, "p163Ash": 12, "p163HCl": 4,...o}), hold163=o=>check163(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold163({}),JSON.stringify(check163({}).issues))
for(let x of [{p163Id:false},{p163Panel:false},{p163Lab:false},{p163Label:false},{p163Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p163SO:10},{p163Tol:false},{p163Other:true},{p163LS:true,p163Proof:true,sodium:121},{p163Free:true,p163Proof:true},{p163FH:true,p163Proof:true},{p163FS:true},{p163Af:30.0001},{p163B1:15.0001},{p163Cu:30.0001},{p163As:5.0001},{p163Sn:250.0001},{p163Cd:1.5001},{p163Hg:1.0001},{p163Me:0.2501},{p163Mel:2.5001},{p163A0:500.0001},{p163A1:2000.0001},{p163A2:200.0001},{p163A3:200.0001},{p163A4:70.0001},{p163A5:32.0001},{p163A6:200.0001},{p163A7:1000.0001},{p163A8:200.0001},{p163A9:2000.0001},{p163A10:150.0001},{p163P0:0.03001},{p163P0:null},{p163Q0:null},{p163Q0:0.03001},{p163P1:10.00001},{p163P1:null},{p163Q1:null},{p163Q1:10.00001},{p163P2:10.00001},{p163P2:null},{p163Q2:null},{p163Q2:10.00001},{p163P3:0.01001},{p163P3:null},{p163Q3:null},{p163Q3:0.01001},{p163P4:0.01001},{p163P4:null},{p163Q4:null},{p163Q4:0.01001},{p163P5:0.050010000000000006},{p163P5:null},{p163Q5:null},{p163Q5:0.050010000000000006},{p163P6:0.02001},{p163P6:null},{p163Q6:null},{p163Q6:0.02001},{p163P7:0.01001},{p163P7:null},{p163Q7:null},{p163Q7:0.01001},{p163Whole:false},{p163Powder:true},{p163White:false},{p163Black:true},{p163Veg:3.001},{p163Foreign:.501},{p163Mould:1.001},{p163Defect:5.001},{p163Broken:3.001},{p163Dead:.501},{p163Dam:1.001},{p163Excreta:1.001},{p163Uric:100.001},{p163Water:10.001},{p163Ash:12.001},{p163HCl:4.001},{p163Vol:1.4999},{p163Pb:9.001},{p163Bad:true},{p163Auth:false},{p163Basis:false},{p163Aid:false},{p163Residue:false},{p163MRL:false},{p163Result:.101},{p163Limit:.2},{p163Org:true},{p163Add:true},{p163Af:14},{p163Hg:.2},{p163Omit:true},{added:1},{animal:true},{oil:true},{p163Wet:true},{p163LeadDry:true},{p163Sprinkler:true},{p163Treatment:false}])assert(hold163(x),JSON.stringify(x))
{
const cases=[{"p163Whole": true, "p163Powder": false, "p163B9U1": 10000000, "p163B9U2": 10000000, "p163B9U3": 1000000, "p163B9U4": 1000000, "p163B9U5": 1000000, "p163B10U1": 100000, "p163B10U2": 100000, "p163B10U3": 10000, "p163B10U4": 10000, "p163B10U5": 10000, "p163B11U1": 1000, "p163B11U2": 1000, "p163B11U3": 100, "p163B11U4": 100, "p163B11U5": 100, "p163B12U1": 1000, "p163B12U2": 1000, "p163B12U3": 100, "p163B12U4": 100, "p163B12U5": 100, "p163B13U": true, "p163B14U1": 1000, "p163B14U2": 1000, "p163B14U3": 100, "p163B14U4": 100, "p163B14U5": 100, "p163B15U1": 10000, "p163B15U2": 10000, "p163B15U3": 1000, "p163B15U4": 1000, "p163B15U5": 1000, "p163Packed": true, "p163Vol": 1.5, "p163Water": 10, "p163Pb": 9, "p163Ash": 12, "p163HCl": 4}, {"p163Whole": false, "p163Powder": true, "p163B16U1": 10000000, "p163B16U2": 10000000, "p163B16U3": 1000000, "p163B16U4": 1000000, "p163B16U5": 1000000, "p163B17U1": 100000, "p163B17U2": 100000, "p163B17U3": 10000, "p163B17U4": 10000, "p163B17U5": 10000, "p163B18U1": 1000, "p163B18U2": 1000, "p163B18U3": 100, "p163B18U4": 100, "p163B18U5": 100, "p163B19U1": 1000, "p163B19U2": 1000, "p163B19U3": 100, "p163B19U4": 100, "p163B19U5": 100, "p163B20U": true, "p163B21U1": 1000, "p163B21U2": 1000, "p163B21U3": 100, "p163B21U4": 100, "p163B21U5": 100, "p163B22U1": 10000, "p163B22U2": 10000, "p163B22U3": 1000, "p163B22U4": 1000, "p163B22U5": 1000, "p163Packed": true, "p163Vol": 1.3, "p163Water": 10, "p163Pb": 9, "p163Ash": 9.5, "p163HCl": 1.5}],errors=[[{"p163B9U5": null}, {"p163B9U1": 10000001}, {"p163B9U5": 1000001}, {"p163B10U5": null}, {"p163B10U1": 100001}, {"p163B10U5": 10001}, {"p163B11U5": null}, {"p163B11U1": 1001}, {"p163B11U5": 101}, {"p163B12U5": null}, {"p163B12U1": 1001}, {"p163B12U5": 101}, {"p163B13U": false}, {"p163B14U5": null}, {"p163B14U1": 1001}, {"p163B14U5": 101}, {"p163B15U5": null}, {"p163B15U1": 10001}, {"p163B15U5": 1001}], [{"p163B16U5": null}, {"p163B16U1": 10000001}, {"p163B16U5": 1000001}, {"p163B17U5": null}, {"p163B17U1": 100001}, {"p163B17U5": 10001}, {"p163B18U5": null}, {"p163B18U1": 1001}, {"p163B18U5": 101}, {"p163B19U5": null}, {"p163B19U1": 1001}, {"p163B19U5": 101}, {"p163B20U": false}, {"p163B21U5": null}, {"p163B21U1": 1001}, {"p163B21U5": 101}, {"p163B22U5": null}, {"p163B22U1": 10001}, {"p163B22U5": 1001}]];
for(const [j,q] of cases.entries()){
 assert(!hold163(q),JSON.stringify(check163(q).issues))
 for(const bad of errors[j])assert(hold163({...q,...bad}),JSON.stringify(bad))
}
}
{
const powder={"p163Whole": false, "p163Powder": true, "p163B16U1": 10000000, "p163B16U2": 10000000, "p163B16U3": 1000000, "p163B16U4": 1000000, "p163B16U5": 1000000, "p163B17U1": 100000, "p163B17U2": 100000, "p163B17U3": 10000, "p163B17U4": 10000, "p163B17U5": 10000, "p163B18U1": 1000, "p163B18U2": 1000, "p163B18U3": 100, "p163B18U4": 100, "p163B18U5": 100, "p163B19U1": 1000, "p163B19U2": 1000, "p163B19U3": 100, "p163B19U4": 100, "p163B19U5": 100, "p163B20U": true, "p163B21U1": 1000, "p163B21U2": 1000, "p163B21U3": 100, "p163B21U4": 100, "p163B21U5": 100, "p163B22U1": 10000, "p163B22U2": 10000, "p163B22U3": 1000, "p163B22U4": 1000, "p163B22U5": 1000, "p163Packed": true, "p163Vol": 1.3, "p163Water": 10, "p163Pb": 9, "p163Ash": 9.5, "p163HCl": 1.5},wet={p163Dry:false,p163Wet:true,p163Vol:1.35,p163Ash:10.8,p163HCl:3.6,p163Uric:90},omit={p163Omit:true,p163ExProof:true,p163Panel:false,kcal:null},black={p163White:false,p163Black:true,p163MRL:false,p163Ash:8,p163HCl:1.5,p163Vol:1,p163Broken:5},blackPowder={...powder,...black,p163Vol:.9,p163Ash:7};
for(const q of [{p163SO:10,p163Sul:true},{p163LS:true,p163Proof:true,sodium:120},{p163FS:true,p163Proof:true},wet,omit,black,blackPowder,powder,{p163LeadWet:false,p163LeadDry:true,p163Pb:10},{...black,p163Org:true,p163OrgOK:true,p163LOQ:.002,p163Result:.005},{...black,p163Ext:.5,p163Inorg:.01}])assert(!hold163(q),JSON.stringify(check163(q).issues))
for(const [base,q] of [[powder,{p163Packed:false}],[powder,{p163Vol:1.29999}],[powder,{p163Ash:9.501}],[blackPowder,{p163Vol:.89999}],[blackPowder,{p163Ether:11.999}],[black,{p163Vol:.99999}],[black,{p163Ash:8.01}],[black,{p163HCl:1.501}],[black,{p163Broken:5.001}],[black,{p163Ext:1.501}],[black,{p163Inorg:.03001}],[black,{p163Seeds:2.001}],[black,{p163MRL:true}],[wet,{p163Vol:1.34999}],[wet,{p163Ash:10.8001}],[omit,{p163Free:true,p163Proof:true}],[black,{p163Org:true,p163OrgOK:true,p163LOQ:.002,p163Result:.0051}]])assert(hold163({...base,...q}),JSON.stringify(q))
const org={p163Org:true,p163OrgOK:true,p163Result:.005,p163LOQ:.002,p163P0:0.003,p163P1:1.0,p163P2:1.0,p163P3:0.001,p163P4:0.001,p163P5:0.005,p163P6:0.002,p163P7:0.001};
assert(!hold163(org),JSON.stringify(check163(org).issues));assert(hold163({...org,p163P0:.00301}));
}

console.log('163 Cumin spice • limits, evidence and nutrition tests passed')

{
 const id=rows[163-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 163 ·'))
 assert(g.tableRows().length===rows[163-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,59)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p163\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [163,163-1,163]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==163,e.name)
 }
 form.elements=[]
 console.log('163 product fields verified',names.length)
}



const check164=o=>calc('Cured comminuted meat',{...sample,p164Panel:true,p164Label:true,p164Lab:true,p164Use:true,p164Id:true,p164SO:0,p164Tol:true,p164Cu:30,p164As:1.1,p164Cd:1.5,p164Hg:1,p164Me:0.25,p164Mel:2.5,p164Pb:2.5,p164V51:0.001,p164V52:0.0003,p164V53:0.001,p164V54:0.001,p164V55:0.001,p164V56:0.001,p164V57:0.001,p164V58:0.001,p164V59:0.001,p164V60:0.001,p164V61:0.001,p164V62:0.001,p164V63:0.001,p164V64:0.001,p164Blue:0,p164BHA:0,p164BHT:0,p164TB:0,p164PG:0,p164Ery:0,p164Grape:0,p164Nit:0,p164Phos:0,p164Poly:0,p164Rib:0,p164Alg:0,p164Sor:0,p164Dia:0,p164Toc:0,p164Beta:0,p164Canth:0,p164Sun:0,p164Suc:0,p164Car:0,p164ED:0,p164Min:0,protein:15,fat:10,carb:4,sugar:2,added:1,sat:2,trans:0,animal:true,chol:40,mufa:2,pufa:2,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,sodium:400,kcal:166,p164Origin:true,p164NV:true,p164Process:true,p164Cure:true,p164CureLegal:true,p164Chill:true,p164Temp:4,p164Transit:4,p164Camp:true,p164Route:true,p164Overlap:true,p164OtherFa:true,p164Meat:50,p164Lean:25,p164MRM:20,p164PM:0,p164Mo:70,p164Water:30,p164Bind:3.5,p164Soy:2,p164SoyLabel:true,p164Salt:0,p164OtherNa:400,p164Vet:true,p164Matrix:true,p164Sn:250,p164GMP:true,p164PhDoc:true,p164TP:2200,p164Phos:2200,p164Map:true,"p164Cured": true, "p164Semi": false, "p164Cooked": false, "p164B3U1": 5000, "p164B3U2": 5000, "p164B3U3": 500, "p164B3U4": 500, "p164B3U5": 500, "p164B4U1": 1000, "p164B4U2": 1000, "p164B4U3": 100, "p164B4U4": 100, "p164B4U5": 100, "p164B5U1": 100, "p164B5U2": 100, "p164B5U3": 10, "p164B5U4": 10, "p164B5U5": 10, "p164B6U1": 1000, "p164B6U2": 100, "p164B6U3": 100, "p164B6U4": 100, "p164B6U5": 100, "p164B7U": true, "p164B8U": true, "p164B9U1": 5000, "p164B9U2": 5000, "p164B9U3": 500, "p164B9U4": 500, "p164B9U5": 500, "p164Core": null, "p164NonHeat": true, "p164Heat": false, "p164Cook": true,...o}), hold164=o=>check164(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold164({}),JSON.stringify(check164({}).issues))
for(let x of [{p164Id:false},{p164Panel:false},{p164Lab:false},{p164Label:false},{p164Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p164SO:10},{p164Tol:false},{p164Other:true},{p164LS:true,p164Proof:true,sodium:121},{p164Free:true,p164Proof:true},{p164FH:true,p164Proof:true},{p164FS:true},{p164Cu:30.0001},{p164As:1.1001},{p164Cd:1.5001},{p164Hg:1.0001},{p164Me:0.2501},{p164Mel:2.5001},{p164Pb:2.5001},{p164V51:0.0011},{p164V52:0.00039999999999999996},{p164V53:0.0011},{p164V54:0.0011},{p164V55:0.0011},{p164V56:0.0011},{p164V57:0.0011},{p164V58:0.0011},{p164V59:0.0011},{p164V60:0.0011},{p164V61:0.0011},{p164V62:0.0011},{p164V63:0.0011},{p164V64:0.0011},{p164Blue:200.0001},{p164BHA:200.0001},{p164BHT:100.0001},{p164TB:100.0001},{p164PG:200.0001},{p164Ery:30.0001},{p164Grape:5000.0001},{p164Nit:80.0001},{p164Phos:2200.0001},{p164Poly:5000.0001},{p164Rib:1000.0001},{p164Alg:3000.0001},{p164Sor:1500.0001},{p164Dia:1000.0001},{p164Toc:500.0001},{p164Beta:1000.0001},{p164Canth:1000.0001},{p164Sun:200.0001},{p164Suc:5000.0001},{p164Car:20.0001},{p164ED:35.0001},{p164Min:950.0001},{p164Omit:true},{p164Origin:false},{p164NV:false},{p164GM:true},{p164Conflict:true},{p164Cure:false},{p164CureLegal:false},{p164Process:false},{p164Temp:4.001},{p164Transit:4.001},{p164Temp:null},{p164Chill:false},{p164Frozen:true},{p164Ambient:true},{p164Cook:false},{p164RTE:true},{p164Core:75},{p164NonHeat:false},{p164Heat:true},{p164Route:false},{p164Cured:false},{p164Meat:49.99},{p164Lean:24.99},{p164MRM:20.01},{p164PM:1},{p164Water:30.01},{p164Mo:70.01},{p164Bind:3.51},{p164Soy:2.01},{p164SoyLabel:false},{p164Artificial:true},{p164Extra:true},{p164LowFat:true,p164Proof:true},{p164Salt:1},{p164OtherNa:null},{p164FatAdd:true},{p164Vet:false},{p164Banned:true},{p164Matrix:false},{p164Sn:250.001},{p164Spice:true},{p164Combo:true},{p164Mace:true},{p164Mush:true},{p164Nick:true},{p164GMP:false},{p164PhDoc:false},{p164TP:2199},{p164OtherAdd:true},{p164Nit:1},{p164Canth:100.01,p164Decor:true},{p164Canth:1},{p164Beta:20.01},{p164Blue:100.01,p164Decor:true},{p164Min:1},{p164Sun:1},{p164Car:1},{p164BHT:1},{p164BHA:150,p164PG:100}])assert(hold164(x),JSON.stringify(x))
{
const cases=[{"p164Cured": true, "p164Semi": false, "p164Cooked": false, "p164B3U1": 5000, "p164B3U2": 5000, "p164B3U3": 500, "p164B3U4": 500, "p164B3U5": 500, "p164B4U1": 1000, "p164B4U2": 1000, "p164B4U3": 100, "p164B4U4": 100, "p164B4U5": 100, "p164B5U1": 100, "p164B5U2": 100, "p164B5U3": 10, "p164B5U4": 10, "p164B5U5": 10, "p164B6U1": 1000, "p164B6U2": 100, "p164B6U3": 100, "p164B6U4": 100, "p164B6U5": 100, "p164B7U": true, "p164B8U": true, "p164B9U1": 5000, "p164B9U2": 5000, "p164B9U3": 500, "p164B9U4": 500, "p164B9U5": 500, "p164Core": null, "p164NonHeat": true, "p164Heat": false, "p164Cook": true}, {"p164Cured": false, "p164Semi": true, "p164Cooked": false, "p164B10U1": 100000, "p164B10U2": 100000, "p164B10U3": 10000, "p164B10U4": 10000, "p164B10U5": 10000, "p164B11U1": 100, "p164B11U2": 100, "p164B11U3": 10, "p164B11U4": 10, "p164B11U5": 10, "p164B12U1": 100, "p164B12U2": 100, "p164B12U3": 10, "p164B12U4": 10, "p164B12U5": 10, "p164B13U1": 100, "p164B13U2": 100, "p164B13U3": 10, "p164B13U4": 10, "p164B13U5": 10, "p164B14U": true, "p164B15U": true, "p164Core": 60, "p164NonHeat": false, "p164Heat": true, "p164Cook": true}, {"p164Cured": false, "p164Semi": false, "p164Cooked": true, "p164B16U1": 10000, "p164B16U2": 10000, "p164B16U3": 1000, "p164B16U4": 1000, "p164B16U5": 1000, "p164B17U1": 100, "p164B17U2": 10, "p164B17U3": 10, "p164B17U4": 10, "p164B17U5": 10, "p164B18U1": 100, "p164B18U2": 100, "p164B18U3": 10, "p164B18U4": 10, "p164B18U5": 10, "p164B19U1": 100, "p164B19U2": 10, "p164B19U3": 10, "p164B19U4": 10, "p164B19U5": 10, "p164B20U": true, "p164B21U": true, "p164B22U1": 1000, "p164B22U2": 100, "p164B22U3": 100, "p164B22U4": 100, "p164B22U5": 100, "p164B23U": true, "p164Core": 75, "p164NonHeat": false, "p164Heat": true, "p164Cook": false}],errors=[[{"p164B3U5": null}, {"p164B3U1": 5001}, {"p164B3U5": 501}, {"p164B4U5": null}, {"p164B4U1": 1001}, {"p164B4U5": 101}, {"p164B5U5": null}, {"p164B5U1": 101}, {"p164B5U5": 11}, {"p164B6U5": null}, {"p164B6U1": 1001}, {"p164B6U5": 101}, {"p164B7U": false}, {"p164B8U": false}, {"p164B9U5": null}, {"p164B9U1": 5001}, {"p164B9U5": 501}], [{"p164B10U5": null}, {"p164B10U1": 100001}, {"p164B10U5": 10001}, {"p164B11U5": null}, {"p164B11U1": 101}, {"p164B11U5": 11}, {"p164B12U5": null}, {"p164B12U1": 101}, {"p164B12U5": 11}, {"p164B13U5": null}, {"p164B13U1": 101}, {"p164B13U5": 11}, {"p164B14U": false}, {"p164B15U": false}], [{"p164B16U5": null}, {"p164B16U1": 10001}, {"p164B16U5": 1001}, {"p164B17U5": null}, {"p164B17U1": 101}, {"p164B17U5": 11}, {"p164B18U5": null}, {"p164B18U1": 101}, {"p164B18U5": 11}, {"p164B19U5": null}, {"p164B19U1": 101}, {"p164B19U5": 11}, {"p164B20U": false}, {"p164B21U": false}, {"p164B22U5": null}, {"p164B22U1": 1001}, {"p164B22U5": 101}, {"p164B23U": false}]];
for(const [j,q] of cases.entries()){
 assert(!hold164(q),JSON.stringify(check164(q).issues))
 for(const bad of errors[j])assert(hold164({...q,...bad}),JSON.stringify(bad))
}
}
{
const [cured,semi,cooked]=[{"p164Cured": true, "p164Semi": false, "p164Cooked": false, "p164B3U1": 5000, "p164B3U2": 5000, "p164B3U3": 500, "p164B3U4": 500, "p164B3U5": 500, "p164B4U1": 1000, "p164B4U2": 1000, "p164B4U3": 100, "p164B4U4": 100, "p164B4U5": 100, "p164B5U1": 100, "p164B5U2": 100, "p164B5U3": 10, "p164B5U4": 10, "p164B5U5": 10, "p164B6U1": 1000, "p164B6U2": 100, "p164B6U3": 100, "p164B6U4": 100, "p164B6U5": 100, "p164B7U": true, "p164B8U": true, "p164B9U1": 5000, "p164B9U2": 5000, "p164B9U3": 500, "p164B9U4": 500, "p164B9U5": 500, "p164Core": null, "p164NonHeat": true, "p164Heat": false, "p164Cook": true}, {"p164Cured": false, "p164Semi": true, "p164Cooked": false, "p164B10U1": 100000, "p164B10U2": 100000, "p164B10U3": 10000, "p164B10U4": 10000, "p164B10U5": 10000, "p164B11U1": 100, "p164B11U2": 100, "p164B11U3": 10, "p164B11U4": 10, "p164B11U5": 10, "p164B12U1": 100, "p164B12U2": 100, "p164B12U3": 10, "p164B12U4": 10, "p164B12U5": 10, "p164B13U1": 100, "p164B13U2": 100, "p164B13U3": 10, "p164B13U4": 10, "p164B13U5": 10, "p164B14U": true, "p164B15U": true, "p164Core": 60, "p164NonHeat": false, "p164Heat": true, "p164Cook": true}, {"p164Cured": false, "p164Semi": false, "p164Cooked": true, "p164B16U1": 10000, "p164B16U2": 10000, "p164B16U3": 1000, "p164B16U4": 1000, "p164B16U5": 1000, "p164B17U1": 100, "p164B17U2": 10, "p164B17U3": 10, "p164B17U4": 10, "p164B17U5": 10, "p164B18U1": 100, "p164B18U2": 100, "p164B18U3": 10, "p164B18U4": 10, "p164B18U5": 10, "p164B19U1": 100, "p164B19U2": 10, "p164B19U3": 10, "p164B19U4": 10, "p164B19U5": 10, "p164B20U": true, "p164B21U": true, "p164B22U1": 1000, "p164B22U2": 100, "p164B22U3": 100, "p164B22U4": 100, "p164B22U5": 100, "p164B23U": true, "p164Core": 75, "p164NonHeat": false, "p164Heat": true, "p164Cook": false}];
const named={...cooked,p164Named:true,p164Nit:80,p164Phos:1320,p164TP:3520,p164Hum:true,p164Sn:50},pickle={...cooked,p164Pickle:true,p164PickleProof:true,p164Ambient:true,p164Chill:false,p164RTE:true},spice={p164Spice:true,p164Mace:true,p164IA:30,p164IB:15,p164Af:20,p164B1:10,p164Saf:10};
for(const q of [named,{...named,p164Tinplate:true,p164Sn:200},{...named,p164Tinplate:true,p164Chop:true,p164Sn:250},pickle,spice,{p164Frozen:true,p164Chill:false,p164NonHeat:false,p164FreezeCat:true,p164Temp:-18,p164Transit:-18,p164Min:950,p164Surface:true},{p164Canth:100,p164Decor:true,p164Beta:20},{p164Beta:1000,p164Canth:1000,p164Decor:true,p164FreshSaus:true},{p164FatAdd:true,p164Oil:10,p164ITFA:0,p164TFProof:true},{p164Bind:4,p164Imit:true},{p164PS:true,p164RDA:50,p164Proof:true},{p164LS:true,p164Proof:true,sodium:120,p164OtherNa:120}])assert(!hold164(q),JSON.stringify([q,check164(q).issues]));
for(const q of [{...named,p164Nit:80.001},{...named,p164TP:3520.001},{...named,p164Phos:1320.001},{...named,p164Tinplate:true,p164Sn:200.001},{...named,p164Sn:50.001},{...named,p164Blue:1,p164Decor:true},{...pickle,p164PickleProof:false},{...cooked,p164Core:74.99},{...semi,p164Core:75},{...semi,p164RTE:true},{...semi,p164Camp:false},{...cooked,p164Canth:1,p164Decor:true},{...spice,p164IB:15.001},{...spice,p164B1:10.001},{...spice,p164Saf:10.001},{p164Poultry:true},{p164FreshSaus:true,p164Canth:1000.01,p164Decor:true}])assert(hold164(q),JSON.stringify(q));
}

console.log('164 Cured comminuted meat • limits, evidence and nutrition tests passed')

{
 const id=rows[164-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 164 ·'))
 assert(g.tableRows().length===rows[164-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,65)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p164\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [164,164-1,164]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==164,e.name)
 }
 form.elements=[]
 console.log('164 product fields verified',names.length)
}



const check165=o=>calc('Cured whole cuts',{...sample,p165Panel:true,p165Label:true,p165Lab:true,p165Use:true,p165Id:true,p165SO:0,p165Tol:true,p165Cu:30,p165As:1.1,p165Cd:1.5,p165Hg:1,p165Me:0.25,p165Mel:2.5,p165Pb:2.5,p165V51:0.001,p165V52:0.0003,p165V53:0.001,p165V54:0.001,p165V55:0.001,p165V56:0.001,p165V57:0.001,p165V58:0.001,p165V59:0.001,p165V60:0.001,p165V61:0.001,p165V62:0.001,p165V63:0.001,p165V64:0.001,p165Blue:0,p165BHA:0,p165BHT:0,p165TB:0,p165PG:0,p165Ery:0,p165Green:0,p165Grape:0,p165Nit:0,p165Phos:0,p165Poly:0,p165Rib:0,p165Toc:0,p165Beta:0,p165Sun:0,p165Nisin:0,p165Sac:0,p165Suc:0,p165Min:0,protein:15,fat:10,carb:4,sugar:2,added:1,sat:2,trans:0,animal:true,chol:40,mufa:2,pufa:2,omega3:0,omega6:0,fibre:0,organic:0,ethanol:0,polyols:0,erythritol:0,sodium:400,kcal:166,p165Origin:true,p165NV:true,p165Process:true,p165Cure:true,p165CureLegal:true,p165Chill:true,p165Temp:4,p165Transit:4,p165Camp:true,p165Route:true,p165Cut:true,p165Mo:70,p165Salt:0,p165OtherNa:400,p165Vet:true,p165Matrix:true,p165Sn:250,p165GMP:true,p165PhDoc:true,p165TP:2200,p165Phos:2200,p165Map:true,"p165Cured": true, "p165Semi": false, "p165Cooked": false, "p165B3U1": 5000, "p165B3U2": 5000, "p165B3U3": 500, "p165B3U4": 500, "p165B3U5": 500, "p165B4U1": 1000, "p165B4U2": 1000, "p165B4U3": 100, "p165B4U4": 100, "p165B4U5": 100, "p165B5U1": 100, "p165B5U2": 100, "p165B5U3": 10, "p165B5U4": 10, "p165B5U5": 10, "p165B6U1": 1000, "p165B6U2": 100, "p165B6U3": 100, "p165B6U4": 100, "p165B6U5": 100, "p165B7U": true, "p165B8U": true, "p165B9U1": 5000, "p165B9U2": 5000, "p165B9U3": 500, "p165B9U4": 500, "p165B9U5": 500, "p165Core": null, "p165NonHeat": true, "p165Heat": false, "p165Cook": true,...o}), hold165=o=>check165(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold165({}),JSON.stringify(check165({}).issues))
for(let x of [{p165Id:false},{p165Panel:false},{p165Lab:false},{p165Label:false},{p165Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p165SO:10},{p165Tol:false},{p165Other:true},{p165LS:true,p165Proof:true,sodium:121},{p165Free:true,p165Proof:true},{p165FH:true,p165Proof:true},{p165FS:true},{p165Cu:30.0001},{p165As:1.1001},{p165Cd:1.5001},{p165Hg:1.0001},{p165Me:0.2501},{p165Mel:2.5001},{p165Pb:2.5001},{p165V51:0.0011},{p165V52:0.00039999999999999996},{p165V53:0.0011},{p165V54:0.0011},{p165V55:0.0011},{p165V56:0.0011},{p165V57:0.0011},{p165V58:0.0011},{p165V59:0.0011},{p165V60:0.0011},{p165V61:0.0011},{p165V62:0.0011},{p165V63:0.0011},{p165V64:0.0011},{p165Blue:100.0001},{p165BHA:200.0001},{p165BHT:100.0001},{p165TB:100.0001},{p165PG:200.0001},{p165Ery:30.0001},{p165Green:100.0001},{p165Grape:5000.0001},{p165Nit:80.0001},{p165Phos:2200.0001},{p165Poly:5000.0001},{p165Rib:300.0001},{p165Toc:500.0001},{p165Beta:5000.0001},{p165Sun:100.0001},{p165Nisin:25.0001},{p165Sac:500.0001},{p165Suc:5000.0001},{p165Min:950.0001},{p165Omit:true},{p165Origin:false},{p165NV:false},{p165GM:true},{p165Conflict:true},{p165Cure:false},{p165CureLegal:false},{p165Process:false},{p165Temp:4.001},{p165Transit:4.001},{p165Temp:null},{p165Chill:false},{p165Frozen:true},{p165Ambient:true},{p165Cook:false},{p165RTE:true},{p165Core:75},{p165NonHeat:false},{p165Heat:true},{p165Route:false},{p165Cured:false},{p165Cut:false},{p165Mo:71.01},{p165Mo:null},{p165LowFat:true,p165Proof:true},{p165Salt:1},{p165OtherNa:null},{p165FatAdd:true},{p165Vet:false},{p165Banned:true},{p165Matrix:false},{p165Sn:250.001},{p165Spice:true},{p165Combo:true},{p165Mace:true},{p165Mush:true},{p165Nick:true},{p165GMP:false},{p165PhDoc:false},{p165TP:2199},{p165OtherAdd:true},{p165Nit:1},{p165Blue:100.01,p165Decor:true},{p165Blue:1},{p165Green:1,p165Decor:true},{p165Min:1},{p165Nisin:1},{p165Sac:1},{p165Toc:1},{p165BHT:1},{p165BHA:150,p165PG:100}])assert(hold165(x),JSON.stringify(x))
{
const cases=[{"p165Cured": true, "p165Semi": false, "p165Cooked": false, "p165B3U1": 5000, "p165B3U2": 5000, "p165B3U3": 500, "p165B3U4": 500, "p165B3U5": 500, "p165B4U1": 1000, "p165B4U2": 1000, "p165B4U3": 100, "p165B4U4": 100, "p165B4U5": 100, "p165B5U1": 100, "p165B5U2": 100, "p165B5U3": 10, "p165B5U4": 10, "p165B5U5": 10, "p165B6U1": 1000, "p165B6U2": 100, "p165B6U3": 100, "p165B6U4": 100, "p165B6U5": 100, "p165B7U": true, "p165B8U": true, "p165B9U1": 5000, "p165B9U2": 5000, "p165B9U3": 500, "p165B9U4": 500, "p165B9U5": 500, "p165Core": null, "p165NonHeat": true, "p165Heat": false, "p165Cook": true}, {"p165Cured": false, "p165Semi": true, "p165Cooked": false, "p165B10U1": 100000, "p165B10U2": 100000, "p165B10U3": 10000, "p165B10U4": 10000, "p165B10U5": 10000, "p165B11U1": 100, "p165B11U2": 100, "p165B11U3": 10, "p165B11U4": 10, "p165B11U5": 10, "p165B12U1": 100, "p165B12U2": 100, "p165B12U3": 10, "p165B12U4": 10, "p165B12U5": 10, "p165B13U1": 100, "p165B13U2": 100, "p165B13U3": 10, "p165B13U4": 10, "p165B13U5": 10, "p165B14U": true, "p165B15U": true, "p165Core": 60, "p165NonHeat": false, "p165Heat": true, "p165Cook": true}, {"p165Cured": false, "p165Semi": false, "p165Cooked": true, "p165B16U1": 10000, "p165B16U2": 10000, "p165B16U3": 1000, "p165B16U4": 1000, "p165B16U5": 1000, "p165B17U1": 100, "p165B17U2": 10, "p165B17U3": 10, "p165B17U4": 10, "p165B17U5": 10, "p165B18U1": 100, "p165B18U2": 100, "p165B18U3": 10, "p165B18U4": 10, "p165B18U5": 10, "p165B19U1": 100, "p165B19U2": 10, "p165B19U3": 10, "p165B19U4": 10, "p165B19U5": 10, "p165B20U": true, "p165B21U": true, "p165B22U1": 1000, "p165B22U2": 100, "p165B22U3": 100, "p165B22U4": 100, "p165B22U5": 100, "p165B23U": true, "p165Core": 75, "p165NonHeat": false, "p165Heat": true, "p165Cook": false}],errors=[[{"p165B3U5": null}, {"p165B3U1": 5001}, {"p165B3U5": 501}, {"p165B4U5": null}, {"p165B4U1": 1001}, {"p165B4U5": 101}, {"p165B5U5": null}, {"p165B5U1": 101}, {"p165B5U5": 11}, {"p165B6U5": null}, {"p165B6U1": 1001}, {"p165B6U5": 101}, {"p165B7U": false}, {"p165B8U": false}, {"p165B9U5": null}, {"p165B9U1": 5001}, {"p165B9U5": 501}], [{"p165B10U5": null}, {"p165B10U1": 100001}, {"p165B10U5": 10001}, {"p165B11U5": null}, {"p165B11U1": 101}, {"p165B11U5": 11}, {"p165B12U5": null}, {"p165B12U1": 101}, {"p165B12U5": 11}, {"p165B13U5": null}, {"p165B13U1": 101}, {"p165B13U5": 11}, {"p165B14U": false}, {"p165B15U": false}], [{"p165B16U5": null}, {"p165B16U1": 10001}, {"p165B16U5": 1001}, {"p165B17U5": null}, {"p165B17U1": 101}, {"p165B17U5": 11}, {"p165B18U5": null}, {"p165B18U1": 101}, {"p165B18U5": 11}, {"p165B19U5": null}, {"p165B19U1": 101}, {"p165B19U5": 11}, {"p165B20U": false}, {"p165B21U": false}, {"p165B22U5": null}, {"p165B22U1": 1001}, {"p165B22U5": 101}, {"p165B23U": false}]];
for(const [j,q] of cases.entries()){
 assert(!hold165(q),JSON.stringify(check165(q).issues))
 for(const bad of errors[j])assert(hold165({...q,...bad}),JSON.stringify(bad))
}
}
{
const [cured,semi,cooked]=[{"p165Cured": true, "p165Semi": false, "p165Cooked": false, "p165B3U1": 5000, "p165B3U2": 5000, "p165B3U3": 500, "p165B3U4": 500, "p165B3U5": 500, "p165B4U1": 1000, "p165B4U2": 1000, "p165B4U3": 100, "p165B4U4": 100, "p165B4U5": 100, "p165B5U1": 100, "p165B5U2": 100, "p165B5U3": 10, "p165B5U4": 10, "p165B5U5": 10, "p165B6U1": 1000, "p165B6U2": 100, "p165B6U3": 100, "p165B6U4": 100, "p165B6U5": 100, "p165B7U": true, "p165B8U": true, "p165B9U1": 5000, "p165B9U2": 5000, "p165B9U3": 500, "p165B9U4": 500, "p165B9U5": 500, "p165Core": null, "p165NonHeat": true, "p165Heat": false, "p165Cook": true}, {"p165Cured": false, "p165Semi": true, "p165Cooked": false, "p165B10U1": 100000, "p165B10U2": 100000, "p165B10U3": 10000, "p165B10U4": 10000, "p165B10U5": 10000, "p165B11U1": 100, "p165B11U2": 100, "p165B11U3": 10, "p165B11U4": 10, "p165B11U5": 10, "p165B12U1": 100, "p165B12U2": 100, "p165B12U3": 10, "p165B12U4": 10, "p165B12U5": 10, "p165B13U1": 100, "p165B13U2": 100, "p165B13U3": 10, "p165B13U4": 10, "p165B13U5": 10, "p165B14U": true, "p165B15U": true, "p165Core": 60, "p165NonHeat": false, "p165Heat": true, "p165Cook": true}, {"p165Cured": false, "p165Semi": false, "p165Cooked": true, "p165B16U1": 10000, "p165B16U2": 10000, "p165B16U3": 1000, "p165B16U4": 1000, "p165B16U5": 1000, "p165B17U1": 100, "p165B17U2": 10, "p165B17U3": 10, "p165B17U4": 10, "p165B17U5": 10, "p165B18U1": 100, "p165B18U2": 100, "p165B18U3": 10, "p165B18U4": 10, "p165B18U5": 10, "p165B19U1": 100, "p165B19U2": 10, "p165B19U3": 10, "p165B19U4": 10, "p165B19U5": 10, "p165B20U": true, "p165B21U": true, "p165B22U1": 1000, "p165B22U2": 100, "p165B22U3": 100, "p165B22U4": 100, "p165B22U5": 100, "p165B23U": true, "p165Core": 75, "p165NonHeat": false, "p165Heat": true, "p165Cook": false}];
const named={...cooked,p165Named:true,p165Nit:80,p165Phos:2200,p165TP:3520,p165Sn:50},pickle={...cooked,p165Pickle:true,p165PickleProof:true,p165Ambient:true,p165Chill:false,p165RTE:true},spice={p165Spice:true,p165Mace:true,p165IA:30,p165IB:15,p165Af:20,p165B1:10,p165Saf:10};
for(const q of [named,{...named,p165Tinplate:true,p165Sn:200},{...cooked,p165Corned:true,p165Tinplate:true,p165Sn:200},pickle,spice,{p165Frozen:true,p165Chill:false,p165NonHeat:false,p165FreezeCat:true,p165Temp:-18,p165Transit:-18,p165Min:950,p165Surface:true},{p165Blue:100,p165Decor:true,p165Beta:5000,p165Green:100,p165Surface:true},{p165Grape:5000},{...cooked,p165Nisin:25,p165Sac:500,p165Warning:true,p165Toc:500},{p165FatAdd:true,p165Oil:10,p165ITFA:0,p165TFProof:true},{p165PS:true,p165RDA:50,p165Proof:true},{p165LS:true,p165Proof:true,sodium:120,p165OtherNa:120}])assert(!hold165(q),JSON.stringify([q,check165(q).issues]));
for(const q of [{...named,p165Nit:80.001},{...named,p165Phos:2200.001},{...named,p165Tinplate:true,p165Sn:200.001},{...named,p165Sn:50.001},{...named,p165Blue:1,p165Decor:true},{...named,p165Nisin:1},{...pickle,p165PickleProof:false},{...cooked,p165Core:74.99},{...semi,p165Core:75},{...semi,p165RTE:true},{...semi,p165Camp:false},{...cooked,p165Grape:1},{...cooked,p165Nisin:1,p165Can:true},{...cooked,p165Sac:1},{...cooked,p165Colour:true},{...cooked,p165Flavour:true},{...cooked,p165Tender:true},{...spice,p165IB:15.001},{...spice,p165B1:10.001},{...spice,p165Saf:10.001},{p165Poultry:true}])assert(hold165(q),JSON.stringify(q));
}

console.log('165 Cured whole cuts • limits, evidence and nutrition tests passed')

{
 const id=rows[165-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 165 ·'))
 assert(g.tableRows().length===rows[165-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,65)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p165\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [165,165-1,165]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==165,e.name)
 }
 form.elements=[]
 console.log('165 product fields verified',names.length)
}



const check166=o=>calc('Curry Powder',{...sample,p166Panel:true,p166Label:true,p166Lab:true,p166Use:true,p166Id:true,p166SO:0,p166Tol:true,p166Af:30,p166B1:15,p166Cu:30,p166As:5,p166Sn:250,p166Cd:1.5,p166Hg:1,p166Me:0.25,p166Mel:2.5,p166A0:500,p166A1:2000,p166A2:200,p166A3:200,p166A4:70,p166A5:32,p166A6:200,p166A7:1000,p166A8:200,p166A9:2000,p166A10:150,p166A0:0,p166A1:0,p166A2:0,p166A3:0,p166A4:0,p166A5:0,p166A6:0,p166A7:0,p166A8:0,p166A9:0,p166A10:0,p166Recipe:true,p166Clean:true,p166Packed:true,p166Basis:true,p166Matrix:true,p166Aid:true,p166Dry:true,p166LeadDry:true,p166Water:14,p166Spices:85,p166Starch:15,p166SaltRec:0,p166Vol:.25,p166Ether:7.5,p166Salt:0,p166Ash:2,p166Crude:15,p166Pb:10,p166OtherNa:100,p166Mace:true,p166Saf:10,p166Residue:true,p166Fallback:true,p166Result:.1,p166Limit:.1,p166LOQ:.002,p166Map:true,added:0,animal:false,chol:0,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:238,sodium:100,"p166Powder": true, "p166B8U1": 10000000, "p166B8U2": 10000000, "p166B8U3": 1000000, "p166B8U4": 1000000, "p166B8U5": 1000000, "p166B9U1": 100000, "p166B9U2": 100000, "p166B9U3": 10000, "p166B9U4": 10000, "p166B9U5": 10000, "p166B10U1": 1000, "p166B10U2": 1000, "p166B10U3": 100, "p166B10U4": 100, "p166B10U5": 100, "p166B11U1": 1000, "p166B11U2": 1000, "p166B11U3": 100, "p166B11U4": 100, "p166B11U5": 100, "p166B12U": true, "p166B13U1": 1000, "p166B13U2": 1000, "p166B13U3": 100, "p166B13U4": 100, "p166B13U5": 100, "p166B14U1": 10000, "p166B14U2": 10000, "p166B14U3": 1000, "p166B14U4": 1000, "p166B14U5": 1000,...o}), hold166=o=>check166(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold166({}),JSON.stringify(check166({}).issues))
for(let x of [{p166Id:false},{p166Panel:false},{p166Lab:false},{p166Label:false},{p166Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p166SO:10},{p166Tol:false},{p166Other:true},{p166LS:true,p166Proof:true,sodium:121,p166OtherNa:121},{p166Free:true,p166Proof:true},{p166FH:true,p166Proof:true},{p166FS:true},{p166Af:30.0001},{p166B1:15.0001},{p166Cu:30.0001},{p166As:5.0001},{p166Sn:250.0001},{p166Cd:1.5001},{p166Hg:1.0001},{p166Me:0.2501},{p166Mel:2.5001},{p166A0:500.0001},{p166A1:2000.0001},{p166A2:200.0001},{p166A3:200.0001},{p166A4:70.0001},{p166A5:32.0001},{p166A6:200.0001},{p166A7:1000.0001},{p166A8:200.0001},{p166A9:2000.0001},{p166A10:150.0001},{p166Omit:true},{p166Spices:84.999},{p166Starch:15.001},{p166SaltRec:1},{p166Vol:.24999},{p166Ether:7.499},{p166Water:14.001},{p166Water:null},{p166Salt:5.001},{p166Ash:2.001},{p166Crude:15.001},{p166Pb:10.001},{p166Recipe:false},{p166Clean:false},{p166Packed:false},{p166Colour:true},{p166Pres:true},{p166Basis:false},{p166Matrix:false},{p166Aid:false},{p166LeadWet:true},{p166Wet:true},{p166Sprinkler:true},{p166Residue:false},{p166Fallback:true,p166Limit:.11},{p166Result:.101},{p166LOQ:null},{p166Org:true},{p166Saf:10.001},{p166Saf:null},{p166Add:true},{p166Af:14},{p166OtherNa:null},{p166Salt:1},{added:1},{animal:true},{oil:true},{p166Powder:false}])assert(hold166(x),JSON.stringify(x))
{
const cases=[{"p166Powder": true, "p166B8U1": 10000000, "p166B8U2": 10000000, "p166B8U3": 1000000, "p166B8U4": 1000000, "p166B8U5": 1000000, "p166B9U1": 100000, "p166B9U2": 100000, "p166B9U3": 10000, "p166B9U4": 10000, "p166B9U5": 10000, "p166B10U1": 1000, "p166B10U2": 1000, "p166B10U3": 100, "p166B10U4": 100, "p166B10U5": 100, "p166B11U1": 1000, "p166B11U2": 1000, "p166B11U3": 100, "p166B11U4": 100, "p166B11U5": 100, "p166B12U": true, "p166B13U1": 1000, "p166B13U2": 1000, "p166B13U3": 100, "p166B13U4": 100, "p166B13U5": 100, "p166B14U1": 10000, "p166B14U2": 10000, "p166B14U3": 1000, "p166B14U4": 1000, "p166B14U5": 1000}],errors=[[{"p166B8U5": null}, {"p166B8U1": 10000001}, {"p166B8U5": 1000001}, {"p166B9U5": null}, {"p166B9U1": 100001}, {"p166B9U5": 10001}, {"p166B10U5": null}, {"p166B10U1": 1001}, {"p166B10U5": 101}, {"p166B11U5": null}, {"p166B11U1": 1001}, {"p166B11U5": 101}, {"p166B12U": false}, {"p166B13U5": null}, {"p166B13U1": 1001}, {"p166B13U5": 101}, {"p166B14U5": null}, {"p166B14U1": 10001}, {"p166B14U5": 1001}]];
for(const [j,q] of cases.entries()){
 assert(!hold166(q),JSON.stringify(check166(q).issues))
 for(const bad of errors[j])assert(hold166({...q,...bad}),JSON.stringify(bad))
}
}
{
const wet={p166Dry:false,p166Wet:true,p166Vol:.215,p166Ether:6.45,p166Ash:1.72,p166Crude:12.9,p166LeadDry:false,p166LeadWet:true,p166Pb:8.6},omit={p166Omit:true,p166ExProof:true,p166Panel:false,kcal:null},salt={p166Spices:85,p166Starch:10,p166SaltRec:5,p166Salt:5,p166OtherNa:0,sodium:5*.86*1000*22.99/58.44},org={p166Org:true,p166OrgOK:true,p166Result:.005,p166LOQ:.002};
for(const q of [wet,omit,salt,org,{p166LS:true,p166Proof:true,sodium:120,p166OtherNa:120},{p166FS:true,p166Proof:true},{p166SO:10,p166Sul:true}])assert(!hold166(q),JSON.stringify([q,check166(q).issues]));
for(const q of [{...wet,p166Vol:.21499},{...wet,p166Ether:6.44999},{...wet,p166Ash:1.7201},{...wet,p166Pb:8.6001},{...wet,p166Crude:12.9001},{...salt,p166Salt:5.001},{...salt,sodium:100},{...org,p166Result:.00501},{...omit,p166Free:true,p166Proof:true},{...omit,p166Sprinkler:true}])assert(hold166(q),JSON.stringify(q));
}

console.log('166 Curry Powder • limits, evidence and nutrition tests passed')

{
 const id=rows[166-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 166 ·'))
 assert(g.tableRows().length===rows[166-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,41)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p166\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [166,166-1,166]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==166,e.name)
 }
 form.elements=[]
 console.log('166 product fields verified',names.length)
}



const check167=o=>calc('Custard powder',{...sample,p167Panel:true,p167Label:true,p167Lab:true,p167Use:true,p167Id:true,p167SO:0,p167Tol:true,p167Cu:30,p167As:1.1,p167Sn:250,p167Cd:1.5,p167Hg:1,p167Me:0.25,p167Mel:2.5,p167Pb:2.5,p167Sulf:200,p167Benz:75,p167Chl:2500,p167Asc:300,p167Azo:45,p167Phos:2500,p167NaAsc:300,p167AlPh:1600,p167Amy:100,p167DAT:3000,p167AP:2500,p167CC:5000,p167AC:500,p167LC:90,p167Sulf:0,p167Benz:0,p167Chl:0,p167Asc:0,p167Azo:0,p167Phos:0,p167NaAsc:0,p167AlPh:0,p167Amy:0,p167DAT:0,p167AP:0,p167CC:0,p167AC:0,p167LC:0,p167Maize:true,p167Recipe:true,p167Clean:true,p167Basis:true,p167Dry:true,p167Mo:12.5,p167Ash:.5,p167HCl:.1,p167SaltDoc:true,p167Salt:0,p167OtherNa:100,p167Allergen:true,p167Cook:true,p167Map:true,p167Risk:true,p167AddDoc:true,p167CornStarch:true,p167CornSO:100,p167Cereal:true,p167CerealInput:true,p167RawPb:.2,p167RawCd:.1,p167Af:15,p167B1:10,p167Matrix:true,added:0,animal:false,chol:0,sodium:100,...o}), hold167=o=>check167(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold167({}),JSON.stringify(check167({}).issues))
for(let x of [{p167Id:false},{p167Panel:false},{p167Lab:false},{p167Label:false},{p167Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p167SO:10},{p167Tol:false},{p167Other:true},{p167LS:true,p167Proof:true,sodium:121,p167OtherNa:121},{p167Free:true,p167Proof:true},{p167FH:true,p167Proof:true},{p167FS:true},{p167Cu:30.0001},{p167As:1.1001},{p167Sn:250.0001},{p167Cd:1.5001},{p167Hg:1.0001},{p167Me:0.2501},{p167Mel:2.5001},{p167Pb:2.5001},{p167Sulf:200.0001},{p167Benz:75.0001},{p167Chl:2500.0001},{p167Asc:300.0001},{p167Azo:45.0001},{p167Phos:2500.0001},{p167NaAsc:300.0001},{p167AlPh:1600.0001},{p167Amy:100.0001},{p167DAT:3000.0001},{p167AP:2500.0001},{p167CC:5000.0001},{p167AC:500.0001},{p167LC:90.0001},{p167Maize:false},{p167Sago:true},{p167Recipe:false},{p167Clean:false},{p167Basis:false},{p167OtherRecipe:true},{p167Mo:12.5001},{p167Mo:null},{p167Ash:.50001},{p167HCl:.10001},{p167Dry:false},{p167Wet:true},{p167HCl:null},{p167Salt:1},{p167OtherNa:null},{p167SaltDoc:false},{p167Allergen:false},{p167Egg:true},{p167Milk:true},{p167Prepared:true},{p167Cook:false},{p167Map:false},{p167Risk:false},{p167Direct:true},{p167Colour:true},{p167AddDoc:false},{p167Flavour:true},{p167FlavBad:true},{p167CornSO:100.001},{p167Af:15.001},{p167B1:10.001},{p167RawPb:.20001},{p167RawCd:.10001},{p167Matrix:false},{p167TuberOnly:true},{p167Mace:true},{p167Cereal:false},{p167CerealInput:false},{p167Omit:true},{added:1},{oil:true}])assert(hold167(x),JSON.stringify(x))

{
const wet={p167Dry:false,p167Wet:true,p167Ash:.4375,p167HCl:.0875},sago={p167Maize:false,p167Sago:true,p167Cereal:false,p167TuberOnly:true,p167CerealInput:false,p167CornStarch:false,p167HCN:10},milk={p167Milk:true,animal:true,chol:0,p167M1:.5},egg={p167Egg:true,animal:true,chol:0},combo={p167Cereal:false,p167Composite:true,p167Af:20,p167B1:10};
for(const q of [wet,sago,milk,egg,combo,{...milk,p167MilkPowder:true,p167Skim:true,p167M1:6},{...milk,p167MilkPowder:true,p167M1:4},{p167Flavour:true,p167FlavOK:true},{p167Prepared:true,p167YieldOK:true},{p167Mace:true,p167Saf:10},{p167LS:true,p167Proof:true,sodium:120,p167OtherNa:120},{p167SO:10,p167Sul:true}])assert(!hold167(q),JSON.stringify([q,check167(q).issues]));
for(const q of [{...wet,p167Ash:.43751},{...wet,p167HCl:.08751},{...sago,p167HCN:10.001},{...sago,p167HCN:null},{...milk,p167M1:.501},{...milk,p167MilkPowder:true,p167Skim:true,p167M1:6.001},{...milk,p167MilkPowder:true,p167M1:4.001},{...combo,p167Af:20.001},{...combo,p167B1:10.001},{p167Mace:true,p167Saf:10.001}])assert(hold167(q),JSON.stringify(q));
}

console.log('167 Custard powder • limits, evidence and nutrition tests passed')

{
 const id=rows[167-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 167 ·'))
 assert(g.tableRows().length===rows[167-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,31)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p167\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [167,167-1,167]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==167,e.name)
 }
 form.elements=[]
 console.log('167 product fields verified',names.length)
}



const check168=o=>calc('Cut vanilla',{...sample,p168Panel:true,p168Label:true,p168Lab:true,p168Use:true,p168Id:true,p168SO:0,p168Tol:true,p168Af:30,p168B1:15,p168Cu:30,p168As:5,p168Sn:250,p168Cd:1.5,p168Hg:1,p168Me:0.25,p168Mel:2.5,p168Cut:true,p168Clean:true,p168Purity:true,p168Treatment:true,p168Basis:true,p168Matrix:true,p168VanWet:true,p168AshDry:true,p168LeadDry:true,p168Water:30,p168Van:2,p168Ash:5,p168HCl:1,p168Pb:10,p168Residue:true,p168Fallback:true,p168Result:.1,p168Limit:.1,p168LOQ:.002,added:0,animal:false,chol:0,ethanol:0,organic:0,polyols:0,erythritol:0,kcal:238,p168B0U0:1000000,p168B0U1:1000000,p168B0U2:1000000,p168B0U3:10000000,p168B0U4:10000000,p168B1U0:10000,p168B1U1:10000,p168B1U2:10000,p168B1U3:100000,p168B1U4:100000,p168B2U0:100,p168B2U1:100,p168B2U2:100,p168B2U3:1000,p168B2U4:1000,p168B3U0:100,p168B3U1:100,p168B3U2:100,p168B3U3:1000,p168B3U4:1000,p168B4U0:100,p168B4U1:100,p168B4U2:100,p168B4U3:1000,p168B4U4:1000,p168B5U0:1000,p168B5U1:1000,p168B5U2:1000,p168B5U3:10000,p168B5U4:10000,p168Sal:true,p168Stage:true,...o}), hold168=o=>check168(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold168({}),JSON.stringify(check168({}).issues))
for(let x of [{p168Id:false},{p168Panel:false},{p168Lab:false},{p168Label:false},{p168Use:false},{kcal:254},{pack:20},{added:16},{sodium:null},{claim:true},{p168SO:10},{p168Tol:false},{p168Other:true},{p168LS:true,p168Proof:true,sodium:121},{p168Free:true,p168Proof:true},{p168FH:true,p168Proof:true},{p168FS:true},{p168Af:30.0001},{p168B1:15.0001},{p168Cu:30.0001},{p168As:5.0001},{p168Sn:250.0001},{p168Cd:1.5001},{p168Hg:1.0001},{p168Me:0.2501},{p168Mel:2.5001},{p168B0U0:1000001},{p168B0U4:10000001},{p168B0U2:null},{p168B1U0:10001},{p168B1U4:100001},{p168B1U2:null},{p168B2U0:101},{p168B2U4:1001},{p168B2U2:null},{p168B3U0:101},{p168B3U4:1001},{p168B3U2:null},{p168B4U0:101},{p168B4U4:1001},{p168B4U2:null},{p168B5U0:1001},{p168B5U4:10001},{p168B5U2:null},{p168Sal:false},{p168Stage:false},{p168Cut:false},{p168Clean:false},{p168Purity:false},{p168Treatment:false},{p168Basis:false},{p168Matrix:false},{p168Add:true},{p168Water:30.001},{p168Water:null},{p168Van:1.9999},{p168Van:null},{p168Ash:5.001},{p168Ash:null},{p168HCl:1.001},{p168HCl:null},{p168Ash:.9},{p168Pb:10.001},{p168Pb:null},{p168AshWet:true},{p168VanDry:true},{p168LeadWet:true},{p168Result:.101},{p168LOQ:null},{p168Limit:.11},{p168Org:true},{p168Residue:false},{p168Af:14},{p168Hg:.2},{p168Omit:true},{added:1},{animal:true},{oil:true}])assert(hold168(x),JSON.stringify(x))

{
let converted={p168VanWet:false,p168VanDry:true,p168Van:2/.7,p168AshDry:false,p168AshWet:true,p168Ash:3.5,p168HCl:.7,p168LeadDry:false,p168LeadWet:true,p168Pb:7},omit={p168Omit:true,p168ExProof:true,p168Panel:false,kcal:null},org={p168Org:true,p168OrgOK:true,p168Result:.005,p168LOQ:.002};
for(const q of [converted,omit,org,{p168FS:true,p168Proof:true},{p168LS:true,p168Proof:true,sodium:120},{p168SO:10,p168Sul:true}])assert(!hold168(q),JSON.stringify([q,check168(q).issues]));
for(const q of [{...converted,p168Van:2/.7-.0001},{...converted,p168Ash:3.5001},{...converted,p168HCl:.7001},{...converted,p168Pb:7.0001},{...org,p168Result:.00501},{...omit,p168Add:true},{...omit,p168Free:true,p168Proof:true}])assert(hold168(q),JSON.stringify(q));
}

console.log('168 Cut vanilla • limits, evidence and nutrition tests passed')

{
 const id=rows[168-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 168 ·'))
 assert(g.tableRows().length===rows[168-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,34)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p168\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [168,168-1,168]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==168,e.name)
 }
 form.elements=[]
 console.log('168 product fields verified',names.length)
}



const check169=o=>calc('Dairy Permeate Powders',{...sample,p169Panel:true,p169Label:true,p169Lab:true,p169Use:true,p169Id:true,p169SO:0,p169Tol:true,p169Cu:30,p169As:1.1,p169Sn:250,p169Cd:1.5,p169Hg:1,p169Me:0.25,p169Mel:2.5,p169MilkPb:0.02,p169MilkAs:0.1,p169AfL:0.5,p169AfS:6,p169AfW:4,p169V51:0.001,p169V52:0.0003,p169V53:0.001,p169V54:0.001,p169V55:0.001,p169V56:0.001,p169V57:0.001,p169V58:0.001,p169V59:0.001,p169V60:0.001,p169V61:0.001,p169V62:0.001,p169V63:0.001,p169V64:0.001,p169Asc:0,p169BHA:0,p169BHT:0,p169CalAl:0,p169NaAl:0,p169DAT:0,p169Phos:0,p169PDMS:0,p169PG:0,p169Sucro:0,p169R0:0.05,p169R1:0.02,p169R2:0.02,p169R3:0.01,p169R4:0.1,p169R5:0.2,p169R6:0.05,p169R7:0.01,p169R8:0.05,p169R9:0.1,p169R10:0.05,p169R11:0.05,p169R12:0.07,p169R13:0.02,p169R14:0.02,p169R15:0.05,p169R16:0.05,p169R17:0.01,p169R18:0.02,p169R19:0.05,p169R20:0.1,p169R21:0.05,p169R22:0.05,p169R23:0.01,p169R24:0.01,p169R25:0.5,p169R26:0.02,p169R27:0.1,p169R28:0.01,p169R29:0.02,p169R30:0.1,p169R31:0.05,p169R32:0.02,p169R33:0.1,p169R34:0.1,p169R35:0.01,p169R36:0.02,p169R37:0.04,p169R38:0.01,p169R39:0.02,p169R40:0.01,p169R41:0.01,p169R42:0.01,p169R43:0.05,p169R44:0.05,p169R45:0.01,p169R46:0.03,p169R47:0.01,p169R48:0.05,p169R49:0.05,p169R50:0.05,p169R51:0.05,p169R52:0.01,p169R53:0.01,p169R54:0.01,"p169Powder": true, "p169B18U1": 50000, "p169B18U2": 50000, "p169B18U3": 30000, "p169B18U4": 30000, "p169B18U5": 30000, "p169B19U1": 50, "p169B19U2": 50, "p169B19U3": 10, "p169B19U4": 10, "p169B19U5": 10, "p169B20U1": 100, "p169B20U2": 100, "p169B20U3": 10, "p169B20U4": 10, "p169B20U5": 10, "p169B21U": true, "p169B22U": true, "p169B23U1": 1000, "p169B23U2": 1000, "p169B23U3": 1000, "p169B23U4": 500, "p169B23U5": 500, "p169B24U1": 100, "p169B24U2": 100, "p169B24U3": 100, "p169B24U4": 50, "p169B24U5": 50,p169Map:true,p169Dairy:true,p169Origin:true,p169Process:true,p169Basis:true,p169Scorch:true,p169MilkLabel:true,p169Raw:true,p169Matrix:true,p169Aids:true,p169Auth:true,p169TotalLac:true,p169Lac:76,p169Water:5,p169Crystal:0,p169N:1.1,p169MF:1.5,p169Ash:14,p169SeedAdded:0,p169Na:100,p169TolRatio:90,p169PbPow:.02,p169Fraction:1,p169NaAlElement:0,animal:true,protein:2,carb:76,sugar:76,added:0,fat:1.5,sat:1,trans:0,chol:5,mufa:.3,pufa:.1,omega3:0,omega6:0,sodium:100,fibre:0,organic:0,polyols:0,erythritol:0,ethanol:0,kcal:325.5,...o}), hold169=o=>check169(o).issues.some(s=>s.startsWith('HOLD'))
assert(!hold169({}),JSON.stringify(check169({}).issues))
for(let x of [{p169Id:false},{p169Panel:false},{p169Lab:false},{p169Label:false},{p169Use:false},{kcal:254},{pack:20},{added:77},{sodium:null},{claim:true},{p169SO:10},{p169Tol:false},{p169Other:true},{p169LS:true,p169Proof:true,sodium:121},{p169Free:true,p169Proof:true},{p169FH:true,p169Proof:true},{p169FS:true},{p169Cu:30.0001},{p169As:1.1001},{p169Sn:250.0001},{p169Cd:1.5001},{p169Hg:1.0001},{p169Me:0.2501},{p169Mel:2.5001},{p169MilkPb:0.0201},{p169MilkAs:0.10010000000000001},{p169AfL:0.5001},{p169AfS:6.0001},{p169AfW:4.0001},{p169V51:0.0011},{p169V52:0.00039999999999999996},{p169V53:0.0011},{p169V54:0.0011},{p169V55:0.0011},{p169V56:0.0011},{p169V57:0.0011},{p169V58:0.0011},{p169V59:0.0011},{p169V60:0.0011},{p169V61:0.0011},{p169V62:0.0011},{p169V63:0.0011},{p169V64:0.0011},{p169Asc:500.0001},{p169BHA:100.0001},{p169BHT:200.0001},{p169CalAl:265.0001},{p169NaAl:265.0001},{p169DAT:10000.0001},{p169Phos:3000.0001},{p169PDMS:10.0001},{p169PG:200.0001},{p169Sucro:10000.0001},{p169R0:0.050100000000000006},{p169R1:0.0201},{p169R2:0.0201},{p169R3:0.0101},{p169R4:0.10010000000000001},{p169R5:0.2001},{p169R6:0.050100000000000006},{p169R7:0.0101},{p169R8:0.050100000000000006},{p169R9:0.10010000000000001},{p169R10:0.050100000000000006},{p169R11:0.050100000000000006},{p169R12:0.07010000000000001},{p169R13:0.0201},{p169R14:0.0201},{p169R15:0.050100000000000006},{p169R16:0.050100000000000006},{p169R17:0.0101},{p169R18:0.0201},{p169R19:0.050100000000000006},{p169R20:0.10010000000000001},{p169R21:0.050100000000000006},{p169R22:0.050100000000000006},{p169R23:0.0101},{p169R24:0.0101},{p169R25:0.5001},{p169R26:0.0201},{p169R27:0.10010000000000001},{p169R28:0.0101},{p169R29:0.0201},{p169R30:0.10010000000000001},{p169R31:0.050100000000000006},{p169R32:0.0201},{p169R33:0.10010000000000001},{p169R34:0.10010000000000001},{p169R35:0.0101},{p169R36:0.0201},{p169R37:0.040100000000000004},{p169R38:0.0101},{p169R39:0.0201},{p169R40:0.0101},{p169R41:0.0101},{p169R42:0.0101},{p169R43:0.050100000000000006},{p169R44:0.050100000000000006},{p169R45:0.0101},{p169R46:0.0301},{p169R47:0.0101},{p169R48:0.050100000000000006},{p169R49:0.050100000000000006},{p169R50:0.050100000000000006},{p169R51:0.050100000000000006},{p169R52:0.0101},{p169R53:0.0101},{p169R54:0.0101},{p169Dairy:false},{p169Whey:true},{p169MilkOnly:true},{p169Origin:false},{p169Process:false},{p169Scorch:false},{p169Basis:false},{p169Matrix:false},{p169Raw:false},{p169MilkLabel:false},{p169Auth:false},{p169Aids:false},{p169OtherAdd:true},{p169Ban:true},{p169Seed:true},{p169Water:5.001},{p169Water:null},{p169Lac:75.999},{p169Lac:null},{p169N:1.101},{p169N:null},{p169MF:1.501},{p169Ash:14.001},{p169Ash:null},{p169Crystal:2},{p169TotalLac:false},{p169SplitLac:true},{sugar:75},{p169SeedAdded:1},{sodium:101},{p169TolRatio:89.99},{p169Fraction:0},{p169Fraction:null},{p169PbPow:.0201},{p169Fraction:1.001},{p169NaAl:260,p169NaAlElement:100,p169CalAl:200},{p169NaAlElement:1},{p169BHA:1,p169BHT:1},{p169GMP:true},{p169Lact:true,p169Proof:true},{p169PS:true,p169Proof:true},{p169FF:true,p169Proof:true},{p169Omit:true},{animal:false},{oil:true},{p169Me:.2,p169Hg:.1}])assert(hold169(x),JSON.stringify(x))
{
const cases=[{"p169Powder": true, "p169B18U1": 50000, "p169B18U2": 50000, "p169B18U3": 30000, "p169B18U4": 30000, "p169B18U5": 30000, "p169B19U1": 50, "p169B19U2": 50, "p169B19U3": 10, "p169B19U4": 10, "p169B19U5": 10, "p169B20U1": 100, "p169B20U2": 100, "p169B20U3": 10, "p169B20U4": 10, "p169B20U5": 10, "p169B21U": true, "p169B22U": true, "p169B23U1": 1000, "p169B23U2": 1000, "p169B23U3": 1000, "p169B23U4": 500, "p169B23U5": 500, "p169B24U1": 100, "p169B24U2": 100, "p169B24U3": 100, "p169B24U4": 50, "p169B24U5": 50}],errors=[[{"p169B18U5": null}, {"p169B18U1": 50001}, {"p169B18U5": 30001}, {"p169B19U5": null}, {"p169B19U1": 51}, {"p169B19U5": 11}, {"p169B20U5": null}, {"p169B20U1": 101}, {"p169B20U5": 11}, {"p169B21U": false}, {"p169B22U": false}, {"p169B23U5": null}, {"p169B23U1": 1001}, {"p169B23U5": 501}, {"p169B24U5": null}, {"p169B24U1": 101}, {"p169B24U5": 51}]];
for(const [j,q] of cases.entries()){
 assert(!hold169(q),JSON.stringify(check169(q).issues))
 for(const bad of errors[j])assert(hold169({...q,...bad}),JSON.stringify(bad))
}
}
{
const whey={p169Dairy:false,p169Whey:true,p169Ash:12},milk={p169Dairy:false,p169MilkOnly:true,p169Ash:12,p169N:.8},split={p169TotalLac:false,p169SplitLac:true,p169Lac:0,p169Mono:80,p169Crystal:4,p169Ash:10},seed={p169Seed:true,p169Pre:true,p169SeedAdded:.2,added:.2},use={p169Fraction:.2,p169PbPow:.1},mix={p169BHA:20,p169BHT:20,p169Group:true};
for(const q of [whey,milk,split,seed,use,mix,{p169GMP:true,p169GMPok:true},{p169LF:true,p169Proof:true},{p169PS:true,p169Proof:true,p169RDA:10},{p169No:true,p169Proof:true},{p169NaAl:265,p169NaAlElement:65,p169CalAl:200}])assert(!hold169(q),JSON.stringify([q,check169(q).issues]));
for(const q of [{...whey,p169Ash:12.001},{...milk,p169N:.801},{...split,p169Mono:79.99},{...split,p169Crystal:null},{...split,p169Crystal:3.9},{...seed,p169Pre:false},{...seed,p169No:true,p169Proof:true},{...use,p169PbPow:.1001},{...mix,p169Group:false}])assert(hold169(q),JSON.stringify(q));
for(const k of ["Cu", "As", "Sn", "Cd", "Hg", "Me", "Mel", "MilkPb", "MilkAs", "AfL", "AfS", "AfW", "V51", "V52", "V53", "V54", "V55", "V56", "V57", "V58", "V59", "V60", "V61", "V62", "V63", "V64", "Asc", "BHA", "BHT", "CalAl", "NaAl", "DAT", "Phos", "PDMS", "PG", "Sucro", "R0", "R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10", "R11", "R12", "R13", "R14", "R15", "R16", "R17", "R18", "R19", "R20", "R21", "R22", "R23", "R24", "R25", "R26", "R27", "R28", "R29", "R30", "R31", "R32", "R33", "R34", "R35", "R36", "R37", "R38", "R39", "R40", "R41", "R42", "R43", "R44", "R45", "R46", "R47", "R48", "R49", "R50", "R51", "R52", "R53", "R54"])assert(hold169({['p169'+k]:null}),k)
}

console.log('169 Dairy Permeate Powders • limits, evidence and nutrition tests passed')

{
 const id=rows[169-1][13],g=c.PMSVProductReviews.get(id)
 assert(g.markup().includes('Product 169 ·'))
 assert(g.tableRows().length===rows[169-1][9]+1)
 assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,65)
 assert(c.PMSVProductReviews.completed(id,'2026-12-18'))
 assert(g.planRows().every(r=>r.source.startsWith('https://')))
}

{
 const names=[...new Set([...panel.matchAll(/x\.(p169\w+)/g)].map(m=>m[1]))]
 assert(names.length>10)
 form.elements=names.map(name=>({name,type:'number',valueAsNumber:NaN,parentElement:{}}))
 for(const id of [169,169-1,169]){
  pick.value=id;pick.onchange()
  for(const e of form.elements)assert.equal(e.parentElement.hidden,id!==169,e.name)
 }
 form.elements=[]
 console.log('169 product fields verified',names.length)
}


// R510: coverage-only additions, no completed audit. Preserve prior IDs and rows.
assert.equal(audited.length,332); assert.equal(open[0][0],333);
assert.deepStrictEqual(rows.slice(538,548).map(r=>r[13]),["99-99-1-antioxidants-ascorbyl-palmitate", "99-99-1-antioxidants-octyl-gallate", "99-99-1-antioxidants-propyl-gallate", "99-99-1-antioxidants-sodium-ascorbate", "99-99-1-ascorbic-acid-ins-300", "99-99-1-calcium-propionate-ins-282", "99-99-1-flavor-enhancers-monosodium-l-glutamate", "99-99-1-gelling-agent-or-thickener-or-stabilizer-glycerol-esters-of-wood-rosin", "99-99-1-glazing-agent-mineral-oil-high-viscosity", "99-99-1-glazing-agent-mineral-oil-low-viscosity"]);
for(const r of rows.slice(538,548)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");const item=c.PMSV_CATALOGUE.find(q=>q.id===r[13]);assert.equal(item.releaseStatus,"NOT_APPROVED");}
assert.equal(c.PMSV_CATALOGUE_STATS.total,700);assert.equal(c.PMSV_CATALOGUE_STATS.numberedCheckpoints,703);
console.log("R510 coverage-only mapping and next checkpoint verified");

// R511: 11 additional standalone standards, all open.
assert.deepStrictEqual(rows.slice(548,559).map(r=>r[13]),["99-99-1-acidity-regulators-citric-acid", "99-99-1-acidity-regulators-dicalcium-phosphate", "99-99-1-acidity-regulators-malic-acid", "99-99-1-acidity-regulators-phosphoric-acid", "99-99-1-acidity-regulators-sodium-hydroxide", "99-99-1-gelling-agent-or-thickener-or-stabilizer-polyglycerol-esters-of-fatty-acids", "99-99-1-gelling-agent-or-thickener-or-stabilizer-polyglycerol-esters-of-interesterified-ricinoleic-acid", "99-99-1-gelling-agent-or-thickener-or-stabilizer-sodium-alginate", "99-99-1-gelling-agent-or-thickener-or-stabilizer-sodium-carboxymethyl-cellulose", "99-99-1-gelling-agent-or-thickener-or-stabilizer-sodium-carboxymethyl-cellulose-enzyme-hydrolysed", "99-99-1-humectant-or-wetting-agent-or-dispersing-agent-propylene-glycol"]);
for(const r of rows.slice(548,559)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");assert.equal(c.PMSV_CATALOGUE.find(q=>q.id===r[13]).releaseStatus,"NOT_APPROVED");pick.value=r[0];pick.onchange();assert(nodes["#qaBox"].hidden);}
assert.equal(c.PMSV_CATALOGUE_STATS.openCheckpoints,371);assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);assert.equal(open[0][0],333);
console.log("R511 coverage-only extension verified");

// R512: 19 additional standalone specifications, all open.
assert.deepStrictEqual(rows.slice(559,578).map(r=>r[13]),["99-99-1-food-colours-aluminium-lake-of-sunset-yellow-fcf", "99-99-1-food-colours-annatto", "99-99-1-food-colours-beta-apo-8-carotenal", "99-99-1-food-colours-beta-carotene", "99-99-1-food-colours-brilliant-blue-fcf", "99-99-1-food-colours-carmoisine", "99-99-1-food-colours-chlorophyll", "99-99-1-food-colours-erythrosine", "99-99-1-food-colours-ethyl-ester-of-beta-apo-8-carotenoic-acid", "99-99-1-food-colours-fast-green-fcf", "99-99-1-food-colours-indigo-carmine", "99-99-1-food-colours-ponceau-4r", "99-99-1-food-colours-preparations-and-mixtures", "99-99-1-food-colours-riboflavin", "99-99-1-food-colours-sunset-yellow", "99-99-1-food-colours-tartrazine", "99-99-1-food-colours-titanium-dioxide", "99-99-1-food-preservatives-sodium-benzoate", "99-99-1-steviol-glycosides-from-stevia-rebaudiana-bertoni"]);
for(const r of rows.slice(559,578)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");assert.equal(c.PMSV_CATALOGUE.find(q=>q.id===r[13]).releaseStatus,"NOT_APPROVED");pick.value=r[0];pick.onchange();assert(nodes["#qaBox"].hidden);}
assert.equal(open[0][0],333);assert(rows[169][8].includes("25 May 2026"));assert.equal(c.PMSV_CATALOGUE.find(q=>q.id===rows[169][13]).finding,rows[169][8]);pick.value=170;pick.onchange();assert(!nodes["#qaDW"].hidden);assert(!nodes["#qaBox"].hidden);
console.log("R512 coverage-only and checkpoint 170 hold verified");

// R513: 14 additional mapped standards/groups, all OPEN; sorbitol alternate route retained at 456.
assert.deepStrictEqual(rows.slice(578,592).map(r=>r[13]),["99-99-4-antifoaming-agents", "99-99-3-artificial-flavouring-substances", "99-99-1-baker-s-yeast-compressed-dried", "99-99-4-enzymes-derived-from-genetically-modified-microorganisms-gmm", "99-99-1-food-preservatives-benzoic-acid", "99-99-1-food-preservatives-potassium-nitrate", "99-99-1-food-preservatives-potassium-nitrite", "99-99-1-food-preservatives-sodium-propionate", "99-99-1-food-preservatives-sorbic-acid", "99-99-1-food-preservatives-sulphur-dioxide", "99-99-1-lactic-acid-ins-270", "99-99-6-microorganisms-specified-under-fssr-and-preparations-not-meant-for-direct-consumption", "99-99-3-natural-flavours-and-natural-flavouring-substances", "99-99-3-nature-identical-flavouring-substances"]);
for(const r of rows.slice(578,592)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");const item=c.PMSV_CATALOGUE.find(q=>q.id===r[13]);assert.equal(item.releaseStatus,"NOT_APPROVED");assert.equal(item.fcs,r[2]);pick.value=r[0];pick.onchange();assert(nodes["#qaBox"].hidden);}
assert.equal(rows.filter(r=>r[1].toLowerCase()==="sorbitol").length,1);assert.equal(rows[455][1],"Sorbitol");assert.equal(open[0][0],333);assert.equal(c.PMSV_CATALOGUE_STATS.openCheckpoints,371);assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);
console.log("R513 coverage-only extension and no duplicate Sorbitol verified");

// R514: verified source-access progress for 170 (still OPEN), 12 confirmed processing-aid groups.
assert.deepStrictEqual(rows.slice(592,604).map(r=>r[13]),["99-99-4-bleaching-washing-denuding-and-peeling-agents", "99-99-4-catalyst", "99-99-4-clarifying-agents-and-filtration-aids", "99-99-4-contact-freezing-and-cooling-agents", "99-99-4-desiccating-agents", "99-99-4-enzymes-from-non-gm-source-for-treatment-or-processing-of-raw-materials-foods-or-ingredients", "99-99-4-flocculating-agents", "99-99-4-generally-permitted-processing-aids", "99-99-4-lubricants-release-and-antistick-agents", "99-99-4-microbial-control-agents-microbial-nutrients-and-microbial-nutrient-adjuncts", "99-99-4-mixtures-premixes-and-preparations-of-permitted-processing-aids", "99-99-4-solvent-for-extraction-and-processing"]);
for(const r of rows.slice(592,604)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");const item=c.PMSV_CATALOGUE.find(q=>q.id===r[13]);assert.equal(item.releaseStatus,"NOT_APPROVED");assert.equal(item.fcs,"99.4");pick.value=r[0];pick.onchange();assert(nodes["#qaBox"].hidden);}
assert.equal(rows.filter(r=>r[2]==="99.4").length,14);assert.equal(open[0][0],333);assert.equal(c.PMSV_CATALOGUE_STATS.openCheckpoints,371);assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);let dw514=c.PMSV_CATALOGUE.find(q=>q.id===rows[169][13]);assert.equal(dw514.finding,rows[169][8]);assert(dw514.finding.includes("retrieved revised 25 May 2026 dairy manual"));assert(dw514.sourceCheck.manualPagesVerified.includes("pp169"));assert.equal(dw514.releaseStatus,"NOT_APPROVED");pick.value=170;pick.onchange();assert(!nodes["#qaDW"].hidden);assert(!nodes["#qaBox"].hidden);console.log("R514 current source evidence and processing aid coverage; 170 remains OPEN");

// R515: 13 99.5 ingredient/fortification routes and scope evidence, not full audits.
assert.deepStrictEqual(rows.slice(604,617).map(r=>r[13]),["99-99-5-fortified-rice-kernel", "99-99-5-nutrients-listed-under-fssr-and-their-non-direct-consumption-preparations", "99-99-5-potassium-iodate", "99-99-5-premix-for-double-fortified-salt", "99-99-5-premix-for-fortified-atta-fortified-multigrain-atta", "99-99-5-premix-for-fortified-bakery-wares", "99-99-5-premix-for-fortified-cereal-products", "99-99-5-premix-for-fortified-fruit-juices", "99-99-5-premix-for-fortified-maida", "99-99-5-premix-for-fortified-milk", "99-99-5-premix-for-fortified-milk-powder", "99-99-5-premix-for-fortified-oil", "99-99-5-vitamin-mineral-premix-for-preparation-of-fortified-rice-kernel-frk"]);
for(const r of rows.slice(604,617)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");const item=c.PMSV_CATALOGUE.find(q=>q.id===r[13]);assert.equal(item.releaseStatus,"NOT_APPROVED");assert.equal(item.fcs,"99.5");pick.value=r[0];pick.onchange();assert(nodes["#qaBox"].hidden);}
assert.equal(rows.filter(r=>r[2]==="99.5").length,13);assert.equal(open[0][0],333);assert.equal(c.PMSV_CATALOGUE_STATS.openCheckpoints,371);assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);let dw515=c.PMSV_CATALOGUE.find(q=>q.id===rows[169][13]);assert.equal(dw515.finding,rows[169][8]);assert(dw515.sourceCheck.candidate.includes("v9"));assert.equal(dw515.releaseStatus,"NOT_APPROVED");pick.value=170;pick.onchange();assert(!nodes["#qaDW"].hidden);assert(!nodes["#qaBox"].hidden);console.log("R515 99.5 destination coverage and dairy whitener OPEN gate verified");

// R516: missing dairy/fat/oil identities; 4 refined-name aliases share open checkpoints.
assert.deepStrictEqual(rows.slice(617,692).map(r=>r[13]),["02-02-1-2-almond-oil", "02-02-1-1-anhydrous-butter-oil", "02-02-1-2-avocado-oil", "02-02-1-3-beef-fat-or-suet", "02-02-1-2-borneo-tallow-illipe-butter", "02-02-1-2-chia-oil", "02-02-1-2-cocoa-butter", "02-02-1-2-coconut-oil-naryal-ka-tel", "02-02-1-2-cotton-seed-oil-binola-ka-tel", "02-02-1-2-dhupa-fat", "02-02-1-2-extra-virgin-olive-oil", "02-02-1-2-flaxseed-or-linseed-oil-tisi-ka-tel", "02-02-1-1-ghee", "02-02-1-3-goat-fat", "02-02-1-2-grapeseed-oil", "02-02-1-2-groundnut-oil-moongh-phali-ka-tel", "02-02-1-2-imported-safflower-seed-oil-and-safflower-seed-oil-high-oleic-acid-imported-or-domestic", "02-02-1-2-kokum-fat", "02-02-1-3-lard", "02-02-1-2-mahua-oil", "02-02-1-2-maize-corn-oil", "02-02-1-2-mango-kernel-fat", "02-02-1-2-multi-source-edible-oil", "02-02-1-3-mutton-fat", "02-02-1-2-niger-seed-oil-sargiya-ka-tel", "02-02-1-2-olive-oil", "02-02-1-2-olive-pomace-oil", "02-02-1-2-ordinary-virgin-olive-oil", "02-02-1-2-palm-kernel-oil", "02-02-1-2-palm-kernel-olein", "02-02-1-2-palm-kernel-stearin", "02-02-1-2-palm-oil", "02-02-1-2-palm-stearin", "02-02-1-2-palm-superolein", "02-02-1-2-palmolein", "02-02-1-2-phulwara-fat", "02-02-1-2-poppy-seed-oil", "02-02-1-2-rapeseed-oil-toria-oil-or-mustard-oil-sarson-ka-tel", "02-02-1-2-rapeseed-or-mustard-oil-low-erucic-acid", "02-02-1-2-refined-almond-oil", "02-02-1-2-refined-avocado-oil", "02-02-1-2-refined-chia-oil", "02-02-1-2-refined-coconut-oil", "02-02-1-2-refined-flaxseed-or-linseed-oil-tisi-ka-tel", "02-02-1-2-refined-groundnut-oil", "02-02-1-2-refined-mustard-rapeseed-oil", "02-02-1-2-refined-nigerseed-oil", "02-02-1-2-refined-olive-oil", "02-02-1-2-refined-olive-pomace-oil", "02-02-1-2-refined-palm-kernel-oil", "02-02-1-2-refined-palm-kernel-stearin", "02-02-1-2-refined-palm-oil", "02-02-1-2-refined-palm-stearin", "02-02-1-2-refined-palm-superolein", "02-02-1-2-refined-palmolein", "02-02-1-2-refined-poppyseed-oil", "02-02-1-2-refined-safflower-seed-oil-barrey-ka-tel", "02-02-1-2-refined-salseed-fat", "02-02-1-2-refined-soyabean-oil", "02-02-1-2-refined-sunflower-seed-oil", "02-02-1-2-refined-sunflower-seed-oil-high-oleic-acid", "02-02-1-2-refined-taramira-oil", "02-02-1-2-refined-til-oil-gingelly-or-sesame-oil", "02-02-1-2-refined-watermelonseed-oil", "02-02-1-2-rice-bran-oil", "02-02-1-2-safflower-seed-oil-barrey-ka-tel", "02-02-1-2-shea-butter", "02-02-1-2-soyabean-oil", "02-02-1-2-sun-flower-seed-oil", "02-02-1-2-sunflower-seed-oil-high-oleic-acid", "02-02-1-2-taramira-oil", "02-02-1-2-til-oil-gingelly-or-sesame-oil", "02-02-1-2-virgin-coconut-oil", "02-02-1-2-virgin-olive-oil", "02-02-1-2-water-melon-seed-oil"]);
for(const r of rows.slice(617,692)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");const item=c.PMSV_CATALOGUE.find(q=>q.id===r[13]);assert.equal(item.releaseStatus,"NOT_APPROVED");assert.equal(item.fcs,r[2]);pick.value=r[0];pick.onchange();assert(nodes["#qaBox"].hidden);}
assert.equal(open[0][0],333);assert.equal(c.PMSV_CATALOGUE_STATS.openCheckpoints,371);assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);let dw516=c.PMSV_CATALOGUE.find(q=>q.id===rows[169][13]);assert.equal(dw516.finding,rows[169][8]);assert(dw516.sourceCheck.candidate.includes("v9"));assert.equal(dw516.releaseStatus,"NOT_APPROVED");pick.value=170;pick.onchange();assert(!nodes["#qaDW"].hidden);assert(!nodes["#qaBox"].hidden);console.log("R516 oil/fat coverage and dairy whitener OPEN gate verified");

// R517: missing routes; retain exact previous IDs and do not route open products to a completed calculator.
assert.deepStrictEqual(rows.slice(692).map(r=>r[13]),["14-14-2-7-aromatized-wine", "14-14-2-1-flavoured-beer", "99-99-7-ingredients-listed-under-food-safety-and-standards-regulations-excluding-nutraceutical-regulations", "99-99-7-lactulose-syrup", "99-99-7-neutral-spirit-neutral-alcohol-neutral-grain-spirit-pure-grain-alcohol-or-extra-neutral-alcohol-ena", "14-14-2-non-alcoholic-counterpart-of-alcoholic-beverage", "99-99-7-oligofructose", "99-99-7-phyto-or-plant-stanol", "99-99-7-phyto-or-plant-sterol", "04-04-1-2-10-pickles-made-from-fruits-fcs-04-1-2-10", "14-14-2-3-3-sherry"]);
for(const r of rows.slice(692)){assert.equal(r[4],"Open");assert.equal(r[5],"Pending full audit");const item=c.PMSV_CATALOGUE.find(q=>q.id===r[13]);assert.equal(item.releaseStatus,"NOT_APPROVED");assert.equal(item.fcs,r[2]);pick.value=r[0];pick.onchange();assert(nodes["#qaBox"].hidden);}
assert.equal(rows[394][2],"04.1.2.3");assert.equal(rows.filter(r=>r[1].startsWith("Pickles (made from Fruits)")&&r[2]==="04.1.2.10").length,1);assert.equal(rows.filter(r=>r[1].toLowerCase()==="sorbitol").length,1);assert.equal(open[0][0],333);assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);pick.value=170;pick.onchange();assert(!nodes["#qaDW"].hidden);assert(!nodes["#qaBox"].hidden);console.log("R517 additional coverage and existing 170 OPEN gate verified");

const ashFn=new Function(panel.slice(panel.indexOf('function dwAshSensitivity'),panel.indexOf('function auditNutrition'))+';return dwAshSensitivity')();
const ashBase={moisture:'4',fat:'20',sucrose:'16',dextrose:'0',maltodextrin:'0',ash:'5.58'};
let ashCount=0;const verifyAsh=(fn)=>{fn();ashCount++};
const ash=(q={})=>ashFn({...ashBase,...q});
verifyAsh(()=>{let r=ash();assert.equal(r.method.relation,'equal');assert.equal(r.sensitivity.relation,'equal');assert.equal(r.method.denominator,60);assert.equal(r.catalogueAudit,'FULL_AUDIT_COMPLETED');assert.equal(r.releaseDecision,'HOLD');assert(r.referenceOnly)});
verifyAsh(()=>assert.equal(ash({ash:'5.579999'}).method.relation,'below'));
verifyAsh(()=>assert.equal(ash({ash:'5.580001'}).method.relation,'above'));
verifyAsh(()=>{let r=ash({dextrose:'2',maltodextrin:'3',ash:'5.5'});assert.equal(r.method.relation,'below');assert.equal(r.sensitivity.relation,'above');assert(r.comparisonChanges);assert.equal(r.sensitivity.denominator,55)});
verifyAsh(()=>{let r=ash({dextrose:'2',maltodextrin:'3',ash:'5.115'});assert.equal(r.sensitivity.relation,'equal');assert.equal(r.method.relation,'below')});
verifyAsh(()=>assert.equal(ash({dextrose:'2',maltodextrin:'3',ash:'5.114999'}).sensitivity.relation,'below'));
verifyAsh(()=>assert.equal(ash({dextrose:'2',maltodextrin:'3',ash:'5.115001'}).sensitivity.relation,'above'));
for(const k of Object.keys(ashBase))for(const v of ['',null,undefined,0,'NaN','Infinity','-1','101','1.0000001','1e-5',' 1','1 ','1,5'])
 verifyAsh(()=>{let r=ash({[k]:v});assert.equal(r.state,'invalid-input');assert(r.missing.includes(k));assert.equal(r.releaseDecision,'HOLD')});
for(const q of [{fat:'96'},{fat:'80',sucrose:'16'},{dextrose:'60'},{maltodextrin:'60'},{ash:'60.000001'},{dextrose:'10',ash:'51'}])
 verifyAsh(()=>assert.equal(ash(q).state,'nonphysical-input'));
verifyAsh(()=>assert(ash({moisture:'4.000001'}).recordedMoistureAbove4));
verifyAsh(()=>assert(!ash().recordedMoistureAbove4));
verifyAsh(()=>assert(ash({sucrose:'18.000001'}).recordedSucroseAbove18));
verifyAsh(()=>assert(!ash({sucrose:'18'}).recordedSucroseAbove18));
verifyAsh(()=>{pick.value=170;pick.onchange();assert(!nodes['#qaDW'].hidden);assert(!nodes['#qaBox'].hidden);for(const [k,v] of Object.entries(ashBase))nodes['#qaDW'+k].value=v;nodes['#qaDWash'].oninput();assert(nodes['#qaDWResult'].children.map(x=>x.textContent).join(' ').includes('equal 9.3%'));assert(nodes['#qaDWResult'].children[0].textContent.includes('HOLD'));});
verifyAsh(()=>{pick.value=169;pick.onchange();assert(nodes['#qaDW'].hidden);assert(!nodes['#qaBox'].hidden);assert.equal(nodes['#qaDWResult'].children.length,0);for(const k of Object.keys(ashBase))assert.equal(nodes['#qaDW'+k].value,'')});
verifyAsh(()=>{pick.value=170;pick.onchange();assert(!nodes['#qaDW'].hidden);assert(!nodes['#qaBox'].hidden);for(const k of Object.keys(ashBase))assert.equal(nodes['#qaDW'+k].value,'');nodes['#qaFind'].value='999999';nodes['#qaFind'].oninput();assert(nodes['#qaDW'].hidden);nodes['#qaFind'].value='';nodes['#qaFind'].oninput();});
console.log('R518 actual UI ash sensitivity and hold gates: '+ashCount+' tests passed');

const proteinFn=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwProteinReference')();
const acidityFn=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwVariantAcidityReference')();
const protBase={moisture:'4',fat:'16',sucrose:'11.2',dextrose:'2',maltodextrin:'3',nitrogen:'3.4',ash:'5'};
const prot=(q={})=>proteinFn({...protBase,...q});let protCount=0;const verifyProt=fn=>{fn();protCount++};
verifyProt(()=>{let p=prot();assert.equal(p.denominator,63.8);assert.equal(p.proteinAsSold,21.692);assert.equal(p.proteinMSNF,34);assert.equal(p.relation,'equal');assert.equal(p.catalogueAudit,'FULL_AUDIT_COMPLETED');assert.equal(p.releaseDecision,'HOLD');assert(p.referenceOnly)});
verifyProt(()=>assert.equal(prot({nitrogen:'3.399999'}).relation,'below'));
verifyProt(()=>assert.equal(prot({nitrogen:'3.400001'}).relation,'above'));
verifyProt(()=>assert.equal(prot({dextrose:'0',maltodextrin:'0'}).denominator,68.8));
verifyProt(()=>assert.equal(prot({dextrose:'0',maltodextrin:'0'}).relation,'below'));
verifyProt(()=>assert(prot({ash:'43'}).proteinPlusAshConflict));
verifyProt(()=>assert(!prot({ash:'42.108'}).proteinPlusAshConflict));
verifyProt(()=>assert(prot({ash:'42.108001'}).proteinPlusAshConflict));
verifyProt(()=>assert.equal(prot({ash:''}).state,'reference-only'));
for(const k of ['moisture','fat','sucrose','dextrose','maltodextrin','nitrogen'])for(const val of ['',null,undefined,0,'NaN','Infinity','-1','101','1.0000001','1e-5',' 1','1 ','1,5'])
 verifyProt(()=>{let p=prot({[k]:val});assert.equal(p.state,'invalid-input');assert(p.missing.includes(k));assert.equal(p.releaseDecision,'HOLD')});
for(const q of [{fat:'96'},{dextrose:'80'},{maltodextrin:'80'},{nitrogen:'10.1'},{nitrogen:'100'}])verifyProt(()=>assert.equal(prot(q).state,'nonphysical-input'));
verifyProt(()=>assert(prot({moisture:'4.000001'}).recordedMoistureAbove4));
verifyProt(()=>assert(!prot().recordedMoistureAbove4));
verifyProt(()=>assert(prot({sucrose:'18.000001'}).recordedSucroseAbove18));
verifyProt(()=>assert(!prot({sucrose:'18'}).recordedSucroseAbove18));
for(const [fat,v,cap] of [['0','Skimmed',1.5],['1.5','Skimmed',1.5],['1.500001','Low Fat',1.5],['9.999999','Low Fat',1.5],['10','Medium Fat',1.5],['19.999999','Medium Fat',1.5],['20','High Fat',1.2],['20.000001','High Fat',1.2]])
 for(const [acid,expected] of [[(cap-.000001).toFixed(6),'below'],[cap.toFixed(6),'equal'],[(cap+.000001).toFixed(6),'above']])
 verifyProt(()=>{let p=acidityFn({fat,acidity:acid});assert(p.variant.startsWith(v));assert.equal(p.ceiling,cap);assert.equal(p.relation,expected);assert.equal(p.releaseDecision,'HOLD')});
for(const k of ['fat','acidity'])for(const q of ['',null,'-1','101','1e-6'])verifyProt(()=>assert.equal(acidityFn({fat:'20',acidity:'1.2',[k]:q}).state,'invalid-input'));
verifyProt(()=>{pick.value=170;pick.onchange();for(const [k,v] of Object.entries(protBase))nodes['#qaDW'+k].value=v;nodes['#qaDWacidity'].value='1.5';nodes['#qaDWnitrogen'].oninput();assert(nodes['#qaDWProteinResult'].children.map(x=>x.textContent).join(' ').includes('equal 34%'));assert(nodes['#qaDWVariantResult'].children.map(x=>x.textContent).join(' ').includes('Medium Fat'));assert(!nodes['#qaBox'].hidden);assert(nodes['#qaDWProteinResult'].children[0].textContent.includes('HOLD'));});
verifyProt(()=>{nodes['#qaDWash'].value='';nodes['#qaDWash'].oninput();assert(nodes['#qaDWProteinResult'].children.map(x=>x.textContent).join(' ').includes('equal 34%'));assert(nodes['#qaDWResult'].children.map(x=>x.textContent).join(' ').includes('valid values'));});
verifyProt(()=>{pick.value=169;pick.onchange();assert(nodes['#qaDW'].hidden);assert.equal(nodes['#qaDWnitrogen'].value,'');assert.equal(nodes['#qaDWacidity'].value,'');assert.equal(nodes['#qaDWProteinResult'].children.length,0);assert.equal(nodes['#qaDWVariantResult'].children.length,0);});
console.log('R519 actual UI conditional protein, measured variant/acidity and hold gates: '+protCount+' tests passed');
const pRef=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwPhosphorusReference')();
const aRef=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwAntioxidantReference')();
let addCount=0;const verifyAdd=fn=>{fn();addCount++};
for(const matrix of ['Sold','Consumed'])for(const [val,relation] of [['2999.999999','below'],['3000','equal'],['3000.000001','above']])verifyAdd(()=>{let q=pRef({['addedP'+matrix]:val,['totalP'+matrix]:val},matrix);assert.equal(q.addedRelation,relation);assert.equal(q.totalRelation,relation);assert.equal(q.releaseDecision,'HOLD');assert.equal(q.catalogueAudit,'FULL_AUDIT_COMPLETED');});
verifyAdd(()=>{let q=pRef({addedPConsumed:'2000',totalPConsumed:'3500'},'Consumed');assert.equal(q.addedRelation,'below');assert.equal(q.totalRelation,'above');assert(!q.massConflict);});
verifyAdd(()=>assert(pRef({addedPSold:'3000.000001',totalPSold:'3000'},'Sold').massConflict));
verifyAdd(()=>assert.equal(pRef({addedPSold:'0',totalPSold:'0'},'Consumed').state,'invalid-input'));
verifyAdd(()=>assert.equal(pRef({},'Tea').state,'invalid-matrix'));
const aBase={consumedFat:'20',consumedBHA:'20',consumedBHT:'40',consumedPG:'200'};
for(const [key,vals,get] of [['consumedBHA',['19.999999','20','20.000001'],p=>p.bha.relation],['consumedBHT',['39.999999','40','40.000001'],p=>p.bht.relation],['consumedPG',['199.999999','200','200.000001'],p=>p.pg]])for(const [i,val] of vals.entries())verifyAdd(()=>{let q=aRef({...aBase,[key]:val});assert.equal(get(q),['below','equal','above'][i]);assert.equal(q.releaseDecision,'HOLD');assert(q.mixedGroup);});
verifyAdd(()=>{let q=aRef(aBase);assert.equal(q.bha.value,100);assert.equal(q.bht.value,200);assert.equal(q.catalogueAudit,'FULL_AUDIT_COMPLETED');});
verifyAdd(()=>assert.equal(aRef({...aBase,consumedFat:'0'}).state,'nonphysical-input'));
verifyAdd(()=>{let q=aRef({consumedFat:'0',consumedBHA:'0',consumedBHT:'0',consumedPG:'0'});assert.equal(q.bha,null);assert.equal(q.bht,null);assert(!q.mixedGroup);});
verifyAdd(()=>assert(!aRef({...aBase,consumedBHT:'0',consumedPG:'0'}).mixedGroup));
for(const value of ['',null,undefined,0,'NaN','Infinity','-1','1000000.000001','0.0000001','1e-6',' 1','1 '])for(const k of ['addedPSold','totalPSold'])verifyAdd(()=>{let q=pRef({addedPSold:'1',totalPSold:'2',[k]:value},'Sold');assert.equal(q.state,'invalid-input');assert(q.missing.includes(k));});
for(const value of ['',null,undefined,0,'NaN','Infinity','-1','1000000.000001','0.0000001','1e-6',' 1','1 '])for(const k of Object.keys(aBase))verifyAdd(()=>{let q=aRef({...aBase,[k]:value});assert.equal(q.state,'invalid-input');assert(q.missing.includes(k));});
verifyAdd(()=>{pick.value=170;pick.onchange();for(const [k,v] of Object.entries({...aBase,addedPSold:'1000',totalPSold:'3500',addedPConsumed:'0',totalPConsumed:'1000',kindPSold:'quantified',loqPSold:'5',methodPSold:'synthetic method',scopePSold:'documented',routePSold:'adopted',kindPConsumed:'quantified',loqPConsumed:'5',methodPConsumed:'synthetic method',scopePConsumed:'documented',routePConsumed:'validated-alternate',antEvidence:'formulation'}))nodes['#qaDW'+k].value=v;nodes['#qaDWconsumedBHA'].oninput();let p=nodes['#qaDWPResult'].children.map(x=>x.textContent).join(' '),a=nodes['#qaDWAResult'].children.map(x=>x.textContent).join(' ');assert(p.includes('lab total P above'));assert(p.includes('Actual consumed food'));assert(a.includes('equal 100'));assert(a.includes('Note 196'));assert(!nodes['#qaBox'].hidden);});
verifyAdd(()=>{pick.value=169;pick.onchange();assert(nodes['#qaDW'].hidden);assert.equal(nodes['#qaDWconsumedBHA'].value,'');assert.equal(nodes['#qaDWPResult'].children.length,0);assert.equal(nodes['#qaDWAResult'].children.length,0);});
console.log('R520 original Gazette provenance + additive diagnostic: '+addCount+' tests passed');
const labRef=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwPhosphorusLabReference')();
const evidenceRef=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwAntioxidantEvidence')();
let labCount=0;const vl=fn=>{fn();labCount++};
const lb={addedPSold:'100',totalPSold:'3000',loqPSold:'6',kindPSold:'quantified',scopePSold:'documented',routePSold:'adopted',methodPSold:'synthetic validated procedure'};
vl(()=>{const q=labRef(lb,'Sold');assert.equal(q.state,'quantified-reference');assert.equal(q.totalRelation,'equal');assert.equal(q.releaseDecision,'HOLD');assert.equal(q.catalogueAudit,'FULL_AUDIT_COMPLETED')});
for(const key of ['scopePSold','methodPSold'])for(const value of ['',null,undefined,' '])vl(()=>assert.equal(labRef({...lb,[key]:value},'Sold').state,'method-evidence-missing'));
vl(()=>assert.equal(labRef({...lb,scopePSold:'unverified'},'Sold').state,'method-evidence-missing'));
for(const route of ['',null,'unknown','draft','other'])vl(()=>assert.equal(labRef({...lb,routePSold:route},'Sold').state,'method-route-missing'));
vl(()=>assert.equal(labRef({...lb,routePSold:'validated-alternate'},'Sold').state,'quantified-reference'));
vl(()=>assert.equal(labRef(lb,'Consumed').state,'method-evidence-missing'));
vl(()=>assert.equal(labRef(lb,'unknown').state,'invalid-matrix'));
for(const [val,state] of [['0','below-quantitation-limit'],['5.999999','below-quantitation-limit'],['6','quantified-reference'],['6.000001','quantified-reference']])vl(()=>assert.equal(labRef({...lb,totalPSold:val},'Sold').state,state));
for(const v of ['',null,'0','-1','NaN','1e-6'])vl(()=>assert.equal(labRef({...lb,loqPSold:v},'Sold').state,'quantitation-evidence-missing'));
for(const kind of ['nd','ltloq']){
 for(const val of ['0','6','100'])vl(()=>assert.equal(labRef({...lb,kindPSold:kind,totalPSold:val},'Sold').state,'censored-point-conflict'));
 for(const [bound,rel] of [['2999.999999','below'],['3000','equal'],['3000.000001','above']])vl(()=>{const q=labRef({...lb,kindPSold:kind,totalPSold:'',loqPSold:bound},'Sold');assert.equal(q.state,'censored');assert.equal(q.boundRelation,rel);assert.equal(q.totalRelation,undefined);assert.equal(q.massConflict,undefined);assert.equal(q.releaseDecision,'HOLD')});
 vl(()=>assert.equal(labRef({...lb,kindPSold:kind,totalPSold:'',loqPSold:'0'},'Sold').state,'reporting-bound-missing'));
}
vl(()=>assert.equal(labRef({...lb,kindPSold:''},'Sold').state,'result-type-missing'));
vl(()=>{let q=labRef({...lb,addedPSold:''},'Sold');assert.equal(q.state,'formulation-evidence-missing');assert.equal(q.totalRelation,'equal');assert.equal(q.massConflict,undefined)});
vl(()=>assert.equal(evidenceRef(aBase).state,'evidence-missing'));
vl(()=>assert.equal(evidenceRef({...aBase,antEvidence:'colorimetric-unresolved'}).state,'interference-unresolved'));
vl(()=>assert.equal(evidenceRef({...aBase,antEvidence:'validated-lab'}).state,'method-route-missing'));
vl(()=>assert.equal(evidenceRef({...aBase,antEvidence:'validated-lab',antAuthority:'unknown'}).state,'method-route-missing'));
for(const ev of ['formulation','validated-lab'])vl(()=>{let q=evidenceRef({...aBase,antEvidence:ev,antAuthority:'adopted'});assert.equal(q.state,'reference-only');assert(q.mixedGroup);assert.equal(q.releaseDecision,'HOLD');assert.equal(q.evidence,ev)});
vl(()=>{pick.value=170;pick.onchange();for(const [k,v] of Object.entries({...lb,...aBase,kindPSold:'nd',totalPSold:'',antEvidence:'colorimetric-unresolved'}))nodes['#qaDW'+k].value=v;nodes['#qaDWkindPSold'].onchange();let p=nodes['#qaDWPResult'].children.map(x=>x.textContent).join(' '),a=nodes['#qaDWAResult'].children.map(x=>x.textContent).join(' ');assert(p.includes('No exact total-P result'));assert(!p.includes('lab total P'));assert(a.includes('interference unresolved'));assert(!a.includes('equal 100'));assert(!nodes['#qaBox'].hidden)});
vl(()=>{nodes['#qaDWtotalPSold'].value='0';nodes['#qaDWtotalPSold'].oninput();assert(nodes['#qaDWPResult'].children.map(x=>x.textContent).join(' ').includes('Clear the point concentration'))});
vl(()=>{nodes['#qaDWkindPSold'].value='quantified';nodes['#qaDWtotalPSold'].value='6';nodes['#qaDWkindPSold'].onchange();assert(nodes['#qaDWPResult'].children.map(x=>x.textContent).join(' ').includes('lab total P below'))});
vl(()=>{pick.value=169;pick.onchange();for(const k of ['methodPSold','kindPSold','scopePSold','routePSold','loqPSold','antEvidence','antAuthority'])assert.equal(nodes['#qaDW'+k].value,'');assert.equal(nodes['#qaDWPResult'].children.length,0);assert.equal(nodes['#qaDWAResult'].children.length,0)});
console.log('R521 laboratory provenance, censored result and interference hold gates: '+labCount+' tests passed');

const reportedAshFn=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwReportedAshReference')();
const arBase={reportedAsh:'9.3',reportedAshBasis:'moisture-fat-added-sugar-free',reportedAshMethod:'fssai-01.064',ashCompositionEvidence:'documented',dextrose:'0',maltodextrin:'0'};
let arCount=0;const va=fn=>{fn();arCount++};
for(const [v,rel] of [['9.299999','below'],['9.3','equal'],['9.300001','above']]){
 for(const [dex,mal,state] of [['0','0','prescribed-method-reference'],['0.000001','0','prescribed-method-reference'],['0','0.000001','prescribed-method-reference']])va(()=>{const r=reportedAshFn({...arBase,reportedAsh:v,dextrose:dex,maltodextrin:mal});assert.equal(r.relation,rel);assert.equal(r.state,state);assert.equal(r.releaseDecision,'HOLD');assert.equal(r.catalogueAudit,'FULL_AUDIT_COMPLETED')});
}
for(const v of ['', 'as-sold','dry','other'])va(()=>{const r=reportedAshFn({...arBase,reportedAshBasis:v});assert.equal(r.state,'basis-missing-or-incompatible');assert.equal(r.relation,undefined)});
for(const v of ['', 'bis-only','other'])va(()=>{const r=reportedAshFn({...arBase,reportedAshMethod:v});assert.equal(r.state,'method-evidence-missing');assert.equal(r.relation,undefined)});
for(const v of ['', '-1','101','9.3000001','NaN','1e-6'])va(()=>assert.equal(reportedAshFn({...arBase,reportedAsh:v}).state,'invalid-result'));
for(const k of ['dextrose','maltodextrin','ashCompositionEvidence'])va(()=>{const r=reportedAshFn({...arBase,[k]:''});assert.equal(r.state,'composition-unverified');assert.equal(r.relation,undefined)});
va(()=>{pick.value=170;pick.onchange();for(const [k,v] of Object.entries(arBase))nodes['#qaDW'+k].value=v;nodes['#qaDWreportedAsh'].oninput();assert(nodes['#qaDWReportedAshResult'].children.map(x=>x.textContent).join(' ').includes('equal 9.3%'));assert(nodes['#qaDWResult'].children.map(x=>x.textContent).join(' ').includes('Enter valid values'))});
va(()=>{nodes['#qaDWdextrose'].value='1';nodes['#qaDWdextrose'].oninput();assert(nodes['#qaDWReportedAshResult'].children.map(x=>x.textContent).join(' ').includes('01.064 still uses its published 01.061 added-sugar input'))});
va(()=>{nodes['#qaDWreportedAshBasis'].value='dry';nodes['#qaDWreportedAshBasis'].onchange();assert(!nodes['#qaDWReportedAshResult'].children.map(x=>x.textContent).join(' ').includes('equal 9.3%'))});
va(()=>{pick.value=169;pick.onchange();assert(!nodes['#qaDWreportedAsh'].value);assert(!nodes['#qaDWreportedAshMethod'].value);assert.equal(nodes['#qaDWReportedAshResult'].children.length,0)});
console.log('R522 independent reported ash basis and method, mixed-carbohydrate and stale state gates: '+arCount+' tests passed');

// R523 catalogue resolution tests: full audit status never becomes SKU release.
assert.equal(rows[169][4],'Full audit completed');
assert.equal(c.PMSV_CATALOGUE_STATS.completedCheckpoints,332);
assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);
assert.equal(c.PMSV_CATALOGUE_STATS.openCheckpoints,371);
assert.equal(open[0][0],333);
const dw523=c.PMSV_CATALOGUE.find(q=>q.id===rows[169][13]);
assert.equal(dw523.reviewStatus,'FULL AUDIT COMPLETED • SKU EVIDENCE HOLD');
assert.equal(dw523.releaseStatus,'NOT_APPROVED');
assert(dw523.sourceCheck.R523.includes('No unprinted group-sum formula'));
pick.value=170;pick.onchange();assert(!nodes['#qaDW'].hidden);
const p523=new Function(panel.slice(panel.indexOf('function dwReadPercent'),panel.indexOf('function auditNutrition'))+';return dwPhosphorusLabReference')();
let q523=p523({addedPSold:'3000',addedPEvidenceSold:'documented',totalPSold:'',kindPSold:'',loqPSold:'',methodPSold:'',scopePSold:'',routePSold:''},'Sold');
assert.equal(q523.addedRelation,'equal');assert.equal(q523.catalogueAudit,'FULL_AUDIT_COMPLETED');assert.equal(q523.releaseDecision,'HOLD');
q523=p523({addedPSold:'3000',addedPEvidenceSold:'unknown',totalPSold:'',kindPSold:'',loqPSold:'',methodPSold:'',scopePSold:'',routePSold:''},'Sold');
assert.equal(q523.addedRelation,null);assert.equal(q523.releaseDecision,'HOLD');
for(const v of ['2999.999999','3000','3000.000001']){
 const q=p523({addedPSold:v,addedPEvidenceSold:'documented',totalPSold:'',kindPSold:'',loqPSold:'',methodPSold:'',scopePSold:'',routePSold:''},'Sold');
 assert.equal(q.addedRelation,v==='2999.999999'?'below':v==='3000'?'equal':'above');
}
console.log('R523 Dairy Whitener catalogue-rule resolution and SKU HOLD gates passed');

// R524 unique tracker: dynamic coverage, exact duplicate mapping history, stable IDs.
const trackerFn=new Function(panel.slice(panel.indexOf('function buildUniqueAuditTracker'),panel.indexOf('const auditTracker='))+';return buildUniqueAuditTracker')();
const tr524=trackerFn(rows);
assert.deepStrictEqual(tr524.stats,{totalUnique:700,distinctAudited:329,openUnique:371,numberedCheckpoints:703,completedCheckpoints:332,openCheckpoints:371,repeatRecords:3,repeatGroups:3});
assert(nodes['#qaCoverageSummary'].textContent.includes('329 / 700 unique products fully audited (47.00%)'));
assert(nodes['#qaDuplicateSummary'].textContent.includes('3 extra historical records'));
assert.deepStrictEqual(tr524.groups.filter(g=>g.rows.length>1).map(g=>g.rows.map(r=>r[0])),[[7,135],[18,113],[19,122]]);
nodes['#qaFind'].value='';nodes['#qaStatus'].value='';nodes['#qaStatus'].onchange();assert.equal(pick.children.length,700);
nodes['#qaStatus'].value='Full audit completed';nodes['#qaStatus'].onchange();assert.equal(pick.children.length,329);
nodes['#qaStatus'].value='history';nodes['#qaStatus'].onchange();assert.equal(pick.children.length,703);
nodes['#qaStatus'].value='duplicates';nodes['#qaStatus'].onchange();assert.equal(pick.children.length,6);
nodes['#qaStatus'].value='';nodes['#qaFind'].value='135';nodes['#qaFind'].oninput();assert.equal(pick.children.length,1);assert.equal(+pick.value,135);assert(nodes['#qaInfo'].children.some(x=>x.textContent?.includes('stable checkpoints 7, 135')));
nodes['#qaFind'].value='Coffee-Chicory Mixture';nodes['#qaFind'].oninput();assert.equal(pick.children.length,1);
const mixed=rows.map(r=>r.slice());mixed[134][4]='Open';const mt=trackerFn(mixed);assert.equal(mt.stats.distinctAudited,328);assert.equal(mt.stats.openUnique,372);assert.equal(mt.byCheckpoint.get(7).representative[0],135);
assert.equal(tr524.groups.find(g=>g.status==='Open').ordinal,330);assert.equal(tr524.groups.find(g=>g.status==='Open').representative[0],333);
console.log('R524 unique-product tracker, three historical repeat mappings, missing/open group gates and stable checkpoint search passed');

const danbo=new Function(panel.slice(panel.indexOf('function danboReference'),panel.indexOf('function auditNutrition'))+';return danboReference')();
const b525={moisture:'39',fat:'27.45',fatBasis:'wet',sample:'same',coliform:'100,500,500,500,100',staph:'10,100,100,100,10',yeast:'100,500,500,500,100',ecoli:'<10,9,0,<5,<1',pathBasis:'25g',salmonella:'absent,absent,absent,absent,absent',listeria:'absent,absent,absent,absent,absent',nataRoute:'surface',nata:'40',area:'2',depth:'5',addEvidence:'documented',nisin:'12',calcium:'200',rib:'300',sorbate:'3000',sorbBasis:'acid',prop:'3000',propBasis:'acid',cover:'yes',remove:'yes'};
let count525=0;
function d525(p,key,expected){const r=danbo({...b525,...p});assert.equal(key.split('.').reduce((x,k)=>x[k],r),expected);assert.equal(r.catalogueAudit,'COMPLETE');assert.equal(r.releaseDecision,'HOLD');count525++}
d525({},'composition.moistureOK',true);d525({},'composition.fatOK',true);
d525({fat:'27.449999'},'composition.fatOK',false);d525({fat:'27.450001'},'composition.fatOK',true);
d525({moisture:'39.000001'},'composition.moistureOK',false);d525({moisture:'38.999999'},'composition.moistureOK',true);
d525({fatBasis:'dry',fat:'45'},'composition.fatOK',true);d525({fatBasis:'dry',fat:'44.999999'},'composition.fatOK',false);
d525({fat:'70'},'composition.state','mass-conflict');d525({moisture:'100'},'composition.state','missing-or-invalid');
for(const v of ['', '-1','101','39.0000001','NaN','1e-6'])d525({moisture:v},'composition.state','missing-or-invalid');
d525({sample:''},'composition.state','missing-or-invalid');
for(const [k,m,M] of [['coliform',100,500],['staph',10,100],['yeast',100,500]]){
 d525({},'hygiene.'+k,'within');d525({[k]:[m,M,M,M,M].join(',')},'hygiene.'+k,'outside');
 d525({[k]:[m,M,M+1,m,m].join(',')},'hygiene.'+k,'outside');d525({[k]:'0,0,0,0'},'hygiene.'+k,'missing-or-invalid');
}
d525({},'hygiene.ecoli','within');d525({ecoli:'<10,10,0,0,0'},'hygiene.ecoli','outside');d525({ecoli:'<11,0,0,0,0'},'hygiene.ecoli','insufficient-reporting-limit');
for(const k of ['salmonella','listeria']){d525({},'safety.'+k,'within');d525({[k]:'absent,absent,absent,absent,present'},'safety.'+k,'outside');d525({[k]:'absent'},'safety.'+k,'missing-or-invalid');d525({pathBasis:''},'safety.'+k,'basis-unverified')}
d525({},'additives.natamycin','within-reference');d525({nataRoute:'bulk'},'additives.natamycin','route-not-permitted');d525({nataRoute:'none',nata:'0'},'additives.natamycin','documented-no-use');
for(const [k,v] of [['nata','40.000001'],['area','2.000001'],['depth','5.000001']]){d525({[k]:v},'additives.natamycin','above');d525({[k]:''},'additives.natamycin','basis-or-data-missing')}
for(const [k,out,cap] of [['nisin','nisin',12],['calcium','calciumChloride',200],['rib','riboflavins',300],['sorbate','sorbates',3000],['prop','propionates',3000]]){d525({},'additives.'+out,'within');d525({[k]:String(cap+1)},'additives.'+out,'above');d525({addEvidence:''},'additives.'+out,'basis-or-data-missing')}
d525({sorbBasis:'salt'},'additives.sorbates','basis-or-data-missing');d525({propBasis:'salt'},'additives.propionates','basis-or-data-missing');
d525({},'coverWarning','recorded');d525({remove:''},'coverWarning','missing');d525({cover:''},'coverWarning','scope-unknown');
pick.value=171;pick.onchange();assert(!nodes['#qaDanbo'].hidden);assert(!nodes['#qaBox'].hidden);
for(const [k,v] of Object.entries(b525))nodes['#qaDanbo'+k].value=v;
nodes['#qaDanbofat'].oninput();assert(nodes['#qaDanboResult'].children.map(x=>x.textContent).join(' ').includes('dry milk fat 45.000000%'));
pick.value=172;pick.onchange();assert(nodes['#qaDanbo'].hidden);assert(!nodes['#qaDanbofat'].value);assert.equal(nodes['#qaDanboResult'].children.length,0);
assert.equal(rows[170][4],'Full audit completed');assert.equal(open[0][0],333);
console.log('R525 Danbo partial reference, exact boundaries, missing evidence, matrix/stage and stale input: '+count525+' tests passed; catalogue source checks and SKU HOLD');

const reg526=new Function(panel.slice(panel.indexOf('const DANBO_REG_ROWS='),panel.indexOf('function auditNutrition'))+';return {rows:DANBO_REG_ROWS,check:danboRegulatoryReference}')();
let n526=0;const test526=(v,key,expected)=>{const r=reg526.check(v);assert.equal(key.split('.').reduce((x,k)=>x[k],r),expected);assert.equal(r.releaseDecision,'HOLD');assert.equal(r.catalogueAudit,'COMPLETE');n526++};
for(const a of reg526.rows.filter(a=>!a.species&&!a.id.startsWith("milk-pest-"))){
 const b={analyte:a.id,matrix:a.matrix,marker:'documented',report:'quantified',result:a.cap,unit:a.unit,basis:a.basis,markerSpecific:a.markerRule};
 const good=a.id.startsWith('emrl-')?'within-EMRL-prohibited-use-NOT-permission':'within-reference';
 test526(b,'residue',good);
 test526({...b,result:(Number(a.cap)+0.000001).toFixed(6)},'residue','above-reference');
 test526({...b,matrix:'wrong'},'residue','missing-or-invalid');
 test526({...b,report:'ND-with-LOQ',result:'0'},'residue','reporting-limit-missing');
 test526({...b,report:'less-than',result:(Number(a.cap)+0.000001).toFixed(6)},'residue','insufficient-reporting-limit');
 test526({...b,unit:'mg/L'},'residue','unit-or-basis-unverified');
}
const fat526=reg526.rows.find(a=>a.basis==='fat'&&a.cap==='0.1');
const fatB={analyte:fat526.id,matrix:'cheese',marker:'documented',report:'quantified',result:'0.025',unit:'mg/kg',basis:'whole',sampleFat:'25',sameSample:'yes'};
test526(fatB,'residue','within-reference');test526({...fatB,result:'0.025001'},'residue','above-reference');test526({...fatB,sameSample:''},'residue','unit-or-basis-unverified');test526({...fatB,sampleFat:'0'},'residue','unit-or-basis-unverified');
test526({beta:'100',colourRoute:'named'},'additive.beta','within-reference');test526({beta:'100.000001',colourRoute:'named'},'additive.beta','above-reference');test526({beta:'600',colourRoute:'generic'},'additive.beta','scope-HOLD');
test526({can:'0.01'},'additive.canthaxanthin','named-plain-route-not-permitted');
test526({naP:'4500',kP:'4500',pBasis:'added-elemental-P',saltScope:'phosphates-only',saltEvidence:'documented'},'additive.phosphate','within-reference');test526({naP:'4500',kP:'4500.000001',pBasis:'added-elemental-P',saltScope:'phosphates-only',saltEvidence:'documented'},'additive.phosphate','above-reference');test526({naP:'100',kP:'100'},'additive.phosphate','basis-or-data-missing');
test526({packArea:'100'},'small','8(1)-enumerated-exemptions-multiunit');test526({packArea:'100.000001'},'small','not-exempt');test526({packArea:'30'},'date','date-required');test526({packArea:'29.999999'},'date','8(1)(a)-multiunit-date-exemption');
for(const [k,c] of [['low-fat',3],['fat-free',.5],['low-sugars',5],['sugar-free',.5],['low-sodium',120],['very-low-sodium',40],['sodium-free',5],['lactose-free',.1]]){test526({claim:k,nutrient:String(c),claimEvidence:'documented'},'claim','within-reference');test526({claim:k,nutrient:(c+.000001).toFixed(6),claimEvidence:'documented'},'claim','above-reference')}
test526({claim:'protein-high',claimEvidence:'documented',nutrient:'10',rda:'50',claimBasis:'100g'},'claim','meets-numeric-reference');
test526({claim:'protein-high',claimEvidence:'documented',nutrient:'9.999999',rda:'50',claimBasis:'100g'},'claim','below-reference');
test526({claim:'protein-source',claimEvidence:'documented',nutrient:'10',rda:'50',serve:'50',claimBasis:'serve'},'claim','meets-numeric-reference');
test526({claim:'protein-source',claimEvidence:'documented',nutrient:'10',rda:'50',energy:'400',claimBasis:'100kcal'},'claim','meets-numeric-reference');
test526({claim:'mineral-high',claimEvidence:'documented',nutrient:'300',rda:'1000',claimBasis:'100g'},'claim','meets-numeric-reference');
test526({claimDaily:'400',rda:'2000',serve:'25'},'perServe',5);
test526({oml:'60',omlUnit:'mg/kg',pmEvidence:'documented'},'packaging','within-reference');test526({oml:'60.000001',omlUnit:'mg/kg',pmEvidence:'documented'},'packaging','above-reference');test526({oml:'10',omlUnit:'mg/dm2',pmEvidence:'documented'},'packaging','within-reference');test526({oml:'10.000001',omlUnit:'mg/dm2',pmEvidence:'documented'},'packaging','above-reference');test526({oml:'0',omlUnit:'mg/kg'},'packaging','missing-evidence');
for(const [k,c] of [['barium',1],['cobalt',.05],['copper',5],['iron',48],['lithium',.6],['manganese',.6],['zinc',25],['antimony',.04],['dehp',1.5]]){test526({smlKind:k,smlUnit:'mg/kg',smlValue:String(c),pmEvidence:'documented'},'sml','within-reference');test526({smlKind:k,smlUnit:'mg/kg',smlValue:(c+.000001).toFixed(6),pmEvidence:'documented'},'sml','above-reference');test526({smlKind:k,smlUnit:'mg/dm2',smlValue:String(c),pmEvidence:'documented'},'sml','missing-evidence-or-unit')}
pick.value=171;pick.onchange();nodes['#qaDanboRegpackArea'].value='30';nodes['#qaDanboRegpackArea'].onchange();assert(nodes['#qaDanboRegResult'].children.map(x=>x.textContent).join(' ').includes('date-required'));pick.value=172;pick.onchange();assert(!nodes['#qaDanboRegpackArea'].value);assert.equal(nodes['#qaDanboRegResult'].children.length,0);
console.log('R526 Danbo regulatory exact boundary, missing-data, matrix, fat basis and UI tests: '+n526+' passed; SKU HOLD retained.');

let n527=0;function check527(v,field,want){let r=reg526.check(v);assert.equal(field.split('.').reduce((x,k)=>x[k],r),want);assert.equal(r.catalogueAudit,'COMPLETE');assert.equal(r.releaseDecision,'HOLD');n527++}
for(const a of reg526.rows.filter(a=>(a.species||a.id.startsWith('milk-pest-'))&&!/^vet-(7|20)-/.test(a.id))){
 let s=a.species==='unspecified'||a.species==='bovine'||a.species==='ruminant'?'cattle':a.species;
 let b={analyte:a.id,matrix:a.matrix,marker:'documented',markerSpecific:a.markerRule,report:'quantified',result:a.cap,unit:a.unit,basis:a.basis,species:s,tcMethod:'six-targets-and-legal-aggregation-documented'};
 check527(b,'residue','within-reference');check527({...b,result:(Number(a.cap)+0.000001).toFixed(6)},'residue','above-reference');
 check527({...b,matrix:'cheese'},'residue','missing-or-invalid');check527({...b,report:'ND-with-LOQ',result:'0'},'residue','reporting-limit-missing');
 if(a.species){check527({...b,species:''},'residue','species-unverified');check527({...b,basis:'fat',sameSample:'yes',sampleFat:'4'},'residue','unit-or-basis-unverified');check527({...b,unit:a.unit==='mg/L'?'mg/kg':'mg/L'},'residue','unit-or-basis-unverified');if(a.species!=='unspecified')check527({...b,species:'other'},'residue','species-unverified');}
}
const fip527=reg526.rows.find(a=>a.name==='Fipronil'&&a.matrix==='cheese');
check527({analyte:fip527.id,matrix:'cheese',marker:'documented',report:'quantified',result:'0.01',unit:'mg/kg',basis:'whole'},'residue','specific-marker-unverified');
check527({analyte:fip527.id,matrix:'cheese',marker:'documented',markerSpecific:'fipronil-plus-sulfone',report:'quantified',result:'0.02',unit:'mg/kg',basis:'whole'},'residue','within-reference');
for(const [i,c] of [['129','100'],['160a(ii)','1000'],['905c(i)','30000'],['235','40']]){
 check527({rindINS:i,rindMatrix:'edible-rind',rindValue:c},'additive.rind','within-rind-reference-scope-HOLD');
 check527({rindINS:i,rindMatrix:'edible-rind',rindValue:(Number(c)+.000001).toFixed(6)},'additive.rind','above-rind-reference-HOLD');
 check527({rindINS:i,rindMatrix:'whole-cheese',rindValue:c},'additive.rind','wrong-matrix-HOLD');
 check527({rindINS:i,rindMatrix:'external-film',rindValue:c},'additive.rind','wrong-matrix-HOLD');
}
check527({rindINS:'1105',rindMatrix:'edible-rind'},'additive.rind','GMP-technical-need-and-scope-HOLD');
pick.value=171;pick.onchange();nodes['#qaDanboRegspecies'].value='cattle';nodes['#qaDanboRegspecies'].onchange();pick.value=172;pick.onchange();assert.equal(nodes['#qaDanboRegspecies'].value,'');
console.log('R527 Product 168: '+n527+' source-specific residue/marker/species/rind checks passed; SKU HOLD retained.');

let n528=0;function check528(v,key,want){let r=reg526.check(v);assert.equal(key.split('.').reduce((x,k)=>x[k],r),want);assert.equal(r.catalogueAudit,'COMPLETE');assert.equal(r.releaseDecision,'HOLD');n528++}
const b528={addMatrix:'whole-cheese',addEvidence:'documented',addBasis:'active'};
for(const [id,c,b,route] of [['160a(ii)','100','active','named'],['234','12','active','named'],['200','3000','sorbic-acid','named'],['202','3000','sorbic-acid','named'],['509','200','active','named'],['101(ii)','300','group-total','named'],['100','100','active','named'],['160b(i)','50','active','named'],['160b(ii)','100','active','named'],['282','3000','propionic-acid','named'],['304','500','group-total','child'],['160a(iii)','100','group-total','child'],['141(ii)','15','group-total','child'],['150d','50000','active','child'],['472e','10000','active','child'],['243','200','active','child']]){
 const x={...b528,addINS:id,addAmount:c,addBasis:b,addBixin:'normal-to-orange-documented'};
 check528(x,'additive.exact',route==='child'?'within-child-reference-product-identity-HOLD':'within-named-reference');
 check528({...x,addAmount:(Number(c)+.000001).toFixed(6)},'additive.exact',id==='160a(ii)'?'above-named-reference-child-conflict-HOLD':'above-reference');
 check528({...x,addBasis:''},'additive.exact','basis-or-data-missing');
 check528({...x,addEvidence:''},'additive.exact','technical-need-identity-evidence-HOLD');
 check528({...x,addMatrix:'external-film'},'additive.exact','whole-cheese-route-only-HOLD');
}
for(const i of ['503(i)','503(ii)','170(i)','504(i)','504(ii)','501(i)','501(ii)','332(i)','332(ii)','331(i)','331(iii)','333(iii)','380','500(i)','500(ii)','500(iii)','510','511','508','322(i)','322(ii)','470(iii)'])check528({...b528,addINS:i},'additive.exact','GMP-listed-technical-screen-only');
for(const i of ['331(ii)','333(i)','333(ii)','339','450(vi)','9999','__proto__'])check528({...b528,addINS:i},'additive.exact','unlisted-identity-HOLD');
check528({...b528,addINS:'239',addAmount:'0.1'},'additive.exact','Provolone-only-NOT-Danbo');
check528({...b528,addINS:'161g',addAmount:'1'},'additive.exact','Note-201-plain-or-unverified-HOLD');
check528({...b528,addINS:'161g',addAmount:'15',addFlavoured:'flavoured-product-identity-confirmed'},'additive.exact','within-named-reference');
check528({...b528,addINS:'1105'},'additive.exact','GMP-listed-technical-screen-only');
check528({...b528,addINS:'160c'},'additive.exact','GMP-listed-technical-screen-only');
check528({...b528,addINS:'340(ii)'},'additive.exact','use-shared-phosphate-panel');
let nat528={...b528,addINS:'235',addAmount:'40',addSurface:'2',addDepth:'5',addApplication:'surface'};
check528(nat528,'additive.exact','within-named-reference');
for(const k of ['addDepth','addSurface','addAmount'])check528({...nat528,[k]:(Number(nat528[k])+.000001).toFixed(6)},'additive.exact','above-named-surface-reference');
check528({...nat528,addApplication:'body'},'additive.exact','surface-and-depth-evidence-HOLD');
const ph528={naP:'4500',kP:'4500',pBasis:'added-elemental-P'};
check528(ph528,'additive.phosphate','phosphate-subtotal-only-mixed-scope-HOLD');
check528({...ph528,saltScope:'phosphates-only',saltEvidence:'documented'},'additive.mixedSalt','within-reference');
const mix528={...ph528,kP:'4497',saltScope:'mixed-additive-ions',saltINS:'503(i),331(i),508',saltCarbonate:'1',saltCitrate:'1',saltChloride:'1',saltEvidence:'documented'};
check528(mix528,'additive.mixedSalt','within-conservative-mixed-screen-scope-HOLD');
check528({...mix528,saltCitrate:'1.000001'},'additive.mixedSalt','above-conservative-mixed-screen-HOLD');
check528({...mix528,saltINS:'331(ii)'},'additive.mixedSalt','salt-identity-or-basis-HOLD');
check528({...mix528,saltCarbonate:''},'additive.mixedSalt','basis-or-data-missing');
check528({...mix528,saltINS:'508'},'additive.mixedSalt','positive-ion-without-matching-salt-HOLD');
check528({...mix528,saltINS:'503(i),331(i),509'},'additive.mixedSalt','calcium-chloride-evidence-or-cap-HOLD');
check528({...mix528,saltINS:'503(i),331(i),509',saltCaCl2:'200.000001'},'additive.mixedSalt','calcium-chloride-evidence-or-cap-HOLD');
check528({...mix528,saltINS:'503(i),331(i),509',saltCaCl2:'200'},'additive.mixedSalt','within-conservative-mixed-screen-scope-HOLD');
const tc528={analyte:'vet-7-cattle',matrix:'milk',species:'cattle',marker:'documented',report:'quantified',result:'0.1',unit:'mg/kg',basis:'whole'};
check528(tc528,'residue','group-method-or-marker-evidence-HOLD');
check528({...tc528,tcMethod:'six-targets-and-legal-aggregation-documented'},'residue','group-method-or-marker-evidence-HOLD');
pick.value=171;pick.onchange();assert(nodes['#qaInfo'].children.some(x=>x.textContent?.includes('Product 168 · Danbo Cheese')));
nodes['#qaDanboRegaddINS'].value='509';nodes['#qaDanboRegaddINS'].onchange();pick.value=172;pick.onchange();assert.equal(nodes['#qaDanboRegaddINS'].value,'');
console.log('R528 Product 168: '+n528+' additive, exact INS, mixed salt, method and evidence boundary checks passed. SKU HOLD retained.');

let n529=0;function check529(v,field,want){let r=reg526.check(v);assert.equal(field.split('.').reduce((x,k)=>x[k],r),want);assert.equal(r.catalogueAudit,'COMPLETE');assert.equal(r.releaseDecision,'HOLD');n529++}
const vet529=reg526.rows.filter(a=>a.species);assert.equal(vet529.length,40);
for(const sp of ['cattle','sheep']){
 let b={...tc528,analyte:'vet-7-'+sp,species:sp,tcMethod:'validated-six-target-report',tcCTC:'0.1',tcOTC:'0',tcTC:'0',tcECTC:'0',tcEOTC:'0',tcETC:'0'};
 check529(b,'residue','within-conservative-group-sum-not-statutory-aggregate-HOLD');
 check529({...b,tcCTC:'0.100001'},'residue','above-named-parent-reference-HOLD');
 check529({...b,tcCTC:'<0.100001'},'residue','insufficient-parent-reporting-limit-HOLD');
 check529({...b,tcCTC:'<0.1'},'residue','within-conservative-group-sum-not-statutory-aggregate-HOLD');
 check529({...b,tcOTC:'0.000001'},'residue','above-conservative-group-sum-interpretation-HOLD');
 check529({...b,tcECTC:'0.000001'},'residue','above-conservative-group-sum-interpretation-HOLD');
 for(const k of ['tcCTC','tcOTC','tcTC','tcECTC','tcEOTC','tcETC'])for(const bad of ['','<0','-0.01','NaN','1e-3'])check529({...b,[k]:bad},'residue','group-individual-results-missing-HOLD');
 check529({...b,matrix:'cheese'},'residue','missing-or-invalid');
 check529({...b,species:'buffalo'},'residue','species-unverified');
 check529({...b,unit:'mg/L'},'residue','unit-or-basis-unverified');
 check529({...b,basis:'fat'},'residue','unit-or-basis-unverified');
 check529({...b,marker:''},'residue','missing-or-invalid');
 check529({...b,tcMethod:''},'residue','group-method-or-marker-evidence-HOLD');
 let f={...b,analyte:'vet-20-'+sp,tcMethod:'validated-three-parent-and-marker-report',fbFebantel:'0.04',fbFenbendazole:'0.05',fbOxfendazole:'<0.01'};
 check529(f,'residue','within-conservative-group-sum-not-statutory-aggregate-HOLD');
 check529({...f,fbOxfendazole:'<0.010001'},'residue','above-conservative-group-sum-interpretation-HOLD');
 check529({...f,fbOxfendazole:'0.100001'},'residue','above-named-parent-reference-HOLD');
 check529({...f,fbOxfendazole:'<0.100001'},'residue','insufficient-parent-reporting-limit-HOLD');
 check529({...f,fbOxfendazole:''},'residue','group-individual-results-missing-HOLD');
 check529({...f,tcMethod:'validated-six-target-report'},'residue','group-method-or-marker-evidence-HOLD');
}
const sheep529={analyte:'vet-5-sheep',matrix:'milk',marker:'documented',report:'quantified',result:'0.004',unit:'mg/kg',basis:'whole',species:'sheep'};
check529(sheep529,'residue','within-reference');check529({...sheep529,result:'0.004001'},'residue','above-reference');check529({...sheep529,species:'cattle'},'residue','species-unverified');
for(const ins of ['341(i)','341(ii)','341(iii)','341','331(ii)'])check529({...b528,addINS:ins},'additive.exact','unlisted-identity-HOLD');
for(const k of ['saltCarbonate','saltCitrate','saltChloride','saltCaCl2'])check529({...ph528,saltScope:'phosphates-only',[k]:'1'},'additive.phosphate','contradictory-phosphate-only-HOLD');
check529({...ph528,saltScope:'phosphates-only',saltINS:'341(i)'},'additive.mixedSalt','contradictory-phosphate-only-HOLD');
check529({...mix528,saltINS:'341(i)'},'additive.mixedSalt','salt-identity-or-basis-HOLD');
const bx={...b528,addINS:'160b(i)',addAmount:'50'};
check529(bx,'additive.exact','bixin-colour-note-evidence-HOLD');
check529({...bx,addBixin:'normal-to-orange-documented'},'additive.exact','within-named-reference');
check529({...bx,addBixin:'normal-to-orange-documented',addAmount:'50.000001'},'additive.exact','above-reference');
pick.value=171;pick.onchange();nodes['#qaDanboRegtcCTC'].value='0.1';nodes['#qaDanboRegtcCTC'].onchange();pick.value=172;pick.onchange();assert.equal(nodes['#qaDanboRegtcCTC'].value,'');
console.log('R529 Product 168: '+n529+' original-Gazette species, individual group results, LOQ, conservative sum, salt contradiction and colour note tests passed. SKU HOLD retained.');

const dn530={...sample,unit:'g',protein:25,carb:2,fat:27.45,sugar:1,added:0,sodium:600,kcal:355.05,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sat:17,trans:0,animal:true,chol:90,serving:25,pack:100,dnBasis:true,dnIdentity:true,dnMoist:39,dnMilkFat:true,dnTrans:true,dnTrade:false};
const dn=x=>calc('Danbo Cheese',{...dn530,...x});
assert.equal(dn({}).catalogueAudit,'COMPLETE');assert.equal(dn({}).releaseDecision,'HOLD');
assert.equal(dn({}).dryMilkFat,45);assert.equal(dn({}).dryMilkFatOK,true);assert.equal(dn({}).moistureOK,true);
assert(Math.abs(dn({}).energy-355.05)<1e-8);assert.equal(dn({}).servings,4);assert.equal(dn({}).rda.sodium,7.5);
assert.equal(dn({fat:27.449999}).dryMilkFatOK,false);assert.equal(dn({fat:27.450001}).dryMilkFatOK,true);
assert.equal(dn({dnMoist:39.000001}).moistureOK,false);assert.equal(dn({dnMoist:38.999999}).moistureOK,true);
for(const v of [undefined,null,-1,100,101,NaN])assert(!('dryMilkFat' in dn({dnMoist:v})));
for(const v of [{dnBasis:false},{unit:'ml'}]){const r=dn(v);assert.equal(r.energy,null);assert.equal(r.servings,null);assert.deepEqual(r.rda,{});assert.deepEqual(r.portions,{});assert(!('dryMilkFat' in r));}
assert(!('dryMilkFat' in dn({dnMilkFat:false})));assert(!('dryMilkFat' in dn({animal:false})));assert(!('dryMilkFat' in dn({fat:70})));
assert(dn({protein:50}).issues.some(x=>x.includes('mass exceeds')));
assert(dn({dnTrans:false}).issues.some(x=>x.includes('naturally occurring')));
assert(dn({added:1}).issues.some(x=>x.includes('added sugars')));
assert(dn({dnIdentity:false}).issues.some(x=>x.includes('named semi-hard')));
assert(dn({dnTrade:true}).issues.some(x=>x.includes('Reg. 10')));
assert(Math.abs(dn({dnN:4}).proteinFromN-25.52)<1e-8);
assert(dn({dnN:4}).issues.some(x=>x.includes('Reconcile declared protein')));
assert(reg526.check({naP:'4500',kP:'4500',pBasis:'added-elemental-P',saltScope:'phosphates-only'}).additive.phosphate==='phosphate-source-evidence-HOLD');
assert.equal(rows[170][5],'Danbo Cheese');
assert.equal(c.PMSV_CATALOGUE.find(x=>x.id===rows[170][13]).reviewStatus,'FULL AUDIT COMPLETED • SKU EVIDENCE HOLD');
assert.equal(c.PMSV_CATALOGUE.find(x=>x.id===rows[170][13]).releaseStatus,'NOT_APPROVED');
assert.equal(open[0][1],"Liqueur or cordial or apertifs");
console.log('R530 Product 168: exact nutrition composition, missing and wrong basis, evidence, phosphate, status and tracker tests passed; SKU HOLD.');


// R531: Products 169–171 full catalogue audit; SKU HOLD retained.
const base531={...sample,unit:'g',protein:5,carb:70,fat:1,fibre:5,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:60,added:0,sodium:5,kcal:310,sat:0,trans:0,animal:false,chol:0,serving:25,pack:100};
const dp=x=>calc('Date Paste',{...base531,dpBasis:true,dpIdentity:true,dpNoAdd:true,dpMoist:20,dpAsh:1.2,dpAIA:.1,dpMicro:'documented-dried',...x});
let z=dp({});assert.equal(z.catalogueAudit,'COMPLETE');assert.equal(z.releaseDecision,'HOLD');assert(z.dpMoistOK&&z.dpAshOK&&z.dpAIAOK);assert(!dp({dpMoist:20.000001}).dpMoistOK);assert(!dp({dpAsh:1.200001}).dpAshOK);assert(!dp({dpAIA:.100001}).dpAIAOK);assert(dp({dpNoAdd:false}).issues.some(x=>x.includes('No additives')));assert(dp({dpMicro:'unresolved'}).issues.some(x=>x.includes('final paste process')));assert.equal(dp({dpBasis:false}).energy,null);
const dt=x=>calc('Dates',{...base531,dtBasis:true,dtHygiene:true,dtNoColour:true,dtMoist:30,dtAIA:.1,dtDamage:5,dtExtraneous:1,dtTreatment:'none',dtAddUsed:false,dtAddEvidence:false,...x});
z=dt({});assert.equal(z.catalogueAudit,'COMPLETE');assert(z.dtMoistOK&&z.dtAIAOK&&z.dtDamageOK&&z.dtExtraneousOK);assert(!dt({dtDamage:5.000001}).dtDamageOK);assert(!dt({dtExtraneous:1.000001}).dtExtraneousOK);assert(dt({dtNoColour:false}).issues.some(x=>x.includes('colouring')));assert(dt({dtAddUsed:true}).issues.some(x=>x.includes('Appendix A 04.1.2.2')));assert(dt({dtTreatment:'flour',dtFlourAllergen:false}).issues.some(x=>x.includes('flour cereal')));assert(dt({dtTreatment:'sugar',added:0}).issues.some(x=>x.includes('added sugars')));
const dm=x=>calc('Degermed maize',{...base531,dmBasis:true,dmIdentity:true,dmDryBasis:true,dmForm:'meal',dmIntermediate:false,dmMoist:14,dmAsh:1,dmProtein:7,dmFat:2.25,dm085:95,dm071Meal:45,dm021:25,dmMicro:'plain-dry',dmAddUsed:false,...x});
z=dm({});assert.equal(z.catalogueAudit,'COMPLETE');for(const k of ['dmMoistOK','dmAshOK','dmProteinOK','dmFatOK','dm085OK','dm071MealOK','dm021OK'])assert(z[k]);assert(!dm({dmProtein:6.999999}).dmProteinOK);assert(!dm({dmFat:2.250001}).dmFatOK);assert(!dm({dm085:94.999999}).dm085OK);assert(!dm({dm021:25.000001}).dm021OK);assert(dm({dmDryBasis:false}).issues.some(x=>x.includes('dry-matter basis')));assert(dm({dmAddUsed:true}).issues.some(x=>x.includes('Appendix A 06.2.1')));assert(dm({dmMicro:''}).issues.some(x=>x.includes('microbiological classification')));assert(dm({dmIntermediate:true,dm085:0,dm071Meal:0,dm021:100}).issues.some(x=>x.includes('intermediate-product')));
assert.equal(rows[171][5],'Date Paste');assert.equal(rows[172][5],'Dates');assert.equal(rows[173][5],'Degermed maize');assert.equal(open[0][0],333);assert.equal(c.PMSV_CATALOGUE_STATS.distinctAudited,329);assert.equal(c.PMSV_CATALOGUE_STATS.completedCheckpoints,332);assert.equal(c.PMSV_CATALOGUE_STATS.openCheckpoints,371);
for(const i of [171,172,173]){const item=c.PMSV_CATALOGUE.find(x=>x.id===rows[i][13]);assert.equal(item.reviewStatus,'FULL AUDIT COMPLETED • SKU EVIDENCE HOLD');assert.equal(item.releaseStatus,'NOT_APPROVED');}
console.log('R531 Products 169–171: composition, defect, treatment, additive, microbiology, dry-basis and sieve boundaries passed; SKU HOLD.');

// R532 Product 172 Dehydrated Fruits.
assert(html.includes('<fieldset data-mode="Date Paste">')&&html.includes("querySelectorAll('fieldset[data-mode]')"));
const df=x=>calc('Dehydrated fruits',{...sample,unit:'g',protein:3,carb:70,fat:1,fibre:8,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:50,added:0,sodium:5,kcal:310,sat:0,trans:0,animal:false,chol:0,serving:25,pack:100,dfBasis:true,dfIdentity:true,dfUniform:true,dfForm:'whole',dfMoist:20,dfAddUsed:false,...x});let q532=df({});assert.equal(q532.catalogueAudit,'COMPLETE');assert(q532.dfMoistOK);assert(!df({dfMoist:20.000001}).dfMoistOK);assert(df({dfAddUsed:true}).issues.some(x=>x.includes('Appendix A 04.1.2.2')));assert(df({dfIdentity:false}).issues.some(x=>x.includes('sound mature')));assert.equal(df({dfBasis:false}).energy,null);assert.equal(rows[174][5],'Dehydrated fruits');assert.equal(open[0][0],333);console.log('R532 Product 172 Dehydrated Fruits boundaries and R531 fieldset visibility regression passed; SKU HOLD.');

// R533 Product 173 Dehydrated Onion.
const onion=x=>calc('Dehydrated onion',{...sample,unit:'g',protein:10,carb:70,fat:1,fibre:10,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:20,added:0,sodium:50,kcal:330,sat:0,trans:0,animal:false,chol:0,serving:10,pack:100,doBasis:true,doIdentity:true,doNoColour:true,doForm:'powder',doMoist:5,doExtraneous:.5,doAsh:5,doAIA:.5,doPeroxidase:'negative',doAddUsed:false,...x});let q533=onion({});for(const k of ['doMoistOK','doExtraneousOK','doAshOK','doAIAOK','doPeroxidaseOK'])assert(q533[k]);assert(!onion({doMoist:5.000001}).doMoistOK);assert(onion({doForm:'other',doMoist:8}).doMoistOK);assert(!onion({doForm:'other',doMoist:8.000001}).doMoistOK);assert(!onion({doPeroxidase:'positive'}).doPeroxidaseOK);assert(onion({doNoColour:false}).issues.some(x=>x.includes('colouring')));assert(onion({doAddUsed:true}).issues.some(x=>x.includes('Appendix A 12.2.1')));assert.equal(rows[175][5],'Dehydrated onion');assert.equal(open[0][0],333);console.log('R533 Product 173 Dehydrated Onion exact form and composition boundaries passed; SKU HOLD.');

// R534 Product 174 Dehydrated Soybean Curd Film.
const film=x=>calc('Dehydrated soybean curd film',{...sample,unit:'g',protein:30,carb:35,fat:20,fibre:5,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:100,kcal:440,sat:3,trans:0,animal:false,chol:0,serving:20,pack:100,sfBasis:true,sfIdentity:true,sfIngredients:true,sfSoyAllergen:true,sfMoist:20,sfProtein:30,sfUrease:.05,sfMicro:'dry-ingredient',sfAddUsed:false,...x});let q534=film({});assert(q534.sfMoistOK&&q534.sfProteinOK&&q534.sfUreaseOK);assert(!film({sfMoist:20.000001}).sfMoistOK);assert(!film({sfProtein:29.999999,protein:29.999999}).sfProteinOK);assert(film({sfUrease:.2}).sfUreaseOK);assert(!film({sfUrease:.200001}).sfUreaseOK);assert(!film({sfUrease:.049999}).sfUreaseOK);assert(film({sfAddUsed:true}).issues.some(x=>x.includes('Appendix A 06.8.2')));assert(film({sfSoyAllergen:false}).issues.some(x=>x.includes('allergen')));assert(film({sfMicro:''}).issues.some(x=>x.includes('microbiological classification')));assert.equal(rows[176][5],'Dehydrated soybean curd film');assert.equal(open[0][0],333);console.log('R534 Product 174 Dehydrated Soybean Curd Film exact composition and evidence boundaries passed; SKU HOLD.');

// R535 Product 175 Dehydrated Tarragon.
const tr=x=>calc('Dehydrated tarragon',{...sample,unit:'g',protein:3,carb:45,fat:7,fibre:8,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:50,kcal:270,sat:1,trans:0,animal:false,chol:0,serving:2,pack:20,trBasis:true,trIdentity:true,trForm:'whole',trNutrition:'exempt',trMoist:10,trAsh:12,trAIA:1.5,trOil:.6,trForeign:'absent',trExtraneous:1,trStems:3,trYellow:15,trProfile:true,trLead:10,trArsenic:5,trMicro:true,trAddUsed:false,...x});let q535=tr({});for(const k of ['trMoistOK','trAshOK','trAIAOK','trOilOK','trForeignOK','trExtraneousOK','trStemsOK','trYellowOK','trLeadOK','trArsenicOK'])assert(q535[k]);assert(!tr({trMoist:10.000001}).trMoistOK);assert(!tr({trOil:.599999}).trOilOK);assert(tr({trForm:'powder',trOil:.5}).trOilOK);assert(!tr({trForm:'powder',trOil:.499999}).trOilOK);assert(tr({trProfile:false}).issues.some(x=>x.includes('cis/trans')));assert(tr({trMicro:false}).issues.some(x=>x.includes('Table 3A')));assert(tr({trAddUsed:true}).issues.some(x=>x.includes('Appendix A 12.2.1')));assert(tr({trNutrition:'exempt',claim:true}).issues.some(x=>x.includes('exemption')));assert.equal(rows[177][5],'Dehydrated tarragon');assert.equal(open[0][0],333);console.log('R535 Product 175 Dehydrated Tarragon exact composition, identity, microbiology, contaminants and nutrition-route boundaries passed; SKU HOLD.');

// R536 Product 176 Dehydrated Vegetables.
const veg=x=>calc('Dehydrated vegetables',{...sample,unit:'g',protein:8,carb:60,fat:2,fibre:10,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:20,added:0,sodium:100,kcal:300,sat:0,trans:0,animal:false,chol:0,serving:20,pack:100,dvBasis:true,dvIdentity:true,dvCondition:true,dvForm:'powder',dvMoist:5,dvAIA:.5,dvPeroxidase:'negative',dvLead:5,dvMicro:true,dvAddUsed:false,...x});let q536=veg({});assert(q536.dvMoistOK&&q536.dvAIAOK&&q536.dvPeroxidaseOK&&q536.dvLeadOK);assert(!veg({dvMoist:5.000001}).dvMoistOK);assert(veg({dvForm:'other',dvMoist:8}).dvMoistOK);assert(!veg({dvForm:'other',dvMoist:8.000001}).dvMoistOK);assert(!veg({dvAIA:.500001}).dvAIAOK);assert(!veg({dvPeroxidase:'positive'}).dvPeroxidaseOK);assert(!veg({dvLead:5.000001}).dvLeadOK);assert(veg({dvMicro:false}).issues.some(x=>x.includes('Table 4A')));assert(veg({dvAddUsed:true}).issues.some(x=>x.includes('Appendix A 04.2.2.2')));assert.equal(rows[178][5],'Dehydrated vegetables');assert.equal(open[0][0],333);console.log('R536 Product 176 Dehydrated Vegetables exact form, composition, peroxidase, lead and microbiology boundaries passed; SKU HOLD.');

// R537 Product 177 Desiccated Coconut.
const dco=x=>calc('Desiccated coconut',{...sample,unit:'g',protein:7,carb:20,fat:60,fibre:10,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:7,added:0,sodium:30,kcal:650,sat:53,trans:0,animal:false,chol:0,serving:20,pack:100,dcBasis:true,dcIdentity:true,dcRoute:'unextracted',dcMoist:3,dcAcidity:.3,dcOil:60,dcAsh:2.5,dcFragments:15,dcForeign:'absent',dcReducedLabel:true,dcMicro:true,dcCtrScope:true,dcAddUsed:false,...x});let q537=dco({});assert(q537.dcMoistOK&&q537.dcAcidityOK&&q537.dcOilOK&&q537.dcAshOK&&q537.dcFragmentsOK&&q537.dcForeignOK);assert(!dco({dcMoist:3.000001}).dcMoistOK);assert(!dco({dcAcidity:.300001}).dcAcidityOK);assert(!dco({dcOil:59.999999}).dcOilOK);assert(dco({dcRoute:'partial',dcOil:35}).dcOilOK);assert(dco({dcRoute:'partial',dcOil:60}).dcOilOK);assert(!dco({dcRoute:'partial',dcOil:60.000001}).dcOilOK);assert(dco({dcOil:60,dcReducedLabel:false}).issues.some(x=>x.includes('Reduced Fat')));assert(!dco({dcFragments:16}).dcFragmentsOK);assert(dco({dcForeign:'present'}).issues.some(x=>x.includes('Foreign matter')));assert(dco({dcCtrScope:false}).issues.some(x=>x.includes('nut aflatoxin')));assert(dco({dcAddUsed:true}).issues.some(x=>x.includes('obsolete vertical SO2')));assert.equal(rows[179][5],'Desiccated coconut');assert.equal(open[0][0],333);console.log('R537 Product 177 Desiccated Coconut exact composition, 60% naming overlap, additive, microbiology and CTR boundaries passed; SKU HOLD.');

// R538 Product 178 Dextrose.
const dex=x=>calc('Dextrose',{...sample,unit:'g',protein:0,carb:99,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:99,added:99,sodium:0,kcal:396,sat:0,trans:0,animal:false,chol:0,serving:5,pack:100,dxBasis:true,dxGrade:'anhydrous',dxIdentity:true,dxReaction:'pass',dxAsh:.03,dxAcidity:.2,dxGlucose:99,dxLead:.5,dxCtrScope:true,dxMicro:true,dxAddUsed:false,...x});let q538=dex({});assert(q538.dxAshOK&&q538.dxAcidityOK&&q538.dxGlucoseOK&&q538.dxLeadOK&&q538.dxReactionOK);assert(!dex({dxAsh:.100001}).dxAshOK);assert(!dex({dxAcidity:.200001}).dxAcidityOK);assert(!dex({dxGlucose:98.999999}).dxGlucoseOK);assert(!dex({dxLead:.500001}).dxLeadOK);assert.equal(dex({dxGrade:'generic',dxAsh:.04,dxLead:5}).dxLeadOK,undefined);assert(dex({dxReaction:'fail'}).issues.some(x=>x.includes('cuprous oxide')));assert(dex({dxCtrScope:false}).issues.some(x=>x.includes('lead row')));assert(dex({dxMicro:false}).issues.some(x=>x.includes('no specific Dextrose row')));assert(dex({dxAddUsed:true}).issues.some(x=>x.includes('Appendix A 11.1.1')));assert.equal(rows[180][5],'Dextrose');assert.equal(open[0][0],333);console.log('R538 Product 178 Dextrose exact identity, composition, conditional lead and evidence boundaries passed; SKU HOLD.');

// R539 Product 179 Double Toned Milk.
const milk=x=>calc('Double Toned Milk',{...sample,unit:'ml',density:1.03,protein:3.2,carb:5,fat:1.3,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:5,added:0,sodium:45,kcal:45,sat:.8,trans:0,animal:true,chol:5,serving:200,pack:500,tmBasis:true,tmIdentity:true,tmProcess:'pasteurized',tmFat:1.3,tmSNF:9,tmSodiumSNF:650,tmUrea:700,tmLead:.02,tmAFM1:.5,tmMelamine:2.5,tmMilkAllergen:true,tmMicro:true,tmAddUsed:false,...x});let q539=milk({});for(const k of ['tmFatOK','tmSNFOK','tmSodiumSNFOK','tmUreaOK','tmLeadOK','tmAFM1OK','tmMelamineOK'])assert(q539[k]);assert(!milk({tmFat:1.299999,fat:1.299999}).tmFatOK);assert(!milk({tmSNF:8.999999}).tmSNFOK);assert(!milk({tmSodiumSNF:650.000001}).tmSodiumSNFOK);assert(!milk({tmUrea:700.000001}).tmUreaOK);assert(!milk({tmLead:.020001}).tmLeadOK);assert(!milk({tmAFM1:.500001}).tmAFM1OK);assert(!milk({tmMelamine:2.500001}).tmMelamineOK);assert(milk({tmProcess:'sterilized',tmMicro:false}).issues.some(x=>x.includes('IS 4238')));assert(milk({tmAddUsed:true}).issues.some(x=>x.includes('shall not contain direct')));assert(milk({tmMilkAllergen:false}).issues.some(x=>x.includes('Milk allergen')));assert.equal(rows[181][5],'Double Toned Milk');assert.equal(open[0][0],333);console.log('R539 Product 179 Double Toned Milk current 1.3% fat, SNF, contaminants, microbiology and labelling boundaries passed; SKU HOLD.');

// R540 Product 180 Draught Beer.
const beer=x=>calc('Draught Beer',{...sample,unit:'ml',density:1,protein:.5,carb:3.5,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:4,sugar:0,added:0,sodium:5,kcal:40,sat:0,trans:0,animal:false,chol:0,serving:330,pack:330,dbIdentity:true,dbGrade:'regular',dbProcess:'unpasteurized',dbABV:5,dbPH:3.3,dbCO2:1.8,dbMethanol:50,dbCopper:2,dbIron:5,dbLead:.2,dbArsenic:.25,dbCadmium:.1,dbTPC:99,dbColiform:'absent',dbWild:'absent',dbLabel:true,dbWarning:true,dbNoClaims:true,dbAddUsed:false,...x});let q540=beer({});for(const k of ['dbABVOK','dbPHOK','dbCO2OK','dbMethanolOK','dbCopperOK','dbIronOK','dbLeadOK','dbArsenicOK','dbCadmiumOK','dbTPCOK','dbColiformOK','dbWildOK'])assert(q540[k]);assert(!beer({dbABV:.5}).dbABVOK);assert(!beer({dbABV:5.000001}).dbABVOK);assert(beer({dbGrade:'strong',dbABV:5.000001}).dbABVOK);assert(beer({dbGrade:'strong',dbABV:8}).dbABVOK);assert(!beer({dbGrade:'strong',dbABV:8.000001}).dbABVOK);assert(!beer({dbPH:4.800001}).dbPHOK);assert(!beer({dbCO2:3.600001}).dbCO2OK);assert(!beer({dbTPC:100}).dbTPCOK);assert(beer({dbWarning:false}).issues.some(x=>x.includes('CONSUMPTION OF ALCOHOL')));assert(beer({dbNoClaims:false}).issues.some(x=>x.includes('No health claim')));assert(beer({dbAddUsed:true}).issues.some(x=>x.includes('ordinary Draught Beer')));assert.equal(rows[182][5],'Draught Beer');assert.equal(open[0][0],333);console.log('R540 Product 180 Draught Beer exact class, chemistry, strict microbiology and labelling boundaries passed; SKU HOLD.');

// R541 Product 181 Dried Apricots.
const apr=x=>calc('Dried Apricots',{...sample,unit:'g',protein:3,carb:63,fat:.5,fibre:7,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:53,added:0,sodium:10,kcal:290,sat:0,trans:0,animal:false,chol:0,serving:30,pack:100,apBasis:true,apIdentity:true,apStyle:'halves',apTreatment:'untreated',apMoist:20,apSlabs:2,apDamaged:2,apBroken:2,apInsectDirty:2,apMouldy:1,apImmature:10,apStyleLabel:true,apMicro:true,apCtrScope:true,apAddUsed:false,apSulfitesUsed:false,...x});let q541=apr({});assert(q541.apMoistOK&&q541.apCombinedOK&&q541.apMouldyOK&&q541.apImmatureOK);assert(!apr({apMoist:20.000001}).apMoistOK);assert(apr({apTreatment:'preserved',apMoist:25,apAddUsed:true,apAddEvidence:true}).apMoistOK);assert(!apr({apTreatment:'preserved',apMoist:25.000001,apAddUsed:true,apAddEvidence:true}).apMoistOK);assert(!apr({apSlabs:4,apDamaged:4,apBroken:4,apInsectDirty:2,apMouldy:1.000001}).apCombinedOK);assert(apr({apImmature:10}).apCombined===9);assert(!apr({apImmature:10.000001}).apImmatureOK);assert.equal(apr({apStyle:'slabs',apSlabs:null,apDamaged:null,apBroken:null,apInsectDirty:null,apMouldy:null,apImmature:null}).apCombinedOK,undefined);assert(apr({apSulfitesUsed:true,apSulfites:1000,apAddEvidence:true}).apSulfitesOK);assert(!apr({apSulfitesUsed:true,apSulfites:1000.000001,apAddEvidence:true}).apSulfitesOK);assert(apr({apTreatment:'preserved',apAddUsed:false}).issues.some(x=>x.includes('identified permitted preservative')));assert.equal(rows[183][5],'Dried Apricots');assert.equal(open[0][0],333);console.log('R541 Product 181 Dried Apricots moisture, defect-combination, style and additive boundaries passed; SKU HOLD.');

// R542 Product 182 Dried fruit/vegetable/nut mouth freshener.
const mouth=x=>calc('Dried fruits/vegetables/nut based mouth fresheners',{...sample,unit:'g',protein:8,carb:65,fat:12,fibre:8,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:35,added:5,sodium:100,kcal:400,sat:2,trans:0,animal:false,chol:0,serving:5,pack:100,mfBasis:true,mfCategory:true,mfMajorClass:'fruit',mfMajor:'Dried date 55%',mfFormula:true,mfHorizontal:true,mfAreca:'no',mfNoTobacco:true,mfAllergens:true,mfMicro:true,mfCtrScope:true,mfClaims:true,mfLabel:true,mfAddUsed:false,mfShelf:true,...x});let q542=mouth({});assert.equal(q542.catalogueAudit,'COMPLETE');assert(mouth({mfCategory:false}).issues.some(x=>x.includes('5.2.4.1')));assert(mouth({mfHorizontal:false}).issues.some(x=>x.includes('largest/major ingredient')));assert(mouth({mfMajor:''}).missing.includes('largest/major ingredient and percentage'));assert(mouth({mfAreca:'yes',mfArecaEvidence:false}).issues.some(x=>x.includes('ordinary tree nut')));assert(mouth({mfNoTobacco:false}).issues.some(x=>x.includes('tobacco')));assert(mouth({mfAddUsed:true,mfAddEvidence:false}).issues.some(x=>x.includes('main category 5.2')));assert(mouth({mfMicro:false}).issues.some(x=>x.includes('no-pathogen')));assert.equal(rows[184][5],'Dried fruits/vegetables/nut based mouth fresheners');assert.equal(open[0][0],333);console.log('R542 Product 182 official 5.2.4.1 major-ingredient, proprietary, additive and safety routes passed; SKU HOLD.');

// R543 Product 183 Dried fungi.
const fungi=x=>calc('Dried fungi',{...sample,unit:'g',protein:25,carb:50,fat:3,fibre:20,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:5,added:0,sodium:25,kcal:300,sat:.5,trans:0,animal:false,chol:0,serving:10,pack:100,fuBasis:true,fuIdentity:true,fuRoute:'freeze',fuWater:6,fuMineral:2,fuOrganic:.02,fuMaggot:1,fuSerious:.5,fuCrushed:6,fuCarbonized:2,fuDamaged:20,fuStalkRoute:'limited',fuStalks:10,fuCaps:10,fuLabel:true,fuMushroom:true,fuAgaric:100,fuCtrScope:true,fuMicro:true,fuAddUsed:false,...x});let q543=fungi({});for(const k of ['fuWaterOK','fuMineralOK','fuOrganicOK','fuMaggotOK','fuSeriousOK','fuCrushedOK','fuCarbonizedOK','fuDamagedOK','fuStalkOK','fuAgaricOK'])assert(q543[k]);assert(!fungi({fuWater:6.000001}).fuWaterOK);assert(fungi({fuRoute:'other',fuWater:12}).fuWaterOK);assert(!fungi({fuRoute:'other',fuWater:12.000001}).fuWaterOK);assert(fungi({fuRoute:'shiitake',fuWater:13,fuOrganic:1}).fuWaterOK&&fungi({fuRoute:'shiitake',fuWater:13,fuOrganic:1}).fuOrganicOK);assert(!fungi({fuOrganic:.020001}).fuOrganicOK);assert(!fungi({fuSerious:.500001}).fuSeriousOK);assert(fungi({fuMaggot:.7,fuSerious:.8}).issues.some(x=>x.includes('cannot exceed total maggot')));assert(!fungi({fuStalks:11,fuCaps:10}).fuStalkOK);assert(!fungi({fuAgaric:100.000001}).fuAgaricOK);assert.equal(fungi({fuMushroom:false,fuAgaric:500}).fuAgaricOK,undefined);assert(fungi({fuAddUsed:true}).issues.some(x=>x.includes('04.2.2.2')));assert.equal(rows[185][5],'Dried fungi');assert.equal(open[0][0],333);console.log('R543 Product 183 Dried fungi route, impurity, defect, label and toxicant boundaries passed; SKU HOLD.');

// R544 Product 184 Dried Fungi Concentrate.
const dfc=x=>calc('Dried Fungi Concentrate',{...sample,unit:'g',protein:20,carb:50,fat:2,fibre:10,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:5,added:0,sodium:1900,kcal:300,sat:.3,trans:0,animal:false,chol:0,serving:10,pack:100,dfcBasis:true,dfcIdentity:true,dfcPrecursor:'extract',dfcSaltless:7,dfcWater:9,dfcSalt:5,dfcMineralAbsent:true,dfcOrganicAbsent:true,dfcSpecies:true,dfcLabel:true,dfcMicro:true,dfcMushroom:true,dfcAgaric:100,dfcCtrScope:true,dfcAddUsed:false,dfcSodiumReconcile:true,...x});let q544=dfc({});for(const k of ['dfcSaltlessOK','dfcWaterOK','dfcSaltOK','dfcAgaricOK'])assert(q544[k]);assert(!dfc({dfcSaltless:6.999999}).dfcSaltlessOK);assert(dfc({dfcPrecursor:'concentrate',dfcSaltless:24}).dfcSaltlessOK);assert(!dfc({dfcPrecursor:'concentrate',dfcSaltless:23.999999}).dfcSaltlessOK);assert(!dfc({dfcWater:9.000001}).dfcWaterOK);assert(!dfc({dfcSalt:5.000001}).dfcSaltOK);assert(dfc({dfcMineralAbsent:false}).issues.some(x=>x.includes('mineral impurities')));assert(dfc({dfcOrganicAbsent:false}).issues.some(x=>x.includes('organic impurities')));assert(!dfc({dfcAgaric:100.000001}).dfcAgaricOK);assert.equal(dfc({dfcMushroom:false,dfcAgaric:500}).dfcAgaricOK,undefined);assert(dfc({dfcAddUsed:true}).issues.some(x=>x.includes('04.2.2.2')));assert.equal(rows[186][5],'Dried Fungi Concentrate');assert.equal(open[0][0],333);console.log('R544 Product 184 Dried Fungi Concentrate precursor, composition, impurity and scope boundaries passed; SKU HOLD.');

// R545 Product 185 Dried Ginger.
const ginger=x=>calc('Dried Ginger (Sonth, Dried Adrak)',{...sample,unit:'g',protein:9,carb:72,fat:4,fibre:14,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:3,added:0,sodium:20,kcal:335,sat:2,trans:0,animal:false,chol:0,serving:5,pack:100,dgBasis:true,dgIdentity:true,dgForm:'whole',dgBleach:'unbleached',dgMoist:12,dgExtraneous:1,dgAsh:8,dgCaO:1.1,dgVolatile:1.5,dgInsect:1,dgNoColour:true,dgMicro:true,dgLead:10,dgArsenic:5,dgAflatoxinTotal:30,dgAflatoxinB1:15,dgCtrScope:true,dgAddUsed:false,dgSulfiteUsed:false,dgLabel:true,...x});let q545=ginger({});for(const k of ['dgMoistOK','dgExtraneousOK','dgAshOK','dgCaOOK','dgVolatileOK','dgInsectOK','dgLeadOK','dgArsenicOK','dgAflatoxinTotalOK','dgAflatoxinB1OK'])assert(q545[k]);assert(!ginger({dgMoist:12.000001}).dgMoistOK);assert(ginger({dgBleach:'bleached',dgAsh:12,dgCaO:2.5}).dgAshOK&&ginger({dgBleach:'bleached',dgAsh:12,dgCaO:2.5}).dgCaOOK);assert(!ginger({dgBleach:'bleached',dgAsh:12.000001,dgCaO:2.5}).dgAshOK);assert(!ginger({dgVolatile:1.499999}).dgVolatileOK);let gp=ginger({dgForm:'powder',dgVolatile:1,dgWaterAsh:1.7,dgAIA:1,dgAlcohol:5.1,dgCold:10.9});for(const k of ['dgVolatileOK','dgWaterAshOK','dgAIAOK','dgAlcoholOK','dgColdOK'])assert(gp[k]);assert(!ginger({dgForm:'powder',dgVolatile:.999999,dgWaterAsh:1.7,dgAIA:1,dgAlcohol:5.1,dgCold:10.9}).dgVolatileOK);assert(ginger({dgAflatoxinTotal:10,dgAflatoxinB1:11}).issues.some(x=>x.includes('cannot exceed')));assert(ginger({dgSulfiteUsed:true,dgSulfite:150,dgAddEvidence:true}).dgSulfiteOK);assert(!ginger({dgSulfiteUsed:true,dgSulfite:150.000001,dgAddEvidence:true}).dgSulfiteOK);assert.equal(rows[187][5],'Dried Ginger (Sonth, Dried Adrak)');assert.equal(open[0][0],333);console.log('R545 Product 185 Dried Ginger form, treatment, composition, microbiology and contaminant boundaries passed; SKU HOLD.');

// R546 Product 186 Dried Laurel or Dried Bay Leaf.
const bay=x=>calc('Dried Laurel or Dried Bay Leaf',{...sample,unit:'g',protein:8,carb:75,fat:8,fibre:26,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:20,kcal:310,sat:2,trans:0,animal:false,chol:0,serving:2,pack:50,blBasis:true,blSpecies:true,blIdentity:true,blForm:'whole',blMoist:8,blExtraneous:2,blForeign:.2,blAIA:2,blVolatile:1,blMicro:true,blLead:10,blArsenic:5,blAflatoxinTotal:30,blAflatoxinB1:15,blCtrScope:true,blAddUsed:false,blSulfiteUsed:false,blLabel:true,...x});let q546=bay({});for(const k of ['blMoistOK','blExtraneousOK','blForeignOK','blAIAOK','blVolatileOK','blLeadOK','blArsenicOK','blAflatoxinTotalOK','blAflatoxinB1OK'])assert(q546[k]);assert(!bay({blMoist:8.000001}).blMoistOK);assert(!bay({blForeign:.200001}).blForeignOK);assert(!bay({blVolatile:.999999}).blVolatileOK);let bp=bay({blForm:'powder',blVolatile:.8,blFibre:30});assert(bp.blVolatileOK&&bp.blFibreOK);assert(!bay({blForm:'powder',blVolatile:.799999,blFibre:30}).blVolatileOK);assert(!bay({blForm:'powder',blVolatile:.8,blFibre:30.000001}).blFibreOK);assert(bay({blSpecies:false}).issues.some(x=>x.includes('Laurus nobilis')));assert(bay({blAflatoxinTotal:10,blAflatoxinB1:11}).issues.some(x=>x.includes('cannot exceed')));assert(bay({blSulfiteUsed:true,blSulfite:150,blAddEvidence:true}).blSulfiteOK);assert(!bay({blSulfiteUsed:true,blSulfite:150.000001,blAddEvidence:true}).blSulfiteOK);assert.equal(rows[188][5],'Dried Laurel or Dried Bay Leaf');assert.equal(open[0][0],333);console.log('R546 Product 186 Dried Laurel/Bay Leaf species, form, composition and contaminant boundaries passed; SKU HOLD.');

// R547 Product 187 Dried Mango Powder (Amchur).
const amchur=x=>calc('Dried Mango Powder (Amchur)',{...sample,unit:'g',protein:4,carb:75,fat:3,fibre:6,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:30,added:0,sodium:1900,kcal:320,sat:.5,trans:0,animal:false,chol:0,serving:5,pack:100,ampBasis:true,ampIdentity:true,ampMoist:12,ampAsh:6,ampAIA:1.5,ampFibre:6,ampAcidity:12,ampSaltUsed:true,ampSalt:5,ampNoPreservative:true,ampNoColourFlavour:true,ampMicro:true,ampLead:10,ampArsenic:5,ampAflatoxinTotal:30,ampAflatoxinB1:15,ampCtrScope:true,ampAddUsed:false,ampSodiumReconcile:true,ampLabel:true,...x});let q547=amchur({});for(const k of ['ampMoistOK','ampAshOK','ampAIAOK','ampFibreOK','ampAcidityOK','ampSaltOK','ampLeadOK','ampArsenicOK','ampAflatoxinTotalOK','ampAflatoxinB1OK'])assert(q547[k]);assert(!amchur({ampMoist:12.000001}).ampMoistOK);assert(!amchur({ampAsh:6.000001}).ampAshOK);assert(!amchur({ampAcidity:11.999999}).ampAcidityOK);assert(amchur({ampAcidity:26}).ampAcidityOK);assert(!amchur({ampAcidity:26.000001}).ampAcidityOK);assert(!amchur({ampSalt:5.000001}).ampSaltOK);assert(amchur({ampSaltUsed:false,ampSalt:1}).issues.some(x=>x.includes('positive salt')));assert(amchur({ampNoPreservative:false}).issues.some(x=>x.includes('prohibits preservatives')));assert(amchur({ampNoColourFlavour:false}).issues.some(x=>x.includes('colouring')));assert(amchur({ampAflatoxinTotal:10,ampAflatoxinB1:11}).issues.some(x=>x.includes('cannot exceed')));assert(amchur({ampAddUsed:true}).issues.some(x=>x.includes('Appendix A')));assert.equal(rows[189][5],'Dried Mango Powder (Amchur)');assert.equal(open[0][0],333);console.log('R547 Product 187 Amchur composition, acidity, additive and contaminant boundaries passed; SKU HOLD.');

// R548 Product 188 Dried Mango Slices.
const mangoSlices=x=>calc('Dried Mango Slices',{...sample,unit:'g',protein:3,carb:80,fat:1,fibre:7,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:65,added:0,sodium:1900,kcal:340,sat:.2,trans:0,animal:false,chol:0,serving:20,pack:100,dmsBasis:true,dmsIdentity:true,dmsSkinDeclared:true,dmsExtraneous:4,dmsInorganic:2,dmsMoist:12,dmsDamaged:5,dmsSeed:6,dmsSaltUsed:true,dmsSalt:5,dmsNoPreservative:true,dmsNoColourFlavour:true,dmsMicro:true,dmsLead:10,dmsArsenic:5,dmsAflatoxinTotal:30,dmsAflatoxinB1:15,dmsCtrScope:true,dmsAddUsed:false,dmsSodiumReconcile:true,dmsLabel:true,...x});let q548=mangoSlices({});for(const k of ['dmsExtraneousOK','dmsInorganicOK','dmsMoistOK','dmsDamagedOK','dmsSeedOK','dmsSaltOK','dmsLeadOK','dmsArsenicOK','dmsAflatoxinTotalOK','dmsAflatoxinB1OK'])assert(q548[k]);assert(!mangoSlices({dmsExtraneous:4.000001}).dmsExtraneousOK);assert(!mangoSlices({dmsInorganic:2.000001}).dmsInorganicOK);assert(mangoSlices({dmsExtraneous:1,dmsInorganic:1.5}).issues.some(x=>x.includes('cannot exceed')));assert(!mangoSlices({dmsMoist:12.000001}).dmsMoistOK);assert(!mangoSlices({dmsDamaged:5.000001}).dmsDamagedOK);assert(!mangoSlices({dmsSeed:6.000001}).dmsSeedOK);assert(!mangoSlices({dmsSalt:5.000001}).dmsSaltOK);assert(mangoSlices({dmsSkinDeclared:false}).issues.some(x=>x.includes('with-skin')));assert(mangoSlices({dmsNoPreservative:false}).issues.some(x=>x.includes('prohibits preservatives')));assert(mangoSlices({dmsAflatoxinTotal:10,dmsAflatoxinB1:11}).issues.some(x=>x.includes('cannot exceed')));assert.equal(rows[190][5],'Dried Mango Slices');assert.equal(open[0][0],333);console.log('R548 Product 188 Dried Mango Slices defect, additive, microbiology and contaminant boundaries passed; SKU HOLD.');

// R549 Product 189 Dried Mint.
const mint=x=>calc('Dried Mint',{...sample,unit:'g',protein:20,carb:52,fat:6,fibre:29,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:100,kcal:285,sat:1.5,trans:0,animal:false,chol:0,serving:2,pack:50,dmnBasis:true,dmnSpecies:true,dmnIdentity:true,dmnMoist:13,dmnForeign:1,dmnExtraneous:3,dmnAsh:12,dmnAIA:2.5,dmnVolatile:.5,dmnMicro:true,dmnLead:10,dmnArsenic:5,dmnAflatoxinTotal:30,dmnAflatoxinB1:15,dmnCtrScope:true,dmnAddUsed:false,dmnSulfiteUsed:false,dmnLabel:true,...x});let q549=mint({});for(const k of ['dmnMoistOK','dmnForeignOK','dmnExtraneousOK','dmnAshOK','dmnAIAOK','dmnVolatileOK','dmnLeadOK','dmnArsenicOK','dmnAflatoxinTotalOK','dmnAflatoxinB1OK'])assert(q549[k]);assert(!mint({dmnMoist:13.000001}).dmnMoistOK);assert(!mint({dmnForeign:1.000001}).dmnForeignOK);assert(!mint({dmnExtraneous:3.000001}).dmnExtraneousOK);assert(!mint({dmnAsh:12.000001}).dmnAshOK);assert(!mint({dmnAIA:2.500001}).dmnAIAOK);assert(!mint({dmnVolatile:.499999}).dmnVolatileOK);assert(mint({dmnSpecies:false}).issues.some(x=>x.includes('Mentha spicata')));assert(mint({dmnAflatoxinTotal:10,dmnAflatoxinB1:11}).issues.some(x=>x.includes('cannot exceed')));assert(mint({dmnSulfiteUsed:true,dmnSulfite:150,dmnAddEvidence:true}).dmnSulfiteOK);assert(!mint({dmnSulfiteUsed:true,dmnSulfite:150.000001,dmnAddEvidence:true}).dmnSulfiteOK);assert.equal(rows[191][5],'Dried Mint');assert.equal(open[0][0],333);console.log('R549 Product 189 Dried Mint species, composition, microbiology and contaminant boundaries passed; SKU HOLD.');

// R552 Product 192 Dried Oregano.
const oregano=x=>calc('Dried Oregano',{...sample,unit:'g',protein:9,carb:69,fat:4,fibre:43,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:4,added:0,sodium:25,kcal:265,sat:2,trans:0,animal:false,chol:0,serving:2,pack:50,orgBasis:true,orgSpecies:true,orgIdentity:true,orgForm:'whole',orgMoist:12,orgExtraneous:3,orgForeign:.2,orgAIA:2,orgVolatile:1.8,orgMicro:true,orgLead:10,orgArsenic:5,orgAflatoxinTotal:30,orgAflatoxinB1:15,orgCtr:true,orgAddUsed:false,orgLabel:true,...x});let q552=oregano({});for(const k of ['orgMoistOK','orgExtraneousOK','orgForeignOK','orgAIAOK','orgVolatileOK','orgLeadOK','orgArsenicOK','orgAflatoxinTotalOK','orgAflatoxinB1OK'])assert(q552[k]);assert(!oregano({orgMoist:12.000001}).orgMoistOK);assert(!oregano({orgVolatile:1.799999}).orgVolatileOK);let op=oregano({orgForm:'powder',orgVolatile:1.5});assert(op.orgVolatileOK);assert(!oregano({orgForm:'powder',orgVolatile:1.499999}).orgVolatileOK);assert(oregano({orgSpecies:false}).issues.some(x=>x.includes('majorana')));assert(oregano({orgAflatoxinTotal:10,orgAflatoxinB1:11}).issues.some(x=>x.includes('cannot exceed')));assert(oregano({orgAddUsed:true,orgAdd:false}).issues.some(x=>x.includes('12.2.1')));assert.equal(rows[194][5],'Dried Oregano');assert.equal(open[0][0],333);console.log('R552 Product 192 Dried Oregano species, form, composition and contaminant boundaries passed; SKU HOLD.');

// R555 Product 195 Dried Sage.
const sage=x=>calc('DRIED SAGE',{...sample,unit:'g',protein:11,carb:61,fat:13,fibre:40,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:11,kcal:315,sat:7,trans:0,animal:false,chol:0,serving:2,pack:50,sageBasis:true,sageSpecies:true,sageIdentity:true,sageStyle:true,sageMoist:12,sageAsh:12,sageAIA:2,sageVolatile:1.5,sageExtraneous:1,sageStalk:3,sageBrown:5,sageACC:'1000000,1000000,10000000,1000000,1000000',sageYM:'10000,10000,100000,10000,10000',sageENT:'100,100,1000,100,100',sageSA:'100,100,1000,100,100',sageSal:true,sageSRC:'100,100,1000,100,100',sageBC:'1000,1000,10000,1000,1000',sageLead:10,sageArsenic:5,sageAflatoxinTotal:30,sageAflatoxinB1:15,sageCtr:true,sageAddUsed:false,sageNutrition:true,sagePack:true,sageLabel:true,sageClaims:true,...x});let q555=sage({});for(const k of ['sageMoistOK','sageAshOK','sageAIAOK','sageVolatileOK','sageExtraneousOK','sageStalkOK','sageBrownOK','sageACCOK','sageBCOK'])assert(q555[k]);assert(!sage({sageBrown:5.000001}).sageBrownOK);assert(!sage({sageVolatile:1.499999}).sageVolatileOK);assert(sage({sageStyle:false}).issues.some(x=>x.includes('style')));assert(sage({sageSpecies:false}).issues.some(x=>x.includes('before flowering')));assert(!sage({sageBC:'10001,1000,1000,1000,1000'}).sageBCOK);assert.equal(rows[197][5],'DRIED SAGE');assert.equal(open[0][0],333);console.log('R555 Product 195 Dried Sage identity, style, composition and microbiology boundaries passed; SKU HOLD.');

// R558 Product 198 Dried Thyme.
const thyme=x=>calc('DRIED THYME',{...sample,unit:'g',protein:9,carb:64,fat:7,fibre:37,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:55,kcal:276,sat:3,trans:0,animal:false,chol:0,serving:2,pack:50,thymeBasis:true,thymeSpecies:true,thymeIdentity:true,thymeStyle:'whole',thymeStyleLabel:true,thymeMoist:12,thymeExtraneous:.5,thymeForeign:.5,thymeInsectDamage:1,thymePestFragments:1,thymeExcreta:1,thymeStalk:5,thymeAsh:12,thymeAIA:3.5,thymeVolatile:1,thymeUric:100,thymeACC:'1000000,1000000,10000000,1000000,1000000',thymeYM:'10000,10000,100000,10000,10000',thymeENT:'100,100,1000,100,100',thymeSA:'100,100,1000,100,100',thymeSal:true,thymeSRC:'100,100,1000,100,100',thymeBC:'1000,1000,10000,1000,1000',thymeLead:10,thymeArsenic:5,thymeAflatoxinTotal:30,thymeAflatoxinB1:15,thymeCtr:true,thymeAddUsed:false,thymeNutrition:true,thymePack:true,thymeLabel:true,thymeClaims:true,...x});let q558=thyme({});for(const k of ['thymeMoistOK','thymeExtraneousOK','thymeForeignOK','thymeInsectDamageOK','thymePestFragmentsOK','thymeExcretaOK','thymeStalkOK','thymeAshOK','thymeAIAOK','thymeVolatileOK','thymeUricOK','thymeACCOK','thymeBCOK'])assert(q558[k]);for(const [k,v] of [['thymeMoist',12.000001],['thymeExtraneous',.500001],['thymeForeign',.500001],['thymeInsectDamage',1.000001],['thymePestFragments',1.000001],['thymeExcreta',1.000001],['thymeStalk',5.000001],['thymeAsh',12.000001],['thymeAIA',3.500001],['thymeUric',100.000001]])assert(!thyme({[k]:v})[k+'OK']);assert(!thyme({thymeVolatile:.999999}).thymeVolatileOK);assert(thyme({thymeStyle:'ground',thymeStyleLabel:false}).issues.some(x=>x.includes('Declare')));assert(thyme({thymeIdentity:false}).issues.some(x=>x.includes('mustiness')));assert.equal(rows[200][5],'DRIED THYME');assert.equal(open[0][0],333);console.log('R558 Product 198 Dried Thyme identity, style, eleven limits and microbiology boundaries passed; SKU HOLD.');

// R561 Product 201 Dry fruits and Nuts.
const dfn=x=>calc('Dry fruits and Nuts',{...sample,unit:'g',protein:15,carb:45,fat:30,fibre:9,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:25,added:0,sodium:10,kcal:500,sat:4,trans:0,animal:false,chol:0,serving:30,pack:250,dfnBasis:true,dfnIdentity:true,dfnCondition:true,dfnNoColour:true,dfnExtraneous:1,dfnDamaged:2,dfnAcidity:1.25,dfnAPC:'40000,40000,100000,40000,40000',dfnYM:'100,100,10000,100,100',dfnEntero:'100,100,1000,100,100',dfnStaph:'10,10,100,10,10',dfnSal:true,dfnListeria:true,dfnEcoli:true,dfnVibrio:true,dfnAflatoxinClass:'nuts',dfnAflatoxinTotal:15,dfnAflatoxinB1:10,dfnOtherAflatoxin:false,dfnCtr:true,dfnAddUsed:false,dfnNutrition:true,dfnPack:true,dfnLabel:true,dfnClaims:true,...x});let q561=dfn({});for(const k of ['dfnExtraneousOK','dfnDamagedOK','dfnAcidityOK','dfnAPCOK','dfnYMOK','dfnEnteroOK','dfnStaphOK','dfnAflatoxinTotalOK','dfnAflatoxinB1OK'])assert(q561[k]);assert(!dfn({dfnExtraneous:1.000001}).dfnExtraneousOK);assert(!dfn({dfnDamaged:2.000001}).dfnDamagedOK);assert(!dfn({dfnAcidity:1.250001}).dfnAcidityOK);assert(!dfn({dfnAPC:'100001,40000,40000,40000,40000'}).dfnAPCOK);assert(!dfn({dfnYM:'10001,100,100,100,100'}).dfnYMOK);assert(!dfn({dfnAflatoxinTotal:15.000001}).dfnAflatoxinTotalOK);let fig=dfn({dfnAflatoxinClass:'figs',dfnAflatoxinTotal:10,dfnAflatoxinB1:10});assert(fig.dfnAflatoxinTotalOK&&fig.dfnAflatoxinB1OK);assert(!dfn({dfnAflatoxinClass:'figs',dfnAflatoxinTotal:10.000001,dfnAflatoxinB1:10}).dfnAflatoxinTotalOK);assert(dfn({dfnAflatoxinClass:'other',dfnAflatoxinTotal:'',dfnAflatoxinB1:'',dfnOtherAflatoxin:false}).issues.some(x=>x.includes('do not transfer')));assert(dfn({dfnNoColour:false}).issues.some(x=>x.includes('prohibited')));assert.equal(rows[203][5],'Dry fruits and Nuts');assert.equal(open[0][0],333);console.log('R561 Product 201 identity, composition, microbiology and article-specific aflatoxin boundaries passed; SKU HOLD.');

// R564 Product 204 Durum Wheat Semolina and Whole durum wheat semolina.
const dws=x=>calc('Durum Wheat Semolina and Whole durum wheat semolina',{...sample,unit:'g',protein:12,carb:72,fat:2,fibre:4,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:5,kcal:345,sat:.3,trans:0,animal:false,chol:0,serving:50,pack:1000,dwsBasis:true,dwsClass:'semolina',dwsIdentity:true,dwsMoisture:12,dwsAsh:1.3,dwsAIA:.1,dwsProtein:10.5,dwsAcidity:.18,dwsPass500:80,dwsUric:100,dwsAflatoxinTotal:15,dwsAflatoxinB1:10,dwsMycotoxinScope:true,dwsCtr:true,dwsAddUsed:false,dwsMicroClass:true,dwsNutrition:true,dwsPack:true,dwsLabel:true,dwsClaims:true,...x});let q564=dws({});for(const k of ['dwsMoistureOK','dwsAshOK','dwsAIAOK','dwsProteinOK','dwsAcidityOK','dwsPass500OK','dwsUricOK','dwsAflatoxinTotalOK','dwsAflatoxinB1OK'])assert(q564[k]);assert(!dws({dwsAsh:1.300001}).dwsAshOK);assert(!dws({dwsProtein:10.499999}).dwsProteinOK);assert(!dws({dwsPass500:80.000001}).dwsPass500OK);let whole=dws({dwsClass:'whole',dwsAsh:2.1,dwsProtein:11.5});assert(whole.dwsAshOK&&whole.dwsProteinOK);assert(!dws({dwsClass:'whole',dwsAsh:2.100001,dwsProtein:11.5}).dwsAshOK);assert(!dws({dwsClass:'whole',dwsAsh:2.1,dwsProtein:11.499999}).dwsProteinOK);assert(dws({dwsClass:'',dwsAsh:1,dwsProtein:12}).missing.includes('durum semolina class'));assert.equal(rows[206][5],'Durum Wheat Semolina and Whole durum wheat semolina');assert.equal(open[0][0],333);console.log('R564 Product 204 semolina class routing and exact boundaries passed; SKU HOLD.');

// R567 Product 207 Edible Cassava or Tapioca Flour.
const ct=x=>calc('Edible Cassava or Tapioca Flour',{...sample,unit:'g',protein:2,carb:82,fat:.5,fibre:2,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:5,kcal:345,sat:.1,trans:0,animal:false,chol:0,serving:50,pack:500,ctBasis:true,ctIdentity:true,ctClass:'fine',ctBitter:false,ctMoisture:13,ctFibre:2,ctAsh:3,ctAIA:.5,ctPass:90,ctHCN:10,ctMicroClass:true,ctGlutenClaim:false,ctCtr:true,ctAddUsed:false,ctNutrition:true,ctPack:true,ctLabel:true,ctClaims:true,...x});let q567=ct({});for(const k of ['ctMoistureOK','ctFibreOK','ctAshOK','ctAIAOK','ctPassOK','ctHCNOK'])assert(q567[k]);assert(!ct({ctMoisture:13.000001}).ctMoistureOK);assert(!ct({ctFibre:2.000001}).ctFibreOK);assert(!ct({ctAIA:.500001}).ctAIAOK);assert(!ct({ctPass:89.999999}).ctPassOK);assert(!ct({ctHCN:10.000001}).ctHCNOK);assert(ct({ctBitter:true,ctDetox:false}).issues.some(x=>x.includes('soaking')));assert(ct({ctGlutenClaim:true,ctGlutenEvidence:false}).issues.some(x=>x.includes('gluten-free')));let coarse=ct({ctClass:'coarse',ctPass:90});assert(coarse.ctPassOK);assert.equal(rows[209][5],'Edible Cassava or Tapioca Flour');assert.equal(open[0][0],333);console.log('R567 Product 207 Edible Cassava or Tapioca Flour identity, detoxification, composition and HCN boundaries passed; SKU HOLD.');

// R570 Product 210 Edible Dried Seeds obtained from Vegetables.
const vsd=x=>calc('Edible Dried Seeds obtained from Vegetables',{...sample,unit:'g',protein:25,carb:25,fat:35,fibre:10,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:3,added:0,sodium:10,kcal:515,sat:5,trans:0,animal:false,chol:0,serving:20,pack:100,vsdBasis:true,vsdOrder:true,vsdSpecies:true,vsdProcess:true,vsdNoVertical:true,vsdAPC:'40000,40000,40000,40000,100000',vsdYM:'100,100,100,100,10000',vsdENT:'100,100,100,100,1000',vsdSA:'10,10,10,10,100',vsdSalmonella:true,vsdListeria:true,vsdSTEC:true,vsdVibrio:true,vsdCtr:true,vsdAddUsed:false,vsdNutrition:true,vsdPack:true,vsdLabel:true,vsdClaims:true,...x});let q570=vsd({});for(const k of ['vsdAPCOK','vsdYMOK','vsdENTOK','vsdSAOK'])assert(q570[k]);assert(!vsd({vsdYM:'100,10000,10000,100,100'}).vsdYMOK);assert(vsd({vsdOrder:false}).issues.some(x=>x.includes('15 March 2024')));assert(vsd({vsdAddUsed:true,vsdAdd:false}).issues.some(x=>x.includes('04.2.2.2')));assert.equal(rows[212][5],'Edible Dried Seeds obtained from Vegetables');assert.equal(open[0][0],333);console.log('R570 Product 210 vegetable-seed order, microbiology and non-invention controls passed; SKU HOLD.');

// R573 Product 213 Evaporated or Concentrated Milk.
const ev=x=>calc('Evaporated or Concentrated Milk',{...sample,unit:'g',protein:7,carb:10,fat:7.5,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:10,added:0,sodium:120,kcal:140,sat:5,trans:0,animal:true,chol:30,serving:100,pack:400,evBasis:true,evClass:'milk',evIdentity:true,evRaw:true,evIngredients:true,evFat:7.5,evSolids:25,evProteinSNF:34,evSemi:false,evSterility:true,evCtr:true,evAddUsed:false,evNutrition:true,evPack:true,evLabel:true,evClaims:true,...x});let q573=ev({});for(const k of ['evFatOK','evSolidsOK','evProteinSNFOK'])assert(q573[k]);assert(!ev({evFat:7.499999}).evFatOK);let ps=ev({evClass:'partly',evFat:1.000001,evSolids:20});assert(ps.evFatOK&&ps.evSolidsOK);assert(!ev({evClass:'partly',evFat:1,evSolids:20}).evFatOK);assert(!ev({evClass:'partly',evFat:7.5,evSolids:20}).evFatOK);assert(ev({evClass:'skimmed',evFat:1,evSolids:20}).evFatOK);assert(ev({evClass:'highfat',evFat:15,evSolids:26.5}).evFatOK);assert(!ev({evClass:'partly',evFat:4.5,evSolids:23.999999,evSemi:true}).issues.every(x=>!x.includes('24%')));assert(ev({evSterility:false}).issues.some(x=>x.includes('commercial sterility')));assert.equal(rows[215][5],'Evaporated or Concentrated Milk');assert.equal(open[0][0],333);console.log('R573 Product 213 evaporated-milk class, composition, designation and sterility boundaries passed; SKU HOLD.');

// R574 Product 214 Expeller Pressed Edible Groundnut Flour.
const gn=x=>calc('Expeller Pressed Edible Groundnut Flour',{...sample,unit:'g',protein:50,carb:25,fat:9,fibre:5,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:5,kcal:390,sat:1,trans:0,animal:false,chol:0,serving:25,pack:500,gnBasis:true,gnIdentity:true,gnSort:true,gnPurity:true,gnMoisture:9,gnAsh:4.5,gnAIA:.35,gnProtein:45,gnFibre:5,gnFat:9,gnAcid:4,gnAflatoxinClass:'oilseed',gnAflatoxinTotal:15,gnAflatoxinB1:10,gnCtr:true,gnMicro:true,gnAddUsed:false,gnAllergen:true,gnNutrition:true,gnPack:true,gnLabel:true,gnClaims:true,...x});let q574=gn({});for(const k of ['gnMoistureOK','gnAshOK','gnAIAOK','gnProteinOK','gnFibreOK','gnFatOK','gnAcidOK','gnAflatoxinTotalOK','gnAflatoxinB1OK'])assert(q574[k]);for(const [k,v] of [['gnMoisture',9.000001],['gnAsh',4.500001],['gnAIA',.350001],['gnFibre',5.000001],['gnFat',9.000001],['gnAcid',4.000001],['gnAflatoxinTotal',15.000001],['gnAflatoxinB1',10.000001]])assert(!gn({[k]:v})[k+'OK']);assert(!gn({gnProtein:44.999999}).gnProteinOK);assert(gn({gnAflatoxinTotal:9,gnAflatoxinB1:10}).issues.some(x=>x.includes('cannot exceed')));assert(gn({gnAflatoxinClass:'ingredient',gnAflatoxinTotal:20}).gnAflatoxinTotalOK);assert(gn({gnMicro:false}).issues.some(x=>x.includes('no nearby row')));assert.equal(rows[216][5],'Expeller Pressed Edible Groundnut Flour');assert.equal(open[0][0],333);console.log('R574 Product 214 groundnut-flour identity, composition, aflatoxin routing and microbiology non-invention boundaries passed; SKU HOLD.');

// R575 Product 215 Extra Hard Grating Cheese.
const eh=x=>calc('Extra Hard Grating Cheese',{...sample,unit:'g',protein:30,carb:2,fat:25,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:700,kcal:350,sat:16,trans:0,animal:true,chol:90,serving:25,pack:200,ehBasis:true,ehIdentity:true,ehMilk:true,ehMoisture:36,ehFatDM:32,ehIngredients:true,ehChymosin:false,ehNatamycin:false,ehCoated:false,ehColiform:'100,100,500,100,100',ehSA:'10,10,100,10,10',ehYM:'100,100,500,100,100',ehEcoli:'9.99,9,8,7,6',ehSalmonella:true,ehListeria:true,ehCtr:true,ehAddUsed:false,ehNutrition:true,ehPack:true,ehLabel:true,ehClaims:true,...x});let q575=eh({});assert(q575.ehMoistureOK&&q575.ehFatDMOK&&q575.ehColiformOK&&q575.ehSAOK&&q575.ehYMOK&&q575.ehEcoliOK);assert(!eh({ehMoisture:36.000001}).ehMoistureOK);assert(!eh({ehFatDM:31.999999}).ehFatDMOK);assert(!eh({ehColiform:'501,100,100,100,100'}).ehColiformOK);assert(!eh({ehEcoli:'10,9,8,7,6'}).ehEcoliOK);assert(eh({ehNatamycin:true,ehNatamycinDecl:false}).issues.some(x=>x.includes('natamycin')));assert(eh({ehCoated:true,ehCoatingDecl:false}).issues.some(x=>x.includes('outer-packing')));assert.equal(rows[217][5],'Extra Hard Grating Cheese');assert.equal(open[0][0],333);console.log('R575 Product 215 extra-hard grating cheese identity, composition, microbiology and coating boundaries passed; SKU HOLD.');

// R576 Product 216 Fat spread.
const fsp=x=>calc('Fat spread',{...sample,unit:'g',protein:1,carb:2,fat:40,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:400,kcal:372,sat:10,trans:2,animal:false,chol:0,serving:10,pack:100,fspBasis:true,fspClass:'vegetable',fspIdentity:true,fspFat:40,fspMoisture:56,fspTrans:2,fspSaltUsed:true,fspSalt:2,fspMP:37,fspUnsap:1.5,fspAcid:.5,fspVitA:25,fspVitATest:true,fspStarch:100,fspSesame:true,fspBaudouin:2.5,fspPurity:true,fspMicro:true,fspCtr:true,fspAddUsed:false,fspNutrition:true,fspSealed:true,fspPackG:500,fspLabel:true,fspNoButter:true,fspClaims:true,...x});let q576=fsp({});for(const k of ['fspFatOK','fspMoistureOK','fspTransOK','fspSaltOK','fspMPOK','fspUnsapOK','fspAcidOK','fspVitAOK','fspStarchOK','fspBaudouinOK','fspPackGOK'])assert(q576[k]);assert(fsp({fspFat:80}).fspFatOK);assert(!fsp({fspFat:39.999999}).fspFatOK);assert(!fsp({fspFat:80.000001}).fspFatOK);assert(!fsp({fspMoisture:15.999999}).fspMoistureOK);assert(!fsp({fspTrans:2.000001}).fspTransOK);assert(!fsp({fspUnsap:1.500001}).fspUnsapOK);let fspMilk=fsp({fspClass:'milk',fspUnsap:1,fspTrans:null,fspMP:null,fspVitA:null,fspStarch:null,fspBaudouin:null});assert(fspMilk.fspUnsapOK&&!fspMilk.missing.includes('trans fatty acids % by weight'));assert(!fsp({fspClass:'milk',fspUnsap:1.000001}).fspUnsapOK);assert(fsp({fspStarch:150}).fspStarchOK);assert(!fsp({fspStarch:150.000001}).fspStarchOK);assert(!fsp({fspPackG:500.000001}).fspPackGOK);assert(fsp({fspNoButter:false}).issues.some(x=>x.includes('butter')));assert.equal(rows[218][5],'Fat spread');assert.equal(open[0][0],333);console.log('R576 Product 216 fat-spread class, composition, trans-fat, vegetable conditions and packaging boundaries passed; SKU HOLD.');

// R577 Product 217 Fennel (Saunf).
const fen=x=>calc('Fennel (Saunf)',{...sample,unit:'g',protein:16,carb:52,fat:15,fibre:40,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:90,kcal:345,sat:1,trans:0,animal:false,chol:0,serving:5,pack:100,fenForm:'whole',fenBasis:true,fenIdentity:true,fenPurity:true,fenExtraneous:2,fenDefective:5,fenMoisture:12,fenAsh:10,fenAIA:2,fenOil:1,fenInsect:1,fenOtherAbsent:true,fenSRC:'100,100,1000,100,100',fenBC:'1000,1000,10000,1000,1000',fenSalmonella:true,fenAflatoxinTotal:30,fenAflatoxinB1:15,fenAddUsed:false,fenNutrition:true,fenPack:true,fenLabel:true,fenClaims:true,...x});let q577=fen({});for(const k of ['fenExtraneousOK','fenDefectiveOK','fenMoistureOK','fenAshOK','fenAIAOK','fenOilOK','fenInsectOK','fenSRCOK','fenBCOK','fenAflatoxinTotalOK','fenAflatoxinB1OK'])assert(q577[k]);for(const [k,v] of [['fenExtraneous',2.000001],['fenDefective',5.000001],['fenMoisture',12.000001],['fenAsh',10.000001],['fenAIA',2.000001],['fenInsect',1.000001],['fenAflatoxinTotal',30.000001],['fenAflatoxinB1',15.000001]])assert(!fen({[k]:v})[k+'OK']);assert(!fen({fenOil:.999999}).fenOilOK);let fenPow=fen({fenForm:'powder',fenExtraneous:null,fenDefective:null,fenAsh:9,fenInsect:null,fenOtherAbsent:false});assert(fenPow.fenAshOK&&!fenPow.missing.includes('extraneous matter %'));assert(!fen({fenForm:'powder',fenAsh:9.000001}).fenAshOK);assert(!fen({fenSRC:'1001,100,100,100,100'}).fenSRCOK);assert(fen({fenAflatoxinTotal:14,fenAflatoxinB1:15}).issues.some(x=>x.includes('cannot exceed')));assert.equal(rows[219][5],'Fennel (Saunf)');assert.equal(open[0][0],333);console.log('R577 Product 217 fennel whole/powder composition, microbiology and aflatoxin boundaries passed; SKU HOLD.');

// R578 Product 218 Fenny or Feni.
const fn=x=>calc('Fenny or Feni',{...sample,unit:'ml',protein:0,carb:0,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:30,sugar:0,added:0,sodium:0,kcal:0,sat:0,trans:0,animal:false,chol:0,serving:30,pack:750,fnSource:'cashew',fnIdentity:true,fnABV:43,fnDeclared:43,fnPackMl:750,fnResidue:.2,fnAcid:60,fnHigher:100,fnMethanol:150,fnMethanolAbsent:false,fnEsters:50,fnFurfural:5,fnAldehydes:25,fnArsenic:.25,fnCadmium:.01,fnCopper:5,fnLead:.2,fnGeneral:true,fnMatured:false,fnAddUsed:false,fnEnergyDeclared:false,fnGI:false,fnLabel:true,fnNoHealth:true,fnPack:true,fnMicro:true,...x});let q578=fn({});for(const k of ['fnABVOK','fnToleranceOK','fnResidueOK','fnAcidOK','fnHigherOK','fnMethanolOK','fnEstersOK','fnFurfuralOK','fnAldehydesOK','fnArsenicOK','fnCadmiumOK','fnCopperOK','fnLeadOK'])assert(q578[k]);assert(!fn({fnABV:43.000001}).fnABVOK);for(const [k,v] of [['fnResidue',.200001],['fnAcid',60.000001],['fnHigher',100.000001],['fnMethanol',150.000001],['fnEsters',50.000001],['fnFurfural',5.000001],['fnAldehydes',25.000001],['fnArsenic',.250001],['fnCadmium',.010001],['fnCopper',5.000001],['fnLead',.200001]])assert(!fn({[k]:v})[k+'OK']);assert(fn({fnABV:44.000001,fnDeclared:43}).issues.some(x=>x.includes('19–43')));assert(!fn({fnABV:44.000001,fnDeclared:43}).fnToleranceOK);assert(fn({fnABV:41.499999,fnDeclared:43,fnPackMl:90}).fnToleranceOK===false);let fnc=fn({fnSource:'coconut',fnResidue:.1,fnAcid:200,fnMethanol:null,fnMethanolAbsent:true,fnFurfural:2,fnAldehydes:10});assert(fnc.fnResidueOK&&fnc.fnAcidOK&&fnc.fnFurfuralOK&&fnc.fnAldehydesOK);assert(fn({fnSource:'coconut',fnMethanol:null,fnMethanolAbsent:false}).issues.some(x=>x.includes('methanol absent')));assert(fn({fnMatured:true,fnMaturedEvidence:false}).issues.some(x=>x.includes('Matured/aged')));assert(fn({fnEnergyDeclared:true,fnEnergyEvidence:false}).issues.some(x=>x.includes('full nutrition panel')));assert.equal(rows[220][5],'Fenny or Feni');assert.equal(open[0][0],333);console.log('R578 Product 218 Fenny/Feni source, ABV tolerance, Table 1 and labelling boundaries passed; SKU HOLD.');

// R579 Product 219 Fenugreek (Methi).
const feg=x=>calc('Fenugreek (Methi)',{...sample,unit:'g',protein:23,carb:58,fat:6,fibre:25,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:67,kcal:323,sat:1,trans:0,animal:false,chol:0,serving:5,pack:100,fegForm:'whole',fegBasis:true,fegIdentity:true,fegPurity:true,fegExtraneous:2,fegMoisture:10,fegAsh:5,fegAIA:1.5,fegExtract:30,fegOther:2,fegInsect:1,fegSRC:'100,100,1000,100,100',fegBC:'1000,1000,10000,1000,1000',fegSalmonella:true,fegAflatoxinTotal:30,fegAflatoxinB1:15,fegAddUsed:false,fegNutrition:true,fegPack:true,fegLabel:true,fegClaims:true,...x});let q579=feg({});for(const k of ['fegExtraneousOK','fegMoistureOK','fegAshOK','fegAIAOK','fegExtractOK','fegOtherOK','fegInsectOK','fegSRCOK','fegBCOK','fegAflatoxinTotalOK','fegAflatoxinB1OK'])assert(q579[k]);for(const [k,v] of [['fegExtraneous',2.000001],['fegMoisture',10.000001],['fegAsh',5.000001],['fegAIA',1.500001],['fegOther',2.000001],['fegInsect',1.000001],['fegAflatoxinTotal',30.000001],['fegAflatoxinB1',15.000001]])assert(!feg({[k]:v})[k+'OK']);assert(!feg({fegExtract:29.999999}).fegExtractOK);let fegPow=feg({fegForm:'powder',fegExtraneous:null,fegOther:null,fegInsect:null});assert(fegPow.fegMoistureOK&&!fegPow.missing.includes('extraneous matter %'));assert(!feg({fegSRC:'1001,100,100,100,100'}).fegSRCOK);assert(feg({fegAflatoxinTotal:14,fegAflatoxinB1:15}).issues.some(x=>x.includes('cannot exceed')));assert.equal(rows[221][5],'Fenugreek (Methi)');assert.equal(open[0][0],333);console.log('R579 Product 219 fenugreek whole/powder composition, microbiology and aflatoxin boundaries passed; SKU HOLD.');

const ffu=x=>calc('Fermented Fungi',{...sample,unit:'g',protein:3,carb:5,fat:1,fibre:2,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:1500,kcal:40,sat:0,trans:0,animal:false,chol:0,serving:50,pack:200,ffuBasis:true,ffuIdentity:true,ffuClean:true,ffuLactic:1,ffuSalt:3,ffuMineral:.2,ffuOrganic:.1,ffuMaggot:4,ffuAgaric:100,ffuYM:'100,100,1000,100,100',ffuEntero:'100,100,1000,1000,100',ffuSA:'10,10,100,10,10',ffuSalmonella:true,ffuListeria:true,ffuSTEC:true,ffuVibrio:true,ffuMicroStage:true,ffuCtr:true,ffuAddUsed:false,ffuIngredients:true,ffuNutrition:true,ffuPack:true,ffuLabel:true,ffuClaims:true,...x});let q580=ffu({});for(const k of ['ffuLacticOK','ffuSaltOK','ffuMineralOK','ffuOrganicOK','ffuMaggotOK','ffuAgaricOK','ffuYMOK','ffuEnteroOK','ffuSAOK'])assert(q580[k]);assert(!ffu({ffuLactic:.999999}).ffuLacticOK);for(const [k,v] of [['ffuSalt',6.000001],['ffuMineral',.200001],['ffuOrganic',.100001],['ffuMaggot',4.000001],['ffuAgaric',100.000001]])assert(!ffu({[k]:v})[k+'OK']);assert(!ffu({ffuYM:'1001,100,100,100,100'}).ffuYMOK);assert(!ffu({ffuEntero:'1001,1001,1001,100,100'}).ffuEnteroOK);assert.equal(rows[222][5],'Fermented Fungi');assert.equal(open[0][0],333);console.log('R580 Product 220 fermented-fungi boundaries passed; SKU HOLD.');

const fmc=x=>calc('Fermented Meat Products - Comminuted',{...sample,unit:'g',protein:20,carb:2,fat:18,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:900,kcal:250,sat:7,trans:0,animal:true,chol:60,serving:50,pack:200,fmcBasis:true,fmcIdentity:true,fmcProcess:true,fmcStarter:true,fmcPH:4.5,fmcAw:true,fmcIngredients:true,fmcCuringUsed:false,fmcAddUsed:false,fmcEcoli:'10,10,100,100,10',fmcSA:'100,100,1000,100,100',fmcSalmonella:true,fmcListeria:true,fmcSRC:'500,500,5000,5000,500',fmcMicroStage:true,fmcCtr:true,fmcState:'chilled',fmcTemp:4,fmcNutrition:true,fmcPack:true,fmcLabel:true,fmcClaims:true,...x});let q581=fmc({});for(const k of ['fmcPHOK','fmcEcoliOK','fmcSAOK','fmcSRCOK','fmcTempOK'])assert(q581[k]);assert(!fmc({fmcPH:4.499999}).fmcPHOK);assert(!fmc({fmcPH:5.500001}).fmcPHOK);assert(!fmc({fmcEcoli:'101,10,10,10,10'}).fmcEcoliOK);assert(!fmc({fmcSA:'1001,100,100,100,100'}).fmcSAOK);assert(!fmc({fmcSRC:'5001,500,500,500,500'}).fmcSRCOK);assert(!fmc({fmcTemp:4.000001}).fmcTempOK);assert(fmc({fmcState:'frozen',fmcTemp:-18}).fmcTempOK);assert(!fmc({fmcState:'frozen',fmcTemp:-17.999999}).fmcTempOK);assert.equal(rows[223][5],'Fermented Meat Products - Comminuted');assert.equal(open[0][0],333);console.log('R581 Product 221 fermented-meat boundaries passed; SKU HOLD.');

const fmw=x=>calc('Fermented Meat Products - Whole pieces or cuts',{...sample,unit:'g',protein:20,carb:2,fat:18,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:900,kcal:250,sat:7,trans:0,animal:true,chol:60,serving:50,pack:200,fmwBasis:true,fmwIdentity:true,fmwProcess:true,fmwStarter:true,fmwPH:4.5,fmwAw:true,fmwIngredients:true,fmwCuringUsed:false,fmwAddUsed:false,fmwEcoli:'10,10,100,100,10',fmwSA:'100,100,1000,100,100',fmwSalmonella:true,fmwListeria:true,fmwSRC:'500,500,5000,5000,500',fmwMicroStage:true,fmwCtr:true,fmwState:'chilled',fmwTemp:4,fmwNutrition:true,fmwPack:true,fmwLabel:true,fmwClaims:true,...x});let q582=fmw({});for(const k of ['fmwPHOK','fmwEcoliOK','fmwSAOK','fmwSRCOK','fmwTempOK'])assert(q582[k]);assert(!fmw({fmwPH:4.499999}).fmwPHOK);assert(!fmw({fmwPH:5.500001}).fmwPHOK);assert(!fmw({fmwEcoli:'101,10,10,10,10'}).fmwEcoliOK);assert(!fmw({fmwSA:'1001,100,100,100,100'}).fmwSAOK);assert(!fmw({fmwSRC:'5001,500,500,500,500'}).fmwSRCOK);assert(!fmw({fmwTemp:4.000001}).fmwTempOK);assert(fmw({fmwState:'frozen',fmwTemp:-18}).fmwTempOK);assert(!fmw({fmwState:'frozen',fmwTemp:-17.999999}).fmwTempOK);assert.equal(rows[224][5],'Fermented Meat Products - Whole pieces or cuts');assert.equal(open[0][0],333);console.log('R582 Product 222 fermented-meat boundaries passed; SKU HOLD.');

const fm2=x=>calc('Fermented Milk',{...sample,unit:'g',protein:3.5,carb:5,fat:3.2,fibre:0,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:5,added:0,sodium:55,kcal:65,sat:2,trans:0,animal:true,chol:10,serving:100,pack:400,fm2Basis:true,fm2Identity:true,fm2Variant:'yoghurt',fm2Class:'regular',fm2DahiClass:false,fm2Flavoured:false,fm2Raw:true,fm2Protein:2.9,fm2Acidity:.6,fm2Fat:3,fm2SNF:8.5,fm2NoWhey:true,fm2Heat:'not-after',fm2HeatName:false,fm2Starter:10000000,fm2MicroClaim:true,fm2ClaimMicrobes:1000000,fm2CultureLabel:true,fm2Coliform:'10,10,100,100,10',fm2Staph:'10,10,100,100,10',fm2YM:'50,50,100,100,100',fm2Ecoli:true,fm2Sal:true,fm2Listeria:true,fm2MicroStage:true,fm2Ctr:true,fm2AddUsed:false,fm2Nutrition:true,fm2Pack:true,fm2Label:true,fm2Claims:true,...x});let q583=fm2({});for(const k of ['fm2ProteinOK','fm2AcidityOK','fm2FatOK','fm2SNFOK','fm2StarterOK','fm2ClaimMicrobesOK','fm2ColiformOK','fm2StaphOK','fm2YMOK'])assert(q583[k]);assert(!fm2({fm2Protein:2.899999}).fm2ProteinOK);assert(!fm2({fm2Acidity:.599999}).fm2AcidityOK);assert(!fm2({fm2SNF:8.499999}).fm2SNFOK);assert(!fm2({fm2Fat:15.000001}).fm2FatOK);assert(fm2({fm2Class:'partly',fm2Fat:.500001}).fm2FatOK);assert(!fm2({fm2Class:'partly',fm2Fat:.5}).fm2FatOK);assert(!fm2({fm2Class:'partly',fm2Fat:3}).fm2FatOK);assert(fm2({fm2Class:'skimmed',fm2Fat:.5}).fm2FatOK);assert(!fm2({fm2Flavoured:true,fm2NonDairy:50.000001}).fm2NonDairyOK);assert(!fm2({fm2Starter:9999999}).fm2StarterOK);assert(!fm2({fm2Coliform:'101,10,10,10,10'}).fm2ColiformOK);let fm2h=fm2({fm2Heat:'after',fm2Starter:'',fm2MicroClaim:false,fm2ClaimMicrobes:'',fm2HeatName:true});assert(!('fm2StarterOK' in fm2h));assert.equal(rows[225][5],'Fermented Milk');assert.equal(open[0][0],333);console.log('R583 Product 223 fermented-milk variant, composition, culture and microbiology boundaries passed; SKU HOLD.');

const fms=x=>calc('Fermented milk products based Indian Sweets',{...sample,unit:'g',protein:8,carb:45,fat:12,fibre:1,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:35,added:30,sodium:100,kcal:320,sat:7,trans:0,animal:true,chol:35,serving:50,pack:250,fmsBasis:true,fmsIdentity:true,fmsFPC:true,fmsExclusion:true,fmsProcess:true,fmsIngredients:true,fmsColiform:'10,10,100,100,10',fmsStaph:'10,10,100,100,10',fmsYM:'50,50,100,100,100',fmsEcoli:true,fmsSal:true,fmsListeria:true,fmsMicroStage:true,fmsCtr:true,fmsMycotoxin:true,fmsAddUsed:false,fmsNutrition:true,fmsPack:true,fmsLabel:true,fmsClaims:true,...x});let q584=fms({});for(const k of ['fmsColiformOK','fmsStaphOK','fmsYMOK'])assert(q584[k]);assert(!fms({fmsColiform:'101,10,10,10,10'}).fmsColiformOK);assert(!fms({fmsStaph:'101,10,10,10,10'}).fmsStaphOK);assert(!fms({fmsYM:'101,50,50,50,50'}).fmsYMOK);assert(fms({fmsExclusion:false}).issues.some(x=>x.includes('FPC 18')));assert(fms({fmsAddUsed:true,fmsAdd:false}).issues.some(x=>x.includes('category 1.7')));assert(fms({fmsIngredients:false}).issues.some(x=>x.includes('does not create a vertical composition standard')));assert.equal(rows[226][5],'Fermented milk products based Indian Sweets');assert.equal(open[0][0],333);console.log('R584 Product 224 FPC18 licensing, exclusion, additive, microbiology and contaminant routes passed; SKU HOLD.');

const fsc=x=>calc('Fermented Soybean Curd',{...sample,unit:'g',protein:4,carb:7,fat:2,fibre:1,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:4,added:0,sodium:50,kcal:60,sat:.3,trans:0,animal:false,chol:0,serving:100,pack:400,fscBasis:true,fscIdentity:true,fscDairyUsed:false,fscDairyPct:'',fscAcidity:1.499999,fscProtein:3,fscFat:2,fscPH:4,fscSolids:10,fscUrease:.5,fscIngredients:true,fscMicro:true,fscCtr:true,fscAddUsed:false,fscNutrition:true,fscPack:true,fscLabel:true,fscClaims:true,...x});let q585=fsc({});for(const k of ['fscAcidityOK','fscProteinOK','fscFatOK','fscPHOK','fscSolidsOK','fscUreaseOK'])assert(q585[k]);assert(!fsc({fscAcidity:1.5}).fscAcidityOK);assert(!fsc({fscProtein:2.999999}).fscProteinOK);assert(!fsc({fscFat:2.000001}).fscFatOK);assert(!fsc({fscPH:3.999999}).fscPHOK);assert(!fsc({fscPH:4.500001}).fscPHOK);assert(!fsc({fscSolids:9.999999}).fscSolidsOK);assert(!fsc({fscUrease:.500001}).fscUreaseOK);assert(fsc({fscDairyUsed:true,fscDairyPct:25}).fscDairyPctOK);assert(!fsc({fscDairyUsed:true,fscDairyPct:25.000001}).fscDairyPctOK);assert(fsc({fscMicro:false}).issues.some(x=>x.includes('no named fermented-soybean-curd row')));assert.equal(rows[227][5],'Fermented Soybean Curd');assert.equal(open[0][0],333);console.log('R585 Product 225 fermented-soybean-curd identity, composition, label and microbiology non-transfer boundaries passed; SKU HOLD.');

const fsc2=x=>calc('Fermented Soybean Curd (made with S. thermophillus + L. bulgaricus)',{...sample,unit:'g',protein:4,carb:7,fat:2,fibre:1,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:4,added:0,sodium:50,kcal:60,sat:.3,trans:0,animal:false,chol:0,serving:100,pack:400,fsc2Basis:true,fsc2Culture:'named',fsc2Identity:true,fsc2DairyUsed:false,fsc2DairyPct:'',fsc2Acidity:1.699999,fsc2Protein:3,fsc2Fat:2,fsc2PH:5,fsc2Solids:10,fsc2Urease:.5,fsc2Ingredients:true,fsc2Micro:true,fsc2Ctr:true,fsc2AddUsed:false,fsc2Nutrition:true,fsc2Pack:true,fsc2Label:true,fsc2Claims:true,...x});let q586=fsc2({});for(const k of ['fsc2AcidityOK','fsc2ProteinOK','fsc2FatOK','fsc2PHOK','fsc2SolidsOK','fsc2UreaseOK'])assert(q586[k]);assert(!fsc2({fsc2Acidity:1.7}).fsc2AcidityOK);assert(!fsc2({fsc2Protein:2.999999}).fsc2ProteinOK);assert(!fsc2({fsc2Fat:2.000001}).fsc2FatOK);assert(!fsc2({fsc2PH:3.999999}).fsc2PHOK);assert(!fsc2({fsc2PH:5.000001}).fsc2PHOK);assert(!fsc2({fsc2Solids:9.999999}).fsc2SolidsOK);assert(!fsc2({fsc2Urease:.500001}).fsc2UreaseOK);assert(fsc2({fsc2DairyUsed:true,fsc2DairyPct:25}).fsc2DairyPctOK);assert(!fsc2({fsc2DairyUsed:true,fsc2DairyPct:25.000001}).fsc2DairyPctOK);assert(fsc2({fsc2Culture:'alternate'}).catalogueAudit==='COMPLETE');assert.equal(rows[228][5],'Fermented Soybean Curd (made with S. thermophillus + L. bulgaricus)');assert.equal(open[0][0],333);console.log('R586 Product 226 separate cultured soybean-curd identity, composition and label boundaries passed; SKU HOLD.');

const sbp=x=>calc('Fermented Soybean Paste',{...sample,unit:'g',protein:12,carb:20,fat:6,fibre:5,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:3,added:0,sodium:3500,kcal:180,sat:1,trans:0,animal:false,chol:0,serving:20,pack:200,sbpBasis:true,sbpRoute:'soy',sbpIdentity:true,sbpIngredients:true,sbpCultureSafe:true,sbpMoisture:60,sbpNitrogen:1.6,sbpAmino:.3,sbpFill:90,sbpFcs:true,sbpMicro:true,sbpCtr:true,sbpAddUsed:false,sbpNutrition:true,sbpPack:true,sbpLabel:true,sbpClaims:true,...x});let q587=sbp({});for(const k of ['sbpMoistureOK','sbpNitrogenOK','sbpAminoOK','sbpFillOK'])assert(q587[k]);assert(!sbp({sbpMoisture:60.000001}).sbpMoistureOK);assert(!sbp({sbpNitrogen:1.599999}).sbpNitrogenOK);assert(!sbp({sbpAmino:.299999}).sbpAminoOK);assert(!sbp({sbpFill:89.999999}).sbpFillOK);let sbpg=sbp({sbpRoute:'grain',sbpNitrogen:.6,sbpAmino:.12});assert(sbpg.sbpNitrogenOK&&sbpg.sbpAminoOK);assert(!sbp({sbpRoute:'grain',sbpNitrogen:.599999}).sbpNitrogenOK);assert(!sbp({sbpRoute:'grain',sbpAmino:.119999}).sbpAminoOK);assert(sbp({sbpFcs:false}).issues.some(x=>x.includes('12.9.1')));assert.equal(rows[229][5],'Fermented Soybean Paste');assert.equal(open[0][0],333);console.log('R587 Product 227 soybean-paste identity, FCS mapping, composition and fill boundaries passed; SKU HOLD.');

const scr=x=>calc('Fermented/cultured/sour cream',{...sample,unit:'g',protein:3,carb:4,fat:18,fibre:0,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:4,added:0,sodium:80,kcal:190,sat:11,trans:.5,animal:true,chol:60,serving:30,pack:200,scrBasis:true,scrIdentity:true,scrBase:'cream',scrClass:'low',scrFat:10,scrIngredients:true,scrThickenerUsed:true,scrThickener:20,scrHeat:'not-after',scrCultureClaim:true,scrCultureEvidence:true,scrBasePasteurized:true,scrAPC:'50000,50000,75000,75000,50000',scrColiform:'9.99,9,8,7,6',scrMicro:true,scrCtr:true,scrAddUsed:false,scrNutrition:true,scrPack:true,scrLabel:true,scrClaims:true,...x});let q588=scr({});assert(q588.scrFatOK&&q588.scrThickenerOK&&q588.scrAPCOK&&q588.scrColiformOK);assert(!scr({scrFat:9.999999}).scrFatOK);assert(!scr({scrClass:'low',scrFat:40}).scrFatOK);assert(scr({scrClass:'medium',scrFat:40}).scrFatOK);assert(!scr({scrClass:'medium',scrFat:60}).scrFatOK);assert(scr({scrClass:'high',scrFat:60}).scrFatOK);assert(!scr({scrThickener:20.000001}).scrThickenerOK);assert(!scr({scrAPC:'75001,50000,50000,50000,50000'}).scrAPCOK);assert(!scr({scrColiform:'10,9,8,7,6'}).scrColiformOK);let scrh=scr({scrHeat:'after',scrCultureEvidence:false});assert(!scrh.issues.some(x=>x.includes('viable, active')));assert(!('scrAcidityOK' in scr({scrAcidity:5})));assert.equal(rows[230][5],'Fermented/cultured/sour cream');assert.equal(open[0][0],333);console.log('R588 Product 228 fermented-cream identity, fat-class, culture and input-microbiology boundaries passed; SKU HOLD.');

const fo=x=>calc('Fish Oil',{...sample,unit:'g',protein:0,carb:0,fat:100,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:900,sat:25,trans:2,animal:true,chol:500,serving:5,pack:100,foBasis:true,foClass:'concentrated',foIdentity:true,foNamed:false,foSpecies:true,foEPA:35,foAnchovy:false,foKrill:false,foPL:null,foTrans:2,foAcid:3,foPV:3,foAV:20,foTotox:26,foLiver:false,foVitA:null,foVitD:null,foClear:true,foCtr:true,foMicro:true,foAddUsed:false,foNutrition:true,foPack:true,foLabel:true,foClaims:true,...x});let q589=fo({});for(const k of ['foEPAOK','foTransOK','foAcidOK','foPVOK','foAVOK','foTotoxOK'])assert(q589[k]);assert(!fo({foEPA:34.999999}).foEPAOK);assert(!fo({foEPA:50.000001}).foEPAOK);assert(!fo({foTrans:2.000001}).foTransOK);assert(!fo({foAcid:3.000001}).foAcidOK);assert(!fo({foPV:5.000001}).foPVOK);assert(!fo({foAV:20.000001}).foAVOK);assert(!fo({foTotox:26.000001}).foTotoxOK);assert(!fo({foPV:2,foAV:20,foTotox:24}).issues.some(x=>x.includes('must equal')));assert(fo({foPV:2,foAV:20,foTotox:25}).issues.some(x=>x.includes('must equal')));let fok=fo({foClass:'high',foEPA:50.000001});assert(fok.foEPAOK);assert(!fo({foClass:'high',foEPA:50}).foEPAOK);let foe=fo({foClass:'ethyl',foEPA:40});assert(foe.foEPAOK);assert(!fo({foClass:'ethylHigh',foEPA:60}).foEPAOK);let fokr=fo({foClass:'ordinary',foKrill:true,foPL:30,foAcid:45,foEPA:null});assert(fokr.foPLOK&&fokr.foAcidOK);assert(!fo({foClass:'ordinary',foLiver:true,foVitA:39.999999,foVitD:1,foEPA:null}).foVitAOK);assert.equal(rows[231][5],'Fish Oil');assert.equal(open[0][0],333);console.log('R589 Product 229 fish-oil identity, concentration, oxidation and vitamin boundaries passed; SKU HOLD.');

const fp=x=>calc('Fish pickles',{...sample,unit:'g',protein:15,carb:8,fat:20,fibre:2,polyols:0,erythritol:0,organic:2.5,ethanol:0,sugar:2,added:0,sodium:4000,kcal:270,sat:4,trans:0,animal:true,chol:50,serving:20,pack:200,fpBasis:true,fpIdentity:true,fpIngredients:true,fpFluid:40,fpPH:4,fpAcid:2.5,fpSalt:12,fpSensory:true,fpAPC:true,fpSA:true,fpYM:true,fpEcoli:true,fpSalmonella:true,fpCtr:true,fpAddUsed:false,fpNutrition:true,fpPack:true,fpLabel:true,fpDraft:true,fpClaims:true,...x});let q590=fp({});for(const k of ['fpFluidOK','fpPHOK','fpAcidOK','fpSaltOK'])assert(q590[k]);assert(!fp({fpFluid:40.000001}).fpFluidOK);assert(!fp({fpPH:3.999999}).fpPHOK);assert(!fp({fpPH:4.500001}).fpPHOK);assert(!fp({fpAcid:2.499999}).fpAcidOK);assert(!fp({fpAcid:3.000001}).fpAcidOK);assert(!fp({fpSalt:12.000001}).fpSaltOK);assert(fp({fpDraft:false}).issues.some(x=>x.includes('draft proposal')));assert(fp({fpEcoli:false}).issues.some(x=>x.includes('Ecoli')));assert.equal(rows[232][5],'Fish pickles');assert.equal(open[0][0],333);console.log('R590 Product 230 fish-pickle identity, chemical, microbiology and draft/effective boundaries passed; SKU HOLD.');

const fsaud=x=>calc('Fish Sauce',{...sample,unit:'ml',protein:5,carb:2,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:8000,kcal:28,sat:0,trans:0,animal:true,chol:10,serving:15,pack:200,fsBasis:true,fsIdentity:true,fsAssisted:false,fsIngredients:true,fsN:10,fsAmino:40,fsPH:5,fsSalt:200,fsSensory:true,fsSA:true,fsYM:true,fsEcoli:'4,4,40,40,4',fsSalmonella:true,fsBot:true,fsCtr:true,fsAddUsed:false,fsNutrition:true,fsPack:true,fsLabel:true,fsClaims:true,...x});let q591=fsaud({});for(const k of ['fsNOK','fsAminoOK','fsPHOK','fsSaltOK','fsEcoliOK'])assert(q591[k]);assert(!fsaud({fsN:9.999999}).fsNOK);assert(!fsaud({fsAmino:39.999999}).fsAminoOK);assert(!fsaud({fsPH:4.999999}).fsPHOK);assert(!fsaud({fsPH:6.500001}).fsPHOK);assert(!fsaud({fsSalt:199.999999}).fsSaltOK);assert(!fsaud({fsEcoli:'4,40,40,40,4'}).fsEcoliOK);assert(!fsaud({fsEcoli:'4,4,40.000001,4,4'}).fsEcoliOK);let fsassist=fsaud({fsAssisted:true,fsPH:4.5});assert(fsassist.fsPHOK);assert(!fsaud({fsAssisted:true,fsPH:4.499999}).fsPHOK);assert.equal(rows[233][5],'Fish Sauce');assert.equal(open[0][0],333);console.log('R591 Product 231 fish-sauce identity, chemistry, pH-route and microbiology boundaries passed; SKU HOLD.');

const ffm=x=>calc('Flavoured fermented milk',{...sample,unit:'g',protein:3,carb:12,fat:3,fibre:0,polyols:0,erythritol:0,organic:.6,ethanol:0,sugar:10,added:8,sodium:50,kcal:87,sat:2,trans:0,animal:true,chol:10,serving:100,pack:100,ffmBasis:true,ffmIdentity:true,ffmNonDairy:50,ffmClass:'regular',ffmFat:3,ffmSNF:8.5,ffmProtein:2.9,ffmAcid:.6,ffmHeat:false,ffmStarter:1e7,ffmClaimMicro:true,ffmClaimCount:1e6,ffmIngredients:true,ffmStarchUsed:false,ffmStarchNeed:false,ffmColiform:'10,10,100,100,10',ffmSA:'10,10,100,100,10',ffmYM:'50,100,100,100,50',ffmEcoli:true,ffmSalmonella:true,ffmListeria:true,ffmCtr:true,ffmAddUsed:false,ffmNutrition:true,ffmPack:true,ffmLabel:true,ffmClaims:true,...x});let q592=ffm({});for(const k of ['ffmNonDairyOK','ffmProteinOK','ffmAcidOK','ffmSNFOK','ffmFatOK','ffmStarterOK','ffmClaimCountOK','ffmColiformOK','ffmSAOK','ffmYMOK'])assert(q592[k]);assert(!ffm({ffmNonDairy:50.000001}).ffmNonDairyOK);assert(!ffm({ffmProtein:2.899999}).ffmProteinOK);assert(!ffm({ffmAcid:.599999}).ffmAcidOK);assert(!ffm({ffmSNF:8.499999}).ffmSNFOK);assert(!ffm({ffmFat:2.999999}).ffmFatOK);assert(!ffm({ffmFat:15.000001}).ffmFatOK);assert(!ffm({ffmStarter:9999999}).ffmStarterOK);assert(!ffm({ffmClaimCount:999999}).ffmClaimCountOK);assert(!ffm({ffmColiform:'10,100,100,100,10'}).ffmColiformOK);assert(!ffm({ffmYM:'100,100,100,100,50'}).ffmYMOK);let part=ffm({ffmClass:'part',ffmFat:.500001});assert(part.ffmFatOK);assert(!ffm({ffmClass:'part',ffmFat:.5}).ffmFatOK);assert(!ffm({ffmClass:'part',ffmFat:3}).ffmFatOK);let heat=ffm({ffmHeat:true,ffmStarter:null,ffmClaimCount:null});assert(!heat.missing.includes('total starter microorganisms CFU/g'));assert(ffm({ffmStarchUsed:true,ffmStarchNeed:false}).issues.some(x=>x.includes('functionally necessary')));assert.equal(rows[234][5],'Flavoured fermented milk');assert.equal(open[0][0],333);console.log('R592 Product 232 flavoured-fermented-milk identity, class, culture and microbiology boundaries passed; SKU HOLD.');

const flm=x=>calc('Flavoured Milk',{...sample,unit:'ml',protein:3.2,carb:10,fat:3.2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:10,added:5,sodium:45,kcal:90,sat:2,trans:0,animal:true,chol:10,serving:200,pack:200,flmBasis:true,flmIdentity:true,flmClass:'cow',flmFat:3.2,flmSNF:8.3,flmHeat:'pasteurized',flmIngredients:true,flmReconstituted:true,flmAPC:'30000,30000,50000,50000,30000',flmColiform:'9.9,9,8,7,6',flmSalmonella:true,flmListeria:true,flmSterility:false,flmCtr:true,flmAddUsed:false,flmNutrition:true,flmPack:true,flmLabel:true,flmDraft:true,flmClaims:true,...x});let q593=flm({});for(const k of ['flmFatOK','flmSNFOK','flmAPCOK','flmColiformOK'])assert(q593[k]);assert(!flm({flmFat:3.199999}).flmFatOK);assert(!flm({flmSNF:8.299999}).flmSNFOK);assert(!flm({flmAPC:'30000,50000,50000,50000,50000'}).flmAPCOK);assert(!flm({flmColiform:'10,9,8,7,6'}).flmColiformOK);let dbl=flm({flmClass:'double',flmFat:1.3,flmSNF:9});assert(dbl.flmFatOK&&dbl.flmSNFOK);assert(!flm({flmClass:'double',flmFat:1.299999,flmSNF:9}).flmFatOK);let sk=flm({flmClass:'skimmed',flmFat:.5,flmSNF:8.7});assert(sk.flmFatOK&&sk.flmSNFOK);assert(!flm({flmClass:'skimmed',flmFat:.500001,flmSNF:8.7}).flmFatOK);let sterile=flm({flmHeat:'sterile',flmAPC:null,flmColiform:null,flmSalmonella:false,flmListeria:false,flmSterility:true});assert(!sterile.missing.includes('APC five results'));assert(flm({flmHeat:'sterile',flmSterility:false}).issues.some(x=>x.includes('commercial sterility')));assert(flm({flmDraft:false}).issues.some(x=>x.includes('draft only')));assert.equal(rows[235][5],'Flavoured Milk');assert.equal(open[0][0],333);console.log('R593 Product 233 flavoured-milk class matrix, heat route and microbiology boundaries passed; SKU HOLD.');

const fufN={vitA:75,vitD:1,vitE:.5,vitK:1.6,vitC:5.3,thiamine:42.55,riboflavin:85.1,niacin:.8,pyridoxine:21.3,dfe:3.2,pantothenic:.4,b12:.05,choline:6.8,biotin:1.6,sodium:19.15,potassium:63.8,chloride:53.2,calcium:86.2,phosphorus:57.45,magnesium:6.4,iron:.6,iodine:19.15,copper:34,zinc:.5,manganese:1,selenium:1,inositol:8.5,taurine:12.75,essentialAmino:.19};const fuf=x=>calc('Follow-up Formula',{...sample,unit:'g',protein:15,carb:55,fat:20,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:20,added:0,sodium:200,kcal:460,sat:8,trans:0,animal:true,chol:20,serving:25,pack:400,fufBasis:true,fufForm:'powder',fufIdentity:true,fufEnergy:60,fufProtein:3,fufMilkProtein:90,fufProteinQuality:85,fufAmino:true,fufFat:3,fufLinoleic:300,fufNoPHO:true,fufLauricMyristic:20,fufTrans:3,fufErucic:1,fufSucFruc:20,fufStarch:true,fufMoisture:4.5,fufAsh:8.5,fufAIA:.1,fufDHAUsed:true,fufDHA:.2,fufARA:1,fufDHAClaim:true,fufNutrients:JSON.stringify(fufN),fufAdd:true,fufSources:true,fufAPC:true,fufColiform:true,fufSA:true,fufYM:true,fufEcoli:true,fufSalmonella:true,fufListeria:true,fufBC:true,fufSRC:true,fufCtr:true,fufPack:true,fufLabel:true,fufNoPAC:true,fufClaims:true,...x});let q594=fuf({});for(const k of ['fufEnergyOK','fufProteinOK','fufMilkProteinOK','fufProteinQualityOK','fufFatOK','fufLinoleicOK','fufLauricMyristicOK','fufTransOK','fufErucicOK','fufSucFrucOK','fufMoistureOK','fufAshOK','fufAIAOK','fufDHAOK','fufARAOK','fufNutrientsOK'])assert(q594[k]);for(const [k,v] of [['fufEnergy',59.999999],['fufProtein',2.999999],['fufMilkProtein',89.999999],['fufProteinQuality',84.999999],['fufFat',2.999999],['fufLinoleic',299.999999],['fufLauricMyristic',20.000001],['fufTrans',3.000001],['fufErucic',1.000001],['fufSucFruc',20.000001],['fufMoisture',4.500001],['fufAsh',8.500001],['fufAIA',.100001]])assert(!fuf({[k]:v})[k+'OK']);assert(!fuf({fufEnergy:85.000001}).fufEnergyOK);assert(!fuf({fufFat:6.000001}).fufFatOK);assert(!fuf({fufDHA:.500001}).fufDHAOK);assert(!fuf({fufARA:.999999}).fufARAOK);for(const k of Object.keys(fufN)){const n={...fufN};n[k]=(k==='inositol'||k==='taurine')?fufN[k]+.000001:fufN[k]-.000001;assert(!fuf({fufNutrients:JSON.stringify(n)}).fufNutrientsOK,k);}let liquid=fuf({fufForm:'liquid',fufMoisture:null});assert(!liquid.missing.includes('moisture %'));assert(fuf({fufNoPHO:false}).issues.some(x=>x.includes('prohibited')));assert.equal(rows[236][5],'Follow-up Formula');assert.equal(open[0][0],333);console.log('R594 Product 234 follow-up-formula macro, 29 nutrient, microbiology and infant-label boundaries passed; SKU HOLD.');

const tfi=x=>calc('Food for Infants based on traditional food ingredients',{...sample,unit:'g',protein:12,carb:60,fat:12,fibre:4,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:15,added:5,sodium:100,kcal:400,sat:4,trans:0,animal:false,chol:0,serving:25,pack:300,tfiBasis:true,tfiAgeMin:6,tfiAgeMax:24,tfiIdentity:true,tfiForm:'reconstituted',tfiMedium:true,tfiIngredients:true,tfiTechnology:true,tfiSucFruc:20,tfiDHAUsed:true,tfiDHA:.2,tfiARA:1,tfiDHAClaim:true,tfiDeclared:100,tfiMeasured:90,tfiAddUsed:false,tfiNoPAC:true,tfiAPC:'1000,1000,10000,1000,1000',tfiColiform:'9,9,9,9,9,9,9,9,9,9',tfiSA:'9,9,9,9,9',tfiYM:'9,9,9,9,9',tfiEcoli:true,tfiSalmonella:true,tfiListeria:true,tfiBC:'100,100,500,100,100',tfiSRC:'10,10,100,10,10',tfiCtr:true,tfiPack:true,tfiLabel:true,tfiGeneral:true,tfiFuture:true,tfiClaims:true,...x});let q595=tfi({});for(const k of ['tfiAgeMinOK','tfiAgeMaxOK','tfiSucFrucOK','tfiDHAOK','tfiARAOK','tfiToleranceOK','tfiAPCOK','tfiColiformOK','tfiSAOK','tfiYMOK','tfiBCOK','tfiSRCOK'])assert(q595[k]);for(const [k,v] of [['tfiAgeMin',5.999999],['tfiAgeMax',24.000001],['tfiSucFruc',20.000001],['tfiDHA',.500001],['tfiARA',.999999]])assert(!tfi({[k]:v})[k+'OK']);assert(!tfi({tfiMeasured:89.999999}).tfiToleranceOK);assert(!tfi({tfiColiform:'10,9,9,9,9,9,9,9,9,9'}).tfiColiformOK);assert(!tfi({tfiAPC:'10001,1000,1000,1000,1000'}).tfiAPCOK);assert(!tfi({tfiBC:'501,100,100,100,100'}).tfiBCOK);assert(tfi({tfiAddUsed:true,tfiAdd:false}).issues.some(x=>x.includes('milk-cereal')));assert(tfi({tfiFuture:false}).issues.some(x=>x.includes('1 July 2027')));assert.equal(rows[237][5],'Food for Infants based on traditional food ingredients');assert.equal(open[0][0],333);console.log('R595 Product 235 traditional infant-food identity, age, infant-rule and complete microbiology boundaries passed; SKU HOLD.');

const fsi=x=>calc('Food for special medical purpose intended for infants',{...sample,unit:'g',protein:15,carb:55,fat:20,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:10,added:0,sodium:150,kcal:460,sat:6,trans:0,animal:true,chol:20,serving:25,pack:400,fsiBasis:true,fsiAgeMin:0,fsiAgeMax:6,fsiRoute:'infant',fsiIdentity:true,fsiKnown:true,fsiBaseline:true,fsiDeviation:true,fsiDeviationEvidence:true,fsiBenefit:true,fsiOptional:true,fsiSucFruc:20,fsiDHAUsed:true,fsiDHA:.5,fsiARA:1,fsiAdd:true,fsiNoPAC:true,fsiAPC:'500,500,5000,500,500',fsiSA:'9,9,9,9,9',fsiYM:'9,9,9,9,9',fsiSalmonella:true,fsiListeria:true,fsiBC:'100,100,500,100,100',fsiSRC:'10,10,100,10,10',fsiCronobacter:true,fsiCtr:true,fsiPack:true,fsiContra:false,fsiContraEvidence:false,fsiMothersMilk:true,fsiLabel:true,fsiNoAd:true,fsiFuture:true,...x});let q596=fsi({});for(const k of ['fsiAgeMinOK','fsiAgeMaxOK','fsiSucFrucOK','fsiDHAOK','fsiARAOK','fsiAPCOK','fsiSAOK','fsiYMOK','fsiBCOK','fsiSRCOK'])assert(q596[k]);assert(!fsi({fsiAgeMax:24.000001}).fsiAgeMaxOK);assert(fsi({fsiRoute:'infant',fsiAgeMax:6.000001}).issues.some(x=>x.includes('above six')));assert(fsi({fsiRoute:'follow',fsiAgeMin:5.999999}).issues.some(x=>x.includes('below six')));assert(fsi({fsiDeviation:true,fsiDeviationEvidence:false}).issues.some(x=>x.includes('compositional modification')));assert(!fsi({fsiSucFruc:20.000001}).fsiSucFrucOK);assert(!fsi({fsiDHA:.500001}).fsiDHAOK);assert(!fsi({fsiARA:.999999}).fsiARAOK);assert(!fsi({fsiAPC:'5001,500,500,500,500'}).fsiAPCOK);assert(!fsi({fsiSA:'10,9,9,9,9'}).fsiSAOK);assert(!fsi({fsiSRC:'101,10,10,10,10'}).fsiSRCOK);assert(fsi({fsiContra:false,fsiMothersMilk:false}).issues.some(x=>x.includes('MOTHER')));assert(fsi({fsiContra:true,fsiContraEvidence:false}).issues.some(x=>x.includes('contraindication')));assert.equal(rows[238][5],'Food for special medical purpose intended for infants');assert.equal(open[0][0],333);console.log('R596 Product 236 infant-FSMP age route, medical deviation, additive, microbiology and label boundaries passed; SKU HOLD.');

const iem=x=>calc('Foods for Infants with Inborn Errors of Metabolism (IEM)',{...sample,unit:'g',protein:0,carb:60,fat:20,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:10,added:0,sodium:100,kcal:420,sat:5,trans:0,animal:false,chol:0,serving:25,pack:400,iemBasis:true,iemCondition:'pku',iemMatch:true,iemRoute:'oral',iemModification:'protein',iemMedical:true,iemExcluded:true,iemIngredients:true,iemExtraUsed:false,iemApproval:false,iemOverRDA:false,iemOverEvidence:false,iemAdd:true,iemNoPAC:true,iemAPC:'500,500,5000,500,500',iemSA:'9,9,9,9,9',iemYM:'9,9,9,9,9',iemSalmonella:true,iemListeria:true,iemBC:'100,100,500,100,100',iemSRC:'10,10,100,10,10',iemCronobacter:true,iemCtr:true,iemPack:true,iemLabel:true,iemGeneral:true,iemFuture:true,...x});let q597=iem({});for(const k of ['iemConditionOK','iemAPCOK','iemSAOK','iemYMOK','iemBCOK','iemSRCOK'])assert(q597[k]);assert(!iem({iemCondition:'unlisted'}).iemConditionOK);assert(iem({iemMatch:false}).issues.some(x=>x.includes('condition-to-product')));assert(iem({iemExtraUsed:true,iemApproval:false}).issues.some(x=>x.includes('prior Food Authority')));assert(iem({iemOverRDA:true,iemOverEvidence:false}).issues.some(x=>x.includes('Above-RDA')));assert(!iem({iemAPC:'5001,500,500,500,500'}).iemAPCOK);assert(!iem({iemSA:'10,9,9,9,9'}).iemSAOK);assert(!iem({iemBC:'501,100,100,100,100'}).iemBCOK);assert(iem({iemLabel:false}).issues.some(x=>x.includes('a)–(m)')));assert(iem({iemFuture:false}).issues.some(x=>x.includes('1 July 2027')));assert.equal(rows[239][5],'Foods for Infants with Inborn Errors of Metabolism (IEM)');assert.equal(open[0][0],333);console.log('R597 Product 237 IEM whitelist, medical modification, approval, infant-FSMP microbiology and complete label controls passed; SKU HOLD.');

const fw=x=>calc('Fortified wine',{...sample,unit:'ml',protein:0,carb:8,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:18,sugar:6,added:0,sodium:5,kcal:120,sat:0,trans:0,animal:false,chol:0,serving:100,pack:750,fwBasis:true,fwRoute:'fortified',fwIdentity:true,fwFerment:7,fwWinePct:null,fwABV:15,fwDeclared:15.5,fwExtract:180,fwVolatile:1.2,fwHigher:4,fwAcid:10,fwMethanol:400,fwEsters:4,fwAldehydes:1,fwArsenic:.25,fwCadmium:.01,fwCopper:5,fwIron:5,fwLead:.2,fwOTA:20,fwGeneral:true,fwMicro:true,fwAddUsed:true,fwCaramel:'150c',fwCaramelLevel:50000,fwOtherAdd:true,fwCtr:true,fwPack:true,fwLabel:true,fwSulfite:true,fwFining:true,fwWarnings:true,fwNutrition:true,fwClaims:true,...x});let q598=fw({});for(const k of ['fwFermentOK','fwABVOK','fwToleranceOK','fwExtractOK','fwVolatileOK','fwHigherOK','fwAcidOK','fwMethanolOK','fwEstersOK','fwAldehydesOK','fwArsenicOK','fwCadmiumOK','fwCopperOK','fwIronOK','fwLeadOK','fwOTAOK','fwCaramelLevelOK'])assert(q598[k]);for(const [k,v] of [['fwFerment',6.999999],['fwExtract',180.000001],['fwVolatile',1.200001],['fwHigher',4.000001],['fwAcid',10.000001],['fwMethanol',400.000001],['fwEsters',4.000001],['fwAldehydes',1.000001],['fwArsenic',.250001],['fwCadmium',.010001],['fwCopper',5.000001],['fwIron',5.000001],['fwLead',.200001],['fwOTA',20.000001],['fwCaramelLevel',50000.000001]])assert(!fw({[k]:v})[k+'OK']);assert(!fw({fwABV:14.999999}).fwABVOK);assert(!fw({fwABV:15,fwDeclared:15.500001}).fwToleranceOK);let fwa=fw({fwRoute:'aromatized',fwWinePct:75,fwABV:14.5,fwDeclared:14.5});assert(fwa.fwWinePctOK&&fwa.fwABVOK);assert(!fw({fwRoute:'aromatized',fwWinePct:74.999999,fwABV:22.000001,fwDeclared:22}).fwWinePctOK);assert.equal(rows[240][5],'Fortified wine');assert.equal(open[0][0],333);console.log('R598 Product 238 fortified-wine identity, Table 2, additive and current label boundaries passed; SKU HOLD.');

const fd=x=>calc('Freeze dried prawns (Shrimps)',{...sample,unit:'g',protein:70,carb:5,fat:3,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:600,kcal:330,sat:1,trans:0,animal:true,chol:400,serving:20,pack:100,fdBasis:true,fdType:'pdc',fdSpecies:true,fdRaw:true,fdChlorine:5,fdMoisture:2,fdRehydration:300,fdSpoiled:0,fdDiscolour:3,fdBlack:0,fdBroken:2,fdLegs:0,fdForeign:0,fdClass:true,fdAPC:'10000,10000,10000,10000,10000',fdStaph:'100,100,100,100,100',fdEcoli:'20,20,20,20,20',fdSalmonella:true,fdVibrio:true,fdListeria:true,fdAddUsed:false,fdCtr:true,fdAllergen:true,fdNutrition:true,fdPack:true,fdLabel:true,fdClaims:true,...x});let q599=fd({});for(const k of ['fdChlorineOK','fdMoistureOK','fdRehydrationOK','fdSpoiledOK','fdDiscolourOK','fdBlackOK','fdBrokenOK','fdLegsOK','fdForeignOK','fdAPCOK','fdStaphOK','fdEcoliOK'])assert(q599[k]);for(const [k,v] of [['fdMoisture',2.000001],['fdRehydration',299.999999],['fdSpoiled',.000001],['fdDiscolour',3.000001],['fdBlack',.000001],['fdBroken',2.000001],['fdLegs',.000001],['fdForeign',.000001]])assert(!fd({[k]:v})[k+'OK']);assert(!fd({fdChlorine:4.999999}).fdChlorineOK);assert(!fd({fdAPC:'10001,10000,10000,10000,10000'}).fdAPCOK);assert(!fd({fdStaph:'101,100,100,100,100'}).fdStaphOK);assert(!fd({fdEcoli:'21,20,20,20,20'}).fdEcoliOK);assert(fd({fdClass:false}).issues.some(x=>x.includes('less than 2%')));assert.equal(rows[241][5],'Freeze dried prawns (Shrimps)');assert.equal(open[0][0],333);console.log('R599 Product 239 freeze-dried-prawn identity, composition, defects and microbiology boundaries passed; SKU HOLD.');

const sc=x=>calc('Fresh and Quick Frozen Raw Scallop Products',{...sample,unit:'g',protein:18,carb:4,fat:1,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:400,kcal:100,sat:0,trans:0,animal:true,chol:40,serving:100,pack:500,scBasis:true,scVariant:'added',scSpecies:true,scWhole:true,scNoAdd:false,scUptake:10,scDeclaredWater:10,scUptakeVerified:true,scPhosphate:true,scWaterSalt:true,scState:'frozen',scTemp:-18,scQuick:true,scDehydration:10,scSensory:true,scAPC:'100000,100000,1000000,100000,100000',scEcoli:'46,46,46,46,46',scSalmonella:true,scVibrio:true,scCtr:true,scAllergen:true,scNutrition:true,scPack:true,scLabel:true,scClaims:true,...x});let q600=sc({});for(const k of ['scWaterOK','scTempOK','scDehydrationOK','scAPCOK','scEcoliOK'])assert(q600[k]);assert(!sc({scUptake:10.000001}).scWaterOK);assert(!sc({scTemp:-17.999999}).scTempOK);assert(!sc({scDehydration:10.000001}).scDehydrationOK);assert(!sc({scAPC:'1000001,100000,100000,100000,100000'}).scAPCOK);assert(!sc({scAPC:'1000000,1000000,1000000,100000,100000'}).scAPCOK);assert(!sc({scEcoli:'47,46,46,46,46'}).scEcoliOK);let scf=sc({scVariant:'meat',scNoAdd:true,scUptake:null,scDeclaredWater:null,scUptakeVerified:false,scPhosphate:false,scWaterSalt:false,scState:'fresh',scTemp:4,scQuick:false});assert(scf.scTempOK&&!scf.missing.includes('measured and declared added-water values'));assert(!sc({scVariant:'meat',scNoAdd:true,scState:'fresh',scTemp:4.000001}).scTempOK);assert(sc({scVariant:'roe',scNoAdd:false}).issues.some(x=>x.includes('No-added-water')));assert.equal(rows[242][5],'Fresh and Quick Frozen Raw Scallop Products');assert.equal(open[0][0],333);console.log('R600 Product 240 scallop identity, added-water, temperature, defect and bivalve-microbiology boundaries passed; SKU HOLD.');

const fe=x=>calc('Fresh Eggs',{...sample,unit:'g',protein:13,carb:.7,fat:11,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:.7,added:0,sodium:140,kcal:145,sat:3,trans:0,animal:true,chol:370,serving:50,pack:300,feBasis:true,feSpecies:'chicken',feIdentity:true,feCollection:true,fePackGrade:true,feShell:true,feWater:72.8,feProtein:12.8,feFat:10.5,feCarb:.3,feAsh:.8,feStorage:'ambient',feTemp:25,feDays:14,feNoAdd:true,feMicroNA:true,feHygiene:true,feCtr:true,feAllergen:true,feNutrition:true,fePack:true,feLabel:true,feClaims:true,...x});let q601=fe({});for(const k of ['feWaterOK','feProteinOK','feFatOK','feCarbOK','feAshOK','feTempOK','feDaysOK'])assert(q601[k]);const es={chicken:[[72.8,75.6],[12.8,13.4],[10.5,11.8],[.3,1],[.8,1]],turkey:[[71.6,75.7],[12.6,13.6],[10.8,12.6],[.6,.8],[.7,.9]],guinea:[[71.3,74.1],[12.8,14.2],[11.2,12.8],[.7,.9],[.7,1.17]],quail:[[73.1,76.4],[12.5,13.4],[10.6,11.7],[.8,1],[1,1.2]],duck:[[68.2,71.4],[13.1,14.2],[13.8,15],[1.1,1.3],[.9,1]],goose:[[68.9,72.3],[13.4,14.3],[12.4,13.6],[1.1,1.3],[1,1.4]]};for(const [sp,z] of Object.entries(es)){const y=fe({feSpecies:sp,feWater:z[0][0],feProtein:z[1][1],feFat:z[2][0],feCarb:z[3][1],feAsh:z[4][0]});for(const k of ['feWaterOK','feProteinOK','feFatOK','feCarbOK','feAshOK'])assert(y[k],sp+' '+k);assert(!fe({feSpecies:sp,feWater:z[0][0]-.000001}).feWaterOK);}assert(!fe({feTemp:35.000001}).feTempOK);assert(!fe({feDays:14.000001}).feDaysOK);let fer=fe({feStorage:'refrigerated',feTemp:8,feDays:35});assert(fer.feTempOK&&fer.feDaysOK);assert(!fe({feStorage:'refrigerated',feTemp:1.999999,feDays:35}).feTempOK);assert(!fe({feStorage:'refrigerated',feTemp:8,feDays:35.000001}).feDaysOK);assert(fe({feNoAdd:false}).issues.some(x=>x.includes('no additives')));assert.equal(rows[243][5],'Fresh Eggs');assert.equal(open[0][0],333);console.log('R601 Product 241 fresh-egg identity, six-species composition, storage, additive and microbiology-NA boundaries passed; SKU HOLD.');

const bf=x=>calc('Fresh or Chilled Beef',{...sample,unit:'g',protein:21,carb:0,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:110,sat:1,trans:0,animal:true,chol:70,serving:100,pack:500,bfBasis:true,bfState:'chilled',bfAnimal:'cattle',bfPresentation:'cut',bfBoneless:true,bfIdentity:true,bfSlaughter:true,bfMoisture:68,bfProtein:17.5,bfFat:8,bfTemp:0,bfDays:4,bfNoAdd:true,bfAPC:'1000000,1000000,1000000,5000000,1000000',bfYM:'10000,10000,50000,10000,10000',bfEcoli:'100,100,1000,100,100',bfStaph:'100,100,1000,100,100',bfSalmonella:true,bfCtr:true,bfNutrition:true,bfPack:true,bfLabel:true,bfClaims:true,bfSourceNote:true,...x});let q602=bf({});for(const k of ['bfMoistureOK','bfProteinOK','bfFatOK','bfTempOK','bfDaysOK','bfAPCOK','bfYMOK','bfEcoliOK','bfStaphOK'])assert(q602[k],k);assert(!bf({bfMoisture:67.999999}).bfMoistureOK);assert(!bf({bfProtein:23.500001}).bfProteinOK);assert(!bf({bfFat:12.000001}).bfFatOK);assert(!bf({bfTemp:4.000001}).bfTempOK);assert(!bf({bfDays:4.000001}).bfDaysOK);assert(!bf({bfAPC:'5000001,1000000,1000000,1000000,1000000'}).bfAPCOK);assert(!bf({bfAPC:'5000000,5000000,5000000,5000000,1000000'}).bfAPCOK);assert(!bf({bfYM:'50001,10000,10000,10000,10000'}).bfYMOK);assert(!bf({bfEcoli:'1001,100,100,100,100'}).bfEcoliOK);assert(!bf({bfStaph:'1000,1000,1000,100,100'}).bfStaphOK);let bff=bf({bfState:'fresh',bfTemp:4,bfDays:null});assert(bff.bfTempOK&&!bff.missing.includes('days under normal chilling'));let bfnb=bf({bfPresentation:'offal',bfBoneless:false,bfMoisture:null,bfProtein:null,bfFat:null});assert(!bfnb.missing.includes('moisture % boneless meat'));assert(bf({bfNoAdd:false}).issues.some(x=>x.includes('no additives')));assert.equal(rows[244][5],'Fresh or Chilled Beef');assert.equal(open[0][0],333);console.log('R602 Product 242 Fresh or Chilled Beef identity, composition, cold-chain, additive and microbiology boundaries passed; SKU HOLD.');

const cv=x=>calc('Fresh or Chilled Chevon or Goat Meat',{...sample,unit:'g',protein:21,carb:0,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:110,sat:1,trans:0,animal:true,chol:70,serving:100,pack:500,cvBasis:true,cvState:'chilled',cvAnimal:'goat',cvPresentation:'cut',cvBoneless:true,cvIdentity:true,cvSlaughter:true,cvMoisture:74,cvProtein:20,cvFat:2,cvTemp:0,cvDays:4,cvNoAdd:true,cvAPC:'1000000,1000000,1000000,5000000,1000000',cvYM:'10000,10000,50000,10000,10000',cvEcoli:'100,100,1000,100,100',cvStaph:'100,100,1000,100,100',cvSalmonella:true,cvCtr:true,cvNutrition:true,cvPack:true,cvLabel:true,cvClaims:true,cvSourceNote:true,...x});let q603=cv({});for(const k of ['cvMoistureOK','cvProteinOK','cvFatOK','cvTempOK','cvDaysOK','cvAPCOK','cvYMOK','cvEcoliOK','cvStaphOK'])assert(q603[k],k);assert(!cv({cvMoisture:73.999999}).cvMoistureOK);assert(!cv({cvProtein:22.000001}).cvProteinOK);assert(!cv({cvFat:4.000001}).cvFatOK);assert(!cv({cvTemp:4.000001}).cvTempOK);assert(!cv({cvDays:4.000001}).cvDaysOK);assert(!cv({cvAPC:'5000001,1000000,1000000,1000000,1000000'}).cvAPCOK);assert(!cv({cvAPC:'5000000,5000000,5000000,5000000,1000000'}).cvAPCOK);assert(!cv({cvYM:'50001,10000,10000,10000,10000'}).cvYMOK);assert(!cv({cvEcoli:'1001,100,100,100,100'}).cvEcoliOK);assert(!cv({cvStaph:'1000,1000,1000,100,100'}).cvStaphOK);let cvf=cv({cvState:'fresh',cvTemp:4,cvDays:null});assert(cvf.cvTempOK&&!cvf.missing.includes('days under normal chilling'));let cvnb=cv({cvPresentation:'offal',cvBoneless:false,cvMoisture:null,cvProtein:null,cvFat:null});assert(!cvnb.missing.includes('moisture % boneless meat'));assert(cv({cvNoAdd:false}).issues.some(x=>x.includes('no additives')));assert.equal(rows[245][5],'Fresh or Chilled Chevon or Goat Meat');assert.equal(open[0][0],333);console.log('R603 Product 243 Fresh or Chilled Chevon or Goat Meat identity, composition, cold-chain, additive and microbiology boundaries passed; SKU HOLD.');

const mtn=x=>calc('Fresh or Chilled Mutton or Sheep Meat',{...sample,unit:'g',protein:21,carb:0,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:110,sat:1,trans:0,animal:true,chol:70,serving:100,pack:500,mtnBasis:true,mtnState:'chilled',mtnAnimal:'sheep',mtnPresentation:'cut',mtnBoneless:true,mtnIdentity:true,mtnSlaughter:true,mtnMoisture:68,mtnProtein:20,mtnFat:4,mtnTemp:0,mtnDays:4,mtnNoAdd:true,mtnAPC:'1000000,1000000,1000000,5000000,1000000',mtnYM:'10000,10000,50000,10000,10000',mtnEcoli:'100,100,1000,100,100',mtnStaph:'100,100,1000,100,100',mtnSalmonella:true,mtnCtr:true,mtnNutrition:true,mtnPack:true,mtnLabel:true,mtnClaims:true,mtnVet:true,mtnNoGM:true,mtnFeed:true,mtnSegregation:true,mtnImported:false,mtnImportCert:false,mtnSourceNote:true,...x});let q604=mtn({});for(const k of ['mtnMoistureOK','mtnProteinOK','mtnFatOK','mtnTempOK','mtnDaysOK','mtnAPCOK','mtnYMOK','mtnEcoliOK','mtnStaphOK'])assert(q604[k],k);assert(!mtn({mtnMoisture:67.999999}).mtnMoistureOK);assert(!mtn({mtnProtein:22.000001}).mtnProteinOK);assert(!mtn({mtnFat:10.000001}).mtnFatOK);assert(!mtn({mtnTemp:4.000001}).mtnTempOK);assert(!mtn({mtnDays:4.000001}).mtnDaysOK);assert(!mtn({mtnAPC:'5000001,1000000,1000000,1000000,1000000'}).mtnAPCOK);assert(!mtn({mtnAPC:'5000000,5000000,5000000,5000000,1000000'}).mtnAPCOK);assert(!mtn({mtnYM:'50001,10000,10000,10000,10000'}).mtnYMOK);assert(!mtn({mtnEcoli:'1001,100,100,100,100'}).mtnEcoliOK);assert(!mtn({mtnStaph:'1000,1000,1000,100,100'}).mtnStaphOK);let mtnf=mtn({mtnState:'fresh',mtnTemp:4,mtnDays:null});assert(mtnf.mtnTempOK&&!mtnf.missing.includes('days under normal chilling'));let mtnnb=mtn({mtnPresentation:'offal',mtnBoneless:false,mtnMoisture:null,mtnProtein:null,mtnFat:null});assert(!mtnnb.missing.includes('moisture % boneless meat'));assert(mtn({mtnNoAdd:false}).issues.some(x=>x.includes('no additives')));assert(mtn({mtnImported:true,mtnImportCert:false}).issues.some(x=>x.includes('market access')));assert.equal(rows[246][5],'Fresh or Chilled Mutton or Sheep Meat');assert.equal(open[0][0],333);console.log('R604 Product 244 Fresh or Chilled Mutton or Sheep Meat identity, composition, cold-chain, additive and microbiology boundaries passed; SKU HOLD.');

const pk=x=>calc('Fresh or Chilled Pork or Pig Meat',{...sample,unit:'g',protein:21,carb:0,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:110,sat:1,trans:0,animal:true,chol:70,serving:100,pack:500,pkBasis:true,pkState:'chilled',pkAnimal:'pig',pkPresentation:'cut',pkBoneless:true,pkIdentity:true,pkSlaughter:true,pkMoisture:70,pkProtein:20,pkFat:5,pkTemp:0,pkDays:4,pkNoAdd:true,pkAPC:'1000000,1000000,1000000,5000000,1000000',pkYM:'10000,10000,50000,10000,10000',pkEcoli:'100,100,1000,100,100',pkStaph:'100,100,1000,100,100',pkSalmonella:true,pkCtr:true,pkNutrition:true,pkPack:true,pkLabel:true,pkClaims:true,pkVet:true,pkNoGM:true,pkFeed:true,pkSegregation:true,pkImported:false,pkImportCert:false,pkSourceNote:true,...x});let q605=pk({});for(const k of ['pkMoistureOK','pkProteinOK','pkFatOK','pkTempOK','pkDaysOK','pkAPCOK','pkYMOK','pkEcoliOK','pkStaphOK'])assert(q605[k],k);assert(!pk({pkMoisture:69.999999}).pkMoistureOK);assert(!pk({pkProtein:22.000001}).pkProteinOK);assert(!pk({pkFat:6.000001}).pkFatOK);assert(!pk({pkTemp:4.000001}).pkTempOK);assert(!pk({pkDays:4.000001}).pkDaysOK);assert(!pk({pkAPC:'5000001,1000000,1000000,1000000,1000000'}).pkAPCOK);assert(!pk({pkAPC:'5000000,5000000,5000000,5000000,1000000'}).pkAPCOK);assert(!pk({pkYM:'50001,10000,10000,10000,10000'}).pkYMOK);assert(!pk({pkEcoli:'1001,100,100,100,100'}).pkEcoliOK);assert(!pk({pkStaph:'1000,1000,1000,100,100'}).pkStaphOK);let pkf=pk({pkState:'fresh',pkTemp:4,pkDays:null});assert(pkf.pkTempOK&&!pkf.missing.includes('days under normal chilling'));let pknb=pk({pkPresentation:'offal',pkBoneless:false,pkMoisture:null,pkProtein:null,pkFat:null});assert(!pknb.missing.includes('moisture % boneless meat'));assert(pk({pkNoAdd:false}).issues.some(x=>x.includes('no additives')));assert(pk({pkImported:true,pkImportCert:false}).issues.some(x=>x.includes('market access')));assert.equal(rows[247][5],'Fresh or Chilled Pork or Pig Meat');assert.equal(open[0][0],333);console.log('R605 Product 245 Fresh or Chilled Pork or Pig Meat identity, composition, cold-chain, additive and microbiology boundaries passed; SKU HOLD.');

const pl=x=>calc('Fresh or Chilled Poultry Meat',{...sample,unit:'g',protein:21,carb:0,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:110,sat:1,trans:0,animal:true,chol:70,serving:100,pack:500,plBasis:true,plState:'chilled',plAnimal:'chicken',plPresentation:'cut',plBoneless:true,plIdentity:true,plSlaughter:true,plMoisture:60,plProtein:19.5,plFat:3.5,plTemp:0,plDays:4,plNoAdd:true,plAPC:'1000000,1000000,1000000,5000000,1000000',plYM:'10000,10000,50000,10000,10000',plEcoli:'100,100,1000,100,100',plStaph:'100,100,1000,100,100',plSalmonella:true,plCtr:true,plNutrition:true,plPack:true,plLabel:true,plClaims:true,plVet:true,plNoGM:true,plFeed:true,plSegregation:true,plImported:false,plImportCert:false,plSourceNote:true,...x});let q606=pl({});for(const k of ['plMoistureOK','plProteinOK','plFatOK','plTempOK','plDaysOK','plAPCOK','plYMOK','plEcoliOK','plStaphOK'])assert(q606[k],k);assert(!pl({plMoisture:59.999999}).plMoistureOK);assert(!pl({plProtein:23.200001}).plProteinOK);assert(!pl({plFat:18.000001}).plFatOK);assert(!pl({plTemp:4.000001}).plTempOK);assert(!pl({plDays:4.000001}).plDaysOK);assert(!pl({plAPC:'5000001,1000000,1000000,1000000,1000000'}).plAPCOK);assert(!pl({plAPC:'5000000,5000000,5000000,5000000,1000000'}).plAPCOK);assert(!pl({plYM:'50001,10000,10000,10000,10000'}).plYMOK);assert(!pl({plEcoli:'1001,100,100,100,100'}).plEcoliOK);assert(!pl({plStaph:'1000,1000,1000,100,100'}).plStaphOK);let plf=pl({plState:'fresh',plTemp:4,plDays:null});assert(plf.plTempOK&&!plf.missing.includes('days under normal chilling'));let plnb=pl({plPresentation:'offal',plBoneless:false,plMoisture:null,plProtein:null,plFat:null});assert(!plnb.missing.includes('moisture % boneless meat'));assert(pl({plNoAdd:false}).issues.some(x=>x.includes('no additives')));assert(pl({plImported:true,plImportCert:false}).issues.some(x=>x.includes('market access')));assert.equal(rows[248][5],'Fresh or Chilled Poultry Meat');assert.equal(open[0][0],333);console.log('R606 Product 246 Fresh or Chilled Poultry Meat identity, composition, cold-chain, additive and microbiology boundaries passed; SKU HOLD.');

const rb=x=>calc('Fresh or Chilled Rabbit meat',{...sample,unit:'g',protein:21,carb:0,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:110,sat:1,trans:0,animal:true,chol:70,serving:100,pack:500,rbBasis:true,rbState:'chilled',rbAnimal:'rabbit',rbPresentation:'cut',rbIdentity:true,rbSlaughter:true,rbMoisture:72.5,rbProtein:20,rbFat:1,rbTemp:0,rbStore:3,rbDays:4,rbNoAdd:true,rbAPC:'1000000,1000000,1000000,5000000,1000000',rbYM:'10000,10000,50000,10000,10000',rbEcoli:'100,100,1000,100,100',rbStaph:'100,100,1000,100,100',rbSalmonella:true,rbCtr:true,rbNutrition:true,rbPack:true,rbLabel:true,rbClaims:true,rbVet:true,rbNoGM:true,rbFeed:true,rbSegregation:true,rbImported:false,rbImportCert:false,rbSourceNote:true,...x});let q607=rb({});for(const k of ['rbMoistureOK','rbProteinOK','rbFatOK','rbTempOK','rbDaysOK','rbAPCOK','rbYMOK','rbEcoliOK','rbStaphOK'])assert(q607[k],k);assert(!rb({rbMoisture:72.499999}).rbMoistureOK);assert(!rb({rbProtein:23.000001}).rbProteinOK);assert(!rb({rbFat:6.000001}).rbFatOK);assert(!rb({rbTemp:7.000001}).rbTempOK);assert(!rb({rbStore:2.999999}).rbStoreOK);assert(!rb({rbDays:4.000001}).rbDaysOK);assert(!rb({rbAPC:'5000001,1000000,1000000,1000000,1000000'}).rbAPCOK);assert(!rb({rbAPC:'5000000,5000000,5000000,5000000,1000000'}).rbAPCOK);assert(!rb({rbYM:'50001,10000,10000,10000,10000'}).rbYMOK);assert(!rb({rbEcoli:'1001,100,100,100,100'}).rbEcoliOK);assert(!rb({rbStaph:'1000,1000,1000,100,100'}).rbStaphOK);let rbf=rb({rbState:'fresh',rbTemp:null,rbStore:5,rbDays:4});assert(rbf.rbStoreOK&&rbf.rbDaysOK&&!rbf.missing.includes('chilled product temperature °C'));assert(rb({rbNoAdd:false}).issues.some(x=>x.includes('no additives')));assert(rb({rbImported:true,rbImportCert:false}).issues.some(x=>x.includes('market access')));assert.equal(rows[249][5],'Fresh or Chilled Rabbit meat');assert.equal(open[0][0],333);console.log('R607 Product 247 Fresh or Chilled Rabbit meat identity, composition, cold-chain, additive and microbiology boundaries passed; SKU HOLD.');

const frb=x=>calc('Frozen Beef',{...sample,unit:'g',protein:20,carb:0,fat:9,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:160,sat:4,trans:0,animal:true,chol:70,serving:100,pack:500,frbBasis:true,frbAnimal:'cattle',frbPresentation:'cut',frbBoneless:true,frbIdentity:true,frbSlaughter:true,frbMoisture:68,frbProtein:17.5,frbFat:8,frbTemp:-18,frbMonths:12,frbAddUsed:false,frbAdd:false,frbAPC:'100000,100000,5000000,100000,100000',frbYM:'1000,1000,10000,1000,1000',frbEcoli:'10,10,100,10,10',frbStaph:'10,10,100,10,10',frbSalmonella:true,frbVet:true,frbNoGM:true,frbFeed:true,frbSegregation:true,frbImported:false,frbImportCert:false,frbCtr:true,frbNutrition:true,frbPack:true,frbLabel:true,frbClaims:true,...x});let q608=frb({});for(const k of ['frbMoistureOK','frbProteinOK','frbFatOK','frbTempOK','frbMonthsOK','frbAPCOK','frbYMOK','frbEcoliOK','frbStaphOK'])assert(q608[k],k);assert(!frb({frbMoisture:67.999999}).frbMoistureOK);assert(!frb({frbProtein:23.500001}).frbProteinOK);assert(!frb({frbFat:12.000001}).frbFatOK);assert(frb({frbAnimal:'buffalo',frbFat:1}).frbFatOK);assert(!frb({frbAnimal:'buffalo',frbFat:3.000001}).frbFatOK);assert(frb({frbAnimal:'mithun',frbFat:.7}).frbFatOK);assert(!frb({frbTemp:-17.999999}).frbTempOK);assert(!frb({frbMonths:12.000001}).frbMonthsOK);assert(!frb({frbAPC:'5000001,100000,100000,100000,100000'}).frbAPCOK);assert(!frb({frbYM:'10001,1000,1000,1000,1000'}).frbYMOK);assert(!frb({frbEcoli:'101,10,10,10,10'}).frbEcoliOK);assert(!frb({frbStaph:'100,100,100,10,10'}).frbStaphOK);assert(frb({frbAddUsed:true,frbAdd:false}).issues.some(x=>x.includes('Appendix A')));assert(frb({frbImported:true,frbImportCert:false}).issues.some(x=>x.includes('market access')));assert.equal(rows[250][5],'Frozen Beef');assert.equal(open[0][0],333);console.log('R608 Product 248 frozen-beef identity, composition, cold-chain, additive and frozen-microbiology boundaries passed; SKU HOLD.');

const fcp=x=>calc('Frozen Cephalopods',{...sample,unit:'g',protein:16,carb:3,fat:1,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:200,kcal:85,sat:.2,trans:0,animal:true,chol:220,serving:100,pack:500,fcpBasis:true,fcpCategory:'squid',fcpFamily:'Loliginidae',fcpPresentation:'whole',fcpIdentity:true,fcpSound:true,fcpQuick:true,fcpTemp:-18,fcpChain:true,fcpGlazed:false,fcpGlazeWater:false,fcpRepacked:false,fcpRepackControl:false,fcpPackProtect:true,fcpAddUsed:false,fcpAdd:false,fcpAPC:'100000,100000,1000000,100000,100000',fcpEcoli:'20,20,20,20,20',fcpSalmonella:true,fcpVibrio:true,fcpCtr:true,fcpAllergen:true,fcpNutrition:true,fcpPack:true,fcpLabel:true,fcpClaims:true,...x});let q609=fcp({});assert(q609.fcpTempOK&&q609.fcpAPCOK&&q609.fcpEcoliOK);for(const [cat,fams] of Object.entries({squid:['Loliginidae','Onychoteuthidae','Ommastrephidae','Thysanoteuthidae'],cuttlefish:['Sepiidae','Sepiolidae'],octopus:['Octopodidae']}))for(const fam of fams)assert(!fcp({fcpCategory:cat,fcpFamily:fam}).issues.some(x=>x.includes('not permitted')));assert(fcp({fcpCategory:'squid',fcpFamily:'Sepiidae'}).issues.some(x=>x.includes('not permitted')));assert(!fcp({fcpTemp:-17.999999}).fcpTempOK);assert(!fcp({fcpAPC:'1000001,100000,100000,100000,100000'}).fcpAPCOK);assert(!fcp({fcpAPC:'1000000,1000000,1000000,100000,100000'}).fcpAPCOK);assert(!fcp({fcpEcoli:'20.000001,20,20,20,20'}).fcpEcoliOK);assert(fcp({fcpGlazed:true,fcpGlazeWater:false}).issues.some(x=>x.includes('Glazing water')));assert(fcp({fcpRepacked:true,fcpRepackControl:false}).issues.some(x=>x.includes('repacking')));assert(fcp({fcpAddUsed:true,fcpAdd:false}).issues.some(x=>x.includes('Appendix A')));assert.equal(rows[251][5],'Frozen Cephalopods');assert.equal(open[0][0],333);console.log('R609 Product 249 frozen-cephalopod family, freezing, glazing, additive and microbiology boundaries passed; SKU HOLD.');

const fcg=x=>calc('Frozen Chevon or Goat Meat',{...sample,unit:'g',protein:21,carb:0,fat:3,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:60,kcal:115,sat:1,trans:0,animal:true,chol:70,serving:100,pack:500,fcgBasis:true,fcgPresentation:'cut',fcgBoneless:true,fcgIdentity:true,fcgSlaughter:true,fcgMoisture:74,fcgProtein:20,fcgFat:2,fcgTemp:-18,fcgMonths:12,fcgAddUsed:false,fcgAdd:false,fcgAPC:'100000,100000,5000000,100000,100000',fcgYM:'1000,1000,10000,1000,1000',fcgEcoli:'10,10,100,10,10',fcgStaph:'10,10,100,10,10',fcgSalmonella:true,fcgVet:true,fcgNoGM:true,fcgSegregation:true,fcgImported:false,fcgImportCert:false,fcgCtr:true,fcgNutrition:true,fcgPack:true,fcgLabel:true,fcgClaims:true,...x});let q610=fcg({});for(const k of ['fcgMoistureOK','fcgProteinOK','fcgFatOK','fcgTempOK','fcgMonthsOK','fcgAPCOK','fcgYMOK','fcgEcoliOK','fcgStaphOK'])assert(q610[k],k);assert(!fcg({fcgMoisture:73.999999}).fcgMoistureOK);assert(!fcg({fcgProtein:22.000001}).fcgProteinOK);assert(!fcg({fcgFat:4.000001}).fcgFatOK);assert(!fcg({fcgTemp:-17.999999}).fcgTempOK);assert(!fcg({fcgMonths:12.000001}).fcgMonthsOK);assert(!fcg({fcgAPC:'5000001,100000,100000,100000,100000'}).fcgAPCOK);assert(!fcg({fcgYM:'10001,1000,1000,1000,1000'}).fcgYMOK);assert(!fcg({fcgEcoli:'101,10,10,10,10'}).fcgEcoliOK);assert(!fcg({fcgStaph:'100,100,100,10,10'}).fcgStaphOK);assert(fcg({fcgAddUsed:true,fcgAdd:false}).issues.some(x=>x.includes('Appendix A')));assert.equal(rows[252][5],'Frozen Chevon or Goat Meat');assert.equal(open[0][0],333);console.log('R610 Product 250 frozen-chevon identity, composition, cold-chain, additive and microbiology boundaries passed; SKU HOLD.');

const fcl=x=>calc('Frozen Clam meat',{...sample,unit:'g',protein:12,carb:5,fat:1,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:300,kcal:80,sat:.2,trans:0,animal:true,chol:50,serving:100,pack:500,fclBasis:true,fclSpecies:'meretrix',fclSpeciesText:'Meretrix species',fclType:'RFCM',fclProcess:'raw',fclProcessEvidence:true,fclIdentity:true,fclQuality:true,fclBroken:10,fclTemp:-18,fclChain:true,fclAddUsed:false,fclAdd:false,fclAPC:'100000,100000,1000000,100000,100000',fclStaph:'',fclEcoli:'46,46,46,46,46',fclSalmonella:true,fclVibrio:true,fclListeria:false,fclHarvest:true,fclCtr:true,fclAllergen:true,fclNutrition:true,fclPack:true,fclLabel:true,fclClaims:true,...x});let q611=fcl({});assert(q611.fclBrokenOK&&q611.fclTempOK&&q611.fclAPCOK&&q611.fclEcoliOK);assert(!fcl({fclBroken:10.000001}).fclBrokenOK);assert(!fcl({fclTemp:-17.999999}).fclTempOK);assert(!fcl({fclAPC:'1000001,100000,100000,100000,100000'}).fclAPCOK);assert(!fcl({fclEcoli:'46.000001,46,46,46,46'}).fclEcoliOK);let hs=fcl({fclProcess:'heatshucked',fclType:'RFCM',fclStaph:'100,100,1000,100,100',fclEcoli:'1,1,10,1,1',fclListeria:true});assert(hs.fclStaphOK&&hs.fclEcoliOK);assert(!fcl({fclProcess:'heatshucked',fclType:'CFCM',fclStaph:'100,100,100,100,100',fclEcoli:'1,1,1,1,1',fclListeria:true}).issues.every(x=>!x.includes('not treated as cooked')));assert(!fcl({fclProcess:'heatshucked',fclType:'RFCM',fclStaph:'1001,100,100,100,100',fclEcoli:'1,1,1,1,1',fclListeria:true}).fclStaphOK);assert(!fcl({fclProcess:'heatshucked',fclType:'RFCM',fclStaph:'100,100,100,100,100',fclEcoli:'11,1,1,1,1',fclListeria:true}).fclEcoliOK);assert.equal(rows[253][5],'Frozen Clam meat');assert.equal(open[0][0],333);console.log('R611 Product 251 frozen-clam species, RFCM/CFCM, hot-water, broken-meat and dual-microbiology boundaries passed; SKU HOLD.');

const fcv=x=>calc('Frozen Curried Vegetables/Ready-to-Eat Vegetables',{...sample,unit:'g',protein:5,carb:18,fat:6,fibre:4,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:4,added:0,sodium:400,kcal:150,sat:1,trans:0,animal:false,chol:0,serving:100,pack:300,fcvBasis:true,fcvIdentity:true,fcvIngredients:true,fcvThermal:true,fcvTemp:-18,fcvChain:true,fcvAddUsed:true,fcvAddEntries:'aspartame:1000,benzoates:1000,tartaric:GMP,chlorophyll_copper:100,caramel_iii:50000,curcumin:GMP,datem:2500,edta:250,neotame:33,phosphates:2200,saccharins:160,sorbates:1000,sucralose:150,steviol:40',fcvAddEvidence:true,fcvAPC:'40000,40000,500000,40000,40000',fcvYM:'100,100,1000,100,100',fcvEntero:'100,100,300,100,100',fcvStaph:'20,20,100,20,20',fcvSalmonella:true,fcvListeria:true,fcvSTEC:true,fcvVibrio:true,fcvCtr:true,fcvAllergen:true,fcvNutrition:true,fcvPack:true,fcvLabel:true,fcvClaims:true,...x});let q612=fcv({});assert(q612.fcvTempOK&&q612.fcvAddOK&&q612.fcvAPCOK&&q612.fcvYMOK&&q612.fcvEnteroOK&&q612.fcvStaphOK);assert(!fcv({fcvTemp:-17.999999}).fcvTempOK);for(const [k,m] of Object.entries({aspartame:1000,benzoates:1000,chlorophyll_copper:100,caramel_iii:50000,datem:2500,edta:250,neotame:33,phosphates:2200,saccharins:160,sorbates:1000,sucralose:150,steviol:40}))assert(!fcv({fcvAddEntries:k+':'+(m+.000001)}).fcvAddOK,k);assert(!fcv({fcvAddEntries:'curcumin:1'}).fcvAddOK);assert(!fcv({fcvAddEntries:'unknown:1'}).fcvAddOK);assert(!fcv({fcvAPC:'500001,40000,40000,40000,40000'}).fcvAPCOK);assert(!fcv({fcvYM:'1000,1000,100,100,100'}).fcvYMOK);assert(!fcv({fcvEntero:'301,100,100,100,100'}).fcvEnteroOK);assert(!fcv({fcvStaph:'100,100,20,20,20'}).fcvStaphOK);assert.equal(rows[254][5],'Frozen Curried Vegetables/Ready-to-Eat Vegetables');assert.equal(open[0][0],333);console.log('R612 Product 252 frozen-curried identity, −18°C, 14-additive and eight-microbiology boundaries passed; SKU HOLD.');

const fd17=x=>calc("Frozen Desserts or Confections with Added Vegetable Oil/ Fat or Vegetable Protein, or both [FCS 01.7]",{...sample,unit:'g',protein:4,carb:30,fat:10,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:20,added:15,sodium:80,kcal:226,sat:6,trans:0,animal:false,chol:0,serving:100,pack:500,fd17Basis:true,fd17Class:'full',fd17Dried:false,fd17Identity:true,fd17MP:37,fd17Pasteurised:true,fd17Ingredients:true,fd17Solids:36,fd17Weight:525,fd17Fat:10,fd17Protein:3.5,fd17Moisture:null,fd17FrozenOnly:true,fd17AddUsed:false,fd17AddEntries:'',fd17AddEvidence:false,fd17APC:'100000,100000,200000,100000,100000',fd17Coliform:'10,10,100,10,10',fd17Staph:'10,10,100,10,10',fd17Ecoli:true,fd17Salmonella:true,fd17Listeria:true,fd17HeldLabelUsed:false,fd17HeldLabelEvidence:false,fd17Ctr:true,fd17Allergen:true,fd17Nutrition:true,fd17Pack:true,fd17Label:true,fd17Claims:true,...x});let q613=fd17({});for(const k of ['fd17MPOK','fd17SolidsOK','fd17WeightOK','fd17FatOK','fd17ProteinOK','fd17APCOK','fd17ColiformOK','fd17StaphOK'])assert(q613[k],k);assert(!fd17({fd17MP:37.000001}).fd17MPOK);assert(!fd17({fd17Solids:35.999999}).fd17SolidsOK);assert(!fd17({fd17Weight:524.999999}).fd17WeightOK);let med613=fd17({fd17Class:'medium',fd17Solids:30,fd17Weight:475,fd17Fat:2.500001,fd17Protein:3.5});assert(med613.fd17FatOK);assert(!fd17({fd17Class:'medium',fd17Solids:30,fd17Weight:475,fd17Fat:2.5,fd17Protein:3.5}).fd17FatOK);assert(!fd17({fd17Class:'medium',fd17Solids:30,fd17Weight:475,fd17Fat:10,fd17Protein:3.5}).fd17FatOK);assert(fd17({fd17Class:'low',fd17Solids:26,fd17Weight:475,fd17Fat:2.5,fd17Protein:3}).fd17FatOK);assert(!fd17({fd17Dried:true,fd17Moisture:4.000001}).fd17MoistureOK);assert(!fd17({fd17APC:'200001,100000,100000,100000,100000'}).fd17APCOK);assert(!fd17({fd17Staph:'100,100,100,10,10'}).fd17StaphOK);assert(fd17({fd17AddUsed:true,fd17AddEntries:'steviol:330',fd17AddEvidence:true}).fd17AddOK);assert(!fd17({fd17AddUsed:true,fd17AddEntries:'benzoates:300.000001',fd17AddEvidence:true}).fd17AddOK);assert(fd17({fd17HeldLabelUsed:true,fd17HeldLabelEvidence:false}).issues.some(x=>x.includes('remains held')));assert.equal(rows[255][5],"Frozen Desserts or Confections with Added Vegetable Oil/ Fat or Vegetable Protein, or both");assert.equal(open[0][0],333);console.log('R613 Product 253 frozen-dessert FCS 01.7 identity, composition, additive-route and microbiology boundaries passed; SKU HOLD.');

const fd24=x=>calc("Frozen Desserts or Confections with Added Vegetable Oil/ Fat or Vegetable Protein, or both [FCS 02.4]",{...sample,unit:'g',protein:4,carb:30,fat:10,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:20,added:15,sodium:80,kcal:226,sat:6,trans:0,animal:false,chol:0,serving:100,pack:500,fd24Basis:true,fd24Class:'full',fd24Dried:false,fd24Identity:true,fd24MP:37,fd24Pasteurised:true,fd24Ingredients:true,fd24Solids:36,fd24Weight:525,fd24Fat:10,fd24Protein:3.5,fd24Moisture:null,fd24FrozenOnly:true,fd24AddUsed:false,fd24AddEntries:'',fd24AddEvidence:false,fd24APC:'100000,100000,200000,100000,100000',fd24Coliform:'10,10,100,10,10',fd24Staph:'10,10,100,10,10',fd24Ecoli:true,fd24Salmonella:true,fd24Listeria:true,fd24HeldLabelUsed:false,fd24HeldLabelEvidence:false,fd24Ctr:true,fd24Allergen:true,fd24Nutrition:true,fd24Pack:true,fd24Label:true,fd24Claims:true,...x});let q614=fd24({});for(const k of ['fd24MPOK','fd24SolidsOK','fd24WeightOK','fd24FatOK','fd24ProteinOK','fd24APCOK','fd24ColiformOK','fd24StaphOK'])assert(q614[k],k);assert(!fd24({fd24MP:37.000001}).fd24MPOK);assert(!fd24({fd24Solids:35.999999}).fd24SolidsOK);assert(!fd24({fd24Weight:524.999999}).fd24WeightOK);let med614=fd24({fd24Class:'medium',fd24Solids:30,fd24Weight:475,fd24Fat:2.500001,fd24Protein:3.5});assert(med614.fd24FatOK);assert(!fd24({fd24Class:'medium',fd24Solids:30,fd24Weight:475,fd24Fat:2.5,fd24Protein:3.5}).fd24FatOK);assert(!fd24({fd24Class:'medium',fd24Solids:30,fd24Weight:475,fd24Fat:10,fd24Protein:3.5}).fd24FatOK);assert(fd24({fd24Class:'low',fd24Solids:26,fd24Weight:475,fd24Fat:2.5,fd24Protein:3}).fd24FatOK);assert(!fd24({fd24Dried:true,fd24Moisture:4.000001}).fd24MoistureOK);assert(!fd24({fd24APC:'200001,100000,100000,100000,100000'}).fd24APCOK);assert(!fd24({fd24Staph:'100,100,100,10,10'}).fd24StaphOK);assert(fd24({fd24AddUsed:true,fd24AddEntries:'benzoates:1000',fd24AddEvidence:true}).fd24AddOK);assert(!fd24({fd24AddUsed:true,fd24AddEntries:'benzoates:1000.000001',fd24AddEvidence:true}).fd24AddOK);assert(!fd24({fd24AddUsed:true,fd24AddEntries:'steviol:330',fd24AddEvidence:true}).fd24AddOK);assert(fd24({fd24HeldLabelUsed:true,fd24HeldLabelEvidence:false}).issues.some(x=>x.includes('remains held')));assert.equal(rows[256][5],"Frozen Desserts or Confections with Added Vegetable Oil/ Fat or Vegetable Protein, or both");assert.equal(open[0][0],333);console.log('R614 Product 254 frozen-dessert FCS 02.4 identity, composition, additive-route and microbiology boundaries passed; SKU HOLD.');

const fegp=x=>calc('Frozen Egg Products',{...sample,unit:'g',protein:10.5,carb:1,fat:9.8,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:140,kcal:134,sat:3,trans:0,animal:true,chol:370,serving:100,pack:500,fegpBasis:true,fegpForm:'whole',fegpIdentity:true,fegpPastTemp:61,fegpPastTime:5,fegpTemp:-23.3,fegpSolids:22,fegpFat:9.8,fegpProtein:10.5,fegpParticles:true,fegpExtraneous:100,fegpPH:7,fegpBHB:10,fegpLactic:1000,fegpSuccinic:25,fegpAddUsed:false,fegpAddEntries:'',fegpAddEvidence:false,fegpAPC:'10000,10000,100000,10000,10000',fegpEntero:'10,10,100,10,10',fegpSalmonella:true,fegpListeria:'100,100,100,100,100',fegpCtr:true,fegpAllergen:true,fegpNutrition:true,fegpPack:true,fegpLabel:true,fegpClaims:true,...x});let q615=fegp({});for(const k of ['fegpPastTempOK','fegpPastTimeOK','fegpTempOK','fegpSolidsOK','fegpFatOK','fegpProteinOK','fegpExtraneousOK','fegpPHOK','fegpBHBOK','fegpLacticOK','fegpSuccinicOK','fegpAPCOK','fegpEnteroOK','fegpListeriaOK'])assert(q615[k],k);assert(!fegp({fegpPastTemp:60.999999}).fegpPastTempOK);assert(!fegp({fegpPastTemp:63.000001}).fegpPastTempOK);assert(!fegp({fegpPastTime:4.999999}).fegpPastTimeOK);assert(!fegp({fegpTemp:-23.299999}).fegpTempOK);assert(!fegp({fegpTemp:-40.000001}).fegpTempOK);for(const [f,s,fa,pr,ph] of [['white',10.5,.05,10,8.5],['yolk',40,25,15,5.9],['whole',22,9.8,10.5,7]]){let z=fegp({fegpForm:f,fegpSolids:s,fegpFat:fa,fegpProtein:pr,fegpPH:ph});assert(z.fegpSolidsOK&&z.fegpFatOK&&z.fegpProteinOK&&z.fegpPHOK);assert(!fegp({fegpForm:f,fegpSolids:s-.000001,fegpFat:fa,fegpProtein:pr,fegpPH:ph}).fegpSolidsOK);}assert(!fegp({fegpExtraneous:100.000001}).fegpExtraneousOK);assert(!fegp({fegpLactic:1000.000001}).fegpLacticOK);assert(!fegp({fegpAPC:'100001,10000,10000,10000,10000'}).fegpAPCOK);assert(!fegp({fegpListeria:'100.000001,100,100,100,100'}).fegpListeriaOK);assert(!fegp({fegpAddUsed:true,fegpAddEntries:'phosphates:1290.000001',fegpAddEvidence:true}).fegpAddOK);assert(fegp({fegpAddUsed:true,fegpAddEntries:'phosphates:1290,citric_acid:GMP',fegpAddEvidence:true}).fegpAddOK);assert.equal(rows[257][5],'Frozen Egg Products');assert.equal(open[0][0],333);console.log('R615 Product 255 frozen-egg form, pasteurisation, frozen-chain, composition, additive and microbiology boundaries passed; SKU HOLD.');

const ffin=x=>calc("Frozen finfish",{...sample,unit:'g',protein:20,carb:0,fat:5,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:80,kcal:125,sat:1,trans:0,animal:true,chol:50,serving:100,pack:500,ffinBasis:true,ffinSpecies:'Example fish / Genus species',ffinIdentity:true,ffinPresentation:'eviscerated',ffinSound:true,ffinTemp:-18,ffinChain:true,ffinProtection:true,ffinRepacked:false,ffinRefrozen:false,ffinGlazed:true,ffinGlazeEvidence:true,ffinHistRoute:'listed',ffinRawHist:100,ffinHist:'100,100,100,100,100,100,100,200,200',ffinAddUsed:false,ffinAdd:false,ffinAPC:'500000,500000,500000,10000000,10000000',ffinEcoli:'11,11,11,500,500',ffinSalmonella:true,ffinVibrio:true,ffinQuality:true,ffinCtr:true,ffinAllergen:true,ffinNutrition:true,ffinPack:true,ffinLabel:true,ffinClaims:true,...x});let q616=ffin({});for(const k of ['ffinTempOK','ffinRawHistOK','ffinHistOK','ffinAPCOK','ffinEcoliOK'])assert(q616[k],k);assert(!ffin({ffinTemp:-17.999999}).ffinTempOK);assert(!ffin({ffinRawHist:100.000001}).ffinRawHistOK);assert(!ffin({ffinHist:'100,100,100,100,100,100,200,200,200'}).ffinHistOK);assert(!ffin({ffinHist:'100,100,100,100,100,100,100,100,200.000001'}).ffinHistOK);assert(!ffin({ffinAPC:'500001,500001,500001,500001,500000'}).ffinAPCOK);assert(!ffin({ffinEcoli:'501,11,11,11,11'}).ffinEcoliOK);assert(ffin({ffinRepacked:true,ffinRefrozen:false}).issues.some(x=>x.includes('re-freezing')));assert(ffin({ffinGlazed:true,ffinGlazeEvidence:false}).issues.some(x=>x.includes('Glazing')));assert.equal(rows[258][5],"Frozen finfish");assert.equal(open[0][0],333);console.log('R616 Product 256 Frozen finfish identity, freezing, histamine and microbiology boundaries passed; SKU HOLD.');

const ffil=x=>calc("Frozen fish fillets",{...sample,unit:'g',protein:20,carb:0,fat:5,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:80,kcal:125,sat:1,trans:0,animal:true,chol:50,serving:100,pack:500,ffilBasis:true,ffilSpecies:'Example fish / Genus species',ffilIdentity:true,ffilCut:true,ffilBoneless:false,ffilBoneEvidence:false,ffilSound:true,ffilTemp:-18,ffilChain:true,ffilProtection:true,ffilRepacked:false,ffilRefrozen:false,ffilGlazed:true,ffilGlazeEvidence:true,ffilHistRoute:'listed',ffilRawHist:100,ffilHist:'100,100,100,100,100,100,100,200,200',ffilAddUsed:false,ffilAdd:false,ffilAPC:'500000,500000,500000,10000000,10000000',ffilEcoli:'11,11,11,500,500',ffilSalmonella:true,ffilVibrio:true,ffilQuality:true,ffilCtr:true,ffilAllergen:true,ffilNutrition:true,ffilPack:true,ffilLabel:true,ffilClaims:true,...x});let q617=ffil({});for(const k of ['ffilTempOK','ffilRawHistOK','ffilHistOK','ffilAPCOK','ffilEcoliOK'])assert(q617[k],k);assert(!ffil({ffilTemp:-17.999999}).ffilTempOK);assert(!ffil({ffilRawHist:100.000001}).ffilRawHistOK);assert(!ffil({ffilHist:'100,100,100,100,100,100,200,200,200'}).ffilHistOK);assert(!ffil({ffilHist:'100,100,100,100,100,100,100,100,200.000001'}).ffilHistOK);assert(!ffil({ffilAPC:'500001,500001,500001,500001,500000'}).ffilAPCOK);assert(!ffil({ffilEcoli:'501,11,11,11,11'}).ffilEcoliOK);assert(ffil({ffilRepacked:true,ffilRefrozen:false}).issues.some(x=>x.includes('re-freezing')));assert(ffil({ffilGlazed:true,ffilGlazeEvidence:false}).issues.some(x=>x.includes('Glazing')));assert.equal(rows[259][5],"Frozen fish fillets");assert.equal(open[0][0],333);console.log('R617 Product 257 Frozen fish fillets identity, freezing, histamine and microbiology boundaries passed; SKU HOLD.');

const flob=x=>calc('Frozen Lobsters',{...sample,unit:'g',protein:19,carb:0,fat:1,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:400,kcal:85,sat:0,trans:0,animal:true,chol:140,serving:100,pack:500,flobBasis:true,flobSpecies:'homarus',flobSpeciesText:'Homarus species',flobNoMix:true,flobState:'raw',flobIdentity:true,flobCook:false,flobTemp:-18,flobChain:true,flobProtection:true,flobGlazed:true,flobGlazeEvidence:true,flobAddUsed:false,flobAdd:false,flobAPC:'1000000,1000000,1000000,10000000,10000000',flobStaph:'',flobEcoli:'11,11,11,500,500',flobSalmonella:true,flobVibrio:true,flobListeria:false,flobQuality:true,flobCtr:true,flobAllergen:true,flobNutrition:true,flobPack:true,flobLabel:true,flobClaims:true,...x});let q618=flob({});assert(q618.flobTempOK&&q618.flobAPCOK&&q618.flobEcoliOK);assert(!flob({flobTemp:-17.999999}).flobTempOK);assert(flob({flobNoMix:false}).issues.some(x=>x.includes('Mixtures')));assert(!flob({flobAPC:'1000001,1000001,1000001,1000001,1000000'}).flobAPCOK);let cooked618=flob({flobState:'cooked',flobCook:true,flobAPC:'100000,100000,100000,1000000,1000000',flobStaph:'100,100,100,1000,1000',flobEcoli:'1,1,1,10,10',flobListeria:true});assert(cooked618.flobAPCOK&&cooked618.flobStaphOK&&cooked618.flobEcoliOK);assert(!flob({flobState:'cooked',flobCook:true,flobAPC:'100001,100001,100001,100000,100000',flobStaph:'100,100,100,100,100',flobEcoli:'1,1,1,1,1',flobListeria:true}).flobAPCOK);assert(flob({flobState:'cooked',flobCook:false}).issues.some(x=>x.includes('6-log')));assert.equal(rows[260][5],'Frozen Lobsters');assert.equal(open[0][0],333);console.log('R618 Product 258 Frozen Lobsters identity, raw/cooked microbiology and freezing boundaries passed; SKU HOLD.');

const fmf=x=>calc('Frozen Minced Fish Meat',{...sample,unit:'g',protein:18,carb:0,fat:4,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:90,kcal:110,sat:1,trans:0,animal:true,chol:50,serving:100,pack:500,fmfBasis:true,fmfSpecies:'Example fish / Genus species',fmfRaw:true,fmfPrep:true,fmfHold:5,fmfWashTemp:5,fmfChlorine:5,fmfSeparation:true,fmfFreeze:-30,fmfWrap:true,fmfStore:-23,fmfStoreEvidence:true,fmfQuality:true,fmfBone:1,fmfAddUsed:true,fmfAddEntries:'chlorophyll_copper:40,phosphates:2200,ponceau_4r:100,sunset_yellow:100,agar:GMP,xanthan:GMP',fmfAddEvidence:true,fmfAPC:'500000,500000,500000,10000000,10000000',fmfEcoli:'11,11,11,500,500',fmfSalmonella:true,fmfVibrio:true,fmfCtr:true,fmfAllergen:true,fmfNutrition:true,fmfPack:true,fmfLabel:true,fmfClaims:true,...x});let q619=fmf({});for(const k of ['fmfHoldOK','fmfWashTempOK','fmfChlorineOK','fmfFreezeOK','fmfStoreOK','fmfBoneOK','fmfAddOK','fmfAPCOK','fmfEcoliOK'])assert(q619[k],k);for(const [k,v] of [['fmfHold',5.000001],['fmfWashTemp',5.000001],['fmfFreeze',-29.999999],['fmfStore',-22.999999],['fmfBone',1.000001]])assert(!fmf({[k]:v})[k+'OK'],k);assert(!fmf({fmfChlorine:5.000001}).fmfChlorineOK);assert(!fmf({fmfAddEntries:'phosphates:2200.000001'}).fmfAddOK);assert(!fmf({fmfAddEntries:'agar:1'}).fmfAddOK);assert(!fmf({fmfAPC:'10000001,500000,500000,500000,500000'}).fmfAPCOK);assert(!fmf({fmfEcoli:'501,11,11,11,11'}).fmfEcoliOK);assert.equal(rows[261][5],'Frozen Minced Fish Meat');assert.equal(open[0][0],333);console.log('R619 Product 259 frozen-minced-fish process, bone, additive and microbiology boundaries passed; SKU HOLD.');

const fmtn=x=>calc('Frozen Mutton or Sheep Meat',{...sample,unit:'g',protein:21,carb:0,fat:4,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:70,kcal:150,sat:3,trans:0,animal:true,chol:70,serving:100,pack:500,fmtnBasis:true,fmtnAnimal:true,fmtnPresentation:'cut',fmtnBoneless:true,fmtnIdentity:true,fmtnSlaughter:true,fmtnMoisture:68,fmtnProtein:20,fmtnFat:4,fmtnTemp:-18,fmtnMonths:12,fmtnAddUsed:false,fmtnAdd:false,fmtnAPC:'100000,100000,5000000,100000,100000',fmtnYM:'1000,1000,10000,1000,1000',fmtnEcoli:'10,10,100,10,10',fmtnStaph:'10,10,100,10,10',fmtnSalmonella:true,fmtnVet:true,fmtnNoGM:true,fmtnSegregation:true,fmtnImported:false,fmtnImportCert:false,fmtnCtr:true,fmtnNutrition:true,fmtnPack:true,fmtnLabel:true,fmtnClaims:true,...x});let q620=fmtn({});for(const k of ['fmtnMoistureOK','fmtnProteinOK','fmtnFatOK','fmtnTempOK','fmtnMonthsOK','fmtnAPCOK','fmtnYMOK','fmtnEcoliOK','fmtnStaphOK'])assert(q620[k],k);assert(!fmtn({fmtnMoisture:72.000001}).fmtnMoistureOK);assert(!fmtn({fmtnProtein:19.999999}).fmtnProteinOK);assert(!fmtn({fmtnFat:10.000001}).fmtnFatOK);assert(!fmtn({fmtnTemp:-17.999999}).fmtnTempOK);assert(!fmtn({fmtnMonths:12.000001}).fmtnMonthsOK);assert(!fmtn({fmtnAPC:'5000001,100000,100000,100000,100000'}).fmtnAPCOK);assert(!fmtn({fmtnYM:'10001,1000,1000,1000,1000'}).fmtnYMOK);assert(!fmtn({fmtnEcoli:'101,10,10,10,10'}).fmtnEcoliOK);assert(!fmtn({fmtnStaph:'101,10,10,10,10'}).fmtnStaphOK);assert(fmtn({fmtnImported:true,fmtnImportCert:false}).issues.some(x=>x.includes('certification')));assert.equal(rows[262][5],'Frozen Mutton or Sheep Meat');assert.equal(open[0][0],333);console.log('R620 Product 260 Frozen Mutton or Sheep Meat composition, frozen-chain and microbiology boundaries passed; SKU HOLD.');

const fpk=x=>calc('Frozen Pork or Pig Meat',{...sample,unit:'g',protein:21,carb:0,fat:5,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:70,kcal:150,sat:3,trans:0,animal:true,chol:70,serving:100,pack:500,fpkBasis:true,fpkAnimal:true,fpkPresentation:'cut',fpkBoneless:true,fpkIdentity:true,fpkSlaughter:true,fpkMoisture:70,fpkProtein:20,fpkFat:5,fpkTemp:-18,fpkMonths:10,fpkAddUsed:false,fpkAdd:false,fpkAPC:'100000,100000,5000000,100000,100000',fpkYM:'1000,1000,10000,1000,1000',fpkEcoli:'10,10,100,10,10',fpkStaph:'10,10,100,10,10',fpkSalmonella:true,fpkVet:true,fpkNoGM:true,fpkSegregation:true,fpkImported:false,fpkImportCert:false,fpkCtr:true,fpkNutrition:true,fpkPack:true,fpkLabel:true,fpkClaims:true,...x});let q621=fpk({});for(const k of ['fpkMoistureOK','fpkProteinOK','fpkFatOK','fpkTempOK','fpkMonthsOK','fpkAPCOK','fpkYMOK','fpkEcoliOK','fpkStaphOK'])assert(q621[k],k);assert(!fpk({fpkMoisture:72.000001}).fpkMoistureOK);assert(!fpk({fpkProtein:19.999999}).fpkProteinOK);assert(!fpk({fpkFat:6.000001}).fpkFatOK);assert(!fpk({fpkTemp:-17.999999}).fpkTempOK);assert(!fpk({fpkMonths:10.000001}).fpkMonthsOK);assert(!fpk({fpkAPC:'5000001,100000,100000,100000,100000'}).fpkAPCOK);assert(!fpk({fpkYM:'10001,1000,1000,1000,1000'}).fpkYMOK);assert(!fpk({fpkEcoli:'101,10,10,10,10'}).fpkEcoliOK);assert(!fpk({fpkStaph:'101,10,10,10,10'}).fpkStaphOK);assert(fpk({fpkImported:true,fpkImportCert:false}).issues.some(x=>x.includes('certification')));assert.equal(rows[263][5],'Frozen Pork or Pig Meat');assert.equal(open[0][0],333);console.log('R621 Product 261 Frozen Pork or Pig Meat composition, frozen-chain and microbiology boundaries passed; SKU HOLD.');

const fplt=x=>calc('Frozen Poultry Meat',{...sample,unit:'g',protein:21,carb:0,fat:3.5,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:70,kcal:150,sat:3,trans:0,animal:true,chol:70,serving:100,pack:500,fpltBasis:true,fpltAnimal:'chicken',fpltPresentation:'cut',fpltBoneless:true,fpltIdentity:true,fpltSlaughter:true,fpltMoisture:60,fpltProtein:19.5,fpltFat:3.5,fpltTemp:-18,fpltMonths:12,fpltAddUsed:false,fpltAdd:false,fpltAPC:'100000,100000,5000000,100000,100000',fpltYM:'1000,1000,10000,1000,1000',fpltEcoli:'10,10,100,10,10',fpltStaph:'10,10,100,10,10',fpltSalmonella:true,fpltVet:true,fpltNoGM:true,fpltSegregation:true,fpltImported:false,fpltImportCert:false,fpltCtr:true,fpltNutrition:true,fpltPack:true,fpltLabel:true,fpltClaims:true,...x});let q622=fplt({});for(const k of ['fpltMoistureOK','fpltProteinOK','fpltFatOK','fpltTempOK','fpltMonthsOK','fpltAPCOK','fpltYMOK','fpltEcoliOK','fpltStaphOK'])assert(q622[k],k);assert(!fplt({fpltMoisture:74.860001}).fpltMoistureOK);assert(!fplt({fpltProtein:19.499999}).fpltProteinOK);assert(!fplt({fpltFat:18.000001}).fpltFatOK);assert(!fplt({fpltTemp:-17.999999}).fpltTempOK);assert(!fplt({fpltMonths:12.000001}).fpltMonthsOK);assert(!fplt({fpltAPC:'5000001,100000,100000,100000,100000'}).fpltAPCOK);assert(!fplt({fpltYM:'10001,1000,1000,1000,1000'}).fpltYMOK);assert(!fplt({fpltEcoli:'101,10,10,10,10'}).fpltEcoliOK);assert(!fplt({fpltStaph:'101,10,10,10,10'}).fpltStaphOK);assert(fplt({fpltImported:true,fpltImportCert:false}).issues.some(x=>x.includes('certification')));assert.equal(rows[264][5],'Frozen Poultry Meat');assert.equal(open[0][0],333);console.log('R622 Product 262 Frozen Poultry Meat composition, frozen-chain and microbiology boundaries passed; SKU HOLD.');

const frab=x=>calc('Frozen Rabbit meat',{...sample,unit:'g',protein:21,carb:0,fat:1,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:70,kcal:150,sat:3,trans:0,animal:true,chol:70,serving:100,pack:500,frabBasis:true,frabAnimal:true,frabPresentation:'cut',frabIdentity:true,frabSlaughter:true,frabMoisture:72.5,frabProtein:20,frabFat:1,frabTemp:-18,frabMonths:10,frabAddUsed:false,frabAdd:false,frabAPC:'100000,100000,5000000,100000,100000',frabYM:'1000,1000,10000,1000,1000',frabEcoli:'10,10,100,10,10',frabStaph:'10,10,100,10,10',frabSalmonella:true,frabVet:true,frabNoGM:true,frabSegregation:true,frabImported:false,frabImportCert:false,frabCtr:true,frabNutrition:true,frabPack:true,frabLabel:true,frabClaims:true,...x});let q623=frab({});for(const k of ['frabMoistureOK','frabProteinOK','frabFatOK','frabTempOK','frabMonthsOK','frabAPCOK','frabYMOK','frabEcoliOK','frabStaphOK'])assert(q623[k],k);assert(!frab({frabMoisture:75.000001}).frabMoistureOK);assert(!frab({frabProtein:19.999999}).frabProteinOK);assert(!frab({frabFat:6.000001}).frabFatOK);assert(!frab({frabTemp:-17.999999}).frabTempOK);assert(!frab({frabMonths:10.000001}).frabMonthsOK);assert(!frab({frabAPC:'5000001,100000,100000,100000,100000'}).frabAPCOK);assert(!frab({frabYM:'10001,1000,1000,1000,1000'}).frabYMOK);assert(!frab({frabEcoli:'101,10,10,10,10'}).frabEcoliOK);assert(!frab({frabStaph:'101,10,10,10,10'}).frabStaphOK);assert(frab({frabImported:true,frabImportCert:false}).issues.some(x=>x.includes('certification')));assert.equal(rows[265][5],'Frozen Rabbit meat');assert.equal(open[0][0],333);console.log('R623 Product 263 Frozen Rabbit meat composition, frozen-chain and microbiology boundaries passed; SKU HOLD.');

const fshr=x=>calc('Frozen shrimp',{...sample,unit:'g',protein:20,carb:0,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:120,kcal:100,sat:.5,trans:0,animal:true,chol:150,serving:100,pack:500,fshrBasis:true,fshrFamily:'Penaeidae',fshrSpecies:'Example shrimp / Genus species',fshrState:'raw',fshrPresentation:'peeled',fshrIdentity:true,fshrCookWater:false,fshrCookValidation:false,fshrTemp:-18,fshrChain:true,fshrProtection:true,fshrRepacked:false,fshrRefrozen:false,fshrGlazed:true,fshrGlazeEvidence:true,fshrIngredients:true,fshrAddUsed:false,fshrAdd:false,fshrAPC:'1000000,1000000,1000000,10000000,10000000',fshrStaph:'',fshrEcoli:'11,11,11,500,500',fshrSalmonella:true,fshrVibrio:true,fshrListeria:false,fshrCtr:true,fshrAllergen:true,fshrNutrition:true,fshrPack:true,fshrLabel:true,fshrClaims:true,...x});let q624=fshr({});assert(q624.fshrTempOK&&q624.fshrAPCOK&&q624.fshrEcoliOK);assert(!fshr({fshrTemp:-17.999999}).fshrTempOK);assert(!fshr({fshrAPC:'1000001,1000001,1000001,1000001,1000000'}).fshrAPCOK);assert(!fshr({fshrEcoli:'501,11,11,11,11'}).fshrEcoliOK);assert(fshr({fshrRepacked:true,fshrRefrozen:false}).issues.some(x=>x.includes('reapplication')));assert(fshr({fshrGlazed:true,fshrGlazeEvidence:false}).issues.some(x=>x.includes('Glazing')));let ck=fshr({fshrState:'cooked',fshrCookWater:true,fshrCookValidation:true,fshrAPC:'100000,100000,1000000,100000,100000',fshrStaph:'100,100,1000,100,100',fshrEcoli:'1,1,10,1,1',fshrListeria:true});assert(ck.fshrAPCOK&&ck.fshrStaphOK&&ck.fshrEcoliOK);assert(!fshr({fshrState:'cooked',fshrCookWater:true,fshrCookValidation:true,fshrAPC:'1000001,100000,100000,100000,100000',fshrStaph:'100,100,100,100,100',fshrEcoli:'1,1,1,1,1',fshrListeria:true}).fshrAPCOK);assert(!fshr({fshrState:'cooked',fshrCookWater:true,fshrCookValidation:true,fshrAPC:'100000,100000,100000,100000,100000',fshrStaph:'1001,100,100,100,100',fshrEcoli:'1,1,1,1,1',fshrListeria:true}).fshrStaphOK);assert(!fshr({fshrState:'cooked',fshrCookWater:true,fshrCookValidation:true,fshrAPC:'100000,100000,100000,100000,100000',fshrStaph:'100,100,100,100,100',fshrEcoli:'11,1,1,1,1',fshrListeria:true}).fshrEcoliOK);assert(fshr({fshrState:'partial',fshrCookWater:true,fshrLabel:false}).issues.some(x=>x.includes('additional-cooking')));assert.equal(rows[266][5],'Frozen shrimp');assert.equal(open[0][0],333);console.log('R624 Product 264 Frozen shrimp family, state, freezing and route-specific microbiology boundaries passed; SKU HOLD.');

const fsq=x=>calc('Frozen squid and parts of squid',{...sample,unit:'g',protein:18,carb:1,fat:2,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:80,kcal:95,sat:.5,trans:0,animal:true,chol:150,serving:100,pack:500,fsqBasis:true,fsqFamily:'Loliginidae',fsqSpecies:'Example squid / Genus species',fsqPresentation:'parts',fsqIdentity:true,fsqTemp:-18,fsqChain:true,fsqGlazed:true,fsqGlazeEvidence:true,fsqAddUsed:false,fsqAPC:'100000,100000,1000000,100000,100000',fsqEcoli:'20,20,20,20,20',fsqSalmonella:true,fsqVibrio:true,fsqCtr:true,fsqAllergen:true,fsqNutrition:true,fsqPack:true,fsqLabel:true,fsqClaims:true,...x});let q625=fsq({});assert(q625.fsqTempOK&&q625.fsqAPCOK&&q625.fsqEcoliOK);assert(!fsq({fsqTemp:-17.999999}).fsqTempOK);assert(!fsq({fsqAPC:'1000001,100000,100000,100000,100000'}).fsqAPCOK);assert(!fsq({fsqEcoli:'20.000001,20,20,20,20'}).fsqEcoliOK);assert(fsq({fsqAddUsed:true}).issues.some(x=>x.includes('no food additive')));assert(fsq({fsqGlazed:true,fsqGlazeEvidence:false}).issues.some(x=>x.includes('Glazing')));assert(fsq({fsqFamily:'Onychoteuthidae'}).missing.includes('one of the four named squid families'));assert.equal(rows[267][5],'Frozen squid and parts of squid');assert.equal(open[0][0],333);console.log('R625 Product 265 Frozen squid identity, no-additive, freezing and microbiology boundaries passed; SKU HOLD.');

const fveg=x=>calc('Frozen Vegetables',{...sample,unit:'g',protein:3,carb:12,fat:1,fibre:4,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:4,added:0,sodium:20,kcal:65,sat:0,trans:0,animal:false,chol:0,serving:100,pack:500,fvegBasis:true,fvegIdentity:true,fvegBlanch:true,fvegTemp:-18,fvegChain:true,fvegIngredients:true,fvegNoColour:true,fvegAddUsed:false,fvegAddEvidence:false,fvegAPC:'40000,40000,500000,40000,40000',fvegYM:'100,100,1000,100,100',fvegEntero:'100,100,300,100,100',fvegStaph:'20,20,100,20,20',fvegSalmonella:true,fvegListeria:true,fvegSTEC:true,fvegVibrio:true,fvegCtr:true,fvegAllergen:true,fvegNutrition:true,fvegPack:true,fvegLabel:true,fvegClaims:true,...x});let q626=fveg({fvegVariant:'beans1',fvegD1:15,fvegD2:30,fvegD3:20,fvegD4:10,fvegCombined:60,fvegFragments:20});for(const k of ['fvegTempOK','fvegD1OK','fvegD2OK','fvegD3OK','fvegD4OK','fvegCombinedOK','fvegFragmentsOK','fvegAPCOK','fvegYMOK','fvegEnteroOK','fvegStaphOK'])assert(q626[k],k);assert(!fveg({fvegVariant:'beans1',fvegD1:15.000001,fvegD2:30,fvegD3:20,fvegD4:10,fvegCombined:60,fvegFragments:20}).fvegD1OK);let b2=fveg({fvegVariant:'beans2',fvegD1:15,fvegD2:20,fvegD3:10,fvegD4:6,fvegCombined:40,fvegFragments:20});assert(b2.fvegCombinedOK&&!fveg({fvegVariant:'beans2',fvegD1:15,fvegD2:20,fvegD3:10,fvegD4:6,fvegCombined:40.000001,fvegFragments:20}).fvegCombinedOK);let cw=fveg({fvegVariant:'cauliWhole',fvegD1:10,fvegD2:6,fvegD3:4,fvegCombined:10,fvegFragments:3});assert(cw.fvegD1OK&&cw.fvegFragmentsOK);let co=fveg({fvegVariant:'cauliOther',fvegD1:25,fvegD2:16,fvegD3:4,fvegCombined:25,fvegFragments:3});assert(co.fvegCombinedOK&&!fveg({fvegVariant:'cauliOther',fvegD1:25,fvegD2:16,fvegD3:4,fvegCombined:25,fvegFragments:3.000001}).fvegFragmentsOK);let pe=fveg({fvegVariant:'peas',fvegD1:10,fvegD2:8,fvegD3:4,fvegD4:1,fvegFragments:15,fvegAIS:23});assert(pe.fvegAISOK&&!fveg({fvegVariant:'peas',fvegD1:10,fvegD2:8,fvegD3:4,fvegD4:1,fvegFragments:15,fvegAIS:23.000001}).fvegAISOK);let sl=fveg({fvegVariant:'spinachLeaf',fvegD1:20,fvegD2:10,fvegD3:4,fvegCombined:20,fvegMineral:.1,fvegDry:5.5});assert(sl.fvegMineralOK&&sl.fvegDryOK);assert(!fveg({fvegVariant:'spinachLeaf',fvegD1:20,fvegD2:10,fvegD3:4,fvegCombined:20,fvegMineral:.100001,fvegDry:5.5}).fvegMineralOK);assert(!fveg({fvegVariant:'spinachChopped',fvegD1:20,fvegD2:10,fvegCombined:20,fvegMineral:.1,fvegDry:5.499999}).fvegDryOK);assert(fveg({fvegVariant:'spinachPuree',fvegMineral:.1,fvegDry:5.5,fvegPureeAppearance:false}).issues.some(x=>x.includes('dark particles')));assert(!fveg({fvegVariant:'generic',fvegTemp:-17.999999}).fvegTempOK);assert(!fveg({fvegVariant:'generic',fvegAPC:'500001,40000,40000,40000,40000'}).fvegAPCOK);assert(!fveg({fvegVariant:'generic',fvegYM:'1001,100,100,100,100'}).fvegYMOK);assert(!fveg({fvegVariant:'generic',fvegEntero:'301,100,100,100,100'}).fvegEnteroOK);assert(!fveg({fvegVariant:'generic',fvegStaph:'101,20,20,20,20'}).fvegStaphOK);assert(fveg({fvegVariant:'peas',fvegNoColour:false,fvegD1:10,fvegD2:8,fvegD3:4,fvegD4:1,fvegFragments:15,fvegAIS:23}).issues.some(x=>x.includes('no added colour')));assert(fveg({fvegVariant:'generic',fvegAddUsed:true,fvegAddEvidence:false}).issues.some(x=>x.includes('04.2.2.1')));assert.equal(rows[268][5],'Frozen Vegetables');assert.equal(open[0][0],333);console.log('R626 Product 266 Frozen Vegetables generic, named-substandard, freezing and microbiology boundaries passed; SKU HOLD.');

const fvs=x=>calc('Fruit and vegetable based snacks & savouries',{...sample,unit:'g',protein:5,carb:55,fat:30,fibre:5,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:5,added:0,sodium:500,kcal:510,sat:8,trans:0,animal:false,chol:0,serving:30,pack:100,fvsBasis:true,fvsIdentity:true,fvsExclusion:true,fvsBusiness:'prepacked',fvsIngredients:true,fvsOil:true,fvsAddUsed:false,fvsAddEvidence:false,fvsCtr:true,fvsMicro:true,fvsToxins:true,fvsAllergen:true,fvsNutrition:true,fvsPack:true,fvsLabel:true,fvsClaims:true,fvsDraft:true,...x});let q627=fvs({});assert.equal(q627.catalogueAudit,'COMPLETE');assert.equal(q627.releaseDecision,'HOLD');assert(fvs({fvsExclusion:false}).issues.some(x=>x.includes('FPC 01–14')));assert(fvs({fvsAddUsed:true,fvsAddEvidence:false}).issues.some(x=>x.includes('15.1')));assert(fvs({fvsMicro:false}).issues.some(x=>x.includes('base product')));assert(fvs({fvsToxins:false}).issues.some(x=>x.includes('base ingredient')));assert(fvs({fvsDraft:false}).issues.some(x=>x.includes('non-operative draft')));assert(fvs({fvsBusiness:''}).missing.includes('prepacked, food-service or legacy licensing route'));assert.equal(rows[269][5],'Fruit and vegetable based snacks & savouries');assert.equal(open[0][0],333);console.log('R627 Product 267 FPC 18.2.2 identity, exclusion, additive/base-product routes and draft separation passed; SKU HOLD.');

const fvsw=x=>calc('Fruit and Vegetables based Sweets',{...sample,unit:'g',protein:3,carb:70,fat:15,fibre:3,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:50,added:40,sodium:50,kcal:430,sat:8,trans:0,animal:true,chol:20,serving:30,pack:250,fvswBasis:true,fvswBase:'vegetable',fvswIdentity:true,fvswExclusion:true,fvswBusiness:'prepacked',fvswIngredients:true,fvswSweetener:false,fvswSweetenerEvidence:false,fvswAddUsed:false,fvswAddEvidence:false,fvswCtr:true,fvswMicro:true,fvswToxins:true,fvswAllergen:true,fvswNutrition:true,fvswPack:true,fvswLabel:true,fvswClaims:true,...x});let q628=fvsw({});assert.equal(q628.catalogueAudit,'COMPLETE');assert.equal(q628.releaseDecision,'HOLD');assert(fvsw({fvswBase:''}).missing.includes('fruit, vegetable/root/tuber or mixed principal base'));assert(fvsw({fvswExclusion:false}).issues.some(x=>x.includes('FPC 01–14')));assert(fvsw({fvswSweetener:true,fvswSweetenerEvidence:false}).issues.some(x=>x.includes('statutory warning')));assert(fvsw({fvswAddUsed:true,fvswAddEvidence:false}).issues.some(x=>x.includes('04.1.2.9/04.2.2.6')));assert(fvsw({fvswMicro:false}).issues.some(x=>x.includes('base product and process')));assert.equal(rows[270][5],'Fruit and Vegetables based Sweets');assert.equal(open[0][0],333);console.log('R628 Product 268 FPC 18.1.5 identity, exclusion, dual additive route and base-process microbiology passed; SKU HOLD.');

const fbt=x=>calc('Fruit Bar/Toffee',{...sample,unit:'g',protein:2,carb:80,fat:8,fibre:3,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:55,added:35,sodium:40,kcal:400,sat:4,trans:0,animal:true,chol:10,serving:25,pack:100,fbtBasis:true,fbtIdentity:true,fbtIngredients:true,fbtMoisture:20,fbtTSS:75,fbtFruit:25,fbtAddUsed:false,fbtAddEvidence:false,fbtAPC:'40000,40000,100000,40000,40000',fbtYM:'100,100,10000,100,100',fbtEntero:'100,100,1000,100,100',fbtStaph:'10,10,100,10,10',fbtSalmonella:true,fbtListeria:true,fbtSTEC:true,fbtVibrio:true,fbtCtr:true,fbtAllergen:true,fbtNutrition:true,fbtPack:true,fbtLabel:true,fbtClaims:true,...x});let q629=fbt({});for(const k of ['fbtMoistureOK','fbtTSSOK','fbtFruitOK','fbtAPCOK','fbtYMOK','fbtEnteroOK','fbtStaphOK'])assert(q629[k],k);assert(!fbt({fbtMoisture:20.000001}).fbtMoistureOK);assert(!fbt({fbtTSS:74.999999}).fbtTSSOK);assert(!fbt({fbtFruit:24.999999}).fbtFruitOK);assert(!fbt({fbtAPC:'100001,40000,40000,40000,40000'}).fbtAPCOK);assert(!fbt({fbtYM:'10001,100,100,100,100'}).fbtYMOK);assert(!fbt({fbtEntero:'1001,100,100,100,100'}).fbtEnteroOK);assert(!fbt({fbtStaph:'101,10,10,10,10'}).fbtStaphOK);assert(fbt({fbtAddUsed:true,fbtAddEvidence:false}).issues.some(x=>x.includes('04.1.2.8')));assert.equal(rows[271][5],'Fruit Bar/Toffee');assert.equal(open[0][0],333);console.log('R629 Product 269 Fruit Bar/Toffee identity, composition, additive and dehydrated-microbiology boundaries passed; SKU HOLD.');

const fbm=x=>calc('Fruit Based Beverage Mix/Powdered Fruit Based Beverage',{...sample,unit:'g',protein:1,carb:92,fat:0,fibre:1,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:80,added:65,sodium:50,kcal:370,sat:0,trans:0,animal:false,chol:0,serving:25,pack:500,fbmBasis:true,fbmFruitName:'Mango',fbmIdentity:true,fbmDirections:true,fbmMoisture:5,fbmFruit:5,fbmVitamins:false,fbmVitaminEvidence:false,fbmAddUsed:false,fbmAddEvidence:false,fbmAPC:'40000,40000,100000,40000,40000',fbmYM:'100,100,10000,100,100',fbmEntero:'100,100,1000,100,100',fbmStaph:'10,10,100,10,10',fbmSalmonella:true,fbmListeria:true,fbmSTEC:true,fbmVibrio:true,fbmCtr:true,fbmAllergen:true,fbmNutrition:true,fbmPack:true,fbmLabel:true,fbmClaims:true,...x});let q630=fbm({});for(const k of ['fbmMoistureOK','fbmFruitOK','fbmAPCOK','fbmYMOK','fbmEnteroOK','fbmStaphOK'])assert(q630[k],k);assert(!fbm({fbmMoisture:5.000001}).fbmMoistureOK);assert(!fbm({fbmFruit:4.999999}).fbmFruitOK);assert(!fbm({fbmAPC:'100001,40000,40000,40000,40000'}).fbmAPCOK);assert(!fbm({fbmYM:'10001,100,100,100,100'}).fbmYMOK);assert(!fbm({fbmEntero:'1001,100,100,100,100'}).fbmEnteroOK);assert(!fbm({fbmStaph:'101,10,10,10,10'}).fbmStaphOK);assert(fbm({fbmDirections:false}).issues.some(x=>x.includes('dilution directions')));assert(fbm({fbmVitamins:true,fbmVitaminEvidence:false}).issues.some(x=>x.includes('vitamin/mineral')));assert(fbm({fbmAddUsed:true,fbmAddEvidence:false}).issues.some(x=>x.includes('14.1.4.3')));assert.equal(rows[272][5],'Fruit Based Beverage Mix/Powdered Fruit Based Beverage');assert.equal(open[0][0],333);console.log('R630 Product 270 fruit-beverage-mix identity, reconstitution, composition and dehydrated-microbiology boundaries passed; SKU HOLD.');

const fch=x=>calc('Fruit Cheese',{...sample,unit:'g',protein:1,carb:70,fat:0,fibre:2,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:60,added:40,sodium:100,kcal:285,sat:0,trans:0,animal:false,chol:0,serving:20,pack:200,fchBasis:true,fchFruitClass:'general',fchIdentity:true,fchTSS:65,fchFruit:45,fchQuality:true,fchAddUsed:false,fchAddEvidence:false,fchYM:'100,100,1000,100,100',fchEntero:'100,100,1000,1000,100',fchStaph:'10,10,100,10,10',fchSalmonella:true,fchListeria:true,fchSTEC:true,fchVibrio:true,fchCtr:true,fchAllergen:true,fchNutrition:true,fchPack:true,fchLabel:true,fchClaims:true,...x});let q631=fch({});for(const k of ['fchTSSOK','fchFruitOK','fchYMOK','fchEnteroOK','fchStaphOK'])assert(q631[k],k);assert(!fch({fchTSS:64.999999}).fchTSSOK);assert(!fch({fchFruit:44.999999}).fchFruitOK);assert(fch({fchFruitClass:'berry',fchFruit:25}).fchFruitOK);assert(!fch({fchFruitClass:'berry',fchFruit:24.999999}).fchFruitOK);assert(!fch({fchYM:'1001,100,100,100,100'}).fchYMOK);assert(!fch({fchEntero:'1000,1000,101,101,100'}).fchEnteroOK);assert(fch({fchAddUsed:true,fchAddEvidence:false}).issues.some(x=>x.includes('04.1.2.5')));assert.equal(rows[273][5],'Fruit Cheese');assert.equal(open[0][0],333);console.log('R631 Product 271 Fruit Cheese identity, class-specific fruit, TSS and preserved-product microbiology boundaries passed; SKU HOLD.');

const fji=x=>calc('Fruit Juice with Preservatives for Industrial Use only',{...sample,unit:'ml',protein:0.5,carb:12,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:10,added:0,sodium:5,kcal:50,sat:0,trans:0,animal:false,chol:0,serving:100,pack:5000,fjiBasis:true,fjiIdentity:true,fjiIndustrial:true,fjiFill:true,fjiPresEvidence:true,fjiYM:'100,100,1000,100,100',fjiEntero:'100,100,1000,1000,100',fjiStaph:'10,10,100,10,10',fjiSalmonella:true,fjiListeria:true,fjiSTEC:true,fjiVibrio:true,fjiCtr:true,fjiAllergen:true,fjiNutrition:true,fjiPack:true,fjiLabel:true,fjiClaims:true,...x});let q632=fji({});for(const k of ['fjiYMOK','fjiEnteroOK','fjiStaphOK'])assert(q632[k],k);assert(!fji({fjiYM:'1001,100,100,100,100'}).fjiYMOK);assert(!fji({fjiEntero:'1000,1000,101,101,100'}).fjiEnteroOK);assert(fji({fjiIndustrial:false}).issues.some(x=>x.includes('industrial-use-only')));assert(fji({fjiPresEvidence:false}).issues.some(x=>x.includes('14.1.2.1')));assert.equal(rows[274][5],'Fruit Juice with Preservatives for Industrial Use only');assert.equal(open[0][0],333);console.log('R632 Product 272 preserved industrial fruit juice identity, fill, additive and preserved-product microbiology boundaries passed; SKU HOLD.');

const fju=x=>calc('FRUIT JUICES',{...sample,unit:'ml',protein:.5,carb:11,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:10,added:0,sodium:5,kcal:46,sat:0,trans:0,animal:false,chol:0,serving:100,pack:1000,fjuBasis:true,fjuProcess:'thermal',fjuIdentity:true,fjuTable:true,fjuTSSMin:10,fjuTSS:10,fjuAcidRule:'max',fjuAcidLimit:3.5,fjuAcid:3.5,fjuSweet:15,fjuVeryAcid:false,fjuExcluded:false,fjuReconstituted:false,fjuReconstLabel:false,fjuFill:true,fjuAddUsed:false,fjuAddEvidence:false,fjuAPC:'100,100,1000,100,100',fjuYM:'50,50,100,50,50',fjuEntero:'100,100,100,100,100',fjuStaph:'10,10,10,10,10',fjuEnteroND:true,fjuStaphAbsent:true,fjuSalmonella:true,fjuListeria:true,fjuSTEC:true,fjuVibrio:true,fjuSRC:true,fjuIncubation:true,fjuCtr:true,fjuAllergen:true,fjuNutrition:true,fjuPack:true,fjuLabel:true,fjuClaims:true,...x});let q633=fju({});assert(q633.fjuTSSOK&&q633.fjuAcidOK&&q633.fjuSweetOK&&q633.fjuAPCOK&&q633.fjuYMOK);assert(!fju({fjuTSS:9.999999}).fjuTSSOK);assert(!fju({fjuAcid:3.500001}).fjuAcidOK);assert(fju({fjuAcidRule:'min',fjuAcid:3.5,fjuAcidLimit:3.5}).fjuAcidOK);assert(!fju({fjuAcidRule:'min',fjuAcid:3.499999,fjuAcidLimit:3.5}).fjuAcidOK);assert(!fju({fjuSweet:50.000001}).fjuSweetOK);assert(fju({fjuVeryAcid:true,fjuSweet:200}).fjuSweetOK);assert(!fju({fjuExcluded:true,fjuSweet:1}).fjuSweetOK);assert(fju({fjuExcluded:true,fjuSweet:0}).fjuSweetOK);assert(fju({fjuReconstituted:true,fjuReconstLabel:false}).issues.some(x=>x.includes('reconstituted')));assert(!fju({fjuAPC:'1001,100,100,100,100'}).fjuAPCOK);let nt=fju({fjuProcess:'nonthermal',fjuAPC:'1000000,1000000,10000000,1000000,1000000',fjuYM:'100,100,10000,100,100',fjuEntero:'100,100,10000,10000,100',fjuStaph:'100,100,1000,100,100'});for(const k of ['fjuAPCOK','fjuYMOK','fjuEnteroOK','fjuStaphOK'])assert(nt[k],k);assert(fju({fjuProcess:'pasteurized',fjuEnteroND:false}).issues.some(x=>x.includes('not detected')));assert(fju({fjuProcess:'retort',fjuAPC:'50,50,50,50,50',fjuIncubation:false}).issues.some(x=>x.includes('37°C')));assert.equal(rows[275][5],'FRUIT JUICES');assert.equal(open[0][0],333);console.log('R633 Product 273 fruit-juice table, sweetener and four process-specific microbiology routes passed; SKU HOLD.');

const fpp=x=>calc('Fruit Pulp/Puree with Preservatives for Industrial Use only',{...sample,unit:'g',protein:1,carb:15,fat:0,fibre:2,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:12,added:0,sodium:5,kcal:65,sat:0,trans:0,animal:false,chol:0,serving:100,pack:5000,fppBasis:true,fppIdentity:true,fppIndustrial:true,fppFill:true,fppPresEvidence:true,fppYM:'100,100,1000,100,100',fppEntero:'100,100,1000,1000,100',fppStaph:'10,10,100,10,10',fppSalmonella:true,fppListeria:true,fppSTEC:true,fppVibrio:true,fppCtr:true,fppAllergen:true,fppNutrition:true,fppPack:true,fppLabel:true,fppClaims:true,...x});let q634=fpp({});for(const k of ['fppYMOK','fppEnteroOK','fppStaphOK'])assert(q634[k],k);assert(!fpp({fppYM:'1001,100,100,100,100'}).fppYMOK);assert(!fpp({fppEntero:'1000,1000,101,101,100'}).fppEnteroOK);assert(fpp({unit:'ml'}).fppYMOK);assert(fpp({fppIndustrial:false}).issues.some(x=>x.includes('industrial-use-only')));assert(fpp({fppPresEvidence:false}).issues.some(x=>x.includes('04.1.2.8')));assert.equal(rows[276][5],'Fruit Pulp/Puree with Preservatives for Industrial Use only');assert.equal(open[0][0],333);console.log('R634 Product 274 industrial preserved fruit pulp/puree identity, fill, additive and microbiology boundaries passed; SKU HOLD.');

const fsy=x=>calc('Fruit Syrup/ Fruit Sharbats',{...sample,unit:'ml',protein:0,carb:65,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:65,added:50,sodium:5,kcal:260,sat:0,trans:0,animal:false,chol:0,serving:20,pack:750,fsyBasis:true,fsyClass:'juice',fsyIdentity:true,fsyFruit:25,fsyDry:0,fsyTSS:65,fsyAcid:3.5,fsyFill:true,fsyAddUsed:false,fsyAddEvidence:false,fsyProcess:'preserved',fsyOtherEvidence:false,fsyAPC:'50,50,50,50,50',fsyYM:'100,100,1000,100,100',fsyEntero:'100,100,1000,1000,100',fsyStaph:'10,10,100,10,10',fsyEnteroND:true,fsyStaphAbsent:true,fsySalmonella:true,fsyListeria:true,fsySTEC:true,fsyVibrio:true,fsySRC:true,fsyIncubation:true,fsyCtr:true,fsyAllergen:true,fsyNutrition:true,fsyPack:true,fsyLabel:true,fsyClaims:true,...x});let q635=fsy({});for(const k of ['fsyFruitOK','fsyTSSOK','fsyAcidOK','fsyYMOK','fsyEnteroOK','fsyStaphOK'])assert(q635[k],k);assert(!fsy({fsyFruit:24.999999}).fsyFruitOK);assert(!fsy({fsyTSS:64.999999}).fsyTSSOK);assert(!fsy({fsyAcid:3.500001}).fsyAcidOK);assert(fsy({fsyClass:'dryfruit',fsyDry:10}).fsyDryOK);assert(!fsy({fsyClass:'dryfruit',fsyDry:9.999999}).fsyDryOK);let th=fsy({fsyProcess:'thermal',fsyAPC:'100,100,1000,100,100',fsyYM:'50,50,100,50,50'});assert(th.fsyAPCOK&&th.fsyYMOK);assert(!fsy({fsyProcess:'thermal',fsyAPC:'1001,100,100,100,100'}).fsyAPCOK);assert(fsy({fsyProcess:'other',fsyOtherEvidence:false}).issues.some(x=>x.includes('not automatically transferred')));assert.equal(rows[277][5],'Fruit Syrup/ Fruit Sharbats');assert.equal(open[0][0],333);console.log('R635 Product 275 fruit syrup/sharbat composition, dry-fruit exception and process-specific microbiology boundaries passed; SKU HOLD.');

const fwi=x=>calc('Fruit Wine(other than grape wine)',{...sample,unit:'ml',protein:0,carb:5,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:10,sugar:4,added:0,sodium:5,kcal:80,sat:0,trans:0,animal:false,chol:0,serving:100,pack:750,fwiBasis:true,fwiIdentity:true,fwiABV:7,fwiExtract:50,fwiVolatile:1.2,fwiHigher:2,fwiTotalAcid:10,fwiMethanol:400,fwiEsters:3,fwiAldehydes:1,fwiArsenic:.25,fwiCadmium:.01,fwiCopper:5,fwiIron:5,fwiLead:.2,fwiOTA:20,fwiWater:70,fwiSugar:20,fwiQuality:true,fwiPreservation:true,fwiMicro:true,fwiAdd:true,fwiLabel:true,fwiSulphite:true,fwiFining:true,fwiNutritionLabel:true,fwiNoHealth:true,fwiPack:true,...x});let q636=fwi({});for(const k of ['fwiABVOK','fwiExtractOK','fwiVolatileOK','fwiHigherOK','fwiTotalAcidOK','fwiMethanolOK','fwiEstersOK','fwiAldehydesOK','fwiArsenicOK','fwiCadmiumOK','fwiCopperOK','fwiIronOK','fwiLeadOK','fwiOTAOK','fwiWaterOK','fwiSugarOK'])assert(q636[k],k);assert(fwi({fwiABV:15.5}).fwiABVOK);assert(!fwi({fwiABV:6.999999}).fwiABVOK);assert(!fwi({fwiABV:15.500001}).fwiABVOK);for(const [k,v] of [['fwiExtract',50.000001],['fwiVolatile',1.200001],['fwiHigher',2.000001],['fwiTotalAcid',10.000001],['fwiMethanol',400.000001],['fwiEsters',3.000001],['fwiAldehydes',1.000001],['fwiArsenic',.250001],['fwiCadmium',.010001],['fwiCopper',5.000001],['fwiIron',5.000001],['fwiLead',.200001],['fwiOTA',20.000001],['fwiWater',70.000001],['fwiSugar',20.000001]])assert(!fwi({[k]:v})[k+'OK'],k);assert(fwi({fwiEsters:.200001}).fwiEstersOK);assert(fwi({fwiNutritionLabel:false}).issues.some(x=>x.includes('no nutrition panel')));assert(fwi({fwiNoHealth:false}).issues.some(x=>x.includes('no health claim')));assert.equal(rows[278][5],'Fruit Wine(other than grape wine)');assert.equal(open[0][0],333);console.log('R636 Product 276 fruit-wine identity, effective Table 2, water/sugar and alcohol-labelling boundaries passed; SKU HOLD.');

const fvc=x=>calc('Fruit/Vegetable, Cereal Flakes',{...sample,unit:'g',protein:5,carb:80,fat:2,fibre:5,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:20,added:10,sodium:150,kcal:365,sat:.3,trans:0,animal:false,chol:0,serving:30,pack:300,fvcBasis:true,fvcIdentity:true,fvcMoisture:6,fvcAIA:.5,fvcStarch:25,fvcAddUsed:false,fvcAddEvidence:false,fvcMicroBasis:true,fvcAPC:'40000,40000,100000,40000,40000',fvcYM:'100,100,10000,100,100',fvcEntero:'100,100,1000,100,100',fvcStaph:'10,10,100,10,10',fvcSalmonella:true,fvcListeria:true,fvcSTEC:true,fvcVibrio:true,fvcCtr:true,fvcAllergen:true,fvcNutrition:true,fvcPack:true,fvcLabel:true,fvcFutureLabel:true,fvcClaims:true,...x});let q637=fvc({});for(const k of ['fvcMoistureOK','fvcAIAOK','fvcStarchOK','fvcAPCOK','fvcYMOK','fvcEnteroOK','fvcStaphOK'])assert(q637[k],k);assert(!fvc({fvcMoisture:6.000001}).fvcMoistureOK);assert(!fvc({fvcAIA:.500001}).fvcAIAOK);assert(!fvc({fvcStarch:25.000001}).fvcStarchOK);assert(!fvc({fvcAPC:'100001,40000,40000,40000,40000'}).fvcAPCOK);assert(!fvc({fvcYM:'101,101,100,100,100'}).fvcYMOK);assert(fvc({fvcMicroBasis:false}).issues.some(x=>x.includes('Table 9')));assert(fvc({fvcFutureLabel:false}).issues.some(x=>x.startsWith('FUTURE')));assert.equal(rows[279][5],'Fruit/Vegetable, Cereal Flakes');assert.equal(open[0][0],333);console.log('R637 Product 277 fruit/vegetable cereal flakes identity, composition, additive and dehydrated-microbiology boundaries passed; SKU HOLD.');

const fct=x=>calc('Fruits and Vegetable Chutney',{...sample,unit:'g',protein:1,carb:55,fat:1,fibre:3,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:45,added:30,sodium:600,kcal:235,sat:.2,trans:0,animal:false,chol:0,serving:20,pack:200,fctBasis:true,fctClass:'fruit',fctIdentity:true,fctTSS:50,fctContent:40,fctPH:4.6,fctAsh:5,fctAIA:.5,fctBulk:false,fctFill:true,fctAddUsed:false,fctAddEvidence:false,fctProcess:'preserved',fctOtherEvidence:false,fctAPC:'50,50,50,50,50',fctYM:'100,100,1000,100,100',fctEntero:'100,100,1000,1000,100',fctStaph:'10,10,100,10,10',fctEnteroND:true,fctStaphAbsent:true,fctSalmonella:true,fctListeria:true,fctSTEC:true,fctVibrio:true,fctSRC:true,fctIncubation:true,fctCtr:true,fctAllergen:true,fctNutrition:true,fctPack:true,fctLabel:true,fctFutureLabel:true,fctClaims:true,...x});let q638=fct({});for(const k of ['fctTSSOK','fctContentOK','fctPHOK','fctAshOK','fctAIAOK','fctYMOK','fctEnteroOK','fctStaphOK'])assert(q638[k],k);assert(!fct({fctTSS:49.999999}).fctTSSOK);assert(fct({fctClass:'vegetable',fctTSS:25}).fctTSSOK);assert(fct({fctClass:'spicy',fctTSS:25}).fctTSSOK);assert(!fct({fctContent:39.999999}).fctContentOK);assert(!fct({fctPH:4.600001}).fctPHOK);assert(!fct({fctAsh:5.000001}).fctAshOK);assert(!fct({fctAIA:.500001}).fctAIAOK);assert(!fct({fctBulk:false,fctFill:false}).issues.every(x=>!x.includes('90%')));assert(!fct({fctBulk:true,fctFill:false}).issues.some(x=>x.includes('90%')));let th638=fct({fctProcess:'thermal',fctAPC:'100,100,1000,100,100',fctYM:'50,50,100,50,50'});assert(th638.fctAPCOK&&th638.fctYMOK);assert.equal(rows[280][5],'Fruits and Vegetable Chutney');assert.equal(open[0][0],333);console.log('R638 Product 278 fruits and vegetable chutney type, composition, fill and process-microbiology boundaries passed; SKU HOLD.');

const fvsa=x=>calc('Fruits/Vegetable Sauces',{...sample,unit:'g',protein:1,carb:20,fat:1,fibre:2,polyols:0,erythritol:0,organic:1.2,ethanol:0,sugar:12,added:8,sodium:700,kcal:95,sat:.2,trans:0,animal:false,chol:0,serving:15,pack:200,fvsaBasis:true,fvsaIdentity:true,fvsaTSS:15,fvsaAcid:1.2,fvsaColour:'caramel',fvsaFill:true,fvsaAddUsed:true,fvsaAddEvidence:true,fvsaProcess:'preserved',fvsaOtherEvidence:false,fvsaAPC:'50,50,50,50,50',fvsaYM:'100,100,1000,100,100',fvsaEntero:'100,100,1000,1000,100',fvsaStaph:'10,10,100,10,10',fvsaEnteroND:true,fvsaStaphAbsent:true,fvsaSalmonella:true,fvsaListeria:true,fvsaSTEC:true,fvsaVibrio:true,fvsaSRC:true,fvsaIncubation:true,fvsaCtr:true,fvsaAllergen:true,fvsaNutrition:true,fvsaPack:true,fvsaLabel:true,fvsaFutureLabel:true,fvsaClaims:true,...x});let q639=fvsa({});for(const k of ['fvsaTSSOK','fvsaAcidOK','fvsaYMOK','fvsaEnteroOK','fvsaStaphOK'])assert(q639[k],k);assert(!fvsa({fvsaTSS:14.999999}).fvsaTSSOK);assert(!fvsa({fvsaAcid:1.199999}).fvsaAcidOK);assert(!fvsa({fvsaColour:'none'}).issues.some(x=>x.includes('prohibits')));assert(!fvsa({fvsaColour:'caramel'}).issues.some(x=>x.includes('prohibits')));assert(fvsa({fvsaColour:'other'}).issues.some(x=>x.includes('natural or synthetic')));assert(fvsa({fvsaProcess:'other',fvsaOtherEvidence:false}).issues.some(x=>x.includes('acidity alone')));assert(fvsa({fvsaAddUsed:true,fvsaAddEvidence:false}).issues.some(x=>x.includes('12.6.2')));assert.equal(rows[281][5],'Fruits/Vegetable Sauces');assert.equal(open[0][0],333);console.log('R639 Product 279 fruits/vegetable sauces identity, salt-free TSS, acidity, colour, fill and process-microbiology boundaries passed; SKU HOLD.');

const fcm=x=>calc('Full Cream Milk',{...sample,unit:'ml',protein:3.2,carb:5,fat:6,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:5,added:0,sodium:45,kcal:87,sat:3.8,trans:.2,animal:true,chol:20,serving:200,pack:1000,fcmBasis:true,fcmIdentity:true,fcmFat:6,fcmSNF:9,fcmSodium:650,fcmUrea:700,fcmHeat:'pasteurized',fcmHeatEvidence:true,fcmDirectAdd:false,fcmAddEvidence:false,fcmCarry:false,fcmCarryEvidence:false,fcmAPC:'30000,30000,50000,30000,30000',fcmColiform:'9.9,9,8,7,6',fcmSalmonella:true,fcmListeria:true,fcmSterility:true,fcmCtr:true,fcmAllergen:true,fcmNutrition:true,fcmPack:true,fcmLabel:true,fcmFutureLabel:true,fcmClaims:true,...x});let q640=fcm({});for(const k of ['fcmFatOK','fcmSNFOK','fcmSodiumOK','fcmUreaOK','fcmAPCOK','fcmColiformOK'])assert(q640[k],k);assert(!fcm({fcmFat:5.999999}).fcmFatOK);assert(!fcm({fcmSNF:8.999999}).fcmSNFOK);assert(!fcm({fcmSodium:650.000001}).fcmSodiumOK);assert(!fcm({fcmUrea:700.000001}).fcmUreaOK);assert(!fcm({fcmColiform:'10,9,8,7,6'}).fcmColiformOK);assert(fcm({fcmHeat:'uht',fcmSterility:false}).issues.some(x=>x.includes('commercial sterility')));assert(fcm({fcmDirectAdd:true,fcmHeat:'pasteurized'}).issues.some(x=>x.includes('not permitted')));assert.equal(rows[282][5],'Full Cream Milk');assert.equal(open[0][0],333);console.log('R640 Product 280 full cream milk composition, heat, additive and microbiology boundaries passed; SKU HOLD.');

const fec=x=>calc('Fungi extract and Fungi Concentrate',{...sample,unit:'g',protein:4,carb:8,fat:0,fibre:1,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:1000,kcal:48,sat:0,trans:0,animal:false,chol:0,serving:10,pack:100,fecBasis:true,fecType:'extract',fecIdentity:true,fecSolids:7,fecSalt:20,fecMineralAbsent:true,fecOrganicAbsent:true,fecSpecies:true,fecAddUsed:false,fecAddEvidence:false,fecProcess:'preserved',fecOtherEvidence:false,fecAPC:'50,50,50,50,50',fecYM:'100,100,1000,100,100',fecEntero:'100,100,1000,1000,100',fecStaph:'10,10,100,10,10',fecEnteroND:true,fecStaphAbsent:true,fecSalmonella:true,fecListeria:true,fecSTEC:true,fecVibrio:true,fecSRC:true,fecIncubation:true,fecCtr:true,fecAllergen:true,fecNutrition:true,fecPack:true,fecLabel:true,fecFutureLabel:true,fecClaims:true,...x});let q641=fec({});assert(q641.fecSolidsOK&&q641.fecSaltOK&&q641.fecYMOK&&q641.fecEnteroOK&&q641.fecStaphOK);assert(!fec({fecSolids:7.000001}).fecSolidsOK);assert(fec({fecType:'concentrate',fecSolids:24}).fecSolidsOK);assert(!fec({fecSalt:20.000001}).fecSaltOK);assert(fec({fecProcess:'other',fecOtherEvidence:false}).issues.some(x=>x.includes('does not establish')));assert.equal(rows[283][5],'Fungi extract and Fungi Concentrate');assert.equal(open[0][0],333);console.log('R641 Product 281 fungi extract/concentrate identity, saltless extract, salt and process-microbiology boundaries passed; SKU HOLD.');

const fgp=x=>calc('Fungi Grits and Fungi Powder',{...sample,unit:'g',protein:20,carb:55,fat:3,fibre:15,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:3,added:0,sodium:20,kcal:300,sat:.5,trans:0,animal:false,chol:0,serving:10,pack:100,fgpBasis:true,fgpType:'grits',fgpIdentity:true,fgpSieve:false,fgpMoisture:13,fgpMineral:2,fgpQuality:true,fgpAddUsed:false,fgpAddEvidence:false,fgpAPC:'40000,40000,100000,40000,40000',fgpYM:'100,100,10000,100,100',fgpEntero:'100,100,1000,100,100',fgpStaph:'10,10,100,10,10',fgpSalmonella:true,fgpListeria:true,fgpSTEC:true,fgpVibrio:true,fgpCtr:true,fgpAllergen:true,fgpNutrition:true,fgpPack:true,fgpLabel:true,fgpFutureLabel:true,fgpClaims:true,...x});let q642=fgp({});for(const k of ['fgpMoistureOK','fgpMineralOK','fgpAPCOK','fgpYMOK','fgpEnteroOK','fgpStaphOK'])assert(q642[k],k);assert(!fgp({fgpMoisture:13.000001}).fgpMoistureOK);assert(fgp({fgpType:'powder',fgpMoisture:9,fgpSieve:true}).fgpMoistureOK);assert(!fgp({fgpType:'powder',fgpMoisture:9.000001,fgpSieve:true}).fgpMoistureOK);assert(fgp({fgpType:'powder',fgpSieve:false}).issues.some(x=>x.includes('200')));assert(!fgp({fgpMineral:2.000001}).fgpMineralOK);assert.equal(rows[284][5],'Fungi Grits and Fungi Powder');assert.equal(open[0][0],333);console.log('R642 Product 282 fungi grits/powder identity, moisture, mineral impurity and dried-microbiology boundaries passed; SKU HOLD.');

const fio=x=>calc('Fungi in olive oil and other vegetable oils',{...sample,unit:'g',protein:3,carb:4,fat:10,fibre:2,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:390,kcal:120,sat:1.5,trans:0,animal:false,chol:0,serving:50,pack:200,fioBasis:true,fioIdentity:true,fioSpecies:true,fioOil:true,fioSalt:1,fioMineral:.1,fioOrganic:.02,fioDamage:1,fioSerious:.5,fioStalk:true,fioAddUsed:false,fioAddEvidence:false,fioProcess:'thermal',fioHeatEvidence:true,fioOtherEvidence:false,fioAPC:'100,100,1000,100,100',fioYM:'50,50,100,50,50',fioEnteroND:true,fioStaphAbsent:true,fioSalmonella:true,fioListeria:true,fioSTEC:true,fioVibrio:true,fioSRC:true,fioIncubation:true,fioCtr:true,fioAllergen:true,fioNutrition:true,fioPack:true,fioLabel:true,fioFutureLabel:true,fioClaims:true,...x});let q643=fio({});for(const k of ['fioSaltOK','fioMineralOK','fioOrganicOK','fioDamageOK','fioSeriousOK','fioAPCOK','fioYMOK'])assert(q643[k],k);for(const [k,v] of [['fioSalt',1.000001],['fioMineral',.100001],['fioOrganic',.020001],['fioDamage',1.000001],['fioSerious',.500001]])assert(!fio({[k]:v})[k+'OK']);assert(fio({fioDamage:.4,fioSerious:.5}).issues.some(x=>x.includes('cannot exceed')));assert(fio({fioProcess:'other',fioOtherEvidence:false}).issues.some(x=>x.includes('airtight oil pack')));assert.equal(rows[285][5],'Fungi in olive oil and other vegetable oils');assert.equal(open[0][0],333);console.log('R643 Product 283 fungi-in-oil identity, composition, oil and heat-process boundaries passed; SKU HOLD.');

const gar=x=>calc('Garlic (Lahsun)',{...sample,unit:'g',protein:17,carb:73,fat:1,fibre:9,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:60,kcal:350,sat:.2,trans:0,animal:false,chol:0,serving:5,pack:100,garBasis:true,garForm:'powder',garIdentity:true,garExtraneous:.5,garMoisture:5,garAsh:5,garAIA:.5,garExtract:70,garSulphur:.3,garPeroxidase:true,garSRC:'100,100,1000,100,100',garBC:'1000,1000,10000,1000,1000',garSalmonella:true,garAflatoxinTotal:30,garAflatoxinB1:15,garAddUsed:false,garAddEvidence:false,garCtr:true,garNutrition:true,garPack:true,garLabel:true,garFutureLabel:true,garClaims:true,...x});let q644=gar({});for(const k of ['garExtraneousOK','garMoistureOK','garAshOK','garAIAOK','garExtractOK','garSulphurOK','garSRCOK','garBCOK','garAflatoxinTotalOK','garAflatoxinB1OK'])assert(q644[k],k);assert(!gar({garExtraneous:.500001}).garExtraneousOK);assert(!gar({garMoisture:5.000001}).garMoistureOK);assert(gar({garForm:'other',garMoisture:8}).garMoistureOK);assert(!gar({garExtract:69.999999}).garExtractOK);assert(!gar({garExtract:90.000001}).garExtractOK);assert(!gar({garSulphur:.299999}).garSulphurOK);assert.equal(rows[286][5],'Garlic (Lahsun)');assert.equal(open[0][0],333);console.log('R644 Product 284 garlic form-specific composition, spice microbiology and aflatoxin boundaries passed; SKU HOLD.');

const gel=x=>calc('Gelatin',{...sample,unit:'g',protein:85,carb:0,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:100,kcal:340,sat:0,trans:0,animal:true,chol:0,serving:10,pack:500,gelBasis:true,gelIdentity:true,gelSource:true,gelMoisture:15,gelAsh:3,gelSO2:1000,gelNitrogen:15,gelLead:5,gelCopper:30,gelArsenic:2,gelChromium:10,gelMicro:true,gelAddUsed:false,gelAddEvidence:false,gelSulphiteLabel:true,gelFoodGrade:true,gelNutrition:true,gelPack:true,gelLabel:true,gelFutureLabel:true,gelClaims:true,...x});let q645=gel({});for(const k of ['gelMoistureOK','gelAshOK','gelSO2OK','gelNitrogenOK','gelLeadOK','gelCopperOK','gelArsenicOK','gelChromiumOK'])assert(q645[k],k);for(const [k,v] of [['gelMoisture',15.000001],['gelAsh',3.000001],['gelSO2',1000.000001],['gelLead',5.000001],['gelCopper',30.000001],['gelArsenic',2.000001],['gelChromium',10.000001]])assert(!gel({[k]:v})[k+'OK']);assert(!gel({gelNitrogen:14.999999}).gelNitrogenOK);assert(gel({gelSO2:10,gelSulphiteLabel:false}).issues.some(x=>x.includes('Contains Sulphite')));assert(!gel({gelSO2:9.999999,gelSulphiteLabel:false}).issues.some(x=>x.includes('Contains Sulphite')));assert(gel({gelMicro:false}).issues.some(x=>x.includes('no nearby row')));assert.equal(rows[287][5],'Gelatin');assert.equal(open[0][0],333);console.log('R645 Product 285 gelatin composition, metals, sulphite and labelling boundaries passed; SKU HOLD.');

const fgw=x=>calc('Gelatin from Fish Processing Waste',{...sample,unit:'g',protein:85,carb:0,fat:0.49,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:100,kcal:340,sat:0,trans:0,animal:true,chol:0,serving:10,pack:500,fgwBasis:true,fgwIdentity:true,fgwProcess:true,fgwType:'A',fgwPH:3.5,fgwMoisture:8,fgwFat:.499999,fgwAsh:1.999999,fgwProfile:true,fgwBloomClass:'medium',fgwBloom:125,fgwViscosity:4,fgwGelling:8,fgwMelting:10,fgwAPC:'1000,1000,10000,1000,1000',fgwStaph:'100,100,1000,100,100',fgwEcoli:'1,1,10,1,1',fgwSalmonella:true,fgwVibrio:true,fgwListeria:true,fgwLead:5,fgwCopper:30,fgwArsenic:2,fgwChromium:10,fgwSulphite:10,fgwSulphiteLabel:true,fgwFoodGrade:true,fgwNutrition:true,fgwLabel:true,fgwCtr:true,fgwAllergen:true,fgwPack:true,fgwClaims:true,fgwFutureLabel:true,...x});let q646=fgw({});for(const k of ['fgwPHOK','fgwMoistureOK','fgwFatOK','fgwAshOK','fgwBloomOK','fgwViscosityOK','fgwGellingOK','fgwMeltingOK','fgwAPCOK','fgwStaphOK','fgwEcoliOK','fgwLeadOK','fgwCopperOK','fgwArsenicOK','fgwChromiumOK'])assert(q646[k],k);assert(!fgw({fgwPH:3.499999}).fgwPHOK);assert(fgw({fgwType:'B',fgwPH:7.5}).fgwPHOK);assert(!fgw({fgwType:'B',fgwPH:7.500001}).fgwPHOK);assert(!fgw({fgwMoisture:7.999999}).fgwMoistureOK);assert(!fgw({fgwFat:.5}).fgwFatOK);assert(!fgw({fgwAsh:2}).fgwAshOK);assert(fgw({fgwBloomClass:'gap',fgwBloom:100}).issues.some(x=>x.includes('do not invent')));assert(!fgw({fgwViscosity:6.000001}).fgwViscosityOK);assert(!fgw({fgwAPC:'10001,1000,1000,1000,1000'}).fgwAPCOK);assert(fgw({fgwSulphite:10,fgwSulphiteLabel:false}).issues.some(x=>x.includes('sulphite')));assert.equal(rows[288][5],'Gelatin from Fish Processing Waste');assert.equal(open[0][0],333);console.log('R646 Product 286 fish-gelatin identity, composition, functionality, fishery microbiology and labelling boundaries passed; SKU HOLD.');

const agr=x=>calc('Gelling Agent or Thickener or Stabilizer Agar',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:100,kcal:50,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,agrBasis:true,agrIdentity:true,agrCodes:true,agrWater:true,agrMoisture:20,agrAsh:6.5,agrAIA:.5,agrGelatinTest:true,agrInsoluble:1,agrStarch:true,agrArsenic:3,agrLead:5,agrMicro:true,agrUse:true,agrNutrition:true,agrLabel:true,agrCtr:true,agrAllergen:true,agrPack:true,agrClaims:true,agrFutureLabel:true,...x});let q647=agr({});for(const k of ['agrMoistureOK','agrAshOK','agrAIAOK','agrInsolubleOK','agrArsenicOK','agrLeadOK'])assert(q647[k],k);for(const [k,v] of [['agrMoisture',20.000001],['agrAsh',6.500001],['agrAIA',.500001],['agrInsoluble',1.000001],['agrArsenic',3.000001],['agrLead',5.000001]])assert(!agr({[k]:v})[k+'OK']);assert(agr({agrGelatinTest:false}).issues.some(x=>x.includes('do not replace')));assert(agr({agrUse:false}).issues.some(x=>x.includes('downstream')));assert.equal(rows[289][5],'Gelling Agent or Thickener or Stabilizer Agar');assert.equal(open[0][0],333);console.log('R647 Product 287 Agar identity, BIS gates, composition, metals and additive-sale boundaries passed; SKU HOLD.');

const alg=x=>calc('Gelling Agent or Thickener or Stabilizer Alginic Acid',{...sample,unit:'g',protein:0,carb:90,fat:0,fibre:90,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,algBasis:true,algIdentity:true,algCodes:true,algPurity:91,algMoisture:15,algInsoluble:.2,algAsh:4,algAIA:.5,algEcoli:true,algSalmonella:true,algArsenic:3,algLead:5,algUse:true,algNutrition:true,algLabel:true,algCtr:true,algAllergen:true,algPack:true,algClaims:true,algFutureLabel:true,...x});let q648=alg({});for(const k of ['algPurityOK','algMoistureOK','algInsolubleOK','algAshOK','algAIAOK','algArsenicOK','algLeadOK'])assert(q648[k],k);assert(!alg({algPurity:90.999999}).algPurityOK);for(const [k,v] of [['algMoisture',15.000001],['algInsoluble',.200001],['algAsh',4.000001],['algAIA',.500001],['algArsenic',3.000001],['algLead',5.000001]])assert(!alg({[k]:v})[k+'OK']);assert(alg({algEcoli:false}).issues.some(x=>x.includes('E. coli')));assert(alg({algUse:false}).issues.some(x=>x.includes('downstream')));assert.equal(rows[290][5],'Gelling Agent or Thickener or Stabilizer Alginic Acid');assert.equal(open[0][0],333);console.log('R648 Product 288 Alginic acid identity, purity, composition, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const cal=x=>calc('Gelling Agent or Thickener or Stabilizer Calcium Alginate',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,calBasis:true,calIdentity:true,calCodes:true,calPurity:90,calMoisture:15,calInsoluble:.2,calAsh:18,calTPC:5000,calYM:500,calArsenic:3,calLead:5,calMicroScope:true,calUse:true,calNutrition:true,calLabel:true,calCtr:true,calAllergen:true,calPack:true,calClaims:true,calFutureLabel:true,...x});let q649=cal({});for(const k of ['calPurityOK','calMoistureOK','calInsolubleOK','calAshOK','calTPCOK','calYMOK','calArsenicOK','calLeadOK'])assert(q649[k],k);assert(!cal({calPurity:89.999999}).calPurityOK);for(const [k,v] of [['calMoisture',15.000001],['calInsoluble',.200001],['calTPC',5000.000001],['calYM',500.000001],['calArsenic',3.000001],['calLead',5.000001]])assert(!cal({[k]:v})[k+'OK']);assert(!cal({calAsh:17.999999}).calAshOK);assert(!cal({calAsh:27.000001}).calAshOK);assert(cal({calMicroScope:false}).issues.some(x=>x.includes('do not transfer')));assert.equal(rows[291][5],'Gelling Agent or Thickener or Stabilizer Calcium Alginate');assert.equal(open[0][0],333);console.log('R649 Product 289 Calcium Alginate identity, composition, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const car=x=>calc('Gelling Agent or Thickener or Stabilizer Carrageenan',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,carBasis:true,carIdentity:true,carCodes:true,carLOD:12,carPH:8,carViscosity:5,carSulfate:15,carAsh:15,carAIA:1,carAIM:2,carSolvents:.1,carTPC:5000,carSalmonella:true,carEcoli:true,carCadmium:1.5,carMercury:1,carArsenic:3,carLead:5,carUse:true,carNutrition:true,carLabel:true,carCtr:true,carAllergen:true,carPack:true,carClaims:true,carFutureLabel:true,...x});let q650=car({});for(const k of ['carLODOK','carPHOK','carViscosityOK','carSulfateOK','carAshOK','carAIAOK','carAIMOK','carSolventsOK','carTPCOK','carCadmiumOK','carMercuryOK','carArsenicOK','carLeadOK'])assert(q650[k],k);for(const [k,v] of [['carLOD',12.000001],['carAIA',1.000001],['carAIM',2.000001],['carSolvents',.100001],['carTPC',5000.000001],['carCadmium',1.500001],['carMercury',1.000001],['carArsenic',3.000001],['carLead',5.000001]])assert(!car({[k]:v})[k+'OK']);assert(!car({carPH:7.999999}).carPHOK&&!car({carPH:11.000001}).carPHOK);assert(!car({carViscosity:4.999999}).carViscosityOK);assert(!car({carSulfate:14.999999}).carSulfateOK&&!car({carSulfate:40.000001}).carSulfateOK);assert(!car({carAsh:14.999999}).carAshOK&&!car({carAsh:40.000001}).carAshOK);assert(car({carSalmonella:false}).issues.some(x=>x.includes('Salmonella')));assert.equal(rows[292][5],'Gelling Agent or Thickener or Stabilizer Carrageenan');assert.equal(open[0][0],333);console.log('R650 Product 290 Carrageenan identity, composition, solvents, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const gua=x=>calc('Gelling Agent or Thickener or Stabilizer Guar Gum',{...sample,unit:'g',protein:5,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,guaBasis:true,guaIdentity:true,guaCodes:true,guaPurity:77.5,guaAIM:3,guaAsh:1.5,guaProtein:6,guaStarch:true,guaLOD:12,guaYM:500,guaEcoli:true,guaSalmonella:true,guaTPC:5000,guaArsenic:3,guaLead:2,guaUse:true,guaNutrition:true,guaLabel:true,guaCtr:true,guaAllergen:true,guaPack:true,guaClaims:true,guaFutureLabel:true,...x});let q651=gua({});for(const k of ['guaPurityOK','guaAIMOK','guaAshOK','guaProteinOK','guaLODOK','guaYMOK','guaTPCOK','guaArsenicOK','guaLeadOK'])assert(q651[k],k);assert(!gua({guaPurity:77.499999}).guaPurityOK);for(const [k,v] of [['guaAIM',3.000001],['guaAsh',1.500001],['guaProtein',6.000001],['guaLOD',12.000001],['guaYM',500.000001],['guaTPC',5000.000001],['guaArsenic',3.000001],['guaLead',2.000001]])assert(!gua({[k]:v})[k+'OK']);assert(gua({guaStarch:false}).issues.some(x=>x.includes('BIS')));assert(gua({guaEcoli:false}).issues.some(x=>x.includes('E. coli')));assert(gua({guaSalmonella:false}).issues.some(x=>x.includes('Salmonella')));assert.equal(rows[293][5],'Gelling Agent or Thickener or Stabilizer Guar Gum');assert.equal(open[0][0],333);console.log('R651 Product 291 Guar Gum identity, composition, BIS, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const ara=x=>calc('Gelling Agent or Thickener or Stabilizer Gum Arabic or Acacia Gum',{...sample,unit:'g',protein:0,carb:85,fat:0,fibre:85,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,araBasis:true,araIdentity:true,araCodes:true,araForm:'granular',araLOD:15,araAsh:4,araAIA:.5,araInsoluble:1,araStarch:true,araTannin:true,araSalmonella:true,araEcoli:true,araArsenic:2,araLead:3,araUse:true,araNutrition:true,araLabel:true,araCtr:true,araAllergen:true,araPack:true,araClaims:true,araFutureLabel:true,...x});let q652=ara({});for(const k of ['araLODOK','araAshOK','araAIAOK','araInsolubleOK','araArsenicOK','araLeadOK'])assert(q652[k],k);for(const [k,v] of [['araLOD',15.000001],['araAsh',4.000001],['araAIA',.500001],['araInsoluble',1.000001],['araArsenic',2.000001],['araLead',3.000001]])assert(!ara({[k]:v})[k+'OK']);assert(ara({araForm:'spray',araLOD:10}).araLODOK);assert(!ara({araForm:'spray',araLOD:10.000001}).araLODOK);assert(ara({araStarch:false}).issues.some(x=>x.includes('Starch')));assert(ara({araTannin:false}).issues.some(x=>x.includes('Tannin')));assert(ara({araSalmonella:false}).issues.some(x=>x.includes('Salmonella')));assert.equal(rows[294][5],'Gelling Agent or Thickener or Stabilizer Gum Arabic or Acacia Gum');assert.equal(open[0][0],333);console.log('R652 Product 292 Gum Arabic/Acacia Gum identity, form-specific LOD, BIS, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const gha=x=>calc('Gelling Agent or Thickener or Stabilizer Gum Ghatti',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,ghaBasis:true,ghaIdentity:true,ghaCodes:true,ghaLOD:14,ghaAsh:6,ghaAIA:.5,ghaInsoluble:10,ghaStarch:true,ghaTannin:true,ghaSalmonella:true,ghaEcoli:true,ghaLead:5,ghaArsenic:3,ghaUse:true,ghaNutrition:true,ghaLabel:true,ghaCtr:true,ghaAllergen:true,ghaPack:true,ghaClaims:true,ghaFutureLabel:true,...x});let q653=gha({});for(const k of ['ghaLODOK','ghaAshOK','ghaAIAOK','ghaInsolubleOK','ghaLeadOK','ghaArsenicOK'])assert(q653[k],k);for(const [k,v] of [['ghaLOD',14.000001],['ghaAsh',6.000001],['ghaAIA',.500001],['ghaInsoluble',10.000001],['ghaLead',5.000001],['ghaArsenic',3.000001]])assert(!gha({[k]:v})[k+'OK']);assert(gha({ghaStarch:false}).issues.some(x=>x.includes('Starch')));assert(gha({ghaTannin:false}).issues.some(x=>x.includes('Tannin')));assert(gha({ghaEcoli:false}).issues.some(x=>x.includes('E. coli')));assert.equal(rows[295][5],'Gelling Agent or Thickener or Stabilizer Gum Ghatti');assert.equal(open[0][0],333);console.log('R653 Product 293 Gum Ghatti identity, composition, BIS, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const kar=x=>calc('Gelling Agent or Thickener or Stabilizer Gum Karaya',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,karBasis:true,karIdentity:true,karCodes:true,karLOD:16,karStarchNil:true,karAsh:8,karAIA:1,karAIM:3,karChlorideNil:true,karSulfateNil:true,karVolatile:10,karSwelling:200,karWater:75,karFilth:true,karSalmonella:true,karEcoli:true,karArsenic:3,karLead:2,karUse:true,karNutrition:true,karLabel:true,karCtr:true,karAllergen:true,karPack:true,karClaims:true,karFutureLabel:true,...x});let q654=kar({});for(const k of ['karLODOK','karAshOK','karAIAOK','karAIMOK','karVolatileOK','karSwellingOK','karWaterOK','karArsenicOK','karLeadOK'])assert(q654[k],k);for(const [k,v] of [['karLOD',16.000001],['karAsh',8.000001],['karAIA',1.000001],['karAIM',3.000001],['karArsenic',3.000001],['karLead',2.000001]])assert(!kar({[k]:v})[k+'OK']);for(const [k,v] of [['karVolatile',9.999999],['karSwelling',199.999999],['karWater',74.999999]])assert(!kar({[k]:v})[k+'OK']);assert(kar({karStarchNil:false}).issues.some(x=>x.includes('Starch')));assert(kar({karChlorideNil:false}).issues.some(x=>x.includes('Chlorides')));assert(kar({karSulfateNil:false}).issues.some(x=>x.includes('Sulphates')));assert(kar({karFilth:false}).issues.some(x=>x.includes('animal filth')));assert.equal(rows[296][5],'Gelling Agent or Thickener or Stabilizer Gum Karaya');assert.equal(open[0][0],333);console.log('R654 Product 294 Gum Karaya identity, full 15-parameter specification, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const pec=x=>calc('Gelling Agent or Thickener or Stabilizer Pectin',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,pecBasis:true,pecIdentity:true,pecCodes:true,pecLOD:12,pecSO2:50,pecMethanol:.2,pecEthanol:.3,pecPropanol:.5,pecSolvents:1,pecAIA:1,pecInsolubles:3,pecNitrogen:2.5,pecGalacturonic:65,pecAmidation:25,pecLead:2,pecCopper:300,pecArsenic:5,pecUse:true,pecNutrition:true,pecLabel:true,pecCtr:true,pecAllergen:true,pecPack:true,pecClaims:true,pecFutureLabel:true,...x});let q655=pec({});for(const k of ['pecLODOK','pecSO2OK','pecMethanolOK','pecEthanolOK','pecPropanolOK','pecSolventsOK','pecAIAOK','pecInsolublesOK','pecNitrogenOK','pecGalacturonicOK','pecAmidationOK','pecLeadOK','pecCopperOK','pecArsenicOK','pecSolventReconcileOK'])assert(q655[k],k);for(const [k,v] of [['pecLOD',12.000001],['pecSO2',50.000001],['pecMethanol',1.000001],['pecEthanol',1.000001],['pecPropanol',1.000001],['pecSolvents',1.000001],['pecAIA',1.000001],['pecInsolubles',3.000001],['pecNitrogen',2.500001],['pecAmidation',25.000001],['pecLead',2.000001],['pecCopper',300.000001],['pecArsenic',5.000001]])assert(!pec({[k]:v})[k+'OK']);assert(!pec({pecGalacturonic:64.999999}).pecGalacturonicOK);assert(!pec({pecMethanol:.4,pecEthanol:.4,pecPropanol:.3,pecSolvents:1}).pecSolventReconcileOK);assert.equal(rows[297][5],'Gelling Agent or Thickener or Stabilizer Pectin');assert.equal(open[0][0],333);console.log('R655 Product 295 Pectin identity, complete 14-criterion specification, solvent reconciliation and additive-sale boundaries passed; SKU HOLD.');

const tra=x=>calc('Gelling Agent or Thickener or Stabilizer Tragacanth Gum',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:80,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:20,sat:0,trans:0,animal:false,chol:0,serving:5,pack:500,traBasis:true,traIdentity:true,traCodes:true,traLOD:10,traAsh:4,traAIA:.5,traStarch:true,traTannin:true,traViscosity:250,traKaraya:true,traSalmonella:true,traEcoli:true,traLead:2,traArsenic:3,traUse:true,traNutrition:true,traLabel:true,traCtr:true,traAllergen:true,traPack:true,traClaims:true,traFutureLabel:true,...x});let q656=tra({});for(const k of ['traLODOK','traAshOK','traAIAOK','traViscosityOK','traLeadOK','traArsenicOK'])assert(q656[k],k);for(const [k,v] of [['traLOD',10.000001],['traAsh',4.000001],['traAIA',.500001],['traLead',2.000001],['traArsenic',3.000001]])assert(!tra({[k]:v})[k+'OK']);assert(!tra({traViscosity:249.999999}).traViscosityOK);assert(tra({traStarch:false}).issues.some(x=>x.includes('Starch')));assert(tra({traTannin:false}).issues.some(x=>x.includes('Tannin')));assert(tra({traKaraya:false}).issues.some(x=>x.includes('Karaya')));assert(tra({traSalmonella:false}).issues.some(x=>x.includes('Salmonella')));assert.equal(rows[298][5],'Gelling Agent or Thickener or Stabilizer Tragacanth Gum');assert.equal(open[0][0],333);console.log('R656 Product 296 Tragacanth Gum identity, complete 11-criterion specification, BIS, microbiology, metals and additive-sale boundaries passed; SKU HOLD.');

const gin=x=>calc('Gin',{...sample,unit:'ml',protein:0,carb:0,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:40,sugar:0,added:0,sodium:0,kcal:0,sat:0,trans:0,animal:false,chol:0,serving:30,pack:750,ginBasis:true,ginIdentity:true,ginRoute:'standard',ginABV:36,ginDeclared:37,ginPackMl:750,ginResidue:2.5,ginAcid:10,ginHigher:100,ginMethanol:20,ginEsters:30,ginFurfural:12,ginAldehydes:20,ginArsenic:.25,ginCadmium:.01,ginCopper:5,ginLead:.2,ginMercury:.25,ginGeneral:true,ginMatured:false,ginAddUsed:false,ginEnergyDeclared:false,ginLabel:true,ginNoHealth:true,ginPack:true,ginMicro:true,ginClaims:true,...x});let q657=gin({});for(const k of ['ginABVOK','ginToleranceOK','ginResidueOK','ginAcidOK','ginHigherOK','ginMethanolOK','ginEstersOK','ginFurfuralOK','ginAldehydesOK','ginArsenicOK','ginCadmiumOK','ginCopperOK','ginLeadOK','ginMercuryOK'])assert(q657[k],k);assert(!gin({ginABV:35.999999}).ginABVOK);assert(!gin({ginABV:50.000001}).ginABVOK);for(const [k,v] of [['ginResidue',2.500001],['ginAcid',10.000001],['ginHigher',100.000001],['ginMethanol',20.000001],['ginEsters',30.000001],['ginFurfural',12.000001],['ginAldehydes',20.000001],['ginArsenic',.250001],['ginCadmium',.010001],['ginCopper',5.000001],['ginLead',.200001],['ginMercury',.250001]])assert(!gin({[k]:v})[k+'OK']);assert(gin({ginRoute:'flavoured',ginResidue:25}).ginResidueOK);assert(!gin({ginRoute:'flavoured',ginResidue:25.000001}).ginResidueOK);assert(gin({ginABV:35.5,ginDeclared:37,ginPackMl:90}).ginToleranceOK);assert(!gin({ginABV:35.499999,ginDeclared:37,ginPackMl:90}).ginToleranceOK);assert(!gin({ginABV:38.000001,ginDeclared:37,ginPackMl:90}).ginToleranceOK);assert(gin({ginMatured:true,ginMaturedEvidence:false}).issues.some(x=>x.includes('Matured/aged')));assert(gin({ginEnergyDeclared:true,ginEnergyEvidence:false}).issues.some(x=>x.includes('full nutrition panel')));assert.equal(rows[299][5],'Gin');assert.equal(open[0][0],333);console.log('R657 Product 297 Gin identity, Table 1, ABV tolerance, residue routes and labelling boundaries passed; SKU HOLD.');

const gco=x=>calc('Ginger Cocktail',{...sample,unit:'ml',protein:0,carb:35,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:30,added:30,sodium:5,kcal:140,sat:0,trans:0,animal:false,chol:0,serving:30,pack:750,gcoBasis:true,gcoSource:'juice',gcoIdentity:true,gcoExtraneous:true,gcoDilution:true,gcoTSS:30,gcoFill:90,gcoNonRigid:false,gcoAddEvidence:true,gcoMicroRoute:true,gcoCtr:true,gcoAllergen:true,gcoNutrition:true,gcoPack:true,gcoLabel:true,gcoFutureLabel:true,gcoClaims:true,...x});let q658=gco({});assert(q658.gcoTSSOK&&q658.gcoFillOK);assert(!gco({gcoTSS:29.999999}).gcoTSSOK);assert(!gco({gcoFill:89.999999}).gcoFillOK);assert(!gco({gcoNonRigid:true,gcoFill:null}).missing.includes('rigid-container fill % water capacity'));for(const k of ['gcoIdentity','gcoExtraneous','gcoDilution','gcoAddEvidence','gcoMicroRoute'])assert(gco({[k]:false}).issues.length>q658.issues.length,k);assert(gco({gcoSource:''}).missing.some(x=>x.includes('ginger juice')));assert.equal(rows[300][5],'Ginger Cocktail');assert.equal(open[0][0],333);console.log('R658 Product 298 Ginger Cocktail identity, TSS, fill, additive and process-microbiology boundaries passed; SKU HOLD.');

const gpa=x=>calc('Ginger paste',{...sample,unit:'g',protein:2,carb:15,fat:1,fibre:2,polyols:0,erythritol:0,organic:1,ethanol:0,sugar:3,added:0,sodium:500,kcal:77,sat:.2,trans:0,animal:false,chol:0,serving:10,pack:200,gpaBasis:true,gpaIdentity:true,gpaTSS:3,gpaAcid:1,gpaColour:'caramel',gpaFill:90,gpaNonRigid:false,gpaAddEvidence:true,gpaMicroRoute:true,gpaCtr:true,gpaAllergen:true,gpaNutrition:true,gpaPack:true,gpaLabel:true,gpaFutureLabel:true,gpaClaims:true,...x});let q659=gpa({});assert(q659.gpaTSSOK&&q659.gpaAcidOK&&q659.gpaFillOK);assert(!gpa({gpaTSS:2.999999}).gpaTSSOK);assert(!gpa({gpaAcid:.999999}).gpaAcidOK);assert(!gpa({gpaFill:89.999999}).gpaFillOK);assert(gpa({gpaColour:'other'}).issues.some(x=>x.includes('natural or synthetic')));assert(!gpa({gpaColour:'none'}).issues.some(x=>x.includes('natural or synthetic')));assert(gpa({gpaIdentity:false}).issues.some(x=>x.includes('rhizome')));assert(gpa({gpaAddEvidence:false}).issues.some(x=>x.includes('04.2.2.6')));assert(gpa({gpaMicroRoute:false}).issues.some(x=>x.includes('acidity alone')));assert.equal(rows[301][5],'Ginger paste');assert.equal(open[0][0],333);console.log('R659 Product 299 Ginger paste salt-free TSS, acidity, colour, fill and process-microbiology boundaries passed; SKU HOLD.');

const gml=x=>calc('Goat Milk',{...sample,unit:'ml',protein:3.5,carb:4.5,fat:3,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:4.5,added:0,sodium:50,kcal:59,sat:2,trans:0,animal:true,chol:10,serving:200,pack:500,gmlBasis:true,gmlIdentity:true,gmlProcess:'pasteurized',gmlFat:3,gmlSNF:8,gmlSodiumSNF:650,gmlUrea:700,gmlAFM1:.5,gmlMelamine:2.5,gmlNoAdd:true,gmlClassHeatLabel:true,gmlLogo:true,gmlAPC:'30000,30001,30002,30000,50000',gmlColiform:'9.99,9,8,7,6',gmlSalmonella:true,gmlListeria:true,gmlCommercialSterility:true,gmlRawMicro:true,gmlCtr:true,gmlAllergen:true,gmlNutrition:true,gmlPack:true,gmlLabel:true,gmlFutureLabel:true,gmlClaims:true,...x});let q660=gml({});for(const k of ['gmlFatOK','gmlSNFOK','gmlSodiumSNFOK','gmlUreaOK','gmlAFM1OK','gmlMelamineOK','gmlAPCOK','gmlColiformOK'])assert(q660[k],k);assert(!gml({gmlFat:2.999999}).gmlFatOK);assert(!gml({gmlSNF:7.999999}).gmlSNFOK);for(const [k,v] of [['gmlSodiumSNF',650.000001],['gmlUrea',700.000001],['gmlAFM1',.500001],['gmlMelamine',2.500001]])assert(!gml({[k]:v})[k+'OK']);assert(!gml({gmlAPC:'30001,30002,30003,30004,50000'}).gmlAPCOK);assert(!gml({gmlColiform:'10,9,8,7,6'}).gmlColiformOK);assert(gml({gmlNoAdd:false}).issues.some(x=>x.includes('shall not contain')));let uht=gml({gmlProcess:'sterilized',gmlAPC:'',gmlColiform:'',gmlCommercialSterility:true});assert(!uht.missing.some(x=>x.includes('APC five')));assert(gml({gmlProcess:'sterilized',gmlCommercialSterility:false}).issues.some(x=>x.includes('commercial-sterility')));assert(gml({gmlProcess:'raw',gmlRawMicro:false}).issues.some(x=>x.includes('raw-milk')));assert.equal(rows[302][5],'Goat Milk');assert.equal(open[0][0],333);console.log('R660 Product 300 Goat Milk species, composition, urea, contaminants, labelling and heat-treatment microbiology boundaries passed; SKU HOLD.');

const gsy=x=>calc('Golden Syrup',{...sample,unit:'g',protein:0,carb:80,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:78,added:78,sodium:20,kcal:320,sat:0,trans:0,animal:false,chol:0,serving:20,pack:500,gsyBasis:true,gsyIdentity:true,gsyMoisture:25,gsyAsh:2.5,gsyInvert:72,gsyBicarb:false,gsyBicarbFoodGrade:false,gsyAddUsed:false,gsyAddEvidence:false,gsyMicroRoute:true,gsyCtr:true,gsyAllergen:true,gsyNutrition:true,gsyPack:true,gsyLabel:true,gsyFutureLabel:true,gsyClaims:true,...x});let q661=gsy({});assert(q661.gsyMoistureOK&&q661.gsyAshOK&&q661.gsyInvertOK);assert(!gsy({gsyMoisture:25.000001}).gsyMoistureOK);assert(!gsy({gsyAsh:2.500001}).gsyAshOK);assert(!gsy({gsyInvert:71.999999}).gsyInvertOK);assert(gsy({gsyIdentity:false}).issues.some(x=>x.includes('crystallisation')));assert(gsy({gsyBicarb:true,gsyBicarbFoodGrade:false}).issues.some(x=>x.includes('food-grade')));assert(gsy({gsyAddUsed:true,gsyAddEvidence:false}).issues.some(x=>x.includes('11.3')));assert(gsy({gsyMicroRoute:false}).issues.some(x=>x.includes('invent')));assert.equal(rows[303][5],'Golden Syrup');assert.equal(open[0][0],333);console.log('R661 Product 301 Golden Syrup identity, moisture, ash, invert-sugar, clarification and evidence boundaries passed; SKU HOLD.');

const gou=x=>calc('Gouda Cheese',{...sample,unit:'g',protein:25,carb:2,fat:30,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:700,kcal:378,sat:20,trans:0,animal:true,chol:100,serving:25,pack:200,gouBasis:true,gouIdentity:true,gouHeat:true,gouMoisture:43,gouFatDM:48,gouCoating:'wax',gouRemoveDecl:true,gouAddUsed:false,gouAddEvidence:false,gouColiform:'100,101,102,500,100',gouStaph:'10,11,12,100,10',gouYM:'100,101,102,500,100',gouEcoli:'9.99,9,8,7,6',gouSalmonella:true,gouListeria:true,gouCtr:true,gouAllergen:true,gouNutrition:true,gouPack:true,gouLabel:true,gouFutureLabel:true,gouClaims:true,...x});let q662=gou({});for(const k of ['gouMoistureOK','gouFatDMOK','gouColiformOK','gouStaphOK','gouYMOK','gouEcoliOK'])assert(q662[k],k);assert(!gou({gouMoisture:43.000001}).gouMoistureOK);assert(!gou({gouFatDM:47.999999}).gouFatDMOK);assert(!gou({gouColiform:'501,100,100,100,100'}).gouColiformOK);assert(!gou({gouStaph:'101,10,10,10,10'}).gouStaphOK);assert(!gou({gouYM:'500,500,101,101,101'}).gouYMOK);assert(!gou({gouEcoli:'10,9,8,7,6'}).gouEcoliOK);assert(gou({gouCoating:'wax',gouRemoveDecl:false}).issues.some(x=>x.includes('OUTER PACKING')));assert(!gou({gouCoating:'oil',gouRemoveDecl:false}).issues.some(x=>x.includes('OUTER PACKING')));assert(gou({gouAddUsed:true,gouAddEvidence:false}).issues.some(x=>x.includes('01.6.2.1')));assert.equal(rows[304][5],'Gouda Cheese');assert.equal(open[0][0],333);console.log('R662 Product 302 Gouda Cheese identity, composition, coating and operative cheese microbiology boundaries passed; SKU HOLD.');

const gte=x=>calc('Green Tea',{...sample,unit:'g',protein:20,carb:50,fat:5,fibre:16.5,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:5,kcal:325,sat:1,trans:0,animal:false,chol:0,serving:2,pack:100,gteBasis:true,gteIdentity:true,gtePurity:true,gteAsh:4,gteWSAsh:45,gteAlk:1,gteAIA:1,gteExtract:32,gteFibre:16.5,gteCatechins:9,gteFlavour:'none',gteFlavourDecl:false,gteTeaBoard:false,gteMicro:true,gteCtr:true,gteAllergen:true,gteNutrition:true,gtePack:true,gteLabel:true,gteFutureLabel:true,gteClaims:true,...x});let q663=gte({});for(const k of ['gteAshOK','gteWSAshOK','gteAlkOK','gteAIAOK','gteExtractOK','gteFibreOK','gteCatechinsOK'])assert(q663[k],k);assert(gte({gteAsh:8}).gteAshOK&&!gte({gteAsh:8.000001}).gteAshOK);assert(!gte({gteAsh:3.999999}).gteAshOK);assert(!gte({gteWSAsh:44.999999}).gteWSAshOK);assert(gte({gteAlk:3}).gteAlkOK&&!gte({gteAlk:3.000001}).gteAlkOK);assert(!gte({gteAIA:1.000001}).gteAIAOK);assert(!gte({gteExtract:31.999999}).gteExtractOK);assert(!gte({gteFibre:16.500001}).gteFibreOK);assert(gte({gteCatechins:19}).gteCatechinsOK&&!gte({gteCatechins:19.000001}).gteCatechinsOK);assert(gte({gteFlavour:'other'}).issues.some(x=>x.includes('only natural')));assert(gte({gteFlavour:'natural',gteFlavourDecl:false,gteTeaBoard:false}).issues.some(x=>x.includes('Tea Board')));assert(gte({gteMicro:false}).issues.some(x=>x.includes('invent')));assert.equal(rows[305][5],'Green Tea');assert.equal(open[0][0],333);console.log('R663 Product 303 Green Tea identity, seven dry-basis analytical, flavour and non-invented microbiology boundaries passed; SKU HOLD.');

const gkn=x=>calc('Groundnut kernel (deshelled)',{...sample,unit:'g',protein:26,carb:16,fat:49,fibre:9,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:4,added:0,sodium:18,kcal:567,sat:7,trans:0,animal:false,chol:0,serving:25,pack:500,gknBasis:true,gknIdentity:true,gknSeeds:true,gknPurity:true,gknMoisture:7,gknDamaged:5,gknAflatoxinTotal:15,gknAflatoxinB1:10,gknCtrClass:true,gknMicroRoute:'fresh',gknMicroEvidence:true,gknOtherAddUsed:false,gknOtherAddEvidence:false,gknAllergen:true,gknNutrition:true,gknPack:true,gknLabel:true,gknFutureLabel:true,gknClaims:true,...x});let q664=gkn({});for(const k of ['gknMoistureOK','gknDamagedOK','gknAflatoxinTotalOK','gknAflatoxinB1OK'])assert(q664[k],k);assert(!gkn({gknMoisture:7.000001}).gknMoistureOK);assert(!gkn({gknDamaged:5.000001}).gknDamagedOK);assert(!gkn({gknAflatoxinTotal:15.000001}).gknAflatoxinTotalOK);assert(!gkn({gknAflatoxinB1:10.000001}).gknAflatoxinB1OK);assert(gkn({gknAflatoxinTotal:9,gknAflatoxinB1:10}).issues.some(x=>x.includes('cannot exceed')));assert(gkn({gknPurity:false}).issues.some(x=>x.includes('preservatives')));assert(gkn({gknMicroRoute:'', gknMicroEvidence:false}).issues.some(x=>x.includes('Table 4')));assert(gkn({gknOtherAddUsed:true,gknOtherAddEvidence:false}).issues.some(x=>x.includes('04.1.2.2')));assert.equal(rows[306][5],'Groundnut kernel (deshelled)');assert.equal(open[0][0],333);console.log('R664 Product 304 Groundnut kernel identity, composition, aflatoxin, microbiology-route and additive boundaries passed; SKU HOLD.');

const guj=x=>calc('Gur or Jaggery',{...sample,unit:'g',protein:0,carb:95,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:90,added:90,sodium:25,kcal:380,sat:0,trans:0,animal:false,chol:0,serving:20,pack:500,gujBasis:true,gujSource:'palmyra',gujForm:'solid',gujIdentity:true,gujTotalSugar:90,gujSucrose:60,gujExtraneous:2,gujAsh:6,gujAIA:.5,gujMoisture:10,gujBicarb:false,gujBicarbFoodGrade:false,gujAddUsed:false,gujAddEvidence:false,gujMicro:true,gujCtr:true,gujAllergen:true,gujNutrition:true,gujPack:true,gujLabel:true,gujFutureLabel:true,gujClaims:true,...x});let q665=guj({});for(const k of ['gujTotalSugarOK','gujSucroseOK','gujExtraneousOK','gujAshOK','gujAIAOK','gujMoistureOK'])assert(q665[k],k);assert(!guj({gujTotalSugar:89.999999}).gujTotalSugarOK);assert(!guj({gujSucrose:59.999999}).gujSucroseOK);assert(!guj({gujExtraneous:2.000001}).gujExtraneousOK);assert(!guj({gujAsh:6.000001}).gujAshOK);assert(!guj({gujAIA:.500001}).gujAIAOK);assert(!guj({gujMoisture:10.000001}).gujMoistureOK);assert(!guj({gujForm:'liquid',gujMoisture:25}).issues.some(x=>x.includes('moisture % for')));assert(guj({gujSource:'cane'}).issues.some(x=>x.includes('do not route cane')));assert(guj({gujBicarb:true,gujBicarbFoodGrade:false}).issues.some(x=>x.includes('food grade')));assert(guj({gujMicro:false}).issues.some(x=>x.includes('cane-jaggery')));assert.equal(rows[307][5],'Gur or Jaggery');assert.equal(open[0][0],333);console.log('R665 Product 305 Gur or Jaggery source, dry-basis chemistry, conditional moisture and clarification boundaries passed; SKU HOLD.');

const har=x=>calc('Harrisa (Red Hot Pepper Paste)',{...sample,unit:'g',protein:2,carb:10,fat:1,fibre:3,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:5,added:0,sodium:600,kcal:57,sat:0,trans:0,animal:false,chol:0,serving:20,pack:200,harBasis:true,harIdentity:true,harIngredients:true,harQuality:true,harSensory:true,harSieve:true,harAcidity:3.6,harDryExtract:14,harSalt:1.5,harAIA:.15,harPackType:'rigid',harFill:90,harFlexibleFull:false,harNoAdditives:true,harAPC:'100,100,100,1000,100',harYM:'50,50,50,100,50',harEntero:true,harStaph:true,harSalmonella:true,harListeria:true,harSTEC:true,harVibrio:true,harCtr:true,harAllergen:true,harNutrition:true,harPack:true,harLabel:true,harFutureLabel:true,harClaims:true,...x});let q666=har({});for(const k of ['harAcidityOK','harDryExtractOK','harSaltOK','harAIAOK','harFillOK','harAPCOK','harYMOK'])assert(q666[k],k);assert(!har({harAcidity:3.600001}).harAcidityOK);assert(!har({harDryExtract:13.999999}).harDryExtractOK);assert(!har({harSalt:1.500001}).harSaltOK);assert(!har({harAIA:.150001}).harAIAOK);assert(!har({harFill:89.999999}).harFillOK);assert(!har({harAPC:'1001,100,100,100,100'}).harAPCOK);assert(!har({harAPC:'101,102,103,100,100'}).harAPCOK);assert(!har({harYM:'101,50,50,50,50'}).harYMOK);assert(har({harPackType:'flexible',harFlexibleFull:false}).issues.some(x=>x.includes('commercially practicable')));assert(har({harNoAdditives:false}).issues.some(x=>x.includes('No additives')));assert(har({harSieve:false}).issues.some(x=>x.includes('2 mm')));assert.equal(rows[308][5],'Harrisa (Red Hot Pepper Paste)');assert.equal(open[0][0],333);console.log('R666 Product 306 Harrisa identity, chemistry, fill, zero-additive and thermal-process microbiology boundaries passed; SKU HOLD.');

const hav=x=>calc('Havarti Cheese',{...sample,unit:'g',protein:24,carb:2,fat:30,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:700,kcal:374,sat:19,trans:0,animal:true,chol:95,serving:25,pack:200,havBasis:true,havIdentity:true,havHeat:true,havVariant:'standard',havMoisture:48,havFatDM:45,havCoating:'polyfilm',havRemoveDecl:true,havAddUsed:false,havAddEvidence:false,havColiform:'100,101,102,500,100',havStaph:'10,11,12,100,10',havYM:'100,101,102,500,100',havEcoli:'9.99,9,8,7,6',havSalmonella:true,havListeria:true,havCtr:true,havAllergen:true,havNutrition:true,havPack:true,havLabel:true,havFutureLabel:true,havClaims:true,...x});let q667=hav({});for(const k of ['havMoistureOK','havFatDMOK','havColiformOK','havStaphOK','havYMOK','havEcoliOK'])assert(q667[k],k);assert(!hav({havMoisture:48.000001}).havMoistureOK);assert(!hav({havFatDM:44.999999}).havFatDMOK);assert(hav({havVariant:'30',havMoisture:53,havFatDM:30}).havMoistureOK);assert(!hav({havVariant:'30',havFatDM:29.999999}).havFatDMOK);assert(hav({havVariant:'60',havMoisture:60,havFatDM:60}).havFatDMOK);assert(!hav({havVariant:'60',havMoisture:60.000001}).havMoistureOK);assert(hav({havCoating:'polyfilm',havRemoveDecl:false}).issues.some(x=>x.includes('OUTER PACKING')));assert(!hav({havCoating:'none',havRemoveDecl:false}).issues.some(x=>x.includes('OUTER PACKING')));assert(!hav({havEcoli:'10,9,8,7,6'}).havEcoliOK);assert.equal(rows[309][5],'Havarti Cheese');assert.equal(open[0][0],333);console.log('R667 Product 307 Havarti variants, composition, outer-packing and cheese microbiology boundaries passed; SKU HOLD.');

const hps=x=>calc('Hemp seed',{...sample,unit:'g',protein:31,carb:9,fat:46,fibre:4,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:5,kcal:574,sat:4,trans:0,animal:false,chol:0,serving:20,pack:200,hpsBasis:true,hpsIdentity:true,hpsNDPS:true,hpsMoisture:7,hpsProtein:30,hpsFat:45,hpsAsh:6,hpsTHC:5,hpsCBD:75,hpsNatural:true,hpsNotInfant:true,hpsLabelRules:true,hpsAddUsed:false,hpsAddEvidence:false,hpsMicro:true,hpsCtr:true,hpsAllergen:true,hpsNutrition:true,hpsPack:true,hpsLabel:true,hpsFutureLabel:true,hpsClaims:true,...x});let q668=hps({});for(const k of ['hpsMoistureOK','hpsProteinOK','hpsFatOK','hpsAshOK','hpsTHCOK','hpsCBDOK'])assert(q668[k],k);for(const [k,v] of [['hpsMoisture',7.000001],['hpsAsh',6.000001],['hpsTHC',5.000001],['hpsCBD',75.000001]])assert(!hps({[k]:v})[k+'OK']);assert(!hps({hpsProtein:29.999999}).hpsProteinOK);assert(!hps({hpsFat:44.999999}).hpsFatOK);assert(hps({hpsLabelRules:false}).issues.some(x=>x.includes('psychoactive')));assert(hps({hpsMicro:false}).issues.some(x=>x.includes('no hemp-specific')));assert.equal(rows[310][5],'Hemp seed');assert.equal(open[0][0],333);console.log('R668 Product 308 Hemp seed identity, composition, cannabinoid and label boundaries passed; SKU HOLD.');

const hpf=x=>calc('Hemp seed flour',{...sample,unit:'g',protein:33,carb:30,fat:12,fibre:25,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:3,added:0,sodium:10,kcal:360,sat:2,trans:0,animal:false,chol:0,serving:20,pack:200,hpfBasis:true,hpfIdentity:true,hpfNDPS:true,hpfDeoiled:true,hpfDeoiledDecl:true,hpfTHC:5,hpfCBD:75,hpfNatural:true,hpfNotInfant:true,hpfNoSeedLimits:true,hpfLabelRules:true,hpfAddUsed:false,hpfAddEvidence:false,hpfMicro:true,hpfCtr:true,hpfAllergen:true,hpfNutrition:true,hpfPack:true,hpfLabel:true,hpfFutureLabel:true,hpfClaims:true,...x});let q669=hpf({});assert(q669.hpfTHCOK&&q669.hpfCBDOK);assert(!hpf({hpfTHC:5.000001}).hpfTHCOK);assert(!hpf({hpfCBD:75.000001}).hpfCBDOK);assert(hpf({hpfDeoiled:true,hpfDeoiledDecl:false}).issues.some(x=>x.includes('Deoiled hemp seed flour')));assert(!hpf({hpfDeoiled:false,hpfDeoiledDecl:false}).issues.some(x=>x.includes('Deoiled hemp seed flour')));assert(hpf({hpfNoSeedLimits:false}).issues.some(x=>x.includes('Do not transfer')));assert(hpf({hpfLabelRules:false}).issues.some(x=>x.includes('psychoactive')));assert.equal(rows[311][5],'Hemp seed flour');assert.equal(open[0][0],333);console.log('R669 Product 309 Hemp seed flour identity, deoiled declaration, cannabinoid and non-transfer boundaries passed; SKU HOLD.');

const hpo=x=>calc('Hemp seed oil',{...sample,unit:'g',protein:0,carb:0,fat:100,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:900,sat:9,trans:0,animal:false,chol:0,serving:10,pack:250,hpoBasis:true,hpoIdentity:true,hpoNDPS:true,hpoFFA:.5,hpoPV:10,hpoTHC:10,hpoCBD:75,hpoNatural:true,hpoNotInfant:true,hpoLabelRules:true,hpoAddUsed:false,hpoAddEvidence:false,hpoMicro:true,hpoCtr:true,hpoAllergen:true,hpoNutrition:true,hpoPack:true,hpoLabel:true,hpoFutureLabel:true,hpoClaims:true,...x});let q670=hpo({});for(const k of ['hpoFFAOK','hpoPVOK','hpoTHCOK','hpoCBDOK'])assert(q670[k],k);for(const [k,v] of [['hpoFFA',.500001],['hpoPV',10.000001],['hpoTHC',10.000001],['hpoCBD',75.000001]])assert(!hpo({[k]:v})[k+'OK']);assert(hpo({hpoLabelRules:false}).issues.some(x=>x.includes('psychoactive')));assert(hpo({hpoMicro:false}).issues.some(x=>x.includes('no hemp-oil-specific')));assert.equal(rows[312][5],'Hemp seed oil');assert.equal(open[0][0],333);console.log('R670 Product 310 Hemp seed oil identity, quality, cannabinoid and presentation boundaries passed; SKU HOLD.');

const hny=x=>calc('Honey',{...sample,unit:'g',protein:.3,carb:82,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:82,added:0,sodium:4,kcal:328,sat:0,trans:0,animal:true,chol:0,serving:20,pack:500,hnyBasis:true,hnyIdentity:true,hnyClass:'ordinary',hnyPressed:'no',hnyConductClass:'nonhoneydew',hnySG:1.35,hnyMoisture:20,hnyTRS:65,hnySucrose:5,hnyFG:.95,hnyAsh:.5,hnyAcid:.2,hnyFree:50,hnyHMF:80,hnyDiastase:3,hnyInsoluble:.1,hnyC4:7,hnyPollen:5000,hnyOligo:.7,hnyProline:180,hnyConduct:.8,hnyAFGP:true,hnyPollenIntegrity:true,hnyAdditiveFree:true,hnyMicro:true,hnyCtr:true,hnyAllergen:true,hnyNutrition:true,hnyPack:true,hnyLabel:true,hnyFutureLabel:true,hnyClaims:true,...x});let q671=hny({});for(const k of ['hnySGOK','hnyMoistureOK','hnyTRSOK','hnySucroseOK','hnyFGOK','hnyAshOK','hnyAcidOK','hnyFreeOK','hnyHMFOK','hnyDiastaseOK','hnyInsolubleOK','hnyC4OK','hnyPollenOK','hnyOligoOK','hnyProlineOK','hnyConductOK'])assert(q671[k],k);assert(!hny({hnySG:1.349999}).hnySGOK);assert(!hny({hnyHMF:80.000001}).hnyHMFOK);assert(!hny({hnyPollen:4999.999}).hnyPollenOK);assert(hny({hnyClass:'carvia',hnyTRS:60,hnySucrose:10}).hnySucroseOK);assert(!hny({hnyClass:'carvia',hnySucrose:10.000001}).hnySucroseOK);assert(hny({hnyClass:'blend',hnyTRS:45}).hnyTRSOK);assert(hny({hnyPressed:'yes',hnyInsoluble:.5}).hnyInsolubleOK);assert(!hny({hnyPressed:'yes',hnyInsoluble:.500001}).hnyInsolubleOK);assert(hny({hnyConductClass:'honeydew',hnyConduct:.8}).hnyConductOK);assert(!hny({hnyConductClass:'honeydew',hnyConduct:.799999}).hnyConductOK);assert.equal(rows[313][5],'Honey');assert.equal(open[0][0],333);console.log('R671 Product 311 Honey identity, class, authenticity and composition boundaries passed; SKU HOLD.');

const mead=x=>calc('Honey wine or Mead',{...sample,unit:'ml',protein:0,carb:8,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:8,sugar:8,added:0,sodium:5,kcal:90,sat:0,trans:0,animal:true,chol:0,serving:100,pack:750,meadBasis:true,meadIdentity:true,meadABV:4,meadExtract:50,meadVolatile:1.2,meadHigher:2,meadTotalAcid:10,meadMethanol:400,meadEsters:3,meadAldehydes:1,meadArsenic:.25,meadCadmium:.01,meadCopper:5,meadIron:5,meadLead:.2,meadOTA:20,meadQuality:true,meadPreservation:true,meadMicro:true,meadAdd:true,meadLabel:true,meadSulphite:true,meadFining:true,meadNutritionLabel:true,meadNoHealth:true,meadPack:true,...x});let q672=mead({});for(const k of ['meadABVOK','meadExtractOK','meadVolatileOK','meadHigherOK','meadTotalAcidOK','meadMethanolOK','meadEstersOK','meadAldehydesOK','meadArsenicOK','meadCadmiumOK','meadCopperOK','meadIronOK','meadLeadOK','meadOTAOK'])assert(q672[k],k);assert(mead({meadABV:15.5}).meadABVOK);assert(!mead({meadABV:3.999999}).meadABVOK);assert(!mead({meadABV:15.500001}).meadABVOK);for(const [k,v] of [['meadExtract',50.000001],['meadVolatile',1.200001],['meadHigher',2.000001],['meadTotalAcid',10.000001],['meadMethanol',400.000001],['meadEsters',3.000001],['meadAldehydes',1.000001],['meadArsenic',.250001],['meadCadmium',.010001],['meadCopper',5.000001],['meadIron',5.000001],['meadLead',.200001],['meadOTA',20.000001]])assert(!mead({[k]:v})[k+'OK'],k);assert(mead({meadEsters:.200001}).meadEstersOK);assert(mead({meadIdentity:false}).issues.some(x=>x.includes('no other carbohydrate')));assert.equal(rows[314][5],'Honey wine or Mead');assert.equal(open[0][0],333);console.log('R672 Product 312 Honey wine or Mead identity, ABV and effective Table 2 boundaries passed; SKU HOLD.');

const him=x=>calc('Hypoallergenic infant milk substitutes',{...sample,unit:'g',protein:14,carb:55,fat:24,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:10,added:0,sodium:180,kcal:492,sat:7,trans:0,animal:true,chol:10,serving:25,pack:400,himBasis:true,himRoute:'infant',himAgeMin:0,himAgeMax:6,himProtein:'whey',himHydrolysis:true,himBaseline:true,himNoBlanketExemption:true,himNoMilk:false,himNoMilkLabel:false,himAllergyUse:true,himAllergyLabel:true,himAdd:true,himNoPAC:true,himAPC:'500,500,5000,500,500',himSA:'9,9,9,9,9',himYM:'9,9,9,9,9',himColiform:false,himEcoli:false,himSalmonella:true,himListeria:true,himBC:true,himSRC:true,himCronobacter:true,himCtr:true,himAllergen:true,himNutrition:true,himPack:true,himLabel:true,himFutureLabel:true,himClaims:true,...x});let q673=him({});for(const k of ['himAgeMinOK','himAgeMaxOK','himAPCOK','himSAOK','himYMOK'])assert(q673[k],k);assert(him({himProtein:'partial'}).issues.some(x=>x.includes('extensively')));assert(him({himNoMilk:true,himNoMilkLabel:false}).issues.some(x=>x.includes('CONTAINS NO MILK')));assert(him({himAllergyLabel:false}).issues.some(x=>x.includes('capital/bold')));assert(!him({himAPC:'5001,500,500,500,500'}).himAPCOK);assert(!him({himSA:'10,9,9,9,9'}).himSAOK);let f=him({himRoute:'follow',himAgeMin:6,himAgeMax:24,himAPC:'1000,1000,10000,1000,1000',himColiform:true,himEcoli:true,himCronobacter:false});assert(f.himAPCOK&&!f.issues.some(x=>x.includes('Cronobacter')));assert(him({himRoute:'follow',himAgeMin:5.999999}).issues.some(x=>x.includes('below six')));assert.equal(rows[315][5],'Hypoallergenic infant milk substitutes');assert.equal(open[0][0],333);console.log('R673 Product 313 hypoallergenic formula identity, route, microbiology and declaration boundaries passed; SKU HOLD.');

const icr=x=>calc('Ice Cream, Kulfi, Chocolate Ice Cream, Softy Ice-Cream, Milk Ice, Milk Lolly and Dried Ice Cream Mix',{...sample,unit:'g',protein:3.5,carb:25,fat:10,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:20,added:15,sodium:80,kcal:204,sat:6,trans:0,animal:true,chol:35,serving:100,pack:500,icrBasis:true,icrRoute:'regular',icrIdentity:true,icrIngredients:true,icrSolids:36,icrWeight:525,icrFat:10,icrProtein:3.5,icrMoisture:null,icrPortion:true,icrAddUsed:false,icrAdd:false,icrAPC:'100000,100000,200000,100000,100000',icrColiform:'10,10,100,10,10',icrSA:'10,10,100,10,10',icrEcoli:true,icrSalmonella:true,icrListeria:true,icrTypeLabel:true,icrStarchUsed:false,icrStarchLabel:false,icrCtr:true,icrAllergen:true,icrNutrition:true,icrPack:true,icrLabel:true,icrFutureLabel:true,icrClaims:true,...x});let q674=icr({});for(const k of ['icrSolidsOK','icrWeightOK','icrFatOK','icrProteinOK','icrAPCOK','icrColiformOK','icrSAOK'])assert(q674[k],k);assert(!icr({icrSolids:35.999999}).icrSolidsOK);assert(!icr({icrWeight:524.999999}).icrWeightOK);let m=icr({icrRoute:'medium',icrSolids:30,icrWeight:475,icrFat:2.500001,icrProtein:3.5});assert(m.icrFatOK);assert(!icr({icrRoute:'medium',icrSolids:30,icrWeight:475,icrFat:2.5,icrProtein:3.5}).icrFatOK);assert(!icr({icrRoute:'medium',icrSolids:30,icrWeight:475,icrFat:10,icrProtein:3.5}).icrFatOK);let l=icr({icrRoute:'milkice',icrSolids:20,icrWeight:null,icrFat:2,icrProtein:3.5});assert(l.icrSolidsOK&&l.icrFatOK);let d=icr({icrRoute:'driedLow',icrSolids:26,icrWeight:null,icrFat:2.5,icrProtein:3,icrMoisture:4});assert(d.icrMoistureOK&&!d.missing.includes('weight g/L'));assert(!icr({icrRoute:'driedLow',icrSolids:26,icrFat:2.5,icrProtein:3,icrMoisture:4.000001}).icrMoistureOK);assert(!icr({icrAPC:'200001,100000,100000,100000,100000'}).icrAPCOK);assert(icr({icrStarchUsed:true,icrStarchLabel:false}).issues.some(x=>x.includes('Starch')));assert.equal(rows[316][5],'Ice Cream, Kulfi, Chocolate Ice Cream, Softy Ice-Cream, Milk Ice, Milk Lolly and Dried Ice Cream Mix');assert.equal(open[0][0],333);console.log('R674 Product 314 ice-cream family identity, composition, dried-mix and microbiology boundaries passed; SKU HOLD.');

const iel=x=>calc('Ice Lollies or Edible Ices',{...sample,unit:'g',protein:0,carb:15,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:15,added:15,sodium:10,kcal:60,sat:0,trans:0,animal:false,chol:0,serving:50,pack:50,ielBasis:true,ielRoute:'lolly',ielIdentity:true,ielPasteurised:false,ielStab:.5,ielNoArtificialSweetener:true,ielSugar:null,ielIsomaltulose:50,ielAddUsed:false,ielAdd:false,ielAPC:'100000,100000,200000,100000,100000',ielColiform:'10,10,100,10,10',ielSA:'10,10,100,10,10',ielEcoli:true,ielSalmonella:true,ielListeria:true,ielDraft:true,ielCtr:true,ielAllergen:true,ielNutrition:true,ielPack:true,ielLabel:true,ielFutureLabel:true,ielClaims:true,...x});let q675=iel({});for(const k of ['ielStabOK','ielIsomaltuloseOK','ielAPCOK','ielColiformOK','ielSAOK'])assert(q675[k],k);assert(!iel({ielStab:.500001}).ielStabOK);assert(!iel({ielIsomaltulose:50.000001}).ielIsomaltuloseOK);assert(iel({ielNoArtificialSweetener:false}).issues.some(x=>x.includes('prohibited')));let candy675=iel({ielRoute:'candy',ielPasteurised:true,ielStab:null,ielSugar:10});assert(candy675.ielSugarOK&&!candy675.missing.includes('stabilizer plus emulsifier %'));assert(!iel({ielRoute:'candy',ielPasteurised:true,ielSugar:9.999999}).ielSugarOK);assert(iel({ielRoute:'candy',ielPasteurised:false,ielSugar:10}).issues.some(x=>x.includes('pasteurised')));assert(!iel({ielAPC:'200001,100000,100000,100000,100000'}).ielAPCOK);assert(iel({ielDraft:false}).issues.some(x=>x.includes('draft only')));assert.equal(rows[317][5],'Ice Lollies or Edible Ices');assert.equal(open[0][0],333);console.log('R675 Product 315 ice-lolly/edible-ice and Ice Candy identity, composition, microbiology and draft-separation boundaries passed; SKU HOLD.');

const ics=x=>calc('Icing Sugar',{...sample,unit:'g',protein:0,carb:99,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:95,added:95,sodium:1,kcal:396,sat:0,trans:0,animal:false,chol:0,serving:10,pack:500,icsBasis:true,icsIdentity:true,icsUniform:true,icsTotal:99,icsMoisture:.8,icsStarch:4,icsStarchUsed:true,icsStarchDeclared:true,icsAddUsed:false,icsAdd:false,icsMicro:true,icsCtr:true,icsAllergen:true,icsNutrition:true,icsPack:true,icsLabel:true,icsFutureLabel:true,icsClaims:true,...x});let q676=ics({});for(const k of ['icsTotalOK','icsMoistureOK','icsStarchOK'])assert(q676[k]);assert(!ics({icsTotal:98.999999}).icsTotalOK);assert(!ics({icsMoisture:.800001}).icsMoistureOK);assert(!ics({icsStarch:4.000001}).icsStarchOK);assert(ics({icsStarchUsed:false,icsStarch:1}).issues.some(x=>x.includes('starch-used')));assert(ics({icsStarchDeclared:false}).issues.some(x=>x.includes('Declare')));assert.equal(rows[318][5],'Icing Sugar');assert.equal(open[0][0],333);console.log('R676 Product 316 icing-sugar identity, composition and dry-basis boundaries passed; SKU HOLD.');

const inc=x=>calc('Indian Confections',{...sample,unit:'g',protein:10,carb:65,fat:25,fibre:5,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:50,added:45,sodium:50,kcal:525,sat:5,trans:0,animal:false,chol:0,serving:25,pack:200,incBasis:true,incIdentity:true,incRoute:'nougat',incIngredients:true,incAddUsed:false,incAdd:false,incBaseMicro:true,incFoodsNotSpecified:true,incRawCtr:true,incAllergen:true,incNutrition:true,incPack:true,incLabel:true,incFutureLabel:true,incClaims:true,...x});let q677=inc({});assert.equal(q677.catalogueAudit,'COMPLETE');assert(inc({incRoute:''}).missing.some(x=>x.includes('05.2.3')));assert(inc({incAddUsed:true,incAdd:false}).issues.some(x=>x.includes('selected mapped category')));assert(inc({incBaseMicro:false}).issues.some(x=>x.includes('no generic numeric plan')));assert(inc({incRawCtr:false}).issues.some(x=>x.includes('aflatoxin')));assert.equal(rows[319][5],'Indian Confections');assert.equal(open[0][0],333);console.log('R677 Product 317 Indian-confections identity, mapped-additive, contaminant and microbiology non-transfer routes passed; SKU HOLD.');

const ifmN={vitA:75,vitD:1,vitE:0.5,vitK:1.6,vitC:5.3,thiamine:42.5,riboflavin:85.1,niacin:0.8,pyridoxine:21.3,dfe:3.2,pantothenic:0.42,b12:0.05,biotin:1.6,choline:6.8,sodium:19.15,potassium:63.82,chloride:53.2,calcium:53.2,phosphorus:26.6,magnesium:6.4,iron:0.6,iodine:19.15,copper:34,zinc:0.5,manganese:1,selenium:1};const ifm=x=>calc('Infant formula',{...sample,unit:'g',protein:12,carb:55,fat:22,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:30,added:0,sodium:150,kcal:466,sat:8,trans:0,animal:true,chol:20,serving:25,pack:400,ifmBasis:true,ifmIdentity:true,ifmEnergy:60,ifmMoisture:4.5,ifmProtein:2.1,ifmFat:3.8,ifmMilkFat:2.5,ifmLinoleic:300,ifmAlpha:50,ifmRatio:6,ifmCarb:9.6,ifmAsh:8.5,ifmAIA:.1,ifmLM:20,ifmTrans:3,ifmErucic:1,ifmPhospholipid:300,ifmNoHydrogenated:true,ifmStarchUsed:true,ifmStarchPct:30,ifmStarchMl:2,ifmGOSFOSUsed:true,ifmGOSFOS:.8,ifmGOSFOSCombined:true,ifmGOSFOSRatio:'90:10',ifmNutrients:JSON.stringify(ifmN),ifmDHAUsed:true,ifmDHA:.2,ifmARA:1,ifmDHAClaim:true,ifmOptional:true,ifmAdd:true,ifmSources:true,ifmMicro:true,ifmNoPAC:true,ifmCtr:true,ifmAllergen:true,ifmNutrition:true,ifmPack:true,ifmLabel:true,ifmFutureLabel:true,ifmClaims:true,...x});let q678=ifm({});for(const k of ['ifmEnergyOK','ifmMoistureOK','ifmProteinOK','ifmFatOK','ifmMilkFatOK','ifmLinoleicOK','ifmAlphaOK','ifmRatioOK','ifmCarbOK','ifmAshOK','ifmAIAOK','ifmLMOK','ifmTransOK','ifmErucicOK','ifmPhospholipidOK','ifmStarchPctOK','ifmStarchMlOK','ifmGOSFOSOK','ifmDHAOK','ifmARAOK','ifmNutrientsOK'])assert(q678[k],k);for(const [k,v] of [['ifmEnergy',59.999999],['ifmMoisture',4.500001],['ifmProtein',2.099999],['ifmFat',3.799999],['ifmMilkFat',2.499999],['ifmLinoleic',299.999999],['ifmAlpha',49.999999],['ifmRatio',5.999999],['ifmCarb',9.599999],['ifmAsh',8.500001],['ifmAIA',.100001],['ifmLM',20.000001],['ifmTrans',3.000001],['ifmErucic',1.000001],['ifmPhospholipid',300.000001],['ifmStarchPct',30.000001],['ifmStarchMl',2.000001],['ifmGOSFOS',.800001],['ifmDHA',.500001],['ifmARA',.999999]])assert(!ifm({[k]:v})[k+'OK'],k);assert(!ifm({ifmEnergy:70.000001}).ifmEnergyOK);assert(!ifm({ifmProtein:3.400001}).ifmProteinOK);assert(!ifm({ifmFat:5.300001}).ifmFatOK);assert(!ifm({ifmLinoleic:1500.000001}).ifmLinoleicOK);assert(!ifm({ifmCarb:14.900001}).ifmCarbOK);for(const k of Object.keys(ifmN)){const n={...ifmN};n[k]=ifmN[k]-.000001;assert(!ifm({ifmNutrients:JSON.stringify(n)}).ifmNutrientsOK,k);}assert(ifm({ifmGOSFOSRatio:'80:20'}).issues.some(x=>x.includes('90:10')));assert(ifm({ifmNoHydrogenated:false}).issues.some(x=>x.includes('prohibited')));assert.equal(rows[320][5],'Infant formula');assert.equal(open[0][0],333);console.log('R678 Product 318 infant-formula macro, 26 nutrient, ingredient, microbiology and label boundaries passed; SKU HOLD.');

const imfN={vitA:75,vitD:1,vitE:0.5,vitK:1.6,vitC:5.3,thiamine:42.5,riboflavin:85.1,niacin:0.8,pyridoxine:21.3,dfe:3.2,pantothenic:0.42,b12:0.05,biotin:1.6,choline:6.8,sodium:19.15,potassium:63.82,chloride:53.2,calcium:53.2,phosphorus:26.6,magnesium:6.4,iron:0.6,iodine:19.15,copper:34,zinc:0.5,manganese:1,selenium:1};const imf=x=>calc('Infant Milk Food',{...sample,unit:'g',protein:12,carb:55,fat:22,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:30,added:0,sodium:150,kcal:466,sat:8,trans:0,animal:true,chol:20,serving:25,pack:400,imfBasis:true,imfNameRoute:true,imfDraft2026:true,imfIdentity:true,imfEnergy:60,imfMoisture:4.5,imfProtein:2.1,imfFat:3.8,imfMilkFat:2.5,imfLinoleic:300,imfAlpha:50,imfRatio:6,imfCarb:9.6,imfAsh:8.5,imfAIA:.1,imfLM:20,imfTrans:3,imfErucic:1,imfPhospholipid:300,imfNoHydrogenated:true,imfStarchUsed:true,imfStarchPct:30,imfStarchMl:2,imfGOSFOSUsed:true,imfGOSFOS:.8,imfGOSFOSCombined:true,imfGOSFOSRatio:'90:10',imfNutrients:JSON.stringify(imfN),imfDHAUsed:true,imfDHA:.2,imfARA:1,imfDHAClaim:true,imfOptional:true,imfAdd:true,imfSources:true,imfMicro:true,imfNoPAC:true,imfCtr:true,imfAllergen:true,imfNutrition:true,imfPack:true,imfLabel:true,imfFutureLabel:true,imfClaims:true,...x});let q679=imf({});for(const k of ['imfEnergyOK','imfMoistureOK','imfProteinOK','imfFatOK','imfMilkFatOK','imfLinoleicOK','imfAlphaOK','imfRatioOK','imfCarbOK','imfAshOK','imfAIAOK','imfLMOK','imfTransOK','imfErucicOK','imfPhospholipidOK','imfStarchPctOK','imfStarchMlOK','imfGOSFOSOK','imfDHAOK','imfARAOK','imfNutrientsOK'])assert(q679[k],k);for(const [k,v] of [['imfEnergy',59.999999],['imfMoisture',4.500001],['imfProtein',2.099999],['imfFat',3.799999],['imfMilkFat',2.499999],['imfLinoleic',299.999999],['imfAlpha',49.999999],['imfRatio',5.999999],['imfCarb',9.599999],['imfAsh',8.500001],['imfAIA',.100001],['imfLM',20.000001],['imfTrans',3.000001],['imfErucic',1.000001],['imfPhospholipid',300.000001],['imfStarchPct',30.000001],['imfStarchMl',2.000001],['imfGOSFOS',.800001],['imfDHA',.500001],['imfARA',.999999]])assert(!imf({[k]:v})[k+'OK'],k);assert(!imf({imfEnergy:70.000001}).imfEnergyOK);assert(!imf({imfProtein:3.400001}).imfProteinOK);assert(!imf({imfFat:5.300001}).imfFatOK);assert(!imf({imfLinoleic:1500.000001}).imfLinoleicOK);assert(!imf({imfCarb:14.900001}).imfCarbOK);for(const k of Object.keys(imfN)){const n={...imfN};n[k]=imfN[k]-.000001;assert(!imf({imfNutrients:JSON.stringify(n)}).imfNutrientsOK,k);}assert(imf({imfGOSFOSRatio:'80:20'}).issues.some(x=>x.includes('90:10')));assert(imf({imfNoHydrogenated:false}).issues.some(x=>x.includes('prohibited')));assert(imf({imfNameRoute:false}).issues.some(x=>x.includes('name is available only')));assert(imf({imfDraft2026:false}).issues.some(x=>x.includes('15 October 2026')));assert.equal(rows[321][5],'Infant Milk Food');assert.equal(open[0][0],333);console.log('R679 Product 319 infant-milk-food macro, 26 nutrient, ingredient, microbiology and label boundaries passed; SKU HOLD.');

const its=x=>calc('Instant Tea in Solid Form',{...sample,unit:'g',protein:12,carb:60,fat:1,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:2,added:0,sodium:20,kcal:297,sat:0,trans:0,animal:false,chol:0,serving:2,pack:100,itsBasis:true,itsIdentity:true,itsQuality:true,itsMoisture:6,itsHotAsh:20,itsColdAsh:35,itsAIA:1,itsFlavoured:false,itsTeaBoard:false,itsTeaBoardLabel:false,itsProcessAidUsed:false,itsProcessAid:false,itsAddUsed:false,itsAdd:false,itsMicro:true,itsCtr:true,itsAllergen:true,itsNutrition:true,itsPack:true,itsLabel:true,itsFutureLabel:true,itsClaims:true,...x});let q680=its({});for(const k of ['itsMoistureOK','itsHotAshOK','itsColdAshOK','itsAIAOK'])assert(q680[k]);for(const [k,v] of [['itsMoisture',6.000001],['itsHotAsh',20.000001],['itsColdAsh',35.000001],['itsAIA',1.000001]])assert(!its({[k]:v})[k+'OK']);assert(its({itsIdentity:false}).issues.some(x=>x.includes('rooibos')));assert(its({itsFlavoured:true,itsTeaBoard:false}).issues.some(x=>x.includes('Tea Board')));assert(its({itsProcessAidUsed:true,itsProcessAid:false}).issues.some(x=>x.includes('Appendix C')));assert.equal(rows[322][5],'Instant Tea in Solid Form');assert.equal(open[0][0],333);console.log('R680 Product 320 instant-tea identity, ash/moisture, flavoured registration and permission boundaries passed; SKU HOLD.');

const ivf=x=>calc('Interesterified vegetable fat/Oil',{...sample,unit:'g',protein:0,carb:0,fat:100,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:0,kcal:900,sat:35,trans:2,animal:false,chol:0,serving:10,pack:500,ivfBasis:true,ivfIdentity:true,ivfPurity:true,ivfMoisture:.25,ivfTrans:2,ivfUnsap:2,ivfFFA:.25,ivfBaudouin:2,ivfVitA:25,ivfVitATest:true,ivfArgemone:true,ivfAerated:true,ivfGas:12,ivfInert:true,ivfSolventRoute:true,ivfHexane:5,ivfRefined:true,ivfAddUsed:false,ivfAdd:false,ivfColourFlavour:true,ivfMicro:true,ivfCtr:true,ivfAllergen:true,ivfNutrition:true,ivfPack:true,ivfLabel:true,ivfFutureLabel:true,ivfClaims:true,...x});let q681=ivf({});for(const k of ['ivfMoistureOK','ivfTransOK','ivfUnsapOK','ivfFFAOK','ivfBaudouinOK','ivfVitAOK','ivfGasOK','ivfHexaneOK'])assert(q681[k]);for(const [k,v] of [['ivfMoisture',.250001],['ivfTrans',2.000001],['ivfUnsap',2.000001],['ivfFFA',.250001],['ivfGas',12.000001],['ivfHexane',5.000001]])assert(!ivf({[k]:v})[k+'OK']);assert(!ivf({ivfBaudouin:1.999999}).ivfBaudouinOK);assert(!ivf({ivfVitA:24.999999}).ivfVitAOK);assert(ivf({ivfAerated:true,ivfInert:false}).issues.some(x=>x.includes('1 May 2025')));assert(ivf({ivfSolventRoute:true,ivfRefined:false}).issues.some(x=>x.includes('2.2.1(16)')));assert(ivf({ivfAddUsed:true,ivfAdd:false}).issues.some(x=>x.includes('may be assumed')));assert.equal(rows[323][5],'Interesterified vegetable fat/Oil');assert.equal(open[0][0],333);console.log('R681 Product 321 interesterified-fat identity, composition, aeration and solvent-route boundaries passed; SKU HOLD.');

const ifs=x=>calc('Iron Fortified Iodized Salt (double Fortified salt)',{...sample,unit:'g',protein:0,carb:0,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:39000,kcal:0,sat:0,trans:0,animal:false,chol:0,serving:5,pack:1000,ifsBasis:true,ifsIdentity:true,ifsIronSource:'sulphate',ifsEncapsulated:false,ifsBaseNaCl:99,ifsMoisture:1.5,ifsAnticakingUsed:false,ifsAnticaking:0,ifsInsoluble:1,ifsNaCl:97,ifsHCl:.3,ifsOther:2.5,ifsP:3100,ifsSO4:1.1,ifsMg:.1,ifsIodine:15,ifsIron:850,ifsIodate:true,ifsSpecial:true,ifsAddUsed:false,ifsAdd:false,ifsMicro:true,ifsFortLabel:true,ifsCtr:true,ifsAllergen:true,ifsNutrition:true,ifsPack:true,ifsLabel:true,ifsFutureLabel:true,ifsClaims:true,...x});let q682=ifs({});for(const k of ['ifsBaseNaClOK','ifsMoistureOK','ifsInsolubleOK','ifsNaClOK','ifsHClOK','ifsOtherOK','ifsPOK','ifsSO4OK','ifsMgOK','ifsIodineOK','ifsIronOK'])assert(q682[k]);for(const [k,v] of [['ifsMoisture',1.500001],['ifsNaCl',96.999999],['ifsHCl',.300001],['ifsOther',2.500001],['ifsP',3100.000001],['ifsSO4',1.100001],['ifsMg',.100001],['ifsIodine',14.999999],['ifsIron',1100.000001]])assert(!ifs({[k]:v})[k+'OK']);assert(!ifs({ifsEncapsulated:true,ifsBaseNaCl:97.999999}).ifsBaseNaClOK);assert(ifs({ifsAnticakingUsed:true,ifsAnticaking:2.000001,ifsInsoluble:2.2}).issues.some(x=>x.includes('anticaking agent')));assert.equal(rows[324][5],'Iron Fortified Iodized Salt (double Fortified salt)');assert.equal(open[0][0],333);console.log('R682 Product 322 double-fortified salt composition and fortification boundaries passed; SKU HOLD.');

const jjm=x=>calc('Jams, Fruit Jellies and Marmalades',{...sample,unit:'g',protein:.5,carb:65,fat:.2,fibre:1,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:60,added:50,sodium:20,kcal:265,sat:0,trans:0,animal:false,chol:0,serving:20,pack:200,jjmBasis:true,jjmForm:'jam',jjmFruit:'general',jjmIdentity:true,jjmQuality:true,jjmExtraneous:true,jjmFruitPct:45,jjmReduced:false,jjmTSS:65,jjmFill:90,jjmPectin:true,jjmAddUsed:false,jjmAdd:false,jjmMicroRoute:'preserved',jjmAPC:'100,100,100,100,100',jjmYM:'100,100,100,100,100',jjmEnt:'100,100,100,100,100',jjmSA:'10,10,10,10,10',jjmPathogens:true,jjmCtr:true,jjmAllergen:true,jjmNutrition:true,jjmPack:true,jjmLabel:true,jjmFutureLabel:true,jjmClaims:true,...x});let q683=jjm({});for(const k of ['jjmFruitPctOK','jjmTSSOK','jjmFillOK','jjmYMOK','jjmEntOK','jjmSAOK'])assert(q683[k]);assert(!jjm({jjmFruitPct:44.999999}).jjmFruitPctOK);assert(!jjm({jjmForm:'jelly',jjmTSS:59.999999}).jjmTSSOK);assert(!jjm({jjmReduced:true,jjmTSS:45.000001}).jjmTSSOK);assert(!jjm({jjmFill:89.999999}).jjmFillOK);let q683thermal=jjm({jjmMicroRoute:'thermal',jjmAPC:'100,100,100,100,100',jjmYM:'50,50,50,50,50',jjmEnt:'0,0,0,0,0',jjmSA:'0,0,0,0,0'});for(const k of ['jjmAPCOK','jjmYMOK','jjmEntOK','jjmSAOK'])assert(q683thermal[k]);assert.equal(rows[325][5],'Jams, Fruit Jellies and Marmalades');assert.equal(open[0][0],333);console.log('R683 Product 323 jam/jelly/marmalade conditional fruit, TSS, fill and microbiology boundaries passed; SKU HOLD.');

const jwf=x=>calc('Jowar Flour (Sorghum Flour)',{...sample,unit:'g',protein:8.5,carb:70,fat:4.7,fibre:6,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:1,added:0,sodium:5,kcal:356,sat:1,trans:0,animal:false,chol:0,serving:30,pack:1000,jwfBasis:true,jwfIdentity:true,jwfPurity:true,jwfMoisture:12,jwfAIA:.15,jwfProtein:8.5,jwfFat:4.7,jwfAcidity:.18,jwfIntermediate:false,jwfPass:80,jwfUric:100,jwfAddUsed:false,jwfAdd:false,jwfDraft2025:true,jwfMicro:true,jwfCtr:true,jwfAllergen:true,jwfNutrition:true,jwfPack:true,jwfLabel:true,jwfFutureLabel:true,jwfClaims:true,...x});let q684=jwf({});for(const k of ['jwfMoistureOK','jwfAIAOK','jwfProteinOK','jwfFatOK','jwfAcidityOK','jwfPassOK','jwfUricOK'])assert(q684[k]);for(const [k,v] of [['jwfMoisture',12.000001],['jwfAIA',.150001],['jwfProtein',8.499999],['jwfFat',4.700001],['jwfAcidity',.180001],['jwfPass',79.999999],['jwfUric',100.000001]])assert(!jwf({[k]:v})[k+'OK']);assert(jwf({jwfAddUsed:true,jwfAdd:false}).issues.some(x=>x.includes('names Atta')));assert(jwf({jwfDraft2025:false}).issues.some(x=>x.includes('June 2025 proposal')));assert(jwf({jwfIntermediate:true,jwfPass:''}).missing.every(x=>!x.includes('passing 1 mm')));assert.equal(rows[326][5],'Jowar Flour (Sorghum Flour)');assert.equal(open[0][0],333);console.log('R687 Product 324 jowar-flour identity, composition, additive-status and direct-consumption sieve boundaries passed; SKU HOLD.');

const kt=x=>calc('Kangra Tea',{...sample,unit:'g',protein:20,carb:20,fat:1,fibre:18,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:0,added:0,sodium:5,kcal:169,sat:0,trans:0,animal:false,chol:0,serving:2,pack:100,ktBasis:true,ktOrigin:true,ktIdentity:true,ktAsh:4.5,ktWaterAsh:34,ktAIA:1.2,ktExtract:1.2,ktAlk:1,ktFibre:18.5,ktIron:'125,125,125,125,125',ktIronMethod:true,ktPectinaseUsed:true,ktPectinase:.2,ktFlavoured:true,ktFlavour:true,ktTeaBoard:true,ktAddUsed:false,ktAdd:false,ktLead:5,ktCopper:150,ktPesticides:true,ktMicro:true,ktAllergen:true,ktNutritionExempt:true,ktNutrition:false,ktPack:true,ktLabel:true,ktFutureLabel:true,ktClaims:true,...x});let q685=kt({});for(const k of ['ktAshOK','ktWaterAshOK','ktAIAOK','ktExtractOK','ktAlkOK','ktFibreOK','ktIronOK','ktPectinaseOK','ktLeadOK','ktCopperOK'])assert(q685[k],k);for(const [k,v] of [['ktAsh',4.499999],['ktWaterAsh',33.999999],['ktAIA',1.200001],['ktExtract',1.199999],['ktAlk',2.200001],['ktFibre',18.500001],['ktPectinase',.200001],['ktLead',5.000001],['ktCopper',150.000001]])assert(!kt({[k]:v})[k+'OK'],k);assert(!kt({ktIron:'125,125,125,125,125.000001'}).ktIronOK);assert(kt({ktIron:'125,125,125,125'}).missing.some(x=>x.includes('five iron')));assert(kt({ktIronMethod:false}).issues.some(x=>x.includes('older method table')));assert(kt({ktFlavoured:true,ktTeaBoard:false}).issues.some(x=>x.includes('Tea Board')));assert(kt({ktNutritionExempt:false,ktNutrition:false}).issues.some(x=>x.includes('complete panel')));assert.equal(rows[327][5],'Kangra Tea');assert.equal(rows[327][4],'Full audit completed');assert.equal(open[0][0],333);assert.equal(q685.releaseDecision,'HOLD');console.log('R687 Product 325 Kangra Tea identity, composition, iron-method conflict, contaminant and conditional-label boundaries passed; SKU HOLD.');

const kh=x=>calc('Khandsari Sugar',{...sample,unit:'g',protein:0,carb:98,fat:0,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:96,added:96,sodium:10,kcal:392,sat:0,trans:0,animal:false,chol:0,serving:10,pack:500,khBasis:true,khProcess:true,khSubtype:'sulphur',khIdentity:true,khExtraneous:.25,khMoisture:1.5,khAIA:.5,khSucrose:96.5,khConductivity:100,khConductivityBasis:true,khCalcium:100,khBicarbUsed:true,khBicarb:true,khSulphiteAdded:true,khSO2:150,khOtherAdd:false,khSulphiteLabel:true,khSulphatedAsh:1.01,khLeadRoute:'direct',khLead:5,khCopper:30,khMelamine:2.5,khPesticides:true,khCtr:true,khMicro:true,khNutrition:true,khPack:true,khLabel:true,khFutureLabel:true,khClaims:true,...x});let q686=kh({});for(const k of ['khExtraneousOK','khMoistureOK','khAIAOK','khSucroseOK','khConductivityOK','khCalciumOK','khSO2OK','khLeadOK','khCopperOK','khMelamineOK'])assert(q686[k],k);for(const [k,v] of [['khExtraneous',.250001],['khMoisture',1.500001],['khAIA',.500001],['khSucrose',96.499999],['khConductivity',300.000001],['khCalcium',100.000001],['khSO2',150.000001],['khLead',5.000001],['khCopper',30.000001],['khMelamine',2.500001]])assert(!kh({[k]:v})[k+'OK'],k);let d686=kh({khSubtype:'desi',khAIA:.7,khSucrose:93,khConductivity:100,khCalcium:50,khSulphiteAdded:false,khSO2:0,khSulphatedAsh:1,khLead:2.5});for(const k of ['khAIAOK','khSucroseOK','khConductivityOK','khCalciumOK','khLeadOK'])assert(d686[k],k);assert(!kh({khSubtype:'desi',khAIA:.700001,khSucrose:92.999999,khConductivity:100.000001,khCalcium:50.000001,khSulphiteAdded:false,khSO2:0,khSulphatedAsh:1,khLead:2.5}).khAIAOK);assert(kh({khSubtype:'desi',khSulphiteAdded:true}).issues.some(x=>x.includes('no additives')));assert(kh({khSO2:10,khSulphiteLabel:false}).issues.some(x=>x.includes('allergen')));assert(kh({khConductivityBasis:false}).issues.some(x=>x.includes('silently normalise')));assert.equal(kh({khSulphatedAsh:1,khLead:2.5}).khLeadLimit,2.5);assert.equal(kh({khSulphatedAsh:1.000001,khLead:5}).khLeadLimit,5);assert.equal(kh({khSulphatedAsh:0,khLeadRoute:'refining',khLead:5}).khLeadLimit,5);assert.equal(rows[328][5],'Khandsari Sugar');assert.equal(rows[328][4],'Full audit completed');assert.equal(open[0][0],333);assert.equal(q686.releaseDecision,'HOLD');console.log('R687 Product 326 Khandsari Sugar subtype, additive, source-unit, lead-route and label boundaries passed; SKU HOLD.');

const khoa=x=>calc('Khoa',{...sample,unit:'g',protein:17,carb:25,fat:25,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:25,added:0,sodium:100,kcal:393,sat:15,trans:0,animal:true,chol:80,serving:25,pack:200,khoaBasis:true,khoaIdentity:true,khoaInputs:true,khoaTS:55,khoaFatDM:27,khoaAsh:6,khoaAcidity:.9,khoaNoStarch:true,khoaNoSugar:true,khoaBR:40,khoaRM:24,khoaPolenske:.5,khoaSaltMode:'single',khoaSaltGroup:2000,khoaSaltTotal:3000,khoaGDLUsed:true,khoaGDLGMP:true,khoaPropUsed:true,khoaProp:2000,khoaSorbUsed:true,khoaSorb:2000,khoaNisinUsed:true,khoaNisin:12.5,khoaCarrUsed:true,khoaCarr:150,khoaAddMap:true,khoaAPC:'25000,25000,25000,25000,25000',khoaCol:'50,50,50,50,50',khoaStaph:'10,10,10,10,10',khoaYM:'10,10,10,10,10',khoaEcoli:'9.999,9.999,9.999,9.999,9.999',khoaSalmonella:true,khoaListeria:true,khoaLead:2.5,khoaCopper:30,khoaArsenic:1.1,khoaMelamine:2.5,khoaAflatoxin:true,khoaResidues:true,khoaCtr2026:true,khoaMethods:true,khoaNutrition:true,khoaPack:true,khoaLabel:true,khoaFutureLabel:true,khoaClaims:true,...x});let q687=khoa({});for(const k of ['khoaTSOK','khoaFatDMOK','khoaAshOK','khoaAcidityOK','khoaBROK','khoaRMOK','khoaPolenskeOK','khoaSaltGroupOK','khoaSaltTotalOK','khoaPropOK','khoaSorbOK','khoaNisinOK','khoaCarrOK','khoaAPCOK','khoaColOK','khoaStaphOK','khoaYMOK','khoaEcoliOK','khoaLeadOK','khoaCopperOK','khoaArsenicOK','khoaMelamineOK'])assert(q687[k],k);for(const [k,v] of [['khoaTS',54.999999],['khoaFatDM',26.999999],['khoaAsh',6.000001],['khoaAcidity',.900001],['khoaBR',39.999999],['khoaRM',23.999999],['khoaPolenske',.499999],['khoaSaltGroup',2000.000001],['khoaSaltTotal',3000.000001],['khoaProp',2000.000001],['khoaSorb',2000.000001],['khoaNisin',12.500001],['khoaCarr',150.000001],['khoaLead',2.500001],['khoaCopper',30.000001],['khoaArsenic',1.100001],['khoaMelamine',2.500001]])assert(!khoa({[k]:v})[k+'OK'],k);assert(!khoa({khoaBR:44.000001}).khoaBROK);assert(!khoa({khoaPolenske:2.000001}).khoaPolenskeOK);assert(khoa({khoaSaltMode:'combo',khoaSaltGroup:3000}).khoaSaltGroupOK);assert(!khoa({khoaSaltMode:'combo',khoaSaltGroup:3000.000001}).khoaSaltGroupOK);assert(khoa({khoaNoStarch:false}).issues.some(x=>x.includes('free from added starch')));assert(khoa({khoaNoSugar:false}).issues.some(x=>x.includes('free from added sugar')));assert(khoa({khoaGDLGMP:false}).issues.some(x=>x.includes('GMP')));assert(!khoa({khoaAPC:'75000.1,25000,25000,25000,25000'}).khoaAPCOK);assert(!khoa({khoaAPC:'25000.1,25000.1,25000.1,25000.1,25000'}).khoaAPCOK);assert(!khoa({khoaCol:'50.1,50.1,50.1,50,50'}).khoaColOK);assert(!khoa({khoaStaph:'10.1,10.1,10.1,10.1,10'}).khoaStaphOK);assert(!khoa({khoaYM:'10.1,10.1,10.1,10.1,10'}).khoaYMOK);assert(!khoa({khoaEcoli:'10,9,9,9,9'}).khoaEcoliOK);assert(khoa({khoaCtr2026:false}).issues.some(x=>x.includes('1 December 2026')));assert.equal(rows[329][5],'Khoa');assert.equal(rows[329][4],'Full audit completed');assert.equal(open[0][0],333);assert.equal(q687.releaseDecision,'HOLD');console.log('R687 Product 327 Khoa composition, extracted-fat, additive, microbiology, contaminant and effective-rule boundaries passed; SKU HOLD.');

const kbs=x=>calc('Khoa Based Sweets',{...sample,unit:'g',protein:12,carb:50,fat:20,fibre:1,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:40,added:30,sodium:150,kcal:432,sat:12,trans:.2,animal:true,chol:60,serving:30,pack:300,kbsBasis:true,kbsIdentity:true,kbsLicence:'fpc18',kbsBaseRoute:'khoa',kbsMilkEvidence:true,kbsKhoaTS:55,kbsKhoaFatDM:27,kbsKhoaAsh:6,kbsKhoaAcidity:.9,kbsKhoaNoStarch:true,kbsKhoaNoSugar:true,kbsRecipe:true,kbsAcekUsed:true,kbsAcek:350,kbsAspUsed:true,kbsAsp:1000,kbsAspAceUsed:true,kbsAspAce:350,kbsBenzoUsed:true,kbsBenzo:300,kbsCar3Used:true,kbsCar3:2000,kbsCar4Used:true,kbsCar4:3000,kbsPhosUsed:true,kbsPhos:1500,kbsSorbUsed:true,kbsSorb:1000,kbsSucraUsed:true,kbsSucra:400,kbsSteviaUsed:true,kbsStevia:330,kbsSacchUsed:true,kbsSacch:100,kbsColourUsed:true,kbsColourType:'common',kbsColour:100,kbsBHAUsed:false,kbsAddMap:true,kbsSweetenerLabel:true,kbsAPC:'25000,25000,25000,25000,25000',kbsCol:'50,50,50,50,50',kbsStaph:'10,10,10,10,10',kbsYM:'10,10,10,10,10',kbsEcoli:'9.999,9.999,9.999,9.999,9.999',kbsSalmonella:true,kbsListeria:true,kbsLead:2.5,kbsCopper:30,kbsArsenic:1.1,kbsMelamine:2.5,kbsBaseToxins:true,kbsCtr2026:true,kbsFats:true,kbsMethods:true,kbsChannel:'prepacked',kbsNutrition:true,kbsAllergens:true,kbsPack:true,kbsLabel:true,kbsLooseDisplay:true,kbsMilkLogo:true,kbsFutureLabel:true,kbsClaims:true,...x});let q688=kbs({});for(const k of ['kbsKhoaTSOK','kbsKhoaFatDMOK','kbsKhoaAshOK','kbsKhoaAcidityOK','kbsAcekOK','kbsAspOK','kbsAspAceOK','kbsBenzoOK','kbsCar3OK','kbsCar4OK','kbsPhosOK','kbsSorbOK','kbsSucraOK','kbsSteviaOK','kbsSacchOK','kbsColourOK','kbsAPCOK','kbsColOK','kbsStaphOK','kbsYMOK','kbsEcoliOK','kbsLeadOK','kbsCopperOK','kbsArsenicOK','kbsMelamineOK'])assert(q688[k],k);for(const [k,v] of [['kbsKhoaTS',54.999999],['kbsKhoaFatDM',26.999999],['kbsKhoaAsh',6.000001],['kbsKhoaAcidity',.900001],['kbsAcek',350.000001],['kbsAsp',1000.000001],['kbsAspAce',350.000001],['kbsBenzo',300.000001],['kbsCar3',2000.000001],['kbsCar4',3000.000001],['kbsPhos',1500.000001],['kbsSorb',1000.000001],['kbsSucra',400.000001],['kbsStevia',330.000001],['kbsSacch',100.000001],['kbsColour',100.000001],['kbsLead',2.500001],['kbsCopper',30.000001],['kbsArsenic',1.100001],['kbsMelamine',2.500001]])assert(!kbs({[k]:v})[k+'OK'],k);assert(kbs({kbsColourType:'erythrosine',kbsColour:50}).kbsColourOK);assert(!kbs({kbsColourType:'erythrosine',kbsColour:50.000001}).kbsColourOK);assert(kbs({kbsBHAUsed:true}).issues.some(x=>x.includes('rasgulla dry mixes')));assert(kbs({kbsBaseRoute:'milk',kbsMilkEvidence:true,kbsKhoaTS:'',kbsKhoaFatDM:'',kbsKhoaAsh:'',kbsKhoaAcidity:'',kbsKhoaNoStarch:false,kbsKhoaNoSugar:false}).missing.every(x=>!x.includes('Khoa-input')));assert(kbs({kbsBaseRoute:'milk',kbsMilkEvidence:false}).issues.some(x=>x.includes('milk identity')));assert(kbs({kbsKhoaNoSugar:false}).issues.some(x=>x.includes('finished-sweet sugar')));assert(!kbs({kbsAPC:'75000.1,25000,25000,25000,25000'}).kbsAPCOK);assert(!kbs({kbsAPC:'25000.1,25000.1,25000.1,25000.1,25000'}).kbsAPCOK);assert(!kbs({kbsCol:'50.1,50.1,50.1,50,50'}).kbsColOK);assert(!kbs({kbsStaph:'10.1,10.1,10.1,10.1,10'}).kbsStaphOK);assert(!kbs({kbsYM:'10.1,10.1,10.1,10.1,10'}).kbsYMOK);assert(!kbs({kbsEcoli:'10,9,9,9,9'}).kbsEcoliOK);let loose688=kbs({kbsChannel:'loose',kbsNutrition:false,kbsPack:false,kbsLabel:false,kbsLooseDisplay:true});assert(loose688.issues.some(x=>x.includes('withdrawn 7 November 2023')));assert(!loose688.issues.some(x=>x.includes('complete formulation-based retail nutrition')));assert(kbs({kbsChannel:'prepacked',kbsNutrition:false}).issues.some(x=>x.includes('retail nutrition')));assert(kbs({kbsSweetenerLabel:false}).issues.some(x=>x.includes('sweetener declaration')));assert(kbs({kbsCtr2026:false}).issues.some(x=>x.includes('1 December 2026')));assert.equal(rows[330][5],'Khoa Based Sweets');assert.equal(rows[330][4],'Full audit completed');assert.equal(open[0][0],333);assert.equal(q688.releaseDecision,'HOLD');console.log('R688 Product 328 Khoa-sweets classification, base-product, additive, microbiology, channel and contaminant boundaries passed; SKU HOLD.');

const lfInfN={vitA:75,vitD:1,vitE:.5,vitK:1.6,vitC:5.3,thiamine:42.5,riboflavin:85.1,niacin:.8,pyridoxine:21.3,dfe:3.2,pantothenic:.42,b12:.05,biotin:1.6,choline:6.8,sodium:19.15,potassium:63.82,chloride:53.2,calcium:53.2,phosphorus:26.6,magnesium:6.4,iron:.6,iodine:19.15,copper:34,zinc:.5,manganese:1,selenium:1};
const lfFolN={vitA:75,vitD:1,vitE:.5,vitK:1.6,vitC:5.3,thiamine:42.55,riboflavin:85.1,niacin:.8,pyridoxine:21.3,dfe:3.2,pantothenic:.4,b12:.05,choline:6.8,biotin:1.6,sodium:19.15,potassium:63.8,chloride:53.2,calcium:86.2,phosphorus:57.45,magnesium:6.4,iron:.6,iodine:19.15,copper:34,zinc:.5,manganese:1,selenium:1,inositol:8.5,taurine:12.75,essentialAmino:.19};
const lf=x=>calc('Lactose free infant milk substitutes',{...sample,unit:'g',protein:12,carb:55,fat:22,fibre:0,polyols:0,erythritol:0,organic:0,ethanol:0,sugar:30,added:0,sodium:150,kcal:466,sat:8,trans:0,animal:true,chol:20,serving:25,pack:400,lfBasis:true,lfAgeRoute:'infant',lfSource:'soy',lfForm:'powder',lfIdentity:true,lfSourceMap:true,lfLactose:.05,lfVegFat:18,lfSucFruc:20,lfDraft2026:true,lfEnergy:60,lfProtein:2.1,lfMilkProtein:90,lfProteinQuality:85,lfFat:3.8,lfLinoleic:300,lfAlpha:50,lfRatio:6,lfCarb:9.6,lfMoisture:4.5,lfAsh:8.5,lfAIA:.1,lfLM:20,lfTrans:3,lfErucic:1,lfNoHydrogenated:true,lfStarch:true,lfOptional:true,lfNutrients:JSON.stringify(lfInfN),lfDHAUsed:true,lfDHA:.2,lfARA:1,lfDHAClaim:true,lfAdd:true,lfSources:true,lfNoPAC:true,lfGumUsed:true,lfGum:10,lfSilicaUsed:true,lfSilica:10,lfMannitolUsed:true,lfMannitol:10,lfMannitolCondition:true,lfOSAUsed:true,lfOSA:100,lfAscUsed:true,lfAsc:75,lfAscCondition:true,lfSalmonella:true,lfListeria:true,lfBC:'100,100,100,100,100',lfSRC:'10,10,10,10,10',lfCronobacter:true,lfLead:.2,lfCopper:2.8,lfArsenic:.05,lfTin:5,lfCadmium:.1,lfMelamine:1,lfCtr:true,lfTolerance:true,lfPack:true,lfSpecialLabel:true,lfGeneralLabel:true,lfIMS:true,lfAllergen:true,lfNutrition:true,lfClaims:true,lfFutureLabel:true,...x});
let q689=lf({});for(const k of ['lfLactoseOK','lfVegFatOK','lfSucFrucOK','lfEnergyOK','lfProteinOK','lfFatOK','lfLinoleicOK','lfAlphaOK','lfRatioOK','lfCarbOK','lfMoistureOK','lfAshOK','lfAIAOK','lfLMOK','lfTransOK','lfErucicOK','lfNutrientsOK','lfDHAOK','lfARAOK','lfGumOK','lfSilicaOK','lfMannitolOK','lfOSAOK','lfAscOK','lfBCOK','lfSRCOK','lfLeadOK','lfCopperOK','lfArsenicOK','lfTinOK','lfCadmiumOK','lfMelamineOK'])assert(q689[k],k);
for(const [k,v] of [['lfLactose',.050001],['lfVegFat',17.999999],['lfSucFruc',20.000001],['lfEnergy',59.999999],['lfProtein',2.099999],['lfFat',3.799999],['lfLinoleic',299.999999],['lfAlpha',49.999999],['lfRatio',5.999999],['lfCarb',9.599999],['lfMoisture',4.500001],['lfAsh',8.500001],['lfAIA',.100001],['lfLM',20.000001],['lfTrans',3.000001],['lfErucic',1.000001],['lfDHA',.500001],['lfARA',.999999],['lfGum',10.000001],['lfSilica',10.000001],['lfMannitol',10.000001],['lfOSA',100.000001],['lfAsc',75.000001],['lfLead',.200001],['lfCopper',2.799999],['lfArsenic',.050001],['lfTin',5.000001],['lfCadmium',.100001],['lfMelamine',1.000001]])assert(!lf({[k]:v})[k+'OK'],k);
for(const [k,v] of [['lfEnergy',70.000001],['lfProtein',3.400001],['lfFat',5.300001],['lfLinoleic',1500.000001],['lfCarb',14.900001],['lfCopper',15.000001]])assert(!lf({[k]:v})[k+'OK'],k);
const infBounds={vitA:[75,175],vitD:[1,3],vitE:[.5,1.3],vitK:[1.6,4],vitC:[5.3,16],thiamine:[42.5,110],riboflavin:[85.1,425.5],niacin:[.8,2.1],pyridoxine:[21.3,85.1],dfe:[3.2,12.1],pantothenic:[.42,2.12],b12:[.05,.9],biotin:[1.6,10.6],choline:[6.8,Infinity],sodium:[19.15,63.8],potassium:[63.82,191.48],chloride:[53.2,170.2],calcium:[53.2,148.9],phosphorus:[26.6,106.4],magnesium:[6.4,16],iron:[.6,1.5],iodine:[19.15,48],copper:[34,100],zinc:[.5,1.25],manganese:[1,106.4],selenium:[1,3.6]};for(const [k,[lo,hi]] of Object.entries(infBounds)){let n={...lfInfN,[k]:lo-.000001};assert(!lf({lfNutrients:JSON.stringify(n)}).lfNutrientsOK,'inf-low-'+k);if(Number.isFinite(hi)){n={...lfInfN,[k]:hi+.000001};assert(!lf({lfNutrients:JSON.stringify(n)}).lfNutrientsOK,'inf-high-'+k);}}
const followBase={lfAgeRoute:'follow',lfSource:'milk',lfEnergy:60,lfProtein:3,lfMilkProtein:90,lfProteinQuality:85,lfFat:3,lfLinoleic:300,lfNutrients:JSON.stringify(lfFolN)};let fol=lf(followBase);for(const k of ['lfEnergyOK','lfProteinOK','lfMilkProteinOK','lfProteinQualityOK','lfFatOK','lfLinoleicOK','lfNutrientsOK'])assert(fol[k],k);for(const [k,v] of [['lfEnergy',59.999999],['lfProtein',2.999999],['lfMilkProtein',89.999999],['lfProteinQuality',84.999999],['lfFat',2.999999],['lfLinoleic',299.999999]])assert(!lf({...followBase,[k]:v})[k+'OK'],k);assert(!lf({...followBase,lfEnergy:85.000001}).lfEnergyOK);assert(!lf({...followBase,lfFat:6.000001}).lfFatOK);
const folBounds={vitA:[75,175],vitD:[1,3],vitE:[.5,1.3],vitK:[1.6,4],vitC:[5.3,16],thiamine:[42.55,110],riboflavin:[85.1,425.5],niacin:[.8,2.1],pyridoxine:[21.3,85.1],dfe:[3.2,10.6],pantothenic:[.4,2.1],b12:[.05,.9],choline:[6.8,Infinity],biotin:[1.6,4],sodium:[19.15,63.8],potassium:[63.8,191.5],chloride:[53.2,170.2],calcium:[86.2,170.2],phosphorus:[57.45,106.4],magnesium:[6.4,16],iron:[.6,1.5],iodine:[19.15,48],copper:[34,100],zinc:[.5,1.25],manganese:[1,10.6],selenium:[1,3.6],inositol:[0,8.5],taurine:[0,12.75],essentialAmino:[.19,Infinity]};for(const [k,[lo,hi]] of Object.entries(folBounds)){if(lo>0){let n={...lfFolN,[k]:lo-.000001};assert(!lf({...followBase,lfNutrients:JSON.stringify(n)}).lfNutrientsOK,'fol-low-'+k);}if(Number.isFinite(hi)){let n={...lfFolN,[k]:hi+.000001};assert(!lf({...followBase,lfNutrients:JSON.stringify(n)}).lfNutrientsOK,'fol-high-'+k);}}
assert(!lf({...followBase,lfSource:'soy',lfMilkProtein:undefined}).missing.some(x=>x.includes('milk protein')));assert(lf({...followBase,lfSource:'milk',lfMilkProtein:undefined}).missing.some(x=>x.includes('milk protein')));assert(!lf({lfForm:'liquid',lfMoisture:undefined,lfMelamine:.15}).missing.includes('powder moisture %'));assert(!lf({lfForm:'liquid',lfMelamine:.150001}).lfMelamineOK);assert(lf({lfDraft2026:false}).issues.some(x=>x.startsWith('FUTURE/DRAFT')));assert(!lf({lfBC:'100.1,100.1,100.1,100,100'}).lfBCOK);assert(!lf({lfBC:'500.1,100,100,100,100'}).lfBCOK);assert(!lf({lfSRC:'10.1,10.1,10.1,10,10'}).lfSRCOK);assert(!lf({lfSRC:'100.1,10,10,10,10'}).lfSRCOK);assert(lf({lfMannitolCondition:false}).issues.some(x=>x.includes('vitamin B12')));assert(lf({lfAscCondition:false}).issues.some(x=>x.includes('PUFA')));assert(lf({lfSpecialLabel:false}).issues.some(x=>x.includes('four exact Regulation 14')));assert.equal(rows[331][5],'Lactose-free infant milk substitute');assert.equal(rows[331][4],'Full audit completed');assert.equal(open[0][0],333);assert.equal(open[0][1],'Liqueur or cordial or apertifs');assert.equal(q689.releaseDecision,'HOLD');console.log('R689 Product 329 lactose-free infant formula age/source, nutrient, carrier, microbiology, contaminant, draft/effective and label boundaries passed; SKU HOLD.');
