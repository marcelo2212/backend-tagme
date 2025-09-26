import { Test, TestingModule } from '@nestjs/testing';
import { ItemsController } from './items.controller';
import { ItemsService } from './services/items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { PaginationDto } from './dto/pagination.dto';
import { ObjectId } from 'mongodb';

const mockItemsService = () => ({
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
});

describe('ItemsController', () => {
  let controller: ItemsController;
  let service: ItemsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ItemsController],
      providers: [
        {
          provide: ItemsService,
          useValue: mockItemsService(),
        },
      ],
    }).compile();

    controller = module.get<ItemsController>(ItemsController);
    service = module.get<ItemsService>(ItemsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a new item', async () => {
      const createItemDto: CreateItemDto = {
        titulo: 'Test Item',
        descricao: 'Test Description',
      };

      const mockResult = {
        _id: new ObjectId(),
        ...createItemDto,
        urlImagem: '',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(service, 'create').mockResolvedValue(mockResult as any);

      const result = await controller.create(createItemDto);

      expect(service.create).toHaveBeenCalledWith(createItemDto, undefined);
      expect(result).toEqual(mockResult);
    });

    it('should create item with file', async () => {
      const createItemDto: CreateItemDto = {
        titulo: 'Test Item',
        descricao: 'Test Description',
      };

      const mockFile = {
        buffer: Buffer.from('test'),
        originalname: 'test.jpg',
        mimetype: 'image/jpeg',
      } as Express.Multer.File;

      const mockResult = {
        _id: new ObjectId(),
        ...createItemDto,
        urlImagem: 'http://example.com/test.jpg',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(service, 'create').mockResolvedValue(mockResult as any);

      const result = await controller.create(createItemDto, mockFile);

      expect(service.create).toHaveBeenCalledWith(createItemDto, mockFile);
      expect(result).toEqual(mockResult);
    });
  });

  describe('findAll', () => {
    it('should return paginated items', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10 };
      const mockResult = {
        data: [
          {
            _id: new ObjectId(),
            titulo: 'Item 1',
            descricao: 'Description 1',
            urlImagem: '',
            id: '507f1f77bcf86cd799439011',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      };

      jest.spyOn(service, 'findAll').mockResolvedValue(mockResult);

      const result = await controller.findAll(paginationDto);

      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
      expect(result).toEqual(mockResult);
    });
  });

  describe('findOne', () => {
    it('should return a single item', async () => {
      const id = new ObjectId().toHexString();
      const mockResult = {
        _id: new ObjectId(id),
        titulo: 'Test Item',
        descricao: 'Test Description',
        urlImagem: '',
      };

      jest.spyOn(service, 'findOne').mockResolvedValue(mockResult as any);

      const result = await controller.findOne(id);

      expect(service.findOne).toHaveBeenCalledWith(id);
      expect(result).toEqual(mockResult);
    });
  });

  describe('update', () => {
    it('should update an item', async () => {
      const id = new ObjectId().toHexString();
      const updateItemDto: UpdateItemDto = {
        titulo: 'Updated Title',
      };

      const mockResult = {
        _id: new ObjectId(id),
        titulo: updateItemDto.titulo,
        descricao: 'Original Description',
        urlImagem: '',
      };

      jest.spyOn(service, 'update').mockResolvedValue(mockResult as any);

      const result = await controller.update(id, updateItemDto);

      expect(service.update).toHaveBeenCalledWith(id, updateItemDto, undefined);
      expect(result).toEqual(mockResult);
    });
  });

  describe('remove', () => {
    it('should remove an item', async () => {
      const id = new ObjectId().toHexString();

      jest.spyOn(service, 'remove').mockResolvedValue(undefined);

      const result = await controller.remove(id);

      expect(service.remove).toHaveBeenCalledWith(id);
      expect(result).toEqual({ message: 'Item deleted successfully' });
    });
  });
});