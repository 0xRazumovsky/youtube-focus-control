import { DOMPruner } from "./content/domPruner";
import { RouteBlocker } from "./content/routeBlocker";
import { ExtensionConfig, DEFAULT_CONFIG } from "./types";

class ContentScriptManager {
  private domPruner: DOMPruner;
  private routeBlocker: RouteBlocker;
  private isInitialized = false;
  private config: ExtensionConfig = { ...DEFAULT_CONFIG };

  constructor() {
    this.domPruner = new DOMPruner(300);
    this.routeBlocker = new RouteBlocker();
  }

  async init(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log("[Youtube Focus] Initializing content script");

      // STEP 1: Load config from background
      await this.loadConfigFromBackground();

      // STEP 2: Apply all rules from loaded config
      this.applyAllRules();

      // STEP 3: Initial cleanup
      let removed = this.domPruner.prune();
      console.log(
        `[Youtube Focus] Initial cleanup removed ${removed} elements`
      );

      for (let i = 0; i < 5; i++) {
        await new Promise((r) => setTimeout(r, 200));
        removed += this.domPruner.prune();
      }

      // STEP 4: Apply styles
      this.applyStyles();

      // STEP 5: Start monitoring
      this.domPruner.startObserving();
      this.routeBlocker.startMonitoring();
      this.routeBlocker.validateCurrentRoute();

      // STEP 6: Setup message listener
      this.setupMessageListener();

      this.isInitialized = true;
      console.log("[Youtube Focus] Content script initialized successfully");
    } catch (error) {
      console.error("[Youtube Focus] Initialization error:", error);
    }
  }

  private loadConfigFromBackground(): Promise<void> {
    return new Promise((resolve) => {
      try {
        (chrome.runtime as any).sendMessage(
          { type: "GET_CONFIG" },
          (response: any) => {
            if (response && typeof response === "object" && response.domRules) {
              this.config = response;
              console.log("[Youtube Focus] Config loaded from background");
            } else {
              console.log("[Youtube Focus] Using default config");
              this.config = { ...DEFAULT_CONFIG };
            }
            resolve();
          }
        );
      } catch (error) {
        console.error("[Youtube Focus] Failed to load config:", error);
        this.config = { ...DEFAULT_CONFIG };
        resolve();
      }
    });
  }

  private applyAllRules(): void {
    console.log("[Youtube Focus] Applying all rules from config");
    Object.entries(this.config.domRules).forEach(([ruleName, enabled]) => {
      this.domPruner.enableRule(ruleName, enabled);
      console.log(`[Youtube Focus] Rule "${ruleName}" set to ${enabled}`);
    });
  }

  private applyStyles(): void {
    const style = document.createElement("style");
    style.id = "youtube-focus-styles";
    style.textContent = `
      #content-wrapper { margin-right: 0 !important; }
      .html5-video-player { max-width: 100% !important; }
      ytd-video-primary-info-renderer { margin-right: 0 !important; }
      #primary { margin: 0 !important; padding: 12px 16px !important; max-width: 100% !important; }
      #columns { display: grid !important; grid-template-columns: 1fr !important; margin: 0 !important; gap: 0 !important; }
      ::-webkit-scrollbar { width: 0; height: 0; }
      yt-icon-button { opacity: 0.8; }
      yt-icon-button:hover { opacity: 1; }
      ytd-comments-section-renderer { background: transparent !important; border: none !important; }
      yt-chip { opacity: 0.7; }
      .html5-video-container { width: 100% !important; background: #000 !important; margin: 0 !important; }
      .ytp-tooltip { display: none !important; }
    `;
    document.head.appendChild(style);
    console.log("[Youtube Focus] Styles applied");
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener(
      (message: any, sender: any, sendResponse: any) => {
        try {
          console.log("[Youtube Focus] Content received:", message.type);
          this.handleMessage(message, sendResponse);
        } catch (error) {
          console.error("[Youtube Focus] Message error:", error);
          sendResponse({ error: String(error) });
        }
        return true;
      }
    );
  }

  private handleMessage(message: any, sendResponse: any): void {
    switch (message.type) {
      case "GET_RULES": {
        const rules = Object.entries(this.config.domRules).map(
          ([name, enabled]) => ({
            name,
            enabled,
          })
        );
        console.log("[Youtube Focus] Sending rules:", rules);
        sendResponse({ rules, routes: [] });
        break;
      }

      case "CONFIG_UPDATED": {
        const newConfig = message.payload;
        if (newConfig && newConfig.domRules) {
          this.config = newConfig;
          console.log("[Youtube Focus] Config updated from background");
          this.applyAllRules();
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false });
        }
        break;
      }

      default:
        console.warn("[Youtube Focus] Unknown message:", message.type);
        sendResponse({ error: "Unknown message type" });
    }
  }

  destroy(): void {
    this.domPruner.stopObserving();
    console.log("[Youtube Focus] Content script destroyed");
  }
}

const manager = new ContentScriptManager();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    manager.init().catch(console.error);
  });
} else {
  manager.init().catch(console.error);
}

window.addEventListener("beforeunload", () => {
  manager.destroy();
});

export {};
