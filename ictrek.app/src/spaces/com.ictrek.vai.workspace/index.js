// VOS loads this as an isolated entry module. The offline Markdown lexer is bundled by scripts/entry.py.
const paths = {
  spark:'M10 3Q10 12 1 13Q10 14 10 23Q11 14 20 13Q11 12 10 3Z M19 1v7M15.5 4.5h7',
  jobs:'M9 5h12M9 12h12M9 19h12M2 5l1.5 1.5L6 3M2 12l1.5 1.5L6 10M2 19h4',
  folder:'M2 6a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
  file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h4',
  cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m0 14v3m-6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  send:'M12 20V4M5 11l7-7 7 7',plus:'M12 5v14M5 12h14',
  home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  star:'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5L7 14.5l-5-5 7-1z',
  clock:'M3 12a9 9 0 1 0 2-6L3 9 M3 4v5h5 M12 7v5l3 2',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',
  refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5 M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  split:'M3 4h18v16H3z M12 4v16', close:'M6 6l12 12M18 6L6 18',
  back:'M10 5l-7 7 7 7M3 12h18', down:'M6 9l6 6 6-6',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
  pane:'M3 4h18v16H3z M3 9h18', open:'M6 18L18 6M7 6h11v11',
  menu:'M4 6h16M4 12h16M4 18h16', store:'M4 9v12h16V9 M2 9l3-6h14l3 6q-2 4-5 1-3 3-5 0-3 3-5 0-3 3-5-1z M10 21v-6h4v6'
}
const svg = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
const groups = [
  [/scheduler|modelinfer|ollama|mcphub|model-hub/i,'模型与推理','Models'],
  [/chamber|zcode|vivicode|harness|vivipi|gitea|pgv|code-server/i,'开发工具','Development'],
  [/voice|video|image|lens|chatcut|sovits|comfy|photocraft|asr|vision|music|yue/i,'影音创作','Media'],
  [/rag|knora|note|office|meeting|document|chat|agent|ocr/i,'知识与办公','Productivity'],
  [/.*/,'其他应用','Other']
]
function safeURL(raw) {
  try {
    const url = new URL(raw,location.origin+'/')
    if (url.origin===location.origin && !url.username && !url.password && /^https?:$/.test(url.protocol)) return url.href
  } catch {}
}
function catalog(rows) {
  return rows.filter(a=>a.appId && a.appId!=='com.ictrek.vai-space' && Array.isArray(a.pages))
    .map(a=>({...a,name:a.appId==='com.ictrek.v-harness'&&a.name==='v-harness'?'ViviHarness':a.name,group:groups.findIndex(g=>g[0].test(a.appId)),
      pages:a.pages.filter(p=>p.pageId && p.iframeSrc && p.embed && safeURL(p.iframeSrc))}))
    .filter(a=>a.pages.length)
}
function mount(ctx) {
  const root=document.createElement('div')
  root.className='vai35'
  ctx.container.append(root)
  const el=(parent,tag,cls='',text='')=>{
    const node=document.createElement(tag)
    node.className=cls
    node.textContent=text
    parent.append(node)
    return node
  }
  const btn=(parent,cls,title,icon,fn,show=false)=>{
    const b=el(parent,'button',cls)
    b.type='button'; b.title=title; b.setAttribute('aria-label',title)
    if(icon)b.innerHTML=svg(icon)
    if(show)el(b,'span','',title)
    b.onclick=fn
    return b
  }
  const windows=new Map(), off=[]
  function language(value){
    const tag=String(value||'en').replaceAll('_','-').toLowerCase()
    if(/^zh(-|$)/.test(tag))return /-(tw|hant|hk|mo)(-|$)/.test(tag)?'zh-TW':'zh-CN'
    const base=tag.split('-')[0]
    return ['ja','ko','fr','ru'].includes(base)?base:'en'
  }
  let locale=language(ctx.initialState.locale||ctx.host.locale),user=ctx.initialState.user?.sub
  root.lang=locale
  let apps=[],favorites=[],recent=[],query='',filter=-1,section='desk'
  let selected='',companion='',sequence=0,ready=false,dead=false,refreshing=false
  const labels=new Map()
  function tr(zh,english){
    labels.set(zh,english)
    return locale==='zh-CN'?zh:translations[zh]?.[locale]??english
  }
  const groupName=i=>tr(groups[i][1],groups[i][2])
  function switchLanguage(value){
    const next=language(value)
    if(next===locale)return
    // Persistent chat nodes keep their listeners and stream. Only relabel controls;
    // never translate message bodies, filenames, model names or user-entered text.
    const previous=new Map([...labels].map(([zh,en])=>[tr(zh,en),[zh,en]]))
    locale=next
    root.lang=locale
    function translate(node){
      if(!node)return
      const pair=previous.get(node.textContent)
      if(pair&&!node.childElementCount)node.textContent=tr(...pair)
      for(const attr of ['title','aria-label','placeholder']){
        const label=previous.get(node.getAttribute(attr))
        if(label)node.setAttribute(attr,tr(...label))
      }
    }
    for(const scope of [agent?.panel,agent?.view,root]){
      if(!scope)continue
      for(const n of scope.querySelectorAll('.agent button:not(.past-item),.agent button:not(.past-item) > span,.agent input,.agent .feedback,.agent > p,.session-view > button,.session-view > button > span,.surface > p,dialog.auth-host,dialog.auth-host iframe'))translate(n)
    }
    translate(dropZone)
    const guideOpen=root.querySelector('dialog.guide[open]')
    if(guideOpen){guideOpen.close();guide()}
    render()
    refresh()
  }
  const key=()=> 'library:'+user
  function read(){
    favorites=[];recent=[]
    if(!user)return
    try{
      const data=JSON.parse(ctx.storage.get(key())||'{}')
      if(Array.isArray(data.favorites))favorites=data.favorites
      if(Array.isArray(data.recent))recent=data.recent
    }catch{}
  }
  function save(){
    if(user)try{ctx.storage.set(key(),JSON.stringify({favorites,recent}))}catch{}
  }
  function mark(parent,app){
    const icon=el(parent,'span','mark',app.name.slice(0,1))
    if(!app.icon)return
    const src=/^data:image\/(png|jpeg|webp|gif|svg\+xml|x-icon);base64,/i.test(app.icon)?app.icon:
      (/^iVBOR|^\/9j\//.test(app.icon)?'data:image/png;base64,'+app.icon:
      (/^\/(?!\/)|^https?:/.test(app.icon)?safeURL(app.icon):null))
    if(!src)return
    const image=el(icon,'img')
    image.alt=''; image.onerror=()=>image.remove();image.src=src
  }
  const nav=el(root,'aside'), main=el(root,'main'), top=el(main,'header')
  const body=el(main,'div','library'), panes=el(main,'div','panes')
  const note=el(root,'div','note')
  note.setAttribute('role','status')
  let timer
  function message(str){
    const sheet=Array.from(root.querySelectorAll('.sheet[open]')).at(-1)
    const target=sheet?(sheet.querySelector('.notice')||el(sheet,'p','notice')):note
    target.setAttribute('role','status')
    target.textContent=str
    ctx.clearTimeout(timer)
    timer=ctx.setTimeout(()=>target.textContent='',4800)
  }
  const system=()=>ctx.platform.navigation.switchSpace('com.ictrek.vos.system')
  const findApp=id=>apps.find(a=>a.appId===id)
  const pageKey=(a,p)=>'app/'+a.appId+'/'+p.pageId
  function lookup(path){
    const [,id,pid]=path.split('/')
    const app=findApp(id),page=app?.pages.find(p=>p.pageId===pid)
    if(page && path===pageKey(app,page))return {app,page}
  }
  function go(path){
    root.classList.remove('expanded')
    if(ctx.route.get().path===path)return route(ctx.route.get())
    ctx.route.push(path).catch(()=>message(tr('无法打开此页面','Cannot open this page')))
  }
  function home(mode){
    body.scrollTop=0;section=mode;filter=-1;query='';go('')
  }
  function remove(path){
    const w=windows.get(path)
    if(!w)return
    w.detach?.();w.node.remove();windows.delete(path)
    if(!windows.size&&!dock)releaseShell()
    if(companion===path)companion=''
  }
  function close(path){
    remove(path)
    if(path===selected)go(companion||'')
    else render()
  }
  // This VOS generation mounts its consent renderer only in BasicLayout.
  // Keep one same-origin VOS document on our own inert drawer entry. Its SDK
  // owns the queue, account, authorization UI and consent lifetime.
  let shell,routePins
  function systemPath(id,parts,pinned=routePins?.has(id)){
    return (pinned?'/#/app/':'/#/app/app-drawer/')+[id,...parts].map(encodeURIComponent).join('/')
  }
  async function readPins(){
    const {data}=await request('/v1000/app/routes',{signal:AbortSignal.timeout(4500)})
    return new Set(data.apps.filter(a=>a.pinned).map(a=>a.app_id))
  }
  function releaseShell(){
    if(agent||!shell)return
    shell.dispose()
    shell=null
  }
  function nativeBridge(){
    if(shell)return shell.ready
    const dialog=el(root,'dialog','auth-host')
    dialog.setAttribute('aria-label',tr('VOS 授权确认','VOS authorization'))
    dialog.oncancel=e=>e.preventDefault()
    const host=el(dialog,'iframe')
    host.title=dialog.getAttribute('aria-label')
    const self='com.ictrek.vai-space'
    const account=user
    let observer,check,disposed=false,abort
    const ready=new Promise((resolve,reject)=>{
      abort=reject
      // Loading the signed-in shell over a relay can take longer than route lookup.
      // Do not replace a still-loading document just because the route timer expired.
      let until,alternate,deadline
      function loadRoute(path,grace){
        until=Date.now()+grace
        deadline=Date.now()+45000
        host.src=path
      }
      async function connect(){
        if(disposed)return
        try{
          const win=host.contentWindow,doc=host.contentDocument
          const api=win.vosPlatform
          if(!api?.apps||!doc.body||!win.location.hash.startsWith('#/app/')||
             !doc.querySelector('iframe[src*="/app/com.ictrek.vai-space/"]')){
            const loading=!doc||doc.readyState!=='complete'||!api?.apps
            const now=Date.now()
            if(loading)until=Math.min(deadline,Math.max(until,now+2500))
            if(now>until){
              if(!alternate)throw Error()
              loadRoute(alternate,8500);alternate=null
            }
            check=ctx.setTimeout(connect,120)
            return
          }
          const state=await api.getState()
          if(!account||account!==state.user?.sub||user!==account)throw Error()
          await api.apps.list()
          if(disposed)return
          const sync=()=>{
            if(disposed)return
            const prompt=doc.querySelector('[role="dialog"] dl dd')
            if(prompt && !dialog.open)dialog.showModal()
            if(!prompt && dialog.open)dialog.close()
          }
          observer=new MutationObserver(sync)
          observer.observe(doc.body,{childList:true,subtree:true})
          sync()
          resolve(api.apps)
        }catch{reject(Error())}
      }
      readPins().catch(()=>new Set()).then(pins=>{
        if(disposed)return
        routePins=pins
        alternate=systemPath(self,['workspace'],!pins.has(self))
        loadRoute(systemPath(self,['workspace']),6500)
        connect()
      }).catch(reject)
    })
    shell={ready,dispose(){
      disposed=true;ctx.clearTimeout(check);observer?.disconnect();abort(Error())
      if(dialog.open)dialog.close()
      dialog.remove()
    }}
    ready.catch(()=>{if(shell?.ready===ready){shell.dispose();shell=null}})
    return ready
  }
  async function connectWindow(w){
    const {app,page,node,path}=w
    const loading=el(node,'p','empty',tr('正在连接 VOS…','Connecting to VOS…'))
    const current=()=>!dead && (w===dock||windows.get(path)===w)
    try{
      const api=await nativeBridge()
      if(!current())return
      const frame=el(node,'iframe')
      // Only accept a page ID from the mounted app, never a URL or another app.
      frame.addEventListener('vai:open-page',event=>{
        if(!current()||node.hidden||event.target!==frame||typeof event.detail!=='string')return
        const dest=findApp(app.appId)?.pages.find(p=>p.pageId===event.detail)
        if(!dest)return
        event.preventDefault()
        go(pageKey(app,dest))
      })
      frame.title=app.name+' · '+page.title
      if(w===dock){
        frame.dataset.vaiWorkspace='1'
        frame.addEventListener('vai:bot-ready',()=>{if(current()){w.ready=true;deliverBot(w)}})
        frame.addEventListener('vai:bot-answer',e=>{
          if(current()&&!rail.hidden&&typeof e.detail==='string'&&e.detail.trim())returnAnswer(e.detail)
        })
      }
      frame.src=safeURL(page.iframeSrc)
      w.detach=api.attachIframe(frame,{appId:app.appId,pageId:page.pageId})
      if(!['attached','already-attached'].includes(w.detach?.status))throw Error()
      loading.remove()
    }catch{
      if(!current())return
      node.querySelector('iframe')?.remove()
      if(![...windows.values()].some(x=>x.node.querySelector('iframe')))releaseShell()
      loading.textContent=tr('无法连接 VOS 授权服务。请检查平台登录状态后重试。','Cannot connect to VOS authorization. Check your sign-in and retry.')
      btn(loading,'tool',tr('重试','Retry'),'refresh',()=>{loading.remove();connectWindow(w)},true)
    }
  }
  function launch(path){
    const target=lookup(path)
    if(!target)return
    const {app,page}=target
    if(!windows.has(path)){
      const node=el(panes,'section','surface')
      const w={node,app,page,path,detach:null}
      windows.set(path,w)
      connectWindow(w)
    }
    recent=[path,...recent.filter(r=>r!==path)].slice(0,24)
    save()
    return true
  }
  function route(loc){
    if(!ready || dead)return
    const path=loc.path
    if(path && !launch(path)){
      message(tr('页面不可用，请检查安装状态和权限','Page unavailable. Check installation and access.'))
      ctx.route.replace('');return
    }
    if(companion===path)companion=selected
    selected=path
    if(!selected)companion=''
    render()
  }
  const sections=[
    ['desk',()=>tr('工作台','Workspace'),'spark'],['tasks',()=>tr('任务中心','Tasks'),'jobs'],
    ['projects',()=>tr('项目','Projects'),'folder'],['files',()=>tr('文件传递','Files'),'file'],
    ['compute',()=>tr('模型与算力','Models & compute'),'cpu']
  ]
  const isWork=()=>sections.some(([id])=>section===id)
  const ids={vs:'v-scheduler',im:'image-studio',kb:'hybrag',of:'v-office',mt:'meeting',voice:'v-voice'}
  const appFor=k=>findApp('com.ictrek.'+ids[k])
  const vs='/api/com.ictrek.v-scheduler',sc=vs+'/scheduler/api/v1'
  const im='/api/com.ictrek.image-studio/api/v1',of='/api/com.ictrek.v-office/api/v1/files'
  const kb='/app/com.ictrek.hybrag/api/v1/knowledge-bases',mt='/api/com.ictrek.meeting/api/v1/meetings'
  const voice='/app/com.ictrek.v-voice/studio-api/call'
  const voiceBody=(method,data={})=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({method,data})})
  const esc=x=>{if(!x||['.','..'].includes(x))throw Error();return encodeURIComponent(x)}
  const text=(p,t,cls='muted')=>el(p,'p',cls,t)
  const action=(p,t,fn,cls='subtle',icon)=>btn(p,cls,t,icon,fn,true)
  const row=p=>el(p,'div','flexrow')
  const panel=(p,t)=>{const b=el(p,'section','block');el(b,'h2','',t);return b}
  const option=(s,value,label)=>{const o=el(s,'option','',label);o.value=value;return o}
  const choose=(p,label)=>{const s=el(p,'select','pick');s.setAttribute('aria-label',label);return s}
  function dialog(title,wide=false){
    const d=el(root,'dialog','sheet'+(wide?' wide':''))
    const r=row(d);el(r,'h2','',title);btn(r,'tiny',tr('关闭','Close'),'close',()=>d.close())
    d.onclose=()=>d.remove();d.showModal();return d
  }
  let state={},issues={},projects=[],active='',model='',meetingKey='',draft='',messages=[],chatJob=null
  let generation=0,busy=false,taskFilter='',needle='',source='',limit=20
  const controllers=new Set()
  const current=()=>projects.find(x=>x.id===active)
  const memory=()=> 'projects:'+user
  function loadProjects(){
    try{
      const saved=user&&JSON.parse(ctx.storage.get(memory())||'{}')
      if(Array.isArray(saved?.items))projects=saved.items
      active=saved?.active||'';model=current()?.model||saved?.model||''
    }catch{}
  }
  function storeProjects(){
    if(!user)return
    try{ctx.storage.set(memory(),JSON.stringify({items:projects,active,model}))}
    catch{message(tr('项目未保存，请检查浏览器存储','Cannot save project. Check browser storage.'))}
  }
  function clearWork(){
    generation++;disposeAgent();quick=false;controllers.forEach(c=>c.abort());controllers.clear()
    busy=false;chatJob=null;issues={};state={};projects=[];messages=[]
    model=meetingKey=active=draft=taskFilter=needle=source=lastFocus=lastPair=''
  }
  async function request(path,opts={},binary=false,streamJob=null){
    const stamp=generation,ctl=new AbortController()
    const timeout=ctx.setTimeout(()=>ctl.abort(),opts.signal?180000:path===voice?60000:opts.method?120000:18000)
    controllers.add(ctl)
    try{
      const meeting=path===mt||path.startsWith(mt+'/')
      if(path!=='/v1000/app/routes'&&![catalogPath,installedPath].includes(path.split('?')[0])&&![vs,im,of,kb,mt,voice].some(base=>path===base||path.startsWith(base+'/')))throw Error()
      const token=meeting?meetingKey:await ctx.platform.auth.getAccessToken()
      if(!token||stamp!==generation||dead)throw Error('401')
      const r=await fetch(path,{...opts,credentials:'omit',redirect:'error',cache:'no-store',signal:opts.signal?AbortSignal.any([ctl.signal,opts.signal]):ctl.signal,
        headers:{...opts.headers,...(meeting?{'X-API-Key':token}:{Authorization:'Bearer '+token})}})
      if(!r.ok)throw Error(String(r.status))
      if(binary&&Number(r.headers.get('content-length'))>20971520)throw Error('413')
      const data=streamJob?await streamReply(r,streamJob):binary?await r.blob():await r.json()
      if(generation!==stamp||dead||data?.success===false)throw Error()
      return data
    }finally{ctx.clearTimeout(timeout);controllers.delete(ctl)}
  }
  function failure(e){
    return ({empty:tr('模型没有返回正文，请更换模型或重试。','No answer text. Retry or switch models.'),401:tr('需重新登录或连接','Sign in or reconnect'),403:tr('权限不足','Access denied'),404:tr('资源不可用','Unavailable'),409:tr('已有同名文件或内容重复','Name or content conflict'),413:tr('文件过大','File too large'),429:tr('请求过多','Rate limited'),503:tr('服务未就绪','Service unavailable')})[e.message]||tr('请求未完成，请核对服务状态后重试','Request failed. Check service status and retry.')
  }
  async function loadData(manual=false){
    if(busy||!user||!ready||dead)return
    const gen=generation
    busy=true
    const next={},errors={}
    async function read(name,app,path,extract=x=>x,opts={}){
      if(!appFor(app))return
      try{
        const items=extract(await request(path,opts))
        if(!Array.isArray(items))throw Error()
        next[name]=items
      }catch(e){errors[name]=failure(e)}
    }
    await Promise.all([
      read('models','vs',vs+'/api/v1/models',x=>x.models),
      read('nodes','vs',sc+'/nodes',x=>x.data),
      read('scheduled','vs',sc+'/tasks',x=>x.data.items),
      read('jobs','im',im+'/jobs'),read('outputs','im',im+'/outputs'),
      read('office','of',of,x=>x.files),
      read('bases','kb',kb,x=>x.data),
      read('transcripts','voice',voice,x=>{
        const work=x.result?.state
        if(!work||typeof work!=='object'||Array.isArray(work)||x.error)throw Error()
        next.audio=[]
        for(const [kind,records] of [['outputs',work.history],['voices',work.voices]]){
          for(const item of Array.isArray(records)?records:[]){
            const name=item?.fileName
            if(segment(name))next.audio.push({name,type:'voice',read:()=>readSource(voice.replace(/call$/,'media/')+kind+'/'+esc(name),null,'file')})
          }
        }
        return (work.transcripts??[]).map(({id,name,createdAt})=>({id,name,createdAt}))
      },voiceBody('state.get')),
      meetingKey&&read('meetings','mt',mt)
    ])
    if(gen!==generation||dead)return
    const bases=(next.bases||[]).filter(x=>x.type==='document')
    next.bases=bases
    await Promise.all(bases.slice(0,5).map(b=>read('kb-'+b.id,'kb',kb+'/'+esc(b.id)+'/knowledge?page=1&page_size=20',x=>x.data)))
    if(gen!==generation||dead)return
    if(!meetingKey)delete next.meetings
    if(errors.meetings===failure(Error('401')))meetingKey=''
    state=next;issues=errors;busy=false
    if(pressed?.isConnected)return
    if(!selected&&section!=='files'&&isWork()&&!body.contains(document.activeElement)&&!root.querySelector('dialog[open]'))grid()
    else updatePanels()
    if(manual)message(tr('已刷新可用数据','Available data refreshed'))
  }
  function openApp(k,pageId){
    const a=appFor(k),p=a?.pages.find(x=>x.pageId===pageId)||a?.pages[0]
    if(!p)return message(tr('应用不可用','App unavailable'))
    go(pageKey(a,p))
  }
  function splitApps(a,b){
    const x=appFor(a),y=appFor(b)
    if(!x||!y)return
    const second=pageKey(y,y.pages[0])
    launch(second);companion=second;openApp(a)
  }
  function groupsOfWork(showScheduler=()=>false){
    const tasks=[]
    const add=(type,id,title,status,date,progress,extras={})=>{
      const statusText=String(status||'').toLowerCase()
      const phase=/fail|error|reject|cancel|abort/.test(statusText)?'failed':/success|succeed|done|complete|ready|enabled|finished/.test(statusText)?'done':/pend|queue|wait|created|submitted/.test(statusText)?'queue':'active'
      const percent=progress==null?NaN:Number(progress?.percent??progress)
      tasks.push({type,id,key:type+'/'+id,title,status:statusText,phase,date:new Date(date).getTime()||0,
        progress:Number.isFinite(percent)?Math.max(0,Math.min(100,Math.round(percent<=1?percent*100:percent))):null,...extras})
    }
    for(const j of state.jobs||[])add('im',j.job_id,(j.video_frames>1?tr('视频生成','Video generation'):tr('图像生成','Image generation'))+(j.width&&j.height?' · '+j.width+' × '+j.height:''),j.status,j.updated_at,j.progress)
    for(const t of state.scheduled||[]){
      const job=t.app_id===appFor('im')?.appId&&tasks.find(x=>x.type==='im'&&x.id===t.app_task_id)
      if(job){
        ;(job.schedulerIds??=[]).push(t.task_id)
        if(!showScheduler(t))continue
      }
      add('vs',t.task_id,findApp(t.app_id)?.name||t.app_id||'V-Scheduler',t.status,t.created_at,t.progress,{app:t.app_id})
    }
    for(const b of state.bases||[])for(const k of state['kb-'+b.id]||[])add('kb',k.id,k.title||k.file_name||b.name,k.parse_status,k.updated_at,null,{base:b.name,baseId:b.id})
    for(const t of state.transcripts||[])add('voice',t.id,t.name||tr('转写稿','Transcript'),'done',t.createdAt)
    for(const m of state.meetings||[])add('mt',m.id,m.title||'Meeting',m.status,m.created_at)
    return tasks.sort((a,b)=>b.date-a.date)
  }
  function when(ms){
    if(!ms)return '—'
    return new Date(ms).toLocaleString(locale,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
  }
  const phases=()=>({active:tr('进行中','Active'),queue:tr('排队中','Queued'),done:tr('已完成','Done'),failed:tr('未完成','Failed / stopped')})
  function reference(t){
    return {task:{type:t.type,id:String(t.id),baseId:t.baseId,source:appFor(t.type)?.name||t.type,
      title:t.title,status:t.status,date:t.date}}
  }
  function drawTasks(parent,brief=false){
    parent.replaceChildren()
    const items=groupsOfWork(t=>!brief&&(source==='vs'||(!source&&needle.trim()&&
      [t.task_id,appFor('vs')?.name].some(v=>v?.toLowerCase().includes(needle.toLowerCase()))))).filter(t=>brief||(!taskFilter||t.phase===taskFilter)&&(!source||t.type===source)&&
      [t.title,t.id,t.status,appFor(t.type)?.name].join(' ').toLowerCase().includes(needle.toLowerCase()))
    if(brief)items.sort((a,b)=>Number(['active','queue'].includes(b.phase))-Number(['active','queue'].includes(a.phase)))
    for(const t of items.slice(0,brief?4:limit)){
      const b=btn(parent,'task',t.title,null,()=>details(t))
      offer(b,reference(t))
      if(appFor(t.type))mark(b,appFor(t.type))
      const name=el(b,'span','grow')
      el(name,'strong','cut',t.title)
      el(name,'small','cut',(appFor(t.type)?.name||'')+' · '+(t.base||String(t.id).slice(-9))+(t.schedulerIds||[]).map(id=>' · V-Scheduler '+id.slice(-9)).join(''))
      el(b,'span','phase '+t.phase,phases()[t.phase]+(t.phase==='active'&&t.progress!=null?' '+t.progress+'%':''))
      el(b,'time','',when(t.date))
      el(b,'span','arrow','›')
    }
    if(!items.length)text(parent,busy?tr('同步任务中…','Syncing tasks…'):tr('暂无匹配的任务','No matching tasks'))
    if(!brief&&items.length>limit)action(parent,tr('显示更多','Show more'),()=>{limit+=30;drawTasks(parent)})
  }
  function attachRef(r){
    if(!current()){message(tr('请先创建或选择项目','Create or select a project first'));return}
    const refs=current().refs
    if(!refs.some(x=>x.key===r.key))refs.push({key:r.key,title:r.title})
    storeProjects();message(tr('已加入项目','Added to project'))
  }
  function details(t){
    const d=dialog(t.title)
    text(d,(appFor(t.type)?.name||'')+' · '+t.status+' · '+when(t.date))
    text(d,t.id,'mono')
    for(const id of t.schedulerIds||[])text(d,'V-Scheduler · '+id,'mono')
    if(viviBot())action(d,'ViviBot · '+tr('引用任务','Quote task'),()=>{
      d.close();openBot(reference(t))
    },'subtle','spark')
    if(t.progress!=null){const pb=el(d,'progress');pb.max=100;pb.value=t.progress}
    const r=row(d)
    action(r,tr('打开应用','Open app'),()=>{d.close();openApp(t.type)},'primary','open')
    if(current())action(r,tr('加入项目','Add to project'),()=>attachRef(t),'subtle','plus')
    for(const f of dataFiles().filter(f=>f.task===t.id))fileRow(d,f)
    if(t.type==='voice'){
      const read=action(d,tr('读取文字稿','Read transcript'),async()=>{
        read.disabled=true
        try{
          const v=await request(voice,voiceBody('transcript.read',{id:t.id}))
          const content=v.result?.text
          if(typeof content!=='string'||!content.trim())throw Error()
          read.remove()
          fileRow(d,localFile(new File([content],'V-Voice-'+String(t.id).slice(-8)+'.txt',{type:'text/plain'})))
          text(d,content,'reply')
        }catch(e){read.disabled=false;message(failure(e))}
      })
    }
    if(t.type==='mt')action(d,tr('读取纪要','Read minutes'),async()=>{
      try{
        const v=await request(mt+'/'+esc(t.id)+'/minutes')
        const content=typeof v.minutes==='object'&&v.minutes?JSON.stringify(v.minutes,null,2):v.minutes
        if(v.stale)text(d,tr('转写内容已变更，请先在 Meeting 核对纪要。','Transcript changed. Check the minutes in Meeting.'))
        if(typeof content!=='string'||!content)return text(d,tr('暂无纪要','Minutes unavailable'))
        text(d,content,'reply')
        fileRow(d,localFile(new File([content],'Meeting-'+String(t.id).slice(-8)+'.md',{type:'text/markdown'})))
      }catch(e){message(failure(e))}
    })
  }
  function connectMeeting(){
    const d=dialog('Meeting')
    text(d,tr('从 Meeting → 设置 → 开发者访问获取只读 API Key。仅需 meeting.read，查看纪要另需 minutes.read。只在此页面内存中使用。','Use a read-only API Key from Meeting → Settings → Developer access. Grant meeting.read and optionally minutes.read. Kept in page memory only.'))
    const input=el(d,'input','field');input.type='password';input.placeholder='Meeting API Key';input.autocomplete='off'
    const r=row(d)
    action(r,tr('连接','Connect'),async()=>{
      if(busy)return message(tr('正在刷新，请稍后再连接','Refreshing. Try again shortly.'))
      if(!input.value.trim())return
      meetingKey=input.value.trim();input.value=''
      await loadData()
      if(issues.meetings){text(d,issues.meetings);meetingKey='';return}
      d.close();grid()
    },'primary')
    if(meetingKey)action(r,tr('断开连接','Disconnect'),()=>{meetingKey='';delete state.meetings;d.close();grid()})
  }
  function drawTasksPage(p){
    const r=row(p)
    const input=el(r,'input','field');input.placeholder=tr('搜索任务、应用或 ID','Find task, app or ID');input.value=needle
    const sources=choose(r,tr('来源','Source'))
    option(sources,'',tr('全部应用','All apps'))
    for(const k of ['vs','im','voice','mt','kb'])if(appFor(k))option(sources,k,appFor(k).name)
    sources.value=source
    if(appFor('mt'))action(r,meetingKey?tr('管理 Meeting','Manage Meeting'):tr('连接 Meeting','Connect Meeting'),connectMeeting)
    const tabs=row(p)
    for(const [id,title] of Object.entries({'':tr('全部','All'),...phases()}))
      action(tabs,title,()=>{taskFilter=id;limit=20;grid()},'tab'+(taskFilter===id?' on':''))
    const list=el(p,'div','tasks')
    input.oninput=()=>{needle=input.value;drawTasks(list)}
    sources.onchange=()=>{source=sources.value;drawTasks(list)}
    drawTasks(list)
    text(p,tr('显示调度器最近一页、图像任务、转写稿、前五个文档库各二十条索引，以及已连接的会议。','Shows the latest Scheduler page, Image Studio jobs, transcripts, up to 20 entries in each of five document libraries and connected meetings.'))
  }
  function modelList(){return (state.models||[]).filter(m=>m.qualified&&!/ocr/i.test(m.qualified)&&!m.endpoints?.includes('ocr')&&m.kind==='chat'&&m.endpoints?.includes('chat_completions'))}
  function rememberModel(value){
    model=value;quick=true
    if(current())current().model=value
    storeProjects()
    root.querySelectorAll('.modelpick').forEach(s=>s.value=value)
  }
  function metrics(p,label,v,suffix='%'){
    const r=row(p);el(r,'span','metric-name',label)
    const bar=el(r,'meter');bar.min=0;bar.max=100;bar.value=Number(v)||0
    el(r,'small','numeric',Number.isFinite(v)?Math.round(v)+suffix:'—')
  }
  function compute(p){
    const list=el(p,'div','hardware')
    for(const n of (state.nodes||[]).filter(x=>x.health_state!=='revoked')){
      const box=panel(list,n.display_name||n.id),r=n.report||{}
      text(box,[n.health_state,r.arch,when(Date.parse(r.observed_at))].filter(Boolean).join(' · '))
      metrics(box,'CPU',r.cpu_used_percent)
      metrics(box,tr('内存','RAM'),r.memory_total_mib?(1-r.memory_available_mib/r.memory_total_mib)*100:NaN)
      for(const g of r.gpus||[]){
        text(box,g.name,'cut')
        metrics(box,'GPU',g.utilization_percent)
        if(g.total_mib)metrics(box,tr('显存','VRAM'),(1-g.free_mib/g.total_mib)*100)
      }
    }
    if(!list.children.length)text(p,tr('暂无可见节点','No visible nodes'))
    const h=row(p);el(h,'h2','',tr('模型目录','Model catalog')+' · '+(state.models?.length||0))
    if(appFor('vs'))action(h,tr('管理模型','Manage models'),()=>openApp('vs','models'),'subtle','open')
    for(const m of state.models||[]){
      const r=row(p);r.classList.add('line')
      el(r,'strong','grow cut',m.qualified);el(r,'small','',m.upstream_kind+' · '+m.kind)
      if(modelList().includes(m))action(r,model===m.qualified?tr('已选','Selected'):tr('用于助手','Use in chat'),()=>{rememberModel(m.qualified);if(viviBot())openBot({model:m.qualified});else grid()})
    }
  }
  const viviBot=()=>findApp('com.ictrek.vivibot')
  // Keep the companion outside routed pages and the iframe lifecycle.
  const pet=btn(root,'seal-pet','ViviBot',null,()=>openBot())
  const portrait=el(pet,'img')
  portrait.src=ctx.assets.url('companion.png');portrait.alt='';portrait.draggable=false
  const hint=el(pet,'span')
  let dragging=null,move=null,pressed=null
  function labelPet(){
    const label=tr('把任务、文件或文字拖给我','Drop tasks, files or text here')
    pet.title='ViviBot · '+label
    pet.setAttribute('aria-label',pet.title)
    hint.textContent=label
    pet.hidden=!rail.hidden||!viviBot()||windows.get(selected)?.app.appId==='com.ictrek.vivibot'
  }
  function place(x,y){
    const box=root.getBoundingClientRect()
    pet.style.left=Math.max(0,Math.min(x,box.width-pet.offsetWidth))+'px'
    pet.style.top=Math.max(0,Math.min(y,box.height-pet.offsetHeight))+'px'
    pet.style.right=pet.style.bottom='auto'
    pet.classList.toggle('left',x<box.width/2)
  }
  pet.onpointerdown=e=>{
    if(e.button!==0)return
    const b=pet.getBoundingClientRect()
    move={x:e.clientX,y:e.clientY,dx:e.clientX-b.left,dy:e.clientY-b.top}
    pet.setPointerCapture(e.pointerId)
  }
  pet.onpointermove=e=>{
    if(!move||move.done||(!move.moved&&Math.hypot(e.clientX-move.x,e.clientY-move.y)<6))return
    move.moved=true
    const b=root.getBoundingClientRect()
    place(e.clientX-b.left-move.dx,e.clientY-b.top-move.dy)
  }
  pet.onpointercancel=()=>{move=null}
  pet.onclick=e=>{const moved=move?.moved;move=null;if(!e.detail||!moved)openBot()}
  pet.onpointerup=()=>{if(move)move.done=true}
  const resizePet=new ResizeObserver(()=>{if(!pet.hidden&&pet.style.left)place(pet.offsetLeft,pet.offsetTop)})
  resizePet.observe(root)
  function offer(node,material){
    if(!viviBot())return
    if(node.closest('.sheet'))return
    const label=tr('拖到海豹或助手面板，加入草稿','Drag to the seal or assistant panel to add to draft')
    const grip=el(node,'span','bot-grip','⠿')
    grip.title=label
    grip.setAttribute('aria-hidden','true')
    node.title=label
    if(!node.parentElement.querySelector(':scope > .bot-tip')){
      const tip=el(node.parentElement,'div','bot-tip')
      node.before(tip)
      el(tip,'span','',tr('按住 ⠿ 拖到海豹或助手面板，确认后再发送。','Drag ⠿ to the seal or assistant panel. Review before sending.'))
    }
    // A captured pointer stays on the source even across an embedded application.
    // Touch dragging starts only on the handle so the rest of the row can scroll.
    let start,ignoreClick=false
    node.ondragstart=e=>e.preventDefault()
    node.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||e.target.closest('button,input,a')&&e.target.closest('button,input,a')!==node)return
      if(e.pointerType==='touch'&&e.target!==grip)return
      ignoreClick=false
      start={x:e.clientX,y:e.clientY,id:e.pointerId}
      node.setPointerCapture(e.pointerId)
      // Safari can refocus the workspace from the bot iframe before the first move.
      // Keep the captured source mounted during that focus refresh.
      pressed=node
    }
    const target=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.bot-drop,.seal-pet,.bot-dock')
    node.onpointermove=e=>{
      if(!start||start.id!==e.pointerId||!(e.buttons&1))return
      if(!dragging&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<6)return
      dragging=material
      ignoreClick=true
      pet.classList.add('waiting')
      hint.textContent=tr('松手加入草稿','Drop to add to draft')
      dropZone.hidden=false
      rail.classList.add('receiving')
      node.classList.add('carrying')
      const hit=target(e)
      pet.classList.toggle('over',hit===pet)
      dropZone.classList.toggle('over',hit===dropZone||hit===rail)
    }
    node.onpointerup=node.onpointercancel=node.onlostpointercapture=e=>{
      if(!start||start.id!==e.pointerId)return
      // Fast Safari gestures may deliver the release without a move event.
      const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y)>=6
      const accepted=e.type==='pointerup'&&(dragging===material||moved)&&target(e)
      start=null
      if(pressed===node)pressed=null
      if(dragging!==material&&!accepted)return
      ignoreClick=true
      node.classList.remove('carrying')
      endCarry()
      if(accepted)material.file?receive([material.file]):openBot(material)
    }
    node.addEventListener('click',e=>{
      if(ignoreClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();ignoreClick=false}
    },true)
  }
  async function receive(files){
    const owner=dock,gen=generation,project=active
    const pieces=[],other=[],attachments=[]
    let size=0,total=0
    for(const f of files){
      if(!/\.(txt|md|csv|tsv|log|json|yaml|yml|xml|py|js|ts|css|html|sql|sh|toml|ini|go|rs|java|swift)$/i.test(f.name)&&!f.blob?.type.startsWith('text/')){
        try{
          if(total+(f.size||0)>8388608||attachments.length>=8)throw Error()
          const blob=await contents(f)
          if(total+blob.size>8388608)throw Error()
          total+=blob.size
          attachments.push(new File([blob],f.name,{type:blob.type||'application/octet-stream'}))
        }catch{other.push(f)}
        continue
      }
      try{
        if(f.size>65536||size+f.size>65536)throw Error()
        const data=await (await contents(f)).text()
        if(gen!==generation||project!==active||dock!==owner)return
        if(!data.trim()||data.includes('\0')||pieces.join('\n\n').length+data.length+f.name.length>11990)throw Error()
        size+=new Blob([data]).size;if(size>65536)throw Error();pieces.push(f.name+'\n'+data)
      }catch{other.push(f)}
    }
    if(gen!==generation||project!==active||dock!==owner)return
    if(pieces.length||attachments.length)openBot({text:pieces.join('\n\n'),files:attachments})
    if(other.length){
      const d=dialog('ViviBot · '+tr('传递文件','Send file'))
      text(d,tr('以下文件未加入草稿。请选择处理方式。','These files were not added to the draft. Choose an action.'))
      for(const f of other)fileRow(d,f)
    }
  }
  const dropZone=el(root,'div','bot-drop')
  dropZone.hidden=true
  dropZone.textContent=tr('松手交给 ViviBot · 仅加入草稿','Drop for ViviBot · Add to draft only')
  dropZone.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';dropZone.classList.add('over')}
  dropZone.ondragleave=()=>dropZone.classList.remove('over')
  dropZone.ondrop=take
  function endCarry(){
    dragging=null
    rail.classList.remove('receiving')
    dropZone.hidden=true
    dropZone.classList.remove('over')
    pet.classList.remove('waiting','over')
    labelPet()
  }
  function take(e){
    e.preventDefault()
    pet.classList.remove('waiting','over')
    const item=dragging
    endCarry()
    const files=Array.from(e.dataTransfer.files,localFile)
    if(item?.task)return openBot(item)
    if(item?.file)return receive([item.file])
    if(files.length)return receive(files)
    const value=item?.text||e.dataTransfer.getData('text/plain')||e.dataTransfer.getData('text/uri-list')
    if(value?.trim())openBot({text:value})
  }
  pet.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';pet.classList.add('over')}
  pet.ondragleave=()=>pet.classList.remove('over')
  pet.ondrop=take
  const rail=el(root,'section','bot-dock')
  rail.hidden=true
  const bar=el(rail,'div','bot-heading'),tools=el(rail,'div','bot-tools')
  let dock=null,botIntent=null
  function closeBot(){
    botIntent=null
    rail.hidden=true
    sidebar()
  }
  function detachBot(){
    botIntent=null
    rail.hidden=true
    dock?.detach?.()
    dock?.node.remove()
    dock=null
    if(!windows.size)releaseShell()
  }
  function returnAnswer(answer){
    const project=current()
    const d=dialog(tr('传递回答','Send answer'))
    const preview=el(d,'textarea','field')
    preview.rows=8;preview.value=answer
    const options=row(d)
    if(project)action(options,tr('追加到项目笔记','Append to project notes')+' · '+project.name,()=>{
      const next=[project.note,preview.value].filter(Boolean).join('\n\n')
      if(next.length>4000||current()!==project){preview.setCustomValidity(tr('请先缩短内容','Shorten the text first'));preview.reportValidity();return}
      project.note=next;storeProjects();d.close()
      if(!selected&&section==='projects')grid()
    },'primary','folder')
    action(options,tr('传递文件','Send file'),()=>{
      d.close();transfer(localFile(new File([preview.value],'ViviBot-'+Date.now()+'.md',{type:'text/markdown'})))
    },'subtle','file')
  }
  function dockControls(){
    if(!dock||rail.hidden)return
    bar.ondragover=e=>e.preventDefault();bar.ondrop=take
    bar.replaceChildren();tools.replaceChildren()
    const seal=el(bar,'img')
    seal.src=ctx.assets.url('seal.png');seal.alt=''
    el(bar,'strong','','ViviBot')
    el(bar,'span','',current()?.name||tr('个人工作区','Personal workspace'))
    btn(bar,'tiny',tr('收起助手','Hide assistant'),'close',closeBot)
    for(const [key,label,icon] of [['chats',tr('对话','Chats'),'clock'],['services',tr('服务','Services'),'spark'],['apps',tr('连接器','Connectors'),'home'],['cloud',tr('云电脑','Cloud PC'),'open'],['devices',tr('设备','Devices'),'menu']]){
      btn(tools,'bot-section',label,icon,()=>{
        dock.node.querySelector('iframe')?.dispatchEvent(new CustomEvent('vai:bot-section',{detail:key}))
      },true)
    }
    const upload=el(tools,'input')
    upload.type='file';upload.multiple=true;upload.hidden=true
    upload.onchange=()=>receive(Array.from(upload.files,localFile))
    btn(tools,'bot-section',tr('添加附件','Attach files'),'plus',()=>upload.click())
    if(current())action(tools,tr('引用项目','Quote project'),quoteProject,'bot-section','plus')
  }
  function quoteProject(){
    const x=current()
    if(!x)return
    openBot({text:[x.name,x.note,...x.refs.map(ref=>ref.title)].filter(Boolean).join('\n')})
  }
  function deliverBot(w){
    const frame=w.node.querySelector('iframe')
    if(!botIntent||w!==dock||!w.ready||!frame?.contentWindow||rail.hidden)return
    try{
      if(frame.contentWindow.location.pathname!=='/app/com.ictrek.vivibot/')return
      const accepted=!frame.dispatchEvent(new CustomEvent('vai:bot-open',{detail:botIntent,cancelable:true}))
      if(accepted&&(botIntent.task||botIntent.text||botIntent.files?.length))message(tr('已加入 ViviBot 草稿，请核对后发送','Added to ViviBot draft. Review before sending.'))
      if(!accepted)message(tr('请等待回答或缩短草稿后重试','Wait for the reply or shorten the draft and retry'))
      botIntent=null
    }catch{message(tr('页面不可用，请检查安装状态和权限','Page unavailable. Check installation and access.'))}
  }
  function openBot(options={}){
    const app=viviBot(),page=app?.pages.find(p=>p.pageId==='vivibot')
    if(!page){
      message('ViviBot · '+tr('页面不可用，请检查安装状态和权限','Page unavailable. Check installation and access.'))
      refresh()
      return
    }
    root.classList.remove('expanded')
    rail.hidden=false
    if(!dock){
      dock={app,page,node:el(rail,'section','surface'),path:pageKey(app,page),ready:false}
      connectWindow(dock)
    }
    dockControls();sidebar()
    if(options.task||options.transfer||options.text||options.model||options.files?.length){
      const value=options.transfer?draft:options.text||''
      botIntent={task:options.task||botIntent?.task,model:options.model||botIntent?.model||'',text:[botIntent?.text,value].filter(Boolean).join('\n\n'),files:[...(botIntent?.files||[]),...(options.files||[])]}
      deliverBot(dock)
    }
  }
  const chamber=()=>findApp('com.ictrek.openchamber')
  let agent=null,quick=false
  function disposeAgent(){
    const a=agent
    agent=null
    if(!a)return
    a.ctl.abort();a.detach?.();a.view.remove();a.panel.remove()
    if(!windows.size&&!dock)releaseShell()
  }
  // Authorize a separate view. Never navigate or read another open editor.
  async function connectAgent(showHistory=false){
    const app=chamber()
    if(!app||!user)return
    if(agent)return
    const page=app.pages.find(p=>p.pageId===app.defaultPageId)||app.pages[0]
    const entry=new URL(page.iframeSrc,location.origin)
    if(entry.origin!==location.origin||entry.pathname!=='/app/com.ictrek.openchamber/')return message(tr('请在应用中心打开 OpenChamber','Open OpenChamber in the app library'))
    const panel=document.createElement('div')
    panel.className='agent'
    const view=el(root,'div','session-view')
    view.hidden=true
    const a=agent={panel,view,entry,ctl:new AbortController(),stage:'connect',choice:''}
    action(view,tr('返回助手','Back to chat'),()=>view.hidden=true)
    repaintChat()
    const status=text(panel,tr('正在连接本机的 OpenChamber，请在 VOS 弹窗中核对授权。','Connecting to OpenChamber. Review permissions in the VOS dialog.'))
    const retry=action(panel,tr('重新连接','Reconnect'),()=>{disposeAgent();connectAgent(showHistory)})
    retry.hidden=true
    const cancel=action(panel,tr('取消连接','Cancel connection'),()=>{disposeAgent();repaintChat()})
    try{
      const api=await nativeBridge()
      if(agent!==a)return
      const f=a.frame=el(view,'iframe')
      f.title='ViviChamber';f.src=entry.href;f.hidden=true
      a.detach=api.attachIframe(f,{appId:app.appId,pageId:page.pageId})
      if(!['attached','already-attached'].includes(a.detach?.status))throw Error()
      const pause=ms=>new Promise(resolve=>ctx.setTimeout(resolve,ms))
      let base
      for(let i=0;i<240&&agent===a;i++){
        const raw=f.contentWindow?.__OPENCHAMBER_API_BASE_URL__
        if(raw){
          const doc=f.contentDocument,ready=f.contentWindow.openchamberVosReady
          if(ready){
            let state='pending'
            Promise.resolve(ready).then(()=>state='ready',()=>state='failed')
            while(state==='pending'&&agent===a&&doc===f.contentDocument&&ready===f.contentWindow.openchamberVosReady&&i<240){
              await pause(250)
              i++
            }
            if(agent!==a)return
            if(doc!==f.contentDocument||ready!==f.contentWindow.openchamberVosReady||raw!==f.contentWindow.__OPENCHAMBER_API_BASE_URL__)continue
            if(state!=='ready')throw Error()
          }
          base=new URL(raw)
          if(base.origin!==location.origin||base.search||base.hash||!/^\/app\/com\.ictrek\.openchamber\/runtime\/[A-Za-z0-9_-]+$/.test(base.pathname))throw Error()
          break
        }
        if(i===24){
          retry.hidden=false
          status.textContent=tr('正在等待授权。如果已取消，可重新连接。草稿已保留。','Waiting for authorization. Reconnect if canceled. Your draft is safe.')
        }
        await pause(250)
      }
      if(agent!==a)return
      if(!base)throw Error()
      retry.hidden=true
      a.call=async(path,body,method='POST')=>{
        if(agent!==a||!chamber()||f.contentWindow?.__OPENCHAMBER_API_BASE_URL__!==base.href)throw Error()
        const res=await fetch(base.href+'/api/'+path,{credentials:'same-origin',redirect:'error',cache:'no-store',
          signal:AbortSignal.any([a.ctl.signal,AbortSignal.timeout(30000)]),
          ...(body?{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
        if(!res.ok||agent!==a)throw Error(String(res.status))
        if(res.status===204)return
        const obj=await res.json()
        return obj.data??obj
      }
      // History and transcripts require a project, not a running provider.
      a.models=[]
      a.loadModels=async()=>{
        if(agent!==a||a.loadingModels||a.models.length)return
        a.loadingModels=true
        repaintChat()
        a.call('plugin').catch(()=>{})
        try{
          for(let i=0;i<12&&agent===a;i++){
            const models=await a.call('model?types=chat')
            if(agent!==a)return
            a.models=models.filter(m=>m.enabled!==false&&m.status!=='deprecated'&&m.providerID&&m.modelID)
            if(a.models.length)break
            await pause(1000)
          }
        }catch{/* The model button can retry without discarding the transcript. */}
        finally{
          a.loadingModels=false
          a.attemptedModels=true
          if(agent===a){
            if(a.session)matchModel()
            repaintChat()
          }
        }
      }
      a.stage='project'
      status.textContent=tr('准备 VAI Space 项目…','Preparing the VAI Space project…')
      const thread=a.thread=el(panel,'div','thread')
      const feedback=text(panel,'','feedback')
      const actions=row(panel)
      const native=action(actions,tr('完整会话','Full session'),()=>{
        if(a.session){
          const url=new URL(entry);url.searchParams.set('session',a.session)
          if(f.src!==url.href)f.src=url.href
        }
        view.hidden=false;f.hidden=false
      })
      const reset=a.reset=action(actions,tr('新会话','New chat'),()=>{
        if(a.stage!=='choose')return
        historyBox.hidden=true
        a.session=null;thread.replaceChildren();feedback.textContent=''
        reset.hidden=native.hidden=true;repaintChat()
      })
      reset.hidden=native.hidden=true
      const stop=action(actions,tr('停止','Stop'),async()=>{
        stop.disabled=true
        try{await a.call('session/'+a.session+'/interrupt',{})}
        catch{feedback.textContent=tr('请进入完整会话检查任务状态','Check task status in the full session')}
      })
      stop.hidden=true
      let projectStep='GET fs/home'
      async function ensureProject(){
        const {home}=await a.call('fs/home')
        if(typeof home!=='string'||!home.startsWith('/')||home.includes('..'))throw Error()
        const path=home.replace(/\/$/,'')+'/workspace/VAI Space'
        const readProjects=async()=>{
          projectStep='GET config/settings'
          const settings=await a.call('config/settings')
          if(!settings||typeof settings!=='object'||Array.isArray(settings)||
             (settings.projects!=null&&!Array.isArray(settings.projects)))throw Error()
          return settings
        }
        const find=s=>s.projects?.find(p=>p?.path===path&&p.id)
        let settings=await readProjects()
        let project=find(settings)
        if(project)return project
        // Explicitly scope creation to this account's workspace, independent of
        // whichever project was last active in OpenChamber.
        projectStep='POST fs/mkdir'
        const dir=await a.call('fs/mkdir?directory='+encodeURIComponent(home.replace(/\/$/,'')+'/workspace'),{path})
        if(!dir.success||dir.path!==path)throw Error()
        settings=await readProjects()
        project=find(settings)
        if(!project){
          projectStep='PUT config/settings'
          const id='path_'+btoa(String.fromCharCode(...new TextEncoder().encode(path))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
          const now=Date.now()
          const entry={id,path,label:'VAI Space',addedAt:now,lastOpenedAt:now}
          await a.call('config/settings',{projects:[...(settings.projects||[]),entry],projectAdditions:{[id]:settings.projectMembershipRevision||0}},'PUT')
          project=find(await readProjects())
        }
        if(!project?.id)throw Error()
        return project
      }
      const isVAI=s=>/^ses_[\w-]+$/.test(s.id)&&!s.time?.archived&&!s.parentID&&
        (s.location?.directory===a.project.path||s.title?.startsWith('VAI · '))
      function transcript(rows){
        const fragment=document.createDocumentFragment()
        for(const m of rows.slice().reverse()){
          if(m.type==='user')text(fragment,m.text?.replace(/^\$vos-platform [\w.-]+: /,''),'ask')
          if(m.type==='assistant'){
            const src=(m.content||[]).filter(p=>p.type==='text').map(p=>p.text).join('\n')
            if(src){
              formatAnswer(el(fragment,'div','reply'),src)
              shareReply(fragment,src)
            }
          }
        }
        return fragment
      }
      function matchModel(){
        const i=a.models.findIndex(m=>m.modelID===a.originalModel?.id&&m.providerID===a.originalModel?.providerID)
        a.choice=i<0?'':String(i)
        feedback.textContent=!a.models.length?tr('可阅读会话，加载原模型后可继续。','Read the conversation now. Load the original model to continue.'):
          i<0?tr('原模型不可用，可查看完整会话或换模型新建。','Model unavailable. View the full session or select a model for a new chat.'):a.limitMessage
      }
      async function resume(id){
        if(a.stage!=='choose')return
        a.stage='loading'
        feedback.textContent=tr('正在加载对话…','Loading conversation…')
        try{
          const path='session/'+id
          const s=await a.call(path)
          if(s.id!==id||!isVAI(s))throw Error()
          const rows=await a.call(path+'/message?limit=200&order=desc')
          if(agent!==a)return
          const fragment=transcript(rows)
          a.session=id
          a.originalModel=s.model
          thread.replaceChildren(fragment)
          a.limitMessage=rows.length===200?tr('仅显示最近 200 条记录，更多内容见完整会话。','Showing 200 recent records. See the full session for more.'):''
          matchModel()
          if(!a.models.length)a.loadModels()
          native.hidden=reset.hidden=false
          historyBox.hidden=true
        }catch{feedback.textContent=tr('无法加载，请刷新会话列表。','Failed to load. Refresh history.')}
        finally{a.stage='choose';if(agent===a)repaintChat()}
      }
      const shareReply=(parent,src)=>action(parent,tr('传递回答','Send answer'),()=>transfer(localFile(new File([src],'VAI-'+Date.now()+'.md',{type:'text/markdown'}))),'subtle','file')
      const historyBox=el(panel,'div','past')
      historyBox.hidden=true
      a.history=async()=>{
        if(a.stage!=='choose')return
        historyBox.hidden=!historyBox.hidden
        if(historyBox.hidden)return
        root.querySelector('.model-options')?.setAttribute('hidden','')
        historyBox.replaceChildren()
        const search=el(historyBox,'input','field')
        search.placeholder=tr('搜索 VAI 会话','Search VAI conversations')
        search.setAttribute('aria-label',search.placeholder)
        const list=el(historyBox,'div','past-list')
        text(list,tr('正在加载…','Loading…'))
        search.focus()
        try{
          const sessions=(await a.call('session?limit=500')).filter(isVAI).sort((x,y)=>y.time.updated-x.time.updated)
          search.oninput=()=>{
            list.replaceChildren()
            for(const s of sessions){
              const name=s.title?.replace(/^VAI · /,'')||tr('未命名','Untitled')
              if(!name.toLowerCase().includes(search.value.trim().toLowerCase()))continue
              const b=action(list,name,()=>resume(s.id),'past-item')
              b.setAttribute('aria-current',String(s.id===a.session))
              el(b,'small','',(s.location?.directory===a.project.path?'':tr('旧会话 · ','Earlier · '))+new Date(s.time.updated).toLocaleDateString())
            }
            if(!list.childElementCount)text(list,tr('未找到会话','No conversations found'))
          }
          search.oninput()
        }catch{list.replaceChildren();text(list,tr('暂时无法读取，重新打开会话记录可重试。','History unavailable. Reopen to retry.'))}
      }
      try{a.project=await ensureProject()}
      catch(error){
        if(agent!==a)return
        const reason=/^[45]\d\d$/.test(error?.message)?'HTTP '+error.message:error?.name==='TimeoutError'?'Timeout':''
        status.textContent=tr('OpenChamber 项目暂时不可用。请重新连接，或在应用里查看原会话。','OpenChamber project unavailable. Reconnect or view the original chat in the app.')+' · '+[projectStep,reason].filter(Boolean).join(' · ')
        retry.hidden=false
        action(panel,tr('查看应用','View app'),()=>{a.frame.hidden=false;view.hidden=false})
        return
      }
      if(agent!==a)return
      a.stage='choose'
      status.remove();retry.remove();cancel.remove()
      a.send=async prompt=>{
        historyBox.hidden=true
        if(!prompt||a.stage!=='choose')return
        const m=a.models[a.choice]
        if(!m)return
        a.stage='sending'
        const followups=[]
        let pending=false
        draft=''
        reset.disabled=native.disabled=true
        feedback.textContent=tr('正在连接会话…','Connecting…')
        let sent=false
        repaintChat()
        const turn=new AbortController()
        try{
          if(!a.session){
            const created=await a.call('openchamber/sessions',{projectId:a.project.id,title:'VAI · '+prompt.replace(/\s+/g,' ').slice(0,64),providerID:m.providerID,modelID:m.modelID})
            if(!/^ses_[a-zA-Z0-9_-]+$/.test(created.sessionId))throw Error()
            a.session=created.sessionId
          }
          const path='session/'+a.session
          const check=await a.call(path)
          if(check.model?.id!==m.modelID||check.model?.providerID!==m.providerID)throw Error()
          const history=()=>a.call(path+'/message?limit=200&order=desc')
          const previous=new Set((await history()).map(x=>x.id))
          const signal=AbortSignal.any([a.ctl.signal,turn.signal])
          const events=fetch(base.href+'/api/event',{signal,credentials:'same-origin',redirect:'error',headers:{Accept:'text/event-stream'}}).catch(()=>null)
          await Promise.race([events,pause(2000)])
          if(agent!==a)return
          text(thread,prompt,'ask')
          thread.closest('.desk')?.classList.add('has-chat')
          const tool=el(thread,'div','tool-progress')
          const answer=el(thread,'div','reply stream')
          const parts=new Map(),tools=new Map()
          let renderedAt=0
          const follow=()=>{thread.scrollTop=thread.scrollHeight}
          follow()
          async function watch(){
            const res=await events
            if(!res?.ok||!res.headers.get('content-type')?.includes('text/event-stream'))return
            const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
            let tail=''
            while(!signal.aborted){
              const {done,value}=await reader.read()
              if(done||signal.aborted)return
              const lines=(tail+value).split(/\r?\n/);tail=lines.pop()
              for(const line of lines){
                if(!line.startsWith('data:'))continue
                const raw=JSON.parse(line.slice(5)),event=raw.payload||raw,d=event.data
                if(d?.sessionID!==a.session)continue
                const key=d.assistantMessageID+':'+d.ordinal
                if(event.type==='session.text.delta'&&typeof d.delta==='string')parts.set(key,(parts.get(key)||'')+d.delta)
                else if(event.type==='session.text.ended'&&typeof d.text==='string')parts.set(key,d.text)
                else if(event.type.startsWith('session.tool.')){
                  if(d.name)tools.set(d.id,d.name)
                  tool.textContent=[...tools.values()].join(' · ')
                  continue
                }else if(['permission.asked','question.asked'].includes(event.type)){
                  feedback.textContent=tr('请在完整会话中答复请求','Respond in the full session')
                  continue
                }else continue
                const pinned=thread.scrollHeight-thread.clientHeight-thread.scrollTop<70
                if(performance.now()-renderedAt>85||event.type==='session.text.ended'){
                  formatAnswer(answer,[...parts.values()].join('\n'))
                  renderedAt=performance.now()
                }
                if(pinned)follow()
              }
            }
          }
          watch().catch(()=>{}) // The session log remains authoritative after a stream disconnect.
          sent=true
          const opening=prompt.split(/(?:并且|然后|并|，|,|\s+and then\s+)/i)[0]
          const service=apps.find(app=>[app.name,app.appId.split('.').pop()].some(name=>
            name?.length>=3&&prompt.toLowerCase().includes(name.toLowerCase())))
          const task=service?'$vos-platform '+service.appId.split('.').pop()+': '+prompt:prompt
          await a.call(path+'/prompt',{text:task})
          if(agent!==a)return
          if(opening!==prompt)workspaceAction(opening,true)
          a.follow=async delivery=>{
            const value=draft.trim()
            if(pending||!value||agent!==a||turn.signal.aborted||workspaceAction(value))return
            pending=true
            try{
              await a.call(path+'/prompt',{text:value,delivery})
              if(agent!==a)return
              followups.push(value)
              if(draft.trim()===value){
                draft=''
                const field=root.querySelector('.desk textarea')
                if(field){field.value='';field.focus({preventScroll:true})}
              }
              text(thread,value,'ask')
              feedback.textContent=delivery==='steer'?tr('已提交引导','Guidance submitted'):tr('已排队，等待当前回复结束','Queued for the next turn')
              follow()
            }catch{
              if(agent===a)feedback.textContent=tr('追问未确认，请在完整会话核对后再重试。','Follow-up unconfirmed. Check the full session before retrying.')
            }finally{pending=false}
          }
          repaintChat()
          native.hidden=false
          stop.hidden=stop.disabled=native.disabled=false
          feedback.textContent=tr('正在处理…','Working…')
          for(let i=0;i<600;i++){
            await pause(1500)
            const count=followups.length
            const rows=await history()
            if(pending||count!==followups.length)continue
            if(count){
              // Delivery order can differ from submission order when steering a queued turn.
              const waiting=[task,...followups]
              const recent=rows.filter(x=>!previous.has(x.id))
              for(const row of recent){
                if(row.type!=='user')continue
                const index=waiting.indexOf(row.text)
                if(index>=0)waiting.splice(index,1)
              }
              const lastUser=recent.findIndex(x=>x.type==='user')
              if(waiting.length||lastUser<1||!recent.slice(0,lastUser).some(x=>x.type==='idle'))continue
              turn.abort()
              thread.replaceChildren(transcript(rows))
              feedback.textContent=''
              follow()
              return
            }
            const start=rows.findIndex(x=>x.type==='user'&&!previous.has(x.id)&&x.text===task)
            if(start<0)continue
            const current=rows.slice(0,start).reverse()
            const content=current.filter(x=>x.type==='assistant').flatMap(x=>x.content||[])
            const final=content.filter(p=>p.type==='text').map(p=>p.text).join('\n')
            if(!current.some(x=>x.type==='idle')){
              if(!parts.size&&final)answer.textContent=final
              continue
            }
            turn.abort()
            answer.classList.remove('stream')
            answer.textContent=final||[...parts.values()].join('\n')||answer.textContent||tr('未返回正文，请查看完整会话。','No text returned. Check the full session.')
            feedback.textContent=''
            formatAnswer(answer)
            if(final)action(thread,tr('传递回答','Send answer'),()=>transfer(localFile(new File([final],'VAI-'+Date.now()+'.md',{type:'text/markdown'}))),'subtle','file')
            const norm=v=>v.toLowerCase().replace(/[\s_-]/g,'')
            for(const app of apps){
              const name=app.name||app.appId
              if(![name,app.appId.split('.').pop()].some(v=>v.length>=3&&norm(prompt+' '+final).includes(norm(v))))continue
              const page=app.pages.find(p=>p.pageId===app.defaultPageId)||app.pages[0]
              action(thread,tr('打开 ','Open ')+name,()=>go(pageKey(app,page)))
            }
            follow()
            return
          }
          throw Error()
        }catch{
          if(agent!==a)return
          if(!sent&&!draft)draft=prompt
          feedback.textContent=sent?tr('请在完整会话检查执行结果，避免重复提交。','Check the full session before resending.'):tr('会话准备失败，消息未发送。请检查 OpenChamber 工作区状态。','Session setup failed. Message not sent. Check the OpenChamber workspace.')
        }finally{
          turn.abort()
          a.follow=null
          a.stage='choose'
          stop.hidden=true
          reset.hidden=native.hidden=!a.session
          reset.disabled=native.disabled=false
          if(agent===a){
            repaintChat()
            if(!selected&&section==='desk'&&!quick)root.querySelector('.desk textarea')?.focus({preventScroll:true})
          }
        }
      }
      repaintChat()
      if(showHistory===true)a.history()
      else await a.loadModels()
    }catch{
      if(agent!==a)return
      status.textContent=tr('未连接到 OpenChamber。草稿已保留，请检查授权后重新连接。','Could not connect to OpenChamber. Draft kept. Check access and reconnect.')
      retry.hidden=false
      if(modelList().length)action(panel,tr('使用本机问答模型','Use local chat models'),()=>{disposeAgent();quick=true;repaintChat()})
      if(a.frame)action(panel,tr('查看应用','View app'),()=>{a.frame.hidden=false;view.hidden=false})
    }
  }
  function workspaceAction(prompt,keepChat=false){
    if(/[\r\n]/.test(prompt))return false
    // Only the user's command may navigate, and only to a live catalog entry.
    const local=prompt.match(/^(?:開啟|打開|開啟應用程式|открой(?:те)?\s+|открыть\s+|ouvre(?:z)?\s+|ouvrir\s+)(.+?)[。.!！]?$/iu)
      ||prompt.match(/^(.+?)(?:を開いて(?:ください)?|を開く|\s*열어줘|\s*열기|\s*열어 주세요)[。.!！]?$/u)
    const match=local||prompt.match(/^(?:(?:好的?|那就?|那么|行)[，,\s]*)?(?:能否|可不可以|可以|能不能)?(?:请帮我|帮我|请|给我|麻烦你?)?(?:在(?:当前|这里|VAI\s*空间)(?:里|中)?)?(?:打开|打開|開啟|启动|啟動|进入|進入|切换到|切換到|(?:please\s+)?(?:open|launch|switch to)\s+)(?:一下|下)?\s*(.+?)(?:吧|呀|啊|好吗|吗|please)?[。！!？?，,]*$/i)
    if(!match)return false
    const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[\s_\-「」“”"']/g,'')
    const name=match[1].replace(/^(?:分屏|同时)/,'')
    const resolve=target=>{
      const key=norm(target)
      if(!key)return []
      const exact=[],pages=[],partial=[]
      for(const app of apps){
        const page=app.pages.find(p=>p.pageId===app.defaultPageId)||app.pages[0]
        const aliases=[app.appId,app.name,app.appId.split('.').pop()].map(norm)
        if(aliases.includes(key))exact.push(pageKey(app,page))
        if(key.length>=2&&aliases.slice(1).some(x=>x.includes(key)))partial.push(pageKey(app,page))
        for(const p of app.pages)if(norm(p.title)===key)pages.push(pageKey(app,p))
      }
      return exact.length?exact:pages.length?pages:partial
    }
    const whole=resolve(name)
    const targets=whole.length?[name]:name.split(/以及|和|、|\s+and\s+/i)
    if(targets.length>2)return false
    const keys=[]
    for(const target of targets){
      const matches=resolve(target)
      if(!matches.length)return false
      if(matches.length>1){
        if(keepChat)return false
        const anchor=root.querySelector('.desk textarea')
        menu(anchor,matches.map(key=>{
          const {app,page}=lookup(key)
          return [app.name+' / '+page.title,()=>{draft='';go(key)}]
        }))
        return true
      }
      keys.push(matches[0])
    }
    if(!keepChat){
      draft=''
    }
    if(keys[1]&&keys[1]!==keys[0]){launch(keys[1]);companion=keys[1]}
    go(keys[0]);return true
  }
  async function streamReply(res,job){
    if(!res.headers.get('content-type')?.includes('text/event-stream'))return res.json()
    const reader=res.body.getReader(),decoder=new TextDecoder()
    let pending='',ended=false
    function event(chunk){
      const data=chunk.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n')
      if(!data)return
      if(data.trim()==='[DONE]'){ended=true;return}
      const value=JSON.parse(data)
      if(value.error)throw Error()
      const c=value.choices?.[0]
      if(c?.finish_reason)ended=true
      const part=c?.delta?.content
      if(typeof part!=='string'||!part||job!==chatJob)return
      job.output+=part
      const box=root.querySelector('.desk .thread')
      if(!box)return
      const follow=box.scrollHeight-box.clientHeight-box.scrollTop<60
      box.querySelector('.stream').textContent=job.output
      if(follow)box.scrollTop=box.scrollHeight
    }
    try{
      while(!ended){
        const {value,done}=await reader.read()
        pending+=decoder.decode(value,{stream:!done})
        const parts=pending.split(/\r?\n\r?\n/)
        pending=parts.pop()
        for(const part of parts)event(part)
        if(done){event(pending);break}
      }
      if(!ended)throw Error()
      return {choices:[{message:{content:job.output}}]}
    }finally{reader.cancel().catch(()=>{})}
  }
  function assistant(){
    if(viviBot())return openBot()
    home('desk')
    ctx.setTimeout(()=>root.querySelector('.desk textarea')?.focus(),80)
  }
  // Render only known Markdown tokens. Never parse model output as HTML or load remote images.
  function formatAnswer(node,source=node.textContent){
    const decode=s=>s.replace(/&(amp|lt|gt|quot|#39);/g,(_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[key]))
    function render(parent,tokens){
      for(const t of tokens){
        const nested=(tag,cls='')=>render(el(parent,tag,cls),t.tokens||[])
        switch(t.type){
          case 'space':break
          case 'heading':nested('h'+Math.min(6,t.depth+2));break
          case 'paragraph':nested('p');break
          case 'strong':case 'em':case 'del':case 'blockquote':nested(t.type);break
          case 'br':case 'hr':el(parent,t.type);break
          case 'codespan':el(parent,'code','',t.text);break
          case 'code':el(el(parent,'pre'),'code','',t.text);break
          case 'link':{
            let url
            try{url=new URL(t.href)}catch{}
            if(!url||!['https:','http:'].includes(url.protocol)){render(parent,t.tokens);break}
            const link=el(parent,'a')
            link.href=url.href;link.target='_blank';link.rel='noopener noreferrer'
            render(link,t.tokens);break
          }
          case 'list':{
            const list=el(parent,t.ordered?'ol':'ul')
            if(t.ordered)list.start=t.start
            for(const item of t.items){
              const li=el(list,'li')
              if(item.task)li.append(item.checked?'☑ ':'☐ ')
              render(li,item.tokens)
            }
            break
          }
          case 'table':{
            const table=el(el(parent,'div','md-scroll'),'table')
            const cells=(section,tag,items)=>{
              const tr=el(section,'tr')
              items.forEach((cell,i)=>{
                const td=el(tr,tag)
                td.style.textAlign=t.align[i]||'left'
                render(td,cell.tokens)
              })
            }
            cells(el(table,'thead'),'th',t.header)
            const body=el(table,'tbody')
            for(const r of t.rows)cells(body,'td',r)
            break
          }
          default:if(t.tokens)render(parent,t.tokens)
          else parent.append(decode(t.text??t.raw??''))
        }
      }
    }
    try{
      const fragment=document.createDocumentFragment()
      render(fragment,markdown.lexer(source,{gfm:true,breaks:true}))
      node.replaceChildren(fragment)
      node.classList.add('md')
    }catch{node.textContent=source}
  }
  function conversation(p){
    const box=el(p,'div','thread')
    for(const m of messages){
      const line=el(box,'div',m.role==='user'?'ask':'reply',m.content)
      if(m.role==='assistant')formatAnswer(line)
      if(m.role==='assistant')action(box,tr('传递回答','Send answer'),()=>transfer(localFile(new File([m.content],'VAI-'+Date.now()+'.md',{type:'text/markdown'}))),'subtle','file')
    }
    if(chatJob){
      text(box,chatJob.prompt,'ask')
      text(box,chatJob.output||tr('等待首段回答…','Waiting for response…'),'reply stream')
    }
    box.scrollTop=box.scrollHeight
  }
  function repaintChat(){
    if(!selected&&section==='desk')grid()
  }
  function composer(p){
    const box=el(p,'div','composer')
    const input=el(box,'textarea')
    input.rows=2;input.maxLength=12000
    const useAgent=chamber()&&!quick&&!chatJob
    input.placeholder=useAgent?tr('描述一项任务，或输入「打开 应用名」…','Describe a task or type “Open app name”…'):tr('输入问题…','Ask a question…')
    input.value=draft
    input.oninput=()=>{draft=input.value}
    const tools=row(box)
    if(viviBot())action(tools,'ViviBot',()=>openBot({transfer:true,model:quick?model:''}),'subtle bot-transfer','spark')
    btn(tools,'tiny',tr('添加文本材料','Attach text'),'plus',()=>{
      const file=document.createElement('input')
      file.type='file';file.accept='.txt,.md,.csv'
      file.onchange=async()=>{const f=file.files[0];if(f)await toDraft(localFile(f))}
      file.click()
    })
    if(useAgent){
      const a=agent
      const sending=['sending','loading'].includes(a?.stage)
      const past=action(tools,tr('会话记录','History'),()=>a?.history?a.history():connectAgent(true),'subtle show-history','clock')
      past.disabled=!!a&&a.stage!=='choose'
      if(a?.send&&!a.models.length){
        const load=action(tools,a.loadingModels?tr('正在加载模型…','Loading models…'):tr('加载模型','Load models'),()=>{
          a.panel.querySelector('.past').hidden=true
          a.loadModels()
        },'subtle load-models')
        load.disabled=sending||a.loadingModels
        if(!a.loadingModels&&a.attemptedModels)text(box,tr('模型暂不可用，点击「加载模型」重试。会话记录仍可查看。','Models unavailable. Select Load models to retry. History is still available.'),'feedback')
      }else if(a?.send){
        const selectedModel=a.models[a.choice]
        const label=m=>m.modelID.startsWith(m.providerID+'/')?m.modelID.slice(m.providerID.length+1):m.modelID
        const pick=action(tools,selectedModel?label(selectedModel):tr('选择模型','Choose model'),toggle,'subtle load-models')
        pick.disabled=sending
        const list=el(box,'div','model-options')
        const search=el(list,'input','field')
        search.type='search';search.placeholder=tr('搜索模型或供应商','Search models or providers')
        search.setAttribute('aria-label',search.placeholder)
        const choices=el(list,'div','choices')
        function toggle(){
          a.panel.querySelector('.past').hidden=true
          list.hidden=!list.hidden
          pick.setAttribute('aria-expanded',String(!list.hidden))
          if(!list.hidden)search.focus()
        }
        list.hidden=!!selectedModel||!a.panel.querySelector('.past').hidden
        pick.setAttribute('aria-expanded',String(!list.hidden))
        function filterModels(){
          const term=search.value.trim().toLowerCase()
          choices.replaceChildren()
          for(const [i,m] of a.models.entries()){
            if(!(m.providerID+' '+m.modelID).toLowerCase().includes(term))continue
            const b=action(choices,label(m),()=>{
              if(a.stage!=='choose')return
              const change=a.choice!==String(i)
              if(change&&a.session&&!window.confirm(tr('换模型会新建会话，原会话保存在 OpenChamber。继续吗？','Switch models in a new chat? The existing session stays in OpenChamber.')))return
              a.choice=String(i)
              if(change&&a.session)a.reset.click()
              else repaintChat()
              root.querySelector('.desk textarea')?.focus()
            },'agent-model')
            b.setAttribute('aria-pressed',String(m===selectedModel))
            b.title=m.providerID+' / '+m.modelID
            el(b,'small','',m.providerID)
          }
          if(!choices.childElementCount)text(choices,tr('没有匹配的模型','No matching models'))
        }
        filterModels()
        search.oninput=filterModels
        search.onkeydown=e=>{
          if(e.key==='Enter'&&!e.isComposing){e.preventDefault();choices.querySelector('button')?.click()}
          if(e.key==='Escape'){e.preventDefault();toggle();pick.focus()}
        }
      }else{
        const load=action(tools,a?tr('连接中…','Connecting…'):tr('选择模型','Choose model'),connectAgent,'subtle load-models')
        load.disabled=!!a
      }
      if(a?.follow){
        input.placeholder=tr('补充要求或继续提问…','Add guidance or ask a follow-up…')
        tools.classList.add('following')
        const steer=action(tools,tr('引导','Steer'),()=>a.follow?.('steer'),'subtle steer')
        steer.title=tr('将补充要求交给正在执行的任务','Guide the running task')
        const queue=action(tools,tr('排队发送','Queue'),()=>a.follow?.('queue'),'primary queue')
        input.onkeydown=e=>{
          if(e.key!=='Enter'||e.shiftKey||e.isComposing)return
          e.preventDefault()
          if(!e.repeat)(e.metaKey||e.ctrlKey?steer:queue).click()
        }
        text(box,tr('回车排队 · Ctrl / ⌘ + 回车引导当前任务 · Shift + 回车换行','Enter queues · Ctrl / ⌘ + Enter steers · Shift + Enter adds a line'),'cost-note')
        return
      }
      const start=btn(tools,'send',tr('发送','Send'),'send',()=>{
        const prompt=draft.trim()
        if(workspaceAction(prompt))return
        if(!a)return connectAgent()
        if(!a.choice){const list=box.querySelector('.model-options');if(!list||list.hidden)box.querySelector('.load-models').click();list?.querySelector('input')?.focus();return}
        if(!prompt){input.focus();return}
        a.send(prompt)
      })
      start.disabled=!!sending
      if(a?.send)text(box,tr('使用当前账号的工具权限。外部模型可能联网并计费。','Tools use your account permissions. External models may incur charges.'),'cost-note')
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();start.click()}}
      return
    }
    const s=choose(tools,tr('对话模型','Chat model'));s.classList.add('modelpick')
    option(s,'',tr('选择模型','Choose a model'))
    for(const m of modelList())option(s,m.qualified,m.qualified+' · '+m.upstream_kind)
    if(chamber())option(s,'@more',tr('更多模型…','More models…'))
    s.value=modelList().some(m=>m.qualified===model)?model:''
    s.onchange=()=>{
      if(s.value==='@more'){quick=false;repaintChat();if(!agent)connectAgent();return}
      rememberModel(s.value)
    }
    if(messages.length)btn(tools,'tiny',tr('清空本次对话','Clear chat'), 'close',()=>{if(!chatJob){messages=[];repaintChat()}})
    const send=btn(tools,'send',chatJob?tr('停止等待','Stop waiting'):tr('发送','Send'),chatJob?'close':'send',async()=>{
      if(chatJob){chatJob.abort();return}
      if(workspaceAction(draft.trim()))return
      const m=modelList().find(x=>x.qualified===model)
      if(!m)return message(tr('请先选择可用的对话模型','Choose an available chat model first'))
      if(!draft.trim()){input.focus();return}
      if(m.upstream_kind!=='local'&&!window.confirm(tr('将本次对话和材料发送到所选上游，可能产生费用。继续吗？','Send this conversation and materials to the selected upstream? Charges may apply.')+'\n'+m.qualified))return
      const prompt=draft.trim(),stamp=generation
      const payload=[...messages.slice(-10),{role:'user',content:prompt}]
      const job=new AbortController();job.prompt=prompt;job.output='';chatJob=job;draft='';repaintChat()
      try{
        const answer=await request(vs+'/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:m.qualified,messages:payload,stream:true,max_tokens:2048,
          reasoning_effort:m.reasoning_control?.format==='openai'&&typeof m.reasoning_control.efforts?.off==='string'?m.reasoning_control.efforts.off:undefined}),signal:job.signal},false,job)
        const reply=answer.choices?.[0]?.message?.content
        if(typeof reply!=='string'||!reply.trim())throw Error('empty')
        if(stamp===generation)messages=[...payload,{role:'assistant',content:reply}]
      }catch(e){
        if(stamp===generation){if(job.output)messages=[...payload,{role:'assistant',content:job.output+tr('\n[已中断]','\n[Interrupted]')}];draft=prompt;message(job.signal.aborted?tr('已停止等待','Stopped waiting'):failure(e))}
      }finally{if(stamp===generation){chatJob=null;repaintChat()}}
    })
    input.disabled=!!chatJob;s.disabled=!!chatJob
    if(!modelList().length&&!busy)text(box,tr('暂无对话模型，请在「模型与算力」检查权限与部署。','No chat model available. Check permissions and deployment in Models & compute.'))

    input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send.click()}}
  }
  // Finder and app URLs are constructed from the active grant, never from a
  // download URL returned by an app or from a saved project.
  const segment=s=>typeof s==='string'&&!!s&&!/[\\/\u0000-\u001f]/.test(s)&&s!=='.'&&s!=='..'
  async function readSource(path,body,format='json'){
    const stamp=generation,controller=new AbortController()
    controllers.add(controller)
    const timer=ctx.setTimeout(()=>controller.abort(),format==='schema'?8000:60000)
    try{
      const token=await ctx.platform.auth.getAccessToken()
      if(!token||stamp!==generation||dead)throw Error('401')
      const headers={Authorization:'Bearer '+token}
      if(body)headers['Content-Type']='application/json'
      const res=await fetch(path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
        credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal})
      if(!res.ok)throw Error(String(res.status))
      const mime=res.headers.get('content-type')||''
      if(format==='schema'&&!mime.includes('json'))throw Error()
      const binary=format==='file',limit=binary?20971520:8388608
      if(Number(res.headers.get('content-length'))>limit)throw Error('413')
      const reader=res.body.getReader(),chunks=[]
      let size=0
      for(;;){
        const {value,done}=await reader.read()
        if(done)break
        size+=value.length
        if(size>limit){await reader.cancel();throw Error('413')}
        chunks.push(value)
      }
      if(stamp!==generation||dead)throw Error('401')
      const blob=new Blob(chunks,{type:mime})
      if(binary){
        if(mime.includes('json')){
          const e=await blob.text().then(JSON.parse).catch(()=>null)
          if(e?.code&&('msg' in e||'message' in e))throw Error(String(e.code))
        }
        return blob
      }
      const raw=await blob.text()
      if(format!=='index')return JSON.parse(raw)
      const frames=raw.trim().startsWith('{')?[raw]:raw.split(/\r?\n/).filter(s=>s.startsWith('data:')).map(s=>s.slice(5))
      if(!frames.length)throw Error()
      return frames.flatMap(line=>{
        const {code,data}=JSON.parse(line)
        if(code!==0||!Array.isArray(data?.files))throw Error(String(code))
        return data.files
      })
    }finally{controllers.delete(controller);ctx.clearTimeout(timer)}
  }
  async function finderRoots(kind){
    const type=kind==='v'?'volumes/list':kind==='p'?'list-public-directories':''
    const route=type?'users/'+type:'directories/shares/list'
    const owner=type?{user_id:user}:{target_user_id:user}
    const result=new Map(),stamp=generation
    for(let page=1;stamp===generation&&!dead;page++){
      const {code,data}=await readSource('/v1000/nas/'+route,{...owner,page_num:page,page_size:100})
      const rows=Array.isArray(data)?data:data?.data
      if(code!==0||!Array.isArray(rows))throw Error(String(code))
      for(const item of rows){
        if(kind==='s'&&item.state!=='active')continue
        const id=kind==='p'?item.public_directory_uuid:item.uuid
        if(!/^[\w-]+$/.test(id||''))continue
        const name=kind==='p'?item.public_directory_name:kind==='s'?item.share_name||item.source_dirname:item.nick_name||item.name
        result.set(id,{adapter:kind+'_'+id,name:name||id})
      }
      if(!rows.length||page>=(data.pages||Math.ceil(data.total/100)||1))break
    }
    return [...result.values()]
  }
  function finderURL(action,adapter,path){
    return '/v1000/finder_next/'+action+'?'+new URLSearchParams({adapter,path,...(action==='index'?{filter:''}:{})})
  }
  async function folderItems({adapter,name},parts){
    const path=adapter+'://'+parts.join('/')
    const rows=await readSource(finderURL('index',adapter,path),null,'index')
    const entries=new Map()
    for(const item of rows){
      if(!segment(item.basename)||!['dir','file'].includes(item.type))continue
      const full=adapter+'://'+[...parts,item.basename].join('/')
      if(item.path!==full)continue
      entries.set(full,{name:item.basename,source:name,size:item.file_size,folder:item.type==='dir',
        read:()=>readSource(finderURL('download',adapter,full),null,'file')})
    }
    return [...entries.values()].sort((a,b)=>Number(b.folder)-Number(a.folder)||a.name.localeCompare(b.name))
  }
  // Match read-only collection/item pairs advertised by the same installed app.
  // Never use servers, links, or external references from an OpenAPI document.
  async function collections(app){
    const id=app.appId
    if(!/^[\w-]+(?:\.[\w-]+)+$/.test(id))return []
    const stamp=generation
    for(const mount of ['/api/','/app/']){
      const base=mount+id
      for(const suffix of ['/openapi.json','/api/openapi.json','/api/v1/openapi.json']){
        if(dead||generation!==stamp)return []
        let spec
        try{spec=await readSource(base+suffix,null,'schema')}catch(e){
          if(e.name==='AbortError')throw e
          continue
        }
        if(!String(spec?.openapi).startsWith('3.')||!spec.paths)continue
        const prefix=base+suffix.slice(0,-'/openapi.json'.length)
        const root=spec.servers?.some(s=>s.url===prefix)?prefix:base
        const paths=Object.keys(spec.paths).filter(path=>{
          const item=spec.paths[path],op=item?.get
          return op&&!op.deprecated&&!op.requestBody&&/^\/[\w{}./-]+$/.test(path)&&!path.includes('..')&&!path.includes('//')&&
            !/\/(?:admin|internal|private|tokens?|secrets?|credentials?|keys?|config|system)(?:\/|$)/i.test(path)&&
            ![...(item.parameters||[]),...(op.parameters||[])].some(p=>p.required&&p.in!=='path')
        })
        const sources=[]
        for(const path of paths){
          if(path.includes('{'))continue
          const candidates=paths.filter(p=>p.startsWith(path+'/')&&/^\{\w+\}(?:\/(?:file|download|artifact|content|raw|\{filename\}))?$/.test(p.slice(path.length+1)))
          const download=candidates.find(p=>/\/(file|download|artifact|content|raw)$/.test(p))||
            candidates.find(p=>/\{filename\}$/.test(p)||/\/(files|outputs|images|media|assets|attachments|artifacts|recordings)$/.test(path)||
              Object.keys(spec.paths[p].get.responses?.['200']?.content||{}).some(t=>/^(image|audio|video)\/|octet-stream|pdf/.test(t)))
          if(!download||[of,im+'/outputs'].includes(root+path))continue
          const params=spec.paths[path].get.parameters||[]
          const pageKey=params.find(p=>p.in==='query'&&['page','page_num'].includes(p.name))?.name
          sources.push({path:root+path,download:root+download,name:app.name+' · '+path.split('/').pop(),app,pageKey})
        }
        if(sources.length)return sources
      }
    }
    return []
  }
  async function appItems(source){
    const {app,path,download}=source
    const active=()=>apps.some(a=>a.appId===app.appId)
    if(!active())throw Error('403')
    const rows=[],stamp=generation
    for(let page=null;;){
      const out=await readSource(page===null?path:path+'?'+new URLSearchParams({[source.pageKey]:page}))
      if(!active()||generation!==stamp||dead)throw Error('403')
      const data=out?.data??out
      const batch=Array.isArray(data)?data:data?.items??data?.files??data?.results??data?.[path.split('/').pop()]
      if(!Array.isArray(batch))throw Error()
      rows.push(...batch)
      const current=Number(data[source.pageKey]??out[source.pageKey])
      if(!batch.length||!source.pageKey||!(rows.length<Number(data.total??out.total))||!Number.isInteger(current))break
      if(page!==null&&page!==current)throw Error()
      page=current+1
    }
    const files=[]
    for(const item of rows){
      if(!item||typeof item!=='object')continue
      const names=Array.isArray(item.outputs)?item.outputs:[item.filename??item.file_name??item.name??item.basename]
      for(const filename of names){
        const name=filename||item.title||item.id||item.job_id
        if(!segment(String(name??'')))continue
        let valid=true
        const url=download.replace(/\{(\w+)\}/g,(_,key)=>{
          const value=key==='filename'?filename:item[key]??item.id??item.uuid
          if(value==null||!segment(String(value))){valid=false;return ''}
          return encodeURIComponent(value)
        })
        if(valid)files.push({name:String(name),size:item.size??item.file_size,source:app.name,read:()=>{
          if(!active())throw Error('403')
          return readSource(url,null,'file')
        }})
      }
    }
    if(rows.length&&!files.length)throw Error()
    return files
  }
  function dataFiles(){
    return [
      ...(state.audio||[]),
      ...(state.transcripts||[]).map(t=>({type:'voice',name:(t.name||t.id)+'.txt',read:async()=>{
        const {result}=await request(voice,voiceBody('transcript.read',{id:t.id}))
        if(typeof result?.text!=='string')throw Error()
        return new Blob([result.text],{type:'text/plain'})
      }})),
      ...(state.office||[]).map(f=>({name:f.name,size:f.size,type:'of',key:'office/'+f.name,path:of+'/'+esc(f.name)})),
      ...(state.outputs||[]).map(f=>({name:f.filename,size:f.size,type:'im',task:f.job_id,key:'output/'+f.job_id+'/'+f.filename,path:im+'/outputs/'+esc(f.job_id)+'/'+esc(f.filename)}))
    ]
  }
  const localFile=f=>({name:f.name,size:f.size,blob:f})
  async function contents(f){
    if(f.size>20971520)throw Error('413')
    const data=f.blob||await (f.read?f.read():request(f.path,{},true))
    if(!data.size||data.size>20971520)throw Error('413')
    return data
  }
  async function toDraft(f){
    const gen=generation
    try{
      const data=await (await contents(f)).text()
      if(gen!==generation)return
      if(chatJob||!data.trim()||data.length+draft.length+f.name.length>11990)return message(tr('请等待回答，材料与输入合计不超过 12000 字符','Wait for chat. Text must fit the 12,000 character input.'))
      draft+=(draft?'\n':'')+f.name+'\n'+data
      root.querySelectorAll('.composer textarea').forEach(v=>v.value=draft)
      root.querySelectorAll('.sheet[open]').forEach(d=>d.close())
      if(viviBot())openBot({text:f.name+'\n'+data});else assistant()
    }catch(e){if(gen===generation)message(failure(e))}
  }
  function transfer(f){
    const d=dialog(tr('传递文件','Send file'))
    text(d,f.name+' · '+(Number.isFinite(f.size)?Math.ceil(f.size/1024)+' KB':'—'),'mono')
    const s=choose(d,tr('目标应用','Destination'))
    const office=/\.(docx?|pptx?|xlsx?|pdf|odt|ods|odp|csv|txt|md)$/i.test(f.name)
    if(office&&appFor('of'))option(s,'of','V-Office · '+tr('新建副本','New copy'))
    if(/\.(png|jpe?g|webp)$/i.test(f.name)&&appFor('im'))option(s,'im','Image Studio · '+tr('参考图','Reference image'))
    if(/\.(txt|md|csv)$/i.test(f.name))option(s,'chat',tr('助手草稿','Chat draft'))
    for(const b of state.bases||[])option(s,'kb/'+b.id,'HybRAG · '+b.name)
    if(!s.length||f.size>20971520){s.remove();text(d,tr('没有兼容的目标或文件超过 20 MiB','No compatible target or file exceeds 20 MiB'));return}
    const warning=text(d,'')
    s.onchange=()=>{warning.textContent=s.value.startsWith('kb/')?tr('会导入所选知识库，成员可能可见，并可能触发模型处理费用。','Imports into this library. Members may see it and processing may incur charges.'):s.value==='chat'?tr('仅加入草稿，发送前可编辑。','Adds editable text without sending.'):tr('保留原文件，创建独立副本。','Creates a copy and keeps the original.')}
    s.onchange()
    const result=text(d,'','feedback')
    const gen=generation
    const send=action(d,tr('确认传递','Confirm transfer'),async()=>{
      const target=s.value
      if(target==='chat'){d.close();await toDraft(f);return}
      send.disabled=s.disabled=true
      result.textContent=tr('传递中…','Sending…')
      try{
        const blob=await contents(f)
        if(gen!==generation||!d.open)return
        let receipt=''
        if(target==='of'){
          const name='VAI-'+Array.from(crypto.getRandomValues(new Uint32Array(2)),x=>x.toString(16)).join('')+'-'+f.name
          const v=await request(of+'/'+esc(name)+'?if-match-token=new',{method:'PUT',body:blob,headers:{'Content-Type':'application/octet-stream'}})
          if(v.unchanged||v.name!==name||v.size!==blob.size)throw Error()
          receipt=name
        }else{
          const data=new FormData();data.append('file',blob,f.name)
          const v=await request(target==='im'?im+'/inputs':kb+'/'+esc(target.slice(3))+'/knowledge/file',{method:'POST',body:data})
          receipt=target==='im'?v.input_id:v.data?.id
          if(!receipt)throw Error()
        }
        if(gen!==generation)return
        result.textContent=tr('已提交 · ','Submitted · ')+receipt
        send.remove()
        action(d,tr('打开目标应用','Open destination'),()=>{root.querySelectorAll('.sheet[open]').forEach(x=>x.close());openApp(target.split('/')[0])},'primary','open')
        loadData()
      }catch(e){result.textContent=failure(e)+tr('。重试前请先核对目标应用。',' Check the destination before retrying.');send.disabled=s.disabled=false}
    },'primary','send')
  }
  function fileRow(p,f){
    const r=row(p);r.classList.add('line')
    offer(r,{file:f})
    if(viviBot()&&!p.closest('.sheet'))action(r,'ViviBot',()=>receive([f]),'subtle','spark')
    const name=el(r,'div','grow')
    el(name,'strong','cut',f.name)
    el(name,'small','',(f.source||appFor(f.type)?.name||tr('材料','Material'))+' · '+(Number.isFinite(f.size)?Math.ceil(f.size/1024)+' KB':'—'))
    if(current()&&f.key)btn(r,'tiny',tr('加入项目','Add to project'),'plus',()=>attachRef({key:f.key,title:f.name}))
    if(/\.(png|webp|jpe?g)$/i.test(f.name))action(r,tr('预览','Preview'),async()=>{
      try{
        const blob=await contents(f)
        if(!r.isConnected)return
        const d=dialog(f.name,true),img=el(d,'img','preview')
        const url=URL.createObjectURL(blob)
        img.alt=f.name;img.onerror=()=>text(d,tr('图片无法显示','Cannot display image'))
        img.src=url
        d.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
      }catch(e){message(failure(e))}
    })
    action(r,tr('传递','Send'),()=>transfer(f),'subtle','send')
    action(r,tr('下载','Download'),async()=>{
      try{
        const a=document.createElement('a');a.href=URL.createObjectURL(await contents(f));a.download=f.name;a.click()
        window.setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      }catch(e){message(failure(e))}
    },'subtle','down')
  }
  function files(p){
    const picker=el(p,'input');picker.type='file';picker.hidden=true
    picker.onchange=()=>{if(picker.files.length)transfer(localFile(picker.files[0]));picker.value=''}
    const zone=action(p,tr('拖放文件，或选择本地文件','Drop a file or choose a local file'),()=>picker.click(),'drop','plus')
    zone.ondragover=e=>e.preventDefault()
    zone.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])transfer(localFile(e.dataTransfer.files[0]))}
    text(p,tr('浏览当前账户可用的目录和应用文件。拖到 ViviBot 可添加到草稿，传递上限 20 MiB。','Browse folders and app files for this account. Drag to ViviBot to draft a message. Transfer limit: 20 MiB.'))
    const sources=el(p,'div','sources'),buttons=row(p)
    const all=tr('应用文件','App files')
    const pickerApp=choose(buttons,all)
    option(pickerApp,'',all)
    const other=el(p,'details','muted')
    el(other,'summary','',tr('在原应用中查看','Browse in the app'))
    const shortcuts=row(other)
    for(const app of apps)action(shortcuts,app.name,()=>launch(pageKey(app,app.pages[0])),'subtle','open')
    const loc=row(p)
    const input=el(p,'input','field');input.placeholder=tr('搜索文件','Search files')
    const list=el(p,'div')
    const stamp=generation,discovered=[]
    const live=()=>p.isConnected&&generation===stamp&&!dead
    let selectedRoot=null,parts=[],items=null,version=0,pending=false,problem='',discovery=0
    const warnings=el(p,'div','muted')
    const renderFiles=()=>{
      warnings.textContent=['office','outputs','transcripts'].filter(k=>issues[k]).map(k=>({office:'V-Office',outputs:'Image Studio',transcripts:'V-Voice'})[k]+' · '+issues[k]).join(' / ')
      list.replaceChildren()
      if(pending)return text(list,tr('正在加载…','Loading…'))
      if(problem){
        text(list,problem)
        action(list,tr('重试','Retry'),()=>open(selectedRoot,parts),'subtle','refresh')
        return
      }
      const needle=input.value.trim().toLowerCase()
      const rows=items??dataFiles()
      for(const f of rows.filter(x=>x.name.toLowerCase().includes(needle))){
        if(f.folder)action(list,f.name,()=>open(selectedRoot,[...parts,f.name]),'folder-link','folder')
        else fileRow(list,f)
      }
      if(!list.children.length)text(list,needle?tr('没有匹配的文件','No matching files'):items?tr('此目录为空','This folder is empty'):busy?tr('正在加载…','Loading…'):tr('请选择上方目录或应用查看文件','Choose a folder or app above to browse files'))
    }
    input.oninput=renderFiles
    async function open(entry,dir=[]){
      const seq=++version
      selectedRoot=entry;parts=dir;problem='';pending=!!entry;items=null
      input.value='';loc.replaceChildren()
      pickerApp.value=entry?.path||''
      for(const b of sources.querySelectorAll('button'))b.setAttribute('aria-pressed',String(!!entry&&b.dataset.adapter===entry.adapter))
      if(entry){
        action(loc,all,()=>open(null),'subtle','home')
        action(loc,entry.name,()=>open(entry),'subtle',entry.adapter?'folder':'file')
        dir.forEach((name,i)=>action(loc,'› '+name,()=>open(entry,dir.slice(0,i+1)),'subtle',null))
      }
      renderFiles()
      if(!entry)return
      try{
        const rows=entry.adapter?await folderItems(entry,dir):await appItems(entry)
        if(live()&&version===seq)items=rows
      }catch(e){if(live()&&version===seq)problem=failure(e)}
      finally{if(live()&&version===seq){pending=false;renderFiles()}}
    }
    pickerApp.onchange=()=>open(discovered.find(s=>s.path===pickerApp.value)||null)
    async function roots(kind,title,box,seq){
      box.replaceChildren()
      el(box,'strong','',title)
      const links=row(box)
      text(links,tr('正在加载…','Loading…'))
      try{
        const dirs=await finderRoots(kind)
        if(!live()||seq!==discovery)return
        links.replaceChildren()
        for(const entry of dirs){
          const b=action(links,entry.name,()=>open(entry),'pill','folder')
          b.dataset.adapter=entry.adapter
        }
        if(!dirs.length)text(links,tr('暂无可用目录','No folders available'))
      }catch(e){
        if(!live()||seq!==discovery)return
        links.replaceChildren()
        text(links,failure(e))
        action(links,tr('重试','Retry'),()=>roots(kind,title,box,seq),'subtle','refresh')
      }
    }
    const info=el(buttons,'span','muted')
    async function discover(){
      const seq=++discovery
      sources.replaceChildren();pickerApp.length=1;discovered.length=0
      for(const [kind,title] of [['v',tr('个人目录','Personal')],['p',tr('公共目录','Public')],['s',tr('他人共享给我','Shared with me')]])
        roots(kind,title,el(sources,'section'),seq)
      info.textContent=tr('正在查找应用文件…','Finding app files…')
      const queue=[...apps]
      let failed=0
      async function worker(){
        while(queue.length&&live()&&seq===discovery){
          const app=queue.shift()
          try{
            const entries=await collections(app)
            if(!live()||seq!==discovery)return
            for(const entry of entries){
              discovered.push(entry)
              option(pickerApp,entry.path,entry.name)
            }
          }catch{failed++}
        }
      }
      await Promise.all(Array.from({length:4},worker))
      if(live()&&seq===discovery)info.textContent=failed?tr('部分数据不可用','Some sources unavailable')+' · '+failed:tr('未列出的文件请在原应用中查看','For unlisted files, open the original app')
    }
    action(buttons,tr('刷新','Refresh'),()=>refresh(true),'subtle','refresh')
    p.refreshSources=()=>{if(selectedRoot)open(null);discover()}
    renderFiles()
    discover()
  }
  function projectView(p){
    const r=row(p),input=el(r,'input','field')
    input.placeholder=tr('新项目名称','New project name');input.maxLength=48
    const create=action(r,tr('新建项目','New project'),()=>{
      const name=input.value.trim()
      if(!name||projects.some(x=>x.name===name)){input.focus();return}
      switchTo(Date.now().toString(36),name)
    },'primary','plus')
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)create.click()}
    function switchTo(id,name){
      if(chatJob)return message(tr('请先停止等待或完成对话','Finish or stop chat first'))
      if((draft||messages.length)&&!window.confirm(tr('切换会清空本次对话和草稿。继续吗？','Clear chat and draft to switch projects?')))return
      if(agent?.stage==='sending')return message(tr('正在提交任务','Submitting task'))
      disposeAgent()
      if(name)projects.push({name,id,refs:[],paths:[],model})
      detachBot();active=id;model=current()?.model||'';draft='';messages=[];storeProjects();render()
    }
    const tabs=row(p)
    for(const x of [{id:'',name:tr('个人工作区','Personal workspace')},...projects])
      action(tabs,x.name,()=>switchTo(x.id),'tab'+(active===x.id?' on':''))
    const x=current()
    if(!x){text(p,tr('新建一个项目后，可关联任务、文件和窗口组合。','Create a project to group tasks, files and windows.'));return}
    const box=panel(p,x.name)
    text(box,tr('保存在此浏览器当前账号。只保存入口和引用，不保存编辑内容、文件副本或对话。','Local to this browser and account. Stores links only, not edits, file copies or conversations.'))
    const tools=row(box)
    action(tools,tr('保存当前窗口','Save open windows'),()=>{
      x.paths=[...windows.keys()];x.pair=[lastFocus,lastPair];x.model=model;storeProjects();grid()
    },'subtle','folder')
    if(x.paths.length)action(tools,tr('恢复窗口','Restore windows')+' · '+x.paths.length,()=>{
      const valid=x.paths.filter(path=>lookup(path))
      if(valid.length!==x.paths.length)message(tr('已跳过不可用的页面','Skipped unavailable pages'))
      valid.forEach(launch)
      const [first,second]=x.pair||[]
      companion=valid.includes(second)?second:''
      if(valid.length)go(valid.includes(first)?first:valid[0])
    },'primary','open')
    action(tools,tr('移除项目','Remove project'),()=>{
      if(chatJob||!window.confirm(tr('移除此项目的本地引用？不会删除原文件或任务。','Remove these local references? Original files and tasks will remain.')))return
      detachBot();projects=projects.filter(y=>x!==y);active='';messages=[];draft='';storeProjects();render()
    })
    for(const path of x.paths)text(box,lookup(path)?.page.title||path)
    const all=[...groupsOfWork(),...dataFiles()]
    for(const ref of x.refs){
      const item=all.find(y=>y.key===ref.key),r=row(box)
      action(r,ref.title+(item?'':tr(' · 暂不可用',' · Unavailable')),()=>{if(item)item.name?transfer(item):details(item)},'subtle')
      btn(r,'tiny',tr('移除引用','Unlink'),'close',()=>{x.refs=x.refs.filter(y=>y!==ref);storeProjects();grid()})
    }
    const note=el(box,'textarea','field');note.placeholder=tr('项目笔记','Project notes');note.maxLength=4000;note.value=x.note||''
    note.oninput=()=>{x.note=note.value;storeProjects()}
    if(viviBot())action(box,tr('引用项目','Quote project')+' · ViviBot',quoteProject,'subtle','spark')
  }
  let lastFocus='',lastPair=''
  function updatePanels(){
    const list=body.querySelector('.tasks')
    if(list)drawTasks(list,section==='desk')
    // The account's file list can arrive after the user starts filtering it.
    body.querySelector('.sheetpage.files input.field')?.oninput()
    for(const s of root.querySelectorAll('.modelpick')){
      s.length=1
      for(const m of modelList())option(s,m.qualified,m.qualified+' · '+m.upstream_kind)
      if(chamber())option(s,'@more',tr('更多模型…','More models…'))
      s.value=modelList().some(m=>m.qualified===model)?model:''
    }
  }
  function workspace(){
    const p=el(body,'div','sheetpage '+section)
    if(section==='desk'){
      const lead=el(p,'div','lead')
      const img=el(lead,'img');img.src=ctx.assets.url('prism.png');img.alt=''
      el(lead,'h1','',current()?.name||tr('今天想做什么？','What would you like to do?'))
      if(chamber()&&!quick&&!chatJob){
        if(agent){p.append(agent.panel);if(agent.thread)agent.thread.scrollTop=agent.thread.scrollHeight}
      }else conversation(p)
      p.classList.toggle('has-chat',!!p.querySelector('.thread:not(:empty)'))
      composer(p)
      const links=row(p)
      for(const [a,b,t] of [['voice','kb',tr('转写与知识库','Transcribe & index')],['mt','of',tr('会议与文档','Meeting & documents')],['im','of',tr('图像与排版','Images & layout')]]){
        if(appFor(a)&&appFor(b))action(links,t,()=>splitApps(a,b),'pill','split')
      }
      const dock=el(p,'div','dock')
      const ordered=[...new Set([...favorites,...recent.map(k=>lookup(k)?.app.appId),...Object.keys(ids).map(k=>appFor(k)?.appId),...apps.map(a=>a.appId)])]
      for(const a of ordered.map(findApp).filter(Boolean).slice(0,7)){
        const b=btn(dock,'dockitem',a.name,null,()=>go(pageKey(a,a.pages.find(x=>x.pageId===a.defaultPageId)||a.pages[0])))
        mark(b,a);el(b,'span','cut',a===appFor('vs')?'V-Scheduler':a.name)
      }
      const h=row(p)
      el(h,'h2','',tr('继续工作','Continue working'))
      action(h,tr('全部任务','All tasks'),()=>home('tasks'),'subtle','open')
      drawTasks(el(p,'div','tasks'),true)
      const online=state.nodes?.filter(n=>n.health_state==='ready').length
      if(online!=null)action(p,online+tr(' 个就绪节点',' nodes ready')+'  ·  '+modelList().length+tr(' 个对话模型',' chat models'),()=>home('compute'),'subtle','cpu')
    }else{
      el(p,'h1','',sections.find(x=>x[0]===section)[1]())
      ;({tasks:drawTasksPage,files,projects:projectView,compute})[section](p)
    }
    if(section!=='files'&&Object.keys(issues).length){
      const status=el(p,'details','muted')
      el(status,'summary','',tr('部分数据不可用','Some sources unavailable')+' · '+Object.keys(issues).length)
      for(const [key,error] of Object.entries(issues))text(status,(key==='transcripts'?tr('语音转写','Transcripts'):key.split('-')[0])+' · '+error)
    }
  }
  function help(d){
    for(const line of [
      tr('文件传递按登录账户列出个人、公共和收到的共享目录。选择文件夹进入，点击上级路径返回。应用文件使用可用的列表和下载接口，未列出的内容请到原应用查看。','Files shows personal, public and shared folders for your account. Open a folder and use the path to return. App files use available list and download APIs. Open the original app for other files.'),
      tr('在当前页面打开 ViviBot，引用任务或项目后检查草稿再发送。可将回答追加到项目笔记或传递为文件。公共 API 不变。','Open ViviBot alongside your work, quote a task or project and review the draft before sending. Append the answer to project notes or transfer it as a file. The public API is unchanged.'),
      tr("打开多页面应用后，点顶部标题选择页面。切换时已打开的页面会保留。V-Scheduler 首次使用需确认 VOS 授权，取消后可重试连接。","In a multi-page app, select the window title to choose a page. Other open pages stay available. Review VOS consent when opening V-Scheduler for the first time. If you cancel, retry the connection."),
      tr("在 VOS 顶栏切换语言，工作台会立即跟随，保留草稿、会话和已打开的窗口。嵌入应用的语言由各应用控制。","Change the language in the VOS header. The workspace switches immediately and keeps your draft, conversation and open windows. Embedded apps control their own language."),
      tr('在工作台输入框下方点「选择模型」。首次使用时在 VOS 核对权限，可勾选 90 天内不再询问。授权后按模型名或供应商搜索，点选模型。输入任务并按回车，工具进度和流式回答直接显示在输入框上方。继续输入即可追问。点击当前模型名可换模型，已有会话时确认后新建。原会话保存在 OpenChamber。点「完整会话」可处理工具请求，点「返回助手」继续。','Choose a model below the Workspace input. Review VOS permissions on first use and optionally remember consent for 90 days. Search by model or provider and select a result. Type a task and press Enter. Tool progress and streamed answers appear above the same input. Type a follow-up to continue. Select the model name to switch. Confirm to start a new session with the previous one saved in OpenChamber. Review requests in Full session and choose Back to chat to return.'),
      tr('打开会话记录无需等待模型列表。选择会话后先显示已保存的内容，再加载原模型。如果模型服务暂不可用，点击「加载模型」重试，草稿会保留。原模型不可用时可阅读历史，换模型会新建会话。接口和账户权限不变。','History opens without waiting for the model list. Select a conversation to read saved messages while the original model loads. If the service is unavailable, select Load models to retry without losing your draft. You can read the transcript even if the model is unavailable. Switching models starts a new chat. APIs and account permissions are unchanged.'),
      tr("在工作台点「会话记录」，按标题搜索，选择一条会话即可继续。首次连接会在当前账号的 OpenChamber 中创建或复用 ~/workspace/VAI Space 项目，新对话共用此目录。旧的 VAI 会话仍在原目录。列表从最近 500 个会话中筛选，打开时显示最近 200 条记录。原模型不可用时，可查看完整会话或换模型新建。回答支持 Markdown 表格、列表、链接和代码块，传递回答会保留原文。","On the workspace, choose History and search by title to resume a chat. The first connection creates or reuses ~/workspace/VAI Space in your OpenChamber account. New chats share this folder. Earlier VAI chats stay in their original directories. History filters the latest 500 sessions and shows up to 200 records per chat. If a model is unavailable, open the full session or start a new chat with another model. Tables, lists, links and code blocks render as Markdown. Send answer preserves the source."),
      tr("在应用中心点「可更新」筛选当前账号可见的兼容更新。卡片显示目标版本，悬停查看版本变化，点击标记打开商店详情，升级需另行确认。绿点表示窗口已打开。检查失败时核对商店权限，再点「刷新列表」。固定到顶部和收进抽屉都可授权。旧书签失效时从顶栏进入空间。","In the app library, select Updates to see compatible updates visible to your account. Hover over the target version for the version change and click it for store details. Upgrades require separate confirmation. A green dot indicates an open window. If checks fail, verify store permissions and refresh the list. Both pinned and drawer entries support authorization. Use the top space menu if an old bookmark fails."),
      tr("接口说明 · 当前 VOS 账号以 Bearer 令牌只读访问 /v1000 下的 GET app/routes（pinned）、app/list（page 从 0 开始）和 app-store/catalog/list_apps（page 从 1 开始），每页 100 条，手动刷新时首个商店请求带 force_refresh=true。仅匹配本机已安装、upgradable 和 caps_compatible 均为真的应用。OpenChamber 同源运行时 /api 下，GET fs/home 取得主目录，POST fs/mkdir 提交 JSON {\"path\":\"目录绝对路径\"}，GET config/settings 读取 projects，缺少项目时 PUT config/settings 追加项目和 projectAdditions。GET session?limit=500、GET session/{id} 和 GET session/{id}/message?limit=200&order=desc 用于恢复历史。授权仅对当前账号生效。加载失败请检查授权和目录权限后重连，勿重复提交任务。","API reference · Read-only VOS Bearer requests under /v1000 use GET app/routes (pinned), app/list (page starts at 0) and app-store/catalog/list_apps (page starts at 1). Pages hold 100 records. Manual refresh adds force_refresh=true to the first catalog request. Matches require an installed app with upgradable and caps_compatible both true. In the authorized same-origin OpenChamber runtime under /api, GET fs/home returns the home directory. POST fs/mkdir accepts a JSON path field with the absolute directory. GET config/settings reads projects. PUT config/settings adds the missing project with projectAdditions. GET session?limit=500, GET session/{id} and GET session/{id}/message?limit=200&order=desc restore history for the current account. Check consent and directory permissions before reconnecting. Do not resubmit a task after a load error."),
      tr('例如输入「打开 V-Office 并列出我能看到的文档数量」。空间按当前账号的应用目录打开匹配的页面。涉及应用的请求可附带服务名，由智能体按已接入的工具和权限处理。工具不可用时请到对应应用操作。单独输入「打开 应用名」可直接打开，两个名称用「和」连接可分屏。提交结果不确定时先检查完整会话，避免重复执行。','Try “Open V-Office and then count my accessible documents”. The workspace matches pages against your own catalog. A named app can add a service hint to the prompt. Work depends on the tools and permissions available to the agent. If a tool is missing, use the app directly. Type “Open app name” for direct navigation or join two names with “and” for split view. Check the full session before retrying an uncertain submission.'),
      tr('助手使用当前账号授权的同源 OpenChamber 会话。模型列表、会话创建、提交、事件、历史与中断分别使用 GET model、POST openchamber/sessions、POST session/{id}/prompt、GET event、GET session/{id}/message、POST session/{id}/interrupt，均位于应用的运行时 API 下。断流后读取会话记录，不自动重发。空间不提供新的外部 API。','The assistant uses your authorized same-origin OpenChamber session. Model listing, session creation, prompts, events, history and interrupts use GET model, POST openchamber/sessions, POST session/{id}/prompt, GET event, GET session/{id}/message and POST session/{id}/interrupt under the app runtime API. Stream disconnects fall back to session history without resubmission. The space exposes no new external API.'),
      tr('输入「那打开应用名吧」即可在这里打开当前账号可见的应用。重名时请选定入口。左侧「打开的窗口」显示空间内的页面。','Type “Open app name” to launch a visible app here. Choose an entry for ambiguous names. Open windows lists pages inside this space.'),
      tr('回复中可继续输入。回车排队发送，Ctrl / ⌘ + 回车引导当前任务，Shift + 回车换行。追问复用当前会话 POST session/{id}/prompt，JSON 的 text 为追问，delivery 为 steer（引导）或 queue（排队）。请在完整会话核对未确认的提交。','Keep typing during a reply. Enter queues, Ctrl / ⌘ + Enter steers and Shift + Enter adds a line. Follow-ups use POST session/{id}/prompt with JSON text and delivery set to steer or queue. Check unconfirmed submissions in the full session.'),
      tr('使用调度器问答时选模型，输入问题，回车发送，Shift + 回车换行。助手也可用 Ctrl / ⌘ + Shift + K 打开。只发送草稿和最近十条消息，不读取应用画面。非本地模型会再次确认，停止等待不保证停止推理。','For Scheduler chat, choose a model and press Enter to send or Shift + Enter for a new line. Open Assistant with Ctrl / ⌘ + Shift + K. Only your draft and last ten messages are sent. Non-local models prompt before sending. Stopping the wait may not stop inference.'),
      tr('任务中心按应用与状态筛选，点任务查看结果。模型与算力显示有权查看的节点采样。数据约每 45 秒刷新。Meeting 可选只读 Key，退出空间即清除。','Filter Tasks by app and status. Open a task for results. Models & compute shows authorized samples. Data refreshes about every 45 seconds. The optional Meeting read key clears on exit.'),
      tr('文件传递每次最多 20 MiB。选文档或生成图片，确认目标后创建副本、参考图或知识条目。项目只保存本机笔记、模型选择和引用。保存窗口后可恢复页面与分屏。','Send one file up to 20 MiB as a copy, image input or knowledge entry. Projects keep notes, model choices and references locally. Save windows to restore pages and split view.'),
      tr('任务详情可预览图片、读取转写稿或纪要。传递到助手后请核对草稿再发送。导入 HybRAG 会向知识库成员共享内容，处理可能产生费用。','Preview images or read transcripts and minutes in task details. Review drafts before sending. HybRAG imports may share content with library members and incur processing charges.'),
      tr('在项目中填写名称并新建，点击「加入项目」保存任务或文件引用。切换项目会清空对话与草稿。','Create a named project. Use Add to project on tasks and files. Switching projects clears chats and drafts.'),
      tr('接口说明 · 空间仅提供界面，不签发 Key。数据由各应用 API 返回，权限不足请在对应应用核对账号。','API reference · This UI issues no keys. App APIs enforce their own permissions. Check your account in the source app if access fails.')
    ])text(d,line)
  }

  function sidebar(){
    labelPet()
    nav.replaceChildren()
    const logo=el(nav,'div','brand')
    el(logo,'img').src=ctx.assets.url('prism.png')
    el(logo,'strong','','VAI Space')
    for(const [id,label,icon] of sections){
      const b=btn(nav,'navitem'+(!selected&&section===id?' active':''),label(),'home',()=>home(id),true)
      b.querySelector('svg').outerHTML=svg(icon)
      if(id==='desk'){
        const bot=btn(nav,'navitem bot-entry'+(!rail.hidden?' active':''),'ViviBot',null,()=>rail.hidden?openBot():closeBot())
        const seal=el(bot,'img')
        seal.src=ctx.assets.url('seal.png');seal.alt=''
        el(bot,'span','','ViviBot')
        bot.setAttribute('aria-expanded',String(!rail.hidden))
      }
    }
    for(const [mode,title] of [['home',tr('应用中心','App library')],['star',tr('我的收藏','Favorites')],['clock',tr('最近使用','Recent')]]){
      const b=btn(nav,'navitem'+(!selected&&mode===section?' active':''),title,mode,()=>home(mode),true)
      if(mode==='home'&&ready)el(b,'small','',apps.length)
    }
    const otherWindows=[...windows].filter(([,w])=>w.app.appId!=='com.ictrek.vivibot')
    const label=el(nav,'div','navlabel',tr('打开的窗口','OPEN WINDOWS'))
    el(label,'small','',otherWindows.length)
    const stack=el(nav,'div','stack')
    if(!otherWindows.length)el(stack,'p','hint',tr('打开的应用会显示在这里','Open apps appear here'))
    for(const [path,w] of otherWindows){
      const row=el(stack,'div','windowrow'+(selected===path?' active':''))
      const title=w.app.pages.length>1?w.page.title:w.app.name
      const b=btn(row,'win',title,null,()=>go(path))
      mark(b,w.app);el(b,'span','',title)
      btn(row,'tiny',tr('关闭窗口','Close window'),'close',()=>close(path))
    }
    btn(nav,'navitem',tr('使用说明','Quick guide'),'help',guide,true)
    btn(nav,'navitem',tr('返回系统空间','System space'),'back',system,true)
  }
  function guide(){
    const d=el(root,'dialog','guide')
    btn(d,'tiny',tr('关闭','Close'),'close',()=>d.close())
    el(d,'h2','',tr('使用 VAI 空间','Using VAI Space'))
    for(const line of [
      tr('搜索已安装应用或页面。点星标收藏，点多页应用的下拉箭头选择入口。','Search installed apps and pages. Star a favorite or select a page from its menu.'),
      tr('从应用中心再打开一个页面，点击分屏并选择另一窗口。返回应用中心不会关闭窗口。','Open another page from the library. Click Split and choose a second window. Returning to the library keeps windows open.'),
      tr('收藏与最近使用仅保存在本浏览器，按账号区分。应用独立授权，退出空间或关闭页面前请保存编辑。','Favorites and history stay in this browser per account. Each app authorizes separately. Save edits before leaving or closing.'),
      tr('首次授权时，在工作台核对应用和权限，点击「确认授权」。勾选「近期不再提示」可让 VOS 在同一浏览器为当前账号、应用及相同权限记住 90 天。取消后可刷新当前窗口重试。','Review the app and permissions in the workspace. Confirm to continue. Choose the 90-day option to remember consent for this account, app and scope in this browser. Reload the window to retry after cancellation.'),
      tr('应用管理与安装请在系统空间操作。此工作台没有独立业务 API。','Install or manage apps in System space. This workspace exposes no separate business API.')
    ])el(d,'p','',line)
    help(d)
    d.onclose=()=>d.remove();d.showModal()
  }
  function header(){
    top.replaceChildren()
    btn(top,'tiny mobile',tr('菜单','Menu'),'menu',()=>root.classList.toggle('expanded'))
    if(selected){
      btn(top,'tool',tr('应用中心','Library'),'home',()=>home('home'),true)
      const w=windows.get(selected)
      if(w.app.pages.length>1){
        const title=w.app.name+' / '+w.page.title
        const picker=btn(top,'title page-picker',title,'down',()=>{
          menu(picker,w.app.pages.map(p=>[p.title,()=>go(pageKey(w.app,p)),p.pageId===w.page.pageId]))
        },true)
        picker.setAttribute('aria-haspopup','dialog')
      }else el(top,'strong','title',w.app.name)
      const prefix='/app/'+w.app.appId+'/'
      const parts=w.page.path?.startsWith(prefix)?w.page.path.slice(prefix.length).split('/'):[w.page.pageId]
      if(parts.at(-1)===w.page.pageId && [w.app.appId,...parts].every(x=>x && x!=='.' && x!=='..')){
        const link=el(top,'a','tool system-link')
        link.href=systemPath(w.app.appId,parts)
        readPins().then(pins=>{
          if(link.isConnected)link.href=systemPath(w.app.appId,parts,pins.has(w.app.appId))
        }).catch(()=>{})
        link.target='_blank'
        link.rel='noopener noreferrer'
        link.title=tr('在系统空间打开','Open in System space')
        link.setAttribute('aria-label',link.title)
        link.innerHTML=svg('open')
        el(link,'span','',link.title)
      }
      btn(top,'tiny reload',tr('重新加载当前页面，未保存的编辑会丢失','Reload page and discard unsaved edits'),'refresh',()=>{
        const frame=w.node.querySelector('iframe')
        if(frame)frame.src=safeURL(w.page.iframeSrc)
        else w.node.querySelector('button')?.click()
      })
      if(windows.size>1){
        const b=btn(top,'tool split',companion?tr('退出分屏','Single view'):tr('分屏','Split'),'split',()=>{
          if(companion){companion='';render();return}
          menu(b,[...windows.values()].filter(x=>x.path!==selected).map(x=>[x.app.name+' / '+x.page.title,()=>{companion=x.path;render()}]))
        },true)
      }
      if(w.app.appId!=='com.ictrek.vivibot')btn(top,'tool assistant',viviBot()?'ViviBot':tr('AI 助手','Assistant'),'spark',viviBot()?openBot:assistant,true)
      btn(top,'tiny',tr('关闭窗口','Close window'),'close',()=>close(selected))
    }else{
      if(isWork()){
        const project=btn(top,'project-head',current()?.name||tr('个人工作区','Personal workspace'),'folder',()=>home('projects'),true)
        project.title=tr('切换项目','Switch project')
        btn(top,'tiny',tr('刷新数据','Refresh data'),'refresh',()=>loadData(true))
        btn(top,'tool assistant',viviBot()?'ViviBot':tr('AI 助手','Assistant'),'spark',viviBot()?openBot:assistant,true)
        return
      }
      const search=el(top,'label','search')
      search.innerHTML=svg('search')
      const input=el(search,'input')
      input.type='search'; input.placeholder=tr('搜索应用或页面','Search apps and pages');input.value=query
      input.oninput=()=>{query=input.value;grid()}
      input.onkeydown=e=>{if(e.key==='Enter')body.querySelector('.launch')?.click()}
      el(search,'kbd','','⌘ K')
      btn(top,'tool',tr('刷新列表','Refresh'),'refresh',()=>refresh(true),true)
      btn(top,'tool assistant',viviBot()?'ViviBot':tr('AI 助手','Assistant'),'spark',viviBot()?openBot:assistant,true)
    }
  }
  function menu(b,items){
    const d=el(root,'dialog','chooser')
    const r=b.getBoundingClientRect()
    for(const [name,fn,active] of items){
      const item=btn(d,active?'navitem active':'navitem',name,null,()=>{d.close();fn()},true)
      if(active)item.setAttribute('aria-current','page')
    }
    d.onclose=()=>d.remove()
    d.onclick=e=>{if(e.target===d)d.close()}
    d.showModal()
    d.style.left=Math.max(8,Math.min(b.classList.contains('page-picker')?r.left:r.right-d.offsetWidth,innerWidth-d.offsetWidth-10))+'px'
    d.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-d.offsetHeight-10))+'px'
  }
  let updates=new Map(),updateState='loading',updateSeq=0
  const catalogPath='/v1000/app-store/catalog/list_apps'
  const installedPath='/v1000/app/list'
  async function checkUpdates(manual){
    const id=++updateSeq
    try{
      const pages=async(base,field)=>{
        const items=[]
        for(let page=base===installedPath?0:1;page<=100;page++){
          const result=await request(base+'?page_size=100&page='+page+(manual&&page===1&&base===catalogPath?'&force_refresh=true':''))
          const data=result.data
          if(!Array.isArray(data?.[field]))throw Error()
          items.push(...data[field])
          if(!data[field].length||items.length>=data.total||data[field].length<100)return items
        }
        throw Error()
      }
      const [catalog,installed]=await Promise.all([pages(catalogPath,'items'),pages(installedPath,'data')])
      if(dead||id!==updateSeq)return
      const versions=new Map(installed.map(x=>[x.app_id,x.version]))
      updates=new Map()
      for(const item of catalog){
        const old=versions.get(item.app_id)
        if(!old||!item.upgradable||!item.caps_compatible||!item.latest_version||item.latest_version===old)continue
        updates.set(item.app_id,{old,latest:item.latest_version})
      }
      updateState='ok'
    }catch{
      if(dead||id!==updateSeq)return
      updates.clear();updateState='error'
    }
    if(ready&&!selected&&!isWork()&&!body.querySelector('.menu'))grid()
  }
  function grid(){
    const scroll=body.scrollTop
    body.replaceChildren()
    if(!ready){
      el(body,'p','empty',tr('正在读取应用…','Loading apps…'));return
    }
    body.classList.toggle('work',isWork())
    if(isWork()){workspace();return}
    const hero=el(body,'div','hero')
    el(hero,'h1','',section==='home'?tr('应用中心','App library'):section==='star'?tr('我的收藏','Favorites'):tr('最近使用','Recent'))
    el(hero,'p','',tr('{n} 个应用　 /　 {w} 个窗口已打开','{n} apps　 /　 {w} open windows').replace('{n}',apps.length).replace('{w}',windows.size))
    const tabs=el(body,'div','filters')
    const list=section==='clock'?recent.map(lookup).filter(Boolean):apps.filter(a=>section!=='star'||favorites.includes(a.appId)).map(app=>({app}))
    const count=new Set(list.filter(x=>updates.has(x.app.appId)).map(x=>x.app.appId)).size
    if(updateState==='error')text(hero,tr('无法检查更新，请确认商店访问权限后刷新列表。','Updates unavailable. Check store access and refresh.'))
    const categories=[-1,...(count?[-2]:[]),...groups.map((_,i)=>i).filter(i=>list.some(x=>x.app.group===i))]
    if(!categories.includes(filter))filter=-1
    for(const i of categories){
      btn(tabs,'filter'+(filter===i?' chosen':''),i===-2?tr('可更新 ','Updates ')+count:i<0?tr('全部','All'):groupName(i),null,()=>{filter=i;grid()},true)
    }
    const cards=el(body,'div','cards')
    const q=query.trim().toLowerCase()
    const match=s=>s.toLowerCase().includes(q)
    for(const {app,page} of list){
      const update=updates.get(app.appId)
      if(filter===-2?!update:filter!==-1&&app.group!==filter)continue
      const found=app.pages.find(p=>match(p.title))
      const byName=match(app.name+' '+app.appId)
      if(!byName && !(page?match(page.title):found))continue
      const target=page||(!byName&&found)||app.pages.find(p=>p.pageId===app.defaultPageId)||app.pages[0]
      const path=pageKey(app,target),card=el(cards,'article','card')
      const launchBtn=btn(card,'launch',app.name,null,()=>go(path))
      mark(launchBtn,app)
      const info=el(launchBtn,'span','info')
      el(info,'strong','',app.name)
      el(info,'span','desc',page||!byName?target.title:groupName(app.group))
      if(update){
        const label=tr('可更新','Update')+' · '+update.latest
        const badge=el(card,'a','update-link',label)
        badge.title=app.name+' · '+(update.old==='0.0.0'?tr('版本未知','Unknown version'):update.old)+' → '+update.latest
        badge.setAttribute('aria-label',badge.title)
        badge.href='/#/app/appStore/'+encodeURIComponent(app.appId)
        badge.target='_blank';badge.rel='noopener noreferrer'
      }
      const fav=favorites.includes(app.appId)
      const star=btn(card,'tiny favorite'+(fav?' starred':''),fav?tr('取消收藏','Unpin'):tr('收藏','Pin'),'star',()=>{
        favorites=fav?favorites.filter(id=>id!==app.appId):[...favorites,app.appId]
        save();grid()
      })
      star.setAttribute('aria-pressed',String(fav))
      if(app.pages.length>1&&!page){
        const pages=btn(card,'pages',tr('{n} 个页面','{n} pages').replace('{n}',app.pages.length),'down',()=>menu(pages,app.pages.map(p=>[p.title,()=>go(pageKey(app,p))])),true)
      }
      if(windows.has(path))el(card,'i','dot').title=tr('已打开','Open')
    }
    if(!cards.childElementCount)el(body,'p','empty',q?tr('没有匹配的应用或页面','No matches'):section==='star'?tr('点击应用卡片的星标添加收藏','Star an app to pin it here'):section==='clock'?tr('还没有打开过应用','No recent apps'):tr('暂无可嵌入的应用。请检查系统空间的应用管理。','No embedded apps available. Check App management in System space.'))
    body.scrollTop=scroll
  }
  function render(){
    if(selected){lastFocus=selected;lastPair=companion}
    sidebar();header();dockControls()
    body.hidden=!!selected;panes.hidden=!selected
    if(!selected)grid()
    for(const [path,w] of windows){
      w.node.hidden=path!==selected && path!==companion
      w.node.style.order=path===selected?'0':'1'
    }
  }
  async function refresh(manual=false){
    if(refreshing||dead)return
    refreshing=true
    const seq=++sequence
    try{
      const next=catalog(await ctx.platform.apps.list())
      if(dead || seq!==sequence)return
      apps=next
      if(!chamber())disposeAgent()
      if(dock&&lookup(dock.path)?.page.iframeSrc!==dock.page.iframeSrc)detachBot()
      for(const [path,w] of windows){
        const updated=lookup(path)
        if(updated?.page.iframeSrc!==w.page.iframeSrc)remove(path)
        else{
          Object.assign(w,updated)
          const frame=w.node.querySelector('iframe')
          if(frame)frame.title=w.app.name+' · '+w.page.title
        }
      }
      const first=!ready
      ready=true
      if(first || (selected&&!windows.has(selected)))route(ctx.route.get())
      else {sidebar();if(selected)header();if(!pressed?.isConnected&&!selected&&section!=='files'&&(manual||!body.contains(document.activeElement)))grid()}
      if(manual)body.querySelector('.sheetpage.files')?.refreshSources?.()
      if(first||manual)loadData()
      if(first||manual||section==='home')checkUpdates(manual)
      if(manual)message(tr('应用列表已更新','Library refreshed'))
    }catch{
      if(dead||seq!==sequence)return
      if(!ready)body.replaceChildren()
      message(tr('读取失败，请刷新列表重试','Load failed. Refresh to retry.'))
    }finally{if(seq===sequence)refreshing=false}
  }
  function reset(){
    pressed=null;move=null;endCarry();detachBot();updateSeq++;updates.clear();updateState='loading';routePins=null;clearWork();loadProjects()
    sequence++;refreshing=false;ready=false;apps=[];selected=companion=query='';section='desk';filter=-1
    for(const path of windows.keys())remove(path)
    root.querySelectorAll('dialog').forEach(d=>d.remove())
    read();render();refresh()
  }
  function theme(value){root.classList.toggle('dark',value==='dark')}
  theme(ctx.host.theme)
  off.push(ctx.route.onChange(route),
    ctx.events.subscribe('theme-change',e=>theme(e.theme)),
    ctx.events.subscribe('locale-change',e=>switchLanguage(e.locale)),
    ctx.events.subscribe('user-change',e=>{if(e.user?.sub!==user){user=e.user?.sub;reset()}}),
    ctx.events.subscribe('permission-change',reset),
    ctx.on(window,'keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='k'){e.preventDefault();assistant();return}
      if(!selected && (e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){
        e.preventDefault();if(isWork())home('home');ctx.setTimeout(()=>top.querySelector('input')?.focus(),50)
      }
    }),
    // WebKit returns focus from the authorization iframe between pointerdown
    // and click. Replacing the button then would swallow the reconnect click.
    ctx.on(window,'focus',()=>{if(!selected&&!body.querySelector('button:active'))refresh()}))
  const poll=ctx.setInterval(()=>{if(!document.hidden&&!selected)refresh()},60000)
  const ticker=ctx.setInterval(()=>{if(!document.hidden&&!selected&&isWork())loadData()},45000)
  loadProjects();read();render();refresh()
  return {beforeLeave:save,unmount(){
    resizePet.disconnect();detachBot();clearWork();ctx.clearInterval(ticker);dead=true;sequence++;ctx.clearInterval(poll);ctx.clearTimeout(timer)
    off.forEach(fn=>fn())
    for(const path of windows.keys())remove(path)
    root.remove()
  }}
}
export default {mount}
