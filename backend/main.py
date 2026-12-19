import os
from datetime import datetime, date, timedelta
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()
engine = create_engine(
    os.getenv("DATABASE_URL", "mysql+pymysql://root:@localhost:3306/focus_todo"),
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()


class Task(Base):
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True)
    title = Column(String(200), nullable=False)
    done = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.now)


class Focus(Base):
    __tablename__ = "focus_sessions"
    id = Column(Integer, primary_key=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True)
    minutes = Column(Integer, nullable=False)
    finished_at = Column(DateTime, default=datetime.now, index=True)


Base.metadata.create_all(engine)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app = FastAPI(title="Focus To-Do")
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class TaskIn(BaseModel):
    title: str


class TaskPatch(BaseModel):
    title: Optional[str] = None
    done: Optional[bool] = None


class FocusIn(BaseModel):
    task_id: Optional[int] = None
    minutes: int


def task_dict(t, rounds=0, minutes=0):
    return {
        "id": t.id,
        "title": t.title,
        "done": t.done,
        "rounds": rounds,
        "minutes": minutes,
        "created_at": t.created_at.isoformat() if t.created_at else None,
    }


def task_session_totals(db, task_id=None):
    q = db.query(Focus.task_id, func.count(Focus.id), func.coalesce(func.sum(Focus.minutes), 0))
    if task_id is not None:
        q = q.filter(Focus.task_id == task_id)
    rows = q.group_by(Focus.task_id).all()
    return {tid: (int(cnt), int(mins)) for tid, cnt, mins in rows}


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/tasks")
def list_tasks(db=Depends(get_db)):
    totals = task_session_totals(db)
    tasks = db.query(Task).order_by(Task.done, Task.id.desc()).all()
    return [task_dict(t, *totals.get(t.id, (0, 0))) for t in tasks]


@app.post("/tasks", status_code=201)
def add_task(body: TaskIn, db=Depends(get_db)):
    title = body.title.strip()
    if not title:
        raise HTTPException(400, "Title is empty")
    t = Task(title=title[:200])
    db.add(t)
    db.commit()
    db.refresh(t)
    return task_dict(t)


@app.patch("/tasks/{task_id}")
def update_task(task_id: int, body: TaskPatch, db=Depends(get_db)):
    t = db.get(Task, task_id)
    if not t:
        raise HTTPException(404, "Task not found")
    if body.title is not None and body.title.strip():
        t.title = body.title.strip()[:200]
    if body.done is not None:
        t.done = body.done
    db.commit()
    totals = task_session_totals(db, task_id=t.id)
    return task_dict(t, *totals.get(t.id, (0, 0)))


@app.delete("/tasks/completed", status_code=200)
def clear_completed_tasks(db=Depends(get_db)):
    deleted = db.query(Task).filter(Task.done.is_(True)).delete(synchronize_session=False)
    db.commit()
    return {"deleted": deleted}


@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int, db=Depends(get_db)):
    t = db.get(Task, task_id)
    if not t:
        raise HTTPException(404, "Task not found")
    db.delete(t)
    db.commit()


@app.post("/sessions", status_code=201)
def add_session(body: FocusIn, db=Depends(get_db)):
    if body.minutes < 1:
        raise HTTPException(400, "Minutes must be at least 1")
    task_id = body.task_id
    if task_id is not None and not db.get(Task, task_id):
        task_id = None
    s = Focus(task_id=task_id, minutes=body.minutes)
    db.add(s)
    db.commit()
    db.refresh(s)
    return {
        "ok": True,
        "id": s.id,
        "task_id": s.task_id,
        "minutes": s.minutes,
        "finished_at": s.finished_at.isoformat() if s.finished_at else None,
    }


@app.get("/sessions/recent")
def recent_sessions(limit: int = 8, db=Depends(get_db)):
    limit = max(1, min(30, limit))
    rows = (
        db.query(Focus, Task.title)
        .outerjoin(Task, Focus.task_id == Task.id)
        .order_by(Focus.finished_at.desc(), Focus.id.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": s.id,
            "task_id": s.task_id,
            "task_title": title,
            "minutes": s.minutes,
            "finished_at": s.finished_at.isoformat() if s.finished_at else None,
        }
        for s, title in rows
    ]


@app.get("/stats")
def stats(db=Depends(get_db)):
    today = date.today()
    days = {(today - timedelta(days=i)).isoformat(): {"rounds": 0, "minutes": 0} for i in range(6, -1, -1)}
    start = datetime.combine(today - timedelta(days=6), datetime.min.time())
    for r in db.query(Focus).filter(Focus.finished_at >= start).all():
        d = days.get(r.finished_at.date().isoformat())
        if d:
            d["rounds"] += 1
            d["minutes"] += r.minutes

    total_rounds, total_minutes = db.query(
        func.count(Focus.id),
        func.coalesce(func.sum(Focus.minutes), 0),
    ).one()

    active_dates = {
        r.finished_at.date()
        for r in db.query(Focus.finished_at).all()
        if r.finished_at is not None
    }
    streak = 0
    cursor = today if today in active_dates else today - timedelta(days=1)
    while cursor in active_dates:
        streak += 1
        cursor -= timedelta(days=1)

    week_list = [{"day": k, **v} for k, v in days.items()]
    week_total = {
        "rounds": sum(d["rounds"] for d in week_list),
        "minutes": sum(d["minutes"] for d in week_list),
    }

    return {
        "today": days[today.isoformat()],
        "week": week_list,
        "week_total": week_total,
        "total": {"rounds": int(total_rounds or 0), "minutes": int(total_minutes or 0)},
        "streak": streak,
    }
