package com.mcqsolver.service;

import com.mcqsolver.dto.QuizAttemptSummaryDto;
import com.mcqsolver.dto.QuizResultDto;
import com.mcqsolver.dto.QuizSubmissionRequestDto;
import com.mcqsolver.entity.Chapter;
import com.mcqsolver.entity.Question;
import com.mcqsolver.entity.QuizAttempt;
import com.mcqsolver.exception.BadRequestException;
import com.mcqsolver.repository.QuestionRepository;
import com.mcqsolver.repository.QuizAttemptRepository;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QuizService {

    private final ChapterService chapterService;
    private final QuestionRepository questionRepository;
    private final QuizAttemptRepository quizAttemptRepository;

    public QuizService(
            ChapterService chapterService,
            QuestionRepository questionRepository,
            QuizAttemptRepository quizAttemptRepository) {
        this.chapterService = chapterService;
        this.questionRepository = questionRepository;
        this.quizAttemptRepository = quizAttemptRepository;
    }

    @Transactional
    public QuizResultDto submitQuiz(QuizSubmissionRequestDto submission) {
        Chapter chapter = chapterService.findChapterOrThrow(submission.chapterId());
        List<Question> questions = questionRepository.findByChapterIdOrderByIdAsc(chapter.getId());
        if (questions.isEmpty()) {
            throw new BadRequestException("This chapter has no questions yet.");
        }

        Map<Long, String> submittedAnswers = submission.answers() != null ? submission.answers() : Map.of();

        int correctCount = 0;
        int wrongCount = 0;
        int unansweredCount = 0;
        List<QuizResultDto.QuestionReviewItem> reviews = new ArrayList<>();

        for (Question q : questions) {
            String rawSelected = submittedAnswers.get(q.getId());
            String selected = (rawSelected != null && !rawSelected.isBlank())
                    ? rawSelected.trim().toUpperCase(Locale.ROOT)
                    : null;

            boolean isCorrect = selected != null && selected.equalsIgnoreCase(q.getCorrectOption());
            if (selected == null) {
                unansweredCount++;
            } else if (isCorrect) {
                correctCount++;
            } else {
                wrongCount++;
            }

            reviews.add(new QuizResultDto.QuestionReviewItem(
                    q.getId(),
                    q.getQuestionText(),
                    q.getOptionA(),
                    q.getOptionB(),
                    q.getOptionC(),
                    q.getOptionD(),
                    selected,
                    q.getCorrectOption(),
                    isCorrect,
                    q.getExplanation()
            ));
        }

        double percentage = Math.round((correctCount * 1000.0) / questions.size()) / 10.0;

        QuizAttempt attempt = new QuizAttempt();
        attempt.setChapter(chapter);
        attempt.setTotalQuestions(questions.size());
        attempt.setCorrectAnswers(correctCount);
        attempt.setScorePercentage(percentage);
        QuizAttempt saved = quizAttemptRepository.save(attempt);

        return new QuizResultDto(
                saved.getId(),
                chapter.getId(),
                chapter.getTitle(),
                questions.size(),
                correctCount,
                wrongCount,
                unansweredCount,
                percentage,
                saved.getSubmittedAt(),
                reviews
        );
    }

    @Transactional(readOnly = true)
    public List<QuizAttemptSummaryDto> getRecentAttempts() {
        return quizAttemptRepository.findTop10ByOrderBySubmittedAtDesc().stream()
                .map(a -> new QuizAttemptSummaryDto(
                        a.getId(),
                        a.getChapter().getId(),
                        a.getChapter().getTitle(),
                        a.getChapter().getSubject(),
                        a.getTotalQuestions(),
                        a.getCorrectAnswers(),
                        a.getScorePercentage(),
                        a.getSubmittedAt()
                ))
                .toList();
    }
}
