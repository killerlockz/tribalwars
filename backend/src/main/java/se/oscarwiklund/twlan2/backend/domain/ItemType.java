package se.oscarwiklund.twlan2.backend.domain;

// Inventory items (Profile > Inventory). The original TWLan has only the menu entry, so these are the live game's kinds
// (forum list "Inventory items"): resource packages for all villages, and permanent boosts of one village. A village
// can carry each boost once; they are stored as bits in Village.itemBoosts (bit = boost) and multiply with its BonusType.
public enum ItemType {
    WELCOME("Приветственный набор", Category.RESOURCES, 0.10, -1,
            "Добро пожаловать в инвентарь! Здесь хранятся полученные вами предметы и бонусы.\n\n"),
    RES_1("Набор ресурсов (1%)", Category.RESOURCES, 0.01, -1, ""),
    RES_5("Набор ресурсов (5%)", Category.RESOURCES, 0.05, -1, ""),
    RES_10("Набор ресурсов (10%)", Category.RESOURCES, 0.10, -1, ""),
    RES_25("Набор ресурсов (25%)", Category.RESOURCES, 0.25, -1, ""),
    BOOST_POP("Расширение фермы", Category.BOOSTS, 0, 0, "Навсегда увеличивает максимальную вместимость фермы текущей деревни на 10%."),
    BOOST_WOOD("Производство дерева", Category.BOOSTS, 0, 1, "Навсегда увеличивает производство дерева в текущей деревне на 10%."),
    BOOST_CLAY("Производство глины", Category.BOOSTS, 0, 2, "Навсегда увеличивает производство глины в текущей деревне на 10%."),
    BOOST_IRON("Производство железа", Category.BOOSTS, 0, 3, "Навсегда увеличивает производство железа в текущей деревне на 10%."),
    BOOST_ALL("Производство ресурсов", Category.BOOSTS, 0, 4, "Навсегда увеличивает производство дерева, глины и железа в текущей деревне на 3%."),
    BOOST_BARRACKS("Ускорение казармы", Category.BOOSTS, 0, 5, "Навсегда ускоряет набор войск в казарме текущей деревни на 10%."),
    BOOST_STABLE("Ускорение конюшни", Category.BOOSTS, 0, 6, "Навсегда ускоряет набор войск в конюшне текущей деревни на 10%."),
    BOOST_WORKSHOP("Ускорение мастерской", Category.BOOSTS, 0, 7, "Навсегда ускоряет производство осадных орудий в мастерской текущей деревни на 10%."),
    BOOST_STORAGE("Расширение склада", Category.BOOSTS, 0, 8, "Навсегда увеличивает вместимость склада и количество купцов в текущей деревне на 25%.");

    public enum Category {
        RESOURCES("Наборы ресурсов"), BOOSTS("Бонусы деревни");
        public final String label;
        Category(String label) { this.label = label; }
    }

    public final String label;
    public final Category category;
    public final double share;   // resource package: part of the warehouse capacity added to every village
    public final int bit;        // village boost: bit in Village.itemBoosts, -1 for anything else
    public final String text;

    ItemType(String label, Category category, double share, int bit, String text) {
        this.label = label;
        this.category = category;
        this.share = share;
        this.bit = bit;
        this.text = category == Category.RESOURCES
                ? text + "Добавляет " + Math.round(share * 100) + "% вместимости склада в виде ресурсов в каждую вашу деревню."
                : text;
    }

    public static ItemType parse(String code) {
        try { return valueOf(code); } catch (RuntimeException e) { throw new IllegalArgumentException("Неизвестный предмет."); }
    }

    public static boolean has(Village v, ItemType boost) {
        return v != null && v.getItemBoosts() != null && (v.getItemBoosts() & (1 << boost.bit)) != 0;
    }

    // ---- effects of the boosts a village carries (1 = none); BonusType's *Factor helpers multiply these in --------------

    public static double production(Village v, BuildingType producer) {
        double f = has(v, BOOST_ALL) ? 1.03 : 1.0;
        if (producer == BuildingType.TIMBER_CAMP && has(v, BOOST_WOOD)
                || producer == BuildingType.CLAY_PIT && has(v, BOOST_CLAY)
                || producer == BuildingType.IRON_MINE && has(v, BOOST_IRON)) f *= 1.1;
        return f;
    }

    public static double capacity(Village v) { return has(v, BOOST_STORAGE) ? 1.25 : 1.0; }

    public static double population(Village v) { return has(v, BOOST_POP) ? 1.1 : 1.0; }

    public static double recruitTime(Village v, BuildingType building) {
        boolean on = building == BuildingType.BARRACKS && has(v, BOOST_BARRACKS)
                || building == BuildingType.STABLE && has(v, BOOST_STABLE)
                || building == BuildingType.WORKSHOP && has(v, BOOST_WORKSHOP);
        return on ? 1 / 1.1 : 1.0;
    }
}
