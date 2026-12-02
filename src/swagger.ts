import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export default function initSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Agenda SAS API - Assistência Social')
    .setDescription(
      'API para gerenciamento da Agenda SAS - Assistência Social',
    )
    .addBearerAuth()
    .setVersion('0.1')
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, swaggerDocument);
}