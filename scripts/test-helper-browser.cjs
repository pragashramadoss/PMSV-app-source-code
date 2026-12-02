'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {writeHelperDownload}=require('./build-helper-download.cjs');
const root=path.resolve(__dirname,'..');
const artifacts=process.env.PMSV_BROWSER_ARTIFACTS||path.join(root,'test-artifacts','helper-20261114');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.md':'text/plain','.css':'text/css'};
const server=http.createServer((req,res)=>{
 try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
 }catch(error){res.writeHead(404).end('Not found');}
});
async function testHingu(page, register, base, artifacts) {
 const review = register.hinguReview;
 const coverage = review.coverage;
 assert.deepEqual([coverage.withCandidate, coverage.withoutCandidate, coverage.candidateLinks], [34, 12, 102]);
 assert.equal(register.juniperSpiceReview.coverage.withCandidate, 33);
 await page.getByRole('button', {name:'Review progress', exact:true}).click();
 const overview = page.locator('#ayurvedaIngredientCoverage');
 assert.match(await overview.textContent(), /35 of 46/);
 await overview.locator('summary').click();
 assert.equal(await overview.locator('li').count(), 11);
 assert(!/Hingu|Hribera|Jati/.test(await overview.locator('ul').textContent()));
 await page.locator('#openHinguRecipe').click();
 assert.equal(await page.locator('.water-product-note').count(), 1);
 const grade = page.locator('#asafoetidaGrade');
 const evidence = page.locator('#hinguEvidence');
 const checkbox = evidence.getByRole('checkbox');
 const raw = evidence.locator('.hingu-raw-entry');
 assert.equal(await grade.inputValue(), '');
 assert.equal(await evidence.locator('.hingu-methods').count(), 0);

 for (const id of ['hing','hingra','compounded']) {
  await grade.selectOption(id);
  assert.equal(await raw.count(), 0);
  assert.equal(await evidence.locator('[data-hingu-method]').count(), 6);
  await evidence.locator('.hingu-methods summary').click();
  const extract = await evidence.locator('[data-hingu-method="alcoholic-extract"]').innerText();
  assert.match(extract, /100 − \(residue % \+ moisture %\)/);
  assert(extract.includes('nominal test portion is ' + (id === 'compounded' ? 10 : 2) + ' g'));
  const starch = evidence.locator('[data-hingu-method="starch"]');
  assert.equal(await starch.locator('a').getAttribute('href'), review.sources.is7807.url + '#page=12');
  assert.equal(await checkbox.count(), id === 'compounded' ? 0 : 1);
  if (id === 'compounded') {
   assert.match(await starch.innerText(), /no numeric starch maximum/);
   assert.equal(await page.locator('.asafoetida-reference-table tbody tr').count(), 3);
   continue;
  }
  assert.equal(await checkbox.isChecked(), false);
  await checkbox.check();
  assert.equal(await raw.count(), 4);
  for (const [i, row] of review.rawRows.entries()) {
   assert((await raw.nth(i).innerText()).includes(row.maximum + ' ' + row.unit));
   assert.equal(await raw.nth(i).locator('a').getAttribute('href'), review.sources.gazette.url + '#page=' + row.pdfPage);
  }
  assert.equal(await evidence.locator('.hingu-methods').evaluate(el => el.open), true);
  await checkbox.uncheck();
  assert.equal(await raw.count(), 0);
  await checkbox.check();
 }
 await grade.selectOption('hing');
 await checkbox.check();
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width, height:900});
  if (width === 1440) await evidence.locator('.hingu-methods summary').click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Hingu layout at ' + width);
  if (width !== 320) await evidence.screenshot({path:path.join(artifacts,'hingu-reference-' + width + '.png'),
    style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id), review.productId);
 assert.equal(await grade.inputValue(), '');
 assert.equal(await checkbox.count(), 0);
 await grade.selectOption('hingra');
 assert.equal(await checkbox.isChecked(), false);
 await checkbox.check();
 assert.equal(await raw.count(), 4);
 await grade.selectOption('');
 assert.equal(await evidence.textContent(), '');
 await page.evaluate(() => PMSV_HELPER_TEST.selectProduct('purified-vending-water'));
 assert.equal(await evidence.count(), 0);
 const report = await page.request.get(base + review.report);
 assert.equal(report.status(), 200);
 assert.match(await report.text(), /34 of 46/);
}

async function testRecipeFlowers(page, register, base, artifacts) {
 const review = register.recipeFlowerReview;
 const [named, aromatic] = review.recipes;
 const progress = page.getByRole('button', {name:'Review progress', exact:true});
 const panel = page.locator('.recipe-flower-note');
 const choice = panel.getByLabel('Recipe flower', {exact:true});
 const confirmed = panel.getByRole('checkbox');
 const metals = panel.locator('[data-flower-metal]');
 assert.deepEqual([review.coverage.withCandidate, review.coverage.candidateLinks], [35,104]);
 await progress.click();
 await page.locator('#openNamedFlowers').click();
 assert.equal(await panel.getAttribute('data-flower-product'), named.productId);
 assert.equal(await choice.inputValue(), '');
 assert.equal(await choice.locator('option').count(), 5);
 assert.equal(await metals.count(), 0);
 for (const flower of named.flowers) {
  await choice.selectOption(flower.key);
  const detail = panel.locator('#flowerDetail');
  assert((await detail.innerText()).includes(flower.species));
  assert((await detail.innerText()).includes(flower.stage));
  assert.equal(await metals.count(), 0);
  for (const [source, pdfPage, label] of flower.references) {
   assert.equal(await detail.getByRole('link', {name:label + ' ↗', exact:true}).getAttribute('href'),
    review.sources[source].url + (pdfPage ? '#page=' + pdfPage : ''));
  }
  assert.equal(await confirmed.count(), flower.key === 'jati' ? 1 : 0);
  if (flower.key === 'ketaki') {
   await detail.locator('summary').click();
   assert.match(await detail.innerText(), /0\.5% for Kewda\/Kewra/);
   assert.equal(await detail.getByRole('link', {name:'FSSAI Schedule C ↗'}).getAttribute('href'), review.sources.ayurveda.url + '#page=22');
  }
  if (flower.key === 'jati') {
   assert.equal(await confirmed.isChecked(), false);
   await confirmed.check();
   assert.equal(await metals.count(), 2);
   for (const [i, row] of review.rawRows.entries()) {
    const item = metals.nth(i);
    assert.equal(await item.getAttribute('data-flower-metal'), row.name);
    assert((await item.innerText()).includes(row.maximum + ' ' + row.unit));
    assert.equal(await item.locator('a').getAttribute('href'), review.sources.gazette.url + '#page=' + row.pdfPage);
   }
   assert.match(await metals.nth(0).innerText(), /on a dry-matter basis/);
   assert.match(await metals.nth(1).innerText(), /neither an arsenic species nor a dry-matter basis/);
   await confirmed.uncheck();
   assert.equal(await metals.count(), 0);
   await confirmed.check();
  }
 }
 await choice.selectOption('jati');
 assert.equal(await confirmed.isChecked(), false);
 await confirmed.check();
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width, height:900});
  assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  if (width !== 320) await panel.screenshot({path:path.join(artifacts,'flower-reference-' + width + '.png'),animations:'disabled',
   style:'header, .navtabs { visibility: hidden !important; }'});
 }
 async function downloadBrief() {
  const next = page.waitForEvent('download');
  await page.locator('#briefBtn').click();
  return fs.readFileSync(await (await next).path(), 'utf8');
 }
 const documentRef = panel.getByLabel('Supplier document or lot reference (optional)');
 await documentRef.fill('TEST-NAMED-9');
 const brief = await downloadBrief();
 assert(brief.includes('Current review register dated ' + register.latestSourceReviewDate));
 assert(brief.includes(named.sourceReviewResult) && brief.includes(base + register.records.find(row => row.id === named.productId).reports[0].file));
 assert(brief.includes('Supplier document or lot reference · TEST-NAMED-9'));
 assert(brief.includes('Lead · 10 mg/kg on a dry-matter basis.') && brief.includes('Arsenic · 5 mg/kg.'));
 assert(brief.includes(review.sources.gazette.url + '#page=24'));
 await progress.click();
 await page.locator('#openAromaticFlower').click();
 assert.equal(await panel.getAttribute('data-flower-product'), aromatic.productId);
 assert.equal(await choice.count(), 0);
 assert.equal(await confirmed.count(), 0);
 assert.equal(await metals.count(), 0);
 assert.match(await panel.innerText(), /Ketaki \(Pandanus tectorius\) and Jati \(Jasminum officinale\)/);
 assert.equal(await page.locator('.water-product-note').count(), 1);
 const supplied = panel.getByLabel('Flower identified by the supplier');
 const form = panel.getByLabel('Form recorded by the supplier');
 assert.equal(await supplied.inputValue(), '');
 assert.equal(await form.count(), 0);
 const unknownBrief = await downloadBrief();
 assert(unknownBrief.includes(aromatic.sourceReviewResult) && !unknownBrief.includes(named.sourceReviewResult));
 assert(unknownBrief.includes('Supplier identity and form have not been recorded.') && !unknownBrief.includes('TEST-NAMED-9'));
 for (const identity of ['ketaki','other','mixed','unknown','jati']) {
  await supplied.selectOption(identity);
  assert.equal(await form.inputValue(), '');
  assert.equal(await documentRef.inputValue(), '');
  assert.equal(await metals.count(), 0);
  const otherName = panel.getByLabel('Botanical name on the supplier record');
  assert.equal(await otherName.count(), identity === 'other' ? 1 : 0);
  if (identity === 'other') await otherName.fill('Jasminum sambac');
  for (const value of ['fresh','oil-extract','other','unknown','naturally-dried-culinary']) {
   await form.selectOption(value);
   const eligible = identity === 'jati' && value === 'naturally-dried-culinary';
   assert.equal(await metals.count(), eligible ? 2 : 0);
  }
  await documentRef.fill('TEST-SUPPLY-' + identity);
  const actual = await downloadBrief();
  assert(actual.includes('Supplier document or lot reference · TEST-SUPPLY-' + identity));
  assert.equal(actual.includes('Supplier botanical name · Jasminum sambac'), identity === 'other');
  assert.equal(actual.includes('Lead · 10 mg/kg on a dry-matter basis.'), identity === 'jati');
  assert.equal(actual.includes('Arsenic · 5 mg/kg.'), identity === 'jati');
  if (identity === 'jati') {
   assert(actual.includes('The infusion and finished milk require separate assessment.'));
   for (const width of [320,390,1440]) {
    await page.setViewportSize({width,height:900});
    assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (width === 390) await panel.screenshot({path:path.join(artifacts,'flower-supply-390.png'),animations:'disabled',
     style:'header, .navtabs { visibility: hidden !important; }'});
   }
   await form.selectOption('fresh');
   assert.equal(await metals.count(), 0);
   assert(!(await downloadBrief()).includes('Lead · 10 mg/kg'));
   await form.selectOption('naturally-dried-culinary');
  }
 }
 await supplied.selectOption('mixed');
 assert.equal(await form.inputValue(), '');
 assert.equal(await documentRef.inputValue(), '');
 assert.equal(await metals.count(), 0);
 await supplied.selectOption('');
 assert.equal(await form.count(), 0);
 await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id), named.productId);
 assert.equal(await choice.inputValue(), '');
 await choice.selectOption('jati');
 assert.equal(await confirmed.isChecked(), false);
 assert.equal(await documentRef.inputValue(), '');
 assert.equal(await metals.count(), 0);
 await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id), aromatic.productId);
 assert.equal(await supplied.inputValue(), '');
 await page.evaluate(() => PMSV_HELPER_TEST.selectProduct('purified-vending-water'));
 assert.equal(await panel.count(), 0);
 assert(!(await downloadBrief()).includes('Flower evidence for recipe'));
 await progress.click();
 const entire = page.waitForEvent('download');
 await page.locator('#exportReviewJSON').click();
 const exported = JSON.parse(fs.readFileSync(await (await entire).path(), 'utf8'));
 assert.deepEqual(exported.ayurvedaIngredientCoverage, register.ayurvedaIngredientCoverage);
 assert.deepEqual(exported.flowerSupplyReview, register.flowerSupplyReview);
 assert(!JSON.stringify(exported).includes('TEST-SUPPLY'));
 const supplyReport = await page.request.get(base + register.flowerSupplyReview.report);
 assert.equal(supplyReport.status(), 200);
 assert((await supplyReport.text()).includes('35 of 46'));
 const report = await page.request.get(base + review.report);
 assert.equal(report.status(), 200);
 assert((await report.text()).includes('35 of 46'));
}

async function testRhizomeSpices(page, register, base, artifacts) {
 const review = register.rhizomeSpiceReview;
 const [ginger,turmeric] = review.spices;
 const [khichdi,milk] = review.recipes;
 const panel = key => page.locator('.rhizome-spice[data-spice="' + key + '"]');
 const form = key => panel(key).getByLabel('Form of ' + key + ' supplied');
 const ref = key => panel(key).locator('.rhizome-lot input');
 async function brief() {
  const wait = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export product review brief'}).click();
  return fs.readFileSync(await (await wait).path(),'utf8');
 }
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 assert.match(await page.locator('#ayurvedaIngredientCoverage').textContent(),/112 ingredient-to-article references/);
 await page.getByRole('button',{name:'Open ginger and turmeric in recipe 13.1'}).click();
 assert.equal(await page.locator('.rhizome-spice').count(),2);
 for (const spice of review.spices) {
  const key = spice.key;
  assert.equal(await form(key).inputValue(),'');
  assert.equal(await panel(key).locator('.rhizome-reference').count(),0);
  assert.equal(await ref(key).isVisible(),false);
  for (const value of ['whole','fresh','paste','other','unknown','powder']) {
   await form(key).selectOption(value);
   const eligible = value === 'whole' || value === 'powder';
   const rows = panel(key).locator('.rhizome-reference');
   assert.equal(await rows.count(),eligible ? spice.rawRows.length : 0);
   assert.equal(await ref(key).inputValue(),'');
   if (!eligible) continue;
   for (const [i,row] of spice.rawRows.entries()) {
    const shown = rows.nth(i);
    assert.equal(await shown.locator('th').textContent(),row.name);
    assert((await shown.innerText()).includes(row.maximum + ' ' + row.unit));
    assert.equal(await shown.locator('a').first().getAttribute('href'),review.sources.gazette + '#page=' + row.pdfPage);
    assert.equal(await shown.locator('a').last().getAttribute('href'),review.sources.compendium + '#page=' + spice.compendiumPages[i]);
   }
   assert.equal((await panel(key).innerText()).includes('Lead chromate test · Negative'), key === 'turmeric');
   await ref(key).fill('LOT-' + key);
  }
 }
 const both = await brief();
 assert(both.includes('LOT-ginger') && both.includes('LOT-turmeric'));
 assert(both.includes('Arsenic · 5 mg/kg') && both.includes('Arsenic · 0.1 mg/kg'));
 assert(both.includes('Lead · 10 mg/kg on a dry-matter basis') && both.includes('Lead · 10 mg/kg ·'));
 assert(both.includes('Separate lead chromate test · Negative'));
 assert(both.includes(base + review.report));
 await form('ginger').selectOption('paste');
 assert.equal(await ref('ginger').inputValue(),'');
 assert.equal(await ref('turmeric').inputValue(),'LOT-turmeric');
 const changed = await brief();
 assert(!changed.includes('LOT-ginger') && !changed.includes('Arsenic · 5 mg/kg'));
 assert(changed.includes('Arsenic · 0.1 mg/kg') && changed.includes('LOT-turmeric'));
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width,height:900});
  assert(await panel('turmeric').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  if (width === 390) {
   const sourceLinks = panel('turmeric').locator('.rhizome-reference a');
   const wrapped = await sourceLinks.evaluateAll(links => links.filter(link => {
    const text = document.createRange();
    text.selectNodeContents(link);
    const boxes = [...text.getClientRects()];
    const middle = (boxes[0].top + boxes[0].bottom) / 2;
    return boxes.some(box => box.top >= middle || box.bottom <= middle) || link.scrollWidth > link.clientWidth + 1;
   }).map(link => ({label:link.textContent,width:link.clientWidth,contentWidth:link.scrollWidth})));
   assert.deepEqual(wrapped, [], 'Source link text fits on one line in its mobile table cell');
   await panel('turmeric').screenshot({path:path.join(artifacts,'turmeric-390.png'),animations:'disabled',
    style:'header, .navtabs { visibility: hidden !important; }'});
  }
 }
 await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id),milk.productId);
 assert.equal(await panel('turmeric').count(),0);
 assert.equal(await form('ginger').inputValue(),'');
 assert.equal(await page.locator('.recipe-flower-note').count(),1);
 await form('ginger').selectOption('whole');
 await ref('ginger').fill('MILK-INPUT');
 assert((await brief()).includes('MILK-INPUT'));
 for (const spice of [turmeric,ginger]) {
  await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id),spice.productId);
  assert.equal(await page.locator('.rhizome-spice').count(),1);
  assert.equal(await form(spice.key).inputValue(),'');
  await form(spice.key).selectOption('powder');
  const individual = await brief();
  assert(individual.includes('Current focused reviews: R83') && individual.includes(base + review.report));
  assert(!individual.includes('MILK-INPUT'));
 }
 await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id),khichdi.productId);
 assert.equal(await form('turmeric').inputValue(),'');
 assert.equal(await ref('ginger').inputValue(),'');
 for (const id of ['ginger-cocktail','04-04-2-ginger-paste']) {
  await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id),id);
  assert.equal(await page.locator('.rhizome-spice').count(),0);
  assert(!(await brief()).includes('Candidate references for the supplied raw material'));
 }
 const report = await page.request.get(base + review.report);
 assert.equal(report.status(),200);
 assert((await report.text()).includes('112 ingredient-to-article links'));
}

async function readProductBrief(page) {
 const downloading = page.waitForEvent('download');
 await page.getByRole('button',{name:'Export product review brief'}).click();
 return fs.readFileSync(await (await downloading).path(),'utf8');
}

async function testGingerPaste(page, register, base, artifacts) {
 const review = register.gingerPasteReview;
 const panel = page.locator('.ginger-paste-check');
 const solids = panel.getByRole('group',{name:'Total soluble solids',exact:true});
 const acidity = panel.getByRole('group',{name:'Acidity',exact:true});
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.getByRole('button',{name:'Open ginger paste product',exact:true}).click();
 assert.equal(await panel.getAttribute('data-product'),review.productId);
 assert.equal(await panel.getByText('Awaiting a result',{exact:true}).count(),2);
 await page.locator('#paste-lot').fill('GP-SUPPLIER-104');
 await solids.getByLabel('Reported result').fill('3.0');
 assert.equal(await solids.locator('.paste-outcome').innerText(),'Confirm the reporting basis');
 await solids.getByLabel('Laboratory reporting basis').selectOption('other');
 assert.match(await solids.locator('.paste-outcome').innerText(),/cannot compare/);
 await solids.getByLabel('Laboratory reporting basis').selectOption('stated');
 assert.equal(await solids.locator('.paste-outcome').innerText(),'Meets this minimum');
 await acidity.getByLabel('Laboratory reporting basis').selectOption('stated');
 await acidity.getByLabel('Reported result').fill('0.99');
 assert.equal(await acidity.locator('.paste-outcome').innerText(),'Below this minimum');
 await acidity.locator('summary').click();
 assert((await acidity.locator('details').innerText()).includes('A June 2024 draft proposes'));
 assert.equal(await acidity.getByRole('link',{name:'Draft · p. 14 ↗'}).getAttribute('href'),review.sources.proposal.url + '#page=14');
 await acidity.locator('summary').click();
 const own = await readProductBrief(page);
 assert(own.includes(review.sources.proposal.url + '#page=14'));
 assert(own.includes('Reported 3.0 · Salt-free, % (m/m) · Meets this minimum'));
 assert(own.includes('Reported 0.99 · % as acetic acid · Below this minimum'));
 assert(own.includes('GP-SUPPLIER-104') && own.includes(base + review.report));
 assert(own.includes(review.sources.gazette.url+'#page=62') && own.includes(review.sources.chapter.url+'#page=34'));
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width,height:900});
  assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  assert(await panel.locator('select,input').evaluateAll(fields => fields.every(f => f.getBoundingClientRect().right <= f.closest('section').getBoundingClientRect().right + 1)));
  if (width === 390) await panel.screenshot({path:path.join(artifacts,'ginger-paste-390.png'),animations:'disabled',
   style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id),review.recipe.productId);
 assert.equal(await panel.count(),0);
 const form=page.getByLabel('Form of ginger supplied');
 const turmeric=page.getByLabel('Form of turmeric supplied');
 await turmeric.selectOption('powder');
 await form.selectOption('paste');
 assert.equal(await panel.getAttribute('data-product'),review.recipe.productId);
 assert.equal(await panel.locator('#paste-lot').count(),0);
 const supplier=page.getByLabel('Supplier document or lot reference for ginger (optional)');
 await supplier.fill('GP-KRISHARA-222');
 await acidity.getByLabel('Laboratory reporting basis').selectOption('other');
 await acidity.getByLabel('Reported result').fill('4.1');
 const recipe = await readProductBrief(page);
 assert(recipe.includes('GP-KRISHARA-222') && !recipe.includes('GP-SUPPLIER-104'));
 assert(recipe.includes('Reported 4.1 · pH or another acid basis · Different reporting basis · cannot compare'));
 assert(recipe.includes('Awaiting a result') && recipe.includes('Arsenic · 0.1 mg/kg') && !recipe.includes('Arsenic · 5 mg/kg'));
 assert(recipe.includes(review.sources.recipe.url+'#page=88'));
 for (const other of ['juice','onsite','other','fresh','unknown']) {
  await form.selectOption(other);
  assert.equal(await panel.count(),0);
  const changed = await readProductBrief(page);
  assert(!changed.includes('GP-KRISHARA-222') && !changed.includes('Ginger paste · composition'));
  assert.equal(await turmeric.inputValue(),'powder');
 }
 await form.selectOption('paste');
 assert.equal(await acidity.getByLabel('Reported result').inputValue(),'');
 assert.equal(await acidity.getByLabel('Laboratory reporting basis').inputValue(),'');
 for (const id of [register.rhizomeSpiceReview.spices[0].productId, register.rhizomeSpiceReview.recipes[1].productId]) {
  await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id),id);
  await form.selectOption('paste');
  assert.equal(await panel.count(),0);
  const ginger=page.locator('.rhizome-spice[data-spice="ginger"]');
  if (id === register.rhizomeSpiceReview.recipes[1].productId) assert((await ginger.innerText()).includes('pieces of ginger'));
  await ginger.getByRole('button',{name:'Open ginger paste product'}).click();
  assert.equal(await panel.getAttribute('data-product'),review.productId);
  assert.equal(await page.locator('#paste-lot').inputValue(),'');
 }
 for (const id of ['12-12-6-culinary-pastes','ginger-cocktail']) {
  await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id),id);
  assert.equal(await panel.count(),0);
  assert(!(await readProductBrief(page)).includes('Ginger paste · composition'));
 }
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 const downloading = page.waitForEvent('download');
 await page.locator('#exportReviewJSON').click();
 const all = fs.readFileSync(await (await downloading).path(),'utf8');
 assert(!all.includes('GP-SUPPLIER-104') && !all.includes('GP-KRISHARA-222'));
 assert.deepEqual(JSON.parse(all).gingerPasteReview,review);
 const response=await page.request.get(base+review.report);
 assert.equal(response.status(),200);
 assert((await response.text()).includes('90% of water capacity'));
}

async function testCulinarySauces(page,register,base,artifacts) {
 const review = register.culinarySauceReview, panel = page.locator('.culinary-composition');
 const fill = panel.locator('.culinary-fill');
 const records = review.rows.flatMap(row => row.products.map(product => ({row,product})));
 for (const {row,product} of records) {
  await page.getByRole('button',{name:'Review progress',exact:true}).click();
  await page.getByLabel('Choose a product standard').selectOption(product.id);
  await page.getByRole('button',{name:'Open product standard',exact:true}).click();
  assert.equal(await panel.getAttribute('data-product'),product.id);
  assert.equal(await panel.locator('#paste-lot').inputValue(),'');
  assert.equal(await panel.locator('#paste-acidity-result').inputValue(),'');
  assert.equal(await panel.locator('#fill-pack').inputValue(),'');
  assert((await panel.innerText()).includes('FSSAI 2.3.28(2), row '+row.number));
  for (const key of ['solids','acidity']) {
   await panel.locator('#paste-'+key+'-basis').selectOption('stated');
   await panel.locator('#paste-'+key+'-result').fill(row[key].toFixed(1));
   assert.equal(await panel.locator('[data-criterion="'+key+'"] .paste-outcome').innerText(),'Meets this minimum');
  }
  await panel.locator('#paste-lot').fill('FILL-LOT-'+product.id);
  await fill.locator('summary').click();
  await fill.locator('#fill-pack').selectOption('rigid');
  await fill.locator('#fill-product').fill('270');
  await fill.locator('#fill-capacity').fill('300');
  assert.equal(await fill.locator('.fill-outcome').innerText(),'90.0% · Meets this minimum');
  const brief = await readProductBrief(page);
  assert(brief.includes('Current focused reviews: R85') && brief.includes(base+review.report));
  assert(brief.includes('FILL-LOT-'+product.id) && brief.includes('Water capacity at 20 °C · 300 mL'));
  assert(brief.includes('Acidity · minimum '+row.acidity.toFixed(1)+'%'));
  assert(brief.includes('90.0% · Meets this minimum'));
  if (row.number !== 2) continue;
  await panel.locator('#paste-acidity-result').fill('1.19999999999999999');
  assert.equal(await panel.locator('[data-criterion="acidity"] .paste-outcome').innerText(),'Below this minimum');
  await fill.locator('#fill-product').fill('269.99999999999999999');
  assert.equal(await fill.locator('.fill-outcome').innerText(),'89.99…% · Below this minimum');
  await panel.locator('#paste-acidity-result').fill('1.19');
  await fill.locator('#fill-product').fill('269');
  for (const width of [320,390,1440]) {
   await page.setViewportSize({width,height:900});
   assert(await panel.evaluate(el=>el.scrollWidth <= el.clientWidth+1));
   assert(await fill.locator('select,input').evaluateAll(fields=>fields.every(f=>f.getBoundingClientRect().right <= f.closest('section').getBoundingClientRect().right+1)));
   if(width===390) await fill.screenshot({path:path.join(artifacts,'rigid-fill-390.png'),animations:'disabled',
    style:'header, .navtabs { visibility: hidden !important; }'});
  }
  await fill.locator('#fill-pack').selectOption('flexible');
  assert.equal(await fill.locator('#fill-product').isVisible(),false);
  assert.equal(await fill.locator('#fill-capacity').inputValue(),'');
  const flexible = await readProductBrief(page);
  assert(flexible.includes('Container type · Flexible pack') && flexible.includes('does not apply to this pack'));
  assert(!flexible.includes('Volume occupied by product ·') && !flexible.includes('Water capacity at 20 °C · 300 mL'));
  assert(flexible.includes('Reported 1.19 · % as acetic acid · Below this minimum'));
  await fill.locator('#fill-pack').selectOption('rigid');
  assert.equal(await fill.locator('#fill-product').inputValue(),'');
  await fill.locator('#fill-product').fill('0');
  await fill.locator('#fill-capacity').fill('300');
  assert.equal(await fill.locator('.fill-outcome').innerText(),'0.0% · Below this minimum');
 }
 await page.getByRole('button',{name:'Product finder',exact:true}).click();
 const search=page.locator('#productSearch');
 for (const id of ['12-12-6-tomato-ketchup-and-tomato-sauce','12-12-9-soybean-sauce','12-12-6-chilli-sauce']) {
  await search.fill(id);
  await page.locator('#productList [data-id="'+id+'"]').click();
  const article = register.tomatoSoybeanReview.products.find(p=>p.id===id);
  assert.equal(await panel.getAttribute('data-product'),id);
  assert((await panel.innerText()).includes('FSSAI '+(article?.clause||review.clause)+'(2)'));
  assert.equal(await panel.locator('.paste-proposal').count(),article ? 0 : 1);
 }
 await search.fill('');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 const downloading=page.waitForEvent('download');
 await page.locator('#exportReviewJSON').click();
 const json=fs.readFileSync(await (await downloading).path(),'utf8');
 assert.deepEqual(JSON.parse(json).culinarySauceReview,review);
 assert(!json.includes('FILL-LOT-'));
 const report=await page.request.get(base+review.report);
 assert.equal(report.status(),200);
 assert((await report.text()).includes('Five product-finder entries'));
}

async function testNamedSauces(page,register,base,artifacts) {
 const review = register.tomatoSoybeanReview;
 const [tomato,soybean] = review.products;
 const panel = page.locator('.culinary-composition');
 const search = page.locator('#productSearch'), category = page.locator('#productClass');
 const open = async product => {
  await page.getByRole('button',{name:'Review progress',exact:true}).click();
  await page.getByLabel('Choose a product standard').selectOption(product.id);
  await page.getByRole('button',{name:'Open product standard',exact:true}).click();
  assert.equal(await panel.getAttribute('data-product'),product.id);
  assert.equal(await page.locator('#productList [aria-selected="true"]').getAttribute('data-id'),product.id);
 };
 await page.getByRole('button',{name:'Product finder',exact:true}).click();
 await search.fill('cocoa');
 await category.selectOption('EXPLICIT_NONMATCH');
 await open(tomato);
 assert.equal(await search.inputValue(),'');
 assert.equal(await category.inputValue(),'all');
 await page.locator('#productSort').selectOption('priority');
 for (const product of [tomato,soybean]) {
  const alias = product===tomato ? 'tomato ketchup' : 'soya sauce';
  await search.fill(alias);
  assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),product.id);
  await category.selectOption('PARTIAL_EXACT_SOURCE_MATCH');
  await open(product);
  assert.equal(await search.inputValue(),alias);
  assert.equal(await category.inputValue(),'PARTIAL_EXACT_SOURCE_MATCH');
  assert.equal(await panel.locator('#paste-lot').inputValue(),'');
  assert.equal(await panel.locator('.paste-criterion').count(),Object.keys(product.minima).length);
  assert.equal(await panel.locator('.paste-proposal').count(),0);
  assert.equal(await panel.locator('#paste-nitrogen-basis').count(),product===soybean?1:0);
  await panel.locator('.sauce-amendment summary').click();
  assert((await panel.innerText()).includes(product.change));
  assert.equal(await panel.getByRole('link',{name:product.amendment.date.slice(0,4)+' amendment',exact:false}).getAttribute('href'),
   product.amendment.url+'#page='+product.amendment.page);
  await panel.locator('#paste-lot').fill('QA-'+product.id);
  for (const [key,value] of Object.entries(product.minima)) {
   await panel.locator('#paste-'+key+'-basis').selectOption('stated');
   await panel.locator('#paste-'+key+'-result').fill(value.toFixed(1));
   assert.equal(await panel.locator('[data-criterion="'+key+'"] .paste-outcome').innerText(),'Meets this minimum');
  }
  const fill = panel.locator('.culinary-fill');
  await fill.locator('summary').click();
  await fill.locator('#fill-pack').selectOption('rigid');
  await fill.locator('#fill-product').fill('270');
  await fill.locator('#fill-capacity').fill('300');
  const outcome = product===soybean ? 'nitrogen' : 'acidity';
  const criterion = panel.locator('[data-criterion="'+outcome+'"]');
  await criterion.locator('.paste-basis').selectOption('other');
  assert.match(await criterion.locator('.paste-outcome').innerText(),/Different reporting basis/);
  await criterion.locator('.paste-basis').selectOption('stated');
  await criterion.locator('.paste-value').fill(product===soybean?'0.99':'0.199');
  assert.equal(await criterion.locator('.paste-outcome').innerText(),'Below this minimum');
  const brief = await readProductBrief(page);
  assert(brief.includes('QA-'+product.id) && brief.includes('Current focused reviews: R86'));
  assert(brief.includes('FSSAI '+product.clause+'(2)') && brief.includes('Container fill · FSSAI '+product.clause+'(3)'));
  assert(brief.includes('90.0% · Meets this minimum') && brief.includes(base+review.report));
  assert(brief.includes(product.amendment.url+'#page='+product.amendment.page) && brief.includes(product.change));
  assert(!brief.includes('2024 draft') && !brief.includes('QA-'+(product===tomato?soybean.id:tomato.id)));
  assert.equal(brief.includes('Total nitrogen · minimum 1.0%'),product===soybean);
  if (product===soybean) {
   assert(brief.includes('Reported 0.99 · % (m/m) as nitrogen · Below this minimum'));
   for (const width of [320,390,1440]) {
    await page.setViewportSize({width,height:900});
    assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(width===390) await criterion.screenshot({path:path.join(artifacts,'soybean-nitrogen-390.png'),
     animations:'disabled',style:'header, .navtabs { visibility: hidden !important; }'});
   }
  }
 }
 for (const alias of soybean.aliases) {
  await search.fill(alias);
  assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),soybean.id);
 }
 await search.fill('');
 await category.selectOption('all');
 const response = await page.request.get(base+review.report);
 assert.equal(response.status(),200);
 assert((await response.text()).includes(soybean.amendment.sha256));
}

