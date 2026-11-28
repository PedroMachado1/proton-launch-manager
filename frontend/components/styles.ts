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
.plm-modal-shell {
  padding: 0 !important;
  margin: 0 !important;
  max-width: none !important;
  width: auto !important;
  background: #1c2028 !important;
  overflow: hidden !important;
}

.plm-modal-shell > div {
  padding: 0 !important;
  margin: 0 !important;
  max-width: none !important;
}

.plm-modal-fallback {
  background: #1c2028;
}

.plm-modal-root {
  width: min(880px, 92vw);
  max-width: 880px;
  height: min(680px, 86vh);
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #1c2028;
  color: #e4e9f0;
  font-family: "Motiva Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
  box-sizing: border-box;
}

.plm-modal-root *,
.plm-modal-root *::before,
.plm-modal-root *::after {
  box-sizing: border-box;
}

.plm-modal-root button,
.plm-modal-root input {
  -webkit-app-region: no-drag;
  box-sizing: border-box !important;
}

.plm-modal-header {
  flex-shrink: 0;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 18px;
  background: #171a21;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}

.plm-header-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.plm-header-title {
  font-size: 15.5px;
  font-weight: 600;
  color: #ffffff;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-appid-pill {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: #8b9bb0;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  padding: 2px 7px;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.plm-segmented {
  display: inline-flex;
  gap: 3px;
  background: rgba(11, 15, 21, 0.85);
  padding: 3px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  -webkit-app-region: no-drag;
}

.plm-seg-btn {
  width: auto !important;
  min-width: 0 !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  line-height: 1.25 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  color: #9fb0c4 !important;
  padding: 4px 10px !important;
  border-radius: 4px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  white-space: nowrap;
}

.plm-seg-btn:hover {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.07) !important;
}

.plm-seg-btn[data-active="true"] {
  background: #1a9fff !important;
  color: #ffffff !important;
  font-weight: 600 !important;
}

.plm-seg-btn[data-variant="danger"][data-active="true"] {
  background: #a13a3a !important;
}

.plm-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
  -webkit-app-region: no-drag;
}

.plm-nav {
  width: 204px;
  flex-shrink: 0;
  background: #15181f;
  border-right: 1px solid rgba(255, 255, 255, 0.07);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 10px 8px;
  gap: 8px;
  overflow-x: hidden;
  overflow-y: auto;
}

.plm-nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-width: 0;
}

.plm-nav-item {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px;
  padding: 8px 10px !important;
  border: none !important;
  box-shadow: none !important;
  border-radius: 5px !important;
  background: transparent !important;
  color: #9fb0c4 !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  text-align: left !important;
  line-height: 1.25 !important;
  overflow: hidden;
}

.plm-nav-item:hover {
  background: rgba(255, 255, 255, 0.05) !important;
  color: #ffffff !important;
}

.plm-nav-item[data-active="true"] {
  background: rgba(26, 159, 255, 0.14) !important;
  color: #ffffff !important;
  font-weight: 600 !important;
  box-shadow: inset 2.5px 0 0 #1a9fff !important;
}

.plm-nav-item-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plm-nav-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: #8dd3ff;
  background: rgba(26, 159, 255, 0.2);
  flex-shrink: 0;
}

.plm-nav-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #59bf40;
  box-shadow: 0 0 5px rgba(89, 191, 64, 0.7);
  flex-shrink: 0;
}

.plm-nav-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  padding-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-width: 0;
}

.plm-nav-action {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  color: #9aa9bc !important;
  padding: 7px 10px !important;
  border-radius: 4px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  text-align: left !important;
  line-height: 1.25 !important;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plm-nav-action:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.06) !important;
  color: #ffffff !important;
}

.plm-nav-action--danger:hover:not(:disabled) {
  color: #ffb8b8 !important;
}

.plm-lang-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px 2px 10px;
  margin-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.plm-lang-label {
  font-size: 11px;
  color: #7d8fa4;
  font-weight: 600;
}

.plm-lang-switch {
  display: inline-flex;
  gap: 2px;
  background: rgba(11, 15, 21, 0.85);
  padding: 2px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  -webkit-app-region: no-drag;
}

.plm-lang-btn {
  width: auto !important;
  min-width: 0 !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  color: #8ea0b5 !important;
  padding: 2px 7px !important;
  border-radius: 3px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  line-height: 1.25 !important;
}

.plm-lang-btn:hover {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.07) !important;
}

