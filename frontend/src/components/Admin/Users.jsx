import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import DeleteIcon from '@mui/icons-material/Delete'
import { toast } from 'react-toastify'
import api from '../../api/client'

const Users = () => {
  const navigate = useNavigate()
  const [users, setUsersData] = useState([])

  const fetchUsers = useCallback(async () => {
    try {
      const response = await api.get('/users/')
      setUsersData(Array.isArray(response.data) ? response.data : [])
    } catch {
      toast.error('Unable to load users')
      setUsersData([])
    }
  }, [])

  useEffect(() => {
    let active = true
    api.get('/users/')
      .then((response) => {
        if (active) {
          setUsersData(Array.isArray(response.data) ? response.data : [])
        }
      })
      .catch(() => {
        if (active) {
          toast.error('Unable to load users')
          setUsersData([])
        }
      })
    return () => {
      active = false
    }
  }, [])

  const handleDelete = async (id, fname) => {
    const shouldDelete = window.confirm(`Do you want to delete ${fname || 'this user'}?`)
    if (shouldDelete) {
      try {
        await api.delete(`/users/${id}/`)
        toast.success(`${fname || 'User'} is deleted`)
        await fetchUsers()
      } catch (error) {
        toast.error(error?.response?.data?.detail || `Unable to delete ${fname || 'user'}`)
      }
    } else {
      toast.info('Deletion cancelled')
    }
  }

  return (
    <>
      <div className="users w-full">
        <div className="head flex justify-between items-center">
          <h1>Users</h1>
          <button type="button" onClick={() => navigate('/adminportal/addusers')}>
            Add Users
          </button>
        </div>
      </div>
      <div className="display-users">
        {users.length !== 0 ? (
          <table>
            <thead>
              <tr>
                <th>SI No</th>
                <th>User Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Place</th>
                <th>Security</th>
                <th>Date of Birth</th>
                <th>Age</th>
                <th>Delete</th>
              </tr>
            </thead>
            <tbody>
              {users.map((elem, index) => {
                const { id, firstname, surname, phone, email, dob, place } = elem
                return (
                  <tr key={id ?? index}>
                    <th>{index + 1}</th>
                    <td>{firstname} {surname}</td>
                    <td>{phone}</td>
                    <td>{email}</td>
                    <td>{place}</td>
                    <td
                      title="Password is securely hashed in MySQL"
                      onClick={() => toast.info('Passwords are securely hashed in MySQL')}
                    >
                      ••••••••
                    </td>
                    <td>{dob || '—'}</td>
                    <td>{dob ? new Date().getFullYear() - Number(dob.slice(0, 4)) : '—'}</td>
                    <td>
                      <DeleteIcon
                        className="dlt"
                        onClick={() => handleDelete(id, firstname)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <h3>No Users Found</h3>
        )}
      </div>
    </>
  )
}

export default Users
