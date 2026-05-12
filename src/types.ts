export type Priority = 'low' | 'medium' | 'high'

export type Todo = {
  id: string
  title: string
  completed: boolean
  dueDate: string
  priority: Priority
  createdAt: string
  completedAt: string | null
}

export type StatusFilter = 'all' | 'completed' | 'pending'
export type PriorityFilter = 'all' | Priority
