import { createContext, useContext } from 'react';

/** me: { name, input, saju } | null, today: kstDay(), go(화면 이름, 넘길 값), home(), setBack(함수) */
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
