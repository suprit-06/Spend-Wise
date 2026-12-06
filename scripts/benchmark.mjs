import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
const oldDir = process.env.SPENDWISE_BASELINE;
if (!oldDir) throw new Error('Set SPENDWISE_BASELINE to a built baseline checkout.');
const vite = resolve('node_modules/vite/bin/vite.js');
const starts = [[oldDir,4177],[process.cwd(),4178]].map(([cwd,port])=>spawn(process.execPath,[vite,'preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd,stdio:'ignore'}));
let browser;
try {
  for (const port of [4177,4178]) { let ready=false; for(let n=0;n<100;n++){try { await fetch(`http://127.0.0.1:${port}/`); ready=true; break; } catch { await new Promise(r=>setTimeout(r,100)); }} if(!ready) throw new Error(`Server ${port} failed`); }
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const results=[];
  for(const [label,port] of [['baseline',4177],['updated',4178]]) for(const count of [0,100,1000,5000,10000]) {
    const context=await browser.newContext(); const page=await context.newPage();
    const cdp=await context.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.evaluate(count=>{
      localStorage.setItem('spendwise_accounts',JSON.stringify([{id:'bench',name:'Benchmark',email:'bench@example.com',salt:'s',passwordHash:'h'}]));
      sessionStorage.setItem('spendwise_session','bench');
      localStorage.setItem('spendwise_bench_transactions',JSON.stringify(Array.from({length:count},(_,i)=>({id:String(i),title:`Transaction ${i}`,category:'Food',date:'2026-01-01',type:'expense',amount:10}))));
    },count);
    const samples=[]; let nodes=0;
    for(let i=0;i<5;i++) { const t=performance.now(); await page.goto(`http://127.0.0.1:${port}/transactions`,{waitUntil:'load'}); await page.locator('h1').filter({hasText:'Transactions'}).waitFor(); await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))); samples.push(performance.now()-t); nodes=await page.locator('*').count(); }
    samples.sort((a,b)=>a-b); results.push({version:label,records:count,medianMs:Math.round(samples[2]),domElements:nodes,samplesMs:samples.map(Math.round)}); await context.close();
  }
  console.log(JSON.stringify(results,null,2));
} finally { if(browser) await browser.close(); for(const p of starts) p.kill(); }
