/* screen=ally for a player WITHOUT a tribe (templates ally/index.php): the invitations table and the "Establish tribe" form. */
import { useState } from "react";
import { api } from "../../api";
import { TribeLink } from "./common";

export function NoTribe({ state, run, go, error, village }) {
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const submit = (e) => {
    e.preventDefault();
    run(() => api.foundTribe(name, tag));
  };
  return (
    <>
      <h2>Племя</h2>
      <p>Чтобы вступить в племя, необходимо получить приглашение или подать заявку в племя, принимающее заявки (откройте его профиль из рейтинга племён).</p>
      <table width="100%">
        <tbody>
          <tr>
            <td width="45%" valign="top">
              <table width="100%" className="vis">
                <tbody>
                  <tr>
                    <th colSpan="3">Приглашения</th>
                  </tr>
                  {state.myInvitations.map((i) => (
                    <tr key={i.id}>
                      <td><TribeLink id={i.tribeId} tag={i.tribeName} go={go} /></td>
                      <td align="center"><a href="#" onClick={(e) => { e.preventDefault(); run(() => api.tribeAccept(i.id)); }}>Принять</a></td>
                      <td align="center"><a href="#" onClick={(e) => { e.preventDefault(); run(() => api.tribeReject(i.id)); }}>Отклонить</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>{" "}
              <br />
              {state.myApplications.length > 0 && (
                <>
                  <table width="100%" className="vis">
                    <tbody>
                      <tr>
                        <th colSpan="2">Ваши заявки</th>
                      </tr>
                      {state.myApplications.map((a) => (
                        <tr key={a.id}>
                          <td><TribeLink id={a.tribeId} tag={a.tribeName} go={go} /></td>
                          <td align="center"><a href="#" onClick={(e) => { e.preventDefault(); run(() => api.tribeWithdrawApplication(a.tribeId)); }}>Отозвать</a></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <br />
                </>
              )}
              <form method="post" action={`game.php?village=${village.id}&screen=ally&action=create`} onSubmit={submit}>
                <table width="100%" className="vis">
                  <tbody>
                    <tr>
                      {error && <font color="red">{error}</font>}
                      <th colSpan="2">Создать племя</th>
                    </tr>
                    <tr>
                      <td>Название племени:</td>
                      <td><input type="text" name="name" value={name} onChange={(e) => setName(e.target.value)} /></td>
                    </tr>
                    <tr>
                      <td>
                        Тег племени:
                        <br />
                        (не более 6 символов)
                      </td>
                      <td><input type="text" maxLength="6" name="tag" value={tag} onChange={(e) => setTag(e.target.value)} /></td>
                    </tr>
                    <tr>
                      <td colSpan="2">
                        <input type="submit" style={{ fontSize: "10pt" }} value="Создать племя" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </form>
            </td>
            <td />
          </tr>
        </tbody>
      </table>
    </>
  );
}
