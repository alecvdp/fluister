# Fluister — ASMR Video Sanctuary

## Concept & Vision

Fluister (Dutch for "whisper") is a personal sanctuary for collecting and enjoying ASMR videos. The app embodies the calming essence of rain falling on a quiet evening — soft, dark, enveloping, and completely distraction-free. Every interaction feels gentle and unhurried, like settling into a cozy space on a stormy night.

## Design Language

### Aesthetic Direction
Dark, dreamy atmosphere inspired by rain-streaked windows at night. Layered clouds, soft gradients, and subtle rain animations create depth and calm. The UI feels like it's floating in a peaceful void.

### Color Palette
- **Background Deep**: `#0d0f14` — The void, the night sky
- **Background Mid**: `#141820` — Card surfaces, elevated elements
- **Background Light**: `#1c2029` — Hover states, subtle highlights
- **Cloud Primary**: `#2a3142` — Cloud layers, borders
- **Cloud Secondary**: `#3d4559` — Secondary clouds, dividers
- **Mist**: `#6b7a99` — Muted text, icons
- **Raindrop**: `#8fa4c4` — Active states, accents
- **Moonlight**: `#c5d4f0` — Primary text, headings
- **Highlight**: `#7eb8da` — Accent color, links
- **Soft Glow**: `rgba(126, 184, 218, 0.15)` — Subtle glows, focus rings

### Typography
- **Primary**: `'Quicksand', sans-serif` — Soft, rounded, friendly headings
- **Secondary**: `'Nunito Sans', sans-serif` — Clean, readable body text
- Font sizes: Large, generous spacing for readability

### Spatial System
- Base unit: 8px
- Card padding: 24px
- Section gaps: 32-48px
- Border radius: 16-24px (very rounded, soft)

### Motion Philosophy
- **Rain animation**: Continuous, subtle falling rain drops in the background
- **Cloud drift**: Gentle, slow-moving cloud layers
- **Hover states**: Soft scale (1.02) with gentle shadow lift
- **Page transitions**: Fade in from mist (300ms ease-out)
- **Modal**: Slide up from bottom with backdrop blur
- All animations are slow, deliberate, calming

### Visual Assets
- Custom SVG rain drops and cloud shapes
- Lucide icons (thin stroke, muted colors)
- Subtle grain texture overlay for depth
- No harsh edges — everything feels soft

## Layout & Structure

### Main View
1. **Header**: Minimal — app title "Fluister" with soft glow, add button
2. **Filter Bar**: Category pills for organization (All, Tapping, Whispering, Nature, etc.)
3. **Video Grid**: 2-3 column responsive grid of video cards
4. **Empty State**: Encouraging message with rain animation when no videos

### Video Card
- Thumbnail preview (or YouTube thumbnail)
- Title (truncated to 2 lines)
- Category tag
- Quick actions (play embed, open in browser, delete)

### Modal/Overlay
- Video embed (16:9 aspect ratio)
- Title and notes
- Full-screen toggle
- Close button

### Add Video Modal
- YouTube URL input
- Title (auto-filled from URL, editable)
- Category selector
- Notes field
- Save/Cancel

## Features & Interactions

### Core Features
1. **Add Video**: Paste YouTube URL, extract video ID, store with metadata
2. **Organize**: Assign categories, filter by category
3. **View**: Embedded YouTube player in modal overlay
4. **Delete**: Remove videos with confirmation

### Interactions
- **Add button**: Opens modal with smooth slide-up animation
- **Category pills**: Toggle active state, filter videos with fade transition
- **Video card hover**: Subtle lift (translateY -4px), shadow increase, slight scale
- **Play button**: Opens video in overlay modal
- **External link**: Opens in new tab
- **Delete**: Confirmation tooltip, then remove with fade-out

### Data Persistence
- localStorage for storing video collection
- JSON structure: `{ id, url, videoId, title, category, notes, addedAt }`

### Edge Cases
- Invalid YouTube URL: Show inline error, don't save
- Duplicate URL: Warn user, allow adding anyway
- Empty collection: Show friendly empty state with prompt
- Long titles: Truncate with ellipsis
- Missing thumbnail: Show placeholder with cloud icon

## Component Inventory

### Header
- Fixed height 72px
- App title with soft text-shadow glow
- Add button (circle, subtle pulse animation on hover)

### Category Pill
- States: default (transparent), active (filled with cloud color)
- Hover: Background lightens
- Transition: 200ms ease

### Video Card
- 16:9 thumbnail area
- Info section with title and category
- Hover: Elevation increase, play icon appears
- Click anywhere: Opens modal

### Add Modal
- Backdrop: blur(12px) + dark overlay
- Card: Rounded, elevated, centered
- Inputs: Soft borders, focus glow
- Buttons: Primary (highlight color), Secondary (ghost)

### Video Modal
- Full-screen overlay
- Embedded YouTube player (responsive)
- Info below player
- Close button (X) top right

### Empty State
- Centered message
- Animated rain drops
- Friendly prompt to add first video

## Technical Approach

### Stack
- Single HTML file with embedded CSS and JavaScript
- No build tools required
- localStorage for persistence
- YouTube IFrame API for embeds

### Architecture
- Vanilla JS with module pattern
- State object managing videos array
- Event delegation for dynamic elements
- CSS custom properties for theming

### Key Functions
- `extractVideoId(url)` — Parse YouTube URLs
- `saveToStorage()` / `loadFromStorage()`
- `renderVideos()` — Generate video grid
- `openModal(video)` / `closeModal()`
- `addVideo(videoData)` / `deleteVideo(id)`
