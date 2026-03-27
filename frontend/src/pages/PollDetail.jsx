                 import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getPoll, getUser, submitVote, getUserPollVotes } from '../api'

function QuestionCard({ question, questionNumber, answer, onAnswerChange, isLoggedIn, hasVoted }) {
  const typeLabels = {
    single: 'Выбор одного варианта',
    multiple: 'Выбор нескольких вариантов',
    text: 'Текстовый ответ'
  }

  function handleOptionToggle(optionId) {
    if (question.question_type === 'single') {
      onAnswerChange(question.id, { option_ids: [optionId], text_answer: null })
    } else {
      const current = answer?.option_ids || []
      const newOptions = current.includes(optionId)
        ? current.filter(id => id !== optionId)
        : [...current, optionId]
      onAnswerChange(question.id, { option_ids: newOptions, text_answer: null })
    }
  }

  // Если уже проголосовали - показываем только ответы пользователя
  if (hasVoted) {
    return (
      <QuestionUserAnswer 
        question={question} 
        questionNumber={questionNumber} 
        userAnswer={answer}
      />
    )
  }

  // Для вопросов с вариантами показываем форму выбора
  const showOptions = isLoggedIn && question.question_type !== 'text' && question.options?.length > 0
  
  // Для текстовых вопросов показываем поле ввода
  const showTextInput = isLoggedIn && question.question_type === 'text'

  return (
    <div className="question">
      <div className="question-text">
        <span className="question-number">{questionNumber}</span>
        {question.text}
        <span className="question-type">{typeLabels[question.question_type]}</span>
      </div>

      {!isLoggedIn && (
        <div className="auth-required">
          <p>Для голосования необходимо <Link to="/login">войти</Link> или <Link to="/register">зарегистрироваться</Link></p>
        </div>
      )}

      {showOptions && (
        <div className="options">
          {question.options.map(option => (
            <label 
              key={option.id} 
              className={`option ${(answer?.option_ids || []).includes(option.id) ? 'selected' : ''}`}
            >
              <input
                type={question.question_type === 'single' ? 'radio' : 'checkbox'}
                name={`question-${question.id}`}
                checked={(answer?.option_ids || []).includes(option.id)}
                onChange={() => handleOptionToggle(option.id)}
              />
              <span className="option-text">{option.text}</span>
            </label>
          ))}
        </div>
      )}

      {showTextInput && (
        <textarea
          className="text-answer"
          placeholder="Введите ваш ответ..."
          value={answer?.text_answer || ''}
          onChange={e => onAnswerChange(question.id, { option_ids: [], text_answer: e.target.value })}
        />
      )}
    </div>
  )
}

