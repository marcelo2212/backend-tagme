import { ApiProperty } from '@nestjs/swagger';
import { ItemResponseDto } from './item-response.dto';

export class PaginatedResponseDto {
  @ApiProperty({
    description: 'Lista de produtos',
    type: [ItemResponseDto]
  })
  data: ItemResponseDto[];

  @ApiProperty({
    description: 'Paginação'
  })
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}