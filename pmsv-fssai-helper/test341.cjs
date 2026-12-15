const fs=require('fs'),assert=require('assert'),vm=require('vm'),zlib=require('zlib')
const html=zlib.gunzipSync(fs.readFileSync('PMSV-FSSAI-Product-Helper-R341.html.gz')).toString()
const code=Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),m=>m[1]);code.forEach(s=>new vm.Script(s))
const panel=code.find(x=>x.includes('function auditNutrition(')),calc=new Function(panel.slice(panel.indexOf('function auditNutrition'),panel.indexOf('const rows='))+';return auditNutrition')()
const rows=JSON.parse(panel.split('const rows=')[1].split(',root=document')[0]),modes=rows.map(x=>x[5]),scripts=code
assert.equal(rows.length,150);assert.equal(new Set(rows.map(x=>x[13])).size,147)
let c=vm.createContext({console,TextEncoder,URL,Intl,structuredClone,setTimeout,clearTimeout});c.window=c
const start=code.findIndex(x=>x.includes('Source review snapshot 30 Oct')),end=code.findIndex(x=>x.includes('root.PMSVCatalogueWorksheets =')||x.includes('root.PMSVCatalogueWorksheets='))
assert(start>0 && end>start)
for(let i=start;i<=end;i++)if(i!==start+1)vm.runInContext(code[i],c)
let v=rows.map(row=>{let id=row[13],g=c.PMSVProductReviews.get(id)||c.PMSVWaterReviews.get(id);assert.equal(c.PMSVTestingPlan.entries(id,'2026-12-15').length,row[9]);if(row[0]===27)assert(g.markup().includes('<h3>Scheduled nutraceutical ingredients'));return {probe:g?[[20,25,50],[0,25,50],['',25,50],[-1,25,50],[20,0,50]].map(x=>g.calculate(...x)):null}})
const sample={unit:'g',serving:25,pack:100,kcal:255,protein:10,carb:25,fat:10,sugar:15,added:5,sat:2,trans:0,animal:true,chol:20,sodium:80,fibre:4,polyols:2,erythritol:5,organic:2,ethanol:1,mufa:3,pufa:4,omega3:1,omega6:2};
const results=modes.map((m,i)=>{
 let f=x=>calc(m,{...sample,...x}),a=f({voluntary:true});
 if(m==='Alcohol'){assert(!Object.keys(a.rda).length);assert(f({claim:true}).issues.length);assert(f({showEnergy:true,kcal:null}).missing.length)}
 else{
 assert.equal(a.energy,255);assert.equal(a.servings,4);assert.equal(a.rda.sodium,1);assert.equal(a.rda.added,2.5);assert.equal(a.rda.trans,0);assert(Math.abs(a.rda.fat-250/67)<0.00001);assert.equal(a.rda.kcal,3.1875);assert.equal(a.rda.sat,50/22)
 let check=x=>f({voluntary:true,...x})
 for(let x of [{added:17},{sugar:29},{sat:11},{serving:0},{pack:10},{kcal:278}])assert(check(x).issues.length>a.issues.length)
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
const nodes={},el=()=>({value:'',children:[],append(e){this.children.push(e);this.lastChild=e},replaceChildren(){this.children=[];this.value=''},add(e){if(!this.value)this.value=e.value;this.append(e)},setAttribute(k,v){this[k]=v}});
const root={querySelector(k){return nodes[k]??=el()}},form=root.querySelector('#qaForm');form.elements=[];form.reset=()=>{};
vm.runInNewContext(a[0],{document:{getElementById:()=>root,createElement:el},Option:function(t,v){this.value=v},setTimeout});
const pick=nodes['#qaPick'];assert.equal(pick.children.length,150);
for(let i=1;i<=150;i++){pick.value=i;pick.onchange();assert(nodes['#qaInfo'].children[0].textContent.includes(i<=2?'Full audit completed':'Open'));assert(nodes['#qaInfo'].lastChild.href.startsWith('https://'))}
nodes['#qaStatus'].value='Open';nodes['#qaStatus'].onchange();assert.equal(pick.children.length,148);nodes['#qaFind'].value='27';nodes['#qaFind'].oninput();assert(nodes['#qaInfo'].children[0].textContent.includes('Scheduled'));console.log('150 selections and status filters OK')
