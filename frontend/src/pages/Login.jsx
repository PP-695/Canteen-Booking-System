import React, { useState } from 'react'
import api from '../api'
import { useNavigate } from 'react-router-dom'
import { useContext } from 'react'
import { AuthContext } from '../AuthContext'

export default function Login() {
    const [role, setRole] = useState('user')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')
    const [phone, setPhone] = useState('')
    const [mode, setMode] = useState('login')
    const navigate = useNavigate()
    const { setUser, setRole: setGlobalRole, refresh } = useContext(AuthContext)

    // Ensure the login page is shown unauthenticated: log out any existing session when opening this page
    React.useEffect(() => {
        let mounted = true
            ; (async () => {
                try {
                    await api.post('/auth/logout')
                } catch (e) { }
                if (mounted) await refresh()
            })()
        return () => { mounted = false }
    }, [])

    async function submit(e) {
        e.preventDefault()
        try {
            if (mode === 'login') {
                const res = await api.post('/auth/login', { role, email, password })
                // refresh context from server to ensure consistency
                await refresh()
                navigate('/')
            } else {
                const res = await api.post('/auth/register', { role, name, email, phone, password })
                await refresh()
                navigate('/')
            }
        } catch (err) {
            alert(err.response?.data?.error || 'Request failed')
        }
    }

    return (
        <div className="container">
            <h2>{mode === 'login' ? 'Login' : 'Register'}</h2>
            <form onSubmit={submit} className="card">
                <label>Role</label>
                <select value={role} onChange={e => setRole(e.target.value)}>
                    <option value="user">User</option>
                    <option value="owner">Owner</option>
                </select>
                {mode === 'register' && <><label>Name</label><input value={name} onChange={e => setName(e.target.value)} />
                    <label>Phone</label><input value={phone} onChange={e => setPhone(e.target.value)} /></>}
                <label>Email</label>
                <input value={email} onChange={e => setEmail(e.target.value)} />
                <label>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit">{mode === 'login' ? 'Login' : 'Register'}</button>
                    <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Switch to register' : 'Switch to login'}</button>
                </div>
            </form>
        </div>
    )
}