.plm-lang-btn[data-active="true"] {
  background: #1a9fff !important;
  color: #ffffff !important;
}

.plm-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #1c2028;
}

.plm-mode-bar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 20px;
  background: #191d25;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  -webkit-app-region: no-drag;
  position: relative;
  z-index: 2;
}

.plm-mode-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #7c8ea4;
  white-space: nowrap;
}

.plm-banners {
  padding: 10px 20px 0 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}

.plm-banner {
  border-radius: 5px;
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
  flex: 1;
}

.plm-banner-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.plm-banner-btn {
  width: auto !important;
  min-width: 0 !important;
  height: 24px !important;
  min-height: 24px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  padding: 0 9px !important;
  border-radius: 4px !important;
  border: 1px solid rgba(255, 255, 255, 0.18) !important;
  background: rgba(255, 255, 255, 0.08) !important;
  color: #ffffff !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  line-height: 1 !important;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-banner-btn:hover {
  background: rgba(255, 255, 255, 0.16) !important;
}

.plm-banner-close {
  width: auto !important;
  min-width: 0 !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  color: inherit !important;
  opacity: 0.75;
  font-size: 14px !important;
  line-height: 1 !important;
  padding: 2px 5px !important;
  border-radius: 3px !important;
  flex-shrink: 0;
}

.plm-banner-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.08) !important;
}

.plm-banner--info {
  background: rgba(26, 159, 255, 0.13);
  border: 1px solid rgba(26, 159, 255, 0.35);
  color: #bfe4ff;
}

.plm-banner--warn {
  background: rgba(227, 168, 59, 0.14);
  border: 1px solid rgba(227, 168, 59, 0.42);
  color: #ffd98e;
}

.plm-banner--success {
  background: rgba(89, 191, 64, 0.14);
  border: 1px solid rgba(89, 191, 64, 0.45);
  color: #c2f0b5;
}

.plm-banner--error {
  background: rgba(214, 72, 72, 0.16);
  border: 1px solid rgba(214, 72, 72, 0.48);
  color: #ffb8b8;
}

.plm-loading-state {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 12px;
  color: #bfe4ff;
  font-size: 13px;
}

.plm-spinner {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.plm-modal-scroll {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 14px 20px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.plm-modal-scroll::-webkit-scrollbar {
  width: 7px;
}

.plm-modal-scroll::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
}

.plm-modal-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.18);
  border-radius: 4px;
}

.plm-modal-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}

.plm-pane-head {
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}

.plm-pane-title {
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  margin: 0 0 2px 0;
}

.plm-pane-sub {
  font-size: 12px;
  color: #8696aa;
  margin: 0;
  line-height: 1.4;
}

.plm-group-title {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #6d7f96;
  font-weight: 700;
  margin: 14px 0 4px 0;
}

.plm-group-title--first {
  margin-top: 4px;
}

.plm-field-desc {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plm-section-subtitle {
  font-size: 12px;
  color: #8696aa;
  line-height: 1.4;
  margin: 0;
}

.plm-option-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.plm-option-row[data-disabled="true"] {
  opacity: 0.55;
}

.plm-option-row--sub {
  border-left: 2px solid rgba(26, 159, 255, 0.25);
  padding-left: 6px;
}

.plm-row-below {
  padding: 4px 12px 10px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-label-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.plm-label-title {
  font-size: 13.5px;
  font-weight: 500;
  color: #edf2f7;
}

.plm-flag-meta {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: #6d7f96;
  word-break: break-word;
}

.plm-flag-meta--active {
  color: #66c0f4;
}

.plm-help-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.plm-help-btn {
  width: 18px !important;
  min-width: 18px !important;
  height: 18px !important;
  min-height: 18px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  border-radius: 50% !important;
  border: 1px solid rgba(255, 255, 255, 0.14) !important;
  background: transparent !important;
  box-shadow: none !important;
  color: #7a8ba0 !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  line-height: 1 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  flex-shrink: 0;
  opacity: 0.65;
}

.plm-option-row:hover .plm-help-btn {
  opacity: 1;
}

.plm-help-btn:hover,
.plm-help-btn[aria-expanded="true"] {
  opacity: 1;
  background: #1a9fff !important;
  color: #ffffff !important;
  border-color: #1a9fff !important;
}

.plm-help-popover {
  margin-top: 2px;
  margin-bottom: 6px;
  background: #121822;
  border: 1px solid #2b6ea3;
  border-radius: 6px;
  padding: 10px 12px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  line-height: 1.45;
  color: #dbe6f2;
}

.plm-help-popover-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #ffffff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: 5px;
}

.plm-help-close {
  width: auto !important;
  min-width: 0 !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  color: #93a4b8 !important;
  font-size: 13px !important;
  line-height: 1 !important;
  padding: 2px 6px !important;
}

.plm-help-close:hover {
  color: #ffffff !important;
}

.plm-help-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  background: #0b1017;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 4px 7px;
  color: #8dd3ff;
  word-break: break-all;
  margin-top: 3px;
}

