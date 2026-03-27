import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getPolls, getUser } from '../api'

function PollCard({ poll }) {
  return (
    <div className="card poll-card">
      <div className="poll-card-header">
        <span className={`badge ${poll.is_active ? 'badge-active' : 'badge-inactive'}`}>
          {poll.is_active ? 'Активен' : 'Завершён'}
        </span>
        <h3 className="card-title">{poll.title}</h3>
        <p className="card-description">{poll.description}</p>
      </div>
      <div className="poll-card-footer">
        <div className="card-meta">
          <span>📝 {poll.question_count} вопросов</span>
          <span>📅 {new Date(poll.created_at).toLocaleDateString('ru-RU')}</span>
        </div>
        <div className="poll-card-action">
          <Link to={`/poll/${poll.id}`} className="btn btn-primary">
            {poll.is_active ? 'Проголосовать' : 'Посмотреть результаты'}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const [polls, setPolls] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const currentUser = getUser()
    setUser(currentUser)
    
    if (currentUser) {
      loadPolls()
    } else {
      setLoading(false)
    }
  }, [])

  async function loadPolls() {
    try {
      setLoading(true)
      const data = await getPolls()
      setPolls(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Неавторизованный пользователь
  if (!user) {
    return (
      <div className="home-unauthorized">
        <div className="welcome-card">
          <div className="welcome-icon">🗳️</div>
          <h1 className="page-title">Активный гражданин</h1>
          <p className="page-subtitle">
            Платформа для участия в жизни вашего района и города
          </p>
          
          <div className="welcome-features">
            <div className="feature-item">
              <span className="feature-icon">📊</span>
              <span>Участвуйте в опросах</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">💬</span>
              <span>Высказывайте своё мнение</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🏘️</span>
              <span>Влияйте на развитие района</span>
            </div>
          </div>
          
          <div className="welcome-actions">
            <Link to="/login" className="btn btn-primary btn-lg">
              Войти в систему
            </Link>
            <Link to="/register" className="btn btn-outline btn-lg">
              Зарегистрироваться
            </Link>
          </div>
          
          <p className="welcome-note">
            Для участия в опросах необходимо авторизоваться
          </p>
        </div>
        
        <style>{`
          .home-unauthorized {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 60vh;
          }
          
          .welcome-card {
            text-align: center;
            max-width: 500px;
            padding: 40px;
            background: white;
            border-radius: 20px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08);
          }
          
          [data-theme="dark"] .welcome-card {
            background: var(--gray-100);
          }
          
          .welcome-icon {
            font-size: 64px;
            margin-bottom: 16px;
          }
          
          .welcome-features {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin: 32px 0;
          }
          
          .feature-item {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 16px;
            color: var(--gray-700);
          }
          
          .feature-icon {
            font-size: 24px;
          }
          
          .welcome-actions {
            display: flex;
            gap: 16px;
            justify-content: center;
            margin: 24px 0;
            flex-wrap: wrap;
          }
          
          .welcome-note {
            font-size: 14px;
            color: var(--gray-500);
            margin-top: 16px;
          }
        `}</style>
      </div>
    )
  }

  if (loading) return <div className="loading">Загрузка опросов...</div>
  if (error) return <div className="alert alert-error">{error}</div>

  return (
    <div>
      <h1 className="page-title">Опросы</h1>
      <p className="page-subtitle">
        Примите участие в жизни вашего района. Ваше мнение важно!
      </p>
      
      {polls.length === 0 ? (
        <div className="card">
          <p style={{ textAlign: 'center', color: 'var(--gray-500)', padding: '40px' }}>
            Пока нет доступных опросов для вашего района
          </p>
        </div>
      ) : (
        <div className="polls-grid">
          {polls.map(poll => (
            <PollCard key={poll.id} poll={poll} />
          ))}
        </div>
      )}
    </div>
  )
}
