import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "./index";

async function main() {
  await migrate(db, { migrationsFolder: "src/db/migrations" });
  console.log("migrations applied");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
