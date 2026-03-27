const API_BASE = '/api'

function getAuthHeaders() {
  const token = localStorage.getItem('token')
  return token ? { 'Authorization': `Bearer ${token}` } : {}
}

export async function getPolls() {
  const response = await fetch(`${API_BASE}/polls`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) throw new Error('Ошибка загрузки опросов')
  return response.json()
}

export async function getPoll(id) {
  const response = await fetch(`${API_BASE}/polls/${id}`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) throw new Error('Опрос не найден')
  return response.json()
}

export async function createPoll(pollData) {
  const response = await fetch(`${API_BASE}/polls`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(pollData)
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка создания опроса')
  }
  return response.json()
}

export async function deletePoll(id) {
  const response = await fetch(`${API_BASE}/polls/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  if (!response.ok) throw new Error('Ошибка удаления опроса')
  return response.json()
}

export async function togglePollActive(id, isActive) {
  const response = await fetch(`${API_BASE}/polls/${id}/toggle`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ is_active: isActive })
  })
  if (!response.ok) throw new Error('Ошибка изменения статуса опроса')
  return response.json()
}

export async function updatePoll(id, pollData) {
  const response = await fetch(`${API_BASE}/polls/${id}`, {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(pollData)
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка обновления опроса')
  }
  return response.json()
}

export async function submitVote(voteData) {
  // Если это голосование за весь опрос (есть poll_id и answers)
  if (voteData.poll_id && voteData.answers) {
    const response = await fetch(`${API_BASE}/poll-vote`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify(voteData)
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Ошибка отправки голоса' }))
      throw new Error(error.detail || 'Ошибка отправки голоса')
    }
    const text = await response.text()
    return text ? JSON.parse(text) : { success: true }
  }
  
  // Старый формат для одиночного вопроса (для совместимости)
  const response = await fetch(`${API_BASE}/vote`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(voteData)
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Ошибка отправки голоса' }))
    throw new Error(error.detail || 'Ошибка отправки голоса')
  }
  const text = await response.text()
  return text ? JSON.parse(text) : { success: true }
}

export async function getResults(questionId) {
  const response = await fetch(`${API_BASE}/results/${questionId}`)
  if (!response.ok) throw new Error('Ошибка загрузки результатов')
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

export async function getUserPollVotes(pollId) {
  const response = await fetch(`${API_BASE}/poll-votes/${pollId}`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    // Если 401 - пользователь не голосовал
    if (response.status === 401) return null
    throw new Error('Ошибка загрузки голосов')
  }
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

// Auth
export async function register(email, password, fullName = null, city = null, district = null) {
  const response = await fetch(`${API_BASE}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      email, 
      password, 
      full_name: fullName,
      role: 'user',
      city: city || null,
      district: district || null
    })
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка регистрации')
  }
  return response.json()
}

export async function login(email, password) {
  const formData = new URLSearchParams()
  formData.append('username', email)
  formData.append('password', password)
  
  const response = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка входа')
  }
  const data = await response.json()
  localStorage.setItem('token', data.access_token)
  localStorage.setItem('user', JSON.stringify(data.user))
  return data
}

export async function getCurrentUser() {
  const response = await fetch(`${API_BASE}/me`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    throw new Error('Требуется авторизация')
  }
  return response.json()
}

export function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

export function getUser() {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
}

export function isAdmin() {
  const user = getUser()
  return user?.is_admin || false
}

// Users management
export async function getUsers() {
  const response = await fetch(`${API_BASE}/users`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка загрузки пользователей')
  }
  return response.json()
}

export async function createUser(userData) {
  // Очищаем данные от undefined и "undefined"
  const cleanData = {}
  for (const [key, value] of Object.entries(userData)) {
    if (value === undefined || value === 'undefined') {
      cleanData[key] = null
    } else {
      cleanData[key] = value
    }
  }
  
  const response = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(cleanData)
  })
  
  if (!response.ok) {
    const errorText = await response.text()
    try {
      const error = JSON.parse(errorText)
      throw new Error(error.detail || 'Ошибка создания пользователя')
    } catch (e) {
      throw new Error(errorText || 'Ошибка создания пользователя')
    }
  }
  
  const text = await response.text()
  return text ? JSON.parse(text) : {}
}

export async function updateUser(userId, userData) {
  const response = await fetch(`${API_BASE}/users/${userId}`, {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(userData)
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка обновления пользователя')
  }
  return response.json()
}

// Profile management
export async function getMyProfile() {
  const response = await fetch(`${API_BASE}/users/me`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка загрузки профиля')
  }
  return response.json()
}

export async function updateMyProfile(profileData) {
  const response = await fetch(`${API_BASE}/users/me`, {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(profileData)
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка обновления профиля')
  }
  return response.json()
}

export async function deleteUser(userId) {
  const response = await fetch(`${API_BASE}/users/${userId}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Ошибка удаления пользователя')
  }
  return response.json()
}

export async function getRoles() {
  const response = await fetch(`${API_BASE}/roles`)
  if (!response.ok) throw new Error('Ошибка загрузки ролей')
  return response.json()
}

export async function getCities(q = "") {
  const params = new URLSearchParams()
  if (q) params.append('q', q)
  const response = await fetch(`${API_BASE}/cities?${params}`)
  if (!response.ok) throw new Error('Ошибка загрузки городов')
  const text = await response.text()
  return text ? JSON.parse(text) : []
}

export async function getDistricts(city, q = "") {
  const params = new URLSearchParams()
  if (q) params.append('q', q)
  const response = await fetch(`${API_BASE}/cities/${encodeURIComponent(city)}/districts?${params}`)
  if (!response.ok) throw new Error('Ошибка загрузки районов')
  return response.json()
}

// Analytics
export async function getTimelineAnalytics(params = {}) {
  const searchParams = new URLSearchParams()
  if (params.poll_id) searchParams.append('poll_id', params.poll_id)
  if (params.start_date) searchParams.append('start_date', params.start_date)
  if (params.end_date) searchParams.append('end_date', params.end_date)
  if (params.group_by) searchParams.append('group_by', params.group_by)

  const response = await fetch(`${API_BASE}/analytics/timeline?${searchParams}`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Ошибка загрузки аналитики' }))
    throw new Error(error.detail || 'Ошибка загрузки аналитики')
  }
  return response.json()
}

export async function getPollAnalytics(pollId) {
  const response = await fetch(`${API_BASE}/analytics/polls/${pollId}`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Ошибка загрузки аналитики опроса' }))
    throw new Error(error.detail || 'Ошибка загрузки аналитики опроса')
  }
  return response.json()
}

export async function getPollsForAnalytics() {
  const response = await fetch(`${API_BASE}/analytics/polls`, {
    headers: getAuthHeaders()
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Ошибка загрузки списка опросов' }))
    throw new Error(error.detail || 'Ошибка загрузки списка опросов')
  }
  return response.json()
}

