/**
 * Content selectors for delete
 */
export const YOUTUBE_SELECTORS = {
  // All Shorts ecosystem
  shorts: {
    feed: 'ytInitialData["contents"]["twoColumnBrowseResultsRenderer"]["tabs"]?.find(t => t.tabRenderer?.content?.richShelfRenderer)',
    shortsFeed: 'a[href="/shorts"]',
    shortsContainer: 'ytm-shorts-lockup, [data-uix-load-more-href*="/shorts"]',
    shortsThumbnail: 'a.yt-simple-endpoint[href^="/shorts/"]',
    shortsTab: 'yt-tab-shape:has(a[href="/shorts"])',
    sidebarTab: 'a[href="/shorts"]',
    navLink: 'ytd-guide-entry-renderer:has(a[href="/shorts"])',
    tabContainer: '[data-tab-target="/shorts"]',
  },

  // Recommendations and side panel
  recommendations: {
    sidePanel: '[id="secondary-inner"]',
    endScreenCards: ".ytp-endscreen-content",
    autoplayPreview: ".ytp-pause-overlay-container",
    suggestions: "ytd-compact-video-renderer, ytd-video-renderer",
  },

  // Buttons and UI elements
  buttons: {
    notification: '[aria-label="Notifications"]',
    createButton: '[aria-label*="Create"]',
    youButton: '[aria-label="You"]',
  },

  // Commentaries
  comments: {
    section: "ytd-comments-section-renderer",
    container: "#comments",
  },

  // Other visual useless stuff
  visual: {
    masthead: "#masthead-container",
    notifications: ".yt-user-menu yt-notification-manager",
  },
} as const;

/**
 * Routes patterns
 */
export enum BlockedRoutes {
  SHORTS = "/shorts",
  COMMUNITY = "/community",
  LIVE = "/live",
  STREAMS = "/streams",
  NOTIFICATIONS = "/notifications",
}

/**
 * Delete rules configuration
 */
export interface DOMRule {
  name: string;
  selectors: string[];
  enabled: boolean;
  priority: "critical" | "high" | "normal" | "low";
}

export interface RouteRule {
  pattern: RegExp | string;
  action: "block" | "redirect" | "redirect-to-home";
  enabled: boolean;
}

/**
 * Extension configuration - MUST MATCH DOMPruner rule names exactly!
 */
export interface ExtensionConfig {
  // delete from DOM - names must match DOMPruner.initializeRules()
  domRules: {
    removeShorts: boolean;
    removeSidebar: boolean;
    removeEndscreen: boolean;
    removeComments: boolean;
    removeNotifications: boolean;
    removeCreateButton: boolean;
    removeAutoplayPreview: boolean;
  };

  // Routes blocks
  routeRules: {
    blockShorts: boolean;
    blockCommunity: boolean;
    blockLive: boolean;
  };

  // Integration and monitoring
  integration: {
    trackMutations: boolean;
    mutationThrottle: number; // ms
    observeIframes: boolean;
  };

  // VisualRules
  styling: {
    minimalist: boolean;
    hideScrollbars: boolean;
    centerPlayer: boolean;
  };
}

/**
 * Default configuration (hard rules from start)
 * MUST match DOMPruner enabled states!
 */
export const DEFAULT_CONFIG: ExtensionConfig = {
  domRules: {
    removeShorts: true,
    removeSidebar: true,
    removeEndscreen: true,
    removeComments: false,
    removeNotifications: true,
    removeCreateButton: true,
    removeAutoplayPreview: true,
  },
  routeRules: {
    blockShorts: true,
    blockCommunity: true,
    blockLive: true,
  },
  integration: {
    trackMutations: true,
    mutationThrottle: 300,
    observeIframes: false,
  },
  styling: {
    minimalist: true,
    hideScrollbars: false,
    centerPlayer: true,
  },
};

/**
 * Messages beyond context (content - background)
 */
export type MessageType =
  | "GET_CONFIG"
  | "UPDATE_RULE"
  | "GET_RULES"
  | "CONFIG_UPDATED"
  | "ROUTE_BLOCKED"
  | "MUTATION_DETECTED"
  | "SYNC_STATE"
  | "PING";

export interface ExtensionMessage {
  type: MessageType;
  payload?: unknown;
  timestamp: number;
}

/**
 * Events of DOM mutations
 */
export interface MutationPayload {
  addedNodes: number;
  removeNodes: number;
  changedAttributes: string[];
  timestamp: number;
}

/**
 * Popup
 */
export interface RuleInfo {
  name: string;
  enabled: boolean;
  priority?: string;
}

export interface PopupState {
  rules: RuleInfo[];
  routes: string[];
}
