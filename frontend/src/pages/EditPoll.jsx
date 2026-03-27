import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getPoll, getUser, updatePoll, getCities, getDistricts } from '../api'

function QuestionEditor({ question, index, onUpdate, onRemove, canRemove }) {
  const questionTypes = [
    { value: 'single', label: 'Выбор одного варианта' },
    { value: 'multiple', label: 'Выбор нескольких вариантов' },
    { value: 'text', label: 'Текстовый ответ' }
  ]

  function addOption() {
    const newOptions = [...(question.options || []), { text: '', order: question.options?.length || 0 }]
    onUpdate({ ...question, options: newOptions })
  }

  function updateOption(optionIndex, field, value) {
    const newOptions = [...question.options]
    newOptions[optionIndex] = { ...newOptions[optionIndex], [field]: value }
    onUpdate({ ...question, options: newOptions })
  }

  function removeOption(optionIndex) {
    const newOptions = question.options.filter((_, i) => i !== optionIndex)
    onUpdate({ ...question, options: newOptions })
  }

  return (
    <div className="question-builder">
      <div className="question-builder-header">
        <span className="question-builder-number">Вопрос {index + 1}</span>
        {canRemove && (
          <button 
            type="button"
            className="btn btn-outline btn-sm" 
            onClick={() => onRemove(index)}
            style={{ padding: '6px 12px', fontSize: '12px' }}
          >
            Удалить вопрос
          </button>
        )}
      </div>

      <div className="form-group">
        <label className="form-label">Текст вопроса</label>
        <input
          type="text"
          className="form-input"
          placeholder="Введите текст вопроса"
          value={question.text || ''}
          onChange={e => onUpdate({ ...question, text: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Тип вопроса</label>
        <select
          className="form-input"
          value={question.question_type || 'single'}
          onChange={e => onUpdate({ ...question, question_type: e.target.value })}
        >
          {questionTypes.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </div>

      {question.question_type !== 'text' && (
        <div className="options-builder">
          <label className="form-label">Варианты ответов</label>
          {(question.options || []).map((option, optIndex) => (
            <div key={optIndex} className="option-row">
              <input
                type="text"
                className="form-input"
                placeholder={`Вариант ${optIndex + 1}`}
                value={option.text || ''}
                onChange={e => updateOption(optIndex, 'text', e.target.value)}
              />
              {(question.options || []).length > 1 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => removeOption(optIndex)}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="btn btn-outline"
            onClick={addOption}
            style={{ marginTop: '8px' }}
          >
            + Добавить вариант
          </button>
        </div>
      )}
    </div>
  )
}

export default function EditPoll() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(null)
  const [poll, setPoll] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [citySuggestions, setCitySuggestions] = useState([])
  const [districtSuggestions, setDistrictSuggestions] = useState([])

  useEffect(() => {
    const currentUser = getUser()
    setUser(currentUser)
    setCheckingAuth(false)
  }, [])

  useEffect(() => {
    if (!checkingAuth) {
      loadPoll()
    }
  }, [checkingAuth, id])

  async function loadPoll() {
    try {
      setLoading(true)
      const data = await getPoll(id)
      setPoll({
        title: data.title,
        description: data.description || '',
        is_active: data.is_active,
        ends_at: data.ends_at ? data.ends_at.slice(0, 16) : '',
        city: data.city || '',
        district: data.district || '',
        questions: data.questions.map(q => ({
          id: q.id,
          text: q.text,
          question_type: q.question_type,
          order: q.order,
          options: (q.options || []).map(o => ({
            id: o.id,
            text: o.text,
            order: o.order
          }))
        }))
      })
      
      // Загружаем районы для выбранного города
      if (data.city) {
        const cityName = data.city.split(' (')[0]
        const districts = await getDistricts(cityName, '')
        setDistrictSuggestions(districts)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Поиск городов
  async function searchCities(query) {
    if (!query || query.length < 2) {
      setCitySuggestions([])
      return
    }
    try {
      const cities = await getCities(query)
      setCitySuggestions(cities)
    } catch (e) {
      console.error('Error loading cities:', e)
    }
  }
  
  // Поиск районов
  async function searchDistricts(query) {
    if (!poll.city) {
      setDistrictSuggestions([])
      return
    }
    try {
      const cityName = poll.city.split(' (')[0]
      const districts = await getDistricts(cityName, query || '')
      setDistrictSuggestions(districts)
    } catch (e) {
      console.error('Error loading districts:', e)
    }
  }

  function updateQuestion(index, updatedQuestion) {
    const newQuestions = [...poll.questions]
    newQuestions[index] = updatedQuestion
    setPoll({ ...poll, questions: newQuestions })
  }

  function removeQuestion(index) {
    const newQuestions = poll.questions.filter((_, i) => i !== index)
    setPoll({ ...poll, questions: newQuestions })
  }

  function addQuestion() {
    setPoll({
      ...poll,
      questions: [
        ...poll.questions,
        {
          text: '',
          question_type: 'single',
          order: poll.questions.length,
          options: [
            { text: '', order: 0 },
            { text: '', order: 1 }
          ]
        }
      ]
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    if (!poll.title.trim()) {
      setError('Введите название опроса')
      return
    }

    const validQuestions = poll.questions.filter(q => {
      if (!q.text.trim()) return false
      if (q.question_type !== 'text') {
        return (q.options || []).some(o => o.text.trim())
      }
      return true
    })

    if (validQuestions.length === 0) {
      setError('Добавьте хотя бы один вопрос с вариантами ответа')
      return
    }

    const pollData = {
      title: poll.title.trim(),
      description: poll.description?.trim() || null,
      is_active: poll.is_active,
      ends_at: poll.ends_at || null,
      city: poll.city?.trim() || null,
      district: poll.district?.trim() || null,
      questions: validQuestions.map((q, index) => ({
        id: q.id || null,
        text: q.text.trim(),
        question_type: q.question_type,
        order: index,
        options: q.question_type !== 'text' 
          ? (q.options || []).filter(o => o.text.trim()).map((o, i) => ({
              id: o.id || null,
              text: o.text.trim(),
              order: i
            }))
          : []
      }))
    }

    try {
      setSaving(true)
      await updatePoll(id, pollData)
      navigate(`/poll/${id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (checkingAuth || user === null) {
    return (
      <div>
        <h1 className="page-title">Редактирование опроса</h1>
        <p className="page-subtitle">Загрузка...</p>
        <div className="loading">Проверка прав доступа...</div>
      </div>
    )
  }

  const allowedRoles = ['admin', 'district_head', 'editor']
  if (!allowedRoles.includes(user?.role)) {
    return (
      <div style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center' }}>
        <h1 className="page-title">Доступ запрещён</h1>
        <p className="page-subtitle">
          Редактировать опросы могут только администраторы, главы районов и редакторы.
        </p>
        <div className="card">
          <Link to="/login" className="btn btn-primary">
            Войти
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div>
        <h1 className="page-title">Редактирование опроса</h1>
        <div className="loading">Загрузка опроса...</div>
      </div>
    )
  }

  if (!poll) {
    return (
      <div>
        <h1 className="page-title">Опрос не найден</h1>
        <Link to="/admin" className="btn btn-primary">Вернуться в админ-панель</Link>
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <Link to="/admin" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
          ← Назад в админ-панель
        </Link>
      </div>

      <h1 className="page-title">Редактирование опроса</h1>
      <p className="page-subtitle">
        Измените вопросы и настройки опроса
      </p>

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="card">
          <h2 style={{ marginBottom: '20px', fontSize: '18px' }}>Основная информация</h2>
          
          <div className="form-group">
            <label className="form-label">Название опроса *</label>
            <input
              type="text"
              className="form-input"
              placeholder="Например: Благоустройство двора"
              value={poll.title}
              onChange={e => setPoll({ ...poll, title: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Описание</label>
            <textarea
              className="text-answer"
              placeholder="Добавьте описание опроса..."
              value={poll.description}
              onChange={e => setPoll({ ...poll, description: e.target.value })}
              style={{ minHeight: '80px' }}
            />
          </div>

          {/* Поля города и района - только для администратора */}
          {user?.role === 'admin' && (
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
                <label className="form-label">Город</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Город опроса"
                  value={poll.city}
                  onChange={e => {
                    setPoll({ ...poll, city: e.target.value, district: '' })
                    searchCities(e.target.value)
                  }}
                  list="city-suggestions"
                />
                <datalist id="city-suggestions">
                  {citySuggestions.map((city, i) => (
                    <option key={i} value={typeof city === 'string' ? city : city.value} />
                  ))}
                </datalist>
              </div>
              
              <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
                <label className="form-label">Район</label>
                <select
                  className="form-input"
                  value={poll.district}
                  onChange={e => setPoll({ ...poll, district: e.target.value })}
                  disabled={!poll.city}
                >
                  <option value="">Выберите район</option>
                  {districtSuggestions.map((district, i) => (
                    <option key={i} value={typeof district === 'string' ? district : district.value}>
                      {typeof district === 'string' ? district : district.value}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          
          {/* Для не-администраторов показываем территорию опроса */}
          {user?.role !== 'admin' && (poll.city || poll.district) && (
            <div className="info-block" style={{ 
              background: 'var(--gray-50)', 
              padding: '12px 16px', 
              borderRadius: '8px',
              marginBottom: '16px'
            }}>
              <span style={{ color: 'var(--gray-600)', fontSize: '14px' }}>
                📍 Территория опроса: <strong>{poll.city}{poll.district ? `, ${poll.district}` : ''}</strong>
              </span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
              <label className="form-label">Дата окончания (необязательно)</label>
              <input
                type="datetime-local"
                className="form-input"
                value={poll.ends_at}
                onChange={e => setPoll({ ...poll, ends_at: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '30px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={poll.is_active}
                  onChange={e => setPoll({ ...poll, is_active: e.target.checked })}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                />
                <span style={{ fontWeight: 500 }}>Опрос активен</span>
              </label>
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '18px' }}>Вопросы ({poll.questions.length})</h2>
            <button
              type="button"
              className="btn btn-outline"
              onClick={addQuestion}
            >
              + Добавить вопрос
            </button>
          </div>

          {poll.questions.map((question, index) => (
            <QuestionEditor
              key={index}
              question={question}
              index={index}
              onUpdate={(q) => updateQuestion(index, q)}
              onRemove={() => removeQuestion(index)}
              canRemove={poll.questions.length > 1}
            />
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin')}
          >
            Отмена
          </button>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={saving}
          >
            {saving ? 'Сохранение...' : 'Сохранить изменения'}
          </button>
        </div>
      </form>

      <style>{`
        .question-builder {
          background: var(--gray-50);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 16px;
        }
        .question-builder-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .options-builder {
          margin-top: 16px;
        }
        .option-row {
          display: flex;
          gap: 8px;
          margin-bottom: 8px;
        }
        .option-row .form-input {
          flex: 1;
        }
        .btn-sm {
          padding: 6px 12px;
          font-size: 12px;
        }
      `}</style>
    </div>
  )
}
