import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'react-toastify'
import api from '../../api/client'
import { invalidateProductsCache } from '../../api/productCache'

const AddProduct = () => {
  const navigate = useNavigate()
  const { id: editId } = useParams()
  const isEdit = Boolean(editId)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    price: 0,
    description: '',
    category: '',
    image: '',
    stock: 25,
    rating: {
      rate: 0,
      count: 0,
    },
  })

  useEffect(() => {
    if (!editId) return
    let active = true
    api.get(`/products/${editId}/`)
      .then((res) => {
        if (active && res.data) {
          setFormData({
            title: res.data.title || '',
            price: res.data.price || 0,
            description: res.data.description || '',
            category: res.data.category || '',
            image: res.data.image || '',
            stock: res.data.stock ?? 25,
            rating: {
              rate: res.data.rating?.rate ?? 0,
              count: res.data.rating?.count ?? 0,
            },
          })
        }
      })
      .catch(() => toast.error('Unable to load product for editing'))
    return () => {
      active = false
    }
  }, [editId])

  const handleInput = (e) => {
    const { name, value } = e.target
    if (name === 'rate' || name === 'count') {
      setFormData((prev) => ({
        ...prev,
        rating: {
          ...prev.rating,
          [name]: value,
        },
      }))
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        stock: Number(formData.stock),
        rating: {
          rate: Number(formData.rating.rate),
          count: Number(formData.rating.count),
        },
      }
      if (isEdit) {
        await api.patch(`/products/${editId}/`, payload)
        toast.success('Product updated')
      } else {
        await api.post('/products/', payload)
        toast.success('Product is added')
      }
      invalidateProductsCache()
      navigate('/adminportal/products')
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Unable to save product')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="add-products w-full">
      <div className="head flex justify-between">
        <div>
          <h1>{isEdit ? 'Edit Product' : 'Add Product'}</h1>
          <p>
            {isEdit
              ? 'Update pricing, stock, or catalog details.'
              : 'Share something new with your customers.'}
          </p>
        </div>
        <div className="close">
          <button
            type="button"
            aria-label="Close product form"
            onClick={() => navigate('/adminportal/products')}
          >
            ×
          </button>
        </div>
      </div>

      <div className="formbox">
        <form onSubmit={handleSubmit}>
          <label htmlFor="title">
            Product title
            <input
              type="text"
              placeholder="Enter product title"
              id="title"
              onChange={handleInput}
              name="title"
              value={formData.title}
              required
            />
          </label>
          <label htmlFor="price">
            Price (USD base)
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Enter price"
              id="price"
              onChange={handleInput}
              name="price"
              value={formData.price}
              required
            />
          </label>
          <label htmlFor="description">
            Description
            <textarea
              name="description"
              id="description"
              placeholder="Tell customers about this product"
              onChange={handleInput}
              value={formData.description}
              required
            />
          </label>
          <label htmlFor="category">
            Category
            <select
              name="category"
              id="category"
              onChange={handleInput}
              value={formData.category}
              required
            >
              <option value="">---Select a category---</option>
              <option value="men's clothing">MENS</option>
              <option value="jewelery">JEWELERY</option>
              <option value="electronics">ELECTRONICS</option>
              <option value="women's clothing">WOMENS</option>
            </select>
          </label>
          <label htmlFor="image">
            Image URL
            <input
              type="url"
              placeholder="https://example.com/image.jpg"
              id="image"
              onChange={handleInput}
              name="image"
              value={formData.image}
              required
            />
          </label>
          <label htmlFor="stock">
            Inventory Stock
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Available stock units"
              id="stock"
              onChange={handleInput}
              name="stock"
              value={formData.stock}
              required
            />
          </label>
          <label htmlFor="rate">
            Rating
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              placeholder="e.g. 4.5"
              id="rate"
              onChange={handleInput}
              name="rate"
              value={formData.rating.rate}
              required
            />
          </label>
          <label htmlFor="count">
            Reviews count
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Enter reviews count"
              id="count"
              onChange={handleInput}
              name="count"
              value={formData.rating.count}
              required
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Product'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default AddProduct
