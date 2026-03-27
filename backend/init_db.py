#!/usr/bin/env python3
"""Скрипт для инициализации БД и создания демо данных"""

import sys
import os

# Добавляем путь для импорта
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, engine, Base
from app import models


def init_database():
    print("Создание таблиц в базе данных...")
    Base.metadata.create_all(bind=engine)
    print("Таблицы созданы!")


def create_users():
    """Создание демо пользователей"""
    db = SessionLocal()
    
    # Проверяем, есть ли уже пользователи
    existing_users = db.query(models.User).count()
    if existing_users > 0:
        print(f"В базе данных уже есть {existing_users} пользователей. Пропускаем создание пользователей.")
        db.close()
        return
    
    print("Создание демо пользователей...")
    
    # Создаём главного администратора
    admin = models.User(
        email="admin@mail.ru",
        hashed_password=models.User.hash_password("password123"),
        full_name="Администратор",
        role=models.UserRole.ADMIN,
        is_active=True,
        city="Москва",
        district="Центральный"
    )
    db.add(admin)
    
    # Создаём главу района
    district_head = models.User(
        email="head@mail.ru",
        hashed_password=models.User.hash_password("head123"),
        full_name="Пётр Петров",
        role=models.UserRole.DISTRICT_HEAD,
        is_active=True,
        city="Москва",
        district="Центральный"
    )
    db.add(district_head)
    
    # Создаём редактора
    editor = models.User(
        email="editor@mail.ru",
        hashed_password=models.User.hash_password("editor123"),
        full_name="Сидор Сидоров",
        role=models.UserRole.EDITOR,
        is_active=True,
        city="Москва",
        district="Центральный"
    )
    db.add(editor)
    
    # Создаём аналитика
    analyst = models.User(
        email="analyst@mail.ru",
        hashed_password=models.User.hash_password("analyst123"),
        full_name="Анна Антонова",
        role=models.UserRole.ANALYST,
        is_active=True,
        city="Москва",
        district="Центральный"
    )
    db.add(analyst)
    
    # Создаём обычного пользователя
    user = models.User(
        email="user@mail.ru",
        hashed_password=models.User.hash_password("user123"),
        full_name="Иван Иванов",
        role=models.UserRole.USER,
        is_active=True,
        city="Москва",
        district="Центральный"
    )
    db.add(user)
    
    db.commit()
    print("Пользователи созданы:")
    print("  - admin@mail.ru / password123 (Главный администратор)")
    print("  - head@mail.ru / head123 (Глава района)")
    print("  - editor@mail.ru / editor123 (Редактор)")
    print("  - analyst@mail.ru / analyst123 (Аналитик)")
    print("  - user@mail.ru / user123 (Обычный пользователь)")
    db.close()


