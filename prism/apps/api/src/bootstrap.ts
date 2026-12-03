import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { buildAppModule, type AppModuleOptions } from "./app.module";

export async function createApp(opts: AppModuleOptions, logger = true): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(buildAppModule(opts), { logger: logger ? ["error", "warn", "log"] : false });
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000", credentials: true });
  app.getHttpAdapter().getInstance().disable("x-powered-by");
  app.useBodyParser("json", { limit: "2mb" });
  return app;
}

export function openApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle("PRISM API")
    .setDescription("ADDIE-native Instructional Design OS — Phase 1. Every UI action is available here. Auth: Bearer JWT from POST /auth/login.")
    .setVersion("0.1.0")
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, config);
  for (const path of Object.values(doc.paths)) for (const op of Object.values(path)) (op as { security?: unknown }).security = [{ bearer: [] }];
  return doc;
}
