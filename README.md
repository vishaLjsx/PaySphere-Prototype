# PaySphere

A digital wallet prototype. Users sign up, check their balance, and send play money to each other by email. No real money is involved.

Based on [vinit-solanki/PaySphere-Prototype](https://github.com/vinit-solanki/PaySphere-Prototype). The original app is their work. My changes are listed below.

## What I changed

- **Protected accounts:** users can view, deposit to and withdraw from only their own account. Searching for users now needs a login.
- **Blocked bad transfers:** the server rejects zero, negative and invalid amounts, unknown recipients, and transfers to yourself.
- **Secured sign-up:** the server now checks the email, name and password, and no longer sends the password hash back to the browser.
- **Added transfers by email:** transfers used to need the recipient's user ID, which the website never showed.
- **Cleaned up logging:** turned off database query logs that printed emails and password hashes.
- **Added a local setup:** one command starts MongoDB, the backend and the website.

## Features

- Sign up and sign in with JWT authentication and bcrypt-hashed passwords
- Start with a play balance of 1,000
- Check your balance
- Send play money by email, with a confirmation step

## How a transfer works

Each transfer runs inside a MongoDB transaction:

1. Check that the sender has enough balance and the recipient has an account.
2. Take the amount from the sender.
3. Add it to the recipient.
4. Save both changes together.

If any step fails, neither balance changes.

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, Axios |
| Backend | Node.js, Express, Mongoose, Zod, JWT |
| Database | MongoDB |

## Run it locally

You need Node.js 20.19 or newer. You don't need to install MongoDB: the first run may download it.

1. Clone the project and install its packages:

   ```bash
   git clone https://github.com/vishaLjsx/PaySphere-Prototype.git
   cd PaySphere-Prototype
   npm install --prefix backend
   npm install --prefix frontend
   npm install --prefix local-dev
   ```

2. Create a file named `.env` in the main project folder:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27019/paysphere?replicaSet=rs0
   JWT_SECRET=replace-with-a-long-random-string
   ```

3. Start everything:

   ```bash
   npm start --prefix local-dev
   ```

4. Open http://localhost:5173. The backend runs on http://localhost:3000.

To try a transfer, create two accounts and send money from one to the other.

Press `Ctrl+C` to stop. Your data stays in a `.paysphere-data` folder in your home folder.

## API routes

All routes start with `/api/v1`. Routes marked "Yes" need an `Authorization: Bearer <token>` header.

| Method | Route | Purpose | Login needed |
| --- | --- | --- | --- |
| POST | `/users/signup` | Create an account | No |
| POST | `/users/signin` | Sign in and get a token | No |
| PUT | `/users` | Update your details | Yes |
| GET | `/users/bulk?filter=name` | Search users by name | Yes |
| GET | `/account/balance` | Get your balance | Yes |
| POST | `/account/transfer` | Send play money by email | Yes |
| POST | `/users/:userId/deposit` | Add play money to your account | Yes |
| POST | `/users/:userId/withdraw` | Take play money out of your account | Yes |

Example transfer body:

```json
{ "to": "friend@example.com", "amount": 50 }
```

## Project structure

```text
frontend/    React website
backend/     Express API, database models and transfer logic
local-dev/   Script that runs everything locally
```

## Known limitations

- This is a learning prototype and is not safe for real money.
- Transfers are not saved to a transaction history yet.
- There are no automated tests yet.

## Credits

Original project by [vinit-solanki](https://github.com/vinit-solanki).
