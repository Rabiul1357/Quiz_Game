package com.mcqsolver.controller;

import com.mcqsolver.dto.QuizAttemptSummaryDto;
import com.mcqsolver.dto.QuizResultDto;
import com.mcqsolver.dto.QuizSubmissionRequestDto;
import com.mcqsolver.service.QuizService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/quiz")
public class QuizController {

    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    @PostMapping("/submit")
    public QuizResultDto submitQuiz(@Valid @RequestBody QuizSubmissionRequestDto submission) {
        return quizService.submitQuiz(submission);
    }

    @GetMapping("/attempts")
    public List<QuizAttemptSummaryDto> getRecentAttempts() {
        return quizService.getRecentAttempts();
    }
}
