import React, { useLayoutEffect, useRef } from "react";

/**
 * Row wrapper for FormPage tables.
 *
 * - plain (small tables): the row sits in normal page flow and takes its natural height —
 *   nothing to measure, so an inline edit row can never be overlapped by the next row.
 * - virtualised (react-window VariableSizeList): measures the content height and reports it
 *   with setRowSize. The observer is attached once per row (not on every render) and uses
 *   offsetHeight, which ignores CSS transforms such as a modal's open animation; changes under
 *   1px are ignored. This stops the measure → resize → re-measure loop that made rows blink.
 */
function MeasuredListRow({ index, style, setRowSize, extraPad = 2, plain = false, children }) {
  const contentRef = useRef(null);
  const lastHeight = useRef(0);
  const indexRef = useRef(index);
  indexRef.current = index;
  const reportRef = useRef(setRowSize);
  reportRef.current = setRowSize;

  useLayoutEffect(() => {
    if (plain) return undefined;
    const el = contentRef.current;
    if (!el) return undefined;

    let frame = null;
    const measure = () => {
      const height = el.offsetHeight;
      if (height > 0 && Math.abs(height - lastHeight.current) >= 1) {
        lastHeight.current = height;
        reportRef.current?.(indexRef.current, height + extraPad);
      }
    };
    measure();
    const ro = new ResizeObserver(() => {
      // Batch to the next frame so several size changes in one layout pass report once
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    ro.observe(el);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [plain, extraPad]);

  if (plain) {
    // Keep any spacing from the row style (e.g. marginBottom) but drop absolute positioning
    const { marginBottom, paddingBottom } = style || {};
    return <div style={{ marginBottom, paddingBottom }}>{children}</div>;
  }

  return (
    <div style={style}>
      <div ref={contentRef}>{children}</div>
    </div>
  );
}

export default MeasuredListRow;
