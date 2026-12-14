package com.mcqsolver.repository;

import com.mcqsolver.entity.Difficulty;
import com.mcqsolver.entity.Question;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByChapterIdOrderByIdAsc(Long chapterId);
    List<Question> findByChapterIdAndDifficultyOrderByIdAsc(Long chapterId, Difficulty difficulty);
    long countByChapterId(Long chapterId);
    void deleteByChapterId(Long chapterId);
}
