import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Highlight } from './Highlight';
import { DocumentList } from '../documents/DocumentList';
import { demoDocuments } from '../documents/demoDocuments';

/** Reproduce a translator replacing text nodes without informing React. Test code only. */
function wrapTextNodes(element: HTMLElement) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Node[] = [];
  while (walker.nextNode()) {
    if (walker.currentNode.textContent?.trim()) nodes.push(walker.currentNode);
  }
  expect(nodes.length).toBeGreaterThan(0);
  for (const node of nodes) {
    const wrapper = document.createElement('font');
    wrapper.textContent = node.textContent;
    node.parentNode!.replaceChild(wrapper, node);
    expect(node.isConnected).toBe(false);
    expect(wrapper.isConnected).toBe(true);
  }
}

it('ändert Suchmarkierungen nach ersetzten DOM-Textknoten ohne NotFoundError', () => {
  const text = 'Alpha Beta';
  const view = (terms: string[], title = text) => (
    <strong><Highlight text={title} terms={terms} /></strong>
  );
  const { container, rerender } = render(view(['alpha']));
  const title = container.querySelector('strong')!;
  expect(title.querySelector('mark')?.textContent).toBe('Alpha');
  wrapTextNodes(title);
  rerender(view(['beta']));
  expect(title.textContent).toBe(text);
  expect(title.querySelector('mark')?.textContent).toBe('Beta');
  wrapTextNodes(title);
  rerender(view([]));
  expect(title.textContent).toBe(text);
  expect(title.querySelectorAll('mark')).toHaveLength(0);
  wrapTextNodes(title);
  rerender(view([], 'Gamma Zeta'));
  expect(title.textContent).toBe('Gamma Zeta');
});

it('entfernt die redundante Dateinamenanzeige nach externer DOM-Manipulation', () => {
  const item = { ...demoDocuments[0], title: 'Bericht', fileName: 'Anders.pdf', metadataOnly: true };
  const props = { folders: [], folderCounts: new Map(), onNavigate: () => {} };
  const { container, rerender } = render(<DocumentList {...props} documents={[item]} />);
  const kind = container.querySelector<HTMLElement>('span[title="Anders.pdf"]')!;
  expect(kind.textContent).toBe(`Anders.pdf · ${item.kind}`);
  wrapTextNodes(kind);
  rerender(<DocumentList {...props} documents={[{ ...item, fileName: 'Bericht.pdf' }]} />);
  expect(kind.textContent).toBe(item.kind);
  expect(kind).toHaveAttribute('title', 'Bericht.pdf');
});
