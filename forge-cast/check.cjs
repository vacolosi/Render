const {chromium}=require('playwright-core'),{pathToFileURL}=require('url')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=d3d11']})
try{
const p=await browser.newPage({viewport:{width:1340,height:1050}})
p.setDefaultTimeout(240000);let n=0,errors=[]
p.on('pageerror',e=>{errors.push(e);if(n++<10)console.log(e.stack.slice(0,360))});p.on('console',m=>{if(['error','warning'].includes(m.type())&&n++<10)console.log(m.text().slice(0,240))})
console.log('opening',Date.now());await p.goto(pathToFileURL(process.env.TESTFILE||'Culpeper-Cast.html').href)
await p.waitForFunction(()=>document.getElementById('loading').hidden);console.log('loaded',Date.now())
let file=process.env.SAVED||'Culpeper-Cast.world.json'
 const id=JSON.parse(require('fs').readFileSync(file,'utf8')).nodes[0].id
 await p.setInputFiles('#project',file)
 await p.waitForFunction(id=>document.querySelector('[data-id="'+id+'"]')&&document.getElementById('loading').hidden,id)
 console.log("Imported saved room",id,await p.locator('#count').textContent())
 await p.addStyleTag({content:'#view{width:405px!important;height:720px!important;flex:none;align-self:center}#tip,#badge{display:none!important}'})
await p.waitForTimeout(800)
await p.screenshot({path:'ui.jpg'})
for(let i of [21,21.5,39.6,40.7,12,26,32]){
await p.locator('#scrub').evaluate((e,f)=>{e.value=f;e.dispatchEvent(new Event('input'))},i/40.84)
await p.waitForTimeout(600)
await p.locator('#view').screenshot({path:'gv'+i+'.jpg',quality:95})
}
if(errors.length)throw errors[0];}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})







