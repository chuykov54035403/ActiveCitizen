import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { getUser } from '../api'
import { getTimelineAnalytics, getPollAnalytics, getPollsForAnalytics } from '../api'

function TimelineChart({ data }) {
  if (!data || data.length === 0) {
    return <p className="no-data">Нет данных для отображения</p>
  }
  
  const maxVotes = Math.max(...data.map(d => d.votes_count), 1)
  
  return (
    <div className="timeline-chart">
      {data.map((item, idx) => (
        <div key={idx} className="chart-bar-container">
          <div className="chart-bar-wrapper">
            <div 
              className="chart-bar" 
              style={{ height: `${(item.votes_count / maxVotes) * 100}%` }}
              title={`${item.votes_count} голосов`}
            />
          </div>
          <div className="chart-label">{item.period}</div>
        </div>
      ))}
    </div>
  )
}

function QuestionStats({ question, questionNumber }) {
  return (
    <div className="question-stats">
      <h4>Вопрос {questionNumber}: {question.text}</h4>
      <div className="question-meta">
        <span className={`badge badge-type-${question.type}`}>
          {question.type === 'single' ? 'Одиночный выбор' : 
           question.type === 'multiple' ? 'Множественный выбор' : 'Текстовый ответ'}
        </span>
        <span className="votes-count">{question.total_votes} голосов</span>
      </div>
      
      {question.type !== 'text' && question.options && (
        <div className="options-results">
          {question.options.map((opt, idx) => (
            <div key={opt.id || idx} className="option-result">
              <div className="option-info">
                <span className="option-text">{opt.text}</span>
                <span className="option-stats">
                  {opt.votes} голосов ({opt.percentage}%)
                </span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${opt.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      
      {question.type === 'text' && (
        <div className="text-results">
          {question.top_words && question.top_words.length > 0 && (
            <div className="top-words">
              <h5>Частые слова:</h5>
              <div className="words-cloud">
                {question.top_words.map((w, idx) => (
                  <span key={idx} className="word-tag">
                    {w.word} ({w.count})
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {question.sample_answers && question.sample_answers.length > 0 && (
            <div className="sample-answers">
              <h5>Примеры ответов ({question.answers_count} всего):</h5>
              <ul className="answers-list">
                {question.sample_answers.slice(0, 10).map((ans, idx) => (
                  <li key={idx}>{ans.text}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function Analytics() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('timeline')
  
  // Timeline state
  const [timelineData, setTimelineData] = useState(null)
  const [timelineLoading, setTimelineLoading] = useState(false)
  const [timelineError, setTimelineError] = useState(null)
  const [timelineFilters, setTimelineFilters] = useState({
    poll_id: '',
    start_date: '',
    end_date: '',
    group_by: 'day'
  })
  
  // Poll analytics state
  const [polls, setPolls] = useState([])
  const [selectedPollId, setSelectedPollId] = useState('')
  const [pollAnalytics, setPollAnalytics] = useState(null)
  const [pollLoading, setPollLoading] = useState(false)
  const [pollError, setPollError] = useState(null)
  
  useEffect(() => {
    const currentUser = getUser()
    setUser(currentUser)
    
    // Загружаем список опросов
    loadPolls()
  }, [])
  
  async function loadPolls() {
    try {
      const data = await getPollsForAnalytics()
      setPolls(data)
    } catch (err) {
      console.error('Ошибка загрузки опросов:', err)
    }
  }
  
  async function loadTimelineAnalytics() {
    setTimelineLoading(true)
    setTimelineError(null)
    try {
      const params = {}
      if (timelineFilters.poll_id) params.poll_id = timelineFilters.poll_id
      if (timelineFilters.start_date) params.start_date = timelineFilters.start_date
      if (timelineFilters.end_date) params.end_date = timelineFilters.end_date
      params.group_by = timelineFilters.group_by
      
      const data = await getTimelineAnalytics(params)
      setTimelineData(data)
    } catch (err) {
      setTimelineError(err.message)
    } finally {
      setTimelineLoading(false)
    }
  }
  
  async function loadPollAnalytics(pollId) {
    if (!pollId) {
      setPollAnalytics(null)
      return
    }
    setPollLoading(true)
    setPollError(null)
    try {
      const data = await getPollAnalytics(pollId)
      setPollAnalytics(data)
    } catch (err) {
      setPollError(err.message)
    } finally {
      setPollLoading(false)
    }
  }
  
  useEffect(() => {
    loadTimelineAnalytics()
  }, [])
  
  useEffect(() => {
    if (selectedPollId) {
      loadPollAnalytics(selectedPollId)
    }
  }, [selectedPollId])
  
  // Проверка прав доступа
  const allowedRoles = ['admin', 'district_head', 'analyst']
  if (user && !allowedRoles.includes(user.role)) {
    return (
      <div className="analytics-page">
        <h1 className="page-title">Аналитика</h1>
        <div className="access-denied">
          <p>Доступ к разделу аналитики имеют только администраторы, главы районов и аналитики.</p>
          <p>Ваша роль: <strong>{user.role === 'editor' ? 'Редактор' : 'Пользователь'}</strong></p>
        </div>
      </div>
    )
  }
  
  return (
    <div className="analytics-page">
      <h1 className="page-title">Аналитика</h1>
      <p className="page-subtitle">Статистика и анализ данных опросов</p>
      
      {/* Tabs */}
      <div className="tabs">
        <button 
          className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`}
          onClick={() => setActiveTab('timeline')}
        >
          📈 Динамика голосований
        </button>
        <button 
          className={`tab-btn ${activeTab === 'poll' ? 'active' : ''}`}
          onClick={() => setActiveTab('poll')}
        >
          📊 Результаты опроса
        </button>
      </div>
      
      {/* Timeline Tab */}
      {activeTab === 'timeline' && (
        <div className="tab-content">
          <div className="filters-card">
            <h3>Фильтры</h3>
            <div className="filters-grid">
              <div className="filter-group">
                <label>Опрос:</label>
                <select 
                  value={timelineFilters.poll_id}
                  onChange={(e) => setTimelineFilters({...timelineFilters, poll_id: e.target.value})}
                >
                  <option value="">Все опросы</option>
                  {polls.map(poll => (
                    <option key={poll.id} value={poll.id}>{poll.title}</option>
                  ))}
                </select>
              </div>
              
              <div className="filter-group">
                <label>Период с:</label>
                <input 
                  type="date"
                  value={timelineFilters.start_date}
                  onChange={(e) => setTimelineFilters({...timelineFilters, start_date: e.target.value})}
                />
              </div>
              
              <div className="filter-group">
                <label>Период по:</label>
                <input 
                  type="date"
                  value={timelineFilters.end_date}
                  onChange={(e) => setTimelineFilters({...timelineFilters, end_date: e.target.value})}
                />
              </div>
              
              <div className="filter-group">
                <label>Группировка:</label>
                <select 
                  value={timelineFilters.group_by}
                  onChange={(e) => setTimelineFilters({...timelineFilters, group_by: e.target.value})}
                >
                  <option value="hour">По часам</option>
                  <option value="day">По дням</option>
                  <option value="week">По неделям</option>
                </select>
              </div>
              
              <button 
                className="btn btn-primary apply-btn"
                onClick={loadTimelineAnalytics}
                disabled={timelineLoading}
              >
                {timelineLoading ? 'Загрузка...' : 'Применить'}
              </button>
            </div>
          </div>
          
          {timelineError && (
            <div className="alert alert-error">{timelineError}</div>
          )}
          
          {timelineData && (
            <>
              {/* Summary Stats */}
              <div className="summary-stats">
                <div className="stat-item">
                  <span className="stat-value">{timelineData.total_votes}</span>
                  <span className="stat-label">Всего голосов</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{timelineData.unique_voters}</span>
                  <span className="stat-label">Уникальных участников</span>
                </div>
                {timelineData.peak_period && (
                  <div className="stat-item highlight">
                    <span className="stat-value">{timelineData.peak_period.period}</span>
                    <span className="stat-label">Пиковый период ({timelineData.peak_period.votes_count} голосов)</span>
                  </div>
                )}
              </div>
              
              {/* Chart */}
              <div className="chart-card">
                <h3>Активность голосований</h3>
                {timelineData.timeline.length > 0 ? (
                  <TimelineChart data={timelineData.timeline} />
                ) : (
                  <p className="no-data">Нет данных за выбранный период</p>
                )}
              </div>
            </>
          )}
        </div>
      )}
      
      {/* Poll Analytics Tab */}
      {activeTab === 'poll' && (
        <div className="tab-content">
          <div className="filters-card">
            <h3>Выберите опрос</h3>
            <div className="poll-selector">
              <select 
                value={selectedPollId}
                onChange={(e) => setSelectedPollId(e.target.value)}
                className="poll-select"
              >
                <option value="">-- Выберите опрос --</option>
                {polls.map(poll => (
                  <option key={poll.id} value={poll.id}>
                    {poll.title} ({poll.participants} участников)
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          {pollError && (
            <div className="alert alert-error">{pollError}</div>
          )}
          
          {pollLoading && (
            <div className="loading">Загрузка аналитики...</div>
          )}
          
          {pollAnalytics && !pollLoading && (
            <>
              {/* Poll Summary */}
              <div className="poll-summary-card">
                <h2>{pollAnalytics.poll.title}</h2>
                {pollAnalytics.poll.description && (
                  <p className="poll-description">{pollAnalytics.poll.description}</p>
                )}
                
                {pollAnalytics.poll.city && (
                  <p className="poll-location">
                    📍 {pollAnalytics.poll.city}{pollAnalytics.poll.district ? `, ${pollAnalytics.poll.district}` : ''}
                  </p>
                )}
                
                <div className="summary-grid">
                  <div className="summary-item">
                    <span className="summary-value">{pollAnalytics.summary.total_participants}</span>
                    <span className="summary-label">Участников</span>
                  </div>
                  <div className="summary-item">
                    <span className="summary-value">{pollAnalytics.summary.total_votes}</span>
                    <span className="summary-label">Всего голосов</span>
                  </div>
                  <div className="summary-item">
                    <span className="summary-value">{pollAnalytics.summary.questions_count}</span>
                    <span className="summary-label">Вопросов</span>
                  </div>
                </div>
                
                {pollAnalytics.summary.first_vote && (
                  <div className="time-info">
                    <span>Первый голос: {new Date(pollAnalytics.summary.first_vote).toLocaleString('ru')}</span>
                    {pollAnalytics.summary.last_vote && (
                      <span> | Последний: {new Date(pollAnalytics.summary.last_vote).toLocaleString('ru')}</span>
                    )}
                  </div>
                )}
              </div>
              
              {/* Questions */}
              <div className="questions-results">
                <h3>Результаты по вопросам</h3>
                {pollAnalytics.questions.map((q, idx) => (
                  <QuestionStats key={q.id} question={q} questionNumber={idx + 1} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
      
      <style>{`
        .analytics-page {
          max-width: 1200px;
          margin: 0 auto;
        }
        
        .access-denied {
          background: var(--gray-100);
          padding: 40px;
          border-radius: 12px;
          text-align: center;
        }
        
        .tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 24px;
          border-bottom: 2px solid var(--gray-200);
          padding-bottom: 8px;
        }
        
        .tab-btn {
          padding: 12px 24px;
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 16px;
          border-radius: 8px 8px 0 0;
          transition: all 0.2s;
          color: var(--gray-600);
        }
        
        .tab-btn:hover {
          background: var(--gray-50);
        }
        
        .tab-btn.active {
          background: var(--primary);
          color: white;
        }
        
        .tab-content {
          animation: fadeIn 0.3s ease;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        .filters-card {
          background: white;
          padding: 20px;
          border-radius: 12px;
          margin-bottom: 24px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        
        [data-theme="dark"] .filters-card {
          background: var(--gray-100);
        }
        
        .filters-card h3 {
          margin: 0 0 16px 0;
        }
        
        .filters-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 16px;
          align-items: end;
        }
        
        .filter-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        
        .filter-group label {
          font-size: 13px;
          color: var(--gray-600);
        }
        
        .filter-group select,
        .filter-group input {
          padding: 10px 12px;
          border: 1px solid var(--gray-300);
          border-radius: 8px;
          font-size: 14px;
        }
        
        .apply-btn {
          align-self: end;
        }
        
        .summary-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }
        
        .stat-item {
          background: white;
          padding: 20px;
          border-radius: 12px;
          text-align: center;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        
        [data-theme="dark"] .stat-item {
          background: var(--gray-100);
        }
        
        .stat-item.highlight {
          background: linear-gradient(135deg, var(--primary) 0%, #6366f1 100%);
          color: white;
        }
        
        .stat-value {
          display: block;
          font-size: 32px;
          font-weight: 700;
          color: var(--primary);
        }
        
        .stat-item.highlight .stat-value {
          color: white;
        }
        
        .stat-label {
          font-size: 13px;
          color: var(--gray-600);
        }
        
        .stat-item.highlight .stat-label {
          color: rgba(255,255,255,0.9);
        }
        
        .chart-card {
          background: white;
          padding: 24px;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        
        [data-theme="dark"] .chart-card {
          background: var(--gray-100);
        }
        
        .chart-card h3 {
          margin: 0 0 20px 0;
        }
        
        .timeline-chart {
          display: flex;
          align-items: flex-end;
          gap: 4px;
          height: 200px;
          padding: 10px 0;
          overflow-x: auto;
        }
        
        .chart-bar-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          min-width: 50px;
          flex: 1;
        }
        
        .chart-bar-wrapper {
          height: 150px;
          width: 100%;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }
        
        .chart-bar {
          width: 70%;
          background: linear-gradient(to top, var(--primary), #6366f1);
          border-radius: 4px 4px 0 0;
          min-height: 4px;
          transition: height 0.3s ease;
        }
        
        .chart-label {
          font-size: 10px;
          color: var(--gray-500);
          margin-top: 8px;
          text-align: center;
          white-space: nowrap;
        }
        
        .no-data {
          text-align: center;
          color: var(--gray-500);
          padding: 40px;
        }
        
        .poll-selector {
          max-width: 500px;
        }
        
        .poll-select {
          width: 100%;
          padding: 12px;
          border: 1px solid var(--gray-300);
          border-radius: 8px;
          font-size: 16px;
        }
        
        .poll-summary-card {
          background: linear-gradient(135deg, var(--primary) 0%, #6366f1 100%);
          color: white;
          padding: 32px;
          border-radius: 16px;
          margin-bottom: 24px;
        }
        
        .poll-summary-card h2 {
          margin: 0 0 8px 0;
        }
        
        .poll-description {
          opacity: 0.9;
          margin-bottom: 12px;
        }
        
        .poll-location {
          opacity: 0.85;
          font-size: 14px;
          margin-bottom: 24px;
        }
        
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 16px;
        }
        
        .summary-item {
          text-align: center;
        }
        
        .summary-value {
          display: block;
          font-size: 28px;
          font-weight: 700;
        }
        
        .summary-label {
          font-size: 12px;
          opacity: 0.9;
        }
        
        .time-info {
          margin-top: 20px;
          font-size: 13px;
          opacity: 0.8;
        }
        
        .questions-results {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .questions-results h3 {
          margin-bottom: 4px;
        }
        
        .question-stats {
          background: white;
          padding: 24px;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        
        [data-theme="dark"] .question-stats {
          background: var(--gray-100);
        }
        
        .question-stats h4 {
          margin: 0 0 12px 0;
          font-size: 16px;
        }
        
        .question-meta {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 16px;
          font-size: 13px;
          color: var(--gray-600);
        }
        
        .badge-type-single { background: #dbeafe; color: #1e40af; }
        .badge-type-multiple { background: #fef3c7; color: #92400e; }
        .badge-type-text { background: #f3e8ff; color: #7c3aed; }
        
        .badge {
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 500;
        }
        
        .options-results {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .option-result {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        
        .option-info {
          display: flex;
          justify-content: space-between;
          font-size: 14px;
        }
        
        .option-text {
          font-weight: 500;
        }
        
        .option-stats {
          color: var(--gray-600);
        }
        
        .progress-bar {
          height: 8px;
          background: var(--gray-200);
          border-radius: 4px;
          overflow: hidden;
        }
        
        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, var(--primary), #6366f1);
          border-radius: 4px;
          transition: width 0.5s ease;
        }
        
        .text-results {
          padding-top: 12px;
        }
        
        .top-words h5,
        .sample-answers h5 {
          margin: 0 0 12px 0;
          font-size: 14px;
          color: var(--gray-700);
        }
        
        .words-cloud {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 20px;
        }
        
        .word-tag {
          background: var(--primary);
          color: white;
          padding: 4px 12px;
          border-radius: 16px;
          font-size: 13px;
        }
        
        .answers-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .answers-list li {
          background: var(--gray-50);
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 14px;
        }
        
        [data-theme="dark"] .answers-list li {
          background: var(--gray-200);
        }
        
        .loading {
          text-align: center;
          padding: 40px;
          color: var(--gray-500);
        }
      `}</style>
    </div>
  )
}
