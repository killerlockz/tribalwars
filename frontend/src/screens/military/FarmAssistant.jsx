// Rally point -> Farm Assistant (place:farm). Premade armies ("templates" A, B, C, ...; a new empty one appears once the last has troops) that go to a village with one click.
// The original TWLan has no such page, so it is built from game.css classes (vis tables, btn, dots and unit icons) and
// sends through the same attack command as the rally point. Templates, filters and hidden targets are kept per world
// in the browser (lib/farm.js).
import { useEffect, useMemo, useState } from "react";
import { UNIT_LIST, travelSeconds, useNowTick } from "../../lib/military";
import { fmtDuration } from "../../lib/data";
import { Timer } from "../../lib/ui";
import { pushRecent } from "../../lib/targets";
import {
  TEMPLATE_KEYS, visibleTemplateKeys, ago, cleanUnits, farmTargets, isBattle, lastReports, loadHidden, loadSettings, loadTemplates,
  onFarmSynced, plunderable, reportDot, saveHidden, saveSettings, saveTemplates, templateProblem, toBackendUnits,
} from "../../lib/farm";
import { hashOf } from "../../lib/nav";

const MAX_ROWS = 100;
const inputsOf = (templates) =>
  Object.fromEntries(TEMPLATE_KEYS.map((n) => [n, Object.fromEntries(Object.entries(templates[n]).map(([id, c]) => [id, String(c)]))]));
const num = (v) => Math.max(0, parseInt(v, 10) || 0);

