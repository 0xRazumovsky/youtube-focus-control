# YouTube Focus

> Make YouTube a tool, not a dopamine machine.

A Chrome extension that removes distracting elements from YouTube and lets you focus on what matters.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Chrome Web Store](https://img.shields.io/badge/chrome-extension-4285F4.svg)

## ✨ Features

- **Remove Shorts** - Eliminates YouTube Shorts completely from your feed
- **Hide Sidebar Recommendations** - Removes suggested videos from the right panel
- **Block Endscreen Cards** - Hides cards that appear when videos end
- **Disable Comments** - Optional comment section removal
- **Remove Notifications** - Cleans up notification bell elements
- **Hide Create Button** - Removes the "Create" button from navbar
- **Block Autoplay Preview** - Hides pause overlay popups
- **Browser Compatibility** - tested on Chrome, Brave, Opera, Firefox

## 🎯 Why YouTube Focus?

YouTube's algorithm is optimized to keep you scrolling forever. This extension removes the distracting elements so you can:

- Watch videos you actually want to watch
- Avoid getting lost in recommendations
- Stop infinite scrolling habits
- Take back control of your time

## 🚀 Installation

### From Chrome Web Store

[Coming soon]

### Manual Installation (Developer Mode)

1. Clone this repository

```bash
git clone https://github.com/yourusername/youtube-focus.git
cd youtube-focus
```

2. Install dependencies

```bash
npm install
```

3. Build the extension

```bash
npm run build
```

4. Open Chrome and go to `chrome://extensions/`

5. Enable **Developer mode** (top right)

6. Click **Load unpacked** and select the `dist` folder

## 🎮 Usage

1. Click the **YouTube Focus** icon in your toolbar
2. Toggle features on/off as needed
3. Settings are saved automatically
4. Refresh YouTube to see changes apply immediately

### Default Settings

| Feature                 | Status |
| ----------------------- | ------ |
| Remove Shorts           | ✅ ON  |
| Remove Sidebar          | ✅ ON  |
| Remove Endscreen        | ✅ ON  |
| Remove Notifications    | ✅ ON  |
| Remove Create Button    | ✅ ON  |
| Remove Autoplay Preview | ✅ ON  |
| Remove Comments         | ❌ OFF |

## 🔧 Technical Stack

- **TypeScript** - Type-safe code
- **React** - Popup UI
- **Chrome Extension API** - Browser integration
- **Webpack** - Module bundler
- **CSS3** - Styling

## 📁 Project Structure

```
youtube-focus/
├── src/
│   ├── background.ts          # Service worker - config storage
│   ├── content.ts             # Content script - DOM manipulation
│   ├── App.tsx                # Popup UI component
│   ├── types.ts               # TypeScript definitions
│   ├── constants.tsx          # UI labels
│   ├── content/
│   │   ├── domPruner.ts       # Element removal logic
│   │   └── routeBlocker.ts    # Route blocking logic
│   └── index.tsx              # React entry point
├── public/
│   ├── manifest.json          # Extension manifest
│   ├── popup.html             # Popup template
├── dist/                      # Compiled extension
└── package.json
```

## 🏗️ How It Works

### Architecture

```
Popup (App.tsx)
    ↓ UPDATE_RULE
Background (background.ts) → chrome.storage.local
    ↓ broadcasts CONFIG_UPDATED
Content Script (content.ts) → DOMPruner.enableRule()
    ↓
DOM changes applied to YouTube
```

### Main Components

**background.ts**

- Stores configuration in Chrome storage
- Handles messages from popup
- Broadcasts config updates to content scripts

**content.ts**

- Loads config on page load
- Initializes DOMPruner with rules
- Applies all rules immediately
- Listens for config updates from background

**domPruner.ts**

- Maintains all removal rules with priorities
- Uses MutationObserver to track new elements
- Automatically removes new recommendations
- Can enable/disable rules on-the-fly

**App.tsx (Popup)**

- Lists all available rules
- Toggle switches for each rule
- Sends updates to background service worker
- Displays current rule status

## 💾 Data Storage

All settings are saved to `chrome.storage.local`:

```json
{
  "youtubeFocusConfig": {
    "domRules": {
      "removeShorts": true,
      "removeSidebar": true,
      "removeEndscreen": true,
      "removeComments": false,
      "removeNotifications": true,
      "removeCreateButton": true,
      "removeAutoplayPreview": true
    },
    "routeRules": {
      "blockShorts": true,
      "blockCommunity": true,
      "blockLive": true
    }
  }
}
```

## 🔄 Communication Flow

1. **User toggles rule in popup**

   ```
   App.tsx → chrome.runtime.sendMessage("UPDATE_RULE")
   ```

2. **Background saves and broadcasts**

   ```
   background.ts → chrome.storage.local.set()
                → chrome.tabs.sendMessage("CONFIG_UPDATED")
   ```

3. **Content script applies changes**
   ```
   content.ts → receives "CONFIG_UPDATED"
             → domPruner.enableRule(ruleName, enabled)
             → prune() removes elements
   ```

## 🛠️ Development

### Prerequisites

- Node.js 16+
- npm or yarn
- Chrome/Edge browser

### Setup

```bash
# Install dependencies
npm install

# Development with auto-rebuild
npm run dev

# Build for production
npm run build

# Watch for changes
npm run watch
```

### Testing

1. Load extension in Chrome DevTools
2. Open YouTube
3. Check console for logs: `[Youtube Focus]`
4. Toggle rules and verify changes

### Common Issues

**Rules not applying?**

- Check console for errors
- Verify selectors in YOUTUBE_SELECTORS
- Ensure DOMPruner is initialized

**Settings not saving?**

- Check `chrome://extensions/` for errors
- Verify storage permissions in manifest.json
- Clear extension storage and reload

**Recommendations still showing?**

- YouTube might have changed DOM structure
- Update selectors in types.ts
- File an issue with new selector needed

## 📋 Selectors Reference

All YouTube element selectors are in `src/types.ts`:

```typescript
export const YOUTUBE_SELECTORS = {
  shorts: {
    /* Shorts navigation and feed */
  },
  recommendations: {
    /* Sidebar and endscreen */
  },
  buttons: {
    /* Create, Notifications */
  },
  comments: {
    /* Comment section */
  },
  visual: {
    /* Other UI elements */
  },
};
```

If YouTube changes their DOM, update selectors here.

## 📝 Manifest Permissions

```json
{
  "permissions": ["storage", "tabs"],
  "host_permissions": ["*://youtube.com/*", "*://www.youtube.com/*"]
}
```

- `storage` - Save user preferences
- `tabs` - Query and message YouTube tabs
- `host_permissions` - Access YouTube pages

## 🤝 Contributing

Contributions welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Areas for contribution:

- New rules/selectors
- UI improvements
- Performance optimizations
- Bug fixes
- Documentation

## 🐛 Bug Reports

Found a bug? Please open an issue with:

1. **What you expected** to happen
2. **What actually happened**
3. **Steps to reproduce**
4. **YouTube URL** where it occurred
5. **Extension version**
6. **Browser version**

## 📄 License

MIT License - see LICENSE file for details

## ⚠️ Disclaimer

This extension is not affiliated with Google or YouTube. Use it at your own risk. YouTube may change their DOM structure, breaking selectors.

## 🙌 Acknowledgments

- YouTube selectors research
- Chrome Extension documentation
- React and TypeScript communities

## 📞 Contact

- **Issues**: [GitHub Issues](https://github.com/yourusername/youtube-focus/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/youtube-focus/discussions)

---

**Made with ❤️ to help you take back control of your YouTube experience.**
