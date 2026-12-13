package com.mehmetatakankilic.taskmanagement.application.auth;

/**
 * Outbound port for sending authentication emails (verification and password reset).
 * Implemented by infrastructure adapters (e.g., dev console logger or SMTP mail sender).
 */
public interface AuthMailPort {

    void sendEmailVerification(String recipientEmail, String fullName, String rawToken);

    void sendPasswordReset(String recipientEmail, String fullName, String rawToken);
}
