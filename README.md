# Bitespeed Identity Reconciliation

## Overview

This project implements the **Identity Reconciliation** backend task.

The service consolidates customer identities across multiple purchases by linking contacts based on shared email addresses or phone numbers.

It ensures:
- One primary contact per customer
- Secondary contacts linked correctly
- Oldest contact retained as primary during merges
- Idempotent responses

---

## Tech Stack

- Node.js
- TypeScript
- Express
- Prisma ORM
- SQLite

---

## Problem Statement

Customers may place multiple orders using different combinations of email and phone number.

This service:
- Identifies if the incoming request belongs to an existing customer
- Links new information as secondary contacts
- Merges multiple primary contacts when necessary
- Returns consolidated contact data

---

## API Endpoint

### POST /identify

### Request Body

```json
{
  "email": "string (optional)",
  "phoneNumber": "string (optional)"
}
```

At least one field must be present.

---

## Response Format

```json
{
  "contact": {
    "primaryContactId": number,
    "emails": string[],
    "phoneNumbers": string[],
    "secondaryContactIds": number[]
  }
}
```

---

## Identity Resolution Logic

1. If no matching contact exists → create new primary.
2. If one match exists → link as secondary if new data is provided.
3. If multiple primaries match → 
   - Oldest becomes primary
   - Others converted to secondary
   - All records consolidated.

---

## Local Setup Instructions

```bash
npm install
npx prisma migrate dev --name init
npm run dev
```

Server runs at:

```
http://localhost:3000
```

---

## Testing Example

```bash
curl -X POST http://localhost:3000/identify \
-H "Content-Type: application/json" \
-d '{"email":"george@hillvalley.edu","phoneNumber":"919191"}'
```

---

## Author

Kshitij Srivastava