def create_demo_polls():
    db = SessionLocal()
    
    # Проверяем, есть ли уже опросы
    existing_polls = db.query(models.Poll).count()
    if existing_polls > 0:
        print(f"В базе данных уже есть {existing_polls} опросов. Пропускаем создание демо-опросов.")
        db.close()
        return
    
    print("Создание демо-опросов...")

    # Опрос 1: Благоустройство двора
    poll1 = models.Poll(
        title="Благоустройство двора",
        description="Уважаемые жители! Предлагаем вам выбрать, какие элементы благоустройства должны появиться во дворе нашего дома в первую очередь.",
        is_active=True
    )
    db.add(poll1)
    db.commit()
    db.refresh(poll1)

    # Вопрос 1: Выбор одного варианта
    q1 = models.Question(
        poll_id=poll1.id,
        text="Какой элемент благоустройства для вас наиболее важен?",
        question_type="single",
        order=1
    )
    db.add(q1)
    db.commit()
    db.refresh(q1)

    options_q1 = [
        models.Option(question_id=q1.id, text="Детская площадка", order=1),
        models.Option(question_id=q1.id, text="Спортивная площадка", order=2),
        models.Option(question_id=q1.id, text="Зона отдыха с лавочками", order=3),
        models.Option(question_id=q1.id, text="Парковка для велосипедов", order=4),
        models.Option(question_id=q1.id, text="Цветочные клумбы", order=5),
    ]
    for opt in options_q1:
        db.add(opt)

    # Вопрос 2: Выбор нескольких вариантов
    q2 = models.Question(
        poll_id=poll1.id,
        text="Какие дополнительные улучшения вы бы хотели видеть во дворе?",
        question_type="multiple",
        order=2
    )
    db.add(q2)
    db.commit()
    db.refresh(q2)

    options_q2 = [
        models.Option(question_id=q2.id, text="Освещение вдоль дорожек", order=1),
        models.Option(question_id=q2.id, text="Видеонаблюдение", order=2),
        models.Option(question_id=q2.id, text="Контейнеры для раздельного сбора мусора", order=3),
        models.Option(question_id=q2.id, text="Wi-Fi зона", order=4),
        models.Option(question_id=q2.id, text="Скворечники и кормушки для птиц", order=5),
    ]
    for opt in options_q2:
        db.add(opt)

    # Вопрос 3: Текстовый ответ
    q3 = models.Question(
        poll_id=poll1.id,
        text="Есть ли у вас другие предложения по улучшению двора?",
        question_type="text",
        order=3
    )
    db.add(q3)
    db.commit()

    # Опрос 2: Организация мероприятий
    poll2 = models.Poll(
        title="Праздничные мероприятия",
        description="Помогите нам организовать интересные мероприятия для жителей нашего района!",
        is_active=True
    )
    db.add(poll2)
    db.commit()
    db.refresh(poll2)

    q4 = models.Question(
        poll_id=poll2.id,
        text="Какие праздничные мероприятия вы хотели бы посещать?",
        question_type="multiple",
        order=1
    )
    db.add(q4)
    db.commit()
    db.refresh(q4)

    options_q4 = [
        models.Option(question_id=q4.id, text="Концерты и выступления", order=1),
        models.Option(question_id=q4.id, text="Мастер-классы для детей", order=2),
        models.Option(question_id=q4.id, text="Спортивные соревнования", order=3),
        models.Option(question_id=q4.id, text="Кино под открытым небом", order=4),
        models.Option(question_id=q4.id, text="Ярмарки и выставки", order=5),
        models.Option(question_id=q4.id, text="Новогодние мероприятия", order=6),
    ]
    for opt in options_q4:
        db.add(opt)

    q5 = models.Question(
        poll_id=poll2.id,
        text="В какие дни вам удобнее посещать мероприятия?",
        question_type="single",
        order=2
    )
    db.add(q5)
    db.commit()
    db.refresh(q5)

    options_q5 = [
        models.Option(question_id=q5.id, text="Будние дни (с 18:00)", order=1),
        models.Option(question_id=q5.id, text="Суббота (день)", order=2),
        models.Option(question_id=q5.id, text="Суббота (вечер)", order=3),
        models.Option(question_id=q5.id, text="Воскресенье", order=4),
    ]
    for opt in options_q5:
        db.add(opt)

    q6 = models.Question(
        poll_id=poll2.id,
        text="Какие темы мастер-классов вам были бы интересны?",
        question_type="text",
        order=3
    )
    db.add(q6)
    db.commit()

    # Опрос 3: Транспорт и дороги
    poll3 = models.Poll(
        title="Транспорт и безопасность дорожного движения",
        description="Ваше мнение важно для улучшения транспортной инфраструктуры района!",
        is_active=True
    )
    db.add(poll3)
    db.commit()
    db.refresh(poll3)

    q7 = models.Question(
        poll_id=poll3.id,
        text="Какую проблему транспорта в нашем районе вы считаете наиболее острой?",
        question_type="single",
        order=1
    )
    db.add(q7)
    db.commit()
    db.refresh(q7)

    options_q7 = [
        models.Option(question_id=q7.id, text="Нехватка парковочных мест", order=1),
        models.Option(question_id=q7.id, text="Плохое состояние дорог", order=2),
        models.Option(question_id=q7.id, text="Недостаточное общественный транспорт", order=3),
        models.Option(question_id=q7.id, text="Отсутствие светофоров на опасных перекрёстках", order=4),
        models.Option(question_id=q7.id, text="Проблемы с такси и каршерингом", order=5),
    ]
    for opt in options_q7:
        db.add(opt)

    q8 = models.Question(
        poll_id=poll3.id,
        text="Где необходимо установить дополнительные светофоры или знаки?",
        question_type="text",
        order=2
    )
    db.add(q8)
    db.commit()

    db.commit()
    print("Демо-опросы созданы успешно!")
    db.close()


if __name__ == "__main__":
    init_database()
    create_users()
    create_demo_polls()
    print("\nБаза данных инициализирована и готова к работе!")
