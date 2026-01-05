/**
 * Route Blocker is the layer of routing
 *
 * YT is SPA (Single Page application). All transitions
 *  between pages are seamless. We need to take care of these transitions
 *
 * How does it works?
 * 1. User clicks on a link
 * 2. Link click is processing JS YT
 * 3. YT changes history and loades new content
 * 4. We are listen popstate and observe links
 * 5. If URL matches a blocked route, we block it
 */

import { BlockedRoutes } from "../types";

export class RouteBlocker {
  private blockedRoutes: Set<string> = new Set();
  private previousUrl: string = "";
  private isInitialized = false;
  private redirecting = false;

  constructor() {
    this.initializeBlockedRoutes();
  }

  /**
   * Initialize list of blocked routes
   * Hard rules on this stage
   * Later might be done as a config
   */
  private initializeBlockedRoutes(): void {
    // Critical routes always blocked
    this.blockedRoutes.add(BlockedRoutes.SHORTS);
    this.blockedRoutes.add(BlockedRoutes.COMMUNITY);

    // Optional routes
    this.blockedRoutes.add(BlockedRoutes.LIVE);
    this.blockedRoutes.add(BlockedRoutes.NOTIFICATIONS);
  }

  /**
   * Start observing for navigation
   *
   * Strategy is:
   * 1. Listen all the link clicks (event delegation)
   * 2. Check where link leads
   * 3. If it's blocked route - we prevent transition
   */
  public startMonitoring(): void {
    if (this.isInitialized) return;

    // Save the current URL
    this.previousUrl = window.location.pathname;

    // click interception
    document.addEventListener(
      "click",
      (event) => this.handleLinkClick(event),
      true
    );

    this.interceptHistoryAPI();

    this.interceptReplaceState();

    // Navigation interception through history API
    // YT use window.history.pushState for navigation
    // We need to know when it happens
    const originalPushState = window.history.pushState;
    window.history.pushState = (...args) => {
      const result = originalPushState.apply(window.history, args);
      // After pushState URL changed, but page not reload
      // Check new URL in handleStateChange
      this.handleStateChange();
      return result;
    };

    // Also intercept popstate (back/forward buttons)
    window.addEventListener("popstate", () => this.handleStateChange());

    setInterval(() => this.validateCurrentRoute(), 1000);

    console.log("[Youtube Focus] Route blocking started");
    this.isInitialized = true;
  }

  /**
   * Get history.pushState
   * As most common way of navigation in SPA
   */
  private interceptHistoryAPI(): void {
    const originalPushState = window.history.pushState;

    window.history.pushState = (
      ...args: [any, string, (string | URL | null)?]
    ) => {
      // args[2] is URL
      const newUrl = args[2] as string;

      if (this.isBlockedRoute(newUrl)) {
        console.log(`[Youtube Focus] Blocked pushState to ${newUrl}`);
        return;
      }

      return originalPushState.apply(window.history, args);
    };
  }

  /**
   * Get history.replaceState
   * Less popular but still can be
   */
  private interceptReplaceState(): void {
    const originalReplaceState = window.history.replaceState;

    window.history.replaceState = (
      ...args: [any, string, (string | URL | null)?]
    ) => {
      const newUrl = args[2] as string;

      if (this.isBlockedRoute(newUrl)) {
        console.log(`[Youtube Focus] Blocked replaceState to ${newUrl}`);
        return;
      }

      return originalReplaceState.apply(window.history, args);
    };
  }

  /**
   * Handling a link click
   *
   * Algorithm is:
   * 1. Check if link was clicked (or element inside a link)
   * 2. Get href
   * 3. Check if route is blocked
   * 4. If it is - prevent transition
   */
  private handleLinkClick(event: Event): void {
    if (!(event instanceof MouseEvent)) return;

    // Find the closest element <a>
    let link: HTMLAnchorElement | null = null;

    if (event.target instanceof HTMLAnchorElement) {
      link = event.target as HTMLAnchorElement;
    } else if (event.target instanceof HTMLElement) {
      link = event.target.closest("a");
    }

    if (!link || !link.href) return;

    // Check if it's internal link to YT
    try {
      const url = new URL(link.href);
      if (!this.isYoutubeUrl(url)) return;

      const pathname = url.pathname;

      // Check is route is blocked
      if (this.isBlockedRoute(pathname)) {
        event.preventDefault();
        event.stopPropagation();

        console.log(`[Youtube Focus] Blocked navigation to ${pathname}`);

        // Optional
        this.redirectToHome();
      }
    } catch (error) {
      console.warn("[Youtube Focus] Error parsing link:", error);
    }
  }

  /**
   * Handle of state changes (browser history)
   * It need for back/forward buttons
   */
  private handleStateChange(): void {
    const currentPath = window.location.pathname;

    if (this.isBlockedRoute(currentPath)) {
      console.log(
        `[Youtube Focus] Detected blocked route in history: ${currentPath}`
      );
      //Redirect to main page
      this.redirectToHome();
    }

    this.previousUrl = currentPath;
  }

  /**
   * Check if a URL is link to YT
   */
  private isYoutubeUrl(url: URL): boolean {
    const hostname = url.hostname;
    return hostname === "youtube.com" || hostname === "www.youtube.com";
  }

  /**
   * Check if route is blocked
   *
   * For example:
   * /shorts - blocked
   * /shorts/abc123 - blocked (match with shorts)
   * /watch?v=abc - not blocked
   */
  private isBlockedRoute(pathname: string): boolean {
    for (const blockedRoute of this.blockedRoutes) {
      // Perfect match (e.g /shorts === /shorts)
      if (pathname === blockedRoute) {
        return true;
      }

      // Prefix match (e.g /shorts/abc matches with /shorts)
      if (pathname.startsWith(blockedRoute + "/")) {
        return true;
      }
    }
    return false;
  }

  /**
   * Redirect on the YT main page
   * This is safe option to get user back to known state
   */
  private redirectToHome(): void {
    // Use pushState to avoid adding a record to history
    window.history.pushState({}, "", "/");

    // Trigger content load of main page
    // YT listens popstate and loads content
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  /**
   * Check current URL and block it if needed
   * For initialization - user might be not on /shorts anymore
   */
  public validateCurrentRoute(): void {
    const currentPath = window.location.pathname;

    if (this.isBlockedRoute(currentPath)) {
      if (this.redirecting) {
        console.warn("[YouTube Focus] Already redirecting, ignoring...");
        return;
      }

      this.redirecting = true;
      console.log(
        `[YouTube Focus] Detected blocked route ${currentPath}, redirecting to /`
      );

      window.history.replaceState({}, "", "/");

      requestAnimationFrame(() => {
        this.loadYoutubeContent("/");
        this.redirecting = false;
      });
    }
  }

  /**
   * Turn on/off block of specific route
   */
  public setRouteBlocked(route: string, blocked: boolean): void {
    if (blocked) {
      this.blockedRoutes.add(route);
    } else {
      this.blockedRoutes.delete(route);
    }
  }

  /**
   * Get all list of blocked routes
   */
  public getBlockedRoutes(): string[] {
    return Array.from(this.blockedRoutes);
  }

  private loadYoutubeContent(pathname: string): void {
    const event = new PopStateEvent("popstate", {
      bubbles: true,
      cancelable: true,
    });

    window.dispatchEvent(event);

    try {
      const ytInitialData = (window as any).ytInitialData;
      if (ytInitialData) {
        console.debug("[Youtube Focus] Reloading YouTube initial data");
      }
    } catch (error) {
      console.debug("[Youtube Focus] Could not access Youtube internals");
    }
  }
}
