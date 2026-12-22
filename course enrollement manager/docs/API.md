# LearnSpace REST API Reference

All endpoints accept and return `application/json`. Session auth uses an `HttpOnly; SameSite=Lax` cookie (`learnspace_session`) backed by the `sessions` table (or `Authorization: Bearer <token>`).

## Health & Authentication
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check & course count |
| `GET` | `/api/auth/me` | Public | Current user session + unread notification count |
| `POST` | `/api/auth/register` | Public | Register student account (PBKDF2-HMAC-SHA256) |
| `POST` | `/api/auth/login` | Public | Student login (`role = 'student'` enforced) |
| `POST` | `/api/admin/login` | Public | Admin login (`role = 'admin'` enforced) |
| `POST` | `/api/auth/logout` | Any | Destroy session & clear cookie |
| `PUT` | `/api/auth/profile` | Student | Update `fullName` and optional `phone` |

## Courses & Instructors
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/courses` | Public | List courses (`?q=&category=&tier=&level=&featured=true`) |
| `GET` | `/api/courses/<id>` | Public | Course details, instructor, syllabus, genuine reviews |
| `GET` | `/api/instructors` | Public | List all instructors with course counts & ratings |
| `GET` | `/api/instructors/<id>` | Public | Instructor profile & courses taught |

## Wishlist, Coupons & Enrollments
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/wishlist` | Student | List student's saved wishlist courses |
| `POST` | `/api/wishlist/toggle` | Student | Add/remove `{ courseId }` (unique per student) |
| `DELETE` | `/api/wishlist/<courseId>` | Student | Remove saved course |
| `POST` | `/api/coupons/validate` | Public/Student | Validate `{ code, courseId }`, return `₹` breakdown |
| `POST` | `/api/enroll` | Student | Demo checkout enrollment `{ courseId, couponCode? }` |
| `GET` | `/api/enrollments` | Student | List enrolled courses with progress & quiz status |

## Learning, Streak, Quiz & Automatic Certificates
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/learn/<courseId>` | Enrolled Student | Ordered lessons with locked/unlocked state |
| `POST` | `/api/learn/<courseId>/complete` | Enrolled Student | Complete `{ lessonId }` (enforces prerequisite order + IST streak) |
| `GET` | `/api/streak` | Student | Current/longest streak + 7-day IST activity calendar |
| `GET` | `/api/quiz/<courseId>` | Enrolled Student | Quiz questions (no answers exposed) + attempt history |
| `POST` | `/api/quiz/<courseId>/submit` | Enrolled Student | Grade answers, 70% pass rule, auto-issue certificate if eligible |
| `GET` | `/api/certificates` | Student | List student's automatically issued certificates |
| `GET` | `/api/certificates/<certId>` | Owner / Admin | Verify and read certificate |

## Reviews & Notifications
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/reviews/mine` | Student | List current student's reviews |
| `POST` | `/api/courses/<id>/reviews` | Enrolled Student | Create unique review (`1–5` stars + comment) |
| `PUT` | `/api/reviews/<id>` | Owner Student | Edit own review |
| `DELETE` | `/api/reviews/<id>` | Owner / Admin | Delete review |
| `POST` | `/api/reviews/<id>/report` | Authenticated | Flag review for admin moderation |
| `GET` | `/api/notifications` | Student | Chronological notifications + `unreadCount` |
| `POST` | `/api/notifications/<id>/read` | Owner Student | Mark single notification read |
| `POST` | `/api/notifications/read-all` | Student | Mark all notifications read |

## Admin Endpoints (`role = 'admin'` strictly enforced)
- `GET /api/admin/overview` — KPI summary
- `POST /api/admin/courses`, `PUT /api/admin/courses/<id>`, `DELETE /api/admin/courses/<id>`
- `GET /api/admin/courses/<id>/lessons`, `POST /api/admin/courses/<id>/lessons`, `DELETE /api/admin/lessons/<id>`
- `GET /api/admin/students`, `GET /api/admin/enrollments`
- `GET /api/admin/reviews`, `POST /api/admin/reviews/<id>/dismiss`
- `GET /api/admin/coupons`, `POST /api/admin/coupons`, `PUT /api/admin/coupons/<id>`
- `POST /api/admin/instructors`, `PUT /api/admin/instructors/<id>`
- `GET /api/admin/announcements`, `POST /api/admin/announcements` (broadcasts notification to all students)
