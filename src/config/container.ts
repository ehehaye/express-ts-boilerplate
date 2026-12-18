import 'reflect-metadata';
import { Container } from 'typedi';
import { FILES_SERVICE } from '@/services/IFilesService';
import { FilesService } from '@/services/FilesService';

/**
 * 组合根（Composition Root）：全项目唯一允许“抽象 → 具体实现”绑定的地方。
 * 业务层（Controller / 其他 Service）只依赖 IFilesService 与 FILES_SERVICE，
 * 想换成 S3、数据库等实现，只需在这里替换绑定，无需改动调用方。
 */
Container.set({ id: FILES_SERVICE, type: FilesService });
