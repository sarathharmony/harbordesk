import { join } from 'path';
import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { HealthModule } from './health/health.module';
import { StudioModule } from './studio/studio.module';

const frontendDist = join(__dirname, '..', '..', 'frontend', 'dist');

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: frontendDist,
      exclude: ['/api/(.*)'],
    }),
    HealthModule,
    StudioModule,
  ],
})
export class AppModule {}
