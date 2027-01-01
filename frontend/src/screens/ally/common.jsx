// Shared bits of the tribe (screen=ally) pages.
import { useState } from "react";
import { hashOf } from "../../lib/nav";

export const thousands = (n) => String(Math.floor(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Player / tribe links go through the app's router (game.php?screen=info_player&id=… in the original). */
export const PlayerLink = ({ name, go }) => (
  <a href={hashOf("info_player:p_" + name)} onClick={(e) => go(e, "info_player:p_" + name)}>{name}</a>
);
export const TribeLink = ({ id, tag, go, children }) => (
  <a href={hashOf("info_ally:" + id)} onClick={(e) => go(e, "info_ally:" + id)}>{children ?? tag}</a>
);

// event texts of the original (game.ally.events.N); {fromPlayer}/{toPlayer}/{toTribe} become links
const EVENT_TEXT = {
  1: "Племя основано игроком {fromPlayer}.",
  2: "{fromPlayer} изменил внутреннее объявление.",
  3: "Племя заключило союз с {toTribe}.",
  4: "Племя заключило пакт о ненападении с {toTribe}.",
  5: "Племя объявило племя {toTribe} врагом.",
  6: "{fromPlayer} пригласил игрока {toPlayer} в племя.",
  7: "{fromPlayer} изменил настройки племени.",
  8: "{fromPlayer} отозвал приглашение для игрока {toPlayer}.",
  9: "{fromPlayer} изменил права и звание игрока {toPlayer}.",
  10: "{fromPlayer} покинул племя.",
  11: "{fromPlayer} исключил игрока {toPlayer} из племени.",
  12: "{fromPlayer} изменил описание племени.",
  13: "{fromPlayer} вступил в племя.",
  14: "{fromPlayer} отклонил приглашение.",
  666: "Племя прекратило отношения с {toTribe}.",
};

export function EventMessage({ event, go }) {
  const parts = (EVENT_TEXT[event.type] ?? "").split(/(\{fromPlayer\}|\{toPlayer\}|\{toTribe\})/);
  return (
    <>
      {parts.map((p, i) => {
        if (p === "{fromPlayer}") return <PlayerLink key={i} name={event.from} go={go} />;
        if (p === "{toPlayer}") return <PlayerLink key={i} name={event.to} go={go} />;
        if (p === "{toTribe}") return <TribeLink key={i} id={event.toTribeId} tag={event.toTribeTag} go={go} />;
        return p;
      })}
    </>
  );
}

/** Two-digit day.month and hour:minute, the way the log shows them. */
export function eventDate(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return [`${p(d.getDate())}.${p(d.getMonth() + 1)}`, `${p(d.getHours())}:${p(d.getMinutes())}`];
}

/** Text input state helper. */
export const useField = (initial) => {
  const [v, setV] = useState(initial);
  return [v, (e) => setV(e.target.value), setV];
};

// privilege columns of the member table, in the original's order
export const RIGHT_ROLES = ["invite", "diplomacy", "mass_mail", "forum_mod", "internal_forum", "trusted_member"];
