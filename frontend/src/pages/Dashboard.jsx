
import { useEffect, useState } from 'react'

const BOOKS_API = 'http://127.0.0.1:8000/api/books/'
const MEMBERS_API = 'http://127.0.0.1:8000/api/members/'
const LOANS_API = 'http://127.0.0.1:8000/api/loans/'

const LOAN_PERIOD_DAYS = 14

function Dashboard() {
  const [books, setBooks] = useState([])
  const [members, setMembers] = useState([])
  const [loans, setLoans] = useState([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  // =========================================================
  // Authentication
  // =========================================================

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access')

    return {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    }
  }

  // =========================================================
  // Normalize API Response
  // =========================================================

  const getArrayData = (data, key) => {
    if (Array.isArray(data)) {
      return data
    }

    if (data && Array.isArray(data[key])) {
      return data[key]
    }

    if (data && Array.isArray(data.results)) {
      return data.results
    }

    return []
  }

  // =========================================================
  // Unauthorized
  // =========================================================

  const handleUnauthorized = () => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')

    setBooks([])
    setMembers([])
    setLoans([])

    setError(
      'Your session has expired. Please login again.'
    )
  }

  // =========================================================
  // Fetch Dashboard Data
  // =========================================================

  const fetchDashboardData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      setError('')

      const token = localStorage.getItem('access')

      if (!token) {
        setError('You are not logged in.')
        return
      }

      const headers = getAuthHeaders()

      const [
        booksResponse,
        membersResponse,
        loansResponse,
      ] = await Promise.all([
        fetch(BOOKS_API, {
          method: 'GET',
          headers,
        }),

        fetch(MEMBERS_API, {
          method: 'GET',
          headers,
        }),

        fetch(LOANS_API, {
          method: 'GET',
          headers,
        }),
      ])

      if (
        booksResponse.status === 401 ||
        membersResponse.status === 401 ||
        loansResponse.status === 401
      ) {
        handleUnauthorized()
        return
      }

      if (!booksResponse.ok) {
        throw new Error(
          `Failed to fetch books (${booksResponse.status})`
        )
      }

      if (!membersResponse.ok) {
        throw new Error(
          `Failed to fetch members (${membersResponse.status})`
        )
      }

      if (!loansResponse.ok) {
        throw new Error(
          `Failed to fetch loans (${loansResponse.status})`
        )
      }

      const booksData = await booksResponse.json()
      const membersData = await membersResponse.json()
      const loansData = await loansResponse.json()

      setBooks(
        getArrayData(
          booksData,
          'books'
        )
      )

      setMembers(
        getArrayData(
          membersData,
          'members'
        )
      )

      setLoans(
        getArrayData(
          loansData,
          'loans'
        )
      )

    } catch (error) {
      console.error(
        'Dashboard Error:',
        error
      )

      setError(
        error.message ||
        'Could not load dashboard data.'
      )

    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // =========================================================
  // Initial Load
  // =========================================================

  useEffect(() => {
    fetchDashboardData()
  }, [])

  // =========================================================
  // Due Date
  // =========================================================

  const getDueDate = (borrowDate) => {
    if (!borrowDate) {
      return null
    }

    const dueDate = new Date(borrowDate)

    dueDate.setDate(
      dueDate.getDate() +
      LOAN_PERIOD_DAYS
    )

    return dueDate
  }

  // =========================================================
  // Overdue
  // =========================================================

  const isLoanOverdue = (loan) => {
    if (!loan) {
      return false
    }

    if (loan.status !== 'borrowed') {
      return false
    }

    if (!loan.borrow_date) {
      return false
    }

    const dueDate = getDueDate(
      loan.borrow_date
    )

    return (
      dueDate &&
      new Date() > dueDate
    )
  }

  const getDaysOverdue = (loan) => {
    if (!isLoanOverdue(loan)) {
      return 0
    }

    const dueDate = getDueDate(
      loan.borrow_date
    )

    const difference =
      new Date() - dueDate

    return Math.max(
      0,
      Math.floor(
        difference /
        (1000 * 60 * 60 * 24)
      )
    )
  }

  // =========================================================
  // Statistics
  // =========================================================

  const activeLoans = loans.filter(
    loan =>
      loan.status === 'borrowed'
  )

  const returnedLoans = loans.filter(
    loan =>
      loan.status === 'returned'
  )

  const overdueLoans =
    activeLoans.filter(
      loan =>
        isLoanOverdue(loan)
    )

  // =========================================================
  // Inventory
  // =========================================================

  const totalCopies =
    books.reduce(
      (total, book) =>
        total +
        Number(
          book.quantity || 0
        ),
      0
    )

  const borrowedCopies =
    books.reduce(
      (total, book) =>
        total +
        Number(
          book.borrowed ??
          Math.max(
            Number(
              book.quantity || 0
            ) -
            Number(
              book.available ??
              book.quantity ??
              0
            ),
            0
          )
        ),
      0
    )

  const availableCopies =
    books.reduce(
      (total, book) =>
        total +
        Number(
          book.available ??
          book.quantity ??
          0
        ),
      0
    )

  // =========================================================
  // Recent Loans
  // =========================================================

  const recentLoans =
    [...loans]
      .sort(
        (a, b) =>
          new Date(
            b.borrow_date || 0
          ) -
          new Date(
            a.borrow_date || 0
          )
      )
      .slice(0, 5)

  // =========================================================
  // Loading
  // =========================================================

  if (loading) {
    return (
      <div className="card dashboard-loading">

        <div className="loading-icon">
          📚
        </div>

        <h2>
          Loading Dashboard...
        </h2>

        <p>
          Please wait while we load your
          library data.
        </p>

      </div>
    )
  }

  // =========================================================
  // Error
  // =========================================================

  if (error) {
    return (
      <div className="card dashboard-error">

        <div className="error-icon">
          ⚠️
        </div>

        <h2>
          Dashboard Error
        </h2>

        <p>
          {error}
        </p>

        <button
          onClick={() =>
            fetchDashboardData()
          }
        >
          Try Again
        </button>

      </div>
    )
  }

  // =========================================================
  // Render
  // =========================================================

  return (
    <div className="dashboard">

      {/* =====================================================
          Header
      ===================================================== */}

      <div className="page-header">

        <div>
          <h1>
            Dashboard
          </h1>

          <p>
            Welcome to Library Management System
          </p>
        </div>

        <button
          onClick={() =>
            fetchDashboardData(true)
          }
          disabled={refreshing}
        >
          {refreshing
            ? 'Refreshing...'
            : '↻ Refresh'}
        </button>

      </div>


      {/* =====================================================
          Main Statistics
      ===================================================== */}

      <div className="dashboard-stats">

        {/* Total Books */}

        <div className="dashboard-stat-card">

          <div className="dashboard-stat-icon books-icon">
            📚
          </div>

          <div className="dashboard-stat-content">

            <span>
              Total Books
            </span>

            <strong>
              {totalCopies}
            </strong>

            <small>
              Books in library
            </small>

          </div>

        </div>


        {/* Members */}

        <div className="dashboard-stat-card">

          <div className="dashboard-stat-icon members-icon">
            👥
          </div>

          <div className="dashboard-stat-content">

            <span>
              Members
            </span>

            <strong>
              {members.length}
            </strong>

            <small>
              Registered members
            </small>

          </div>

        </div>


        {/* Active Loans */}

        <div className="dashboard-stat-card">

          <div className="dashboard-stat-icon loans-icon">
            🔄
          </div>

          <div className="dashboard-stat-content">

            <span>
              Active Loans
            </span>

            <strong>
              {activeLoans.length}
            </strong>

            <small>
              Currently borrowed
            </small>

          </div>

        </div>


        {/* Overdue */}

        <div
          className={
            overdueLoans.length > 0
              ? 'dashboard-stat-card overdue-card'
              : 'dashboard-stat-card'
          }
        >

          <div className="dashboard-stat-icon overdue-icon">
            ⚠️
          </div>

          <div className="dashboard-stat-content">

            <span>
              Overdue
            </span>

            <strong>
              {overdueLoans.length}
            </strong>

            <small>
              {overdueLoans.length > 0
                ? 'Requires attention'
                : 'Everything is on time'}
            </small>

          </div>

        </div>

      </div>


      {/* =====================================================
          Inventory
      ===================================================== */}

      <div className="dashboard-section">

        <div className="section-header">

          <div>

            <h2>
              📦 Inventory
            </h2>

            <p>
              Current library inventory overview
            </p>

          </div>

        </div>


        <div className="inventory-dashboard-grid">

          <div className="inventory-dashboard-card">

            <span>
              Total Copies
            </span>

            <strong>
              {totalCopies}
            </strong>

            <small>
              All books in library
            </small>

          </div>


          <div className="inventory-dashboard-card">

            <span>
              Borrowed Copies
            </span>

            <strong>
              {borrowedCopies}
            </strong>

            <small>
              Currently on loan
            </small>

          </div>


          <div className="inventory-dashboard-card">

            <span>
              Available Copies
            </span>

            <strong>
              {availableCopies}
            </strong>

            <small>
              Ready to borrow
            </small>

          </div>

        </div>

      </div>


      {/* =====================================================
          Recent Loans
      ===================================================== */}

      <div className="dashboard-section">

        <div className="section-header">

          <div>

            <h2>
              🔄 Recent Loans
            </h2>

            <p>
              Latest borrowing activity
            </p>

          </div>

        </div>


        {recentLoans.length === 0 ? (

          <div className="empty-state">

            <div className="empty-state-icon">
              📭
            </div>

            <h3>
              No loans found
            </h3>

            <p>
              There are no borrowing records yet.
            </p>

          </div>

        ) : (

          <div className="recent-loans">

            {recentLoans.map(
              loan => {

                const overdue =
                  isLoanOverdue(loan)

                const dueDate =
                  getDueDate(
                    loan.borrow_date
                  )

                const bookTitle =
                  loan.book_title ||
                  loan.book?.title ||
                  'Unknown Book'

                const memberName =
                  loan.member_name ||
                  loan.member?.name ||
                  'Unknown Member'

                return (

                  <div
                    className={
                      overdue
                        ? 'loan-card overdue-loan'
                        : 'loan-card'
                    }
                    key={loan.id}
                  >

                    <div className="loan-card-header">

                      <div>

                        <h3>
                          {bookTitle}
                        </h3>

                        <p>
                          <strong>
                            Member:
                          </strong>{' '}
                          {memberName}
                        </p>

                      </div>


                      <span
                        className={
                          overdue
                            ? 'status-badge status-overdue'
                            : loan.status === 'borrowed'
                              ? 'status-badge status-borrowed'
                              : 'status-badge status-returned'
                        }
                      >
                        {overdue
                          ? '⚠️ Overdue'
                          : loan.status === 'borrowed'
                            ? '🔄 Borrowed'
                            : '✓ Returned'}
                      </span>

                    </div>


                    <div className="loan-info">

                      <span>
                        <strong>
                          Borrowed:
                        </strong>{' '}

                        {loan.borrow_date
                          ? new Date(
                              loan.borrow_date
                            ).toLocaleDateString()
                          : '-'}
                      </span>


                      <span>
                        <strong>
                          Due:
                        </strong>{' '}

                        {dueDate
                          ? dueDate.toLocaleDateString()
                          : '-'}
                      </span>


                      {loan.return_date && (

                        <span>
                          <strong>
                            Returned:
                          </strong>{' '}

                          {new Date(
                            loan.return_date
                          ).toLocaleDateString()}
                        </span>

                      )}

                    </div>


                    {overdue && (

                      <div className="overdue-warning">

                        ⚠️ This book is overdue

                        <small>
                          {getDaysOverdue(loan)}
                          {' '}
                          day(s) overdue
                        </small>

                      </div>

                    )}

                  </div>
                )
              }
            )}

          </div>

        )}

      </div>


      {/* =====================================================
          Loan Summary
      ===================================================== */}

      <div className="dashboard-section">

        <div className="section-header">

          <div>

            <h2>
              📊 Loan Summary
            </h2>

            <p>
              Overview of all loan activity
            </p>

          </div>

        </div>


        <div className="loan-summary">

          <div className="summary-row">

            <span>
              Total Loans
            </span>

            <strong>
              {loans.length}
            </strong>

          </div>


          <div className="summary-row">

            <span>
              Active Loans
            </span>

            <strong>
              {activeLoans.length}
            </strong>

          </div>


          <div className="summary-row">

            <span>
              Returned Loans
            </span>

            <strong>
              {returnedLoans.length}
            </strong>

          </div>


          <div className="summary-row">

            <span>
              Overdue Loans
            </span>

            <strong
              className={
                overdueLoans.length > 0
                  ? 'text-danger'
                  : ''
              }
            >
              {overdueLoans.length}
            </strong>

          </div>

        </div>

      </div>

    </div>
  )
}

export default Dashboard

