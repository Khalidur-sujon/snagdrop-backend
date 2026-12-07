## 002. Campaign Creation, Code Generation, Concurrency & Error Handling

### Context

When creating a campaign in SnagDrop, the system saves the campaign and generates unique discount codes right away. Doing this without clear rules can cause half-saved data if something fails midway, duplicate conflicts when requests overlap, slow performance when code counts are high, or confusing error messages for users.

## Decision

1. **Generate and insert discount codes in batches inside one transaction:** Create the campaign and insert all unique discount codes in chunks (`1000` rows per batch) inside a single database transaction. If any step fails, everything rolls back cleanly so no campaign is left without its codes.
2. **Avoid locking or uniqueness on campaign title and slug collisions:** Do not make campaign `title` unique because a merchant can reuse the same title next year. Add a random 4-byte suffix to `slug` so slugs rarely collide without needing heavy locks now. If merchant-level rules (like active campaign limits) are added later, use a transaction lock (`pg_advisory_xact_lock`) per merchant.
3. **Keep `23505` error handling simple with a generic duplicate message:** Map PostgreSQL `23505` errors to a clear generic duplicate message (`DUPLICATE_KEY_VIOLATION`) instead of guessing which specific rule failed inside the helper. When multiple unique keys exist, add a short comment in code listing the keys so anyone reading it knows what can conflict. Debug exact duplicate keys from database checks, logs, or temporary local error output when needed.

### Examples

**Successful Campaign Creation (`201 Created`)**

```json
{
	"code": 201,
	"message": "Campaign created successfully",
	"data": {
		"id": "cmp_0193c8f4-4a2b-7d9c-81e2-1234567890ab",
		"title": "Winter Coffee Deal",
		"slug": "winter-coffee-deal-9f4a2c10",
		"totalQuantity": 2500,
		"createdAt": "2026-12-07T06:57:00.000Z",
		"updatedAt": "2026-12-07T06:57:00.000Z"
	}
}
```

**Duplicate Key Error (`409 Conflict`)**

```json
{
	"code": 409,
	"message": "Duplicate key violation.",
	"error": {
		"type": "DUPLICATE_KEY_VIOLATION",
		"details": null
	},
	"meta": {
		"timestamp": "2026-12-07T06:57:00.000Z"
	}
}
```

## Trade-offs

- **Benefits:** All-or-nothing database safety during campaign creation, fast chunked inserts and pre-allocated random bytes for code generation, freedom to reuse campaign titles later, and simple error helper code without extra branching.
- **Costs:** Creating a large number of codes inside one transaction holds database connections longer and uses more memory/time under heavy traffic or sudden spikes (such as 10M requests), while a generic duplicate error message does not show which exact field caused the conflict until checked in the database or logs.
