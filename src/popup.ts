/**
 * Popup script - UI for manage extension
 *
 * This script works in popup's context
 * It can:
 * 1. Sends message content scripts to Youtube
 * 2. Manage config
 */

import { ExtensionMessage, RuleInfo, PopupState } from "./types";

class PopupManager {
  #state: PopupState | null = null;
  #contentContainer: HTMLElement | null = null;
  #errorContainer: HTMLElement | null = null;

  async init(): Promise<void> {
    this.#contentContainer = document.getElementById("content");
    this.#errorContainer = document.getElementById("error-container");

    try {
      await this.loadState();
      this.render();
      this.setupRefreshInterval();
    } catch (error) {
      this.showError(String(error));
    }
  }

  /**
   * Loads state from YT's active tab
   */
  private async loadState(): Promise<void> {
    const tabs = await chrome.tabs.query({
      url: ["https://www.youtube.com/*", "https://youtube.com/*"],
    });

    if (tabs.length === 0) {
      throw new Error("No Youtube tab open. Open Youtube first.");
    }

    const tab = tabs[0];
    if (!tab?.id) {
      throw new Error("Could not find active tab");
    }

    try {
      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "CONFIG_REQUEST",
        timestamp: Date.now(),
      } as ExtensionMessage);

      console.log("[Popup] STATE:", response);
      this.#state = response;
    } catch (err) {
      throw new Error(
        err instanceof Error ? err.message : "Failed to load state"
      );
    }
  }

  /**
   * Render UI
   */
  private render(): void {
    if (!this.#state || !this.#contentContainer) return;

    let html = '<div class="controls">';

    // DOM Rules
    html += '<div class="section-title">DOM Rules</div>';
    for (const rule of this.#state.rules) {
      html += this.renderRule(rule);
    }

    // Blocked routes
    if (this.#state.routes && this.#state.routes.length > 0) {
      html += '<div class="section-title">Blocked Routes</div>';
      for (const route of this.#state.routes) {
        html += `<div class="control-group"> 
            <span style="color: #888; font-size: 12px; font-family: monospace;">${route}</span>
        </div>`;
      }
    }

    // === Actions ===
    html += '<div class="actions">';
    html += '<button class="btn-secondary" id="refresh-btn">Refresh</button>';
    html +=
      '<button class="btn-primary" id="force-cleanup-btn">Force Cleanup</button>';
    html += "</div>";

    html += "</div>";

    this.#contentContainer.innerHTML = html;

    // Add handlers
    this.setupEventListeners();
  }

  /**
   * Render one rule
   */
  private renderRule(rule: RuleInfo): string {
    return `<div class="control-group">
      <label>
        <input 
          type="checkbox" 
          ${rule.enabled ? "checked" : ""}
          data-rule="${rule.name}"
          class="rule-toggle"
        >
        <span class="rule-name">${this.humanizeRuleName(rule.name)}</span>
        <span class="rule-priority priority-${rule.priority}">${
      rule.priority
    }</span>
      </label>
    </div>`;
  }

  /**
   * Make rules readable to humans
   */
  private humanizeRuleName(name: string): string {
    const map: Record<string, string> = {
      removeShorts: "Block YouTube Shorts",
      removeRecommendations: "Hide Recommendations",
      removeComments: "Hide Comments",
      removeNotifications: "Hide Notifications",
      removeCreateButton: "Hide Create Button",
    };

    return map[name] || name;
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    // === Toggle rules ===
    const toggles = document.querySelectorAll(".rule-toggle");
    for (const toggle of toggles) {
      toggle.addEventListener("change", (e) => {
        const input = e.target as HTMLInputElement;
        const ruleName = input.dataset.rule;
        if (ruleName) {
          this.toggleRule(ruleName, input.checked);
        }
      });
    }

    // === Refresh button ===
    document.getElementById("refresh-btn")?.addEventListener("click", () => {
      this.init();
    });

    // === Force cleanup button ===
    document
      .getElementById("force-cleanup-btn")
      ?.addEventListener("click", () => {
        this.forceCleanup();
      });
  }

  /**
   * Toggle rule
   */
  private async toggleRule(ruleName: string, enabled: boolean): Promise<void> {
    const tabs = await chrome.tabs.query({
      url: ["https://www.youtube.com/*", "https://youtube.com/*"],
    });
    if (tabs.length === 0) return;

    const tab = tabs[0];
    if (!tab?.id) return;

    try {
      await chrome.tabs.sendMessage(tab?.id, {
        type: "CONFIG_UPDATE",
        payload: { ruleName, enabled },
        timestamp: Date.now(),
      } as ExtensionMessage);

      // Reload state
      await this.loadState();
      this.render();
    } catch (error) {
      console.error("[Popup] Failed to toggle rule:", error);
      this.showError("Failed to update rule");
    }
  }

  /**
   * Force cleanup
   */
  private async forceCleanup(): Promise<void> {
    const tabs = await chrome.tabs.query({
      url: ["https://www.youtube.com/*", "https://youtube.com/*"],
    });
    if (tabs.length === 0) return;

    const tab = tabs[0];
    if (!tab?.id) return;

    try {
      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "MUTATION_DETECTED",
        timestamp: Date.now(),
      } as ExtensionMessage);
      console.log("[Popup] Force cleanup executed");

      // Reload state
      await this.loadState();
      this.render();
    } catch (error) {
      console.error("[Popup] Force cleanup failed:", error);
      this.showError("Force cleanup failed");
    }
  }

  /**
   * Show error
   */
  private showError(message: string): void {
    if (!this.#errorContainer) return;

    this.#errorContainer.innerHTML = `<div class="error">${message}</div>`;
    this.#contentContainer!.innerHTML = "";
  }

  /**
   * Auto-refresh every 5 seconds
   */
  private setupRefreshInterval(): void {
    setInterval(() => {
      this.loadState()
        .then(() => {
          this.render();
        })
        .catch(console.error);
    }, 5000);
  }

  /**
   * Ensure content script is alive
   */
  private async ensureContentScript(tabId: number): Promise<boolean> {
    try {
      await chrome.tabs.sendMessage(tabId, { type: "PING" });
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * === INITIALIZATION ===
 */
const popup = new PopupManager();
popup.init().catch(console.error);
