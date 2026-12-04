import { NavLink, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/authContext'

const UserNavbar = ({ onNavigate }) => {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    if (onNavigate) onNavigate()
    await logout()
    toast.info('Logged out')
    navigate('/', { replace: true })
  }

  return (
    <nav className="links" aria-label="Customer navigation">
      <ul>
        <li><NavLink to="/usersportal/" end onClick={onNavigate}>HOME</NavLink></li>
        <li><NavLink to="/usersportal/products" onClick={onNavigate}>PRODUCTS</NavLink></li>
        <li><NavLink to="/usersportal/wishlist" onClick={onNavigate}>WISHLIST</NavLink></li>
        <li><NavLink to="/usersportal/carts" onClick={onNavigate}>CARTS</NavLink></li>
        <li><NavLink to="/usersportal/orders" onClick={onNavigate}>ORDERS</NavLink></li>
        <li><NavLink to="/usersportal/profile" onClick={onNavigate}>PROFILE</NavLink></li>
        <li><NavLink to="/usersportal/about" onClick={onNavigate}>ABOUT</NavLink></li>
        <li>
          <button type="button" className="nav-logout-btn" onClick={handleLogout}>
            LOGOUT
          </button>
        </li>
      </ul>
    </nav>
  )
}

export default UserNavbar