async function testTomatoConcentrates(page,register,base,artifacts) {
 const review = register.tomatoConcentrateReview;
 const panel = page.locator('.culinary-composition');
 const form = panel.getByLabel('Product declared on the label or specification');
 const search = page.locator('#productSearch');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.getByLabel('Choose a product standard').selectOption(review.id);
 await page.getByRole('button',{name:'Open product standard',exact:true}).click();
 assert.equal(await panel.getAttribute('data-product'),review.id);
 for (const alias of review.aliases) {
  await search.fill(alias);
  assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),review.id);
 }
 assert.equal(await form.inputValue(),'');
 assert.equal(await panel.locator('.paste-criterion').count(),0);
 const undecided = await readProductBrief(page);
 assert(undecided.includes('Declared product · Awaiting label or specification'));
 assert(!undecided.includes('Meets this minimum') && !undecided.includes('Below this minimum'));
 assert(undecided.includes(base+review.report) && undecided.includes(review.method.url+'#page=9'));
 for (const [key,row,verdict] of [['puree',1,'Meets this minimum'],['paste',2,'Below this minimum']]) {
  await form.selectOption(key);
  assert.equal(await panel.locator('#paste-lot').inputValue(),'');
  assert.equal(await panel.locator('#paste-solids-result').inputValue(),'');
  assert.equal(await panel.locator('#paste-solids-basis').inputValue(),'');
  assert.equal(await panel.locator('#fill-pack').inputValue(),'');
  assert.equal(await panel.locator('#fill-product').inputValue(),'');
  assert.equal(await panel.locator('.paste-criterion').count(),1);
  assert((await panel.innerText()).includes('FSSAI 2.3.14(2), row '+row));
  await panel.locator('#paste-lot').fill('TOMATO-'+key);
  await panel.locator('#paste-solids-result').fill('12.0');
  assert.equal(await panel.locator('.paste-outcome').innerText(),'Confirm the reporting basis');
  await panel.locator('#paste-solids-basis').selectOption('other');
  assert.match(await panel.locator('.paste-outcome').innerText(),/Different reporting basis/);
  await panel.locator('#paste-solids-basis').selectOption('stated');
  assert.equal(await panel.locator('.paste-outcome').innerText(),verdict);
  const fill = panel.locator('.culinary-fill');
  await fill.locator('summary').click();
  await fill.locator('#fill-pack').selectOption('rigid');
  await fill.locator('#fill-product').fill('270');
  await fill.locator('#fill-capacity').fill('300');
  const text = await readProductBrief(page);
  assert(text.includes('Current focused reviews: R87') && text.includes('TOMATO-'+key));
  assert(text.includes('Declared product · '+review.forms[row-1].label));
  assert(text.includes('FSSAI 2.3.14(2), row '+row) && text.includes('Container fill · FSSAI 2.3.14(3)'));
  assert(text.includes('Reported 12.0 · Finished product, % (w/w) · '+verdict) && text.includes('90.0% · Meets this minimum'));
  assert(!text.includes('Acidity · minimum') && !text.includes('TOMATO-'+(key==='paste'?'puree':'paste')));
  if (key==='paste') {
   assert.equal(await panel.getByRole('link',{name:'FSSAI chapter',exact:false}).getAttribute('href'),review.sources.chapter.url+'#page=25');
   await panel.locator('.solids-method summary').click();
   assert.equal(await panel.getByRole('link',{name:'FSSAI fruit and vegetable methods',exact:false}).getAttribute('href'),review.method.url+'#page=9');
   for (const width of [320,390,1440]) {
    await page.setViewportSize({width,height:900});
    assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if (width===390) await panel.locator('#tomato-form-fields .paste-criterion').screenshot({
     path:path.join(artifacts,'tomato-paste-solids-390.png'),animations:'disabled',
     style:'header, .navtabs { visibility: hidden !important; }'});
   }
  }
 }
 await form.selectOption('');
 assert.equal(await panel.locator('#paste-lot').count(),0);
 assert(!(await readProductBrief(page)).includes('TOMATO-paste'));
 await search.fill('tomato ketchup');
 await page.locator('#productList [data-id="'+register.tomatoSoybeanReview.products[0].id+'"]').click();
 assert.equal(await form.count(),0);
 assert.equal(await panel.locator('#paste-acidity-result').count(),1);
 assert(!(await readProductBrief(page)).includes(review.report));
 await search.fill('');
 const response = await page.request.get(base+review.report);
 assert.equal(response.status(),200);
 assert((await response.text()).includes(review.method.sha256));
}

async function testTomatoJuice(page,register,base,artifacts) {
 const r=register.tomatoJuiceReview, panel=page.locator('.tomato-juice');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.getByLabel('Choose a product standard').selectOption(r.id);
 await page.getByRole('button',{name:'Open product standard',exact:true}).click();
 assert.equal(await panel.getAttribute('data-product'),r.id);
 assert.equal(await panel.locator('.juice-lab .paste-criterion').count(),7);
 assert.equal(await panel.locator('#juice-headspace-result').count(),0);
 assert.equal(await page.locator('.culinary-composition').count(),0);
 for (const alias of r.aliases) {
  await page.locator('#productSearch').fill(alias);
  assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),r.id);
 }
 await panel.locator('#juice-lot').fill('JUICE-7-LAB');
 for (const c of r.criteria) {
  const card=panel.getByRole('group',{name:c.label,exact:true}), maximum=c.maximum!==undefined;
  await card.locator('.paste-basis').selectOption('stated');
  await card.locator('.paste-value').fill(String(c.maximum??c.minimum));
  assert.equal(await card.locator('.paste-outcome').innerText(),maximum?'Meets this maximum':'Meets this minimum');
 }
 await panel.locator('#juice-ph-result').fill('4.6');
 assert.equal(await panel.locator('[data-criterion="ph"] .paste-outcome').innerText(),'Above this maximum');
 await panel.locator('#juice-solids-basis').selectOption('other');
 assert.match(await panel.locator('[data-criterion="solids"] .paste-outcome').innerText(),/Different reporting basis/);
 await panel.locator('.juice-packaging summary').click();
 const pack=panel.getByLabel('Container material');
 const basis=panel.getByLabel('Water-capacity measurement basis');
 const volume=panel.locator('#juice-volume'), water=panel.locator('#juice-capacity'), result=panel.locator('#juice-fill-outcome');
 await pack.selectOption('glass');
 await water.fill('300'); await volume.fill('252');
 await basis.selectOption('other');
 assert.match(await result.innerText(),/Confirm.*27 °C/);
 assert(!(await result.innerText()).includes('Meets'));
 await basis.selectOption('stated');
 assert.match(await result.innerText(),/Reference capacity · 280 mL/);
 assert.match(await result.innerText(),/Minimum juice volume · 252 mL/);
 assert.match(await result.innerText(),/90.0% · Meets this minimum/);
 const glass=await readProductBrief(page);
 assert(glass.includes('JUICE-7-LAB') && glass.includes('Current focused reviews: R88') && glass.includes('Container type · Glass container'));
 assert(glass.includes('Reported 4.6 · Measured pH · Above this maximum') && glass.includes('Different reporting basis · cannot compare'));
 assert(glass.includes('FSSAI 2.3.8(2)') && glass.includes(r.amendment.url+'#page=11') && glass.includes(base+r.report));
 assert(!glass.includes('Vacuum in the can ·') && !glass.includes('Can headspace · maximum'));
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width,height:900});
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  if (width===390) await panel.locator('.juice-packaging').screenshot({path:path.join(artifacts,'tomato-juice-glass-390.png'),
   animations:'disabled',style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await pack.selectOption('can');
 assert.equal(await basis.inputValue(),''); assert.equal(await volume.inputValue(),''); assert.equal(await water.inputValue(),'');
 assert.equal(await panel.locator('#juice-lot').inputValue(),'JUICE-7-LAB');
 assert.equal(await panel.locator('#juice-ph-result').inputValue(),'4.6');
 await water.fill('300'); await volume.fill('252'); await basis.selectOption('stated');
 assert.match(await result.innerText(),/Minimum juice volume · 270 mL/);
 assert.match(await result.innerText(),/84.0% · Below this minimum/);
 await panel.locator('#juice-vacuum').selectOption('unknown');
 assert.match(await panel.locator('#juice-vacuum-outcome').innerText(),/Confirm the gauge sign convention/);
 await panel.locator('#juice-vacuum').selectOption('negative');
 await panel.locator('#juice-headspace-basis').selectOption('stated');
 await panel.locator('#juice-headspace-result').fill('7.1');
 const can=await readProductBrief(page);
 assert(can.includes('Vacuum in the can · Negative gauge pressure confirmed') && can.includes('Meets the negative-vacuum requirement'));
 assert(can.includes('Can headspace · maximum 7 mm') && can.includes('Reported 7.1 · Measured in millimetres · Above this maximum'));
 assert(!can.includes('Reference capacity · 280 mL'));
 await pack.selectOption('other');
 assert.equal(await panel.locator('#juice-headspace-result').count(),0);
 await water.fill('300'); await volume.fill('270'); await basis.selectOption('stated');
 assert.match(await result.innerText(),/90.0% · Meets this minimum/);
 await pack.selectOption('unknown');
 const unknown=await readProductBrief(page);
 assert(unknown.includes('Confirm the container material') && !unknown.includes('Full measured water capacity ·') && !unknown.includes('Negative gauge pressure confirmed'));
 assert.equal(await panel.getByRole('link',{name:'2017 Gazette · composition',exact:false}).getAttribute('href'),r.amendment.url+'#page=10');
 await page.locator('#productSearch').fill('tomato puree');
 await page.locator('#productList [data-id="'+register.tomatoConcentrateReview.id+'"]').click();
 assert.equal(await panel.count(),0);
 const next=await readProductBrief(page);
 assert(!next.includes('JUICE-7-LAB') && !next.includes('Water-capacity basis ·'));
 await page.locator('#productSearch').fill('');
 const response=await page.request.get(base+r.report);
 assert.equal(response.status(),200);
 assert((await response.text()).includes(r.amendment.sha256));
}

async function testCannedTomatoes(page,register,base,artifacts) {
 const r=register.cannedTomatoReview,panel=page.locator('.canned-tomatoes');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.getByLabel('Choose a product standard').selectOption(r.id);
 await page.getByRole('button',{name:'Open product standard',exact:true}).click();
 assert.equal(await panel.getAttribute('data-product'),r.id);
 for (const alias of r.aliases) {
  await page.locator('#productSearch').fill(alias);
  assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),r.id);
 }
 const field=id=>panel.locator('#ct-'+id);
 const testResult=async(key,value,expected,basis='stated')=>{
  await field(key+'-basis').selectOption(basis);
  await field(key+'-result').fill(value);
  assert.equal(await panel.locator('[data-criterion="'+key+'"] .paste-outcome').innerText(),expected);
 };
 await field('lot').fill('CAN-186');
 await field('pack').selectOption('can');
 await field('net').fill('400'); await field('drained').fill('224');
 assert.equal(await field('drained-outcome').innerText(),'56.0% · Meets this minimum');
 await field('drained').fill('223.99');
 assert.match(await field('drained-outcome').innerText(),/Below/);
 await field('drained').fill('224');
 await field('vacuum').selectOption('unknown');
 assert.match(await field('vacuum-outcome').innerText(),/Confirm the gauge/);
 await field('vacuum').selectOption('negative');
 await testResult('headspace','7','Meets this maximum');
 await field('capacity-basis').selectOption('stated');
 await field('capacity').fill('300');await field('volume').fill('270');
 await field('style').selectOption('whole');await field('peel-state').selectOption('peeled');
 await testResult('blemish','3.5','Meets this maximum');
 await testResult('peel','50','Above this maximum');
 await field('medium').selectOption('water');
 await testResult('salt','3','Different reporting basis · cannot compare','other');
 await testResult('salt','3','Meets this maximum');
 await testResult('ph','4.6','Above this maximum');
 await field('firming').selectOption('yes');
 await testResult('calcium','0.060','Above this maximum');
 const whole=await readProductBrief(page);
 for (const item of ['CAN-186','Current focused reviews: R89','Peel present on peeled tomatoes','maximum 0.045%',
  'Actual net contents · 400 g','56.0% · Meets this minimum','Minimum product volume · 270 mL','Negative gauge pressure confirmed',
  'Reported 4.6 · Measured pH of the covering liquid · Above this maximum',base+r.report]) assert(whole.includes(item),item);
 await field('style').selectOption('diced');
 assert.equal(await field('peel-result').inputValue(),'');
 assert.equal(await field('calcium-result').inputValue(),'');
 assert.equal(await field('ph-result').inputValue(),'4.6');
 await testResult('calcium','0.060','Meets this maximum');
 await testResult('peel','50','Meets this maximum');
 await field('peel-state').selectOption('unpeeled');
 assert.equal(await field('peel-result').inputValue(),'');
 assert.equal(await field('calcium-result').inputValue(),'0.060');
 await testResult('peel','125','Meets this maximum');
 const diced=await readProductBrief(page);
 assert(diced.includes('Peel missing from unpeeled tomatoes · maximum 125 cm²/kg') && diced.includes('maximum 0.080%'));
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width,height:840});
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth+1));
  if (width===390) await panel.locator('[data-criterion="calcium"]').screenshot({path:path.join(artifacts,'canned-tomato-calcium-390.png')});
 }
 await field('firming').selectOption('no');
 assert.equal(await field('calcium-result').count(),0);
 await field('medium').selectOption('solid');
 assert.equal(await field('ph-result').count(),0);
 const solid=await readProductBrief(page);
 assert(solid.includes('Solid pack, no added liquid') && !solid.includes('Reported 4.6') && !solid.includes('Total calcium ions · maximum'));
 await field('pack').selectOption('glass');
 assert.equal(await field('net').count(),0);
 assert.equal(await field('capacity').inputValue(),'');
 assert.equal(await field('peel-result').inputValue(),'125');
 await field('capacity').fill('300');await field('volume').fill('252');
 await field('capacity-basis').selectOption('other');
 assert.match(await field('fill-outcome').innerText(),/Confirm.*27 °C/);
 await field('capacity-basis').selectOption('stated');
 const glass=await readProductBrief(page);
 assert(glass.includes('Reference capacity · 280 mL') && glass.includes('Minimum product volume · 252 mL'));
 assert(!glass.includes('Actual net contents · 400 g') && !glass.includes('Negative gauge pressure confirmed'));
 await field('medium').selectOption('other');
 assert(!(await readProductBrief(page)).includes('Covering-liquid pH · maximum'));
 const report=await page.request.get(base+r.report);
 assert.equal(report.status(),200);
 assert((await report.text()).includes(r.sources.amendment.sha256));
 await page.locator('#productSearch').fill('tomato juice');
 await page.locator('#productList [data-id="'+register.tomatoJuiceReview.id+'"]').click();
 assert.equal(await panel.count(),0);
 assert(!(await readProductBrief(page)).includes('CAN-186'));
 await page.locator('#productSearch').fill('');
}

async function testThermalPacks(page,register,base,artifacts) {
 const r=register.thermalPackReview,[fruit,veg]=r.products;
 const panel=page.locator('.thermal-packs'),field=key=>panel.locator('#tp-'+key);
 async function selectProduct(p) {
  await page.getByRole('button',{name:'Review progress',exact:true}).click();
  await page.getByLabel('Choose a product standard').selectOption(p.id);
  await page.getByRole('button',{name:'Open product standard',exact:true}).click();
  for (const alias of p.aliases) {
   await page.locator('#productSearch').fill(alias);
   assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),p.id);
  }
  assert.equal(await panel.getAttribute('data-product'),p.id);
 }
 await selectProduct(veg);
 await field('lot').fill('VEG-R90');await field('food').fill('Baked beans in tomato sauce');
 await field('net').fill('400');
 for (const row of veg.rows) {
  await field('style').selectOption(row.key);
  assert.equal(await field('drained').inputValue(),'');
  await field('drained').fill(String(row.minimumPercent*4));
  const result=await field('drain-status').innerText();
  assert(result.includes('FSSAI '+veg.clause+row.provision) && result.includes(row.minimumPercent+'.0% · Meets this minimum'));
 }
 await field('style').selectOption('sauce');await field('drained').fill('99.99');
 assert.match(await field('drain-status').innerText(),/Below this minimum/);
 await field('drained').fill('100');
 assert.match(await field('method').innerText(),/0.3 mm.*five minutes/);
 await panel.getByText('Container fill',{exact:true}).click();
 await field('container').selectOption('rigid');
 await field('water-basis').selectOption('other');await field('capacity').fill('300');await field('volume').fill('270');
 assert.match(await field('fill-status').innerText(),/Confirm.*20 °C/);
 await field('water-basis').selectOption('stated');
 assert.equal(await field('capacity').inputValue(),'');
 await field('capacity').fill('300');
 assert.match(await field('fill-status').innerText(),/Minimum occupied volume · 270 mL/);
 await panel.getByText('Label observations',{exact:true}).click();
 await field('medium-check').selectOption('seen');await field('vegetable-check').selectOption('missing');
 const lot=await readProductBrief(page);
 for (const t of ['Current focused reviews: R90, R66','VEG-R90','Baked beans in tomato sauce','25.0% · Meets this minimum',
   '90.0% · Meets this minimum','Vegetable names and percentage range of each · Declaration missing or incomplete',
   base+r.report,veg.amendment.url+'#page=19']) assert(lot.includes(t),t);
 await field('container').selectOption('flexible');
 const flexible=await readProductBrief(page);
 assert(flexible.includes('25.0% · Meets this minimum') && !flexible.includes('Full water capacity · 300 mL'));
 assert(!flexible.includes('90.0% · Meets this minimum'));
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width,height:840});
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth+1));
  if (width===390) await panel.locator('details').first().screenshot({path:path.join(artifacts,'thermal-vegetable-drain-390.png')});
 }
 await selectProduct(fruit);
 assert.equal(await field('lot').inputValue(),'');assert.equal(await field('net').inputValue(),'');
 await field('lot').fill('CHERRY-R90');await field('style').selectOption('liquid');
 await field('net').fill('400');await field('drained').fill('205');
 assert.match(await field('drain-status').innerText(),/Confirm the fruit/);
 await field('fruit').selectOption('cherries');await field('stem').selectOption('included');
 await field('drained').fill('205');
 const uncorrected=await readProductBrief(page);
 assert(uncorrected.includes('Stems included in the drained weight') && !uncorrected.includes('Meets this minimum'));
 await field('stem').selectOption('removed');
 assert.equal(await field('drained').inputValue(),'');
 await field('drained').fill('195');
 const cherries=await readProductBrief(page);
 assert(cherries.includes('Minimum drained solids · 200 g') && cherries.includes('48.75% · Below this minimum'));
 assert(cherries.includes(fruit.amendment.url+'#page=29') && !cherries.includes('VEG-R90') && !cherries.includes('baked beans packed in sauce'));
 await panel.getByText('Label observations',{exact:true}).click();
 await field('cherry-check').selectOption('seen');
 await field('fruit').selectOption('ordinary');assert.equal(await field('drained').inputValue(),'');
 await field('style').selectOption('solid');await field('drained').fill('280');
 const solid=await readProductBrief(page);
 assert(solid.includes('70.0% · Meets this minimum') && !solid.includes('Cherry preparation ·') && !solid.includes('Declaration for cherries packed with stems ·'));
 await page.locator('#productSearch').fill('canned tomatoes');
 await page.locator('#productList [data-id="'+register.cannedTomatoReview.id+'"]').click();
 assert.equal(await panel.count(),0);
 assert(!(await readProductBrief(page)).includes('CHERRY-R90'));
 await page.locator('#productSearch').fill('');
 const src=await page.request.get(base+r.report);assert.equal(src.status(),200);assert((await src.text()).includes(veg.amendment.sha256));
}

async function testFruitCocktail(page,register,base,artifacts) {
 const r=register.fruitCocktailReview;
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.getByLabel('Choose a product standard').selectOption(r.id);
 await page.getByRole('button',{name:'Open product standard',exact:true}).click();
 const panel=page.locator('.fruit-cocktail'),f=key=>panel.locator('#fc-'+key);
 for (const alias of r.aliases) {
  await page.locator('#productSearch').fill(alias);
  assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),r.id);
 }
 await f('pack').selectOption('Flexible pack');await f('lot').fill('FRUIT-R91');
 await f('drained-basis').selectOption('other');
 await f('drained-capacity').fill('400');await f('drained-actual').fill('240');
 assert.match(await f('drained-result').innerText(),/Confirm the mass/);
 await f('drained-basis').selectOption('stated');
 assert.equal(await f('drained-capacity').inputValue(),'');
 await f('drained-capacity').fill('500');
 assert.match(await f('drained-result').innerText(),/48\.0% · Below this minimum/);
 await panel.getByText('Container fill',{exact:true}).click();
 await f('fill-basis').selectOption('stated');await f('fill-capacity').fill('500');await f('fill-actual').fill('450');
 assert.match(await f('fill-result').innerText(),/90\.0% · Meets this minimum/);
 await panel.getByText('Packing medium and label',{exact:true}).click();
 for (const key of ['sugarWater','sugarJuice']) {
  await f('medium').selectOption(key);assert.equal(await f('brix').inputValue(),'');
  await f('brix-basis').selectOption('stated');
  if (key==='sugarJuice') await f('names').fill('pineapple R91');
  for (const b of r.bands) {
   await f('brix').fill(b.min);
   assert.equal(await f('medium-result').innerText(),key==='sugarJuice'?b.juice+' pineapple R91 juice':b.syrup);
  }
 }
 await f('brix').fill('13.95');
 assert.match(await f('medium-result').innerText(),/Between the published bands/);
 await f('brix-basis').selectOption('other');assert.equal(await f('brix').inputValue(),'');
 await f('brix').fill('14');assert.match(await f('medium-result').innerText(),/Confirm the cut-out/);
 await f('medium').selectOption('blend');assert(!(await f('brix').isVisible()));
 await f('names').fill('pear and mango');await f('share').fill('49.99');
 assert.match(await f('medium-result').innerText(),/In water/);
 await f('share').fill('50');
 assert.equal(await f('medium-result').innerText(),'pear and mango juice and water');
 const mixture=await readProductBrief(page);
 for (const s of ['FRUIT-R91','Flexible pack','Full water mass · 500 g','Measured drained fruit · 240 g','Minimum drained fruit · 250 g',
   'Shortfall · 10 g','Occupied volume including medium · 450 mL','90.0% · Meets this minimum','Juice by volume · 50%',
   'pear and mango juice and water','Current focused reviews: R91, R66',r.sources.chapter.url+'#page=4',base+r.report]) assert(mixture.includes(s),s);
 assert(!mixture.includes('Reported liquid strength') && !mixture.includes('pineapple R91'));
 await f('pack').selectOption('Canned');
 await panel.getByText('Canned tropical fruit salad defects',{exact:true}).click();
 await f('identity').selectOption('tropical');
 for (const d of r.defects) {
  await f(d.key+'-basis').selectOption('other');await f(d.key).fill(d.limit);
  assert.match(await f(d.key+'-result').innerText(),/Confirm the reporting basis/);
  await f(d.key+'-basis').selectOption('stated');assert.equal(await f(d.key).inputValue(),'');
  await f(d.key).fill(d.limit);assert.equal(await f(d.key+'-result').innerText(),'Within this maximum');
 }
 await f('seeds').fill('2.01');assert.equal(await f('seeds-result').innerText(),'Above this maximum');
 const inspected=await readProductBrief(page);
 for (const s of ['2 pieces per 100 g of drained fruit','6.5 cm² per 500 g of total contents, averaged','Reported result · 2.01','Above this maximum']) assert(inspected.includes(s),s);
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width,height:840});
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth+1));
  if (width===390) await panel.locator('details').first().screenshot({path:path.join(artifacts,'fruit-cocktail-390.png')});
 }
 await f('pack').selectOption('Flexible pack');
 const conflicting=await readProductBrief(page);
 assert(conflicting.includes('Reconcile the recorded flexible pack') && !conflicting.includes('Reported result · 2.01'));
 assert(!(await f('seeds').isVisible()));
 await f('pack').selectOption('Canned');assert.equal(await f('seeds').inputValue(),'');
 await f('identity').selectOption('other');
 assert(!(await readProductBrief(page)).includes('Reported result · 2.01'));
 await f('identity').selectOption('tropical');assert.equal(await f('seeds').inputValue(),'');
 await page.locator('#productSearch').fill('canned cherries');
 await page.locator('#productList [data-id="'+register.thermalPackReview.products[0].id+'"]').click();
 assert.equal(await panel.count(),0);assert(!(await readProductBrief(page)).includes('FRUIT-R91'));
 await page.locator('#productSearch').fill('');
 const source=await page.request.get(base+r.report);
 assert.equal(source.status(),200);assert((await source.text()).includes(r.sources.amendment.sha256));
}

async function testVegetableMeals(page,register,base,artifacts) {
 const r=register.vegetableMealReview,[curry,soup]=r.products;
 const panel=page.locator('.vegetable-meals'),f=key=>panel.locator('#vm-'+key);
 async function open(product) {
  await page.getByRole('button',{name:'Review progress',exact:true}).click();
  const picker=page.getByLabel('Choose a product standard');
  const ids=await picker.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.equal(ids.length,new Set(ids).size);assert(ids.length>=15);
  assert.equal(await page.locator('#culinary-count').innerText(),'This section has interactive checks for '+ids.length+' catalogue products.');
  await picker.selectOption(product.id);await page.getByRole('button',{name:'Open product standard',exact:true}).click();
  for (const alias of product.aliases) {
   await page.locator('#productSearch').fill(alias);
   assert.equal(await page.locator('#productList [data-id]').first().getAttribute('data-id'),product.id);
  }
  assert.equal(await panel.getAttribute('data-product'),product.id);
 }
 await open(curry);await f('lot').fill('CURRY-R92');await f('food').fill('Vegetable and lentil curry');
 assert.equal(await f('solids').count(),0);
 await f('identity').selectOption('ready');
 await f('pack').selectOption('rigid');await f('water-basis').selectOption('other');
 await f('capacity').fill('400');await f('volume').fill('360');assert.match(await f('fill-result').innerText(),/Confirm full distilled-water/);
 await f('water-basis').selectOption('stated');assert.equal(await f('capacity').inputValue(),'');
 await f('capacity').fill('400');assert.match(await f('fill-result').innerText(),/90.0% · Meets this minimum/);
 await panel.getByText('Supporting records',{exact:true}).click();
 await f('appendix').fill('MB-CURRY-17');await f('additives').fill('AD-17');
 const curryBrief=await readProductBrief(page);
 for(const t of ['Current focused reviews: R92, R67','CURRY-R92','Vegetable and lentil curry','FSSAI 2.3.4(3)',
  'Minimum occupied volume · 360 mL','90.0% · Meets this minimum','Appendix B report · MB-CURRY-17','Additive assessment · AD-17',base+r.report]) assert(curryBrief.includes(t),t);
 await f('pack').selectOption('flexible');const flexible=await readProductBrief(page);
 assert(!flexible.includes('Recorded capacity ·') && !flexible.includes('90.0% · Meets this minimum'));
 await f('identity').selectOption('other');assert(!(await f('pack').isVisible()));
 assert(!(await readProductBrief(page)).includes('MB-CURRY-17'));
 await open(soup);assert.equal(await f('lot').inputValue(),'');
 await f('lot').fill('SOUP-R92');await f('food').fill('Prepared vegetable soup');
 await f('identity').selectOption('vegetable');
 await f('solids-basis').selectOption('other');await f('solids').fill('6');
 assert.match(await f('solids-result').innerText(),/Different reporting basis/);
 const wrong=await readProductBrief(page);assert(wrong.includes('Entered reading (basis unconfirmed) · 6') && !wrong.includes('Meets this minimum'));
 await f('solids-basis').selectOption('stated');assert.equal(await f('solids').inputValue(),'');await f('solids').fill('6.0');
 assert.match(await f('solids-result').innerText(),/5.0%.*\nMeets this minimum/);
 await f('identity').selectOption('tomato');
 assert.equal(await f('solids').inputValue(),'');assert.equal(await f('solids-basis').inputValue(),'');
 await f('solids-basis').selectOption('stated');await f('solids').fill('6.0');
 await panel.getByText('Rigid-container fill',{exact:true}).click();
 await f('pack').selectOption('flexible');
 const tomato=await readProductBrief(page);
 for(const t of ['Current focused reviews: R92','SOUP-R92','Finished soup total soluble solids · 6.0% by mass',
  'Minimum 7.0% total soluble solids by mass.','Below this minimum','Container · Flexible pack','outside the 137-product queue',
  r.sources.gazette.url+'#page=54',r.sources.chapter.url+'#page=11',base+r.report]) assert(tomato.includes(t),t);
 assert(!tomato.includes('R92, R67') && !tomato.includes('CURRY-R92'));
 for (const width of [320,390,1440]) {
  await page.setViewportSize({width,height:840});
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth+1));
  if(width===390) await panel.locator('details').first().screenshot({path:path.join(artifacts,'vegetable-soup-390.png')});
 }
 await f('identity').selectOption('reconstitute');
 assert(!(await f('solids').isVisible()) && !(await f('pack').isVisible()));
 const dry=await readProductBrief(page);
 assert(dry.includes('Review the product as sold') && !dry.includes('Finished soup total soluble solids ·') && !dry.includes('Below this minimum'));
 await page.locator('#productSearch').fill('fruit cocktail');
 await page.locator('#productList [data-id="'+register.fruitCocktailReview.id+'"]').click();
 assert.equal(await panel.count(),0);assert(!(await readProductBrief(page)).includes('SOUP-R92'));
 await page.locator('#productSearch').fill('');
 const source=await page.request.get(base+r.report);assert.equal(source.status(),200);assert((await source.text()).includes(r.sources.gazette.sha256));
}


async function testPrintedLotDates(page) {
 const panel=page.locator('.lot-date-section');
 await panel.locator(':scope > summary').click();
 const f=k=>panel.locator('[data-lot-field="'+k+'"]');
 await f('sku').fill('Date sample');await f('art').fill('A108');await f('pack').selectOption('retail');await f('batch').fill('00108');
 await f('spec').fill('Coding instruction R108');await f('sample').fill('Lot image 108');await f('rule').selectOption('general');await f('band').selectOption('short');
 await f('firstKind').selectOption('packed');await f('lastKind').selectOption('useBy');
 await f('first').fill('01/Apr/26');await f('firstYear').fill('2026');await f('last').fill('31/03/2026');
 assert((await panel.locator('[data-lot-result]').innerText()).includes('Use by precedes packaging'));
 await panel.locator('[data-shelf-panel]>summary').click();
 await f('basisKind').selectOption('packed');await f('targetKind').selectOption('expiry');await f('duration').fill('30');
 await f('durationUnit').selectOption('days');await f('countRule').selectOption('inclusive');
 assert((await panel.locator('[data-lot-result]').innerText()).includes('Expected end date · 30/04/2026'));
 assert((await panel.locator('[data-lot-result]').innerText()).includes('earlier than the expected date'));
 await panel.locator('[data-lot-save]').click();
 const entry=panel.locator('[data-lot-saved] li').filter({hasText:'00108'});await entry.waitFor();
 await panel.locator('[data-lot-next]').click();assert.equal(await f('last').inputValue(),'');assert.equal(await f('sample').inputValue(),'');
 assert.equal(await f('duration').inputValue(),'30');assert.equal(await f('basisDate').inputValue(),'');
 await f('batch').fill('00208');await f('last').fill('APR 2027');assert((await panel.locator('[data-lot-result]').innerText()).includes('Day required'));
 await entry.getByRole('button',{name:'Open',exact:true}).click();assert.equal(await f('firstYear').inputValue(),'2026');assert.equal(await f('batch').inputValue(),'00108');
 const download=page.waitForEvent('download');await panel.locator('[data-lot-export]').click();const file=await download;
 assert(file.suggestedFilename().startsWith('PMSV-Printed-Lot-Dates-'));
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('31/03/2026')&&csv.includes('Use by precedes packaging')&&csv.includes('Coding instruction R108'));
 assert(csv.includes('30/04/2026')&&csv.includes('earlier than the expected date'));
 assert((await readProductBrief(page)).includes('Expected 30/04/2026'));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}

async function testDateMarkingArtwork(page) {
 const panel=page.locator('.small-pack-section');
 if(!await panel.evaluate(el=>el.open))await panel.locator(':scope > summary').click();
 await panel.locator('[data-small-new]').click();
 const field=k=>panel.locator('[data-small-field="'+k+'"]');
 await field('sku').fill('Date review SKU');await field('art').fill('Date artwork R107');await field('pack').selectOption('retail');
 await field('dateArticle').selectOption('candy');await field('dateRef').fill('Finished candy spec R107');await field('dateLife').selectOption('long');
 assert.equal(await field('sku').inputValue(),'Date review SKU');
 assert.equal(await field('art').inputValue(),'Date artwork R107');
 assert.equal(await field('pack').inputValue(),'retail');
 const row=k=>panel.locator('[data-small-row="'+k+'"]');
 await row('made').locator('select').selectOption('missing');await row('expiry').locator('select').selectOption('bestBefore');
 assert((await row('expiry').innerText()).includes('5(10)(d)(v)'));
 assert((await row('made').innerText()).includes('missing declaration'));
 await panel.locator('[data-small-save]').click();
 const saved=panel.locator('[data-small-saved] li').filter({hasText:'Date artwork R107'});
 await saved.getByRole('button',{name:'Open',exact:true}).click();
 assert.equal(await row('expiry').locator('select').inputValue(),'bestBefore');
 const download=page.waitForEvent('download');await panel.locator('[data-small-export]').click();
 const file=await download;const csv=fs.readFileSync(await file.path(),'utf8');
 assert(csv.includes('Finished candy spec R107')&&csv.includes('5(10)(d)(v)'));
 assert((await readProductBrief(page)).includes('Finished candy spec R107'));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}

