export function redactSecrets(text, secrets = []) {
  let result = String(text ?? '')
  for (const secret of secrets) {
    if (!secret) continue
    result = result.split(String(secret)).join('<hidden>')
  }
  return result
}
