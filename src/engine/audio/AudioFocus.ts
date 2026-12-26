// Some browsers suspend animation frames before the next ticker update.
export function observeAudioFocus(win:Window,doc:Document,setAway:(away:boolean)=>void){
 let blurred=false
 const refresh=()=>setAway(blurred||doc.hidden)
 const leave=()=>{blurred=true;refresh()}
 const returnToPage=()=>{blurred=false;refresh()}
 doc.addEventListener('visibilitychange',refresh)
 win.addEventListener('blur',leave)
 win.addEventListener('focus',returnToPage)
 win.addEventListener('pagehide',leave)
 win.addEventListener('pageshow',returnToPage)
 win.addEventListener('pointerdown',returnToPage)
}