async function testBatchSiteArtwork(page){
 const panel=page.locator('.trace-section'),small=page.locator('.small-pack-section');
 const f=k=>panel.locator('[data-trace-field="'+k+'"]'),sf=k=>small.locator('[data-small-field="'+k+'"]');
 const out=panel.locator('[data-trace-result]'),n='10000000000001',old='10000000000002';
 const master='01\tExample North\t'+n+'\tapproved\nR9 | Example West | '+old+' | retired';
 const requestCount=await page.evaluate(()=>PMSVIngredientPercentage.requestRows().length);
 await panel.locator(':scope > summary').click();
 await f('sku').fill('Example R105');await f('art').fill('Batch mapping proof R106');await f('pack').selectOption('inner');
 await f('batch').fill('01X27');await f('width').fill('2');await f('masterRef').fill('Site master R106 v1');await f('master').fill(master);
 await f('role').selectOption('different');await f('recordRef').fill('Packing record R106 lot A');await f('recordLicence').fill(n);
 await f('printState').selectOption('list');await f('printList').fill('01 | '+n);
 assert((await out.innerText()).includes('Batch, site and operator licence agree'));
 await f('printList').fill('01 | '+n+'\nR9 | '+old);
 assert((await out.innerText()).includes('retired code R9'));await f('printList').fill('01 | '+old);
 assert((await out.innerText()).includes('master gives '+n));
 await f('printState').selectOption('absent');await f('qrState').selectOption('list');await f('qrList').fill('01 | '+n);
 assert((await out.innerText()).includes('Record the decoded content'));
 await f('scanRef').fill('Decoded sample R106');assert((await out.innerText()).includes('Batch, site and operator licence agree'));
 await f('qrState').selectOption('generic');await f('outerState').selectOption('list');await f('outerRef').fill('Retail outer R106');
 await f('outerList').fill(n);assert((await out.innerText()).includes('Link a saved Small-pack'));
 await panel.locator('[data-trace-save]').click();await panel.getByText('Saved batch/site checks (1)',{exact:true}).waitFor();
 await panel.locator('[data-trace-placement]').click();await small.locator('[data-small-new]').click();
 assert.equal(await sf('sku').inputValue(),'Example R105');
 await sf('art').fill('Batch mapping proof R106');await sf('pack').selectOption('inner');await sf('operator').selectOption('different');
 await sf('origin').selectOption('domestic');await sf('method').selectOption('visible');await sf('unit').selectOption('cm2');
 await sf('area').fill('85');await sf('measureRef').fill('Formed pack R106');await sf('outerType').selectOption('multi');
 await sf('outerRef').fill('Retail outer R106');await small.locator('[data-small-seen="siteLic"]').selectOption('outer');
 await small.locator('[data-small-save]').click();await small.getByText('Saved small-pack checks (2)',{exact:true}).waitFor();
 assert((await out.innerText()).includes('85 cm² · Formed pack R106 · Retail outer R106'));
 assert((await out.innerText()).includes('English/Hindi'));
 await panel.locator('[data-trace-next]').click();assert.equal(await f('master').inputValue(),master);assert.equal(await f('batch').inputValue(),'');
 assert.equal(await f('recordLicence').inputValue(),'');assert.equal(await f('printState').inputValue(),'');
 await f('batch').fill('R9X99');await f('recordRef').fill('Packing record R106 lot B');
 assert((await out.innerText()).includes('resolves to retired code R9'));
 await panel.locator('[data-trace-save]').click();await panel.getByText('Saved batch/site checks (2)',{exact:true}).waitFor();
 await panel.locator('[data-trace-saved] li').filter({hasText:'01X27'}).getByRole('button',{name:'Open',exact:true}).click();
 assert.equal(await f('recordLicence').inputValue(),n);assert.equal(await f('outerRef').inputValue(),'Retail outer R106');
 const dl=page.waitForEvent('download');await panel.locator('[data-trace-export]').click();const file=await dl;
 assert(file.suggestedFilename().startsWith('PMSV-Batch-Site-Review-'));
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('01X27')&&csv.includes('resolves to retired code R9')&&csv.includes('85 cm² · Formed pack R106'));
 assert((await readProductBrief(page)).includes('Saved batch/site checks (2)'));
 const other=panel.locator('[data-trace-saved] li').filter({hasText:'R9X99'});await other.getByRole('button',{name:'Remove',exact:true}).click();await other.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>PMSVIngredientPercentage.requestRows().length),requestCount);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Batch/site review overflows viewport');
}

async function testSmallPackArtwork(page) {
 const panel=page.locator('.small-pack-section');
 const f=k=>panel.locator('[data-small-field="'+k+'"]');
 const row=k=>panel.locator('[data-small-row="'+k+'"]');
 const seen=(k,v)=>row(k).locator('select').selectOption(v);
 const result=k=>row(k).locator('[data-small-finding]').innerText();
 await panel.locator(':scope > summary').click();
 await f('sku').fill('Example R105');await f('art').fill('Wrapper R105 v1');await f('pack').selectOption('inner');
 await f('origin').selectOption('domestic');await f('operator').selectOption('different');
 await f('method').selectOption('panel');await f('area').fill('10000');await f('unit').selectOption('mm2');
 await f('outerType').selectOption('multi');await seen('ownerLic','outer');
 assert((await result('ownerLic')).includes('Confirm visible package area'));
 await f('method').selectOption('visible');assert((await panel.locator('[data-small-status]').innerText()).includes('100 cm²'));
 await f('measureRef').fill('Formed wrapper R105');assert((await result('ownerLic')).includes('outer revision'));
 await f('outerRef').fill('Retail pouch R105 v2');assert((await result('ownerLic')).includes('Hindi list omits'));
 await seen('made','outer');await seen('expiry','outer');assert((await result('expiry')).includes('lacks a size route'));
 await f('area').fill('2999.99');assert((await result('made')).includes('Recorded on the matching'));
 await f('area').fill('3000');assert((await result('made')).includes('lacks a size route'));
 await seen('address','code');assert((await result('address')).includes('Record a scan'));
 await f('scanRef').fill('Decoded address R105');assert((await result('address')).includes('under 8(5)'));
 await seen('siteLic','code');await seen('owner','code');assert((await result('owner')).includes('does not cover'));
 await seen('food','pack');await seen('irradiated','na');await row('irradiated').locator('input').fill('Process declaration R105');
 assert((await result('irradiated')).includes('Process declaration R105'));
 assert(await row('importer').locator('select').isDisabled());await f('origin').selectOption('repacked');
 await seen('premises','outer');assert((await result('premises')).includes('lacks a size route'));
 await panel.locator('[data-small-save]').click();await panel.getByText('Saved small-pack checks (1)',{exact:true}).waitFor();
 const expected=await page.evaluate(()=>PMSVIngredientPercentage.requestRows().length);
 await panel.locator('[data-small-new]').click();assert.equal(await f('sku').inputValue(),'Example R105');assert.equal(await f('art').inputValue(),'');
 await f('art').fill('Nonretail R105');await f('pack').selectOption('nonretail');
 assert((await panel.locator('[data-small-status]').innerText()).includes('regulation 10'));
 await panel.locator('[data-small-save]').click();await panel.getByText('Saved small-pack checks (2)',{exact:true}).waitFor();
 const saved=panel.locator('[data-small-saved] li').filter({hasText:'Wrapper R105 v1'});
 await saved.getByRole('button',{name:'Open',exact:true}).click();assert.equal(await f('outerRef').inputValue(),'Retail pouch R105 v2');
 const dl=page.waitForEvent('download');await panel.locator('[data-small-export]').click();const file=await dl;
 assert(file.suggestedFilename().startsWith('PMSV-Small-Pack-Declarations-'));
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('Decoded address R105')&&csv.includes('Process declaration R105')&&csv.includes('Nonretail R105'));
 assert((await readProductBrief(page)).includes('Saved small-pack checks (2)'));
 const extra=panel.locator('[data-small-saved] li').filter({hasText:'Nonretail R105'});await extra.getByRole('button',{name:'Remove',exact:true}).click();await extra.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>PMSVIngredientPercentage.requestRows().length),expected);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Small-pack declaration fields overflow viewport');
}

async function testArtworkIngredientOrder(page) {
 const panel=page.locator('.order-section'),f=k=>panel.locator('[data-order-field="'+k+'"]');
 const entry=(i,k)=>panel.locator('[data-order-index="'+i+'"] [data-order-line="'+k+'"]');
 const outcome=panel.locator('[data-order-result]'),rd=page.locator('#rdRequests');
 await panel.locator(':scope > summary').click();
 await f('sku').fill('Example R104');await f('art').fill('Outer R104 v1');await f('pack').selectOption('outer');
 await f('scope').selectOption('group');await f('listName').fill('Emulsifiers');await f('coverage').selectOption('selected');await f('presentation').selectOption('named');
 await entry(0,'name').fill('Additive A');await entry(0,'alias').fill('A');await entry(0,'amount').fill('300');await entry(0,'unit').selectOption('g');
 await entry(1,'name').fill('Additive B');await entry(1,'alias').fill('B');await entry(1,'unit').selectOption('kg');
 await f('printed').fill('B\nA');await panel.locator('[data-order-save]').click();
 await panel.getByText('Saved ingredient-order checks (1)',{exact:true}).waitFor();
 await rd.locator('summary').click();await rd.getByText('1 open request.',{exact:true}).waitFor();
 const questions=await rd.locator('tbody td').nth(2).textContent();
 assert(questions.includes('approved formula reference')&&questions.includes('Additive B')&&!questions.includes('Printed'));
 await f('recipe').fill('Approved R104 recipe v3');await entry(1,'amount').fill('0.2');
 assert.equal(await entry(0,'amount').inputValue(),'300');assert.equal(await f('printed').inputValue(),'B\nA');
 assert((await outcome.innerText()).includes('Printed B before A. The recorded quantity of A is higher.'));
 await panel.locator('[data-order-save]').click();await rd.getByText('No open recipe requests in saved artwork checks.',{exact:true}).waitFor();
 await rd.locator('summary').click();
 await entry(0,'amount').fill('200');assert((await outcome.innerText()).includes('A = B'));
 await panel.locator('[data-order-new]').click();assert.equal(await f('recipe').inputValue(),'Approved R104 recipe v3');
 await f('scope').selectOption('relief');await f('listName').fill('Preparation R104');await f('sourceRef').fill('Supplier breakdown R104');
 await f('share').fill('5.00');assert((await outcome.innerText()).includes('5% or more'));
 await f('share').fill('4.999');await f('function').selectOption('yes');
 assert((await outcome.innerText()).includes('Check its declaration')||(await outcome.innerText()).includes('check its declaration'));
 await panel.locator('[data-order-save]').click();await panel.getByText('Saved ingredient-order checks (2)',{exact:true}).waitFor();
 const old=panel.locator('[data-order-saved] li').filter({hasText:'Emulsifiers'});
 await old.getByRole('button',{name:'Open',exact:true}).click();assert.equal(await entry(0,'amount').inputValue(),'300');
 const dl=page.waitForEvent('download');await panel.locator('[data-order-export]').click();const file=await dl;
 assert(file.suggestedFilename().startsWith('PMSV-Artwork-Ingredient-Order-'));
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('A → B')&&csv.includes('Supplier breakdown R104')&&csv.includes('0.2 kg'));
 assert((await readProductBrief(page)).includes('Saved ingredient-order checks (2)'));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Ingredient-order form overflows viewport');
}

async function testRecipeSamples(page,open){
 const powder='04-04-1-coconut-milk-powder',drink='102-102-1-14-7-ksheerapaka-mystic-milk-quartet';
 await open(powder);
 const box=page.locator('.crop-scope'),field=k=>box.locator('[data-ws-field="'+k+'"]');
 await box.locator(':scope > summary').click();await box.locator('.crop-inputs > summary').click();
 await field('crop_af').selectOption('kernel');await field('crop_afRef').fill('Coconut intake specification');await field('crop_afLot').fill('Kernel lot 5');
 const result=box.locator('[data-crop-result="total"]');assert((await result.innerText()).includes('15 µg/kg'));
 await field('crop_af').selectOption('other');assert.equal(await field('crop_afLot').inputValue(),'');assert(!(await result.innerText()).includes('15 µg/kg'));
 await open(drink);
 await page.locator('.vet-scope>summary').click();await page.locator('[data-vet-assessment]>summary').click();
 for(const date of ['2026-11-30','2026-12-01']){
  await page.locator('.vet-scope [data-ws-field="vetDate"]').fill(date);
  const download=page.waitForEvent('download');await page.locator('[data-recipe-samples-export]').click();const file=await download;
  assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+drink+'-Sample-Criteria-'+date+'-R173.csv');
  const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('buffalo milk')&&csv.includes('Saffrole'));
  assert.equal(csv.includes('"Saffrole","10","ppm"'),date==='2026-11-30');
 }
}
async function testCarobPowder(page,open){
  await open('06-06-2-carob-powder');
  const guide=page.locator('[data-carob-powder]');
  assert.match(await guide.locator('h3').innerText(),/carob powder/i);
  const disclosure=guide.locator('[data-nutrition-disclosure]');
  if(await disclosure.count()) await disclosure.locator(':scope > summary').click();
  await guide.locator('[data-ar-field="serving"]').fill('5');
  await guide.locator('[data-ar-field="report"]').fill('Carob powder analysis');
  await guide.locator('[data-ar-value="0"]').fill('180');
  assert.equal(await guide.locator('[data-ar-serve="0"]').innerText(),'9');
  await guide.locator('[data-ar-field="report"]').fill('');
  assert.equal(await guide.locator('[data-ar-results]').isDisabled(),true);
  const getReview=page.waitForEvent('download');
  await guide.locator('[data-ar-export]').click();
  const reviewFile=await getReview;
  const reviewText=fs.readFileSync(await reviewFile.path(),'utf8');
  assert.match(reviewText,/acid.insoluble matter/i);
  assert.match(reviewText,/tannin/i);
  assert.match(reviewText,/https:\/\/[^,"]*fssai\.gov\.in/i);

  const section=page.locator('[data-cp-lot-review]');
  const lotField=name=>section.locator('[data-cp-'+name+']');
  const metric=(kind,name)=>section.locator('[data-cp-'+kind+'="'+name+'"]');
  await lotField('material').selectOption('carob');
  await lotField('lot').fill('CP17-TEST-A');
  await lotField('report').fill('Test lab A');
  await lotField('basis').selectOption('asSold');
  for(const [name,amount,unit] of [['ash','12','gKg'],['matter','5','percent'],['tannin','1500','mgKg']]){
    await metric('unit',name).selectOption(unit);
    await metric('value',name).fill(amount);
  }
  assert.equal(await lotField('save').isEnabled(),true);
  await lotField('save').click();
  await metric('value','tannin').fill('1501');
  assert.match(await metric('result','tannin').innerText(),/above|exceed/i);
  await lotField('lot').fill('CP17-TEST-B');
  await lotField('report').fill('Test lab B');
  await lotField('material').selectOption('carob');
  await lotField('basis').selectOption('asSold');
  for(const [name,amount,unit] of [['ash','1.3','percent'],['matter','4.9','percent'],['tannin','0.09','percent']]){
    await metric('unit',name).selectOption(unit);
    await metric('value',name).fill(amount);
  }
  await lotField('save').click();
  await lotField('cases').selectOption({label:'CP17-TEST-A · Test lab A'});
  assert.equal(await metric('value','tannin').inputValue(),'1500');
  assert.equal(await metric('unit','tannin').inputValue(),'mgKg');
  assert.equal(await lotField('report').inputValue(),'Test lab A');
  const getLot=page.waitForEvent('download');
  await lotField('export').click();
  const lotFile=await getLot;
  assert.equal(lotFile.suggestedFilename(),'PMSV-Carob-Powder-Lot.csv');
  const lotCsv=fs.readFileSync(await lotFile.path(),'utf8');
  assert.match(lotCsv,/CP17-TEST-A/);
  assert.match(lotCsv,/1500/);
  assert.match(lotCsv,/acid.insoluble matter/i);
  await lotField('cases').selectOption({label:'CP17-TEST-B · Test lab B'});
  assert.equal(await metric('value','tannin').inputValue(),'0.09');
  assert.match(await metric('result','tannin').innerText(),/below/i);
 }
async function testCasingAndEgg(page,open){
 const casing='08-08-4-animal-casings',egg='10-10-2-egg-powder';
 await open(casing);
 {
  const guide=page.locator('[data-animal-casings]');
  assert.match(await guide.locator('h3').innerText(),/animal casings/i);
  const nutrition=guide.locator('[data-nutrition-disclosure]');
  if (await nutrition.count()) await nutrition.locator(':scope > summary').click();
  await guide.locator('[data-ar-field="serving"]').fill('5');
  await guide.locator('[data-ar-value="0"]').fill('160');
  await guide.locator('[data-ar-field="report"]').fill('Test casing nutrition report');
  assert.equal(await guide.locator('[data-ar-serve="0"]').innerText(),'8');
  await guide.locator('[data-ar-field="report"]').fill('');
  assert.equal(await guide.locator('[data-ar-results]').isDisabled(),true);

  const reviewDownload=page.waitForEvent('download');
  await guide.locator('[data-ar-export]').click();
  const reviewFile=await reviewDownload;
  assert.match(reviewFile.suggestedFilename(),/Animal-Casings-Requirements-2026-12-02\.csv$/i);
  const requirements=fs.readFileSync(await reviewFile.path(),'utf8');
  assert.match(requirements,/half.{1,4}circumference/i);
  assert.match(requirements,/diameter/i);

  const inspection=page.locator('[data-casing-inspection]');
  const field=name=>inspection.locator('[data-ci-'+name+']');
  await field('organ').selectOption('small');
  await field('form').selectOption('salted');
  assert.match(await field('method').innerText(),/diameter/i);
  await field('species').fill('Sheep');
  await field('lot').fill('Casing lot 16');
  await field('calibre').fill('22.5');
  await field('inspection').selectOption('clear');
  assert.equal(await field('export').isEnabled(),true);
  await field('inspection').selectOption('defect');
  assert.equal(await field('export').isDisabled(),true);
  await field('defect').first().check();
  const lotDownload=page.waitForEvent('download');
  await field('export').click();
  const lotRecord=fs.readFileSync(await (await lotDownload).path(),'utf8');
  assert.match(lotRecord,/Casing lot 16/);assert.match(lotRecord,/22\.5/);
  await field('form').selectOption('dried');
  assert.match(await field('method').innerText(),/half.{1,4}circumference/i);
  assert.equal(await field('calibre').inputValue(),'');
  assert.equal(await field('export').isDisabled(),true);
 }
 await page.locator('.vet-scope>summary').click();await page.locator('[data-vet-assessment]>summary').click();
 const f=k=>page.locator('.vet-scope [data-ws-field="'+k+'"]'),out=page.locator('[data-vet-comparison]');
 await f('vetMatrix').selectOption('casing');await f('vetRow').selectOption('vet-1-0');await f('vetCasingPortion').selectOption('small');
 await f('vetCasingProcess').selectOption('salted');await f('vetSource').fill('Sheep natural casing spec');
 await f('vetProcessRef').fill('Casing as-sold sampled mass reference');await f('vetCasingLot').fill('Lot 1');
 await f('vetValue').fill('0.01');await f('vetUnit').selectOption('mg/kg');await f('vetReport').fill('Casing report');
 await f('vetReportLot').fill('Lot 2');await f('vetBasis').check();assert((await out.innerText()).includes('matching lot'));
 await f('vetReportLot').fill('Lot 1');assert(!(await f('vetBasis').isChecked()));await f('vetBasis').check();
 assert((await out.innerText()).includes('At or below'));
 await open(egg);assert((await page.locator('[data-animal-review]').innerText()).includes('47.1%'));
 const download=page.waitForEvent('download');await page.locator('[data-animal-export]').click();const file=await download;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+egg+'-Sample-Criteria-R173.csv');
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('47.1%')&&csv.includes('incoming whole hen egg')&&csv.includes('≥ 4.2'));
}
async function testFunctionalSpice(page,open){
 const id='99-99-7-mixtures-preparations-premix-of-functional-ingredients';
 await open(id);
 const download=page.waitForEvent('download');await page.locator('[data-botanical-export]').click();
 const file=await download;assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+id+'-Functional-Spice-Criteria-R173.csv');
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('Curcuma longa')&&csv.includes('incoming ground spice')&&!csv.includes('suppliedPowder'));
 const box=page.locator('.crop-scope');await box.locator(':scope > summary').click();await box.locator('.crop-inputs > summary').click();
 const field=k=>box.locator('[data-ws-field="'+k+'"]'),status=box.locator('[data-crop-result="total"]');
 await field('crop_botanical').selectOption('turmeric');await field('crop_botanicalRef').fill('Spec A');
 await field('crop_af').selectOption('compoundPremix');await field('crop_botanicalLot').fill('Batch P');await field('crop_afRef').fill('Premix recipe and classification A');
 assert((await status.innerText()).includes('20 µg/kg'));
 await field('crop_af').selectOption('incomingPowder');assert.equal(await field('crop_botanicalLot').inputValue(),'');
 await field('crop_botanicalLot').fill('Batch S');await field('crop_afRef').fill('Spice intake record');
 assert((await status.innerText()).includes('30 µg/kg'));
 await field('crop_botanical').selectOption('other');assert.equal(await field('crop_botanicalLot').inputValue(),'');assert.equal(await field('crop_af').inputValue(),'');
 assert(!(await status.innerText()).includes('30 µg/kg'));
}
async function testAdditiveMetalPlan(page,open){
 const nutraId='99-99-1-additives-va-vf-of-nutraceutical-regulations-excluding-those-already-standardised';
 await open(nutraId);
 const lookup=page.locator('[data-ns-lookup]');
 const use=field=>lookup.locator('[data-ns-'+field+']');
 await use('category').selectOption('slimming');await use('entry').selectOption('24');
 await use('amount').fill('321');await use('confirm').check();
 assert.match(await use('status').innerText(),/Above/);
 await use('category').selectOption('format');await use('entry').selectOption('34');
 assert.equal(await use('amount').inputValue(),'');assert.match(await use('unit').innerText(),/mg\/capsule/);
 await use('amount').fill('200');await use('confirm').check();
 assert.match(await use('status').innerText(),/At or below/);
 await use('amount').fill('201');assert.equal(await use('confirm').isChecked(),false);
 await use('confirm').check();assert.match(await use('status').innerText(),/Above/);
 const assessmentDownload=page.waitForEvent('download');await use('export').click();
 const assessmentFile=await assessmentDownload;
 assert.match(fs.readFileSync(await assessmentFile.path(),'utf8'),/mg\/capsule/);
 const id='99-99-1-additives-permitted-under-appendix-a-of-fss-fps-and-fa-regulations-2011-and-other-';
 await open(id);
 const dose=page.locator('[data-ad-dose]');
 const doseField=k=>dose.locator('[data-ad-use="'+k+'"]');
 await doseField('route').selectOption('chocolate');
 await doseField('amount').fill('8');await doseField('strength').fill('50');await doseField('mass').fill('10');await doseField('other').fill('1');
 assert.equal(await dose.locator('[data-ad-result]').innerText(),'500 mg/kg');
 await dose.locator('[data-ad-confirm]').check();
 assert.match(await dose.locator('[data-ad-status]').innerText(),/Within/);
 await doseField('other').fill('1.1');
 assert.equal(await dose.locator('[data-ad-confirm]').isChecked(),false);
 await dose.locator('[data-ad-confirm]').check();
 assert.match(await dose.locator('[data-ad-status]').innerText(),/Above/);
 const doseExport=page.waitForEvent('download');await dose.locator('[data-ad-use-csv]').click();
 const doseFile=await doseExport;
 assert.match(fs.readFileSync(await doseFile.path(),'utf8'),/Above the selected numerical maximum/);
 await doseField('route').selectOption('emulsifier');assert.equal(await doseField('amount').inputValue(),'');
 const dl=page.waitForEvent('download');await page.locator('[data-additive-metal-export]').click();
 const file=await dl;assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+id+'-Additive-Metals-R173.csv');
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('PGPR')&&csv.includes('Dry matter')&&!csv.includes('Acetylated distarch'));
 const box=page.locator('.metal-scope');await box.locator(':scope > summary').click();
 const field=k=>box.locator('[data-ws-field="'+k+'"]');
 await field('panelAdditiveINS').selectOption('476');await field('panelAdditiveSpec').fill('PGPR specification');
 await field('panelAdditiveRoute').fill('Classified additive, food category and use verified');await field('panelAdditiveLot').fill('R129');
 await field('panelAdditiveAsBasis').selectOption('dry');
 const status=box.locator('[data-panel-metal="As"]');assert((await status.innerText()).includes('Named finished article'));
 await field('panelAdditiveINS').selectOption('blend');
 assert.equal(await field('panelAdditiveLot').inputValue(),'');assert(!(await status.innerText()).includes('Named finished article'));
}
async function testAyurvedaPlan(page,open){
 await open('102-102-1-14-7-ksheerapaka-mystic-milk-quartet');
 const drink=page.locator('[data-kp-batch]');
 const drinkField=key=>drink.locator('[data-kp-input="'+key+'"]');
 assert.equal(await drink.locator('[data-kp-output="0"]').innerText(),'—');
 await drinkField('milk').fill('200');await drinkField('sugar').fill('20');await drinkField('volume').fill('200');
 assert.equal(await drink.locator('[data-kp-output="1"]').innerText(),'3.68');
 assert.equal(await drink.locator('[data-kp-output="3"]').innerText(),'10');
 assert.equal(await drink.locator('[data-kp-output="0"]').innerText(),'147.5');
 await drinkField('volume').fill('0');assert.equal(await drink.locator('[data-kp-output="3"]').innerText(),'—');
 assert.match(await page.locator('[data-ksheerapaka] [data-ar-basis-label]').innerText(),/100 mL/);

 const narikelaId='102-102-1-14-3-narikela-ksheerika-milky-coconut-delight';
 await open(narikelaId);
 const batch=page.locator('[data-narikela-yield]');
 const weight=key=>batch.locator('[data-nk-weight="'+key+'"]');
 assert.equal(await batch.locator('[data-nk-value="1"]').innerText(),'—');
 await weight('milk').fill('100');
 await weight('coconut').fill('50');
 await weight('yield').fill('100');
 assert.equal(await batch.locator('[data-nk-value="1"]').innerText(),'5.18');
 assert.equal(await batch.locator('[data-nk-value="3"]').innerText(),'25.17');
 await weight('yield').fill('151');
 assert.equal(await batch.locator('[data-nk-value="1"]').innerText(),'—');
 assert.match(await batch.locator('[data-nk-status]').innerText(),/exceeds/);
 const assessment=page.locator('#veterinaryExportDate'), previousDate=await assessment.inputValue();
 if(previousDate!=='2026-12-02')await batch.locator('[data-nk-date]').click();
 assert.equal(await assessment.inputValue(),'2026-12-02');
 await assessment.fill(previousDate);

 const id='102-102-1-14-2-ksheerasara-sweetened-condensed-milk';
 await open(id);
 const box=page.locator('[data-testing-plan]');await box.locator(':scope > summary').click();
 const rows=box.locator('[data-plan-results] tbody tr');await rows.first().waitFor();assert.equal(await rows.count(),10);
 const field=k=>box.locator('[data-ws-field="'+k+'"]');
 await field('ayRecipe').fill('Signed recipe 14.2');
 await field('ayIngredient').selectOption('present');await field('ayIngredientRef').fill('Recipe includes black pepper');
 await box.locator('[data-ayurveda-controls] details>summary').click();
 await field('ayAnalyte').selectOption('Aflatoxin B1');await field('aySample').fill('Finished lot K2');
 await field('ayReport').fill('Report K2');await field('ayValue').fill('10');await field('ayUnit').selectOption('µg/kg');
 await field('ayBasis').check();
 const outcome=box.locator('[data-ayurveda-outcome]');assert((await outcome.innerText()).includes('At or below'));
 const dl=page.waitForEvent('download');await box.locator('[data-ayurveda-export]').click();const f=await dl;
 assert.equal(f.suggestedFilename(),'PMSV-FSSAI-'+id+'-Schedule-D-R173.csv');
 const csv=fs.readFileSync(await f.path(),'utf8');assert(csv.includes('Report K2')&&csv.includes('Recipe includes black pepper'));
 await field('ayUnit').selectOption('mg/L');assert(!(await field('ayBasis').isChecked()));
 await field('ayBasis').check();assert((await outcome.innerText()).includes('compatible'));
 await field('ayIngredient').selectOption('absent');assert.equal(await field('ayIngredientRef').inputValue(),'');
}
async function testChildSupplement(page,open){
 await open('formulated-supplements-children');
 const dl=page.waitForEvent('download');
 await page.locator('[data-child-crop-export]').click();
 const file=await dl;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-Child-Supplement-Criteria-R173.csv');
 assert.equal(fs.readFileSync(await file.path(),'utf8').trim().split(/\r?\n/).length,16);
 const box=page.locator('.crop-scope');
 await box.locator(':scope > summary').click();
 await box.locator('.crop-inputs > summary').click();
 const field=k=>box.locator('[data-ws-field="'+k+'"]');
 const total=box.locator('[data-crop-result="total"]');
 await field('crop_af').selectOption('finishedBlend');await field('crop_afRef').fill('Cereal and pulse blend lot 7');
 assert((await total.innerText()).includes('Confirm marketed age'));
 await field('crop_childAge').selectOption('covered');await field('crop_childAgeRef').fill('Marketed age in spec 3');
 assert((await total.innerText()).includes('20 µg/kg'));
 await field('crop_af').selectOption('finishedCereal');await field('crop_afRef').fill('Cereal product spec 2');
 assert((await total.innerText()).includes('15 µg/kg'));
 await field('crop_ochra').selectOption('rye');await field('crop_ochraRef').fill('Incoming rye lot 3');
 const ota=box.locator('[data-crop-result="ota"]');assert((await ota.innerText()).includes('5 µg/kg'));
 await field('crop_childAge').selectOption('other');
 assert(!(await ota.innerText()).includes('5 µg/kg'));assert.equal(await field('crop_childAgeRef').inputValue(),'');
}
async function testSpicedFood(page,open){
 const id='10-10-3-pickled-eggs';
 await open(id);
 assert((await page.locator('[data-first-source]').innerText()).includes('drained egg'));
 const dl=page.waitForEvent('download');
 await page.locator('[data-spice-food-export]').click();
 const file=await dl;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+id+'-Aflatoxin-Criteria-R173.csv');
 const report=fs.readFileSync(await file.path(),'utf8');
 assert(report.includes('spiced gravy')&&report.includes('Incoming spice')&&!report.includes('05-05-1-dry-mixtures'));
 const box=page.locator('.crop-scope');
 await box.locator(':scope > summary').click();
 await box.locator('.crop-inputs > summary').click();
 const scope=box.locator('[data-ws-field="crop_af"]'),ref=box.locator('[data-ws-field="crop_afRef"]');
 await scope.selectOption('finishedSpice');await ref.fill('Lot P26, mixed pickle and spice gravy');
 assert((await box.locator('[data-crop-result="total"]').innerText()).includes('20 µg/kg'));
 await scope.selectOption('incomingSpice');
 assert.equal(await ref.inputValue(),'');
 await ref.fill('Incoming spice lot S26');
 assert((await box.locator('[data-crop-result="b1"]').innerText()).includes('15 µg/kg'));
 await scope.selectOption('portion');await ref.fill('Drained eggs only');
 assert((await box.locator('[data-crop-result="b1"]').innerText()).includes('Sample basis unresolved'));
}
async function testSaltAndIngredientRoutes(page,open){
 const salt='12-12-1-salt-substitutes';
 await open(salt);
 const box=page.locator('.crop-scope'),field=k=>box.locator('[data-ws-field="'+k+'"]');
 await box.locator(':scope > summary').click();await box.locator('.crop-inputs > summary').click();
 await field('crop_af').selectOption('flourFood');await field('crop_afRef').fill('Approved formula 138');await field('crop_afLot').fill('Final lot 138');
 const result=box.locator('[data-crop-result="total"]');
 assert(!(await result.innerText()).includes('20 µg/kg'));
 await field('crop_saltCereal').fill('Wheat');
 assert((await result.innerText()).includes('20 µg/kg'));
 const d=page.waitForEvent('download');await page.locator('[data-route-export]').click();const f=await d;
 assert.equal(f.suggestedFilename(),'PMSV-FSSAI-'+salt+'-Ingredient-Checks-2026-11-29-R173.csv');
 const csv=fs.readFileSync(await f.path(),'utf8');assert(csv.includes('Approved formula 138')&&csv.includes('Final lot 138'));
 await field('crop_af').selectOption('incomingFlour');assert.equal(await field('crop_saltCereal').inputValue(),'');assert.equal(await field('crop_afLot').inputValue(),'');
 await field('crop_saltCereal').fill('Rice');await field('crop_afRef').fill('Intake 138');await field('crop_afLot').fill('Flour 138');assert((await result.innerText()).includes('15 µg/kg'));
 await field('crop_af').selectOption('flourAbsent');await field('crop_afRef').fill('Sugar-only formula');await field('crop_afLot').fill('Lot 2');
 assert(!(await result.innerText()).includes('20 µg/kg'));
 const ids=await page.evaluate(()=>PMSVTestingPlan.routeIds);
 await open(ids.polyols);
 const panel=page.locator('.metal-scope');
 await panel.locator(':scope > summary').click();
 const poly=k=>panel.locator('[data-ws-field="'+k+'"]');
 await poly('panelAdditiveINS').selectOption('965(ii)');await poly('panelAdditiveSpec').fill('Supplier 143');await poly('panelAdditiveRoute').fill('11.6 use approval');
 await poly('panelAdditiveLot').fill('M-143');await poly('panelPolyolFunction').selectOption('stabilizer');await poly('panelAdditiveAsBasis').selectOption('dry');
 assert((await panel.locator('[data-panel-metal="As"]').innerText()).includes('Lot M-143'));
 await poly('panelPolyolFunction').selectOption('sweetener');assert.equal(await poly('panelAdditiveAsBasis').inputValue(),'');
 assert(!(await panel.locator('[data-panel-metal="As"]').innerText()).includes('Lot M-143'));
 const refDownload=page.waitForEvent('download');await page.locator('[data-polyol-export]').click();const polyolFile=await refDownload;
 assert.equal(polyolFile.suggestedFilename(),'PMSV-FSSAI-Polyol-Metal-Checks-R173.csv');
 assert.equal(fs.readFileSync(await polyolFile.path(),'utf8').trim().split(/\r?\n/).length,10);
 await page.getByRole('button',{name:'Open Sorbitol worksheet',exact:true}).click();
 await page.locator('[data-ws-id="'+ids.sorbitol+'"] .ws-inputs').waitFor();
 await open(ids.enzyme);assert((await page.locator('[data-ingredient-routes]').innerText()).includes('5 mg/kg'));
 const enzyme = page.locator('[data-enzyme-preparations]');
 const worksheet = enzyme.locator('[data-nutrition-disclosure]');
 assert.equal(await worksheet.getAttribute('open'), null);
 assert.match(await enzyme.innerText(), /5\(3\)\(c\)\(x\)/);
 await worksheet.locator('summary').click();
 const form = worksheet.locator('[data-ar-form]');
 await form.selectOption('liquid');
 assert.equal(await worksheet.locator('[data-ar-basis-label]').innerText(), 'Your value per 100 mL');
 assert.equal(await worksheet.locator('[data-ar-reference="0"]').innerText(), '—');
 await worksheet.locator('[data-ar-field="report"]').fill('Liquid enzyme nutrition report');
 await worksheet.locator('[data-ar-field="serving"]').fill('10');
 await worksheet.locator('[data-ar-value="0"]').fill('30');
 assert.equal(await worksheet.locator('[data-ar-serve="0"]').innerText(), '3');
 await form.selectOption('powder');
 assert.equal(await worksheet.locator('[data-ar-field="report"]').inputValue(), '');
 assert.equal(await worksheet.locator('[data-ar-basis-label]').innerText(), 'Your value per 100 g');
 await open(ids.cocoa);assert((await page.locator('[data-ingredient-routes]').innerText()).includes('INS 503(i)'));
 const assessment=page.locator('#veterinaryExportDate'),original=await assessment.inputValue();
 for(const date of ['2026-11-29','2026-12-01']){
  await assessment.fill(date);
  const ready=page.waitForEvent('download');
  await page.locator('#downloadIngredientRoutes').click();
  const file=await ready,expected='PMSV-FSSAI-Salt-Substitute-and-Ingredient-Checks'+(date==='2026-11-29'?'':'-'+date)+'-R173.csv';
  assert.equal(file.suggestedFilename(),expected);
  const exported=fs.readFileSync(await file.path(),'utf8');
  assert(exported.includes(ids.salt)&&exported.includes(ids.sorbitol)&&exported.includes(ids.enzyme)&&exported.includes('INS 503(i)'));
  assert(!exported.includes('Approved formula 138')&&!exported.includes('Flour 138'));
 }
 await assessment.fill(original);
}
async function testImportAndSampleForms(page,open){
 const field=(element,key)=>element.locator('[data-ws-field="'+key+'"]');
 await open('99-99-1-sajji-khar');
 const metals=page.locator('.metal-scope');
 await metals.locator(':scope > summary').click();
 await field(metals,'panelKharForm').selectOption('imported');
 await field(metals,'panelKharDocument').fill('Bill 137');
 await field(metals,'panelKharLot').fill('Lot 137');
 await field(metals,'panelKharCurrent').check();
 await metals.locator('.metal-analysis > summary').click();
 await field(metals,'panelLabMetal').selectOption('Hg');
 await field(metals,'panelLabSample').fill('Lot 137');
 await field(metals,'panelLabRef').fill('Report 137');
 await field(metals,'panelLabNumber').fill('1000');
 await field(metals,'panelLabUnit').selectOption('µg/kg');
 await field(metals,'panelLabBasis').check();
 assert.match(await metals.locator('[data-panel-lab]').innerText(),/Within the cited Mercury/);
 assert.match(await page.locator('[data-hg-value]').textContent(),/1.0/);
 const dl=page.waitForEvent('download');await metals.locator('[data-sample-review-export]').click();
 const file=await dl;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-99-99-1-sajji-khar-Sample-Checks-R173.csv');
 const contents=fs.readFileSync(await file.path(),'utf8');
 assert(contents.includes('Report 137')&&contents.includes('Bill 137')&&contents.includes('cs_ins_26_2021'));
 await metals.locator('[data-plan-vet-date]').fill('2026-12-01');
 assert(!await field(metals,'panelKharCurrent').isChecked());
 assert.doesNotMatch(await page.locator('[data-hg-value]').textContent(),/1.0/);
 await field(metals,'panelKharCurrent').check();await field(metals,'panelKharLot').fill('Replacement lot');
 assert(!await field(metals,'panelKharCurrent').isChecked());
 await open('100-100-royal-jelly');
 const jellyGuide = page.locator('[data-royal-jelly]');
 const nutritionPanel = jellyGuide.locator('[data-nutrition-disclosure]');
 assert.equal(await nutritionPanel.getAttribute('open'), null);
 await nutritionPanel.locator('summary').click();
 assert.equal(await nutritionPanel.locator('[data-ar-reference="1"]').innerText(), '11–18');
 assert.equal(await nutritionPanel.locator('[data-ar-field="report"]').inputValue(), '');
 await nutritionPanel.locator('[data-ar-field="report"]').fill('Royal jelly Type 1 report');
 await nutritionPanel.locator('[data-ar-field="serving"]').fill('5');
 await nutritionPanel.locator('[data-ar-value="1"]').fill('12');
 assert.equal(await nutritionPanel.locator('[data-ar-serve="1"]').innerText(), '0.6');
 await nutritionPanel.locator('[data-ar-form]').selectOption('type2');
 assert.equal(await nutritionPanel.locator('[data-ar-field="report"]').inputValue(), '');
 assert.equal(await nutritionPanel.locator('[data-ar-reference="5"]').innerText(), '2–8');

 const form=page.locator('[data-variant-composition]'),reference=page.locator('.ws-inputs [data-ws-field="reference"]');
 await field(form,'compVariant').selectOption('Type 1');
 const delta=field(form,'criterion').locator('option').filter({hasText:'isotopic'});
 await field(form,'criterion').selectOption(await delta.getAttribute('value'));
 assert.equal(await field(form,'result').getAttribute('inputmode'),'text');
 await reference.fill('Jelly sample 137');await field(form,'compReport').fill('Isotope report 137');
 await field(form,'result').fill('−29');await field(form,'unitConfirmed').check();
 assert.match(await form.locator('[data-ws-outcome]').innerText(),/Within/);
 await field(form,'result').fill('-29.00001');await field(form,'unitConfirmed').check();
 assert.match(await form.locator('[data-ws-outcome]').innerText(),/Outside/);
 await field(form,'compVariant').selectOption('Type 2');
 assert.equal(await field(form,'result').inputValue(),'');
 assert.equal(await field(form,'compReport').inputValue(),'');
 assert.equal(await field(form,'criterion').locator('option').count(),9);
 assert.match(await form.innerText(),/62–68.5/);
 await open('100-100-cow-or-buffalo-colostrum-and-colostrum-products');
 await field(form,'compVariant').selectOption('Colostrum Powder');
 const igg=field(form,'criterion').locator('option').filter({hasText:'IgG'});
 await field(form,'criterion').selectOption(await igg.getAttribute('value'));
 await reference.fill('Colostrum lot 137');await field(form,'compReport').fill('IgG report 137');
 await field(form,'result').fill('8.5');await field(form,'unitConfirmed').check();
 assert.match(await form.locator('[data-ws-outcome]').innerText(),/Within/);
 const exportDate=page.waitForEvent('download');await form.locator('[data-sample-review-export]').click();
 const sample=fs.readFileSync(await (await exportDate).path(),'utf8');
 assert(sample.includes('IgG report 137')&&sample.includes('Scorched particles')&&sample.includes('21_10_2024'));
 const nutrition=page.locator('[data-colostrum]');
 const profile=nutrition.locator('[data-ar-form]');
 const nutritionField=name=>nutrition.locator('[data-ar-field="'+name+'"]');
 await profile.selectOption('liquidMl');
 assert.equal(await nutrition.locator('[data-ar-basis-label]').textContent(),'Your value per 100 mL');
 await nutritionField('report').fill('Colostrum volume reference');
 await nutritionField('serving').fill('25');
 await nutritionField('pack').fill('250');
 await nutrition.locator('[data-ar-value="1"]').fill('8');
 assert.equal(await nutrition.locator('[data-ar-serve="1"]').textContent(),'2');
 const nutritionDownload=page.waitForEvent('download');
 await nutrition.locator('[data-ar-results]').click();
 const nutritionCsv=fs.readFileSync(await (await nutritionDownload).path(),'utf8');
 assert(nutritionCsv.includes('Serving mL')&&nutritionCsv.includes('Net pack mL'));
 await profile.selectOption('powder');
 assert.equal(await nutrition.locator('[data-ar-basis-label]').textContent(),'Your value per 100 g');
 assert.equal(await nutrition.locator('[data-ar-reference="2"]').textContent(),'17.5');
 assert.equal(await nutritionField('report').inputValue(),'');
 await profile.selectOption('liquidMl');
 assert.equal(await nutritionField('serving').inputValue(),'25');
 assert.equal(await nutrition.locator('[data-ar-serve="1"]').textContent(),'2');

}
async function testCatechuReview(page,open){
 await open('04-04-1-catechu-edible');
 const guide=page.locator('[data-edible-catechu]');
 assert.match(await guide.locator('h3').innerText(),/catechu/i);
 await guide.locator('[data-ar-field="report"]').fill('Catechu nutrition test');
 await guide.locator('[data-ar-field="serving"]').fill('2');
 await guide.locator('[data-ar-value="0"]').fill('140');
 assert.equal(await guide.locator('[data-ar-serve="0"]').innerText(),'2.8');
 const panel=page.locator('[data-ce-lot-review]'),field=k=>panel.locator('[data-ce-'+k+']'),cell=(k,id)=>panel.locator('[data-ce-'+k+'="'+id+'"]');
 await field('lot').fill('CE18-A');await field('report').fill('Analysis A');await field('variant').selectOption('ordinary');
 await cell('unit','acid').selectOption('percent');await cell('value','acid').fill('0.51');await cell('method','acid').check();
 assert.match(await cell('outcome','acid').innerText(),/Above/);await field('save').click();
 await field('variant').selectOption('bhatti');assert.equal(await cell('value','acid').inputValue(),'');
 await cell('unit','acid').selectOption('gKg');await cell('value','acid').fill('15');await cell('method','acid').check();
 assert.match(await cell('outcome','acid').innerText(),/evidence of the bhatti method/i);
 await field('variantRef').fill('Bhatti process record A');assert.match(await cell('outcome','acid').innerText(),/At or below/);
 await field('mark').selectOption('absent');await field('colour').selectOption('expected');
 assert.match(await field('observations').innerText(),/missing or inconspicuous/i);
 await field('save').click();
 await field('cases').selectOption({label:'CE18-A · Analysis A · Ordinary edible catechu'});
 assert.equal(await cell('value','acid').inputValue(),'0.51');
 await field('cases').selectOption({label:'CE18-A · Analysis A · Bhatti Katha'});
 assert.equal(await cell('value','acid').inputValue(),'15');
 const waiting=page.waitForEvent('download');await field('export').click();
 const file=await waiting;assert.equal(file.suggestedFilename(),'PMSV-Edible-Catechu-Lot.csv');
 const saved=fs.readFileSync(await file.path(),'utf8');
 assert.match(saved,/Bhatti process record A/);assert.match(saved,/Dark green, then purple/);assert.match(saved,/1\.5/);
 await cell('value','acid').fill('15.01');assert.equal(await cell('method','acid').isChecked(),false);
 await cell('method','acid').check();assert.match(await cell('outcome','acid').innerText(),/Above/);
}
async function testIngredientChecks(page,open){
 const leaf='100-100-silver-leaf-chandi-ka-warq';
 await open(leaf);
 const scope=page.locator('.metal-scope');await scope.locator(':scope > summary').click();
 const f=k=>scope.locator('[data-ws-field="'+k+'"]');
 await f('panelSilverForm').selectOption('leaf');
 await f('panelSilverSpec').fill('Leaf specification 174');
 await f('panelSilverUse').fill('Food-category use record');
 await f('panelSilverLot').fill('Leaf lot 136');
 await f('panelSilverDry').check();
 assert((await scope.locator('[data-panel-metal="Pb"]').innerText()).includes('Documented silver leaf as colour'));
 assert(!(await scope.locator('[data-panel-metal="As"]').innerText()).includes('Documented silver leaf as colour'));
 await scope.locator('.metal-analysis > summary').click();
 await f('panelLabMetal').selectOption('Pb');
 await f('panelLabSample').fill('Leaf lot 136');
 await f('panelLabRef').fill('Lab 136');
 await f('panelLabNumber').fill('10');
 await f('panelLabUnit').selectOption('mg/kg');
 await f('panelLabBasis').check();
 assert((await scope.locator('[data-panel-lab]').innerText()).includes('Within the cited Lead'));
 const download=page.waitForEvent('download');await page.locator('[data-ingredient-export]').click();
 const file=await download;assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+leaf+'-Ingredient-Checks-R173.csv');
 assert(fs.readFileSync(await file.path(),'utf8').includes('Lab 136'));
 await f('panelSilverLot').fill('Substitute lot');
 assert(!(await f('panelSilverDry').isChecked()));assert(!(await f('panelLabBasis').isChecked()));
 await open('04-04-1-catechu-edible');
 const ws=page.locator('.ws-inputs'),field=k=>ws.locator('[data-ws-field="'+k+'"]');
 assert.equal(await field('criterion').locator('option').count(),5);
 await field('ingredientSubtype').selectOption('bhatti');
 const option=field('criterion').locator('option').filter({hasText:'Bhatti Katha'});
 await field('criterion').selectOption(await option.getAttribute('value'));
 await field('reference').fill('Bhatti lot');
 await field('compReport').fill('Ash report');await field('result').fill('1.2');await field('unitConfirmed').check();
 assert((await ws.locator('[data-ws-outcome]').innerText()).includes('Within the cited'));
 await field('ingredientSubtype').selectOption('ordinary');
 assert.equal(await field('criterion').inputValue(),'');assert.equal(await field('result').inputValue(),'');
}
async function testCoffeeBlend(page,open){
 const id='coffee-chicory-mixture';
 await open(id);
 const panel=page.locator('[data-coffee-panel]'),field=k=>panel.locator('[data-ws-field="'+k+'"]');
 await field('coffeeForm').selectOption('instant');
 const reference=page.locator('.ws-inputs [data-ws-field="reference"]');
 await reference.fill('Coffee lot 17');
 await field('coffeePct').fill('70.25');
 assert((await panel.locator('[data-coffee-label]').innerText()).includes('COFFEE 70.25%, CHICORY 29.75%'));
 await field('coffeeArtwork').fill('Coffee proof 171');
 await field('coffeeFront').selectOption('yes');
 await field('coffeePdp').fill('100');
 await field('coffeeHeight').fill('1');
 await field('coffeePrint').fill('70.25');
 await field('chicoryPrint').fill('29.75');
 const wording=panel.locator('[data-coffee-label]');
 assert.match(await wording.innerText(),/Printed shares match/);
 assert.match(await wording.innerText(),/Measured 1 mm, meets the minimum/);
 await panel.locator('[data-coffee-date]').fill('2027-07-01');
 await field('coffeePdp').fill('100.01');
 assert.match(await wording.innerText(),/Minimum font height 2 mm. Measured 1 mm, below/);
 await field('coffeeHeight').fill('2');
 await panel.locator('[data-coffee-date]').fill('2026-11-29');
 assert.match(await wording.innerText(),/artwork planning until 1 July 2027/);
 const option=field('criterion').locator('option').filter({hasText:'Coffee content'});
 await field('criterion').selectOption(await option.getAttribute('value'));
 await field('compReport').fill('Dry-basis report 22');
 await field('result').fill('51');
 await field('unitConfirmed').check();
 assert((await panel.locator('[data-ws-outcome]').innerText()).includes('Within the cited'));
 const dl=page.waitForEvent('download');await page.locator('[data-coffee-export]').click();
 const file=await dl;assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+id+'-Coffee-Checks-R173.csv');
 const csv=fs.readFileSync(await file.path(),'utf8');
 assert(['COFFEE 70.25%, CHICORY 29.75%','Coffee proof 171','Measured 2 mm','Dry-basis report 22','Ingredient sample only','Coffee lot 17'].every(t=>csv.includes(t)));
 assert(!csv.includes('Decaffeinated instant blend'));
 await field('coffeeArtwork').fill('Coffee proof 172');
 for(const key of ['coffeeFront','coffeePdp','coffeeHeight','coffeePrint','chicoryPrint'])assert.equal(await field(key).inputValue(),'');
 await field('coffeeForm').selectOption('regular_roasted_ground');
 assert.equal(await field('result').inputValue(),'');assert.equal(await field('coffeePct').inputValue(),'');
 assert.equal(await field('coffeeArtwork').inputValue(),'');
 await open('coffee');
 await field('coffeeForm').selectOption('green');
 const pesticides=page.locator('.pest-scope');
 await pesticides.locator(':scope > summary').click();
 const matrix=pesticides.locator('[data-ws-field="pestMatrix"]');
 await matrix.selectOption('coffee');
 await field('coffeeForm').selectOption('roasted_ground');
 assert.equal(await matrix.count(),0);
}
async function testPowderStandards(page,open){
 const arrow='06-06-2-arrowroot',singhara='06-06-2-water-chestnut-flour-singhare-ka-atta';
 const exportChecks=async id=>{
  const pending=page.waitForEvent('download');
  await page.locator('[data-powder-export]').click();
  const file=await pending;
  assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+id+'-Powder-Checks-R173.csv');
  return fs.readFileSync(await file.path(),'utf8');
 };
 await open(arrow);
 const arrowCsv=await exportChecks(arrow);
 assert.equal(arrowCsv.trim().split(/\r?\n/).length,2);
 assert(arrowCsv.includes('purified starch')&&!arrowCsv.includes('Lovibond'));
 await open(singhara);
 const inputs=page.locator('.ws-inputs'),field=k=>inputs.locator('[data-ws-field="'+k+'"]');
 assert.equal(await field('criterion').locator('option').count(),4);
 await field('criterion').selectOption('powder-moisture');
 await field('reference').fill('Singhara lot S17');
 await field('compReport').fill('Report S17');
 await field('result').fill('12.0');
 await field('unitConfirmed').check();
 assert((await inputs.locator('[data-ws-outcome]').innerText()).includes('Within the cited'));
 const csv=await exportChecks(singhara);
 assert(['English Gazette','Hindi table','100 mg/kg','Report S17','Singhara lot S17'].every(token=>csv.includes(token)));
 await field('result').fill('12.1');
 assert(!await field('unitConfirmed').isChecked());
 await field('unitConfirmed').check();
 assert((await inputs.locator('[data-ws-outcome]').innerText()).includes('Outside'));
 const crop=page.locator('.crop-scope');
 await crop.locator(':scope > summary').click();
 await crop.locator('.crop-inputs > summary').click();
 const sample=k=>crop.locator('[data-ws-field="'+k+'"]');
 await sample('crop_af').selectOption('trapaFood');
 await sample('crop_afRef').fill('Milling record');
 await sample('crop_afLot').pressSequentially('First lot');
 assert.equal(await sample('crop_afRef').inputValue(),'Milling record');
 await sample('crop_trapaSpecies').selectOption('Trapa bispinosa');
 await sample('crop_trapaArticle').fill('Food containing nuts decision');
 assert.match(await crop.locator('[data-crop-result="total"]').innerText(),/Documented finished article/);
 await sample('crop_afLot').fill('Replacement lot');
 for(const k of ['crop_trapaSpecies','crop_trapaArticle','crop_afRef'])assert.equal(await sample(k).inputValue(),'');

}
async function testSweetenerSamples(page,open){
 const id='11-11-1-misri';
 await open(id);
 const inputs=page.locator('.ws-inputs'),field=k=>inputs.locator('[data-ws-field="'+k+'"]');
 await field('criterion').selectOption('1');await field('reference').fill('Lot M17');await field('compReport').fill('Total ash report M17');
 await field('result').fill('0.4');await field('unitConfirmed').check();
 assert((await inputs.locator('[data-ws-outcome]').innerText()).includes('Within the cited'));
 await field('reference').fill('Lot M18');assert(!(await field('unitConfirmed').isChecked()));
 const metal=page.locator('.metal-scope');await metal.locator(':scope > summary').click();
 const f=k=>metal.locator('[data-ws-field="'+k+'"]');
 await f('panelDextrinForm').selectOption('misri');await f('panelDextrinSpec').fill('Finished Misri as sugar');await f('panelDextrinLot').fill('Lot M17');
 await f('panelDextrinReport').fill('Sulphated ash method M17');await f('panelDextrinAsh').fill('1.0');await f('panelDextrinBasis').check();
 const lead=metal.locator('[data-panel-metal="Pb"]');assert((await lead.innerText()).includes('condition is unmet'));
 await f('panelDextrinAsh').fill('1.01');await f('panelDextrinBasis').check();
 assert((await lead.innerText()).includes('Lot M17'));
 const dl=page.waitForEvent('download');await metal.locator('[data-sugar-export]').click();const file=await dl;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-'+id+'-Sweetener-Checks-R173.csv');
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('Sulphated ash method M17')&&csv.includes('Published conditional lead maximum'));
}
async function testDextrinLead(page,open){
 await open('99-99-7-dietary-fibre-dextrin-soluble-fibre');
 const box=page.locator('.metal-scope');
 await box.locator(':scope > summary').click();
 const field=key=>box.locator('[data-ws-field="'+key+'"]');
 await field('panelDextrinForm').selectOption('ingredient');
 await field('panelDextrinSpec').fill('Purified dextrin spec');
 await field('panelDextrinLot').fill('DX-24');
 await field('panelDextrinReport').fill('DX ash report and method');
 await field('panelDextrinAsh').fill('1.00');
 await field('panelDextrinBasis').check();
 const lead=box.locator('[data-panel-metal="Pb"]');
 assert((await lead.innerText()).includes('condition is unmet'));
 await field('panelDextrinAsh').fill('1.01');
 assert(!await field('panelDextrinBasis').isChecked());
 await field('panelDextrinBasis').check();
 assert((await lead.innerText()).includes('DX-24'));
 const dl=page.waitForEvent('download');
 await box.locator('[data-dextrin-export]').click();
 const file=await dl;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-Dextrin-Lead-Check-R173.csv');
 assert(fs.readFileSync(await file.path(),'utf8').includes('DX ash report and method'));
 await field('panelDextrinLot').fill('DX-25');
 assert.equal(await field('panelDextrinAsh').inputValue(),'');
 assert(!await field('panelDextrinBasis').isChecked());
}
async function testCocoaMixWorksheet(page,open){
 await open('05-05-1-dry-mixtures-of-cocoa-and-sugars');
 const box=page.locator('[data-cocoa-mix]');await box.locator('summary').click();
 const f=name=>box.locator('[data-ws-field="'+name+'"]');
 await f('mixScope').selectOption('direct');await f('mixName').selectOption('drink-reduced');
 await f('mixRecipe').fill('Approved cocoa recipe 124');await f('mixPowderRef').fill('Cocoa powder supplier 124');
 await f('mixCocoa').fill('25');await f('mixButter').fill('10');
 assert((await box.locator('[data-mix-outcome]').innerText()).includes('powder matches'));
 const download=page.waitForEvent('download');await box.locator('[data-mix-export]').click();const file=await download;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-Cocoa-Mix-Criteria-R173.csv');
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('Approved cocoa recipe 124')&&csv.includes('Moisture'));
 await f('mixName').selectOption('chocolate');assert(await f('mixButter').isHidden());
 await f('mixCocoa').fill('32');await f('mixDryCocoa').fill('28');assert((await box.locator('[data-mix-outcome]').innerText()).includes('disagree'));
 await f('mixRecipe').fill('Replacement recipe');assert.equal(await f('mixCocoa').inputValue(),'');assert.equal(await f('mixDryCocoa').inputValue(),'');
 const waiting=page.waitForEvent('download');await page.locator('#downloadPendingSources').click();const queue=await waiting;
 assert.equal(queue.suggestedFilename(),'PMSV-FSSAI-Pending-CTR-Sources-R173.csv');
 const text=fs.readFileSync(await queue.path(),'utf8');assert(!text.includes('purified-vending-water')&&text.includes('coffee-chicory-mixture')&&!text.includes('11-11-1-edible-lactose'));
}
async function testFruitMicrobiology(page,open){
 const field=k=>page.locator('[data-micro-form-panel] [data-ws-field="'+k+'"]');
 await open('fruit-juices');
 const panel=page.locator('[data-micro-form-panel]');
 await panel.locator('summary').click();
 await field('microForm').selectOption('fruit-04a-ph');
 await field('microFormRef').fill('Fruit pasteurization record T161');
 const rows=panel.locator('[data-micro-form-results] tbody tr');
 assert.equal(await rows.count(),8);
 await field('microPh').fill('4.39');
 assert.equal(await rows.count(),8);
 await field('microPhRef').fill('pH report T161');
 assert.equal(await rows.count(),7);
 assert.match(await panel.locator('[role="status"]').innerText(),/exclusion applied/);
 const download=page.waitForEvent('download');await panel.locator('[data-export-micro-form]').click();
 const file=await download;
 const csv=fs.readFileSync(await file.path(),'utf8');
 assert(csv.includes('pH report T161')&&csv.includes('4.39')&&!csv.includes('Listeria monocytogenes'));
 await field('microPh').fill('4.40');assert.equal(await field('microPhRef').inputValue(),'');
 await field('microPhRef').fill('Boundary report T161');
 assert.equal(await rows.count(),8);assert.match(await panel.locator('[role="status"]').innerText(),/Listeria retained/);
 await field('microForm').selectOption('fruit-02-liquid');
 assert.equal(await field('microPh').inputValue(),'');assert.equal(await field('microFormRef').inputValue(),'');
 assert(!await field('microPh').isVisible());
 await open('vegetable-juices');await panel.locator('summary').click();
 await field('microForm').selectOption('fruit-04a');await field('microFormRef').fill('Vegetable pasteurization T161');
 assert.equal(await field('microPh').count(),0);
 assert.equal(await rows.count(),8);assert.match(await rows.allTextContents().then(a=>a.join(' ')),/Listeria monocytogenes/i);
 const bulk=page.waitForEvent('download');await page.locator('#downloadFruitMicro').click();
 const all=fs.readFileSync(await (await bulk).path(),'utf8');
 assert.equal(all.trim().split('\r\n').length,1263);assert(!all.includes('T161'));
}

