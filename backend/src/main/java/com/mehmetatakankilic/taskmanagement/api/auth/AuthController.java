package com.mehmetatakankilic.taskmanagement.api.auth;

import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.CsrfTokenResponse;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.EmailRequest;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.LoginRequest;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.MessageResponse;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.RegisterRequest;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.ResetPasswordRequest;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.SessionViewResponse;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.TokenRequest;
import com.mehmetatakankilic.taskmanagement.api.auth.AuthDtos.UserProfileResponse;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.security.AuthCookieProperties;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for CSRF bootstrap, registration, email verification, opaque cookie session login/logout,
 * and password reset.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthCookieProperties cookieProperties;

    public AuthController(AuthService authService, AuthCookieProperties cookieProperties) {
        this.authService = authService;
        this.cookieProperties = cookieProperties;
    }

    @GetMapping("/csrf")
    public ResponseEntity<CsrfTokenResponse> csrf(CsrfToken csrfToken) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new CsrfTokenResponse(csrfToken.getToken(), csrfToken.getHeaderName()));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse register(@Valid @RequestBody RegisterRequest request) {
        authService.register(request.email(), request.fullName(), request.password());
        return new MessageResponse("If the account can be created, a verification email has been sent.");
    }

    @PostMapping("/verify-email")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verifyEmail(@Valid @RequestBody TokenRequest request) {
        authService.verifyEmail(request.token());
    }

    @PostMapping("/verification/resend")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse resendVerification(@Valid @RequestBody EmailRequest request) {
        authService.resendVerification(request.email());
        return new MessageResponse("If the account is eligible, a verification email has been sent.");
    }

    @PostMapping("/login")
    public ResponseEntity<SessionViewResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {
        AuthService.LoginResult result = authService.login(request.email(), request.password());
        ResponseCookie cookie = ResponseCookie.from(cookieProperties.getSessionCookieName(), result.rawSessionToken())
                .httpOnly(true)
                .secure(cookieProperties.isSecureCookie())
                .sameSite("Lax")
                .path("/")
                .maxAge(cookieProperties.sessionTtl())
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        SessionViewResponse view = new SessionViewResponse(
                UserProfileResponse.from(result.user()),
                result.expiresAt()
        );
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(view);
    }

    @GetMapping("/session")
    public ResponseEntity<SessionViewResponse> currentSession(@AuthenticationPrincipal AuthenticatedUser actor) {
        UserEntity user = authService.getProfile(actor.userId());
        SessionViewResponse view = new SessionViewResponse(
                UserProfileResponse.from(user),
                actor.sessionExpiresAt()
        );
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(view);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal AuthenticatedUser actor, HttpServletResponse response) {
        authService.logout(actor);
        ResponseCookie clearCookie = ResponseCookie.from(cookieProperties.getSessionCookieName(), "")
                .httpOnly(true)
                .secure(cookieProperties.isSecureCookie())
                .sameSite("Lax")
                .path("/")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, clearCookie.toString());
    }

    @PostMapping("/password-reset/request")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse requestPasswordReset(@Valid @RequestBody EmailRequest request) {
        authService.requestPasswordReset(request.email());
        return new MessageResponse("If an active account exists for this email, a reset link has been sent.");
    }

    @PostMapping("/password-reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmPasswordReset(@Valid @RequestBody ResetPasswordRequest request) {
        authService.confirmPasswordReset(request.token(), request.newPassword());
    }
}
