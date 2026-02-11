const pool = require('../src/db')
const bcrypt = require('bcrypt')

async function hashCustomers() {
    const [rows] = await pool.execute('SELECT user_id, password FROM Customer')
    for (const r of rows) {
        const p = r.password || ''
        if (p.startsWith('$2')) continue // already hashed
        const h = await bcrypt.hash(p, 10)
        await pool.execute('UPDATE Customer SET password = ? WHERE user_id = ?', [h, r.user_id])
        console.log('Hashed customer', r.user_id)
    }
}

async function hashOwners() {
    const [rows] = await pool.execute('SELECT owner_id, password FROM Owner')
    for (const r of rows) {
        const p = r.password || ''
        if (p.startsWith('$2')) continue
        const h = await bcrypt.hash(p, 10)
        await pool.execute('UPDATE Owner SET password = ? WHERE owner_id = ?', [h, r.owner_id])
        console.log('Hashed owner', r.owner_id)
    }
}

async function main() {
    try {
        await hashCustomers()
        await hashOwners()
        console.log('Done')
        process.exit(0)
    } catch (err) {
        console.error(err)
        process.exit(1)
    }
}

main()
