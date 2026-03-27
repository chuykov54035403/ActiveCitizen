import { useState, useEffect, useCallback, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register, getCities, getDistricts } from '../api'

// Универсальный компонент поля с подсказками
function SuggestInput({ value, onChange, onSelect, placeholder, suggestions, onSuggestionsChange, loading, onClose, disabled }) {
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isMouseDown, setIsMouseDown] = useState(false)
  const wrapperRef = useRef(null)

  const handleInputChange = (e) => {
    onChange(e.target.value)
    if (onSuggestionsChange) onSuggestionsChange(e.target.value)
    setShowSuggestions(true)
  }

  const handleSelect = (item) => {
    onSelect(item)
    setShowSuggestions(false)
    if (onClose) onClose()
  }

  const handleFocus = () => {
    if (!disabled && suggestions.length > 0) {
      setShowSuggestions(true)
    }
  }

  const handleBlur = () => {
    // Не закрываем если кликнули на подсказку
    if (!isMouseDown) {
      setShowSuggestions(false)
    }
  }

  const handleMouseDown = () => {
    setIsMouseDown(true)
  }

  const handleMouseUp = () => {
    setIsMouseDown(false)
  }

  const shouldShow = showSuggestions && suggestions.length > 0 && !disabled

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }} onMouseDown={handleMouseDown} onMouseUp={handleMouseUp}>
      <input
        type="text"
        className="form-input"
        placeholder={placeholder}
        value={value}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        disabled={disabled}
      />
      {shouldShow && (
        <ul className="suggestions-list">
          {suggestions.map((item, i) => (
            <li key={i} onMouseDown={() => handleSelect(item)}>
              {typeof item === 'string' ? item : item.display || item.short_address || item.value}
            </li>
          ))}
          {loading && <li className="loading">Загрузка...</li>}
        </ul>
      )}
    </div>
  )
}

export default function Register() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  
  const [cityInput, setCityInput] = useState('')
  const [citySuggestions, setCitySuggestions] = useState([])
  const [cityLoading, setCityLoading] = useState(false)
  
  const [districtInput, setDistrictInput] = useState('')
  const [districtSuggestions, setDistrictSuggestions] = useState([])
  const [districtLoading, setDistrictLoading] = useState(false)
  

  
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  // Подсказки городов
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
      console.error(e)
      setCitySuggestions([])
    } finally {
      setCityLoading(false)
    }
  }, [])

  // Подсказки районов
  const searchDistricts = useCallback(async (query) => {
    if (!city) {
      setDistrictSuggestions([])
      return
    }
    // Если есть хоть какие-то символы для поиска
    const searchQuery = query || districtInput || " "
    if (searchQuery.length < 1) {
      setDistrictSuggestions([])
      return
    }
    setDistrictLoading(true)
    try {
      const cityName = city.split(' (')[0]
      const districts = await getDistricts(cityName, searchQuery)
      setDistrictSuggestions(districts)
    } catch (e) {
      console.error(e)
      setDistrictSuggestions([])
    } finally {
      setDistrictLoading(false)
    }
  }, [city, districtInput])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (cityInput) searchCities(cityInput)
    }, 300)
    return () => clearTimeout(timer)
  }, [cityInput, searchCities])

  useEffect(() => {
    const timer = setTimeout(() => {
      searchDistricts(districtInput)
    }, 300)
    return () => clearTimeout(timer)
  }, [districtInput, searchDistricts])

  function handleCitySelect(cityValue) {
    const cityStr = typeof cityValue === 'string' ? cityValue : cityValue.value
    setCity(cityStr.split(' (')[0])
    setCityInput(cityStr)
    setCitySuggestions([])
    setDistrict('')
    setDistrictInput('')
  }

  function handleDistrictSelect(districtValue) {
    const districtStr = typeof districtValue === 'string' ? districtValue : districtValue
    setDistrict(districtStr)
    setDistrictInput(districtStr)
    setDistrictSuggestions([])
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    
    if (!email || !password) {
      setError('Заполните обязательные поля')
      return
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают')
      return
    }

    if (password.length < 6) {
      setError('Пароль должен быть не менее 6 символов')
      return
    }

    if (!city) {
      setError('Выберите город')
      return
    }

    try {
      setLoading(true)
      await register(email, password, fullName || null, city, district)
      navigate('/login')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '500px', margin: '0 auto' }}>
      <h1 className="page-title">Регистрация</h1>
      <p className="page-subtitle">Создайте аккаунт гражданина</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              className="form-input"
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Имя (необязательно)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Ваше имя"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Город *</label>
            <SuggestInput
              value={cityInput}
              onChange={setCityInput}
              onSelect={handleCitySelect}
              placeholder="Начните вводить город..."
              suggestions={citySuggestions}
              onSuggestionsChange={setCityInput}
              loading={cityLoading}
              onClose={() => setCitySuggestions([])}
            />
          </div>

          {city && (
            <div className="form-group">
              <label className="form-label">Район</label>
              <SuggestInput
                value={districtInput}
                onChange={setDistrictInput}
                onSelect={handleDistrictSelect}
                placeholder="Начните вводить район..."
                suggestions={districtSuggestions}
                onSuggestionsChange={setDistrictInput}
                loading={districtLoading}
                onClose={() => setDistrictSuggestions([])}
              />
            </div>
          )}



          <div className="form-group">
            <label className="form-label">Пароль *</label>
            <input
              type="password"
              className="form-input"
              placeholder="Минимум 6 символов"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Подтверждение пароля *</label>
            <input
              type="password"
              className="form-input"
              placeholder="Повторите пароль"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-lg" 
            style={{ width: '100%', marginTop: '8px' }}
            disabled={loading}
          >
            {loading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
        </div>

        <p style={{ textAlign: 'center', marginTop: '16px' }}>
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>

      <style>{`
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
        .suggestions-list li:last-child {
          border-bottom: none;
        }
        .suggestions-list li:hover {
          background: var(--gray-50);
        }
        [data-theme="dark"] .suggestions-list li:hover {
          background: var(--gray-200);
        }
        .suggestions-list li.loading {
          color: var(--gray-500);
          font-style: italic;
        }
      `}</style>
    </div>
  )
}
