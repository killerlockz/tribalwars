// screen=buddies (profile > Friends): the original has only the menu entry, so this uses game.css classes only.
import { useEffect, useState } from "react";
import { api } from "../api";
import { hashOf } from "../lib/nav";

const ago = (iso) => {
  if (!iso) return "-";
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 5) return "в сети";
  if (min < 60) return min + " мин. назад";
  if (min < 48 * 60) return Math.floor(min / 60) + " ч. назад";
  return Math.floor(min / 1440) + " дн. назад";
};

export function FriendsScreen({ go, onChanged }) {
  const [list, setList] = useState(null);
  const [name, setName] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    api.friends().then(setList).catch((e) => setError(e.message));
  }, []);

  const run = (p) => {
    setError(null);
    return p.then((l) => { setList(l); onChanged?.(); }).catch((e) => setError(e.message));
  };
  const add = (e) => {
    e.preventDefault();
    run(api.addFriend(name)).then(() => setName(""));
  };
  const player = (n) => (
    <a href={hashOf("info_player:p_" + n)} onClick={(e) => go(e, "info_player:p_" + n)}>{n}</a>
  );
  const section = (status, title, extra) => {
    const rows = (list ?? []).filter((f) => f.status === status);
    if (!rows.length && status !== "friend") return null;
    return (
      <table className="vis" width="100%" style={{ marginBottom: 10 }}>
        <tbody>
          <tr>
            <th>{title}</th>
            {status === "friend" && <th width="120">Последняя активность</th>}
            <th width="160" />
          </tr>
          {rows.map((f) => (
            <tr key={f.id}>
              <td>{player(f.name)}</td>
              {status === "friend" && <td>{ago(f.lastSeen)}</td>}
              <td>{extra(f)}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan="3">У вас пока нет друзей.</td>
            </tr>
          )}
        </tbody>
      </table>
    );
  };
  const link = (label, fn) => (
    <a href="#" onClick={(e) => { e.preventDefault(); fn(); }}>{label}</a>
  );

  return (
    <>
      <h2>Друзья</h2>
      {error && <div className="error_box">{error}</div>}
      {list == null ? (
        !error && <p>Загрузка…</p>
      ) : (
        <>
          {section("incoming", "Запросы в друзья", (f) => (
            <>
              {link("Принять", () => run(api.acceptFriend(f.id)))} | {link("Отклонить", () => run(api.removeFriend(f.id)))}
            </>
          ))}
          {section("friend", "Друзья", (f) => (
            <>
              <a href={hashOf("mail:new_" + f.name)} onClick={(e) => go(e, "mail:new_" + f.name)}>Написать сообщение</a> |{" "}
              {link("Удалить", () => window.confirm("Удалить игрока " + f.name + " из друзей?") && run(api.removeFriend(f.id)))}
            </>
          ))}
          {section("outgoing", "Отправленные запросы", (f) => link("Отменить", () => run(api.removeFriend(f.id))))}
        </>
      )}
      <form onSubmit={add}>
        <table className="vis">
          <tbody>
            <tr>
              <th colSpan="2">Добавить в друзья</th>
            </tr>
            <tr>
              <td>Имя игрока:</td>
              <td>
                <input type="text" maxLength="50" value={name} onChange={(e) => setName(e.target.value)} />{" "}
                <input className="btn" type="submit" value="Отправить запрос" />
              </td>
            </tr>
          </tbody>
        </table>
      </form>
    </>
  );
}
