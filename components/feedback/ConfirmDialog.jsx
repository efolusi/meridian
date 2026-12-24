'use client';
import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './Dialog.jsx';
import { Button } from '../forms/Button.jsx';
import { Input } from '../forms/Input.jsx';
import { fillLabel, labelsFor } from '../runtime/runtime.jsx';
const LABELS = {
  en: { confirm: 'Delete', cancel: 'Cancel', typeToConfirm: 'Type “{word}” to confirm' },
  id: { confirm: 'Hapus', cancel: 'Batal', typeToConfirm: 'Ketik “{word}” untuk konfirmasi' },
};
export function ConfirmDialog({ open, onOpenChange, onConfirm, title, description, confirmLabel, cancelLabel, tone = 'danger', typeToConfirm, lang = 'en', labels, children, ...rest }) {
  const text = labelsFor(LABELS, lang, { ...labels, confirm: confirmLabel, cancel: cancelLabel });
  const [typed, setTyped] = React.useState('');
  React.useEffect(() => { if (!open) setTyped(''); }, [open]);
  const blocked = typeToConfirm ? typed !== typeToConfirm : false;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent lang={lang} {...rest}>
        <DialogHeader><DialogTitle>{title}</DialogTitle>{description ? <DialogDescription>{description}</DialogDescription> : null}</DialogHeader>
        <div className="ef-dialog__body">
          {children}
          {typeToConfirm ? (
            <div className={children ? 'ef-dialog__typed' : undefined}>
              <Input label={fillLabel(text.typeToConfirm, { word: typeToConfirm })} value={typed} onChange={e => setTyped(e.target.value)} placeholder={typeToConfirm} />
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange?.(false)}>{text.cancel}</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} disabled={blocked} onClick={() => { onConfirm?.(); onOpenChange?.(false); }}>{text.confirm}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
