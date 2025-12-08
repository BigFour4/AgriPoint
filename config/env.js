import { config } from "dotenv";
config({ path: `.env.${process.env.NODE_ENV || "development"}` });

export const {
  PORT,
  DB_URL,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  FRONTEND,
  NODE_ENV,
  CERT_PATH,
  KEY_PATH,
} = process.env;
