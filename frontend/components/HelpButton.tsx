import { DialogButton, Focusable } from '@steambrew/client';
import { useEffect, useRef, useState } from 'react';
import { getOptionHelp, type HelpKey } from '../domain/catalog';
import { getUiStrings } from '../domain/i18n';
import type { UiLanguage } from '../domain/types';

interface HelpButtonProps {
  helpKey: HelpKey;
  activeKey: HelpKey | null;
  onToggle: (key: HelpKey | null) => void;
  lang?: UiLanguage;
}

export function HelpButton({ helpKey, activeKey, onToggle, lang = 'en' }: HelpButtonProps) {
  const entry = getOptionHelp(lang)[helpKey];
  const helpStrings = getUiStrings(lang).help;
  const isOpen = activeKey === helpKey;

  return (
    <span className="plm-help-wrap">
      <DialogButton
        className="plm-help-btn"
        aria-label={`${helpStrings.buttonAriaPrefix} ${entry.title}`}
        aria-expanded={isOpen}
        title={helpStrings.buttonTitle}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggle(isOpen ? null : helpKey);
        }}
      >
        ?
      </DialogButton>
    </span>
  );
}

interface HelpCardProps {
  helpKey: HelpKey;
  activeKey: HelpKey | null;
  onClose: () => void;
  lang?: UiLanguage;
}

export function HelpCard({ helpKey, activeKey, onClose, lang = 'en' }: HelpCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const isOpen = activeKey === helpKey;
  const entry = getOptionHelp(lang)[helpKey];
  const helpStrings = getUiStrings(lang).help;

  useEffect(() => {
    if (!isOpen) return;
    const doc = cardRef.current?.ownerDocument ?? document;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const handlePointer = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      if (target.closest?.('.plm-help-btn')) return;
      onClose();
    };

    doc.addEventListener('keydown', handleKey);
    doc.addEventListener('mousedown', handlePointer);
    return () => {
      doc.removeEventListener('keydown', handleKey);
      doc.removeEventListener('mousedown', handlePointer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <Focusable
      ref={cardRef}
      className="plm-help-popover"
      role="dialog"
      aria-label={`${helpStrings.dialogAriaPrefix} ${entry.title}`}
    >
      <div className="plm-help-popover-head">
        <span>{entry.title}</span>
        <DialogButton
          className="plm-help-close"
          aria-label={helpStrings.closeAria}
          onClick={onClose}
        >
          ✕
        </DialogButton>
      </div>
      <div>
        <strong>{helpStrings.whatItDoesLabel} </strong>
        {entry.whatItDoes}
      </div>
      <div>
        <strong>{helpStrings.flagLabel}</strong>
        <div className="plm-help-code">{entry.flag}</div>
      </div>
      <div>
        <strong>{helpStrings.whenToUseLabel} </strong>
        {entry.whenToUse}
      </div>
      {entry.warning && (
        <div className="plm-help-warn">
          <strong>{helpStrings.warningLabel} </strong>
          {entry.warning}
        </div>
      )}
    </Focusable>
  );
}

export function useHelpPopoverState() {
  const [activeHelpKey, setActiveHelpKey] = useState<HelpKey | null>(null);
  return {
    activeHelpKey,
    setActiveHelpKey,
    closeHelp: () => setActiveHelpKey(null),
  };
}
