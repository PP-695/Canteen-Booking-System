import React, { useContext, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../AuthContext'
import api from '../api'

export default function NavBar() {
    const { user, role, refresh } = useContext(AuthContext)
    const navigate = useNavigate()
    const [showSwitchConfirm, setShowSwitchConfirm] = useState(false)
    const [processingSwitch, setProcessingSwitch] = useState(false)

    async function logout() {
        try {
            await api.post('/auth/logout')
        } catch (e) {/* ignore */ }
        await refresh()
        navigate('/')
    }

    async function confirmSwitch() {
        setProcessingSwitch(true)
        try {
            await api.post('/auth/logout')
            await refresh()
            setShowSwitchConfirm(false)
            navigate('/login')
        } catch (err) {
            console.error(err)
            alert('Failed to switch user')
        } finally {
            setProcessingSwitch(false)
        }
    }

    return (
        <div style={{ background: '#222', color: '#fff', padding: 8 }}>
            <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div><Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>PES Canteen</Link></div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    {user ? (
                        <>
                            <div style={{ color: '#ddd', fontSize: 12, textAlign: 'right' }}>
                                <div>{user.name}</div>
                                <div style={{ opacity: 0.8 }}>{role === 'user' ? `User ID: ${user.id}` : `Owner ID: ${user.id}`}</div>
                            </div>
                            <Link to="/profile" style={{ color: '#fff' }}>Profile</Link>
                            {role === 'owner' && <Link to="/owner" style={{ color: '#fff' }}>Owner</Link>}
                            {role === 'owner' && <Link to="/my-canteens" style={{ color: '#fff' }}>My Canteens</Link>}
                            {role === 'user' && <Link to="/orders" style={{ color: '#fff' }}>My Orders</Link>}
                            <button onClick={logout} style={{ cursor: 'pointer' }}>Logout</button>
                            <button onClick={() => setShowSwitchConfirm(true)} style={{ cursor: 'pointer' }}>Switch user</button>
                        </>
                    ) : (
                        // Use backend logout-redirect so opening in a new tab clears cookie server-side and redirects to login
                        <a href="http://localhost:4000/api/auth/logout-redirect" style={{ color: '#fff' }}>Login</a>
                    )}
                </div>
            </div>

            {showSwitchConfirm && (
                <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)' }}>
                    <div style={{ background: '#fff', color: '#000', padding: 16, borderRadius: 8, width: 320 }}>
                        <h3>Switch user</h3>
                        <p>Do you want to log out and open the login page to sign in as a different user?</p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            <button onClick={() => setShowSwitchConfirm(false)} disabled={processingSwitch}>Cancel</button>
                            <button onClick={confirmSwitch} disabled={processingSwitch}>{processingSwitch ? 'Switching...' : 'Switch'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
