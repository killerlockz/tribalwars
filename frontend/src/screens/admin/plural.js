const RU_NOUNS = Object.freeze({
  village: ["деревня", "деревни", "деревень"],
  player: ["игрок", "игрока", "игроков"],
  "NPC-игрок": ["NPC-игрок", "NPC-игрока", "NPC-игроков"],
  "NPC player": ["NPC-игрок", "NPC-игрока", "NPC-игроков"],
  account: ["учётная запись", "учётные записи", "учётных записей"],
  tribe: ["племя", "племени", "племён"],
  member: ["участник", "участника", "участников"],
  report: ["отчёт", "отчёта", "отчётов"],
  dialog: ["диалог", "диалога", "диалогов"],
  "диалог": ["диалог", "диалога", "диалогов"],
  warning: ["предупреждение", "предупреждения", "предупреждений"],
  "предупреждение": ["предупреждение", "предупреждения", "предупреждений"],
  entry: ["запись", "записи", "записей"],
});

const pluralRules = new Intl.PluralRules("ru");

export function plural(n, nounKey) {
  const forms = RU_NOUNS[nounKey];
  if (!forms) {
    throw new Error(`Не заданы русские формы склонения для ключа «${nounKey}».`);
  }

  const count = n == null ? "-" : Math.round(Number(n)).toLocaleString("ru-RU");
  const category = pluralRules.select(Number(n));
  const index = category === "one" ? 0 : category === "few" ? 1 : 2;
  return `${count} ${forms[index]}`;
}

export const pluralNounKeys = Object.freeze(Object.keys(RU_NOUNS));
