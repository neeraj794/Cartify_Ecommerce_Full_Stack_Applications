import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import CloseIcon from '@mui/icons-material/Close'
import DeleteIcon from '@mui/icons-material/Delete'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined'
import StarIcon from '@mui/icons-material/Star'
import { toast } from 'react-toastify'
import api from '../api/client'
import { invalidateProductsCache } from '../api/productCache'

const ViewMore = () => {
  const locationobj = useLocation()
  const isAdmin = locationobj.pathname.startsWith('/adminportal')
  const { id: paramId } = useParams()
  const [oneproduct, setOneProduct] = useState({})
  const [reviews, setReviews] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [wishlisted, setWishlisted] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    let isMounted = true

    const fetchProductDetails = async () => {
      try {
        const [prodRes, revRes] = await Promise.all([
          api.get(`/products/${paramId}/`),
          api.get(`/products/${paramId}/reviews/`).catch(() => ({ data: [] })),
        ])
        if (isMounted) {
          setOneProduct(prodRes.data)
          setReviews(Array.isArray(revRes.data) ? revRes.data : [])
        }
        if (!isAdmin) {
          const wishRes = await api.get('/wishlist/').catch(() => ({ data: [] }))
          if (isMounted && Array.isArray(wishRes.data)) {
            setWishlisted(wishRes.data.some((w) => String(w.productId) === String(paramId)))
          }
        }
      } catch {
        if (isMounted) {
          toast.error('Unable to load this product')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchProductDetails()
    return () => {
      isMounted = false
    }
  }, [paramId, isAdmin])

  const { title, price, description, category, image, rating, stock = 0 } = oneproduct

  const handleDelete = async () => {
    const shouldDelete = window.confirm('Do you want to delete this product?')
    if (shouldDelete) {
      try {
        await api.delete(`/products/${paramId}/`)
        invalidateProductsCache()
        toast.info('Product is deleted')
        navigate('/adminportal/products')
      } catch {
        toast.error('Unable to delete product')
      }
    } else {
      toast.warn('Product is not deleted')
    }
  }

  const handleClose = () => {
    navigate(isAdmin ? '/adminportal/products' : '/usersportal/products')
  }

  const handleCart = async () => {
    if (!oneproduct.id || stock < 1) return

    setAdding(true)
    try {
      await api.post('/carts/', {
        productId: oneproduct.id,
        quantity,
      })
      toast.success('Added to your cart')
      navigate('/usersportal/carts')
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Unable to add this product to your cart')
    } finally {
      setAdding(false)
    }
  }

  const handleWishlist = async () => {
    if (!oneproduct.id) return
    try {
      const res = await api.post('/wishlist/', { productId: oneproduct.id })
      const removed = Boolean(res.data?.removed)
      setWishlisted(!removed)
      toast.info(removed ? 'Removed from wishlist' : 'Saved to wishlist')
    } catch {
      toast.error('Unable to update wishlist')
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    setSubmittingReview(true)
    try {
      await api.post(`/products/${paramId}/reviews/`, {
        rating: Number(reviewRating),
        comment: reviewComment.trim(),
      })
      const [prodRes, revRes] = await Promise.all([
        api.get(`/products/${paramId}/`),
        api.get(`/products/${paramId}/reviews/`),
      ])
      setOneProduct(prodRes.data)
      setReviews(Array.isArray(revRes.data) ? revRes.data : [])
      setReviewComment('')
      toast.success('Thank you for your review!')
    } catch {
      toast.error('Unable to submit review')
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) {
    return (
      <main className="viewmore-wrapper">
        <p className="cart-message">Loading product...</p>
      </main>
    )
  }

  return (
    <div className={`viewmore-wrapper w-full ${isAdmin ? 'viewmore-wrapper--admin' : ''}`}>
      <div className="viewmore flex justify-center">
        <div className="card relative">
          <div className="close">
            <button
              type="button"
              aria-label="Back to products"
              onClick={handleClose}
            >
              <CloseIcon fontSize="small" />
            </button>
          </div>

          <div className="left">
            <div className="category">{category}</div>
            <div className="image">
              <img src={image} alt={title || 'Product'} decoding="async" />
            </div>
          </div>

          <div className="right">
            <h1 className="title">{title}</h1>
            <p className="desc">{description}</p>

            <div className="box">
              <div className="rating">
                <div className="rate">
                  <StarIcon fontSize="inherit" />
                  <span>{rating?.rate ?? 0}</span>
                </div>
                <div className="count">{rating?.count ?? 0} ratings</div>
              </div>
              <div className="price">₹{Math.floor(Number(price || 0) * 92.65)}.00/-</div>
            </div>

            <div className="viewmore-meta">
              <span className={`stock-pill ${stock === 0 ? 'out' : stock <= 5 ? 'low' : ''}`}>
                {stock === 0 ? 'Out of stock' : `Available stock: ${stock}`}
              </span>
              {!isAdmin && stock > 0 && (
                <div className="qty-stepper" aria-label="Select quantity">
                  <span>Qty</span>
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    −
                  </button>
                  <strong>{quantity}</strong>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= stock}
                    onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  >
                    +
                  </button>
                </div>
              )}
            </div>

            <div className="viewmore-actions">
              {isAdmin ? (
                <>
                  <button
                    type="button"
                    className="vm-btn vm-btn--edit"
                    onClick={() => navigate(`/adminportal/editproduct/${paramId}`)}
                  >
                    <EditOutlinedIcon fontSize="small" />
                    <span>Edit Product</span>
                  </button>
                  <button
                    type="button"
                    className="vm-btn vm-btn--delete"
                    onClick={handleDelete}
                  >
                    <DeleteIcon fontSize="small" />
                    <span>Delete Product</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="vm-btn vm-btn--cart"
                    disabled={adding || stock < 1}
                    onClick={handleCart}
                  >
                    <ShoppingCartOutlinedIcon fontSize="small" />
                    <span>
                      {stock < 1 ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`vm-btn vm-btn--wishlist ${wishlisted ? 'is-saved' : ''}`}
                    onClick={handleWishlist}
                  >
                    {wishlisted ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
                    <span>{wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="reviews-section">
        <div className="reviews-header">
          <h2>Customer Reviews ({reviews.length})</h2>
        </div>

        {!isAdmin && (
          <form className="review-form" onSubmit={handleReviewSubmit}>
            <div className="review-form-row">
              <label>
                Your Rating
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                >
                  <option value={5}>★★★★★ (5 - Excellent)</option>
                  <option value={4}>★★★★☆ (4 - Good)</option>
                  <option value={3}>★★★☆☆ (3 - Average)</option>
                  <option value={2}>★★☆☆☆ (2 - Fair)</option>
                  <option value={1}>★☆☆☆☆ (1 - Poor)</option>
                </select>
              </label>
              <label className="review-comment-label">
                Your Review
                <input
                  type="text"
                  placeholder="Share your experience with this product..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  required
                />
              </label>
              <button type="submit" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="reviews-empty">No written reviews yet. Be the first to review!</p>
        ) : (
          <div className="reviews-list">
            {reviews.map((rev) => (
              <article className="review-card" key={rev.id}>
                <div className="review-card-top">
                  <strong>{rev.author_name}</strong>
                  <span className="review-stars">
                    {'★'.repeat(rev.rating)}
                    {'☆'.repeat(5 - rev.rating)}
                  </span>
                </div>
                <p>{rev.comment}</p>
                <small>{new Date(rev.created_at).toLocaleDateString()}</small>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default ViewMore
