package com.mcqsolver.controller;

import com.mcqsolver.dto.ChapterSummaryDto;
import com.mcqsolver.dto.QuestionDto;
import com.mcqsolver.entity.Difficulty;
import com.mcqsolver.service.ChapterService;
import com.mcqsolver.service.QuestionService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chapters")
public class ChapterController {

    private final ChapterService chapterService;
    private final QuestionService questionService;

    public ChapterController(ChapterService chapterService, QuestionService questionService) {
        this.chapterService = chapterService;
        this.questionService = questionService;
    }

    @GetMapping
    public List<ChapterSummaryDto> listChapters() {
        return chapterService.getAllChapters();
    }

    @GetMapping("/{chapterId}")
    public ChapterSummaryDto getChapter(@PathVariable Long chapterId) {
        return chapterService.getChapterSummary(chapterId);
    }

    @GetMapping("/{chapterId}/questions")
    public List<QuestionDto> getChapterQuestions(
            @PathVariable Long chapterId,
            @RequestParam(required = false) Difficulty difficulty) {
        return questionService.getQuestionsByChapter(chapterId, difficulty);
    }
}
