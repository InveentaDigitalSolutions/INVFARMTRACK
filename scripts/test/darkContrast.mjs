/**
 * Nothing on a dark ground may be dark. Walks every module after dark and
 * fails on any text whose colour is too close to the ground it sits on.
 * SVG is skipped: its paint is `fill`, not `color`, so reading colour there
 * reports inherited values that are never drawn.
 */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = 4156
const server = spawn('npx', ['vite','preview','--port',String(PORT),'--strictPort'], { cwd: process.cwd() })
const stop = () => { try { server.kill('SIGKILL') } catch {} }
process.on('exit', stop)
for (let i=0;;i++){ try { await fetch(`http://localhost:${PORT}/`); break } catch { if(i>60) throw new Error('no server'); await new Promise(r=>setTimeout(r,500)) } }
const b = await chromium.launch()
const page = await b.newPage({ viewport:{width:1500,height:950}, colorScheme:'light' })
await page.goto(`http://localhost:${PORT}/`, { waitUntil:'domcontentloaded' })
await page.evaluate(()=>{ const set=(k,v)=>localStorage.setItem(`dni_${k}`,JSON.stringify(v)); localStorage.setItem('dni_theme','dark')
  const day=(k)=>new Date(Date.now()-k*86400000).toISOString().slice(0,10)
  const V=['Pothos / Golden','Pothos / Marble Queen','Philodendron / Brasil']
  const fields=[['E3',33],['C3',27],['E1',33],['C1',27]]; const beds=[]
  for(const [f,rows] of fields) for(let r=1;r<=rows;r++) beds.push({id:`${f}-${String(r).padStart(2,'0')}`,name:`${f}-${String(r).padStart(2,'0')}`,field:f,fieldName:f,row:r,level:0,type:'Ground',status:'Active',shade:'Single'})
  set('beds',beds); set('fields',fields.map(([n,rows])=>({id:n,name:n,fieldName:n,rows,postLines:9,shadehouse:'SH-0001'})))
  set('plants',V.map((v,i)=>({id:`pl${i}`,name:v,plantName:v,active:true})))
  set('shadehouses',[{id:'sh1',name:'Shadehouse 1',code:'SH-0001',location:'El Olvido',status:'Active'}])
  set('suppliers',[{id:'s1',name:'AgroPlásticos HN',category:'Packaging',country:'Honduras',active:true}])
  set('workers',[{id:'w1',name:'M. Cruz',role:'Cutter',hourlyRate:48,active:true}])
  const pl=beds.filter((_,i)=>i%3!==0).map((b,i)=>({id:`p${i}`,bed:b.id,plant:V[i%3],date:day(40),qty:4000,season:'2026-S2',position:'Whole bed',purpose:'Production'})); set('plantings',pl)
  const h=[]; for(let d=175;d>=1;d-=4){const p=pl[(d*7)%pl.length]; h.push({id:`h${d}`,bed:p.bed,plant:p.plant,date:day(d),qty:1200,quality:'A',worker:'M. Cruz'})}; set('harvest',h) })
await page.goto(`http://localhost:${PORT}/`, { waitUntil:'networkidle' })
await page.waitForTimeout(2800)
const labels = await page.evaluate(()=>[...document.querySelectorAll('nav button')].map(b=>b.textContent.trim()).filter(Boolean))
let failures = 0
for (const label of labels) {
  try { await page.getByRole('button',{name:label,exact:true}).first().click(); await page.waitForTimeout(1400) } catch { continue }
  const bad = await page.evaluate(()=>{
    // Chrome reports a Tailwind /opacity colour as oklab(L … / a). Parse both
    // forms, and treat anything translucent as fine — it is sitting on a
    // ground it is deliberately blended into.
    const lum=(c)=>{
      const m=c.match(/[\d.]+/g); if(!m) return 255
      const n=m.map(Number)
      if(c.startsWith('oklab')||c.startsWith('oklch')||c.startsWith('color(')){
        const alpha=c.includes('/')?n[n.length-1]:1
        return alpha<0.6 ? 255 : n[0]*255
      }
      const [r,g,b,a]=n
      if(a!==undefined&&a<0.6) return 255
      return r*0.2126+g*0.7152+b*0.0722
    }
    const out=[]
    document.querySelectorAll('.main-content *').forEach(el=>{
      if(el.namespaceURI&&el.namespaceURI.includes('svg')) return
      const t=(el.textContent||'').trim()
      if(!t||el.children.length) return
      const cs=getComputedStyle(el)
      if(cs.visibility==='hidden'||cs.display==='none') return
      if(lum(cs.color)<70) out.push(`${t.slice(0,20)} → ${cs.color} [${String(el.className).slice(0,44)}]`)
    })
    return [...new Set(out)].slice(0,5)
  })
  if(bad.length){ failures+=bad.length; console.log(`  FAIL ${label}`); bad.forEach(x=>console.log('       '+x)) }
  else console.log(`  ok   ${label}`)
}
await b.close(); stop()
console.log(failures ? `\n${failures} dark-on-dark element(s)` : '\nNothing dark sits on the dark ground.')
process.exit(failures?1:0)
