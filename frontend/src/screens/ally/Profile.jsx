/* templates ally/profile.php: the tribe's numbers and description. Used for ally:profile (own tribe) and for
   info_ally:<id> / info_ally:t_<tag> — the original has no working info_ally page (its links say "page couldn't be
   found"), so that page is this same profile plus the member list. */
import { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import { BB } from "../../lib/bbcode";
import { TribeLogoImage } from "./TribeLogoImage";
import { PlayerLink, thousands } from "./common";
import { hashOf } from "../../lib/nav";

export function TribeProfile({ tribe, description, members, own, go, homepage, irc, logoRevision = tribe.logoRevision }) {
  const best40 = (members ?? []).slice().sort((a, b) => b.points - a.points).slice(0, 40).reduce((s, m) => s + m.points, 0);
  return (
    <div id="ally_content">
      <table>
        <tbody>
          <tr>
            <td valign="top">
              <table width="100%" className="vis">
                <tbody>
                  <tr>
                    <th colSpan="2">Сведения</th>
                  </tr>
                  <tr>
                    <td width="100">Название племени</td>
                    <td>{tribe.name}</td>
                  </tr>
                  <tr>
                    <td>Тег племени</td>
                    <td>{tribe.tag}</td>
                  </tr>
                  <tr>
                    <td>Количество участников</td>
                    <td>{tribe.members}</td>
                  </tr>
                  <tr>
                    <td>Очки 40 лучших игроков</td>
                    <td>{members ? thousands(best40) : ""}</td>
                  </tr>
                  <tr>
                    <td>Всего очков:</td>
                    <td>{thousands(tribe.points)}</td>
                  </tr>
                  <tr>
                    <td>Среднее количество очков:</td>
                    <td>{thousands(tribe.pointsPerPlayer)}</td>
                  </tr>
                  <tr>
                    <td>Место в рейтинге</td>
                    <td>{tribe.rank}</td>
                  </tr>
                  <tr>
                    <td>Уничтожено противников:</td>
                    <td className="tooltip" id="kill_info">{thousands(tribe.kills)}</td>
                  </tr>
                  {homepage && (
                    <tr>
                      <td>Сайт:</td>
                      <td><a href={/^https?:\/\//i.test(homepage) ? homepage : undefined} target="_blank" rel="noreferrer">{homepage}</a></td>
                    </tr>
                  )}
                  {irc && (
                    <tr>
                      <td>IRC-канал:</td>
                      <td>{irc}</td>
                    </tr>
                  )}
                  <tr>
                    <td align="center" colSpan="2">
                      <a href={hashOf("ally:members")} onClick={(e) => (own ? go(e, "ally:members") : e.preventDefault())}>
                        {" "}
                        Участники{" "}
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" className="no_bg" colSpan="2">
                      <br />
                      <hr />
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
            <td valign="top">
              {logoRevision && (
                <table width="300" className="vis" style={{ marginBottom: 6 }}>
                  <tbody>
                    <tr>
                      <th>Герб племени</th>
                    </tr>
                    <tr>
                      <td>
                        <div style={{ display: "flex", justifyContent: "center", padding: "4px 0" }}>
                          <TribeLogoImage id={tribe.id} revision={logoRevision} name={tribe.name} />
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
              <table width="300" className="vis">
                <tbody>
                  <tr>
                    <th>Описание</th>
                  </tr>
                  <tr>
                    <td align="center"><BB text={description} go={go} /></td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** The "apply" box under another tribe's profile: the form, or what has happened to the viewer's application. */
function ApplyBox({ profile, reload }) {
  const [text, setText] = useState(profile.applyTemplate ?? "");
  const [error, setError] = useState(null);
  const act = (fn) => fn().then(reload).catch((e) => setError(e.message));
  if (profile.invited) return <p>Это племя пригласило вас. Примите приглашение на странице «Племя».</p>;
  if (profile.applied) {
    return (
      <p>
        You have applied to this tribe and are waiting for an answer.{" "}
        <a href="#" onClick={(e) => { e.preventDefault(); act(() => api.tribeWithdrawApplication(profile.tribe.id)); }}>Отозвать заявку</a>
      </p>
    );
  }
  const asks = profile.requiredPoints > 0 && (
    <p>Для вступления в это племя требуется не менее {thousands(profile.requiredPoints)} очков. У вас {thousands(profile.yourPoints)} очков.</p>
  );
  if (!profile.canApply) return asks || null;
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); act(() => api.tribeApply(profile.tribe.id, text)); }}>
      {error && <font color="red">{error}</font>}
      {asks}
      <table className="vis" width="100%">
        <tbody>
          <tr>
            <th>Подать заявку в племя</th>
          </tr>
          <tr>
            <td>
              <textarea value={text} maxLength={2000} rows={6} style={{ width: "98%" }} onChange={(e) => setText(e.target.value)} />
            </td>
          </tr>
          <tr>
            <td><input className="btn" type="submit" value="Подать заявку" /></td>
          </tr>
        </tbody>
      </table>
    </form>
  );
}

/** screen=info_ally: any tribe of the world by id (`info_ally:5`) or tag (`info_ally:t_WLF`), with its member list. */
export function InfoAllyScreen({ id, go }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0); // bumped after an application is sent or withdrawn
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    setProfile(null);
    setError(null);
    const resolve = id && id.startsWith("t_")
      ? api.tribes().then((rows) => {
          const row = rows.find((r) => r.tag.toLowerCase() === id.slice(2).toLowerCase());
          if (!row) throw new Error("Племя не найдено.");
          return row.id;
        })
      : Promise.resolve(id);
    resolve.then((tid) => api.tribeProfile(tid)).then((p) => alive && setProfile(p)).catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [id, version]);

  if (error) return <div className="error_box">{error}</div>;
  if (!profile) return <p>Загрузка…</p>;
  return (
    <>
      <h2>{profile.tribe.name}</h2>
      <TribeProfile tribe={profile.tribe} description={profile.description} members={profile.members} own={profile.own} go={go}
        homepage={profile.homepage} irc={profile.irc} logoRevision={profile.logoRevision} />
      <table className="vis" width="100%">
        <tbody>
          <tr>
            <th>Игрок</th>
            <th>Очки</th>
            <th>Деревни</th>
          </tr>
          {profile.members.map((m) => (
            <tr key={m.id}>
              <td><PlayerLink name={m.name} go={go} />{m.title && m.titleOutside ? ` (${m.title})` : ""}</td>
              <td>{thousands(m.points)}</td>
              <td>{m.villages}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <br />
      <ApplyBox profile={profile} reload={reload} />
    </>
  );
}
