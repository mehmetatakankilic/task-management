package com.mehmetatakankilic.taskmanagement.api.auth;

import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.ProfileUpdateRequest;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.UserProfileResponse;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for reading and updating the authenticated user's own profile.
 */
@RestController
@RequestMapping("/api/v1/me")
public class ProfileController {

    private final AuthService authService;

    public ProfileController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping
    public UserProfileResponse getProfile(@AuthenticationPrincipal AuthenticatedUser actor) {
        return UserProfileResponse.from(authService.getProfile(actor.userId()));
    }

    @PatchMapping
    public UserProfileResponse updateProfile(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @Valid @RequestBody ProfileUpdateRequest request
    ) {
        return UserProfileResponse.from(authService.updateProfile(actor.userId(), request.fullName()));
    }
}
