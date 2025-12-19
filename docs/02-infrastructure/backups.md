# Бэкапы

## Postgresus

Бэкапы базы данных делаются автоматически через [Postgresus](https://github.com/rostislavdmrv/postgresus) и сохраняются в S3.

**Доступ:**
- Production: https://postgresus.app.portalchina.ru
- Development: https://postgresus.app-dev.portalchina.ru

## S3 файлы

Файлы студентов хранятся в Timeweb S3 — бэкапы на стороне провайдера.

## Конфигурация

`.env` файлы — бэкапить вручную при изменениях или хранить в защищённом месте.