async function testMilkLogoArtwork(page,open){
 const id='100-100-cow-or-buffalo-colostrum-and-colostrum-products';
 await open(id);
 const panel=page.locator('[data-milk-panel]'),field=k=>panel.locator('[data-ws-field="'+k+'"]');
 const result=panel.locator('[data-milk-result]');
 await panel.locator('summary').click();
 await field('milkArtwork').fill('Colostrum artwork R170');
 await field('milkClass').selectOption('eligible');
 await field('milkPresent').selectOption('yes');
 for(const [k,v] of Object.entries({milkArea:'499.99',milkSquareW:'8',milkSquareH:'8',milkDropH:'6.08',milkDropW:'4',milkCmyk:'89/58/0/0'}))await field(k).fill(v);
 assert.match(await result.innerText(),/Artwork planning.*meet the published/);
 await panel.locator('[data-milk-date]').fill('2028-07-01');
 assert.match(await result.innerText(),/in force.*meet the published/);
 const planDates=await page.locator('[data-plan-vet-date]').evaluateAll(inputs=>inputs.map(input=>input.value));
 assert(planDates.length>0&&planDates.every(date=>date==='2028-07-01'));
 await field('milkArea').fill('500');assert.match(await result.innerText(),/smaller band only/);
 await field('milkArea').fill('500.01');
 assert.match(await result.innerText(),/square width below 12 mm/);
 await field('milkDropW').fill('');
 assert.match(await result.innerText(),/Pending measurement or evidence for drop width/);
 const single=page.waitForEvent('download');await panel.locator('[data-milk-export]').click();
 assert(fs.readFileSync(await (await single).path(),'utf8').includes('Colostrum artwork R170'));
 const all=page.waitForEvent('download');await page.locator('#downloadMilkScope').click();
 const csv=fs.readFileSync(await (await all).path(),'utf8');assert(!csv.includes('Colostrum artwork R170'));assert.equal(csv.trim().split('\r\n').length,93);
 await field('milkArtwork').fill('New revision');
 assert.equal(await field('milkClass').inputValue(),'');assert.equal(await field('milkArea').inputValue(),'');
 await panel.locator('[data-milk-date]').fill('2026-11-29');
 await open('05-05-1-chocolate');await panel.locator('summary').click();
 await field('milkPresent').selectOption('yes');assert.match(await result.innerText(),/outside the eligible categories/);
 assert.equal(await field('milkSquareW').count(),0);
}

