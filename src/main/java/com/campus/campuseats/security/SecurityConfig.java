package com.campus.campuseats.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * The security rulebook of the app.
 *
 *  - No sessions: every request carries its own JWT (stateless).
 *  - /api/auth/** and the H2 console are public.
 *  - /api/admin/** needs ADMIN, menu changes and order-status changes
 *    need CANTEEN_STAFF, everything else needs a valid login.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    public SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    /** BCrypt: the standard way to hash passwords (never store plain text). */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Needed by AuthService to check email + password at login. */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // We are a stateless JSON API: no CSRF tokens, no server-side sessions
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // H2 console runs inside an iframe, so frames must be allowed (dev only)
            .headers(headers -> headers.frameOptions(HeadersConfigurer.FrameOptionsConfig::sameOrigin))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/h2-console/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                // Only canteen staff can add, update, or remove dishes
                .requestMatchers(HttpMethod.POST, "/api/menu").hasRole("CANTEEN_STAFF")
                .requestMatchers(HttpMethod.PATCH, "/api/menu/**").hasRole("CANTEEN_STAFF")
                .requestMatchers(HttpMethod.DELETE, "/api/menu/**").hasRole("CANTEEN_STAFF")
                // Only canteen staff can list today's orders and change their status
                .requestMatchers(HttpMethod.GET, "/api/orders/canteen").hasRole("CANTEEN_STAFF")
                .requestMatchers(HttpMethod.PATCH, "/api/orders/*/status").hasRole("CANTEEN_STAFF")
                // Every other /api/** endpoint needs a logged-in user (any role)
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll()
            )
            // Our JWT filter runs before Spring's username/password filter
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
