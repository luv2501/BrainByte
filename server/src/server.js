import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/db.js";
import { getJwtSecret } from "./utils/jwt.js";

const PORT = process.env.PORT || 5000;

// Fail fast in production if critical secrets are invalid
getJwtSecret();

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`BrainByte server running on port ${PORT}`);
  });
});
