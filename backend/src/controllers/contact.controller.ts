import type { Request, Response } from "express";

import { contactSchema } from "../schemas/contact.schema.js";
import { sendEmail } from "../utils/email.js";

export const submitContact = async (req: Request, res: Response) => {
  const validatedData = contactSchema.parse(req.body);

  const { name, email, subject, message } = validatedData;

  const recipient =
    process.env.CONTACT_EMAIL ||
    process.env.SMTP_FROM ||
    process.env.SMTP_USER ||
    "";

  await sendEmail({
    to: recipient,
    replyTo: email,
    subject: `[ProjectFlow Contact] ${subject}`,
    text: [
      "New message from the ProjectFlow contact form.",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      "",
      message,
    ].join("\n"),
  });

  return res.status(201).json({
    success: true,
    message: "Message received — we will get back to you soon",
  });
};