async function testEggResidueReports(page,open){
 await open('10-10-2-egg-powder');
 const guide=page.locator('[data-egg-powder]');
 const profile=guide.locator('[data-ar-form]');
 assert.equal(await profile.locator('option').count(),3);
 for(const [variant,expected] of [['whole','48.17'],['yolk','33.63'],['white','84.08']]){
  await profile.selectOption(variant);
  assert.equal(await guide.locator('[data-ar-reference="1"]').textContent(),expected);
 }
 await guide.locator('[data-ar-field="report"]').fill('Egg white nutrition report');
 await guide.locator('[data-ar-field="serving"]').fill('10');
 await guide.locator('[data-ar-value="1"]').fill('82');
 assert.equal(await guide.locator('[data-ar-serve="1"]').textContent(),'8.2');
 await profile.selectOption('whole');
 assert.equal(await guide.locator('[data-ar-field="report"]').inputValue(),'');
 const reviewDownload=page.waitForEvent('download');
 await guide.locator('[data-ar-export]').click();
 const review=fs.readFileSync(await (await reviewDownload).path(),'utf8');
 assert(review.includes('≥47.1%')&&review.includes('≥45%')&&review.includes('45.0% ≤ protein <47.1%'));
 const panel=page.locator('[data-egg-residue-panel]'),field=k=>panel.locator('[data-ws-field="'+k+'"]');
 await panel.locator('summary').click();
 for(const [k,v] of Object.entries({eggIntakeLot:'Incoming 169',eggIntakeReport:'Intake report',eggExportHchLot:'Export lot 169',eggExportHchReport:'Export report'}))await field(k).fill(v);
 await field('eggIntakeUnit').selectOption('µg/kg');await field('eggExportHchUnit').selectOption('mg/kg');
 await field('eggIntake_cap').fill('<0.5');assert.match(await panel.locator('[data-egg-residue-result="eggIntake_cap"]').innerText(),/Inconclusive/);
 for(const [k,v] of Object.entries({total:'0.06',alpha:'0.005',beta:'0.005',gamma:'0.05'}))await field('eggExportHch_'+k).fill(v);
 assert.match(await panel.locator('[data-egg-hch-review]').innerText(),/Above the export-order reference: HCH/);
 const lot=page.waitForEvent('download');await panel.locator('[data-egg-residue-export]').click();
 const saved=fs.readFileSync(await (await lot).path(),'utf8');assert(saved.includes('Incoming 169')&&saved.includes('Export lot 169')&&saved.includes('Inconclusive'));
 const template=page.waitForEvent('download');await page.locator('#downloadEggResidues').click();
 const blank=fs.readFileSync(await (await template).path(),'utf8');assert(!blank.includes('Incoming 169'));assert.equal(blank.trim().split('\r\n').length,11);
 await field('eggExportHchUnit').selectOption('µg/kg');assert.equal(await field('eggExportHch_total').inputValue(),'');assert.equal(await field('eggIntake_cap').inputValue(),'<0.5');
 await field('eggIntakeLot').fill('Different intake');assert.equal(await field('eggIntake_cap').inputValue(),'');assert.equal(await field('eggIntakeReport').inputValue(),'');assert.equal(await field('eggExportHchLot').inputValue(),'Export lot 169');
}
async function testCocoaGrades(page,open){
 await open('05-05-1-cocoa-mass-or-cocoa-chocolate-liquor-and-cocoa-cake');
 const panel=page.locator('[data-cocoa-grades]'),field=k=>panel.locator('[data-ws-field="'+k+'"]');
 await panel.locator('summary').click();
 assert.match(await panel.innerText(),/incoming whole cocoa beans/);
 for(const [key,value] of Object.entries({gradeLot:'Grade test lot',gradeSpec:'Bean contract',gradeReport:'Bean report',gradeWeight:'95',gradeCombined:'5'}))await field(key).fill(value);
 assert.match(await panel.locator('[data-grade-result="gradeWeight"]').innerText(),/Grade I: Outside minimum · Grade II: Meets minimum/);
 assert.match(await panel.locator('[data-grade-result="gradeCombined"]').innerText(),/Grade I: Outside maximum · Grade II: Meets maximum/);
 const lot=page.waitForEvent('download');await panel.locator('[data-grade-export]').click();
 assert(fs.readFileSync(await (await lot).path(),'utf8').includes('Grade test lot'));
 const bulk=page.waitForEvent('download');await page.locator('#downloadCocoaGrades').click();
 const csv=fs.readFileSync(await (await bulk).path(),'utf8');assert(!csv.includes('Grade test lot'));assert.equal(csv.trim().split('\r\n').length,7);
 await field('gradeReport').fill('Replacement report');assert.equal(await field('gradeWeight').inputValue(),'');assert.equal(await field('gradeCombined').inputValue(),'');
 await field('gradeLot').fill('Another lot');assert.equal(await field('gradeSpec').inputValue(),'');assert.equal(await field('gradeReport').inputValue(),'');
}
async function testOrganicResidues(page,open){
 const id='coffee-chicory-mixture';
 await open(id);
 const panel=page.locator('[data-organic-panel]');
 await panel.locator(':scope > summary').click();
 const field=name=>panel.locator('[data-ws-field="'+name+'"]');
 const outcome=panel.locator('[data-organic-outcome]');
 await field('orgRow').selectOption('raw-coffee-129');
 assert.match(await panel.innerText(),/raw coffee beans/i);
 await field('orgLot').fill('ORG-173-LOT');
 await field('orgProof').fill('Organic scope certificate 173');
 await field('orgReport').fill('Laboratory report 173');
 await field('orgLoq').fill('.002');
 await field('orgKind').selectOption('quantified');
 await field('orgValue').fill('0.005');
 assert.doesNotMatch(await outcome.innerText(),/Organic maximum/);
 await field('orgBasis').check();
 assert.match(await outcome.innerText(),/Organic maximum 0.005 mg.kg.*At or below/);
 const plan=page.locator('[data-testing-plan]');
 await plan.locator(':scope > summary').click();
 await plan.locator('[data-plan-area]').selectOption('Organic food · insecticide residues');
 assert.match(await plan.locator('[data-plan-results]').innerText(),/ORG-173-LOT/);
 await field('orgValue').fill('0.005001');
 assert.match(await outcome.innerText(),/Above the cited limit/);
 assert.match(await plan.locator('[data-plan-results]').innerText(),/Above the cited limit/);
 await field('orgLoq').fill('0.01');
 assert.match(await outcome.innerText(),/LOQ exceeds the assessment limit of 0.005/);
 await field('orgLoq').fill('0.002');
 await field('orgKind').selectOption('less');
 await field('orgValue').fill('0.02');
 assert.match(await outcome.innerText(),/Organic maximum 0.005 mg.kg.*Inconclusive/);
 const productDownload=page.waitForEvent('download');
 await panel.locator('[data-organic-export]').click();
 const product=await productDownload;
 assert.equal(product.suggestedFilename(),'PMSV-FSSAI-'+id+'-Organic-Insecticide-Residues-2026-11-29-R173.csv');
 const sample=fs.readFileSync(await product.path(),'utf8');
 assert(sample.includes('ORG-173-LOT')&&sample.includes('Inconclusive')&&sample.includes('raw coffee beans'));
 await page.locator('#veterinaryExportDate').fill('2026-11-29');
 const bulkDownload=page.waitForEvent('download');
 await page.locator('#downloadOrganicResidues').click();
 const bulk=await bulkDownload;
 assert.equal(bulk.suggestedFilename(),'PMSV-FSSAI-Organic-Insecticide-Residues-2026-11-29-R173.csv');
 const all=fs.readFileSync(await bulk.path(),'utf8').trim();
 assert.equal(all.split(/\r?\n/).length,2224);
 assert(!all.includes('ORG-173-LOT')&&!all.includes('Organic scope certificate 173'));
 await panel.locator('[data-organic-date]').fill('2026-12-01');
 assert.equal(await field('orgBasis').isChecked(),false);
 assert.equal(await plan.locator('[data-plan-vet-date]').inputValue(),'2026-12-01');
 await plan.locator('[data-plan-vet-date]').fill('2026-11-29');
 assert.equal(await panel.locator('[data-organic-date]').inputValue(),'2026-11-29');
 await field('orgLot').fill('ORG-173-LOT-B');
 for(const key of ['orgProof','orgReport','orgLoq','orgKind','orgValue'])assert.equal(await field(key).inputValue(),'');
 assert.doesNotMatch(await outcome.innerText(),/Organic maximum/);
}
async function testCacaoResidues(page,open){
 const bean='04-04-2-cocoa-beans';
 await open(bean);
 const panel=page.locator('[data-cacao-residues]'),field=k=>panel.locator('[data-ws-field="'+k+'"]');
 await panel.locator('summary').click();
 await field('cacaoLot').fill('Private cacao lot 167');await field('cacaoSpec').fill('Cacao contract');await field('cacaoReport').fill('Receipt report');
 await field('cacaoActive').selectOption('Hydrogen phosphide');await field('cacaoValue').fill('0.010');await field('cacaoBasis').check();
 const outcome=panel.locator('[data-cacao-result]');
 assert.match(await outcome.innerText(),/at or below the Codex reference/);
 await field('cacaoValue').fill('0.0100001');assert.match(await outcome.innerText(),/above the Codex/);
 const ready=page.waitForEvent('download');await panel.locator('[data-cacao-export]').click();
 assert(fs.readFileSync(await (await ready).path(),'utf8').includes('Private cacao lot 167'));
 const bulk=page.waitForEvent('download');await page.locator('#downloadCacaoResidues').click();
 const csv=fs.readFileSync(await (await bulk).path(),'utf8');assert(!csv.includes('Private cacao lot 167'));assert.equal(csv.trim().split('\r\n').length,10);
 await field('cacaoActive').selectOption('Methyl bromide');assert.equal(await field('cacaoValue').inputValue(),'');assert(!await field('cacaoBasis').isChecked());
 await field('cacaoValue').fill('5');await field('cacaoBasis').check();assert.match(await outcome.innerText(),/point of entry/);
 await field('cacaoPort').check();assert.match(await outcome.innerText(),/at or below/);
 await field('cacaoLot').fill('New lot');assert.equal(await field('cacaoReport').inputValue(),'');assert(!await field('cacaoPort').isChecked());
}
async function testChocolateFat(page,open){
 const id='05-05-1-chocolate';
 await open(id);
 const panel=page.locator('[data-chocolate-fat]'),field=k=>panel.locator('[data-ws-field="'+k+'"]');
 await panel.locator('summary').click();
 await field('chocRecipe').fill('Private recipe 166');
 await field('chocFinished').fill('100');await field('chocDeduct').fill('20');await field('chocFat').fill('4');
 const outcome=panel.locator('[data-chocolate-result]');
 assert.match(await outcome.innerText(),/4 kg \/ 80 kg = 5%. At the 5% maximum.*requires evidence/);
 await field('chocSpec').fill('Fat specification 166');await field('chocEligibility').selectOption('meets');
 assert.match(await outcome.innerText(),/confirmed all material criteria/);
 await field('chocFat').fill('4.01');assert.match(await outcome.innerText(),/5.0125%. Above/);
 const ready=page.waitForEvent('download');await panel.locator('[data-formulation-export]').click();
 const csv=fs.readFileSync(await (await ready).path(),'utf8');assert(csv.includes('Private recipe 166')&&csv.includes('5.0125%'));
 assert(!JSON.stringify(await page.evaluate(()=>PMSVFormulation.exportRows())).includes('Private recipe 166'));
 await field('chocSpec').fill('Revised 166');assert.equal(await field('chocEligibility').inputValue(),'');
 await field('chocRecipe').fill('New recipe');assert.equal(await field('chocFinished').inputValue(),'');
 assert.equal(await page.locator('[data-ws-add]').count(),1);
}
async function testSpiceMicrobiology(page,open){
 const field=k=>page.locator('[data-ws-field="'+k+'"]'),report=page.locator('[data-spice-report]');
 const numbers=async values=>{for(const [i,v] of values.entries())await field('spiceUnit'+(i+1)).fill(v)};
 const outcome=report.locator('[data-lab-outcome]'),seasoning='12-12-2-seasoning';
 await open('12-12-2-spice-oleoresins');await report.locator('summary').click();
 await field('spiceOrganism').selectOption('enterobacteriaceae');
 await field('spiceLot').fill('Oleoresin lot');await field('spiceReport').fill('Private report S165');await numbers(['10','100','10','10','0']);
 assert.match(await outcome.innerText(),/^Acceptable/);
 await field('spiceUnit3').fill('10.000001');assert.match(await outcome.innerText(),/^Unsatisfactory/);
 const direct=page.locator('[data-spice-plan]');await direct.locator('summary').click();
 const single=page.waitForEvent('download');await direct.locator('[data-export-micro-form]').click();
 assert(fs.readFileSync(await (await single).path(),'utf8').includes('Private report S165'));
 const all=page.waitForEvent('download');await page.locator('#downloadSpiceMicro').click();
 const file=await all;assert(file.suggestedFilename().includes('Spice-and-Herb'));assert(!fs.readFileSync(await file.path(),'utf8').includes('Private report S165'));
 await open(seasoning);await page.locator('[data-micro-form-panel] summary').click();await report.locator('summary').click();
 await field('microForm').selectOption('spice-05');assert.equal(await field('spiceOrganism').count(),0);
 await field('microFormRef').fill('Preserved seasoning specification');await field('spiceOrganism').selectOption('salmonella');
 assert.equal(await field('spiceOrganism').locator('option[value="listeria_monocytogenes"]').count(),0);
 assert.doesNotMatch(await page.locator('[data-micro-form-results]').innerText(),/Listeria|Verify Gazette basis before use/i);
 await field('spiceLot').fill('Wet seasoning');await field('spiceReport').fill('Private wet report');
 for(let i=1;i<=5;i++)await field('spiceUnit'+i).selectOption(i===5?'Present':'Absent');
 assert.match(await outcome.innerText(),/^Unsatisfactory/);
 await field('microForm').selectOption('spice-03');assert.equal(await field('microFormRef').inputValue(),'');assert.equal(await field('spiceOrganism').count(),0);
 await field('microFormRef').fill('Dry seasoning specification');assert.equal(await field('spiceOrganism').inputValue(),'');
 assert(!JSON.stringify(await page.evaluate(k=>PMSVCatalogueWorksheets.productPlan(k),seasoning)).includes('Private wet report'));
 await open('12-12-2-asafoetida-hing-or-hingra');assert.equal(await report.count(),0);
 await page.locator('[data-micro-form-panel] summary').click();await field('microForm').selectOption('natural-resin');
 assert.match(await page.locator('[data-micro-form-results]').innerText(),/natural gum exudate/i);
}
async function testEggMicrobiology(page,open){
 const powder='10-10-2-egg-powder',liquid='10-10-2-liquid-egg-products';
 const field=k=>page.locator('[data-ws-field="'+k+'"]'),report=page.locator('[data-egg-report]');
 await open(powder);await report.locator('summary').click();
 await field('eggOrganism').selectOption('listeria_monocytogenes');
 await field('eggLot').fill('Dry lot 164');await field('eggReport').fill('Individual laboratory egg report 164');
 for(let i=1;i<=5;i++)await field('eggUnit'+i).fill('100');
 assert.match(await report.locator('[data-egg-outcome]').innerText(),/^Satisfactory for this set/);
 await field('eggUnit5').fill('100.00001');
 assert.match(await report.locator('[data-egg-outcome]').innerText(),/^Unsatisfactory for this set/);
 const direct=page.locator('[data-egg-plan]');await direct.locator('summary').click();
 const dl=page.waitForEvent('download');await direct.locator('[data-export-micro-form]').click();
 const file=await dl;assert(fs.readFileSync(await file.path(),'utf8').includes('Individual laboratory egg report 164'));
 const all=page.waitForEvent('download');await page.locator('#downloadEggMicro').click();
 const bulk=fs.readFileSync(await (await all).path(),'utf8');assert(!bulk.includes('Individual laboratory egg report 164'));
 await field('eggOrganism').selectOption('salmonella');assert.equal(await field('eggUnit5').inputValue(),'');
 for(let i=1;i<=5;i++)await field('eggUnit'+i).selectOption('Absent');
 assert.match(await report.locator('[data-egg-outcome]').innerText(),/^Satisfactory/);
 await field('eggLot').fill('New lot');assert.equal(await field('eggReport').inputValue(),'');assert.equal(await field('eggUnit1').inputValue(),'');
 await open(liquid);await page.locator('[data-micro-form-panel] summary').click();await report.locator('summary').click();
 await field('microForm').selectOption('egg-02');assert.equal(await field('eggOrganism').count(),0);
 await field('microFormRef').fill('Pasteurization record 164');await field('eggOrganism').selectOption('listeria_monocytogenes');
 await field('eggLot').fill('Liquid lot');await field('eggReport').fill('Liquid lab report');
 for(let i=1;i<=5;i++)await field('eggUnit'+i).selectOption(i===5?'Present':'Absent');
 assert.match(await report.locator('[data-egg-outcome]').innerText(),/^Unsatisfactory/);
 await field('microForm').selectOption('review');assert.equal(await field('eggOrganism').count(),0);
 assert(!(await page.evaluate(id=>PMSVCatalogueWorksheets.productPlan(id),liquid)).some(r=>r[9].includes('Liquid lab report')));
 await open('10-10-1-fresh-eggs');assert.equal(await report.count(),0);
}
async function testGrainMicrobiology(page,open){
 const direct=page.locator('[data-grain-plan]'), conditional=page.locator('[data-micro-form-panel]');
 await open('formulated-supplements-children');await direct.locator('summary').click();
 const childRows=direct.locator('tbody tr');
 assert.equal(await childRows.count(),9);
 assert.match(await childRows.filter({hasText:'Salmonella'}).innerText(),/n = 15.*Absent\/25g/s);
 const flour='06-06-2-solvent-extracted-cotton-seed-flour';
 await open(flour);await direct.locator('summary').click();
 assert.equal(await direct.locator('tbody tr').count(),3);
 assert.match(await direct.locator('tbody tr').filter({hasText:'Salmonella'}).innerText(),/Nil in 25 g/);
 const flourDownload=page.waitForEvent('download');await direct.locator('[data-export-micro-form]').click();
 const flourText=fs.readFileSync(await (await flourDownload).path(),'utf8');assert(flourText.includes('50000')&&flourText.includes('2.4.13(5)'));
 await open('06-06-3-breakfast-cereal');await conditional.locator('summary').click();
 const field=k=>conditional.locator('[data-ws-field="'+k+'"]'),rows=conditional.locator('tbody tr');
 await field('microForm').selectOption('grain-03');
 assert.match(await rows.innerText(),/Evidence reference needed/);
 await field('microFormRef').fill('QA163 packaged RTE cereal');
 assert.equal(await rows.count(),3);assert.match(await rows.allTextContents().then(x=>x.join(' ')),/Listeria monocytogenes/i);
 const bulk=page.waitForEvent('download');await page.locator('#downloadGrainMicro').click();
 const csv=fs.readFileSync(await (await bulk).path(),'utf8');
 assert(!csv.includes('QA163')&&csv.includes(flour)&&csv.includes('formulated-supplements-children'));
 await field('microForm').selectOption('review');assert.equal(await field('microFormRef').inputValue(),'');
 assert.equal(await rows.count(),1);assert.match(await rows.innerText(),/Regulatory assessment needed/);
 await open('06-06-1-wheat');await direct.locator('summary').click();
 assert.equal(await direct.locator('tbody tr').count(),1);assert(!/n = 5/.test(await direct.innerText()));
}

async function testPreservedProduce(page,open){
 const panel=page.locator('[data-micro-form-panel]');
 const field=k=>panel.locator('[data-ws-field="'+k+'"]');
 const rows=panel.locator('[data-micro-form-results] tbody tr');
 await open('cordial');await panel.locator('summary').click();
 await field('microForm').selectOption('fruit-03-liquid');
 await field('microFormRef').fill('QA162 filled cordial');assert.equal(await rows.count(),7);
 assert.match(await rows.filter({hasText:'Salmonella'}).innerText(),/TABLE 4B.*Absent\/25ml/s);
 await open('04-04-2-table-olives');await panel.locator('summary').click();
 await field('microForm').selectOption('fruit-03-ym');
 assert.equal(await rows.count(),7);assert.match(await panel.locator('[role="status"]').innerText(),/Evidence reference needed/);
 await field('microFormRef').fill('QA162 fermentation record');assert.equal(await rows.count(),6);
 assert.equal(await rows.filter({hasText:/Yeast & mold count/i}).count(),0);
 assert.match(await panel.locator('[role="status"]').innerText(),/footnote 3/);
 const download=page.waitForEvent('download');await panel.locator('[data-export-micro-form]').click();
 const data=fs.readFileSync(await (await download).path(),'utf8');
 assert(data.includes('QA162 fermentation record')&&/food safety/i.test(data));
 await field('microForm').selectOption('fruit-03');assert.equal(await field('microFormRef').inputValue(),'');
 await field('microFormRef').fill('QA162 acidified olives');assert.equal(await rows.count(),7);
 const bulk=page.waitForEvent('download');await page.locator('#downloadFruitMicro').click();
 assert(!fs.readFileSync(await (await bulk).path(),'utf8').includes('QA162'));
}

async function testMicroProductForms(page,open){
 const sausage='08-08-3-meat-sausages-smoked';
 await open(sausage);
 const panel=page.locator('[data-micro-form-panel]');
 await panel.locator('summary').click();
 const form=panel.locator('[data-ws-field="microForm"]'),ref=panel.locator('[data-ws-field="microFormRef"]');
 const rows=panel.locator('[data-micro-form-results] tbody tr');
 assert.equal(await rows.count(),15);
 await form.selectOption('meat-08');
 assert.equal(await rows.count(),1);assert.match(await rows.innerText(),/Evidence reference needed/);
 await ref.fill('Cook sheet QA-R160');
 assert.equal(await rows.count(),8);assert.match(await rows.first().innerText(),/Fully cooked/);
 const dl=page.waitForEvent('download');await panel.locator('[data-export-micro-form]').click();
 const file=await dl, csv=fs.readFileSync(await file.path(),'utf8');
 assert(csv.includes('Cook sheet QA-R160')&&!csv.includes('requires further cooking'));
 const bulk=page.waitForEvent('download');await page.locator('#downloadMicroForms').click();
 const exported=await bulk, all=fs.readFileSync(await exported.path(),'utf8');
 assert.equal(all.trim().split('\r\n').length,97);assert(!all.includes('Cook sheet QA-R160'));
 await form.selectOption('meat-04');assert.equal(await ref.inputValue(),'');
 await form.selectOption('review');assert.match(await rows.innerText(),/Regulatory assessment needed/);
 await open('08-08-2-fermented-meat-products-whole-pieces-or-cuts');await panel.locator('summary').click();
 await form.selectOption('meat-06');await ref.fill('Whole-cut specification');
 assert.equal(await rows.count(),1);assert.match(await rows.innerText(),/Regulatory assessment needed/);assert(!/n =/.test(await rows.innerText()));
}

async function testDairyAndCropSamples(page,open){
 const id='100-100-cow-or-buffalo-colostrum-and-colostrum-products';
 await open(id);
 const plan=page.locator('[data-testing-plan]');await plan.locator('summary').first().click();
 await plan.locator('[data-plan-area]').selectOption('Microbiology');
 const rows=plan.locator('[data-plan-results] tbody tr');
 assert.equal(await rows.count(),7);
 assert.match(await rows.filter({hasText:'Listeria monocytogenes'}).innerText(),/Absent\/g/);
 assert.match(await rows.first().innerText(),/liquid-matrix sampling/i);
 assert(await rows.first().locator('a[href*="DairyProducts_27_11_2018.pdf#page=9"]').count());
 const get=page.waitForEvent('download');await page.locator('#downloadDairySampling').click();
 const file=await get,csv=fs.readFileSync(await file.path(),'utf8');
 assert.equal(csv.trim().split('\r\n').length,29);
 assert(csv.includes('2.1.24(4)')&&csv.includes('2.1.21(4)')&&!csv.includes('"Yeast and Mold Count"'));
 await open('06-06-2-arrowroot');await plan.locator('summary').first().click();
 await plan.locator('[data-plan-area]').selectOption('Pesticide processing studies');
 assert.match(await rows.innerText(),/botanical source, washing, starch separation and drying/);
 assert.equal(await rows.locator('a[href*="Guidance_Document_SOP_MRL"]').count(),2);
}

async function testMelamineReports(page,open){
 const id='13-13-1-infant-formula';
 await open(id);
 const panel=page.locator('.broad-ctr');
 await panel.locator('summary').click();
 const field=k=>panel.locator('[data-ws-field="'+k+'"]');
 const assessment=panel.locator('[data-melamine-assessment]');
 await field('broadForm').selectOption('liquid');
 await field('broadRef').fill('Ready-to-feed label');
 await field('melLot').fill('Lot-154-QA');
 await field('melReport').fill('Report-154-QA');
 await field('melMethod').fill('Validated method for ready-to-feed sample');
 await field('melUnit').selectOption('mg/kg');
 async function check(reading,pattern){
   await field('melReading').fill(reading);
   await field('melBasis').check();
   assert.match(await assessment.innerText(),pattern);
 }
 await check('<0.25',/Inconclusive.*bound exceeds/);
 await check('<0.10',/upper bound is within/);
 await check('ND',/Inconclusive.*ND/);
 await check('≥0.15',/Inconclusive/);
 await check('>0.15',/Above the maximum/);
 await check('0.150000000000000001',/above the maximum/);
 await field('melUnit').selectOption('mg/L');
 assert.match(await assessment.innerText(),/Mass-basis result needed/);
 await field('melUnit').selectOption('µg/kg');
 await check('150',/within the maximum.*0.15 mg\/kg/);
 const download=page.waitForEvent('download');await panel.locator('[data-melamine-export]').click();
 const single=await download, privateCsv=fs.readFileSync(await single.path(),'utf8');
 assert(privateCsv.includes('Report-154-QA')&&privateCsv.includes('µg/kg')&&privateCsv.includes('within the maximum'));
 const saved=await page.evaluate(id=>PMSVCatalogueWorksheets.productPlan(id).find(r=>r[5]==='Melamine'),id);
 assert(saved.includes('0.15')&&saved.some(v=>String(v).includes('Report-154-QA')));
 const bulk=page.waitForEvent('download');await page.locator('#downloadMelamineReports').click();
 const published=await bulk,all=fs.readFileSync(await published.path(),'utf8');
 assert.equal(all.trim().split('\r\n').length,534);assert(!all.includes('Report-154-QA'));
 await field('melLot').fill('New lot');assert.equal(await field('melReading').inputValue(),'');assert.equal(await field('melReport').inputValue(),'');
 await field('broadForm').selectOption('powder');
 assert.match(await panel.locator('[data-broad-result]').innerText(),/Awaiting/);
 await field('broadRef').fill('Powdered formula specification');
 assert.match(await panel.locator('[data-broad-result]').innerText(),/1.0 mg\/kg/);
}

async function testImportDocuments(page,open){
 await open('10-10-2-egg-powder');
 const panel=page.locator('[data-import-panel]');await panel.locator('summary').click();
 const field=key=>panel.locator('[data-ws-field="'+key+'"]');
 await field('importScope').selectOption('outside');assert(await field('importLot').isDisabled());
 await field('importScope').selectOption('imported');await field('importLot').fill('Import-lot-153');await field('importCountry').fill('France');
 await field('importFacility').fill('Site-153');await field('importPermit').fill('Permit-153');
 assert.match(await panel.locator('[data-import-status]').innerText(),/2 of 3/);
 const plan=page.locator('[data-testing-plan]');await plan.locator('summary').first().click();
 await plan.locator('[data-plan-area]').selectOption('Indian import documents');
 assert.equal(await plan.locator('[data-plan-results] tbody tr').count(),3);
 assert.equal(await plan.locator('a[href*="dahd.gov.in"]').count(),1);
 const dl=page.waitForEvent('download');await plan.locator('[data-plan-export]').click();
 const file=await dl;const report=fs.readFileSync(await file.path(),'utf8');
 assert(report.includes('Import-lot-153')&&report.includes('Permit-153')&&report.includes('Document reference pending'));
 const generic=page.waitForEvent('download');await page.locator('#downloadImportDocuments').click();
 const checklist=await generic;assert(checklist.suggestedFilename().includes('-Import-Document-Checks-'));
 const csv=fs.readFileSync(await checklist.path(),'utf8');assert(csv.includes('serial 644')&&!csv.includes('Import-lot-153'));
 await field('importLot').fill('Replacement lot');assert.equal(await field('importFacility').inputValue(),'');
 await field('importScope').selectOption('outside');assert.equal(await field('importCountry').inputValue(),'');
}
async function testFinishedSampleGuide(page,open){
 await open('04-04-1-coconut-milk-powder');
 const basis=page.locator('[data-dry-panel]');await basis.locator('summary').click();
 const read=k=>basis.locator('[data-ws-field="'+k+'"]');
 await read('dryLot').fill('Coconut R152');await read('dryReport').fill('Lab R152');
 await read('dryBasis').selectOption('asSold');await read('dryValue').fill('58.8');await read('dryMoisture').fill('2');
 assert.match(await basis.locator('[data-dry-result]').innerText(),/60% on dry basis .*at or above/);
 const samplePlan=page.locator('[data-testing-plan]');await samplePlan.locator('summary').first().click();
 const ready=page.waitForEvent('download');await samplePlan.locator('[data-plan-export]').click();
 assert(fs.readFileSync(await (await ready).path(),'utf8').includes('Coconut R152 · report Lab R152'));
 await read('dryBasis').selectOption('dry');assert.equal(await read('dryValue').inputValue(),'');
 await read('dryLot').fill('Different sample');assert.equal(await read('dryReport').inputValue(),'');
 await open('100-100-cow-or-buffalo-colostrum-and-colostrum-products');
 await page.locator('[data-ws-field="compVariant"]').selectOption('Colostrum');
 await basis.locator('summary').click();assert(await read('dryValue').isDisabled());
 await page.locator('[data-ws-field="compVariant"]').selectOption('Colostrum Powder');assert(await read('dryValue').isEnabled());
 await read('drySpecies').selectOption('buffalo');
 await samplePlan.locator('summary').first().click();await samplePlan.locator('[data-plan-area]').selectOption('Laboratory methods and prevention guidance');
 assert.equal(await samplePlan.locator('a[href*="pubmed."]').count(),0);
 await read('drySpecies').selectOption('cow');assert.equal(await samplePlan.locator('a[href*="pubmed."]').count(),2);
 await open('04-04-2-cocoa-beans');
 const counts=page.locator('[data-bean-counts]');await counts.locator('summary').click();
 const field=k=>counts.locator('[data-ws-field="'+k+'"]');
 await field('beanSample').fill('Bean sample one');await field('beanTotal').fill('100');await field('beanMould').fill('4');
 assert.match(await counts.locator('[data-count-for="beanMould"]').innerText(),/4% · At or below maximum/);
 await field('beanMould').fill('5');
 const download=page.waitForEvent('download');await counts.locator('[data-bean-export]').click();const file=await download;
 assert.equal(file.suggestedFilename(),'PMSV-FSSAI-Cocoa-Bean-Defect-Counts-R173.csv');
 assert(fs.readFileSync(await file.path(),'utf8').includes('"Bean sample one","100","Mouldy beans","5","5","4","Above maximum"'));
 await field('beanSample').fill('Bean sample two');assert.equal(await field('beanMould').inputValue(),'');
 const guide=page.locator('[data-lab-guide]');await guide.locator('summary').click();
 assert.equal(await guide.locator('a[href="https://foodsafety.meghealth.gov.in/documents/parameters-to-be-tested.pdf#page=165"]').count(),1);
 assert.equal(await guide.locator('a[href*="www.fao.org"]').count(),2);
 const plan=page.locator('[data-testing-plan]');await plan.locator('summary').first().click();
 await plan.locator('[data-plan-area]').selectOption('Laboratory methods and prevention guidance');
 assert.equal(await plan.locator('[data-plan-results] tbody tr').count(),10);
 const beanPlanDownload=page.waitForEvent('download');await plan.locator('[data-plan-export]').click();
 const beanPlan=await beanPlanDownload;
 assert(fs.readFileSync(await beanPlan.path(),'utf8').includes('CXC 81-2022'));
 const one=page.waitForEvent('download');await guide.locator('[data-lab-download]').click();
 assert((await one).suggestedFilename().includes('04-04-2-cocoa-beans-Laboratory-Guide'));
}
async function testVendingWaterPlan(page,open){
 await open('purified-vending-water');
 const waterPlan=page.locator('[data-testing-plan]');await waterPlan.locator('summary').first().click();
 assert.equal(await waterPlan.locator('[data-plan-area]').inputValue(),'Vending water · IS 10500');
 const waterRows=waterPlan.locator('[data-plan-results] tbody tr');
 await waterRows.first().waitFor();
 assert.equal(await waterRows.count(),74);
 await waterPlan.getByText('Compare a Table 3 laboratory result',{exact:true}).click();
 const waterField=key=>waterPlan.locator('[data-ws-field="'+key+'"]');
 await waterField('waterPoint').selectOption('outlet');await waterField('waterSample').fill('Machine 17 finished water');
 await waterField('waterReport').fill('Water report R122');await waterField('waterAnalyte').selectOption('lead');
 await waterField('waterValue').fill('<10');await waterField('waterUnit').selectOption('µg/L');await waterField('waterBasis').check();
 assert((await waterPlan.locator('[data-water-outcome]').innerText()).includes('within the maximum'));
 const waterDownload=page.waitForEvent('download');await waterPlan.locator('[data-water-export]').click();
 const waterFile=await waterDownload;assert.equal(waterFile.suggestedFilename(),'PMSV-FSSAI-Vending-Water-IS10500-R173.csv');
 assert(fs.readFileSync(await waterFile.path(),'utf8').includes('Water report R122'));
 await waterField('waterPoint').selectOption('other');assert.equal(await waterField('waterValue').inputValue(),'');
}

async function testFormulation(page,open){
 const mpc='01-01-3-milk-protein-concentrate', colostrum='100-100-cow-or-buffalo-colostrum-and-colostrum-products';
 const openForm=async id=>{
  await open(id);
  await page.locator('summary').filter({hasText:/^Food additives and processing aids$/}).click();
 };
 const panel=page.locator('[data-formulation]'),input=k=>panel.locator('[data-ws-field="'+k+'"]');
 await openForm(mpc);
 await panel.locator('[data-ws-add]').fill('nisin');assert.equal(await panel.locator('tbody tr').count(),0);
 await panel.locator('[data-ws-add]').fill('320');assert.match(await panel.innerText(),/100 mg\/kg/);
 await openForm(colostrum);
 await page.locator('[data-ws-field="compVariant"]').selectOption('Colostrum');assert(await panel.locator('[data-form-assay]').isHidden());
 await page.locator('[data-ws-field="compVariant"]').selectOption('Colostrum Powder');
 await input('formLot').fill('FORM-159');await input('formReport').fill('Lab-159');await input('formIns').selectOption('320');
 await input('formBasis').selectOption('powder');await input('formValue').fill('20');await input('formFat').fill('20');await input('formSingle').check();
 assert.match(await panel.locator('[data-form-result]').innerText(),/100 mg\/kg fat · at or below/);
 const dl=page.waitForEvent('download');await panel.locator('[data-formulation-export]').click();
 const file=await dl;assert(fs.readFileSync(await file.path(),'utf8').includes('Lab-159'));
 await input('formLot').fill('FORM-160');assert.equal(await input('formValue').inputValue(),'');
 await page.locator('[data-ws-field="compVariant"]').selectOption('Colostrum');
 assert(!await input('formSingle').isChecked());assert(await panel.locator('[data-form-assay]').isHidden());
 await page.locator('[data-ws-field="compVariant"]').selectOption('');
}

async function testDispatchDecisions(page,open){
 const panel=page.locator('[data-dispatch-panel]');
 const input=field=>panel.locator('[data-ws-field="'+field+'"]');
 await open('04-04-2-canned-tomatoes');
 await panel.locator('summary').click();
 await input('dispatchRow').selectOption('51');
 assert.match(await panel.locator('[data-dispatch-result]').innerText(),/6 sealed cans/);
 await input('dispatchRow').selectOption('other-pack');
 assert.match(await panel.locator('[data-dispatch-result]').innerText(),/Article confirmation needed/);
 await open('10-10-2-egg-powder');
 await panel.locator('summary').click();
 await input('dispatchPurpose').selectOption('domestic');
 await input('dispatchLot').fill('Sample A');
 await input('dispatchUnspecified').check();
 await input('dispatchAmount').fill('350');
 await input('dispatchUnit').selectOption('g');
 await input('dispatchEvidence').fill('Analyst reference A');
 assert.match(await panel.locator('[data-dispatch-result]').innerText(),/350 g/);
 await panel.locator('[data-sampling-date]').fill('2027-04-01');
 assert.equal(await input('dispatchAmount').inputValue(),'');
 assert.match(await panel.locator('[data-dispatch-evidence-label]').textContent(),/guideline/);
 await panel.locator('[data-sampling-date]').fill('2026-11-29');
}

