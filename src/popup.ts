/**
 * Popup script - UI for manage extension
 *
 * This script works in popup's context
 * It can:
 * 1. Sends message content scripts to Youtube
 * 2. Get stats
 * 3. Manage config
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

    let response: PopupState;

    try {
      response = await chrome.tabs.sendMessage(tab.id, {
        type: "CONFIG_REQUEST",
        timestamp: Date.now(),
      } as ExtensionMessage);
      console.log("[Popup] STATE:", this.#state);
    } catch (err) {
      throw new Error(
        err instanceof Error ? err.message : "Failed to load state"
      );
    }
    this.#state = { ...response, stats: response?.stats ?? {} };
  }

  /**
   * Render UI
   */

  private render(): void {
    if (!this.#state || !this.#contentContainer) return;

    let html = '<div class="controls">';

    // DOM Rules
    html += '<div class="section-title">Content Filtering</div>';
    for (const rule of this.#state.rules) {
      html += this.renderRule(rule);
    }

    // Blocked routes
    html += '<div class="section-title">Blocked Routes</div>';
    for (const route of this.#state.routes) {
      html += `<div class="control-group"> 
            <span style="color: #888; font-size: 12px;"> ${route}</span>
        </div>`;
    }

    // Stats
    html += '<div class="section-title">Statistics</div>';
    html += '<div class="stats">';

    const stats = this.#state.stats || {};
    const totalRemoved = Object.values(stats).reduce((a, b) => a + b, 0);
    html += `<div class="stat-row">
      <span>Total elements removed:</span>
      <span class="stat-value">${totalRemoved}</span>
    </div>`;

    for (const [rule, count] of Object.entries(this.#state.stats)) {
      if (count > 0) {
        html += `<div class="stat-row">
          <span>${this.humanizeRuleName(rule)}:</span>
          <span class="stat-value">${count}</span>
        </div>`;
      }
    }

    html += "</div>";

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
        <span>${this.humanizeRuleName(rule.name)}</span>
        <span class="status">${rule.removedCount} removed</span>
      </label>
    </div>`;
  }

  /**
   * Make rules readable to humans
   */
  private humanizeRuleName(name: string): string {
    const map: Record<string, string> = {
      removeShorts: "Remove Shorts",
      removeSidebar: "Remove Sidebar",
      removeEndscreen: "Remove End-Screen Cards",
      removeAutoplayPreview: "Remove Autoplay Preview",
      removeComments: "Remove Comments",
      removeNotifications: "Remove Notifications",
      removeCreateButton: "Remove Create Button",
    };

    return map[name] || name;
  }

  /**
   * Добавляем обработчики событий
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
   * Переключаем правило
   */
  private async toggleRule(ruleName: string, enabled: boolean): Promise<void> {
    const tabs = await chrome.tabs.query({
      url: ["https://www.youtube.com/*", "https://youtube.com/*"],
    });
    if (tabs.length === 0) return;

    const tab = tabs[0];
    if (!tab?.id) return;

    await chrome.tabs.sendMessage(tab?.id, {
      type: "CONFIG_UPDATE",
      payload: { ruleName, enabled },
      timestamp: Date.now(),
    } as ExtensionMessage);

    await chrome.runtime.sendMessage({
      type: "CONFIG_UPDATE",
      payload: { rules: { [ruleName]: enabled } },
      timestamp: Date.now(),
    } as ExtensionMessage);

    // Перезагружаем состояние
    await this.loadState();
    this.render();
  }

  /**
   * Принудительная очистка
   */
  private async forceCleanup(): Promise<void> {
    const tabs = await chrome.tabs.query({
      url: ["https://www.youtube.com/*", "https://youtube.com/*"],
    });
    if (tabs.length === 0) return;

    const tab = tabs[0];
    if (!tab?.id) return;

    // let response: PopupState;
    try {
      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "MUTATION_DETECTED",
        timestamp: Date.now(),
      } as ExtensionMessage);
      console.log("[Popup] Force cleanup removed:", response?.removed);
    } catch (error) {
      throw new Error("Failed to load state");
    }

    // Перезагружаем
    await this.loadState();
    this.render();
  }

  /**
   * Показываем ошибку
   */
  private showError(message: string): void {
    if (!this.#errorContainer) return;

    this.#errorContainer.innerHTML = `<div class="error">${message}</div>`;
    this.#contentContainer!.innerHTML = "";
  }

  /**
   * Автообновление каждые 5 секунд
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
}

/**
 * === ИНИЦИАЛИЗАЦИЯ ===
 */
const popup = new PopupManager();
popup.init().catch(console.error);
