const express = require("express");
const fs = require("node:fs");
const path = require("node:path");

const app = express();
const port = process.env.PORT || 3000;
const usersFilePath = path.resolve(__dirname, "users.json");

app.use(express.json());

// Helpers: every request reads from / writes to users.json with the fs module
const readUsers = () => {
  if (!fs.existsSync(usersFilePath)) {
    fs.writeFileSync(usersFilePath, "[]");
  }
  const data = fs.readFileSync(usersFilePath, "utf-8");
  return data.trim() ? JSON.parse(data) : [];
};

const writeUsers = (users) => {
  fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
};

// ======================================================================
// Question 1: Add a new user (make sure the email doesn't already exist)
// URL: POST /user
// ======================================================================
app.post("/user", (req, res) => {
  const { name, age, email } = req.body || {};
  if (!name || age === undefined || !email) {
    return res.status(400).json({ message: "name, age and email are required." });
  }

  const users = readUsers();
  const emailExists = users.find((user) => user.email === email);
  if (emailExists) {
    return res.status(409).json({ message: "Email already exists." });
  }

  const lastId = users.length ? Math.max(...users.map((user) => user.id)) : 0;
  users.push({ id: lastId + 1, name, age, email });
  writeUsers(users);

  return res.status(201).json({ message: "User added successfully." });
});

// ======================================================================
// Question 4: Get a user by name (name comes from the query string)
// URL: GET /user/getByName?name=ali
// (declared before GET /user/:id so "getByName" is not treated as an id)
// ======================================================================
app.get("/user/getByName", (req, res) => {
  const { name } = req.query;
  const users = readUsers();
  const user = users.find(
    (user) => user.name.toLowerCase() === String(name || "").toLowerCase()
  );
  if (!user) {
    return res.status(404).json({ message: "User name not found." });
  }
  return res.status(200).json(user);
});

// ======================================================================
// Question 6: Filter users by minimum age
// URL: GET /user/filter?minAge=25
// (declared before GET /user/:id so "filter" is not treated as an id)
// ======================================================================
app.get("/user/filter", (req, res) => {
  const minAge = Number(req.query.minAge);
  if (Number.isNaN(minAge)) {
    return res.status(400).json({ message: "minAge must be a number." });
  }

  const users = readUsers();
  const filteredUsers = users.filter((user) => user.age >= minAge);
  if (!filteredUsers.length) {
    return res.status(404).json({ message: "no user found" });
  }
  return res.status(200).json(filteredUsers);
});

// ======================================================================
// Question 5: Get all users from the JSON file
// URL: GET /user
// ======================================================================
app.get("/user", (req, res) => {
  const users = readUsers();
  return res.status(200).json(users);
});

// ======================================================================
// Question 7: Get a user by ID
// URL: GET /user/:id
// ======================================================================
app.get("/user/:id", (req, res) => {
  const { id } = req.params;
  const users = readUsers();
  const user = users.find((user) => user.id === Number(id));
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }
  return res.status(200).json(user);
});

// ======================================================================
// Question 2: Update a user's name, age or email by ID (ID from params)
// URL: PATCH /user/:id
// ======================================================================
app.patch("/user/:id", (req, res) => {
  const { id } = req.params;
  const users = readUsers();
  const userIndex = users.findIndex((user) => user.id === Number(id));
  if (userIndex === -1) {
    return res.status(404).json({ message: "User ID not found." });
  }

  const allowedFields = ["name", "age", "email"];
  const fieldsToUpdate = Object.keys(req.body || {}).filter((key) =>
    allowedFields.includes(key)
  );
  if (!fieldsToUpdate.length) {
    return res.status(400).json({ message: "Send name, age or email to update." });
  }

  if (fieldsToUpdate.includes("email")) {
    const emailTaken = users.find(
      (user) => user.email === req.body.email && user.id !== Number(id)
    );
    if (emailTaken) {
      return res.status(409).json({ message: "Email already exists." });
    }
  }

  for (const field of fieldsToUpdate) {
    users[userIndex][field] = req.body[field];
  }
  writeUsers(users);

  return res.status(200).json({
    message: `User ${fieldsToUpdate.join(", ")} updated successfully.`,
  });
});

// ======================================================================
// Question 3: Delete a user by ID (ID from the optional param or the body)
// URL: DELETE /user{/:id}
// ======================================================================
app.delete("/user{/:id}", (req, res) => {
  const id = req.params.id ?? req.body?.id;
  const users = readUsers();
  const userIndex = users.findIndex((user) => user.id === Number(id));
  if (userIndex === -1) {
    return res.status(404).json({ message: "User ID not found." });
  }

  users.splice(userIndex, 1);
  writeUsers(users);

  return res.status(200).json({ message: "User deleted successfully." });
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
