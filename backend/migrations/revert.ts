import { sql } from "drizzle-orm";
import { db } from "@/services";

const query = ``;

await db.execute(sql.raw(query));

console.log("reverted");

process.exit(0);
