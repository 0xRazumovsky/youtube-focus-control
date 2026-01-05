var n={shorts:{feed:'ytInitialData["contents"]["twoColumnBrowseResultsRenderer"]["tabs"]?.find(t => t.tabRenderer?.content?.richShelfRenderer)',shortsFeed:'a[href="/shorts"]',shortsContainer:'ytm-shorts-lockup, [data-uix-load-more-href*="/shorts"]',shortsThumbnail:'a.yt-simple-endpoint[href^="/shorts/"]',shortsTab:'yt-tab-shape:has(a[href="/shorts"])',sidebarTab:'a[href="/shorts"], yt-formatted-string:has-text("Shorts")',navLink:'ytd-guide-entry-renderer:has(a[href="/shorts"])',tabContainer:'[data-tab-target="/shorts"]'},recommendations:{sidePanel:'[id="secondary-inner"]',endScreenCards:".ytp-endscreen-content",autoplayPreview:".ytp-pause-overlay-container",suggestions:"ytd-compact-video-renderer, ytd-video-renderer"},buttons:{notification:'[aria-label="Notifications"]',createButton:'[aria-label*="Create"]',youButton:'[aria-label="You"]'},comments:{section:"ytd-comments-section-renderer",container:"#comments"},visual:{masthead:"#masthead-container",notifications:".yt-user-menu yt-notification-manager"}};var u=class{#e=new Map;#t=null;#i=new Set;#r=0;#n=300;#o=new Map;constructor(e=300){this.#n=e,this.initializeRules(),this.#r=Date.now()}addRule(e){this.#e.set(e.name,e),this.#o.set(e.name,0)}initializeRules(){this.addRule({name:"removeShorts",selectors:[n.shorts.sidebarTab,n.shorts.navLink,n.shorts.tabContainer,n.shorts.shortsFeed,n.shorts.shortsContainer,n.shorts.shortsThumbnail,n.shorts.shortsTab],enabled:!0,priority:"critical"}),this.addRule({name:"removeSidebar",selectors:[n.recommendations.sidePanel],enabled:!0,priority:"high"}),this.addRule({name:"removeEndscreen",selectors:[n.recommendations.endScreenCards],enabled:!0,priority:"high"}),this.addRule({name:"removeComments",selectors:[n.comments.container,n.comments.section],enabled:!1,priority:"normal"}),this.addRule({name:"removeNotifications",selectors:[n.buttons.notification],enabled:!0,priority:"normal"}),this.addRule({name:"removeCreateButton",selectors:[n.buttons.createButton],enabled:!0,priority:"low"}),this.addRule({name:"removeAutoplayPreview",selectors:[n.recommendations.autoplayPreview],enabled:!0,priority:"normal"})}prune(){let e=new Map,t=0;for(let[r,i]of this.#e.entries()){if(!i.enabled)continue;let s=[];for(let a of i.selectors)try{let l=document.querySelectorAll(a);s.push(...Array.from(l))}catch(l){console.warn(`[Youtube Focus] Invalid selector in ${r}: ${a}`,l)}if(s.length>0){let a=Array.from(new Set(s));e.set(r,a)}}let o=Array.from(e.entries()).sort((r,i)=>{let s={critical:0,high:1,normal:2,low:3},a=this.#e.get(r[0]),l=this.#e.get(i[0]);return s[a.priority]-s[l.priority]});for(let[r,i]of o)for(let s of i)if(s.parentNode){s.remove(),t++;let a=this.#o.get(r)||0;this.#o.set(r,a+1)}return t}startObserving(){if(this.#t)return;let e={childList:!0,subtree:!0,attributes:!0,attributeFilter:["data-video-id","href","aria-label","data-tab-target"],attributeOldValue:!1,characterData:!1};this.#t=new MutationObserver(t=>{this.handleMutations(t)}),this.#t.observe(document.documentElement,e),console.log("[Youtube Focus] DOM observer started")}stopObserving(){this.#t&&this.#t.disconnect()}handleMutations(e){let t=Date.now();if(t-this.#r<this.#n)return;let r=!1;for(let i of e)if(i.addedNodes.length>0){r=!0;break}if(r){this.#r=t;let i=this.prune();i>0&&console.debug(`[Youtube Focus] Removed ${i} elements after mutation`)}}enableRule(e,t){let o=this.#e.get(e);o&&(o.enabled=t,this.prune())}getRuleStatus(e){return this.#e.get(e)?.enabled}getRules(){return Array.from(this.#e.values()).map(e=>({name:e.name,enabled:e.enabled,priority:e.priority,removedCount:this.#o.get(e.name)||0}))}getStats(){return Object.fromEntries(this.#o)}};var c=class{blockedRoutes=new Set;previousUrl="";isInitialized=!1;redirecting=!1;constructor(){this.initializeBlockedRoutes()}initializeBlockedRoutes(){this.blockedRoutes.add("/shorts"),this.blockedRoutes.add("/community"),this.blockedRoutes.add("/live"),this.blockedRoutes.add("/notifications")}startMonitoring(){if(this.isInitialized)return;this.previousUrl=window.location.pathname,document.addEventListener("click",t=>this.handleLinkClick(t),!0),this.interceptHistoryAPI(),this.interceptReplaceState();let e=window.history.pushState;window.history.pushState=(...t)=>{let o=e.apply(window.history,t);return this.handleStateChange(),o},window.addEventListener("popstate",()=>this.handleStateChange()),setInterval(()=>this.validateCurrentRoute(),1e3),console.log("[Youtube Focus] Route blocking started"),this.isInitialized=!0}interceptHistoryAPI(){let e=window.history.pushState;window.history.pushState=(...t)=>{let o=t[2];if(this.isBlockedRoute(o)){console.log(`[Youtube Focus] Blocked pushState to ${o}`);return}return e.apply(window.history,t)}}interceptReplaceState(){let e=window.history.replaceState;window.history.replaceState=(...t)=>{let o=t[2];if(this.isBlockedRoute(o)){console.log(`[Youtube Focus] Blocked replaceState to ${o}`);return}return e.apply(window.history,t)}}handleLinkClick(e){if(!(e instanceof MouseEvent))return;let t=null;if(e.target instanceof HTMLAnchorElement?t=e.target:e.target instanceof HTMLElement&&(t=e.target.closest("a")),!(!t||!t.href))try{let o=new URL(t.href);if(!this.isYoutubeUrl(o))return;let r=o.pathname;this.isBlockedRoute(r)&&(e.preventDefault(),e.stopPropagation(),console.log(`[Youtube Focus] Blocked navigation to ${r}`),this.redirectToHome())}catch(o){console.warn("[Youtube Focus] Error parsing link:",o)}}handleStateChange(){let e=window.location.pathname;this.isBlockedRoute(e)&&(console.log(`[Youtube Focus] Detected blocked route in history: ${e}`),this.redirectToHome()),this.previousUrl=e}isYoutubeUrl(e){let t=e.hostname;return t==="youtube.com"||t==="www.youtube.com"}isBlockedRoute(e){for(let t of this.blockedRoutes)if(e===t||e.startsWith(t+"/"))return!0;return!1}redirectToHome(){window.history.pushState({},"","/"),window.dispatchEvent(new PopStateEvent("popstate"))}validateCurrentRoute(){let e=window.location.pathname;if(this.isBlockedRoute(e)){if(this.redirecting){console.warn("[YouTube Focus] Already redirecting, ignoring...");return}this.redirecting=!0,console.log(`[YouTube Focus] Detected blocked route ${e}, redirecting to /`),window.history.replaceState({},"","/"),requestAnimationFrame(()=>{this.loadYoutubeContent("/"),this.redirecting=!1})}}setRouteBlocked(e,t){t?this.blockedRoutes.add(e):this.blockedRoutes.delete(e)}getBlockedRoutes(){return Array.from(this.blockedRoutes)}loadYoutubeContent(e){let t=new PopStateEvent("popstate",{bubbles:!0,cancelable:!0});window.dispatchEvent(t);try{window.ytInitialData&&console.debug("[Youtube Focus] Reloading YouTube initial data")}catch{console.debug("[Youtube Focus] Could not access Youtube internals")}}};var d=class{domPruner;routeBlocker;isInitialized=!1;constructor(){this.domPruner=new u(300),this.routeBlocker=new c}async init(){if(!this.isInitialized)try{console.log("[Youtube Focus] Initializing content script");let e=this.domPruner.prune();console.log(`[Youtube Focus] Initial Cleanup: removed ${e} elements`);let t=5;for(let o=0;o<t;o++)await new Promise(r=>setTimeout(r,200)),e+=this.domPruner.prune();this.applyStyles(),this.domPruner.startObserving(),this.routeBlocker.startMonitoring(),this.routeBlocker.validateCurrentRoute(),this.setupMessageListener(),this.isInitialized=!0,console.log("[Youtube Focus] Content script initialized successfully")}catch(e){console.error("[Youtube Focus] Initialization error:",e)}}applyStyles(){let e=document.createElement("style");e.id="youtube-focus-styles",e.textContent=`
      
      #content-wrapper {
        margin-right: 0 !important;
      }

      
      .html5-video-player {
        max-width: 100% !important;
      }

      ytd-video-primary-info-renderer {
        margin-right: 0 !important;
      }

      
      #primary {
        margin: 0 !important;
        padding: 12px 16px !important;
        max-width: 100% !important;
      }

      #columns {
        display: grid !important;
        grid-template-columns: 1fr !important;
        margin: 0 !important;
        gap: 0 !important;
      }
      
       ::-webkit-scrollbar {
        width: 0;
        height: 0;
      } */

      
      yt-icon-button {
        opacity: 0.8;
      }

      yt-icon-button:hover {
        opacity: 1;
      }

      
      ytd-comments-section-renderer {
        background: transparent !important;
        border: none !important;
      }

      
      yt-chip {
        opacity: 0.7;
      }

      
      .html5-video-container {
        width: 100% !important;
        background: #000 !important;
        margin: 0 !important;
      }

      
      .ytp-tooltip {
        display: none !important;
      }
    `,document.head.appendChild(e),console.log("[Youtube Focus] Styles applied")}setupMessageListener(){chrome.runtime.onMessage.addListener((e,t,o)=>{try{this.handleMessage(e,o)}catch(r){console.error("[Youtube Focus] Message handler error:",r),o({error:String(r)})}return!0})}handleMessage(e,t){switch(console.log("[Youtube Focus] Receieved message:",e.type,e.payload),e.type){case"CONFIG_REQUEST":{t({rules:this.domPruner.getRules(),routes:this.routeBlocker.getBlockedRoutes(),stats:this.domPruner.getStats()});break}case"CONFIG_UPDATE":{let o=e.payload;o.ruleName&&typeof o.enabled=="boolean"&&(this.domPruner.enableRule(o.ruleName,o.enabled),t({success:!0}));break}case"ROUTE_BLOCKED":{let o=e.payload,r=this.routeBlocker.getBlockedRoutes().includes(o);t({isBlocked:r});break}case"MUTATION_DETECTED":{let o=this.domPruner.prune();t({removed:o});break}default:console.warn("[Youtube Focus] Unknown message type:",e.type),t({error:"Unknown message type"})}}async loadConfigFromBackground(){let t=(await chrome.runtime.sendMessage({type:"CONFIG_REQUEST",timestamp:Date.now()}))?.config?.rules;if(t)for(let[o,r]of Object.entries(t))this.domPruner.enableRule(o,r)}destroy(){this.domPruner.stopObserving(),console.log("[Youtube Focus] Content script destroyed")}},m=new d;document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>{m.init().catch(console.error)}):m.init().catch(console.error);window.addEventListener("beforeunload",()=>{m.destroy()});
//# sourceMappingURL=content.js.map
