const copy={
  'zh-CN':['VAI 空间','使用 VOS 顶栏的空间菜单或下方按钮进入工作台。','进入 VAI 空间','使用说明','搜索已安装的应用，点击星标收藏。可切换窗口或分屏。关闭前请保存编辑。收藏和最近使用按账号保存在当前浏览器，各应用单独授权。'],
  'zh-TW':['VAI 空間','從 VOS 頂端的空間選單或下方按鈕進入工作台。','進入 VAI 空間','使用說明','搜尋已安裝的應用程式，點選星號加入收藏。可切換視窗或分割畫面。關閉前請儲存編輯。收藏與最近使用依帳號儲存在瀏覽器，各應用程式分別授權。'],
  en:['VAI Space','Use the VOS space menu or the button below to open the workspace.','Open workspace','Quick guide','Search installed apps, star favorites and switch or split windows. Save edits before closing. Favorites and recent entries stay in this browser per account. Each app asks for its own permissions.'],
  ja:['VAI スペース','VOS のスペースメニューまたは下のボタンから開きます。','ワークスペースを開く','使い方','インストール済みのアプリを検索し、星でお気に入りに追加します。ウィンドウの切り替えと分割表示が可能です。閉じる前に保存してください。お気に入りと履歴はブラウザーにアカウント別に保存され、認可はアプリごとです。'],
  ko:['VAI 공간','VOS 상단 공간 메뉴 또는 아래 버튼으로 작업 공간에 들어가세요.','작업 공간 열기','사용 안내','설치된 앱을 검색하고 별표로 즐겨찾기에 추가하세요. 창 전환과 분할 보기가 가능합니다. 닫기 전에 저장하세요. 즐겨찾기와 최근 기록은 브라우저에서 계정별로 저장되며 앱별 승인이 필요합니다.'],
  ru:['Пространство VAI','Откройте рабочую область в меню пространств VOS или кнопкой ниже.','Открыть рабочую область','Справка','Найдите приложение и нажмите звезду для добавления в избранное. Можно переключать окна и разделять экран. Сохраните изменения перед закрытием. Избранное и история хранятся в браузере отдельно для каждого пользователя. Доступ подтверждается для каждого приложения.'],
  fr:['Espace VAI','Utilisez le menu des espaces VOS ou le bouton ci-dessous.','Ouvrir l’espace de travail','Guide rapide','Recherchez les applications installées et ajoutez vos favoris avec l’étoile. Changez de fenêtre ou partagez la vue. Enregistrez avant de fermer. Les favoris et l’historique sont propres à votre compte dans ce navigateur. Chaque application demande son autorisation.']
}
function show(value){
  const tag=String(value).toLowerCase().replaceAll('_','-')
  const key=tag.startsWith('zh')?(/-(tw|hk|hant|mo)/.test(tag)?'zh-TW':'zh-CN'):tag.split('-')[0]
  const [name,intro,open,help,detail]=copy[key]||copy.en
  document.documentElement.lang=copy[key]?key:'en'
  document.title=document.querySelector('h1').textContent=name
  document.querySelector('p').textContent=intro
  document.querySelector('a').textContent=open+' ↗'
  document.querySelector('summary').textContent=help
  document.querySelector('details').lastChild.textContent=detail
}
show(navigator.language)
async function connect(){
  for(let i=0;i<40;i++){
    const api=window.vos_platform||window.vosPlatform
    if(api?.getState){
      let changed=false
      api.broadcast?.on?.('locale-change',e=>{changed=true;show(e.locale)})
      const state=await api.getState()
      if(!changed&&state.locale)show(state.locale)
      return
    }
    await new Promise(resolve=>setTimeout(resolve,100))
  }
}
connect().catch(()=>{})
