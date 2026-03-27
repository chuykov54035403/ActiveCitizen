from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import polls, votes, auth, users, analytics

app = FastAPI(
    title="Активный гражданин",
    description="Платформа для проведения опросов граждан района",
    version="1.0.0"
)

# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключение роутеров
app.include_router(auth.router, prefix="/api", tags=["Авторизация"])
app.include_router(polls.router, prefix="/api", tags=["Опросы"])
app.include_router(votes.router, prefix="/api", tags=["Голосование"])
app.include_router(users.router, prefix="/api", tags=["Пользователи"])
app.include_router(analytics.router, prefix="/api", tags=["Аналитика"])

# Создание таблиц БД
Base.metadata.create_all(bind=engine)


@app.get("/")
def root():
    return {"message": "Добро пожаловать в Активный гражданин!", "version": "1.0.0"}


@app.get("/health")
def health_check():
    return {"status": "ok"}
