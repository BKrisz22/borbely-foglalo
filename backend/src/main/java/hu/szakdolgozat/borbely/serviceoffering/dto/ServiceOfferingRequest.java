package hu.szakdolgozat.borbely.serviceoffering.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * Szolgáltatás létrehozásának vagy módosításának kérése
 * ({@code POST} és {@code PUT /api/services}). Az angol név kötelező, az angol leírás nem.
 */
public record ServiceOfferingRequest(
        @NotBlank(message = "{validation.name.required}")
        @Size(max = 100, message = "{validation.name.size}")
        String name,

        @NotBlank(message = "{validation.nameEn.required}")
        @Size(max = 100, message = "{validation.nameEn.size}")
        String nameEn,

        @Size(max = 500, message = "{validation.description.size}")
        String description,

        @Size(max = 500, message = "{validation.descriptionEn.size}")
        String descriptionEn,

        @NotNull(message = "{validation.duration.required}")
        @Min(value = 1, message = "{validation.duration.min}")
        @Max(value = 480, message = "{validation.duration.max}")
        Integer durationMinutes,

        @NotNull(message = "{validation.price.required}")
        @PositiveOrZero(message = "{validation.price.positiveOrZero}")
        Integer priceHuf,

        Boolean active
) {
}
