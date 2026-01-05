/**  This is a file where we delete elements from DOM
 * Key idea is DELETE Element, not to use "display: none"
 * 1. Youtube's code is not creating deleted elements again
 * 2. More free memory (we don't use trash stuff we don't need)
 * 3. Youtube's scripts not running for deleted elements
 * 4. It's just feels right - if element is not there, it's not there
 */
import { YOUTUBE_SELECTORS, DOMRule } from "../types";

export class DOMPruner {
  #rules: Map<string, DOMRule> = new Map();
  #observer: MutationObserver | null = null;
  #pendingCleanup = new Set<string>();
  #lastCleanupTime = 0;
  #throttleMs = 300;
  #removalStats = new Map<string, number>();

  constructor(throttleMs: number = 300) {
    this.#throttleMs = throttleMs;
    this.initializeRules();
    this.#lastCleanupTime = Date.now();
  }

  private addRule(rule: DOMRule): void {
    this.#rules.set(rule.name, rule);
    this.#removalStats.set(rule.name, 0);
  }

  /**
   * Initialize rules with priorities
   * Prioritity is important: first we delete critical elements,
   * then delete less important (to save runtime)
   */
  private initializeRules(): void {
    // Shorts is critical. It's first thing we want to delete
    this.addRule({
      name: "removeShorts",
      selectors: [
        YOUTUBE_SELECTORS.shorts.sidebarTab,
        YOUTUBE_SELECTORS.shorts.navLink,
        YOUTUBE_SELECTORS.shorts.tabContainer,
        YOUTUBE_SELECTORS.shorts.shortsFeed,
        YOUTUBE_SELECTORS.shorts.shortsContainer,
        YOUTUBE_SELECTORS.shorts.shortsThumbnail,
        YOUTUBE_SELECTORS.shorts.shortsTab,
      ],
      enabled: true,
      priority: "critical",
    });

    // Side panel reco
    this.addRule({
      name: "removeSidebar",
      selectors: [YOUTUBE_SELECTORS.recommendations.sidePanel],
      enabled: true,
      priority: "high",
    });

    // End screen cards when video ends
    this.addRule({
      name: "removeEndscreen",
      selectors: [YOUTUBE_SELECTORS.recommendations.endScreenCards],
      enabled: true,
      priority: "high",
    });

    // Comments - optional
    this.addRule({
      name: "removeComments",
      selectors: [
        YOUTUBE_SELECTORS.comments.container,
        YOUTUBE_SELECTORS.comments.section,
      ],
      enabled: false,
      priority: "normal",
    });

    // UI Notifications
    this.addRule({
      name: "removeNotifications",
      selectors: [YOUTUBE_SELECTORS.buttons.notification],
      enabled: true,
      priority: "normal",
    });

    this.addRule({
      name: "removeCreateButton",
      selectors: [YOUTUBE_SELECTORS.buttons.createButton],
      enabled: true,
      priority: "low",
    });

    this.addRule({
      name: "removeAutoplayPreview",
      selectors: [YOUTUBE_SELECTORS.recommendations.autoplayPreview],
      enabled: true,
      priority: "normal",
    });
  }

