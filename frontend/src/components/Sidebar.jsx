import { NavLink } from 'react-router-dom'

function Sidebar() {
  return (
    <aside className="sidebar">
      <h2>📚 Library</h2>

      <nav>
        <NavLink to="/">Dashboard</NavLink>
        <NavLink to="/books">📚 Books</NavLink>
        <NavLink to="/members">👥 Members</NavLink>
        <NavLink to="/loans">🔄 Loans</NavLink>
      </nav>
    </aside>
  )
}

export default Sidebar