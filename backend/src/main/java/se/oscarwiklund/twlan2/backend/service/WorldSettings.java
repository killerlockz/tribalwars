package se.oscarwiklund.twlan2.backend.service;

import se.oscarwiklund.twlan2.backend.domain.World;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Catalog of per-world settings (the original world.json options plus a few of our own). Values are
// stored per world as strings; missing keys fall back to the default here. `implemented` = the game
// actually uses the value today; the rest are stored so worlds can already be configured like the original's.
public final class WorldSettings {

    public record Setting(String key, String label, String group, String type, String defaultValue,
                          List<String> options, Double min, Double max, boolean implemented, String help) {}

    private static final List<Setting> CATALOG = new ArrayList<>();
    private static final Map<String, Setting> BY_KEY = new LinkedHashMap<>();

    private static void add(String key, String label, String group, String type, String def, boolean implemented, String help) {
        add(key, label, group, type, def, null, null, null, implemented, help);
    }

    private static void add(String key, String label, String group, String type, String def, List<String> options,
                            Double min, Double max, boolean implemented, String help) {
        Setting s = new Setting(key, label, group, type, def, options, min, max, implemented, help);
        CATALOG.add(s);
        BY_KEY.put(key, s);
    }

    static {
        add("description", "Описание", "Общие", "text", "", true, "Отображается на странице присоединения к миру.");
        add("register", "Регистрация открыта", "Общие", "boolean", "true", true, "Если отключено, новые игроки не смогут присоединиться к этому миру.");
        add("startWood", "Начальное дерево", "Общие", "number", "1000", null, 0.0, 1_000_000.0, true, "Количество дерева в новой деревне.");
        add("startClay", "Начальная глина", "Общие", "number", "1000", null, 0.0, 1_000_000.0, true, "Количество глины в новой деревне.");
        add("startIron", "Начальное железо", "Общие", "number", "1000", null, 0.0, 1_000_000.0, true, "Количество железа в новой деревне.");
        add("unitsSpeed", "Скорость войск", "Скорость", "number", "1", null, 0.01, 100_000.0, true, "Множитель скорости передвижения войск, применяемый дополнительно к скорости мира.");
        add("buildqueueStart", "Бесплатные ячейки очереди строительства", "Здания", "number", "5", null, 1.0, 100.0, true, "Количество заказов в очереди строительства до применения надбавки к стоимости ресурсов.");
        add("buildqueueMultiply", "Коэффициент стоимости очереди строительства", "Здания", "number", "1.25", null, 1.0, 10.0, true, "Множитель стоимости ресурсов для каждого заказа сверх бесплатных ячеек очереди. Увеличивается стоимость ресурсов, а не время строительства.");
        add("buildMainFactor", "Коэффициент строительства главного здания", "Здания", "number", "1.05", null, 1.0, 2.0, true, "Каждый уровень главного здания делит время строительства на это значение.");
        add("morale", "Мораль", "Бой", "select", "points", List.of("off", "points", "time"), null, null, true, "Влияние морали на атаки игроков с намного меньшим количеством очков. Варианты «очки» и «время» работают одинаково.");
        add("basicDefense", "Базовая защита", "Бой", "number", "20", null, 0.0, 1000.0, true, "Базовая защита каждой деревни, добавляемая к защите её войск.");
        add("nightBonus", "Ночной бонус", "Бой", "number", "2", null, 1.0, 10.0, true, "Множитель защиты в ночные часы.");
        add("nightStart", "Начало ночи", "Бой", "text", "22:00", true, "Формат чч:мм (время сервера).");
        add("nightEnd", "Конец ночи", "Бой", "text", "08:00", true, "Формат чч:мм (время сервера).");
        add("beginnerProtection", "Защита новичков (мин.)", "Бой", "number", "2880", null, 0.0, 100_000.0, true, "Игроков нельзя атаковать, пока с момента создания их аккаунта не пройдёт указанное количество минут.");
        add("npcDifficulty", "Сложность NPC", "NPC", "select", "normal", List.of("off", "passive", "normal", "hard", "brutal"), null, null, true, "Определяет поведение NPC. «Без атак» — NPC строят деревни, но не отправляют нападения. «Пассивный» — создают активный фон, нападают на варварские деревни и других NPC. «Обычный» — разведывают перед атакой, замечают и уклоняются от нападений, захватывают варварские деревни. «Сложный» — фармят варварские деревни, отвечают на нападения, просят помощи у соплеменников, захватывают деревни NPC и игроков, кроме последней. «Беспощадный» — действуют быстро и точно, своевременно обнаруживают и отражают атаки, могут захватить даже последнюю деревню игрока. Выбор целей зависит от скрытого уровня враждебности NPC: его повышают нападения на NPC, близость соседних деревень (для территориальных NPC) и дипломатия племён; со временем он снижается.");
        add("npcConquest", "Захват деревень игроков NPC", "NPC", "select", "auto", List.of("auto", "never", "not-last", "anything"), null, null, true, "Определяет, могут ли NPC захватывать деревни игроков. «По уровню сложности» — решение зависит от сложности NPC. «Запрещён» — доступны только варварские деревни и деревни NPC. «Кроме последней деревни» — можно захватывать любые деревни, кроме последней деревни игрока. «Любые деревни» — можно захватить и последнюю деревню игрока; после этого аккаунту потребуется снова присоединиться к миру.");
        add("npcStartCount", "Количество NPC при запуске мира", "NPC", "number", "20", null, 0.0, 500.0, true, "В первые минуты после запуска мир постепенно заполняется NPC до указанного количества. Новые NPC продолжают появляться и в течение первых недель. Значение 0 отключает начальное заполнение, остаётся только постепенное появление NPC.");
        add("npcMaxSkill", "Максимальный навык новых NPC (%)", "NPC", "number", "100", null, 0.0, 100.0, true, "Ограничивает навык вновь созданных NPC. Например, при значении 50 % NPC с расчётным навыком 80 получит навык 40. Навыки существующих NPC не меняются; их можно настроить на странице управления ИИ NPC. Навык, заданный вручную при создании NPC, сохраняется.");
        add("npcMaxStartDevelopment", "Максимальное развитие новых NPC (%)", "NPC", "number", "40", null, 0.0, 100.0, true, "NPC, самостоятельно присоединяющиеся к миру, получают деревню со случайным уровнем развития от 0 до указанного значения.");
        add("npcRhythm", "Распорядок дня NPC", "NPC", "boolean", "true", true, "NPC соблюдают распорядок, похожий на распорядок реальных игроков: большинство отдыхает ночью, а активные NPC периодически заходят короткими сессиями, например после завершения строительства или найма. Если отключено, NPC активны постоянно.");
        add("npcAchievements", "Достижения NPC", "NPC", "select", "off", List.of("off", "levels", "full"), null, null, true, "Определяет, получают ли NPC достижения за те же игровые события, что и реальные игроки. «Отключены» — NPC не получают достижений. «Уровни достижений» — NPC открывают уровни и отображаются в рейтинге и профиле достижений, но не участвуют в ежедневных наградах. «Полные достижения» — NPC также соревнуются за ежедневные награды.");
        add("npcGrudgeHalfLifeHours", "Период полураспада враждебности NPC (ч)", "NPC", "number", "168", null, 1.0, 100_000.0, true, "Время, за которое враждебность NPC уменьшается вдвое. Отсчёт ведётся в часах мира (реальное время умножается на скорость мира, учитываемую максимум до 50). При скорости мира 1 значение 168 соответствует одной неделе.");
        add("warScoutPauseHours", "Перерыв в разведке NPC (ч)", "NPC", "number", "24", null, 0.0, 10_000.0, true, "Если разведка деревни игрока дважды подряд не удалась, NPC приостанавливает разведку этой деревни на указанное количество реальных часов и в это время атакует её, ориентируясь на предположительные данные.");
        add("warAttacksPerHour", "Атаки NPC в час", "NPC", "number", "5", null, 0.0, 1000.0, true, "Максимальное количество атак NPC, которые могут прибыть в деревни игроков за один час суммарно от всех NPC. Группа знати считается одной атакой, разведывательные походы не учитываются. Значение 0 снимает ограничение.");
        add("warNoNightAttacks", "Запрет ночных атак NPC", "NPC", "boolean", "true", true, "NPC не отправляют обычные атаки, полные атаки и группы знати на реальных игроков, если прибытие приходится на ночные часы. Разведывательные походы разрешены.");
        add("fakeLimit", "Ограничение ложных атак", "Бой", "boolean", "true", true, "Каждая ваша деревня может отправить не более трёх небольших атак (суммарно менее 10 единиц населения войск) на одну и ту же деревню за 24 часа. Это приближённая реализация правила в стиле классической Tribal Wars.");
        add("attackSelf", "Атака собственных деревень", "Бой", "boolean", "true", true, "Разрешает или запрещает атаковать другие деревни, принадлежащие тому же аккаунту.");
        add("supportTargets", "Цели подкрепления", "Бой", "select", "any", List.of("any", "tribe"), null, null, true, "Определяет, в какие деревни можно отправлять подкрепления. «Любые деревни» — включая варварские. «Своё племя» — только собственные деревни и деревни участников вашего племени; при выходе из племени подкрепления возвращаются домой.");
        add("destroyBuildings", "Разрушение зданий", "Бой", "boolean", "true", true, "Тараны и катапульты могут разрушать стену и другие здания.");
        add("researchSystem", "Система исследований", "Войска", "select", "simple", List.of("off", "simple", "advanced"), null, null, true, "«Без исследований» — все войска доступны для найма без исследований. «Упрощённая» — каждое войско либо исследовано, либо нет. «Расширенная» — в текущей реализации работает так же, как упрощённая.");
        add("farmRule", "Правило фарма", "Войска", "boolean", "false", true, "Запрещает атаковать реального игрока, если в его деревне менее одной пятой очков по сравнению с деревней атакующего. Это приближённое правило в стиле классической Tribal Wars; на варварские деревни оно не распространяется.");
        add("knightActive", "Паладин", "Войска", "boolean", "true", true, "Определяет, доступен ли найм паладина в этом мире.");
        add("noblemanSystem", "Система найма знати", "Знать", "select", "coins", List.of("off", "coins", "packages"), null, null, true, "«Отключена» — знать недоступна. В текущей реализации используется система золотых монет; вариант с пакетами ресурсов работает так же, как система монет.");
        add("noblemanRange", "Дальность перемещения знати", "Знать", "number", "1000", null, 1.0, 10_000.0, true, "Максимальное расстояние, на которое может отправиться знатный воин для захвата деревни.");
        add("noblemanMinDecrease", "Минимальное снижение лояльности за атаку знатью", "Знать", "number", "20", null, 0.0, 100.0, true, "Успешная атака с участием знати снижает лояльность один раз на случайную величину между минимальным и максимальным значениями, независимо от числа отправленных знатных воинов.");
        add("noblemanMaxDecrease", "Максимальное снижение лояльности за атаку знатью", "Знать", "number", "35", null, 0.0, 100.0, true, "Верхняя граница случайного снижения лояльности при успешной атаке с участием знати. Фактическое снижение выбирается в диапазоне от минимального до максимального значения.");
        add("coinWood", "Золотая монета: дерево", "Знать", "number", "28000", null, 0.0, 100_000_000.0, true, "Количество дерева, необходимое для чеканки одной золотой монеты.");
        add("coinClay", "Золотая монета: глина", "Знать", "number", "30000", null, 0.0, 100_000_000.0, true, "Количество глины, необходимое для чеканки одной золотой монеты.");
        add("coinIron", "Золотая монета: железо", "Знать", "number", "25000", null, 0.0, 100_000_000.0, true, "Количество железа, необходимое для чеканки одной золотой монеты.");
        add("loyaltyIncrease", "Восстановление лояльности в час", "Знать", "number", "1", null, 0.0, 100.0, true, "Количество очков лояльности, восстанавливаемое за час с учётом скорости мира.");
        add("npcTribes", "Племена NPC", "Племена", "boolean", "true", true, "NPC создают племена, приглашают друг друга, устанавливают отношения с другими племенами и иногда приглашают вас присоединиться.");
        add("npcMarket", "Рынок NPC", "Рынок", "boolean", "true", true, "Деревни NPC с рынком выставляют торговые предложения, которые вы можете принять, а также иногда принимают ваши выгодные предложения.");
        add("npcTribeApply", "Заявки NPC в племена", "Племена", "boolean", "true", true, "NPC без племени подают заявки в племена, где есть свободные места, в том числе в ваше племя, если приём заявок открыт. Племена под управлением NPC также принимают заявки, на которые отвечает их предводитель.");
        add("npcTribeRequirements", "Требования к очкам для NPC", "Племена", "boolean", "true", true, "Племена под управлением NPC, в которых не менее пяти участников, принимают только игроков с достаточным количеством очков. Порог рассчитывается по среднему количеству очков у более слабой половины участников с учётом указанного ниже процента.");
        add("npcTribeRequirementPercent", "Требование к очкам (%)", "Племена", "number", "100", null, 0.0, 300.0, true, "Требуемая доля от рассчитанного среднего количества очков: 100 — столько же очков, 50 — половина. Значение 0 отключает требование.");
        add("tribeMemberLimit", "Ограничение числа участников племени", "Племена", "number", "15", null, 1.0, 1000.0, true, "Максимальное количество участников племени.");
        add("mapSize", "Размер карты", "Карта", "number", "1000", null, 100.0, 5000.0, true, "Ограничивает координаты деревень диапазоном от 1 до размера карты минус 2 относительно центра (500|500).");
        add("mapDensity", "Плотность карты", "Карта", "number", "2.5", null, 0.1, 100.0, true, "Определяет плотность размещения деревень вокруг центра относительно стандартного значения. Значение 2,5 соответствует плотности оригинала; чем выше значение, тем плотнее расположены деревни.");
        add("bonusVillages", "Бонусные деревни", "Карта", "select", "better", List.of("off", "normal", "better"), null, null, true, "Некоторые варварские деревни получают бонус, который сохраняется после захвата: +100 % к производству одного ресурса, +30 % к производству всех трёх ресурсов, +10 % к вместимости фермы, +50 % к вместимости склада и числу торговцев либо ускорение найма в казарме, конюшне или мастерской. При обычной частоте бонус получает примерно каждая двенадцатая новая варварская деревня, при повышенной — каждая седьмая. Отключение скрывает бонусы, в том числе уже существующие. Настройка влияет только на вновь создаваемые деревни.");
        add("leftVillagesGrow", "Превращение заброшенных деревень в варварские (мин.)", "Карта", "number", "5000", null, 0.0, 1_000_000.0, true, "Деревни реального аккаунта становятся варварскими после указанного количества минут с момента последней активности (входа в игру или игрового действия). Значение 0 отключает проверку. При этом меняется только владелец деревни.");
        add("prodToSeconds", "Показывать производство в секунду от", "Отображение", "number", "600000", null, 1.0, 100_000_000.0, true, "Показывать производство в секунду, если часовая скорость производства не ниже указанного значения.");
        add("prodToMinutes", "Показывать производство в минуту от", "Отображение", "number", "10000", null, 1.0, 100_000_000.0, true, "Показывать производство в минуту, если часовая скорость производства не ниже указанного значения и ниже порога отображения производства в секунду.");
    }

