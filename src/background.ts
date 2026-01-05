/**
 * Background Service Worker - coordinator
 *
 * This is not a script that works apart from the page
 * It doesn't have permission to DOM but does to:
 * - chrome API (storage, tabs, permissions)
 * - messages from content script and popup
 *
 * It needs for:
 * 1. Working on extenstion state (savings to storage)
 * 2. Handling browser's events (setup, extension update)
 * 3. Coordination between content and UI (popup)
 */

import { ExtensionConfig, DEFAULT_CONFIG, ExtensionMessage } from "./types";

class BackgroundWorker {
  #config: ExtensionConfig = DEFAULT_CONFIG;
  #configLoaded = false;

  async init(): Promise<void> {
    console.log("[Youtube Focus] Background worker initializing");

    // Loading saved config from storage
    await this.loadConfig();

    // Listen messages from content scripts and popup
    this.setupMessageListener();

    // Listen extension setup
    this.setupEventListeners();

    console.log("[Youtube Focus] Background worker ready");
  }

  /**
   * Loading config from chrome.storage
   * Chrome Storage API asynchronous so we need await
   */
  private async loadConfig(): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.sync.get("config", (result) => {
        if (result.config) {
          this.#config = result.config;
          console.log("[Youtube Focus] Config loaded from storage");
        } else {
          this.#config = DEFAULT_CONFIG;
          console.log("[Youtube Focus] Using default config");
        }
        this.#configLoaded = true;
        resolve();
      });
    });
  }

  /**
   * Save config to storage
   */
  private async saveConfig(): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.sync.get({ config: this.#config }, () => {
        console.log("[Youtube Focus] Config saved to storage");
        resolve();
      });
    });
  }

  /**
   * Message handler
   *
   * Content scripts and popup sends messages here
   */
  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener(
      (message: ExtensionMessage, sender, sendResponse) => {
        console.log(
          "[Youtube Focus] Background received message:",
          message.type
        );

        switch (message.type) {
          // Config request
          case "CONFIG_REQUEST": {
            sendResponse({
              config: this.#config,
              timestamp: Date.now(),
            });
            break;
          }

          // Config update
          case "CONFIG_UPDATE": {
            const updateData = message.payload as Partial<ExtensionConfig>;
            this.#config = { ...this.#config, ...updateData };
            this.saveConfig().catch(console.error);

            // broadcast updates for all content scripts
            this.broadcastToAllTabs("CONFIG_UPDATE", this.#config);

            sendResponse({ success: true, config: this.#config });
            break;
          }

          // status request
          case "SYNC_STATE": {
            sendResponse({
              isInitialized: this.#configLoaded,
              config: this.#config,
            });
            break;
          }

          default: {
            console.warn("[Youtube Focus] Unknown message type", message.type);
            sendResponse({ error: "Unknown message type" });
          }
        }
        return true;
      }
    );
  }

  /**
   * Send message to all Youtube tavs
   * It is needed for config sync
   */
  private broadcastToAllTabs(type: string, payload: any): void {
    chrome.tabs.query(
      { url: ["*://youtube.com/*", "*://www.youtube.com/*"] },
      (tabs) => {
        for (const tab of tabs) {
          if (tab.id) {
            chrome.tabs
              .sendMessage(tab.id, {
                type,
                payload,
                timestamp: Date.now(),
              } as ExtensionMessage)
              .catch((error) => {
                // Tab might be unavailable
                console.debug(
                  "[Youtube Focus] Failed to send message to tab:",
                  error.message
                );
              });
          }
        }
      }
    );
  }

  /**
   * Listen browser events
   */
  private setupEventListeners(): void {
    // When extension set
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === "install") {
        console.log("[Youtube Focus] Extension installed");
      } else if (details.reason === "chrome_update") {
        console.log("[Youtube Focus] Extension updated");
        // Check if we need to update config
        this.migrateConfig(details.previousVersion);
      }
    });
  }

  /**
   * Migration of config for extension update
   * It's important if we added new fields in ExtensionConfig
   */
  private async migrateConfig(previousVersion?: string): Promise<void> {
    console.log(
      `[Youtube Focus] Migratinf config from version ${previousVersion}`
    );

    // This is empty for now
    // Will update for update logic
    // TODO

    await this.saveConfig();
  }
}

/**
 * Initialization
 */
const worker = new BackgroundWorker();
worker.init().catch(console.error);

// For debug
declare global {
  var youtubeBackgrounWorker: BackgroundWorker;
}
if (typeof globalThis !== "undefined") {
  globalThis.youtubeBackgrounWorker = worker;
}
