/* A battle report as BB code for the forum, tribe mail or messages: the same facts as the report screen (sides, troops
   and losses, luck, loot, damage, loyalty, scouting), written with the tags lib/bbcode.jsx renders. */
import { UNIT_LIST } from "./military";
import { buildingTypeName } from "./buildings";

// "Name (500|500) K55" -> "Name [coord]500|500[/coord] K55"
const village = (label) => String(label ?? "?").replace(/\((\d+)\|(\d+)\)/, "[coord]$1|$2[/coord]");
const player = (name) => (name ? `[player]${name}[/player]` : "---");

// [table] with a unit-icon head row and one row per {title: {unitId: n}}, only the units present in any row
function unitTable(rows) {
  const ids = UNIT_LIST.map((u) => u.id).filter((id) => Object.values(rows).some((r) => (r[id] ?? 0) > 0));
  if (!ids.length) return "нет";
  const head = `[**][||]${ids.map((id) => `[unit]${id}[/unit]`).join("[||]")}[/**]`;
  const body = Object.entries(rows).map(([title, r]) => `[*]${title}[|]${ids.map((id) => r[id] ?? 0).join("[|]")}`);
  return `[table]${head}${body.join("")}[/table]`;
}

/**
 * @param r the report
 * @param o the screen's derived values: subject, winner, attacker/defender names and labels, before/losses maps of
 *          both sides, showDefenderTroops, luck, loot {wood, clay, iron, total, max} (null when nothing was looted),
 *          ids: unit type map ({SPEAR: n}) -> unit id map ({spear: n}) for the scouted troops
 */
export function reportBBCode(r, o) {
  const out = [`[b]${o.subject}[/b]`, `Время: ${o.time}`, `[b]${o.winner} одержал победу[/b]`, ""];
  const luck = `Удача атакующего: ${o.luck > 0 ? "+" : ""}${o.luck}%`;
  out.push([luck, r.morale != null ? `Мораль: ${r.morale}%` : null, r.nightBonus > 100 ? `Ночной бонус: защита x${r.nightBonus / 100}` : null]
    .filter(Boolean).join("  "));
  out.push("", `[b]Атакующий:[/b] ${player(o.attacker)}`, `Откуда: ${village(o.fromLabel)}`);
  out.push(unitTable({ "Количество:": o.beforeA, "Потери:": o.lossesA }));
  out.push("", `[b]Защитник:[/b] ${player(o.defender)}`, `Цель: ${village(o.toLabel)}`);
  out.push(o.showDefenderTroops ? unitTable({ "Количество:": o.beforeD, "Потери:": o.lossesD })
    : "Не удалось получить сведения о численности вражеского войска.");
  const results = [];
  if (o.loot) results.push(`Добыча: дерево ${o.loot.wood}, глина ${o.loot.clay}, железо ${o.loot.iron} (${o.loot.total}/${o.loot.max})`);
  if (r.wallBefore != null && r.wallAfter != null && r.wallAfter < r.wallBefore)
    results.push(`Стена повреждена: уровень снижен с ${r.wallBefore} до ${r.wallAfter}`);
  for (const [type, levels] of Object.entries(r.buildingDamage ?? {}))
    if (type !== "WALL") results.push(`${buildingTypeName(type)} повреждено на ${levels} ур.`);
  if (r.loyaltyFrom != null && r.loyaltyTo != null)
    results.push(`Изменение лояльности: с ${Math.ceil(r.loyaltyFrom)} до ${Math.ceil(r.loyaltyTo)}${r.conquered ? ". Деревня захвачена." : ""}`);
  if (results.length) out.push("", ...results);
  const spy = r.spy;
  if (spy) {
    out.push("", "[b]Разведка[/b]", `Разведанные ресурсы: дерево ${spy.wood ?? 0}, глина ${spy.clay ?? 0}, железо ${spy.iron ?? 0}`);
    if (spy.level >= 2 && spy.buildings)
      out.push(`Здания: ${Object.entries(spy.buildings).map(([t, l]) => `${buildingTypeName(t)} ${l}`).join(", ")}`);
    if (spy.level >= 3) out.push("Войска в деревне:", unitTable({ "Количество:": o.ids(spy.unitsHome) }));
    if (spy.level >= 4) out.push("Войска за пределами деревни:", unitTable({ "Количество:": o.ids(spy.unitsAway) }));
  }
  return out.join("\n");
}