    private WorldSettings() {}

    public static List<Setting> catalog() { return CATALOG; }

    public static Map<String, String> effective(World world) {
        Map<String, String> out = new LinkedHashMap<>();
        for (Setting s : CATALOG) out.put(s.key(), s.defaultValue());
        if (world != null) world.getSettings().forEach((k, v) -> { if (BY_KEY.containsKey(k)) out.put(k, v); });
        return out;
    }

    public static String get(World world, String key) {
        Setting s = BY_KEY.get(key);
        String own = world == null ? null : world.getSettings().get(key);
        return own != null ? own : (s == null ? null : s.defaultValue());
    }

    public static double number(World world, String key) {
        try {
            return Double.parseDouble(get(world, key));
        } catch (RuntimeException e) {
            return Double.parseDouble(BY_KEY.get(key).defaultValue());
        }
    }

    // The night bonus of a battle fought at this moment: by the server's clock, like nightStart/nightEnd.
    public static double nightFactor(World world, java.time.Instant at) {
        return isNight(world, java.time.LocalTime.ofInstant(at, java.time.ZoneId.systemDefault())) ? number(world, "nightBonus") : 1;
    }

    // Wraps past midnight.
    public static boolean isNight(World world, java.time.LocalTime now) {
        try {
            java.time.LocalTime start = java.time.LocalTime.parse(get(world, "nightStart"));
            java.time.LocalTime end = java.time.LocalTime.parse(get(world, "nightEnd"));
            if (start.equals(end)) return false;
            return start.isBefore(end) ? !now.isBefore(start) && now.isBefore(end) : !now.isBefore(start) || now.isBefore(end);
        } catch (RuntimeException e) {
            return false;
        }
    }

