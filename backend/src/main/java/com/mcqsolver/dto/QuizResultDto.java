package com.mcqsolver.dto;

import java.time.Instant;
import java.util.List;

public record QuizResultDto(
        Long attemptId,
        Long chapterId,
        String chapterTitle,
        int totalQuestions,
        int correctAnswers,
        int wrongAnswers,
        int unanswered,
        double scorePercentage,
        Instant submittedAt,
        List<QuestionReviewItem> reviews
) {
    public record QuestionReviewItem(
            Long questionId,
            String question,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String selectedOption,
            String correctOption,
            boolean correct,
            String explanation
    ) {
    }
}