async function testCatalogueWorksheets(page, exhaustive) {
 const oil='02-02-1-refined-grapeseed-oil', khoa='18-18-1-khoa-based-sweets';
 const open=async id=>{
  assert(await page.evaluate(v=>PMSV_HELPER_TEST.selectProduct(v),id));
  await page.locator('.catalogue-worksheet > summary').click();
  await page.locator('.ws-inputs').waitFor();
 };
 await testFormulation(page,open);
 await testDispatchDecisions(page,open);
 await testSpicedFood(page,open);
 await testChildSupplement(page,open);
 await testAyurvedaPlan(page,open);
 await testCarobPowder(page,open);
 await testCasingAndEgg(page,open);
 await testRecipeSamples(page,open);
 await testFunctionalSpice(page,open);
 await testAdditiveMetalPlan(page,open);
 await testDextrinLead(page,open);
 await testSweetenerSamples(page,open);
 await testPowderStandards(page,open);
 await testCatechuReview(page,open);
 await testIngredientChecks(page,open);
 await testImportAndSampleForms(page,open);
 await testSaltAndIngredientRoutes(page,open);
 await testCoffeeBlend(page,open);
 await testCocoaMixWorksheet(page,open);
 await testFruitMicrobiology(page,open);
 await testPreservedProduce(page,open);
 await testGrainMicrobiology(page,open);
 await testEggMicrobiology(page,open);
 await testEggResidueReports(page,open);
 await testMilkLogoArtwork(page,open);
 await testCocoaGrades(page,open);
 const cocoaMass='05-05-1-cocoa-mass-or-cocoa-chocolate-liquor-and-cocoa-cake';
 await open(cocoaMass);
 const labGuide=page.locator('[data-lab-guide]');
 assert.equal(await labGuide.locator('a[href*="26062024.pdf#page=1"]').count(),8);
 assert.equal(await labGuide.locator('a[href$="cxs_234e-pdf-401.pdf#page=16"]').count(),3);
 await page.locator('[data-testing-plan] > summary').click();
 await page.locator('[data-plan-area]').selectOption('Laboratory methods and prevention guidance');
 assert.equal(await page.locator('[data-plan-results] a[href$="cxs_234e-pdf-401.pdf#page=16"]').count(),3);
 const cocoaDownload=page.waitForEvent('download');
 await page.locator('#downloadCocoaMethods').click();
 const cocoaFile=await cocoaDownload;
 assert.match(cocoaFile.suggestedFilename(),/Cocoa-Chocolate-Laboratory-Methods-.*-R173\.csv$/);
 const cocoaCsv=fs.readFileSync(await cocoaFile.path(),'utf8').trim();
 assert.equal(cocoaCsv.split(/\r?\n/).length,21);
 assert(cocoaCsv.includes('AOAC 970.23')&&cocoaCsv.includes('04C.032:2024')&&cocoaCsv.includes('GC-FID'));
 await testOrganicResidues(page,open);
 await testCacaoResidues(page,open);
 await testChocolateFat(page,open);
 await testSpiceMicrobiology(page,open);
 await testMicroProductForms(page,open);
 await testDairyAndCropSamples(page,open);
 await testMelamineReports(page,open);
 await testImportDocuments(page,open);
 await testFinishedSampleGuide(page,open);
 await testVendingWaterPlan(page,open);
 await open('01-01-5-milk-powders-and-cream-powder');
 const planSection=page.locator('[data-testing-plan]');
 await planSection.locator('summary').click();
 await planSection.locator('[data-plan-area]').selectOption('Microbiology');
 const microTable=planSection.locator('[data-plan-results]');
 assert((await microTable.textContent()).includes('Salmonella'));
 assert.equal(await microTable.getByRole('cell',{name:'Yeast & mold count',exact:true}).count(),0);
 await planSection.locator('[data-plan-area]').selectOption('Veterinary drug residues');
 assert((await microTable.textContent()).includes('Chloramphenicol'));
 assert((await microTable.textContent()).includes('Prohibited use · EMRL'));
 assert(!(await microTable.textContent()).includes('Food and tissue tolerance'));
 assert(await microTable.locator('a[href*="17_10_2024"]').count()>0);
 await planSection.locator('[data-plan-area]').selectOption('Pesticide residues');
 assert((await microTable.textContent()).includes('Identify the sampled commodity and process'));
 const onePlan=page.waitForEvent('download');await planSection.locator('[data-plan-export]').click();
 const oneFile=await onePlan;assert.equal(oneFile.suggestedFilename(),'PMSV-Testing-Plan-01-01-5-milk-powders-and-cream-powder-R173.csv');
 const oneText=fs.readFileSync(await oneFile.path(),'utf8');
 assert(oneText.includes('Milk Powders and Cream Powder')&&!oneText.includes('01-01-1-cow-milk'));
 assert(oneText.includes('Veterinary drug residues')&&oneText.includes('Pesticide residues')&&oneText.includes('Chloramphenicol'));
 const allPlan=page.waitForEvent('download');await page.locator('#downloadTestingPlan').click();
 const planFile=await allPlan;assert.equal(planFile.suggestedFilename(),'PMSV-FSSAI-533-Product-Testing-Plan-R173.csv');
 const allPlanText=fs.readFileSync(await planFile.path(),'utf8');
 assert(allPlanText.includes('01-01-1-cow-milk')&&allPlanText.includes('05-05-1-cocoa-powder')&&allPlanText.includes('Thermal-centre temperature'));
 assert(allPlanText.includes('Banned insecticide · extraneous MRL')&&allPlanText.includes('Honey misuse · MRPL')&&allPlanText.includes('farmed aquaculture only'));
 await open('05-05-3-chewing-gum-and-bubble-gum');
 const comp=page.locator('[data-variant-composition]');
 const selector=field=>comp.locator('[data-ws-field="'+field+'"]');
 await selector('compVariant').selectOption('Bubble Gum');
 assert.equal(await selector('criterion').locator('option').count(),5);
 await selector('compSweetener').selectOption('only');
 assert((await comp.textContent()).includes('Does not apply under the artificial-sweetener-only proviso'));
 await selector('compSweetener').selectOption('other');
 assert.equal(await selector('criterion').locator('option').count(),7);
 await selector('criterion').selectOption('5');
 await selector('result').fill('60.001');await selector('unitConfirmed').check();
 assert((await comp.locator('[data-ws-outcome]').textContent()).includes('Outside'));
 await planSection.locator('summary').click();await selector('compReport').fill('Bubble gum composition COA 116');
 assert((await planSection.locator('[data-plan-results]').innerText()).includes('Bubble gum composition COA 116'));
 await selector('compVariant').selectOption('Chewing Gum');
 assert.equal(await selector('result').inputValue(),'');
 assert.equal(await selector('criterion').inputValue(),'');assert.equal(await selector('compReport').inputValue(),'');
 assert(!(await planSection.locator('[data-plan-results]').innerText()).includes('Bubble gum composition COA 116'));
 await open('05-05-1-cocoa-powder');
 await selector('compVariant').selectOption({label:'Fat Reduced Cocoa Powder (Medium Fat)'});
 await selector('criterion').selectOption('1');
 await selector('result').fill('20.00');await selector('unitConfirmed').check();
 assert((await comp.locator('[data-ws-outcome]').textContent()).includes('Within'));
 await selector('compReport').fill('Cocoa grade COA 116');
 await page.locator('[data-ws-save]').click();
 await planSection.locator('summary').click();
 const cocoaPlan=page.waitForEvent('download');await planSection.locator('[data-plan-export]').click();
 const cocoaText=fs.readFileSync(await (await cocoaPlan).path(),'utf8');
 assert(cocoaText.includes('Cocoa grade COA 116')&&cocoaText.includes('Reported result: 20.00')&&cocoaText.includes('Within the cited source-edition criterion'));
 const cocoaExport=await page.evaluate(()=>{
  const [headers,...rows]=PMSVCatalogueWorksheets.registerRows(true);
  const row=rows.find(r=>r[0]==='05-05-1-cocoa-powder');
  return ['Selected composition variant and sweetener basis','Measured composition result and comparison'].map(name=>row[headers.indexOf(name)]);
 });
 assert(cocoaExport[0].includes('Medium Fat')&&cocoaExport[1].includes('20.00%')&&cocoaExport[1].includes('dry basis'));
 if(exhaustive) {
  const count=await page.evaluate(()=>{
   const all=PMSV_HELPER_TEST.getCatalogue(),host=document.createElement('div');
   for(const {id} of all){
    host.innerHTML=PMSVCatalogueWorksheets.markup(id);PMSVCatalogueWorksheets.attach(host,id);
    const detail=host.querySelector('[data-ws-id]');detail.open=true;detail.dispatchEvent(new Event('toggle'));
    if(!detail.querySelector('.trace-section>summary')||!detail.querySelector('.small-pack-section>summary')||!detail.querySelector('.order-section>summary')||!detail.querySelector('.quid-section>summary')||!detail.querySelector('[data-residue-list]')||!detail.querySelector('.pest-scope [data-pest-search]')||!detail.querySelector('.vet-scope [data-vet-index]')||detail.querySelectorAll('[data-panel-metal]').length!==11||detail.querySelectorAll('[data-crop-result]').length!==12||!detail.querySelector('[data-ws-field="reference"]')||detail.querySelectorAll('.ws-section').length<5)throw Error('Missing worksheet sections '+id);
   }
   return all.length;
  });assert.equal(count,533);
 }
 await open(oil);
 const f=k=>page.locator('.ws-body [data-ws-field="'+k+'"]');
 await f('reference').fill('R93-SOURCE-SAMPLE');
 const criterion=await f('criterion').locator('option').evaluateAll(x=>x.find(e=>e.textContent.startsWith('Moisture'))?.value);
 assert(criterion);await f('criterion').selectOption(criterion);await f('result').fill('0.10000000000000001');
 await f('unitConfirmed').check();assert((await page.locator('[data-ws-outcome]').textContent()).includes('Outside'));
 await f('result').fill('0.10');assert((await page.locator('[data-ws-outcome]').textContent()).includes('Within'));
 await f('note').fill('Certificate 410, moisture in the stated unit.');
 await page.locator('.ws-body [data-ws-save]').click();assert((await page.locator('[data-ws-saved]').textContent()).includes('Saved'));
 const txt=await readProductBrief(page);assert(txt.includes('R93-SOURCE-SAMPLE')&&txt.includes('Within the cited source-edition criterion')&&txt.includes('Certificate 410'));
 await open(khoa);assert.equal(await f('reference').inputValue(),'');assert.equal(await f('criterion').count(),0);
 await page.locator('.catalogue-worksheet').getByText('Classification, identity and applicable route',{exact:true}).click();
 assert((await page.locator('.ws-body').textContent()).includes('Annexure II'));
 await page.locator('.catalogue-worksheet').getByText('Food additives and processing aids',{exact:true}).click();
 await page.locator('[data-ws-add]').fill('202');assert(await page.locator('[data-ws-add-results]').isVisible());
 await page.locator('.catalogue-worksheet').getByText('Contaminants, toxins and residues',{exact:true}).click();
 await page.locator('.catalogue-worksheet').getByText('Search original Gazette commodity rows',{exact:true}).click();
 await page.locator('[data-ws-commodity]').fill('sugarcane');
 const candidate=page.locator('[data-ws-candidate]').first();await candidate.click();
 assert((await page.locator('[data-ws-recorded]').innerText()).toLowerCase().includes('sugarcane'));
 assert((await readProductBrief(page)).includes('Candidate recorded for review'));
 await page.locator('.catalogue-worksheet').getByText('Packaging, labelling and claims',{exact:true}).click();await f('pack').selectOption('glass');
 assert((await page.locator('[data-ws-pack]').textContent()).includes('Reg. 4(2)'));
 assert(!(await readProductBrief(page)).includes('R93-SOURCE-SAMPLE'));
 await open(oil);assert.equal(await f('reference').inputValue(),'R93-SOURCE-SAMPLE');
 await open('13-13-1-infant-formula');
 await page.locator('.broad-ctr>summary').click();
 await f('broadForm').selectOption('liquid');
 assert((await page.locator('[data-broad-result]').textContent()).includes('Awaiting'));
 await f('broadRef').fill('Label confirms liquid as supplied');
 assert((await page.locator('[data-broad-result]').textContent()).includes('0.15 mg/kg'));
 assert((await readProductBrief(page)).includes('Liquid infant formula · 0.15 mg/kg'));
 await f('broadForm').selectOption('powder');assert.equal(await f('broadRef').inputValue(),'');
 assert((await page.locator('[data-broad-result]').textContent()).includes('Awaiting'));
 await open('13-13-1-infant-milk-food');await page.locator('.broad-ctr>summary').click();
 assert((await page.locator('[data-broad-result]').textContent()).includes('1.0 mg/kg'));
 assert.equal(await f('broadForm').count(),0);assert(!(await readProductBrief(page)).includes('Label confirms liquid as supplied'));
 await open('05-05-2-sugar-boiled-confectionery-hard-candy');
 await page.locator('.metal-scope>summary').click();
 assert.equal(await page.locator('[data-metal-results] tbody tr').count(),11);
 await f('metalPack').selectOption('other');
 assert((await page.locator('[data-metal-results]').innerText()).includes('Confirm canning status'));
 await f('metalPackRef').fill('Wrapped hard candy · pack drawing 14');
 assert((await readProductBrief(page)).includes('Hard boiled sugar confectionery · 5.0 ppm'));
 await f('metalPack').selectOption('can');assert.equal(await f('metalPackRef').inputValue(),'');
 await f('metalPackRef').fill('Canned finished article · specification 15');
 assert((await page.locator('[data-metal-results]').innerText()).includes('Both the hard-boiled and canned descriptions'));
 await open('05-05-2-spice-based-mouth-fresheners');await page.locator('.metal-scope>summary').click();
 await f('metalForm').selectOption('composite');
 assert((await page.locator('[data-metal-results]').innerText()).includes('Determine if the article'));
 await f('metalFormRef').fill('Composite recipe and label 16');
 assert(!(await page.locator('[data-metal-results]').innerText()).includes('Determine if the article'));
 assert((await page.locator('[data-hg-value]').textContent()).includes('1.0 ppm'));
 await open('09-09-2-frozen-finfish');await page.locator('.broad-ctr>summary').click();
 await f('mercuryArticle').selectOption('Hg10');
 assert(!(await page.locator('[data-hg-value]').textContent()).includes('1.0 ppm'));
 await f('mercuryArticleRef').fill('Species specification · swordfish');
 assert((await page.locator('[data-hg-value]').textContent()).includes('1.0 ppm'));
 assert((await readProductBrief(page)).includes('Species specification · swordfish'));
 await open('99-99-1-baking-powder');await page.locator('.broad-ctr>summary').click();
 assert((await page.locator('[data-broad-result]').innerText()).includes('2.5 mg/kg'));
 assert.equal(await f('broadForm').count(),0);assert(!(await readProductBrief(page)).includes('Composite recipe and label 16'));
 await open('05-05-2-sugar-boiled-confectionery-hard-candy');
 await page.locator('.crop-scope>summary').click();
 const toxin=k=>page.locator('[data-crop-result="'+k+'"]');
 assert((await toxin('hcn').innerText()).includes('Confectionery · 5 ppm'));
 await page.locator('.crop-inputs>summary').click();
 await f('crop_af').selectOption('composite');
 assert((await toxin('total').innerText()).includes('Awaiting evidence'));
 await f('crop_afRef').fill('Recipe C96 lists toasted almond');
 assert((await toxin('total').innerText()).includes('20 µg/kg'));
 assert((await toxin('b1').innerText()).includes('10 µg/kg'));
 await page.locator('.ws-body [data-ws-save]').click();
 assert((await readProductBrief(page)).includes('Recipe C96 lists toasted almond'));
 const toxinSample='01-01-5-dairy-whitener';
 await open(toxinSample);await page.locator('.crop-scope>summary').click();await page.locator('.crop-inputs>summary').click();
 await f('crop_milk').selectOption('wholeIn');await f('crop_milkRef').fill('Incoming milk powder spec 117');
 const toxinLab=page.locator('.toxin-analysis'),toxinOutcome=toxinLab.locator('[data-toxin-outcome]');
 await toxinLab.locator('summary').click();await f('toxinActive').selectOption('m1');
 await f('tox_m1_role').selectOption('finished');await f('tox_m1_sample').fill('Incoming milk powder lot 117');
 await f('tox_m1_report').fill('COA-M1-117');await f('tox_m1_value').fill('0.00400000000001');await f('tox_m1_unit').fill('mg/kg');
 assert((await toxinOutcome.innerText()).includes('different sample role'));assert(await f('tox_m1_basis').isDisabled());
 await f('tox_m1_role').selectOption('ingredient');await f('tox_m1_basis').check();assert((await toxinOutcome.innerText()).startsWith('Above'));
 await planSection.locator('summary').click();await planSection.locator('[data-plan-area]').selectOption('Toxins and other contaminants');
 const toxinPlanLine=planSection.locator('tr').filter({hasText:'COA-M1-117'});
 assert((await toxinPlanLine.innerText()).includes('Separately sampled ingredient')&&(await toxinPlanLine.innerText()).includes('Above the cited maximum'));
 await f('tox_m1_value').fill('<0.005');assert((await toxinOutcome.innerText()).startsWith('Inconclusive'));
 await f('toxinActive').selectOption('total');assert.equal(await f('tox_total_report').inputValue(),'');
 await f('toxinActive').selectOption('m1');assert.equal(await f('tox_m1_value').inputValue(),'<0.005');
 await toxinLab.locator('[data-plan-vet-date]').fill('2026-12-01');assert(!(await f('tox_m1_basis').isChecked()));
 await f('tox_m1_basis').check();await page.locator('.ws-body [data-ws-save]').click();
 const toxinDownload=page.waitForEvent('download');await planSection.locator('[data-plan-export]').click();
 const toxinText=fs.readFileSync(await (await toxinDownload).path(),'utf8');
 assert(toxinText.includes('COA-M1-117')&&toxinText.includes('Inconclusive')&&toxinText.includes('2026-12-01'));
 assert((await readProductBrief(page)).includes('Incoming milk powder lot 117'));
 await open(oil);await open(toxinSample);await page.locator('.crop-scope>summary').click();await toxinLab.locator('summary').click();
 assert.equal(await f('tox_m1_report').inputValue(),'COA-M1-117');assert((await toxinOutcome.innerText()).startsWith('Inconclusive'));
 await open('01-01-5-milk-powders-and-cream-powder');await page.locator('.crop-scope>summary').click();
 await page.locator('.crop-inputs>summary').click();
 await f('crop_milk').selectOption('skim');await f('crop_milkRef').fill('Grade S96');
 assert((await toxin('m1').innerText()).includes('6 µg/kg'));
 await f('crop_milk').selectOption('whole');assert.equal(await f('crop_milkRef').inputValue(),'');
 await f('crop_milkRef').fill('Grade W96');
 assert((await toxin('m1').innerText()).includes('4 µg/kg'));
 await open('09-09-2-smoked-fishery-products');await page.locator('.crop-scope>summary').click();
 assert((await toxin('pah').innerText()).includes('5 ppb'));
 await page.locator('.crop-inputs>summary').click();await f('crop_fish').selectOption('inland');await f('crop_fishRef').fill('Species and waterbody S96');
 assert((await toxin('pcb').innerText()).includes('2 ppm'));
 await open('12-12-6-tomato-ketchup-and-tomato-sauce');await page.locator('.crop-scope>summary').click();
 assert((await toxin('saf').innerText()).includes('Soups and sauces · 10 ppm'));
 await page.locator('.crop-future>summary').click();await f('crop_dec').selectOption('absent');await f('crop_decRef').fill('Ketchup formula K96');
 assert((await page.locator('[data-crop-future]').innerText()).includes('no match'));
 assert((await toxin('saf').innerText()).includes('Soups and sauces · 10 ppm'));
 await open('05-05-2-sugar-boiled-confectionery-hard-candy');await page.locator('.crop-scope>summary').click();
 await page.locator('.crop-inputs>summary').click();assert.equal(await f('crop_afRef').inputValue(),'Recipe C96 lists toasted almond');
 const metals=async id=>{await open(id);await page.locator('.metal-scope>summary').click();};
 const metalRow=m=>page.locator('[data-panel-metal="'+m+'"]');
 const report=page.locator('[data-panel-lab]');
 await metals('05-05-1-cocoa-powder');
 assert.equal(await page.locator('[data-panel-metal]').count(),11);
 assert((await metalRow('Pb').innerText()).includes('5.0 ppm on dry fat free'));
 await page.locator('.metal-lookup>summary').click();
 await page.locator('[data-panel-search-metal]').selectOption('Cu');await page.locator('[data-panel-search]').fill('cocoa powder');
 assert((await page.locator('[data-panel-found]').innerText()).includes('70 ppm on fat free'));
 await page.locator('.metal-analysis>summary').click();await f('panelLabMetal').selectOption('Pb');
 await f('panelLabNumber').fill('5.00000000000001');await f('panelLabUnit').selectOption('mg/L');await f('panelLabBasis').check();
 await f('panelLabRef').fill('Cocoa dry fat-free COA 97');assert((await report.innerText()).includes('Confirm the matching unit'));
 await f('panelLabUnit').selectOption('mg/kg');assert(!(await f('panelLabBasis').isChecked()));
 await f('panelLabBasis').check();assert((await report.innerText()).startsWith('Outside'));
 await f('panelLabNumber').fill('5.0');assert((await report.innerText()).startsWith('Within'));
 await f('panelLabSample').fill('Cocoa lot L118');
 await f('panelLabMetal').selectOption('Cu');assert.equal(await f('panelLabNumber').inputValue(),'');
 await f('panelLabNumber').fill('71');await f('panelLabUnit').selectOption('mg/kg');
 await f('panelLabRef').fill('Copper COA 118');await f('panelLabSample').fill('Cocoa lot C118');await f('panelLabBasis').check();
 assert((await report.innerText()).startsWith('Outside'));
 const enteredMetals=page.locator('[data-panel-report-list]');
 assert.equal(await enteredMetals.locator('tbody tr').count(),2);
 await f('panelLabMetal').selectOption('Pb');assert.equal(await f('panelLabNumber').inputValue(),'5.0');
 assert.equal(await f('panelLabSample').inputValue(),'Cocoa lot L118');assert(await f('panelLabBasis').isChecked());
 await planSection.locator('summary').click();await planSection.locator('[data-plan-area]').selectOption('Metals');
 const copperLine=planSection.locator('tr').filter({hasText:'Copper COA 118'});
 assert((await copperLine.innerText()).includes('Outside the cited Copper criterion'));
 const metalsDownload=page.waitForEvent('download');await planSection.locator('[data-plan-export]').click();
 const metalsCsv=fs.readFileSync(await (await metalsDownload).path(),'utf8');
 assert(metalsCsv.includes('Cocoa lot L118')&&metalsCsv.includes('Cocoa lot C118')&&metalsCsv.includes('Copper COA 118'));
 await page.locator('.ws-body [data-ws-save]').click();
 assert((await readProductBrief(page)).includes('Cocoa dry fat-free COA 97'));
 await metals('06-06-2-besan');await page.locator('.metal-analysis>summary').click();
 const assessmentDate=page.locator('.metal-analysis [data-plan-vet-date]');
 await f('panelLabMetal').selectOption('Pb');await f('panelLabNumber').fill('0.3');await f('panelLabUnit').selectOption('mg/kg');
 await f('panelLabRef').fill('Besan lead COA 116');await f('panelLabBasis').check();assert((await report.innerText()).startsWith('Within'));
 await assessmentDate.fill('2026-12-01');assert(!(await f('panelLabBasis').isChecked()));assert((await report.innerText()).startsWith('Confirm'));
 await f('panelLabBasis').check();assert((await report.innerText()).startsWith('Outside'));
 await planSection.locator('summary').click();await planSection.locator('[data-plan-area]').selectOption('Metals');
 const besanRow=planSection.locator('tr').filter({hasText:'Besan lead COA 116'});
 assert((await besanRow.innerText()).includes('0.2')&&(await besanRow.innerText()).includes('Outside the cited Lead criterion'));
 await page.locator('[data-ws-save]').click();await open(oil);await metals('06-06-2-besan');await page.locator('.metal-analysis>summary').click();
 assert.equal(await assessmentDate.inputValue(),'2026-12-01');assert((await report.innerText()).startsWith('Outside'));
 await metals('13-13-1-infant-milk-food');await page.locator('.metal-analysis>summary').click();await f('panelLabMetal').selectOption('Cu');
 await f('panelLabNumber').fill('2.79');await f('panelLabUnit').selectOption('mg/kg');await f('panelLabBasis').check();await f('panelLabRef').fill('Infant-food copper COA 97');
 assert((await report.innerText()).startsWith('Outside'));await f('panelLabNumber').fill('2.8');assert((await report.innerText()).startsWith('Within'));
 await metals(khoa);await f('panelFpc').selectOption('yes');assert((await metalRow('Pb').innerText()).includes('Confirm FPC 18 eligibility'));
 await f('panelFpcRef').fill('FPC18 eligibility dossier 97');assert((await page.locator('[data-panel-progress]').innerText()).startsWith('11 of 11'));
 assert((await page.locator('[data-hg-basis]').textContent()).includes('FPC18 eligibility dossier 97'));
 await metals('07-07-1-bread-and-bread-type-products');assert((await metalRow('Sn').innerText()).includes('Common maximum'));
 await f('panelContainer').selectOption('other');await f('panelContainerRef').fill('Non-canned bakery pack 97');assert((await metalRow('Sn').innerText()).includes('Foods not specified'));
 await f('panelContainer').selectOption('can');assert.equal(await f('panelContainerRef').inputValue(),'');
 await f('panelContainerRef').fill('Canned bakery process 97');assert((await metalRow('Sn').innerText()).includes('Canned foods other than beverages'));
 await metals('04-04-2-yellow-pea-powder');await page.locator('.metal-change>summary').click();assert((await page.locator('.metal-change').innerText()).includes('lead 0.2 ppm and cadmium 0.1 ppm'));
 assert((await metalRow('Pb').innerText()).includes('2.5 ppm'));
 await metals('05-05-1-cocoa-powder');await page.locator('.metal-analysis>summary').click();assert.equal(await f('panelLabRef').inputValue(),'Cocoa dry fat-free COA 97');
 assert.equal(await enteredMetals.locator('tbody tr').count(),2);await f('panelLabMetal').selectOption('Cu');
 assert.equal(await f('panelLabNumber').inputValue(),'71');assert.equal(await f('panelLabRef').inputValue(),'Copper COA 118');
 assert((await readProductBrief(page)).includes('Cocoa lot L118'));
 await metals('02-02-1-fish-oil');await page.locator('.metal-analysis>summary').click();
 await assessmentDate.fill('2026-12-01');await f('panelLabMetal').selectOption('As');
 for(const [species,value,ref] of [['total','0.15','Total As 118'],['inorganic','0.08','Inorganic As 118']]){
   await f('panelLabAsForm').selectOption(species);await f('panelLabNumber').fill(value);
   await f('panelLabUnit').selectOption('mg/kg');await f('panelLabRef').fill(ref);await f('panelLabBasis').check();
 }
 assert.equal(await enteredMetals.locator('tbody tr').count(),2);
 assert((await enteredMetals.locator('tr').filter({hasText:'Total As 118'}).innerText()).includes('Determine inorganic arsenic'));
 assert((await enteredMetals.locator('tr').filter({hasText:'Inorganic As 118'}).innerText()).includes('Within the cited Inorganic arsenic'));
 await f('panelLabAsForm').selectOption('total');assert.equal(await f('panelLabNumber').inputValue(),'0.15');
 await f('panelLabUnit').selectOption('µg/kg');await f('panelLabNumber').fill('<100');
 assert.match(await report.innerText(),/^Below.*Equivalent to <0\.1 mg\/kg/);
 await f('panelLabNumber').fill('≤100');assert.match(await report.innerText(),/^Inconclusive/);
 await f('panelLabAsForm').selectOption('inorganic');assert.equal(await f('panelLabNumber').inputValue(),'0.08');
 await metals('mineral-water');await page.locator('.metal-analysis>summary').click();
 await f('panelLabMetal').selectOption('As');await f('panelLabNumber').fill('<10');
 await f('panelLabUnit').selectOption('µg/L');await f('panelLabRef').fill('Water arsenic report R119');await f('panelLabBasis').check();
 assert.match(await report.innerText(),/^Reported upper bound.*Equivalent to <0\.01 mg\/L/);
 await page.locator('[data-ws-save]').click();await open(oil);await metals('mineral-water');
 await page.locator('.metal-analysis>summary').click();
 assert.equal(await f('panelLabNumber').inputValue(),'<10');assert.equal(await f('panelLabUnit').inputValue(),'µg/L');
 await planSection.locator('summary').click();
 const waterDownload=page.waitForEvent('download');await planSection.locator('[data-plan-export]').click();
 const waterCsv=fs.readFileSync(await (await waterDownload).path(),'utf8');
 assert(waterCsv.includes('Water arsenic report R119')&&waterCsv.includes('<10 µg/L')&&waterCsv.includes('Equivalent to <0.01 mg/L'));
 await f('panelLabNumber').fill('<20');assert.match(await report.innerText(),/^Inconclusive/);
 await f('panelLabUnit').selectOption('µg/kg');assert(!(await f('panelLabBasis').isChecked()));assert.match(await report.innerText(),/^Confirm/);
 const vet=async id=>{
  await open(id);await page.locator('.vet-scope>summary').click();await page.locator('[data-vet-assessment]>summary').click();
 };
 const vetOutcome=page.locator('[data-vet-comparison]');
 await vet('05-05-1-chocolate');
 assert.equal(await f('vetRow').count(),0);
 await f('vetRole').selectOption('ingredient');await f('vetMatrix').selectOption('cow');
 await f('vetSource').fill('Physically sampled incoming cow milk 98');
 const cattleMilk=await f('vetRow').locator('option').evaluateAll(opts=>opts.find(o=>o.textContent.includes('Ceftiofur · Cattle — Milk'))?.value);
 assert(cattleMilk);await f('vetRow').selectOption(cattleMilk);
 await f('vetValue').fill('0.100000000000001');await f('vetUnit').selectOption('mg/kg');
 await f('vetBasis').check();await f('vetReport').fill('Milk report 98');
 assert((await vetOutcome.innerText()).startsWith('Confirm'));
 await f('vetUnit').selectOption('mg/L');assert((await vetOutcome.innerText()).startsWith('Above'));
 await f('vetValue').fill('0.1');assert((await vetOutcome.innerText()).startsWith('At or below'));
 await f('vetDate').fill('2026-12-01');assert((await vetOutcome.innerText()).startsWith('At or below'));
 await f('vetDate').fill('2026-11-20');
 await page.locator('.ws-body [data-ws-save]').click();
 const vetBrief=await readProductBrief(page);assert(vetBrief.includes('Separately sampled ingredient')&&vetBrief.includes('Physically sampled incoming cow milk 98')&&vetBrief.includes('Milk report 98'));
 await vet('11-11-5-honey');assert.equal(await f('vetRow').locator('option').count(),13);
 await f('vetRow').selectOption('honey-3');assert((await page.locator('[data-vet-controls]').innerText()).includes('Either individually or collectively'));
 await page.locator('.vet-scope').getByText('Browse Gazette provisions for this date',{exact:true}).click();
 await page.locator('[data-vet-index]').selectOption('g5');assert((await page.locator('[data-vet-found]').innerText()).includes('Species heading unresolved'));
 await vet('09-09-2-frozen-finfish');await f('vetOrigin').selectOption('farmed');
 await f('vetSource').fill('Fish farm record 98');await f('vetRow').selectOption('ban-2');
 await f('vetOrigin').selectOption('wild');assert.equal(await f('vetSource').inputValue(),'');assert.equal(await f('vetRow').inputValue(),'');
 assert.equal(await f('vetRow').locator('option[value="ban-2"]').count(),0);await f('vetRow').selectOption('sea-1');
 assert((await vetOutcome.innerText()).includes('Source interpretation required'));
 await f('vetDate').fill('2026-12-01');
 assert.equal(await f('vetRow').locator('option[value="sea-1"]').count(),0);
 assert.equal(await f('vetRow').inputValue(),'');
 await f('vetSource').fill('Documented wild finfish sample 113');
 await f('vetRow').selectOption('amended-sea-45');
 await f('vetValue').fill('0.05');await f('vetUnit').selectOption('mg/kg');await f('vetBasis').check();await f('vetReport').fill('Seafood COA 113');
 assert((await vetOutcome.innerText()).startsWith('At or below'));
 const datedPlan=page.locator('[data-testing-plan]');
 await datedPlan.locator('summary').click();
 await datedPlan.locator('[data-plan-area]').selectOption('Veterinary drug residues');
 assert.equal(await datedPlan.locator('[data-plan-vet-date]').inputValue(),'2026-12-01');
 assert((await datedPlan.locator('[data-plan-results]').innerText()).includes('Amended seafood provisions in use'));
 const oneDated=page.waitForEvent('download');await datedPlan.locator('[data-plan-export]').click();
 const datedCsv=await oneDated;assert(datedCsv.suggestedFilename().endsWith('-2026-12-01-R173.csv'));
 const singleText=fs.readFileSync(await datedCsv.path(),'utf8');
 assert(singleText.includes('Seafood COA 113')&&singleText.includes('At or below the selected source tolerance'));
 assert((await datedPlan.locator('[data-plan-results]').innerText()).includes('Documented wild finfish sample 113'));
 assert(singleText.includes('Effective 1 December 2026.')&&!singleText.includes('CTR 2.3.2(1)'));
 await datedPlan.locator('[data-plan-vet-date]').fill('2026-11-30');
 assert.equal(await f('vetDate').inputValue(),'2026-11-30');
 assert.equal(await f('vetRow').locator('option[value="amended-sea-45"]').count(),0);
 assert(!(await datedPlan.locator('[data-plan-results]').innerText()).includes('Seafood COA 113'));
 const bulkDate=page.locator('#veterinaryExportDate'), bulkButton=page.locator('#downloadVeterinaryPlan');
 await bulkDate.fill('');assert(await bulkButton.isDisabled());
 await bulkDate.fill('2026-12-01');const bulkDownload=page.waitForEvent('download');await bulkButton.click();
 const vetFile=await bulkDownload;assert.equal(vetFile.suggestedFilename(),'PMSV-FSSAI-533-Veterinary-Plan-2026-12-01-R173.csv');
 const vetText=fs.readFileSync(await vetFile.path(),'utf8');assert(vetText.includes('Veterinary assessment date')&&vetText.includes('11-11-5-honey')&&!vetText.includes('CTR 2.3.2(1)'));
 const wholeDated=page.waitForEvent('download');await page.locator('#downloadTestingPlan').click();
 const december=await wholeDated;assert(december.suggestedFilename().endsWith('Testing-Plan-2026-12-01-R173.csv'));
 const bulkText=fs.readFileSync(await december.path(),'utf8');assert(!bulkText.includes('Seafood COA 113')&&bulkText.includes('CTR 2.1.1(2) · fish-oil note')&&bulkText.includes('Contaminant assessment date 2026-12-01'));
 await open('02-02-1-fish-oil');await datedPlan.locator('summary').click();
 await datedPlan.locator('[data-plan-area]').selectOption('Metals');await datedPlan.locator('[data-plan-vet-date]').fill('2026-12-01');
 await datedPlan.locator('[data-plan-total-as]').fill('0.10000001');assert((await datedPlan.locator('[data-plan-as-result]').innerText()).includes('Determine inorganic arsenic'));
 await datedPlan.locator('[data-plan-total-as]').fill('0.1000');assert((await datedPlan.locator('[data-plan-as-result]').innerText()).includes('at equality'));
 await datedPlan.locator('[data-plan-vet-date]').fill('2026-11-30');assert(!(await datedPlan.locator('[data-plan-total-as]').isVisible()));
 await bulkDate.fill('2026-11-22');
 await vet('05-05-1-chocolate');assert.equal(await f('vetSource').inputValue(),'Physically sampled incoming cow milk 98');
 assert.equal(await f('vetUnit').inputValue(),'mg/L');
 const pesticide=async id=>{await open(id);await page.locator('.pest-scope>summary').click();};
 const pesticideResult=page.locator('[data-pest-outcome]');
 for(const [status,count] of [['ayurveda',10],['withSource',524],['CONDITIONAL_TOXIN_SOURCE_MATCH',11],['CONDITIONAL_METAL_SOURCE_MATCH',10],['CONDITIONAL_GROUP_SOURCE_MATCH',4],['CONDITIONAL_VETERINARY_SOURCE_MATCH',1],['FIRST_EXACT_SOURCE_PENDING',9]]){
  await page.locator('#productSearch').fill('');await page.locator('#productClass').selectOption(status);
  assert.equal(await page.locator('#productList [data-id]').count(),count);
 }
 await pesticide('04-04-1-seedless-tamarind');
 assert((await page.locator('[data-first-source]').innerText()).includes('2 mg/kg'));
 await f('pestMatrix').selectOption('plainSeedlessTamarind');await f('pestProcess').selectOption('physical');
 await f('pestSample').fill('Tamarind R120 lot');await f('pestRow').selectOption('1-10');
 await f('pestReport').fill('Tamarind R120 report');await f('pestValue').fill('2');await f('pestUnit').selectOption('mg/kg');
 await f('pestKind').selectOption('quantified');await f('pestBasis').check();
 assert((await pesticideResult.innerText()).includes('Document the eligible marketed form'));
 await f('pestScopeRef').fill('Tamarind R120 specification and de-seeding record');
 assert((await pesticideResult.innerText()).startsWith('At or below'));
 await page.locator('[data-residue-save="gazette"]').click();
 const tamarindBrief=await readProductBrief(page);assert(tamarindBrief.includes('Tamarind R120 specification and de-seeding record'));
 for(const [key,limit,basis] of [['138-8','0.05','paraquat cation'],['175-2','0.5','sulfoxide']]){
  await f('pestRow').selectOption(key);
  assert.equal(await f('pestBasis').isChecked(),false);
  assert((await page.locator('[data-pest-controls]').innerText()).includes(basis));
  await f('pestKind').selectOption('quantified');await f('pestUnit').selectOption('mg/kg');await f('pestValue').fill(limit);
  await f('pestBasis').check();assert((await pesticideResult.innerText()).startsWith('At or below'));
  await page.locator('[data-residue-save="gazette"]').click();
 }
 await f('pestProcess').selectOption('thermal');assert.equal(await f('pestScopeRef').inputValue(),'');
 await f('pestRow').selectOption('1-10');assert((await pesticideResult.innerText()).includes('eligible processing'));
 await pesticide('11-11-1-edible-lactose');await f('pestMatrix').selectOption('edibleLactose');
 assert.equal(await f('pestRow').locator('option').count(),7);
 const lactoseDownload=page.waitForEvent('download');await page.locator('[data-group-plan]').click();
 const lactoseFile=await lactoseDownload;assert.equal(lactoseFile.suggestedFilename(),'PMSV-FSSAI-11-11-1-edible-lactose-Pesticides-R173.csv');
 const lactoseCsv=fs.readFileSync(await lactoseFile.path(),'utf8');
 assert(lactoseCsv.includes('Bifenthrin')&&lactoseCsv.includes('#page=75')&&lactoseCsv.includes('#page=134'));

 await f('pestProcess').selectOption('physical');await f('pestSample').fill('Lactose lot L-23');
 await f('pestScopeRef').fill('Supplier process reviewed from milk to crystals');await f('pestRow').selectOption({label:'Bifenthrin · Milk and Milk products · 0.2 mg/kg'});
 await f('pestReport').fill('Lab L-23');await f('pestKind').selectOption('quantified');await f('pestUnit').selectOption('mg/kg');
 await f('pestValue').fill('0.2');await f('pestBasis').check();assert((await pesticideResult.innerText()).startsWith('At or below'));
 await f('pestProcess').selectOption('thermal');assert.equal(await f('pestScopeRef').inputValue(),'');
 await pesticide('06-06-1-chia-seeds');await f('pestMatrix').selectOption('wholeChia');
 assert.equal(await f('pestRow').locator('option[value="1-4"]').count(),1);
 assert.equal(await f('pestRow').locator('option[value="1-2"]').count(),0);
 await f('pestRole').selectOption('ingredient');assert.equal(await f('pestMatrix').locator('option[value="wholeChia"]').count(),0);
 await page.locator('#productClass').selectOption('all');
 await pesticide('05-05-2-sugar-boiled-confectionery-hard-candy');
 assert.equal(await f('pestRow').count(),0);
 await f('pestRole').selectOption('ingredient');await f('pestMatrix').selectOption('cane');
 await f('pestProcess').selectOption('raw');await f('pestSample').fill('Incoming sugarcane lot R99');
 await f('pestRow').selectOption('1-0');await f('pestReport').fill('Sugarcane laboratory report R99');
 await f('pestKind').selectOption('quantified');await f('pestUnit').selectOption('mg/kg');await f('pestBasis').check();
 await f('pestValue').fill('0.05000000000000001');assert((await pesticideResult.innerText()).startsWith('Above'));
 await f('pestKind').selectOption('less');assert((await pesticideResult.innerText()).startsWith('Inconclusive'));
 await f('pestValue').fill('0.05');assert((await pesticideResult.innerText()).startsWith('Reported upper bound'));
 await page.locator('.ws-body [data-ws-save]').click();
 const caneBrief=await readProductBrief(page);assert(caneBrief.includes('Incoming sugarcane lot R99')&&caneBrief.includes('Separately sampled ingredient')&&caneBrief.includes('Reported upper bound'));
 await page.locator('.pest-scope').getByText('Search the pesticide tables',{exact:true}).click();
 await page.locator('[data-pest-search]').fill('64');await page.locator('[data-pest-found]').getByRole('button',{name:'Next results'}).click();
 assert((await page.locator('[data-pest-found]').innerText()).includes('Page 2'));
 await pesticide('tea');await f('pestMatrix').selectOption('tea');await f('pestProcess').selectOption('tea');
 await f('pestSample').fill('Plain tea R99');await f('pestRow').selectOption('tea2024-3');await f('pestReport').fill('Tea test R99');
 await f('pestKind').selectOption('quantified');await f('pestUnit').selectOption('mg/kg');await f('pestBasis').check();await f('pestValue').fill('0.02');
 assert((await pesticideResult.innerText()).startsWith('Above'));
 await f('pestSample').fill('A second tea lot');assert.equal(await f('pestReport').inputValue(),'');assert.equal(await f('pestValue').inputValue(),'');assert(!(await f('pestBasis').isChecked()));
 await f('pestRole').selectOption('ingredient');assert.equal(await f('pestMatrix').inputValue(),'');assert.equal(await f('pestRow').count(),0);
 await pesticide('05-05-2-sugar-boiled-confectionery-hard-candy');
 assert.equal(await f('pestSample').inputValue(),'Incoming sugarcane lot R99');assert.equal(await f('pestUnit').inputValue(),'mg/kg');
 const savedPanel=page.locator('[data-residue-list]');
 await datedPlan.locator('summary').click();
 await datedPlan.locator('[data-plan-area]').selectOption('Pesticide residues');
 const savedResultRows=datedPlan.locator('[data-plan-results] tr').filter({hasText:'Recorded pesticide laboratory result'});
 assert.equal(await savedResultRows.count(),0);
 await page.locator('[data-residue-save="gazette"]').click();
 assert.equal(await savedResultRows.count(),1);
 assert((await savedPanel.innerText()).includes('1 saved result'));await page.locator('[data-residue-save="gazette"]').click();
 assert((await page.locator('[data-residue-status]').innerText()).includes('already saved'));
 await f('pestRow').selectOption('96-0');assert.equal(await f('pestReport').inputValue(),'Sugarcane laboratory report R99');
 assert.equal(await f('pestValue').inputValue(),'');await f('pestKind').selectOption('quantified');await f('pestValue').fill('0.031');
 await f('pestUnit').selectOption('mg/kg');await f('pestLoq').fill('0.02');await f('pestBasis').check();await page.locator('[data-residue-save="gazette"]').click();
 assert((await savedPanel.innerText()).includes('2 saved results'));assert((await savedPanel.innerText()).includes('Above the cited limit'));
 const bySample=page.waitForEvent('download');await page.locator('[data-residue-csv]').click();
 const lineFile=await bySample;assert(lineFile.suggestedFilename().startsWith('PMSV-Pesticide-Results-'));
 const reportCsv=fs.readFileSync(await lineFile.path(),'utf8');assert(reportCsv.includes('Sugarcane laboratory report R99')&&reportCsv.includes('Reported upper bound')&&reportCsv.includes('0.031'));
 assert.equal(await savedResultRows.count(),2);
 assert((await datedPlan.locator('[data-plan-results]').innerText()).includes('Incoming sugarcane lot R99'));
 const productEvidence=page.waitForEvent('download');await datedPlan.locator('[data-plan-export]').click();
 const productCsv=fs.readFileSync(await (await productEvidence).path(),'utf8');
 assert(productCsv.includes('Sugarcane laboratory report R99')&&productCsv.includes('Recorded pesticide laboratory result'));
 assert((await readProductBrief(page)).includes('Saved pesticide results (2)'));
 await pesticide('12-12-2-black-white-and-green-bwg-peppers');await page.locator('.spice-decision>summary').click();
 await f('spArticle').selectOption('pepper');await f('spProcess').selectOption('physical');await f('spSample').fill('Pepper R100 A');await f('spAnalyte').selectOption('120');
 assert((await page.locator('[data-spice-controls]').innerText()).includes('0.5 mg/kg'));assert.equal(await f('spReg').count(),0);
 await f('spReport').fill('LCMS report R100');await f('spKind').selectOption('quantified');await f('spValue').fill('0.5000000000001');await f('spUnit').selectOption('mg/kg');await f('spBasis').check();
 assert((await page.locator('[data-spice-outcome]').innerText()).includes('Above the cited limit'));
 await page.locator('[data-residue-save="spice"]').click();assert((await savedPanel.innerText()).includes('Pepper R100 A'));
 await pesticide('12-12-2-coriander-dhania');await page.locator('.spice-decision>summary').click();
 await f('spArticle').selectOption('coriander');await f('spProcess').selectOption('physical');await f('spSample').fill('Coriander R100');
 await f('spAnalyte').selectOption('3');await f('spIndia').selectOption('none');await f('spIndiaRef').fill('Test Indian-scope review R100');
 await f('spDate').fill('2026-11-21');await f('spReg').selectOption('registered');await f('spRegRef').fill('Test registration R100');
 await f('spCodex').selectOption('none');await f('spCodexRef').fill('Test commodity, subgroup and group search R100');
 await f('spReport').fill('Coriander report R100');await f('spKind').selectOption('less');await f('spValue').fill('0.12');await f('spUnit').selectOption('mg/kg');await f('spBasis').check();
 assert((await page.locator('[data-spice-outcome]').innerText()).includes('Inconclusive'));await page.locator('[data-residue-save="spice"]').click();
 assert((await savedPanel.innerText()).includes('Coriander R100'));await f('spCodex').selectOption('adopted');
 assert.equal(await f('spCodexRef').inputValue(),'');assert.equal(await f('spValue').inputValue(),'');assert.equal(await f('spBasis').isChecked(),false);
 await f('spCodexRef').fill('Synthetic adopted-record reference R100');await f('spLimit').fill('0.3');await f('spMark').selectOption('numeric');
 await f('spKind').selectOption('quantified');await f('spValue').fill('0.3');await f('spUnit').selectOption('mg/kg');await f('spBasis').check();
 await page.locator('[data-residue-save="spice"]').click();assert((await savedPanel.innerText()).includes('1 saved result'));
 assert((await readProductBrief(page)).includes('reviewer-entered adopted Codex MRL'));
 await pesticide('12-12-2-black-white-and-green-bwg-peppers');await page.locator('.spice-decision>summary').click();
 await f('spAnalyte').selectOption('eto');await f('spSample').fill('EO pepper lot 101');await f('spReport').fill('EO lab 101');
 assert.equal(await f('spReg').count(),0);
 await f('eoMarket').selectOption('india');await f('eoTreatment').selectOption('used');await f('eoTreatmentRef').fill('Process record 101');
 await f('eoMethod').fill('GC-MS/MS, pepper, method reference 101');await f('eoFormat').selectOption('separate');
 await f('eoFreeKind').selectOption('nd');await f('eoFreeValue').fill('10');await f('eoFreeUnit').selectOption('µg/kg');
 await f('eoCeKind').selectOption('quantified');await f('eoCeBasis').selectOption('native');
 await f('eoCeValue').fill('40');await f('eoCeUnit').selectOption('µg/kg');await f('eoConfirmed').check();
 const eoOutcome=page.locator('[data-spice-outcome]');
 assert((await eoOutcome.innerText()).includes('0.022 ≤ EO sum < 0.032'));
 assert((await eoOutcome.innerText()).includes('conflicts with the Food Authority decision'));
 await page.locator('[data-residue-save="eo"]').click();assert((await savedPanel.innerText()).includes('2 saved results'));
 await f('eoMarket').selectOption('export');await f('eoDestination').fill('Example market');await f('eoMarketRef').fill('Example provision 101');
 await f('eoFormat').selectOption('combined');assert.equal(await f('eoFreeKind').count(),0);assert.equal(await f('eoConfirmed').isChecked(),false);
 await f('eoSumKind').selectOption('quantified');await f('eoSumValue').fill('32');await f('eoSumUnit').selectOption('µg/kg');
 await f('eoConfirmed').check();assert((await eoOutcome.innerText()).includes('EO sum = 0.032'));
 await page.locator('[data-residue-save="eo"]').click();assert((await savedPanel.innerText()).includes('3 saved results'));
 const eoDownload=page.waitForEvent('download');await page.locator('[data-residue-csv]').click();
 const eoResult=fs.readFileSync(await (await eoDownload).path(),'utf8');
 assert(eoResult.includes('0.022 ≤ EO sum < 0.032')&&eoResult.includes('Example provision 101')&&eoResult.includes('40 µg/kg as 2-CE'));
 assert((await readProductBrief(page)).includes('Process record 101'));
 await pesticide('05-05-2-sugar-boiled-confectionery-hard-candy');assert((await savedPanel.innerText()).includes('2 saved results'));
 await page.locator('.catalogue-worksheet').getByText('Packaging, labelling and claims',{exact:true}).click();
 await page.locator('.quid-section>summary').click();
 const art=page.locator('.quid-section'),q=k=>art.locator('[data-quid="'+k+'"]');
 const line=(i,k)=>art.locator('[data-quid-index="'+i+'"] [data-quid-line="'+k+'"]');
 await q('sku').fill('Example fruit candy R102');await q('art').fill('Jar art R102 v1');await q('target').fill('Mango pulp');
 await q('pack').selectOption('outer');await q('food').selectOption('mixture');await q('recipe').fill('Formula R102 v1');
 await q('nature').selectOption('both');await q('observation').fill('Mango pulp name and image');
 await q('name').selectOption('emphasis');await q('words').selectOption('yes');await q('picture').selectOption('yes');await q('exception').selectOption('none');
 await q('total').fill('100');await q('unit').selectOption('kg');await line(0,'source').fill('Mango pulp direct');
 await line(0,'amount').fill('1200');await line(0,'unit').selectOption('g');
 await art.locator('[data-quid-add-line]').click();await line(1,'kind').selectOption('compound');await line(1,'source').fill('Mango preparation');
 await line(1,'amount').fill('3');await line(1,'unit').selectOption('kg');await line(1,'share').fill('40');await line(1,'spec').fill('Preparation R102');
 await q('print').selectOption('value');await q('printed').fill('2.4');
 const findings=art.locator('[data-quid-result]');assert((await findings.innerText()).includes('Exact numerical match.'));
 assert((await findings.innerText()).includes('2.4% w/w')&&(await findings.innerText()).includes('5(2)(g)(i)'));
 await art.locator('[data-quid-save]').click();await art.getByText('Saved artwork checks (1)',{exact:true}).waitFor();
 await art.locator('[data-quid-new]').click();assert.equal(await q('recipe').inputValue(),'Formula R102 v1');assert.equal(await q('nature').inputValue(),'');
 await q('target').fill('Pineapple');await q('nature').selectOption('flavourOnly');await q('observation').fill('Picture suggests whole pineapple');
 await q('name').selectOption('flavour');await q('words').selectOption('no');await q('picture').selectOption('yes');
 assert((await findings.innerText()).includes('regulation 4(3)'));assert.equal(await q('total').count(),0);
 await art.locator('[data-quid-save]').click();await art.getByText('Saved artwork checks (2)',{exact:true}).waitFor();
 const reviewDownload=page.waitForEvent('download');await art.locator('[data-quid-export]').click();
 const reviewFile=await reviewDownload;assert(reviewFile.suggestedFilename().startsWith('PMSV-Artwork-Ingredient-Checks-'));
 const artworkCsv=fs.readFileSync(await reviewFile.path(),'utf8');assert(artworkCsv.includes('2.4% w/w')&&artworkCsv.includes('Preparation R102')&&artworkCsv.includes('Pineapple'));
 const artBrief=await readProductBrief(page);assert(artBrief.includes('Saved artwork checks (2)')&&artBrief.includes('Formula R102 v1'));
 await art.locator('li').filter({hasText:'Mango pulp'}).getByRole('button',{name:'Open',exact:true}).click();
 await q('pack').selectOption('inner');await q('area').fill('100');await q('outer').fill('Jar art R102 v1');
 assert.equal(await q('observation').inputValue(),'');assert((await findings.innerText()).includes('regulation 8(1)')||(await findings.innerText()).includes('Regulation 8(1)'));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Artwork form overflows the screen');
 const rd=page.locator('#rdRequests');
 await rd.locator('summary').click();
 const rdExport=rd.locator('[data-rd-export]');
 await rd.getByText('No open recipe requests in saved artwork checks.',{exact:true}).waitFor();
 assert(await rdExport.isDisabled());
 await q('rdRequest').fill('Confirm the emulsifier sequence.');
 assert(await rdExport.isDisabled(),'Only saved checks enter the R&D request');
 await art.locator('[data-quid-save]').click();await rd.getByText('1 open request.',{exact:true}).waitFor();
 await q('art').fill('Folding carton R103 v2');assert.equal(await q('rdRequest').inputValue(),'');
 await q('nature').selectOption('unknown');await q('name').selectOption('emphasis');
 await q('rdRequest').fill('Confirm the emulsifier sequence.');await art.locator('[data-quid-save]').click();
 await rd.locator('tbody').getByText('Folding carton R103 v2',{exact:false}).waitFor();
 assert.equal(await rd.locator('tbody tr').count(),1);
 const details=await rd.locator('tbody td').nth(2).innerText();
 assert.equal(details.split('Confirm the emulsifier sequence.').length-1,1);assert(details.includes('only a corresponding flavour'));
 assert.equal(await rd.locator('thead th').nth(2).textContent(),'Recipe information required from R&D');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'R&D request overflows the screen');
 const rdDownload=page.waitForEvent('download');await rdExport.click();
 const attachment=await rdDownload;assert.equal(attachment.suggestedFilename(),'PMSV-RD-Recipe-Requests.csv');
 const rdCsv=fs.readFileSync(await attachment.path(),'utf8');
 assert(rdCsv.startsWith('\uFEFF"SKU or variant and recipe","Artwork revisions and packs","Recipe information required from R&D"'));
 assert(rdCsv.includes('Folding carton R103 v2')&&rdCsv.includes('Confirm the emulsifier sequence.')&&!rdCsv.includes('2.4%'));
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{async writeText(text){window.rdCopiedText=text;}}});});
 await rd.locator('[data-rd-copy]').click();await rd.getByText('Copied the R&D recipe request.',{exact:true}).waitFor();
 const copied=await page.evaluate(()=>window.rdCopiedText);assert(copied.includes('• Mango pulp')&&copied.includes('Folding carton R103 v2'));
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{async writeText(){throw Error('Clipboard unavailable');}}});});
 await rd.locator('[data-rd-copy]').click();await rd.locator('[data-rd-fallback]').waitFor();
 assert.equal(await rd.locator('[data-rd-fallback]').inputValue(),copied);
 await page.evaluate(()=>{delete navigator.clipboard;delete window.rdCopiedText;});
 const cartonCheck=art.locator('[data-quid-saved] li').filter({hasText:'Folding carton R103 v2'});
 await cartonCheck.getByRole('button',{name:'Remove',exact:true}).click();
 await cartonCheck.waitFor({state:'detached'});
 const innerCheck=art.locator('[data-quid-saved] li').filter({hasText:'Jar art R102 v1'}).filter({hasText:'Individual inner pack'});
 await innerCheck.getByRole('button',{name:'Remove',exact:true}).click();
 await innerCheck.waitFor({state:'detached'});
 await rd.getByText('No open recipe requests in saved artwork checks.',{exact:true}).waitFor();
 assert(await rdExport.isDisabled());await rd.locator('summary').click();
 await testArtworkIngredientOrder(page);
 await testSmallPackArtwork(page);
 await testBatchSiteArtwork(page);
 await testDateMarkingArtwork(page);
 await testPrintedLotDates(page);
 await page.locator('#productSearch').fill('');await page.locator('#productClass').selectOption('spiceOrder');
 assert.equal(await page.locator('#productList [data-id]').count(),36);
 await page.locator('#productSearch').fill('');await page.locator('#productClass').selectOption('pestNamed');
 assert.equal(await page.locator('#productList [data-id]').count(),await page.evaluate(()=>PMSV_REVIEW_REGISTER.firstSourceReview.pesticideMapped));
 await page.locator('#productSearch').fill('');await page.locator('#productClass').selectOption('vetDirect');
 assert.equal(await page.locator('#productList [data-id]').count(),await page.evaluate(()=>PMSV_REVIEW_REGISTER.veterinaryReview.directProducts));
 await page.locator('#productClass').selectOption('all');
 const dl=page.waitForEvent('download');await page.locator('#downloadWorksheets').click();
 const file=await dl;assert.equal(file.suggestedFilename(),'PMSV-FSSAI-533-Product-Register-2026-11-22-R173.csv');
 const csv=fs.readFileSync(await file.path(),'utf8');assert(csv.includes('Coding instruction R108')&&csv.includes('Finished candy spec R107')&&csv.includes('Site master R106 v1')&&csv.includes('Packing record R106 lot A')&&csv.includes('Decoded address R105')&&csv.includes('Retail pouch R105 v2')&&csv.includes('Approved R104 recipe v3')&&csv.includes('A → B')&&csv.includes('Supplier breakdown R104')&&csv.includes('Jar art R102 v1')&&csv.includes('2.4% w/w')&&csv.includes('Preparation R102')&&csv.includes('EO lab 101')&&csv.includes('0.022 ≤ EO sum < 0.032')&&csv.includes('EO sum = 0.032')&&csv.includes('Coriander report R100')&&csv.includes('LCMS report R100')&&csv.includes('reviewer-entered adopted Codex MRL')&&csv.includes('Incoming sugarcane lot R99')&&csv.includes('Sugarcane laboratory report R99')&&csv.includes('Reported upper bound')&&csv.includes('Physically sampled incoming cow milk 98')&&csv.includes('Milk report 98')&&csv.includes(khoa)&&csv.includes(oil)&&csv.includes('Exact finished-product decision open')&&csv.includes('Species specification · swordfish')&&csv.includes('Composite recipe and label 16')&&csv.includes('Recipe C96 lists toasted almond')&&csv.includes('Ketchup formula K96')&&csv.includes('Cocoa dry fat-free COA 97')&&csv.includes('Canned bakery process 97')&&csv.includes('FPC18 eligibility dossier 97'));
}

