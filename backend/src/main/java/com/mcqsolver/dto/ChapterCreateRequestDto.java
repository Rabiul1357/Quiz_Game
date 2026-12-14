package com.mcqsolver.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChapterCreateRequestDto(
        @NotBlank(message = "Chapter title is required")
        @Size(max = 255, message = "Chapter title must be at most 255 characters")
        String title,
        @Size(max = 120, message = "Subject must be at most 120 characters")
        String subject,
        String description
) {
}
