package hu.szakdolgozat.borbely.barber.dto;

import jakarta.validation.constraints.NotNull;

import java.util.Set;

/**
 * A borbély által nyújtott szolgáltatások teljes cseréje
 * ({@code PUT /api/barbers/{id}/services}). Üres lista esetén minden szolgáltatás lekerül a borbélyról.
 */
public record BarberServicesRequest(
        @NotNull(message = "{validation.serviceIds.required}")
        Set<@NotNull(message = "{validation.serviceId.notNull}") Long> serviceIds
) {
}
