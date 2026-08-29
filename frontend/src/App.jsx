
import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Sidebar from './components/Sidebar'

import Dashboard from './pages/Dashboard'
import Books from './pages/Books'
import Members from './pages/Members'
import Loans from './pages/Loans'
import Login from './pages/Login'

import './App.css'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem('access')
  )

  const handleLogin = () => {
    setIsLoggedIn(true)
  }

  const handleLogout = () => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')

    setIsLoggedIn(false)
  }

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />
  }

  return (
    <BrowserRouter>

      <div className="app">

        <Sidebar />

        <main className="content">

          <div className="page-header">

            <div />

            <button onClick={handleLogout}>
              Logout
            </button>

          </div>

          <Routes>

            <Route
              path="/"
              element={<Dashboard />}
            />

            <Route
              path="/books"
              element={<Books />}
            />

            <Route
              path="/members"
              element={<Members />}
            />

            <Route
              path="/loans"
              element={<Loans />}
            />

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </main>

      </div>

    </BrowserRouter>
  )
}

export default App

