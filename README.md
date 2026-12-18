# Student Clearance Management System API

## NestJS/Render stack

The Render deployment stack is in `nest-app/` and uses NestJS, Prisma, and PostgreSQL.

- Local setup: copy `nest-app/.env.example` to `nest-app/.env`, set the Neon `DATABASE_URL`, and set `APP_KEY`.
- Neon: create/select a Neon PostgreSQL database and copy its connection string (including `sslmode=require`) into Render's `DATABASE_URL` environment variable. Do not use a Neon password in source code or commit it.
- Render: create the Blueprint from [render.yaml](render.yaml), then set `DATABASE_URL` in the Render environment settings. The blueprint no longer creates a separate Render database.
- Install/build: `cd nest-app && npm ci && npm run prisma:generate && npm run build`
- Initialize the database: `npm run prisma:deploy`
- Start: `npm run start:prod`
- API health: `http://localhost:3000/api/health`
- Swagger: `http://localhost:3000/docs`

For deployment, the service root `/` redirects to `/docs`, so the Render web-service URL can be submitted as the API documentation link. `/docs` is the Swagger UI and `/api/health` is the health endpoint.

Deploy from the repository root using [render.yaml](render.yaml). Render creates the PostgreSQL database and injects `DATABASE_URL`; `APP_KEY` is generated automatically. The web service runs Prisma migrations and starts the NestJS API. A Render account and repository connection are required; this environment cannot provision or authorize your Render account.

The original PHP/XAMPP implementation remains in the repository for reference.

REST API for students to submit clearance requests and for departmental officers to review them. Built with PHP 8.1+ (PDO) and MySQL/MariaDB for the XAMPP environment.

## Problem and objectives (assessment Task 1)

Paper-based clearance creates delays, repeated visits and poor visibility of which departments have approved a student. SCMS provides one online request, department-by-department reviews, and a current request status. Intended users are students, department officers and administrators.

Core requirements: students register and submit/view their own requests; officers view and decide approvals for their assigned department; administrators manage users and departments and oversee requests; the API validates data and restricts access by role.

## Local setup

1. Start Apache and MySQL in XAMPP. Import `database/schema.sql` using phpMyAdmin or the MySQL client.
2. Copy `.env.example` to `.env`; set database credentials and a unique random `APP_KEY` of 32+ characters. Set `APP_DEBUG=false` outside local development. Keep `.env` private.
3. Add initial departments (adjust to the institution):

```sql
INSERT INTO departments(name,description) VALUES
('Finance','Fees and financial obligations'),('Library','Library materials'),
('ICT','ICT equipment and accounts'),('Hostel','Residence clearance');
```

4. Create the first administrator from the project directory: `php scripts/create_admin.php`. The script prompts for credentials and stores a password hash.
5. Set the Apache document root to `public/` for deployment. In XAMPP, the local base URL is commonly `http://localhost/Student_Clearance/public`.

No Composer dependencies are required. The PHP PDO MySQL extension and Apache `mod_rewrite` must be enabled. Responses use JSON; send `Content-Type: application/json` for request bodies. Open Swagger UI at `http://127.0.0.1:8000/swagger.html` while the local PHP server is running. Swagger UI assets load from unpkg, so the browser needs internet access.

## Authentication and access

Register a student with `POST /api/auth/register`, then use `POST /api/auth/login`. Send the returned token as `Authorization: Bearer <token>`. Tokens are HMAC signed and expire after `TOKEN_TTL` seconds (3600 by default). Passwords use PHP's `password_hash`/`password_verify`. SQL uses PDO prepared statements. Students are scoped to their own records; officers can review approvals only for their assigned department; administrators manage the system.

Create officer accounts with the admin API and set `department_id` to the officer's department. Public registration creates student accounts only.

## API endpoint summary

All endpoints are prefixed `/api`. Full OpenAPI document: `docs/openapi.yaml`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Service health |
| POST | `/auth/register` | Public | Register student plus profile |
| POST | `/auth/login` | Public | Sign in and receive token |
| GET | `/me` | Signed in | Current account/profile |
| GET, POST | `/departments` | Signed in; admin for POST | List/create departments |
| GET, PUT/PATCH, DELETE | `/departments/{id}` | Signed in; admin for changes | Read/update/deactivate department |
| GET | `/students` | Admin, officer | List student profiles |
| GET, PUT/PATCH, DELETE | `/students/{id}` | Owner/admin; DELETE admin | Read/update/delete student |
| GET, POST | `/requests` | Signed in; POST student | List own/all requests or submit |
| GET, PUT/PATCH, DELETE | `/requests/{id}` | Owner/admin; status change admin | Read/update status/delete request |
| GET | `/approvals` | Officer, admin | List department/all approvals |
| GET, PUT/PATCH | `/approvals/{id}` | Assigned officer/admin | Read or decide approval |
| GET, POST | `/users` | Admin | List/create accounts |
| GET, PUT/PATCH, DELETE | `/users/{id}` | Admin | Read/update/delete account |

Successful responses have `{ "success": true, "message": "...", "data": ... }`. Errors return `{ "success": false, "message": "..." }` and optional `errors`; common codes are 201 created, 200 success, 401 unauthenticated, 403 forbidden, 404 missing route/resource, 409 duplicate, 422 validation failure and 500 server failure.

### Example calls

```http
POST /api/auth/register
Content-Type: application/json

{"name":"Amina Student","email":"amina@example.com","password":"change-this-password","student_number":"KC-2026-001","program":"Information Technology","faculty":"ICT","academic_year":"Year 3"}
```

```http
POST /api/requests
Authorization: Bearer <token>
Content-Type: application/json

{"clearance_period":"2026"}
```

```http
PATCH /api/approvals/1
Authorization: Bearer <officer-token>
Content-Type: application/json

{"status":"approved","remarks":"No outstanding library materials."}
```

## Deployment notes

Deploy the `public/` directory as the web root, provision MySQL and import the schema, configure production environment variables, enable HTTPS, restrict CORS to the actual client origin, and set `APP_DEBUG=false`. A public deployment host/account was not supplied, so no external service has been provisioned. Use `/api/health` to demonstrate the running service after deployment.

## Assessment mapping

Task 1: this section. Task 2: `database/schema.sql` and `docs/erd.md`. Tasks 3-5: `public/index.php`, `app/bootstrap.php`, and `docs/openapi.yaml`. Task 7: deployment notes above. Task 8: use this README and the endpoint examples as a demo outline. The provided assessment numbering skips Task 6; this project preserves the given numbering.
