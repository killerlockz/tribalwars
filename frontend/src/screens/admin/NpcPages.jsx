import { useEffect, useState } from "react";
import { api } from "../../api";
import { Btn, Card, Chip, Empty, ErrorNote, Loading, NavLink, PageHead, useToast } from "./kit.jsx";
import { fmtDate, fmtInt, plural, useLoad } from "./util.jsx";

const A = api.admin;
const DIFFICULTY_TEXT = {
  off: "NPC строят, но никогда не атакуют.",
  passive: "Живой игровой мир: набеги на варварские деревни и других NPC.",
  normal: "Разведывают цели перед атакой, замечают и уклоняются от нападений, захватывают варварские деревни.",
  hard: "Фармят варварские деревни, отвечают на нападения, просят помощи у соплеменников, захватывают деревни NPC и игроков (кроме последней деревни игрока).",
  brutal: "Действуют быстро и точно, отправляют скоординированные волны атак и могут захватить последнюю деревню игрока.",
};
const KIND_LABEL = { CONQUEST: "Захват", BATTLE: "Сражение", RAID: "Набег", SCOUT: "Разведка", NOBLE: "Атака дворянином", DODGE: "Уклонение", SUPPORT: "Поддержка", TRADE: "Торговля", MARKET: "Рынок", ALARM: "Тревога", WAR: "Война", SAVING: "Накопление ресурсов" };
const DIFFICULTY_LABEL = { off: "Отключена", passive: "Пассивная", normal: "Обычная", hard: "Сложная", brutal: "Безжалостная" };
const ARCHETYPE_LABEL = { FARMER: "Фермер", RAIDER: "Налётчик", TURTLE: "Оборонительный", CONQUEROR: "Завоеватель", TRADER: "Торговец", BALANCED: "Сбалансированный" };
const KIND_TONE = { CONQUEST: "bad", BATTLE: "neutral", RAID: "npc", SCOUT: "neutral", NOBLE: "admin", DODGE: "neutral", SUPPORT: "neutral", TRADE: "neutral", MARKET: "neutral", ALARM: "bad", WAR: "bad", SAVING: "neutral" };

/* ИИ неигровых персонажей мира: сложность, архетипы NPC и журнал действий. */
export function NpcAi({ world, go }) {
  const toast = useToast();
  const npcs = useLoad(() => A.worldNpcs(world.id), [world.id]);
  const [kind, setKind] = useState("");
  const [who, setWho] = useState("");
  const log = useLoad(() => A.npcLog(world.id, { kind, npc: who, limit: 100 }), [world.id, kind, who]);
  const [edits, setEdits] = useState({}); // accountId -> { archetype, skill }
  const [busy, setBusy] = useState(null);

  // the log and the list follow the game while the page is open
  const reloadLog = log.reload, reloadNpcs = npcs.reload;
  useEffect(() => {
    const id = setInterval(() => { reloadLog?.(); reloadNpcs?.(); }, 5000);
    return () => clearInterval(id);
  }, [reloadLog, reloadNpcs]);

  const save = async (row) => {
    const e = edits[row.accountId];
    if (!e) return;
    setBusy(row.accountId);
    try {
      await A.updateNpcProfile(row.accountId, { archetype: e.archetype ?? row.archetype, skill: e.skill ?? row.skill });
      toast?.(`${row.name} обновлён.`);
      setEdits((x) => { const n = { ...x }; delete n[row.accountId]; return n; });
      await npcs.reload();
    } catch (err) {
      toast?.(err.message || String(err), "bad");
    } finally {
      setBusy(null);
    }
  };

  if (npcs.error) return <ErrorNote>{npcs.error}</ErrorNote>;
  if (!npcs.data) return <Loading />;
  const { difficulty, archetypes, npcs: rows } = npcs.data;
  const kinds = Object.keys(log.data?.counts ?? {});
  return (
    <>
      <PageHead title="ИИ неигровых персонажей" sub={`Поведение NPC-игроков мира ${world.name} и история их действий.`} />
      <Card title={`Сложность: ${DIFFICULTY_LABEL[difficulty] ?? difficulty}`} sub={DIFFICULTY_TEXT[difficulty]}
        actions={<NavLink go={go} to={"w/" + world.id}>Изменить в настройках мира</NavLink>}>
        <p className="dim">Сложность и правила захвата задаются в настройках мира (раздел «NPC»). У каждого NPC есть архетип (роль) и уровень навыка, влияющий на сложность.</p>
      </Card>
      <Card title={plural(rows.length, "NPC-игрок")} flush>
        {rows.length ? (
          <table className="tbl">
            <thead>
              <tr><th>Имя</th><th>Архетип</th><th>Навык</th><th>Деревни</th><th>Ритм</th><th>Враждебность к</th><th>Последнее действие</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const e = edits[r.accountId] ?? {};
                const dirty = e.archetype != null || e.skill != null;
                return (
                  <tr key={r.accountId}>
                    <td><strong>{r.name}</strong><Chip tone="npc">NPC</Chip></td>
                    <td>
                      <select className="inp" value={e.archetype ?? r.archetype} onChange={(ev) => setEdits({ ...edits, [r.accountId]: { ...e, archetype: ev.target.value } })}>
                        {archetypes.map((a) => <option key={a.name} value={a.name}>{ARCHETYPE_LABEL[a.name] ?? a.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <input className="inp" type="number" min="0" max="100" style={{ width: 72 }} value={e.skill ?? r.skill}
                        onChange={(ev) => setEdits({ ...edits, [r.accountId]: { ...e, skill: Math.max(0, Math.min(100, Number(ev.target.value) || 0)) } })} />
                    </td>
                    <td>{fmtInt(r.villages)}</td>
                    <td className="dim">{r.rhythm ?? "-"}</td>
                    <td className="dim">{r.hostility || "-"}</td>
                    <td className="dim">{r.lastMessage ? `${r.lastKind}: ${r.lastMessage}` : "-"}</td>
                    <td className="acts">
                      <Btn size="sm" busy={busy === r.accountId} disabled={!dirty} onClick={() => save(r)}>Сохранить</Btn>{" "}
                      <Btn size="sm" onClick={() => setWho(String(who) === String(r.accountId) ? "" : String(r.accountId))}>{String(who) === String(r.accountId) ? "Все" : "Журнал"}</Btn>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <Empty title="NPC-игроков пока нет">Создайте NPC-игроков на странице управления NPC.</Empty>
        )}
      </Card>
      <Card title="Активность" sub="Последние 100 действий (в журнале хранится до 1500 последних записей мира)"
        actions={
          <select className="inp" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Все типы</option>
            {kinds.map((k) => <option key={k} value={k}>{k} ({fmtInt(log.data.counts[k])})</option>)}
          </select>
        } flush>
        {log.data?.entries?.length ? (
          <table className="tbl">
            <thead>
              <tr><th>Время</th><th>NPC</th><th>Тип</th><th>Описание</th></tr>
            </thead>
            <tbody>
              {log.data.entries.map((e) => (
                <tr key={e.id}>
                  <td className="dim nowrap">{fmtDate(e.at)}</td>
                  <td>{e.npc}</td>
                  <td><Chip tone={KIND_TONE[e.kind] ?? "neutral"}>{KIND_LABEL[e.kind] ?? e.kind}</Chip></td>
                  <td>{e.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="Пока пусто">Действия NPC будут появляться здесь по мере выполнения.</Empty>
        )}
      </Card>
    </>
  );
}
