package hu.szakdolgozat.borbely.schedule.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

/**
 * Távollét felvétele ({@code POST /api/barbers/{id}/time-off}). Az időpontok időzónával érkeznek,
 * például {@code 2026-12-24T09:00+01:00}; az indoklás elhagyható.
 */
public record TimeOffCreateRequest(
        @NotNull(message = "{validation.start.required}")
        OffsetDateTime startAt,

        @NotNull(message = "{validation.end.required}")
        OffsetDateTime endAt,

        @Size(max = 200, message = "{validation.reason.size}")
        String reason
) {
}
