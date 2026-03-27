from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import SessionLocal
from app import models, schemas
from app.auth import get_current_user, get_current_editor

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/polls", response_model=List[schemas.PollListResponse])
def get_polls(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Получить список опросов. Только для авторизованных пользователей."""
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
        # Подсчитываем общее количество голосов
        total_votes = 0
        for q in poll.questions:
            vote_count = db.query(models.Vote).filter(models.Vote.question_id == q.id).count()
            total_votes = max(total_votes, vote_count)
        
        result.append(schemas.PollListResponse(
            id=poll.id,
            title=poll.title,
            description=poll.description,
            is_active=poll.is_active,
            created_at=poll.created_at,
            ends_at=poll.ends_at,
            city=poll.city,
            district=poll.district,
            question_count=len(poll.questions),
            total_votes=total_votes
        ))
    return result


@router.get("/polls/{poll_id}", response_model=schemas.PollResponse)
def get_poll(
    poll_id: int, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Получить опрос по ID. Только для авторизованных пользователей."""
    poll = db.query(models.Poll).filter(models.Poll.id == poll_id).first()
    if not poll:
        raise HTTPException(status_code=404, detail="Опрос не найден")
    
    # Проверка доступа для не-администраторов
    if current_user.role != models.UserRole.ADMIN:
        if poll.city and poll.city != current_user.city:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
        if poll.district and poll.district != current_user.district:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    # Подсчитываем голоса для каждого варианта
    questions_with_votes = []
    for q in poll.questions:
        options_with_votes = []
        for opt in q.options:
            vote_count = db.query(models.Vote).filter(models.Vote.option_id == opt.id).count()
            options_with_votes.append(schemas.OptionResponse(
                id=opt.id,
                text=opt.text,
                order=opt.order,
                vote_count=vote_count
            ))
        questions_with_votes.append(schemas.QuestionResponse(
            id=q.id,
            text=q.text,
            question_type=q.question_type,
            order=q.order,
            options=options_with_votes
        ))
    
    return schemas.PollResponse(
        id=poll.id,
        title=poll.title,
        description=poll.description,
        is_active=poll.is_active,
        created_at=poll.created_at,
        ends_at=poll.ends_at,
        city=poll.city,
        district=poll.district,
        questions=questions_with_votes
    )


@router.post("/polls", response_model=schemas.PollResponse)
def create_poll(
    poll: schemas.PollCreate, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_editor)
):
    """Создать опрос. Только для редакторов и администраторов."""
    # Определяем город и район опроса
    poll_city = poll.city
    poll_district = poll.district
    
    # Для не-администраторов - привязываем к их территории
    if current_user.role != models.UserRole.ADMIN:
        poll_city = current_user.city
        poll_district = current_user.district
    
    db_poll = models.Poll(
        title=poll.title,
        description=poll.description,
        is_active=poll.is_active,
        ends_at=poll.ends_at,
        city=poll_city,
        district=poll_district
    )
    db.add(db_poll)
    db.commit()
    db.refresh(db_poll)
    
    for q in poll.questions:
        db_question = models.Question(
            poll_id=db_poll.id,
            text=q.text,
            question_type=q.question_type,
            order=q.order
        )
        db.add(db_question)
        db.commit()
        db.refresh(db_question)

        for opt in q.options:
            db_option = models.Option(
                question_id=db_question.id,
                text=opt.text,
                order=opt.order
            )
            db.add(db_option)

    db.commit()
    
    # Возвращаем созданный опрос
    return get_poll(db_poll.id, db, current_user)


@router.delete("/polls/{poll_id}")
def delete_poll(
    poll_id: int, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_editor)
):
    """Удалить опрос. Только для редакторов и администраторов."""
    poll = db.query(models.Poll).filter(models.Poll.id == poll_id).first()
    if not poll:
        raise HTTPException(status_code=404, detail="Опрос не найден")
    
    # Проверка доступа для не-администраторов
    if current_user.role != models.UserRole.ADMIN:
        if poll.city and poll.city != current_user.city:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
        if poll.district and poll.district != current_user.district:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    db.delete(poll)
    db.commit()
    return {"message": "Опрос удалён"}


@router.post("/polls/{poll_id}/toggle")
def toggle_poll_active(
    poll_id: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_editor)
):
    """Включить/выключить опрос. Только для редакторов и администраторов."""
    poll = db.query(models.Poll).filter(models.Poll.id == poll_id).first()
    if not poll:
        raise HTTPException(status_code=404, detail="Опрос не найден")
    
    # Проверка доступа для не-администраторов
    if current_user.role != models.UserRole.ADMIN:
        if poll.city and poll.city != current_user.city:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
        if poll.district and poll.district != current_user.district:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    poll.is_active = data.get('is_active', not poll.is_active)
    db.commit()
    db.refresh(poll)
    
    return {"id": poll.id, "is_active": poll.is_active}


@router.put("/polls/{poll_id}", response_model=schemas.PollResponse)
def update_poll(
    poll_id: int,
    poll_data: schemas.PollUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_editor)
):
    """Обновить опрос. Только для редакторов и администраторов."""
    poll = db.query(models.Poll).filter(models.Poll.id == poll_id).first()
    if not poll:
        raise HTTPException(status_code=404, detail="Опрос не найден")
    
    # Проверка доступа для не-администраторов
    if current_user.role != models.UserRole.ADMIN:
        if poll.city and poll.city != current_user.city:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
        if poll.district and poll.district != current_user.district:
            raise HTTPException(status_code=403, detail="Доступ запрещён")
    
    # Обновляем основную информацию
    poll.title = poll_data.title
    poll.description = poll_data.description
    poll.is_active = poll_data.is_active
    poll.ends_at = poll_data.ends_at
    
    # Город и район может менять только администратор
    if current_user.role == models.UserRole.ADMIN:
        poll.city = poll_data.city
        poll.district = poll_data.district
    
    # Удаляем старые вопросы и варианты
    for q in poll.questions:
        db.query(models.Vote).filter(models.Vote.question_id == q.id).delete()
        for opt in q.options:
            db.delete(opt)
        db.delete(q)
    db.commit()
    
    # Добавляем новые вопросы
    for q_data in poll_data.questions:
        db_question = models.Question(
            poll_id=poll.id,
            text=q_data.text,
            question_type=q_data.question_type,
            order=q_data.order
        )
        db.add(db_question)
        db.commit()
        db.refresh(db_question)

        for opt_data in q_data.options:
            db_option = models.Option(
                question_id=db_question.id,
                text=opt_data.text,
                order=opt_data.order
            )
            db.add(db_option)

    db.commit()
    
    return get_poll(poll.id, db, current_user)
