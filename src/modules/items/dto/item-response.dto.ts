import { ApiProperty } from '@nestjs/swagger';

export class ItemResponseDto {
  @ApiProperty({ description: 'ID do produto'})
  id: string;

  @ApiProperty({ description: 'Titulo do produto'})
  titulo: string;

  @ApiProperty({ description: 'Descrição do produto'})
  descricao: string;

  @ApiProperty({ description: 'URL da imagem do produto'})
  urlImagem: string;

  @ApiProperty({ description: 'Data de criação'})
  createdAt: Date;

  @ApiProperty({ description: 'Data de atualização'})
  updatedAt: Date;
}