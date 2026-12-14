package com.mcqsolver.repository;

import com.mcqsolver.entity.Chapter;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChapterRepository extends JpaRepository<Chapter, Long> {
    Optional<Chapter> findByTitleIgnoreCase(String title);
    List<Chapter> findAllByOrderByTitleAsc();
}
