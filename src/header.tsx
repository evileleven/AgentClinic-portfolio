export function Header() {
  return (
    <header>
      <nav aria-label="Main navigation">
        <a href="/">Home</a>
        <a href="/agents">Agents</a>
        <a href="/ailments">Ailments</a>
        <a href="/therapies">Therapies</a>
      </nav>
      <nav aria-label="Demo role selector" aria-describedby="demo-role-notice">
        <small id="demo-role-notice">Demo mode only — no authentication or access control is provided.</small>
        <a href="/agents">Agent</a>
        <a href="/dashboard">Staff</a>
      </nav>
    </header>
  )
}
