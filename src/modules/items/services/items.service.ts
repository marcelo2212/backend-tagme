import {
  Injectable,
  NotFoundException,
  Logger,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Item } from '../entities/item.entity';
import { CreateItemDto } from '../dto/create-item.dto';
import { UpdateItemDto } from '../dto/update-item.dto';
import { PaginationDto } from '../dto/pagination.dto';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { MinioService } from '../../../config/minio.service';
import { ObjectId } from 'mongodb';

@Injectable()
export class ItemsService {
  private readonly logger = new Logger(ItemsService.name);

  constructor(
    @InjectRepository(Item)
    private itemsRepository: Repository<Item>,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private minioService: MinioService,
  ) {}

  async create(
    createItemDto: CreateItemDto,
    file?: Express.Multer.File,
  ): Promise<Item> {
    this.logger.log('Criando um novo produto', { titulo: createItemDto.titulo });

    let urlImagem = '';

    if (file) {
      try {
        urlImagem = await this.minioService.uploadFile(
          file.buffer,
          file.originalname,
          file.mimetype,
        );
      } catch (error) {
        this.logger.error('Erro ao enviar o arquivo', error);
        throw new BadRequestException('Falha ao enviar o arquivo');
      }
    }

    const item = this.itemsRepository.create({
      ...createItemDto,
      urlImagem: urlImagem || createItemDto.urlImagem || '',
    });

    const savedItem = await this.itemsRepository.save(item);

    await this.clearItemsCache();

    this.logger.log('Produto criado com sucesso: ', { id: savedItem.id });
    return savedItem;
  }

  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponseDto> {
    const { page, limit } = paginationDto;
    const cacheKey = `items:page:${page}:limit:${limit}`;

    const cachedResult = await this.cacheManager.get<PaginatedResponseDto>(cacheKey);
    if (cachedResult) {
      this.logger.log('Produtos recuperados no cache', { page, limit });
      return cachedResult;
    }

    const [items, total] = await this.itemsRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    const result: PaginatedResponseDto = {
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.cacheManager.set(cacheKey, result, 300000);

    this.logger.log('Produtos recuperado do banco de dados', { page, limit, total });
    return result;
  }

  async findOne(id: string): Promise<Item> {
    if (!ObjectId.isValid(id)) {
      throw new BadRequestException('Formato do ID inválido');
    }

    const cacheKey = `item:${id}`;

    const cachedItem = await this.cacheManager.get<Item>(cacheKey);
    if (cachedItem) {
      this.logger.log('Produtos recupado do cache', { id });
      return cachedItem;
    }

    const item = await this.itemsRepository.findOne({
      where: { _id: new ObjectId(id) },
    });

    if (!item) {
      throw new NotFoundException(`ID do produto ${id} não existe`);
    }

    await this.cacheManager.set(cacheKey, item, 300000);

    this.logger.log('Produto recupado do banco de dados', { id });
    return item;
  }

  async update(
    id: string,
    updateItemDto: UpdateItemDto,
    file?: Express.Multer.File,
  ): Promise<Item> {
    if (!ObjectId.isValid(id)) {
      throw new BadRequestException('Formato do ID inválido');
    }

    const existingItem = await this.findOne(id);

    let urlImagem = existingItem.urlImagem;

    if (file) {
      try {

        if (existingItem.urlImagem) {
          const oldFileName = this.minioService.extractFileNameFromUrl(
            existingItem.urlImagem,
          );
          await this.minioService.deleteFile(oldFileName);
        }

        urlImagem = await this.minioService.uploadFile(
          file.buffer,
          file.originalname,
          file.mimetype,
        );
      } catch (error) {
        this.logger.error('Erro ao atualizar o arquivo', error);
        throw new BadRequestException('Falha para atualizar o arquivo');
      }
    }

    const updateData = {
      ...updateItemDto,
      ...(file && { urlImagem }),
    };

    await this.itemsRepository.update({ _id: new ObjectId(id) }, updateData);

    const updatedItem = await this.itemsRepository.findOne({
      where: { _id: new ObjectId(id) },
    });

    await this.clearItemCache(id);
    await this.clearItemsCache();

    this.logger.log('Produto atualizado com sucesso', { id });
    return updatedItem;
  }

  async remove(id: string): Promise<void> {
    if (!ObjectId.isValid(id)) {
      throw new BadRequestException('Formato do ID inválido');
    }

    const item = await this.findOne(id);

    if (item.urlImagem) {
      try {
        const fileName = this.minioService.extractFileNameFromUrl(item.urlImagem);
        await this.minioService.deleteFile(fileName);
      } catch (error) {
        this.logger.warn('Falha a excluir a imagem do bucket', error);
      }
    }

    const result = await this.itemsRepository.delete({ _id: new ObjectId(id) });

    if (result.affected === 0) {
      throw new NotFoundException(`ID do produto ${id} não existe`);
    }

    await this.clearItemCache(id);
    await this.clearItemsCache();

    this.logger.log('Produto deletado com sucesso', { id });
  }

  private async clearItemCache(id: string): Promise<void> {
    await this.cacheManager.del(`item:${id}`);
  }

  private async clearItemsCache(): Promise<void> {
    try {

      const store = (this.cacheManager as any).store;
      if (store && store.client) {
        const redisClient = store.client;

        const keys = await redisClient.keys('items:page:*');
        if (keys && keys.length > 0) {

          await redisClient.del(...keys);
          this.logger.log(`Cache de paginação ${keys.length} limpo com sucesso.`);
        }
      } else {

        const keys = await (store as any).keys?.('items:page:*');
        if (keys && keys.length > 0) {
          await Promise.all(keys.map((key) => this.cacheManager.del(key)));
        }
      }
    } catch (error) {
      this.logger.warn('Falha ao limpar o cache', error);

    }
  }
}