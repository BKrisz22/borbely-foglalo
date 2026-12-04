package hu.szakdolgozat.borbely.serviceoffering.dto;

import hu.szakdolgozat.borbely.serviceoffering.ServiceOffering;

/**
 * A szolgáltatás adatai az API válaszaiban. A név és a leírás mindkét nyelven megy ki,
 * így nyelvváltáskor a felületnek nem kell újra lekérnie.
 */
public record ServiceOfferingResponse(
        Long id,
        String name,
        String nameEn,
        String description,
        String descriptionEn,
        int durationMinutes,
        int priceHuf,
        boolean active
) {

    public static ServiceOfferingResponse from(ServiceOffering service) {
        return new ServiceOfferingResponse(
                service.getId(),
                service.getName(),
                service.getNameEn(),
                service.getDescription(),
                service.getDescriptionEn(),
                service.getDurationMinutes(),
                service.getPriceHuf(),
                service.isActive()
        );
    }
}
