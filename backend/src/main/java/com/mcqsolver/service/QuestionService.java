package com.mcqsolver.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mcqsolver.dto.JsonQuestionItemDto;
import com.mcqsolver.dto.JsonUploadRequestDto;
import com.mcqsolver.dto.QuestionDto;
import com.mcqsolver.dto.UploadResultDto;
import com.mcqsolver.entity.Chapter;
import com.mcqsolver.entity.Difficulty;
import com.mcqsolver.entity.Question;
import com.mcqsolver.exception.BadRequestException;
import com.mcqsolver.exception.ResourceNotFoundException;
import com.mcqsolver.repository.QuestionRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final ChapterService chapterService;
    private final ObjectMapper objectMapper;

    public QuestionService(
            QuestionRepository questionRepository,
            ChapterService chapterService,
            ObjectMapper objectMapper) {
        this.questionRepository = questionRepository;
        this.chapterService = chapterService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<QuestionDto> getQuestionsByChapter(Long chapterId, Difficulty difficulty) {
        chapterService.findChapterOrThrow(chapterId);
        List<Question> questions = (difficulty == null)
                ? questionRepository.findByChapterIdOrderByIdAsc(chapterId)
                : questionRepository.findByChapterIdAndDifficultyOrderByIdAsc(chapterId, difficulty);
        return questions.stream().map(this::toDto).toList();
    }

    @Transactional
    public void deleteQuestion(Long questionId) {
        if (!questionRepository.existsById(questionId)) {
            throw new ResourceNotFoundException("Question not found with id: " + questionId);
        }
        questionRepository.deleteById(questionId);
    }

    @Transactional
    public UploadResultDto importFromRawJson(
            String rawJson,
            Long chapterId,
            String chapterTitle,
            String subject,
            String description,
            boolean replaceExisting) {
        if (rawJson == null || rawJson.isBlank()) {
            throw new BadRequestException("JSON payload cannot be empty.");
        }
        try {
            JsonNode root = objectMapper.readTree(rawJson);
            JsonUploadRequestDto request;
            if (root.isArray()) {
                List<JsonQuestionItemDto> items = objectMapper.convertValue(
                        root, new TypeReference<List<JsonQuestionItemDto>>() {});
                request = new JsonUploadRequestDto();
                request.setQuestions(items);
            } else if (root.isObject()) {
                request = objectMapper.treeToValue(root, JsonUploadRequestDto.class);
            } else {
                throw new BadRequestException("JSON root must be an object or an array of questions.");
            }

            if (chapterId != null) {
                request.setChapterId(chapterId);
            }
            if (chapterTitle != null && !chapterTitle.isBlank()) {
                request.setChapterTitle(chapterTitle);
            }
            if (subject != null && !subject.isBlank()) {
                request.setSubject(subject);
            }
            if (description != null && !description.isBlank()) {
                request.setDescription(description);
            }
            if (replaceExisting) {
                request.setReplaceExisting(true);
            }

            return importQuestions(request);
        } catch (BadRequestException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new BadRequestException("Invalid JSON format: " + ex.getMessage());
        }
    }

    @Transactional
    public UploadResultDto importFromMultipartFile(
            MultipartFile file,
            Long chapterId,
            String chapterTitle,
            String subject,
            String description,
            boolean replaceExisting) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded JSON file is empty.");
        }
        try {
            String rawJson = new String(file.getBytes(), StandardCharsets.UTF_8);
            return importFromRawJson(rawJson, chapterId, chapterTitle, subject, description, replaceExisting);
        } catch (IOException ex) {
            throw new BadRequestException("Failed to read uploaded file: " + ex.getMessage());
        }
    }

    @Transactional
    public UploadResultDto importQuestions(JsonUploadRequestDto request) {
        if (request == null || request.getQuestions() == null || request.getQuestions().isEmpty()) {
            throw new BadRequestException("The JSON must contain a non-empty 'questions' array.");
        }

        String resolvedTitle = (request.getChapterTitle() != null && !request.getChapterTitle().isBlank())
                ? request.getChapterTitle()
                : request.getChapter();

        Chapter chapter = chapterService.resolveOrCreateChapter(
                request.getChapterId(),
                resolvedTitle,
                request.getSubject(),
                request.getDescription());

        if (request.isReplaceExisting()) {
            questionRepository.deleteByChapterId(chapter.getId());
            questionRepository.flush();
        }

        List<Question> entities = new ArrayList<>();
        for (int i = 0; i < request.getQuestions().size(); i++) {
            entities.add(buildQuestionEntity(chapter, request.getQuestions().get(i), i + 1));
        }

        questionRepository.saveAll(entities);
        long totalInChapter = questionRepository.countByChapterId(chapter.getId());

        return new UploadResultDto(
                chapter.getId(),
                chapter.getTitle(),
                chapter.getSubject(),
                entities.size(),
                totalInChapter,
                request.isReplaceExisting(),
                "Imported " + entities.size() + " question(s) into chapter '" + chapter.getTitle() + "'."
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportChapterAsJson(Long chapterId) {
        Chapter chapter = chapterService.findChapterOrThrow(chapterId);
        List<Question> questions = questionRepository.findByChapterIdOrderByIdAsc(chapterId);

        List<Map<String, Object>> exportedQuestions = questions.stream().map(q -> {
            Map<String, String> options = new LinkedHashMap<>();
            options.put("A", q.getOptionA());
            options.put("B", q.getOptionB());
            options.put("C", q.getOptionC());
            options.put("D", q.getOptionD());

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("question", q.getQuestionText());
            item.put("options", options);
            item.put("correctOption", q.getCorrectOption());
            item.put("explanation", q.getExplanation() != null ? q.getExplanation() : "");
            item.put("difficulty", q.getDifficulty().name());
            return item;
        }).toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("chapterTitle", chapter.getTitle());
        payload.put("subject", chapter.getSubject());
        payload.put("description", chapter.getDescription() != null ? chapter.getDescription() : "");
        payload.put("questions", exportedQuestions);
        return payload;
    }

    private Question buildQuestionEntity(Chapter chapter, JsonQuestionItemDto item, int index) {
        String text = firstNonBlank(item.getQuestion(), item.getQuestionText());
        if (text == null) {
            throw new BadRequestException("Question #" + index + " is missing 'question' text.");
        }

        Map<String, String> opts = extractOptions(item, index);
        String correct = resolveCorrectOption(item, opts, index);

        Question q = new Question();
        q.setChapter(chapter);
        q.setQuestionText(text.trim());
        q.setOptionA(opts.get("A"));
        q.setOptionB(opts.get("B"));
        q.setOptionC(opts.get("C"));
        q.setOptionD(opts.get("D"));
        q.setCorrectOption(correct);
        q.setExplanation(item.getExplanation() != null ? item.getExplanation().trim() : null);
        q.setDifficulty(parseDifficulty(item.getDifficulty(), index));
        return q;
    }

    private Map<String, String> extractOptions(JsonQuestionItemDto item, int index) {
        Map<String, String> result = new LinkedHashMap<>();

        if (item.getOptions() instanceof Map<?, ?> rawMap) {
            for (Map.Entry<?, ?> entry : rawMap.entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    String key = entry.getKey().toString().trim().toUpperCase(Locale.ROOT);
                    result.put(key, entry.getValue().toString().trim());
                }
            }
        } else if (item.getOptions() instanceof List<?> rawList) {
            if (rawList.size() != 4) {
                throw new BadRequestException("Question #" + index + " 'options' array must have exactly 4 items.");
            }
            String[] keys = {"A", "B", "C", "D"};
            for (int i = 0; i < 4; i++) {
                Object val = rawList.get(i);
                result.put(keys[i], val != null ? val.toString().trim() : "");
            }
        } else {
            if (item.getOptionA() != null) result.put("A", item.getOptionA().trim());
            if (item.getOptionB() != null) result.put("B", item.getOptionB().trim());
            if (item.getOptionC() != null) result.put("C", item.getOptionC().trim());
            if (item.getOptionD() != null) result.put("D", item.getOptionD().trim());
        }

        for (String key : List.of("A", "B", "C", "D")) {
            String val = result.get(key);
            if (val == null || val.isBlank()) {
                throw new BadRequestException(
                        "Question #" + index + " is missing option '" + key + "'. Provide options A, B, C, and D.");
            }
        }
        return result;
    }

    private String resolveCorrectOption(JsonQuestionItemDto item, Map<String, String> opts, int index) {
        String raw = firstNonBlank(item.getCorrectOption(), item.getAnswer());
        if (raw == null) {
            throw new BadRequestException("Question #" + index + " is missing 'correctOption' (A, B, C, or D).");
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT);
        if (List.of("A", "B", "C", "D").contains(normalized)) {
            return normalized;
        }
        switch (normalized) {
            case "1" -> { return "A"; }
            case "2" -> { return "B"; }
            case "3" -> { return "C"; }
            case "4" -> { return "D"; }
            default -> {
                for (Map.Entry<String, String> entry : opts.entrySet()) {
                    if (entry.getValue().equalsIgnoreCase(raw.trim())) {
                        return entry.getKey();
                    }
                }
                throw new BadRequestException(
                        "Question #" + index + " has invalid correctOption '" + raw + "'. Use A, B, C, or D.");
            }
        }
    }

    private Difficulty parseDifficulty(String raw, int index) {
        if (raw == null || raw.isBlank()) {
            return Difficulty.MEDIUM;
        }
        try {
            return Difficulty.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(
                    "Question #" + index + " has invalid difficulty '" + raw + "'. Allowed: EASY, MEDIUM, HARD.");
        }
    }

    private String firstNonBlank(String primary, String fallback) {
        if (primary != null && !primary.isBlank()) {
            return primary;
        }
        if (fallback != null && !fallback.isBlank()) {
            return fallback;
        }
        return null;
    }

    public QuestionDto toDto(Question q) {
        return new QuestionDto(
                q.getId(),
                q.getChapter().getId(),
                q.getQuestionText(),
                q.getOptionA(),
                q.getOptionB(),
                q.getOptionC(),
                q.getOptionD(),
                q.getCorrectOption(),
                q.getExplanation(),
                q.getDifficulty()
        );
    }
}
