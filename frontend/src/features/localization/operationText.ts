import { readLanguage, type Language } from './language';
import { formatUi, translate, type MessageKey } from './messages';

// Only the application provider binds this bridge. It never follows DOM or browser translation.
let active: { readonly language: Language } | undefined;

export function bindOperationLanguage(language: Language): () => void {
  const binding = { language };
  active = binding;
  return () => {
    if (active === binding) active = undefined;
  };
}

/** Language for operation-time feedback outside React, including unavailable browser storage. */
export function operationLanguage(): Language {
  return active?.language ?? readLanguage();
}

/** Resolve only explicitly keyed application messages, never translate arbitrary user data. */
export function operationText(
  key: MessageKey,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return formatUi(translate(operationLanguage(), key), values);
}
