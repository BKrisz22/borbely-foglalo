package hu.szakdolgozat.borbely.common;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;

/**
 * iCalendar-szöveg (RFC 5545) összeállítása, ahogy a naptárprogramok (Google, Apple, Outlook)
 * várják: minden sor CRLF-fel végződik, a 75 bájtnál hosszabb sor tördelve van (a folytatósor
 * szóközzel kezdődik), a szöveges értékekben a különleges karakterek escape-elve.
 */
public final class IcsWriter {

    private static final DateTimeFormatter UTC =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final int MAX_LINE_OCTETS = 75;

    private final StringBuilder out = new StringBuilder();

    /** Tulajdonság nyers értékkel, például {@code BEGIN:VEVENT}. */
    public IcsWriter property(String name, String value) {
        appendFolded(name + ":" + value);
        return this;
    }

    /** Szöveges tulajdonság: a fordított perjel, a pontosvessző, a vessző és a sortörés escape-elve. */
    public IcsWriter text(String name, String value) {
        return property(name, escape(value));
    }

    /** Időpont UTC-ben, például {@code DTSTART:20261207T080000Z}. */
    public IcsWriter time(String name, Instant instant) {
        return property(name, UTC.format(instant));
    }

    @Override
    public String toString() {
        return out.toString();
    }

    static String escape(String value) {
        return value.replace("\\", "\\\\")
                .replace(";", "\\;")
                .replace(",", "\\,")
                .replace("\r\n", "\\n")
                .replace("\n", "\\n");
    }

    /** A 75 bájtos határ UTF-8 bájtokban értendő; egy ékezetes betűt nem vágunk ketté. */
    private void appendFolded(String line) {
        int octets = 0;
        for (int i = 0; i < line.length(); ) {
            int codePoint = line.codePointAt(i);
            int size = utf8Size(codePoint);
            if (octets + size > MAX_LINE_OCTETS) {
                out.append("\r\n ");
                octets = 1;
            }
            out.appendCodePoint(codePoint);
            octets += size;
            i += Character.charCount(codePoint);
        }
        out.append("\r\n");
    }

    private static int utf8Size(int codePoint) {
        if (codePoint < 0x80) {
            return 1;
        }
        if (codePoint < 0x800) {
            return 2;
        }
        return codePoint < 0x10000 ? 3 : 4;
    }
}
