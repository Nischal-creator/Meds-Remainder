require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const app = express();
app.use(cors()); // Allow all origins, all methods, all headers
app.use(express.json({ limit: '10mb' }));

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// Register user
app.post('/api/register', async (req, res) => {
    const { full_name, password, profile_pic } = req.body;
    const password_hashed = await bcrypt.hash(password, 10);
    try {
        await pool.query(
            'INSERT INTO medic_data (full_name, password_hashed, profile_pic) VALUES ($1, $2, $3)',
            [full_name, password_hashed, profile_pic]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add medicine
app.post('/api/add-medicine', async (req, res) => {
    const { full_name, medicine_name, dosages, time_take } = req.body;
    try {
        // Find existing medicines for this user
        const result = await pool.query(
            'SELECT medicine_name, dosages, time_take FROM medic_data WHERE full_name = $1',
            [full_name]
        );
        let new_meds = medicine_name;
        let new_dosages = dosages;
        let new_times = time_take;
        if (result.rows.length > 0) {
            // Append new medicine info as comma separated
            new_meds = [result.rows[0].medicine_name, medicine_name].filter(Boolean).join(',');
            new_dosages = [result.rows[0].dosages, dosages].filter(Boolean).join(',');
            new_times = [result.rows[0].time_take, time_take].filter(Boolean).join(',');
            await pool.query(
                'UPDATE medic_data SET medicine_name=$1, dosages=$2, time_take=$3 WHERE full_name=$4',
                [new_meds, new_dosages, new_times, full_name]
            );
            console.log(`Medicine updated for user ${full_name}: ${medicine_name}`);
        } else {
            await pool.query(
                'INSERT INTO medic_data (full_name, medicine_name, dosages, time_take) VALUES ($1, $2, $3, $4)',
                [full_name, medicine_name, dosages, time_take]
            );
            console.log(`New medicine inserted for user ${full_name}: ${medicine_name}`);
        }
        res.json({ success: true });
    } catch (err) {
        console.error('Error inserting/updating medicine:', err);
        res.status(500).json({ error: err.message });
    }
});

// Edit a medicine (by index)
app.post('/api/edit-medicine', async (req, res) => {
    const { full_name, index, medicine_name, dosages, time_take } = req.body;
    try {
        const result = await pool.query(
            'SELECT medicine_name, dosages, time_take FROM medic_data WHERE full_name = $1',
            [full_name]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });

        let names = (result.rows[0].medicine_name || '').split(',');
        let doses = (result.rows[0].dosages || '').split(',');
        let times = (result.rows[0].time_take || '').split(',');

        names[index] = medicine_name;
        doses[index] = dosages;
        times[index] = time_take;

        await pool.query(
            'UPDATE medic_data SET medicine_name=$1, dosages=$2, time_take=$3 WHERE full_name=$4',
            [names.join(','), doses.join(','), times.join(','), full_name]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete a medicine (by index)
app.post('/api/delete-medicine', async (req, res) => {
    const { full_name, index } = req.body;
    try {
        const result = await pool.query(
            'SELECT medicine_name, dosages, time_take FROM medic_data WHERE full_name = $1',
            [full_name]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });

        let names = (result.rows[0].medicine_name || '').split(',');
        let doses = (result.rows[0].dosages || '').split(',');
        let times = (result.rows[0].time_take || '').split(',');

        names.splice(index, 1);
        doses.splice(index, 1);
        times.splice(index, 1);

        await pool.query(
            'UPDATE medic_data SET medicine_name=$1, dosages=$2, time_take=$3 WHERE full_name=$4',
            [names.join(','), doses.join(','), times.join(','), full_name]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
    const { full_name, password } = req.body;
    try {
        const result = await pool.query(
            'SELECT password_hashed, profile_pic FROM medic_data WHERE full_name = $1',
            [full_name]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const user = result.rows[0];
        const match = await bcrypt.compare(password, user.password_hashed);
        if (!match) {
            return res.status(401).json({ error: 'Invalid password' });
        }
        res.json({ success: true, profile_pic: user.profile_pic });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get medicines for a user
app.get('/api/get-medicines', async (req, res) => {
    const { full_name } = req.query;
    try {
        const result = await pool.query(
            'SELECT medicine_name, dosages, time_take FROM medic_data WHERE full_name = $1',
            [full_name]
        );
        if (result.rows.length === 0) {
            return res.json({});
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(5050, () => console.log('Server running on port 5050'));