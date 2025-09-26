import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';

@Injectable()
export class MinioService {
  private readonly logger = new Logger(MinioService.name);
  private readonly minioClient: Minio.Client;
  private readonly bucketName: string;
  private readonly publicEndpoint: string;
  private readonly publicPort: number;
  private readonly internalEndpoint: string;
  private readonly internalPort: number;

  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  constructor(private configService: ConfigService) {
    const minioConfig = this.configService.get('minio');

    this.internalEndpoint = minioConfig.endpoint;
    this.internalPort = minioConfig.port;
    this.publicEndpoint = minioConfig.publicEndpoint;
    this.publicPort = minioConfig.publicPort;
    this.bucketName = minioConfig.bucketName;

    this.minioClient = new Minio.Client({
      endPoint: this.internalEndpoint,
      port: this.internalPort,
      useSSL: false,
      accessKey: minioConfig.accessKey,
      secretKey: minioConfig.secretKey,
    });

    this.ensureBucketExists();
  }

  private async ensureBucketExists(): Promise<void> {
    try {
      const bucketExists = await this.minioClient.bucketExists(this.bucketName);
      if (!bucketExists) {
        await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
        this.logger.log(`Bucket ${this.bucketName} criado com sucesso.`);

        // Politica de leitura pública
        await this.setBucketPublicPolicy();
      } else {
        // Garantir que a política de leitura pública esteja definida quando o bucket já exista
        await this.setBucketPublicPolicy();
      }
    } catch (error) {
      this.logger.error(`Error ensuring bucket exists: ${error.message}`);
    }
  }

  private async setBucketPublicPolicy(): Promise<void> {
    try {
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: '*',
            Action: 's3:GetObject',
            Resource: `arn:aws:s3:::${this.bucketName}/*`,
          },
        ],
      };

      await this.minioClient.setBucketPolicy(
        this.bucketName,
        JSON.stringify(policy),
      );
      this.logger.log(`Politica publica para o bucket: ${this.bucketName}`);
    } catch (error) {
      this.logger.error(`Erro na configuração do bucket: ${error.message}`);
    }
  }

  async uploadFile(
    file: Buffer,
    originalName: string,
    mimetype: string,
  ): Promise<string> {
    try {
      const fileExtension = originalName.split('.').pop();
      const fileName = `${this.generateUUID()}.${fileExtension}`;

      const metaData = {
        'Content-Type': mimetype,
        'Original-Name': originalName,
      };

      await this.minioClient.putObject(
        this.bucketName,
        fileName,
        file,
        file.length,
        metaData,
      );

      const imageUrl = await this.getFileUrl(fileName);
      this.logger.log(`Arquivo enviado com sucesso: ${fileName}`);

      return imageUrl;
    } catch (error) {
      this.logger.error(`Erro ao enviar o arquivo: ${error.message}`);
      throw new Error('Falha ao enviar o arquivo');
    }
  }

  async getFileUrl(fileName: string): Promise<string> {
    try {
      
      const publicUrl = `http://${this.publicEndpoint}:${this.publicPort}/${this.bucketName}/${fileName}`;

      this.logger.log(`URL gerada: ${publicUrl}`);
      return publicUrl;
    } catch (error) {
      this.logger.error(`Erro ao gerar a URL do arquivo: ${error.message}`);
      throw new Error('Falha ao gerar a URL do arquivo');
    }
  }

  async deleteFile(fileName: string): Promise<void> {
    try {
      await this.minioClient.removeObject(this.bucketName, fileName);
      this.logger.log(`Arquivo deletado com sucesso: ${fileName}`);
    } catch (error) {
      this.logger.error(`Erro ao deletar o arquivo: ${error.message}`);
      throw new Error('Falha ao deletar o arquivo');
    }
  }

  extractFileNameFromUrl(url: string): string {
    const urlParts = url.split('/');
    const fileNameWithQuery = urlParts[urlParts.length - 1];
    return fileNameWithQuery.split('?')[0];
  }
}