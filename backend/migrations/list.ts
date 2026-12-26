import { sql } from "drizzle-orm";
import { db } from "@/services";

const rows = await db.execute(sql`
	select *
	from drizzle.__drizzle_migrations
	order by id
`);

console.table(rows);

process.exit(0);
