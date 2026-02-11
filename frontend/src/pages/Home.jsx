import React, { useEffect, useState, useContext } from 'react'
import api from '../api'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../AuthContext'

export default function Home() {
    const [canteens, setCanteens] = useState([])
    const { user, refresh } = useContext(AuthContext)
    const navigate = useNavigate()
    useEffect(() => {
        api.get('/canteens').then(r => setCanteens(r.data)).catch(console.error)
    }, [])
    function handleLoginClick() {
        // Navigate to backend logout-redirect which clears cookie server-side and redirects to frontend /login.
        window.location.href = 'http://localhost:4000/api/auth/logout-redirect'
    }

    return (
        <div className="container">
            <h1>PES Canteens</h1>
            {!user && <button onClick={handleLoginClick}>Login / Register</button>}
            <div className="grid">
                {canteens.map(c => (
                    <div className="card" key={c.canteen_id}>
                        <h3>{c.name}</h3>
                        <p>{c.location}</p>
                        <p>Rating: {c.rating}</p>
                        <Link to={`/canteen/${c.canteen_id}`}>View Menu</Link>
                    </div>
                ))}
            </div>
        </div>
    )
}
