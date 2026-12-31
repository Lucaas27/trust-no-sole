import { createContext, use } from 'react';

/** The map that opens from the bar, over any page that has it. `open` stays true until it has faded away. */
export const MapContext = createContext<{ open: boolean; show: () => void }>({ open: false, show: () => {} });
export const useMap = () => use(MapContext);
