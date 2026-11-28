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
  width: min(860px, 90vw);
  max-width: 860px;
  height: min(720px, 85vh);
  max-height: 85vh;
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

.plm-modal-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px 12px 20px;
  background: #171b22;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-header-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.plm-header-kicker {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #66c0f4;
  font-weight: 700;
}

.plm-header-title {
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plm-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.plm-modal-topbar {
  flex-shrink: 0;
  padding: 10px 20px 0 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #1c2028;
}

.plm-scope-card {
  background: rgba(18, 23, 31, 0.9);
  border: 1px solid rgba(102, 192, 244, 0.22);
  border-radius: 6px;
  padding: 9px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plm-scope-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.plm-scope-label {
  font-size: 11.5px;
  font-weight: 700;
  color: #b8c4d4;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.plm-scope-sub {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 2px;
}

.plm-segmented {
  display: inline-flex;
  gap: 4px;
  background: rgba(11, 15, 21, 0.85);
  padding: 3px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.plm-seg-btn {
  width: auto !important;
  border: none;
  background: transparent;
  color: #9fb0c4;
  padding: 5px 11px;
  border-radius: 4px;
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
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

.plm-banner {
  border-radius: 5px;
  padding: 7px 11px;
  font-size: 12.5px;
  line-height: 1.4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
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

.plm-tabs {
  display: flex;
  gap: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  padding-bottom: 9px;
  flex-wrap: wrap;
}

.plm-tab-btn {
  width: auto !important;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: #262c37;
  color: #b7c3d1;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}

.plm-tab-btn:hover {
  background: #323a48;
  color: #ffffff;
}

.plm-tab-btn[data-active="true"] {
  background: rgba(26, 159, 255, 0.22);
  border-color: #1a9fff;
  color: #ffffff;
  font-weight: 600;
}

.plm-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.12);
  color: #d7e2ee;
}

.plm-tab-btn[data-active="true"] .plm-tab-count {
  background: #1a9fff;
  color: #ffffff;
}

.plm-modal-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 20px 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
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

.plm-section-subtitle {
  font-size: 12.5px;
  color: #96a4b5;
  margin: 0 0 2px 0;
}

.plm-option-row {
  background: #232833;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 5px;
  padding: 10px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plm-option-row[data-disabled="true"] {
  opacity: 0.52;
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
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.plm-label-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.plm-label-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #ecf1f7;
}

.plm-flag-pill {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: #88b8e6;
  background: rgba(12, 17, 25, 0.85);
  border: 1px solid rgba(102, 192, 244, 0.22);
  border-radius: 3px;
  padding: 1px 6px;
}

.plm-switch {
  display: inline-flex;
  flex-shrink: 0;
  background: #141820;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 2px;
  cursor: pointer;
  user-select: none;
}

.plm-switch[aria-disabled="true"] {
  cursor: not-allowed;
}

.plm-switch-seg {
  min-width: 44px;
  height: 24px;
  padding: 0 9px;
  border-radius: 3px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.03em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #7d8b9c;
  transition: background-color 120ms ease, color 120ms ease;
}

.plm-switch[aria-checked="false"] .plm-switch-seg--off {
  background: #3d4450;
  color: #ffffff;
}

.plm-switch[aria-checked="true"] .plm-switch-seg--on {
  background: #1a9fff;
  color: #ffffff;
}

.plm-help-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.plm-help-btn {
  width: 19px !important;
  height: 19px !important;
  border-radius: 50%;
  border: 1px solid rgba(102, 192, 244, 0.48);
  background: rgba(26, 159, 255, 0.14);
  color: #7cc9ff;
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}

.plm-help-btn:hover,
.plm-help-btn[aria-expanded="true"] {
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
  font-size: 12.5px;
  line-height: 1.45;
  color: #dbe6f2;
}

.plm-help-popover-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-weight: 700;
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
}

.plm-help-warn {
  background: rgba(227, 168, 59, 0.15);
  border-left: 3px solid #e3a83b;
  padding: 5px 8px;
  color: #ffd98e;
  border-radius: 3px;
}

.plm-inline-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.plm-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.plm-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.plm-chip-btn {
  width: auto !important;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: #171c25;
  color: #c5d1df;
  border-radius: 4px;
  padding: 4px 9px;
  font-size: 12px;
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

.plm-checkbox-inline {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: #d0dae6;
  cursor: pointer;
}

.plm-native-input,
.plm-native-select {
  width: 100%;
  height: 34px;
  background: #141923;
  color: #eaf0f7;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  padding: 0 10px;
  font-size: 13px;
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
  gap: 12px;
}

.plm-range-input {
  flex: 1;
  accent-color: #1a9fff;
  cursor: pointer;
}

.plm-range-value {
  min-width: 90px;
  text-align: right;
  font-size: 12.5px;
  font-weight: 600;
  color: #8dd3ff;
}

.plm-modal-footer {
  flex-shrink: 0;
  width: 100%;
  padding: 12px 20px 14px 20px;
  background: #141820;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  gap: 8px;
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
  min-height: 46px;
  max-height: 76px;
  resize: vertical;
  background: #0b0f16;
  color: #9ee09e;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 4px;
  padding: 7px 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.4;
}

.plm-footer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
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
  height: 34px;
  padding: 0 14px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: #323946;
  color: #e6edf5;
  font-family: inherit;
  font-size: 13px;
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
