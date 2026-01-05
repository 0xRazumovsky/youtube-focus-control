var i={shorts:{feed:'ytInitialData["contents"]["twoColumnBrowseResultsRenderer"]["tabs"]?.find(t => t.tabRenderer?.content?.richShelfRenderer)',shortsFeed:'a[href="/shorts"]',shortsContainer:'ytm-shorts-lockup, [data-uix-load-more-href*="/shorts"]',shortsThumbnail:'a.yt-simple-endpoint[href^="/shorts/"]',shortsTab:'yt-tab-shape:has(a[href="/shorts"])'},recommendations:{sidePanel:'[id="secondary-inner"]',endScreenCards:".ytp-endscreen-content",autoplayPreview:".ytp-pause-overlay-container",suggestions:"ytd-compact-video-renderer, ytd-video-renderer"},buttons:{notification:'[aria-label="Notifications"]',createButton:'[aria-label*="Create"]',youButton:'[aria-label="You"]'},comments:{section:"ytd-comments-section-renderer",container:"#comments"},visual:{masthead:"#masthead-container",notifications:".yt-user-menu yt-notification-manager"}};var u=class{#e=new Map;#t=null;#n=new Set;#o=0;#r=300;constructor(e=300){this.#r=e,this.initializeRules(),this.#o=Date.now()}addRule(e){this.#e.set(e.name,e)}initializeRules(){this.addRule({name:"removeShorts",selectors:[i.shorts.shortsFeed,i.shorts.shortsContainer,i.shorts.shortsThumbnail,i.shorts.shortsTab],enabled:!0,priority:"critical"}),this.addRule({name:"removeSidebar",selectors:[i.recommendations.sidePanel],enabled:!0,priority:"high"}),this.addRule({name:"removeEndscreen",selectors:[i.recommendations.endScreenCards],enabled:!0,priority:"high"}),this.addRule({name:"removeComments",selectors:[i.comments.container,i.comments.section],enabled:!1,priority:"normal"}),this.addRule({name:"removeNotifications",selectors:[i.buttons.notification],enabled:!0,priority:"normal"}),this.addRule({name:"removeCreateButton",selectors:[i.buttons.createButton],enabled:!0,priority:"low"})}prune(){let e=new Map,t=0;for(let[r,n]of this.#e.entries()){if(!n.enabled)continue;let s=[];for(let l of n.selectors)try{let a=document.querySelectorAll(l);s.push(...Array.from(a))}catch(a){console.warn(`[Youtube Focus] Invalid selector in ${r}: ${l}`,a)}s.length>0&&e.set(r,s)}let o=Array.from(e.entries()).sort((r,n)=>{let s={critical:0,high:1,normal:2,low:3},l=this.#e.get(r[0]),a=this.#e.get(n[0]);return s[l.priority]-s[a.priority]});for(let[,r]of o)for(let n of r)n.parentNode&&(n.remove(),t++);return t}startObserving(){if(this.#t)return;let e={childList:!0,subtree:!0,attributes:!0,attributeFilter:["data-video-id","href","aria-label"],attributeOldValue:!1,characterData:!1};this.#t=new MutationObserver(t=>{this.handleMutations(t)}),this.#t.observe(document.documentElement,e),console.log("[Youtube Focus] DOM observer started")}stopObserving(){this.#t&&this.#t.disconnect()}handleMutations(e){let t=Date.now();if(t-this.#o<this.#r)return;let r=!1;for(let n of e)if(n.addedNodes.length>0){r=!0;break}if(r){this.#o=t;let n=this.prune();n>0&&console.debug(`[Youtube Focus] Removed ${n} elements after mutation`)}}enableRule(e,t){let o=this.#e.get(e);o&&(o.enabled=t,this.prune())}getRuleStatus(e){return this.#e.get(e)?.enabled}getRules(){return Array.from(this.#e.values()).map(e=>({name:e.name,enabled:e.enabled,priority:e.priority}))}};var c=class{blockedRoutes=new Set;previousUrl="";isInitialized=!1;constructor(){this.initializeBlockedRoutes()}initializeBlockedRoutes(){this.blockedRoutes.add("/shorts"),this.blockedRoutes.add("/community"),this.blockedRoutes.add("/live"),this.blockedRoutes.add("/notifications")}startMonitoring(){if(this.isInitialized)return;this.previousUrl=window.location.pathname,document.addEventListener("click",t=>this.handleLinkClick(t),!0);let e=window.history.pushState;window.history.pushState=(...t)=>{let o=e.apply(window.history,t);return this.handleStateChange(),o},window.addEventListener("popstate",()=>this.handleStateChange()),console.log("[Youtube Focus] Route blocking started"),this.isInitialized=!0}handleLinkClick(e){if(!(e instanceof MouseEvent))return;let t=null;if(e.target instanceof HTMLAnchorElement?t=e.target:e.target instanceof HTMLElement&&(t=e.target.closest("a")),!t||!t.href)return;let o=new URL(t.href);if(!this.isYoutubeUrl(o))return;let r=o.pathname;this.isBlockedRoute(r)&&(e.preventDefault(),e.stopPropagation(),console.log(`[Youtube Focus] Blocked navigation to ${r}`),this.redirectToHome())}handleStateChange(){let e=window.location.pathname;this.isBlockedRoute(e)&&(console.log(`[Youtube Focus] Detected blocked route in history: ${e}`),this.redirectToHome()),this.previousUrl=e}isYoutubeUrl(e){let t=e.hostname;return t==="youtube.com"||t==="www.youtube.com"}isBlockedRoute(e){for(let t of this.blockedRoutes)if(e===t||e.startsWith(t+"/"))return!0;return!1}redirectToHome(){window.history.pushState({},"","/"),window.dispatchEvent(new PopStateEvent("popstate"))}validateCurrentRoute(){this.isBlockedRoute(window.location.pathname)&&(console.warn("[Youtube Focus] User is on blocked route, redirecting..."),this.redirectToHome())}setRouteBlocked(e,t){t?this.blockedRoutes.add(e):this.blockedRoutes.delete(e)}getBlockedRoutes(){return Array.from(this.blockedRoutes)}};var d=class{domPruner;routeBlocker;isInitialized=!1;constructor(){this.domPruner=new u(300),this.routeBlocker=new c}async init(){if(!this.isInitialized)try{console.log("[Youtube Focus] Initializing content script");let e=this.domPruner.prune();console.log(`[Youtube Focus] Initial Cleanup: removed${e} elements`),this.applyStyles(),this.domPruner.startObserving(),this.routeBlocker.startMonitoring(),this.routeBlocker.validateCurrentRoute(),this.setupMessageListener(),this.isInitialized=!0,console.log("[Youtube Focus] Content script initialized successfully")}catch(e){console.error("[Youtube Focus] Initialization error:",e)}}applyStyles(){let e=document.createElement("style");e.id="youtube-focus-styles",e.textContent=`
      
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
        padding: 0 !important;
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
        background: #000 !important;
      }

      
      .ytp-tooltip {
        display: none !important;
      }
    `,document.head.appendChild(e),console.log("[Youtube Focus] Styles applied")}setupMessageListener(){chrome.runtime.onMessage.addListener((e,t,o)=>{try{this.handleMessage(e,o)}catch(r){console.error("[Youtube Focus] Message handler error:",r),o({error:String(r)})}return!0})}handleMessage(e,t){switch(console.log("[Youtube Focus] Receieved message:",e.type),e.type){case"CONFIG_REQUEST":{t({rules:this.domPruner.getRules(),routes:this.routeBlocker.getBlockedRoutes()});break}case"ROUTE_BLOCKED":{let o=e.payload,r=this.routeBlocker.getBlockedRoutes().includes(o);t({isBlocked:r});break}case"MUTATION_DETECTED":{let o=this.domPruner.prune();t({removed:o});break}default:console.warn("[Youtube Focus] Unknown message type:",e.type),t({error:"Unknown message type"})}}destroy(){this.domPruner.stopObserving(),console.log("[Youtube Focus] Content script destroyed")}},m=new d;document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>{m.init().catch(console.error)}):m.init().catch(console.error);window.addEventListener("beforeunload",()=>{m.destroy()});
