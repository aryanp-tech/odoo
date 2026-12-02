// src/components/common/SyncedTableScroll.jsx
// Wraps wide tables with a synchronized top horizontal scrollbar so users can scroll right without scrolling to the bottom first.

import React, { useRef, useState, useEffect } from 'react';

export default function SyncedTableScroll({ children, className = '' }) {
  const topScrollRef = useRef(null);
  const bodyScrollRef = useRef(null);
  const isSyncingRef = useRef(false);
  const [contentWidth, setContentWidth] = useState(0);

  useEffect(() => {
    const bodyEl = bodyScrollRef.current;
    if (!bodyEl) return;

    const updateWidth = () => {
      setContentWidth(bodyEl.scrollWidth);
    };
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(bodyEl);
    if (bodyEl.firstElementChild) {
      observer.observe(bodyEl.firstElementChild);
    }
    window.addEventListener('resize', updateWidth);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [children]);

  const handleTopScroll = () => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    if (bodyScrollRef.current && topScrollRef.current) {
      bodyScrollRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    }
    requestAnimationFrame(() => {
      isSyncingRef.current = false;
    });
  };

  const handleBodyScroll = () => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    if (topScrollRef.current && bodyScrollRef.current) {
      topScrollRef.current.scrollLeft = bodyScrollRef.current.scrollLeft;
    }
    requestAnimationFrame(() => {
      isSyncingRef.current = false;
    });
  };

  const showTopBar =
    bodyScrollRef.current && contentWidth > bodyScrollRef.current.clientWidth + 2;

  return (
    <div className={className}>
      {showTopBar && (
        <div
          ref={topScrollRef}
          onScroll={handleTopScroll}
          className="overflow-x-auto overflow-y-hidden border-b border-slate-100 bg-slate-50/60"
          style={{ height: 14 }}
          title="Horizontal table scroll"
        >
          <div style={{ width: contentWidth, height: 1 }} />
        </div>
      )}
      <div
        ref={bodyScrollRef}
        onScroll={handleBodyScroll}
        className="overflow-x-auto"
      >
        {children}
      </div>
    </div>
  );
}
