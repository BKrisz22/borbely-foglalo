package hu.szakdolgozat.borbely.barber.dto;

import hu.szakdolgozat.borbely.common.StrongPassword;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;

/**
 * Új borbély létrehozásának kérése ({@code POST /api/barbers}).
 * A szolgáltatások listája elhagyható.
 * A kezdőjelszót a tulajdonos adja meg; a borbélynak az első belépés után le kell cserélnie.
 */
public record BarberCreateRequest(
        @NotBlank(message = "{validation.email.required}")
        @Email(message = "{validation.email.invalid}")
        @Size(max = 254, message = "{validation.email.size}")
        String email,

        @NotBlank(message = "{validation.name.required}")
        @Size(max = 100, message = "{validation.name.size}")
        String fullName,

        @StrongPassword
        String initialPassword,

        @Size(max = 500, message = "{validation.bio.size}")
        String bio,

        @Min(value = 0, message = "{validation.minLead.min}")
        @Max(value = 1440, message = "{validation.minLead.max}")
        Integer minLeadMinutes,

        Set<@NotNull(message = "{validation.serviceId.notNull}") Long> serviceIds
) {
}
