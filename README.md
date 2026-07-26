# IndicLearn AI — Flask Backend

## 🚀 Quick Start

### 1. Install Python (3.10+)
Download from https://python.org

### 2. Create virtual environment
```bash
cd backend
python -m venv venv

# Windows:
venv\Scripts\activate

# Mac/Linux:
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Set your API key
Open `.env` and paste your Anthropic API key:
```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
```

### 5. Run the server
```bash
python app.py
```

Server starts at: **http://localhost:5000**

---

## 📁 Folder Structure

```
backend/
├── app.py              ← Main Flask app (run this)
├── config.py           ← Settings & API keys
├── database.py         ← DB init & language seeding
├── requirements.txt    ← Python packages
├── .env                ← Your secret keys
├── api.js              ← Copy to js/ in your frontend
├── models/
│   ├── user.py         ← User table
│   ├── language.py     ← Language table
│   ├── lesson.py       ← Lesson table
│   ├── word.py         ← Word table
│   ├── quiz.py         ← Quiz table
│   └── progress.py     ← Progress table
├── routes/
│   ├── auth_routes.py      ← /api/auth/*
│   ├── language_routes.py  ← /api/languages/*
│   ├── lesson_routes.py    ← /api/lessons/*
│   ├── word_routes.py      ← /api/words/*
│   ├── quiz_routes.py      ← /api/quiz/*
│   ├── progress_routes.py  ← /api/progress/*
│   └── chatbot_routes.py   ← /api/chatbot/*
├── services/
│   ├── ai_service.py           ← Anthropic AI calls
│   └── pronunciation_service.py← TTS helper
└── utils/
    └── helpers.py      ← JSON response helpers, badge logic
```

---

## 🔌 Connect to Frontend

1. Copy `api.js` → your frontend `js/api.js`
2. Add to every HTML page before `</body>`:
```html
<script src="js/api.js"></script>
```
3. Use anywhere in your JS:
```js
// Login
const res = await Auth.login('user@email.com', 'password');

// Get languages
const langs = await Languages.getAll();

// Translate a word
const result = await Words.translate('Hospital', 'Tamil');

// AI Chatbot
const chat = await Chatbot.chat('How do I say hello?', 'Tamil');

// Complete a lesson + save progress
await ProgressAPI.completeLesson('b1', 20);

// Get user progress
const prog = await ProgressAPI.get();
```

---

## 📡 API Endpoints

| Method | Endpoint                          | Description              |
|--------|-----------------------------------|--------------------------|
| POST   | /api/auth/register                | Register new user        |
| POST   | /api/auth/login                   | Login                    |
| GET    | /api/auth/me                      | Get current user         |
| PUT    | /api/auth/me                      | Update profile           |
| GET    | /api/languages                    | Get all 22 languages     |
| GET    | /api/languages/{id}               | Get one language         |
| GET    | /api/languages/{id}/lessons       | Get lessons for language |
| GET    | /api/lessons/{id}                 | Get lesson + words       |
| GET    | /api/lessons/{id}/words           | Get words only           |
| GET    | /api/lessons/{id}/quiz            | Get quiz questions       |
| GET    | /api/words/search?q=water&lang=Tamil | Search words          |
| POST   | /api/words/translate              | Translate via AI         |
| GET    | /api/quiz/by-language/{lang_id}   | Quiz by language         |
| POST   | /api/quiz/submit                  | Submit quiz answers      |
| GET    | /api/progress                     | Get user progress        |
| POST   | /api/progress/update              | Update progress          |
| DELETE | /api/progress/reset               | Reset progress           |
| POST   | /api/chatbot/chat                 | AI tutor chat            |
| POST   | /api/chatbot/translate            | AI word translation      |
| GET    | /api/health                       | Health check             |

---

## 🔐 Authentication

Protected routes need JWT token in header:
```
Authorization: Bearer <token>
```
The `api.js` file handles this automatically.

---

## 🗄️ Database

SQLite file created automatically at `backend/indiclearn.db`.
All 22 languages are seeded on first run.

---

## ✅ Test the backend

Open browser: http://localhost:5000/api/health

Should show:
```json
{"success": true, "message": "IndicLearn AI Backend running! 🪔"}
```