async function testPortableHelper(browser, register) {
 const filename = path.join(artifacts, 'PMSV-FSSAI-Product-Helper-R' + register.latestRound + '.html');
 const sourceBase = writeHelperDownload(filename);
 const context = await browser.newContext({acceptDownloads:true, offline:true, viewport:{width:390,height:844}});
 try {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(filename).href);
  assert.equal(await page.title(), 'PMSV FSSAI Helper | Product Standards & Evidence');
  assert.equal(await page.evaluate(() => PMSV_HELPER_TEST.getCatalogue().length), 533);
  assert.equal(await page.locator('script[src]').count(), 0);
  await testCatalogueWorksheets(page,false);
  await page.getByRole('button', {name:'Review progress',exact:true}).click();
  await page.locator('#openAromaticFlower').click();
  assert.equal(new URL(page.url()).hash, '#finder');
  await page.getByLabel('Flower identified by the supplier').selectOption('jati');
  await page.getByLabel('Form recorded by the supplier').selectOption('naturally-dried-culinary');
  await page.getByLabel('Supplier document or lot reference (optional)').fill('OFFLINE-REFERENCE');
  assert.equal(await page.locator('[data-flower-metal]').count(), 2);
  const download = page.waitForEvent('download');
  await page.locator('#briefBtn').click();
  const text = fs.readFileSync(await (await download).path(), 'utf8');
  assert(text.includes('OFFLINE-REFERENCE'));
  assert(text.includes('Lead · 10 mg/kg on a dry-matter basis.'));
  assert(text.includes('Arsenic · 5 mg/kg.'));
  assert(text.includes(sourceBase + register.flowerSupplyReview.report));
  const reportLink = page.getByRole('link', {name:'R82 source review ↗',exact:true});
  assert.equal(await reportLink.evaluate(link => link.href), sourceBase + register.flowerSupplyReview.report);
  await page.getByRole('button',{name:'Review progress',exact:true}).click();
  await page.getByRole('button',{name:'Open ginger and turmeric in recipe 13.1'}).click();
  await page.getByLabel('Form of turmeric supplied').selectOption('whole');
  await page.getByLabel('Supplier document or lot reference for turmeric (optional)').fill('OFFLINE-HALDI');
  await page.getByLabel('Form of ginger supplied').selectOption('fresh');
  const spiceDownload = page.waitForEvent('download');
  await page.locator('#briefBtn').click();
  const spiceText = fs.readFileSync(await (await spiceDownload).path(),'utf8');
  assert(spiceText.includes('OFFLINE-HALDI') && spiceText.includes('Arsenic · 0.1 mg/kg'));
  assert(!spiceText.includes('Arsenic · 5 mg/kg') && !spiceText.includes('OFFLINE-REFERENCE'));
  assert(spiceText.includes(sourceBase + register.rhizomeSpiceReview.report));
  await page.getByLabel('Form of ginger supplied').selectOption('paste');
  await page.getByLabel('Supplier document or lot reference for ginger (optional)').fill('OFFLINE-GINGER-PASTE');
  await page.locator('#paste-solids-basis').selectOption('stated');
  await page.locator('#paste-solids-result').fill('2.95');
  const pasteText = await readProductBrief(page);
  assert(pasteText.includes('OFFLINE-GINGER-PASTE') && pasteText.includes('OFFLINE-HALDI'));
  assert(pasteText.includes('Reported 2.95 · Salt-free, % (m/m) · Below this minimum'));
  assert(pasteText.includes('Awaiting a result') && pasteText.includes(sourceBase + register.gingerPasteReview.report));
  assert.equal(await page.locator('.ginger-paste-check').getByRole('link',{name:'Ginger-paste source review ↗'}).evaluate(a=>a.href),
   sourceBase + register.gingerPasteReview.report);
  await page.getByRole('button',{name:'Review progress',exact:true}).click();
  await page.getByLabel('Choose a product standard').selectOption('12-12-6-fruits-vegetable-sauces');
  await page.getByRole('button',{name:'Open product standard'}).click();
  const sauce=page.locator('.culinary-composition');
  await sauce.locator('#paste-lot').fill('OFFLINE-FRUIT-SAUCE');
  await sauce.locator('#paste-acidity-basis').selectOption('stated');
  await sauce.locator('#paste-acidity-result').fill('1.19');
  await sauce.locator('.culinary-fill summary').click();
  await sauce.locator('#fill-pack').selectOption('rigid');
  await sauce.locator('#fill-product').fill('270');
  await sauce.locator('#fill-capacity').fill('300');
  const sauceBrief=await readProductBrief(page);
  assert(sauceBrief.includes('OFFLINE-FRUIT-SAUCE') && sauceBrief.includes('Reported 1.19 · % as acetic acid · Below this minimum'));
  assert(sauceBrief.includes('90.0% · Meets this minimum') && sauceBrief.includes(sourceBase+register.culinarySauceReview.report));
  assert(!sauceBrief.includes('OFFLINE-GINGER-PASTE') && !sauceBrief.includes('OFFLINE-HALDI'));
  const named = register.tomatoSoybeanReview, soybean = named.products[1];
  await page.locator('#productSearch').fill('soy sauce');
  await page.locator('#productList [data-id="'+soybean.id+'"]').click();
  assert.equal(await sauce.getAttribute('data-product'),soybean.id);
  await sauce.locator('#paste-lot').fill('OFFLINE-SOY-429');
  for (const [key,value] of [['solids','15.0'],['acidity','0.6'],['nitrogen','0.99']]) {
   await sauce.locator('#paste-'+key+'-basis').selectOption('stated');
   await sauce.locator('#paste-'+key+'-result').fill(value);
  }
  await sauce.locator('.culinary-fill summary').click();
  await sauce.locator('#fill-pack').selectOption('flexible');
  const soybeanBrief = await readProductBrief(page);
  assert(soybeanBrief.includes('OFFLINE-SOY-429') && soybeanBrief.includes('FSSAI 2.3.29(2)'));
  assert(soybeanBrief.includes('Reported 0.99 · % (m/m) as nitrogen · Below this minimum'));
  assert(soybeanBrief.includes('Container type · Flexible pack') && soybeanBrief.includes('FSSAI 2.3.29(3)'));
  assert(soybeanBrief.includes(soybean.amendment.url+'#page=24') && soybeanBrief.includes(sourceBase+named.report));
  assert(!soybeanBrief.includes('OFFLINE-FRUIT-SAUCE') && !soybeanBrief.includes('2024 draft'));
  const concentrate = register.tomatoConcentrateReview;
  await page.locator('#productSearch').fill('tomato paste');
  await page.locator('#productList [data-id="'+concentrate.id+'"]').click();
  await page.getByLabel('Product declared on the label or specification').selectOption('paste');
  await sauce.locator('#paste-lot').fill('OFFLINE-PASTE-189');
  await sauce.locator('#paste-solids-basis').selectOption('stated');
  await sauce.locator('#paste-solids-result').fill('24.9');
  await sauce.locator('.culinary-fill summary').click();
  await sauce.locator('#fill-pack').selectOption('flexible');
  const concentrateBrief = await readProductBrief(page);
  assert(concentrateBrief.includes('Declared product · Tomato paste') && concentrateBrief.includes('OFFLINE-PASTE-189'));
  assert(concentrateBrief.includes('FSSAI 2.3.14(2), row 2') && concentrateBrief.includes('minimum 25.0%'));
  assert(concentrateBrief.includes('Reported 24.9 · Finished product, % (w/w) · Below this minimum'));
  assert(concentrateBrief.includes('Container type · Flexible pack') && concentrateBrief.includes(sourceBase+concentrate.report));
  assert(concentrateBrief.includes(concentrate.method.url+'#page=9') && !concentrateBrief.includes('OFFLINE-SOY-429'));
  const juice=register.tomatoJuiceReview;
  await page.locator('#productSearch').fill('tomato juice');
  await page.locator('#productList [data-id="'+juice.id+'"]').click();
  const juicePanel=page.locator('.tomato-juice');
  await juicePanel.locator('#juice-lot').fill('OFFLINE-JUICE-7');
  await juicePanel.locator('#juice-solids-basis').selectOption('stated');
  await juicePanel.locator('#juice-solids-result').fill('5.0');
  await juicePanel.locator('#juice-ph-basis').selectOption('stated');
  await juicePanel.locator('#juice-ph-result').fill('4.6');
  await juicePanel.locator('.juice-packaging summary').click();
  await juicePanel.getByLabel('Container material').selectOption('glass');
  await juicePanel.locator('#juice-capacity-basis').selectOption('stated');
  await juicePanel.locator('#juice-capacity').fill('300');
  await juicePanel.locator('#juice-volume').fill('252');
  const juiceBrief=await readProductBrief(page);
  assert(juiceBrief.includes('OFFLINE-JUICE-7') && juiceBrief.includes('Reported 4.6 · Measured pH · Above this maximum'));
  assert(juiceBrief.includes('Reported 5.0 · Salt-excluded, % by weight · Meets this minimum'));
  assert(juiceBrief.includes('Minimum juice volume · 252 mL') && juiceBrief.includes('90.0% · Meets this minimum'));
  assert(juiceBrief.includes(juice.amendment.url+'#page=11') && juiceBrief.includes(sourceBase+juice.report));
  assert(!juiceBrief.includes('OFFLINE-PASTE-189') && !juiceBrief.includes('Can headspace · maximum'));
  const canned=register.cannedTomatoReview;
  await page.locator('#productSearch').fill('tinned tomatoes');
  await page.locator('#productList [data-id="'+canned.id+'"]').click();
  const ct=page.locator('.canned-tomatoes');
  await ct.locator('#ct-lot').fill('OFFLINE-CAN-186');
  await ct.locator('#ct-pack').selectOption('can');
  await ct.locator('#ct-drained').fill('224');await ct.locator('#ct-net').fill('400');
  await ct.locator('#ct-style').selectOption('whole');await ct.locator('#ct-peel-state').selectOption('peeled');
  await ct.locator('#ct-medium').selectOption('juice');
  await ct.locator('#ct-firming').selectOption('yes');
  await ct.locator('#ct-calcium-basis').selectOption('stated');
  await ct.locator('#ct-calcium-result').fill('0.060');
  const cannedBrief=await readProductBrief(page);
  for (const line of ['OFFLINE-CAN-186','Tomato style · Whole','Drained tomato solids · 224 g','Actual net contents · 400 g',
    '56.0% · Meets this minimum','Total calcium ions · maximum 0.045%','Reported 0.060 · Total calcium-ion content, % · Above this maximum',
    canned.sources.amendment.url+'#page=9',canned.sources.method.url+'#page=5',sourceBase+canned.report]) assert(cannedBrief.includes(line),line);
  assert(!cannedBrief.includes('OFFLINE-JUICE-7') && !cannedBrief.includes('Soluble-solids method'));
  const thermal=register.thermalPackReview,[fruitPack,vegPack]=thermal.products;
  await page.locator('#productSearch').fill('baked beans in sauce');
  await page.locator('#productList [data-id="'+vegPack.id+'"]').click();
  const tp=page.locator('.thermal-packs'),measure=key=>tp.locator('#tp-'+key);
  await measure('lot').fill('OFFLINE-BEANS-185');
  await measure('style').selectOption('sauce');
  await measure('net').fill('400');await measure('drained').fill('100');
  const beansBrief=await readProductBrief(page);
  for (const t of ['OFFLINE-BEANS-185','Current focused reviews: R90, R66','FSSAI 2.3.3(1)(i)(c)',
   'Minimum drained solids · 100 g','25.0% · Meets this minimum',sourceBase+thermal.report,vegPack.amendment.url+'#page=19']) assert(beansBrief.includes(t),t);
  await page.locator('#productSearch').fill('canned cherries');
  await page.locator('#productList [data-id="'+fruitPack.id+'"]').click();
  await measure('lot').fill('OFFLINE-CHERRIES-146');await measure('style').selectOption('liquid');
  await measure('fruit').selectOption('cherries');await measure('stem').selectOption('removed');
  await measure('net').fill('400');await measure('drained').fill('195');
  await tp.getByText('Container fill',{exact:true}).click();
  await measure('container').selectOption('rigid');await measure('water-basis').selectOption('stated');
  await measure('capacity').fill('300');await measure('volume').fill('270');
  const cherriesBrief=await readProductBrief(page);
  for (const t of ['OFFLINE-CHERRIES-146','Stems removed before the drained weight was determined','48.75% · Below this minimum',
    '90.0% · Meets this minimum','Minimum occupied volume · 270 mL',fruitPack.amendment.url+'#page=29',sourceBase+thermal.report]) assert(cherriesBrief.includes(t),t);
  assert(!cherriesBrief.includes('OFFLINE-BEANS-185') && !cherriesBrief.includes('OFFLINE-CAN-186'));
  const cocktail=register.fruitCocktailReview;
  await page.locator('#productSearch').fill('fruit cocktail');
  await page.locator('#productList [data-id="'+cocktail.id+'"]').click();
  const fc=page.locator('.fruit-cocktail'),cf=key=>fc.locator('#fc-'+key);
  await cf('lot').fill('OFFLINE-COCKTAIL-147');
  await cf('drained-basis').selectOption('stated');await cf('drained-capacity').fill('500');await cf('drained-actual').fill('240');
  await fc.getByText('Container fill',{exact:true}).click();
  await cf('fill-basis').selectOption('stated');await cf('fill-capacity').fill('500');await cf('fill-actual').fill('450');
  await fc.getByText('Packing medium and label',{exact:true}).click();
  await cf('medium').selectOption('sugarBlend');await cf('brix-basis').selectOption('stated');await cf('brix').fill('18');
  await fc.getByText('Canned tropical fruit salad defects',{exact:true}).click();
  await cf('identity').selectOption('tropical');await cf('peel-basis').selectOption('stated');await cf('peel').fill('6.5');
  const cocktailBrief=await readProductBrief(page);
  for (const s of ['OFFLINE-COCKTAIL-147','Current focused reviews: R91, R66','48.0% · Below this minimum','Shortfall · 10 g',
    '90.0% · Meets this minimum','Reported liquid strength · 18 °Brix','Packing-medium declaration · Heavy syrup',
    '6.5 cm² per 500 g of total contents, averaged','Within this maximum',sourceBase+cocktail.report,cocktail.sources.chapter.url+'#page=4'])
   assert(cocktailBrief.includes(s),s);
  assert(!cocktailBrief.includes('OFFLINE-CHERRIES-146'));
  const meals=register.vegetableMealReview,[curry,soup]=meals.products;
  await page.locator('#productSearch').fill('canned tomato soup');
  await page.locator('#productList [data-id="'+soup.id+'"]').click();
  const vm=page.locator('.vegetable-meals'),mf=key=>vm.locator('#vm-'+key);
  await mf('lot').fill('OFFLINE-SOUP-421');await mf('identity').selectOption('tomato');
  await mf('solids-basis').selectOption('stated');await mf('solids').fill('6.0');
  await vm.getByText('Rigid-container fill',{exact:true}).click();
  await mf('pack').selectOption('flexible');
  const soupLot=await readProductBrief(page);
  for(const t of ['OFFLINE-SOUP-421','Finished soup total soluble solids · 6.0% by mass','Minimum 7.0% total soluble solids by mass.',
   'Below this minimum','outside the 137-product queue',sourceBase+meals.report]) assert(soupLot.includes(t),t);
  await page.locator('#productSearch').fill('curried vegetables');
  await page.locator('#productList [data-id="'+curry.id+'"]').click();
  await mf('lot').fill('OFFLINE-CURRY-187');await mf('identity').selectOption('ready');await mf('pack').selectOption('rigid');
  await mf('water-basis').selectOption('stated');await mf('capacity').fill('400');await mf('volume').fill('360');
  const curryLot=await readProductBrief(page);
  for(const t of ['OFFLINE-CURRY-187','Current focused reviews: R92, R67','Minimum occupied volume · 360 mL','90.0% · Meets this minimum',
    meals.sources.gazette.url+'#page=53',sourceBase+meals.report]) assert(curryLot.includes(t),t);
  assert(!curryLot.includes('OFFLINE-SOUP-421') && !curryLot.includes('Minimum 7.0%'));
  assert.deepEqual(errors, []);
 } finally {
  await context.close();
 }
}

