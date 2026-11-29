package com.campus.campuseats.dto;

import com.campus.campuseats.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** DTOs for registration and login. */
public class AuthDto {

    public record RegisterRequest(
            @NotBlank String name,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, message = "Password must be at least 6 characters") String password,
            String phone,
            /** Optional: STUDENT is the default. Staff/admin accounts are seeded. */
            Role role) {
    }

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password) {
    }

    public record AuthResponse(
            String token,
            Long userId,
            String name,
            String email,
            Role role) {
    }
}