    public static boolean bool(World world, String key) {
        return "true".equalsIgnoreCase(get(world, key));
    }

    public static void apply(World world, Map<String, String> values) {
        if (values == null) return;
        for (var e : values.entrySet()) {
            Setting s = BY_KEY.get(e.getKey());
            if (s == null) throw new IllegalArgumentException("Неизвестный параметр мира: " + e.getKey());
            String v = e.getValue() == null ? "" : e.getValue().trim();
            switch (s.type()) {
                case "number" -> {
                    double d;
                    try { d = Double.parseDouble(v); } catch (NumberFormatException ex) {
                        throw new IllegalArgumentException(s.label() + ": укажите число.");
                    }
                    if (s.min() != null && d < s.min() || s.max() != null && d > s.max()) {
                        throw new IllegalArgumentException(s.label() + ": значение должно быть от " + s.min() + " до " + s.max() + ".");
                    }
                }
                case "boolean" -> {
                    if (!v.equals("true") && !v.equals("false")) throw new IllegalArgumentException(s.label() + ": допустимы значения «вкл.» или «выкл.».");
                }
                case "select" -> {
                    if (!s.options().contains(v)) throw new IllegalArgumentException(s.label() + ": выберите одно из допустимых значений.");
                }
                default -> { }
            }
            world.getSettings().put(s.key(), v);
        }
    }
}
