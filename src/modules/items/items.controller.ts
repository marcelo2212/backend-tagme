import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody
} from '@nestjs/swagger';
import { ItemsService } from './services/items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { PaginationDto } from './dto/pagination.dto';
import { PaginatedResponseDto } from './dto/paginated-response.dto';
import { ItemResponseDto } from './dto/item-response.dto';
import { Item } from './entities/item.entity';

@ApiTags('items')
@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image'))
  @ApiOperation({ summary: 'Criar um novo produto' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Dados do produto e imagem',
    schema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', example: 'Produto' },
        descricao: { type: 'string', example: 'Descrição do produto' },
        image: {
          type: 'string',
          format: 'binary',
          description: 'Imagem do produto',
        },
      },
      required: ['titulo', 'descricao'],
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Produto criado com sucesso',
    type: ItemResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos ou erro no upload da imagem',
  })
  async create(
    @Body() createItemDto: CreateItemDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }), // 5MB
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|gif|webp)$/ }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ): Promise<Item> {
    return this.itemsService.create(createItemDto, file);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os produtos com paginação' })
  @ApiResponse({
    status: 200,
    description: 'Lista de produtos paginada',
    type: PaginatedResponseDto,
  })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponseDto> {
    return this.itemsService.findAll(paginationDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar um produto por ID' })
  @ApiResponse({
    status: 200,
    description: 'Produto encontrado',
    type: ItemResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'ID inválido',
  })
  @ApiResponse({
    status: 404,
    description: 'Produto não encontrado',
  })
  async findOne(@Param('id') id: string): Promise<Item> {
    return this.itemsService.findOne(id);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('image'))
  @ApiOperation({ summary: 'Atualizar um produto' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Dados do produto para atualização e nova imagem',
    schema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', example: 'Produto Atualizado' },
        descricao: { type: 'string', example: 'Nova descrição' },
        image: {
          type: 'string',
          format: 'binary',
          description: 'Nova imagem do produto',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'produto atualizado com sucesso',
    type: ItemResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'ID inválido ou dados inválidos',
  })
  @ApiResponse({
    status: 404,
    description: 'Produto não encontrado',
  })
  async update(
    @Param('id') id: string,
    @Body() updateItemDto: UpdateItemDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }), // 5MB
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|gif|webp)$/ }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ): Promise<Item> {
    return this.itemsService.update(id, updateItemDto, file);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deletar um produto' })
  @ApiResponse({
    status: 200,
    description: 'Produto deletado com sucesso',
  })
  @ApiResponse({
    status: 400,
    description: 'ID inválido',
  })
  @ApiResponse({
    status: 404,
    description: 'Produto não encontrado',
  })
  async remove(@Param('id') id: string): Promise<{ message: string }> {
    await this.itemsService.remove(id);
    return { message: 'Product deleted successfully' };
  }
}