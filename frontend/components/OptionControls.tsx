import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import {
  DXVK_FPS_PRESETS,
  REFRESH_RATE_PRESETS,
  RESOLUTION_PRESETS,
  type HelpKey,
  type SelectOption,
} from '../domain/catalog';
import { detectResolutionPreset } from '../domain/commandParser';
import { HelpButton, HelpCard } from './HelpButton';

interface NativeButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  primary?: boolean;
  subtle?: boolean;
}

export function NativeButton({
  primary = false,
  subtle = false,
  className = '',
  children,
  ...props
}: NativeButtonProps) {
  const variantClass = primary
    ? 'plm-btn--primary'
    : subtle
      ? 'plm-btn--subtle'
      : '';

  return (
    <button
      type="button"
      className={`plm-btn ${variantClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

interface BaseControlProps {
  title: string;
  flagHint?: string;
  description?: string;
  helpKey: HelpKey;
  activeHelpKey: HelpKey | null;
  onToggleHelp: (key: HelpKey | null) => void;
  disabled?: boolean;
  extraContent?: ReactNode;
}

function ControlHeader({
  title,
  flagHint,
  helpKey,
  activeHelpKey,
  onToggleHelp,
}: Pick<BaseControlProps, 'title' | 'flagHint' | 'helpKey' | 'activeHelpKey' | 'onToggleHelp'>) {
  return (
    <span className="plm-label-row">
      <span className="plm-label-title">{title}</span>
      <HelpButton helpKey={helpKey} activeKey={activeHelpKey} onToggle={onToggleHelp} />
      {flagHint && <span className="plm-flag-pill">{flagHint}</span>}
    </span>
  );
}

interface OptionToggleRowProps extends BaseControlProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function OptionToggleRow({
  title,
  flagHint,
  description,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  disabled = false,
  checked,
  onChange,
  extraContent,
}: OptionToggleRowProps) {
  const handleToggle = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onChange(!checked);
    }
  };

  return (
    <div className="plm-option-row" data-disabled={disabled ? 'true' : 'false'}>
      <div className="plm-option-main">
        <div className="plm-option-info">
          <ControlHeader
            title={title}
            flagHint={flagHint}
            helpKey={helpKey}
            activeHelpKey={activeHelpKey}
            onToggleHelp={onToggleHelp}
          />
          {description && <span className="plm-section-subtitle">{description}</span>}
        </div>

        <div
          className="plm-switch"
          role="switch"
          aria-checked={checked}
          aria-disabled={disabled}
          aria-label={title}
          tabIndex={disabled ? -1 : 0}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
        >
          <span className="plm-switch-seg plm-switch-seg--off">NÃO</span>
          <span className="plm-switch-seg plm-switch-seg--on">SIM</span>
        </div>
      </div>

      {extraContent}
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}

interface OptionDropdownRowProps<T extends string> extends BaseControlProps {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
}

export function OptionDropdownRow<T extends string>({
  title,
  flagHint,
  description,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  disabled = false,
  value,
  options,
  onChange,
  extraContent,
}: OptionDropdownRowProps<T>) {
  return (
    <div className="plm-option-row" data-disabled={disabled ? 'true' : 'false'}>
      <ControlHeader
        title={title}
        flagHint={flagHint}
        helpKey={helpKey}
        activeHelpKey={activeHelpKey}
        onToggleHelp={onToggleHelp}
      />
      {description && <span className="plm-section-subtitle">{description}</span>}
      <select
        className="plm-native-select"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {extraContent}
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}

interface OptionTextRowProps extends BaseControlProps {
  value: string;
  placeholder?: string;
  mustBeNumeric?: boolean;
  onChange: (value: string) => void;
}

export function OptionTextRow({
  title,
  flagHint,
  description,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  disabled = false,
  value,
  placeholder,
  mustBeNumeric = false,
  onChange,
  extraContent,
}: OptionTextRowProps) {
  return (
    <div className="plm-option-row" data-disabled={disabled ? 'true' : 'false'}>
      <ControlHeader
        title={title}
        flagHint={flagHint}
        helpKey={helpKey}
        activeHelpKey={activeHelpKey}
        onToggleHelp={onToggleHelp}
      />
      {description && <span className="plm-section-subtitle">{description}</span>}
      <input
        type={mustBeNumeric ? 'number' : 'text'}
        className="plm-native-input"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {extraContent}
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}

interface OptionFpsSliderRowProps extends BaseControlProps {
  value: string;
  onChange: (value: string) => void;
}

export function OptionFpsSliderRow({
  title,
  flagHint,
  description,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  disabled = false,
  value,
  onChange,
}: OptionFpsSliderRowProps) {
  const numericVal = /^\d+$/.test(value.trim()) ? Math.min(240, Math.max(0, Number(value))) : 0;

  return (
    <div className="plm-option-row" data-disabled={disabled ? 'true' : 'false'}>
      <ControlHeader
        title={title}
        flagHint={flagHint}
        helpKey={helpKey}
        activeHelpKey={activeHelpKey}
        onToggleHelp={onToggleHelp}
      />
      {description && <span className="plm-section-subtitle">{description}</span>}
      <div className="plm-range-row">
        <input
          type="range"
          min={0}
          max={240}
          step={1}
          className="plm-range-input"
          disabled={disabled}
          value={numericVal}
          onChange={(e) => {
            const val = Number(e.target.value);
            onChange(val <= 0 ? '' : String(val));
          }}
        />
        <span className="plm-range-value">
          {value.trim() ? `${value.trim()} FPS` : 'Sem limite'}
        </span>
      </div>

      <div className="plm-inline-row" style={{ justifyContent: 'space-between' }}>
        <div className="plm-chip-row">
          <button
            type="button"
            className="plm-chip-btn"
            data-active={value.trim() === '' ? 'true' : 'false'}
            disabled={disabled}
            onClick={() => onChange('')}
          >
            Sem limite
          </button>
          {DXVK_FPS_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="plm-chip-btn"
              data-active={value.trim() === preset ? 'true' : 'false'}
              disabled={disabled}
              onClick={() => onChange(preset)}
            >
              {preset} FPS
            </button>
          ))}
        </div>
        <div style={{ width: '115px' }}>
          <input
            type="number"
            min={0}
            max={1000}
            className="plm-native-input"
            placeholder="Custom FPS"
            disabled={disabled}
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
          />
        </div>
      </div>
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}

interface OptionResolutionRowProps extends BaseControlProps {
  width: string;
  height: string;
  onChange: (width: string, height: string) => void;
}

export function OptionResolutionRow({
  title,
  flagHint,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  disabled = false,
  width,
  height,
  onChange,
}: OptionResolutionRowProps) {
  const presetId = detectResolutionPreset(width, height);

  const handlePresetChange = (id: string) => {
    const found = RESOLUTION_PRESETS.find((p) => p.id === id);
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
    <div className="plm-option-row" data-disabled={disabled ? 'true' : 'false'}>
      <ControlHeader
        title={title}
        flagHint={flagHint}
        helpKey={helpKey}
        activeHelpKey={activeHelpKey}
        onToggleHelp={onToggleHelp}
      />
      <select
        className="plm-native-select"
        value={presetId}
        disabled={disabled}
        onChange={(e) => handlePresetChange(e.target.value)}
      >
        {RESOLUTION_PRESETS.map((p) => (
          <option key={p.id || 'none'} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      <div className="plm-grid-2">
        <div>
          <span className="plm-section-subtitle">Largura</span>
          <input
            type="number"
            className="plm-native-input"
            value={width}
            disabled={disabled}
            placeholder="Ex: 2560"
            onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''), height)}
          />
        </div>
        <div>
          <span className="plm-section-subtitle">Altura</span>
          <input
            type="number"
            className="plm-native-input"
            value={height}
            disabled={disabled}
            placeholder="Ex: 1440"
            onChange={(e) => onChange(width, e.target.value.replace(/[^\d]/g, ''))}
          />
        </div>
      </div>
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}

interface OptionRefreshRateRowProps extends BaseControlProps {
  value: string;
  onChange: (value: string) => void;
}

export function OptionRefreshRateRow({
  title,
  flagHint,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  disabled = false,
  value,
  onChange,
}: OptionRefreshRateRowProps) {
  return (
    <div className="plm-option-row" data-disabled={disabled ? 'true' : 'false'}>
      <ControlHeader
        title={title}
        flagHint={flagHint}
        helpKey={helpKey}
        activeHelpKey={activeHelpKey}
        onToggleHelp={onToggleHelp}
      />
      <div className="plm-inline-row" style={{ justifyContent: 'space-between' }}>
        <div className="plm-chip-row">
          <button
            type="button"
            className="plm-chip-btn"
            data-active={value.trim() === '' ? 'true' : 'false'}
            disabled={disabled}
            onClick={() => onChange('')}
          >
            Auto
          </button>
          {REFRESH_RATE_PRESETS.map((hz) => (
            <button
              key={hz}
              type="button"
              className="plm-chip-btn"
              data-active={value.trim() === hz ? 'true' : 'false'}
              disabled={disabled}
              onClick={() => onChange(hz)}
            >
              {hz} Hz
            </button>
          ))}
        </div>
        <div style={{ width: '110px' }}>
          <input
            type="number"
            className="plm-native-input"
            value={value}
            disabled={disabled}
            placeholder="Hz (ex: 180)"
            onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
          />
        </div>
      </div>
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}
