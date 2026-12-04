import { useEffect } from 'react'
import { Link } from 'react-router'

const Pagenotfound = () => {
  useEffect(() => {
    document.title = 'Page Not Found'
  }, [])

  return (
    <div style={{ textAlign: 'center', padding: '3rem' }}>
      <h1 style={{ color: 'red' }}>Page Not Found</h1>
      <Link to="/">Go To HomePage</Link>
    </div>
  )
}

export default Pagenotfound
