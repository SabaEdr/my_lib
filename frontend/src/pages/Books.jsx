import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api/books/'

function Books() {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [editingBook, setEditingBook] = useState(null)

  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('title-asc')

  const [form, setForm] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    publish_year: '',
    quantity: 1,
  })

  // =========================
  // Fetch Books
  // =========================

  const fetchBooks = async () => {
    try {
      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error('Failed to fetch books')
      }

      const data = await response.json()

      setBooks(data)

    } catch (error) {
      console.error('Error:', error)

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBooks()
  }, [])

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
  // Create / Update Book
  // =========================

  const handleSubmit = async (event) => {
    event.preventDefault()

    const url = editingBook
      ? `${API_URL}${editingBook.id}/`
      : API_URL

    const method = editingBook
      ? 'PUT'
      : 'POST'

    try {
      const response = await fetch(url, {
        method,

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          ...form,
          publish_year: Number(form.publish_year),
          quantity: Number(form.quantity),
        }),
      })

      if (!response.ok) {
        const error = await response.json()

        console.error(error)

        alert('Error saving book')
        return
      }

      setForm({
        title: '',
        author: '',
        isbn: '',
        category: '',
        publish_year: '',
        quantity: 1,
      })

      setEditingBook(null)
      setShowForm(false)

      fetchBooks()

    } catch (error) {
      console.error('Error:', error)

      alert('Could not connect to server')
    }
  }

  // =========================
  // Edit Book
  // =========================

  const editBook = (book) => {
    setEditingBook(book)

    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      publish_year: book.publish_year,
      quantity: book.quantity,
    })

    setShowForm(true)
  }

  // =========================
  // Delete Book
  // =========================

  const deleteBook = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this book?'
    )

    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(
        `${API_URL}${id}/`,
        {
          method: 'DELETE',
        }
      )

      if (!response.ok) {
        alert('Error deleting book')
        return
      }

      fetchBooks()

    } catch (error) {
      console.error('Error:', error)

      alert('Could not connect to server')
    }
  }

  // =========================
  // Filter
  // =========================

  const filteredBooks = books.filter((book) => {

    const query = search.toLowerCase().trim()

    if (!query) {
      return true
    }

    return (
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.isbn.toLowerCase().includes(query) ||
      book.category.toLowerCase().includes(query)
    )
  })

  // =========================
  // Sort
  // =========================

  const sortedBooks = [...filteredBooks].sort(
    (a, b) => {

      switch (sortBy) {

        case 'title-asc':
          return a.title.localeCompare(b.title)

        case 'title-desc':
          return b.title.localeCompare(a.title)

        case 'year-desc':
          return b.publish_year - a.publish_year

        case 'year-asc':
          return a.publish_year - b.publish_year

        case 'quantity-desc':
          return b.quantity - a.quantity

        case 'quantity-asc':
          return a.quantity - b.quantity

        default:
          return 0
      }
    }
  )

  // =========================
  // Loading
  // =========================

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

          <h1>Books</h1>

          <p>
            Manage library books
          </p>

        </div>

        <button
          onClick={() => {
            setEditingBook(null)

            setForm({
              title: '',
              author: '',
              isbn: '',
              category: '',
              publish_year: '',
              quantity: 1,
            })

            setShowForm(!showForm)
          }}
        >
          + Add Book
        </button>

      </div>


      {/* =========================
          Search & Sort
      ========================= */}

      <div className="books-toolbar">

        <div className="search-box">

          <input
            type="text"
            placeholder="🔎 Search by title, author, ISBN or category..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>


        <select
          className="sort-select"
          value={sortBy}
          onChange={(event) =>
            setSortBy(event.target.value)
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


      {/* Result Count */}

      <p className="results-count">
        Showing {sortedBooks.length} of {books.length} books
      </p>


      {/* =========================
          Form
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
            min="1"
            value={form.quantity}
            onChange={handleChange}
            required
          />


          <button type="submit">
            {editingBook
              ? 'Update Book'
              : 'Save Book'}
          </button>


          <button
            type="button"
            onClick={() => {
              setShowForm(false)
              setEditingBook(null)
            }}
          >
            Cancel
          </button>

        </form>
      )}


      {/* =========================
          Books
      ========================= */}

      {sortedBooks.length === 0 ? (

        <div className="card">

          <h3>
            No books found
          </h3>

          <p>
            Try changing your search.
          </p>

        </div>

      ) : (

        <div className="books-grid">

          {sortedBooks.map(book => (

            <div
              className="book-card"
              key={book.id}
            >

              <h2>
                {book.title}
              </h2>


              <p>
                <strong>Author:</strong>{' '}
                {book.author}
              </p>


              <p>
                <strong>Category:</strong>{' '}
                {book.category}
              </p>


              <p>
                <strong>Year:</strong>{' '}
                {book.publish_year}
              </p>


              <p>
                <strong>ISBN:</strong>{' '}
                {book.isbn}
              </p>


              <p>
                <strong>Available:</strong>{' '}
                {book.available ?? book.quantity}
              </p>


              <div className="book-actions">

                <button
                  onClick={() => editBook(book)}
                >
                  Edit
                </button>


                <button
                  className="delete-button"
                  onClick={() =>
                    deleteBook(book.id)
                  }
                >
                  Delete
                </button>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  )
}

export default Books