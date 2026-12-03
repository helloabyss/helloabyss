import { SwaggerModule } from "@nestjs/swagger";
import { createApp, openApiDocument } from "./bootstrap";

const app = await createApp({
  databaseUrl: process.env.DATABASE_URL ?? "postgres://prism_app:prism_app@localhost:5432/prism",
  ownerDatabaseUrl: process.env.DATABASE_OWNER_URL ?? "postgres://prism_owner:prism_owner@localhost:5432/prism",
});
SwaggerModule.setup("docs", app, openApiDocument(app));
const port = Number(process.env.API_PORT ?? 4000);
await app.listen(port);
console.log(`PRISM API on http://localhost:${port} (OpenAPI UI at /docs)`);
