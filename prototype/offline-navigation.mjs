// Browsers may give each file:// HTML document its own storage area. Carry
// preferences and the menu label between sibling files, keeping game saves local.
const validResult = value => ["playing","lost","complete","new"].includes(value);
const valid = {
  "as-volume": value=>value.trim()!=="" && Number.isFinite(Number(value)) && Number(value)>=0 && Number(value)<=1,
  "as-reduced-fx": value=>value==="0" || value==="1",
  "as-offline-hadley-result": validResult,
  "as-offline-queen-result": validResult,
  "as-offline-auriga-result": validResult,
  "as-offline-renaissance-result": validResult,
  "as-offline-seegson-result": validResult,
  "as-offline-lv223-result": validResult
};

export function prepareOfflineNavigation(expeditionResults) {
  if(location.protocol!=="file:")return;
  const current=new URL(location.href);
  const incoming=new URLSearchParams(current.hash.slice(1));
  try {
    for(const [key,accept] of Object.entries(valid)){
      const value=incoming.get(key);
      if(value!==null && accept(value))localStorage.setItem(key,value);
    }
    if(Object.keys(valid).some(key=>incoming.has(key))){
      current.hash="";
      history.replaceState(null,"",current);
    }
  }catch{}
  document.addEventListener("click",event=>{
    const link=event.target.closest?.("a[href]");
    if(!link)return;
    const dest=new URL(link.href);
    if(dest.protocol!=="file:" || new URL(".",dest).href!==new URL(".",current).href)return;
    try {
      for (const [world, status] of Object.entries(expeditionResults?.() || {})) {
        const key = "as-offline-" + world + "-result";
        if (valid[key] === validResult && validResult(status)) localStorage.setItem(key,status);
      }
      const prefs=new URLSearchParams();
      for(const [key,accept] of Object.entries(valid)){
        const value=localStorage.getItem(key);
        if(value!==null && accept(value))prefs.set(key,value);
      }
      if(prefs.size)dest.hash=prefs.toString();
      link.href=dest.href;
    }catch{}
  },true);
}
