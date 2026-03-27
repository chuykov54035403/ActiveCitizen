import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getUsers, getUser, createUser, updateUser, deleteUser, getRoles, getCities, getDistricts } from '../api'

const roleLabels = {
  admin: 'Администратор',
  district_head: 'Глава района',
  editor: 'Редактор',
  analyst: 'Аналитик',
  user: 'Пользователь'
}

// Компонент поля с подсказками
function SuggestInput({ value, onChange, onSelect, placeholder, suggestions, onSuggestionsChange, loading, disabled }) {
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  const handleInputChange = (e) => {
    onChange(e.target.value)
    if (onSuggestionsChange) onSuggestionsChange(e.target.value)
    setShowSuggestions(true)
  }

  const handleSelect = (item) => {
    onSelect(item)
    setShowSuggestions(false)
  }

  const shouldShow = showSuggestions && (value && value.length > 0) && suggestions.length > 0

  return (
    <div style={{ position: 'relative' }}>
      <input
        type="text"
        className="form-input"
        placeholder={placeholder}
        value={value}
        onChange={handleInputChange}
        onFocus={() => { setIsFocused(true); setShowSuggestions(true) }}
        onBlur={() => setTimeout(() => { setIsFocused(false); setShowSuggestions(false) }, 200)}
        disabled={disabled}
      />
      {shouldShow && (
        <ul className="suggestions-list">
          {suggestions.map((item, i) => (
            <li key={i} onClick={() => handleSelect(item)}>
              {typeof item === 'string' ? item : item.display || item.short_address || item.value}
            </li>
          ))}
          {loading && <li className="loading">Загрузка...</li>}
        </ul>
      )}
    </div>
  )
}

