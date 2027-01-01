import { useState } from "react";
import { api } from "../../api";
import { Btn, Card, Chip, ConfirmDialog, Empty, ErrorNote, Field, Loading, NavLink, Notice, PageHead, useToast } from "./kit.jsx";
import { fmtBytes, fmtDate, fmtInt, fmtUptime, plural, toNum, useLoad } from "./util.jsx";
import { SettingsGroups, initialValues } from "./SettingsForm.jsx";
import { VictorySettings, defaultVictoryValue } from "./VictorySettings.jsx";

const A = api.admin;

function Stat({ label, value, sub, tone }) {
  return (
    <div className={"stat" + (tone ? " " + tone : "")}>
      <span className="stat-l">{label}</span>
      <strong>{value}</strong>
      {sub ? <span className="stat-s">{sub}</span> : null}
    </div>
  );
}

function KV({ rows }) {
  return (
    <dl className="kv">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---- Admin log --------------------------------------------------------------------------------------------------
export function AdminLog() {
  const { data, error, reload } = useLoad(() => A.adminLog(), []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Журнал администратора" sub="Последние 300 изменений в панели администратора, начиная с самых новых." actions={<Btn icon="refresh" onClick={reload}>Обновить</Btn>} />
      <Card flush>
        {data.length ? (
          <table className="tbl">
            <thead>
              <tr><th>Время</th><th>Администратор</th><th>Действие</th><th className="num">Результат</th></tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{fmtDate(e.at)}</td>
                  <td>{e.adminName}</td>
                  <td className="mono">{e.method} {e.path.replace(/^\/api\/admin/, "")}</td>
                  <td className="num"><Chip tone={e.status < 400 ? "ok" : "bad"}>{e.status}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="Пока пусто">Изменения в панели администратора будут отображаться здесь.</Empty>
        )}
      </Card>
    </>
  );
}

// ---- Health -------------------------------------------------------------------------------------------------------
const LOG_LEVEL_LABELS = { ERROR: "Ошибка", WARN: "Предупреждение", INFO: "Информация", DEBUG: "Отладка", TRACE: "Трассировка" };

function TickStat({ label, t }) {
  if (!t?.samples) return <Stat label={label} value="-" sub="тики ещё не выполнялись" />;
  return (
    <Stat label={label} value={`${fmtInt(t.avgMs)} мс`} tone={t.slow ? "bad" : ""}
      sub={`среднее за ${t.samples} тиков · последний: ${fmtInt(t.lastMs)} мс · максимум: ${fmtInt(t.maxMs)} мс · медленных: ${t.slow} (свыше ${fmtInt(t.slowMs)} мс)`} />
  );
}

export function Health() {
  const { data, error, reload } = useLoad(() => A.health(), []);
  const toast = useToast();
  const clear = async () => {
    try {
      await A.clearHealthLogs();
      reload();
    } catch (err) {
      toast(err.message, "bad");
    }
  };
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const logs = data.logs ?? [];
  const errors = logs.filter((l) => l.level === "ERROR").length;
  return (
    <>
      <PageHead title="Состояние сервера" sub="Время игровых тиков и последние предупреждения с момента запуска сервера (хранятся только в памяти)."
        actions={<Btn icon="refresh" onClick={reload}>Обновить</Btn>} />
      <div className="stats">
        <TickStat label="Игровой тик" t={data.gameTick} />
        <TickStat label="Тик NPC" t={data.npcTick} />
        <Stat label="Память" value={fmtBytes(data.memoryUsedBytes)} sub={`из ${fmtBytes(data.memoryMaxBytes)} доступной памяти`} />
        <Stat label="Ошибки" value={fmtInt(errors)} sub={plural(logs.length - errors, "предупреждение")} tone={errors ? "bad" : ""} />
      </div>
      <Card title="Последние предупреждения и ошибки" sub={`Сначала новые записи. Всего: ${logs.length}.`} flush
        actions={logs.length ? <Btn size="sm" icon="trash" onClick={clear}>Очистить</Btn> : null}>
        {logs.length ? (
          <table className="tbl">
            <thead>
              <tr><th>Время</th><th>Уровень</th><th>Источник</th><th>Сообщение</th></tr>
            </thead>
            <tbody>
              {logs.map((l, i) => (
                <tr key={i}>
                  <td style={{ whiteSpace: "nowrap" }}>{fmtDate(l.at)}</td>
                  <td><Chip tone={l.level === "ERROR" ? "bad" : "warn"}>{LOG_LEVEL_LABELS[l.level] ?? l.level}</Chip></td>
                  <td>{l.logger}</td>
                  <td className="log-msg">{l.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="Записей нет">С момента запуска сервера предупреждений и ошибок не было.</Empty>
        )}
      </Card>
    </>
  );
}

// New accounts on/off for the whole server (the very first account can always register).
function RegistrationSwitch() {
  const { data, reload } = useLoad(() => A.serverSettings(), []);
  const toast = useToast();
  if (!data) return null;
  const toggle = async (e) => {
    try {
      await A.saveServerSettings({ registrationOpen: e.target.checked });
      reload();
    } catch (err) {
      toast(err.message, "bad");
    }
  };
  return (
    <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 12 }}>
      <input type="checkbox" checked={data.registrationOpen} onChange={toggle} />
      Разрешить регистрацию новых аккаунтов
    </label>
  );
}

// ---- Dashboard ------------------------------------------------------------------------------------------------
export function Dashboard({ worlds, go }) {
  const { data, error, reload } = useLoad(() => A.dashboard(), []);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const [restoring, setRestoring] = useState(null);
  const restore = async () => {
    setBusy(true);
    try {
      const b = await A.restoreBackup(restoring);
      toast(`Восстановление запланировано. Текущее состояние сохранено в резервную копию ${b.name}. Для завершения перезапустите сервер.`);
      setRestoring(null);
      reload();
    } catch (err) {
      toast(err.message, "bad");
    } finally {
      setBusy(false);
    }
  };
  const cancelRestore = async () => {
    try {
      await A.cancelRestore();
      reload();
    } catch (err) {
      toast(err.message, "bad");
    }
  };

  const backup = async () => {
    setBusy(true);
    try {
      const b = await A.backup();
      toast(`Резервная копия создана: ${b.name} (${fmtBytes(b.sizeBytes)})`);
      reload();
    } catch (err) {
      toast(err.message, "bad");
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const v = data.villages ?? {};
  const totalVillages = (v.player ?? 0) + (v.npc ?? 0) + (v.barbarian ?? 0);
  const share = (n) => (totalVillages ? (n / totalVillages) * 100 : 0);
  const backups = [...(data.backups ?? [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  return (
    <>
      <PageHead
        title="Главная"
        sub="Текущее состояние работающего сервера."
        actions={<Btn icon="refresh" onClick={reload}>Обновить</Btn>}
      />
      <div className="stats">
        <Stat label="Учётные записи" value={fmtInt(data.accounts)} sub={`в том числе NPC: ${fmtInt(data.npcs)}`} />
        <Stat label="Миры" value={fmtInt(data.worlds)} sub={`Всего деревень: ${fmtInt(totalVillages)}`} />
        <Stat label="Строительство" value={fmtInt(data.queuedBuilds)} sub="сейчас в очереди" tone={data.queuedBuilds ? "accent" : ""} />
        <Stat label="Найм войск" value={fmtInt(data.queuedTrainings)} sub="сейчас в очереди" tone={data.queuedTrainings ? "accent" : ""} />
        <Stat label="Передвижение войск" value={fmtInt(data.movements)} sub="в пути" tone={data.movements ? "accent" : ""} />
      </div>

      <div className="cols2">
        <Card title="Деревни" sub={`${fmtInt(totalVillages)} во всех мирах`}>
          <div className="bar" role="img" aria-label="Владельцы деревень">
            <span className="seg-player" style={{ width: share(v.player ?? 0) + "%" }} />
            <span className="seg-npc" style={{ width: share(v.npc ?? 0) + "%" }} />
            <span className="seg-barb" style={{ width: share(v.barbarian ?? 0) + "%" }} />
          </div>
          <ul className="legend">
            <li><i className="seg-player" /> Деревни игроков <strong>{fmtInt(v.player)}</strong></li>
            <li><i className="seg-npc" /> Деревни NPC <strong>{fmtInt(v.npc)}</strong></li>
            <li><i className="seg-barb" /> Деревни варваров <strong>{fmtInt(v.barbarian)}</strong></li>
          </ul>
        </Card>
        <Card title="Сервер">
          <KV rows={[["Время работы", fmtUptime(data.uptimeSeconds)], ["Java", data.javaVersion ?? "-"], ["Размер базы данных", fmtBytes(data.dbSizeBytes)]]} />
          <RegistrationSwitch />
        </Card>
      </div>

      <Card title="Миры" flush actions={<Btn size="sm" icon="plus" onClick={() => go("create_world")}>Создать мир</Btn>}>
        <table className="tbl">
          <thead>
            <tr>
              <th>Мир</th>
              <th className="num">Скорость</th>
              <th className="num">Игроки</th>
              <th className="num">Деревни</th>
              <th className="num">Варвары</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {worlds.map((w) => (
              <tr key={w.id}>
                <td><NavLink go={go} to={"w/" + w.id} className="strong-link">{w.name}</NavLink></td>
                <td className="num">x{Number(w.speed)}</td>
                <td className="num">{fmtInt(w.players)}{w.npcs ? <span className="dim"> +{w.npcs} NPC</span> : null}</td>
                <td className="num">{fmtInt(w.villages)}</td>
                <td className="num">{fmtInt(w.barbarians)}</td>
                <td className="acts">
                  <NavLink go={go} to={`w/${w.id}/villages/create`} className="btn sm">Создать деревни</NavLink>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card
        title="Резервные копии"
        sub="Полные резервные копии сохранения на сервере. Восстановление заменяет сохранение при следующем запуске."
        flush
        actions={<Btn variant="primary" size="sm" icon="db" busy={busy} onClick={backup}>Создать копию</Btn>}
      >
        {data.pendingRestore ? (
          <Notice tone="warn">
            При перезапуске сервера будет восстановлена резервная копия <strong>{data.pendingRestore}</strong>. Все изменения,
            до этого момента будут потеряны. <Btn size="sm" onClick={cancelRestore}>Отменить восстановление</Btn>
          </Notice>
        ) : null}
        {backups.length ? (
          <table className="tbl">
            <thead>
              <tr>
                <th>Файл</th>
                <th className="num">Размер</th>
                <th>Создана</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {backups.map((b) => (
                <tr key={b.name}>
                  <td className="mono">{b.name}</td>
                  <td className="num">{fmtBytes(b.sizeBytes)}</td>
                  <td>{fmtDate(b.createdAt)}</td>
                  <td className="acts">
                    <Btn size="sm" onClick={() => A.downloadBackup(b.name).catch((err) => toast(err.message, "bad"))}>Скачать</Btn>
                    <Btn size="sm" onClick={() => setRestoring(b.name)}>Восстановить</Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="Резервных копий пока нет">Создайте копию перед выполнением потенциально рискованных действий.</Empty>
        )}
      </Card>
      {restoring ? (
        <ConfirmDialog title="Восстановление резервной копии" confirmLabel="Восстановить при следующем запуске" danger busy={busy}
          onCancel={() => setRestoring(null)} onConfirm={restore}>
          <p>
            Текущая база данных будет заменена резервной копией <strong>{restoring}</strong> при следующем запуске сервера. Текущее состояние
            сначала будет сохранено отдельно, чтобы при необходимости можно было вернуться назад. После этого перезапустите сервер.
          </p>
        </ConfirmDialog>
      ) : null}
    </>
  );
}

// ---- Accounts -------------------------------------------------------------------------------------------------
export function Accounts({ account }) {
  const { data, error, reload } = useLoad(() => A.accounts(), []);
  const toast = useToast();
  const [dlg, setDlg] = useState(null); // { kind: "password" | "delete", acc }
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");

  const run = async (fn, okText) => {
    setBusy(true);
    try {
      await fn();
      toast(okText);
      setDlg(null);
      setPassword("");
      reload();
    } catch (err) {
      toast(err.message, "bad");
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const f = q.trim().toLowerCase();
  const rows = f ? data.filter((a) => a.username.toLowerCase().includes(f)) : data;

  return (
    <>
      <PageHead title="Учётные записи" sub={`${plural(data.length, "account")} на сервере, включая NPC-игроков.`} />
      <Card
        flush
        title="Все учётные записи"
        actions={<input className="inp search" placeholder="Поиск учётных записей" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск учётных записей" />}
      >
        <table className="tbl">
          <thead>
            <tr>
              <th className="num">ID</th>
              <th>Учётная запись</th>
              <th>Миры</th>
              <th>Создана</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td className="num dim">{a.id}</td>
                <td>
                  <strong>{a.username}</strong>
                  {account && account.id === a.id ? <Chip tone="info">вы</Chip> : null}
                  {a.admin ? <Chip tone="admin">администратор</Chip> : null}
                  {a.npc ? <Chip tone="npc">NPC</Chip> : null}
                  {a.banned ? <Chip tone="bad">заблокирован</Chip> : null}
                </td>
                <td>
                  {(a.worlds ?? []).length ? (
                    <div className="tags">
                      {a.worlds.map((w) => (
                        <span className="tag" key={w.worldId}>{w.worldName} <b>{fmtInt(w.villages)}</b></span>
                      ))}
                    </div>
                  ) : (
                    <span className="dim">-</span>
                  )}
                </td>
                <td className="dim">{fmtDate(a.createdAt)}</td>
                <td className="acts">
                  {a.npc ? null : (
                    <Btn size="sm" icon="shield" onClick={() => run(() => A.setAdmin(a.id, !a.admin), a.admin ? `У ${a.username} отозваны права администратора.` : `${a.username} назначен администратором.`)}>
                      {a.admin ? "Снять права администратора" : "Сделать администратором"}
                    </Btn>
                  )}
                  {a.npc ? null : (
                    <Btn size="sm" icon="key" onClick={() => { setPassword(""); setDlg({ kind: "password", acc: a }); }}>Пароль</Btn>
                  )}
                  {a.npc || (account && account.id === a.id) ? null : (
                    <Btn size="sm" icon="lock" onClick={() => run(() => A.setBanned(a.id, !a.banned), a.banned ? `${a.username} снова может войти в игру.` : `${a.username} заблокирован, выполнен выход из игры.`)}>
                      {a.banned ? "Разблокировать" : "Заблокировать"}
                    </Btn>
                  )}
                  <Btn size="sm" variant="danger-ghost" icon="trash" onClick={() => setDlg({ kind: "delete", acc: a })} aria-label={"Удалить учётную запись " + a.username} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length ? <Empty title="Учётные записи не найдены" /> : null}
      </Card>

      {dlg?.kind === "delete" ? (
        <ConfirmDialog
          title={`Удалить учётную запись «${dlg.acc.username}»?`}
          danger
          confirmLabel="Удалить учётную запись"
          busy={busy}
          onCancel={() => setDlg(null)}
          onConfirm={() => run(() => A.deleteAccount(dlg.acc.id), `Учётная запись ${dlg.acc.username} удалена.`)}
        >
          <p>Все деревни этой учётной записи во всех мирах будут удалены. Это действие нельзя отменить.</p>
        </ConfirmDialog>
      ) : null}
      {dlg?.kind === "password" ? (
        <ConfirmDialog
          title={`Сбросить пароль для учётной записи «${dlg.acc.username}»`}
          confirmLabel="Установить пароль"
          busy={busy}
          disabled={!password}
          onCancel={() => setDlg(null)}
          onConfirm={() => run(() => A.setPassword(dlg.acc.id, password), `Пароль учётной записи ${dlg.acc.username} изменён.`)}
        >
          <Field label="Новый пароль" htmlFor="new_password">
            <input id="new_password" className="inp" type="text" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && password && run(() => A.setPassword(dlg.acc.id, password), `Пароль учётной записи ${dlg.acc.username} изменён.`)} />
          </Field>
        </ConfirmDialog>
      ) : null}
    </>
  );
}

// ---- Create world ---------------------------------------------------------------------------------------------
export function CreateWorld({ catalog, reloadWorlds, go }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [speed, setSpeed] = useState("1");
  const [values, setValues] = useState(() => initialValues(catalog));
  const [victory, setVictory] = useState(() => defaultVictoryValue(null));
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setCreated(null);
    const sp = toNum(speed);
    if (!name.trim()) return setError("Укажите название мира.");
    if (sp === undefined || Number.isNaN(sp) || sp <= 0) return setError("Скорость должна быть положительным числом.");
    setBusy(true);
    try {
      const w = await A.createWorld({ name: name.trim(), speed: sp, settings: values, victoryType: victory.type, victoryParams: victory.params });
      setCreated(w);
      toast(`Мир «${w.name}» создан.`);
      setName("");
      reloadWorlds();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="narrow">
      <PageHead title="Новый мир" sub="Настройте новый мир. Все параметры можно будет изменить позже." />
      {created ? (
        <Notice tone="ok" action={<NavLink go={go} to={"w/" + created.id} className="btn sm">Открыть {created.name}</NavLink>}>
          Мир <strong>{created.name}</strong> создан.
        </Notice>
      ) : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Card title="Основные параметры">
        <div className="fgrid">
          <Field label="Название мира" htmlFor="world_name_new">
            <input id="world_name_new" className="inp" type="text" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="например, Мир 6" />
          </Field>
          <Field label="Скорость мира" htmlFor="world_speed_new" hint="1 — обычная скорость, 100 — в сто раз быстрее.">
            <input id="world_speed_new" className="inp" type="text" inputMode="decimal" value={speed} onChange={(e) => setSpeed(e.target.value)} />
          </Field>
        </div>
      </Card>
      <SettingsGroups catalog={catalog} values={values} onChange={(k, v) => setValues((o) => ({ ...o, [k]: v }))} />
      <VictorySettings value={victory} onChange={setVictory} />
      <div className="formbar">
        <Btn type="submit" variant="primary" busy={busy} icon="plus">Создать мир</Btn>
      </div>
    </form>
  );
}
