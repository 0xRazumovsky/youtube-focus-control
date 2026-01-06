import { ExtensionConfig, DEFAULT_CONFIG, ExtensionMessage } from "./types";

class BackgroundWorker {
  #config: ExtensionConfig = DEFAULT_CONFIG;
  #configLoaded = false;

  async init(): Promise<void> {
    console.log("[Youtube Focus] Background worker initializing");
    await this.loadConfig();
    this.setupMessageListener();
    this.setupEventListeners();
    console.log("[Youtube Focus] Background worker ready");
  }

  private async loadConfig(): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.local.get("youtubeFocusConfig", (result: any) => {
        if (result.youtubeFocusConfig) {
          this.#config = result.youtubeFocusConfig;
          console.log("[Youtube Focus] Config loaded from storage");
        } else {
          this.#config = { ...DEFAULT_CONFIG };
          console.log("[Youtube Focus] Using default config");
          this.saveConfig();
        }
        this.#configLoaded = true;
        resolve();
      });
    });
  }

  private saveConfig(): void {
    chrome.storage.local.set({ youtubeFocusConfig: this.#config }, () => {
      console.log("[Youtube Focus] Config saved to storage");
    });
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener(
      (message: any, sender: any, sendResponse: any) => {
        console.log("[Youtube Focus] Background received:", message.type);

        switch (message.type) {
          case "GET_CONFIG": {
            sendResponse(this.#config);
            break;
          }

          case "UPDATE_RULE": {
            const { ruleName, enabled } = message.payload || {};
            if (!ruleName || typeof enabled !== "boolean") {
              sendResponse({ success: false, error: "Invalid payload" });
              break;
            }

            if (ruleName in this.#config.domRules) {
              (this.#config.domRules as any)[ruleName] = enabled;
            } else if (ruleName in this.#config.routeRules) {
              (this.#config.routeRules as any)[ruleName] = enabled;
            }

            this.saveConfig();
            this.broadcastToAllTabs("CONFIG_UPDATED", this.#config);
            sendResponse({ success: true, config: this.#config });
            break;
          }

          default:
            sendResponse({ error: "Unknown message type" });
        }

        return true;
      }
    );
  }

  private broadcastToAllTabs(type: string, payload: any): void {
    chrome.tabs.query(
      { url: ["*://youtube.com/*", "*://www.youtube.com/*"] },
      (tabs: any[]) => {
        for (const tab of tabs) {
          if (tab.id) {
            chrome.tabs.sendMessage(tab.id, { type, payload }).catch(() => {
              // Ignore errors for closed tabs
            });
          }
        }
      }
    );
  }

  private setupEventListeners(): void {
    chrome.runtime.onInstalled.addListener((details: any) => {
      if (details.reason === "install") {
        console.log("[Youtube Focus] Extension installed");
        this.saveConfig();
      }
    });
  }
}

const worker = new BackgroundWorker();
worker.init().catch(console.error);

export {};
