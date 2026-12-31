/* 저장소. Claude 안의 저장 기능과 같은 모양으로 만들어 app.js를 그대로 쓴다.
   자료는 이 기기의 브라우저(IndexedDB)에만 저장되고 어디로도 보내지 않는다. */
(()=>{
  const NAME='forklift-crm',subs={},bc='BroadcastChannel'in window?new BroadcastChannel(NAME):null;
  let conn=null;
  const open=()=>conn||(conn=new Promise((ok,no)=>{
    const q=indexedDB.open(NAME,1);
    q.onupgradeneeded=()=>q.result.createObjectStore('docs',{keyPath:['col','id']});
    q.onsuccess=()=>{q.result.onversionchange=()=>{q.result.close();conn=null};ok(q.result)};
    q.onerror=()=>{conn=null;no(q.error)};
  }));
  const all=async col=>{const d=await open();return new Promise((ok,no)=>{const q=d.transaction('docs').objectStore('docs').getAll(IDBKeyRange.bound([col,''],[col,'\uffff']));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})};
  const tell=async(col,only)=>{const rows=await all(col);for(const f of only?[only]:subs[col]||[])f({docs:rows.map(r=>({id:r.id,exists:true,data:()=>r.data})),metadata:{fromCache:false}})};
  // 여러 건을 이어서 저장할 때 화면을 매번 다시 그리지 않도록 모아서 알린다.
  const timers={};const later=col=>{clearTimeout(timers[col]);timers[col]=setTimeout(()=>tell(col).catch(()=>{}),60)};
  const db={
    doc:path=>{const i=path.indexOf('/'),col=path.slice(0,i),id=path.slice(i+1);return{
      set:async data=>{const d=await open();await new Promise((ok,no)=>{const t=d.transaction('docs','readwrite');t.objectStore('docs').put({col,id,data:JSON.parse(JSON.stringify(data))});t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});later(col);bc?.postMessage(col)}}},
    collection:col=>({onSnapshot:(f,err)=>{(subs[col]=subs[col]||[]).push(f);tell(col,f).catch(e=>err&&err(e))}}),
  };
  if(bc)bc.onmessage=e=>later(e.data);
  const native=()=>window.Capacitor?.isNativePlatform?.();
  const downloads={save:async({filename,data,type='application/json'})=>{
    if(native()){ // APK로 묶었을 때: 앱 저장 폴더에 쓴 뒤 공유 창을 연다.
      const{Filesystem,Share}=window.Capacitor.Plugins,r=await Filesystem.writeFile({path:filename,data,directory:'CACHE',encoding:'utf8'});
      await Share.share({title:filename,url:r.uri});return}
    const u=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}};
  window.LocalStore={use:async n=>{if(n==='db'){await open();navigator.storage?.persist?.().catch(()=>{});return db}return n==='downloads'?downloads:null}};
  if('serviceWorker'in navigator&&!native()&&window.isSecureContext)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
