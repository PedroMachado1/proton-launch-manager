export const SIDEBAR_STYLES = `
.plm-side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 2px 0;
  overflow-x: hidden;
  font-family: "Motiva Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
}

.plm-side *,
.plm-side *::before,
.plm-side *::after {
  box-sizing: border-box;
}

.plm-side button {
  box-sizing: border-box !important;
}

.plm-side-card {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.048) 0%, rgba(255, 255, 255, 0.024) 100%);
  border: 1px solid rgba(255, 255, 255, 0.075);
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.plm-side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
}

.plm-side-title-group {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 700;
  color: #f2f5f9;
  letter-spacing: 0.01em;
}

.plm-side-title-icon {
  width: 15px;
  height: 15px;
  color: #66c0f4;
  flex-shrink: 0;
}

.plm-side-pill {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(26, 159, 255, 0.18);
  border: 1px solid rgba(26, 159, 255, 0.34);
  color: #9ad4ff;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-side-pill--ok {
  background: rgba(89, 191, 64, 0.16);
  border-color: rgba(89, 191, 64, 0.4);
  color: #aef09d;
}

.plm-side-pill--warn {
  background: rgba(227, 168, 59, 0.16);
  border-color: rgba(227, 168, 59, 0.44);
  color: #ffdc96;
}

.plm-side-code {
  display: block;
  background: #090d13;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 8px;
  padding: 7px 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 1.45;
  color: #93e29a;
  word-break: break-all;
  max-height: 76px;
  overflow-y: auto;
}

.plm-side-code--muted {
  color: #768496;
}

.plm-side-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.plm-side-stat {
  background: rgba(7, 10, 15, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  padding: 8px 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
}

.plm-side-stat-val {
  font-size: 16px;
  font-weight: 700;
  color: #f2f5f9;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.plm-side-stat-lbl {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #8b98a8;
  line-height: 1.2;
}

.plm-side-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.plm-side-btn {
  border-radius: 8px !important;
  font-weight: 600 !important;
  font-size: 12.5px !important;
  min-height: 34px !important;
  height: 34px !important;
  line-height: 34px !important;
  margin: 0 !important;
  padding: 0 12px !important;
  transition: filter 130ms ease, box-shadow 130ms ease, background-color 130ms ease !important;
}

.plm-side-btn--primary {
  background: linear-gradient(135deg, #1a9fff 0%, #0d7be0 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 4px 14px rgba(26, 159, 255, 0.28) !important;
}

.plm-side-btn--primary:hover:not(:disabled) {
  filter: brightness(1.08);
}

.plm-side-btn-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.plm-side-btn-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.plm-side-msg {
  font-size: 11.5px;
  line-height: 1.4;
  color: #aef09d;
  margin: 0;
  padding: 6px 8px;
  border-radius: 7px;
  background: rgba(89, 191, 64, 0.1);
  border: 1px solid rgba(89, 191, 64, 0.28);
}

.plm-side-msg--error {
  color: #ffb8b8;
  background: rgba(214, 72, 72, 0.12);
  border-color: rgba(214, 72, 72, 0.34);
}

.plm-side-lang-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.plm-side-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: rgba(7, 10, 15, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
}

.plm-side-seg-btn {
  border: none;
  background: transparent;
  color: #8b98a8;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
  cursor: pointer;
  outline: none;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.plm-side-seg-btn:hover:not([data-active="true"]) {
  color: #f2f5f9;
}

.plm-side-seg-btn[data-active="true"] {
  background: #1a9fff;
  color: #ffffff;
  box-shadow: 0 1px 6px rgba(26, 159, 255, 0.4);
}

.plm-side-seg-btn:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 2px;
}

.plm-side-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.07);
}

.plm-spinner {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}
`;

