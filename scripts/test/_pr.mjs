import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT=4157
const server=spawn('npx',['vite','preview','--port',String(PORT),'--strictPort'],{cwd:process.cwd()})
const stop=()=>{try{server.kill('SIGKILL')}catch{}}; process.on('exit',stop)
for(let i=0;;i++){try{await fetch(`http://localhost:${PORT}/`);break}catch{if(i>60)throw new Error('no server');await new Promise(r=>setTimeout(r,500))}}
const b=await chromium.launch(); const page=await b.newPage({viewport:{width:1500,height:950},colorScheme:'light'})
await page.goto(`http://localhost:${PORT}/`,{waitUntil:'domcontentloaded'})
await page.evaluate(()=>{const set=(k,v)=>localStorage.setItem(`dni_${k}`,JSON.stringify(v)); localStorage.setItem('dni_theme','dark')
  const fields=[['E3',33],['C3',27],['E1',33],['C1',27]]; const beds=[]
  for(const [f,rows] of fields) for(let r=1;r<=rows;r++) beds.push({id:`${f}-${String(r).padStart(2,'0')}`,name:`${f}-${String(r).padStart(2,'0')}`,field:f,fieldName:f,row:r,level:0,type:'Ground',status:'Active',shade:'Single'})
  set('beds',beds); set('fields',fields.map(([n,rows])=>({id:n,name:n,fieldName:n,rows,postLines:9,shadehouse:'SH-0001'})))
  const day=(k)=>new Date(Date.now()-k*86400000).toISOString().slice(0,10)
  set('plantings',beds.filter((_,i)=>i%3!==0).map((b,i)=>({id:`p${i}`,bed:b.id,plant:'Pothos / Golden',date:day(40),qty:4000,season:'2026-S2',position:'Whole bed',purpose:'Production'})))})
await page.goto(`http://localhost:${PORT}/`,{waitUntil:'networkidle'}); await page.waitForTimeout(2500)
await page.getByRole('button',{name:'Infrastructure',exact:true}).first().click(); await page.waitForTimeout(1600)
const a = await page.evaluate(()=>{const o=[]
  document.querySelectorAll('.main-content span, .main-content p, .main-content div').forEach(el=>{
    if((el.textContent||'').trim()!=='67%'||el.children.length) return
    o.push({cls:String(el.className), color:getComputedStyle(el).color, inline:el.getAttribute('style')||''})})
  return o})
console.log('67% =>', JSON.stringify(a))
await b.close(); stop()
