export const SIDEBAR_STYLES = `
.plm-side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 2px 12px 2px;
  color: #dfe3e6;
  font-family: "Motiva Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
  box-sizing: border-box;
}

.plm-side *,
.plm-side *::before,
.plm-side *::after {
  box-sizing: border-box;
}

.plm-side-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.plm-side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.plm-side-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #ffffff;
  margin: 0;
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
  background: rgba(11, 15, 21, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  padding: 7px 9px;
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

.plm-side-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.plm-side-stat {
  background: rgba(11, 15, 21, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  padding: 6px 4px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plm-side-stat strong {
  font-size: 14px;
  color: #ffffff;
  font-weight: 700;
}

.plm-side-stat span {
  font-size: 10.5px;
  color: #94a3b8;
}

.plm-side-btn {
  width: 100% !important;
  height: 34px !important;
  padding: 0 12px !important;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #3d4450;
  color: #eaf0f7;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.plm-side-btn:hover:not(:disabled) {
  background: #4d5666;
  color: #ffffff;
}

.plm-side-btn--primary {
  background: #1a9fff;
  border-color: #1a9fff;
  color: #ffffff;
}

.plm-side-btn--primary:hover:not(:disabled) {
  background: #32aaff;
  border-color: #32aaff;
}

.plm-side-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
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

.plm-side-lang {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.plm-side-lang-group {
  display: inline-flex;
  gap: 3px;
  background: rgba(11, 15, 21, 0.85);
  padding: 2px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-side-lang-btn {
  width: auto !important;
  border: none;
  background: transparent;
  color: #9fb0c4;
  padding: 3px 8px;
  border-radius: 3px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-side-lang-btn:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.07);
}

.plm-side-lang-btn[data-active="true"] {
  background: #1a9fff;
  color: #ffffff;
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
.plm-modal-root input,
.plm-modal-root select,
.plm-modal-root textarea,
.plm-modal-root [role="switch"] {
  -webkit-app-region: no-drag;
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
  border: none;
  background: transparent;
  color: #9fb0c4;
  padding: 4px 10px;
  border-radius: 4px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  -webkit-app-region: no-drag;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-seg-btn:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.07);
}

.plm-seg-btn[data-active="true"] {
  background: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-seg-btn[data-variant="danger"][data-active="true"] {
  background: #a13a3a;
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
  overflow-y: auto;
}

.plm-nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plm-nav-item {
  width: 100% !important;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: #9fb0c4;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-nav-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
}

.plm-nav-item[data-active="true"] {
  background: rgba(26, 159, 255, 0.14);
  color: #ffffff;
  font-weight: 600;
  box-shadow: inset 2.5px 0 0 #1a9fff;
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
}

.plm-nav-action {
  width: 100% !important;
  border: none;
  background: transparent;
  color: #9aa9bc;
  padding: 7px 10px;
  border-radius: 4px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-nav-action:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}

.plm-nav-action--danger:hover:not(:disabled) {
  color: #ffb8b8;
}

.plm-nav-action:disabled {
  opacity: 0.42;
  cursor: not-allowed;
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
  border: none;
  background: transparent;
  color: #8ea0b5;
  padding: 2px 7px;
  border-radius: 3px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  -webkit-app-region: no-drag;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-lang-btn:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.07);
}

.plm-lang-btn[data-active="true"] {
  background: #1a9fff;
  color: #ffffff;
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
  height: 24px;
  padding: 0 9px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
}

.plm-banner-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.plm-banner-close {
  width: auto !important;
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.75;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 3px;
  flex-shrink: 0;
}

.plm-banner-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.08);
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

.plm-modal-scroll {
  flex: 1 1 auto;
  min-height: 0;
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

.plm-section-subtitle {
  font-size: 12px;
  color: #8696aa;
  line-height: 1.4;
  margin: 0;
}

.plm-option-row {
  background: transparent;
  border: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  padding: 10px 6px;
  margin: 0 -6px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  transition: background-color 120ms ease;
}

.plm-option-row:hover {
  background: rgba(255, 255, 255, 0.025);
}

.plm-option-row[data-disabled="true"] {
  opacity: 0.45;
}

.plm-option-row--sub {
  margin-left: 14px;
  padding-left: 12px;
  border-left: 2px solid rgba(26, 159, 255, 0.25);
}

.plm-option-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.plm-option-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.plm-label-row {
  display: flex;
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

.plm-option-row[data-active="true"] .plm-flag-meta {
  color: #66c0f4;
}

.plm-toggle {
  width: 38px;
  height: 21px;
  border-radius: 999px;
  background: #363f4e;
  border: 1px solid rgba(255, 255, 255, 0.08);
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 150ms ease, border-color 150ms ease;
  user-select: none;
}

.plm-toggle:focus-visible {
  outline: 2px solid #66c0f4;
  outline-offset: 2px;
}

.plm-toggle[aria-checked="true"] {
  background: #1a9fff;
  border-color: #1a9fff;
}

.plm-toggle[aria-disabled="true"] {
  cursor: not-allowed;
}

.plm-toggle-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
  transition: transform 150ms ease;
}

.plm-toggle[aria-checked="true"] .plm-toggle-thumb {
  transform: translateX(17px);
}

.plm-help-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.plm-help-btn {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: transparent;
  color: #7a8ba0;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  opacity: 0.55;
  transition: all 120ms ease;
}

.plm-option-row:hover .plm-help-btn {
  opacity: 1;
}

.plm-help-btn:hover,
.plm-help-btn[aria-expanded="true"] {
  opacity: 1;
  background: #1a9fff;
  color: #ffffff;
  border-color: #1a9fff;
}

.plm-help-popover {
  margin-top: 4px;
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
  border: none;
  background: transparent;
  color: #93a4b8;
  cursor: pointer;
  font-size: 13px;
  padding: 0 4px;
}

.plm-help-close:hover {
  color: #ffffff;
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

.plm-control-inline {
  width: 220px;
  flex-shrink: 0;
}

.plm-res-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.plm-res-sep {
  font-size: 12px;
  color: #7a8ba0;
  flex-shrink: 0;
}

.plm-res-num {
  width: 78px !important;
  flex-shrink: 0;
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
}

.plm-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.plm-chip-btn {
  width: auto !important;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #171c25;
  color: #c5d1df;
  border-radius: 4px;
  padding: 4px 8px;
  font-family: inherit;
  font-size: 11.5px;
  white-space: nowrap;
  cursor: pointer;
}

.plm-chip-btn:hover:not(:disabled) {
  border-color: #1a9fff;
  color: #ffffff;
}

.plm-chip-btn[data-active="true"] {
  background: rgba(26, 159, 255, 0.25);
  border-color: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-chip-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.plm-native-input,
.plm-native-select {
  width: 100%;
  height: 32px;
  background: #141923;
  color: #eaf0f7;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 4px;
  padding: 0 9px;
  font-size: 12.5px;
  font-family: inherit;
}

.plm-native-select option {
  background: #141923;
  color: #eaf0f7;
}

.plm-native-input:focus,
.plm-native-select:focus {
  outline: none;
  border-color: #1a9fff;
}

.plm-range-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.plm-range-input {
  flex: 1;
  accent-color: #1a9fff;
  cursor: pointer;
}

.plm-range-value {
  font-size: 12px;
  font-weight: 600;
  color: #8dd3ff;
  white-space: nowrap;
  flex-shrink: 0;
}

.plm-modal-footer {
  flex-shrink: 0;
  width: 100%;
  padding: 10px 18px 12px 18px;
  background: #141820;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 9px;
  -webkit-app-region: no-drag;
}

.plm-cmd-bar {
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
  height: 24px;
  padding: 0 9px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #1b222e;
  color: #cbd5e1;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}

.plm-cmd-btn:hover:not(:disabled) {
  background: #283244;
  border-color: #1a9fff;
  color: #ffffff;
}

.plm-cmd-btn[data-active="true"] {
  background: rgba(89, 191, 64, 0.18);
  border-color: rgba(89, 191, 64, 0.45);
  color: #a9eb98;
}

.plm-cmd-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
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

.plm-preview-textarea {
  width: 100%;
  min-height: 54px;
  max-height: 82px;
  resize: vertical;
  background: #0c1017;
  color: #9ad99a;
  border: 1px solid rgba(26, 159, 255, 0.4);
  border-radius: 4px;
  padding: 7px 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.4;
}

.plm-preview-textarea:focus {
  outline: none;
  border-color: #1a9fff;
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
  min-width: 0;
  height: 32px;
  padding: 0 14px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: #323946;
  color: #e6edf5;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.plm-btn:hover:not(:disabled) {
  background: #424b5c;
  color: #ffffff;
}

.plm-btn--primary {
  background: #1a9fff;
  border-color: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-btn--primary:hover:not(:disabled) {
  background: #32aaff;
  border-color: #32aaff;
}

.plm-btn--subtle {
  background: #232833;
  border-color: rgba(255, 255, 255, 0.12);
  color: #c7d2df;
}

.plm-btn--subtle:hover:not(:disabled) {
  background: #2e3543;
  color: #ffffff;
}

.plm-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
`;
