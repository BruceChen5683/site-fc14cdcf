// Run after npm run build with Playwright and Chromium installed:
// node scripts/check-loop-export.cjs [export directory]
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(process.argv[2] || 'dist');
const origin = 'http://localhost:48362';
const tool = 'main form[data-capability="loop"][data-operation="tool-spec"][data-tool="loop"]';
const action = 'button[type="submit"][data-jtbd-action="loop"]';

async function check(browser, viewport, javaScriptEnabled) {
  const page = await browser.newPage({viewport, javaScriptEnabled});
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(origin + '/**', route => {
    const {pathname} = new URL(route.request().url());
    const file = path.join(root, pathname === '/' ? 'index.html' : pathname);
    return route.fulfill({path:file}).catch(() => route.fulfill({status:404}));
  });
  await page.goto(origin, {waitUntil:'load', timeout:15000});
  const form = page.locator(tool);
  assert.ok(await form.locator('[data-tool-output=loop]').isVisible());
  console.log('load ms', await page.evaluate(() => performance.now()));
  const submit = form.locator(action);
  // Without JS the browser parses the export itself. Script strings and
  // inert template content cannot satisfy document selectors or visibility.
  assert.equal(await page.locator('main form').count(), 1);
  assert.equal(await form.count(), 1);
  assert.equal(await form.getAttribute('data-state'), 'idle');
  for (const id of ['amount','base','first','to0','second','to1','third']) {
    const tag = /^(base|to)/.test(id) ? 'select' : 'input';
    const field = form.locator(`${tag}[data-tool-input="${id}"]`);
    assert.ok(await field.isVisible(), id);
    assert.ok(await field.evaluate(el => el.labels.length || el.getAttribute('aria-label')), id);
  }
  assert.ok(await submit.isEnabled() && await submit.isVisible());
  assert.match(await submit.innerText(), /计算闭环账单/);
  assert.ok(await submit.evaluate(button => {
    const options = button.form.querySelector('details');
    return !options.open && (button.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING);
  }));
  const box = await submit.boundingBox();
  console.log(viewport.width, javaScriptEnabled ? 'interactive' : 'static', 'submit bottom', box.y + box.height);
  if (javaScriptEnabled) {
    const output = page.locator(`${tool}[data-state="success"] [data-tool-output="loop"]`);
    for (const [id,value] of Object.entries({amount:'100',first:'0.9',second:'8',third:'0.135'})) {
      await form.locator('#'+id).fill(value);
    }
    await submit.click();
    assert.match(await output.innerText(), /原币净差 -2\.80 USD[\s\S]*-2\.80%[\s\S]*97\.20 USD/);
    const third = form.locator('#third');
    await third.fill('0.14');
    await third.press('Enter');
    assert.match(await output.innerText(), /原币净差 \+0\.80 USD/);
    await third.fill('0');
    await submit.click();
    await page.locator(`${tool}[data-state="error"] #third[aria-invalid="true"]`).waitFor();
    assert.match(await form.locator('#third-error').innerText(), /大于零/);
    await form.getByRole('button',{name:/历史参考价重算/}).click();
    assert.match(await output.innerText(), /原币净差 -10\.00 EUR/);
    await page.context().grantPermissions(['clipboard-read','clipboard-write'],{origin});
    await output.locator('[data-shipsite-export="text"]').click();
    await form.getByText('已复制',{exact:false}).first().waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /原币净差 -10\.00 EUR[\s\S]*161\.201478743/);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
      for (const js of [false,true]) await check(browser,viewport,js);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
