/** Repeatable local lab measurement. Run against a production build, never Next dev. */
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback
const base = option('--url', 'http://localhost:3201').replace(/\/$/, '')
const output = option('--output', '.local/quality/performance.json')
const browser = await chromium.launch()
const results = []
try {
  for (const route of ['/', '/shop', '/shop/rose']) {
    const context = await browser.newContext({ viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1 })
    const page = await context.newPage()
    await page.addInitScript(() => {
      window.__lab = { lcp:0, cls:0, tbt:0 }
      new PerformanceObserver(list => { for (const e of list.getEntries()) { window.__lab.lcp = e.startTime; window.__lab.lcpTarget = {tag:e.element?.tagName,className:e.element?.getAttribute('class'),url:e.url} } }).observe({type:'largest-contentful-paint',buffered:true})
      new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__lab.cls += e.value }).observe({type:'layout-shift',buffered:true})
      new PerformanceObserver(list => { for (const e of list.getEntries()) window.__lab.tbt += Math.max(0,e.duration-50) }).observe({type:'longtask',buffered:true})
    })
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', {cacheDisabled:true})
    await cdp.send('Network.emulateNetworkConditions', {offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750})
    await cdp.send('Emulation.setCPUThrottlingRate', {rate:4})
    let bytes=0
    cdp.on('Network.loadingFinished', data => { bytes += data.encodedDataLength })
    const response = await page.goto(base+route, {waitUntil:'load',timeout:90000})
    await page.waitForTimeout(3000)
    const metrics = await page.evaluate(() => ({...window.__lab,ttfb:performance.getEntriesByType('navigation')[0].responseStart,slowResources:performance.getEntriesByType('resource').sort((a,b)=>b.duration-a.duration).slice(0,5).map(r=>({url:r.name,type:r.initiatorType,start:r.startTime,duration:r.duration})),brokenImages:[...document.images].filter(i => i.complete && i.naturalWidth===0).map(i=>i.getAttribute('src'))}))
    results.push({route,status:response.status(),...metrics,bytes})
    await context.close()
  }
} finally { await browser.close() }
const budgets = { lcp:4000,cls:0.1,tbt:600,bytes:2500000 }
const failures = results.flatMap(result => [
  ...Object.entries(budgets).filter(([key,max])=>result[key]>max).map(([key,max])=>`${result.route}: ${key} ${Math.round(result[key]*100)/100} > ${max}`),
  ...(result.status!==200?[`${result.route}: HTTP ${result.status}`]:[]),
  ...(result.brokenImages.length?[`${result.route}: broken images`]:[]),
])
const report = {timestamp:new Date().toISOString(),base,environment:'Chromium, 390×844, cold cache, 4× CPU slowdown, 1.6 Mbps / 150 ms latency; local lab, not field performance',budgets,results,failures}
await mkdir(dirname(output),{recursive:true})
await writeFile(output,JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report,null,2))
if (failures.length) process.exitCode=1
