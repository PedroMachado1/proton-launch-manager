import { Dropdown, Toggle } from '@steambrew/client';
import { useState, type ReactNode } from 'react';
import {
  getOptionHelp,
  getResolutionPresets,
  type HelpKey,
  type SelectOption,
} from '../domain/catalog';
import { detectResolutionPreset } from '../domain/commandParser';
import { getUiStrings } from '../domain/i18n';
import type { UiLanguage } from '../domain/types';
import { ChevronDownIcon } from './Icons';

export interface BaseOptionRowProps {
  title: string;
  sectionLabel?: string;
  flagHint: string;
  helpKey: HelpKey;
  lang: UiLanguage;
  active: boolean;
  disabled?: boolean;
  sub?: boolean;
  lockedByGamescope?: boolean;
  lockedByOptiscaler?: boolean;
}

interface OptionRowShellProps extends BaseOptionRowProps {
  control?: ReactNode;
  below?: ReactNode;
}

function OptionRowShell({
  title,
  sectionLabel,
  flagHint,
  helpKey,
  lang,
  active,
  disabled = false,
  sub = false,
  lockedByGamescope = false,
  lockedByOptiscaler = false,
  control,
  below,
}: OptionRowShellProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const ui = getUiStrings(lang);
  const m = ui.modal;
  const helpEntry = getOptionHelp(lang)[helpKey];

  const metaItems: ReactNode[] = [];
  if (active) {
    metaItems.push(
      <span key="active" className="plm-row-active-tag">
        {m.rowActive}
      </span>,
    );
  }
  if (sectionLabel) {
    metaItems.push(
      <span key="section" className="plm-row-section-tag">
        {sectionLabel}
      </span>,
    );
  }
  if (flagHint) {
    metaItems.push(
      <span key="flag" className={`plm-row-flag ${active ? 'plm-row-flag--active' : ''}`.trim()}>
        {flagHint}
      </span>,
    );
  }
  if (lockedByGamescope) {
    metaItems.push(
      <span key="locked" className="plm-row-locked-tag">
        {m.rowRequiresGamescope}
      </span>,
    );
  }
  if (lockedByOptiscaler) {
    metaItems.push(
      <span key="locked-opti" className="plm-row-locked-tag">
        {m.rowRequiresOptiscaler}
      </span>,
    );
  }

  return (
    <div
      className={`plm-row ${sub ? 'plm-row--sub' : ''}`.trim()}
      data-disabled={disabled ? 'true' : 'false'}
      data-active={active ? 'true' : 'false'}
    >
      <div className="plm-row-main">
        <div className="plm-row-text">
          <div className="plm-row-title-line">
            <span className="plm-row-title">{title}</span>
            {helpEntry.warning && <span className="plm-row-warn-tag">{m.rowWarningBadge}</span>}
          </div>

          <div className="plm-row-meta">{metaItems}</div>

          <div className="plm-row-desc-wrap">
            <p
              className={`plm-row-desc ${detailsOpen ? 'plm-row-desc--expanded' : ''}`.trim()}
              onClick={() => setDetailsOpen((prev) => !prev)}
            >
              {helpEntry.whatItDoes}
            </p>
            <button
              type="button"
              className="plm-row-details-toggle"
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
            >
              <span>{detailsOpen ? m.rowLessDetails : m.rowMoreDetails}</span>
              <ChevronDownIcon className="plm-row-details-chevron" />
            </button>
          </div>
        </div>

        {control && <div className="plm-row-control">{control}</div>}
      </div>

      {below && <div className="plm-row-below">{below}</div>}

      {detailsOpen && (
        <div className="plm-row-details">
          <div>
            <strong>{ui.help.whenToUseLabel} </strong>
            {helpEntry.whenToUse}
          </div>
          {helpEntry.warning && (
            <div className="plm-row-details-warn">
              <strong>{ui.help.warningLabel} </strong>
              {helpEntry.warning}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface OptionToggleRowProps extends BaseOptionRowProps {
  checked: boolean;
  below?: ReactNode;
  onChange: (checked: boolean) => void;
}

export function OptionToggleRow({
  checked,
  below,
  disabled = false,
  onChange,
  ...shellProps
}: OptionToggleRowProps) {
  return (
    <OptionRowShell
      {...shellProps}
      disabled={disabled}
      below={below}
      control={<Toggle value={checked} disabled={disabled} onChange={onChange} />}
    />
  );
}

interface OptionDropdownRowProps<T extends string> extends BaseOptionRowProps {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
}

export function OptionDropdownRow<T extends string>({
  value,
  options,
  disabled = false,
  onChange,
  ...shellProps
}: OptionDropdownRowProps<T>) {
  const rgOptions = options.map((opt) => ({ data: opt.value, label: opt.label }));

  return (
    <OptionRowShell
      {...shellProps}
      disabled={disabled}
      control={
        <div className="plm-row-dropdown">
          <Dropdown
            rgOptions={rgOptions}
            selectedOption={value}
            disabled={disabled}
            onChange={(opt) => onChange(opt.data as T)}
          />
        </div>
      }
    />
  );
}

interface OptionTextRowProps extends BaseOptionRowProps {
  value: string;
  placeholder?: string;
  inline?: boolean;
  onChange: (value: string) => void;
  belowExtra?: ReactNode;
}

export function OptionTextRow({
  value,
  placeholder,
  inline = false,
  disabled = false,
  onChange,
  belowExtra,
  ...shellProps
}: OptionTextRowProps) {
  const inputNode = (
    <input
      type="text"
      className={`plm-input ${inline ? 'plm-input--inline' : ''}`.trim()}
      value={value}
      placeholder={placeholder}
      aria-label={shellProps.title}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    />
  );

  const belowContent =
    !inline || belowExtra ? (
      <>
        {!inline && inputNode}
        {belowExtra}
      </>
    ) : undefined;

  return (
    <OptionRowShell
      {...shellProps}
      disabled={disabled}
      control={inline ? inputNode : undefined}
      below={belowContent}
    />
  );
}

interface OptionPresetNumberRowProps extends BaseOptionRowProps {
  value: string;
  presets: readonly string[];
  resetLabel: string;
  presetSuffix?: string;
  placeholder: string;
  min?: number;
  max?: number;
  clampOnInput?: boolean;
  onChange: (value: string) => void;
}

export function OptionPresetNumberRow({
  value,
  presets,
  resetLabel,
  presetSuffix = '',
  placeholder,
  min = 0,
  max,
  clampOnInput = false,
  disabled = false,
  onChange,
  ...shellProps
}: OptionPresetNumberRowProps) {
  const trimmed = value.trim();

  const handleInputChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) {
      onChange('');
      return;
    }
    if (clampOnInput && max !== undefined) {
      const clamped = Math.min(max, Math.max(min, Number(digits)));
      onChange(String(clamped));
      return;
    }
    onChange(digits);
  };

  return (
    <OptionRowShell
      {...shellProps}
      disabled={disabled}
      below={
        <div className="plm-row-below-bar">
          <div className="plm-preset-row">
            <button
              type="button"
              className="plm-preset-btn"
              data-active={trimmed === '' ? 'true' : 'false'}
              disabled={disabled}
              onClick={() => onChange('')}
            >
              {resetLabel}
            </button>
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                className="plm-preset-btn"
                data-active={trimmed === preset ? 'true' : 'false'}
                disabled={disabled}
                onClick={() => onChange(preset)}
              >
                {preset}
                {presetSuffix}
              </button>
            ))}
          </div>

          <input
            type="text"
            inputMode="numeric"
            className="plm-num-input"
            value={value}
            placeholder={placeholder}
            aria-label={shellProps.title}
            disabled={disabled}
            onChange={(e) => handleInputChange(e.target.value)}
          />
        </div>
      }
    />
  );
}

interface OptionResolutionRowProps extends BaseOptionRowProps {
  width: string;
  height: string;
  onChange: (width: string, height: string) => void;
}

export function OptionResolutionRow({
  width,
  height,
  disabled = false,
  onChange,
  ...shellProps
}: OptionResolutionRowProps) {
  const presets = getResolutionPresets(shellProps.lang);
  const ctrl = getUiStrings(shellProps.lang).controls;
  const presetId = detectResolutionPreset(width, height);

  const handlePresetChange = (id: string) => {
    const found = presets.find((p) => p.id === id);
    if (!found) return;
    if (found.id === 'custom') {
      if (!width && !height) {
        onChange('1920', '1080');
      }
      return;
    }
    onChange(found.width, found.height);
  };

  return (
    <OptionRowShell
      {...shellProps}
      disabled={disabled}
      below={
        <div className="plm-res-row">
          <div className="plm-res-preset">
            <Dropdown
              rgOptions={presets.map((p) => ({ data: p.id, label: p.label }))}
              selectedOption={presetId}
              disabled={disabled}
              onChange={(opt) => handlePresetChange(String(opt.data))}
            />
          </div>
          <input
            type="text"
            inputMode="numeric"
            className="plm-num-input"
            value={width}
            placeholder={ctrl.widthPlaceholder}
            aria-label={`${shellProps.title} - ${ctrl.widthPlaceholder}`}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''), height)}
          />
          <span className="plm-res-sep">×</span>
          <input
            type="text"
            inputMode="numeric"
            className="plm-num-input"
            value={height}
            placeholder={ctrl.heightPlaceholder}
            aria-label={`${shellProps.title} - ${ctrl.heightPlaceholder}`}
            disabled={disabled}
            onChange={(e) => onChange(width, e.target.value.replace(/[^\d]/g, ''))}
          />
        </div>
      }
    />
  );
}
