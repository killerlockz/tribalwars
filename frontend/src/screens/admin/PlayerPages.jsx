// A player's reports, mail and achievements in one world, and the announcement mail to every player of a world.
import { useState } from "react";
import { api } from "../../api";
import { TYPE_TO_ID, UNIT_BY_ID } from "../../lib/military";
import { Btn, Card, Chip, ConfirmDialog, Empty, ErrorNote, Field, Loading, Modal, Notice, PageHead, Tabs, useToast } from "./kit.jsx";
import { fmtDate, plural, useLoad } from "./util.jsx";

const A = api.admin;

const MOVEMENT_LABELS = { ATTACK: "Атака", SUPPORT: "Поддержка", RETURN: "Возвращение" };

function Reports({ world, data, reload }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(null); // [ids] or "all"
  const del = async () => {
    try {
      const r = await A.deletePlayerReports(world.id, data.accountId, confirm === "all" ? [] : confirm);
      toast(`Удалено: ${plural(r.deleted, "report")}.`);
      setConfirm(null);
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  return (
    <Card flush title="Отчёты" sub={plural(data.reports.length, "report")} actions={data.reports.length ? <Btn size="sm" variant="danger-ghost" icon="trash" onClick={() => setConfirm("all")}>Удалить все</Btn> : null}>
      {data.reports.length ? (
        <table className="tbl">
          <thead>
            <tr><th>Когда</th><th>Тип</th><th>Атакующий</th><th>Защитник</th><th /></tr>
          </thead>
          <tbody>
            {data.reports.map((r) => (
              <tr key={r.id}>
                <td className="dim">{fmtDate(r.at)}</td>
                <td>{r.category}{r.defenderView ? <Chip>защитник</Chip> : null}{r.outcome ? <Chip tone={r.outcome === "ATTACKER_WIN" ? "ok" : "bad"}>{r.outcome === "ATTACKER_WIN" ? "победа" : "поражение"}</Chip> : null}</td>
                <td>{r.attacker}</td>
                <td>{r.defender}</td>
                <td className="acts"><Btn size="sm" variant="danger-ghost" icon="trash" onClick={() => setConfirm([r.id])}>Удалить</Btn></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty title="Нет отчётов" />
      )}
      {confirm ? (
        <ConfirmDialog title={confirm === "all" ? "Удалить все отчёты?" : "Удалить этот отчёт?"} danger confirmLabel="Удалить" onCancel={() => setConfirm(null)} onConfirm={del}>
          {confirm === "all" ? `Все отчёты игрока ${data.name} в мире ${world.name} (${data.reports.length}) будут удалены.` : "Отчёт будет удалён у этого игрока."}
        </ConfirmDialog>
      ) : null}
    </Card>
  );
}

function Mail({ world, data, reload }) {
  const toast = useToast();
  const [open, setOpen] = useState(null); // thread row
  const [messages, setMessages] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const show = async (t) => {
    setOpen(t);
    setMessages(null);
    try {
      setMessages(await A.playerMail(world.id, data.accountId, t.id));
    } catch (e) {
      toast(e.message, "bad");
      setOpen(null);
    }
  };
  const del = async () => {
    try {
      await A.deletePlayerMail(world.id, data.accountId, confirm.id);
      toast("Диалог удалён.");
      setConfirm(null);
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  return (
    <Card flush title="Почта" sub={plural(data.mail.length, "диалог")}>
      {data.mail.length ? (
        <table className="tbl">
          <thead>
            <tr><th>Тема</th><th>С кем</th><th className="num">Сообщений</th><th>Последнее</th><th /></tr>
          </thead>
          <tbody>
            {data.mail.map((t) => (
              <tr key={t.id}>
                <td><a href="#" onClick={(e) => { e.preventDefault(); show(t); }}>{t.subject}</a>{t.mass ? <Chip>рассылка</Chip> : null}</td>
                <td className="dim">{t.participants.filter((n) => n !== data.name).join(", ")}</td>
                <td className="num">{t.messages}</td>
                <td className="dim">{fmtDate(t.lastAt)}</td>
                <td className="acts"><Btn size="sm" variant="danger-ghost" icon="trash" onClick={() => setConfirm(t)}>Удалить</Btn></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty title="Нет сообщений" />
      )}
      {open ? (
        <Modal title={open.subject} onClose={() => setOpen(null)} width={720} footer={<Btn onClick={() => setOpen(null)}>Закрыть</Btn>}>
          {!messages ? <Loading /> : messages.map((m) => (
            <div key={m.id} style={{ marginBottom: 12 }}>
              <div className="dim"><strong>{m.author}</strong> · {fmtDate(m.at)}</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
            </div>
          ))}
        </Modal>
      ) : null}
      {confirm ? (
        <ConfirmDialog title="Удалить этот диалог?" danger confirmLabel="Удалить" onCancel={() => setConfirm(null)} onConfirm={del}>
          Из диалога «{confirm.subject}» будет удалена копия игрока {data.name}. У остальных участников копии сохранятся.
        </ConfirmDialog>
      ) : null}
    </Card>
  );
}

function Achievements({ world, data, reload }) {
  const toast = useToast();
  const set = async (a, level) => {
    try {
      await A.setPlayerAchievement(world.id, data.accountId, a.key, level);
      toast(`${a.name}: уровень ${level}.`);
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  const rows = data.achievements.filter((a) => a.available);
  return (
    <Card flush title="Достижения" sub="Изменение уровня меняет связанный с ним счётчик, поэтому также обновятся достижения, использующие тот же счётчик.">
      <table className="tbl">
        <thead>
          <tr><th>Достижение</th><th className="num">Значение</th><th>Уровень</th></tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.key}>
              <td><strong>{a.name}</strong><div className="dim">{a.description}</div></td>
              <td className="num">{a.value}</td>
              <td>
                <select className="inp" value={a.level} disabled={!a.editable} title={a.editable ? undefined : "Рассчитывается игрой автоматически (очки, рейтинг, цели, стаж и дни в племени)."} aria-label={"Уровень достижения «" + a.name + "»"} onChange={(e) => set(a, Number(e.target.value))}>
                  {Array.from({ length: a.maxLevel + 1 }, (_, l) => <option key={l} value={l}>{l === 0 ? "нет" : `${l} / ${a.maxLevel}`}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export function PlayerData({ world, accountId, go }) {
  const { data, error, reload } = useLoad(() => A.playerData(world.id, accountId), [world.id, accountId]);
  const [tab, setTab] = useState("reports");
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const back = { href: `#admin/w/${world.id}/players`, label: "Игроки", onClick: (e) => { e.preventDefault(); go(`w/${world.id}/players`); } };
  return (
    <>
      <PageHead title={data.name} sub={`Отчёты, почта и достижения в мире ${world.name}.`} back={back} />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "reports", label: "Отчёты", badge: data.reports.length || null },
          { value: "mail", label: "Почта", badge: data.mail.length || null },
          { value: "achievements", label: "Достижения" },
        ]}
      />
      {tab === "reports" ? <Reports world={world} data={data} reload={reload} /> : tab === "mail" ? <Mail world={world} data={data} reload={reload} /> : <Achievements world={world} data={data} reload={reload} />}
    </>
  );
}

export function WorldMail({ world }) {
  const toast = useToast();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const send = async () => {
    setBusy(true);
    try {
      const r = await A.mailAll(world.id, { subject, body });
      setSent(r.recipients);
      setSubject("");
      setBody("");
      toast(`Письмо отправлено: ${plural(r.recipients, "player")}.`);
    } catch (e) {
      toast(e.message, "bad");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHead title="Отправить письмо всем игрокам" sub={`Одно массовое сообщение всем реальным игрокам мира ${world.name} (NPC не читают почту). Сообщение будет отправлено от имени вашей учётной записи.`} />
      {sent != null ? <Notice tone="ok">Последнее сообщение отправлено: {plural(sent, "player")}.</Notice> : null}
      <Card>
        <div className="stack">
        <Field label="Тема" htmlFor="mail_subject">
          <input id="mail_subject" className="inp" type="text" maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </Field>
        <Field label="Сообщение" hint="Поддерживается BBCode, как и в игровой почте." htmlFor="mail_body">
          <textarea id="mail_body" className="inp" rows={10} style={{ height: "auto", padding: "8px 11px", resize: "vertical" }} maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <div><Btn variant="primary" icon="mail" busy={busy} disabled={!subject.trim() || !body.trim()} onClick={send}>Отправить всем</Btn></div>
        </div>
      </Card>
    </>
  );
}

// ---- Troop movements of a world -------------------------------------------------------------------------------
export function WorldMovements({ world }) {
  const { data, error, reload } = useLoad(() => A.movements(world.id), [world.id]);
  const toast = useToast();
  const [q, setQ] = useState("");
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const needle = q.trim().toLowerCase();
  const rows = needle
    ? data.filter((m) => [m.origin, m.originOwner, m.target, m.targetOwner, m.type].some((x) => String(x ?? "").toLowerCase().includes(needle)))
    : data;
  const recall = async (m) => {
    try {
      await A.recallMovement(m.id);
      toast(m.type === "RETURN" ? "Войска уже вернулись домой." : "Войска развернуты.");
      reload();
    } catch (err) {
      toast(err.message, "bad");
    }
  };
  return (
    <>
      <PageHead title="Передвижение войск" sub={`Команды в пути в мире ${world.name}, сначала ближайшие к прибытию (не более 1000).`}
        actions={<Btn icon="refresh" onClick={reload}>Обновить</Btn>} />
      <Card flush actions={<input className="inp" placeholder="Фильтр по деревне, игроку или типу" value={q} onChange={(e) => setQ(e.target.value)} />}>
        {rows.length ? (
          <table className="tbl">
            <thead>
              <tr><th>Тип</th><th>Откуда</th><th>Куда</th><th>Войска</th><th>Прибытие</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td><Chip tone={m.type === "ATTACK" ? "bad" : m.type === "SUPPORT" ? "info" : "neutral"}>{MOVEMENT_LABELS[m.type] ?? m.type}</Chip></td>
                  <td>{m.origin}<div className="dim">{m.originOwner ?? "варварская деревня"}</div></td>
                  <td>{m.target}<div className="dim">{m.targetOwner ?? "варварская деревня"}</div></td>
                  <td className="dim">{Object.entries(m.units).map(([k, n]) => `${n} ${UNIT_BY_ID[TYPE_TO_ID[k]]?.name ?? k}`).join(", ")}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{fmtDate(m.arrivesAt)}</td>
                  <td className="acts">
                    <Btn size="sm" onClick={() => recall(m)}>{m.type === "RETURN" ? "Прибыть сейчас" : "Развернуть"}</Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="Нет войск в пути">{needle ? "По заданному фильтру ничего не найдено." : "В этом мире сейчас никто не перемещает войска."}</Empty>
        )}
      </Card>
    </>
  );
}