function QuestionUserAnswer({ question, questionNumber, userAnswer }) {
  const typeLabels = {
    single: 'Выбор одного варианта',
    multiple: 'Выбор нескольких вариантов',
    text: 'Текстовый ответ'
  }

  // Проверяем, есть ли ответ пользователя
  const hasUserAnswer = userAnswer && (
    (userAnswer.option_ids && userAnswer.option_ids.length > 0) ||
    (userAnswer.text_answer && userAnswer.text_answer.trim())
  )

  return (
    <div className="question">
      <div className="question-text">
        <span className="question-number">{questionNumber}</span>
        {question.text}
        <span className="question-type">{typeLabels[question.question_type]}</span>
      </div>

      {hasUserAnswer ? (
        <div className="your-answer">
          <strong>✓ Ваш ответ:</strong>
          {question.question_type === 'text' ? (
            <p>{userAnswer.text_answer}</p>
          ) : (
            <ul>
              {question.options
                .filter(opt => userAnswer.option_ids?.includes(opt.id))
                .map(opt => (
                  <li key={opt.id}>{opt.text}</li>
                ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="no-answer">
          <p>Вы не ответили на этот вопрос</p>
        </div>
      )}
    </div>
  )
}

export default function PollDetail() {
  const { id } = useParams()
  const [poll, setPoll] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(null)
  const [answers, setAnswers] = useState({})
  const [hasVoted, setHasVoted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [voteSuccess, setVoteSuccess] = useState(false)

  useEffect(() => {
    loadPoll()
    const currentUser = getUser()
    setUser(currentUser)
  }, [id])

  async function loadPoll() {
    try {
      setLoading(true)
      const data = await getPoll(id)
      setPoll(data)
      
      // Проверяем, голосовал ли пользователь
      const currentUser = getUser()
      if (currentUser) {
        try {
          const userVotes = await getUserPollVotes(id)
          if (userVotes && Object.keys(userVotes).length > 0) {
            setAnswers(userVotes)
            setHasVoted(true)
          }
        } catch (e) {
          // Пользователь ещё не голосовал
          console.log('Пользователь ещё не голосовал')
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleAnswerChange(questionId, answer) {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  // Проверяем, все ли вопросы отвечены
  const allAnswered = poll?.questions?.every(q => {
    const answer = answers[q.id]
    if (q.question_type === 'text') {
      return answer?.text_answer?.trim()?.length > 0
    }
    return answer?.option_ids?.length > 0
  }) || false

  async function handleSubmitVote() {
    if (!allAnswered || !user) return

    try {
      setSubmitting(true)
      const pollAnswers = poll.questions.map(q => {
        const answer = answers[q.id]
        return {
          question_id: q.id,
          option_ids: answer?.option_ids || [],
          text_answer: answer?.text_answer || null
        }
      })

      await submitVote({
        poll_id: parseInt(id),
        answers: pollAnswers
      })

      setHasVoted(true)
      setVoteSuccess(true)
    } catch (err) {
      if (err.message.includes('уже голосовали')) {
        setHasVoted(true)
        alert('Вы уже голосовали в этом опросе')
      } else {
        alert(err.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading">Загрузка опроса...</div>
  if (error) return <div className="alert alert-error">{error}</div>
  if (!poll) return null

  const answeredCount = poll.questions.filter(q => {
    const answer = answers[q.id]
    if (q.question_type === 'text') {
      return answer?.text_answer?.trim()?.length > 0
    }
    return answer?.option_ids?.length > 0
  }).length

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <span className={`badge ${poll.is_active ? 'badge-active' : 'badge-inactive'}`} style={{ marginBottom: '12px' }}>
          {poll.is_active ? 'Опрос активен' : 'Опрос завершён'}
        </span>
        <h1 className="page-title">{poll.title}</h1>
        <p className="page-subtitle">{poll.description}</p>
      </div>

      {voteSuccess && (
        <div className="alert alert-success">
          ✓ Ваш голос успешно засчитан! Спасибо за участие в опросе.
        </div>
      )}

      <div className="questions-list">
        {poll.questions
          .sort((a, b) => a.order - b.order)
          .map((question, index) => (
            <QuestionCard
              key={question.id}
              question={question}
              questionNumber={index + 1}
              answer={answers[question.id]}
              onAnswerChange={handleAnswerChange}
              isLoggedIn={!!user}
              hasVoted={hasVoted || !poll.is_active}
            />
          ))}
      </div>

      {user && poll.is_active && !hasVoted && (
        <div className="vote-submit-section">
          <div className="vote-progress">
            Отвечено: {answeredCount} из {poll.questions.length} вопросов
          </div>
          <button 
            className="btn btn-success btn-lg"
            onClick={handleSubmitVote}
            disabled={!allAnswered || submitting}
          >
            {submitting ? 'Отправка...' : 'Проголосовать'}
          </button>
          {!allAnswered && (
            <p className="vote-hint">Ответьте на все вопросы, чтобы проголосовать</p>
          )}
        </div>
      )}

      {hasVoted && poll.is_active && (
        <div className="already-voted-notice">
          <span className="already-voted-icon">✓</span>
          <div>
            <strong>Вы уже голосовали в этом опросе</strong>
            <p>Ваши ответы сохранены. Изменить их нельзя.</p>
          </div>
        </div>
      )}

      <style>{`
        .questions-list {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .vote-submit-section {
          margin-top: 32px;
          padding: 24px;
          background: white;
          border-radius: 12px;
          text-align: center;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        .vote-progress {
          margin-bottom: 16px;
          font-size: 14px;
          color: var(--gray-600);
        }
        .vote-hint {
          margin-top: 12px;
          font-size: 13px;
          color: var(--gray-500);
        }
        [data-theme="dark"] .vote-submit-section {
          background: var(--gray-100);
        }
        .your-answer {
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          border-radius: 8px;
          padding: 16px;
          margin-bottom: 16px;
        }
        [data-theme="dark"] .your-answer {
          background: #1e3a5f;
          border-color: #3b82f6;
        }
        .your-answer ul {
          margin: 8px 0 0 20px;
        }
        .your-answer li {
          margin: 4px 0;
        }
        .no-answer {
          background: var(--gray-100);
          border-radius: 8px;
          padding: 16px;
          color: var(--gray-500);
          font-style: italic;
        }
        .no-answer p {
          margin: 0;
        }
        .already-voted-notice {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          margin-top: 24px;
          padding: 20px;
          background: #fef3c7;
          border: 1px solid #fcd34d;
          border-radius: 12px;
        }
        .already-voted-icon {
          font-size: 24px;
        }
        .already-voted-notice strong {
          display: block;
          color: #92400e;
          margin-bottom: 4px;
        }
        .already-voted-notice p {
          margin: 0;
          color: #a16207;
          font-size: 14px;
        }
        [data-theme="dark"] .already-voted-notice {
          background: #422006;
          border-color: #f59e0b;
        }
        [data-theme="dark"] .already-voted-notice strong {
          color: #fcd34d;
        }
        [data-theme="dark"] .already-voted-notice p {
          color: #d97706;
        }
      `}</style>
    </div>
  )
}
