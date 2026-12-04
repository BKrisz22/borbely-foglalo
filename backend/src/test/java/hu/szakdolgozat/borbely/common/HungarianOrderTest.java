package hu.szakdolgozat.borbely.common;

import org.junit.jupiter.api.Test;

import java.util.Comparator;
import java.util.List;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;

class HungarianOrderTest {

    private static final Comparator<String> ORDER = HungarianOrder.by(Function.identity());

    @Test
    void accentedLettersStayNextToTheirBaseLetter() {
        List<String> names = List.of("Zoltán", "Ödön", "Ádám", "Olga", "Éva", "Béla", "Ede", "Péter");

        assertThat(names.stream().sorted(ORDER).toList())
                .containsExactly("Ádám", "Béla", "Ede", "Éva", "Olga", "Ödön", "Péter", "Zoltán");
        // összehasonlításként: a sima String-rendezés az ékezetes kezdőbetűket a végére tenné
        assertThat(names.stream().sorted().toList()).last().isEqualTo("Ödön");
    }

    @Test
    void doubleLettersCountAsSeparateLetters() {
        List<String> names = List.of("Csaba", "Cukor", "Szabó", "Sütő", "Zsolt", "Zoltán", "Gyula", "Gábor");

        assertThat(names.stream().sorted(ORDER).toList())
                .containsExactly("Cukor", "Csaba", "Gábor", "Gyula", "Sütő", "Szabó", "Zoltán", "Zsolt");
    }
}
