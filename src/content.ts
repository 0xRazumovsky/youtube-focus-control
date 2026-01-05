/**
 * Content script is entry point
 *
 * It's script that works in context of YT page
 * It gets all layers (DOMPruner, RouteBlocker, Styling) and coordinate work
 */

import { DOMPruner } from "./content/domPruner";
import { RouteBlocker } from "./content/routeBlocker";
import { ExtensionMessage, MessageType } from "./types";

/**
 * ContentScriptManager - main class that works with everything
 */
class ContentScriptManager {
  private domPruner: DOMPruner;
  private routeBlocker: RouteBlocker;
  private isInitialized = false;

  constructor() {
    this.domPruner = new DOMPruner(300); // Throttle 300ms
    this.routeBlocker = new RouteBlocker();
  }

  /**
   * Initialization
   * This is first what runs when content script loading
   */
  async init(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log("[Youtube Focus] Initializing content script");

      // Stage 1: First cuttoff
      // This is critical part. Page is only started to load and Youtube
      // started to add elements. We need to delete it as fast as we can
      let initialRemoved = this.domPruner.prune();
      console.log(
        `[Youtube Focus] Initial Cleanup: removed ${initialRemoved} elements`
      );

      let attempts = 5;
      for (let i = 0; i < attempts; i++) {
        await new Promise((resolve) => setTimeout(resolve, 200)); // 200ms вместо 100
        initialRemoved += this.domPruner.prune();
      }

      // Stage 2: Apply the styles
      this.applyStyles();

      // Stage 3: Start monitoring
      // DOMPruner will observe mutations and delete new elements
      this.domPruner.startObserving();

      // Stage 4: Run routes blocking
      // RouteBlocker will get navigation
      this.routeBlocker.startMonitoring();

      // Stage 5: Check current URL
      // User might be not on /shorts
      this.routeBlocker.validateCurrentRoute();

      // Stage 6: Listen all message from backgroung script
      this.setupMessageListener();

      this.isInitialized = true;
      console.log("[Youtube Focus] Content script initialized successfully");
    } catch (error) {
      console.error("[Youtube Focus] Initialization error:", error);
    }
  }

  /**
   * Apply minimalistic CSS
   * It's not a decoration, actually it's decoration deleting
   */
  private applyStyles(): void {
    const style = document.createElement("style");
    style.id = "youtube-focus-styles";
    style.textContent = `
      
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
    `;

    document.head.appendChild(style);
    console.log("[Youtube Focus] Styles applied");
  }

  /**
   * Setup message listener from background script
   * It allows us to dynamically work with extension without reloading
   */
  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener(
      (message: ExtensionMessage, sender, sendResponse) => {
        try {
          this.handleMessage(message, sendResponse);
        } catch (error) {
          console.error("[Youtube Focus] Message handler error:", error);
          sendResponse({ error: String(error) });
        }
        return true;
      }
    );
  }

  /**
   * Message handler
   */
  private handleMessage(
    message: ExtensionMessage,
    sendResponse: (response: any) => void
  ): void {
    console.log(
      "[Youtube Focus] Receieved message:",
      message.type,
      message.payload
    );

    switch (message.type) {
      // Config request
      case "CONFIG_REQUEST": {
        sendResponse({
          rules: this.domPruner.getRules(),
          routes: this.routeBlocker.getBlockedRoutes(),
          stats: this.domPruner.getStats(),
        });
        break;
      }

      case "CONFIG_UPDATE": {
        const config = message.payload as any;
        if (config.ruleName && typeof config.enabled === "boolean") {
          this.domPruner.enableRule(config.ruleName, config.enabled);
          sendResponse({ success: true });
        }
        break;
      }

      // Route check
      case "ROUTE_BLOCKED": {
        const route = message.payload as string;
        const isBlocked = this.routeBlocker.getBlockedRoutes().includes(route);
        sendResponse({ isBlocked });
        break;
      }

      // DOM Cleanup
      case "MUTATION_DETECTED": {
        const removed = this.domPruner.prune();
        sendResponse({ removed });
        break;
      }

      default: {
        console.warn("[Youtube Focus] Unknown message type:", message.type);
        sendResponse({ error: "Unknown message type" });
      }
    }
  }

  private async loadConfigFromBackground(): Promise<void> {
    const response = await chrome.runtime.sendMessage({
      type: "CONFIG_REQUEST",
      timestamp: Date.now(),
    });

    const savedRules = response?.config?.rules;
    if (savedRules) {
      for (const [ruleName, enabled] of Object.entries(savedRules)) {
        this.domPruner.enableRule(ruleName, enabled as boolean);
      }
    }
  }

  /**
   * Cleanup in loading
   */
  destroy(): void {
    this.domPruner.stopObserving();
    console.log("[Youtube Focus] Content script destroyed");
  }
}

/**
 * Initialization
 *
 * We create new global instance and initialize it
 * Document.readyState might be:
 * - "loading" - document is still loading
 * - "interactive" - DOM is set but resources still loading
 * - "complete" - all good
 *
 * We initialize early as possible ("document_start" in manifest.json)
 * so readyState will be "loading"
 */

const manager = new ContentScriptManager();

if (document.readyState === "loading") {
  // Wait till DOM is ready
  document.addEventListener("DOMContentLoaded", () => {
    manager.init().catch(console.error);
  });
} else {
  // DOM is ready
  manager.init().catch(console.error);
}

// Cleanup when page loads
window.addEventListener("beforeunload", () => {
  manager.destroy();
});

export {};
