import { useEffect } from 'react';

type ShortcutAction = () => void;

interface ShortcutMap {
  [key: string]: ShortcutAction;
}

export const useKeyboardShortcuts = (shortcuts: ShortcutMap) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isCtrlOrMeta = event.ctrlKey || event.metaKey;
      
      // Support for combination like Ctrl+K
      let key = '';
      if (isCtrlOrMeta) key += 'Ctrl+';
      if (event.shiftKey) key += 'Shift+';
      key += event.key.toUpperCase();

      // Special case for single keys like '?'
      if (key === '?' && !isCtrlOrMeta) {
          if (shortcuts['?']) {
              event.preventDefault();
              shortcuts['?']();
          }
          return;
      }

      if (shortcuts[key]) {
        event.preventDefault();
        shortcuts[key]();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
};
