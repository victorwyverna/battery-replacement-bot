import { useLayoutEffect, useRef, type ReactNode } from 'react';
import Paper from '@mui/material/Paper';
import './layout.css';

export function BatteryPageLayout({
  children,
  footer,
}: {
  children: ReactNode;
  footer: ReactNode;
}) {
  const scrollArea = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scrollElement = scrollArea.current;
    const contentElement = content.current;
    const footerElement = footerRef.current;
    if (!scrollElement || !contentElement || !footerElement) return;

    const updateShadow = () => {
      const contentBottom = contentElement.getBoundingClientRect().bottom;
      const footerTop = footerElement.getBoundingClientRect().top;
      footerElement.toggleAttribute(
        'data-overlapping',
        contentBottom > footerTop + 1,
      );
    };

    const updateLayout = () => {
      scrollElement.style.setProperty(
        '--battery-page-footer-height',
        `${footerElement.offsetHeight}px`,
      );
      updateShadow();
    };

    const observer = new ResizeObserver(updateLayout);
    observer.observe(scrollElement);
    observer.observe(contentElement);
    observer.observe(footerElement);
    scrollElement.addEventListener('scroll', updateShadow, { passive: true });
    updateLayout();

    return () => {
      observer.disconnect();
      scrollElement.removeEventListener('scroll', updateShadow);
    };
  }, []);

  return (
    <div className="battery-page" ref={scrollArea}>
      <div className="battery-page-content" ref={content}>
        {children}
      </div>
      <Paper
        ref={footerRef}
        className="battery-page-panel battery-page-footer"
        elevation={0}
      >
        {footer}
      </Paper>
    </div>
  );
}
