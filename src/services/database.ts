import * as SQLite from "expo-sqlite";

export const database = SQLite.openDatabaseSync("ai_mentor.db");

export type Subject = {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
};

export type Topic = {
  id: number;
  subject_id: number;
  title: string;
  content: string | null;
  completed: number;
  created_at: string;
};

export type SubjectProgress = {
  id: number;
  name: string;
  description: string | null;
  total_topics: number;
  completed_topics: number;
  percentage: number;
};

export type TopicPerformance = Topic & {
  attempts: number;
  mastery: number | null;
};

export type LearningStats = {
  totalTopics: number;
  completedTopics: number;
  completionPercentage: number;
  quizzesTaken: number;
  questionsAnswered: number;
  averageScore: number;
  currentStreak: number;
};

export type QuizQuestion = {
  id: number;
  topic_id: number;
  topic_title: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation: string;
};

export type QuizAttempt = {
  id: number;
  topic_id: number | null;
  score: number;
  total_questions: number;
  attempted_at: string;
  duration_seconds: number;
};

const lessonContent: Record<string, string> = {
  Variables: `LESSON OVERVIEW
A variable is a named place used to store a value. Python creates a variable when you assign a value to a name.

KEY POINTS
• Use = to assign a value.
• Variable names can contain letters, numbers and underscores, but cannot start with a number.
• Python is case-sensitive: age and Age are different names.
• You do not need to declare a variable's type before assigning a value.

EXAMPLE
name = "Ayesha"
age = 20
print(name)
print(age)

PRACTICE
Create variables for your name, age and favourite subject, then print all three.`,
  "Data Types": `LESSON OVERVIEW
A data type describes the kind of value stored in a variable.

COMMON PYTHON TYPES
• str: text, for example "Hello"
• int: whole numbers, for example 25
• float: decimal numbers, for example 3.14
• bool: True or False
• list: an ordered, changeable collection
• tuple: an ordered, unchangeable collection
• dict: key-value pairs

EXAMPLE
student = "Ali"
age = 19
percentage = 87.5
is_enrolled = True

print(type(student))
print(type(age))
print(type(percentage))
print(type(is_enrolled))

PRACTICE
Create one value of type str, int, float and bool. Use type() to inspect each value.`,
  Conditions: `LESSON OVERVIEW
Conditional statements let a program make decisions. Python uses if, elif and else.

KEY POINTS
• if checks the first condition.
• elif checks another condition when earlier conditions are false.
• else runs when no earlier condition is true.
• Indentation defines the block of code.

EXAMPLE
marks = 76

if marks >= 80:
    print("Excellent")
elif marks >= 50:
    print("Passed")
else:
    print("Try again")

PRACTICE
Write a program that checks whether a number is positive, negative or zero.`,
  Loops: `LESSON OVERVIEW
Loops repeat a block of code. Python provides for and while loops.

KEY POINTS
• for is useful when iterating over a sequence or range.
• while repeats as long as its condition is true.
• break exits a loop.
• continue skips to the next iteration.

EXAMPLE
for number in range(1, 6):
    print(number)

count = 1
while count <= 3:
    print("Learning Python")
    count += 1

PRACTICE
Print the numbers from 1 to 10 using a for loop, then try a while loop.`,
  Functions: `LESSON OVERVIEW
A function is a reusable block of code. Define a function with def and call it by using its name.

KEY POINTS
• Parameters receive input values.
• Arguments are the values passed to a function.
• return sends a result back to the caller.
• Functions help organize code and reduce repetition.

EXAMPLE
def greet(name):
    return "Hello, " + name

message = greet("Sara")
print(message)

PRACTICE
Create a function named add that accepts two numbers and returns their sum.`,
  "Object-Oriented Programming": `LESSON OVERVIEW
Object-oriented programming (OOP) organizes programs using classes and objects.

KEY POINTS
• A class is a blueprint for creating objects.
• An object is an instance of a class.
• Attributes store object data.
• Methods are functions defined inside a class.
• Inheritance lets one class reuse or extend another class.

EXAMPLE
class Student:
    def __init__(self, name):
        self.name = name

    def introduce(self):
        print("My name is", self.name)

student = Student("Hina")
student.introduce()

PRACTICE
Create a Book class with a title attribute and a method that displays the title.`,
};

