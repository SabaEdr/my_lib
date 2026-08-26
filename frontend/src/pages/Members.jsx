import { useEffect, useState } from 'react'

const MEMBERS_API = 'http://127.0.0.1:8000/api/members/'
const LOANS_API = 'http://127.0.0.1:8000/api/loans/'

const LOAN_PERIOD_DAYS = 14

function Members() {
  const [members, setMembers] = useState([])
  const [loans, setLoans] = useState([])

  const [loading, setLoading] = useState(true)
  const [loansLoading, setLoansLoading] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [editingMember, setEditingMember] = useState(null)

  const [selectedMember, setSelectedMember] = useState(null)

  const [search, setSearch] = useState('')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
  })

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

    } finally {
      setLoading(false)
    }
  }

  // =========================
  // Fetch Loans
  // =========================

  const fetchLoans = async () => {
    try {
      setLoansLoading(true)

      const response = await fetch(LOANS_API)

      if (!response.ok) {
        throw new Error('Failed to fetch loans')
      }

      const data = await response.json()
      setLoans(data)

    } catch (error) {
      console.error('Error:', error)

    } finally {
      setLoansLoading(false)
    }
  }

  useEffect(() => {
    fetchMembers()
    fetchLoans()
  }, [])

  // =========================
  // Due Date
  // =========================

  const getDueDate = (borrowDate) => {
    const dueDate = new Date(borrowDate)

    dueDate.setDate(
      dueDate.getDate() + LOAN_PERIOD_DAYS
    )

    return dueDate
  }

  // =========================
  // Overdue
  // =========================

  const isOverdue = (loan) => {
    if (loan.status !== 'borrowed') {
      return false
    }

    return new Date() > getDueDate(loan.borrow_date)
  }

  const getDaysOverdue = (loan) => {
    const difference =
      new Date() - getDueDate(loan.borrow_date)

    return Math.floor(
      difference / (1000 * 60 * 60 * 24)
    )
  }

  // =========================
  // Form Change
  // =========================

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    })
  }

  // =========================
  // Add Member
  // =========================

  const openAddForm = () => {
    setEditingMember(null)

    setForm({
      name: '',
      email: '',
      phone: '',
    })

    setShowForm(true)
  }

  // =========================
  // Edit Member
  // =========================

  const editMember = (member) => {
    setEditingMember(member)

    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone,
    })

    setShowForm(true)
  }

  // =========================
  // Close Form
  // =========================

  const closeForm = () => {
    setShowForm(false)
    setEditingMember(null)

    setForm({
      name: '',
      email: '',
      phone: '',
    })
  }

  // =========================
  // Add / Edit Member
  // =========================

  const handleSubmit = async (event) => {
    event.preventDefault()

    const url = editingMember
      ? `${MEMBERS_API}${editingMember.id}/`
      : MEMBERS_API

    const method = editingMember
      ? 'PUT'
      : 'POST'

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
        }),
      })

      if (!response.ok) {
        const error = await response.json()

        console.error(error)

        alert('Error saving member')
        return
      }

      closeForm()
      fetchMembers()

    } catch (error) {
      console.error('Error:', error)

      alert('Could not connect to server')
    }
  }

  // =========================
  // Delete Member
  // =========================

  const deleteMember = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this member?'
    )

    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(
        `${MEMBERS_API}${id}/`,
        {
          method: 'DELETE',
        }
      )

      if (!response.ok) {
        alert('Error deleting member')
        return
      }

      if (selectedMember?.id === id) {
        setSelectedMember(null)
      }

      fetchMembers()
      fetchLoans()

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

      await fetchLoans()

    } catch (error) {
      console.error('Error:', error)

      alert('Could not connect to server')
    }
  }

  // =========================
  // Select Member
  // =========================

  const selectMember = (member) => {
    setSelectedMember(member)
  }

  const closeMemberDetails = () => {
    setSelectedMember(null)
  }

  // =========================
  // Search Members
  // =========================

  const filteredMembers = members.filter((member) => {
    const query = search.toLowerCase().trim()

    return (
      member.name.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query) ||
      member.phone.toLowerCase().includes(query)
    )
  })

  // =========================
  // Member Statistics
  // =========================

  const getMemberLoans = (memberId) => {
    return loans.filter(
      loan =>
        Number(loan.member) === Number(memberId)
    )
  }

  const getActiveLoans = (memberId) => {
    return getMemberLoans(memberId).filter(
      loan => loan.status === 'borrowed'
    )
  }

  const getOverdueLoans = (memberId) => {
    return getMemberLoans(memberId).filter(
      loan => isOverdue(loan)
    )
  }

  // =========================
  // Selected Member Loans
  // =========================

  const memberLoans = selectedMember
    ? getMemberLoans(selectedMember.id)
        .sort((a, b) => {

          // Overdue first
          if (
            isOverdue(a) &&
            !isOverdue(b)
          ) {
            return -1
          }

          if (
            !isOverdue(a) &&
            isOverdue(b)
          ) {
            return 1
          }

          // Current loans next
          if (
            a.status === 'borrowed' &&
            b.status !== 'borrowed'
          ) {
            return -1
          }

          if (
            a.status !== 'borrowed' &&
            b.status === 'borrowed'
          ) {
            return 1
          }

          // Newest first
          return (
            new Date(b.borrow_date) -
            new Date(a.borrow_date)
          )
        })
    : []

  if (loading) {
    return <h2>Loading...</h2>
  }

  return (
    <div>

      {/* =========================
          Header
      ========================= */}

      <div className="page-header">

        <div>
          <h1>Members</h1>

          <p>
            Manage library members
          </p>
        </div>

        <button onClick={openAddForm}>
          + Add Member
        </button>

      </div>


      {/* =========================
          Search
      ========================= */}

      <div className="search-box">

        <input
          type="text"
          placeholder="🔍 Search by name, email or phone..."
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />

      </div>


      {/* =========================
          Form
      ========================= */}

      {showForm && (

        <form
          className="book-form"
          onSubmit={handleSubmit}
        >

          <h2>
            {editingMember
              ? 'Edit Member'
              : 'Add New Member'}
          </h2>


          <input
            name="name"
            placeholder="Full name"
            value={form.name}
            onChange={handleChange}
            required
          />


          <input
            type="email"
            name="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            required
          />


          <input
            name="phone"
            placeholder="Phone number"
            value={form.phone}
            onChange={handleChange}
            required
          />


          <div>

            <button type="submit">
              {editingMember
                ? 'Update Member'
                : 'Save Member'}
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


      {/* =========================
          Member Details
      ========================= */}

      {selectedMember && (

        <div className="member-details">

          <div className="page-header">

            <div>

              <h2>
                {selectedMember.name}
              </h2>

              <p>
                {selectedMember.email}
              </p>

              <p>
                {selectedMember.phone}
              </p>

            </div>

            <button
              onClick={closeMemberDetails}
            >
              Close
            </button>

          </div>


          {/* Statistics */}

          <div className="member-stats">

            <div className="member-stat-card">

              <span>📚 Total Loans</span>

              <strong>
                {getMemberLoans(
                  selectedMember.id
                ).length}
              </strong>

            </div>


            <div className="member-stat-card">

              <span>🔄 Current Loans</span>

              <strong>
                {getActiveLoans(
                  selectedMember.id
                ).length}
              </strong>

            </div>


            <div className="member-stat-card overdue-stat">

              <span>⚠️ Overdue</span>

              <strong>
                {getOverdueLoans(
                  selectedMember.id
                ).length}
              </strong>

            </div>

          </div>


          <h3>
            Loan History
          </h3>


          {loansLoading ? (

            <p>
              Loading loans...
            </p>

          ) : memberLoans.length === 0 ? (

            <div className="card">

              <p>
                This member has no loans.
              </p>

            </div>

          ) : (

            <div className="member-loans">

              {memberLoans.map((loan) => {

                const overdue = isOverdue(loan)

                const dueDate = getDueDate(
                  loan.borrow_date
                )

                return (

                  <div
                    className={
                      overdue
                        ? 'member-loan-card overdue-loan'
                        : 'member-loan-card'
                    }
                    key={loan.id}
                  >

                    <div className="loan-card-header">

                      <h3>
                        {loan.book_title}
                      </h3>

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
                          ? 'Overdue'
                          : loan.status === 'borrowed'
                            ? 'Borrowed'
                            : 'Returned'}
                      </span>

                    </div>


                    <p>
                      <strong>
                        Borrow Date:
                      </strong>{' '}

                      {new Date(
                        loan.borrow_date
                      ).toLocaleDateString()}
                    </p>


                    <p>
                      <strong>
                        Due Date:
                      </strong>{' '}

                      {dueDate.toLocaleDateString()}
                    </p>


                    {loan.return_date && (

                      <p>
                        <strong>
                          Return Date:
                        </strong>{' '}

                        {new Date(
                          loan.return_date
                        ).toLocaleDateString()}
                      </p>

                    )}


                    {overdue && (

                      <div className="overdue-warning">

                        ⚠️ This book is overdue

                        <br />

                        <small>
                          {getDaysOverdue(loan)}
                          {' '}
                          day(s) overdue
                        </small>

                      </div>

                    )}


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
      )}


      {/* =========================
          Members List
      ========================= */}

      {filteredMembers.length === 0 ? (

        <div className="card">

          <h3>
            No members found
          </h3>

          <p>
            Try another search.
          </p>

        </div>

      ) : (

        <div className="books-grid">

          {filteredMembers.map((member) => {

            const totalLoans =
              getMemberLoans(member.id).length

            const activeLoans =
              getActiveLoans(member.id).length

            const overdueLoans =
              getOverdueLoans(member.id).length

            return (

              <div
                className="book-card member-card"
                key={member.id}
                onClick={() =>
                  selectMember(member)
                }
              >

                <div className="member-card-header">

                  <div>

                    <h2>
                      {member.name}
                    </h2>

                    <p>
                      {member.email}
                    </p>

                  </div>

                  {overdueLoans > 0 && (

                    <span className="member-alert">
                      ⚠️
                    </span>

                  )}

                </div>


                <p>
                  <strong>Phone:</strong>{' '}
                  {member.phone}
                </p>


                <p>
                  <strong>Joined:</strong>{' '}

                  {new Date(
                    member.created_at
                  ).toLocaleDateString()}
                </p>


                {/* Member Statistics */}

                <div className="member-mini-stats">

                  <div>
                    <span>Total</span>
                    <strong>
                      {totalLoans}
                    </strong>
                  </div>

                  <div>
                    <span>Current</span>
                    <strong>
                      {activeLoans}
                    </strong>
                  </div>

                  <div>
                    <span>Overdue</span>
                    <strong
                      className={
                        overdueLoans > 0
                          ? 'text-danger'
                          : ''
                      }
                    >
                      {overdueLoans}
                    </strong>
                  </div>

                </div>


                <div className="member-card-actions">

                  <button
                    onClick={(event) => {
                      event.stopPropagation()
                      editMember(member)
                    }}
                  >
                    Edit
                  </button>


                  <button
                    className="delete-button"
                    onClick={(event) => {
                      event.stopPropagation()
                      deleteMember(member.id)
                    }}
                  >
                    Delete
                  </button>

                </div>

              </div>

            )
          })}

        </div>

      )}

    </div>
  )
}

export default Members