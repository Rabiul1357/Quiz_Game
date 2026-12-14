package com.mcqsolver;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class McqSolverIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void uploadChapterJsonAndSolveQuizEndToEnd() throws Exception {
        String payload = """
                {
                  "chapterTitle": "React Hooks Test",
                  "subject": "Frontend",
                  "description": "Testing React hooks chapter upload",
                  "questions": [
                    {
                      "question": "Which hook manages component state in React?",
                      "options": {
                        "A": "useEffect",
                        "B": "useState",
                        "C": "useMemo",
                        "D": "useRef"
                      },
                      "correctOption": "B",
                      "explanation": "useState stores reactive local state.",
                      "difficulty": "EASY"
                    },
                    {
                      "question": "Which hook runs side effects after render?",
                      "options": ["useState", "useEffect", "useContext", "useId"],
                      "answer": "B",
                      "difficulty": "MEDIUM"
                    }
                  ]
                }
                """;

        MvcResult uploadResult = mockMvc.perform(post("/api/admin/upload-json")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.importedCount").value(2))
                .andExpect(jsonPath("$.chapterTitle").value("React Hooks Test"))
                .andReturn();

        JsonNode uploadJson = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        long chapterId = uploadJson.get("chapterId").asLong();

        MvcResult questionsResult = mockMvc.perform(get("/api/chapters/" + chapterId + "/questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andReturn();

        JsonNode questions = objectMapper.readTree(questionsResult.getResponse().getContentAsString());
        long q1Id = questions.get(0).get("id").asLong();
        long q2Id = questions.get(1).get("id").asLong();

        String quizBody = """
                {
                  "chapterId": %d,
                  "answers": {
                    "%d": "B",
                    "%d": "A"
                  }
                }
                """.formatted(chapterId, q1Id, q2Id);

        mockMvc.perform(post("/api/quiz/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(quizBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalQuestions").value(2))
                .andExpect(jsonPath("$.correctAnswers").value(1))
                .andExpect(jsonPath("$.wrongAnswers").value(1))
                .andExpect(jsonPath("$.scorePercentage").value(50.0));
    }
}