.plm-help-warn {
  background: rgba(227, 168, 59, 0.15);
  border-left: 3px solid #e3a83b;
  padding: 5px 8px;
  color: #ffd98e;
  border-radius: 3px;
}

.plm-text-control {
  width: 100%;
  min-width: 0;
}

.plm-text-control > div,
.plm-text-control div:has(> input),
.plm-text-control input {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}

.plm-res-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

.plm-res-preset {
  flex: 1 1 0;
  min-width: 0;
}

.plm-res-preset > * {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}

.plm-res-sep {
  font-size: 12px;
  color: #7a8ba0;
  flex-shrink: 0;
}

.plm-res-num {
  width: 82px;
  flex: 0 0 82px;
  min-width: 0;
  overflow: hidden;
}

.plm-res-num > div,
.plm-res-num div:has(> input),
.plm-res-num input {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  text-align: center;
}

.plm-res-num input {
  padding: 6px 8px !important;
}

.plm-empty-hint {
  padding: 14px 12px;
  margin-top: 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px dashed rgba(255, 255, 255, 0.1);
  color: #8c9cb0;
  font-size: 12.5px;
  line-height: 1.45;
}

.plm-inline-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  width: 100%;
}

.plm-inline-row--spread {
  justify-content: space-between;
}

.plm-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.plm-chip-btn {
  width: auto !important;
  min-width: 0 !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  background: #171c25 !important;
  box-shadow: none !important;
  color: #c5d1df !important;
  border-radius: 4px !important;
  padding: 4px 8px !important;
  font-size: 11.5px !important;
  line-height: 1.25 !important;
  white-space: nowrap;
}

.plm-chip-btn:hover:not(:disabled) {
  border-color: #1a9fff !important;
  color: #ffffff !important;
}

.plm-chip-btn[data-active="true"] {
  background: rgba(26, 159, 255, 0.25) !important;
  border-color: #1a9fff !important;
  color: #ffffff !important;
  font-weight: 600 !important;
}

.plm-modal-footer {
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  padding: 10px 18px 12px 18px;
  background: #141820;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 9px;
  -webkit-app-region: no-drag;
}

.plm-cmd-bar {
  width: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  background: #0c1017;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 5px;
  padding: 4px 6px 4px 10px;
}

.plm-cmd-prefix {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  color: #5d7087;
  flex-shrink: 0;
  user-select: none;
}

.plm-cmd-line {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  color: #9ad99a;
  scrollbar-width: none;
}

.plm-cmd-line::-webkit-scrollbar {
  display: none;
}

.plm-cmd-line--empty {
  color: #6b7c93;
}

.plm-cmd-btn {
  width: auto !important;
  min-width: 0 !important;
  height: 24px !important;
  min-height: 24px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  padding: 0 9px !important;
  border-radius: 4px !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  background: #1b222e !important;
  box-shadow: none !important;
  color: #cbd5e1 !important;
  font-size: 11.5px !important;
  font-weight: 500 !important;
  line-height: 1 !important;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-cmd-btn:hover:not(:disabled) {
  background: #283244 !important;
  border-color: #1a9fff !important;
  color: #ffffff !important;
}

.plm-cmd-btn[data-active="true"] {
  background: rgba(89, 191, 64, 0.18) !important;
  border-color: rgba(89, 191, 64, 0.45) !important;
  color: #a9eb98 !important;
}

.plm-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.plm-preview-title {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #88b8e6;
  font-weight: 700;
}

.plm-footer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.plm-footer-meta {
  font-size: 12px;
  color: #8696aa;
}

.plm-btn-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.plm-btn {
  width: auto !important;
  min-width: 0 !important;
  height: 32px !important;
  min-height: 32px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  padding: 0 14px !important;
  font-size: 12.5px !important;
  line-height: 1 !important;
  white-space: nowrap;
}
`;
