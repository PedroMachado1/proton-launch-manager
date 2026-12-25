export const SIDEBAR_STYLES = `
.plm-side {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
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

.plm-side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
}

.plm-side-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #b8c2ce;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-side-pill--ok {
  background: rgba(89, 191, 64, 0.16);
  color: #a4e894;
}

.plm-side-pill--warn {
  background: rgba(227, 168, 59, 0.18);
  color: #ffd98e;
}

.plm-side-pill--info {
  background: rgba(26, 159, 255, 0.16);
  color: #8fd0ff;
}

.plm-side-code {
  display: block;
  margin-top: 4px;
  background: rgba(0, 0, 0, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 3px;
  padding: 6px 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 1.4;
  color: #a9b4c2;
  word-break: break-all;
  max-height: 70px;
  overflow-y: auto;
}

.plm-side-code--muted {
  color: #7e8794;
}

.plm-side-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.plm-side-btn-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.plm-side-msg {
  font-size: 11.5px;
  line-height: 1.4;
  color: #a4e894;
  margin: 0;
}

.plm-side-msg--error {
  color: #ffadad;
}

.plm-side-msg--muted {
  color: #8b929a;
}

.plm-side-confirm {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 3px;
  background: rgba(201, 74, 74, 0.1);
  border: 1px solid rgba(201, 74, 74, 0.35);
}

.plm-side-confirm-text {
  font-size: 11.5px;
  color: #ffc5c5;
  margin: 0;
  line-height: 1.35;
}

.plm-side-confirm-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.plm-side-danger-btn {
  border: 1px solid rgba(201, 74, 74, 0.45);
  background: rgba(201, 74, 74, 0.16);
  color: #ffbaba;
  border-radius: 3px;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  width: 100%;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-side-danger-btn:hover:not(:disabled) {
  background: #b83c3c;
  color: #ffffff;
}

.plm-side-danger-btn--solid {
  background: #b83c3c;
  border-color: #b83c3c;
  color: #ffffff;
}

.plm-side-danger-btn--solid:hover:not(:disabled) {
  background: #cc4747;
}

.plm-side-danger-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.plm-side-cancel-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.06);
  color: #dcdedf;
  border-radius: 3px;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
}

.plm-side-cancel-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.12);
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
  background: #23262e !important;
  overflow: hidden !important;
}

.plm-modal-shell > div:has(.plm-modal-root[data-popout="true"]) {
  padding: 0 !important;
  margin: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  background: #23262e !important;
}

.plm-modal-fallback {
  background: #23262e;
}

.plm-modal-root {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #dcdedf;
  font-family: "Motiva Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
  background: #23262e;
  box-sizing: border-box;
}

.plm-modal-root[data-popout="true"] {
  width: 100vw;
  height: 100vh;
}

.plm-modal-root[data-popout="false"] {
  width: min(980px, 94vw);
  height: min(700px, 88vh);
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.55);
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
  padding: 15px 46px 13px 22px;
  background: #1b2028;
  -webkit-app-region: drag;
}

.plm-header-text {
  min-width: 0;
  flex: 1 1 auto;
}

.plm-header-title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  color: #ffffff;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-header-sub {
  margin: 2px 0 0 0;
  font-size: 12px;
  color: #8b929a;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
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
  gap: 1px;
  padding: 2px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-lang-btn {
  border: none;
  background: transparent;
  color: #8b929a;
  padding: 3px 8px;
  border-radius: 2px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  outline: none;
  transition: background-color 110ms ease, color 110ms ease;
}

.plm-lang-btn:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 1px;
}

.plm-lang-btn:hover:not([data-active="true"]) {
  color: #dcdedf;
}

.plm-lang-btn[data-active="true"] {
  background: #383e4a;
  color: #ffffff;
}

.plm-header-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.06);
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
  width: 214px;
  flex-shrink: 0;
  background: #1b2028;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 8px 8px;
  gap: 8px;
  overflow-y: auto;
  overflow-x: hidden;
}

.plm-sidebar::-webkit-scrollbar {
  width: 4px;
}

.plm-sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.plm-sidebar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.14);
  border-radius: 2px;
}

.plm-nav-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.plm-nav-sep {
  height: 1px;
  background: rgba(255, 255, 255, 0.06);
  margin: 5px 6px;
}

.plm-nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6.5px 10px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #969ea8;
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  outline: none;
  transition: background-color 110ms ease, color 110ms ease;
}

.plm-nav-item:hover:not([data-active="true"]) {
  background: rgba(255, 255, 255, 0.05);
  color: #dcdedf;
}

.plm-nav-item[data-active="true"] {
  background: #313742;
  color: #ffffff;
  font-weight: 600;
}

.plm-nav-item--danger:hover:not([data-active="true"]) {
  color: #ffb8b8;
  background: rgba(201, 74, 74, 0.12);
}

.plm-nav-item--danger[data-active="true"] {
  background: rgba(201, 74, 74, 0.22);
  color: #ffd1d1;
}

.plm-nav-item:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: -1.5px;
}

.plm-nav-item-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}

.plm-nav-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  opacity: 0.72;
}

.plm-nav-item[data-active="true"] .plm-nav-icon {
  opacity: 1;
}

.plm-nav-item-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plm-nav-count {
  font-size: 11px;
  font-weight: 600;
  color: #7c848f;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.plm-nav-count--active {
  color: #66c0f4;
}

.plm-sidebar-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  padding-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.plm-nav-action {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #8b929a;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 110ms ease, color 110ms ease;
}

.plm-nav-action-icon {
  width: 13.5px;
  height: 13.5px;
  flex-shrink: 0;
  opacity: 0.75;
}

.plm-nav-action span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-nav-action:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
}

.plm-nav-action--danger:hover:not(:disabled) {
  color: #ffb8b8;
}

.plm-nav-action:disabled {
  opacity: 0.35;
  cursor: default;
}

.plm-nav-action:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: -1.5px;
}

/* Main Pane */
.plm-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #23262e;
}

.plm-toolbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 24px 8px 24px;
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
  left: 10px;
  width: 14px;
  height: 14px;
  color: #67707b;
  pointer-events: none;
}

.plm-search-input {
  width: 100%;
  height: 34px;
  padding: 0 30px 0 32px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 3px;
  color: #dcdedf;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
  transition: border-color 110ms ease;
}

.plm-search-input::placeholder {
  color: #67707b;
}

.plm-search-input:focus {
  border-color: rgba(26, 159, 255, 0.7);
}

.plm-search-clear {
  position: absolute;
  right: 6px;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: #8b929a;
  font-size: 13px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  outline: none;
  padding: 0;
}

.plm-search-clear:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 1px;
}

.plm-search-clear:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.plm-toolbar-mode {
  width: 168px;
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
  padding: 0 24px 8px 24px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}

.plm-banner {
  border-radius: 3px;
  padding: 7px 10px;
  font-size: 12px;
  line-height: 1.38;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.plm-banner-icon {
  width: 14px;
  height: 14px;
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
  height: 24px;
  padding: 0 10px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
}

.plm-banner-btn:hover {
  background: rgba(255, 255, 255, 0.14);
}

.plm-banner-btn:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 1px;
}

.plm-banner-close {
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.72;
  font-size: 14px;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 3px;
  cursor: pointer;
  outline: none;
  flex-shrink: 0;
}

.plm-banner-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.08);
}

.plm-banner--info {
  background: rgba(26, 159, 255, 0.1);
  border: 1px solid rgba(26, 159, 255, 0.28);
  color: #c2e3fc;
}

.plm-banner--warn {
  background: rgba(227, 168, 59, 0.1);
  border: 1px solid rgba(227, 168, 59, 0.3);
  color: #ffd98e;
}

.plm-banner--success {
  background: rgba(89, 191, 64, 0.1);
  border: 1px solid rgba(89, 191, 64, 0.32);
  color: #b7eba8;
}

.plm-banner--error {
  background: rgba(201, 74, 74, 0.12);
  border: 1px solid rgba(201, 74, 74, 0.35);
  color: #ffb8b8;
}

.plm-loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 40px 16px;
  color: #8b929a;
  font-size: 13px;
}

.plm-modal-spinner {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

/* Scrollable List */
.plm-list-scroll {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 4px 24px 16px 24px;
}

.plm-list-scroll::-webkit-scrollbar {
  width: 6px;
}

.plm-list-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.plm-list-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.18);
  border-radius: 3px;
}

.plm-list-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.28);
}

/* Clean Typographic Category Header */
.plm-category-header {
  padding: 4px 2px 10px 2px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  margin-bottom: 2px;
}

.plm-category-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #ffffff;
  line-height: 1.3;
}

.plm-category-sub {
  margin: 2px 0 0 0;
  font-size: 12px;
  color: #8b929a;
  line-height: 1.35;
}

/* Quick Presets Strip (OptiScaler & FG) */
.plm-quick-presets {
  padding: 12px 2px 12px 2px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plm-quick-presets-head {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #8b929a;
}

.plm-quick-presets-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.plm-quick-preset-btn {
  border: 1px solid rgba(255, 255, 255, 0.09);
  background: #2e333d;
  color: #dcdedf;
  border-radius: 4px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  transition: background-color 110ms ease, color 110ms ease, border-color 110ms ease;
}

.plm-quick-preset-btn:hover:not(:disabled):not([data-active="true"]) {
  background: #383e4a;
  color: #ffffff;
}

.plm-quick-preset-btn[data-active="true"] {
  background: #1a9fff;
  border-color: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-quick-preset-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.plm-quick-preset-btn:focus-visible {
  outline: 1.5px solid #66c0f4;
  outline-offset: 2px;
}

.plm-quick-presets-summary {
  margin: 0;
  font-size: 12px;
  color: #8b929a;
  line-height: 1.35;
}

.plm-list-items {
  display: flex;
  flex-direction: column;
}

.plm-section-heading {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #7c848f;
  padding: 14px 2px 6px 2px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}

.plm-section-heading--first {
  padding-top: 6px;
}

/* Flat SteamOS Setting Rows */
.plm-row {
  padding: 10px 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  transition: background-color 110ms ease;
}

.plm-row:hover {
  background: rgba(255, 255, 255, 0.03);
}

.plm-row[data-disabled="true"] {
  opacity: 0.5;
}

.plm-row--sub {
  margin-left: 16px;
  padding-left: 14px;
  border-left: 2px solid rgba(255, 255, 255, 0.12);
}

.plm-row-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 28px;
  min-width: 0;
}

.plm-row-text {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}

.plm-row-title-btn {
  border: none;
  background: transparent;
  padding: 0;
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  color: #dcdedf;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  outline: none;
}

.plm-row-title-btn:hover {
  color: #ffffff;
}

.plm-row-title-btn:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 2px;
  border-radius: 2px;
}

.plm-row-info-btn {
  border: none;
  background: transparent;
  color: #67707b;
  padding: 2px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  outline: none;
  flex-shrink: 0;
  transition: color 110ms ease, background-color 110ms ease;
}

.plm-row-info-btn svg {
  width: 14px;
  height: 14px;
}

.plm-row-info-btn:hover,
.plm-row-info-btn[aria-expanded="true"] {
  color: #dcdedf;
  background: rgba(255, 255, 255, 0.08);
}

.plm-row-info-btn:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 1px;
}

.plm-row-warn-dot {
  display: inline-flex;
  align-items: center;
  color: #d9a03b;
  flex-shrink: 0;
}

.plm-row-warn-dot svg {
  width: 13px;
  height: 13px;
}

.plm-row-inline-tag {
  font-size: 10.5px;
  font-weight: 500;
  color: #8b929a;
  background: rgba(255, 255, 255, 0.06);
  padding: 1px 6px;
  border-radius: 3px;
  white-space: nowrap;
}

.plm-row-inline-tag--warn {
  color: #ffd98e;
  background: rgba(227, 168, 59, 0.14);
}

/* Expandable Drawer */
.plm-row-details {
  margin-top: 8px;
  padding: 9px 12px;
  border-radius: 4px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 12px;
  line-height: 1.45;
  color: #b4bcc6;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plm-row-details-flag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: #8fc7ee;
  word-break: break-word;
}

.plm-row-details-warn {
  border-left: 2.5px solid #d9a03b;
  background: rgba(227, 168, 59, 0.1);
  color: #ffd98e;
  padding: 5px 9px;
  border-radius: 2px;
}

.plm-row-control {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.plm-row-dropdown {
  width: 240px;
  flex-shrink: 0;
}

.plm-row-below {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.plm-row-below-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.plm-row-meta {
  font-size: 11.5px;
  color: #8b929a;
  line-height: 1.3;
}

.plm-preset-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.plm-preset-btn {
  border: 1px solid rgba(255, 255, 255, 0.09);
  background: #2e333d;
  color: #c5ccd4;
  border-radius: 3px;
  padding: 4px 9px;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.2;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  transition: background-color 110ms ease, color 110ms ease;
}

.plm-preset-btn:hover:not(:disabled):not([data-active="true"]) {
  background: #383e4a;
  color: #ffffff;
}

.plm-preset-btn[data-active="true"] {
  background: #1a9fff;
  border-color: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-preset-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.plm-preset-btn:focus-visible {
  outline: 1.5px solid #66c0f4;
  outline-offset: 1px;
}

.plm-input {
  width: 100%;
  height: 32px;
  padding: 0 10px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 3px;
  color: #dcdedf;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
  transition: border-color 110ms ease;
}

.plm-input--inline {
  width: 196px;
}

.plm-input::placeholder {
  color: #67707b;
}

.plm-input:focus:not(:disabled) {
  border-color: rgba(26, 159, 255, 0.7);
}

.plm-input:disabled {
  opacity: 0.45;
  cursor: default;
}

.plm-num-input {
  width: 80px;
  height: 30px;
  padding: 0 8px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 3px;
  color: #dcdedf;
  font-size: 12.5px;
  font-family: inherit;
  text-align: center;
  outline: none;
  font-variant-numeric: tabular-nums;
}

.plm-num-input::placeholder {
  color: #67707b;
}

.plm-num-input:focus:not(:disabled) {
  border-color: rgba(26, 159, 255, 0.7);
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
  width: 240px;
  flex-shrink: 0;
}

.plm-res-sep {
  font-size: 12px;
  color: #67707b;
}

.plm-empty-box {
  margin-top: 12px;
  padding: 14px 16px;
  border-radius: 4px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.06);
  color: #8b929a;
  font-size: 12.5px;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.plm-empty-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #c5ccd4;
  background: rgba(0, 0, 0, 0.25);
  padding: 2px 6px;
  border-radius: 3px;
}

/* Cleanup Pane */
.plm-cleanup-pane {
  padding: 14px 2px 6px 2px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.plm-cleanup-block {
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plm-cleanup-block-title {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: #dcdedf;
}

.plm-cleanup-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12.5px;
  color: #9ca4ad;
  line-height: 1.42;
}

.plm-cleanup-confirm {
  background: rgba(201, 74, 74, 0.1);
  border: 1px solid rgba(201, 74, 74, 0.36);
  border-radius: 4px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.plm-cleanup-confirm-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #ffc8c8;
}

.plm-cleanup-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.plm-danger-btn {
  border: 1px solid #b83c3c;
  background: #b83c3c;
  color: #ffffff;
  border-radius: 3px;
  height: 34px;
  padding: 0 16px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background-color 110ms ease;
}

.plm-danger-btn:hover:not(:disabled) {
  background: #cc4747;
}

.plm-danger-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.plm-danger-btn:focus-visible {
  outline: 1.5px solid #ff8c8c;
  outline-offset: 2px;
}

.plm-secondary-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #2e333d;
  color: #dcdedf;
  border-radius: 3px;
  height: 34px;
  padding: 0 14px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
}

.plm-secondary-btn:hover:not(:disabled) {
  background: #383e4a;
  color: #ffffff;
}

.plm-cleanup-result {
  border-radius: 4px;
  padding: 12px 14px;
  font-size: 12.5px;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.plm-cleanup-result--ok {
  background: rgba(89, 191, 64, 0.12);
  border: 1px solid rgba(89, 191, 64, 0.34);
  color: #b7eba8;
}

.plm-cleanup-result--err {
  background: rgba(201, 74, 74, 0.12);
  border: 1px solid rgba(201, 74, 74, 0.36);
  color: #ffc2c2;
}

/* Footer */
.plm-footer {
  flex-shrink: 0;
  padding: 10px 24px 14px 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: #1b2028;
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
  background: #23262e;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 3px;
  padding: 4px 6px 4px 10px;
}

.plm-footer-cmd-text {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #9ca6b2;
  scrollbar-width: none;
  padding: 2px 0;
}

.plm-footer-cmd-text::-webkit-scrollbar {
  display: none;
}

.plm-footer-cmd-text--empty {
  color: #67707b;
  font-style: italic;
}

.plm-ghost-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  color: #8b929a;
  padding: 4px 8px;
  border-radius: 3px;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-ghost-btn-icon {
  width: 12.5px;
  height: 12.5px;
  flex-shrink: 0;
}

.plm-ghost-btn:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 1px;
}

.plm-ghost-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.07);
  color: #ffffff;
}

.plm-ghost-btn[data-active="true"] {
  color: #66c0f4;
}

.plm-ghost-btn:disabled {
  opacity: 0.4;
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
  min-width: 92px !important;
  height: 34px !important;
  min-height: 34px !important;
  padding: 0 16px !important;
  margin: 0 !important;
  border-radius: 3px !important;
  line-height: 34px !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  white-space: nowrap;
}

.plm-footer-btn--primary {
  background: #1a9fff !important;
  color: #ffffff !important;
  font-weight: 600 !important;
}

.plm-footer-btn--primary:hover:not(:disabled) {
  background: #33abff !important;
}

/* Proton Manager Pane */
.plm-pm-pane {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 12px;
}

.plm-pm-status-bar {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.35);
}

.plm-pm-job-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.plm-pm-job-title {
  font-size: 12.5px;
  font-weight: 600;
  color: #ffffff;
}

.plm-pm-job-meta {
  font-size: 11.5px;
  color: #969ea8;
}

.plm-pm-progress-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.plm-pm-progress-track {
  flex: 1 1 auto;
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  position: relative;
}

.plm-pm-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: #1a9fff;
  transition: width 180ms ease;
}

.plm-pm-progress-fill--indeterminate {
  width: 35%;
  position: absolute;
  top: 0;
  left: 0;
  animation: plm-pm-indeterminate 1.2s ease-in-out infinite;
}

@keyframes plm-pm-indeterminate {
  0% {
    left: -35%;
  }
  100% {
    left: 100%;
  }
}

.plm-pm-restart-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  border-radius: 3px;
  background: rgba(26, 159, 255, 0.1);
  border: 1px solid rgba(26, 159, 255, 0.28);
}

.plm-pm-restart-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.plm-pm-restart-title {
  font-size: 12.5px;
  font-weight: 600;
  color: #d6eeff;
}

.plm-pm-restart-desc {
  font-size: 11.5px;
  color: #a9c7de;
}

.plm-pm-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.plm-pm-family-bar {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 4px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.07);
}

.plm-pm-family-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: none;
  background: transparent;
  color: #969ea8;
  padding: 6px 12px;
  border-radius: 3px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
  transition: background-color 110ms ease, color 110ms ease;
}

.plm-pm-family-tab:hover:not([data-active="true"]) {
  background: rgba(255, 255, 255, 0.05);
  color: #dcdedf;
}

.plm-pm-family-tab[data-active="true"] {
  background: #313742;
  color: #ffffff;
  font-weight: 600;
}

.plm-pm-family-tab:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 1px;
}

.plm-pm-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #1a9fff;
  flex-shrink: 0;
}

.plm-pm-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plm-pm-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 2px 4px 2px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-pm-section-title {
  margin: 0;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #8b929a;
}

.plm-pm-section-desc {
  margin: 0;
  font-size: 11.5px;
  color: #7c848f;
}

.plm-pm-latest-box {
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
}

.plm-pm-latest-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  min-height: 46px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.plm-pm-latest-row:last-child {
  border-bottom: none;
}

.plm-pm-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  min-height: 44px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.plm-pm-row:last-child {
  border-bottom: none;
}

.plm-pm-row-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.plm-pm-row-title {
  font-size: 13px;
  font-weight: 500;
  color: #e6e8ea;
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.plm-pm-row-sub {
  font-size: 11.5px;
  color: #8b929a;
  line-height: 1.35;
  word-break: break-word;
}

.plm-pm-row-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: #7c848f;
  word-break: break-all;
}

.plm-pm-row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.plm-pm-dropdown-wrap {
  width: 264px;
  flex-shrink: 0;
}

.plm-pm-dropdown-wrap > * {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}

.plm-pm-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: #2e333d;
  color: #dcdedf;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background-color 110ms ease, color 110ms ease, border-color 110ms ease;
}

.plm-pm-btn:hover:not(:disabled) {
  background: #383e4a;
  color: #ffffff;
}

.plm-pm-btn:disabled {
  opacity: 0.48;
  cursor: default;
}

.plm-pm-btn:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 1px;
}

.plm-pm-btn--primary {
  background: #1a9fff;
  border-color: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-pm-btn--primary:hover:not(:disabled) {
  background: #33abff;
  border-color: #33abff;
}

.plm-pm-btn--danger {
  background: rgba(201, 74, 74, 0.14);
  border-color: rgba(201, 74, 74, 0.35);
  color: #ffb8b8;
}

.plm-pm-btn--danger:hover:not(:disabled) {
  background: rgba(201, 74, 74, 0.28);
  color: #ffd6d6;
}

.plm-pm-btn--armed {
  background: #b83c3c;
  border-color: #b83c3c;
  color: #ffffff;
  font-weight: 600;
}

.plm-pm-btn--armed:hover:not(:disabled) {
  background: #cc4747;
}

.plm-pm-badge {
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #b8c2ce;
  white-space: nowrap;
}

.plm-pm-badge--warn {
  background: rgba(227, 168, 59, 0.18);
  color: #ffd98e;
}

.plm-pm-badge--ok {
  background: rgba(89, 191, 64, 0.16);
  color: #a4e894;
}

.plm-pm-toggle {
  position: relative;
  width: 36px;
  height: 20px;
  border-radius: 999px;
  border: none;
  background: #383e4a;
  cursor: pointer;
  padding: 0;
  outline: none;
  flex-shrink: 0;
  transition: background-color 140ms ease;
}

.plm-pm-toggle[data-checked="true"] {
  background: #1a9fff;
}

.plm-pm-toggle::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: #ffffff;
  transition: transform 140ms ease;
}

.plm-pm-toggle[data-checked="true"]::after {
  transform: translateX(16px);
}

.plm-pm-toggle:focus-visible {
  outline: 1.5px solid #1a9fff;
  outline-offset: 2px;
}

.plm-pm-toggle:disabled {
  opacity: 0.5;
  cursor: default;
}

.plm-pm-search {
  width: 100%;
  height: 32px;
  padding: 0 10px;
  background: #1b2028;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 3px;
  color: #dcdedf;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
}

.plm-pm-search::placeholder {
  color: #67707b;
}

.plm-pm-search:focus {
  border-color: rgba(26, 159, 255, 0.7);
}

.plm-pm-empty {
  padding: 12px 10px;
  font-size: 12px;
  color: #8b929a;
}

.plm-pm-more-row {
  display: flex;
  justify-content: center;
  padding-top: 6px;
}

.plm-nav-count--dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #1a9fff;
  flex-shrink: 0;
}
`;
