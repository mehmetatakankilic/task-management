package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity;

import com.mehmetatakankilic.taskmanagement.domain.identity.AuthTokenPurpose;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AuthTokenRepository extends JpaRepository<AuthTokenEntity, UUID> {

    Optional<AuthTokenEntity> findByTokenHash(String tokenHash);

    List<AuthTokenEntity> findByUserIdAndPurposeAndConsumedAtIsNullAndRevokedAtIsNull(
            UUID userId,
            AuthTokenPurpose purpose
    );
}
