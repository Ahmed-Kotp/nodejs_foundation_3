# Assignment 3: Node Internals + Express CRUD

- **Part 1 (Node internals):** answers are in [part1-answers.md](part1-answers.md).
- **Part 2 (Express CRUD):** the API is in [index.js](index.js). Every route reads and writes [users.json](users.json) with the `fs` module; no data is kept in memory.
- **Postman collection (link):** https://www.postman.com/altimetry-observer-78848730-s-team/route-assignments/collection/maurm9b/assignment-3-users-crud
- **Postman collection (exported file):** [Assignment3.postman_collection.json](Assignment3.postman_collection.json)

## Run

```bash
npm install
npm start        # http://localhost:3000
```

## Endpoints

| # | Name | Method & URL |
|---|------|--------------|
| 1 | Add User | `POST /user` |
| 2 | Update User | `PATCH /user/:id` |
| 3 | Delete User | `DELETE /user{/:id}` (ID in params or body) |
| 4 | Get User By Name | `GET /user/getByName?name=ali` |
| 5 | Get All Users | `GET /user` |
| 6 | Filter Users By Minimum Age | `GET /user/filter?minAge=25` |
| 7 | Get User By ID | `GET /user/:id` |