function UserModal({ user, onSave, onClose, roles, currentUser }) {
  const isNewUser = !user || !user.id
  
  // Глава района может создавать только аналистов и редакторов для своего района
  const isDistrictHead = currentUser?.role === 'district_head'
  const isRestrictedCreation = isDistrictHead && isNewUser
  
  const [formData, setFormData] = useState({
    email: user?.email ?? '',
    password: isNewUser ? 'password123' : '',
    full_name: user?.full_name ?? '',
    role: user?.role ?? (isDistrictHead ? 'editor' : 'user'),
    city: user?.city ?? (isDistrictHead ? currentUser.city : ''),
    district: user?.district ?? (isDistrictHead ? currentUser.district : '')
  })
  
  // Подсказки
  const [cityInput, setCityInput] = useState(user?.city || (isDistrictHead ? currentUser.city : ''))
  const [citySuggestions, setCitySuggestions] = useState([])
  const [cityLoading, setCityLoading] = useState(false)
  
  const [districtInput, setDistrictInput] = useState(user?.district || (isDistrictHead ? currentUser.district : ''))
  const [districtSuggestions, setDistrictSuggestions] = useState([])
  const [districtLoading, setDistrictLoading] = useState(false)
  
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Поиск городов
  const searchCities = useCallback(async (query) => {
    if (!query || query.length < 2) {
      setCitySuggestions([])
      return
    }
    setCityLoading(true)
    try {
      const cities = await getCities(query)
      setCitySuggestions(cities)
    } catch (e) {
      console.error('Error loading cities:', e)
      setCitySuggestions([])
    } finally {
      setCityLoading(false)
    }
  }, [])

  // Поиск районов
  const searchDistricts = useCallback(async (query) => {
    if (!formData.city) {
      setDistrictSuggestions([])
      return
    }
    // Если нет запроса — не ищем
    if (!query || query.length < 1) {
      setDistrictSuggestions([])
      return
    }
    setDistrictLoading(true)
    try {
      const cityName = formData.city.split(' (')[0]
      const districts = await getDistricts(cityName, query)
      setDistrictSuggestions(districts)
    } catch (e) {
      console.error('Error loading districts:', e)
      setDistrictSuggestions([])
    } finally {
      setDistrictLoading(false)
    }
  }, [formData.city])

  useEffect(() => {
    const timer = setTimeout(() => searchCities(cityInput), 300)
    return () => clearTimeout(timer)
  }, [cityInput, searchCities])

  useEffect(() => {
    const timer = setTimeout(() => searchDistricts(districtInput), 300)
    return () => clearTimeout(timer)
  }, [districtInput, searchDistricts])

  function handleCitySelect(cityValue) {
    const cityStr = typeof cityValue === 'string' ? cityValue : cityValue.value
    const cityName = cityStr.split(' (')[0]
    setFormData({ ...formData, city: cityName, district: '' })
    setCityInput(cityStr)
    setCitySuggestions([])
    setDistrictInput('')
  }

  function handleDistrictSelect(districtValue) {
    const districtStr = typeof districtValue === 'string' ? districtValue : districtValue
    setFormData({ ...formData, district: districtStr })
    setDistrictInput(districtStr)
    setDistrictSuggestions([])
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSaving(true)

    try {
      // Очищаем данные от undefined
      const cleanData = {}
      for (const [key, value] of Object.entries(formData)) {
        cleanData[key] = value === undefined ? '' : value
      }
      
      await onSave(cleanData)
      onClose()
    } catch (err) {
      console.error('Error saving user:', err)
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{user && user.id ? 'Редактировать пользователя' : 'Создать пользователя'}</h2>
        
        {isRestrictedCreation && (
          <div className="alert alert-success" style={{ marginBottom: '16px' }}>
            Пользователь будет привязан к вашему району: {currentUser.city}, {currentUser.district}
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              className="form-input"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">{isNewUser ? 'Пароль *' : 'Новый пароль'}</label>
            <input
              type="password"
              className="form-input"
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
              placeholder={isNewUser ? '' : 'Оставьте пустым, чтобы не менять'}
              required={isNewUser}
            />
          </div>

          <div className="form-group">
            <label className="form-label">ФИО</label>
            <input
              type="text"
              className="form-input"
              value={formData.full_name}
              onChange={e => setFormData({ ...formData, full_name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Роль</label>
            <select
              className="form-input"
              value={formData.role}
              onChange={e => setFormData({ ...formData, role: e.target.value })}
            >
              {roles
                .filter(r => {
                  // Глава района может создавать только analyst, editor и user
                  if (isRestrictedCreation) {
                    return ['analyst', 'editor', 'user'].includes(r.value)
                  }
                  return true
                })
                .map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))
              }
            </select>
            {isRestrictedCreation && (
              <small style={{ color: 'var(--gray-500)', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                Глава района может создавать только аналитиков, редакторов и пользователей
              </small>
            )}
          </div>

          {isRestrictedCreation ? (
            <>
              <div className="form-group">
                <label className="form-label">Город</label>
                <input
                  type="text"
                  className="form-input"
                  value={currentUser.city || ''}
                  disabled
                />
              </div>
              <div className="form-group">
                <label className="form-label">Район</label>
                <input
                  type="text"
                  className="form-input"
                  value={currentUser.district || ''}
                  disabled
                />
              </div>
            </>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label">Город</label>
                <SuggestInput
                  value={cityInput}
                  onChange={setCityInput}
                  onSelect={handleCitySelect}
                  placeholder="Начните вводить город..."
                  suggestions={citySuggestions}
                  loading={cityLoading}
                />
              </div>

              {formData.city && (
                <div className="form-group">
                  <label className="form-label">Район</label>
                  <SuggestInput
                    value={districtInput}
                    onChange={setDistrictInput}
                    onSelect={handleDistrictSelect}
                    placeholder="Начните вводить район..."
                    suggestions={districtSuggestions}
                    loading={districtLoading}
                  />
                </div>
              )}
            </>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function UserRow({ user, onEdit, onUpdate, onDelete, currentUser }) {
  const [deleting, setDeleting] = useState(false)

  // Глава района не может управлять администраторами
  const isAdmin = user.role === 'admin'
  const canManage = currentUser.is_admin || (currentUser.role === 'district_head' && !isAdmin)

  async function handleDelete() {
    if (!confirm(`Удалить пользователя ${user.email}?`)) return
    setDeleting(true)
    try {
      await deleteUser(user.id)
      onDelete(user.id)
    } catch (err) {
      alert(err.message)
    } finally {
      setDeleting(false)
    }
  }

  async function handleToggleActive() {
    try {
      await updateUser(user.id, { is_active: !user.is_active })
      onUpdate({ ...user, is_active: !user.is_active })
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="user-row">
      <div className="user-info">
        <div className="user-main">
          <span className="user-email">{user.email}</span>
          <span className={`role-badge role-${user.role}`}>{roleLabels[user.role] || user.role}</span>
          {!user.is_active && <span className="badge badge-inactive">Отключён</span>}
        </div>
        <div className="user-details">
          {user.full_name && <span>{user.full_name}</span>}
          {user.city && <span>📍 {user.city}{user.district ? `, ${user.district}` : ''}</span>}
          <span>📅 {new Date(user.created_at).toLocaleDateString('ru')}</span>
        </div>
      </div>
      {canManage && (
        <div className="user-actions">
          <button className="btn btn-outline btn-sm" onClick={() => onEdit(user)}>
            ✏️ Изменить
          </button>
          {currentUser.is_admin && (
            <button 
              className={`btn btn-sm ${user.is_active ? 'btn-warning' : 'btn-success'}`}
              onClick={handleToggleActive}
            >
              {user.is_active ? '⏸ Отключить' : '▶ Активировать'}
            </button>
          )}
          {currentUser.is_admin && user.id !== currentUser.id && (
            <button 
              className="btn btn-danger btn-sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? '...' : '🗑'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [roles, setRoles] = useState([])
  const [modalUser, setModalUser] = useState(null)

  useEffect(() => {
    const currentUser = getUser()
    setUser(currentUser)
    setCheckingAuth(false)
  }, [])

  useEffect(() => {
    if (!checkingAuth) {
      loadData()
    }
  }, [checkingAuth])

  async function loadData() {
    try {
      setLoading(true)
      const [usersData, rolesData] = await Promise.all([
        getUsers(),
        getRoles()
      ])
      setUsers(usersData)
      setRoles(rolesData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave(formData) {
    console.log('Saving user data:', formData)
    
    // Очищаем данные - undefined и пустые строки -> null
    const cleanData = {}
    for (const [key, value] of Object.entries(formData)) {
      cleanData[key] = (value === undefined || value === '' || value === null) ? null : value
    }
    console.log('Clean data:', cleanData)
    
    if (modalUser && modalUser.id) {
      // Обновление - отправляем только заполненные поля
      const updateData = { ...cleanData }
      // Не отправляем пустой пароль
      if (!updateData.password || updateData.password.trim() === '') {
        delete updateData.password
      }
      // Не отправляем пустой email
      if (!updateData.email || updateData.email.trim() === '') {
        delete updateData.email
      }
      const updated = await updateUser(modalUser.id, updateData)
      setUsers(prev => prev.map(u => u.id === modalUser.id ? { ...u, ...updated } : u))
    } else {
      // Создание - для главы района добавляем территорию
      const createData = { ...cleanData }
      if (user?.role === 'district_head') {
        createData.city = user.city
        createData.district = user.district
      }
      const created = await createUser(createData)
      setUsers(prev => [created, ...prev])
    }
  }

  function handleDelete(userId) {
    setUsers(prev => prev.filter(u => u.id !== userId))
  }

  if (checkingAuth || user === null) {
    return (
      <div>
        <h1 className="page-title">Управление пользователями</h1>
        <div className="loading">Загрузка...</div>
      </div>
    )
  }

  if (!user.is_admin && user.role !== 'district_head') {
    return (
      <div style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center' }}>
        <h1 className="page-title">Доступ запрещён</h1>
        <p className="page-subtitle">Управление пользователями доступно только для администраторов и глав районов.</p>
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

      <div className="admin-header">
        <div>
          <h1 className="page-title">Управление пользователями</h1>
          <p className="page-subtitle">{user.is_admin ? 'Все пользователи системы' : 'Пользователи вашего района'}</p>
        </div>
        <button className="btn btn-primary btn-lg" onClick={() => setModalUser({})}>
          + Добавить пользователя
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="admin-stats">
        <div className="stat-card">
          <span className="stat-number">{users.length}</span>
          <span className="stat-label">Всего пользователей</span>
        </div>
        <div className="stat-card stat-active">
          <span className="stat-number">{users.filter(u => u.is_active).length}</span>
          <span className="stat-label">Активных</span>
        </div>
        <div className="stat-card stat-inactive">
          <span className="stat-number">{users.filter(u => !u.is_active).length}</span>
          <span className="stat-label">Отключённых</span>
        </div>
      </div>

      {loading ? (
        <div className="loading">Загрузка пользователей...</div>
      ) : users.length === 0 ? (
        <div className="empty-state">
          <p>Нет пользователей</p>
        </div>
      ) : (
        <div className="users-list">
          {users.map(u => (
            <UserRow
              key={u.id}
              user={u}
              onEdit={setModalUser}
              onUpdate={(updated) => setUsers(prev => prev.map(x => x.id === updated.id ? updated : x))}
              onDelete={handleDelete}
              currentUser={user}
            />
          ))}
        </div>
      )}

      {modalUser !== null && (
        <UserModal
          user={modalUser || null}
          onSave={handleSave}
          onClose={() => setModalUser(null)}
          roles={roles}
          currentUser={user}
        />
      )}

      <style>{`
        .admin-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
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
        
        .users-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .user-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 16px 20px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          flex-wrap: wrap;
        }
        [data-theme="dark"] .user-row {
          background: var(--gray-100);
        }
        .user-info {
          flex: 1;
          min-width: 250px;
        }
        .user-main {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 8px;
        }
        .user-email {
          font-weight: 600;
          font-size: 15px;
        }
        .role-badge {
          padding: 2px 10px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 500;
        }
        .role-admin { background: #fee2e2; color: #991b1b; }
        .role-district_head { background: #fef3c7; color: #92400e; }
        .role-editor { background: #dbeafe; color: #1e40af; }
        .role-analyst { background: #d1fae5; color: #065f46; }
        .role-user { background: var(--gray-100); color: var(--gray-600); }
        
        [data-theme="dark"] .role-user { background: var(--gray-200); color: var(--gray-400); }
        
        .user-details {
          display: flex;
          gap: 16px;
          font-size: 13px;
          color: var(--gray-500);
          flex-wrap: wrap;
        }
        .user-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }
        .modal {
          background: white;
          border-radius: 16px;
          padding: 24px;
          width: 100%;
          max-width: 500px;
          max-height: 90vh;
          overflow-y: auto;
        }
        [data-theme="dark"] .modal {
          background: var(--gray-100);
        }
        .modal h2 {
          margin-bottom: 20px;
        }
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: var(--gray-500);
        }
        .suggestions-list {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: white;
          border: 1px solid var(--gray-300);
          border-radius: 0 0 8px 8px;
          list-style: none;
          margin: 0;
          padding: 0;
          max-height: 200px;
          overflow-y: auto;
          z-index: 100;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        [data-theme="dark"] .suggestions-list {
          background: var(--gray-100);
          border-color: var(--gray-400);
        }
        .suggestions-list li {
          padding: 12px 16px;
          cursor: pointer;
          border-bottom: 1px solid var(--gray-100);
        }
        .suggestions-list li:hover {
          background: var(--gray-50);
        }
        [data-theme="dark"] .suggestions-list li:hover {
          background: var(--gray-200);
        }
      `}</style>
    </div>
  )
}
