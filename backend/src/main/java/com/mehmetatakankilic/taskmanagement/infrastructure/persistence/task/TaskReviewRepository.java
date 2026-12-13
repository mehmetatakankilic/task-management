package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TaskReviewRepository extends JpaRepository<TaskReviewEntity, UUID> {

    Optional<TaskReviewEntity> findBySubmissionId(UUID submissionId);
}
