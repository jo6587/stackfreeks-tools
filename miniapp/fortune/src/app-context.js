import { createContext, useContext, useEffect } from 'react';

/** me: { name, input, saju } | null, today: kstDay(), go(화면 이름, 넘길 값), home(), setBack(함수), record(이벤트 이름), showed(): 결과가 화면에 보였다 */
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
/** 결과가 보이는 동안 부른다. 생일을 새로 넣은 뒤 처음 보인 것만 기록된다 */
export function useShowed(on = true) {
  const { showed } = useApp();
  useEffect(() => { if (on) showed(); }, [on, showed]);
}
