/* templates ally/members_rights.php: privileges and title of one member (reached with "Rights and Titles"). */
import { useState } from "react";
import { api } from "../../api";
import { RIGHT_ROLES } from "./common";

const LABEL = { found: "Основатель", lead: "Лидер", invite: "Приглашения", diplomacy: "Дипломатия", mass_mail: "Рассылка",
  forum_mod: "Модератор внутреннего форума", internal_forum: "Внутренний форум", trusted_member: "Доверенный участник" };
// the original left these three descriptions as untranslated "Lang todos" placeholders; short real texts here
const DESC = {
  invite: "Может приглашать игроков в племя и отзывать приглашения.",
  diplomacy: "Может управлять отношениями с другими племенами и изменять описание племени.",
  mass_mail: "Может отправлять всем участникам племени круговые письма (Почта → Круговое письмо).",
  forum_mod: "Может модерировать внутренний форум: редактировать и удалять сообщения, закрывать и перемещать темы.",
  internal_forum: "Может читать и писать во внутреннем форуме.",
  trusted_member: "Имеет доступ к скрытым форумам племени.",
};

export function Rights({ state, memberId, run, back }) {
  const member = state.members.find((m) => m.id === memberId);
  const [roles, setRoles] = useState(() => new Set(member?.roles ?? []));
  const [title, setTitle] = useState(member?.title ?? "");
  const [outside, setOutside] = useState(!!member?.titleOutside);
  if (!member) return null;

  const founder = roles.has("found");
  const leader = roles.has("lead") || founder;
  const toggle = (role) => setRoles((prev) => {
    const set = new Set(prev);
    if (set.has(role)) set.delete(role);
    else set.add(role);
    if (role === "found" && !set.has("found")) set.delete("lead");
    return set;
  });
  const submit = async (e) => {
    e.preventDefault();
    if (await run(() => api.tribeRights(member.id, [...roles], title, outside))) back();
  };
  const box = (role, disabled) => (
    <label>
      <h5>
        <input type="checkbox" checked={disabled || roles.has(role)} disabled={disabled} id={`player[${role}]`} name={`player[${role}]`}
          onChange={() => toggle(role)} />{" "}
        <span title={LABEL[role]} className={"icon ally " + (role === "found" ? "founder" : role)} /> {LABEL[role]}
      </h5>
    </label>
  );
  return (
    <div id="ally_content">
      <h3>Изменение прав игрока {member.name}</h3>
      <p>Здесь можно назначать права участникам племени. Права основателя следует давать только тем игрокам, которых вы очень хорошо знаете и которым полностью доверяете.</p>
      <form method="post" onSubmit={submit}>
        {box("found", false)}
        <p>Назначает игрока основателем. Основатель обладает всеми правами племени: может распустить или переименовать племя, указать сайт и IRC-канал, управлять форумом и назначать других участников основателями.</p>
        {box("lead", founder)}
        <p>Лидеры могут назначать права и звания другим участникам, а также исключать их из племени. Они также могут получать дополнительные права от основателя.</p>
        {RIGHT_ROLES.map((role) => (
          <div key={role}>
            {box(role, leader)}
            <p>{DESC[role]}</p>
          </div>
        ))}
        <h3>Звание</h3>
        <p>
          Звание в племени: <input type="text" value={title} maxLength="24" name="player[title]" onChange={(e) => setTitle(e.target.value)} />
        </p>
        <label>
          <h5>
            <input type="checkbox" checked={outside} id="player[external_title]" name="player[external_title]" onChange={(e) => setOutside(e.target.checked)} />
            Показывать звание другим игрокам
          </h5>
        </label>
        <p>
          <input className="btn" type="submit" value="ОК" />
        </p>
      </form>
    </div>
  );
}
