// screen=settings: Profile (text, location, birthday), Settings (account-wide options, lib/prefs.js), Change password,
// Vacation mode, Delete account and Block player (blocked mail senders). The original has none of these pages, so they use game.css classes only.
import { useEffect, useState } from "react";
import { api } from "../api";
import { ModeMenu } from "../lib/ui";
import { BlockedSenders } from "./MailScreen";
import { hashOf } from "../lib/nav";
import { PREFS, getPref, setPref } from "../lib/prefs";
import { QUICKBAR_PRESETS, saveQuickbar, useQuickbar } from "../lib/quickbar";

export const ISSUES_URL = "https://github.com/wklnd/tribalwars/issues";

const MODES = [
  ["profile", "Профиль"],
  ["settings", "Настройки"],
  ["change_passwd", "Сменить пароль"],
  ["vacation", "Режим отпуска"],
  ["delete", "Удалить аккаунт"],
  ["block", "Заблокировать игрока"],
  ["quickbar", "Настроить панель быстрого доступа"],
];

function ProfileForm({ go }) {
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.player("me").then((p) => setForm({ description: p.description, location: p.location, birthday: p.birthday })).catch((e) => setError(e.message));
  }, []);

  if (!form) return error ? <div className="error_box">{error}</div> : <p>Загрузка…</p>;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await api.editProfile(form);
      setMessage("Профиль сохранён.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={save}>
      {error && <div className="error_box">{error}</div>}
      {message && <div className="success_box" style={{ padding: 4 }}>{message}</div>}
      <table className="vis" width="100%">
        <tbody>
          <tr>
            <th colSpan="2">Профиль</th>
          </tr>
          <tr>
            <td width="130px">Дата рождения:</td>
            <td><input type="date" value={form.birthday} onChange={set("birthday")} /></td>
          </tr>
          <tr>
            <td>Местоположение:</td>
            <td><input type="text" maxLength="60" size="30" value={form.location} onChange={set("location")} /></td>
          </tr>
          <tr>
            <td valign="top">Текст профиля:</td>
            <td><textarea rows="12" cols="60" maxLength="4000" value={form.description} onChange={set("description")} /></td>
          </tr>
          <tr>
            <td />
            <td>
              <input className="btn" type="submit" value="Сохранить" />{" "}
              <a href={hashOf("info_player")} onClick={(e) => go(e, "info_player")}>» Посмотреть профиль</a>
            </td>
          </tr>
        </tbody>
      </table>
    </form>
  );
}

function useSubmit(action) {
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      setMessage(await action());
    } catch (err) {
      setError(err.message);
    }
  };
  const boxes = (
    <>
      {error && <div className="error_box">{error}</div>}
      {message && <div className="success_box" style={{ padding: 4 }}>{message}</div>}
    </>
  );
  return [submit, boxes];
}

