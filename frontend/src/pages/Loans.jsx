import { useEffect, useState } from 'react'

const LOANS_API = 'http://127.0.0.1:8000/api/loans/'
const BOOKS_API = 'http://127.0.0.1:8000/api/books/'
const MEMBERS_API = 'http://127.0.0.1:8000/api/members/'

function Loans() {
  const [loans, setLoans] = useState([])
  const [books, setBooks] = useState([])
  const [members, setMembers] = useState([])

  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState('all')

  const [form, setForm] = useState({
    book: '',
    member: '',
  })

  // =========================
  // Fetch Loans
  // =========================

  const fetchLoans = async () => {
    try {
      const response = await fetch(LOANS_API)

      if (!response.ok) {
        throw new Error('Failed to fetch loans')
      }

      const data = await response.json()
      setLoans(data)

    } catch (error) {
      console.error('Error:', error)

    } finally {
      setLoading(false)
    }
  }

  // =========================
  // Fetch Books
  // =========================

  const fetchBooks = async () => {
    try {
      const response = await fetch(BOOKS_API)

      if (!response.ok) {
        throw new Error('Failed to fetch books')
      }

      const data = await response.json()
      setBooks(data)

    } catch (error) {
      console.error('Error:', error)
    }
  }

  // =========================
  // Fetch Members
  // =========================

  const fetchMembers = async () => {
    try {
      const response = await fetch(MEMBERS_API)

      if (!response.ok) {
        throw new Error('Failed to fetch members')
      }

      const data = await response.json()
      setMembers(data)

    } catch (error) {
      console.error('Error:', error)
    }
  }

  useEffect(() => {
    fetchLoans()
    fetchBooks()
    fetchMembers()
  }, [])

  // =========================
  // Form
  // =========================

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    })
  }

  const openForm = () => {
    setForm({
      book: '',
      member: '',
    })

    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)

    setForm({
      book: '',
      member: '',
    })
  }

  // =========================
  // Create Loan
  // =========================

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.book || !form.member) {
      alert('Please select a book and a member')
      return
    }

    try {
      const response = await fetch(LOANS_API, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          book: Number(form.book),
          member: Number(form.member),
        }),
      })

      if (!response.ok) {
        const error = await response.json()

        console.error(error)

        if (error.book) {
          alert(error.book[0])
        } else {
          alert('Error creating loan')
        }

        return
      }

      closeForm()

      fetchLoans()
      fetchBooks()

    } catch (error) {
      console.error('Error:', error)

      alert('Could not connect to server')
    }
  }

  // =========================
  // Return Book
  // =========================

  const returnBook = async (loanId) => {
    const confirmed = window.confirm(
      'Are you sure you want to return this book?'
    )

    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(
        `${LOANS_API}${loanId}/return_book/`,
        {
          method: 'POST',
        }
      )

      if (!response.ok) {
        const error = await response.json()

        console.error(error)

        alert('Error returning book')
        return
      }

      fetchLoans()
      fetchBooks()

    } catch (error) {
      console.error('Error:', error)

      alert('Could not connect to server')
    }
  }

  // =========================
  // Overdue
  // =========================

  const isOverdue = (loan) => {
    if (loan.status !== 'borrowed') {
      return false
    }

    if (!loan.due_date) {
      return false
    }

    return new Date() > new Date(loan.due_date)
  }

  const getDaysOverdue = (loan) => {
    if (!loan.due_date) {
      return 0
    }

    const today = new Date()
    const dueDate = new Date(loan.due_date)

    const difference =
      today.getTime() - dueDate.getTime()

    return Math.max(
      0,
      Math.floor(
        difference / (1000 * 60 * 60 * 24)
      )
    )
  }

  // =========================
  // Filter Loans
  // =========================

  const filteredLoans = loans.filter((loan) => {

    if (filter === 'all') {
      return true
    }

    if (filter === 'borrowed') {
      return loan.status === 'borrowed'
    }

    if (filter === 'returned') {
      return loan.status === 'returned'
    }

    if (filter === 'overdue') {
      return isOverdue(loan)
    }

    return true
  })

  // =========================
  // Filter Counts
  // =========================

  const allCount = loans.length

  const borrowedCount = loans.filter(
    loan => loan.status === 'borrowed'
  ).length

  const returnedCount = loans.filter(
    loan => loan.status === 'returned'
  ).length

  const overdueCount = loans.filter(
    loan => isOverdue(loan)
  ).length

  // =========================
  // Loading
  // =========================

  if (loading) {
    return <h2>Loading...</h2>
  }

  return (
    <div>

      {/* Header */}

      <div className="page-header">

        <div>
          <h1>Loans</h1>

          <p>
            Manage borrowed and returned books
          </p>
        </div>

        <button onClick={openForm}>
          + Borrow Book
        </button>

      </div>


      {/* Filters */}

      <div className="loan-filters">

        <button
          className={
            filter === 'all'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() => setFilter('all')}
        >
          All ({allCount})
        </button>

        <button
          className={
            filter === 'borrowed'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() => setFilter('borrowed')}
        >
          Borrowed ({borrowedCount})
        </button>

        <button
          className={
            filter === 'returned'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() => setFilter('returned')}
        >
          Returned ({returnedCount})
        </button>

        <button
          className={
            filter === 'overdue'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() => setFilter('overdue')}
        >
          ⚠️ Overdue ({overdueCount})
        </button>

      </div>


      {/* Borrow Form */}

      {showForm && (
        <form
          className="book-form"
          onSubmit={handleSubmit}
        >

          <h2>Borrow Book</h2>

          <select
            name="book"
            value={form.book}
            onChange={handleChange}
            required
          >

            <option value="">
              Select Book
            </option>

            {books
              .filter(book => book.available > 0)
              .map(book => (
                <option
                  key={book.id}
                  value={book.id}
                >
                  {book.title} — {book.available} available
                </option>
              ))}

          </select>


          <select
            name="member"
            value={form.member}
            onChange={handleChange}
            required
          >

            <option value="">
              Select Member
            </option>

            {members.map(member => (
              <option
                key={member.id}
                value={member.id}
              >
                {member.name}
              </option>
            ))}

          </select>


          <div>

            <button type="submit">
              Borrow
            </button>

            <button
              type="button"
              onClick={closeForm}
            >
              Cancel
            </button>

          </div>

        </form>
      )}


      {/* Loan List */}

      {filteredLoans.length === 0 ? (

        <div className="card">

          <h3>
            No loans found
          </h3>

          <p>
            There are no loans in this category.
          </p>

        </div>

      ) : (

        <div className="books-grid">

          {filteredLoans.map(loan => {

            const overdue = isOverdue(loan)

            return (

              <div
                className="book-card"
                key={loan.id}
              >

                <h2>
                  {loan.book_title}
                </h2>


                <p>
                  <strong>Member:</strong>{' '}
                  {loan.member_name}
                </p>


                <p>
                  <strong>Borrow Date:</strong>{' '}

                  {new Date(
                    loan.borrow_date
                  ).toLocaleDateString()}
                </p>


                {/* Due Date */}

                {loan.due_date && (

                  <p>
                    <strong>Due Date:</strong>{' '}

                    {new Date(
                      loan.due_date
                    ).toLocaleDateString()}
                  </p>

                )}


                {/* Return Date */}

                {loan.return_date && (

                  <p>
                    <strong>Return Date:</strong>{' '}

                    {new Date(
                      loan.return_date
                    ).toLocaleDateString()}
                  </p>

                )}


                {/* Status */}

                <p>
                  <strong>Status:</strong>{' '}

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
                </p>


                {/* Overdue Warning */}

                {overdue && (

                  <div className="overdue-warning">

                    ⚠️ This book is overdue

                    <br />

                    <small>
                      {getDaysOverdue(loan)} day(s) overdue
                    </small>

                  </div>

                )}


                {/* Return */}

                {loan.status === 'borrowed' && (

                  <button
                    onClick={() =>
                      returnBook(loan.id)
                    }
                  >
                    Return Book
                  </button>

                )}

              </div>

            )
          })}

        </div>

      )}

    </div>
  )
}

export default Loans