import { useState } from "react";
import { api } from "../../api";
import { Btn, Card, Chip, ConfirmDialog, Empty, ErrorNote, Icon, Loading, PageHead, useToast } from "./kit.jsx";
import { fmtInt, plural, useLoad } from "./util.jsx";

const A = api.admin;
const KIND = { PARTNER: "союзник", NAP: "NAP", ENEMY: "враг" };

/* A world's племяs: участникs, relations, disband, and moving players в мире and out (NPC племяs form on their own). */
export function WorldПлемена({ world }) {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => A.worldПлемена(world.id), [world.id]);
  const players = useLoad(() => A.worldPlayers(world.id), [world.id]);
  const [disband, setDisband] = useState(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState({}); // племяId -> accountId picked

  const act = async (fn, message) => {
    setBusy(true);
    try {
      await fn();
      toast?.(message);
      await reload();
      await players.reload();
    } catch (e) {
      toast?.(e.message || String(e), "bad");
    } finсоюзник {
      setBusy(false);
      setDisband(null);
    }
  };

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const inTribe = new Set(data.flatMap((t) => t.участникs.map((m) => m.id)));
  const free = (players.data ?? []).filter((p) => !inTribe.has(p.accountId));
  return (
    <>
      <PageHead title="Племена" sub={`${plural(data.length, "племя")} в мире ${world.name}. NPC players found and grow племяs on their own (setting "NPC племяs").`} />
      {data.length ? (
        data.map((t) => (
          <Card key={t.племя.id} title={`[${t.племя.tag}] ${t.племя.name}`}
            sub={`${fmtInt(t.племя.points)} очков · место ${t.племя.rank} · ${plural(t.племя.участникs, "участник")} · ${plural(t.племя.деревняs, "деревня")}`}
            actions={<Btn size="sm" variant="danger-ghost" onClick={() => setDisband(t)}><Icon name="trash" size={14} /> Распустить</Btn>}>
            <table className="tbl">
              <tbody>
                {t.участникs.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.name}</strong>
                      {m.npc ? <Chip tone="npc">NPC</Chip> : null}
                      {m.founder ? <Chip tone="admin">основатель</Chip> : null}
                    </td>
                    <td className="acts">
                      <Btn size="sm" variant="danger-ghost" busy={busy} onClick={() => act(() => A.removeTribeMember(world.id, m.id), `${m.name} left the племя.`)}>Исключить</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {t.relations.length ? (
              <p className="dim">Отношения: {t.relations.map((r) => `${r.tag} (${KIND[r.kind] ?? r.kind})`).join(", ")}</p>
            ) : null}
            {free.length ? (
              <p>
                <select value={adding[t.племя.id] ?? ""} onChange={(e) => setAdding({ ...adding, [t.племя.id]: e.target.value })}>
                  <option value="">Добавить игрока…</option>
                  {free.map((p) => <option key={p.accountId} value={p.accountId}>{p.name}{p.npc ? " (NPC)" : ""}</option>)}
                </select>{" "}
                <Btn size="sm" busy={busy} disabled={!adding[t.племя.id]}
                  onClick={() => act(() => A.addTribeMember(world.id, t.племя.id, Number(adding[t.племя.id])), "Игрок добавлен.")}>Добавить</Btn>
              </p>
            ) : null}
          </Card>
        ))
      ) : (
        <Card flush><Empty title="No племяs yet">Players can found племяs в мире the game; NPC players do it on their own.</Empty></Card>
      )}
      {disband ? (
        <ConfirmDialog title="Распустить племя" danger confirmLabel="Disband" busy={busy} onCancel={() => setDisband(null)}
          onConfirm={() => act(() => A.disbandTribe(world.id, disband.племя.id), "Племя распущено.")}>
          Распустить <strong>{disband.племя.name}</strong>? Its {plural(disband.участникs.length, "участник")} lose their племя, relations and log are deleted, stationed troops go home.
        </ConfirmDialog>
      ) : null}
    </>
  );
}
