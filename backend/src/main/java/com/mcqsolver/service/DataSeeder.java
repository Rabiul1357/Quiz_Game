package com.mcqsolver.service;

import com.mcqsolver.dto.JsonQuestionItemDto;
import com.mcqsolver.dto.JsonUploadRequestDto;
import com.mcqsolver.repository.ChapterRepository;
import java.util.List;
import java.util.Map;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final ChapterRepository chapterRepository;
    private final QuestionService questionService;

    public DataSeeder(ChapterRepository chapterRepository, QuestionService questionService) {
        this.chapterRepository = chapterRepository;
        this.questionService = questionService;
    }

    @Override
    public void run(String... args) {
        if (chapterRepository.count() > 0) {
            return;
        }

        JsonUploadRequestDto javaChapter = new JsonUploadRequestDto();
        javaChapter.setChapterTitle("Java Fundamentals");
        javaChapter.setSubject("Java");
        javaChapter.setDescription("Core Java syntax, OOP concepts, and JVM basics");
        javaChapter.setQuestions(List.of(
                item(
                        "Which keyword is used to inherit a class in Java?",
                        Map.of("A", "implements", "B", "extends", "C", "inherits", "D", "super"),
                        "B",
                        "In Java, a subclass uses the 'extends' keyword to inherit from a superclass.",
                        "EASY"
                ),
                item(
                        "What is the size of an 'int' data type in Java?",
                        Map.of("A", "16-bit", "B", "32-bit", "C", "64-bit", "D", "Platform dependent"),
                        "B",
                        "Java specifies that 'int' is always a 32-bit signed two's complement integer across all platforms.",
                        "EASY"
                ),
                item(
                        "Which collection class does NOT allow duplicate elements?",
                        Map.of("A", "ArrayList", "B", "LinkedList", "C", "HashSet", "D", "Vector"),
                        "C",
                        "HashSet implements the Set interface, which guarantees element uniqueness.",
                        "MEDIUM"
                ),
                item(
                        "Which method in Object class is used to notify a single waiting thread?",
                        Map.of("A", "wake()", "B", "notify()", "C", "signal()", "D", "resume()"),
                        "B",
                        "Object.notify() wakes up a single thread that is waiting on the object's monitor.",
                        "HARD"
                )
        ));
        questionService.importQuestions(javaChapter);

        JsonUploadRequestDto sqlChapter = new JsonUploadRequestDto();
        sqlChapter.setChapterTitle("SQL & Relational Databases");
        sqlChapter.setSubject("Database");
        sqlChapter.setDescription("Queries, joins, normalization, and keys");
        sqlChapter.setQuestions(List.of(
                item(
                        "Which SQL clause is used to filter groups created by GROUP BY?",
                        Map.of("A", "WHERE", "B", "HAVING", "C", "ORDER BY", "D", "DISTINCT"),
                        "B",
                        "WHERE filters rows before grouping, whereas HAVING filters grouped results after GROUP BY.",
                        "MEDIUM"
                ),
                item(
                        "Which constraint uniquely identifies each record in a relational table and disallows NULL?",
                        Map.of("A", "FOREIGN KEY", "B", "CHECK", "C", "PRIMARY KEY", "D", "INDEX"),
                        "C",
                        "A PRIMARY KEY enforces both uniqueness and NOT NULL on the column(s).",
                        "EASY"
                ),
                item(
                        "Which JOIN returns all rows from the left table and matching rows from the right table?",
                        Map.of("A", "INNER JOIN", "B", "LEFT JOIN", "C", "RIGHT JOIN", "D", "CROSS JOIN"),
                        "B",
                        "LEFT JOIN (LEFT OUTER JOIN) keeps every row from the left table, filling NULLs when no match exists on the right.",
                        "EASY"
                )
        ));
        questionService.importQuestions(sqlChapter);
    }

    private JsonQuestionItemDto item(
            String question,
            Map<String, String> options,
            String correct,
            String explanation,
            String difficulty) {
        JsonQuestionItemDto dto = new JsonQuestionItemDto();
        dto.setQuestion(question);
        dto.setOptions(options);
        dto.setCorrectOption(correct);
        dto.setExplanation(explanation);
        dto.setDifficulty(difficulty);
        return dto;
    }
}
