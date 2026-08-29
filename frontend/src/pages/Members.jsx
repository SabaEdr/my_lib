import { useEffect, useMemo, useState } from 'react'

const MEMBERS_API = 'http://127.0.0.1:8000/api/members/'
const LOANS_API = 'http://127.0.0.1:8000/api/loans/'

const LOAN_PERIOD_DAYS = 14

function Members() {
  // =========================================================
  // State
  // =========================================================

  const [members, setMembers] = useState([])
  const [loans, setLoans] = useState([])

  const [loading, setLoading] = useState(true)
  const [loansLoading, setLoansLoading] = useState(false)

  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingMember, setEditingMember] = useState(null)

  const [selectedMember, setSelectedMember] = useState(null)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
  })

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

    if (data && Array.isArray(data.results)) {
      return data.results
    }

    if (data && Array.isArray(data[key])) {
      return data[key]
    }

    return []
  }

  // =========================================================
  // Unauthorized
  // =========================================================

  const handleUnauthorized = () => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')

    setError(
      'Your session has expired. Please login again.'
    )
  }

  // =========================================================
  // Fetch Members
  // =========================================================

  const fetchMembers = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('access')

      if (!token) {
        throw new Error('You are not logged in.')
      }

      const response = await fetch(
        MEMBERS_API,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      )

      if (response.status === 401) {
        handleUnauthorized()
        setMembers([])
        return
      }

      if (!response.ok) {
        const errorText = await response.text()

        console.error(
          'Members API Error:',
          errorText
        )

        throw new Error(
          `Failed to fetch members (${response.status})`
        )
      }

      const data = await response.json()

      console.log(
        'Members API Response:',
        data
      )

      setMembers(
        getArrayData(data, 'members')
      )

    } catch (error) {
      console.error(
        'Fetch Members Error:',
        error
      )

      setMembers([])

      setError(
        error.message ||
        'Could not load members.'
      )

    } finally {
      setLoading(false)
    }
  }

  // =========================================================
  // Fetch Loans
  // =========================================================

  const fetchLoans = async () => {
    try {
      setLoansLoading(true)

      const token = localStorage.getItem('access')

      if (!token) {
        setLoans([])
        return
      }

      const response = await fetch(
        LOANS_API,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      )

      if (response.status === 401) {
        handleUnauthorized()
        setLoans([])
        return
      }

      if (!response.ok) {
        const errorText = await response.text()

        console.error(
          'Loans API Error:',
          errorText
        )

        throw new Error(
          `Failed to fetch loans (${response.status})`
        )
      }

      const data = await response.json()

      console.log(
        'Loans API Response:',
        data
      )

      setLoans(
        getArrayData(data, 'loans')
      )

    } catch (error) {
      console.error(
        'Fetch Loans Error:',
        error
      )

      setLoans([])

    } finally {
      setLoansLoading(false)
    }
  }

  // =========================================================
  // Initial Load
  // =========================================================

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([
        fetchMembers(),
        fetchLoans(),
      ])
    }

    loadData()
  }, [])

  // =========================================================
  // Due Date
  // =========================================================

  const getDueDate = (loan) => {
    if (!loan) {
      return null
    }

    // اگر Backend due_date دارد
    if (loan.due_date) {
      return new Date(loan.due_date)
    }

    // در غیر این صورت از borrow_date استفاده کن
    if (!loan.borrow_date) {
      return null
    }

    const date = new Date(
      loan.borrow_date
    )

    date.setDate(
      date.getDate() +
      LOAN_PERIOD_DAYS
    )

    return date
  }

  // =========================================================
  // Overdue
  // =========================================================

  const isOverdue = (loan) => {
    if (!loan) {
      return false
    }

    if (loan.status !== 'borrowed') {
      return false
    }

    const dueDate = getDueDate(loan)

    if (!dueDate) {
      return false
    }

    return new Date() > dueDate
  }

  // =========================================================
  // Days Overdue
  // =========================================================

  const getDaysOverdue = (loan) => {
    const dueDate = getDueDate(loan)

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

  // =========================================================
  // Get Loan Member ID
  // =========================================================

  const getLoanMemberId = (loan) => {
    if (!loan) {
      return null
    }

    if (
      loan.member !== undefined &&
      loan.member !== null
    ) {
      if (
        typeof loan.member === 'object'
      ) {
        return loan.member.id
      }

      return loan.member
    }

    if (
      loan.member_id !== undefined &&
      loan.member_id !== null
    ) {
      return loan.member_id
    }

    return null
  }

  // =========================================================
  // Get Member Loans
  // =========================================================

  const getMemberLoans = (memberId) => {
    return loans.filter(
      (loan) =>
        Number(
          getLoanMemberId(loan)
        ) === Number(memberId)
    )
  }

  // =========================================================
  // Active Loans
  // =========================================================

  const getActiveLoans = (memberId) => {
    return getMemberLoans(
      memberId
    ).filter(
      (loan) =>
        loan.status === 'borrowed'
    )
  }

  // =========================================================
  // Overdue Loans
  // =========================================================

  const getOverdueLoans = (memberId) => {
    return getMemberLoans(
      memberId
    ).filter(
      (loan) =>
        isOverdue(loan)
    )
  }

  // =========================================================
  // Form Change
  // =========================================================

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target

    setForm(
      (previousForm) => ({
        ...previousForm,
        [name]: value,
      })
    )
  }

  // =========================================================
  // Reset Form
  // =========================================================

  const resetForm = () => {
    setForm({
      name: '',
      email: '',
      phone: '',
    })

    setEditingMember(null)
  }

  // =========================================================
  // Open Add Form
  // =========================================================

  const openAddForm = () => {
    resetForm()
    setShowForm(true)
  }

  // =========================================================
  // Edit Member
  // =========================================================

  const editMember = (member) => {
    setEditingMember(member)

    setForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
    })

    setShowForm(true)
  }

  // =========================================================
  // Close Form
  // =========================================================

  const closeForm = () => {
    setShowForm(false)
    resetForm()
  }

  // =========================================================
  // Save Member
  // =========================================================

  const handleSubmit = async (event) => {
    event.preventDefault()

    const token =
      localStorage.getItem('access')

    if (!token) {
      alert(
        'You are not logged in.'
      )

      return
    }

    if (!form.name.trim()) {
      alert(
        'Please enter member name.'
      )

      return
    }

    if (!form.email.trim()) {
      alert(
        'Please enter member email.'
      )

      return
    }

    if (!form.phone.trim()) {
      alert(
        'Please enter member phone.'
      )

      return
    }

    const url = editingMember
      ? `${MEMBERS_API}${editingMember.id}/`
      : MEMBERS_API

    const method = editingMember
      ? 'PUT'
      : 'POST'

    try {
      const response = await fetch(
        url,
        {
          method,

          headers: {
            ...getAuthHeaders(),
            'Content-Type':
              'application/json',
          },

          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
          }),
        }
      )

      // 401
      if (response.status === 401) {
        handleUnauthorized()

        alert(
          'Your session has expired. Please login again.'
        )

        return
      }

      // 403
      if (response.status === 403) {
        alert(
          'You do not have permission to perform this action.'
        )

        return
      }

      // Other errors
      if (!response.ok) {
        let errorData = null

        try {
          errorData =
            await response.json()
        } catch {
          // response is not JSON
        }

        console.error(
          'Save Member Error:',
          errorData
        )

        let message =
          `Error saving member (${response.status})`

        if (
          errorData?.email
        ) {
          message =
            Array.isArray(
              errorData.email
            )
              ? errorData.email[0]
              : errorData.email
        }

        if (
          errorData?.detail
        ) {
          message =
            errorData.detail
        }

        alert(message)

        return
      }

      alert(
        editingMember
          ? 'Member updated successfully.'
          : 'Member added successfully.'
      )

      closeForm()

      await fetchMembers()

    } catch (error) {
      console.error(
        'Save Member Error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================================================
  // Delete Member
  // =========================================================

  const deleteMember = async (id) => {
    const confirmed =
      window.confirm(
        'Are you sure you want to delete this member?'
      )

    if (!confirmed) {
      return
    }

    const token =
      localStorage.getItem('access')

    if (!token) {
      alert(
        'You are not logged in.'
      )

      return
    }

    try {
      const response = await fetch(
        `${MEMBERS_API}${id}/`,
        {
          method: 'DELETE',

          headers:
            getAuthHeaders(),
        }
      )

      // 401
      if (response.status === 401) {
        handleUnauthorized()

        alert(
          'Your session has expired. Please login again.'
        )

        return
      }

      // 403
      if (response.status === 403) {
        alert(
          'You do not have permission to delete members.'
        )

        return
      }

      // Other errors
      if (!response.ok) {
        const errorText =
          await response.text()

        console.error(
          'Delete Member Error:',
          errorText
        )

        alert(
          `Error deleting member (${response.status})`
        )

        return
      }

      alert(
        'Member deleted successfully.'
      )

      if (
        selectedMember?.id === id
      ) {
        setSelectedMember(null)
      }

      await fetchMembers()
      await fetchLoans()

    } catch (error) {
      console.error(
        'Delete Member Error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================================================
  // Return Book
  // =========================================================

  const returnBook = async (loanId) => {
    const confirmed =
      window.confirm(
        'Are you sure you want to return this book?'
      )

    if (!confirmed) {
      return
    }

    const token =
      localStorage.getItem('access')

    if (!token) {
      alert(
        'You are not logged in.'
      )

      return
    }

    try {
      const response = await fetch(
        `${LOANS_API}${loanId}/return_book/`,
        {
          method: 'POST',

          headers:
            getAuthHeaders(),
        }
      )

      // 401
      if (response.status === 401) {
        handleUnauthorized()

        alert(
          'Your session has expired. Please login again.'
        )

        return
      }

      // 403
      if (response.status === 403) {
        alert(
          'You do not have permission to return this book.'
        )

        return
      }

      let data = null

      try {
        data =
          await response.json()
      } catch {
        // empty response
      }

      if (!response.ok) {
        console.error(
          'Return Book Error:',
          data
        )

        alert(
          data?.detail ||
          `Error returning book (${response.status})`
        )

        return
      }

      if (
        data?.fine !== undefined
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

    } catch (error) {
      console.error(
        'Return Book Error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================================================
  // Select Member
  // =========================================================

  const selectMember = (member) => {
    setSelectedMember(member)
  }

  // =========================================================
  // Close Member Details
  // =========================================================

  const closeMemberDetails = () => {
    setSelectedMember(null)
  }

  // =========================================================
  // Search + Filter
  // =========================================================

  const filteredMembers = useMemo(() => {
    const query =
      search
        .toLowerCase()
        .trim()

    return members.filter(
      (member) => {
        const name =
          String(
            member.name || ''
          ).toLowerCase()

        const email =
          String(
            member.email || ''
          ).toLowerCase()

        const phone =
          String(
            member.phone || ''
          ).toLowerCase()

        const matchesSearch =
          !query ||
          name.includes(query) ||
          email.includes(query) ||
          phone.includes(query)

        const overdueCount =
          getOverdueLoans(
            member.id
          ).length

        const matchesFilter =
          filter === 'all'
            ? true
            : filter === 'overdue'
              ? overdueCount > 0
              : overdueCount === 0

        return (
          matchesSearch &&
          matchesFilter
        )
      }
    )
  }, [
    members,
    loans,
    search,
    filter,
  ])

  // =========================================================
  // Counts
  // =========================================================

  const totalMembers =
    members.length

  const membersWithOverdue =
    members.filter(
      (member) =>
        getOverdueLoans(
          member.id
        ).length > 0
    ).length

  const membersWithoutOverdue =
    totalMembers -
    membersWithOverdue

  // =========================================================
  // Selected Member Loans
  // =========================================================

  const memberLoans = selectedMember
    ? [
        ...getMemberLoans(
          selectedMember.id
        ),
      ].sort(
        (a, b) => {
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

          // Borrowed before returned
          if (
            a.status ===
              'borrowed' &&
            b.status !==
              'borrowed'
          ) {
            return -1
          }

          if (
            a.status !==
              'borrowed' &&
            b.status ===
              'borrowed'
          ) {
            return 1
          }

          // Newest first
          return (
            new Date(
              b.borrow_date || 0
            ) -
            new Date(
              a.borrow_date || 0
            )
          )
        }
      )
    : []

  // =========================================================
  // Loading
  // =========================================================

  if (loading) {
    return (
      <div className="card">
        <h2>
          Loading members...
        </h2>

        <p>
          Please wait while members are loaded.
        </p>
      </div>
    )
  }

  // =========================================================
  // Error
  // =========================================================

  if (error) {
    return (
      <div className="card">

        <h2>
          ⚠️ Members Error
        </h2>

        <p>
          {error}
        </p>

        <button
          onClick={() => {
            fetchMembers()
            fetchLoans()
          }}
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
    <div>

      {/* =====================================================
          Header
      ===================================================== */}

      <div className="page-header">

        <div>

          <h1>
            Members
          </h1>

          <p>
            Manage library members and their loan history
          </p>

        </div>

        <button
          onClick={openAddForm}
        >
          + Add Member
        </button>

      </div>


      {/* =====================================================
          Member Statistics
      ===================================================== */}

      <div className="stats">

        <div className="card">

          <h3>
            Total Members
          </h3>

          <p>
            {totalMembers}
          </p>

        </div>


        <div className="card">

          <h3>
            With Overdue
          </h3>

          <p className="text-danger">
            {membersWithOverdue}
          </p>

        </div>


        <div className="card">

          <h3>
            No Overdue
          </h3>

          <p>
            {membersWithoutOverdue}
          </p>

        </div>


        <div className="card">

          <h3>
            Search Results
          </h3>

          <p>
            {filteredMembers.length}
          </p>

        </div>

      </div>


      {/* =====================================================
          Search
      ===================================================== */}

      <div
        className="search-box"
        style={{
          marginTop: '30px',
        }}
      >

        <input
          type="text"
          placeholder="🔍 Search by name, email or phone..."
          value={search}
          onChange={(event) =>
            setSearch(
              event.target.value
            )
          }
        />

      </div>


      {/* =====================================================
          Filters
      ===================================================== */}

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
          All ({totalMembers})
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
          ⚠️ With Overdue ({membersWithOverdue})
        </button>


        <button
          className={
            filter === 'no-overdue'
              ? 'filter-button active'
              : 'filter-button'
          }
          onClick={() =>
            setFilter('no-overdue')
          }
        >
          ✓ No Overdue ({membersWithoutOverdue})
        </button>

      </div>


      {/* =====================================================
          Result Count
      ===================================================== */}

      <p className="results-count">

        Showing{' '}
        {filteredMembers.length}{' '}
        of{' '}
        {totalMembers}{' '}
        members

      </p>


      {/* =====================================================
          Add / Edit Form
      ===================================================== */}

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


          <label>
            Full Name
          </label>

          <input
            name="name"
            placeholder="Enter full name"
            value={form.name}
            onChange={handleChange}
            required
          />


          <label>
            Email
          </label>

          <input
            type="email"
            name="email"
            placeholder="Enter email address"
            value={form.email}
            onChange={handleChange}
            required
          />


          <label>
            Phone
          </label>

          <input
            name="phone"
            placeholder="Enter phone number"
            value={form.phone}
            onChange={handleChange}
            required
          />


          <div>

            <button
              type="submit"
            >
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


      {/* =====================================================
          Selected Member Details
      ===================================================== */}

      {selectedMember && (

        <div className="member-details">

          <div className="page-header">

            <div>

              <h2>
                {selectedMember.name}
              </h2>

              <p>
                📧 {selectedMember.email}
              </p>

              <p>
                📱 {selectedMember.phone || '-'}
              </p>

            </div>


            <button
              onClick={
                closeMemberDetails
              }
            >
              Close
            </button>

          </div>


          {/* Member Statistics */}

          <div className="member-stats">

            <div className="member-stat-card">

              <span>
                📚 Total Loans
              </span>

              <strong>
                {getMemberLoans(
                  selectedMember.id
                ).length}
              </strong>

            </div>


            <div className="member-stat-card">

              <span>
                🔄 Current Loans
              </span>

              <strong>
                {getActiveLoans(
                  selectedMember.id
                ).length}
              </strong>

            </div>


            <div className="member-stat-card overdue-stat">

              <span>
                ⚠️ Overdue
              </span>

              <strong>
                {getOverdueLoans(
                  selectedMember.id
                ).length}
              </strong>

            </div>

          </div>


          {/* Loan History */}

          <h3>
            Loan History
          </h3>


          {loansLoading ? (

            <p>
              Loading loans...
            </p>

          ) : memberLoans.length === 0 ? (

            <div className="card">

              <h3>
                No Loans
              </h3>

              <p>
                This member has no loan history.
              </p>

            </div>

          ) : (

            <div className="member-loans">

              {memberLoans.map(
                (loan) => {

                  const overdue =
                    isOverdue(loan)

                  const dueDate =
                    getDueDate(loan)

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

                        <div>

                          <h3>
                            {loan.book_title ||
                              loan.book?.title ||
                              'Unknown Book'}
                          </h3>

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


                      {/* Borrow Date */}

                      {loan.borrow_date && (

                        <p>

                          <strong>
                            Borrow Date:
                          </strong>{' '}

                          {new Date(
                            loan.borrow_date
                          ).toLocaleDateString()}

                        </p>

                      )}


                      {/* Due Date */}

                      {dueDate && (

                        <p>

                          <strong>
                            Due Date:
                          </strong>{' '}

                          {dueDate.toLocaleDateString()}

                        </p>

                      )}


                      {/* Return Date */}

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


                      {/* Overdue Warning */}

                      {overdue && (

                        <div className="overdue-warning">

                          ⚠️ This book is overdue

                          <br />

                          <small>

                            {getDaysOverdue(
                              loan
                            )}

                            {' '}
                            day(s) overdue

                          </small>

                        </div>

                      )}


                      {/* Return Button */}

                      {loan.status ===
                        'borrowed' && (

                        <button
                          onClick={() =>
                            returnBook(
                              loan.id
                            )
                          }
                        >
                          Return Book
                        </button>

                      )}

                    </div>

                  )
                }
              )}

            </div>

          )}

        </div>

      )}


      {/* =====================================================
          Members List
      ===================================================== */}

      {filteredMembers.length === 0 ? (

        <div className="card">

          <h3>
            No members found
          </h3>

          <p>

            {search
              ? 'Try changing your search.'
              : filter === 'overdue'
                ? 'There are no members with overdue books.'
                : filter === 'no-overdue'
                  ? 'All members currently have overdue books.'
                  : 'Add your first member to get started.'}

          </p>

        </div>

      ) : (

        <div className="books-grid">

          {filteredMembers.map(
            (member) => {

              const totalLoans =
                getMemberLoans(
                  member.id
                ).length

              const activeLoans =
                getActiveLoans(
                  member.id
                ).length

              const overdueLoans =
                getOverdueLoans(
                  member.id
                ).length

              return (

                <div
                  className="book-card member-card"
                  key={member.id}
                  onClick={() =>
                    selectMember(member)
                  }
                >

                  {/* =================================================
                      Member Header
                  ================================================= */}

                  <div className="member-card-header">

                    <div>

                      <h2>
                        {member.name}
                      </h2>

                      <p>
                        📧 {member.email}
                      </p>

                    </div>


                    {overdueLoans > 0 && (

                      <span
                        className="member-alert"
                        title="This member has overdue books"
                      >
                        ⚠️
                      </span>

                    )}

                  </div>


                  {/* Phone */}

                  <p>

                    <strong>
                      Phone:
                    </strong>{' '}

                    {member.phone || '-'}

                  </p>


                  {/* Joined */}

                  {member.created_at && (

                    <p>

                      <strong>
                        Joined:
                      </strong>{' '}

                      {new Date(
                        member.created_at
                      ).toLocaleDateString()}

                    </p>

                  )}


                  {/* =================================================
                      Mini Statistics
                  ================================================= */}

                  <div className="member-mini-stats">

                    <div>

                      <span>
                        Total
                      </span>

                      <strong>
                        {totalLoans}
                      </strong>

                    </div>


                    <div>

                      <span>
                        Current
                      </span>

                      <strong>
                        {activeLoans}
                      </strong>

                    </div>


                    <div>

                      <span>
                        Overdue
                      </span>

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


                  {/* =================================================
                      Actions
                  ================================================= */}

                  <div className="member-card-actions">

                    <button
                      onClick={(event) => {

                        event.stopPropagation()

                        editMember(
                          member
                        )

                      }}
                    >
                      Edit
                    </button>


                    <button
                      className="delete-button"
                      onClick={(event) => {

                        event.stopPropagation()

                        deleteMember(
                          member.id
                        )

                      }}
                    >
                      Delete
                    </button>

                  </div>

                </div>

              )
            }
          )}

        </div>

      )}

    </div>
  )
}

export default Members

