/** Exclude controls in collapsed help sections and disabled fieldsets from the focus cycle. */
export function transcriptDialogControls(dialog: HTMLElement): HTMLElement[] {
  return Array.from(
    dialog.querySelectorAll<HTMLElement>('button, input, select, a[href], summary'),
  ).filter((element) => {
    if (element.matches(':disabled') || element.tabIndex < 0) return false;
    const closed = element.closest('details:not([open])');
    return !closed || element === closed.querySelector('summary');
  });
}
