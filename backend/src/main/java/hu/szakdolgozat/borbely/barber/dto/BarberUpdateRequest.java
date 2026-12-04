package hu.szakdolgozat.borbely.barber.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Borbély adatainak módosítása ({@code PUT /api/barbers/{id}}).
 * Az {@code active} mező elhagyható; ha nincs megadva, nem változik.
 */
public record BarberUpdateRequest(
        @NotBlank(message = "{validation.name.required}")
        @Size(max = 100, message = "{validation.name.size}")
        String fullName,

        @Size(max = 500, message = "{validation.bio.size}")
        String bio,

        @NotNull(message = "{validation.minLead.required}")
        @Min(value = 0, message = "{validation.minLead.min}")
        @Max(value = 1440, message = "{validation.minLead.max}")
        Integer minLeadMinutes,

        Boolean active
) {
}
