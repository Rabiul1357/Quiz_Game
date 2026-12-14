package com.mcqsolver.controller;

import com.mcqsolver.dto.ChapterCreateRequestDto;
import com.mcqsolver.dto.ChapterSummaryDto;
import com.mcqsolver.dto.UploadResultDto;
import com.mcqsolver.service.ChapterService;
import com.mcqsolver.service.QuestionService;
import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final ChapterService chapterService;
    private final QuestionService questionService;

    public AdminController(ChapterService chapterService, QuestionService questionService) {
        this.chapterService = chapterService;
        this.questionService = questionService;
    }

    @PostMapping("/chapters")
    @ResponseStatus(HttpStatus.CREATED)
    public ChapterSummaryDto createChapter(@Valid @RequestBody ChapterCreateRequestDto request) {
        return chapterService.createChapter(request);
    }

    @PutMapping("/chapters/{chapterId}")
    public ChapterSummaryDto updateChapter(
            @PathVariable Long chapterId,
            @Valid @RequestBody ChapterCreateRequestDto request) {
        return chapterService.updateChapter(chapterId, request);
    }

    @DeleteMapping("/chapters/{chapterId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteChapter(@PathVariable Long chapterId) {
        chapterService.deleteChapter(chapterId);
    }

    @DeleteMapping("/questions/{questionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteQuestion(@PathVariable Long questionId) {
        questionService.deleteQuestion(questionId);
    }

    @PostMapping(value = "/upload-json", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public UploadResultDto uploadRawJson(
            @RequestBody String rawJson,
            @RequestParam(required = false) Long chapterId,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) String description,
            @RequestParam(defaultValue = "false") boolean replaceExisting) {
        return questionService.importFromRawJson(
                rawJson, chapterId, chapterTitle, subject, description, replaceExisting);
    }

    @PostMapping(value = "/upload-json-file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public UploadResultDto uploadJsonFile(
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) Long chapterId,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) String description,
            @RequestParam(defaultValue = "false") boolean replaceExisting) {
        return questionService.importFromMultipartFile(
                file, chapterId, chapterTitle, subject, description, replaceExisting);
    }

    @GetMapping("/chapters/{chapterId}/export-json")
    public Map<String, Object> exportChapterJson(@PathVariable Long chapterId) {
        return questionService.exportChapterAsJson(chapterId);
    }

    @GetMapping("/sample-json")
    public Map<String, Object> getSampleJson() {
        Map<String, Object> q1 = new LinkedHashMap<>();
        q1.put("question", "What does HTTP status code 201 indicate?");
        q1.put("options", Map.of(
                "A", "OK",
                "B", "Created",
                "C", "Accepted",
                "D", "No Content"
        ));
        q1.put("correctOption", "B");
        q1.put("explanation", "201 Created means the request succeeded and created a new resource.");
        q1.put("difficulty", "EASY");

        Map<String, Object> q2 = new LinkedHashMap<>();
        q2.put("question", "Which Spring annotation binds a method parameter to a URL path variable?");
        q2.put("options", Map.of(
                "A", "@RequestParam",
                "B", "@RequestBody",
                "C", "@PathVariable",
                "D", "@ResponseBody"
        ));
        q2.put("correctOption", "C");
        q2.put("explanation", "@PathVariable extracts values from URI template variables like /chapters/{id}.");
        q2.put("difficulty", "MEDIUM");

        Map<String, Object> sample = new LinkedHashMap<>();
        sample.put("chapterTitle", "Spring Boot & REST APIs");
        sample.put("subject", "Backend");
        sample.put("description", "REST controllers, HTTP status codes, and Spring annotations");
        sample.put("questions", List.of(q1, q2));
        return sample;
    }
}
