package com.mcqsolver.service;

import com.mcqsolver.dto.ChapterCreateRequestDto;
import com.mcqsolver.dto.ChapterSummaryDto;
import com.mcqsolver.entity.Chapter;
import com.mcqsolver.exception.BadRequestException;
import com.mcqsolver.exception.ResourceNotFoundException;
import com.mcqsolver.repository.ChapterRepository;
import com.mcqsolver.repository.QuestionRepository;
import com.mcqsolver.repository.QuizAttemptRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChapterService {

    private final ChapterRepository chapterRepository;
    private final QuestionRepository questionRepository;
    private final QuizAttemptRepository quizAttemptRepository;

    public ChapterService(
            ChapterRepository chapterRepository,
            QuestionRepository questionRepository,
            QuizAttemptRepository quizAttemptRepository) {
        this.chapterRepository = chapterRepository;
        this.questionRepository = questionRepository;
        this.quizAttemptRepository = quizAttemptRepository;
    }

    @Transactional(readOnly = true)
    public List<ChapterSummaryDto> getAllChapters() {
        return chapterRepository.findAllByOrderByTitleAsc().stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ChapterSummaryDto getChapterSummary(Long chapterId) {
        Chapter chapter = findChapterOrThrow(chapterId);
        return toSummaryDto(chapter);
    }

    @Transactional
    public ChapterSummaryDto createChapter(ChapterCreateRequestDto request) {
        String cleanTitle = request.title().trim();
        chapterRepository.findByTitleIgnoreCase(cleanTitle).ifPresent(existing -> {
            throw new BadRequestException("A chapter with title '" + cleanTitle + "' already exists.");
        });

        Chapter chapter = new Chapter();
        chapter.setTitle(cleanTitle);
        chapter.setSubject(normalizeSubject(request.subject()));
        chapter.setDescription(request.description() != null ? request.description().trim() : null);

        Chapter saved = chapterRepository.save(chapter);
        return toSummaryDto(saved);
    }

    @Transactional
    public ChapterSummaryDto updateChapter(Long chapterId, ChapterCreateRequestDto request) {
        Chapter chapter = findChapterOrThrow(chapterId);
        String cleanTitle = request.title().trim();
        chapterRepository.findByTitleIgnoreCase(cleanTitle).ifPresent(existing -> {
            if (!existing.getId().equals(chapterId)) {
                throw new BadRequestException("Another chapter with title '" + cleanTitle + "' already exists.");
            }
        });

        chapter.setTitle(cleanTitle);
        chapter.setSubject(normalizeSubject(request.subject()));
        chapter.setDescription(request.description() != null ? request.description().trim() : null);

        return toSummaryDto(chapterRepository.save(chapter));
    }

    @Transactional
    public void deleteChapter(Long chapterId) {
        Chapter chapter = findChapterOrThrow(chapterId);
        chapterRepository.delete(chapter);
    }

    public Chapter findChapterOrThrow(Long chapterId) {
        return chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chapter not found with id: " + chapterId));
    }

    public Chapter resolveOrCreateChapter(Long chapterId, String title, String subject, String description) {
        if (chapterId != null) {
            Chapter existing = findChapterOrThrow(chapterId);
            if (subject != null && !subject.isBlank()) {
                existing.setSubject(subject.trim());
            }
            if (description != null && !description.isBlank()) {
                existing.setDescription(description.trim());
            }
            return chapterRepository.save(existing);
        }

        if (title == null || title.isBlank()) {
            throw new BadRequestException("Provide either an existing chapterId or a chapterTitle in the JSON.");
        }

        String cleanTitle = title.trim();
        return chapterRepository.findByTitleIgnoreCase(cleanTitle)
                .map(existing -> {
                    if (subject != null && !subject.isBlank()) {
                        existing.setSubject(subject.trim());
                    }
                    if (description != null && !description.isBlank()) {
                        existing.setDescription(description.trim());
                    }
                    return chapterRepository.save(existing);
                })
                .orElseGet(() -> {
                    Chapter created = new Chapter();
                    created.setTitle(cleanTitle);
                    created.setSubject(normalizeSubject(subject));
                    created.setDescription(description != null ? description.trim() : null);
                    return chapterRepository.save(created);
                });
    }

    private String normalizeSubject(String subject) {
        return (subject == null || subject.isBlank()) ? "General" : subject.trim();
    }

    public ChapterSummaryDto toSummaryDto(Chapter chapter) {
        long qCount = questionRepository.countByChapterId(chapter.getId());
        long attemptCount = quizAttemptRepository.countByChapterId(chapter.getId());
        Double bestScore = quizAttemptRepository.findBestScoreByChapterId(chapter.getId());
        return new ChapterSummaryDto(
                chapter.getId(),
                chapter.getTitle(),
                chapter.getSubject(),
                chapter.getDescription(),
                qCount,
                attemptCount,
                bestScore,
                chapter.getCreatedAt()
        );
    }
}