function PrefsForm() {
  const [values, setValues] = useState(() => Object.fromEntries(PREFS.map(([k]) => [k, getPref(k)])));
  const toggle = (k) => {
    setValues({ ...values, [k]: !values[k] });
    setPref(k, !values[k]);
  };
  return (
    <table className="vis" width="100%">
      <tbody>
        <tr>
          <th>Настройки</th>
        </tr>
        {PREFS.map(([k, label]) => (
          <tr key={k}>
            <td>
              <label>
                <input type="checkbox" checked={!!values[k]} onChange={() => toggle(k)} /> {label}
              </label>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function QuickbarForm() {
  const items = useQuickbar();
  const [pick, setPick] = useState(QUICKBAR_PRESETS[0][1]);
  const save = saveQuickbar;
  const move = (i, d) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    save(next);
  };
  const add = (e) => {
    e.preventDefault();
    const p = QUICKBAR_PRESETS.find(([, screen]) => screen === pick);
    if (p && items.length < 20) save([...items, { name: p[0], screen: p[1], icon: p[2] }]);
  };
  return (
    <>
      <table className="vis" width="100%">
        <tbody>
          <tr>
            <th>Запись</th>
            <th colSpan="3" />
          </tr>
          {items.map((q, i) => (
            <tr key={i}>
              <td>{q.icon && <img src={`/graphic/buildings/${q.icon}.png`} className="middle" alt="" />} {q.name}</td>
              <td>{i > 0 && <a href="#" onClick={(e) => { e.preventDefault(); move(i, -1); }}>▲</a>}</td>
              <td>{i < items.length - 1 && <a href="#" onClick={(e) => { e.preventDefault(); move(i, 1); }}>▼</a>}</td>
              <td><a href="#" onClick={(e) => { e.preventDefault(); save(items.filter((_, j) => j !== i)); }}>» Удалить</a></td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan="4">Панель быстрого доступа пуста и скрыта.</td>
            </tr>
          )}
        </tbody>
      </table>
      <form onSubmit={add}>
        <table className="vis">
          <tbody>
            <tr>
              <th>Добавить запись:</th>
              <td>
                <select value={pick} onChange={(e) => setPick(e.target.value)}>
                  {QUICKBAR_PRESETS.map(([name, screen]) => <option key={screen} value={screen}>{name}</option>)}
                </select>
              </td>
              <td><input className="btn" type="submit" value="Добавить" /></td>
            </tr>
          </tbody>
        </table>
      </form>
    </>
  );
}

function PasswordForm({ onChanged }) {
  const [f, setF] = useState({ current: "", password: "", confirm: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const [submit, boxes] = useSubmit(async () => {
    if (f.password !== f.confirm) throw new Error("Необходимо дважды ввести одинаковый пароль.");
    const { token } = await api.changePassword(f.current, f.password);
    onChanged?.(token);
    setF({ current: "", password: "", confirm: "" });
    return "Пароль изменён. В остальных браузерах выполнен выход из аккаунта.";
  });
  return (
    <form onSubmit={submit}>
      {boxes}
      <table className="vis">
        <tbody>
          <tr>
            <th colSpan="2">Сменить пароль</th>
          </tr>
          <tr>
            <td>Текущий пароль:</td>
            <td><input type="password" autoComplete="current-password" value={f.current} onChange={set("current")} /></td>
          </tr>
          <tr>
            <td>Новый пароль:</td>
            <td><input type="password" autoComplete="new-password" maxLength="50" value={f.password} onChange={set("password")} /></td>
          </tr>
          <tr>
            <td>Повторите пароль:</td>
            <td><input type="password" autoComplete="new-password" maxLength="50" value={f.confirm} onChange={set("confirm")} /></td>
          </tr>
          <tr>
            <td />
            <td><input className="btn" type="submit" value="Изменить" /></td>
          </tr>
        </tbody>
      </table>
    </form>
  );
}

function VacationForm() {
  const [since, setSince] = useState(undefined);
  useEffect(() => {
    api.vacation().then((v) => setSince(v.since ?? null)).catch(() => setSince(null));
  }, []);
  const [submit, boxes] = useSubmit(async () => {
    const v = await api.setVacation(!since);
    setSince(v.since ?? null);
    return v.on ? "Режим отпуска включён." : "Режим отпуска выключен.";
  });
  if (since === undefined) return <p>Загрузка…</p>;
  return (
    <form onSubmit={submit}>
      {boxes}
      <table className="vis">
        <tbody>
          <tr>
            <th>Режим отпуска</th>
          </tr>
          <tr>
            <td>
              Во время отпуска никто не сможет атаковать ваши деревни, и они не будут заброшены.
              Производство и очереди продолжают работать, но вы не сможете отправлять атаки и поддержку.
              Режим нельзя включить, если к вам уже направляются атаки.
            </td>
          </tr>
          <tr>
            <td>{since ? <>Режим отпуска <b>включён</b> с {new Date(since).toLocaleString()}.</> : <>Режим отпуска is <b>выключен</b>.</>}</td>
          </tr>
          <tr>
            <td><input className="btn" type="submit" value={since ? "Выключить" : "Включить"} /></td>
          </tr>
        </tbody>
      </table>
    </form>
  );
}

function DeleteForm({ onDeleted }) {
  const [password, setPassword] = useState("");
  const [submit, boxes] = useSubmit(async () => {
    if (!window.confirm("Вы действительно хотите удалить аккаунт? Это действие нельзя отменить.")) return null;
    await api.deleteAccount(password);
    onDeleted?.();
    return null;
  });
  return (
    <form onSubmit={submit}>
      {boxes}
      <table className="vis">
        <tbody>
          <tr>
            <th colSpan="2">Удалить аккаунт</th>
          </tr>
          <tr>
            <td colSpan="2">
              Ваш аккаунт будет удалён во всех мирах. Ваши деревни останутся на карте как деревни варваров; вы покинете
              племена, а почта, отчёты и список друзей будут удалены.
            </td>
          </tr>
          <tr>
            <td>Пароль:</td>
            <td><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></td>
          </tr>
          <tr>
            <td />
            <td><input className="btn" type="submit" value="Удалить аккаунт" /></td>
          </tr>
        </tbody>
      </table>
    </form>
  );
}

export function SettingsScreen({ mode, go, onPasswordChanged, onDeleted }) {
  const known = MODES.some(([m]) => m === mode);
  const current = known ? mode : "profile";
  // the menu lists more of the original's settings pages than this game has
  const unavailable = mode && !known;
  return (
    <>
      <h2>Настройки</h2>
      <table width="100%">
        <tbody>
          <tr>
            <td valign="top" width="130px">
              <ModeMenu modes={MODES} current={unavailable ? mode : current} go={go} screen="settings" />
            </td>
            <td valign="top">
              {mode === "ticket" ? (
                <div className="info_box">
                  Нашли ошибку или есть предложение? Сообщите об этом на 
                  <a href={ISSUES_URL} target="_blank" rel="noreferrer">GitHub</a>.
                </div>
              ) : unavailable ? (
                <div className="error_box">Эта страница недоступна в данной игре.</div>
              ) : current === "profile" ? (
                <ProfileForm go={go} />
              ) : current === "block" ? (
                <BlockedSenders go={go} />
              ) : current === "settings" ? (
                <PrefsForm />
              ) : current === "change_passwd" ? (
                <PasswordForm onChanged={onPasswordChanged} />
              ) : current === "quickbar" ? (
                <QuickbarForm />
              ) : current === "vacation" ? (
                <VacationForm />
              ) : (
                <DeleteForm onDeleted={onDeleted} />
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}
