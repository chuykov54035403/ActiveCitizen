import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Home from './pages/Home'
import PollDetail from './pages/PollDetail'
import CreatePoll from './pages/CreatePoll'
import EditPoll from './pages/EditPoll'
import Admin from './pages/Admin'
import Users from './pages/Users'
import Login from './pages/Login'
import Register from './pages/Register'
import Analytics from './pages/Analytics'
import { getUser, logout, isAdmin, getMyProfile, updateMyProfile, getCities, getDistricts } from './api'

function NavLink({ to, children }) {
  const location = useLocation()
  const isActive = location.pathname === to
  return (
    <Link to={to} className={isActive ? 'active' : ''}>
      {children}
    </Link>
  )
}

function ThemeToggle({ isDark, onToggle }) {
  return (
    <button 
      className="theme-toggle" 
      onClick={onToggle}
      title={isDark ? 'Светлая тема' : 'Тёмная тема'}
    >
      {isDark ? '☀️' : '🌙'}
    </button>
  )
}

function ProfileModal({ user, onClose, onSave }) {
  const isRestrictedRole = ['district_head', 'editor', 'analyst'].includes(user?.role)
  
  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    password: '',
    city: user?.city || '',
    district: user?.district || ''
  })
  const [cities, setCities] = useState([])
  const [districts, setDistricts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Загрузка подсказок городов
  useEffect(() => {
    if (formData.city.length >= 2) {
      getCities(formData.city).then(setCities).catch(() => {})
    } else {
      setCities([])
    }
  }, [formData.city])

  // Загрузка подсказок районов
  useEffect(() => {
    if (formData.city && formData.district.length >= 2) {
      getDistricts(formData.city, formData.district).then(setDistricts).catch(() => {})
    } else {
      setDistricts([])
    }
  }, [formData.city, formData.district])

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    
    try {
      const dataToSend = {}
      if (formData.full_name) dataToSend.full_name = formData.full_name
      if (formData.password) dataToSend.password = formData.password
      
      // Город и район могут менять только обычные пользователи (не глава района, не редактор, не аналитик)
      if (!isRestrictedRole) {
        if (formData.city) dataToSend.city = formData.city
        if (formData.district) dataToSend.district = formData.district
      }
      
      const updatedUser = await updateMyProfile(dataToSend)
      onSave(updatedUser)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>Редактирование профиля</h2>
        
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input 
              type="email" 
              className="form-input"
              value={user?.email || ''} 
              disabled 
            />
            <small style={{ color: 'var(--gray-500)', fontSize: '12px', display: 'block', marginTop: '4px' }}>Email нельзя изменить</small>
          </div>
          
          <div className="form-group">
            <label className="form-label">ФИО</label>
            <input 
              type="text" 
              className="form-input"
              value={formData.full_name}
              onChange={e => setFormData({...formData, full_name: e.target.value})}
              placeholder="Ваше ФИО"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Новый пароль</label>
            <input 
              type="password" 
              className="form-input"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              placeholder="Оставьте пустым, чтобы не менять"
            />
          </div>
          
          {!isRestrictedRole && (
            <>
              <div className="form-group">
                <label className="form-label">Город</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={formData.city}
                  onChange={e => setFormData({...formData, city: e.target.value, district: ''})}
                  placeholder="Начните вводить город"
                  list="profile-cities-list"
                />
                <datalist id="profile-cities-list">
                  {cities.map(city => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>
              
              <div className="form-group">
                <label className="form-label">Район</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={formData.district}
                  onChange={e => setFormData({...formData, district: e.target.value})}
                  placeholder="Начните вводить район"
                  list="profile-districts-list"
                  disabled={!formData.city}
                />
                <datalist id="profile-districts-list">
                  {districts.map(district => (
                    <option key={district} value={district} />
                  ))}
                </datalist>
              </div>
            </>
          )}

          {isRestrictedRole && user?.city && (
            <div className="form-group">
              <label className="form-label">Город / Район</label>
              <input 
                type="text" 
                className="form-input"
                value={`${user.city}${user.district ? ', ' + user.district : ''}`}
                disabled 
              />
              <small style={{ color: 'var(--gray-500)', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                Изменение территории доступно только главному администратору
              </small>
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Header({ isDark, onThemeToggle, user, onLogout, onOpenProfile }) {
  return (
    <header className="header">
      <div className="container header-content">
        <Link to="/" className="logo">
          <div className="logo-icon">АГ</div>
          <span className="logo-text">Активный гражданин</span>
        </Link>
        <div className="header-actions">
            <nav className="nav">
            <NavLink to="/">Главная</NavLink>
            {(user?.is_admin || user?.role === 'district_head' || user?.role === 'editor' || user?.role === 'analyst') && (
              <NavLink to="/admin">Админ-панель</NavLink>
            )}
          </nav>
          <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
          {user ? (
            <div className="user-menu">
              <button 
                className="btn btn-outline btn-sm" 
                onClick={onOpenProfile}
                title="Редактировать профиль"
              >
                👤 {user.full_name || user.email}
              </button>
              <button className="btn btn-outline btn-sm" onClick={onLogout}>
                Выйти
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-outline btn-sm">Вход</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Регистрация</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-content">
        © 2026 «Активный гражданин». Платформа для проведения опросов жителей района.
      </div>
    </footer>
  )
}

function App() {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme')
    return saved === 'dark'
  })
  const [user, setUser] = useState(null)
  const [showProfileModal, setShowProfileModal] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
    localStorage.setItem('theme', isDark ? 'dark' : 'light')
  }, [isDark])

  useEffect(() => {
    const checkUser = () => {
      const savedUser = getUser()
      setUser(savedUser)
    }
    checkUser()
  }, [])

  useEffect(() => {
    const handleStorageChange = () => {
      const savedUser = getUser()
      setUser(savedUser)
    }
    
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  function handleLogout() {
    logout()
    setUser(null)
    window.location.href = '/'
  }

  function handleProfileSave(updatedUser) {
    setUser(updatedUser)
    localStorage.setItem('user', JSON.stringify(updatedUser))
  }

  function openProfileModal() {
    setShowProfileModal(true)
  }

  return (
    <Router>
      <div className="bg-shapes">
        <div className="bg-shape bg-shape-1"></div>
        <div className="bg-shape bg-shape-2"></div>
        <div className="bg-shape bg-shape-3"></div>
        <div className="bg-shape bg-shape-4"></div>
        <div className="bg-shape bg-shape-5"></div>
        <div className="bg-shape bg-shape-6"></div>
      </div>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Header 
          isDark={isDark} 
          onThemeToggle={() => setIsDark(!isDark)} 
          user={user}
          onLogout={handleLogout}
          onOpenProfile={openProfileModal}
        />
        <main className="main">
          <div className="container">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/poll/:id" element={<PollDetail />} />
              <Route path="/create" element={<CreatePoll />} />
              <Route path="/edit/:id" element={<EditPoll />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/users" element={<Users />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Routes>
          </div>
        </main>
        <Footer />
        
        {showProfileModal && user && (
          <ProfileModal 
            user={user} 
            onClose={() => setShowProfileModal(false)}
            onSave={handleProfileSave}
          />
        )}
      </div>
    </Router>
  )
}

export default App
