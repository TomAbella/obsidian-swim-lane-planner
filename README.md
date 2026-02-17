# Swim Lane Planner — Obsidian Plugin

Plan complex projects visually with swim lane methodology on Obsidian Canvas, then convert your planning session into structured, linked markdown notes.

---

## What It Does

**The Problem:** Obsidian Canvas is great for brainstorming but cards are ephemeral — not searchable, no backlinks, no Properties. Converting them to notes manually is tedious and you lose relationships between ideas.

**The Solution:** Swim Lane Planner adds structure to your Canvas sessions and converts everything to properly formatted, interlinked notes in one command.

### Workflow

1. **Plan visually** — Create swim lanes for each feature/system
2. **Add cards** — Mark each card as Feature, Risk, Dependency, or Question
3. **Position by maturity** — Left = Prototype, Middle = MVP, Right = Vision
4. **Add dependencies** — Link cards that depend on each other
5. **Convert** — One command creates structured notes for everything

---

## Core Concepts

### Swim Lanes
Each feature or system gets its own horizontal swim lane (Canvas Group). Lanes span the full width of the canvas and are divided into three columns:

| Prototype | MVP | Vision |
|-----------|-----|--------|
| Technical validation | Minimum shippable | Fully realized |

### Card Types
Each card is assigned a type, which determines its color and the note template used when converting:

| Type | Color | Purpose |
|------|-------|---------|
| 🔵 Feature | Blue | Functionality to build |
| 🔴 Risk | Red | Potential problems |
| 🟣 Dependency | Purple | Requires another item first |
| 🟡 Question | Yellow | Open decisions |

### Two-Tier Notes
When you convert a canvas:
- **Lane Notes** — One overview note per swim lane, linking to all cards
- **Card Notes** — One detailed note per card, with template, Properties, and wiki-links

---

## Commands

All commands available via `Cmd/Ctrl+P`:

| Command | Shortcut | Description |
|---------|----------|-------------|
| Create Planning Canvas | — | Creates a new canvas with guide structure |
| Create Swim Lane | `Cmd+L` | Adds a new swim lane to the active canvas |
| Set Card Type | — | Assigns type + maturity level to a card |
| Add Dependency to Card | — | Links a dependency to a card |
| Auto-Align Swim Lanes | — | Re-arranges lanes and cards into columns |
| Generate Note Names | — | Pre-generates note names for all cards |
| Validate Canvas Data | — | Checks for issues before converting |
| Convert Canvas to Notes | — | Main conversion command |

---

## Getting Started

### Installation

1. Download `main.js`, `manifest.json`, and `styles.css`
2. Copy them to your vault at `.obsidian/plugins/swim-lane-planner/`
3. Enable the plugin in Settings → Community Plugins

### Your First Planning Session

1. Open Command Palette → **Swim Lane Planner: Create Planning Canvas**
2. Name it (e.g. "My Project Planning")
3. Open Command Palette → **Create Swim Lane** → Enter "Feature 1"
4. Repeat for each major feature
5. Double-click inside a lane to add cards
6. Right-click → **Set Card Type** to mark each card
7. When done: **Convert Canvas to Notes**

### Note Structure After Conversion

```
Projects/
├── My Project Planning.canvas     ← Original canvas (preserved)
├── _Index.md                      ← Master index with all links
├── Features/                      ← Lane overview notes
│   ├── Feature-1.md
│   └── Feature-2.md
├── Cards/                         ← Individual card notes
│   ├── FEA-Prototype-Basic-Setup.md
│   ├── FEA-MVP-Core-Feature.md
│   └── FEA-MVP-RISK-Performance.md
├── Risks/
│   └── [risk notes]
├── Dependencies/
│   └── [dependency notes]
└── Questions/
    └── [question notes]
```

---

## Note Properties

All generated notes include frontmatter Properties for querying with Dataview or Obsidian Base:

### Card Notes
```yaml
---
type: feature
parent-lane: "[[Feature-1]]"
maturity: mvp
card-type: feature
dependencies:
  - "[[Other-Note]]"
status: draft
priority: medium
created: 2026-01-28
---
```

### Useful Queries

**All high-priority MVP features:**
```dataview
TABLE status, priority
FROM "Projects/My Project"
WHERE maturity = "mvp" AND priority = "high"
```

**All open risks:**
```dataview
LIST
FROM "Projects/My Project"
WHERE type = "risk" AND status = "identified"
```

**All unresolved dependencies:**
```dataview
LIST
FROM "Projects/My Project"
WHERE type = "dependency" AND status = "pending"
```

---

## Settings

Access via Settings → Swim Lane Planner:

- **Default Output Folder** — Where notes are created
- **Card Colors** — Customize colors for each card type
- **Note Naming** — Prefix length, maturity in filename, max length
- **Templates** — Fully customizable templates for each note type
- **Layout** — Lane dimensions, column guides
- **Validation** — What to warn about before conversion

---

## Template Variables

Customize templates in Settings. Available variables:

| Variable | Description |
|----------|-------------|
| `{{title}}` | Card text (first line) |
| `{{content}}` | Card body text |
| `{{lane-name}}` | Swim lane name |
| `{{lane-id}}` | Swim lane ID (slugified) |
| `{{maturity}}` | prototype / mvp / vision |
| `{{card-type}}` | feature / risk / dependency / question |
| `{{canvas-link}}` | Wiki-link to source canvas |
| `{{date}}` | Current date (YYYY-MM-DD) |
| `{{dependencies-array}}` | YAML list of dependency links |
| `{{dependencies-section}}` | Markdown list of dependency links |
| `{{parent-lane-link}}` | Wiki-link to lane overview note |

---

## Technical Notes

### Canvas File Format
The plugin stores metadata in the `.canvas` JSON file using a `swimLaneData` property on each node. This is non-destructive — standard Canvas functionality is unaffected.

### Canvas Groups = Swim Lanes
Swim lanes are implemented as Canvas Groups (the native group feature). Each group gets `swimLaneData.isSwimLane = true` to distinguish plugin-managed groups from user groups.

### Dependency Tracking
Obsidian doesn't support typed links between notes, so dependencies are tracked via the `dependencies` frontmatter Property as wiki-link arrays. This makes them queryable via Dataview/Base.

---

## Roadmap

### v0.2
- [ ] Right-click context menu for card type selection
- [ ] Bulk card type assignment (select multiple)
- [ ] Export to Markdown table

### v0.3
- [ ] Dependency graph generation (Canvas or Mermaid)
- [ ] Progress tracking on canvas (status indicators)
- [ ] Sync notes back to canvas

### v1.0
- [ ] Full round-trip support
- [ ] Multi-canvas projects
- [ ] Team collaboration features

---

## Contributing

Pull requests welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## License

MIT License — see [LICENSE](LICENSE)

---

*Built for Agile practitioners, game designers, product managers, and anyone who thinks better visually.*
