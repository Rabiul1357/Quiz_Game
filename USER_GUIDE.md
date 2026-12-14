# MCQ Studio — User & Admin Usage Guide

Welcome to **MCQ Studio**, a full-stack chapter-wise MCQ Question Solver built with **React + Vite**, **Spring Boot 3 (Java 21)**, and a **SQL database** (pre-configured with an embedded file-based SQL database in MySQL mode, plus ready-to-use MySQL 8.0 configuration).

---

## 1. Project Structure

- `backend/` — Spring Boot REST API + Spring Data JPA + SQL entities (`chapters`, `questions`, `quiz_attempts`)
- `frontend/` — React web app with **User Section** and **Admin Section**
- `database/schema.sql` — MySQL 8.0 SQL schema reference
- `sample-questions/spring-boot-chapter.json` — Ready-to-upload sample chapter JSON file
- `start-backend.ps1` / `start-frontend.ps1` — One-command PowerShell launchers

---

## 2. How to Start the Application

Open **two PowerShell terminals** in `c:\antiGravity_Projects`:

### Terminal 1 — Start Spring Boot Backend (Port `8080`)
```powershell
.\start-backend.ps1
```
*(Uses the embedded file-based SQL database stored in `backend/data/mcq_solver_db` so it works immediately with zero password setup.)*

#### Optional: Connect to Your Local MySQL 8.0 Server
1. Set your MySQL credentials in environment variables and run with `-Profile mysql`:
   ```powershell
   $env:DB_USERNAME = "root"
   $env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
   .\start-backend.ps1 -Profile mysql
   ```
   Spring Boot automatically creates the `mcq_solver_db` database and tables (`chapters`, `questions`, `quiz_attempts`).

### Terminal 2 — Start React Frontend (Port `5173`)
```powershell
.\start-frontend.ps1
```

Then open your browser at:
**http://localhost:5173**

---

## 3. Using the Admin Section (Upload Chapter-wise JSON MCQs)

1. Click **Admin Section** in the top navigation bar.
2. Choose how you want to assign the chapter:
   - **Read from JSON**: Uses `"chapterTitle"`, `"subject"`, and `"description"` from your JSON file. If that chapter already exists, new questions are added to it (unless **Replace existing questions** is checked).
   - **Existing Chapter**: Pick any existing chapter from the dropdown and upload either a full JSON object or a plain `[ ... ]` array of questions.
   - **New Chapter**: Type a new chapter title and subject in the form, then upload your questions.
3. Upload your questions in either of two ways:
   - Drag and drop (or click to browse) a `.json` file (try `sample-questions/spring-boot-chapter.json`), **OR**
   - Paste/edit JSON directly in the **JSON Payload** editor.
4. Click **Validate JSON** to preview the detected chapter and question count.
5. Check **Replace existing questions** only if you want to overwrite old questions in that chapter.
6. Click **Upload Chapter MCQs** to save them into the SQL database.
7. From the **Existing Chapters** panel on the right, you can also:
   - Click **View** to inspect all questions in a chapter or delete individual questions.
   - Click the **Download** icon to export any chapter as a `.json` backup.
   - Click the **Trash** icon to delete an entire chapter.

### Supported JSON Format
```json
{
  "chapterTitle": "Java Basics",
  "subject": "Java",
  "description": "Core Java syntax and OOP",
  "questions": [
    {
      "question": "Which keyword is used to inherit a class in Java?",
      "options": {
        "A": "implements",
        "B": "extends",
        "C": "inherits",
        "D": "super"
      },
      "correctOption": "B",
      "explanation": "The extends keyword is used for class inheritance.",
      "difficulty": "EASY"
    }
  ]
}
```
*(Tip: `options` can also be a 4-item array `["opt1", "opt2", "opt3", "opt4"]`, and `difficulty` can be `EASY`, `MEDIUM`, or `HARD`.)*

---

## 4. Using the User Section (Solve MCQs)

1. Click **User Section** in the top navigation bar.
2. Search chapters or filter by subject pill.
3. Each chapter card offers two solving modes:
   - **Practice**: Instant feedback after selecting an option, showing whether you were right or wrong along with the explanation.
   - **Start Exam**: Timed test across the chapter with a question navigator palette. Click **Finish & Submit Exam** when done to save your attempt to SQL (`quiz_attempts`) and see your percentage score, breakdown, and full answer review.
4. Filter questions by difficulty (`All`, `Easy`, `Medium`, `Hard`) or click **Shuffle** during a session.
