import React, { useState, useEffect, useCallback } from "react";
import { ExtensionMessage, PopupState, RuleInfo } from "./types";
import { RULE_LABELS } from "./constants";

declare const chrome: any;

const Switch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ checked, onChange }) => (
  <label className="switch">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span className="slider"></span>
  </label>
);

const App: React.FC = () => {
  const [state, setState] = useState<PopupState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadState = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Get rules from content script
      const tabs = await chrome.tabs.query({
        url: ["https://www.youtube.com/*", "https://youtube.com/*"],
      });

      if (tabs.length === 0) {
        setError("Open YouTube first");
        setLoading(false);
        return;
      }

      try {
        const response = await chrome.tabs.sendMessage(tabs[0].id, {
          type: "GET_RULES",
        });

        console.log("[Popup] Got rules:", response);
        setState(response);
      } catch (err: any) {
        console.error("[Popup] Content script error:", err);
        setError("Content script not ready. Refresh YouTube.");
      }
    } catch (err: any) {
      console.error("[Popup] Query error:", err);
      setError("Failed to connect to YouTube");
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleRule = useCallback(
    async (ruleName: string, enabled: boolean) => {
      try {
        console.log("[Popup] Toggling:", ruleName, enabled);

        // Send to background to update and save
        const response = await chrome.runtime.sendMessage({
          type: "UPDATE_RULE",
          payload: { ruleName, enabled },
        });

        console.log("[Popup] Update response:", response);

        if (response.success) {
          // Reload state after successful update
          setTimeout(() => loadState(), 100);
        }
      } catch (err: any) {
        console.error("[Popup] Toggle error:", err);
        setError(`Error: ${err.message}`);
      }
    },
    [loadState]
  );

  useEffect(() => {
    loadState();
    const interval = setInterval(loadState, 5000);
    return () => clearInterval(interval);
  }, [loadState]);

  return (
    <div className="app">
      <header>
        <h1>YOUTUBE FOCUS</h1>
        <p>Make YouTube a tool, not a dopamine machine</p>
      </header>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Connecting...</div>
      ) : (
        <div className="content">
          {state?.rules && state.rules.length > 0 ? (
            <>
              <div className="section-title">DOM Rules</div>
              {state.rules.map((rule: RuleInfo) => (
                <div key={rule.name} className="rule-item">
                  <Switch
                    checked={rule.enabled}
                    onChange={(checked) => toggleRule(rule.name, checked)}
                  />
                  <span className="rule-label">
                    {RULE_LABELS[rule.name] || rule.name}
                  </span>
                </div>
              ))}
            </>
          ) : (
            <div className="empty">No rules loaded</div>
          )}
        </div>
      )}
    </div>
  );
};

export default App;
