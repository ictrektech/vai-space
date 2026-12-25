// VOS loads this as an isolated entry module. No runtime imports or third-party assets.
const paths = {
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
    .map(a=>({...a,group:groups.findIndex(g=>g[0].test(a.appId)),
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
  let en=!ctx.host.locale.startsWith('zh'),user=ctx.initialState.user?.sub
  let apps=[],favorites=[],recent=[],query='',filter=-1,section='home'
  let selected='',companion='',sequence=0,ready=false,dead=false,refreshing=false
  const tr=(zh,english)=>en?english:zh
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
    note.textContent=str
    ctx.clearTimeout(timer)
    timer=ctx.setTimeout(()=>note.textContent='',4800)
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
    section=mode;filter=-1;query='';go('')
  }
  function remove(path){
    const w=windows.get(path)
    if(!w)return
    w.detach?.();w.node.remove();windows.delete(path)
    if(!windows.size)releaseShell()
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
  let shell
  function releaseShell(){
    if(!shell)return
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
    const path='/#/app/app-drawer/com.ictrek.vai-space/workspace'
    const account=user
    let observer,check,disposed=false,abort
    const ready=new Promise((resolve,reject)=>{
      abort=reject
      const until=Date.now()+30000
      async function connect(){
        if(disposed)return
        try{
          const win=host.contentWindow,doc=host.contentDocument
          const api=win.vosPlatform
          if(!api?.apps||!doc.body||!win.location.hash.startsWith('#/app/')||
             !doc.querySelector('iframe[src*="/app/com.ictrek.vai-space/"]')){
            if(Date.now()>until)throw Error()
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
      host.src=path
      connect()
    })
    shell={ready,dispose(){
      disposed=true;ctx.clearTimeout(check);observer?.disconnect();abort(Error())
      if(dialog.open)dialog.close()
      dialog.remove()
    }}
    return ready
  }
  async function connectWindow(w){
    const {app,page,node,path}=w
    const loading=el(node,'p','empty',tr('正在连接 VOS…','Connecting to VOS…'))
    const current=()=>!dead && windows.get(path)===w
    try{
      const api=await nativeBridge()
      if(!current())return
      const frame=el(node,'iframe')
      frame.title=app.name+' · '+page.title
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
  function sidebar(){
    nav.replaceChildren()
    const logo=el(nav,'div','brand')
    el(logo,'img').src=ctx.assets.url('icon.png')
    el(logo,'strong','','VAI Space')
    for(const [mode,title] of [['home',tr('应用中心','App library')],['star',tr('我的收藏','Favorites')],['clock',tr('最近使用','Recent')]]){
      const b=btn(nav,'navitem'+(!selected&&mode===section?' active':''),title,mode,()=>home(mode),true)
      if(mode==='home'&&ready)el(b,'small','',apps.length)
    }
    const label=el(nav,'div','navlabel',tr('打开的窗口','OPEN WINDOWS'))
    el(label,'small','',windows.size)
    const stack=el(nav,'div','stack')
    if(!windows.size)el(stack,'p','hint',tr('打开的应用会显示在这里','Open apps appear here'))
    for(const [path,w] of windows){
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
    d.onclose=()=>d.remove();d.showModal()
  }
  function header(){
    top.replaceChildren()
    btn(top,'tiny mobile',tr('菜单','Menu'),'menu',()=>root.classList.toggle('expanded'))
    if(selected){
      btn(top,'tool',tr('应用中心','Library'),'home',()=>home('home'),true)
      const w=windows.get(selected)
      el(top,'strong','title',w.app.name+(w.app.pages.length>1?' / '+w.page.title:''))
      const prefix='/app/'+w.app.appId+'/'
      const parts=w.page.path?.startsWith(prefix)?w.page.path.slice(prefix.length).split('/'):[w.page.pageId]
      if(parts.at(-1)===w.page.pageId && [w.app.appId,...parts].every(x=>x && x!=='.' && x!=='..')){
        const link=el(top,'a','tool system-link')
        link.href='/#/app/app-drawer/'+[w.app.appId,...parts].map(encodeURIComponent).join('/')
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
      btn(top,'tiny',tr('关闭窗口','Close window'),'close',()=>close(selected))
    }else{
      const search=el(top,'label','search')
      search.innerHTML=svg('search')
      const input=el(search,'input')
      input.type='search'; input.placeholder=tr('搜索应用或页面','Search apps and pages');input.value=query
      input.oninput=()=>{query=input.value;grid()}
      input.onkeydown=e=>{if(e.key==='Enter')body.querySelector('.launch')?.click()}
      el(search,'kbd','','⌘ K')
      btn(top,'tool',tr('刷新列表','Refresh'),'refresh',()=>refresh(true),true)
    }
  }
  function menu(b,items){
    const d=el(root,'dialog','chooser')
    const r=b.getBoundingClientRect()
    for(const [name,fn] of items)btn(d,'navitem',name,null,()=>{d.close();fn()},true)
    d.onclose=()=>d.remove()
    d.onclick=e=>{if(e.target===d)d.close()}
    d.showModal()
    d.style.left=Math.max(8,Math.min(r.right-d.offsetWidth,innerWidth-d.offsetWidth-10))+'px'
    d.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-d.offsetHeight-10))+'px'
  }
  function grid(){
    const scroll=body.scrollTop
    body.replaceChildren()
    if(!ready){
      el(body,'p','empty',tr('正在读取应用…','Loading apps…'));return
    }
    const hero=el(body,'div','hero')
    // A local vector ribbon keeps the header sharp without external images.
    const ribbon=el(hero,'div','ribbon')
    let lines=''
    for(let i=0;i<52;i++){
      lines+='<path d="M0 '+(165+i)+' C230 '+(176-i*5)+' 250 '+(10+i*6)+' 470 '+(90+i*2)+' S710 '+(-15-i*3)+' 930 '+(65+i*4)+'" />'
    }
    ribbon.innerHTML='<svg viewBox="0 0 900 200" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>'
    el(hero,'div','eyebrow','VAI   /   WORKSPACE')
    el(hero,'h1','',section==='home'?tr('AI 工作台','AI workspace'):section==='star'?tr('我的收藏','Favorites'):tr('最近使用','Recent'))
    el(hero,'p','',tr(apps.length+' 个应用　 /　 '+windows.size+' 个窗口已打开',apps.length+' apps　 /　 '+windows.size+' open windows'))
    const tabs=el(body,'div','filters')
    const list=section==='clock'?recent.map(lookup).filter(Boolean):apps.filter(a=>section!=='star'||favorites.includes(a.appId)).map(app=>({app}))
    const categories=[-1,...groups.map((_,i)=>i).filter(i=>list.some(x=>x.app.group===i))]
    if(!categories.includes(filter))filter=-1
    for(const i of categories){
      btn(tabs,'filter'+(filter===i?' chosen':''),i<0?tr('全部','All'):groups[i][en?2:1],null,()=>{filter=i;grid()},true)
    }
    const cards=el(body,'div','cards')
    const q=query.trim().toLowerCase()
    const match=s=>s.toLowerCase().includes(q)
    for(const {app,page} of list){
      if(filter!==-1 && app.group!==filter)continue
      const found=app.pages.find(p=>match(p.title))
      const byName=match(app.name+' '+app.appId)
      if(!byName && !(page?match(page.title):found))continue
      const target=page||(!byName&&found)||app.pages.find(p=>p.pageId===app.defaultPageId)||app.pages[0]
      const path=pageKey(app,target),card=el(cards,'article','card')
      const launchBtn=btn(card,'launch',app.name,null,()=>go(path))
      mark(launchBtn,app)
      const info=el(launchBtn,'span','info')
      el(info,'strong','',app.name)
      el(info,'span','desc',page||!byName?target.title:groups[app.group][en?2:1])
      const fav=favorites.includes(app.appId)
      const star=btn(card,'tiny favorite'+(fav?' starred':''),fav?tr('取消收藏','Unpin'):tr('收藏','Pin'),'star',()=>{
        favorites=fav?favorites.filter(id=>id!==app.appId):[...favorites,app.appId]
        save();grid()
      })
      star.setAttribute('aria-pressed',String(fav))
      if(app.pages.length>1&&!page){
        const pages=btn(card,'pages',tr(app.pages.length+' 个页面',app.pages.length+' pages'),'down',()=>menu(pages,app.pages.map(p=>[p.title,()=>go(pageKey(app,p))])),true)
      }
      if(windows.has(path))el(card,'i','dot').title=tr('已打开','Open')
    }
    if(!cards.childElementCount)el(body,'p','empty',q?tr('没有匹配的应用或页面','No matches'):section==='star'?tr('点击应用卡片的星标添加收藏','Star an app to pin it here'):section==='clock'?tr('还没有打开过应用','No recent apps'):tr('暂无可嵌入的应用。请检查系统空间的应用管理。','No embedded apps available. Check App management in System space.'))
    body.scrollTop=scroll
  }
  function render(){
    sidebar();header()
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
      for(const [path,w] of windows){
        if(lookup(path)?.page.iframeSrc!==w.page.iframeSrc)remove(path)
      }
      const first=!ready
      ready=true
      if(first || (selected&&!windows.has(selected)))route(ctx.route.get())
      else {sidebar();if(!selected)grid()}
      if(manual)message(tr('应用列表已更新','Library refreshed'))
    }catch{
      if(dead||seq!==sequence)return
      if(!ready)body.replaceChildren()
      message(tr('读取失败，请刷新列表重试','Load failed. Refresh to retry.'))
    }finally{if(seq===sequence)refreshing=false}
  }
  function reset(){
    sequence++;refreshing=false;ready=false;apps=[];selected=companion=query='';section='home';filter=-1
    for(const path of windows.keys())remove(path)
    root.querySelectorAll('dialog').forEach(d=>d.remove())
    read();render();refresh()
  }
  function theme(value){root.classList.toggle('dark',value==='dark')}
  theme(ctx.host.theme)
  off.push(ctx.route.onChange(route),
    ctx.events.subscribe('theme-change',e=>theme(e.theme)),
    ctx.events.subscribe('locale-change',e=>{en=!e.locale.startsWith('zh');render();refresh()}),
    ctx.events.subscribe('user-change',e=>{if(e.user?.sub!==user){user=e.user?.sub;reset()}}),
    ctx.events.subscribe('permission-change',reset),
    ctx.on(window,'keydown',e=>{
      if(!selected && (e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){
        e.preventDefault();top.querySelector('input')?.focus()
      }
    }),
    ctx.on(window,'focus',()=>{if(!selected)refresh()}))
  const poll=ctx.setInterval(()=>{if(!document.hidden&&!selected)refresh()},60000)
  read();render();refresh()
  return {beforeLeave:save,unmount(){
    dead=true;sequence++;ctx.clearInterval(poll);ctx.clearTimeout(timer)
    off.forEach(fn=>fn())
    for(const path of windows.keys())remove(path)
    root.remove()
  }}
}
export default {mount}
