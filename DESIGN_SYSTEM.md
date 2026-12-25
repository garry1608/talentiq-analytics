# TalentIQ Analytics — Design System

An editorial, minimalist SaaS analytics identity pairing warm ivory backgrounds, deep charcoal surfaces, serif display typography, clean sans-serif data interfaces, thin 1px borders, and restrained sage-green accents.

## Brand Identity
- **Product Name:** TalentIQ Analytics
- **Primary Wordmark:** `TalentIQ.` (with sage terminal period and abstract connected-growth mark)
- **Descriptor:** Recruitment & Workforce Intelligence
- **Tagline:** Hire intelligently. Grow confidently.

## Color Tokens (`src/index.css`)

### Light Theme
| Token | Hex | Role |
|---|---|---|
| `--bg` | `#F6F5F0` | Warm ivory canvas |
| `--surface` | `#FFFFFF` | Card & header surface |
| `--surface-2` | `#EFEFE9` | Secondary tint & table header |
| `--charcoal` | `#252628` | Primary charcoal controls & sidebar |
| `--text-primary` | `#252628` | Main text |
| `--text-secondary` | `#656560` | Supporting copy |
| `--text-muted` | `#858580` | Metadata & placeholders |
| `--border` | `#D8D8D0` | 1px structural rules |
| `--accent` | `#83BD99` | Sage accent |
| `--accent-text` | `#24543A` | Accessible sage text |
| `--success` | `#43865E` | Positive indicators |
| `--warning` | `#A97A3F` | Caution / moderate tiers |
| `--error` | `#B96F59` | Risk / deficit / errors |

### Dark Theme
| Token | Hex |
|---|---|
| `--bg` | `#1C1D1F` |
| `--surface` | `#252628` |
| `--surface-2` | `#303133` |
| `--text-primary` | `#F6F5F0` |
| `--text-secondary` | `#C0C0B9` |
| `--text-muted` | `#A0A09A` |
| `--border` | `#414244` |
| `--accent` | `#83BD99` |
| `--warning` | `#D4AC72` |
| `--error` | `#D58C7A` |

## Typography
- **Display / Headings / Brand:** `Cormorant Garamond`, Georgia, serif
- **UI / Tables / Forms / KPIs / Charts:** `Inter`, system-ui, sans-serif
- **Numerals:** `font-variant-numeric: tabular-nums` across KPI cards, tables, pagination, and tooltips.

## Analytical Palette
- Light: `#252628`, `#83BD99`, `#43865E`, `#C5B49A`, `#87969C`, `#B96F59`, `#9C96AD`
- Dark: `#F6F5F0`, `#83BD99`, `#A8D4B7`, `#D6C8B2`, `#9FB0B6`, `#D58C7A`, `#B7B1C7`

## Geometry & Motion
- Component border radius: `4–8px` (no pill-shaped bloat or heavy shadows)
- Borders: `1px solid var(--border)`
- Respects `prefers-reduced-motion`
