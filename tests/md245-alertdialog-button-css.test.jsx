// MD245: AlertDialogAction and AlertDialogCancel take the Button's classes, so they inject the Button's CSS as a Button does. A page
// with a dialog and no Button on it must not show plain browser buttons. This file renders no Button, so ef-css-btn is only there
// if the dialog buttons put it there.
import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '../components/feedback/AlertDialog.jsx';

describe('a dialog on a page with no Button', () => {
  it('injects the Button CSS from AlertDialogAction and AlertDialogCancel', () => {
    expect(document.getElementById('ef-css-btn')).toBeNull();
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Setujui ketentuan?</AlertDialogTitle>
          <AlertDialogDescription>Pembaruan berlaku mulai bulan depan.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction>Setuju</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const style = document.getElementById('ef-css-btn');
    expect(style).not.toBeNull();
    expect(style.textContent).toContain('.ef-btn{display:inline-flex');
    expect(document.querySelector('[data-slot="alert-dialog-action"]').className).toContain('ef-btn');
  });
});
