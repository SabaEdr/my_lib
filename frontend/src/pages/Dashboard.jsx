import { useEffect, useState } from 'react'

const BOOKS_API = 'http://127.0.0.1:8000/api/books/'
const MEMBERS_API = 'http://127.0.0.1:8000/api/members/'
const LOANS_API = 'http://127.0.0.1:8000/api/loans/'

function Dashboard() {
  const [books, setBooks] = useState([])
  const [members, setMembers] = useState([])
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [booksResponse, membersResponse, loansResponse] =
          await Promise.all([
            fetch(BOOKS_API),
            fetch(MEMBERS_API),
            fetch(LOANS_API),
          ])

        const booksData = await booksResponse.json()
        const membersData = await membersResponse.json()
        const loansData = await loansResponse.json()

        setBooks(booksData)
        setMembers(membersData)
        setLoans(loansData)
      } catch (error) {
        console.error('Error:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return <h2>Loading...</h2>
  }

  const activeLoans = loans.filter(
    loan => loan.status === 'borrowed'
  )

  const returnedLoans = loans.filter(
    loan => loan.status === 'returned'
  )

  /*
   * Overdue:
   * فعلاً چون سیستم ما due_date ندارد،
   * Loan هایی که بیشتر از 14 روز باز مانده‌اند را دیرکرد حساب می‌کنیم.
   */
  const now = new Date()

  const overdueLoans = activeLoans.filter(loan => {
    const borrowDate = new Date(loan.borrow_date)

    const diffInDays =
      (now - borrowDate) / (1000 * 60 * 60 * 24)

    return diffInDays > 14
  })

  const totalCopies = books.reduce(
    (total, book) => total + book.quantity,
    0
  )

  const borrowedCopies = books.reduce(
    (total, book) => total + book.borrowed,
    0
  )

  const availableCopies = books.reduce(
    (total, book) => total + book.available,
    0
  )

  const recentLoans = [...loans]
    .sort(
      (a, b) =>
        new Date(b.borrow_date) -
        new Date(a.borrow_date)
    )
    .slice(0, 5)

  return (
    <div>

      {/* Header */}

      <div className="page-header">

        <div>
          <h1>Dashboard</h1>

          <p>
            Welcome to Library Management System
          </p>
        </div>

      </div>


      {/* Statistics */}

      <div className="stats">

        <div className="card">
          <h3>📚 Total Books</h3>
          <p>{totalCopies}</p>
        </div>

        <div className="card">
          <h3>👥 Members</h3>
          <p>{members.length}</p>
        </div>

        <div className="card">
          <h3>🔄 Active Loans</h3>
          <p>{activeLoans.length}</p>
        </div>

        <div className="card">
          <h3>⚠️ Overdue</h3>
          <p>{overdueLoans.length}</p>
        </div>

      </div>


      {/* Inventory */}

      <div className="dashboard-section">

        <h2>📦 Inventory</h2>

        <div className="stats">

          <div className="card">
            <h3>Total Copies</h3>
            <p>{totalCopies}</p>
          </div>

          <div className="card">
            <h3>Borrowed Copies</h3>
            <p>{borrowedCopies}</p>
          </div>

          <div className="card">
            <h3>Available Copies</h3>
            <p>{availableCopies}</p>
          </div>

        </div>

      </div>


      {/* Recent Loans */}

      <div className="dashboard-section">

        <h2>🔄 Recent Loans</h2>

        {recentLoans.length === 0 ? (

          <div className="card">
            <p>No loans found.</p>
          </div>

        ) : (

          recentLoans.map(loan => {

            const isOverdue =
              loan.status === 'borrowed' &&
              (
                (now - new Date(loan.borrow_date)) /
                (1000 * 60 * 60 * 24)
              ) > 14

            return (

              <div
                className="card loan-card"
                key={loan.id}
              >

                <div className="loan-card-header">

                  <div>

                    <h3>
                      {loan.book_title}
                    </h3>

                    <p>
                      <strong>Member:</strong>{' '}
                      {loan.member_name}
                    </p>

                  </div>


                  <span
                    className={
                      isOverdue
                        ? 'status-badge overdue'
                        : loan.status === 'borrowed'
                        ? 'status-badge borrowed'
                        : 'status-badge returned'
                    }
                  >

                    {isOverdue
                      ? '⚠️ Overdue'
                      : loan.status === 'borrowed'
                      ? '🔄 Borrowed'
                      : '✓ Returned'}

                  </span>

                </div>


                <div className="loan-info">

                  <span>
                    <strong>Borrowed:</strong>{' '}
                    {new Date(
                      loan.borrow_date
                    ).toLocaleDateString()}
                  </span>

                  {loan.return_date && (

                    <span>
                      <strong>Returned:</strong>{' '}
                      {new Date(
                        loan.return_date
                      ).toLocaleDateString()}
                    </span>

                  )}

                </div>

              </div>

            )
          })

        )}

      </div>


      {/* Summary */}

      <div className="dashboard-section">

        <h2>📊 Loan Summary</h2>

        <div className="card">

          <p>
            <strong>Total Loans:</strong>{' '}
            {loans.length}
          </p>

          <p>
            <strong>Active:</strong>{' '}
            {activeLoans.length}
          </p>

          <p>
            <strong>Returned:</strong>{' '}
            {returnedLoans.length}
          </p>

          <p>
            <strong>Overdue:</strong>{' '}
            {overdueLoans.length}
          </p>

        </div>

      </div>

    </div>
  )
}

export default Dashboard