package com.mcqsolver.dto;

import jakarta.validation.constraints.NotNull;
import java.util.Map;

public record QuizSubmissionRequestDto(
        @NotNull(message = "Chapter ID is required")
        Long chapterId,
        Map<Long, String> answers
) {
}
