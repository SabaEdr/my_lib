import { useState } from 'react'

const LOGIN_API = 'http://127.0.0.1:8000/api/auth/login/'

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      const response = await fetch(LOGIN_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError('Username or password is incorrect.')
        return
      }

      localStorage.setItem('access', data.access)
      localStorage.setItem('refresh', data.refresh)

      onLogin()

    } catch (error) {
      console.error(error)
      setError('Could not connect to server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">

      <form
        className="login-card"
        onSubmit={handleSubmit}
      >

        <h1>📚 Library Management</h1>

        <p>Sign in to continue</p>

        {error && (
          <div className="login-error">
            {error}
          </div>
        )}

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(event) =>
            setUsername(event.target.value)
          }
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) =>
            setPassword(event.target.value)
          }
          required
        />

        <button
          type="submit"
          disabled={loading}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>

      </form>

    </div>
  )
}

export default Login