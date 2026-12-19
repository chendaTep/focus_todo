# Focus To-Do

To-do list + Pomodoro timer. React + Tailwind frontend, FastAPI backend, MySQL database.

## 1. Database
Make sure MySQL is running, then create the database:

    mysql -u root -p -e "CREATE DATABASE focus_todo CHARACTER SET utf8mb4;"

The tables are created automatically when the backend starts.

## 2. Backend (Python 3.10+)
    cd backend
    python -m venv venv
    venv\Scripts\activate          (Windows)   |   source venv/bin/activate   (Mac/Linux)
    pip install -r requirements.txt
    copy .env.example .env         (Windows)   |   cp .env.example .env       (Mac/Linux)

Open `.env` and put your MySQL password in DATABASE_URL (special characters in a password must be URL-encoded, e.g. @ becomes %40). Then:

    uvicorn main:app --reload

API docs: http://localhost:8000/docs

## 3. Frontend (Node 18+)
    cd frontend
    npm install
    npm run dev

Open http://localhost:5173

## How it works
- Add tasks, tick them off, delete them.
- Pick a task, press Start. When a 25-minute focus round ends, it is saved to MySQL and counted for that task.
- Stats show today's rounds/minutes and the last 7 days.
- Focus and break lengths can be changed under the timer.
