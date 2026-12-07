import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SelectionBar } from './SelectionBar';

it.each([100, 101])('begrenzt alle expliziten Mehrfachaktionen bei %i Dokumenten', (count) => {
  const action = vi.fn();
  const clear = vi.fn();
  render(<SelectionBar count={count} hasDocuments onAll={action} onClear={clear} onMove={action}
    onTags={action} onOpen={action} onTrash={action} onDownload={action} />);
  for (const name of ['Tags zuweisen', 'Verschieben nach …', 'In den Papierkorb', 'Als ZIP herunterladen']) {
    const button = screen.getByRole('button', { name });
    if (count > 100) expect(button).toBeDisabled();
    else expect(button).toBeEnabled();
    fireEvent.click(button);
  }
  expect(action).toHaveBeenCalledTimes(count > 100 ? 0 : 4);
  if (count > 100) expect(screen.getByRole('alert')).toHaveTextContent('höchstens 100');
  fireEvent.click(screen.getByRole('button', { name: 'Auswahl aufheben' }));
  expect(clear).toHaveBeenCalledOnce();
});

it('überlässt die Alle-Auswahl dem Host, wenn kein eigener Handler übergeben wird', () => {
  const action = vi.fn();
  const props = {
    count: 0,
    hasDocuments: true,
    onClear: action,
    onMove: action,
    onTags: action,
    onOpen: action,
  };
  const { rerender } = render(<SelectionBar {...props} />);
  expect(screen.queryByRole('button', { name: 'Alle auswählen' })).not.toBeInTheDocument();
  rerender(<SelectionBar {...props} onAll={action} />);
  fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }));
  expect(action).toHaveBeenCalledOnce();
});
