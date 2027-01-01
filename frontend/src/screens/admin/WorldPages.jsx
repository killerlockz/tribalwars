import { useState } from "react";
import { api } from "../../api";
import { Btn, Card, Chip, ConfirmDialog, Empty, ErrorNote, Field, Icon, Loading, NavLink, Notice, PageHead, Stepper, DualRange, useToast } from "./kit.jsx";
import { fmtDate, fmtInt, plural, toNum, useLoad } from "./util.jsx";
import { SettingsGroups, initialValues } from "./SettingsForm.jsx";
import { VictorySettings, VictoryBadge, defaultVictoryValue } from "./VictorySettings.jsx";

const A = api.admin;

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-l">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

const OwnerChips = ({ v }) =>
  v.ownerType === "BARBARIAN" || !v.ownerName ? (
    <Chip tone="barb">варварская</Chip>
  ) : (
    <>
      <strong>{v.ownerName}</strong>
      {v.npc ? <Chip tone="npc">NPC</Chip> : null}
    </>
  );

// ---- World overview + settings --------------------------------------------------------------------------------
export function WorldSettings({ world, catalog, reloadWorlds, go }) {
  const toast = useToast();
  const [name, setName] = useState(world.name);
  const [speed, setSpeed] = useState(String(world.speed));
  const [values, setValues] = useState(() => initialValues(catalog, world));
  const [victory, setVictory] = useState(() => defaultVictoryValue(world));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [confirmingCompact, setConfirmingCompact] = useState(false);
  const [compacting, setCompacting] = useState(false);
  const [roundName, setRoundName] = useState(`${world.name} (новый раунд)`);
  const [copying, setCopying] = useState(false);

  const newRound = async () => {
    setCopying(true);
    try {
      const w = await A.copyWorld(world.id, roundName);
      toast(`Мир «${w.name}» открыт. Игроки могут присоединиться к нему из списка миров.`);
      await reloadWorlds?.();
      go("w/" + w.id);
    } catch (err) {
      toast(err.message, "bad");
    } finally {
      setCopying(false);
    }
  };

  const compact = async () => {
    setCompacting(true);
    try {
      const r = await A.compactWorld(world.id);
      toast(`${plural(r.villages, "village")} размещены в круге радиусом ${r.radius}.`);
    } catch (err) {
      toast(err.message, "bad");
    } finally {
      setCompacting(false);
      setConfirmingCompact(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError(null);
    const sp = toNum(speed);
    if (!name.trim()) return setError("Укажите название мира.");
    if (sp === undefined || Number.isNaN(sp) || sp <= 0) return setError("Скорость должна быть положительным числом.");
    setSaving(true);
    try {
      await A.updateWorld(world.id, { name: name.trim(), speed: sp, settings: values, victoryType: victory.type, victoryParams: victory.params });
      toast("Настройки сохранены.");
      reloadWorlds();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    setDeleting(true);
    try {
      await A.deleteWorld(world.id);
      toast(`Мир «${world.name}» удалён.`);
      await reloadWorlds();
      go("");
    } catch (err) {
      toast(err.message, "bad");
      setConfirming(false);
    } finally {
      setDeleting(false);
    }
  };

  const b = "w/" + world.id;
  return (
    <form onSubmit={save} className="narrow">
      <PageHead
        title={<>{world.name} {world.victoryWonAt ? <Chip tone="muted">закрыт</Chip> : null} <VictoryBadge world={world} /></>}
        sub={`Мир №${world.id}, создан ${fmtDate(world.createdAt)}`}
        actions={
          <>
            <NavLink go={go} to={b + "/players"} className="btn">Игроки</NavLink>
            <NavLink go={go} to={b + "/villages/create"} className="btn primary">Создать деревни</NavLink>
          </>
        }
      />
      <div className="stats">
        <Stat label="Игроки" value={fmtInt(world.players)} />
        <Stat label="Игроки NPC" value={fmtInt(world.npcs)} />
        <Stat label="Деревни" value={fmtInt(world.villages)} />
        <Stat label="Варварские деревни" value={fmtInt(world.barbarians)} />
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Card title="Мир" sub="Название и скорость игры">
        <div className="fgrid">
          <Field label="Название" htmlFor="world_name">
            <input id="world_name" className="inp" type="text" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Скорость мира" htmlFor="world_speed" hint="1 — обычная скорость, 100 — в сто раз быстрее.">
            <input id="world_speed" className="inp" type="text" inputMode="decimal" value={speed} onChange={(e) => setSpeed(e.target.value)} />
          </Field>
        </div>
      </Card>
      <SettingsGroups catalog={catalog} values={values} onChange={(k, v) => setValues((o) => ({ ...o, [k]: v }))} />
      <VictorySettings value={victory} onChange={setVictory} />
      <div className="formbar">
        <Btn type="submit" variant="primary" icon="save" busy={saving}>Сохранить настройки</Btn>
      </div>
      <Card title="Расположение" sub="Расположение деревень в этом мире">
        <div className="dz">
          <div>
            <strong>Уплотнить карту мира</strong>
            <p>Перемещает все деревни (игроков, NPC и варваров) в новые случайные точки внутри плотного круга вокруг центра, как на карте оригинальной игры. Меняются только координаты.</p>
          </div>
          <Btn icon="map" onClick={() => setConfirmingCompact(true)}>Уплотнить карту</Btn>
        </div>
      </Card>
      <Card title="Новый раунд" sub="Начать новый раунд, сохранив текущий мир">
        <div className="dz">
          <div>
            <strong>Открыть новый раунд</strong>
            <p>Создаёт новый пустой мир с той же скоростью, настройками и условием победы. Текущий мир останется без изменений; при необходимости его можно удалить ниже.</p>
            <input className="inp" value={roundName} onChange={(e) => setRoundName(e.target.value)} aria-label="Название нового мира" />
          </div>
          <Btn icon="plus" busy={copying} onClick={newRound}>Открыть новый раунд</Btn>
        </div>
      </Card>
      <Card title="Опасная зона" className="danger-zone">
        <div className="dz">
          <div>
            <strong>Удалить этот мир</strong>
            <p>Удаляет мир вместе со всеми деревнями и игроками. Это действие нельзя отменить.</p>
          </div>
          <Btn variant="danger" icon="trash" onClick={() => { setTyped(""); setConfirming(true); }}>Удалить мир</Btn>
        </div>
      </Card>
      {confirmingCompact ? (
        <ConfirmDialog
          title={`Уплотнить карту мира «${world.name}»?`}
          confirmLabel="Уплотнить карту"
          busy={compacting}
          onCancel={() => setConfirmingCompact(false)}
          onConfirm={compact}
        >
          <p>Все деревни ({plural(world.villages, "village")}), включая домашние деревни игроков, получат новые координаты. Время прибытия уже отправленных войск не изменится, поэтому расстояния могут перестать соответствовать времени в пути.</p>
        </ConfirmDialog>
      ) : null}
      {confirming ? (
        <ConfirmDialog
          title={`Удалить мир «${world.name}»?`}
          danger
          confirmLabel="Удалить мир"
          busy={deleting}
          disabled={typed.trim() !== world.name}
          onCancel={() => setConfirming(false)}
          onConfirm={del}
        >
          <p>Будут безвозвратно удалены {plural(world.villages, "village")} и {plural(world.players + world.npcs, "player")}.</p>
          <Field label={`Введите «${world.name}» для подтверждения`} htmlFor="del_world_confirm">
            <input id="del_world_confirm" className="inp" autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} />
          </Field>
        </ConfirmDialog>
      ) : null}
    </form>
  );
}

// ---- Players of a world ---------------------------------------------------------------------------------------
export function WorldPlayers({ world, go }) {
  const { data, error } = useLoad(() => A.worldPlayers(world.id), [world.id]);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const sorted = [...data].sort((a, b) => b.points - a.points);
  return (
    <>
      <PageHead
        title="Игроки"
        sub={`${plural(data.length, "player")} в мире ${world.name}.`}
        actions={<NavLink go={go} to={`w/${world.id}/players/npcs`} className="btn primary"><Icon name="plus" /> Игроки NPC</NavLink>}
      />
      <Card flush>
        {data.length ? (
          <table className="tbl">
            <thead>
              <tr>
                <th className="num">Место</th>
                <th>Игрок</th>
                <th className="num">Очки</th>
                <th className="num">Деревни</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => (
                <tr key={p.accountId}>
                  <td className="num dim">{1 + data.filter((o) => o.points > p.points).length}</td>
                  <td>
                    <strong>{p.name}</strong>
                    {p.npc ? <Chip tone="npc">NPC</Chip> : null}
                    {p.admin ? <Chip tone="admin">администратор</Chip> : null}
                  </td>
                  <td className="num">{fmtInt(p.points)}</td>
                  <td className="num">{fmtInt(p.villages)}</td>
                  <td className="acts">
                    <NavLink go={go} to={`w/${world.id}/players/${p.accountId}`} className="btn sm"><Icon name="db" size={14} /> Данные</NavLink>{" "}
                    <NavLink go={go} to={`w/${world.id}/players/delete/${p.accountId}`} className="btn sm danger-ghost"><Icon name="trash" size={14} /> Удалить</NavLink>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="В этом мире пока никого нет">Создайте игроков NPC, чтобы оживить карту.</Empty>
        )}
      </Card>
    </>
  );
}

// ---- Remove a player -----------------------------------------------------------------------------------------
const HANDLING = [
  ["delete", "Удалить деревни", "Деревни исчезнут с карты."],
  ["move", "Передать другому игроку", "Все деревни останутся на карте, но сменят владельца."],
  ["barbarian", "Сделать варварскими деревнями", "Деревни останутся на карте без владельца."],
];

export function DeletePlayer({ world, accountId, go }) {
  const { data, error } = useLoad(() => A.worldPlayers(world.id), [world.id]);
  const toast = useToast();
  const [handle, setHandle] = useState("delete");
  const [moveUser, setMoveUser] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState(null);
  const [done, setDone] = useState(null);
  const back = `w/${world.id}/players`;

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const player = data.find((p) => String(p.accountId) === String(accountId));

  const ask = (e) => {
    e.preventDefault();
    setProblem(null);
    if (handle === "move" && !moveUser.trim()) return setProblem("Введите имя игрока, которому будут переданы деревни.");
    setAsking(true);
  };

  const run = async () => {
    setBusy(true);
    try {
      const body = { villageHandling: handle === "move" ? "transfer" : handle };
      if (handle === "move") body.transferTo = moveUser.trim();
      const r = await A.removePlayer(world.id, accountId, body);
      setDone({ text: `${player ? player.name : accountId} удалён из мира ${world.name}; обработано деревень: ${plural(r?.removedVillages ?? 0, "village")}.` });
      toast("Игрок удалён.");
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };

  const backLink = { href: "#admin/" + back, onClick: (e) => { e.preventDefault(); go(back); }, label: "Игроки" };
  if (done) {
    return (
      <>
        <PageHead title="Игрок удалён" back={backLink} />
        <Notice tone="ok" action={<NavLink go={go} to={back} className="btn sm">Назад к игрокам</NavLink>}>{done.text}</Notice>
      </>
    );
  }
  if (!player) {
    return (
      <>
        <PageHead title="Удалить игрока" back={backLink} />
        <Notice tone="warn">Этого игрока больше нет в мире {world.name}.</Notice>
      </>
    );
  }
  return (
    <form onSubmit={ask} className="narrow">
      <PageHead title={`Удалить игрока ${player.name}`} sub={`Игрок ${player.name} будет удалён из мира ${world.name}. Его учётная запись сохранится.`} back={backLink} />
      {problem ? <ErrorNote>{problem}</ErrorNote> : null}
      <Card title="Что сделать с его деревнями?" sub={`${plural(player.villages, "village")}, ${fmtInt(player.points)} очков`}>
        <div className="choices">
          {HANDLING.map(([value, title, text]) => (
            <label key={value} className={"choice" + (handle === value ? " on" : "")}>
              <input type="radio" name="villagehandle" value={value} checked={handle === value} onChange={() => setHandle(value)} />
              <span>
                <strong>{title}</strong>
                <em>{text}</em>
              </span>
            </label>
          ))}
        </div>
        {handle === "move" ? (
          <Field label="Игрок-получатель" htmlFor="input_move_user" className="mt">
            <input id="input_move_user" className="inp" type="text" value={moveUser} onChange={(e) => setMoveUser(e.target.value)} placeholder="Имя пользователя" />
          </Field>
        ) : null}
      </Card>
      <div className="formbar">
        <NavLink go={go} to={back} className="btn">Отмена</NavLink>
        <Btn type="submit" variant="danger" icon="trash">Удалить игрока</Btn>
      </div>
      {asking ? (
        <ConfirmDialog title={`Удалить игрока ${player.name}?`} danger confirmLabel="Удалить игрока" busy={busy} onCancel={() => setAsking(false)} onConfirm={run}>
          <p>
            {handle === "delete"
              ? `${plural(player.villages, "village")} будут удалены.`
              : handle === "move"
                ? `${plural(player.villages, "village")} будут переданы игроку ${moveUser.trim()}.`
                : `${plural(player.villages, "village")} станут варварскими деревнями.`}
          </p>
        </ConfirmDialog>
      ) : null}
    </form>
  );
}

// ---- Игроки NPC -----------------------------------------------------------------------------------------------
export function CreateNpcs({ world, go }) {
  const toast = useToast();
  const [count, setCount] = useState(3);
  const [prefix, setPrefix] = useState("");
  const [lo, setLo] = useState(0);
  const [hi, setHi] = useState(40);
  const [archetype, setArchetype] = useState("random");
  const [skill, setSkill] = useState(null); // null = random per NPC
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState([]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setCreated([]);
    setBusy(true);
    try {
      const body = { count, minDevelopment: lo, maxDevelopment: hi };
      if (prefix.trim()) body.namePrefix = prefix.trim();
      if (archetype !== "random") body.archetype = archetype;
      if (skill != null) body.skill = skill;
      const r = await A.createNpcs(world.id, body);
      setCreated(r.created ?? []);
      toast(`Создано: ${plural((r.created ?? []).length, "NPC player")}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="narrow">
      <PageHead title="Игроки NPC" sub={`Игроки под управлением ИИ самостоятельно строят здания, нанимают войска и атакуют. Каждый получит новую деревню в мире ${world.name}.`} />
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Card title="Создать игроков NPC">
        <div className="fgrid">
          <Field label="Количество" htmlFor="npc_count">
            <Stepper id="npc_count" value={count} onChange={setCount} min={1} max={200} big />
          </Field>
          <Field label="Префикс имени" htmlFor="npc_prefix" hint="Необязательно. Оставьте пустым для автоматически созданных имён.">
            <input id="npc_prefix" className="inp" type="text" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
          </Field>
        </div>
        <div className="fgrid">
          <Field label="Архетип" htmlFor="npc_arch" hint="Роль NPC (что он строит, кого нанимает и на кого нападает). При случайном выборе каждому NPC назначается своя роль.">
            <select id="npc_arch" className="inp" value={archetype} onChange={(e) => setArchetype(e.target.value)}>
              <option value="random">Случайно</option>
              {["FARMER", "RAIDER", "TURTLE", "CONQUEROR", "TRADER", "BALANCED"].map((a) => <option key={a} value={a}>{NPC_ARCHETYPE_LABELS[a]}</option>)}
            </select>
          </Field>
          <Field label="Навык" htmlFor="npc_skill" hint="От 0 до 100; влияет на сложность поведения NPC. Пустое значение — случайный навык для каждого NPC.">
            <input id="npc_skill" className="inp" type="number" min="0" max="100" value={skill ?? ""} placeholder="случайно"
              onChange={(e) => setSkill(e.target.value === "" ? null : Math.max(0, Math.min(100, Number(e.target.value) || 0)))} />
          </Field>
        </div>
        <Field label={`Начальное развитие · от ${lo}% до ${hi}%`} hint="Каждый NPC получит собственную случайно сгенерированную деревню в этом диапазоне (0% — только что основанная, 100% — полностью развитая), расположенную в случайной точке рядом с центром.">
          <DualRange lo={lo} hi={hi} onChange={(a, b) => { setLo(a); setHi(b); }} />
        </Field>
        <div className="formbar inline">
          <Btn type="submit" variant="primary" icon="plus" busy={busy}>Создать: {plural(count, "NPC player")}</Btn>
        </div>
      </Card>
      {created.length ? (
        <Card title={`Создано: ${plural(created.length, "player")}`} flush>
          <table className="tbl">
            <thead>
              <tr><th>Имя</th><th>Деревня</th></tr>
            </thead>
            <tbody>
              {created.map((c) => (
                <tr key={c.accountId}>
                  <td><strong>{c.name}</strong><Chip tone="npc">NPC</Chip></td>
                  <td><NavLink go={go} to={`w/${world.id}/villages/edit/${c.villageId}`}>Деревня №{c.villageId}</NavLink></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : null}
    </form>
  );
}

// ---- Villages list -----------------------------------------------------------------------------------------------
const NPC_ARCHETYPE_LABELS = {\n  FARMER: "Фермер",\n  RAIDER: "Налётчик",\n  TURTLE: "Оборонительный",\n  CONQUEROR: "Завоеватель",\n  TRADER: "Торговец",\n  BALANCED: "Сбалансированный",\n};\n\nconst PAGE = 100;

export function WorldVillages({ world, go }) {
  const { data, error, reload } = useLoad(() => A.worldVillages(world.id), [world.id]);
  const toast = useToast();
  const [filter, setFilter] = useState("");
  const [kind, setKind] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;

  const isBarb = (v) => v.ownerType === "BARBARIAN" || !v.ownerName;
  const f = filter.trim().toLowerCase();
  const rows = data.filter((v) => {
    if (kind === "barbarian" && !isBarb(v)) return false;
    if (kind === "игрок" && (isBarb(v) || v.npc)) return false;
    if (kind === "npc" && !v.npc) return false;
    return !f || `${v.id} ${v.name} ${v.x}|${v.y} ${v.ownerName ?? "варварская деревня"}`.toLowerCase().includes(f);
  });
  const count = (fn) => data.filter(fn).length;

  const del = async () => {
    setBusy(true);
    try {
      await A.deleteVillage(confirm.id);
      toast(`Деревня ${confirm.name} (${confirm.x}|${confirm.y}) удалена.`);
      setConfirm(null);
      reload();
    } catch (err) {
      toast(err.message, "bad");
    } finally {
      setBusy(false);
    }
  };

  const filters = [
    ["all", "Все", data.length],
    ["игрок", "Игроки", count((v) => !isBarb(v) && !v.npc)],
    ["npc", "NPC", count((v) => v.npc)],
    ["barbarian", "Варварские", count(isBarb)],
  ];

  return (
    <>
      <PageHead
        title="Деревни"
        sub={`${plural(data.length, "village")} в мире ${world.name}.`}
        actions={<NavLink go={go} to={`w/${world.id}/villages/create`} className="btn primary"><Icon name="plus" />Создать деревни</NavLink>}
      />
      <Card flush>
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Фильтр по владельцу">
            {filters.map(([value, label, n]) => (
              <button key={value} type="button" className={kind === value ? "on" : ""} onClick={() => { setKind(value); setLimit(PAGE); }}>
                {label} <span className="seg-n">{fmtInt(n)}</span>
              </button>
            ))}
          </div>
          <input className="inp search" placeholder="Поиск по названию, владельцу или x|y" aria-label="Поиск деревень" value={filter} onChange={(e) => { setFilter(e.target.value); setLimit(PAGE); }} />
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th className="num">ID</th>
              <th>Деревня</th>
              <th>Координаты</th>
              <th>Владелец</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((v) => (
              <tr key={v.id}>
                <td className="num dim">{v.id}</td>
                <td><NavLink go={go} to={`w/${world.id}/villages/edit/${v.id}`} className="strong-link">{v.name}</NavLink></td>
                <td className="mono">{v.x}|{v.y}</td>
                <td><OwnerChips v={v} /></td>
                <td className="acts">
                  <NavLink go={go} to={`w/${world.id}/villages/edit/${v.id}`} className="btn sm"><Icon name="edit" size={14} /> Изменить</NavLink>
                  <Btn size="sm" variant="danger-ghost" icon="trash" aria-label={"Удалить " + v.name} onClick={() => setConfirm(v)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length ? <Empty title="Деревни не найдены">{data.length ? "Попробуйте изменить фильтр." : "Используйте «Создать деревни», чтобы заселить этот мир."}</Empty> : null}
        {rows.length > limit ? (
          <div className="more">
            Показано {fmtInt(limit)} из {fmtInt(rows.length)}
            <Btn size="sm" onClick={() => setLimit((l) => l + PAGE * 5)}>Показать ещё</Btn>
          </div>
        ) : null}
      </Card>
      {confirm ? (
        <ConfirmDialog title="Удалить эту деревню?" danger confirmLabel="Удалить деревню" busy={busy} onCancel={() => setConfirm(null)} onConfirm={del}>
          <p><strong>{confirm.name}</strong> ({confirm.x}|{confirm.y}) будет удалена с карты. Это действие нельзя отменить.</p>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
