import {
  DialogButton,
  DialogButtonPrimary,
  DialogControlsSectionHeader,
  Dropdown,
  Field,
  Focusable,
  SliderField,
  TextField,
  Toggle,
  type DialogButtonProps,
} from '@steambrew/client';
import type { ReactNode } from 'react';
import {
  DXVK_FPS_PRESETS,
  GAMESCOPE_SHARPNESS_PRESETS,
  getResolutionPresets,
  REFRESH_RATE_PRESETS,
  type HelpKey,
  type SelectOption,
} from '../domain/catalog';
import { detectResolutionPreset } from '../domain/commandParser';
import { getUiStrings } from '../domain/i18n';
import type { UiLanguage } from '../domain/types';
import { HelpButton, HelpCard } from './HelpButton';

interface NativeButtonProps extends DialogButtonProps {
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
  const ButtonComp = primary ? DialogButtonPrimary : DialogButton;
  const variantClass = primary
    ? 'plm-btn--primary'
    : subtle
      ? 'plm-btn--subtle'
      : '';

  return (
    <ButtonComp
      className={`plm-btn ${variantClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </ButtonComp>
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
    <DialogControlsSectionHeader
      className={`plm-group-title ${first ? 'plm-group-title--first' : ''}`.trim()}
    >
      {title}
    </DialogControlsSectionHeader>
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
  lang?: UiLanguage;
}

function renderControlLabel({
  title,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  lang = 'en',
}: Pick<BaseControlProps, 'title' | 'helpKey' | 'activeHelpKey' | 'onToggleHelp' | 'lang'>) {
  return (
    <span className="plm-label-row">
      <span className="plm-label-title">{title}</span>
      <HelpButton helpKey={helpKey} activeKey={activeHelpKey} onToggle={onToggleHelp} lang={lang} />
    </span>
  );
}

function renderControlDescription(flagHint?: string, description?: string, active = false): ReactNode {
  if (!flagHint && !description) return undefined;
  return (
    <span className="plm-field-desc">
      {flagHint && (
        <span className={`plm-flag-meta ${active ? 'plm-flag-meta--active' : ''}`.trim()}>
          {flagHint}
        </span>
      )}
      {description && <span className="plm-section-subtitle">{description}</span>}
    </span>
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
  lang = 'en',
}: OptionToggleRowProps) {
  const helpOpen = activeHelpKey === helpKey;
  const hasBelow = Boolean(extraContent || helpOpen);

  return (
    <div
      className={`plm-option-row ${sub ? 'plm-option-row--sub' : ''}`.trim()}
      data-disabled={disabled ? 'true' : 'false'}
      data-active={checked ? 'true' : 'false'}
    >
      <Field
        label={renderControlLabel({ title, helpKey, activeHelpKey, onToggleHelp, lang })}
        description={renderControlDescription(flagHint, description, checked)}
        disabled={disabled}
        indentLevel={sub ? 1 : 0}
        bottomSeparator={hasBelow ? 'none' : 'standard'}
        highlightOnFocus
      >
        <Toggle value={checked} disabled={disabled} onChange={onChange} />
      </Field>

      {extraContent}
      <HelpCard
        helpKey={helpKey}
        activeKey={activeHelpKey}
        onClose={() => onToggleHelp(null)}
        lang={lang}
      />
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
  lang = 'en',
}: OptionDropdownRowProps<T>) {
  const isActive = value !== '';
  const helpOpen = activeHelpKey === helpKey;
  const hasBelow = Boolean(extraContent || helpOpen);
  const rgOptions = options.map((opt) => ({ data: opt.value, label: opt.label }));

  return (
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
    >
      <Field
        label={renderControlLabel({ title, helpKey, activeHelpKey, onToggleHelp, lang })}
        description={renderControlDescription(flagHint, description, isActive)}
        disabled={disabled}
        childrenLayout={inline ? 'inline' : 'below'}
        childrenContainerWidth={inline ? 'fixed' : 'max'}
        bottomSeparator={hasBelow ? 'none' : 'standard'}
        highlightOnFocus
      >
        <Dropdown
          rgOptions={rgOptions}
          selectedOption={value}
          disabled={disabled}
          onChange={(opt) => onChange(opt.data as T)}
        />
      </Field>

      {extraContent}
      <HelpCard
        helpKey={helpKey}
        activeKey={activeHelpKey}
        onClose={() => onToggleHelp(null)}
        lang={lang}
      />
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
  lang = 'en',
}: OptionTextRowProps) {
  const isActive = value.trim().length > 0;
  const helpOpen = activeHelpKey === helpKey;
  const hasBelow = Boolean(extraContent || helpOpen);
  const combinedDesc = [description, placeholder].filter(Boolean).join(' · ') || undefined;

  return (
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
    >
      <Field
        label={renderControlLabel({ title, helpKey, activeHelpKey, onToggleHelp, lang })}
        description={renderControlDescription(flagHint, combinedDesc, isActive)}
        disabled={disabled}
        childrenLayout={inline ? 'inline' : 'below'}
        childrenContainerWidth={inline ? 'fixed' : 'max'}
        bottomSeparator={hasBelow ? 'none' : 'standard'}
        highlightOnFocus
      >
        <div className="plm-text-control">
          <TextField
            value={value}
            disabled={disabled}
            mustBeNumeric={mustBeNumeric}
            tooltip={placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </Field>

      {extraContent}
      <HelpCard
        helpKey={helpKey}
        activeKey={activeHelpKey}
        onClose={() => onToggleHelp(null)}
        lang={lang}
      />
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
  lang = 'en',
}: OptionFpsSliderRowProps) {
  const numericVal = /^\d+$/.test(value.trim()) ? Math.min(240, Math.max(0, Number(value))) : 0;
  const ctrl = getUiStrings(lang).controls;
  const isActive = value.trim().length > 0;

  return (
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
    >
      <SliderField
        label={renderControlLabel({ title, helpKey, activeHelpKey, onToggleHelp, lang })}
        description={renderControlDescription(flagHint, description, isActive)}
        value={numericVal}
        min={0}
        max={240}
        step={1}
        showValue
        valueSuffix={numericVal === 0 ? ` (${ctrl.noLimit})` : ` ${ctrl.fpsSuffix}`}
        disabled={disabled}
        bottomSeparator="none"
        onChange={(val) => onChange(val <= 0 ? '' : String(val))}
      />

      <Focusable className="plm-inline-row plm-inline-row--spread plm-row-below plm-row-below--slider" flow-children="horizontal">
        <Focusable className="plm-chip-row" flow-children="horizontal">
          <DialogButton
            className="plm-chip-btn"
            data-active={value.trim() === '' ? 'true' : 'false'}
            disabled={disabled}
            onClick={() => onChange('')}
          >
            {ctrl.noLimit}
          </DialogButton>
          {DXVK_FPS_PRESETS.map((preset) => (
            <DialogButton
              key={preset}
              className="plm-chip-btn"
              data-active={value.trim() === preset ? 'true' : 'false'}
              disabled={disabled}
              onClick={() => onChange(preset)}
            >
              {preset} {ctrl.fpsSuffix}
            </DialogButton>
          ))}
        </Focusable>
        <div className="plm-res-num">
          <TextField
            mustBeNumeric
            rangeMin={0}
            rangeMax={1000}
            disabled={disabled}
            value={value}
            tooltip={ctrl.fpsPlaceholder}
            onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
          />
        </div>
      </Focusable>

      <HelpCard
        helpKey={helpKey}
        activeKey={activeHelpKey}
        onClose={() => onToggleHelp(null)}
        lang={lang}
      />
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
  lang = 'en',
}: OptionResolutionRowProps) {
  const presetId = detectResolutionPreset(width, height);
  const presets = getResolutionPresets(lang);
  const ctrl = getUiStrings(lang).controls;
  const isActive = Boolean(width || height);
  const helpOpen = activeHelpKey === helpKey;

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
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
    >
      <Field
        label={renderControlLabel({ title, helpKey, activeHelpKey, onToggleHelp, lang })}
        description={renderControlDescription(flagHint, undefined, isActive)}
        disabled={disabled}
        childrenLayout="below"
        childrenContainerWidth="max"
        bottomSeparator={helpOpen ? 'none' : 'standard'}
        highlightOnFocus
      >
        <Focusable className="plm-res-row" flow-children="horizontal">
          <div className="plm-res-preset">
            <Dropdown
              rgOptions={presets.map((p) => ({ data: p.id, label: p.label }))}
              selectedOption={presetId}
              disabled={disabled}
              onChange={(opt) => handlePresetChange(String(opt.data))}
            />
          </div>
          <div className="plm-res-num">
            <TextField
              mustBeNumeric
              disabled={disabled}
              value={width}
              tooltip={`${title} - ${ctrl.widthPlaceholder}`}
              onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''), height)}
            />
          </div>
          <span className="plm-res-sep">×</span>
          <div className="plm-res-num">
            <TextField
              mustBeNumeric
              disabled={disabled}
              value={height}
              tooltip={`${title} - ${ctrl.heightPlaceholder}`}
              onChange={(e) => onChange(width, e.target.value.replace(/[^\d]/g, ''))}
            />
          </div>
        </Focusable>
      </Field>
      <HelpCard
        helpKey={helpKey}
        activeKey={activeHelpKey}
        onClose={() => onToggleHelp(null)}
        lang={lang}
      />
    </div>
  );
}

interface OptionRefreshRateRowProps extends BaseControlProps {
  value: string;
  presets?: readonly string[];
  unitSuffix?: string;
  placeholder?: string;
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
  presets = REFRESH_RATE_PRESETS,
  unitSuffix = 'Hz',
  placeholder,
  onChange,
  lang = 'en',
}: OptionRefreshRateRowProps) {
  const ctrl = getUiStrings(lang).controls;
  const resolvedPlaceholder = placeholder ?? ctrl.hzPlaceholder;
  const chipSuffix = unitSuffix === 'Hz' ? 'Hz' : ` ${unitSuffix}`;
  const isActive = value.trim().length > 0;
  const helpOpen = activeHelpKey === helpKey;

  return (
    <div
      className="plm-option-row"
      data-disabled={disabled ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
    >
      <Field
        label={renderControlLabel({ title, helpKey, activeHelpKey, onToggleHelp, lang })}
        description={renderControlDescription(flagHint, undefined, isActive)}
        disabled={disabled}
        childrenLayout="below"
        childrenContainerWidth="max"
        bottomSeparator={helpOpen ? 'none' : 'standard'}
        highlightOnFocus
      >
        <Focusable className="plm-inline-row plm-inline-row--spread" flow-children="horizontal">
          <Focusable className="plm-chip-row" flow-children="horizontal">
            <DialogButton
              className="plm-chip-btn"
              data-active={value.trim() === '' ? 'true' : 'false'}
              disabled={disabled}
              onClick={() => onChange('')}
            >
              {ctrl.auto}
            </DialogButton>
            {presets.map((preset) => (
              <DialogButton
                key={preset}
                className="plm-chip-btn"
                data-active={value.trim() === preset ? 'true' : 'false'}
                disabled={disabled}
                onClick={() => onChange(preset)}
              >
                {preset}
                {chipSuffix}
              </DialogButton>
            ))}
          </Focusable>
          <div className="plm-res-num">
            <TextField
              mustBeNumeric
              disabled={disabled}
              value={value}
              tooltip={`${title} - ${resolvedPlaceholder}`}
              onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
            />
          </div>
        </Focusable>
      </Field>
      <HelpCard
        helpKey={helpKey}
        activeKey={activeHelpKey}
        onClose={() => onToggleHelp(null)}
        lang={lang}
      />
    </div>
  );
}

interface OptionSharpnessRowProps extends BaseControlProps {
  value: string;
  sub?: boolean;
  onChange: (value: string) => void;
}

export function OptionSharpnessRow({
  title,
  flagHint,
  description,
  helpKey,
  activeHelpKey,
  onToggleHelp,
  disabled = false,
  sub = false,
  value,
  onChange,
  lang = 'en',
}: OptionSharpnessRowProps) {
  const trimmed = value.trim();
  const parsed = /^\d+$/.test(trimmed) ? Math.min(20, Math.max(0, Number(trimmed))) : null;
  const sliderVal = parsed ?? 2;
  const ctrl = getUiStrings(lang).controls;
  const isActive = trimmed.length > 0;

  return (
    <div
      className={`plm-option-row ${sub ? 'plm-option-row--sub' : ''}`.trim()}
      data-disabled={disabled ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
    >
      <SliderField
        label={renderControlLabel({ title, helpKey, activeHelpKey, onToggleHelp, lang })}
        description={renderControlDescription(flagHint, description ?? ctrl.sharpnessRangeHint, isActive)}
        value={sliderVal}
        min={0}
        max={20}
        step={1}
        showValue
        valueSuffix={trimmed === '' ? ` (${ctrl.auto})` : ''}
        disabled={disabled}
        indentLevel={sub ? 1 : 0}
        bottomSeparator="none"
        onChange={(val) => {
          const clamped = Math.min(20, Math.max(0, Number(val)));
          onChange(String(clamped));
        }}
      />

      <Focusable className="plm-inline-row plm-inline-row--spread plm-row-below plm-row-below--slider" flow-children="horizontal">
        <Focusable className="plm-chip-row" flow-children="horizontal">
          <DialogButton
            className="plm-chip-btn"
            data-active={trimmed === '' ? 'true' : 'false'}
            disabled={disabled}
            onClick={() => onChange('')}
          >
            {ctrl.auto}
          </DialogButton>
          {GAMESCOPE_SHARPNESS_PRESETS.map((preset) => (
            <DialogButton
              key={preset}
              className="plm-chip-btn"
              data-active={trimmed === preset ? 'true' : 'false'}
              disabled={disabled}
              onClick={() => onChange(preset)}
            >
              {preset}
            </DialogButton>
          ))}
        </Focusable>
        <div className="plm-res-num">
          <TextField
            mustBeNumeric
            rangeMin={0}
            rangeMax={20}
            disabled={disabled}
            value={value}
            tooltip={ctrl.sharpnessPlaceholder}
            onChange={(e) => {
              const digits = e.target.value.replace(/[^\d]/g, '');
              if (!digits) {
                onChange('');
                return;
              }
              const clamped = Math.min(20, Math.max(0, Number(digits)));
              onChange(String(clamped));
            }}
          />
        </div>
      </Focusable>

      <HelpCard
        helpKey={helpKey}
        activeKey={activeHelpKey}
        onClose={() => onToggleHelp(null)}
        lang={lang}
      />
    </div>
  );
}
