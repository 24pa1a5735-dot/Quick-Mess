package com.campus.campuseats.service;

import com.campus.campuseats.entity.User;
import com.campus.campuseats.exception.ApiException;
import com.campus.campuseats.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Small helper: "who is calling right now?"
 * The JWT filter already put the logged-in user's email into Spring Security,
 * so we just read it back and load the full User row from the database.
 * Controllers stay thin — they never parse tokens themselves.
 */
@Component
public class CurrentUserProvider {

    private final UserRepository userRepository;

    public CurrentUserProvider(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "You must be logged in");
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}
