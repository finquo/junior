import { sql } from "drizzle-orm";
import { db } from "@/services";

const id = "";

const deleted = await db.execute(sql`
  delete from drizzle.__drizzle_migrations
  where id = ${id}
  returning id, hash, created_at
`);

if (deleted.length === 0) {
	console.log(`No migration found with id ${id}`);
} else {
	console.log("Deleted:");
	console.table(deleted);
}

process.exit(0);
