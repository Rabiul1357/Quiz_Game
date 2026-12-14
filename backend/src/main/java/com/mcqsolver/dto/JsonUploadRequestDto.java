package com.mcqsolver.dto;

import java.util.List;

public class JsonUploadRequestDto {
    private Long chapterId;
    private String chapterTitle;
    private String chapter;
    private String subject;
    private String description;
    private boolean replaceExisting;
    private List<JsonQuestionItemDto> questions;

    public Long getChapterId() {
        return chapterId;
    }

    public void setChapterId(Long chapterId) {
        this.chapterId = chapterId;
    }

    public String getChapterTitle() {
        return chapterTitle;
    }

    public void setChapterTitle(String chapterTitle) {
        this.chapterTitle = chapterTitle;
    }

    public String getChapter() {
        return chapter;
    }

    public void setChapter(String chapter) {
        this.chapter = chapter;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isReplaceExisting() {
        return replaceExisting;
    }

    public void setReplaceExisting(boolean replaceExisting) {
        this.replaceExisting = replaceExisting;
    }

    public List<JsonQuestionItemDto> getQuestions() {
        return questions;
    }

    public void setQuestions(List<JsonQuestionItemDto> questions) {
        this.questions = questions;
    }
}
