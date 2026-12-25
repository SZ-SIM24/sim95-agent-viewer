import crypto from "node:crypto";

const EXPECTED = {
  version: 1,
  kdf: "PBKDF2-SHA256",
  iterations: 310000
};

export function validateEnvelope(envelope) {
  if (!envelope || typeof envelope !== "object") {
    throw new Error("Encrypted snapshot has an invalid format.");
  }
  if (envelope.v !== EXPECTED.version) {
    throw new Error("Unsupported encrypted snapshot version.");
  }
  if (envelope.kdf !== EXPECTED.kdf) {
    throw new Error("Unsupported key derivation algorithm.");
  }
  if (envelope.iterations !== EXPECTED.iterations) {
    throw new Error("Unexpected PBKDF2 iteration count.");
  }
  for (const field of ["salt", "iv", "ciphertext"]) {
    if (typeof envelope[field] !== "string" || !envelope[field]) {
      throw new Error("Encrypted snapshot is missing " + field + ".");
    }
  }
}

export function decryptEnvelope(envelope, password) {
  validateEnvelope(envelope);
  const salt = Buffer.from(envelope.salt, "base64");
  const iv = Buffer.from(envelope.iv, "base64");
  const packed = Buffer.from(envelope.ciphertext, "base64");
  if (salt.length < 16 || iv.length < 12 || packed.length <= 16) {
    throw new Error("Encrypted snapshot parameters are invalid.");
  }
  const key = crypto.pbkdf2Sync(String(password), salt, envelope.iterations, 32, "sha256");
  const tag = packed.subarray(packed.length - 16);
  const data = packed.subarray(0, packed.length - 16);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(data), decipher.final()]);
  return JSON.parse(plaintext.toString("utf8"));
}

export function encryptEnvelope(payload, password) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(String(password), salt, EXPECTED.iterations, 32, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(payload), "utf8")),
    cipher.final(),
    cipher.getAuthTag()
  ]);
  return {
    v: 1,
    kdf: EXPECTED.kdf,
    iterations: EXPECTED.iterations,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    ciphertext: ciphertext.toString("base64")
  };
}
