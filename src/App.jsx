import { useEffect, useState } from 'react'
import * as api from './api/todos'
import './App.css'

function todayISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function App() {
  const [todos, setTodos] = useState([])
  const [filterDate, setFilterDate] = useState('')
  const [newContent, setNewContent] = useState('')
  const [newDate, setNewDate] = useState(todayISO)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [draftContent, setDraftContent] = useState('')

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      await Promise.resolve()
      if (cancelled) return
      setError(null)
      setLoading(true)
      try {
        const list = await api.getTodos(filterDate || undefined)
        const normalized = Array.isArray(list) ? list : []
        if (cancelled) return
        setTodos(normalized)
      } catch (e) {
        if (cancelled) return
        setError(e.message || '할 일을 불러오지 못했습니다.')
        setTodos([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [filterDate])

  async function refresh() {
    setError(null)
    setLoading(true)
    try {
      const list = await api.getTodos(filterDate || undefined)
      setTodos(Array.isArray(list) ? list : [])
    } catch (e) {
      setError(e.message || '할 일을 불러오지 못했습니다.')
      setTodos([])
    } finally {
      setLoading(false)
    }
  }

  async function handleAdd(e) {
    e.preventDefault()
    const content = newContent.trim()
    if (!content) return
    setError(null)
    try {
      await api.createTodo({ content, date: newDate })
      setNewContent('')
      await refresh()
    } catch (err) {
      setError(err.message || '추가에 실패했습니다.')
    }
  }

  async function toggleComplete(todo) {
    setError(null)
    try {
      const updated = await api.updateTodo(todo._id, {
        isCompleted: !todo.isCompleted,
      })
      setTodos((prev) =>
        prev.map((t) => (t._id === updated._id ? updated : t)),
      )
    } catch (err) {
      setError(err.message || '상태 변경에 실패했습니다.')
    }
  }

  function startEdit(todo) {
    setEditingId(todo._id)
    setDraftContent(todo.content ?? '')
  }

  function cancelEdit() {
    setEditingId(null)
    setDraftContent('')
  }

  async function saveEdit(todo) {
    const content = draftContent.trim()
    if (!content) return
    setError(null)
    try {
      const updated = await api.updateTodo(todo._id, { content })
      setTodos((prev) =>
        prev.map((t) => (t._id === updated._id ? updated : t)),
      )
      cancelEdit()
    } catch (err) {
      setError(err.message || '수정에 실패했습니다.')
    }
  }

  async function changeTodoDate(todo, date) {
    setError(null)
    try {
      const updated = await api.updateTodo(todo._id, { date })
      setTodos((prev) =>
        prev.map((t) => (t._id === updated._id ? updated : t)),
      )
    } catch (err) {
      setError(err.message || '날짜 변경에 실패했습니다.')
    }
  }

  async function handleDelete(todo) {
    if (!window.confirm('이 할 일을 삭제할까요?')) return
    setError(null)
    try {
      await api.deleteTodo(todo._id)
      setTodos((prev) => prev.filter((t) => t._id !== todo._id))
    } catch (err) {
      setError(err.message || '삭제에 실패했습니다.')
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">할 일 목록</h1>
      </header>

      {error && (
        <div className="banner banner--error" role="alert">
          {error}
        </div>
      )}

      <section className="panel">
        <h2 className="panel__title">필터</h2>
        <div className="row row--filter">
          <label className="field">
            <span className="field__label">날짜 (YYYY-MM-DD)</span>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setFilterDate('')}
          >
            전체 보기
          </button>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel__title">새 할 일</h2>
        <form className="form-add" onSubmit={handleAdd}>
          <label className="field field--grow">
            <span className="field__label">내용</span>
            <input
              type="text"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="무엇을 하면 될까요?"
              autoComplete="off"
            />
          </label>
          <label className="field">
            <span className="field__label">날짜</span>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn--primary">
            추가
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">목록</h2>
          {loading && <span className="muted">불러오는 중…</span>}
        </div>

        {!loading && todos.length === 0 && (
          <p className="empty">표시할 할 일이 없습니다.</p>
        )}

        <ul className="todo-list">
          {todos.map((todo) => (
            <li
              key={todo._id}
              className={`todo-item ${todo.isCompleted ? 'todo-item--done' : ''}`}
            >
              <label className="todo-check">
                <input
                  type="checkbox"
                  checked={!!todo.isCompleted}
                  onChange={() => toggleComplete(todo)}
                  aria-label="완료 표시"
                />
              </label>

              <div className="todo-body">
                {editingId === todo._id ? (
                  <div className="todo-edit">
                    <input
                      type="text"
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      className="todo-edit__input"
                    />
                    <div className="todo-edit__actions">
                      <button
                        type="button"
                        className="btn btn--sm btn--primary"
                        onClick={() => saveEdit(todo)}
                      >
                        저장
                      </button>
                      <button
                        type="button"
                        className="btn btn--sm btn--ghost"
                        onClick={cancelEdit}
                      >
                        취소
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="todo-content">{todo.content}</p>
                )}

                <div className="todo-meta">
                  <label className="field field--inline">
                    <span className="field__label sr-only">할 일 날짜</span>
                    <input
                      type="date"
                      value={todo.date ? String(todo.date).slice(0, 10) : ''}
                      onChange={(e) => changeTodoDate(todo, e.target.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="todo-actions">
                {editingId !== todo._id && (
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    onClick={() => startEdit(todo)}
                  >
                    수정
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--sm btn--danger"
                  onClick={() => handleDelete(todo)}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
