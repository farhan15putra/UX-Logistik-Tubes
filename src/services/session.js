const SESSION_KEY = 'smart-last-mile-session'

export function hasSession() {
  try { return localStorage.getItem(SESSION_KEY) === 'active' } catch { return false }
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
  try { localStorage.removeItem(SESSION_KEY) } catch { /* Session stays local to this tab if storage is blocked. */ }
}
