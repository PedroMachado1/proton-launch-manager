import { useEffect, useRef, useState } from 'react';
import { OPTION_HELP, type HelpKey } from '../domain/catalog';

interface HelpButtonProps {
  helpKey: HelpKey;
  activeKey: HelpKey | null;
  onToggle: (key: HelpKey | null) => void;
}

export function HelpButton({ helpKey, activeKey, onToggle }: HelpButtonProps) {
  const entry = OPTION_HELP[helpKey];
  const isOpen = activeKey === helpKey;

  return (
    <span className="plm-help-wrap">
      <button
        type="button"
        className="plm-help-btn"
        aria-label={`Ajuda sobre ${entry.title}`}
        aria-expanded={isOpen}
        title="Clique para ver o que esta opção faz e qual flag injeta"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggle(isOpen ? null : helpKey);
        }}
      >
        ?
      </button>
    </span>
  );
}

interface HelpCardProps {
  helpKey: HelpKey;
  activeKey: HelpKey | null;
  onClose: () => void;
}

export function HelpCard({ helpKey, activeKey, onClose }: HelpCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const isOpen = activeKey === helpKey;
  const entry = OPTION_HELP[helpKey];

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
    <div ref={cardRef} className="plm-help-popover" role="dialog" aria-label={`Ajuda: ${entry.title}`}>
      <div className="plm-help-popover-head">
        <span>{entry.title}</span>
        <button
          type="button"
          className="plm-help-close"
          aria-label="Fechar ajuda"
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      <div>
        <strong>O que faz: </strong>
        {entry.whatItDoes}
      </div>
      <div>
        <strong>Variável / Flag injetada:</strong>
        <div className="plm-help-code">{entry.flag}</div>
      </div>
      <div>
        <strong>Quando usar: </strong>
        {entry.whenToUse}
      </div>
      {entry.warning && (
        <div className="plm-help-warn">
          <strong>Alerta: </strong>
          {entry.warning}
        </div>
      )}
    </div>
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
