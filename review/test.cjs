const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1366,height:850}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8764/',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#markers button',{timeout:20000});
 await page.getByText('Pendant',{exact:false}).click();
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('video')).every(v=>v.readyState>=2&&Math.abs(v.currentTime-5)<.05));
 await page.screenshot({path:process.env.USERPROFILE+'/Unreal Projects/Culpeper/Saved/Review/panel.png'});
 await page.click('#wipe');await page.click('#before');
 await page.waitForFunction(()=>document.querySelector('#render').readyState>=2);
 await page.click('#after');await page.click('#play');
 await page.waitForFunction(()=>document.querySelector('#render').currentTime>5.4);
 await page.click('#play');await page.click('#next');
 assert.equal(await page.locator('#markers button').count(),10);
 assert.equal((await page.request.post('http://127.0.0.1:8764/action',{data:{op:'match'}})).status(),403);
 assert.deepEqual(errors,[]);
 console.log(await page.locator('aside').innerText());
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
