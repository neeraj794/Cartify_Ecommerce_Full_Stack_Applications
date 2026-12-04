import { NavLink, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/authContext'

const AdminNavbar = ({ onNavigate }) => {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    if (onNavigate) onNavigate()
    await logout()
    toast.info('Logged out')
    navigate('/', { replace: true })
  }

  return (
    <nav className="links" aria-label="Admin navigation">
      <ul>
        <li><NavLink to="/adminportal/" end onClick={onNavigate}>HOME</NavLink></li>
        <li><NavLink to="/adminportal/products" onClick={onNavigate}>PRODUCTS</NavLink></li>
        <li><NavLink to="/adminportal/users" onClick={onNavigate}>USERS</NavLink></li>
        <li><NavLink to="/adminportal/orders" onClick={onNavigate}>ORDERS</NavLink></li>
        <li><NavLink to="/adminportal/coupons" onClick={onNavigate}>COUPONS</NavLink></li>
        <li>
          <button type="button" className="nav-logout-btn" onClick={handleLogout}>
            LOGOUT
          </button>
        </li>
      </ul>
    </nav>
  )
}

export default AdminNavbar
