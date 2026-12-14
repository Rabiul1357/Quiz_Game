package com.mcqsolver.dto;

public record UploadResultDto(
        Long chapterId,
        String chapterTitle,
        String subject,
        int importedCount,
        long totalQuestionsInChapter,
        boolean replacedExisting,
        String message
) {
}
