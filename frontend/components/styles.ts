export const SIDEBAR_STYLES = `
.plm-side {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  overflow-x: hidden;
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
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(26, 159, 255, 0.16);
  border: 1px solid rgba(26, 159, 255, 0.35);
  color: #8dd3ff;
  white-space: nowrap;
}

.plm-side-pill--ok {
  background: rgba(89, 191, 64, 0.14);
  border-color: rgba(89, 191, 64, 0.42);
  color: #a9eb98;
}

.plm-side-pill--warn {
  background: rgba(227, 168, 59, 0.16);
  border-color: rgba(227, 168, 59, 0.45);
  color: #ffd98e;
}

.plm-side-code {
  display: block;
  margin-top: 4px;
  background: rgba(11, 15, 21, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  padding: 6px 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.4;
  color: #9ee09e;
  word-break: break-all;
  max-height: 76px;
  overflow-y: auto;
}

.plm-side-code--muted {
  color: #8f9ead;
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
  font-size: 12px;
  line-height: 1.4;
  color: #a9eb98;
  margin: 0;
}

.plm-side-msg--error {
  color: #ffb4b4;
}

.plm-spinner {
  width: 15px;
  height: 15px;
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
  background: #25282e !important;
  overflow: hidden !important;
}

.plm-modal-shell > div:has(.plm-modal-root[data-popout="true"]) {
  padding: 0 !important;
  margin: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  background: #25282e !important;
}

.plm-modal-fallback {
  background: #25282e;
}

.plm-modal-root {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #dcdedf;
  font-family: "Motiva Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
  box-sizing: border-box;
}

.plm-modal-root[data-popout="true"] {
  width: 100vw;
  height: 100vh;
  background: #25282e;
}

.plm-modal-root[data-popout="false"] {
  width: min(960px, 94vw);
  height: min(680px, 88vh);
  background: #25282e;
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

.plm-header {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 46px 12px 24px;
  -webkit-app-region: drag;
}

.plm-header-text {
  min-width: 0;
  flex: 1 1 auto;
}

.plm-header-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-header-sub {
  margin: 3px 0 0 0;
  font-size: 12.5px;
  color: #8b939e;
  line-height: 1.35;
}

.plm-header-right {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 2px;
  -webkit-app-region: no-drag;
}

.plm-lang-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-lang-btn {
  border: none;
  background: transparent;
  color: #8b939e;
  padding: 3px 8px;
  border-radius: 2px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  outline: none;
}

.plm-lang-btn:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: 2px;
}

.plm-lang-btn:hover {
  color: #ffffff;
}

.plm-lang-btn[data-active="true"] {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}

.plm-header-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
  margin: 0;
  flex-shrink: 0;
}

.plm-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
  -webkit-app-region: no-drag;
}

.plm-sidebar {
  width: 212px;
  flex-shrink: 0;
  background: #1f2228;
  border-right: 1px solid rgba(255, 255, 255, 0.07);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px 10px;
  gap: 10px;
  overflow-y: auto;
  overflow-x: hidden;
}

.plm-nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plm-nav-sep {
  height: 1px;
  background: rgba(255, 255, 255, 0.07);
  margin: 6px 4px;
}

.plm-nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: #9ca5b2;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  outline: none;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-nav-item:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}

.plm-nav-item[data-active="true"] {
  background: #333a46;
  color: #ffffff;
  font-weight: 600;
  box-shadow: inset 2.5px 0 0 #1a9fff;
}

.plm-nav-item:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: -1px;
}

.plm-nav-item-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plm-nav-count {
  font-size: 11.5px;
  font-weight: 600;
  color: #7e8794;
  flex-shrink: 0;
}

.plm-nav-count--active {
  color: #66c0f4;
}

.plm-sidebar-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  padding-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plm-nav-action {
  width: 100%;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: #949da9;
  padding: 7px 10px;
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-nav-action:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}

.plm-nav-action--danger:hover:not(:disabled) {
  color: #ffb8b8;
}

.plm-nav-action:disabled {
  opacity: 0.4;
  cursor: default;
}

.plm-nav-action:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: -1px;
}

.plm-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #25282e;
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

.plm-search-input {
  width: 100%;
  height: 36px;
  padding: 0 32px 0 12px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 3px;
  color: #e6eaf0;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: border-color 120ms ease, background-color 120ms ease;
}

.plm-search-input::placeholder {
  color: #767f8a;
  font-style: italic;
}

.plm-search-input:focus {
  border-color: rgba(102, 192, 244, 0.55);
  background: rgba(0, 0, 0, 0.32);
}

.plm-search-clear {
  position: absolute;
  right: 6px;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: #8b939e;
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
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: 2px;
}

.plm-search-clear:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.plm-toolbar-mode {
  width: 170px;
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

.plm-banners {
  padding: 0 20px 8px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}

.plm-banner {
  border-radius: 3px;
  padding: 7px 10px;
  font-size: 12px;
  line-height: 1.4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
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
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
}

.plm-banner-btn:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: 2px;
}

.plm-banner-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.plm-banner-close {
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.75;
  font-size: 13px;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 3px;
  cursor: pointer;
  outline: none;
  flex-shrink: 0;
}

.plm-banner-close:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: 2px;
}

.plm-banner-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.08);
}

.plm-banner--info {
  background: rgba(26, 159, 255, 0.12);
  border: 1px solid rgba(26, 159, 255, 0.3);
  color: #bfe4ff;
}

.plm-banner--warn {
  background: rgba(227, 168, 59, 0.12);
  border: 1px solid rgba(227, 168, 59, 0.34);
  color: #ffd98e;
}

.plm-banner--success {
  background: rgba(89, 191, 64, 0.12);
  border: 1px solid rgba(89, 191, 64, 0.36);
  color: #c2f0b5;
}

.plm-banner--error {
  background: rgba(214, 72, 72, 0.14);
  border: 1px solid rgba(214, 72, 72, 0.4);
  color: #ffb8b8;
}

.plm-loading-state {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 4px;
  color: #969ea8;
  font-size: 13px;
}

.plm-modal-spinner {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.plm-list-scroll {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 2px 20px 12px 20px;
}

.plm-list-scroll::-webkit-scrollbar {
  width: 6px;
}

.plm-list-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.plm-list-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.22);
  border-radius: 3px;
}

.plm-list-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.34);
}

.plm-section-heading {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #7e8692;
  padding: 14px 4px 6px 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-section-heading--first {
  padding-top: 4px;
}

.plm-row {
  padding: 12px 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  transition: background-color 120ms ease;
}

.plm-row:hover {
  background: rgba(255, 255, 255, 0.025);
}

.plm-row[data-disabled="true"] {
  opacity: 0.55;
}

.plm-row--sub {
  margin-left: 12px;
  padding-left: 14px;
  border-left: 2px solid rgba(26, 159, 255, 0.28);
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
  gap: 3px;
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
  color: #e6eaf0;
  line-height: 1.3;
}

.plm-row-warn-tag {
  font-size: 10.5px;
  font-weight: 600;
  color: #e8b85c;
  background: rgba(227, 168, 59, 0.14);
  border: 1px solid rgba(227, 168, 59, 0.3);
  border-radius: 3px;
  padding: 1px 6px;
  line-height: 1.3;
}

.plm-row-meta {
  font-size: 11.5px;
  color: #7e8692;
  line-height: 1.35;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.plm-row-active-tag {
  color: #66c0f4;
  font-weight: 600;
}

.plm-row-locked-tag {
  color: #e8b85c;
}

.plm-row-flag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #7e8692;
  word-break: break-word;
}

.plm-row-flag--active {
  color: #66c0f4;
}

.plm-row-desc-wrap {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.plm-row-desc {
  font-size: 12px;
  color: #969ea8;
  line-height: 1.4;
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
  border: none;
  background: transparent;
  color: #7e8692;
  font-size: 11.5px;
  padding: 0;
  cursor: pointer;
  outline: none;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.plm-row-details-toggle:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: 2px;
}

.plm-row-details-toggle:hover {
  color: #c5ced8;
}

.plm-row-details {
  margin-top: 8px;
  padding: 9px 12px;
  border-radius: 3px;
  background: #1e2127;
  border: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 12px;
  line-height: 1.45;
  color: #b8c2ce;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plm-row-details-warn {
  border-left: 3px solid #e3a83b;
  background: rgba(227, 168, 59, 0.12);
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
  width: 230px;
  flex-shrink: 0;
}

.plm-row-below {
  margin-top: 8px;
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
  gap: 5px;
}

.plm-preset-btn {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: #2f343d;
  color: #b8c2ce;
  border-radius: 3px;
  padding: 4px 9px;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.25;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
}

.plm-preset-btn:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: 2px;
}

.plm-preset-btn:hover:not(:disabled) {
  border-color: rgba(102, 192, 244, 0.55);
  color: #ffffff;
}

.plm-preset-btn[data-active="true"] {
  background: rgba(26, 159, 255, 0.22);
  border-color: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-preset-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.plm-input {
  width: 100%;
  height: 32px;
  padding: 0 10px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 3px;
  color: #e6eaf0;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
  transition: border-color 120ms ease, background-color 120ms ease;
}

.plm-input--inline {
  width: 190px;
}

.plm-input::placeholder {
  color: #767f8a;
  font-style: italic;
}

.plm-input:focus:not(:disabled) {
  border-color: rgba(102, 192, 244, 0.55);
  background: rgba(0, 0, 0, 0.32);
}

.plm-input:disabled {
  opacity: 0.5;
  cursor: default;
}

.plm-num-input {
  width: 80px;
  height: 30px;
  padding: 0 8px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 3px;
  color: #e6eaf0;
  font-size: 12.5px;
  font-family: inherit;
  text-align: center;
  outline: none;
  transition: border-color 120ms ease, background-color 120ms ease;
}

.plm-num-input::placeholder {
  color: #767f8a;
}

.plm-num-input:focus:not(:disabled) {
  border-color: rgba(102, 192, 244, 0.55);
  background: rgba(0, 0, 0, 0.32);
}

.plm-num-input:disabled {
  opacity: 0.5;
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
  width: 230px;
  flex-shrink: 0;
}

.plm-res-sep {
  font-size: 12px;
  color: #7e8692;
}

.plm-empty-box {
  margin-top: 12px;
  padding: 14px 16px;
  border-radius: 3px;
  background: #1f2228;
  border: 1px solid rgba(255, 255, 255, 0.07);
  color: #969ea8;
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
  color: #b8c2ce;
  background: rgba(0, 0, 0, 0.22);
  padding: 2px 6px;
  border-radius: 3px;
}

.plm-footer {
  flex-shrink: 0;
  padding: 12px 24px 18px 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: #25282e;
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
}

.plm-footer-cmd-text {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #8f9aa8;
  scrollbar-width: none;
  padding: 3px 0;
}

.plm-footer-cmd-text::-webkit-scrollbar {
  display: none;
}

.plm-footer-cmd-text--empty {
  color: #6b7480;
  font-style: italic;
}

.plm-ghost-btn {
  border: none;
  background: transparent;
  color: #8b939e;
  padding: 4px 8px;
  border-radius: 3px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-ghost-btn:focus-visible {
  outline: 1px solid rgba(102, 192, 244, 0.7);
  outline-offset: 2px;
}

.plm-ghost-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.07);
  color: #ffffff;
}

.plm-ghost-btn[data-active="true"] {
  color: #8dd3ff;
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
  gap: 4px;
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
  min-width: 90px !important;
  height: 34px !important;
  min-height: 34px !important;
  padding: 0 16px !important;
  margin: 0 !important;
  line-height: 34px !important;
  font-size: 13px !important;
  white-space: nowrap;
}
`;
