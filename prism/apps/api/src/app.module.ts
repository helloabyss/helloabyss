import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { createDb } from "@prism/db";
import { AuthGuard } from "./common/auth.guard";
import { TenantDb } from "./common/tenant-db";
import { CONFIG, DB, loadConfig, OWNER_DB } from "./common/tokens";
import { AdminController } from "./modules/admin.controller";
import { AnalyticsController } from "./modules/analytics.controller";
import { ApprovalsController } from "./modules/approvals.controller";
import { AuthController } from "./modules/auth.controller";
import { ContractsController } from "./modules/contracts.controller";
import { GenomeService } from "./modules/genome.service";
import { GenomesController } from "./modules/genomes.controller";
import { MetaController } from "./modules/meta.controller";
import { PathwayService } from "./modules/pathway.service";
import { PathwaysController } from "./modules/pathways.controller";
import { PublicationsController } from "./modules/publications.controller";

export interface AppModuleOptions {
  databaseUrl: string;
  ownerDatabaseUrl: string;
}

export function buildAppModule(opts: AppModuleOptions) {
  @Module({
    controllers: [AuthController, MetaController, ContractsController, GenomesController, PathwaysController, ApprovalsController, PublicationsController, AnalyticsController, AdminController],
    providers: [
      { provide: CONFIG, useFactory: loadConfig },
      { provide: DB, useFactory: () => createDb(opts.databaseUrl).db },
      { provide: OWNER_DB, useFactory: () => createDb(opts.ownerDatabaseUrl, 2).db },
      TenantDb, GenomeService, PathwayService,
      { provide: APP_GUARD, useClass: AuthGuard },
    ],
  })
  class AppModule {}
  return AppModule;
}
