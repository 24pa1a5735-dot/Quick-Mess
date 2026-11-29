package com.campus.campuseats.controller;

import com.campus.campuseats.entity.Role;
import com.campus.campuseats.entity.User;
import com.campus.campuseats.repository.UserRepository;
import com.campus.campuseats.service.CurrentUserProvider;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Profile endpoints for the currently logged-in user. */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    public record ProfileResponse(
            Long userId,
            String name,
            String email,
            String phone,
            String hostel,
            String address,
            Role role) {
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "Name is required") String name,
            String phone,
            String hostel,
            String address) {
    }

    private final CurrentUserProvider currentUserProvider;
    private final UserRepository userRepository;

    public ProfileController(CurrentUserProvider currentUserProvider, UserRepository userRepository) {
        this.currentUserProvider = currentUserProvider;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<ProfileResponse> getProfile() {
        User user = currentUserProvider.get();
        return ResponseEntity.ok(toDto(user));
    }

    @PutMapping
    public ResponseEntity<ProfileResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        User user = currentUserProvider.get();
        user.setName(req.name().trim());
        user.setPhone(trimOrNull(req.phone()));
        user.setHostel(trimOrNull(req.hostel()));
        user.setAddress(trimOrNull(req.address()));
        user = userRepository.save(user);
        return ResponseEntity.ok(toDto(user));
    }

    private String trimOrNull(String val) {
        return val != null && !val.isBlank() ? val.trim() : null;
    }

    private ProfileResponse toDto(User u) {
        return new ProfileResponse(u.getId(), u.getName(), u.getEmail(),
                u.getPhone(), u.getHostel(), u.getAddress(), u.getRole());
    }
}
