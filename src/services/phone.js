export function normalizePhone(value) {
  const phone = String(value || '').trim().replace(/[\s().-]/g, '')
  if (!/^\+?\d{8,15}$/.test(phone) || /^\+?00/.test(phone)) return ''
  const digits = phone.replace(/^\+/, '').replace(/^0/, '62')
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : ''
}