function TemplateEditor({ templates, home, onSave }) {
  const [draft, setDraft] = useState(() => inputsOf(templates));
  const [saved, setSaved] = useState(false);
  const set = (name, id, value) => {
    setSaved(false);
    setDraft((d) => ({ ...d, [name]: { ...d[name], [id]: value } }));
  };
  const save = (e) => {
    e.preventDefault();
    const next = Object.fromEntries(TEMPLATE_KEYS.map((n) => [n, cleanUnits(draft[n])]));
    onSave(next);
    setDraft(inputsOf(next));
    setSaved(true);
  };
  return (
    <form onSubmit={save}>
      <table className="vis" width="100%">
        <tbody>
          <tr>
            <th>Шаблон</th>
            {UNIT_LIST.map((u) => (
              <th key={u.id} style={{ textAlign: "center" }}>
                <img src={`/graphic/unit/unit_${u.id}.png`} title={u.name} alt={u.name} />
              </th>
            ))}
          </tr>
          {visibleTemplateKeys(templates).map((name) => (
            <tr key={name}>
              <td><b>{name}</b></td>
              {UNIT_LIST.map((u) => (
                <td key={u.id} style={{ textAlign: "center" }}>
                  <input type="text" style={{ width: 38 }} value={draft[name]?.[u.id] ?? ""}
                    onChange={(e) => set(name, u.id, e.target.value)} />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td className="grey">В деревне</td>
            {UNIT_LIST.map((u) => (
              <td key={u.id} className="grey" style={{ textAlign: "center" }}>{home[u.id] ?? 0}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p>
        <input type="submit" className="btn" value="Сохранить шаблоны" />{" "}
        {saved && <span className="grey">Сохранено.</span>}
      </p>
    </form>
  );
}

export function FarmAssistant({ village, villages, reports = [], home, onAttack, busy, go }) {
  const worldId = village.worldId;
  const now = useNowTick();
  const [templates, setTemplates] = useState(() => loadTemplates(worldId));
  const [settings, setSettings] = useState(() => loadSettings(worldId));
  const [hidden, setHidden] = useState(() => loadHidden(worldId));
  const [sending, setSending] = useState(null); // "<villageId><template>" while the command is on its way
  // "<from>:<to>" -> {name, after}: the template just sent, shown until its command is on its way or reported
  // (`after`: the newest report id at sending; report ids only grow, so no clocks need to agree)
  const [sent, setSent] = useState({});
  const [revision, setRevision] = useState(0); // bumped when the server's copy replaced ours, to rebuild the editor
  useEffect(
    () =>
      onFarmSynced(() => {
        setTemplates(loadTemplates(worldId));
        setSettings(loadSettings(worldId));
        setHidden(loadHidden(worldId));
        setRevision((r) => r + 1);
      }),
    [worldId]
  );

  const targets = useMemo(() => farmTargets(village, villages, settings, hidden), [village, villages, settings, hidden]);
  const history = useMemo(() => lastReports(reports), [reports]);
  // attacks of this village that are still on their way, by target: the earliest arrival
  const enRoute = useMemo(() => {
    const out = new Map();
    for (const m of village.outgoingMovements ?? []) {
      if (m.type !== "ATTACKING" || m.targetVillageId == null) continue;
      const cur = out.get(m.targetVillageId);
      if (!cur || new Date(m.arrivesAt) < new Date(cur)) out.set(m.targetVillageId, m.arrivesAt);
    }
    return out;
  }, [village]);
  // the newest of the player's reports about each village (by id)
  const reportedId = useMemo(() => {
    const out = new Map();
    for (const r of reports) {
      if (!isBattle(r) || r.defenderView || r.defenderVillageId == null) continue;
      out.set(r.defenderVillageId, Math.max(out.get(r.defenderVillageId) ?? 0, r.id ?? 0));
    }
    return out;
  }, [reports]);

  const changeSettings = (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(worldId, next);
  };
  const setHiddenIds = (ids) => {
    setHidden(ids);
    saveHidden(worldId, ids);
  };
  const saveAll = (next) => {
    setTemplates(next);
    saveTemplates(worldId, next);
  };

  const farm = async (target, name) => {
    const after = reports.reduce((m, r) => Math.max(m, r.id ?? 0), 0);
    setSending(target.id + name);
    const ok = await onAttack(target.id, toBackendUnits(templates[name]));
    setSending(null);
    if (ok) {
      pushRecent(worldId, target.id, true);
      setSent((s) => ({ ...s, [village.id + ":" + target.id]: { name, after } }));
    }
  };

  const shown = targets.slice(0, MAX_ROWS);
  // only the templates that have troops get a button in the list
  const inUse = TEMPLATE_KEYS.filter((name) => Object.keys(templates[name]).length > 0);
  return (
    <>
      <h3>Помощник фарма</h3>
      <p>
        Создавайте готовые отряды (новый шаблон появится, когда в предыдущем будут указаны войска) и отправляйте их в деревни одним нажатием. Деревни варваров показаны начиная с ближайших; рядом указаны результаты последней атаки. Добавьте дворянина в шаблон, чтобы захватить деревню.
      </p>
      <TemplateEditor key={revision} templates={templates} home={home} onSave={saveAll} />

      <table className="vis" width="100%">
        <tbody>
          <tr>
            <td>
              Расстояние до{" "}
              <input type="text" style={{ width: 36 }} value={settings.maxDistance || ""}
                onChange={(e) => changeSettings({ maxDistance: num(e.target.value) })} /> полей
            </td>
            <td>
              Очки{" "}
              <input type="text" style={{ width: 46 }} value={settings.minPoints || ""} placeholder="мин."
                onChange={(e) => changeSettings({ minPoints: num(e.target.value) })} />
              {" - "}
              <input type="text" style={{ width: 46 }} value={settings.maxPoints || ""} placeholder="макс."
                onChange={(e) => changeSettings({ maxPoints: num(e.target.value) })} />
            </td>
            <td>
              <label>
                <input type="checkbox" checked={settings.npc} onChange={(e) => changeSettings({ npc: e.target.checked })} />
                {" "}Включая деревни компьютерных игроков
              </label>
            </td>
            <td>
              {hidden.length > 0 && (
                <a href="#" onClick={(e) => { e.preventDefault(); setHiddenIds([]); }}>
                  Показать скрытые деревни ({hidden.length})
                </a>
              )}
            </td>
          </tr>
        </tbody>
      </table>

      <table id="plunder_list" className="vis" width="100%">
        <tbody>
          <tr>
            <th />
            <th>Последняя атака</th>
            <th>Добыча</th>
            <th title="Ресурсы по последнему отчёту разведки за вычетом содержимого тайника">Ресурсы</th>
            <th>Стена</th>
            <th>Деревня</th>
            <th>Очки</th>
            <th>Расстояние</th>
            <th>Отправить</th>
            <th />
          </tr>
          {shown.map((t) => {
            const h = history.get(t.id);
            const battle = h?.battle;
            const loot = plunderable(h);
            const arrives = enRoute.get(t.id);
            const mark = sent[village.id + ":" + t.id];
            const justSent = mark && !arrives && !((reportedId.get(t.id) ?? 0) > mark.after);
            return (
              <tr key={t.id}>
                <td>
                  {battle ? (
                    <a href={hashOf("report:all:" + battle.report.id)} onClick={(e) => go(e, "report:all:" + battle.report.id)}>
                      <img src={`/graphic/dots/${reportDot(battle.report)}.png`} alt="" />
                    </a>
                  ) : (
                    <img src="/graphic/dots/grey.png" alt="" title="Отчётов пока нет" />
                  )}
                </td>
                <td className="nowrap">{battle ? ago(battle.report.occurredAt, now) : h?.spy ? "разведка" : "-"}</td>
                <td className="nowrap">
                  {battle && (
                    <>
                      <img src={`/graphic/max_loot/${battle.full ? 1 : 0}.png`} alt=""
                        title={battle.full ? "Полная добыча" : "Частичная добыча"} /> {battle.loot}
                    </>
                  )}
                </td>
                <td className="nowrap">
                  {loot && (
                    <span className={loot.stale ? "grey" : undefined}
                      title={`Разведано ${ago(loot.at, now)}${loot.hideKnown ? ", содержимое тайника вычтено" : " (содержимое тайника неизвестно)"}${loot.stale ? "; после разведки была атака, ресурсов могло остаться меньше" : ""}`}>
                      {[["wood", loot.wood], ["stone", loot.clay], ["iron", loot.iron]].map(([k, n]) => (
                        <span key={k} style={{ marginRight: 4 }}><span className={`icon header ${k}`} /> {n}</span>
                      ))}
                    </span>
                  )}
                </td>
                <td>{h?.wall ?? "?"}</td>
                <td className="nowrap">
                  <a href={hashOf("info_village:" + t.id)} onClick={(e) => go(e, "info_village:" + t.id)}>{t.name} ({t.x}|{t.y})</a>
                  {t.ownerNpc && <span className="grey"> {t.ownerName}</span>}
                </td>
                <td>{t.points}</td>
                <td>{t.distance.toFixed(1)}</td>
                <td className="nowrap">
                  {inUse.length === 0 && <span className="grey">Сначала создайте шаблон выше</span>}
                  {inUse.map((name) => {
                    const problem = templateProblem(templates[name], home);
                    const secs = problem ? null : travelSeconds(village, t, Object.keys(templates[name]), village.travelSpeed);
                    return (
                      <input key={name} type="button" className="btn" value={name}
                        style={{ marginRight: 3, opacity: problem ? 0.4 : 1 }}
                        disabled={!!problem || busy || sending != null}
                        title={problem ?? `Отправить шаблон «${name}»: прибытие через ${fmtDuration(secs * 1000)}`}
                        onClick={() => farm(t, name)} />
                    );
                  })}
                  {justSent && <span className="grey"> отправлено ({mark.name})</span>}
                  {arrives && (
                    <span title="Атака уже в пути">
                      {" "}<img src="/graphic/command/attack.png" alt="" /> <Timer target={arrives} />
                    </span>
                  )}
                </td>
                <td className="nowrap">
                  <a href={hashOf("place:" + t.id)} title="Отдать приказ на площади" onClick={(e) => go(e, "place:" + t.id)}>Площадь</a>
                  {" "}
                  <a href="#" title="Скрыть эту деревню" onClick={(e) => { e.preventDefault(); setHiddenIds([...hidden, t.id]); }}>
                    <img src="/graphic/delete_small.png" alt="Скрыть" />
                  </a>
                </td>
              </tr>
            );
          })}
          {shown.length === 0 && (
            <tr><td colSpan={10}>Нет деревень, соответствующих фильтрам.</td></tr>
          )}
        </tbody>
      </table>
      {targets.length > MAX_ROWS && (
        <p className="grey">Showing the nearest {MAX_ROWS} of {targets.length} villages; narrow the distance to see the rest.</p>
      )}
    </>
  );
}
