#!/usr/bin/env python3
"""Скрипт для создания администратора"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

def create_admin(email: str, password: str, full_name: str = None):
    db = SessionLocal()
    
    # Проверяем, существует ли пользователь
    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        print(f"Пользователь {email} уже существует")
        db.close()
        return
    
    # Создаем админа
    admin = models.User(
        email=email,
        hashed_password=models.User.hash_password(password),
        full_name=full_name,
        is_admin=True,
        is_active=True
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    
    print(f"Администратор создан: {email}")
    db.close()

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Использование: python create_admin.py <email> [пароль] [имя]")
        print("Пример: python create_admin.py admin@test.com password123 Иван")
        sys.exit(1)
    
    email = sys.argv[1]
    password = sys.argv[2] if len(sys.argv) > 2 else "admin123"
    full_name = sys.argv[3] if len(sys.argv) > 3 else None
    
    create_admin(email, password, full_name)
