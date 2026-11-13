const SESSION_KEY = 'smart-last-mile-session'

export function hasSession() {
  return localStorage.getItem(SESSION_KEY) === 'active'
}

export function startSession() {
  try {
    localStorage.setItem(SESSION_KEY, 'active')
    return true
  } catch {
    return false
  }
}

export function endSession() {
  localStorage.removeItem(SESSION_KEY)
}
