# Job Portal Backend API

Node.js/Express server for the Job Portal application with MySQL database.

## Fast demo deployment (Netlify, no database)

The `frontend/` directory is a self-contained static demo. It loads sample jobs from JavaScript and saves demo accounts and applications in each visitor's browser; the backend and MySQL are not used by this deployment.

1. Open [Netlify Drop](https://app.netlify.com/drop).
2. Drag the `frontend/` folder from this project into the page. Its `index.html` must be at the root of the uploaded folder.
3. Open the Netlify URL when the upload finishes. No build command, environment variables, or database setup is needed.

Demo sign-ins:

| Demo user ID | Email | Password |
| --- | --- | --- |
| `demo-user-001` (Aarav Sharma) | `aarav.sharma@freshhire.test` | `FreshHire@Aarav2026` |
| `demo-user-002` (Priya Nair) | `priya.nair@freshhire.test` | `FreshHire@Priya2026` |
| `demo-user-003` (Rohan Mehta) | `rohan.mehta@freshhire.test` | `FreshHire@Rohan2026` |

This is a public sample account, not a secure credential. Static-site source is visible to visitors. Applications and registered demo accounts (including their passwords) are stored only in the current browser and will not sync to another device. Resume files are not uploaded; only the selected filename is recorded. Do not enter real personal information or reuse a real password.

The backend and MySQL setup below are retained for local/server deployment; they are not part of the Netlify static demo.

## Setup Instructions

### Prerequisites
- Node.js (v16+)
- MySQL Server
- npm or yarn

### Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   
   Create a `.env` file in the root directory:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=job_portal
   DB_PORT=3306
   PORT=5000
   JWT_SECRET=your_jwt_secret_key_change_this
   NODE_ENV=development
   ```

3. **Create MySQL Database**
   
   ```sql
   CREATE DATABASE job_portal;
   ```

4. **Start the Server**
   
   Development mode (with auto-restart):
   ```bash
   npm run dev
   ```
   
   Production mode:
   ```bash
   npm start
   ```

   The server will run on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user (requires auth)

### Jobs
- `GET /api/jobs` - Get all active jobs
- `GET /api/jobs/:id` - Get specific job by ID
- `POST /api/jobs` - Create new job (requires auth)
- `PUT /api/jobs/:id` - Update job (requires auth)
- `DELETE /api/jobs/:id` - Delete job (requires auth)

### Applications
- `POST /api/applications/apply` - Apply for a job (requires auth)
- `GET /api/applications` - Get user's applications (requires auth)
- `GET /api/jobs/:jobId/applications` - Get applications for a job (requires auth)
- `PUT /api/applications/:applicationId/status` - Update application status (requires auth)

### Users
- `GET /api/users/profile` - Get user profile (requires auth)
- `PUT /api/users/profile` - Update user profile (requires auth)

## Project Structure

```
src/
├── config/
│   └── database.js          # Database configuration and initialization
├── controllers/
│   ├── authController.js    # Authentication logic
│   ├── jobController.js     # Job management logic
│   ├── applicationController.js  # Application handling
│   └── userController.js    # User profile management
├── routes/
│   ├── authRoutes.js        # Auth endpoints
│   ├── jobRoutes.js         # Job endpoints
│   ├── applicationRoutes.js # Application endpoints
│   └── userRoutes.js        # User endpoints
├── middleware/
│   └── auth.js              # JWT authentication middleware
└── server.js                # Express server setup
```

## Database Schema

### Users Table
- `id` (UUID, PK)
- `name` (varchar)
- `email` (varchar, unique)
- `password` (varchar)
- `qualification` (varchar)
- `phone` (varchar)
- `city` (varchar)
- `registered_at` (timestamp)
- `login_time` (timestamp)
- `logout_time` (timestamp)
- `last_active` (timestamp)

### Jobs Table
- `id` (UUID, PK)
- `title` (varchar)
- `company` (varchar)
- `company_description` (text)
- `location` (varchar)
- `type` (enum: Full-time, Part-time, Contract, Remote)
- `salary` (varchar)
- `description` (text)
- `requirements` (JSON)
- `required_qualification` (varchar)
- `posted` (timestamp)
- `status` (enum: active, closed, draft)
- `category` (varchar)
- `applicants` (int)
- `created_by` (UUID, FK to users)

### Applications Table
- `id` (UUID, PK)
- `user_id` (UUID, FK to users)
- `job_id` (UUID, FK to jobs)
- `applied_date` (timestamp)
- `status` (enum: pending, accepted, rejected)

## Frontend Integration

The Express server can serve the frontend for backend development. The Netlify demo described above is static-only and uses neither this server nor the API.

For local development, set `PORT` in `.env`, then open the frontend through the backend server.

## Deploying on Railway

The backend serves both the website and API, so deploy one Node.js service from the repository root and add a MySQL service to the same Railway project.

1. Create a Railway project from this GitHub repository.
2. Add a MySQL service.
3. In the Node.js service variables, map the MySQL service variables:
   ```env
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_USER=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   DB_NAME=${{MySQL.MYSQLDATABASE}}
   NODE_ENV=production
   JWT_SECRET=<generate a long random secret>
   ```
   Replace `MySQL` with the exact name of the database service if you renamed it. Railway supplies `PORT`; do not hardcode it.
4. Deploy the Node.js service and generate a public domain. Check `https://<your-domain>/health`.

The database tables are created when the app starts. Do not upload `.env` or paste local credentials into the deployment. Resume uploads currently use the app's local filesystem, so use demo files only; they may not survive redeployments.

To show sample jobs, import `seed-data.sql` into the newly created database. It clears existing users, jobs, and applications first, so only run it against a fresh demo database.

Railway's current pricing includes a one-time trial credit, then limited monthly free usage; its pricing page notes managed databases start on the Hobby plan. Check the [current pricing](https://railway.com/pricing) before deploying, especially if the final review is more than a short demo.

## Security Notes

- JWT tokens are required for authenticated endpoints
- Tokens expire after 24 hours
- Passwords are hashed using bcryptjs
- CORS is enabled for development (localhost:5173)

## Troubleshooting

1. **Database Connection Error**
   - Ensure MySQL is running
   - Check DB credentials in `.env`
   - Verify database exists

2. **CORS Error**
   - Make sure frontend is running on `http://localhost:5173`
   - Check CORS configuration in `server.js`

3. **JWT Token Issues**
   - Ensure `JWT_SECRET` is set in `.env`
   - Check token is being sent in Authorization header
   - Verify token hasn't expired

## Running Both Services

Terminal 1 (Backend):
```bash
cd job-portal-backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd design-post-panel
npm run dev
```

Both services will now be running and communicating with each other!
# job-portal-backend
