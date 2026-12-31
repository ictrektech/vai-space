const {chromium,webkit}=require('playwright')
const fs=require('fs'),assert=require('node:assert/strict')
const root='ictrek.app/src/spaces/com.ictrek.vai.workspace/'
;(async()=>{
 const browser=process.env.VAI_WEBKIT?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
 const page=await browser.newPage({viewport:{width:1400,height:840}})
 page.setDefaultTimeout(4500)
 const errors=[]
 if(process.env.VAI_SLOW_RELAY){
   page.setDefaultTimeout(20000)
   await page.addInitScript(()=>{
     if(window===window.top)return
     let api
     const ready=Date.now()+7100
     Object.defineProperty(window,'vosPlatform',{get:()=>Date.now()>=ready?api:undefined,set:value=>{api=value}})
   })
 }
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('https://**/*',r=>r.fulfill({contentType:'text/html',body:r.request().isNavigationRequest()&&r.request().frame()!==page.mainFrame()&&new URL(r.request().url()).pathname==='/'?
   `<body><iframe src="/app/com.ictrek.vai-space/"></iframe><script>
   window.vosPlatform={getState:async()=>({user:{sub:parent.testUser}}),apps:{
     list:async()=>parent.rows,attachIframe(f,t){
       parent.count++
       const d=document.createElement('div')
       d.setAttribute('role','dialog')
       d.innerHTML='<dl><dd>'+t.appId+'</dd></dl><button onclick="this.parentNode.remove()">Confirm</button>'
       document.body.append(d)
       return Object.assign(()=>{d.remove();parent.count--},{status:'attached'})
     }}}
   </script></body>`:'<html><body style="margin:0"><div id="app" style="height:100vh"></div></body></html>'}))
 await page.route('**/api/**',async r=>{
   const path=new URL(r.request().url()).pathname
   if(path.endsWith('/completions')){
     assert.equal(r.request().postDataJSON().stream,true)
     const chunks=[{reasoning_content:'hidden'},{content:'Mock '},{content:'answer\n\n| App | State |\n|---|---|\n| **PGV** | `ok` |\n\n- Safe\n- [bad](javascript:alert(1))\n\n<img src=x onerror=alert(2)>\n\n```js\nconst n=1\n```'}]
     const body=chunks.map(delta=>'data: '+JSON.stringify({choices:[{delta}]})+'\r\n\r\n').join('')+'data: [DONE]\n\n'
     return r.fulfill({contentType:'text/event-stream',body})
   }
   const data=path.endsWith('/models')?{models:['local','ocr'].map(qualified=>({qualified,kind:'chat',endpoints:['chat_completions'],upstream_kind:'local'}))}:
     path.endsWith('/jobs')&&agent?[{job_id:'job-linked',status:'succeeded'}]:
     path.endsWith('/tasks')?{data:{items:agent?[{task_id:'task-linked-123456789',app_id:'com.ictrek.image-studio',app_task_id:'job-linked',status:'succeeded'}]:[]}}:path.endsWith('/nodes')||path.endsWith('/knowledge-bases')?{data:[]}:
     path.endsWith('/files')?{files:[]}:path.includes('/files/')?{name:path.split('/').pop(),size:r.request().postDataBuffer().length}:[]
   await r.fulfill({json:data})
 })
 await page.route('**/studio-api/call',r=>r.fulfill({json:{result:{state:{transcripts:[{id:'sample',name:'Test transcript'}]},text:'Test passage'}}}))
 await page.route('**/v1000/app/routes',async r=>r.fulfill({json:{data:{apps:[{app_id:'com.ictrek.vai-space',pinned:await page.evaluate(()=>window.testUser==='one')}]}}}))
 await page.route('**/v1000/app/list?*',r=>r.fulfill({json:{data:{total:1,data:new URL(r.request().url()).searchParams.get('page')==='0'?[{app_id:'com.ictrek.pgv',version:'1.0'}]:[]}}}))
 await page.route('**/v1000/app-store/catalog/list_apps?*',r=>r.fulfill({json:{data:{total:1,items:[{app_id:'com.ictrek.pgv',upgradable:true,caps_compatible:true,latest_version:'1.1'}]}}}))
 const agent=process.argv.includes('--agent')
 await page.goto('https://workspace.test/'+(agent?'?agent':''))
 await page.addStyleTag({path:root+'style.css'})
 await page.evaluate(async ([code,icon,seal])=>{
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   const {default:space}=await import(url)
   const app=(name,i)=>({appId:'com.ictrek.'+name,name,icon,pages:['main','guide'].slice(0,i?1:2).map(id=>({pageId:id,embed:true,title:name+' '+id,iframeSrc:'/app/'+name+'/'+id}))})
   window.rows=['pgv','v-scheduler','hybrag','OpenChamber','v-voice','image-studio','v-office','ZCode'].map(app)
   if(location.search==='?agent'){
     rows.push({appId:'com.ictrek.vivibot',name:'ViviBot',icon,pages:[{pageId:'vivibot',embed:true,title:'ViviBot',iframeSrc:'/app/com.ictrek.vivibot/'}]})
     rows.push({...app('ai-album',1),name:'AI相册'})
     rows[3].appId='com.ictrek.openchamber'
     rows[3].pages[0].iframeSrc='/app/com.ictrek.openchamber/'
   }
   rows.push({appId:'empty',pages:[]},app('vai-space',0),{appId:'bad',name:'bad',pages:[{pageId:'x',embed:true,iframeSrc:'https://example.org'}]})
   const store=new Map(),handlers={}
   let path='',change
   window.testUser='one';window.count=0;window.fire=(event,v)=>handlers[event](v)
   window.instance=space.mount({container:document.querySelector('#app'),host:{locale:'zh-CN',theme:'light'},initialState:{user:{sub:'one'}},
    route:{get:()=>({path}),onChange:f=>{change=f;return ()=>{}},push:async v=>change({path:path=v}),replace:async v=>change({path:path=v})},
    assets:{url:name=>name==='companion.png'?seal:icon},storage:{get:k=>store.get(k),set:(k,v)=>store.set(k,v)},
    events:{subscribe:(name,fn)=>{handlers[name]=fn;return ()=>delete handlers[name]}},
    setInterval:setInterval.bind(window),clearInterval:clearInterval.bind(window),setTimeout:setTimeout.bind(window),clearTimeout:clearTimeout.bind(window),on:(t,k,f)=>{t.addEventListener(k,f);return ()=>t.removeEventListener(k,f)},
    platform:{auth:{getAccessToken:async()=>'fixture'},apps:{list:async()=>rows,attachIframe(){window.count++;return ()=>window.count--}}}})
 },[require('child_process').execFileSync('python3',['-B','ictrek.app/scripts/entry.py'],{encoding:'utf8'}),'data:image/png;base64,'+fs.readFileSync(root+'icon.png','base64'),'data:image/png;base64,'+fs.readFileSync(root+'companion.png','base64')])
 const n=sel=>page.locator(sel==='iframe'?'.surface iframe':sel).count()
 const click=async sel=>{
  await page.locator(sel).first().click()
  if(sel==='.launch'||sel==='.chooser button:not(.active)'){
   await page.locator('.auth-host[open]').waitFor()
   assert.equal(await page.locator('.auth-host iframe').getAttribute('src'),await page.evaluate(()=>window.testUser==='one')?'/#/app/com.ictrek.vai-space/workspace':'/#/app/app-drawer/com.ictrek.vai-space/workspace')
   await page.frameLocator('.auth-host iframe').getByText('Confirm').click()
   await page.locator('.auth-host[open]').waitFor({state:'hidden'})
  }
 }
 await page.locator('.desk .task').first().waitFor()
 if(agent){
   assert.notEqual(await page.locator('.lead h1').textContent(),'ViviBot')
   await page.route('**/app/com.ictrek.vivibot/',r=>r.fulfill({contentType:'text/html',body:`<textarea></textarea><script>
     frameElement.addEventListener('vai:bot-open',e=>{e.preventDefault();window.ref=e.detail.task;document.querySelector('textarea').value=e.detail.text})
     frameElement.dispatchEvent(new Event('vai:bot-ready'))
   </script>`}))
   await page.fill('.desk textarea','Keep this draft')
   await click('.bot-transfer')
   if(process.env.VAI_SLOW_RELAY){
     await page.locator('.auth-host[open]').waitFor()
     assert.equal(await page.locator('.auth-host iframe').getAttribute('src'),'/#/app/com.ictrek.vai-space/workspace')
     console.log('PASS slow relay keeps the original authorization route')
   }
   await page.frameLocator('.auth-host iframe').getByText('Confirm').click()
   await page.locator('.surface:visible iframe[src$="/app/com.ictrek.vivibot/"]').waitFor()
   assert.equal(await n('aside .bot-entry[aria-expanded=true]'),1)
   assert.equal(await n('aside .windowrow'),0)
   const dock=page.frameLocator('.bot-dock iframe').locator('textarea')
   await page.waitForFunction(()=>document.querySelector('.bot-dock iframe').contentDocument.querySelector('textarea')?.value==='Keep this draft')
   assert.equal(await page.inputValue('.desk textarea'),'Keep this draft')
   await click('.bot-heading button')
   await click('aside .bot-entry')
   assert.equal(await n('.surface iframe[src$="/app/com.ictrek.vivibot/"]'),1)
   assert.equal(await dock.inputValue(),'Keep this draft')
   await click('.bot-heading button')
   await page.fill('.desk textarea','')
   const seal=page.locator('.seal-pet')
   await seal.waitFor()
   await page.locator('.desk .task').filter({hasText:'Test transcript'}).first().dragTo(seal)
   await page.waitForFunction(()=>document.querySelector('.bot-dock iframe').contentWindow.ref?.id==='sample')
   await click('.bot-heading button')
   assert.equal(await dock.inputValue(),'')
   await seal.evaluate(b=>{
     const dt=new DataTransfer()
     dt.items.add(new File(['one'],'one.md',{type:'text/markdown'}))
     dt.items.add(new File(['two'],'two.csv',{type:'text/csv'}))
     b.dispatchEvent(new DragEvent('drop',{dataTransfer:dt}))
   })
   await dock.waitFor()
   assert.equal(await dock.inputValue(),'one.md\none\n\ntwo.csv\ntwo')
   await click('.bot-heading button')
   await seal.click()
   assert.equal(await n('.bot-dock:visible'),1)
   await click('.bot-heading button')
   await page.getByText('任务中心',{exact:true}).first().click()
   const search=page.getByPlaceholder('搜索任务、应用或 ID')
   await search.fill('123456789')
   const linked=page.locator('.tasks .task')
   await linked.first().waitFor()
   assert.equal(await linked.count(),1)
   await seal.click()
   const frame=page.locator('.bot-dock iframe')
   await frame.waitFor()
   await frame.contentFrame().locator('textarea').focus()
   const grip=await linked.first().locator('.bot-grip').boundingBox()
   const dockBox=await frame.boundingBox()
   await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2)
   await page.mouse.down()
   await page.evaluate(()=>{document.activeElement.blur();window.dispatchEvent(new Event('focus'))})
   await page.mouse.move(dockBox.x+dockBox.width/2,dockBox.y+dockBox.height/2,{steps:18})
   await page.mouse.up()
   assert.equal(await n('.bot-dock.receiving'),0)
   await page.waitForFunction(()=>document.querySelector('.bot-dock iframe').contentWindow.ref?.id==='task-linked-123456789')
   await frame.evaluate(el=>{el.contentWindow.ref=null})
   // A quick Safari release can arrive before the first pointermove.
   await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2)
   await page.mouse.down()
   await linked.first().evaluate((node,box)=>{
     node.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,isPrimary:true,button:0,clientX:box.x+box.width/2,clientY:box.y+box.height/2}))
   },dockBox)
   await page.mouse.up()
   await page.waitForFunction(()=>document.querySelector('.bot-dock iframe').contentWindow.ref?.id==='task-linked-123456789')
   await click('.bot-heading button')
   await search.fill('job-linked')
   assert.match(await linked.first().innerText(),/123456789/)
   await search.fill('')
   await page.getByText('工作台',{exact:true}).first().click()
   console.log('PASS seal task drag, multi-file drop, persistent draft and click')
   await page.getByText('文件传递',{exact:true}).first().click()
   const fileSearch=page.getByPlaceholder('搜索文件')
   let respond
   const pending=new Promise(resolve=>respond=resolve)
   const pattern='**/com.ictrek.v-office/api/v1/files'
   await page.route(pattern,async r=>{
     await pending
     await r.fulfill({json:{files:[{name:'late.md',size:12},{name:'other.md',size:13}]}})
   })
   const requested=page.waitForRequest(pattern)
   await click('button[title="刷新数据"]')
   await requested
   await fileSearch.fill('late')
   respond()
   await page.locator('.line').filter({hasText:'late.md'}).waitFor()
   assert.equal(await page.locator('.line').count(),1)
   assert.equal(await fileSearch.inputValue(),'late')
   await page.unroute(pattern)
   // An app unknown at build time can expose a file collection.
   await page.route('**/api/com.ictrek.pgv/openapi.json',r=>r.fulfill({json:{openapi:'3.1.0',paths:{
     '/specimens':{get:{parameters:[{name:'page',in:'query'}]}},
     '/specimens/{id}/download':{get:{}},
     '/admin/secrets':{get:{}},'/admin/secrets/{id}/download':{get:{}}
   }}}))
   await page.route('**/api/com.ictrek.pgv/specimens*',r=>{
     const pageNumber=Number(new URL(r.request().url()).searchParams.get('page')||1)
     return r.fulfill({json:{items:[{id:pageNumber,filename:'Sample'+pageNumber+'.txt'}],page:pageNumber,total:2}})
   })
   await page.route('**/v1000/nas/**',r=>{
     const request=r.request(),who=request.postDataJSON()
     assert.equal(who.user_id??who.target_user_id,'one')
     const item=request.url().endsWith('/shares/list')?[{state:'expired',uuid:'no',share_name:'Expired'},{state:'active',uuid:'shared',share_name:'Shared'}]:
       request.url().endsWith('/volumes/list')?[{uuid:'personal',name:'Personal'}]:[{public_directory_uuid:'public',public_directory_name:'Public'}]
     return r.fulfill({json:{code:0,data:{data:item,total:item.length}}})
   })
   await page.route('**/v1000/finder_next/index?*',r=>{
     const q=new URL(r.request().url()).searchParams
     if(q.get('adapter')==='s_shared')return r.fulfill({status:403})
     const path=q.get('path')
     assert.equal(path.startsWith(q.get('adapter')+'://'),true)
     const item=path.endsWith('://')?{type:'dir',basename:'Folder #1',path:path+'Folder #1'}:
       {type:'file',basename:'note.txt',file_size:5,path:path+'/note.txt'}
     return r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify({code:0,data:{files:[item,{...item,path:'s_invalid://escape',basename:'escape'}]}})+'\n\n'})
   })
   await page.route('**/v1000/finder_next/download?*',r=>{
     assert.equal(new URL(r.request().url()).searchParams.get('path'),'v_personal://Folder #1/note.txt')
     return r.fulfill({contentType:'text/plain',body:'hello'})
   })
   await page.route('**/studio-api/call',r=>r.fulfill({json:{result:{state:{}}}}))
   await click('.files button[title="刷新"]')
   await click('[data-adapter="v_personal"]')
   await click('.folder-link')
   await page.getByText('note.txt',{exact:true}).waitFor()
   assert.equal(await page.getByText('escape',{exact:true}).count(),0)
   assert.equal(await page.getByText('Expired',{exact:true}).count(),0)
   const downloaded=page.waitForEvent('download',{timeout:10000}).catch(()=>null)
   await click('.files .line button[title="下载"]')
   const download=await downloaded
   assert.equal(fs.readFileSync(await download.path(),'utf8'),'hello')
   await click('[data-adapter="s_shared"]')
   await page.getByText('权限不足',{exact:true}).waitFor()
   await page.locator('.files select').selectOption('/api/com.ictrek.pgv/specimens')
   await page.getByText('Sample2.txt',{exact:true}).waitFor()
   assert.equal(await page.locator('.files .line').count(),2)
   assert.equal(await page.locator('.files select option').count(),2)
   assert(!/transcripts ·|V-Voice · 请求/.test(await page.locator('.files').innerText()))
   console.log('PASS account roots, nested SSE, download, expired and denied shares, dynamic paged sources and optional transcripts')
   await page.getByText('工作台',{exact:true}).first().click()
   console.log('PASS delayed file list preserves the current search')
   const received=[],log=[],projectCalls=[]
   const fresh=!!process.env.VAI_NEW_PROJECT
   const pastFirst=!!process.env.VAI_HISTORY_FIRST
   let modelReads=0
   const past={id:'ses_past',title:'VAI · Test history',time:{updated:1},model:{providerID:'local',id:'test'}}
   let denyOnce=fresh
   let registered=fresh?[]:[{path:'/home/test/workspace/VAI Space',id:'project'}]
   await page.route('**/app/com.ictrek.openchamber/',r=>r.fulfill({contentType:'text/html',body:'<script>window.__OPENCHAMBER_API_BASE_URL__=location.href+"runtime/stale";window.openchamberVosReady=new Promise(done=>setTimeout(()=>{window.__OPENCHAMBER_API_BASE_URL__=location.href+"runtime/test";done()},500))</script>'}))
   await page.route('**/runtime/test/api/**',r=>{
     const path=r.request().url().split('/api/')[1].split('?')[0]
     if(path==='session')return r.fulfill({json:[past]})
     if(path==='session/ses_past')return r.fulfill({json:past})
     if(path==='session/ses_past/message')return r.fulfill({json:[{type:'user',text:'Saved without a model'}]})
     if(path==='model'&&pastFirst&&++modelReads===1)return r.fulfill({status:503,json:{}})
     if(path==='config/settings'&&denyOnce){
       denyOnce=false
       return r.fulfill({status:403,json:{}})
     }
     if(path==='fs/mkdir'){
       assert.equal(new URL(r.request().url()).searchParams.get('directory'),'/home/test/workspace')
       projectCalls.push('mkdir')
     }
     if(path==='config/settings'&&r.request().method()==='PUT'){
       registered=r.request().postDataJSON().projects
       projectCalls.push('register')
     }
     if(path.endsWith('/prompt')){
       const body=r.request().postDataJSON()
       received.push(body)
       log.unshift({id:String(received.length),type:'user',text:body.text})
       return r.fulfill({status:204})
     }
     const data={
       plugin:[],model:[{providerID:'local',modelID:'test'}],'fs/home':{home:'/home/test'},
       'fs/mkdir':{success:true,path:'/home/test/workspace/VAI Space'},
       'config/settings':{projects:registered},
       'openchamber/sessions':{sessionId:'ses_test'},'session/ses_test':{model:{providerID:'local',id:'test'}},
       'session/ses_test/message':log
     }[path]
     return r.fulfill({json:data||{}})
   })
   await click(pastFirst?'.show-history':'.load-models')
   await page.frameLocator('.auth-host iframe').getByText('Confirm').click()
   if(fresh){
     await page.getByText('GET config/settings · HTTP 403',{exact:false}).waitFor()
     assert.deepEqual(projectCalls,[])
     await page.getByRole('button',{name:'重新连接',exact:true}).click()
     await page.frameLocator('.auth-host iframe').getByText('Confirm').click()
   }
   if(pastFirst){
     await page.locator('.past-item').waitFor()
     assert.equal(modelReads,0)
     await click('.past-item')
     await page.getByText('Saved without a model',{exact:true}).waitFor()
     await page.getByText('模型暂不可用',{exact:false}).waitFor()
     await page.locator('.desk textarea').fill('draft kept')
     await click('.load-models')
     await page.locator('.load-models').filter({hasText:'test'}).waitFor()
     assert.equal(await page.locator('.desk textarea').inputValue(),'draft kept')
     assert.equal(received.length,0)
     assert.equal(modelReads,2)
     assert.deepEqual(projectCalls,fresh?['mkdir','register']:[])
     console.log('PASS history before models, failed provider, transcript and draft kept on retry')
     return
   }
   await click('.agent-model')
   assert.deepEqual(projectCalls,fresh?['mkdir','register']:[])
   const field=page.locator('.desk textarea')
   await field.fill('first');await field.press('Enter')
   await page.locator('.steer').waitFor()
   await field.fill('keep this draft')
   for(const [locale,heading,steer] of [
     ['ru-RU','Рабочая область','Уточнить'],['fr-FR','Espace de travail','Orienter'],
     ['ja-JP','ワークスペース','追加指示'],['ko-KR','작업 공간','추가 지시'],
     ['zh-TW','工作台','引導'],['en-US','Workspace','Steer'],['zh-CN','工作台','引导']
   ]){
     await page.evaluate(locale=>fire('locale-change',{locale}),locale)
     await page.locator('aside button[title="'+heading+'"]').waitFor()
     assert.equal(await field.inputValue(),'keep this draft')
     assert.equal(await page.locator('.steer').innerText(),steer)
     const dropLabel=await page.locator('.bot-drop').textContent()
     if(locale==='en-US')assert.equal(dropLabel,'Drop for ViviBot · Add to draft only')
     else assert.equal(dropLabel.includes('松手交给'),locale==='zh-CN')
   }
   await field.fill('adjust');await field.press('Control+Enter')
   await page.getByText('已提交引导',{exact:true}).waitFor()
   await field.fill('next');await field.press('Enter')
   await page.getByText('已排队，等待当前回复结束',{exact:true}).waitFor()
   assert.deepEqual(received,[{text:'first'},{text:'adjust',delivery:'steer'},{text:'next',delivery:'queue'}])
   await field.fill('draft')
   log.unshift({type:'idle',id:'5'},{type:'assistant',id:'4',content:[{type:'text',text:'finished'}]})
   await page.getByText('finished',{exact:true}).waitFor()
   assert.equal(await field.inputValue(),'draft')
   assert.deepEqual(errors,[])
   await field.fill('那打开ai相册吧');await field.press('Enter')
   await page.frameLocator('.auth-host iframe').getByText('Confirm').click()
   await page.locator('.surface:visible iframe[src$="/app/ai-album/main"]').waitFor()
   const mounted=await page.locator('.panes .surface iframe').elementHandle()
   await page.evaluate(()=>fire('locale-change',{locale:'ru-RU'}))
   await page.locator('aside button[title="Справка"]').click()
   assert.match(await page.locator('.guide').innerText(),/Работа в VAI Space/)
   assert.equal(await mounted.evaluate(f=>f===document.querySelector('.surface iframe')),true)
   assert.equal(received.length,3)
   assert.equal(await page.locator('aside').getByText('AI相册',{exact:true}).count(),1)
   console.log('PASS steer, queue, transcript, next draft')
   return
 }
 assert.equal(await n('.modelpick option'),2)
 await click('aside [title="项目"]')
 await page.fill('.projects input','Example')
 await click('.projects .primary')
 await page.fill('.projects textarea','Example notes')
 await click('aside [title="任务中心"]')
 await click('.task')
 await page.getByText('读取文字稿',{exact:true}).click()
 await page.getByText('传递',{exact:true}).click()
 await page.locator('.sheet select').selectOption('chat')
 await page.getByText('确认传递',{exact:true}).click()
 assert.match(await page.inputValue('.desk textarea'),/Test passage/)
 await page.selectOption('.desk .modelpick','local')
 await click('.desk .send')
 assert.equal(await n('dialog[open]'),0)
 await page.getByText('Mock answer',{exact:true}).waitFor()
 assert.equal(await n('.md table td'),2)
 assert.equal(await n('.md td strong'),1)
 assert.equal(await n('.md li'),2)
 assert.equal(await n('.md pre code'),1)
 assert.equal(await n('.md img,.md a'),0)
 await page.getByText('传递回答',{exact:true}).click()
 await page.getByText('确认传递',{exact:true}).click()
 await page.locator('.feedback').filter({hasText:'已提交'}).waitFor()
 await page.keyboard.press('Escape')
 await page.keyboard.press('Escape')
 await click('aside [title="项目"]')
 assert.equal(await page.inputValue('.projects textarea'),'Example notes')
 console.log('PASS projects, transcripts, draft, chat, answer to office')
 await click('aside [aria-label="应用中心"]');assert.equal(await n('.card'),8)
 assert.equal(await n('.update-link'),1)
 assert.match(await page.locator('.update-link').getAttribute('title'),/1.0 → 1.1/)
 await page.getByText('可更新 1',{exact:true}).click()
 assert.equal(await n('.card'),1)
 await click('.filters button')
 await click('.favorite');await click('[aria-label="我的收藏"]');assert.equal(await n('.card'),1)
 await click('aside [aria-label="应用中心"]')
 await page.fill('input','guide');assert.equal(await n('.card'),1)
 await click('.launch')
 const link=page.locator('.system-link')
 assert.equal(await link.getAttribute('href'),'/#/app/app-drawer/com.ictrek.pgv/guide')
 assert.equal(await link.getAttribute('target'),'_blank')
 assert.match(await link.getAttribute('rel'),/noopener/)
 await click('.reload')
 await click('.page-picker')
 assert.equal(await n('.chooser button'),2)
 assert.equal(await page.locator('.chooser [aria-current]').innerText(),'pgv guide')
 await click('.chooser button:not(.active)')
 await page.locator('.surface:visible iframe').waitFor()
 assert.equal(await n('iframe'),2)
 const send=id=>page.locator('.surface:visible iframe').evaluate((f,id)=>f.dispatchEvent(new CustomEvent('vai:open-page',{detail:id,cancelable:true})),id)
 assert.equal(await send('https://example.org/'),true)
 assert.equal(await send('guide'),false)
 assert.match(await link.getAttribute('href'),/pgv\/guide$/)
 assert.equal(await n('.surface iframe'),2)
 await click('.split');await click('.chooser button');assert.equal(await n('iframe:visible'),2)
 await click('header .tool');await page.evaluate(()=>{rows.shift();fire('theme-change',{theme:'dark'})})
 await click('header .tool');assert.equal(await n('.card'),7);assert.equal(await n('iframe'),0)
 await page.evaluate(()=>{window.testUser='two';fire('user-change',{user:{sub:'two'}})})
 await click('[aria-label="最近使用"]');assert.equal(await n('.card'),0)
 await page.setViewportSize({width:380,height:740});await click('.mobile');await click('aside [aria-label="应用中心"]')
 assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
 await click('.launch')
 assert.equal(await page.evaluate(()=>{instance.unmount();return window.count}),0)
 assert.deepEqual(errors,[])
 console.log('PASS discovery, filters, favorites, deep links, two pages, split, removal, user switch, mobile and teardown')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
