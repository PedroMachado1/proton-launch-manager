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

export function OptionGroupTitle({
  title,
  first = false,
}: {
  title: string;
  first?: boolean;
}) {
  return (
    <div className={`plm-group-title ${first ? 'plm-group-title--first' : ''}`.trim()}>
      {title}
    </div>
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
  description,
  helpKey,
  activeHelpKey,
  onToggleHelp,
}: Pick<
  BaseControlProps,
  'title' | 'flagHint' | 'description' | 'helpKey' | 'activeHelpKey' | 'onToggleHelp'
>) {
  return (
    <div className="plm-option-info">
      <span className="plm-label-row">
        <span className="plm-label-title">{title}</span>
        <HelpButton helpKey={helpKey} activeKey={activeHelpKey} onToggle={onToggleHelp} />
      </span>
      {flagHint && <span className="plm-flag-meta">{flagHint}</span>}
      {description && <span className="plm-section-subtitle">{description}</span>}
    </div>
  );
}

interface OptionToggleRowProps extends BaseControlProps {
  checked: boolean;
  sub?: boolean;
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
  sub = false,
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
    <div
      className={`plm-option-row ${sub ? 'plm-option-row--sub' : ''}`.trim()}
      data-disabled={disabled ? 'true' : 'false'}
      data-active={checked ? 'true' : 'false'}
    >
      <div className="plm-option-main">
        <ControlHeader
          title={title}
          flagHint={flagHint}
          description={description}
          helpKey={helpKey}
          activeHelpKey={activeHelpKey}
          onToggleHelp={onToggleHelp}
        />

        <div
          className="plm-toggle"
          role="switch"
          aria-checked={checked}
          aria-disabled={disabled}
          aria-label={title}
          tabIndex={disabled ? -1 : 0}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
        >
          <span className="plm-toggle-thumb" />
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
  inline?: boolean;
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
  inline = false,
  value,
  options,
  onChange,
  extraContent,
}: OptionDropdownRowProps<T>) {
  const selectEl = (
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
  );

  return (
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={value !== '' ? 'true' : 'false'}
    >
      {inline ? (
        <div className="plm-option-main">
          <ControlHeader
            title={title}
            flagHint={flagHint}
            description={description}
            helpKey={helpKey}
            activeHelpKey={activeHelpKey}
            onToggleHelp={onToggleHelp}
          />
          <div className="plm-control-inline">{selectEl}</div>
        </div>
      ) : (
        <>
          <ControlHeader
            title={title}
            flagHint={flagHint}
            description={description}
            helpKey={helpKey}
            activeHelpKey={activeHelpKey}
            onToggleHelp={onToggleHelp}
          />
          {selectEl}
        </>
      )}
      {extraContent}
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}

interface OptionTextRowProps extends BaseControlProps {
  value: string;
  placeholder?: string;
  mustBeNumeric?: boolean;
  inline?: boolean;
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
  inline = false,
  value,
  placeholder,
  mustBeNumeric = false,
  onChange,
  extraContent,
}: OptionTextRowProps) {
  const inputEl = (
    <input
      type={mustBeNumeric ? 'number' : 'text'}
      className="plm-native-input"
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );

  return (
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={value.trim().length > 0 ? 'true' : 'false'}
    >
      {inline ? (
        <div className="plm-option-main">
          <ControlHeader
            title={title}
            flagHint={flagHint}
            description={description}
            helpKey={helpKey}
            activeHelpKey={activeHelpKey}
            onToggleHelp={onToggleHelp}
          />
          <div className="plm-control-inline">{inputEl}</div>
        </div>
      ) : (
        <>
          <ControlHeader
            title={title}
            flagHint={flagHint}
            description={description}
            helpKey={helpKey}
            activeHelpKey={activeHelpKey}
            onToggleHelp={onToggleHelp}
          />
          {inputEl}
        </>
      )}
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
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={value.trim().length > 0 ? 'true' : 'false'}
    >
      <div className="plm-option-main">
        <ControlHeader
          title={title}
          flagHint={flagHint}
          description={description}
          helpKey={helpKey}
          activeHelpKey={activeHelpKey}
          onToggleHelp={onToggleHelp}
        />
        <span className="plm-range-value">
          {value.trim() ? `${value.trim()} FPS` : 'Sem limite'}
        </span>
      </div>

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
        <input
          type="number"
          min={0}
          max={1000}
          className="plm-native-input plm-res-num"
          placeholder="FPS"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
        />
      </div>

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
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={Boolean(width || height) ? 'true' : 'false'}
    >
      <ControlHeader
        title={title}
        flagHint={flagHint}
        helpKey={helpKey}
        activeHelpKey={activeHelpKey}
        onToggleHelp={onToggleHelp}
      />
      <div className="plm-res-row">
        <select
          className="plm-native-select"
          style={{ flex: 1, minWidth: 0 }}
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
        <input
          type="number"
          className="plm-native-input plm-res-num"
          value={width}
          disabled={disabled}
          placeholder="Largura"
          aria-label={`${title} - Largura`}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''), height)}
        />
        <span className="plm-res-sep">×</span>
        <input
          type="number"
          className="plm-native-input plm-res-num"
          value={height}
          disabled={disabled}
          placeholder="Altura"
          aria-label={`${title} - Altura`}
          onChange={(e) => onChange(width, e.target.value.replace(/[^\d]/g, ''))}
        />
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
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={value.trim().length > 0 ? 'true' : 'false'}
    >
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
              {hz}Hz
            </button>
          ))}
        </div>
        <input
          type="number"
          className="plm-native-input"
          style={{ width: '86px', flexShrink: 0 }}
          value={value}
          disabled={disabled}
          placeholder="Hz"
          aria-label={`${title} - Hz`}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
        />
      </div>
      <HelpCard helpKey={helpKey} activeKey={activeHelpKey} onClose={() => onToggleHelp(null)} />
    </div>
  );
}