const pythonQuizBank: Array<{
  topic: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}> = [
  { topic: "Variables", question: "Which symbol assigns a value to a variable in Python?", options: ["==", "=", ":", "->"], answer: 1, explanation: "The single equals sign (=) assigns a value. Double equals (==) compares values." },
  { topic: "Variables", question: "Which is a valid Python variable name?", options: ["2name", "student-name", "student_name", "class"], answer: 2, explanation: "Names may contain underscores and cannot begin with a digit. 'class' is reserved." },
  { topic: "Data Types", question: "What is the type of 12.5 in Python?", options: ["int", "str", "float", "bool"], answer: 2, explanation: "A number containing a decimal point is a float." },
  { topic: "Data Types", question: "Which value has the Boolean type?", options: ['"True"', "True", "1.0", '"False"'], answer: 1, explanation: "True and False without quotation marks are Boolean values." },
  { topic: "Conditions", question: "Which keyword checks another condition after an if?", options: ["otherwise", "elseif", "elif", "then"], answer: 2, explanation: "Python uses elif for an additional conditional branch." },
  { topic: "Conditions", question: "What happens when an if condition is false and there is an else block?", options: ["The else block runs", "The program always stops", "The if block repeats", "Python skips the whole file"], answer: 0, explanation: "The else block runs when the if condition (and any preceding elif conditions) are false." },
  { topic: "Loops", question: "What values are produced by range(1, 4)?", options: ["1, 2, 3, 4", "0, 1, 2, 3", "1, 2, 3", "2, 3, 4"], answer: 2, explanation: "The stop value is excluded, so range(1, 4) produces 1, 2 and 3." },
  { topic: "Loops", question: "Which statement exits a loop immediately?", options: ["skip", "continue", "pass", "break"], answer: 3, explanation: "break terminates the nearest enclosing loop." },
  { topic: "Functions", question: "Which keyword defines a function in Python?", options: ["function", "def", "fun", "define"], answer: 1, explanation: "Python function definitions begin with the def keyword." },
  { topic: "Functions", question: "Which keyword sends a result back from a function?", options: ["print", "break", "return", "yielding"], answer: 2, explanation: "return exits the function and provides its result to the caller." },
  { topic: "Object-Oriented Programming", question: "What is a class?", options: ["A loop", "A blueprint for objects", "A variable value", "A Python package only"], answer: 1, explanation: "A class defines the attributes and methods that its objects can have." },
  { topic: "Object-Oriented Programming", question: "Which method commonly initializes a new Python object?", options: ["start()", "__init__()", "main()", "constructor()"], answer: 1, explanation: "__init__ is called to initialize a newly created instance." },
];

