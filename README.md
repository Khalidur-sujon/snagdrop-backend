# SnagDrop — Backend

Backend API for **SnagDrop**, a limited-time flash offer voucher claiming and redemption platform.

## Overview

- **Merchant Campaigns:** Merchants create time-bound discount campaigns with a fixed pool of unique voucher codes and a shareable slug link.
- **Customer Claims:** Customers claim a single voucher code via the campaign link without requiring an account.
- **Redemption Verification:** Merchants verify and mark claimed codes as redeemed before campaign expiration.

## Core Engineering Focus

- **Concurrency Control:** Preventing overselling and race conditions under concurrent claim traffic using database transactions and row-level locking.
- **Data Integrity:** Enforcing strict relational constraints, composite uniqueness, and schedule validation.
- **Caching & High Traffic Handling:** Using Redis to reduce repeated read/claim load on the database during flash spikes.
- **Scheduled Maintenance:** Using cron jobs to automatically handle expired campaigns and stale code states.

## Tech Stack

- **Runtime & Framework:** Node.js, NestJS, TypeScript
- **Database:** PostgreSQL
- **Cache & Speed Layer:** Redis
- **Background / Scheduled Tasks:** Cron Jobs
