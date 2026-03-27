import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getPolls, getUser, deletePoll, togglePollActive } from '../api'

function PollRow({ poll, onToggleActive, onDelete }) {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    if (!confirm('Вы уверены, что хотите удалить этот опрос? Все голоса будут потеряны.')) {
      return
    }
    setDeleting(true)
    try {
      await deletePoll(poll.id)
      onDelete(poll.id)
    } catch (err) {
      alert(err.message)
    } finally {
      setDeleting(false)
    }
  }

  async function handleToggle() {
    try {
      await togglePollActive(poll.id, !poll.is_active)
      onToggleActive(poll.id, !poll.is_active)
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="poll-row">
      <div className="poll-info">
        <h3 className="poll-title">{poll.title}</h3>
        <p className="poll-description">{poll.description || 'Без описания'}</p>
        <div className="poll-meta">
          <span className={`badge ${poll.is_active ? 'badge-active' : 'badge-inactive'}`}>
            {poll.is_active ? 'Активен' : 'Завершён'}
          </span>
          {poll.city && (
            <span className="meta-item meta-location">
              📍 {poll.city}{poll.district ? `, ${poll.district}` : ''}
            </span>
          )}
          <span className="meta-item">
            📊 {poll.question_count || 0} вопросов
          </span>
          <span className="meta-item">
            👥 {poll.total_votes || 0} голосов
          </span>
          {poll.ends_at && (
            <span className="meta-item">
              📅 до {new Date(poll.ends_at).toLocaleDateString('ru')}
            </span>
          )}
        </div>
      </div>
      <div className="poll-actions">
        <button 
          className="btn btn-outline"
          onClick={() => navigate(`/poll/${poll.id}`)}
        >
          👁 Просмотр
        </button>
        <button 
          className="btn btn-primary"
          onClick={() => navigate(`/edit/${poll.id}`)}
        >
          ✏️ Изменить
        </button>
        <button 
          className={`btn ${poll.is_active ? 'btn-warning' : 'btn-success'}`}
          onClick={handleToggle}
        >
          {poll.is_active ? '⏸ Завершить' : '▶ Активировать'}
        </button>
        <button 
          className="btn btn-danger"
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? 'Удаление...' : '🗑 Удалить'}
        </button>
      </div>
    </div>
  )
}

