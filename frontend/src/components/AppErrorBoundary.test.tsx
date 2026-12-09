import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AppErrorBoundary } from './AppErrorBoundary';

function FailingChild(): never {
  throw new Error('test rendering failure');
}

it('lässt die funktionierende Oberfläche unverändert', () => {
  const onReload = vi.fn();
  render(<AppErrorBoundary onReload={onReload}><p>Workspace</p></AppErrorBoundary>);
  expect(screen.getByText('Workspace')).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(onReload).not.toHaveBeenCalled();
});

it('zeigt bei Renderfehlern einen verständlichen Fallback und lädt nur auf Anforderung neu', () => {
  const onReload = vi.fn();
  const onCaughtError = vi.fn();
  render(
    <AppErrorBoundary onReload={onReload}><FailingChild /></AppErrorBoundary>,
    { onCaughtError },
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Bei der Darstellung ist ein Fehler aufgetreten');
  expect(screen.getByRole('alert')).toHaveTextContent('An unexpected display error occurred');
  expect(screen.getByRole('main')).toHaveAttribute('translate', 'no');
  expect(onCaughtError).toHaveBeenCalledWith(expect.any(Error), expect.anything());
  expect(onReload).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Neu laden / Reload' }));
  expect(onReload).toHaveBeenCalledTimes(1);
});
