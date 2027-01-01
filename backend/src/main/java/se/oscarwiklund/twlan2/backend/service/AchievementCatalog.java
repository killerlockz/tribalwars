package se.oscarwiklund.twlan2.backend.service;

import java.util.ArrayList;
import java.util.List;

// Every achievement of Tribal Wars (https://support.innogames.com/kb/TribalWars/en_DK/5345), grouped like the
// knowledge-base page. Each has up to four levels; thresholds[0] is the first level's target, the description
// shows the target of the level being worked on in place of {n}.
//
// Only achievements with a metric can be earned in this game — the others need features TWLAN2 does not have
// (quests, paladin levels, premium, events, ...) and are listed as unavailable.
public final class AchievementCatalog {

    public record Def(String key, String category, String group, String name, String description, String icon,
                      long[] thresholds, String metric, boolean lowerIsBetter) {
        public boolean tracked() { return metric != null; }
        public int maxLevel() { return thresholds.length; }
    }

    public static final String DAILY = "Daily";
    public static final String COMBAT = "Combat";
    public static final String SOCIAL = "Social";
    public static final String GROWTH = "Growth";
    public static final String OTHER = "Other";

    private static final List<Def> ALL = new ArrayList<>();

    private static void add(String category, String group, String key, String name, String description, String icon, String metric, boolean lowerIsBetter, long... thresholds) {
        ALL.add(new Def(key, category, group, name, description, icon, thresholds, metric, lowerIsBetter));
    }

    private static void a(String category, String key, String name, String description, String icon, String metric, long... thresholds) {
        add(category, null, key, name, description, icon, metric, false, thresholds);
    }

    private static void other(String group, String key, String name, String description, String icon, long... thresholds) {
        add(OTHER, group, key, name, description, icon, null, false, thresholds);
    }

