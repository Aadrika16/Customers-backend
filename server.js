const express = require('express');
const sqlite3 = require('sqlite3');
const cors = require('cors');
const {open} = require('sqlite'); 
const path = require('path'); 
const bcrypt = require('bcrypt');
const dbPath = path.join(__dirname , 'customer.db'); 
const app = express(); 
app.use(express.json());
app.use(cors()); 
let db = null;
const initializeDBAndServer = async () => {
    try {
         db = await open({
            filename: dbPath,
            driver: sqlite3.Database
        });
        app.listen(3000, () => {
            console.log("Server is running on port 3000");
        });
    } catch (error) {
        console.error("Error initializing database and server:", error);
    }
};

initializeDBAndServer();

//post customer 
app.post('/customers', async (req, res) => {
  const { first_name, last_name, phone_number } = req.body;

  if (!first_name || !last_name || !phone_number) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    const result = await db.run(
      `INSERT INTO customers (first_name, last_name, phone_number) VALUES (?, ?, ?)`,
      [first_name, last_name, phone_number]
    );
    res.status(201).json({ message: "Customer added successfully", id: result.lastID });
  } catch (error) {
    console.error("Error adding customer:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


// PUT - Update customer
app.put('/customers/edit/:id', async (req, res) => {
  const { id } = req.params;
  const { first_name, last_name, phone_number } = req.body;

  try {
    await db.run(
      `UPDATE customers SET first_name = ?, last_name = ?, phone_number = ? WHERE id = ?`,
      [first_name, last_name, phone_number, id]
    );
    res.status(200).json({ message: "Customer updated successfully" });
  } catch (error) {
    console.error("Error updating customer:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


//get all customers 
app.get('/customers', async (req, res) => {
  try {
    const customers = await db.all(`SELECT * FROM customers`);
    res.status(200).json(customers);
  } catch (error) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// DELETE - Remove customer
app.delete('/customers/:id', async (req, res) => {
  const { id } = req.params;

  try {
    await db.run(`DELETE FROM customers WHERE id = ?`, [id]);
    res.status(200).json({ message: "Customer deleted successfully" });
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Get single customer with addresses
// Get single customer with addresses
// Get customer by ID with their addresses
app.get("/customers/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const customerQuery = `SELECT * FROM customers WHERE id = ?`;
    const customer = await db.get(customerQuery, [id]);

    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }

    const addressQuery = `SELECT * FROM addresses WHERE customer_id = ?`;
    const addresses = await db.all(addressQuery, [id]);

    res.json({
      ...customer,
      addresses,
    });
  } catch (error) {
    console.error("Error fetching customer:", error);
    res.status(500).json({ error: "Failed to fetch customer details" });
  }
});


// ---------------- ADDRESS ROUTES ----------------

// POST - Add new address for a customer
app.post('/customers/:customerId/addresses', async (req, res) => {
  const { customerId } = req.params;
  const { address_details, city, state, pin_code } = req.body;

  if (!address_details || !city || !state || !pin_code) {
    return res.status(400).json({ error: "All address fields are required" });
  }

  try {
    const result = await db.run(
      `INSERT INTO addresses (customer_id, address_details, city, state, pin_code)
       VALUES (?, ?, ?, ?, ?)`,
      [customerId, address_details, city, state, pin_code]
    );
    res.status(201).json({ message: "Address added successfully", id: result.lastID });
  } catch (error) {
    console.error("Error adding address:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// GET - Fetch single address (for edit form)
app.get('/customers/:customerId/addresses/:addressId', async (req, res) => {
  const { customerId, addressId } = req.params;

  try {
    const address = await db.get(
      `SELECT * FROM addresses WHERE id = ? AND customer_id = ?`,
      [addressId, customerId]
    );

    if (!address) {
      return res.status(404).json({ error: "Address not found" });
    }

    res.json(address);
  } catch (error) {
    console.error("Error fetching address:", error);
    res.status(500).json({ error: "Failed to fetch address" });
  }
});

// PUT - Update address


app.put('/customers/:customerId/addresses/:addressId', async (req, res) => {
  const { customerId, addressId } = req.params;
  const { address_details, city, state, pin_code } = req.body;

  const result = await db.run(
    `UPDATE addresses
     SET address_details = ?, city = ?, state = ?, pin_code = ?
     WHERE id = ? AND customer_id = ?`,
    [address_details, city, state, pin_code, addressId, customerId]
  );

  if (result.changes === 0) {
    return res.status(404).json({ error: "Address not found or not updated" });
  }

  res.status(200).json({ message: "Address updated successfully" });
});
// DELETE - Remove address (optional, if you need it)
app.delete('/addresses/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.run(
      `DELETE FROM addresses WHERE id = ?`,
      [id]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: "Address not found" });
    }

    res.status(200).json({ message: "Address deleted successfully" });
  } catch (error) {
    console.error("Error deleting address:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});
