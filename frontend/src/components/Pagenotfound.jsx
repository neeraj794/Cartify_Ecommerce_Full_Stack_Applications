import { useEffect } from 'react'
import { Link } from 'react-router'

const Pagenotfound = () => {
  useEffect(() => {
    document.title = 'Page Not Found'
  }, [])

  return (
    <div className="cart-page flex flex-col items-center justify-center text-center gap-4">
      <h1 className="font-display text-3xl font-bold text-red-600 dark:text-red-400">
        Page Not Found
      </h1>
      <Link to="/" className="cart-primary-button">
        Go To HomePage
      </Link>
    </div>
  )
}

export default Pagenotfound
