from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models, schemas
from app.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/vote")
def submit_vote(
    vote: schemas.VoteCreate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    question = db.query(models.Question).filter(models.Question.id == vote.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Вопрос не найден")
    
    if question.question_type == "text":
        if not vote.text_answer or not vote.text_answer.strip():
            raise HTTPException(status_code=400, detail="Введите текстовый ответ")
        
        db_vote = models.Vote(
            question_id=vote.question_id,
            text_answer=vote.text_answer.strip(),
            user_id=current_user.id
        )
        db.add(db_vote)
        
    elif question.question_type in ["single", "multiple"]:
        if not vote.option_ids:
            raise HTTPException(status_code=400, detail="Выберите вариант ответа")
        
        # Проверяем, что все варианты принадлежат этому вопросу
        for opt_id in vote.option_ids:
            option = db.query(models.Option).filter(
                models.Option.id == opt_id,
                models.Option.question_id == vote.question_id
            ).first()
            if not option:
                raise HTTPException(status_code=400, detail="Вариант ответа не найден для этого вопроса")
        
        if question.question_type == "single" and len(vote.option_ids) > 1:
            raise HTTPException(status_code=400, detail="Для этого вопроса можно выбрать только один вариант")
        
        for opt_id in vote.option_ids:
            db_vote = models.Vote(
                question_id=vote.question_id,
                option_id=opt_id,
                user_id=current_user.id
            )
            db.add(db_vote)
    
    db.commit()
    return {"message": "Голос принят", "success": True}


@router.post("/poll-vote")
def submit_poll_vote(
    poll_vote: schemas.PollVoteCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Голосование за весь опрос сразу"""
    
    # Проверяем, что опрос существует
    poll = db.query(models.Poll).filter(models.Poll.id == poll_vote.poll_id).first()
    if not poll:
        raise HTTPException(status_code=404, detail="Опрос не найден")
    
    if not poll.is_active:
        raise HTTPException(status_code=400, detail="Опрос завершён")
    
    # Проверяем, что пользователь уже не голосовал
    existing_votes = db.query(models.Vote).filter(
        models.Vote.user_id == current_user.id,
        models.Vote.question.has(models.Question.poll_id == poll_vote.poll_id)
    ).first()
    
    if existing_votes:
        raise HTTPException(status_code=400, detail="Вы уже голосовали в этом опросе")
    
    # Проверяем, что даны ответы на все вопросы
    questions = db.query(models.Question).filter(models.Question.poll_id == poll_vote.poll_id).all()
    question_ids = {q.id for q in questions}
    answered_ids = {a.question_id for a in poll_vote.answers}
    
    if question_ids != answered_ids:
        raise HTTPException(status_code=400, detail="Ответьте на все вопросы")
    
    # Сохраняем голоса
    for answer in poll_vote.answers:
        question = db.query(models.Question).filter(models.Question.id == answer.question_id).first()
        if not question:
            continue
            
        if question.question_type == "text":
            if not answer.text_answer or not answer.text_answer.strip():
                continue
            
            db_vote = models.Vote(
                question_id=answer.question_id,
                text_answer=answer.text_answer.strip(),
                user_id=current_user.id
            )
            db.add(db_vote)
            
        elif question.question_type in ["single", "multiple"]:
            if not answer.option_ids:
                continue
            
            for opt_id in answer.option_ids:
                option = db.query(models.Option).filter(
                    models.Option.id == opt_id,
                    models.Option.question_id == answer.question_id
                ).first()
                if not option:
                    continue
                
                if question.question_type == "single" and len(answer.option_ids) > 1:
                    continue
                
                db_vote = models.Vote(
                    question_id=answer.question_id,
                    option_id=opt_id,
                    user_id=current_user.id
                )
                db.add(db_vote)
    
    db.commit()
    return {"message": "Голос принят", "success": True}


@router.get("/poll-votes/{poll_id}")
def get_user_poll_votes(
    poll_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Получить голоса пользователя для конкретного опроса"""
    votes = db.query(models.Vote).filter(
        models.Vote.user_id == current_user.id,
        models.Vote.question.has(models.Question.poll_id == poll_id)
    ).all()
    
    # Группируем по question_id
    user_answers = {}
    for vote in votes:
        q_id = vote.question_id
        if q_id not in user_answers:
            user_answers[q_id] = {"option_ids": [], "text_answer": None}
        
        if vote.option_id:
            user_answers[q_id]["option_ids"].append(vote.option_id)
        if vote.text_answer:
            user_answers[q_id]["text_answer"] = vote.text_answer
    
    return user_answers


@router.get("/results/{question_id}")
def get_question_results(question_id: int, db: Session = Depends(get_db)):
    question = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Вопрос не найден")
    
    results = []
    total_votes = 0
    
    if question.question_type in ["single", "multiple"]:
        for opt in question.options:
            vote_count = db.query(models.Vote).filter(models.Vote.option_id == opt.id).count()
            total_votes += vote_count
            results.append({
                "option_id": opt.id,
                "option_text": opt.text,
                "vote_count": vote_count
            })
    else:
        votes = db.query(models.Vote).filter(models.Vote.question_id == question_id).all()
        total_votes = len(votes)
        for v in votes:
            results.append({
                "vote_id": v.id,
                "text_answer": v.text_answer,
                "created_at": v.created_at
            })
    
    return {
        "question_id": question_id,
        "question_text": question.text,
        "question_type": question.question_type,
        "total_votes": total_votes,
        "results": results
    }