export default function Admin() {
  const [polls, setPolls] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [filter, setFilter] = useState('all') // all, active, inactive

  useEffect(() => {
    const currentUser = getUser()
    setUser(currentUser)
    setCheckingAuth(false)
  }, [])

  useEffect(() => {
    if (!checkingAuth && user) {
      // Загружаем опросы для админа, главы района и редактора
      if (user.is_admin || user.role === 'district_head' || user.role === 'editor') {
        loadPolls()
      } else {
        setLoading(false)
      }
    }
  }, [checkingAuth, user])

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

  function handleToggleActive(pollId, isActive) {
    setPolls(prev => prev.map(p => 
      p.id === pollId ? { ...p, is_active: isActive } : p
    ))
  }

  function handleDelete(pollId) {
    setPolls(prev => prev.filter(p => p.id !== pollId))
  }

  const filteredPolls = polls.filter(poll => {
    if (filter === 'active') return poll.is_active
    if (filter === 'inactive') return !poll.is_active
    return true
  })

  if (checkingAuth || user === null) {
    return (
      <div>
        <h1 className="page-title">Панель администрирования</h1>
        <p className="page-subtitle">Загрузка...</p>
        <div className="loading">Проверка прав доступа...</div>
      </div>
    )
  }

  if (!user?.is_admin && user?.role !== 'district_head' && user?.role !== 'editor' && user?.role !== 'analyst') {
    return (
      <div style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center' }}>
        <h1 className="page-title">Доступ запрещён</h1>
        <p className="page-subtitle">
          Панель администрирования доступна только для администраторов, глав районов, редакторов и аналитиков.
        </p>
        <div className="card">
          <p style={{ marginBottom: '16px' }}>
            Если у вас есть права доступа, войдите в свой аккаунт.
          </p>
          <Link to="/login" className="btn btn-primary">
            Войти
          </Link>
        </div>
      </div>
    )
  }

  const canManagePolls = user?.is_admin || user?.role === 'district_head' || user?.role === 'editor'
  const canManageUsers = user?.is_admin || user?.role === 'district_head'

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1 className="page-title">Панель администрирования</h1>
          <p className="page-subtitle">Управление опросами</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/analytics" className="btn btn-outline btn-lg">
            📊 Аналитика
          </Link>
          {canManageUsers && (
            <Link to="/users" className="btn btn-outline btn-lg">
              👥 Пользователи
            </Link>
          )}
          {canManagePolls && (
            <Link to="/create" className="btn btn-primary btn-lg">
              + Создать опрос
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      {canManagePolls && (
        <>
          <div className="admin-stats">
            <div className="stat-card">
              <span className="stat-number">{polls.length}</span>
              <span className="stat-label">Всего опросов</span>
            </div>
            <div className="stat-card stat-active">
              <span className="stat-number">{polls.filter(p => p.is_active).length}</span>
              <span className="stat-label">Активных</span>
            </div>
            <div className="stat-card stat-inactive">
              <span className="stat-number">{polls.filter(p => !p.is_active).length}</span>
              <span className="stat-label">Завершённых</span>
            </div>
          </div>

          <div className="admin-filters">
            <button 
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Все ({polls.length})
            </button>
            <button 
              className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
              onClick={() => setFilter('active')}
            >
              Активные ({polls.filter(p => p.is_active).length})
            </button>
            <button 
              className={`filter-btn ${filter === 'inactive' ? 'active' : ''}`}
              onClick={() => setFilter('inactive')}
            >
              Завершённые ({polls.filter(p => !p.is_active).length})
            </button>
          </div>

          {loading ? (
            <div className="loading">Загрузка опросов...</div>
          ) : filteredPolls.length === 0 ? (
            <div className="empty-state">
              <p>Нет опросов</p>
              <Link to="/create" className="btn btn-primary">
                Создать первый опрос
              </Link>
            </div>
          ) : (
            <div className="polls-list">
              {filteredPolls.map(poll => (
                <PollRow
                  key={poll.id}
                  poll={poll}
                  onToggleActive={handleToggleActive}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </>
      )}

      {!canManagePolls && (
        <div className="analyst-info">
          <p>Перейдите в раздел <strong>Аналитика</strong> для просмотра статистики и результатов опросов.</p>
        </div>
      )}

      <style>{`
        .admin-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 32px;
          flex-wrap: wrap;
          gap: 16px;
        }
        .admin-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }
        .stat-card {
          background: white;
          border-radius: 12px;
          padding: 20px;
          text-align: center;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .stat-number {
          display: block;
          font-size: 32px;
          font-weight: 700;
          color: var(--primary);
        }
        .stat-label {
          font-size: 14px;
          color: var(--gray-600);
        }
        .stat-active .stat-number { color: #10b981; }
        .stat-inactive .stat-number { color: #6b7280; }
        
        [data-theme="dark"] .stat-card {
          background: var(--gray-100);
        }
        
        .admin-filters {
          display: flex;
          gap: 8px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }
        .filter-btn {
          padding: 8px 16px;
          border: 1px solid var(--gray-300);
          background: white;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          transition: all 0.2s;
        }
        .filter-btn:hover {
          background: var(--gray-50);
        }
        .filter-btn.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        
        [data-theme="dark"] .filter-btn {
          background: var(--gray-100);
          border-color: var(--gray-300);
        }
        [data-theme="dark"] .filter-btn:hover {
          background: var(--gray-200);
        }
        
        .polls-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .poll-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 20px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          flex-wrap: wrap;
        }
        
        [data-theme="dark"] .poll-row {
          background: var(--gray-100);
        }
        
        .poll-info {
          flex: 1;
          min-width: 250px;
        }
        .poll-title {
          font-size: 18px;
          margin: 0 0 8px 0;
        }
        .poll-description {
          color: var(--gray-600);
          font-size: 14px;
          margin: 0 0 12px 0;
        }
        .poll-meta {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
          font-size: 13px;
          color: var(--gray-500);
        }
        .meta-item {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .meta-location {
          color: var(--primary);
          font-weight: 500;
        }
        .poll-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: var(--gray-500);
        }
        .empty-state p {
          margin-bottom: 16px;
          font-size: 18px;
        }
        .analyst-info {
          background: white;
          padding: 40px;
          border-radius: 12px;
          text-align: center;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        [data-theme="dark"] .analyst-info {
          background: var(--gray-100);
        }
        .analyst-info p {
          font-size: 16px;
          color: var(--gray-600);
        }
      `}</style>
    </div>
  )
}
