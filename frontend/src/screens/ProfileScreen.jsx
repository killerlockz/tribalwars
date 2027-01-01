// screen=info_player — a player's profile: standing, villages, kills, achievements and their own text.
//   #info_player          your own profile
//   #info_player:p_<name> another player's profile (linked from the ranking, the map, reports)
// Layout follows Tribal Wars' profile page (name header, key facts table, village list, description); the original TWLan
// bundle has no such page, so the tables use its .vis styling.
import { useEffect, useState } from "react";
import { api } from "../api";
import { continentOf } from "../lib/military";
import { AwardImage } from "./achievements/AchievementsScreen";
import { hashOf } from "../lib/nav";

const fmt = (n) => Number(n).toLocaleString("de-DE");
const fmtDay = (iso) => (iso ? new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }) : "");

export const profileTarget = (name) => "info_player:p_" + name;

export function ProfileScreen({ name, go }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setProfile(null);
    setError(null);
    const load = () => api.player(name ?? "me").then((p) => alive && setProfile(p)).catch((e) => alive && setError(e.message));
    load();
    const id = setInterval(load, 10000);
    return () => { alive = false; clearInterval(id); };
  }, [name]);

  if (error) return <div className="error_box">{error}</div>;
  if (!profile) return <p>Загрузка…</p>;

  const p = profile;
  const paragraphs = (p.description || "").split(/\n/);
  return (
    <>
      <h2>{p.name}</h2>
      <table width="100%">
        <tbody>
          <tr>
            <td valign="top" width="320">
              <table className="vis" width="100%">
                <tbody>
                  <tr>
                    <th colSpan="2">Игрок</th>
                  </tr>
                  <tr><td width="110">Имя:</td><td>{p.name}</td></tr>
                  <tr><td>Место:</td><td>{p.rank} из {p.players}</td></tr>
                  <tr><td>Очки:</td><td>{fmt(p.points)}</td></tr>
                  <tr>
                    <td>Племя:</td>
                    <td>
                      {p.tribeId ? (
                        <>
                          <a href={hashOf("info_ally:" + p.tribeId)} onClick={(e) => go(e, "info_ally:" + p.tribeId)}>{p.tribeName}</a>
                          {p.tribeTitle ? ` (${p.tribeTitle})` : ""}
                        </>
                      ) : "—"}
                    </td>
                  </tr>
                  <tr><td>Деревни:</td><td>{(p.villages ?? []).length}</td></tr>
                  <tr><td>Побеждённые противники:</td><td>{fmt(p.kills)}</td></tr>
                  <tr><td>В игре с:</td><td>{fmtDay(p.memberSince)}</td></tr>
                  {p.birthday && <tr><td>Дата рождения:</td><td>{fmtDay(p.birthday)}</td></tr>}
                  {p.location && <tr><td>Местоположение:</td><td>{p.location}</td></tr>}
                </tbody>
              </table>
              <br />
              <table className="vis" width="100%">
                <tbody>
                  <tr>
                    <th>Деревни</th>
                    <th>Координаты</th>
                    <th>Очки</th>
                  </tr>
                  {(p.villages ?? []).map((v) => (
                    <tr key={v.id}>
                      <td><a href={hashOf("info_village:" + v.id)} onClick={(e) => go(e, "info_village:" + v.id)}>{v.name}</a></td>
                      <td>{`${v.x}|${v.y} ${continentOf(v)}`}</td>
                      <td>{fmt(v.points)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                <a href={hashOf(p.own ? "info_player:stats_own" : "info_player:s_" + p.name)} onClick={(e) => go(e, p.own ? "info_player:stats_own" : "info_player:s_" + p.name)}>» Статистика</a>
                {!p.own && (
                  <>
                    <br />
                    <a href={hashOf("mail:new_" + p.name)} onClick={(e) => go(e, "mail:new_" + p.name)}>» Отправить сообщение</a>
                  </>
                )}
                {p.own && (
                  <>
                    <br />
                    <a href={hashOf("settings:profile")} onClick={(e) => go(e, "settings:profile")}>» Изменить профиль</a>
                  </>
                )}
              </p>
            </td>
            <td valign="top">
              <table className="vis" width="100%">
                <tbody>
                  <tr>
                    <th>Текст профиля</th>
                  </tr>
                  <tr>
                    <td>
                      {p.description ? paragraphs.map((line, i) => <div key={i}>{line || " "}</div>) : <span className="inactive">{p.own ? "Вы пока ничего не рассказали о себе." : "Этот игрок пока ничего не рассказал о себе."}</span>}
                    </td>
                  </tr>
                </tbody>
              </table>
              <br />
              <table className="vis" width="100%">
                <tbody>
                  <tr>
                    <th>Достижения ({p.achievements.reduce((n, a) => n + a.level, 0)} уровней)</th>
                  </tr>
                  <tr>
                    <td>
                      {p.achievements.length === 0 && <span className="inactive">Пока нет достижений.</span>}
                      {p.achievements.map((a) => (
                        <span key={a.key} title={`${a.name} (уровень ${a.level}/${a.maxLevel})`} style={{ display: "inline-block", marginRight: 4, cursor: "pointer" }}
                          onClick={(e) => p.own && go(e, "info_player:awards")}>
                          <AwardImage icon={a.icon} level={a.level} />
                        </span>
                      ))}
                      <div style={{ clear: "both" }} />
                    </td>
                  </tr>
                  {p.own && (
                    <tr>
                      <td><a href={hashOf("info_player:awards")} onClick={(e) => go(e, "info_player:awards")}>» Все достижения</a></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}
