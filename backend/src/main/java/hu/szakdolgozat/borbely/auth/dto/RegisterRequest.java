package hu.szakdolgozat.borbely.auth.dto;

import hu.szakdolgozat.borbely.common.StrongPassword;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Vendég regisztrációja ({@code POST /api/auth/register}). Szerepkört nem lehet megadni:
 * a regisztrált felhasználó mindig vendég lesz.
 */
public record RegisterRequest(
        @NotBlank(message = "{validation.email.required}")
        @Email(message = "{validation.email.invalid}")
        @Size(max = 254, message = "{validation.email.size}")
        String email,

        @NotBlank(message = "{validation.name.required}")
        @Size(max = 100, message = "{validation.name.size}")
        String fullName,

        @StrongPassword
        String password
) {
}
