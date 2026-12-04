package hu.szakdolgozat.borbely.barber.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * A borbély saját profiljának módosítása ({@code PUT /api/barbers/{id}/profile}): a bemutatkozás
 * és az, hogy legkésőbb hány perccel a kezdés előtt foglalhatnak nála a vendégek.
 */
public record BarberProfileRequest(
        @Size(max = 500, message = "{validation.bio.size}")
        String bio,

        @NotNull(message = "{validation.minLead.required}")
        @Min(value = 0, message = "{validation.minLead.min}")
        @Max(value = 1440, message = "{validation.minLead.max}")
        Integer minLeadMinutes
) {
}
