import { createContext } from 'react';

/** Authentication epoch for private image requests; demo previews do not use it. */
export const PrivatePreviewSession = createContext<AbortSignal | undefined>(undefined);
