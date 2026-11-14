import dns from "dns/promises";
import { AppError } from "./app-error.js";

const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmailo.com": "gmail.com",
  "gmails.com": "gmail.com",
  "gmsil.com": "gmail.com",
  "gmaol.com": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yaho.co": "yahoo.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmailo.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "outlok.co": "outlook.com",
  "outlooook.com": "outlook.com",
};

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "guerrillamail.com",
  "guerrillamail.info",
  "trashmail.com",
  "yopmail.com",
  "sharklasers.com",
  "getnada.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
  "mailnesia.com",
  "discard.email",
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const error: NodeJS.ErrnoException = new Error("DNS lookup timed out");
      error.code = "MX_TIMEOUT";
      reject(error);
    }, ms);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

export async function assertUsableEmail(rawEmail: string): Promise<void> {
  const email = String(rawEmail).trim().toLowerCase();

  if (!EMAIL_REGEX.test(email)) {
    throw new AppError(
      "Please enter a valid email address",
      400,
      "INVALID_EMAIL",
    );
  }

  const domain = email.split("@")[1];

  const suggestion = DOMAIN_TYPOS[domain];
  if (suggestion) {
    throw new AppError(
      `"${domain}" looks like a typo. Did you mean @${suggestion}?`,
      400,
      "EMAIL_DOMAIN_TYPO",
    );
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    throw new AppError(
      "Temporary email addresses are not allowed. Please use your real email.",
      400,
      "DISPOSABLE_EMAIL",
    );
  }

  let records: { exchange: string; priority: number }[] | null = null;

  try {
    records = await withTimeout(dns.resolveMx(domain), 4000);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;

    if (code === "MX_TIMEOUT") return;

    if (
      code === "ENOTFOUND" ||
      code === "ENODATA" ||
      code === "ESERVFAIL" ||
      code === "ECONNREFUSED"
    ) {
      throw new AppError(
        `"${domain}" is not a valid email domain. Please check the address.`,
        400,
        "EMAIL_DOMAIN_INVALID",
      );
    }

    return;
  }

  if (!records || records.length === 0) {
    throw new AppError(
      `"${domain}" cannot receive emails. Please check the address.`,
      400,
      "EMAIL_DOMAIN_INVALID",
    );
  }
}
