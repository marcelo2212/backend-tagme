import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Repository } from 'typeorm';
import { Cache } from 'cache-manager';
import { ItemsService } from './items.service';
import { Item } from '../entities/item.entity';
import { MinioService } from '../../../config/minio.service';
import { CreateItemDto } from '../dto/create-item.dto';
import { UpdateItemDto } from '../dto/update-item.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ObjectId } from 'mongodb';

const mockRepository = () => ({
  create: jest.fn(),
  save: jest.fn(),
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

const mockCacheManager = () => ({
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  store: {
    keys: jest.fn(),
  },
});

const mockMinioService = () => ({
  uploadFile: jest.fn(),
  deleteFile: jest.fn(),
  extractFileNameFromUrl: jest.fn(),
});

describe('ItemsService', () => {
  let service: ItemsService;
  let repository: Repository<Item>;
  let cacheManager: Cache;
  let minioService: MinioService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ItemsService,
        {
          provide: getRepositoryToken(Item),
          useValue: mockRepository(),
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager(),
        },
        {
          provide: MinioService,
          useValue: mockMinioService(),
        },
      ],
    }).compile();

    service = module.get<ItemsService>(ItemsService);
    repository = module.get<Repository<Item>>(getRepositoryToken(Item));
    cacheManager = module.get<Cache>(CACHE_MANAGER);
    minioService = module.get<MinioService>(MinioService);
  });

  it('definido', () => {
    expect(service).toBeDefined();
  });

  describe('criacao', () => {
    it('deve criar um novo item com sucesso', async () => {
      const createItemDto: CreateItemDto = {
        titulo: 'teste produto',
        descricao: 'teste descricao',
      };

      const mockItem = {
        _id: new ObjectId(),
        titulo: createItemDto.titulo,
        descricao: createItemDto.descricao,
        urlImagem: '',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(repository, 'create').mockReturnValue(mockItem as any);
      jest.spyOn(repository, 'save').mockResolvedValue(mockItem as any);
      jest.spyOn(cacheManager as any, 'store').mockReturnValue({ keys: jest.fn().mockResolvedValue([]) });

      const result = await service.create(createItemDto);

      expect(repository.create).toHaveBeenCalledWith({
        ...createItemDto,
        urlImagem: '',
      });
      expect(repository.save).toHaveBeenCalledWith(mockItem);
      expect(result).toEqual(mockItem);
    });

    it('should create item with uploaded file', async () => {
      const createItemDto: CreateItemDto = {
        titulo: 'Test Item',
        descricao: 'Test Description',
      };

      const mockFile = {
        buffer: Buffer.from('test'),
        originalname: 'test.jpg',
        mimetype: 'image/jpeg',
      } as Express.Multer.File;

      const imageUrl = 'http://minio:9000/test-bucket/test.jpg';

      const mockItem = {
        _id: new ObjectId(),
        titulo: createItemDto.titulo,
        descricao: createItemDto.descricao,
        urlImagem: imageUrl,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(minioService, 'uploadFile').mockResolvedValue(imageUrl);
      jest.spyOn(repository, 'create').mockReturnValue(mockItem as any);
      jest.spyOn(repository, 'save').mockResolvedValue(mockItem as any);
      jest.spyOn(cacheManager as any, 'store').mockReturnValue({ keys: jest.fn().mockResolvedValue([]) });

      const result = await service.create(createItemDto, mockFile);

      expect(minioService.uploadFile).toHaveBeenCalledWith(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
      );
      expect(result.urlImagem).toBe(imageUrl);
    });
  });

  describe('findAll', () => {
    it('should return paginated items', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const mockItems = [
        {
          _id: new ObjectId(),
          titulo: 'Item 1',
          descricao: 'Description 1',
          urlImagem: '',
        },
        {
          _id: new ObjectId(),
          titulo: 'Item 2',
          descricao: 'Description 2',
          urlImagem: '',
        },
      ];

      jest.spyOn(cacheManager, 'get').mockResolvedValue(null);
      jest.spyOn(repository, 'findAndCount').mockResolvedValue([mockItems as any, 2]);
      jest.spyOn(cacheManager, 'set').mockResolvedValue(undefined);

      const result = await service.findAll(paginationDto);

      expect(repository.findAndCount).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual({
        data: mockItems,
        pagination: {
          page: 1,
          limit: 10,
          total: 2,
          totalPages: 1,
        },
      });
    });

    it('should return cached result when available', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const cachedResult = {
        data: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      };

      jest.spyOn(cacheManager, 'get').mockResolvedValue(cachedResult);

      const result = await service.findAll(paginationDto);

      expect(cacheManager.get).toHaveBeenCalledWith('items:page:1:limit:10');
      expect(repository.findAndCount).not.toHaveBeenCalled();
      expect(result).toEqual(cachedResult);
    });
  });

  describe('findOne', () => {
    it('should return item by id', async () => {
      const id = new ObjectId().toHexString();
      const mockItem = {
        _id: new ObjectId(id),
        titulo: 'Test Item',
        descricao: 'Test Description',
        urlImagem: '',
      };

      jest.spyOn(cacheManager, 'get').mockResolvedValue(null);
      jest.spyOn(repository, 'findOne').mockResolvedValue(mockItem as any);
      jest.spyOn(cacheManager, 'set').mockResolvedValue(undefined);

      const result = await service.findOne(id);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { _id: new ObjectId(id) },
      });
      expect(result).toEqual(mockItem);
    });

    it('should throw NotFoundException when item not found', async () => {
      const id = new ObjectId().toHexString();

      jest.spyOn(cacheManager, 'get').mockResolvedValue(null);
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);

      await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid id', async () => {
      const invalidId = 'invalid-id';

      await expect(service.findOne(invalidId)).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('should update item successfully', async () => {
      const id = new ObjectId().toHexString();
      const updateItemDto: UpdateItemDto = {
        titulo: 'Updated Title',
      };

      const existingItem = {
        _id: new ObjectId(id),
        titulo: 'Original Title',
        descricao: 'Description',
        urlImagem: '',
      };

      const updatedItem = {
        ...existingItem,
        titulo: updateItemDto.titulo,
      };

      jest.spyOn(service, 'findOne').mockResolvedValue(existingItem as any);
      jest.spyOn(repository, 'update').mockResolvedValue({ affected: 1 } as any);
      jest.spyOn(repository, 'findOne').mockResolvedValue(updatedItem as any);
      jest.spyOn(cacheManager, 'del').mockResolvedValue(undefined);
      jest.spyOn(cacheManager as any, 'store').mockReturnValue({ keys: jest.fn().mockResolvedValue([]) });

      const result = await service.update(id, updateItemDto);

      expect(repository.update).toHaveBeenCalledWith(
        { _id: new ObjectId(id) },
        updateItemDto,
      );
      expect(result).toEqual(updatedItem);
    });
  });

  describe('remove', () => {
    it('should remove item successfully', async () => {
      const id = new ObjectId().toHexString();
      const existingItem = {
        _id: new ObjectId(id),
        titulo: 'Test Item',
        descricao: 'Description',
        urlImagem: '',
      };

      jest.spyOn(service, 'findOne').mockResolvedValue(existingItem as any);
      jest.spyOn(repository, 'delete').mockResolvedValue({ affected: 1 } as any);
      jest.spyOn(cacheManager, 'del').mockResolvedValue(undefined);
      jest.spyOn(cacheManager as any, 'store').mockReturnValue({ keys: jest.fn().mockResolvedValue([]) });

      await service.remove(id);

      expect(repository.delete).toHaveBeenCalledWith({ _id: new ObjectId(id) });
    });

    it('should throw NotFoundException when item to delete not found', async () => {
      const id = new ObjectId().toHexString();
      const existingItem = {
        _id: new ObjectId(id),
        titulo: 'Test Item',
        descricao: 'Description',
        urlImagem: '',
      };

      jest.spyOn(service, 'findOne').mockResolvedValue(existingItem as any);
      jest.spyOn(repository, 'delete').mockResolvedValue({ affected: 0 } as any);

      await expect(service.remove(id)).rejects.toThrow(NotFoundException);
    });
  });
});