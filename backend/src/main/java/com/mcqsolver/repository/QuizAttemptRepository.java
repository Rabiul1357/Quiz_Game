package com.mcqsolver.repository;

import com.mcqsolver.entity.QuizAttempt;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    long countByChapterId(Long chapterId);

    @Query("SELECT MAX(a.scorePercentage) FROM QuizAttempt a WHERE a.chapter.id = :chapterId")
    Double findBestScoreByChapterId(@Param("chapterId") Long chapterId);

    List<QuizAttempt> findTop10ByOrderBySubmittedAtDesc();
}
