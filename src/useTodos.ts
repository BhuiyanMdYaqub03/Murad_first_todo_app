import { useCallback, useEffect, useState } from 'react'
import type { Priority, Todo } from './types'

const STORAGE_KEY = 'taskflow-todos-v1'

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function loadTodos(): Todo[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isTodo)
  } catch {
    return []
  }
}

function isTodo(x: unknown): x is Todo {
  if (!x || typeof x !== 'object') return false
  const o = x as Record<string, unknown>
  return (
    typeof o.id === 'string' &&
    typeof o.title === 'string' &&
    typeof o.completed === 'boolean' &&
    typeof o.dueDate === 'string' &&
    isPriority(o.priority) &&
    typeof o.createdAt === 'string' &&
    (o.completedAt === null || typeof o.completedAt === 'string')
  )
}

function isPriority(x: unknown): x is Priority {
  return x === 'low' || x === 'medium' || x === 'high'
}

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>(() => loadTodos())

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  const addTodo = useCallback(
    (input: { title: string; dueDate: string; priority: Priority }) => {
      const title = input.title.trim()
      if (!title) return
      const now = new Date().toISOString()
      const todo: Todo = {
        id: newId(),
        title,
        dueDate: input.dueDate,
        priority: input.priority,
        completed: false,
        createdAt: now,
        completedAt: null,
      }
      setTodos((prev) => [todo, ...prev])
    },
    [],
  )

  const toggleTodo = useCallback((id: string) => {
    setTodos((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        const completed = !t.completed
        return {
          ...t,
          completed,
          completedAt: completed ? new Date().toISOString() : null,
        }
      }),
    )
  }, [])

  const updateTodo = useCallback(
    (
      id: string,
      patch: Partial<Pick<Todo, 'title' | 'dueDate' | 'priority'>>,
    ) => {
      setTodos((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      )
    },
    [],
  )

  const deleteTodo = useCallback((id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return { todos, addTodo, toggleTodo, updateTodo, deleteTodo }
}