  /**
   * Main method is apply all the rules to current DOM
   * Works in 3 stages
   * 1. Collect all elements we need to delete (for every selector)
   * 2. Sort for priority
   * 3. Delete
   */
  public prune(): number {
    const elementsToRemove = new Map<string, Element[]>();
    let totalRemoved = 0;

    // Stage 1
    for (const [ruleName, rule] of this.#rules.entries()) {
      if (!rule.enabled) continue;

      const elements: Element[] = [];

      for (const selector of rule.selectors) {
        try {
          const found = document.querySelectorAll(selector);
          elements.push(...Array.from(found));
        } catch (error) {
          console.warn(
            `[Youtube Focus] Invalid selector in ${ruleName}: ${selector}`,
            error
          );
        }
      }

      if (elements.length > 0) {
        const unique = Array.from(new Set(elements));
        elementsToRemove.set(ruleName, unique);
      }
    }

    // Stage 2
    const sortedRules = Array.from(elementsToRemove.entries()).sort((a, b) => {
      const priorityMap = { critical: 0, high: 1, normal: 2, low: 3 };
      const ruleA = this.#rules.get(a[0]);
      const ruleB = this.#rules.get(b[0]);
      return priorityMap[ruleA!.priority] - priorityMap[ruleB!.priority];
    });

    // Stage 3
    for (const [ruleName, elements] of sortedRules) {
      for (const element of elements) {
        // Check if element is still in DOM
        // Maybe it's already deleted like child element of other element
        if (element.parentNode) {
          element.remove();
          totalRemoved++;

          const stats = this.#removalStats.get(ruleName) || 0;
          this.#removalStats.set(ruleName, stats + 1);
        }
      }
    }
    return totalRemoved;
  }

  /**
   * Run observing for DOM mutations
   * Youtube is SPA so we need to react for dynamic changes
   *
   * MutationObserver is checking:
   * - New nodes - YouTube loades recommendations
   * - Deleted nodes - Youtube clears old content
   * - Attribute changes - Youtube changes element's visibilty
   */
  public startObserving(): void {
    if (this.#observer) return; // Already working

    // Observer configuration
    const observerConfig: MutationObserverInit = {
      childList: true, // Listen add/delete childs
      subtree: true, // Listen to the whole tree
      attributes: true, // Listen to attribute changes
      attributeFilter: [
        "data-video-id",
        "href",
        "aria-label",
        "data-tab-target",
      ],
      attributeOldValue: false,
      characterData: false,
    };

    this.#observer = new MutationObserver((mutations) => {
      this.handleMutations(mutations);
    });

    this.#observer.observe(document.documentElement, observerConfig);
    console.log("[Youtube Focus] DOM observer started");
  }

  public stopObserving(): void {
    if (!this.#observer) return;

    this.#observer.disconnect();
  }

  /**
   * Mutation handler with throttling
   * Youtube can generate hundreds mutations in second when we scrolling
   * We can't call prune() every time - it will kill perfomance
   * Instead we collect mutations and change rules in N milliseconds
   */
  private handleMutations(mutations: MutationRecord[]): void {
    const now = Date.now();
    const timeSinceLastCleanup = now - this.#lastCleanupTime;

    if (timeSinceLastCleanup < this.#throttleMs) {
      // Return because not the right time...
      return;
    }

    // Check if there any interesting mutations
    let hasRelevantMutation = false;

    for (const mutation of mutations) {
      // If new nodes was added - it most likely YT recommendations
      if (mutation.addedNodes.length > 0) {
        hasRelevantMutation = true;
        break;
      }
    }

    if (hasRelevantMutation) {
      this.#lastCleanupTime = now;
      const removed = this.prune();
      if (removed > 0) {
        console.debug(
          `[Youtube Focus] Removed ${removed} elements after mutation`
        );
      }
    }
  }

  /**
   * Enable/Disable rules
   */
  public enableRule(ruleName: string, enabled: boolean): void {
    const rule = this.#rules.get(ruleName);
    if (rule) {
      rule.enabled = enabled;
      this.prune(); // Immediately apply changes
    }
  }
  /**
   * Get rule's status
   */
  public getRuleStatus(ruleName: string): boolean | undefined {
    return this.#rules.get(ruleName)?.enabled;
  }

  /**
   * Get all rules (for debugging and UI)
   */
  public getRules(): Array<{
    name: string;
    enabled: boolean;
    priority: string;
    removedCount: number;
  }> {
    return Array.from(this.#rules.values()).map((rule) => ({
      name: rule.name,
      enabled: rule.enabled,
      priority: rule.priority,
      removedCount: this.#removalStats.get(rule.name) || 0,
    }));
  }

  public getStats(): Record<string, number> {
    return Object.fromEntries(this.#removalStats);
  }
}
