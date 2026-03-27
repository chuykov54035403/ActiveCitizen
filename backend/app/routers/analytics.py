from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, case, literal_column
from datetime import datetime, timedelta
from typing import Optional, List
from app.database import SessionLocal
from app import models
from app.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_analyst_or_above(current_user: models.User = Depends(get_current_user)):
    """
    Доступ для аналитиков, глав районов и администраторов.
    НЕ включает редакторов и обычных пользователей.
    """
    allowed_roles = [
        models.UserRole.ADMIN, 
        models.UserRole.DISTRICT_HEAD, 
        models.UserRole.ANALYST
    ]
    if current_user.role not in allowed_roles:
        raise HTTPException(
            status_code=403,
            detail="Доступ запрещён. Требуется роль аналитика, главы района или администратора."
        )
    return current_user


@router.get("/analytics/timeline")
def get_timeline_analytics(
    poll_id: Optional[int] = Query(None, description="ID опроса для фильтрации"),
    start_date: Optional[str] = Query(None, description="Начальная дата (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="Конечная дата (YYYY-MM-DD)"),
    group_by: str = Query("day", pattern="^(hour|day|week)$", description="Группировка: hour, day, week"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_analyst_or_above)
):
    """
    Динамика голосований по времени.
    
    Возвращает данные о количестве голосов в разрезе времени.
    Поддерживает фильтрацию по опросу и периоду, группировку по часам/дням/неделям.
    """
    
    # Базовый запрос
    query = db.query(models.Vote).join(models.Question).join(models.Poll)
    
    # Фильтрация по городу/району для не-администраторов
    if current_user.role != models.UserRole.ADMIN:
        if current_user.city:
            query = query.filter(models.Poll.city == current_user.city)
        if current_user.district:
            query = query.filter(models.Poll.district == current_user.district)
    
    # Фильтр по опросу
    if poll_id:
        query = query.filter(models.Question.poll_id == poll_id)
    
    # Фильтр по периоду
    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            query = query.filter(models.Vote.created_at >= start_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Неверный формат start_date. Используйте YYYY-MM-DD")
    
    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)  # включаем весь день
            query = query.filter(models.Vote.created_at < end_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Неверный формат end_date. Используйте YYYY-MM-DD")
    
    # Если нет фильтров - берём последние 30 дней
    if not start_date and not end_date:
        query = query.filter(models.Vote.created_at >= datetime.now() - timedelta(days=30))
    
    # Получаем все голоса
    votes = query.order_by(models.Vote.created_at).all()
    
    # Группируем данные
    grouped_data = {}
    
    for vote in votes:
        if group_by == "hour":
            key = vote.created_at.strftime("%Y-%m-%d %H:00")
            label = vote.created_at.strftime("%d.%m %H:00")
        elif group_by == "day":
            key = vote.created_at.strftime("%Y-%m-%d")
            label = vote.created_at.strftime("%d.%m.%Y")
        else:  # week
            week_start = vote.created_at - timedelta(days=vote.created_at.weekday())
            key = week_start.strftime("%Y-%m-%d")
            label = f"{week_start.strftime('%d.%m')} - {(week_start + timedelta(days=6)).strftime('%d.%m.%Y')}"
        
        if key not in grouped_data:
            grouped_data[key] = {
                "key": key,
                "label": label,
                "count": 0,
                "date": vote.created_at
            }
        grouped_data[key]["count"] += 1
    
    # Сортируем по дате
    result = sorted(grouped_data.values(), key=lambda x: x["date"])
    
    # Формируем итоговый результат
    timeline = [
        {
            "period": item["label"],
            "votes_count": item["count"],
            "date_key": item["key"]
        }
        for item in result
    ]
    
    # Дополнительная статистика
    total_votes = len(votes)
    unique_voters = len(set(v.user_id for v in votes))
    
    # Пиковый период
    peak_period = max(timeline, key=lambda x: x["votes_count"]) if timeline else None
    
    return {
        "timeline": timeline,
        "total_votes": total_votes,
        "unique_voters": unique_voters,
        "peak_period": peak_period,
        "group_by": group_by,
        "filters": {
            "poll_id": poll_id,
            "start_date": start_date,
            "end_date": end_date
        }
    }


@router.get("/analytics/polls/{poll_id}")
def get_poll_analytics(
    poll_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_analyst_or_above)
):
    """
    Детальные результаты опроса.
    
    Возвращает:
    - Общее число участников
    - Статистику по каждому вопросу
    """
    
    poll = db.query(models.Poll).filter(models.Poll.id == poll_id).first()
    if not poll:
        raise HTTPException(status_code=404, detail="Опрос не найден")
    
    # Проверка доступа для не-администраторов
    if current_user.role != models.UserRole.ADMIN:
        if poll.city and poll.city != current_user.city:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
        if poll.district and poll.district != current_user.district:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    # Получаем все вопросы опроса
    questions = db.query(models.Question).filter(
        models.Question.poll_id == poll_id
    ).order_by(models.Question.order).all()
    
    # Получаем все голоса по опросу
    all_votes = db.query(models.Vote).join(models.Question).filter(
        models.Question.poll_id == poll_id
    ).all()
    
    # Уникальные участники
    unique_user_ids = set(v.user_id for v in all_votes)
    total_participants = len(unique_user_ids)
    
    # Статистика по вопросам
    questions_stats = []
    
    for question in questions:
        question_votes = db.query(models.Vote).filter(
            models.Vote.question_id == question.id
        ).all()
        
        q_stat = {
            "id": question.id,
            "text": question.text,
            "type": question.question_type,
            "order": question.order,
            "total_votes": len(question_votes)
        }
        
        if question.question_type in ('single', 'multiple'):
            # Статистика по вариантам ответов
            options_stats = []
            for option in question.options:
                opt_votes = db.query(models.Vote).filter(
                    models.Vote.option_id == option.id
                ).count()
                
                percentage = round(opt_votes / len(question_votes) * 100, 1) if question_votes else 0
                
                options_stats.append({
                    "id": option.id,
                    "text": option.text,
                    "order": option.order,
                    "votes": opt_votes,
                    "percentage": percentage
                })
            
            # Сортируем по количеству голосов
            options_stats.sort(key=lambda x: x["votes"], reverse=True)
            q_stat["options"] = options_stats
            
        elif question.question_type == 'text':
            # Текстовые ответы
            text_answers = [
                {
                    "text": v.text_answer,
                    "created_at": v.created_at.isoformat() if v.created_at else None
                }
                for v in question_votes if v.text_answer
            ]
            
            q_stat["answers_count"] = len(text_answers)
            q_stat["sample_answers"] = text_answers[:20]  # первые 20 ответов
            
            # Подсчёт частых слов (простой вариант)
            words = {}
            for v in question_votes:
                if v.text_answer:
                    for word in v.text_answer.lower().split():
                        word = word.strip('.,!?;:()«»"\'-')
                        if len(word) > 3:  # игнорируем короткие слова
                            words[word] = words.get(word, 0) + 1
            
            # Топ-10 слов
            top_words = sorted(words.items(), key=lambda x: x[1], reverse=True)[:10]
            q_stat["top_words"] = [{"word": w, "count": c} for w, c in top_words]
        
        questions_stats.append(q_stat)
    
    # Общая статистика опроса
    total_votes_count = len(all_votes)
    
    # Временная статистика
    if all_votes:
        first_vote = min(v.created_at for v in all_votes)
        last_vote = max(v.created_at for v in all_votes)
    else:
        first_vote = None
        last_vote = None
    
    return {
        "poll": {
            "id": poll.id,
            "title": poll.title,
            "description": poll.description,
            "is_active": poll.is_active,
            "created_at": poll.created_at.isoformat() if poll.created_at else None,
            "ends_at": poll.ends_at.isoformat() if poll.ends_at else None,
            "city": poll.city,
            "district": poll.district
        },
        "summary": {
            "total_participants": total_participants,
            "total_votes": total_votes_count,
            "questions_count": len(questions),
            "first_vote": first_vote.isoformat() if first_vote else None,
            "last_vote": last_vote.isoformat() if last_vote else None
        },
        "questions": questions_stats
    }


@router.get("/analytics/polls")
def get_polls_list_for_analytics(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_analyst_or_above)
):
    """
    Список опросов для выбора в аналитике.
    Возвращает краткую информацию о каждом опросе с количеством голосов.
    """
    
    query = db.query(models.Poll)
    
    # Фильтрация по городу/району для не-администраторов
    if current_user.role != models.UserRole.ADMIN:
        if current_user.city:
            query = query.filter(models.Poll.city == current_user.city)
        if current_user.district:
            query = query.filter(models.Poll.district == current_user.district)
    
    polls = query.order_by(models.Poll.created_at.desc()).all()
    
    result = []
    for poll in polls:
        # Подсчитываем уникальных участников
        votes = db.query(models.Vote).join(models.Question).filter(
            models.Question.poll_id == poll.id
        ).all()
        
        unique_users = len(set(v.user_id for v in votes))
        
        result.append({
            "id": poll.id,
            "title": poll.title,
            "is_active": poll.is_active,
            "created_at": poll.created_at.isoformat() if poll.created_at else None,
            "ends_at": poll.ends_at.isoformat() if poll.ends_at else None,
            "city": poll.city,
            "district": poll.district,
            "questions_count": len(poll.questions),
            "total_votes": len(votes),
            "participants": unique_users
        })
    
    return result
