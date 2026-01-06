# Changelog

All notable changes to YouTube Focus are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-01-06

### Added
- Initial release of YouTube Focus
- Remove Shorts from sidebar and feed
- Hide sidebar recommendations panel
- Block endscreen cards
- Disable comment section (optional)
- Remove notification bell
- Hide Create button
- Block autoplay preview overlay
- Popup UI with toggle switches
- Chrome storage persistence
- Dynamic rule enabling/disabling
- MutationObserver for real-time updates
- Rule priority system (critical → low)
- Throttled DOM cleanup (300ms)
- Removal statistics tracking

### Technical
- TypeScript with strict mode
- React functional components
- Chrome Extension Manifest V3
- CSS-in-JS styling
- Chrome Storage API integration
- Content Script + Background Worker architecture
- MutationObserver for DOM monitoring

## Unreleased

### Planned Features
- [ ] Route blocking (redirect from /shorts to home)
- [ ] Minimalist mode styling
- [ ] Hide scrollbars option
- [ ] Center video player
- [ ] YouTube Music support
- [ ] Statistics dashboard
- [ ] Export/import settings
- [ ] Keyboard shortcuts
- [ ] Dark mode themes
- [ ] Custom CSS injection

### Known Issues
- YouTube frequently changes DOM selectors (requires updates)
- Some elements may reload if user scrolls during cleanup
- Performance impact minimal but depends on YouTube's DOM complexity

## [0.5.0] - 2026-01-05

### Experimental
- Beta testing phase
- Core removal engine functional
- Basic popup interface

---

## How to Update

### For Users
- Extension auto-updates from Chrome Web Store
- Manual install: Re-download and load unpacked

### For Developers
1. Check this file for what changed
2. Review GitHub commits for implementation details
3. Run tests after updating dependencies

## Versioning

We use Semantic Versioning:
- **MAJOR** (1.0.0) - Breaking changes
- **MINOR** (1.1.0) - New features (backwards compatible)
- **PATCH** (1.0.1) - Bug fixes

## Future Roadmap

### Q1 2026
- [ ] Route blocking system
- [ ] Advanced styling options
- [ ] Export settings as JSON
- [ ] Settings import/export

### Q2 2026
- [ ] YouTube Music support
- [ ] Statistics and analytics
- [ ] Custom rule creation
- [ ] Schedule-based rules

### Q3 2026
- [ ] Theme system
- [ ] Keyboard shortcuts
- [ ] Cloud sync (optional)
- [ ] Collaborations

---

**Last Updated**: 2026-01-06
**Maintainer**: YouTube Focus Team
