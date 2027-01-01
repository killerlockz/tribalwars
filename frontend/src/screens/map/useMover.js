import { useEffect, useLayoutEffect, useRef, useState } from "react";

/* Pointer-based FreeMapMover: supports mouse, touch and pen with one drag path. */
export function useMover(api) {
  const apiRef = useRef(api);
  useLayoutEffect(() => {
    apiRef.current = api;
  });

  const [h] = useState(() => {
    const s = { dirty: false, container: [0, 0], pointer: [0, 0], active: false, pointerId: null };

    function onMove(e) {
      if (!s.active || (s.pointerId !== null && e.pointerId !== s.pointerId)) return;
      const a = apiRef.current;
      const diff = [e.clientX - s.pointer[0], e.clientY - s.pointer[1]];
      s.pointer = [e.clientX, e.clientY];
      const pos = [s.container[0] - diff[0] * a.speed, s.container[1] - diff[1] * a.speed];
      if (a.bound) {
        const lim = a.bound;
        if (pos[0] / a.scale[0] < lim[0] && diff[0] > 0) diff[0] = 0;
        if (pos[1] / a.scale[1] < lim[1] && diff[1] > 0) diff[1] = 0;
        if (Math.floor((pos[0] + a.sizePx[0]) / a.scale[0]) > lim[2] && diff[0] < 0) diff[0] = 0;
        if (Math.floor((pos[1] + a.sizePx[1]) / a.scale[1]) > lim[3] && diff[1] < 0) diff[1] = 0;
      }
      if ((diff[0] !== 0 || diff[1] !== 0) && !s.dirty) {
        a.onBegin?.();
        s.dirty = true;
      }
      s.container[0] -= diff[0] * a.speed;
      s.container[1] -= diff[1] * a.speed;
      a.setPos(s.container[0], s.container[1]);
    }

    function stop() {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      s.active = false;
      s.pointerId = null;
    }

    function onUp(e) {
      if (!s.active || (s.pointerId !== null && e.pointerId !== s.pointerId)) return;
      stop();
      if (s.dirty) apiRef.current.onEnd?.();
      // Ignore the synthetic click generated at the end of a drag.
      setTimeout(() => {
        s.dirty = false;
      }, 50);
      if (e.cancelable) e.preventDefault();
    }

    function onPointerDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (s.active) return;
      s.active = true;
      s.pointerId = e.pointerId;
      s.container = [...apiRef.current.getPos()];
      s.pointer = [e.clientX, e.clientY];
      s.dirty = false;
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onUp, true);
      if (e.cancelable) e.preventDefault();
    }

    return { onPointerDown, stop, isDirty: () => s.dirty };
  });

  useEffect(() => h.stop, [h]);
  return h;
}
