import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Home from './pages/Home'
import Canteen from './pages/Canteen'
import OwnerDashboard from './pages/OwnerDashboard'
import Profile from './pages/Profile'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import MyCanteens from './pages/MyCanteens'
import { AuthProvider } from './AuthContext'
import NavBar from './components/NavBar'
import './styles.css'

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <NavBar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/canteen/:id" element={<Canteen />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/orders/:id" element={<OrderDetail />} />
                    <Route path="/my-canteens" element={<MyCanteens />} />
                    <Route path="/owner" element={<OwnerDashboard />} />
                    <Route path="/profile" element={<Profile />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}

createRoot(document.getElementById('root')).render(<App />)