export const MODAL_STYLES = `
.plm-modal-shell,
.plm-modal-dialog,
:is(.DialogContent, .DialogContent_InnerWidth):has(.plm-modal-root[data-popout="true"]) {
  padding: 0 !important;
  margin: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  background: #0e141b !important;
  overflow: hidden !important;
}

.plm-modal-shell > div:has(.plm-modal-root[data-popout="true"]) {
  padding: 0 !important;
  margin: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  background: #0e141b !important;
}

.plm-modal-fallback {
  background: #0e141b;
}

.plm-modal-root {
  --plm-bg-base: #0e141b;
  --plm-bg-main: #131922;
  --plm-bg-sidebar: #0f151d;
  --plm-accent: #1a9fff;
  --plm-accent-bright: #66c0f4;
  --plm-text-primary: #f2f5f9;
  --plm-text-secondary: #99a6b5;
  --plm-text-muted: #707e8f;

  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--plm-text-primary);
  font-family: "Motiva Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
  background:
    radial-gradient(ellipse 75% 42% at 18% 0%, rgba(26, 159, 255, 0.13) 0%, rgba(19, 25, 34, 0) 68%),
    var(--plm-bg-base);
  box-sizing: border-box;
}

.plm-modal-root[data-popout="true"] {
  width: 100vw;
  height: 100vh;
}

.plm-modal-root[data-popout="false"] {
  width: min(980px, 94vw);
  height: min(700px, 88vh);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
}

.plm-modal-root *,
.plm-modal-root *::before,
.plm-modal-root *::after {
  box-sizing: border-box;
}

.plm-modal-root button,
.plm-modal-root input {
  -webkit-app-region: no-drag;
}

/* Header */
.plm-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 48px 14px 22px;
  background: linear-gradient(180deg, rgba(26, 159, 255, 0.07) 0%, rgba(14, 20, 27, 0) 100%);
  -webkit-app-region: drag;
}

.plm-header-identity {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
  flex: 1 1 auto;
}

.plm-header-badge-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: rgba(26, 159, 255, 0.14);
  border: 1px solid rgba(26, 159, 255, 0.28);
  box-shadow: 0 4px 14px rgba(26, 159, 255, 0.12);
  color: var(--plm-accent-bright);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.plm-header-badge-icon svg {
  width: 19px;
  height: 19px;
}

.plm-header-text {
  min-width: 0;
  flex: 1 1 auto;
}

.plm-header-title {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.2;
  letter-spacing: -0.015em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-header-pills {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 5px;
}

.plm-meta-pill {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.25;
  padding: 2px 9px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.055);
  color: var(--plm-text-secondary);
  white-space: nowrap;
}

.plm-meta-pill--blue {
  background: rgba(26, 159, 255, 0.16);
  border-color: rgba(26, 159, 255, 0.34);
  color: #9ad4ff;
}

.plm-meta-pill--green {
  background: rgba(89, 191, 64, 0.15);
  border-color: rgba(89, 191, 64, 0.36);
  color: #aef09d;
}

.plm-meta-pill--amber {
  background: rgba(227, 168, 59, 0.15);
  border-color: rgba(227, 168, 59, 0.38);
  color: #ffdc96;
}

.plm-meta-pill--faugus {
  background: rgba(99, 102, 241, 0.18);
  border-color: rgba(129, 140, 248, 0.38);
  color: #c7d2fe;
}

.plm-meta-pill--neutral {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10.5px;
  background: rgba(7, 10, 15, 0.55);
  border-color: rgba(255, 255, 255, 0.07);
  color: #8c9aab;
}

.plm-header-sub {
  margin: 4px 0 0 0;
  font-size: 12px;
  color: var(--plm-text-secondary);
  line-height: 1.3;
}

.plm-header-right {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  -webkit-app-region: no-drag;
}

.plm-lang-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: rgba(7, 10, 15, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-lang-btn {
  border: none;
  background: transparent;
  color: var(--plm-text-secondary);
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.25;
  cursor: pointer;
  outline: none;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.plm-lang-btn:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 2px;
}

.plm-lang-btn:hover:not([data-active="true"]) {
  color: #ffffff;
}

.plm-lang-btn[data-active="true"] {
  background: var(--plm-accent);
  color: #ffffff;
  box-shadow: 0 1px 6px rgba(26, 159, 255, 0.4);
}

.plm-header-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.07);
  margin: 0;
  flex-shrink: 0;
}

/* Body & Sidebar */
.plm-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
  -webkit-app-region: no-drag;
}

.plm-sidebar {
  width: 228px;
  flex-shrink: 0;
  background: rgba(12, 17, 24, 0.88);
  border-right: 1px solid rgba(255, 255, 255, 0.065);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px 10px;
  gap: 10px;
  overflow-y: auto;
  overflow-x: hidden;
}

.plm-sidebar::-webkit-scrollbar {
  width: 5px;
}

.plm-sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.plm-sidebar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.14);
  border-radius: 999px;
}

.plm-nav-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.plm-nav-sep {
  height: 1px;
  background: rgba(255, 255, 255, 0.065);
  margin: 7px 6px;
}

.plm-nav-item {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 11px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #96a4b5;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  outline: none;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.plm-nav-item::before {
  content: '';
  position: absolute;
  left: -1px;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: var(--plm-accent);
  box-shadow: 0 0 8px rgba(26, 159, 255, 0.75);
  opacity: 0;
  transition: opacity 140ms ease;
}

.plm-nav-item:hover:not([data-active="true"]) {
  background: rgba(255, 255, 255, 0.055);
  color: #ffffff;
}

.plm-nav-item[data-active="true"] {
  background: linear-gradient(90deg, rgba(26, 159, 255, 0.22) 0%, rgba(26, 159, 255, 0.07) 100%);
  border-color: rgba(26, 159, 255, 0.30);
  color: #ffffff;
  font-weight: 600;
}

.plm-nav-item[data-active="true"]::before {
  opacity: 1;
}

.plm-nav-item:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: -2px;
}

.plm-nav-item-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  flex: 1 1 auto;
}

.plm-nav-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  opacity: 0.78;
  transition: opacity 140ms ease, color 140ms ease;
}

.plm-nav-item:hover .plm-nav-icon,
.plm-nav-item[data-active="true"] .plm-nav-icon {
  opacity: 1;
}

.plm-nav-item[data-active="true"] .plm-nav-icon {
  color: var(--plm-accent-bright);
}

.plm-nav-item-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plm-nav-count {
  font-size: 11px;
  font-weight: 700;
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  text-align: center;
  background: rgba(255, 255, 255, 0.06);
  color: #7e8c9c;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.plm-nav-count--active {
  background: rgba(26, 159, 255, 0.24);
  color: #9ad4ff;
}

.plm-sidebar-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.065);
  padding-top: 9px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.plm-nav-action {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #92a0b0;
  padding: 7px 10px;
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 130ms ease, color 130ms ease;
}

.plm-nav-action-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  opacity: 0.8;
}

.plm-nav-action span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-nav-action:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.065);
  color: #ffffff;
}

.plm-nav-action--danger:hover:not(:disabled) {
  background: rgba(224, 82, 82, 0.14);
  color: #ffb4b4;
}

.plm-nav-action:disabled {
  opacity: 0.38;
  cursor: default;
}

.plm-nav-action:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: -2px;
}

/* Main Area */
.plm-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: transparent;
}

.plm-toolbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px 10px 20px;
  -webkit-app-region: no-drag;
}

.plm-search-wrap {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
}

.plm-search-icon {
  position: absolute;
  left: 12px;
  width: 15px;
  height: 15px;
  color: var(--plm-text-muted);
  pointer-events: none;
}

.plm-search-input {
  width: 100%;
  height: 38px;
  padding: 0 34px 0 36px;
  background: rgba(7, 10, 15, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  color: var(--plm-text-primary);
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: border-color 140ms ease, background-color 140ms ease, box-shadow 140ms ease;
}

.plm-search-input::placeholder {
  color: var(--plm-text-muted);
}

.plm-search-input:focus {
  border-color: rgba(26, 159, 255, 0.65);
  background: rgba(7, 10, 15, 0.8);
  box-shadow: 0 0 0 2px rgba(26, 159, 255, 0.2);
}

.plm-search-clear {
  position: absolute;
  right: 8px;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--plm-text-secondary);
  font-size: 13px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  outline: none;
  padding: 0;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-search-clear:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 2px;
}

.plm-search-clear:hover {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}

.plm-toolbar-mode {
  width: 178px;
  flex-shrink: 0;
}

.plm-toolbar-mode > *,
.plm-row-dropdown > *,
.plm-res-preset > * {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}

/* Banners */
.plm-banners {
  padding: 0 20px 10px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}

.plm-banner {
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  line-height: 1.4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.plm-banner-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.plm-banner-text {
  min-width: 0;
  flex: 1 1 auto;
}

.plm-banner-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.plm-banner-btn {
  height: 25px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
  transition: background-color 120ms ease;
}

.plm-banner-btn:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 2px;
}

.plm-banner-btn:hover {
  background: rgba(255, 255, 255, 0.18);
}

.plm-banner-close {
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.72;
  font-size: 14px;
  line-height: 1;
  padding: 2px 6px;
  border-radius: 999px;
  cursor: pointer;
  outline: none;
  flex-shrink: 0;
}

.plm-banner-close:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 2px;
}

.plm-banner-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.1);
}

.plm-banner--info {
  background: rgba(26, 159, 255, 0.13);
  border: 1px solid rgba(26, 159, 255, 0.32);
  color: #cbe8ff;
}

.plm-banner--warn {
  background: rgba(227, 168, 59, 0.13);
  border: 1px solid rgba(227, 168, 59, 0.36);
  color: #ffe0a0;
}

.plm-banner--success {
  background: rgba(89, 191, 64, 0.13);
  border: 1px solid rgba(89, 191, 64, 0.38);
  color: #c2f2b5;
}

.plm-banner--error {
  background: rgba(214, 72, 72, 0.15);
  border: 1px solid rgba(214, 72, 72, 0.42);
  color: #ffc2c2;
}

.plm-loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 40px 16px;
  color: var(--plm-text-secondary);
  font-size: 13px;
}

.plm-modal-spinner {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

/* Scrollable List & Category Hero */
.plm-list-scroll {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 2px 20px 16px 20px;
}

.plm-list-scroll::-webkit-scrollbar {
  width: 6px;
}

.plm-list-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.plm-list-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.16);
  border-radius: 999px;
}

.plm-list-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.28);
}

.plm-category-hero {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  margin-bottom: 10px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(26, 159, 255, 0.09) 0%, rgba(255, 255, 255, 0.025) 100%);
  border: 1px solid rgba(255, 255, 255, 0.07);
}

.plm-category-hero-icon {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: rgba(26, 159, 255, 0.14);
  border: 1px solid rgba(26, 159, 255, 0.26);
  color: var(--plm-accent-bright);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.plm-category-hero-icon svg {
  width: 17px;
  height: 17px;
}

.plm-category-hero-text {
  min-width: 0;
  flex: 1 1 auto;
}

.plm-category-hero-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #f4f7fb;
  line-height: 1.25;
}

.plm-category-hero-sub {
  margin: 2px 0 0 0;
  font-size: 12px;
  color: var(--plm-text-secondary);
  line-height: 1.35;
}

.plm-list-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plm-section-heading {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #8493a5;
  padding: 12px 4px 2px 4px;
}

.plm-section-heading--first {
  padding-top: 2px;
}

/* Option Cards */
.plm-row {
  border-radius: 10px;
  padding: 13px 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.068);
  transition: background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.plm-row:hover {
  background: rgba(255, 255, 255, 0.068);
  border-color: rgba(255, 255, 255, 0.12);
}

.plm-row[data-disabled="true"] {
  opacity: 0.54;
}

.plm-row[data-active="true"] {
  background: linear-gradient(135deg, rgba(26, 159, 255, 0.11) 0%, rgba(255, 255, 255, 0.035) 100%);
  border-color: rgba(26, 159, 255, 0.30);
  box-shadow: inset 3px 0 0 var(--plm-accent);
}

.plm-row--sub {
  margin-left: 18px;
  border-radius: 8px;
  padding: 11px 14px;
  background: rgba(9, 13, 19, 0.45);
  border-left: 2.5px solid rgba(26, 159, 255, 0.38);
}

.plm-row--sub[data-active="true"] {
  background: linear-gradient(135deg, rgba(26, 159, 255, 0.13) 0%, rgba(9, 13, 19, 0.52) 100%);
  border-color: rgba(26, 159, 255, 0.34);
  border-left-color: var(--plm-accent);
  box-shadow: none;
}

.plm-row-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-width: 0;
}

.plm-row-text {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.plm-row-title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.plm-row-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--plm-text-primary);
  line-height: 1.3;
}

.plm-row-warn-tag {
  font-size: 10.5px;
  font-weight: 600;
  color: #ffdc96;
  background: rgba(227, 168, 59, 0.16);
  border: 1px solid rgba(227, 168, 59, 0.34);
  border-radius: 999px;
  padding: 1px 8px;
  line-height: 1.35;
}

.plm-row-meta {
  font-size: 11px;
  color: var(--plm-text-secondary);
  line-height: 1.35;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.plm-row-section-tag {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: #a4b2c2;
  font-size: 10.5px;
  font-weight: 600;
}

.plm-row-active-tag {
  background: rgba(26, 159, 255, 0.2);
  color: #89d0ff;
  font-weight: 700;
  font-size: 10.5px;
  padding: 1px 8px;
  border-radius: 999px;
}

.plm-row-locked-tag {
  background: rgba(227, 168, 59, 0.15);
  border: 1px solid rgba(227, 168, 59, 0.3);
  color: #ffdc96;
  font-weight: 600;
  font-size: 10.5px;
  padding: 1px 8px;
  border-radius: 999px;
}

.plm-row-flag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: #8f9eae;
  background: rgba(6, 9, 14, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 5px;
  padding: 1px 6px;
  word-break: break-word;
}

.plm-row-flag--active {
  border-color: rgba(26, 159, 255, 0.32);
  color: #89d0ff;
}

.plm-row-desc-wrap {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.plm-row-desc {
  font-size: 12px;
  color: var(--plm-text-secondary);
  line-height: 1.42;
  margin: 0;
  cursor: pointer;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.plm-row-desc--expanded {
  display: block;
  -webkit-line-clamp: unset;
  overflow: visible;
}

.plm-row-details-toggle {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  border: none;
  background: transparent;
  color: #7e90a4;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 4px;
  border-radius: 5px;
  cursor: pointer;
  outline: none;
  transition: color 120ms ease, background-color 120ms ease;
}

.plm-row-details-chevron {
  width: 13px;
  height: 13px;
  transition: transform 150ms ease;
}

.plm-row-details-toggle[aria-expanded="true"] .plm-row-details-chevron {
  transform: rotate(180deg);
}

.plm-row-details-toggle:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 1px;
}

.plm-row-details-toggle:hover {
  color: #d7e4f2;
  background: rgba(255, 255, 255, 0.06);
}

.plm-row-details {
  margin-top: 9px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(7, 10, 15, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.065);
  font-size: 12px;
  line-height: 1.48;
  color: #bcc8d6;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.plm-row-details-warn {
  border-left: 3px solid #e3a83b;
  background: rgba(227, 168, 59, 0.12);
  color: #ffdc96;
  padding: 6px 10px;
  border-radius: 6px;
}

.plm-row-control {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.plm-row-dropdown {
  width: 244px;
  flex-shrink: 0;
}

.plm-row-below {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plm-row-below-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.plm-preset-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.plm-preset-btn {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.055);
  color: #c2cedb;
  border-radius: 999px;
  padding: 4px 11px;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.25;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  transition: background-color 130ms ease, border-color 130ms ease, color 130ms ease, box-shadow 130ms ease;
}

.plm-preset-btn:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 2px;
}

.plm-preset-btn:hover:not(:disabled):not([data-active="true"]) {
  background: rgba(255, 255, 255, 0.11);
  border-color: rgba(102, 192, 244, 0.45);
  color: #ffffff;
}

.plm-preset-btn[data-active="true"] {
  background: var(--plm-accent);
  border-color: var(--plm-accent);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(26, 159, 255, 0.32);
}

.plm-preset-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.plm-input {
  width: 100%;
  height: 34px;
  padding: 0 11px;
  background: rgba(7, 10, 15, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 8px;
  color: var(--plm-text-primary);
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
  transition: border-color 130ms ease, background-color 130ms ease, box-shadow 130ms ease;
}

.plm-input--inline {
  width: 200px;
}

.plm-input::placeholder {
  color: var(--plm-text-muted);
}

.plm-input:focus:not(:disabled) {
  border-color: rgba(26, 159, 255, 0.65);
  background: rgba(7, 10, 15, 0.82);
  box-shadow: 0 0 0 2px rgba(26, 159, 255, 0.2);
}

.plm-input:disabled {
  opacity: 0.45;
  cursor: default;
}

.plm-num-input {
  width: 84px;
  height: 32px;
  padding: 0 8px;
  background: rgba(7, 10, 15, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 8px;
  color: var(--plm-text-primary);
  font-size: 12.5px;
  font-family: inherit;
  text-align: center;
  outline: none;
  font-variant-numeric: tabular-nums;
  transition: border-color 130ms ease, background-color 130ms ease, box-shadow 130ms ease;
}

.plm-num-input::placeholder {
  color: var(--plm-text-muted);
}

.plm-num-input:focus:not(:disabled) {
  border-color: rgba(26, 159, 255, 0.65);
  background: rgba(7, 10, 15, 0.82);
  box-shadow: 0 0 0 2px rgba(26, 159, 255, 0.2);
}

.plm-num-input:disabled {
  opacity: 0.45;
  cursor: default;
}

.plm-res-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  flex-wrap: wrap;
}

.plm-res-preset {
  width: 244px;
  flex-shrink: 0;
}

.plm-res-sep {
  font-size: 12px;
  color: var(--plm-text-muted);
}

.plm-empty-box {
  margin-top: 12px;
  padding: 16px 18px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.032);
  border: 1px dashed rgba(255, 255, 255, 0.12);
  color: var(--plm-text-secondary);
  font-size: 12.5px;
  line-height: 1.5;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.plm-empty-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #cbe0f5;
  background: rgba(6, 9, 14, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.07);
  padding: 2px 7px;
  border-radius: 5px;
}

/* Footer Dock */
.plm-footer {
  flex-shrink: 0;
  padding: 12px 22px 16px 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: linear-gradient(180deg, rgba(16, 22, 31, 0.96) 0%, #0c1118 100%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  -webkit-app-region: no-drag;
}

.plm-footer-cmd {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  background: rgba(6, 9, 14, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.075);
  border-radius: 8px;
  padding: 5px 8px 5px 12px;
}

.plm-footer-cmd-prefix {
  width: 15px;
  height: 15px;
  color: var(--plm-accent);
  flex-shrink: 0;
}

.plm-footer-cmd-text {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #9de2a2;
  scrollbar-width: none;
  padding: 3px 0;
}

.plm-footer-cmd-text::-webkit-scrollbar {
  display: none;
}

.plm-footer-cmd-text--empty {
  color: #687687;
  font-style: italic;
}

.plm-ghost-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: #97a6b7;
  padding: 5px 9px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}

.plm-ghost-btn-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

.plm-ghost-btn:focus-visible {
  outline: 2px solid rgba(102, 192, 244, 0.85);
  outline-offset: 1px;
}

.plm-ghost-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.plm-ghost-btn[data-active="true"] {
  background: rgba(26, 159, 255, 0.16);
  border-color: rgba(26, 159, 255, 0.3);
  color: #9ad4ff;
}

.plm-ghost-btn:disabled {
  opacity: 0.38;
  cursor: default;
}

.plm-footer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.plm-footer-utils {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.plm-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-left: auto;
}

.plm-footer-btn {
  width: auto !important;
  min-width: 96px !important;
  height: 36px !important;
  min-height: 36px !important;
  padding: 0 18px !important;
  margin: 0 !important;
  border-radius: 8px !important;
  line-height: 36px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  white-space: nowrap;
  transition: filter 130ms ease, box-shadow 130ms ease !important;
}

.plm-footer-btn--primary {
  background: linear-gradient(135deg, #1a9fff 0%, #0d7be0 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 4px 16px rgba(26, 159, 255, 0.34) !important;
}

.plm-footer-btn--primary:hover:not(:disabled) {
  filter: brightness(1.08);
}
`;
