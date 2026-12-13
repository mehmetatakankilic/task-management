package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserSessionRepository extends JpaRepository<UserSessionEntity, UUID> {

    Optional<UserSessionEntity> findByTokenHash(String tokenHash);

    List<UserSessionEntity> findByUserIdAndRevokedAtIsNull(UUID userId);
}
