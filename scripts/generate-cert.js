#!/usr/bin/env node
import fs from "fs";
import { execSync } from "child_process";
import path from "path";
import os from "os";

const certDir = path.join(process.cwd(), "cert");

if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir);
  console.log("Created cert directory");
} else {
  console.log("Cert directory already exists");
}

const keyPath = path.join(certDir, "key.pem");
const csrPath = path.join(certDir, "csr.pem");
const certPath = path.join(certDir, "cert.pem");

if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  console.log("Certificate already exists. Skipping generation.");
  process.exit(0);
}

try {
  console.log("Generating private key...");
  execSync(`openssl genrsa -out "${keyPath}" 2048`, { stdio: "inherit" });

  console.log("Generating CSR...");
  execSync(
    `openssl req -new -key "${keyPath}" -out "${csrPath}" -subj "/CN=localhost"`,
    { stdio: "inherit" },
  );

  console.log("Signing certificate...");
  execSync(
    `openssl x509 -req -in "${csrPath}" -signkey "${keyPath}" -out "${certPath}" -days 365`,
    { stdio: "inherit" },
  );

  console.log("Self-signed certificate generated successfully!");
} catch (err) {
  console.error("Error generating certificate:", err);
  process.exit(1);
}
