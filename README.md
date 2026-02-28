
# Bitespeed Identity Reconciliation

## Setup

1. npm install
2. npx prisma migrate dev --name init
3. npm run dev

## Endpoint

POST /identify

Body:
{
  "email": "string (optional)",
  "phoneNumber": "string (optional)"
}
