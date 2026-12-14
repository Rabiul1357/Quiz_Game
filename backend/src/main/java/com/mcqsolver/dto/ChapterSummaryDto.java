package com.mcqsolver.dto;

import java.time.Instant;

public record ChapterSummaryDto(
        Long id,
        String title,
        String subject,
        String description,
        long questionCount,
        long attemptCount,
        Double bestScore,
        Instant createdAt
) {
}
