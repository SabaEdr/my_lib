
import { useEffect, useState } from 'react'

const LOANS_API = 'http://127.0.0.1:8000/api/loans/'
const BOOKS_API = 'http://127.0.0.1:8000/api/books/'
const MEMBERS_API = 'http://127.0.0.1:8000/api/members/'

const LOAN_PERIOD_DAYS = 14
const FINE_PER_DAY = 5000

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
  // Authentication
  // =========================

  const getHeaders = () => {
    const token = localStorage.getItem('access')

    return {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    }
  }

  // =========================
  // Normalize API Response
  // =========================

  const normalizeArray = (data, key) => {
    if (Array.isArray(data)) {
      return data
    }

    if (data && Array.isArray(data.results)) {
      return data.results
    }

    if (data && Array.isArray(data[key])) {
      return data[key]
    }

    return []
  }

  // =========================
  // Handle 401
  // =========================

  const checkUnauthorized = (response) => {
    if (response.status === 401) {
      localStorage.removeItem('access')
      localStorage.removeItem('refresh')

      alert(
        'Your session has expired. Please login again.'
      )

      return true
    }

    return false
  }

  // =========================
  // Fetch Loans
  // =========================

  const fetchLoans = async () => {
    try {
      const response = await fetch(
        LOANS_API,
        {
          headers: getHeaders(),
        }
      )

      if (checkUnauthorized(response)) {
        setLoans([])
        return
      }

      if (!response.ok) {
        throw new Error(
          `Failed to fetch loans (${response.status})`
        )
      }

      const data = await response.json()

      console.log('LOANS RESPONSE:', data)

      setLoans(
        normalizeArray(data, 'loans')
      )

    } catch (error) {
      console.error(
        'Fetch loans error:',
        error
      )

      setLoans([])
    }
  }

  // =========================
  // Fetch Books
  // =========================

  const fetchBooks = async () => {
    try {
      const response = await fetch(
        BOOKS_API,
        {
          headers: getHeaders(),
        }
      )

      if (checkUnauthorized(response)) {
        setBooks([])
        return
      }

      if (!response.ok) {
        throw new Error(
          `Failed to fetch books (${response.status})`
        )
      }

      const data = await response.json()

      console.log('BOOKS RESPONSE:', data)

      setBooks(
        normalizeArray(data, 'books')
      )

    } catch (error) {
      console.error(
        'Fetch books error:',
        error
      )

      setBooks([])
    }
  }

  // =========================
  // Fetch Members
  // =========================

  const fetchMembers = async () => {
    try {
      const response = await fetch(
        MEMBERS_API,
        {
          headers: getHeaders(),
        }
      )

      if (checkUnauthorized(response)) {
        setMembers([])
        return
      }

      if (!response.ok) {
        throw new Error(
          `Failed to fetch members (${response.status})`
        )
      }

      const data = await response.json()

      console.log(
        'MEMBERS RESPONSE:',
        data
      )

      setMembers(
        normalizeArray(data, 'members')
      )

    } catch (error) {
      console.error(
        'Fetch members error:',
        error
      )

      setMembers([])
    }
  }

  // =========================
  // Initial Load
  // =========================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)

      await Promise.all([
        fetchLoans(),
        fetchBooks(),
        fetchMembers(),
      ])

      setLoading(false)
    }

    loadData()
  }, [])

  // =========================
  // Form
  // =========================

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]:
        event.target.value,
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
      alert(
        'Please select a book and a member.'
      )

      return
    }

    try {
      const response = await fetch(
        LOANS_API,
        {
          method: 'POST',

          headers: {
            ...getHeaders(),
            'Content-Type':
              'application/json',
          },

          body: JSON.stringify({
            book: Number(form.book),
            member: Number(form.member),
          }),
        }
      )

      if (checkUnauthorized(response)) {
        return
      }

      const data =
        await response.json()

      if (!response.ok) {
        console.error(
          'CREATE LOAN ERROR:',
          data
        )

        if (data.book) {
          alert(
            Array.isArray(data.book)
              ? data.book[0]
              : data.book
          )
        } else if (data.detail) {
          alert(data.detail)
        } else {
          alert(
            'Error creating loan.'
          )
        }

        return
      }

      alert(
        'Book borrowed successfully.'
      )

      closeForm()

      await fetchLoans()
      await fetchBooks()

    } catch (error) {
      console.error(
        'Create loan error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================
  // Extend Book
  // =========================

  const extendBook = async (loanId) => {
    const confirmed = window.confirm(
      'Are you sure you want to extend this book for 14 more days?'
    )

    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(
        `${LOANS_API}${loanId}/extend/`,
        {
          method: 'POST',
          headers: getHeaders(),
        }
      )

      if (checkUnauthorized(response)) {
        return
      }

      const data = await response.json()

      console.log(
        'EXTEND RESPONSE:',
        data
      )

      if (!response.ok) {
        console.error(
          'EXTEND ERROR:',
          data
        )

        alert(
          data.detail ||
          'Error extending the book.'
        )

        return
      }

      alert(
        `Book extended successfully.\n\nNew Due Date: ${
          data.due_date
            ? new Date(
                data.due_date
              ).toLocaleDateString()
            : '-'
        }\nExtension Count: ${
          data.extension_count ?? 0
        }`
      )

      await fetchLoans()

    } catch (error) {
      console.error(
        'Extend book error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================
  // Return Book
  // =========================

  const returnBook = async (loanId) => {
    const confirmed =
      window.confirm(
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
          headers: getHeaders(),
        }
      )

      if (checkUnauthorized(response)) {
        return
      }

      const data =
        await response.json()

      if (!response.ok) {
        console.error(
          'RETURN ERROR:',
          data
        )

        alert(
          data.detail ||
          'Error returning book.'
        )

        return
      }

      if (
        data.fine !== undefined
      ) {
        alert(
          `Book returned successfully.\nFine: ${Number(
            data.fine
          ).toLocaleString()} تومان`
        )
      } else {
        alert(
          'Book returned successfully.'
        )
      }

      await fetchLoans()
      await fetchBooks()

    } catch (error) {
      console.error(
        'Return book error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================
  // Due Date
  // =========================

  const getDueDate = (loan) => {
    if (loan.due_date) {
      return new Date(
        loan.due_date
      )
    }

    if (!loan.borrow_date) {
      return null
    }

    const date =
      new Date(
        loan.borrow_date
      )

    date.setDate(
      date.getDate() +
      LOAN_PERIOD_DAYS
    )

    return date
  }

  // =========================
  // Overdue
  // =========================

  const isOverdue = (loan) => {
    if (
      loan.status !== 'borrowed'
    ) {
      return false
    }

    const dueDate =
      getDueDate(loan)

    if (!dueDate) {
      return false
    }

    return (
      new Date() > dueDate
    )
  }

  // =========================
  // Days Overdue
  // =========================

  const getDaysOverdue = (loan) => {
    const dueDate =
      getDueDate(loan)

    if (!dueDate) {
      return 0
    }

    const difference =
      new Date().getTime() -
      dueDate.getTime()

    return Math.max(
      0,
      Math.floor(
        difference /
          (1000 * 60 * 60 * 24)
      )
    )
  }

  // =========================
  // Fine
  // =========================

  const getFine = (loan) => {
    if (
      loan.fine !== undefined &&
      loan.fine !== null
    ) {
      return Number(
        loan.fine
      )
    }

    return (
      getDaysOverdue(loan) *
      FINE_PER_DAY
    )
  }

  // =========================
  // Filters
  // =========================

  const filteredLoans =
    Array.isArray(loans)
      ? loans.filter(
          (loan) => {

            if (
              filter === 'all'
            ) {
              return true
            }

            if (
              filter === 'borrowed'
            ) {
              return (
                loan.status ===
                'borrowed'
              )
            }

            if (
              filter === 'returned'
            ) {
              return (
                loan.status ===
                'returned'
              )
            }

            if (
              filter === 'overdue'
            ) {
              return isOverdue(
                loan
              )
            }

            return true
          }
        )
      : []

  // =========================
  // Counts
  // =========================

  const allCount =
    Array.isArray(loans)
      ? loans.length
      : 0

  const borrowedCount =
    Array.isArray(loans)
      ? loans.filter(
          loan =>
            loan.status ===
            'borrowed'
        ).length
      : 0

  const returnedCount =
    Array.isArray(loans)
      ? loans.filter(
          loan =>
            loan.status ===
            'returned'
        ).length
      : 0

  const overdueCount =
    Array.isArray(loans)
      ? loans.filter(
          loan =>
            isOverdue(loan)
        ).length
      : 0

  // =========================
  // Total Fine
  // =========================

  const totalFine =
    Array.isArray(loans)
      ? loans.reduce(
          (total, loan) => {
            return (
              total +
              getFine(loan)
            )
          },
          0
        )
      : 0

  // =========================
  // Loading
  // =========================

  if (loading) {
    return (
      <div className="card">
        <h2>
          Loading loans...
        </h2>
      </div>
    )
  }

  // =========================
  // Render
  // =========================

  return (
    <div>

      {/* Header */}

      <div className="page-header">

        <div>

          <h1>
            Loans
          </h1>

          <p>
            Manage borrowed and returned books
          </p>

        </div>

        <button
          onClick={openForm}
        >
          + Borrow Book
        </button>

      </div>


      {/* Statistics */}

      <div className="loan-stats">

        <div className="stat-card">

          <span>
            All Loans
          </span>

          <strong>
            {allCount}
          </strong>

        </div>

        <div className="stat-card">

          <span>
            Borrowed
          </span>

          <strong>
            {borrowedCount}
          </strong>

        </div>

        <div className="stat-card">

          <span>
            Returned
          </span>

          <strong>
            {returnedCount}
          </strong>

        </div>

        <div className="stat-card">

          <span>
            Overdue
          </span>

          <strong>
            {overdueCount}
          </strong>

        </div>

        <div className="stat-card">

          <span>
            Total Fine
          </span>

          <strong>
            {totalFine.toLocaleString()}
            {' '}
            تومان
          </strong>

        </div>

      </div>


      {/* Filters */}

      <div className="loan-filters">

        <button
          className={
            filter === 'all'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() =>
            setFilter('all')
          }
        >
          All ({allCount})
        </button>

        <button
          className={
            filter === 'borrowed'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() =>
            setFilter('borrowed')
          }
        >
          Borrowed ({borrowedCount})
        </button>

        <button
          className={
            filter === 'returned'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() =>
            setFilter('returned')
          }
        >
          Returned ({returnedCount})
        </button>

        <button
          className={
            filter === 'overdue'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() =>
            setFilter('overdue')
          }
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

          <h2>
            Borrow Book
          </h2>

          <label>
            Book
          </label>

          <select
            name="book"
            value={form.book}
            onChange={handleChange}
            required
          >

            <option value="">
              Select Book
            </option>

            {books.length === 0 ? (

              <option disabled>
                No available books
              </option>

            ) : (

              books
                .filter(
                  book =>
                    Number(
                      book.available ??
                      book.quantity ??
                      0
                    ) > 0
                )
                .map(
                  book => (

                    <option
                      key={book.id}
                      value={book.id}
                    >

                      {book.title}
                      {' — '}
                      {book.available ??
                        book.quantity ??
                        0}
                      {' available'}

                    </option>

                  )
                )

            )}

          </select>


          <label>
            Member
          </label>

          <select
            name="member"
            value={form.member}
            onChange={handleChange}
            required
          >

            <option value="">
              Select Member
            </option>

            {members.length === 0 ? (

              <option disabled>
                No members found
              </option>

            ) : (

              members.map(
                member => (

                  <option
                    key={member.id}
                    value={member.id}
                  >
                    {member.name}
                  </option>

                )
              )

            )}

          </select>


          <div>

            <button
              type="submit"
            >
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


      {/* Empty State */}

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

          {filteredLoans.map(
            loan => {

              const overdue =
                isOverdue(loan)

              const daysOverdue =
                getDaysOverdue(
                  loan
                )

              const fine =
                getFine(loan)

              const dueDate =
                getDueDate(loan)

              return (

                <div
                  className={
                    overdue
                      ? 'book-card overdue-loan'
                      : 'book-card'
                  }
                  key={loan.id}
                >

                  <h2>
                    {loan.book_title ||
                      loan.book?.title ||
                      'Unknown Book'}
                  </h2>


                  <p>
                    <strong>
                      Member:
                    </strong>
                    {' '}
                    {loan.member_name ||
                      loan.member?.name ||
                      'Unknown Member'}
                  </p>


                  <p>
                    <strong>
                      Borrow Date:
                    </strong>
                    {' '}
                    {loan.borrow_date
                      ? new Date(
                          loan.borrow_date
                        ).toLocaleDateString()
                      : '-'}
                  </p>


                  {/* Due Date */}

                  {dueDate && (

                    <p>
                      <strong>
                        Due Date:
                      </strong>
                      {' '}
                      {dueDate.toLocaleDateString()}
                    </p>

                  )}


                  {/* Extension Count */}

                  <p>
                    <strong>
                      Extension Count:
                    </strong>
                    {' '}
                    {loan.extension_count ?? 0}
                  </p>


                  {/* Return Date */}

                  {loan.return_date && (

                    <p>
                      <strong>
                        Return Date:
                      </strong>
                      {' '}
                      {new Date(
                        loan.return_date
                      ).toLocaleDateString()}
                    </p>

                  )}


                  {/* Status */}

                  <p>

                    <strong>
                      Status:
                    </strong>
                    {' '}

                    <span
                      className={
                        overdue
                          ? 'status-badge status-overdue'
                          : loan.status ===
                            'borrowed'
                            ? 'status-badge status-borrowed'
                            : 'status-badge status-returned'
                      }
                    >

                      {overdue
                        ? '⚠️ Overdue'
                        : loan.status ===
                          'borrowed'
                          ? '🔄 Borrowed'
                          : '✓ Returned'}

                    </span>

                  </p>


                  {/* Overdue Warning */}

                  {overdue && (

                    <div className="overdue-warning">

                      ⚠️ This book is overdue

                      <br />

                      <strong>
                        {daysOverdue}
                        {' '}
                        day(s) overdue
                      </strong>

                      <br />

                      <strong>
                        Fine:{' '}
                        {fine.toLocaleString()}
                        {' '}
                        تومان
                      </strong>

                    </div>

                  )}


                  {/* Returned Fine */}

                  {loan.status ===
                    'returned' &&
                    fine > 0 && (

                    <div className="overdue-warning">

                      💰 Fine:
                      {' '}

                      <strong>
                        {fine.toLocaleString()}
                        {' '}
                        تومان
                      </strong>

                    </div>

                  )}


                  {/* =========================
                      Action Buttons
                  ========================= */}

                  {loan.status ===
                    'borrowed' && (

                    <div
                      style={{
                        display: 'flex',
                        gap: '10px',
                        marginTop: '15px',
                        flexWrap: 'wrap'
                      }}
                    >

                      {/* Extend */}

                      {!overdue && (

                        <button
                          type="button"
                          onClick={() =>
                            extendBook(
                              loan.id
                            )
                          }
                        >
                          🔄 Extend Book (+14 days)
                        </button>

                      )}


                      {/* Return */}

                      <button
                        type="button"
                        onClick={() =>
                          returnBook(
                            loan.id
                          )
                        }
                      >
                        ↩️ Return Book
                      </button>

                    </div>

                  )}

                </div>

              )
            }
          )}

        </div>

      )}

    </div>
  )
}

export default Loans

