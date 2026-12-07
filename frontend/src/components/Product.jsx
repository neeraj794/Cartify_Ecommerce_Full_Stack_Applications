import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import { toast } from 'react-toastify'
import api from '../api/client'
import { getProductsCached } from '../api/productCache'

const CATEGORIES = [
  { label: 'All', value: 'All' },
  { label: "Men's Clothing", value: "men's clothing" },
  { label: 'Jewellery', value: 'jewelery' },
  { label: 'Electronics', value: 'electronics' },
  { label: "Women's Clothing", value: "women's clothing" },
]

const ProductCard = memo(({ elem, isAdmin, isWishlisted, onToggleWishlist, onOpen }) => {
  const { id, title, category, price, rating, image, stock } = elem
  return (
    <div className="card" onClick={() => onOpen(id)}>
      <div className="card-top-row">
        <div className="category">{category}</div>
        {!isAdmin && (
          <button
            type="button"
            className={`wishlist-heart-btn ${isWishlisted ? 'active' : ''}`}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            onClick={(e) => onToggleWishlist(e, id)}
          >
            {isWishlisted ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
          </button>
        )}
      </div>
      <div className="image-box">
        <img src={image} alt={title} loading="lazy" decoding="async" />
      </div>
      <div className="title">{title}</div>
      <div className="box">
        <div className="rating">
          <div className="rate">{rating?.rate ?? 0}</div>
          <div className="count">{rating?.count ?? 0}</div>
        </div>
        <div className="price">₹{Math.floor(Number(price) * 92.65)}.00/-</div>
      </div>
      <div className="stock-row">
        <span className={`stock-pill ${stock === 0 ? 'out' : stock <= 5 ? 'low' : ''}`}>
          {stock === 0 ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : `In stock (${stock})`}
        </span>
      </div>
      <div className="btn">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onOpen(id)
          }}
        >
          View More
        </button>
      </div>
    </div>
  )
})

ProductCard.displayName = 'ProductCard'

const Product = () => {
  const locationobj = useLocation()
  const isAdmin = locationobj.pathname.startsWith('/adminportal')
  const [allProducts, setAllProducts] = useState([])
  const [wishlistIds, setWishlistIds] = useState(() => new Set())
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const loadCatalog = async () => {
      try {
        const [productsData, wishData] = await Promise.all([
          getProductsCached(),
          isAdmin
            ? Promise.resolve([])
            : api.get('/wishlist/').then((r) => r.data).catch(() => []),
        ])
        if (!active) return
        setAllProducts(productsData)
        if (!isAdmin && Array.isArray(wishData)) {
          setWishlistIds(new Set(wishData.map((w) => w.productId)))
        }
      } catch {
        if (active) {
          toast.error('Unable to load products from backend')
          setAllProducts([])
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadCatalog()
    return () => {
      active = false
    }
  }, [isAdmin])

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    const targetCategory = category.toLowerCase()

    const filtered = allProducts.filter((p) => {
      if (category !== 'All' && (p.category || '').toLowerCase() !== targetCategory) {
        return false
      }
      if (!query) return true
      return (
        (p.title || '').toLowerCase().includes(query) ||
        (p.description || '').toLowerCase().includes(query) ||
        (p.category || '').toLowerCase().includes(query)
      )
    })

    if (sort === 'price_asc') {
      return [...filtered].sort((a, b) => Number(a.price) - Number(b.price))
    }
    if (sort === 'price_desc') {
      return [...filtered].sort((a, b) => Number(b.price) - Number(a.price))
    }
    if (sort === 'rating') {
      return [...filtered].sort(
        (a, b) => Number(b.rating?.rate ?? 0) - Number(a.rating?.rate ?? 0)
      )
    }
    return filtered
  }, [allProducts, category, search, sort])

  const handleToggleWishlist = useCallback(async (e, productId) => {
    e.stopPropagation()
    try {
      const res = await api.post('/wishlist/', { productId })
      setWishlistIds((prev) => {
        const next = new Set(prev)
        if (res.data?.removed) {
          next.delete(productId)
          toast.info('Removed from wishlist')
        } else {
          next.add(productId)
          toast.success('Saved to wishlist')
        }
        return next
      })
    } catch {
      toast.error('Unable to update wishlist')
    }
  }, [])

  const handleViewmoreBtn = useCallback(
    (id) => {
      navigate(isAdmin ? `/adminportal/viewmore/${id}` : `/usersportal/viewmore/${id}`)
    },
    [isAdmin, navigate]
  )

  return (
    <>
      <div className="product">
        <div className="head">
          <h1>{category === 'All' ? 'All Products' : category}</h1>
          {isAdmin && (
            <button type="button" onClick={() => navigate('/adminportal/addproducts')}>
              Add Product
            </button>
          )}
        </div>

        <div className="product-controls flex flex-wrap items-center">
          <input
            type="search"
            className="product-search-input flex-1"
            placeholder="Search products by title, category, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="product-sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
          >
            <option value="">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        <div className="categories">
          {CATEGORIES.map((item) => (
            <button
              type="button"
              key={item.value}
              className={category === item.value ? 'active' : ''}
              aria-pressed={category === item.value}
              onClick={() => setCategory(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <main className="cart-page">
          <p className="cart-message">Loading products...</p>
        </main>
      ) : visibleProducts.length === 0 ? (
        <main className="cart-page">
          <section className="cart-empty">
            <h2>No matching products</h2>
            <p>Try clearing your search or choosing a different category.</p>
          </section>
        </main>
      ) : (
        <div className="product-container">
          {visibleProducts.map((elem) => (
            <ProductCard
              key={elem.id}
              elem={elem}
              isAdmin={isAdmin}
              isWishlisted={wishlistIds.has(elem.id)}
              onToggleWishlist={handleToggleWishlist}
              onOpen={handleViewmoreBtn}
            />
          ))}
        </div>
      )}
    </>
  )
}

export default Product
