from pydantic import BaseModel, EmailStr, field_validator
from typing import List, Optional
from datetime import datetime
from app.models import UserRole


# Роли пользователей для выбора
USER_ROLES = [
    {"value": UserRole.USER, "label": "Пользователь"},
    {"value": UserRole.ANALYST, "label": "Аналитик"},
    {"value": UserRole.EDITOR, "label": "Редактор"},
    {"value": UserRole.DISTRICT_HEAD, "label": "Глава района"},
    {"value": UserRole.ADMIN, "label": "Администратор"},
]


# User schemas
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    role: str = UserRole.USER
    city: Optional[str] = None
    district: Optional[str] = None

    @field_validator('role')
    @classmethod
    def validate_role(cls, v):
        valid_roles = [UserRole.USER, UserRole.ANALYST, UserRole.EDITOR, UserRole.DISTRICT_HEAD, UserRole.ADMIN]
        if v not in valid_roles:
            raise ValueError(f'Invalid role: {v}')
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: Optional[str]
    role: str
    is_admin: bool
    is_active: bool
    created_at: datetime
    city: Optional[str] = None
    district: Optional[str] = None

    class Config:
        from_attributes = True


class UserListResponse(BaseModel):
    id: int
    email: str
    full_name: Optional[str]
    role: str
    is_active: bool
    created_at: datetime
    city: Optional[str] = None
    district: Optional[str] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    city: Optional[str] = None
    district: Optional[str] = None


class UserProfileUpdate(BaseModel):
    """Схема для обновления своего профиля (без email и role)"""
    full_name: Optional[str] = None
    password: Optional[str] = None
    city: Optional[str] = None
    district: Optional[str] = None


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class TokenData(BaseModel):
    user_id: Optional[int] = None


class OptionCreate(BaseModel):
    text: str
    order: int = 0


class OptionResponse(BaseModel):
    id: int
    text: str
    order: int
    vote_count: int = 0

    class Config:
        from_attributes = True


class QuestionCreate(BaseModel):
    text: str
    question_type: str  # single, multiple, text
    order: int = 0
    options: List[OptionCreate] = []


class QuestionResponse(BaseModel):
    id: int
    text: str
    question_type: str
    order: int
    options: List[OptionResponse] = []

    class Config:
        from_attributes = True


class PollCreate(BaseModel):
    title: str
    description: Optional[str] = None
    is_active: bool = True
    ends_at: Optional[datetime] = None
    questions: List[QuestionCreate] = []
    city: Optional[str] = None
    district: Optional[str] = None


class OptionUpdate(BaseModel):
    id: Optional[int] = None
    text: str
    order: int = 0


class QuestionUpdate(BaseModel):
    id: Optional[int] = None
    text: str
    question_type: str
    order: int = 0
    options: List[OptionUpdate] = []


class PollUpdate(BaseModel):
    title: str
    description: Optional[str] = None
    is_active: bool = True
    ends_at: Optional[datetime] = None
    questions: List[QuestionUpdate] = []
    city: Optional[str] = None
    district: Optional[str] = None


class PollResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    is_active: bool
    created_at: datetime
    ends_at: Optional[datetime]
    city: Optional[str] = None
    district: Optional[str] = None
    questions: List[QuestionResponse] = []

    class Config:
        from_attributes = True


class PollListResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    is_active: bool
    created_at: datetime
    ends_at: Optional[datetime]
    city: Optional[str] = None
    district: Optional[str] = None
    question_count: int = 0
    total_votes: int = 0

    class Config:
        from_attributes = True


class VoteCreate(BaseModel):
    question_id: int
    option_ids: List[int] = []  # для single и multiple
    text_answer: Optional[str] = None  # для text


class PollVoteCreate(BaseModel):
    poll_id: int
    answers: List[VoteCreate]  # ответы на все вопросы опроса


class VoteResponse(BaseModel):
    id: int
    question_id: int
    option_id: Optional[int]
    text_answer: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
