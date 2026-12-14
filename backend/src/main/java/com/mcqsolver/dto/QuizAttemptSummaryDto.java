package com.mcqsolver.dto;

import java.time.Instant;

public record QuizAttemptSummaryDto(
        Long id,
        Long chapterId,
        String chapterTitle,
        String subject,
        int totalQuestions,
        int correctAnswers,
        double scorePercentage,
        Instant submittedAt
) {
}
