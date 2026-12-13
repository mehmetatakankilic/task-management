package com.mehmetatakankilic.taskmanagement.infrastructure.security;

import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import com.mehmetatakankilic.taskmanagement.shared.web.RequestIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Writes RFC 9457 {@code application/problem+json} responses for Spring Security 401 and 403 failures.
 */
@Component
public class ProblemDetailSecurityHandlers implements AuthenticationEntryPoint, AccessDeniedHandler {

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException
    ) throws IOException {
        writeProblem(
                request,
                response,
                HttpStatus.UNAUTHORIZED,
                ErrorCode.AUTH_REQUIRED,
                "Authentication is required to access this resource."
        );
    }

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException
    ) throws IOException {
        boolean isCsrf = accessDeniedException instanceof CsrfException;
        ErrorCode code = isCsrf ? ErrorCode.CSRF_INVALID : ErrorCode.FORBIDDEN;
        String detail = isCsrf
                ? "Invalid or missing CSRF token."
                : "You do not have permission to perform this action.";
        writeProblem(request, response, HttpStatus.FORBIDDEN, code, detail);
    }

    private void writeProblem(
            HttpServletRequest request,
            HttpServletResponse response,
            HttpStatus status,
            ErrorCode code,
            String detail
    ) throws IOException {
        String requestId = RequestIdFilter.currentRequestId(request);
        String body = """
                {"type":"about:blank","title":"%s","status":%d,"detail":"%s","code":"%s","requestId":"%s"}"""
                .formatted(
                        escapeJson(status.getReasonPhrase()),
                        status.value(),
                        escapeJson(detail),
                        escapeJson(code.name()),
                        escapeJson(requestId)
                );
        response.setStatus(status.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.getWriter().write(body);
    }

    private String escapeJson(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
