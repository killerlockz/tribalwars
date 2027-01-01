import { useEffect, useLayoutEffect, useRef, useState } from "react";

/* Pointer-based resize grip; keeps the original grid snapping and min/max sizes. */
export function ResizeHandle({ getSize, grid, min, max, onBegin, onResize, onEnd }) {
  const props = useRef({ getSize, grid, min, max, onBegin, onResize, onEnd });
  useLayoutEffect(() => {
    props.current = { getSize, grid, min, max, onBegin, onResize, onEnd };
  });

  const [h] = useState(() => {
    let drag = null;
    function move(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const { grid, min, max, onResize } = props.current;
      const w = drag.start[0] + Math.round((e.clientX - drag.pointer[0]) / grid[0]) * grid[0];
      const height = drag.start[1] + Math.round((e.clientY - drag.pointer[1]) / grid[1]) * grid[1];
      onResize([Math.min(max[0], Math.max(min[0], w)), Math.min(max[1], Math.max(min[1], height))]);
    }
    function stop() {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      stop();
      drag = null;
      props.current.onEnd?.();
    }
    function down(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (drag) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      drag = { start: [...props.current.getSize()], pointer: [e.clientX, e.clientY], pointerId: e.pointerId };
      props.current.onBegin?.();
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerup", up, true);
      window.addEventListener("pointercancel", up, true);
    }
    return { down, stop };
  });

  useEffect(() => h.stop, [h]);

  return (
    <div
      className="ui-resizable-handle ui-resizable-se ui-icon ui-icon-gripsmall-diagonal-se"
      style={{ zIndex: 13, touchAction: "none" }}
      onPointerDown={h.down}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    />
  );
}