export async function initializeDatabase(): Promise<void> {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      completed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subject_id) REFERENCES subjects(id)
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id INTEGER,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      attempted_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id INTEGER NOT NULL,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_answer INTEGER NOT NULL,
      explanation TEXT NOT NULL,
      UNIQUE(topic_id, question),
      FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_activity (
      activity_date TEXT PRIMARY KEY,
      questions_answered INTEGER NOT NULL DEFAULT 0,
      study_minutes INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS local_chat_conversations (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'New Chat',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS local_chat_messages (
  id TEXT PRIMARY KEY NOT NULL,
  conversation_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  image_uri TEXT,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  FOREIGN KEY (conversation_id)
    REFERENCES local_chat_conversations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_local_chat_user
  ON local_chat_conversations(user_id, updated_at);

CREATE INDEX IF NOT EXISTS idx_local_chat_messages
  ON local_chat_messages(conversation_id, created_at);
        CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('quiz', 'assignment')),
      title TEXT NOT NULL,
      course TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'adaptive',
      question_count INTEGER NOT NULL DEFAULT 0,
      assessment_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS assessment_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id TEXT NOT NULL,
      answers_json TEXT NOT NULL,
      results_json TEXT,
      status TEXT NOT NULL DEFAULT 'in_progress',
      score REAL,
      max_score REAL,
      submitted_at TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (assessment_id)
        REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_assessments_created
      ON assessments(created_at);

    CREATE INDEX IF NOT EXISTS idx_assessment_submissions_assessment
      ON assessment_submissions(assessment_id);

    CREATE INDEX IF NOT EXISTS idx_topics_subject_id ON topics(subject_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_attempts_topic_id ON quiz_attempts(topic_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_attempts_date ON quiz_attempts(attempted_at);
  `);

  const columns = await database.getAllAsync<{ name: string }>(
    "PRAGMA table_info(quiz_attempts)"
  );
  if (!columns.some((column) => column.name === "duration_seconds")) {
    await database.execAsync(
      "ALTER TABLE quiz_attempts ADD COLUMN duration_seconds INTEGER NOT NULL DEFAULT 0"
    );
  }

  // Add image support to existing chat history without deleting saved messages.
  const chatColumns = await database.getAllAsync<{ name: string }>(
    "PRAGMA table_info(chat_messages)"
  );

  if (!chatColumns.some((column) => column.name === "image_uri")) {
    await database.execAsync(
      "ALTER TABLE chat_messages ADD COLUMN image_uri TEXT"
    );
  }
}

export async function testDatabase(): Promise<boolean> {
  const testName = "__AI_MENTOR_DB_TEST__";
  try {
    await database.runAsync("DELETE FROM subjects WHERE name = ?", testName);
    await database.runAsync(
      "INSERT INTO subjects (name, description) VALUES (?, ?)",
      testName,
      "Temporary database test"
    );
    const result = await database.getFirstAsync<{ name: string }>(
      "SELECT name FROM subjects WHERE name = ? LIMIT 1",
      testName
    );
    return result?.name === testName;
  } finally {
    await database.runAsync("DELETE FROM subjects WHERE name = ?", testName);
  }
}

export async function getSubjects(): Promise<Subject[]> {
  return database.getAllAsync<Subject>(
    "SELECT id, name, description, created_at FROM subjects ORDER BY id ASC"
  );
}

export async function seedSubjects(): Promise<void> {
  const subjects = [
    { name: "Python", description: "Learn Python programming from the basics." },
    { name: "Mobile Development", description: "Learn to build mobile applications." },
    { name: "Artificial Intelligence", description: "Explore AI concepts and intelligent systems." },
  ];

  for (const subject of subjects) {
    await database.runAsync(
      "INSERT OR IGNORE INTO subjects (name, description) VALUES (?, ?)",
      subject.name,
      subject.description
    );
  }
}

export async function seedPythonTopics(): Promise<void> {
  const python = await database.getFirstAsync<{ id: number }>(
    "SELECT id FROM subjects WHERE name = ? LIMIT 1",
    "Python"
  );
  if (!python) throw new Error("Python subject not found in database.");

  for (const [title, content] of Object.entries(lessonContent)) {
    const existing = await database.getFirstAsync<{ id: number }>(
      "SELECT id FROM topics WHERE subject_id = ? AND title = ? LIMIT 1",
      python.id,
      title
    );

    if (!existing) {
      await database.runAsync(
        "INSERT INTO topics (subject_id, title, content) VALUES (?, ?, ?)",
        python.id,
        title,
        content
      );
    } else {
      // Update lesson text without changing the saved completion status.
      await database.runAsync(
        "UPDATE topics SET content = ? WHERE id = ?",
        content,
        existing.id
      );
    }
  }

  await seedPythonQuizQuestions();
}

export async function seedPythonQuizQuestions(): Promise<void> {
  for (const item of pythonQuizBank) {
    const topic = await database.getFirstAsync<{ id: number }>(
      "SELECT id FROM topics WHERE title = ? LIMIT 1",
      item.topic
    );
    if (!topic) continue;

    await database.runAsync(
      `INSERT OR IGNORE INTO quiz_questions
       (topic_id, question, options_json, correct_answer, explanation)
       VALUES (?, ?, ?, ?, ?)`,
      topic.id,
      item.question,
      JSON.stringify(item.options),
      item.answer,
      item.explanation
    );
  }
}

export async function getTopics(subjectId: number): Promise<Topic[]> {
  return database.getAllAsync<Topic>(
    `SELECT id, subject_id, title, content, completed, created_at
     FROM topics WHERE subject_id = ? ORDER BY id ASC`,
    subjectId
  );
}

export async function getAllTopics(): Promise<Topic[]> {
  return database.getAllAsync<Topic>(
    "SELECT id, subject_id, title, content, completed, created_at FROM topics ORDER BY subject_id, id"
  );
}

export async function getTopicById(topicId: number): Promise<Topic | null> {
  const topic = await database.getFirstAsync<Topic>(
    `SELECT id, subject_id, title, content, completed, created_at
     FROM topics WHERE id = ? LIMIT 1`,
    topicId
  );
  return topic ?? null;
}

export async function setTopicCompleted(
  topicId: number,
  completed: boolean
): Promise<void> {
  await database.runAsync(
    "UPDATE topics SET completed = ? WHERE id = ?",
    completed ? 1 : 0,
    topicId
  );
  await database.runAsync(
    `INSERT OR IGNORE INTO learning_activity (activity_date)
     VALUES (date('now', 'localtime'))`
  );
}

export async function getSubjectProgress(): Promise<SubjectProgress[]> {
  const rows = await database.getAllAsync<{
    id: number;
    name: string;
    description: string | null;
    total_topics: number;
    completed_topics: number;
  }>(`
    SELECT s.id, s.name, s.description,
      COUNT(t.id) AS total_topics,
      COALESCE(SUM(CASE WHEN t.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_topics
    FROM subjects s
    LEFT JOIN topics t ON t.subject_id = s.id
    GROUP BY s.id, s.name, s.description
    ORDER BY s.id
  `);

  return rows.map((row) => ({
    ...row,
    percentage: row.total_topics
      ? Math.round((row.completed_topics / row.total_topics) * 100)
      : 0,
  }));
}

export async function getTopicPerformance(): Promise<TopicPerformance[]> {
  return database.getAllAsync<TopicPerformance>(`
    SELECT t.id, t.subject_id, t.title, t.content, t.completed, t.created_at,
      COUNT(q.id) AS attempts,
      CASE WHEN COUNT(q.id) = 0 THEN NULL
        ELSE ROUND(100.0 * SUM(q.score) / SUM(q.total_questions))
      END AS mastery
    FROM topics t
    LEFT JOIN quiz_attempts q ON q.topic_id = t.id
    GROUP BY t.id
    ORDER BY t.id
  `);
}

export async function getLearningStats(): Promise<LearningStats> {
  const topicStats = await database.getFirstAsync<{
    total: number;
    completed: number;
  }>(`
    SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed
    FROM topics
  `);

  const quizStats = await database.getFirstAsync<{
    quizzes: number;
    questions: number;
    score: number;
    total: number;
  }>(`
    SELECT COUNT(*) AS quizzes,
      COALESCE(SUM(total_questions), 0) AS questions,
      COALESCE(SUM(score), 0) AS score,
      COALESCE(SUM(total_questions), 0) AS total
    FROM quiz_attempts
  `);

  const activity = await database.getAllAsync<{ activity_date: string }>(
    "SELECT activity_date FROM learning_activity ORDER BY activity_date DESC LIMIT 400"
  );

  let streak = 0;
  if (activity.length) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const latest = new Date(`${activity[0].activity_date}T00:00:00`);
    const daysBehind = Math.round((today.getTime() - latest.getTime()) / 86400000);

    if (daysBehind <= 1) {
      let expected = new Date(latest);
      for (const item of activity) {
        const current = new Date(`${item.activity_date}T00:00:00`);
        const diff = Math.round((expected.getTime() - current.getTime()) / 86400000);
        if (diff === 0) {
          streak += 1;
          expected.setDate(expected.getDate() - 1);
        } else if (diff > 0) {
          break;
        }
      }
    }
  }

  const totalTopics = topicStats?.total ?? 0;
  const completedTopics = topicStats?.completed ?? 0;
  const totalQuestions = quizStats?.total ?? 0;

  return {
    totalTopics,
    completedTopics,
    completionPercentage: totalTopics
      ? Math.round((completedTopics / totalTopics) * 100)
      : 0,
    quizzesTaken: quizStats?.quizzes ?? 0,
    questionsAnswered: quizStats?.questions ?? 0,
    averageScore: totalQuestions
      ? Math.round(((quizStats?.score ?? 0) / totalQuestions) * 100)
      : 0,
    currentStreak: streak,
  };
}

export async function getQuizQuestions(
  topicId?: number,
  limit = 10
): Promise<QuizQuestion[]> {
  const rows = await database.getAllAsync<{
    id: number;
    topic_id: number;
    topic_title: string;
    question: string;
    options_json: string;
    correct_answer: number;
    explanation: string;
  }>(
    `SELECT q.id, q.topic_id, t.title AS topic_title, q.question,
      q.options_json, q.correct_answer, q.explanation
     FROM quiz_questions q
     JOIN topics t ON t.id = q.topic_id
     ${topicId ? "WHERE q.topic_id = ?" : ""}
     ORDER BY RANDOM()
     LIMIT ?`,
    ...(topicId ? [topicId, limit] : [limit])
  );

  return rows.map((row) => ({
    id: row.id,
    topic_id: row.topic_id,
    topic_title: row.topic_title,
    question: row.question,
    options: JSON.parse(row.options_json) as string[],
    correct_answer: row.correct_answer,
    explanation: row.explanation,
  }));
}

export async function saveQuizAttempt(
  topicId: number | null,
  score: number,
  totalQuestions: number,
  durationSeconds = 0
): Promise<void> {
  await database.runAsync(
    `INSERT INTO quiz_attempts
      (topic_id, score, total_questions, duration_seconds)
     VALUES (?, ?, ?, ?)`,
    topicId,
    score,
    totalQuestions,
    durationSeconds
  );

  await database.runAsync(
    `INSERT INTO learning_activity (activity_date, questions_answered)
     VALUES (date('now', 'localtime'), ?)
     ON CONFLICT(activity_date) DO UPDATE SET
       questions_answered = questions_answered + excluded.questions_answered`,
    totalQuestions
  );
}

export async function getRecentQuizAttempts(limit = 5): Promise<QuizAttempt[]> {
  return database.getAllAsync<QuizAttempt>(
    `SELECT id, topic_id, score, total_questions, attempted_at,
      duration_seconds
     FROM quiz_attempts
     ORDER BY id DESC LIMIT ?`,
    limit
  );
}

export async function saveChatMessage(
  role: "user" | "assistant",
  message: string,
  imageUri: string | null = null
): Promise<void> {
  await database.runAsync(
    `INSERT INTO chat_messages (role, message, image_uri)
     VALUES (?, ?, ?)`,
    role,
    message,
    imageUri
  );
}

export async function getChatMessages(): Promise<
  Array<{
    id: number;
    role: string;
    message: string;
    image_uri: string | null;
    created_at: string;
  }>
> {
  return database.getAllAsync(
    `SELECT id, role, message, image_uri, created_at
     FROM chat_messages
     ORDER BY id ASC`
  );
}

export async function clearChatHistory(): Promise<void> {
  await database.runAsync("DELETE FROM chat_messages");
}


// ------------------------------------------------------------
// CUSTOM COURSE MANAGEMENT
// These functions work with the existing subjects table.
// Existing courses, lessons, quiz questions and progress remain
// in the same SQLite database.
// ------------------------------------------------------------

/** Create a course and return its new database ID. */
export async function addSubject(
  name: string,
  description: string | null = null
): Promise<number> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error("Course name is required.");
  }

  const result = await database.runAsync(
    "INSERT INTO subjects (name, description) VALUES (?, ?)",
    cleanName,
    description?.trim() || null
  );

  return result.lastInsertRowId;
}

/** Rename a course and optionally update its description. */
export async function updateSubject(
  subjectId: number,
  name: string,
  description: string | null
): Promise<void> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error("Course name is required.");
  }

  await database.runAsync(
    "UPDATE subjects SET name = ?, description = ? WHERE id = ?",
    cleanName,
    description?.trim() || null,
    subjectId
  );
}

/**
 * Delete a course and its dependent learning data.
 * The operation is transactional so a failure does not leave
 * half-deleted course data. Other courses are not affected.
 */
export async function deleteSubject(subjectId: number): Promise<void> {
  await database.withTransactionAsync(async () => {
    await database.runAsync(
      `DELETE FROM quiz_questions
       WHERE topic_id IN (SELECT id FROM topics WHERE subject_id = ?)`,
      subjectId
    );

    await database.runAsync(
      `DELETE FROM quiz_attempts
       WHERE topic_id IN (SELECT id FROM topics WHERE subject_id = ?)`,
      subjectId
    );

    await database.runAsync(
      "DELETE FROM topics WHERE subject_id = ?",
      subjectId
    );

    await database.runAsync(
      "DELETE FROM subjects WHERE id = ?",
      subjectId
    );
  });
}

/** Add a lesson to a course and return its new ID. */
export async function addTopic(
  subjectId: number,
  title: string,
  content: string | null = null
): Promise<number> {
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new Error("Lesson title is required.");
  }

  const course = await database.getFirstAsync<{ id: number }>(
    "SELECT id FROM subjects WHERE id = ? LIMIT 1",
    subjectId
  );

  if (!course) {
    throw new Error("The selected course does not exist.");
  }

  const result = await database.runAsync(
    "INSERT INTO topics (subject_id, title, content) VALUES (?, ?, ?)",
    subjectId,
    cleanTitle,
    content?.trim() || null
  );

  return result.lastInsertRowId;
}

/** Edit a lesson without resetting its completion status. */
export async function updateTopic(
  topicId: number,
  title: string,
  content: string | null
): Promise<void> {
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new Error("Lesson title is required.");
  }

  await database.runAsync(
    "UPDATE topics SET title = ?, content = ? WHERE id = ?",
    cleanTitle,
    content?.trim() || null,
    topicId
  );
}

/**
 * Delete a lesson and its quiz questions/attempt history.
 * Other lessons and courses remain unchanged.
 */
export async function deleteTopic(topicId: number): Promise<void> {
  await database.withTransactionAsync(async () => {
    await database.runAsync(
      "DELETE FROM quiz_questions WHERE topic_id = ?",
      topicId
    );

    await database.runAsync(
      "DELETE FROM quiz_attempts WHERE topic_id = ?",
      topicId
    );

    await database.runAsync(
      "DELETE FROM topics WHERE id = ?",
      topicId
    );
  });
}

/** Add a multiple-choice question to a lesson's quiz. */
export async function addQuizQuestion(
  topicId: number,
  question: string,
  options: string[],
  correctAnswer: number,
  explanation: string
): Promise<number> {
  const cleanQuestion = question.trim();
  const cleanOptions = options.map((option) => option.trim());

  if (!cleanQuestion) {
    throw new Error("Question text is required.");
  }
  if (cleanOptions.length < 2 || cleanOptions.some((option) => !option)) {
    throw new Error("Provide at least two non-empty answer options.");
  }
  if (
    !Number.isInteger(correctAnswer) ||
    correctAnswer < 0 ||
    correctAnswer >= cleanOptions.length
  ) {
    throw new Error("The correct answer must match one of the options.");
  }

  const topic = await database.getFirstAsync<{ id: number }>(
    "SELECT id FROM topics WHERE id = ? LIMIT 1",
    topicId
  );

  if (!topic) {
    throw new Error("The lesson for this question does not exist.");
  }

  const result = await database.runAsync(
    `INSERT INTO quiz_questions
      (topic_id, question, options_json, correct_answer, explanation)
     VALUES (?, ?, ?, ?, ?)`,
    topicId,
    cleanQuestion,
    JSON.stringify(cleanOptions),
    correctAnswer,
    explanation.trim()
  );

  return result.lastInsertRowId;
}

/** Edit an existing multiple-choice question. */
export async function updateQuizQuestion(
  questionId: number,
  question: string,
  options: string[],
  correctAnswer: number,
  explanation: string
): Promise<void> {
  const cleanQuestion = question.trim();
  const cleanOptions = options.map((option) => option.trim());

  if (!cleanQuestion) {
    throw new Error("Question text is required.");
  }
  if (cleanOptions.length < 2 || cleanOptions.some((option) => !option)) {
    throw new Error("Provide at least two non-empty answer options.");
  }
  if (
    !Number.isInteger(correctAnswer) ||
    correctAnswer < 0 ||
    correctAnswer >= cleanOptions.length
  ) {
    throw new Error("The correct answer must match one of the options.");
  }

  await database.runAsync(
    `UPDATE quiz_questions
     SET question = ?, options_json = ?, correct_answer = ?, explanation = ?
     WHERE id = ?`,
    cleanQuestion,
    JSON.stringify(cleanOptions),
    correctAnswer,
    explanation.trim(),
    questionId
  );
}

/** Delete one quiz question. */
export async function deleteQuizQuestion(questionId: number): Promise<void> {
  await database.runAsync(
    "DELETE FROM quiz_questions WHERE id = ?",
    questionId
  );
}

/** List all quiz questions belonging to one lesson. */
export async function getQuizQuestionsForTopic(
  topicId: number
): Promise<QuizQuestion[]> {
  const rows = await database.getAllAsync<{
    id: number;
    topic_id: number;
    topic_title: string;
    question: string;
    options_json: string;
    correct_answer: number;
    explanation: string;
  }>(
    `SELECT q.id, q.topic_id, t.title AS topic_title, q.question,
       q.options_json, q.correct_answer, q.explanation
     FROM quiz_questions q
     JOIN topics t ON t.id = q.topic_id
     WHERE q.topic_id = ?
     ORDER BY q.id ASC`,
    topicId
  );

  return rows.map((row) => ({
    id: row.id,
    topic_id: row.topic_id,
    topic_title: row.topic_title,
    question: row.question,
    options: JSON.parse(row.options_json) as string[],
    correct_answer: row.correct_answer,
    explanation: row.explanation,
  }));
}
