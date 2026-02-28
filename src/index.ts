import express from "express";
import { PrismaClient, Contact } from "@prisma/client";

const prisma = new PrismaClient();
const app = express();
app.use(express.json());

app.post("/identify", async (req, res) => {
  const { email, phoneNumber } = req.body;

  if (!email && !phoneNumber) {
    return res.status(400).json({ error: "Email or phoneNumber required" });
  }

  // 1️⃣ Find contacts matching email or phone
  const matchedContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { email: email || undefined },
        { phoneNumber: phoneNumber || undefined }
      ]
    },
    orderBy: { createdAt: "asc" }
  });

  // 2️⃣ If no matches → create new primary
  if (matchedContacts.length === 0) {
    const newContact = await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkPrecedence: "primary"
      }
    });

    return res.json({
      contact: {
        primaryContactId: newContact.id,
        emails: [newContact.email].filter(Boolean),
        phoneNumbers: [newContact.phoneNumber].filter(Boolean),
        secondaryContactIds: []
      }
    });
  }

  // 3️⃣ Get all related contacts (including linked chains)
  const primaryIds = new Set<number>();

  matchedContacts.forEach(contact => {
    if (contact.linkPrecedence === "primary") {
      primaryIds.add(contact.id);
    } else if (contact.linkedId) {
      primaryIds.add(contact.linkedId);
    }
  });

  const allPrimaryContacts = await prisma.contact.findMany({
    where: {
      id: { in: Array.from(primaryIds) }
    },
    orderBy: { createdAt: "asc" }
  });

  // Oldest primary becomes true primary
  const truePrimary = allPrimaryContacts[0];

  // 4️⃣ Convert other primaries to secondary
  for (let i = 1; i < allPrimaryContacts.length; i++) {
    await prisma.contact.update({
      where: { id: allPrimaryContacts[i].id },
      data: {
        linkPrecedence: "secondary",
        linkedId: truePrimary.id
      }
    });
  }

  // 5️⃣ Fetch all linked contacts
  const allLinkedContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { id: truePrimary.id },
        { linkedId: truePrimary.id }
      ]
    },
    orderBy: { createdAt: "asc" }
  });

  const emails = new Set<string>();
  const phoneNumbers = new Set<string>();

  allLinkedContacts.forEach(contact => {
    if (contact.email) emails.add(contact.email);
    if (contact.phoneNumber) phoneNumbers.add(contact.phoneNumber);
  });

  // 6️⃣ Create secondary if new info exists
  const isNewEmail = email && !emails.has(email);
  const isNewPhone = phoneNumber && !phoneNumbers.has(phoneNumber);

  if (isNewEmail || isNewPhone) {
    const newSecondary = await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkPrecedence: "secondary",
        linkedId: truePrimary.id
      }
    });

    if (newSecondary.email) emails.add(newSecondary.email);
    if (newSecondary.phoneNumber) phoneNumbers.add(newSecondary.phoneNumber);
  }

  // 7️⃣ Final fetch to ensure correct state
  const finalContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { id: truePrimary.id },
        { linkedId: truePrimary.id }
      ]
    },
    orderBy: { createdAt: "asc" }
  });

  return res.json({
    contact: {
      primaryContactId: truePrimary.id,
      emails: Array.from(
        new Set(finalContacts.map(c => c.email).filter(Boolean))
      ),
      phoneNumbers: Array.from(
        new Set(finalContacts.map(c => c.phoneNumber).filter(Boolean))
      ),
      secondaryContactIds: finalContacts
        .filter(c => c.linkPrecedence === "secondary")
        .map(c => c.id)
    }
  });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});