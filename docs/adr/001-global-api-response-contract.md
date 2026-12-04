## 001. Global API Response & Error Contract


### Context
Every SnagDrop API endpoint needs to return data and errors in the same predictable JSON format. Without a shared structure, frontend code becomes messy, error handling turns inconsistent, and API behavior gets harder to maintain as new features grow.

## Decision
1. **Use HTTP `code` instead of a `success` boolean:** Every response includes the exact HTTP status `code` (such as `200`, `201`, `400`, or `409`) and a clear `message` at the top level. This avoids mismatches where an HTTP status says `400` while a JSON field says `success: true`.
2. **Keep payloads separate from metadata:**
   - Successful data goes inside `data`.
   - Error details go inside `error` (`type` and `details`).
   - Extra context (such as pagination info for lists or `timestamp` for errors) goes inside `meta`.
3. **Use random UUIDs instead of sequential numbers:** Public IDs use standard UUID strings instead of auto-incrementing integers (`1`, `2`, `3`). This stops users from guessing record IDs or seeing how many records exist in the system.


### Standard Shapes

**Single Resource (`200` / `201`)**
```json
{
  "code": 201,
  "message": "Merchant registered successfully",
  "data": {
    "id": "mch_0193c8f4-7c2a-7b1e-9a4d-1234567890ab",
    "name": "admin123",
    "businessName": "Admin Store",
    "email": "admin123@email.com",
    "createdAt": "2026-12-03T05:08:00.000Z",
    "updatedAt": "2026-12-03T05:08:00.000Z"
  }
}
```


**Paginated List Success (200 OK)**
```json
{
  "code": 200,
  "message": "Vouchers fetched successfully",
  "data": [
    {
      "id": "vch_0193c8f4-9a1b-7c2d-8e3f-1234567890ab",
      "title": "20% Off Coffee",
      "discountPercent": 20,
      "createdAt": "2026-12-03T05:08:00.000Z",
      "updatedAt": "2026-12-03T05:08:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

**Business / Domain Error (4xx / 5xx)**
```json
{
  "code": 409,
  "message": "Email already exists",
  "error": {
    "type": "EMAIL_ALREADY_EXISTS",
    "details": null
  },
  "meta": {
    "timestamp": "2026-12-03T05:08:00.000Z"
  }
}
```

**Validation Error (400 Bad Request)**
```json
{
  "code": 400,
  "message": "Validation failed",
  "error": {
    "type": "VALIDATION_ERROR",
    "details": [
      {
        "field": "email",
        "message": "Invalid email address"
      }
    ]
  },
  "meta": {
    "timestamp": "2026-12-03T05:08:00.000Z"
  }
}
```

## Trade-offs
- **Benefits:** One consistent response shape across all routes, no conflict between HTTP status codes and response flags, safer public IDs that prevent record guessing, and clean separation between list items and pagination data.
- **Costs:** Every response needs a wrapper object (via a global interceptor and exception filter), and UUIDs take slightly more storage and index space than plain integers plus without resource prefixes, an ID alone does not tell you which table or entity it belongs to.