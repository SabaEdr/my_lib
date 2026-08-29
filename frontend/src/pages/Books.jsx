
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api/books/'

function Books() {
  const [books, setBooks] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingBook, setEditingBook] = useState(null)

  // =========================
  // Filters
  // =========================

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [sortBy, setSortBy] = useState('title-asc')

  // =========================
  // Form
  // =========================

  const [form, setForm] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    publish_year: '',
    quantity: 1,
  })

  // =========================
  // Authentication
  // =========================

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access')

    return {
      Authorization: `Bearer ${token}`,
    }
  }

  // =========================
  // Reset Form
  // =========================

  const resetForm = () => {
    setForm({
      title: '',
      author: '',
      isbn: '',
      category: '',
      publish_year: '',
      quantity: 1,
    })

    setEditingBook(null)
  }

  // =========================
  // Fetch Books
  // =========================

  const fetchBooks = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('access')

      if (!token) {
        throw new Error('You are not logged in.')
      }

      const response = await fetch(API_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      })

      // =========================
      // Unauthorized
      // =========================

      if (response.status === 401) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')

        throw new Error(
          'Your session has expired. Please login again.'
        )
      }

      // =========================
      // Other Errors
      // =========================

      if (!response.ok) {
        const errorText = await response.text()

        console.error(
          'Books API Error:',
          errorText
        )

        throw new Error(
          `Failed to fetch books (${response.status})`
        )
      }

      const data = await response.json()

      console.log(
        'Books API Response:',
        data
      )

      // =========================
      // Normalize API Response
      // =========================

      let booksData = []

      if (Array.isArray(data)) {
        booksData = data
      } else if (
        data &&
        Array.isArray(data.books)
      ) {
        booksData = data.books
      } else if (
        data &&
        Array.isArray(data.results)
      ) {
        booksData = data.results
      }

      setBooks(booksData)

    } catch (error) {
      console.error(
        'Fetch Books Error:',
        error
      )

      setBooks([])
      setError(error.message)

    } finally {
      setLoading(false)
    }
  }

  // =========================
  // Initial Load
  // =========================

  useEffect(() => {
    fetchBooks()
  }, [])

  // =========================
  // Form Change
  // =========================

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }))
  }

  // =========================
  // Open Add Form
  // =========================

  const openAddForm = () => {
    resetForm()
    setShowForm(true)
  }

  // =========================
  // Close Form
  // =========================

  const closeForm = () => {
    setShowForm(false)
    resetForm()
  }

  // =========================
  // Edit Book
  // =========================

  const editBook = (book) => {
    setEditingBook(book)

    setForm({
      title: book.title || '',
      author: book.author || '',
      isbn: book.isbn || '',
      category: book.category || '',
      publish_year:
        book.publish_year || '',
      quantity:
        book.quantity ?? 1,
    })

    setShowForm(true)
  }

  // =========================
  // Create / Update Book
  // =========================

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

    const url = editingBook
      ? `${API_URL}${editingBook.id}/`
      : API_URL

    const method = editingBook
      ? 'PUT'
      : 'POST'

    const bookData = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim(),
      category: form.category.trim(),
      publish_year:
        Number(form.publish_year),
      quantity:
        Number(form.quantity),
    }

    try {
      const response = await fetch(
        url,
        {
          method,

          headers: {
            Authorization:
              `Bearer ${token}`,

            'Content-Type':
              'application/json',

            Accept:
              'application/json',
          },

          body:
            JSON.stringify(bookData),
        }
      )

      // =========================
      // Unauthorized
      // =========================

      if (response.status === 401) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')

        alert(
          'Your session has expired. Please login again.'
        )

        return
      }

      // =========================
      // Forbidden
      // =========================

      if (response.status === 403) {
        alert(
          'You do not have permission to perform this action.'
        )

        return
      }

      // =========================
      // Validation / Server Error
      // =========================

      if (!response.ok) {
        const errorText =
          await response.text()

        console.error(
          'Save Book Error:',
          errorText
        )

        alert(
          `Error saving book (${response.status})`
        )

        return
      }

      // =========================
      // Success
      // =========================

      alert(
        editingBook
          ? 'Book updated successfully.'
          : 'Book added successfully.'
      )

      closeForm()

      await fetchBooks()

    } catch (error) {
      console.error(
        'Save Book Error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================
  // Delete Book
  // =========================

  const deleteBook = async (id) => {
    const confirmed =
      window.confirm(
        'Are you sure you want to delete this book?'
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
        `${API_URL}${id}/`,
        {
          method: 'DELETE',

          headers: {
            Authorization:
              `Bearer ${token}`,

            Accept:
              'application/json',
          },
        }
      )

      // =========================
      // Unauthorized
      // =========================

      if (response.status === 401) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')

        alert(
          'Your session has expired. Please login again.'
        )

        return
      }

      // =========================
      // Forbidden
      // =========================

      if (response.status === 403) {
        alert(
          'You do not have permission to delete books.'
        )

        return
      }

      // =========================
      // Other Errors
      // =========================

      if (!response.ok) {
        const errorText =
          await response.text()

        console.error(
          'Delete Book Error:',
          errorText
        )

        alert(
          `Error deleting book (${response.status})`
        )

        return
      }

      // =========================
      // Success
      // =========================

      alert(
        'Book deleted successfully.'
      )

      await fetchBooks()

    } catch (error) {
      console.error(
        'Delete Book Error:',
        error
      )

      alert(
        'Could not connect to server.'
      )
    }
  }

  // =========================
  // Categories
  // =========================

  const categories = [
    ...new Set(
      books
        .map(
          (book) =>
            String(
              book.category || ''
            ).trim()
        )
        .filter(Boolean)
    ),
  ].sort(
    (a, b) =>
      a.localeCompare(b)
  )

  // =========================
  // Search + Filters
  // =========================

  const query =
    search
      .toLowerCase()
      .trim()

  const filteredBooks =
    books.filter((book) => {

      const title =
        String(
          book.title || ''
        ).toLowerCase()

      const author =
        String(
          book.author || ''
        ).toLowerCase()

      const isbn =
        String(
          book.isbn || ''
        ).toLowerCase()

      const category =
        String(
          book.category || ''
        ).toLowerCase()

      // =========================
      // Search
      // =========================

      const matchesSearch =
        !query ||
        title.includes(query) ||
        author.includes(query) ||
        isbn.includes(query)

      // =========================
      // Category
      // =========================

      const matchesCategory =
        categoryFilter === 'all' ||
        category ===
          categoryFilter
            .toLowerCase()

      // =========================
      // Available Only
      // =========================

      const available =
        Number(
          book.available ??
          book.quantity ??
          0
        )

      const matchesAvailability =
        !availableOnly ||
        available > 0

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAvailability
      )
    })

  // =========================
  // Sort
  // =========================

  const sortedBooks =
    [...filteredBooks].sort(
      (a, b) => {

        switch (sortBy) {

          case 'title-asc':

            return String(
              a.title || ''
            ).localeCompare(
              String(
                b.title || ''
              )
            )

          case 'title-desc':

            return String(
              b.title || ''
            ).localeCompare(
              String(
                a.title || ''
              )
            )

          case 'year-desc':

            return (
              Number(
                b.publish_year || 0
              ) -
              Number(
                a.publish_year || 0
              )
            )

          case 'year-asc':

            return (
              Number(
                a.publish_year || 0
              ) -
              Number(
                b.publish_year || 0
              )
            )

          case 'quantity-desc':

            return (
              Number(
                b.available ??
                b.quantity ??
                0
              ) -
              Number(
                a.available ??
                a.quantity ??
                0
              )
            )

          case 'quantity-asc':

            return (
              Number(
                a.available ??
                a.quantity ??
                0
              ) -
              Number(
                b.available ??
                b.quantity ??
                0
              )
            )

          default:
            return 0
        }
      }
    )

  // =========================
  // Clear Filters
  // =========================

  const clearFilters = () => {
    setSearch('')
    setCategoryFilter('all')
    setAvailableOnly(false)
    setSortBy('title-asc')
  }

  const hasActiveFilters =
    search.trim() !== '' ||
    categoryFilter !== 'all' ||
    availableOnly ||
    sortBy !== 'title-asc'

  // =========================
  // Loading
  // =========================

  if (loading) {
    return (
      <div className="card">
        <h2>
          Loading books...
        </h2>
      </div>
    )
  }

  // =========================
  // Error
  // =========================

  if (error) {
    return (
      <div className="card">

        <h2>
          ⚠️ Could not load books
        </h2>

        <p>
          {error}
        </p>

        <button
          onClick={fetchBooks}
        >
          Try Again
        </button>

      </div>
    )
  }

  // =========================
  // Render
  // =========================

  return (
    <div>

      {/* =========================
          Header
      ========================= */}

      <div className="page-header">

        <div>

          <h1>
            Books
          </h1>

          <p>
            Manage library books
          </p>

        </div>

        <button
          onClick={openAddForm}
        >
          + Add Book
        </button>

      </div>


      {/* =========================
          Search & Filters
      ========================= */}

      <div className="books-toolbar">

        {/* Search */}

        <div className="search-box">

          <input
            type="text"
            placeholder="🔎 Search by title, author or ISBN..."
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
          />

        </div>


        {/* Category */}

        <select
          className="sort-select"
          value={categoryFilter}
          onChange={(event) =>
            setCategoryFilter(
              event.target.value
            )
          }
        >

          <option value="all">
            All Categories
          </option>

          {categories.map(
            (category) => (

              <option
                key={category}
                value={category}
              >
                {category}
              </option>

            )
          )}

        </select>


        {/* Sort */}

        <select
          className="sort-select"
          value={sortBy}
          onChange={(event) =>
            setSortBy(
              event.target.value
            )
          }
        >

          <option value="title-asc">
            Title: A → Z
          </option>

          <option value="title-desc">
            Title: Z → A
          </option>

          <option value="year-desc">
            Year: Newest first
          </option>

          <option value="year-asc">
            Year: Oldest first
          </option>

          <option value="quantity-desc">
            Available: Highest first
          </option>

          <option value="quantity-asc">
            Available: Lowest first
          </option>

        </select>

      </div>


      {/* =========================
          Available Filter
      ========================= */}

      <div className="available-filter">

        <label>

          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(event) =>
              setAvailableOnly(
                event.target.checked
              )
            }
          />

          <span>
            Show available books only
          </span>

        </label>

        {hasActiveFilters && (

          <button
            type="button"
            className="clear-filters-button"
            onClick={clearFilters}
          >
            Clear Filters
          </button>

        )}

      </div>


      {/* =========================
          Result Count
      ========================= */}

      <p className="results-count">

        Showing{' '}
        <strong>
          {sortedBooks.length}
        </strong>{' '}

        of{' '}

        <strong>
          {books.length}
        </strong>{' '}

        books

      </p>


      {/* =========================
          Add / Edit Form
      ========================= */}

      {showForm && (

        <form
          className="book-form"
          onSubmit={handleSubmit}
        >

          <h2>

            {editingBook
              ? 'Edit Book'
              : 'Add New Book'}

          </h2>


          <input
            name="title"
            placeholder="Book title"
            value={form.title}
            onChange={handleChange}
            required
          />


          <input
            name="author"
            placeholder="Author"
            value={form.author}
            onChange={handleChange}
            required
          />


          <input
            name="isbn"
            placeholder="ISBN"
            value={form.isbn}
            onChange={handleChange}
            required
          />


          <input
            name="category"
            placeholder="Category"
            value={form.category}
            onChange={handleChange}
            required
          />


          <input
            type="number"
            name="publish_year"
            placeholder="Publish year"
            value={form.publish_year}
            onChange={handleChange}
            required
          />


          <input
            type="number"
            name="quantity"
            placeholder="Quantity"
            min="1"
            value={form.quantity}
            onChange={handleChange}
            required
          />


          <div>

            <button
              type="submit"
            >
              {editingBook
                ? 'Update Book'
                : 'Save Book'}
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
          Books List
      ========================= */}

      {sortedBooks.length === 0 ? (

        <div className="card">

          <h3>
            No books found
          </h3>

          <p>
            Try changing your search or filters.
          </p>

          {hasActiveFilters && (

            <button
              onClick={clearFilters}
            >
              Clear Filters
            </button>

          )}

        </div>

      ) : (

        <div className="books-grid">

          {sortedBooks.map(
            (book) => {

              const total =
                Number(
                  book.quantity || 0
                )

              const available =
                Number(
                  book.available ??
                  book.quantity ??
                  0
                )

              const borrowed =
                Number(
                  book.borrowed ??
                  Math.max(
                    total - available,
                    0
                  )
                )

              return (

                <div
                  className="book-card"
                  key={book.id}
                >

                  {/* Title */}

                  <h2>
                    {book.title}
                  </h2>


                  {/* Author */}

                  <p>

                    <strong>
                      Author:
                    </strong>{' '}

                    {book.author}

                  </p>


                  {/* Category */}

                  <p>

                    <strong>
                      Category:
                    </strong>{' '}

                    {book.category}

                  </p>


                  {/* Year */}

                  <p>

                    <strong>
                      Year:
                    </strong>{' '}

                    {book.publish_year}

                  </p>


                  {/* ISBN */}

                  <p>

                    <strong>
                      ISBN:
                    </strong>{' '}

                    {book.isbn}

                  </p>


                  {/* Inventory */}

                  <div className="inventory">

                    <div className="inventory-item">

                      <span>
                        Total
                      </span>

                      <strong>
                        {total}
                      </strong>

                    </div>


                    <div className="inventory-item borrowed">

                      <span>
                        Borrowed
                      </span>

                      <strong>
                        {borrowed}
                      </strong>

                    </div>


                    <div className="inventory-item available">

                      <span>
                        Available
                      </span>

                      <strong>
                        {available}
                      </strong>

                    </div>

                  </div>


                  {/* Actions */}

                  <div className="book-actions">

                    <button
                      onClick={() =>
                        editBook(book)
                      }
                    >
                      Edit
                    </button>


                    <button
                      className="delete-button"
                      onClick={() =>
                        deleteBook(
                          book.id
                        )
                      }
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

export default Books

