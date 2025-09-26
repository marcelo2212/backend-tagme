import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsService } from './services/items.service';
import { ItemsController } from './items.controller';
import { Item } from './entities/item.entity';
import { MinioService } from '../../config/minio.service';

@Module({
  imports: [TypeOrmModule.forFeature([Item])],
  controllers: [ItemsController],
  providers: [ItemsService, MinioService],
  exports: [ItemsService],
})
export class ItemsModule {}