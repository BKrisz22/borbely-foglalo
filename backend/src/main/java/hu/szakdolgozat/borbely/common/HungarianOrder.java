package hu.szakdolgozat.borbely.common;

import java.text.Collator;
import java.util.Comparator;
import java.util.Locale;
import java.util.function.Function;

/**
 * Névsor a magyar ábécé szerint. Az ékezetes betű az alapbetűje mellé kerül (Ádám az Albert előtt,
 * nem a Zoltán után), a kettős betűk pedig külön betűnek számítanak (Cukor, Csaba; Sütő, Szabó).
 * Egy sima {@code String}-összehasonlítás vagy az adatbázis rendezése ezt nem tudja, ezért
 * minden névsort ez az osztály ad.
 */
public final class HungarianOrder {

    /** A {@link java.text.RuleBasedCollator} összehasonlítása szinkronizált, így közösen használható. */
    private static final Collator COLLATOR = Collator.getInstance(Locale.of("hu", "HU"));

    private HungarianOrder() {
    }

    /** Rendezés a megadott név szerint, például {@code HungarianOrder.by(ServiceOffering::getName)}. */
    public static <T> Comparator<T> by(Function<? super T, String> name) {
        return Comparator.comparing(name, COLLATOR);
    }
}
