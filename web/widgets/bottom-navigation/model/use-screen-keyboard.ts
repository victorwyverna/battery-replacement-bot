import { useEffect, useState } from 'react';

// Ignore small viewport changes from browser chrome and scrolling.
const KEYBOARD_HEIGHT_THRESHOLD = 150;

function isEditing() {
  const element = document.activeElement;
  return (
    (element instanceof HTMLInputElement &&
      !element.readOnly &&
      !element.disabled &&
      ![
        'button',
        'checkbox',
        'color',
        'file',
        'hidden',
        'radio',
        'range',
        'reset',
        'submit',
      ].includes(element.type)) ||
    (element instanceof HTMLTextAreaElement &&
      !element.readOnly &&
      !element.disabled) ||
    (element instanceof HTMLElement && element.isContentEditable)
  );
}

export function useScreenKeyboard() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const viewport = window.visualViewport;
    const height = () => viewport?.height ?? window.innerHeight;
    let fullHeight = height();
    let width = window.innerWidth;
    let keyboardOpen = false;

    function update() {
      // Pinch zoom also shrinks VisualViewport, without opening a keyboard.
      if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
      const currentHeight = height();
      if (width !== window.innerWidth) {
        // A new orientation/window width needs its own height baseline.
        width = window.innerWidth;
        fullHeight = currentHeight;
        keyboardOpen = false;
      }
      const reduced = fullHeight - currentHeight > KEYBOARD_HEIGHT_THRESHOLD;
      keyboardOpen = reduced && (isEditing() || keyboardOpen);
      if (!keyboardOpen && !isEditing()) fullHeight = currentHeight;
      setIsOpen(keyboardOpen);
    }

    window.addEventListener('resize', update);
    viewport?.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      window.removeEventListener('resize', update);
      viewport?.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  }, []);

  return isOpen;
}
