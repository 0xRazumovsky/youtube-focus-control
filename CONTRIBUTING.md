# Contributing to YouTube Focus

Thank you for considering contributing to YouTube Focus! This document provides guidelines and instructions for contributing.

## Code of Conduct

- Be respectful and constructive
- Focus on the code, not the person
- Welcome diverse perspectives
- Help others learn and grow

## Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn
- Chrome/Edge browser
- Git

### Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR-USERNAME/youtube-focus.git
cd youtube-focus

# Add upstream remote
git remote add upstream https://github.com/ORIGINAL-OWNER/youtube-focus.git

# Install dependencies
npm install

# Start development
npm run dev
```

### Building

```bash
# Production build
npm run build

# Watch mode (auto-rebuild)
npm run watch

# Clean build
npm run clean && npm run build
```

### Loading in Chrome

1. Go to `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select `dist` folder from project root
5. Extension will reload on file changes

## Making Changes

### Branch Naming

```bash
git checkout -b feature/description          # New feature
git checkout -b fix/issue-number            # Bug fix
git checkout -b docs/update-readme          # Documentation
git checkout -b perf/optimization-name      # Performance
```

### Commit Messages

```bash
# Format: type(scope): message

feat(domPruner): add new YouTube selector for Shorts
fix(content): fix config loading race condition
docs(README): update installation instructions
perf(observer): optimize mutation detection throttling
refactor(types): simplify config structure
test(popup): add switch component tests
```

**Types:**
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `perf` - Performance improvement
- `refactor` - Code refactoring
- `test` - Tests

### Code Style

**TypeScript:**
```typescript
// Use const by default
const config = DEFAULT_CONFIG;

// Descriptive names
const removeRecommendationElements = () => { };

// Private properties with #
#rules: Map<string, DOMRule> = new Map();

// Comments for complex logic
// Explanation of WHY, not WHAT
```

**React:**
```typescript
// Functional components
const MyComponent: React.FC = () => {
  const [state, setState] = useState(null);
  
  return <div>Component</div>;
};

// Props interface
interface MyComponentProps {
  title: string;
  onToggle?: (enabled: boolean) => void;
}
```

## Testing Your Changes

### Manual Testing on YouTube

1. Open YouTube in Chrome
2. Open DevTools (F12)
3. Go to Console tab
4. Look for logs: `[Youtube Focus]`
5. Test your changes:
   - Toggle rules
   - Refresh page
   - Check localStorage
   - Verify element removal

### Checklist

- [ ] Changes work as intended
- [ ] No console errors
- [ ] Settings persist after refresh
- [ ] No performance degradation
- [ ] Compatible with latest YouTube layout

## Adding New Rules

### Step 1: Add Selector to types.ts

```typescript
export const YOUTUBE_SELECTORS = {
  // ... existing selectors
  myFeature: {
    element: ".my-selector",
    container: "[data-my-attr]"
  }
}
```

### Step 2: Add to ExtensionConfig

```typescript
export interface ExtensionConfig {
  domRules: {
    // ... existing rules
    removeMyFeature: boolean;
  }
}
```

### Step 3: Initialize in DOMPruner

```typescript
this.addRule({
  name: "removeMyFeature",
  selectors: [
    YOUTUBE_SELECTORS.myFeature.element,
    YOUTUBE_SELECTORS.myFeature.container,
  ],
  enabled: true,  // or false
  priority: "normal",  // critical, high, normal, low
});
```

### Step 4: Update DEFAULT_CONFIG

```typescript
export const DEFAULT_CONFIG: ExtensionConfig = {
  domRules: {
    // ... existing
    removeMyFeature: true,
  }
}
```

### Step 5: Test Selectors

Open DevTools console on YouTube:

```javascript
// Test if selector works
document.querySelectorAll(".my-selector")

// Check if elements exist
document.querySelectorAll(".my-selector").length > 0
```

## Debugging Tips

### Enable Logging

Chrome Extension logs appear in:
1. **Content Script**: DevTools Console on YouTube page
2. **Background**: `chrome://extensions/` → YouTube Focus → inspect views → service worker
3. **Popup**: Right-click extension icon → Inspect popup

### Check Storage

```javascript
// In DevTools console on any page:
chrome.storage.local.get("youtubeFocusConfig", (result) => {
  console.log(result);
});
```

### Test Messages

```javascript
// Send test message from DevTools console:
chrome.runtime.sendMessage(
  { type: "GET_CONFIG" },
  (response) => console.log(response)
);
```

## Submitting a Pull Request

### Before Submitting

1. **Sync with upstream**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run build**
   ```bash
   npm run build
   ```

3. **Test thoroughly**
   - Toggle all rules
   - Refresh page multiple times
   - Check console for errors
   - Verify storage persistence

### PR Template

```markdown
## Description
Brief description of changes.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Performance improvement

## Related Issues
Closes #123

## Testing
- [ ] Tested on latest YouTube
- [ ] No console errors
- [ ] Settings persist
- [ ] Performance is good

## Screenshots
[If applicable]
```

### What to Expect

1. Automated checks will run (TypeScript, build, etc.)
2. Code review by maintainer
3. Feedback or approval
4. Merge to main branch

## Reporting Issues

### Bug Report Template

```markdown
## Description
What is the problem?

## Steps to Reproduce
1. Go to YouTube
2. Click extension icon
3. Toggle 'Remove Shorts'
4. See error

## Expected Behavior
What should happen?

## Actual Behavior
What actually happened?

## Environment
- OS: Windows 10
- Browser: Chrome 120.0
- Extension version: 1.0.0

## Console Error
[Paste full error if available]
```

### Feature Request Template

```markdown
## Description
What feature would improve YouTube Focus?

## Use Case
Why do you need this?

## Possible Solution
How might it work?

## Alternatives Considered
Other ways to solve this?
```

## Areas Needing Help

### High Priority
- [ ] Update selectors as YouTube changes DOM
- [ ] Test on different devices/browsers
- [ ] Report breaking changes

### Medium Priority
- [ ] Performance optimizations
- [ ] Code refactoring
- [ ] Documentation improvements

### Nice to Have
- [ ] New rules/features
- [ ] UI enhancements
- [ ] Accessibility improvements

## Resources

### Learning Resources
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React Documentation](https://react.dev/)

### Project Structure
See README.md for detailed project structure.

### Selector Research
YouTube frequently changes DOM. To find new selectors:

1. Open DevTools on YouTube
2. Right-click element → Inspect
3. Find unique selector
4. Test: `document.querySelectorAll("YOUR_SELECTOR")`
5. Add to YOUTUBE_SELECTORS

## Questions?

- Check existing issues/discussions
- Ask in GitHub Discussions
- Comment on related issues

Thank you for contributing! 🙌
