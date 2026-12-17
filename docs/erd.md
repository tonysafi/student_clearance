# Student Clearance Management System ERD

```mermaid
erDiagram
  DEPARTMENTS ||--o{ USERS : assigns
  USERS ||--o| STUDENTS : profile
  STUDENTS ||--o{ CLEARANCE_REQUESTS : submits
  CLEARANCE_REQUESTS ||--o{ CLEARANCE_APPROVALS : requires
  DEPARTMENTS ||--o{ CLEARANCE_APPROVALS : reviews
  USERS ||--o{ CLEARANCE_APPROVALS : officer
  DEPARTMENTS { bigint id PK string name UK boolean is_active }
  USERS { bigint id PK string email UK string role bigint department_id FK }
  STUDENTS { bigint id PK bigint user_id FK string student_number UK }
  CLEARANCE_REQUESTS { bigint id PK bigint student_id FK string request_number UK string status }
  CLEARANCE_APPROVALS { bigint id PK bigint clearance_request_id FK bigint department_id FK bigint officer_id FK string status }
```
