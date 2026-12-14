package com.mcqsolver.dto;

import com.mcqsolver.entity.Difficulty;

public record QuestionDto(
        Long id,
        Long chapterId,
        String question,
        String optionA,
        String optionB,
        String optionC,
        String optionD,
        String correctOption,
        String explanation,
        Difficulty difficulty
) {
}