    static {
        // ---- daily ------------------------------------------------------------------------------------------
        a(DAILY, "attacker_of_day", "Нападающий дня", "Уничтожьте больше всего войск в этом мире в роли нападающего", "award10", "won_attacker_day", 1);
        a(DAILY, "defender_of_day", "Защитник дня", "Уничтожьте больше всего войск в этом мире в роли защитника", "award11", "won_defender_day", 1);
        a(DAILY, "looter_of_day", "Грабитель дня", "Награбьте больше всего ресурсов в этом мире", "farmer_of_the_day", "won_looter_day", 1);
        a(DAILY, "plunderer_of_day", "Мародёр дня", "Ограбьте больше всего деревень в этом мире", "award12", "won_plunderer_day", 1);
        a(DAILY, "great_power_of_day", "Великая сила дня", "Захватите больше всего деревень в этом мире", "award9", "won_conquer_day", 1);
        a(DAILY, "supporter_of_day", "Помощник дня", "Уничтожьте больше всего войск в этом мире, оказывая поддержку", "award13", "won_supporter_day", 1);
        a(DAILY, "gatherer_of_day", "Собиратель дня", "Добудьте больше всего ресурсов в этом мире при сборе припасов", "farmer_of_the_day", null, 1);

        // ---- combat -----------------------------------------------------------------------------------------
        a(COMBAT, "unlucky_fellow", "Неудачник", "Не сумейте захватить деревню, снизив её лояльность лишь до +1", "award15", "unlucky", 1);
        a(COMBAT, "lucky_fellow", "Счастливчик", "Захватите деревню, снизив её лояльность ровно до 0", "award14", "lucky", 1);
        a(COMBAT, "victim", "Жертва", "Потеряйте деревню в течение недели после окончания защиты новичка", "award19", "conquered_after_protection", 1);
        a(COMBAT, "self_conquest", "Самозахват", "Захватите собственную деревню — покажите, кто здесь главный", "award18", "self_conquest", 1);
        a(COMBAT, "warlord", "Полководец", "Атакуйте {n} разных игроков", "warmonger", "targets", 10, 25, 100, 250);
        a(COMBAT, "demolisher", "Разрушитель", "Разрушьте {n} уровней зданий с помощью катапульт", "demolisher", "building_levels_destroyed", 25, 250, 2500, 10000);
        a(COMBAT, "death_of_a_hero", "Гибель героя", "Потеряйте {n} своих воинов, оказывая поддержку другим деревням", "award6", "support_losses", 1000, 7500, 20000, 100000);
        a(COMBAT, "plunderer", "Мародёр", "Ограбьте другие деревни {n} раз", "award4", "plunders", 10, 100, 1000, 10000);
        a(COMBAT, "nobles_faith", "Гибель дворян", "Уничтожьте {n} дворян", "nobles_faith", "nobles_killed", 1, 25, 100, 500);
        a(COMBAT, "noble_claims", "Успешные захваты", "Захватите {n} деревень с помощью дворян", "award5", "conquests", 5, 25, 50, 100);
        a(COMBAT, "robber", "Грабитель", "Награбьте {n} ресурсов", "award2", "loot", 500, 10000, 1000000, 100000000);
        a(COMBAT, "scout_hunter", "Охотник на разведчиков", "Отразите {n} атак разведчиков", "scout_hunter", "scout_defended", 25, 50, 250, 500);
        a(COMBAT, "reliable_commander", "Надёжный командир", "Помогите другому игроку в {n} сражениях", "reliable_commander", "support_battles", 50, 100, 500, 3000);
        a(COMBAT, "conquest", "Завоеватель", "Захватите {n} деревень", "award3", "conquests", 5, 50, 500, 1000);
        a(COMBAT, "master_of_the_battlefield", "Повелитель поля боя", "Полностью уничтожьте {n} вражеских армий", "master_of_the_battlefield", "armies", 25, 250, 1000, 2500);
        a(COMBAT, "wallbreaker", "Разрушитель стен", "Разрушьте {n} уровней стены с помощью таранов", "wallbreaker", "wall_levels_destroyed", 25, 250, 2500, 10000);
        a(COMBAT, "stronghold_crusher", "Разрушитель крепости", "Понизьте уровень крепости {n} раз", "award20", null, 10, 40, 70, 100);
        a(COMBAT, "leader", "Лидер", "Уничтожьте в общей сложности {n} вражеских воинов", "award16", "kills", 10000, 100000, 1000000, 20000000);
        a(COMBAT, "self_attack", "Самоатака", "Атакуйте себя и потеряйте более {n} воинов в одном сражении", "award17", "self_attack_max", 10, 100, 1000, 10000);

        // ---- social -----------------------------------------------------------------------------------------
        a(SOCIAL, "educated", "Образованный", "Завершите обучение под руководством наставника", "dummy", null, 1);
        a(SOCIAL, "philanthropist", "Благотворитель", "Подарите премиум-подписку {n} игрокам", "dummy", null, 1, 5, 15, 30);
        a(SOCIAL, "successful_recruitment", "Успешный набор", "Пригласите {n} друзей", "dummy", null, 1, 5, 10, 25);
        a(SOCIAL, "mentor", "Наставник", "Помогите {n} ученикам завершить обучение", "dummy", null, 1, 3, 5, 8);
        a(SOCIAL, "brothers_in_arms", "Братья по оружию", "Состоять в одном племени {n} дней подряд", "brothers_in_arms", "tribe_days", 30, 60, 180, 360);
        a(SOCIAL, "beloved_friend", "Верный друг", "Заведите {n} друзей", "beloved_friends", "friends", 5, 15, 50, 100);

        // ---- growth -----------------------------------------------------------------------------------------
        a(GROWTH, "wealth_in_gold", "Богатство в золоте", "Отчеканьте {n} золотых монет", "wealth_comes_in_gold", "coins_minted", 50, 500, 5000, 50000);
        a(GROWTH, "market_guru", "Мастер торговли", "Совершите {n} сделок на рынке", "market_guru", "market_trades", 10, 100, 500, 1000);
        a(GROWTH, "master_of_quests", "Мастер заданий", "Выполните {n} заданий", "dummy", null, 40);
        a(GROWTH, "out_of_time", "Вне времени", "Используйте мгновенное завершение {n} раз", "award7", "instant", 15, 100, 2000, 8000);
        a(GROWTH, "architect", "Архитектор", "Постройте в общей сложности {n} уровней зданий", "award13", "levels", 10, 150, 5000, 100000);
        a(GROWTH, "recruitment_drive", "Массовый набор", "Наймите в общей сложности {n} воинов", "recruit", "recruited", 20, 5000, 50000, 1000000);
        a(GROWTH, "librarian", "Библиотекарь", "Найдите {n} уникальных книг навыков", "dummy", null, 3, 6, 9, 12);
        a(GROWTH, "gatherer", "Собиратель", "Добудьте {n} ресурсов при сборе припасов", "award2", null, 1000, 10000, 10000000, 100000000);
        a(GROWTH, "score_champion", "Чемпион по очкам", "Поднимитесь в рейтинге и наберите {n} очков", "award1", "points", 100, 5000, 100000, 10000000);
        add(GROWTH, null, "top_scorer", "Лучший игрок", "Войдите в число {n} лучших игроков мира", "award8", "rank_world", true, 1000, 100, 20, 1);
        add(GROWTH, null, "continent_scorer", "Лучший на континенте", "Войдите в число {n} лучших игроков континента", "award7", "rank_continent", true, 100, 30, 5, 1);
        a(GROWTH, "band_of_brothers", "Братство", "Имейте {n} паладинов", "dummy", null, 2, 4, 8, 10);
        a(GROWTH, "paladins_level", "Уровень паладина", "Повышайте уровень паладина до {n}", "dummy", null, 5, 10, 20, 30);
        a(GROWTH, "accomplished_student", "Прилежный ученик", "Развивайте навыки паладина до суммарного уровня {n}", "dummy", null, 15, 50, 100, 300);
        a(GROWTH, "treasury", "Место ему в сокровищнице", "Получите {n} реликвий", "royalty_tinkerer", null, 10, 40, 70, 130);
        a(GROWTH, "archeologist", "Археолог", "Найдите {n} уникальных реликвий", "royalty_monster_hunter", null, 2, 6, 10, 15);
        a(GROWTH, "fortune_and_glory", "Богатство и слава", "Экипируйте {n} реликвий", "royalty_rescue_royalty", null, 2, 4, 8, 10);
        a(GROWTH, "merger", "Вы коллекционер?", "Улучшите {n} реликвий", "royalty_tinkerer", null, 5, 10, 20, 40);

        // ---- other ------------------------------------------------------------------------------------------
        other("Общие", "resurrection", "Возрождение", "Начните игру заново в этом мире {n} раз", "award9", 5);
        add(OTHER, "Общие", "years_of_service", "Выслуга лет", "Играйте в Войны племён {n} лет", "years_of_service_1", "years", false,
                1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20);
        other("Общие", "bigger_and_better", "Больше и лучше", "Улучшите крепость племени до {n} уровня", "award20", 1, 4, 7, 10);
        other("Общие", "hat_experimenter", "Чудеса Войн племён: охотник за шляпами", "Получите одну из загадочных шляп у Волшебника или других игроков", "wizard1", 1);
        other("Общие", "hat_connoisseur", "Чудеса Войн племён: знаток шляп", "Получите десять загадочных шляп у Волшебника или других игроков", "wizard2", 1);
        other("Общие", "repeat_customer", "Чудеса Войн племён: постоянный посетитель", "Посетите лавку Волшебника 5 раз", "wizard1", 1);

        other("Событие «Штурм замка»", "castle_siegelord", "Штурм замка: повелитель осады", "Примите участие в разрушении {n} замков", "fall2014_aggressor", 2, 4, 6, 8);
        other("Событие «Штурм замка»", "castle_front_line", "Штурм замка: на передовой!", "Возглавьте шкалу штурма во время её активации", "fall2014_aggressor", 1);
        other("Событие «Штурм замка»", "castle_boom", "Штурм замка: громкий взрыв!", "Возглавьте шкалу обстрела во время её активации", "fall2014_aggressor", 1);
        other("Событие «Штурм замка»", "castle_row", "Штурм замка: гребите быстрее!", "Возглавьте шкалу морского снабжения во время её активации", "fall2014_aggressor", 1);
        other("Событие «Штурм замка»", "castle_join", "Штурм замка: присоединяйтесь!", "Внесите {n} медалей в помощь племени", "fall2014_aggressor", 3000, 5000, 8000, 15000);

        other("Событие «Ярмарка дворян»", "fair_wheel", "Ярмарка дворян: колесо продолжает вращаться", "Прокрутите колесо {n} раз", "fall2014_spinner", 5, 10, 25, 50);
        other("Событие «Ярмарка дворян»", "fair_enjoying", "Ярмарка дворян: праздник продолжается", "Завершите {n} мини-игр на ярмарке дворян", "fall2014_spinner", 2, 5, 10, 13);
        other("Событие «Ярмарка дворян»", "fair_master", "Ярмарка дворян: мастер праздника", "Завершите все виды мини-игр на ярмарке дворян", "fall2014_spinner", 1);

        other("Событие «Битва за башню»", "tower_conqueror", "Битва за башню: покоритель нового мира", "Помогите своей группе присоединить {n} секторов в битве за башню", "bday1", 3, 8, 15, 25);
        other("Событие «Битва за башню»", "tower_general", "Битва за башню: великий полководец!", "Займите первое место в рейтинге атакующих по итогам битвы", "bday1", 1);
        other("Событие «Битва за башню»", "tower_ice_wall", "Битва за башню: ледяная стена!", "Займите первое место в рейтинге защитников по итогам битвы", "bday1", 1);

        other("Событие «Гора чудовищ»", "beast_hunter", "Гора чудовищ: охотник", "Победите {n} чудовищ в событии «Чудовище Чёрной горы»", "royalty_monster_hunter", 1, 2, 3, 5);
        other("Событие «Гора чудовищ»", "beast_equip", "Гора чудовищ: экипируйте героя", "Экипируйте героя всеми предметами снаряжения", "royalty_monster_hunter", 1);
        other("Событие «Гора чудовищ»", "beast_legendary", "Гора чудовищ: легендарное снаряжение", "Экипируйте героя хотя бы одним легендарным предметом", "royalty_monster_hunter", 1);

        other("Событие «Битва у баррикад»", "barricade_detective", "Битва у баррикад: сыщик", "Пройдите {n}% этапов", "bday2", 17, 25, 33);
        other("Событие «Битва у баррикад»", "barricade_predator", "Битва у баррикад: хищник", "Победите {n} вражеских воинов в битве у баррикад", "bday2", 10000, 50000, 100000, 180000);
        other("Событие «Битва у баррикад»", "barricade_find", "Битва у баррикад: вы уже нашли его?", "Займите первое место в ежедневном рейтинге по итогам дня события", "bday2", 1);

        other("Событие «Древняя кузница»", "forge_recipes", "Древняя кузница: коллекционер рецептов", "Найдите {n} уникальных рецептов", "royalty_tinkerer", 10, 20, 30, 40);
        other("Событие «Древняя кузница»", "forge_smith", "Древняя кузница: мастер-кузнец", "Создайте {n} предметов", "royalty_tinkerer", 10, 20, 30, 40);

        other("Событие «Моря удачи»", "seas_explorer", "Моря удачи: исследователь", "Исследуйте {n} регионов", "bday3", 10, 20, 30, 40);
        other("Событие «Моря удачи»", "seas_discovery", "Моря удачи: великое открытие", "Исследуйте {n} островов", "bday3", 1, 2, 3, 4);

        other("События «Календарь и карточная игра»", "calendar_door", "20 дней и 20 лет", "Откройте {n} дверей в праздничном календаре", "beloved_friends", 1, 5, 10, 20);
        other("События «Календарь и карточная игра»", "card_master", "Мастер карточной игры", "Выиграйте {n} раундов", "beloved_friends", 20, 40, 60, 80);
        other("События «Календарь и карточная игра»", "strategist", "Стратег", "Выполните {n} двойных, тройных или четверных замен", "beloved_friends", 5, 10, 20, 30);

        add(OTHER, "Повторные ежедневные достижения", "vanquisher", "Победитель", "Дважды в разные дни первым уничтожьте больше всего войск в этом мире в роли нападающего", "award10", "won_attacker_day", false, 1);
        add(OTHER, "Повторные ежедневные достижения", "protector", "Защитник", "Дважды в разные дни первым уничтожьте больше всего войск в этом мире в роли защитника", "award11", "won_defender_day", false, 1);
        add(OTHER, "Повторные ежедневные достижения", "stalwart", "Стойкий воин", "Дважды в разные дни первым уничтожьте больше всего войск в этом мире, оказывая поддержку", "award13", "won_supporter_day", false, 1);
        add(OTHER, "Повторные ежедневные достижения", "affluent", "Богач", "Дважды в разные дни первым награбьте больше всего ресурсов в этом мире", "farmer_of_the_day", "won_looter_day", false, 1);
    }

    public static List<Def> all() { return ALL; }

    private AchievementCatalog() {}
}
