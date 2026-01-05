var i=(a,e)=>()=>(e||a((e={exports:{}}).exports,e),e.exports);var c=i(()=>{var r=class{#e=null;#t=null;#s=null;async init(){this.#t=document.getElementById("content"),this.#s=document.getElementById("error-container");try{await this.loadState(),this.render(),this.setupRefreshInterval()}catch(e){this.showError(String(e))}}async loadState(){let e=await chrome.tabs.query({url:["https://www.youtube.com/*","https://youtube.com/*"]});if(e.length===0)throw new Error("No Youtube tab open. Open Youtube first.");let s=e[0];if(!s?.id)throw new Error("Could not find active tab");let o;try{o=await chrome.tabs.sendMessage(s.id,{type:"CONFIG_REQUEST",timestamp:Date.now()}),console.log("[Popup] STATE:",this.#e)}catch(t){throw new Error(t instanceof Error?t.message:"Failed to load state")}this.#e={...o,stats:o?.stats??{}}}render(){if(!this.#e||!this.#t)return;let e='<div class="controls">';e+='<div class="section-title">Content Filtering</div>';for(let t of this.#e.rules)e+=this.renderRule(t);e+='<div class="section-title">Blocked Routes</div>';for(let t of this.#e.routes)e+=`<div class="control-group"> 
            <span style="color: #888; font-size: 12px;"> ${t}</span>
        </div>`;e+='<div class="section-title">Statistics</div>',e+='<div class="stats">';let s=this.#e.stats||{},o=Object.values(s).reduce((t,n)=>t+n,0);e+=`<div class="stat-row">
      <span>Total elements removed:</span>
      <span class="stat-value">${o}</span>
    </div>`;for(let[t,n]of Object.entries(this.#e.stats))n>0&&(e+=`<div class="stat-row">
          <span>${this.humanizeRuleName(t)}:</span>
          <span class="stat-value">${n}</span>
        </div>`);e+="</div>",e+='<div class="actions">',e+='<button class="btn-secondary" id="refresh-btn">Refresh</button>',e+='<button class="btn-primary" id="force-cleanup-btn">Force Cleanup</button>',e+="</div>",e+="</div>",this.#t.innerHTML=e,this.setupEventListeners()}renderRule(e){return`<div class="control-group">
      <label>
        <input 
          type="checkbox" 
          ${e.enabled?"checked":""}
          data-rule="${e.name}"
          class="rule-toggle"
        >
        <span>${this.humanizeRuleName(e.name)}</span>
        <span class="status">${e.removedCount} removed</span>
      </label>
    </div>`}humanizeRuleName(e){return{removeShorts:"Remove Shorts",removeSidebar:"Remove Sidebar",removeEndscreen:"Remove End-Screen Cards",removeAutoplayPreview:"Remove Autoplay Preview",removeComments:"Remove Comments",removeNotifications:"Remove Notifications",removeCreateButton:"Remove Create Button"}[e]||e}setupEventListeners(){let e=document.querySelectorAll(".rule-toggle");for(let s of e)s.addEventListener("change",o=>{let t=o.target,n=t.dataset.rule;n&&this.toggleRule(n,t.checked)});document.getElementById("refresh-btn")?.addEventListener("click",()=>{this.init()}),document.getElementById("force-cleanup-btn")?.addEventListener("click",()=>{this.forceCleanup()})}async toggleRule(e,s){let o=await chrome.tabs.query({url:["https://www.youtube.com/*","https://youtube.com/*"]});if(o.length===0)return;let t=o[0];t?.id&&(await chrome.tabs.sendMessage(t?.id,{type:"CONFIG_UPDATE",payload:{ruleName:e,enabled:s},timestamp:Date.now()}),await chrome.runtime.sendMessage({type:"CONFIG_UPDATE",payload:{rules:{[e]:s}},timestamp:Date.now()}),await this.loadState(),this.render())}async forceCleanup(){let e=await chrome.tabs.query({url:["https://www.youtube.com/*","https://youtube.com/*"]});if(e.length===0)return;let s=e[0];if(s?.id){try{let o=await chrome.tabs.sendMessage(s.id,{type:"MUTATION_DETECTED",timestamp:Date.now()});console.log("[Popup] Force cleanup removed:",o?.removed)}catch{throw new Error("Failed to load state")}await this.loadState(),this.render()}}showError(e){this.#s&&(this.#s.innerHTML=`<div class="error">${e}</div>`,this.#t.innerHTML="")}setupRefreshInterval(){setInterval(()=>{this.loadState().then(()=>{this.render()}).catch(console.error)},5e3)}},l=new r;l.init().catch(console.error)});export default c();
//# sourceMappingURL=popup.js.map
