import { hashOf } from "../../lib/nav";
/* templates ally/header.php: the tribe's name and the mode menu (only the modes the viewer may use). */
export const ALLY_MODES = [
  ["overview", "Обзор", () => true],
  ["profile", "Профиль", () => true],
  ["members", "Участники", () => true],
  ["contracts", "Дипломатия", (me) => me.permissions.includes("diplomacy")],
  ["invite", "Набор", (me) => me.permissions.includes("invite")],
  ["forum", "Форум племени", () => true],
  ["wars", "Войны", () => true],
  ["properties", "Настройки племени", (me) => me.permissions.includes("found") || me.permissions.includes("diplomacy")],
];

export const allyModes = (me) => ALLY_MODES.filter(([, , allowed]) => allowed(me));

export function AllyHeader({ tribe, me, mode, go }) {
  return (
    <>
      <h2>{tribe.name}</h2>
      <table className="vis modemenu">
        <tbody>
          <tr>
            {allyModes(me).map(([m, label]) => (
              <td key={m} width="100" className={mode === m ? "selected" : undefined}>
                <a href={hashOf("ally:" + m)} onClick={(e) => go(e, "ally:" + m)}>{label}</a>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <br />
    </>
  );
}
