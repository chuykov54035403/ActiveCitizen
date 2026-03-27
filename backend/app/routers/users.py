from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import SessionLocal
from app import models, schemas
from app.auth import get_current_user, get_current_district_head, get_password_hash
from app.services.dadata import sync_suggest_cities, sync_suggest_districts

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/users/me", response_model=schemas.UserResponse)
def get_my_profile(
    current_user: models.User = Depends(get_current_user)
):
    """Получить информацию о текущем пользователе"""
    return current_user


@router.put("/users/me", response_model=schemas.UserResponse)
def update_my_profile(
    user_data: schemas.UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Обновить свой профиль (ФИО, пароль, город, район)
    
    Город и район могут менять только обычные пользователи (role=user).
    Глава района, редактор и аналитик не могут менять свою территорию самостоятельно.
    """
    # Роли, которые не могут менять территорию сами
    restricted_roles = [models.UserRole.DISTRICT_HEAD, models.UserRole.EDITOR, models.UserRole.ANALYST]
    
    # Обновление ФИО
    if user_data.full_name is not None:
        current_user.full_name = user_data.full_name
    
    # Обновление пароля
    if user_data.password is not None and user_data.password.strip():
        current_user.hashed_password = get_password_hash(user_data.password)
    
    # Обновление города и района - только для обычных пользователей
    if current_user.role not in restricted_roles:
        if user_data.city is not None:
            current_user.city = user_data.city if user_data.city.strip() else None
        if user_data.district is not None:
            current_user.district = user_data.district if user_data.district.strip() else None
    else:
        # Проверяем, что restricted_roles не пытаются изменить территорию
        if user_data.city is not None or user_data.district is not None:
            raise HTTPException(
                status_code=403,
                detail="Изменение территории доступно только главному администратору"
            )
    
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/users", response_model=List[schemas.UserListResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Получить список пользователей"""
    # Главный админ видит всех
    if current_user.is_admin:
        users = db.query(models.User).order_by(models.User.created_at.desc()).all()
    # Глава района видит только пользователей своего района (кроме администраторов)
    elif current_user.role == models.UserRole.DISTRICT_HEAD:
        users = db.query(models.User).filter(
            models.User.city == current_user.city,
            models.User.district == current_user.district,
            models.User.role != models.UserRole.ADMIN  # Не показывать админов
        ).order_by(models.User.created_at.desc()).all()
    else:
        raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    return users


@router.post("/users", response_model=schemas.UserResponse)
def create_user(
    user_data: schemas.UserCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Создать пользователя"""
    # Проверка прав
    if current_user.is_admin:
        # Админ может создавать любые роли
        pass
    elif current_user.role == models.UserRole.DISTRICT_HEAD:
        # Глава района может создавать аналистов, редакторов и обычных пользователей
        allowed_roles = [models.UserRole.ANALYST, models.UserRole.EDITOR, models.UserRole.USER]
        if user_data.role not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail="Глава района может создавать только аналитиков, редакторов и пользователей"
            )
        # Ограничение территорией - устанавливаем город и район главы района
        if not user_data.city or not user_data.city.strip():
            user_data.city = current_user.city
        if not user_data.district or not user_data.district.strip():
            user_data.district = current_user.district
    else:
        raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    # Проверка уникальности email
    existing = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email уже занят")
    
    # Создание пользователя
    db_user = models.User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        role=user_data.role,
        city=user_data.city,
        district=user_data.district
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return db_user


@router.put("/users/{user_id}", response_model=schemas.UserResponse)
def update_user(
    user_id: int,
    user_data: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Обновить пользователя"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Проверка прав
    if not current_user.is_admin and current_user.role != models.UserRole.DISTRICT_HEAD:
        raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    # Глава района не может изменять администраторов
    if current_user.role == models.UserRole.DISTRICT_HEAD and user.is_admin:
        raise HTTPException(status_code=403, detail="Нельзя изменять учетную запись администратора")
    
    # Обновление полей
    if user_data.full_name is not None:
        user.full_name = user_data.full_name
    
    # Изменение is_active - только админ может отключать/включать любых пользователей
    # Глава района НЕ может отключать аккаунты (только админ)
    if user_data.is_active is not None:
        if current_user.is_admin:
            user.is_active = user_data.is_active
        else:
            raise HTTPException(status_code=403, detail="Только администратор может отключать/включать пользователей")
    
    if user_data.city is not None:
        user.city = user_data.city
    if user_data.district is not None:
        user.district = user_data.district
    
    # Только админ может менять роль
    if user_data.role is not None and current_user.is_admin:
        user.role = user_data.role
    
    # Только админ может менять email
    if user_data.email is not None and current_user.is_admin:
        # Проверка уникальности email
        existing = db.query(models.User).filter(
            models.User.email == user_data.email,
            models.User.id != user_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email уже занят")
        user.email = user_data.email
    
    # Пароль может менять админ (или сам пользователь через отдельный эндпоинт)
    if user_data.password is not None and current_user.is_admin:
        user.hashed_password = get_password_hash(user_data.password)
    
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Удалить пользователя"""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Доступ только для администраторов")
    
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Нельзя удалить самого себя
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Нельзя удалить свой аккаунт")
    
    db.delete(user)
    db.commit()
    return {"message": "Пользователь удалён"}


@router.get("/roles")
def get_roles():
    """Получить список ролей"""
    return schemas.USER_ROLES


@router.get("/cities")
def get_cities(q: str = ""):
    """Подсказки городов через DaData"""
    if not q or len(q) < 2:
        return []
    return sync_suggest_cities(q)


@router.get("/cities/{city}/districts")
def get_districts(city: str, q: str = ""):
    """Подсказки районов города через DaData"""
    # Убираем регион из названия если есть в скобках
    city_name = city.split(" (")[0]
    return sync_suggest_districts(city_name, q)

