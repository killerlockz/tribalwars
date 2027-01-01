import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { WORLDMAP_SIZE, drawWorldMap, worldmapBias, loadSetting, saveSetting } from "../../lib/map";

const FILTERS = [
  ["barbarian", "worldmap_barbarian_toggle", "Варвары"],
  ["ally", "worldmap_ally_toggle", "Ваше племя"],
  ["partner", "worldmap_partner_toggle", "Союзники"],
  ["nap", "worldmap_nap_toggle", "Пакт о ненападении"],
  ["enemy", "worldmap_enemy_toggle", "Враги"],
];

/* #worldmap: the draggable overview popup (Worldmap.* in js/map.js). The picture is redrawn on a canvas
   instead of being fetched from page.php?page=worldmap_image; clicking it centres the map there. */
export function WorldMap({ open, infos, onClose, onPick }) {
  const [flags, setFlags] = useState({ barbarian: true, ally: true, partner: true, nap: true, enemy: true });
  const [place, setPlace] = useState(() => loadSetting("worldmap_pos", null));
  const rootRef = useRef(null);
  const drag = useRef(null);
  useEffect(() => () => drag.current?.stop?.(), []);

  const own = useMemo(() => infos.filter((v) => v.owner !== 0), [infos]);
  const mine = useMemo(() => infos.filter((v) => v.owner === 1), [infos]);
  const inTribe = useMemo(() => infos.filter((v) => v.relation === "ally"), [infos]);
  const barbarians = infos.length - own.length;
  const image = useMemo(
    () => (open ? drawWorldMap(infos, { barbarian: flags.barbarian, own: true, ally: flags.ally, partner: flags.partner, nap: flags.nap, enemy: flags.enemy }) : null),
    [open, infos, flags]
  );
  // the original prints PHP round($x, 2): 58.9, 0.01, 100 (no trailing zeros)
  const pct = (n) => (infos.length ? Math.round((n / infos.length) * 10000) / 100 : 0);

  const onPointerDown = (e) => {
    // jQuery UI draggable: everything but form controls (and the close link) starts a drag
    if (drag.current || (e.pointerType === "mouse" && e.button !== 0) || e.target.closest("input, a, label, select, textarea")) return;
    const el = rootRef.current;
    const r = el.getBoundingClientRect();
    const op = el.offsetParent;
    const or = op && op !== document.body && op !== document.documentElement ? op.getBoundingClientRect() : { left: -window.scrollX, top: -window.scrollY };
    drag.current = { mx: e.clientX, my: e.clientY, left: r.left - or.left, top: r.top - or.top, pointerId: e.pointerId };
    e.preventDefault();
    let last = null;
    const move = (ev) => {
      const d = drag.current;
      if (!d || ev.pointerId !== d.pointerId) return;
      last = { left: Math.max(0, d.left + ev.clientX - d.mx), top: Math.max(60, d.top + ev.clientY - d.my) };
      setPlace(last);
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      if (drag.current?.pointerId === e.pointerId) drag.current = null;
    };
    const up = (ev) => {
      if (!drag.current || ev.pointerId !== drag.current.pointerId) return;
      cleanup();
      if (last) saveSetting("worldmap_pos", last);
    };
    drag.current.stop = cleanup;
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
  };

  const onImageClick = (e) => {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    const bias = worldmapBias();
    onPick(Math.floor(e.clientX - r.left + bias), Math.floor(e.clientY - r.top + bias));
  };

  return (
    <div
      ref={rootRef}
      id="worldmap"
      className="popup_style ui-draggable"
      style={open ? { display: "block", ...(place ?? {}) } : undefined}
      onPointerDown={onPointerDown}
    >
      <form method="post" action="" name="worldmap" onSubmit={(e) => e.preventDefault()}>
        <div id="worldmap_header">
          <div className="close popup_menu">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onClose();
              }}
            >
              Закрыть
            </a>
          </div>
          <fieldset id="worldmap_settings">
            {FILTERS.map(([key, name, label]) => (
              <Fragment key={key}>
                <input
                  type="checkbox"
                  checked={flags[key]}
                  onChange={(e) => setFlags({ ...flags, [key]: e.target.checked })}
                  id={name}
                  name={name}
                />
                <label htmlFor={name}>{label}</label>
              </Fragment>
            ))}
          </fieldset>
          <input type="hidden" value="300" name="min_x" />
          <input type="hidden" value="300" name="min_y" />
        </div>
        <img style={{ display: "none" }} alt="Загрузка..." id="worldmap-throbber" src="graphic/throbber.gif" />
        <div
          id="worldmap_body"
          style={image ? { width: WORLDMAP_SIZE, height: WORLDMAP_SIZE, backgroundImage: `url(${image})` } : undefined}
        >
          <div id="worldmap_image">
            <input
              type="image"
              src="graphic/transparent.png"
              style={image ? { width: WORLDMAP_SIZE, height: WORLDMAP_SIZE } : undefined}
              onClick={onImageClick}
            />
          </div>
        </div>
        <div id="worldmap_footer">
          <table style={{ textAlign: "left", display: "inline" }}>
            <tbody>
              <tr>
                <th>Деревни</th>
                <th>Варвары</th>
                <th>%</th>
                <th>Ваше племя</th>
                <th>%</th>
                <th>Ваши</th>
                <th>%</th>
              </tr>
              <tr>
                <td>{infos.length}</td>
                <td>{barbarians}</td>
                <td>{pct(barbarians)}</td>
                <td>{inTribe.length}</td>
                <td>{pct(inTribe.length)}</td>
                <td>{mine.length}</td>
                <td>{pct(mine.length)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </form>
    </div>
  );
}