async function testJuniperSpice(page, review, base, artifacts) {
 const scope = page.locator('.juniper-scope');
 const rawRows = scope.locator('.juniper-raw-entry');
 assert.equal(await scope.count(), 0);
 await page.locator('#lajadiIngredient').selectOption('hribera');
 assert.equal(await scope.count(), 0);
 await page.locator('#lajadiMaterial').selectOption('named');
 assert.equal(await page.locator('#juniperSupply').inputValue(), '');
 assert.equal(await rawRows.count(), 0);
 for (const supply of ['industrial', 'unknown', 'culinary']) {
  await page.locator('#juniperSupply').selectOption(supply);
  assert.equal(await rawRows.count(), supply === 'culinary' ? 4 : 0);
 }
 assert.deepEqual(await rawRows.locator('th').allTextContents(), review.rawRows.map(row => row.name));
 for (const [i, row] of review.rawRows.entries()) {
  assert.match(await rawRows.nth(i).innerText(), new RegExp(row.maximum + ' ' + row.unit));
  assert.equal(await rawRows.nth(i).locator('a').getAttribute('href'), review.sources.gazette.url + '#page=' + row.pdfPage);
 }
 assert.equal(await page.locator('.lajadi-reference-entry').count(), 5);
 assert(!/volatile oil/i.test(await page.locator('#lajadiReference').textContent()));
 await scope.locator('#juniperQuality summary').click();
 const values = scope.locator('#juniperStyleResult');
 assert.equal(await values.locator('table').count(), 0);
 for (const style of review.styleOptions) {
  await scope.locator('#juniperStyle').selectOption(style.id);
  const cell = label => values.locator('tr').filter({has: page.getByRole('rowheader', {name: label, exact: true})}).getByRole('cell');
  assert.equal(await cell('Moisture').innerText(), 'Maximum ' + style.moistureMax + ' % w/w');
  assert.equal(await cell('Volatile oil').innerText(), 'Minimum 0.5 mL/100 g · dry basis');
  assert.equal(await cell('Live insects').innerText(), 'Maximum 0 count/100 g');
  if (style.physicalStyle === 'cut') assert.equal(await cell('Other factors').innerText(), 'Blank in the source table');
  if (style.physicalStyle === 'ground') assert.equal(await values.getByRole('cell', {name:'N/A · no evaluated value', exact:true}).count(), 7);
 }
 for (const width of [320, 390, 1440]) {
  await page.setViewportSize({width, height:900});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Juniper layout at ' + width);
  if (width !== 320) await scope.screenshot({path:path.join(artifacts, 'juniper-spice-' + width + '.png'),
   style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await scope.locator('#juniperStyle').selectOption('');
 assert.equal(await values.locator('table').count(), 0);
 await scope.locator('#juniperStyle').selectOption('wholeNatural');
 await scope.locator('#juniperSupply').selectOption('unknown');
 assert.equal(await scope.locator('#juniperStyle').count(), 0);
 await scope.locator('#juniperSupply').selectOption('culinary');
 assert.equal(await scope.locator('#juniperStyle').inputValue(), '');
 await page.locator('#lajadiMaterial').selectOption('extract');
 assert.equal(await scope.count(), 0);
 await page.locator('#lajadiMaterial').selectOption('named');
 assert.equal(await scope.locator('#juniperSupply').inputValue(), '');
 await page.locator('#lajadiIngredient').selectOption('chandana');
 await page.locator('#lajadiMaterial').selectOption('named');
 assert.equal(await scope.count(), 0);
 await page.locator('#lajadiIngredient').selectOption('hribera');
 await page.locator('#lajadiMaterial').selectOption('named');
 await scope.locator('#juniperSupply').selectOption('culinary');
 await page.evaluate(() => PMSV_HELPER_TEST.selectProduct('purified-vending-water'));
 assert.equal(await scope.count(), 0);
 await page.evaluate(id => PMSV_HELPER_TEST.selectProduct(id), review.recipeProductId);
 assert.equal(await page.locator('#lajadiIngredient').inputValue(), '');
 assert.equal(await scope.count(), 0);
 const report = await page.request.get(base + review.report);
 assert.equal(report.status(), 200);
 assert.match(await report.text(), /33 of 46/);
}

let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/fssai-helper/';
 const launch={headless:true,args:['--no-sandbox']};
 if(process.env.PMSV_BROWSER_EXECUTABLE)launch.executablePath=process.env.PMSV_BROWSER_EXECUTABLE;
 browser=await chromium.launch(launch);fs.mkdirSync(artifacts,{recursive:true});
 const page=await browser.newPage({acceptDownloads:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('Browser page error:',e.message);});
 await page.goto(base,{waitUntil:'networkidle'});
 assert.equal(await page.evaluate(()=>PMSV_HELPER_TEST.getCatalogue().length),533);
 assert.equal(await page.locator('#focusedTotal').textContent(),'137');
 assert.equal(await page.locator('#remainingFocusedTotal').textContent(),'0');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 assert.equal(await page.locator('#reviewResults article').count(),137);
 const priorityCrop=await page.evaluate(()=>PMSV_REVIEW_REGISTER.cropArticleReview.priorityNamed);
 await page.locator('#reviewFilter').selectOption('named22');assert.equal(await page.locator('#reviewResults article').count(),priorityCrop);
 await page.locator('#reviewFilter').selectOption('pestNamed');assert.equal(await page.locator('#reviewResults article').count(),await page.evaluate(()=>PMSV_REVIEW_REGISTER.firstSourceReview.priorityPesticideMapped));
 await page.locator('#reviewFilter').selectOption('vetDirect');assert.equal(await page.locator('#reviewResults article').count(),await page.evaluate(()=>PMSV_REVIEW_REGISTER.veterinaryReview.priorityDirect));
 await page.locator('#reviewFilter').selectOption('metals11');assert.equal(await page.locator('#reviewResults article').count(),await page.evaluate(()=>PMSV_REVIEW_REGISTER.metalPanelReview.priorityOutcomes));
 await page.locator('#reviewFilter').selectOption('other22');assert.equal(await page.locator('#reviewResults article').count(),137-priorityCrop);
 await page.locator('#reviewFilter').selectOption('remaining');
 assert.equal(await page.locator('#reviewResults article').count(),0);
 const download=page.waitForEvent('download');await page.locator('#exportReviewJSON').click();
 const file=await download;const data=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
 assert.equal(data.records.length,137,'Export must retain all records while display is filtered.');
 assert.equal(data.legalProductApprovals,0);assert.equal(data.sourceVerificationRequiresLotReport,false);
 await page.locator('#reviewFilter').selectOption('focused');assert.equal(await page.locator('#reviewResults article').count(),137);
 await page.locator('#reviewSearch').fill('2.3.13');assert.equal(await page.locator('#reviewResults article').count(),1);
 await page.locator('[data-review-product]').click();
 assert.equal(await page.locator('#finder').isVisible(),true);
 assert.match(await page.locator('#productDetail').textContent(),/R68/);
 assert.match(await page.locator('#productDetail').textContent(),/Wider CTR article decision: OPEN/);
 await page.evaluate(()=>PMSV_HELPER_TEST.selectProduct('102-102-1-14-6-sugandhit-ksheera-aroma-infused-milk'));
 assert.match(await page.locator('#productDetail').textContent(),/R69/);
 assert.match(await page.locator('#productDetail').textContent(),/discrepancy is confirmed visually, not resolved/);
 assert.match(await page.locator('#currencyWatch').textContent(),/2028-07-01/);
 assert.match(await page.locator('#gazetteReviewSummary').textContent(),/382 metal entries and 27 crop-contaminant entries/);
 assert.equal(data.originalGazetteReview.futureChanges.length,9,'Full export must include all future source changes.');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#gazetteReviewSummary summary').click();
 assert.equal(await page.locator('#gazetteReviewSummary li').count(),9);
 assert.match(await page.locator('#gazetteReviewSummary').textContent(),/not been activated/);
 const sourceReport=await page.request.get(base+data.originalGazetteReview.report);
 assert.equal(sourceReport.status(),200);
 assert.match(await sourceReport.text(),/382 metal-table entries and 27 crop-contaminant entries/);
 assert.match(await page.locator('#residueReviewSummary').textContent(),/1,098 pesticide entries and 358 veterinary entries/);
 assert.equal(data.residueGazetteReview.findings.length,8,'Export must retain residue-source findings.');
 await page.locator('#residueReviewSummary summary').click();
 assert.equal(await page.locator('#residueReviewSummary li').count(),8);
 const residueReport=await page.request.get(base+data.residueGazetteReview.report);
 assert.equal(residueReport.status(),200);
 assert.match(await residueReport.text(),/137 product-specific CTR decisions remain open/);
 assert.match(await page.locator('#toxinReviewSummary').textContent(),/37 toxin-limit or sampling-plan rows and 119 histamine species entries/);
 assert.equal(data.toxinGazetteReview.findings.length,6);
 assert.equal(data.toxinGazetteReview.histaminePlans,11);
 assert.equal(data.toxinGazetteReview.seafoodNoteIds.length,24);
 await page.locator('#toxinReviewSummary summary').click();
 assert.equal(await page.locator('#toxinReviewSummary li').count(),6);
 const toxinReport=await page.request.get(base+data.toxinGazetteReview.report);
 assert.equal(toxinReport.status(),200);
 assert.match(await toxinReport.text(),/All 137 product-specific CTR decisions remain open/);
 for(const id of data.toxinGazetteReview.seafoodNoteIds){
  await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),id);
  assert.equal(await page.locator('#productDetail .toxin-product-note').count(),1);
  assert.match(await page.locator('#productDetail .toxin-product-note').textContent(),/listed fish species/);
 }
 const fibreId=data.fibreClaimsReview.productId;
 assert.equal(data.fibreClaimsReview.thresholdRows.length,6);
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openFibreReference').click();
 assert.match(await page.locator('.fibre-product-note').textContent(),/FPSFA 2\.11\.8 itself/);
 assert.equal(await page.locator('.fibre-product-note tbody tr').count(),3);
 await page.locator('.fibre-product-note summary').click();
 const form=page.locator('#fibreReferenceForm');
 await form.getByRole('button').click();
 assert.match(await form.getByRole('status').textContent(),/Select a basis/);
 await page.locator('#fibreBasis').selectOption('g_per_100g_solids');
 await page.locator('#fibreClaim').selectOption('high');
 await page.locator('#fibreAmount').fill('4');await form.getByRole('button').click();
 assert.match(await form.getByRole('status').textContent(),/Below the selected numerical minimum \(6 g\)/);
 await page.locator('#fibreAmount').fill('6');
 assert.match(await form.getByRole('status').textContent(),/Values changed/);
 await form.getByRole('button').click();assert.match(await form.getByRole('status').textContent(),/Meets the selected numerical minimum/);
 assert.match(await form.getByRole('status').textContent(),/no label approval/);
 await page.locator('#fibreBasis').selectOption('g_per_100ml_liquids');
 assert.match(await form.getByRole('status').textContent(),/Values changed/);
 await page.locator('#fibreAmount').fill('3');await form.getByRole('button').click();
 assert.match(await form.getByRole('status').textContent(),/minimum \(3 g\)/);
 await page.locator('#fibreAmount').fill('-1');await form.getByRole('button').click();assert.match(await form.getByRole('status').textContent(),/non-negative/);
 await page.locator('#fibreAmount').fill('');await form.getByRole('button').click();assert.match(await form.getByRole('status').textContent(),/Select a basis/);
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Fibre reference overflows at '+width);
  if(width!==320)await page.locator('.fibre-product-note').screenshot({path:path.join(artifacts,'fibre-reference-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
 }
 const fibreReport=await page.request.get(base+data.fibreClaimsReview.report);assert.equal(fibreReport.status(),200);
 assert.match(await fibreReport.text(),/All 137 product-specific CTR decisions remain open/);
 const water=data.waterSourceReview;
 assert.equal(water.records.length,5);assert.equal(water.draftReplacement.autoApply,false);
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openVendingWater').click();
 assert.match(await page.locator('.water-product-note').textContent(),/draft text/);
 assert.equal(await page.locator('#waterEvidenceForm').count(),0);
 for(const note of water.records.filter(x=>x.use==='ingredient')){
  await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),note.id);
  assert.equal(await page.locator('.water-product-note').count(),1);
  assert.match(await page.locator('.water-product-note').textContent(),new RegExp('Recipe '+note.recipeNumber.replace('.','\\.')));
  if(note.recipeTitleMethodHold)assert.match(await page.locator('.water-product-note').textContent(),/discrepancy remains open/);
 }
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openIngredientWater').click();
 await page.locator('.water-product-note details:has(#waterEvidenceForm) > summary').click();
 const waterForm=page.locator('#waterEvidenceForm');
 await waterForm.getByRole('button').click();assert.match(await waterForm.getByRole('status').textContent(),/Identify the supplier/);
 await page.locator('#waterSupplier').selectOption('municipal');await waterForm.getByRole('button').click();
 assert.match(await waterForm.getByRole('status').textContent(),/commercial-use water bills/);
 await page.locator('#waterSupplier').selectOption('private');
 assert.match(await waterForm.getByRole('status').textContent(),/Supply changed/);
 await waterForm.getByRole('button').click();assert.match(await waterForm.getByRole('status').textContent(),/no more than one year old/);
 assert.match(await waterForm.getByRole('status').textContent(),/financial year.*six months/);
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Water reference overflows at '+width);
  if(width!==320)await page.locator('.water-product-note').screenshot({path:path.join(artifacts,'water-evidence-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.locator('#waterSupplier').selectOption('mixed');await waterForm.getByRole('button').click();
 assert.match(await waterForm.getByRole('status').textContent(),/no documentation concession is inferred/);
 await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),fibreId);
 assert.equal(await page.locator('.water-product-note').count(),0,'Water aid must not leak to unrelated products');
 await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),water.records[1].id);
 assert.equal(await page.locator('#waterSupplier').inputValue(),'','Prior supplier must not carry into a reopened product');
 const waterReport=await page.request.get(base+water.report);assert.equal(waterReport.status(),200);
 assert.match(await waterReport.text(),/All 137 product-specific CTR decisions remain open/);
 assert.equal(data.waterStandardReview.rows.length,74,'Full filtered export retains all water-standard entries');
 await page.locator('.water-standard-reference > summary').click();
 assert.equal(await page.locator('#waterReferenceRows .water-reference-entry').count(),74);
 await page.locator('#waterReferenceGroup').selectOption('5');
 assert.equal(await page.locator('#waterReferenceRows .water-reference-entry').count(),18);
 assert.match(await page.locator('#waterReferenceRows').textContent(),/µg\/L/);
 await page.locator('#waterReferenceSearch').fill('uranium');
 assert.match(await page.locator('#waterReferenceCount').textContent(),/0 of 74/);
 assert.match(await page.locator('#waterReferenceRows').textContent(),/No source entries match/);
 await page.locator('#waterReferenceGroup').selectOption('all');
 assert.equal(await page.locator('#waterReferenceRows .water-reference-entry').count(),1);
 assert.match(await page.locator('#waterReferenceRows').textContent(),/0\.03/);
 assert.match(await page.locator('#waterReferenceRows').textContent(),/No relaxation/);
 assert.equal(await page.locator('#waterReferenceRows a').count(),3);
 await page.locator('#waterReferenceRows details summary').click();
 assert.equal(await page.locator('#waterReferenceRows details').getAttribute('open'),'','Source details must stay open after leaving the search input');
 assert.equal(await page.locator('#waterReferenceRows a').first().isVisible(),true);
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Water source reference overflows at '+width);
  if(width!==320)await page.locator('.water-standard-reference').screenshot({path:path.join(artifacts,'water-standard-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.locator('#waterReferenceSearch').fill('');
 await page.locator('#waterReferenceGroup').selectOption('6');
 assert.equal(await page.locator('#waterReferenceRows .water-reference-entry').count(),5);
 assert.match(await page.locator('#waterReferenceRows').textContent(),/100 mL/);
 await page.locator('#waterReferenceGroup').selectOption('clauses');
 assert.equal(await page.locator('#waterReferenceRows .water-reference-entry').count(),3);
 assert.match(await page.locator('#waterReferenceRows').textContent(),/10 L/);
 const waterStandardReport=await page.request.get(base+data.waterStandardReview.report);assert.equal(waterStandardReport.status(),200);
 assert.match(await waterStandardReport.text(),/All 137 product-specific CTR decisions remain open/);

 const asafoetida=data.asafoetidaReview;
 assert.equal(asafoetida.rows.length,11,'Filtered full export retains all purity rows');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openAsafoetida').click();
 assert.equal(await page.locator('#asafoetidaGrade').inputValue(),'');
 assert.equal(await page.locator('.asafoetida-reference-table').count(),0);
 for(const [grade,count,extract] of [['hing',4,'Minimum 12%'],['hingra',4,'Minimum 50%'],['compounded',3,'Minimum 5%']]){
  await page.locator('#asafoetidaGrade').selectOption(grade);
  assert.equal(await page.locator('.asafoetida-reference-table tbody tr').count(),count);
  assert.match(await page.locator('.asafoetida-reference-table').textContent(),new RegExp(extract));
  assert.match(await page.locator('#asafoetidaGradeStatus').textContent(),/no product approval/);
 }
 assert.match(await page.locator('#asafoetidaGradeReference').textContent(),/Do not copy the 1%/);
 assert(!await page.locator('.asafoetida-reference-table').textContent().then(t=>t.includes('Starch')));
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Asafoetida reference overflows at '+width);
  if(width!==320)await page.locator('.asafoetida-product-note').screenshot({path:path.join(artifacts,'asafoetida-reference-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openHinguRecipe').click();
 assert.equal(await page.locator('#asafoetidaGrade').inputValue(),'','Grade must reset on switching products');
 assert.match(await page.locator('.asafoetida-product-note').textContent(),/oleoresin gum/);
 assert.equal(await page.locator('.water-product-note').count(),1,'Khichdi retains its water evidence');
 await page.locator('#asafoetidaGrade').selectOption('hing');
 await page.locator('#asafoetidaGrade').selectOption('');
 assert.equal(await page.locator('.asafoetida-reference-table').count(),0,'Clearing grade removes old values');
 await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),fibreId);
 assert.equal(await page.locator('.asafoetida-product-note').count(),0,'Purity references must not leak to unrelated products');
 const asafoetidaReport=await page.request.get(base+asafoetida.report);assert.equal(asafoetidaReport.status(),200);
 assert.match(await asafoetidaReport.text(),/All 137 product-specific CTR decisions remain open/);
 const camphor=data.camphorReview;
 assert.equal(camphor.rows.length,5,'Full export retains all camphor entries');
 assert.equal(camphor.rows[1].minimum,null,'Export must not silently parse optical rotation');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openCamphorIngredient').click();
 assert.equal(await page.locator('#camphorMaterial').inputValue(),'');
 assert.match(await page.locator('.camphor-product-note').textContent(),/2008/);
 const camphorChoices=[['cinnamomum',/source lead, not approval/],['ocimum',/does not authorize/],['synthetic',/does not establish equivalence/],['unknown',/Obtain the actual/]];
 for(const [choice,message] of camphorChoices){await page.locator('#camphorMaterial').selectOption(choice);assert.match(await page.locator('#camphorScopeResult').textContent(),message);}
 await page.locator('#camphorMaterial').selectOption('');assert.match(await page.locator('#camphorScopeResult').textContent(),/Select a material/);
 await page.locator('.camphor-source-entries > summary').click();
 assert.equal(await page.locator('.camphor-reference-entry').count(),5);
 assert.match(await page.locator('.camphor-source-entries').textContent(),/\+41° \+43° \(as printed\)/);
 assert.equal(await page.locator('.camphor-product-note input[type=number]').count(),0);
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Camphor reference overflows at '+width);
  if(width!==320)await page.locator('.camphor-product-note').screenshot({path:path.join(artifacts,'camphor-reference-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openCamphorMethodHold').click();
 assert.equal(await page.locator('#camphorMaterial').inputValue(),'');
 assert.match(await page.locator('#camphorScopeResult').textContent(),/remains on hold/);
 for(const [choice] of camphorChoices){await page.locator('#camphorMaterial').selectOption(choice);assert.match(await page.locator('#camphorScopeResult').textContent(),/remains on hold/);}
 assert.match(await page.locator('#productDetail').textContent(),/discrepancy is confirmed visually, not resolved/);
 await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),camphor.records[0].id);
 assert.equal(await page.locator('#camphorMaterial').inputValue(),'','Prior material must not carry across recipes');
 await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),asafoetida.productId);
 assert.equal(await page.locator('.camphor-product-note').count(),0,'Camphor note must not leak to unrelated products');
 const camphorReport=await page.request.get(base+camphor.report);assert.equal(camphorReport.status(),200);
 assert.match(await camphorReport.text(),/All 137 product-specific CTR decisions remain open/);
 await testHingu(page, data, base, artifacts);
 await testRecipeFlowers(page, data, base, artifacts);
 await testRhizomeSpices(page, data, base, artifacts);
 await testGingerPaste(page, data, base, artifacts);
 await testCulinarySauces(page, data, base, artifacts);
 await testNamedSauces(page, data, base, artifacts);
 await testTomatoConcentrates(page, data, base, artifacts);
 await testTomatoJuice(page, data, base, artifacts);
 await testCannedTomatoes(page, data, base, artifacts);
 await testThermalPacks(page, data, base, artifacts);
 await testFruitCocktail(page, data, base, artifacts);
 await testVegetableMeals(page, data, base, artifacts);
 await testCatalogueWorksheets(page,true);
 await testPortableHelper(browser, data);
 const lajadi=data.lajadiBotanicalReview;
 assert.equal(lajadi.rows.length,17,'Full filtered export retains all botanical references');
 await page.getByRole('button',{name:'Review progress',exact:true}).click();
 await page.locator('#openLajadiBotanicals').click();
 assert.equal(await page.locator('.water-product-note').count(),1,'Existing water review remains alongside botanical references');
 assert.equal(await page.locator('#lajadiIngredient').inputValue(),'');assert.equal(await page.locator('#lajadiMaterial').isDisabled(),true);
 assert.equal(await page.locator('.lajadi-reference-entry').count(),0);
 for(const [id,count] of [['hribera',5],['chandana',6],['ushira',6]]){
  await page.locator('#lajadiIngredient').selectOption(id);
  assert.equal(await page.locator('#lajadiMaterial').inputValue(),'','Changing ingredient clears prior material choice');
  assert.equal(await page.locator('#lajadiMaterial').isDisabled(),false);
  await page.locator('.lajadi-source-entries summary').click();
  assert.equal(await page.locator('.lajadi-reference-entry').count(),count);
  for(const [form,message] of [['named',/Candidate source only/],['other',/different species or plant part/],['extract',/does not authorize/],['unknown',/does not authenticate/]]){
   await page.locator('#lajadiMaterial').selectOption(form);assert.match(await page.locator('#lajadiScopeResult').textContent(),message);
   assert.equal(await page.locator('.lajadi-source-entries').evaluate(el=>el.open),true,'Material change must preserve open source table');
  }
 }
 assert.match(await page.locator('#lajadiReference').textContent(),/zizaniodes/);assert.match(await page.locator('#lajadiReference').textContent(),/zizanioides/);
 assert.match(await page.locator('#lajadiReference').textContent(),/Minimum 1% v\/w/);
 await page.locator('#lajadiMaterial').selectOption('named');
 assert.equal(await page.locator('.lajadi-product-note input[type=number]').count(),0);
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Botanical reference overflow at '+width);
  if(width!==320)await page.locator('.lajadi-product-note').screenshot({path:path.join(artifacts,'lajadi-reference-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.locator('#lajadiIngredient').selectOption('');assert.equal(await page.locator('#lajadiMaterial').isDisabled(),true);
 assert.equal(await page.locator('.lajadi-reference-entry').count(),0,'Clearing ingredient removes prior references');
 await page.locator('#lajadiIngredient').selectOption('hribera');await page.locator('#lajadiMaterial').selectOption('named');
 await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),asafoetida.productId);assert.equal(await page.locator('.lajadi-product-note').count(),0);
 await page.evaluate(id=>PMSV_HELPER_TEST.selectProduct(id),lajadi.recipeProductId);assert.equal(await page.locator('#lajadiIngredient').inputValue(),'');
 assert.equal(await page.locator('#lajadiMaterial').inputValue(),'');
 const lajadiReport=await page.request.get(base+lajadi.report);assert.equal(lajadiReport.status(),200);assert.match(await lajadiReport.text(),/All 137 product-specific CTR decisions remain open/);
 const juniper = data.juniperSpiceReview;
 assert.equal(juniper.rawRows.length, 4);
 assert.equal(juniper.coverage.remainingInstances.length, 13);
 assert.deepEqual(juniper.rawRows.map(row => row.maximum), [10, 5, 30, 15]);
 await testJuniperSpice(page, juniper, base, artifacts);
 const rendered=await page.evaluate(()=>{
  let total=0;for(const row of PMSV_HELPER_TEST.getCatalogue()){
   if(!PMSV_HELPER_TEST.selectProduct(row.id))throw Error('Product did not open: '+row.id);
   if(!document.getElementById('productDetail').textContent.includes('NOT A COMPLIANCE APPROVAL'))throw Error('Missing status: '+row.id);
   total++;
  }return total;
 });assert.equal(rendered,533);
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  for(const view of ['overview','finder','verification','cases','methods','sources']){
   await page.evaluate(name=>PMSV_HELPER_TEST.setView(name),view);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,view+' overflows at '+width);
  }
  await page.evaluate(()=>PMSV_HELPER_TEST.setView('verification'));
  await page.screenshot({path:path.join(artifacts,'review-'+width+'.png'),fullPage:false});
  // Sticky page navigation can overlay the middle of a tall element-only capture.
  // Keep normal viewport screenshots above; hide navigation only for this crop.
  if(width===390||width===1440)await page.locator('#gazetteReviewSummary').screenshot({path:path.join(artifacts,'original-gazette-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
  if(width===390||width===1440)await page.locator('#residueReviewSummary').screenshot({path:path.join(artifacts,'residue-sources-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
  if(width===390||width===1440)await page.locator('#toxinReviewSummary').screenshot({path:path.join(artifacts,'toxin-sources-'+width+'.png'),style:'header, .navtabs { visibility: hidden !important; }'});
 }
 await page.goto(base+'#%E0%A4%A',{waitUntil:'networkidle'});
 await page.locator('#overview').waitFor({state:'visible'});
 assert.equal(await page.locator('#overview').isVisible(),true,'Malformed hash must not break startup');
 assert.equal(await page.evaluate(()=>PMSV_HELPER_TEST.getCatalogue().length),533);
 for(const fixture of ['missing','duplicate']){
  const damaged=await browser.newPage();
  await damaged.route('**/full-catalogue-533.js*',route=>fixture==='missing'?route.abort():route.fulfill({contentType:'text/javascript',body:'window.PMSV_CATALOGUE=Array.from({length:533},()=>({id:"duplicate",product:"Duplicate"}));'}));
  await damaged.goto(base+'#finder',{waitUntil:'networkidle'});
  assert.equal(await damaged.evaluate(()=>PMSV_HELPER_TEST.getCatalogue().length),0);
  assert.equal(await damaged.locator('#downloadCatalogue').isDisabled(),true);
  assert.equal(await damaged.locator('#exportReviewJSON').isDisabled(),true);
  assert.equal(await damaged.locator('#productTotal').textContent(),'0');
  assert.match(await damaged.locator('#finder [role="alert"]').textContent(),/unavailable|duplicated/);
  await damaged.close();
 }
 assert.deepEqual(errors,[]);
 const result={batchSiteWorksheets:533,batchSiteAndQrTested:true,smallPackPlacementTested:true,smallPackWorksheets:533,ingredientOrderWorksheets:533,ingredientOrderAndRequestsTested:true,rdRecipeRequestCopyAndCsvTested:true,ingredientPercentageWorksheets:533,artworkChecksAndExportsTested:true,ethyleneOxideReportsTested:true,ethyleneOxideSampleProducts:36,spiceDecisionProducts:36,multiResultReportsTested:true,pesticideWorksheets:533,pesticideGazetteRows:1098,pesticideTeaDirections:11,pesticideIngredientBoundariesAndExportTested:true,fullMetalPanelProducts:533,metalGazetteRows:382,metalHeadingsPerProduct:11,metalResultBoundariesTested:true,fpc18AndCanningVerified:true,datedPulseFloursVerified:true,cropScopeProducts:533,cropTableRows:45,cropAnalytes:12,cropArticleAndIngredientDecisionsTested:true,decemberSaffroleBoundaryTested:true,metalTableProducts:533,confectioneryMetalHeadings:11,ingredientAndPackDecisionsTested:true,broadContaminantProducts:533,infantLiquidAndPowderTested:true,allProductWorksheetsRendered:533,sourceEditionComparisonTested:true,allProductOfflineRegisterExported:true,passed:true,catalogueRowsRendered:533,reviewCases:137,focused:137,remaining:0,originalGazetteMetalRows:382,originalGazetteCropRows:27,futureChangesVisibleAndExported:9,sourceReportReachable:true,residuePesticideRows:1098,residueVeterinaryRows:358,residueFindingsVisibleAndExported:8,residueReportReachable:true,widths:[320,390,1440],views:6,partialCatalogueRejected:true,duplicateCatalogueRejected:true,malformedHashHandled:true,fullFilteredExport:137,pageErrors:errors,nativeAndroidTested:false};
 Object.assign(result,{fibreThresholds:6,fibreArithmeticFormTested:true,fibreSourceConflictOpen:true,toxinLimitOrPlanRows:37,histamineSpeciesEntries:119,toxinFindingsVisibleAndExported:6,seafoodProductNotes:24,toxinReportReachable:true});
 Object.assign(result,{waterStandardReferenceRows:74,waterStandardSearchAndGroupTested:true,waterAmendmentsReconciled:4,waterSourceNotes:5,recipeWaterMappings:4,waterDocumentFormTested:true,waterDraftInactive:true,waterGapsClosed:0,waterReportReachable:true});
 Object.assign(result,{asafoetidaPurityRows:11,asafoetidaGradesTested:3,asafoetidaDefaultGrade:null,hinguSubstitutionOpen:true,asafoetidaProductResetAndScopeTested:true});
 Object.assign(result,{camphorSourceEntries:5,camphorSourceYear:2008,camphorRecipeNotes:2,camphorMaterialChoicesTested:4,camphorOpticalLiteralPreserved:true,camphorRecipeHoldPreserved:true,camphorScopeResetTested:true});
 Object.assign(result,{hinguRawReferences:4,hinguGradesTested:3,hinguLabReferences:6,hinguScopeResetsVerified:true,
  ayurvedaIngredientsWithCandidate:35,ayurvedaIngredientsWithoutCandidate:11,ayurvedaCandidateLinks:data.ayurvedaIngredientCoverage.candidateLinks});
 Object.assign(result,{flowerIngredientEntries:5,flowerRecipePages:2,flowerMetalCandidates:2,flowerMaterialResets:true,flowerProductBriefs:2,flowerSupplierScenarios:25,flowerSupplyBriefExportTested:true,flowerSupplyRegisterIsolationTested:true,portableHelperOfflineBriefTested:true,rhizomeProductsTested:4,rhizomeSupplierFormsTested:6,rhizomeOfflineBriefTested:true});
 Object.assign(result,{culinarySourceRows:4,culinaryCatalogueProducts:5,rigidFillBoundaryTested:true,culinaryOfflineBriefTested:true});
 Object.assign(result,{thermalPackRowsTested:7,thermalCherryPreparationTested:true,thermalPackOfflineLots:2});
 Object.assign(result,{fruitCocktailOfflineTested:true,fruitCocktailBrixBands:8,fruitCocktailDefects:3,fruitCocktailMassAndVolume:true});
 Object.assign(result,{vegetableMealOfflineLots:2,vegetableSoupSolidsTested:true,vegetableMealRigidFillTested:true,culinaryPickerProducts:await page.locator('#culinary-product option').count()});
 Object.assign(result,{cannedTomatoDrainedWeightTested:true,cannedTomatoStyleAndCalciumTested:true,cannedTomatoOfflineExportTested:true});
 Object.assign(result,{tomatoJuiceLabChecks:7,tomatoJuiceCanChecks:2,tomatoJuiceGlassFillTested:true,tomatoJuiceOfflineBriefTested:true});
 Object.assign(result,{tomatoConcentrateForms:2,declaredTomatoFormResetTested:true,concentrateReportingBasisTested:true,tomatoConcentrateOfflineBriefTested:true});
 Object.assign(result,{namedSauceArticles:2,soybeanNitrogenTested:true,namedSauceOfflineBriefTested:true,filteredProductLinkTested:true});
 Object.assign(result,{gingerPasteCriteriaTested:2,gingerPasteRecipeAndCatalogueTested:true,gingerPasteOfflineBriefTested:true});
 Object.assign(result,{juniperRawReferences:4,juniperSuppliedStyles:4,juniperScopeResetsVerified:true,juniperBlankNaZeroVerified:true});
 Object.assign(result,{lajadiBotanicalEntries:17,lajadiIngredientsTested:3,lajadiFormBranchesTested:12,lajadiMethodBasesPreserved:true,lajadiWaterNotePreserved:true,lajadiScopeResetTested:true,lajadiSourceSpellingsPreserved:true});
 fs.writeFileSync(path.join(artifacts,'results.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
