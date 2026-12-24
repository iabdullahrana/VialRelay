import 'dotenv/config';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source.options.js';

export const AppDataSource = new DataSource(buildDataSourceOptions());
