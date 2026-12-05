package hu.szakdolgozat.borbely.common;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class IcsWriterTest {

    @Test
    void everyLineEndsWithCrlfAndTimesAreUtc() {
        String ics = new IcsWriter()
                .property("BEGIN", "VEVENT")
                .time("DTSTART", Instant.parse("2026-12-07T08:00:00Z"))
                .property("END", "VEVENT")
                .toString();

        assertThat(ics).isEqualTo("BEGIN:VEVENT\r\nDTSTART:20261207T080000Z\r\nEND:VEVENT\r\n");
    }

    @Test
    void specialCharactersInTextAreEscaped() {
        String ics = new IcsWriter().text("SUMMARY", "Vágás, mosás; szárítás\\kész\nköszönjük").toString();

        assertThat(ics).isEqualTo("SUMMARY:Vágás\\, mosás\\; szárítás\\\\kész\\nköszönjük\r\n");
    }

    @Test
    void longLinesAreFoldedAt75BytesWithoutSplittingAccentedLetters() {
        String text = "Foglalás a Borbély időpontfoglalóban. Lemondani legkésőbb 24 órával a kezdés előtt lehet.";
        String ics = new IcsWriter().text("DESCRIPTION", text).toString();

        String[] lines = ics.split("\r\n");
        assertThat(lines).hasSizeGreaterThan(1);
        for (int i = 0; i < lines.length; i++) {
            assertThat(lines[i].getBytes(StandardCharsets.UTF_8).length).isLessThanOrEqualTo(75);
            if (i > 0) {
                assertThat(lines[i]).startsWith(" ");
            }
        }
        // Visszaillesztve (a sortörés és az utána lévő szóköz elhagyásával) az eredeti sort kapjuk.
        assertThat(ics.replace("\r\n ", "")).isEqualTo("DESCRIPTION:" + text + "\r\n");
    }
}
